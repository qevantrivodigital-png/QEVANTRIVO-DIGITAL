import { z } from 'zod';
import { admin, body, json } from '@/lib/api';
import { setSetting } from '@/lib/settings';
import { getSeoSettings, SEO_PAGES } from '@/lib/seo';
import { query, logActivity } from '@/lib/db';
import { revalidatePath } from 'next/cache';
import { seoEntrySchema } from '@/lib/seo-entities';

const entry = seoEntrySchema;

export const GET = admin(async () => {
  const [seo, sm] = await Promise.all([getSeoSettings(), query<{ projects: number; team: number; services: number }>(`SELECT (SELECT count(*) FROM showcase_projects WHERE status='published' AND NOT seo_noindex)::int AS projects, (SELECT count(*) FROM team_profiles WHERE published AND NOT seo_noindex)::int AS team, (SELECT count(*) FROM services WHERE visible AND NOT seo_noindex)::int AS services`)]);
  return json({ seo, pages: SEO_PAGES, sitemap: { urls: 6 + sm[0].services + sm[0].projects + sm[0].team, projects: sm[0].projects, team: sm[0].team, services: sm[0].services }, site: process.env.APP_URL || null });
});

export const PUT = admin(async (req) => {
  const d = await body(req, z.object(Object.fromEntries(SEO_PAGES.map((p) => [p.key, entry.optional()]))));
  await setSetting('seo', Object.fromEntries(Object.entries(d).filter(([, v]) => v)));
  await logActivity('SEO settings updated');
  for (const p of SEO_PAGES) revalidatePath(p.path);
  return json({ ok: true });
});
