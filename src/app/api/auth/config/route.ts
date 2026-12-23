import { json } from '@/lib/api';
/** The Google OAuth *client ID* is public by design (it appears in every Google button). The client secret is never used or exposed. */
export const GET = async () => json({ clientId: process.env.GOOGLE_CLIENT_ID || '' });
