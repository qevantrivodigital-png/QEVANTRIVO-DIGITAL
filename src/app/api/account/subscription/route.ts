import { account } from '@/lib/account-api';
import { json } from '@/lib/api';
import { one } from '@/lib/db';

export const GET = account(async (_r, { client }) => json({ item: await one('SELECT plan_name, status, billing_cycle, price_cents, currency, next_renewal, features FROM client_subscriptions WHERE account_id=$1', [client.id]) }));
