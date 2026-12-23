-- QEVANTRIVO Website Control Center — Phase 1 (pages, revisions, navigation, subscribers, admin change log).
-- Additive and idempotent. Does not touch any existing table. Review before running on Supabase (npm run db:migrate).
-- RLS is enabled with no policies: the app connects with the server role only; anon/authenticated API roles get nothing.

CREATE TABLE IF NOT EXISTS cms_pages (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 1 AND 160),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND char_length(slug) <= 80),
  description TEXT NOT NULL DEFAULT '',
  featured_image_id UUID REFERENCES media(id) ON DELETE SET NULL,
  category TEXT NOT NULL DEFAULT 'General',
  template TEXT NOT NULL DEFAULT 'default' CHECK (template IN ('default','landing','minimal')),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','archived')),
  sections JSONB NOT NULL DEFAULT '[]',            -- working copy (what the builder edits)
  published_sections JSONB,                        -- what the public sees; only changes on Publish
  seo JSONB NOT NULL DEFAULT '{}',                 -- {title, description, keywords, canonical, og_image_id, noindex}
  style JSONB NOT NULL DEFAULT '{}',               -- page-level overrides {bg, accent, width}
  created_by TEXT, updated_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now(), published_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS cms_pages_status ON cms_pages(status, updated_at DESC);

CREATE TABLE IF NOT EXISTS cms_revisions (
  id SERIAL PRIMARY KEY,
  page_id INT NOT NULL REFERENCES cms_pages(id) ON DELETE CASCADE,
  snapshot JSONB NOT NULL,                         -- {title, description, sections, seo, style}
  label TEXT NOT NULL DEFAULT 'Saved',             -- Saved / Published / Restored / Before restore
  admin_email TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS cms_revisions_page ON cms_revisions(page_id, id DESC);

CREATE TABLE IF NOT EXISTS cms_nav_items (
  id SERIAL PRIMARY KEY,
  menu TEXT NOT NULL CHECK (menu ~ '^[a-z0-9-]{1,40}$'),     -- header | footer | mobile | sidebar | custom-name
  parent_id INT REFERENCES cms_nav_items(id) ON DELETE CASCADE,
  label TEXT NOT NULL CHECK (char_length(label) BETWEEN 1 AND 60),
  kind TEXT NOT NULL DEFAULT 'external' CHECK (kind IN ('page','service','internal','external','dropdown')),
  ref TEXT,                                                  -- page slug / service slug / path / URL
  icon TEXT, visible BOOLEAN NOT NULL DEFAULT TRUE, new_tab BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INT NOT NULL DEFAULT 0, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS cms_nav_menu ON cms_nav_items(menu, sort_order);

CREATE TABLE IF NOT EXISTS cms_subscribers (
  id SERIAL PRIMARY KEY, email TEXT NOT NULL UNIQUE CHECK (char_length(email) <= 200),
  source TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS cms_changes (               -- who changed what (no secrets are ever stored here)
  id SERIAL PRIMARY KEY, admin_email TEXT NOT NULL, action TEXT NOT NULL, resource TEXT NOT NULL, resource_id TEXT,
  prev JSONB, next JSONB, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS cms_changes_created ON cms_changes(created_at DESC);

DO $$ DECLARE t TEXT; BEGIN
  FOREACH t IN ARRAY ARRAY['cms_pages','cms_revisions','cms_nav_items','cms_subscribers','cms_changes']
  LOOP EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t); END LOOP;
END $$;
