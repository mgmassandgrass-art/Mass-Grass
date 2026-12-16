// Insights for the admin (Dec 2026): sales, orders, best sellers, conversion, the world map, entry and exit pages and the path from a
// visit to a sale, for any range of days. Every figure is read from the tables; nothing is estimated. Real traffic and test traffic
// (test=1: a local copy or the test scripts) are never added together: ?test=1 shows the test figures on their own.
// Privacy: visits are counts per day (insights), never per person; countries with fewer than 3 visits are folded into "other".
import { json, fail } from './util.js';

const DAY = 864e5, ISO = /^\d{4}-\d{2}-\d{2}$/;
const MIN_COUNTRY = 3;
const at = (d) => Date.parse(d + 'T00:00:00Z');
const iso = (ms) => new Date(ms).toISOString().slice(0, 10);

// ?from=YYYY-MM-DD&to=YYYY-MM-DD (both included) or ?days=N (the last N days, today included)
export function range(url) {
  let from = url.searchParams.get('from'), to = url.searchParams.get('to');
  const now = Date.now();
  if (!(ISO.test(from || '') && ISO.test(to || ''))) {
    const n = Math.min(730, Math.max(1, parseInt(url.searchParams.get('days')) || 30));
    to = iso(now); from = iso(at(to) - (n - 1) * DAY);
  }
  if (isNaN(at(from)) || isNaN(at(to)) || at(from) > at(to)) return null;
  const days = Math.round((at(to) - at(from)) / DAY) + 1;
  if (days > 730) return null;
  return { from, to, days, a: at(from), b: at(to) + DAY, pa: at(from) - days * DAY, pfrom: iso(at(from) - days * DAY), pto: iso(at(from) - DAY) };
}

export async function insights(env, url) {
  const R = range(url);
  if (!R) return fail('bad_range');
  const T = url.searchParams.get('test') === '1' ? 1 : 0;
  const one = (q, ...b) => env.DB.prepare(q).bind(...b).first(), all = async (q, ...b) => (await env.DB.prepare(q).bind(...b).all()).results;
  const PAID = "status='paid' AND total_cents>0 AND test=? AND paid_at>=? AND paid_at<?";
  const [per, prev, free, started, pstarted, split] = await Promise.all([
    one(`SELECT count(*) n, coalesce(sum(total_cents),0) c FROM orders WHERE ${PAID}`, T, R.a, R.b),
    one(`SELECT count(*) n, coalesce(sum(total_cents),0) c FROM orders WHERE ${PAID}`, T, R.pa, R.a),
    one("SELECT count(*) n FROM orders WHERE status='paid' AND total_cents=0 AND test=? AND paid_at>=? AND paid_at<?", T, R.a, R.b),
    one('SELECT count(*) n FROM orders WHERE total_cents>0 AND test=? AND created_at>=? AND created_at<?', T, R.a, R.b),
    one('SELECT count(*) n FROM orders WHERE total_cents>0 AND test=? AND created_at>=? AND created_at<?', T, R.pa, R.a),
    one(`SELECT coalesce(sum(ship IS NULL),0) dn, coalesce(sum(CASE WHEN ship IS NULL THEN total_cents END),0) dc, coalesce(sum(ship IS NOT NULL),0) pn, coalesce(sum(CASE WHEN ship IS NOT NULL THEN total_cents END),0) pc FROM orders WHERE ${PAID}`, T, R.a, R.b),
  ]);
  const sales = await all(`SELECT cast((paid_at-?)/? AS INTEGER) d, count(*) n, sum(total_cents) c FROM orders WHERE ${PAID} GROUP BY d`, R.a, DAY, T, R.a, R.b);
  const top = await all(`SELECT json_extract(j.value,'$.kind') pkind, json_extract(j.value,'$.k') pid, max(json_extract(j.value,'$.t')) title, max(json_extract(j.value,'$.ta')) title_ar, sum(coalesce(json_extract(j.value,'$.q'),1)) n, sum(json_extract(j.value,'$.cents')) c FROM orders o, json_each(o.items) j WHERE o.status='paid' AND o.total_cents>0 AND o.test=? AND o.paid_at>=? AND o.paid_at<? GROUP BY pkind, pid ORDER BY n DESC, c DESC LIMIT 10`, T, R.a, R.b);
  const buyers = await all(`SELECT lower(email) e, max(name) name, count(*) n, sum(total_cents) cents FROM orders WHERE ${PAID} GROUP BY e ORDER BY cents DESC LIMIT 5`, T, R.a, R.b);
  const oc = await all(`SELECT coalesce(nullif(json_extract(ship,'$.country'),''), nullif(country,''), '') c, count(*) n, sum(total_cents) cents FROM orders WHERE ${PAID} GROUP BY c ORDER BY n DESC`, T, R.a, R.b);
  // visits (insights): one row per day, kind and value
  const rows = await all('SELECT day, k, v, sum(n) n FROM insights WHERE test=? AND day>=? AND day<=? GROUP BY day, k, v', T, R.from, R.to);
  const pv = await one("SELECT coalesce(sum(CASE WHEN k='entry' THEN n END),0) v, coalesce(sum(CASE WHEN k='view' THEN n END),0) pv FROM insights WHERE test=? AND day>=? AND day<=?", T, R.pfrom, R.pto);
  const sum = (k) => { const m = {}; for (const r of rows) if (r.k === k) m[r.v] = (m[r.v] || 0) + r.n; return Object.entries(m).map(([v, n]) => ({ v, n })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n); };
  const tot = (k) => sum(k).reduce((a, x) => a + x.n, 0);
  const visits = tot('entry'), views = tot('view'), steps = Object.fromEntries(sum('step').map((x) => [x.v, x.n]));
  const byDay = [...Array(R.days)].map((_, i) => ({ date: iso(R.a + i * DAY), orders: 0, revenue: 0, visits: 0, views: 0 }));
  const di = (d) => Math.round((at(d) - R.a) / DAY);
  for (const r of sales) if (byDay[r.d]) { byDay[r.d].orders = r.n; byDay[r.d].revenue = r.c / 100; }
  for (const r of rows) { const b = byDay[di(r.day)]; if (!b) continue; if (r.k === 'entry') b.visits += r.n; if (r.k === 'view') b.views += r.n; }
  // countries: fewer than 3 visits in the range are folded into one "other" line, so no one stands out on the map
  const vc = sum('country'), shown = vc.filter((x) => x.v && x.n >= MIN_COUNTRY), other = vc.filter((x) => !x.v || x.n < MIN_COUNTRY).reduce((a, x) => a + x.n, 0);
  // what the other side of the page (the test figures, or the real ones) holds, so the admin knows it is there
  const O = 1 - T;
  const [oOrders, oVisits] = await Promise.all([
    one('SELECT count(*) n FROM orders WHERE test=? AND created_at>=? AND created_at<?', O, R.a, R.b),
    one("SELECT coalesce(sum(n),0) n FROM insights WHERE test=? AND k='entry' AND day>=? AND day<=?", O, R.from, R.to),
  ]);
  const daysWith = byDay.filter((d) => d.visits || d.orders).length;
  return json({
    test: !!T, from: R.from, to: R.to, days: R.days,
    period: { orders: per.n, revenue: per.c / 100, started: started.n, free: free.n }, previous: { orders: prev.n, revenue: prev.c / 100, started: pstarted.n, visits: pv.v, views: pv.pv },
    visits: { n: visits, views, countries: shown.map((x) => ({ country: x.v, n: x.n })), other, sources: sum('src').slice(0, 8).map((x) => ({ name: x.v, n: x.n })), devices: sum('dev').map((x) => ({ name: x.v, n: x.n })) },
    entry: sum('entry').slice(0, 10).map((x) => ({ page: x.v, n: x.n })), exit: sum('exit').slice(0, 10).map((x) => ({ page: x.v, n: x.n })), pages: sum('view').slice(0, 10).map((x) => ({ page: x.v, n: x.n })),
    funnel: [['view', visits], ['product', steps.product || 0], ['bag', steps.bag || 0], ['checkout', steps.checkout || 0], ['pay', started.n], ['paid', per.n]].map(([step, n]) => ({ step, n })),
    byDay, top: top.map((x) => ({ kind: x.pkind, id: x.pid, title: x.title, title_ar: x.title_ar, n: x.n, revenue: (x.c || 0) / 100 })),
    buyers: buyers.map((x) => ({ email: x.e, name: x.name, n: x.n, revenue: (x.cents || 0) / 100 })),
    map: oc.map((x) => ({ country: x.c, n: x.n, revenue: (x.cents || 0) / 100 })),
    split: { digital: { n: split.dn, revenue: split.dc / 100 }, printed: { n: split.pn, revenue: split.pc / 100 } },
    enough: { chart: daysWith >= 2, visits: visits >= 10, sales: per.n >= 1 },
    other_side: { orders: oOrders.n, visits: oVisits.n },
  });
}

export async function statsAdmin(env, req, url, p) {
  if (p === '/api/admin/insights' && req.method === 'GET') return insights(env, url);
  return null;
}
