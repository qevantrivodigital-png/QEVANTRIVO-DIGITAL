import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { TeamShell } from '@/components/team/TeamShell';
import { getTeamMember } from '@/lib/team-auth';
import '../team-portal.css';

export const metadata: Metadata = { title: { default: 'Team Portal', template: '%s · QEVANTRIVO Team' }, robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';
export default async function Layout({ children }: { children: React.ReactNode }) {
  const me = await getTeamMember(); if (!me) redirect('/team/login');
  if (me.status !== 'Approved') redirect('/team/onboarding');
  return <TeamShell me={{ name: me.full_name, email: me.email, role: me.role, designation: me.designation, photo_id: me.photo_id }}>{children}</TeamShell>;
}
