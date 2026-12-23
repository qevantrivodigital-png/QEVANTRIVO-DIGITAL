import { NextRequest, NextResponse } from 'next/server';
import { allow, isBot, record, trackable } from '@/lib/traffic';

export const dynamic = 'force-dynamic';
/** Cookie-less page-view collector. Skips bots, private areas, and visitors who send Do-Not-Track / Global Privacy Control. Always answers 204. */
export async function POST(req: NextRequest) {
  const done = () => new NextResponse(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
  try {
    if (req.headers.get('dnt') === '1' || req.headers.get('sec-gpc') === '1') return done();
    const origin = req.headers.get('origin'); const host = req.headers.get('host');
    if (origin) { try { if (new URL(origin).host !== host) return done(); } catch { return done(); } }
    const ua = req.headers.get('user-agent') ?? ''; if (isBot(ua)) return done();
    const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'local';
    if (!allow(ip)) return done();
    const raw = await req.text(); if (raw.length > 600) return done();
    const b = JSON.parse(raw) as { p?: unknown; r?: unknown };
    const path = typeof b.p === 'string' ? b.p.split(/[?#]/)[0].replace(/(.)\/+$/, '$1') : ''; if (!path || !trackable(path)) return done();
    let ref: string | null = null; if (typeof b.r === 'string' && b.r) { try { ref = new URL(b.r).hostname.toLowerCase(); } catch { ref = null; } }
    await record(path, ip, ua, ref);
  } catch { /* analytics must never break the site */ }
  return done();
}
