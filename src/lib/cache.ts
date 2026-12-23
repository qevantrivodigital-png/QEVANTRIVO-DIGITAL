import { unstable_cache, revalidateTag } from 'next/cache';

/**
 * Server-side cache for PUBLIC website data only (never per-user or admin data).
 * Entries expire after `ttl` seconds and are all dropped the moment any admin change succeeds (see admin() in lib/api.ts), so edits show up immediately.
 * The wrapped function must return JSON-safe data and must THROW on failure so that errors are never cached.
 */
export const PUBLIC_TAG = 'public-content';
export function cachedPublic<A extends unknown[], R>(name: string, fn: (...a: A) => Promise<R>, ttl = 120) {
  return unstable_cache(fn, [`public:${name}`], { tags: [PUBLIC_TAG], revalidate: ttl });
}
export const invalidatePublic = () => { try { revalidateTag(PUBLIC_TAG); } catch { /* outside a request scope (scripts) */ } };
