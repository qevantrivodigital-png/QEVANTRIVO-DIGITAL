'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { clsx } from 'clsx';
import { api } from '@/lib/client';
import { PEmpty, PSkeleton } from './kit';
import { ago } from './format';

export function NotificationsList() {
  const [d, setD] = useState<{ items: any[]; unread: number } | null>(null);
  const load = async () => setD(await api('/api/account/notifications?all=1').catch(() => ({ items: [], unread: 0 })));
  useEffect(() => { load(); }, []);
  const mark = async (json: any) => { await api('/api/account/notifications', { method: 'POST', json }).catch(() => {}); load(); };
  if (!d) return <PSkeleton className="h-48" />;
  return (
    <>
      <div className="mb-4 flex items-center justify-between"><p className="text-sm text-[#191827]/65">{d.unread} unread</p>{d.unread > 0 && <button className="p-btn p-btn-ink" onClick={() => mark({ markAllRead: true })}>Mark all as read</button>}</div>
      {d.items.length === 0 ? <PEmpty title="No notifications" text="Milestones, messages, files, invoices and meetings will notify you here." /> :
        <ul className="space-y-2">{d.items.map((n) => <li key={n.id} className={clsx('p-light flex items-start gap-3 p-4', !n.read && 'ring-2 ring-[#E7A23E]/50')}>
          <span className={clsx('mt-2 h-2.5 w-2.5 shrink-0 rounded-full', n.read ? 'bg-[#191827]/20' : 'bg-[#E7A23E]')} /><div className="min-w-0 flex-1"><p className="font-semibold">{n.title}</p>{n.body && <p className="text-sm text-[#191827]/65">{n.body}</p>}<p className="text-xs text-[#191827]/45">{ago(n.created_at)}</p></div>
          <div className="flex shrink-0 flex-col items-end gap-1 text-xs font-semibold">{n.link && <Link href={n.link} onClick={() => !n.read && mark({ markRead: n.id })} className="text-[#8a5a0c] hover:underline">View</Link>}{!n.read && <button onClick={() => mark({ markRead: n.id })} className="text-[#191827]/60 hover:underline">Mark as read</button>}</div></li>)}</ul>}
    </>
  );
}
