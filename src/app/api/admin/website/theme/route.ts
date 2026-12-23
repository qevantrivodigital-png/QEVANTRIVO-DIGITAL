import { admin, body, json } from '@/lib/api';
import { query } from '@/lib/db';
import { setSetting, readSetting } from '@/lib/settings';
import { audit } from '@/lib/cms';
import { getTheme, themeSchema } from '@/lib/theme';
import { DEFAULT_THEME } from '@/lib/theme-shared';

export const GET = admin(async () => json({ theme: await getTheme(), defaults: DEFAULT_THEME }));
export const PUT = admin(async (req, { admin: me }) => {
  const t = await body(req, themeSchema);
  const prev = (await readSetting<{ theme?: any }>('appearance', {})).theme ?? DEFAULT_THEME;
  await setSetting('appearance', { theme: t });
  await audit(me.email, 'Appearance Changed', 'appearance', 'theme', prev, t);
  return json({ ok: true });
});
export const DELETE = admin(async (_req, { admin: me }) => {
  await query(`DELETE FROM settings WHERE key='appearance'`);
  await audit(me.email, 'Appearance Reset', 'appearance', 'theme');
  return json({ ok: true });
});
