import { z } from 'zod';
import { admin, body, fail, json } from '@/lib/api';
import { one, query } from '@/lib/db';
import { audit } from '@/lib/cms';
import { entrySchema } from '@/lib/ai-knowledge';
import { intParam } from '@/lib/api';

export const PATCH = admin(async (req, { params, admin: me }) => {
  const id = intParam(params.id); const cur = await one<any>('SELECT * FROM ai_knowledge WHERE id=$1', [id]); if (!cur) return fail('Not found', 404);
  if (cur.auto) { // synced records: only visibility can be changed (content always mirrors the website)
    const d = await body(req, z.object({ enabled: z.boolean() }));
    await query('UPDATE ai_knowledge SET enabled=$2, updated_at=now() WHERE id=$1', [id, d.enabled]);
    await audit(me.email, d.enabled ? 'AI Knowledge Enabled' : 'AI Knowledge Disabled', 'ai_knowledge', String(id), { enabled: cur.enabled }, { enabled: d.enabled });
    return json({ ok: true });
  }
  const d = await body(req, entrySchema);
  await query('UPDATE ai_knowledge SET kind=$2, title=$3, content=$4, enabled=$5, updated_at=now() WHERE id=$1', [id, d.kind, d.title, d.content, d.enabled]);
  await audit(me.email, 'AI Knowledge Updated', 'ai_knowledge', String(id), { title: cur.title, enabled: cur.enabled }, { title: d.title, enabled: d.enabled });
  return json({ ok: true });
});
export const DELETE = admin(async (_req, { params, admin: me }) => {
  const id = intParam(params.id); const cur = await one<any>('SELECT * FROM ai_knowledge WHERE id=$1', [id]); if (!cur) return fail('Not found', 404);
  if (cur.auto) return fail('Synced records mirror the website and come back on the next sync. Disable it instead, or unpublish the source content.', 409);
  await query('DELETE FROM ai_knowledge WHERE id=$1', [id]);
  await audit(me.email, 'AI Knowledge Deleted', 'ai_knowledge', String(id), { title: cur.title }, undefined);
  return json({ ok: true });
});
