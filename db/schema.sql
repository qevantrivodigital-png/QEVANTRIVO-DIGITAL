CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS admins (
  id SERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL DEFAULT 'Administrator',
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('admin')),
  notify_new_inquiry BOOLEAN NOT NULL DEFAULT TRUE,
  notify_email BOOLEAN NOT NULL DEFAULT FALSE,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sessions (
  id SERIAL PRIMARY KEY,
  admin_id INT NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  ip TEXT, user_agent TEXT,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS sessions_admin_idx ON sessions(admin_id);

CREATE TABLE IF NOT EXISTS password_resets (
  id SERIAL PRIMARY KEY,
  admin_id INT NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  used BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS rate_limits (
  id BIGSERIAL PRIMARY KEY,
  bucket TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS rate_limits_idx ON rate_limits(bucket, created_at);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS services (
  slug TEXT PRIMARY KEY CHECK (slug IN ('app-development','web-development','software-development','ai-chatbot-development','ai-automation')),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  visible BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS clients (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT, company TEXT,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS clients_email_idx ON clients(lower(email));

CREATE TABLE IF NOT EXISTS inquiries (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  company TEXT,
  service_slug TEXT NOT NULL REFERENCES services(slug),
  budget TEXT,
  details TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'New' CHECK (status IN ('New','Contacted','Discussion','Proposal','In Progress','Completed','Cancelled')),
  archived BOOLEAN NOT NULL DEFAULT FALSE,
  client_id INT REFERENCES clients(id) ON DELETE SET NULL,
  ip TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS inquiries_status_idx ON inquiries(status);
CREATE INDEX IF NOT EXISTS inquiries_created_idx ON inquiries(created_at DESC);

CREATE TABLE IF NOT EXISTS inquiry_notes (
  id SERIAL PRIMARY KEY,
  inquiry_id INT NOT NULL REFERENCES inquiries(id) ON DELETE CASCADE,
  admin_id INT REFERENCES admins(id) ON DELETE SET NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS projects (
  id SERIAL PRIMARY KEY,
  client_id INT REFERENCES clients(id) ON DELETE SET NULL,
  inquiry_id INT REFERENCES inquiries(id) ON DELETE SET NULL,
  service_slug TEXT NOT NULL REFERENCES services(slug),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Planning' CHECK (status IN ('Planning','In Progress','Review','Completed','On Hold')),
  progress INT NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  deadline DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS project_history (
  id SERIAL PRIMARY KEY,
  project_id INT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  event TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mime TEXT NOT NULL,
  data BYTEA NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS portfolio (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  service_slug TEXT NOT NULL REFERENCES services(slug),
  description TEXT NOT NULL DEFAULT '',
  image_id UUID REFERENCES media(id) ON DELETE SET NULL,
  link_url TEXT,
  published BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS faqs (
  id SERIAL PRIMARY KEY,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  published BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS notifications (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  link TEXT,
  read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS activity (
  id SERIAL PRIMARY KEY,
  text TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Team module (idempotent). Named team_profiles* to stay clear of any pre-existing team_members tables. Every table has RLS enabled with no policies, like the rest of the schema.
CREATE TABLE IF NOT EXISTS team_profiles (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  full_name TEXT NOT NULL,
  job_title TEXT NOT NULL,
  department TEXT,
  is_leader BOOLEAN NOT NULL DEFAULT FALSE,
  photo_id UUID REFERENCES media(id) ON DELETE SET NULL,
  short_bio TEXT,
  summary TEXT,
  quote TEXT,
  location TEXT,
  career_start_year INT CHECK (career_start_year IS NULL OR career_start_year BETWEEN 1960 AND 2100),
  availability TEXT CHECK (availability IS NULL OR availability IN ('Available','Busy','On leave')),
  languages TEXT[] NOT NULL DEFAULT '{}',
  expertise TEXT[] NOT NULL DEFAULT '{}',
  responsibilities TEXT[] NOT NULL DEFAULT '{}',
  experience_summary TEXT,
  public_email TEXT,
  public_phone TEXT,
  linkedin_url TEXT, github_url TEXT, x_url TEXT, facebook_url TEXT, instagram_url TEXT,
  youtube_url TEXT, website_url TEXT, behance_url TEXT, dribbble_url TEXT,
  published BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INT NOT NULL DEFAULT 0,
  internal_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS team_profiles_pub_idx ON team_profiles(published, sort_order);

CREATE TABLE IF NOT EXISTS team_profile_services (
  profile_id INT NOT NULL REFERENCES team_profiles(id) ON DELETE CASCADE,
  service_slug TEXT NOT NULL REFERENCES services(slug),
  PRIMARY KEY (profile_id, service_slug)
);

CREATE TABLE IF NOT EXISTS team_profile_skills (
  id SERIAL PRIMARY KEY,
  profile_id INT NOT NULL REFERENCES team_profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  level INT CHECK (level IS NULL OR level BETWEEN 0 AND 100),
  category TEXT,
  sort_order INT NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS team_profile_skills_m_idx ON team_profile_skills(profile_id);

CREATE TABLE IF NOT EXISTS team_profile_experience (
  id SERIAL PRIMARY KEY,
  profile_id INT NOT NULL REFERENCES team_profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  company TEXT,
  start_date DATE,
  end_date DATE,
  description TEXT,
  sort_order INT NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS team_profile_experience_m_idx ON team_profile_experience(profile_id);

CREATE TABLE IF NOT EXISTS team_profile_education (
  id SERIAL PRIMARY KEY,
  profile_id INT NOT NULL REFERENCES team_profiles(id) ON DELETE CASCADE,
  degree TEXT NOT NULL,
  institution TEXT,
  start_year INT,
  end_year INT,
  description TEXT,
  sort_order INT NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS team_profile_education_m_idx ON team_profile_education(profile_id);

CREATE TABLE IF NOT EXISTS team_profile_certifications (
  id SERIAL PRIMARY KEY,
  profile_id INT NOT NULL REFERENCES team_profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  issuer TEXT,
  year INT,
  credential_url TEXT,
  sort_order INT NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS team_profile_certifications_m_idx ON team_profile_certifications(profile_id);

CREATE TABLE IF NOT EXISTS team_profile_projects (
  id SERIAL PRIMARY KEY,
  profile_id INT NOT NULL REFERENCES team_profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  role_in_project TEXT,
  service_slug TEXT REFERENCES services(slug),
  project_url TEXT,
  image_id UUID REFERENCES media(id) ON DELETE SET NULL,
  portfolio_id INT REFERENCES portfolio(id) ON DELETE SET NULL,
  published BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INT NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS team_profile_projects_m_idx ON team_profile_projects(profile_id);

CREATE TABLE IF NOT EXISTS team_profile_milestones (
  id SERIAL PRIMARY KEY,
  profile_id INT NOT NULL REFERENCES team_profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  date DATE,
  sort_order INT NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS team_profile_milestones_m_idx ON team_profile_milestones(profile_id);

ALTER TABLE public.team_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_profile_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_profile_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_profile_experience ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_profile_education ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_profile_certifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_profile_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_profile_milestones ENABLE ROW LEVEL SECURITY;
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
-- Client portal module (idempotent, additive). Does not touch existing tables. RLS enabled with no policies, like the rest of the schema.
CREATE TABLE IF NOT EXISTS registration_details (
  registration_id INT PRIMARY KEY REFERENCES showcase_registrations(id) ON DELETE CASCADE,
  start_date DATE, due_date DATE, objectives TEXT, tech_stack TEXT, deployment TEXT, budget_note TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS registration_milestones (
  id SERIAL PRIMARY KEY, registration_id INT NOT NULL REFERENCES showcase_registrations(id) ON DELETE CASCADE,
  title TEXT NOT NULL, description TEXT, position INT NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending','In Progress','Done')),
  due_date DATE, completed_at TIMESTAMPTZ, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS reg_milestones_r ON registration_milestones(registration_id, position);
CREATE TABLE IF NOT EXISTS registration_tasks (
  id SERIAL PRIMARY KEY, registration_id INT NOT NULL REFERENCES showcase_registrations(id) ON DELETE CASCADE,
  title TEXT NOT NULL, description TEXT, assignee_id INT REFERENCES team_profiles(id) ON DELETE SET NULL, due_date DATE,
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending','Ongoing','Accepted','Completed')),
  percent INT NOT NULL DEFAULT 0 CHECK (percent BETWEEN 0 AND 100),
  completed_at TIMESTAMPTZ, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS reg_tasks_r ON registration_tasks(registration_id, created_at);
-- Private documents (PDF / images, max 5 MB). Only ever served through an ownership-checked API.
CREATE TABLE IF NOT EXISTS registration_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), registration_id INT NOT NULL REFERENCES showcase_registrations(id) ON DELETE CASCADE,
  name TEXT NOT NULL, kind TEXT NOT NULL DEFAULT 'Document' CHECK (kind IN ('Document','Design','Development','Invoice','Delivery','Upload')),
  mime TEXT NOT NULL, size INT NOT NULL, data BYTEA NOT NULL,
  uploaded_by TEXT NOT NULL CHECK (uploaded_by IN ('team','client')), created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS reg_files_r ON registration_files(registration_id, created_at DESC);
-- registration_id NULL = general support conversation
CREATE TABLE IF NOT EXISTS portal_messages (
  id SERIAL PRIMARY KEY, account_id INT NOT NULL REFERENCES client_accounts(id) ON DELETE CASCADE,
  registration_id INT REFERENCES showcase_registrations(id) ON DELETE CASCADE,
  sender TEXT NOT NULL CHECK (sender IN ('client','team')), sender_name TEXT NOT NULL, body TEXT NOT NULL,
  file_id UUID REFERENCES registration_files(id) ON DELETE SET NULL,
  read_by_client BOOLEAN NOT NULL DEFAULT FALSE, read_by_admin BOOLEAN NOT NULL DEFAULT FALSE, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS portal_messages_a ON portal_messages(account_id, registration_id, created_at);
CREATE TABLE IF NOT EXISTS client_notifications (
  id SERIAL PRIMARY KEY, account_id INT NOT NULL REFERENCES client_accounts(id) ON DELETE CASCADE,
  title TEXT NOT NULL, body TEXT NOT NULL DEFAULT '', link TEXT, read BOOLEAN NOT NULL DEFAULT FALSE, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS client_notifications_a ON client_notifications(account_id, created_at DESC);
CREATE TABLE IF NOT EXISTS client_profiles (
  account_id INT PRIMARY KEY REFERENCES client_accounts(id) ON DELETE CASCADE,
  display_name TEXT, phone TEXT, company TEXT, business_info TEXT,
  notify_email BOOLEAN NOT NULL DEFAULT TRUE, notify_messages BOOLEAN NOT NULL DEFAULT TRUE, updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- Invoices are recorded by an admin. No payment provider is connected, so "Paid" is set manually by an admin and is never inferred.
CREATE TABLE IF NOT EXISTS invoices (
  id SERIAL PRIMARY KEY, number TEXT NOT NULL UNIQUE, account_id INT NOT NULL REFERENCES client_accounts(id) ON DELETE CASCADE,
  registration_id INT REFERENCES showcase_registrations(id) ON DELETE SET NULL, kind TEXT NOT NULL DEFAULT 'Project' CHECK (kind IN ('Project','Subscription')),
  description TEXT NOT NULL, issue_date DATE NOT NULL DEFAULT CURRENT_DATE, due_date DATE NOT NULL,
  amount_cents INT NOT NULL CHECK (amount_cents >= 0), currency TEXT NOT NULL DEFAULT 'USD' CHECK (char_length(currency) = 3),
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending','Paid','Cancelled')),
  paid_at TIMESTAMPTZ, payment_note TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS invoices_a ON invoices(account_id, issue_date DESC);
CREATE TABLE IF NOT EXISTS client_subscriptions (
  account_id INT PRIMARY KEY REFERENCES client_accounts(id) ON DELETE CASCADE,
  plan_name TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active','Paused','Past due','Cancelled')),
  billing_cycle TEXT NOT NULL DEFAULT 'Monthly' CHECK (billing_cycle IN ('Monthly','Quarterly','Yearly')),
  price_cents INT NOT NULL DEFAULT 0 CHECK (price_cents >= 0), currency TEXT NOT NULL DEFAULT 'USD', next_renewal DATE,
  features TEXT[] NOT NULL DEFAULT '{}', updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS meetings (
  id SERIAL PRIMARY KEY, account_id INT NOT NULL REFERENCES client_accounts(id) ON DELETE CASCADE,
  registration_id INT REFERENCES showcase_registrations(id) ON DELETE SET NULL,
  meeting_type TEXT NOT NULL CHECK (meeting_type IN ('Discovery call','Project review','Support call')),
  starts_at TIMESTAMPTZ NOT NULL, duration_min INT NOT NULL DEFAULT 30, notes TEXT,
  status TEXT NOT NULL DEFAULT 'Requested' CHECK (status IN ('Requested','Confirmed','Cancelled','Completed')),
  meeting_link TEXT, admin_note TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- prevents double-booking a time slot
CREATE UNIQUE INDEX IF NOT EXISTS meetings_slot ON meetings(starts_at) WHERE status IN ('Requested','Confirmed');
CREATE INDEX IF NOT EXISTS meetings_a ON meetings(account_id, starts_at);

DO $$ DECLARE t TEXT; BEGIN
  FOREACH t IN ARRAY ARRAY['registration_details','registration_milestones','registration_tasks','registration_files','portal_messages','client_notifications','client_profiles','invoices','client_subscriptions','meetings']
  LOOP EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t); END LOOP;
END $$;
-- Pricing plans, offers and client requests (idempotent, additive; RLS enabled with no policies). No sample data is inserted.
CREATE TABLE IF NOT EXISTS pricing_plans (
  id SERIAL PRIMARY KEY, service_slug TEXT NOT NULL REFERENCES services(slug),
  name TEXT NOT NULL, tagline TEXT NOT NULL DEFAULT '',
  price NUMERIC(12,2) CHECK (price IS NULL OR price >= 0),               -- NULL = "Custom quote"
  currency TEXT NOT NULL DEFAULT 'USD' CHECK (char_length(currency) = 3),
  billing TEXT NOT NULL DEFAULT 'One-time' CHECK (billing IN ('One-time','Monthly','Yearly','Custom')),
  features TEXT[] NOT NULL DEFAULT '{}', delivery_days INT CHECK (delivery_days IS NULL OR delivery_days BETWEEN 1 AND 1500),
  popular BOOLEAN NOT NULL DEFAULT FALSE, status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','archived')),
  sort_order INT NOT NULL DEFAULT 0, created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS pricing_plans_svc ON pricing_plans(service_slug) WHERE status='published';
CREATE TABLE IF NOT EXISTS offers (
  id SERIAL PRIMARY KEY, title TEXT NOT NULL, description TEXT NOT NULL DEFAULT '',
  service_slug TEXT REFERENCES services(slug),                              -- NULL = any service
  plan_id INT REFERENCES pricing_plans(id) ON DELETE SET NULL,
  discount_type TEXT NOT NULL DEFAULT 'none' CHECK (discount_type IN ('none','percent','amount')),
  discount_value NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (discount_value >= 0),
  code TEXT, starts_on DATE, ends_on DATE, terms TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (discount_type <> 'percent' OR discount_value <= 100), CHECK (ends_on IS NULL OR starts_on IS NULL OR ends_on >= starts_on)
);
CREATE TABLE IF NOT EXISTS plan_registrations (
  id SERIAL PRIMARY KEY, reference TEXT NOT NULL UNIQUE, account_id INT NOT NULL REFERENCES client_accounts(id) ON DELETE CASCADE,
  plan_id INT REFERENCES pricing_plans(id) ON DELETE SET NULL, offer_id INT REFERENCES offers(id) ON DELETE SET NULL,
  item_title TEXT NOT NULL, service_slug TEXT, price_snapshot TEXT,           -- what the client saw when registering
  name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT, requirements TEXT,
  status TEXT NOT NULL DEFAULT 'New' CHECK (status IN ('New','Contacted','In Discussion','Converted','Closed')),
  admin_note TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS plan_reg_acc ON plan_registrations(account_id, created_at DESC);
-- one open request per client per plan/offer pair
CREATE UNIQUE INDEX IF NOT EXISTS plan_reg_open ON plan_registrations(account_id, coalesce(plan_id,0), coalesce(offer_id,0)) WHERE status <> 'Closed';
ALTER TABLE pricing_plans ENABLE ROW LEVEL SECURITY; ALTER TABLE offers ENABLE ROW LEVEL SECURITY; ALTER TABLE plan_registrations ENABLE ROW LEVEL SECURITY;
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
-- Per-item SEO fields (additive, nullable; no data is changed or removed). Run with `npm run migrate`.
ALTER TABLE showcase_projects ADD COLUMN IF NOT EXISTS seo_keywords TEXT;
ALTER TABLE showcase_projects ADD COLUMN IF NOT EXISTS seo_canonical TEXT;
ALTER TABLE showcase_projects ADD COLUMN IF NOT EXISTS seo_og_image_id UUID REFERENCES media(id) ON DELETE SET NULL;
ALTER TABLE showcase_projects ADD COLUMN IF NOT EXISTS seo_noindex BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE services ADD COLUMN IF NOT EXISTS seo_title TEXT;
ALTER TABLE services ADD COLUMN IF NOT EXISTS seo_description TEXT;
ALTER TABLE services ADD COLUMN IF NOT EXISTS seo_keywords TEXT;
ALTER TABLE services ADD COLUMN IF NOT EXISTS seo_noindex BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE team_profiles ADD COLUMN IF NOT EXISTS seo_title TEXT;
ALTER TABLE team_profiles ADD COLUMN IF NOT EXISTS seo_description TEXT;
ALTER TABLE team_profiles ADD COLUMN IF NOT EXISTS photo_alt TEXT;
ALTER TABLE team_profiles ADD COLUMN IF NOT EXISTS seo_noindex BOOLEAN NOT NULL DEFAULT FALSE;

-- Collaboration Hub
-- Smart Project Collaboration Hub (idempotent, additive). Existing tables keep their data; only new nullable/defaulted columns are added.
CREATE TABLE IF NOT EXISTS milestone_deliverables (
  id SERIAL PRIMARY KEY,
  registration_id INT NOT NULL REFERENCES showcase_registrations(id) ON DELETE CASCADE,
  milestone_id INT NOT NULL REFERENCES registration_milestones(id) ON DELETE CASCADE,
  version INT NOT NULL DEFAULT 1,
  title TEXT NOT NULL, note TEXT,
  status TEXT NOT NULL DEFAULT 'Submitted' CHECK (status IN ('Submitted','Approved','Revision Requested')),
  submitted_by TEXT, submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  reviewed_at TIMESTAMPTZ, review_comment TEXT,
  UNIQUE (milestone_id, version)
);
CREATE INDEX IF NOT EXISTS deliverables_reg ON milestone_deliverables(registration_id, submitted_at DESC);
CREATE TABLE IF NOT EXISTS deliverable_files (
  deliverable_id INT NOT NULL REFERENCES milestone_deliverables(id) ON DELETE CASCADE,
  file_id UUID NOT NULL REFERENCES registration_files(id) ON DELETE CASCADE,
  PRIMARY KEY (deliverable_id, file_id)
);
-- Client-visible timeline. Never holds internal notes.
CREATE TABLE IF NOT EXISTS project_activity (
  id SERIAL PRIMARY KEY,
  registration_id INT NOT NULL REFERENCES showcase_registrations(id) ON DELETE CASCADE,
  kind TEXT NOT NULL, title TEXT NOT NULL, detail TEXT,
  actor TEXT NOT NULL CHECK (actor IN ('team','client')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS project_activity_reg ON project_activity(registration_id, created_at DESC);
ALTER TABLE registration_milestones ADD COLUMN IF NOT EXISTS review_status TEXT NOT NULL DEFAULT 'None';
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='reg_milestones_review_status_chk') THEN
    ALTER TABLE registration_milestones ADD CONSTRAINT reg_milestones_review_status_chk CHECK (review_status IN ('None','Awaiting Review','Revision Requested','Approved'));
  END IF;
END $$;
ALTER TABLE registration_milestones ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ;
-- Final files are released to the client only after the project is marked Completed.
ALTER TABLE registration_files ADD COLUMN IF NOT EXISTS is_final BOOLEAN NOT NULL DEFAULT FALSE;
DO $$ DECLARE t TEXT; BEGIN
  FOREACH t IN ARRAY ARRAY['milestone_deliverables','deliverable_files','project_activity'] LOOP EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t); END LOOP;
END $$;

-- Team Member Portal
-- Team Member Portal & Employee Dashboard (idempotent, additive, REVIEW BEFORE RUNNING ON ANY LIVE DATABASE).
-- Reuses: team_profiles (identity), registration_tasks (tasks), showcase_registrations (projects), registration_milestones, registration_history, notifications (admin).
-- New private tables are never exposed on the public website. RLS is enabled with no policies, like the rest of the schema.

CREATE TABLE IF NOT EXISTS team_accounts (
  id SERIAL PRIMARY KEY,
  profile_id INT NOT NULL UNIQUE REFERENCES team_profiles(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  password_hash TEXT,
  status TEXT NOT NULL DEFAULT 'Invited' CHECK (status IN ('Invited','Profile Incomplete','Pending Approval','Approved','Rejected','Suspended')),
  archived BOOLEAN NOT NULL DEFAULT FALSE,
  rejection_reason TEXT,
  role TEXT NOT NULL DEFAULT 'Member' CHECK (role IN ('Member','Team Lead')),
  permissions JSONB NOT NULL DEFAULT '{"view_client_name": false, "project_discussions": true}',
  designation TEXT, department TEXT,
  employment_type TEXT CHECK (employment_type IS NULL OR employment_type IN ('Full-time','Part-time','Contract','Intern','Freelance')),
  joining_date DATE,
  skills TEXT[] NOT NULL DEFAULT '{}',
  phone TEXT, bio TEXT, location TEXT,
  experience JSONB NOT NULL DEFAULT '[]',
  portfolio_links JSONB NOT NULL DEFAULT '[]',
  social_links JSONB NOT NULL DEFAULT '{}',
  photo_id UUID REFERENCES media(id) ON DELETE SET NULL,
  notify_prefs JSONB NOT NULL DEFAULT '{"tasks": true, "messages": true, "reviews": true}',
  public_sync_pending BOOLEAN NOT NULL DEFAULT FALSE,
  last_seen_at TIMESTAMPTZ, last_login_at TIMESTAMPTZ, approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS team_accounts_email ON team_accounts (lower(email));
CREATE INDEX IF NOT EXISTS team_accounts_status ON team_accounts (status, archived);

CREATE TABLE IF NOT EXISTS team_invitations (
  id SERIAL PRIMARY KEY, account_id INT NOT NULL REFERENCES team_accounts(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE, expires_at TIMESTAMPTZ NOT NULL, used_at TIMESTAMPTZ, revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS team_invitations_acc ON team_invitations(account_id);
CREATE TABLE IF NOT EXISTS team_sessions (
  id SERIAL PRIMARY KEY, account_id INT NOT NULL REFERENCES team_accounts(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE, expires_at TIMESTAMPTZ NOT NULL, user_agent TEXT, ip TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), last_used_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS team_sessions_acc ON team_sessions(account_id);
CREATE TABLE IF NOT EXISTS team_password_resets (
  id SERIAL PRIMARY KEY, account_id INT NOT NULL REFERENCES team_accounts(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE, expires_at TIMESTAMPTZ NOT NULL, used_at TIMESTAMPTZ, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tasks: reuse registration_tasks. Widen the status set to the member workflow and add additive planning fields.
DO $$ DECLARE c TEXT; BEGIN
  FOR c IN SELECT conname FROM pg_constraint WHERE conrelid='registration_tasks'::regclass AND contype='c' AND pg_get_constraintdef(oid) LIKE '%Ongoing%' AND pg_get_constraintdef(oid) NOT LIKE '%Under Review%'
  LOOP EXECUTE format('ALTER TABLE registration_tasks DROP CONSTRAINT %I', c); END LOOP;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='registration_tasks_status_v2') THEN
    ALTER TABLE registration_tasks ADD CONSTRAINT registration_tasks_status_v2 CHECK (status IN ('Pending','Accepted','Ongoing','Under Review','Revision Required','Completed'));
  END IF;
END $$;
ALTER TABLE registration_tasks ADD COLUMN IF NOT EXISTS priority TEXT NOT NULL DEFAULT 'Medium';
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='registration_tasks_priority_chk') THEN
  ALTER TABLE registration_tasks ADD CONSTRAINT registration_tasks_priority_chk CHECK (priority IN ('Low','Medium','High','Urgent')); END IF; END $$;
ALTER TABLE registration_tasks ADD COLUMN IF NOT EXISTS estimated_hours NUMERIC(6,1);
ALTER TABLE registration_tasks ADD COLUMN IF NOT EXISTS admin_instructions TEXT;
ALTER TABLE registration_tasks ADD COLUMN IF NOT EXISTS assigned_at TIMESTAMPTZ NOT NULL DEFAULT now();
ALTER TABLE registration_tasks ADD COLUMN IF NOT EXISTS accepted_at TIMESTAMPTZ;
ALTER TABLE registration_tasks ADD COLUMN IF NOT EXISTS started_at TIMESTAMPTZ;
ALTER TABLE registration_tasks ADD COLUMN IF NOT EXISTS submitted_at TIMESTAMPTZ;
CREATE INDEX IF NOT EXISTS reg_tasks_assignee ON registration_tasks(assignee_id, status);

-- Private files (task attachments and deliverables). Never served publicly; only through ownership-checked APIs.
CREATE TABLE IF NOT EXISTS team_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id INT REFERENCES team_accounts(id) ON DELETE SET NULL,
  registration_id INT REFERENCES showcase_registrations(id) ON DELETE CASCADE,
  task_id INT REFERENCES registration_tasks(id) ON DELETE CASCADE,
  name TEXT NOT NULL, mime TEXT NOT NULL, size INT NOT NULL, data BYTEA NOT NULL,
  uploaded_by TEXT NOT NULL CHECK (uploaded_by IN ('member','admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS team_files_task ON team_files(task_id);
CREATE INDEX IF NOT EXISTS team_files_acc ON team_files(account_id, created_at DESC);

-- Task history, work notes and feedback (never overwritten).
CREATE TABLE IF NOT EXISTS team_task_events (
  id SERIAL PRIMARY KEY, task_id INT NOT NULL REFERENCES registration_tasks(id) ON DELETE CASCADE,
  account_id INT REFERENCES team_accounts(id) ON DELETE SET NULL,
  actor TEXT NOT NULL CHECK (actor IN ('member','admin','system')),
  kind TEXT NOT NULL CHECK (kind IN ('assigned','status','progress','note','feedback','response')),
  body TEXT, from_status TEXT, to_status TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS team_task_events_task ON team_task_events(task_id, created_at DESC);

-- Deliverables: every submission is a new version row; nothing is overwritten.
CREATE TABLE IF NOT EXISTS team_deliverables (
  id SERIAL PRIMARY KEY, account_id INT NOT NULL REFERENCES team_accounts(id) ON DELETE CASCADE,
  task_id INT NOT NULL REFERENCES registration_tasks(id) ON DELETE CASCADE,
  registration_id INT NOT NULL REFERENCES showcase_registrations(id) ON DELETE CASCADE,
  milestone_id INT REFERENCES registration_milestones(id) ON DELETE SET NULL,
  version INT NOT NULL DEFAULT 1, description TEXT NOT NULL, notes TEXT,
  status TEXT NOT NULL DEFAULT 'Submitted' CHECK (status IN ('Submitted','Under Review','Approved','Revision Requested')),
  admin_feedback TEXT, internal_note TEXT,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(), reviewed_at TIMESTAMPTZ,
  UNIQUE (task_id, version)
);
CREATE INDEX IF NOT EXISTS team_deliverables_acc ON team_deliverables(account_id, submitted_at DESC);
CREATE INDEX IF NOT EXISTS team_deliverables_status ON team_deliverables(status, submitted_at DESC);
CREATE TABLE IF NOT EXISTS team_deliverable_files (
  deliverable_id INT NOT NULL REFERENCES team_deliverables(id) ON DELETE CASCADE,
  file_id UUID NOT NULL REFERENCES team_files(id) ON DELETE CASCADE, PRIMARY KEY (deliverable_id, file_id)
);

-- Messaging: scope direct (admin and one member), task, project. Reads tracked per member.
CREATE TABLE IF NOT EXISTS team_messages (
  id SERIAL PRIMARY KEY, scope TEXT NOT NULL CHECK (scope IN ('direct','task','project')),
  account_id INT REFERENCES team_accounts(id) ON DELETE CASCADE,
  task_id INT REFERENCES registration_tasks(id) ON DELETE CASCADE,
  registration_id INT REFERENCES showcase_registrations(id) ON DELETE CASCADE,
  sender TEXT NOT NULL CHECK (sender IN ('admin','member')), sender_account_id INT REFERENCES team_accounts(id) ON DELETE SET NULL, sender_name TEXT NOT NULL,
  body TEXT NOT NULL, file_id UUID REFERENCES team_files(id) ON DELETE SET NULL,
  read_by_admin BOOLEAN NOT NULL DEFAULT FALSE, created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK ((scope='direct' AND account_id IS NOT NULL) OR (scope='task' AND task_id IS NOT NULL) OR (scope='project' AND registration_id IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS team_messages_direct ON team_messages(account_id, created_at) WHERE scope='direct';
CREATE INDEX IF NOT EXISTS team_messages_task ON team_messages(task_id, created_at) WHERE scope='task';
CREATE INDEX IF NOT EXISTS team_messages_project ON team_messages(registration_id, created_at) WHERE scope='project';
CREATE TABLE IF NOT EXISTS team_message_reads (
  message_id INT NOT NULL REFERENCES team_messages(id) ON DELETE CASCADE, account_id INT NOT NULL REFERENCES team_accounts(id) ON DELETE CASCADE,
  read_at TIMESTAMPTZ NOT NULL DEFAULT now(), PRIMARY KEY (message_id, account_id)
);

CREATE TABLE IF NOT EXISTS team_notifications (
  id SERIAL PRIMARY KEY, account_id INT NOT NULL REFERENCES team_accounts(id) ON DELETE CASCADE,
  title TEXT NOT NULL, body TEXT, link TEXT, kind TEXT NOT NULL DEFAULT 'general', read BOOLEAN NOT NULL DEFAULT FALSE, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS team_notifications_acc ON team_notifications(account_id, read, created_at DESC);

-- Attendance. All timestamps are server-generated. One active session per member (partial unique index).
CREATE TABLE IF NOT EXISTS team_attendance (
  id SERIAL PRIMARY KEY, account_id INT NOT NULL REFERENCES team_accounts(id) ON DELETE CASCADE,
  clock_in TIMESTAMPTZ NOT NULL DEFAULT now(), clock_out TIMESTAMPTZ,
  break_started_at TIMESTAMPTZ, break_seconds INT NOT NULL DEFAULT 0,
  CHECK (clock_out IS NULL OR clock_out >= clock_in)
);
CREATE UNIQUE INDEX IF NOT EXISTS team_attendance_one_active ON team_attendance(account_id) WHERE clock_out IS NULL;
CREATE INDEX IF NOT EXISTS team_attendance_acc ON team_attendance(account_id, clock_in DESC);

CREATE TABLE IF NOT EXISTS team_activity_logs (
  id SERIAL PRIMARY KEY, account_id INT REFERENCES team_accounts(id) ON DELETE CASCADE,
  actor TEXT NOT NULL CHECK (actor IN ('member','admin','system')), action TEXT NOT NULL, detail TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS team_activity_acc ON team_activity_logs(account_id, created_at DESC);

DO $$ DECLARE t TEXT; BEGIN
  FOREACH t IN ARRAY ARRAY['team_accounts','team_invitations','team_sessions','team_password_resets','team_files','team_task_events','team_deliverables','team_deliverable_files','team_messages','team_message_reads','team_notifications','team_attendance','team_activity_logs']
  LOOP EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t); END LOOP;
END $$;

-- AI Smart Workforce
-- AI Smart Workforce & Project Intelligence. Additive and idempotent. Review before running on Supabase.
ALTER TABLE team_accounts ADD COLUMN IF NOT EXISTS on_leave_until DATE;
ALTER TABLE team_accounts ADD COLUMN IF NOT EXISTS weekly_capacity_hours INT NOT NULL DEFAULT 40 CHECK (weekly_capacity_hours BETWEEN 1 AND 80);
ALTER TABLE registration_tasks ADD COLUMN IF NOT EXISTS start_date DATE;
ALTER TABLE registration_tasks ADD COLUMN IF NOT EXISTS required_skills TEXT[] NOT NULL DEFAULT '{}';
ALTER TABLE registration_tasks ADD COLUMN IF NOT EXISTS completion_requirements TEXT;

CREATE TABLE IF NOT EXISTS task_dependencies (
  task_id INT NOT NULL REFERENCES registration_tasks(id) ON DELETE CASCADE,
  depends_on_task_id INT NOT NULL REFERENCES registration_tasks(id) ON DELETE CASCADE,
  PRIMARY KEY (task_id, depends_on_task_id), CHECK (task_id <> depends_on_task_id));
CREATE INDEX IF NOT EXISTS task_dep_on ON task_dependencies(depends_on_task_id);

CREATE TABLE IF NOT EXISTS team_daily_plans (
  id SERIAL PRIMARY KEY, account_id INT NOT NULL REFERENCES team_accounts(id) ON DELETE CASCADE, plan_date DATE NOT NULL,
  items JSONB NOT NULL DEFAULT '[]', status TEXT NOT NULL DEFAULT 'Accepted' CHECK (status IN ('Accepted','Modified')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), UNIQUE (account_id, plan_date));

CREATE TABLE IF NOT EXISTS project_summaries (
  id SERIAL PRIMARY KEY, registration_id INT NOT NULL REFERENCES showcase_registrations(id) ON DELETE CASCADE,
  body TEXT NOT NULL, facts JSONB NOT NULL DEFAULT '{}', generated_by TEXT NOT NULL DEFAULT 'rules' CHECK (generated_by IN ('rules','ai')),
  status TEXT NOT NULL DEFAULT 'Draft' CHECK (status IN ('Draft','Published','Discarded')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), published_at TIMESTAMPTZ);
CREATE INDEX IF NOT EXISTS project_summaries_r ON project_summaries(registration_id, status, created_at DESC);

CREATE TABLE IF NOT EXISTS workforce_alerts (dedupe_key TEXT PRIMARY KEY, kind TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS workforce_meta (key TEXT PRIMARY KEY, value TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS ai_workforce_logs (
  id SERIAL PRIMARY KEY, role TEXT NOT NULL CHECK (role IN ('admin','member','client')), actor_id INT, scope TEXT NOT NULL,
  question TEXT, used_ai BOOLEAN NOT NULL DEFAULT false, flagged BOOLEAN NOT NULL DEFAULT false, created_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS ai_wf_logs_at ON ai_workforce_logs(created_at DESC);

CREATE INDEX IF NOT EXISTS reg_tasks_assignee_status ON registration_tasks(assignee_id, status);
CREATE INDEX IF NOT EXISTS reg_tasks_reg_status ON registration_tasks(registration_id, status);
CREATE INDEX IF NOT EXISTS reg_tasks_open_due ON registration_tasks(due_date) WHERE status <> 'Completed';
DO $$ DECLARE t text; BEGIN
  FOREACH t IN ARRAY ARRAY['task_dependencies','team_daily_plans','project_summaries','workforce_alerts','workforce_meta','ai_workforce_logs'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t); END LOOP; END $$;

-- Google roles / Admin management
-- Google sign-in for all roles + Primary Admin / Admin management (idempotent; review before applying to any shared database)
ALTER TABLE admins ADD COLUMN IF NOT EXISTS is_primary BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE admins ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'Active';
ALTER TABLE admins ADD COLUMN IF NOT EXISTS google_sub TEXT;
ALTER TABLE admins ADD COLUMN IF NOT EXISTS added_by INT REFERENCES admins(id) ON DELETE SET NULL;
ALTER TABLE admins ADD COLUMN IF NOT EXISTS revoked_at TIMESTAMPTZ;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='admins_status_check') THEN
    ALTER TABLE admins ADD CONSTRAINT admins_status_check CHECK (status IN ('Active','Revoked'));
  END IF;
END $$;
CREATE UNIQUE INDEX IF NOT EXISTS admins_one_primary ON admins ((true)) WHERE is_primary;
CREATE UNIQUE INDEX IF NOT EXISTS admins_google_sub_uq ON admins (google_sub) WHERE google_sub IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS admins_email_lower_uq ON admins (lower(email));
-- The first (oldest) existing admin becomes the Primary Admin, only if no primary exists yet.
UPDATE admins SET is_primary = TRUE WHERE id = (SELECT min(id) FROM admins) AND NOT EXISTS (SELECT 1 FROM admins WHERE is_primary);

-- Database-level guard: the Primary Admin can never be deleted, revoked, demoted or have a second primary created by a normal statement.
CREATE OR REPLACE FUNCTION admins_primary_guard() RETURNS trigger AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.is_primary THEN RAISE EXCEPTION 'The Primary Admin cannot be deleted'; END IF;
    RETURN OLD;
  END IF;
  IF OLD.is_primary AND (NEW.is_primary IS DISTINCT FROM TRUE OR NEW.status <> 'Active') THEN RAISE EXCEPTION 'The Primary Admin cannot be demoted or revoked'; END IF;
  IF NOT OLD.is_primary AND NEW.is_primary THEN RAISE EXCEPTION 'A secondary admin cannot become the Primary Admin'; END IF;
  RETURN NEW;
END $$ LANGUAGE plpgsql;
DROP TRIGGER IF EXISTS admins_primary_guard_t ON admins;
CREATE TRIGGER admins_primary_guard_t BEFORE UPDATE OR DELETE ON admins FOR EACH ROW EXECUTE FUNCTION admins_primary_guard();

CREATE TABLE IF NOT EXISTS admin_audit (
  id BIGSERIAL PRIMARY KEY,
  actor_id INT REFERENCES admins(id) ON DELETE SET NULL,
  actor_email TEXT,
  action TEXT NOT NULL,
  target_email TEXT,
  detail TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS admin_audit_created ON admin_audit (created_at DESC);
ALTER TABLE admin_audit ENABLE ROW LEVEL SECURITY;

ALTER TABLE team_accounts ADD COLUMN IF NOT EXISTS google_sub TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS team_accounts_google_sub_uq ON team_accounts (google_sub) WHERE google_sub IS NOT NULL;

-- Performance indexes
-- Performance indexes (idempotent, additive only: no data or schema changes). Review before applying to a shared database.
-- Admin bell / notification counts and latest list
CREATE INDEX IF NOT EXISTS notifications_created_desc ON notifications (created_at DESC);
CREATE INDEX IF NOT EXISTS notifications_unread ON notifications (id) WHERE NOT read;
-- Admin dashboard "recent activity"
CREATE INDEX IF NOT EXISTS activity_created_desc ON activity (created_at DESC);
-- Admin inquiries: default (non-archived) list ordered by newest, and the "New" counter
CREATE INDEX IF NOT EXISTS inquiries_active_created ON inquiries (created_at DESC) WHERE NOT archived;
CREATE INDEX IF NOT EXISTS inquiries_new_active ON inquiries (id) WHERE status='New' AND NOT archived;
-- Admin registrations: list by newest, status counters
CREATE INDEX IF NOT EXISTS showcase_reg_created_desc ON showcase_registrations (created_at DESC);
CREATE INDEX IF NOT EXISTS showcase_reg_status ON showcase_registrations (status);
ANALYZE notifications; ANALYZE activity; ANALYZE inquiries; ANALYZE showcase_registrations;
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
