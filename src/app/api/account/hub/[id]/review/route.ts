import { z } from 'zod';
import { account } from '@/lib/account-api';
import { body, fail, intParam, json } from '@/lib/api';
import { one, query, tx } from '@/lib/db';
import { hit } from '@/lib/ratelimit';
import { ownedReg, notifyAdmin } from '@/lib/portal';
import { addActivity } from '@/lib/hub';

const schema = z.object({ deliverable_id: z.number().int().positive(), decision: z.enum(['approve', 'revise']), comment: z.string().trim().max(2000).optional().transform((v) => v || null) });

/** Client approves or requests changes on the latest submitted deliverable of their own project. */
export const POST = account(async (req, { client, params }) => {
  const id = intParam(params.id); const reg = await ownedReg(id, client.id); if (!reg) return fail('Not found', 404);
  if (!(await hit(`review:${client.id}`, 60, 3600)).allowed) return fail('Too many actions. Please try again later.', 429);
  const d = await body(req, schema);
  if (d.decision === 'revise' && (!d.comment || d.comment.length < 5)) return fail('Please describe the changes you would like (at least 5 characters).', 422);
  if (reg.status === 'Completed') return fail('This project is already completed.', 409);
  const out = await tx(async (q) => {
    const del = (await q<any>(`SELECT d.id, d.milestone_id, d.version, d.status, m.title AS ms_title FROM milestone_deliverables d JOIN registration_milestones m ON m.id=d.milestone_id
      WHERE d.id=$1 AND d.registration_id=$2 FOR UPDATE OF d`, [d.deliverable_id, id]))[0];
    if (!del) return { err: 'Deliverable not found.', status: 404 };
    const latest = (await q<{ v: number }>('SELECT max(version) AS v FROM milestone_deliverables WHERE milestone_id=$1', [del.milestone_id]))[0].v;
    if (del.status !== 'Submitted' || del.version !== latest) return { err: 'This deliverable has already been reviewed or replaced by a newer version.', status: 409 };
    if (d.decision === 'approve') {
      await q(`UPDATE milestone_deliverables SET status='Approved', reviewed_at=now(), review_comment=$2 WHERE id=$1`, [del.id, d.comment]);
      await q(`UPDATE registration_milestones SET review_status='Approved', status='Done', approved_at=now(), completed_at=coalesce(completed_at, now()) WHERE id=$1`, [del.milestone_id]);
    } else {
      await q(`UPDATE milestone_deliverables SET status='Revision Requested', reviewed_at=now(), review_comment=$2 WHERE id=$1`, [del.id, d.comment]);
      await q(`UPDATE registration_milestones SET review_status='Revision Requested', status='In Progress', completed_at=NULL, approved_at=NULL WHERE id=$1`, [del.milestone_id]);
    }
    return { del };
  });
  if ('err' in out) return fail(out.err!, out.status!);
  const ms = out.del.ms_title as string; const v = out.del.version as number;
  if (d.decision === 'approve') {
    await addActivity(id, 'approved', `You approved: ${ms} (v${v})`, d.comment, 'client');
    await notifyAdmin('Milestone approved by client', `${reg.reference}: ${ms} (v${v})`, `/admin/portal/${id}`);
  } else {
    await addActivity(id, 'revision', `You requested changes: ${ms} (v${v})`, d.comment, 'client');
    await notifyAdmin('Client requested a revision', `${reg.reference}: ${ms} (v${v}) — ${d.comment!.slice(0, 100)}`, `/admin/portal/${id}`);
  }
  void query; void one;
  return json({ ok: true });
});
