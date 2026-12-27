#!/usr/bin/env node
// node plan-page.mjs <folder>   reads plan.json, posts/*.txt and pictures/*.png, writes index.html
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const folder = process.argv[2];
if (!folder || !existsSync(join(folder, "plan.json"))) { console.error("Give a folder that holds plan.json and posts/."); process.exit(2); }
const plan = JSON.parse(readFileSync(join(folder, "plan.json"), "utf8")), safe = (s = "") => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const copy = (label, text) => `<button>${label}</button><pre>${safe(text)}</pre>`;
const names = readdirSync(join(folder, "posts")).filter((f) => f.endsWith(".txt")).sort((a, b) => a.localeCompare(b, "en", { numeric: true })).map((f) => f.slice(0, -4));
const wrong = Object.keys(plan.posts ?? {}).filter((n) => !names.includes(n)).map((n) => `plan.json names "${n}", but posts/${n}.txt does not exist`);
const LIMIT = plan.limit ?? 3000, STRONG = /\d|\b(all|always|any|best|every|first|guarantee\w*|most|never|no ?one|none|nobody|only|production|proven|tested|trusted|used by)\b/i;
const claims = [];
const posts = names.map((n) => {
  const text = readFileSync(join(folder, "posts", `${n}.txt`), "utf8").trim(), p = plan.posts?.[n] ?? {}, picture = `pictures/${n}.png`, has = existsSync(join(folder, picture));
  if (!p.when) wrong.push(`${n}: no date in plan.json`);
  if (has && !p.alt) wrong.push(`${n}: the picture has no description`);
  if (text.length > LIMIT) wrong.push(`${n}: ${text.length} characters, the limit is ${LIMIT}`);
  if (/\[[^\]]*\]|\bTODO\b|\bXX+\b/.test(text)) wrong.push(`${n}: something is still to be filled in`);
  text.split("\n").filter((l) => STRONG.test(l.replace(/https?:\S+|#\w+/g, "").replace(/^\d+\.\s/, ""))).forEach((l) => claims.push(`${n}: ${l}`));
  return `<article><div><h2>${safe(p.when ?? n)}</h2><p class="note">${safe(p.note)}</p>${copy("Copy the post", text)}</div>${has ? `<figure><img src="${picture}" alt="${safe(p.alt)}"><a download href="${picture}">Save the picture</a><h3>Picture description</h3>${copy("Copy the description", p.alt ?? "")}</figure>` : ""}</article>`;
}).join("");
writeFileSync(join(folder, "index.html"), `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${safe(plan.title)}</title>
<style>body{font:17px/1.55 system-ui,sans-serif;color:#1a2733;background:#f6f3ec;max-width:1060px;margin:0 auto;padding:40px 20px}h1{font-size:38px;line-height:1.1;margin:0 0 12px}h2{font-size:25px;margin:28px 0 4px}h3{font-size:17px;margin:20px 0 6px}article{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:36px;border-top:1px solid #c9c2b2;padding:36px 0}article h2{margin-top:0}pre{font:inherit;white-space:pre-wrap;overflow-wrap:anywhere;background:#fff;padding:20px;margin:12px 0 0}figure{margin:0}img{width:100%;display:block;margin-bottom:10px}button{font:inherit;font-weight:600;color:#fff;background:#17543a;border:0;border-radius:4px;padding:9px 16px;cursor:pointer}a{color:#17543a}.note{margin:0 0 14px;color:#47594d}li{margin:6px 0}@media(max-width:760px){article{grid-template-columns:minmax(0,1fr)}}</style>
<h1>${safe(plan.title)}</h1><p>${safe(plan.intro)}</p>${plan.before?.length ? `<h2>Before the first post</h2><ol>${plan.before.map((b) => `<li>${safe(b)}</li>`).join("")}</ol>` : ""}
${posts}${plan.replies?.length ? `<h2>Replies you may need</h2>${plan.replies.map((r) => `<h3>${safe(r.when)}</h3>${copy("Copy the reply", r.say)}`).join("")}` : ""}
<script>document.addEventListener("click",async e=>{const b=e.target.closest("button");if(!b)return;const p=b.nextElementSibling;let ok=true;try{await navigator.clipboard.writeText(p.textContent)}catch{const r=document.createRange();r.selectNodeContents(p);const s=getSelection();s.removeAllRanges();s.addRange(r);try{ok=document.execCommand("copy")}catch{ok=false}}b.dataset.label??=b.textContent;b.textContent=ok?"Copied":"Select the text and copy it";setTimeout(()=>b.textContent=b.dataset.label,2000)})</script></html>`);
console.log(`${names.length} posts: ${join(folder, "index.html")}`);
if (claims.length) console.log(`\nCheck each of these against its source:\n${claims.map((c) => `  - ${c}`).join("\n")}`);
if (wrong.length) console.log(`\nTo fix:\n${wrong.map((w) => `  - ${w}`).join("\n")}`);
process.exit(wrong.length ? 1 : 0);
