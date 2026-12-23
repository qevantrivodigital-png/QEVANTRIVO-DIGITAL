import { query } from './db';

/** Sliding-window limiter backed by Postgres (works across multiple server instances). */
export async function hit(bucket: string, limit: number, windowSec: number): Promise<{ allowed: boolean }> {
  const rows = await query<{ n: string }>(
    `SELECT count(*)::text AS n FROM rate_limits WHERE bucket=$1 AND created_at > now() - ($2 || ' seconds')::interval`,
    [bucket, String(windowSec)],
  );
  if (Number(rows[0].n) >= limit) return { allowed: false };
  await query('INSERT INTO rate_limits(bucket) VALUES ($1)', [bucket]);
  // opportunistic cleanup
  if (Math.random() < 0.02) await query(`DELETE FROM rate_limits WHERE created_at < now() - interval '1 day'`);
  return { allowed: true };
}

export async function count(bucket: string, windowSec: number) {
  const rows = await query<{ n: string }>(
    `SELECT count(*)::text AS n FROM rate_limits WHERE bucket=$1 AND created_at > now() - ($2 || ' seconds')::interval`,
    [bucket, String(windowSec)],
  );
  return Number(rows[0].n);
}

export async function record(bucket: string) {
  await query('INSERT INTO rate_limits(bucket) VALUES ($1)', [bucket]);
}

export async function clear(bucket: string) {
  await query('DELETE FROM rate_limits WHERE bucket=$1', [bucket]);
}
