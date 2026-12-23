import { admin, json } from '@/lib/api';
import { query } from '@/lib/db';

const SENSITIVE = /pass|secret|token|api_?key|authorization|cookie|hash/i;
const redact = (v: any, d = 0): any => d > 6 ? '…' : Array.isArray(v) ? v.slice(0, 50).map((x) => redact(x, d + 1)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, SENSITIVE.test(k) ? '[hidden]' : redact(x, d + 1)])) : typeof v === 'string' && v.length > 600 ? v.slice(0, 600) + '…' : v;

/** Website change history: who changed what, when, with previous and new values (secrets are redacted on output as a second safety net). */
export const GET = admin(async (req) => {
  const sp = req.nextUrl.searchParams; const size = 25; const page = Math.max(1, Number(sp.get('page')) || 1);
  const w: string[] = []; const p: any[] = [];
  const resource = sp.get('resource'); if (resource && /^[a-z_]{2,30}$/.test(resource)) { p.push(resource); w.push(`resource=$${p.length}`); }
  const who = (sp.get('admin') ?? '').trim().slice(0, 80); if (who) { p.push(`%${who.replace(/[%_]/g, '')}%`); w.push(`admin_email ILIKE $${p.length}`); }
  const W = w.length ? 'WHERE ' + w.join(' AND ') : '';
  const [rows, c, res] = await Promise.all([
    query<any>(`SELECT id, admin_email, action, resource, resource_id, prev, next, created_at FROM cms_changes ${W} ORDER BY id DESC LIMIT ${size} OFFSET ${(page - 1) * size}`, p),
    query<any>(`SELECT count(*)::int AS n FROM cms_changes ${W}`, p), query<any>(`SELECT DISTINCT resource FROM cms_changes ORDER BY 1`),
  ]);
  return json({ items: rows.map((r) => ({ ...r, prev: redact(r.prev), next: redact(r.next) })), total: c[0].n, page, pageSize: size, resources: res.map((r) => r.resource) });
});
