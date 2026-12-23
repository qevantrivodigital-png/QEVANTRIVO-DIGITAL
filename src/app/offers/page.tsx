import { requireFeature } from '@/lib/features';
import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site/SiteHeader';
import { Footer } from '@/components/site/Footer';
import { Empty, OfferCard, ServiceFilter } from '@/components/site/PricingParts';
import { getPublicData } from '@/lib/public-data';
import { listLiveOffers, listPublishedPlans } from '@/lib/pricing-data';
import { serviceTitle } from '@/lib/constants';
import { withSeo } from '@/lib/seo';
import { pageMeta } from '@/lib/site';

export const dynamic = 'force-dynamic';
const title = 'Offers on Web, App, Software and AI Development'; const description = 'Current QEVANTRIVO offers and discounts on app, web and software development, AI chatbots and AI automation.';
export const generateMetadata = (): Promise<Metadata> => withSeo('offers', pageMeta({ title, description, path: '/offers' }));

export default async function OffersPage({ searchParams }: { searchParams: Promise<{ service?: string }> }) {
  await requireFeature('offers');
  const raw = (await searchParams).service; const pub = await getPublicData(); const service = pub.services.some((s) => s.slug === raw) ? raw : undefined;
  const [offers, plans] = await Promise.all([listLiveOffers(service).catch(() => []), listPublishedPlans().catch(() => [])]);
  const next = service ? `/offers?service=${service}` : '/offers';
  return (
    <>
      <SiteHeader />
      <main>
        <section className="bg-navy pb-16 pt-32 text-white sm:pb-20 sm:pt-40"><div className="container-x">
          <h1 className="max-w-3xl text-balance text-4xl font-semibold sm:text-5xl">Offers{service ? ` for ${serviceTitle(service)}` : ''}</h1>
          <p className="mt-5 max-w-2xl text-pretty text-lg text-white/65">Only live offers are shown. Each one lists its dates and terms. Register to claim it.</p>
        </div></section>
        <section className="bg-mist py-12 sm:py-16"><div className="container-x">
          <ServiceFilter base="/offers" active={service} services={pub.services} />
          <h2 className="sr-only">Current offers</h2>
          {offers.length === 0 ? <Empty title="No active offers right now" text="Check back soon, or browse our pricing plans." /> : <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">{offers.map((o: any) => <OfferCard key={o.id} offer={o} plan={plans.find((p: any) => p.id === o.plan_id)} next={next} />)}</div>}
        </div></section>
      </main>
      <Footer hasTeam description={pub.content.footer_description} services={pub.services} contact={pub.contact} />
    </>
  );
}
