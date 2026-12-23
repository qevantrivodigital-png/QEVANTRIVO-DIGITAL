'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Bell, CalendarClock, CreditCard, FileText, FolderKanban, HelpCircle, Home, LifeBuoy, LogOut, Menu, MessageSquare, Plus, ReceiptText, Settings, X } from 'lucide-react';
import { clsx } from 'clsx';
import { api } from '@/lib/client';
import { ago } from './format';

const NAV = [
  { href: '/account', label: 'Home', Icon: Home }, { href: '/account/projects', label: 'My Projects', Icon: FolderKanban }, { href: '/account/invoices', label: 'Invoices', Icon: ReceiptText },
  { href: '/account/subscription', label: 'Subscription', Icon: CreditCard }, { href: '/account/messages', label: 'Messages', Icon: MessageSquare, badge: 'msgs' as const }, { href: '/account/files', label: 'Files & Documents', Icon: FileText },
  { href: '/account/book-a-call', label: 'Book a Call', Icon: CalendarClock }, { href: '/account/support', label: 'Support Center', Icon: LifeBuoy }, { href: '/account/settings', label: 'Settings', Icon: Settings },
];
const on = (p: string, h: string) => (h === '/account' ? p === h : p === h || p.startsWith(h + '/'));

export function PortalShell({ user, counts, children }: { user: { name: string; email: string; picture: string | null }; counts: { msgs: number; notes: number }; children: React.ReactNode }) {
  const path = usePathname(); const reduce = useReducedMotion(); const [drawer, setDrawer] = useState(false);
  useEffect(() => setDrawer(false), [path]);
  async function logout() { await api('/api/account/auth/logout', { method: 'POST' }).catch(() => {}); window.location.href = '/login'; }
  const face = user.picture ? <img src={user.picture} alt="" referrerPolicy="no-referrer" className="h-11 w-11 rounded-full object-cover ring-2 ring-[#E7A23E]/60" /> : <span className="grid h-11 w-11 place-items-center rounded-full bg-[#E7A23E] font-bold text-[#191827]">{(user.name || user.email).slice(0, 1).toUpperCase()}</span>;
  const side = (
    <nav aria-label="Client portal" className="flex h-full flex-col text-white">
      <Link href="/" className="mb-5 flex items-center gap-3 px-3"><img width={256} height={195} src="/brand/logo-mark.png" alt="" className="h-9 w-auto" /><span className="text-sm font-semibold tracking-[0.18em]">QEVANTRIVO</span></Link>
      <Link href="/account/settings" className="mb-5 flex items-center gap-3 rounded-2xl bg-white/5 p-3 transition-colors hover:bg-white/10">{face}<span className="min-w-0"><span className="block truncate text-sm font-semibold">{user.name || user.email}</span><span className="block text-xs text-[#A9A6B5]">Client account · View profile</span></span></Link>
      <ul className="flex-1 space-y-1 overflow-y-auto">
        {NAV.map(({ href, label, Icon, badge }) => { const a = on(path, href); const n = badge ? counts[badge] : 0; return (
          <li key={href}><Link href={href} aria-current={a ? 'page' : undefined} className={clsx('group relative flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition-all', a ? 'bg-[#0d0b17] text-white shadow-[inset_0_0_0_1px_rgba(231,162,62,.45)]' : 'text-[#c9c6d6] hover:translate-x-0.5 hover:bg-white/5 hover:text-white')}>
            <Icon size={19} className={clsx('transition-colors', a ? 'text-[#E7A23E]' : 'group-hover:text-[#E7A23E]')} />{label}
            {n > 0 && <span className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-[#E7A23E] px-1.5 text-[11px] font-bold text-[#191827]">{n}</span>}</Link></li>); })}
      </ul>
      <button onClick={logout} className="mt-3 flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium text-[#c9c6d6] transition-colors hover:bg-white/5 hover:text-white"><LogOut size={19} />Logout</button>
    </nav>
  );
  return (
    <div className="portal">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 p-4 lg:block" style={{ background: '#151321' }}>{side}</aside>
      <AnimatePresence>{drawer && (
        <div className="fixed inset-0 z-[110] lg:hidden"><motion.div className="absolute inset-0 bg-black/60" onClick={() => setDrawer(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
          <motion.aside className="absolute inset-y-0 left-0 w-72 max-w-[86vw] p-4" style={{ background: '#151321' }} initial={reduce ? false : { x: -300 }} animate={{ x: 0 }} exit={reduce ? { opacity: 0 } : { x: -300 }} transition={{ duration: reduce ? 0 : 0.2 }}>
            <button onClick={() => setDrawer(false)} aria-label="Close menu" className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full text-white hover:bg-white/10"><X size={18} /></button>{side}</motion.aside></div>)}</AnimatePresence>
      <div className="lg:pl-72">
        <header className="sticky top-0 z-20 flex items-center gap-3 px-4 py-3 backdrop-blur sm:px-8" style={{ background: 'rgba(247,241,230,.92)' }}>
          <button onClick={() => setDrawer(true)} aria-label="Open menu" className="grid h-10 w-10 place-items-center rounded-full bg-[#191827] text-white lg:hidden"><Menu size={19} /></button>
          <div className="ml-auto flex items-center gap-2">
            <Link href="/account/support" aria-label="Help" className="grid h-10 w-10 place-items-center rounded-full text-[#191827] hover:bg-[#191827]/8"><HelpCircle size={21} /></Link>
            <NotifBell initial={counts.notes} />
            <Link href="/projects" aria-label="Start a new project" title="Start a new project" className="grid h-10 w-10 place-items-center rounded-full bg-[#191827] text-white transition-transform hover:scale-105"><Plus size={20} /></Link>
            <Link href="/account/settings" aria-label="Profile" className="shrink-0">{face}</Link>
          </div>
        </header>
        <AnimatePresence mode="wait" initial={false}><motion.main key={path} initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduce ? 0 : 0.2 }} className="mx-auto max-w-[1400px] px-4 pb-16 pt-2 sm:px-8">{children}</motion.main></AnimatePresence>
      </div>
    </div>
  );
}

function NotifBell({ initial }: { initial: number }) {
  const [open, setOpen] = useState(false); const [d, setD] = useState<{ items: any[]; unread: number }>({ items: [], unread: initial }); const ref = useRef<HTMLDivElement>(null);
  const load = async () => { try { setD(await api('/api/account/notifications')); } catch {} };
  useEffect(() => { const h = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false); document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h); }, []);
  useEffect(() => { const t = setInterval(load, 45000); return () => clearInterval(t); }, []);
  return (
    <div ref={ref} className="relative">
      <button onClick={() => { setOpen((o) => !o); if (!open) load(); }} aria-expanded={open} aria-label={`Notifications${d.unread ? `, ${d.unread} unread` : ''}`} className="relative grid h-10 w-10 place-items-center rounded-full text-[#191827] hover:bg-[#191827]/8"><Bell size={21} />{d.unread > 0 && <span className="absolute right-0 top-0 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[#E35B63] px-1 text-[10px] font-bold text-white">{d.unread > 9 ? '9+' : d.unread}</span>}</button>
      <AnimatePresence>{open && (
        <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} className="absolute right-0 top-full z-50 mt-2 w-80 max-w-[90vw] overflow-hidden rounded-2xl border border-[#191827]/10 bg-white shadow-2xl">
          <div className="flex items-center justify-between border-b border-[#191827]/10 px-4 py-3"><b className="text-sm">Notifications</b>{d.unread > 0 && <button className="text-xs font-semibold text-[#8a5a0c]" onClick={async () => { await api('/api/account/notifications', { method: 'POST', json: { markAllRead: true } }); load(); }}>Mark all as read</button>}</div>
          <div className="max-h-80 overflow-y-auto">{d.items.length === 0 ? <p className="px-4 py-8 text-center text-sm text-[#191827]/55">You're all caught up.</p> : d.items.map((n) => (
            <Link key={n.id} href={n.link || '/account/notifications'} onClick={() => { setOpen(false); if (!n.read) api('/api/account/notifications', { method: 'POST', json: { markRead: n.id } }).catch(() => {}); }} className={clsx('block border-b border-[#191827]/5 px-4 py-3 hover:bg-[#F7F1E6]', !n.read && 'bg-[#E7A23E]/10')}>
              <span className="block text-sm font-semibold">{n.title}</span>{n.body && <span className="block truncate text-xs text-[#191827]/60">{n.body}</span>}<span className="text-[11px] text-[#191827]/40">{ago(n.created_at)}</span></Link>))}</div>
          <Link href="/account/notifications" onClick={() => setOpen(false)} className="block border-t border-[#191827]/10 px-4 py-2.5 text-center text-xs font-semibold text-[#8a5a0c] hover:bg-[#F7F1E6]">View all notifications</Link>
        </motion.div>)}</AnimatePresence>
    </div>
  );
}
