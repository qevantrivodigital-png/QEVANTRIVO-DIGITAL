'use client';
import { track } from '@/lib/track';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Avatar } from './parts';

const Panel = dynamic(() => import('./AssistantPanel'), { ssr: false, loading: () => null });
import { isTeamPrivatePath } from '@/lib/team-reserved';
const HIDDEN = ['/admin', '/account', '/login'];

/** Tiny launcher only; the chat UI is a separate lazy chunk loaded on first open (keeps Core Web Vitals intact). */
export default function AssistantMount() {
  const path = usePathname(); const [enabled, setEnabled] = useState(false); const [open, setOpen] = useState(false); const [loaded, setLoaded] = useState(false); const [left, setLeft] = useState(false);
  useEffect(() => {
    const run = () => fetch('/api/assistant/config').then((r) => r.json()).then((c) => { setEnabled(!!c.enabled); setLeft(c.position === 'left'); }).catch(() => {});
    const w = window as any; const id = w.requestIdleCallback ? w.requestIdleCallback(run, { timeout: 3000 }) : setTimeout(run, 1500);
    return () => (w.cancelIdleCallback ? w.cancelIdleCallback(id) : clearTimeout(id));
  }, []);
  useEffect(() => { if (new URLSearchParams(location.search).get('assistant') === 'resume') { setOpen(true); setLoaded(true); history.replaceState(null, '', location.pathname); } }, []);
  if (!enabled || (HIDDEN.some((p) => path.startsWith(p)) || isTeamPrivatePath(path))) return null;
  return (
    <div className="print:hidden">
      {loaded && <Panel open={open} onClose={() => setOpen(false)} left={left} />}
      {!open && (
        <button type="button" aria-label="Open AI Project Assistant" onClick={() => { setLoaded(true); setOpen(true); track('assistant_open'); }}
          className={`fixed bottom-5 ${left ? 'left-5' : 'right-5'} z-[90] grid h-16 w-16 place-items-center rounded-full border border-[#3A3170] bg-[#0E0B24] shadow-[0_0_0_6px_rgba(139,108,255,0.18),0_12px_30px_rgba(14,11,36,0.5)] transition-transform hover:scale-105 focus-visible:outline-offset-4`}>
          <Avatar size={46} />
        </button>
      )}
    </div>
  );
}
