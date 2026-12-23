import { admin, body, fail, intParam, json } from '@/lib/api';
import { one, query, logActivity } from '@/lib/db';
import { clientSchema } from '@/lib/schemas';

export const GET = admin(async (_r, { params }) => {
  const id = intParam(params.id);
  const item = await one('SELECT * FROM clients WHERE id=$1', [id]);
  if (!item) return fail('Not found', 404);
  const inquiries = await query('SELECT id,service_slug,status,created_at FROM inquiries WHERE client_id=$1 ORDER BY created_at DESC', [id]);
  const projects = await query('SELECT id,title,service_slug,status,progress,deadline FROM projects WHERE client_id=$1 ORDER BY created_at DESC', [id]);
  return json({ item, inquiries, projects });
});
export const PUT = admin(async (req, { params }) => {
  const id = intParam(params.id);
  const d = await body(req, clientSchema);
  const row = await one('UPDATE clients SET name=$1,email=$2,phone=$3,company=$4,notes=$5,updated_at=now() WHERE id=$6 RETURNING *', [d.name, d.email, d.phone, d.company, d.notes, id]);
  if (!row) return fail('Not found', 404);
  return json({ item: row });
});
export const DELETE = admin(async (_r, { params }) => {
  const id = intParam(params.id);
  await query('DELETE FROM clients WHERE id=$1', [id]);
  await logActivity(`Client #${id} deleted`);
  return json({ ok: true });
});
