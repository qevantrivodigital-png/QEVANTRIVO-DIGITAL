import { admin, json } from '@/lib/api';
import { query } from '@/lib/db';

/** Cross-project queue for the admin Hub page. */
export const GET = admin(async () => {
  const items = await query<any>(`SELECT d.id, d.registration_id, r.reference, p.title AS project_title, r.name AS client_name, m.title AS milestone_title, d.version, d.status, d.submitted_at, d.reviewed_at, d.review_comment
    FROM milestone_deliverables d JOIN registration_milestones m ON m.id=d.milestone_id AND m.review_status IN ('Awaiting Review','Revision Requested') AND d.status IN ('Submitted','Revision Requested')
    JOIN showcase_registrations r ON r.id=d.registration_id JOIN showcase_projects p ON p.id=r.project_id
    WHERE d.version = (SELECT max(version) FROM milestone_deliverables x WHERE x.milestone_id=d.milestone_id)
    ORDER BY (d.status='Revision Requested') DESC, d.submitted_at DESC LIMIT 100`);
  const ready = await query<any>(`SELECT r.id AS registration_id, r.reference, p.title AS project_title, r.name AS client_name FROM showcase_registrations r JOIN showcase_projects p ON p.id=r.project_id
    WHERE r.status<>'Completed' AND EXISTS (SELECT 1 FROM registration_milestones m WHERE m.registration_id=r.id)
      AND NOT EXISTS (SELECT 1 FROM registration_milestones m WHERE m.registration_id=r.id AND m.review_status<>'Approved') ORDER BY r.updated_at DESC LIMIT 50`);
  return json({ awaiting: items.filter((i) => i.status === 'Submitted'), revisions: items.filter((i) => i.status === 'Revision Requested'), ready });
});
