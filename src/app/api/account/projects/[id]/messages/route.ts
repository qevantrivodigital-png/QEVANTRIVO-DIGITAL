import { account } from '@/lib/account-api';
import { fail, intParam, json } from '@/lib/api';
import { ownedReg } from '@/lib/portal';
import { listMessages, postMessage } from '@/lib/portal-messages';

export const GET = account(async (_r, { client, params }) => {
  const id = intParam(params.id); if (!(await ownedReg(id, client.id))) return fail('Not found', 404);
  return json({ items: await listMessages(client, id) });
});
export const POST = account(async (req, { client, params }) => {
  const id = intParam(params.id); const reg = await ownedReg(id, client.id); if (!reg) return fail('Not found', 404);
  return postMessage(req, client, id, reg.reference);
});
