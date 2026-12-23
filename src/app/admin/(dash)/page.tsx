'use client';
import { useServices } from '@/lib/use-services';
import Link from 'next/link';
import { PageHeader, Card, useData, Badge, Empty, fmtDateTime } from '@/components/admin/ui';
import {serviceTitle} from '@/lib/constants';
import { Gate, KpiRow, TrendCard, StatusServices, useAnalytics } from '@/components/admin/Dashboard';

export default function Overview() {
  const { services: SERVICES } = useServices();
  const a = useAnalytics();
  const recent = useData<any>('/api/admin/stats');
  return (
    <>
      <PageHeader title="Overview" subtitle="Live numbers from your database. Revenue is not shown because no payment data is collected." />
      <Gate q={a}>{(d) => (
        <div className="space-y-6">
          <KpiRow d={d} />
          <TrendCard d={d} range={a.range} setRange={a.setRange} keys={['registrations', 'inquiries', 'clients']} />
          <StatusServices d={d} />
        </div>
      )}</Gate>
      {recent.data && (
        <div className="mt-6 grid gap-6 xl:grid-cols-5">
          <Card className="overflow-hidden xl:col-span-3">
            <div className="flex items-center justify-between border-b border-line px-5 py-4"><h2 className="font-semibold">Recent inquiries</h2><Link href="/admin/inquiries" className="text-sm font-semibold text-royal">View all</Link></div>
            {recent.data.recent.length === 0 ? <div className="p-5"><Empty title="No inquiries yet" text="Submissions from the public contact form will appear here." /></div> : (
              <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="text-left text-xs uppercase tracking-wide text-[#71717a]"><tr><th className="px-5 py-3">Client</th><th className="px-3 py-3">Service</th><th className="px-3 py-3">Status</th><th className="px-5 py-3">Date</th></tr></thead>
                <tbody>{recent.data.recent.map((r: any) => (
                  <tr key={r.id} className="border-t border-line/70 hover:bg-white/[0.03]"><td className="px-5 py-3"><Link href={`/admin/inquiries/${r.id}`} className="font-medium hover:text-royal">{r.name}</Link><div className="text-xs text-[#71717a]">{r.email}</div></td>
                    <td className="px-3 py-3">{serviceTitle(r.service_slug)}</td><td className="px-3 py-3"><Badge>{r.status}</Badge></td><td className="whitespace-nowrap px-5 py-3 text-[#a1a1aa]">{fmtDateTime(r.created_at)}</td></tr>
                ))}</tbody></table></div>
            )}
          </Card>
          <Card className="xl:col-span-2">
            <div className="flex items-center justify-between border-b border-line px-5 py-4"><h2 className="font-semibold">Recent activity</h2><Link href="/admin/activity" className="text-sm font-semibold text-royal">View all</Link></div>
            {recent.data.activity.length === 0 ? <p className="p-5 text-sm text-[#71717a]">Activity will appear as you work.</p> : (
              <ul className="divide-y divide-line/70">{recent.data.activity.map((x: any) => <li key={x.id} className="flex gap-3 px-5 py-3"><span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-royal" /><div><p className="text-sm">{x.text}</p><p className="text-xs text-[#71717a]">{fmtDateTime(x.created_at)}</p></div></li>)}</ul>
            )}
          </Card>
        </div>
      )}
    </>
  );
}
