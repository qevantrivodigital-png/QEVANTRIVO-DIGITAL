import { one, query } from './db';
import { createSession } from './auth';
import { createClientSession } from './client-auth';
import { createTeamSession, logTeam } from './team-auth';

export type GoogleIdentity = { sub: string; email: string; name: string; picture: string | null };
export type Intent = 'auto' | 'admin' | 'team' | 'client';
export type LoginResult = { ok: true; role: 'admin' | 'team' | 'client'; next: string } | { ok: false; status: number; error: string };

export async function auditAdmin(actor: { id: number; email: string } | null, action: string, target: string | null, detail: string | null = null) {
  await query('INSERT INTO admin_audit(actor_id, actor_email, action, target_email, detail) VALUES ($1,$2,$3,$4,$5)', [actor?.id ?? null, actor?.email ?? null, action, target, detail]).catch(() => {});
}

/**
 * Decides the role from the SERVER-SIDE database only; the browser never supplies a role.
 * Admin: email must be on the authorised-admin list (Active). The Google account id (sub) is bound on first sign-in and must match afterwards.
 * Team: email must belong to an invited/approved team member. Everyone else is a client (never admin or team).
 */
export async function googleLogin(g: GoogleIdentity, intent: Intent = 'auto'): Promise<LoginResult> {
  if (intent === 'auto' || intent === 'admin') {
    const a = await one<{ id: number; email: string; google_sub: string | null }>("SELECT id, email, google_sub FROM admins WHERE lower(email)=$1 AND status='Active'", [g.email]);
    if (a) {
      if (a.google_sub && a.google_sub !== g.sub) return { ok: false, status: 403, error: 'This Google account is not authorized for the admin dashboard.' };
      if (!a.google_sub) {
        const bound = await query('UPDATE admins SET google_sub=$1 WHERE id=$2 AND google_sub IS NULL', [g.sub, a.id]).then(() => true).catch(() => false);
        if (!bound) return { ok: false, status: 403, error: 'This Google account is not authorized for the admin dashboard.' };
        await auditAdmin({ id: a.id, email: a.email }, 'google_linked', a.email, 'Google account linked on first sign-in');
      }
      await createSession(a.id);
      return { ok: true, role: 'admin', next: '/admin' };
    }
    if (intent === 'admin') return { ok: false, status: 403, error: 'This Google account is not authorized for the admin dashboard.' };
  }
  if (intent === 'auto' || intent === 'team') {
    const t = await one<{ id: number; status: string; google_sub: string | null }>('SELECT id, status, google_sub FROM team_accounts WHERE lower(email)=$1', [g.email]);
    if (t) {
      if (t.google_sub && t.google_sub !== g.sub) return { ok: false, status: 403, error: 'This Google account does not match the team account for this email.' };
      if (t.status === 'Approved' || t.status === 'Profile Incomplete') {
        if (!t.google_sub) await query('UPDATE team_accounts SET google_sub=$1 WHERE id=$2 AND google_sub IS NULL', [g.sub, t.id]).catch(() => {});
        await createTeamSession(t.id, true); await logTeam(t.id, 'member', 'login_google');
        return { ok: true, role: 'team', next: t.status === 'Approved' ? '/team/dashboard' : '/team/onboarding' };
      }
      const msg = t.status === 'Pending Approval' ? 'Your team profile is awaiting administrator approval.' : t.status === 'Invited' ? 'Please open your invitation link first to set up your team account.' : 'This team account is not active. Please contact the administrator.';
      if (intent === 'team') return { ok: false, status: 403, error: msg };
      return { ok: false, status: 403, error: msg };
    }
    if (intent === 'team') return { ok: false, status: 403, error: 'No team account exists for this Google email. Ask the administrator for an invitation.' };
  }
  await createClientSession(g);
  return { ok: true, role: 'client', next: '/account' };
}
