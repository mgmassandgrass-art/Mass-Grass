// The files that travel with a deploy (web/_sale/, sale.js): copied once, whole, never served.  Needs web/_sale (tools/sale/files.py).
// NOFILES=1 SALE=1 sh test/local.sh   then   node test/sale.test.mjs
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const B = process.env.API || 'http://localhost:8787', PW = process.env.LOCAL_ADMIN_PW || 'local-admin-only-1', DIR = new URL('../../web/_sale/', import.meta.url);
let bad = 0, jar = ''; const ok = (n, c, x) => { console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : x ?? ''); if (!c) bad++; };
const api = async (m, p, body) => { const r = await fetch(B + p, { method: m, headers: { origin: B, cookie: jar, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }); const sc = r.headers.get('set-cookie'); if (sc) jar = sc.split(';')[0]; return { s: r.status, j: await r.json().catch(() => null) }; };
const list = JSON.parse(readFileSync(new URL('list.json', DIR))).files, sha = (b) => createHash('sha256').update(b).digest('hex');
for (const p of ['/_sale/list.json', '/_sale/' + list[0].f, '/%5fsale/list.json', '//_sale/list.json', '/_sale%2Flist.json', '/x/../_sale/list.json', '/_SALE/list.json', '/%255fsale/list.json']) { const r = await fetch(B + p); ok('not served: ' + p, r.status === 404 && !(await r.text()).includes('"files"'), r.status); }
await api('POST', '/api/login', { email: 'info@massandgrass.com', password: PW });
let n = 0, was = -1, stuck = 0; const t0 = Date.now();
while (n < list.length && stuck < 60 && Date.now() - t0 < 240e3) {
  await Promise.all([fetch(B + '/'), fetch(B + '/api/catalog')].map((x) => x.then((r) => r.text())));
  n = (await api('GET', '/api/admin/files')).j.files.reduce((a, x) => a + x.n, 0); stuck = n === was ? stuck + 1 : 0; was = n; await new Promise((r) => setTimeout(r, 60));
}
ok(`every file is in the shop (${n}/${list.length})`, n === list.length);
const sizes = Object.fromEntries((await api('GET', '/api/admin/files')).j.files.map((x) => [x.kind + ':' + x.product_id, x.size]));
const want = {}; for (const x of list) want[x.kind + ':' + x.id] = (want[x.kind + ':' + x.id] || 0) + x.size;
ok('every piece has its bytes', Object.keys(want).every((k) => want[k] === sizes[k]));
await new Promise((r) => setTimeout(r, 300)); for (let i = 0; i < 3; i++) await (await fetch(B + '/')).text();
ok('nothing is copied twice', (await api('GET', '/api/admin/files')).j.files.reduce((a, x) => a + x.n, 0) === list.length);
const cat = (await api('GET', '/api/catalog')).j; ok('only the calendars and the book still wait for a file', cat.nofile.every((k) => /^(calendar|book):/.test(k)), cat.nofile.join());
// what a buyer downloads is the same file, byte for byte (a free piece, so no payment is needed)
const all = (await api('GET', '/api/admin/products')).j.products;
for (const [kind, id] of [['painting', 'thoub'], ['postcard', 'seafish'], ['sticker', 's-truck'], ['design', 'd-sticker-sheet'], ['bookmark', 'bm-tent']]) {
  const p = all.find((x) => x.kind === kind && x.id === id); await api('PUT', '/api/admin/products', { ...p, price: 0 });
  const r = await api('POST', '/api/orders', { email: `s-${id}@example.com`, items: [{ kind, k: id }] }), fs = r.j && r.j.order ? r.j.order.files : [], mine = list.filter((x) => x.kind === kind && x.id === id);
  let same = fs.length === mine.length && fs.length > 0;
  for (const f of fs) { const d = Buffer.from(await (await fetch(B + f.url)).arrayBuffer()), m = mine.find((x) => x.name === f.name); same = same && m && sha(d) === sha(readFileSync(new URL(m.f, DIR))); }
  ok(`${kind} ${id}: the download is the file`, same, r.s + ' ' + JSON.stringify(r.j).slice(0, 160));
}
console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
