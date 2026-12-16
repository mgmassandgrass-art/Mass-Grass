// QA flows for the shop, against the LOCAL Worker and the stand-in PayPal only (never production):
//   cd worker && sh test/local.sh paypal      (fresh .state, local admin, PayPal stand-in on :8899)
//   node tools/qa/flows.cjs                   (from the repo root; SITE=http://localhost:8787 OUT=docs/shop-v2/qa)
// Desktop (1440, mouse + keyboard) and phone (iPhone 13, touch). It sets TEST values through the admin API (a printed
// postcard at €5 with 5 copies, the Gaza stamp at €3 with 4 copies, UAE shipping €10): local data only.
// Writes screenshots (JPEG q70, scale 1) and results.json into OUT; exit code 1 when a check fails.
const { chromium, devices } = require('playwright');
const fs = require('fs'), path = require('path');
const B = process.env.SITE || 'http://localhost:8787', PW = process.env.LOCAL_ADMIN_PW || 'local-admin-only-1';
const OUT = process.env.OUT || path.join(__dirname, '../../docs/shop-v2/qa');
fs.mkdirSync(OUT, { recursive: true });
const results = [], pages = {};
const rec = (area, name, pass, ev) => { results.push({ area, name, pass: !!pass, ev: ev || '' }); console.log(pass ? 'ok  ' : 'FAIL', `[${area}]`, name, pass ? '' : ev || ''); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- the admin API (cookie jar) ----------
let adm = '';
const api = async (m, p, body, jar = adm, raw) => {
  const r = await fetch(B + p, { method: m, redirect: 'manual', headers: { origin: B, cookie: jar || '', 'content-type': raw ? raw.type : 'application/json' }, body: raw ? raw.body : body ? JSON.stringify(body) : undefined });
  const sc = r.headers.getSetCookie ? r.headers.getSetCookie() : []; const c = sc.find((x) => x.startsWith('__Host-mg='));
  return { s: r.status, j: await r.json().catch(() => null), jar: c ? c.split(';')[0] : '' };
};
const prod = async (kind, id) => (await api('GET', '/api/admin/products')).j.products.find((p) => p.kind === kind && p.id === id);
const save = (p, extra, more = {}) => api('PUT', '/api/admin/products', { ...p, ...more, extra: { ...p.extra, ...extra } });

// ---------- what every page is checked for ----------
const EXPECTED = [/\/api\/me\b/, /\/api\/me\/avatar/, /nothing-here/, /favicon/];
function watch(page, tag) {
  const log = { console: [], failed: [] };
  page.on('pageerror', (e) => log.console.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/status of 40[14]/.test(m.text())) log.console.push(m.text().slice(0, 200)); });
  page.on('response', (r) => { if (r.status() >= 400 && !EXPECTED.some((x) => x.test(r.url()))) log.failed.push(r.status() + ' ' + r.url().replace(B, '')); });
  page.on('requestfailed', (r) => { const u = r.url(); if (!/^data:|localhost:8899/.test(u) && !/ERR_ABORTED/.test(r.failure()?.errorText || '')) log.failed.push('failed ' + u.replace(B, '') + ' ' + (r.failure()?.errorText || '')); });
  page._qa = { log, tag };
  return log;
}
async function shot(page, name, full) {
  const f = path.join(OUT, `${name}.jpg`);
  try {
    if (full) {
      const h = await page.evaluate(() => Math.min(document.documentElement.scrollHeight, 4200)), w = page.viewportSize().width;
      await page.screenshot({ path: f, type: 'jpeg', quality: 70, fullPage: true, clip: { x: 0, y: 0, width: w, height: h } });
    } else await page.screenshot({ path: f, type: 'jpeg', quality: 70 });
  } catch (e) { console.log('shot failed', name, e.message); }
  return path.relative(path.join(__dirname, '../..'), f);
}
// walk down the page so lazy pictures and reveals load, then check it
async function audit(page, url, name) {
  const tag = page._qa.tag, before = { c: page._qa.log.console.length, f: page._qa.log.failed.length };
  await page.goto(B + url, { waitUntil: 'load' }); await sleep(500);
  await page.evaluate(async () => { const h = document.documentElement.scrollHeight; for (let y = 0; y < h; y += innerHeight * 0.8) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); } scrollTo(0, 0); });
  await sleep(700);
  const res = await page.evaluate(() => {
    const vw = document.documentElement.clientWidth, over = document.documentElement.scrollWidth - vw;
    const wide = over > 1 ? [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.right > vw + 1 && getComputedStyle(e).position !== 'fixed'; }).slice(0, 5).map((e) => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).join('.') : '')) : [];
    const broken = [...document.images].filter((i) => i.complete && i.currentSrc && i.naturalWidth === 0).map((i) => i.getAttribute('src'));
    return { over, wide, broken };
  });
  const sp = await shot(page, `${tag}-${name}`, true);
  const log = page._qa.log;
  pages[`${tag} ${url}`] = { overflow: res.over > 1 ? res.over : 0, wide: res.wide, broken: res.broken, console: log.console.slice(before.c), failed: log.failed.slice(before.f), shot: sp };
  return sp;
}

async function adminSetup() {
  const r = await api('POST', '/api/login', { email: 'info@massandgrass.com', password: PW }, ''); adm = r.jar;
  rec('setup', 'local admin signs in', r.s === 200 && adm);
  await api('POST', '/api/admin/files?kind=painting&pid=hero&name=gaza-coast-QA.pdf', null, adm, { type: 'application/pdf', body: Buffer.from('%PDF-1.4 QA test file\n') });
  const card = await prod('postcard', 'hero');
  let x = await save(card, { digital: true, print: { on: true, price: 5, size: '10 × 15 cm (TEST)', size_ar: '10 × 15 سم (تجربة)' }, stock: 5, stamps: 'all' });
  rec('setup', 'TEST: postcard "hero" printed at €5, 5 copies, any stamp', x.s === 200, JSON.stringify(x.j));
  const st = await prod('stamp', 'gaza');
  x = await save(st, { stock: 4, attachable: true, cards: 'all' }, { price: 3 });
  rec('setup', 'TEST: stamp "gaza" €3, 4 copies, attachable', x.s === 200, JSON.stringify(x.j));
  const s = (await api('GET', '/api/admin/settings')).j.shipping || {};
  x = await api('PUT', '/api/admin/settings', { shipping: { ...s, AE: { on: true, fee: 10, days: 'TEST 7 days' } } });
  rec('setup', 'TEST: shipping to the UAE €10', x.s === 200);
}

// ---------- the visitor's path, on one device ----------
async function visitor(browser, dev) {
  const D = dev === 'desk';
  const ctx = await browser.newContext(D ? { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' }
    : { ...devices['iPhone 13'], deviceScaleFactor: 1, reducedMotion: 'reduce' });
  const page = await ctx.newPage(); watch(page, dev);
  const A = dev === 'desk' ? 'desktop' : 'mobile';
  const press = async (loc) => { if (D) { await loc.focus(); await page.keyboard.press('Enter'); } else await loc.tap(); };
  const step = async (name, fn) => { try { await fn(); } catch (e) { rec(A, name, false, 'threw: ' + e.message.split('\n')[0]); } };

  await step('home loads', async () => { await audit(page, '/', 'home'); rec(A, 'home loads', true, `${dev}-home.jpg`); });
  await step('paintings: grid mockup button', async () => {
    await audit(page, '/shop/paintings', 'paintings');
    const cell = page.locator('#main .mxc[data-kind=painting]').filter({ has: page.locator('.mxc-tg') }).first();
    await cell.scrollIntoViewIfNeeded(); await press(cell.locator('.mxc-tg'));
    await page.waitForFunction((el) => el.classList.contains('on'), await cell.elementHandle(), { timeout: 4000 });
    await sleep(800);
    const ok = await cell.evaluate((c) => { const m = c.querySelector('.mxc-mk'); const i = m && m.querySelector('img'); return !!m && m.innerHTML.length > 20 && (!i || (i.complete && i.naturalWidth > 0)); });
    await cell.screenshot({ path: path.join(OUT, `${dev}-painting-cell-mock.jpg`), type: 'jpeg', quality: 70 });
    rec(A, `paintings: mockup shown by the cell button (${D ? 'keyboard Enter' : 'tap'})`, ok, `${dev}-painting-cell-mock.jpg`);
  });
  await step('paintings: quick view', async () => {
    const link = page.locator('#main .mxc[data-kind=painting][data-id=hero] h3 a');
    await link.scrollIntoViewIfNeeded(); await press(link);
    await page.waitForSelector('dialog.peek[open] .pk-stage *', { timeout: 6000 });
    rec(A, `paintings: quick view opens (${D ? 'keyboard' : 'tap'})`, true);
    await sleep(500); await shot(page, `${dev}-painting-peek`);
    // to the photograph through the gallery buttons
    let role = '';
    for (let i = 0; i < 8; i++) {
      role = await page.getAttribute('dialog.peek[open] .pk-main', 'data-role'); if (role === 'mock') break;
      if (D) { await page.locator('dialog.peek[open] .pk-th [aria-pressed=true]').focus(); await page.keyboard.press('ArrowRight'); }
      else await page.locator('dialog.peek[open] .pk-ar.nx').tap();
      await sleep(250);
    }
    await sleep(900);
    const whole = await page.evaluate(() => { const m = document.querySelector('dialog.peek[open] .pk-main'), s = m.querySelector('.pk-stage'), r = m.getBoundingClientRect();
      const im = [...s.querySelectorAll('img')]; const loaded = im.length > 0 && im.every((i) => i.complete && i.naturalWidth > 0);
      const kids = [...s.querySelectorAll('img, .msc, .mscene')].map((e) => e.getBoundingClientRect()).filter((b) => b.width > 20);
      const inside = kids.every((b) => b.left >= r.left - 2 && b.right <= r.right + 2 && b.top >= r.top - 2 && b.bottom <= r.bottom + 2);
      return { loaded, inside, n: kids.length }; });
    const sp = await shot(page, `${dev}-painting-peek-mock`);
    rec(A, `paintings: mockup view through the gallery (${D ? 'arrow keys' : 'tap'})`, role === 'mock' && whole.loaded, `${sp} role=${role} ${JSON.stringify(whole)}`);
    rec(A, 'paintings: mockup whole inside its frame', whole.inside, JSON.stringify(whole));
    const add = page.locator('dialog.peek[open] .bb-add'); await press(add); await sleep(400);
    rec(A, 'paintings: added to the bag from the buy box', (await page.textContent('[data-bagn]')).trim() === '1');
    if (D) await page.keyboard.press('Escape'); else await page.locator('dialog.peek[open] [data-close]').tap();
  });
  await step('postcards', async () => {
    await audit(page, '/shop/postcards', 'postcards');
    const link = page.locator('#cards2 .mxc[data-id=hero] h3 a'); await link.scrollIntoViewIfNeeded(); await press(link);
    await page.waitForSelector('dialog.peek[open] .pk-stage *', { timeout: 6000 });
    const k = await page.evaluate(() => [...document.querySelectorAll('dialog.peek[open] .pk-th [data-v]')].findIndex((b) => /back|الظهر/i.test(b.getAttribute('aria-label'))));
    if (k >= 0) await press(page.locator(`dialog.peek[open] .pk-th [data-v="${k}"]`));
    await sleep(500);
    const role = await page.getAttribute('dialog.peek[open] .pk-main', 'data-role');
    const sp = await shot(page, `${dev}-postcard-back`);
    rec(A, 'postcards: front/back switch shows the back', role === 'back', `${sp} role=${role}`);
    const bb = page.locator('dialog.peek[open] .bb');
    const pr = bb.locator('input[value=print]');
    rec(A, 'postcards: buy box offers the printed card (TEST price)', (await pr.count()) === 1);
    if (D) await pr.check(); else await pr.tap();
    const sg = bb.locator('input[value=gaza]'); await sg.waitFor({ timeout: 3000 });
    if (D) await sg.check(); else await sg.tap();
    await sleep(300);
    const tt = await bb.locator('.bb-tt b').textContent();
    await bb.scrollIntoViewIfNeeded(); const sp2 = await shot(page, `${dev}-postcard-stamp`);
    rec(A, 'postcards: printed + stamp total is €8 (5 + 3)', /8/.test(tt) && !/18|28/.test(tt), `${sp2} total=${tt}`);
    rec(A, 'postcards: stamp never called postage', /not valid for postage/i.test(await bb.textContent()));
    await press(bb.locator('.bb-add')); await sleep(400);
    rec(A, 'postcards: printed card with stamp in the bag', (await page.textContent('[data-bagn]')).trim() === '2');
    if (D) await page.keyboard.press('Escape'); else await page.locator('dialog.peek[open] [data-close]').tap();
    await page.locator('#stgrid').scrollIntoViewIfNeeded(); await sleep(400);
    await page.locator('#stamp-shop').screenshot({ path: path.join(OUT, `${dev}-stamps.jpg`), type: 'jpeg', quality: 70 }).catch(() => {});
  });
  for (const [u, n] of [['/shop/stickers', 'stickers'], ['/calendars/things-kept-in-bottles-2027', 'calendar'], ['/calendars/palestine-a-journey-through-time-and-space-2027', 'palestine'],
    ['/calendars/places-in-gaza-2027', 'gaza'], ['/shop/more-designs', 'designs'], ['/farahs-story', 'story'], ['/shop', 'shop'], ['/help', 'help'], ['/track', 'track']]) {
    await step('page ' + n, async () => { await audit(page, u, n); });
  }
  await step('bag and checkout', async () => {
    await page.goto(B + '/checkout?cc=AE', { waitUntil: 'load' }); await page.waitForSelector('#f');
    await sleep(400); await shot(page, `${dev}-checkout`, true);
    rec(A, 'checkout: mixed bag asks for the address', (await page.locator('#sc').count()) === 1);
    await page.selectOption('#sc', 'AE'); await sleep(300);
    const fee = await page.textContent('#shipFee'), tot = await page.textContent('#coTotal');
    rec(A, 'checkout: UAE fee €10 and total 12 + 8 + 10 = €30', /10/.test(fee) && /30/.test(tot), `fee=${fee} total=${tot}`);
    await page.fill('#em', `qa-${dev}@example.com`); await page.fill('#sf', 'QA'); await page.fill('#sl', 'Tester'); await page.fill('#sp', '50 123 4567');
    await page.fill('#s1', 'Test Street 1'); await page.fill('#sci', 'Dubai');
    if (await page.locator('#srg').count() && await page.locator('#srg').isVisible()) { try { await page.selectOption('#srg', { index: 1 }); } catch (e) { await page.fill('#srg', 'Dubai').catch(() => {}); } }
    await Promise.all([page.waitForURL('**/checkout?order=*', { timeout: 15000 }), page.click('#f [type=submit]')]);
    await page.waitForSelector('.cd', { timeout: 15000 });
    await sleep(500); const sp = await shot(page, `${dev}-order-done`, true);
    const files = await page.$$eval('.cd .cd-files a', (a) => a.map((x) => x.getAttribute('href')));
    rec(A, 'pay through the stand-in: order page shows the paid order', true, sp);
    let dl = 0; if (files[0]) dl = (await page.request.get(B + files[0])).status();
    rec(A, 'order page: digital file downloads after payment', files.length === 1 && dl === 200, `files=${files.length} status=${dl}`);
    const txt = await page.textContent('.cd');
    rec(A, 'order page: printed line shown with its shipping note and tracking link', /Printed/.test(txt) && /Your prints/.test(txt) && (await page.locator('.cd a[href*="track"]').count()) === 1);
    rec(A, 'bag empty after paying', (await page.textContent('[data-bagn]')).trim() === '0');
  });
  await step('digital-only checkout asks no address', async () => {
    await page.goto(B + '/shop/paintings#hero', { waitUntil: 'load' }); await page.waitForSelector('dialog.peek[open] .bb-add');
    await page.locator('dialog.peek[open] .bb-add').click(); await page.goto(B + '/checkout', { waitUntil: 'load' }); await page.waitForSelector('#f');
    rec(A, 'digital-only bag: checkout asks no address', (await page.locator('#sc').count()) === 0 && (await page.locator('#shipFee').count()) === 0);
    await page.locator('[data-rm]').first().click().catch(() => {});
  });
  await step('cancelled payment message', async () => {
    await page.goto(B + '/checkout?cancelled=MG-TEST', { waitUntil: 'load' }); await sleep(400);
    rec(A, 'checkout after a cancelled payment says so and keeps the bag', /cancelled/i.test(await page.textContent('#co')));
  });
  const log = page._qa.log; await ctx.close(); return log;
}

// ---------- server rules, accounts, admin ----------
async function serverRules() {
  const AE = { country: 'AE', name: 'QA Buyer', phone: '+971 50 123 4567', line1: 'Street 1', city: 'Dubai' };
  const stock = async () => [(await prod('postcard', 'hero')).extra.stock, (await prod('stamp', 'gaza')).extra.stock];
  const s0 = await stock();
  let r = await api('POST', '/api/orders', { email: 'cx@example.com', items: [{ kind: 'postcard', k: 'hero', fmt: 'print', q: 1, stamp: 'gaza', p: 0.01 }, { kind: 'painting', k: 'hero', p: 0 }], ship: AE }, '');
  rec('store', 'server prices every line (browser prices ignored): 8 + 12 + 10 shipping', r.s === 201 && r.j.total === 30, JSON.stringify(r.j));
  const o = r.j;
  r = await api('POST', `/api/orders/${o.id}/capture`, { access: o.access }, '');
  rec('store', 'unpaid order: no files (402)', r.s === 402 && !(r.j && r.j.order && r.j.order.files && r.j.order.files.length));
  rec('store', 'unpaid order: stock unchanged', JSON.stringify(await stock()) === JSON.stringify(s0), JSON.stringify([s0, await stock()]));
  await api('PUT', '/api/admin/orders', { id: o.id, status: 'cancelled' });
  await fetch(o.approve + '&stay=1');
  r = await api('POST', `/api/orders/${o.id}/capture`, { access: o.access }, '');
  rec('store', 'cancelled order cannot be captured, no files', r.s === 402);
  rec('store', 'cancelled order: stock unchanged', JSON.stringify(await stock()) === JSON.stringify(s0));
  r = await api('POST', '/api/orders', { email: 'cx2@example.com', items: [{ kind: 'postcard', k: 'hero', fmt: 'print', q: 1 }], ship: AE }, '');
  const o2 = r.j; await fetch(o2.approve + '&stay=1');
  r = await api('POST', `/api/orders/${o2.id}/capture`, { access: o2.access }, ''); const after1 = await stock();
  await api('POST', `/api/orders/${o2.id}/capture`, { access: o2.access }, ''); await api('POST', '/api/admin/orders/check', { id: o2.id });
  const after2 = await stock();
  rec('store', 'stock taken once on payment, not again on repeat capture / admin check', r.s === 200 && after1[0] === s0[0] - 1 && after2[0] === after1[0], JSON.stringify([s0, after1, after2]));
  r = await api('POST', '/api/orders', { email: 'cx3@example.com', items: [{ kind: 'postcard', k: 'hero', fmt: 'print', q: 9 }], ship: AE }, '');
  rec('store', 'more printed copies than in stock are refused', r.s === 409, JSON.stringify(r.j));
  r = await api('POST', '/api/orders', { email: 'cx4@example.com', items: [{ kind: 'painting', k: 'hero' }] }, '');
  rec('store', 'digital-only order needs no address', r.s === 201, JSON.stringify(r.j));
}

async function accounts(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  const page = await ctx.newPage(); watch(page, 'acct');
  const ea = `qa-a-${Date.now()}@example.com`, eb = `qa-b-${Date.now()}@example.com`;
  try {
    await page.goto(B + '/account?mode=up', { waitUntil: 'load' }); await page.waitForSelector('#f #nm');
    await page.fill('#nm', 'QA Alia'); await page.fill('#em', ea); await page.fill('#pw', 'qa-password-long-1');
    await Promise.all([page.waitForURL((u) => !/account/.test(u.pathname), { timeout: 10000 }).catch(() => {}), page.click('#f [type=submit]')]);
    let me = await page.evaluate(() => fetch('/api/me').then((r) => r.json()));
    rec('accounts', 'customer A signs up (UI)', me.user && me.user.email === ea, JSON.stringify(me).slice(0, 200));
    // A buys the painting file through PayPal stand-in (API, A's session)
    const jarA = (await ctx.cookies()).filter((c) => c.name === '__Host-mg').map((c) => `${c.name}=${c.value}`)[0] || (await ctx.cookies()).filter((c) => /mg/.test(c.name)).map((c) => `${c.name}=${c.value}`).join('; ');
    let r = await api('POST', '/api/orders', { email: ea, items: [{ kind: 'painting', k: 'hero' }] }, jarA); const oa = r.j;
    await fetch(oa.approve + '&stay=1'); r = await api('POST', `/api/orders/${oa.id}/capture`, { access: oa.access }, jarA);
    const fileUrl = r.j && r.j.order && r.j.order.files[0] && r.j.order.files[0].url;
    rec('accounts', "A's paid order has its file", !!fileUrl, `jar=${jarA ? jarA.length : 'none'}`);
    await page.goto(B + '/profile#orders', { waitUntil: 'load' }); await page.reload({ waitUntil: 'load' }); await sleep(1200); // signing up already landed on /profile: a hash change alone would not reload it
    await shot(page, 'acct-profile-A', true);
    const mine = await page.evaluate(() => fetch('/api/me/orders').then((r) => r.json()));
    rec('accounts', "A's profile lists the order", (await page.textContent('#main')).includes(oa.id), `jar=${jarA ? jarA.slice(0, 12) : 'none'} order=${oa.id} api=${JSON.stringify(mine).slice(0, 160)}`);
    // B
    const bs = await api('POST', '/api/signup', { name: 'QA Basel', email: eb, password: 'qa-password-long-2' }, ''); const jarB = bs.jar;
    r = await api('GET', '/api/me/orders', null, jarB);
    rec('accounts', "B cannot see A's orders", r.s === 200 && !r.j.orders.some((x) => x.id === oa.id));
    const fid = fileUrl && (fileUrl.match(/\/api\/dl\/([a-f0-9]+)/) || [])[1];
    rec('accounts', "B cannot download A's file without its secret", (await fetch(B + `/api/dl/${fid}?o=${oa.id}`, { headers: { cookie: jarB } })).status === 404);
    let refused = 0; const ADM = ['/api/admin/orders', '/api/admin/products', '/api/admin/insights', '/api/admin/story', '/api/admin/customers'];
    for (const p of ADM) if ((await api('GET', p, null, jarB)).s === 404) refused++;
    rec('accounts', 'a customer gets 404 on admin APIs', refused === ADM.length, `${refused}/${ADM.length}`);
    // sign out, password reset with the local dev token, sign in again
    await page.evaluate(() => fetch('/api/logout', { method: 'POST' }));
    me = await page.evaluate(() => fetch('/api/me').then((r) => r.json()));
    rec('accounts', 'sign out', me.user === null);
    const fg = await api('POST', '/api/forgot', { email: ea }, '');
    rec('accounts', 'forgot password gives a local dev token', !!(fg.j && fg.j.dev_token));
    await page.goto(B + '/account?reset=' + fg.j.dev_token, { waitUntil: 'load' }); await page.waitForSelector('#f #pw');
    await page.fill('#pw', 'qa-new-password-2'); await page.click('#f [type=submit]'); await sleep(1200);
    await page.goto(B + '/account', { waitUntil: 'load' }); await page.waitForSelector('#f #em').catch(() => {});
    if (await page.locator('#f #em').count()) { await page.fill('#em', ea); await page.fill('#pw', 'qa-new-password-2'); await page.click('#f [type=submit]'); await sleep(1500); }
    me = await page.evaluate(() => fetch('/api/me').then((r) => r.json()));
    rec('accounts', 'reset the password (UI) and sign in with the new one', me.user && me.user.email === ea);
    rec('accounts', 'old password refused', (await api('POST', '/api/login', { email: ea, password: 'qa-password-long-1' }, '')).s === 401);
  } catch (e) { rec('accounts', 'accounts flow', false, 'threw: ' + e.message.split('\n')[0]); }
  await ctx.close();
}

async function admin(browser) {
  for (const dev of ['desk', 'mob']) {
    const ctx = await browser.newContext(dev === 'desk' ? { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' } : { ...devices['iPhone 13'], deviceScaleFactor: 1, reducedMotion: 'reduce' });
    const [n, ...v] = adm.split('='); await ctx.addCookies([{ name: n, value: v.join('='), domain: 'localhost', path: '/', secure: true, httpOnly: true, sameSite: 'Lax' }]);
    const page = await ctx.newPage(); watch(page, 'admin-' + dev);
    try {
      for (const tab of ['overview', 'orders', 'products', 'story', 'settings']) {
        await page.goto(B + '/admin/#' + tab, { waitUntil: 'load' }); await sleep(1800);
        await shot(page, `admin-${dev}-${tab}`, true);
        const lg = page._qa.log; pages[`admin-${dev} #${tab}`] = { console: lg.console.splice(0), failed: lg.failed.splice(0), overflow: await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth)), shot: `docs/shop-v2/qa/admin-${dev}-${tab}.jpg` };
      }
      rec('admin', `admin tabs open without errors (${dev})`, Object.entries(pages).filter(([k]) => k.startsWith('admin-' + dev)).every(([, p]) => !p.console.length));
    } catch (e) { rec('admin', 'admin tabs ' + dev, false, e.message); }
    if (dev === 'desk') {
      try {
        // product title and price
        const p = await prod('painting', 'hill');
        let r = await save(p, {}, { title_en: 'Hill & Boat QA', price: 14 });
        rec('admin', 'edit a painting title and price (API)', r.s === 200, JSON.stringify(r.j));
        await page.goto(B + '/shop/paintings', { waitUntil: 'load' }); await sleep(800);
        const c = page.locator('.mxc[data-kind=painting][data-id=hill]');
        const t = await c.textContent();
        rec('admin', 'the shop page shows the new title and price', /Hill & Boat QA/.test(t) && /14/.test(t), t.replace(/\s+/g, ' ').slice(0, 120));
        await save(p, {}, { title_en: p.title_en, price: p.price });
        // story draft → preview → publish
        const s = (await api('GET', '/api/admin/story')).j, steps = structuredClone(s.draft.steps);
        steps[0].title.en = steps[0].title.en + ' QA-DRAFT';
        r = await api('PUT', '/api/admin/story', { steps }); rec('admin', 'story draft saved', r.s === 200);
        const anon = await browser.newContext({ viewport: { width: 1440, height: 900 } }), ap = await anon.newPage();
        await ap.goto(B + '/farahs-story', { waitUntil: 'load' }); await sleep(600);
        rec('admin', 'public story unchanged before publishing', !(await ap.textContent('body')).includes('QA-DRAFT'));
        await ap.goto(B + '/farahs-story?preview=1', { waitUntil: 'load' }); await sleep(600);
        rec('admin', 'preview=1 shows nothing to a visitor', !(await ap.textContent('body')).includes('QA-DRAFT'));
        await page.goto(B + '/farahs-story?preview=1', { waitUntil: 'load' }); await sleep(900);
        await shot(page, 'admin-story-preview');
        rec('admin', "the admin's preview shows the draft", (await page.textContent('body')).includes('QA-DRAFT'));
        r = await api('POST', '/api/admin/story/publish'); rec('admin', 'story published', r.s === 200);
        await ap.goto(B + '/farahs-story', { waitUntil: 'load' }); await sleep(600);
        rec('admin', 'public story shows it after publishing', (await ap.textContent('body')).includes('QA-DRAFT'));
        const mc = await browser.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1, reducedMotion: 'reduce' }), mp = await mc.newPage();
        await mp.goto(B + '/farahs-story', { waitUntil: 'load' }); await sleep(800); await shot(mp, 'mob-story-published', true); await mc.close();
        await api('DELETE', '/api/admin/story/live'); await api('DELETE', '/api/admin/story/draft');
        await anon.close();
        // insights / analytics
        r = await api('GET', '/api/admin/insights?days=1&test=1');
        rec('analytics', 'insights answer with funnel, entry and exit pages', r.s === 200 && r.j && (r.j.funnel || r.j.steps) && r.j.entry && r.j.exit, Object.keys(r.j || {}).join(','));
        r = await api('GET', '/api/admin/overview');
        rec('admin', 'overview counts parcels to ship', r.s === 200 && r.j.toShip >= 1, 'toShip=' + (r.j && r.j.toShip));
      } catch (e) { rec('admin', 'admin edit flows', false, 'threw: ' + e.message.split('\n')[0]); }
    }
    await ctx.close();
  }
}

(async () => {
  const browser = await chromium.launch();
  const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null, run = (x) => !ONLY || ONLY.includes(x);
  await adminSetup();
  if (run('visitor')) for (const dev of ['desk', 'mob']) {
    // each device starts with the TEST stock
    if (dev === 'mob') { await save(await prod('postcard', 'hero'), { stock: 5 }); await save(await prod('stamp', 'gaza'), { stock: 4 }); }
    await visitor(browser, dev);
  }
  await save(await prod('postcard', 'hero'), { stock: 5 }); await save(await prod('stamp', 'gaza'), { stock: 4 });
  if (run('rules')) await serverRules();
  if (run('accounts')) await accounts(browser);
  if (run('admin')) await admin(browser);
  await browser.close();
  // page hygiene as checks
  for (const [k, p] of Object.entries(pages)) {
    if (k.startsWith('admin')) continue;
    rec('pages', `${k}: no console errors`, !p.console.length, p.console.join(' | ').slice(0, 300));
    rec('pages', `${k}: no failed requests`, !p.failed.length, p.failed.join(' | ').slice(0, 300));
    rec('pages', `${k}: no broken images`, !(p.broken || []).length, (p.broken || []).join(' '));
    rec('pages', `${k}: no sideways scroll`, !p.overflow, `${p.overflow}px ${(p.wide || []).join(' ')}`);
  }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify({ when: new Date().toISOString(), site: B, results, pages }, null, 1));
  const bad = results.filter((r) => !r.pass);
  console.log(`\n${results.length - bad.length} passed, ${bad.length} failed`);
  process.exit(bad.length ? 1 : 0);
})();
