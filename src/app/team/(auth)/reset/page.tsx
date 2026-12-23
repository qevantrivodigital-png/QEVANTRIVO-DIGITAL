import { Suspense } from 'react';
import { ResetForm } from '@/components/team/AuthForms';
export const metadata = { title: 'Reset password' };
export default function Page() { return <Suspense><ResetForm /></Suspense>; }
