import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { GoogleSignIn } from '@/components/site/GoogleSignIn';
import { getClient, safeNext } from '@/lib/client-auth';

export const metadata: Metadata = { title: 'Sign in', description: 'Sign in with Google to register for projects and track your requests with QEVANTRIVO.', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  if (await getClient()) redirect(next);
  return (
    <>
      <main className="grid min-h-screen place-items-center bg-navy px-5 py-10 text-white">
        <div className="w-full max-w-md rounded-3xl border border-white/10 bg-surface p-8 text-center sm:p-10">
          <h1 className="text-2xl font-semibold">Sign in to QEVANTRIVO</h1>
          <p className="mt-3 text-white/65">Use your Google account. You will be taken to the right dashboard for your role (client, team member or admin).</p>
          <div className="mt-8"><GoogleSignIn clientId={process.env.GOOGLE_CLIENT_ID || ''} next={next} /></div>
          <p className="mt-6 text-xs text-white/40">We only receive your name, verified email and profile picture from Google. We never see your password.</p>
        </div>
      </main>
    </>
  );
}
