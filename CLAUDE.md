# Mass & Grass: handoff notes for Claude

Read this first. It carries everything from the earlier sessions, so a new session (or a new
Claude account) can continue without losing context.

## Working with the owner

- Reply in Palestinian Arabic, short and direct.
- The owner pre-approves routine steps ("وافق على كل اشي"): don't ask for confirmation on
  normal work; commit and push when a change is done and tested.
- Show every change as a preview (a claude.ai artifact built with `tools/build_preview.py`).
- They want real photos, never drawn or code-built imitations of real objects. Code-made 3D
  models and drawn calendar hardware were rejected.
- Style: simple paper. The whole site sits on one real paper texture (`assets/paper/paper.webp`, a
  seamless tile; `paper-dark.webp` in dark mode), and the work is laid on it like objects on a table
  (prints with a white border, cut-out stickers, garments). Light type: IBM Plex Sans Arabic, weights
  200–600, headings at 300. Ink buttons with 3px corners; tabs and filters are plain text with an
  underline, never pills or coloured chips; dialogs are paper sheets. Clay is only an accent. Earlier
  looks the owner replaced: Marhey + Rubik fonts, a glass theme, the big animated home.
- Sales are digital: every product has an order button that opens the order sheet. Pay by card comes
  first (the piece's own `checkout` link, else `content/settings.json` → `shop.link`; empty = "coming
  soon"), then WhatsApp / e-mail / Instagram. Contact and shop links in `settings.json` are still empty.
- Copy is standard Arabic (فصحى بسيطة), never colloquial, with the usual shop terms: اللوحات، الملصقات،
  التقويم السنوي، الملابس والحقائب، البطاقات البريدية (not ستيكرات / كاليندر / بوست كارد). Keep text short and
  skip instructions: let people explore (hints and eyebrows are empty strings, and `[data-t]:empty`
  hides them). Imperatives are plural (اطلبوها، الصقوها), never feminine singular. Story narration
  stays in Farah's first person; the calendar's folk proverbs stay as they are.
- Numbers are Western digits (0-9) in both languages: `MG.num`/`MG.pad` never localise, and content
  JSON has no Arabic-Indic digits.
- Header: the logo in the middle; on wide screens the sections run in a line under it that sticks to
  the top (a small logo appears in it once the big one scrolls away), with the story link and EN at
  the sides. On phones (≤900px) the logo bar sticks and a three-line button opens a full-screen paper
  menu (`renderMenu()` in `shell.js`: home, the sections, the story, support, theme). The story is
  not a collection; the story page ends with a support section. Donation and Ko-fi links go in
  `content/settings.json` → `support` (`donate`, `kofi`); empty means "coming soon".

## Where the work stands

Branch with all the work: `main` (the default branch; renamed from `claude/clever-brown-tvlhfo`). Every push to `main` goes live.

| Page | Path | State |
|---|---|---|
| Home | `/` (`index.html`) | ready (simple, paper): the six collections laid on the paper as real objects in a loose grid (a taped print, scattered stickers, a wall calendar with the real binding, a printed hoodie, two postcards, a sketchbook for "more designs"); each is a link to its page. Under them a short note on Farah's story (portrait, two lines, link); the owner will talk about this part later. Code: `assets/js/home.js`, `assets/css/home.css`, `content/home.json` (`table` holds each object's photos). |
| Paintings (اللوحات) | `/paintings/` | ready: pegged line + text filters + grid; price under the title; `checkout` per painting |
| Stickers (الملصقات) | `/stickers/` | ready |
| Calendar (التقويم السنوي) | `/calendars/` | ready: real wire-o binding photo, WebGL page flip (page swings behind the calendar), no sound |
| Clothes & bags (الملابس والحقائب) | `/cloth/` | ready: hoodies, sweatshirts, tote bags, caps in one display, kinds row on top; grid shows the piece first, the painting on hover. `/hoodies/` redirects here |
| Postcards (البطاقات البريدية) | `/postcards/` | ready: cards rise from an envelope as a column, flip to the back (stamp + postmark), write-your-own-card, grid |
| Story (الحكاية) | `/story/` | ready: "Farah's map". A painted SVG map of the Gaza Strip (real OSM outline) stays on screen (sticky; on phones on top) while ink-bordered story panels scroll past (after Codrops' animated map path + SBS "The Boat"). Farah's watercolour face walks dashed routes between real places: al-Jalaa → az-Zawayda 2023 → al-Jalaa 2025 → a small office at al-Saraya (2025) → Deir al-Balah → bombed home → Tel al-Hawa → the office. Farah is the only person in the story: Ahmed was removed at the owner's request (map token, routes, text, portrait and images). Faces change mood (happy, worried, sad, joyful) and the map darkens in the hard chapters. Each step has `photos` (empty = a placeholder frame). Farah's portrait with her bio at the end, then the support section. |
| More designs (تصاميم متنوعة) | `/designs/` | not started (`ready:false` in site.json) |

Ideas discussed but dropped: 3D orbit view of products (dropped by the owner).

## How the site is built

- Static site, vanilla JS, Arabic RTL with an English toggle. No build step.
- All text lives in `content/*.json` as `{ "ar": "…", "en": "…" }`; each page points to its file
  with `<meta name="mg-content">`. Nav comes from `content/site.json` → `collections`
  (link is `/${id}/`, `ready:false` shows "قيد التجهيز").
- Shared shell `MG` in `assets/js/shell.js` (`MG.ready`, `$`, `$$`, `L`, `t`, `esc`, `MG.num`,
  `MG.onLang`, `MG.openOrder`, `MG.reduced`, `MG.finePointer`); `a[data-order]` opens the order sheet.
- Page code: `assets/js/<page>.js` + `assets/css/<page>.css`.
- Type scale tokens in `main.css` (`--fs-hero`, `--fs-h1`, `--fs-h2`, `--fs-h3`, `--fs-body`): page titles use
  `--fs-h1`, section titles `--fs-h2`, item/lightbox titles `--fs-h3`; use the tokens instead of new clamps.
  Surfaces: `--paper` + `--paper-img` (texture; repeat it on anything sticky or a dialog so it matches),
  `--sheet` (white print border), `--lift` / `--lift-hi` (shadows of things resting on paper).
- Global CSS has `img,canvas{max-width:100%}`: give wide canvases `max-width:none`.
- Page-to-page transitions use cross-document View Transitions (`@view-transition` in `main.css`).
- `--head` (header height) is set by `shell.js` for anything sticky under the header.
- Run locally: `python3 -m http.server 8765` and open `http://localhost:8765/`.
- Test with Playwright (Chromium is preinstalled in cloud sessions), desktop and mobile widths,
  and check the console for JS errors before pushing.

## Domain and hosting

- Domain: https://www.massandgrass.com. Every page has a canonical URL and absolute `og:image`/`og:url`
  on that domain; `sitemap.xml`, `robots.txt`, `404.html` and `CNAME` (for GitHub Pages) are at the root.
- Hosting: Cloudflare Pages project `mass-grass` (https://mass-grass.pages.dev) connected to the GitHub repo
  (now `mgmassandgrass-art/Mass-Grass`), production branch `main`, no build command, output = repo root.
  Every push to `main` redeploys the site. The domain massandgrass.com was bought on Cloudflare.
- www.massandgrass.com is live. The bare massandgrass.com had no DNS record yet (add it under Custom domains).
- `_redirects` sends repository-only files (CLAUDE.md, .claude/, tools/, docs/, studio/, .pages.yml) to the
  home page; Pages redirects only allow 3xx codes, not 404.
- The session's network allow-list includes massandgrass.com and mass-grass.pages.dev, so curl can check the
  live site. Chromium through the proxy needs `ignore_https_errors=True` and `wait_until='load'`.

## Content panel (Pages CMS)

- The owner edits content at https://app.pagescms.org (sign in with GitHub, pick Mass-Grass, branch `main`).
  The panel is configured by `.pages.yml`; every save is a commit on `main`, so it goes live.
- What the panel edits lives in files of its own, so a save can never drop page settings:
  `content/catalog/paintings.json` (the paintings; `content/paintings.json` points at it with
  `"itemsFile"`) and `content/settings.json` (contact, shop and support links, merged into `MG.site`).
  `shell.js` and `build_preview.py` both load `itemsFile`; `tidyItem()` in `shell.js` fills what a
  panel entry may leave out (ratio arrives as "4:5", empty id, no palette/motif).
- Uploads go to `assets/uploads/`; `.github/workflows/optimize-uploads.yml` runs
  `tools/optimize_uploads.py` on each upload: JPG/PNG/HEIC become WebP (max 2000 px) and the content
  files are re-pointed; the workflow also runs on `content/**` changes, because a panel save made after
  the conversion can still name the original .jpg. Claude can edit the same JSON files directly.
- When the owner replaces an entry in the panel, fields such as `sample` carry over: check new real
  paintings have `"sample": false`.
- Next sections to add to the panel: stickers, postcards, calendar months, cloth.

## Previews

Whole site as one linked artifact: `python3 tools/build_site.py OUT_DIR` bundles every page
(home, paintings, stickers, calendars, cloth, postcards, story) into self-contained files whose nav
links point at each other (`index.html`, `paintings.html`, …); publish `index.html` with the others
as `files`. Current link: https://claude.ai/artifact/GJLaXvWzK6iE6MJmD5XbTK. Fonts come from Google Fonts,
which the artifact viewer allows. Local Playwright screenshots need `ignore_https_errors=True` for the
fonts to load through the session proxy.

Single pages:

`python3 tools/build_preview.py <page path> <out.html>` inlines the page, its CSS/JS/JSON and
`/assets/...` images into one HTML file, then publish it as an artifact.
`tools/preview_links.json` maps site paths to artifact URLs so nav links jump between previews.
Artifacts belong to the account that published them: on a new account publish new ones and
update `tools/preview_links.json` with the new URLs, then rebuild all pages so links point right.

## Brand logo

`assets/brand/logo.svg` is the owner's logo (MASS& / GRASS lettering, #463928), used as a CSS mask
(`.logo-svg` in `main.css`) so it follows the text colour: brown on light, light on dark. It is in
the header, the footer and the home intro of every page, and is the favicon. The site opens in the
light theme by default; dark only when the visitor picks it (`theme.js`). The theme attribute is
`data-mg-theme` (not `data-theme`, which the artifact viewer sets from claude.ai's own theme).

## Product photos

See `.claude/skills/canva-product-photos/SKILL.md` (Canva generate-image → remove-background →
export → `tools/web_image.py` to WebP) and `.claude/skills/hanging-display/SKILL.md`
(the garment display). Photos live in `assets/products/<collection>/`.
The Canva connector must be connected on the account for new photos.

## Story page notes (`assets/js/story.js`, `content/story.json`)

- Places are lat/lon in `story.json` → `places` (projected onto an 800×1000 map); `labelWest` puts a
  label on the left of its dot. Steps say where Farah is (`farah`, a place or a list of places); routes between consecutive places are built automatically. `bombed` marks
  a place as destroyed; `sway` makes the panel rock.
- The owner's watercolour portrait of Farah is cropped into
  `assets/products/story/portrait-*.webp` and the face tokens `face-*.webp`.
- Real photos: run `python3 tools/boat_sketch.py IN.jpg assets/products/story/photos/NAME.webp`
  (ink lines + flat washes on warm paper) and add `{"src": "/assets/products/story/photos/NAME.webp"}`
  to that step's `photos`.
- `strip` in `story.json` is the real outline of the Gaza Strip (OpenStreetMap data from the npm
  package `@geo-maps/countries-land-100m`); places use real coordinates (office at al-Saraya).
- Steps carry `mood` (faces in `faces` → `farah` → calm, happy, joy, worried, sad; generated in Canva from the owner's portraits, page 42 of `DAHWgLZfDEc`) and
  `dark` (0–1) which darkens the map and the section background.
- Earlier experiments (paper fold in WebGL, handwriting, watercolour/paper cut-out poses) were
  replaced; their Canva images are on pages 39-41 of the holder design `DAHWgLZfDEc`.

## Calendar flip notes (`assets/js/calendar.js`)

WebGL sheet mesh (30×72) hanging from the wire; angle 0→2π with a sag term; a depth-only quad
hides the page once it passes behind; `angleFor(screenY)` maps drag to angle. Next completes past
0.32π or on a fast upward flick. A ResizeObserver on `#pages` repaints; `sizePages()` bumps
`revealRun` so a stale reveal never draws at the old size.

## Next steps

1. Build "تصاميم متنوعة" (`/designs/`).
2. Fill real contact details (WhatsApp, Instagram, e-mail) in `content/site.json`.
3. Replace sample art with real scans; write the story section on the home page.
5. Connect www.massandgrass.com to the Pages project, then build the content panel.

## New shop (Oct 2026): prototype v38 + Worker backend

- `prototype/` is the live site on www.massandgrass.com, served by the Worker `mass-grass` (`worker/`, static assets +
  API, D1 database `mass-grass`). The old Pages site is untouched; deleting the route `www.massandgrass.com/*` brings it back.
- The Worker injects `window.MGCAT` (products, prices, rates, links from D1) into every HTML page; page arrays are wrapped
  in `MGK(kind, defaults, mapper)` so the admin's products replace the hardcoded ones.
- Admin panel: `/admin/` (only `info@massandgrass.com` with role admin; everyone else gets a redirect / 404). Side menu, Arabic/English.
  Products (add/edit/hide/soft-delete; a kind keeps at least one visible item), Pages (hide a page → 404 + its links hidden;
  hide `<section id>`s; edit every `data-ar` text and `t('en','ar')` pair, saved to D1 `site_files` with versions),
  Image library (every built-in image + uploads, where each is used; replacing a built-in image is served from D1).
  Server code for this: `worker/src/site.js`; `worker/src/manifest.json` (from `tools/manifest.mjs`) lists pages and images.
  Reset its password with `node worker/tools/make-admin.mjs` and run the SQL with `wrangler d1 execute --remote`.
- Checkout: `/api/orders` prices every line on the server; PayPal (redirect flow) switches on once the
  `PAYPAL_CLIENT_ID` / `PAYPAL_SECRET` secrets exist (`PAYPAL_ENV=live` for real money). Until then checkout says payments open soon.
- Staging copy: https://mass-grass-staging.mg-massandgrass.workers.dev (same database).
- Deploy from a cloud session: the Cloudflare token is a network secret on the environment (injected by the proxy
  for `api.cloudflare.com`, path prefixes `/client/v4/accounts/<id>/workers/s` and `/client/v4/zones`; the asset
  upload path must stay outside them because it uses its own upload token). Run
  `cd worker && CLOUDFLARE_API_TOKEN=placeholder npm run deploy`; a trailing 400 on `/workers/workers/...` after
  "Deployed" is harmless. Never paste tokens into the chat.
- Coming-soon gate: `SOON = "1"` in `worker/wrangler.toml` serves `prototype/soon.html` (assets in `prototype/soon-assets/`)
  for every page; the signed-in admin still sees the whole site (sign in at `/account.html`). The soon page's e-mail form
  posts to `/api/subscribe` (source `soon`). To launch: set `SOON = "0"` (or remove it) and deploy.

## Launch reel (Oct 2026)

- "The snow globe" teaser: figures leave Farah's paintings (prints on the paper table), join a
  procession that only moves right-to-left, and gather at the real logo; music and an effect per
  action. Code: `tools/reel/` (cut → refine → prep → `reel.html` → `capture.py` → `sound.py`).
  How-to: `.claude/skills/painting-reel/` and `.claude/skills/reel-sound/`.
- Source scans are in the owner's Google Drive (`Work/Art/ART`); keep them out of the repo.
- Owner's notes on v1: motion must all go one way, cuts must be clean, the moon must glow hard,
  and every action needs a sound.

## Design skills and the collage direction (Nov 2026)

- The owner asked for these skills to be used in every design conversation from now on:
  `hallmark`, `impeccable`, `design-taste-frontend` (taste-skill), `frontend-design`, `ui-ux-pro-max`,
  `typography-scale-builder`, `extract-design-md`, `interface-design` (app screens only), `hue` (new design
  languages), `shadcn` (only if a React/shadcn project appears). They live in `.claude/skills/`.
- `unslop` (from theclaymethod/unslop) checks the English copy for AI writing patterns: extract the page text,
  run `.claude/skills/unslop/scripts/banned_phrase_scan.py` and `structure_scan.py`, then fix only confirmed
  defects (and the matching Arabic). Farah's story narration and quotes stay as they are.
- `DESIGN.md` at the root is the locked system for the collage direction (tokens, type roles, spacing,
  components, mockup method). Read it first; new pages follow it.
- The collage pages are in `drafts/collage/` (see its README). Before showing a page, run
  `node .claude/skills/hallmark/scripts/sloplint.mjs drafts/collage/site/<page>.html` and fix every FAIL.
- Hallmark floor rules the site now follows: colours and fonts only through `:root` tokens, type through the
  role tokens (`--fs-*`), spacing on a 4px scale, `minmax(0,1fr)` image tracks, no tracked-caps labels or
  eyebrows, no middle-dot meta strings or arrows glued to links, focus-visible everywhere, content visible
  without scripts (`.js` gates hidden states), no fake success messages.

## The rebuilt site (Nov 2026): `web/` + Worker, live since 10 Nov 2026

- The owner asked for the whole site to be rebuilt and redesigned. It lives in `web/` (see `web/README.md` and the skill
  `.claude/skills/site-build/`): pages built from `web/_src/` by `node tools/build-web.mjs`, one shared core (`MG` in
  `assets/js/core.js`), external CSS/JS only, the design system of `DESIGN.md`. `drafts/collage/` is the old draft it grew from.
- Pages: home, shop, paintings, postcards, stickers, calendar, story, account, profile, checkout, help, terms, 404, soon.
  Everything works except payment itself (waits for the owner's PayPal Business keys; until then checkout records the order
  and says payments open soon).
- `worker/wrangler.toml` serves `../web`. Deployed and opened (`SOON = "0"`) on 10 Nov 2026 at the owner's request; both
  www.massandgrass.com and massandgrass.com (301 to www) route to the Worker. The old `prototype/` is no longer served.
- The database updates itself: `worker/src/migrate.js` runs bundled migrations once on the first request (the session's
  Cloudflare token cannot reach the D1 API) and records them in `d1_migrations`. New migrations go in its `STEPS` list.
- Deploying from a cloud session: if the Worker was last saved on the Cloudflare dashboard, `wrangler deploy` first downloads
  the dashboard config and fails on `/workers/domains/records` (outside the token's paths). Patch only that fetch in
  `node_modules/wrangler/wrangler-dist/cli.js` to `.catch(() => [])` for the deploy, then restore the file. The trailing 400 on
  `/workers/workers/...` skips the triggers step: set the cron with
  `PUT /client/v4/accounts/<id>/workers/scripts/mass-grass/schedules` body `[{"cron":"*/15 * * * *"}]` (inside the token's paths).
  After a deploy: `sh worker/test/smoke.sh`.
- PayPal (Nov 2026): the owner's PayPal Business app is Live; `PAYPAL_CLIENT_ID` / `PAYPAL_SECRET` are Worker secrets they set
  themselves, `PAYPAL_ENV = "live"` is in `wrangler.toml`. A setup check created order `MG-94828A67` (pending, never paid).
  The buyer may come back with the order secret or only PayPal's `?token=`; PayPal holds (capture `PENDING`) answer 202 and
  the files follow when it clears; a cron every 15 minutes (`sweepPending`) and the admin's "ask PayPal" button capture
  orders approved but never brought back. Local test: `sh test/local.sh paypal` + `node test/pay.test.cjs` (stand-in PayPal).
- Free downloads (Nov 2026): a piece with price 0 in the admin is free. The site shows "Free" / "مجانًا" and a "Free download"
  button that goes straight to checkout ("Get the files"); an all-free order skips PayPal and is ready at once (files on the
  page and by e-mail, no e-mail to the owner). A free piece needs its file (`not_ready` otherwise); 15 free orders per address
  an hour and 10 per e-mail a day. Free stickers never go into a priced pack. The overview counts free downloads apart from
  sales. Test: `node test/free.test.cjs` (part of `npm test`).
- Printed pieces (Nov 2026): the admin offers a piece printed in its product sheet ("النسخة المطبوعة": on, price, size in both
  languages → `extra.print`); the printed calendar's price is `prices.calendarPrint` (empty = not offered). Shipping countries are
  the UAE and Denmark (`COUNTRIES` in `worker/src/shop.js`), each switched on with a fee and delivery time in Settings; a country
  is offered only when it is on and has a fee (migration 0009 starts both with no fee, so shipping is closed until set). Bag lines
  carry `fmt:'print'` and `q` (1-10); checkout asks for the address (postcode only for Denmark), the server prices everything and
  sends PayPal the item total, shipping and address. Print lines have no files. Orders: "للشحن" filter, parcel state
  (to_print / sent / delivered) with tracking; "sent" e-mails the buyer. Test: `sh test/local.sh paypal` + `node test/ship.test.cjs`.
- Images: one clean set in `web/assets` (`python3 tools/web_assets.py`). Watermarked copies (old `assets/*.jpg` with the tiled
  "MASS & GRASS © FARAH AL HELOU" mark, `pmoon`, `ppoppies`, `ptree`, `s-dove`, `s-gaza`, `s-heart`) are not used. Farah's own
  sticker sheet from Drive gives ten die-cut stickers. "Blue Poppies" was the same painting as "White Dove" and "Little Tree"
  had no clean scan: both left the catalog; "Bike Ride", "Snow Globe" and "The Boatman" joined the paintings.
- The full 2027 calendar (cover, 12 months, about) is the owner's artifact https://claude.ai/artifact/SvTzSB9aQZCttaB1ik9EZH
  (one HTML page per month, 794x559). Its pages are rendered with Playwright at 3x into `web/assets/c27-MM{-hd,,-b}.webp` and
  `t-c27-MM.webp` (the cover re-lettered "2027 Calendar" in its own Annie Use Your Telescope face, tag widened); the catalog
  lists all 13 pages. Still missing from the owner: the sale files (hi-res PDF/PNG) for every piece; the admin's overview lists the pieces without a file.
- Admin (`/admin/`, "دفتر المتجر"): overview with real figures and a before-launch list, orders, products and their files,
  customers, subscribers, messages (the help form is now saved in the database), pages (hide, sections, every text in both
  languages, versions), image library, settings (prices, links), security (two-step sign-in, devices, password, audit log).
- Security added in the Worker: CSP without inline scripts, HSTS preload, COOP/CORP, audit log (`audit_log`), two-step sign-in
  (TOTP + ten recovery codes) for accounts with a password, 8 tries per account per 15 minutes, sessions with device and
  address that can be ended, admin sessions of 7 days, server-side product names in orders, constant-time order secrets.
  The seed's sample "sold" figures were reset to what paid orders say.
- Tests: `cd worker && sh test/local.sh`, then `npm test` and `node test/e2e.test.cjs`; with `sh test/local.sh paypal`, `node test/pay.test.cjs`
  and `node test/ship.test.cjs` (each on a fresh database). The security test runs last in `npm test` because it uses up the sign-in limit.
- Preview of the rebuilt site (static, built-in catalog, no server): https://claude.ai/artifact/6P2BSgN7w62h8C7mYAkjo2
  (publish `web/index.html` with root `web` and every other file of `web/` except `_src/` and `admin/` as `files`). The admin
  needs the Worker, so it is shown to the owner as screenshots (Playwright against `sh test/local.sh`).

## The light system (Nov 2026, in progress): after getartcraft.com

- The owner rejected the torn-paper collage and a dark watercolour-wash direction, and pointed at https://getartcraft.com:
  a light sheet (`--cream` #F3F2EE), hair-line rules framing cells, square corners, black square buttons (blue on hover),
  bold tight headings, and things in orbit around the name. Ours adds a hand face (`--hand`: Caveat + Aref Ruqaa) for the
  names under pieces and small asides. Tokens and shared parts: `web/assets/css/site.css`; tiles: `tiles.css`.
  The old token names are kept and remapped; `MG.tear` does nothing now and `.tape` is hidden. `DESIGN.md` still
  describes the collage and must be rewritten once the pages are all moved.
- Done: header (Home, Shop with a dropdown, Story in the middle), compact footer with the social links (`#soc`, from the
  admin's links; e-mail always), share button on every tile (`MG.shareBtn`; the phone's share sheet, else a menu), share
  pages `/s/<kind>/<id>` in the Worker (the piece's own title and picture), home page (orbit hero, collections, the large
  calendar stage with the four mock-up views, "just in" mosaic, story). "Calendar" carries no year in section names.
- Second round (the owner found the orbit hero a copy of the reference and not selling): the hero is now "the wall", a real
  photograph of a frame (`wall-l`) in which the chosen painting hangs (`#hang`, eight thumbnails, name in the hand face, add to
  bag, share, "see it closer"). `web/assets/js/mock.js` (on every page, after `core.js`) holds: `MG.mock` (every piece in a real
  photograph: rooms for paintings, hands for postcards, laptop / notebook / phone for stickers, the calendar's four photographs),
  `MG.peek(kind,id)` the quick view any `[data-peek="kind:id"]` opens (tiles, just-in, the hero), the reveal on scroll
  (`.rv` → `.in`: up 28px out of an 8px blur, staggered, as on the reference; the selector list is `RV`), and the colour chart
  that follows the scroll (`.rail`: pencil rule, a stroke of paint growing in the section's pigment, a drop with the percent in
  the hand face, the sections as swatches; under 1180px it is a thin stroke under the header). Scroll fraction is `--sf`
  (never `--f`, which is the font token). Footer has a "Contact and support" column (`#ftc`).
- Third round (Nov 2026): the owner wants Risotto Studio's way of showing products with ArtCraft's colours and simplicity,
  one piece at a time. The menu is done first, as on getartcraft.com: one 48px ruled bar, the logo in its own cell, HOME / SHOP /
  STORY on the left in Geist Mono 11px capitals spaced .15em (`--mono2`, self-hosted `web/fonts/geist-mono-latin-*.woff2`, OFL;
  Arabic stays Readex Pro 14px, no capitals), the current page in a small ink box (a background, no extra element), SHOP drops a
  bordered list (hover with a mouse, click otherwise), then SIGN IN, the language cell and the ink BAG cell with its count. Phones:
  logo cell, language cell, bag icon cell, black menu cell; the menu is a sheet under the bar (shop pages indented under a grey
  label, BAG as an ink row, SIGN IN / HELP at the foot). Never put backdrop-filter on the header: it traps the fixed phone menu.
- Header icons (after Risotto's Lordicon icons, drawn by us because the CSP blocks outside scripts): the account (`.acct.ico`,
  a plain cell; signed in it shows the name's first letter in `.ini`) and the bag (`.bagb.ico`, the ink cell with its count;
  the plain `.bagi` cell on phones) are pen-line SVGs (`.ic`, `pathLength=1`); on hover the lines are drawn again and the
  head nods / the bag swings on its handle; `bump()` adds `.hop` so the bag swings when a piece goes in. The bag is a plain
  cell with no colour (the owner rejected the ink/blue block); it also swings when pressed. The language switch is the
  translate sign (a character and an A, `.ic-tr`, as the owner showed); on hover its strokes are drawn again in turn and the A
  hops; title and aria-label name the other language. Only English and Arabic:
  the owner asked for French, Spanish and Danish, then withdrew it.
- The glass strip under the menu (`.where`, built by `where()` in `mock.js` from the same sections as the colour chart): it
  slides in after 120px of scroll and shows "03 / 05", the section's name (its heading, or `data-where`/`data-where-ar`) and a
  few words at the other end (`data-meta="a|b|c"` / `data-meta-ar` on the section, separated by small squares). Pages need
  at least two `main > section` with a heading to get it.
- Home section 1 now (owner, 14 Nov 2026, from the calendar V2 page "a year of things worth keeping"): `.ring` / `#rglist` in
  home.js: the twelve bottle cut-outs (`bt-01..12.webp`) on a true circle round the words, turning very slowly (and further
  with the scroll), staying upright; with the pointer over the section all the bottles float together (hover is on the section,
  not on one bottle, so nothing flickers) while the ring slows. A click on a bottle hangs a paper tag beside it (`.rg-tag`, like
  the calendar's tag) with the month and its line (`C.pages[].q`), tied round the bottle's neck by a string (`.rg-cord` SVG: a band across the glass at `NECK[i]`, read off each
  painting by eye, a small knot, then a soft curve to the tag's eyelet, which is the tag's turning point); its place is chosen
  when it opens from 32 spots round the bottle, the one covering no other bottle, not the words, on the page; the ring rests
  while a tag is out. A click elsewhere, the same bottle or Escape takes it down. Cream `#F2ECDF`, lettering in the calendar's
  own Annie Use Your Telescope (`web/fonts/annie-use-your-telescope.ttf`, OFL; Aref Ruqaa in Arabic), moon / stars / leaves cut
  from the calendar's last page (`sky-*.webp`), a light pill button "Buy the calendar" (adds it to the bag). The calendar V2 is a
  portrait PDF (16 pages, flat JPEG pages, 1743x2448) the owner uploaded; its month pages are not on the site yet.
- Home page order (Nov 2026, the owner's plan): (1) the calendar full screen (`.hshow`, scrolls away as usual; pinning it under the page was tried and dropped):
  the cover first, then
  the months cross-fading every 4.5s (`SHOW` in `home.js`); each page whole (`contain`) on its own paper colour `--c-efe9d9`; the
  picture under the pointer comes slowly nearer; a small light ink button over it (`.hs-btn`, lettered like the menu) "Browse the
  2027 calendar" / "تصفّحوا تقويم 2027"; the h1 is screen-reader only. The cover's tag now reads "2027 Calendar" (`c27-00*.webp`,
  re-lettered in Mynerve, the font closest to the tag's red hand, at the tag's red; originals before the change are in git history).
  Tried and dropped: a page per stretch of scroll; rows of pages moved by scroll and pointer.
  Smooth wheel scrolling for the whole site is in `mock.js` (mouse wheels only, lerp .1; scrollable panels, open dialogs and the
  locked menu keep the native wheel). The owner's full set of
  2027 pages is on their computer (`D:\MASS & GRASS\Calender 2027`), not reachable from a cloud session: ask for Drive or an upload. (2) The calendar on the wall (`.cwall`): the photo `cr2-wall` zoomed 150%, its page replaced by the real
  pages (`.cw-pages`, measured 917,444–2154,1245 of 3072×1728) under the wire cut out of the same photo (`cr2-wire.webp`,
  alpha from darkness), the front page torn up over the wire every 3s (`.tear`, also on click); beside it the words, price,
  buy, "browse the calendar", the shipping line. (The twelve-months leaflet was removed at the owner's request; its code in `home.js` waits on `#morow`.) (4) The shelves (`.coll`), Risotto's way in ArtCraft's look: a statement on the left,
  four square real photographs (`MG.mock.scene`) each with an ink label and "from €x". (5) Just in, (6) Farah's story, footer.
- Home page type (owner, Nov 2026; end of `home.css`, scoped `html[data-page=home]:not(.ar-on)`): EVERYTHING in the calendar's
  hand, Annie Use Your Telescope, the menu included (desktop bar, shop list, phone sheet). Order comes from size and the calendar's colours: ink #2B2F2C for reading text
  (20-26px, short loose lines), rose #9C4F52 for names, lines, prices and links, sage #56702A for small labels (specs, kinds,
  shelf labels), warm grey #6B675E for quiet text (section heads, the strip, shipping). Nothing under 17px, no capitals. The hero
  button is "Browse the calendar" in the hand. Arabic keeps its Arabic faces. (Jost/Fraunces files remain in web/fonts, unused.)
- The column (owner, Nov 2026, after getartcraft.com; replaces "full screen"): every `main > section` except the full-bleed
  `.hshow` keeps its `.wrap` between wide side margins (`--side`, 12.5vw from 1000px) framed by two hair-lines down the page,
  a ruled top line with small crosses where the lines meet, and a head row inserted by `frame()` in `mock.js` (`.sx-hd`:
  "02 / THE CALENDAR" and the section's `data-meta` words). The right margin (`.sx-side`, from 1180px, kept inside the margin
  so it never covers the column) names the section in view and lists all of them (click to go). Blocks with their own frame
  (`.cw`, `.cl`, `.st`) meet the column's lines. The glass strip keeps to the column. Tried and dropped: the twelve bottles
  orbiting the name (the owner wanted the full-page calendar pictures back).
- The opening (Nov 2026, the owner's request): an empty page, MASS & GRASS large in the middle (`#splash`, the logo's ten
  letter paths arriving one by one), then it flies up and shrinks into the menu's logo cell (`home.js`, WAAPI, measured from
  `header .logo img`), the menu and the hero's words come in, and last the table of pages. `home-intro` is set by `boot.js`
  only when `<html data-page="home">` (the build adds it for `"home":true` pages); `.flying` / `.landed` drive the rest, and
  a 4.5s safety in `boot.js` (plus a CSS fade) clears the splash if the script never runs. It plays once per visit
  (`sessionStorage.mgIntro`): coming back to the home page from another page shows no splash.
- Calendar V2 (the owner's final printed calendar, portrait PDF, 16 flat JPEG pages kept in `drafts/calendar-v2/pg-000..015.jpg`:
  1 cover, 2-7 Jan-Jun, 8 'a year of things worth keeping', 9-14 Jul-Dec, 15 year at a glance, 16 about). Its pages are on the
  site as `web/assets/v2-00..12.webp` (1100px) and `t-v2-MM.webp` (00 = cover). The older landscape set `c27-*` is still used elsewhere.
- Accent colour (owner, Nov 2026): the blue is gone site-wide; `--blue` and `--indigo` are now the calendar's rose #9C4F52
  (ruler, focus rings, hovers). The shelves (home section 3) share one light: painting on the bench, postcard in hands, sticker on
  the kraft notebook (was the laptop), the V2 calendar cover held up (`held-3x4`); one CSS grade on all four (`.ct .mscene` sepia/
  saturate + a cream multiply veil) and cream labels in rose.
- Section 2 of home (owner, Nov 2026, latest): the twelve month pages of the V2 calendar (`#cwm.cw-months`, `v2-01..12`) one after
  another every 4s, with the twelve as small numbered pages to choose; the buttons stacked: Browse (ghost) above Buy (ink) with the
  price on the far side; the print/shipping line plain, no box. The four room mockups below (`cm-*.webp`) are no longer shown.
- Mockups, round 2 (owner, Nov 2026): section 2 of home showed the calendar in four real rooms (`#cwm`, `cm-{close,wide,desk,bed}.webp`
  from `tools/calendar_mockup.py`, which now adds camera softness, the rings' shadow and grain), cross-fading every 4.5s with
  small views to choose; the film below is no longer on the page. Paintings and postcards use the ArtCraft grid (`.ac-grid` /
  `.ac-cell` in `site.css`): ruled cells with a number chip and the place, the piece on its paper, and under the pointer the
  same piece in a real room / hand at once (the room photo is in the cell from the start; postcards are laid on the photo's
  blank card with multiply). The ruler now runs on every page (`rail()` no longer needs three sections).
- The calendar film (formerly section 2 of home, `#cwv`, replaces the code-torn wall photo): `assets/cal-tear.{webm,mp4,webp}`, the
  hanging calendar (lavender close-up mockup) whose cover is torn off the wire to show January. Made with HeyGen image-to-video
  (`heygen-video-1`, first frame = cover mockup, end frame = January mockup, 6s, 1080p). Route: mockup frames uploaded to Canva
  (`create-upload-url`, raw POST) and placed on holder pages 51-52 of `DAHWgLZfDEc`, exported as JPG for public links; the
  HeyGen result host is blocked here, so the MP4 goes back through Canva (`upload-asset-from-url` -> page 56 -> export MP4).
  Plays only while on screen. Next films (other months) the same way; Kling has no credits.
- Owner's next request (Nov 2026): replace that film with ALL the months torn off one after another, as in Risotto Studio's
  calendar video (6.3s): a portrait wall calendar on a plain wall, static camera; each page is torn down from the wire, its
  bottom edge curling toward the camera and the sheet dropping out of the bottom of the frame while the next month shows; the
  tears come fast (about 0.3-0.5s each) with a short hold on some pages (a longer hold on the hero page). Plan: HeyGen
  image-to-video per pair (month N -> N+1, start + end frame, 5s each, same prompt and seed), trim each clip to its tear plus a
  short hold, then join with ffmpeg in order (cover -> Jan ... Dec) and loop. The 13 frames are ready in
  `drafts/mockups/calendar/flip/close-00..12.jpg` (lavender close-up mockup, 1600x1200). HeyGen and Canva failed to connect in
  the session that prepared them; with no Canva, upload frames with HeyGen's own `create_asset_upload` if its host is reachable.
- The ruler, after getartcraft.com (replaces the colour chart; `rail()` in `mock.js`, `.rail` in `site.css`, ≥1180px): while
  reading it is zoomed in (×3.2) round where you are, a blue line with the percent ("057%") in a small chip that sits where the numbers are, so the line always
  reads the same number as its percent (both use the scroll fraction; the grey box shows what is on screen), on a faint paper
  wash so it reads over pictures; pointer on it → it opens to
  0–100 with a grey box for what is on screen, click or drag to go there. The section names were removed at the owner's
  request (`.rl-n{display:none}`; the code still builds them). Nothing on it can be selected as text, and
  a drag ends (and the ruler closes) wherever the button is let go. Narrower screens get a thin blue stroke
  under the header (`--sf`).
- Next, page by page with the owner: paintings, postcards, stickers, calendar, story, checkout/account; admin charts;
  the admin's link fields for facebook / tiktok. Deployed 15 Nov 2026.
- Shelves, round 3 (owner, 14 Nov 2026): the postcard (finger in the hands photo), sticker and calendar photos were replaced by
  three new ones in one light (warm oak desk, window light from the left), made from blank Canva photos (holder page 57 of
  `DAHWgLZfDEc`, blanks kept in `drafts/mockups/shelves/`) with the real art laid in by `tools/shelf_mockups.py` (perspective warp, the
  blank's own light, grain): `sh-pc` (two postcards, the back with Farah's note / stamp / postmark under, the painting on top),
  `sh-sk` (a printed kiss-cut sheet of six stickers, one peeled off and lying beside it), `sh-cal` (the V2 desk calendar standing on
  the desk, cover under the wire). The painting keeps `mk-bench`. Under the pointer each shelf shows the piece itself on the cream
  paper (`.ctart`; never call it `.peek`, which is the quick-view dialog's class).
- Just in (home): under the pointer each piece shows itself in its first real photograph (`.jmk`, `jmock()` in home.js; the
  hands photos `pc-hands`/`pcp-table` skipped, stickers on `sk-notebook`). The calendar's Browse and Buy buttons are alike (same
  width and height, Browse in ink line, Buy filled, the price beside both).

## The calendar page, round 1 (owner, 15 Nov 2026): page by page, the calendar first

- Type: the calendar's hand rules moved from `home.css` to a shared `web/assets/css/hand.css`, scoped `html[data-hand]`; the build
  adds `data-hand` (and loads hand.css) for pages whose meta says `"hand":true` or `"home":true`. Home keeps `data-page="home"` too.
- `calendar.html` (V2 calendar, "Things kept in bottles"): (1) the stage: a film of a hand turning the desk calendar's cover to
  January (`assets/cal-flip.{webm,mp4,webp}`: HeyGen image-to-video, first frame cover / last frame January on the shelf desk photo;
  HeyGen's host is blocked here, so it came back through Canva, holder page 58 of `DAHWgLZfDEc`), then the desk photographs of the
  calendar open on each month (`cd-00..12.webp`, the blank desk calendar of the shelves + the V2 pages, `tools/shelf_mockups.py`'s
  method), chosen from a row of 14; (2) the twelve bottles (`bt-01..12`) side by side on one line, floating together (on phones one
  scrolling line); a click shows that month in the calendar (desk photo, or "The page" `v2-MM`) with its line; (3) "Calendars from
  earlier years": a card to `palestine.html`. Morphic and Magnific are connected but on free plans (20 / 0 credits).
- The Palestine calendar: Farah's 2026 calendar "Palestine, a journey through time & space" (14 flat pages in
  `drafts/calendar-2026/pg-000..026` even numbers: cover, intro, Jan..Dec) re-dated for 2027 by `tools/redate_2026.py`: every number
  is cut from the pages' own digits (exact type), the grid rebuilt Monday-first with grey days of the next/previous month, the holiday
  circles moved in their own colours (Isra and Mi'raj 5 Jan, Ramadan 8 Feb, Eid al-Fitr 9 Mar, Eid al-Adha 16 May by Umm al-Qura via
  `hijridate`; World Architecture Day 4 Oct; the fixed days stay), the year under each month and on the cover set to 2027. Output in
  `drafts/calendar-2026/2027/m-00..12.jpg`; on the site `ps-MM.webp` (pages), `t-ps-MM.webp`, `pd-MM.webp` (on the desk).
- Two calendars in the shop: `MG_DEFAULT.palestine` (catalog.js) beside `.calendar`; `MG.calOf(id)`; a calendar bag line's `k` is the
  calendar id (`calendar-2027`, `palestine-2027`); buttons carry `data-cal`. Worker: `CALS` / `calFile()` in `worker/src/util.js` (names,
  file key: the 2027 calendar keeps `current`, Palestine uses `palestine-2027`); unknown calendar ids are refused. Both use
  `prices.calendar` and `prices.calendarPrint`. The admin's Calendar tab has a second files box for the Palestine PDF.
  Deployed 15 Nov 2026.
- Round 2 (owner, 15 Nov 2026): the film is off the page for now (files kept for later); `calendar.html` opens full page (`.hshow.cfull`):
  the desk photographs `cd-00..12` cross-fading every 4.5s with the title, Buy / Browse the months and the price on a light band, dots
  to choose; then "The calendar" (the V2 cover page, words, specs, buy, the printed line), the bottles, earlier calendars.
- The Palestine calendar now shows the owner's own photographs (acrylic stands on white) set to 2027 by `tools/redate_mockups.py`
  (SIFT homography per band + DIS optical flow per pixel; only the marks that changed are redrawn in the photo's own light, each only
  if the old mark is really visible): `web/assets/pm-1` (the cover, cropped from the three-calendar photo, whose March page behind
  two acrylic layers could not be fixed), `pm-2` June, `pm-3` February and May, `pm-4` October and December. Originals and outputs in
  `drafts/calendar-2026/mockups/`. The desk mockups `pd-*` were removed. Its page opens full page with pm-2..4 (white, `.psfull`).
- The sale PDF of the Palestine calendar set for 2027 (14 pages: cover, intro, 12 months, 4299x6100 pt like the original) was made
  with img2pdf from `drafts/calendar-2026/2027/m-*.jpg` + `pg-002.jpg` and given to the owner; it is not in the repo. Upload it in the
  admin's Calendar tab (Palestine box).
- Round 3 (owner, 15 Nov 2026): the calendar page opens on two wide photographs that show the whole calendar, a wall (`cww-MM`) and a
  table flat lay (`cwf-MM`), the cover in both then the months by turns (blanks from Canva, holder page 59, in
  `drafts/mockups/calendar-wide/`; `tools/calendar_wide_mockups.py`); the bottles section has its own Buy; "Calendars from earlier
  years" is a grid of cards (`OLD` in calendar.js), each calendar with its own page. The shop lists both calendars (`MG.calendars`,
  each with `cover` and `page`).
- All pages now carry `"hand":true` and sit in the column: shop, account, profile, checkout, help, terms and 404 were rebuilt as
  `main > section.pgx > .wrap.<old class>`; the stickers list is its own section; old torn notes (`.note.paper`) are plain ruled boxes;
  the story's map and cards keep inside `--side`. Postcard photos with a hand in front or a card floating by the sea (`pc-hands`,
  `pc-sea`) were replaced by `pc-desk2` (a card laid on a desk over a written one, rotated 9.3°); stickers on things are drawn at about
  a fifth of the object.
- Accounts: the profile shows the account in numbers, every order with its files and, for prints, the parcel's state, tracking and
  address, the monthly e-mail switch (`/api/me/news`), the devices signed in (end one or all others), a full data export
  (`/api/me/export`: account, orders, newsletter, sessions). Reset links live 30 minutes.
- Security review (27 points, report https://claude.ai/artifact/RYG8Hg5rkeYNe1bBhdKYp2): uploads are checked by their real bytes
  (`sniff()` in util.js), the CSRF localhost exception only applies on localhost, http goes to https in the Worker, wrangler updated
  (0 audit issues), `worker/test/hardening.test.mjs` (41 checks) is part of `npm test`. Deployed 15 Nov 2026 (http now 301s to https). Owner to do: Cloudflare "Always Use
  HTTPS", 2FA on the admin account.

## Two voices in the type (owner, 15 Nov 2026)

- `web/assets/css/hand.css` (rewritten) pairs the calendar's hand with the menu's Geist Mono on every page: the hand is Farah's
  voice (titles, piece names, leads, `.hand` lines, quotes, help questions, the story chapters, map tags, the section name in each
  head row and in the glass strip); Geist Mono is the shop's voice (reading text 14px/1.75, labels/kinds/specs/form labels in 11px
  spaced capitals, prices and numbers tabular, buttons in 11px capitals, fields, the menu and the footer). Head rows read
  "02 —— The calendar": mono number in rose, a short rose rule, the name in the hand (`<b>` + `<i>` from `frame()` in mock.js).
  Geist Mono ships 500 and 700 only. Arabic keeps its own faces.

## Accounts, round 2 (owner, 15 Nov 2026)

- Migration 0010 (`worker/migrations/0010_profile.sql`, in `migrate.js` STEPS): `users.phone`, `users.addr` (JSON country/city/line1/
  line2/postal), `users.avatar_at`, `users.email2fa`; tables `avatars`, `email_codes`, `trusted_devices`.
- Two-step by e-mail (admin and customers): `/api/me/2fa/email/{start,enable,disable}`; a sign-in without a code answers
  `email_code_sent` (6 digits, hashed, 10 minutes, 5 tries, one use, 5 sends per account per 15 minutes); the app (TOTP) and the
  e-mail code are exclusive. Google sign-in refuses accounts with either (`use_password`).
- "Remember this device" on the sign-in form (on by default): a 30-day session plus the `__Host-mgd` cookie that skips the second
  step for 30 days; unticked = a session cookie that ends with the browser (1 day on the server). Changing or resetting the
  password, turning two-step off and "sign out everywhere else" forget remembered devices.
- Profile: photo (cut square to 320px in the browser, `/api/me/avatar` POST/GET/DELETE, checked by its bytes, private), name, phone,
  address with every country (names from `Intl.DisplayNames`), two-step by e-mail; the header shows the photo; checkout fills the
  address from the profile. The admin's Security tab offers the app or the e-mail code.
- D1 returns BLOBs as arrays of numbers: wrap them in `bytes()` (util.js) before `new Response` (fixed for avatars, uploaded and
  replaced images; nothing live was affected).
- Local tests: `DEV_CODES = "1"` in `wrangler.local.toml` (never in wrangler.toml) returns the e-mailed code on localhost only.
  `node test/profile.test.mjs` (29 checks, own address `10.9.9.9`) is in `npm test`.

## More designs, the book and design requests (Nov 2026)

- Pages: `designs.html` (تصاميم متنوعة: the book first, then products of the new kind `design`, then a link to requests),
  `book.html` (the book on its own page) and `commission.html` (اطلبوا تصميمًا أو رسمة خاصة). Linked from the Shop dropdown, the
  phone menu, the footer (and its contact column), the shop's categories (the book counts under "More designs") and the help page.
- The book: "Zero Waste & Our Palestinian Ancestors" (2026), text Najla Abdellatif, drawings Farah, about 112 pages; kind `book`,
  id `zero-waste` (`BOOKS`/`BOOK_ID` in `worker/src/util.js`, `MG_DEFAULT.book` in catalog.js, `MG.book`), sold as one PDF at
  `prices.book` (migration 0011 sets `design` 6 and `book` 10). Reader: `assets/js/book.js` + `book.css` on every `[data-book]`
  (CSS 3D leaves on a spine, two pages from 640px of stage, one on phones, drag / click a half / arrows / Home / End, reduced
  motion snaps); after the preview a last page sells the book (`[data-buy-book]`).
- Its pages: the admin's Products → Book panel. The owner picks the PDF; the browser renders it with pdf.js 3.11.174
  (self-hosted in `web/admin/vendor/`, classic scripts, CSP 'self') to WebP 1100px tall, uploads the cover + N preview pages
  to the image store as `u-book-pg-NN`, saves the manifest (titles, credit, pages, ratio, direction) in settings `book`
  (`/api/admin/book` GET/PUT/DELETE; DELETE goes back to the placeholders), then uploads the whole PDF as the book's file
  (replacing the old one). The catalog injected into pages carries `book`; without it the reader reads
  `web/assets/book/book.json`, whose 8 pages are TEMPORARY placeholders from `tools/book_placeholders.py` (marked on the page).
  The real 31 MB PDF is in the owner's Drive; it has to be uploaded through that panel.
- Kind `design`: added to the Worker everywhere (`KINDS` in shop.js, `FILE_KINDS`/`fileKeys` in util.js used by files.js),
  the admin's products (shelf "More designs", may be emptied: `lastVisible` skips it), prices in Settings, e-mails.
- Requests: `POST /api/commission` (multipart; 5 an hour per address, 5 a day per e-mail; optional reference picture checked
  by `sniff()`, under 1.95 MB, the page shrinks bigger ones), table `commissions` (migration 0011, in `migrate.js` STEPS),
  e-mailed to the admin (`commissionEmail` in mail.js), admin tab "طلبات التصميم" (`/api/admin/commissions`, status new /
  answered, picture at `/api/admin/commissions/ref?id=`), counted in the overview, included in the customer's data export.
- Admin Products → "Upload many files": files named `<kind>__<id>.<ext>` (painting__hero.pdf, calendar__palestine-2027.pdf,
  book__zero-waste.pdf) are matched and sent one by one to `/api/admin/files` with a progress list.
- Tests: `worker/test/commission.test.mjs` (in `npm test`, before security), e2e covers the three pages and the reader.

## Hand-off, 20 Nov 2026 (end of a long session)

- Deployed on 19 Nov: everything up to the QA pass (designs, book, commission, mockup fixes, checkout/e-mails, accounts). NOT deployed yet
  (pushed on `claude/clever-ride-0z7fc2`): "Request a design" in the menu and phone menu, the footer set like the menu (Geist Mono 11px
  capitals, the menu's grey). Deploy only when the owner says «انشر» (`cd worker && npm ci` if node_modules is gone, then
  `CLOUDFLARE_API_TOKEN=placeholder npm run deploy`, then `sh test/smoke.sh`).
- Third-party skills: 235 skills from the owner's two lists were copied into `.claude/skills/` (list and sources in `.claude/skills/THIRD_PARTY.md`;
  skills only, no hooks / MCP / agents; ruflo not installed; graphify's own hooks and CLAUDE.md edits were reverted).
- Mockups: `tools/mockup_on_photo.py` (desk calendar with rings) and `tools/mockup_flat_sheet.py` (flat sheet) lay the V2 calendar pages onto a free
  mockup photograph (corners measured by eye, light fitted from the page margins, edges grown 1.3px). Owner's test photos came from the internet:
  ask where from and check the licence before using them on the site. Plan agreed in principle, not built: render the calendar mockups live in
  the browser from the calendar's page images so a new calendar/month added in the admin appears by itself (paintings, postcards and stickers already do).
- Open for the owner: shipping fees (UAE, Denmark) in Settings; upload the real book PDF in Products > Book (ask Najla Abdellatif first, she wrote the
  text); sale files for every piece (bulk upload `kind__id.ext`); Palestine calendar PDF; admin two-step sign-in; WhatsApp number.
- Open for us: add the new Drive products (6 postcards, 12 architecture paintings; see `drafts/drive/INVENTORY.md`), page-by-page review with the owner
  (paintings, postcards, stickers, story), admin charts, facebook / tiktok link fields, the calendar tear video, rewrite DESIGN.md.

## Calendar-only opening (deployed 24 Nov 2026)

- `ONLY = "calendar"` in `worker/wrangler.toml`: `/` goes to `/calendar`; shop, paintings, postcards, stickers, designs, book,
  commission and palestine serve `later.html` ("opens soon"); `/api/orders` takes only `calendar-2027`; the kept bag holds only it
  (`core.js`); the calendar page drops its earlier-calendars section. The signed-in admin sees everything. Empty `ONLY` = whole shop.
- Deployed with the new calendar page, the Palestine page (months laid on the stand photo by `tools/palestine/month_on_stand.py`),
  the footer foot row as words, and the white look on checkout / account / profile / help / terms / later / 404.
- Local test of the mode: `npx wrangler dev --local --persist-to .state -c wrangler.local.toml --port 8788 --var ONLY:calendar`
  on a fresh `.state` (the admin tests leave saved copies of scripts in the local `site_files`).
- 24 Nov 2026, second deploy: the whole shop white like the calendar page (end of `hand.css`); calendar €10 PDF / €30 printed with
  shipping included to every country (migration 0012 in `migrate.js`, shipping zone `ALL` in `COUNTRIES`, `MG.shipZone` /
  `MG.countries` in core.js); PayPal `landing_page: 'LOGIN'` (the owner must also switch off "PayPal account optional" in PayPal);
  `/api/catalog` → `files` says whether each calendar's sale file is uploaded (it was NOT at deploy time: the owner must upload
  the PDF in admin Products → Calendar); e-mails white with Patrick Hand headings (`mail-*.png`); admin Orders: four figures,
  kind (shipped / digital) and parcel columns, full CSV; profile in four tabs (#orders, #details, #security, #data).
- 24 Nov 2026, third deploy: printed calendar €30 + shipping (zone `GCC` = AE SA KW QA BH OM €10, `ALL` €20; migration 0013;
  `zoneOf()` in shop.js, `shipZone()` in core.js); the visitor's country comes from Cloudflare (`req.cf.country` → `env.VISITOR`
  → page data `visitor`; `?cc=XX` overrides it on localhost only), a signed-in buyer's saved address wins (`MG.shipHere()`);
  the printed button shows the total, `#hship` the split; checkout starts on that country; admin orders, CSV and e-mails show
  pieces and shipping apart. Clean addresses: `/x.html` 301 → `/x` (pages only), links cleaned in `core.js` (`cleanLinks`).
  The calendar's sale PDF was STILL not uploaded at this deploy.
- 24 Nov 2026, fourth deploy: shipping by Emirates Post zones from the UAE (`COUNTRIES`/`ZONES` in shop.js and core.js: AE, GCC,
  MENA, EUR, AME, ASIA, ALL; migration 0014 starts AE/GCC €10, the rest €20 until the owner enters Emirates Post's real quotes
  in Settings; their site is unreachable from the cloud session). Buttons read "Digital PDF, x" / "Printed and shipped, y".
  Prices show in the visitor's currency: `worker/src/fx.js` (country → currency map, open.er-api.com EUR rates kept 12 h in
  settings `fx`, admin `rates` pins one) → page data `cur {code, rate}` → `MG.fmt` (shown) vs `MG.fmtEur` (charged; pay button,
  past orders); checkout `#coFx` says PayPal charges euros and converts. Localhost ignores the guessed location (use `?cc=`).
- 24 Nov 2026, later deploys: checkout delivery form like the big shops (country, first/last name, address + apartment, city /
  state / postal code, phone with the dialling code `DIAL`, per-field messages `ferr()`; `ship.region` kept everywhere); admin
  restyled like the site and no more loop when signed in with a customer account (`?other=1` on the sign-in page signs it out).
  Orders: tick boxes + "Delete selected" (`POST /api/admin/orders/delete`), internal note (`orders.note`, admin only), address
  correction, resend the order e-mail; migration 0015 cleared every order made before 24 Nov 2026 19:51 UTC (owner's request).
  `/track` (order number + e-mail → `POST /api/track`, 20 an hour per address; steps, tracking number, 17TRACK link), linked
  from the footer, the thank-you page, the profile and the "on its way" e-mail. Admin password: only the owner knows it
  (reset by "Forgot password" at /account). A one-time upload key that bypasses the admin login was refused: never add one.
- 25 Nov 2026, dashboard round 2 (not deployed until the owner says «انشر»): image-library thumbnails were hidden because the
  parcel dot reused the class `.pc` (now `.pst`); the order sheet's buttons sit in three groups (`.ftg`). Visits are counted by
  the Worker (`worker/src/visits.js`, migration 0016: `visits` per day/country/page, `visit_stats` source and device per visit,
  `orders.country` from Cloudflare; counts only, no address or id; bots, prefetches and the admin are skipped; a visit = the first
  page of a browser session, marked by the `__Host-mgv` session cookie). The overview adds Visits and Conversion cards, a visits
  line, a world map (`web/admin/world.svg`, Natural Earth 110m, one path per country with `data-c` = ISO code, made with
  world-atlas + d3-geo) tinted by buyers or visitors, the visit-to-sale funnel, sources and devices, most viewed pages.
  e2e must run on a fresh database (after `npm test` the prices differ). The map zooms (wheel, + / − / reset, drag, pinch); Palestine
  is one shape (Israel merged into it, `tools/world_map.mjs`) and visitors or orders Cloudflare marks IL are counted as PS.
- Deployed 25 Nov 2026: dashboard round 2 and the zoomable map (everything on `claude/clever-ride-0z7fc2` is live).
- Next (owner, 25 Nov 2026): a scroll-driven calendar film for the calendar page. The owner makes an AI image-to-video of the V2
  desk calendar (white tent stand, silver rings) floating in the air on pure white, flipping two pages over the rings, then
  landing on the white floor with its shadow (end frame = the owner's July desk mockup photo, static camera, 8s, no sound).
  When the owner sends the video: turn it into frames (or an all-intra video) scrubbed by scroll on the calendar page so the
  pages turn as you scroll and the calendar settles on the site's white; replace garbled AI month pages with the real ones if needed.

## Working mode (owner, 26 Nov 2026)

- Changes are made one by one and shown in the whole-site artifact https://claude.ai/artifact/PU8N7aF3464uGooDynzsu2
  (publish `web/index.html` with root `web` and every other file of `web/` except `_src/`, `admin/`, `README.md`,
  `.assetsignore` as `files`; about 480 files, so two publishes of at most 250 each; later updates send only the changed
  files). Nothing is deployed until the owner says «انشر»; then everything goes live at once.
- Save tokens: hand light, mechanical tasks to cheaper subagents (Agent tool, model sonnet/haiku); keep design thinking and
  image work for the main model.
- Deployed 26 Nov 2026: the Palestine calendar is open in the calendar-only mode (page, section under the 2027 calendar, orders for any id in CALS). Also deployed 26 Nov (alone, from 1864e24 + the fix): the Worker fix for the false "The shop is being updated" page (`migrate.js`: one combined check,
  retried once; 503 only when a real migration fails). On 26 Nov a D1 hiccup showed that page on /admin.
- Deployed 26 Nov 2026 (later): no big section titles anywhere (h2 kept as `.sr`; empty title rows hidden), head-row rules span
  the column, grids sit on them; the other calendar shown as a two-a-row cell of the product grid on white. The postcard
  mockup photos `pcm-*` are left out of every deploy until the owner confirms where the hands photo comes from.
- Postcards page (in progress, owner's plan): (1) hero = envelopes-and-eggs photo with our cards (`pcm-env`), (2) the hands
  photo with our cards (`pcm-hands`), (3) every postcard for sale shown as front + back side by side, in the site's style.
  `tools/postcard_mockups.py` makes the photos from the blanks in `drafts/mockups/postcards/`. The hands and the front/back
  reference come from Pepe Saya's branding: ask the owner where they come from before they go live.

## Places in Gaza (deployed 26 Nov 2026)

- Farah's 2025 calendar re-dated for 2027 (`tools/redate_2025.py`, vector edits in the Canva PDF): id `gaza-2027`, page `/gaza`,
  sold like Palestine. Every page carries a QR code (`segno`, drawn as vector, each page's own ink) to a hidden story page
  `/g/00`..`/g/12` (Worker route, noindex, in no menu or sitemap; `story-month.html` + `assets/gaza/stories.json`, stories and
  photos from the owner's `drafts/calendar-2025/codes.pdf`, translated to Arabic). Sale PDF: `drafts/calendar-2025/Places-in-Gaza-2027.pdf`
  (not in git; the owner uploads it in admin Products > Calendar, third box). Independence Day, the flag and the old QR were taken off.
- Mockups: `tools/mockup_swap_pages.py` swaps changed blocks of the old pages into the owner's photos; the wooden-stands photo
  (`src-16`) could not be fixed (see-through page, older draft) and is not used. The page opens on `gzm-3w` (cover + months on
  white, rendered from the PDF at 5000px).
- The 2023 calendar re-dated too (`tools/redate_2023.py`, JPEG pages; Abril Fatface for the cover's 7): PDF given to the owner,
  not on the site yet.

## Calendars, round 4 (owner, 27 Nov 2026; deployed 27 Nov 2026)

- Places in Gaza: the owner's wooden-stand photographs (`drafts/calendar-2025/mockups/stand-pair.webp`, `stand-aug.webp`,
  transparent backgrounds). Hero `gz-hero{,-m}` (cover + October); the months section lays each month on the August stand
  (`gzs-base` + `gzs-MM`, `tools/gaza/month_on_stand.py`, the stand in front kept); `gzm-3w` is no longer on the page.
  New section `#qr` ("Every page hides a story": the foot of August with its QR, `gz-qr.webp`, an animated aim, three steps).
- Every calendar page has `#spec` (size and printing), built by `MG.calSpec(id)` in core.js from `size` and `spec` on each
  calendar in catalog.js. Sizes: Things kept in bottles and Palestine A5 (14.8 × 21 cm); Places in Gaza 8 × 14 cm (its PDF's
  size). Printed copies: 300 gsm matte card, sent with their stand (owner, 27 Nov); Places in Gaza prints at 8 × 14 cm.
  `printOf('calendar', id).size` now follows the calendar. All three heroes use the two buttons (PDF / printed) and `#hship`.
- Type: Farah's voice stays Patrick Hand, now in capitals spaced .1em (end of `hand.css`), after the owner's sample
  "EMBRACE THE IMPERFECTIONS AND CELEBRATE THEM."; the story's long narration stays in lower case.
- Order page (27 Nov): `buy.html` → `/calendars/order?cal=<id>&fmt=pdf|print` (noindex): gallery (`gallery` per calendar in catalog.js),
  format cards, quantity and shipping country (print), total, Buy now / Add to bag, "What you receive", trust rows, then `#spec`.
  `printBtn` for calendars is now a link to it. Checkout lines show `mock` (`olt-*`) and say what arrives (`WHAT()` in checkout.js).
  Grid photos `olc-*` (`tools/calendar_cells.py`), opening photos `*-hero-f` (`tools/hero_fade.py`), footer has no top margin.

## The mimox look (Dec 2026, on `claude/clever-ride-0z7fc2`, NOT deployed)

- The owner asked for the whole site in the style of https://www.mimox.ch/en (home sample approved in `drafts/mimox/`; rules in
  `drafts/mimox/STYLE.md`). White page, ink #1D1E21, square corners, 3px ink frames, black square buttons, Figtree 800 headings
  (Readex Pro in Arabic), small bold capitals for labels (never in Arabic), colour blocks (yellow, coral, aqua, sage) carrying the pieces.
- Shared layer: `web/assets/css/mx.css` (loaded LAST on every page by the build) and `web/assets/js/mx.js`; `layout.html` has the new
  header (Menu button, centred logo, language / account / bag), the full-screen menu `#mmenu`, the dark footer with the turning stamp,
  back-to-top `#mxup`. `hand.css` is no longer loaded. Pages restyle themselves at the end of their own css under "mimox (Dec 2026)".
- Preview: whole-site artifact https://claude.ai/artifact/PU8N7aF3464uGooDynzsu2 (version 25; the artifact holds at most 512 files,
  unused fonts and hand.css were removed from it).
- Live bug found: `palestine.js` on the live site has a syntax error (from 27 Nov); fixed on the branch, live once deployed.

## Shop v2 (16 Dec 2026, on `claude/clever-ride-0z7fc2`, NOT deployed)

- Built by lanes A-E, merged and tested; contract in `docs/shop-v2/CONTRACT.md`, results in `docs/shop-v2/QA.md`, review page for
  the owner https://claude.ai/artifact/PMoeg8KqgwVuybzj9H2gGy. Rollback point `4530fd2`.
- New: stock taken once per paid order (`orders.stock_taken`, `flag`), printed + digital postcards (`extra.digital`), kind `stamp`
  (decorative, never postage; seeded `gaza` with no price, its picture is a Canva sample, not Farah's art) and `bookmark`,
  `MG.buyBox` (`buybox.js`), quick view with gallery (`MG.peek`, `MG.cell` in `mock.js`), images from `window.MG_IMG` in catalog.js,
  story editor (settings `story_draft`/`story_live`, `/farahs-story?preview=1`), insights (`/api/ev`, `ev.js`, migration 0018).
- Local staging: `cd worker && sh test/local.sh paypal`; QA scripts `tools/qa/{flows,links,perf}.cjs`, `tools/qa/image_audit.py`.
  `PORT`/`STATE` env pick another port/db. `npm test` without paypal; pay/ship/stamp/flows with paypal, each on a fresh db.

## Rebuild on the madeeingaza.com layout (Dec 2026, in progress, NOT deployed)

- The owner asked for the front end rebuilt on https://madeeingaza.com's page map, section order, sizes, spacing and motion
  (desktop + phone), with Mass & Grass content, photos and the white identity (owner chose white over the reference's dark).
  The reference is another Gaza studio's site: new code only, none of its images, text or fonts. Analysis + measurements:
  `docs/ref-madeeingaza/ANALYSIS.md`.
- Step 2 (home only, standalone preview, no server, links/bag/support are stand-ins): `drafts/ref-home/` (`index.html`, `ref.css`,
  `ref.js`; `assets` and `fonts` are symlinks into `web/`). Serve with `cd drafts/ref-home && python3 -m http.server 8790`.
  Artifact: https://claude.ai/artifact/XCsXt2rUFJkubtyccANwcf (publish the three files + every image/font they name).
- Step 3 (18 Dec 2026, the owner approved the home): every page is generated by `python3 drafts/ref-home/_src/build.py`
  (shared header / footer variants, catalog read from `web/assets/js/catalog.js` via `_src/catalog.cjs`, story facts from
  `content/story.json`; the home body is `_src/home.html`). Pages: index, calendars (reference "exclusive": ring, desk slider,
  three hanging calendars, Gaza places list, Palestine swatches, steps, countdown), paintings (coverflow + moving rows),
  stickers, postcards (flip cards), book (wall of pages; placeholders), story, gaza (category) and 60 `piece-<kind>-<id>.html`.
  Styles `pages.css` after `ref.css`; one script `ref.js`. Dropped (no matching content): keffiyeh, stamps, designs/clothes;
  the commission page is a "not in this preview" toast. Same artifact, version 2. Nothing deployed.
- Step 4 (18 Dec 2026, owner: «انقلها للموقع», then «نفس الستايل الزجاج… بلون ابيض وبيج»): the reference pages are in the real site,
  on the branch only (NOT deployed). `python3 drafts/ref-home/_src/to_web.py && node tools/build-web.mjs` writes home, calendar,
  paintings, stickers, postcards, book, story and one dynamic `piece.html` (`/shop/piece?k=<kind>&id=<id>`) with their own layout
  (`web/_src/layout-ref.html`, `meta.layout:"ref"`, no mx.css) and `assets/css/ref.css`, `ref-pages.css`, `ref-shop.css`, `ref-glass.css`,
  `assets/js/ref.js`. ref.js runs in "bridge" mode when core.js is there: language, bag, toast and links are MG's; `paintings#id` (share
  links) opens the piece page; four or more loose stickers become one pack (€3); the book wall uses the admin's pages once uploaded;
  the story page shows the story published from the admin (#mg-story). The story editor's first draft now reads the old map page,
  kept as `web/_src/pages/story-map.html` (noindex). Other pages (shop, designs, checkout, account, palestine, gaza…) keep the old
  layout. Glass look: `drafts/ref-home/_src/glass.css` (warm white page, beige, frosted panes, pills, rounded cards), loaded last in
  the preview and on the site. Tests: npm test and e2e pass (e2e updated for the new pages). Pieces newly added in the admin show on
  the piece page but not on the static grids until the pages are rebuilt.

## Page by page against the reference (from 18 Dec 2026, NOT deployed)

- Owner: go through the site one page at a time and make each page's layout, transitions and motion the same as the matching
  madeeingaza.com page, checked in Chrome. Skill: `.claude/skills/ref-motion-match/` (measure the reference with Playwright,
  time-lapse shots of both, rebuild, `motion-check.cjs` with a steps file per page in `checks/`). Theme stays white and beige glass.
- Stickers done (round 2): wall of 12 die-cut stickers (`.ws`: slap3d entrance, sway, peel on hover, pointer parallax by depth;
  phones keep 6), bento of 5 photos (`.bt`, lightbox), grid of 18 + "see all" (`.gc`, `[data-fold]`), collections with a sliding
  ink (`.sv-*`, own entrance per collection), about + index. `checks/stickers.json` passes on the preview and on the Worker.
  Note `.sw` is the calendar swatch class; do not reuse it.
  Peel (18 Dec, made stronger and shared): every sticker on the page (wall, grid, collections, try-it) is one markup, `peel()` in
  build.py → `.pl.pl-{die|round|rect}` with `.pl-pic` (the drop-shadow; never put a filter on the masked img) and `.pl-flap`
  (the white back, `overflow:clip` so its folded copy never widens the page). Sizes are in `cqw` of the `.pl` box, so any shape
  works (`--ar` = height/width); `--cr`/`--cl` = the sticker's own edge from each bottom corner (`peel_cut()`), `--amt` how far it
  peels, `.pl-l` = left corner (ref.js picks the corner nearer the pointer, and sets `--src` from the img's `currentSrc`).
  Try them on (`#try`, after the photos): the owner's own photos (laptop, phone, notebook, sticker sheet; she sent them on
  18 Dec with stickers on) cleaned of their stickers by `tools/stickers/clean_object.py` and cropped by `crop_and_measure.py`
  into `tr-{laptop,phone,notebook,sheet}.webp` (replaced 18 Dec by the owner's clean blank photos, sources in `drafts/mockups/stickers-try/`). Peel a sticker off the sheet and carry it (it tilts with the hand, grows to the
  object's scale), let go on the object and it slaps down (`.tr-on` is masked by the object's own cut-out); off the object it
  flies back. "Stick them wherever you like" (`.bento.tidy`) is the sheet large on one side with the four objects two by two beside it (glass label on each; tablet: sheet across the top, 2x2 under) — five 4:5 photographs the owner sent on
  18 Dec (`sl-{sheet,laptop,notebook,phone,bottle}.webp`, stickers already in; sources in `drafts/mockups/stickers-life/`),
  caption under each, a snap scroller on phones. A tap or Enter sticks it on by itself; stuck ones: arrows move, Delete sends back. The bag button clicks the grid's
  own add buttons (four or more become a pack on the site).
- Paintings done (round 2): 3D stage of prints (`.pv-*`, `#pvs`), seam, two drifting rows of the framed photos (`#pvd`,
  wall / desk), about + index. `checks/paintings.json` passes on the preview and on the Worker.
- Postcards done (round 2, after the reference's city-stamps page): (1) the first section is a pile of cards (owner, 28 Dec; the coverflow was too small):
  words on one side, `#pks` in the calendars' frame on the other; the front card leans and turns to its back under the pointer (tap on touch), can be
  thrown, slides out and goes in under the pile (`kFly`), plays by itself (front, back, next); all 15 small under it (`.pk-th`). Then the
  collections tabs, grid of every card, photographs in real life (`#life`). `checks/postcards.json` passes on
  the preview and on the Worker. Next: calendar, book, story, home, piece.
- Postcards, section 2 `#write` (owner, 28 Dec): write a card and send it, free. Choose a painting, type to / from / words (240) and an ink; the card's back
  fills in by hand, "send" marks it with love, puts it in its envelope (below), then WhatsApp, e-mail, copy link or save as a picture (canvas). The whole card is base64url JSON
  after `#c=` in the link, never sent to or kept on the server; opening the link shows the envelope arriving (`dialog#wr`), a press opens it, the card comes out front then back, with "write one
  back". All text goes in with `textContent` and `wOpen()` checks it. In the preview the ways only show what the receiver will see. Code: `.wc-*` / `.wr-*`, ref.js.
- Postcards, "in real life" `#life` (owner, 28 Dec; replaced the taped polaroids of one desk photo): seven photographs in one grid (`.lf-*`): wall string, window by
  the sea, coffee, fridge, shelf, bedside, table. `tools/postcard_life.py [scene]` prints the paintings on blank photographs (`drafts/mockups/postcards/life/`,
  Canva holder pages 61-62) -> `pl-<scene>{,-m}.webp` and writes where each card is to `_src/postcard_life.json`; each card is a link with its name and price.
- The post (owner, 28 Dec; round 2 more real): `tools/post/make.py [envelope|seal]` makes one stamp per postcard (`st-<id>`: torn comb perforation, paper grain,
  painting, logo, غزة | GAZA, artist / number / year in the painting's own colour; decorative, never postage), the postmark (`pm-ring`, its date is live
  text), `pm-love`, the wax seal `pm-seal` (logo pressed into a blank photograph) and the envelope layers `env-{in,pocket,flap,lid,face}`, cut from blank
  photographs in `drafts/mockups/post/` (Canva, holder page 60). The box `.ep` walks through `p1`..`p7` (open envelope, card in, flap shut, wax, turned
  over, names + stamp, postmark); `wRun()` in ref.js runs it forwards to send and backwards to open, `wLift()` picks it up as it turns; the envelope has
  thickness (`--t`, `.ev-mid`) and its faces darken as they turn away. A new postcard needs its `st-` stamp: run make.py.
- Calendar, round 3 (owner, 28 Dec; replaces the wheel, the decks, the hanging calendars and the journey line; shared site header):
  (1) `.rg` in pages.css / ref.js: the words on one side, the twelve bottles on a true circle (never an oval) in a beige frame of exactly the calendars' stage size (`.rg-box`) on the other (owner's correction the same day); nothing is pinned: the page scrolls and the ring rolls with it, eased (owner, 28 Dec), and a mouse wheel glides on every reference page; under the pointer (tap, focus) a paper tag with the month and its line hangs by a string tied at `NECK[i]`, always
  towards the middle, the words fade; a mouse click goes down to that month. (2) Three calendars, one layout (`.cy`): photograph
  stage + words + the twelve pages under it (`pages12()`, press = large page and the calendar turns to it). `makeCal()` draws the
  front page as a bent WebGL2 mesh textured with the month's own photograph (`QUAD` = page corners in the photo), the next month's
  photograph underneath: the desk calendar (`cdp-MM`, the white stand cut out; it replaced the `cd-MM` desk photo) is torn along the rings and falls, the cards of Palestine (`pdc-MM`) and Gaza
  (`gzc-MM`) are drawn up out of the stand; it follows the hand when dragged; no WebGL or reduced motion = a plain swap. Then how to
  order, the countdown, postcards and stickers. `checks/calendars.json` passes. Next: book, story, piece.
- Calendar page spacing (owner, 28 Dec, the reference's rhythm): `--sec` between sections, `--in` between a stage or heading and what follows it (pages.css, before `.rg`); use them, never a one-off gap.
- Home, first section (owner, 28 Dec, latest): words on one side; on the other, with no box, three cut-out calendars on their stands
  (`.cg-st#cgs`, `cdp-*` bottles, `pdc-*` Palestine, `gzc-*` Gaza, made by `tools/calendar_trio.py`): one in front, two a little smaller (.84; the owner found big ones too much)
  behind. They go round every 4.2s and a calendar changes its month while it is at the back; a click on a back one, a dot or a swipe
  brings it forward, the front one opens its page. The pointer shows name and price in the stickers' own chip (`.cg-tag` = `.ws-ord`),
  tilted 5 degrees; on touch the front one always shows it. Farah's lemon truck (`truck-l`, the owner calls it "الباص") drives under it.
  Tried and dropped: stickers round one calendar; three in an equal row; a beige frame with calendars hanging from a wire.
- Home, second section (owner, 28 Dec, after the reference's hero): five scenes take turns on one stage every 5.6s (`home_scenes()` in
  build.py puts them in place of `%HS%`; `.hc-*` in pages.css; code in ref.js): eleven small stickers slapped on, peeling under the pointer;
  six postcards posted in, turning to their backs; five paintings opening as a fan; the three calendars swinging in, their months turning
  over the top under the pointer; a mixed table (`.hc-mix`). Dots, swipe; on phones the pieces show their trick by themselves.
  Paintings fill their frame under glass (`glass_pic()` / `.gl`: rim of light + sheen, never a white border); in the fan the one under the
  pointer comes to the front (`.front`). The stage is always 4:3 (`.hs-stage` width follows the window's height), so pieces never reach the caption.
- Home, the rest (owner, 28 Dec, after the reference): seven glass cards (`home_cards()`, `.cc` + `.cmp-*`, each with its accent `--acc`;
  the pieces open out on arrival, and peel / flip / spread under the pointer); the story on a glass sheet over the painting `hero.webp`
  (`.st-g`); about and questions as frosted rows that open smoothly.
- One pair of edges for the whole site (owner, 28 Dec): `--gut` / `--edge` at the end of `pages.css` (5vw, 18-64px; content at most
  1280px) for header, sections and footer of the reference pages; `--mx-side` in `web/assets/css/mx.css` is the same for the older
  pages. New containers go in that list; never give a section its own max-width or side padding.
- Type (owner, 26-27 Dec): Thmanyah for Arabic and English (Serif Display bold for headings, Sans 400/500/700 for text) + a light
  hand, Playpen Sans Arabic 300 (OFL, `.hand`, `--hand`). The owner sent the official zip. Its licence allows commercial websites
  but forbids offering the font files for download, and THIS REPOSITORY IS PUBLIC: `thmanyah.css` (the fonts inside it as base64)
  is git-ignored. In a new session ask the owner for the zip, run `python3 -I tools/thmanyah.py ZIP` BEFORE any deploy (it writes
  drafts/ref-home and web/assets/css); without it the pages fall back to Figtree + Readex Pro and the link answers 404. The
  Worker's CSP has `font-src 'self' data:` for it.
- Type is smaller and pictures larger on all the reference pages (owner, 26 Dec): overrides at the end of `pages.css`.
- Header has the menu only (owner, 28 Dec): the donation / Ko-fi / social bar was taken out of it; those links live in the footer.
- Menu: calendars, paintings, stickers, postcards, more designs, then "Request a design" set apart (`data-req`).
- Buttons (owner, 28 Dec): a small soft corner everywhere, never a pill: `--rb` 8px (buttons, chips, tabs, arrows, fields) and `--rb-o` 12px
  (the tray round tabs) in `_src/glass.css`; the older pages get the same `--rb` at the end of `mx.css`. Never write 999px on a button.
  Two sizes only (owner, 28 Dec): main 42px high with 14px beside the words (`--b-*`), small 32px with 10px (`--bs-*`), 44 / 36 on touch; set at the end of
  `glass.css` (reference pages) and `mx.css` (older pages). New buttons take one of the two; never give a button its own padding.

## Everything on one look, ready to deploy (28 Dec 2026, NOT deployed)

- All pages share the glass look now. Reference pages (`layout:"ref"`: home, calendar, paintings, stickers, postcards, book, story, piece)
  come from `build.py` → `to_web.py`; all the others use `web/_src/layout.html` with `shell.css` (taken from the reference styles by
  `to_web.py`) and `shell-skin.css` (loaded last). `DESIGN.md` is rewritten for this look. Build everything:
  `python3 drafts/ref-home/_src/build.py && python3 drafts/ref-home/_src/to_web.py && node tools/build-web.mjs`, then `git checkout web/sitemap.xml`.
- The collection pages follow the admin in the browser (`live()` in ref.js): new names and prices, hidden pieces leave, new pieces join
  the grid, the gallery and the index, and the figures ("21 paintings") are corrected. Test: `worker/test/live.test.cjs` (in `npm test`).
- `MG.bag.group()` turns four or more loose stickers into packs wherever they are added. The piece page uses `MG.buyBox` in `#pcbox`.
- Admin: same look, facebook / tiktok links, sections named by their headings, the log in words. Migration 0019 unpublishes whole-page
  copies saved from the admin's text editor before this rebuild (their versions stay in `site_file_versions`), so they cannot hide the new pages.
- Running suites side by side: `PORT=8811 STATE=/some/dir sh test/local.sh [paypal]`, then `API=` / `SITE=` / `B=http://localhost:8811 node test/x`.
  At most two or three at once. `tools/qa/flows.cjs` takes `ONLY=visitor|rules,accounts,admin` and `DEV=desk|mob`.
- Calendar-only mode is still on (`ONLY = "calendar"`): visitors land on the calendars page, the story and help are open, the rest say
  "opens soon" and the new home is not seen until `ONLY` is emptied (the owner's decision). On the live site the three calendar PDFs are uploaded.
- Whole-site preview: https://claude.ai/artifact/PU8N7aF3464uGooDynzsu2 (the QR story pages are left out to stay under 512 files).
- Only Chromium was used for testing; Safari / iPhone was never tried.

## The painted roads (28 Dec 2026, NOT deployed)

- The dotted lines between sections are gone. In their place `<div class="rdx" data-road="NAME" aria-hidden="true">` (`road(who)` in build.py; written by
  hand at the end of `<main>` on the older pages): a strip laid from the washes of Farah's paintings (`rd-sand`, `rd-sea`; `tools/roads/roads.py`) with a
  figure cut from one of her paintings travelling on it (`rf-*`; `tools/roads/figures.py`): truck, elephant (tandem), whale (girl and whale on a bike),
  cart (the girl who pulls her home), boat, bottle, orange. Wheels turn by the distance, legs walk, oars row; pointer slows, click hops, scroll hurries.
- One script and one stylesheet for every layout and the preview: `web/assets/js/roads.js` (sizes, speeds, where each figure touches the road) and
  `web/assets/css/roads.css`. The two waves of the road are the same numbers in `ROAD` (js) and in `roads.py`: change both. The home hero's truck uses it too.
- Figures keep the way they face in the painting (never mirrored). Checkout, bag, order and account pages stay quiet: plain hair-lines, no roads.
- The preview artifact holds at most 512 files: the Figtree fallback fonts and a few images nothing names are left out of it.

## Paintings page, round 3 (28 Dec 2026, NOT deployed)

- Every painting fills its frame to the edge, in its own shape, with no white border (owner): `tf-<id>.webp`
  (`tools/paintings_fill.py`: the scan's paper margin cut off), under a thin sheet of glass.
- First section (owner, 28 Dec): the paintings in one row on the page's own background, all in the same oak frame (`fr-oak.webp`, a photograph used as a CSS
  `border-image`, `tools/painting_frame.py`) and at one height (`.hw-*` in pages.css, `#pvs` / `#pvt` in ref.js: drag, swipe, arrows, keys, small pictures;
  it goes on by itself until touched; the one in front faces you, the others turn a little). Order: `HANG` in `build_paintings()`. Tried and dropped the same
  day: a gallery room (wall, floor, bench, olive tree) with frames of three colours; before it a turning 3D row without frames.
- New mock-ups replaced the old `pf-*-wall-l / wall-p / mk-*` set: `pf-<id>-wall.webp` and `pf-<id>-shelf.webp`, one wide wall `pw-gallery{,-m}`
  (`tools/painting_rooms.py`; blanks in `drafts/mockups/paintings/`, Canva holder pages 63-64). Ten rooms; the photo is drawn in or out across the
  frame's columns so the opening takes the painting's shape. A new painting needs a line in `ROOM`, then `tools/catalog_images.py` (piece page gallery).
- `boatman` and `boattop` are the same painting in two scans (told the owner).

## Story page: Farah's own photographs (29 Dec 2026, NOT deployed)

- The owner sent 26 photographs and drawings for the story; `python3 -I tools/story_photos.py EXTRACTED_ZIP_DIR` crops them to `web/assets/fs-*.webp`
  (the originals are NOT in this public repository). They are in `build_story()`: `shots()` groups under each chapter, all open in the lightbox.
- `#seen` "صوّرتها، ثم رسمتها": six places, each photograph cut to the same view as its painting (never warped), the painting runs over it behind a wet
  edge (`fs-wash.webp`, a mask; `--e` on `.sk-pic`; a range input is the hand). Plays by itself until touched. Matches: tent = hero, palms = deirbalah,
  the fire house = house, the Maghazi alley = alley (its pencil sketch), the fishermen = seafish, the window's view = month 10 of Places in Gaza.
- The photograph of the sketchbook on the knees was taken off at the owner's request: do not put it back.
- The office section (`.so`) replaced the fan of stamps. The rubble photograph (`fs-rubble`) is their home in al-Jalaa (the owner, 29 Dec);
  the other captions say only what is seen, nobody told which street or building it is.
- Whole-site preview: it is PUBLIC now (the owner opened it, 29 Dec 2026; a save needs `shared_live: "public"` and its title), so ask before anything personal goes in.
  It holds at most 512 files: pack it with `python3 -I tools/preview_pack.py LIST_FILES.json OUT_DIR ['assets/new-*.webp' ...]` and send what `plan.json` says.

## The full review (29 Dec 2026)

- The owner gave full permission to finish, review everything and deploy the whole shop (`ONLY` emptied). Skills: `shop-qa` (how to review, with
  `tools/qa/{buttons,admin_buttons,shots,axe}.cjs`) and `sale-files` (files buyers download, `web/_sale/` + `worker/src/sale.js`; never in git).
- Postcards print edge to edge in every photograph (no white border). New pieces: 5 postcards, bookmarks (2 euro), designs (6 euro).
  Nothing can be bought before its file is in the shop (`nofile` in `/api/catalog`).
- `boatman` = the same painting as `boattop`: hidden by migration 0020 (painting and postcard). `hero` had price 0 on the live site: back to 12.
- The book has no pages until the owner uploads its PDF in the admin: until then `assets/book/cover.webp` (Farah's photograph of it) stands for it and the
  page wall and the turning reader stay hidden (`MG.book.live`). `test/local.sh` seeds a sample book so the reader is still tested.
- Texts that end with the year carry `.yb` / `.ya` (before / after new year, `html.y27`).
- Light copies: `m-<sticker>.webp` (`tools/stickers/small.py`, run it after adding a sticker); the preview artifact leaves them out.
- `web/.assetsignore` keeps the scripts and styles of the retired pages from being deployed.
- **The whole shop is live since 29 Dec 2026** (`ONLY = ""`). All 128 sale files are in the live shop; only the book has none. Version before it: `4b89f821`.
  Deployed in two steps: first with `web/_sale/` while the shop was still calendar-only, then without the folder and open.
- Checkout says that PayPal takes euros (`.co-fx`) whenever prices show in the visitor's currency: keep that line.
- The preview artifact was NOT updated on 29 Dec (the live site is the reference). When it is next needed:
  `python3 -I tools/preview_pack.py LIST.json OUT 'assets/d-*.webp' 'assets/bm-*.webp' 'assets/pcd-*-1200.webp' assets/hymn.webp assets/thoub.webp` fits 512.
