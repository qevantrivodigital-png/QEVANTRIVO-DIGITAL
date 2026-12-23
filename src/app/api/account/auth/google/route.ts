import { NextRequest } from 'next/server';
import { z } from 'zod';
import { body, fail, handleError, json } from '@/lib/api';
import { checkOrigin } from '@/lib/account-api';
import { createClientSession, verifyGoogleToken, googleConfigured } from '@/lib/client-auth';
import { clientMeta } from '@/lib/auth';
import { hit } from '@/lib/ratelimit';

export async function POST(req: NextRequest) {
  try {
    if (!checkOrigin(req)) return fail('Bad origin', 403);
    if (!googleConfigured()) return fail('Google sign-in is not configured on this website yet.', 503);
    const { ip } = await clientMeta();
    if (!(await hit(`gauth:${ip}`, 20, 900)).allowed) return fail('Too many attempts. Please try again later.', 429);
    const { credential } = await body(req, z.object({ credential: z.string().min(20).max(4000) }));
    let g; try { g = await verifyGoogleToken(credential); } catch { return fail('Google sign-in could not be verified. Please try again.', 401); }
    await createClientSession(g);
    return json({ ok: true });
  } catch (e) { return handleError(e); }
}
