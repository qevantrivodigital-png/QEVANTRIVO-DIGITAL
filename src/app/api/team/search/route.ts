import { json } from '@/lib/api';
import { member } from '@/lib/team-api';
import { query } from '@/lib/db';
import { PROJECT_ACCESS } from '@/lib/team-portal';
export const GET = member(async (req, { me }) => {
  const q = (req.nextUrl.searchParams.get('q') || '').trim().slice(0, 60); if (q.length < 2) return json({ tasks: [], projects: [] });
  const like = `%${q.replace(/[%_]/g, '')}%`;
  const [tasks, projects] = await Promise.all([
    query('SELECT id, title, status FROM registration_tasks WHERE assignee_id=$1 AND title ILIKE $2 ORDER BY id DESC LIMIT 6', [me.profile_id, like]),
    query(`SELECT r.id, p.title FROM showcase_registrations r JOIN showcase_projects p ON p.id=r.project_id WHERE ${PROJECT_ACCESS} AND p.title ILIKE $2 LIMIT 6`, [me.profile_id, like]),
  ]);
  return json({ tasks, projects });
});
