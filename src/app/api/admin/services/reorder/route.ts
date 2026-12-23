import { z } from 'zod';
import { admin, body, json } from '@/lib/api';
import { query, tx } from '@/lib/db';
import { audit } from '@/lib/cms';
export const POST = admin(async (req, { admin: me }) => {
  const d = await body(req, z.object({ order: z.array(z.string().regex(/^[a-z0-9-]{1,80}$/)).min(1).max(200) }));
  await tx(async (q) => { for (const [i, slug] of d.order.entries()) await q('UPDATE services SET sort_order=$1, updated_at=now() WHERE slug=$2', [i * 10, slug]); });
  await audit(me.email, 'Services Reordered', 'service', null, undefined, { order: d.order });
  return json({ ok: true });
});
