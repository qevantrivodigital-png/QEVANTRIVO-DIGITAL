'use client';
import Link from 'next/link';
import { PageHeader, Card, useData, Loading, ErrorBox } from '@/components/admin/ui';
import { HBars } from '@/components/admin/charts';

const Stat = ({ label, value, hint }: { label: string; value: string | number; hint?: string }) => <Card className="p-4"><p className="text-xs text-[#a1a1aa]">{label}</p><p className="mt-1 text-2xl font-semibold">{value}</p>{hint && <p className="text-xs text-[#71717a]">{hint}</p>}</Card>;
export default function AiOverview() {
  const { data, loading, error, reload } = useData<any>('/api/admin/ai/stats');
  if (loading && !data) return <Loading />; if (error) return <ErrorBox message={error} retry={reload} />;
  const t = data.totals;
  return (
    <>
      <PageHeader title="AI Overview" subtitle="Live statistics from real assistant conversations and registrations." actions={<Link href="/admin/ai/conversations" className="text-sm text-royal">Open conversations →</Link>} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Total conversations" value={t.total} /><Stat label="Active (last 24h)" value={t.active} /><Stat label="Completed / resolved" value={t.completed} /><Stat label="Project registrations" value={t.registered} />
        <Stat label="Conversion rate" value={`${t.conversion}%`} hint="Registrations ÷ conversations that picked a service" /><Stat label="Pending admin requests" value={data.escalations.pending} hint={`${data.escalations.total} handovers in total`} /><Stat label="Abandoned" value={t.abandoned} hint="Active, no activity for 24h+" /><Stat label="Custom offers approved" value={data.customOffers.approved} hint={`${data.customOffers.rejected} rejected`} />
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card className="p-4"><h3 className="mb-3 font-semibold">Most requested services</h3>{data.services.length ? <HBars rows={data.services.map((s: any) => ({ label: s.name, value: s.n }))} /> : <p className="text-sm text-[#71717a]">No conversations yet.</p>}</Card>
        <Card className="p-4"><h3 className="mb-3 font-semibold">Most selected packages</h3>{data.packages.length ? <HBars rows={data.packages.map((s: any) => ({ label: s.name, value: s.n }))} /> : <p className="text-sm text-[#71717a]">No package selections yet.</p>}</Card>
      </div>
    </>
  );
}
