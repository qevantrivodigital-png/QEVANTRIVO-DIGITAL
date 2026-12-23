import type { PoolConfig } from 'pg';

/**
 * Builds the pg connection settings from DATABASE_URL.
 * Hosted Postgres (Supabase, Neon, Railway…) requires TLS; their certificate chain is not in Node's trust store,
 * so for those hosts we enable TLS without chain verification. Local Postgres stays unencrypted.
 */
export function pgConfig(): PoolConfig {
  const raw = process.env.DATABASE_URL;
  if (!raw) throw new Error('DATABASE_URL is not configured. Copy .env.example to .env and set it.');
  const url = new URL(raw);
  const local = ['localhost', '127.0.0.1', '::1', ''].includes(url.hostname);
  const wantsSsl = !local || ['require', 'verify-full', 'verify-ca', 'prefer'].includes(url.searchParams.get('sslmode') || '');
  url.searchParams.delete('sslmode');
  return {
    connectionString: url.toString(),
    ssl: wantsSsl ? { rejectUnauthorized: false } : undefined,
  };
}
