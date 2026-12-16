// Visits for the dashboard (owner, 25 Nov 2026; insights Dec 2026): counts only, per day. A visit is the first page a browser
// opens in a session (a session cookie with no value worth anything marks the rest). Bots, link previews, prefetches and the
// signed-in admin are not counted. Nothing here names a person: no address, no id, no user agent is stored.
// Traffic from a local copy (localhost) or marked by the test scripts (header x-mg-test: 1, or the mgtest=1 cookie) is counted
// apart (test=1) and never mixed into the real figures.
import { fail } from './util.js';
import { sha256, limitKey } from './security.js';
import { PATH_FILE } from './routes.js';

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|discord|headless|lighthouse|pingdom|uptime|curl|wget|python|node-fetch|axios|go-http/i;
const SRC = [[/(^|\.)google\./, 'Google'], [/(^|\.)(instagram\.com)$/, 'Instagram'], [/(^|\.)(facebook\.com|fb\.com|fb\.me)$/, 'Facebook'],
  [/(^|\.)(t\.co|twitter\.com|x\.com)$/, 'X'], [/(^|\.)tiktok\.com$/, 'TikTok'], [/(^|\.)(whatsapp\.com|wa\.me)$/, 'WhatsApp'],
  [/(^|\.)bing\.com$/, 'Bing'], [/(^|\.)duckduckgo\.com$/, 'DuckDuckGo'], [/(^|\.)pinterest\./, 'Pinterest'], [/(^|\.)linkedin\.com$/, 'LinkedIn'],
  [/(^|\.)youtube\.com$/, 'YouTube'], [/(^|\.)(mail\.google\.com|outlook\.|mail\.yahoo\.)/, 'E-mail']];
function source(req, url) {
  const utm = (url.searchParams.get('utm_source') || '').trim().toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 30);
  if (utm) { for (const [re, n] of SRC) if (re.test(utm + '.com')) return n; return utm; }
  let h = '';
  try { h = new URL(req.headers.get('referer') || '').hostname.toLowerCase().replace(/^www\./, ''); } catch { return 'direct'; }
  if (!h || h === url.hostname.replace(/^www\./, '')) return 'direct';
  for (const [re, n] of SRC) if (re.test(h)) return n;
  return h.slice(0, 60);
}
const device = (ua) => /iPad|Tablet/i.test(ua) ? 'tablet' : /Mobi|Android|iPhone/i.test(ua) ? 'mobile' : 'desktop';
const isBot = (req) => { const ua = req.headers.get('user-agent') || ''; return !ua || BOT.test(ua); };

// test traffic: a local copy, or the test scripts' mark
export const isTest = (req, url) => url.hostname === 'localhost' || url.hostname === '127.0.0.1' || req.headers.get('x-mg-test') === '1'
  || /(?:^|;\s*)mgtest=1(?:;|$)/.test(req.headers.get('cookie') || '');
const today = () => new Date().toISOString().slice(0, 10);
const bump = (env, day, test, k, v, d = 1) => env.DB.prepare('INSERT INTO insights(day,test,k,v,n) VALUES(?,?,?,?,max(?,0)) ON CONFLICT(day,test,k,v) DO UPDATE SET n=max(n+?,0)').bind(day, test ? 1 : 0, k, String(v).slice(0, 60), d, d);
// a page's short name: 'calendar.html' → 'calendar'
const short = (fp) => fp.replace(/\.html$/, '').slice(0, 40);

// Called with the finished page response; returns it (with the session marker when a visit begins) and writes the counts
// after the answer has gone (ctx.waitUntil), so a page never waits on them.
export function track(env, req, url, fp, res, admin) {
  try {
    if (req.method !== 'GET' || res.status !== 200 || !(res.headers.get('content-type') || '').includes('text/html')) return res;
    const ua = req.headers.get('user-agent') || '';
    if (isBot(req) || /prefetch|prerender/i.test(req.headers.get('sec-purpose') || req.headers.get('purpose') || '') || admin) return res;
    if (url.searchParams.get('preview') === '1') return res; // the admin's story preview is not a visit
    const first = !/(?:^|;\s*)__Host-mgv=1/.test(req.headers.get('cookie') || '');
    const day = today(), c = env.VISITOR === 'IL' ? 'PS' : env.VISITOR || '', path = short(fp), test = isTest(req, url);
    const q = [bump(env, day, test, 'view', path)];
    // the old table (the overview of Nov 2026) keeps real traffic only
    if (!test) q.push(env.DB.prepare('INSERT INTO visits(day,country,path,views,visits) VALUES(?,?,?,1,?) ON CONFLICT(day,country,path) DO UPDATE SET views=views+1, visits=visits+excluded.visits').bind(day, c, path, first ? 1 : 0));
    if (first) {
      const src = source(req, url), dev = device(ua);
      q.push(bump(env, day, test, 'entry', path), bump(env, day, test, 'country', c), bump(env, day, test, 'src', src), bump(env, day, test, 'dev', dev), bump(env, day, test, 'step', 'view'));
      if (!test) for (const [k, v] of [['src', src], ['dev', dev]])
        q.push(env.DB.prepare('INSERT INTO visit_stats(day,k,v,n) VALUES(?,?,?,1) ON CONFLICT(day,k,v) DO UPDATE SET n=n+1').bind(day, k, v));
    }
    const w = env.DB.batch(q).catch((e) => console.error('visits', e));
    if (env.CTX && env.CTX.waitUntil) env.CTX.waitUntil(w);
    if (!first) return res;
    const h = new Headers(res.headers); h.append('set-cookie', '__Host-mgv=1; Path=/; HttpOnly; Secure; SameSite=Lax');
    return new Response(res.body, { status: res.status, headers: h });
  } catch (e) { console.error('visits', e); return res; }
}

// POST /api/ev  {s: step, p: page}: the page's own beacon (assets/js/ev.js, navigator.sendBeacon). It carries no personal data:
// one step name and the page's short name. Steps: product, bag, checkout (each once per browser session, ev.js keeps that),
// exit (the page a visitor leaves the site from) and unexit (the next page of the same visit took that exit back).
const STEPS = new Set(['product', 'bag', 'checkout', 'exit', 'unexit']);
const PAGES = new Set(Object.values(PATH_FILE).map(short).concat(['later', 'story-month', '404']));
export async function ev(env, req, url, admin) {
  // first-party only: the beacon must come from a page of this site (the router already refused other origins)
  if (req.headers.get('sec-fetch-site') && req.headers.get('sec-fetch-site') !== 'same-origin') return fail('forbidden', 403);
  if (isBot(req) || admin) return new Response(null, { status: 204 });
  let b = null;
  try { const tx = await req.text(); b = tx.length < 300 ? JSON.parse(tx) : null; } catch { b = null; }
  const s = b && String(b.s || ''), p = b && String(b.p || '');
  if (!STEPS.has(s) || !PAGES.has(p)) return fail('bad_request');
  // 120 beacons an hour from one address; the key is a hash of the address and the day, gone within the hour
  const day = today();
  if (!(await limitKey(env, 'ev:' + (await sha256((req.headers.get('cf-connecting-ip') || 'local') + day)).slice(0, 24), 120, 3600))) return fail('rate_limited', 429);
  const test = isTest(req, url);
  if (s === 'exit') await bump(env, day, test, 'exit', p).run();
  else if (s === 'unexit') await bump(env, day, test, 'exit', p, -1).run();
  else await bump(env, day, test, 'step', s).run();
  return new Response(null, { status: 204 });
}
