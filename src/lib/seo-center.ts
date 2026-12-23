import { z } from 'zod';
import { query, one } from './db';
import { cachedPublic } from './cache';
import { readSetting } from './settings';
import { SEO_PAGES, getSeoSettings } from './seo';
import { serviceCopy } from './service-data';
import { RESERVED_SLUGS } from './cms-shared';
import { safeHref } from './cms';

/* ---------- redirects ---------- */
export type Redirect = { id: number; from_path: string; to_path: string; status: number; enabled: boolean; hits: number };
export const getRedirects = cachedPublic('seo-redirects', () => query<Redirect>(`SELECT id, from_path, to_path, status, enabled, hits FROM seo_redirects WHERE enabled`), 120);
export async function findRedirect(path: string): Promise<Redirect | null> { try { return (await getRedirects()).find((r) => r.from_path === path) ?? null; } catch { return null; } }
export const countHit = (id: number) => query('UPDATE seo_redirects SET hits = hits + 1 WHERE id=$1', [id]).catch(() => {});

export const redirectSchema = z.object({
  from_path: z.string().trim().toLowerCase().regex(/^\/(services\/)?[a-z0-9]+(-[a-z0-9]+)*$/, 'Use a path like /old-page or /services/old-name'),
  to_path: z.string().trim().max(300).refine((v) => v.startsWith('/') ? safeHref(v) && !v.startsWith('//') : /^https:\/\//i.test(v) && safeHref(v), 'Destination must be a site path starting with / or a full https:// address'),
  status: z.union([z.literal(301), z.literal(302)]).default(301), enabled: z.boolean().default(true),
}).superRefine((d, ctx) => {
  const first = d.from_path.split('/')[1];
  if (!d.from_path.startsWith('/services/') && RESERVED_SLUGS.includes(first)) ctx.addIssue({ code: 'custom', path: ['from_path'], message: 'That address belongs to the system and cannot be redirected.' });
  if (d.from_path === d.to_path) ctx.addIssue({ code: 'custom', path: ['to_path'], message: 'A redirect cannot point to itself.' });
});

/* ---------- robots & sitemap rules ---------- */
const pathRule = z.string().trim().max(100).regex(/^\/[A-Za-z0-9/_\-.*]*$/, 'Use paths like /private or /drafts/*');
export const toolsSchema = z.object({ robots_disallow: z.array(pathRule).max(30), sitemap_exclude: z.array(z.string().trim().max(100).regex(/^\/[A-Za-z0-9/_\-.]*$/, 'Use exact paths like /pricing')).max(50) });
export type SeoTools = z.infer<typeof toolsSchema>;
export const getSeoTools = cachedPublic('seo-tools', async (): Promise<SeoTools> => {
  const s = await readSetting<Partial<SeoTools>>('seo_tools', {}); const r = toolsSchema.safeParse({ robots_disallow: s.robots_disallow ?? [], sitemap_exclude: s.sitemap_exclude ?? [] });
  return r.success ? r.data : { robots_disallow: [], sitemap_exclude: [] };
}, 120);

/* ---------- health report ---------- */
export type Row = { path: string; label: string; kind: 'page' | 'service' | 'cms'; title: string; description: string; canonical: string; noindex: boolean; og_image: boolean; builtin: boolean; edit: string; issues: string[] };
const STATIC_PATHS = ['/', '/projects', '/pricing', '/offers', '/privacy', '/terms', '/login'];

export async function collectRows(): Promise<Row[]> {
  const [seo, services, pages] = await Promise.all([
    getSeoSettings().catch(() => ({} as any)),
    query<any>(`SELECT * FROM services WHERE visible ORDER BY sort_order, slug`),
    query<any>(`SELECT id, title, slug, description, seo, featured_image_id FROM cms_pages WHERE status='published' ORDER BY title`),
  ]);
  const rows: Row[] = [];
  for (const p of SEO_PAGES) { const e = (seo as any)[p.key] ?? {}; rows.push({ path: p.path, label: p.label, kind: 'page', title: e.title ?? '', description: e.description ?? '', canonical: e.canonical ?? '', noindex: !!e.noindex, og_image: !!e.og_image_id, builtin: !e.title && !e.description, edit: '/admin/seo', issues: [] }); }
  for (const s of services) { const c = serviceCopy(s); rows.push({ path: `/services/${s.slug}`, label: s.title, kind: 'service', title: s.seo_title || c.metaTitle || s.title, description: s.seo_description || c.metaDescription || s.description, canonical: '', noindex: !!s.seo_noindex, og_image: !!s.image_id, builtin: false, edit: '/admin/services', issues: [] }); }
  for (const p of pages) { const sx = p.seo ?? {}; rows.push({ path: `/${p.slug}`, label: p.title, kind: 'cms', title: sx.title || p.title, description: sx.description || p.description || '', canonical: sx.canonical || '', noindex: !!sx.noindex, og_image: !!(sx.og_image_id || p.featured_image_id), builtin: false, edit: `/admin/website/pages/${p.id}`, issues: [] }); }
  const dup = (k: 'title' | 'description') => { const m = new Map<string, Row[]>(); for (const r of rows) { const v = r[k].trim().toLowerCase(); if (v && !r.noindex) m.set(v, [...(m.get(v) ?? []), r]); } return m; };
  for (const r of rows) {
    if (r.builtin) continue; // built-in pages keep their hand-written metadata until overridden
    if (!r.title.trim()) r.issues.push('Missing title'); else if (r.title.length > 60) r.issues.push(`Title is ${r.title.length} characters (aim for 60 or fewer)`); else if (r.title.length < 15) r.issues.push('Title is very short');
    if (!r.description.trim()) r.issues.push('Missing meta description'); else if (r.description.length > 160) r.issues.push(`Description is ${r.description.length} characters (aim for 160 or fewer)`); else if (r.description.length < 50) r.issues.push('Description is very short');
    if (!r.og_image && r.kind !== 'page') r.issues.push('No social sharing image');
    if (r.canonical && !/^https?:\/\//i.test(r.canonical) && !r.canonical.startsWith('/')) r.issues.push('Canonical URL looks invalid');
  }
  for (const k of ['title', 'description'] as const) for (const [, g] of dup(k)) if (g.length > 1) for (const r of g) r.issues.push(`Duplicate ${k} shared with ${g.filter((x) => x !== r).map((x) => x.path).join(', ')}`);
  return rows;
}

/** Finds internal hrefs in nested JSON (page sections etc.). */
function hrefs(v: any, out: string[] = []): string[] {
  if (Array.isArray(v)) v.forEach((x) => hrefs(x, out));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { if (typeof x === 'string' && /^(href|link|url|cta_href)$/i.test(k)) out.push(x); else hrefs(x, out); }
  return out;
}
export type Broken = { from: string; label: string; href: string; edit: string };
export async function brokenInternalLinks(): Promise<{ broken: Broken[]; checked: number; external: number }> {
  const [svc, pages, proj, team, reds, navs, svcCta] = await Promise.all([
    query<any>(`SELECT slug FROM services WHERE visible`), query<any>(`SELECT id, title, slug, published_sections AS sections FROM cms_pages WHERE status='published'`),
    query<any>(`SELECT slug FROM showcase_projects WHERE status='published'`).catch(() => []), query<any>(`SELECT slug FROM team_profiles WHERE published`).catch(() => []),
    query<any>(`SELECT from_path FROM seo_redirects WHERE enabled`), query<any>(`SELECT id, menu, label, kind, ref FROM cms_nav_items WHERE kind='internal' AND visible`),
    query<any>(`SELECT slug, title, cta_href FROM services WHERE visible AND cta_href <> ''`),
  ]);
  const ok = new Set<string>([...STATIC_PATHS, ...svc.map((s: any) => `/services/${s.slug}`), ...pages.map((p: any) => `/${p.slug}`), ...proj.map((p: any) => `/projects/${p.slug}`), ...team.map((t: any) => `/team/${t.slug}`), ...reds.map((r: any) => r.from_path)]);
  const sources: { from: string; label: string; href: string; edit: string }[] = [];
  for (const p of pages) for (const h of hrefs(p.sections)) sources.push({ from: `/${p.slug}`, label: p.title, href: h, edit: `/admin/website/pages/${p.id}` });
  for (const n of navs) if (n.ref) sources.push({ from: `${n.menu} menu`, label: n.label, href: n.ref, edit: '/admin/website/navigation' });
  for (const s of svcCta) sources.push({ from: `/services/${s.slug}`, label: s.title, href: s.cta_href, edit: '/admin/services' });
  const broken: Broken[] = []; let checked = 0, external = 0;
  for (const s of sources) {
    if (/^https?:\/\//i.test(s.href)) { external++; continue; }
    if (!s.href.startsWith('/')) continue; // mailto:, tel:, #anchors
    checked++; const path = s.href.split(/[?#]/)[0].replace(/(.)\/$/, '$1');
    const first = path.split('/')[1] ?? '';
    if (ok.has(path) || ['admin', 'account', 'api', 'login', 'team', 'brand'].includes(first) && !path.startsWith('/team/') ) continue;
    if (path.startsWith('/team/') && !ok.has(path)) { if (/^\/team\/(login|forgot|reset|onboarding|dashboard|tasks|projects|messages|files|attendance|performance|notifications|profile|settings|workspace)/.test(path)) continue; }
    broken.push(s);
  }
  return { broken, checked, external };
}
export async function buildReport() {
  const [rows, links] = await Promise.all([collectRows(), brokenInternalLinks()]);
  const withIssues = rows.filter((r) => r.issues.length); const total = rows.filter((r) => !r.builtin).length || 1;
  const score = Math.round(100 * (1 - withIssues.length / Math.max(total, 1)) * (links.broken.length ? 0.9 : 1));
  const redirects = await one<any>('SELECT count(*)::int AS n FROM seo_redirects WHERE enabled');
  return { score, pages: rows, summary: { urls: rows.length, with_issues: withIssues.length, noindex: rows.filter((r) => r.noindex).length, duplicates: rows.filter((r) => r.issues.some((i) => i.startsWith('Duplicate'))).length, broken_links: links.broken.length, internal_links_checked: links.checked, external_links_not_checked: links.external, redirects: redirects.n }, broken: links.broken };
}
export const STRUCTURED_DATA = [
  { type: 'Organization', where: 'Home, service, project and team pages', status: 'Emitted' }, { type: 'WebSite', where: 'Home page', status: 'Emitted' },
  { type: 'BreadcrumbList', where: 'Projects list, service, project, team and custom pages', status: 'Emitted' }, { type: 'Service', where: 'Service pages', status: 'Emitted' },
  { type: 'ProfilePage / Person', where: 'Team member pages', status: 'Emitted' }, { type: 'CreativeWork', where: 'Project showcase pages', status: 'Emitted' },
  { type: 'FAQPage', where: 'Service and custom page FAQs', status: 'Not emitted — Google only shows FAQ rich results for government and health sites, so it would add no value here' },
  { type: 'Article / Product', where: '—', status: 'Not emitted — the site has no blog-article or product-catalogue pages' },
];
