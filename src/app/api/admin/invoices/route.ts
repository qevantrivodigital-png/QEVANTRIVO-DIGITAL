import { z } from 'zod';
import { admin, body, fail, json } from '@/lib/api';
import { one, query, logActivity } from '@/lib/db';
import { notifyClient } from '@/lib/portal';

export const GET = admin(async () => json({
  items: await query(`SELECT i.id, i.number, i.kind, i.description, i.issue_date, i.due_date, i.amount_cents, i.currency, i.status, i.paid_at, a.email, a.name FROM invoices i JOIN client_accounts a ON a.id=i.account_id ORDER BY i.issue_date DESC, i.id DESC LIMIT 300`),
}));
export const POST = admin(async (req) => {
  const d = await body(req, z.object({ account_id: z.number().int().positive(), registration_id: z.number().int().positive().nullable().optional(), kind: z.enum(['Project', 'Subscription']), description: z.string().trim().min(2).max(300),
    due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), amount: z.number().min(0).max(100000000), currency: z.string().trim().toUpperCase().length(3).default('USD') }));
  if (d.registration_id && !(await one('SELECT 1 AS x FROM showcase_registrations WHERE id=$1 AND account_id=$2', [d.registration_id, d.account_id]))) return fail('That project does not belong to the selected client.', 422);
  const seq = await one<{ n: number }>(`SELECT coalesce(max(id),0)+1 AS n FROM invoices`);
  const number = `INV-${new Date().getFullYear()}-${String(seq!.n).padStart(4, '0')}`;
  const row = await one<{ id: number }>(`INSERT INTO invoices(number,account_id,registration_id,kind,description,due_date,amount_cents,currency) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`, [number, d.account_id, d.registration_id ?? null, d.kind, d.description, d.due_date, Math.round(d.amount * 100), d.currency]);
  await notifyClient(d.account_id, 'Invoice generated', `${number} — ${d.description}`, '/account/invoices');
  await logActivity(`Invoice ${number} created`);
  return json({ id: row!.id, number }, 201);
});
