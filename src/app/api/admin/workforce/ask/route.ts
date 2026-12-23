import { z } from 'zod';
import { admin, body, json, fail } from '@/lib/api';
import { askAdmin } from '@/lib/workforce-ai';
export const POST = admin(async (req, { admin: a }) => {
  const { question } = await body(req, z.object({ question: z.string().max(2000) })); const r = await askAdmin(a.id, question);
  return 'error' in r ? fail(r.error, r.status) : json(r);
});
