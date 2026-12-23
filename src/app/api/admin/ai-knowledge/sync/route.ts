import { admin, json } from '@/lib/api';
import { audit } from '@/lib/cms';
import { syncKnowledge } from '@/lib/ai-knowledge';
export const POST = admin(async (_req, { admin: me }) => { const r = await syncKnowledge('manual', me.email); await audit(me.email, 'AI Knowledge Synced', 'ai_knowledge', String(r.id), undefined, { added: r.added, updated: r.updated, removed: r.removed, failed: r.failed }); return json(r); });
