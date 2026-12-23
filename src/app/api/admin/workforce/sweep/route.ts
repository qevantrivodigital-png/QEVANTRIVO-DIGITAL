import { admin, json } from '@/lib/api';
import { runSweep } from '@/lib/workforce';
import { logActivity } from '@/lib/db';
export const POST = admin(async () => { const r = await runSweep(true); await logActivity(`Workforce alert sweep run (${r.created} new alerts)`); return json(r); });
