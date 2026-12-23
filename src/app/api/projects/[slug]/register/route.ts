import crypto from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { account } from '@/lib/account-api';
import { body, fail, json } from '@/lib/api';
import { one, query } from '@/lib/db';
import { hit } from '@/lib/ratelimit';
import { registrationSchema } from '@/lib/showcase-schema';

const ref = () => 'QV-' + Array.from(crypto.randomBytes(6)).map((b) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join('');

export const POST = account(async (req, { client, params }) => {
  if (!(await hit(`reg:${client.id}`, 5, 3600)).allowed) return fail('You have submitted several registrations recently. Please try again later.', 429);
  const d = await body(req, registrationSchema);
  const project = await one<{ id: number; title: string }>(`SELECT id, title FROM showcase_projects WHERE slug=$1 AND status='published'`, [params.slug]);
  if (!project) return fail('This project is not available for registration.', 404);
  if (d.file_ids.length) {
    const own = await query('SELECT media_id FROM client_uploads WHERE account_id=$1 AND media_id = ANY($2::uuid[])', [client.id, d.file_ids]);
    if (own.length !== new Set(d.file_ids).size) return fail('One of the uploaded files is not valid.', 422);
  }
  const reference = ref();
  try {
    const row = await one<{ id: number }>(
      `INSERT INTO showcase_registrations(reference, project_id, account_id, name, email, phone, business_name, requirements, extra_features, timeline, budget, message, file_ids, consent)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,TRUE) RETURNING id`,
      [reference, project.id, client.id, d.name, client.email, d.phone, d.business_name, d.requirements, d.extra_features, d.timeline, d.budget, d.message, d.file_ids]); // email always comes from the verified Google account
    await query(`INSERT INTO registration_history(registration_id, kind, status, actor) VALUES ($1,'status','Pending','System')`, [row!.id]);
    await query(`INSERT INTO notifications(title, body, link) VALUES ($1,$2,$3)`, ['New project registration', `${d.name} registered for "${project.title}" (${reference}).`, '/admin/registrations']);
    revalidatePath('/projects');
    return json({ reference }, 201);
  } catch (e: any) {
    if (e?.code === '23505') return fail('You already have an active registration for this project. You can track it in your dashboard.', 409);
    throw e;
  }
});
