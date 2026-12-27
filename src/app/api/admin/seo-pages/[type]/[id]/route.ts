import { revalidatePath } from 'next/cache';
import { admin, body, fail, json } from '@/lib/api';
import { entityPath, isEntityType, saveEntitySeo, seoEntrySchema } from '@/lib/seo-entities';
import { audit } from '@/lib/cms';

/** Saves one record's SEO override. Sending every field empty resets the record to its own/built-in metadata. */
export const PUT = admin(async (req, { params, admin: me }) => {
  if (!isEntityType(params.type)) return fail('Unknown page type', 400);
  const path = await entityPath(params.type, params.id);
  if (!path) return fail('Page not found', 404);
  const d = await body(req, seoEntrySchema);
  const kept = await saveEntitySeo(params.type, params.id, d);
  revalidatePath(path);
  await audit(me.email, kept ? 'SEO Override Saved' : 'SEO Override Reset', params.type, params.id, undefined, { path });
  return json({ ok: true, custom: kept });
});
