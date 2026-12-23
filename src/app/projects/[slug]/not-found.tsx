import Link from 'next/link';
export default function NotFound() {
  return <main className="grid min-h-screen place-items-center bg-navy px-6 text-center text-white"><div><p className="text-sm font-semibold uppercase tracking-widest text-cyan">Project not found</p><h1 className="mt-3 text-4xl font-semibold">This project isn’t available</h1><p className="mx-auto mt-4 max-w-md text-white/60">It may have been unpublished or the link may be incorrect.</p><Link href="/projects" className="mt-8 inline-flex rounded-full bg-royal px-6 py-3 font-semibold hover:bg-electric">Browse projects</Link></div></main>;
}
