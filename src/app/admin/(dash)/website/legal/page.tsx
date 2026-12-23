'use client';
import { useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { PageHeader, Card, Loading, ErrorBox, Field, inputCls, btnPrimary, btnGhost, run, Spin } from '@/components/admin/ui';
import { api } from '@/lib/client';

type L = { privacy: { body: string; updated: string }; terms: { body: string; updated: string } };
export default function LegalEditor() {
  const [l, setL] = useState<L | null>(null); const [orig, setOrig] = useState(''); const [err, setErr] = useState(''); const [tab, setTab] = useState<'privacy' | 'terms'>('privacy'); const [busy, setBusy] = useState(false);
  const load = () => api<any>('/api/admin/website/legal').then((r) => { setL(r.legal); setOrig(JSON.stringify(r.legal)); }).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);
  if (err) return <ErrorBox message={err} retry={() => { setErr(''); load(); }} />; if (!l) return <Loading />;
  const cur = l[tab]; const set = (p: Partial<L['privacy']>) => setL({ ...l, [tab]: { ...cur, ...p } });
  return (
    <>
      <PageHeader title="Privacy & Terms" subtitle="Edit the legal pages shown on the website. Leave the text empty to keep the built-in template. Have your text reviewed against your local legal requirements." actions={<><a href={`/${tab}`} target="_blank" className={btnGhost}><ExternalLink size={15} />View page</a><button className={btnPrimary} disabled={busy || JSON.stringify(l) === orig} onClick={async () => { setBusy(true); const r = await run(() => api('/api/admin/website/legal', { method: 'PUT', json: l }), 'Saved — live now'); setBusy(false); if (r) setOrig(JSON.stringify(l)); }}>{busy ? <Spin /> : 'Save'}</button></>} />
      <div role="tablist" className="mb-4 flex gap-1">{(['privacy', 'terms'] as const).map((t) => <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`rounded-lg px-3 py-1.5 text-sm font-medium ${tab === t ? 'bg-royal text-white' : 'bg-navy/10'}`}>{t === 'privacy' ? 'Privacy Policy' : 'Terms of Service'}</button>)}</div>
      <Card className="space-y-4 p-4">
        <Field label="“Last updated” label"><input className={inputCls + ' max-w-xs'} maxLength={40} value={cur.updated} onChange={(e) => set({ updated: e.target.value })} placeholder="December 2026" /></Field>
        <Field label="Page text" hint="Use “## Heading” for headings, “- item” for bullets, and a blank line between paragraphs. Empty = built-in template."><textarea className={inputCls + ' font-mono text-xs'} rows={22} maxLength={30000} value={cur.body} onChange={(e) => set({ body: e.target.value })} /></Field>
      </Card>
    </>
  );
}
