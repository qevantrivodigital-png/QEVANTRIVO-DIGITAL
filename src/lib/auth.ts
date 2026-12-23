import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { cookies, headers } from 'next/headers';
import { query, one } from './db';
import { SESSION_COOKIE, SESSION_DAYS } from './constants';

export type Admin = {
  id: number; email: string; name: string; role: 'admin'; is_primary: boolean;
  notify_new_inquiry: boolean; notify_email: boolean;
};

export const hashToken = (t: string) => crypto.createHash('sha256').update(t).digest('hex');
export const newToken = () => crypto.randomBytes(32).toString('base64url');
export const hashPassword = (p: string) => bcrypt.hash(p, 12);
export const verifyPassword = (p: string, h: string) => bcrypt.compare(p, h);

// A dummy hash so login timing is similar whether or not the email exists.
let DUMMY_HASH: string | null = null;

export async function authenticate(email: string, password: string) {
  const row = await one<{ id: number; password_hash: string }>('SELECT id, password_hash FROM admins WHERE lower(email)=lower($1) AND status=\'Active\'', [email]);
  if (!DUMMY_HASH) DUMMY_HASH = bcrypt.hashSync('timing-equalizer', 12);
  const ok = await verifyPassword(password, row?.password_hash ?? DUMMY_HASH);
  return row && ok ? row.id : null;
}

export function validatePasswordStrength(p: string): string | null {
  if (p.length < 10) return 'Password must be at least 10 characters.';
  if (!/[a-z]/.test(p) || !/[A-Z]/.test(p) || !/[0-9]/.test(p)) return 'Use upper-case, lower-case and a number.';
  return null;
}

export async function clientMeta() {
  const h = await headers();
  const trust = process.env.TRUST_PROXY === 'true';
  const ip = (trust ? h.get('x-forwarded-for')?.split(',')[0].trim() : null) || h.get('x-real-ip') || 'unknown';
  return { ip, ua: (h.get('user-agent') || '').slice(0, 255) };
}

export async function createSession(adminId: number) {
  const token = newToken();
  const { ip, ua } = await clientMeta();
  const expires = new Date(Date.now() + SESSION_DAYS * 86400_000);
  await Promise.all([
    query('INSERT INTO sessions(admin_id, token_hash, ip, user_agent, expires_at) VALUES ($1,$2,$3,$4,$5)', [adminId, hashToken(token), ip, ua, expires]),
    query('UPDATE admins SET last_login_at = now() WHERE id=$1', [adminId]),
  ]);
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true, sameSite: 'lax', path: '/', expires,
    secure: process.env.NODE_ENV === 'production',
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await query('DELETE FROM sessions WHERE token_hash=$1', [hashToken(token)]);
  jar.delete(SESSION_COOKIE);
}

export async function getAdmin(): Promise<(Admin & { sessionId: number }) | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const row = await one<any>(
      `SELECT a.id, a.email, a.name, a.role, a.is_primary, a.notify_new_inquiry, a.notify_email, s.id AS "sessionId"
       FROM sessions s JOIN admins a ON a.id = s.admin_id
       WHERE s.token_hash=$1 AND s.expires_at > now() AND a.status='Active'`,
      [hashToken(token)],
    );
    return row;
  } catch {
    return null;
  }
}
