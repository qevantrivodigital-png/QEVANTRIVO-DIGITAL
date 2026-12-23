'use client';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

/** Brand intro like the reference's logo preloader. Plays once per session; CSS guarantees it never traps the page. */
export function Preloader() {
  const [show, setShow] = useState(true);
  useEffect(() => {
    try {
      if (sessionStorage.getItem('qv:intro')) setShow(false);
      else sessionStorage.setItem('qv:intro', '1');
    } catch {}
  }, []);
  if (!show) return null;
  return (
    <div className="preloader fixed inset-0 z-[100] flex items-center justify-center bg-navy" aria-hidden onAnimationEnd={() => setShow(false)}>
      <div className="relative">
        <span className="pulse-ring absolute inset-0 rounded-full bg-electric/30" />
        <motion.img src="/brand/logo-mark.png" alt="" width={120} height={92} initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} className="relative h-auto w-24 sm:w-28" />
      </div>
    </div>
  );
}
