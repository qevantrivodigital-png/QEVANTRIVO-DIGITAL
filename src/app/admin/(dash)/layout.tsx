import { redirect } from 'next/navigation';
import { getAdmin } from '@/lib/auth';
import { AdminShell } from '@/components/admin/AdminShell';

export const dynamic = 'force-dynamic';

export default async function DashLayout({ children }: { children: React.ReactNode }) {
  const me = await getAdmin(); // real server-side check (cookie must map to a live, unexpired session)
  if (!me) redirect('/admin/login');
  return <AdminShell admin={{ name: me.name, email: me.email }}>{children}</AdminShell>;
}
