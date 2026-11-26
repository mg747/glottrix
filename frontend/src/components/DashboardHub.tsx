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
    const cacheKey = `glx_pb_${user.target_lang}`;
    if (!refresh) {
      const cached = localStorage.getItem(cacheKey);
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
      {/* Hero Telemetry Banner */}
      <div className="glass-panel rounded-3xl p-6 sm:p-7 relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-cyan-300">
              <Sparkles className="w-3.5 h-3.5" />
              Active Track: {user.target_lang} • Level {user.cefr_level}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
              Welcome back, <span className="gradient-text">{user.username}</span>
            </h1>
            <p className="text-sm text-slate-300 max-w-xl">
              You have <span className="text-cyan-300 font-semibold">{user.stats.deck_due} flashcards</span> ready for
              review and live AI voice roleplay unlocked for {user.target_lang}.
            </p>
          </div>

          {/* Daily Goal + Streak Pills */}
          <div className="grid grid-cols-3 gap-3 shrink-0">
            <div className="rounded-2xl bg-slate-950/75 border border-cyan-400/20 px-4 py-3 text-center">
              <div className="flex items-center justify-center gap-1 text-amber-400 font-display font-bold text-xl">
                <Flame className="w-5 h-5" />
                {user.streak_days}
              </div>
              <div className="text-[11px] uppercase tracking-wider text-slate-400 mt-0.5">Day Streak</div>
            </div>
            <div className="rounded-2xl bg-slate-950/75 border border-cyan-400/20 px-4 py-3 text-center">
              <div className="flex items-center justify-center gap-1 text-cyan-300 font-display font-bold text-xl">
                <Zap className="w-5 h-5" />
                {user.xp}
              </div>
              <div className="text-[11px] uppercase tracking-wider text-slate-400 mt-0.5">Total XP</div>
            </div>
            <div className="rounded-2xl bg-slate-950/75 border border-cyan-400/20 px-4 py-3 text-center">
              <div className="text-emerald-300 font-display font-bold text-xl">{user.stats.deck_mastered}</div>
              <div className="text-[11px] uppercase tracking-wider text-slate-400 mt-0.5">Mastered</div>
            </div>
          </div>
        </div>

        {/* Daily Goal Bar */}
        <div className="mt-6 pt-5 border-t border-slate-800/80">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="text-slate-300 font-medium">
              Daily Goal Progress ({user.daily_xp} / {user.daily_goal_xp} XP)
            </span>
            <span className="font-mono text-cyan-300">{goalPct}%</span>
          </div>
          <div className="h-2.5 rounded-full bg-slate-900 overflow-hidden border border-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-blue-500 via-cyan-400 to-emerald-400 transition-all duration-500"
              style={{ width: `${goalPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Onboarding / CEFR Quick Calibration (shown until calibrated or toggleable) */}
      {!user.onboarding_completed && (
        <div className="glass-panel rounded-3xl p-5 border-violet-400/35">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-mono uppercase tracking-wider text-violet-300">Quick Calibration</div>
              <h2 className="font-display text-lg font-bold text-white mt-0.5">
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
                      ? "bg-cyan-500/20 border-cyan-400 text-cyan-200"
                      : "bg-slate-950/70 border-slate-800 text-slate-300 hover:border-cyan-400/40"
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
          <div className="w-11 h-11 rounded-2xl bg-cyan-500/15 border border-cyan-400/30 flex items-center justify-center text-cyan-300 mb-4">
            <Mic className="w-5 h-5" />
          </div>
          <div className="font-display font-bold text-white group-hover:text-cyan-300 transition">AI Voice Coach</div>
          <p className="text-xs text-slate-400 mt-1">Speak aloud for instant clarity scores & realistic roleplay.</p>
          <div className="text-[11px] font-mono text-cyan-400 mt-3">+25 XP / Voice Turn →</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("arena")}
          className="glass-panel glass-panel-hover rounded-3xl p-5 text-left group"
        >
          <div className="w-11 h-11 rounded-2xl bg-violet-500/15 border border-violet-400/30 flex items-center justify-center text-violet-300 mb-4">
            <Globe2 className="w-5 h-5" />
          </div>
          <div className="font-display font-bold text-white group-hover:text-violet-300 transition">Cultural Arena</div>
          <p className="text-xs text-slate-400 mt-1">Chat with regional AI partners with inline Neural Moderator tips.</p>
          <div className="text-[11px] font-mono text-violet-300 mt-3">+15 XP / Exchange →</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("lexicon")}
          className="glass-panel glass-panel-hover rounded-3xl p-5 text-left group"
        >
          <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-300 mb-4">
            <Layers className="w-5 h-5" />
          </div>
          <div className="font-display font-bold text-white group-hover:text-emerald-300 transition">
            Flashcard Dojo ({user.stats.deck_due} due)
          </div>
          <p className="text-xs text-slate-400 mt-1">Smart Dictionary, SM-2 spaced repetition & Snap & Learn camera.</p>
          <div className="text-[11px] font-mono text-emerald-300 mt-3">Open Dojo →</div>
        </button>

        <button
          type="button"
          onClick={startQuiz}
          className="glass-panel glass-panel-hover rounded-3xl p-5 text-left group border-amber-400/25"
        >
          <div className="w-11 h-11 rounded-2xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-300 mb-4">
            <Trophy className="w-5 h-5" />
          </div>
          <div className="font-display font-bold text-white group-hover:text-amber-300 transition">5-Question Blitz Quiz</div>
          <p className="text-xs text-slate-400 mt-1">AI-crafted micro-challenge tuned to your level & deck.</p>
          <div className="text-[11px] font-mono text-amber-300 mt-3">Start Challenge →</div>
        </button>
      </div>

      {/* Survival Phrasebook (Cached Offline for Travelers) */}
      <div className="glass-panel rounded-3xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-cyan-300" />
              <h2 className="font-display font-bold text-lg text-white">
                {user.target_lang} Survival Phrasebook
              </h2>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Tap any card to hear native audio. Saved locally for flights & offline travel.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={voiceKey}
              onChange={(e) => setVoiceKey(e.target.value)}
              aria-label="Phrasebook voice and dialect"
              className="rounded-xl bg-slate-950/90 border border-slate-700 px-3 py-1.5 text-xs text-violet-200 focus:outline-none focus:border-violet-400"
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
              className="px-2.5 py-1 rounded-full bg-slate-900 border border-slate-700 text-[11px] font-mono text-cyan-200 hover:border-cyan-400/50 flex items-center gap-1 disabled:opacity-50"
              title="Generate a fresh set of survival phrases with AI"
            >
              <RefreshCw className={`w-3 h-3 ${phraseRefreshing ? "animate-spin" : ""}`} />
              {phraseRefreshing ? "Generating..." : "New AI Phrases"}
            </button>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-emerald-300 bg-emerald-500/10 border border-emerald-400/25 px-3 py-1 rounded-full w-fit">
              <WifiOff className="w-3 h-3" /> {phraseSource === "offline-curated" ? "CURATED OFFLINE" : "OFFLINE CACHED"}
            </span>
          </div>
        </div>

        {hubNotice && (
          <div className="rounded-xl bg-cyan-500/15 border border-cyan-400/35 px-4 py-2 text-xs text-cyan-200">
            {hubNotice}
          </div>
        )}

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {phrases.map((p, idx) => (
            <div
              key={idx}
              className="rounded-2xl bg-slate-950/75 hover:bg-slate-900 border border-slate-800 hover:border-cyan-400/40 p-4 text-left transition flex flex-col justify-between gap-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300">
                  {p.category}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handlePlayPhrase(p.phrase)}
                    className="p-1.5 rounded-lg hover:bg-cyan-500/15 text-slate-300 hover:text-cyan-200"
                    title="Hear pronunciation"
                    aria-label={`Play ${p.phrase}`}
                  >
                    <Volume2 className={`w-4 h-4 ${speakingText === p.phrase ? "text-emerald-400 animate-pulse" : ""}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSavePhraseToDeck(p)}
                    className="p-1.5 rounded-lg hover:bg-emerald-500/15 text-emerald-300 hover:text-emerald-200"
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
                <div className="font-semibold text-white text-sm">{p.phrase}</div>
                <div className="text-xs font-mono text-cyan-300/80">{p.phonetic}</div>
                <div className="text-xs text-slate-400">{p.meaning}</div>
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Blitz Quiz Modal */}
      {quizOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className="glass-panel rounded-3xl max-w-lg w-full p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div className="font-display font-bold text-lg text-white flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-400" />
                {user.target_lang} Blitz Quiz
              </div>
              <button
                type="button"
                onClick={closeQuiz}
                className="text-xs text-slate-400 hover:text-white px-2 py-1 rounded-lg bg-slate-900"
              >
                Close
              </button>
            </div>

            {quizLoading && (
              <div className="py-12 text-center space-y-3">
                <div className="w-10 h-10 rounded-full border-2 border-cyan-400 border-t-transparent animate-spin mx-auto" />
                <div className="text-sm text-slate-300">Crafting {user.cefr_level} challenge with Gemini AI...</div>
              </div>
            )}

            {quizError && <div className="text-sm text-rose-300 bg-rose-500/10 p-4 rounded-2xl">{quizError}</div>}

            {!quizLoading && !quizError && !quizDone && questions[qIndex] && (
              <div className="space-y-4">
                <div className="flex justify-between text-xs font-mono text-slate-400">
                  <span>
                    Question {qIndex + 1} / {questions.length}
                  </span>
                  <span>Score: {score}</span>
                </div>
                <div className="text-base font-semibold text-white">{questions[qIndex].prompt}</div>
                <div className="space-y-2.5">
                  {questions[qIndex].options.map((opt, idx) => {
                    const isPicked = selectedOpt === idx;
                    const isRight = idx === questions[qIndex].correct_index;
                    let cls = "bg-slate-950/80 border-slate-800 text-slate-200 hover:border-cyan-400/50";
                    if (selectedOpt !== null) {
                      if (isRight) cls = "bg-emerald-500/20 border-emerald-400 text-emerald-200";
                      else if (isPicked) cls = "bg-rose-500/20 border-rose-400 text-rose-200";
                    }
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSelectOption(idx)}
                        className={`w-full text-left px-4 py-3 rounded-xl border text-sm transition flex items-center justify-between ${cls}`}
                      >
                        <span>{opt}</span>
                        {selectedOpt !== null && isRight && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                        {selectedOpt !== null && isPicked && !isRight && <XCircle className="w-4 h-4 text-rose-400" />}
                      </button>
                    );
                  })}
                </div>
                {selectedOpt !== null && (
                  <div className="text-xs text-cyan-200 bg-cyan-500/10 border border-cyan-400/20 rounded-xl p-3">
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
                <div className="text-sm text-slate-300">
                  Awesome run! You earned <span className="text-cyan-300 font-bold">+{score * 10 + 15} XP</span>.
                </div>
                <button type="button" onClick={closeQuiz} className="btn-primary px-6 py-2.5 rounded-xl text-sm">
                  Back to Hub
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
