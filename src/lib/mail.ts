import nodemailer from 'nodemailer';

export const mailConfigured = () => Boolean(process.env.SMTP_HOST && process.env.SMTP_FROM);

export async function sendMail(opts: { to: string; subject: string; text: string; replyTo?: string }): Promise<{ ok: boolean; error?: string }> {
  if (!mailConfigured()) return { ok: false, error: 'Email is not configured (SMTP_* environment variables are missing).' };
  try {
    const transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true',
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    });
    await transport.sendMail({ from: process.env.SMTP_FROM, to: opts.to, subject: opts.subject, text: opts.text, replyTo: opts.replyTo });
    return { ok: true };
  } catch (e: any) {
    return { ok: false, error: e?.message || 'Failed to send email.' };
  }
}
