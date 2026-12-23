import { account } from '@/lib/account-api';
import { fail, intParam, json } from '@/lib/api';
import { ownedReg } from '@/lib/portal';
import { query } from '@/lib/db';
/** Only summaries an administrator has published are visible to the client. */
export const GET = account(async (_req, { client, params }) => {
  const id = intParam(params.id); if (!(await ownedReg(id, client.id))) return fail('Not found', 404);
  return json({ rows: await query("SELECT id, body, published_at FROM project_summaries WHERE registration_id=$1 AND status='Published' ORDER BY published_at DESC LIMIT 10", [id]) });
});
