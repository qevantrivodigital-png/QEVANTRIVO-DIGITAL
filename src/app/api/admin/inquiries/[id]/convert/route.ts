import { admin, fail, intParam, json } from '@/lib/api';
import { one, query, logActivity } from '@/lib/db';

/** Turn an inquiry into a client (re-using an existing client with the same email) + a Planning project. */
export const POST = admin(async (_r, { params }) => {
  const id = intParam(params.id);
  const inq = await one<any>('SELECT * FROM inquiries WHERE id=$1', [id]);
  if (!inq) return fail('Not found', 404);
  let clientId = inq.client_id as number | null;
  if (!clientId) {
    const existing = await one<{ id: number }>('SELECT id FROM clients WHERE lower(email)=lower($1) LIMIT 1', [inq.email]);
    clientId = existing?.id ?? (await one<{ id: number }>('INSERT INTO clients(name,email,phone,company) VALUES ($1,$2,$3,$4) RETURNING id', [inq.name, inq.email, inq.phone, inq.company]))!.id;
    await query('UPDATE inquiries SET client_id=$1, updated_at=now() WHERE id=$2', [clientId, id]);
  }
  const project = await one<{ id: number }>(
    `INSERT INTO projects(client_id, inquiry_id, service_slug, title, description, status) VALUES ($1,$2,$3,$4,$5,'Planning') RETURNING id`,
    [clientId, id, inq.service_slug, `${inq.company || inq.name} — project`, inq.details]);
  await query('INSERT INTO project_history(project_id, event) VALUES ($1,$2)', [project!.id, `Project created from inquiry #${id}`]);
  await logActivity(`Project #${project!.id} created from inquiry #${id}`);
  return json({ clientId, projectId: project!.id }, 201);
});
