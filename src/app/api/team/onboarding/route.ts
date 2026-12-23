import { NextRequest } from 'next/server';
import { z } from 'zod';
import { fail, json, handleError } from '@/lib/api';
import { hashToken, hashPassword, validatePasswordStrength, clientMeta } from '@/lib/auth';
import { hit } from '@/lib/ratelimit';
import { one, query } from '@/lib/db';
import { member, originOk } from '@/lib/team-api';
import { createTeamSession, logTeam, notifyAdminTeam } from '@/lib/team-auth';
import { profileSchema, savePhoto, applyProfile } from '@/lib/team-profile';

const findInvite = (token: string) => one<any>(`SELECT i.id, i.account_id, a.email, a.status, p.full_name, a.designation FROM team_invitations i JOIN team_accounts a ON a.id=i.account_id JOIN team_profiles p ON p.id=a.profile_id
  WHERE i.token_hash=$1 AND i.used_at IS NULL AND i.revoked_at IS NULL AND i.expires_at > now() AND a.status='Invited' AND NOT a.archived`, [hashToken(token)]);

/** Verify an invitation link (no secrets returned). */
export async function GET(req: NextRequest) {
  try {
    const { ip } = await clientMeta();
    if (!(await hit(`tinv:${ip}`, 30, 900)).allowed) return fail('Too many requests.', 429);
    const t = req.nextUrl.searchParams.get('token') || '';
    if (t.length < 20) return fail('This invitation link is invalid or has expired.', 400);
    const inv = await findInvite(t); if (!inv) return fail('This invitation link is invalid, already used or has expired.', 400);
    return json({ ok: true, name: inv.full_name, email: inv.email, designation: inv.designation });
  } catch (e) { return handleError(e); }
}
const startSchema = z.object({ token: z.string().min(20).max(200), password: z.string().min(1).max(200) });
/** Consume the invitation: set a password, become "Profile Incomplete", start a limited session. */
export async function POST(req: NextRequest) {
  try {
    if (!originOk(req)) return fail('Bad origin', 403);
    const { ip } = await clientMeta();
    if (!(await hit(`tinvpost:${ip}`, 10, 900)).allowed) return fail('Too many requests.', 429);
    const p = startSchema.safeParse(await req.json().catch(() => null)); if (!p.success) return fail('Invalid request.', 422);
    const weak = validatePasswordStrength(p.data.password); if (weak) return fail(weak, 422);
    const inv = await findInvite(p.data.token); if (!inv) return fail('This invitation link is invalid, already used or has expired.', 400);
    const used = await one('UPDATE team_invitations SET used_at=now() WHERE id=$1 AND used_at IS NULL RETURNING id', [inv.id]);
    if (!used) return fail('This invitation link has already been used.', 400);
    await query("UPDATE team_accounts SET password_hash=$1, status='Profile Incomplete', updated_at=now() WHERE id=$2", [await hashPassword(p.data.password), inv.account_id]);
    await createTeamSession(inv.account_id, false);
    await logTeam(inv.account_id, 'member', 'invitation_accepted');
    await notifyAdminTeam('Team invitation accepted', `${inv.full_name} created a password and is completing their profile.`, `/admin/team-hub/${inv.account_id}`);
    return json({ ok: true });
  } catch (e) { return handleError(e); }
}
/** Current onboarding state for the signed-in (incomplete) member. */
export const PATCH = member(async (_req, { me }) => {
  const a = await one<any>('SELECT phone, location, bio, skills, experience, portfolio_links, social_links, photo_id, designation, department FROM team_accounts WHERE id=$1', [me.id]);
  return json({ ok: true, profile: a, name: me.full_name, email: me.email });
}, { allowIncomplete: true });
/** Submit the profile for admin approval. multipart: data (JSON) + optional photo. */
export const PUT = member(async (req, { me }) => {
  if (me.status !== 'Profile Incomplete') return fail('Your profile has already been submitted.', 409);
  const fd = await req.formData().catch(() => null); if (!fd) return fail('Invalid form.', 400);
  let raw: unknown; try { raw = JSON.parse(String(fd.get('data') || '{}')); } catch { return fail('Invalid form.', 400); }
  const d = profileSchema.parse(raw);
  let photoId: string | null = null; const photo = fd.get('photo');
  if (photo instanceof File && photo.size > 0) { const r = await savePhoto(photo); if ('error' in r) return fail(r.error, 422); photoId = r.id; }
  const has = photoId || (await one<any>('SELECT photo_id FROM team_accounts WHERE id=$1', [me.id]))?.photo_id;
  if (!has) return fail('A profile photo is required.', 422);
  await applyProfile(me.id, d, photoId);
  await query("UPDATE team_accounts SET status='Pending Approval', updated_at=now() WHERE id=$1", [me.id]);
  await logTeam(me.id, 'member', 'profile_submitted');
  await notifyAdminTeam('Team profile awaiting approval', `${me.full_name} completed onboarding and needs approval.`, `/admin/team-hub/${me.id}`);
  return json({ ok: true });
}, { allowIncomplete: true });
