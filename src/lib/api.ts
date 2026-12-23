import { invalidatePublic } from './cache';
import { NextRequest, NextResponse } from 'next/server';
import { ZodError, ZodSchema } from 'zod';
import { getAdmin, Admin } from './auth';

export const json = (data: unknown, status = 200) => NextResponse.json(data, { status });
export const fail = (message: string, status = 400, extra?: object) => NextResponse.json({ error: message, ...extra }, { status });

type Ctx = { params: Promise<Record<string, string>> };
type Handler = (req: NextRequest, ctx: { admin: Admin & { sessionId: number }; params: Record<string, string> }) => Promise<Response>;

/** Wraps an admin API handler: server-side session check, CSRF origin check on mutations, error handling. */
export function admin(handler: Handler) {
  return async (req: NextRequest, ctx: Ctx) => {
    try {
      const me = await getAdmin();
      if (!me) return fail('Unauthorized', 401);
      if (!['GET', 'HEAD'].includes(req.method)) {
        const origin = req.headers.get('origin');
        const host = req.headers.get('host');
        if (origin && host && new URL(origin).host !== host) return fail('Bad origin', 403);
      }
      const res = await handler(req, { admin: me, params: await ctx.params });
      // Any successful admin change may alter public content: drop the shared public cache so edits appear immediately.
      if (!['GET', 'HEAD'].includes(req.method) && res.status < 400) {
        invalidatePublic();
        // Keep the AI assistant's knowledge in step with the website (debounced, background, never blocks or fails the request).
        if (!req.nextUrl.pathname.includes('/ai-knowledge')) import('./ai-knowledge').then((m) => m.scheduleKnowledgeSync()).catch(() => {});
      }
      return res;
    } catch (e) {
      return handleError(e);
    }
  };
}

export function handleError(e: unknown) {
  if (e instanceof ZodError) {
    return fail(e.issues[0]?.message || 'Invalid input', 422, { fields: Object.fromEntries(e.issues.map((i) => [i.path.join('.'), i.message])) });
  }
  const code = (e as any)?.code;
  if (code === '23505') return fail('That record already exists.', 409);
  if (code === '23503') return fail('This record is linked to other data.', 409);
  console.error(e);
  return fail('Something went wrong on the server.', 500);
}

export async function body<T>(req: NextRequest, schema: ZodSchema<T>): Promise<T> {
  let raw: unknown;
  try { raw = await req.json(); } catch { throw new ZodError([{ code: 'custom', path: [], message: 'Invalid JSON body' }]); }
  return schema.parse(raw);
}

export const intParam = (v: string) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 0) throw new ZodError([{ code: 'custom', path: [], message: 'Invalid id' }]);
  return n;
};

/** Like admin(), but only the Primary Admin may call it. The check is made on the server from the database row, never from the client. */
export function primaryAdmin(handler: Handler) {
  return admin(async (req, ctx) => (ctx.admin.is_primary ? handler(req, ctx) : fail('Only the Primary Admin can do this.', 403)));
}
