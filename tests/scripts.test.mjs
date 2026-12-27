// Runs every script on made-up pages, posts and one public project. node --test tests/
import test from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { open, openChrome, serve, SIZES } from "../try-the-page/scripts/page.mjs";

const root = fileURLToPath(new URL("..", import.meta.url)), dir = mkdtempSync(join(tmpdir(), "skills test-"));
const run = (script, ...args) => new Promise((ok) => execFile(process.execPath, [join(root, script), ...args], { timeout: 150_000 }, (e, out, err) => ok({ code: e ? e.code : 0, out: out + err })));
const file = (name, text) => { const f = join(dir, name); mkdirSync(join(f, ".."), { recursive: true }); writeFileSync(f, text); return f; };
const head = '<!doctype html><html lang="en"><meta name="viewport" content="width=device-width"><title>t</title>';
const good = file("good.html", `${head}<h1>Fine</h1><button id="copy">Copy</button><p id="said"></p><script>copy.onclick=async()=>{let ok=true;try{await navigator.clipboard.writeText("x")}catch{ok=document.execCommand("copy")}said.textContent=ok?"Copied":"Could not copy"}</script></html>`);
const bad = file("bad.html", `${head}<div style="width:900px">wide</div><img src="gone.png"><button id="x" style="width:40px;height:40px"></button><div style="position:fixed;inset:0"></div><script>nope()</script></html>`);

test("look finds nothing wrong with a good page and saves three pictures", async () => {
  const r = await run("try-the-page/scripts/look.mjs", good, join(dir, "good"));
  assert.equal(r.code, 0, r.out);
  for (const size of Object.keys(SIZES)) assert.ok(readFileSync(join(dir, "good", `${size}.png`)).length > 1000);
});
test("look names what is broken", async () => {
  const r = await run("try-the-page/scripts/look.mjs", bad, join(dir, "bad"));
  assert.equal(r.code, 1, r.out);
  for (const said of [/sideways/, /picture did not load/, /no name for a screen reader/, /nope is not defined/]) assert.match(r.out, said);
});
test("a page can be used by mouse and keyboard, with the clipboard refused, on a server that stops", async () => {
  const code = `require("http").createServer((q,s)=>{s.setHeader("content-type","text/html");s.end(require("fs").readFileSync(${JSON.stringify(good)}))}).listen(4397,"127.0.0.1")`, url = "http://127.0.0.1:4397/";
  const stop = await serve(process.execPath, ["-e", code], url), browser = await openChrome();
  try {
    await assert.rejects(serve(process.execPath, ["-e", "0"], url), /already answers/);
    const page = await open(browser, url, SIZES.phone);
    await page.click("#copy"); assert.equal(await page.text("#said"), "Copied");
    await page.refuseClipboard(true); await page.enter("#copy"); assert.equal(await page.text("#said"), "Could not copy");
    const covered = await open(browser, pathToFileURL(bad).href, SIZES.phone);
    await assert.rejects(covered.click("#x"), /covered/);
  } finally { await browser.close(); stop(); }
  await new Promise((ok) => setTimeout(ok, 500));
  await assert.rejects(fetch(url));
});
test("the plan page is built, claims are listed and gaps are refused", async () => {
  file("plan/posts/1-a.txt", "It found 9 of 10.\n\nWhat would you try?"); file("plan/plan.json", JSON.stringify({ title: "T", posts: { "1-a": { when: "Tuesday" } } }));
  const r = await run("launch-posts/scripts/plan-page.mjs", join(dir, "plan"));
  assert.equal(r.code, 0, r.out); assert.match(r.out, /9 of 10/); assert.ok(existsSync(join(dir, "plan", "index.html")));
  file("plan/posts/2-b.txt", "Hi [name]");
  assert.equal((await run("launch-posts/scripts/plan-page.mjs", join(dir, "plan"))).code, 1);
});
test("repo-check reads a public project and says when one is missing", async () => {
  const r = await run("ship-open-tool/scripts/repo-check.mjs", "sindresorhus/is-online");
  assert.ok([0, 1].includes(r.code), r.out); assert.match(r.out, /sindresorhus\/is-online \(public/); assert.match(r.out, /README links answered/);
  assert.equal((await run("ship-open-tool/scripts/repo-check.mjs", "sindresorhus/no-such-project-here")).code, 2);
});
