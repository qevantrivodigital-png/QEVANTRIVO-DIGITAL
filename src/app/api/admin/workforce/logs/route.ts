import { admin, json } from '@/lib/api';
import { query } from '@/lib/db';
export const GET = admin(async () => json({ rows: await query('SELECT id, role, scope, question, used_ai, flagged, created_at FROM ai_workforce_logs ORDER BY created_at DESC LIMIT 100') }));
