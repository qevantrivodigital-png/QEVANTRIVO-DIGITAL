import { z } from 'zod';
import { admin, body, fail, intParam, json } from '@/lib/api';
import { one, query, logActivity } from '@/lib/db';

export const GET = admin(async (_r, { params }) => {
  const id = intParam(params.id);
  const reg = await one<any>(`SELECT r.id, r.reference, r.status, r.account_id, r.name, r.email, r.assigned_to, p.title AS project_title, t.full_name AS assigned_name FROM showcase_registrations r JOIN showcase_projects p ON p.id=r.project_id LEFT JOIN team_profiles t ON t.id=r.assigned_to WHERE r.id=$1`, [id]);
  if (!reg) return fail('Not found', 404);
  const [details, milestones, tasks, files, messages, team] = await Promise.all([
    one('SELECT start_date, due_date, objectives, tech_stack, deployment, budget_note FROM registration_details WHERE registration_id=$1', [id]),
    query('SELECT id, title, description, position, status, due_date FROM registration_milestones WHERE registration_id=$1 ORDER BY position, id', [id]),
    query('SELECT id, title, description, assignee_id, due_date, status, percent FROM registration_tasks WHERE registration_id=$1 ORDER BY created_at DESC', [id]),
    query('SELECT id, name, kind, mime, size, uploaded_by, created_at FROM registration_files WHERE registration_id=$1 ORDER BY created_at DESC', [id]),
    query(`SELECT id, sender, sender_name, body, created_at, file_id FROM portal_messages WHERE registration_id=$1 ORDER BY created_at ASC LIMIT 300`, [id]),
    query('SELECT id, full_name FROM team_profiles ORDER BY full_name'),
  ]);
  await query(`UPDATE portal_messages SET read_by_admin=TRUE WHERE registration_id=$1 AND sender='client' AND NOT read_by_admin`, [id]);
  return json({ reg, details, milestones, tasks, files, messages, team });
});

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal('').transform(() => undefined));
const txt = (n: number) => z.string().trim().max(n).optional().transform((v) => v || null);
export const PUT = admin(async (req, { params }) => {
  const id = intParam(params.id);
  const d = await body(req, z.object({ start_date: date, due_date: date, objectives: txt(3000), tech_stack: txt(500), deployment: txt(300), budget_note: txt(300) }));
  if (!(await one('SELECT 1 AS x FROM showcase_registrations WHERE id=$1', [id]))) return fail('Not found', 404);
  await query(`INSERT INTO registration_details(registration_id,start_date,due_date,objectives,tech_stack,deployment,budget_note,updated_at) VALUES ($1,$2,$3,$4,$5,$6,$7,now())
    ON CONFLICT (registration_id) DO UPDATE SET start_date=EXCLUDED.start_date, due_date=EXCLUDED.due_date, objectives=EXCLUDED.objectives, tech_stack=EXCLUDED.tech_stack, deployment=EXCLUDED.deployment, budget_note=EXCLUDED.budget_note, updated_at=now()`,
    [id, d.start_date ?? null, d.due_date ?? null, d.objectives, d.tech_stack, d.deployment, d.budget_note]);
  await logActivity(`Portal details updated for registration #${id}`);
  return json({ ok: true });
});
