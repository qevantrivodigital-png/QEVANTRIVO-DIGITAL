import { NextRequest } from 'next/server';
import { fail, handleError } from './api';
import { getTeamMember, TeamMember } from './team-auth';
import { query } from './db';

type Ctx = { params: Promise<Record<string, string>> };
type Handler = (req: NextRequest, ctx: { me: TeamMember; params: Record<string, string> }) => Promise<Response>;

function originOk(req: NextRequest) {
  if (['GET', 'HEAD'].includes(req.method)) return true;
  const o = req.headers.get('origin'); const h = req.headers.get('host');
  return !(o && h && new URL(o).host !== h);
}
/** Member API wrapper: session + current-status check on every request, CSRF origin check, error handling. Identity comes only from the session. */
export function member(handler: Handler, opts: { allowIncomplete?: boolean } = {}) {
  return async (req: NextRequest, ctx: Ctx) => {
    try {
      const me = await getTeamMember();
      if (!me) return fail('Please sign in to continue.', 401);
      if (me.status !== 'Approved' && !(opts.allowIncomplete && me.status === 'Profile Incomplete')) return fail('Your account is not active yet.', 403);
      if (!originOk(req)) return fail('Bad origin', 403);
      if (Math.random() < 0.2) void query('UPDATE team_accounts SET last_seen_at=now() WHERE id=$1', [me.id]).catch(() => {});
      return await handler(req, { me, params: await ctx.params });
    } catch (e) { return handleError(e); }
  };
}
export { originOk };
