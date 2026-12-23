import { admin, body, json } from '@/lib/api';
import { contentSchema } from '@/lib/schemas';
import { getContent, setSetting } from '@/lib/settings';
import { logActivity } from '@/lib/db';

export const GET = admin(async () => json({ item: await getContent() }));
export const PUT = admin(async (req) => {
  const d = await body(req, contentSchema);
  const merged = { ...(await getContent()), ...d };
  await setSetting('content', merged);
  await logActivity('Website content updated');
  return json({ item: merged });
});
