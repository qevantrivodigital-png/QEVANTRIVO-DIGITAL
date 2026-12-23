import { TaskDetail } from '@/components/team/Tasks';
export const metadata = { title: 'Task' };
export default async function Page({ params }: { params: Promise<{ id: string }> }) { return <TaskDetail id={(await params).id} />; }
