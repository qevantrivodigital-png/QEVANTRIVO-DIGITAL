import { z } from 'zod';
import { admin, body, json, fail, intParam } from '@/lib/api';
import { one, query } from '@/lib/db';
import { notifyMember, logTeam } from '@/lib/team-auth';
const schema = z.object({ registration_id: z.number().int().positive() });
export const POST = admin(async (req, { params }) => {
  const id = intParam(params.id); const { registration_id } = await body(req, schema);
  const a = await one<any>("SELECT profile_id FROM team_accounts WHERE id=$1 AND status='Approved'", [id]); if (!a) return fail('Member must be approved.', 409);
  const r = await one<any>('SELECT r.id, r.assigned_to, p.title FROM showcase_registrations r JOIN showcase_projects p ON p.id=r.project_id WHERE r.id=$1', [registration_id]); if (!r) return fail('Project not found.', 404);
  if (r.assigned_to && r.assigned_to !== a.profile_id) return fail('This project already has a lead assignee. Assign a task instead to give this member access.', 409);
  await query('UPDATE showcase_registrations SET assigned_to=$2, updated_at=now() WHERE id=$1', [registration_id, a.profile_id]);
  await notifyMember(id, 'Project assigned', r.title, `/team/projects/${registration_id}`, 'project'); await logTeam(id, 'admin', 'project_assigned', r.title);
  return json({ ok: true });
});
