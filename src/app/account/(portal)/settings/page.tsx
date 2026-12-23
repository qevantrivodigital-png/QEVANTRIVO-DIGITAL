import type { Metadata } from 'next';
import { SettingsForm } from '@/components/portal/SettingsForm';
export const metadata: Metadata = { title: 'Settings' };
export default function Page() { return <><div className="pb-6 pt-4"><h1 className="text-3xl font-bold">Settings</h1><p className="text-[#191827]/65">Your profile, notifications and security.</p></div><SettingsForm /></>; }
