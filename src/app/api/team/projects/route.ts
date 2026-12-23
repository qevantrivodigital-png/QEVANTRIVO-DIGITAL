import { json } from '@/lib/api';
import { member } from '@/lib/team-api';
import { query } from '@/lib/db';
import { PROJECT_ACCESS } from '@/lib/team-portal';
export const GET = member(async (_r, { me }) => {
  const rows = await query(`SELECT r.id, r.reference, r.status, p.title, p.category, p.thumb_image_id,
    CASE WHEN $2 THEN r.name END AS client, (SELECT count(*)::int FROM registration_milestones m WHERE m.registration_id=r.id) AS ms_total,
    (SELECT count(*)::int FROM registration_milestones m WHERE m.registration_id=r.id AND m.status='Done') AS ms_done,
    (SELECT count(*)::int FROM registration_tasks k WHERE k.registration_id=r.id AND k.assignee_id=$1) AS my_tasks,
    (SELECT min(k.due_date) FROM registration_tasks k WHERE k.registration_id=r.id AND k.assignee_id=$1 AND k.status<>'Completed') AS next_due
    FROM showcase_registrations r JOIN showcase_projects p ON p.id=r.project_id WHERE ${PROJECT_ACCESS} AND r.status NOT IN ('Rejected','Cancelled') ORDER BY r.updated_at DESC`, [me.profile_id, !!me.permissions?.view_client_name]);
  return json({ rows });
});
