import { z } from 'zod';
import { admin, body, fail, json } from '@/lib/api';
import { query, tx } from '@/lib/db';
import { audit, safeHref } from '@/lib/cms';

type Node = { label: string; kind: 'page' | 'service' | 'internal' | 'external' | 'dropdown'; ref?: string | null; icon?: string | null; visible: boolean; new_tab: boolean; children: Node[] };
const node: z.ZodType<Node> = z.lazy(() => z.object({
  label: z.string().trim().min(1).max(60), kind: z.enum(['page', 'service', 'internal', 'external', 'dropdown']), ref: z.string().trim().max(300).nullish(),
  icon: z.string().trim().max(30).nullish(), visible: z.boolean().default(true), new_tab: z.boolean().default(false), children: z.array(node).max(30).default([]),
}));
const menuName = z.string().regex(/^[a-z0-9-]{1,40}$/);

export const GET = admin(async (req) => {
  const menu = new URL(req.url).searchParams.get('menu') || 'header';
  if (!menuName.safeParse(menu).success) return fail('Invalid menu', 422);
  const rows = await query<any>('SELECT * FROM cms_nav_items WHERE menu=$1 ORDER BY sort_order, id', [menu]);
  const by = new Map<number, any>(); rows.forEach((r) => by.set(r.id, { ...r, children: [] })); const roots: any[] = [];
  rows.forEach((r) => (r.parent_id && by.has(r.parent_id) ? by.get(r.parent_id).children : roots).push(by.get(r.id)));
  const menus = await query<{ menu: string }>('SELECT DISTINCT menu FROM cms_nav_items ORDER BY 1');
  return json({ menu, items: roots, menus: menus.map((m) => m.menu) });
});

/** Replaces one menu with the submitted tree (max 3 levels), validated server-side. */
export const PUT = admin(async (req, { admin: me }) => {
  const d = await body(req, z.object({ menu: menuName, items: z.array(node).max(40) }));
  const pages = new Set((await query<{ slug: string }>('SELECT slug FROM cms_pages')).map((r) => r.slug));
  const svcs = new Set((await query<{ slug: string }>('SELECT slug FROM services')).map((r) => r.slug));
  const errs: string[] = [];
  const check = (n: Node, depth: number) => {
    if (depth > 3) errs.push(`"${n.label}" is nested too deep (max 3 levels)`);
    if (n.kind === 'page' && !(n.ref && pages.has(n.ref))) errs.push(`"${n.label}": choose an existing page`);
    if (n.kind === 'service' && !(n.ref && svcs.has(n.ref))) errs.push(`"${n.label}": choose an existing service`);
    if (n.kind === 'internal' && !(n.ref && /^\/(?!\/)/.test(n.ref))) errs.push(`"${n.label}": internal links must start with /`);
    if (n.kind === 'external' && !(n.ref && /^(https?:\/\/|mailto:|tel:)/i.test(n.ref) && safeHref(n.ref))) errs.push(`"${n.label}": use a full http(s), mailto: or tel: link`);
    if (n.kind === 'dropdown' && n.children.length === 0) errs.push(`"${n.label}": a dropdown needs at least one item`);
    if (n.kind !== 'dropdown' && n.children.length) errs.push(`"${n.label}": only dropdowns can have sub-items`);
    n.children.forEach((c) => check(c, depth + 1));
  };
  d.items.forEach((n) => check(n, 1));
  if (errs.length) return fail(errs[0], 422, { errors: errs });
  const prev = await query('SELECT label,kind,ref,parent_id FROM cms_nav_items WHERE menu=$1 ORDER BY sort_order,id', [d.menu]);
  await tx(async (q) => {
    await q('DELETE FROM cms_nav_items WHERE menu=$1', [d.menu]);
    let order = 0;
    const ins = async (n: Node, parent: number | null) => {
      const r = await q<{ id: number }>('INSERT INTO cms_nav_items(menu,parent_id,label,kind,ref,icon,visible,new_tab,sort_order) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id',
        [d.menu, parent, n.label, n.kind, n.kind === 'dropdown' ? null : n.ref ?? null, n.icon ?? null, n.visible, n.new_tab, order++]);
      for (const c of n.children) await ins(c, r[0].id);
    };
    for (const n of d.items) await ins(n, null);
  });
  await audit(me.email, 'Navigation Changed', 'navigation', d.menu, { items: prev.length }, { items: d.items });
  return json({ ok: true });
});
