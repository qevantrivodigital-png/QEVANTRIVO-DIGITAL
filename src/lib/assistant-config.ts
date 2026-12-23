// Client-safe assistant definitions (no database imports). Prices, budgets and delivery estimates are NEVER defined here:
// they come from the admin-managed database records and settings.
export const AI_SERVICES = [
  { key: 'business-website', title: 'Business Website', icon: 'globe', slug: 'web-development', description: 'Company sites, portfolios and landing pages.',
    features: ['Company introduction', 'Contact forms', 'Portfolio', 'Blog', 'Booking system', 'User accounts'], pages: true,
    extras: [{ key: 'existing_site', q: 'Do you have an existing website?' }, { key: 'design_ref', q: 'Do you have a design reference?' }, { key: 'domain', q: 'Do you already have a domain?' }, { key: 'hosting', q: 'Do you need hosting?' }, { key: 'maintenance', q: 'Do you require ongoing maintenance?' }] },
  { key: 'ecommerce', title: 'E-commerce Store', icon: 'cart', slug: 'web-development', description: 'Online shops with payments and orders.',
    features: ['Product catalogue', 'Payment gateway', 'Inventory management', 'Order tracking', 'Customer accounts', 'Shipping integration'],
    extras: [{ key: 'existing_site', q: 'Do you have an existing store or website?' }, { key: 'domain', q: 'Do you already have a domain?' }, { key: 'hosting', q: 'Do you need hosting?' }, { key: 'maintenance', q: 'Do you require ongoing maintenance?' }] },
  { key: 'mobile-app', title: 'Mobile Application', icon: 'phone', slug: 'app-development', description: 'Android and iOS apps.',
    features: ['Android', 'iOS', 'Both platforms', 'User authentication', 'Push notifications', 'API integration'],
    extras: [{ key: 'design_ref', q: 'Do you have a design reference?' }, { key: 'backend', q: 'Do you already have a backend or API?' }, { key: 'maintenance', q: 'Do you require ongoing maintenance?' }] },
  { key: 'admin-dashboard', title: 'Admin Dashboard', icon: 'chart', slug: 'software-development', description: 'Control panels, analytics and reports.',
    features: ['User management', 'Analytics', 'Reports', 'Role-based access', 'Database management', 'Notifications'],
    extras: [{ key: 'existing_data', q: 'Do you have existing data or a database to connect?' }, { key: 'design_ref', q: 'Do you have a design reference?' }, { key: 'maintenance', q: 'Do you require ongoing maintenance?' }] },
  { key: 'custom-software', title: 'Custom Software', icon: 'code', slug: 'software-development', description: 'Software shaped around your workflow.',
    features: ['Business workflow', 'Multiple modules', 'Third-party integrations', 'User roles', 'Automation'],
    extras: [{ key: 'existing_data', q: 'Do you have existing systems or data to integrate?' }, { key: 'maintenance', q: 'Do you require ongoing maintenance?' }] },
  { key: 'ai-automation', title: 'AI Automation', icon: 'brain', slug: 'ai-automation', description: 'Chatbots and workflow automation.',
    features: ['AI chatbot', 'Business automation', 'Document processing', 'AI integrations', 'Workflow automation'],
    extras: [{ key: 'existing_tools', q: 'Do you already use tools we should connect to?' }, { key: 'maintenance', q: 'Do you require ongoing maintenance?' }] },
] as const;
export type AiServiceKey = (typeof AI_SERVICES)[number]['key'];
export const AI_SERVICE_KEYS = AI_SERVICES.map((s) => s.key) as [AiServiceKey, ...AiServiceKey[]];

export const BUSINESS_TYPES = ['Startup', 'Small Business', 'E-commerce Business', 'Corporate Business', 'Agency', 'Personal Brand', 'Other'];
export const TIMELINES = ['As soon as possible', 'Within 2–4 weeks', 'Within 1–2 months', 'Within 3 months', 'Flexible timeline'];
export const TIMELINE_DAYS: Record<string, number | null> = { 'As soon as possible': 14, 'Within 2–4 weeks': 28, 'Within 1–2 months': 60, 'Within 3 months': 90, 'Flexible timeline': null };
export const STEPS = ['service', 'business', 'features', 'budget', 'timeline', 'extras', 'confirm', 'plan', 'ready'] as const;
export type Step = (typeof STEPS)[number];
export const STEP_LABEL: Record<string, string> = { service: 'Service', business: 'Business', features: 'Features', budget: 'Budget', timeline: 'Timeline', extras: 'Details', confirm: 'Confirm', plan: 'Plan', ready: 'Register' };

export type BudgetRange = { label: string; min: number | null; max: number | null; currency: string };
export type ServiceCfg = { enabled: boolean; description: string; features: string[]; extras: string[]; delivery_estimate: string };
export type AiConfig = { services: Record<string, ServiceCfg>; budgets: BudgetRange[]; currencies: string[] };
export const DEFAULT_AI_CONFIG: AiConfig = {
  services: Object.fromEntries(AI_SERVICES.map((s) => [s.key, { enabled: true, description: s.description, features: [...s.features], extras: s.extras.map((e) => e.q), delivery_estimate: '' }])),
  budgets: [], currencies: ['USD', 'PKR', 'EUR', 'GBP', 'AED'],
};
export type DayHours = { closed: boolean; open: string; close: string };
/** days[0] = Sunday … days[6] = Saturday. utc_offset is minutes east of UTC (Pakistan = 300). */
export type BusinessHours = { enabled: boolean; utc_offset: number; days: DayHours[] };
export const DEFAULT_HOURS: BusinessHours = { enabled: false, utc_offset: 300, days: Array.from({ length: 7 }, (_, i) => ({ closed: i === 0, open: '09:00', close: '18:00' })) };
export function isOnline(h: BusinessHours | undefined, now = new Date()): boolean {
  if (!h || !h.enabled) return true;
  const t = new Date(now.getTime() + h.utc_offset * 60000); const d = h.days[t.getUTCDay()]; if (!d || d.closed) return false;
  const m = t.getUTCHours() * 60 + t.getUTCMinutes(); const [oh, om] = d.open.split(':').map(Number); const [ch, cm] = d.close.split(':').map(Number);
  return m >= oh * 60 + om && m < ch * 60 + cm;
}
export type AiSettings = { enabled: boolean; name: string; welcome: string; personality: string; language: 'auto' | 'en' | 'ur'; max_messages: number; escalation_keywords: string; availability_note: string; response_behavior: string; suggested_prompts: string[]; position: 'right' | 'left'; hours: BusinessHours; offline_message: string };
export const DEFAULT_AI_SETTINGS: AiSettings = {
  suggested_prompts: [], position: 'right', hours: DEFAULT_HOURS, offline_message: 'Our team is currently offline. You can still chat with the assistant, and we will reply as soon as we are back.',
  enabled: true, name: 'QEVANTRIVO AI Project Assistant', welcome: "Assalam-o-Alaikum! I'm your AI project consultant. Tell me what you want to build, and I'll help you find the best solution!",
  personality: 'Friendly, professional, concise and helpful. Persuasive without being pushy.', language: 'auto', max_messages: 80,
  escalation_keywords: 'human, manager, admin, real person, insan, baat karni', availability_note: '', response_behavior: 'Answer only from the QEVANTRIVO records provided. If something is not in the records, say it needs confirmation from the team.',
};
export const isRomanUrdu = (t: string) => /[\u0600-\u06FF]/.test(t) || /\b(mujhe|mjhe|chahiye|chahye|kitna|kitni|kya|nahi|nahin|hai|hain|karna|banwana|banana|batao|bataen|samajh|pata|aap|ap ko|shukria|theek|acha|baat|insan|qeemat)\b/i.test(t);
