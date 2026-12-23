import type { Metadata } from 'next';
import { LegalPage } from '@/components/site/LegalPage';
import { LegalBlocks } from '@/components/site/LegalBlocks';
import { getLegal, parseLegal } from '@/lib/legal';
import { withSeo } from '@/lib/seo';
import { pageMeta } from '@/lib/site';
export const dynamic = 'force-dynamic';
export async function generateMetadata(): Promise<Metadata> { return withSeo('terms', pageMeta({ title: 'Terms and Conditions', path: '/terms', description: 'The terms that apply when you use the QEVANTRIVO website, submit a project inquiry or register for a project.' })); }
export default async function Terms() {
  const l = (await getLegal().catch(() => null))?.terms;
  if (l?.body.trim()) return <LegalPage title="Terms and Conditions" updated={l.updated || 'December 2026'}><LegalBlocks blocks={parseLegal(l.body)} /></LegalPage>;
  return (
    <LegalPage title="Terms and Conditions" updated="December 2026">
      <p>By using this website you agree to these terms.</p>
      <h2>Services</h2>
      <p>QEVANTRIVO provides App Development, Web Development, Software Development, AI ChatBot Development and AI Automation services. Submitting an inquiry does not create a contract; the scope, timeline and cost of any project are agreed separately in writing.</p>
      <h2>Use of this website</h2>
      <ul><li>Provide accurate information when submitting an inquiry.</li><li>Do not attempt to disrupt the website, probe it for vulnerabilities or access private areas.</li><li>Do not submit spam or unlawful content.</li></ul>
      <h2>Intellectual property</h2>
      <p>The QEVANTRIVO name, logo and website content are the property of QEVANTRIVO and may not be reused without permission.</p>
      <h2>Liability</h2>
      <p>The website is provided &ldquo;as is&rdquo;. To the extent permitted by law, QEVANTRIVO is not liable for losses arising from the use of this website.</p>
      <h2>Changes</h2>
      <p>We may update these terms from time to time. Continued use of the website means you accept the updated terms.</p>
      <p className="rounded-xl border border-line bg-white p-4 text-sm">This is a general template provided with the website. Have it reviewed against your local legal requirements before launch.</p>
    </LegalPage>
  );
}
