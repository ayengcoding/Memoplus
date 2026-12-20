import React, { useId } from 'react';
import type { CardPatternStyle } from '@/types';

interface CardWavePatternProps {
  pattern?: CardPatternStyle;
  compact?: boolean;
}

export const CardWavePattern: React.FC<CardWavePatternProps> = ({ pattern = 'waves', compact = false }) => {
  const uid = useId().replace(/:/g, '');

  if (pattern === 'none') return null;

  return (
    <div
      className={`absolute inset-0 !mt-0 pointer-events-none overflow-hidden select-none rounded-[inherit] text-purple-600/35 dark:text-purple-300/25 ${
        compact ? 'opacity-30 dark:opacity-25' : 'opacity-45 dark:opacity-40'
      }`}
      aria-hidden="true"
    >
      {pattern === 'waves' && (
        <svg viewBox="0 0 400 160" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
          <path
            d="M0 110 C 90 65, 190 145, 300 90 C 350 65, 380 80, 400 70 L 400 160 L 0 160 Z"
            fill="currentColor"
            fillOpacity="0.45"
          />
          <path
            d="M0 130 C 110 95, 220 155, 400 105 L 400 160 L 0 160 Z"
            fill="currentColor"
            fillOpacity="0.35"
          />
        </svg>
      )}

      {pattern === 'mesh' && (
        <>
          <div className="absolute -left-8 -top-8 w-36 h-36 rounded-[40%_60%_70%_30%] bg-purple-500/25 dark:bg-purple-400/20" />
          <div className="absolute -right-8 -bottom-10 w-40 h-40 rounded-[60%_40%_30%_70%] bg-fuchsia-500/25 dark:bg-fuchsia-400/20" />
        </>
      )}

      {pattern === 'dots' && (
        <>
          <svg className="absolute inset-0 w-full h-full" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id={`dots-${uid}`} x="0" y="0" width="16" height="16" patternUnits="userSpaceOnUse">
                <circle cx="4" cy="4" r="2" fill="currentColor" fillOpacity="0.55" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill={`url(#dots-${uid})`} />
          </svg>
          <div className="absolute -right-10 -bottom-14 w-44 h-32 rounded-full bg-purple-500/25 dark:bg-purple-400/20" />
        </>
      )}

      {pattern === 'rings' && (
        <svg
          viewBox="0 0 200 200"
          className={`absolute ${compact ? '-right-4 -bottom-4 w-24 h-24' : '-right-10 -bottom-12 w-48 h-48'}`}
          fill="none"
        >
          <circle cx="100" cy="100" r="34" stroke="currentColor" strokeWidth="3" strokeOpacity="0.7" />
          <circle cx="100" cy="100" r="58" stroke="currentColor" strokeWidth="3" strokeOpacity="0.5" />
          <circle cx="100" cy="100" r="82" stroke="currentColor" strokeWidth="3" strokeOpacity="0.3" />
        </svg>
      )}

      {pattern === 'diagonal' && (
        <svg className="absolute inset-0 w-full h-full" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id={`diag-${uid}`} width="24" height="24" patternTransform="rotate(35)" patternUnits="userSpaceOnUse">
              <line x1="0" y1="0" x2="0" y2="24" stroke="currentColor" strokeWidth="5" strokeOpacity="0.35" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#diag-${uid})`} />
        </svg>
      )}

      {pattern === 'bubbles' && (
        <>
          <div className={`absolute rounded-full bg-purple-500/25 dark:bg-purple-400/20 ${compact ? '-left-3 -top-3 w-12 h-12' : '-left-6 -top-6 w-24 h-24'}`} />
          <div className={`absolute rounded-full bg-fuchsia-500/25 dark:bg-fuchsia-400/20 ${compact ? 'right-3 top-2 w-6 h-6' : 'right-6 top-4 w-12 h-12'}`} />
          <div className={`absolute rounded-full bg-indigo-500/25 dark:bg-indigo-400/20 ${compact ? '-right-3 -bottom-4 w-14 h-14' : '-right-6 -bottom-8 w-28 h-28'}`} />
        </>
      )}

      {pattern === 'triangles' && (
        <svg viewBox="0 0 300 160" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
          <polygon points="180,160 250,40 300,160" fill="currentColor" fillOpacity="0.35" />
          <polygon points="220,160 285,75 300,160" fill="currentColor" fillOpacity="0.45" />
        </svg>
      )}

      {pattern === 'hexagon' && (
        <svg className="absolute inset-0 w-full h-full" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id={`hex-${uid}`} width="28" height="24" patternUnits="userSpaceOnUse">
              <path
                d="M14 0 L28 7 L28 17 L14 24 L0 17 L0 7 Z"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeOpacity="0.5"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#hex-${uid})`} />
        </svg>
      )}

      {pattern === 'topo' && (
        <svg viewBox="0 0 400 160" preserveAspectRatio="none" className="absolute inset-0 w-full h-full" fill="none">
          <path d="M0 120 Q 120 70 240 120 T 400 100" stroke="currentColor" strokeWidth="2.5" strokeOpacity="0.55" />
          <path d="M0 135 Q 130 85 250 135 T 400 115" stroke="currentColor" strokeWidth="2" strokeOpacity="0.4" />
          <path d="M0 150 Q 140 100 260 150 T 400 130" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.25" />
        </svg>
      )}

      {pattern === 'sparkles' && (
        <>
          <div className="absolute right-4 top-3 w-20 h-20 rounded-2xl border-2 border-purple-500/35 dark:border-purple-300/25 bg-white/15 rotate-12" />
          <div className="absolute right-12 bottom-2 w-12 h-12 rounded-xl border border-fuchsia-500/35 dark:border-fuchsia-300/25 bg-white/10 -rotate-12" />
        </>
      )}
    </div>
  );
};
