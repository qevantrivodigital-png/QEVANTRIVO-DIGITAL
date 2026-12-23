import { NextRequest } from 'next/server';
import { fail, handleError } from './api';
import { getClient, ClientAccount } from './client-auth';

type Ctx = { params: Promise<Record<string, string>> };
type Handler = (req: NextRequest, ctx: { client: ClientAccount; params: Record<string, string> }) => Promise<Response>;

export function checkOrigin(req: NextRequest) {
  if (['GET', 'HEAD'].includes(req.method)) return true;
  const origin = req.headers.get('origin'); const host = req.headers.get('host');
  return !(origin && host && new URL(origin).host !== host);
}
/** Wraps a signed-in-client API handler: session check, CSRF origin check, error handling. Identity is resolved server-side only. */
export function account(handler: Handler) {
  return async (req: NextRequest, ctx: Ctx) => {
    try {
      const me = await getClient();
      if (!me) return fail('Please sign in to continue.', 401);
      if (!checkOrigin(req)) return fail('Bad origin', 403);
      return await handler(req, { client: me, params: await ctx.params });
    } catch (e) { return handleError(e); }
  };
}
