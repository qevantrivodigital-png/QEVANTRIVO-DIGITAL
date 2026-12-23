import { z } from 'zod';
import { account } from '@/lib/account-api';
import { body, fail, intParam, json } from '@/lib/api';
import { one, query } from '@/lib/db';
import { hit } from '@/lib/ratelimit';

// Ownership is enforced in SQL (account_id from the verified session) on every query; internal notes are never selected.
export const GET = account(async (_r, { client, params }) => {
  const id = intParam(params.id);
  const reg = await one(`SELECT r.id, r.reference, r.status, r.name, r.phone, r.business_name, r.requirements, r.extra_features, r.timeline, r.budget, r.message, r.created_at, p.title AS project_title, p.slug AS project_slug,
                           (SELECT status FROM showcase_reviews v WHERE v.registration_id=r.id) AS review_status
                         FROM showcase_registrations r JOIN showcase_projects p ON p.id=r.project_id WHERE r.id=$1 AND r.account_id=$2`, [id, client.id]);
  if (!reg) return fail('Not found', 404);
  const history = await query(`SELECT id, kind, status, message, actor, created_at FROM registration_history WHERE registration_id=$1 ORDER BY created_at DESC`, [id]);
  return json({ item: reg, history });
});

export const POST = account(async (req, { client, params }) => {
  const id = intParam(params.id);
  const d = await body(req, z.discriminatedUnion('action', [z.object({ action: z.literal('update'), message: z.string().trim().min(5, 'Please write at least 5 characters.').max(2000) }), z.object({ action: z.literal('cancel') })]));
  const reg = await one<{ status: string; reference: string }>('SELECT status, reference FROM showcase_registrations WHERE id=$1 AND account_id=$2', [id, client.id]);
  if (!reg) return fail('Not found', 404);
  if (d.action === 'cancel') {
    if (reg.status !== 'Pending') return fail('Only pending registrations can be cancelled.', 409);
    await query(`UPDATE showcase_registrations SET status='Cancelled', updated_at=now() WHERE id=$1 AND account_id=$2 AND status='Pending'`, [id, client.id]);
    await query(`INSERT INTO registration_history(registration_id, kind, status, actor) VALUES ($1,'status','Cancelled','Client')`, [id]);
    await query(`INSERT INTO notifications(title, body, link) VALUES ($1,$2,$3)`, ['Registration cancelled', `${reg.reference} was cancelled by the client.`, '/admin/registrations']);
    return json({ ok: true });
  }
  if (['Cancelled', 'Rejected', 'Completed'].includes(reg.status)) return fail('This registration is closed.', 409);
  if (!(await hit(`regupd:${client.id}`, 10, 3600)).allowed) return fail('Too many updates. Please try again later.', 429);
  await query(`INSERT INTO registration_history(registration_id, kind, message, actor) VALUES ($1,'client_update',$2,'Client')`, [id, d.message]);
  await query(`INSERT INTO notifications(title, body, link) VALUES ($1,$2,$3)`, ['Client added requirements', `${reg.reference} has a new update from the client.`, '/admin/registrations']);
  return json({ ok: true }, 201);
});
