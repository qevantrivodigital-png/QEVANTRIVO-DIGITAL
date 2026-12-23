import { admin, json } from '@/lib/api';
import { mailConfigured } from '@/lib/mail';

// Read-only status flags. Never returns secret values.
export const GET = admin(async (_r, { admin: me }) => json({
  account: { name: me.name, email: me.email },
  config: {
    secureCookies: process.env.NODE_ENV === 'production',
    emailConfigured: mailConfigured(),
    trustProxy: process.env.TRUST_PROXY === '1' || process.env.TRUST_PROXY === 'true',
    googleSignInConfigured: !!process.env.GOOGLE_CLIENT_ID,
    appUrlSet: !!process.env.APP_URL,
  },
}));
