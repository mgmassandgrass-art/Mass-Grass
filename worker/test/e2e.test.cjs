// Browser test of the whole site against the local Worker (sh test/local.sh). Run: node test/e2e.test.cjs
// Every page in English and Arabic, desktop and phone: no script errors (the strict CSP would show here), no missing files,
// no sideways scroll. Then the shop's flows: bag, sticker pack, checkout, account, language, phone menu.
const { chromium } = require('playwright');
const B = process.env.SITE || 'http://localhost:8787';
const PAGES = ['', 'shop', 'paintings', 'postcards', 'stickers', 'calendar', 'designs', 'book', 'commission', 'story', 'account', 'checkout', 'help', 'terms', 'nothing-here'];
let bad = 0; const ok = (n, c, extra) => { if (!c) { bad++; console.log('FAIL', n, extra || ''); } else if (process.env.VERBOSE) console.log('ok  ', n); };
(async () => {
  const b = await chromium.launch();
  async function ctx(w, h, ar) {
    const c = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
    await c.addInitScript((a) => { try { if (!sessionStorage.mgT) { localStorage.mgLang = a ? 'ar' : 'en'; sessionStorage.mgT = 1; } } catch (e) {} }, ar);
    const p = await c.newPage(), errs = [];
    p.on('pageerror', (x) => errs.push(x.message)); p.on('console', (m) => { if (m.type() === 'error' && !/status of 40[14]/.test(m.text())) errs.push(m.text()); });
    p.on('response', (r) => { if (r.status() >= 400 && !/\/api\/|nothing-here/.test(r.url())) errs.push(r.status() + ' ' + r.url()); });
    return { c, p, errs };
  }
  // 1 · every page
  // (two of the four sweeps at a time)
  const sweep = async ([w, h, ar]) => {
    const { c, p, errs } = await ctx(w, h, ar);
    for (const pg of PAGES) {
      errs.length = 0; await p.goto(`${B}/${pg}`, { waitUntil: 'load' }); await p.waitForTimeout(350);
      await p.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += 900) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 30)); } });
      await p.waitForTimeout(250);
      const tag = `${pg || 'home'} ${w} ${ar ? 'ar' : 'en'}`;
      ok('no errors: ' + tag, !errs.length, errs.slice(0, 3).join(' | '));
      ok('no sideways scroll: ' + tag, (await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0);
      ok('language applied: ' + tag, (await p.evaluate(() => document.documentElement.lang)) === (ar ? 'ar' : 'en'));
      ok('one h1: ' + tag, (await p.locator('h1').count()) === 1);
      const broken = await p.evaluate(() => [...document.images].filter((i) => i.complete && !i.naturalWidth && i.getAttribute('src')).map((i) => i.getAttribute('src')));
      ok('no broken images: ' + tag, !broken.length, broken.slice(0, 3).join(', '));
    }
    await c.close();
  };
  await Promise.all([sweep([1440, 900, false]), sweep([390, 844, true])]); await Promise.all([sweep([1440, 900, true]), sweep([390, 844, false])]);
  // 2 · the bag, a sticker pack and checkout
  { const { c, p, errs } = await ctx(1440, 900, false);
    await p.goto(B + '/shop', { waitUntil: 'load' }); await p.click('#shgrid .add >> nth=0'); await p.waitForTimeout(200);
    ok('bag counts one', (await p.textContent('[data-bagn]')) === '1');
    ok('button says in your bag', (await p.getAttribute('#shgrid .add >> nth=0', 'aria-pressed')) === 'true' && /In your bag/.test(await p.getAttribute('#shgrid .add >> nth=0', 'aria-label')));
    // a shared link (paintings#id) opens the piece's own page
    await p.goto(B + '/shop/paintings#dovegirl', { waitUntil: 'load' }); await p.waitForSelector('#pcbox .bb-add'); await p.click('#pcbox .bb-add'); await p.waitForTimeout(200);
    ok('painting added from its page', (await p.textContent('[data-bagn]')) === '2');
    const sids = await p.evaluate(() => MG.products('sticker').filter((x) => !MG.isFree('sticker', x.id)).slice(0, 6).map((x) => x.id));
    for (const id of sids) { await p.goto(B + '/shop/piece?k=sticker&id=' + encodeURIComponent(id), { waitUntil: 'load' }); await p.waitForSelector('#pcbox .bb-add'); await p.click('#pcbox .bb-add'); await p.waitForTimeout(150); }
    ok('six stickers go in as one pack', (await p.textContent('[data-bagn]')) === '3', await p.textContent('[data-bagn]'));
    await p.goto(B + '/calendars/things-kept-in-bottles-2027', { waitUntil: 'load' }); await p.click('[data-add=calendar][data-cal="calendar-2027"] >> nth=0'); await p.waitForTimeout(200);
    await p.click('#bagb'); await p.waitForSelector('dialog.bagd[open]');
    ok('bag sheet totals 12+12+3+10', /€37/.test(await p.textContent('.bagd .tt')));
    await p.click('.bagd a.ink'); await p.waitForURL('**/checkout**'); await p.waitForSelector('#f');
    await p.fill('#em', 'buyer@example.com'); if (await p.locator('#nm').count()) await p.fill('#nm', 'Test Buyer');
    await p.click('#f [type=submit]'); await p.waitForTimeout(1200);
    ok('checkout says payments open soon (no keys here)', /Payments open/.test(await p.textContent('#co')));
    ok('flow had no errors', !errs.length, errs.join(' | '));
    await c.close(); }
  // 3 · account: sign up, profile, sign out; language stays; phone menu fills the screen
  { const { c, p, errs } = await ctx(390, 844, false);
    await p.goto(B + '/account?mode=up', { waitUntil: 'load' }); await p.waitForSelector('#f');
    const em = `e2e${Date.now()}@example.com`; await p.fill('#nm', 'Lina'); await p.fill('#em', em); await p.fill('#pw', 'correct horse battery'); await p.click('#f [type=submit]');
    await p.waitForURL('**/profile**'); await p.waitForSelector('[data-tab=details]'); ok('profile opens on the orders tab', (await p.getAttribute('[data-tab=orders]', 'aria-selected')) === 'true'); await p.click('[data-tab=details]'); await p.waitForSelector('#nm'); ok('profile shows the name', (await p.inputValue('#nm')) === 'Lina');
    await p.click('#lang'); await p.waitForTimeout(200); ok('language toggles to Arabic', (await p.evaluate(() => document.documentElement.dir)) === 'rtl');
    await p.goto(B + '/', { waitUntil: 'load' }); ok('language is remembered', (await p.evaluate(() => document.documentElement.lang)) === 'ar');
    ok('the phone row holds every section', (await p.locator('.chips a').count()) >= 6);
    ok('the account link is the profile', /profile/.test(await p.getAttribute('header .acct', 'href')));
    ok('account flow had no errors', !errs.length, errs.join(' | '));
    await c.close(); }
  // 3b · the book turns, sells, and the request form reaches the server
  { const { c, p, errs } = await ctx(1440, 900, false);
    await p.goto(B + '/shop/more-designs/zero-waste-and-our-palestinian-ancestors', { waitUntil: 'load' }); await p.waitForSelector('#wall .wl-f');
    ok('the book page shows its pages', (await p.locator('#wall .wl-f').count()) >= 4);
    await p.goto(B + '/shop/more-designs', { waitUntil: 'load' }); await p.waitForSelector('.bk-leaf');
    ok('the book shows two pages side by side', await p.evaluate(() => document.querySelector('.bk-book').classList.contains('two')));
    ok('it opens on the cover', /^01 \//.test(await p.textContent('.bk-n')));
    await p.click('.bk [data-go="1"]'); await p.waitForTimeout(150); ok('the next button turns a leaf', /^02–03/.test(await p.textContent('.bk-n')), await p.textContent('.bk-n'));
    await p.focus('.bk'); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(150); ok('the arrow key turns a leaf', /^04–05/.test(await p.textContent('.bk-n')));
    await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(150); ok('and back', /^02–03/.test(await p.textContent('.bk-n')));
    await p.keyboard.press('End'); await p.waitForTimeout(150); ok('the last page says the rest is in the book', /rest is in the book/.test(await p.textContent('.bk-n')));
    const box = await p.locator('.bk-stage').boundingBox(); await p.keyboard.press('Home'); await p.waitForTimeout(150);
    await p.mouse.move(box.x + box.width * 0.62, box.y + box.height / 2); await p.mouse.down(); await p.mouse.move(box.x + box.width * 0.3, box.y + box.height / 2, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(150);
    ok('a drag turns a leaf', /^02–03/.test(await p.textContent('.bk-n')), await p.textContent('.bk-n'));
    await p.click('.bk-txt [data-buy-book]'); await p.waitForTimeout(200); ok('buy puts the book in the bag', (await p.textContent('[data-bagn]')) === '1');
    await p.goto(B + '/shop/more-designs', { waitUntil: 'load' }); await p.waitForSelector('.bk-leaf');
    ok('the designs page holds the book and its credit', /Najla Abdellatif/.test(await p.textContent('.bk-txt')));
    await p.goto(B + '/request-a-design', { waitUntil: 'load' });
    await p.click('#cmf label:has(input[value=design])'); await p.fill('#cm-body', 'A small logo for our bakery, in watercolour.'); await p.fill('#cm-name', 'E2E'); await p.fill('#cm-email', 'e2e-req@example.com');
    await p.click('#cmf [type=submit]'); await p.waitForTimeout(800); ok('the request is sent and thanked', /Thank you/.test(await p.textContent('#cmf')));
    ok('book and request had no errors', !errs.length, errs.join(' | '));
    await c.close(); }
  { const { c, p, errs } = await ctx(390, 844, true);
    await p.goto(B + '/shop/more-designs', { waitUntil: 'load' }); await p.waitForSelector('.bk-leaf');
    ok('on a phone the book shows one page', !(await p.evaluate(() => document.querySelector('.bk-book').classList.contains('two'))));
    await p.click('.bk [data-go="1"]'); await p.waitForTimeout(150); ok('and turns one page', /^02 \//.test(await p.textContent('.bk-n')));
    ok('phone book had no errors', !errs.length, errs.join(' | ')); await c.close(); }
  // 4 · the admin page is closed to a visitor's browser too
  { const { c, p } = await ctx(1440, 900, false); await p.goto(B + '/admin/', { waitUntil: 'load' }); ok('admin redirects to sign-in', /account/.test(p.url())); await c.close(); }
  await b.close(); console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
})();
