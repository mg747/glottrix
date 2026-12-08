import React, { useEffect, useRef, useState } from "react";
import {
  Flame,
  Zap,
  Volume2,
  Mic,
  Globe2,
  BookOpen,
  Layers,
  Trophy,
  CheckCircle2,
  XCircle,
  Sparkles,
  WifiOff,
  BookmarkPlus,
  Check,
  RefreshCw,
} from "lucide-react";
import { api } from "../api";
import type { AppMeta, PhraseItem, QuizQuestion, UserProfile } from "../types";
import { resolveSpeakTarget, useLanguageVoicePreset } from "../utils/voiceSelection";

interface Props {
  user: UserProfile;
  meta: AppMeta;
  onUserUpdate: (u: UserProfile) => void;
  onNavigate: (tab: "home" | "coach" | "arena" | "lexicon" | "profile") => void;
}

export const DashboardHub: React.FC<Props> = ({ user, meta, onUserUpdate, onNavigate }) => {
  const [phrases, setPhrases] = useState<PhraseItem[]>([]);
  const [phraseSource, setPhraseSource] = useState("offline-curated");
  const [phraseRefreshing, setPhraseRefreshing] = useState(false);
  const [savedPhrase, setSavedPhrase] = useState<string | null>(null);
  const [hubNotice, setHubNotice] = useState("");
  const [quizOpen, setQuizOpen] = useState(false);
  const [quizLoading, setQuizLoading] = useState(false);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [quizDone, setQuizDone] = useState(false);
  const [quizError, setQuizError] = useState("");
  const [speakingText, setSpeakingText] = useState<string | null>(null);
  const quizTimerRef = useRef<number | null>(null);
  const {
    presets: voicePresets,
    selectedKey: voiceKey,
    setSelectedKey: setVoiceKey,
    activePreset: activeVoicePreset,
  } = useLanguageVoicePreset(meta.partners, user.target_lang);

  useEffect(() => {
    return () => {
      if (quizTimerRef.current !== null) window.clearTimeout(quizTimerRef.current);
      api.stopSpeaking();
    };
  }, []);

  const loadPhrasebook = (refresh = false) => {
    const cacheKey = `nc_pb_${user.target_lang}`;
    if (!refresh) {
      const cached = localStorage.getItem(cacheKey) || localStorage.getItem(`glx_pb_${user.target_lang}`);
      if (cached) {
        try {
          setPhrases(JSON.parse(cached));
        } catch {
          // ignore
        }
      }
    } else {
      setPhraseRefreshing(true);
    }
    api
      .getPhrasebook(user.target_lang, refresh)
      .then((res) => {
        setPhrases(res.phrases);
        setPhraseSource(res.source);
        localStorage.setItem(cacheKey, JSON.stringify(res.phrases));
        if (refresh) {
          setHubNotice(`Loaded fresh ${user.target_lang} phrases`);
          window.setTimeout(() => setHubNotice(""), 2400);
        }
      })
      .catch((err) => {
        if (refresh) {
          setHubNotice(err instanceof Error ? err.message : "Could not load fresh phrases right now");
        }
      })
      .finally(() => setPhraseRefreshing(false));
  };

  useEffect(() => {
    loadPhrasebook(false);
  }, [user.target_lang]);

  const goalPct = Math.min(100, Math.round((user.daily_xp / Math.max(1, user.daily_goal_xp)) * 100));

  const closeQuiz = () => {
    if (quizTimerRef.current !== null) {
      window.clearTimeout(quizTimerRef.current);
      quizTimerRef.current = null;
    }
    setQuizOpen(false);
  };

  const startQuiz = async () => {
    if (quizTimerRef.current !== null) {
      window.clearTimeout(quizTimerRef.current);
      quizTimerRef.current = null;
    }
    setQuizOpen(true);
    setQuizLoading(true);
    setQuizDone(false);
    setQuizError("");
    setQuestions([]);
    setQIndex(0);
    setSelectedOpt(null);
    setScore(0);
    try {
      const res = await api.generateQuiz({ target_lang: user.target_lang, cefr_level: user.cefr_level });
      setQuestions(res.quiz.questions || []);
    } catch (err) {
      setQuizError(err instanceof Error ? err.message : "Could not generate quiz");
    } finally {
      setQuizLoading(false);
    }
  };

  const handleSelectOption = async (idx: number) => {
    if (selectedOpt !== null) return;
    setSelectedOpt(idx);
    const isCorrect = idx === questions[qIndex].correct_index;
    const nextScore = isCorrect ? score + 1 : score;
    if (isCorrect) setScore(nextScore);

    quizTimerRef.current = window.setTimeout(async () => {
      quizTimerRef.current = null;
      if (qIndex + 1 < questions.length) {
        setQIndex(qIndex + 1);
        setSelectedOpt(null);
      } else {
        setQuizDone(true);
        try {
          const doneRes = await api.completeQuiz({
            target_lang: user.target_lang,
            score: nextScore,
            total: questions.length,
          });
          onUserUpdate(doneRes.user);
        } catch (err) {
          setQuizError(err instanceof Error ? err.message : "Could not record quiz XP");
        }
      }
    }, 1100);
  };

  const handlePlayPhrase = async (text: string) => {
    setSpeakingText(text);
    const target = resolveSpeakTarget(activeVoicePreset);
    await api.speak(text, user.target_lang, target.voice, 1.0, target.options);
    setSpeakingText(null);
  };

  const handleSavePhraseToDeck = async (p: PhraseItem) => {
    try {
      const res = await api.addCard({
        word: p.phrase,
        language: user.target_lang,
        phonetic: p.phonetic,
        part_of_speech: p.category.toLowerCase(),
        definition: p.meaning,
        examples: [`${p.phrase} — ${p.meaning}`],
      });
      onUserUpdate(res.user);
      setSavedPhrase(p.phrase);
      setHubNotice(`Saved "${p.phrase}" to Flashcard Dojo (+10 XP)`);
      window.setTimeout(() => setHubNotice(""), 2600);
    } catch (err) {
      setHubNotice(err instanceof Error ? err.message : "Could not save phrase while offline");
    }
  };

  const handleQuickCefr = async (cefr: string) => {
    try {
      const res = await api.updateProfile({ cefr_level: cefr, onboarding_completed: 1 });
      onUserUpdate(res.user);
    } catch (err) {
      setHubNotice(err instanceof Error ? err.message : "Could not update CEFR level");
    }
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Hero Summary Card */}
      <div className="glass-panel rounded-3xl p-6 sm:p-7 relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-800 dark:text-teal-200 bg-teal-50 dark:bg-teal-500/15 border border-teal-200 dark:border-teal-500/35 px-3 py-1 rounded-full">
              <Sparkles className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
              Active Track: {user.target_lang} • Level {user.cefr_level}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-zinc-900 dark:text-zinc-50">
              Welcome back, <span className="gradient-text">{user.username}</span>
            </h1>
            <p className="text-sm text-zinc-600 dark:text-zinc-300 max-w-xl">
              You have <span className="text-teal-700 dark:text-teal-400 font-semibold">{user.stats.deck_due} flashcards</span> ready for
              review and spoken roleplay ready in {user.target_lang}.
            </p>
          </div>

          {/* Daily Goal + Streak Tiles */}
          <div className="grid grid-cols-3 gap-3 shrink-0">
            <div className="rounded-2xl bg-[#FAF8F4] dark:bg-[#101621] border border-[#E5E0D5] dark:border-slate-800 px-4 py-3 text-center">
              <div className="flex items-center justify-center gap-1 text-amber-600 dark:text-amber-400 font-display font-bold text-xl">
                <Flame className="w-5 h-5" />
                {user.streak_days}
              </div>
              <div className="text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mt-0.5 font-medium">Day Streak</div>
            </div>
            <div className="rounded-2xl bg-[#FAF8F4] dark:bg-[#101621] border border-[#E5E0D5] dark:border-slate-800 px-4 py-3 text-center">
              <div className="flex items-center justify-center gap-1 text-teal-700 dark:text-teal-400 font-display font-bold text-xl">
                <Zap className="w-5 h-5" />
                {user.xp}
              </div>
              <div className="text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mt-0.5 font-medium">Total XP</div>
            </div>
            <div className="rounded-2xl bg-[#FAF8F4] dark:bg-[#101621] border border-[#E5E0D5] dark:border-slate-800 px-4 py-3 text-center">
              <div className="text-emerald-700 dark:text-emerald-400 font-display font-bold text-xl">{user.stats.deck_mastered}</div>
              <div className="text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mt-0.5 font-medium">Mastered</div>
            </div>
          </div>
        </div>

        {/* Daily Goal Bar */}
        <div className="mt-6 pt-5 border-t border-[#E5E0D5] dark:border-slate-800">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="text-zinc-700 dark:text-zinc-300 font-medium">
              Daily Goal Progress ({user.daily_xp} / {user.daily_goal_xp} XP)
            </span>
            <span className="font-mono font-semibold text-teal-700 dark:text-teal-400">{goalPct}%</span>
          </div>
          <div className="h-2.5 rounded-full bg-stone-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-teal-600 via-teal-500 to-emerald-500 transition-all duration-500"
              style={{ width: `${goalPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Onboarding / CEFR Quick Calibration */}
      {!user.onboarding_completed && (
        <div className="glass-panel rounded-3xl p-5 border-teal-200 dark:border-teal-500/35 bg-teal-50/40 dark:bg-teal-950/20">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400">Quick Calibration</div>
              <h2 className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50 mt-0.5">
                Pick your current {user.target_lang} comfort level
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {meta.cefr_levels.map((lvl) => (
                <button
                  key={lvl.code}
                  type="button"
                  onClick={() => handleQuickCefr(lvl.code)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                    user.cefr_level === lvl.code
                      ? "bg-teal-700 border-teal-700 text-white"
                      : "bg-white dark:bg-[#101621] border-stone-300 dark:border-slate-700 text-zinc-700 dark:text-zinc-200 hover:border-teal-600 dark:hover:border-teal-400"
                  }`}
                >
                  {lvl.code}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Action Launchpad Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate("coach")}
          className="glass-panel glass-panel-hover rounded-3xl p-5 text-left group"
        >
          <div className="w-11 h-11 rounded-2xl bg-teal-50 dark:bg-teal-500/15 border border-teal-200 dark:border-teal-500/35 flex items-center justify-center text-teal-700 dark:text-teal-300 mb-4">
            <Mic className="w-5 h-5" />
          </div>
          <div className="font-display font-bold text-zinc-900 dark:text-zinc-50 group-hover:text-teal-700 dark:group-hover:text-teal-300 transition">Voice Coach</div>
          <p className="text-xs text-zinc-600 dark:text-zinc-300 mt-1">Speak aloud for instant clarity scores &amp; realistic roleplay.</p>
          <div className="text-[11px] font-semibold text-teal-700 dark:text-teal-400 mt-3">+25 XP / Voice Turn →</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("arena")}
          className="glass-panel glass-panel-hover rounded-3xl p-5 text-left group"
        >
          <div className="w-11 h-11 rounded-2xl bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200 dark:border-indigo-500/35 flex items-center justify-center text-indigo-700 dark:text-indigo-300 mb-4">
            <Globe2 className="w-5 h-5" />
          </div>
          <div className="font-display font-bold text-zinc-900 dark:text-zinc-50 group-hover:text-indigo-700 dark:group-hover:text-indigo-300 transition">Cultural Partners</div>
          <p className="text-xs text-zinc-600 dark:text-zinc-300 mt-1">Chat with regional city partners with inline language tips.</p>
          <div className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-400 mt-3">+15 XP / Exchange →</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("lexicon")}
          className="glass-panel glass-panel-hover rounded-3xl p-5 text-left group"
        >
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/35 flex items-center justify-center text-emerald-700 dark:text-emerald-300 mb-4">
            <Layers className="w-5 h-5" />
          </div>
          <div className="font-display font-bold text-zinc-900 dark:text-zinc-50 group-hover:text-emerald-700 dark:group-hover:text-emerald-300 transition">
            Flashcard Dojo ({user.stats.deck_due} due)
          </div>
          <p className="text-xs text-zinc-600 dark:text-zinc-300 mt-1">Smart Dictionary, SM-2 spaced repetition &amp; Snap &amp; Learn camera.</p>
          <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 mt-3">Open Dojo →</div>
        </button>

        <button
          type="button"
          onClick={startQuiz}
          className="glass-panel glass-panel-hover rounded-3xl p-5 text-left group"
        >
          <div className="w-11 h-11 rounded-2xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/35 flex items-center justify-center text-amber-700 dark:text-amber-300 mb-4">
            <Trophy className="w-5 h-5" />
          </div>
          <div className="font-display font-bold text-zinc-900 dark:text-zinc-50 group-hover:text-amber-700 dark:group-hover:text-amber-300 transition">5-Question Blitz Quiz</div>
          <p className="text-xs text-zinc-600 dark:text-zinc-300 mt-1">Quick micro-challenge tuned to your level &amp; vocabulary deck.</p>
          <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 mt-3">Start Challenge →</div>
        </button>
      </div>

      {/* Survival Phrasebook (Cached Offline for Travelers) */}
      <div className="glass-panel rounded-3xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-teal-700 dark:text-teal-400" />
              <h2 className="font-display font-bold text-lg text-zinc-900 dark:text-zinc-50">
                {user.target_lang} Survival Phrasebook
              </h2>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Tap any card to hear native pronunciation. Saved locally for flights &amp; offline travel.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={voiceKey}
              onChange={(e) => setVoiceKey(e.target.value)}
              aria-label="Phrasebook voice and dialect"
              className="rounded-xl bg-white dark:bg-[#0D131D] border border-stone-300 dark:border-slate-700 px-3 py-1.5 text-xs text-zinc-800 dark:text-zinc-100 focus:outline-none focus:border-teal-600 dark:focus:border-teal-400"
            >
              {voicePresets.map((vp) => (
                <option key={vp.key} value={vp.key}>
                  {vp.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => loadPhrasebook(true)}
              disabled={phraseRefreshing}
              className="px-3 py-1.5 rounded-full bg-white dark:bg-[#101621] border border-stone-300 dark:border-slate-700 text-[11px] font-semibold text-teal-800 dark:text-teal-200 hover:border-teal-600 dark:hover:border-teal-400 flex items-center gap-1.5 disabled:opacity-50"
              title="Generate a fresh set of survival phrases"
            >
              <RefreshCw className={`w-3 h-3 ${phraseRefreshing ? "animate-spin" : ""}`} />
              {phraseRefreshing ? "Generating..." : "New Phrases"}
            </button>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-800 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/35 px-3 py-1 rounded-full w-fit">
              <WifiOff className="w-3 h-3" /> {phraseSource === "offline-curated" ? "CURATED OFFLINE" : "OFFLINE CACHED"}
            </span>
          </div>
        </div>

        {hubNotice && (
          <div className="rounded-xl bg-teal-50 dark:bg-teal-500/15 border border-teal-200 dark:border-teal-500/35 px-4 py-2 text-xs text-teal-900 dark:text-teal-200">
            {hubNotice}
          </div>
        )}

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {phrases.map((p, idx) => (
            <div
              key={idx}
              className="rounded-2xl bg-[#FAF8F4] dark:bg-[#101621] hover:bg-white dark:hover:bg-[#151D2B] border border-[#E5E0D5] dark:border-slate-800 hover:border-teal-300 dark:hover:border-teal-500/50 p-4 text-left transition flex flex-col justify-between gap-2 shadow-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-teal-50 dark:bg-teal-500/15 text-teal-800 dark:text-teal-200 border border-teal-200/70 dark:border-teal-500/30">
                  {p.category}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handlePlayPhrase(p.phrase)}
                    className="p-1.5 rounded-lg hover:bg-teal-50 dark:hover:bg-teal-500/15 text-zinc-600 dark:text-zinc-300 hover:text-teal-700 dark:hover:text-teal-300"
                    title="Hear pronunciation"
                    aria-label={`Play ${p.phrase}`}
                  >
                    <Volume2 className={`w-4 h-4 ${speakingText === p.phrase ? "text-teal-700 dark:text-teal-300 animate-pulse" : ""}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSavePhraseToDeck(p)}
                    className="p-1.5 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300"
                    title="Save to Flashcard Dojo"
                    aria-label={`Save ${p.phrase} to Flashcard Dojo`}
                  >
                    {savedPhrase === p.phrase ? <Check className="w-4 h-4" /> : <BookmarkPlus className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handlePlayPhrase(p.phrase)}
                className="text-left space-y-1.5"
              >
                <div className="font-semibold text-zinc-900 dark:text-zinc-100 text-sm">{p.phrase}</div>
                <div className="text-xs font-mono text-teal-700 dark:text-teal-400">{p.phonetic}</div>
                <div className="text-xs text-zinc-600 dark:text-zinc-300">{p.meaning}</div>
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Blitz Quiz Modal */}
      {quizOpen && (
        <div className="fixed inset-0 z-50 bg-zinc-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-panel rounded-3xl max-w-lg w-full p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div className="font-display font-bold text-lg text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                {user.target_lang} Blitz Quiz
              </div>
              <button
                type="button"
                onClick={closeQuiz}
                className="text-xs text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white px-3 py-1.5 rounded-lg bg-stone-100 dark:bg-slate-800 hover:bg-stone-200 dark:hover:bg-slate-700 font-medium"
              >
                Close
              </button>
            </div>

            {quizLoading && (
              <div className="py-12 text-center space-y-3">
                <div className="w-10 h-10 rounded-full border-2 border-teal-700 dark:border-teal-400 border-t-transparent animate-spin mx-auto" />
                <div className="text-sm text-zinc-600 dark:text-zinc-300">Preparing {user.cefr_level} challenge...</div>
              </div>
            )}

            {quizError && <div className="text-sm text-rose-700 dark:text-rose-200 bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/35 p-4 rounded-2xl">{quizError}</div>}

            {!quizLoading && !quizError && !quizDone && questions[qIndex] && (
              <div className="space-y-4">
                <div className="flex justify-between text-xs font-mono text-zinc-500 dark:text-zinc-400">
                  <span>
                    Question {qIndex + 1} / {questions.length}
                  </span>
                  <span>Score: {score}</span>
                </div>
                <div className="text-base font-semibold text-zinc-900 dark:text-zinc-100">{questions[qIndex].prompt}</div>
                <div className="space-y-2.5">
                  {questions[qIndex].options.map((opt, idx) => {
                    const isPicked = selectedOpt === idx;
                    const isRight = idx === questions[qIndex].correct_index;
                    let cls = "bg-[#FAF8F4] dark:bg-[#101621] border-[#E5E0D5] dark:border-slate-800 text-zinc-800 dark:text-zinc-100 hover:border-teal-500 dark:hover:border-teal-400";
                    if (selectedOpt !== null) {
                      if (isRight) cls = "bg-emerald-50 dark:bg-emerald-500/15 border-emerald-500 dark:border-emerald-400 text-emerald-900 dark:text-emerald-100";
                      else if (isPicked) cls = "bg-rose-50 dark:bg-rose-500/15 border-rose-400 dark:border-rose-400 text-rose-900 dark:text-rose-100";
                    }
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSelectOption(idx)}
                        className={`w-full text-left px-4 py-3 rounded-xl border text-sm transition flex items-center justify-between ${cls}`}
                      >
                        <span>{opt}</span>
                        {selectedOpt !== null && isRight && <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />}
                        {selectedOpt !== null && isPicked && !isRight && <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />}
                      </button>
                    );
                  })}
                </div>
                {selectedOpt !== null && (
                  <div className="text-xs text-teal-900 dark:text-teal-100 bg-teal-50 dark:bg-teal-500/15 border border-teal-200 dark:border-teal-500/35 rounded-xl p-3">
                    {questions[qIndex].explanation}
                  </div>
                )}
              </div>
            )}

            {quizDone && (
              <div className="py-6 text-center space-y-4">
                <div className="text-4xl font-display font-bold gradient-text">
                  {score} / {questions.length}
                </div>
                <div className="text-sm text-zinc-600 dark:text-zinc-300">
                  Well done! You earned <span className="text-teal-700 dark:text-teal-400 font-bold">+{score * 10 + 15} XP</span>.
                </div>
                <button type="button" onClick={closeQuiz} className="btn-primary px-6 py-2.5 rounded-xl text-sm">
                  Back to Home
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
