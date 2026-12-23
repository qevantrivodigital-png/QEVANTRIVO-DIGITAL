import { z } from 'zod';
import { searchKnowledge, STRONG_RANK } from './ai-knowledge';
import { query } from './db';
import { listLiveOffers, listPublishedPlans } from './pricing-data';
import { discountLabel } from './pricing-math';
import { getPublicData } from './public-data';
import { AI_SERVICES, BUSINESS_TYPES, STEP_LABEL, STEPS, TIMELINES, AiConfig, AiSettings } from './assistant-config';
import { Conv, PlanCard, Req, addMsg, approvedCustomOffers, effectiveSlug, getAiConfig, getAiSettings, planCard, priceText, recommend, saveConv, summaryLines, svcDef } from './assistant-data';
import { serviceTitle } from './constants';

export const actionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('start'), service: z.string().max(40) }),
  z.object({ type: z.literal('answer'), value: z.string().trim().min(1).max(300).optional(), values: z.array(z.string().trim().min(1).max(200)).max(20).optional(), budget: z.object({ label: z.string().max(120).optional(), custom: z.number().positive().max(1e12).optional(), currency: z.string().length(3).optional(), unsure: z.boolean().optional() }).optional() }),
  z.object({ type: z.literal('text'), text: z.string().trim().min(1).max(1000), selected: z.array(z.string().trim().max(200)).max(20).optional() }),
  z.object({ type: z.literal('edit'), step: z.enum(STEPS) }),
  z.object({ type: z.literal('confirm') }),
  z.object({ type: z.literal('select_plan'), plan_id: z.number().int().positive(), offer_id: z.number().int().positive().optional() }),
  z.object({ type: z.literal('select_custom_offer'), id: z.number().int().positive() }),
  z.object({ type: z.literal('quote') }),
  z.object({ type: z.literal('other_options') }),
  z.object({ type: z.literal('ask_handover'), reason: z.string().max(200).optional() }),
  z.object({ type: z.literal('decline_handover') }),
  z.object({ type: z.literal('confirm_handover') }),
  z.object({ type: z.literal('reset') }),
]);
export type Action = z.infer<typeof actionSchema>;
export type Ctx = { client: { id: number; name: string; email: string } | null; settings: AiSettings; cfg: AiConfig };
export type Result = { handover?: 'confirm' | 'need_login'; confirmHandover?: boolean };

const T = (ur: boolean, en: string, ro: string) => (ur ? ro : en);
const nextStep = (c: Conv, cfg: AiConfig): string => {
  const order = ['business', 'features', 'budget', 'timeline', 'extras', 'confirm'];
  return order[Math.max(0, order.indexOf(c.step)) + 1] ?? 'confirm';
};
const extrasOf = (c: Conv, cfg: AiConfig) => (cfg.services[c.service ?? '']?.extras ?? []);

/** Interactive controls for the current state (computed, never stored). */
export async function promptFor(c: Conv, ctx: Ctx) {
  const { cfg } = ctx; const r = c.requirements; const ur = c.lang === 'ur';
  if (c.registration_id) return { kind: 'done' };
  if (c.status === 'escalated' || c.status === 'resolved') return { kind: 'locked' };
  if (r._handover) return { kind: 'handover', reason: r._handover, needLogin: !ctx.client };
  switch (c.step) {
    case 'service': return { kind: 'cards', services: AI_SERVICES.filter((s) => cfg.services[s.key]?.enabled).map((s) => ({ key: s.key, title: s.title, icon: s.icon, description: cfg.services[s.key].description })) };
    case 'business': return { kind: 'single', text: T(ur, 'What type of business do you operate?', 'Aap kis qism ka business chalate hain?'), options: BUSINESS_TYPES, custom: true };
    case 'features': return { kind: 'multi', text: T(ur, 'What would you like to build? Select all that apply.', 'Aap kya banwana chahte hain? Jo bhi chahiye select karein.'), options: cfg.services[c.service ?? '']?.features ?? [], selected: r.features ?? [], custom: true };
    case 'budget': return { kind: 'budget', text: T(ur, 'What is your estimated project budget?', 'Aap ka andaazan budget kitna hai?'), ranges: cfg.budgets, currencies: cfg.currencies };
    case 'timeline': return { kind: 'single', text: T(ur, 'When would you like your project completed?', 'Project kab tak mukammal chahiye?'), options: TIMELINES, custom: false };
    case 'extras': { const q = extrasOf(c, cfg)[r._ei ?? 0]; return q ? { kind: 'single', text: q, options: ['Yes', 'No', 'Not sure'], custom: true } : { kind: 'none' }; }
    case 'confirm': return { kind: 'confirm', text: T(ur, 'Does everything look correct?', 'Kya sab theek hai?'), summary: summaryLines(c) };
    case 'plan': case 'ready': return { kind: 'plan' };
    default: return { kind: 'none' };
  }
}

async function planStage(c: Conv, ctx: Ctx, intro?: string) {
  const ur = c.lang === 'ur'; const cards = await recommend(c, 2);
  const custom = await approvedCustomOffers(c.id);
  await saveConv(c, { step: 'plan', recommended_plan_id: cards[0]?.id ?? null });
  if (!cards.length) { await addMsg(c.id, 'assistant', T(ur, "I couldn't find a published package for this service yet, so I can't quote an official price. I can request a custom quote from our team.", 'Is service ka koi published package abhi maujood nahi, is liye main official qeemat nahi bata sakta. Main team se custom quote mangwa sakta hoon.'), { kind: 'no_plans' }); return; }
  await addMsg(c.id, 'assistant', intro ?? T(ur, `Based on your requirements, ${cards[0].name} looks like a suitable option.${cards.some((x) => x.offer) ? ' One of these currently has an available offer.' : ''} All prices below come straight from our official pricing.`, `Aap ki requirements ke mutabiq ${cards[0].name} munasib lagta hai. Neeche tamam qeematein hamari official pricing se hain.`), { kind: 'plans', cards, custom: custom.length });
}

async function startEscalationAsk(c: Conv, ctx: Ctx, reason: string) {
  const ur = c.lang === 'ur'; const r = { ...c.requirements, _handover: reason.slice(0, 200) };
  await saveConv(c, { requirements: r });
  await addMsg(c.id, 'assistant', T(ur, 'Would you like our project manager to review your requirements?', 'Kya aap chahte hain ke hamara project manager aap ki requirements dekhe?'), { kind: 'handover_ask' });
}

// ---------- free-text intelligence (grounded in published records) ----------
const RX = {
  human: /\b(human|real person|manager|admin|agent|representative|insan|banda|bande se|baat karni|baat karna|call me)\b/i,
  custom: /\b(custom (offer|quote|price|pricing)|special price|negotiat|discount me|kam kar|less price)\b/i,
  confused: /\b(confus|don'?t know|do not know|not sure|which (one|package|plan)|samajh nahi|samajh ni|pata nahi|kaun sa|konsa)\b/i,
  offers: /\b(offer|offers|discount|deal|deals|promo|promotion|sale)\b/i,
  price: /\b(price|prices|pricing|cost|costs|how much|package|packages|plan|plans|qeemat|kitna|kitne|kitni|rate)\b/i,
  services: /\b(services?|what do you (do|offer)|kya karte|kya services)\b/i,
  reviews: /\b(review|reviews|testimonial|feedback|client say|ratings?)\b/i,
};
const STOP = new Set(['what', 'that', 'this', 'with', 'have', 'your', 'about', 'does', 'will', 'from', 'when', 'where', 'which', 'there', 'their', 'would', 'could', 'should']);
const toks = (s: string) => s.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 3 && !STOP.has(w));

async function llm(system: string, context: string, history: { role: 'user' | 'assistant'; content: string }[]): Promise<string | null> {
  const key = process.env.ANTHROPIC_API_KEY; if (!key) return null;
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 9000);
  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', signal: ctl.signal, headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model: process.env.AI_MODEL || 'claude-sonnet-5-5', max_tokens: 450, system: `${system}\n\nQEVANTRIVO RECORDS (the only source of truth):\n${context}`, messages: history }) });
    if (!res.ok) return null; const j: any = await res.json(); const out = j?.content?.[0]?.text as string | undefined;
    if (!out) return null;
    // Guard: any figure of 2+ digits in the reply must appear in the records, otherwise discard it.
    const nums = out.match(/\d[\d,.]*\d/g) ?? []; if (nums.some((n) => !context.replace(/,/g, '').includes(n.replace(/,/g, '')))) return null;
    return out.trim();
  } catch { return null; } finally { clearTimeout(t); }
}

async function ground(c: Conv, text: string) {
  const slug = effectiveSlug(c) ?? undefined;
  const [plans, offers, pub, revs] = await Promise.all([
    listPublishedPlans(slug), listLiveOffers(slug), getPublicData(),
    query<any>(`SELECT rating, title, left(body,220) AS body, display_name FROM showcase_reviews WHERE status='approved' AND published ORDER BY created_at DESC LIMIT 3`).catch(() => []),
  ]);
  const q = new Set(toks(text));
  const faq = pub.faqs.map((f: any) => ({ f, s: toks(f.question + ' ' + f.answer).filter((w) => q.has(w)).length })).sort((a: any, b: any) => b.s - a.s)[0];
  return { plans, offers, services: pub.services, reviews: revs, faq: faq && faq.s >= 2 ? faq.f : null };
}

async function answerText(c: Conv, text: string, ctx: Ctx): Promise<{ reply: string; meta?: object; handover?: string } | null> {
  const ur = c.lang === 'ur'; const kw = ctx.settings.escalation_keywords.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
  const lower = text.toLowerCase();
  if (RX.human.test(text) || kw.some((k) => lower.includes(k))) return { reply: '', handover: 'Client asked to speak with a person' };
  if (RX.custom.test(text)) return { reply: '', handover: 'Client requested a custom offer or quote' };
  const g = await ground(c, text);
  if (RX.confused.test(text)) {
    const n = c.confusion + 1; await saveConv(c, { confusion: n });
    if (n >= 3) return { reply: '', handover: 'Client repeatedly unsure which option fits' };
    const cards = c.service ? await recommend(c, 2) : [];
    if (cards.length) return { reply: T(ur, "No problem! Let me simplify things for you. Based on what you've told me, I can suggest these options:", 'Koi masla nahi! Main aasan kar deta hoon. Ab tak ki maloomat ke mutabiq ye options munasib hain:'), meta: { kind: 'plans', cards } };
    return { reply: T(ur, "No problem! We build websites and stores, mobile apps, dashboards and custom software, and AI automation. Pick the closest one below and I'll narrow it down for you.", 'Koi masla nahi! Hum websites, stores, mobile apps, dashboards, custom software aur AI automation banate hain. Neeche se qareeb tareen chun lein, baqi main sambhal lunga.') };
  }
  if (RX.offers.test(text)) {
    if (!g.offers.length) return { reply: T(ur, 'There are no active offers right now. I can show you our packages, or ask our team about a custom quote.', 'Abhi koi active offer nahi hai. Main packages dikha sakta hoon ya team se custom quote ke liye pooch sakta hoon.') };
    return { reply: T(ur, 'These offers are currently available:', 'Ye offers abhi available hain:') + '\n' + g.offers.slice(0, 5).map((o: any) => `• ${o.title} (${discountLabel(o)}${o.ends_on ? `, valid until ${o.ends_on}` : ''})${o.terms ? ` — ${o.terms}` : ''}`).join('\n') };
  }
  if (RX.price.test(text)) {
    if (c.service) { const cards = await recommend(c, 3); if (cards.length) return { reply: T(ur, 'Here are our official packages for your service:', 'Aap ki service ke official packages ye hain:'), meta: { kind: 'plans', cards } }; }
    if (!g.plans.length) return { reply: T(ur, "Pricing isn't published yet, so I can't quote a number. Our team can prepare a custom quote for you.", 'Pricing abhi publish nahi hui, is liye main qeemat nahi bata sakta. Team custom quote bana sakti hai.') };
    return { reply: T(ur, 'Published packages:', 'Published packages:') + '\n' + g.plans.slice(0, 8).map((p: any) => `• ${serviceTitle(p.service_slug)} — ${p.name}: ${priceText(p)}`).join('\n') };
  }
  if (RX.reviews.test(text)) {
    if (!g.reviews.length) return { reply: T(ur, 'There are no published client reviews yet.', 'Abhi koi published client review mojood nahi.') };
    return { reply: g.reviews.map((r: any) => `★${r.rating} “${r.title}” — ${r.display_name}`).join('\n') };
  }
  if (g.faq) return { reply: g.faq.answer };
  if (RX.services.test(text)) return { reply: 'QEVANTRIVO: ' + g.services.map((s: any) => s.title).join(', ') + '.' };
  // Admin-managed knowledge (synced from published site content + manual entries). Enabled records only; real matches only.
  const isQuestion = /\?/.test(text) || /^\s*(what|how|do|does|can|is|are|which|why|when|who|kya|kaise|kitna|kitni|kaun)\b/i.test(text) || ['service', 'ready', 'plan', 'confirm'].includes(c.step);
  const kn = isQuestion ? await searchKnowledge(text, 4) : [];
  if (kn.length && kn[0].rank >= STRONG_RANK && !(process.env.ANTHROPIC_API_KEY)) return { reply: kn[0].content.slice(0, 700), meta: { kind: 'knowledge', source: kn[0].title } };
  // Optional LLM, strictly grounded; falls back to null (caller handles) when no key or when the reply cites unknown figures.
  const context = JSON.stringify({ services: g.services.map((s: any) => ({ title: s.title, description: s.description })), packages: g.plans.map((p: any) => ({ name: p.name, service: serviceTitle(p.service_slug), price: priceText(p), delivery_days: p.delivery_days, features: p.features })), offers: g.offers.map((o: any) => ({ title: o.title, discount: discountLabel(o), ends_on: o.ends_on, terms: o.terms })), faqs: g.faq ? [g.faq] : [], knowledge: kn.map((k) => ({ title: k.title, content: k.content.slice(0, 900) })) });
  const hist = (await query<any>(`SELECT sender, content FROM ai_messages WHERE conversation_id=$1 AND sender IN ('client','assistant') ORDER BY id DESC LIMIT 8`, [c.id])).reverse().map((m: any) => ({ role: m.sender === 'client' ? 'user' as const : 'assistant' as const, content: m.content }));
  const out = await llm(`You are ${ctx.settings.name}, a consultant for the agency QEVANTRIVO. Personality: ${ctx.settings.personality}. ${ctx.settings.response_behavior} Never invent services, prices, discounts, offers, timelines or reviews. Never promise custom pricing. Reply in the client's language (English or Roman Urdu). Be concise (max 4 sentences).`, context, [...hist, { role: 'user', content: text }]);
  if (out) return { reply: out };
  return kn.length && kn[0].rank >= STRONG_RANK ? { reply: kn[0].content.slice(0, 700), meta: { kind: 'knowledge', source: kn[0].title } } : null;
}

// ---------- state machine ----------
const labelOf = (a: Action) => (a.type === 'answer' ? a.values?.join(', ') ?? a.value ?? a.budget?.label ?? (a.budget?.unsure ? 'Not sure yet' : a.budget?.custom ? `${a.budget.custom} ${a.budget.currency}` : '') : '');

export async function applyAction(c: Conv, a: Action, ctx: Ctx): Promise<Result> {
  const { cfg } = ctx; const ur = c.lang === 'ur'; const r: Req = { ...c.requirements };
  if (a.type === 'decline_handover') { delete r._handover; await saveConv(c, { requirements: r }); await addMsg(c.id, 'client', 'No, thanks'); await addMsg(c.id, 'assistant', T(ur, 'No problem, we can continue.', 'Theek hai, hum aage barhte hain.')); return {}; }
  if (a.type === 'ask_handover') { await addMsg(c.id, 'client', 'I would like to speak with a person'); await startEscalationAsk(c, ctx, a.reason ?? 'Client asked for human assistance'); return {}; }
  if (a.type === 'start') {
    const d = svcDef(a.service); if (!d || !cfg.services[d.key]?.enabled) { await addMsg(c.id, 'assistant', 'That service is not available right now.'); return {}; }
    await saveConv(c, { service: d.key, service_slug: d.slug, step: 'business', requirements: {} });
    await addMsg(c.id, 'client', d.title);
    const est = cfg.services[d.key].delivery_estimate;
    await addMsg(c.id, 'assistant', T(ur, `Great choice! ${cfg.services[d.key].description}${est ? ` Typical delivery: ${est}.` : ''} Let me ask a few quick questions to find the right fit.`, `Behtareen intikhab! ${cfg.services[d.key].description} Chand sawal poochta hoon taake sahi option mil sake.`)); return {};
  }
  if (a.type === 'edit') {
    if (a.step === 'service') { await saveConv(c, { step: 'service', service: null, service_slug: null, requirements: {} }); await addMsg(c.id, 'assistant', T(ur, 'Sure, pick the service again.', 'Zaroor, service dobara chunein.')); return {}; }
    r._edit = true; if (a.step === 'extras') r._ei = 0; await saveConv(c, { step: a.step, requirements: r }); await addMsg(c.id, 'assistant', T(ur, `Sure, let's update: ${STEP_LABEL[a.step]}.`, `Theek hai, ${STEP_LABEL[a.step]} update karte hain.`)); return {};
  }
  if (a.type === 'other_options') {
    r._rejects = (r._rejects ?? 0) + 1; await saveConv(c, { requirements: r }); await addMsg(c.id, 'client', 'Show me other options');
    if (r._rejects >= 2) { await addMsg(c.id, 'assistant', T(ur, "I understand none of these feel perfect.", 'Samajh gaya, in mein se koi bilkul perfect nahi lag raha.')); await startEscalationAsk(c, ctx, 'Client rejected multiple recommendations'); return {}; }
    const all = await recommend(c, 6); const seen = c.recommended_plan_id; const rest = all.filter((x) => x.id !== seen);
    await addMsg(c.id, 'assistant', rest.length ? T(ur, 'Here are the other published options:', 'Baqi published options ye hain:') : T(ur, "That's every published package for this service. I can request a custom quote from our team.", 'Is service ke saare published packages yehi hain. Main team se custom quote mangwa sakta hoon.'), rest.length ? { kind: 'plans', cards: rest } : null); return {};
  }
  if (a.type === 'quote') {
    await addMsg(c.id, 'client', 'Request a custom quote'); r._quote = true; await saveConv(c, { requirements: r });
    await startEscalationAsk(c, ctx, 'Client requested a custom quote'); return {};
  }
  if (a.type === 'select_plan') {
    const plans = await listPublishedPlans(effectiveSlug(c) ?? undefined); const p = plans.find((x: any) => x.id === a.plan_id);
    if (!p) { await addMsg(c.id, 'assistant', T(ur, 'That package is no longer available.', 'Ye package ab available nahi.')); return {}; }
    const offers = await listLiveOffers(p.service_slug); const o = a.offer_id ? offers.find((x: any) => x.id === a.offer_id && (!x.plan_id || x.plan_id === p.id)) : null;
    if (a.offer_id && !o) { await addMsg(c.id, 'assistant', T(ur, 'That offer has expired or does not apply to this package.', 'Ye offer khatam ho chuka hai ya is package par lagu nahi.')); return {}; }
    delete r._custom_offer; delete r._quote; await saveConv(c, { selected_plan_id: p.id, selected_offer_id: o?.id ?? null, step: 'ready', requirements: r });
    await addMsg(c.id, 'client', `Select ${p.name}`);
    await addMsg(c.id, 'assistant', T(ur, 'Your Project Plan Is Ready! Review it below and register when you are happy.', 'Aap ka Project Plan tayyar hai! Neeche dekh kar register karein.'), { kind: 'ready', cards: [planCard(p, o ?? null)] }); return {};
  }
  if (a.type === 'select_custom_offer') {
    const offers = await approvedCustomOffers(c.id); const o = offers.find((x: any) => x.id === a.id);
    if (!o) { await addMsg(c.id, 'assistant', T(ur, 'That custom offer is not available.', 'Ye custom offer available nahi.')); return {}; }
    r._custom_offer = o.id; await saveConv(c, { selected_plan_id: null, selected_offer_id: null, step: 'ready', requirements: r });
    await addMsg(c.id, 'client', `Select custom offer: ${o.title}`); await addMsg(c.id, 'assistant', T(ur, 'Your Project Plan Is Ready!', 'Aap ka Project Plan tayyar hai!'), { kind: 'ready_custom', custom: [o] }); return {};
  }
  if (a.type === 'confirm') { await addMsg(c.id, 'client', 'Yes, everything is correct'); await planStage(c, ctx); return {}; }
  if (a.type === 'confirm_handover' || a.type === 'reset') return {};
  // 'answer' or 'text'
  let handledStep = false;
  if (a.type === 'text') {
    await addMsg(c.id, 'client', a.text);
    const ans = await answerText(c, a.text, ctx);
    if (ans?.handover) { await startEscalationAsk(c, ctx, ans.handover); return {}; }
    if (ans) { await addMsg(c.id, 'assistant', ans.reply, ans.meta ?? null); return {}; }
    // No intent matched: treat as a custom answer when the current step accepts free text.
    if (c.step === 'business') { r.business = a.text.slice(0, 120); handledStep = true; }
    else if (c.step === 'features') { r.features = [...new Set([...(a.selected ?? r.features ?? []), a.text.slice(0, 160)])]; handledStep = true; }
    else if (c.step === 'extras') { const q = extrasOf(c, cfg)[r._ei ?? 0]; if (q) { r.extras = { ...(r.extras ?? {}), [q]: a.text.slice(0, 200) }; handledStep = true; } }
    else if (c.step === 'budget') { await addMsg(c.id, 'assistant', T(ur, 'Please choose a range, or enter your amount and currency using the budget selector below.', 'Barah-e-karam range chunein, ya neeche amount aur currency select karke likhein.')); return {}; }
    if (!handledStep) { await addMsg(c.id, 'assistant', c.service ? T(ur, "I'm not sure I can answer that from our records — I'd rather not guess. Our team can confirm it; or tap an option below to continue.", 'Ye mere records mein nahi, is liye andaza nahi lagaunga. Team confirm kar sakti hai; ya neeche se option chunein.') : T(ur, 'Tell me what you want to build, or pick a service below.', 'Batayein kya banwana hai, ya neeche se service chunein.')); return {}; }
  } else {
    await addMsg(c.id, 'client', labelOf(a));
    if (c.step === 'business' && a.value) r.business = a.value;
    else if (c.step === 'features') { const vals = (a.values ?? []).filter(Boolean); if (!vals.length) { await addMsg(c.id, 'assistant', T(ur, 'Please select at least one feature, or type your own.', 'Kam az kam aik feature chunein ya khud likhein.')); return {}; } r.features = vals; }
    else if (c.step === 'budget') {
      const b = a.budget; if (!b) return {};
      if (b.unsure) r.budget = { unsure: true };
      else if (b.label) { const rng = cfg.budgets.find((x) => x.label === b.label); if (!rng) { await addMsg(c.id, 'assistant', 'That budget range is not available.'); return {}; } r.budget = { label: rng.label, min: rng.min, max: rng.max, currency: rng.currency }; }
      else if (b.custom && b.currency && cfg.currencies.includes(b.currency.toUpperCase())) r.budget = { custom: b.custom, currency: b.currency.toUpperCase(), label: `${b.custom} ${b.currency.toUpperCase()}` };
      else { await addMsg(c.id, 'assistant', T(ur, 'Please choose a currency for a custom budget.', 'Custom budget ke liye currency chunein.')); return {}; }
    }
    else if (c.step === 'timeline' && a.value && TIMELINES.includes(a.value)) r.timeline = a.value;
    else if (c.step === 'extras') { const q = extrasOf(c, cfg)[r._ei ?? 0]; if (q && a.value) r.extras = { ...(r.extras ?? {}), [q]: a.value }; }
    else return {};
  }
  // advance
  if (c.step === 'extras') {
    const i = (r._ei ?? 0) + 1; if (i < extrasOf(c, cfg).length) { r._ei = i; await saveConv(c, { requirements: r }); return {}; }
    delete r._ei;
  }
  const nxt = r._edit ? 'confirm' : nextStep(c, cfg); delete r._edit;
  let step = nxt; if (step === 'extras' && !extrasOf(c, cfg).length) step = 'confirm'; if (step === 'extras') r._ei = 0;
  await saveConv(c, { step, requirements: r });
  if (step === 'confirm') await addMsg(c.id, 'assistant', T(ur, "Here's a summary of your requirements.", 'Aap ki requirements ka khulasa ye hai.'), { kind: 'summary' });
  return {};
}

export async function buildView(c: Conv, ctx: Ctx, forAdmin = false) {
  const msgs = await query<any>(`SELECT id, sender, content, meta, created_at FROM ai_messages WHERE conversation_id=$1 ORDER BY id`, [c.id]);
  const steps = ['service', 'business', 'features', 'budget', 'timeline', 'extras', 'confirm', 'plan', 'ready'];
  const reg = c.registration_id ? await query<any>('SELECT reference, status FROM plan_registrations WHERE id=$1', [c.registration_id]) : [];
  const custom = await approvedCustomOffers(c.id);
  const esc = await query<any>(`SELECT status, admin_response FROM ai_escalations WHERE conversation_id=$1 ORDER BY id DESC LIMIT 1`, [c.id]);
  return {
    status: c.status, mode: c.mode, step: c.step, progress: { index: Math.max(0, steps.indexOf(c.step)), total: steps.length, labels: steps.map((s) => STEP_LABEL[s]) },
    messages: msgs.map((m) => ({ id: m.id, sender: m.sender, content: m.content, meta: m.meta, at: m.created_at })),
    prompt: await promptFor(c, ctx), summary: c.step === 'confirm' || c.step === 'plan' || c.step === 'ready' ? summaryLines(c) : null,
    selectedPlanId: c.selected_plan_id, selectedOfferId: c.selected_offer_id, customOffers: custom, customSelected: c.requirements._custom_offer ?? null,
    registration: reg[0] ? { reference: reg[0].reference, status: reg[0].status } : null, escalation: esc[0] ? { status: esc[0].status } : null,
    signedIn: !!ctx.client, userName: ctx.client?.name ?? null,
  };
}
export { getAiConfig, getAiSettings };
