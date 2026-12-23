import { one, query } from './db';
import { notifyAdmin, notifyClient } from './portal';

/** Smart Project Collaboration Hub: deliverable, review, revision and final approval workflow on top of portal milestones. */
export const REVIEW_STATUS = ['None', 'Awaiting Review', 'Revision Requested', 'Approved'] as const;

export const addActivity = (registrationId: number, kind: string, title: string, detail: string | null, actor: 'team' | 'client') =>
  query('INSERT INTO project_activity(registration_id,kind,title,detail,actor) VALUES ($1,$2,$3,$4,$5)', [registrationId, kind, title, detail, actor]).catch(() => {});

const DELIVERABLES = `SELECT d.id, d.milestone_id, m.title AS milestone_title, d.version, d.title, d.note, d.status, d.submitted_by, d.submitted_at, d.reviewed_at, d.review_comment,
  coalesce((SELECT json_agg(json_build_object('id', f.id, 'name', f.name, 'mime', f.mime, 'size', f.size) ORDER BY f.created_at) FROM deliverable_files df JOIN registration_files f ON f.id=df.file_id WHERE df.deliverable_id=d.id), '[]'::json) AS files
  FROM milestone_deliverables d JOIN registration_milestones m ON m.id=d.milestone_id WHERE d.registration_id=$1 ORDER BY m.position, m.id, d.version DESC`;

async function progress(regId: number) {
  const r = await one<any>(`SELECT count(*)::int AS total, count(*) FILTER (WHERE review_status='Approved')::int AS approved, count(*) FILTER (WHERE review_status='Awaiting Review')::int AS awaiting, count(*) FILTER (WHERE review_status='Revision Requested')::int AS revisions FROM registration_milestones WHERE registration_id=$1`, [regId]);
  return r ?? { total: 0, approved: 0, awaiting: 0, revisions: 0 };
}

/** Everything the client Deliverables tab needs. Caller must already have verified ownership. Final files are returned only once the project is Completed. */
export async function hubForClient(regId: number, status: string) {
  const completed = status === 'Completed';
  const [deliverables, activity, prog, finals] = await Promise.all([
    query<any>(DELIVERABLES, [regId]),
    query<any>('SELECT id, kind, title, detail, actor, created_at FROM project_activity WHERE registration_id=$1 ORDER BY created_at DESC LIMIT 60', [regId]),
    progress(regId),
    completed ? query<any>('SELECT id, name, mime, size FROM registration_files WHERE registration_id=$1 AND is_final ORDER BY created_at', [regId]) : Promise.resolve([] as any[]),
  ]);
  const hasFinal = completed ? finals.length > 0 : ((await one<{ n: number }>('SELECT count(*)::int AS n FROM registration_files WHERE registration_id=$1 AND is_final', [regId]))?.n ?? 0) > 0;
  return { deliverables, activity, progress: prog, completed, final_files: finals, final_locked: !completed && hasFinal };
}

export async function hubForAdmin(regId: number) {
  const [deliverables, activity, prog, finals, milestones, reg] = await Promise.all([
    query<any>(DELIVERABLES, [regId]),
    query<any>('SELECT id, kind, title, detail, actor, created_at FROM project_activity WHERE registration_id=$1 ORDER BY created_at DESC LIMIT 60', [regId]),
    progress(regId),
    query<any>('SELECT id, name, mime, size, created_at FROM registration_files WHERE registration_id=$1 AND is_final ORDER BY created_at', [regId]),
    query<any>('SELECT id, title, status, review_status, due_date, approved_at FROM registration_milestones WHERE registration_id=$1 ORDER BY position, id', [regId]),
    one<any>('SELECT status FROM showcase_registrations WHERE id=$1', [regId]),
  ]);
  const ready = prog.total > 0 && prog.approved === prog.total && reg?.status !== 'Completed';
  return { deliverables, activity, progress: prog, final_files: finals, milestones, status: reg?.status, ready_to_complete: ready };
}

export { notifyAdmin, notifyClient };

import { DOC_MAX, sniffDoc } from './portal';
/** Validates by file content (never the filename) and stores a team file. Returns the new file id or an error to send back. */
export async function saveTeamFile(regId: number, file: File, kind: 'Delivery' | 'Document', isFinal: boolean): Promise<{ id: string } | { error: string; status: number }> {
  if (file.size > DOC_MAX) return { error: `"${file.name.slice(0, 40)}" is too large (max 5 MB).`, status: 413 };
  const buf = Buffer.from(await file.arrayBuffer()); const mime = sniffDoc(buf);
  if (!mime) return { error: 'Only PDF, PNG, JPEG or WebP files are allowed.', status: 415 };
  const name = file.name.replace(/[^\w.\- ]+/g, '_').slice(0, 120) || 'file';
  const r = await one<{ id: string }>(`INSERT INTO registration_files(registration_id,name,kind,mime,size,data,uploaded_by,is_final) VALUES ($1,$2,$3,$4,$5,$6,'team',$7) RETURNING id`, [regId, name, kind, mime, buf.length, buf, isFinal]);
  return { id: r!.id };
}
