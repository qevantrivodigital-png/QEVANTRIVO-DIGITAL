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
