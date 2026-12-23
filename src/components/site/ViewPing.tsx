'use client';
import { useEffect } from 'react';
export function ViewPing({ slug }: { slug: string }) {
  useEffect(() => { try { const k = `qv:v:${slug}`; if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1'); } catch {} fetch(`/api/projects/${slug}/view`, { method: 'POST', keepalive: true }).catch(() => {}); }, [slug]);
  return null;
}
