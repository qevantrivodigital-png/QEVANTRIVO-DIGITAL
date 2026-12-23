import { NextRequest } from 'next/server';
import { fail, handleError, json } from '@/lib/api';
import { getClient } from '@/lib/client-auth';
import { getAiConfig, getAiSettings } from '@/lib/assistant-data';
import { buildView } from '@/lib/assistant-engine';
import { resolveConv } from '@/lib/assistant-session';

export const dynamic = 'force-dynamic';
// Returns the caller's own conversation only (HttpOnly token or owning account). Never cached.
export async function GET(_req: NextRequest) {
  try {
    const [client, settings, cfg] = await Promise.all([getClient(), getAiSettings(), getAiConfig()]);
    const conv = await resolveConv(client, false);
    const ctx = { client, settings, cfg };
    const res = json({ view: conv ? await buildView(conv, ctx) : null, signedIn: !!client });
    res.headers.set('Cache-Control', 'private, no-store');
    return res;
  } catch (e) { return handleError(e); }
}
