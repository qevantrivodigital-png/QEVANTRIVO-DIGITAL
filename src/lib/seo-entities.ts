import { z } from 'zod';
import { query, logActivity } from './db';
import { readSetting, setSetting } from './settings';
import { fallbackUnlessTransient } from './db-errors';
import type { EntityType, SeoEntry } from './seo';

const t = (n: number) => z.string().trim().max(n).optional().transform((v) => v || undefined);
export const seoEntrySchema = z.object({
  title: t(70), description: t(180), og_title: t(90), og_description: t(200),
  canonical: z.string().trim().max(300).optional().transform((v) => v || undefined).refine((v) => !v || /^(https?:\/\/|\/)[^\s]*$/.test(v), 'Canonical must be a URL or a path starting with /'),
  og_image_id: z.string().uuid().optional().or(z.literal('').transform(() => undefined)), noindex: z.boolean().optional(),
});

export const ENTITY_TYPES: EntityType[] = ['service', 'team', 'project', 'page'];
export const isEntityType = (v: string): v is EntityType => (ENTITY_TYPES as string[]).includes(v);
const slugRe = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** Validates that the record exists and returns its public path (null when the id is malformed or unknown). */
export async function entityPath(type: EntityType, id: string): Promise<string | null> {
  if (type === 'service') {
    if (!slugRe.test(id) || id.length > 80) return null;
    return (await query('SELECT 1 FROM services WHERE slug=$1', [id])).length ? `/services/${id}` : null;
  }
  if (!/^\d{1,9}$/.test(id)) return null;
  const sql = { team: 'SELECT slug FROM team_profiles WHERE id=$1', project: 'SELECT slug FROM showcase_projects WHERE id=$1', page: 'SELECT slug FROM cms_pages WHERE id=$1' }[type];
  const r = await query<{ slug: string }>(sql, [Number(id)]);
  if (!r[0]) return null;
  return type === 'team' ? `/team/${r[0].slug}` : type === 'project' ? `/projects/${r[0].slug}` : `/${r[0].slug}`;
}

/** Saves (or, when every field is empty, removes) one record's override. */
export async function saveEntitySeo(type: EntityType, id: string, entry: SeoEntry) {
  const all = await readSetting<Record<string, SeoEntry>>('seo_entities', {});
  const clean = Object.fromEntries(Object.entries(entry).filter(([, v]) => v !== undefined && v !== '' && v !== false)) as SeoEntry;
  const key = `${type}:${id}`;
  if (Object.keys(clean).length) all[key] = clean; else delete all[key];
  await setSetting('seo_entities', all);
  await logActivity(`SEO ${Object.keys(clean).length ? 'updated' : 'reset'} for ${key}`);
  return Object.keys(clean).length > 0;
}

/** Public paths of records whose override hides them from search engines (the sitemap must leave them out). */
export async function entityNoindexPaths(): Promise<string[]> {
  const all = await readSetting<Record<string, SeoEntry>>('seo_entities', {}).catch(fallbackUnlessTransient({} as Record<string, SeoEntry>));
  const hide = Object.entries(all).filter(([, e]) => e?.noindex).map(([k]) => k.split(':') as [string, string]);
  if (!hide.length) return [];
  const out: string[] = [];
  const ids = (ty: string) => hide.filter(([x]) => x === ty).map(([, i]) => Number(i)).filter(Number.isInteger);
  for (const [ty, i] of hide) if (ty === 'service' && slugRe.test(i)) out.push(`/services/${i}`);
  const q = async (sql: string, ty: string, mk: (s: string) => string) => { const n = ids(ty); if (n.length) for (const r of await query<{ slug: string }>(sql, [n]).catch(fallbackUnlessTransient([] as { slug: string }[]))) out.push(mk(r.slug)); };
  await q('SELECT slug FROM team_profiles WHERE id = ANY($1)', 'team', (s) => `/team/${s}`);
  await q('SELECT slug FROM showcase_projects WHERE id = ANY($1)', 'project', (s) => `/projects/${s}`);
  await q('SELECT slug FROM cms_pages WHERE id = ANY($1)', 'page', (s) => `/${s}`);
  return out;
}
