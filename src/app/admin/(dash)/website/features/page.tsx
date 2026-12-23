'use client';
import Link from 'next/link';
import { useState } from 'react';
import { CheckCircle2, CircleSlash } from 'lucide-react';
import { PageHeader, Card, useData, Loading, ErrorBox, run } from '@/components/admin/ui';
import { api } from '@/lib/client';

export default function Features() {
  const { data, loading, error, reload } = useData<any>('/api/admin/website/features'); const [busy, setBusy] = useState('');
  if (error) return <ErrorBox message={error} retry={reload} />; if (loading && !data) return <Loading />;
  const f = data.features, st = data.status, c = data.counts;
  const toggle = async (k: string, v: boolean) => { setBusy(k); await run(() => api('/api/admin/website/features', { method: 'PUT', json: { ...f, [k]: v } }), v ? 'Enabled' : 'Hidden from the public site'); setBusy(''); reload(); };
  const Badge = ({ on, yes = 'On', no = 'Off' }: { on: boolean; yes?: string; no?: string }) => <span className={`flex items-center gap-1 text-xs font-semibold ${on ? 'text-emerald-600' : 'text-amber-600'}`}>{on ? <CheckCircle2 size={14} /> : <CircleSlash size={14} />}{on ? yes : no}</span>;
  const switchable = [
    ['projects', 'Projects & case studies', `${c.projects} published`, '/admin/showcase'], ['pricing', 'Pricing', `${c.plans} published packages`, '/admin/pricing'], ['offers', 'Offers', `${c.offers} published offers`, '/admin/offers'],
  ] as const;
  const fixed = [
    ['Services', 'Always on — manage under Services', '/admin/services', null], ['Client portal', 'Always on — sign-in for clients', '/admin/portal', null], ['Team portal', 'Always on — sign-in for team members', '/admin/team', null],
    ['Collaboration hub', 'Always on', '/admin/hub', null], ['AI Workforce', 'Always on', '/admin/workforce', null],
    ['AI assistant (chatbot)', 'Switch on or off in AI Settings', '/admin/ai/settings', st.ai], ['Google sign-in', st.google ? 'Configured' : 'Needs GOOGLE_CLIENT_ID in the server environment', '/admin/security', st.google],
    ['Email sending', st.mail ? 'Configured' : 'Not configured — emails are not sent; messages are stored only', '/admin/settings', st.mail], ['Google Analytics', st.analytics ? 'Configured' : 'Not configured (first-party analytics is separate)', '/admin/settings', st.analytics],
  ] as const;
  return (
    <>
      <PageHeader title="Features" subtitle="Every module that exists on this website and its status. Only modules that can be safely hidden have a switch; hidden modules disappear from menus and the sitemap and their pages return “not found”." />
      <h2 className="mb-2 font-semibold">Public modules you can switch</h2>
      <div className="mb-6 grid gap-3 md:grid-cols-3">{switchable.map(([k, label, sub, href]) => <Card key={k} className="p-4"><div className="flex items-start justify-between gap-2"><div><p className="font-semibold">{label}</p><p className="text-xs text-navy/55">{sub}</p></div><Badge on={f[k]} yes="Visible" no="Hidden" /></div>
        <div className="mt-3 flex items-center justify-between"><Link href={href} className="text-sm font-semibold text-royal">Manage</Link>
          <button role="switch" aria-checked={f[k]} aria-label={`Show ${label}`} disabled={busy === k} onClick={() => toggle(k, !f[k])} className={`h-6 w-11 rounded-full p-0.5 transition-colors ${f[k] ? 'bg-royal' : 'bg-navy/25'}`}><span className={`block h-5 w-5 rounded-full bg-white transition-transform ${f[k] ? 'translate-x-5' : ''}`} /></button></div></Card>)}</div>
      <h2 className="mb-2 font-semibold">Other modules</h2>
      <Card className="divide-y divide-line/60 p-0">{fixed.map(([name, note, href, on]) => <div key={name} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm"><div><p className="font-medium">{name}</p><p className="text-xs text-navy/55">{note}</p></div><div className="flex items-center gap-4">{on !== null && <Badge on={!!on} yes="Active" no="Inactive" />}<Link href={href} className="text-sm font-semibold text-royal">Open</Link></div></div>)}</Card>
    </>
  );
}
