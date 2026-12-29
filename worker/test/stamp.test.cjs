// Stock, printed + digital postcards, decorative stamps and bookmarks, against the local Worker and the stand-in PayPal
// (sh test/local.sh paypal). Run: node test/stamp.test.cjs
const { chromium } = require('playwright');
const B = process.env.API || 'http://localhost:8787', PP = 'http://localhost:8899', PW = process.env.LOCAL_ADMIN_PW || 'local-admin-only-1';
let bad = 0; const ok = (n, c, x) => { console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : x || ''); if (!c) bad++; };
let jar = '';
const api = async (m, p, body, opt = {}) => { const r = await fetch(B + p, { method: m, redirect: 'manual', headers: { origin: B, cookie: opt.anon ? '' : jar, 'content-type': opt.raw ? opt.raw.type : 'application/json' }, body: opt.raw ? opt.raw.body : body ? JSON.stringify(body) : undefined });
  const sc = r.headers.get('set-cookie'); if (sc && !opt.anon) jar = sc.split(';')[0]; return { s: r.status, j: await r.json().catch(() => null) }; };
const order = (items, ship, email = 'st@example.com') => api('POST', '/api/orders', { email, items, ship }, { anon: true });
const capture = (o) => api('POST', `/api/orders/${o.id}/capture`, { access: o.access }, { anon: true });
const approve = (o) => fetch(o.approve + '&stay=1');
const ppGet = async (id) => (await fetch(`${PP}/v2/checkout/orders/${id}`, { headers: { authorization: 'Bearer mock-token' } })).json();
const AE = { country: 'AE', name: 'Test Buyer', phone: '+971 50 123 4567', line1: 'Street 1, Villa 2', city: 'Dubai' };

(async () => {
  await api('POST', '/api/login', { email: 'info@massandgrass.com', password: PW });
  const all = async () => (await api('GET', '/api/admin/products')).j.products;
  const get = async (kind, id) => (await all()).find((p) => p.kind === kind && p.id === id);
  const save = async (p, extra, more = {}) => api('PUT', '/api/admin/products', { ...p, ...more, extra: { ...p.extra, ...extra } });
  const stock = async (kind, id) => (await get(kind, id)).extra.stock;
  let r = await api('PUT', '/api/admin/settings', { shipping: { AE: { on: true, fee: 10, days: '7 days' } } });
  ok('admin opens shipping to the UAE', r.s === 200);

  // ---------- the seeded stamp: there, but not for sale ----------
  let stamp = await get('stamp', 'gaza');
  ok('the Gaza stamp is seeded with no price and no stock', stamp && stamp.price == null && stamp.extra.stock == null && /stamp-gaza/.test(stamp.extra.img), JSON.stringify(stamp));
  r = await order([{ kind: 'stamp', k: 'gaza', fmt: 'print', q: 1 }], AE);
  ok('a stamp with no price is not sold', r.s === 400 && r.j.error === 'item_unavailable', JSON.stringify(r.j));
  r = await save(stamp, {}, { price: 3 });
  r = await order([{ kind: 'stamp', k: 'gaza', fmt: 'print', q: 1 }], AE);
  ok('a stamp with a price but no stock is not sold', r.s === 400, JSON.stringify(r.j));

  // ---------- the server checks every field ----------
  const card0 = (await all()).find((p) => p.kind === 'postcard' && !p.hidden);
  const CARD = card0.id;
  r = await save(card0, { stock: -1 }); ok('a negative stock is refused', r.s === 400 && r.j.error === 'bad_stock', JSON.stringify(r.j));
  r = await save(card0, { stock: 2.5 }); ok('a stock that is not whole is refused', r.s === 400 && r.j.error === 'bad_stock');
  r = await save(card0, { stamps: ['BAD ID!'] }); ok('a bad stamp id is refused', r.s === 400 && r.j.error === 'bad_extra');
  r = await save(card0, { digital: false, print: { on: false } }); ok('a piece sold neither way is refused', r.s === 400 && r.j.error === 'nothing_to_sell');
  r = await save(card0, { print: { on: true, price: -4 } }); ok('a negative print price is refused', r.s === 400);
  r = await save(card0, { gallery: [{ src: 'javascript:alert(1)' }] }); ok('a gallery picture outside assets/ is refused', r.s === 400 && r.j.field === 'gallery');

  // ---------- set it up: postcard printed (3 left), stamp (2 left), attachable ----------
  r = await save(card0, { digital: true, print: { on: true, price: 5, size: '10 × 15 cm', size_ar: '10 × 15 سم' }, stock: 3, stamps: 'all' });
  ok('admin offers the postcard printed, 3 copies', r.s === 200, JSON.stringify(r.j));
  stamp = await get('stamp', 'gaza');
  r = await save(stamp, { stock: 2, attachable: true, cards: 'all' }, { price: 3 });
  ok('admin prices the stamp, 2 in stock, attachable', r.s === 200, JSON.stringify(r.j));
  const up = await api('POST', `/api/admin/files?kind=postcard&pid=${CARD}&name=card.pdf`, null, { raw: { type: 'application/pdf', body: Buffer.from('%PDF-1.4 postcard file\n') } });
  ok('admin uploads the postcard file', up.s === 200);
  const cat = await (await fetch(B + '/api/catalog')).json();
  const pc = cat.products.find((p) => p.kind === 'postcard' && p.id === CARD), st = cat.products.find((p) => p.kind === 'stamp' && p.id === 'gaza');
  ok('the catalog shows availability, never the exact stock', pc.extra.stock === undefined && pc.extra.avail === 'low' && pc.extra.max === 3 && st.extra.stock === undefined && st.extra.avail === 'low', JSON.stringify([pc.extra, st.extra]));
  const cardPrice = pc.price != null ? pc.price : cat.prices.postcard;

  // ---------- refusals ----------
  r = await order([{ kind: 'postcard', k: CARD, fmt: 'print', q: 4 }], AE);
  ok('more printed copies than are left are refused', r.s === 409 && r.j.error === 'out_of_stock', JSON.stringify(r.j));
  r = await order([{ kind: 'postcard', k: CARD, fmt: 'print', q: 2, stamp: 'gaza' }, { kind: 'stamp', k: 'gaza', fmt: 'print', q: 1 }], AE);
  ok('stamps are counted over the whole order (2 on cards + 1 alone > 2)', r.s === 409 && r.j.error === 'out_of_stock' && r.j.k === 'gaza', JSON.stringify(r.j));
  r = await order([{ kind: 'postcard', k: CARD, stamp: 'gaza' }]);
  ok('a stamp on a digital postcard is refused', r.s === 400 && r.j.error === 'stamp_unavailable', JSON.stringify(r.j));
  r = await order([{ kind: 'stamp', k: 'gaza' }]);
  ok('a stamp as a file is refused', r.s === 400 && r.j.error === 'item_unavailable');
  r = await order([{ kind: 'postcard', k: CARD, fmt: 'print', q: 1, stamp: 'nope' }], AE);
  ok('an unknown stamp is refused', r.s === 400 && r.j.error === 'stamp_unavailable');

  // ---------- digital only: no shipping asked ----------
  r = await order([{ kind: 'postcard', k: CARD }]);
  ok('a digital postcard needs no address', r.s === 201 && r.j.total === cardPrice, JSON.stringify(r.j));
  let pp = await ppGet((await api('GET', '/api/admin/order?id=' + r.j.id)).j.order.paypal_id);
  ok('PayPal is told there is nothing to ship', !pp.purchase_units[0].shipping && pp.purchase_units[0].amount.breakdown.shipping.value === '0.00', JSON.stringify(pp.purchase_units[0]));

  // ---------- a stamp bought alone ----------
  r = await order([{ kind: 'stamp', k: 'gaza', fmt: 'print', q: 1 }]);
  ok('a stamp alone needs an address', r.s === 400 && r.j.error === 'ship_country');
  r = await order([{ kind: 'stamp', k: 'gaza', fmt: 'print', q: 1 }], AE);
  ok('a stamp alone: €3 + €10 shipping', r.s === 201 && r.j.total === 13, JSON.stringify(r.j));
  const alone = r.j;

  // ---------- mixed: printed card with a stamp + the card's file; shipping once, files only after capture ----------
  r = await order([{ kind: 'postcard', k: CARD, fmt: 'print', q: 1, stamp: 'gaza', p: 0.01 }, { kind: 'postcard', k: CARD }], AE, 'mix@example.com');
  ok('mixed order: (5 + 3) + the file + shipping once', r.s === 201 && r.j.total === 8 + cardPrice + 10, JSON.stringify(r.j));
  const mix = r.j;
  let o = (await api('GET', '/api/admin/order?id=' + mix.id)).j.order;
  ok('the order keeps the stamp on its card', o.items[0].stamp && o.items[0].stamp.k === 'gaza' && o.items[0].stamp.cents === 300 && o.shipping === 10, JSON.stringify(o.items));
  r = await capture(mix);
  ok('not approved yet: no payment, no files', r.s === 402);
  ok('...and no stock taken', (await stock('postcard', CARD)) === 3 && (await stock('stamp', 'gaza')) === 2);
  await approve(mix);
  r = await capture(mix);
  ok('approved: paid, with the file of the digital line', r.s === 200 && r.j.order.status === 'paid' && r.j.order.files.some((f) => /card\.pdf/.test(f.name)) && /card\.pdf/.test(r.j.order.files[0].name), JSON.stringify(r.j && r.j.order && r.j.order.files));
  ok('the buyer sees the stamp on the order', r.j.order.items[0].stamp && r.j.order.items[0].stamp.t);
  ok('stock taken once: card 2, stamp 1', (await stock('postcard', CARD)) === 2 && (await stock('stamp', 'gaza')) === 1);
  const sold1 = (await get('postcard', CARD)).sold;
  r = await capture(mix); ok('a second capture answers the same order', r.s === 200 && r.j.order.status === 'paid');
  r = await api('POST', '/api/admin/orders/check', { id: mix.id }); ok("the admin's check on a paid order changes nothing", r.s === 200);
  await fetch(B + '/__scheduled?cron=*/15+*+*+*+*');
  r = await api('PUT', '/api/admin/orders', { id: mix.id, status: 'paid' });
  ok('marking it paid again by hand is harmless', r.s === 200);
  ok('still card 2, stamp 1, sold counted once', (await stock('postcard', CARD)) === 2 && (await stock('stamp', 'gaza')) === 1 && (await get('postcard', CARD)).sold === sold1);
  r = await api('POST', '/api/track', { id: mix.id, email: 'mix@example.com' }, { anon: true });
  ok('the order page data carries the stamp', r.s === 200 && r.j.order.items[0].stamp && r.j.order.items[0].stamp.k === 'gaza', JSON.stringify(r.j));

  // ---------- cancelled and failed payments take nothing ----------
  r = await order([{ kind: 'postcard', k: CARD, fmt: 'print', q: 1 }], AE); const cx = r.j;
  r = await api('PUT', '/api/admin/orders', { id: cx.id, status: 'cancelled' }); ok('admin cancels an order', r.s === 200);
  r = await capture(cx); ok('a cancelled order cannot be captured', r.s === 402);
  r = await order([{ kind: 'postcard', k: CARD, fmt: 'print', q: 1 }], AE); const fx = r.j;
  r = await api('POST', '/api/admin/orders/check', { id: fx.id }); ok('a payment never approved is not taken', r.s === 402);
  ok('stock untouched by them: card 2', (await stock('postcard', CARD)) === 2);

  // ---------- sold out between the bag and the payment ----------
  r = await order([{ kind: 'stamp', k: 'gaza', fmt: 'print', q: 1 }], AE); const lastB = r.j;
  ok('two orders for the last stamp are both started', alone.id && lastB.id);
  await approve(alone); await approve(lastB);
  const before = await stock('stamp', 'gaza'); r = await capture(alone); const after = await stock('stamp', 'gaza'); ok('the first one pays and takes the last stamp', r.s === 200 && after === 0, JSON.stringify([before, r.s, r.j && r.j.error, after]));
  r = await capture(lastB); ok('the second one is refused before any money is taken', r.s === 409 && r.j.error === 'out_of_stock', JSON.stringify(r.j));
  pp = await ppGet((await api('GET', '/api/admin/order?id=' + lastB.id)).j.order.paypal_id);
  o = (await api('GET', '/api/admin/order?id=' + lastB.id)).j.order;
  ok('PayPal never captured it; the order is cancelled and flagged', pp.status !== 'COMPLETED' && o.status === 'cancelled' && o.flag === 'sold_out', JSON.stringify([pp.status, o.status, o.flag]));
  const cat2 = await (await fetch(B + '/api/catalog')).json();
  ok('the catalog says the stamp is sold out', cat2.products.find((p) => p.kind === 'stamp' && p.id === 'gaza').extra.avail === 'out');
  r = await order([{ kind: 'stamp', k: 'gaza', fmt: 'print', q: 1 }], AE); ok('a sold-out stamp is refused', r.s === 409 && r.j.error === 'out_of_stock');
  r = await order([{ kind: 'postcard', k: CARD, fmt: 'print', q: 1, stamp: 'gaza' }], AE); ok('a sold-out stamp cannot go on a card', r.s === 409 || r.s === 400, JSON.stringify(r.j));

  // ---------- paid at PayPal, but stock gone meanwhile: kept, flagged for a refund, stock never below 0 ----------
  r = await order([{ kind: 'postcard', k: CARD, fmt: 'print', q: 2 }], AE); const late = r.j;
  await approve(late);
  const lid = (await api('GET', '/api/admin/order?id=' + late.id)).j.order.paypal_id;
  await fetch(`${PP}/v2/checkout/orders/${lid}/capture`, { method: 'POST', headers: { authorization: 'Bearer mock-token' } }); // the money is taken, the buyer never came back
  await save(await get('postcard', CARD), { stock: 1 });
  r = await api('POST', '/api/admin/orders/check', { id: late.id });
  o = (await api('GET', '/api/admin/order?id=' + late.id)).j.order;
  ok('the paid order is kept and flagged short', r.s === 200 && o.status === 'paid' && o.flag === 'short', JSON.stringify([r.s, o.status, o.flag]));
  ok('stock stops at 0', (await stock('postcard', CARD)) === 0);
  r = await api('GET', '/api/admin/overview'); ok('the overview counts the flagged orders and low stock', r.j.flagged >= 2 && r.j.lowStock.some((x) => x.kind === 'stamp'), JSON.stringify([r.j.flagged, r.j.lowStock]));

  // ---------- bookmarks: accepted, not sold until priced and with a file ----------
  r = await api('POST', '/api/admin/products', { kind: 'bookmark', id: 'bm-test', title_en: 'Test bookmark', title_ar: 'فاصل تجربة', extra: { img: 'assets/stamp-gaza.webp' } });
  ok('admin adds a bookmark', r.s === 200, JSON.stringify(r.j));
  r = await order([{ kind: 'bookmark', k: 'bm-test' }]); ok('a bookmark with no price is not sold', r.s === 400 && r.j.error === 'item_unavailable');
  await save(await get('bookmark', 'bm-test'), {}, { price: 2 });
  r = await order([{ kind: 'bookmark', k: 'bm-test' }]); ok('a priced bookmark without its file is not sold', r.s === 409 && r.j.error === 'not_ready');
  await api('POST', '/api/admin/files?kind=bookmark&pid=bm-test&name=bm.pdf', null, { raw: { type: 'application/pdf', body: Buffer.from('%PDF-1.4 bookmark\n') } });
  r = await order([{ kind: 'bookmark', k: 'bm-test' }]); ok('with a price and a file, the bookmark sells', r.s === 201 && r.j.total === 2, JSON.stringify(r.j));

  // ---------- the buy box in the browser ----------
  await save(await get('postcard', CARD), { stock: 5 });
  await save(await get('stamp', 'gaza'), { stock: 4 });
  const b = await chromium.launch(), c = await b.newContext(), p = await c.newPage(), errs = []; p.on('pageerror', (x) => errs.push(x.message));
  await p.goto(`${B}/calendars/order?kind=postcard&id=${CARD}`, { waitUntil: 'load' }); await p.waitForSelector('.bb');
  ok('the buy box offers the file and the printed card', (await p.locator('.bb input[type=radio][value=pdf]').count()) === 1 && (await p.locator('.bb input[type=radio][value=print]').count()) === 1);
  await p.check('.bb input[value=print]');
  ok('printed: quantity and the stamp choice appear', (await p.locator('.bb-step').count()) === 1 && (await p.locator('.bb input[value=gaza]').count()) === 1);
  ok('the stamp is never called postage', /not valid for postage/i.test(await p.textContent('.bb')));
  await p.check('.bb input[value=gaza]'); await p.click('[data-bbq="1"]');
  ok('focus stays in the box after a change', await p.evaluate(() => !!document.activeElement.closest('.bb')));
  ok('the total is (card + stamp) × 2', /16/.test(await p.textContent('.bb-tt')), await p.textContent('.bb-tt'));
  await p.click('[data-bb=add]');
  const bagNow = await p.evaluate(() => JSON.parse(localStorage.mgBag || '[]'));
  ok('the bag line carries the stamp and the quantity', bagNow.length === 1 && bagNow[0].stamp === 'gaza' && bagNow[0].q === 2 && bagNow[0].fmt === 'print', JSON.stringify(bagNow));
  await p.goto(B + '/checkout', { waitUntil: 'load' }); await p.waitForSelector('#f');
  ok('checkout shows the stamp and asks for the address once', /decorative stamp/i.test(await p.textContent('.co-ls')) && (await p.locator('#sc').count()) === 1);
  await save(await get('stamp', 'gaza'), { stock: 0 });
  await p.goto(`${B}/calendars/order?kind=stamp&id=gaza`, { waitUntil: 'load' }); await p.waitForSelector('.bb');
  ok('a sold-out stamp shows "Sold out" and no button', /sold out/i.test(await p.textContent('.bb')) && (await p.locator('.bb [data-bb]').count()) === 0, await p.textContent('.bb'));
  await p.goto(B + '/checkout', { waitUntil: 'load' }); await p.waitForSelector('#f');
  ok('the bag line with the sold-out stamp is marked and payment held', (await p.locator('.co-ls .so').count()) === 1 && (await p.locator('#f [type=submit][disabled]').count()) === 1);
  await p.evaluate(() => { document.documentElement.lang = 'ar'; }); await p.click('#lang').catch(() => {});
  ok('no page errors', !errs.length, errs.join('|'));
  await b.close();
  console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
