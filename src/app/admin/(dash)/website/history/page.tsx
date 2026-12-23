'use client';
import { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { PageHeader, Card, useData, Loading, ErrorBox, Empty, inputCls, fmtDateTime } from '@/components/admin/ui';
import { Pager } from '@/components/admin/Pager';

export default function History() {
  const [page, setPage] = useState(1); const [resource, setResource] = useState(''); const [who, setWho] = useState(''); const [open, setOpen] = useState<number | null>(null);
  const { data, loading, error, reload } = useData<any>(`/api/admin/website/activity?page=${page}&resource=${resource}&admin=${encodeURIComponent(who)}`);
  if (error) return <ErrorBox message={error} retry={reload} />;
  return (
    <>
      <PageHeader title="Change history" subtitle="Who changed what on the website and when, with the previous and new values. Passwords and tokens are never recorded." />
      <Card className="mb-3 flex flex-wrap gap-3 p-3"><select aria-label="Resource" className={inputCls + ' !w-auto'} value={resource} onChange={(e) => { setResource(e.target.value); setPage(1); }}><option value="">All areas</option>{(data?.resources ?? []).map((r: string) => <option key={r} value={r}>{r}</option>)}</select>
        <input aria-label="Admin" className={inputCls + ' max-w-[260px]'} placeholder="Filter by admin email…" value={who} onChange={(e) => { setWho(e.target.value); setPage(1); }} /></Card>
      {loading && !data ? <Loading /> : !data.items.length ? <Empty title="No changes recorded yet" text="Edits to pages, services, appearance, SEO, AI knowledge and more will appear here." /> : (
        <ul className="space-y-2">{data.items.map((c: any) => <li key={c.id}><Card className="p-3">
          <button className="flex w-full items-center gap-2 text-left text-sm" aria-expanded={open === c.id} onClick={() => setOpen(open === c.id ? null : c.id)}>{open === c.id ? <ChevronDown size={15} /> : <ChevronRight size={15} />}<span className="font-semibold">{c.action}</span><span className="rounded-full bg-navy/10 px-2 py-0.5 text-xs">{c.resource}{c.resource_id ? ` · ${c.resource_id}` : ''}</span><span className="ml-auto text-xs text-navy/55">{c.admin_email} · {fmtDateTime(c.created_at)}</span></button>
          {open === c.id && <div className="mt-3 grid gap-3 md:grid-cols-2">{(['prev', 'next'] as const).map((k) => <div key={k} className="min-w-0"><p className="mb-1 text-xs font-semibold text-navy/55">{k === 'prev' ? 'Previous value' : 'New value'}</p><pre className="max-h-64 overflow-auto whitespace-pre-wrap break-all rounded-lg bg-navy/10 p-2 text-xs">{c[k] == null ? '—' : JSON.stringify(c[k], null, 2)}</pre></div>)}</div>}
        </Card></li>)}</ul>)}
      {data && <Pager page={page} total={data.total} size={data.pageSize} set={setPage} />}
    </>
  );
}
