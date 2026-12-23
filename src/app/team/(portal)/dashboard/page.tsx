import { Dashboard } from '@/components/team/Dashboard';
import { getTeamMember } from '@/lib/team-auth';
export const metadata = { title: 'Dashboard' };
export default async function Page() { const me = await getTeamMember(); return <Dashboard name={me?.full_name || 'there'} />; }
