import Link from 'next/link';
export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-mist">
      <header className="border-b border-line bg-white"><div className="container-x flex h-20 items-center justify-between"><Link href="/"><img src="/brand/logo-full.png" alt="QEVANTRIVO" width={480} height={269} className="h-11 w-auto" /></Link><Link href="/" className="btn-outline-light !py-2">Back to website</Link></div></header>
      <main className="container-x max-w-3xl py-16">
        <h1 className="text-4xl font-semibold">{title}</h1>
        <p className="mt-2 text-sm text-navy/50">Last updated: {updated}</p>
        <div className="mt-10 space-y-6 text-pretty leading-relaxed text-navy/75 [&_h2]:mt-10 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-navy [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6">{children}</div>
      </main>
    </div>
  );
}
