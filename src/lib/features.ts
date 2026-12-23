import { z } from 'zod';
import { notFound } from 'next/navigation';
import { cachedPublic } from './cache';
import { readSetting } from './settings';

/** Public modules that can be switched off. Everything else in the registry is either always on or controlled on its own settings page. */
export const TOGGLES = { projects: { label: 'Projects & case studies', href: '/projects' }, offers: { label: 'Offers', href: '/offers' }, pricing: { label: 'Pricing', href: '/pricing' } } as const;
export type ToggleKey = keyof typeof TOGGLES;
export const featuresSchema = z.object({ projects: z.boolean(), offers: z.boolean(), pricing: z.boolean() }).strict();
export const getFeatures = cachedPublic('features', async () => {
  const s = await readSetting<any>('features', {}); const r = featuresSchema.safeParse({ projects: s.projects ?? true, offers: s.offers ?? true, pricing: s.pricing ?? true });
  return r.success ? r.data : { projects: true, offers: true, pricing: true };
}, 120);
/** Call at the top of a public page: switched-off modules answer 404 like any page that does not exist. */
export async function requireFeature(k: ToggleKey) { const f = await getFeatures().catch(() => null); if (f && !f[k]) notFound(); }
/** Hrefs hidden from public navigation. */
export async function hiddenLinks(): Promise<string[]> { const f = await getFeatures().catch(() => null); return f ? (Object.keys(TOGGLES) as ToggleKey[]).filter((k) => !f[k]).map((k) => TOGGLES[k].href) : []; }
