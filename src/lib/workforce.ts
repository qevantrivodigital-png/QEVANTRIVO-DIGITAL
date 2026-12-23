import { one, query } from './db';
import { ACTIVE_STATUSES } from './portal';

/**
 * Transparent, deterministic workforce calculations. Everything here is computed from recorded rows only:
 *  - workload  = sum of estimated_hours on a member's open tasks, compared with their weekly capacity (default 40 h)
 *  - on-time   = completed tasks whose completed_at date <= due_date, among completed tasks that had a due date
 *  - health    = rule set documented in projectHealth() below
 * Nothing is guessed. Missing data is reported as missing.
 */
const AS = ACTIVE_STATUSES.map((s) => `'${s}'`).join(',');
export type Health = 'On Track' | 'Needs Attention' | 'At Risk' | 'Delayed' | 'Completed';

export async function memberLoads() {
  return query<any>(`SELECT a.id, a.profile_id, p.full_name, a.designation, a.role, a.skills, a.weekly_capacity_hours AS capacity, a.on_leave_until, a.joining_date, a.experience,
      (a.on_leave_until IS NOT NULL AND a.on_leave_until >= CURRENT_DATE) AS on_leave,
      EXISTS (SELECT 1 FROM team_attendance x WHERE x.account_id=a.id AND x.clock_out IS NULL) AS working_now,
      count(t.id) FILTER (WHERE t.status<>'Completed')::int AS open_tasks,
      count(t.id) FILTER (WHERE t.status<>'Completed' AND t.estimated_hours IS NULL)::int AS open_unestimated,
      coalesce(sum(t.estimated_hours) FILTER (WHERE t.status<>'Completed'),0)::float AS open_hours,
      count(t.id) FILTER (WHERE t.status<>'Completed' AND t.due_date < CURRENT_DATE)::int AS overdue,
      count(t.id) FILTER (WHERE t.status='Completed')::int AS completed,
      count(t.id) FILTER (WHERE t.status='Completed' AND t.due_date IS NOT NULL)::int AS completed_dated,
      count(t.id) FILTER (WHERE t.status='Completed' AND t.due_date IS NOT NULL AND t.completed_at::date <= t.due_date)::int AS on_time,
      avg(extract(epoch FROM (t.completed_at - t.assigned_at))/3600) FILTER (WHERE t.status='Completed' AND t.assigned_at IS NOT NULL)::float AS avg_hours,
      count(DISTINCT t.registration_id)::int AS projects
    FROM team_accounts a JOIN team_profiles p ON p.id=a.profile_id LEFT JOIN registration_tasks t ON t.assignee_id=a.profile_id
    WHERE a.status='Approved' AND NOT a.archived GROUP BY a.id, p.full_name ORDER BY p.full_name`);
}
const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : null);
export const loadPct = (m: { open_hours: number; capacity: number }) => Math.round((m.open_hours / m.capacity) * 100);
export function shapeEmployee(m: any) {
  return { id: m.id, name: m.full_name, designation: m.designation, role: m.role, skills: m.skills || [], capacity: m.capacity, on_leave: m.on_leave, on_leave_until: m.on_leave_until, working_now: m.working_now,
    open_tasks: m.open_tasks, open_hours: m.open_hours, open_unestimated: m.open_unestimated, workload_pct: loadPct(m), overdue: m.overdue, completed: m.completed, projects: m.projects,
    completion_rate: pct(m.completed, m.completed + m.open_tasks), on_time_rate: pct(m.on_time, m.completed_dated), avg_hours: m.avg_hours == null ? null : Math.round(m.avg_hours * 10) / 10, rated_tasks: m.completed_dated };
}

export async function overview() {
  const [members, tasks, projects, deadlines, trend] = await Promise.all([
    memberLoads(),
    one<any>(`SELECT count(*) FILTER (WHERE status<>'Completed')::int AS pending, count(*) FILTER (WHERE status='Completed')::int AS completed, count(*) FILTER (WHERE status<>'Completed' AND due_date < CURRENT_DATE)::int AS overdue,
      count(*) FILTER (WHERE status='Completed' AND completed_at > now() - interval '30 days')::int AS done30,
      count(*) FILTER (WHERE status='Completed' AND completed_at > now() - interval '30 days' AND due_date IS NOT NULL AND completed_at::date <= due_date)::int AS ontime30,
      count(*) FILTER (WHERE status='Completed' AND completed_at > now() - interval '30 days' AND due_date IS NOT NULL)::int AS dated30 FROM registration_tasks WHERE assignee_id IS NOT NULL`),
    one<any>(`SELECT count(*)::int AS n FROM showcase_registrations WHERE status IN (${AS})`),
    query<any>(`SELECT * FROM (
        SELECT 'task' AS kind, t.id, t.title, t.due_date, t.priority, p.full_name AS who, r.id AS registration_id, r.reference FROM registration_tasks t JOIN showcase_registrations r ON r.id=t.registration_id LEFT JOIN team_profiles p ON p.id=t.assignee_id
          WHERE t.status<>'Completed' AND t.due_date BETWEEN CURRENT_DATE AND CURRENT_DATE + 7
        UNION ALL SELECT 'project', r.id, sp.title, d.due_date, NULL, NULL, r.id, r.reference FROM showcase_registrations r JOIN showcase_projects sp ON sp.id=r.project_id JOIN registration_details d ON d.registration_id=r.id
          WHERE r.status IN (${AS}) AND d.due_date BETWEEN CURRENT_DATE AND CURRENT_DATE + 14) x ORDER BY due_date LIMIT 12`),
    query<any>(`WITH b AS (SELECT generate_series(date_trunc('week', now()) - interval '5 weeks', date_trunc('week', now()), interval '1 week') AS w)
      SELECT to_char(b.w,'DD Mon') AS label, count(t.id)::int AS done FROM b LEFT JOIN registration_tasks t ON t.status='Completed' AND date_trunc('week', t.completed_at)=b.w GROUP BY b.w ORDER BY b.w`),
  ]);
  const emps = members.map(shapeEmployee);
  return {
    members: { total: emps.length, active: emps.filter((e) => !e.on_leave).length, available: emps.filter((e) => !e.on_leave && e.workload_pct < 80).length, working: emps.filter((e) => e.working_now).length, on_leave: emps.filter((e) => e.on_leave).length },
    projects: { active: projects.n }, tasks: { pending: tasks.pending, completed: tasks.completed, overdue: tasks.overdue },
    productivity: { on_time_rate_30d: pct(tasks.ontime30, tasks.dated30), completed_30d: tasks.done30, rated: tasks.dated30 }, deadlines, weekly: trend, employees: emps,
  };
}

/** Project health rules (all inputs are recorded rows):
 *  Completed: registration status Completed.
 *  Delayed:   an open task/milestone is >3 days past due, or the project due date has passed with work remaining.
 *  At Risk:   an open task/milestone is 1-3 days overdue, or a revision is requested, or the project is due within 7 days with over half of its milestones unfinished.
 *  Needs Attention: tasks due within 3 days are still Pending/unaccepted, or there are milestones but no tasks assigned, or deliverables await client review > 3 days.
 *  On Track:  none of the above. */
export async function projectHealthList(opts: { registrationId?: number; accountId?: number } = {}) {
  const params: unknown[] = []; let w = `r.status IN (${AS},'Completed')`;
  if (opts.registrationId) { params.push(opts.registrationId); w = `r.id=$${params.length}`; }
  if (opts.accountId) { params.push(opts.accountId); w += ` AND r.account_id=$${params.length}`; }
  const rows = await query<any>(`SELECT r.id, r.reference, r.status, sp.title, d.due_date, r.account_id,
    (SELECT count(*)::int FROM registration_tasks t WHERE t.registration_id=r.id) AS tasks_total,
    (SELECT count(*)::int FROM registration_tasks t WHERE t.registration_id=r.id AND t.status='Completed') AS tasks_done,
    (SELECT coalesce(max(CURRENT_DATE - t.due_date),0)::int FROM registration_tasks t WHERE t.registration_id=r.id AND t.status<>'Completed' AND t.due_date < CURRENT_DATE) AS task_overdue_days,
    (SELECT count(*)::int FROM registration_tasks t WHERE t.registration_id=r.id AND t.status<>'Completed' AND t.due_date < CURRENT_DATE) AS tasks_overdue,
    (SELECT count(*)::int FROM registration_tasks t WHERE t.registration_id=r.id AND t.status='Pending' AND t.due_date BETWEEN CURRENT_DATE AND CURRENT_DATE+3) AS tasks_unaccepted_soon,
    (SELECT count(*)::int FROM registration_tasks t WHERE t.registration_id=r.id AND t.status='Revision Required') AS tasks_revision,
    (SELECT count(*)::int FROM registration_milestones m WHERE m.registration_id=r.id) AS ms_total,
    (SELECT count(*)::int FROM registration_milestones m WHERE m.registration_id=r.id AND m.status='Done') AS ms_done,
    (SELECT coalesce(max(CURRENT_DATE - m.due_date),0)::int FROM registration_milestones m WHERE m.registration_id=r.id AND m.status<>'Done' AND m.due_date < CURRENT_DATE) AS ms_overdue_days,
    (SELECT count(*)::int FROM registration_milestones m WHERE m.registration_id=r.id AND m.review_status='Revision Requested') AS revisions,
    (SELECT count(*)::int FROM registration_milestones m WHERE m.registration_id=r.id AND m.review_status='Awaiting Review') AS awaiting_client,
    (SELECT count(*)::int FROM registration_tasks t WHERE t.registration_id=r.id AND t.status='Completed' AND t.completed_at > now() - interval '14 days') AS done_14d,
    (SELECT count(DISTINCT t.assignee_id)::int FROM registration_tasks t WHERE t.registration_id=r.id AND t.status<>'Completed') AS people
    FROM showcase_registrations r JOIN showcase_projects sp ON sp.id=r.project_id LEFT JOIN registration_details d ON d.registration_id=r.id WHERE ${w} ORDER BY d.due_date NULLS LAST, r.id DESC LIMIT 200`, params);
  return rows.map(assessHealth);
}
export function assessHealth(r: any) {
  const reasons: string[] = []; let health: Health = 'On Track';
  const dueIn = r.due_date ? Math.ceil((new Date(r.due_date).getTime() - new Date(new Date().toDateString()).getTime()) / 86400000) : null;
  const remainingTasks = r.tasks_total - r.tasks_done; const remainingMs = r.ms_total - r.ms_done;
  if (r.status === 'Completed') health = 'Completed';
  else {
    const rank = { 'On Track': 0, 'Needs Attention': 1, 'At Risk': 2, Delayed: 3, Completed: 0 } as Record<Health, number>;
    const up = (h: Health, why: string) => { reasons.push(why); if (rank[h] > rank[health]) health = h; };
    if (r.task_overdue_days > 3) up('Delayed', `A task is ${r.task_overdue_days} days overdue.`); else if (r.tasks_overdue > 0) up('At Risk', `${r.tasks_overdue} task(s) overdue.`);
    if (r.ms_overdue_days > 3) up('Delayed', `A milestone is ${r.ms_overdue_days} days past its due date.`); else if (r.ms_overdue_days > 0) up('At Risk', 'A milestone is past its due date.');
    if (dueIn !== null && dueIn < 0 && (remainingTasks > 0 || remainingMs > 0)) up('Delayed', `Project due date passed ${-dueIn} day(s) ago with work remaining.`);
    if (r.revisions > 0) up('At Risk', `${r.revisions} milestone revision request(s) from the client.`);
    if (dueIn !== null && dueIn >= 0 && dueIn <= 7 && r.ms_total > 0 && r.ms_done / r.ms_total < 0.5) up('At Risk', `Due in ${dueIn} day(s) but fewer than half the milestones are finished.`);
    if (r.tasks_unaccepted_soon > 0) up('Needs Attention', `${r.tasks_unaccepted_soon} task(s) due within 3 days not yet accepted.`);
    if (r.tasks_revision > 0) up('Needs Attention', `${r.tasks_revision} task(s) need revision.`);
    if (r.ms_total > 0 && r.tasks_total === 0) up('Needs Attention', 'Milestones exist but no tasks are assigned.');
    if (r.awaiting_client > 0) reasons.push(`${r.awaiting_client} deliverable(s) are waiting for client review.`);
  }
  const velocity = r.done_14d / 2; // tasks per week, last 14 days
  const prediction = r.status !== 'Completed' && remainingTasks > 0 && velocity > 0 ? { weeks: Math.ceil(remainingTasks / velocity), basis: `${r.done_14d} task(s) completed in the last 14 days` } : null;
  return { id: r.id, reference: r.reference, title: r.title, status: r.status, due_date: r.due_date, health, reasons, tasks_total: r.tasks_total, tasks_done: r.tasks_done, tasks_remaining: remainingTasks,
    ms_total: r.ms_total, ms_done: r.ms_done, ms_remaining: remainingMs, people: r.people, awaiting_client: r.awaiting_client, revisions: r.revisions, prediction, account_id: r.account_id,
    progress: r.tasks_total ? Math.round((r.tasks_done / r.tasks_total) * 100) : r.ms_total ? Math.round((r.ms_done / r.ms_total) * 100) : null };
}

// ---------- AI-assisted task assignment (scoring is deterministic; Admin must approve) ----------
const WORD = (s: string) => s.toLowerCase().split(/[^a-z0-9+#.]+/).filter((w) => w.length > 1);
export type Need = { registration_id?: number; title: string; description?: string | null; required_skills: string[]; priority: string; estimated_hours: number | null; due_date?: string | null };
export async function recommend(need: Need) {
  const [loads, familiar] = await Promise.all([memberLoads(), need.registration_id ? query<any>('SELECT DISTINCT assignee_id FROM registration_tasks WHERE registration_id=$1', [need.registration_id]) : Promise.resolve([])]);
  const fam = new Set(familiar.map((f: any) => f.assignee_id));
  const req = need.required_skills.map((s) => s.toLowerCase().trim()).filter(Boolean);
  const text = new Set(WORD(`${need.title} ${need.description || ''}`));
  const est = need.estimated_hours ?? 0;
  const cands = loads.filter((m) => !m.on_leave).map((m) => {
    const skills = (m.skills || []).map((s: string) => s.toLowerCase());
    let skillScore: number; let matched: string[] = []; let basis: string;
    if (req.length) { matched = req.filter((r) => skills.some((s: string) => s === r || s.includes(r) || r.includes(s))); skillScore = matched.length / req.length; basis = `${matched.length}/${req.length} required skills`; }
    else { matched = skills.filter((s: string) => WORD(s).some((w) => text.has(w))); skillScore = skills.length ? Math.min(1, matched.length / 2) : 0; basis = matched.length ? `${matched.length} skill(s) mentioned in the task text` : 'no required skills set and no keyword match'; }
    const after = m.open_hours + est; const loadRatio = after / m.capacity; const loadScore = Math.max(0, 1 - loadRatio);
    const expN = (Array.isArray(m.experience) ? m.experience.length : 0) + m.completed; const expScore = Math.min(1, expN / 10);
    const onTime = m.completed_dated >= 3 ? m.on_time / m.completed_dated : null; const ontimeScore = onTime ?? 0.5;
    const famBonus = fam.has(m.profile_id) ? 1 : 0;
    const score = Math.round(skillScore * 45 + loadScore * 30 + expScore * 10 + ontimeScore * 10 + famBonus * 5);
    const days = est ? Math.ceil((est + m.open_hours) / 8) : null;
    const reasons = [`Skill fit: ${basis}${matched.length ? ` (${matched.join(', ')})` : ''}.`, `Workload: ${m.open_hours} h open of ${m.capacity} h weekly capacity (${Math.round((m.open_hours / m.capacity) * 100)}%)${m.open_unestimated ? `, plus ${m.open_unestimated} task(s) without an estimate` : ''}${est ? `; ${Math.round(loadRatio * 100)}% after this task` : ''}.`,
      onTime === null ? 'On-time history: fewer than 3 rated completed tasks, so it is not scored.' : `On-time history: ${m.on_time}/${m.completed_dated} completed tasks on time.`, famBonus ? 'Already works on this project.' : 'New to this project.'];
    if (loadRatio > 1) reasons.push('Warning: this assignment would exceed weekly capacity.');
    return { account_id: m.id, name: m.full_name, designation: m.designation, score, skill_match: Math.round(skillScore * 100), workload_pct: Math.round((m.open_hours / m.capacity) * 100), workload_after_pct: Math.round(loadRatio * 100), open_tasks: m.open_tasks, on_time_rate: onTime === null ? null : Math.round(onTime * 100), reasons,
      estimate: est ? { working_days: days, note: `Estimate only: (${est} h task + ${m.open_hours} h already queued) / 8 h per day.` } : null, over_capacity: loadRatio > 1 };
  }).sort((a, b) => b.score - a.score);
  return { candidates: cands.slice(0, 5), considered: loads.length, excluded_on_leave: loads.filter((m) => m.on_leave).length };
}

// ---------- notification sweep (deduplicated) ----------
async function once(key: string, kind: string) { return !!(await one('INSERT INTO workforce_alerts(dedupe_key, kind) VALUES ($1,$2) ON CONFLICT DO NOTHING RETURNING dedupe_key', [key, kind])); }
const adminNote = (t: string, b: string, l: string) => query('INSERT INTO notifications(title, body, link) VALUES ($1,$2,$3)', [t, b, l]);
const memberNote = (id: number, t: string, b: string | null, l: string) => query("INSERT INTO team_notifications(account_id,title,body,link,kind) VALUES ($1,$2,$3,$4,'deadline')", [id, t, b, l]);
/** Runs at most once every 10 minutes (atomic DB guard). Creates each alert once. */
export async function runSweep(force = false) {
  const g = await one<any>(`INSERT INTO workforce_meta(key, value) VALUES ('sweep', now()) ON CONFLICT (key) DO UPDATE SET value=now() WHERE ${force ? 'true' : "workforce_meta.value < now() - interval '10 minutes'"} RETURNING key`);
  if (!g) return { ran: false, created: 0 };
  let n = 0;
  const tasks = await query<any>(`SELECT t.id, t.title, t.due_date, t.registration_id, a.id AS account_id, p.full_name, (t.due_date < CURRENT_DATE) AS overdue FROM registration_tasks t JOIN team_accounts a ON a.profile_id=t.assignee_id JOIN team_profiles p ON p.id=a.profile_id
    WHERE t.status<>'Completed' AND t.due_date IS NOT NULL AND t.due_date <= CURRENT_DATE + 2 AND a.status='Approved' AND NOT a.archived LIMIT 300`);
  for (const t of tasks) {
    if (t.overdue) { if (await once(`overdue:${t.id}`, 'overdue')) { n++; await adminNote('Overdue task', `"${t.title}" (${t.full_name}) is past its due date.`, `/admin/team-hub/${t.account_id}`); await memberNote(t.account_id, 'Task overdue', t.title, `/team/tasks/${t.id}`); } }
    else if (await once(`soon:${t.id}`, 'deadline')) { n++; await adminNote('Task deadline approaching', `"${t.title}" (${t.full_name}) is due within 2 days.`, `/admin/team-hub/${t.account_id}`); await memberNote(t.account_id, 'Deadline approaching', `${t.title} is due soon.`, `/team/tasks/${t.id}`); }
  }
  const week = (await one<any>("SELECT to_char(now(),'IYYY-IW') AS w")).w;
  for (const m of (await memberLoads()).map(shapeEmployee)) if (!m.on_leave && m.workload_pct > 100 && (await once(`load:${m.id}:${week}`, 'workload'))) { n++; await adminNote('Employee workload warning', `${m.name} has ${m.open_hours} h of estimated open work against ${m.capacity} h weekly capacity.`, `/admin/workforce/employees`); }
  for (const p of await projectHealthList()) {
    if (['At Risk', 'Delayed'].includes(p.health) && (await once(`risk:${p.id}:${p.health}`, 'project_risk'))) { n++; await adminNote(`Project ${p.health.toLowerCase()}`, `${p.title} (${p.reference}): ${p.reasons[0] || p.health}`, `/admin/workforce/projects`); }
    if (p.due_date && p.status !== 'Completed') { const d = Math.ceil((new Date(p.due_date).getTime() - Date.now()) / 86400000); if (d >= 0 && d <= 7 && (await once(`pdue:${p.id}`, 'project_deadline'))) { n++; await adminNote('Project deadline approaching', `${p.title} (${p.reference}) is due in ${d} day(s).`, `/admin/portal/${p.id}`); } }
  }
  const revs = await query<any>(`SELECT m.id AS mid, r.id AS rid, sp.title, (SELECT max(version) FROM milestone_deliverables x WHERE x.milestone_id=m.id) AS ver FROM registration_milestones m JOIN showcase_registrations r ON r.id=m.registration_id JOIN showcase_projects sp ON sp.id=r.project_id WHERE m.review_status='Revision Requested'`);
  for (const rv of revs) {
    const people = await query<any>("SELECT DISTINCT a.id FROM registration_tasks t JOIN team_accounts a ON a.profile_id=t.assignee_id WHERE t.registration_id=$1 AND a.status='Approved' AND NOT a.archived", [rv.rid]);
    for (const a of people) if (await once(`rev:${rv.mid}:${rv.ver}:${a.id}`, 'client_revision')) { n++; await query("INSERT INTO team_notifications(account_id,title,body,link,kind) VALUES ($1,'Client revision received',$2,$3,'project')", [a.id, `The client requested changes on ${rv.title}.`, `/team/projects/${rv.rid}`]); }
  }
  return { ran: true, created: n };
}
