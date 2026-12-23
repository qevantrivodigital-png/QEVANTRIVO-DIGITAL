import { z } from 'zod';
import { admin, body, json, fail, intParam } from '@/lib/api';
import { one, query } from '@/lib/db';
import { makeInvite, tryEmailInvite } from '@/lib/team-hub-admin';
import { revokeSessions, logTeam, notifyMember } from '@/lib/team-auth';
import { hashToken, newToken } from '@/lib/auth';
import { mailConfigured, sendMail } from '@/lib/mail';

const schema = z.object({ action: z.enum(['approve', 'reject', 'suspend', 'reactivate', 'archive', 'unarchive', 'revoke_sessions', 'reinvite', 'reset_link', 'apply_public', 'set_leave', 'clear_leave']), until: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullish(), reason: z.string().trim().max(500).nullish() });
export const POST = admin(async (req, { params }) => {
  const id = intParam(params.id); const { action, reason, until } = await body(req, schema);
  const a = await one<any>('SELECT a.*, p.full_name FROM team_accounts a JOIN team_profiles p ON p.id=a.profile_id WHERE a.id=$1', [id]); if (!a) return fail('Not found', 404);
  const set = (status: string, extra = '') => query(`UPDATE team_accounts SET status=$2 ${extra}, updated_at=now() WHERE id=$1`, [id, status]);
  switch (action) {
    case 'approve':
      if (!['Pending Approval', 'Rejected'].includes(a.status)) return fail('Only profiles waiting for approval can be approved.', 409);
      await set('Approved', ', approved_at=now(), rejection_reason=NULL');
      await notifyMember(id, 'Your account is approved', 'Welcome to the team portal.', '/team/dashboard', 'account'); break;
    case 'reject':
      if (!['Pending Approval', 'Approved'].includes(a.status)) return fail('This profile cannot be rejected now.', 409);
      if (!reason) return fail('Please give a rejection reason.', 422, { fields: { reason: 'Required' } });
      await query("UPDATE team_accounts SET status='Rejected', rejection_reason=$2, updated_at=now() WHERE id=$1", [id, reason]); await revokeSessions(id); break;
    case 'suspend':
      if (a.status !== 'Approved') return fail('Only approved members can be suspended.', 409);
      await set('Suspended'); await revokeSessions(id); break;
    case 'reactivate':
      if (a.status !== 'Suspended') return fail('This member is not suspended.', 409);
      await set('Approved'); await notifyMember(id, 'Your account is active again', null, '/team/dashboard', 'account'); break;
    case 'archive': await query('UPDATE team_accounts SET archived=true, updated_at=now() WHERE id=$1', [id]); await revokeSessions(id); break;
    case 'unarchive': await query('UPDATE team_accounts SET archived=false, updated_at=now() WHERE id=$1', [id]); break;
    case 'revoke_sessions': await revokeSessions(id); break;
    case 'reinvite': {
      if (a.status !== 'Invited') return fail('A new invitation can only be created while the member has not accepted yet.', 409);
      const inv = await makeInvite(id); const m = await tryEmailInvite(a.email, a.full_name, inv.link); await logTeam(id, 'admin', 'reinvited');
      return json({ ok: true, invite_link: inv.link, expires_hours: inv.expires_hours, emailed: m.emailed });
    }
    case 'reset_link': {
      if (!['Approved', 'Profile Incomplete'].includes(a.status)) return fail('A reset link can only be made for active members.', 409);
      const token = newToken();
      await query('UPDATE team_password_resets SET used_at=now() WHERE account_id=$1 AND used_at IS NULL', [id]);
      await query("INSERT INTO team_password_resets(account_id, token_hash, expires_at) VALUES ($1,$2, now() + interval '1 hour')", [id, hashToken(token)]);
      const link = `${process.env.APP_URL || ''}/team/reset?token=${token}`; let emailed = false;
      if (mailConfigured()) emailed = (await sendMail({ to: a.email, subject: 'Reset your QEVANTRIVO team password', text: `Use this link within 1 hour:\n${link}` })).ok;
      await logTeam(id, 'admin', 'reset_link_created');
      return json({ ok: true, reset_link: link, expires_minutes: 60, emailed });
    }
    case 'set_leave': if (!until || until < new Date().toISOString().slice(0, 10)) return fail('Choose a leave end date that is today or later.', 422); await query('UPDATE team_accounts SET on_leave_until=$2 WHERE id=$1', [id, until]); break;
    case 'clear_leave': await query('UPDATE team_accounts SET on_leave_until=NULL WHERE id=$1', [id]); break;
    case 'apply_public': {
      await query('UPDATE team_profiles SET short_bio=left($2,240), photo_id=coalesce($3,photo_id), job_title=coalesce($4,job_title), location=coalesce($5,location), updated_at=now() WHERE id=$1', [a.profile_id, a.bio, a.photo_id, a.designation, a.location]);
      await query('UPDATE team_accounts SET public_sync_pending=false WHERE id=$1', [id]); break;
    }
  }
  await logTeam(id, 'admin', action, reason ?? null);
  return json({ ok: true });
});
