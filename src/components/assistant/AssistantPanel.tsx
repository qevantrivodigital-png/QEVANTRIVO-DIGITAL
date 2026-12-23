'use client';
import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { Check, Clock, Headset, Minus, Send, Tag, X, Zap, CheckCircle2, Pencil } from 'lucide-react';
import { Avatar, ICONS, ICON_COLOR, Typing } from './parts';

type Cfg = { name: string; welcome: string; note: string; prompts?: string[]; online?: boolean; offlineMessage?: string; services: { key: string; title: string; icon: string; description: string }[] };
const EDIT_STEP: Record<string, string> = { Service: 'service', 'Business type': 'business', 'Required features': 'features', 'Estimated budget': 'budget', 'Delivery timeline': 'timeline' };
async function call(url: string, json?: unknown) {
  const res = await fetch(url, json !== undefined ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(json) } : undefined);
  let d: any = null; try { d = await res.json(); } catch {}
  if (!res.ok) throw Object.assign(new Error(d?.error || 'Something went wrong. Please try again.'), { status: res.status, fields: d?.fields });
  return d;
}

export default function AssistantPanel({ open, onClose, left = false }: { open: boolean; onClose: () => void; left?: boolean }) {
  const [cfg, setCfg] = useState<Cfg | null>(null); const [view, setView] = useState<any>(null); const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [ready, setReady] = useState(false);
  const [text, setText] = useState(''); const [sel, setSel] = useState<string[]>([]); const [cust, setCust] = useState({ amount: '', cur: '' }); const [detail, setDetail] = useState<number | null>(null);
  const endRef = useRef<HTMLDivElement>(null); const inputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    try { const [c, v] = await Promise.all([call('/api/assistant/config'), call('/api/assistant/conversation')]); setCfg(c); setView(v.view); setSel(v.view?.prompt?.selected ?? []); setErr(''); }
    catch (e: any) { setErr(e.message); } finally { setReady(true); }
  }, []);
  useEffect(() => { if (open && !ready) load(); }, [open, ready, load]);
  useEffect(() => { if (open) setTimeout(() => inputRef.current?.focus(), 120); const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); document.addEventListener('keydown', h); return () => document.removeEventListener('keydown', h); }, [open, onClose]);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [view?.messages?.length, busy, open]);
  // While a person is handling the conversation, poll for their replies.
  useEffect(() => { if (!open || !(view?.status === 'escalated' || view?.mode === 'admin')) return; const t = setInterval(() => call('/api/assistant/conversation').then((v) => setView(v.view)).catch(() => {}), 6000); return () => clearInterval(t); }, [open, view?.status, view?.mode]);

  async function send(action: any) {
    if (busy) return; setBusy(true); setErr('');
    try { const r = await call('/api/assistant/message', action); setView(r.view); setSel(r.view?.prompt?.selected ?? []); if (r.needLogin) setErr('Please sign in so our project manager can reach you.'); setText(''); setCust({ amount: '', cur: '' }); }
    catch (e: any) { setErr(e.message); } finally { setBusy(false); setTimeout(() => inputRef.current?.focus(), 50); }
  }
  const loginHref = `/login?next=${encodeURIComponent('/?assistant=resume')}`;
  const p = view?.prompt; const locked = p?.kind === 'locked' || p?.kind === 'done'; const msgs: any[] = view?.messages ?? [];

  const chip = 'rounded-xl border border-[#2D2756] bg-[#1A1638] px-3.5 py-2.5 text-left text-sm text-[#F2F0FF] transition-colors hover:border-[#8B6CFF] focus-visible:outline-offset-2 disabled:opacity-50';
  const chipOn = 'border-[#8B6CFF] bg-[#2A2260]';

  function Plan({ c, actions }: { c: any; actions: boolean }) {
    return (
      <div className="qa-in mt-2 rounded-2xl border border-[#3A3170] bg-[#141030] p-4">
        {c.popular && <span className="mb-2 inline-block rounded-full bg-[#8B6CFF] px-2.5 py-0.5 text-[11px] font-semibold text-white">Most popular</span>}
        <p className="text-[11px] font-semibold uppercase tracking-wide text-[#B9A8FF]">{c.service}</p>
        <h4 className="text-base font-semibold text-white">{c.name}</h4>
        {c.tagline && <p className="mt-0.5 text-xs text-[#A9A3D1]">{c.tagline}</p>}
        <p className="mt-2 text-2xl font-semibold text-white">{c.finalText ?? c.priceText}</p>
        {c.finalText && <p className="text-xs text-[#A9A3D1]"><s>{c.priceText}</s> · <span className="font-semibold text-[#6FE3A0]">{c.offer.label}</span></p>}
        {c.delivery_days && <p className="mt-2 flex items-center gap-1.5 text-xs text-[#A9A3D1]"><Clock size={13} />Delivery in about {c.delivery_days} days</p>}
        <p className="mt-1 text-xs text-[#A9A3D1]">{c.maintenance}</p>
        {(actions || detail === c.id) && <ul className="mt-3 space-y-1.5 text-xs text-[#E6E2FF]">{c.features.map((f: string) => <li key={f} className="flex gap-2"><Check size={13} className="mt-0.5 shrink-0 text-[#8B6CFF]" />{f}</li>)}</ul>}
        {c.fit?.length > 0 && <p className="mt-2 text-[11px] text-[#9F97D6]">{c.fit.join(' · ')}</p>}
        {c.offer && <div className="mt-3 rounded-xl border border-[#F3A64B]/40 bg-[#2A2010] p-3 text-xs text-[#FBD9A8]"><p className="font-semibold">Available offer: {c.offer.title} ({c.offer.label}){c.offer.code ? ` · code ${c.offer.code}` : ''}</p>{c.offer.description && <p className="mt-0.5">{c.offer.description}</p>}{c.offer.ends_on && <p className="mt-0.5">Valid until {c.offer.ends_on}</p>}{c.offer.terms && <p className="mt-0.5 opacity-80">{c.offer.terms}</p>}{!c.offer.discounted && <p className="mt-0.5 opacity-80">Final price for this offer is confirmed by our team.</p>}</div>}
        {actions && !locked && (
          <div className="mt-3 flex flex-wrap gap-2">
            <button disabled={busy} onClick={() => send({ type: 'select_plan', plan_id: c.id, offer_id: c.offer?.id })} className="rounded-full bg-[#F3A64B] px-4 py-2 text-xs font-semibold text-[#1A1200] hover:bg-[#FFB966] disabled:opacity-50">Select This Package</button>
            <button onClick={() => setDetail(detail === c.id ? null : c.id)} className="rounded-full border border-[#3A3170] px-3 py-2 text-xs text-white hover:border-[#8B6CFF]">{detail === c.id ? 'Hide' : 'View'} Package Details</button>
          </div>)}
      </div>
    );
  }
  function Bubble({ m, last }: { m: any; last: boolean }) {
    const me = m.sender === 'client'; const meta = m.meta ?? {};
    if (m.sender === 'system') return <p className="qa-in mx-auto max-w-[90%] rounded-full bg-[#1A1638] px-3 py-1.5 text-center text-[11px] text-[#A9A3D1]">{m.content}</p>;
    return (
      <div className={`qa-in flex min-w-0 gap-2 ${me ? 'justify-end' : ''}`}>
        {!me && <Avatar size={28} />}
        <div className={`min-w-0 ${me ? 'max-w-[82%]' : 'max-w-[88%]'}`}>
          {m.sender === 'admin' && <p className="mb-0.5 text-[11px] font-semibold text-[#F3A64B]">QEVANTRIVO team</p>}
          <div className={`whitespace-pre-line break-words rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${me ? 'rounded-tr-md bg-[#6A4DEB] text-white' : 'rounded-tl-md border border-[#2D2756] bg-[#1A1638] text-[#F2F0FF]'}`}>{m.content}</div>
          {meta.kind === 'plans' && meta.cards?.map((c: any) => <Fragment key={c.id}>{Plan({ c, actions: last && view.step === 'plan' })}</Fragment>)}
          {meta.kind === 'summary' && last && view.summary && null}
          {meta.kind === 'ready' && <div className="mt-2">{meta.cards.map((c: any) => <Fragment key={c.id}>{Plan({ c, actions: false })}</Fragment>)}</div>}
          {meta.kind === 'ready_custom' && meta.custom.map((c: any) => <Fragment key={c.id}>{CustomCard({ c })}</Fragment>)}
          {meta.kind === 'custom_offer' && view.customOffers.filter((o: any) => o.id === meta.id).map((o: any) => <Fragment key={o.id}>{CustomCard({ c: o, action: true })}</Fragment>)}
        </div>
      </div>
    );
  }
  function CustomCard({ c, action }: { c: any; action?: boolean }) {
    return <div className="qa-in mt-2 rounded-2xl border border-[#F3A64B]/50 bg-[#2A2010] p-4 text-[#FBD9A8]"><p className="text-[11px] font-semibold uppercase tracking-wide">Approved custom offer</p><h4 className="text-base font-semibold text-white">{c.title}</h4><p className="mt-1 text-2xl font-semibold text-white">{new Intl.NumberFormat('en-US', { style: 'currency', currency: c.currency }).format(c.price)}</p>{c.description && <p className="mt-1 text-xs">{c.description}</p>}{c.delivery_days && <p className="mt-1 text-xs">Delivery in about {c.delivery_days} days</p>}{c.valid_until && <p className="text-xs">Valid until {c.valid_until}</p>}
      {action && !view.registration && view.step !== 'ready' && <button disabled={busy} onClick={() => send({ type: 'select_custom_offer', id: c.id })} className="mt-3 rounded-full bg-[#F3A64B] px-4 py-2 text-xs font-semibold text-[#1A1200]">Select This Offer</button>}</div>;
  }

  const lastPlansIdx = (() => { for (let i = msgs.length - 1; i >= 0; i--) if (msgs[i].meta?.kind === 'plans') return i; return -1; })();
  if (!open) return null;
  return (
    <div role="dialog" aria-label={cfg?.name ?? 'AI Project Assistant'} className={`fixed inset-0 z-[100] flex flex-col overflow-hidden bg-[#0E0B24] text-[#F2F0FF] shadow-[0_0_0_1px_#2D2756,0_0_60px_rgba(106,77,235,0.35),0_24px_60px_rgba(0,0,0,0.5)] sm:inset-auto sm:bottom-5 ${left ? 'sm:left-5' : 'sm:right-5'} sm:h-[min(680px,calc(100vh-40px))] sm:w-[400px] sm:rounded-[28px]`}>
      <header className="flex items-center gap-3 border-b border-[#2D2756] px-4 py-3.5">
        <div className="relative"><Avatar size={46} /><span className="absolute -right-0.5 top-0 h-2.5 w-2.5 rounded-full bg-[#3DDC84] ring-2 ring-[#0E0B24]" /></div>
        <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{cfg?.name ?? 'QEVANTRIVO AI Project Assistant'}</p><p className="truncate text-xs text-[#A9A3D1]">What Do You Want to Build?</p></div>
        <button onClick={onClose} aria-label="Minimize assistant" className="grid h-9 w-9 place-items-center rounded-full bg-[#1A1638] hover:bg-[#2A2260]"><Minus size={16} /></button>
        <button onClick={onClose} aria-label="Close assistant" className="grid h-9 w-9 place-items-center rounded-full bg-[#1A1638] hover:bg-[#2A2260]"><X size={16} /></button>
      </header>
      {view && view.step !== 'service' && (
        <div className="px-4 pt-2" aria-label={`Step ${view.progress.index + 1} of ${view.progress.total}: ${view.progress.labels[view.progress.index]}`}>
          <div className="flex gap-1">{view.progress.labels.map((l: string, i: number) => <span key={l} className={`h-1 flex-1 rounded-full ${i <= view.progress.index ? 'bg-[#8B6CFF]' : 'bg-[#2D2756]'}`} />)}</div>
          <p className="mt-1 text-[11px] text-[#A9A3D1]">Step {view.progress.index + 1} of {view.progress.total} · {view.progress.labels[view.progress.index]}</p>
        </div>)}
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overflow-x-hidden px-4 py-4" aria-live="polite">
        {!ready && <Typing />}
        {ready && !view && cfg && (
          <div className="qa-in flex gap-2"><Avatar size={28} /><div className="rounded-2xl rounded-tl-md border border-[#2D2756] bg-[#1A1638] px-3.5 py-2.5 text-sm leading-relaxed">{cfg.welcome}<p className="mt-2 text-xs text-[#A9A3D1]">Tell us about your idea. Our AI Project Assistant will help you find the right solution for your business.</p>{cfg.note && <p className="mt-2 text-xs text-[#F3A64B]">{cfg.note}</p>}{cfg.offlineMessage && <p className="mt-2 text-xs text-[#C9C4EE]" role="status">{cfg.offlineMessage}</p>}{!!cfg.prompts?.length && <span className="mt-3 flex flex-wrap gap-1.5">{cfg.prompts.map((q) => <button key={q} type="button" onClick={() => send({ type: 'text', text: q })} className="rounded-full border border-[#3A3170] px-2.5 py-1 text-xs text-[#E6E2FF] hover:border-[#8B6CFF]">{q}</button>)}</span>}</div></div>)}
        {msgs.map((m, i) => <Fragment key={m.id}>{Bubble({ m, last: i === lastPlansIdx })}</Fragment>)}
        {busy && <Typing />}
        {ready && view?.registration && (
          <div className="qa-in rounded-2xl border border-[#3DDC84]/40 bg-[#10241A] p-4 text-center"><CheckCircle2 className="mx-auto text-[#3DDC84]" size={34} /><p className="mt-2 font-semibold text-white">Registration confirmed</p><p className="text-sm text-[#BFEFD3]">Reference <b>{view.registration.reference}</b>. Our team will contact you soon; you can follow it in your client portal.</p><a href="/account/projects" className="mt-3 inline-block rounded-full bg-[#3DDC84] px-4 py-2 text-xs font-semibold text-[#06210F]">Open my portal</a><button onClick={() => send({ type: 'reset' })} className="ml-2 mt-3 rounded-full border border-[#3A3170] px-4 py-2 text-xs">Start a new project</button></div>)}
        {ready && view && (view.status === 'resolved') && !view.registration && <div className="text-center"><button onClick={() => send({ type: 'reset' })} className="rounded-full bg-[#8B6CFF] px-4 py-2 text-xs font-semibold text-white">Start a new conversation</button></div>}
        {ready && view?.status === 'escalated' && <p className="text-center text-xs text-[#A9A3D1]">A project manager is reviewing your request. You can keep writing here; they will reply in this chat.</p>}
        {err && <p role="alert" className="rounded-xl border border-red-500/40 bg-[#2A1015] px-3 py-2 text-xs text-[#FFB4BD]">{err} {!cfg && <button className="underline" onClick={() => { setReady(false); }}>Retry</button>}</p>}

        {/* controls for the current step */}
        {ready && !busy && !view && cfg && (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">{cfg.services.map((s) => { const I = ICONS[s.icon]; return (
            <button key={s.key} onClick={() => send({ type: 'start', service: s.key })} title={s.description} className="group rounded-2xl border border-[#2D2756] bg-[#17132F] p-3 text-center transition hover:-translate-y-0.5 hover:border-[#8B6CFF] active:scale-95"><I size={26} style={{ color: ICON_COLOR[s.icon] }} className="mx-auto transition-transform group-hover:scale-110" /><span className="mt-2 block text-xs font-medium leading-tight">{s.title}</span></button>); })}</div>)}
        {ready && !busy && view && !view.registration && p && (
          <div className="qa-in space-y-2">
            {p.kind === 'cards' && <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">{p.services.map((s: any) => { const I = ICONS[s.icon]; return <button key={s.key} onClick={() => send({ type: 'start', service: s.key })} className="group rounded-2xl border border-[#2D2756] bg-[#17132F] p-3 text-center transition hover:-translate-y-0.5 hover:border-[#8B6CFF] active:scale-95"><I size={26} style={{ color: ICON_COLOR[s.icon] }} className="mx-auto" /><span className="mt-2 block text-xs font-medium leading-tight">{s.title}</span></button>; })}</div>}
            {p.kind === 'single' && <><p className="text-xs font-semibold text-[#B9A8FF]">{p.text}</p><div className="flex flex-wrap gap-2">{p.options.map((o: string) => <button key={o} onClick={() => send({ type: 'answer', value: o })} className={chip}>{o}</button>)}</div></>}
            {p.kind === 'multi' && <><p className="text-xs font-semibold text-[#B9A8FF]">{p.text}</p><div className="flex flex-wrap gap-2" role="group" aria-label="Features">{p.options.map((o: string) => { const on = sel.includes(o); return <button key={o} aria-pressed={on} onClick={() => setSel(on ? sel.filter((x) => x !== o) : [...sel, o])} className={`${chip} ${on ? chipOn : ''}`}>{on && <Check size={13} className="mr-1 inline text-[#8B6CFF]" />}{o}</button>; })}</div><button disabled={!sel.length} onClick={() => send({ type: 'answer', values: sel })} className="rounded-full bg-[#F3A64B] px-5 py-2 text-xs font-semibold text-[#1A1200] disabled:opacity-40">Continue ({sel.length})</button></>}
            {p.kind === 'budget' && <><p className="text-xs font-semibold text-[#B9A8FF]">{p.text}</p>
              {p.ranges.length > 0 && <div className="flex flex-wrap gap-2">{p.ranges.map((r: any) => <button key={r.label} onClick={() => send({ type: 'answer', budget: { label: r.label } })} className={chip}>{r.label} <span className="text-[#A9A3D1]">{r.currency}</span></button>)}</div>}
              <div className="flex flex-wrap items-center gap-2"><input aria-label="Custom budget amount" inputMode="decimal" value={cust.amount} onChange={(e) => setCust({ ...cust, amount: e.target.value.replace(/[^\d.]/g, '') })} placeholder="Custom budget" className="min-w-0 flex-1 rounded-xl border border-[#2D2756] bg-[#1A1638] px-3 py-2 text-sm placeholder:text-[#7F78AE]" /><select aria-label="Currency" value={cust.cur} onChange={(e) => setCust({ ...cust, cur: e.target.value })} className="rounded-xl border border-[#2D2756] bg-[#1A1638] px-2 py-2 text-sm"><option value="">Currency</option>{p.currencies.map((c: string) => <option key={c}>{c}</option>)}</select><button disabled={!Number(cust.amount) || !cust.cur} onClick={() => send({ type: 'answer', budget: { custom: Number(cust.amount), currency: cust.cur } })} className="rounded-full bg-[#F3A64B] px-4 py-2 text-xs font-semibold text-[#1A1200] disabled:opacity-40">Use</button></div>
              <button onClick={() => send({ type: 'answer', budget: { unsure: true } })} className={chip}>Not sure yet</button></>}
            {p.kind === 'confirm' && <div className="rounded-2xl border border-[#3A3170] bg-[#141030] p-4"><p className="mb-2 text-sm font-semibold">{p.text}</p><dl className="space-y-2 text-xs">{p.summary.map(([k, v]: [string, string]) => <div key={k} className="flex items-start justify-between gap-3"><div className="min-w-0"><dt className="text-[#A9A3D1]">{k}</dt><dd className="break-words text-[#F2F0FF]">{v}</dd></div><button aria-label={`Edit ${k}`} onClick={() => send({ type: 'edit', step: EDIT_STEP[k] ?? 'extras' })} className="shrink-0 rounded-full border border-[#3A3170] p-1.5 hover:border-[#8B6CFF]"><Pencil size={12} /></button></div>)}</dl><button onClick={() => send({ type: 'confirm' })} className="mt-4 w-full rounded-full bg-[#F3A64B] px-4 py-2.5 text-sm font-semibold text-[#1A1200] hover:bg-[#FFB966]">Yes, show me my plan</button></div>}
            {p.kind === 'handover' && <div className="rounded-2xl border border-[#3A3170] bg-[#141030] p-4 text-sm"><p>Our project manager will receive your requirements, budget, timeline and our recommendations, and will reply here.</p>{!view.signedIn ? <a href={loginHref} className="mt-3 inline-flex rounded-full bg-[#8B6CFF] px-4 py-2 text-xs font-semibold text-white">Sign in so they can reach you</a> : <div className="mt-3 flex gap-2"><button onClick={() => send({ type: 'confirm_handover' })} className="rounded-full bg-[#F3A64B] px-4 py-2 text-xs font-semibold text-[#1A1200]">Yes, please</button><button onClick={() => send({ type: 'decline_handover' })} className="rounded-full border border-[#3A3170] px-4 py-2 text-xs">No, thanks</button></div>}{!view.signedIn && <button onClick={() => send({ type: 'decline_handover' })} className="ml-2 mt-3 rounded-full border border-[#3A3170] px-4 py-2 text-xs">No, thanks</button>}</div>}
            {p.kind === 'plan' && !p.done && view.step === 'plan' && <div className="flex flex-wrap gap-2">{msgs[lastPlansIdx]?.meta?.cards?.length > 0 && <button onClick={() => send({ type: 'other_options' })} className={chip}>Show me other options</button>}<button onClick={() => send({ type: 'quote' })} className={chip}>Request a Custom Quote</button><button onClick={() => send({ type: 'ask_handover' })} className={chip}>Talk to Admin</button></div>}
            {view.customOffers.length > 0 && view.step !== 'ready' && !msgs.some((m) => m.meta?.kind === 'custom_offer') && view.customOffers.map((o: any) => <Fragment key={o.id}>{CustomCard({ c: o, action: true })}</Fragment>)}
            {p.kind === 'plan' && view.step === 'ready' && <Register view={view} loginHref={loginHref} onDone={load} onBack={() => send({ type: 'edit', step: 'confirm' })} />}
            {view.step === 'plan' && view.recommended === null && null}
          </div>)}
        <div ref={endRef} />
      </div>
      {ready && !view?.registration && (
        <div className="border-t border-[#2D2756] px-4 pb-3 pt-3">
          <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) send({ type: 'text', text: text.trim(), selected: p?.kind === 'multi' ? sel : undefined }); }} className="flex items-center gap-2 rounded-full border border-[#2D2756] bg-[#17132F] py-1.5 pl-4 pr-1.5">
            <input ref={inputRef} value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} aria-label="Type your message" placeholder="Type your message..." className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-[#7F78AE]" />
            <button type="submit" disabled={busy || !text.trim()} aria-label="Send message" className="grid h-10 w-10 place-items-center rounded-full bg-[#F3A64B] text-[#1A1200] disabled:opacity-50"><Send size={17} /></button>
          </form>
          <div className="mt-2 flex items-center justify-around text-[11px] text-[#C9C4EE]">
            <button onClick={() => send({ type: 'text', text: 'What services do you offer?' })} className="flex items-center gap-1.5 rounded-full px-2 py-1 hover:text-white"><Zap size={13} className="text-[#F3A64B]" />View Services</button>
            <button onClick={() => send({ type: 'text', text: 'Show me special offers' })} className="flex items-center gap-1.5 rounded-full px-2 py-1 hover:text-white"><Tag size={13} className="text-[#F3A64B]" />Special Offers</button>
            <button onClick={() => send({ type: 'ask_handover' })} className="flex items-center gap-1.5 rounded-full px-2 py-1 hover:text-white"><Headset size={13} className="text-[#8B6CFF]" />Talk to Human</button>
          </div>
        </div>)}
    </div>
  );
}

function Register({ view, loginHref, onDone, onBack }: { view: any; loginHref: string; onDone: () => void; onBack: () => void }) {
  const [f, setF] = useState({ name: view.userName ?? '', phone: '', consent: false }); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  async function go(e: React.FormEvent) { e.preventDefault(); setBusy(true); setErr(''); try { await call('/api/assistant/register', f.phone ? f : { name: f.name, consent: f.consent }); await onDone(); } catch (x: any) { setErr(x.fields ? Object.values(x.fields).join(' ') : x.message); } finally { setBusy(false); } }
  return (
    <div className="rounded-2xl border border-[#8B6CFF]/60 bg-[#141030] p-4">
      <h4 className="text-base font-semibold text-white">Your Project Plan Is Ready!</h4>
      {view.summary && <dl className="mt-2 space-y-1 text-xs">{view.summary.map(([k, v]: [string, string]) => <div key={k}><dt className="inline text-[#A9A3D1]">{k}: </dt><dd className="inline text-[#F2F0FF]">{v}</dd></div>)}</dl>}
      {!view.signedIn ? (
        <div className="mt-3"><p className="text-xs text-[#C9C4EE]">Sign in with Google to register. Your conversation and plan will be waiting for you.</p><a href={loginHref} className="mt-2 inline-flex rounded-full bg-[#F3A64B] px-5 py-2.5 text-sm font-semibold text-[#1A1200]">Register This Project</a></div>
      ) : (
        <form onSubmit={go} className="mt-3 space-y-2">
          <input aria-label="Your name" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Your name" className="w-full rounded-xl border border-[#2D2756] bg-[#1A1638] px-3 py-2 text-sm" />
          <input aria-label="Phone (optional)" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="Phone (optional)" className="w-full rounded-xl border border-[#2D2756] bg-[#1A1638] px-3 py-2 text-sm" />
          <label className="flex gap-2 text-xs text-[#C9C4EE]"><input type="checkbox" checked={f.consent} onChange={(e) => setF({ ...f, consent: e.target.checked })} className="mt-0.5" />I agree to be contacted about this project.</label>
          {err && <p role="alert" className="text-xs text-[#FFB4BD]">{err}</p>}
          <div className="flex gap-2"><button disabled={busy || !f.consent} className="rounded-full bg-[#F3A64B] px-5 py-2.5 text-sm font-semibold text-[#1A1200] disabled:opacity-50">{busy ? 'Registering…' : 'Register This Project'}</button><button type="button" onClick={onBack} className="rounded-full border border-[#3A3170] px-4 py-2.5 text-xs">Back</button></div>
        </form>)}
    </div>
  );
}
