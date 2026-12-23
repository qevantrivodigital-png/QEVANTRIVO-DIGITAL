import { admin, json } from '@/lib/api';
import { audit } from '@/lib/cms';
import { syncKnowledge } from '@/lib/ai-knowledge';
/** Rebuilds the synced index from scratch. Manual entries are never touched; admin enable/disable choices on synced records reset. */
export const POST = admin(async (_req, { admin: me }) => { const r = await syncKnowledge('rebuild', me.email); await audit(me.email, 'AI Knowledge Index Rebuilt', 'ai_knowledge', String(r.id), undefined, { added: r.added, failed: r.failed }); return json(r); });
