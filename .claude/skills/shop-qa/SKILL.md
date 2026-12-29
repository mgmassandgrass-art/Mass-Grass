---
name: shop-qa
description: Full review of the Mass & Grass shop and its admin, button by button and page by page, before a deploy. Use when the owner asks for a review, a check of everything, or before «انشر».
---
# Full review of the shop

Always against throwaway local copies, never the live site (the checks buy, hide, save and delete).

1. **Copies.** One per job: `cd worker && PORT=8811 STATE=/some/new/dir sh test/local.sh [paypal]`. The files are stand-ins and the book has a sample; at most five at once, started a few seconds apart.
2. **Pictures of every page** (desktop + phone, both languages): `node tools/qa/shots.cjs BASE OUT ar|en PATH...` reports errors, sideways scroll and broken pictures. Then LOOK at the pictures. Empty cells in a full-page picture may only be lazy images: scroll there before calling it a defect.
3. **Buttons of the shop**: `SITE=BASE node tools/qa/buttons.cjs desk|mob ar|en PATH...`. **Buttons of the admin**: `node tools/qa/admin_buttons.cjs BASE desk|mob [tab ...]`. "Nothing happened" on a tab that is already open, or on an empty form, is right. Any "ERROR after" is not.
4. **Links**: `tools/qa/links.cjs`. **Motion**: the steps files of `ref-motion-match` (update their counts when the catalogue grows).
5. **Buying and accounts**: `tools/qa/flows.cjs` (paypal copy; `ONLY=visitor DEV=desk`, `DEV=mob`, `ONLY=rules,accounts,admin` side by side), then every file of `npm test`, `pay`, `ship`, `stamp` (paypal) and `e2e`, each on a fresh copy.
6. **Speed**: `tools/qa/perf.cjs`; the heaviest files of a page matter more than the count. On phones a picture needs about twice its shown width, not three times: set `sizes` for that. **Accessibility**: `tools/qa/axe.cjs`. **Images**: `tools/qa/image_audit.py`.
7. **The clock**: open the pages with the date set after new year; nothing may count down to a day that has passed.
8. A tool that reports "clean" with very few presses has probably not reached the page: check the number.

A failing check is either a defect or an old expectation. Read the page before changing the check.
