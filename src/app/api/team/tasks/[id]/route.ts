import { z } from 'zod';
import { fail, json, intParam } from '@/lib/api';
import { member } from '@/lib/team-api';
import { one, query, tx } from '@/lib/db';
import { ownTask, storeTeamFile } from '@/lib/team-portal';
import { logTeam, notifyAdminTeam } from '@/lib/team-auth';

export const GET = member(async (_r, { me, params }) => {
  const id = intParam(params.id); const t = await ownTask(me, id); if (!t) return fail('Task not found.', 404);
  const [info, events, files, deliverables] = await Promise.all([
    one<any>(`SELECT p.title AS project, r.id AS registration_id, r.reference, CASE WHEN $2 THEN r.name ELSE NULL END AS client FROM showcase_registrations r JOIN showcase_projects p ON p.id=r.project_id WHERE r.id=$1`, [t.registration_id, !!me.permissions?.view_client_name]),
    query('SELECT id, actor, kind, body, from_status, to_status, created_at FROM team_task_events WHERE task_id=$1 ORDER BY created_at ASC', [id]),
    query("SELECT id, name, size, uploaded_by, created_at FROM team_files WHERE task_id=$1 AND uploaded_by='admin' ORDER BY created_at", [id]),
    query(`SELECT d.id, d.version, d.description, d.notes, d.status, d.admin_feedback, d.submitted_at, d.reviewed_at,
      (SELECT json_agg(json_build_object('id', f.id, 'name', f.name, 'size', f.size)) FROM team_deliverable_files df JOIN team_files f ON f.id=df.file_id WHERE df.deliverable_id=d.id) AS files FROM team_deliverables d WHERE d.task_id=$1 ORDER BY d.version DESC`, [id]),
  ]);
  const blocked = await query('SELECT x.id, x.title, x.status FROM task_dependencies d JOIN registration_tasks x ON x.id=d.depends_on_task_id WHERE d.task_id=$1 AND x.status<>\'Completed\'', [id]);
  const { admin_instructions, ...rest } = t;
  return json({ blocked_by: blocked, task: { ...rest, instructions: admin_instructions, overdue: t.status !== 'Completed' && t.due_date && new Date(t.due_date) < new Date(new Date().toDateString()) }, ...info, events, files, deliverables });
});

const EVENT = (taskId: number, accountId: number, kind: string, body: string | null, from?: string, to?: string) =>
  query('INSERT INTO team_task_events(task_id,account_id,actor,kind,body,from_status,to_status) VALUES ($1,$2,\'member\',$3,$4,$5,$6)', [taskId, accountId, kind, body, from ?? null, to ?? null]);

export const POST = member(async (req, { me, params }) => {
  const id = intParam(params.id); const t = await ownTask(me, id); if (!t) return fail('Task not found.', 404);
  const ct = req.headers.get('content-type') || '';
  let raw: any; let files: File[] = [];
  if (ct.includes('multipart/form-data')) { const fd = await req.formData(); raw = Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === 'string')); files = fd.getAll('files').filter((f): f is File => f instanceof File && f.size > 0); }
  else raw = await req.json().catch(() => null);
  const a = z.object({ action: z.enum(['accept', 'start', 'progress', 'note', 'submit', 'respond']), percent: z.coerce.number().int().min(0).max(100).optional(), note: z.string().trim().max(2000).optional(), description: z.string().trim().max(3000).optional() }).safeParse(raw);
  if (!a.success) return fail('Invalid request.', 422); const d = a.data;
  if (t.status === 'Completed') return fail('This task is completed and approved.', 409);
  switch (d.action) {
    case 'accept':
      if (t.status !== 'Pending') return fail('Only pending tasks can be accepted.', 409);
      await query("UPDATE registration_tasks SET status='Accepted', accepted_at=now() WHERE id=$1", [id]); await EVENT(id, me.id, 'status', null, 'Pending', 'Accepted');
      await notifyAdminTeam('Task accepted', `${me.full_name} accepted "${t.title}".`, `/admin/team-hub/${me.id}`); break;
    case 'start':
      if (!['Accepted', 'Revision Required'].includes(t.status)) return fail('Accept the task first.', 409);
      { const b = await one<any>("SELECT string_agg(x.title, ', ') AS names FROM task_dependencies d JOIN registration_tasks x ON x.id=d.depends_on_task_id WHERE d.task_id=$1 AND x.status<>'Completed'", [id]); if (b?.names) return fail(`This task is blocked until these are completed: ${b.names}.`, 409); }
      if (t.start_date && new Date(t.start_date) > new Date()) return fail(`This task is scheduled to start on ${new Date(t.start_date).toLocaleDateString('en-GB')}.`, 409);
      await query("UPDATE registration_tasks SET status='Ongoing', started_at=coalesce(started_at, now()) WHERE id=$1", [id]); await EVENT(id, me.id, 'status', null, t.status, 'Ongoing'); break;
    case 'progress':
      if (t.status !== 'Ongoing') return fail('Start the task before updating progress.', 409);
      if (d.percent === undefined) return fail('Enter a progress percentage.', 422);
      if (d.percent === 100) return fail('Submit your work for review to finish the task.', 422);
      await query('UPDATE registration_tasks SET percent=$2 WHERE id=$1', [id, d.percent]); await EVENT(id, me.id, 'progress', d.note || null, undefined, String(d.percent)); break;
    case 'note':
      if (!d.note) return fail('Write a note first.', 422);
      await EVENT(id, me.id, 'note', d.note); break;
    case 'respond':
      if (!d.note) return fail('Write a reply first.', 422);
      await EVENT(id, me.id, 'response', d.note); await notifyAdminTeam('Reply on revision feedback', `${me.full_name}: ${d.note.slice(0, 100)}`, `/admin/team-hub/${me.id}`); break;
    case 'submit': {
      if (!['Ongoing', 'Revision Required'].includes(t.status)) return fail('Start the task before submitting.', 409);
      if (!d.description) return fail('Describe what you are submitting.', 422);
      if (files.length > 5) return fail('Attach at most 5 files.', 422);
      const saved: string[] = []; const errs: { error: string; status: number }[] = [];
      for (const f of files) { const r = await storeTeamFile({ file: f, accountId: me.id, registrationId: t.registration_id, taskId: id, by: 'member' }); if ('error' in r) errs.push(r); else saved.push(r.id); }
      if (errs.length) return fail(errs[0].error, errs[0].status);
      await tx(async (q) => {
        const v = (await q('SELECT coalesce(max(version),0)+1 AS v FROM team_deliverables WHERE task_id=$1', [id]))[0].v;
        const dv = (await q(`INSERT INTO team_deliverables(account_id,task_id,registration_id,version,description,notes,status) VALUES ($1,$2,$3,$4,$5,$6,'Submitted') RETURNING id`, [me.id, id, t.registration_id, v, d.description, d.note || null]))[0];
        for (const fid of saved) await q('INSERT INTO team_deliverable_files(deliverable_id,file_id) VALUES ($1,$2)', [dv.id, fid]);
        await q("UPDATE registration_tasks SET status='Under Review', percent=100, submitted_at=now() WHERE id=$1", [id]);
        await q(`INSERT INTO team_task_events(task_id,account_id,actor,kind,body,from_status,to_status) VALUES ($1,$2,'member','status',$3,$4,'Under Review')`, [id, me.id, `Submitted version ${v}`, t.status]);
      });
      await notifyAdminTeam('Deliverable submitted', `${me.full_name} submitted "${t.title}" for review.`, '/admin/team-hub/deliverables'); break;
    }
  }
  await logTeam(me.id, 'member', `task_${d.action}`, t.title);
  return json({ ok: true });
});
