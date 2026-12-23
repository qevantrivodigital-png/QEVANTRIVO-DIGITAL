'use client';
import { useEffect, useState } from 'react';
import { PageHeader, Card, useData, Loading, ErrorBox, inputCls, btnPrimary, run, Field } from '@/components/admin/ui';
import { api } from '@/lib/client';

export default function AiSettings() {
  const { data, loading, error, reload } = useData<any>('/api/admin/ai/config'); const [s, setS] = useState<any>(null);
  useEffect(() => { if (data) setS({ ...data.settings }); }, [data]);
  if (loading && !data) return <Loading />; if (error) return <ErrorBox message={error} retry={reload} />; if (!s) return <Loading />;
  const set = (k: string, v: any) => setS({ ...s, [k]: v });
  return (
    <>
      <PageHeader title="AI Settings" subtitle="Assistant identity, behaviour and availability. Provider keys are server environment variables (ANTHROPIC_API_KEY) and can never be set or seen here." actions={<button className={btnPrimary} onClick={async () => { if (await run(() => api('/api/admin/ai/config', { method: 'PUT', json: { config: data.config, settings: { ...s, max_messages: Number(s.max_messages), suggested_prompts: (s.suggested_prompts ?? []).map((x: string) => x.trim()).filter(Boolean) } } }), 'Settings saved')) reload(); }}>Save changes</button>} />
      <Card className="p-4"><div className="grid gap-4 md:grid-cols-2">
        <label className="flex items-center gap-2 text-sm md:col-span-2"><input type="checkbox" checked={s.enabled} onChange={(e) => set('enabled', e.target.checked)} />Assistant available on the website</label>
        <Field label="Assistant name"><input className={inputCls} value={s.name} onChange={(e) => set('name', e.target.value)} /></Field>
        <Field label="Language"><select className={inputCls} value={s.language} onChange={(e) => set('language', e.target.value)}><option value="auto">Match the client (English / Roman Urdu)</option><option value="en">Always English</option><option value="ur">Always Roman Urdu</option></select></Field>
        <Field label="Welcome message"><textarea className={inputCls} rows={3} value={s.welcome} onChange={(e) => set('welcome', e.target.value)} /></Field>
        <Field label="AI personality"><textarea className={inputCls} rows={3} value={s.personality} onChange={(e) => set('personality', e.target.value)} /></Field>
        <Field label="Maximum messages per conversation"><input className={inputCls} inputMode="numeric" value={s.max_messages} onChange={(e) => set('max_messages', e.target.value)} /></Field>
        <Field label="Escalation keywords (comma separated)"><input className={inputCls} value={s.escalation_keywords} onChange={(e) => set('escalation_keywords', e.target.value)} /></Field>
        <Field label="Availability note (shown in the chat)"><input className={inputCls} value={s.availability_note} onChange={(e) => set('availability_note', e.target.value)} placeholder="e.g. Our team replies Mon–Fri" /></Field>
        <Field label="AI response behaviour"><textarea className={inputCls} rows={3} value={s.response_behavior} onChange={(e) => set('response_behavior', e.target.value)} /></Field>
      </div></Card>

      <Card className="mt-4 p-4"><h2 className="mb-3 font-semibold">Chat window</h2><div className="grid gap-4 md:grid-cols-2">
        <Field label="Widget position"><select className={inputCls} value={s.position} onChange={(e) => set('position', e.target.value)}><option value="right">Bottom right</option><option value="left">Bottom left</option></select></Field>
        <Field label="Suggested prompts (one per line, max 6)"><textarea className={inputCls} rows={4} value={(s.suggested_prompts ?? []).join('\n')} onChange={(e) => set('suggested_prompts', e.target.value.split('\n').slice(0, 6))} placeholder={'What services do you offer?\nHow long does a website take?'} /></Field>
      </div></Card>
      <Card className="mt-4 p-4"><h2 className="mb-1 font-semibold">Business hours</h2><p className="mb-3 text-xs text-navy/55">When closed, the chat shows the offline message and handover requests tell the client the team will reply when back. The assistant itself keeps answering.</p>
        <label className="mb-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={s.hours.enabled} onChange={(e) => set('hours', { ...s.hours, enabled: e.target.checked })} />Use business hours</label>
        {s.hours.enabled && <div className="space-y-2">
          <Field label="Time zone offset from UTC (minutes, Pakistan = 300)"><input className={inputCls + ' max-w-[160px]'} inputMode="numeric" value={s.hours.utc_offset} onChange={(e) => set('hours', { ...s.hours, utc_offset: Number(e.target.value) || 0 })} /></Field>
          {['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((d, i) => { const h = s.hours.days[i]; const upd = (p: any) => set('hours', { ...s.hours, days: s.hours.days.map((x: any, j: number) => (j === i ? { ...x, ...p } : x)) });
            return <div key={d} className="flex flex-wrap items-center gap-3 text-sm"><span className="w-24">{d}</span><label className="flex items-center gap-1.5"><input type="checkbox" checked={h.closed} onChange={(e) => upd({ closed: e.target.checked })} />Closed</label>
              {!h.closed && <><input type="time" aria-label={d + ' opens'} className={inputCls + ' max-w-[130px]'} value={h.open} onChange={(e) => upd({ open: e.target.value })} /><span>to</span><input type="time" aria-label={d + ' closes'} className={inputCls + ' max-w-[130px]'} value={h.close} onChange={(e) => upd({ close: e.target.value })} /></>}</div>; })}
          <Field label="Offline message"><textarea className={inputCls} rows={2} value={s.offline_message} onChange={(e) => set('offline_message', e.target.value)} /></Field></div>}
      </Card>
    </>
  );
}
