import { NextRequest } from 'next/server';
import { z } from 'zod';
import { fail, json, handleError } from '@/lib/api';
import { query } from '@/lib/db';
import { hit } from '@/lib/ratelimit';

/** Stores the address only. No email is sent (SMTP/newsletter provider is not configured). */
export async function POST(req: NextRequest) {
  try {
    const ip = (req.headers.get('x-forwarded-for') || 'local').split(',')[0].trim();
    if (!(await hit(`newsletter:${ip}`, 5, 600)).allowed) return fail('Too many attempts. Please try again later.', 429);
    const d = z.object({ email: z.string().trim().toLowerCase().email().max(200), source: z.string().max(80).optional() }).parse(await req.json().catch(() => ({})));
    await query('INSERT INTO cms_subscribers(email,source) VALUES ($1,$2) ON CONFLICT (email) DO NOTHING', [d.email, d.source ?? null]);
    return json({ ok: true });
  } catch (e) { return handleError(e); }
}
