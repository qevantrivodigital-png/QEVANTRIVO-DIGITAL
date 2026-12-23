import { admin, intParam, json } from '@/lib/api';
import { query } from '@/lib/db';
export const GET = admin(async (_req, { params }) => json({ items: await query(`SELECT id,label,admin_email,created_at,jsonb_array_length(snapshot->'sections') AS section_count, snapshot->>'title' AS title FROM cms_revisions WHERE page_id=$1 ORDER BY id DESC LIMIT 50`, [intParam(params.id)]) }));
