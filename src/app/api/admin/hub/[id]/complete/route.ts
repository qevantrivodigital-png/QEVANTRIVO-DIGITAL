import { admin, fail, intParam, json } from '@/lib/api';
import { one, query, logActivity } from '@/lib/db';
import { addActivity, hubForAdmin, notifyClient } from '@/lib/hub';

/** Marks the project Completed, only after every milestone is client-approved. This is what releases the final files. */
export const POST = admin(async (_r, { params }) => {
  const id = intParam(params.id);
  const reg = await one<{ account_id: number; reference: string; status: string }>('SELECT account_id, reference, status FROM showcase_registrations WHERE id=$1', [id]);
  if (!reg) return fail('Not found', 404);
  if (reg.status === 'Completed') return fail('Already completed.', 409);
  const h = await hubForAdmin(id);
  if (!h.ready_to_complete) return fail(h.progress.total === 0 ? 'Add milestones first.' : `All milestones must be approved by the client first (${h.progress.approved}/${h.progress.total} approved).`, 409);
  await query(`UPDATE showcase_registrations SET status='Completed', updated_at=now() WHERE id=$1`, [id]);
  await query(`INSERT INTO registration_history(registration_id,kind,status,message,actor) VALUES ($1,'status','Completed','Project completed after final approval.','admin')`, [id]).catch(() => {});
  await addActivity(id, 'completed', 'Project completed', h.final_files.length ? 'Your final files are now available to download.' : 'All milestones were approved.', 'team');
  await notifyClient(reg.account_id, 'Your project is complete', h.final_files.length ? 'Your final files are ready to download.' : 'All milestones have been approved.', `/account/projects/${id}?tab=deliverables`);
  await logActivity(`Project ${reg.reference} completed`);
  return json({ ok: true, final_files: h.final_files.length });
});
