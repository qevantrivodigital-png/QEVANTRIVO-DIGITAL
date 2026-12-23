export default function Loading() {
  return (
    <main className="min-h-screen bg-navy" aria-busy="true"><div className="container-x grid gap-10 pt-32 md:grid-cols-[320px_1fr]">
      <div className="aspect-[4/5] animate-pulse rounded-3xl bg-white/10" />
      <div className="space-y-4 pt-6"><div className="h-10 w-2/3 animate-pulse rounded bg-white/10" /><div className="h-5 w-1/3 animate-pulse rounded bg-white/10" /><div className="h-24 w-full animate-pulse rounded bg-white/10" /></div>
    </div></main>
  );
}
