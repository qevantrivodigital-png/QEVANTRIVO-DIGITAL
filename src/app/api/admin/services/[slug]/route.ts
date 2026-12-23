import { admin, body, fail, json } from '@/lib/api';
import { query, one, logActivity } from '@/lib/db';
import { audit } from '@/lib/cms';
import { serviceFields, SERVICE_COLS, JSON_COLS } from '@/lib/service-admin';

export const PATCH = admin(async (req, { params, admin: me }) => {
  const d = await body(req, serviceFields);
  const cur = await one<any>('SELECT * FROM services WHERE slug=$1', [params.slug]); if (!cur) return fail('Not found', 404);
  const sets = SERVICE_COLS.map((c, i) => (JSON_COLS.includes(c) ? `${c}=$${i + 1}::jsonb` : `${c}=$${i + 1}`)).join(',');
  const vals = SERVICE_COLS.map((c) => { const v = (d as any)[c]; return JSON_COLS.includes(c) ? JSON.stringify(v) : v; });
  const row = await one<any>(`UPDATE services SET ${sets}, updated_at=now() WHERE slug=$${SERVICE_COLS.length + 1} RETURNING *`, [...vals, params.slug]);
  await query('DELETE FROM service_related_projects WHERE service_slug=$1', [params.slug]);
  for (const [i, pid] of d.related_projects.entries()) await query('INSERT INTO service_related_projects(service_slug,project_id,sort_order) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING', [params.slug, pid, i]).catch(() => {});
  await logActivity(`Service "${row.title}" updated`);
  const pick = (r: any) => ({ title: r.title, visible: r.visible, ai_enabled: r.ai_enabled, show_on_home: r.show_on_home, in_navigation: r.in_navigation, sort_order: r.sort_order });
  await audit(me.email, cur.visible !== row.visible ? (row.visible ? 'Service Published' : 'Service Unpublished') : 'Service Updated', 'service', params.slug, pick(cur), pick(row));
  return json({ item: row });
});

/** Built-in services can be hidden but never deleted. Services that are used anywhere cannot be deleted (unpublish instead). */
export const DELETE = admin(async (_req, { params, admin: me }) => {
  const cur = await one<any>('SELECT slug,title,builtin FROM services WHERE slug=$1', [params.slug]); if (!cur) return fail('Not found', 404);
  if (cur.builtin) return fail('Built-in services cannot be deleted. Unpublish it instead.', 409);
  const deps = await one<any>(`SELECT (SELECT count(*) FROM inquiries WHERE service_slug=$1)::int AS inquiries, (SELECT count(*) FROM projects WHERE service_slug=$1)::int AS projects,
     (SELECT count(*) FROM portfolio WHERE service_slug=$1)::int AS portfolio, (SELECT count(*) FROM showcase_projects WHERE category=$1)::int AS showcase,
     (SELECT count(*) FROM pricing_plans WHERE service_slug=$1)::int AS plans, (SELECT count(*) FROM offers WHERE service_slug=$1)::int AS offers,
     (SELECT count(*) FROM team_profile_services WHERE service_slug=$1)::int AS team`, [params.slug]).catch(() => null);
  const used = deps ? Object.entries(deps).filter(([, n]) => Number(n) > 0).map(([k, n]) => `${n} ${k}`) : [];
  if (used.length) return fail(`This service is still used by ${used.join(', ')}. Unpublish it instead, or move that content to another service first.`, 409, { dependencies: deps });
  await query(`DELETE FROM cms_nav_items WHERE kind='service' AND ref=$1`, [params.slug]);
  await query('DELETE FROM services WHERE slug=$1', [params.slug]);
  await audit(me.email, 'Service Deleted', 'service', params.slug, { title: cur.title });
  return json({ ok: true });
});
