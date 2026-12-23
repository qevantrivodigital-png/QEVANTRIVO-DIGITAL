import { requireFeature } from '@/lib/features';
import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site/SiteHeader';
import { Footer } from '@/components/site/Footer';
import { Empty, PlanCard, ServiceFilter } from '@/components/site/PricingParts';
import { getPublicData } from '@/lib/public-data';
import { listLiveOffers, listPublishedPlans } from '@/lib/pricing-data';
import { serviceTitle } from '@/lib/constants';
import { withSeo } from '@/lib/seo';
import { pageMeta } from '@/lib/site';

export const dynamic = 'force-dynamic';
const title = 'Pricing for Web, App, Software and AI Services'; const description = 'Transparent pricing for app, web and software development, AI chatbots and AI automation. Pick a plan and register in a minute.';
export const generateMetadata = (): Promise<Metadata> => withSeo('pricing', pageMeta({ title, description, path: '/pricing' })); // ?service= filters canonicalise to /pricing

export default async function PricingPage({ searchParams }: { searchParams: Promise<{ service?: string }> }) {
  await requireFeature('pricing');
  const raw = (await searchParams).service; const pub = await getPublicData(); const service = pub.services.some((s) => s.slug === raw) ? raw : undefined;
  const [plans, offers] = await Promise.all([listPublishedPlans(service).catch(() => []), listLiveOffers(service).catch(() => [])]);
  const next = service ? `/pricing?service=${service}` : '/pricing';
  // Show a discounted price on a plan only when an admin explicitly linked a live offer to that exact plan.
  const offerFor = (id: number) => offers.find((o: any) => o.plan_id === id);
  const groups = pub.services.map((x) => x.slug).map((s) => ({ s, items: plans.filter((p: any) => p.service_slug === s) })).filter((g) => g.items.length);
  return (
    <>
      <SiteHeader />
      <main>
        <section className="bg-navy pb-16 pt-32 text-white sm:pb-20 sm:pt-40"><div className="container-x">
          <h1 className="max-w-3xl text-balance text-4xl font-semibold sm:text-5xl">Simple, clear pricing for every service</h1>
          <p className="mt-5 max-w-2xl text-pretty text-lg text-white/65">Choose the plan that fits{service ? ` your ${serviceTitle(service)} project` : ''} and register. Our team will confirm scope and next steps with you.</p>
        </div></section>
        <section className="bg-mist py-12 sm:py-16"><div className="container-x">
          <ServiceFilter base="/pricing" active={service} services={pub.services} />
          {groups.length === 0 ? <Empty title="No plans published yet" text="Pricing for this service is being prepared. Contact us for a custom quote." /> : groups.map((g) => (
            <div key={g.s} className="mb-14 last:mb-0"><h2 className="mb-6 text-2xl font-semibold">{serviceTitle(g.s)}</h2>
              <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">{g.items.map((p: any) => <PlanCard key={p.id} plan={p} offer={offerFor(p.id)} next={next} />)}</div></div>))}
        </div></section>
      </main>
      <Footer hasTeam description={pub.content.footer_description} services={pub.services} contact={pub.contact} />
    </>
  );
}
