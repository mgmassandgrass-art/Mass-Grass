#!/bin/sh
# A fresh local database with a local-only admin, then the Worker on :8787.  sh test/local.sh  (then: npm test)
# sh test/local.sh paypal   also starts a stand-in PayPal on :8899 and points the Worker at it (for test/pay.test.cjs).
cd "$(dirname "$0")/.." || exit 1
# PORT and STATE let two lanes run side by side (defaults: 8787, .state)
PORT="${PORT:-8787}"; ST="${STATE:-.state}"
rm -rf "$ST"
npx wrangler d1 migrations apply mass-grass --local --persist-to "$ST" -c wrangler.local.toml >/dev/null 2>&1 || exit 1
node tools/make-admin.mjs "${LOCAL_ADMIN_PW:-local-admin-only-1}" 2>/dev/null > "$ST/admin.sql"
npx wrangler d1 execute mass-grass --local --persist-to "$ST" -c wrangler.local.toml --file "$ST/admin.sql" >/dev/null 2>&1 || exit 1
# every piece gets a small stand-in file, as nothing is sold without one (not hill: free.test.cjs checks a piece that has none)
cat > "$ST/files.sql" <<'SQL'
INSERT INTO product_files(id,kind,product_id,name,size,type,chunks,created_at) SELECT 'stub-'||kind||'-'||id, kind, id, id||'.pdf', 14, 'application/pdf', 1, 0 FROM products WHERE kind<>'stamp' AND id<>'hill';
INSERT INTO product_files(id,kind,product_id,name,size,type,chunks,created_at) VALUES('stub-c1','calendar','current','calendar-2027.pdf',14,'application/pdf',1,0),('stub-c2','calendar','palestine-2027','palestine.pdf',14,'application/pdf',1,0),('stub-c3','calendar','gaza-2027','gaza.pdf',14,'application/pdf',1,0),('stub-b1','book','zero-waste','book.pdf',14,'application/pdf',1,0);
INSERT OR REPLACE INTO settings(k,v) VALUES('book','{"title_en": "Zero Waste & Our Palestinian Ancestors", "title_ar": "صفر نفايات وأجدادنا الفلسطينيون", "credit_en": "Text: Najla Abdellatif, drawings: Farah Al-Helou", "credit_ar": "النص: نجلاء عبد اللطيف، الرسوم: فرح الحلو", "pages": 112, "dir": "ltr", "ratio": 0.75, "imgs": ["assets/cf-hero.webp", "assets/cf-alley.webp", "assets/cf-waves.webp", "assets/cf-house.webp", "assets/cf-guitar.webp", "assets/cf-seafish.webp", "assets/cf-pflower.webp", "assets/cf-hill.webp"]}');
INSERT INTO file_chunks(file_id,idx,data) SELECT id, 0, CAST('%PDF-1.4 stub' || char(10) AS BLOB) FROM product_files;
SQL
[ -n "$NOFILES" ] || npx wrangler d1 execute mass-grass --local --persist-to "$ST" -c wrangler.local.toml --file "$ST/files.sql" >/dev/null 2>&1 || exit 1
[ -n "$SALE" ] && set -- "$1" --var "SALE:$SALE"
if [ "$1" = "paypal" ]; then
  node test/paypal-mock.mjs & 
  exec npx wrangler dev --local --persist-to "$ST" -c wrangler.local.toml --port "$PORT" --test-scheduled \
    --var PAYPAL_CLIENT_ID:local-test --var PAYPAL_SECRET:local-test --var PAYPAL_API:http://localhost:8899
fi
exec npx wrangler dev --local --persist-to "$ST" -c wrangler.local.toml --port "$PORT" --test-scheduled $2 $3
