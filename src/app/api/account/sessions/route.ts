import { z } from 'zod';
import { cookies } from 'next/headers';
import { account } from '@/lib/account-api';
import { body, json } from '@/lib/api';
import { query } from '@/lib/db';
import { hashToken } from '@/lib/auth';
import { CLIENT_COOKIE } from '@/lib/client-auth';

const cur = async () => { const t = (await cookies()).get(CLIENT_COOKIE)?.value; return t ? hashToken(t) : ''; };
export const GET = account(async (_r, { client }) => {
  const h = await cur();
  const rows = await query<any>('SELECT id, created_at, expires_at, (token_hash=$2) AS current FROM client_sessions WHERE account_id=$1 AND expires_at>now() ORDER BY created_at DESC', [client.id, h]);
  return json({ items: rows });
});
// Sign out every other device (the current session is kept).
export const DELETE = account(async (req, { client }) => {
  await body(req, z.object({ all: z.literal(true) }));
  await query('DELETE FROM client_sessions WHERE account_id=$1 AND token_hash<>$2', [client.id, await cur()]);
  return json({ ok: true });
});
