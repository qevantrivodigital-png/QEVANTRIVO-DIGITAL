'use client';
import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/client';

declare global { interface Window { google?: any } }
export type GoogleIntent = 'auto' | 'admin' | 'team';

/** One Google button for every login page. The server decides the role; `intent` only says which login page the user came from. */
export function GoogleSignIn({ clientId: given, next, intent = 'auto', theme = 'filled_blue' }: { clientId?: string; next?: string; intent?: GoogleIntent; theme?: 'filled_blue' | 'outline' | 'filled_black' }) {
  const box = useRef<HTMLDivElement>(null); const [err, setErr] = useState(''); const [clientId, setClientId] = useState(given ?? ''); const [ready, setReady] = useState(given !== undefined);
  useEffect(() => { if (given !== undefined) return; api('/api/auth/config').then((d) => setClientId(d.clientId || '')).catch(() => {}).finally(() => setReady(true)); }, [given]);
  useEffect(() => {
    if (!clientId) return;
    const init = () => {
      if (!window.google || !box.current) return;
      window.google.accounts.id.initialize({
        client_id: clientId, ux_mode: 'popup',
        callback: async (r: { credential: string }) => {
          setErr('');
          try { const d = await api('/api/auth/google', { method: 'POST', json: { credential: r.credential, intent, next } }); window.location.href = d.next; }
          catch (e: any) { setErr(e.message); }
        },
      });
      box.current.innerHTML = '';
      window.google.accounts.id.renderButton(box.current, { theme, size: 'large', shape: 'pill', text: 'continue_with', width: 280 });
    };
    if (window.google) { init(); return; }
    const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.defer = true; s.onload = init; s.onerror = () => setErr('Could not load Google sign-in. Check your connection and try again.');
    document.head.appendChild(s);
  }, [clientId, next, intent, theme]);
  if (!ready) return <div className="min-h-[44px]" aria-hidden />;
  if (!clientId) return <p role="status" className="rounded-xl border border-amber-300/40 bg-amber-400/10 p-3 text-sm text-amber-600">Google sign-in is not configured on this website yet.</p>;
  return <div><div ref={box} data-testid="google-button" className="flex min-h-[44px] justify-center" />{err && <p role="alert" className="mt-4 text-center text-sm text-red-500">{err}</p>}</div>;
}
