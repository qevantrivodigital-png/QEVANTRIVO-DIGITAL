import { account } from '@/lib/account-api';
import { json } from '@/lib/api';
import { listMessages, postMessage } from '@/lib/portal-messages';

export const GET = account(async (_r, { client }) => json({ items: await listMessages(client, null) }));
export const POST = account(async (req, { client }) => postMessage(req, client, null, 'general support'));
