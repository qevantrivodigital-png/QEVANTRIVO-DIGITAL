import { z } from 'zod';
import { admin, body, intParam, json } from '@/lib/api';
import { query } from '@/lib/db';
import { notifyClient } from '@/lib/portal';

export const GET = admin(async (_r, { params }) => {
  const a = intParam(params.accountId);
  const items = await query(`SELECT id, sender, sender_name, body, created_at FROM portal_messages WHERE account_id=$1 AND registration_id IS NULL ORDER BY created_at ASC LIMIT 300`, [a]);
  await query(`UPDATE portal_messages SET read_by_admin=TRUE WHERE account_id=$1 AND registration_id IS NULL AND sender='client'`, [a]);
  return json({ items });
});
export const POST = admin(async (req, { params, admin: me }) => {
  const a = intParam(params.accountId); const d = await body(req, z.object({ body: z.string().trim().min(1, 'Write a message first.').max(3000) }));
  await query(`INSERT INTO portal_messages(account_id,registration_id,sender,sender_name,body,read_by_admin) VALUES ($1,NULL,'team',$2,$3,TRUE)`, [a, me.name || 'QEVANTRIVO Team', d.body]);
  await notifyClient(a, 'New message from the team', d.body.slice(0, 120), '/account/support');
  return json({ ok: true }, 201);
});
