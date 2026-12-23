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
