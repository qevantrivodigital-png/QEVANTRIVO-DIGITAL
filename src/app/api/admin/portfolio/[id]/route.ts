import { z } from 'zod';
import { admin, body, fail, intParam, json } from '@/lib/api';
import { one, query, logActivity } from '@/lib/db';
import { portfolioSchema } from '@/lib/schemas';

export const PUT = admin(async (req, { params }) => {
  const id = intParam(params.id);
  const d = await body(req, portfolioSchema);
  const row = await one(
    `UPDATE portfolio SET title=$1,service_slug=$2,description=$3,image_id=$4,link_url=$5,published=$6 WHERE id=$7 RETURNING *`,
    [d.title, d.service_slug, d.description, d.image_id ?? null, d.link_url, d.published, id]);
  if (!row) return fail('Not found', 404);
  return json({ item: row });
});

export const PATCH = admin(async (req, { params }) => {
  const id = intParam(params.id);
  const d = await body(req, z.object({ move: z.enum(['up', 'down']).optional(), published: z.boolean().optional() }));
  if (d.published !== undefined) await query('UPDATE portfolio SET published=$1 WHERE id=$2', [d.published, id]);
  if (d.move) {
    const rows = await query<{ id: number }>('SELECT id FROM portfolio ORDER BY sort_order, id');
    const i = rows.findIndex((r) => r.id === id); const j = d.move === 'up' ? i - 1 : i + 1;
    if (i >= 0 && j >= 0 && j < rows.length) {
      const ids = rows.map((r) => r.id); [ids[i], ids[j]] = [ids[j], ids[i]];
      for (const [n, rid] of ids.entries()) await query('UPDATE portfolio SET sort_order=$1 WHERE id=$2', [n, rid]);
    }
  }
  return json({ ok: true });
});

export const DELETE = admin(async (_r, { params }) => {
  const id = intParam(params.id);
  const row = await one<{ image_id: string | null }>('DELETE FROM portfolio WHERE id=$1 RETURNING image_id', [id]);
  if (row?.image_id) await query('DELETE FROM media WHERE id=$1 AND NOT EXISTS (SELECT 1 FROM portfolio WHERE image_id=$1)', [row.image_id]);
  await logActivity(`Portfolio project #${id} deleted`);
  return json({ ok: true });
});
