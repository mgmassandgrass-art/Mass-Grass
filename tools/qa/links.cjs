// Every internal href / src / srcset / poster in the built pages (web/*.html, web/admin/index.html) must answer 200
// (or a redirect to a page that does) from the local Worker.   node tools/qa/links.cjs [http://localhost:8787]
// Script-built links (grids, the bag) are covered by tools/qa/flows.cjs, which records failed requests on every page.
const fs = require('fs'), path = require('path');
const B = process.argv[2] || 'http://localhost:8787', WEB = path.join(__dirname, '../../web');
const files = fs.readdirSync(WEB).filter((f) => f.endsWith('.html')).map((f) => path.join(WEB, f)).concat([path.join(WEB, 'admin/index.html')]);
const urls = new Map();
for (const f of files) {
  const html = fs.readFileSync(f, 'utf8'), base = '/' + path.relative(WEB, f).replace(/\\/g, '/');
  const add = (u) => { u = u.trim(); if (!u || /^(#|mailto:|tel:|javascript:|data:|https?:|\/\/|\$\{)/.test(u) || u.includes('${')) return;
    const abs = new URL(u, 'http://x' + base); abs.hash = ''; const k = abs.pathname + abs.search; if (!urls.has(k)) urls.set(k, new Set()); urls.get(k).add(path.basename(f)); };
  for (const m of html.matchAll(/\s(?:href|src|poster|content)="([^"]+)"/g)) if (!/^\s*[\w-]+=/.test(m[1]) && /[/.]/.test(m[1]) && !/\s/.test(m[1].trim())) add(m[1]);
  for (const m of html.matchAll(/\ssrcset="([^"]+)"/g)) m[1].split(',').forEach((s) => add(s.trim().split(/\s+/)[0]));
}
(async () => {
  const bad = []; let n = 0;
  for (const [u, from] of urls) {
    if (u.startsWith('/admin')) continue; // the admin's files answer 404 to anyone not signed in as admin, by design
    n++; const r = await fetch(B + u, { redirect: 'follow' }).catch((e) => ({ status: 'ERR ' + e.message }));
    if (r.status !== 200) bad.push(`${r.status} ${u}  (in ${[...from].join(', ')})`);
  }
  console.log(`${n} internal links checked in ${files.length} pages, ${bad.length} broken`); bad.forEach((x) => console.log('  ' + x));
  process.exit(bad.length ? 1 : 0);
})();
