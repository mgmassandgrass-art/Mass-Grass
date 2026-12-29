// node shot.cjs jobs.json : [{html, sel, w, h, out}] -> transparent PNGs (used by make.py)
const { chromium } = require('playwright');
(async () => {
  const jobs = JSON.parse(require('fs').readFileSync(process.argv[2]));
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1900, height: 1300 } });
  for (const j of jobs) {
    await p.goto('file://' + j.html); await p.evaluate(() => document.fonts.ready.then(() => Promise.all([...document.images].map(i => i.decode().catch(() => new Promise(r => setTimeout(r, 300)).then(() => i.decode()))))));
    await p.locator(j.sel).first().screenshot({ path: j.out, omitBackground: true });
  }
  await b.close();
})();
