// Shared helpers for ui-deck scripts: Playwright loading, browser launch, polite page setup.
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const require = createRequire(import.meta.url);

export const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

function candidates() {
  const dirs = [];
  try { dirs.push(execSync("npm root -g", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim()); } catch {}
  dirs.push("/usr/local/lib/node_modules", "/opt/homebrew/lib/node_modules");
  try {
    const bin = execSync("command -v playwright", { shell: "/bin/sh", stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
    if (bin) dirs.push(path.dirname(path.dirname(fs.realpathSync(bin))));
  } catch {}
  return dirs;
}

// Finds Playwright in the project, then in global installs. Exits with an install hint when missing.
export function loadPlaywright() {
  const fromCwd = createRequire(path.join(process.cwd(), "noop.js"));
  for (const name of ["playwright", "playwright-core"]) {
    for (const req of [fromCwd, require]) { try { return req(name); } catch {} }
    for (const dir of candidates()) {
      try { return require(path.join(dir, name)); } catch {}
    }
  }
  console.error("Playwright not found. Install it: npm i -g playwright && npx playwright install chromium");
  process.exit(2);
}

// Prefers installed Chrome (fewer bot blocks), then bundled Chromium, then any cached Chromium build.
export async function launch() {
  const { chromium } = loadPlaywright();
  const tries = [{ channel: "chrome" }, {}];
  const cache = process.env.PLAYWRIGHT_BROWSERS_PATH ||
    (process.platform === "darwin" ? path.join(os.homedir(), "Library", "Caches", "ms-playwright") : path.join(os.homedir(), ".cache", "ms-playwright"));
  try {
    for (const d of fs.readdirSync(cache).filter((d) => /^chromium-\d+$/.test(d)).sort().reverse()) {
      for (const exe of [
        "chrome-mac/Chromium.app/Contents/MacOS/Chromium",
        "chrome-mac-arm64/Chromium.app/Contents/MacOS/Chromium",
        "chrome-linux/chrome",
        "chrome-win/chrome.exe",
      ]) {
        const p = path.join(cache, d, exe);
        if (fs.existsSync(p)) tries.push({ executablePath: p });
      }
    }
  } catch {}
  for (const t of tries) {
    try { return await chromium.launch(t); } catch {}
  }
  console.error("No browser could be launched. Run: npx playwright install chromium");
  process.exit(2);
}

// A context that never sends writes: forms, analytics beacons and sign-ups are aborted.
// allowHosts (optional RegExp on the request host) lets a trusted host receive non-GET requests, e.g. a gallery search API.
export async function readOnlyContext(browser, opts = {}, allowHosts = null) {
  const ctx = await browser.newContext({ userAgent: UA, locale: "en-US", serviceWorkers: "block", ...opts });
  await ctx.route("**/*", (route) => {
    const m = route.request().method();
    if (m === "GET" || m === "HEAD" || m === "OPTIONS") return route.continue();
    if (allowHosts && allowHosts.test(new URL(route.request().url()).host)) return route.continue();
    return route.abort();
  });
  // WebSockets bypass route(): close them so chat widgets and live channels send nothing.
  if (typeof ctx.routeWebSocket === "function") await ctx.routeWebSocket(/.*/, (ws) => ws.close());
  return ctx;
}

export function slugify(s) {
  return String(s).toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "item";
}

// Parses --flag value, --flag=value and boolean --flag. A flag that takes a value but gets none is a usage error.
export function parseArgs(argv, flags) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith("--")) { out._.push(a); continue; }
    const eq = a.indexOf("=");
    const k = eq > 0 ? a.slice(2, eq) : a.slice(2);
    if (!flags.includes(k)) { out[k] = true; continue; }
    const v = eq > 0 ? a.slice(eq + 1) : argv[++i];
    if (v === undefined || v === "" || v.startsWith("--")) { console.error(`--${k} needs a value`); process.exit(2); }
    out[k] = v;
  }
  return out;
}

// One line, no table pipes, bounded length: page titles and font names are untrusted text an agent will read.
export function clean(s, max = 120) {
  return String(s ?? "").replace(/[\r\n\t]+/g, " ").replace(/\|/g, "/").replace(/[<>`]/g, "").trim().slice(0, max);
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Scrolls through the page so lazy sections and images load, then returns to the top.
export async function warm(page, steps = 6) {
  for (let i = 0; i < steps; i++) { await page.mouse.wheel(0, 900); await sleep(500); }
  await page.evaluate(() => window.scrollTo(0, 0));
  await sleep(600);
}
