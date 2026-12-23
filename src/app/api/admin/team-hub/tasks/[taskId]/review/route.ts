import { z } from 'zod';
import { admin, body, json, fail, intParam } from '@/lib/api';
import { one, query } from '@/lib/db';
import { logTeam, notifyMember } from '@/lib/team-auth';

const schema = z.object({ decision: z.enum(['approve', 'revision', 'under_review']), feedback: z.string().trim().max(2000).nullish().transform((v) => v || null), internal_note: z.string().trim().max(2000).nullish().transform((v) => v || null) });
export const POST = admin(async (req, { params }) => {
  const tid = intParam(params.taskId); const d = await body(req, schema);
  const t = await one<any>('SELECT t.*, a.id AS account_id FROM registration_tasks t JOIN team_accounts a ON a.profile_id=t.assignee_id WHERE t.id=$1', [tid]); if (!t) return fail('Not found', 404);
  if (!['Under Review', 'Revision Required'].includes(t.status) && d.decision !== 'under_review') return fail('This task has not been submitted for review.', 409);
  const dv = await one<any>('SELECT id FROM team_deliverables WHERE task_id=$1 ORDER BY version DESC LIMIT 1', [tid]);
  if (d.decision === 'revision' && !d.feedback) return fail('Please write feedback so the member knows what to change.', 422, { fields: { feedback: 'Required' } });
  if (d.decision === 'approve') {
    await query("UPDATE registration_tasks SET status='Completed', percent=100, completed_at=now() WHERE id=$1", [tid]);
    if (dv) await query("UPDATE team_deliverables SET status='Approved', admin_feedback=$2, internal_note=coalesce($3,internal_note), reviewed_at=now() WHERE id=$1", [dv.id, d.feedback, d.internal_note]);
    await notifyMember(t.account_id, 'Deliverable approved', t.title, `/team/tasks/${tid}`, 'deliverable');
  } else if (d.decision === 'revision') {
    await query("UPDATE registration_tasks SET status='Revision Required', completed_at=NULL WHERE id=$1", [tid]);
    if (dv) await query("UPDATE team_deliverables SET status='Revision Requested', admin_feedback=$2, internal_note=coalesce($3,internal_note), reviewed_at=now() WHERE id=$1", [dv.id, d.feedback, d.internal_note]);
    await notifyMember(t.account_id, 'Revision requested', d.feedback, `/team/tasks/${tid}`, 'deliverable');
  } else if (dv) await query("UPDATE team_deliverables SET status='Under Review' WHERE id=$1", [dv.id]);
  const to = d.decision === 'approve' ? 'Completed' : d.decision === 'revision' ? 'Revision Required' : 'Under Review';
  await query(`INSERT INTO team_task_events(task_id,account_id,actor,kind,body,from_status,to_status) VALUES ($1,$2,'admin','feedback',$3,$4,$5)`, [tid, t.account_id, d.feedback, t.status, to]);
  await logTeam(t.account_id, 'admin', `review_${d.decision}`, t.title);
  return json({ ok: true, status: to });
});
