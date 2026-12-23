import { admin, json } from '@/lib/api';
import { buildReport, STRUCTURED_DATA } from '@/lib/seo-center';
export const GET = admin(async () => json({ ...(await buildReport()), structured: STRUCTURED_DATA }));
