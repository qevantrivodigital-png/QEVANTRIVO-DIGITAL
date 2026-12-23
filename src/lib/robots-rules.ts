import type { SeoTools } from './seo-center';
import { SITE } from './site';
/** Built-in protections (admin, portals, APIs) always apply; admin-added rules can only add more disallowed paths. */
export const BASE_DISALLOW = ['/admin', '/account', '/login', '/api/', '/team/login', '/team/forgot', '/team/reset', '/team/onboarding', '/team/dashboard', '/team/tasks', '/team/projects', '/team/messages', '/team/files', '/team/attendance', '/team/performance', '/team/notifications', '/team/profile', '/team/settings', '/team/workspace'];
export function robotsRules(t: Pick<SeoTools, 'robots_disallow'>) {
  const disallow = [...BASE_DISALLOW, ...t.robots_disallow.filter((p) => !BASE_DISALLOW.includes(p))];
  return { allow: ['/', '/api/media/'], disallow, text: `User-agent: *\nAllow: /\nAllow: /api/media/\n${disallow.map((d) => `Disallow: ${d}`).join('\n')}\n\nHost: ${SITE}\nSitemap: ${SITE}/sitemap.xml` };
}
