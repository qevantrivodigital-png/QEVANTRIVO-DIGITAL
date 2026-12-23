import { Suspense } from 'react';
import { Onboarding } from '@/components/team/Onboarding';
export const metadata = { title: 'Complete your profile' };
export default function Page() { return <Suspense><Onboarding /></Suspense>; }
