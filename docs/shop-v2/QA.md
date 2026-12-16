# Shop v2: QA report (lane E, 16 Dec 2026)

Branch `claude/clever-ride-0z7fc2`, tested on the LOCAL staging only (`cd worker && sh test/local.sh [paypal]`: fresh local
D1, local admin, PayPal stand-in on :8899). Nothing deployed, no production data touched. Every result below comes from a run
done for this report; "NOT VERIFIED" means no check was run for it.

## How to rerun

| what | command (fresh database each: restart `sh test/local.sh` first) |
|---|---|
| unit/API suites | `cd worker && sh test/local.sh` then `npm test` (339 ok, 7 suites) |
| whole-site browser test | `node test/e2e.test.cjs` (329 ok with `VERBOSE=1`) |
| payments / shipping / stamps | `sh test/local.sh paypal` then `node test/pay.test.cjs` (13 ok), `node test/ship.test.cjs` (33 ok), `node test/stamp.test.cjs` (63 ok), each on its own fresh database |
| flows, desktop + phone | `sh test/local.sh paypal` then `node tools/qa/flows.cjs` (168 ok, 0 failed; `ONLY=visitor,rules,accounts,admin` runs parts) |
| links | `node tools/qa/links.cjs` (137 internal links in 24 built pages, 0 broken) |
| performance | `node tools/qa/perf.cjs http://localhost:8787` ; static: `STATIC=1 node tools/qa/perf.cjs http://localhost:PORT` |

Note: `test/security.test.mjs` expects `payments: 'off'`, so `npm test` must run against `sh test/local.sh` WITHOUT `paypal`
(under paypal mode its "order priced by the server" check fails only because payments are on; the total is right).

Screenshots: `docs/shop-v2/qa/*.jpg` (JPEG q70, scale 1; full pages are cut at 4200 px). Raw results: `docs/shop-v2/qa/results.json`.
Flows set TEST values through the admin API on the local database only: postcard `hero` printed at €5 with 5 copies
(size "10 × 15 cm (TEST)"), stamp `gaza` €3 with 4 copies and attachable, UAE shipping €10. These are not business facts.

## Requirements

| # | requirement | result | evidence |
|---|---|---|---|
| **Pages** ||||
| 1 | Paintings: grid, painting inside its frame, quick view | PASS | flows `paintings: quick view opens (keyboard/tap)`; `desk-painting-peek.jpg`, `desk-paintings.jpg` |
| 2 | Paintings: mockup by button, whole (no cut frame) | PASS | flows `mockup shown by the cell button`, `mockup view through the gallery`, `mockup whole inside its frame` (desktop + phone); `desk-painting-cell-mock.jpg`, `desk-painting-peek-mock.jpg`, `mob-painting-peek-mock.jpg` |
| 3 | Calendars on white | PASS (visual) | `desk-calendar.jpg`, `desk-palestine.jpg`, `desk-gaza.jpg`, mobile equivalents; no console errors / failed requests on the three pages |
| 4 | Postcards: front/back switch | PASS | flows `postcards: front/back switch shows the back`; `desk-postcard-back.jpg`, `mob-postcard-back.jpg` |
| 5 | Stamps: shown, priced, never called postage, choice on a printed card | PASS | flows `printed + stamp total is €8`, `stamp never called postage`; `desk-stamps.jpg`, `desk-postcard-stamp.jpg`; stamp.test (63 ok) |
| 6 | Stickers page | PASS (renders, no errors) | `desk-stickers.jpg`, e2e |
| 6b | Sticker transparency on objects | NOT VERIFIED | stickers are shown on white; the sticker-on-object tool was not driven |
| 7 | More designs (+ book) | PASS (renders, no errors) | `desk-designs.jpg`, e2e covers designs/book/commission |
| 8 | Story, incl. phone | PASS | `mob-story.jpg`, `mob-story-published.jpg`, `desk-story.jpg` |
| **Store** ||||
| 9 | options → bag | PASS | flows `added to the bag from the buy box`, `printed card with stamp in the bag` |
| 10 | bag → checkout with shipping fee | PASS | flows `checkout: mixed bag asks for the address`, `UAE fee €10 and total €30`; `desk-checkout.jpg` |
| 11 | pay (stand-in) → order page | PASS | flows `pay through the stand-in`; `desk-order-done.jpg`, `mob-order-done.jpg`; pay.test |
| 12 | download only after payment | PASS | flows `unpaid order: no files (402)`, `digital file downloads after payment`; pay.test |
| 13 | printed line shows shipping state | PASS | flows `printed line shown with its shipping note and tracking link`; ship.test (sent + tracking, `/track`) |
| 14 | digital-only order asks no address | PASS | flows UI `digital-only bag: checkout asks no address` + API `digital-only order needs no address`; stamp.test |
| 15 | cancelled / failed payment: stock unchanged, no files | PASS | flows `cancelled order cannot be captured`, `cancelled order: stock unchanged`, `unpaid order: stock unchanged`; stamp.test |
| 16 | mixed cart (digital + printed + stamp) | PASS | flows checkout total 12 + 8 + 10; stamp.test mixed order |
| 17 | stock taken once (idempotent) | PASS | flows `stock taken once on payment, not again on repeat capture / admin check`; stamp.test |
| 18 | server price check | PASS | flows `server prices every line (browser prices ignored)`; security.test |
| 19 | over-stock refused | PASS | flows `more printed copies than in stock are refused`; stamp.test |
| **Accounts** ||||
| 20 | sign up, sign out, sign in | PASS | flows `customer A signs up (UI)`, `sign out`; auth.test |
| 21 | password reset (dev token) | PASS | flows `reset the password (UI) and sign in with the new one`, `old password refused`; auth.test |
| 22 | B cannot see A's orders / downloads | PASS | flows `B cannot see A's orders`, `B cannot download A's file`; admin.test |
| 23 | customer gets 404 on admin APIs | PASS | flows (5 endpoints); admin.test (9 endpoints) |
| 24 | profile lists own orders | PASS | flows `A's profile lists the order`; `acct-profile-A.jpg` |
| **Admin** ||||
| 25 | products: edit title/price → shop shows it | PASS (via admin API) | flows `the shop page shows the new title and price` |
| 26 | variants (print on/off, size), prices, stock | PASS (API) / NOT VERIFIED (editor UI) | stamp.test validation checks; UI only screenshotted (`admin-desk-products.jpg`) |
| 27 | orders, shipping state, tracking | PASS | ship.test (filter "to ship", sent + tracking, settings fees); `admin-desk-orders.jpg` |
| 28 | shipping fees in Settings | PASS | ship.test `settings show the shipping fees`; `admin-desk-settings.jpg` |
| 29 | downloads (sale files) | PASS (API upload) | pay.test / flows upload then download; bulk-upload UI NOT VERIFIED |
| 30 | assets / image library | NOT VERIFIED | no check run |
| 31 | mockups / gallery editing | PASS (server validation) / NOT VERIFIED (UI) | stamp.test `a gallery picture outside assets/ is refused` |
| 32 | stamps (price, stock, attachable) | PASS (API) / NOT VERIFIED (UI) | stamp.test, flows setup |
| 33 | story: draft → admin-only preview → publish | PASS | flows `public story unchanged before publishing`, `preview=1 shows nothing to a visitor`, `the admin's preview shows the draft`, `public story shows it after publishing`; `admin-story-preview.jpg`; admin.test (versions, restore) |
| 34 | admin overview / story screens open without errors, desktop + phone | PASS | flows `admin tabs open without errors (desk/mob)`; `admin-desk-overview.jpg`, `admin-mob-story.jpg` |
| **Analytics** ||||
| 35 | funnel, entry/exit, countries, no personal data, test traffic apart | PASS | admin.test (beacon, bots, other sites refused, test=1 apart); flows `insights answer with funnel, entry and exit pages` |
| **Mobile / keyboard** ||||
| 36 | keyboard: quick view, gallery arrows, buy box | PASS | desktop flows use Enter / ArrowRight / Escape |
| 37 | touch (iPhone 13): same flows | PASS | mobile flows (19 checks) |
| 38 | no console errors, failed requests, broken images, sideways scroll | PASS | flows `pages` (96 checks: 12 pages × 2 devices × 4); e2e (every page EN/AR, desktop/phone) |
| 39 | internal links resolve | PASS | links.cjs 137/137; every literal `assets/…` path in JS/CSS exists on disk (207) |
| 40 | performance not worse than before | FAIL (LCP) / PASS (CLS after fix) | table below |

Totals: 35 PASS (counting the "PASS (API)" rows as PASS for the server side), 1 FAIL (LCP), 4 NOT VERIFIED
(sticker transparency, image library, admin editor UIs for variants / mockups / stamps / bulk upload, grouped in 26, 29–32).

## Performance (Chromium, no throttling, median of 3 loads)

| page | device | LCP base `4530fd2` (static) | LCP now (static) | LCP now (Worker) | CLS now | KB base → now (static) |
|---|---|---|---|---|---|---|
| home | desktop | 220 ms | 216 ms | 296 ms | 0 | 2516 → 2358 |
| home | phone | 164 | 160 | 268 | 0 | 2050 → 2102 |
| paintings | desktop | 112 | 1180 | 256 | 0.024 | 1897 → 1478 |
| paintings | phone | 72 | 968 | 996 | 0 | 1897 → 2361 |
| postcards | desktop | 172 | 1200 | 1340 | 0.252 → 0 (fixed) | 3449 → 1815 |
| postcards | phone | 164 | 992 | 1100 | 0 | 3247 → 2116 |

LCP on the paintings/postcards pages is now a grid tile picture (`img.art`) that the script inserts after load, about
1 s later than the old page's LCP. Bytes went down on desktop, up on the paintings page on phones.

## Fixes made in this pass

1. `web/assets/js/mock.js`: a free piece's grid button said "+ Add" but went straight to checkout; it now says "Free
   download" / "حمّلوها مجانًا" (also after a bag change).
2. `web/assets/css/mx.css`: the quick view's zoom button showed on mockup and back views, where it does nothing
   (`display:grid` beat `[hidden]`); added `.peek .pk-z[hidden]{display:none}`.
3. `web/assets/css/postcards.css`: the stamps section jumped down when the cards grid filled (CLS 0.252 on desktop); the
   empty grid now holds its room (`.js #cards2:empty{min-height:100vh}`) → CLS 0.
4. `worker/test/free.test.cjs`, `pay.test.cjs`, `ship.test.cjs`: selectors still pointed at the old product sheet
   (`dialog#view`, `#vadd`, `#vprint`, `.pr-it`) and timed out; moved to the new cell (`.mxc`) and buy box (`dialog.peek .bb`).
   Pages rebuilt with `node tools/build-web.mjs`.

## Remaining defects, by severity

1. **Medium, performance**: LCP on `/shop/paintings` and `/shop/postcards` is about 1 s (it was about 0.1–0.2 s at `4530fd2`), because the
   first grid pictures are added by the script. Render the first row in the HTML, or load it eagerly with
   `fetchpriority="high"` (`MG.cell` already takes `eager`). Files: `web/assets/js/paintings.js`, `postcards.js`, `mock.js`.
2. **Low, postcards buy box**: the chosen stamp is not drawn on the card's back in the gallery, and the stamp choice
   has no picture of the stamp (`buybox.js`, `mock.js`; `desk-postcard-stamp.jpg`).
3. **Low, buy box**: on the dark (chosen) row the radio looks like an empty ring, so only the row's colour shows the
   choice (`buybox.css`; `desk-postcard-back.jpg`).
4. **Low, order page on phones**: the items sit in two narrow columns with thumbnails of different sizes, and "WITH THE
   DECORATIVE STAMP GAZA, NOT VALID FOR POSTAGE" wraps over five lines in spaced capitals (`checkout.js` `.cd-its`;
   `mob-order-done.jpg`).
5. **Low, paintings**: CLS 0.024 on desktop (the footer moves as the grid fills); this is within the "good" range.
6. **Test tooling**: `security.test.mjs` assumes PayPal is off; documented above, not changed.

## Follow-up by the lead (16 Dec 2026, after lane E)

| # | item | new result | evidence |
|---|---|---|---|
| 40 | performance (LCP) | PASS | products already on screen skip the scroll reveal; empty grids keep the footer below the fold. Static server, no throttling, median of 2: paintings LCP 132 ms desktop / 120 ms phone (was 1160 / 972), postcards 192 / 164 (was 1172 / 972), CLS ≤ 0.001 (`tools/qa/perf.cjs`) |
| 26, 31, 32 | product editor UI: print, stock, digital, stamps per card, stamp price/stock/attachable/cards, gallery | PASS (UI opened and filled, no page errors) | Playwright against the local Worker as admin, postcard `hero` and stamp `gaza` sheets; two fixes: stamp thumbnail path in the admin (`pimg`), the sticker-cut field now only on stickers |
| — | buy box: chosen radio invisible on the dark row | FIXED | custom radio in `buybox.css`; stamp choice now shows the stamp's picture |
| — | order done page on phones: two cramped columns, stamp line in spaced capitals | FIXED | one item per row, picture beside the words (`checkout.css`), `mob-order-done.jpg` |
| — | seeded stamp alt text said "by Farah Al-Helou" while its picture is a Canva sample | FIXED | 0017 seed alt text neutral; the stamp stays unpriced, not for sale |
| 6b, 29 (bulk UI), 30 | sticker-on-object, bulk upload screen, image library | NOT VERIFIED | not driven by any test |
| — | the chosen stamp drawn on the postcard back | OPEN (low) | the back shows an empty stamp box |

Reruns after these fixes, each on a fresh local database: `npm test` all 7 suites pass; `e2e.test.cjs` all passed;
`stamp.test.cjs` all passed; `tools/qa/flows.cjs` 168 passed, 0 failed.
