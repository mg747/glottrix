import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Globe2,
  Send,
  Volume2,
  VolumeX,
  ShieldAlert,
  Trash2,
  MapPin,
  Mic,
  Square,
  Gauge,
  Eye,
  EyeOff,
  Radio,
  BookmarkPlus,
} from "lucide-react";
import { api } from "../api";
import type { AppMeta, ChatMessage, Partner, UserProfile } from "../types";
import { Avatar } from "./Avatar";
import { Studio3DIcon } from "./Studio3DIcon";

interface Props {
  user: UserProfile;
  meta: AppMeta;
  onUserUpdate: (u: UserProfile) => void;
}

export const CulturalArenaView: React.FC<Props> = ({ user, meta, onUserUpdate }) => {
  const [targetLang, setTargetLang] = useState(user.target_lang || "Spanish");
  const initialPartner =
    meta.partners.find((p) => p.language?.toLowerCase() === (user.target_lang || "Spanish").toLowerCase()) ||
    meta.partners[0];
  const [partnerId, setPartnerId] = useState(initialPartner?.id || "mateo");
  const [showAllPartners, setShowAllPartners] = useState(false);
  const [genderFilter, setGenderFilter] = useState<"all" | "female" | "male">("all");

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [recording, setRecording] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [showGuides, setShowGuides] = useState(true);
  const [playbackRate, setPlaybackRate] = useState<0.75 | 1.0 | 1.15>(1.0);
  const [speakingTag, setSpeakingTag] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState("");
  const [error, setError] = useState("");

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const localPartners = useMemo(() => {
    const matched = meta.partners.filter(
      (p) => (p.language || p.focus).toLowerCase() === targetLang.toLowerCase()
    );
    return matched.length > 0 ? matched : meta.partners.slice(0, 1);
  }, [meta.partners, targetLang]);

  const basePartners = showAllPartners ? meta.partners : localPartners;
  const hasGenderChoices = useMemo(
    () =>
      basePartners.some((p) => p.gender === "female") &&
      basePartners.some((p) => p.gender === "male"),
    [basePartners]
  );

  const visiblePartners = useMemo(() => {
    if (genderFilter === "all") return basePartners;
    const filtered = basePartners.filter((p) => p.gender === genderFilter);
    return filtered.length > 0 ? filtered : basePartners;
  }, [basePartners, genderFilter]);

  useEffect(() => {
    const current = meta.partners.find((p) => p.id === partnerId);
    if (!current || (current.language || "").toLowerCase() !== targetLang.toLowerCase()) {
      const nextPartner = localPartners[0];
      if (nextPartner && nextPartner.id !== partnerId) {
        setPartnerId(nextPartner.id);
      }
      setGenderFilter("all");
    }
  }, [targetLang, localPartners, meta.partners, partnerId]);

  const partner: Partner = useMemo(() => {
    const exact = meta.partners.find((p) => p.id === partnerId);
    if (exact && (showAllPartners || (exact.language || "").toLowerCase() === targetLang.toLowerCase())) {
      return exact;
    }
    return localPartners[0] || meta.partners[0];
  }, [meta.partners, partnerId, localPartners, showAllPartners, targetLang]);

  useEffect(() => {
    return () => {
      api.stopSpeaking();
      if (mediaRecorderRef.current) {
        mediaRecorderRef.current.onstop = null;
        if (mediaRecorderRef.current.state !== "inactive") {
          mediaRecorderRef.current.stop();
        }
      }
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setError("");
    api.stopSpeaking();
    setSpeakingTag(null);
    api
      .getArenaMessages(targetLang, partner.id)
      .then((res) => {
        if (!cancelled) setMessages(res.messages);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load exchange");
      });
    return () => {
      cancelled = true;
    };
  }, [targetLang, partner.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const speakAsPartner = async (text: string, tag: string, rateOverride?: number) => {
    if (!text.trim() || !partner) return;
    await api.speak(text, targetLang, partner.voice || "Aoede", rateOverride ?? playbackRate, {
      partnerId: partner.id,
      accent: partner.accent,
      edgeVoice: partner.edge_voice,
      bcp47: partner.bcp47,
      onStart: () => setSpeakingTag(tag),
      onEnd: () => setSpeakingTag((prev) => (prev === tag ? null : prev)),
    });
  };

  const handleSelectPartner = (p: Partner) => {
    api.stopSpeaking();
    setSpeakingTag(null);
    if (p.language && p.language.toLowerCase() !== targetLang.toLowerCase()) {
      setTargetLang(p.language);
    }
    setPartnerId(p.id);
  };

  const sendMessage = async (text: string) => {
    const clean = text.trim();
    if (!clean || loading) return;
    setError("");
    setInput("");
    setLoading(true);
    const optimisticIdx = messages.length;
    setMessages((prev) => [...prev, { role: "user", content: clean }]);
    try {
      const res = await api.sendArenaMessage({
        message: clean,
        target_lang: targetLang,
        partner_id: partner.id,
      });
      const turn = res.turn;
      const appended: ChatMessage[] = [];
      if (turn.moderator_feedback) {
        appended.push({ role: "moderator", content: turn.moderator_feedback });
      }
      appended.push({
        role: "assistant",
        content: turn.partner_reply,
        phonetic: turn.phonetic_guide,
        translation: turn.translation,
        cultural_note: turn.cultural_insight,
      });
      setMessages((prev) => [...prev, ...appended]);
      onUserUpdate(res.user);
      if (autoSpeak) {
        await speakAsPartner(turn.partner_reply, "latest");
      }
    } catch (err) {
      setMessages((prev) => prev.filter((_, idx) => idx !== optimisticIdx));
      setInput(clean);
      setError(err instanceof Error ? err.message : "Cultural exchange request failed");
    } finally {
      setLoading(false);
    }
  };

  const handleSavePhrase = async (msg: ChatMessage) => {
    try {
      const res = await api.addCard({
        word: msg.content.slice(0, 180),
        language: targetLang,
        phonetic: msg.phonetic || "",
        part_of_speech: "expression",
        definition: msg.translation || `Expression from ${partner.name} (${partner.city})`,
        examples: [msg.content],
      });
      onUserUpdate(res.user);
      setSavedToast("Saved to Flashcard Dojo (+10 XP)");
      window.setTimeout(() => setSavedToast(""), 2400);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save phrase");
    }
  };

  const toggleRecording = async () => {
    if (recording && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setRecording(false);
      return;
    }

    setError("");
    api.stopSpeaking();
    setSpeakingTag(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        if (streamRef.current === stream) streamRef.current = null;
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        if (blob.size < 400) return;
        setLoading(true);
        try {
          const res = await api.sendArenaVoice(blob, targetLang, partner.id);
          const a = res.analysis;
          const appended: ChatMessage[] = [
            {
              role: "user",
              content: a.transcript,
              pronunciation_score: a.pronunciation_score,
            },
          ];
          if (a.moderator_feedback) {
            appended.push({ role: "moderator", content: a.moderator_feedback });
          }
          appended.push({
            role: "assistant",
            content: a.partner_reply,
            phonetic: a.phonetic_guide,
            translation: a.translation,
            cultural_note: a.cultural_insight,
          });
          setMessages((prev) => [...prev, ...appended]);
          onUserUpdate(res.user);
          if (autoSpeak) {
            await speakAsPartner(a.partner_reply, "latest");
          }
        } catch (err) {
          setError(err instanceof Error ? err.message : "Voice message could not be processed");
        } finally {
          setLoading(false);
        }
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setError("Microphone access denied or unavailable. Check browser permissions.");
    }
  };

  const handleClear = async () => {
    api.stopSpeaking();
    setSpeakingTag(null);
    await api.clearArenaMessages(targetLang, partner.id);
    setMessages([]);
  };

  return (
    <div className="space-y-4 pb-8">
      <div className="glass-panel rounded-3xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Studio3DIcon name="globe" size={42} />
            <div>
              <h1 className="font-display text-xl sm:text-2xl font-bold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
                Cultural Exchange Partners
              </h1>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                Practice directly with regional partners who speak with authentic local city accents.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={targetLang}
              onChange={(e) => setTargetLang(e.target.value)}
              className="rounded-xl bg-white dark:bg-[#0D131D] border border-stone-300 dark:border-slate-700 px-3 py-2 text-xs text-teal-800 dark:text-teal-300 font-medium focus:outline-none focus:border-teal-600 dark:focus:border-teal-400"
            >
              {meta.language_names.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setAutoSpeak((v) => !v)}
              className={`px-3 py-2 rounded-xl border text-xs flex items-center gap-1.5 font-medium transition ${
                autoSpeak
                  ? "bg-teal-50 dark:bg-teal-500/15 border-teal-300 dark:border-teal-500/35 text-teal-800 dark:text-teal-200"
                  : "bg-[#FAF8F4] dark:bg-[#101621] border-stone-300 dark:border-slate-700 text-zinc-600 dark:text-zinc-400"
              }`}
              title="Automatically speak partner replies aloud"
            >
              {autoSpeak ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              Auto-Voice
            </button>
            <button
              type="button"
              onClick={() => setShowGuides((v) => !v)}
              className="px-3 py-2 rounded-xl bg-[#FAF8F4] dark:bg-[#101621] border border-stone-300 dark:border-slate-700 text-xs text-zinc-700 dark:text-zinc-200 hover:border-teal-600 dark:hover:border-teal-400 flex items-center gap-1 font-medium"
            >
              {showGuides ? <Eye className="w-3.5 h-3.5 text-teal-700 dark:text-teal-300" /> : <EyeOff className="w-3.5 h-3.5" />}
              Guides
            </button>
            <button
              type="button"
              onClick={() => {
                const next = playbackRate === 1.0 ? 0.75 : playbackRate === 0.75 ? 1.15 : 1.0;
                setPlaybackRate(next);
              }}
              className="px-3 py-2 rounded-xl bg-[#FAF8F4] dark:bg-[#101621] border border-stone-300 dark:border-slate-700 text-xs text-zinc-700 dark:text-zinc-200 hover:border-teal-600 dark:hover:border-teal-400 flex items-center gap-1 font-mono font-semibold"
            >
              <Gauge className="w-3.5 h-3.5" /> {playbackRate}x
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="px-3 py-2 rounded-xl bg-[#FAF8F4] dark:bg-[#101621] border border-stone-300 dark:border-slate-700 text-xs text-zinc-600 dark:text-zinc-300 hover:text-rose-700 dark:hover:text-rose-200 hover:border-rose-300 dark:hover:border-rose-400/40 flex items-center gap-1 font-medium"
            >
              <Trash2 className="w-3.5 h-3.5" /> Reset
            </button>
          </div>
        </div>

        {/* Local Partner & Dialect Strip */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="font-semibold uppercase tracking-wider text-teal-800 dark:text-teal-300">
              {showAllPartners
                ? `All Global Cultural Partners (${visiblePartners.length})`
                : `Local ${targetLang} Partners & Regional Accents (${visiblePartners.length})`}
            </span>
            <div className="flex items-center gap-2">
              {hasGenderChoices && (
                <div className="inline-flex rounded-lg bg-[#F4F1EA] dark:bg-[#0D131D] border border-[#E5E0D5] dark:border-slate-800 p-0.5 text-[10px] font-medium">
                  {(["all", "female", "male"] as const).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => {
                        setGenderFilter(g);
                        if (g !== "all" && partner?.gender !== g) {
                          const sameState = basePartners.find(
                            (p) =>
                              p.gender === g &&
                              ((partner?.state && p.state === partner.state) || p.city === partner?.city)
                          );
                          const next = sameState || basePartners.find((p) => p.gender === g);
                          if (next) handleSelectPartner(next);
                        }
                      }}
                      className={`px-2 py-0.5 rounded-md capitalize transition ${
                        genderFilter === g
                          ? "bg-white dark:bg-[#192334] text-indigo-800 dark:text-indigo-200 shadow-sm font-semibold"
                          : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
                      }`}
                    >
                      {g === "all" ? "All Voices" : g}
                    </button>
                  ))}
                </div>
              )}
              <button
                type="button"
                onClick={() => setShowAllPartners((v) => !v)}
                className="text-indigo-700 dark:text-indigo-300 hover:text-indigo-900 dark:hover:text-indigo-200 font-medium underline underline-offset-2"
              >
                {showAllPartners ? `Only ${targetLang} locals` : `Browse all ${meta.partners.length} voices`}
              </button>
            </div>
          </div>

          <div className="flex gap-2.5 overflow-x-auto pb-1">
            {visiblePartners.map((p) => {
              const active = p.id === partner.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectPartner(p)}
                  className={`shrink-0 rounded-2xl px-3.5 py-2.5 border text-left transition flex items-center gap-3 ${
                    active
                      ? "bg-teal-50/70 dark:bg-teal-500/15 border-teal-600 dark:border-teal-400 text-zinc-900 dark:text-zinc-50 shadow-sm"
                      : "bg-[#FAF8F4] dark:bg-[#101621] border-[#E5E0D5] dark:border-slate-800 text-zinc-700 dark:text-zinc-200 hover:border-stone-400 dark:hover:border-slate-600"
                  }`}
                >
                  <Avatar
                    seed={p.avatar_seed}
                    alt={p.name}
                    gender={p.gender}
                    country={p.country}
                    language={p.language}
                    className="w-11 h-11 rounded-xl bg-slate-900 border border-[#E5E0D5] dark:border-slate-700 text-sm shrink-0 shadow-sm"
                  />
                  <div>
                    <div className="text-xs font-bold flex items-center gap-1.5 text-zinc-900 dark:text-zinc-50">
                      {p.name}
                      <span className="text-[9px] font-semibold uppercase px-1.5 py-0.5 rounded bg-teal-100 dark:bg-teal-500/20 text-teal-800 dark:text-teal-200">
                        {p.language || p.focus}
                      </span>
                      {p.gender && (
                        <span
                          className={`text-[9px] capitalize px-1.5 py-0.5 rounded font-medium ${
                            p.gender === "male"
                              ? "bg-sky-100 dark:bg-sky-500/20 text-sky-800 dark:text-sky-200"
                              : "bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-200"
                          }`}
                        >
                          {p.gender}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-zinc-600 dark:text-zinc-300 flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3 h-3 text-teal-700 dark:text-teal-300" />
                      {p.city}
                      {p.state ? `, ${p.state}` : p.country ? `, ${p.country}` : ""}
                    </div>
                    {p.accent && (
                      <div className="text-[10px] text-amber-800 dark:text-amber-300 mt-0.5 font-medium">{p.accent}</div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Local Accent Banner */}
        {partner && (
          <div className="rounded-2xl bg-[#FAF8F4] dark:bg-[#101621] border border-[#E5E0D5] dark:border-slate-800 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Avatar
                seed={partner.avatar_seed}
                alt={partner.name}
                gender={partner.gender}
                country={partner.country}
                language={partner.language}
                className="w-12 h-12 rounded-2xl border border-teal-500/35 shrink-0 shadow-md"
              />
              <div className="space-y-0.5">
              <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-50 flex flex-wrap items-center gap-2">
                <span>
                  {partner.name} · {partner.city}
                  {partner.state ? `, ${partner.state}` : ""}
                  {partner.country ? `, ${partner.country}` : ""}
                </span>
                {partner.gender && (
                  <span
                    className={`text-[10px] capitalize px-2 py-0.5 rounded-full border font-medium ${
                      partner.gender === "male"
                        ? "bg-sky-50 dark:bg-sky-500/15 border-sky-200 dark:border-sky-400/30 text-sky-800 dark:text-sky-200"
                        : "bg-amber-50 dark:bg-amber-500/15 border-amber-200 dark:border-amber-400/30 text-amber-800 dark:text-amber-200"
                    }`}
                  >
                    {partner.gender}
                  </span>
                )}
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200 dark:border-indigo-400/30 text-indigo-800 dark:text-indigo-200 font-medium">
                  {partner.accent || targetLang}
                </span>
                {partner.edge_voice && (
                  <span className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400">({partner.bcp47})</span>
                )}
              </div>
              <div className="text-[11px] text-zinc-500 dark:text-zinc-400">{partner.vibe}</div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {speakingTag && (
                <button
                  type="button"
                  onClick={() => {
                    api.stopSpeaking();
                    setSpeakingTag(null);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-300 dark:border-rose-400/40 text-xs text-rose-700 dark:text-rose-200 font-semibold flex items-center gap-1.5"
                >
                  <Radio className="w-3.5 h-3.5 animate-pulse" /> Stop Audio
                </button>
              )}
              {partner.local_greeting && (
                <button
                  type="button"
                  onClick={() => speakAsPartner(partner.local_greeting, "greeting")}
                  className="px-3.5 py-1.5 rounded-xl bg-white dark:bg-[#162030] border border-teal-300 dark:border-teal-500/40 text-xs text-teal-800 dark:text-teal-200 font-semibold hover:bg-teal-50 dark:hover:bg-teal-500/20 flex items-center gap-1.5"
                >
                  <Volume2 className={`w-3.5 h-3.5 ${speakingTag === "greeting" ? "animate-pulse" : ""}`} />
                  Hear {partner.name}&apos;s Accent
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {savedToast && (
        <div className="rounded-xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-400/35 px-4 py-2 text-xs text-emerald-900 dark:text-emerald-200 font-medium">
          {savedToast}
        </div>
      )}

      {error && (
        <div className="rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-400/35 px-4 py-2.5 text-sm text-rose-700 dark:text-rose-200">
          {error}
        </div>
      )}

      {/* Arena Feed */}
      <div className="glass-panel rounded-3xl p-4 sm:p-5 min-h-[340px] max-h-[50vh] overflow-y-auto space-y-4">
        {messages.length === 0 && (
          <div className="text-center py-8 px-4 space-y-4">
            <div className="inline-flex flex-col items-center gap-2 max-w-xl rounded-2xl bg-[#FAF8F4] dark:bg-[#101621] border border-[#E5E0D5] dark:border-slate-800 px-5 py-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                {partner.name} · {partner.city} ({partner.accent || targetLang})
              </div>
              <div className="text-base sm:text-lg font-medium text-zinc-900 dark:text-zinc-50">
                {partner.local_greeting || `Hello! Let's practice ${targetLang} together.`}
              </div>
              {showGuides && partner.greeting_meaning && (
                <div className="text-xs text-zinc-600 dark:text-zinc-400">{partner.greeting_meaning}</div>
              )}
              <div className="flex flex-wrap justify-center gap-2 pt-2">
                {partner.local_greeting && (
                  <button
                    type="button"
                    onClick={() => speakAsPartner(partner.local_greeting, "welcome")}
                    className="px-4 py-2 rounded-xl bg-white dark:bg-[#162030] border border-stone-300 dark:border-slate-700 text-xs text-teal-800 dark:text-teal-200 font-semibold hover:bg-teal-50 dark:hover:bg-teal-500/15 flex items-center gap-1.5"
                  >
                    <Volume2 className="w-3.5 h-3.5" /> Listen to {partner.name}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    sendMessage(
                      partner.user_starter || `Say hello to ${partner.name} in natural ${targetLang}`
                    )
                  }
                  className="btn-primary px-5 py-2 rounded-xl text-xs"
                >
                  Reply in {targetLang} &amp; Start Chat
                </button>
              </div>
            </div>
          </div>
        )}

        {messages.map((m, idx) => {
          if (m.role === "moderator") {
            return (
              <div
                key={idx}
                className="rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-400/30 px-4 py-2.5 text-xs text-emerald-900 dark:text-emerald-200 flex items-start gap-2"
              >
                <ShieldAlert className="w-4 h-4 text-emerald-700 dark:text-emerald-300 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold uppercase mr-1.5">Language Tip:</span>
                  {m.content}
                </div>
              </div>
            );
          }

          const msgTag = `msg-${idx}`;
          const isSpeakingThis = speakingTag === msgTag || (speakingTag === "latest" && idx === messages.length - 1);

          return (
            <div key={idx} className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}>
              <div
                className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3 space-y-1.5 ${
                  m.role === "user"
                    ? "bg-teal-700 text-white shadow-sm"
                    : "bg-[#F4F1EA] dark:bg-[#151E2C] border border-[#E5E0D5] dark:border-slate-700/80 text-zinc-900 dark:text-zinc-100"
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <span
                    className={`text-[10px] font-semibold uppercase tracking-wider ${
                      m.role === "user" ? "text-teal-100" : "text-indigo-800 dark:text-indigo-300"
                    }`}
                  >
                    {m.role === "user"
                      ? `You${m.pronunciation_score ? ` · ${m.pronunciation_score}% Clarity` : ""}`
                      : `${partner.name} · ${partner.city}${partner.accent ? ` · ${partner.accent}` : ""}`}
                  </span>
                  {m.role === "assistant" && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => speakAsPartner(m.content, msgTag)}
                        className={`p-1 rounded-lg transition ${
                          isSpeakingThis
                            ? "text-white bg-teal-700 animate-pulse"
                            : "text-teal-700 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-500/20"
                        }`}
                        title={`Speak as ${partner.name} (${partner.accent || targetLang})`}
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSavePhrase(m)}
                        className="p-1 rounded-lg text-emerald-700 dark:text-emerald-300 hover:text-emerald-900 dark:hover:text-emerald-100 hover:bg-emerald-100 dark:hover:bg-emerald-500/20"
                        title="Save to Flashcard Dojo"
                      >
                        <BookmarkPlus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
                <div className="text-sm sm:text-base">{m.content}</div>
                {showGuides && m.phonetic && (
                  <div className="text-xs font-mono text-teal-700 dark:text-teal-300">{m.phonetic}</div>
                )}
                {showGuides && m.translation && (
                  <div className="text-xs text-zinc-600 dark:text-zinc-300 pt-1.5 border-t border-[#E2DDD2] dark:border-slate-700/80">
                    {m.translation}
                  </div>
                )}
                {m.cultural_note && (
                  <div className="text-xs text-amber-900 dark:text-amber-200 bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-400/30 rounded-xl px-3 py-1.5">
                    <span className="font-semibold">Local Insight:</span> {m.cultural_note}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {loading && (
          <div className="text-xs font-medium text-indigo-700 dark:text-indigo-300 px-2">
            {partner.name} ({partner.city}) is replying in {targetLang}...
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="glass-panel rounded-2xl p-2.5 flex items-center gap-2"
      >
        <button
          type="button"
          onClick={toggleRecording}
          className={`p-2.5 rounded-xl border transition shrink-0 ${
            recording
              ? "bg-rose-50 dark:bg-rose-500/20 border-rose-400 text-rose-700 dark:text-rose-200 animate-pulse"
              : "bg-teal-50 dark:bg-teal-500/15 border-teal-200 dark:border-teal-500/35 text-teal-700 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-500/25"
          }`}
          title={recording ? "Stop & send voice message" : `Speak in ${targetLang} to ${partner.name}`}
        >
          {recording ? <Square className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        </button>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            recording
              ? `Listening... click stop when you finish speaking ${targetLang}`
              : `Write or speak to ${partner.name} (${partner.city}) in ${targetLang}...`
          }
          className="flex-1 bg-transparent px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="btn-primary px-4 py-2.5 rounded-xl text-sm flex items-center gap-1.5"
        >
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>
    </div>
  );
};
