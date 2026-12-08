import React from "react";

export const BrandLogo: React.FC<{ size?: number; showWordmark?: boolean }> = ({
  size = 40,
  showWordmark = true,
}) => {
  return (
    <div className="inline-flex items-center gap-3 select-none">
      <div
        className="relative flex items-center justify-center rounded-2xl bg-gradient-to-br from-[#0F766E] to-[#134E4A] border border-teal-900/15 shadow-sm overflow-hidden"
        style={{ width: size, height: size }}
      >
        <svg viewBox="0 0 100 100" className="w-[78%] h-[78%]" aria-hidden="true">
          {/* Clean conversational speech mark with warm cadence bars */}
          <path
            d="M 50 18 C 29 18 14 31.5 14 49 C 14 57.5 17.8 65.2 24 70.8 L 20 83 L 35.5 76.2 C 40 77.7 44.9 78.5 50 78.5 C 71 78.5 86 65 86 49 C 86 31.5 71 18 50 18 Z"
            fill="rgba(255,255,255,0.14)"
            stroke="#FAF8F4"
            strokeWidth="5.5"
            strokeLinejoin="round"
          />
          <rect x="33" y="43" width="5.5" height="14" rx="2.75" fill="#FAF8F4" />
          <rect x="42.5" y="34" width="5.5" height="32" rx="2.75" fill="#FDE68A" />
          <rect x="52" y="39" width="5.5" height="22" rx="2.75" fill="#FAF8F4" />
          <rect x="61.5" y="45" width="5.5" height="10" rx="2.75" fill="#FDE68A" />
        </svg>
      </div>
      {showWordmark && (
        <div className="leading-tight">
          <div className="font-display font-bold tracking-tight text-lg sm:text-xl text-zinc-900">
            Native <span className="text-teal-700">Cadence</span>
          </div>
          <div className="text-[10px] font-medium uppercase tracking-[0.14em] text-zinc-500">
            Language &amp; Speech Studio
          </div>
        </div>
      )}
    </div>
  );
};
