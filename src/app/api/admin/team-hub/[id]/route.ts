import { z } from 'zod';
import { admin, body, json, fail, intParam } from '@/lib/api';
import { one, query } from '@/lib/db';
import { memberRow } from '@/lib/team-hub-admin';
import { attendanceSummary, performance, activityFor } from '@/lib/team-portal';
import { logTeam } from '@/lib/team-auth';

export const GET = admin(async (_req, { params }) => {
  const id = intParam(params.id); const m = await memberRow(id); if (!m) return fail('Not found', 404);
  const acc = await one<any>(`SELECT a.phone, a.location, a.bio, a.experience, a.portfolio_links, a.social_links, a.permissions, a.rejection_reason, a.public_sync_pending, a.on_leave_until, a.weekly_capacity_hours, a.profile_id, a.approved_at, a.last_login_at FROM team_accounts a WHERE a.id=$1`, [id]);
  const [tasks, deliverables, attendance, perf, activity, invite, projects, sessions] = await Promise.all([
    query(`SELECT t.id, t.title, t.status, t.priority, t.due_date, t.percent, t.completed_at, t.assigned_at, t.registration_id, r.reference, p.title AS project FROM registration_tasks t JOIN showcase_registrations r ON r.id=t.registration_id JOIN showcase_projects p ON p.id=r.project_id WHERE t.assignee_id=$1 ORDER BY t.created_at DESC LIMIT 100`, [acc.profile_id]),
    query(`SELECT d.id, d.task_id, d.version, d.status, d.description, d.submitted_at, d.admin_feedback, t.title AS task FROM team_deliverables d JOIN registration_tasks t ON t.id=d.task_id WHERE d.account_id=$1 ORDER BY d.submitted_at DESC LIMIT 100`, [id]),
    attendanceSummary(id), performance(id, acc.profile_id), activityFor(id, 60),
    one<any>('SELECT expires_at, used_at, revoked_at FROM team_invitations WHERE account_id=$1 ORDER BY id DESC LIMIT 1', [id]),
    query(`SELECT DISTINCT r.id, r.reference, p.title, r.status FROM showcase_registrations r JOIN showcase_projects p ON p.id=r.project_id WHERE r.assigned_to=$1 OR EXISTS (SELECT 1 FROM registration_tasks k WHERE k.registration_id=r.id AND k.assignee_id=$1)`, [acc.profile_id]),
    one<any>('SELECT count(*)::int AS n FROM team_sessions WHERE account_id=$1 AND expires_at>now()', [id]),
  ]);
  return json({ member: { ...m, ...acc }, tasks, deliverables, attendance, performance: perf, activity, invite, projects, active_sessions: sessions.n });
});

const editSchema = z.object({
  full_name: z.string().trim().min(2).max(120).optional(), designation: z.string().trim().min(2).max(120).optional(), department: z.string().trim().max(80).nullish().transform((v) => v || null).optional(),
  employment_type: z.enum(['Full-time', 'Part-time', 'Contract', 'Intern']).optional(), joining_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullish().transform((v) => v || null).optional(),
  role: z.enum(['Member', 'Team Lead']).optional(), weekly_capacity_hours: z.number().int().min(1).max(80).optional(), skills: z.array(z.string().trim().min(1).max(60)).max(30).optional(),
  permissions: z.object({ view_client_name: z.boolean(), project_discussions: z.boolean() }).optional(),
});
export const PUT = admin(async (req, { params }) => {
  const id = intParam(params.id); const d = await body(req, editSchema);
  const a = await one<any>('SELECT profile_id FROM team_accounts WHERE id=$1', [id]); if (!a) return fail('Not found', 404);
  await query(`UPDATE team_accounts SET role=coalesce($2,role), permissions=coalesce($3::jsonb,permissions), designation=coalesce($4,designation), department=CASE WHEN $5::boolean THEN $6 ELSE department END,
    employment_type=coalesce($7,employment_type), joining_date=CASE WHEN $8::boolean THEN $9::date ELSE joining_date END, skills=coalesce($10,skills), weekly_capacity_hours=coalesce($11,weekly_capacity_hours), updated_at=now() WHERE id=$1`,
    [id, d.role ?? null, d.permissions ? JSON.stringify(d.permissions) : null, d.designation ?? null, 'department' in d, d.department ?? null, d.employment_type ?? null, 'joining_date' in d, d.joining_date ?? null, d.skills ?? null, d.weekly_capacity_hours ?? null]);
  if (d.full_name) await query('UPDATE team_profiles SET full_name=$2, updated_at=now() WHERE id=$1', [a.profile_id, d.full_name]);
  await logTeam(id, 'admin', 'member_updated');
  return json({ ok: true });
});
