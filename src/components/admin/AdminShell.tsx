'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { History, FileText, Database, Bot, Sparkles, SlidersHorizontal, LineChart, Tag, Gift, HandCoins, CalendarClock, MessageSquare, ReceiptText, Activity, BarChart3, Bell, ChevronDown, ChevronRight, ClipboardList, CornerDownLeft, FolderKanban, Globe, HelpCircle, Image as ImageIcon, Inbox, Layers, LayoutDashboard, LogOut, Menu, Newspaper, PanelLeftClose, PanelLeftOpen, Phone, Rocket, Search, Settings, ShieldCheck, Star, Users, UsersRound, X, Search as SearchIcon, Briefcase } from 'lucide-react';
import { clsx } from 'clsx';
import { api } from '@/lib/client';
import { Toaster, fmtDateTime } from './ui';

type Item = { href: string; label: string; Icon: any; badge?: 'inquiries' | 'registrations' | 'reviews' | 'notifications' | 'hub' | 'team'; kw?: string };
const GROUPS: { id: string; label: string; icon: any; items: Item[] }[] = [
  { id: 'main', label: 'Main', icon: LayoutDashboard, items: [
    { href: '/admin', label: 'Overview', Icon: LayoutDashboard }, { href: '/admin/analytics', label: 'Analytics', Icon: BarChart3 } ] },
  { id: 'biz', label: 'Business Management', icon: Briefcase, items: [
    { href: '/admin/projects', label: 'Client Projects', Icon: FolderKanban }, { href: '/admin/showcase', label: 'Project Showcase', Icon: Rocket },
    { href: '/admin/registrations', label: 'Registrations', Icon: ClipboardList, badge: 'registrations' }, { href: '/admin/hub', label: 'Collaboration Hub', Icon: FolderKanban, badge: 'hub', kw: 'deliverables review revision approval milestones' }, { href: '/admin/clients', label: 'Clients', Icon: Users },
    { href: '/admin/reviews', label: 'Client Reviews', Icon: Star, badge: 'reviews' }, { href: '/admin/pricing', label: 'Pricing Plans', Icon: Tag }, { href: '/admin/offers', label: 'Offers', Icon: Gift }, { href: '/admin/plan-requests', label: 'Plan Requests', Icon: HandCoins }, { href: '/admin/billing', label: 'Invoices & Billing', Icon: ReceiptText }, { href: '/admin/meetings', label: 'Meetings', Icon: CalendarClock }, { href: '/admin/inquiries', label: 'Inquiries / Leads', Icon: Inbox, badge: 'inquiries' } ] },
  { id: 'team', label: 'Team Management', icon: UsersRound, items: [
    { href: '/admin/team-hub', label: 'Team Portal Members', Icon: UsersRound, badge: 'team', kw: 'employees invitations approvals suspended archived members' }, { href: '/admin/team-hub/deliverables', label: 'Deliverable Reviews', Icon: ClipboardList, kw: 'team submissions approve revision' }, { href: '/admin/team-hub/roles', label: 'Roles & Permissions', Icon: ShieldCheck } ] },
  { id: 'wf', label: 'AI Workforce', icon: Sparkles, items: [
    { href: '/admin/workforce', label: 'Command Center', Icon: LayoutDashboard, kw: 'workforce productivity insights' }, { href: '/admin/workforce/assign', label: 'AI Task Assignment', Icon: ClipboardList, kw: 'recommend assign employee' },
    { href: '/admin/workforce/projects', label: 'Project Intelligence', Icon: LineChart, kw: 'health risk delayed summaries' }, { href: '/admin/workforce/employees', label: 'Employee Analytics', Icon: UsersRound, kw: 'workload leave on-time' },
    { href: '/admin/workforce/communication', label: 'Communication Insights', Icon: MessageSquare, kw: 'messages action items' } ] },
  { id: 'ai', label: 'AI Project Assistant', icon: Bot, items: [
    { href: '/admin/ai', label: 'AI Overview', Icon: Sparkles }, { href: '/admin/ai/conversations', label: 'Conversations', Icon: MessageSquare, kw: 'chat handover escalation' }, { href: '/admin/ai/config', label: 'Service & Pricing Config', Icon: SlidersHorizontal, kw: 'budget questions' },
    { href: '/admin/ai/knowledge', label: 'Knowledge Center', Icon: Database, kw: 'chatbot knowledge sync sources' }, { href: '/admin/ai/settings', label: 'AI Settings', Icon: Settings }, { href: '/admin/ai/analytics', label: 'Lead & Conversion Analytics', Icon: LineChart } ] },
  { id: 'cms', label: 'Website Control', icon: Globe, items: [
    { href: '/admin/website', label: 'Control Center', Icon: LayoutDashboard, kw: 'website cms overview quick actions' }, { href: '/admin/website/pages', label: 'Pages & Builder', Icon: Newspaper, kw: 'page builder sections drafts publish revisions' },
    { href: '/admin/website/navigation', label: 'Navigation', Icon: Layers, kw: 'menu header footer dropdown links' },
    { href: '/admin/website/homepage', label: 'Homepage Sections', Icon: LayoutDashboard, kw: 'home reorder sections hero' }, { href: '/admin/website/appearance', label: 'Appearance', Icon: SlidersHorizontal, kw: 'theme colors fonts buttons design' }, { href: '/admin/website/traffic', label: 'Website Analytics', Icon: BarChart3, kw: 'visits page views traffic sources devices' }, { href: '/admin/website/history', label: 'Change History', Icon: History, kw: 'activity versions audit who changed' }, { href: '/admin/website/features', label: 'Features', Icon: Layers, kw: 'modules enable disable pricing offers projects' }, { href: '/admin/website/legal', label: 'Privacy & Terms', Icon: FileText, kw: 'legal policy terms privacy' }, { href: '/admin/website/seo', label: 'SEO Center', Icon: SearchIcon, kw: 'redirects robots sitemap broken links metadata audit' } ] },
  { id: 'web', label: 'Website Management', icon: Globe, items: [
    { href: '/admin/services', label: 'Services', Icon: Layers }, { href: '/admin/portfolio', label: 'Portfolio', Icon: ImageIcon }, { href: '/admin/team', label: 'Team Members', Icon: UsersRound },
    { href: '/admin/faq', label: 'FAQs', Icon: HelpCircle }, { href: '/admin/content', label: 'Website Content', Icon: Newspaper }, { href: '/admin/contact', label: 'Contact Settings', Icon: Phone },
    { href: '/admin/media', label: 'Media Library', Icon: ImageIcon }, { href: '/admin/seo', label: 'SEO Management', Icon: SearchIcon } ] },
  { id: 'comm', label: 'Communication', icon: Bell, items: [ { href: '/admin/notifications', label: 'Notifications', Icon: Bell, badge: 'notifications' }, { href: '/admin/support', label: 'Support Inbox', Icon: MessageSquare } ] },
  { id: 'sys', label: 'System', icon: Settings, items: [
    { href: '/admin/activity', label: 'Activity Logs', Icon: Activity }, { href: '/admin/security', label: 'Security Center', Icon: ShieldCheck }, { href: '/admin/admins', label: 'Admin Management', Icon: UsersRound }, { href: '/admin/settings', label: 'Settings', Icon: Settings } ] },
];
const ALL = GROUPS.flatMap((g) => g.items.map((i) => ({ ...i, group: g.label })));
const isOn = (path: string, href: string) => (href === '/admin' || href === '/admin/ai' || href === '/admin/website' ? path === href : href === '/admin/workforce' ? path === href : href === '/admin/team-hub' ? (path === href || /^\/admin\/team-hub\/\d+/.test(path)) : path === href || path.startsWith(href + '/'));
const BG = '#09090b', SIDE = '#111113', CARD = '#151518', ELEV = '#1c1c20', BORDER = '#27272a';

type Counts = { inquiries: number; registrations: number; reviews: number; notifications: number; hub: number; team: number };

export function AdminShell({ admin, children }: { admin: { name: string; email: string }; children: React.ReactNode }) {
  const path = usePathname(); const router = useRouter(); const reduce = useReducedMotion();
  const [drawer, setDrawer] = useState(false); const [collapsed, setCollapsed] = useState(false);
  const [closed, setClosed] = useState<Record<string, boolean>>({}); const [palette, setPalette] = useState(false);
  const [counts, setCounts] = useState<Counts>({ inquiries: 0, registrations: 0, reviews: 0, notifications: 0, hub: 0, team: 0 });

  useEffect(() => { try { setCollapsed(localStorage.getItem('qv_side') === '1'); } catch {} }, []);
  useEffect(() => setDrawer(false), [path]);
  const loadCounts = useCallback(async () => { try { setCounts(await api<Counts>('/api/admin/nav-counts')); } catch {} }, []);
  useEffect(() => { loadCounts(); const t = setInterval(loadCounts, 45000); return () => clearInterval(t); }, [loadCounts, path]);
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette((p) => !p); } };
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h);
  }, []);
  const toggleCollapse = () => setCollapsed((c) => { try { localStorage.setItem('qv_side', c ? '0' : '1'); } catch {} return !c; });
  async function logout() { await api('/api/admin/auth/logout', { method: 'POST' }).catch(() => {}); window.location.href = '/admin/login'; }

  const crumbs = useMemo(() => {
    if (path === '/admin') return [{ label: 'Overview' }];
    const hit = [...ALL].sort((a, b) => b.href.length - a.href.length).find((i) => i.href !== '/admin' && isOn(path, i.href));
    const out: { label: string; href?: string }[] = [{ label: 'Dashboard', href: '/admin' }];
    if (hit) { out.push({ label: hit.label, href: path === hit.href ? undefined : hit.href }); if (path !== hit.href) out.push({ label: 'Details' }); }
    return out;
  }, [path]);

  const side = (mini: boolean, mobile = false) => (
    <nav aria-label="Admin" className="flex h-full flex-col">
      <Link href="/" target="_blank" className={clsx('mb-5 flex items-center gap-3 px-2', mini && 'justify-center')}><img width={256} height={195} src="/brand/logo-mark.png" alt="" className="h-8 w-auto shrink-0" />{!mini && <span className="text-sm font-semibold tracking-[0.16em] text-[#fafafa]">QEVANTRIVO</span>}</Link>
      <div className="-mr-2 flex-1 space-y-4 overflow-y-auto pr-2">
        {GROUPS.map((g) => {
          const shut = !mini && closed[g.id];
          return (
            <div key={g.id}>
              {mini ? <div className="mx-auto mb-1 h-px w-6" style={{ background: BORDER }} /> : (
                <button onClick={() => setClosed((c) => ({ ...c, [g.id]: !c[g.id] }))} aria-expanded={!shut} className="mb-1 flex w-full items-center justify-between rounded-md px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#71717a] hover:text-[#a1a1aa]">
                  {g.label}<ChevronDown size={13} className={clsx('transition-transform', shut && '-rotate-90')} />
                </button>
              )}
              <AnimatePresence initial={false}>
                {!shut && (
                  <motion.ul initial={reduce ? false : { height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }} transition={{ duration: reduce ? 0 : 0.18 }} className="space-y-0.5 overflow-hidden">
                    {g.items.map(({ href, label, Icon, badge }) => {
                      const on = isOn(path, href); const n = badge ? counts[badge] : 0;
                      return (
                        <li key={href}>
                          <Link href={href} title={mini ? label : undefined} aria-current={on ? 'page' : undefined}
                            className={clsx('group relative flex items-center gap-3 rounded-lg px-2.5 py-2 text-[13.5px] font-medium transition-colors', mini && 'justify-center', on ? 'bg-[#7c3aed]/15 text-[#c4b5fd]' : 'text-[#a1a1aa] hover:bg-white/5 hover:text-[#fafafa]')}>
                            {on && <span className="absolute inset-y-1.5 left-0 w-0.5 rounded-full bg-[#8b5cf6]" />}
                            <Icon size={17} className="shrink-0" />
                            {!mini && <span className="flex-1 truncate">{label}</span>}
                            {n > 0 && (mini ? <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-[#8b5cf6]" /> : <span className="grid h-5 min-w-5 place-items-center rounded-full bg-[#7c3aed] px-1.5 text-[11px] font-semibold text-white">{n > 99 ? '99+' : n}</span>)}
                          </Link>
                        </li>
                      );
                    })}
                  </motion.ul>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
      <div className="mt-3 border-t pt-3" style={{ borderColor: BORDER }}>
        <div className={clsx('flex items-center gap-2.5 rounded-lg p-1.5', mini && 'justify-center')}>
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#7c3aed] text-sm font-semibold text-white">{admin.name.slice(0, 1).toUpperCase()}</span>
          {!mini && <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-medium text-[#fafafa]">{admin.name}</span><span className="block truncate text-[11px] text-[#71717a]">{admin.email}</span></span>}
          {!mini && <button onClick={logout} aria-label="Logout" title="Logout" className="grid h-8 w-8 place-items-center rounded-lg text-[#a1a1aa] hover:bg-white/5 hover:text-white"><LogOut size={16} /></button>}
        </div>
        {!mobile && <button onClick={toggleCollapse} aria-label={mini ? 'Expand sidebar' : 'Collapse sidebar'} className={clsx('mt-1 hidden w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-[#71717a] hover:bg-white/5 hover:text-[#a1a1aa] lg:flex', mini && 'justify-center')}>{mini ? <PanelLeftOpen size={16} /> : <><PanelLeftClose size={16} />Collapse</>}</button>}
      </div>
    </nav>
  );

  return (
    <div className="min-h-screen text-[#fafafa]" style={{ background: BG }}>
      <aside className={clsx('fixed inset-y-0 left-0 z-30 hidden border-r p-3 transition-[width] duration-200 lg:block', collapsed ? 'w-[68px]' : 'w-64')} style={{ background: SIDE, borderColor: BORDER }}>{side(collapsed)}</aside>
      <AnimatePresence>
        {drawer && (
          <div className="fixed inset-0 z-[110] lg:hidden">
            <motion.div className="absolute inset-0 bg-black/70" onClick={() => setDrawer(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
            <motion.aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] border-r p-3" style={{ background: SIDE, borderColor: BORDER }} initial={reduce ? false : { x: -288 }} animate={{ x: 0 }} exit={reduce ? { opacity: 0 } : { x: -288 }} transition={{ duration: reduce ? 0 : 0.2 }}>
              <button onClick={() => setDrawer(false)} aria-label="Close menu" className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-lg text-[#a1a1aa] hover:bg-white/5"><X size={18} /></button>
              {side(false, true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
      <div className={clsx('transition-[padding] duration-200', collapsed ? 'lg:pl-[68px]' : 'lg:pl-64')}>
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b px-4 backdrop-blur sm:px-6" style={{ background: `${BG}f2`, borderColor: BORDER }}>
          <button onClick={() => setDrawer(true)} aria-label="Open menu" className="grid h-9 w-9 place-items-center rounded-lg text-[#a1a1aa] hover:bg-white/5 lg:hidden"><Menu size={20} /></button>
          <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center gap-1.5 text-sm md:flex">
            {crumbs.map((c, i) => (
              <span key={i} className="flex items-center gap-1.5">
                {i > 0 && <ChevronRight size={14} className="text-[#52525b]" />}
                {c.href ? <Link href={c.href} className="text-[#a1a1aa] hover:text-white">{c.label}</Link> : <span className="font-medium text-[#fafafa]">{c.label}</span>}
              </span>
            ))}
          </nav>
          <button onClick={() => setPalette(true)} aria-label="Search (Ctrl+K)" className="ml-auto flex h-9 w-full max-w-xs items-center gap-2 rounded-lg border px-3 text-sm text-[#71717a] hover:text-[#a1a1aa] md:ml-6 md:mr-auto" style={{ background: CARD, borderColor: BORDER }}>
            <Search size={15} /><span className="flex-1 truncate text-left">Search…</span><kbd className="hidden rounded border px-1.5 py-0.5 text-[10px] sm:block" style={{ borderColor: BORDER }}>Ctrl K</kbd>
          </button>
          <div className="flex items-center gap-1"><Notifications /><Profile admin={admin} onLogout={logout} /></div>
        </header>
        <AnimatePresence mode="wait" initial={false}>
          <motion.main key={path} initial={reduce ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduce ? 0 : 0.18 }} className="mx-auto max-w-[1500px] p-4 sm:p-6 lg:p-8">{children}</motion.main>
        </AnimatePresence>
      </div>
      <CommandPalette open={palette} onClose={() => setPalette(false)} onGo={(h) => { setPalette(false); router.push(h); }} />
      <Toaster />
    </div>
  );
}

function useOutside(close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { const h = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && close(); document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h); }, [close]);
  return ref;
}

function CommandPalette({ open, onClose, onGo }: { open: boolean; onClose: () => void; onGo: (href: string) => void }) {
  const [q, setQ] = useState(''); const [res, setRes] = useState<any[]>([]); const [sel, setSel] = useState(0); const inp = useRef<HTMLInputElement>(null);
  useEffect(() => { if (open) { setQ(''); setRes([]); setSel(0); setTimeout(() => inp.current?.focus(), 30); } }, [open]);
  useEffect(() => {
    if (q.trim().length < 2) { setRes([]); return; }
    const t = setTimeout(async () => { try { setRes((await api<{ results: any[] }>(`/api/admin/search?q=${encodeURIComponent(q)}`)).results); } catch {} }, 220);
    return () => clearTimeout(t);
  }, [q]);
  const pages = useMemo(() => ALL.filter((i) => !q.trim() || (i.label + ' ' + i.group).toLowerCase().includes(q.trim().toLowerCase())).map((i) => ({ title: i.label, sub: i.group, type: 'Page', href: i.href })), [q]);
  const list = [...pages, ...res.map((r) => ({ title: r.title, sub: r.sub, type: r.type, href: r.href }))];
  useEffect(() => setSel(0), [q, res.length]);
  function key(e: React.KeyboardEvent) {
    if (e.key === 'Escape') onClose();
    else if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(list.length - 1, s + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); }
    else if (e.key === 'Enter' && list[sel]) onGo(list[sel].href);
  }
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[130] flex items-start justify-center p-4 pt-[12vh]" role="dialog" aria-modal="true" aria-label="Command palette">
          <motion.div className="absolute inset-0 bg-black/70" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
          <motion.div className="relative w-full max-w-xl overflow-hidden rounded-xl border shadow-2xl" style={{ background: CARD, borderColor: BORDER }} initial={{ opacity: 0, scale: 0.97, y: -8 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.15 }} onKeyDown={key}>
            <div className="flex items-center gap-3 border-b px-4" style={{ borderColor: BORDER }}><Search size={17} className="text-[#71717a]" /><input ref={inp} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Jump to a page, or search inquiries, clients, projects…" aria-label="Search" className="!border-0 !bg-transparent !shadow-none !ring-0 h-12 flex-1 text-sm outline-none placeholder:text-[#71717a]" /><kbd className="rounded border px-1.5 py-0.5 text-[10px] text-[#71717a]" style={{ borderColor: BORDER }}>Esc</kbd></div>
            <ul className="max-h-[50vh] overflow-y-auto p-2">
              {list.length === 0 ? <li className="px-3 py-8 text-center text-sm text-[#71717a]">No results</li> : list.map((r, i) => (
                <li key={i}><button onMouseEnter={() => setSel(i)} onClick={() => onGo(r.href)} className={clsx('flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left', i === sel ? 'bg-[#7c3aed]/15' : 'hover:bg-white/5')}>
                  <span className="min-w-0"><span className="block truncate text-sm font-medium">{r.title}</span>{r.sub && <span className="block truncate text-xs text-[#71717a]">{r.sub}</span>}</span>
                  <span className="flex shrink-0 items-center gap-2"><span className="rounded-full px-2 py-0.5 text-[11px] font-medium text-[#a1a1aa]" style={{ background: ELEV }}>{r.type}</span>{i === sel && <CornerDownLeft size={13} className="text-[#71717a]" />}</span></button></li>
              ))}
            </ul>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

function Notifications() {
  const [d, setD] = useState<{ items: any[]; unread: number }>({ items: [], unread: 0 }); const [open, setOpen] = useState(false);
  const ref = useOutside(() => setOpen(false)); const router = useRouter();
  const load = async () => { try { setD(await api('/api/admin/notifications')); } catch {} };
  useEffect(() => { load(); const t = setInterval(load, 30000); return () => clearInterval(t); }, []);
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen((o) => !o)} aria-label={`Notifications${d.unread ? `, ${d.unread} unread` : ''}`} aria-expanded={open} className="relative grid h-9 w-9 place-items-center rounded-lg text-[#a1a1aa] hover:bg-white/5 hover:text-white">
        <Bell size={18} />{d.unread > 0 && <span className="absolute right-0.5 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-[#7c3aed] px-1 text-[10px] font-bold text-white">{d.unread > 9 ? '9+' : d.unread}</span>}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} className="absolute right-0 top-full mt-2 w-80 max-w-[90vw] overflow-hidden rounded-xl border shadow-2xl" style={{ background: CARD, borderColor: BORDER }}>
            <div className="flex items-center justify-between border-b px-4 py-3" style={{ borderColor: BORDER }}><span className="text-sm font-semibold">Notifications</span>{d.unread > 0 && <button className="text-xs font-semibold text-[#a78bfa]" onClick={async () => { await api('/api/admin/notifications', { method: 'POST', json: { markAllRead: true } }); load(); }}>Mark all read</button>}</div>
            <div className="max-h-80 overflow-y-auto">
              {d.items.length === 0 ? <p className="px-4 py-8 text-center text-sm text-[#71717a]">No notifications yet</p> : d.items.map((n) => (
                <button key={n.id} onClick={async () => { setOpen(false); try { await api('/api/admin/notifications', { method: 'POST', json: { markRead: n.id, read: true } }); } catch {} n.link && router.push(n.link); load(); }} className={clsx('block w-full border-b px-4 py-3 text-left hover:bg-white/5', !n.read && 'bg-[#7c3aed]/[0.06]')} style={{ borderColor: BORDER }}>
                  <span className="flex items-start gap-2"><span className={clsx('mt-1.5 h-2 w-2 shrink-0 rounded-full', n.read ? 'bg-transparent' : 'bg-[#8b5cf6]')} /><span><span className="block text-sm font-medium">{n.title}</span><span className="block text-xs text-[#a1a1aa]">{n.body}</span><span className="mt-0.5 block text-[11px] text-[#71717a]">{fmtDateTime(n.created_at)}</span></span></span>
                </button>
              ))}
            </div>
            <Link href="/admin/notifications" onClick={() => setOpen(false)} className="block border-t px-4 py-2.5 text-center text-xs font-semibold text-[#a78bfa] hover:bg-white/5" style={{ borderColor: BORDER }}>View all notifications</Link>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Profile({ admin, onLogout }: { admin: { name: string; email: string }; onLogout: () => void }) {
  const [open, setOpen] = useState(false); const ref = useOutside(() => setOpen(false));
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Account menu" className="flex items-center gap-1.5 rounded-lg py-1 pl-1 pr-1.5 hover:bg-white/5">
        <span className="grid h-8 w-8 place-items-center rounded-full bg-[#7c3aed] text-sm font-semibold text-white">{admin.name.slice(0, 1).toUpperCase()}</span>
        <ChevronDown size={14} className="hidden text-[#71717a] sm:block" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} className="absolute right-0 top-full mt-2 w-64 overflow-hidden rounded-xl border shadow-2xl" style={{ background: CARD, borderColor: BORDER }}>
            <div className="border-b px-4 py-3" style={{ borderColor: BORDER }}><p className="truncate text-sm font-semibold">{admin.name}</p><p className="truncate text-xs text-[#71717a]">{admin.email}</p></div>
            <Link href="/admin/settings" onClick={() => setOpen(false)} className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-white/5"><Settings size={16} />Account settings</Link>
            <Link href="/admin/security" onClick={() => setOpen(false)} className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-white/5"><ShieldCheck size={16} />Security Center</Link>
            <Link href="/" target="_blank" className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-white/5"><Globe size={16} />View website</Link>
            <button onClick={onLogout} className="flex w-full items-center gap-2 border-t px-4 py-2.5 text-left text-sm text-red-400 hover:bg-red-500/10" style={{ borderColor: BORDER }}><LogOut size={16} />Logout</button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
