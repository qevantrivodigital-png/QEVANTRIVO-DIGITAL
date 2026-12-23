import { revalidatePath } from 'next/cache';
import { admin, body, json } from '@/lib/api';
import { setSetting, readSetting } from '@/lib/settings';
import { audit } from '@/lib/cms';
import { getFeatures, featuresSchema } from '@/lib/features';
import { getAiSettings } from '@/lib/assistant-data';
import { googleConfigured } from '@/lib/client-auth';
import { mailConfigured } from '@/lib/mail';
import { query } from '@/lib/db';

export const GET = admin(async () => {
  const [features, ai] = await Promise.all([getFeatures(), getAiSettings()]);
  const [c] = await query<any>(`SELECT (SELECT count(*) FROM showcase_projects WHERE status='published')::int AS projects, (SELECT count(*) FROM pricing_plans WHERE status='published')::int AS plans, (SELECT count(*) FROM offers WHERE status='published')::int AS offers, (SELECT count(*) FROM team_profiles WHERE published)::int AS team`);
  return json({ features, status: { ai: ai.enabled, google: googleConfigured(), mail: mailConfigured(), analytics: !!process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID }, counts: c });
});
export const PUT = admin(async (req, { admin: me }) => {
  const d = await body(req, featuresSchema); const prev = await getFeatures();
  await setSetting('features', d); await audit(me.email, 'Features Changed', 'features', 'features', prev, d); revalidatePath('/', 'layout'); return json({ ok: true });
});
