// The sale files that travel with a deploy. A deploy may carry web/_sale/ (git-ignored: the files Farah sells are never in the
// public repository, and the site never serves that folder). The Worker copies them into the shop's own file store, one file per
// request or cron tick, then never looks again. A piece that already had a file (uploaded by the owner in the admin) is left as it is.
import { sniff, FILE_KINDS } from './util.js';
import { dropCache } from './shop.js';

const CHUNK = 1.5 * 1024 * 1024;
let done = false, busy = false;
const get = async (env, k) => { const r = await env.DB.prepare('SELECT v FROM settings WHERE k=?').bind(k).first(); return r ? r.v : null; };
const asset = (env, f) => env.ASSETS.fetch(new Request(`${env.SITE_ORIGIN}/_sale/${encodeURIComponent(f)}`));
async function fid(x) { const d = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode([x.kind, x.id, x.name].join('\n')))); return '5a1e' + [...d].slice(0, 8).map((b) => b.toString(16).padStart(2, '0')).join(''); }

export async function importSale(env) {
  if (done || busy) return;
  busy = true;
  try {
    const r = await asset(env, 'list.json');
    if (!r.ok || !(r.headers.get('content-type') || '').includes('json')) { done = true; return; } // this deploy carries no files
    const list = await r.json();
    if ((await get(env, 'sale_done')) === String(list.v)) { done = true; return; }
    // the pieces that had files before this import began: theirs stay
    let before = await get(env, 'sale_before');
    if (before == null) {
      const { results } = await env.DB.prepare('SELECT DISTINCT kind, product_id FROM product_files').all();
      await env.DB.prepare('INSERT OR IGNORE INTO settings(k,v) VALUES(?,?)').bind('sale_before', JSON.stringify(results.map((x) => `${x.kind}:${x.product_id}`))).run();
      before = await get(env, 'sale_before');
    }
    const keep = new Set(JSON.parse(before)), have = new Set((await env.DB.prepare("SELECT id FROM product_files WHERE id LIKE '5a1e%'").all()).results.map((x) => x.id));
    const { results: claims } = await env.DB.prepare("SELECT k, v FROM settings WHERE k LIKE 'sale:%'").all(), taken = new Map(claims.map((x) => [x.k.slice(5), +x.v]));
    let left = 0;
    for (const x of list.files) {
      if (!FILE_KINDS.includes(x.kind) || keep.has(`${x.kind}:${x.id}`)) continue;
      const id = await fid(x); if (have.has(id)) continue;
      left++;
      if (taken.has(id) && Date.now() - taken.get(id) < 120e3) continue; // another request is copying it
      // one request takes one file; a copy that stopped half way is taken again after two minutes
      const c = await env.DB.prepare('INSERT INTO settings(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v WHERE CAST(settings.v AS INTEGER) < ?').bind('sale:' + id, String(Date.now()), Date.now() - 120e3).run();
      if (!c.meta.changes) continue;
      const f = await asset(env, x.f); if (!f.ok) { console.error('sale file missing', x.f); return; }
      const buf = new Uint8Array(await f.arrayBuffer()), type = sniff(buf);
      if (!type || buf.length !== x.size) { console.error('sale file damaged', x.f, buf.length, x.size); return; }
      const n = Math.ceil(buf.length / CHUNK);
      for (let i = 0; i < n; i++) await env.DB.prepare('INSERT OR REPLACE INTO file_chunks(file_id,idx,data) VALUES(?,?,?)').bind(id, i, buf.subarray(i * CHUNK, (i + 1) * CHUNK)).run();
      await env.DB.batch([
        env.DB.prepare('INSERT OR IGNORE INTO product_files(id,kind,product_id,name,size,type,chunks,created_at) VALUES(?,?,?,?,?,?,?,?)').bind(id, x.kind, x.id, x.name, buf.length, type, n, Date.now()),
        env.DB.prepare('DELETE FROM settings WHERE k=?').bind('sale:' + id),
      ]);
      dropCache(); return;
    }
    if (!left) { await env.DB.prepare("INSERT OR REPLACE INTO settings(k,v) VALUES('sale_done',?)").bind(String(list.v)).run(); done = true; dropCache(); console.log('sale files: all in'); }
  } catch (e) { console.error('sale import', e && e.message); }
  finally { busy = false; }
}
