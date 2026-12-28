// What the admin changes must show on the collection pages, which are built ahead: a new name and price, a hidden piece, a new piece.
// Against the local Worker (sh test/local.sh). Run: node test/live.test.cjs
const { chromium } = require('playwright');
const B = process.env.API || 'http://localhost:8787', PW = process.env.LOCAL_ADMIN_PW || 'local-admin-only-1';
let bad = 0, jar = ''; const ok = (n, c, x) => { console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : x || ''); if (!c) bad++; };
const api = async (m, p, b) => { const r = await fetch(B + p, { method: m, headers: { origin: B, cookie: jar, 'content-type': 'application/json' }, body: b ? JSON.stringify(b) : undefined });
  const sc = (r.headers.getSetCookie() || []).find((x) => x.startsWith('__Host-mg=')); if (sc) jar = sc.split(';')[0]; return { s: r.status, j: await r.json().catch(() => null) }; };
(async () => {
  await api('POST', '/api/login', { email: 'info@massandgrass.com', password: PW });
  const all = (await api('GET', '/api/admin/products')).j.products, get = (k, id) => all.find((p) => p.kind === k && p.id === id);
  const hill = get('painting', 'hill'), house = get('painting', 'house'), olive = get('sticker', 's-olives'), waves = get('postcard', 'waves');
  let r = await api('PUT', '/api/admin/products', { ...hill, title_en: 'Hill QA', title_ar: 'تلة تجربة', price: 14 }); ok('a painting gets a new name and price', r.s === 200, JSON.stringify(r.j));
  await api('PUT', '/api/admin/products', { ...house, hidden: true });
  await api('PUT', '/api/admin/products', { ...olive, hidden: true });
  await api('PUT', '/api/admin/products', { ...waves, hidden: true });
  const NEW = [['painting', 'assets/alley.webp'], ['postcard', 'assets/alley.webp'], ['sticker', 'assets/s-jug.webp']];
  for (const [k, img] of NEW) { r = await api('POST', '/api/admin/products', { id: 'qa-new-' + k, kind: k, title_en: 'New ' + k, title_ar: 'جديد ' + k, price: '', extra: { img } }); ok('a new ' + k + ' is added', r.s === 200 || r.s === 201, JSON.stringify(r.j)); }
  const b = await chromium.launch();
  for (const ar of [false, true]) {
    const c = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' }), p = await c.newPage(), errs = [], L = ar ? ' (ar)' : ' (en)';
    await c.addInitScript((a) => { localStorage.mgLang = a ? 'ar' : 'en'; }, ar); p.on('pageerror', (e) => errs.push(e.message));
    const go = async (u) => { await p.goto(B + u, { waitUntil: 'load' }); await p.waitForTimeout(500); };
    const n = (s) => p.locator(s).count();
    await go('/shop/paintings');
    ok('paintings: the hidden one is gone everywhere' + L, (await n('main a[href*="id=house"]')) === 0);
    ok('paintings: cards, small pictures and list agree' + L, await p.evaluate(() => { const a = document.querySelectorAll('.pv-card').length; return a === document.querySelectorAll('#pvst button').length && a === MG.products('painting').length; }));
    ok('paintings: the new name' + L, (await p.textContent('.pv-ditem[href*="id=hill"] .pv-dname')) === (ar ? 'تلة تجربة' : 'Hill QA'));
    const i = await p.evaluate(() => document.querySelector('.pv-card[href*="id=hill"]').dataset.i); await p.click(`#pvst button >> nth=${i}`); await p.waitForTimeout(300);
    ok('paintings: its own price on the button' + L, /14/.test(await p.textContent('#pvadd')) && (await p.textContent('#pvn')) === (ar ? 'تلة تجربة' : 'Hill QA'), await p.textContent('#pvadd'));
    ok('paintings: the new one stands in the gallery and the rows' + L, (await n('.pv-card[href*="qa-new-painting"]')) === 1 && (await n('.pv-ditem[href*="qa-new-painting"]')) >= 2);
    await go('/shop/stickers');
    ok('stickers: the hidden one is gone, the new one first in the grid' + L, (await n('main a[href*="id=s-olives"]')) === 0 && /qa-new-sticker/.test(await p.getAttribute('.gc:not(.sv-c) a >> nth=0', 'href')));
    await go('/shop/postcards');
    ok('postcards: the hidden one is gone, the new one in the grid' + L, (await n('main a[href*="id=waves"]')) === 0 && (await n('.pk:not(.sv-c) a[href*="qa-new-postcard"]')) === 1);
    ok('postcards: the pile and its small cards agree' + L, (await n('.pk-ci')) === (await n('.pk-th')) && (await p.textContent('.pk-th >> nth=0')) !== null);
    await go('/shop/piece?k=painting&id=qa-new-painting'); ok('the new one has its page' + L, (await p.textContent('h1')).includes(ar ? 'جديد' : 'New'));
    ok('no page errors' + L, !errs.length, errs.join(' | ')); await c.close();
  }
  await b.close();
  for (const x of [hill, house, olive, waves]) await api('PUT', '/api/admin/products', x);
  for (const [k] of NEW) await api('DELETE', `/api/admin/products?id=qa-new-${k}&kind=${k}`);
  console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0);
})();
