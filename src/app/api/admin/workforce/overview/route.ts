import { admin, json } from '@/lib/api';
import { overview, runSweep } from '@/lib/workforce';
export const GET = admin(async () => { const o = await overview(); void runSweep().catch(() => {}); return json(o); });
