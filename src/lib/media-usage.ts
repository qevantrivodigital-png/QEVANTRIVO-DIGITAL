/** Single source of truth for "where is this file used". A file with no usage may be deleted; anything else is protected. */
export const USAGE = `ARRAY_REMOVE(ARRAY[
  CASE WHEN EXISTS (SELECT 1 FROM portfolio WHERE image_id=m.id) THEN 'Portfolio' END,
  CASE WHEN EXISTS (SELECT 1 FROM team_profiles WHERE photo_id=m.id) OR EXISTS (SELECT 1 FROM team_profile_projects WHERE image_id=m.id) OR EXISTS (SELECT 1 FROM team_accounts WHERE photo_id=m.id) THEN 'Team' END,
  CASE WHEN EXISTS (SELECT 1 FROM showcase_projects WHERE cover_image_id=m.id OR thumb_image_id=m.id OR logo_image_id=m.id OR seo_og_image_id=m.id) OR EXISTS (SELECT 1 FROM showcase_gallery WHERE image_id=m.id) THEN 'Showcase' END,
  CASE WHEN EXISTS (SELECT 1 FROM showcase_registrations WHERE m.id = ANY(file_ids)) OR EXISTS (SELECT 1 FROM client_uploads WHERE media_id=m.id) THEN 'Client upload' END,
  CASE WHEN EXISTS (SELECT 1 FROM services WHERE image_id=m.id) THEN 'Service' END,
  CASE WHEN EXISTS (SELECT 1 FROM cms_pages WHERE featured_image_id=m.id OR strpos(sections::text, m.id::text) > 0 OR strpos(published_sections::text, m.id::text) > 0 OR strpos(seo::text, m.id::text) > 0) THEN 'Website page' END,
  CASE WHEN EXISTS (SELECT 1 FROM settings WHERE key <> 'media_alt' AND key <> 'media_names' AND strpos(value::text, m.id::text) > 0) THEN 'Site settings' END], NULL)`;
