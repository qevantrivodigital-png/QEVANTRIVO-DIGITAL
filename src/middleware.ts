import { NextRequest, NextResponse } from 'next/server';
import { SESSION_COOKIE } from '@/lib/constants';

// First line of defence only (cookie presence). Every page and API route re-validates the session server-side.
const PUBLIC_ADMIN = ['/admin/login', '/admin/forgot-password', '/admin/reset-password'];

// Force HTTPS: only when the site is configured with an https:// APP_URL, in production, and the request really arrived over plain http
// (proxies set x-forwarded-proto). Localhost and development are never redirected.
const FORCE_HTTPS = process.env.NODE_ENV === 'production' && /^https:\/\//i.test(process.env.APP_URL || '');
function toHttps(req: NextRequest) {
  const host = (req.headers.get('x-forwarded-host') || req.headers.get('host') || '').split(',')[0].trim();
  if (!host || /^(localhost|127\.0\.0\.1|\[::1\])(:|$)/.test(host)) return null;
  const proto = (req.headers.get('x-forwarded-proto') || req.nextUrl.protocol.replace(':', '')).split(',')[0].trim();
  if (proto !== 'http') return null;
  return NextResponse.redirect(`https://${host}${req.nextUrl.pathname}${req.nextUrl.search}`, 308);
}

export function middleware(req: NextRequest) {
  if (FORCE_HTTPS) { const r = toHttps(req); if (r) return r; }
  const { pathname } = req.nextUrl;
  if (!pathname.startsWith('/admin')) return NextResponse.next();
  if (PUBLIC_ADMIN.includes(pathname)) return NextResponse.next();
  if (!req.cookies.get(SESSION_COOKIE)?.value) {
    const url = req.nextUrl.clone(); url.pathname = '/admin/login'; url.search = '';
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}
export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] };
