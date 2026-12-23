import { btnGhost } from './ui';
export function Pager({ page, total, size, set }: { page: number; total: number; size: number; set: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / size));
  return <div className="mt-4 flex items-center justify-between text-sm text-[#a1a1aa]"><span>Page {page} of {pages} · {total} total</span><span className="flex gap-2"><button className={btnGhost} disabled={page <= 1} onClick={() => set(page - 1)}>Previous</button><button className={btnGhost} disabled={page >= pages} onClick={() => set(page + 1)}>Next</button></span></div>;
}
