import { json } from '@/lib/api';
import { member } from '@/lib/team-api';
import { query } from '@/lib/db';
/** Files the member may download: own uploads and files an admin attached to their tasks / messages. */
export const GET = member(async (_r, { me }) => json({ rows: await query(`SELECT f.id, f.name, f.mime, f.size, f.uploaded_by, f.created_at, t.title AS task FROM team_files f LEFT JOIN registration_tasks t ON t.id=f.task_id
  WHERE (f.account_id=$1 AND f.uploaded_by='member') OR (f.uploaded_by='admin' AND (t.assignee_id=$2 OR EXISTS (SELECT 1 FROM team_messages m WHERE m.file_id=f.id AND m.account_id=$1))) ORDER BY f.created_at DESC LIMIT 200`, [me.id, me.profile_id]) }));
