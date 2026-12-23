import { admin, json } from '@/lib/api';
import { query } from '@/lib/db';

export const GET = admin(async () => {
  const [[c], byService, byStatus, recent, activity] = await Promise.all([
    query(`SELECT
    (SELECT count(*) FROM inquiries WHERE NOT archived)::int AS total_inquiries,
    (SELECT count(*) FROM inquiries WHERE status='New' AND NOT archived)::int AS new_inquiries,
    (SELECT count(*) FROM projects WHERE status IN ('Planning','In Progress','Review'))::int AS in_progress_projects,
    (SELECT count(*) FROM projects WHERE status='Completed')::int AS completed_projects,
    (SELECT count(*) FROM clients)::int AS total_clients`),
    query(`SELECT service_slug, count(*)::int AS n FROM inquiries WHERE NOT archived GROUP BY 1 ORDER BY 2 DESC`),
    query(`SELECT status, count(*)::int AS n FROM inquiries WHERE NOT archived GROUP BY 1`),
    query(`SELECT id,name,email,service_slug,status,created_at FROM inquiries WHERE NOT archived ORDER BY created_at DESC LIMIT 6`),
    query(`SELECT id,text,created_at FROM activity ORDER BY created_at DESC LIMIT 8`),
  ]);
  return json({ counts: c, byService, byStatus, recent, activity });
});
