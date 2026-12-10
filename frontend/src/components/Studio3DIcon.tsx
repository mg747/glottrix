import React, { useId } from "react";

export type StudioIconName =
  | "mic"
  | "globe"
  | "cards"
  | "trophy"
  | "flame"
  | "bolt"
  | "book"
  | "translate"
  | "camera"
  | "sparkles"
  | "shuffle"
  | "share"
  | "crown"
  | "shield"
  | "check";

interface Props {
  name: StudioIconName;
  size?: number;
  className?: string;
}

/** High-depth volumetric 3D studio icon badge with sculpted gradients, bevels, and specular rim light. */
export const Studio3DIcon: React.FC<Props> = ({ name, size = 44, className = "" }) => {
  const uid = useId().replace(/:/g, "");
  const gA = `${name}-a-${uid}`;
  const gB = `${name}-b-${uid}`;
  const gGlow = `${name}-g-${uid}`;

  const renderGlyph = () => {
    switch (name) {
      case "mic":
        return (
          <>
            <defs>
              <linearGradient id={gGlow} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#134E4A" />
                <stop offset="100%" stopColor="#0B1922" />
              </linearGradient>
              <linearGradient id={gA} x1="20%" y1="0%" x2="80%" y2="100%">
                <stop offset="0%" stopColor="#99F6E4" />
                <stop offset="45%" stopColor="#2DD4BF" />
                <stop offset="100%" stopColor="#0F766E" />
              </linearGradient>
              <linearGradient id={gB} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#F8FAFC" />
                <stop offset="100%" stopColor="#94A3B8" />
              </linearGradient>
            </defs>
            <rect x="4" y="4" width="56" height="56" rx="16" fill={`url(#${gGlow})`} />
            <rect x="5" y="5" width="54" height="54" rx="15" fill="none" stroke="rgba(94,234,212,0.32)" strokeWidth="1.5" />
            <ellipse cx="32" cy="52" rx="12" ry="3.2" fill="rgba(0,0,0,0.45)" />
            <rect x="24" y="13" width="16" height="24" rx="8" fill={`url(#${gA})`} />
            <path d="M 27 17 C 27 15 30 15 30 17 L 30 28 C 30 30 27 30 27 28 Z" fill="rgba(255,255,255,0.42)" />
            <line x1="26" y1="22" x2="38" y2="22" stroke="rgba(15,23,42,0.28)" strokeWidth="1.4" />
            <line x1="26" y1="27" x2="38" y2="27" stroke="rgba(15,23,42,0.28)" strokeWidth="1.4" />
            <path d="M 19 30 C 19 38.5 24.5 43.5 32 43.5 C 39.5 43.5 45 38.5 45 30" fill="none" stroke={`url(#${gB})`} strokeWidth="3.4" strokeLinecap="round" />
            <line x1="32" y1="43.5" x2="32" y2="50" stroke={`url(#${gB})`} strokeWidth="3.4" strokeLinecap="round" />
            <line x1="25" y1="50.5" x2="39" y2="50.5" stroke={`url(#${gB})`} strokeWidth="3.4" strokeLinecap="round" />
          </>
        );
      case "globe":
        return (
          <>
            <defs>
              <linearGradient id={gGlow} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#1E1B4B" />
                <stop offset="100%" stopColor="#0F172A" />
              </linearGradient>
              <radialGradient id={gA} cx="35%" cy="30%" r="65%">
                <stop offset="0%" stopColor="#A5B4FC" />
                <stop offset="45%" stopColor="#6366F1" />
                <stop offset="100%" stopColor="#312E81" />
              </radialGradient>
              <linearGradient id={gB} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#5EEAD4" />
                <stop offset="100%" stopColor="#0D9488" />
              </linearGradient>
            </defs>
            <rect x="4" y="4" width="56" height="56" rx="16" fill={`url(#${gGlow})`} />
            <rect x="5" y="5" width="54" height="54" rx="15" fill="none" stroke="rgba(165,180,252,0.34)" strokeWidth="1.5" />
            <ellipse cx="32" cy="52" rx="13" ry="3" fill="rgba(0,0,0,0.45)" />
            <circle cx="32" cy="31" r="17" fill={`url(#${gA})`} />
            <path d="M 22 23 C 26 20 31 21 33 24 C 35 27 31 30 28 31 C 25 32 23 36 25 40 C 21 38 18 32 19 27 Z" fill={`url(#${gB})`} opacity="0.92" />
            <path d="M 38 20 C 43 22 46 27 45 33 C 42 36 38 35 37 31 C 36 27 35 23 38 20 Z" fill={`url(#${gB})`} opacity="0.88" />
            <ellipse cx="32" cy="31" rx="22" ry="7.5" transform="rotate(-18 32 31)" fill="none" stroke="rgba(255,255,255,0.42)" strokeWidth="2.2" />
            <circle cx="26" cy="23" r="4" fill="rgba(255,255,255,0.28)" />
          </>
        );
      case "cards":
        return (
          <>
            <defs>
              <linearGradient id={gGlow} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#064E3B" />
                <stop offset="100%" stopColor="#0B1721" />
              </linearGradient>
              <linearGradient id={gA} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#6EE7B7" />
                <stop offset="100%" stopColor="#059669" />
              </linearGradient>
              <linearGradient id={gB} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ECFDF5" />
                <stop offset="100%" stopColor="#A7F3D0" />
              </linearGradient>
            </defs>
            <rect x="4" y="4" width="56" height="56" rx="16" fill={`url(#${gGlow})`} />
            <rect x="5" y="5" width="54" height="54" rx="15" fill="none" stroke="rgba(110,231,183,0.34)" strokeWidth="1.5" />
            <rect x="20" y="13" width="26" height="32" rx="6" transform="rotate(8 33 29)" fill="#047857" opacity="0.7" />
            <rect x="16" y="16" width="27" height="33" rx="6" transform="rotate(-4 29 32)" fill={`url(#${gA})`} />
            <rect x="19" y="19" width="24" height="30" rx="5.5" fill={`url(#${gB})`} />
            <line x1="24" y1="29" x2="38" y2="29" stroke="#047857" strokeWidth="3" strokeLinecap="round" />
            <line x1="24" y1="36" x2="34" y2="36" stroke="#10B981" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="38" cy="23" r="2.6" fill="#F59E0B" />
          </>
        );
      case "trophy":
      case "crown":
        return (
          <>
            <defs>
              <linearGradient id={gGlow} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#451A03" />
                <stop offset="100%" stopColor="#17141D" />
              </linearGradient>
              <linearGradient id={gA} x1="15%" y1="0%" x2="85%" y2="100%">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="45%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#B45309" />
              </linearGradient>
              <linearGradient id={gB} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FDE68A" />
                <stop offset="100%" stopColor="#D97706" />
              </linearGradient>
            </defs>
            <rect x="4" y="4" width="56" height="56" rx="16" fill={`url(#${gGlow})`} />
            <rect x="5" y="5" width="54" height="54" rx="15" fill="none" stroke="rgba(251,191,36,0.36)" strokeWidth="1.5" />
            <ellipse cx="32" cy="52" rx="12" ry="3" fill="rgba(0,0,0,0.5)" />
            <path d="M 19 20 C 14 20 14 30 21 31 M 45 20 C 50 20 50 30 43 31" fill="none" stroke={`url(#${gB})`} strokeWidth="3.2" strokeLinecap="round" />
            <path d="M 21 16 H 43 L 40 31 C 39 36.5 36 39 32 39 C 28 39 25 36.5 24 31 Z" fill={`url(#${gA})`} />
            <rect x="29.5" y="38" width="5" height="8" rx="1.5" fill="#D97706" />
            <rect x="23" y="46" width="18" height="4.5" rx="2.2" fill={`url(#${gA})`} />
            <path d="M 25 19 L 27 30" stroke="rgba(255,255,255,0.55)" strokeWidth="2.4" strokeLinecap="round" />
          </>
        );
      case "flame":
        return (
          <>
            <defs>
              <linearGradient id={gGlow} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#431407" />
                <stop offset="100%" stopColor="#141118" />
              </linearGradient>
              <linearGradient id={gA} x1="50%" y1="0%" x2="50%" y2="100%">
                <stop offset="0%" stopColor="#FDE047" />
                <stop offset="50%" stopColor="#F97316" />
                <stop offset="100%" stopColor="#DC2626" />
              </linearGradient>
            </defs>
            <rect x="4" y="4" width="56" height="56" rx="16" fill={`url(#${gGlow})`} />
            <rect x="5" y="5" width="54" height="54" rx="15" fill="none" stroke="rgba(251,146,60,0.36)" strokeWidth="1.5" />
            <path d="M 33 13 C 42 22 46 31 44 39 C 42 46 37 50 32 50 C 24 50 20 44 20 37 C 20 30 24 26 26 23 C 27 27 29 28 31 27 C 29 21 31 16 33 13 Z" fill={`url(#${gA})`} />
            <path d="M 32 29 C 36 34 37 40 34 44 C 31 46 28 45 27 42 C 26 38 29 33 32 29 Z" fill="#FEF08A" opacity="0.92" />
          </>
        );
      case "bolt":
        return (
          <>
            <defs>
              <linearGradient id={gGlow} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#0F2E36" />
                <stop offset="100%" stopColor="#0B131E" />
              </linearGradient>
              <linearGradient id={gA} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#A5F3FC" />
                <stop offset="50%" stopColor="#2DD4BF" />
                <stop offset="100%" stopColor="#0284C7" />
              </linearGradient>
            </defs>
            <rect x="4" y="4" width="56" height="56" rx="16" fill={`url(#${gGlow})`} />
            <rect x="5" y="5" width="54" height="54" rx="15" fill="none" stroke="rgba(45,212,191,0.36)" strokeWidth="1.5" />
            <path d="M 36 12 L 19 34 H 31 L 27 52 L 45 29 H 33 Z" fill={`url(#${gA})`} stroke="rgba(255,255,255,0.42)" strokeWidth="1.2" strokeLinejoin="round" />
          </>
        );
      case "translate":
        return (
          <>
            <defs>
              <linearGradient id={gGlow} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#0C4A6E" />
                <stop offset="100%" stopColor="#0F172A" />
              </linearGradient>
              <linearGradient id={gA} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#7DD3FC" />
                <stop offset="100%" stopColor="#0284C7" />
              </linearGradient>
              <linearGradient id={gB} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#5EEAD4" />
                <stop offset="100%" stopColor="#0D9488" />
              </linearGradient>
            </defs>
            <rect x="4" y="4" width="56" height="56" rx="16" fill={`url(#${gGlow})`} />
            <rect x="5" y="5" width="54" height="54" rx="15" fill="none" stroke="rgba(56,189,248,0.36)" strokeWidth="1.5" />
            <rect x="13" y="15" width="23" height="20" rx="6" fill={`url(#${gA})`} />
            <rect x="28" y="29" width="23" height="20" rx="6" fill={`url(#${gB})`} />
            <line x1="19" y1="22" x2="30" y2="22" stroke="#F8FAFC" strokeWidth="2.4" strokeLinecap="round" />
            <line x1="19" y1="27" x2="26" y2="27" stroke="rgba(255,255,255,0.75)" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="34" y1="36" x2="45" y2="36" stroke="#F8FAFC" strokeWidth="2.4" strokeLinecap="round" />
            <line x1="34" y1="41" x2="42" y2="41" stroke="rgba(255,255,255,0.75)" strokeWidth="2.2" strokeLinecap="round" />
          </>
        );
      case "camera":
        return (
          <>
            <defs>
              <linearGradient id={gGlow} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#1E293B" />
                <stop offset="100%" stopColor="#090D16" />
              </linearGradient>
              <linearGradient id={gA} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#F8FAFC" />
                <stop offset="100%" stopColor="#94A3B8" />
              </linearGradient>
              <radialGradient id={gB} cx="40%" cy="35%" r="65%">
                <stop offset="0%" stopColor="#5EEAD4" />
                <stop offset="55%" stopColor="#0284C7" />
                <stop offset="100%" stopColor="#0F172A" />
              </radialGradient>
            </defs>
            <rect x="4" y="4" width="56" height="56" rx="16" fill={`url(#${gGlow})`} />
            <rect x="5" y="5" width="54" height="54" rx="15" fill="none" stroke="rgba(148,163,184,0.34)" strokeWidth="1.5" />
            <path d="M 15 24 C 15 21.5 17 20 19.5 20 H 24 L 26.5 16 H 37.5 L 40 20 H 44.5 C 47 20 49 21.5 49 24 V 43 C 49 45.5 47 47 44.5 47 H 19.5 C 17 47 15 45.5 15 43 Z" fill={`url(#${gA})`} />
            <circle cx="32" cy="34" r="9.5" fill="#0F172A" />
            <circle cx="32" cy="34" r="6.8" fill={`url(#${gB})`} />
            <circle cx="29.5" cy="31.5" r="2" fill="rgba(255,255,255,0.72)" />
          </>
        );
      case "shuffle":
        return (
          <>
            <defs>
              <linearGradient id={gGlow} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#134E4A" />
                <stop offset="100%" stopColor="#0F172A" />
              </linearGradient>
              <linearGradient id={gA} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FDE68A" />
                <stop offset="50%" stopColor="#2DD4BF" />
                <stop offset="100%" stopColor="#38BDF8" />
              </linearGradient>
            </defs>
            <rect x="4" y="4" width="56" height="56" rx="16" fill={`url(#${gGlow})`} />
            <rect x="5" y="5" width="54" height="54" rx="15" fill="none" stroke="rgba(45,212,191,0.38)" strokeWidth="1.5" />
            <path d="M 16 23 H 25 L 39 41 H 48 M 44 37 L 48 41 L 44 45" fill="none" stroke={`url(#${gA})`} strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M 16 41 H 25 L 39 23 H 48 M 44 19 L 48 23 L 44 27" fill="none" stroke="#F8FAFC" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" opacity="0.9" />
          </>
        );
      case "share":
        return (
          <>
            <defs>
              <linearGradient id={gGlow} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#312E81" />
                <stop offset="100%" stopColor="#0F172A" />
              </linearGradient>
              <linearGradient id={gA} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FDE68A" />
                <stop offset="100%" stopColor="#38BDF8" />
              </linearGradient>
            </defs>
            <rect x="4" y="4" width="56" height="56" rx="16" fill={`url(#${gGlow})`} />
            <rect x="5" y="5" width="54" height="54" rx="15" fill="none" stroke="rgba(129,140,248,0.4)" strokeWidth="1.5" />
            <line x1="22" y1="32" x2="41" y2="21" stroke="rgba(255,255,255,0.6)" strokeWidth="3" strokeLinecap="round" />
            <line x1="22" y1="32" x2="41" y2="43" stroke="rgba(255,255,255,0.6)" strokeWidth="3" strokeLinecap="round" />
            <circle cx="42" cy="20" r="6" fill={`url(#${gA})`} />
            <circle cx="20" cy="32" r="6" fill="#2DD4BF" />
            <circle cx="42" cy="44" r="6" fill="#A5B4FC" />
          </>
        );
      case "book":
      case "shield":
      case "sparkles":
      case "check":
      default:
        return (
          <>
            <defs>
              <linearGradient id={gGlow} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#134E4A" />
                <stop offset="100%" stopColor="#0B131E" />
              </linearGradient>
              <linearGradient id={gA} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#99F6E4" />
                <stop offset="100%" stopColor="#0D9488" />
              </linearGradient>
            </defs>
            <rect x="4" y="4" width="56" height="56" rx="16" fill={`url(#${gGlow})`} />
            <rect x="5" y="5" width="54" height="54" rx="15" fill="none" stroke="rgba(45,212,191,0.34)" strokeWidth="1.5" />
            <path d="M 16 19 C 22 17 28 18 32 21 C 36 18 42 17 48 19 V 44 C 42 42 36 43 32 46 C 28 43 22 42 16 44 Z" fill={`url(#${gA})`} />
            <line x1="32" y1="21" x2="32" y2="46" stroke="rgba(15,23,42,0.35)" strokeWidth="2" />
            <circle cx="46" cy="18" r="3" fill="#FDE68A" />
          </>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={`shrink-0 drop-shadow-[0_6px_12px_rgba(0,0,0,0.28)] ${className}`}
      aria-hidden="true"
    >
      {renderGlyph()}
    </svg>
  );
};
