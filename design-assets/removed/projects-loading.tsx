export default function Loading() {
  return <main className="min-h-screen bg-mist" aria-busy="true"><div className="bg-navy pb-20 pt-40"><div className="container-x"><div className="h-12 w-2/3 animate-pulse rounded bg-white/10" /></div></div>
    <div className="container-x grid gap-6 py-12 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="h-[460px] animate-pulse rounded-3xl bg-white" />)}</div></main>;
}
