import Link from 'next/link';
import { Download, FileText } from 'lucide-react';
import { Avatar } from './kit';
import { ago, fd, fsize } from './format';

/** The dashed right-hand panel from the reference: Collaborators, Latest Comments, Files. Pure presentation. */
export function SidePanel({ collaborators, comments, files, projectHref }: { collaborators: any[]; comments: any[]; files: any[]; projectHref?: string }) {
  const pill = (t: string, c: string) => <span className={`inline-block rounded-full px-4 py-1.5 text-sm font-semibold ${c}`}>{t}</span>;
  return (
    <aside className="rounded-3xl border-2 border-dashed border-[#191827]/25 bg-[#efe1c9] p-5 sm:p-6">
      <div className="space-y-6">
        <section><div className="mb-3">{pill('Collaborators', 'bg-[#4a2f10] text-[#ffe7bf]')}</div>
          <div className="rounded-2xl border border-[#191827]/15 bg-[#f6e9d1] p-3">
            {collaborators.length === 0 ? <p className="px-2 py-4 text-sm text-[#191827]/60">No one is assigned to your projects yet.</p> : <ul className="space-y-2">{collaborators.map((c) => <li key={c.id} className="flex items-center gap-3 rounded-xl bg-[#191827] p-2.5 text-white"><Avatar id={c.id} name={c.full_name} has={c.has_photo} /><span className="min-w-0"><span className="block truncate text-sm font-semibold">{c.full_name}</span><span className="block truncate text-xs text-[#A9A6B5]">{c.job_title}</span></span></li>)}</ul>}
          </div>
          <p className="mt-2 text-center text-sm text-[#191827]/70">{projectHref ? <Link href={projectHref} className="hover:underline">View all Collaborators</Link> : 'Collaborators on your projects'}</p></section>
        <section><div className="mb-3">{pill('Latest Comments', 'bg-[#1e2a5a] text-white')}</div>
          <div className="rounded-2xl border border-[#191827]/15 bg-[#f6e9d1] p-3">
            {comments.length === 0 ? <p className="px-2 py-4 text-sm text-[#191827]/60">No comments yet.</p> : <ul className="space-y-3">{comments.map((c) => <li key={c.id} className="flex gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#191827] text-xs font-bold text-[#E7A23E]">{(c.name || '?').slice(0, 1)}</span><span className="min-w-0"><span className="line-clamp-2 text-sm text-[#191827]">{c.body}</span><span className="text-xs text-[#191827]/55">{c.name} · {ago(c.created_at)}</span></span></li>)}</ul>}
          </div>
          <p className="mt-2 text-center text-sm text-[#191827]/70"><Link href="/account/messages" className="hover:underline">View all Comments</Link></p></section>
        <section><div className="mb-3">{pill('Files', 'bg-[#1e2a5a] text-white')}</div>
          <div className="rounded-2xl border border-[#191827]/15 bg-[#f6e9d1] p-3">
            {files.length === 0 ? <p className="px-2 py-4 text-sm text-[#191827]/60">No files shared yet.</p> : <ul className="space-y-2">{files.map((f) => <li key={f.id} className="flex items-center gap-3 rounded-xl bg-[#191827] p-2.5 text-white"><FileText size={20} className="shrink-0 text-[#E7A23E]" /><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{f.name}</span><span className="text-xs text-[#A9A6B5]">{f.kind} · {fsize(f.size)} · {fd(f.created_at)}</span></span><a href={`/api/account/files/${f.id}`} aria-label={`Download ${f.name}`} className="grid h-8 w-8 place-items-center rounded-full bg-[#E7A23E] text-[#191827]"><Download size={15} /></a></li>)}</ul>}
          </div>
          <p className="mt-2 text-center text-sm text-[#191827]/70"><Link href="/account/files" className="hover:underline">View all Files</Link></p></section>
      </div>
    </aside>
  );
}
