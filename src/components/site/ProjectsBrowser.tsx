'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { ProjectCard } from './ProjectCard';
import type { ProjectCard as P } from '@/lib/showcase-data';

type Data = { items: P[]; total: number; page: number; pageSize: number };
type Facets = { categories: { slug: string; title: string }[]; languages: string[]; techs: string[]; hostings: string[] };
const EMPTY = { q: '', category: '', language: '', tech: '', hosting: '', maxDays: '', price: '', minRating: '', sort: 'latest', page: '1' };
const PRICES: Record<string, [number?, number?]> = { '0-500': [0, 500], '500-2000': [500, 2000], '2000-5000': [2000, 5000], '5000+': [5000, undefined] };
const sel = 'w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm text-navy focus:border-royal focus:outline-none focus:ring-2 focus:ring-royal/15';

function Skeleton() { return <div className="h-[460px] animate-pulse rounded-3xl border border-line bg-white" aria-hidden />; }

export function ProjectsBrowser({ initial, facets }: { initial: Data; facets: Facets }) {
  const [f, setF] = useState(EMPTY); const [data, setData] = useState<Data>(initial);
  const [loading, setLoading] = useState(false); const [error, setError] = useState(''); const [open, setOpen] = useState(false);
  const first = useRef(true); const ctl = useRef<AbortController | null>(null);

  useEffect(() => { const sp = new URLSearchParams(location.search); const o: any = { ...EMPTY }; sp.forEach((v, k) => { if (k in o) o[k] = v; }); if (JSON.stringify(o) !== JSON.stringify(EMPTY)) setF(o); else first.current = false; }, []);

  const load = useCallback(async (v: typeof EMPTY) => {
    ctl.current?.abort(); const c = new AbortController(); ctl.current = c; setLoading(true); setError('');
    const sp = new URLSearchParams(); (Object.entries(v) as [string, string][]).forEach(([k, x]) => { if (x && k !== 'price' && !(k === 'sort' && x === 'latest') && !(k === 'page' && x === '1')) sp.set(k, x); });
    if (v.price && PRICES[v.price]) { const [a, b] = PRICES[v.price]; if (a != null) sp.set('minPrice', String(a)); if (b != null) sp.set('maxPrice', String(b)); }
    const ui = new URLSearchParams(); (Object.entries(v) as [string, string][]).forEach(([k, x]) => { if (x && !(k === 'sort' && x === 'latest') && !(k === 'page' && x === '1')) ui.set(k, x); });
    history.replaceState(null, '', ui.toString() ? `?${ui}` : location.pathname);
    try { const r = await fetch(`/api/projects?${sp}`, { signal: c.signal }); if (!r.ok) throw new Error(); setData(await r.json()); } catch (e: any) { if (e.name !== 'AbortError') setError('Could not load projects. Please try again.'); } finally { if (!c.signal.aborted) setLoading(false); }
  }, []);
  useEffect(() => { if (first.current) { first.current = false; if (JSON.stringify(f) === JSON.stringify(EMPTY)) return; } const t = setTimeout(() => load(f), f.q ? 300 : 0); return () => clearTimeout(t); }, [f, load]);

  const set = (k: string) => (e: React.ChangeEvent<HTMLSelectElement | HTMLInputElement>) => setF((o) => ({ ...o, [k]: e.target.value, page: k === 'page' ? e.target.value : '1' }));
  const active = Object.entries(f).some(([k, v]) => v && !['sort', 'page'].includes(k) || (k === 'sort' && v !== 'latest'));
  const pages = Math.max(1, Math.ceil(data.total / data.pageSize));
  const go = (n: number) => { setF((o) => ({ ...o, page: String(n) })); document.getElementById('results')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); };

  const filters = (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <select aria-label="Category" value={f.category} onChange={set('category')} className={sel}><option value="">All categories</option>{facets.categories.map((c) => <option key={c.slug} value={c.slug}>{c.title}</option>)}</select>
      <select aria-label="Programming language" value={f.language} onChange={set('language')} className={sel}><option value="">Any language</option>{facets.languages.map((c) => <option key={c}>{c}</option>)}</select>
      <select aria-label="Technology" value={f.tech} onChange={set('tech')} className={sel}><option value="">Any technology</option>{facets.techs.map((c) => <option key={c}>{c}</option>)}</select>
      <select aria-label="Deployment platform" value={f.hosting} onChange={set('hosting')} className={sel}><option value="">Any platform</option>{facets.hostings.map((c) => <option key={c}>{c}</option>)}</select>
      <select aria-label="Delivery time" value={f.maxDays} onChange={set('maxDays')} className={sel}><option value="">Any delivery time</option>{[14, 30, 60, 90].map((d) => <option key={d} value={d}>Up to {d} days</option>)}</select>
      <select aria-label="Price range" value={f.price} onChange={(e) => setF((o) => ({ ...o, price: e.target.value, page: '1' }))} className={sel}><option value="">Any price</option><option value="0-500">Under 500</option><option value="500-2000">500 – 2,000</option><option value="2000-5000">2,000 – 5,000</option><option value="5000+">5,000+</option></select>
      <select aria-label="Client rating" value={f.minRating} onChange={set('minRating')} className={sel}><option value="">Any rating</option><option value="3">3★ and up</option><option value="4">4★ and up</option><option value="4.5">4.5★ and up</option></select>
      <select aria-label="Sort by" value={f.sort} onChange={set('sort')} className={sel}><option value="latest">Latest projects</option><option value="popular">Most popular</option><option value="rating">Highest rated</option><option value="fastest">Fastest delivery</option></select>
    </div>
  );

  return (
    <div>
      <div className="flex gap-2">
        <div className="relative flex-1"><Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-navy/40" /><input type="search" aria-label="Search projects" placeholder="Search e.g. e-commerce website, mobile application, dashboard…" value={f.q} onChange={(e) => setF((o) => ({ ...o, q: e.target.value, page: '1' }))} className={`${sel} !rounded-full !py-3.5 pl-11`} /></div>
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="inline-flex min-h-12 items-center gap-2 rounded-full border border-line bg-white px-5 text-sm font-semibold text-navy lg:hidden"><SlidersHorizontal size={16} />Filters</button>
      </div>
      <div className={`mt-4 ${open ? 'block' : 'hidden'} lg:block`}>{filters}</div>
      <div id="results" className="mt-6 flex flex-wrap items-center justify-between gap-3 scroll-mt-24">
        <p className="text-sm text-navy/60" role="status" aria-live="polite">{loading ? 'Searching…' : `${data.total} project${data.total === 1 ? '' : 's'}`}</p>
        {active && <button type="button" onClick={() => setF(EMPTY)} className="inline-flex items-center gap-1 text-sm font-semibold text-royal hover:text-electric"><X size={14} />Clear filters</button>}
      </div>
      {error ? <div role="alert" className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">{error} <button className="font-semibold underline" onClick={() => load(f)}>Retry</button></div>
        : loading && data.items.length === 0 ? <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3"><Skeleton /><Skeleton /><Skeleton /></div>
        : data.items.length === 0 ? <div className="mt-6 rounded-3xl border border-dashed border-line bg-white p-12 text-center"><p className="text-lg font-semibold text-navy">No projects match your search</p><p className="mt-1 text-navy/60">Try different keywords or clear the filters.</p></div>
        : <div className={`mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 transition-opacity ${loading ? 'opacity-60' : ''}`}>{data.items.map((p) => <ProjectCard key={p.id} p={p} level={2} />)}</div>}
      {pages > 1 && <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-2">
        <button disabled={data.page <= 1} onClick={() => go(data.page - 1)} className="rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold disabled:opacity-40">Previous</button>
        <span className="px-3 text-sm text-navy/60">Page {data.page} of {pages}</span>
        <button disabled={data.page >= pages} onClick={() => go(data.page + 1)} className="rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold disabled:opacity-40">Next</button></nav>}
    </div>
  );
}
