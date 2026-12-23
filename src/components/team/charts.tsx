'use client';
export function Bars({ data, color = '#60A5FA' }: { data: { label: string; done: number }[]; color?: string }) {
  const max = Math.max(1, ...data.map((d) => d.done)); const W = 100 / data.length;
  const empty = data.every((d) => d.done === 0);
  return (
    <div>
      <svg viewBox="0 0 100 46" className="w-full" role="img" aria-label={`Completed tasks: ${data.map((d) => `${d.label} ${d.done}`).join(', ')}`} preserveAspectRatio="none" style={{ height: 150 }}>
                {[0, 1, 2, 3].map((i) => <line key={i} x1="0" x2="100" y1={4 + i * 12} y2={4 + i * 12} stroke="rgba(255,255,255,.07)" strokeWidth=".3" />)}
        {data.map((d, i) => { const h = (d.done / max) * 36; return <rect key={i} x={i * W + W * 0.22} y={40 - h} width={W * 0.56} height={Math.max(h, d.done ? 1 : 0.6)} rx="1.2" fill={d.done ? color : 'rgba(255,255,255,.1)'} />; })}
      </svg>
      <div className="mt-1 flex">{data.map((d, i) => <div key={i} className="flex-1 text-center text-[11px]" style={{ color: 'var(--tp-mute)' }}>{d.label}<br /><b className="text-white">{d.done}</b></div>)}</div>
      {empty && <p className="mt-2 text-center text-xs" style={{ color: 'var(--tp-mute)' }}>No completed tasks in this period yet.</p>}
    </div>
  );
}
const COL: Record<string, string> = { Pending: '#94A3B8', Accepted: '#60A5FA', Ongoing: '#A78BFA', 'Under Review': '#FBBF24', 'Revision Required': '#F87171', Completed: '#34D399' };
export function Donut({ data }: { data: { status: string; n: number }[] }) {
  const total = data.reduce((a, b) => a + b.n, 0); let acc = 0; const R = 15.9;
  if (!total) return <p className="py-8 text-center text-sm" style={{ color: 'var(--tp-mute)' }}>No tasks assigned yet.</p>;
  return (
    <div className="flex flex-wrap items-center gap-5">
      <svg viewBox="0 0 36 36" width="140" height="140" role="img" aria-label={`Task status: ${data.map((d) => `${d.status} ${d.n}`).join(', ')}`}>
        <circle cx="18" cy="18" r={R} fill="none" stroke="rgba(255,255,255,.08)" strokeWidth="4" />
        {data.map((d) => { const len = (d.n / total) * 100; const el = <circle key={d.status} cx="18" cy="18" r={R} fill="none" stroke={COL[d.status] || '#999'} strokeWidth="4" strokeDasharray={`${len} ${100 - len}`} strokeDashoffset={25 - acc} />; acc += len; return el; })}
        <text x="18" y="19.5" textAnchor="middle" fontSize="7" fontWeight="700" fill="#fff">{total}</text>
      </svg>
      <ul className="grid gap-1.5 text-sm">{data.map((d) => <li key={d.status} className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full" style={{ background: COL[d.status] }} />{d.status === 'Ongoing' ? 'In Progress' : d.status} <b>{d.n}</b></li>)}</ul>
    </div>
  );
}
