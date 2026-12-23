import type { Metadata } from 'next';
import '../team-portal.css';
export const metadata: Metadata = { title: 'Team Portal', robots: { index: false, follow: false } };
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <div className="tp grid min-h-screen place-items-center px-4 py-10">{children}</div>;
}
