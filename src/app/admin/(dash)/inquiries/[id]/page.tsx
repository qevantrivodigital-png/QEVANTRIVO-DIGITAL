'use client';
import { useServices } from '@/lib/use-services';
import { useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Archive, ArrowLeft, Mail, MessageCircle, Phone, Trash2, FolderPlus, ArchiveRestore } from 'lucide-react';
import { PageHeader, Card, useData, Loading, ErrorBox, Badge, Field, inputCls, btnPrimary, btnGhost, btnDanger, fmtDateTime, run, Spin } from '@/components/admin/ui';
import {INQUIRY_STATUSES, serviceTitle} from '@/lib/constants';
import { api } from '@/lib/client';

export default function InquiryDetail() {
  const { services: SERVICES } = useServices();
  const { id } = useParams<{ id: string }>(); const router = useRouter();
  const { data, loading, error, reload } = useData<any>(`/api/admin/inquiries/${id}`);
  const acct = useData<any>('/api/admin/account');
  const [note, setNote] = useState(''); const [busy, setBusy] = useState('');
  const [mail, setMail] = useState({ subject: '', message: '' });
  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorBox message={error || 'Not found'} retry={reload} />;
  const i = data.item; const emailOk = acct.data?.emailConfigured;
  const waNumber = i.phone.replace(/\D/g, '');

  const patch = async (json: object, msg: string) => { await run(() => api(`/api/admin/inquiries/${id}`, { method: 'PATCH', json }), msg); reload(); };
  async function addNote() { if (!note.trim()) return; setBusy('note'); await run(() => api(`/api/admin/inquiries/${id}/notes`, { method: 'POST', json: { body: note } }), 'Note added'); setNote(''); setBusy(''); reload(); }
  async function del() { if (!confirm('Delete this inquiry permanently? This cannot be undone.')) return; const r = await run(() => api(`/api/admin/inquiries/${id}`, { method: 'DELETE' }), 'Inquiry deleted'); if (r) router.push('/admin/inquiries'); }
  async function convert() { setBusy('convert'); const r = await run(() => api<any>(`/api/admin/inquiries/${id}/convert`, { method: 'POST' }), 'Client and project created'); setBusy(''); if (r) router.push(`/admin/projects?open=${r.projectId}`); }
  async function sendMail(e: React.FormEvent) {
    e.preventDefault(); setBusy('mail');
    const r = await run(() => api(`/api/admin/inquiries/${id}/email`, { method: 'POST', json: mail }), 'Email sent'); setBusy('');
    if (r) { setMail({ subject: '', message: '' }); reload(); }
  }

  return (
    <>
      <Link href="/admin/inquiries" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-navy/60 hover:text-royal"><ArrowLeft size={16} />All inquiries</Link>
      <PageHeader title={i.name} subtitle={`Inquiry #${i.id} · submitted ${fmtDateTime(i.created_at)}${i.archived ? ' · archived' : ''}`}
        actions={<><button className={btnGhost} onClick={() => patch({ archived: !i.archived }, i.archived ? 'Restored' : 'Archived')}>{i.archived ? <ArchiveRestore size={16} /> : <Archive size={16} />}{i.archived ? 'Restore' : 'Archive'}</button><button className={btnDanger} onClick={del}><Trash2 size={16} />Delete</button></>} />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="p-5 sm:p-6">
            <h2 className="font-semibold">Project details</h2>
            <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
              <div><dt className="text-navy/50">Requested service</dt><dd className="mt-0.5 font-medium">{serviceTitle(i.service_slug)}</dd></div>
              <div><dt className="text-navy/50">Project budget</dt><dd className="mt-0.5 font-medium">{i.budget || 'Not provided'}</dd></div>
              <div><dt className="text-navy/50">Company</dt><dd className="mt-0.5 font-medium">{i.company || '—'}</dd></div>
              <div><dt className="text-navy/50">Status</dt><dd className="mt-0.5"><Badge>{i.status}</Badge></dd></div>
            </dl>
            <h3 className="mt-6 text-sm text-navy/50">Description</h3>
            <p className="mt-1.5 whitespace-pre-wrap rounded-xl bg-mist p-4 text-sm leading-relaxed">{i.details}</p>
          </Card>

          <Card className="p-5 sm:p-6">
            <h2 className="font-semibold">Internal notes <span className="text-xs font-normal text-navy/45">· never visible to the client</span></h2>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row"><textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="Add a private note…" aria-label="New internal note" className={`${inputCls} flex-1`} /><button onClick={addNote} disabled={!note.trim() || busy === 'note'} className={`${btnPrimary} sm:self-start`}>{busy === 'note' ? <Spin /> : 'Add note'}</button></div>
            {data.notes.length === 0 ? <p className="mt-4 text-sm text-navy/45">No notes yet.</p> : <ul className="mt-4 space-y-3">{data.notes.map((n: any) => <li key={n.id} className="rounded-xl border border-line p-3.5"><p className="whitespace-pre-wrap text-sm">{n.body}</p><p className="mt-1.5 text-xs text-navy/45">{n.author || 'Admin'} · {fmtDateTime(n.created_at)}</p></li>)}</ul>}
          </Card>

          <Card className="p-5 sm:p-6">
            <h2 className="font-semibold">Email reply</h2>
            {!emailOk ? <p className="mt-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">Email sending is not configured on this server, so replies cannot be sent from here. Set the <code>SMTP_*</code> variables in <code>.env</code> to enable it. Until then, use the contact buttons on the right. Nothing is marked as sent.</p> : (
              <form onSubmit={sendMail} className="mt-4 space-y-3">
                <Field label={`To: ${i.email}`}><input required minLength={2} value={mail.subject} onChange={(e) => setMail({ ...mail, subject: e.target.value })} placeholder="Subject" className={inputCls} /></Field>
                <textarea required minLength={5} rows={6} value={mail.message} onChange={(e) => setMail({ ...mail, message: e.target.value })} aria-label="Message" placeholder="Write your reply…" className={inputCls} />
                <button disabled={busy === 'mail'} className={btnPrimary}>{busy === 'mail' ? <Spin /> : <><Mail size={16} />Send email</>}</button>
              </form>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-5">
            <h2 className="font-semibold">Update status</h2>
            <select value={i.status} onChange={(e) => patch({ status: e.target.value }, 'Status updated')} aria-label="Inquiry status" className={`${inputCls} mt-3`}>{INQUIRY_STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
          </Card>
          <Card className="p-5">
            <h2 className="font-semibold">Client contact</h2>
            <p className="mt-3 text-sm font-medium">{i.name}</p>
            <div className="mt-3 space-y-2">
              <a href={`mailto:${i.email}`} className={`${btnGhost} w-full justify-start`}><Mail size={16} /><span className="truncate">{i.email}</span></a>
              <a href={`tel:${i.phone.replace(/[^+\d]/g, '')}`} className={`${btnGhost} w-full justify-start`}><Phone size={16} />{i.phone}</a>
              {waNumber.length >= 6 && <a href={`https://wa.me/${waNumber}`} target="_blank" rel="noopener noreferrer" className={`${btnGhost} w-full justify-start`}><MessageCircle size={16} />Open in WhatsApp</a>}
            </div>
            <p className="mt-3 text-xs text-navy/45">These links open your own mail, phone or WhatsApp app. Nothing is sent automatically.</p>
          </Card>
          <Card className="p-5">
            <h2 className="font-semibold">Client &amp; projects</h2>
            {data.client && <p className="mt-3 text-sm">Client: <Link href={`/admin/clients?open=${data.client.id}`} className="font-medium text-royal hover:underline">{data.client.name}</Link></p>}
            {data.projects.map((p: any) => <p key={p.id} className="mt-2 flex items-center justify-between gap-2 text-sm"><Link href={`/admin/projects?open=${p.id}`} className="truncate font-medium text-royal hover:underline">{p.title}</Link><Badge>{p.status}</Badge></p>)}
            {data.projects.length === 0 && <button onClick={convert} disabled={busy === 'convert'} className={`${btnPrimary} mt-4 w-full`}>{busy === 'convert' ? <Spin /> : <><FolderPlus size={16} />Create client project</>}</button>}
          </Card>
        </div>
      </div>
    </>
  );
}
