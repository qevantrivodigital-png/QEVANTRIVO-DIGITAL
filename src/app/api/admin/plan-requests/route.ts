import { admin, json } from '@/lib/api';
import { query } from '@/lib/db';

export const GET = admin(async () => json({ items: await query(`SELECT id, reference, item_title, service_slug, price_snapshot, name, email, phone, requirements, status, admin_note, created_at, conversation_id FROM plan_registrations ORDER BY (status='New') DESC, created_at DESC LIMIT 300`) }));
