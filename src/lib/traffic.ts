import { createHash } from 'crypto';
import { query } from './db';
import { SITE } from './site';

const BOT = /bot|crawl|spider|slurp|facebookexternalhit|preview|monitor|uptime|lighthouse|headless|curl|wget|python-requests|httpclient/i;
const SEARCH = /(^|\.)(google|bing|duckduckgo|yahoo|baidu|yandex|ecosia|startpage|brave)\./i;
const SOCIAL = /(^|\.)(facebook|instagram|linkedin|twitter|x|t|youtube|tiktok|pinterest|reddit|whatsapp|wa)\.(com|me|co|net)$|^lnkd\.in$|^l\.facebook\.com$/i;
export const PUBLIC_PATH = /^\/[A-Za-z0-9/_\-.]{0,198}$/;
const PRIVATE = /^\/(admin|account|api|login|_next|brand)(\/|$)/;

export function classify(ua: string, refHost: string | null): { device: 'desktop' | 'mobile' | 'tablet'; source: 'direct' | 'search' | 'social' | 'referral' } {
  const device = /ipad|tablet|(android(?!.*mobile))/i.test(ua) ? 'tablet' : /mobi|iphone|android/i.test(ua) ? 'mobile' : 'desktop';
  const own = (() => { try { return new URL(SITE).hostname; } catch { return ''; } })();
  const source = !refHost || refHost === own ? 'direct' : SEARCH.test(refHost) ? 'search' : SOCIAL.test(refHost) ? 'social' : 'referral';
  return { device, source };
}
export const isBot = (ua: string) => !ua || BOT.test(ua);
export const trackable = (p: string) => PUBLIC_PATH.test(p) && !p.includes('..') && !p.includes('//') && !PRIVATE.test(p) && !/^\/team\/(login|forgot|reset|onboarding|dashboard|tasks|projects|messages|files|attendance|performance|notifications|profile|settings|workspace)/.test(p);
export const visitorHash = (ip: string, ua: string, day = new Date().toISOString().slice(0, 10)) => createHash('sha256').update(`${process.env.DATABASE_URL ?? ''}|${day}|${ip}|${ua}`).digest('hex').slice(0, 24);

const buckets = new Map<string, { n: number; t: number }>();
/** Small in-memory limiter (per server process): the collector never writes rate-limit rows to the database. */
export function allow(ip: string, limit = 90, windowMs = 60000) {
  const now = Date.now(); const b = buckets.get(ip);
  if (!b || now - b.t > windowMs) { buckets.set(ip, { n: 1, t: now }); if (buckets.size > 5000) for (const [k, v] of buckets) if (now - v.t > windowMs) buckets.delete(k); return true; }
  return ++b.n <= limit;
}
export async function record(path: string, ip: string, ua: string, refHost: string | null) {
  const { device, source } = classify(ua, refHost);
  await query('INSERT INTO site_visits(path, vh, source, ref_host, device) VALUES ($1,$2,$3,$4,$5)', [path, visitorHash(ip, ua), source, source === 'direct' ? null : refHost?.slice(0, 120) ?? null, device]);
  if (Math.random() < 0.002) await query(`DELETE FROM site_visits WHERE ts < now() - interval '400 days'`).catch(() => {});
}

export const TRAFFIC_RANGES = { '7d': 7, '30d': 30, '90d': 90 } as const;
export async function getTraffic(key: keyof typeof TRAFFIC_RANGES) {
  const days = TRAFFIC_RANGES[key]; const since = `now() - interval '${days} days'`;
  const [tot, daily, pages, services, sources, devices, refs, conv, first] = await Promise.all([
    query<any>(`SELECT count(*)::int AS views, count(DISTINCT (vh, ts::date))::int AS visitors FROM site_visits WHERE ts >= ${since}`),
    query<any>(`WITH d AS (SELECT generate_series(current_date - ${days - 1}, current_date, interval '1 day')::date AS day) SELECT to_char(d.day,'YYYY-MM-DD') AS day, count(v.id)::int AS views, count(DISTINCT v.vh)::int AS visitors FROM d LEFT JOIN site_visits v ON v.ts::date = d.day GROUP BY d.day ORDER BY d.day`),
    query<any>(`SELECT path, count(*)::int AS views, count(DISTINCT vh)::int AS visitors FROM site_visits WHERE ts >= ${since} GROUP BY path ORDER BY views DESC LIMIT 10`),
    query<any>(`SELECT s.slug, s.title, count(*)::int AS views FROM site_visits v JOIN services s ON v.path = '/services/' || s.slug WHERE v.ts >= ${since} GROUP BY s.slug, s.title ORDER BY views DESC LIMIT 8`),
    query<any>(`SELECT source, count(*)::int AS n FROM site_visits WHERE ts >= ${since} GROUP BY source ORDER BY n DESC`),
    query<any>(`SELECT device, count(*)::int AS n FROM site_visits WHERE ts >= ${since} GROUP BY device ORDER BY n DESC`),
    query<any>(`SELECT ref_host, count(*)::int AS n FROM site_visits WHERE ts >= ${since} AND ref_host IS NOT NULL GROUP BY ref_host ORDER BY n DESC LIMIT 8`),
    query<any>(`SELECT (SELECT count(*) FROM inquiries WHERE created_at >= ${since})::int AS inquiries, (SELECT count(*) FROM ai_conversations WHERE created_at >= ${since})::int AS chats, (SELECT count(*) FROM clients WHERE created_at >= ${since})::int AS registrations`),
    query<any>(`SELECT min(ts) AS since FROM site_visits`),
  ]);
  const t = tot[0]; const c = conv[0];
  return { range: key, totals: { views: t.views, visitors: t.visitors, ...c, conversion: t.visitors ? Math.round((c.inquiries / t.visitors) * 1000) / 10 : null }, daily, pages, services, sources, devices, refs, tracking_since: first[0]?.since ?? null };
}
