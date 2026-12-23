import { z } from 'zod';
import { admin, body, json } from '@/lib/api';
import { audit } from '@/lib/cms';
import { setSetting } from '@/lib/settings';
import { getAiConfig, getAiSettings } from '@/lib/assistant-data';
import { AI_SERVICE_KEYS } from '@/lib/assistant-config';

const line = z.string().trim().min(1).max(160);
const cur = z.string().trim().toUpperCase().length(3, 'Currency must be a 3-letter code');
const schema = z.object({
  config: z.object({
    services: z.record(z.enum(AI_SERVICE_KEYS), z.object({ enabled: z.boolean(), description: z.string().trim().min(2).max(200), features: z.array(line).min(1, 'Add at least one feature').max(20), extras: z.array(line).max(10), delivery_estimate: z.string().trim().max(80) })),
    budgets: z.array(z.object({ label: z.string().trim().min(1).max(60), min: z.number().min(0).nullable(), max: z.number().min(0).nullable(), currency: cur }).refine((b) => b.min == null || b.max == null || b.min <= b.max, { message: 'Minimum cannot exceed maximum', path: ['max'] })).max(12),
    currencies: z.array(cur).min(1).max(10),
  }),
  settings: z.object({ enabled: z.boolean(), name: z.string().trim().min(2).max(80), welcome: z.string().trim().min(2).max(400), personality: z.string().trim().max(300), language: z.enum(['auto', 'en', 'ur']), max_messages: z.number().int().min(10).max(300), escalation_keywords: z.string().trim().max(300), availability_note: z.string().trim().max(200), response_behavior: z.string().trim().max(500),
    suggested_prompts: z.array(z.string().trim().min(2).max(80)).max(6), position: z.enum(['right', 'left']), offline_message: z.string().trim().max(240),
    hours: z.object({ enabled: z.boolean(), utc_offset: z.number().int().min(-720).max(840), days: z.array(z.object({ closed: z.boolean(), open: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/), close: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/) }).refine((d) => d.closed || d.open < d.close, 'Opening time must be before closing time')).length(7) }) }),
});
export const GET = admin(async () => json({ config: await getAiConfig(), settings: await getAiSettings() }));
export const PUT = admin(async (req, { admin: me }) => { const d = await body(req, schema); await setSetting('ai_config', d.config); await setSetting('ai_assistant', d.settings); await audit(me.email, 'AI Chatbot Settings Changed', 'ai_settings', 'ai_assistant', undefined, { enabled: d.settings.enabled, position: d.settings.position, hours: d.settings.hours.enabled, prompts: d.settings.suggested_prompts.length }); return json({ ok: true }); });
