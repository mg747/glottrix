import React from "react";

export const BrandLogo: React.FC<{ size?: number; showWordmark?: boolean }> = ({
  size = 40,
  showWordmark = true,
}) => {
  return (
    <div className="inline-flex items-center gap-3 select-none">
      <div
        className="relative flex items-center justify-center rounded-2xl bg-[#070b18] border border-cyan-400/30 shadow-neon overflow-hidden"
        style={{ width: size, height: size }}
      >
        <svg viewBox="0 0 100 100" className="w-4/5 h-4/5" aria-hidden="true">
          <defs>
            <linearGradient id="glxRing" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#00F0FF" />
              <stop offset="50%" stopColor="#1B74FF" />
              <stop offset="100%" stopColor="#B14EFF" />
            </linearGradient>
          </defs>
          <path
            d="M 27 72 L 18 85 L 36 78"
            fill="#0EA5FF"
          />
          <path
            d="M 74 28 A 31 31 0 1 0 74 72"
            fill="none"
            stroke="url(#glxRing)"
            strokeWidth="10"
            strokeLinecap="round"
          />
          <rect x="54" y="45" width="24" height="10" rx="5" fill="#00F0FF" />
          <rect x="33" y="42" width="5.5" height="16" rx="2.75" fill="#00F0FF" />
          <rect x="41.5" y="36" width="5.5" height="28" rx="2.75" fill="#00FFAA" />
          <rect x="50" y="40" width="5.5" height="20" rx="2.75" fill="#A855F7" />
        </svg>
      </div>
      {showWordmark && (
        <div className="leading-tight">
          <div className="font-display font-bold tracking-wider text-xl text-white">
            GLOT<span className="gradient-text">TRIX</span>
          </div>
          <div className="text-[10px] uppercase tracking-[0.22em] text-cyan-300/75 font-mono">
            Neural Fluency
          </div>
        </div>
      )}
    </div>
  );
};
