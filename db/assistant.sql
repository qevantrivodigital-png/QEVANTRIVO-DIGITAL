-- AI Project Assistant (additive). Settings/config reuse the existing key-value `settings` table
-- (keys: ai_assistant, ai_config). Run with `npm run migrate`. No data is seeded.
CREATE TABLE IF NOT EXISTS ai_conversations (
  id SERIAL PRIMARY KEY,
  public_id TEXT NOT NULL UNIQUE,                         -- unguessable session token (kept in an HttpOnly cookie)
  account_id INT REFERENCES client_accounts(id) ON DELETE SET NULL,
  service TEXT,                                           -- assistant service card key
  service_slug TEXT,                                      -- mapped site service
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','completed','escalated','resolved')),
  mode TEXT NOT NULL DEFAULT 'ai' CHECK (mode IN ('ai','admin')),   -- admin = a human has taken over
  step TEXT NOT NULL DEFAULT 'service',
  requirements JSONB NOT NULL DEFAULT '{}'::jsonb,
  recommended_plan_id INT REFERENCES pricing_plans(id) ON DELETE SET NULL,
  selected_plan_id INT REFERENCES pricing_plans(id) ON DELETE SET NULL,
  selected_offer_id INT REFERENCES offers(id) ON DELETE SET NULL,
  registration_id INT REFERENCES plan_registrations(id) ON DELETE SET NULL,
  lang TEXT NOT NULL DEFAULT 'en',
  confusion INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ai_conv_account ON ai_conversations(account_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS ai_conv_filter ON ai_conversations(status, service, updated_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS ai_conv_one_reg ON ai_conversations(registration_id) WHERE registration_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS ai_messages (
  id SERIAL PRIMARY KEY, conversation_id INT NOT NULL REFERENCES ai_conversations(id) ON DELETE CASCADE,
  sender TEXT NOT NULL CHECK (sender IN ('client','assistant','admin','system')),
  content TEXT NOT NULL, meta JSONB, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ai_msg_conv ON ai_messages(conversation_id, id);

CREATE TABLE IF NOT EXISTS ai_escalations (
  id SERIAL PRIMARY KEY, conversation_id INT NOT NULL REFERENCES ai_conversations(id) ON DELETE CASCADE,
  account_id INT REFERENCES client_accounts(id) ON DELETE SET NULL,
  reason TEXT NOT NULL, client_consented BOOLEAN NOT NULL DEFAULT true,
  status TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open','In Progress','Resolved')),
  admin_response TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ai_esc_status ON ai_escalations(status, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS ai_esc_one_open ON ai_escalations(conversation_id) WHERE status <> 'Resolved';

CREATE TABLE IF NOT EXISTS ai_custom_offers (
  id SERIAL PRIMARY KEY, conversation_id INT NOT NULL REFERENCES ai_conversations(id) ON DELETE CASCADE,
  escalation_id INT REFERENCES ai_escalations(id) ON DELETE SET NULL,
  account_id INT REFERENCES client_accounts(id) ON DELETE SET NULL,
  title TEXT NOT NULL, description TEXT, price NUMERIC(12,2), currency TEXT NOT NULL DEFAULT 'USD', delivery_days INT, valid_until DATE,
  status TEXT NOT NULL DEFAULT 'Draft' CHECK (status IN ('Draft','Approved','Rejected')),   -- only Approved is ever shown to the client
  admin_response TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ai_offer_conv ON ai_custom_offers(conversation_id);

-- Registrations created by the assistant reuse plan_registrations; link them to the conversation.
ALTER TABLE plan_registrations ADD COLUMN IF NOT EXISTS conversation_id INT;
DROP INDEX IF EXISTS plan_reg_open;
CREATE UNIQUE INDEX IF NOT EXISTS plan_reg_open ON plan_registrations(account_id, coalesce(plan_id,0), coalesce(offer_id,0)) WHERE status <> 'Closed' AND conversation_id IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS plan_reg_conv ON plan_registrations(conversation_id) WHERE conversation_id IS NOT NULL;

ALTER TABLE ai_conversations ENABLE ROW LEVEL SECURITY; ALTER TABLE ai_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_escalations ENABLE ROW LEVEL SECURITY; ALTER TABLE ai_custom_offers ENABLE ROW LEVEL SECURITY;
