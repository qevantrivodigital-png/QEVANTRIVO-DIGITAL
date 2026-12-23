import { admin, body, json } from '@/lib/api';
import { contactSchema } from '@/lib/schemas';
import { getContact, setSetting } from '@/lib/settings';
import { logActivity } from '@/lib/db';

export const GET = admin(async () => json({ item: await getContact() }));
export const PUT = admin(async (req) => {
  const d = await body(req, contactSchema);
  const merged = { ...(await getContact()), ...d };
  await setSetting('contact', merged);
  await logActivity('Contact settings updated');
  return json({ item: merged });
});
