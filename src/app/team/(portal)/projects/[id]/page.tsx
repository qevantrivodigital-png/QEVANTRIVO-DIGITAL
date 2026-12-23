import { ProjectDetail } from '@/components/team/Projects';
export const metadata = { title: 'Project' };
export default async function Page({ params }: { params: Promise<{ id: string }> }) { return <ProjectDetail id={(await params).id} />; }
