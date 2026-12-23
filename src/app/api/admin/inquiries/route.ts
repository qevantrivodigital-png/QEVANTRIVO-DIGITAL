import { admin, json } from '@/lib/api';
import { query } from '@/lib/db';

export const GET = admin(async (req) => {
  const sp = req.nextUrl.searchParams;
  const v: unknown[] = [];
  const p = (val: unknown) => { v.push(val); return `$${v.length}`; };
  const where: string[] = [sp.get('archived') === '1' ? 'archived' : 'NOT archived'];

  const q = sp.get('q')?.trim();
  if (q) { const n = p(`%${q}%`); where.push(`(name ILIKE ${n} OR email ILIKE ${n} OR company ILIKE ${n} OR details ILIKE ${n} OR phone ILIKE ${n})`); }
  const service = sp.get('service'); if (service) where.push(`service_slug = ${p(service)}`);
  const status = sp.get('status'); if (status) where.push(`status = ${p(status)}`);
  const from = sp.get('from'); if (from && /^\d{4}-\d{2}-\d{2}$/.test(from)) where.push(`created_at >= ${p(from)}::date`);
  const to = sp.get('to'); if (to && /^\d{4}-\d{2}-\d{2}$/.test(to)) where.push(`created_at < (${p(to)}::date + 1)`);

  const rows = await query(
    `SELECT id,name,email,phone,company,service_slug,budget,status,archived,created_at FROM inquiries WHERE ${where.join(' AND ')} ORDER BY created_at DESC LIMIT 500`, v);
  return json({ items: rows });
});
