import { query } from './db';
import { SERVICES } from './constants';
import { SERVICE_SEO, type ServiceSeo } from './service-seo';
import { cachedPublic } from './cache';
import { isTransientDbError } from './db-errors';

const COLS = `slug,title,description,visible,seo_title,seo_description,seo_keywords,seo_noindex,category,long_description,features,benefits,technologies,pricing_note,delivery_timeline,image_id,faq,cta_label,cta_href,show_on_home,in_navigation,builtin`;
const load = (slug: string) => cachedPublic(`service-${slug}`, async () => (await query<any>(`SELECT ${COLS} FROM services WHERE slug=$1`, [slug]))[0] ?? null, 120)();

/** A visible service for its public page (any slug in the table, built-in or created by an admin). */
export async function getServicePage(slug: string) {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 80) return null;
  try {
    const known = await getServiceSlugsAll(); if (!known.includes(slug)) return null;   // random URLs never create cache entries
    const r = await load(slug);
    return r && r.visible ? r : null;
  } catch { /* database unavailable: built-in fallback below */ }
  const d = SERVICES.find((s) => s.slug === slug);
  return d ? { slug: d.slug, title: d.title, description: d.description, visible: true, seo_title: null, seo_description: null, seo_keywords: null, seo_noindex: false, long_description: '', features: [], benefits: [], technologies: [], faq: [], builtin: true } : null;
}
export const getServiceSlugsAll = () => cachedPublic('service-slugs-all', async () => (await query<{ slug: string }>('SELECT slug FROM services WHERE visible')).map((r) => r.slug), 120)();

/** Page copy: curated copy for the five built-in services, or content composed from the admin-entered fields for new ones. */
export function serviceCopy(s: any): ServiceSeo {
  const base = (SERVICE_SEO as Record<string, ServiceSeo>)[s.slug];
  const list = (v: any): string[] => (Array.isArray(v) ? v.filter((x) => typeof x === 'string' && x.trim()) : []);
  if (base) return base;
  const features = list(s.features), benefits = list(s.benefits), tech = list(s.technologies);
  return {
    h1: s.title, metaTitle: s.title, metaDescription: s.description, keywords: (s.seo_keywords ?? '').split(',').map((x: string) => x.trim()).filter(Boolean),
    intro: s.long_description?.trim() ? s.long_description.trim().split(/\n\s*\n/)[0] : s.description,
    build: features.map((f) => ({ title: f.split(':')[0].trim(), text: f.includes(':') ? f.split(':').slice(1).join(':').trim() : '' })),
    whoFor: benefits, deliverables: tech.length ? tech : [],
  } as ServiceSeo;
}
export async function getServiceSlugs() {
  try { return await query<{ slug: string }>('SELECT slug FROM services WHERE visible AND NOT seo_noindex ORDER BY sort_order, slug'); } catch (e) { if (isTransientDbError(e)) throw e; return SERVICES.map((s) => ({ slug: s.slug })); }
}
