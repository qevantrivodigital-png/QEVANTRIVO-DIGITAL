import { z } from 'zod';
import { admin, body, json } from '@/lib/api';
import { searchKnowledge, STRONG_RANK } from '@/lib/ai-knowledge';

/** Shows exactly what the assistant would be allowed to use for a question (enabled records only). No invented answer is ever produced. */
export const POST = admin(async (req) => {
  const d = await body(req, z.object({ question: z.string().trim().min(2).max(300) }));
  const hits = await searchKnowledge(d.question, 5); const top = hits[0];
  const answer = top && top.rank >= STRONG_RANK ? top.content.slice(0, 700) : null;
  return json({ answer, unavailable: !answer, message: answer ? null : 'No matching knowledge. The assistant would say this information is not available and offer Admin assistance.',
    matches: hits.map((h) => ({ id: h.id, kind: h.kind, title: h.title, rank: Number(h.rank.toFixed(3)), snippet: h.content.slice(0, 240) })) });
});
