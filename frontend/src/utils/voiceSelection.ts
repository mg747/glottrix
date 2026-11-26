import { useEffect, useMemo, useState } from "react";
import type { SpeakOptions } from "../api";
import type { Partner } from "../types";

export interface VoicePreset {
  key: string;
  label: string;
  voice: string;
  partner?: Partner;
}

/**
 * Build voice/dialect presets for a language from partner metadata,
 * guaranteeing both female and male choices are available.
 */
export function buildVoicePresets(partners: Partner[], language: string): VoicePreset[] {
  const norm = (language || "").trim().toLowerCase();
  const matched = partners.filter((p) => (p.language || p.focus || "").toLowerCase() === norm);

  const presets: VoicePreset[] = matched.map((p) => {
    const location = p.state ? `${p.city}, ${p.state}` : p.city;
    const genderLabel = p.gender === "male" ? "Male" : p.gender === "female" ? "Female" : "";
    const tag = genderLabel ? ` (${genderLabel})` : "";
    return {
      key: `partner:${p.id}`,
      label: `${p.name} · ${location}${tag}`,
      voice: p.voice || (p.gender === "male" ? "Puck" : "Aoede"),
      partner: p,
    };
  });

  const hasFemale = matched.some((p) => p.gender === "female");
  const hasMale = matched.some((p) => p.gender === "male");

  if (!hasFemale) {
    presets.push({
      key: "gender:female",
      label: `Female Voice (${language})`,
      voice: "female",
    });
  }
  if (!hasMale) {
    presets.push({
      key: "gender:male",
      label: `Male Voice (${language})`,
      voice: "male",
    });
  }

  return presets;
}

/**
 * Convert a selected VoicePreset into arguments compatible with api.speak().
 */
export function resolveSpeakTarget(
  preset: VoicePreset | undefined,
  fallbackVoice = "Aoede"
): { voice: string; options?: SpeakOptions } {
  if (!preset) {
    return { voice: fallbackVoice };
  }
  if (preset.partner) {
    return {
      voice: preset.voice,
      options: {
        partnerId: preset.partner.id,
        accent: preset.partner.accent,
        edgeVoice: preset.partner.edge_voice,
        bcp47: preset.partner.bcp47,
      },
    };
  }
  return { voice: preset.voice || fallbackVoice };
}

/**
 * Manage the active voice/dialect preset for a selected target language.
 */
export function useLanguageVoicePreset(partners: Partner[], language: string) {
  const presets = useMemo(() => buildVoicePresets(partners, language), [partners, language]);
  const [selectedKey, setSelectedKey] = useState<string>(() => presets[0]?.key || "");

  useEffect(() => {
    if (!presets.some((p) => p.key === selectedKey)) {
      setSelectedKey(presets[0]?.key || "");
    }
  }, [presets, selectedKey]);

  const activePreset = useMemo(
    () => presets.find((p) => p.key === selectedKey) || presets[0],
    [presets, selectedKey]
  );

  return { presets, selectedKey, setSelectedKey, activePreset };
}
