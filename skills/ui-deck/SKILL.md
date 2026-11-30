---
name: ui-deck
description: Reference-first design directions from seven curated galleries of live websites (Land-book, Lapa Ninja, Landingfolio, SaaS Landing Page, One Page Love, Recent/Godly, Awwwards). Use before designing or redesigning any page, landing, website, app screen or UI, when asked for design references, inspiration, directions, a mood board, "make it look better", "it looks AI-generated", or "show me options". Scans the galleries, captures and measures the live reference sites, builds three distinct directions, and presents them side by side in a deck for the user to pick.
---

# ui-deck

A design starts from screens that exist, not from adjectives. ui-deck finds those screens in seven curated
galleries, measures the live sites behind them, turns them into three distinct directions, and puts everything in
one deck so the person picks with their eyes. No direction is built before references are chosen, and no screen is
built before a direction is picked.

## The seven sources

References come only from these galleries (details, URL patterns and quirks: `references/galleries.md`):

| Gallery | Best for |
|---|---|
| [Land-book](https://land-book.com/) | Broad landing and marketing pages; page types (pricing, about, sign-up, product, blog) |
| [Lapa Ninja](https://www.lapa.ninja/) | Large catalogue by industry and style (SaaS, fintech, AI, bento grid, 3D, typography) |
| [Landingfolio](https://www.landingfolio.com/) | Page types (landing, pricing, about, login, sign-up, 404) and section components |
| [SaaS Landing Page](https://saaslandingpage.com/) | SaaS and B2B product sites, tagged by industry and tech stack |
| [One Page Love](https://onepagelove.com/) | Single-page sites, portfolios, launches, apps; tagged by style |
| [Recent](https://recent.design/?ref=godly) (Godly) | Recent high-craft sites, motion, launch videos, App Store screenshots |
| [Awwwards](https://www.awwwards.com/) | Award-level, experimental and expressive sites |

When the person gives their own reference screen, it leads and the galleries fill the gaps. Every other
reference comes from these seven. A gallery is a door: the reference is the live site behind it, captured today.

## Step 0: Brief

Write `design-refs/brief.md` (under 30 lines) before searching:

- **Mode** of the screen (not of the product): Persuade (landing, pricing, campaign: bold and distinctive),
  Operate (dashboard, editor, settings: scanning and consistency first), Read (docs, articles), Showcase
  (portfolio, gallery: the work leads).
- Who arrives, and what they want at that moment. The one primary action.
- The key screen the directions will be built on, and the sections it must have (a public site's home page
  includes the header with navigation and a multi-column footer).
- Constraints: platform, existing design system or brand, languages.
- **Search plan**: 2 or 3 queries (industry, page type, style) and the galleries that fit each, using the table in
  `references/galleries.md`. Operate screens are found through SaaS galleries (SaaS Landing Page, Lapa Ninja
  SaaS, Landingfolio): the product shots on those pages and the live product are the reference.

If something unknown would change the result, ask; otherwise write the assumption in the brief.

## Step 1: Scan

Run the scanner for each query. It needs Node 18+ and Playwright (`npm i -g playwright && npx playwright install chromium`).

```bash
node <skill-dir>/scripts/scan.mjs "<query>" [--type pricing] [--sites landbook,lapa] --out design-refs/scan
```

It saves a screenshot of every gallery listing, opens the first entries to find each live site, and writes
`design-refs/scan/candidates.md` (live URL, title, gallery, gallery entry) plus a list of entries it could not
resolve. Awwwards blocks automated browsers: run the web search the scanner prints
(`site:awwwards.com/sites <query>`) and take the live site from the result.

Then look. Open every listing screenshot with your image reader. A candidate you have not seen is not a candidate.

## Step 2: Shortlist and capture

Pick 6 to 9 live sites for the key screen:

- At least 4 different galleries are represented. Awwwards and Recent are checked on every Persuade and Showcase brief.
- Only shipped, live sites. Concept shots, Dribbble-style mockups and template demos are not references.
- Each pick earns its place with something concrete to take: layout skeleton, type scale, density, a section
  pattern, real material (photography, illustration, product shots), motion.

Capture and measure each one:

```bash
node <skill-dir>/scripts/capture.mjs <live-url> --out design-refs
```

This writes `design-refs/<site>/desktop.jpg`, `desktop-full.jpg`, `mobile.jpg`, `mobile-full.jpg` and
`tokens.md` (type scale, families, colours by area, radius, shadows, spacing rhythm, motion durations and easing,
container width). The page is opened read-only: write requests (POST, PUT, PATCH, DELETE) are aborted and WebSockets are closed, so nothing is submitted.

Open every capture. Write `design-refs/NOTES.md`, one block per reference: live URL, gallery entry URL, what to
take (specific and measured: "h1 76px / 500 / -3.4 tracking", "4px radius on every control", "80px between
sections"), and what to leave. Keep 3 to 6 references; drop the rest.

Take structure, proportion, density, rhythm and measurements. Never copy a brand: its logo, exact colours, custom
typeface, copy, illustrations or photography stay with it.

## Step 3: Three directions

Rules and the direction contract: `references/directions.md`. In short:

1. Pick the material each direction is made of (real product screenshots, photography, illustration, a type
   family, a brand shape). A direction with no material is not built.
2. Build the key screen three times, as real code in the project when there is one (`?direction=a|b|c`), otherwise
   as standalone HTML. Each direction rests on a different main reference and differs in type, palette, density
   and layout skeleton, not only colour. Each has one signature element.
3. Capture each direction at 1440 and 390 wide.

## Step 4: Deck and decision

Write `design-refs/deck.json` (format at the top of `scripts/deck.mjs`) and build the deck:

```bash
node <skill-dir>/scripts/deck.mjs design-refs/deck.json            # deck.html beside the images
node <skill-dir>/scripts/deck.mjs design-refs/deck.json --inline   # one self-contained file to send or publish
```

The deck shows every reference (first screen, live link, gallery link, take and leave) and the three directions
side by side with a desktop and mobile switch, the signature, type, palette and the references each one is built
on. Mark your recommendation. Show the deck (open it, publish it where your environment allows, or send the
file), then ask the person to pick. Offer one more round if they want a mix; render the mix, do not describe it.

Record the decision in `design-refs/direction.md`: the chosen direction, the rejected ones and why, and the
contract (palette strategy, type families and scale, spacing rhythm, radius and shape, motion, layout skeleton,
signature element, material). That file governs the build. Delete the code of rejected directions.

Do not start building screens before the person has picked.

## Report

When the step ends, report: the queries and galleries used, the chosen references (live URL and gallery entry
each), the deck path or link, the pick, and any gallery that failed or was blocked.

## Etiquette

The galleries are run by small teams. Scan at the default pace, do not loop the scanner, do not log in, and never
work around a block (a bot check that does not clear by itself, a 403). Link back to the gallery entry wherever a
reference is shown.

## When something fails

| Symptom | Do |
|---|---|
| `Playwright not found` | `npm i -g playwright && npx playwright install chromium` |
| A gallery returns 403 or a bot check page | Skip it this run, note it in the report, use the others; try again later |
| Few candidates resolved | Open the listing screenshot and the unresolved entries in `candidates.md`; the live link is the entry's Visit button |
| `capture.mjs` says blocked | Pick another reference; do not retry in a loop |
| Cookie layer still covers a capture | Note it; the measurements in `tokens.md` are unaffected |
