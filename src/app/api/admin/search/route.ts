import { admin, json } from '@/lib/api';
import { query } from '@/lib/db';

export const GET = admin(async (req) => {
  const q = req.nextUrl.searchParams.get('q')?.trim();
  if (!q || q.length < 2) return json({ results: [] });
  const like = `%${q}%`;
  const [inq, cli, prj] = await Promise.all([
    query(`SELECT id, name AS title, email AS sub FROM inquiries WHERE name ILIKE $1 OR email ILIKE $1 OR company ILIKE $1 ORDER BY created_at DESC LIMIT 5`, [like]),
    query(`SELECT id, name AS title, email AS sub FROM clients WHERE name ILIKE $1 OR email ILIKE $1 OR company ILIKE $1 LIMIT 5`, [like]),
    query(`SELECT id, title, status AS sub FROM projects WHERE title ILIKE $1 LIMIT 5`, [like]),
  ]);
  return json({ results: [
    ...inq.map((r) => ({ type: 'Inquiry', title: r.title, sub: r.sub, href: `/admin/inquiries/${r.id}` })),
    ...cli.map((r) => ({ type: 'Client', title: r.title, sub: r.sub, href: `/admin/clients?open=${r.id}` })),
    ...prj.map((r) => ({ type: 'Project', title: r.title, sub: r.sub, href: `/admin/projects?open=${r.id}` })),
  ] });
});
