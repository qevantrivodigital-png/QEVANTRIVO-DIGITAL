import { z } from 'zod';
import { cachedPublic } from './cache';
import { readSetting } from './settings';
import { DEFAULT_THEME, FONTS, HEX, hexToRgb, Theme, themeProblems } from './theme-shared';

const hex = z.string().regex(HEX, 'Use a 6-digit hex colour such as #0055E8');
export const themeSchema = z.object({
  preset: z.string().max(30),
  colors: z.object({ navy: hex, royal: hex, electric: hex, cyan: hex }),
  font: z.enum(['inter', 'system', 'serif', 'mono']),
  buttonRadius: z.number().int().min(0).max(9999),
  cardRadius: z.number().int().min(0).max(48),
  containerWidth: z.number().int().min(960).max(1600),
  animation: z.enum(['full', 'reduced', 'none']),
}).strict().superRefine((t, ctx) => { for (const m of themeProblems(t as Theme)) ctx.addIssue({ code: 'custom', message: m }); });

export const getTheme = cachedPublic('theme', async (): Promise<Theme> => {
  const s = await readSetting<{ theme?: any }>('appearance', {});
  const r = themeSchema.safeParse(s.theme);
  return r.success ? (r.data as Theme) : DEFAULT_THEME;
}, 120);

const rgb = (h: string) => hexToRgb(h).join(' ');
/** CSS text built only from validated values (hex → triplets, enumerated fonts, bounded integers). */
export function themeCss(t: Theme): string {
  const d = DEFAULT_THEME;
  const same = JSON.stringify(t) === JSON.stringify(d);
  if (same) return '';
  const c = t.colors;
  let css = `:root{--c-navy:${rgb(c.navy)};--c-royal:${rgb(c.royal)};--c-electric:${rgb(c.electric)};--c-cyan:${rgb(c.cyan)};--font-sans:${FONTS[t.font].stack};--btn-radius:${t.buttonRadius}px;--card-radius:${t.cardRadius}px;--container:${t.containerWidth}px}`;
  css += `.container-x{max-width:var(--container)}.btn{border-radius:var(--btn-radius)}`;
  if (t.cardRadius !== d.cardRadius) css += `.theme-card,.rounded-3xl{border-radius:var(--card-radius)}`;
  if (t.animation === 'none') css += `*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}`;
  return css;
}
