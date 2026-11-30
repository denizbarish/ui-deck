# ui-deck

Reference-first design for AI coding agents. Before your agent designs a page, ui-deck makes it look at real,
shipped websites from seven curated galleries, measure them, and put three distinct design directions in front of
you as one side-by-side deck. You pick with your eyes; the agent builds what you picked.

Without references, an agent falls back on its defaults: a centered hero, a gradient headline, three feature
cards. ui-deck replaces that with a short, repeatable process:

1. **Brief**: the screen, its mode (persuade, operate, read, showcase), the one primary action, a search plan.
2. **Scan**: search the galleries, screenshot every listing, resolve each entry to its live site.
3. **Capture**: screenshot the shortlisted live sites at 1440 and 390 and measure their type scale, colours,
   radius, shadows, spacing rhythm and motion from computed styles.
4. **Directions**: build the key screen three times, each on a different reference, different in type, palette,
   density and layout.
5. **Deck**: references and directions side by side, desktop and mobile. You pick; the choice becomes the
   contract for the build.

## The galleries

ui-deck draws only from these seven, and links back to them wherever a reference is shown:

| Gallery | Best for |
|---|---|
| [Land-book](https://land-book.com/) | Landing and marketing pages, by page type |
| [Lapa Ninja](https://www.lapa.ninja/) | Large catalogue by industry and style |
| [Landingfolio](https://www.landingfolio.com/) | Page types and section components |
| [SaaS Landing Page](https://saaslandingpage.com/) | SaaS and B2B product sites |
| [One Page Love](https://onepagelove.com/) | One-page sites, portfolios, launches, apps |
| [Recent](https://recent.design/?ref=godly) (Godly) | Recent high-craft sites and motion |
| [Awwwards](https://www.awwwards.com/) | Award-level, expressive sites |

These galleries are made by people who spend their time curating good work. If ui-deck helps you, visit them,
and support the ones that offer a paid plan.

## Install

### Claude Code

```text
/plugin marketplace add denizbarish/ui-deck
/plugin install ui-deck@ui-deck
```

### Codex, Cursor, Gemini CLI and other agents

```bash
npx skills add denizbarish/ui-deck
```

Or copy `skills/ui-deck` into your agent's skills folder.

### Requirements

Node 18 or newer and Playwright with Chromium:

```bash
npm i -g playwright
npx playwright install chromium
```

If Google Chrome is installed, ui-deck uses it first.

## Use

Ask your agent for a design and it loads the skill on its own:

```text
Redesign our pricing page. Show me directions first.
```

The scripts also run on their own:

```bash
# Search the galleries; writes design-refs/scan/candidates.md and a screenshot of every listing
node skills/ui-deck/scripts/scan.mjs "fintech" --type pricing

# Capture and measure a live reference; writes screenshots and tokens.md
node skills/ui-deck/scripts/capture.mjs https://example.com

# Build the deck from deck.json (format documented at the top of the script)
node skills/ui-deck/scripts/deck.mjs design-refs/deck.json --inline
```

| Script | Does |
|---|---|
| `scan.mjs <query> [--type T] [--sites a,b] [--resolve N]` | Searches the galleries, saves listing screenshots, resolves entries to live sites |
| `capture.mjs <url> [--name] [--out] [--allow-private]` | Captures a live site at 1440 and 390, measures its visual system; local and private addresses need `--allow-private` |
| `deck.mjs <deck.json> [--inline]` | Builds the decision deck; `--inline` makes one self-contained HTML file |

Page types for `--type`: `landing`, `pricing`, `about`, `signup`, `login`, `portfolio`, `ecommerce`, `blog`,
`product`, `mobile-app`.

## Good manners

- Live sites are opened read-only: write requests (POST, PUT, PATCH, DELETE) are aborted and WebSockets are closed, so nothing is submitted.
- Cookie layers are hidden for the screenshot, never accepted.
- The scanner runs at a polite pace and never works around a block. Awwwards blocks automated browsers, so ui-deck
  asks your agent to find entries with a web search instead.
- References are for proportion, rhythm and structure. Logos, brand colours, custom typefaces, copy and imagery
  stay with their owners.
- Captures are written to `design-refs/` in your project, which is ignored by this repo's `.gitignore`; keep them
  out of public repositories.

## License

MIT. Gallery names and trademarks belong to their owners; ui-deck is not affiliated with any of them.
