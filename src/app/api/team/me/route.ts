import { json } from '@/lib/api';
import { member } from '@/lib/team-api';
import { one } from '@/lib/db';
export const GET = member(async (_r, { me }) => {
  const c = await one<any>(`SELECT (SELECT count(*) FROM team_notifications WHERE account_id=$1 AND NOT read)::int AS notifications,
    (SELECT count(*) FROM team_messages WHERE account_id=$1 AND scope='direct' AND sender='admin' AND NOT EXISTS (SELECT 1 FROM team_message_reads x WHERE x.message_id=team_messages.id AND x.account_id=$1))::int AS messages`, [me.id]);
  return json({ me: { id: me.id, name: me.full_name, email: me.email, role: me.role, designation: me.designation, photo_id: me.photo_id, status: me.status }, unread: c });
});
