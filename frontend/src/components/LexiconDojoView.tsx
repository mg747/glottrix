import React, { useEffect, useState } from "react";
import {
  Volume2,
  BookmarkPlus,
  RotateCw,
  Trash2,
  Sparkles,
  Check,
  ChevronLeft,
  ChevronRight,
  Shuffle,
  ArrowLeftRight,
  Copy,
  Languages,
} from "lucide-react";
import { api } from "../api";
import type { AppMeta, DeckCard, DictionaryEntry, TranslationResult, UserProfile, VisionScene } from "../types";
import { buildVoicePresets, resolveSpeakTarget, useLanguageVoicePreset } from "../utils/voiceSelection";
import { Avatar } from "./Avatar";
import { Studio3DIcon } from "./Studio3DIcon";

interface Props {
  user: UserProfile;
  meta: AppMeta;
  onUserUpdate: (u: UserProfile) => void;
  initialSubTab?: "dictionary" | "translator" | "dojo" | "snap";
}

export const LexiconDojoView: React.FC<Props> = ({ user, meta, onUserUpdate, initialSubTab }) => {
  const [subTab, setSubTab] = useState<"dictionary" | "translator" | "dojo" | "snap">(initialSubTab || "dictionary");
  const [targetLang, setTargetLang] = useState(user.target_lang || "Spanish");

  useEffect(() => {
    if (initialSubTab) setSubTab(initialSubTab);
  }, [initialSubTab]);

  const {
    presets: voicePresets,
    selectedKey: voiceKey,
    setSelectedKey: setVoiceKey,
    activePreset: activeVoicePreset,
  } = useLanguageVoicePreset(meta.partners, targetLang);

  const speakForLanguage = (text: string, lang: string) => {
    const preset =
      lang.toLowerCase() === targetLang.toLowerCase()
        ? activeVoicePreset
        : buildVoicePresets(meta.partners, lang)[0];
    const target = resolveSpeakTarget(preset);
    return api.speak(text, lang, target.voice, 1.0, target.options);
  };

  // Dictionary State
  const [word, setWord] = useState("");
  const [style, setStyle] = useState(meta.dictionary_styles[0] || "Oxford Concise");
  const [entry, setEntry] = useState<DictionaryEntry | null>(null);
  const [dictLoading, setDictLoading] = useState(false);
  const [dictError, setDictError] = useState("");
  const [savedNotice, setSavedNotice] = useState("");

  // Natural Translator State
  const [trSourceLang, setTrSourceLang] = useState<string>("auto");
  const [trTone, setTrTone] = useState<"natural" | "street" | "polite" | "professional">("natural");
  const [trInput, setTrInput] = useState("");
  const [trResult, setTrResult] = useState<TranslationResult | null>(null);
  const [trLoading, setTrLoading] = useState(false);
  const [trError, setTrError] = useState("");
  const [trCopied, setTrCopied] = useState(false);

  // Flashcard Dojo State
  const [cards, setCards] = useState<DeckCard[]>([]);
  const [dueOnly, setDueOnly] = useState(false);
  const [deckLangFilter, setDeckLangFilter] = useState<string>("all");
  const [activeIdx, setActiveIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [isShuffled, setIsShuffled] = useState(false);
  const [autoAudio, setAutoAudio] = useState(false);
  const [reverseCard, setReverseCard] = useState(false);
  const [combo, setCombo] = useState(0);
  const [dojoError, setDojoError] = useState("");
  const [savedWords, setSavedWords] = useState<Record<string, boolean>>({});

  // Snap & Learn State
  const [scene, setScene] = useState<VisionScene | null>(null);
  const [visionLoading, setVisionLoading] = useState(false);
  const [visionError, setVisionError] = useState("");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const loadDeck = async (onlyDue = dueOnly, langFilter = deckLangFilter, preserveIdx = false) => {
    setDojoError("");
    try {
      const res = await api.getDeck(onlyDue, langFilter === "all" ? undefined : langFilter);
      setCards(res.cards);
      setIsShuffled(false);
      setActiveIdx((prev) => (preserveIdx && res.cards.length > 0 ? Math.min(prev, res.cards.length - 1) : 0));
      setFlipped(false);
    } catch (err) {
      setDojoError(err instanceof Error ? err.message : "Could not load flashcards");
    }
  };

  const shuffleDeck = () => {
    if (cards.length < 2) return;
    const next = [...cards];
    for (let i = next.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [next[i], next[j]] = [next[j], next[i]];
    }
    if (next.every((c, idx) => c.id === cards[idx].id)) {
      const first = next.shift();
      if (first) next.push(first);
    }
    setCards(next);
    setActiveIdx(0);
    setFlipped(false);
    setIsShuffled(true);
    setSavedNotice(`Shuffled ${next.length} flashcards!`);
    window.setTimeout(() => setSavedNotice(""), 2000);
    if (autoAudio && next[0]) {
      speakForLanguage(next[0].word, next[0].language);
    }
  };

  const advanceCard = (delta: number) => {
    if (cards.length === 0) return;
    const nextIdx = (activeIdx + delta + cards.length) % cards.length;
    setFlipped(false);
    setActiveIdx(nextIdx);
    if (autoAudio && cards[nextIdx]) {
      speakForLanguage(cards[nextIdx].word, cards[nextIdx].language);
    }
  };

  useEffect(() => {
    if (subTab === "dojo") loadDeck(dueOnly, deckLangFilter);
  }, [subTab, dueOnly, deckLangFilter]);

  useEffect(() => {
    if (subTab !== "dojo" || cards.length === 0) return;
    const onKeyDown = (ev: KeyboardEvent) => {
      const tag = (ev.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (ev.key === "ArrowRight") {
        setFlipped(false);
        setActiveIdx((idx) => (idx + 1) % cards.length);
      } else if (ev.key === "ArrowLeft") {
        setFlipped(false);
        setActiveIdx((idx) => (idx - 1 + cards.length) % cards.length);
      } else if (ev.key === " ") {
        ev.preventDefault();
        setFlipped((f) => !f);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [subTab, cards.length]);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!word.trim()) return;
    setDictError("");
    setSavedNotice("");
    setDictLoading(true);
    try {
      const res = await api.lookupWord({ word: word.trim(), target_lang: targetLang, style });
      setEntry(res.entry);
      onUserUpdate(res.user);
    } catch (err) {
      setDictError(err instanceof Error ? err.message : "Dictionary lookup failed");
    } finally {
      setDictLoading(false);
    }
  };

  const saveWordToDeck = async (payload: {
    word: string;
    language: string;
    phonetic: string;
    part_of_speech: string;
    definition: string;
    examples: string[];
  }) => {
    try {
      const res = await api.addCard(payload);
      onUserUpdate(res.user);
      setSavedWords((prev) => ({ ...prev, [payload.word]: true }));
      setSavedNotice(`Saved "${payload.word}" to Flashcard Dojo (+10 XP)`);
      window.setTimeout(() => setSavedNotice(""), 2600);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not save card to deck";
      if (subTab === "snap") setVisionError(msg);
      else if (subTab === "translator") setTrError(msg);
      else if (subTab === "dojo") setDojoError(msg);
      else setDictError(msg);
    }
  };

  const handleTranslate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trInput.trim()) return;
    setTrError("");
    setTrCopied(false);
    setTrLoading(true);
    try {
      const res = await api.translatePhrase({
        text: trInput.trim(),
        source_lang: trSourceLang,
        target_lang: targetLang,
        tone: trTone,
      });
      setTrResult(res.translation);
      onUserUpdate(res.user);
    } catch (err) {
      setTrError(err instanceof Error ? err.message : "Translation failed");
    } finally {
      setTrLoading(false);
    }
  };

  const handleSwapTranslatorLangs = () => {
    const resolvedSource = trSourceLang === "auto" ? trResult?.detected_source || user.native_lang : trSourceLang;
    if (!resolvedSource || resolvedSource === targetLang) return;
    const prevTarget = targetLang;
    setTargetLang(resolvedSource);
    setTrSourceLang(prevTarget);
    if (trResult?.translated_text) {
      setTrInput(trResult.translated_text);
      setTrResult(null);
    }
  };

  const handleReview = async (rating: "again" | "hard" | "good" | "easy") => {
    const current = cards[activeIdx];
    if (!current) return;
    try {
      const res = await api.reviewCard(current.id, rating);
      onUserUpdate(res.user);
      setFlipped(false);
      setCombo((c) => (rating === "good" || rating === "easy" ? c + 1 : rating === "again" ? 0 : c));
      const days = (res.schedule as { interval_days?: number }).interval_days;
      setSavedNotice(
        rating === "again"
          ? `Reviewed "${current.word}" — queued again in 10m (+10 XP)`
          : `Reviewed "${current.word}" — next review in ${days ?? 1}d (+10 XP)`
      );
      window.setTimeout(() => setSavedNotice(""), 2600);
      await loadDeck(dueOnly, deckLangFilter, !dueOnly);
    } catch (err) {
      setDojoError(err instanceof Error ? err.message : "Failed to save review");
    }
  };

  const handleSnapUpload = async (file: File | undefined) => {
    if (!file) return;
    setVisionError("");
    setPreviewUrl(URL.createObjectURL(file));
    setVisionLoading(true);
    try {
      const res = await api.translateScene(file, targetLang);
      setScene(res.scene);
      onUserUpdate(res.user);
    } catch (err) {
      setVisionError(err instanceof Error ? err.message : "Visual scene translation failed");
    } finally {
      setVisionLoading(false);
    }
  };

  const currentCard = cards[activeIdx];

  return (
    <div className="space-y-5 pb-8">
      {/* Mode Switcher */}
      <div className="glass-panel rounded-3xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: "dictionary", icon: "book", label: "Smart Dictionary", activeCls: "bg-teal-700 text-white shadow-sm" },
              { id: "translator", icon: "translate", label: "Natural Translator", activeCls: "bg-sky-700 text-white shadow-sm" },
              {
                id: "dojo",
                icon: "cards",
                label: `Flashcard Dojo (${user.stats.deck_due} due)`,
                activeCls: "bg-emerald-700 text-white shadow-sm",
              },
              { id: "snap", icon: "camera", label: "Snap & Learn", activeCls: "bg-indigo-700 text-white shadow-sm" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSubTab(item.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition ${
                subTab === item.id
                  ? item.activeCls
                  : "bg-[#FAF8F4] dark:bg-[#101621] border border-[#E5E0D5] dark:border-slate-800 text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white"
              }`}
            >
              <Studio3DIcon name={item.icon} size={22} />
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={targetLang}
            onChange={(e) => setTargetLang(e.target.value)}
            aria-label="Target language"
            className="rounded-xl bg-white dark:bg-[#0D131D] border border-stone-300 dark:border-slate-700 px-3 py-2 text-xs text-teal-800 dark:text-teal-300 font-medium focus:outline-none focus:border-teal-600 dark:focus:border-teal-400"
          >
            {meta.language_names.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
          <div className="flex items-center gap-2">
            <Avatar
              seed={activeVoicePreset?.partner?.avatar_seed || activeVoicePreset?.voice || "Aoede"}
              alt={activeVoicePreset?.label || targetLang}
              gender={
                activeVoicePreset?.partner?.gender ||
                (activeVoicePreset?.voice === "male" ? "male" : "female")
              }
              country={activeVoicePreset?.partner?.country}
              language={targetLang}
              className="w-8 h-8 rounded-lg border border-teal-500/35 shrink-0"
            />
            <select
              value={voiceKey}
              onChange={(e) => setVoiceKey(e.target.value)}
              aria-label="Dictionary voice and dialect"
              className="rounded-xl bg-white dark:bg-[#0D131D] border border-stone-300 dark:border-slate-700 px-3 py-2 text-xs text-zinc-700 dark:text-zinc-200 focus:outline-none focus:border-teal-600 dark:focus:border-teal-400"
            >
              {voicePresets.map((vp) => (
                <option key={vp.key} value={vp.key}>
                  {vp.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {savedNotice && (
        <div className="rounded-xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-400/35 px-4 py-2 text-xs text-emerald-900 dark:text-emerald-200 font-medium flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-700 dark:text-emerald-300" /> {savedNotice}
        </div>
      )}

      {/* TAB A: SMART DICTIONARY */}
      {subTab === "dictionary" && (
        <div className="space-y-5">
          <form onSubmit={handleLookup} className="glass-panel rounded-3xl p-5 space-y-4">
            <div className="grid sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1">
                  Word or Expression
                </label>
                <input
                  type="text"
                  value={word}
                  onChange={(e) => setWord(e.target.value)}
                  placeholder={`Search a ${targetLang} word, idiom, or phrase...`}
                  className="w-full rounded-xl bg-white dark:bg-[#0D131D] border border-stone-300 dark:border-slate-700 px-4 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none focus:border-teal-600 dark:focus:border-teal-400"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1">
                  Editorial Style
                </label>
                <select
                  value={style}
                  onChange={(e) => setStyle(e.target.value)}
                  className="w-full rounded-xl bg-white dark:bg-[#0D131D] border border-stone-300 dark:border-slate-700 px-3 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-teal-600 dark:focus:border-teal-400"
                >
                  {meta.dictionary_styles.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <button type="submit" disabled={dictLoading} className="btn-primary px-6 py-2.5 rounded-xl text-sm">
              {dictLoading ? "Looking up word..." : "Look Up Word (+5 XP)"}
            </button>
          </form>

          {dictError && (
            <div className="rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-400/35 px-4 py-3 text-sm text-rose-700 dark:text-rose-200">
              {dictError}
            </div>
          )}

          {entry && (
            <div className="glass-panel rounded-3xl p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="font-display text-3xl font-bold text-zinc-900 dark:text-zinc-50">{entry.word}</h2>
                    <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-teal-50 dark:bg-teal-500/15 text-teal-800 dark:text-teal-200 border border-teal-200 dark:border-teal-500/30">
                      {entry.part_of_speech}
                    </span>
                    <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-500/15 text-indigo-800 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-400/30">
                      {entry.register_tone}
                    </span>
                  </div>
                  <div className="text-sm font-mono text-teal-700 dark:text-teal-300 mt-1">
                    {entry.phonetic} • <span className="text-zinc-500 dark:text-zinc-400">{entry.syllables}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => speakForLanguage(entry.word, entry.language)}
                    className="px-3.5 py-2 rounded-xl bg-[#FAF8F4] dark:bg-[#101621] border border-stone-300 dark:border-slate-700 text-xs text-teal-800 dark:text-teal-200 font-semibold flex items-center gap-1.5 hover:bg-teal-50 dark:hover:bg-teal-500/15"
                  >
                    <Volume2 className="w-4 h-4" /> Hear Audio
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      saveWordToDeck({
                        word: entry.word,
                        language: entry.language,
                        phonetic: entry.phonetic,
                        part_of_speech: entry.part_of_speech,
                        definition: entry.definition,
                        examples: entry.examples.map((ex) => `${ex.target} — ${ex.translation}`),
                      })
                    }
                    className="btn-primary px-4 py-2 rounded-xl text-xs flex items-center gap-1.5"
                  >
                    <BookmarkPlus className="w-4 h-4" /> Save to Deck
                  </button>
                </div>
              </div>

              <div className="rounded-2xl bg-[#FAF8F4] dark:bg-[#101621] border border-[#E5E0D5] dark:border-slate-800 p-4 space-y-2">
                <div className="text-sm sm:text-base text-zinc-900 dark:text-zinc-50 font-semibold">{entry.definition}</div>
                <div className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">{entry.nuance}</div>
              </div>

              <div className="space-y-2.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Context Examples
                </div>
                {entry.examples.map((ex, i) => (
                  <div
                    key={i}
                    className="rounded-2xl bg-[#FAF8F4] dark:bg-[#101621] border border-[#E5E0D5] dark:border-slate-800 p-3.5 flex items-start justify-between gap-3"
                  >
                    <div>
                      <div className="text-sm text-zinc-900 dark:text-zinc-100 font-medium">{ex.target}</div>
                      <div className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">{ex.translation}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => speakForLanguage(ex.target, entry.language)}
                      className="text-teal-700 dark:text-teal-300 hover:text-teal-900 dark:hover:text-teal-100 p-1.5 rounded-lg hover:bg-teal-50 dark:hover:bg-teal-500/15 shrink-0"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              {entry.collocations?.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {entry.collocations.map((col, idx) => (
                    <span
                      key={idx}
                      className="text-xs px-3 py-1 rounded-full bg-stone-100 dark:bg-slate-800 border border-stone-300 dark:border-slate-700 text-zinc-700 dark:text-zinc-300 font-medium"
                    >
                      {col}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB B: NATURAL & COOL PHRASE TRANSLATOR */}
      {subTab === "translator" && (
        <div className="space-y-5">
          <form onSubmit={handleTranslate} className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-3">
              <Studio3DIcon name="translate" size={40} />
              <div>
                <h2 className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50">
                  Natural &amp; Cultural Translator
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Get relatable everyday speech, native slang alternatives, clear syllable stress, and live accent playback.
                </p>
              </div>
            </div>

            <div className="grid sm:grid-cols-12 gap-2.5 items-center">
              <div className="sm:col-span-5">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1">
                  From
                </label>
                <select
                  value={trSourceLang}
                  onChange={(e) => setTrSourceLang(e.target.value)}
                  className="w-full rounded-xl bg-white dark:bg-[#0D131D] border border-stone-300 dark:border-slate-700 px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-teal-600 dark:focus:border-teal-400"
                >
                  <option value="auto">Auto-Detect Language</option>
                  {meta.language_names.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2 flex justify-center sm:pt-5">
                <button
                  type="button"
                  onClick={handleSwapTranslatorLangs}
                  className="p-2 rounded-xl bg-[#FAF8F4] dark:bg-[#101621] border border-stone-300 dark:border-slate-700 hover:border-teal-500 text-teal-700 dark:text-teal-300 transition"
                  title="Swap languages"
                  aria-label="Swap languages"
                >
                  <ArrowLeftRight className="w-4 h-4" />
                </button>
              </div>
              <div className="sm:col-span-5">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1">
                  Into
                </label>
                <select
                  value={targetLang}
                  onChange={(e) => setTargetLang(e.target.value)}
                  className="w-full rounded-xl bg-white dark:bg-[#0D131D] border border-stone-300 dark:border-slate-700 px-3 py-2 text-xs text-teal-800 dark:text-teal-300 font-semibold focus:outline-none focus:border-teal-600 dark:focus:border-teal-400"
                >
                  {meta.language_names.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mr-1">
                Vibe:
              </span>
              {(
                [
                  { id: "natural", label: "Natural & Warm" },
                  { id: "street", label: "Cool Street Slang" },
                  { id: "polite", label: "Polite & Travel" },
                  { id: "professional", label: "Work & Career" },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTrTone(t.id)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold border transition ${
                    trTone === t.id
                      ? "bg-sky-700 border-sky-700 text-white"
                      : "bg-[#FAF8F4] dark:bg-[#101621] border-[#E5E0D5] dark:border-slate-700 text-zinc-700 dark:text-zinc-300 hover:border-sky-500"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <textarea
              rows={3}
              value={trInput}
              onChange={(e) => setTrInput(e.target.value)}
              placeholder={`Type anything to translate naturally into ${targetLang} (e.g. "Let's grab coffee and catch up!")`}
              className="w-full rounded-2xl bg-white dark:bg-[#0D131D] border border-stone-300 dark:border-slate-700 px-4 py-3 text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none focus:border-teal-600 dark:focus:border-teal-400"
            />

            <button type="submit" disabled={trLoading || !trInput.trim()} className="btn-primary px-6 py-2.5 rounded-xl text-sm flex items-center gap-2">
              <Languages className="w-4 h-4" />
              {trLoading ? "Translating..." : `Translate Into ${targetLang} (+3 XP)`}
            </button>
          </form>

          {trError && (
            <div className="rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-400/35 px-4 py-3 text-sm text-rose-700 dark:text-rose-200">
              {trError}
            </div>
          )}

          {trResult && (
            <div className="glass-panel rounded-3xl p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-sky-800 dark:text-sky-300 bg-sky-50 dark:bg-sky-500/15 border border-sky-200 dark:border-sky-400/30 px-2.5 py-0.5 rounded-full">
                    {trResult.detected_source} -&gt; {targetLang} ({trTone})
                  </div>
                  <div className="font-display text-2xl sm:text-3xl font-bold text-zinc-900 dark:text-zinc-50">
                    {trResult.translated_text}
                  </div>
                  <div className="text-sm font-mono text-teal-700 dark:text-teal-300">{trResult.phonetic}</div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => speakForLanguage(trResult.translated_text, targetLang)}
                    className="px-3.5 py-2 rounded-xl bg-[#FAF8F4] dark:bg-[#101621] border border-stone-300 dark:border-slate-700 text-xs text-teal-800 dark:text-teal-200 font-semibold flex items-center gap-1.5 hover:bg-teal-50 dark:hover:bg-teal-500/15"
                  >
                    <Volume2 className="w-4 h-4" /> Speak Accent
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(trResult.translated_text).catch(() => {});
                      setTrCopied(true);
                      window.setTimeout(() => setTrCopied(false), 1800);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-[#FAF8F4] dark:bg-[#101621] border border-stone-300 dark:border-slate-700 text-xs text-zinc-700 dark:text-zinc-200 font-semibold flex items-center gap-1.5 hover:border-teal-500"
                  >
                    {trCopied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                    {trCopied ? "Copied" : "Copy"}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      saveWordToDeck({
                        word: trResult.translated_text,
                        language: targetLang,
                        phonetic: trResult.phonetic,
                        part_of_speech: "phrase",
                        definition: trInput.trim(),
                        examples: [`${trResult.cool_alternative || trResult.translated_text} — ${trResult.when_to_use}`],
                      })
                    }
                    className="btn-primary px-4 py-2 rounded-xl text-xs flex items-center gap-1.5"
                  >
                    <BookmarkPlus className="w-4 h-4" /> Save Card
                  </button>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div className="rounded-2xl bg-[#FAF8F4] dark:bg-[#101621] border border-[#E5E0D5] dark:border-slate-800 p-4 space-y-1.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                    Cool Native Alternative
                  </div>
                  <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{trResult.cool_alternative}</div>
                  {trResult.cool_alternative && (
                    <button
                      type="button"
                      onClick={() => speakForLanguage(trResult.cool_alternative, targetLang)}
                      className="text-xs text-teal-700 dark:text-teal-300 font-semibold inline-flex items-center gap-1 pt-1"
                    >
                      <Volume2 className="w-3.5 h-3.5" /> Listen
                    </button>
                  )}
                </div>
                <div className="rounded-2xl bg-[#FAF8F4] dark:bg-[#101621] border border-[#E5E0D5] dark:border-slate-800 p-4 space-y-1.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                    Literal &amp; Cultural Vibe
                  </div>
                  <div className="text-xs text-zinc-700 dark:text-zinc-300">
                    <span className="font-semibold">Literal:</span> {trResult.literal_meaning}
                  </div>
                  <div className="text-xs text-zinc-600 dark:text-zinc-400">{trResult.when_to_use}</div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB C: SM-2 FLASHCARD DOJO */}
      {subTab === "dojo" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
              <span>
                Showing <span className="text-zinc-900 dark:text-zinc-100 font-semibold">{cards.length}</span> flashcards
              </span>
              {cards.length > 0 && (
                <span className="font-mono font-semibold text-teal-700 dark:text-teal-300">
                  • Card {activeIdx + 1} / {cards.length}
                </span>
              )}
              {isShuffled && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-400/35 text-emerald-700 dark:text-emerald-300 font-semibold">
                  Shuffled
                </span>
              )}
              {combo >= 2 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-400/35 text-amber-700 dark:text-amber-300 font-semibold">
                  {combo}x Recall Combo
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={shuffleDeck}
                disabled={cards.length < 2}
                className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#101621] border border-teal-300 dark:border-teal-500/40 text-xs font-semibold text-teal-800 dark:text-teal-200 hover:bg-teal-50 dark:hover:bg-teal-500/15 flex items-center gap-1.5 disabled:opacity-45"
                title="Randomize flashcard study order"
              >
                <Shuffle className="w-3.5 h-3.5" /> Shuffle Deck
              </button>
              <button
                type="button"
                onClick={() => setReverseCard((r) => !r)}
                className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition ${
                  reverseCard
                    ? "bg-indigo-50 dark:bg-indigo-500/15 border-indigo-400 text-indigo-800 dark:text-indigo-200"
                    : "bg-[#FAF8F4] dark:bg-[#101621] border-stone-300 dark:border-slate-700 text-zinc-700 dark:text-zinc-300"
                }`}
              >
                {reverseCard ? "Front: Meaning" : "Front: Target"}
              </button>
              <button
                type="button"
                onClick={() => setAutoAudio((a) => !a)}
                className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1 transition ${
                  autoAudio
                    ? "bg-teal-50 dark:bg-teal-500/15 border-teal-400 text-teal-800 dark:text-teal-200"
                    : "bg-[#FAF8F4] dark:bg-[#101621] border-stone-300 dark:border-slate-700 text-zinc-700 dark:text-zinc-300"
                }`}
              >
                <Volume2 className="w-3.5 h-3.5" /> Auto-Audio
              </button>
              <select
                value={deckLangFilter}
                onChange={(e) => setDeckLangFilter(e.target.value)}
                aria-label="Filter deck by language"
                className="rounded-xl bg-white dark:bg-[#0D131D] border border-stone-300 dark:border-slate-700 px-3 py-1.5 text-xs text-teal-800 dark:text-teal-300 font-medium focus:outline-none focus:border-teal-600 dark:focus:border-teal-400"
              >
                <option value="all">All Languages</option>
                <option value={targetLang}>Only {targetLang}</option>
                {meta.language_names
                  .filter((l) => l !== targetLang)
                  .map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
              </select>
              <label className="inline-flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300 font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={dueOnly}
                  onChange={(e) => setDueOnly(e.target.checked)}
                  className="accent-teal-700 dark:accent-teal-400"
                />
                Due only
              </label>
            </div>
          </div>

          {dojoError && (
            <div className="rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-400/35 px-4 py-2.5 text-xs text-rose-700 dark:text-rose-200">
              {dojoError}
            </div>
          )}

          {currentCard ? (
            <div className="space-y-4">
              <div onClick={() => setFlipped((f) => !f)} className="perspective-1000 cursor-pointer">
                <div
                  className={`relative min-h-[260px] transition-transform duration-500 transform-style-3d ${
                    flipped ? "rotate-y-180" : ""
                  }`}
                >
                  {/* Front */}
                  <div className="absolute inset-0 backface-hidden glass-panel rounded-3xl p-6 flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase px-2.5 py-1 rounded-full bg-teal-50 dark:bg-teal-500/15 text-teal-800 dark:text-teal-200 border border-teal-200 dark:border-teal-500/30">
                        {currentCard.language} • {currentCard.part_of_speech || "term"}
                      </span>
                      <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => speakForLanguage(currentCard.word, currentCard.language)}
                          className="p-2 rounded-xl bg-[#FAF8F4] dark:bg-[#101621] border border-stone-300 dark:border-slate-700 text-teal-700 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-500/15"
                          title="Hear pronunciation"
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              const delRes = await api.deleteCard(currentCard.id);
                              if (delRes.user) onUserUpdate(delRes.user);
                              await loadDeck(dueOnly, deckLangFilter, true);
                            } catch (err) {
                              setDojoError(err instanceof Error ? err.message : "Could not delete flashcard");
                            }
                          }}
                          className="p-2 rounded-xl bg-[#FAF8F4] dark:bg-[#101621] border border-stone-300 dark:border-slate-700 text-zinc-500 dark:text-zinc-400 hover:text-rose-700 dark:hover:text-rose-300 hover:border-rose-300"
                          title="Delete card"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="text-center space-y-2 my-4">
                      {!reverseCard ? (
                        <>
                          <div className="font-display text-3xl sm:text-4xl font-bold text-zinc-900 dark:text-zinc-50">
                            {currentCard.word}
                          </div>
                          {currentCard.phonetic && (
                            <div className="text-sm font-mono text-teal-700 dark:text-teal-300">{currentCard.phonetic}</div>
                          )}
                        </>
                      ) : (
                        <>
                          <div className="text-xs font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                            Translate to {currentCard.language}
                          </div>
                          <div className="font-display text-2xl sm:text-3xl font-bold text-zinc-900 dark:text-zinc-50">
                            {currentCard.definition}
                          </div>
                        </>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                      <span>Memory Strength: {currentCard.memory_strength}%</span>
                      <span className="inline-flex items-center gap-1 text-teal-700 dark:text-teal-300 font-medium">
                        <RotateCw className="w-3.5 h-3.5" /> Tap card or press Space
                      </span>
                    </div>
                  </div>

                  {/* Back */}
                  <div className="absolute inset-0 backface-hidden rotate-y-180 glass-panel rounded-3xl p-6 flex flex-col justify-between border-emerald-300 dark:border-emerald-400/35">
                    <div className="flex items-center justify-between">
                      <div className="text-xs font-semibold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                        Meaning &amp; Context
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          speakForLanguage(currentCard.word, currentCard.language);
                        }}
                        className="p-2 rounded-xl bg-white dark:bg-[#101621] border border-emerald-300 dark:border-emerald-400/35 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-500/15"
                        title="Hear pronunciation"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="space-y-3 my-3">
                      <div className="text-lg sm:text-xl font-bold text-zinc-900 dark:text-zinc-50">
                        {reverseCard ? (
                          <div>
                            <div>{currentCard.word}</div>
                            {currentCard.phonetic && (
                              <div className="text-sm font-mono text-teal-700 dark:text-teal-300 mt-1">{currentCard.phonetic}</div>
                            )}
                          </div>
                        ) : (
                          currentCard.definition
                        )}
                      </div>
                      {currentCard.examples?.[0] && (
                        <div className="text-xs text-zinc-700 dark:text-zinc-200 bg-[#FAF8F4] dark:bg-[#101621] rounded-xl p-3 border border-[#E5E0D5] dark:border-slate-800">
                          {currentCard.examples[0]}
                        </div>
                      )}
                    </div>
                    <div className="text-xs text-zinc-500 dark:text-zinc-400 text-center">
                      Interval: {currentCard.interval_days}d • Rate your recall below (+10 XP)
                    </div>
                  </div>
                </div>
              </div>

              {cards.length > 1 && (
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => advanceCard(-1)}
                    className="px-4 py-2 rounded-xl bg-white dark:bg-[#101621] border border-stone-300 dark:border-slate-700 hover:border-teal-600 dark:hover:border-teal-400 text-xs font-medium text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5"
                  >
                    <ChevronLeft className="w-4 h-4" /> Prev Card
                  </button>
                  <span className="text-xs font-mono text-zinc-500 dark:text-zinc-400">
                    {activeIdx + 1} / {cards.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => advanceCard(1)}
                    className="px-4 py-2 rounded-xl bg-white dark:bg-[#101621] border border-stone-300 dark:border-slate-700 hover:border-teal-600 dark:hover:border-teal-400 text-xs font-medium text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5"
                  >
                    Next Card <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}

              <div className="grid grid-cols-4 gap-2.5">
                {[
                  {
                    id: "again",
                    label: "Again",
                    sub: "10m",
                    cls: "border-rose-200 dark:border-rose-400/35 text-rose-800 dark:text-rose-200 hover:bg-rose-50 dark:hover:bg-rose-500/20",
                  },
                  {
                    id: "hard",
                    label: "Hard",
                    sub: "Soon",
                    cls: "border-amber-200 dark:border-amber-400/35 text-amber-800 dark:text-amber-200 hover:bg-amber-50 dark:hover:bg-amber-500/20",
                  },
                  {
                    id: "good",
                    label: "Good",
                    sub: "SM-2",
                    cls: "border-teal-200 dark:border-teal-400/35 text-teal-800 dark:text-teal-200 hover:bg-teal-50 dark:hover:bg-teal-500/20",
                  },
                  {
                    id: "easy",
                    label: "Easy",
                    sub: "Boost",
                    cls: "border-emerald-200 dark:border-emerald-400/35 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-50 dark:hover:bg-emerald-500/20",
                  },
                ].map((btn) => (
                  <button
                    key={btn.id}
                    type="button"
                    onClick={() => handleReview(btn.id as "again" | "hard" | "good" | "easy")}
                    className={`rounded-2xl bg-white dark:bg-[#101621] border py-3 px-2 text-center transition shadow-sm ${btn.cls}`}
                  >
                    <div className="text-sm font-bold">{btn.label}</div>
                    <div className="text-[10px] font-mono opacity-75">{btn.sub}</div>
                  </button>
                ))}
              </div>

              {cards.length > 1 && (
                <div className="glass-panel rounded-3xl p-4 space-y-2.5">
                  <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Deck Cards ({cards.length})
                  </div>
                  <div className="grid sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
                    {cards.map((c, idx) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setFlipped(false);
                          setActiveIdx(idx);
                        }}
                        className={`rounded-xl px-3 py-2.5 border text-left transition flex items-center justify-between gap-2 ${
                          idx === activeIdx
                            ? "bg-teal-50 dark:bg-teal-500/15 border-teal-500 text-zinc-900 dark:text-zinc-50"
                            : "bg-[#FAF8F4] dark:bg-[#101621] border-[#E5E0D5] dark:border-slate-800 text-zinc-700 dark:text-zinc-300 hover:border-stone-400 dark:hover:border-slate-600"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold truncate">{c.word}</div>
                          <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">{c.definition}</div>
                        </div>
                        <span
                          className={`text-[10px] font-mono px-2 py-0.5 rounded-full shrink-0 font-semibold ${
                            c.mastered
                              ? "bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-200"
                              : c.is_due
                                ? "bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-200"
                                : "bg-stone-200 dark:bg-slate-800 text-zinc-700 dark:text-zinc-300"
                          }`}
                        >
                          {c.mastered ? "Mastered" : c.is_due ? "Due" : `${c.memory_strength}%`}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="glass-panel rounded-3xl p-10 text-center space-y-3">
              <Sparkles className="w-8 h-8 text-emerald-600 dark:text-emerald-400 mx-auto" />
              <div className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50">All Caught Up!</div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-md mx-auto">
                No flashcards match your filter right now. Look up new words in Smart Dictionary or scan real-world signs in Snap &amp; Learn!
              </p>
            </div>
          )}
        </div>
      )}

      {/* TAB C: SNAP & LEARN CAMERA TRANSLATOR */}
      {subTab === "snap" && (
        <div className="space-y-5">
          <div className="glass-panel rounded-3xl p-6 text-center space-y-4">
            <div className="flex justify-center">
              <Studio3DIcon name="camera" size={56} />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-zinc-900 dark:text-zinc-50">
                Snap &amp; Learn Visual Translator
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-md mx-auto mt-1">
                Snap or upload a photo of a menu, street sign, book page, or product label to translate and turn phrases into flashcards.
              </p>
            </div>

            <label className="inline-flex btn-primary px-6 py-3 rounded-xl text-sm cursor-pointer">
              {visionLoading ? "Analyzing Image..." : "Snap or Choose Photo (+20 XP)"}
              <input
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => handleSnapUpload(e.target.files?.[0])}
              />
            </label>

            {previewUrl && (
              <img
                src={previewUrl}
                alt="Uploaded scene"
                className="max-h-56 mx-auto rounded-2xl border border-[#E5E0D5] dark:border-slate-700 object-contain"
              />
            )}
          </div>

          {visionError && (
            <div className="rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-400/35 px-4 py-3 text-sm text-rose-700 dark:text-rose-200">
              {visionError}
            </div>
          )}

          {scene && (
            <div className="glass-panel rounded-3xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="text-xs font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                  Detected: {scene.detected_language}
                </div>
              </div>
              <div className="text-sm text-zinc-800 dark:text-zinc-200">{scene.scene_summary}</div>
              <div className="grid sm:grid-cols-2 gap-3">
                {scene.items.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl bg-[#FAF8F4] dark:bg-[#101621] border border-[#E5E0D5] dark:border-slate-800 p-4 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-semibold text-zinc-900 dark:text-zinc-100 text-sm">{item.original}</div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => speakForLanguage(item.original, scene.detected_language || targetLang)}
                          className="text-teal-700 dark:text-teal-300 hover:text-teal-900 dark:hover:text-teal-100 p-1 rounded-lg bg-teal-50 dark:bg-teal-500/15"
                          title="Hear pronunciation"
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            saveWordToDeck({
                              word: item.original,
                              language: targetLang,
                              phonetic: item.phonetic,
                              part_of_speech: "visual-phrase",
                              definition: item.translation,
                              examples: [item.usage_tip],
                            })
                          }
                          className="text-emerald-700 dark:text-emerald-300 hover:text-emerald-900 dark:hover:text-emerald-100 p-1 rounded-lg bg-emerald-50 dark:bg-emerald-500/15"
                          title="Save to Deck"
                        >
                          {savedWords[item.original] ? <Check className="w-4 h-4" /> : <BookmarkPlus className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                    <div className="text-xs font-mono text-teal-700 dark:text-teal-300">{item.phonetic}</div>
                    <div className="text-xs text-zinc-700 dark:text-zinc-300 font-medium">{item.translation}</div>
                    <div className="text-[11px] text-zinc-500 dark:text-zinc-400">{item.usage_tip}</div>
                  </div>
                ))}
              </div>
              {scene.cultural_note && (
                <div className="text-xs text-indigo-900 dark:text-indigo-200 bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200 dark:border-indigo-400/30 rounded-xl p-3">
                  <span className="font-semibold">Cultural Context:</span> {scene.cultural_note}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
