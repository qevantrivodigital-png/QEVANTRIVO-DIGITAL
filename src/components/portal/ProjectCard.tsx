'use client';
import { useServices } from '@/lib/use-services';
import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeftRight, Plus } from 'lucide-react';
import { Bar, Pill } from './kit';

import { fd, progressOf } from './format';
import {serviceTitle} from '@/lib/constants';

export type PProject = { id: number; reference: string; status: string; title: string; slug: string; category: string; short_description: string; thumb_image_id: string | null; cover_image_id: string | null; start_date: string | null; due_date: string | null; created_at: string; updated_at: string;
  ms_total: number; ms_done: number; current_milestone: string | null; team_name: string | null; team_title: string | null };

export function ProjectCard({ p, onSwitch, canSwitch }: { p: PProject; onSwitch?: () => void; canSwitch?: boolean }) {
  const { services: SERVICES } = useServices();
  const prog = progressOf(p); const img = p.thumb_image_id || p.cover_image_id;
  return (
    <article className="p-dark-solid p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <span className="rounded-full bg-[#E7A23E] px-4 py-1.5 text-sm font-semibold text-[#191827]">{serviceTitle(p.category)}</span>
        <div className="flex gap-3 text-center text-sm">
          <div><span className="block rounded-full bg-[#2f6fe0] px-4 py-1.5 font-semibold">Start Date</span><b className="mt-2 block text-base">{fd(p.start_date || p.created_at)}</b>{!p.start_date && <span className="text-[11px] text-[#A9A6B5]">registered</span>}</div>
          <div><span className="block rounded-full bg-[#1e2a5a] px-4 py-1.5 font-semibold">Due Date</span><b className="mt-2 block text-base">{fd(p.due_date)}</b>{!p.due_date && <span className="text-[11px] text-[#A9A6B5]">not set yet</span>}</div>
        </div>
      </div>
      <div className="mt-6 grid gap-6 md:grid-cols-[1fr_auto]">
        <div className="min-w-0">
          <p className="text-sm text-[#A9A6B5]">Reference <span className="font-mono text-white/80">{p.reference}</span></p>
          <h3 className="mt-1 text-2xl font-bold sm:text-3xl">{p.title}</h3>
          {p.short_description && <p className="mt-2 max-w-xl text-sm text-[#cfcce0]">{p.short_description}</p>}
          <dl className="mt-5 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
            <div><dt className="text-[#A9A6B5]">Project progress</dt><dd className="mt-0.5 font-semibold text-[#E7A23E]">{p.status}</dd></div>
            <div><dt className="text-[#A9A6B5]">Current milestone</dt><dd className="mt-0.5 font-semibold">{p.current_milestone ?? (p.ms_total ? 'All milestones done' : 'No milestones yet')}</dd></div>
            <div><dt className="text-[#A9A6B5]">Assigned team</dt><dd className="mt-0.5 font-semibold">{p.team_name ? `${p.team_name}${p.team_title ? ` · ${p.team_title}` : ''}` : 'Not assigned yet'}</dd></div>
            <div><dt className="text-[#A9A6B5]">Last updated</dt><dd className="mt-0.5 font-semibold">{fd(p.updated_at)}</dd></div>
          </dl>
          <div className="mt-5 max-w-md"><div className="mb-1.5 flex justify-between text-xs text-[#A9A6B5]"><span>Milestone completion</span><span>{prog == null ? 'No milestones yet' : `${prog}%`}</span></div><Bar percent={prog ?? 0} dark /></div>
          <div className="mt-5 flex flex-wrap items-center gap-3 text-sm">
            {canSwitch && <button onClick={onSwitch} className="inline-flex items-center gap-2 text-[#cfcce0] hover:text-white"><ArrowLeftRight size={16} />Switch project</button>}
            <span className="inline-flex items-center gap-2 text-[#cfcce0]"><span className={`h-2.5 w-2.5 rounded-full ${['Rejected', 'Cancelled'].includes(p.status) ? 'bg-[#E35B63]' : p.status === 'Completed' ? 'bg-[#A9A6B5]' : 'bg-[#36C779]'}`} />{['Rejected', 'Cancelled', 'Completed'].includes(p.status) ? p.status : 'Active'}</span>
          </div>
          <div className="mt-5 flex flex-wrap gap-2.5">
            <Link href={`/projects/${p.slug}`} className="p-btn p-btn-ghost">View Project</Link>
            <Link href={`/account/registrations/${p.id}`} className="p-btn p-btn-ghost">Project Details</Link>
            <Link href={`/account/projects/${p.id}`} className="p-btn">Open Project Workspace</Link>
          </div>
        </div>
        <div className="mx-auto w-44 shrink-0 overflow-hidden rounded-2xl bg-[#0d0b17] md:mx-0 md:w-52">
          {img ? <img src={`/api/media/${img}`} alt={`${p.title} preview`} loading="lazy" className="aspect-[3/4] w-full object-cover" /> : <div className="grid aspect-[3/4] place-items-center p-4 text-center text-xs text-[#A9A6B5]">No preview image</div>}
        </div>
      </div>
    </article>
  );
}

/** Project switcher for clients with several projects; the Add button starts a new registration. */
export function ProjectSwitcher({ projects }: { projects: PProject[] }) {
  const [i, setI] = useState(0);
  if (!projects.length) return null;
  const p = projects[i % projects.length];
  return (
    <div>
      <div className="mb-4 flex items-center justify-between"><h2 className="text-2xl font-bold">Project details</h2><Link href="/projects" aria-label="Start a new project" title="Start a new project" className="grid h-11 w-11 place-items-center rounded-full bg-[#191827] text-white transition-transform hover:scale-105"><Plus size={22} /></Link></div>
      {projects.length > 1 && <div className="mb-3 flex flex-wrap gap-2" role="tablist" aria-label="Switch project">{projects.map((x, k) => <button key={x.id} role="tab" aria-selected={k === i} onClick={() => setI(k)} className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${k === i ? 'bg-[#191827] text-white' : 'bg-[#191827]/8 text-[#191827] hover:bg-[#191827]/15'}`}>{x.title}</button>)}</div>}
      <ProjectCard p={p} canSwitch={projects.length > 1} onSwitch={() => setI((i + 1) % projects.length)} />
    </div>
  );
}
