import type { Metadata } from 'next';
import { NotificationsList } from '@/components/portal/NotificationsList';
export const metadata: Metadata = { title: 'Notifications' };
export default function Page() { return <><div className="pb-6 pt-4"><h1 className="text-3xl font-bold">Notifications</h1></div><NotificationsList /></>; }
