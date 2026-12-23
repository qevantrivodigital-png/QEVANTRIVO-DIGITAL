'use client';
import Link from 'next/link';
import { PageHeader, Card, useData, Loading, ErrorBox, Badge, fmtDateTime } from '@/components/admin/ui';

function List({ title, empty, items }: { title: string; empty: string; items: any[] }) {
  return (
    <Card className="p-5 sm:p-6"><h2 className="font-semibold">{title} <span className="text-[#71717a]">({items.length})</span></h2>
      {items.length === 0 ? <p className="mt-2 text-sm text-[#71717a]">{empty}</p> : <ul className="mt-3 divide-y divide-line">{items.map((i) => (
        <li key={`${i.registration_id}-${i.id ?? 'r'}`} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
          <div className="min-w-0"><Link href={`/admin/portal/${i.registration_id}`} className="font-semibold text-royal hover:underline">{i.project_title}</Link><span className="text-[#71717a]"> · {i.client_name} · {i.reference}</span>
            {i.milestone_title && <p className="text-[#71717a]">{i.milestone_title} · v{i.version}{i.submitted_at ? ` · sent ${fmtDateTime(i.submitted_at)}` : ''}</p>}
            {i.review_comment && <p className="mt-1 rounded-md bg-amber-50 p-2 text-amber-900">{i.review_comment}</p>}</div>
          <Link href={`/admin/portal/${i.registration_id}`} className="text-sm font-semibold text-royal hover:underline">Open <Badge>{i.status ?? 'Ready'}</Badge></Link>
        </li>))}</ul>}
    </Card>
  );
}
export default function HubQueue() {
  const { data, loading, error, reload } = useData<any>('/api/admin/hub');
  if (loading && !data) return <Loading />; if (error || !data) return <ErrorBox message={error || 'Failed'} retry={reload} />;
  return (
    <>
      <PageHeader title="Collaboration Hub" subtitle="Deliverables waiting for client review, revision requests to handle, and projects ready to complete." />
      <div className="space-y-5">
        <List title="Revision requests to handle" empty="No revision requests." items={data.revisions} />
        <List title="Awaiting client review" empty="Nothing is waiting for a client." items={data.awaiting} />
        <List title="Ready to complete (all milestones approved)" empty="No project is ready yet." items={data.ready} />
      </div>
    </>
  );
}
