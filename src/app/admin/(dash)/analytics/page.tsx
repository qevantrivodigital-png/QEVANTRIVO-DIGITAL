'use client';
import { PageHeader, Card } from '@/components/admin/ui';
import { Gate, KpiRow, TrendCard, StatusServices, RatingsCard, useAnalytics } from '@/components/admin/Dashboard';

export default function Analytics() {
  const a = useAnalytics();
  return (
    <>
      <PageHeader title="Analytics" subtitle="Registrations, client growth, inquiries, project status, services and review ratings — all from real records." />
      <Gate q={a}>{(d) => (
        <div className="space-y-6">
          <KpiRow d={d} />
          <TrendCard d={d} range={a.range} setRange={a.setRange} keys={['registrations', 'clients', 'inquiries']} />
          <div className="grid gap-6 lg:grid-cols-3">
            {(['registrations', 'clients', 'inquiries'] as const).map((k) => (
              <Card key={k} className="p-5"><p className="text-sm text-[#a1a1aa]">{{ registrations: 'Registrations', clients: 'Client growth', inquiries: 'Inquiry trend' }[k]}</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums">{d.series[k].reduce((s: number, x: any) => s + x.n, 0)}</p><p className="text-xs text-[#71717a]">in selected period</p></Card>
            ))}
          </div>
          <StatusServices d={d} />
          <RatingsCard d={d} />
        </div>
      )}</Gate>
    </>
  );
}
