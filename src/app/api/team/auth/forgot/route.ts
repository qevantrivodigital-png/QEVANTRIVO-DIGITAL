import { NextRequest } from 'next/server';
import { z } from 'zod';
import { fail, json, handleError } from '@/lib/api';
import { hashToken, newToken, clientMeta } from '@/lib/auth';
import { hit } from '@/lib/ratelimit';
import { one, query } from '@/lib/db';
import { mailConfigured, sendMail } from '@/lib/mail';
import { originOk } from '@/lib/team-api';
import { notifyAdminTeam } from '@/lib/team-auth';

const schema = z.object({ email: z.string().trim().email().max(200) });
export async function POST(req: NextRequest) {
  try {
    if (!originOk(req)) return fail('Bad origin', 403);
    const p = schema.safeParse(await req.json().catch(() => null)); if (!p.success) return fail('Enter a valid email.', 422);
    const { ip } = await clientMeta();
    if (!(await hit(`tforgot:${ip}`, 5, 900)).allowed) return fail('Too many requests. Please try again later.', 429);
    const acc = await one<any>("SELECT id, email FROM team_accounts WHERE lower(email)=$1 AND status IN ('Approved','Profile Incomplete') AND NOT archived", [p.data.email.toLowerCase()]);
    if (acc) {
      const token = newToken();
      await query("UPDATE team_password_resets SET used_at=now() WHERE account_id=$1 AND used_at IS NULL", [acc.id]);
      await query("INSERT INTO team_password_resets(account_id, token_hash, expires_at) VALUES ($1,$2, now() + interval '1 hour')", [acc.id, hashToken(token)]);
      const link = `${process.env.APP_URL || ''}/team/reset?token=${token}`;
      if (mailConfigured()) await sendMail({ to: acc.email, subject: 'Reset your QEVANTRIVO team password', text: `Use this link within 1 hour to set a new password:\n${link}\n\nIf you did not ask for this, ignore this email.` });
      else await notifyAdminTeam('Team password reset requested', `${acc.email} asked for a password reset. Email is not configured: generate a reset link from the member page.`, '/admin/team-hub');
    }
    // Same response whether or not the account exists.
    return json({ ok: true, message: 'If that email belongs to a team account, a reset link has been prepared.' });
  } catch (e) { return handleError(e); }
}
