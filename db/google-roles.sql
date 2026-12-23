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
