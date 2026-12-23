import { randomBytes } from 'crypto';
import { one, query } from './db';
import { getSetting } from './settings';
import { listLiveOffers, listPublishedPlans, LIVE_OFFER } from './pricing-data';
import { applyOffer, discountLabel, fmtMoney, BILLING_SUFFIX } from './pricing-math';
import { notifyAdmin, notifyClient } from './portal';
import { serviceTitle } from './constants';
import { AI_SERVICES, AiConfig, AiSettings, BudgetRange, DEFAULT_AI_CONFIG, DEFAULT_AI_SETTINGS, isOnline, STEPS, TIMELINES, TIMELINE_DAYS, BUSINESS_TYPES, isRomanUrdu } from './assistant-config';

export type Conv = { id: number; public_id: string; account_id: number | null; service: string | null; service_slug: string | null; status: string; mode: string; step: string; requirements: Req; recommended_plan_id: number | null; selected_plan_id: number | null; selected_offer_id: number | null; registration_id: number | null; lang: string; confusion: number; created_at: string; updated_at: string };
export type Req = { business?: string; features?: string[]; budget?: { label?: string; min?: number | null; max?: number | null; currency?: string; unsure?: boolean; custom?: number }; timeline?: string; extras?: Record<string, string>; _ei?: number; _edit?: boolean; _rejects?: number; _handover?: string; _custom_offer?: number; _quote?: boolean };

export const getAiSettings = async (): Promise<AiSettings> => getSetting('ai_assistant', DEFAULT_AI_SETTINGS);
export async function getAiConfig(): Promise<AiConfig> {
  const saved = await getSetting<Partial<AiConfig>>('ai_config', {});
  const services = { ...DEFAULT_AI_CONFIG.services };
  for (const k of Object.keys(services)) services[k] = { ...services[k], ...((saved.services as any)?.[k] ?? {}) };
  return { services, budgets: saved.budgets ?? DEFAULT_AI_CONFIG.budgets, currencies: saved.currencies?.length ? saved.currencies : DEFAULT_AI_CONFIG.currencies };
}
export const svcDef = (key: string | null) => AI_SERVICES.find((s) => s.key === key);

const COLS = `id, public_id, account_id, service, service_slug, status, mode, step, requirements, recommended_plan_id, selected_plan_id, selected_offer_id, registration_id, lang, confusion, created_at, updated_at`;
export const getConvByPublic = (pid: string) => one<Conv>(`SELECT ${COLS} FROM ai_conversations WHERE public_id=$1`, [pid]);
export const getConvById = (id: number) => one<Conv>(`SELECT ${COLS} FROM ai_conversations WHERE id=$1`, [id]);
export const newConv = (accountId: number | null, lang: string) => one<Conv>(`INSERT INTO ai_conversations(public_id, account_id, lang) VALUES ($1,$2,$3) RETURNING ${COLS}`, [randomBytes(24).toString('hex'), accountId, lang]) as Promise<Conv>;
export async function saveConv(c: Conv, patch: Partial<Pick<Conv, 'service' | 'service_slug' | 'status' | 'mode' | 'step' | 'requirements' | 'recommended_plan_id' | 'selected_plan_id' | 'selected_offer_id' | 'lang' | 'confusion' | 'account_id'>>) {
  const keys = Object.keys(patch); if (!keys.length) return;
  const sets = keys.map((k, i) => `${k}=$${i + 2}${k === 'requirements' ? '::jsonb' : ''}`).join(',');
  await query(`UPDATE ai_conversations SET ${sets}, updated_at=now() WHERE id=$1`, [c.id, ...keys.map((k) => (k === 'requirements' ? JSON.stringify((patch as any)[k]) : (patch as any)[k]))]);
  Object.assign(c, patch);
}
export const addMsg = (cid: number, sender: 'client' | 'assistant' | 'admin' | 'system', content: string, meta: object | null = null) =>
  query(`INSERT INTO ai_messages(conversation_id, sender, content, meta) VALUES ($1,$2,$3,$4)`, [cid, sender, content.slice(0, 4000), meta ? JSON.stringify(meta) : null]);

// ---------- retrieval (published / live records only) ----------
export type PlanCard = { id: number; name: string; tagline: string; service: string; priceText: string; finalText: string | null; custom: boolean; features: string[]; delivery_days: number | null; popular: boolean; maintenance: string; fit: string[]; offer: null | { id: number; title: string; description: string; label: string; ends_on: string | null; code: string | null; terms: string | null; discounted: boolean } };
export const priceText = (p: { price: number | null; currency: string; billing: string }) => `${fmtMoney(p.price, p.currency)}${p.price != null ? BILLING_SUFFIX[p.billing] ?? '' : ''}`;
export function planCard(p: any, offer: any | null, fit: string[] = []): PlanCard {
  const linked = !!(offer && offer.plan_id === p.id); const { final } = applyOffer(p.price, linked ? offer : null); const disc = linked && final !== p.price;
  return { id: p.id, name: p.name, tagline: p.tagline, service: serviceTitle(p.service_slug), priceText: priceText(p), finalText: disc ? priceText({ ...p, price: final }) : null, custom: p.price == null, features: p.features, delivery_days: p.delivery_days, popular: p.popular,
    maintenance: 'Maintenance details to be confirmed by our team.', fit,
    offer: offer ? { id: offer.id, title: offer.title, description: offer.description, label: discountLabel(offer), ends_on: offer.ends_on, code: offer.code, terms: offer.terms, discounted: disc } : null };
}
export const effectiveSlug = (c: Conv) => (c.service === 'ai-automation' && (c.requirements.features ?? []).length > 0 && (c.requirements.features ?? []).every((f) => /chatbot/i.test(f)) ? 'ai-chatbot-development' : c.service_slug);
const tok = (s: string) => new Set(s.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 3));

export async function recommend(c: Conv, limit = 3): Promise<PlanCard[]> {
  const slug = effectiveSlug(c); if (!slug) return [];
  const [plans, offers] = await Promise.all([listPublishedPlans(slug), listLiveOffers(slug)]);
  const r = c.requirements; const want = new Set((r.features ?? []).flatMap((f) => [...tok(f)])); const tDays = r.timeline ? TIMELINE_DAYS[r.timeline] : null;
  const scored = plans.map((p: any) => {
    let s = p.popular ? 0.5 : 0; const fit: string[] = []; const b = r.budget;
    if (b && !b.unsure && p.price != null) {
      const cur = b.currency; const hi = b.max ?? b.custom ?? null; const lo = b.min ?? null;
      if (cur && cur === p.currency && hi != null) { if (p.price <= hi && (lo == null || p.price >= lo)) { s += 3; fit.push('Within your budget'); } else if (p.price < (lo ?? 0)) { s += 2; fit.push('Below your budget range'); } else if (p.price > hi) { s -= 3; fit.push('Above your stated budget'); } }
      else if (cur && cur !== p.currency) fit.push(`Priced in ${p.currency}; your budget is in ${cur}`);
    }
    const hay = tok(p.features.join(' ') + ' ' + p.name + ' ' + p.tagline); let m = 0; want.forEach((w) => { if (hay.has(w)) m++; }); if (m) { s += Math.min(m, 4); fit.push(`Matches ${m} of your requested feature keywords`); }
    if (tDays && p.delivery_days) { if (p.delivery_days <= tDays) { s += 1; fit.push('Fits your timeline'); } else { s -= 1; fit.push(`Estimated ${p.delivery_days} days; longer than your timeline`); } }
    const offer = offers.find((o: any) => o.plan_id === p.id) ?? offers.find((o: any) => !o.plan_id && (!o.service_slug || o.service_slug === p.service_slug)) ?? null;
    return { s, card: planCard(p, offer, fit) };
  });
  return scored.sort((a, b) => b.s - a.s).slice(0, limit).map((x) => x.card);
}

export async function approvedCustomOffers(cid: number) {
  return query<any>(`SELECT id, title, description, price::float8 AS price, currency, delivery_days, to_char(valid_until,'YYYY-MM-DD') AS valid_until FROM ai_custom_offers WHERE conversation_id=$1 AND status='Approved' AND (valid_until IS NULL OR valid_until >= CURRENT_DATE) ORDER BY id DESC`, [cid]);
}

export const summaryLines = (c: Conv): [string, string][] => {
  const r = c.requirements; const b = r.budget; const d = svcDef(c.service);
  const budget = !b ? '—' : b.unsure ? 'Not sure yet' : b.label ?? (b.custom != null ? `${b.custom} ${b.currency}` : '—');
  return [['Service', d?.title ?? '—'], ['Business type', r.business ?? '—'], ['Required features', (r.features ?? []).join(', ') || '—'], ['Estimated budget', budget], ['Delivery timeline', r.timeline ?? '—'],
    ...Object.entries(r.extras ?? {}).map(([k, v]): [string, string] => [k, v])];
};
export const summaryText = (c: Conv) => summaryLines(c).map(([k, v]) => `${k}: ${v}`).join('\n');

// ---------- escalation ----------
export async function escalate(c: Conv, client: { id: number; name: string; email: string }, reason: string) {
  let esc: any;
  try { esc = await one(`INSERT INTO ai_escalations(conversation_id, account_id, reason) VALUES ($1,$2,$3) RETURNING id`, [c.id, client.id, reason.slice(0, 500)]); }
  catch (e: any) { if (e.code === '23505') return { id: null, existing: true }; throw e; }
  await saveConv(c, { status: 'escalated', account_id: client.id });
  const st = await getAiSettings(); const off = !isOnline(st.hours);
  await addMsg(c.id, 'system', 'Your requirements have been sent to our project manager. They will reply here and in your portal. Until then, nothing is confirmed.' + (off ? ' ' + st.offline_message : ''), { kind: 'handover' });
  await notifyAdmin('AI assistance request', `${client.name} (${client.email}) needs a human: ${reason}`, `/admin/ai/conversations?id=${c.id}`);
  await notifyClient(client.id, 'Project manager notified', 'Our project manager will review your requirements.', '/');
  return { id: esc.id as number, existing: false };
}
export { LIVE_OFFER, TIMELINES, BUSINESS_TYPES, isRomanUrdu, STEPS };
