import { NextRequest } from 'next/server';
import { z } from 'zod';
import { json, handleError } from '@/lib/api';
import { one, query } from '@/lib/db';
import { clientMeta, hashToken, newToken } from '@/lib/auth';
import { hit } from '@/lib/ratelimit';
import { mailConfigured, sendMail } from '@/lib/mail';

export async function POST(req: NextRequest) {
  try {
    const { email } = z.object({ email: z.string().trim().email() }).parse(await req.json().catch(() => ({})));
    const { ip } = await clientMeta();
    const r = await hit(`forgot:${ip}`, 5, 3600);
    const generic = { ok: true, message: 'If that email belongs to the administrator account, a reset link has been issued.' };
    if (!r.allowed) return json(generic);
    const admin = await one<{ id: number; email: string }>('SELECT id, email FROM admins WHERE lower(email)=lower($1) AND status=\'Active\'', [email]);
    if (admin) {
      const token = newToken();
      await query('INSERT INTO password_resets(admin_id, token_hash, expires_at) VALUES ($1,$2, now() + interval \'30 minutes\')', [admin.id, hashToken(token)]);
      const link = `${process.env.APP_URL || 'http://localhost:3000'}/admin/reset-password?token=${token}`;
      if (mailConfigured()) {
        await sendMail({ to: admin.email, subject: 'Reset your QEVANTRIVO admin password', text: `Use this link within 30 minutes to set a new password:\n\n${link}\n\nIf you did not request this, ignore this email.` });
      } else {
        // No SMTP configured: the link is written to the SERVER log only (never returned to the browser).
        console.warn(`[password-reset] SMTP not configured. Reset link for ${admin.email}: ${link}`);
      }
    }
    return json(generic);
  } catch (e) { return handleError(e); }
}
