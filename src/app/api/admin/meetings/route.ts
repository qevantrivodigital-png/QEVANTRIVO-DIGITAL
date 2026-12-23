import { admin, json } from '@/lib/api';
import { query } from '@/lib/db';

export const GET = admin(async () => json({ items: await query(`SELECT m.id, m.meeting_type, m.starts_at, m.duration_min, m.notes, m.status, m.meeting_link, m.admin_note, a.name, a.email FROM meetings m JOIN client_accounts a ON a.id=m.account_id ORDER BY m.starts_at DESC LIMIT 200`) }));
