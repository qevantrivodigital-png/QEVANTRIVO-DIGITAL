'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { clsx } from 'clsx';
import { PageHeader, Card, useData, Empty, ErrorBox, Skeleton, btnGhost, fmtDateTime, run } from '@/components/admin/ui';
import { api } from '@/lib/client';
import { Pager } from '@/components/admin/Pager';

const FILTERS = [['', 'All'], ['inquiry', 'Inquiries'], ['registration', 'Registrations'], ['review', 'Reviews'], ['client', 'Clients'], ['system', 'System']];
export default function Notifications() {
  const [f, setF] = useState(''); const [unread, setUnread] = useState(false); const [page, setPage] = useState(1); const router = useRouter();
  const { data, error, reload } = useData<any>(`/api/admin/notifications?all=1&page=${page}${f ? `&filter=${f}` : ''}${unread ? '&unread=1' : ''}`);
  const mark = async (json: any) => { await run(() => api('/api/admin/notifications', { method: 'POST', json })); reload(); };
  return (
    <>
      <PageHeader title="Notifications" subtitle="New inquiries, registrations, reviews and client sign-ups." actions={<button className={btnGhost} onClick={() => mark({ markAllRead: true })}>Mark all read</button>} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {FILTERS.map(([k, l]) => <button key={k} onClick={() => { setF(k); setPage(1); }} className={clsx('rounded-lg border px-3 py-1.5 text-xs font-medium', f === k ? 'border-royal bg-royal/15 text-royal' : 'border-line text-[#a1a1aa] hover:text-white')}>{l}</button>)}
        <label className="ml-auto flex items-center gap-2 text-xs text-[#a1a1aa]"><input type="checkbox" checked={unread} onChange={(e) => { setUnread(e.target.checked); setPage(1); }} />Unread only</label>
      </div>
      {error ? <ErrorBox message={error} retry={reload} /> : !data ? <Skeleton className="h-64" /> : data.items.length === 0 ? <Empty title="Nothing here" text="No notifications match this filter." /> : (
        <Card className="divide-y divide-line/70">
          {data.items.map((n: any) => (
            <div key={n.id} className={clsx('flex items-start gap-3 px-5 py-4', !n.read && 'bg-royal/[0.05]')}>
              <span className={clsx('mt-2 h-2 w-2 shrink-0 rounded-full', n.read ? 'bg-[#3f3f46]' : 'bg-royal')} />
              <button className="min-w-0 flex-1 text-left" onClick={async () => { if (!n.read) await api('/api/admin/notifications', { method: 'POST', json: { markRead: n.id, read: true } }).catch(() => {}); n.link ? router.push(n.link) : reload(); }}>
                <span className="block text-sm font-medium">{n.title}</span><span className="block text-sm text-[#a1a1aa]">{n.body}</span><span className="mt-1 block text-xs text-[#71717a]">{fmtDateTime(n.created_at)}</span>
              </button>
              <button className="shrink-0 text-xs font-medium text-royal" onClick={() => mark({ markRead: n.id, read: !n.read })}>{n.read ? 'Mark unread' : 'Mark read'}</button>
            </div>
          ))}
        </Card>
      )}
      {data && data.total > data.pageSize && <Pager page={page} total={data.total} size={data.pageSize} set={setPage} />}
    </>
  );
}
