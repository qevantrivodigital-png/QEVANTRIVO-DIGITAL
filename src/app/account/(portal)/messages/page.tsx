import type { Metadata } from 'next';
import Link from 'next/link';
import { getClient } from '@/lib/client-auth';
import { query } from '@/lib/db';
import { Chat } from '@/components/portal/Chat';
import { PEmpty } from '@/components/portal/kit';
import { ago } from '@/components/portal/format';

export const metadata: Metadata = { title: 'Messages' };
export default async function Messages() {
  const me = (await getClient())!;
  const threads = await query<any>(`SELECT r.id, p.title, r.reference, (SELECT max(created_at) FROM portal_messages m WHERE m.registration_id=r.id) AS last_at, (SELECT count(*)::int FROM portal_messages m WHERE m.registration_id=r.id AND m.sender='team' AND NOT m.read_by_client) AS unread FROM showcase_registrations r JOIN showcase_projects p ON p.id=r.project_id WHERE r.account_id=$1 AND r.status NOT IN ('Rejected') ORDER BY last_at DESC NULLS LAST, r.created_at DESC`, [me.id]);
  const gen = (await query<any>(`SELECT count(*)::int AS unread FROM portal_messages WHERE account_id=$1 AND registration_id IS NULL AND sender='team' AND NOT read_by_client`, [me.id]))[0].unread;
  return (
    <>
      <div className="pb-6 pt-4"><h1 className="text-3xl font-bold">Messages</h1><p className="text-[#191827]/65">Talk to the team working on your project. Open a project to read and reply.</p></div>
      <ul className="grid gap-3 md:grid-cols-2">
        <li><Link href="/account/support" className="p-light p-lift flex items-center justify-between p-4"><span><b>General support</b><br /><span className="text-xs text-[#191827]/55">Questions that are not about one project</span></span>{gen > 0 && <span className="rounded-full bg-[#E7A23E] px-2 py-0.5 text-xs font-bold">{gen}</span>}</Link></li>
        {threads.map((t) => <li key={t.id}><Link href={`/account/projects/${t.id}?tab=messages`} className="p-light p-lift flex items-center justify-between p-4"><span><b>{t.title}</b><br /><span className="text-xs text-[#191827]/55">{t.reference} · {t.last_at ? `last message ${ago(t.last_at)}` : 'no messages yet'}</span></span>{t.unread > 0 && <span className="rounded-full bg-[#E7A23E] px-2 py-0.5 text-xs font-bold">{t.unread}</span>}</Link></li>)}
      </ul>
      {threads.length === 0 && <div className="mt-6"><PEmpty title="No project conversations yet" text="Once you register for a project, you can message the team here." href="/projects" cta="Browse projects" /></div>}
    </>
  );
}
