// LCP, CLS and bytes transferred for a few pages, desktop and phone (Playwright, Chromium, no throttling).
//   node tools/qa/perf.cjs http://localhost:8787 [label]      (Worker routes: /, /shop/paintings, /shop/postcards)
//   STATIC=1 node tools/qa/perf.cjs http://localhost:9001     (a static server of web/: index.html, paintings.html, postcards.html)
// Prints one JSON line per page and device; median of RUNS (default 3) fresh loads.
const { chromium, devices } = require('playwright');
const B = process.argv[2] || 'http://localhost:8787', label = process.argv[3] || B, RUNS = +(process.env.RUNS || 3);
const PAGES = process.env.STATIC ? [['home', '/index.html'], ['paintings', '/paintings.html'], ['postcards', '/postcards.html']] : [['home', '/'], ['paintings', '/shop/paintings'], ['postcards', '/shop/postcards']];
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
(async () => {
  const b = await chromium.launch(), out = [];
  for (const dev of ['desktop', 'mobile']) for (const [name, url] of PAGES) {
    const runs = [];
    for (let i = 0; i < RUNS; i++) {
      const ctx = await b.newContext(dev === 'desktop' ? { viewport: { width: 1440, height: 900 } } : { ...devices['iPhone 13'] });
      await ctx.addInitScript(() => { try { sessionStorage.mgIntro = 1; } catch (e) {} window.__lcp = 0; window.__cls = 0;
        new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
        new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); });
      const p = await ctx.newPage(); const cdp = await ctx.newCDPSession(p); await cdp.send('Network.enable'); let bytes = 0, reqs = 0;
      cdp.on('Network.loadingFinished', (e) => { bytes += e.encodedDataLength; reqs++; });
      await p.goto(B + url, { waitUntil: 'load' }); await p.waitForTimeout(2500);
      const m = await p.evaluate(() => ({ lcp: Math.round(window.__lcp), cls: +window.__cls.toFixed(3) }));
      runs.push({ ...m, kb: Math.round(bytes / 1024), reqs }); await ctx.close();
    }
    const r = { label, dev, page: name, lcp_ms: med(runs.map((x) => x.lcp)), cls: med(runs.map((x) => x.cls)), kb: med(runs.map((x) => x.kb)), reqs: med(runs.map((x) => x.reqs)) };
    out.push(r); console.log(JSON.stringify(r));
  }
  await b.close();
})();
