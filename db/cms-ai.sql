-- QEVANTRIVO Website Control Center — Phase 3: AI Knowledge Center.
-- New tables only. No existing table is altered. Idempotent. Review before running on Supabase.

CREATE TABLE IF NOT EXISTS ai_knowledge (
  id           BIGSERIAL PRIMARY KEY,
  kind         TEXT NOT NULL CHECK (kind IN ('service','pricing','offer','portfolio','review','faq','company','policy','custom','qa')),
  source_key   TEXT UNIQUE,                         -- set for auto-synced records (e.g. service:web-development); NULL for manual entries
  title        TEXT NOT NULL CHECK (char_length(title) BETWEEN 2 AND 200),
  content      TEXT NOT NULL CHECK (char_length(content) BETWEEN 2 AND 6000),
  enabled      BOOLEAN NOT NULL DEFAULT TRUE,
  auto         BOOLEAN NOT NULL DEFAULT FALSE,
  content_hash TEXT,
  created_by   TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  synced_at    TIMESTAMPTZ,
  tsv          TSVECTOR GENERATED ALWAYS AS (to_tsvector('simple', coalesce(title,'') || ' ' || coalesce(content,''))) STORED
);
CREATE INDEX IF NOT EXISTS ai_knowledge_tsv ON ai_knowledge USING GIN (tsv);
CREATE INDEX IF NOT EXISTS ai_knowledge_kind ON ai_knowledge (kind, enabled);

CREATE TABLE IF NOT EXISTS ai_sync_log (
  id           BIGSERIAL PRIMARY KEY,
  started_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  finished_at  TIMESTAMPTZ,
  trigger      TEXT NOT NULL DEFAULT 'manual',      -- manual | auto | rebuild
  status       TEXT NOT NULL DEFAULT 'running' CHECK (status IN ('running','ok','partial','failed')),
  added INT NOT NULL DEFAULT 0, updated INT NOT NULL DEFAULT 0, removed INT NOT NULL DEFAULT 0, failed INT NOT NULL DEFAULT 0,
  details      JSONB NOT NULL DEFAULT '[]'::jsonb,  -- per-source results incl. failure reasons
  admin_email  TEXT
);
CREATE INDEX IF NOT EXISTS ai_sync_log_started ON ai_sync_log (started_at DESC);

ALTER TABLE ai_knowledge ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_sync_log  ENABLE ROW LEVEL SECURITY;
