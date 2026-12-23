import type { Metadata } from 'next';
import { getSetting, readSetting } from './settings';
import { cachedPublic } from './cache';

export const SEO_PAGES = [
  { key: 'home', label: 'Home', path: '/' }, { key: 'projects', label: 'Projects', path: '/projects' },
  { key: 'pricing', label: 'Pricing', path: '/pricing' }, { key: 'offers', label: 'Offers', path: '/offers' },
  { key: 'privacy', label: 'Privacy Policy', path: '/privacy' }, { key: 'terms', label: 'Terms & Conditions', path: '/terms' },
] as const;
export type SeoEntry = { title?: string; description?: string; canonical?: string; og_title?: string; og_description?: string; og_image_id?: string; noindex?: boolean };
export type SeoSettings = Record<string, SeoEntry>;
const seoCached = cachedPublic('seo-settings', () => readSetting<SeoSettings>('seo', {}), 120);
export const getSeoSettings = (): Promise<SeoSettings> => seoCached().catch(() => ({} as SeoSettings));

/** Overrides only the fields the admin filled in; everything else keeps the built-in metadata. */
export async function seoOverrides(key: string): Promise<Metadata> {
  let e: SeoEntry = {};
  try { e = (await getSeoSettings())[key] ?? {}; } catch {}
  const m: Metadata = {};
  if (e.title) m.title = { absolute: e.title };
  if (e.description) m.description = e.description;
  if (e.canonical) m.alternates = { canonical: e.canonical };
  if (e.noindex) m.robots = { index: false, follow: false };
  if (e.og_title || e.og_description || e.og_image_id) m.openGraph = { ...(e.og_title ? { title: e.og_title } : {}), ...(e.og_description ? { description: e.og_description } : {}), ...(e.og_image_id ? { images: [`/api/media/${e.og_image_id}`] } : {}) };
  return m;
}

/** Built-in metadata first, then only the fields the admin filled in on the SEO Management page. */
export async function withSeo(key: string, base: Metadata): Promise<Metadata> {
  const o = await seoOverrides(key);
  return { ...base, ...o, openGraph: { ...(base.openGraph as object), ...(o.openGraph as object) } as Metadata['openGraph'], twitter: { ...(base.twitter as object), ...(o.openGraph ? { title: (o.openGraph as any).title ?? (base.twitter as any)?.title, description: (o.openGraph as any).description ?? (base.twitter as any)?.description } : {}) } as Metadata['twitter'] };
}
