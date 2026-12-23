import { z } from 'zod';
import { admin, body, json, fail, intParam } from '@/lib/api';
import { one, query, logActivity } from '@/lib/db';
const schema = z.object({ action: z.enum(['publish', 'discard', 'edit']), body: z.string().trim().min(10).max(2000).optional() });
/** Summaries stay private drafts until an administrator reviews and publishes them. */
export const PATCH = admin(async (req, { params }) => {
  const id = intParam(params.id); const d = await body(req, schema);
  const s = await one<any>('SELECT s.*, r.account_id, sp.title FROM project_summaries s JOIN showcase_registrations r ON r.id=s.registration_id JOIN showcase_projects sp ON sp.id=r.project_id WHERE s.id=$1', [id]); if (!s) return fail('Not found', 404);
  if (s.status !== 'Draft' && d.action !== 'discard') return fail('Only drafts can be edited or published.', 409);
  if (d.action === 'edit') { if (!d.body) return fail('Write the summary text.', 422); await query('UPDATE project_summaries SET body=$2 WHERE id=$1', [id, d.body]); }
  else if (d.action === 'discard') await query("UPDATE project_summaries SET status='Discarded' WHERE id=$1", [id]);
  else {
    if (d.body) await query('UPDATE project_summaries SET body=$2 WHERE id=$1', [id, d.body]);
    await query("UPDATE project_summaries SET status='Published', published_at=now() WHERE id=$1", [id]);
    await query("UPDATE project_summaries SET status='Discarded' WHERE registration_id=$1 AND status='Published' AND id<>$2", [s.registration_id, id]);
    await query('INSERT INTO client_notifications(account_id,title,body,link) VALUES ($1,$2,$3,$4)', [s.account_id, 'Project progress updated', `A new progress update is available for ${s.title}.`, `/account/projects/${s.registration_id}`]);
  }
  await logActivity(`Progress summary #${id} ${d.action}${d.action === 'publish' ? 'ed' : d.action === 'edit' ? 'ed' : 'ed'} by admin`); return json({ ok: true });
});
