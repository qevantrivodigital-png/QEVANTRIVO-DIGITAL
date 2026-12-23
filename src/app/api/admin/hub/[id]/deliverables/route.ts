import { admin, fail, intParam, json } from '@/lib/api';
import { one, query, tx, logActivity } from '@/lib/db';
import { addActivity, notifyClient, saveTeamFile } from '@/lib/hub';

const MAX_FILES = 5;
/** Admin submits a milestone deliverable (a new version) for client review. */
export const POST = admin(async (req, { params, admin: me }) => {
  const id = intParam(params.id);
  const reg = await one<{ account_id: number; reference: string; status: string }>('SELECT account_id, reference, status FROM showcase_registrations WHERE id=$1', [id]);
  if (!reg) return fail('Not found', 404);
  if (reg.status === 'Completed') return fail('This project is already completed.', 409);
  const form = await req.formData().catch(() => null); if (!form) return fail('Invalid request.', 400);
  const milestoneId = Number(form.get('milestone_id')); const title = String(form.get('title') ?? '').trim(); const note = String(form.get('note') ?? '').trim() || null;
  const files = form.getAll('files').filter((f): f is File => f instanceof File && f.size > 0);
  if (!Number.isInteger(milestoneId) || milestoneId < 1) return fail('Choose a milestone.', 422);
  if (title.length < 2 || title.length > 160) return fail('Enter a deliverable title (2 to 160 characters).', 422);
  if (note && note.length > 3000) return fail('Note is too long (max 3000 characters).', 422);
  if (files.length > MAX_FILES) return fail(`Attach at most ${MAX_FILES} files.`, 422);
  const ms = await one<{ id: number; title: string; review_status: string; status: string }>('SELECT id, title, review_status, status FROM registration_milestones WHERE id=$1 AND registration_id=$2', [milestoneId, id]);
  if (!ms) return fail('Milestone not found for this project.', 404);
  if (ms.review_status === 'Approved') return fail('This milestone is already approved.', 409);
  if (ms.review_status === 'Awaiting Review') return fail('A deliverable for this milestone is already waiting for the client. Wait for their review first.', 409);
  if (!files.length && !note) return fail('Add at least one file or a note for the client.', 422);

  const ids: string[] = [];
  for (const f of files) { const r = await saveTeamFile(id, f, 'Delivery', false); if ('error' in r) { if (ids.length) await query('DELETE FROM registration_files WHERE id = ANY($1::uuid[])', [ids]); return fail(r.error, r.status); } ids.push(r.id); }
  const version = await tx(async (q) => {
    const v = (await q<{ n: number }>('SELECT coalesce(max(version),0)+1 AS n FROM milestone_deliverables WHERE milestone_id=$1', [milestoneId]))[0].n;
    const d = await q<{ id: number }>(`INSERT INTO milestone_deliverables(registration_id,milestone_id,version,title,note,submitted_by) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`, [id, milestoneId, v, title, note, me.name || 'QEVANTRIVO Team']);
    for (const fid of ids) await q('INSERT INTO deliverable_files(deliverable_id,file_id) VALUES ($1,$2)', [d[0].id, fid]);
    await q(`UPDATE registration_milestones SET review_status='Awaiting Review', status=CASE WHEN status='Done' THEN 'In Progress' ELSE status END, completed_at=NULL WHERE id=$1`, [milestoneId]);
    return v;
  });
  await addActivity(id, 'deliverable', version > 1 ? `Revised deliverable submitted: ${ms.title} (v${version})` : `Deliverable submitted: ${ms.title}`, title, 'team');
  await notifyClient(reg.account_id, 'New deliverable ready for your review', `${ms.title}: ${title}`, `/account/projects/${id}?tab=deliverables`);
  await logActivity(`Deliverable v${version} submitted for ${reg.reference} (${ms.title})`);
  return json({ ok: true, version }, 201);
});
