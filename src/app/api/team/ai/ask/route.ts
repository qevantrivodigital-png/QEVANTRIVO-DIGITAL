import { z } from 'zod';
import { fail, json } from '@/lib/api';
import { member } from '@/lib/team-api';
import { askMember } from '@/lib/workforce-ai';
export const POST = member(async (req, { me }) => {
  const p = z.object({ question: z.string().max(2000) }).safeParse(await req.json().catch(() => null)); if (!p.success) return fail('Type a question.', 422);
  const r = await askMember(me, p.data.question); return 'error' in r ? fail(r.error, r.status) : json(r);
});
