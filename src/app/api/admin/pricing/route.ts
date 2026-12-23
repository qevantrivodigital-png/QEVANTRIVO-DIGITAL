import { revalidatePath } from 'next/cache';
import { admin, body, json } from '@/lib/api';
import { one, query, logActivity } from '@/lib/db';
import { planSchema } from '@/lib/pricing-schema';

export const GET = admin(async () => json({ items: await query(`SELECT p.id, p.service_slug, p.name, p.tagline, p.price::float8 AS price, p.currency, p.billing, p.features, p.delivery_days, p.popular, p.status, p.sort_order,
  (SELECT count(*)::int FROM plan_registrations r WHERE r.plan_id=p.id) AS requests FROM pricing_plans p ORDER BY p.service_slug, p.sort_order, p.id`) }));
export const POST = admin(async (req) => {
  const d = await body(req, planSchema);
  const row = await one<{ id: number }>(`INSERT INTO pricing_plans(service_slug,name,tagline,price,currency,billing,features,delivery_days,popular,status,sort_order) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id`,
    [d.service_slug, d.name, d.tagline, d.price, d.currency, d.billing, d.features, d.delivery_days, d.popular, d.status, d.sort_order]);
  await logActivity(`Pricing plan "${d.name}" created`); revalidatePath('/pricing'); revalidatePath('/offers');
  return json({ id: row!.id }, 201);
});
