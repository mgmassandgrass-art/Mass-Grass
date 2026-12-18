// Time-lapse and scroll screenshots of a page, desktop (1440x900) and phone (390x844), to compare motion side by side.
// node shots.cjs <url> <prefix> [--hover ".selector"] [--dir out/]
// Writes <prefix>-d-t150.png ... t2500 (the entrance), <prefix>-d-hover.png, <prefix>-d-s0..s7 (one screen per wheel step,
// 900ms apart so reveals have run) and the same for -m- (phone, no hover). Put the reference and ours in one folder and
// read the matching pairs.
const { chromium } = require('playwright');
const path = require('path');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
(async () => {
  const url = process.argv[2], pre = process.argv[3] || 'p', hover = arg('--hover', ''), dir = arg('--dir', '.');
  const f = n => path.join(dir, `${pre}-${n}.png`);
  const b = await chromium.launch();
  for (const [name, vp, mob] of [['d', { width: 1440, height: 900 }, false], ['m', { width: 390, height: 844 }, true]]) {
    const p = await b.newPage({ viewport: vp, isMobile: mob, hasTouch: mob, ignoreHTTPSErrors: true });
    const errs = [];
    p.on('pageerror', e => errs.push(String(e)));
    p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(url, { waitUntil: 'domcontentloaded' });
    let t0 = 0;
    for (const t of [150, 450, 900, 2500]) { await p.waitForTimeout(t - t0); t0 = t; await p.screenshot({ path: f(`${name}-t${t}`) }); }
    if (!mob && hover) {
      const el = await p.$(hover);
      if (el) { const bb = await el.boundingBox(); await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await p.waitForTimeout(500); await p.screenshot({ path: f(`${name}-hover`) }); await p.mouse.move(2, 2); }
    }
    const H = await p.evaluate(() => document.documentElement.scrollHeight);
    for (let y = vp.height, i = 0; y < H && i < 8; y += vp.height, i++) {
      if (mob) await p.evaluate(h => scrollBy(0, h), vp.height); else await p.mouse.wheel(0, vp.height);
      await p.waitForTimeout(900);
      await p.screenshot({ path: f(`${name}-s${i}`) });
    }
    if (errs.length) console.log(name, 'errors:', errs.join(' | '));
    await p.close();
  }
  await b.close();
})();
