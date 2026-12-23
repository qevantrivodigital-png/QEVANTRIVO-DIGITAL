import { json } from '@/lib/api';
import { member } from '@/lib/team-api';
import { performance, activityFor } from '@/lib/team-portal';
export const GET = member(async (_r, { me }) => json({ performance: await performance(me.id, me.profile_id), activity: await activityFor(me.id, 40) }));
