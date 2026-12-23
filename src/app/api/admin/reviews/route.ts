import { admin, json } from '@/lib/api';
import { query } from '@/lib/db';

export const GET = admin(async (req) => {
  const status = req.nextUrl.searchParams.get('status');
  const items = await query(
    `SELECT v.id, v.rating, v.title, v.body, v.display_name, v.status, v.published, v.created_at, p.title AS project_title, r.reference, r.status AS registration_status
     FROM showcase_reviews v JOIN showcase_projects p ON p.id=v.project_id JOIN showcase_registrations r ON r.id=v.registration_id
     ${status ? 'WHERE v.status=$1' : ''} ORDER BY v.created_at DESC LIMIT 300`, status ? [status] : []);
  return json({ items });
});
