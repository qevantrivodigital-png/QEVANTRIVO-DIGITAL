'use client';
import { useEffect, useState } from 'react';
import { PageHeader, Card, useData, Loading, ErrorBox, Field, inputCls, btnPrimary, run, Spin } from '@/components/admin/ui';
import { api } from '@/lib/client';

const F: [string, string, string?][] = [['email', 'Business email', 'name@yourdomain.com'], ['phone', 'Business phone', '+92 …'], ['whatsapp', 'WhatsApp number', 'Include country code'], ['address', 'Business details / address']];
const S: [string, string][] = [['facebook', 'Facebook URL'], ['instagram', 'Instagram URL'], ['linkedin', 'LinkedIn URL'], ['x', 'X (Twitter) URL'], ['github', 'GitHub URL'], ['youtube', 'YouTube URL']];

export default function ContactSettings() {
  const { data, loading, error, reload } = useData<{ item: Record<string, string> }>('/api/admin/contact');
  const [f, setF] = useState<Record<string, string>>({}); const [busy, setBusy] = useState(false);
  useEffect(() => { if (data) setF(data.item); }, [data]);
  async function save(e: React.FormEvent) { e.preventDefault(); setBusy(true); await run(() => api('/api/admin/contact', { method: 'PUT', json: f }), 'Contact settings saved'); setBusy(false); reload(); }
  if (loading && !data) return <Loading />; if (error) return <ErrorBox message={error} retry={reload} />;
  return (
    <>
      <PageHeader title="Contact Settings" subtitle="Only the details you fill in are shown on the website (contact section and footer). Empty fields are hidden." />
      <form onSubmit={save} className="space-y-6">
        <Card className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6">{F.map(([k, l, p]) => <Field key={k} label={l}><input value={f[k] ?? ''} placeholder={p} onChange={(e) => setF({ ...f, [k]: e.target.value })} className={inputCls} /></Field>)}</Card>
        <Card className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6">{S.map(([k, l]) => <Field key={k} label={l}><input type="url" value={f[k] ?? ''} placeholder="https://" onChange={(e) => setF({ ...f, [k]: e.target.value })} className={inputCls} /></Field>)}</Card>
        <div className="flex justify-end"><button disabled={busy} className={btnPrimary}>{busy ? <Spin /> : 'Save contact settings'}</button></div>
      </form>
    </>
  );
}
