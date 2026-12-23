import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getClient } from '@/lib/client-auth';
import { getProject } from '@/lib/portal';
import { hubForClient } from '@/lib/hub';
import { ProjectCard } from '@/components/portal/ProjectCard';

import { SidePanel } from '@/components/portal/SidePanel';
import { Workspace } from '@/components/portal/Workspace';
import { query } from '@/lib/db';

export const metadata: Metadata = { title: 'Project Workspace' };
export default async function Workspaces({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id); if (!Number.isInteger(id) || id < 1) notFound();
  const me = (await getClient())!; const p = await getProject(id, me.id); if (!p) notFound(); // ownership enforced in SQL
  const comments = await query<any>(`SELECT id::text, sender_name AS name, body, created_at FROM portal_messages WHERE account_id=$1 AND registration_id=$2 ORDER BY created_at DESC LIMIT 3`, [me.id, id]);
  const plain = JSON.parse(JSON.stringify(p)); const hub = JSON.parse(JSON.stringify(await hubForClient(id, p.status)));
  return (
    <>
      <div className="pb-4 pt-4"><Link href="/account/projects" className="text-sm text-[#191827]/60 hover:underline">← My Projects</Link><h1 className="mt-1 text-3xl font-bold">Project Workspace</h1></div>
      <ProjectCard p={plain} />
      <div className="mt-8 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Workspace p={plain} hub={hub} />
        <SidePanel collaborators={p.collaborators} comments={comments} files={p.files.slice(0, 3)} />
      </div>
    </>
  );
}
