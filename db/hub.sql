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
