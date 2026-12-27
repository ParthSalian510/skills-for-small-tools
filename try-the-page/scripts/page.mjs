// Helpers for trying a page the way a person does. Needs Node 22+ and Chrome or Edge. Installs nothing.
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { openChrome } from "./chrome.mjs";

export const SIZES = { computer: [1280, 800], phone: [375, 800], small: [320, 640] };
export const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));

/** Opens a page at one size. Everything it complains about is collected in `troubles`. */
export async function open(browser, url, [width, height] = SIZES.computer, { settle = 1500 } = {}) {
  const tab = await browser.tab(), troubles = [];
  tab.on("Runtime.exceptionThrown", (e) => troubles.push(`error: ${(e.exceptionDetails.exception?.description ?? e.exceptionDetails.text).split("\n")[0]}`));
  tab.on("Log.entryAdded", ({ entry }) => { if (entry.level === "error") troubles.push(`${entry.text}${entry.url ? ` (${entry.url})` : ""}`); });
  for (const part of ["Runtime", "Log", "Page"]) await tab.send(`${part}.enable`);
  await tab.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 600 });
  await tab.send("Emulation.setFocusEmulationEnabled", { enabled: true });
  let status = 0;
  await tab.send("Network.enable");
  tab.on("Network.responseReceived", (e) => { if (e.type === "Document" && !status) status = e.response.status; });
  const loaded = new Promise((ok) => tab.on("Page.loadEventFired", ok));
  const went = await tab.send("Page.navigate", { url });
  if (went.errorText) throw new Error(`Could not open ${url}: ${went.errorText}`);
  let late;
  await Promise.race([loaded, new Promise((ok) => { late = setTimeout(ok, 20_000); })]);
  clearTimeout(late);
  await wait(settle);
  if (status >= 400) throw new Error(`${url} answered ${status}`);

  /** Runs code in the page and gives back its value. */
  const run = async (code) => {
    const r = await tab.send("Runtime.evaluate", { expression: code, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };
  const find = (selector) => `(document.querySelector(${JSON.stringify(selector)}) ?? (() => { throw new Error(${JSON.stringify(`nothing matches ${selector}`)}) })())`;
  return {
    run, troubles, close: tab.close,
    text: (selector) => run(`${find(selector)}.textContent.trim()`),
    /** A real mouse click. Fails if something else is on top, as it would for a person. */
    async click(selector) {
      const at = await run(`(() => { const e = ${find(selector)}; e.scrollIntoView({ block: "center" }); const q = e.getBoundingClientRect(), x = q.x + q.width / 2, y = q.y + q.height / 2, top = document.elementFromPoint(x, y); return { x, y, free: !!top && (e.contains(top) || top.contains(e)) }; })()`);
      if (!at.free) throw new Error(`${selector} is covered or off the screen`);
      for (const type of ["mousePressed", "mouseReleased"]) await tab.send("Input.dispatchMouseEvent", { type, x: at.x, y: at.y, button: "left", clickCount: 1 });
      await wait(300);
    },
    /** Presses Enter on something, as a keyboard user would. */
    async enter(selector) {
      await run(`${find(selector)}.focus()`);
      for (const type of ["keyDown", "keyUp"]) await tab.send("Input.dispatchKeyEvent", { type, key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, ...(type === "keyDown" && { text: "\r" }) });
      await wait(300);
    },
    /** Browsers inside other apps often refuse this. `all` refuses the older way too. */
    refuseClipboard: (all = false) => run(`navigator.clipboard.writeText = async () => { throw new DOMException("refused", "NotAllowedError") }; ${all ? "document.execCommand = () => false;" : ""} 0`),
    async picture(file, { whole = false } = {}) {
      const { data } = await tab.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: whole, ...(whole && { clip: { x: 0, y: 0, width, height: Math.min(6000, await run("document.documentElement.scrollHeight")), scale: 1 } }) });
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, Buffer.from(data, "base64"));
    },
  };
}

/** Starts a server, waits until it answers, and gives back a function that stops it. Refuses if something already answers there: it could be an old copy. */
export async function serve(command, args, url, { cwd } = {}) {
  const answers = () => fetch(url, { signal: AbortSignal.timeout(1000) }).then((r) => r.ok, () => false);
  if (await answers()) throw new Error(`Something already answers at ${url}. Stop it or use another port, or you may test an old copy.`);
  let said = "";
  const server = spawn(command, args, { cwd, stdio: ["ignore", "pipe", "pipe"] });
  server.on("error", (e) => { said += e.message; });
  for (const s of [server.stdout, server.stderr]) s.on("data", (b) => { said = (said + b).slice(-2000); });
  for (let i = 0; i < 60; i++) {
    if (await answers()) return () => server.kill();
    if (server.exitCode !== null) break;
    await wait(500);
  }
  server.kill();
  throw new Error(`The server never answered at ${url}. ${said.trim()}`);
}

export { openChrome };
