import { one, query } from './db';
import { newToken, hashToken } from './auth';
import { mailConfigured, sendMail } from './mail';
import { TEAM_RESERVED } from './team-reserved';

export const INVITE_HOURS = 72;
export const slugify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'member';
export async function uniqueSlug(name: string) {
  const base = slugify(name); let slug = TEAM_RESERVED.includes(base) ? `${base}-member` : base; let i = 2;
  while (await one('SELECT 1 AS x FROM team_profiles WHERE slug=$1', [slug])) slug = `${base}-${i++}`;
  return slug;
}
export const inviteLink = (token: string) => `${process.env.APP_URL || ''}/team/onboarding?token=${token}`;
/** Creates a fresh single-use invitation (only the hash is stored) and revokes older ones. */
export async function makeInvite(accountId: number) {
  const token = newToken();
  await query('UPDATE team_invitations SET revoked_at=now() WHERE account_id=$1 AND used_at IS NULL AND revoked_at IS NULL', [accountId]);
  await query(`INSERT INTO team_invitations(account_id, token_hash, expires_at) VALUES ($1,$2, now() + ($3 || ' hours')::interval)`, [accountId, hashToken(token), String(INVITE_HOURS)]);
  return { link: inviteLink(token), expires_hours: INVITE_HOURS };
}
export async function tryEmailInvite(email: string, name: string, link: string) {
  if (!mailConfigured()) return { emailed: false };
  const r = await sendMail({ to: email, subject: 'You are invited to the QEVANTRIVO team portal', text: `Hi ${name},\n\nYou have been invited to join the QEVANTRIVO team portal. Open this single-use link to set your password and complete your profile (valid ${INVITE_HOURS} hours):\n${link}\n` });
  return { emailed: r.ok };
}
export const MEMBER_LIST = `SELECT a.id, a.email, a.status, a.archived, a.role, a.designation, a.department, a.employment_type, a.joining_date, a.skills, a.photo_id, a.last_seen_at, a.created_at, p.full_name,
  (SELECT count(*)::int FROM registration_tasks t WHERE t.assignee_id=a.profile_id AND t.status<>'Completed') AS open_tasks,
  (SELECT count(*)::int FROM registration_tasks t WHERE t.assignee_id=a.profile_id AND t.status='Completed') AS done_tasks
  FROM team_accounts a JOIN team_profiles p ON p.id=a.profile_id`;
export async function memberRow(id: number) { return one<any>(`${MEMBER_LIST} WHERE a.id=$1`, [id]); }
