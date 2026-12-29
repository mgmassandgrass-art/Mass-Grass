---
name: sale-files
description: Prepare and deliver the files buyers download (PDF and print-quality JPG) for Mass & Grass pieces, and put them in the live shop without the admin password. Use when a new painting, postcard, sticker, bookmark or design has to become a product for sale.
---
# Files for sale

- **Never in git**: the repository is public. Masters and sale files stay in the session's scratchpad and in `web/_sale/` (ignored by git).
- Source: the owner's own scans (Drive art folders in `drafts/drive/inventory.json`). Never a watermarked copy, never another artist's work. Paintings are printed at 300 dpi for A4; say what the file really is (PDF + high-resolution JPG), promise no bigger size.
- A postcard's art fills the card to its edge with 3 mm bleed; a sticker is cut out with its own edge.
- **Into the shop**: `web/_sale/list.json` + the files travel with ONE deploy; `worker/src/sale.js` copies one file per request or cron tick into the database and skips every piece that already has a file. `/_sale/*` always answers 404 to visitors.
- After the deploy ask the live site for `/api/catalog` until `nofile` lists only what is really missing, then move `web/_sale` away and deploy again.
- A piece without its file cannot be bought (it says "soon"). Test: `worker/test/sale.test.*`.
