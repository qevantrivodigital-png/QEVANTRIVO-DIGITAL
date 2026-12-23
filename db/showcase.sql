-- QEVANTRIVO Project Showcase module. Additive and idempotent: creates new tables only, never alters existing ones.
-- Every table has RLS enabled and NO policies (default-deny for the public Supabase API); the app uses the server-side role.

CREATE TABLE IF NOT EXISTS showcase_projects (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title TEXT NOT NULL,
  short_description TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL REFERENCES services(slug),
  project_type TEXT,
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','archived')),
  cover_image_id UUID REFERENCES media(id) ON DELETE SET NULL,
  thumb_image_id UUID REFERENCES media(id) ON DELETE SET NULL,
  logo_image_id UUID REFERENCES media(id) ON DELETE SET NULL,
  video_url TEXT, demo_url TEXT, case_study_url TEXT,
  languages TEXT[] NOT NULL DEFAULT '{}', frontend TEXT[] NOT NULL DEFAULT '{}', backend TEXT[] NOT NULL DEFAULT '{}',
  databases TEXT[] NOT NULL DEFAULT '{}', frameworks TEXT[] NOT NULL DEFAULT '{}', integrations TEXT[] NOT NULL DEFAULT '{}',
  dev_tools TEXT[] NOT NULL DEFAULT '{}', security_measures TEXT[] NOT NULL DEFAULT '{}',
  hosting TEXT,
  delivery_days INT CHECK (delivery_days IS NULL OR delivery_days BETWEEN 1 AND 1500),
  complexity TEXT CHECK (complexity IS NULL OR complexity IN ('Basic','Standard','Advanced','Enterprise')),
  stages TEXT[] NOT NULL DEFAULT '{}', milestones TEXT[] NOT NULL DEFAULT '{}',
  testing_process TEXT, deployment_process TEXT, support_details TEXT,
  maintenance_available BOOLEAN NOT NULL DEFAULT FALSE,
  support_days INT CHECK (support_days IS NULL OR support_days BETWEEN 0 AND 3650),
  responsive BOOLEAN NOT NULL DEFAULT FALSE,
  benefits TEXT[] NOT NULL DEFAULT '{}',          -- only what is actually included in the package
  starting_price NUMERIC(12,2) CHECK (starting_price IS NULL OR starting_price >= 0),
  currency TEXT NOT NULL DEFAULT 'USD',
  seo_title TEXT, seo_description TEXT,
  views INT NOT NULL DEFAULT 0,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS showcase_pub_idx ON showcase_projects(status, published_at DESC);
CREATE INDEX IF NOT EXISTS showcase_cat_idx ON showcase_projects(category) WHERE status='published';
CREATE INDEX IF NOT EXISTS showcase_search_idx ON showcase_projects USING gin (to_tsvector('simple', title || ' ' || short_description || ' ' || coalesce(project_type,'')));

CREATE TABLE IF NOT EXISTS showcase_features (
  id SERIAL PRIMARY KEY, project_id INT NOT NULL REFERENCES showcase_projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL, description TEXT, benefit TEXT, icon TEXT, category TEXT, sort_order INT NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS showcase_features_p ON showcase_features(project_id, sort_order);

CREATE TABLE IF NOT EXISTS showcase_gallery (
  id SERIAL PRIMARY KEY, project_id INT NOT NULL REFERENCES showcase_projects(id) ON DELETE CASCADE,
  image_id UUID NOT NULL REFERENCES media(id) ON DELETE CASCADE,
  kind TEXT NOT NULL DEFAULT 'Screenshot' CHECK (kind IN ('Screenshot','Desktop','Mobile','Dashboard','Other')),
  alt TEXT, sort_order INT NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS showcase_gallery_p ON showcase_gallery(project_id, sort_order);

-- Client accounts created by verified Google sign-in (separate from admins).
CREATE TABLE IF NOT EXISTS client_accounts (
  id SERIAL PRIMARY KEY, google_sub TEXT NOT NULL UNIQUE, email TEXT NOT NULL, name TEXT NOT NULL DEFAULT '',
  picture_url TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT now(), last_login_at TIMESTAMPTZ
);
CREATE TABLE IF NOT EXISTS client_sessions (
  id SERIAL PRIMARY KEY, account_id INT NOT NULL REFERENCES client_accounts(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE, expires_at TIMESTAMPTZ NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS showcase_registrations (
  id SERIAL PRIMARY KEY, reference TEXT NOT NULL UNIQUE,
  project_id INT NOT NULL REFERENCES showcase_projects(id) ON DELETE RESTRICT,
  account_id INT NOT NULL REFERENCES client_accounts(id) ON DELETE CASCADE,
  name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL, business_name TEXT,
  requirements TEXT NOT NULL, extra_features TEXT, timeline TEXT, budget TEXT, message TEXT,
  file_ids UUID[] NOT NULL DEFAULT '{}',
  consent BOOLEAN NOT NULL CHECK (consent),
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending','Under Review','Contacted','Discussion','Approved','In Development','Completed','Rejected','Cancelled')),
  assigned_to INT REFERENCES team_profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- one ACTIVE registration per client per project (a cancelled/rejected one may be re-submitted)
CREATE UNIQUE INDEX IF NOT EXISTS showcase_reg_unique_active ON showcase_registrations(project_id, account_id) WHERE status NOT IN ('Cancelled','Rejected');
CREATE INDEX IF NOT EXISTS showcase_reg_account ON showcase_registrations(account_id, created_at DESC);
CREATE INDEX IF NOT EXISTS showcase_reg_filter ON showcase_registrations(status, created_at DESC);

CREATE TABLE IF NOT EXISTS registration_notes (   -- internal admin notes, never exposed to clients
  id SERIAL PRIMARY KEY, registration_id INT NOT NULL REFERENCES showcase_registrations(id) ON DELETE CASCADE,
  body TEXT NOT NULL, author TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS registration_history ( -- status changes, admin replies (client-visible) and client updates
  id SERIAL PRIMARY KEY, registration_id INT NOT NULL REFERENCES showcase_registrations(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('status','admin_message','client_update')),
  status TEXT, message TEXT, actor TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS registration_history_r ON registration_history(registration_id, created_at);
CREATE INDEX IF NOT EXISTS registration_notes_r ON registration_notes(registration_id, created_at);

CREATE TABLE IF NOT EXISTS showcase_reviews (
  id SERIAL PRIMARY KEY,
  project_id INT NOT NULL REFERENCES showcase_projects(id) ON DELETE CASCADE,
  registration_id INT NOT NULL UNIQUE REFERENCES showcase_registrations(id) ON DELETE CASCADE, -- one review per completed registration
  account_id INT NOT NULL REFERENCES client_accounts(id) ON DELETE CASCADE,
  rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title TEXT NOT NULL, body TEXT NOT NULL, display_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  published BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS showcase_reviews_pub ON showcase_reviews(project_id) WHERE status='approved' AND published;

DO $$ DECLARE t TEXT; BEGIN
  FOREACH t IN ARRAY ARRAY['showcase_projects','showcase_features','showcase_gallery','client_accounts','client_sessions','showcase_registrations','registration_notes','registration_history','showcase_reviews']
  LOOP EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t); END LOOP;
END $$;

-- Files a signed-in client uploaded (ownership proof for registration reference files; private, never served publicly).
CREATE TABLE IF NOT EXISTS client_uploads (
  media_id UUID PRIMARY KEY REFERENCES media(id) ON DELETE CASCADE,
  account_id INT NOT NULL REFERENCES client_accounts(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE client_uploads ENABLE ROW LEVEL SECURITY;
