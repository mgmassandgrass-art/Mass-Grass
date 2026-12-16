-- Shop v2 (Dec 2026): stock taken once per order, orders flagged for a refund, and Farah's first decorative stamp.
-- stock_taken: 1 once a paid order has taken its printed copies / stamps from stock (and counted as sold); never twice.
ALTER TABLE orders ADD COLUMN stock_taken INTEGER NOT NULL DEFAULT 0;
-- flag: '' | 'short' (paid, but fewer copies were left than it needed) | 'sold_out' (cancelled before payment, nothing taken)
ALTER TABLE orders ADD COLUMN flag TEXT NOT NULL DEFAULT '';
-- orders paid before this step already counted their "sold" figures
UPDATE orders SET stock_taken=1 WHERE status='paid';
-- The Gaza stamp: a decorative stamp, not valid for postage. No price and no stock: not for sale until the owner sets both
-- in the admin (and marks it attachable to postcards if it may travel on a printed card).
INSERT OR IGNORE INTO products(id,kind,title_en,title_ar,place_en,place_ar,story_en,story_ar,price_cents,sale,is_new,hidden,sort,big,extra,updated_at)
VALUES('gaza','stamp','Gaza','غزة','Gaza','غزة','','',NULL,0,0,0,0,0,'{"img":"assets/stamp-gaza.webp","attachable":false,"cards":"all","gallery":[{"src":"assets/stamp-gaza.webp","alt_en":"The Gaza stamp, a decorative stamp by Farah Al-Helou","alt_ar":"طابع غزة، طابع تذكاري من رسم فرح الحلو","role":"art"}]}',0);
