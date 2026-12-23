import { z } from 'zod';
import { admin, body, fail, intParam, json } from '@/lib/api';
import { query, logActivity } from '@/lib/db';
import { teamSchema } from '@/lib/team-schema';
import { deleteProfile, getProfileForEdit, saveProfile } from '@/lib/team-admin';

export const GET = admin(async (_r, { params }) => {
  const item = await getProfileForEdit(intParam(params.id));
  return item ? json({ item }) : fail('Not found', 404);
});

export const PUT = admin(async (req, { params }) => {
  const id = intParam(params.id);
  const d = await body(req, teamSchema);
  await saveProfile(id, d);
  return json({ id });
});

export const PATCH = admin(async (req, { params }) => {
  const id = intParam(params.id);
  const d = await body(req, z.object({ move: z.enum(['up', 'down']).optional(), published: z.boolean().optional() }));
  if (d.published !== undefined) {
    const r = await query<{ full_name: string }>('UPDATE team_profiles SET published=$1, updated_at=now() WHERE id=$2 RETURNING full_name', [d.published, id]);
    if (r[0]) await logActivity(`Team member ${r[0].full_name} ${d.published ? 'published' : 'unpublished'}`);
  }
  if (d.move) {
    const rows = await query<{ id: number }>('SELECT id FROM team_profiles ORDER BY sort_order, id');
    const i = rows.findIndex((r) => r.id === id); const j = d.move === 'up' ? i - 1 : i + 1;
    if (i >= 0 && j >= 0 && j < rows.length) {
      const ids = rows.map((r) => r.id); [ids[i], ids[j]] = [ids[j], ids[i]];
      for (const [n, rid] of ids.entries()) await query('UPDATE team_profiles SET sort_order=$1 WHERE id=$2', [n, rid]);
    }
  }
  return json({ ok: true });
});

export const DELETE = admin(async (_r, { params }) => { await deleteProfile(intParam(params.id)); return json({ ok: true }); });
