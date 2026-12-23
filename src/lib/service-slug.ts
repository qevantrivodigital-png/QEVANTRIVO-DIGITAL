import { z } from 'zod';
/** Services are dynamic now: shape is validated here, existence is enforced by foreign keys / explicit lookups. */
export const serviceSlug = z.string().trim().toLowerCase().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Invalid service').max(80);
