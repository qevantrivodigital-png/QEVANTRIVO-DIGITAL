'use client';
import { MotionConfig } from 'framer-motion';
export function Providers({ children, motion = 'full' }: { children: React.ReactNode; motion?: 'full' | 'reduced' | 'none' }) {
  return <MotionConfig reducedMotion={motion === 'full' ? 'user' : 'always'}>{children}</MotionConfig>;
}
