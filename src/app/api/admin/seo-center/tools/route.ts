import { admin, body, json } from '@/lib/api';
import { setSetting } from '@/lib/settings';
import { audit } from '@/lib/cms';
import { getSeoTools, toolsSchema } from '@/lib/seo-center';
import { robotsRules } from '@/lib/robots-rules';

export const GET = admin(async () => { const t = await getSeoTools(); return json({ ...t, robots_preview: robotsRules(t) }); });
export const PUT = admin(async (req, { admin: me }) => {
  const d = await body(req, toolsSchema); const prev = await getSeoTools();
  await setSetting('seo_tools', d); await audit(me.email, 'Robots/Sitemap Rules Changed', 'seo_tools', 'seo_tools', prev, d); return json({ ok: true, robots_preview: robotsRules(d) });
});
