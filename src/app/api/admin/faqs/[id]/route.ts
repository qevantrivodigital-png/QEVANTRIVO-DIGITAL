import { z } from 'zod';
import { admin, body, fail, intParam, json } from '@/lib/api';
import { one, query } from '@/lib/db';
import { faqSchema } from '@/lib/schemas';

export const PUT = admin(async (req, { params }) => {
  const id = intParam(params.id);
  const d = await body(req, faqSchema);
  const row = await one('UPDATE faqs SET question=$1,answer=$2,published=$3 WHERE id=$4 RETURNING *', [d.question, d.answer, d.published, id]);
  if (!row) return fail('Not found', 404);
  return json({ item: row });
});
export const PATCH = admin(async (req, { params }) => {
  const id = intParam(params.id);
  const d = await body(req, z.object({ move: z.enum(['up', 'down']).optional(), published: z.boolean().optional() }));
  if (d.published !== undefined) await query('UPDATE faqs SET published=$1 WHERE id=$2', [d.published, id]);
  if (d.move) {
    const rows = await query<{ id: number }>('SELECT id FROM faqs ORDER BY sort_order, id');
    const i = rows.findIndex((r) => r.id === id); const j = d.move === 'up' ? i - 1 : i + 1;
    if (i >= 0 && j >= 0 && j < rows.length) {
      const ids = rows.map((r) => r.id); [ids[i], ids[j]] = [ids[j], ids[i]];
      for (const [n, rid] of ids.entries()) await query('UPDATE faqs SET sort_order=$1 WHERE id=$2', [n, rid]);
    }
  }
  return json({ ok: true });
});
export const DELETE = admin(async (_r, { params }) => { await query('DELETE FROM faqs WHERE id=$1', [intParam(params.id)]); return json({ ok: true }); });
