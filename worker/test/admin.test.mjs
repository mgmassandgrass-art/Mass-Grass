// Accounts, the story editor and insights, against the local Worker (sh test/local.sh). Run: node test/admin.test.mjs
// Proves: a customer sees only their own orders and files and can reach no admin API; the story draft is seen only by the
// admin's preview until published; versions are kept (10); the beacon counts steps without personal data, skips bots and the
// admin, refuses other sites; test traffic is kept apart; small countries are folded; ranges are checked.
const B = process.env.API || 'http://localhost:8787', PW = process.env.LOCAL_ADMIN_PW || 'local-admin-only-1';
let bad = 0; const ok = (n, c, x) => { console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : x ?? ''); if (!c) bad++; };
const IP = '10.8.8.8'; // its own address, so the shared per-address limits stay for the other tests
const req = (m, p, body, jar = '', h = {}) => fetch(B + p, { method: m, redirect: 'manual',
  headers: { 'content-type': 'application/json', origin: B, 'cf-connecting-ip': IP, 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) admin-test', ...(jar ? { cookie: jar } : {}), ...h },
  body: body == null ? undefined : typeof body === 'string' || body instanceof Uint8Array ? body : JSON.stringify(body) });
const J = async (r) => { try { return await r.json(); } catch { return null; } };
const jarOf = (r) => ((r.headers.getSetCookie ? r.headers.getSetCookie() : [r.headers.get('set-cookie') || '']).find((c) => c.startsWith('__Host-mg=')) || '').split(';')[0];
const signup = async (name) => { const r = await req('POST', '/api/signup', { name, email: `${name.toLowerCase()}${Date.now()}@example.com`, password: 'a-long-password-1' }); return { jar: jarOf(r), user: (await J(r)).user }; };

// ---------- accounts: one customer cannot see another's things, and no customer reaches the admin ----------
const adm = jarOf(await req('POST', '/api/login', { email: 'info@massandgrass.com', password: PW }));
ok('admin signs in', !!adm);
const A = await signup('Alia'), Bc = await signup('Basel');
ok('two customers', !!A.jar && !!Bc.jar && A.user.role !== 'admin');
// a free piece with a file, so a signed-in customer gets a paid order with a download at once
const prods = (await J(await req('GET', '/api/admin/products', null, adm))).products;
const pr = prods.find((p) => p.kind === 'painting' && p.id === 'hill'); // the piece free.test.cjs gives away too (the security test expects no other sales)
ok('a painting to work with', !!pr);
await req('PUT', '/api/admin/products', { ...pr, price: 0 }, adm);
if (!(await J(await req('GET', `/api/admin/files?kind=painting&pid=${pr.id}`, null, adm))).files.length) await fetch(B + `/api/admin/files?kind=painting&pid=${pr.id}&name=${pr.id}.pdf`, { method: 'POST', headers: { origin: B, cookie: adm, 'content-type': 'application/pdf' }, body: Buffer.from('%PDF-1.4 admin test file\n') });
let r = await req('POST', '/api/orders', { email: A.user.email, items: [{ k: pr.id, kind: 'painting' }] }, A.jar);
const oa = await J(r);
ok("customer A's free order is paid with its file", r.status === 201 && oa.order && oa.order.status === 'paid' && oa.order.files.length >= 1, JSON.stringify(oa));
const fileUrl = oa.order.files[0].url, fileId = fileUrl.match(/\/api\/dl\/([a-f0-9]+)/)[1];
r = await req('GET', '/api/me/orders', null, A.jar); ok('A sees the order', (await J(r)).orders.some((o) => o.id === oa.id));
r = await req('GET', '/api/me/orders', null, Bc.jar); ok("B does not see A's order", !(await J(r)).orders.some((o) => o.id === oa.id));
ok('A downloads the file', (await fetch(B + fileUrl)).status === 200);
ok("B cannot download it with A's order but no secret", (await fetch(B + `/api/dl/${fileId}?o=${oa.id}`, { headers: { cookie: Bc.jar } })).status === 404);
ok('nor with a wrong secret', (await fetch(B + `/api/dl/${fileId}?o=${oa.id}&a=${'0'.repeat(32)}`, { headers: { cookie: Bc.jar } })).status === 404);
ok("B cannot capture A's order", (await req('POST', `/api/orders/${oa.id}/capture`, { access: 'x' }, Bc.jar)).status === 404);
ok("B cannot track A's order with B's e-mail", (await req('POST', '/api/track', { id: oa.id, email: Bc.user.email }, Bc.jar)).status === 404);
for (const [m, p] of [['GET', `/api/admin/order?id=${oa.id}`], ['GET', '/api/admin/orders'], ['GET', '/api/admin/customers'], ['GET', '/api/admin/insights'], ['GET', '/api/admin/story'],
  ['PUT', '/api/admin/story'], ['POST', '/api/admin/story/publish'], ['GET', '/api/admin/audit'], ['GET', '/api/admin/files']]) {
  ok(`customer refused: ${m} ${p.split('?')[0]}`, (await req(m, p, m === 'GET' ? null : { steps: [] }, Bc.jar)).status === 404);
}
ok('signed out refused: insights', (await req('GET', '/api/admin/insights')).status === 404);
ok('the admin pages refuse a customer', [302, 404].includes((await req('GET', '/admin/', null, Bc.jar)).status));
r = await J(await req('GET', '/api/admin/audit', null, adm));
ok('the refusals are in the admin log', JSON.stringify(r).includes('admin_denied'));
ok("B's avatar endpoint shows only B's own", (await req('GET', '/api/me/avatar', null, Bc.jar)).status === 404);

// ---------- the story editor ----------
let s = await J(await req('GET', '/api/admin/story', null, adm));
ok('the draft starts from the page itself', s.draft.steps.length >= 10 && s.draft.steps[0].title.en && s.draft.steps[0].title.ar && s.draft.steps[0].photos.length >= 1, JSON.stringify(s.draft.steps[0]));
ok('steps carry their place on the map', !!(s.draft.steps[0].map && s.draft.steps[0].map.f.length));
ok('nothing is live yet', s.live === false);
const pageHas = async (q, jar = '') => { const t = await (await req('GET', '/farahs-story' + q, null, jar)).text(); const m = t.match(/<script type="application\/json" id="mg-story">([\s\S]*?)<\/script>/); return m ? JSON.parse(m[1]) : null; };
ok('the public page carries no story block before publishing', (await pageHas('')) === null);
const steps = structuredClone(s.draft.steps);
ok('a photo from elsewhere is refused', (await req('PUT', '/api/admin/story', { steps: [{ ...steps[0], photos: [{ src: 'https://evil.example/x.webp' }] }] }, adm)).status === 400);
ok('a step with nothing in it is refused', (await req('PUT', '/api/admin/story', { steps: [{ id: 'x', title: {}, text: {} }] }, adm)).status === 400);
steps[0].title.en = 'Our home <script>alert(1)</script> in al-Jalaa (edited)'; steps[0].photos[0].alt_ar = 'وصف جديد';
[steps[1], steps[2]] = [steps[2], steps[1]];
steps.push({ id: 'new1', title: { en: 'A new step', ar: 'خطوة جديدة' }, tag: { en: '2026', ar: '2026' }, text: { en: 'Line one\nLine two', ar: 'سطر' }, photos: [{ src: 'assets/t-sparklers.webp', alt_en: 'Sparklers', alt_ar: 'ألعاب نارية' }], map: null });
r = await req('PUT', '/api/admin/story', { steps }, adm); const saved = await J(r);
ok('the draft is saved', r.status === 200 && saved.draft.steps.length === steps.length);
ok('tags are taken out of the text', !/[<>]/.test(saved.draft.steps[0].title.en), saved.draft.steps[0].title.en);
ok('the order is kept', saved.draft.steps[1].id === s.draft.steps[2].id);
ok('visitors still see the built-in page', (await pageHas('')) === null);
ok('preview=1 shows nothing to a visitor', (await pageHas('?preview=1')) === null);
ok('preview=1 shows nothing to a customer', (await pageHas('?preview=1', Bc.jar)) === null);
let pv = await pageHas('?preview=1', adm);
ok("the admin's preview shows the draft", pv && pv.preview === true && pv.steps.length === steps.length && /edited/.test(pv.steps[0].title.en));
{ const h = await req('GET', '/farahs-story?preview=1', null, adm); ok('the preview is not cached and not indexed', /no-store/.test(h.headers.get('cache-control')) && /noindex/.test(h.headers.get('x-robots-tag') || '')); }
ok('the story block cannot close its script tag', !(await (await req('GET', '/farahs-story?preview=1', null, adm)).text()).includes('<script>alert(1)'));
r = await req('POST', '/api/admin/story/publish', null, adm); ok('publish', r.status === 200);
let live = await pageHas('');
ok('visitors now see the published story', live && !live.preview && live.steps.length === steps.length);
s = await J(await req('GET', '/api/admin/story', null, adm));
ok('the version is kept', s.live === true && s.versions.length >= 1 && s.changed === false);
const v1 = s.versions[0].id;
for (let i = 0; i < 11; i++) { steps[0].tag.en = 'round ' + i; await req('PUT', '/api/admin/story', { steps }, adm); await req('POST', '/api/admin/story/publish', null, adm); }
s = await J(await req('GET', '/api/admin/story', null, adm));
ok('only the last 10 versions are kept', s.versions.length === 10 && !s.versions.some((v) => v.id === v1));
r = await req('POST', '/api/admin/story/restore', { id: s.versions[9].id }, adm);
s = await J(await req('GET', '/api/admin/story', null, adm));
ok('a version comes back into the draft', r.status === 200 && s.draft.steps[0].tag.en === 'round 1', s.draft.steps[0].tag.en);
ok('restoring does not change what is live', (await pageHas('')).steps[0].tag.en === 'round 10');
ok('throw the draft away', (await req('DELETE', '/api/admin/story/draft', null, adm)).status === 200);
ok('back to the built-in page', (await req('DELETE', '/api/admin/story/live', null, adm)).status === 200 && (await pageHas('')) === null);

// ---------- insights: the beacon, test traffic apart, small countries folded ----------
const ins = async (q) => J(await req('GET', '/api/admin/insights?' + q, null, adm));
const before = await ins('days=1&test=1');
// two made-up country codes for this run (the local copy takes ?cc=XX as the visitor's country)
const L2 = () => String.fromCharCode(65 + Math.floor(Math.random() * 26), 65 + Math.floor(Math.random() * 26));
let C3 = L2(), C1 = L2(); while (C3 === 'IL') C3 = L2(); while (C1 === C3 || C1 === 'IL') C1 = L2();
const visit = (q, h = {}) => req('GET', '/farahs-story' + q, null, '', h); // no cookie: each one is a new visit
for (let i = 0; i < 3; i++) await visit('?cc=' + C3);
await visit('?cc=' + C1);
await visit('', { 'user-agent': 'Googlebot/2.1' });
await req('GET', '/farahs-story', null, adm);
const beacon = (b, h = {}) => req('POST', '/api/ev', typeof b === 'string' ? b : JSON.stringify(b), '', { 'content-type': 'text/plain;charset=UTF-8', ...h });
ok('beacon: a step', (await beacon({ s: 'product', p: 'calendar' })).status === 204);
ok('beacon: bag and checkout', (await beacon({ s: 'bag', p: 'calendar' })).status === 204 && (await beacon({ s: 'checkout', p: 'checkout' })).status === 204);
ok('beacon: an exit', (await beacon({ s: 'exit', p: 'story' })).status === 204);
ok('beacon: an unknown step is refused', (await beacon({ s: 'email', p: 'story' })).status === 400);
ok('beacon: an unknown page is refused', (await beacon({ s: 'bag', p: '/etc/passwd' })).status === 400);
ok('beacon: another site is refused', (await beacon({ s: 'bag', p: 'story' }, { origin: 'https://evil.example' })).status === 403);
ok('beacon: a cross-site fetch is refused', (await beacon({ s: 'bag', p: 'story' }, { 'sec-fetch-site': 'cross-site' })).status === 403);
ok('beacon: a big body is refused', (await beacon('x'.repeat(5000))).status === 400);
await beacon({ s: 'bag', p: 'calendar' }, { 'user-agent': 'python-requests/2' });
await req('POST', '/api/ev', JSON.stringify({ s: 'bag', p: 'calendar' }), adm, { 'content-type': 'text/plain' });
const after = await ins('days=1&test=1');
const step = (x, k) => x.funnel.find((f) => f.step === k).n;
ok('local visits are counted as test traffic', after.visits.n - before.visits.n === 4, after.visits.n - before.visits.n);
ok('bots and the admin are not counted', after.visits.views - before.visits.views === 4);
ok('steps are counted (bots and the admin skipped)', step(after, 'product') - step(before, 'product') === 1 && step(after, 'bag') - step(before, 'bag') === 1 && step(after, 'checkout') - step(before, 'checkout') === 1);
ok('exit pages are counted', after.exit.some((x) => x.page === 'story'));
ok('entry pages are counted', after.entry.some((x) => x.page === 'story'));
ok('a country with 3 visits shows', after.visits.countries.some((c) => c.country === C3 && c.n === 3));
ok('a country with fewer than 3 is folded into "other"', !after.visits.countries.some((c) => c.country === C1) && after.visits.other - before.visits.other >= 1, JSON.stringify(after.visits));
const real = await ins('days=1');
ok("A's order (from a local copy) is a test order", after.period.free >= 1 && real.period.free === 0, JSON.stringify([after.period, real.period]));
ok('the real figures hold none of the test traffic', real.test === false && real.visits.n === 0 && real.period.orders === 0 && real.other_side.visits >= 4, JSON.stringify(real.other_side));
const unexit = await beacon({ s: 'unexit', p: 'story' }); const ex2 = await ins('days=1&test=1');
ok('unexit takes an exit back', unexit.status === 204 && ((ex2.exit.find((x) => x.page === 'story') || { n: 0 }).n === (after.exit.find((x) => x.page === 'story') || { n: 0 }).n - 1));
r = await ins('days=7'); ok('7 days', r.days === 7 && r.byDay.length === 7);
r = await ins('from=2026-11-01&to=2026-11-30'); ok('a custom range', r.days === 30 && r.from === '2026-11-01' && r.to === '2026-11-30');
ok('a range the wrong way round is refused', (await req('GET', '/api/admin/insights?from=2026-12-02&to=2026-12-01', null, adm)).status === 400);
ok('says when there is not enough data', r.enough && r.enough.chart === false);
const raw = JSON.stringify(after);
ok('insights carry no address or id', !/10\.8\.8\.8|cf-connecting|user-agent/i.test(raw));

// the painting gets its price back, for the tests that follow
await req('PUT', '/api/admin/products', pr, adm);
console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
