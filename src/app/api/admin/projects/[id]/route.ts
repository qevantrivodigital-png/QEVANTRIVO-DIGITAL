import { admin, body, fail, intParam, json } from '@/lib/api';
import { one, query, logActivity } from '@/lib/db';
import { projectSchema } from '@/lib/schemas';

export const GET = admin(async (_r, { params }) => {
  const id = intParam(params.id);
  const item = await one('SELECT p.*, c.name AS client_name FROM projects p LEFT JOIN clients c ON c.id=p.client_id WHERE p.id=$1', [id]);
  if (!item) return fail('Not found', 404);
  const history = await query('SELECT id,event,created_at FROM project_history WHERE project_id=$1 ORDER BY created_at DESC', [id]);
  return json({ item, history });
});
export const PUT = admin(async (req, { params }) => {
  const id = intParam(params.id);
  const d = await body(req, projectSchema);
  const old = await one<any>('SELECT status, progress FROM projects WHERE id=$1', [id]);
  if (!old) return fail('Not found', 404);
  const row = await one(
    `UPDATE projects SET client_id=$1,inquiry_id=$2,service_slug=$3,title=$4,description=$5,status=$6,progress=$7,deadline=$8,updated_at=now() WHERE id=$9 RETURNING *`,
    [d.client_id ?? null, d.inquiry_id ?? null, d.service_slug, d.title, d.description, d.status, d.progress, d.deadline, id]);
  if (old.status !== d.status) await query('INSERT INTO project_history(project_id,event) VALUES ($1,$2)', [id, `Status changed: ${old.status} → ${d.status}`]);
  if (old.progress !== d.progress) await query('INSERT INTO project_history(project_id,event) VALUES ($1,$2)', [id, `Progress updated: ${old.progress}% → ${d.progress}%`]);
  if (old.status !== d.status) await logActivity(`Project "${d.title}" is now ${d.status}`);
  return json({ item: row });
});
export const DELETE = admin(async (_r, { params }) => {
  const id = intParam(params.id);
  await query('DELETE FROM projects WHERE id=$1', [id]);
  await logActivity(`Project #${id} deleted`);
  return json({ ok: true });
});
