import { admin, body, fail, intParam, json } from '@/lib/api';
import { one, query, logActivity } from '@/lib/db';
import { inquiryPatch } from '@/lib/schemas';
import { patch } from '@/lib/sql';

export const GET = admin(async (_r, { params }) => {
  const id = intParam(params.id);
  const item = await one('SELECT * FROM inquiries WHERE id=$1', [id]);
  if (!item) return fail('Not found', 404);
  const notes = await query(
    `SELECT n.id, n.body, n.created_at, a.name AS author FROM inquiry_notes n LEFT JOIN admins a ON a.id=n.admin_id WHERE inquiry_id=$1 ORDER BY n.created_at DESC`, [id]);
  const client = item.client_id ? await one('SELECT id,name FROM clients WHERE id=$1', [item.client_id]) : null;
  const projects = await query('SELECT id,title,status FROM projects WHERE inquiry_id=$1', [id]);
  await query(`UPDATE notifications SET read=TRUE WHERE link=$1`, [`/admin/inquiries/${id}`]);
  return json({ item, notes, client, projects });
});

export const PATCH = admin(async (req, { params }) => {
  const id = intParam(params.id);
  const d = await body(req, inquiryPatch);
  const row = await patch('inquiries', 'id', id, d, ['status', 'archived', 'client_id'], ', updated_at=now()');
  if (!row) return fail('Not found', 404);
  if (d.status) await logActivity(`Inquiry #${id} status changed to ${d.status}`);
  if (d.archived !== undefined) await logActivity(`Inquiry #${id} ${d.archived ? 'archived' : 'restored'}`);
  return json({ item: row });
});

export const DELETE = admin(async (_r, { params }) => {
  const id = intParam(params.id);
  await query('DELETE FROM inquiries WHERE id=$1', [id]);
  await logActivity(`Inquiry #${id} deleted`);
  return json({ ok: true });
});
