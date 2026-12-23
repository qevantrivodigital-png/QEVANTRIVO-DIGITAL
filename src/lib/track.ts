/** Client-safe analytics helper. No-op unless GA4 is configured AND the visitor accepted analytics. Never pass personal data or chat text. */
export type TrackEvent = 'cta_click' | 'inquiry_submit' | 'plan_register' | 'project_register' | 'assistant_open' | 'assistant_handover' | 'service_view' | 'project_view';
export function track(name: TrackEvent, params: Record<string, string | number | boolean> = {}) {
  if (typeof window === 'undefined') return;
  const g = (window as any).gtag; if (typeof g !== 'function') return;
  try { g('event', name, params); } catch { /* never break the page for analytics */ }
}
