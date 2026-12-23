import type { Metadata } from 'next';
import Link from 'next/link';
import { getClient } from '@/lib/client-auth';
import { listProjects } from '@/lib/portal';
import { query } from '@/lib/db';
import { PEmpty, Pill, Bar } from '@/components/portal/kit';
import { fd } from '@/components/portal/format';
import { progressOf } from '@/components/portal/format';
import { serviceTitle } from '@/lib/constants';
import { getPublicData } from '@/lib/public-data';

export const metadata: Metadata = { title: 'My Projects' };
export default async function Projects() {
  await getPublicData().catch(() => null); // fills service titles (incl. admin-created services)
  const me = (await getClient())!; const items = await listProjects(me.id);
  const reqs = await query<any>('SELECT id, reference, item_title, price_snapshot, status, created_at FROM plan_registrations WHERE account_id=$1 ORDER BY created_at DESC LIMIT 20', [me.id]);
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3 pb-6 pt-4"><div><h1 className="text-3xl font-bold">My Projects</h1><p className="text-[#191827]/65">Every project you have registered, with live progress.</p></div><Link href="/projects" className="p-btn p-btn-ink">Start a New Project</Link></div>
      {items.length === 0 ? <PEmpty title="No projects yet" text="Browse our project packages and register for one — it will show up here." href="/projects" cta="Browse projects" /> : (
        <ul className="grid gap-5 md:grid-cols-2">{items.map((p: any) => { const pr = progressOf(p); return (
          <li key={p.id}><Link href={`/account/projects/${p.id}`} className="p-light p-lift block p-5">
            <div className="flex items-start justify-between gap-2"><span className="rounded-full bg-[#E7A23E]/20 px-3 py-1 text-xs font-semibold text-[#8a5a0c]">{serviceTitle(p.category)}</span><Pill>{p.status}</Pill></div>
            <h2 className="mt-3 text-xl font-bold">{p.title}</h2><p className="text-xs text-[#191827]/50">{p.reference} · registered {fd(p.created_at)}</p>
            <p className="mt-3 text-sm text-[#191827]/70">Milestone: <b>{p.current_milestone ?? (p.ms_total ? 'All done' : 'none yet')}</b></p>
            <div className="mt-3"><div className="mb-1 flex justify-between text-xs text-[#191827]/55"><span>Progress</span><span>{pr == null ? 'No milestones yet' : `${pr}%`}</span></div><Bar percent={pr ?? 0} /></div></Link></li>); })}</ul>)}
      {reqs.length > 0 && (<><h2 className="mb-3 mt-10 text-2xl font-bold">My plan & offer requests</h2><ul className="space-y-2">{reqs.map((r) => <li key={r.id} className="p-light flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm"><span><b>{r.item_title}</b> <span className="text-[#191827]/50">{r.reference}{r.price_snapshot ? ` · ${r.price_snapshot}` : ''}</span></span><span className="flex items-center gap-3 text-[#191827]/55">{fd(r.created_at)} <Pill>{r.status === 'New' ? 'Pending' : r.status}</Pill></span></li>)}</ul></>)}
    </>
  );
}
