import { account } from '@/lib/account-api';
import { body, fail, json } from '@/lib/api';
import { one, query } from '@/lib/db';
import { reviewSchema } from '@/lib/showcase-schema';

// Eligibility is decided on the server: the registration must belong to the signed-in client and be Completed. One review per registration.
export const POST = account(async (req, { client }) => {
  const d = await body(req, reviewSchema);
  const reg = await one<{ project_id: number; name: string }>(`SELECT project_id, name FROM showcase_registrations WHERE id=$1 AND account_id=$2 AND status='Completed'`, [d.registration_id, client.id]);
  if (!reg) return fail('You can review a project once your registration has been completed.', 403);
  try {
    await query(`INSERT INTO showcase_reviews(project_id, registration_id, account_id, rating, title, body, display_name) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [reg.project_id, d.registration_id, client.id, d.rating, d.title, d.body, reg.name.split(/\s+/).map((w, i) => (i === 0 ? w : w[0] + '.')).join(' ').slice(0, 80)]);
  } catch (e: any) { if (e?.code === '23505') return fail('You have already reviewed this project.', 409); throw e; }
  await query(`INSERT INTO notifications(title, body, link) VALUES ($1,$2,$3)`, ['New review awaiting approval', 'A client submitted a project review.', '/admin/reviews']);
  return json({ ok: true }, 201);
});
