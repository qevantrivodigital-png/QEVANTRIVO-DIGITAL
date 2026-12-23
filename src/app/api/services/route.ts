import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getAdmin } from '@/lib/auth';
export const dynamic = 'force-dynamic';
/** Service names for dropdowns and labels. Visible services for everyone; admins also get hidden ones. */
export async function GET() {
  const isAdmin = !!(await getAdmin().catch(() => null));
  const items = await query<{ slug: string; title: string; visible: boolean }>(`SELECT slug,title,visible FROM services ${isAdmin ? '' : 'WHERE visible'} ORDER BY sort_order, slug`).catch(() => []);
  return NextResponse.json({ items }, { headers: { 'Cache-Control': 'private, no-store' } });
}
