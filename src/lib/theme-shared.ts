/** Client-safe appearance definitions (presets, validation helpers). */
export type ThemeColors = { navy: string; royal: string; electric: string; cyan: string };
export type Theme = {
  preset: string; colors: ThemeColors; font: 'inter' | 'system' | 'serif' | 'mono';
  buttonRadius: number; cardRadius: number; containerWidth: number; animation: 'full' | 'reduced' | 'none';
};
export const FONTS: Record<Theme['font'], { label: string; stack: string }> = {
  inter: { label: 'Inter (default)', stack: "'Inter', 'Segoe UI', system-ui, -apple-system, 'Helvetica Neue', Arial, sans-serif" },
  system: { label: 'System UI', stack: "system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif" },
  serif: { label: 'Serif', stack: "Georgia, 'Times New Roman', serif" },
  mono: { label: 'Monospace', stack: "ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace" },
};
export const PRESETS: Record<string, { label: string; colors: ThemeColors }> = {
  default: { label: 'Default Blue', colors: { navy: '#000A35', royal: '#0055E8', electric: '#087BFF', cyan: '#00BCEB' } },
  indigo: { label: 'Indigo', colors: { navy: '#0B0B3B', royal: '#4338CA', electric: '#6366F1', cyan: '#38BDF8' } },
  teal: { label: 'Teal', colors: { navy: '#022B33', royal: '#0F766E', electric: '#14B8A6', cyan: '#22D3EE' } },
  emerald: { label: 'Emerald', colors: { navy: '#04221B', royal: '#047857', electric: '#10B981', cyan: '#34D399' } },
  slate: { label: 'Slate', colors: { navy: '#0F172A', royal: '#334155', electric: '#475569', cyan: '#0EA5E9' } },
};
export const DEFAULT_THEME: Theme = { preset: 'default', colors: PRESETS.default.colors, font: 'inter', buttonRadius: 9999, cardRadius: 24, containerWidth: 1280, animation: 'full' };
export const HEX = /^#[0-9a-fA-F]{6}$/;
export const hexToRgb = (h: string): [number, number, number] => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export function luminance(h: string) {
  const [r, g, b] = hexToRgb(h).map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a: string, b: string) { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); }
/** Readability problems the admin must fix before saving. */
export function themeProblems(t: Theme): string[] {
  const p: string[] = [];
  if (contrast('#FFFFFF', t.colors.royal) < 4.5) p.push('Primary (royal) colour is too light for white button text (contrast must be at least 4.5:1).');
  if (contrast('#FFFFFF', t.colors.navy) < 7) p.push('Navy (dark background) colour is too light for white text.');
  return p;
}
