# Shop v2: requirements and data contract (Dec 2026)

Rollback point: commit `4530fd2` on `claude/clever-ride-0z7fc2` (local tag `rollback/pre-shop-v2-2026-12-16`; the
remote refused tag pushes). Production = the Worker `mass-grass` on www.massandgrass.com, deployed by hand with
`wrangler deploy` (last deploy 27 Nov 2026), production D1 `mass-grass`. Pages project `mass-grass` serves `main` (old site,
not routed). Nothing here is deployed or touches production data until the owner approves.

Staging = local: `cd worker && sh test/local.sh paypal` (fresh local D1 in `.state`, local admin, stand-in PayPal on :8899).
The hosted `mass-grass-staging` Worker shares the PRODUCTION database, so it is not used. The session's Cloudflare token
cannot create a D1 database, and no PayPal sandbox keys exist, so the PayPal stand-in (`test/paypal-mock.mjs`) is the sandbox.

## Rules for every lane
- Never invent a business fact (price, stock, paper, shipping destinations). A choice with no confirmed value is shown
  "not available yet" and the server refuses to sell it.
- The server prices and checks every line; the browser only displays.
- No secrets in code, tests or reports. Test accounts are created locally by `test/local.sh` and the tests.
- Arabic RTL + English everywhere; copy in plain فصحى, plural imperatives, Western digits.
- Keep product ids, names, paths (`web/routes.json`) and Farah's artwork colours unchanged.

## Product record (D1 `products`, mirrored by `web/assets/js/catalog.js` defaults)
Existing columns stay. New meaning lives in `extra` (JSON):

| field | type | meaning |
|---|---|---|
| `extra.print` | `{on, price, size_en, size_ar}` | existing: printed copy offered when `on` and `price` set |
| `extra.digital` | bool, default true | the digital file is sold (false = print only) |
| `extra.stock` | int or null | printed copies / stamps left; null = not tracked (unlimited). 0 = sold out |
| `extra.gallery` | `[{src, alt_en, alt_ar, role}]` | images under the main view; `role` = `art` / `mock` / `front` / `back` / `detail` |
| `extra.mock` | src | the mockup shown on hover / toggle in grids (else first `gallery` item with role `mock`) |
| `extra.back` | src | postcard back |
| `extra.stamps` | `[stampId]` or `"all"` | postcards: which stamps can be attached to the printed card |

New kinds: `stamp` (Farah's decorative stamp, sold alone and attachable to a printed postcard; never described as valid
postage), `bookmark` (bookmarks, under More designs). Both start with no price: not sold until the admin sets price and
availability. Stamp fields: `price_cents`, `extra.stock`, `extra.attachable` (bool), `extra.gallery`, `extra.cards`
(`"all"` or postcard ids). A stamp only ships with printed lines; it is never attached to a digital purchase.

## Bag line (browser `mgBag`, posted to `/api/orders`)
`{kind, id, fmt?: 'pdf'|'print', q?: 1-10, stamp?: stampId}` plus display-only `t, ta, img, p`.
`stamp` only on `kind:'postcard', fmt:'print'`. A stamp bought alone is `{kind:'stamp', id, fmt:'print', q}`.

## Server (worker/src/shop.js)
- `priceLine` checks: product visible, format offered, price set, stock ≥ q (print + stamps), stamp attachable to that card.
- Shipping is asked only when an order holds a printed line or a stamp.
- Stock is taken once, when the order becomes paid: `UPDATE orders SET status='paid' WHERE id=? AND status='pending'`
  and only if that changed a row, decrement stock. Repeated captures, webhooks and the cron never take it twice.
- Failed / cancelled payments leave stock untouched; an order that cannot be filled at capture time is flagged for refund.

## Analytics (migration 0018, worker/src/visits.js)
Counts only, no IP or visitor id stored. Per day: entry page, exit page, funnel step (`view`, `product`, `bag`,
`checkout`, `pay`, `paid`), country (Cloudflare, aggregated, never below country). Admin actions stay in `audit_log`.
Test orders/visits are marked `test=1` and shown apart.

## Story (settings `story_draft`, `story_live`)
Admin edits text, images, order and alt text of each step; "preview" shows the draft at `/story?preview=1` to the admin
only; "publish" copies draft to live. The public page reads live (falls back to `content` built into the page).

## Lanes and files
| lane | owns |
|---|---|
| A design | `web/assets/css/*` (not admin), `web/_src/**`, page scripts `home/paintings/postcards/stickers/calendar/palestine/gaza/story/designs/book.js`, `mx.js`, `mock.js` |
| B images | `web/assets/*.webp` and other images, `tools/*` image scripts, `web/assets/js/catalog.js` (`gallery`, `mock`, `back`) |
| C commerce | `worker/src/shop.js, util.js, files.js, mail.js`, migration 0017, `web/assets/js/core.js, checkout.js, buy.js`, new `buybox.js/.css`, admin product editor in `web/admin/admin.js`, tests `pay/ship/stamp` |
| D accounts/admin | `worker/src/index.js, visits.js, site.js`, new `worker/src/story.js, stats.js`, migration 0018, `web/admin/*` (except product editor), `account.js, profile.js`, tests `auth/profile/admin` |
| E QA | `worker/test/*` route script, `tools/qa/*`, reports in `docs/shop-v2/` |

## Buy box (lane C provides, lane A places)
`MG.buyBox(el, kind, id)` (in `web/assets/js/buybox.js`, loaded on every page after `core.js`) renders into `el`: the
formats the product offers (digital / printed with size), quantity for printed, stamp choice for printed postcards
(with price and stock), stock state, total, Add to bag and Buy now. It re-renders on language / bag changes and never
shows a choice the server would refuse. Lane A calls it in the product detail view (`MG.peek` in `mock.js`) and on any
product page; lane A owns the gallery (main view + thumbnail row from `extra.gallery`).
