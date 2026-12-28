// Check a rebuilt page in Chromium: no JS errors, no sideways scroll, animations really run, and they stop under
// reduced motion. Optional page-specific steps come from a JSON file of actions and expectations.
// node motion-check.cjs <url> [--steps steps.json]
// steps.json: [{ "do": "click"|"hover"|"press"|"scroll"|"wait", "sel": "...", "key": "...", "ms": 600,
//                "expect": "<JS expression that must be true>", "name": "what this proves" }, ...]
// Exit code 1 when any check fails. Prints one line per check.
const { chromium } = require('playwright');
const fs = require('fs');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
(async () => {
  const url = process.argv[2], steps = arg('--steps', '') ? JSON.parse(fs.readFileSync(arg('--steps'), 'utf8')) : [];
  const b = await chromium.launch();
  let fail = 0;
  const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
  for (const [name, vp, mob] of [['desktop', { width: 1440, height: 900 }, false], ['phone', { width: 390, height: 844 }, true]]) {
    for (const reduced of [false, true]) {
      const tag = name + (reduced ? ' reduced' : '');
      const p = await b.newPage({ viewport: vp, isMobile: mob, hasTouch: mob, reducedMotion: reduced ? 'reduce' : 'no-preference', ignoreHTTPSErrors: true });
      const errs = [];
      p.on('pageerror', e => errs.push(String(e)));
      p.on('console', m => { if (m.type() === 'error' && !/favicon|net::ERR/.test(m.text())) errs.push(m.text()); });
      await p.goto(url, { waitUntil: 'load' });
      await p.waitForTimeout(400);
      const running = await p.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').map(a => a.animationName || a.transitionProperty || 'waapi'));
      if (reduced) ok(running.filter(n => n !== 'opacity').length === 0, `${tag}: no animation runs (${running.join(',') || 'none'})`);
      else ok(running.length > 0, `${tag}: entrance animations run (${[...new Set(running)].slice(0, 8).join(',')})`);
      // scroll the whole page so every reveal fires, then look for sideways scroll and hidden content
      await p.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += 500) { scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); } });
      await p.waitForTimeout(1300);
      const ov = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      ok(ov <= 1, `${tag}: no sideways scroll (${ov}px)`);
      const stuck = await p.evaluate(() => [...document.querySelectorAll('.reveal')].filter(e => e.offsetParent && getComputedStyle(e).opacity < 0.99).length);
      ok(stuck === 0, `${tag}: every .reveal is visible after scrolling (${stuck} stuck)`);
      if (!reduced && !mob) {
        await p.evaluate(() => scrollTo(0, 0));
        for (const s of steps) {
          try {
            if (s.do === 'click') await p.click(s.sel);
            else if (s.do === 'hover') await p.hover(s.sel, { force: true });
            else if (s.do === 'press') await p.keyboard.press(s.key);
            else if (s.do === 'scroll') await p.locator(s.sel).scrollIntoViewIfNeeded();
            await p.waitForTimeout(s.ms ?? 500);
            if (s.expect) ok(await p.evaluate(s.expect), `${tag}: ${s.name || s.expect}`);
          } catch (e) { ok(false, `${tag}: ${s.name || s.sel} (${String(e).split('\n')[0]})`); }
        }
      }
      ok(errs.length === 0, `${tag}: no JS errors${errs.length ? ' (' + errs.join(' | ') + ')' : ''}`);
      await p.close();
    }
  }
  await b.close();
  process.exit(fail ? 1 : 0);
})();
