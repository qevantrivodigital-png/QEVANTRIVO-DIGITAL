import { redirect, notFound } from 'next/navigation';
import { getAdmin } from '@/lib/auth';
import { one } from '@/lib/db';
import { PageView } from '@/components/site/cms/PageView';
import { sectionsSchema, cleanSections } from '@/lib/cms';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Preview', robots: { index: false, follow: false } };
/** Draft preview (the working copy, not the published copy). Admin-only; checked on the server. */
export default async function Preview({ params }: { params: Promise<{ id: string }> }) {
  if (!(await getAdmin())) redirect('/admin/login');
  const id = Number((await params).id); if (!Number.isInteger(id)) notFound();
  const row = await one<any>('SELECT title,slug,description,template,style,sections FROM cms_pages WHERE id=$1', [id]); if (!row) notFound();
  return <div className="theme-public"><PageView page={row} sections={cleanSections(sectionsSchema.parse(row.sections))} preview /></div>;
}
