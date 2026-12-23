import './env';
import fs from 'node:fs';
import path from 'node:path';
import { Pool } from 'pg';
import { pgConfig } from '../src/lib/pgconfig';

async function main() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set');
  const pool = new Pool(pgConfig());
  const sql = fs.readFileSync(path.join(process.cwd(), 'db', 'schema.sql'), 'utf8');
  await pool.query(sql);
  await pool.end();
  console.log('✔ Database schema is up to date.');
}
main().catch((e) => { console.error(e); process.exit(1); });
