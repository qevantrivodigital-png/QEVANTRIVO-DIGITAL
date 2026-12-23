import { z } from 'zod';
import { admin, body, fail, intParam, json } from '@/lib/api';
import { one, query, logActivity } from '@/lib/db';
import { mailConfigured, sendMail } from '@/lib/mail';

export const POST = admin(async (req, { params, admin: me }) => {
  const id = intParam(params.id);
  const d = await body(req, z.object({ subject: z.string().trim().min(2).max(200), message: z.string().trim().min(5).max(8000) }));
  if (!mailConfigured()) return fail('Email is not configured on this server. Set the SMTP_* variables to enable replies — nothing was sent.', 503);
  const inq = await one<{ email: string; name: string }>('SELECT email, name FROM inquiries WHERE id=$1', [id]);
  if (!inq) return fail('Not found', 404);
  const res = await sendMail({ to: inq.email, subject: d.subject, text: d.message });
  if (!res.ok) return fail(`Email failed to send: ${res.error}`, 502);
  await query('INSERT INTO inquiry_notes(inquiry_id, admin_id, body) VALUES ($1,$2,$3)', [id, me.id, `Email sent to ${inq.email} — "${d.subject}"`]);
  await logActivity(`Email reply sent for inquiry #${id}`);
  return json({ ok: true });
});
