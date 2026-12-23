'use client';
import { BarChart3, Brain, Code2, Globe, ShoppingCart, Smartphone } from 'lucide-react';

export function Avatar({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" className="shrink-0">
      <circle cx="24" cy="24" r="23" fill="#241E52" />
      <rect x="11" y="14" width="26" height="20" rx="9" fill="#E8E4FF" /><rect x="14" y="18" width="20" height="12" rx="6" fill="#0E0B24" />
      <circle cx="20" cy="24" r="2.6" fill="#3BA0FF" /><circle cx="28" cy="24" r="2.6" fill="#3BA0FF" />
      <rect x="23" y="8" width="2" height="6" fill="#E8E4FF" /><circle cx="24" cy="7" r="2" fill="#F3A64B" />
      <rect x="7" y="21" width="4" height="8" rx="2" fill="#8B6CFF" /><rect x="37" y="21" width="4" height="8" rx="2" fill="#8B6CFF" />
    </svg>
  );
}
export const ICONS: Record<string, any> = { globe: Globe, cart: ShoppingCart, phone: Smartphone, chart: BarChart3, code: Code2, brain: Brain };
export const ICON_COLOR: Record<string, string> = { globe: '#33B5FF', cart: '#FF6FA8', phone: '#6F8BFF', chart: '#4D9BFF', code: '#F3A64B', brain: '#B28BFF' };
export function Typing() {
  return <div className="qa-in flex w-fit items-center gap-1.5 rounded-2xl rounded-tl-md border border-[#2D2756] bg-[#1A1638] px-4 py-3" role="status" aria-label="Assistant is typing">{[0, 1, 2].map((i) => <span key={i} className="qa-dot h-2 w-2 rounded-full bg-[#B9A8FF]" style={{ animationDelay: `${i * 0.15}s` }} />)}</div>;
}
