import { NextRequest } from 'next/server';
import { z } from 'zod';
import { fail, json, handleError } from '@/lib/api';
import { authenticate, clientMeta, createSession } from '@/lib/auth';
import { count, record, clear } from '@/lib/ratelimit';

const schema = z.object({ email: z.string().trim().email().max(200), password: z.string().min(1).max(200) });

export async function POST(req: NextRequest) {
  try {
    const origin = req.headers.get('origin');
    if (origin && new URL(origin).host !== req.headers.get('host')) return fail('Bad origin', 403);
    const parsed = schema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return fail('Enter a valid email and password.', 422);
    const { ip } = await clientMeta();
    const email = parsed.data.email.toLowerCase();
    const kIp = `login:ip:${ip}`; const kEm = `login:email:${email}`;
    // Max 8 failed attempts / 15 min per IP and per email
    const [nIp, nEm] = await Promise.all([count(kIp, 900), count(kEm, 900)]);
    if (nIp >= 8 || nEm >= 8) {
      return fail('Too many failed attempts. Please wait 15 minutes and try again.', 429);
    }
    const id = await authenticate(email, parsed.data.password);
    if (!id) { await Promise.all([record(kIp), record(kEm)]); return fail('Incorrect email or password.', 401); }
    await clear(kEm);
    await createSession(id);
    return json({ ok: true });
  } catch (e) { return handleError(e); }
}
