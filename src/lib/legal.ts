import { z } from 'zod';
import { cachedPublic } from './cache';
import { readSetting } from './settings';
export const legalSchema = z.object({
  privacy: z.object({ body: z.string().max(30000), updated: z.string().trim().max(40) }),
  terms: z.object({ body: z.string().max(30000), updated: z.string().trim().max(40) }),
}).strict();
export type Legal = z.infer<typeof legalSchema>;
const EMPTY: Legal = { privacy: { body: '', updated: '' }, terms: { body: '', updated: '' } };
/** Empty body = keep the built-in template text. */
export const getLegal = cachedPublic('legal', async (): Promise<Legal> => { const r = legalSchema.safeParse(await readSetting('legal', EMPTY)); return r.success ? r.data : EMPTY; }, 120);
export type Block = { t: 'h'; text: string } | { t: 'p'; text: string } | { t: 'ul'; items: string[] };
/** Plain-text format: "## Heading", "- bullet", blank line between paragraphs. Rendered as text by React, never as HTML. */
export function parseLegal(src: string): Block[] {
  const out: Block[] = []; let ul: string[] | null = null; let para: string[] = [];
  const flushP = () => { if (para.length) out.push({ t: 'p', text: para.join(' ') }); para = []; }; const flushU = () => { if (ul) out.push({ t: 'ul', items: ul }); ul = null; };
  for (const raw of src.replace(/\r/g, '').split('\n')) { const l = raw.trim();
    if (!l) { flushP(); flushU(); } else if (l.startsWith('## ')) { flushP(); flushU(); out.push({ t: 'h', text: l.slice(3) }); } else if (l.startsWith('- ')) { flushP(); (ul ??= []).push(l.slice(2)); } else { flushU(); para.push(l); } }
  flushP(); flushU(); return out;
}
