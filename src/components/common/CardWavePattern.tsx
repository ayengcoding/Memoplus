import React, { useId } from 'react';
import type { CardPatternStyle } from '@/types';

interface CardWavePatternProps {
  pattern?: CardPatternStyle;
}

export const CardWavePattern: React.FC<CardWavePatternProps> = ({ pattern = 'waves' }) => {
  const uid = useId().replace(/:/g, '');

  if (pattern === 'none') return null;

  return (
    <div
      className="absolute inset-0 !mt-0 pointer-events-none overflow-hidden select-none opacity-45 dark:opacity-30"
      aria-hidden="true"
    >
      {pattern === 'waves' && (
        <>
          <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-white/10" />
          <div className="absolute -right-2 top-10 w-24 h-24 rounded-full bg-white/[0.06]" />
          <div className="absolute -left-10 -bottom-10 w-36 h-36 rounded-full bg-white/[0.06]" />
          <svg
            viewBox="0 0 400 140"
            preserveAspectRatio="none"
            className="absolute bottom-0 left-0 w-full h-24 opacity-20"
          >
            <path
              d="M0,72 C85,112 165,28 265,68 C325,92 365,52 400,38 L400,140 L0,140 Z"
              fill="white"
              fillOpacity="0.35"
            />
            <path
              d="M0,96 C105,54 205,128 310,82 C352,64 380,76 400,66 L400,140 L0,140 Z"
              fill="white"
              fillOpacity="0.25"
            />
          </svg>
        </>
      )}

      {pattern === 'mesh' && (
        <>
          <div className="absolute -right-12 -top-12 w-44 h-44 rounded-full bg-white/10 blur-xl" />
          <svg className="w-full h-full opacity-[0.16]">
            <defs>
              <pattern id={`mesh-${uid}`} width="24" height="24" patternUnits="userSpaceOnUse">
                <path d="M 24 0 L 0 0 0 24" fill="none" stroke="white" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill={`url(#mesh-${uid})`} />
          </svg>
        </>
      )}

      {pattern === 'dots' && (
        <>
          <div className="absolute -left-8 -top-8 w-36 h-36 rounded-full bg-white/10" />
          <svg className="w-full h-full opacity-[0.22]">
            <defs>
              <pattern id={`dots-${uid}`} width="18" height="18" patternUnits="userSpaceOnUse">
                <circle cx="4" cy="4" r="1.8" fill="white" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill={`url(#dots-${uid})`} />
          </svg>
        </>
      )}

      {pattern === 'diagonal' && (
        <svg className="w-full h-full opacity-[0.12]">
          <defs>
            <pattern
              id={`diag-${uid}`}
              width="16"
              height="16"
              patternTransform="rotate(45 0 0)"
              patternUnits="userSpaceOnUse"
            >
              <line x1="0" y1="0" x2="0" y2="16" stroke="white" strokeWidth="4" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#diag-${uid})`} />
        </svg>
      )}

      {pattern === 'rings' && (
        <svg viewBox="0 0 320 180" className="w-full h-full opacity-20" preserveAspectRatio="xMaxYMin slice">
          <circle cx="290" cy="20" r="36" fill="none" stroke="white" strokeWidth="1.5" />
          <circle cx="290" cy="20" r="64" fill="none" stroke="white" strokeWidth="1.5" />
          <circle cx="290" cy="20" r="94" fill="none" stroke="white" strokeWidth="1.5" />
          <circle cx="290" cy="20" r="126" fill="none" stroke="white" strokeWidth="1.5" />
          <circle cx="290" cy="20" r="160" fill="none" stroke="white" strokeWidth="1.2" />
        </svg>
      )}

      {pattern === 'bubbles' && (
        <>
          <div className="absolute -right-6 -top-6 w-28 h-28 rounded-full bg-white/15" />
          <div className="absolute right-14 top-10 w-16 h-16 rounded-full bg-white/10" />
          <div className="absolute left-8 -bottom-6 w-24 h-24 rounded-full bg-white/10" />
          <div className="absolute left-1/2 top-4 w-10 h-10 rounded-full bg-white/10" />
          <div className="absolute right-6 bottom-4 w-12 h-12 rounded-full bg-white/[0.12]" />
        </>
      )}

      {pattern === 'triangles' && (
        <svg viewBox="0 0 400 200" preserveAspectRatio="none" className="w-full h-full opacity-20">
          <polygon points="240,0 400,0 400,140" fill="white" fillOpacity="0.28" />
          <polygon points="150,200 320,70 400,200" fill="white" fillOpacity="0.18" />
          <polygon points="0,0 130,0 45,110" fill="white" fillOpacity="0.16" />
          <polygon points="0,200 120,120 190,200" fill="white" fillOpacity="0.2" />
        </svg>
      )}

      {pattern === 'hexagon' && (
        <svg className="w-full h-full opacity-[0.16]">
          <defs>
            <pattern id={`hex-${uid}`} width="28" height="49" patternUnits="userSpaceOnUse">
              <path
                d="M14 0 L28 8 L28 24 L14 32 L0 24 L0 8 Z M14 32 L14 49"
                fill="none"
                stroke="white"
                strokeWidth="1.2"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#hex-${uid})`} />
        </svg>
      )}

      {pattern === 'topo' && (
        <svg viewBox="0 0 400 200" preserveAspectRatio="none" className="w-full h-full opacity-20">
          <path
            d="M-20,40 Q90,10 180,55 T380,35 T440,80"
            fill="none"
            stroke="white"
            strokeWidth="1.5"
          />
          <path
            d="M-20,75 Q110,45 200,90 T400,70"
            fill="none"
            stroke="white"
            strokeWidth="1.5"
          />
          <path
            d="M-20,115 Q120,85 220,130 T420,105"
            fill="none"
            stroke="white"
            strokeWidth="1.5"
          />
          <path
            d="M-20,155 Q130,125 240,165 T430,145"
            fill="none"
            stroke="white"
            strokeWidth="1.5"
          />
        </svg>
      )}

      {pattern === 'sparkles' && (
        <svg viewBox="0 0 400 200" preserveAspectRatio="none" className="w-full h-full opacity-30">
          <path d="M320 28 L324 38 L334 42 L324 46 L320 56 L316 46 L306 42 L316 38 Z" fill="white" />
          <path d="M70 130 L73 137 L80 140 L73 143 L70 150 L67 143 L60 140 L67 137 Z" fill="white" />
          <path d="M230 120 L232 125 L237 127 L232 129 L230 134 L228 129 L223 127 L228 125 Z" fill="white" />
          <circle cx="150" cy="40" r="2.5" fill="white" />
          <circle cx="360" cy="135" r="3" fill="white" />
          <circle cx="280" cy="85" r="2" fill="white" />
          <circle cx="45" cy="55" r="2" fill="white" />
          <circle cx="185" cy="160" r="2.5" fill="white" />
        </svg>
      )}
    </div>
  );
};
