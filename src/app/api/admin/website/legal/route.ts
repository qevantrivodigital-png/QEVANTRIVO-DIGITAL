import { revalidatePath } from 'next/cache';
import { admin, body, json } from '@/lib/api';
import { setSetting } from '@/lib/settings';
import { audit } from '@/lib/cms';
import { getLegal, legalSchema } from '@/lib/legal';

export const GET = admin(async () => json({ legal: await getLegal() }));
export const PUT = admin(async (req, { admin: me }) => {
  const d = await body(req, legalSchema); const prev = await getLegal();
  await setSetting('legal', d);
  await audit(me.email, 'Legal Pages Changed', 'legal', 'legal', { privacy: prev.privacy.body.length, terms: prev.terms.body.length }, { privacy: d.privacy.body.length, terms: d.terms.body.length });
  revalidatePath('/privacy'); revalidatePath('/terms'); return json({ ok: true });
});
