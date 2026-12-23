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
