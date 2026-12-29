// Button by button: on every page (or the paths given) each visible button, summary, tab and in-page link is pressed once, on
// desktop and phone. Reported: script errors, failed requests, presses that change nothing at all, buttons without a name,
// targets under 24px, pictures that did not load, and pages wider than the screen.
//   node tools/qa/buttons.cjs http://localhost:8787 [desk|mob] [ar|en] /path /path ...
const { chromium, devices } = require('playwright');
const [B, dev = 'desk', lang = 'en', ...paths] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch(); let bad = 0;
  await Promise.all(paths.map(async (u) => {
    const c = await b.newContext({ ...(dev === 'mob' ? devices['iPhone 13'] : { viewport: { width: 1440, height: 900 } }), reducedMotion: 'reduce', defaultBrowserType: undefined });
    await c.addInitScript((l) => { try { localStorage.mgLang = l; } catch (e) {} }, lang);
    const p = await c.newPage(), out = [], errs = [];
    p.on('pageerror', (e) => errs.push('script: ' + e.message)); p.on('dialog', (d) => d.dismiss());
    p.on('response', (r) => { if (r.status() >= 500 || (r.status() >= 400 && !/\/api\/me|favicon/.test(r.url()))) errs.push(r.status() + ' ' + r.url().replace(B, '')); });
    const open = async () => { await p.goto(B + u, { waitUntil: 'load' }); await p.waitForTimeout(700); };
    await open();
    const mark = () => p.evaluate(() => {
      const L = [...document.querySelectorAll('button,summary,[role=tab],[role=button],a[href^="#"],input[type=range],select')].filter((e) => !e.closest('dialog:not([open])') && !e.disabled && e.offsetWidth && e.offsetHeight);
      const seen = {}, r = [];
      L.forEach((e, i) => { e.dataset.qab = i;
        const name = (e.getAttribute('aria-label') || e.labels && e.labels[0] && e.labels[0].textContent || e.textContent || e.title || '').trim().replace(/\s+/g, ' ').slice(0, 40), q = e.getBoundingClientRect();
        const k = e.tagName + '.' + (e.className.baseVal || e.className || '').toString().split(' ').slice(0, 2).join('.') + '#' + ((e.closest('section,header,footer,dialog') || {}).id || ''); seen[k] = (seen[k] || 0) + 1;
        r.push({ i, k, n: seen[k], name, tag: e.tagName, type: e.type, on: /(^| )(is-)?on( |$)/.test(e.className) || e.getAttribute('aria-pressed') === 'true' || e.getAttribute('aria-selected') === 'true', small: q.width < 24 || q.height < 24, cls: e.className.toString().slice(0, 40) }); });
      return r; });
    let list = await mark();
    list.filter((x) => !x.name).forEach((x) => out.push(`no name: ${x.k}`));
    list.filter((x) => x.small && x.n === 1).forEach((x) => out.push(`small target: ${x.k} "${x.name}"`));
    const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (over > 1) out.push(`wider than the screen by ${over}px`);
    // three of each family are enough: the grid's buttons share one handler
    const todo = list.filter((x) => x.n <= 3 && x.tag !== 'SELECT' && x.type !== 'range' && x.type !== 'file'); let n = 0;
    const state = () => p.evaluate(() => location.href + '|' + scrollY + '|' + document.querySelectorAll('dialog[open]').length + '|' + [...document.body.innerText].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) | 0, 7) + '|' + document.documentElement.className + '|' + [...document.querySelectorAll('[aria-pressed],[aria-selected],[aria-expanded],[aria-current],details')].map((e) => (e.getAttribute('aria-pressed') || '') + (e.getAttribute('aria-selected') || '') + (e.getAttribute('aria-expanded') || '') + (e.open || '')).join('') + '|' + [...document.querySelectorAll('main [class]')].reduce((h, e) => (h * 31 + String(e.className.baseVal || e.className).length + (e.getAttribute('style') || '').length + (e.currentSrc || '').length) | 0, 7) + '|' + (document.activeElement && document.activeElement.id));
    for (const x of todo) {
      const e0 = errs.length, h = await p.$(`[data-qab="${x.i}"]`); if (!h || !(await h.isVisible().catch(() => false))) continue;
      const s0 = await state(); n++;
      try { await h.scrollIntoViewIfNeeded({ timeout: 800 }); const s1 = await state(); await h.click({ timeout: 1200 }); await p.waitForTimeout(140); let s2 = await state(); if (s1 === s2) { await p.waitForTimeout(700); s2 = await state(); } if (s1 === s2 && !x.on) out.push(`nothing happened: ${x.k} "${x.name}"`); }
      catch (e) { const m = e.message; out.push(/intercepts/.test(m) ? `covered: ${x.k} "${x.name}" by ${(m.match(/<[^>]{0,90}>[^\n]{0,30} (?:from|intercepts)/) || [''])[0].slice(0, 110)}` : `could not press: ${x.k} "${x.name}" ${m.split('\n')[0].slice(0, 60)}`); }
      if (errs.length > e0) out.push(`ERROR after "${x.name}" (${x.k}): ${errs.slice(e0).join(' ; ').slice(0, 200)}`);
      if (!p.url().split('#')[0].startsWith(B + u.split('#')[0]) ) { await open(); await mark(); continue; }
      // whatever opened must close with Escape
      if (await p.evaluate(() => !!document.querySelector('dialog[open],.lb.on'))) { await p.keyboard.press('Escape'); await p.waitForTimeout(450);
        if (await p.evaluate(() => !!document.querySelector('dialog[open],.lb.on'))) { out.push(`Escape does not close what "${x.name}" (${x.k}) opened`); await open(); await mark(); continue; } }
      if (!(await p.$(`[data-qab="${x.i + 1}"]`))) await mark();
    }
    const imgs = await p.evaluate(() => [...document.images].filter((i) => i.complete && !i.naturalWidth && i.getAttribute('src') && i.offsetWidth).map((i) => i.getAttribute('src')));
    if (imgs.length) out.push('broken pictures: ' + imgs.slice(0, 5));
    if (errs.length) bad++;
    console.log(`${u} [${dev} ${lang}] ${n} pressed${out.length ? '\n   ' + [...new Set(out)].join('\n   ') : ', clean'}`);
    await c.close();
  }));
  await b.close(); process.exit(bad ? 1 : 0);
})();
