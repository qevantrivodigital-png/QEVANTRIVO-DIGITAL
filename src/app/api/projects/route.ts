import { NextRequest, NextResponse } from 'next/server';
import { listProjects, parseFilters } from '@/lib/showcase-data';

export async function GET(req: NextRequest) {
  try {
    const data = await listProjects(parseFilters(req.nextUrl.searchParams));
    return NextResponse.json(data, { headers: { 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60' } });
  } catch (e) { console.error(e); return NextResponse.json({ error: 'Could not load projects.' }, { status: 500 }); }
}
