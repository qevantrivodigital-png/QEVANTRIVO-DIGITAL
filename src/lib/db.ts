import { Pool, QueryResultRow } from 'pg';
import { pgConfig } from './pgconfig';

declare global {
  // eslint-disable-next-line no-var
  var __pgPool: Pool | undefined;
}

function createPool() {
  return new Pool({ ...pgConfig(), max: 10, idleTimeoutMillis: 30_000, connectionTimeoutMillis: 10_000 });
}

export function pool(): Pool {
  if (!global.__pgPool) global.__pgPool = createPool();
  return global.__pgPool;
}

export async function query<T extends QueryResultRow = any>(text: string, params: unknown[] = []): Promise<T[]> {
  const res = await pool().query<T>(text, params as any[]);
  return res.rows;
}

export async function one<T extends QueryResultRow = any>(text: string, params: unknown[] = []): Promise<T | null> {
  const rows = await query<T>(text, params);
  return rows[0] ?? null;
}

export async function logActivity(text: string) {
  await query('INSERT INTO activity(text) VALUES ($1)', [text]);
}

type Q = <R extends QueryResultRow = any>(text: string, params?: unknown[]) => Promise<R[]>;

/** Runs fn inside a single database transaction (BEGIN/COMMIT, ROLLBACK on error). */
export async function tx<T>(fn: (q: Q) => Promise<T>): Promise<T> {
  const c = await pool().connect();
  try {
    await c.query('BEGIN');
    const out = await fn(async (text, params = []) => (await c.query(text, params as any[])).rows as any);
    await c.query('COMMIT');
    return out;
  } catch (e) {
    await c.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}
