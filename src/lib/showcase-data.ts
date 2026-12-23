import { query } from './db';
import { cachedPublic } from './cache';
import { serviceTitle } from './constants';

/** Client stats are computed from real records only: registrations (verified Google accounts) and approved+published reviews. */
const STATS = `
  COALESCE(st.clients,0)::int AS clients, COALESCE(st.completed,0)::int AS completed, COALESCE(st.active,0)::int AS active,
  COALESCE(rv.n,0)::int AS review_count, rv.avg::float AS rating, COALESCE(st.total,0)::int AS registrations`;
const JOINS = `
  LEFT JOIN LATERAL (SELECT count(DISTINCT account_id) FILTER (WHERE status IN ('Approved','In Development','Completed')) AS clients,
                            count(*) FILTER (WHERE status='Completed') AS completed, count(*) FILTER (WHERE status='In Development') AS active,
                            count(*) FILTER (WHERE status NOT IN ('Cancelled','Rejected')) AS total
                     FROM showcase_registrations r WHERE r.project_id=p.id) st ON TRUE
  LEFT JOIN LATERAL (SELECT count(*) AS n, round(avg(rating)::numeric,1) AS avg FROM showcase_reviews v WHERE v.project_id=p.id AND v.status='approved' AND v.published) rv ON TRUE`;
const CARD = `p.id, p.slug, p.title, p.short_description, p.category, p.project_type, p.featured, p.thumb_image_id, p.cover_image_id, p.languages, p.frontend, p.backend, p.databases, p.frameworks,
  p.hosting, p.delivery_days, p.starting_price, p.currency, p.published_at, ${STATS}`;

export type Filters = { q?: string; category?: string; language?: string; tech?: string; hosting?: string; maxDays?: number; minPrice?: number; maxPrice?: number; minRating?: number; sort?: string; page?: number; pageSize?: number };

export function parseFilters(sp: URLSearchParams | Record<string, string | undefined>): Filters {
  const g = (k: string) => (sp instanceof URLSearchParams ? sp.get(k) : sp[k]) || undefined;
  const n = (k: string) => { const v = Number(g(k)); return Number.isFinite(v) && g(k) ? v : undefined; };
  return { q: g('q')?.slice(0, 80), category: g('category'), language: g('language')?.slice(0, 60), tech: g('tech')?.slice(0, 60), hosting: g('hosting')?.slice(0, 60), maxDays: n('maxDays'), minPrice: n('minPrice'), maxPrice: n('maxPrice'), minRating: n('minRating'), sort: g('sort'), page: Math.max(1, Math.floor(n('page') ?? 1)), pageSize: 9 };
}

export async function listProjects(f: Filters) {
  const where = [`p.status='published'`]; const v: unknown[] = [];
  const add = (sql: string, val: unknown) => { v.push(val); where.push(sql.replaceAll('?', `$${v.length}`)); };
  if (f.q) { const t = f.q.replace(/[%_\\]/g, ''); if (t) add(`(p.title ILIKE ? OR p.short_description ILIKE ? OR coalesce(p.project_type,'') ILIKE ? OR p.category ILIKE ? OR EXISTS (SELECT 1 FROM unnest(p.languages || p.frontend || p.backend || p.databases || p.frameworks) x WHERE x ILIKE ?))`, `%${t}%`); }
  if (f.category) add('p.category = ?', f.category);
  if (f.language) add('? ILIKE ANY(p.languages)', f.language);
  if (f.tech) add('EXISTS (SELECT 1 FROM unnest(p.frontend || p.backend || p.databases || p.frameworks || p.languages) x WHERE lower(x) = lower(?))', f.tech);
  if (f.hosting) add('lower(p.hosting) = lower(?)', f.hosting);
  if (f.maxDays) add('p.delivery_days <= ?', f.maxDays);
  if (f.minPrice != null) add('p.starting_price >= ?', f.minPrice);
  if (f.maxPrice != null) add('p.starting_price <= ?', f.maxPrice);
  if (f.minRating) add('rv.avg >= ?', f.minRating);
  const order = { popular: 'COALESCE(st.total,0) DESC, p.views DESC', rating: 'rv.avg DESC NULLS LAST, rv.n DESC', fastest: 'p.delivery_days ASC NULLS LAST', latest: 'p.featured DESC, p.published_at DESC NULLS LAST' }[f.sort ?? 'latest'] ?? 'p.featured DESC, p.published_at DESC NULLS LAST';
  const size = f.pageSize ?? 9; const off = ((f.page ?? 1) - 1) * size;
  const W = where.join(' AND ');
  const [items, total] = await Promise.all([
    query(`SELECT ${CARD} FROM showcase_projects p ${JOINS} WHERE ${W} ORDER BY ${order}, p.id DESC LIMIT ${size} OFFSET ${off}`, v),
    query<{ n: number }>(`SELECT count(*)::int AS n FROM showcase_projects p ${JOINS} WHERE ${W}`, v),
  ]);
  return { items: items.map(shape), total: total[0].n, page: f.page ?? 1, pageSize: size };
}

const shape = (r: any) => ({ ...r, starting_price: r.starting_price == null ? null : Number(r.starting_price), category_title: serviceTitle(r.category), techs: [...new Set([...(r.languages ?? []), ...(r.frontend ?? []), ...(r.backend ?? []), ...(r.databases ?? []), ...(r.frameworks ?? [])])].slice(0, 6) });

async function loadFacets() {
  const rows = await query<any>(`SELECT category, languages, frontend, backend, databases, frameworks, hosting FROM showcase_projects WHERE status='published'`);
  const uniq = (xs: string[]) => [...new Set(xs.filter(Boolean))].sort((a, b) => a.localeCompare(b));
  return {
    categories: uniq(rows.map((r) => r.category)).map((s) => ({ slug: s, title: serviceTitle(s) })),
    languages: uniq(rows.flatMap((r) => r.languages)),
    techs: uniq(rows.flatMap((r) => [...r.frontend, ...r.backend, ...r.databases, ...r.frameworks])),
    hostings: uniq(rows.map((r) => r.hosting)),
  };
}

const facetsCached = cachedPublic('showcase-facets', loadFacets, 120);
export const getFacets = () => facetsCached();

export async function getProjectBySlug(slug: string, opts: { id?: number; includeUnpublished?: boolean } = {}) {
  const rows = await query<any>(
    `SELECT p.*, ${STATS} FROM showcase_projects p ${JOINS} WHERE ${opts.id ? 'p.id=$1' : 'p.slug=$1'} ${opts.includeUnpublished ? '' : `AND p.status='published'`}`, [opts.id ?? slug]);
  const p = rows[0]; if (!p) return null;
  const [features, gallery, reviews] = await Promise.all([
    query('SELECT title, description, benefit, icon, category FROM showcase_features WHERE project_id=$1 ORDER BY sort_order, id', [p.id]),
    query('SELECT image_id, kind, alt FROM showcase_gallery WHERE project_id=$1 ORDER BY sort_order, id', [p.id]),
    query(`SELECT v.rating, v.title, v.body, v.display_name, v.created_at, r.status AS registration_status FROM showcase_reviews v JOIN showcase_registrations r ON r.id=v.registration_id
           WHERE v.project_id=$1 AND v.status='approved' AND v.published ORDER BY v.created_at DESC LIMIT 20`, [p.id]),
  ]);
  return { ...shape(p), category_title: serviceTitle(p.category), features, gallery, reviews };
}
export type ProjectDetail = NonNullable<Awaited<ReturnType<typeof getProjectBySlug>>>;
export type ProjectCard = ReturnType<typeof shape>;

export async function getShowcaseSlugs() {
  try { return await query<{ slug: string; updated_at: string }>(`SELECT slug, updated_at FROM showcase_projects WHERE status='published' ORDER BY published_at DESC`); } catch { return []; }
}
