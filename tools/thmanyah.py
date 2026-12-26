"""Put the Thmanyah typeface into the site from the zip (or folder) the owner downloaded at font.thmanyah.com.

Licence (font.thmanyah.com/licenses, read 26 Dec 2026): free for commercial websites, but the files must come from the official
site, must not be modified, and must not be offered as separate font files. So the weights the site uses are written inside
one stylesheet (base64), unmodified, and no font file is added to web/fonts or to the repository.

Run: python3 tools/thmanyah.py thmanyah.zip  ->  drafts/ref-home/thmanyah.css  (then build.py, to_web.py, build-web.mjs)"""
import base64, os, re, sys, zipfile
WANT = {('sans', 'light'): 300, ('sans', 'regular'): 400, ('sans', 'medium'): 500, ('sans', 'bold'): 700, ('display', 'medium'): 500, ('display', 'bold'): 700}
NAMES = {'sans': 'Thmanyah Sans', 'display': 'Thmanyah Serif Display'}


def files(src):
    if os.path.isdir(src):
        for d, _, fs in os.walk(src):
            for f in fs:
                if f.lower().endswith('.woff2'): yield f, open(os.path.join(d, f), 'rb').read()
    else:
        z = zipfile.ZipFile(src)
        for n in z.namelist():
            if n.lower().endswith('.woff2') and '__MACOSX' not in n: yield os.path.basename(n), z.read(n)


out, seen = [], set()
for name, data in files(sys.argv[1]):
    low = name.lower()
    fam = 'display' if 'display' in low else 'sans' if 'sans' in low else None
    wt = re.search(r'(light|regular|medium|bold|black)', low)
    key = (fam, wt and wt.group(1))
    if key not in WANT or key in seen: continue
    seen.add(key)
    out.append("@font-face{font-family:'%s';font-weight:%d;font-display:swap;src:url(data:font/woff2;base64,%s) format('woff2')}"
               % (NAMES[fam], WANT[key], base64.b64encode(data).decode()))
missing = set(WANT) - seen
if missing: sys.exit(f'missing weights: {sorted(missing)}')
dst = os.path.join(os.path.dirname(__file__), '..', 'drafts', 'ref-home', 'thmanyah.css')
open(dst, 'w').write('/* Thmanyah (c) Thmanyah Publishing & Distribution, font.thmanyah.com/licenses. Not to be extracted or redistributed. */\n' + '\n'.join(out) + '\n')
print('written', len(out), 'weights', os.path.getsize(dst) // 1024, 'KB')
