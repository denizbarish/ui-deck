#!/usr/bin/env node
// Builds the decision deck: references and design directions side by side in one HTML page.
//
// Usage: node deck.mjs <deck.json> [--out deck.html] [--inline]
//   --inline embeds every image as a data URI, so the page is one file you can send or publish.
// deck.json (image paths are relative to the json file):
// {
//   "title": "Pricing page: three directions", "brief": "One line on the screen and its job.",
//   "references": [{ "id": "mercury", "name": "Mercury", "url": "https://mercury.com", "gallery": "SaaS Landing Page",
//     "galleryUrl": "https://saaslandingpage.com/mercury/", "image": "mercury-com/desktop.jpg",
//     "take": "What this direction borrows", "skip": "What it leaves" }],
//   "directions": [{ "id": "a", "name": "Ledger", "basedOn": ["mercury"], "signature": "The one memorable element",
//     "type": "Display 64/1.05, text 17/1.55", "palette": ["#0b0d12", "#f4f1ea", "#3d5afe"],
//     "desktop": "shots/a-1440.png", "mobile": "shots/a-390.png", "notes": "Why it fits the brief" }],
//   "recommendation": "a"
// }
// Exit: 0 written, 1 invalid deck, 2 usage error.
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "./lib.mjs";

const args = parseArgs(process.argv.slice(2), ["out"]);
const file = args._[0];
if (!file) {
  console.error(fs.readFileSync(new URL(import.meta.url)).toString().split("\n").slice(1, 18).join("\n").replace(/^\/\/ ?/gm, ""));
  process.exit(2);
}
const base = fs.realpathSync(path.dirname(path.resolve(file)));
let deck;
try { deck = JSON.parse(fs.readFileSync(file, "utf8")); } catch (err) { console.error(`Cannot read ${file}: ${err.message}`); process.exit(1); }
const out = path.resolve(args.out || path.join(base, "deck.html"));

const problems = [];
if (!Array.isArray(deck.directions) || deck.directions.length < 2) problems.push("directions: at least 2 are needed (3 is the standard)");
const refIds = new Set((deck.references || []).map((r) => r.id));
for (const d of deck.directions || []) {
  for (const id of d.basedOn || []) if (!refIds.has(id)) problems.push(`direction ${d.id}: basedOn "${id}" is not a reference id`);
  if (!d.desktop) problems.push(`direction ${d.id}: desktop image missing`);
  if (d.palette !== undefined && !Array.isArray(d.palette)) problems.push(`direction ${d.id}: palette must be an array of hex colours`);
  if (d.basedOn !== undefined && !Array.isArray(d.basedOn)) problems.push(`direction ${d.id}: basedOn must be an array of reference ids`);
}
if (deck.recommendation && !(deck.directions || []).some((d) => d.id === deck.recommendation)) problems.push(`recommendation "${deck.recommendation}" is not a direction id`);
const MIME = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif", ".avif": "image/avif" };
const img = (p) => {
  if (!p) return "";
  if (!MIME[path.extname(String(p)).toLowerCase()]) { problems.push(`not an image file: ${p}`); return ""; }
  if (!fs.existsSync(path.resolve(base, p))) { problems.push(`image not found: ${p}`); return ""; }
  // Only images inside the deck's folder, after symlinks are resolved: a deck.json from elsewhere must not pull
  // ~/.ssh or /etc into a page. The file must also start like an image, whatever its extension says.
  const abs = fs.realpathSync(path.resolve(base, p));
  const rel = path.relative(base, abs);
  if (rel.startsWith("..") || path.isAbsolute(rel)) { problems.push(`image outside the deck folder: ${p}`); return ""; }
  const head = Buffer.alloc(12);
  const fd = fs.openSync(abs, "r");
  fs.readSync(fd, head, 0, 12, 0);
  fs.closeSync(fd);
  const isImage = (head[0] === 0x89 && head[1] === 0x50) || (head[0] === 0xff && head[1] === 0xd8) ||
    head.toString("ascii", 0, 3) === "GIF" || head.toString("ascii", 8, 12) === "WEBP" || head.toString("ascii", 4, 8) === "ftyp";
  if (!isImage) { problems.push(`not an image file: ${p}`); return ""; }
  if (!args.inline) return path.relative(path.dirname(out), abs).split(path.sep).join("/");
  return `data:${MIME[path.extname(abs).toLowerCase()]};base64,${fs.readFileSync(abs).toString("base64")}`;
};
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const safeUrl = (u) => (/^https?:\/\//i.test(u || "") ? esc(u) : "");
const hex = (c) => (/^#[0-9a-f]{3,8}$/i.test(c) ? c : "#888");

const refs = (deck.references || []).map((r) => ({ ...r, src: img(r.image) }));
const dirs = (deck.directions || []).map((d) => ({ ...d, d: img(d.desktop), m: img(d.mobile) }));
if (problems.length) { console.error("Deck problems:\n- " + problems.join("\n- ")); process.exit(1); }
const refName = Object.fromEntries(refs.map((r) => [r.id, r.name]));

const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(deck.title || "Design directions")}</title>
<style>
:root{color-scheme:light dark;--bg:light-dark(#f3f3f1,#121314);--card:light-dark(#fff,#1b1c1e);--ink:light-dark(#141414,#ededeb);--mute:light-dark(#62625f,#9b9b97);--line:light-dark(#dcdcd8,#2c2d30);--acc:light-dark(#1f4fff,#7d9bff)}
*{box-sizing:border-box;min-width:0}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}
header,section{padding:32px max(4vw,16px)}h1{font-size:clamp(28px,4vw,44px);line-height:1.05;margin:0 0 8px;text-wrap:balance}h2{font-size:22px;margin:0 0 16px}
.brief{color:var(--mute);max-width:70ch;margin:0}a{color:var(--acc)}
.refs{display:flex;gap:16px;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:8px}
.ref{flex:0 0 min(340px,80vw);scroll-snap-align:start;background:var(--card);border:1px solid var(--line);border-radius:10px;overflow:hidden}
.ref img{display:block;width:100%;aspect-ratio:16/10;object-fit:cover;object-position:top}.ref div{padding:12px 14px;font-size:14px}
.ref b{font-size:16px}.ref p{margin:6px 0 0}.k{color:var(--mute)}
.bar{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 16px}.bar button{font:inherit;font-size:14px;padding:10px 16px;min-height:44px;border-radius:8px;border:1px solid var(--line);background:var(--card);color:var(--ink);cursor:pointer}
.bar button[aria-pressed=true]{background:var(--ink);color:var(--bg);border-color:var(--ink)}button:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.dirs{display:grid;grid-template-columns:repeat(${Math.min(dirs.length, 3)},minmax(0,1fr));gap:20px}
.dir{background:var(--card);border:1px solid var(--line);border-radius:12px;overflow:hidden;display:flex;flex-direction:column}
.dir.rec{border-color:var(--acc);box-shadow:0 0 0 1px var(--acc)}
.shot{height:620px;overflow-y:auto;background:var(--bg);border-bottom:1px solid var(--line)}.shot img{display:block;width:100%}
.mobile .shot{display:flex;justify-content:center;padding:16px}.mobile .shot img{width:min(300px,100%);height:auto;border-radius:18px;border:1px solid var(--line)}
.meta{padding:16px}.meta h3{margin:0;font-size:20px}.tag{font-size:13px;color:var(--acc);margin-left:6px}
.meta p{margin:8px 0 0;font-size:14px}.sw{display:flex;gap:6px;margin-top:10px}.sw i{width:28px;height:28px;border-radius:6px;border:1px solid var(--line)}
@media(max-width:900px){.dirs{grid-template-columns:minmax(0,1fr)}.shot{height:480px}}
</style></head><body>
<header><h1>${esc(deck.title || "Design directions")}</h1><p class="brief">${esc(deck.brief || "")}</p></header>
${refs.length ? `<section><h2>References</h2><div class="refs">${refs.map((r) => `
<article class="ref">${r.src ? `<img src="${esc(r.src)}" alt="${esc(r.name)} first screen" loading="lazy">` : ""}<div><b>${esc(r.name)}</b>
<p>${safeUrl(r.url) ? `<a href="${safeUrl(r.url)}">${esc(r.url.replace(/^https?:\/\//, "").replace(/\?.*$/, ""))}</a>` : ""}${r.gallery ? ` <span class="k">via ${safeUrl(r.galleryUrl) ? `<a href="${safeUrl(r.galleryUrl)}">${esc(r.gallery)}</a>` : esc(r.gallery)}</span>` : ""}</p>
${r.take ? `<p><span class="k">Take:</span> ${esc(r.take)}</p>` : ""}${r.skip ? `<p><span class="k">Leave:</span> ${esc(r.skip)}</p>` : ""}</div></article>`).join("")}</div></section>` : ""}
<section id="dirs"><h2>Directions</h2>
<div class="bar" role="group" aria-label="Viewport"><button type="button" data-v="desktop" aria-pressed="true">Desktop 1440</button><button type="button" data-v="mobile" aria-pressed="false">Mobile 390</button></div>
<div class="dirs">${dirs.map((d) => `
<article class="dir${deck.recommendation === d.id ? " rec" : ""}" data-d="${esc(d.d)}" data-m="${esc(d.m || d.d)}">
<div class="shot"><img src="${esc(d.d)}" alt="Direction ${esc(String(d.id).toUpperCase())}, ${esc(d.name)}"></div>
<div class="meta"><h3>${esc(String(d.id).toUpperCase())}. ${esc(d.name)}${deck.recommendation === d.id ? `<span class="tag">Recommended</span>` : ""}</h3>
${d.signature ? `<p><span class="k">Signature:</span> ${esc(d.signature)}</p>` : ""}
${(d.basedOn || []).length ? `<p><span class="k">Built on:</span> ${d.basedOn.map((id) => esc(refName[id])).join(", ")}</p>` : ""}
${d.type ? `<p><span class="k">Type:</span> ${esc(d.type)}</p>` : ""}
${d.notes ? `<p>${esc(d.notes)}</p>` : ""}
${(d.palette || []).length ? `<div class="sw">${d.palette.map((c) => `<i style="background:${hex(c)}" title="${esc(c)}"></i>`).join("")}</div>` : ""}
</div></article>`).join("")}</div></section>
<script>
{
  const root = document.getElementById("dirs");
  const set = (v) => {
    root.classList.toggle("mobile", v === "mobile");
    root.querySelectorAll(".bar button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === v)));
    root.querySelectorAll(".dir").forEach((a) => { a.querySelector(".shot img").src = v === "mobile" ? a.dataset.m : a.dataset.d; });
  };
  root.querySelectorAll(".bar button").forEach((b) => b.addEventListener("click", () => set(b.dataset.v)));
}
</script>
</body></html>
`;
fs.writeFileSync(out, html);
console.log(`deck: ${out} (${refs.length} references, ${dirs.length} directions${args.inline ? ", images inlined" : ""})`);
