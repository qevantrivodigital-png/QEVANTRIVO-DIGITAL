import { account } from '@/lib/account-api';
import { json } from '@/lib/api';
export const GET = account(async (_r, { client }) => json({ id: client.id, email: client.email, name: client.name, picture: client.picture_url }));
