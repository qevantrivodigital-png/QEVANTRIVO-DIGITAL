import { query } from './db';
import { DEFAULT_CONTACT, DEFAULT_CONTENT, ContactSettings, SiteContent } from './constants';

export async function getSetting<T extends object>(key: string, defaults: T): Promise<T> {
  try {
    const rows = await query<{ value: Partial<T> }>('SELECT value FROM settings WHERE key=$1', [key]);
    return { ...defaults, ...(rows[0]?.value ?? {}) };
  } catch {
    return defaults;
  }
}

/** Like getSetting but throws on database errors (used by cached loaders so failures are not cached). */
export async function readSetting<T extends object>(key: string, defaults: T): Promise<T> {
  const rows = await query<{ value: Partial<T> }>('SELECT value FROM settings WHERE key=$1', [key]);
  return { ...defaults, ...(rows[0]?.value ?? {}) };
}

export async function setSetting(key: string, value: object) {
  await query(
    `INSERT INTO settings(key, value, updated_at) VALUES ($1,$2,now())
     ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value, updated_at=now()`,
    [key, JSON.stringify(value)],
  );
}

export const getContent = () => getSetting<SiteContent>('content', DEFAULT_CONTENT);
export const getContact = () => getSetting<ContactSettings>('contact', DEFAULT_CONTACT);
