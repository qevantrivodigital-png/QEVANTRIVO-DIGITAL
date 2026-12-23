'use client';
import { useEffect, useState } from 'react';
import { SERVICES, DYNAMIC_TITLES } from './constants';

export type Svc = { slug: string; title: string; visible?: boolean };
let cache: Svc[] | null = null; let inflight: Promise<Svc[]> | null = null; const subs = new Set<(s: Svc[]) => void>();
const fallback: Svc[] = SERVICES.map((s) => ({ slug: s.slug, title: s.title }));

function fetchServices(force = false): Promise<Svc[]> {
  if (cache && !force) return Promise.resolve(cache);
  if (!inflight) inflight = fetch('/api/services', { credentials: 'same-origin' }).then((r) => (r.ok ? r.json() : Promise.reject())).then((d) => {
    cache = d.items as Svc[]; cache.forEach((s) => { DYNAMIC_TITLES[s.slug] = s.title; }); subs.forEach((f) => f(cache!)); return cache;
  }).catch(() => fallback).finally(() => { inflight = null; });
  return inflight;
}
/** Live list of services (created in the admin). Shared across components; one request per page load. */
export function useServices() {
  const [services, set] = useState<Svc[]>(cache ?? fallback);
  useEffect(() => { subs.add(set); fetchServices().then(set); return () => { subs.delete(set); }; }, []);
  return { services, reload: () => fetchServices(true) };
}
