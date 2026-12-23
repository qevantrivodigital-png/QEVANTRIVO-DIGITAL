export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <main className="relative grid min-h-screen place-items-center bg-[#09090b] px-4 py-10">
      <div className="relative w-full max-w-md">
        <div className="mb-8 flex items-center justify-center gap-3"><img width={256} height={195} src="/brand/logo-mark.png" alt="" className="h-11 w-auto" /><span className="text-lg font-semibold tracking-[0.18em] text-white">QEVANTRIVO</span></div>
        <div className="rounded-2xl border border-line bg-[#151518] p-7 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.8)] sm:p-9">
          <h1 className="text-2xl font-semibold text-white">{title}</h1>
          <p className="mt-1.5 text-sm text-[#a1a1aa]">{subtitle}</p>
          <div className="mt-7">{children}</div>
        </div>
        <p className="mt-6 text-center text-xs text-[#71717a]">Private area · authorised administrators only</p>
      </div>
    </main>
  );
}
