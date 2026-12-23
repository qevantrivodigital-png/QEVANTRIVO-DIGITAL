'use client';
import { useCallback, useEffect, useState } from 'react';

export async function tapi<T = any>(url: string, opts: { method?: string; json?: unknown; form?: FormData } = {}): Promise<{ ok: boolean; status: number; data: T & { error?: string; fields?: Record<string, string> } }> {
  try {
    const r = await fetch(url, { method: opts.method || (opts.json || opts.form ? 'POST' : 'GET'), headers: opts.json ? { 'Content-Type': 'application/json' } : undefined, body: opts.form ?? (opts.json ? JSON.stringify(opts.json) : undefined), cache: 'no-store' });
    const data = await r.json().catch(() => ({}));
    return { ok: r.ok, status: r.status, data };
  } catch { return { ok: false, status: 0, data: { error: 'Network error. Check your connection.' } as any }; }
}
export function useLoad<T = any>(url: string | null) {
  const [data, setData] = useState<T | null>(null); const [err, setErr] = useState<string | null>(null); const [loading, setLoading] = useState(true);
  const reload = useCallback(async () => {
    if (!url) return; const r = await tapi<T>(url);
    if (r.status === 401) { window.location.href = '/team/login'; return; }
    if (r.ok) { setData(r.data as T); setErr(null); } else setErr((r.data as any).error || 'Could not load.'); setLoading(false);
  }, [url]);
  useEffect(() => { setLoading(true); void reload(); }, [reload]);
  return { data, err, loading, reload };
}
const pillKey = (s: string) => s.split(' ')[0];
export const statusLabel = (s: string) => (s === 'Ongoing' ? 'In Progress' : s);
export const Pill = ({ s }: { s: string }) => <span className={`tp-pill pill-${pillKey(s)}`}>{statusLabel(s)}</span>;
export const Empty = ({ title, hint }: { title: string; hint?: string }) => (
  <div className="py-10 text-center"><div className="mx-auto mb-3 h-12 w-12 rounded-2xl tp-glass" aria-hidden /><p className="font-semibold">{title}</p>{hint && <p className="mt-1 text-sm" style={{ color: 'var(--tp-mute)' }}>{hint}</p>}</div>
);
export const Skel = ({ h = 90, n = 1 }: { h?: number; n?: number }) => <div className="grid gap-3">{Array.from({ length: n }).map((_, i) => <div key={i} className="tp-skel" style={{ height: h }} />)}</div>;
export const Err = ({ msg }: { msg: string }) => <div className="tp-card p-5" role="alert" style={{ color: '#FCA5A5' }}>{msg}</div>;
export const fmtDate = (d?: string | null) => (d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
export const fmtTime = (d?: string | null) => (d ? new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—');
export const fmtSize = (n: number) => (n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');
export function Toast({ msg, kind = 'ok', onDone }: { msg: string; kind?: 'ok' | 'err'; onDone: () => void }) {
  useEffect(() => { const t = setTimeout(onDone, 3500); return () => clearTimeout(t); }, [onDone]);
  return <div role="status" className="fixed bottom-5 left-1/2 z-[70] -translate-x-1/2 rounded-full px-5 py-2.5 text-sm font-semibold text-white shadow-2xl" style={{ background: kind === 'ok' ? '#047857' : '#BE123C' }}>{msg}</div>;
}
export function useToast() {
  const [t, setT] = useState<{ msg: string; kind: 'ok' | 'err' } | null>(null);
  return { node: t ? <Toast msg={t.msg} kind={t.kind} onDone={() => setT(null)} /> : null, ok: (msg: string) => setT({ msg, kind: 'ok' }), err: (msg: string) => setT({ msg, kind: 'err' }) };
}
export function Avatar({ id, name, size = 40 }: { id?: string | null; name: string; size?: number }) {
  const init = name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  return id ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={`/api/media/${id}`} alt="" width={size} height={size} className="rounded-full object-cover" style={{ width: size, height: size }} />
    : <span className="tp-avatar grid place-items-center rounded-full font-bold text-white" style={{ width: size, height: size, fontSize: size / 2.8 }}>{init}</span>;
}
export function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return <div><label className="tp-l block text-xs" style={{ color: 'var(--tp-mute)', marginBottom: 4 }}>{label}</label>{children}{error && <p className="tp-err">{error}</p>}</div>;
}
