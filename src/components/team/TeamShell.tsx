'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Avatar, fmtTime, tapi } from './kit';

type Me = { name: string; email: string; role: string; designation: string | null; photo_id: string | null };
const NAV = [
  ['/team/dashboard', 'Home', 'M3 11l9-8 9 8v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z'], ['/team/workspace', 'AI Workspace', 'M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z'], ['/team/tasks', 'My Tasks', 'M9 11l3 3L22 4M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11'],
  ['/team/projects', 'Projects', 'M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z'], ['/team/messages', 'Messages', 'M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z'],
  ['/team/files', 'Files', 'M13 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V9zM13 2v7h7'], ['/team/attendance', 'Attendance', 'M12 8v4l3 3M21 12a9 9 0 11-18 0 9 9 0 0118 0z'],
  ['/team/performance', 'Performance', 'M3 3v18h18M7 14l4-4 4 4 5-6'], ['/team/notifications', 'Notifications', 'M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 01-3.4 0'],
  ['/team/profile', 'Profile', 'M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8z'], ['/team/settings', 'Settings', 'M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z'],
] as const;
const Icon = ({ d }: { d: string }) => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="shrink-0"><path d={d} /></svg>;

export function TeamShell({ me, children }: { me: Me; children: React.ReactNode }) {
  const path = usePathname(); const [collapsed, setCollapsed] = useState(false); const [drawer, setDrawer] = useState(false);
  const [unread, setUnread] = useState({ notifications: 0, messages: 0 });
  useEffect(() => { try { if (localStorage.getItem('tp-collapsed') === '1') setCollapsed(true); } catch {} }, []);
  const toggle = () => setCollapsed((c) => { try { localStorage.setItem('tp-collapsed', c ? '0' : '1'); } catch {} return !c; });
  useEffect(() => setDrawer(false), [path]);
  const refresh = useCallback(async () => { const r = await tapi<any>('/api/team/me'); if (r.status === 401 || r.status === 403) { window.location.href = '/team/login'; return; } if (r.ok) setUnread(r.data.unread); }, []);
  useEffect(() => { void refresh(); const t = setInterval(refresh, 30000); return () => clearInterval(t); }, [refresh, path]);
  const title = NAV.find(([h]) => path === h || path.startsWith(h + '/'))?.[1] ?? 'Team Portal';
  const badge = (h: string) => (h.endsWith('notifications') ? unread.notifications : h.endsWith('messages') ? unread.messages : 0);
  const side = (compact: boolean) => (
    <div className={`tp-side flex h-full flex-col p-3 ${compact ? 'w-[76px]' : 'w-64'}`}>
      <div className={`flex items-center gap-3 px-2 py-3 ${compact ? 'justify-center' : ''}`}><Avatar id={me.photo_id} name={me.name} size={compact ? 40 : 46} />
        {!compact && <div className="min-w-0"><p className="truncate font-semibold">{me.name}</p><p className="truncate text-xs" style={{ color: 'var(--tp-mute)' }}>{me.designation || me.role}</p></div>}</div>
      <nav className="tp-nav mt-3 grid gap-1" aria-label="Team portal">
        {NAV.map(([h, label, d]) => { const on = path === h || path.startsWith(h + '/'); const b = badge(h);
          return <Link key={h} href={h} className={on ? 'on' : ''} aria-current={on ? 'page' : undefined} title={label} style={compact ? { justifyContent: 'center' } : undefined}><Icon d={d} />{!compact && <span className="flex-1">{label}</span>}{b > 0 && <span className="rounded-full bg-pink-500 px-1.5 text-[11px] font-bold text-white">{b}</span>}</Link>; })}
      </nav>
      <button onClick={toggle} className="tp-btn tp-btn-ghost mt-auto max-lg:!hidden" aria-label={compact ? 'Expand sidebar' : 'Collapse sidebar'}>{compact ? '»' : '« Collapse'}</button>
    </div>
  );
  return (
    <div className="tp flex">
      <aside className="sticky top-0 hidden h-screen shrink-0 lg:block">{side(collapsed)}</aside>
      {drawer && <div className="tp-overlay !items-stretch !justify-start !p-0 lg:hidden" onClick={() => setDrawer(false)}><div className="h-full" onClick={(e) => e.stopPropagation()}>{side(false)}</div></div>}
      <div className="min-w-0 flex-1 overflow-x-clip">
        <Topbar me={me} title={title} onMenu={() => setDrawer(true)} onRead={refresh} unread={unread.notifications} />
        <main className="mx-auto max-w-[1400px] p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}

function Topbar({ me, title, onMenu, onRead, unread }: { me: Me; title: string; onMenu: () => void; onRead: () => void; unread: number }) {
  const [open, setOpen] = useState<'' | 'bell' | 'user'>(''); const [q, setQ] = useState(''); const [res, setRes] = useState<{ tasks: any[]; projects: any[] } | null>(null); const [notes, setNotes] = useState<any[]>([]); const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) { setOpen(''); setRes(null); } }; document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h); }, []);
  useEffect(() => { if (q.trim().length < 2) { setRes(null); return; } const t = setTimeout(async () => { const r = await tapi<any>(`/api/team/search?q=${encodeURIComponent(q)}`); if (r.ok) setRes(r.data); }, 250); return () => clearTimeout(t); }, [q]);
  async function bell() { const next = open === 'bell' ? '' : 'bell'; setOpen(next); if (next) { const r = await tapi<any>('/api/team/notifications'); if (r.ok) setNotes(r.data.rows); } }
  async function readAll() { await tapi('/api/team/notifications', { json: { all: true } }); setNotes([]); onRead(); }
  async function logout() { await tapi('/api/team/auth/logout', { method: 'POST', json: {} }); window.location.href = '/team/login'; }
  return (
    <header className="sticky top-0 z-40 flex items-center gap-2 border-b px-3 py-3 sm:gap-3 sm:px-6" style={{ borderColor: 'var(--tp-line)', background: 'rgba(11,16,48,.8)', backdropFilter: 'blur(14px)' }}>
      <button className="tp-btn tp-btn-ghost !min-h-[40px] !px-3 lg:!hidden" onClick={onMenu} aria-label="Open menu">☰</button>
      <h1 className="hidden text-lg font-bold sm:block">{title}</h1>
      <div ref={ref} className="relative ml-auto flex items-center gap-2 sm:gap-3">
        <div className="relative">
          <input type="search" placeholder="Search tasks, projects…" aria-label="Search" value={q} onChange={(e) => setQ(e.target.value)} className="!w-28 !rounded-full sm:!w-64" />
          {res && <div className="tp-pop !left-0 !right-auto p-2" role="listbox">
            {!res.tasks.length && !res.projects.length && <p className="p-3 text-sm" style={{ color: 'var(--tp-mute)' }}>No results.</p>}
            {res.tasks.map((t) => <Link key={'t' + t.id} href={`/team/tasks/${t.id}`} onClick={() => { setRes(null); setQ(''); }} className="block rounded-xl px-3 py-2 text-sm hover:bg-white/5">Task · {t.title}</Link>)}
            {res.projects.map((p) => <Link key={'p' + p.id} href={`/team/projects/${p.id}`} onClick={() => { setRes(null); setQ(''); }} className="block rounded-xl px-3 py-2 text-sm hover:bg-white/5">Project · {p.title}</Link>)}
          </div>}
        </div>
        <span className="hidden sm:block"><Link href="/team/attendance" className="tp-btn tp-btn-ghost !min-h-[40px]">Clock in/out</Link></span>
        <div className="relative">
          <button className="tp-btn tp-btn-ghost relative !min-h-[40px] !px-3" onClick={bell} aria-label="Notifications" aria-expanded={open === 'bell'}>🔔{unread > 0 && <span className="absolute -right-1 -top-1 rounded-full bg-pink-500 px-1.5 text-[10px] font-bold">{unread}</span>}</button>
          {open === 'bell' && <div className="tp-pop"><div className="flex items-center justify-between p-3"><b>Notifications</b>{notes.length > 0 && <button className="text-xs underline" onClick={readAll}>Mark all read</button>}</div>
            <div className="max-h-80 overflow-auto px-2 pb-2">{!notes.length ? <p className="p-4 text-center text-sm" style={{ color: 'var(--tp-mute)' }}>You are all caught up.</p> : notes.map((n) => (
              <Link key={n.id} href={n.link || '/team/notifications'} onClick={() => tapi('/api/team/notifications', { json: { id: n.id } })} className="block rounded-xl px-3 py-2 hover:bg-white/5"><p className="text-sm font-semibold">{n.title}</p>{n.body && <p className="truncate text-xs" style={{ color: 'var(--tp-mute)' }}>{n.body}</p>}<p className="text-[11px]" style={{ color: 'var(--tp-mute)' }}>{fmtTime(n.created_at)}</p></Link>))}</div>
            <Link href="/team/notifications" className="block border-t p-3 text-center text-sm" style={{ borderColor: 'var(--tp-line)' }}>View all</Link></div>}
        </div>
        <div className="relative">
          <button onClick={() => setOpen(open === 'user' ? '' : 'user')} aria-label="Account menu" aria-expanded={open === 'user'}><Avatar id={me.photo_id} name={me.name} size={38} /></button>
          {open === 'user' && <div className="tp-pop !w-56 p-2"><p className="truncate px-3 py-2 text-xs" style={{ color: 'var(--tp-mute)' }}>{me.email}</p>
            <Link href="/team/profile" className="block rounded-xl px-3 py-2 hover:bg-white/5">Profile</Link><Link href="/team/settings" className="block rounded-xl px-3 py-2 hover:bg-white/5">Settings</Link>
            <button onClick={logout} className="block w-full rounded-xl px-3 py-2 text-left hover:bg-white/5">Sign out</button></div>}
        </div>
      </div>
    </header>
  );
}
