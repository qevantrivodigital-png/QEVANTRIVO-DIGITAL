import { query } from './db';

export const RANGES = { '7d': { days: 7, unit: 'day', n: 7 }, '30d': { days: 30, unit: 'day', n: 30 }, '90d': { days: 90, unit: 'day', n: 90 }, '12m': { days: 365, unit: 'month', n: 12 } } as const;
export type RangeKey = keyof typeof RANGES;

/** Bucketed counts for a table's created_at over the range. All identifiers are whitelisted constants (never user input). */
async function series(table: 'showcase_registrations' | 'clients' | 'inquiries', r: (typeof RANGES)[RangeKey]) {
  const step = r.unit === 'day' ? '1 day' : '1 month';
  const where = table === 'inquiries' ? 'AND NOT x.archived' : '';
  return query<{ t: string; n: number }>(
    `WITH b AS (SELECT generate_series(date_trunc('${r.unit}', now()) - interval '${step}' * ${r.n - 1}, date_trunc('${r.unit}', now()), interval '${step}') AS t)
     SELECT to_char(b.t, 'YYYY-MM-DD') AS t, count(x.id)::int AS n FROM b LEFT JOIN ${table} x ON date_trunc('${r.unit}', x.created_at) = b.t ${where} GROUP BY b.t ORDER BY b.t`);
}
const cmp = async (table: string, days: number, extra = '') => {
  const [r] = await query<{ cur: number; prev: number }>(
    `SELECT count(*) FILTER (WHERE created_at >= now() - interval '${days} days')::int AS cur,
            count(*) FILTER (WHERE created_at < now() - interval '${days} days' AND created_at >= now() - interval '${days * 2} days')::int AS prev FROM ${table} ${extra ? 'WHERE ' + extra : ''}`);
  return r;
};

export async function getAnalytics(key: RangeKey) {
  const r = RANGES[key];
  const [reg, cli, inq, cRegs, cClients, cInq, cProjects, totals, statusDist, services, ratings] = await Promise.all([
    series('showcase_registrations', r), series('clients', r), series('inquiries', r),
    cmp('showcase_registrations', r.days), cmp('clients', r.days), cmp('inquiries', r.days, 'NOT archived'), cmp('projects', r.days),
    query(`SELECT (SELECT count(*) FROM projects)::int AS projects, (SELECT count(*) FROM projects WHERE status IN ('Planning','In Progress','Review'))::int AS active,
                  (SELECT count(*) FROM clients)::int AS clients, (SELECT count(*) FROM inquiries WHERE status='New' AND NOT archived)::int AS new_inquiries,
                  (SELECT count(*) FROM showcase_registrations)::int AS registrations, (SELECT count(*) FROM showcase_projects WHERE status='published')::int AS showcase`),
    query(`SELECT status, count(*)::int AS n FROM projects GROUP BY 1 ORDER BY 2 DESC`),
    query(`SELECT slug, sum(n)::int AS n FROM (
             SELECT service_slug AS slug, count(*) AS n FROM inquiries WHERE NOT archived AND created_at >= now() - interval '${r.days} days' GROUP BY 1
             UNION ALL SELECT p.category, count(*) FROM showcase_registrations g JOIN showcase_projects p ON p.id=g.project_id WHERE g.created_at >= now() - interval '${r.days} days' GROUP BY 1) q GROUP BY 1 ORDER BY 2 DESC`),
    query(`SELECT rating, count(*)::int AS n FROM showcase_reviews WHERE status='approved' AND published GROUP BY 1 ORDER BY 1`),
  ]);
  const t = totals[0]; const ratingTotal = ratings.reduce((a: number, x: any) => a + x.n, 0);
  const avg = ratingTotal ? ratings.reduce((a: number, x: any) => a + x.rating * x.n, 0) / ratingTotal : null;
  return {
    range: key, unit: r.unit,
    totals: t,
    change: { registrations: cRegs, clients: cClients, inquiries: cInq, projects: cProjects },
    series: { registrations: reg, clients: cli, inquiries: inq },
    statusDist, services, ratings: { dist: ratings, total: ratingTotal, avg: avg ? Math.round(avg * 10) / 10 : null },
  };
}
