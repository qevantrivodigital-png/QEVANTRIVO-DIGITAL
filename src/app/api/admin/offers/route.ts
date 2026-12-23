import { revalidatePath } from 'next/cache';
import { admin, body, json } from '@/lib/api';
import { one, query, logActivity } from '@/lib/db';
import { offerSchema } from '@/lib/pricing-schema';

export const GET = admin(async () => json({
  items: await query(`SELECT o.id, o.title, o.description, o.service_slug, o.plan_id, o.discount_type, o.discount_value::float8 AS discount_value, o.code, to_char(o.starts_on,'YYYY-MM-DD') AS starts_on, to_char(o.ends_on,'YYYY-MM-DD') AS ends_on, o.terms, o.status,
    (o.status='published' AND (o.starts_on IS NULL OR o.starts_on<=CURRENT_DATE) AND (o.ends_on IS NULL OR o.ends_on>=CURRENT_DATE)) AS live, (SELECT count(*)::int FROM plan_registrations r WHERE r.offer_id=o.id) AS requests FROM offers o ORDER BY o.id DESC`),
  plans: await query(`SELECT id, name, service_slug FROM pricing_plans ORDER BY service_slug, name`),
}));
export const POST = admin(async (req) => {
  const d = await body(req, offerSchema);
  const row = await one<{ id: number }>(`INSERT INTO offers(title,description,service_slug,plan_id,discount_type,discount_value,code,starts_on,ends_on,terms,status) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id`,
    [d.title, d.description, d.service_slug, d.plan_id, d.discount_type, d.discount_value, d.code, d.starts_on ?? null, d.ends_on ?? null, d.terms, d.status]);
  await logActivity(`Offer "${d.title}" created`); revalidatePath('/offers'); revalidatePath('/pricing');
  return json({ id: row!.id }, 201);
});
