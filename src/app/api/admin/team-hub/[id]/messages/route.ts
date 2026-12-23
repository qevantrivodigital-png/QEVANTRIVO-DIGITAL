import { z } from 'zod';
import { admin, json, fail, intParam } from '@/lib/api';
import { one, query } from '@/lib/db';
import { storeTeamFile } from '@/lib/team-portal';
import { notifyMember } from '@/lib/team-auth';

export const GET = admin(async (_req, { params }) => {
  const id = intParam(params.id);
  const rows = await query(`SELECT m.id, m.sender, m.sender_name, m.body, m.created_at, m.file_id, f.name AS file_name FROM team_messages m LEFT JOIN team_files f ON f.id=m.file_id WHERE m.scope='direct' AND m.account_id=$1 ORDER BY m.created_at ASC LIMIT 300`, [id]);
  await query("UPDATE team_messages SET read_by_admin=true WHERE scope='direct' AND account_id=$1 AND sender='member' AND NOT read_by_admin", [id]);
  return json({ rows });
});
export const POST = admin(async (req, { params, admin: adm }) => {
  const id = intParam(params.id);
  if (!(await one("SELECT 1 AS x FROM team_accounts WHERE id=$1 AND status='Approved'", [id]))) return fail('Messages can only be sent to approved members.', 409);
  let text = ''; let file: File | null = null;
  if ((req.headers.get('content-type') || '').includes('multipart/form-data')) { const fd = await req.formData(); text = String(fd.get('body') || ''); const f = fd.get('file'); if (f instanceof File && f.size > 0) file = f; }
  else text = String((await req.json().catch(() => ({})))?.body || '');
  text = text.trim(); if (!text && !file) return fail('Write a message first.', 422); if (text.length > 4000) return fail('Message is too long.', 422);
  let fileId: string | null = null;
  if (file) { const r = await storeTeamFile({ file, accountId: id, registrationId: null, taskId: null, by: 'admin' }); if ('error' in r) return fail(r.error, 422); fileId = r.id; }
  const name = (adm as any).name || (adm as any).email || 'Admin';
  await query(`INSERT INTO team_messages(scope,account_id,sender,sender_name,body,file_id,read_by_admin) VALUES ('direct',$1,'admin',$2,$3,$4,true)`, [id, name, text || '(attachment)', fileId]);
  await notifyMember(id, 'New message from admin', text.slice(0, 120), '/team/messages', 'message');
  return json({ ok: true }, 201);
});
