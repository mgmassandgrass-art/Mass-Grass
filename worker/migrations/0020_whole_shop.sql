-- The whole shop opens (29 Dec 2026): Farah's ready drawings join the shop with their sale files (worker/src/sale.js puts the files in).
-- The boatman painting and postcard are the same painting as "The Boat": hidden, the admin can show them again.
-- "Gaza Coast" had a price of 0 (free) by mistake: back to the shelf price.
INSERT OR IGNORE INTO products(id,kind,title_en,title_ar,place_en,place_ar,story_en,story_ar,price_cents,sale,is_new,hidden,sort,big,extra,updated_at) VALUES
('hymn','painting','Hymn of Green','ترنيمة الأخضر','','','','',NULL,0,1,0,50,0,'{}',1798560000000),
('thoub','painting','The Thoub','الثوب','','','','',NULL,0,1,0,51,0,'{}',1798560000000),
('seafish','postcard','Sea Fish','سمك البحر','','','','',NULL,0,1,0,52,0,'{}',1798560000000),
('fishes','postcard','Me & the Fishes','أنا والأسماك','','','','',NULL,0,1,0,53,0,'{}',1798560000000),
('thoub','postcard','The Thoub','الثوب','','','','',NULL,0,1,0,54,0,'{}',1798560000000),
('hymn','postcard','Hymn of Green','ترنيمة الأخضر','','','','',NULL,0,1,0,55,0,'{}',1798560000000),
('pmoon','postcard','Moon Swing','أرجوحة القمر','','','','',NULL,0,1,0,56,0,'{}',1798560000000),
('bikeride','postcard','Bike Ride','مشوار بالدراجة','','','','',NULL,0,1,0,57,0,'{}',1798560000000),
('s-truck','sticker','The Lemon Truck','شاحنة الليمون','','','','',NULL,0,1,0,58,0,'{"shape":"die"}',1798560000000),
('s-gate','sticker','The City Gate','بوابة المدينة','','','','',NULL,0,1,0,59,0,'{"shape":"die"}',1798560000000),
('s-door','sticker','The Old Door','الباب القديم','','','','',NULL,0,1,0,60,0,'{"shape":"die"}',1798560000000),
('s-boat','sticker','Boat on the Coast','قارب على الساحل','','','','',NULL,0,1,0,61,0,'{"shape":"die"}',1798560000000),
('d-lemon-truck','design','The Lemon Truck','شاحنة الليمون','','','','',NULL,0,1,0,62,0,'{}',1798560000000),
('d-kaak-cart','design','The Ka’ak Cart','عربة الكعك','','','','',NULL,0,1,0,63,0,'{}',1798560000000),
('d-old-houses','design','The Old Houses','البيوت القديمة','','','','',NULL,0,1,0,64,0,'{}',1798560000000),
('d-lemon-branch','design','The Lemon Branch','غصن الليمون','','','','',NULL,0,1,0,65,0,'{}',1798560000000),
('d-clay-jug','design','The Clay Jug','إبريق الفخار','','','','',NULL,0,1,0,66,0,'{}',1798560000000),
('d-christmas-tree','design','The Christmas Tree','شجرة الميلاد','','','','',NULL,0,1,0,67,0,'{}',1798560000000),
('d-sticker-sheet','design','Palestine Sticker Sheets, A5','أوراق ملصقات فلسطين، A5','','','','',NULL,0,1,0,68,0,'{}',1798560000000),
('bm-tent','bookmark','What Remains?','ماذا يبقى؟','','','','',200,0,1,0,69,0,'{}',1798560000000),
('bm-boat','bookmark','The Boat on the Hill','القارب على التلة','','','','',200,0,1,0,70,0,'{}',1798560000000),
('bm-fishers','bookmark','The Fishers','الصيّادان','','','','',200,0,1,0,71,0,'{}',1798560000000);
UPDATE products SET hidden=1 WHERE id='boatman' AND kind IN ('painting','postcard');
UPDATE products SET price_cents=NULL WHERE id='hero' AND kind='painting' AND price_cents=0;
INSERT OR REPLACE INTO settings(k,v) VALUES('launch_0020','1');
