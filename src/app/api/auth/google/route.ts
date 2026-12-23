import { NextRequest } from 'next/server';
import { z } from 'zod';
import { body, fail, handleError, json } from '@/lib/api';
import { checkOrigin } from '@/lib/account-api';
import { verifyGoogleToken, googleConfigured, safeNext } from '@/lib/client-auth';
import { clientMeta } from '@/lib/auth';
import { hit } from '@/lib/ratelimit';
import { googleLogin } from '@/lib/google-login';

/** Unified Google sign-in. The role is resolved on the server from the database; the request can only state which login page it came from. */
export async function POST(req: NextRequest) {
  try {
    if (!checkOrigin(req)) return fail('Bad origin', 403);
    if (!googleConfigured()) return fail('Google sign-in is not configured on this website yet.', 503);
    const { ip } = await clientMeta();
    if (!(await hit(`gauth:${ip}`, 20, 900)).allowed) return fail('Too many attempts. Please try again later.', 429);
    const d = await body(req, z.object({ credential: z.string().min(20).max(4000), intent: z.enum(['auto', 'admin', 'team']).default('auto'), next: z.string().max(300).optional() }));
    let g; try { g = await verifyGoogleToken(d.credential); } catch { return fail('Google sign-in could not be verified. Please try again.', 401); }
    const r = await googleLogin(g, d.intent);
    if (!r.ok) return fail(r.error, r.status);
    return json({ ok: true, role: r.role, next: r.role === 'client' && d.next ? safeNext(d.next) : r.next });
  } catch (e) { return handleError(e); }
}
