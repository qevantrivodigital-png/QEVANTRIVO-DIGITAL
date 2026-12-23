import { admin, body, json } from '@/lib/api';
import { query, one, logActivity } from '@/lib/db';
import { projectSchema } from '@/lib/schemas';

export const GET = admin(async (req) => {
  const status = req.nextUrl.searchParams.get('status');
  const rows = await query(
    `SELECT p.*, c.name AS client_name FROM projects p LEFT JOIN clients c ON c.id=p.client_id ${status ? 'WHERE p.status=$1' : ''} ORDER BY p.created_at DESC LIMIT 500`, status ? [status] : []);
  return json({ items: rows });
});
export const POST = admin(async (req) => {
  const d = await body(req, projectSchema);
  const row = await one(
    `INSERT INTO projects(client_id,inquiry_id,service_slug,title,description,status,progress,deadline) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
    [d.client_id ?? null, d.inquiry_id ?? null, d.service_slug, d.title, d.description, d.status, d.progress, d.deadline]);
  await query('INSERT INTO project_history(project_id,event) VALUES ($1,$2)', [row.id, 'Project created']);
  await logActivity(`Project "${d.title}" created`);
  return json({ item: row }, 201);
});
