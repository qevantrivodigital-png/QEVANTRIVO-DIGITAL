// Client-safe helpers (no database imports).
export type OfferLike = { discount_type: 'none' | 'percent' | 'amount'; discount_value: number | string; starts_on?: string | null; ends_on?: string | null; status?: string };
export function applyOffer(price: number | null, o: Pick<OfferLike, 'discount_type' | 'discount_value'> | null) {
  if (price == null || !o || o.discount_type === 'none') return { final: price, saved: 0 };
  const v = Number(o.discount_value);
  const final = o.discount_type === 'percent' ? price * (1 - v / 100) : Math.max(0, price - v);
  const r = Math.round(final * 100) / 100; return { final: r, saved: Math.round((price - r) * 100) / 100 };
}
export const discountLabel = (o: Pick<OfferLike, 'discount_type' | 'discount_value'>) => (o.discount_type === 'percent' ? `${Number(o.discount_value)}% off` : o.discount_type === 'amount' ? `${Number(o.discount_value)} off` : 'Special offer');
export const fmtMoney = (n: number | null, cur: string) => (n == null ? 'Custom quote' : new Intl.NumberFormat('en-US', { style: 'currency', currency: cur, maximumFractionDigits: n % 1 ? 2 : 0 }).format(n));
export const BILLING_SUFFIX: Record<string, string> = { 'One-time': '', Monthly: ' / month', Yearly: ' / year', Custom: '' };
