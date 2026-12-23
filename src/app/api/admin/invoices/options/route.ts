import { admin, json } from '@/lib/api';
import { query } from '@/lib/db';

/** Client picker data, fetched on demand: at most 30 matching accounts (searchable) and the selected client's projects. */
export const GET = admin(async (req) => {
  const sp = req.nextUrl.searchParams; const q = (sp.get('q') || '').trim().slice(0, 80); const acc = Number(sp.get('account_id')) || 0;
  const [accounts, registrations] = await Promise.all([
    q ? query(`SELECT id, email, name FROM client_accounts WHERE email ILIKE $1 OR name ILIKE $1 ORDER BY email LIMIT 30`, [`%${q.replace(/[%_\\]/g, '\\$&')}%`])
      : query(`SELECT id, email, name FROM client_accounts ORDER BY created_at DESC LIMIT 30`),
    acc ? query(`SELECT r.id, r.account_id, r.reference, p.title FROM showcase_registrations r JOIN showcase_projects p ON p.id=r.project_id WHERE r.account_id=$1 ORDER BY r.created_at DESC LIMIT 50`, [acc]) : Promise.resolve([]),
  ]);
  return json({ accounts, registrations });
});
