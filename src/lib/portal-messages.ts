import { z } from 'zod';
import { NextRequest } from 'next/server';
import { body, fail, json } from './api';
import { one, query } from './db';
import { hit } from './ratelimit';
import { notifyAdmin } from './portal';
import type { ClientAccount } from './client-auth';

const schema = z.object({ body: z.string().trim().min(1, 'Write a message first.').max(3000), file_id: z.string().uuid().optional() });
const sel = `SELECT m.id, m.sender, m.sender_name, m.body, m.created_at, m.read_by_client, m.file_id, f.name AS file_name FROM portal_messages m LEFT JOIN registration_files f ON f.id=m.file_id`;

/** Conversation for one project (regId) or the general support thread (regId = null). Caller must have verified ownership of regId. */
export async function listMessages(client: ClientAccount, regId: number | null) {
  const where = regId === null ? 'm.registration_id IS NULL' : 'm.registration_id=$2';
  const params: unknown[] = regId === null ? [client.id] : [client.id, regId];
  const items = await query<any>(`${sel} WHERE m.account_id=$1 AND ${where} ORDER BY m.created_at ASC LIMIT 300`, params);
  await query(`UPDATE portal_messages m SET read_by_client=TRUE WHERE m.account_id=$1 AND sender='team' AND NOT read_by_client AND ${where}`, params);
  return items;
}
export async function postMessage(req: NextRequest, client: ClientAccount, regId: number | null, ref: string) {
  const d = await body(req, schema);
  if (!(await hit(`pmsg:${client.id}`, 40, 3600)).allowed) return fail('Too many messages. Please try again later.', 429);
  if (d.file_id) {
    const ok = regId !== null && (await one('SELECT 1 AS x FROM registration_files WHERE id=$1 AND registration_id=$2', [d.file_id, regId]));
    if (!ok) return fail('Attachment not found.', 400);
  }
  const prof = await one<{ display_name: string | null }>('SELECT display_name FROM client_profiles WHERE account_id=$1', [client.id]);
  const name = prof?.display_name || client.name || client.email;
  const row = await one('INSERT INTO portal_messages(account_id, registration_id, sender, sender_name, body, file_id, read_by_client) VALUES ($1,$2,\'client\',$3,$4,$5,TRUE) RETURNING id', [client.id, regId, name, d.body, d.file_id ?? null]);
  await notifyAdmin('New client message', `${name} wrote in ${ref}.`, regId ? `/admin/portal/${regId}` : '/admin/support');
  return json({ ok: true, id: (row as any).id }, 201);
}
