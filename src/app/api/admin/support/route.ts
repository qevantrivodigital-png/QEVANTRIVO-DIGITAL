import { admin, json } from '@/lib/api';
import { query } from '@/lib/db';

// General (non-project) conversations, one thread per client.
export const GET = admin(async () => json({ items: await query(`SELECT a.id AS account_id, a.name, a.email, max(m.created_at) AS last_at, count(*) FILTER (WHERE m.sender='client' AND NOT m.read_by_admin)::int AS unread
  FROM portal_messages m JOIN client_accounts a ON a.id=m.account_id WHERE m.registration_id IS NULL GROUP BY a.id ORDER BY max(m.created_at) DESC LIMIT 100`) }));
