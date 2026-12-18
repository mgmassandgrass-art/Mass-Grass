// Measure a page: its section tree with sizes, and every CSS rule / keyframes whose selector matches a pattern.
// node measure.cjs <url> [--root "#view-stickers"] [--match "stk|wall|gcell"] [--depth 3] [--width 1440] [--out file.txt]
// Read-only. Use it on the reference to learn sizes, timings and easings; never copy its code, images, text or fonts.
const { chromium } = require('playwright');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
(async () => {
  const url = process.argv[2];
  const root = arg('--root', 'body'), match = arg('--match', ''), depth = +arg('--depth', 3), width = +arg('--width', 1440);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width, height: 900 }, ignoreHTTPSErrors: true });
  const errs = [];
  p.on('pageerror', e => errs.push(String(e)));
  await p.goto(url, { waitUntil: 'load' });
  await p.waitForTimeout(1500);
  const out = await p.evaluate(([root, match, depth]) => {
    const R = [...document.querySelectorAll(root)].find(e => e.offsetHeight > 0) || document.body;
    const walk = (e, d) => {
      if (d > depth) return '';
      let s = '';
      for (const c of e.children) {
        const r = c.getBoundingClientRect();
        const leaf = c.children.length ? '' : ' ' + (c.textContent || '').trim().slice(0, 40);
        s += '  '.repeat(d) + c.tagName + '.' + String(c.className.baseVal ?? c.className).slice(0, 60) +
          ' ' + Math.round(r.width) + 'x' + Math.round(r.height) + '@' + Math.round(r.top + scrollY) + leaf + '\n';
        s += walk(c, d + 1);
      }
      return s;
    };
    let css = [];
    if (match) {
      const re = new RegExp(match);
      const go = rules => {
        for (const x of rules) {
          if (x.type === 7) { if (re.test(x.name) || re.test(x.cssText)) css.push(x.cssText.slice(0, 700)); continue; }
          if (x.cssRules && !x.selectorText) { go(x.cssRules); continue; }
          if (x.selectorText && re.test(x.selectorText)) {
            const cond = x.parentRule && x.parentRule.conditionText ? '@' + x.parentRule.conditionText + ' ' : '';
            css.push(cond + x.cssText.slice(0, 600));
          }
        }
      };
      for (const s of document.styleSheets) { try { go(s.cssRules); } catch (e) {} }
    }
    return 'PAGE HEIGHT ' + document.documentElement.scrollHeight + '\n\n' + walk(R, 0) + (css.length ? '\nCSS\n' + css.join('\n') : '');
  }, [root, match, depth]);
  const txt = out + (errs.length ? '\n\nPAGE ERRORS\n' + errs.join('\n') : '');
  const file = arg('--out', '');
  if (file) require('fs').writeFileSync(file, txt); else console.log(txt);
  await b.close();
})();
