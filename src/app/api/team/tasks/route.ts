import { json } from '@/lib/api';
import { member } from '@/lib/team-api';
import { query } from '@/lib/db';
const STATUS = ['Pending', 'Accepted', 'Ongoing', 'Under Review', 'Revision Required', 'Completed'];
export const GET = member(async (req, { me }) => {
  const sp = req.nextUrl.searchParams; const params: unknown[] = [me.profile_id]; let w = 't.assignee_id=$1';
  const st = sp.get('status'); if (st && STATUS.includes(st)) { params.push(st); w += ` AND t.status=$${params.length}`; }
  const pr = sp.get('priority'); if (pr && ['Low', 'Medium', 'High', 'Urgent'].includes(pr)) { params.push(pr); w += ` AND t.priority=$${params.length}`; }
  const q = (sp.get('q') || '').trim().slice(0, 80); if (q) { params.push(`%${q}%`); w += ` AND (t.title ILIKE $${params.length} OR p.title ILIKE $${params.length})`; }
  if (sp.get('overdue') === '1') w += " AND t.status<>'Completed' AND t.due_date < CURRENT_DATE";
  const rows = await query(`SELECT t.id, t.title, t.status, t.priority, t.due_date, t.percent, t.assigned_at, t.registration_id, p.title AS project,
    (t.status<>'Completed' AND t.due_date < CURRENT_DATE) AS overdue FROM registration_tasks t JOIN showcase_registrations r ON r.id=t.registration_id JOIN showcase_projects p ON p.id=r.project_id
    WHERE ${w} ORDER BY (t.status='Completed'), t.due_date NULLS LAST, t.id DESC LIMIT 200`, params);
  return json({ rows });
});
