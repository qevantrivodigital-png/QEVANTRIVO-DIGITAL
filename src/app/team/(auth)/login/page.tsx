import { Suspense } from 'react';
import { LoginForm } from '@/components/team/AuthForms';
export const metadata = { title: 'Team sign in' };
export default function Page() { return <Suspense><LoginForm /></Suspense>; }
