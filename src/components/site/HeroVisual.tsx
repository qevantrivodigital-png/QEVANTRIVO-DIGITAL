'use client';
import { motion, useReducedMotion } from 'framer-motion';
import { Smartphone, Globe, Code2, Bot, Workflow } from 'lucide-react';

type Node = { x: number; y: number; Icon: any; label: string; path: string; delay: number };
const NODES: Node[] = [
  { x: 100, y: 85, Icon: Smartphone, label: 'App', path: 'M340 195 H280 L262 177 V103 L244 85 H132', delay: 0 },
  { x: 100, y: 325, Icon: Globe, label: 'Web', path: 'M340 235 H280 L262 253 V307 L244 325 H132', delay: 0.6 },
  { x: 700, y: 85, Icon: Bot, label: 'Chatbot', path: 'M460 195 H520 L538 177 V103 L556 85 H668', delay: 1.2 },
  { x: 700, y: 325, Icon: Workflow, label: 'Automation', path: 'M460 235 H520 L538 253 V307 L556 325 H668', delay: 1.8 },
  { x: 400, y: 45, Icon: Code2, label: 'Software', path: 'M400 155 V77', delay: 2.4 },
];

/** Technology visual built from the logo's circuit-line + node language. Solid colours only. */
export function HeroVisual() {
  const reduce = useReducedMotion();
  return (
    <div className="relative mx-auto w-full max-w-4xl">
      <div className="absolute -inset-x-6 -bottom-10 top-1/3 -z-10 rounded-full bg-royal/25 blur-3xl" aria-hidden />
      <div className="overflow-hidden rounded-[2rem] border border-white/10 bg-surface/90 p-2 sm:p-4">
        <svg viewBox="0 0 800 400" className="h-auto w-full" role="img" aria-label="QEVANTRIVO connected to its five services">
          <defs>
            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#0055E8" strokeOpacity="0.12" strokeWidth="1" /></pattern>
          </defs>
          <rect width="800" height="400" fill="url(#grid)" />
          {NODES.map((n, i) => (
            <g key={i}>
              <path d={n.path} fill="none" stroke="#087BFF" strokeOpacity="0.35" strokeWidth="2" strokeLinejoin="round" />
              <path d={n.path} fill="none" stroke="#00BCEB" strokeWidth="2" strokeLinejoin="round" className={reduce ? '' : 'flow-line'} />
              {!reduce && (
                <circle r="4" fill="#00BCEB">
                  <animateMotion dur="3.6s" begin={`${n.delay}s`} repeatCount="indefinite" path={n.path} keyPoints="1;0" keyTimes="0;1" calcMode="linear" />
                </circle>
              )}
            </g>
          ))}
          {/* center tile */}
          <motion.g initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 1.6, duration: 0.8 }} style={{ transformOrigin: '400px 215px' }}>
            <rect x="338" y="153" width="124" height="124" rx="28" fill="#000A35" stroke="#087BFF" strokeOpacity="0.6" strokeWidth="1.5" />
            <rect x="330" y="145" width="140" height="140" rx="34" fill="none" stroke="#087BFF" strokeOpacity="0.2" strokeWidth="1" />
            <image href="/brand/logo-mark.png" x="358" y="177" width="84" height="64" preserveAspectRatio="xMidYMid meet" />
            <circle cx="400" cy="262" r="3" fill="#00BCEB" />
          </motion.g>
          {NODES.map((n, i) => (
            <motion.g key={`t${i}`} initial={{ opacity: 0, y: 14 }} animate={reduce ? { opacity: 1, y: 0 } : { opacity: 1, y: [0, -7, 0] }}
              transition={reduce ? { duration: 0.6, delay: 1.9 + i * 0.12 } : { opacity: { duration: 0.6, delay: 1.9 + i * 0.12 }, y: { duration: 5 + i * 0.6, repeat: Infinity, ease: 'easeInOut', delay: 2.4 + i * 0.3 } }}>
              <rect x={n.x - 32} y={n.y - 32} width="64" height="64" rx="18" fill="#000A35" stroke="#0055E8" strokeOpacity="0.7" />
              <n.Icon x={n.x - 14} y={n.y - 14} width={28} height={28} stroke="#00BCEB" strokeWidth={1.75} color="#00BCEB" />
              <text x={n.x} y={n.y + 52} textAnchor="middle" fontSize="12" fill="#FFFFFF" fillOpacity="0.55" fontFamily="inherit">{n.label}</text>
            </motion.g>
          ))}
        </svg>
      </div>
    </div>
  );
}
