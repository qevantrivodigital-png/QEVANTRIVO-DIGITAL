import { NextResponse } from 'next/server';
import { getClient } from '@/lib/client-auth';
// Always 200 so the browser console stays clean for signed-out visitors.
export async function GET() {
  const c = await getClient();
  return NextResponse.json({ user: c ? { name: c.name, email: c.email, picture: c.picture_url } : null }, { headers: { 'Cache-Control': 'private, no-store' } });
}
