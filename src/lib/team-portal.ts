import { one, query } from './db';
import { sniffDoc } from './portal';
import type { TeamMember } from './team-auth';

// ---------- files ----------
export const TEAM_FILE_MAX = 8 * 1024 * 1024;
const ZIP_EXT = /\.(zip|docx|xlsx|pptx)$/i;
/** Type is decided from the file CONTENT, never the filename or declared MIME. Office documents are ZIP containers. */
export function sniffTeamFile(buf: Buffer, name: string): string | null {
  const img = sniffDoc(buf); if (img) return img;
  if (buf.length > 4 && buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04 && ZIP_EXT.test(name)) return 'application/zip';
  return null;
}
export const cleanName = (n: string) => n.replace(/[^\w.\- ]+/g, '_').slice(0, 120) || 'file';
export async function storeTeamFile(opts: { file: File; accountId: number | null; registrationId: number | null; taskId: number | null; by: 'member' | 'admin' }): Promise<{ id: string; name: string } | { error: string; status: number }> {
  const { file } = opts;
  if (file.size > TEAM_FILE_MAX) return { error: `"${file.name.slice(0, 40)}" is too large (max 8 MB).`, status: 413 };
  const buf = Buffer.from(await file.arrayBuffer()); const name = cleanName(file.name); const mime = sniffTeamFile(buf, name);
  if (!mime) return { error: 'Allowed files: PDF, PNG, JPEG, WebP, ZIP, DOCX, XLSX, PPTX.', status: 415 };
  const r = await one<{ id: string }>(`INSERT INTO team_files(account_id,registration_id,task_id,name,mime,size,data,uploaded_by) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
    [opts.accountId, opts.registrationId, opts.taskId, name, mime, buf.length, buf, opts.by]);
  return { id: r!.id, name };
}

// ---------- access rules ----------
export const ownTask = (me: TeamMember, taskId: number) => one<any>('SELECT t.* FROM registration_tasks t WHERE t.id=$1 AND t.assignee_id=$2', [taskId, me.profile_id]);
/** A member sees a project only if it is assigned to them or they hold a task in it. */
export const PROJECT_ACCESS = `(r.assigned_to=$1 OR EXISTS (SELECT 1 FROM registration_tasks k WHERE k.registration_id=r.id AND k.assignee_id=$1))`;
export const canSeeProject = async (me: TeamMember, regId: number) => !!(await one(`SELECT 1 AS x FROM showcase_registrations r WHERE r.id=$2 AND ${PROJECT_ACCESS}`, [me.profile_id, regId]));
export const TASK_OPEN = `t.status <> 'Completed'`;
export const label = (s: string) => (s === 'Ongoing' ? 'In Progress' : s);

// ---------- date range ----------
export type Range = { key: string; from: Date; to: Date; label: string };
export function parseRange(sp: { range?: string; from?: string; to?: string } = {}): Range {
  const now = new Date(); const end = new Date(now); end.setHours(23, 59, 59, 999); const start = new Date(now); start.setHours(0, 0, 0, 0);
  const k = sp.range ?? 'month';
  const fmt = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  if (k === 'today') return { key: k, from: start, to: end, label: 'Today' };
  if (k === '7d') { const f = new Date(start); f.setDate(f.getDate() - 6); return { key: k, from: f, to: end, label: 'Last 7 days' }; }
  if (k === '30d') { const f = new Date(start); f.setDate(f.getDate() - 29); return { key: k, from: f, to: end, label: 'Last 30 days' }; }
  if (k === 'custom' && /^\d{4}-\d{2}-\d{2}$/.test(sp.from ?? '') && /^\d{4}-\d{2}-\d{2}$/.test(sp.to ?? '')) {
    const f = new Date(sp.from + 'T00:00:00'); const t = new Date(sp.to + 'T23:59:59.999');
    if (!isNaN(+f) && !isNaN(+t) && f <= t) return { key: 'custom', from: f, to: t, label: `${fmt(f)} - ${fmt(t)}` };
  }
  const f = new Date(now.getFullYear(), now.getMonth(), 1);
  return { key: 'month', from: f, to: end, label: `${fmt(f)} - ${fmt(new Date(now.getFullYear(), now.getMonth() + 1, 0))}` };
}

// ---------- dashboard ----------
export async function dashboard(me: TeamMember, r: Range) {
  const pid = me.profile_id;
  const [k, weekly, monthly, projects, status, deadlines, hours, pendingReviews, unread, activeProj] = await Promise.all([
    one<any>(`SELECT count(*) FILTER (WHERE assigned_at BETWEEN $2 AND $3)::int AS assigned, count(*)::int AS total,
        count(*) FILTER (WHERE status<>'Completed' AND due_date < CURRENT_DATE)::int AS overdue, count(*) FILTER (WHERE status='Completed' AND completed_at BETWEEN $2 AND $3)::int AS completed,
        count(*) FILTER (WHERE status='Completed')::int AS completed_all
      FROM registration_tasks WHERE assignee_id=$1`, [pid, r.from, r.to]),
    query<any>(`WITH d AS (SELECT generate_series(CURRENT_DATE - 6, CURRENT_DATE, interval '1 day')::date AS day)
      SELECT to_char(d.day,'Dy') AS label, count(t.id)::int AS done FROM d LEFT JOIN registration_tasks t ON t.assignee_id=$1 AND t.status='Completed' AND t.completed_at::date=d.day GROUP BY d.day ORDER BY d.day`, [pid]),
    query<any>(`WITH b AS (SELECT generate_series(date_trunc('month', now()) - interval '5 months', date_trunc('month', now()), interval '1 month') AS m)
      SELECT to_char(b.m,'Mon') AS label, count(t.id)::int AS done FROM b LEFT JOIN registration_tasks t ON t.assignee_id=$1 AND t.status='Completed' AND date_trunc('month', t.completed_at)=b.m GROUP BY b.m ORDER BY b.m`, [pid]),
    query<any>(`SELECT r.id, p.title, r.status, (SELECT count(*)::int FROM registration_milestones m WHERE m.registration_id=r.id) AS ms_total,
        (SELECT count(*)::int FROM registration_milestones m WHERE m.registration_id=r.id AND m.status='Done') AS ms_done FROM showcase_registrations r JOIN showcase_projects p ON p.id=r.project_id
      WHERE ${PROJECT_ACCESS} AND r.status NOT IN ('Rejected','Cancelled') ORDER BY r.updated_at DESC LIMIT 6`, [pid]),
    query<any>(`SELECT status, count(*)::int AS n FROM registration_tasks WHERE assignee_id=$1 GROUP BY status`, [pid]),
    query<any>(`SELECT t.id, t.title, t.due_date, t.priority, t.status FROM registration_tasks t WHERE t.assignee_id=$1 AND t.status<>'Completed' AND t.due_date >= CURRENT_DATE ORDER BY t.due_date LIMIT 5`, [pid]),
    one<any>(`SELECT coalesce(sum(extract(epoch FROM (coalesce(clock_out, now()) - clock_in)) - break_seconds),0)::float AS secs FROM team_attendance WHERE account_id=$1 AND clock_in BETWEEN $2 AND $3`, [me.id, r.from, r.to]),
    one<any>(`SELECT count(*)::int AS n FROM team_deliverables WHERE account_id=$1 AND status IN ('Submitted','Under Review')`, [me.id]),
    one<any>(`SELECT (SELECT count(*) FROM team_notifications WHERE account_id=$1 AND NOT read)::int AS notes`, [me.id]),
    one<any>(`SELECT count(*) FILTER (WHERE r.status<>'Completed')::int AS active, count(*) FILTER (WHERE r.status='Completed')::int AS done FROM showcase_registrations r WHERE ${PROJECT_ACCESS} AND r.status NOT IN ('Rejected','Cancelled')`, [pid]),
  ]);
  const rate = k.total ? Math.round((k.completed_all / k.total) * 100) : null;
  return { kpi: { ...k, rate }, weekly, monthly, projects, status, deadlines, hours: Math.max(0, Math.round((hours.secs / 3600) * 10) / 10), pendingReviews: pendingReviews.n, notifications: unread.notes, activeProjects: activeProj.active, completedProjects: activeProj.done };
}

// ---------- performance ----------
export async function performance(accountId: number, profileId: number) {
  const [t, d, p, m] = await Promise.all([
    one<any>(`SELECT count(*) FILTER (WHERE status='Completed')::int AS completed, count(*) FILTER (WHERE status IN ('Ongoing','Accepted','Revision Required','Under Review'))::int AS in_progress,
        count(*) FILTER (WHERE status='Completed' AND due_date IS NOT NULL)::int AS with_due, count(*) FILTER (WHERE status='Completed' AND due_date IS NOT NULL AND completed_at::date <= due_date)::int AS on_time,
        avg(extract(epoch FROM (completed_at - assigned_at))/3600) FILTER (WHERE status='Completed')::float AS avg_hours FROM registration_tasks WHERE assignee_id=$1`, [profileId]),
    one<any>(`SELECT count(*) FILTER (WHERE status='Approved')::int AS approved, count(*)::int AS submitted FROM team_deliverables WHERE account_id=$1`, [accountId]),
    one<any>(`SELECT count(DISTINCT registration_id)::int AS n FROM registration_tasks WHERE assignee_id=$1`, [profileId]),
    query<any>(`WITH b AS (SELECT generate_series(date_trunc('month', now()) - interval '5 months', date_trunc('month', now()), interval '1 month') AS m)
      SELECT to_char(b.m,'Mon') AS label, count(t.id)::int AS done FROM b LEFT JOIN registration_tasks t ON t.assignee_id=$1 AND t.status='Completed' AND date_trunc('month', t.completed_at)=b.m GROUP BY b.m ORDER BY b.m`, [profileId]),
  ]);
  return { completed: t.completed, in_progress: t.in_progress, on_time_rate: t.with_due ? Math.round((t.on_time / t.with_due) * 100) : null, avg_hours: t.avg_hours == null ? null : Math.round(t.avg_hours * 10) / 10,
    projects: p.n, approved_deliverables: d.approved, submitted_deliverables: d.submitted, monthly: m };
}
export const activityFor = (accountId: number, limit = 40) => query<any>('SELECT id, actor, action, detail, created_at FROM team_activity_logs WHERE account_id=$1 ORDER BY created_at DESC LIMIT $2', [accountId, limit]);

// ---------- attendance ----------
export async function attendanceSummary(accountId: number) {
  const [active, today, month, history] = await Promise.all([
    one<any>('SELECT id, clock_in, break_started_at, break_seconds FROM team_attendance WHERE account_id=$1 AND clock_out IS NULL', [accountId]),
    one<any>(`SELECT coalesce(sum(extract(epoch FROM (coalesce(clock_out, now()) - clock_in)) - break_seconds - CASE WHEN clock_out IS NULL AND break_started_at IS NOT NULL THEN extract(epoch FROM (now()-break_started_at)) ELSE 0 END),0)::float AS secs FROM team_attendance WHERE account_id=$1 AND clock_in >= CURRENT_DATE`, [accountId]),
    one<any>(`SELECT count(DISTINCT clock_in::date)::int AS days, coalesce(sum(extract(epoch FROM (coalesce(clock_out, now()) - clock_in)) - break_seconds),0)::float AS secs, coalesce(sum(break_seconds),0)::int AS brk FROM team_attendance WHERE account_id=$1 AND clock_in >= date_trunc('month', now())`, [accountId]),
    query<any>(`SELECT id, clock_in, clock_out, break_seconds, extract(epoch FROM (coalesce(clock_out, now()) - clock_in))::float - break_seconds AS secs FROM team_attendance WHERE account_id=$1 ORDER BY clock_in DESC LIMIT 60`, [accountId]),
  ]);
  const hrs = (s: number) => Math.max(0, Math.round((s / 3600) * 100) / 100);
  return { active, today_hours: hrs(today.secs), month: { days: month.days, hours: hrs(month.secs), break_minutes: Math.round(month.brk / 60) }, history: history.map((h) => ({ ...h, hours: hrs(h.secs) })) };
}
