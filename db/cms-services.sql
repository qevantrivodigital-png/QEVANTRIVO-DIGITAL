-- QEVANTRIVO Website Control Center — Phase 2: unlimited, fully editable services.
-- !! This file relaxes ONE legacy constraint: the CHECK on services.slug that limited the table to five fixed slugs.
-- !! It is the only change to an existing table besides adding nullable/defaulted columns. No data is changed or removed.
-- Idempotent. Review before running on Supabase.

DO $$ DECLARE c TEXT; BEGIN
  FOR c IN SELECT conname FROM pg_constraint WHERE conrelid='services'::regclass AND contype='c' AND pg_get_constraintdef(oid) ILIKE '%app-development%'
  LOOP EXECUTE format('ALTER TABLE services DROP CONSTRAINT %I', c); END LOOP;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='services_slug_format') THEN
    ALTER TABLE services ADD CONSTRAINT services_slug_format CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND char_length(slug) <= 80);
  END IF;
END $$;

ALTER TABLE services
  ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT 'General',
  ADD COLUMN IF NOT EXISTS long_description TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS features JSONB NOT NULL DEFAULT '[]',
  ADD COLUMN IF NOT EXISTS benefits JSONB NOT NULL DEFAULT '[]',
  ADD COLUMN IF NOT EXISTS technologies JSONB NOT NULL DEFAULT '[]',
  ADD COLUMN IF NOT EXISTS pricing_note TEXT NOT NULL DEFAULT '',          -- free text shown on the page, e.g. "Custom quote after discovery"
  ADD COLUMN IF NOT EXISTS delivery_timeline TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS image_id UUID REFERENCES media(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS faq JSONB NOT NULL DEFAULT '[]',                -- [{q,a}]
  ADD COLUMN IF NOT EXISTS cta_label TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS cta_href TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS show_on_home BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS in_navigation BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS ai_enabled BOOLEAN NOT NULL DEFAULT TRUE,        -- may the AI assistant recommend it
  ADD COLUMN IF NOT EXISTS ai_requirements TEXT NOT NULL DEFAULT '',        -- which client needs match this service
  ADD COLUMN IF NOT EXISTS ai_questions JSONB NOT NULL DEFAULT '[]',        -- related questions
  ADD COLUMN IF NOT EXISTS builtin BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();
UPDATE services SET builtin = TRUE WHERE slug IN ('app-development','web-development','software-development','ai-chatbot-development','ai-automation') AND builtin = FALSE;

CREATE TABLE IF NOT EXISTS service_related_projects (   -- "Related projects" (showcase) shown on a service page
  service_slug TEXT NOT NULL REFERENCES services(slug) ON UPDATE CASCADE ON DELETE CASCADE,
  project_id INT NOT NULL REFERENCES showcase_projects(id) ON DELETE CASCADE, sort_order INT NOT NULL DEFAULT 0,
  PRIMARY KEY (service_slug, project_id)
);
ALTER TABLE service_related_projects ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS services_order ON services(sort_order, slug);
