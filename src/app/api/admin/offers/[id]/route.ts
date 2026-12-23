import { revalidatePath } from 'next/cache';
import { admin, body, fail, intParam, json } from '@/lib/api';
import { query, logActivity } from '@/lib/db';
import { offerSchema } from '@/lib/pricing-schema';

export const PUT = admin(async (req, { params }) => {
  const id = intParam(params.id); const d = await body(req, offerSchema);
  const rows = await query(`UPDATE offers SET title=$1,description=$2,service_slug=$3,plan_id=$4,discount_type=$5,discount_value=$6,code=$7,starts_on=$8,ends_on=$9,terms=$10,status=$11,updated_at=now() WHERE id=$12 RETURNING id`,
    [d.title, d.description, d.service_slug, d.plan_id, d.discount_type, d.discount_value, d.code, d.starts_on ?? null, d.ends_on ?? null, d.terms, d.status, id]);
  if (!rows.length) return fail('Not found', 404);
  await logActivity(`Offer "${d.title}" updated`); revalidatePath('/offers'); revalidatePath('/pricing');
  return json({ ok: true });
});
export const DELETE = admin(async (_r, { params }) => {
  const rows = await query<{ title: string }>('DELETE FROM offers WHERE id=$1 RETURNING title', [intParam(params.id)]);
  if (!rows.length) return fail('Not found', 404);
  await logActivity(`Offer "${rows[0].title}" deleted`); revalidatePath('/offers'); revalidatePath('/pricing');
  return json({ ok: true });
});
