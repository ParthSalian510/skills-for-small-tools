// Starts an installed Chrome or Edge with an empty profile. From Stillreads (Apache-2.0).
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/** Something the person running this can act on. */
export class Problem extends Error {}

const { env } = process;
const PLACES = [
  ...[env.PROGRAMFILES, env["PROGRAMFILES(X86)"], env.LOCALAPPDATA].filter((d) => d !== undefined)
    .flatMap((d) => [join(d, "Google/Chrome/Application/chrome.exe"), join(d, "Microsoft/Edge/Application/msedge.exe")]),
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium", "/usr/bin/chromium-browser", "/usr/bin/microsoft-edge",
];

/** @typedef {(method: string, params?: object) => Promise<any>} Send */
/** @typedef {{ send: Send, on: (event: string, does: (params: any) => void) => void, close: () => Promise<void> }} Tab */

/** Starts Chrome with an empty profile of its own, so no sign-ins or history of yours are used. */
export async function openChrome() {
  const path = env.CHROME_PATH ?? PLACES.find((p) => existsSync(p));
  if (!path || !existsSync(path)) throw new Problem("Could not find Chrome or Edge. Install one, or set CHROME_PATH to where it is.");
  const profile = mkdtempSync(join(tmpdir(), "try-the-page-"));
  const chrome = spawn(path, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "--no-default-browser-check",
    "--hide-scrollbars", "--mute-audio", "--disable-lcd-text", "--force-color-profile=srgb", "--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required", "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
  /** @type {string} */
  const address = await new Promise((ok, no) => {
    let said = "";
    const late = setTimeout(() => no(new Problem("Chrome did not start within 30 seconds.")), 30_000);
    chrome.stderr.on("data", (b) => { said += b; const m = /ws:\/\/\S+/.exec(said); if (m) { clearTimeout(late); ok(m[0]); } });
    chrome.on("error", (e) => { clearTimeout(late); no(new Problem(`Chrome did not start: ${e.message}`)); });
    chrome.on("exit", () => { clearTimeout(late); no(new Problem(`Chrome closed before it was ready. ${said.trim().slice(0, 300)}`)); });
  }).catch((e) => { chrome.kill(); throw e; });

  const socket = new WebSocket(address);
  await new Promise((ok, no) => { socket.onopen = ok; socket.onerror = () => no(new Problem("Could not talk to Chrome.")); });
  let last = 0;
  /** @type {Map<number, { ok: (v: any) => void, no: (e: Error) => void }>} */
  const waiting = new Map();
  /** @type {Map<string, (params: any) => void>} */
  const events = new Map();
  socket.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (!m.id) return events.get(`${m.sessionId ?? ""} ${m.method}`)?.(m.params);
    const w = waiting.get(m.id);
    waiting.delete(m.id);
    if (m.error) w?.no(new Error(m.error.message)); else w?.ok(m.result);
  };
  socket.onclose = () => { for (const w of waiting.values()) w.no(new Problem("Chrome stopped in the middle. The page may be too heavy for this computer.")); waiting.clear(); };

  /** @param {string} method @param {object} [params] @param {string} [sessionId] @returns {Promise<any>} */
  const send = (method, params = {}, sessionId) => new Promise((ok, no) => {
    const id = ++last;
    const late = setTimeout(() => { waiting.delete(id); no(new Problem(method === "Page.captureScreenshot"
      ? "Could not take a picture of the page in time. Heavy 3D pages need a computer with a graphics card."
      : `Chrome did not answer in time (${method}).`)); }, 45_000);
    waiting.set(id, { ok: (v) => { clearTimeout(late); ok(v); }, no: (e) => { clearTimeout(late); no(e); } });
    if (socket.readyState !== WebSocket.OPEN) waiting.get(id)?.no(new Problem("Chrome stopped in the middle."));
    else socket.send(JSON.stringify({ id, method, params, sessionId }));
  });
  await send("Browser.setDownloadBehavior", { behavior: "deny" });

  return {
    /** A tab with its own cookies and storage. @returns {Promise<Tab>} */
    async tab() {
      const { browserContextId } = await send("Target.createBrowserContext");
      const { targetId } = await send("Target.createTarget", { url: "about:blank", browserContextId });
      const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
      return {
        send: (method, params) => send(method, params, sessionId),
        on: (event, does) => { events.set(`${sessionId} ${event}`, does); },
        close: () => send("Target.disposeBrowserContext", { browserContextId }),
      };
    },
    async close() {
      const gone = new Promise((ok) => { chrome.once("exit", ok); setTimeout(ok, 5000).unref(); });
      if (chrome.exitCode === null) { send("Browser.close").catch(() => {}); await gone; }
      if (chrome.exitCode === null) chrome.kill();
      socket.close();
      try { rmSync(profile, { recursive: true, force: true, maxRetries: 8, retryDelay: 150 }); } catch { /* Windows may hold it a moment longer; it is in the temp folder */ }
    },
  };
}
