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
