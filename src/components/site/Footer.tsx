import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import type { ContactSettings } from '@/lib/constants';
import { safeMenu } from '@/lib/cms';

const NAV = [['Home', '/#home'], ['Services', '/#services'], ['About', '/#about'], ['Our Work', '/#work'], ['Contact', '/#contact'], ['FAQ', '/#faq']];
const SOCIALS: [keyof ContactSettings, string][] = [['facebook', 'Facebook'], ['instagram', 'Instagram'], ['linkedin', 'LinkedIn'], ['x', 'X'], ['github', 'GitHub'], ['youtube', 'YouTube']];

export async function Footer({ description, services, contact, hasTeam = false }: { hasTeam?: boolean; description: string; services: { slug: string; title: string }[]; contact: ContactSettings }) {
  const extra = (await safeMenu('footer')).flatMap((n) => [n, ...n.children].flatMap((m) => [m, ...m.children])).filter((n) => n.href);
  const socials = SOCIALS.filter(([k]) => contact[k]);
  const hasInfo = contact.email || contact.phone || contact.whatsapp || contact.address;
  const h = 'mb-5 text-sm font-semibold text-white';
  const a = 'text-sm text-white/55 transition-colors hover:text-white';
  return (
    <footer className="bg-navy text-white">
      <div className="container-x py-16 sm:py-20">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <img width={256} height={195} src="/brand/logo-mark.png" alt="QEVANTRIVO" className="h-12 w-auto" />
            <p className="mt-2 text-lg font-semibold tracking-[0.18em]">QEVANTRIVO</p>
            <p className="mt-4 max-w-sm text-pretty text-sm leading-relaxed text-white/55">{description}</p>
            {socials.length > 0 && (
              <ul className="mt-6 flex flex-wrap gap-2" aria-label="Social media">
                {socials.map(([k, name]) => (
                  <li key={k}><a href={contact[k]} target="_blank" rel="noopener noreferrer" className="inline-flex rounded-full border border-white/15 px-3.5 py-1.5 text-xs font-medium text-white/75 transition-colors hover:border-electric hover:bg-royal hover:text-white">{name}</a></li>
                ))}
              </ul>
            )}
          </div>
          <nav aria-label="Footer navigation" className="lg:col-span-2"><h2 className={h}>Navigation</h2><ul className="space-y-3">{(hasTeam ? [...NAV.slice(0, 3), ['Team', '/#team'], ...NAV.slice(3)] : NAV).map(([l, href]) => <li key={l}><a href={href} className={a}>{l}</a></li>)}{extra.map((n) => <li key={`c${n.id}`}><a href={n.href} {...(n.new_tab ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className={a}>{n.label}</a></li>)}</ul></nav>
          <div className="lg:col-span-3"><h2 className={h}>Services</h2><ul className="space-y-3">{services.map((s) => <li key={s.slug}><a href={`/services/${s.slug}`} className={a}>{s.title}</a></li>)}</ul></div>
          <div className="lg:col-span-3">
            <h2 className={h}>Contact</h2>
            {hasInfo ? (
              <ul className="space-y-3 text-sm text-white/65">
                {contact.email && <li className="flex gap-3"><Mail size={16} className="mt-0.5 shrink-0 text-cyan" /><a className="break-all hover:text-white" href={`mailto:${contact.email}`}>{contact.email}</a></li>}
                {contact.phone && <li className="flex gap-3"><Phone size={16} className="mt-0.5 shrink-0 text-cyan" /><a className="hover:text-white" href={`tel:${contact.phone.replace(/[^+\d]/g, '')}`}>{contact.phone}</a></li>}
                {contact.whatsapp && <li className="flex gap-3"><MessageCircle size={16} className="mt-0.5 shrink-0 text-cyan" /><a className="hover:text-white" href={`https://wa.me/${contact.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer">{contact.whatsapp}</a></li>}
                {contact.address && <li className="flex gap-3"><MapPin size={16} className="mt-0.5 shrink-0 text-cyan" /><span>{contact.address}</span></li>}
              </ul>
            ) : <p className="text-sm text-white/55">Send us a message through the <a href="/#contact" className="text-white underline underline-offset-4">project inquiry form</a>.</p>}
          </div>
        </div>
        <div className="mt-16 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-white/45 sm:flex-row">
          <p>© {new Date().getFullYear()} QEVANTRIVO. All rights reserved.</p>
          <ul className="flex gap-6"><li><a href="/privacy" className="hover:text-white">Privacy Policy</a></li><li><a href="/terms" className="hover:text-white">Terms and Conditions</a></li></ul>
        </div>
      </div>
    </footer>
  );
}
