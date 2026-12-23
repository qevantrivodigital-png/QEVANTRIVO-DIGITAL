'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { PageHeader, Card, useData, Loading, ErrorBox, inputCls, btnPrimary, btnGhost, run, Field } from '@/components/admin/ui';
import { api } from '@/lib/client';
import { AI_SERVICES } from '@/lib/assistant-config';

export default function AiConfig() {
  const { data, loading, error, reload } = useData<any>('/api/admin/ai/config'); const [cfg, setCfg] = useState<any>(null); const [fields, setFields] = useState('');
  useEffect(() => { if (data) setCfg(JSON.parse(JSON.stringify(data.config))); }, [data]);
  if (loading && !data) return <Loading />; if (error) return <ErrorBox message={error} retry={reload} />; if (!cfg) return <Loading />;
  const svc = (k: string, patch: any) => setCfg({ ...cfg, services: { ...cfg.services, [k]: { ...cfg.services[k], ...patch } } });
  const lines = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean);
  async function save() {
    setFields('');
    const r = await run(() => api('/api/admin/ai/config', { method: 'PUT', json: { config: { ...cfg, budgets: cfg.budgets.map((b: any) => ({ ...b, min: b.min === '' || b.min == null ? null : Number(b.min), max: b.max === '' || b.max == null ? null : Number(b.max) })), currencies: cfg.currencies }, settings: data.settings } }), 'Configuration saved');
    if (r) reload();
  }
  return (
    <>
      <PageHeader title="Service & Pricing Configuration" subtitle="Control what the assistant asks and which budget ranges it offers. Package prices and offers are managed in Pricing Plans and Offers; the assistant only ever quotes those." actions={<button className={btnPrimary} onClick={save}>Save changes</button>} />
      <div className="mb-4 flex flex-wrap gap-2 text-sm"><Link className={btnGhost} href="/admin/pricing">Manage pricing plans</Link><Link className={btnGhost} href="/admin/offers">Manage offers &amp; expiry</Link></div>
      <div className="space-y-4">
        {AI_SERVICES.map((s) => { const c = cfg.services[s.key]; return (
          <Card key={s.key} className="p-4"><div className="mb-3 flex items-center justify-between"><h3 className="font-semibold">{s.title}</h3><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={c.enabled} onChange={(e) => svc(s.key, { enabled: e.target.checked })} />Enabled in assistant</label></div>
            <div className="grid gap-3 md:grid-cols-2"><Field label="Description"><textarea className={inputCls} rows={2} value={c.description} onChange={(e) => svc(s.key, { description: e.target.value })} /></Field><Field label="Delivery estimate (shown to client; leave empty if unknown)"><input className={inputCls} value={c.delivery_estimate} onChange={(e) => svc(s.key, { delivery_estimate: e.target.value })} placeholder="e.g. 3–5 weeks" /></Field>
              <Field label="Selectable features (one per line)"><textarea className={inputCls} rows={5} defaultValue={c.features.join('\n')} onBlur={(e) => svc(s.key, { features: lines(e.target.value) })} /></Field><Field label="Follow-up questions (one per line, answered Yes/No/Not sure)"><textarea className={inputCls} rows={5} defaultValue={c.extras.join('\n')} onBlur={(e) => svc(s.key, { extras: lines(e.target.value) })} /></Field></div></Card>); })}
        <Card className="p-4"><h3 className="mb-1 font-semibold">Budget ranges</h3><p className="mb-3 text-xs text-[#a1a1aa]">Shown to clients as options. None are pre-filled; clients can always enter a custom budget with a currency.</p>
          <div className="space-y-2">{cfg.budgets.map((b: any, i: number) => <div key={i} className="grid gap-2 sm:grid-cols-[1.4fr_1fr_1fr_90px_auto]"><input aria-label="Label" className={inputCls} placeholder="Label" value={b.label} onChange={(e) => { const n = [...cfg.budgets]; n[i] = { ...b, label: e.target.value }; setCfg({ ...cfg, budgets: n }); }} /><input aria-label="Minimum" className={inputCls} placeholder="Min" inputMode="decimal" value={b.min ?? ''} onChange={(e) => { const n = [...cfg.budgets]; n[i] = { ...b, min: e.target.value }; setCfg({ ...cfg, budgets: n }); }} /><input aria-label="Maximum" className={inputCls} placeholder="Max" inputMode="decimal" value={b.max ?? ''} onChange={(e) => { const n = [...cfg.budgets]; n[i] = { ...b, max: e.target.value }; setCfg({ ...cfg, budgets: n }); }} /><input aria-label="Currency" className={inputCls} maxLength={3} placeholder="USD" value={b.currency} onChange={(e) => { const n = [...cfg.budgets]; n[i] = { ...b, currency: e.target.value.toUpperCase() }; setCfg({ ...cfg, budgets: n }); }} /><button className="text-sm text-red-400" onClick={() => setCfg({ ...cfg, budgets: cfg.budgets.filter((_: any, j: number) => j !== i) })}>Remove</button></div>)}</div>
          <button className={`${btnGhost} mt-3`} onClick={() => setCfg({ ...cfg, budgets: [...cfg.budgets, { label: '', min: '', max: '', currency: cfg.currencies[0] ?? 'USD' }] })}>Add budget range</button>
          <Field label="Currencies clients can choose (comma separated)"><input className={`${inputCls} mt-3`} defaultValue={cfg.currencies.join(', ')} onBlur={(e) => setCfg({ ...cfg, currencies: e.target.value.split(',').map((x) => x.trim().toUpperCase()).filter(Boolean) })} /></Field></Card>
      </div>
    </>
  );
}
