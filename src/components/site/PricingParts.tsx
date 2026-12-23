import Link from 'next/link';
import { Check, Clock, Tag } from 'lucide-react';
import { serviceTitle } from '@/lib/constants';
import { applyOffer, BILLING_SUFFIX, discountLabel, fmtMoney } from '@/lib/pricing-math';
import { PlanRegister } from './PlanRegister';

export function ServiceFilter({ base, active, services }: { base: string; active?: string; services: { slug: string; title: string }[] }) {
  const chip = (on: boolean) => `rounded-full border px-4 py-2 text-sm font-medium transition-colors ${on ? 'border-royal bg-royal text-white' : 'border-line bg-white text-navy hover:border-royal'}`;
  return (
    <nav aria-label="Filter by service" className="mb-10 flex flex-wrap gap-2">
      <Link href={base} className={chip(!active)} aria-current={!active ? 'page' : undefined}>All services</Link>
      {services.map((s) => <Link key={s.slug} href={`${base}?service=${s.slug}`} className={chip(active === s.slug)} aria-current={active === s.slug ? 'page' : undefined}>{s.title}</Link>)}
    </nav>
  );
}

export const Empty = ({ title, text }: { title: string; text: string }) => <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-16 text-center"><p className="text-lg font-semibold">{title}</p><p className="mx-auto mt-1 max-w-md text-sm text-navy/60">{text}</p></div>;

export function PlanCard({ plan, offer, next }: { plan: any; offer?: any; next: string }) {
  const { final } = applyOffer(plan.price, offer ?? null); const disc = offer && final !== plan.price;
  const priceText = `${fmtMoney(disc ? final : plan.price, plan.currency)}${plan.price != null ? BILLING_SUFFIX[plan.billing] : ''}`;
  return (
    <article className={`relative flex flex-col rounded-2xl border bg-white p-6 ${plan.popular ? 'border-royal shadow-lg' : 'border-line'}`}>
      {plan.popular && <span className="absolute -top-3 left-6 rounded-full bg-royal px-3 py-1 text-xs font-semibold text-white">Most popular</span>}
      <p className="text-xs font-semibold uppercase tracking-wide text-royal">{serviceTitle(plan.service_slug)}</p>
      <h3 className="mt-1 text-xl font-semibold">{plan.name}</h3>
      {plan.tagline && <p className="mt-1 text-sm text-navy/65">{plan.tagline}</p>}
      <div className="mt-5"><p className="text-3xl font-semibold">{priceText}</p>{disc && <p className="mt-1 text-sm text-navy/55"><s>{fmtMoney(plan.price, plan.currency)}</s> · <span className="font-semibold text-emerald-700">{discountLabel(offer)}</span></p>}</div>
      {plan.delivery_days && <p className="mt-3 flex items-center gap-2 text-sm text-navy/70"><Clock size={15} />Delivery in about {plan.delivery_days} days</p>}
      <ul className="mt-4 flex-1 space-y-2 text-sm">{plan.features.map((f: string) => <li key={f} className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0 text-royal" />{f}</li>)}</ul>
      <div className="mt-6"><PlanRegister planId={plan.id} offerId={disc ? offer.id : undefined} title={plan.name} price={priceText} next={next} label={plan.price == null ? 'Request a quote' : 'Register for this plan'} /></div>
    </article>
  );
}

export function OfferCard({ offer, plan, next }: { offer: any; plan?: any; next: string }) {
  const { final } = applyOffer(plan?.price ?? null, offer);
  return (
    <article className="flex flex-col rounded-2xl border border-line bg-white p-6">
      <div className="flex items-start justify-between gap-3"><span className="inline-flex items-center gap-1.5 rounded-full bg-royal/10 px-3 py-1 text-xs font-semibold text-royal"><Tag size={13} />{discountLabel(offer)}</span>{offer.ends_on && <span className="text-xs text-navy/55">Ends {new Date(offer.ends_on).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span>}</div>
      <h3 className="mt-3 text-xl font-semibold">{offer.title}</h3>
      <p className="mt-1 text-xs text-navy/55">{offer.service_slug ? serviceTitle(offer.service_slug) : plan ? serviceTitle(plan.service_slug) : 'All services'}</p>
      {offer.description && <p className="mt-3 text-sm text-navy/70">{offer.description}</p>}
      {plan && <p className="mt-4 rounded-xl bg-mist p-3 text-sm"><b>{plan.name}</b>: {plan.price == null ? 'Custom quote' : <><s className="text-navy/50">{fmtMoney(plan.price, plan.currency)}</s> <b className="text-emerald-700">{fmtMoney(final, plan.currency)}</b>{BILLING_SUFFIX[plan.billing]}</>}</p>}
      {offer.code && <p className="mt-3 text-sm">Mention code <code className="rounded bg-mist px-2 py-0.5 font-semibold">{offer.code}</code></p>}
      {offer.terms && <p className="mt-3 text-xs text-navy/55">{offer.terms}</p>}
      <div className="mt-auto pt-5"><PlanRegister offerId={offer.id} title={offer.title} price={discountLabel(offer)} next={next} label="Claim this offer" /></div>
    </article>
  );
}
