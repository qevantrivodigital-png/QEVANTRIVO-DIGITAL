-- QEVANTRIVO Website Control Center — Phase 3: SEO Management Center.
-- New table only (redirects). Robots/sitemap rules are stored in the existing `settings` table. Idempotent.
CREATE TABLE IF NOT EXISTS seo_redirects (
  id         SERIAL PRIMARY KEY,
  from_path  TEXT NOT NULL UNIQUE CHECK (from_path ~ '^/([a-z0-9]+(-[a-z0-9]+)*/)?[a-z0-9]+(-[a-z0-9]+)*$'),
  to_path    TEXT NOT NULL CHECK (char_length(to_path) BETWEEN 1 AND 300),
  status     INT  NOT NULL DEFAULT 301 CHECK (status IN (301, 302)),
  enabled    BOOLEAN NOT NULL DEFAULT TRUE,
  hits       INT  NOT NULL DEFAULT 0,
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE seo_redirects ENABLE ROW LEVEL SECURITY;
