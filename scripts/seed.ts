import './env';
import bcrypt from 'bcryptjs';
import { Pool } from 'pg';
import { pgConfig } from '../src/lib/pgconfig';
import { SERVICES, DEFAULT_FAQS, DEFAULT_CONTENT } from '../src/lib/constants';

async function main() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set');
  const pool = new Pool(pgConfig());

  // Official services (idempotent; never overwrites edits made in the dashboard)
  for (const [i, s] of SERVICES.entries()) {
    await pool.query(
      `INSERT INTO services(slug,title,description,sort_order) VALUES ($1,$2,$3,$4) ON CONFLICT (slug) DO NOTHING`,
      [s.slug, s.title, s.description, i],
    );
  }
  // Default FAQs only if the table is empty
  const { rows } = await pool.query('SELECT count(*)::int AS n FROM faqs');
  if (rows[0].n === 0) {
    for (const [i, f] of DEFAULT_FAQS.entries()) {
      await pool.query('INSERT INTO faqs(question,answer,sort_order) VALUES ($1,$2,$3)', [f.question, f.answer, i]);
    }
  }
  await pool.query(`INSERT INTO settings(key,value) VALUES ('content',$1) ON CONFLICT DO NOTHING`, [JSON.stringify(DEFAULT_CONTENT)]);
  await pool.query(`INSERT INTO settings(key,value) VALUES ('contact','{}') ON CONFLICT DO NOTHING`);

  // Admin bootstrap from environment (credentials are never stored in source code)
  const email = process.env.ADMIN_EMAIL?.trim();
  const password = process.env.ADMIN_PASSWORD;
  const { rows: adm } = await pool.query('SELECT count(*)::int AS n FROM admins');
  if (adm[0].n === 0) {
    if (!email || !password) {
      console.warn('! No admin exists yet. Set ADMIN_EMAIL and ADMIN_PASSWORD, then run `npm run db:seed` again.');
    } else {
      if (password.length < 10) throw new Error('ADMIN_PASSWORD must be at least 10 characters.');
      const hash = await bcrypt.hash(password, 12);
      await pool.query('INSERT INTO admins(email,name,password_hash) VALUES ($1,$2,$3)', [email, process.env.ADMIN_NAME || 'Administrator', hash]);
      console.log(`✔ Admin account created for ${email}. You can remove ADMIN_PASSWORD from .env now.`);
    }
  } else {
    console.log('• Admin already exists; skipping admin creation.');
  }
  await pool.end();
  console.log('✔ Seed complete.');
}
main().catch((e) => { console.error(e); process.exit(1); });
