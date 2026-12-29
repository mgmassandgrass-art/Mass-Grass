// The three bookmarks (6 x 20 cm, two sides, 3 mm bleed) from Farah's own file: her fronts from the clean masters, her words with the
// spelling put right.   node tools/sale/bookmarks.cjs MASTERS_DIR OUT_DIR   -> OUT_DIR/<id>.pdf and <id>-front.png, <id>-back.png
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const [ms, out] = process.argv.slice(2), R = path.resolve(__dirname, '../..');
const font = fs.readFileSync(R + '/web/fonts/patrick-hand-latin-400-normal.woff2').toString('base64');
const logo = fs.readFileSync(R + '/assets/brand/logo.svg', 'utf8').replace(/<\?xml.*?\?>/, '');
const qr = execFileSync('python3', ['-I', '-c', "import segno,sys;segno.make('https://www.massandgrass.com/farahs-story',error='m').save(sys.stdout.buffer,kind='svg',xmldecl=False,border=0,dark='#2a2c30',omitsize=True)"]).toString();
const B = [
  { id: 'bm-tent', img: 'hero', pos: '43% 50%', c: '#25697a', t: [['What does a displaced soul carry in their bag?', 1], ['What remains?'], ['Yesterday, I returned to my home…'],
    ['I begged pardon of my plants. Each time I ran, I abandoned them to wither.'], ['I apologised to my books on the shelf. Each time I fled, I left them gathering dust.'],
    ['I bowed my head to my favourite wall. Each time I escaped, I left it behind.'], ['What does a displaced soul carry in their bag?']], cap: ['Sea hill and displacement tents', 'Watercolour on paper, 2024'] },
  { id: 'bm-boat', img: 'hill', pos: '78% 50%', c: '#4f6b2c', t: [['Through the daily walk in the middle area of the Gaza Strip.', 1]], cap: ['Gaza sea hill, Zawayda village', 'Watercolour on paper, 2024'] },
  { id: 'bm-fishers', img: 'seafish', pos: '47% 40%', c: '#1d4f86', t: [['Under such harsh circumstances, a daily attempt to catch food, for survival.', 1], ['Life through genocide.']], cap: ['Sea view in December', 'Watercolour on paper, 2024'] },
];
const css = `@font-face{font-family:H;src:url(data:font/woff2;base64,${font})}*{margin:0;box-sizing:border-box}@page{size:66mm 206mm;margin:0}
.p{width:66mm;height:206mm;position:relative;overflow:hidden;break-after:page;background:#fff}.p:last-child{break-after:auto}
.f img{width:100%;height:100%;object-fit:cover;display:block}.b{font-family:H;color:#2a2c30;padding:15mm 9mm 13mm;display:flex;flex-direction:column}
.b p{font-size:11.6pt;line-height:1.42;margin-bottom:3.6mm}.b p.h{font-size:14pt;line-height:1.3;color:var(--c)}.cap{color:var(--c);font-size:9.6pt;line-height:1.45;margin-top:3mm}
.ft{margin-top:auto;display:flex;justify-content:space-between;align-items:flex-end}.q svg{width:15mm;height:15mm;display:block}.l svg{width:14mm;height:auto;display:block}.l *{fill:#463928}`;
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch();
  await Promise.all(B.map(async (x) => {
    const im = execFileSync('convert', [`${ms}/${x.img}.png`, '-quality', '94', 'jpg:-'], { maxBuffer: 1e8 }).toString('base64');
    const h = `<!doctype html><meta charset=utf-8><title>Mass &amp; Grass bookmark</title><style>${css}</style><body style="--c:${x.c}"><div class="p f"><img src="data:image/jpeg;base64,${im}" style="object-position:${x.pos}"></div>
      <div class="p b">${x.t.map((l) => `<p${l[1] ? ' class="h"' : ''}>${l[0]}</p>`).join('')}<div class="cap">${x.cap.join('<br>')}<br>Farah Al-Helou</div><div class="ft"><div class="l">${logo}</div><div class="q">${qr}</div></div></div>`;
    const pg = await b.newPage({ deviceScaleFactor: 4 });
    await pg.setContent(h, { waitUntil: 'load' }); await pg.evaluate(() => document.fonts.ready);
    await pg.pdf({ path: `${out}/${x.id}.pdf`, width: '66mm', height: '206mm', printBackground: true });
    const e = await pg.$$('.p');
    await e[0].screenshot({ path: `${out}/${x.id}-front.png` }); await e[1].screenshot({ path: `${out}/${x.id}-back.png` });
    await pg.close();
  }));
  await b.close();
})();
