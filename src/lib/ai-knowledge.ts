import { createHash } from 'crypto';
import { z } from 'zod';
import { cleanHtml } from './cms';
import { one, query } from './db';
import { getContent, getContact } from './settings';
import { listLiveOffers, listPublishedPlans } from './pricing-data';
import { discountLabel } from './pricing-math';
import { priceText } from './assistant-data';
import { serviceTitle } from './constants';

export const KINDS = ['service', 'pricing', 'offer', 'portfolio', 'review', 'faq', 'company', 'policy', 'custom', 'qa'] as const;
export const MANUAL_KINDS = ['policy', 'custom', 'qa'] as const;
type Rec = { source_key: string; kind: (typeof KINDS)[number]; title: string; content: string };
const clip = (s: string, n = 5500) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
const strip = (s: string) => s.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
const list = (label: string, v: any) => (Array.isArray(v) && v.length ? `${label}: ${v.join('; ')}.` : '');

/** Each collector reads only PUBLISHED / LIVE records, so the assistant can never learn from drafts or hidden items. */
const COLLECTORS: { name: string; run: () => Promise<Rec[]> }[] = [
  { name: 'services', run: async () => (await query<any>(`SELECT * FROM services WHERE visible AND ai_enabled ORDER BY sort_order`)).map((s) => ({
    source_key: `service:${s.slug}`, kind: 'service' as const, title: `Service: ${s.title}`,
    content: clip([s.description, s.category && `Category: ${s.category}.`, strip(s.long_description || ''), list('Features', s.features), list('Benefits', s.benefits), list('Technologies', s.technologies),
      s.delivery_timeline && `Typical delivery: ${s.delivery_timeline}.`, s.pricing_note && `Pricing note: ${s.pricing_note}`, s.ai_requirements && `What we need from the client: ${s.ai_requirements}`,
      ...(s.faq || []).map((f: any) => `Q: ${f.q} A: ${f.a}`)].filter(Boolean).join(' ')) })) },
  { name: 'pricing', run: async () => (await listPublishedPlans()).map((p: any) => ({
    source_key: `plan:${p.id}`, kind: 'pricing' as const, title: `Package: ${p.name} (${serviceTitle(p.service_slug)})`,
    content: clip([p.tagline, `Price: ${priceText(p)}.`, p.delivery_days ? `Estimated delivery: ${p.delivery_days} days.` : '', list('Includes', p.features)].filter(Boolean).join(' ')) })) },
  { name: 'offers', run: async () => (await listLiveOffers()).map((o: any) => ({
    source_key: `offer:${o.id}`, kind: 'offer' as const, title: `Offer: ${o.title}`,
    content: clip([o.description, `Discount: ${discountLabel(o)}.`, o.ends_on ? `Valid until ${o.ends_on}.` : '', o.terms && `Terms: ${o.terms}`].filter(Boolean).join(' ')) })) },
  { name: 'portfolio', run: async () => (await query<any>(`SELECT id,title,service_slug,description FROM portfolio WHERE published ORDER BY sort_order`)).map((p) => ({
    source_key: `portfolio:${p.id}`, kind: 'portfolio' as const, title: `Portfolio: ${p.title}`, content: clip(`${serviceTitle(p.service_slug)} project. ${p.description}`) })) },
  { name: 'reviews', run: async () => (await query<any>(`SELECT id,rating,title,body,display_name FROM showcase_reviews WHERE status='approved' AND published ORDER BY created_at DESC LIMIT 50`)).map((r) => ({
    source_key: `review:${r.id}`, kind: 'review' as const, title: `Client review: ${r.title}`, content: clip(`${r.display_name} rated ${r.rating}/5: ${r.body}`) })) },
  { name: 'faqs', run: async () => (await query<any>(`SELECT id,question,answer FROM faqs WHERE published ORDER BY sort_order`)).map((f) => ({
    source_key: `faq:${f.id}`, kind: 'faq' as const, title: f.question, content: clip(f.answer) })) },
  { name: 'company', run: async () => {
    const [c, k] = await Promise.all([getContent(), getContact()]); const out: Rec[] = [];
    out.push({ source_key: 'company:about', kind: 'company', title: 'About QEVANTRIVO', content: clip(`${c.about_heading}. ${c.about_body}`) });
    const contact = [k.email && `Email: ${k.email}`, k.phone && `Phone: ${k.phone}`, k.whatsapp && `WhatsApp: ${k.whatsapp}`, k.address && `Address: ${k.address}`].filter(Boolean);
    if (contact.length) out.push({ source_key: 'company:contact', kind: 'company', title: 'Contact details', content: contact.join('. ') + '.' });
    return out; } },
];

const hash = (r: Rec) => createHash('sha256').update(r.title + '\n' + r.content).digest('hex').slice(0, 32);
let running: Promise<any> | null = null;

/** Syncs auto records from live site data. Failures per source are recorded; a failed source never deletes its existing records. */
export function syncKnowledge(trigger: 'manual' | 'auto' | 'rebuild' = 'manual', adminEmail: string | null = null) {
  if (running) return running;
  running = doSync(trigger, adminEmail).finally(() => { running = null; });
  return running;
}
async function doSync(trigger: string, adminEmail: string | null) {
  const log = await one<{ id: number }>(`INSERT INTO ai_sync_log(trigger, admin_email) VALUES ($1,$2) RETURNING id`, [trigger, adminEmail]);
  let added = 0, updated = 0, removed = 0, failed = 0; const details: any[] = [];
  try {
    if (trigger === 'rebuild') { const r = await query(`DELETE FROM ai_knowledge WHERE auto RETURNING id`); removed += r.length; }
    for (const col of COLLECTORS) {
      try {
        const recs = await col.run(); const keep: string[] = []; let a = 0, u = 0, f = 0;
        for (const r of recs) {
          try {
            keep.push(r.source_key); const h = hash(r);
            const ex = await one<any>('SELECT id, content_hash FROM ai_knowledge WHERE source_key=$1', [r.source_key]);
            if (!ex) { await query(`INSERT INTO ai_knowledge(kind,source_key,title,content,auto,content_hash,synced_at) VALUES ($1,$2,$3,$4,true,$5,now())`, [r.kind, r.source_key, r.title.slice(0, 200), r.content, h]); a++; }
            else if (ex.content_hash !== h) { await query(`UPDATE ai_knowledge SET title=$2, content=$3, content_hash=$4, updated_at=now(), synced_at=now() WHERE id=$1`, [ex.id, r.title.slice(0, 200), r.content, h]); u++; }
            else await query(`UPDATE ai_knowledge SET synced_at=now() WHERE id=$1`, [ex.id]);
          } catch (e: any) { f++; details.push({ source: col.name, key: r.source_key, error: String(e.message).slice(0, 160) }); }
        }
        const prefixes = col.name === 'pricing' ? ['plan:'] : col.name === 'offers' ? ['offer:'] : col.name === 'services' ? ['service:'] : col.name === 'portfolio' ? ['portfolio:'] : col.name === 'reviews' ? ['review:'] : col.name === 'faqs' ? ['faq:'] : ['company:'];
        const gone = await query<any>(`DELETE FROM ai_knowledge WHERE auto AND source_key LIKE $1 AND NOT (source_key = ANY($2::text[])) RETURNING id`, [prefixes[0] + '%', keep]);
        added += a; updated += u; removed += gone.length; failed += f; details.push({ source: col.name, found: recs.length, added: a, updated: u, removed: gone.length, failed: f });
      } catch (e: any) { failed++; details.push({ source: col.name, error: String(e.message).slice(0, 200) }); }
    }
  } catch (e: any) { failed++; details.push({ error: String(e.message).slice(0, 200) }); }
  const status = failed === 0 ? 'ok' : details.some((d) => d.found != null) ? 'partial' : 'failed';
  await query(`UPDATE ai_sync_log SET finished_at=now(), status=$2, added=$3, updated=$4, removed=$5, failed=$6, details=$7::jsonb WHERE id=$1`, [log!.id, status, added, updated, removed, failed, JSON.stringify(details)]);
  return { id: log!.id, status, added, updated, removed, failed, details };
}

let timer: ReturnType<typeof setTimeout> | null = null;
/** Debounced background sync after any admin change, so new/updated/unpublished content reaches the assistant quickly. */
export function scheduleKnowledgeSync() {
  if (timer) return; timer = setTimeout(() => { timer = null; syncKnowledge('auto').catch(() => {}); }, 4000);
}

const TOK = (s: string) => Array.from(new Set(s.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !STOPW.has(w)))).slice(0, 12);
const STOPW = new Set(['the', 'and', 'you', 'your', 'are', 'for', 'can', 'what', 'how', 'does', 'with', 'about', 'have', 'this', 'that', 'will', 'tell', 'much', 'kya', 'hai', 'hain', 'ka', 'ki', 'ke', 'aap', 'mujhe', 'please']);
export type Hit = { id: number; kind: string; title: string; content: string; rank: number };
/** Full-text retrieval over ENABLED records only. Returns nothing when there is no real match. */
export async function searchKnowledge(q: string, limit = 4): Promise<Hit[]> {
  const t = TOK(q); if (!t.length) return [];
  const ts = t.map((w) => `${w}:*`).join(' | ');
  const rows = await query<Hit>(`SELECT id, kind, title, content, ts_rank(tsv, to_tsquery('simple',$1))::float AS rank FROM ai_knowledge WHERE enabled AND tsv @@ to_tsquery('simple',$1) ORDER BY rank DESC, id LIMIT $2`, [ts, limit]);
  return rows;
}
export const STRONG_RANK = 0.06;

const plain = (s: string) => cleanHtml(s).replace(/<[^>]*>/g, '').trim();
export const entrySchema = z.object({
  kind: z.enum(MANUAL_KINDS), title: z.string().trim().min(2).max(200).transform(plain), content: z.string().trim().min(2).max(6000).transform(plain), enabled: z.boolean().default(true),
});
