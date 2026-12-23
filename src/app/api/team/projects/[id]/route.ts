import { fail, json, intParam } from '@/lib/api';
import { member } from '@/lib/team-api';
import { one, query } from '@/lib/db';
import { canSeeProject } from '@/lib/team-portal';
export const GET = member(async (_r, { me, params }) => {
  const id = intParam(params.id); if (!(await canSeeProject(me, id))) return fail('Project not found.', 404);
  const showClient = !!me.permissions?.view_client_name;
  const [pr, ms, mine, docs, team, activity] = await Promise.all([
    one<any>(`SELECT r.id, r.reference, r.status, p.title, p.short_description, p.category, r.timeline, CASE WHEN $2 THEN r.name END AS client FROM showcase_registrations r JOIN showcase_projects p ON p.id=r.project_id WHERE r.id=$1`, [id, showClient]),
    query('SELECT id, title AS name, status, due_date, completed_at FROM registration_milestones WHERE registration_id=$1 ORDER BY position', [id]),
    query('SELECT id, title, status, priority, due_date, percent FROM registration_tasks WHERE registration_id=$1 AND assignee_id=$2 ORDER BY due_date NULLS LAST', [id, me.profile_id]),
    query("SELECT id, name, kind, size, created_at FROM registration_files WHERE registration_id=$1 AND kind <> 'Invoice' AND NOT is_final ORDER BY created_at DESC", [id]),
    me.role === 'Team Lead' ? query(`SELECT t.id, t.title, t.status, t.due_date, t.percent, p.full_name AS assignee FROM registration_tasks t JOIN team_profiles p ON p.id=t.assignee_id WHERE t.registration_id=$1 AND t.assignee_id<>$2 ORDER BY t.due_date NULLS LAST`, [id, me.profile_id]) : Promise.resolve([]),
    query(`SELECT kind, body, from_status, to_status, created_at FROM team_task_events WHERE account_id=$1 AND task_id IN (SELECT id FROM registration_tasks WHERE registration_id=$2) ORDER BY created_at DESC LIMIT 15`, [me.id, id]),
  ]);
  return json({ project: pr, milestones: ms, my_tasks: mine, documents: docs, team_tasks: team, activity, can_discuss: me.permissions?.project_discussions !== false });
});
