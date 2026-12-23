import { NextRequest } from 'next/server';
import { body, fail, handleError, json } from '@/lib/api';
import { checkOrigin } from '@/lib/account-api';
import { getClient } from '@/lib/client-auth';
import { addMsg, escalate, getAiConfig, getAiSettings, saveConv } from '@/lib/assistant-data';
import { actionSchema, applyAction, buildView } from '@/lib/assistant-engine';
import { resolveConv, clientIp, setAiCookie } from '@/lib/assistant-session';
import { isRomanUrdu } from '@/lib/assistant-config';
import { hit } from '@/lib/ratelimit';
import { notifyAdmin } from '@/lib/portal';
import { newConv } from '@/lib/assistant-data';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';
export async function POST(req: NextRequest) {
  try {
    if (!checkOrigin(req)) return fail('Bad origin', 403);
    const [client, settings, cfg] = await Promise.all([getClient(), getAiSettings(), getAiConfig()]);
    if (!settings.enabled) return fail('The assistant is currently unavailable.', 403);
    const a = await body(req, actionSchema);
    const ip = await clientIp();
    if (!(await hit(`aiip:${ip}`, 120, 3600)).allowed) return fail('Too many messages. Please try again later.', 429);
    const ctx = { client, settings, cfg };
    const lang0 = a.type === 'text' && isRomanUrdu(a.text) ? 'ur' : 'en';
    let conv = await resolveConv(client, a.type !== 'reset', lang0);
    if (a.type === 'reset') { conv = await newConv(client?.id ?? null, 'en'); await setAiCookie(conv.public_id); }
    if (!conv) return fail('No conversation', 404);
    if (conv.registration_id && a.type !== 'reset') return json({ view: await buildView(conv, ctx) });
    if (a.type === 'start' && !(await hit(`aistart:${ip}`, 30, 3600)).allowed) return fail('Too many new conversations. Please try again later.', 429);
    if (!(await hit(`aimsg:${conv.id}`, 80, 3600)).allowed) return fail('Too many messages. Please try again later.', 429);
    if (settings.language !== 'auto' && conv.lang !== settings.language) await saveConv(conv, { lang: settings.language });
    else if (settings.language === 'auto' && a.type === 'text' && lang0 === 'ur' && conv.lang !== 'ur') await saveConv(conv, { lang: 'ur' });

    const humanHandling = conv.status === 'escalated' || conv.mode === 'admin';
    if (conv.status === 'resolved' && a.type !== 'reset') return json({ view: await buildView(conv, ctx) });
    if (humanHandling) {
      // A person is handling this conversation: store the client's message for them; the AI stays silent.
      if (a.type === 'text') {
        const last = await query<any>(`SELECT sender FROM ai_messages WHERE conversation_id=$1 ORDER BY id DESC LIMIT 1`, [conv.id]);
        await addMsg(conv.id, 'client', a.text);
        if (last[0]?.sender !== 'client') await notifyAdmin('Client replied in AI conversation', a.text.slice(0, 120), `/admin/ai/conversations?id=${conv.id}`);
      }
      return json({ view: await buildView(conv, ctx) });
    }
    const count = await query<any>('SELECT count(*)::int AS n FROM ai_messages WHERE conversation_id=$1', [conv.id]);
    if (count[0].n >= settings.max_messages && a.type !== 'reset') { await addMsg(conv.id, 'assistant', 'This conversation has reached its length limit. Would you like our project manager to take over?'); await saveConv(conv, { requirements: { ...conv.requirements, _handover: 'Conversation length limit reached' } }); return json({ view: await buildView(conv, ctx) }); }

    if (a.type === 'confirm_handover') {
      const reason = conv.requirements._handover;
      if (!reason) return json({ view: await buildView(conv, ctx) });
      if (!client) return json({ view: await buildView(conv, ctx), needLogin: true });
      await addMsg(conv.id, 'client', 'Yes, please ask the project manager');
      const reqs = { ...conv.requirements }; delete reqs._handover; await saveConv(conv, { requirements: reqs });
      await escalate(conv, client, reason);
      return json({ view: await buildView(conv, ctx) });
    }
    if (a.type !== 'reset') await applyAction(conv, a, ctx);
    return json({ view: await buildView(conv, ctx) });
  } catch (e) { return handleError(e); }
}
