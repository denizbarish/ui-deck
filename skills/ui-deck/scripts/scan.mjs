#!/usr/bin/env node
// Scans the seven ui-deck galleries for a query and writes a shortlist of live sites.
//
// Usage: node scan.mjs <query> [--type <page-type>] [--sites a,b,c] [--resolve N] [--out DIR]
//   node scan.mjs fintech
//   node scan.mjs "ai agent" --type pricing --sites landbook,landingfolio
// Sites: landbook lapa landingfolio saaslanding onepagelove recent awwwards (default: all)
// Types: landing pricing about signup login portfolio ecommerce blog product mobile-app
// --resolve N: open the first N gallery detail pages per site to find the live site address (default 6, 0 = off)
// Output (default ./design-refs/scan): <site>-<slug>[-<type>].png listing shots, candidates.json, candidates.md
// Exit: 0 at least one gallery opened, 1 none opened, 2 usage or browser error.
import fs from "node:fs";
import path from "node:path";
import { launch, parseArgs, slugify, warm, sleep, clean, UA } from "./lib.mjs";

const args = parseArgs(process.argv.slice(2), ["type", "sites", "resolve", "out"]);
const query = args._.join(" ").trim();
if (!query && !args.type) {
  console.error(fs.readFileSync(new URL(import.meta.url)).toString().split("\n").slice(1, 11).join("\n").replace(/^\/\/ ?/gm, ""));
  process.exit(2);
}
const out = path.resolve(args.out || "design-refs/scan");
const resolveN = args.resolve === undefined ? 6 : Number(args.resolve);
if (!Number.isInteger(resolveN) || resolveN < 0) { console.error("--resolve takes a whole number, 0 or more"); process.exit(2); }
const TYPES = ["landing", "pricing", "about", "signup", "login", "portfolio", "ecommerce", "blog", "product", "mobile-app"];
if (args.type && !TYPES.includes(args.type)) { console.error(`Unknown --type ${args.type}. Known: ${TYPES.join(", ")}`); process.exit(2); }
const q = encodeURIComponent(query);
const slug = slugify(query || args.type);

// Gallery adapters. search: text search URL; types: page-type listings; detail: gallery entry pages.
const GALLERIES = {
  landbook: {
    name: "Land-book",
    search: query && `https://land-book.com/search?q=${q}`,
    types: { landing: "design/landing-page", pricing: "design/pricing-page", about: "design/about-us-page", signup: "design/sign-up-page", portfolio: "design/portfolio", ecommerce: "design/ecommerce", blog: "design/blog", product: "design/product-page" },
    base: "https://land-book.com/",
    detail: /land-book\.com\/websites\/\d+/,
  },
  lapa: {
    name: "Lapa Ninja",
    search: query && `https://www.lapa.ninja/search?q=${q}`,
    types: { portfolio: "category/portfolio", ecommerce: "category/ecommerce", "mobile-app": "category/app" },
    base: "https://www.lapa.ninja/",
    detail: /lapa\.ninja\/post\/[^/]+\/?$/,
  },
  landingfolio: {
    name: "Landingfolio",
    search: null,
    types: { landing: "inspiration/landing-page", pricing: "inspiration/pricing", about: "inspiration/about", signup: "inspiration/signup", login: "inspiration/login" },
    fallback: "inspiration/landing-page",
    base: "https://www.landingfolio.com/",
    detail: /landingfolio\.com\/inspiration\/post\//,
  },
  saaslanding: {
    name: "SaaS Landing Page",
    search: query && `https://saaslandingpage.com/?s=${q}`,
    types: {},
    base: "https://saaslandingpage.com/",
    detail: /saaslandingpage\.com\/[a-z0-9-]+\/$/,
  },
  onepagelove: {
    name: "One Page Love",
    search: query && `https://onepagelove.com/?s=${q}`,
    types: { landing: "genre/landing-page", portfolio: "genre/portfolio", ecommerce: "genre/e-commerce", product: "genre/product", "mobile-app": "genre/app" },
    base: "https://onepagelove.com/",
    detail: /onepagelove\.com\/[a-z0-9-]+$/,
  },
  recent: {
    name: "Recent (Godly)",
    search: null,
    types: { "mobile-app": "app-store-screenshots" },
    fallback: "websites",
    base: "https://recent.design/",
    detail: /recent\.design\/i\//,
  },
  awwwards: { name: "Awwwards", blocked: true },
};

// Gallery chrome, sponsors, affiliates and social links are never candidates. Matched on the link's host only,
// so ?ref=land-book.com on a live link does not drop it.
const NOISE_HOSTS = [
  "webflow.com", "framer.link", "framer.website", "shopify.pxf.io", "saasinterface.com", "x.com", "twitter.com",
  "instagram.com", "facebook.com", "linkedin.com", "youtube.com", "pinterest.com", "bsky.app", "cosmos.so",
  "threads.net", "tiktok.com", "medium.com", "discord.gg", "discord.com", "reddit.com", "cloudflare.com",
  "dribbble.com", "behance.net", "kit.com", "google.com", "apple.com", "figcomponents.com", "flowponent.com",
  "tailbits.com", "headshotpro.com", "profilepicture.ai", "prointro.com", "dannypostma.com", "mobbin.com",
  "showreel.design", "okaydev.co", "land-book.com", "lapa.ninja", "landingfolio.com", "saaslandingpage.com",
  "onepagelove.com", "recent.design", "godly.website", "awwwards.com", "carrd.co", "gumroad.com",
  "lemonsqueezy.com", "ko-fi.com", "patreon.com", "github.com",
];
const NAV = /\/(category|genre|style|tag|tags|technology|templates?|font|fonts|platform|tech|section|sections|color|year|pages|elements|about|about-us|pricing|blog|articles|letters|faq|contact-us|privacy|privacy-policy|legal|login|register|submit|pro|deals|stacks|sponsor|jobs|tools|skills|inspiration|launch-videos|og-images|app-icons|info|go)(\/|$)/;

const sites = (args.sites ? String(args.sites).split(",") : Object.keys(GALLERIES)).map((s) => s.trim()).filter(Boolean);
for (const s of sites) if (!GALLERIES[s]) { console.error(`Unknown site: ${s}. Known: ${Object.keys(GALLERIES).join(", ")}`); process.exit(2); }

function listingsFor(g) {
  const urls = [];
  if (g.search) urls.push({ url: g.search, kind: "search" });
  const t = args.type && g.types[args.type];
  if (t) urls.push({ url: g.base + t, kind: `type:${args.type}` });
  if (!urls.length && g.fallback) urls.push({ url: g.base + g.fallback, kind: "latest" });
  return urls;
}

function host(u) { try { return new URL(u).host.replace(/^www\./, ""); } catch { return ""; } }

async function links(page, detailRe) {
  return page.evaluate(({ d, noise, nav }) => {
    const h = location.host, dre = new RegExp(d), navre = new RegExp(nav);
    const own = (u) => new URL(u).host === h;
    const isNoise = (u) => { const x = new URL(u).host.replace(/^www\./, ""); return noise.some((n) => x === n || x.endsWith("." + n)); };
    const all = [...document.querySelectorAll("a[href]")].map((a) => ({ href: a.href.replace(/#.*$/, ""), text: (a.textContent || "").trim().slice(0, 80) }));
    const seen = new Set();
    const uniq = all.filter((a) => (seen.has(a.href) ? false : seen.add(a.href)));
    return {
      details: uniq.filter((a) => own(a.href) && dre.test(a.href) && !navre.test(new URL(a.href).pathname)).map((a) => a.href),
      live: uniq.filter((a) => /^https?:/.test(a.href) && !own(a.href) && !isNoise(a.href)).map((a) => a.href),
    };
  }, { d: detailRe.source, noise: NOISE_HOSTS, nav: NAV.source });
}

// On a gallery detail page the live site is the outbound link tagged with ?ref= or the first non-noise outbound link.
// Each detail opens in a fresh context: after a search page, Land-book and Lapa answer further pages in the same
// session with a bot check that never clears. The check is waited out, never solved.
const CHECK = /just a moment|attention required|bir dakika|un instant|einen moment/i;
async function resolveLive(browser, detailUrl) {
  const ctx = await browser.newContext({ userAgent: UA, locale: "en-US", viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  try {
    await page.goto(detailUrl, { waitUntil: "domcontentloaded", timeout: 25000 });
    await sleep(1500);
    for (let i = 0; i < 10 && CHECK.test(await page.title()); i++) await sleep(1000);
    if (CHECK.test(await page.title())) return { title: "", live: null };
    const title = clean(await page.title(), 200).split(/\s[|\-\u2013\u2014]\s|\son\s/)[0].trim();
    const { live } = await links(page, /$^/);
    const tagged = live.find((u) => /[?&](ref|utm_source)=/i.test(u));
    return { title, live: tagged || live[0] || null };
  } catch {
    return { title: "", live: null };
  } finally {
    await ctx.close();
  }
}

fs.mkdirSync(out, { recursive: true });
const browser = await launch();
// Galleries get a normal browsing context: their search API runs on POST and their Cloudflare check
// does not clear under request interception. Live sites are opened read-only by capture.mjs, never here.
const ctx = await browser.newContext({ userAgent: UA, locale: "en-US", viewport: { width: 1440, height: 900 } });
const found = new Map();
const report = [];
let opened = 0;

for (const key of sites) {
  const g = GALLERIES[key];
  if (g.blocked) {
    const ws = `site:awwwards.com/sites ${query || args.type}`;
    report.push({ site: key, blocked: true, webSearch: ws });
    console.log(`${key}: blocks automated browsers. Use web search: "${ws}", then capture the live site directly.`);
    continue;
  }
  const listings = listingsFor(g);
  if (!listings.length) {
    report.push({ site: key, skipped: `no listing for type "${args.type}" without a query` });
    console.log(`${key}: skipped (no "${args.type}" listing; add a query to search it)`);
  }
  for (const { url, kind } of listings) {
    const page = await ctx.newPage();
    try {
      const r = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });
      if (r && r.status() >= 400) throw new Error(`HTTP ${r.status()}`);
      await sleep(4000);
      await warm(page, 3);
      const shot = path.join(out, `${key}-${slug}${kind.startsWith("type:") && query ? "-" + args.type : ""}.png`);
      const h = await page.evaluate(() => document.documentElement.scrollHeight);
      await page.screenshot({ path: shot, fullPage: true, clip: { x: 0, y: 0, width: 1440, height: Math.min(2700, h) } });
      const { details, live } = await links(page, g.detail);
      opened++;
      for (const u of live.slice(0, 20)) {
        const k = host(u);
        if (k && !found.has(k)) found.set(k, { site: k, url: u, title: "", gallery: key, galleryName: g.name, galleryUrl: url });
      }
      let resolved = 0;
      const unresolved = [];
      for (const d of details.slice(0, resolveN)) {
        await sleep(1200); // polite pace between gallery requests
        const { title, live: lu } = await resolveLive(browser, d);
        const k = lu && host(lu);
        if (!k) { unresolved.push(d); continue; }
        resolved++;
        const prev = found.get(k);
        if (prev) { if (!prev.title) prev.title = title; }
        else found.set(k, { site: k, url: lu, title, gallery: key, galleryName: g.name, galleryUrl: d });
      }
      unresolved.push(...details.slice(resolveN, resolveN + 6));
      report.push({ site: key, listing: url, kind, shot, details: details.length, outbound: live.length, resolved, unresolved });
      console.log(`${key} (${kind}): ${details.length} entries, ${live.length} outbound, ${resolved} resolved, ${shot}`);
    } catch (err) {
      report.push({ site: key, listing: url, kind, error: String(err.message).split("\n")[0] });
      console.log(`${key} (${kind}): failed (${String(err.message).split("\n")[0]})`);
    } finally {
      await page.close();
    }
  }
}
await browser.close();

const candidates = [...found.values()];
const json = { query, type: args.type || null, date: new Date().toISOString().slice(0, 10), galleries: report, candidates };
fs.writeFileSync(path.join(out, "candidates.json"), JSON.stringify(json, null, 2));
const md = [
  `# ui-deck scan: ${query || args.type}${args.type && query ? ` (${args.type})` : ""}`,
  "",
  `Date: ${json.date}. Open every listing shot before choosing. Pick live, shipped sites only.`,
  "",
  "## Galleries",
  ...report.map((r) => r.skipped ? `- ${r.site}: skipped, ${r.skipped}` : r.blocked ? `- ${r.site}: blocked, web search \`${r.webSearch}\`` : r.error ? `- ${r.site}: failed (${r.error}) ${r.listing}` : `- ${r.site} (${r.kind}): ${r.listing} -> ${r.shot}`),
  "",
  "## Candidates",
  "",
  "| Site | Title | Gallery | Gallery entry |",
  "|---|---|---|---|",
  ...candidates.map((c) => `| ${clean(c.url, 200)} | ${clean(c.title)} | ${c.galleryName} | ${clean(c.galleryUrl, 200)} |`),
  "",
  "## Gallery entries not resolved",
  "",
  "Open these yourself if the listing shot shows a good fit; the live link is the entry's Visit button.",
  "",
  ...report.flatMap((r) => (r.unresolved || []).map((u) => `- ${r.site}: ${u}`)),
  "",
].join("\n");
fs.writeFileSync(path.join(out, "candidates.md"), md);
console.log(`${candidates.length} candidates: ${path.join(out, "candidates.md")}`);
process.exit(opened ? 0 : 1);
