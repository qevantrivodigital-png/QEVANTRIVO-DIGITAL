'use client';
import { useEffect, useState } from 'react';
import { ExternalLink, RotateCcw, AlertTriangle, Check } from 'lucide-react';
import { PageHeader, Card, Loading, ErrorBox, Field, inputCls, btnPrimary, btnGhost, run, Spin, ConfirmDialog } from '@/components/admin/ui';
import { api } from '@/lib/client';
import { FONTS, HEX, PRESETS, themeProblems, contrast, type Theme } from '@/lib/theme-shared';

export default function AppearancePage() {
  const [t, setT] = useState<Theme | null>(null); const [orig, setOrig] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [reset, setReset] = useState(false);
  const load = () => api<any>('/api/admin/website/theme').then((r) => { setT(r.theme); setOrig(JSON.stringify(r.theme)); }).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);
  if (err) return <ErrorBox message={err} retry={() => { setErr(''); load(); }} />;
  if (!t) return <Loading />;
  const dirty = JSON.stringify(t) !== orig;
  const bad = (Object.values(t.colors) as string[]).some((c) => !HEX.test(c));
  const problems = bad ? [] : themeProblems(t);
  const set = (p: Partial<Theme>) => setT({ ...t, ...p, preset: p.colors ? 'custom' : t.preset });
  const c = t.colors;
  async function save() { setBusy(true); const r = await run(() => api('/api/admin/website/theme', { method: 'PUT', json: t }), 'Appearance saved — live on the public site'); setBusy(false); if (r) { setOrig(JSON.stringify(t)); } }
  const sw = (k: keyof Theme['colors'], label: string) => (
    <Field label={label}><div className="flex gap-2"><input type="color" aria-label={`${label} picker`} value={HEX.test(c[k]) ? c[k] : '#000000'} onChange={(e) => set({ colors: { ...c, [k]: e.target.value.toUpperCase() } })} className="h-10 w-12 cursor-pointer rounded border border-line bg-transparent" />
      <input className={inputCls} value={c[k]} maxLength={7} onChange={(e) => set({ colors: { ...c, [k]: e.target.value } })} aria-invalid={!HEX.test(c[k])} /></div></Field>);
  const ok = !bad && problems.length === 0;
  const radius = (n: number) => `${Math.min(n, 9999)}px`;
  return (
    <>
      <PageHeader title="Appearance" subtitle="Brand colours, font, buttons, cards, page width and motion. Every value is validated; no custom code is accepted." actions={<><a href="/" target="_blank" className={btnGhost}><ExternalLink size={15} />View site</a><button onClick={() => setReset(true)} className={btnGhost}><RotateCcw size={15} />Reset</button><button onClick={save} disabled={!dirty || !ok || busy} className={btnPrimary}>{busy ? <Spin /> : 'Save & publish'}</button></>} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-4">
          <Card className="p-4"><h2 className="mb-3 font-semibold">Presets</h2>
            <div className="flex flex-wrap gap-2">{Object.entries(PRESETS).map(([k, p]) => (
              <button key={k} type="button" onClick={() => setT({ ...t, preset: k, colors: p.colors })} className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${t.preset === k ? 'border-royal' : 'border-line'}`} aria-pressed={t.preset === k}>
                <span className="flex">{Object.values(p.colors).map((x) => <span key={x} className="h-4 w-4 first:rounded-l last:rounded-r" style={{ background: x }} />)}</span>{p.label}{t.preset === k && <Check size={14} />}</button>))}</div></Card>
          <Card className="grid gap-3 p-4 sm:grid-cols-2"><h2 className="font-semibold sm:col-span-2">Colours</h2>{sw('navy', 'Dark / text (navy)')}{sw('royal', 'Primary (royal)')}{sw('electric', 'Accent (electric)')}{sw('cyan', 'Highlight (cyan)')}
            {bad && <p className="flex items-center gap-1.5 text-sm text-red-600 sm:col-span-2" role="alert"><AlertTriangle size={15} />Colours must be 6-digit hex values like #0055E8.</p>}
            {problems.map((p) => <p key={p} className="flex items-center gap-1.5 text-sm text-red-600 sm:col-span-2" role="alert"><AlertTriangle size={15} />{p}</p>)}
            {ok && <p className="text-xs text-navy/55 sm:col-span-2">Button text contrast: {contrast('#FFFFFF', c.royal).toFixed(1)}:1 (minimum 4.5:1).</p>}</Card>
          <Card className="grid gap-3 p-4 sm:grid-cols-2"><h2 className="font-semibold sm:col-span-2">Typography & layout</h2>
            <Field label="Font"><select className={inputCls} value={t.font} onChange={(e) => set({ font: e.target.value as any })}>{Object.entries(FONTS).map(([k, f]) => <option key={k} value={k}>{f.label}</option>)}</select></Field>
            <Field label="Animations"><select className={inputCls} value={t.animation} onChange={(e) => set({ animation: e.target.value as any })}><option value="full">Full (respects visitor's reduce-motion)</option><option value="reduced">Reduced</option><option value="none">Off</option></select></Field>
            <Field label={`Button roundness (${t.buttonRadius >= 9999 ? 'pill' : t.buttonRadius + 'px'})`}><input type="range" min={0} max={40} value={Math.min(t.buttonRadius, 40)} onChange={(e) => set({ buttonRadius: +e.target.value })} className="w-full accent-royal" /><button type="button" className="mt-1 text-xs text-royal" onClick={() => set({ buttonRadius: 9999 })}>Use pill shape</button></Field>
            <Field label={`Card roundness (${t.cardRadius}px)`}><input type="range" min={0} max={48} value={t.cardRadius} onChange={(e) => set({ cardRadius: +e.target.value })} className="w-full accent-royal" /></Field>
            <Field label={`Page width (${t.containerWidth}px)`}><input type="range" min={960} max={1600} step={20} value={t.containerWidth} onChange={(e) => set({ containerWidth: +e.target.value })} className="w-full accent-royal" /></Field></Card>
          <p className="text-xs text-navy/50">Dark mode for the public site, global shadow/spacing systems and header/footer redesign are not offered: per-section background and spacing are set inside each page section, and navigation/footer links are managed under Navigation.</p>
        </div>
        <Card className="min-w-0 p-4"><h2 className="mb-3 font-semibold">Live preview</h2>
          <div className="theme-public overflow-hidden rounded-xl border border-line" style={{ ['--r' as any]: c.royal, fontFamily: FONTS[t.font].stack }}>
            <div className="p-6 text-white" style={{ background: c.navy }}>
              <p className="inline-block rounded-full border border-white/25 px-3 py-1 text-xs" style={{ color: c.cyan }}>Eyebrow label</p>
              <h3 className="mt-3 text-2xl font-semibold">Your headline looks like this</h3>
              <p className="mt-2 text-sm text-white/70">Body copy on the dark background.</p>
              <div className="mt-4 flex flex-wrap gap-2"><span className="px-5 py-2.5 text-sm font-semibold text-white" style={{ background: c.royal, borderRadius: radius(t.buttonRadius) }}>Primary button</span><span className="border border-white/30 px-5 py-2.5 text-sm font-semibold text-white" style={{ borderRadius: radius(t.buttonRadius) }}>Outline</span></div></div>
            <div className="grid grid-cols-2 gap-3 bg-white p-4">{['Card one', 'Card two'].map((x) => <div key={x} className="border border-line p-4" style={{ borderRadius: radius(t.cardRadius), color: c.navy }}><p className="font-semibold">{x}</p><p className="mt-1 text-sm opacity-70">Card text.</p><span className="mt-2 inline-block text-sm font-semibold" style={{ color: c.electric }}>Link →</span></div>)}</div></div></Card>
      </div>
      {reset && <ConfirmDialog title="Reset appearance?" text="Colours, font, roundness, width and motion return to the original QEVANTRIVO look." confirmLabel="Reset" onCancel={() => setReset(false)} onConfirm={async () => { setReset(false); await run(() => api('/api/admin/website/theme', { method: 'DELETE' }), 'Appearance reset'); load(); }} />}
    </>
  );
}
