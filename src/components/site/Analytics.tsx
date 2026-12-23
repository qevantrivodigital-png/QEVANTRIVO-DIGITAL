'use client';
import Script from 'next/script';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

const ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || '';
import { isTeamPrivatePath } from '@/lib/team-reserved';
const PRIVATE = ['/admin', '/account', '/login'];
const KEY = 'qv:analytics-consent';
const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const write = (v: string) => { try { localStorage.setItem(KEY, v); } catch { /* ignore */ } };

/** GA4 with Consent Mode: storage is denied by default and only granted after the visitor accepts. Renders nothing when no measurement ID is configured. */
export default function Analytics() {
  const path = usePathname(); const [consent, setConsent] = useState<string | null | undefined>(undefined);
  useEffect(() => { setConsent(read()); }, []);
  const priv = (PRIVATE.some((p) => path.startsWith(p)) || isTeamPrivatePath(path));
  useEffect(() => {
    if (!ID || priv || consent !== 'granted') return;
    const g = (window as any).gtag; if (typeof g === 'function') g('event', 'page_view', { page_path: path, page_location: location.origin + path });
  }, [path, consent, priv]);
  if (!ID || priv) return null;
  const decide = (v: 'granted' | 'denied') => { write(v); setConsent(v); const g = (window as any).gtag; if (typeof g === 'function') g('consent', 'update', { analytics_storage: v, ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' }); };
  return (
    <>
      <Script id="ga-consent" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};gtag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});${''}try{if(localStorage.getItem('${KEY}')==='granted')gtag('consent','update',{analytics_storage:'granted'})}catch(e){}`}</Script>
      {consent === 'granted' && <>
        <Script src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ID)}`} strategy="afterInteractive" />
        <Script id="ga-init" strategy="afterInteractive">{`gtag('js',new Date());gtag('config',${JSON.stringify(ID)},{send_page_view:false,anonymize_ip:true});`}</Script>
      </>}
      {consent === null && (
        <div role="dialog" aria-label="Analytics consent" className="fixed inset-x-3 bottom-3 z-[80] mx-auto flex max-w-xl flex-col gap-3 rounded-2xl border border-line bg-white p-4 text-sm text-navy shadow-[0_18px_50px_-12px_rgba(0,10,53,0.35)] sm:flex-row sm:items-center print:hidden">
          <p className="flex-1 leading-relaxed text-navy/80">We use Google Analytics to understand which pages are useful. It only runs if you accept. See our <a href="/privacy" className="font-semibold text-royal underline">privacy policy</a>.</p>
          <div className="flex gap-2">
            <button type="button" onClick={() => decide('denied')} className="min-h-11 rounded-full border border-line px-4 font-semibold hover:bg-mist">Decline</button>
            <button type="button" onClick={() => decide('granted')} className="min-h-11 rounded-full bg-royal px-4 font-semibold text-white hover:bg-electric">Accept</button>
          </div>
        </div>
      )}
    </>
  );
}
