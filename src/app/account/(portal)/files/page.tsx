import type { Metadata } from 'next';
import Link from 'next/link';
import { Download, FileText } from 'lucide-react';
import { getClient } from '@/lib/client-auth';
import { query } from '@/lib/db';
import { PEmpty } from '@/components/portal/kit';
import { fd, fsize } from '@/components/portal/format';

export const metadata: Metadata = { title: 'Files & Documents' };
export default async function FilesPage() {
  const me = (await getClient())!;
  const files = await query<any>(`SELECT f.id, f.name, f.kind, f.size, f.uploaded_by, f.created_at, f.registration_id, p.title FROM registration_files f JOIN showcase_registrations r ON r.id=f.registration_id JOIN showcase_projects p ON p.id=r.project_id WHERE r.account_id=$1 AND (NOT f.is_final OR r.status='Completed') ORDER BY f.created_at DESC LIMIT 200`, [me.id]);
  return (
    <>
      <div className="pb-6 pt-4"><h1 className="text-3xl font-bold">Files & Documents</h1><p className="text-[#191827]/65">Everything shared on your projects. Downloads are private to your account.</p></div>
      {files.length === 0 ? <PEmpty title="No files yet" text="Documents, design previews and deliverables will appear here. You can upload files from a project workspace." href="/account/projects" cta="Open My Projects" /> :
        <ul className="grid gap-3 md:grid-cols-2">{files.map((f) => <li key={f.id} className="p-light flex items-center gap-3 p-4"><FileText className="shrink-0 text-[#E7A23E]" /><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{f.name}</p><p className="text-xs text-[#191827]/55"><Link href={`/account/projects/${f.registration_id}`} className="hover:underline">{f.title}</Link> · {f.kind} · {fsize(f.size)} · {fd(f.created_at)}</p></div><a href={`/api/account/files/${f.id}`} aria-label={`Download ${f.name}`} className="grid h-9 w-9 place-items-center rounded-full bg-[#191827] text-white"><Download size={16} /></a></li>)}</ul>}
    </>
  );
}
