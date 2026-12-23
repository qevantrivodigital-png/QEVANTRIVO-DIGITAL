import { query } from './db';
import { SERVICES, DEFAULT_FAQS, serviceTitle, DYNAMIC_TITLES } from './constants';
import { readSetting } from './settings';
import { DEFAULT_CONTACT, DEFAULT_CONTENT } from './constants';
import { cachedPublic } from './cache';

/** Strict loader: throws if the database is unavailable so that a failure is never cached. */
async function loadPublic() {
  const [content, contact, s, faqRows, p] = await Promise.all([
    readSetting('content', DEFAULT_CONTENT), readSetting('contact', DEFAULT_CONTACT),
    query('SELECT slug,title,description,show_on_home,in_navigation FROM services WHERE visible ORDER BY sort_order, slug'),
    query('SELECT id,question,answer FROM faqs WHERE published ORDER BY sort_order, id'),
    query('SELECT id,title,service_slug,description,image_id,link_url FROM portfolio WHERE published ORDER BY sort_order, id'),
  ]);
  return {
    content, contact,
    services: (s.length ? s : SERVICES.map(({ slug, title, description }) => ({ slug, title, description }))) as { slug: string; title: string; description: string; show_on_home?: boolean; in_navigation?: boolean }[],
    faqs: faqRows as { id: number; question: string; answer: string }[],
    portfolio: p.map((r: any) => ({ ...r, service_title: serviceTitle(r.service_slug) })) as any[],
  };
}
const loadPublicCached = cachedPublic('site', loadPublic, 120);

/** Everything the public page needs (cached, refreshed on admin changes). If the database is unreachable the site still renders with safe defaults. */
export async function getPublicData() {
  try { const d = await loadPublicCached(); d.services.forEach((s) => { DYNAMIC_TITLES[s.slug] = s.title; }); return { ...d, dbOk: true }; }
  catch (e) {
    console.error('Public data fallback (database unavailable):', (e as Error).message);
    return { content: DEFAULT_CONTENT, contact: DEFAULT_CONTACT, services: SERVICES.map(({ slug, title, description }) => ({ slug, title, description })) as { slug: string; title: string; description: string; show_on_home?: boolean; in_navigation?: boolean }[], faqs: DEFAULT_FAQS.map((f, i) => ({ id: i + 1, ...f })) as { id: number; question: string; answer: string }[], portfolio: [] as any[], dbOk: false };
  }
}
