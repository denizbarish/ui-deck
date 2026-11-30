# The seven galleries

Measured 2026-11-30. Galleries change their markup; when a pattern stops working, the scanner still saves the
listing screenshot, so the run is never empty.

## Which gallery for which brief

| Brief | First choice | Also |
|---|---|---|
| SaaS, B2B, developer tool, AI product | SaaS Landing Page, Lapa Ninja (`category/saas`, `category/artificial-intelligence`) | Landingfolio, Land-book |
| Fintech, banking, crypto | Lapa Ninja (`category/fintech`, `category/finance`), SaaS Landing Page (`tag/fintech`) | Land-book search |
| Pricing, about, sign-up, login, 404 | Landingfolio (`inspiration/<type>`), Land-book (`design/<type>`) | SaaS Landing Page search |
| E-commerce, product page, physical product | Land-book (`design/ecommerce`, `design/product-page`), One Page Love (`genre/e-commerce`) | Lapa Ninja (`category/ecommerce`) |
| Portfolio, studio, agency, personal | One Page Love (`genre/portfolio`), Awwwards, Recent | Lapa Ninja (`category/portfolio`, `category/studio`) |
| Launch, waitlist, event | One Page Love (`genre/launching-soon`, `genre/event`), Recent | Land-book |
| Mobile app marketing | One Page Love (`genre/app`), Lapa Ninja (`category/app`) | Recent (`app-store-screenshots`) |
| Expressive, motion, 3D, experimental | Awwwards, Recent | One Page Love (`style/3d`, `style/scroll-effects`), Lapa Ninja (`category/3d-websites`) |
| Dashboard, app UI (Operate) | SaaS Landing Page, Lapa Ninja SaaS: product shots on the page and the live product | Landingfolio components |
| Editorial, content, blog | Land-book (`design/blog`, `design/blog-post`), One Page Love (`style/editorial`) | Lapa Ninja (`category/magazine`) |

## Land-book: land-book.com

- Search: `https://land-book.com/search?q=<query>`
- Page types: `https://land-book.com/design/<landing-page|pricing-page|about-us-page|sign-up-page|portfolio|ecommerce|blog|blog-post|product-page|product-listing-page|case-study|career-page>`
- Also: `/sections` (page sections), `/motion`, `/headlines`.
- Listing cards link straight to the live site (tagged `?ref=land-book.com`); entry pages are `/websites/<id>-<slug>`
  with the same link on **Visit**.
- Quirk: Cloudflare in front. After a search page, further pages in the same browser session get a bot check
  that does not clear, so the scanner opens each entry in a fresh session. Repeated runs in a short time get a
  403 for a while; wait, do not retry in a loop.

## Lapa Ninja: lapa.ninja

- Search: `https://www.lapa.ninja/search?q=<query>` (results come from a search API over POST, so the page must
  run its scripts).
- Categories: `https://www.lapa.ninja/category/<saas|business|minimal|agency|portfolio|studio|web3|3d-websites|ecommerce|technology|corporate|productivity|product|artificial-intelligence|app|software|development-tools|design-tools|no-code|open-source|finance|fintech|cryptocurrency|marketing|creative|design|illustration|photography|typography|gradient|bento-grid|isometric|retro-style|blog|news|magazine|entertainment>`
- Entry pages: `/post/<slug>/`; live link tagged `?ref=lapaninja`.
- Quirk: Cloudflare, same session behaviour as Land-book.

## Landingfolio: landingfolio.com

- No text search. Page types: `https://www.landingfolio.com/inspiration/<landing-page|pricing|about|login|signup|404>`
- Section components: `https://www.landingfolio.com/components/<hero|feature|pricing|testimonial|call-to-action|footer|header|logo-cloud|content|demo|signup|products>`
- Listing cards link straight to the live site (`?ref=landingfolio`). Sponsor and affiliate links sit in the same
  page; the scanner drops the known ones, check the rest by eye.
- The listing is not filtered by your query: use it for page-type patterns, not for industry.

## SaaS Landing Page: saaslandingpage.com

- Search: `https://saaslandingpage.com/?s=<query>`
- Tags: `https://saaslandingpage.com/tag/<b2b|productivity|dark|ai|fintech|...>`; stack: `/technology/<react|next-js|tailwind-css|webflow|framer|gsap|wordpress>`
- Entry pages: `/<slug>/`; the live link is the product's own domain.
- No bot check observed.

## One Page Love: onepagelove.com

- Search: `https://onepagelove.com/?s=<query>`
- Genres: `https://onepagelove.com/genre/<portfolio|landing-page|product|launching-soon|app|service|personal|event|informational|music-related|experimental|restaurant|finance|startup|saas|photography|game|product-physical|e-commerce|sport>`
- Styles: `https://onepagelove.com/style/<illustrative|scroll-effects|minimal|flat-design|typographic|fun|horizontal-layout|retro-vintage|3d|gradients|brutalism|narrow|grunge|modular|glassmorphism|futuristic|pixel-art|editorial|bold>`
- Entry pages: `/<slug>`; live link tagged `?ref=onepagelove`.
- Many entries are templates for sale (`/templates`); a template demo is not a reference.

## Recent (Godly): recent.design

- `https://recent.design/?ref=godly`. No text search; `/websites` lists recent sites, newest first.
- Other feeds: `/launch-videos`, `/app-store-screenshots`, `/app-icons`, `/og-images`.
- Entry pages: `/i/<id>-<slug>`; live link on the entry, often tagged `?ref=godly`.
- The home feed mixes live sites with concept shots and motion studies. Only entries with a live website count
  as references; a concept can inspire a micro-interaction, never a direction.

## Awwwards: awwwards.com

- Blocks automated browsers (403), so the scanner does not open it.
- Find entries with web search: `site:awwwards.com/sites <query>` (also `site:awwwards.com/websites <category>`).
  The result title names the site; open the live site itself with `capture.mjs`.
- Awwwards favours expressive, heavy sites. Check the live site's speed and mobile view before choosing it as the
  base of an Operate screen.
