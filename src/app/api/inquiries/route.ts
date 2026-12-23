import { NextRequest } from 'next/server';
import { fail, json, handleError } from '@/lib/api';
import { inquirySchema } from '@/lib/schemas';
import { query, one, logActivity } from '@/lib/db';
import { hit } from '@/lib/ratelimit';
import { clientMeta } from '@/lib/auth';
import { serviceTitle } from '@/lib/constants';
import { mailConfigured, sendMail } from '@/lib/mail';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const origin = req.headers.get('origin');
    if (origin && origin.replace(/^https?:\/\//, '') !== req.headers.get('host')) return fail('Bad origin', 403);

    let raw: any;
    try { raw = await req.json(); } catch { return fail('Invalid request.', 400); }

    // Spam protection: honeypot + minimum fill time + per-IP rate limits
    if (raw?.website) return json({ ok: true }); // silently drop bots
    if (typeof raw?.startedAt === 'number' && Date.now() - raw.startedAt < 3000) {
      return fail('That was submitted too quickly. Please review your details and try again.', 429);
    }
    const { ip } = await clientMeta();
    const a = await hit(`inq:hour:${ip}`, 5, 3600);
    const b = await hit(`inq:day:${ip}`, 15, 86400);
    if (!a.allowed || !b.allowed) return fail('Too many submissions from your network. Please try again later.', 429);

    const d = inquirySchema.parse(raw);
    const svc = await one('SELECT slug FROM services WHERE slug=$1 AND visible', [d.service]);
    if (!svc) return fail('Selected service is not available.', 422);

    const row = await one<{ id: number }>(
      `INSERT INTO inquiries(name,email,phone,company,service_slug,budget,details,ip) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
      [d.name, d.email, d.phone, d.company, d.service, d.budget, d.details, ip],
    );
    await query('INSERT INTO notifications(title,body,link) VALUES ($1,$2,$3)', [
      `New inquiry from ${d.name}`, `${serviceTitle(d.service)}${d.company ? ' · ' + d.company : ''}`, `/admin/inquiries/${row!.id}`,
    ]);
    await logActivity(`New inquiry #${row!.id} received (${serviceTitle(d.service)})`);

    // Optional email alert to admins who opted in. Failure never blocks the client's submission.
    if (mailConfigured()) {
      const admins = await query<{ email: string }>('SELECT email FROM admins WHERE notify_email AND status=\'Active\'');
      for (const a of admins) {
        void sendMail({ to: a.email, subject: `New QEVANTRIVO inquiry: ${d.name}`, text: `${d.name} <${d.email}> asked about ${serviceTitle(d.service)}.\n\n${d.details}`, replyTo: d.email });
      }
    }
    return json({ ok: true, reference: `QV-${String(row!.id).padStart(5, '0')}` }, 201);
  } catch (e) {
    return handleError(e);
  }
}
