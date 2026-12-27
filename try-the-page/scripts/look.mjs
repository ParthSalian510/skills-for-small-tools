#!/usr/bin/env node
// node look.mjs <address or .html file> [folder for pictures]
// Opens the page at three sizes, takes a picture of each and lists what is plainly broken. Ends with 1 if anything is.
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { open, openChrome, SIZES } from "./page.mjs";

const [target, folder = "look"] = process.argv.slice(2);
if (!target) { console.error("Give an address or an .html file."); process.exit(2); }
const url = existsSync(target) ? pathToFileURL(resolve(target)).href : target;
const inPage = (width) => `(() => {
  const seen = (e) => e.checkVisibility({ visibilityProperty: true, opacityProperty: true }), out = [], name = (e) => (e.id ? "#" + e.id : e.outerHTML.slice(0, 70));
  if (!document.body.innerText.trim() && !document.querySelector("canvas,img,video,svg")) out.push("the page is empty");
  if (!document.querySelector("meta[name=viewport]")) { if (${width} < 600) out.push("no viewport tag, so phones show it tiny"); }
  else { const wide = document.documentElement.scrollWidth - ${width}; if (wide > 1) out.push("the page scrolls sideways by " + wide + " px"); }
  for (const i of document.images) if (i.complete && !i.naturalWidth && seen(i)) out.push("a picture did not load: " + i.src.slice(0, 120));
  for (const e of document.querySelectorAll("button,a[href],input:not([type=hidden]),select,textarea")) if (seen(e) && !(e.innerText || "").trim() && !e.ariaLabel && !e.title && !e.getAttribute("aria-labelledby") && !e.labels?.length && !e.value && !e.querySelector("img[alt]:not([alt='']),svg title,[aria-label]")) out.push("has no name for a screen reader: " + name(e));
  if (!document.documentElement.lang) out.push("the page does not say its language");
  if (!document.title.trim()) out.push("the page has no title");
  return out;
})()`;
let bad = 0;
const browser = await openChrome();
try {
  for (const [size, box] of Object.entries(SIZES)) { // one at a time: heavy 3D pages slow each other down
    const page = await open(browser, url, box), file = join(folder, `${size}.png`);
    const found = [...await page.run(inPage(box[0])), ...page.troubles.filter((t) => !t.includes("/favicon.ico"))];
    const whole = await page.run("document.documentElement.scrollHeight") <= 6000;
    await page.picture(file, { whole });
    bad += found.length;
    console.log(`${size} (${box[0]} wide): ${found.length ? found.map((f) => `\n  - ${f}`).join("") : "nothing plainly broken"}\n  picture: ${file}${whole ? "" : " (first screen only, the page is very long: scroll and take more with page.mjs)"}`);
    await page.close();
  }
} catch (e) { console.error(e.message); bad = -1; } finally { await browser.close(); }
console.log("\nNow open the pictures. This finds what is broken, not what looks wrong.");
process.exit(bad < 0 ? 2 : bad ? 1 : 0);
