import type { Metadata } from 'next';
import Link from 'next/link';
import { getClient } from '@/lib/client-auth';
import { query } from '@/lib/db';
import { invoiceStatus } from '@/lib/portal';
import { PEmpty, Pill } from '@/components/portal/kit';
import { fd } from '@/components/portal/format';
import { cur } from '@/lib/format';

export const metadata: Metadata = { title: 'Invoices' };
export default async function Invoices() {
  const me = (await getClient())!;
  const rows = (await query<any>(`SELECT i.id, i.number, i.kind, i.description, i.issue_date, i.due_date, i.amount_cents, i.currency, i.status, i.paid_at, p.title AS project FROM invoices i LEFT JOIN showcase_registrations r ON r.id=i.registration_id LEFT JOIN showcase_projects p ON p.id=r.project_id WHERE i.account_id=$1 ORDER BY i.issue_date DESC, i.id DESC`, [me.id])).map((r) => ({ ...r, status: invoiceStatus(r) }));
  const paid = rows.filter((r) => r.status === 'Paid');
  return (
    <>
      <div className="pb-6 pt-4"><h1 className="text-3xl font-bold">Invoices</h1><p className="text-[#191827]/65">Invoices issued by QEVANTRIVO. Payments are recorded by our team once received.</p></div>
      {rows.length === 0 ? <PEmpty title="No invoices available" text="When we issue an invoice for your project or subscription, it will appear here." /> : (
        <div className="p-light overflow-x-auto"><table className="w-full min-w-[720px] text-sm"><thead className="text-left text-xs uppercase tracking-wide text-[#191827]/50"><tr><th className="px-5 py-3">Invoice</th><th className="px-3 py-3">Project</th><th className="px-3 py-3">Date</th><th className="px-3 py-3">Due</th><th className="px-3 py-3">Amount</th><th className="px-3 py-3">Status</th><th className="px-5 py-3" /></tr></thead>
          <tbody>{rows.map((r) => <tr key={r.id} className="border-t border-[#191827]/8"><td className="px-5 py-3 font-semibold">{r.number}<div className="text-xs font-normal text-[#191827]/50">{r.description}</div></td><td className="px-3 py-3">{r.project ?? (r.kind === 'Subscription' ? 'Subscription' : '—')}</td><td className="px-3 py-3">{fd(r.issue_date)}</td><td className="px-3 py-3">{fd(r.due_date)}</td><td className="px-3 py-3 font-semibold">{cur(r.amount_cents, r.currency)}</td><td className="px-3 py-3"><Pill>{r.status}</Pill></td>
            <td className="px-5 py-3 text-right"><Link href={`/account/invoices/${r.id}`} target="_blank" className="text-sm font-semibold text-[#8a5a0c] hover:underline">Download PDF</Link></td></tr>)}</tbody></table></div>)}
      <h2 className="mb-3 mt-10 text-2xl font-bold">Payment history</h2>
      {paid.length === 0 ? <PEmpty title="No payments recorded yet" text="Payments appear here after our team confirms them." /> : <ul className="space-y-2">{paid.map((r) => <li key={r.id} className="p-light flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm"><span><b>{r.number}</b> · {r.description}</span><span className="text-[#191827]/60">{cur(r.amount_cents, r.currency)} · paid {fd(r.paid_at)}</span></li>)}</ul>}
    </>
  );
}
