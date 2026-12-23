import type { Metadata } from 'next';
import { LegalPage } from '@/components/site/LegalPage';
import { LegalBlocks } from '@/components/site/LegalBlocks';
import { getLegal, parseLegal } from '@/lib/legal';
import { withSeo } from '@/lib/seo';
import { pageMeta } from '@/lib/site';
export const dynamic = 'force-dynamic';
export async function generateMetadata(): Promise<Metadata> { return withSeo('privacy', pageMeta({ title: 'Privacy Policy', path: '/privacy', description: 'How QEVANTRIVO collects, uses and protects the information you submit through the project inquiry form and client sign-in.' })); }
export default async function Privacy() {
  const l = (await getLegal().catch(() => null))?.privacy;
  if (l?.body.trim()) return <LegalPage title="Privacy Policy" updated={l.updated || 'December 2026'}><LegalBlocks blocks={parseLegal(l.body)} /></LegalPage>;
  return (
    <LegalPage title="Privacy Policy" updated="December 2026">
      <p>This policy explains what information QEVANTRIVO collects through this website and how it is used.</p>
      <h2>Information we collect</h2>
      <p>When you submit the project inquiry form we collect the details you enter: your name, email address, phone number, company name (optional), selected service, budget range (optional) and project details. To protect the form from abuse we also store your IP address with the inquiry and use it for rate limiting.</p>
      <h2>How we use it</h2>
      <ul><li>To review your inquiry and contact you about your project.</li><li>To manage the client and project relationship if we work together.</li><li>To keep the website secure and prevent spam.</li></ul>
      <p>We do not sell your information. Inquiry data is visible only to authorised QEVANTRIVO administrators.</p>
      <h2>Visit counting</h2>
      <p>To understand which pages are useful, this website counts page views itself. The count uses no cookies and stores no IP address or browser details: it keeps only the page address, the type of device, the kind of referring site and a one-way code that changes every day. We do not count visitors who send a Do Not Track or Global Privacy Control signal, and we never count the admin, client or team areas.</p>
      <h2>Cookies</h2>
      <p>The public website does not use advertising or tracking cookies. A secure session cookie is used only for the private administrator and client areas. If the site owner has turned on Google Analytics, it loads only after you press Accept on the consent banner, it never receives the content of your messages or forms, and you can decline without losing any feature.</p>
      <h2>Retention and your rights</h2>
      <p>We keep inquiry details for as long as needed to respond and manage any resulting project. You can ask us to access, correct or delete your information by contacting us through the details published on this website.</p>
      <p className="rounded-xl border border-line bg-white p-4 text-sm">This is a general template provided with the website. Have it reviewed against your local legal requirements before launch.</p>
    </LegalPage>
  );
}
