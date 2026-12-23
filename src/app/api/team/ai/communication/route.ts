import { json } from '@/lib/api';
import { member } from '@/lib/team-api';
import { memberComm } from '@/lib/workforce-ai';
export const GET = member(async (_r, { me }) => json(await memberComm(me)));
