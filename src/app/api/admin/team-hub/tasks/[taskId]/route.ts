import { z } from 'zod';
import { admin, body, json, fail, intParam } from '@/lib/api';
import { one, query } from '@/lib/db';
import { logTeam, notifyMember } from '@/lib/team-auth';

const schema = z.object({
  title: z.string().trim().min(2).max(160).optional(), description: z.string().trim().max(3000).nullish().optional(), due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullish().optional(),
  priority: z.enum(['Low', 'Medium', 'High', 'Urgent']).optional(), estimated_hours: z.number().min(0).max(1000).nullish().optional(), admin_instructions: z.string().trim().max(3000).nullish().optional(),
  reassign_to: z.number().int().positive().optional(),
});
export const PUT = admin(async (req, { params }) => {
  const tid = intParam(params.taskId); const d = await body(req, schema);
  const t = await one<any>('SELECT t.*, a.id AS account_id FROM registration_tasks t LEFT JOIN team_accounts a ON a.profile_id=t.assignee_id WHERE t.id=$1', [tid]); if (!t) return fail('Not found', 404);
  await query(`UPDATE registration_tasks SET title=coalesce($2,title), description=CASE WHEN $3::boolean THEN $4 ELSE description END, due_date=CASE WHEN $5::boolean THEN $6::date ELSE due_date END, priority=coalesce($7,priority),
    estimated_hours=CASE WHEN $8::boolean THEN $9 ELSE estimated_hours END, admin_instructions=CASE WHEN $10::boolean THEN $11 ELSE admin_instructions END WHERE id=$1`,
    [tid, d.title ?? null, 'description' in d, d.description || null, 'due_date' in d, d.due_date || null, d.priority ?? null, 'estimated_hours' in d, d.estimated_hours ?? null, 'admin_instructions' in d, d.admin_instructions || null]);
  if (d.reassign_to && d.reassign_to !== t.account_id) {
    const n = await one<any>("SELECT id, profile_id FROM team_accounts WHERE id=$1 AND status='Approved' AND NOT archived", [d.reassign_to]); if (!n) return fail('The new assignee must be an approved member.', 409);
    await query("UPDATE registration_tasks SET assignee_id=$2, status='Pending', percent=0, assigned_at=now(), accepted_at=NULL, started_at=NULL, submitted_at=NULL, completed_at=NULL WHERE id=$1", [tid, n.profile_id]);
    await query(`INSERT INTO team_task_events(task_id,account_id,actor,kind,body,to_status) VALUES ($1,$2,'admin','assigned','Reassigned','Pending')`, [tid, n.id]);
    if (t.account_id) await notifyMember(t.account_id, 'Task reassigned', `"${t.title}" was reassigned to someone else.`, '/team/tasks', 'task');
    await notifyMember(n.id, 'New task assigned', t.title, `/team/tasks/${tid}`, 'task');
  } else if (t.account_id) await notifyMember(t.account_id, 'Task updated', d.title ?? t.title, `/team/tasks/${tid}`, 'task');
  await logTeam(t.account_id, 'admin', 'task_updated', t.title);
  return json({ ok: true });
});
export const DELETE = admin(async (_req, { params }) => {
  const tid = intParam(params.taskId);
  const t = await one<any>('SELECT t.title, a.id AS account_id FROM registration_tasks t LEFT JOIN team_accounts a ON a.profile_id=t.assignee_id WHERE t.id=$1', [tid]); if (!t) return fail('Not found', 404);
  await query('DELETE FROM team_files WHERE task_id=$1', [tid]); await query('DELETE FROM registration_tasks WHERE id=$1', [tid]);
  if (t.account_id) { await notifyMember(t.account_id, 'Task removed', t.title, '/team/tasks', 'task'); await logTeam(t.account_id, 'admin', 'task_deleted', t.title); }
  return json({ ok: true });
});
