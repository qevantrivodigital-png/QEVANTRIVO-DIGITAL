import { admin, body, json } from '@/lib/api';
import { one } from '@/lib/db';
import { setSetting } from '@/lib/settings';
import { audit, cleanSections, homeLayoutSchema, normaliseHome } from '@/lib/cms';
import { z } from 'zod';

export const GET = admin(async () => {
  const r = await one<{ value: any }>(`SELECT value FROM settings WHERE key='home_layout'`);
  return json({ sections: normaliseHome(r?.value?.sections), customised: !!r });
});
export const PUT = admin(async (req, { admin: me }) => {
  const d = await body(req, z.object({ sections: homeLayoutSchema }));
  const sections = d.sections.map((e: any) => (e.kind === 'custom' ? { ...e, section: cleanSections([e.section])[0] } : e));
  const prev = await one<{ value: any }>(`SELECT value FROM settings WHERE key='home_layout'`);
  await setSetting('home_layout', { sections });
  await audit(me.email, 'Homepage Layout Changed', 'homepage', 'home_layout', { sections: prev?.value?.sections?.length ?? 0 }, { order: sections.map((s: any) => (s.kind === 'builtin' ? s.key : `custom:${s.section.type}`)), enabled: sections.filter((s: any) => s.enabled).length });
  return json({ ok: true });
});
/** Reset to the original homepage order (custom sections are removed from the layout, not from history). */
export const DELETE = admin(async (_req, { admin: me }) => {
  const { query } = await import('@/lib/db'); await query(`DELETE FROM settings WHERE key='home_layout'`);
  await audit(me.email, 'Homepage Layout Reset', 'homepage', 'home_layout'); return json({ ok: true });
});
