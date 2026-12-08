import React, { useEffect, useState } from "react";

interface Props {
  seed: string;
  alt: string;
  className?: string;
}

/** Render a realistic profile avatar with an offline-safe monogram fallback. */
export const Avatar: React.FC<Props> = ({ seed, alt, className = "" }) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [seed]);

  const initial = (alt || seed || "N").trim().charAt(0).toUpperCase();

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex items-center justify-center bg-gradient-to-br from-[#124148] to-[#0D2532] text-teal-200 font-display font-bold select-none ${className}`}
      >
        {initial}
      </div>
    );
  }

  return (
    <img
      src={`https://api.dicebear.com/9.x/personas/svg?seed=${encodeURIComponent(seed)}`}
      alt={alt}
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
