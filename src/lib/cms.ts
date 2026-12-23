import { z } from 'zod';
import sanitizeHtml from 'sanitize-html';
import { query, one } from './db';
import { cachedPublic } from './cache';
import { RESERVED_SLUGS, SECTION_TYPE_IDS, type CmsSection } from './cms-shared';

/* ---------- sanitising & validation ---------- */
export const cleanHtml = (html: string) => sanitizeHtml(html, {
  allowedTags: ['h2', 'h3', 'h4', 'p', 'br', 'hr', 'ul', 'ol', 'li', 'strong', 'b', 'em', 'i', 'u', 'a', 'blockquote', 'code', 'pre', 'img', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'span', 'div', 'figure', 'figcaption'],
  allowedAttributes: { a: ['href', 'title', 'target', 'rel'], img: ['src', 'alt', 'width', 'height', 'loading'], th: ['colspan', 'rowspan'], td: ['colspan', 'rowspan'] },
  allowedSchemes: ['http', 'https', 'mailto', 'tel'],
  allowedSchemesByTag: { img: ['http', 'https'] },
  allowProtocolRelative: false,
  transformTags: { a: (tag, attribs) => ({ tagName: 'a', attribs: { ...attribs, ...(attribs.target === '_blank' ? { rel: 'noopener noreferrer' } : {}) } }) },
  disallowedTagsMode: 'discard',
});
/** Allowed link targets: site-relative paths, #anchors, http(s), mailto, tel. Never javascript:/data:. */
export const safeHref = (v: string) => /^(\/(?!\/)|#|https?:\/\/|mailto:|tel:)/i.test(v.trim());
const href = z.string().trim().max(500).refine((v) => v === '' || safeHref(v), 'Links must start with /, #, http(s)://, mailto: or tel:');
const uuid = z.string().uuid().optional().or(z.literal('').transform(() => undefined));
const txt = (n: number) => z.string().max(n).optional();

const sectionSchema = z.object({
  id: z.string().regex(/^[a-z0-9]{3,16}$/i),
  type: z.enum(SECTION_TYPE_IDS),
  visible: z.boolean().default(true), hideMobile: z.boolean().optional(), hideDesktop: z.boolean().optional(),
  data: z.object({
    heading: txt(200), subtitle: txt(300), description: txt(4000), image_id: uuid,
    bg: z.enum(['white', 'mist', 'navy', 'royal', 'electric']).optional(), layout: z.enum(['center', 'left', 'right', 'grid-2', 'grid-3', 'grid-4']).optional(),
    spacing: z.enum(['sm', 'md', 'lg']).optional(), animation: z.enum(['none', 'fade', 'slide']).optional(),
    buttons: z.array(z.object({ label: z.string().trim().min(1).max(60), href })).max(4).optional(),
    items: z.array(z.object({ title: z.string().trim().max(120), text: txt(600), image_id: uuid })).max(24).optional(),
    html: z.string().max(60000).optional(), video_url: z.string().trim().max(300).optional(), limit: z.number().int().min(1).max(24).optional(),
  }),
});
export const sectionsSchema = z.array(sectionSchema).max(60);

/** Final server-side clean: HTML is sanitised, text left as plain strings (React escapes it on render). */
export function cleanSections(input: z.infer<typeof sectionsSchema>): CmsSection[] {
  return input.map((s) => {
    const data: any = { ...s.data };
    if (data.html != null) data.html = cleanHtml(data.html);
    if (data.video_url) { if (!videoEmbed(data.video_url)) throw new z.ZodError([{ code: 'custom', path: ['video_url'], message: 'Video URL must be a YouTube, Vimeo or direct .mp4/.webm https link' }]); }
    return { ...s, data } as CmsSection;
  });
}
export function videoEmbed(u: string): { kind: 'iframe' | 'video'; src: string } | null {
  try {
    const url = new URL(u); if (url.protocol !== 'https:') return null; const h = url.hostname.replace(/^www\./, '');
    if (h === 'youtube.com' || h === 'm.youtube.com') { const id = url.searchParams.get('v') || (url.pathname.startsWith('/embed/') ? url.pathname.slice(7) : ''); return /^[\w-]{6,20}$/.test(id) ? { kind: 'iframe', src: `https://www.youtube-nocookie.com/embed/${id}` } : null; }
    if (h === 'youtu.be') { const id = url.pathname.slice(1); return /^[\w-]{6,20}$/.test(id) ? { kind: 'iframe', src: `https://www.youtube-nocookie.com/embed/${id}` } : null; }
    if (h === 'vimeo.com') { const id = url.pathname.split('/').filter(Boolean)[0]; return /^\d{5,12}$/.test(id || '') ? { kind: 'iframe', src: `https://player.vimeo.com/video/${id}` } : null; }
    if (/\.(mp4|webm)$/i.test(url.pathname)) return { kind: 'video', src: url.toString() };
  } catch { /* invalid */ }
  return null;
}

export const slugSchema = z.string().trim().toLowerCase().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and single hyphens').max(80)
  .refine((s) => !RESERVED_SLUGS.includes(s), 'This URL is reserved by the website');
const seoSchema = z.object({ title: txt(120), description: txt(300), keywords: txt(300), canonical: z.string().max(300).optional().refine((v) => !v || /^https?:\/\//i.test(v), 'Canonical must be a full http(s) URL'), og_image_id: uuid, noindex: z.boolean().optional() }).default({});
export const pageSchema = z.object({
  title: z.string().trim().min(1).max(160), slug: slugSchema, description: z.string().trim().max(500).default(''),
  featured_image_id: uuid.nullable().optional(), category: z.string().trim().min(1).max(60).default('General'),
  template: z.enum(['default', 'landing', 'minimal']).default('default'),
  sections: sectionsSchema.default([]), seo: seoSchema,
  style: z.object({ bg: z.enum(['white', 'mist', 'navy']).optional(), width: z.enum(['normal', 'wide']).optional() }).default({}),
});
export type PageInput = z.infer<typeof pageSchema>;

/* ---------- change log (no secrets) ---------- */
export async function audit(adminEmail: string, action: string, resource: string, resourceId: string | number | null, prev?: unknown, next?: unknown) {
  const trim = (v: unknown) => (v === undefined ? null : JSON.stringify(v).slice(0, 20000));
  try { await query('INSERT INTO cms_changes(admin_email,action,resource,resource_id,prev,next) VALUES ($1,$2,$3,$4,$5::jsonb,$6::jsonb)', [adminEmail, action, resource, resourceId == null ? null : String(resourceId), trim(prev), trim(next)]); } catch (e) { console.error('cms audit failed', e); }
}

/* ---------- public loaders (published content only) ---------- */
export type PublicPage = { id: number; title: string; slug: string; description: string; featured_image_id: string | null; template: string; sections: CmsSection[]; seo: any; style: any; updated_at: string };
export const getPublishedPage = (slug: string) => cachedPublic(`cms-page-${slug}`, async () =>
  (await one<PublicPage>(`SELECT id,title,slug,description,featured_image_id,template,published_sections AS sections,seo,style,updated_at::text FROM cms_pages WHERE slug=$1 AND status='published' AND published_sections IS NOT NULL`, [slug])) ?? null, 120)();
export const getPublishedPageSlugs = () => cachedPublic('cms-page-slugs', () => query<{ slug: string; updated_at: string; noindex: boolean }>(`SELECT slug, updated_at::text, coalesce((seo->>'noindex')::boolean,false) AS noindex FROM cms_pages WHERE status='published' AND published_sections IS NOT NULL ORDER BY slug`), 120)();

export type NavNode = { id: number; label: string; kind: string; ref: string | null; icon: string | null; new_tab: boolean; href: string; children: NavNode[] };
export function navHref(kind: string, ref: string | null) {
  if (kind === 'page') return `/${ref}`; if (kind === 'service') return `/services/${ref}`; if (kind === 'dropdown') return '';
  return ref || '#';
}
export function buildTree(rows: any[]): NavNode[] {
  const by = new Map<number, NavNode>(); rows.forEach((r) => by.set(r.id, { id: r.id, label: r.label, kind: r.kind, ref: r.ref, icon: r.icon, new_tab: r.new_tab, href: navHref(r.kind, r.ref), children: [] }));
  const roots: NavNode[] = []; rows.forEach((r) => { const n = by.get(r.id)!; const p = r.parent_id ? by.get(r.parent_id) : null; (p ? p.children : roots).push(n); });
  return roots;
}
/** Visible menu items for a location. Page items disappear automatically when their page is no longer published. */
export const getMenu = (menu: string) => cachedPublic(`cms-nav-${menu}`, async () => {
  const rows = await query<any>(`SELECT n.* FROM cms_nav_items n
     WHERE n.menu=$1 AND n.visible
       AND (n.kind <> 'page' OR EXISTS (SELECT 1 FROM cms_pages p WHERE p.slug=n.ref AND p.status='published' AND p.published_sections IS NOT NULL))
       AND (n.kind <> 'service' OR EXISTS (SELECT 1 FROM services s WHERE s.slug=n.ref AND s.visible))
     ORDER BY n.sort_order, n.id`, [menu]);
  return buildTree(rows);
}, 120)();
/** Menus never link to modules the admin has switched off under Features. */
export const safeMenu = async (menu: string) => {
  const [tree, hidden] = await Promise.all([getMenu(menu).catch(() => [] as NavNode[]), import('./features').then((m) => m.hiddenLinks()).catch(() => [] as string[])]);
  if (!hidden.length) return tree;
  const off = (h: string) => hidden.some((x) => h === x || h.startsWith(x + '/') || h.startsWith(x + '?'));
  const prune = (nodes: NavNode[]): NavNode[] => nodes.filter((n) => !off(n.href)).map((n) => ({ ...n, children: prune(n.children) }));
  return prune(tree);
};

/* ---------- homepage layout ---------- */
import { HOME_BUILTIN, defaultHomeLayout, type HomeEntry } from './cms-shared';
export const homeEntrySchema = z.union([
  z.object({ id: z.string().regex(/^[a-z0-9]{2,16}$/i), kind: z.literal('builtin'), key: z.enum(HOME_BUILTIN.map((b) => b.key) as [string, ...string[]]), enabled: z.boolean(), hideMobile: z.boolean().optional(), hideDesktop: z.boolean().optional() }),
  z.object({ id: z.string().regex(/^[a-z0-9]{2,16}$/i), kind: z.literal('custom'), enabled: z.boolean(), hideMobile: z.boolean().optional(), hideDesktop: z.boolean().optional(), section: sectionSchema }),
]);
export const homeLayoutSchema = z.array(homeEntrySchema).max(40).refine((a) => new Set(a.filter((x) => x.kind === 'builtin').map((x: any) => x.key)).size === a.filter((x) => x.kind === 'builtin').length, 'Each built-in section can appear only once');
/** Built-in sections missing from a saved layout (e.g. added later) are appended so nothing silently disappears. */
export function normaliseHome(saved: HomeEntry[] | undefined): HomeEntry[] {
  const list = saved?.length ? [...saved] : defaultHomeLayout();
  for (const b of defaultHomeLayout()) if (!list.some((x) => x.kind === 'builtin' && x.key === (b as any).key)) list.push({ ...b, enabled: false } as HomeEntry);
  return list;
}
export const getHomeLayout = () => cachedPublic('home-layout', async () => {
  const r = await one<{ value: { sections?: HomeEntry[] } }>(`SELECT value FROM settings WHERE key='home_layout'`);
  return normaliseHome(r?.value?.sections);
}, 120)();
