import { admin, body, json } from '@/lib/api';
import { query, one, logActivity } from '@/lib/db';
import { clientSchema } from '@/lib/schemas';

export const GET = admin(async (req) => {
  const q = req.nextUrl.searchParams.get('q')?.trim();
  const rows = await query(
    `SELECT c.*, (SELECT count(*) FROM inquiries i WHERE i.client_id=c.id)::int AS inquiries, (SELECT count(*) FROM projects p WHERE p.client_id=c.id)::int AS projects
     FROM clients c ${q ? 'WHERE c.name ILIKE $1 OR c.email ILIKE $1 OR c.company ILIKE $1' : ''} ORDER BY c.created_at DESC LIMIT 500`, q ? [`%${q}%`] : []);
  return json({ items: rows });
});
export const POST = admin(async (req) => {
  const d = await body(req, clientSchema);
  const row = await one('INSERT INTO clients(name,email,phone,company,notes) VALUES ($1,$2,$3,$4,$5) RETURNING *', [d.name, d.email, d.phone, d.company, d.notes]);
  await logActivity(`Client ${d.name} added`);
  return json({ item: row }, 201);
});
