import type { Metadata } from 'next';

/** Canonical public origin. Set APP_URL in production (e.g. https://www.example.com) — one host only, no trailing slash. */
export const SITE = (process.env.APP_URL || 'http://localhost:3000').replace(/\/+$/, '');
export const SITE_NAME = 'QEVANTRIVO';
export const OG_DEFAULT = { url: '/brand/og-default.png', width: 1200, height: 630, alt: 'QEVANTRIVO: app, web, software and AI development' };
export const abs = (p: string) => (/^https?:\/\//i.test(p) ? p : SITE + (p === '/' || p === '' ? '' : p.startsWith('/') ? p : '/' + p));

type PageMetaInput = { title: string; description: string; path: string; image?: string | null; imageAlt?: string; type?: 'website' | 'article' | 'profile'; noindex?: boolean; keywords?: string[]; absoluteTitle?: boolean; canonical?: string | null };
/** One place for canonical + Open Graph + Twitter so every public page is consistent. */
export function pageMeta(i: PageMetaInput): Metadata {
  const img = i.image ? { url: i.image, alt: i.imageAlt ?? i.title } : OG_DEFAULT;
  const canonical = i.canonical && /^https?:\/\//i.test(i.canonical) ? i.canonical : i.path;
  const full = i.absoluteTitle ? i.title : `${i.title} | ${SITE_NAME}`;
  return {
    title: i.absoluteTitle ? { absolute: i.title } : i.title,
    description: i.description,
    ...(i.keywords?.length ? { keywords: i.keywords } : {}),
    alternates: { canonical },
    robots: i.noindex ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: { title: full, description: i.description, url: canonical, siteName: SITE_NAME, type: i.type ?? 'website', locale: 'en_US', images: [img] },
    twitter: { card: 'summary_large_image', title: full, description: i.description, images: [img.url] },
  };
}
/** Admin-written descriptions can be very short; pad them with a factual suffix so snippets stay useful. */
export const fillDesc = (d: string, extra: string) => { const t = d.replace(/\s+/g, ' ').trim(); return clip(t.length >= 70 ? t : `${t.replace(/[.\s]+$/, '')}. ${extra}`.trim(), 180); };
export const clip = (s: string, n: number) => (s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…');
