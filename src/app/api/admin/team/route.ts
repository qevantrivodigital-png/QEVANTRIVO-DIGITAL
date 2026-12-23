import { admin, body, json } from '@/lib/api';
import { query } from '@/lib/db';
import { teamSchema } from '@/lib/team-schema';
import { saveProfile } from '@/lib/team-admin';

export const GET = admin(async () => {
  const items = await query(`SELECT id, slug, full_name, job_title, department, is_leader, photo_id, published, sort_order, updated_at FROM team_profiles ORDER BY sort_order, id`);
  return json({ items });
});

export const POST = admin(async (req) => {
  const d = await body(req, teamSchema);
  const id = await saveProfile(null, d);
  return json({ id }, 201);
});
