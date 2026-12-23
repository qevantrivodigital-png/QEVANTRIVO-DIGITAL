import { admin, json } from '@/lib/api';
import { query } from '@/lib/db';
export const GET = admin(async () => json({ items: await query(`SELECT id, started_at, finished_at, trigger, status, added, updated, removed, failed, details, admin_email FROM ai_sync_log ORDER BY id DESC LIMIT 30`) }));
