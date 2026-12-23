import { json } from '@/lib/api';
import { getAiConfig, getAiSettings } from '@/lib/assistant-data';
import { AI_SERVICES, isOnline } from '@/lib/assistant-config';

export const dynamic = 'force-dynamic';
export async function GET() {
  const [s, c] = await Promise.all([getAiSettings(), getAiConfig()]);
  return json({ enabled: s.enabled, name: s.name, welcome: s.welcome, note: s.availability_note, prompts: s.suggested_prompts ?? [], position: s.position ?? 'right', online: isOnline(s.hours), offlineMessage: isOnline(s.hours) ? '' : s.offline_message, services: AI_SERVICES.filter((x) => c.services[x.key]?.enabled).map((x) => ({ key: x.key, title: x.title, icon: x.icon, description: c.services[x.key].description })) });
}
