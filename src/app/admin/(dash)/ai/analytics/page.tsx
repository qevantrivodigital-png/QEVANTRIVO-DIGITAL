'use client';
import { PageHeader, Card, useData, Loading, ErrorBox } from '@/components/admin/ui';
import { HBars } from '@/components/admin/charts';

export default function AiAnalytics() {
  const { data, loading, error, reload } = useData<any>('/api/admin/ai/stats');
  if (loading && !data) return <Loading />; if (error) return <ErrorBox message={error} retry={reload} />;
  const t = data.totals; const e = data.escalations;
  const block = (title: string, rows: { name: string; n: number }[], empty: string) => <Card className="p-4"><h3 className="mb-3 font-semibold">{title}</h3>{rows.length ? <HBars rows={rows.map((r) => ({ label: r.name, value: r.n }))} /> : <p className="text-sm text-[#71717a]">{empty}</p>}</Card>;
  return (
    <>
      <PageHeader title="Lead & Conversion Analytics" subtitle="Every figure is calculated from actual conversation records." />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[['Conversations', t.total], ['Successful registrations', t.registered], ['Abandoned', t.abandoned], ['Admin handovers', `${e.total} (${e.resolved} resolved)`]].map(([l, v]) => <Card key={l as string} className="p-4"><p className="text-xs text-[#a1a1aa]">{l}</p><p className="mt-1 text-2xl font-semibold">{v}</p></Card>)}
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {block('Most selected services', data.services, 'No data yet.')}{block('Most requested features', data.features, 'No data yet.')}
        {block('Popular budget ranges', data.budgets, 'No budgets selected yet.')}{block('Package selection', data.packages, 'No package selections yet.')}
      </div>
    </>
  );
}
