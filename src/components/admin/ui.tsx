'use client';
import { useCallback, useEffect, useState } from 'react';
import { Loader2, X, AlertTriangle } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { clsx } from 'clsx';
import { api } from '@/lib/client';

export const inputCls = 'w-full min-w-0 rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm text-navy placeholder:text-navy/35 transition-colors hover:border-navy/30 focus:border-royal focus:outline-none focus:ring-2 focus:ring-royal/25';
export const btn = 'inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60';
export const btnPrimary = `${btn} bg-royal text-white hover:bg-electric`;
export const btnGhost = `${btn} border border-line bg-white text-navy hover:border-royal hover:text-royal`;
export const btnDanger = `${btn} border border-red-200 bg-white text-red-600 hover:bg-red-50`;

/* ---- toasts ---- */
export function toast(message: string, kind: 'ok' | 'err' = 'ok') { window.dispatchEvent(new CustomEvent('qv:toast', { detail: { message, kind } })); }
export function Toaster() {
  const [items, setItems] = useState<{ id: number; message: string; kind: string }[]>([]);
  useEffect(() => {
    const h = (e: Event) => { const d = (e as CustomEvent).detail; const id = Date.now() + Math.random(); setItems((o) => [...o, { id, ...d }]); setTimeout(() => setItems((o) => o.filter((x) => x.id !== id)), 4200); };
    window.addEventListener('qv:toast', h); return () => window.removeEventListener('qv:toast', h);
  }, []);
  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[200] flex max-w-sm flex-col gap-2" aria-live="polite">
      <AnimatePresence>
        {items.map((t) => (
          <motion.div key={t.id} layout initial={{ opacity: 0, y: 16, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, x: 24 }} transition={{ duration: 0.2 }} role="status"
            className={clsx('pointer-events-auto flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium shadow-2xl', t.kind === 'err' ? 'border-red-500/40 bg-[#2a1215] text-red-200' : 'border-line bg-[#1c1c20] text-white')}>
            <span className={clsx('h-2 w-2 shrink-0 rounded-full', t.kind === 'err' ? 'bg-red-400' : 'bg-emerald-400')} />{t.message}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

/* ---- data hook ---- */
export function useData<T = any>(url: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(!!url);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    if (!url) return;
    setLoading(true); setError('');
    try { setData(await api<T>(url)); } catch (e: any) { setError(e.message); } finally { setLoading(false); }
  }, [url]);
  useEffect(() => { load(); }, [load]);
  return { data, loading, error, reload: load, setData };
}

export async function run<T>(fn: () => Promise<T>, okMsg?: string): Promise<T | null> {
  try { const r = await fn(); if (okMsg) toast(okMsg); return r; } catch (e: any) { toast(e.message || 'Something went wrong', 'err'); return null; }
}

/* ---- layout bits ---- */
export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="text-2xl font-semibold sm:text-3xl">{title}</h1>{subtitle && <p className="mt-1 text-sm text-navy/55">{subtitle}</p>}</div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
export const Card = ({ children, className }: { children: React.ReactNode; className?: string }) => <div className={clsx('min-w-0 rounded-xl border border-line bg-white shadow-[0_1px_0_rgba(255,255,255,0.03)_inset,0_8px_24px_-12px_rgba(0,0,0,0.6)]', className)}>{children}</div>;
export const Skeleton = ({ className }: { className?: string }) => <div className={clsx('qv-skel', className)} aria-hidden />;
export function Loading() {
  return (
    <div role="status" aria-label="Loading" className="space-y-4">
      <Skeleton className="h-8 w-48" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Skeleton className="h-28" /><Skeleton className="h-28" /><Skeleton className="h-28" /><Skeleton className="h-28" /></div>
      <Skeleton className="h-64" />
    </div>
  );
}
export function ErrorBox({ message, retry }: { message: string; retry?: () => void }) {
  return <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">{message}{retry && <button onClick={retry} className="ml-3 font-semibold underline">Retry</button>}</div>;
}
export function Empty({ title, text, action }: { title: string; text?: string; action?: React.ReactNode }) {
  return <div className="rounded-xl border border-dashed border-line bg-white px-6 py-14 text-center"><p className="font-semibold">{title}</p>{text && <p className="mx-auto mt-1 max-w-sm text-sm text-navy/55">{text}</p>}{action && <div className="mt-5">{action}</div>}</div>;
}

const TONES: Record<string, string> = {
  New: 'bg-royal/10 text-royal', Contacted: 'bg-cyan/15 text-cyan', Discussion: 'bg-amber-50 text-amber-700', Proposal: 'bg-violet-50 text-violet-700',
  'In Progress': 'bg-blue-50 text-blue-700', Completed: 'bg-emerald-50 text-emerald-700', Cancelled: 'bg-slate-100 text-slate-500',
  'On Track': 'bg-emerald-50 text-emerald-700', 'Needs Attention': 'bg-amber-50 text-amber-700', 'At Risk': 'bg-orange-50 text-orange-700', Delayed: 'bg-red-50 text-red-700', Draft: 'bg-slate-100 text-slate-600', Published: 'bg-emerald-50 text-emerald-700',
  Planning: 'bg-slate-100 text-slate-600', Review: 'bg-violet-50 text-violet-700', 'On Hold': 'bg-amber-50 text-amber-700',
};
export const Badge = ({ children }: { children: string }) => <span className={clsx('inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold', TONES[children] ?? 'bg-mist text-navy')}>{children}</span>;

export function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return <label className="block"><span className="mb-1.5 block text-sm font-medium text-navy/80">{label}</span>{children}{hint && <span className="mt-1 block text-xs text-navy/45">{hint}</span>}</label>;
}

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k); document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [onClose]);
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.15 }} className="fixed inset-0 z-[120] flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <motion.div initial={{ opacity: 0, y: 24, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }} role="dialog" aria-modal="true" aria-label={title}
        className={clsx('max-h-[92vh] w-full overflow-y-auto rounded-t-2xl border border-line bg-white shadow-2xl sm:rounded-2xl', wide ? 'sm:max-w-3xl' : 'sm:max-w-xl')}>
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-white px-5 py-4 sm:px-6">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-lg text-navy/70 hover:bg-mist hover:text-navy"><X size={18} /></button>
        </div>
        <div className="p-5 sm:p-6">{children}</div>
      </motion.div>
    </motion.div>
  );
}

/** Confirmation dialog for destructive actions. */
export function ConfirmDialog({ title, text, confirmLabel = 'Delete', onConfirm, onCancel }: { title: string; text: string; confirmLabel?: string; onConfirm: () => void; onCancel: () => void }) {
  return (
    <Modal title={title} onClose={onCancel}>
      <div className="flex gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-red-50 text-red-600"><AlertTriangle size={20} /></span><p className="text-sm text-navy/75">{text}</p></div>
      <div className="mt-6 flex justify-end gap-2"><button onClick={onCancel} className={btnGhost}>Cancel</button><button onClick={onConfirm} className={`${btn} bg-red-600 text-white hover:bg-red-500`}>{confirmLabel}</button></div>
    </Modal>
  );
}

export const fmtDate = (d: string | Date | null) => (d ? new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
export const fmtDateTime = (d: string | Date) => new Date(d).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
export const Spin = () => <Loader2 size={16} className="animate-spin" />;
