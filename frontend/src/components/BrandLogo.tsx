import React, { useId } from "react";

export const BrandLogo: React.FC<{ size?: number; showWordmark?: boolean }> = ({
  size = 40,
  showWordmark = true,
}) => {
  const uid = useId().replace(/:/g, "");
  const gradId = `ncGoldArc-${uid}`;
  return (
    <div className="inline-flex items-center gap-3 select-none">
      {/* Unique "Cadence Ribbon & Dual Voice Arcs" Emblem */}
      <div
        className="relative flex items-center justify-center rounded-2xl bg-gradient-to-br from-[#0F292E] via-[#11353B] to-[#0B1721] border border-teal-400/25 shadow-md overflow-hidden"
        style={{ width: size, height: size }}
      >
        <svg viewBox="0 0 100 100" className="w-[82%] h-[82%]" aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#F59E0B" />
              <stop offset="55%" stopColor="#FDE68A" />
              <stop offset="100%" stopColor="#2DD4BF" />
            </linearGradient>
          </defs>
          {/* Left acoustic speaker crescent */}
          <path
            d="M 21 29 C 11.5 41 11.5 59 21 71"
            fill="none"
            stroke="#F8FAFC"
            strokeWidth="6.4"
            strokeLinecap="round"
          />
          {/* Rising golden cadence ribbon bridging two voices */}
          <path
            d="M 31 62 C 36 39 44 39 50 50 C 56 61 64 61 69 38"
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth="6.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Right responsive crescent */}
          <path
            d="M 79 29 C 88.5 41 88.5 59 79 71"
            fill="none"
            stroke="#2DD4BF"
            strokeWidth="6.4"
            strokeLinecap="round"
          />
          {/* Subtle zenith intonation accent dot */}
          <circle cx="50" cy="21" r="4.2" fill="#FDE68A" />
        </svg>
      </div>
      {showWordmark && (
        <div className="leading-tight">
          <div className="font-display font-bold tracking-tight text-lg sm:text-xl text-zinc-900 dark:text-zinc-50">
            Native <span className="text-teal-700 dark:text-teal-400">Cadence</span>
          </div>
          <div className="text-[10px] font-medium uppercase tracking-[0.14em] text-zinc-500 dark:text-zinc-400">
            Language &amp; Speech Studio
          </div>
        </div>
      )}
    </div>
  );
};
