'use client';
import { useEffect, useState } from 'react';
import { PageHeader, Card, useData, Loading, ErrorBox, Field, inputCls, btnPrimary, run, Spin } from '@/components/admin/ui';
import { api } from '@/lib/client';

const GROUPS: { title: string; fields: { k: string; label: string; long?: boolean }[] }[] = [
  { title: 'Hero', fields: [{ k: 'hero_heading', label: 'Hero heading' }, { k: 'hero_description', label: 'Hero description', long: true }, { k: 'hero_cta_primary', label: 'Primary button text' }, { k: 'hero_cta_secondary', label: 'Secondary button text' }] },
  { title: 'About', fields: [{ k: 'about_heading', label: 'About heading' }, { k: 'about_body', label: 'About content (blank line = new paragraph)', long: true }] },
  { title: 'Our Team section', fields: [{ k: 'team_heading', label: 'Team heading' }, { k: 'team_text', label: 'Team description', long: true }] },
  { title: 'Services section', fields: [{ k: 'services_heading', label: 'Services heading' }] },
  { title: 'Contact section', fields: [{ k: 'contact_heading', label: 'Contact heading' }, { k: 'contact_text', label: 'Contact supporting text', long: true }] },
  { title: 'Final call to action', fields: [{ k: 'cta_heading', label: 'CTA heading' }, { k: 'cta_text', label: 'CTA description', long: true }] },
  { title: 'Footer', fields: [{ k: 'footer_description', label: 'Footer description', long: true }] },
];

export default function ContentPage() {
  const { data, loading, error, reload } = useData<{ item: Record<string, string> }>('/api/admin/content');
  const [f, setF] = useState<Record<string, string>>({}); const [busy, setBusy] = useState(false);
  useEffect(() => { if (data) setF(data.item); }, [data]);
  async function save(e: React.FormEvent) { e.preventDefault(); setBusy(true); await run(() => api('/api/admin/content', { method: 'PUT', json: f }), 'Website content updated'); setBusy(false); reload(); }
  if (loading && !data) return <Loading />; if (error) return <ErrorBox message={error} retry={reload} />;
  return (
    <>
      <PageHeader title="Website Content" subtitle="Edit public website text. Changes go live immediately, with no code changes. Service descriptions are edited under Services." />
      <form onSubmit={save} className="space-y-6">
        {GROUPS.map((g) => (
          <Card key={g.title} className="p-5 sm:p-6"><h2 className="mb-4 font-semibold">{g.title}</h2>
            <div className="space-y-4">{g.fields.map((x) => <Field key={x.k} label={x.label}>{x.long ? <textarea rows={x.k === 'about_body' ? 7 : 3} value={f[x.k] ?? ''} onChange={(e) => setF({ ...f, [x.k]: e.target.value })} className={inputCls} /> : <input value={f[x.k] ?? ''} onChange={(e) => setF({ ...f, [x.k]: e.target.value })} className={inputCls} />}</Field>)}</div>
          </Card>))}
        <div className="sticky bottom-4 flex justify-end"><button disabled={busy} className={`${btnPrimary} shadow-lg`}>{busy ? <Spin /> : 'Save changes'}</button></div>
      </form>
    </>
  );
}
