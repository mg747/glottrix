import React, { useEffect, useRef, useState } from "react";
import {
  Volume2,
  CheckCircle2,
  XCircle,
  Sparkles,
  WifiOff,
  BookmarkPlus,
  Check,
  RefreshCw,
  Share2,
  Languages,
} from "lucide-react";
import { api } from "../api";
import type { AppMeta, PhraseItem, QuizQuestion, SharedQuizData, UserProfile } from "../types";
import { resolveSpeakTarget, useLanguageVoicePreset } from "../utils/voiceSelection";
import { Avatar } from "./Avatar";
import { Studio3DIcon } from "./Studio3DIcon";

interface Props {
  user: UserProfile;
  meta: AppMeta;
  onUserUpdate: (u: UserProfile) => void;
  onNavigate: (tab: "home" | "coach" | "arena" | "lexicon" | "profile") => void;
  onOpenLexicon?: (subTab: "dictionary" | "translator" | "dojo" | "snap") => void;
  pendingQuizCode?: string | null;
  onClearPendingQuiz?: () => void;
}

const QUIZ_TOPICS = [
  "Daily Mix & Idioms",
  "Travel & Street Food",
  "Cool Slang & Real Talk",
  "Work & Career Fluency",
  "Culture & Etiquette",
  "Saved Flashcard Deck",
];

export const DashboardHub: React.FC<Props> = ({
  user,
  meta,
  onUserUpdate,
  onNavigate,
  onOpenLexicon,
  pendingQuizCode,
  onClearPendingQuiz,
}) => {
  const [phrases, setPhrases] = useState<PhraseItem[]>([]);
  const [phraseSource, setPhraseSource] = useState("offline-curated");
  const [phraseRefreshing, setPhraseRefreshing] = useState(false);
  const [savedPhrase, setSavedPhrase] = useState<string | null>(null);
  const [hubNotice, setHubNotice] = useState("");
  const [quizOpen, setQuizOpen] = useState(false);
  const [quizStage, setQuizStage] = useState<"setup" | "playing" | "done">("setup");
  const [quizLang, setQuizLang] = useState(user.target_lang || "Spanish");
  const [quizCefr, setQuizCefr] = useState(user.cefr_level || "A2");
  const [quizTopic, setQuizTopic] = useState(QUIZ_TOPICS[0]);
  const [quizCount, setQuizCount] = useState(5);
  const [quizLoading, setQuizLoading] = useState(false);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [quizError, setQuizError] = useState("");
  const [shareBusy, setShareBusy] = useState(false);
  const [shareMsg, setShareMsg] = useState("");
  const [sharedUrl, setSharedUrl] = useState("");
  const [activeShareCode, setActiveShareCode] = useState("");
  const [invitedQuiz, setInvitedQuiz] = useState<SharedQuizData | null>(null);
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

  useEffect(() => {
    setQuizLang(user.target_lang || "Spanish");
    setQuizCefr(user.cefr_level || "A2");
  }, [user.target_lang, user.cefr_level]);

  useEffect(() => {
    if (!pendingQuizCode) return;
    api
      .getSharedQuiz(pendingQuizCode)
      .then((sq) => setInvitedQuiz(sq))
      .catch(() => {
        setHubNotice(`Could not find shared quiz ${pendingQuizCode}`);
        onClearPendingQuiz?.();
      });
  }, [pendingQuizCode]);

  const goalPct = Math.min(100, Math.round((user.daily_xp / Math.max(1, user.daily_goal_xp)) * 100));

  const closeQuiz = () => {
    if (quizTimerRef.current !== null) {
      window.clearTimeout(quizTimerRef.current);
      quizTimerRef.current = null;
    }
    setQuizOpen(false);
  };

  const openQuizStudio = () => {
    if (quizTimerRef.current !== null) {
      window.clearTimeout(quizTimerRef.current);
      quizTimerRef.current = null;
    }
    setQuizLang(user.target_lang || "Spanish");
    setQuizCefr(user.cefr_level || "A2");
    setQuizError("");
    setShareMsg("");
    setSharedUrl("");
    setActiveShareCode("");
    setQuizStage("setup");
    setQuizOpen(true);
  };

  const generateAndStartQuiz = async () => {
    if (quizTimerRef.current !== null) {
      window.clearTimeout(quizTimerRef.current);
      quizTimerRef.current = null;
    }
    setQuizOpen(true);
    setQuizStage("playing");
    setQuizLoading(true);
    setQuizError("");
    setShareMsg("");
    setSharedUrl("");
    setActiveShareCode("");
    setQuestions([]);
    setQIndex(0);
    setSelectedOpt(null);
    setScore(0);
    try {
      const res = await api.generateQuiz({
        target_lang: quizLang,
        cefr_level: quizCefr,
        topic: quizTopic,
        count: quizCount,
      });
      setQuestions(res.quiz.questions || []);
    } catch (err) {
      setQuizError(err instanceof Error ? err.message : "Could not generate quiz");
    } finally {
      setQuizLoading(false);
    }
  };

  const launchSharedChallenge = (sq: SharedQuizData) => {
    setQuizLang(sq.target_lang);
    setQuizCefr(sq.cefr_level);
    setQuizTopic(sq.topic);
    setQuizCount(sq.questions.length);
    setQuestions(sq.questions);
    setActiveShareCode(sq.share_code);
    setQIndex(0);
    setSelectedOpt(null);
    setScore(0);
    setQuizError("");
    setShareMsg("");
    setSharedUrl(`https://nativecadence.com/?quiz=${sq.share_code}`);
    setQuizLoading(false);
    setQuizStage("playing");
    setQuizOpen(true);
    setInvitedQuiz(null);
    onClearPendingQuiz?.();
  };

  const handleShareQuiz = async () => {
    if (questions.length === 0 || shareBusy) return;
    setShareBusy(true);
    setShareMsg("");
    try {
      let urlToShare = sharedUrl;
      let codeToShow = activeShareCode;
      if (!codeToShow) {
        const res = await api.shareQuiz({
          target_lang: quizLang,
          cefr_level: quizCefr,
          topic: quizTopic,
          questions,
          score,
        });
        urlToShare = res.share_url;
        codeToShow = res.share_code;
        setSharedUrl(urlToShare);
        setActiveShareCode(codeToShow);
      }
      const shareText =
        quizStage === "done"
          ? `I scored ${score}/${questions.length} on "${quizTopic}" (${quizLang} ${quizCefr}) in Native Cadence! Think you can beat me?`
          : `Try this ${quizLang} (${quizCefr}) "${quizTopic}" quiz challenge on Native Cadence!`;

      if (navigator.share) {
        try {
          await navigator.share({
            title: `Native Cadence ${quizLang} Quiz Challenge`,
            text: shareText,
            url: urlToShare,
          });
          setShareMsg(`Challenge shared! Code: ${codeToShow}`);
          return;
        } catch {
          // fall back cleanly to clipboard copy if user cancels sheet
        }
      }
      await navigator.clipboard?.writeText(`${shareText} ${urlToShare}`).catch(() => {});
      setShareMsg(`Challenge link copied (${codeToShow})!`);
    } catch (err) {
      setShareMsg(err instanceof Error ? err.message : "Could not create share link");
    } finally {
      setShareBusy(false);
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
        setQuizStage("done");
        try {
          const doneRes = await api.completeQuiz({
            target_lang: quizLang,
            score: nextScore,
            total: questions.length,
            share_code: activeShareCode || undefined,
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
            <div className="rounded-2xl bg-[#FAF8F4] dark:bg-[#101621] border border-[#E5E0D5] dark:border-slate-800 px-4 py-3 text-center flex flex-col items-center">
              <Studio3DIcon name="flame" size={32} className="mb-1" />
              <div className="text-amber-600 dark:text-amber-400 font-display font-bold text-xl">{user.streak_days}</div>
              <div className="text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400 font-medium">Day Streak</div>
            </div>
            <div className="rounded-2xl bg-[#FAF8F4] dark:bg-[#101621] border border-[#E5E0D5] dark:border-slate-800 px-4 py-3 text-center flex flex-col items-center">
              <Studio3DIcon name="bolt" size={32} className="mb-1" />
              <div className="text-teal-700 dark:text-teal-400 font-display font-bold text-xl">{user.xp}</div>
              <div className="text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400 font-medium">Total XP</div>
            </div>
            <div className="rounded-2xl bg-[#FAF8F4] dark:bg-[#101621] border border-[#E5E0D5] dark:border-slate-800 px-4 py-3 text-center flex flex-col items-center">
              <Studio3DIcon name="trophy" size={32} className="mb-1" />
              <div className="text-emerald-700 dark:text-emerald-400 font-display font-bold text-xl">{user.stats.deck_mastered}</div>
              <div className="text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400 font-medium">Mastered</div>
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

      {/* Shared Quiz Invitation Card */}
      {invitedQuiz && (
        <div className="glass-panel rounded-3xl p-5 border-amber-300 dark:border-amber-400/40 bg-amber-50/40 dark:bg-amber-950/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <Studio3DIcon name="share" size={44} />
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                Quiz Challenge • {invitedQuiz.share_code}
              </div>
              <div className="font-display text-base sm:text-lg font-bold text-zinc-900 dark:text-zinc-50">
                {invitedQuiz.creator_name} challenged you to {invitedQuiz.target_lang} ({invitedQuiz.cefr_level})
              </div>
              <div className="text-xs text-zinc-600 dark:text-zinc-300">
                Topic: {invitedQuiz.topic} • {invitedQuiz.questions.length} Qs • Score to beat: {invitedQuiz.best_score}/{invitedQuiz.questions.length}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => launchSharedChallenge(invitedQuiz)}
              className="btn-primary px-5 py-2.5 rounded-xl text-xs"
            >
              Accept Challenge
            </button>
            <button
              type="button"
              onClick={() => {
                setInvitedQuiz(null);
                onClearPendingQuiz?.();
              }}
              className="px-3 py-2 rounded-xl bg-stone-200 dark:bg-slate-800 text-xs text-zinc-700 dark:text-zinc-300"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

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
          <Studio3DIcon name="mic" size={48} className="mb-4 transition-transform duration-200 group-hover:scale-105 group-hover:-translate-y-0.5" />
          <div className="font-display font-bold text-zinc-900 dark:text-zinc-50 group-hover:text-teal-700 dark:group-hover:text-teal-300 transition">Voice Coach</div>
          <p className="text-xs text-zinc-600 dark:text-zinc-300 mt-1">Speak aloud for instant clarity scores &amp; realistic roleplay.</p>
          <div className="text-[11px] font-semibold text-teal-700 dark:text-teal-400 mt-3">+25 XP / Voice Turn →</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("arena")}
          className="glass-panel glass-panel-hover rounded-3xl p-5 text-left group"
        >
          <Studio3DIcon name="globe" size={48} className="mb-4 transition-transform duration-200 group-hover:scale-105 group-hover:-translate-y-0.5" />
          <div className="font-display font-bold text-zinc-900 dark:text-zinc-50 group-hover:text-indigo-700 dark:group-hover:text-indigo-300 transition">Cultural Partners</div>
          <p className="text-xs text-zinc-600 dark:text-zinc-300 mt-1">103 regional city partners with gender-matched 3D voices.</p>
          <div className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-400 mt-3">+15 XP / Exchange →</div>
        </button>

        <button
          type="button"
          onClick={() => (onOpenLexicon ? onOpenLexicon("dojo") : onNavigate("lexicon"))}
          className="glass-panel glass-panel-hover rounded-3xl p-5 text-left group"
        >
          <Studio3DIcon name="cards" size={48} className="mb-4 transition-transform duration-200 group-hover:scale-105 group-hover:-translate-y-0.5" />
          <div className="font-display font-bold text-zinc-900 dark:text-zinc-50 group-hover:text-emerald-700 dark:group-hover:text-emerald-300 transition">
            Shuffled Dojo ({user.stats.deck_due} due)
          </div>
          <p className="text-xs text-zinc-600 dark:text-zinc-300 mt-1">Shuffle SM-2 deck, Natural Translator &amp; Snap &amp; Learn camera.</p>
          <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 mt-3">Open Dojo →</div>
        </button>

        <button
          type="button"
          onClick={openQuizStudio}
          className="glass-panel glass-panel-hover rounded-3xl p-5 text-left group"
        >
          <Studio3DIcon name="trophy" size={48} className="mb-4 transition-transform duration-200 group-hover:scale-105 group-hover:-translate-y-0.5" />
          <div className="font-display font-bold text-zinc-900 dark:text-zinc-50 group-hover:text-amber-700 dark:group-hover:text-amber-300 transition">Quiz Studio &amp; Share</div>
          <p className="text-xs text-zinc-600 dark:text-zinc-300 mt-1">Generate custom challenges &amp; share links with friends.</p>
          <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 mt-3">Generate Quiz →</div>
        </button>
      </div>

      {/* Survival Phrasebook (Cached Offline for Travelers) */}
      <div className="glass-panel rounded-3xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Studio3DIcon name="book" size={38} />
            <div>
              <h2 className="font-display font-bold text-lg text-zinc-900 dark:text-zinc-50">
                {user.target_lang} Survival Phrasebook
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                Tap any card to hear native pronunciation. Saved locally for flights &amp; offline travel.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {onOpenLexicon && (
              <button
                type="button"
                onClick={() => onOpenLexicon("translator")}
                className="px-3 py-1.5 rounded-full bg-sky-50 dark:bg-sky-500/15 border border-sky-200 dark:border-sky-400/35 text-[11px] font-semibold text-sky-800 dark:text-sky-200 hover:border-sky-400 flex items-center gap-1.5"
              >
                <Languages className="w-3.5 h-3.5" /> Natural Translator
              </button>
            )}
            <div className="flex items-center gap-1.5">
              <Avatar
                seed={activeVoicePreset?.partner?.avatar_seed || activeVoicePreset?.voice || "Aoede"}
                alt={activeVoicePreset?.label || user.target_lang}
                gender={
                  activeVoicePreset?.partner?.gender ||
                  (activeVoicePreset?.voice === "male" ? "male" : "female")
                }
                country={activeVoicePreset?.partner?.country}
                language={user.target_lang}
                className="w-7 h-7 rounded-lg border border-teal-500/35 shrink-0"
              />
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
            </div>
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

      {/* Quiz Studio & Share Modal */}
      {quizOpen && (
        <div className="fixed inset-0 z-50 bg-zinc-950/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-panel rounded-3xl max-w-lg w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-3">
              <div className="font-display font-bold text-lg text-zinc-900 dark:text-zinc-50 flex items-center gap-2.5">
                <Studio3DIcon name="trophy" size={34} />
                <span>
                  {quizStage === "setup" ? "Quiz Generator" : `${quizLang} Quiz`}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {questions.length > 0 && !quizLoading && (
                  <button
                    type="button"
                    onClick={handleShareQuiz}
                    disabled={shareBusy}
                    className="text-xs text-teal-800 dark:text-teal-200 px-3 py-1.5 rounded-lg bg-teal-50 dark:bg-teal-500/15 border border-teal-200 dark:border-teal-400/35 hover:border-teal-500 font-semibold flex items-center gap-1"
                  >
                    <Share2 className="w-3.5 h-3.5" /> {shareBusy ? "Sharing..." : "Share"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={closeQuiz}
                  className="text-xs text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white px-3 py-1.5 rounded-lg bg-stone-100 dark:bg-slate-800 hover:bg-stone-200 dark:hover:bg-slate-700 font-medium"
                >
                  Close
                </button>
              </div>
            </div>

            {shareMsg && (
              <div className="rounded-xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-400/35 px-3 py-2 text-xs text-emerald-900 dark:text-emerald-200 font-medium">
                {shareMsg}
              </div>
            )}

            {quizStage === "setup" && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1">
                      Language
                    </label>
                    <select
                      value={quizLang}
                      onChange={(e) => setQuizLang(e.target.value)}
                      className="w-full rounded-xl bg-white dark:bg-[#0D131D] border border-stone-300 dark:border-slate-700 px-3 py-2 text-xs text-teal-800 dark:text-teal-300 font-semibold"
                    >
                      {meta.language_names.map((l) => (
                        <option key={l} value={l}>
                          {l}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1">
                      Questions
                    </label>
                    <select
                      value={quizCount}
                      onChange={(e) => setQuizCount(Number(e.target.value))}
                      className="w-full rounded-xl bg-white dark:bg-[#0D131D] border border-stone-300 dark:border-slate-700 px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 font-semibold"
                    >
                      {[5, 7, 10].map((n) => (
                        <option key={n} value={n}>
                          {n} Questions
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                    Quiz Topic &amp; Vibe
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {QUIZ_TOPICS.map((tp) => (
                      <button
                        key={tp}
                        type="button"
                        onClick={() => setQuizTopic(tp)}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                          quizTopic === tp
                            ? "bg-teal-700 border-teal-700 text-white"
                            : "bg-[#FAF8F4] dark:bg-[#101621] border-[#E5E0D5] dark:border-slate-700 text-zinc-700 dark:text-zinc-300 hover:border-teal-500"
                        }`}
                      >
                        {tp}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                    Difficulty (CEFR)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {meta.cefr_levels.map((lvl) => (
                      <button
                        key={lvl.code}
                        type="button"
                        onClick={() => setQuizCefr(lvl.code)}
                        className={`px-3 py-1 rounded-xl text-xs font-semibold border transition ${
                          quizCefr === lvl.code
                            ? "bg-amber-600 border-amber-600 text-white"
                            : "bg-white dark:bg-[#101621] border-stone-300 dark:border-slate-700 text-zinc-700 dark:text-zinc-200 hover:border-amber-500"
                        }`}
                      >
                        {lvl.code}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={generateAndStartQuiz}
                  className="btn-primary w-full py-3 rounded-xl text-sm flex items-center justify-center gap-2"
                >
                  Generate Custom Quiz
                </button>
              </div>
            )}

            {quizLoading && (
              <div className="py-12 text-center space-y-3">
                <div className="w-10 h-10 rounded-full border-2 border-teal-700 dark:border-teal-400 border-t-transparent animate-spin mx-auto" />
                <div className="text-sm text-zinc-600 dark:text-zinc-300">
                  Generating {quizCount}-question {quizLang} ({quizTopic}) challenge...
                </div>
              </div>
            )}

            {quizError && <div className="text-sm text-rose-700 dark:text-rose-200 bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/35 p-4 rounded-2xl">{quizError}</div>}

            {quizStage === "playing" && !quizLoading && !quizError && questions[qIndex] && (
              <div className="space-y-4">
                <div className="flex justify-between text-xs font-mono text-zinc-500 dark:text-zinc-400">
                  <span>
                    Question {qIndex + 1} / {questions.length} • {quizTopic}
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

            {quizStage === "done" && (
              <div className="py-5 text-center space-y-4">
                <div className="text-4xl font-display font-bold gradient-text">
                  {score} / {questions.length}
                </div>
                <div className="text-sm text-zinc-600 dark:text-zinc-300">
                  Well done! You earned <span className="text-teal-700 dark:text-teal-400 font-bold">+{score * 10 + 15} XP</span>.
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={handleShareQuiz}
                    disabled={shareBusy}
                    className="px-5 py-2.5 rounded-xl bg-[#FAF8F4] dark:bg-[#101621] border border-teal-300 dark:border-teal-500/40 text-xs font-semibold text-teal-800 dark:text-teal-200 hover:bg-teal-50 dark:hover:bg-teal-500/15 flex items-center gap-1.5"
                  >
                    <Share2 className="w-4 h-4" /> Share Quiz Challenge
                  </button>
                  <button
                    type="button"
                    onClick={openQuizStudio}
                    className="px-5 py-2.5 rounded-xl bg-stone-200 dark:bg-slate-800 text-xs font-semibold text-zinc-800 dark:text-zinc-200"
                  >
                    New Custom Quiz
                  </button>
                  <button type="button" onClick={closeQuiz} className="btn-primary px-5 py-2.5 rounded-xl text-xs">
                    Back to Home
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
