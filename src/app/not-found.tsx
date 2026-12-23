import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Compass, Home, Mail, Layers, FolderKanban } from 'lucide-react';

export const metadata: Metadata = { title: 'Page not found', robots: { index: false, follow: false } };

const links = [
  { href: '/', label: 'Home', note: 'Start from the beginning', Icon: Home },
  { href: '/#services', label: 'Our services', note: 'App, web, software and AI', Icon: Layers },
  { href: '/#work', label: 'Our work', note: 'Projects we have delivered', Icon: FolderKanban },
  { href: '/#contact', label: 'Contact us', note: 'Tell us about your project', Icon: Mail },
];

export default function NotFound() {
  return (
    <main className="qv404 relative isolate flex min-h-screen flex-col overflow-hidden bg-navy text-white">
      <style>{`
        .qv404-grid{background-image:none;position:absolute;inset:0;z-index:-1;opacity:.5;
          --l:rgba(255,255,255,.05);}
        .qv404-grid i{position:absolute;background:var(--l)}
        .qv404-grid i.v{top:0;bottom:0;width:1px}.qv404-grid i.h{left:0;right:0;height:1px}
        .qv404-orb{position:absolute;border-radius:9999px;z-index:-1;animation:qv404-float 9s ease-in-out infinite}
        .qv404-num{font-size:clamp(7rem,28vw,17rem);line-height:.9;font-weight:800;letter-spacing:-.04em}
        .qv404-o{display:inline-block;animation:qv404-spin 14s linear infinite;transform-origin:50% 54%}
        .qv404-in{animation:qv404-in .7s cubic-bezier(.2,.7,.2,1) both}
        @keyframes qv404-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-22px)}}
        @keyframes qv404-spin{to{transform:rotate(360deg)}}
        @keyframes qv404-in{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
        @media (prefers-reduced-motion:reduce){.qv404-orb,.qv404-o,.qv404-in{animation:none}}
      `}</style>

      {/* background: faint grid lines + soft solid orbs */}
      <div className="qv404-grid" aria-hidden>
        {[12.5, 25, 37.5, 50, 62.5, 75, 87.5].map((p) => <i key={'v' + p} className="v" style={{ left: p + '%' }} />)}
        {[20, 40, 60, 80].map((p) => <i key={'h' + p} className="h" style={{ top: p + '%' }} />)}
      </div>
      <div className="qv404-orb h-72 w-72 bg-royal/25 blur-3xl" style={{ left: '-5rem', top: '8%' }} aria-hidden />
      <div className="qv404-orb h-64 w-64 bg-cyan/15 blur-3xl" style={{ right: '-4rem', bottom: '6%', animationDelay: '-4s' }} aria-hidden />

      <header className="container-x flex h-20 items-center">
        <Link href="/" aria-label="QEVANTRIVO home"><span className="inline-flex items-center gap-3"><img src="/brand/logo-mark.png" alt="" width={44} height={44} className="h-11 w-11 object-contain" /><span className="text-lg font-semibold tracking-[.2em] text-white">QEVANTRIVO</span></span></Link>
      </header>

      <section className="container-x flex flex-1 flex-col items-center justify-center py-10 text-center">
        <p className="qv404-in inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs font-semibold uppercase tracking-[.18em] text-cyan" style={{ animationDelay: '.05s' }}>
          <Compass size={14} aria-hidden /> Error 404
        </p>

        <div className="qv404-in qv404-num mt-6 select-none" style={{ animationDelay: '.12s' }} aria-hidden>
          <span className="text-white">4</span>
          <span className="qv404-o text-electric">0</span>
          <span className="text-white">4</span>
        </div>

        <h1 className="qv404-in mt-6 text-3xl font-semibold sm:text-4xl" style={{ animationDelay: '.2s' }}>This page took a wrong turn.</h1>
        <p className="qv404-in mx-auto mt-3 max-w-xl text-pretty text-base leading-relaxed text-white/65 sm:text-lg" style={{ animationDelay: '.28s' }}>
          The page you are looking for may have moved, been renamed or never existed. Let&apos;s get you back to something useful.
        </p>

        <div className="qv404-in mt-8 flex flex-wrap justify-center gap-3" style={{ animationDelay: '.36s' }}>
          <Link href="/" className="btn-primary">Back to homepage <ArrowRight size={16} aria-hidden /></Link>
          <Link href="/#contact" className="btn-outline-dark">Talk to us</Link>
        </div>

        <ul className="qv404-in mt-14 grid w-full max-w-4xl gap-3 sm:grid-cols-2 lg:grid-cols-4" style={{ animationDelay: '.44s' }}>
          {links.map(({ href, label, note, Icon }) => (
            <li key={href}>
              <Link href={href} className="group flex h-full items-start gap-3 rounded-2xl border border-white/10 bg-surface p-4 text-left transition-all duration-300 hover:-translate-y-1 hover:border-electric/60 hover:shadow-[0_10px_30px_-10px_rgba(8,123,255,.55)]">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-royal/20 text-electric transition-colors group-hover:bg-royal group-hover:text-white"><Icon size={18} aria-hidden /></span>
                <span><span className="block text-sm font-semibold">{label}</span><span className="mt-0.5 block text-xs text-white/55">{note}</span></span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <footer className="container-x py-6 text-center text-xs text-white/40">&copy; {new Date().getFullYear()} QEVANTRIVO. All rights reserved.</footer>
    </main>
  );
}
