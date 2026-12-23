'use client';
import Link from 'next/link';
import { Activity, Bot, ExternalLink, FilePlus2, Globe, LayoutDashboard, Layers, Menu, Search, Settings2, Sparkles } from 'lucide-react';
import { PageHeader, Card, useData, Loading, ErrorBox, fmtDateTime } from '@/components/admin/ui';

const Stat = ({ label, value, sub }: { label: string; value: React.ReactNode; sub?: string }) => (
  <Card className="p-4"><p className="text-xs font-medium uppercase tracking-wide text-navy/50">{label}</p><p className="mt-1 text-2xl font-semibold">{value}</p>{sub && <p className="mt-0.5 text-xs text-navy/50">{sub}</p>}</Card>
);
const ACTIONS = [
  { href: '/admin/website/pages?new=1', label: 'Create New Page', Icon: FilePlus2 }, { href: '/admin/services', label: 'Add New Service', Icon: Layers },
  { href: '/admin/website/homepage', label: 'Edit Homepage', Icon: LayoutDashboard }, { href: '/admin/website/navigation', label: 'Manage Navigation', Icon: Menu },
  { href: '/admin/website/appearance', label: 'Customize Website', Icon: Settings2 }, { href: '/admin/website/seo', label: 'Manage SEO', Icon: Search },
  { href: '/admin/ai/config', label: 'Update AI Knowledge', Icon: Bot }, { href: '/', label: 'Preview Website', Icon: ExternalLink, ext: true },
] as { href: string; label: string; Icon: any; ext?: boolean }[];

export default function WebsiteControlCenter() {
  const { data: d, loading, error, reload } = useData<any>('/api/admin/website/overview');
  return (
    <>
      <PageHeader title="Website Control Center" subtitle="Everything that appears on your public website, in one place." />
      <section aria-label="Quick actions" className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {ACTIONS.map(({ href, label, Icon, ext }) => (
          <Link key={label} href={href} {...(ext ? { target: '_blank' } : {})} className="flex min-h-[64px] items-center gap-3 rounded-xl border border-line bg-white p-3 text-sm font-semibold transition-colors hover:border-royal hover:text-royal"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-royal/10 text-royal"><Icon size={18} /></span>{label}</Link>
        ))}
      </section>
      {loading && !d ? <Loading /> : error ? <ErrorBox message={error} retry={reload} /> : d && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Website pages" value={d.pages.total} sub={`${d.pages.archived} archived`} /><Stat label="Published pages" value={d.pages.published} /><Stat label="Draft pages" value={d.pages.draft} />
            <Stat label="Page sections (live)" value={d.sections} />
            <Stat label="Total services" value={d.services?.total ?? 0} /><Stat label="Active services" value={d.services?.active ?? 0} />
            <Stat label="Navigation links" value={d.navLinks} /><Stat label="Active promotions" value={d.promotions.offers} sub={`${d.promotions.plans} published pricing plans`} />
          </div>
          <div className="mt-4 grid gap-4 lg:grid-cols-3">
            <Card className="p-5"><h2 className="flex items-center gap-2 font-semibold"><Search size={16} />SEO health</h2>
              <p className="mt-2 text-sm text-navy/70">{d.seo.pagesMissingMeta === 0 ? 'Every published custom page has an SEO title and description.' : `${d.seo.pagesMissingMeta} published page(s) are missing an SEO title or description.`}</p>
              <Link href="/admin/seo" className="mt-3 inline-block text-sm font-semibold text-royal">Open SEO management →</Link></Card>
            <Card className="p-5"><h2 className="flex items-center gap-2 font-semibold"><Sparkles size={16} />AI chatbot knowledge</h2>
              <p className="mt-2 text-sm text-navy/70">The assistant can use {d.ai?.services ?? 0} active services, {d.ai?.plans ?? 0} published plans and {d.ai?.faqs ?? 0} published FAQs.</p>
              <Link href="/admin/ai/config" className="mt-3 inline-block text-sm font-semibold text-royal">Open AI configuration →</Link></Card>
            <Card className="p-5"><h2 className="flex items-center gap-2 font-semibold"><Globe size={16} />Performance status</h2>
              <p className="mt-2 text-sm text-navy/70">Database responded in {d.performance.dbMs} ms. Public content is cached for up to {d.performance.publicCacheSeconds} s and refreshed instantly after every admin change.</p></Card>
          </div>
          <Card className="mt-4 p-5">
            <h2 className="flex items-center gap-2 font-semibold"><Activity size={16} />Recent website changes</h2>
            {d.recent.length === 0 ? <p className="mt-2 text-sm text-navy/55">No tracked changes yet. Page, navigation and settings changes made from the Control Center are recorded here.</p> : (
              <ul className="mt-3 divide-y divide-line">{d.recent.map((r: any) => <li key={r.id} className="flex flex-wrap justify-between gap-2 py-2 text-sm"><span><b>{r.action}</b> <span className="text-navy/55">· {r.resource}{r.resource_id ? ` #${r.resource_id}` : ''} · {r.admin_email}</span></span><span className="text-xs text-navy/45">{fmtDateTime(r.created_at)}</span></li>)}</ul>)}
          </Card>
        </>
      )}
    </>
  );
}
