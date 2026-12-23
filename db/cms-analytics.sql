-- QEVANTRIVO Website Control Center — Phase 4: first-party, cookie-less page-view analytics.
-- New table only. Stores NO IP address, NO user agent and NO cookie identifier: `vh` is a one-way hash that
-- changes every day, so a visitor cannot be followed across days. Idempotent. Review before running on Supabase.
CREATE TABLE IF NOT EXISTS site_visits (
  id        BIGSERIAL PRIMARY KEY,
  ts        TIMESTAMPTZ NOT NULL DEFAULT now(),
  path      TEXT NOT NULL CHECK (char_length(path) BETWEEN 1 AND 200),
  vh        TEXT NOT NULL,                                   -- daily-rotating anonymous hash (unique-visitor estimate per day)
  source    TEXT NOT NULL DEFAULT 'direct' CHECK (source IN ('direct','search','social','referral')),
  ref_host  TEXT,                                            -- referrer hostname only (never the full URL)
  device    TEXT NOT NULL DEFAULT 'desktop' CHECK (device IN ('desktop','mobile','tablet'))
);
CREATE INDEX IF NOT EXISTS site_visits_ts ON site_visits (ts DESC);
CREATE INDEX IF NOT EXISTS site_visits_path ON site_visits (path, ts DESC);
ALTER TABLE site_visits ENABLE ROW LEVEL SECURITY;
