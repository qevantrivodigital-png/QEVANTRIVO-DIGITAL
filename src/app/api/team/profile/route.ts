import { fail, json } from '@/lib/api';
import { member } from '@/lib/team-api';
import { one, query } from '@/lib/db';
import { editSchema, savePhoto, applyProfile } from '@/lib/team-profile';
import { logTeam, notifyAdminTeam } from '@/lib/team-auth';
export const GET = member(async (_r, { me }) => {
  const a = await one<any>('SELECT phone, location, bio, skills, experience, portfolio_links, social_links, photo_id, designation, department, employment_type, joining_date, role FROM team_accounts WHERE id=$1', [me.id]);
  return json({ profile: { ...a, full_name: me.full_name, email: me.email } });
});
/** Members edit only their personal profile. Role, permissions, status, department/designation and notes are admin-only and are ignored here. */
export const PUT = member(async (req, { me }) => {
  const fd = await req.formData().catch(() => null); if (!fd) return fail('Invalid form.', 400);
  let raw: unknown; try { raw = JSON.parse(String(fd.get('data') || '{}')); } catch { return fail('Invalid form.', 400); }
  const d = editSchema.parse(raw); let photoId: string | null = null; const ph = fd.get('photo');
  if (ph instanceof File && ph.size > 0) { const r = await savePhoto(ph); if ('error' in r) return fail(r.error, 422); photoId = r.id; }
  await applyProfile(me.id, d, photoId);
  await query('UPDATE team_accounts SET public_sync_pending=true WHERE id=$1', [me.id]);
  await logTeam(me.id, 'member', 'profile_updated'); await notifyAdminTeam('Team profile updated', `${me.full_name} updated their profile. Review and sync to the public page if needed.`, `/admin/team-hub/${me.id}`);
  return json({ ok: true });
});
