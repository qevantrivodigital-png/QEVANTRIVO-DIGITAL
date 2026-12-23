import { json } from '@/lib/api';
import { member } from '@/lib/team-api';
import { query } from '@/lib/db';
import { cookies } from 'next/headers';
import { hashToken } from '@/lib/auth';
import { TEAM_COOKIE } from '@/lib/team-auth';
export const GET = member(async (_r, { me }) => json({ rows: await query('SELECT id, user_agent, created_at, last_used_at, expires_at, (id=$2) AS current FROM team_sessions WHERE account_id=$1 AND expires_at>now() ORDER BY created_at DESC', [me.id, me.session_id]) }));
/** Sign out every OTHER device. */
export const DELETE = member(async (_r, { me }) => {
  const cur = (await cookies()).get(TEAM_COOKIE)?.value;
  await query('DELETE FROM team_sessions WHERE account_id=$1 AND token_hash<>$2', [me.id, cur ? hashToken(cur) : '']); return json({ ok: true });
});
