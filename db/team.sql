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
