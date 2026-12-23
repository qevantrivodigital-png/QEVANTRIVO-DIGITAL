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
