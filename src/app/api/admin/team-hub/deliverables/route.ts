import { admin, json } from '@/lib/api';
import { query } from '@/lib/db';
export const GET = admin(async (req) => {
  const st = req.nextUrl.searchParams.get('status') || 'open';
  const where = st === 'all' ? 'TRUE' : "d.status IN ('Submitted','Under Review')";
  const rows = await query(`SELECT d.id, d.task_id, d.version, d.status, d.description, d.notes, d.admin_feedback, d.submitted_at, t.title AS task, p.full_name AS member, a.id AS account_id, r.reference,
    (SELECT json_agg(json_build_object('id', f.id, 'name', f.name, 'size', f.size)) FROM team_deliverable_files df JOIN team_files f ON f.id=df.file_id WHERE df.deliverable_id=d.id) AS files
    FROM team_deliverables d JOIN registration_tasks t ON t.id=d.task_id JOIN team_accounts a ON a.id=d.account_id JOIN team_profiles p ON p.id=a.profile_id JOIN showcase_registrations r ON r.id=d.registration_id
    WHERE ${where} ORDER BY d.submitted_at DESC LIMIT 100`);
  return json({ rows });
});
