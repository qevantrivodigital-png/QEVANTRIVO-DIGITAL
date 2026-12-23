import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getClient } from '@/lib/client-auth';
import { getDashboard, PIPELINE, stageIndex } from '@/lib/portal';
import { CountUp, PEmpty, Ring, Segments } from '@/components/portal/kit';

import { ProjectSwitcher } from '@/components/portal/ProjectCard';
import { progressOf } from '@/components/portal/format';
import { SidePanel } from '@/components/portal/SidePanel';
import { ChartBars } from '@/components/portal/ChartBars';

export const dynamic = 'force-dynamic';

export default async function PortalHome() {
  const me = await getClient(); if (!me) redirect('/login?next=/account'); const d = await getDashboard(me.id);
  const first = (me.name || me.email).split(/[\s@]/)[0]; const f = d.focus;
  const stage = f ? stageIndex(f.status) : -1;
  const sub = d.totals.total === 0 ? 'You have no projects yet.' : `${d.totals.active} active ${d.totals.active === 1 ? 'project' : 'projects'} · ${d.totals.completed} completed`;
  const maxBar = Math.max(5, d.totals.total);
  const num = (n: number | string, label: string) => <div className="p-chip flex flex-col items-center justify-center px-2 py-4 text-center"><span className="text-3xl font-bold text-[#E7A23E]">{typeof n === 'number' ? <CountUp value={n} /> : n}</span><span className="mt-1 text-xs text-[#cfcce0]">{label}</span></div>;
  return (
    <>
      <div className="pb-6 pt-4">
        <h1 className="text-3xl font-bold sm:text-4xl">Welcome back, {first}!</h1>
        <p className="mt-1 text-[#191827]/70">Here's an overview of your projects and account.</p>
        <p className="mt-1 text-sm font-semibold text-[#8a5a0c]">{sub}</p>
      </div>

      <h2 className="mb-4 text-2xl font-bold">Analytics</h2>
      <div className="grid gap-5 lg:grid-cols-3">
        <section className="p-dark p-lift p-6" aria-label="Main project analytics">
          <h3 className="text-lg font-semibold">Main Project Analytics</h3>
          <p className="mt-2 text-sm text-[#cfcce0]">Total number of Projects: <b className="text-[#E7A23E]"><CountUp value={d.totals.total} /></b></p>
          <hr className="my-4 border-white/10" />
          <p className="text-sm text-[#cfcce0]">Current milestone</p>
          <p className="mt-0.5 font-semibold text-[#E7A23E]">{f ? (f.current_milestone ?? (f.ms_total ? 'All milestones done' : 'No milestones yet')) : '—'}</p>
          <hr className="my-4 border-white/10" />
          <div className="flex items-center justify-between"><div><p className="text-sm text-[#cfcce0]">Completion level</p><p className="text-xs text-[#A9A6B5]">{f ? (progressOf(f) == null ? 'Shown once milestones are added' : `${f.ms_done} of ${f.ms_total} milestones`) : 'No active project'}</p></div><Ring percent={f ? progressOf(f) : null} label="Completion" /></div>
          <hr className="my-4 border-white/10" />
          <p className="mb-2 text-sm text-[#cfcce0]">Ongoing projects <b className="text-white">{d.totals.active}</b></p>
          <Segments total={maxBar} filled={Math.min(d.totals.active, maxBar)} labels={Array.from({ length: maxBar }, (_, i) => `${i + 1}`)} />
        </section>

        <section className="p-dark p-lift p-6" aria-label="Mini project analytics">
          <h3 className="text-lg font-semibold">Mini Project Analytics</h3>
          <p className="mt-2 text-sm text-[#cfcce0]">Completed projects: <b className="text-[#E7A23E]"><CountUp value={d.totals.completed} /></b></p>
          <hr className="my-4 border-white/10" />
          <p className="text-sm text-[#cfcce0]">Current development stage</p>
          <p className="mt-0.5 font-semibold text-[#E7A23E]">{f ? f.status : '—'}</p>
          <hr className="my-4 border-white/10" />
          <div className="flex items-center justify-between"><div><p className="text-sm text-[#cfcce0]">Delivery progress</p><p className="text-xs text-[#A9A6B5]">Based on project status</p></div><Ring percent={f && stage >= 0 ? Math.round((stage / (PIPELINE.length - 1)) * 100) : null} label="Delivery" /></div>
          <hr className="my-4 border-white/10" />
          <p className="mb-2 text-sm text-[#cfcce0]">Current stage</p>
          <Segments total={PIPELINE.length} filled={stage + 1 > 0 ? stage + 1 : 0} labels={['Sent', 'Review', 'Talk', 'Approved', 'Build', 'Done']} />
        </section>

        <section className="p-dark p-lift p-6" aria-label="General tasks analytics">
          <h3 className="text-lg font-semibold">General Tasks Analytics</h3>
          <div className="mt-3 grid grid-cols-[1.5fr_1fr] gap-3">
            <div className="p-chip p-3"><ChartBars data={d.monthly} /><p className="mt-1 text-center text-[11px] text-[#cfcce0]">Tasks added per month</p></div>
            {num(d.tasks?.total ?? 0, 'Total no. of tasks')}
          </div>
          <div className="mt-3 grid grid-cols-3 gap-3">{num(d.tasks?.ongoing ?? 0, 'Ongoing Tasks')}{num(d.tasks?.accepted ?? 0, 'Accepted Tasks')}{num(d.tasks?.completed ?? 0, 'Completed Tasks')}</div>
        </section>
      </div>

      <div className="mt-10">
        {d.projects.length === 0 ? (<><h2 className="mb-4 text-2xl font-bold">Project details</h2><PEmpty title="No projects yet" text="Browse our ready-made project packages and register for the one you like. It will appear here with live progress." href="/projects" cta="Start a New Project" /></>) : (
          <div className="grid gap-6 xl:grid-cols-[1.45fr_1fr]">
            <ProjectSwitcher projects={JSON.parse(JSON.stringify(d.projects))} />
            <div className="xl:pt-[3.75rem]"><SidePanel collaborators={d.collaborators} comments={d.comments} files={d.files} projectHref={f ? `/account/projects/${f.id}` : undefined} /></div>
          </div>)}
      </div>
      <p className="mt-8 text-center text-sm text-[#191827]/60"><Link href="/account/support" className="underline">Need help? Visit the Support Center</Link></p>
    </>
  );
}
