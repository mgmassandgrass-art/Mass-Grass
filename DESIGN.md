# Design system: Mass & Grass (glass, white and beige)

The one look of the whole shop and its admin since December 2026. It replaced the collage, the calendar's hand and the
mimox looks (all in git history). Read this before designing anything; the design skills work inside it.

## Where it lives
- Tokens and shared parts: `drafts/ref-home/_src/glass.css` (loaded last on the reference pages as `ref-glass.css`), then
  `drafts/ref-home/pages.css`. Older pages get the same look from `web/assets/css/shell-skin.css`; the admin from the last
  section of `web/admin/admin.css`. Fonts: `thmanyah.css` (git-ignored, licence) and Playpen Sans Arabic 300.

## Colour
- Page `--page` #FBF8F2, beige `--beige` #EFE6D6 / `--beige-2` #E3D5BC, beige text `--beige-ink` #7A6446.
- Ink #1D1E21 for text and the main button. Coral is only an accent (a dot, a price, a chapter mark); coral words on beige
  use #A93620 so they pass 4.5:1.
- Glass: `--glass`, `--glass-hi`, `--glass-line`, `--blur`, `--g-shadow`. Hair lines `--line` / `--line-2`.

## Type
- Headings `--fd` Thmanyah Serif Display 700; text `--f` Thmanyah Sans 400 / 500 / 700, in both languages.
- A light hand `--hand` for small asides only. Western digits everywhere. Labels in capitals in English only, never whole sentences.

## Shape and space
- Corners: cards `--r` 18px, small cards `--r-sm` 12px, buttons and fields `--rb` 8px, the tray round tabs `--rb-o` 12px. No pills.
- Two button sizes: main 42px with 14px beside the words, small 32px with 10px (44 / 36 on touch).
- One pair of edges, `--gut` / `--edge` (content at most 1280px), for header, sections and footer. Between sections `--sec`,
  inside a section `--in`.

## Pictures and motion
- Real photographs and Farah's paintings only; objects are cut out or laid on a warm beige stage. Stamps are decorative.
- Each kind has its own movement: stickers peel, postcards turn over, paintings come forward, calendar pages tear off. Slow and
  soft; everything stands still with reduced motion and is reachable by keyboard and touch.

## Before showing a page
`motion-check.cjs` with the page's steps, 1440 and 390 wide, both languages, no sideways scroll, no console errors, axe (WCAG AA) clean.

## Between sections

No dotted or dashed rules. Sections are parted by space, or by one painted road (`.rdx`, see `web/assets/js/roads.js`): at most one between two sections,
never on pages where people pay or fill in their account. Lists use a 1px solid hair-line.
