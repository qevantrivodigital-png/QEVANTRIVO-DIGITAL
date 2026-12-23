import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
/** Visible breadcrumb trail (matches the BreadcrumbList JSON-LD). */
export function Breadcrumbs({ items, dark = false }: { items: { name: string; href?: string }[]; dark?: boolean }) {
  return (
    <nav aria-label="Breadcrumb" className={`text-sm ${dark ? 'text-white/70' : 'text-navy/60'}`}>
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map((it, i) => (
          <li key={it.name} className="flex items-center gap-1.5">
            {it.href ? <Link href={it.href} className={`rounded px-0.5 ${dark ? 'hover:text-white' : 'hover:text-royal'}`}>{it.name}</Link> : <span aria-current="page" className={dark ? 'text-white' : 'font-medium text-navy'}>{it.name}</span>}
            {i < items.length - 1 && <ChevronRight size={14} aria-hidden className="opacity-50" />}
          </li>))}
      </ol>
    </nav>
  );
}
