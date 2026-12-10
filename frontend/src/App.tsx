import React, { useEffect, useState } from "react";
import {
  Home,
  Mic,
  Globe2,
  Layers,
  User,
  Flame,
  Zap,
  Download,
  WifiOff,
  RefreshCw,
  Sparkles,
  X,
  Sun,
  Moon,
} from "lucide-react";
import {
  api,
  ApiError,
  getCachedMeta,
  getCachedUser,
  getStoredToken,
  setCachedMeta,
  setCachedUser,
  setStoredToken,
} from "./api";
import type { AppMeta, UserProfile } from "./types";
import { applyTheme, getInitialTheme, type ThemeMode } from "./theme";
import { BrandLogo } from "./components/BrandLogo";
import { AuthOnboarding } from "./components/AuthOnboarding";
import { DashboardHub } from "./components/DashboardHub";
import { VoiceCoachView } from "./components/VoiceCoachView";
import { CulturalArenaView } from "./components/CulturalArenaView";
import { LexiconDojoView } from "./components/LexiconDojoView";
import { ProfileSettingsView } from "./components/ProfileSettingsView";

type TabId = "home" | "coach" | "arena" | "lexicon" | "profile";
type LexiconSubTab = "dictionary" | "translator" | "dojo" | "snap";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => getInitialTheme());
  const [meta, setMeta] = useState<AppMeta | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [booting, setBooting] = useState(true);
  const [bootError, setBootError] = useState("");
  const [offlineMode, setOfflineMode] = useState(false);
  const [banner, setBanner] = useState<{ kind: "success" | "info" | "warn"; text: string } | null>(null);
  const [tab, setTab] = useState<TabId>("home");
  const [lexiconSubTab, setLexiconSubTab] = useState<LexiconSubTab>("dictionary");
  const [pendingQuizCode, setPendingQuizCode] = useState<string | null>(null);
  const [legalModal, setLegalModal] = useState<"privacy" | "terms" | null>(null);
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };

  const handleUserUpdate = (nextUser: UserProfile | null) => {
    setUser(nextUser);
    setCachedUser(nextUser);
  };

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  useEffect(() => {
    const onOnline = () => setOfflineMode(false);
    const onOffline = () => setOfflineMode(true);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const reqTab = params.get("tab");
    const reqSub = params.get("sub");
    const reqQuiz = params.get("quiz");
    if (reqQuiz && reqQuiz.trim()) {
      setPendingQuizCode(reqQuiz.trim().toUpperCase());
      setTab("home");
    } else if (reqTab === "deck") {
      setTab("lexicon");
      setLexiconSubTab("dojo");
    } else if (reqTab && ["home", "coach", "arena", "lexicon", "profile"].includes(reqTab)) {
      setTab(reqTab as TabId);
      if (reqTab === "lexicon" && reqSub && ["dictionary", "translator", "dojo", "snap"].includes(reqSub)) {
        setLexiconSubTab(reqSub as LexiconSubTab);
      }
    }

    const upgradeStatus = params.get("upgrade");
    const sessionId = params.get("session_id");

    async function bootstrap() {
      try {
        const m = await api.meta();
        setMeta(m);
        setCachedMeta(m);
        setOfflineMode(false);
        if (getStoredToken()) {
          try {
            const me = await api.me();
            handleUserUpdate(me.user);
            if (upgradeStatus === "success" && sessionId) {
              try {
                const verified = await api.verifyCheckoutSession(sessionId);
                handleUserUpdate(verified.user);
                setBanner({ kind: "success", text: "Native Cadence Pro activated! Welcome to unlimited practice." });
              } catch {
                setBanner({ kind: "info", text: "Checkout completed. Refresh Profile if your plan updates shortly." });
              }
            } else if (upgradeStatus === "cancelled") {
              setBanner({ kind: "warn", text: "Upgrade checkout was cancelled. You can upgrade anytime in Profile." });
            }
          } catch (err) {
            if (err instanceof ApiError && err.status === 401) {
              setStoredToken(null);
              handleUserUpdate(null);
            } else {
              const cachedUser = getCachedUser();
              if (cachedUser) {
                setUser(cachedUser);
                setOfflineMode(true);
              }
            }
          }
        }
      } catch (err) {
        const cachedMeta = getCachedMeta();
        if (cachedMeta) {
          setMeta(cachedMeta);
          setOfflineMode(true);
          const cachedUser = getCachedUser();
          if (cachedUser && getStoredToken()) {
            setUser(cachedUser);
          }
        } else {
          setBootError(err instanceof Error ? err.message : "Could not connect to Native Cadence server");
        }
      } finally {
        setBooting(false);
        if (upgradeStatus || sessionId || reqQuiz) {
          params.delete("upgrade");
          params.delete("session_id");
          params.delete("quiz");
          const nextSearch = params.toString();
          window.history.replaceState({}, "", `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ""}`);
        }
      }
    }
    bootstrap();
  }, []);

  const handleLogout = () => {
    api.stopSpeaking();
    setStoredToken(null);
    handleUserUpdate(null);
    setTab("home");
  };

  if (booting) {
    return (
      <div className="min-h-screen aurora-bg flex flex-col items-center justify-center gap-4">
        <BrandLogo size={54} />
        <div className="text-xs font-medium tracking-wide text-zinc-500 dark:text-zinc-400 animate-pulse">
          Loading Native Cadence...
        </div>
      </div>
    );
  }

  if (bootError || !meta) {
    return (
      <div className="min-h-screen aurora-bg flex items-center justify-center p-6">
        <div className="glass-panel rounded-3xl max-w-md w-full p-6 text-center space-y-4">
          <BrandLogo size={46} />
          <div className="text-sm text-rose-700 dark:text-rose-300">{bootError || "Server unavailable"}</div>
          <button type="button" onClick={() => window.location.reload()} className="btn-primary px-5 py-2.5 rounded-xl text-xs">
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  const navItems: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "home", label: "Home", icon: Home },
    { id: "coach", label: "Voice Coach", icon: Mic },
    { id: "arena", label: "Partners", icon: Globe2 },
    { id: "lexicon", label: "Dojo", icon: Layers },
    { id: "profile", label: "Profile", icon: User },
  ];

  return (
    <>
      {!user ? (
        <AuthOnboarding
          meta={meta}
          theme={theme}
          onToggleTheme={toggleTheme}
          pendingQuizCode={pendingQuizCode}
          onAuthenticated={(u) => handleUserUpdate(u)}
          onOpenLegal={(kind) => setLegalModal(kind)}
        />
      ) : (
        <div className="min-h-screen aurora-bg flex flex-col md:flex-row">
          {/* Desktop Sidebar */}
          <aside className="hidden md:flex flex-col justify-between w-64 shrink-0 border-r border-[#E5E0D5] dark:border-slate-800/90 bg-white/95 dark:bg-[#0D121C]/95 backdrop-blur-md p-5 sticky top-0 h-screen">
            <div className="space-y-8">
              <BrandLogo size={40} />
              <nav className="space-y-1.5">
                {navItems.map((item) => {
                  const active = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTab(item.id)}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-semibold transition ${
                        active
                          ? "bg-teal-50 dark:bg-teal-500/15 border border-teal-200 dark:border-teal-500/35 text-teal-800 dark:text-teal-200 shadow-sm"
                          : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-stone-100/80 dark:hover:bg-slate-800/60 border border-transparent"
                      }`}
                    >
                      <item.icon
                        className={`w-4 h-4 ${active ? "text-teal-700 dark:text-teal-300" : "text-zinc-500 dark:text-zinc-400"}`}
                      />
                      {item.label}
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
                className="w-full rounded-2xl bg-[#FAF8F4] dark:bg-[#131A26] border border-[#E5E0D5] dark:border-slate-800 px-3.5 py-2.5 text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:border-teal-500/50 flex items-center justify-between transition"
              >
                <span className="flex items-center gap-2">
                  {theme === "dark" ? (
                    <Moon className="w-4 h-4 text-teal-400" />
                  ) : (
                    <Sun className="w-4 h-4 text-amber-600" />
                  )}
                  {theme === "dark" ? "Dark Mode" : "Light Mode"}
                </span>
                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-stone-200/80 dark:bg-slate-800 text-zinc-600 dark:text-zinc-300">
                  Switch
                </span>
              </button>

              {installEvent && (
                <button
                  type="button"
                  onClick={async () => {
                    await installEvent.prompt();
                    setInstallEvent(null);
                  }}
                  className="w-full rounded-2xl bg-teal-50 dark:bg-teal-500/15 border border-teal-200 dark:border-teal-500/35 px-4 py-2.5 text-xs font-semibold text-teal-800 dark:text-teal-200 hover:bg-teal-100/70 dark:hover:bg-teal-500/25 flex items-center justify-center gap-2 transition"
                >
                  <Download className="w-4 h-4" /> Install App
                </button>
              )}

              <div className="rounded-2xl bg-[#FAF8F4] dark:bg-[#131A26] border border-[#E5E0D5] dark:border-slate-800 p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-zinc-700 dark:text-zinc-300 font-medium">{user.target_lang}</span>
                  <span className="font-mono font-semibold text-teal-700 dark:text-teal-300">{user.cefr_level}</span>
                </div>
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-amber-700 dark:text-amber-300 flex items-center gap-1">
                    <Flame className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" /> {user.streak_days}d
                  </span>
                  <span className="text-teal-700 dark:text-teal-300 flex items-center gap-1">
                    <Zap className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" /> {user.xp} XP
                  </span>
                </div>
              </div>
            </div>
          </aside>

          {/* Main Workspace */}
          <div className="flex-1 flex flex-col min-w-0">
            {/* Mobile Top Header */}
            <header className="md:hidden sticky top-0 z-30 bg-white/95 dark:bg-[#0D121C]/95 backdrop-blur-md border-b border-[#E5E0D5] dark:border-slate-800/90 px-4 py-2.5 safe-top flex items-center justify-between">
              <BrandLogo size={32} />
              <div className="flex items-center gap-2 text-xs font-mono">
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
                  className="p-1.5 rounded-full bg-[#FAF8F4] dark:bg-[#131A26] border border-[#E5E0D5] dark:border-slate-700 text-zinc-700 dark:text-zinc-200"
                >
                  {theme === "dark" ? <Sun className="w-3.5 h-3.5 text-amber-300" /> : <Moon className="w-3.5 h-3.5 text-teal-700" />}
                </button>
                <span className="flex items-center gap-1 text-amber-700 dark:text-amber-300 font-semibold">
                  <Flame className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" /> {user.streak_days}
                </span>
                <span className="flex items-center gap-1 text-teal-800 dark:text-teal-200 bg-teal-50 dark:bg-teal-500/15 border border-teal-200 dark:border-teal-500/35 px-2.5 py-1 rounded-full font-semibold">
                  <Zap className="w-3 h-3 text-teal-600 dark:text-teal-400" /> {user.xp}
                </span>
              </div>
            </header>

            <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 pt-5 pb-24 md:pb-8">
              {offlineMode && (
                <div className="mb-4 rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-400/30 px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-amber-900 dark:text-amber-200">
                  <span className="flex items-center gap-2">
                    <WifiOff className="w-4 h-4 text-amber-700 dark:text-amber-300 shrink-0" />
                    Offline Mode — Saved Survival Phrasebook &amp; Browser Audio Ready.
                  </span>
                  <button
                    type="button"
                    onClick={() => window.location.reload()}
                    className="px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-500/20 hover:bg-amber-200 dark:hover:bg-amber-500/30 text-amber-900 dark:text-amber-100 font-semibold flex items-center gap-1 shrink-0"
                  >
                    <RefreshCw className="w-3 h-3" /> Reconnect
                  </button>
                </div>
              )}
              {banner && (
                <div
                  className={`mb-4 rounded-2xl px-4 py-2.5 flex items-center justify-between gap-3 text-xs border ${
                    banner.kind === "success"
                      ? "bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200 dark:border-emerald-400/35 text-emerald-900 dark:text-emerald-200"
                      : banner.kind === "warn"
                        ? "bg-amber-50 dark:bg-amber-500/15 border-amber-200 dark:border-amber-400/35 text-amber-900 dark:text-amber-200"
                        : "bg-teal-50 dark:bg-teal-500/15 border-teal-200 dark:border-teal-400/35 text-teal-900 dark:text-teal-200"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 shrink-0" />
                    {banner.text}
                  </span>
                  <button
                    type="button"
                    onClick={() => setBanner(null)}
                    className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10"
                    aria-label="Dismiss notice"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
              {tab === "home" && (
                <DashboardHub
                  user={user}
                  meta={meta}
                  onUserUpdate={handleUserUpdate}
                  onNavigate={setTab}
                  onOpenLexicon={(sub) => {
                    setLexiconSubTab(sub);
                    setTab("lexicon");
                  }}
                  pendingQuizCode={pendingQuizCode}
                  onClearPendingQuiz={() => setPendingQuizCode(null)}
                />
              )}
              {tab === "coach" && <VoiceCoachView user={user} meta={meta} onUserUpdate={handleUserUpdate} />}
              {tab === "arena" && <CulturalArenaView user={user} meta={meta} onUserUpdate={handleUserUpdate} />}
              {tab === "lexicon" && (
                <LexiconDojoView
                  user={user}
                  meta={meta}
                  onUserUpdate={handleUserUpdate}
                  initialSubTab={lexiconSubTab}
                />
              )}
              {tab === "profile" && (
                <ProfileSettingsView
                  user={user}
                  meta={meta}
                  theme={theme}
                  onChangeTheme={setTheme}
                  onUserUpdate={handleUserUpdate}
                  onLogout={handleLogout}
                  onOpenLegal={(kind) => setLegalModal(kind)}
                />
              )}
            </main>

            {/* Mobile Bottom Navigation Dock */}
            <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-[#0D121C]/95 backdrop-blur-md border-t border-[#E5E0D5] dark:border-slate-800/90 px-2 pt-1.5 safe-bottom flex items-center justify-around">
              {navItems.map((item) => {
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl text-[11px] font-semibold transition ${
                      active ? "text-teal-700 dark:text-teal-300" : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200"
                    }`}
                  >
                    <item.icon className={`w-5 h-5 ${active ? "text-teal-700 dark:text-teal-300" : ""}`} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      {/* Legal Modal (Privacy & Terms) */}
      {legalModal && (
        <div className="fixed inset-0 z-50 bg-zinc-950/55 dark:bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-panel rounded-3xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-lg text-zinc-900 dark:text-zinc-50">
                {legalModal === "privacy" ? "Native Cadence Privacy Policy" : "Native Cadence Terms of Service"}
              </h2>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="text-xs px-3 py-1.5 rounded-lg bg-stone-100 dark:bg-slate-800 text-zinc-700 dark:text-zinc-200 hover:bg-stone-200 dark:hover:bg-slate-700 font-medium"
              >
                Close
              </button>
            </div>
            {legalModal === "privacy" ? (
              <div className="space-y-3 text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                <p>
                  <strong className="text-zinc-900 dark:text-teal-300">Data Collected:</strong> Account email, display name, language
                  preferences, flashcards, and practice transcripts you choose to create.
                </p>
                <p>
                  <strong className="text-zinc-900 dark:text-teal-300">Audio &amp; Vision:</strong> Voice recordings and Snap &amp; Learn images
                  are encrypted over TLS and processed strictly for pronunciation coaching and visual translation.
                </p>
                <p>
                  <strong className="text-zinc-900 dark:text-teal-300">Account Deletion:</strong> You can permanently delete your account
                  and all associated records anytime via Profile → Delete Account &amp; All Data.
                </p>
              </div>
            ) : (
              <div className="space-y-3 text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                <p>
                  <strong className="text-zinc-900 dark:text-teal-300">Service Scope:</strong> Native Cadence delivers AI-powered language
                  coaching, pronunciation feedback, and SM-2 spaced-repetition flashcards for personal educational use.
                </p>
                <p>
                  <strong className="text-zinc-900 dark:text-teal-300">AI Cultural Partners:</strong> Arena conversation partners are
                  AI-simulated personas designed for safe, moderated 24/7 practice.
                </p>
                <p>
                  <strong className="text-zinc-900 dark:text-teal-300">Subscriptions:</strong> Pro plans renew automatically via Stripe,
                  Apple App Store, or Google Play until canceled prior to renewal.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export default App;
