import { admin, body, fail, json } from '@/lib/api';
import { query, one } from '@/lib/db';
import { audit } from '@/lib/cms';
import { serviceCreate, SERVICE_COLS, JSON_COLS } from '@/lib/service-admin';

export const GET = admin(async () => json({
  items: await query(`SELECT s.*, (SELECT array_agg(project_id ORDER BY sort_order) FROM service_related_projects r WHERE r.service_slug=s.slug) AS related_projects,
     (SELECT count(*)::int FROM inquiries i WHERE i.service_slug=s.slug) AS inquiries FROM services s ORDER BY sort_order, slug`),
  categories: (await query<{ category: string }>('SELECT DISTINCT category FROM services ORDER BY 1')).map((r) => r.category),
}));

export const POST = admin(async (req, { admin: me }) => {
  const d = await body(req, serviceCreate);
  if (await one('SELECT 1 FROM services WHERE slug=$1', [d.slug])) return fail('A service with this URL already exists.', 409);
  const cols = ['slug', ...SERVICE_COLS]; const vals = cols.map((c) => { const v = (d as any)[c]; return JSON_COLS.includes(c) ? JSON.stringify(v) : v; });
  const row = await one<any>(`INSERT INTO services(${cols.join(',')}) VALUES (${cols.map((c, i) => (JSON_COLS.includes(c) ? `$${i + 1}::jsonb` : `$${i + 1}`)).join(',')}) RETURNING *`, vals);
  for (const [i, pid] of d.related_projects.entries()) await query('INSERT INTO service_related_projects(service_slug,project_id,sort_order) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING', [d.slug, pid, i]).catch(() => {});
  await audit(me.email, 'Service Created', 'service', d.slug, undefined, { title: d.title, visible: d.visible });
  return json({ item: row }, 201);
});
