import { cookies } from 'next/headers';
import { one, query } from './db';
import { hashToken, newToken, clientMeta } from './auth';

export const TEAM_COOKIE = 'qv_team_session';
export const TEAM_SESSION_HOURS = 12;
export const TEAM_REMEMBER_DAYS = 14;
export const STATUSES = ['Invited', 'Profile Incomplete', 'Pending Approval', 'Approved', 'Rejected', 'Suspended'] as const;

export type TeamMember = {
  id: number; profile_id: number; email: string; status: (typeof STATUSES)[number]; role: 'Member' | 'Team Lead'; permissions: { view_client_name?: boolean; project_discussions?: boolean };
  full_name: string; designation: string | null; department: string | null; photo_id: string | null; notify_prefs: any; session_id: number;
};
const COLS = `a.id, a.profile_id, a.email, a.status, a.role, a.permissions, a.designation, a.department, a.photo_id, a.notify_prefs, p.full_name, s.id AS session_id`;

export async function createTeamSession(accountId: number, remember: boolean) {
  const token = newToken(); const { ip, ua } = await clientMeta();
  const expires = new Date(Date.now() + (remember ? TEAM_REMEMBER_DAYS * 86400_000 : TEAM_SESSION_HOURS * 3600_000));
  await query('INSERT INTO team_sessions(account_id, token_hash, expires_at, user_agent, ip) VALUES ($1,$2,$3,$4,$5)', [accountId, hashToken(token), expires, ua, ip]);
  await query('UPDATE team_accounts SET last_login_at=now(), last_seen_at=now() WHERE id=$1', [accountId]);
  (await cookies()).set(TEAM_COOKIE, token, { httpOnly: true, sameSite: 'lax', path: '/', expires: remember ? expires : undefined, secure: process.env.NODE_ENV === 'production' });
  if (Math.random() < 0.05) await query('DELETE FROM team_sessions WHERE expires_at < now()').catch(() => {});
}
export async function destroyTeamSession() {
  const jar = await cookies(); const t = jar.get(TEAM_COOKIE)?.value;
  if (t) await query('DELETE FROM team_sessions WHERE token_hash=$1', [hashToken(t)]);
  jar.delete(TEAM_COOKIE);
}
/** Resolves the signed-in member from the server-side session and their CURRENT status. Never from anything the browser sends. */
export async function getTeamMember(): Promise<TeamMember | null> {
  const t = (await cookies()).get(TEAM_COOKIE)?.value; if (!t) return null;
  try {
    const m = await one<TeamMember>(`SELECT ${COLS} FROM team_sessions s JOIN team_accounts a ON a.id=s.account_id JOIN team_profiles p ON p.id=a.profile_id
      WHERE s.token_hash=$1 AND s.expires_at > now() AND NOT a.archived`, [hashToken(t)]);
    if (!m) return null;
    // Rejected / suspended / pending members have no portal session at all.
    if (!['Approved', 'Profile Incomplete'].includes(m.status)) return null;
    return m;
  } catch { return null; }
}
export const revokeSessions = (accountId: number) => query('DELETE FROM team_sessions WHERE account_id=$1', [accountId]);

export { TEAM_RESERVED } from './team-reserved';

export const logTeam = (accountId: number | null, actor: 'member' | 'admin' | 'system', action: string, detail: string | null = null) =>
  query('INSERT INTO team_activity_logs(account_id, actor, action, detail) VALUES ($1,$2,$3,$4)', [accountId, actor, action, detail]).catch(() => {});
export const notifyMember = (accountId: number, title: string, body: string | null, link: string | null, kind = 'general') =>
  query('INSERT INTO team_notifications(account_id,title,body,link,kind) VALUES ($1,$2,$3,$4,$5)', [accountId, title, body, link, kind]).catch(() => {});
export const notifyAdminTeam = (title: string, body: string, link: string) => query('INSERT INTO notifications(title, body, link) VALUES ($1,$2,$3)', [title, body, link]).catch(() => {});
