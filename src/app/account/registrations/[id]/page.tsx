import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { SiteHeader } from '@/components/site/SiteHeader';
import { RegistrationActions } from '@/components/site/AccountActions';
import { getClient } from '@/lib/client-auth';
import { one, query } from '@/lib/db';

export const metadata: Metadata = { title: 'Registration details', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id); if (!Number.isInteger(id) || id < 1) notFound();
  const me = await getClient(); if (!me) redirect(`/login?next=/account/registrations/${id}`);
  // Ownership enforced by account_id from the verified session. Internal notes are never selected.
  const r = await one<any>(`SELECT r.*, p.title AS project_title, p.slug AS project_slug, (SELECT status FROM showcase_reviews v WHERE v.registration_id=r.id) AS review_status FROM showcase_registrations r JOIN showcase_projects p ON p.id=r.project_id WHERE r.id=$1 AND r.account_id=$2`, [id, me.id]);
  if (!r) notFound();
  const history = await query<any>(`SELECT id, kind, status, message, actor, created_at FROM registration_history WHERE registration_id=$1 ORDER BY created_at DESC`, [id]);
  const row = (k: string, v?: string | null) => v ? <div><dt className="text-xs uppercase tracking-wide text-navy/45">{k}</dt><dd className="mt-0.5 whitespace-pre-wrap text-navy/80">{v}</dd></div> : null;
  return (
    <>
      <SiteHeader />
      <main className="min-h-screen bg-mist"><section className="bg-navy pb-12 pt-32 text-white"><div className="container-x"><Link href="/account" className="text-sm text-white/60 hover:text-white">← My registrations</Link><h1 className="mt-3 text-3xl font-semibold">{r.project_title}</h1><p className="mt-2 text-white/60"><span className="font-mono">{r.reference}</span> · <span className="rounded-full bg-royal px-3 py-1 text-sm font-semibold text-white">{r.status}</span></p></div></section>
        <section className="container-x grid gap-8 py-10 lg:grid-cols-[1.2fr_1fr]">
          <div className="space-y-6"><dl className="grid gap-4 rounded-2xl border border-line bg-white p-6 sm:grid-cols-2">{row('Name', r.name)}{row('Phone', r.phone)}{row('Business', r.business_name)}{row('Timeline', r.timeline)}{row('Budget', r.budget)}<div className="sm:col-span-2">{row('Requirements', r.requirements)}</div>{row('Additional features', r.extra_features)}{row('Message', r.message)}</dl>
            <div><h2 className="mb-3 text-lg font-semibold text-navy">Updates & replies</h2><ul className="space-y-3">{history.map((h: any) => <li key={h.id} className={`rounded-2xl border p-4 ${h.kind === 'admin_message' ? 'border-royal/30 bg-royal/5' : 'border-line bg-white'}`}><p className="text-xs text-navy/50">{new Date(h.created_at).toLocaleString()} · {h.kind === 'status' ? `Status: ${h.status}` : h.kind === 'admin_message' ? 'Reply from QEVANTRIVO' : 'Your update'}</p>{h.message && <p className="mt-1 whitespace-pre-wrap text-navy/80">{h.message}</p>}</li>)}</ul></div></div>
          <RegistrationActions id={r.id} status={r.status} reviewStatus={r.review_status} />
        </section></main>
    </>
  );
}
