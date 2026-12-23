import { z, ZodError } from 'zod';
import { admin, json, fail, intParam } from '@/lib/api';
import { one, query } from '@/lib/db';
import { storeTeamFile } from '@/lib/team-portal';
import { logTeam, notifyMember } from '@/lib/team-auth';
import { logActivity } from '@/lib/db';

const schema = z.object({
  registration_id: z.coerce.number().int().positive('Choose a project.'), title: z.string().trim().min(2, 'Title is required.').max(160),
  description: z.string().trim().max(3000).nullish().transform((v) => v || null), due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a due date.').nullish().transform((v) => v || null),
  priority: z.enum(['Low', 'Medium', 'High', 'Urgent']).default('Medium'), estimated_hours: z.coerce.number().min(0).max(1000).nullish().transform((v) => v ?? null),
  admin_instructions: z.string().trim().max(3000).nullish().transform((v) => v || null),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullish().transform((v) => v || null),
  completion_requirements: z.string().trim().max(2000).nullish().transform((v) => v || null),
  required_skills: z.union([z.string(), z.array(z.string())]).nullish().transform((v) => (Array.isArray(v) ? v : (v || '').split(',')).map((x) => x.trim()).filter(Boolean).slice(0, 20)),
  depends_on: z.union([z.string(), z.array(z.coerce.number())]).nullish().transform((v) => (Array.isArray(v) ? v : (v || '').split(',')).map((x) => Number(x)).filter((n) => Number.isInteger(n) && n > 0).slice(0, 10)),
  ai_recommended: z.union([z.boolean(), z.string()]).nullish().transform((v) => v === true || v === 'true'),
});
/** Create + assign a task. multipart (fields + optional files[]) or JSON. */
export const POST = admin(async (req, { params }) => {
  const id = intParam(params.id);
  const a = await one<any>('SELECT id, profile_id, status FROM team_accounts WHERE id=$1 AND NOT archived', [id]); if (!a) return fail('Member not found', 404);
  if (a.status !== 'Approved') return fail('Tasks can only be assigned to approved members.', 409);
  let raw: any; let files: File[] = [];
  if ((req.headers.get('content-type') || '').includes('multipart/form-data')) {
    const fd = await req.formData(); raw = Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === 'string')); files = fd.getAll('files').filter((f): f is File => f instanceof File && f.size > 0);
  } else raw = await req.json().catch(() => null);
  const d = schema.parse(raw); if (files.length > 5) return fail('Attach at most 5 files.', 422);
  if (!(await one('SELECT 1 AS x FROM showcase_registrations WHERE id=$1', [d.registration_id]))) return fail('Project not found.', 404);
  const t = await one<any>(`INSERT INTO registration_tasks(registration_id,title,description,assignee_id,due_date,status,priority,estimated_hours,admin_instructions,assigned_at,start_date,completion_requirements,required_skills) VALUES ($1,$2,$3,$4,$5,'Pending',$6,$7,$8,now(),$9,$10,$11) RETURNING id`,
    [d.registration_id, d.title, d.description, a.profile_id, d.due_date, d.priority, d.estimated_hours, d.admin_instructions, d.start_date, d.completion_requirements, d.required_skills]);
  if (d.depends_on.length) {
    const ok = await query<any>('SELECT id FROM registration_tasks WHERE id = ANY($1::int[]) AND registration_id=$2', [d.depends_on, d.registration_id]);
    for (const o of ok) await query('INSERT INTO task_dependencies(task_id, depends_on_task_id) VALUES ($1,$2) ON CONFLICT DO NOTHING', [t.id, o.id]);
    if (ok.length !== d.depends_on.length) { await query('DELETE FROM registration_tasks WHERE id=$1', [t.id]); throw new ZodError([{ code: 'custom', path: ['depends_on'], message: 'Dependencies must be tasks of the same project.' }]); }
  }
  if (d.start_date && d.due_date && d.start_date > d.due_date) { await query('DELETE FROM registration_tasks WHERE id=$1', [t.id]); return fail('Start date must be before the due date.', 422, { fields: { start_date: 'Must be before the due date.' } }); }
  const errs: string[] = [];
  for (const f of files) { const r = await storeTeamFile({ file: f, accountId: id, registrationId: d.registration_id, taskId: t.id, by: 'admin' }); if ('error' in r) errs.push(r.error); }
  await query(`INSERT INTO team_task_events(task_id,account_id,actor,kind,body,to_status) VALUES ($1,$2,'admin','assigned',$3,'Pending')`, [t.id, id, d.title]);
  await notifyMember(id, 'New task assigned', d.title, `/team/tasks/${t.id}`, 'task'); await logTeam(id, 'admin', 'task_assigned', d.title); await logActivity(`Task "${d.title}" assigned to member #${id} by admin${d.ai_recommended ? ' (following an AI recommendation, approved by admin)' : ''}`);
  return json({ ok: true, id: t.id, file_errors: errs }, 201);
});
