import { z } from 'zod';
import { account } from '@/lib/account-api';
import { fail, intParam, json } from '@/lib/api';
import { ownedReg } from '@/lib/portal';
import { askClient } from '@/lib/workforce-ai';
export const POST = account(async (req, { client, params }) => {
  const id = intParam(params.id); if (!(await ownedReg(id, client.id))) return fail('Not found', 404);
  const p = z.object({ question: z.string().max(2000) }).safeParse(await req.json().catch(() => null)); if (!p.success) return fail('Type a question.', 422);
  const r = await askClient(client.id, id, p.data.question); return 'error' in r ? fail(r.error, r.status) : json(r);
});
