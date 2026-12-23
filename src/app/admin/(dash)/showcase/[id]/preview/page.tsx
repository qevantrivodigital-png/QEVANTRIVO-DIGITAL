import { notFound } from 'next/navigation';
import { ProjectView } from '@/components/site/ProjectView';
import { getProjectBySlug } from '@/lib/showcase-data';

export const dynamic = 'force-dynamic';
// Inside the authenticated admin area (layout re-validates the admin session): shows drafts exactly as visitors would see them.
export default async function Preview({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id); if (!Number.isInteger(id)) notFound();
  const p = await getProjectBySlug('', { id, includeUnpublished: true }); if (!p) notFound();
  return <div className="theme-public -mx-4 -my-6 overflow-hidden rounded-2xl sm:-mx-6 lg:-mx-8"><ProjectView p={p} preview /></div>;
}
