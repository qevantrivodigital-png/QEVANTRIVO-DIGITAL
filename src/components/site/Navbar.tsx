'use client';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Menu, X, ArrowRight } from 'lucide-react';
import { ServiceIcon } from './icons';
import { clsx } from 'clsx';

type Svc = { slug: string; title: string };
export type CmsNav = { id: number; label: string; href: string; new_tab: boolean; children: CmsNav[] };
const ext = (n: CmsNav) => (n.new_tab ? { target: '_blank', rel: 'noopener noreferrer' } : {});
type NavLink = { label: string; id: string; dropdown?: boolean; menu?: boolean; href?: string };
const EXPLORE_ALL = [{ label: 'Projects', href: '/projects', hint: 'Browse our showcase projects' }, { label: 'Offers', href: '/offers', hint: 'Current offers' }, { label: 'Pricing', href: '/pricing', hint: 'Plans and pricing' }];
const BASE_LINKS: NavLink[] = [
  { label: 'Home', id: 'home' }, { label: 'Services', id: 'services', dropdown: true }, { label: 'About', id: 'about' },
  { label: 'Our Work', id: 'work' }, { label: 'Explore', id: 'explore', menu: true }, { label: 'Contact', id: 'contact' },
];

export function Navbar({ services, hasTeam = false, cms = [], cmsMobile = [], hidden = [] }: { services: Svc[]; hasTeam?: boolean; cms?: CmsNav[]; cmsMobile?: CmsNav[]; hidden?: string[] }) {
  const EXPLORE = EXPLORE_ALL.filter((x) => !hidden.includes(x.href));
  const mobileCms = cmsMobile.length ? cmsMobile : cms;
  const BL = EXPLORE.length ? BASE_LINKS : BASE_LINKS.filter((l) => l.id !== 'explore');
  const LINKS: NavLink[] = hasTeam ? [...BL.slice(0, 3), { label: 'Team', id: 'team' }, ...BL.slice(3)] : BL;
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [dd, setDd] = useState(false);
  const [ex, setEx] = useState(false); const [pin, setPin] = useState(false); const [exM, setExM] = useState(false);
  const path = usePathname(); const home = path === '/'; const exRef = useRef<HTMLLIElement>(null);
  const [active, setActive] = useState('home');

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll(); window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!home) return;
    const ids = ['home', 'services', 'about', 'team', 'work', 'contact'];
    const els = ids.map((i) => document.getElementById(i)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setActive(e.target.id)), { rootMargin: '-45% 0px -50% 0px' });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [home]);

  useEffect(() => { document.body.style.overflow = open ? 'hidden' : ''; return () => { document.body.style.overflow = ''; }; }, [open]);
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && (setOpen(false), setDd(false), setEx(false), setPin(false)); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, []);

  useEffect(() => { setOpen(false); setEx(false); setPin(false); setDd(false); }, [path]);
  useEffect(() => { const c = (e: MouseEvent) => { if (exRef.current && !exRef.current.contains(e.target as Node)) { setEx(false); setPin(false); } }; document.addEventListener('mousedown', c); return () => document.removeEventListener('mousedown', c); }, []);
  const hrefFor = (l: NavLink) => l.href ?? (home ? `#${l.id}` : `/#${l.id}`);
  const go = (id: string) => { setOpen(false); setDd(false); setEx(false); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }); history.replaceState(null, '', `#${id}`); };

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-3 pt-3 sm:pt-5">
      <motion.nav
        initial={{ y: -80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.8, delay: home ? 1.1 : 0.1, ease: [0.22, 1, 0.36, 1] }}
        aria-label="Main"
        className={clsx('pointer-events-auto relative flex w-full items-center justify-between gap-4 rounded-full border bg-white pl-5 pr-2 transition-all duration-500',
          scrolled ? 'max-w-4xl border-line py-1.5 shadow-[0_10px_40px_-12px_rgba(0,10,53,0.35)]' : 'max-w-5xl border-line py-2.5 shadow-[0_6px_30px_-14px_rgba(0,10,53,0.25)]')}
      >
        <a href={home ? '#home' : '/'} onClick={home ? (e) => { e.preventDefault(); go('home'); } : undefined} aria-label="QEVANTRIVO home" className="flex shrink-0 items-center">
          <img src="/brand/logo-full.png" alt="QEVANTRIVO" width={480} height={269} className={clsx('w-auto transition-all duration-500', scrolled ? 'h-8' : 'h-10')} />
        </a>

        <ul className="hidden items-center gap-1 lg:flex">
          {LINKS.map((l) => l.menu ? (
            <li key={l.id} ref={exRef} className="relative" onMouseEnter={() => setEx(true)} onMouseLeave={() => !pin && setEx(false)}>
              <button type="button" aria-haspopup="menu" aria-expanded={ex} aria-controls="explore-menu" onClick={() => { if (pin) { setPin(false); setEx(false); } else { setPin(true); setEx(true); } }}
                className={clsx('relative flex items-center gap-1 rounded-full px-4 py-2 text-sm font-medium transition-colors duration-200', EXPLORE.some((x) => path.startsWith(x.href)) ? 'text-royal' : 'text-navy/75 hover:text-navy')}>
                {l.label}<ChevronDown size={14} className={clsx('transition-transform duration-300', ex && 'rotate-180')} />
              </button>
              <AnimatePresence>
                {ex && (
                  <motion.div id="explore-menu" role="menu" initial={{ opacity: 0, y: 8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 6, scale: 0.98 }} transition={{ duration: 0.2 }}
                    className="absolute left-1/2 top-full z-10 w-64 -translate-x-1/2 pt-3">
                    <div className="rounded-2xl border border-line bg-white p-2 shadow-[0_24px_60px_-20px_rgba(0,10,53,0.35)]">
                      {EXPLORE.map((x) => (
                        <a key={x.href} role="menuitem" href={x.href} onClick={() => { setEx(false); setPin(false); }} className={clsx('block rounded-xl px-3 py-2.5 transition-colors hover:bg-mist', path.startsWith(x.href) && 'bg-mist')}>
                          <span className="block text-sm font-semibold text-navy">{x.label}</span><span className="block text-xs text-navy/55">{x.hint}</span>
                        </a>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
          ) : (
            <li key={l.id} className="relative" onMouseEnter={() => l.dropdown && setDd(true)} onMouseLeave={() => l.dropdown && setDd(false)}>
              <a href={hrefFor(l)} onClick={l.href || !home ? undefined : (e) => { e.preventDefault(); go(l.id); }} aria-haspopup={l.dropdown ? 'true' : undefined} aria-expanded={l.dropdown ? dd : undefined}
                className={clsx('relative flex items-center gap-1 rounded-full px-4 py-2 text-sm font-medium transition-colors duration-200', active === l.id ? 'text-royal' : 'text-navy/75 hover:text-navy')}>
                {active === l.id && <motion.span layoutId="nav-pill" className="absolute inset-0 -z-10 rounded-full bg-mist" transition={{ type: 'spring', stiffness: 380, damping: 32 }} />}
                {l.label}
                {l.dropdown && <ChevronDown size={14} className={clsx('transition-transform duration-300', dd && 'rotate-180')} />}
              </a>
              {l.dropdown && (
                <AnimatePresence>
                  {dd && (
                    <motion.div initial={{ opacity: 0, y: 8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 6, scale: 0.98 }} transition={{ duration: 0.2 }}
                      className="absolute left-1/2 top-full z-10 w-72 -translate-x-1/2 pt-3">
                      <div className="rounded-2xl border border-line bg-white p-2 shadow-[0_24px_60px_-20px_rgba(0,10,53,0.35)]">
                        {services.map((s) => (
                          <a key={s.slug} href={`/services/${s.slug}`} onClick={() => setDd(false)} className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-navy transition-colors hover:bg-mist">
                            <span className="grid h-8 w-8 place-items-center rounded-lg bg-royal/10 text-royal transition-colors group-hover:bg-royal group-hover:text-white"><ServiceIcon slug={s.slug} size={16} /></span>
                            {s.title}
                          </a>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              )}
            </li>
          ))}
          {cms.map((n) => (
            <li key={`cms-${n.id}`} className="group relative">
              {n.children.length === 0 ? <a href={n.href} {...ext(n)} className={clsx('flex items-center rounded-full px-4 py-2 text-sm font-medium transition-colors', path === n.href ? 'text-royal' : 'text-navy/75 hover:text-navy')}>{n.label}</a> : (<>
                <button type="button" aria-haspopup="menu" className="flex items-center gap-1 rounded-full px-4 py-2 text-sm font-medium text-navy/75 transition-colors hover:text-navy group-focus-within:text-navy">{n.label}<ChevronDown size={14} /></button>
                <div role="menu" className="invisible absolute left-1/2 top-full z-10 w-64 -translate-x-1/2 pt-3 opacity-0 transition-opacity group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                  <div className="rounded-2xl border border-line bg-white p-2 shadow-[0_24px_60px_-20px_rgba(0,10,53,0.35)]">
                    {n.children.map((c) => (
                      <div key={c.id}>
                        <a role="menuitem" href={c.href || undefined} {...ext(c)} className="block rounded-xl px-3 py-2.5 text-sm font-semibold text-navy hover:bg-mist">{c.label}</a>
                        {c.children.map((g) => <a key={g.id} role="menuitem" href={g.href} {...ext(g)} className="block rounded-xl py-2 pl-7 pr-3 text-sm text-navy/70 hover:bg-mist hover:text-navy">{g.label}</a>)}
                      </div>
                    ))}
                  </div>
                </div>
              </>)}
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-1">
          <a href="/login" className="btn-primary hidden !py-2.5 sm:inline-flex">Get Started</a>
          <button onClick={() => setOpen((o) => !o)} aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="mobile-menu"
            className="grid h-11 w-11 place-items-center rounded-full text-navy transition-colors hover:bg-mist lg:hidden">
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        <AnimatePresence>
          {open && (
            <motion.div id="mobile-menu" initial={{ opacity: 0, y: -10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10, scale: 0.98 }} transition={{ duration: 0.25 }}
              className="absolute inset-x-0 top-full mt-2 rounded-3xl border border-line bg-white p-3 shadow-[0_30px_70px_-20px_rgba(0,10,53,0.4)] lg:hidden">
              <ul className="flex flex-col">
                {LINKS.map((l, i) => l.menu ? (
                  <motion.li key={l.id} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 * i }}>
                    <button type="button" aria-expanded={exM} aria-controls="explore-m" onClick={() => setExM((v) => !v)} className="flex w-full items-center justify-between rounded-2xl px-4 py-3.5 text-left text-base font-medium text-navy">{l.label}<ChevronDown size={16} className={clsx('opacity-50 transition-transform', exM && 'rotate-180')} /></button>
                    <AnimatePresence initial={false}>{exM && (
                      <motion.ul id="explore-m" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden pl-3">
                        {EXPLORE.map((x) => <li key={x.href}><a href={x.href} className={clsx('block rounded-2xl px-4 py-3 text-base text-navy/85', path.startsWith(x.href) && 'bg-mist text-royal')}>{x.label}</a></li>)}
                      </motion.ul>)}</AnimatePresence>
                  </motion.li>
                ) : (
                  <motion.li key={l.id} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 * i }}>
                    <a href={hrefFor(l)} onClick={l.href || !home ? undefined : (e) => { e.preventDefault(); go(l.id); }} className={clsx('flex items-center justify-between rounded-2xl px-4 py-3.5 text-base font-medium', active === l.id ? 'bg-mist text-royal' : 'text-navy')}>
                      {l.label}<ArrowRight size={16} className="opacity-40" />
                    </a>
                  </motion.li>
                ))}
                {mobileCms.map((n) => (
                  <li key={`cmsm-${n.id}`}>
                    {n.children.length === 0 ? <a href={n.href} {...ext(n)} className="flex items-center justify-between rounded-2xl px-4 py-3.5 text-base font-medium text-navy">{n.label}<ArrowRight size={16} className="opacity-40" /></a> : (<>
                      <p className="px-4 pb-1 pt-3.5 text-base font-medium text-navy">{n.label}</p>
                      <ul className="pl-3">{n.children.flatMap((c) => [c, ...c.children]).map((c) => <li key={c.id}><a href={c.href || undefined} {...ext(c)} className="block rounded-2xl px-4 py-3 text-base text-navy/85">{c.label}</a></li>)}</ul>
                    </>)}
                  </li>
                ))}
              </ul>
              <a href="/login" className="btn-primary mt-2 w-full">Get Started</a>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.nav>
    </header>
  );
}
