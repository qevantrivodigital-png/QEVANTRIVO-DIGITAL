import { admin, json } from '@/lib/api';
import { query } from '@/lib/db';

export const GET = admin(async () => {
  const [r] = await query(`SELECT (SELECT count(*) FROM inquiries WHERE status='New' AND NOT archived)::int AS inquiries,
    (SELECT count(*) FROM showcase_registrations WHERE status='Pending')::int AS registrations,
    (SELECT count(*) FROM showcase_reviews WHERE status='pending')::int AS reviews,
    (SELECT count(*) FROM milestone_deliverables d JOIN registration_milestones m ON m.id=d.milestone_id WHERE d.status='Revision Requested' AND m.review_status='Revision Requested' AND d.version=(SELECT max(version) FROM milestone_deliverables x WHERE x.milestone_id=d.milestone_id))::int AS hub,
    (SELECT count(*) FROM team_accounts WHERE status='Pending Approval' AND NOT archived)::int + (SELECT count(*) FROM team_deliverables WHERE status IN ('Submitted','Under Review'))::int AS team,
    (SELECT count(*) FROM notifications WHERE NOT read)::int AS notifications`);
  return json(r);
});
