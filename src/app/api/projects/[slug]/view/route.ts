import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

// Lightweight view counter (published projects only). Counts are indicative, not verified statistics.
export async function POST(_: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) await query(`UPDATE showcase_projects SET views = views + 1 WHERE slug=$1 AND status='published'`, [slug]).catch(() => {});
  return new NextResponse(null, { status: 204 });
}
