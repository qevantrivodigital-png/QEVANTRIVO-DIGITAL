import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { PortalShell } from '@/components/portal/PortalShell';
import { getClient } from '@/lib/client-auth';
import { navCounts } from '@/lib/portal';
import './portal.css';

export const metadata: Metadata = { title: { default: 'Client Portal', template: '%s · QEVANTRIVO Portal' }, robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const me = await getClient(); if (!me) redirect('/login?next=/account');
  const counts = await navCounts(me.id);
  return <PortalShell user={{ name: me.name, email: me.email, picture: me.picture_url }} counts={counts}>{children}</PortalShell>;
}
