// Every visible button of the admin, tab by tab, on a throwaway LOCAL database (it saves, hides and deletes things).
//   node tools/qa/admin_buttons.cjs http://localhost:8787 desk|mob [tab ...]
// Reported: script errors, answers of 400 and above, presses that change nothing, buttons without a name, sideways scroll.
const { chromium, devices } = require('playwright');
const [B, dev = 'desk', ...tabs] = process.argv.slice(2); if (!/localhost|127\.0\.0\.1/.test(B || '')) { console.error('local only'); process.exit(2); }
const PW = process.env.LOCAL_ADMIN_PW || 'local-admin-only-1';
(async () => {
  const r = await fetch(B + '/api/login', { method: 'POST', headers: { origin: B, 'content-type': 'application/json' }, body: JSON.stringify({ email: 'info@massandgrass.com', password: PW }) });
  const ck = r.headers.getSetCookie().map((c) => c.split(';')[0].split(/=(.*)/s)).map(([name, value]) => ({ name, value, domain: 'localhost', path: '/', secure: true, httpOnly: true, sameSite: 'Lax' }));
  if (r.status !== 200) { console.error('no sign-in', r.status, await r.text()); process.exit(2); }
  const b = await chromium.launch(); let bad = 0;
  await Promise.all((tabs.length ? tabs : ['overview', 'orders', 'products', 'customers', 'subscribers', 'messages', 'requests', 'pages', 'story', 'images', 'settings', 'security']).map(async (tab) => {
    const c = await b.newContext(dev === 'mob' ? { ...devices['iPhone 13'], defaultBrowserType: undefined } : { viewport: { width: 1440, height: 900 } });
    await c.addCookies(ck);
    const p = await c.newPage(), errs = [], out = []; p.on('dialog', (d) => (d.type() === 'prompt' ? d.accept('QA') : d.dismiss()));
    p.on('pageerror', (e) => errs.push('script: ' + e.message)); p.on('response', (x) => { if (x.status() >= 400) errs.push(x.status() + ' ' + x.request().method() + ' ' + x.url().replace(B, '')); });
    const url = `${B}/admin/#${tab}`, open = async () => { await p.goto('about:blank'); await p.goto(url, { waitUntil: 'load' }); await p.waitForTimeout(1500); };
    await open(); if (!/\/admin\//.test(p.url())) { console.log(`#${tab}: not signed in`); bad++; return c.close(); } const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (over > 1) out.push('wider than the screen by ' + over);
    const done = new Set(); let n = 0; const t0 = Date.now();
    const next = () => p.evaluate((done) => { const root = [...document.querySelectorAll('dialog[open]')].pop() || document.querySelector('main') || document.body, cnt = {};
      for (const e of root.querySelectorAll('button,summary,[role=tab]')) { if (e.disabled || !e.offsetWidth || !e.offsetHeight) continue; const name = (e.getAttribute('aria-label') || e.textContent || e.title || '').trim().replace(/\s+/g, ' ').slice(0, 36), fam = e.tagName + '.' + String(e.className).split(' ')[0] + (root.tagName === 'DIALOG' ? '@dlg' : ''); const k = fam + '|' + name;
        cnt[fam] = (cnt[fam] || 0) + 1; if (done.includes(k) || done.filter((d) => d.startsWith(fam + '|')).length >= 14) continue; document.querySelectorAll('[data-qab]').forEach((x) => x.removeAttribute('data-qab')); e.dataset.qab = 1; return { k, name, fam }; } return null; }, [...done]);
    const st = () => p.evaluate(() => location.href + document.querySelectorAll('dialog[open]').length + [...document.body.innerHTML].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) | 0, 7) + scrollY);
    while (Date.now() - t0 < 70000) {
      let x = await next(); if (!x) { if (await p.evaluate(() => !!document.querySelector('dialog[open]'))) { await p.keyboard.press('Escape'); await p.waitForTimeout(250); if (await p.evaluate(() => !!document.querySelector('dialog[open]'))) await open(); continue; } break; }
      done.add(x.k); if (!x.name) out.push('no name: ' + x.fam); const e0 = errs.length, a = await st();
      try { await p.locator('[data-qab]').first().click({ timeout: 1500 }); n++; await p.waitForTimeout(260); if (a === await st()) { await p.waitForTimeout(700); if (a === await st()) out.push(`nothing happened: ${x.k}`); } }
      catch (e) { out.push(`could not press: ${x.k} ${(e.message.match(/<[^>]{0,80}>[^\n]{0,40}intercepts/) || [''])[0]}`); }
      if (errs.length > e0) out.push(`ERROR after ${x.k}: ${errs.slice(e0).join(' ; ').slice(0, 220)}`);
      if (!p.url().startsWith(url)) await open();
    }
    if (errs.length) bad++; console.log(`#${tab} [${dev}] ${n} pressed${out.length ? '\n   ' + [...new Set(out)].join('\n   ') : ', clean'}`); await c.close();
  })); await b.close(); process.exit(bad ? 1 : 0);
})();
