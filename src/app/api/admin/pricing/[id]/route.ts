import { revalidatePath } from 'next/cache';
import { admin, body, fail, intParam, json } from '@/lib/api';
import { query, logActivity } from '@/lib/db';
import { planSchema } from '@/lib/pricing-schema';

export const PUT = admin(async (req, { params }) => {
  const id = intParam(params.id); const d = await body(req, planSchema);
  const rows = await query(`UPDATE pricing_plans SET service_slug=$1,name=$2,tagline=$3,price=$4,currency=$5,billing=$6,features=$7,delivery_days=$8,popular=$9,status=$10,sort_order=$11,updated_at=now() WHERE id=$12 RETURNING id`,
    [d.service_slug, d.name, d.tagline, d.price, d.currency, d.billing, d.features, d.delivery_days, d.popular, d.status, d.sort_order, id]);
  if (!rows.length) return fail('Not found', 404);
  await logActivity(`Pricing plan "${d.name}" updated`); revalidatePath('/pricing'); revalidatePath('/offers');
  return json({ ok: true });
});
// Client requests keep their own snapshot, so deleting a plan never loses a request.
export const DELETE = admin(async (_r, { params }) => {
  const id = intParam(params.id); const rows = await query<{ name: string }>('DELETE FROM pricing_plans WHERE id=$1 RETURNING name', [id]);
  if (!rows.length) return fail('Not found', 404);
  await logActivity(`Pricing plan "${rows[0].name}" deleted`); revalidatePath('/pricing'); revalidatePath('/offers');
  return json({ ok: true });
});
