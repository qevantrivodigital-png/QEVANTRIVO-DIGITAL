import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { query, one } from './db';
import { hashToken, newToken } from './auth';

export const CLIENT_COOKIE = 'qv_client_session';
const CLIENT_SESSION_DAYS = 14;
export type ClientAccount = { id: number; email: string; name: string; picture_url: string | null };

// ---- Google ID-token verification (server side; the browser is never trusted) ----
function jwksUrl() {
  const o = process.env.GOOGLE_JWKS_URL; // loopback-only override, used by automated tests
  if (o) { try { const u = new URL(o); if (['localhost', '127.0.0.1'].includes(u.hostname)) return o; } catch {} }
  return 'https://www.googleapis.com/oauth2/v3/certs';
}
let jwksCache: { keys: any[]; at: number } | null = null;
async function getKeys(force = false) {
  if (!force && jwksCache && Date.now() - jwksCache.at < 3600_000) return jwksCache.keys;
  const res = await fetch(jwksUrl(), { cache: 'no-store' });
  if (!res.ok) throw new Error('jwks_unavailable');
  const keys = (await res.json()).keys as any[];
  jwksCache = { keys, at: Date.now() }; return keys;
}

export const googleConfigured = () => !!process.env.GOOGLE_CLIENT_ID;

export async function verifyGoogleToken(idToken: string): Promise<{ sub: string; email: string; name: string; picture: string | null }> {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) throw new Error('not_configured');
  const parts = idToken.split('.');
  if (parts.length !== 3 || idToken.length > 4000) throw new Error('invalid');
  const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString());
  const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString());
  if (header.alg !== 'RS256' || !header.kid) throw new Error('invalid');
  let key = (await getKeys()).find((k) => k.kid === header.kid);
  if (!key) key = (await getKeys(true)).find((k) => k.kid === header.kid);
  if (!key) throw new Error('invalid');
  const ok = crypto.verify('RSA-SHA256', Buffer.from(`${parts[0]}.${parts[1]}`), crypto.createPublicKey({ key, format: 'jwk' }), Buffer.from(parts[2], 'base64url'));
  const now = Math.floor(Date.now() / 1000);
  if (!ok || !['https://accounts.google.com', 'accounts.google.com'].includes(payload.iss) || payload.aud !== clientId || !(payload.exp > now) || (payload.nbf && payload.nbf > now + 60)
    || payload.email_verified !== true || typeof payload.sub !== 'string' || typeof payload.email !== 'string') throw new Error('invalid');
  return { sub: payload.sub, email: payload.email.toLowerCase(), name: String(payload.name || '').slice(0, 120), picture: typeof payload.picture === 'string' && /^https:\/\//.test(payload.picture) ? payload.picture.slice(0, 500) : null };
}

export async function createClientSession(g: { sub: string; email: string; name: string; picture: string | null }) {
  const acc = await one<{ id: number; created: boolean }>(
    `INSERT INTO client_accounts(google_sub, email, name, picture_url, last_login_at) VALUES ($1,$2,$3,$4, now())
     ON CONFLICT (google_sub) DO UPDATE SET email=EXCLUDED.email, name=EXCLUDED.name, picture_url=EXCLUDED.picture_url, last_login_at=now() RETURNING id, (xmax = 0) AS created`, [g.sub, g.email, g.name, g.picture]);
  if (acc!.created) await query('INSERT INTO notifications(title, body, link) VALUES ($1,$2,$3)', ['New client account', `${g.name || g.email} signed in for the first time.`, '/admin/clients']).catch(() => {});
  const token = newToken(); const expires = new Date(Date.now() + CLIENT_SESSION_DAYS * 86400_000);
  await query('INSERT INTO client_sessions(account_id, token_hash, expires_at) VALUES ($1,$2,$3)', [acc!.id, hashToken(token), expires]);
  (await cookies()).set(CLIENT_COOKIE, token, { httpOnly: true, sameSite: 'lax', path: '/', expires, secure: process.env.NODE_ENV === 'production' });
  if (Math.random() < 0.05) await query('DELETE FROM client_sessions WHERE expires_at < now()').catch(() => {});
}
export async function destroyClientSession() {
  const jar = await cookies(); const t = jar.get(CLIENT_COOKIE)?.value;
  if (t) await query('DELETE FROM client_sessions WHERE token_hash=$1', [hashToken(t)]);
  jar.delete(CLIENT_COOKIE);
}
/** Resolves the signed-in client from the verified server-side session. Never from anything the browser sends in a body. */
export async function getClient(): Promise<ClientAccount | null> {
  const t = (await cookies()).get(CLIENT_COOKIE)?.value; if (!t) return null;
  try {
    return await one<ClientAccount>(`SELECT a.id, a.email, a.name, a.picture_url FROM client_sessions s JOIN client_accounts a ON a.id=s.account_id WHERE s.token_hash=$1 AND s.expires_at > now()`, [hashToken(t)]);
  } catch { return null; }
}
/** Only same-site relative paths are allowed as post-login destinations (prevents open redirects). */
export const safeNext = (n?: string | null) => (n && /^\/(?!\/)[A-Za-z0-9/_\-?=&#%.]*$/.test(n) && !n.startsWith('/admin') ? n : '/account');
