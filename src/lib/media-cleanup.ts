import { query } from './db';

/** Deletes media rows that are no longer referenced by anything (only the ids just detached). Failures never break the caller. */
export async function cleanupMedia(ids: (string | null | undefined)[]) {
  for (const id of new Set(ids.filter(Boolean) as string[])) {
    await query(
      `DELETE FROM media WHERE id=$1
         AND NOT EXISTS (SELECT 1 FROM portfolio WHERE image_id=$1)
         AND NOT EXISTS (SELECT 1 FROM team_profiles WHERE photo_id=$1)
         AND NOT EXISTS (SELECT 1 FROM team_profile_projects WHERE image_id=$1)
         AND NOT EXISTS (SELECT 1 FROM showcase_projects WHERE cover_image_id=$1 OR thumb_image_id=$1 OR logo_image_id=$1)
         AND NOT EXISTS (SELECT 1 FROM showcase_gallery WHERE image_id=$1)
         AND NOT EXISTS (SELECT 1 FROM showcase_registrations WHERE $1::uuid = ANY(file_ids))
         AND NOT EXISTS (SELECT 1 FROM client_uploads WHERE media_id=$1)`, [id]).catch(() => {});
  }
}
