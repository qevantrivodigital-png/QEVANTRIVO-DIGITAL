export const money = (n: number | null, cur: string) => (n == null ? null : new Intl.NumberFormat('en-US', { style: 'currency', currency: cur, maximumFractionDigits: 0 }).format(n));
export const cur = (cents: number, c: string) => new Intl.NumberFormat('en-US', { style: 'currency', currency: c }).format(cents / 100);
