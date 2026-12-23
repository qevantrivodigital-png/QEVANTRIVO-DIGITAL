'use client';
import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

/** First-party page-view counter: no cookies, no storage, no personal data. Honors Do-Not-Track and Global Privacy Control. Private areas are never counted. */
export default function Tracker() {
  const path = usePathname(); const last = useRef('');
  useEffect(() => {
    if (!path || last.current === path || /^\/(admin|account|login)(\/|$)/.test(path)) return; last.current = path;
    const nav = navigator as any; if (nav.doNotTrack === '1' || nav.globalPrivacyControl) return;
    const body = JSON.stringify({ p: path, r: document.referrer || '' });
    try { if (!(navigator.sendBeacon && navigator.sendBeacon('/api/t', new Blob([body], { type: 'text/plain' })))) fetch('/api/t', { method: 'POST', body, keepalive: true }).catch(() => {}); } catch { /* ignore */ }
  }, [path]);
  return null;
}
