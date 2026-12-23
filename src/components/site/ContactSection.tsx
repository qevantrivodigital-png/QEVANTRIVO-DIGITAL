'use client';
import { track } from '@/lib/track';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Loader2, Mail, MessageCircle, Phone, MapPin } from 'lucide-react';
import { Reveal, SplitWords } from './motion';
import { SELECT_SERVICE_EVENT, api } from '@/lib/client';
import { BUDGET_OPTIONS } from '@/lib/constants';
import type { ContactSettings } from '@/lib/constants';
import { clsx } from 'clsx';

type Svc = { slug: string; title: string };
type Errors = Partial<Record<'name' | 'email' | 'phone' | 'service' | 'details' | 'form', string>>;

function validate(v: { name: string; email: string; phone: string; service: string; details: string }): Errors {
  const e: Errors = {};
  if (v.name.trim().length < 2) e.name = 'Please enter your full name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email.trim())) e.email = 'Please enter a valid email address.';
  if (!/^[+()\-\s\d.]{6,}$/.test(v.phone.trim())) e.phone = 'Please enter a valid phone number.';
  if (!v.service) e.service = 'Please select a service.';
  if (v.details.trim().length < 20) e.details = 'Please describe your project in at least 20 characters.';
  return e;
}

export function ContactSection({ heading, text, services, contact }: { heading: string; text: string; services: Svc[]; contact: ContactSettings }) {
  const [v, setV] = useState({ name: '', email: '', phone: '', company: '', service: '', budget: '', details: '', website: '' });
  const [errors, setErrors] = useState<Errors>({});
  const [state, setState] = useState<'idle' | 'loading' | 'success'>('idle');
  const [ref, setRef] = useState('');
  const startedAt = useRef(Date.now());
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setV((o) => ({ ...o, [k]: e.target.value })); if (errors[k as keyof Errors]) setErrors((o) => ({ ...o, [k]: undefined }));
  };

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('service');
    if (q && services.some((s) => s.slug === q)) setV((o) => ({ ...o, service: q }));
  }, [services]);

  useEffect(() => {
    const h = (e: Event) => { setV((o) => ({ ...o, service: (e as CustomEvent).detail })); setErrors((o) => ({ ...o, service: undefined })); setState('idle'); };
    window.addEventListener(SELECT_SERVICE_EVENT, h);
    return () => window.removeEventListener(SELECT_SERVICE_EVENT, h);
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (state === 'loading') return;
    const errs = validate(v);
    setErrors(errs);
    if (Object.keys(errs).length) { document.getElementById(`inq-${Object.keys(errs)[0]}`)?.focus(); return; }
    setState('loading');
    try {
      const res = await api<{ reference: string }>('/api/inquiries', { method: 'POST', json: { ...v, startedAt: startedAt.current } });
      setRef(res.reference ?? ''); setState('success'); track('inquiry_submit', { service: v.service });
      setV({ name: '', email: '', phone: '', company: '', service: '', budget: '', details: '', website: '' });
    } catch (err: any) {
      setState('idle');
      setErrors({ ...(err.fields as Errors), form: err.status === 429 ? err.message : err.message || 'We could not send your inquiry. Please try again.' });
    }
  }

  const info = [
    contact.email && { Icon: Mail, label: contact.email, href: `mailto:${contact.email}` },
    contact.phone && { Icon: Phone, label: contact.phone, href: `tel:${contact.phone.replace(/[^+\d]/g, '')}` },
    contact.whatsapp && { Icon: MessageCircle, label: `WhatsApp: ${contact.whatsapp}`, href: `https://wa.me/${contact.whatsapp.replace(/\D/g, '')}` },
    contact.address && { Icon: MapPin, label: contact.address, href: '' },
  ].filter(Boolean) as { Icon: any; label: string; href: string }[];

  const err = (k: keyof Errors) => errors[k] && <p id={`err-${k}`} role="alert" className="mt-1.5 text-xs text-red-300">{errors[k]}</p>;
  const lbl = 'mb-1.5 block text-sm font-medium text-white/80';

  return (
    <section id="contact" className="relative overflow-hidden bg-navy py-24 text-white sm:py-32">
      <div className="container-x relative grid gap-12 lg:grid-cols-5 lg:gap-16">
        <div className="lg:col-span-2">
          <Reveal><span className="eyebrow border-white/15 bg-white/5 text-white/70">Contact</span></Reveal>
          <SplitWords text={heading} className="h2 mt-5 text-balance" />
          <Reveal delay={0.2}><p className="mt-5 max-w-md text-pretty text-lg leading-relaxed text-white/65">{text}</p></Reveal>
          <Reveal delay={0.3}>
            <ol className="mt-10 space-y-4">
              {['Tell us about your idea using the form.', 'We review your inquiry and reach out to you.', 'We discuss requirements and next steps together.'].map((t, i) => (
                <li key={t} className="flex items-center gap-4 text-sm text-white/70"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/15 text-xs font-semibold text-cyan">{i + 1}</span>{t}</li>
              ))}
            </ol>
            {info.length > 0 && (
              <ul className="mt-10 space-y-3 border-t border-white/10 pt-8">
                {info.map(({ Icon, label, href }) => (
                  <li key={label} className="flex items-center gap-3 text-sm text-white/80"><Icon size={18} className="shrink-0 text-cyan" />{href ? <a href={href} className="break-all hover:text-cyan">{label}</a> : <span>{label}</span>}</li>
                ))}
              </ul>
            )}
          </Reveal>
        </div>

        <Reveal delay={0.15} className="lg:col-span-3">
          <div className="rounded-[2rem] border border-white/10 bg-surface p-6 sm:p-10" aria-live="polite">
            <AnimatePresence mode="wait">
              {state === 'success' ? (
                <motion.div key="ok" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="py-10 text-center" role="status">
                  <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 16, delay: 0.1 }} className="mx-auto mb-6 grid h-16 w-16 place-items-center rounded-full bg-royal/20 text-cyan"><CheckCircle2 size={34} /></motion.span>
                  <h3 className="text-2xl font-semibold">Inquiry received. Thank you!</h3>
                  <p className="mx-auto mt-3 max-w-md text-pretty text-white/65">Your project details have been saved and our team will review them and contact you using the details you provided.</p>
                  {ref && <p className="mt-5 text-sm text-white/50">Reference: <span className="font-semibold text-white">{ref}</span></p>}
                  <button onClick={() => { setState('idle'); startedAt.current = Date.now(); }} className="btn-outline-dark mt-8">Send another inquiry</button>
                </motion.div>
              ) : (
                <motion.form key="form" onSubmit={submit} noValidate initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="inq-name" className={lbl}>Full Name *</label>
                    <input id="inq-name" name="name" autoComplete="name" value={v.name} onChange={set('name')} aria-invalid={!!errors.name} aria-describedby={errors.name ? 'err-name' : undefined} className={clsx('field', errors.name && 'field-error')} placeholder="Your full name" maxLength={120} />{err('name')}
                  </div>
                  <div>
                    <label htmlFor="inq-email" className={lbl}>Email Address *</label>
                    <input id="inq-email" name="email" type="email" autoComplete="email" value={v.email} onChange={set('email')} aria-invalid={!!errors.email} aria-describedby={errors.email ? 'err-email' : undefined} className={clsx('field', errors.email && 'field-error')} placeholder="you@company.com" maxLength={200} />{err('email')}
                  </div>
                  <div>
                    <label htmlFor="inq-phone" className={lbl}>Phone Number *</label>
                    <input id="inq-phone" name="phone" type="tel" autoComplete="tel" value={v.phone} onChange={set('phone')} aria-invalid={!!errors.phone} aria-describedby={errors.phone ? 'err-phone' : undefined} className={clsx('field', errors.phone && 'field-error')} placeholder="+1 555 000 0000" maxLength={40} />{err('phone')}
                  </div>
                  <div>
                    <label htmlFor="inq-company" className={lbl}>Company Name <span className="text-white/40">(optional)</span></label>
                    <input id="inq-company" name="company" autoComplete="organization" value={v.company} onChange={set('company')} className="field" placeholder="Your company" maxLength={160} />
                  </div>
                  <div>
                    <label htmlFor="inq-service" className={lbl}>Select Service *</label>
                    <select id="inq-service" name="service" value={v.service} onChange={set('service')} aria-invalid={!!errors.service} aria-describedby={errors.service ? 'err-service' : undefined} className={clsx('field appearance-none', errors.service && 'field-error', !v.service && 'text-white/35')}>
                      <option value="" disabled>Choose a service</option>
                      {services.map((s) => <option key={s.slug} value={s.slug} className="text-navy">{s.title}</option>)}
                    </select>{err('service')}
                  </div>
                  <div>
                    <label htmlFor="inq-budget" className={lbl}>Project Budget <span className="text-white/40">(optional)</span></label>
                    <select id="inq-budget" name="budget" value={v.budget} onChange={set('budget')} className={clsx('field appearance-none', !v.budget && 'text-white/35')}>
                      <option value="">Select a range</option>
                      {BUDGET_OPTIONS.map((b) => <option key={b} value={b} className="text-navy">{b}</option>)}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="inq-details" className={lbl}>Project Details *</label>
                    <textarea id="inq-details" name="details" rows={5} value={v.details} onChange={set('details')} aria-invalid={!!errors.details} aria-describedby={errors.details ? 'err-details' : undefined} className={clsx('field resize-y', errors.details && 'field-error')} placeholder="Tell us what you want to build, your goals and any important requirements…" maxLength={5000} />{err('details')}
                  </div>
                  {/* honeypot: hidden from people, irresistible to bots */}
                  <div aria-hidden className="absolute left-[-9999px] h-0 w-0 overflow-hidden"><label>Website<input tabIndex={-1} autoComplete="off" name="website" value={v.website} onChange={set('website')} /></label></div>
                  {errors.form && <p role="alert" className="rounded-xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-sm text-red-200 sm:col-span-2">{errors.form}</p>}
                  <div className="sm:col-span-2">
                    <button type="submit" disabled={state === 'loading'} className="btn-primary w-full sm:w-auto sm:min-w-[200px]">
                      {state === 'loading' ? <><Loader2 size={18} className="animate-spin" />Sending…</> : 'Submit Inquiry'}
                    </button>
                    <p className="mt-4 text-xs text-white/40">By submitting you agree to be contacted about your inquiry. See our <a href="/privacy" className="underline hover:text-white">Privacy Policy</a>.</p>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
