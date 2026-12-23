'use client';
import { Layers, Sparkles, Gauge, Cpu, ShieldCheck } from 'lucide-react';
import { Reveal, SplitWords } from './motion';
import { clsx } from 'clsx';

const ITEMS = [
  { Icon: Layers, title: 'Custom-Built Solutions', text: 'Every project is shaped around your goals, workflows and audience, never forced into a one-size-fits-all template.' },
  { Icon: Sparkles, title: 'Modern User Experiences', text: 'Clean interfaces, clear navigation and thoughtful interactions that feel natural on every device.' },
  { Icon: Gauge, title: 'Scalable Development', text: 'Solid foundations and clean architecture so your product can grow without having to be rebuilt.' },
  { Icon: Cpu, title: 'Intelligent AI Integration', text: 'AI chatbots and automation woven in where they genuinely save time and improve communication.' },
  { Icon: ShieldCheck, title: 'Professional Project Delivery', text: 'Clear communication, defined stages and careful final review from the first conversation to delivery.' },
];

export function Why() {
  return (
    <section id="why" className="bg-white py-24 sm:py-32">
      <div className="container-x">
        <div className="mx-auto mb-16 max-w-3xl text-center">
          <Reveal><span className="eyebrow border-line bg-mist text-royal">Why QEVANTRIVO</span></Reveal>
          <SplitWords text="Why Businesses Choose QEVANTRIVO" className="h2 mt-5 text-balance" />
        </div>
        <div className="grid gap-4 lg:grid-cols-6">
          {ITEMS.map(({ Icon, title, text }, i) => (
            <Reveal key={title} as="article" delay={(i % 3) * 0.1}
              className={clsx('group relative overflow-hidden rounded-3xl border p-7 transition-all duration-500 hover:-translate-y-1 sm:p-9',
                i < 2 ? 'lg:col-span-3' : 'lg:col-span-2',
                i === 0 ? 'border-navy bg-navy text-white hover:border-electric' : 'border-line bg-mist text-navy hover:border-royal')}>
              <Icon size={30} strokeWidth={1.5} className={clsx('mb-14 transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-6', i === 0 ? 'text-cyan' : 'text-royal')} />
              <h3 className="text-xl font-semibold">{title}</h3>
              <p className={clsx('mt-3 text-pretty text-[15px] leading-relaxed', i === 0 ? 'text-white/65' : 'text-navy/60')}>{text}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
