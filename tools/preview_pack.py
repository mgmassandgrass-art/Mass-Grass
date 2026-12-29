"""The whole-site preview artifact holds at most 512 files. This packs `web/` for it: takes the list of files the artifact holds, adds new ones,
puts each page's own stylesheet inside the page, and, while there are still too many files, small pictures only one page names (as data: URIs).
    python3 -I tools/preview_pack.py LIST_FILES.json OUT_DIR [extra file or glob under web/ ...]
LIST_FILES.json is the answer of the artifact server's list_files. Writes OUT_DIR/site (what the preview will serve, to test first) and
OUT_DIR/plan.json: {files: [{as, path}] to send, remove: [paths]}."""
import base64, glob, hashlib, json, os, re, shutil, sys

R = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'web') + '/'
MOST = 512
raw = open(sys.argv[1]).read(); out = sys.argv[2].rstrip('/')
held = {f['path']: f.get('sha256') for f in json.JSONDecoder().raw_decode(raw[raw.index('{'):])[0]['files']}
want = {p for p in held if os.path.exists(R + p)}
for g in sys.argv[3:]: want |= {f[len(R):] for f in glob.glob(R + g)}
pages = {p: open(R + p, encoding='utf-8').read() for p in want if p.endswith('.html')}
# one size of each picture is enough here: the light copies (m- stickers, cs- cards, pcd-*-600, t-v2 / ps / gz-*) stay out, the full one takes their place
def one(c):
    c = re.sub(r'(?<![\w-])t-((?:v2|ps|gz)-[\d$])', r'\1', c)     # the calendars' months too
    c = re.sub(r' srcset="assets/m-[^"]*"', '', c)
    return re.sub(r'(?<![\w-])cs-(?=[\w$\'(])', 'cf-', re.sub(r'(pcd-[\w-]+?)-600\.webp', r'\1-1200.webp', c))
pages = {p: one(c) for p, c in pages.items()}
# what the last pack put inside the pages is named by them, not held: every picture and stylesheet a page names is wanted again
for c in list(pages.values()): want |= {f for f in re.findall(r'assets/[\w./-]+\.(?:webp|svg|png|css|js)', c) if os.path.exists(R + f)}
code = {p: open(R + p, encoding='utf-8').read() for p in want if p.endswith(('.css', '.js', '.json')) and 'thmanyah' not in p}
light = {p for p in want if re.match(r'assets/(m-s-|m-girl|cs-|pcd-.*-600|t-(v2|ps|gz)-)', p)}; want -= light
code = {p: one(c) for p, c in code.items()}
# a story page's data is of no use without that page
if 'story-month.html' not in want: want.discard('assets/gaza/stories.json')
users = lambda name: [h for h in pages if name in pages[h]]
for p in sorted(p for p in want if p.endswith('.css')):
    u = users(os.path.basename(p)); tag = u and re.findall(r'<link rel="stylesheet" href="' + re.escape(p) + r'[^"]*">', pages[u[0]])
    if len(u) == 1 and len(tag) == 1 and 'url(' not in code[p]:
        pages[u[0]] = pages[u[0]].replace(tag[0], '<style>' + code[p] + '</style>'); want.discard(p)
small = []
for p in want:
    n = os.path.basename(p)
    if not p.endswith('.webp') or n.startswith(('t-', 'st-')) or (re.search(r'-\d+\.', n) and not n.startswith('sp-')): continue   # names the scripts build
    if any(n in c or n[:-5] in c for c in code.values()): continue
    u = users(n)
    if len(u) == 1 and pages[u[0]].count(p) == pages[u[0]].count(f'src="{p}"') <= 2: small.append((os.path.getsize(R + p), p, u[0]))
for size, p, h in sorted(small):
    if len(want) <= MOST: break
    pages[h] = pages[h].replace(f'src="{p}"', 'src="data:image/webp;base64,' + base64.b64encode(open(R + p, 'rb').read()).decode() + '"'); want.discard(p); print('inside', h, p, size)
if len(want) > MOST: sys.exit(f'{len(want)} files: too many')
shutil.rmtree(out + '/site', ignore_errors=True)
send = []
for p in sorted(want):
    d = f'{out}/site/{p}'; os.makedirs(os.path.dirname(d), exist_ok=True)
    if p in pages: open(d, 'w', encoding='utf-8').write(pages[p])
    elif p in code and code[p] != open(R + p, encoding='utf-8').read(): open(d, 'w', encoding='utf-8').write(code[p])
    else: shutil.copyfile(R + p, d)
    if hashlib.sha256(open(d, 'rb').read()).hexdigest() != held.get(p): send.append({'as': p, 'path': d})
plan = {'files': send, 'remove': sorted(set(held) - want)}
json.dump(plan, open(out + '/plan.json', 'w')); print(len(want), 'files; send', len(send), 'remove', plan['remove'])
