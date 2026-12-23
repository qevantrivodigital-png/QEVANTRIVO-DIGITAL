'use client';
import { useState } from 'react';
import { PageHeader, Card, useData, Loading, ErrorBox, Empty, fmtDateTime } from '@/components/admin/ui';
import { Messages } from '@/components/admin/PortalMessages';

export default function Support() {
  const { data, loading, error, reload } = useData<any>('/api/admin/support'); const [sel, setSel] = useState<number | null>(null);
  return (
    <>
      <PageHeader title="Support Inbox" subtitle="General (non-project) conversations from the client portal. Project messages live inside each registration's portal page." />
      {loading && !data ? <Loading /> : error ? <ErrorBox message={error} retry={reload} /> : !data.items.length ? <Empty title="No conversations" text="When a client writes in the portal Support Center it will appear here." /> : (
        <div className="grid gap-5 lg:grid-cols-[320px_1fr]"><Card className="divide-y divide-line/70">{data.items.map((t: any) => <button key={t.account_id} onClick={() => setSel(t.account_id)} className={`block w-full px-4 py-3 text-left hover:bg-white/5 ${sel === t.account_id ? 'bg-white/5' : ''}`}><span className="flex justify-between"><b className="truncate text-sm">{t.name || t.email}</b>{t.unread > 0 && <span className="rounded-full bg-royal px-2 text-xs font-bold text-white">{t.unread}</span>}</span><span className="text-xs text-[#71717a]">{t.email} · {fmtDateTime(t.last_at)}</span></button>)}</Card>
          {sel ? <Thread key={sel} id={sel} onChange={reload} /> : <Card className="grid place-items-center p-10 text-sm text-[#71717a]">Select a conversation</Card>}</div>)}
    </>
  );
}
function Thread({ id, onChange }: { id: number; onChange: () => void }) {
  const { data, reload } = useData<any>(`/api/admin/support/${id}`);
  if (!data) return <Loading />;
  return <Messages base="" postUrl={`/api/admin/support/${id}`} items={data.items} reload={() => { reload(); onChange(); }} />;
}
