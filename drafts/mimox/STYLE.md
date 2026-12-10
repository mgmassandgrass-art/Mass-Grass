# The mimox look for the whole site (Dec 2026)

The owner approved the home sample in `drafts/mimox/` (open `drafts/mimox/index.html`, `home.css`) and wants every page of
`web/` in the same style and quality. The reference site is https://www.mimox.ch/en.

## What is already done (do not edit these files)
- `web/_src/layout.html`: new header (Menu button at the start, logo in the middle, language, account and bag at the end),
  the full-screen menu `#mmenu`, the dark footer with the turning stamp, the back-to-top square `#mxup`.
- `web/assets/css/mx.css`: the shared layer, loaded LAST on every page. Tokens, buttons, fields, header, menu, bag drawer, footer,
  plus shared pieces: `.mx-intro`, `.mx-block`, `.mx-panel`, `.mx-stamp`, `.mx-card` (+ `.pic`, `.box`, `.arw`), `.cap`.
- `web/assets/js/mx.js`, `core.js`, `mock.js`: leave them alone. If you need a change there, say so in your report.
- `hand.css` is no longer loaded (no Patrick Hand / Annie / Geist Mono any more). Old column frame (`.sx-hd`, side lines, ruler) is hidden.

## The language
- White page `--page`, ink `--ink` #1D1E21, body text `--body-ink` #2D2E31, quiet `--quiet`, soft `--soft`.
- Colour blocks that carry the pieces: `--yellow` #F6D26A, `--coral` #EC6650, `--aqua` #8FD0D6, `--sage` #B8CF9B, `--lilac`, `--grey` #ECEBE8.
  A piece (painting print with a white border and soft shadow, sticker with drop shadow, calendar photo) sits on a flat colour block.
- Square corners everywhere (border-radius 0). Frames are `var(--frame)` (3px) solid ink. Thin rules 1px `var(--line)`.
- Type: Figtree (`var(--f)`, Readex Pro in Arabic automatically). Titles 800, tight (letter-spacing -.015em; 0 in Arabic, line-height 1.3 in Arabic).
  Page titles `--fs-h1`, section titles `--fs-h2`, item titles `--fs-h3` / 700. Body 16px/1.6 weight 500.
  Labels: `.cap` (700, 13px, uppercase, .2em). NEVER uppercase or letter-spacing in Arabic (`.ar-on` selector).
- Buttons: `.ink` = black square filled; `.ghost` = 3px framed, fills ink on hover. Height 52px. A price sits inside the button on the far side (`<b>`).
- Sections breathe: `--sec` vertical padding (96-168px), content max 1440px with `--mx-side` gutters. Centred introductions (`.mx-intro`: cap line, big title, one short paragraph).
- Cards: `.mx-card` colour block + a white framed label box overlapping its foot + a black square arrow that widens on hover.
- Grids of products: 4 columns desktop, 2 on phones; image on a grey or colour square, name (700) and price (800, tabular) under it, a black square "+" add button in the corner that grows to show "Add" on hover.
- Motion: gentle (transform/opacity, `--mx-ease`), respect prefers-reduced-motion.
- Dark footer and header are shared. `main` already has `padding-top: var(--head)` for the fixed header.

## Rules
- Keep every feature working: ids, classes and data-attributes that the JS reads must stay. Prefer CSS; change markup in
  `web/_src/pages/<page>.html` only where the structure must change (keep the JSON meta comment on line 1 valid).
- Put your CSS at the END of the page's own css file (`web/assets/css/<page>.css`) under a comment `/* ---- mimox (Dec 2026) ---- */`.
  Override old rules there; delete dead old rules only if you are sure. Colours and fonts only through the tokens above.
- Copy is standard Arabic in Arabic; don't rewrite texts unless needed for layout. Western digits.
- Real photos only, never drawn imitations. Use existing images in `web/assets/`.
- Build: `node tools/build-web.mjs` (from the repo root). Server: `http://localhost:8765/` already serves `web/` (if not:
  `cd web && python3 -m http.server 8765 &`). Screenshot helper:
  `node /tmp/claude-0/-home-user-Mass-Grass/129b9513-7113-5875-ad40-02cae63b818b/scratchpad/mx/shot.js OUTPREFIX page.html` (env W, H, FULL=1, AR=1, MENU=1, BAG=1);
  run it from a directory of your own and Read the PNGs. Check desktop 1440, phone 390, Arabic, no horizontal overflow, no JS errors
  (one 404 for a missing favicon-like resource already exists on every page; ignore it).
- Do not commit or push; the lead will.
