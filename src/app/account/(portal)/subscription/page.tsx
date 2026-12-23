import type { Metadata } from 'next';
import Link from 'next/link';
import { Check } from 'lucide-react';
import { getClient } from '@/lib/client-auth';
import { one, query } from '@/lib/db';
import { PEmpty, Pill } from '@/components/portal/kit';
import { fd } from '@/components/portal/format';
import { cur } from '@/lib/format';

export const metadata: Metadata = { title: 'Subscription' };
export default async function Subscription() {
  const me = (await getClient())!;
  const s = await one<any>('SELECT plan_name, status, billing_cycle, price_cents, currency, next_renewal, features FROM client_subscriptions WHERE account_id=$1', [me.id]);
  const hist = await query<any>(`SELECT number, description, issue_date, amount_cents, currency, status FROM invoices WHERE account_id=$1 AND kind='Subscription' ORDER BY issue_date DESC LIMIT 24`, [me.id]);
  return (
    <>
      <div className="pb-6 pt-4"><h1 className="text-3xl font-bold">Subscription</h1><p className="text-[#191827]/65">Your plan, renewal date and billing history.</p></div>
      {!s ? <PEmpty title="No active subscription" text="You're on pay-as-you-go. Ask us about a maintenance or support plan for your project." href="/account/support" cta="Talk to us" /> : (
        <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
          <div className="p-dark p-7"><div className="flex items-start justify-between gap-3"><div><p className="text-sm text-[#A9A6B5]">Current plan</p><h2 className="text-3xl font-bold">{s.plan_name}</h2></div><Pill>{s.status}</Pill></div>
            <p className="mt-4 text-3xl font-bold text-[#E7A23E]">{cur(s.price_cents, s.currency)} <span className="text-base font-normal text-[#cfcce0]">/ {({ Monthly: 'month', Quarterly: 'quarter', Yearly: 'year' } as Record<string, string>)[s.billing_cycle]}</span></p>
            <dl className="mt-5 grid grid-cols-2 gap-4 text-sm"><div><dt className="text-[#A9A6B5]">Billing cycle</dt><dd className="font-semibold">{s.billing_cycle}</dd></div><div><dt className="text-[#A9A6B5]">Next renewal</dt><dd className="font-semibold">{s.next_renewal ? fd(s.next_renewal) : '—'}</dd></div></dl>
            <Link href="/account/support" className="p-btn mt-6">Request upgrade or downgrade</Link></div>
          <div className="p-light p-6"><h3 className="font-semibold">Plan features</h3>{s.features.length ? <ul className="mt-3 space-y-2 text-sm">{s.features.map((f: string) => <li key={f} className="flex gap-2"><Check size={17} className="mt-0.5 shrink-0 text-[#36C779]" />{f}</li>)}</ul> : <p className="mt-2 text-sm text-[#191827]/55">No features listed.</p>}</div>
        </div>)}
      <h2 className="mb-3 mt-10 text-2xl font-bold">Billing history</h2>
      {hist.length === 0 ? <PEmpty title="No billing history" text="Subscription invoices will be listed here." /> : <ul className="space-y-2">{hist.map((h) => <li key={h.number} className="p-light flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm"><span><b>{h.number}</b> · {h.description}</span><span className="flex items-center gap-3 text-[#191827]/60">{fd(h.issue_date)} · {cur(h.amount_cents, h.currency)} <Pill>{h.status}</Pill></span></li>)}</ul>}
    </>
  );
}
