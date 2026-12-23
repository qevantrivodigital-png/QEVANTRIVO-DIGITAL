import { z } from 'zod';
import { admin, body, fail, intParam, json } from '@/lib/api';
import { query, one, logActivity } from '@/lib/db';
import { REG_STATUSES } from '@/lib/showcase-schema';
import { notifyClient } from '@/lib/portal';

export const GET = admin(async (_r, { params }) => {
  const id = intParam(params.id);
  const [reg, notes, history] = await Promise.all([
    one(`SELECT r.*, p.title AS project_title, p.slug AS project_slug, t.full_name AS assigned_name FROM showcase_registrations r JOIN showcase_projects p ON p.id=r.project_id LEFT JOIN team_profiles t ON t.id=r.assigned_to WHERE r.id=$1`, [id]),
    query('SELECT id, body, author, created_at FROM registration_notes WHERE registration_id=$1 ORDER BY created_at DESC', [id]),
    query('SELECT id, kind, status, message, actor, created_at FROM registration_history WHERE registration_id=$1 ORDER BY created_at DESC', [id]),
  ]);
  return reg ? json({ item: reg, notes, history }) : fail('Not found', 404);
});

export const PATCH = admin(async (req, { params, admin: me }) => {
  const id = intParam(params.id);
  const d = await body(req, z.object({ status: z.enum(REG_STATUSES).optional(), assigned_to: z.number().int().positive().nullable().optional(), message: z.string().trim().max(2000).optional() }));
  const cur = await one<{ status: string; reference: string; account_id: number }>('SELECT status, reference, account_id FROM showcase_registrations WHERE id=$1', [id]);
  if (!cur) return fail('Not found', 404);
  if (d.status !== undefined || d.assigned_to !== undefined) {
    await query('UPDATE showcase_registrations SET status=coalesce($1,status), assigned_to = CASE WHEN $2::boolean THEN $3 ELSE assigned_to END, updated_at=now() WHERE id=$4',
      [d.status ?? null, d.assigned_to !== undefined, d.assigned_to ?? null, id]);
  }
  if (d.status && d.status !== cur.status) {
    await query(`INSERT INTO registration_history(registration_id, kind, status, message, actor) VALUES ($1,'status',$2,$3,$4)`, [id, d.status, d.message || null, me.name || 'Admin']);
    await logActivity(`Registration ${cur.reference}: ${cur.status} → ${d.status}`);
    await notifyClient(cur.account_id, 'Project status updated', `${cur.reference} is now "${d.status}".`, `/account/projects/${id}`);
  } else if (d.message) {
    await query(`INSERT INTO registration_history(registration_id, kind, message, actor) VALUES ($1,'admin_message',$2,$3)`, [id, d.message, me.name || 'Admin']);
    await notifyClient(cur.account_id, 'New message from the team', d.message.slice(0, 120), `/account/projects/${id}`);
  }
  return json({ ok: true });
});

export const POST = admin(async (req, { params, admin: me }) => {
  const id = intParam(params.id);
  const d = await body(req, z.object({ note: z.string().trim().min(1, 'Note is empty.').max(3000) }));
  await query('INSERT INTO registration_notes(registration_id, body, author) VALUES ($1,$2,$3)', [id, d.note, me.name || 'Admin']);
  return json({ ok: true }, 201);
});
