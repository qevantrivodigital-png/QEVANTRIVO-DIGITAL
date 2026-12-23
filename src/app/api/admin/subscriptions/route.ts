import { z } from 'zod';
import { admin, body, json } from '@/lib/api';
import { query, logActivity } from '@/lib/db';
import { notifyClient } from '@/lib/portal';

export const GET = admin(async () => json({ items: await query(`SELECT s.account_id, s.plan_name, s.status, s.billing_cycle, s.price_cents, s.currency, s.next_renewal, s.features, a.email FROM client_subscriptions s JOIN client_accounts a ON a.id=s.account_id ORDER BY a.email`) }));
export const PUT = admin(async (req) => {
  const d = await body(req, z.object({ account_id: z.number().int().positive(), plan_name: z.string().trim().min(2).max(80), status: z.enum(['Active', 'Paused', 'Past due', 'Cancelled']), billing_cycle: z.enum(['Monthly', 'Quarterly', 'Yearly']),
    price: z.number().min(0).max(100000000), currency: z.string().trim().toUpperCase().length(3).default('USD'), next_renewal: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal('').transform(() => undefined)), features: z.array(z.string().trim().min(1).max(120)).max(20) }));
  await query(`INSERT INTO client_subscriptions(account_id,plan_name,status,billing_cycle,price_cents,currency,next_renewal,features,updated_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,now())
    ON CONFLICT (account_id) DO UPDATE SET plan_name=EXCLUDED.plan_name,status=EXCLUDED.status,billing_cycle=EXCLUDED.billing_cycle,price_cents=EXCLUDED.price_cents,currency=EXCLUDED.currency,next_renewal=EXCLUDED.next_renewal,features=EXCLUDED.features,updated_at=now()`,
    [d.account_id, d.plan_name, d.status, d.billing_cycle, Math.round(d.price * 100), d.currency, d.next_renewal ?? null, d.features]);
  await notifyClient(d.account_id, 'Subscription updated', `${d.plan_name} is now ${d.status}.`, '/account/subscription');
  await logActivity(`Subscription for client #${d.account_id} saved`);
  return json({ ok: true });
});
