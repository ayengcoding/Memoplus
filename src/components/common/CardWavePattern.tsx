import React from 'react';

export const CardWavePattern: React.FC = () => (
  <div className="absolute inset-0 pointer-events-none overflow-hidden select-none" aria-hidden="true">
    {/* Soft translucent geometric circles */}
    <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-white/10" />
    <div className="absolute -right-2 top-10 w-24 h-24 rounded-full bg-white/[0.06]" />
    <div className="absolute -left-10 -bottom-10 w-36 h-36 rounded-full bg-white/[0.06]" />

    {/* Layered semi-transparent wave */}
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
  </div>
);

