import { account } from '@/lib/account-api';
import { json } from '@/lib/api';
import { query } from '@/lib/db';
export const GET = account(async (_r, { client }) => json({ items: await query(
  `SELECT r.id, r.reference, r.status, r.created_at, p.title AS project_title, p.slug AS project_slug FROM showcase_registrations r JOIN showcase_projects p ON p.id=r.project_id WHERE r.account_id=$1 ORDER BY r.created_at DESC`, [client.id]) }));
