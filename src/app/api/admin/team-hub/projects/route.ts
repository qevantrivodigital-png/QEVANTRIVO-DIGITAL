import { admin, json } from '@/lib/api';
import { query } from '@/lib/db';
export const GET = admin(async () => json({ rows: await query(`SELECT r.id, r.reference, r.status, p.title FROM showcase_registrations r JOIN showcase_projects p ON p.id=r.project_id WHERE r.status NOT IN ('Rejected','Cancelled','Completed') ORDER BY r.created_at DESC LIMIT 200`) }));
