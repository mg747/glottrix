import React, { useEffect, useState } from "react";

export interface AvatarPreset {
  id: string;
  label: string;
  gender: "male" | "female";
  src: string;
}

export const AVATAR_PRESETS: AvatarPreset[] = [
  { id: "nc3d:female_latam", label: "Latina 3D", gender: "female", src: "/avatars/female_latam.webp" },
  { id: "nc3d:male_latam", label: "Latino 3D", gender: "male", src: "/avatars/male_latam.webp" },
  { id: "nc3d:female_euro", label: "European (F)", gender: "female", src: "/avatars/female_euro.webp" },
  { id: "nc3d:male_euro", label: "European (M)", gender: "male", src: "/avatars/male_euro.webp" },
  { id: "nc3d:female_african", label: "African (F)", gender: "female", src: "/avatars/female_african.webp" },
  { id: "nc3d:male_african", label: "African (M)", gender: "male", src: "/avatars/male_african.webp" },
  { id: "nc3d:female_eastasian", label: "East Asian (F)", gender: "female", src: "/avatars/female_eastasian.webp" },
  { id: "nc3d:male_eastasian", label: "East Asian (M)", gender: "male", src: "/avatars/male_eastasian.webp" },
  { id: "nc3d:female_southasian", label: "South Asian (F)", gender: "female", src: "/avatars/female_southasian.webp" },
  { id: "nc3d:male_southasian", label: "South Asian (M)", gender: "male", src: "/avatars/male_southasian.webp" },
  { id: "nc3d:female_mena", label: "MENA (F)", gender: "female", src: "/avatars/female_mena.webp" },
  { id: "nc3d:male_mena", label: "MENA (M)", gender: "male", src: "/avatars/male_mena.webp" },
];

const EAST_ASIAN_KEYS = [
  "japan",
  "korea",
  "china",
  "taiwan",
  "vietnam",
  "thailand",
  "philippines",
  "indonesia",
  "malaysia",
  "cambodia",
  "laos",
  "myanmar",
  "singapore",
  "japanese",
  "korean",
  "mandarin",
  "vietnamese",
  "thai",
  "tagalog",
  "cebuano",
  "indonesian",
  "javanese",
  "sundanese",
  "malay",
  "khmer",
  "lao",
  "burmese",
];

const SOUTH_ASIAN_KEYS = [
  "india",
  "pakistan",
  "bangladesh",
  "hindi",
  "tamil",
  "telugu",
  "malayalam",
  "marathi",
  "gujarati",
  "bengali",
  "punjabi",
  "urdu",
];

const MENA_KEYS = ["egypt", "lebanon", "morocco", "iran", "israel", "turkey", "arabic", "persian", "hebrew", "turkish"];

const AFRICAN_KEYS = [
  "nigeria",
  "kenya",
  "tanzania",
  "ethiopia",
  "igbo",
  "yoruba",
  "edo",
  "hausa",
  "fulani",
  "pidgin",
  "swahili",
  "amharic",
  "zulu",
];

const LATAM_KEYS = ["colombia", "mexico", "argentina", "brazil"];

export function resolveAvatarSrc(opts: {
  seed?: string;
  gender?: string;
  country?: string;
  language?: string;
}): string {
  const seed = (opts.seed || "").trim();
  const explicitPreset = AVATAR_PRESETS.find((a) => a.id === seed);
  if (explicitPreset) return explicitPreset.src;

  const gRaw = (opts.gender || "").trim().toLowerCase();
  const gender: "male" | "female" =
    gRaw === "male"
      ? "male"
      : gRaw === "female"
        ? "female"
        : seed.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0) % 2 === 0
          ? "female"
          : "male";

  const haystack = `${opts.country || ""} ${opts.language || ""} ${seed}`.toLowerCase();

  let region = "euro";
  if (haystack.includes("afrikaans")) {
    region = "euro";
  } else if (AFRICAN_KEYS.some((k) => haystack.includes(k))) {
    region = "african";
  } else if (LATAM_KEYS.some((k) => haystack.includes(k))) {
    region = "latam";
  } else if (EAST_ASIAN_KEYS.some((k) => haystack.includes(k))) {
    region = "eastasian";
  } else if (SOUTH_ASIAN_KEYS.some((k) => haystack.includes(k))) {
    region = "southasian";
  } else if (MENA_KEYS.some((k) => haystack.includes(k))) {
    region = "mena";
  }

  return `/avatars/${gender}_${region}.webp`;
}

interface Props {
  seed: string;
  alt: string;
  gender?: string;
  country?: string;
  language?: string;
  className?: string;
}

/** Render a gender-aligned 3D studio character portrait with a crisp monogram fallback. */
export const Avatar: React.FC<Props> = ({ seed, alt, gender, country, language, className = "" }) => {
  const [failed, setFailed] = useState(false);
  const src = resolveAvatarSrc({ seed, gender, country, language });

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const initial = (alt || seed || "N").trim().charAt(0).toUpperCase();
  const isMale = (gender || "").toLowerCase() === "male";

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex items-center justify-center bg-gradient-to-br ${
          isMale ? "from-sky-900 to-slate-900 text-sky-200" : "from-teal-900 to-slate-900 text-teal-200"
        } font-display font-bold select-none ${className}`}
      >
        {initial}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
};
