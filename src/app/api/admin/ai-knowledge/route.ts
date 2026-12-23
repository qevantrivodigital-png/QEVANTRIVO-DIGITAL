import { admin, body, json } from '@/lib/api';
import { one, query } from '@/lib/db';
import { audit } from '@/lib/cms';
import { KINDS, entrySchema } from '@/lib/ai-knowledge';

export const GET = admin(async (req) => {
  const u = new URL(req.url); const kind = u.searchParams.get('kind'); const q = (u.searchParams.get('q') || '').trim().slice(0, 80);
  const w: string[] = []; const p: any[] = [];
  if (kind && (KINDS as readonly string[]).includes(kind)) { p.push(kind); w.push(`kind=$${p.length}`); }
  if (q) { p.push(`%${q.replace(/[%_]/g, '')}%`); w.push(`(title ILIKE $${p.length} OR content ILIKE $${p.length})`); }
  const items = await query(`SELECT id, kind, source_key, title, content, enabled, auto, updated_at, synced_at FROM ai_knowledge ${w.length ? 'WHERE ' + w.join(' AND ') : ''} ORDER BY kind, title LIMIT 500`, p);
  const counts = await query(`SELECT kind, count(*)::int AS total, count(*) FILTER (WHERE enabled)::int AS enabled FROM ai_knowledge GROUP BY kind ORDER BY kind`);
  const last = await one(`SELECT id, started_at, finished_at, status, trigger, added, updated, removed, failed FROM ai_sync_log ORDER BY id DESC LIMIT 1`);
  return json({ items, counts, last });
});
export const POST = admin(async (req, { admin: me }) => {
  const d = await body(req, entrySchema);
  const row = await one<any>(`INSERT INTO ai_knowledge(kind,title,content,enabled,auto,created_by) VALUES ($1,$2,$3,$4,false,$5) RETURNING id`, [d.kind, d.title, d.content, d.enabled, me.email]);
  await audit(me.email, 'AI Knowledge Added', 'ai_knowledge', String(row.id), undefined, { kind: d.kind, title: d.title });
  return json({ id: row.id }, 201);
});
