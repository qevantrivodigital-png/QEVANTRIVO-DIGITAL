import { cookies, headers } from 'next/headers';
import { Conv, getConvByPublic, newConv } from './assistant-data';
import { one, query } from './db';
import { saveConv } from './assistant-data';

export const AI_COOKIE = 'qv_ai';
export const clientIp = async () => ((await headers()).get('x-forwarded-for') ?? '').split(',')[0].trim() || 'local';
export async function setAiCookie(publicId: string) {
  (await cookies()).set(AI_COOKIE, publicId, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 60 * 60 * 24 * 30 });
}
/** Resolves the caller's conversation. Ownership: the HttpOnly session token, or the signed-in account that owns it. Never trusts client-supplied ids. */
export async function resolveConv(client: { id: number } | null, create: boolean, lang = 'en'): Promise<Conv | null> {
  const token = (await cookies()).get(AI_COOKIE)?.value;
  let conv = token ? await getConvByPublic(token) : null;
  if (conv?.account_id && (!client || conv.account_id !== client.id)) conv = null;
  if (conv && client && !conv.account_id) await saveConv(conv, { account_id: client.id });
  if (!conv && client) {
    conv = await one<Conv>(`SELECT id, public_id, account_id, service, service_slug, status, mode, step, requirements, recommended_plan_id, selected_plan_id, selected_offer_id, registration_id, lang, confusion, created_at, updated_at FROM ai_conversations WHERE account_id=$1 AND registration_id IS NULL AND status IN ('active','escalated') AND updated_at > now() - interval '7 days' ORDER BY updated_at DESC LIMIT 1`, [client.id]);
    if (conv) await setAiCookie(conv.public_id);
  }
  if (!conv && create) { conv = await newConv(client?.id ?? null, lang); await setAiCookie(conv.public_id); }
  return conv;
}
export { query };
