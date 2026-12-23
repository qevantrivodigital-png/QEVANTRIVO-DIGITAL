import { z } from 'zod';
import { account } from '@/lib/account-api';
import { body, json } from '@/lib/api';
import { one } from '@/lib/db';

const opt = (n: number) => z.string().trim().max(n).optional().transform((v) => v || null);
export const GET = account(async (_r, { client }) => json({ account: { email: client.email, name: client.name, picture: client.picture_url },
  profile: (await one('SELECT display_name, phone, company, business_info, notify_email, notify_messages FROM client_profiles WHERE account_id=$1', [client.id])) ?? { display_name: null, phone: null, company: null, business_info: null, notify_email: true, notify_messages: true } }));
export const PUT = account(async (req, { client }) => {
  const d = await body(req, z.object({ display_name: opt(120), phone: z.string().trim().max(30).regex(/^[+()\-\d\s]*$/, 'Phone may only contain digits, spaces and + ( ) -').optional().transform((v) => v || null), company: opt(160), business_info: opt(1000), notify_email: z.boolean(), notify_messages: z.boolean() }));
  await one(`INSERT INTO client_profiles(account_id, display_name, phone, company, business_info, notify_email, notify_messages, updated_at) VALUES ($1,$2,$3,$4,$5,$6,$7, now())
    ON CONFLICT (account_id) DO UPDATE SET display_name=EXCLUDED.display_name, phone=EXCLUDED.phone, company=EXCLUDED.company, business_info=EXCLUDED.business_info, notify_email=EXCLUDED.notify_email, notify_messages=EXCLUDED.notify_messages, updated_at=now() RETURNING account_id`,
    [client.id, d.display_name, d.phone, d.company, d.business_info, d.notify_email, d.notify_messages]);
  return json({ ok: true });
});
