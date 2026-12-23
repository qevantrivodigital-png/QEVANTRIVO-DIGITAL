'use client';
import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { PageHeader, Card, useData, Empty, ErrorBox, Skeleton, inputCls, fmtDateTime } from '@/components/admin/ui';
import { Pager } from '@/components/admin/Pager';

export default function ActivityLogs() {
  const [q, setQ] = useState(''); const [dq, setDq] = useState(''); const [from, setFrom] = useState(''); const [to, setTo] = useState(''); const [page, setPage] = useState(1);
  useEffect(() => { const t = setTimeout(() => { setDq(q); setPage(1); }, 300); return () => clearTimeout(t); }, [q]);
  const { data, error, reload } = useData<any>(`/api/admin/activity?page=${page}&q=${encodeURIComponent(dq)}&from=${from}&to=${to}`);
  return (
    <>
      <PageHeader title="Activity Logs" subtitle="A record of changes made in the admin panel." />
      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative min-w-[220px] flex-1"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#71717a]" /><input className={`${inputCls} !pl-9`} placeholder="Search activity…" aria-label="Search activity" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <input type="date" aria-label="From date" className={`${inputCls} !w-auto`} value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} />
        <input type="date" aria-label="To date" className={`${inputCls} !w-auto`} value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} />
      </div>
      {error ? <ErrorBox message={error} retry={reload} /> : !data ? <Skeleton className="h-64" /> : data.items.length === 0 ? <Empty title="No activity found" text="Try a different search or date range." /> : (
        <Card className="divide-y divide-line/70">{data.items.map((a: any) => <div key={a.id} className="flex items-start gap-3 px-5 py-3.5"><span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-royal" /><div className="min-w-0 flex-1"><p className="text-sm">{a.text}</p></div><time className="shrink-0 text-xs text-[#71717a]">{fmtDateTime(a.created_at)}</time></div>)}</Card>
      )}
      {data && <Pager page={page} total={data.total} size={data.pageSize} set={setPage} />}
    </>
  );
}
