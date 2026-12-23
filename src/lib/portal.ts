import { one, query } from './db';

/** Registration statuses in delivery order. Used to show real stage progress; nothing here is invented data. */
export const PIPELINE = ['Pending', 'Under Review', 'Discussion', 'Approved', 'In Development', 'Completed'] as const;
export const stageIndex = (s: string) => ({ Pending: 0, 'Under Review': 1, Contacted: 1, Discussion: 2, Approved: 3, 'In Development': 4, Completed: 5 } as Record<string, number>)[s] ?? -1;
export const ACTIVE_STATUSES = ['Under Review', 'Contacted', 'Discussion', 'Approved', 'In Development'];
export const CLOSED_STATUSES = ['Rejected', 'Cancelled'];
export const FILE_KINDS = ['Document', 'Design', 'Development', 'Invoice', 'Delivery', 'Upload'] as const;

export async function notifyClient(accountId: number, title: string, body = '', link: string | null = null) {
  await query('INSERT INTO client_notifications(account_id,title,body,link) VALUES ($1,$2,$3,$4)', [accountId, title, body, link]).catch(() => {});
}
export const notifyAdmin = (title: string, body: string, link: string) => query('INSERT INTO notifications(title, body, link) VALUES ($1,$2,$3)', [title, body, link]).catch(() => {});

/** Ownership gate: returns the registration only if it belongs to this account. */
export const ownedReg = (id: number, accountId: number) => one<{ id: number; status: string; reference: string }>('SELECT id, status, reference FROM showcase_registrations WHERE id=$1 AND account_id=$2', [id, accountId]);

export function sniffDoc(b: Buffer): string | null {
  if (b.length > 12 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.length > 12 && b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP') return 'image/webp';
  if (b.length > 5 && b.subarray(0, 5).toString() === '%PDF-') return 'application/pdf';
  return null;
}
export const DOC_MAX = 5 * 1024 * 1024;

const PROJECT_SELECT = `SELECT r.id, r.reference, r.status, r.created_at, r.updated_at, p.title, p.slug, p.category, p.short_description, p.thumb_image_id, p.cover_image_id,
  d.start_date, d.due_date, r.timeline,
  (SELECT count(*)::int FROM registration_milestones m WHERE m.registration_id=r.id) AS ms_total,
  (SELECT count(*)::int FROM registration_milestones m WHERE m.registration_id=r.id AND m.status='Done') AS ms_done,
  (SELECT title FROM registration_milestones m WHERE m.registration_id=r.id AND m.status<>'Done' ORDER BY position, id LIMIT 1) AS current_milestone,
  t.id AS team_id, t.full_name AS team_name, t.job_title AS team_title`;
const PROJECT_FROM = `FROM showcase_registrations r JOIN showcase_projects p ON p.id=r.project_id LEFT JOIN registration_details d ON d.registration_id=r.id LEFT JOIN team_profiles t ON t.id=r.assigned_to`;

export async function listProjects(accountId: number) {
  return query<any>(`${PROJECT_SELECT} ${PROJECT_FROM} WHERE r.account_id=$1 ORDER BY (r.status IN ('Rejected','Cancelled','Completed')), r.updated_at DESC`, [accountId]);
}

export async function getDashboard(accountId: number) {
  const projects = await listProjects(accountId);
  const live = projects.filter((p) => !CLOSED_STATUSES.includes(p.status));
  const active = projects.filter((p) => ACTIVE_STATUSES.includes(p.status));
  const focus = active[0] ?? live.find((p) => p.status !== 'Completed') ?? live[0] ?? null;
  const [tasks, monthly, collabs, comments, files, completedForStage] = await Promise.all([
    one<any>(`SELECT count(*)::int AS total, count(*) FILTER (WHERE t.status='Ongoing')::int AS ongoing, count(*) FILTER (WHERE t.status='Accepted')::int AS accepted, count(*) FILTER (WHERE t.status='Completed')::int AS completed
              FROM registration_tasks t JOIN showcase_registrations r ON r.id=t.registration_id WHERE r.account_id=$1`, [accountId]),
    query<any>(`WITH b AS (SELECT generate_series(date_trunc('month', now()) - interval '5 months', date_trunc('month', now()), interval '1 month') AS m)
                SELECT to_char(b.m,'Mon') AS label, count(t.id)::int AS n FROM b LEFT JOIN (registration_tasks t JOIN showcase_registrations r ON r.id=t.registration_id AND r.account_id=$1) ON date_trunc('month', t.created_at)=b.m GROUP BY b.m ORDER BY b.m`, [accountId]),
    query<any>(`SELECT DISTINCT t.id, t.full_name, t.job_title, (t.photo_id IS NOT NULL) AS has_photo FROM team_profiles t
                WHERE t.id IN (SELECT assigned_to FROM showcase_registrations WHERE account_id=$1 AND assigned_to IS NOT NULL UNION SELECT k.assignee_id FROM registration_tasks k JOIN showcase_registrations r ON r.id=k.registration_id WHERE r.account_id=$1 AND k.assignee_id IS NOT NULL) ORDER BY t.full_name LIMIT 6`, [accountId]),
    query<any>(`SELECT * FROM (
                  SELECT m.id::text AS id, m.sender_name AS name, m.body, m.created_at, m.sender, m.registration_id FROM portal_messages m WHERE m.account_id=$1
                  UNION ALL SELECT 'h'||h.id, 'QEVANTRIVO Team', h.message, h.created_at, 'team', h.registration_id FROM registration_history h JOIN showcase_registrations r ON r.id=h.registration_id WHERE r.account_id=$1 AND h.kind='admin_message' AND h.message IS NOT NULL) q
                ORDER BY created_at DESC LIMIT 3`, [accountId]),
    query<any>(`SELECT f.id, f.name, f.mime, f.size, f.kind, f.created_at, f.registration_id FROM registration_files f JOIN showcase_registrations r ON r.id=f.registration_id WHERE r.account_id=$1 AND (NOT f.is_final OR r.status='Completed') ORDER BY f.created_at DESC LIMIT 3`, [accountId]),
    Promise.resolve(null),
  ]);
  void completedForStage;
  return {
    totals: { total: projects.length, active: active.length, completed: projects.filter((p) => p.status === 'Completed').length, pending: projects.filter((p) => p.status === 'Pending').length },
    focus, projects, tasks, monthly, collaborators: collabs, comments, files,
  };
}

export async function getProject(id: number, accountId: number) {
  const base = await one<any>(`${PROJECT_SELECT}, p.description AS project_description, p.hosting, p.frontend, p.backend, p.databases, p.frameworks, r.requirements, r.extra_features, r.budget, r.message, r.business_name,
    d.objectives, d.tech_stack, d.deployment, d.budget_note ${PROJECT_FROM} WHERE r.id=$1 AND r.account_id=$2`, [id, accountId]);
  if (!base) return null;
  const [milestones, tasks, history, files, collaborators] = await Promise.all([
    query<any>('SELECT id, title, description, status, review_status, due_date, completed_at FROM registration_milestones WHERE registration_id=$1 ORDER BY position, id', [id]),
    query<any>(`SELECT k.id, k.title, k.description, k.status, k.percent, k.due_date, t.full_name AS assignee FROM registration_tasks k LEFT JOIN team_profiles t ON t.id=k.assignee_id WHERE k.registration_id=$1 ORDER BY k.created_at DESC`, [id]),
    query<any>('SELECT id, kind, status, message, actor, created_at FROM registration_history WHERE registration_id=$1 ORDER BY created_at DESC LIMIT 30', [id]),
    query<any>(`SELECT id, name, kind, mime, size, uploaded_by, created_at FROM registration_files f WHERE registration_id=$1 AND (NOT is_final OR $2) ORDER BY created_at DESC`, [id, base.status === 'Completed']),
    query<any>(`SELECT DISTINCT t.id, t.full_name, t.job_title, (t.photo_id IS NOT NULL) AS has_photo FROM team_profiles t WHERE t.id=$2 OR t.id IN (SELECT assignee_id FROM registration_tasks WHERE registration_id=$1 AND assignee_id IS NOT NULL)`, [id, base.team_id ?? 0]),
  ]);
  return { ...base, milestones, tasks, history, files, collaborators };
}

export async function navCounts(accountId: number) {
  const r = await one<{ msgs: number; notes: number }>(`SELECT (SELECT count(*) FROM portal_messages WHERE account_id=$1 AND sender='team' AND NOT read_by_client)::int AS msgs, (SELECT count(*) FROM client_notifications WHERE account_id=$1 AND NOT read)::int AS notes`, [accountId]);
  return r ?? { msgs: 0, notes: 0 };
}

/** Invoice status shown to clients: Pending past its due date is Overdue (computed, never stored). */
export const invoiceStatus = (i: { status: string; due_date: string | Date }) => (i.status === 'Pending' && new Date(i.due_date).setHours(23, 59, 59) < Date.now() ? 'Overdue' : i.status);
