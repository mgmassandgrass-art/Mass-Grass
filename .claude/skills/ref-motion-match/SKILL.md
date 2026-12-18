---
name: ref-motion-match
description: Rebuild one page of the Mass & Grass site so its layout, transitions and motion match a reference site's page (madeeingaza.com for the Dec 2026 rebuild), then prove it in Chromium. Use when the owner asks to make a page "the same as" a reference, to check animations, or to go page by page through the rebuild.
---

# Match a page to a reference, and prove it in the browser

The owner asked (18 Dec 2026) to go through the site page by page and make each page's layout, transitions, look and
motion the same as the matching page on https://madeeingaza.com, checked in Chrome, not guessed.
Ground rules, from the owner: the reference is another studio's site. **Write new code; use our own content,
photographs and identity (white and beige glass, `glass.css`); copy none of its images, text, fonts or scripts.**
Measure it for sizes, timings and easings only. If a page or a movement cannot be opened or seen, ask the owner for a
screenshot or a recording instead of guessing. Nothing is deployed until the owner says «انشر».

Where the pages live: `drafts/ref-home/_src/build.py` (one `build_<page>()` per page), `drafts/ref-home/pages.css`,
`drafts/ref-home/ref.js`; `docs/ref-madeeingaza/ANALYSIS.md` has the page map. `python3 drafts/ref-home/_src/build.py`
writes the preview; `python3 drafts/ref-home/_src/to_web.py && node tools/build-web.mjs` moves it into the real site.

## The loop (one page at a time)

1. **Measure the reference** (read-only):
   ```bash
   node .claude/skills/ref-motion-match/scripts/measure.cjs https://madeeingaza.com/<page>/ \
     --root "#view-<page>" --match "<class words seen in the tree>" --depth 3 --out ref-<page>.txt
   ```
   The tree gives each section's size and order; `--match` pulls the CSS rules and `@keyframes` behind them
   (durations, delays, easings, hover transforms, reveal offsets). The reference is a one-page app: every page is a
   `.view` (`#view-stickers`, ...), reveals are `.reveal` → `.in` (26px, .8s; .5s under 900px).
2. **See it move**: `node .claude/skills/ref-motion-match/scripts/shots.cjs <url> r --hover "<selector>" --dir <scratch>`
   gives the entrance at 150/450/900/2500 ms, a hover frame and one screen per scroll step, desktop and phone.
   Read the frames; for anything a still cannot show (drag feel, a long sequence), ask the owner for a recording.
3. **Rebuild** the page in `build.py` / `pages.css` / `ref.js` with the same section order, sizes and timings, in our
   identity. Prefix new classes with something unused on the site (grep first: `.sw` was already the calendar's
   swatch). Content shows without scripts (`.js` gates hidden states); every motion stops under
   `prefers-reduced-motion`; keyboard reaches every hover state (`:focus-visible`), tabs move with the arrow keys.
4. **Compare**: serve the preview (`cd drafts/ref-home && python3 -m http.server 8790`), run `shots.cjs` on ours with
   another prefix and read each pair (`r-d-t450` beside `o-d-t450`, ...). Fix what differs.
5. **Prove the motion**:
   ```bash
   node .claude/skills/ref-motion-match/scripts/motion-check.cjs http://localhost:8790/<page>.html \
     --steps .claude/skills/ref-motion-match/checks/<page>.json
   ```
   Always checked: no JS errors, no sideways scroll, animations run, every `.reveal` ends visible, nothing runs under
   reduced motion, desktop and phone. The steps file adds the page's own interactions (hover, click, keys) with a JS
   expectation each. Write one per page; `checks/stickers.json` is the example. All must PASS.
6. **Into the site**: `to_web.py`, `build-web.mjs`, then the Worker (`cd worker && sh test/local.sh`), run
   `motion-check.cjs` on `http://localhost:8787/<route>` too (bridge mode: the real bag and language), and
   `npm test` + `node test/e2e.test.cjs` on a fresh database.
7. **Show**: republish the preview artifact (see CLAUDE.md), tell the owner in Palestinian Arabic what changed, commit and
   push to the working branch. Move to the next page only when the owner has seen this one.

`playwright-cli` (`npx --no-install playwright cli`) is fine for poking at a page by hand; the scripts above are faster
for repeatable measurements. Hosts such as googletagmanager are blocked by the session proxy; the page still loads.

## Done so far

| Page | Reference | State |
|---|---|---|
| stickers | `/stickers/` | round 2 (18 Dec 2026): sticker wall (slap3d, sway, peel, pointer parallax), bento of photos, folded grid of 18 + "see all", collections with a sliding ink and an entrance per collection, about + index. `checks/stickers.json` passes. |

| paintings | `/paintings/` | round 2 (18 Dec 2026): stage (`.pv-*`: a turning 3D row of prints on white sheets, step .74, 190px deeper and 11deg per step, 1.15s with 110ms more per step, entrance out of the dark, the big name behind rising, caption lines rising, arrows + bar, strip of thumbnails, drag and keys), stitched seam, two rows drifting by themselves (26px/s, opposite ways, held by the pointer or a finger, mouse drag, tilt + light under the pointer, on the wall / on the desk), about + index. `checks/paintings.json` passes. |
| postcards | `/stamps/` (the reference has no postcards page) | round 2 (18 Dec 2026): carousel (`.pk-*`: step .86 of a card, 170px deeper, 40deg a step, scale -.12, opacity -.26, three a side, .55s, plays every 4s, pauses on hover/focus/off screen; a press on the middle card or "turn it over" shows its back; dots, arrows, keys, swipe), seam, collections (the stickers' `.sv-*` tabs with `pk-sea/home/dreams` entrances), every card (lifts and turns under the pointer), taped polaroids on the desk (`.pol`, float 6-8s, pointer parallax by depth, one column under 820px), about + index. Cards sit under a `pointer-events:none` track: with preserve-3d, cards at negative Z are hidden behind the track for hit-testing otherwise. `checks/postcards.json` passes. |
| calendars | `/exclusive/` | round 2 (18 Dec 2026): stages with 28px corners and a pastel `--tone` per month (from each page's own colours, 1.4s); hero wheel (`.xc-ring` turns -30deg every 3s, 1.3s `cubic-bezier(.65,0,.35,1)`, the lit month scale 1.58); desk deck (`makeDeck` in ref.js: front page leaves with `xcLeave`, back with it reversed, far jumps fade .26s; autoplay 3.6s while seen and not hovered) and a rail of 12; three calendars swaying on one wire with a sheen; Gaza deck + journey line (fill 1.4s, past stops gold); Palestine swatches cross-fade 1.2s; postcards rise / stickers pop. The site keeps its own header, so the compact header's countdown step only applies to the preview. `checks/calendars.json` passes on the preview and on the Worker. |

Next, in the owner's order: book, story, home, piece.
