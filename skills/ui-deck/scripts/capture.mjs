#!/usr/bin/env node
// Captures a live reference site at 1440 and 390 and measures its visual system from computed styles.
//
// Usage: node capture.mjs <url> [--name slug] [--out DIR] [--max-height PX] [--allow-private]
//   node capture.mjs https://mercury.com
//   node capture.mjs https://plaid.com/pricing --name plaid-pricing
// Output (default ./design-refs/<name>): desktop.jpg (first screen), desktop-full.jpg, mobile.jpg, mobile-full.jpg,
//   tokens.json and tokens.md (type scale, colours, radius, shadow, spacing, motion, layout).
// The page is opened read-only: write requests are aborted, WebSockets closed, service workers blocked.
// Exit: 0 captured, 1 page failed or was blocked, 2 usage or browser error.
import dns from "node:dns/promises";
import net from "node:net";
import fs from "node:fs";
import path from "node:path";
import { launch, readOnlyContext, parseArgs, slugify, warm, sleep, clean } from "./lib.mjs";

const args = parseArgs(process.argv.slice(2), ["name", "out", "max-height"]);

// References are public websites. Private, loopback, link-local and metadata addresses are refused unless
// --allow-private is given, so a crafted URL or redirect cannot point the browser into the local network.
function privateIp(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number);
    return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
  }
  const v = ip.toLowerCase();
  // IPv4-mapped and IPv4-compatible forms, dotted (::ffff:10.0.0.1) or hex (::ffff:a00:1), are checked as IPv4.
  const m = v.match(/^::(ffff:)?(?:(\d+\.\d+\.\d+\.\d+)|([0-9a-f]{1,4}):([0-9a-f]{1,4}))$/);
  if (m) {
    if (m[2]) return privateIp(m[2]);
    const hi = parseInt(m[3], 16), lo = parseInt(m[4], 16);
    return privateIp(`${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`);
  }
  return v === "::1" || v === "::" || /^(fc|fd|fe[89ab]|fec|fed|fee|fef|ff)/.test(v) || v.startsWith("64:ff9b:") || v.startsWith("2002:");
}
async function publicHost(host) {
  if (args["allow-private"]) return true;
  const h = host.replace(/^\[|\]$/g, "");
  if (h === "localhost" || h.endsWith(".localhost") || h.endsWith(".local") || h.endsWith(".internal")) return false;
  try {
    const all = await dns.lookup(h, { all: true });
    return all.length > 0 && all.every((x) => !privateIp(x.address));
  } catch {
    return false;
  }
}
const url = args._[0];
let parsed = null;
try { parsed = new URL(url); } catch {}
if (!parsed || !/^https?:$/.test(parsed.protocol)) {
  console.error(fs.readFileSync(new URL(import.meta.url)).toString().split("\n").slice(1, 10).join("\n").replace(/^\/\/ ?/gm, ""));
  process.exit(2);
}
if (!(await publicHost(parsed.hostname))) {
  console.error(`${parsed.hostname} is not a public address (use --allow-private for a local site)`);
  process.exit(2);
}
const name = slugify(args.name || parsed.host + parsed.pathname);
const dir = path.resolve(args.out || "design-refs", name);
const maxH = Number(args["max-height"] || 9000);
if (!(maxH > 0)) { console.error("--max-height takes a number of pixels"); process.exit(2); }
const CHECK = /just a moment|attention required|access denied|bir dakika|forbidden/i;

// Runs in the page. Reads computed styles of visible elements and returns counted, rounded values.
function measure() {
  const vis = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 4 && r.height > 4 && s.visibility !== "hidden" && s.display !== "none" && +s.opacity > 0.05; };
  const count = (arr) => Object.entries(arr.reduce((m, v) => ((m[v] = (m[v] || 0) + 1), m), {})).sort((a, b) => b[1] - a[1]);
  const px = (v) => Math.round(parseFloat(v) * 10) / 10;
  const font = (el) => {
    if (!el) return null;
    const s = getComputedStyle(el);
    return { family: s.fontFamily.split(",")[0].replace(/["']/g, "").trim(), size: px(s.fontSize), weight: +s.fontWeight, lineHeight: s.lineHeight === "normal" ? "normal" : Math.round((parseFloat(s.lineHeight) / parseFloat(s.fontSize)) * 100) / 100, letterSpacing: s.letterSpacing === "normal" ? 0 : px(s.letterSpacing), transform: s.textTransform };
  };
  const layers = (v) => v.split(/,(?![^(]*\))/).map((x) => x.trim()).filter(Boolean);
  const first = (sel) => [...document.querySelectorAll(sel)].find((el) => vis(el) && el.textContent.trim().length > 2);
  const all = [...document.body.querySelectorAll("*")].filter(vis).slice(0, 4000);
  const textEls = all.filter((el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1));
  const sizes = count(textEls.map((el) => px(getComputedStyle(el).fontSize))).slice(0, 10).map(([v, n]) => ({ px: +v, count: n }));
  const families = count(textEls.map((el) => getComputedStyle(el).fontFamily.split(",")[0].replace(/["']/g, "").trim())).slice(0, 5).map(([v, n]) => ({ family: v, count: n }));
  const area = {};
  for (const el of all) {
    const c = getComputedStyle(el).backgroundColor;
    if (!c || c === "rgba(0, 0, 0, 0)" || c === "transparent") continue;
    const r = el.getBoundingClientRect();
    area[c] = (area[c] || 0) + Math.min(r.width * r.height, 1440 * 3000);
  }
  const clear = (c) => !c || c === "rgba(0, 0, 0, 0)" || c === "transparent";
  let bodyBg = getComputedStyle(document.body).backgroundColor;
  if (clear(bodyBg)) bodyBg = getComputedStyle(document.documentElement).backgroundColor;
  const backgrounds = Object.entries(area).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([c, a]) => ({ color: c, share: a }));
  const tot = backgrounds.reduce((s, b) => s + b.share, 0) || 1;
  backgrounds.forEach((b) => (b.share = Math.round((b.share / tot) * 100)));
  const textColors = count(textEls.map((el) => getComputedStyle(el).color)).slice(0, 6).map(([c, n]) => ({ color: c, count: n }));
  const controls = all.filter((el) => el.matches("button, a[class*=btn], a[class*=button], [role=button], input, .card, [class*=card]"));
  const radius = count(controls.map((el) => getComputedStyle(el).borderRadius).filter((v) => v && v !== "0px").map((v) => (parseFloat(v) >= 999 ? "pill" : v))).slice(0, 6).map(([v, n]) => ({ value: v, count: n }));
  const shadows = count(all.map((el) => { const v = getComputedStyle(el).boxShadow; return v === "none" ? "" : layers(v).filter((l) => !/^rgba\([^)]*,\s*0\)/.test(l)).join(", "); }).filter(Boolean)).slice(0, 4).map(([v, n]) => ({ value: v, count: n }));
  const durations = count(all.flatMap((el) => getComputedStyle(el).transitionDuration.split(",").map((d) => d.trim())).filter((d) => d && d !== "0s")).slice(0, 5).map(([v, n]) => ({ value: v, count: n }));
  const easings = count(all.flatMap((el) => { const s = getComputedStyle(el); return s.transitionDuration === "0s" ? [] : layers(s.transitionTimingFunction); })).slice(0, 4).map(([v, n]) => ({ value: v, count: n }));
  const animations = new Set(all.map((el) => getComputedStyle(el).animationName).filter((v) => v && v !== "none")).size;
  const root = document.querySelector("main") || document.body;
  const sections = [...root.children].filter((el) => vis(el) && el.getBoundingClientRect().height > 160);
  // Space from a section's top edge to its first line of text: the rhythm a reader sees, wherever the padding lives.
  const sectionPadding = count(sections.slice(1).map((el) => { const t = [...el.querySelectorAll("h1,h2,h3,p,span,a")].find((x) => vis(x) && x.textContent.trim().length > 1); return t ? Math.round((t.getBoundingClientRect().top - el.getBoundingClientRect().top) / 8) * 8 : 0; }).filter((v) => v > 0)).slice(0, 5).map(([v, n]) => ({ px: +v, count: n }));
  const bodyP = (() => { const ps = [...document.querySelectorAll("p")].filter((el) => vis(el) && el.textContent.trim().length > 40); const top = count(ps.map((el) => px(getComputedStyle(el).fontSize)))[0]; return top ? ps.find((el) => px(getComputedStyle(el).fontSize) === +top[0]) : first("p"); })();
  const h1 = first("h1");
  const container = h1 ? (() => { let el = h1; while (el.parentElement && el.parentElement !== document.body && el.parentElement.getBoundingClientRect().width < innerWidth - 2) el = el.parentElement; return Math.round(el.getBoundingClientRect().width); })() : null;
  const nav = document.querySelector("header, nav");
  const cta = [...document.querySelectorAll("a, button")].find((el) => vis(el) && el.getBoundingClientRect().top < innerHeight && parseFloat(getComputedStyle(el).paddingLeft) >= 12 && getComputedStyle(el).backgroundColor !== "rgba(0, 0, 0, 0)");
  return {
    title: document.title,
    type: { h1: font(h1), h2: font(first("h2")), h3: font(first("h3")), body: font(bodyP), nav: font(nav && [...nav.querySelectorAll("a")].find(vis)), button: font(cta) },
    families, sizes,
    colors: { body: bodyBg, backgrounds, text: textColors, cta: cta ? getComputedStyle(cta).backgroundColor : null },
    radius, shadows,
    motion: { durations, easings, keyframeAnimations: animations },
    layout: { pageHeight: document.documentElement.scrollHeight, navHeight: nav ? Math.round(nav.getBoundingClientRect().height) : null, heroHeight: sections[0] ? Math.round(sections[0].getBoundingClientRect().height) : null, sections: sections.length, container, sectionPadding },
    cssVariables: [...document.styleSheets].reduce((n, sh) => { try { return n + [...sh.cssRules].filter((r) => r.selectorText === ":root").reduce((m, r) => m + [...r.style].filter((p) => p.startsWith("--")).length, 0); } catch { return n; } }, 0),
  };
}

// Hides cookie and consent layers so they do not cover the first screen. Nothing is clicked or accepted.
function hideConsent() {
  const known = "#onetrust-consent-sdk, #CybotCookiebotDialog, #didomi-host, #usercentrics-root, .cc-window, #cookie-law-info-bar, [id*=cookie-banner], [class*=cookie-banner], [aria-label*=cookie i], [aria-label*=consent i]";
  document.querySelectorAll(known).forEach((el) => el.style.setProperty("display", "none", "important"));
  for (const el of document.body.querySelectorAll("*")) {
    const s = getComputedStyle(el);
    if (s.position !== "fixed" && s.position !== "sticky") continue;
    const r = el.getBoundingClientRect();
    if (r.height > innerHeight * 0.7 || r.top < 40) continue;
    if (/cookie|consent|gdpr|privacy preferences|tracking|\u00e7erez/i.test(el.textContent || "")) el.style.setProperty("display", "none", "important");
  }
}

function md(t) {
  const n = (v) => (Number.isFinite(Number(v)) ? Number(v) : "?");
  const c = (v) => clean(v, 160);
  const f = (x) => x ? `${clean(x.family, 60)} ${n(x.size)}px / ${n(x.weight)} / lh ${x.lineHeight === "normal" ? "normal" : n(x.lineHeight)} / ls ${n(x.letterSpacing)}${x.transform !== "none" ? " / " + clean(x.transform, 20) : ""}` : "not observed";
  return [
    `# ${clean(t.url, 200)}`, "", `Captured ${t.date}. Title: ${clean(t.title)}`, "",
    "## Type", ...["h1", "h2", "h3", "body", "nav", "button"].map((k) => `- ${k}: ${f(t.type[k])}`),
    `- families: ${t.families.map((x) => `${clean(x.family, 60)} (${x.count})`).join(", ")}`,
    `- size scale: ${t.sizes.map((x) => n(x.px)).sort((a, b) => a - b).join(", ")}`, "",
    "## Colour", `- body: ${c(t.colors.body)}`, `- backgrounds by area: ${t.colors.backgrounds.map((b) => `${c(b.color)} ${n(b.share)}%`).join(", ")}`,
    `- text: ${t.colors.text.map((x) => c(x.color)).join(", ")}`, `- primary action: ${t.colors.cta ? c(t.colors.cta) : "not observed"}`, "",
    "## Shape", `- radius: ${t.radius.map((r) => `${c(r.value)} (${n(r.count)})`).join(", ") || "none"}`, `- shadows: ${t.shadows.map((s) => c(s.value)).join(" / ") || "none"}`, "",
    "## Motion", `- durations: ${t.motion.durations.map((d) => c(d.value)).join(", ") || "none"}`, `- easings: ${t.motion.easings.map((d) => c(d.value)).join(", ") || "none"}`, `- keyframe animations: ${n(t.motion.keyframeAnimations)}`, "",
    "## Layout", `- container: ${n(t.layout.container)} px, nav ${n(t.layout.navHeight)} px, hero ${n(t.layout.heroHeight)} px`,
    `- top-level sections: ${n(t.layout.sections)}, vertical padding: ${t.layout.sectionPadding.map((p) => n(p.px)).join(", ") || "not observed"}`, `- page height: ${n(t.layout.pageHeight)} px`,
    `- mobile: h1 ${f(t.mobile?.type.h1)}, body ${f(t.mobile?.type.body)}`, "",
  ].join("\n");
}

const clear = (c) => !c || c === "rgba(0, 0, 0, 0)" || c === "transparent";
const browser = await launch();
let code = 0;
try {
  const result = { url, date: new Date().toISOString().slice(0, 10) };
  for (const [label, vp] of [["desktop", { width: 1440, height: 900 }], ["mobile", { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }]]) {
    const { isMobile, hasTouch, deviceScaleFactor, ...viewport } = vp;
    const ctx = await readOnlyContext(browser, { viewport, isMobile, hasTouch, deviceScaleFactor: deviceScaleFactor || 1 });
    const page = await ctx.newPage();
    // Every request the page makes must go to a public address (checked once per host). Redirect hops are not
    // routed by Playwright, so the final address of the page and of every frame is checked again after loading.
    const hostOk = new Map();
    const allowed = async (u) => {
      let h;
      try { h = new URL(u).hostname; } catch { return true; }
      if (!/^https?:/.test(u)) return true;
      if (!hostOk.has(h)) hostOk.set(h, await publicHost(h));
      return hostOk.get(h);
    };
    await page.route("**/*", async (route) => ((await allowed(route.request().url())) ? route.fallback() : route.abort()));
    const r = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45000 });
    for (const fr of page.frames()) {
      if (!(await allowed(fr.url()))) throw new Error(`redirected to a non-public address: ${clean(fr.url(), 120)}`);
    }
    await sleep(2500);
    for (let i = 0; i < 10 && CHECK.test(await page.title()); i++) await sleep(1000);
    // A bot check can answer 403 first and clear by itself, so the title decides, not the first status.
    if (CHECK.test(await page.title()) || (r && r.status() >= 400 && !(await page.evaluate(() => document.body && document.body.innerText.length > 500)))) {
      throw new Error(`blocked or failed (HTTP ${r ? r.status() : "?"}, "${clean(await page.title(), 80)}")`);
    }
    fs.mkdirSync(dir, { recursive: true });
    await warm(page, label === "desktop" ? 8 : 10);
    await page.evaluate(hideConsent);
    await page.screenshot({ path: path.join(dir, `${label}.jpg`), type: "jpeg", quality: 82 });
    const h = await page.evaluate(() => document.documentElement.scrollHeight);
    await page.screenshot({ path: path.join(dir, `${label}-full.jpg`), type: "jpeg", quality: 75, fullPage: true, clip: { x: 0, y: 0, width: viewport.width, height: Math.min(h, maxH, label === "mobile" ? 8000 : maxH) } });
    const m = await page.evaluate(measure);
    if (label === "desktop") { Object.assign(result, m); if (clear(result.colors.body)) result.colors.body = result.colors.backgrounds[0]?.color || "not observed"; }
    else result.mobile = { type: m.type, layout: m.layout };
    await ctx.close();
  }
  fs.writeFileSync(path.join(dir, "tokens.json"), JSON.stringify(result, null, 2));
  fs.writeFileSync(path.join(dir, "tokens.md"), md(result));
  console.log(`${url}: ${dir} (desktop.jpg, desktop-full.jpg, mobile.jpg, mobile-full.jpg, tokens.md)`);
} catch (err) {
  console.error(`${url}: ${String(err.message).split("\n")[0]}`);
  code = 1;
} finally {
  await browser.close();
}
process.exit(code);
