import { admin, json } from '@/lib/api';
import { query } from '@/lib/db';
import { AI_SERVICES } from '@/lib/assistant-config';

export const GET = admin(async () => {
  const [t] = await query<any>(`SELECT count(*)::int AS total, count(*) FILTER (WHERE status='active' AND updated_at > now() - interval '24 hours')::int AS active, count(*) FILTER (WHERE status IN ('completed','resolved'))::int AS completed,
    count(*) FILTER (WHERE registration_id IS NOT NULL)::int AS registered, count(*) FILTER (WHERE status='active' AND updated_at <= now() - interval '24 hours')::int AS abandoned, count(*) FILTER (WHERE service IS NOT NULL)::int AS started FROM ai_conversations`);
  const [e] = await query<any>(`SELECT count(*)::int AS total, count(*) FILTER (WHERE status<>'Resolved')::int AS pending, count(*) FILTER (WHERE status='Resolved')::int AS resolved FROM ai_escalations`);
  const [o] = await query<any>(`SELECT count(*) FILTER (WHERE status='Approved')::int AS approved, count(*) FILTER (WHERE status='Rejected')::int AS rejected FROM ai_custom_offers`);
  const services = await query<any>(`SELECT service AS key, count(*)::int AS n FROM ai_conversations WHERE service IS NOT NULL GROUP BY service ORDER BY n DESC`);
  const packages = await query<any>(`SELECT p.name, count(*)::int AS n FROM ai_conversations c JOIN pricing_plans p ON p.id=c.selected_plan_id GROUP BY p.name ORDER BY n DESC LIMIT 8`);
  const features = await query<any>(`SELECT f AS name, count(*)::int AS n FROM ai_conversations c, jsonb_array_elements_text(CASE WHEN jsonb_typeof(c.requirements->'features')='array' THEN c.requirements->'features' ELSE '[]'::jsonb END) f GROUP BY f ORDER BY n DESC LIMIT 10`);
  const budgets = await query<any>(`SELECT coalesce(requirements->'budget'->>'label', CASE WHEN requirements->'budget'->>'unsure'='true' THEN 'Not sure yet' END) AS name, count(*)::int AS n FROM ai_conversations WHERE requirements ? 'budget' GROUP BY 1 ORDER BY n DESC LIMIT 8`);
  const title = (k: string) => AI_SERVICES.find((s) => s.key === k)?.title ?? k;
  return json({ totals: { ...t, conversion: t.started ? Math.round((t.registered / t.started) * 1000) / 10 : 0 }, escalations: e, customOffers: o, services: services.map((s: any) => ({ name: title(s.key), n: s.n })), packages, features, budgets: budgets.filter((b: any) => b.name) });
});
