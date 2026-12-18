# Reference analysis: madeeingaza.com (18 Dec 2026)

Owner's request: rebuild the site's front end on this reference's page map, section order, layout, sizes, spacing and motion
(desktop + phone), with Mass & Grass content, photos and identity. New code; none of the reference's images, text or fonts
(Thmanyah is a paid licence). Step 1 = this analysis; step 2 = home page preview only; step 3 = the rest. Nothing deployed,
the live site untouched, accounts/payment mocked in the preview.

The reference belongs to another Gaza studio (Bella & Abdelrahman, "made.in.gaza"); it is not the owner's.

## Page map (sitemap: 604 URLs = 12 pages + ~300 product pages, each in /ar and /en/)
| Reference | What it is | Ours |
|---|---|---|
| `/` | home | `/` |
| `/exclusive/` | 2027 calendar limited edition, countdown, 6 numbered sections | calendar page |
| `/stickers/` | stickers | stickers |
| `/stamps/` | stamps | stamps (kind `stamp`) |
| `/designs/` | clothes ("cities you wear") | cloth / designs |
| `/keffiyeh/` | keffiyeh of nations | no match |
| `/paintings/` | paintings | paintings |
| `/concept/` | bold art (collage portraits) | no match (book?) |
| `/goods/` | bookmarks, posters, phone wallpapers | bookmarks / postcards |
| `/story/` | the two designers' story | Farah's story |
| `/gaza/` | everything about Gaza (category page) | Places in Gaza? |
| `/work/<slug>/` | one product: image left, details right, "from the same collection" | product page |

## Shared parts
- Header (desktop, sticky, 125px, solid #070B09, no blur). Row 1 (~66px): logo + wordmark at the right; sections in the middle
  (13-14px, active one with a red dot); at the left the story link, a round "EN" outline pill, gold filled "Contact" pill.
  Row 2 (~58px): centred strip in a rounded outline: "Support the project" + two pills (Chuffed red outline, Ko-fi gold) | "Follow"
  + four round social icons. Inner pages add a thin announcement bar above the header (~45px).
- Header (phone): no menu button. Row 1 logo + wordmark / story + EN; row 2 round icons (support, shop, socials);
  row 3 the sections as round chips scrolling sideways, active chip gold filled.
- Footer: 4 columns (logo + one line / Browse links / Support: text + two large card buttons / Follow: text + 2x2 social
  buttons), a rule, then copyright and a one-line tagline. Phone: stacked.
- Dotted rule between big sections (`svg`, 30px).
- About + FAQ accordion (two rows with a round +) at the end of every page, 1180px wide.
- Tokens: night #080C0A, surface #121C16, cream #ECE7D9, gold #C9A24B, emerald #2BB585, watermelon #E8344E, lines 12% cream,
  content width 1180px, radius ~16px cards / pill buttons. Display h1 ~90px desktop.

## Home sections (desktop heights at 1440)
1. Exclusive hero (752): image card on the left (rounded, ~520px, a product mockup chosen at random per visit; caption row
   under it with a rule + "all pieces"), on the right: red-dot eyebrow, two-line h1, lead, countdown in 4 boxes, two buttons.
2. Second hero (687): collection slider left (fanned pieces, dots + collection name, autoplay), right: eyebrow, h1 in two
   colours, lead, two buttons, a row of three figures.
3. Collections (2204): centred eyebrow + h2 + lead, bento grid of 7 cards (big 2-col + 1 / 3 / big 2-col + 1); each card an
   image well, number, coloured kind label, title, two lines.
4. Story band (596): logo centred, h2, two paragraphs, gold button, signature line.
5. About + FAQ accordion (884 incl. footer gap). Footer.
Phone: same order, each hero stacks image first then text.

## Motion (from their CSS/JS + a recording)
- Reveal: `.reveal` opacity 0 + translateY(26px) -> in, .8s ease (0.5s on phones), IntersectionObserver ~12% threshold, once.
- Hero pieces drop / fly in / sway (keyframes hsDrop, hsFly, hsSway, hsStitch...), sliders autoplay every ~3.2-6.2s, only while
  on screen, pause on hover; countdown ticks every second.
- prefers-reduced-motion turns all of it off.
- Not seen yet: hover on cards, the lightbox, drag feel of the sliders.
