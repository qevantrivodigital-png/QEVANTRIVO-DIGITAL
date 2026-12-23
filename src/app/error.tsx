'use client';
import Link from 'next/link';
import { RefreshCw, Home } from 'lucide-react';

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center bg-navy px-5 text-center text-white">
      <span className="mb-10 inline-flex items-center gap-3"><img src="/brand/logo-mark.png" alt="" width={44} height={44} className="h-11 w-11 object-contain" /><span className="text-lg font-semibold tracking-[.2em] text-white">QEVANTRIVO</span></span>
      <p className="rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs font-semibold uppercase tracking-[.18em] text-cyan">Something went wrong</p>
      <h1 className="mt-6 text-4xl font-semibold sm:text-5xl">We hit a snag.</h1>
      <p className="mt-3 max-w-md text-white/65">An unexpected error occurred while loading this page. Please try again, or head back to the homepage.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button onClick={reset} className="btn-primary"><RefreshCw size={16} aria-hidden /> Try again</button>
        <Link href="/" className="btn-outline-dark"><Home size={16} aria-hidden /> Homepage</Link>
      </div>
    </main>
  );
}
