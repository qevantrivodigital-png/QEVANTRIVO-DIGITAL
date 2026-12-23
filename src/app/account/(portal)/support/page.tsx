import type { Metadata } from 'next';
import Link from 'next/link';
import { query } from '@/lib/db';
import { Chat } from '@/components/portal/Chat';
import { PEmpty } from '@/components/portal/kit';


export const metadata: Metadata = { title: 'Support Center' };
export default async function Support() {
  const faqs = await query<any>('SELECT id, question, answer FROM faqs WHERE published ORDER BY sort_order, id LIMIT 20');
  return (
    <>
      <div className="pb-6 pt-4"><h1 className="text-3xl font-bold">Support Center</h1><p className="text-[#191827]/65">Find quick answers, or message our team directly.</p></div>
      <div className="grid gap-6 lg:grid-cols-2">
        <section><h2 className="mb-3 text-xl font-bold">Message support</h2><Chat regId={null} /><p className="mt-3 text-sm text-[#191827]/60">Prefer to talk? <Link href="/account/book-a-call" className="font-semibold text-[#8a5a0c] underline">Book a call</Link>.</p></section>
        <section><h2 className="mb-3 text-xl font-bold">Frequently asked questions</h2>
          {faqs.length === 0 ? <PEmpty title="No FAQs published yet" text="Send us a message and we'll help." /> : <div className="space-y-2">{faqs.map((f) => <details key={f.id} className="p-light group px-5 py-3"><summary className="cursor-pointer list-none font-semibold">{f.question}</summary><p className="mt-2 whitespace-pre-wrap text-sm text-[#191827]/70">{f.answer}</p></details>)}</div>}</section>
      </div>
    </>
  );
}
