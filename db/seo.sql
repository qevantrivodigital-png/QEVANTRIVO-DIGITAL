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
