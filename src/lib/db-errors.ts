/**
 * Separates "the database is temporarily unreachable" from "this record does not exist".
 * Public pages must never answer a temporary outage with a 404, a noindex tag or a half-empty sitemap: search engines
 * would treat that as the page being gone. A thrown error produces a 5xx instead, which crawlers simply retry later.
 */
const CODES = new Set(['XX000', '53300', '53400', '57P01', '57P02', '57P03', '08000', '08001', '08003', '08004', '08006', 'ECONNREFUSED', 'ECONNRESET', 'ETIMEDOUT', 'ENOTFOUND', 'EAI_AGAIN', 'EPIPE']);
const MESSAGES = /EMAXCONN|max clients|too many clients|remaining connection slots|timeout|timed out|Connection terminated|ECONNREFUSED|ECONNRESET|ETIMEDOUT/i;

export function isTransientDbError(e: unknown): boolean {
  const code = String((e as any)?.code ?? '');
  return CODES.has(code) || MESSAGES.test(String((e as any)?.message ?? ''));
}

/** Use as `.catch(fallbackUnlessTransient(value))`: schema or data problems fall back to `value`, outages are re-thrown. */
export const fallbackUnlessTransient = <T,>(value: T) => (e: unknown): T => {
  if (isTransientDbError(e)) throw e;
  return value;
};
