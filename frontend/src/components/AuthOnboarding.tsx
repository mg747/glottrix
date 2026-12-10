import React, { useState } from "react";
import { Sparkles, ArrowRight, Sun, Moon } from "lucide-react";
import { api, setStoredToken } from "../api";
import type { AppMeta, UserProfile } from "../types";
import type { ThemeMode } from "../theme";
import { BrandLogo } from "./BrandLogo";
import { Studio3DIcon, type StudioIconName } from "./Studio3DIcon";

interface Props {
  meta: AppMeta;
  theme: ThemeMode;
  onToggleTheme: () => void;
  pendingQuizCode?: string | null;
  onAuthenticated: (user: UserProfile) => void;
  onOpenLegal: (kind: "privacy" | "terms") => void;
}

export const AuthOnboarding: React.FC<Props> = ({
  meta,
  theme,
  onToggleTheme,
  pendingQuizCode,
  onAuthenticated,
  onOpenLegal,
}) => {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [nativeLang, setNativeLang] = useState("English");
  const [targetLang, setTargetLang] = useState("Spanish");
  const [cefrLevel, setCefrLevel] = useState("A2");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res =
        mode === "register"
          ? await api.register({
              email,
              username,
              password,
              native_lang: nativeLang,
              target_lang: targetLang,
              cefr_level: cefrLevel,
            })
          : await api.login({ email, password });
      setStoredToken(res.access_token);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  const handleGuest = async () => {
    setError("");
    setLoading(true);
    try {
      const res = await api.guest({
        native_lang: nativeLang,
        target_lang: targetLang,
        cefr_level: cefrLevel,
      });
      setStoredToken(res.access_token);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start guest session");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen aurora-bg flex flex-col justify-between p-4 sm:p-8 safe-top safe-bottom">
      <div className="max-w-6xl w-full mx-auto flex items-center justify-between py-2 gap-3">
        <BrandLogo size={42} />
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-white dark:bg-[#131A26] border border-[#E5E0D5] dark:border-slate-700 text-zinc-700 dark:text-zinc-200 hover:border-teal-500/50 transition"
          >
            {theme === "dark" ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-300" />
                <span>Light</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-teal-700" />
                <span>Dark</span>
              </>
            )}
          </button>
          <div className="hidden sm:flex items-center gap-2 text-xs font-medium text-teal-800 dark:text-teal-200 bg-teal-50 dark:bg-teal-500/15 border border-teal-200 dark:border-teal-500/30 px-3.5 py-1.5 rounded-full">
            <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400" />
            60+ Languages • Web, iOS &amp; Android
          </div>
        </div>
      </div>

      <div className="max-w-6xl w-full mx-auto grid lg:grid-cols-12 gap-8 items-center my-8">
        {/* Left Value Proposition */}
        <div className="lg:col-span-7 space-y-6">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-400/30 text-amber-800 dark:text-amber-200 text-xs font-semibold tracking-wide">
              <Sparkles className="w-3.5 h-3.5 text-amber-600 dark:text-amber-300" />
              SPOKEN FLUENCY &amp; CULTURAL IMMERSION
            </div>
            {pendingQuizCode && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 dark:bg-teal-500/20 border border-teal-300 dark:border-teal-400/40 text-teal-800 dark:text-teal-200 text-xs font-semibold">
                Quiz Challenge {pendingQuizCode} Ready — Sign In or Try Guest to Play!
              </div>
            )}
          </div>

          <h1 className="font-display text-4xl sm:text-6xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50 leading-[1.08]">
            Speak Naturally. <br />
            <span className="gradient-text">Connect Worldwide.</span>
          </h1>

          <p className="text-zinc-600 dark:text-zinc-300 text-base sm:text-lg max-w-xl leading-relaxed">
            Practice realistic conversations with instant pronunciation feedback, explore regional accents, scan signs
            and menus with Snap &amp; Learn, and build lasting recall with smart SM-2 flashcards.
          </p>

          <div className="grid sm:grid-cols-2 gap-3 pt-2">
            {(
              [
                {
                  icon: "mic",
                  title: "Live Voice & Accent Coach",
                  desc: "Real-time clarity scoring and practical spoken tips",
                },
                {
                  icon: "globe",
                  title: "Cultural Exchange Arena",
                  desc: "103 regional partners with gender-matched 3D voices",
                },
                {
                  icon: "cards",
                  title: "Translator & Shuffled Dojo",
                  desc: "Natural translator, 60+ languages & SM-2 flashcards",
                },
                {
                  icon: "trophy",
                  title: "Quiz Studio & Phrasebooks",
                  desc: "Generate & share custom challenges + offline travel audio",
                },
              ] as { icon: StudioIconName; title: string; desc: string }[]
            ).map((item) => (
              <div key={item.title} className="glass-panel glass-panel-hover rounded-2xl p-4 flex items-center gap-3.5">
                <Studio3DIcon name={item.icon} size={44} />
                <div>
                  <div className="font-semibold text-sm text-zinc-900 dark:text-zinc-100">{item.title}</div>
                  <div className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{item.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Auth Card */}
        <div className="lg:col-span-5">
          <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-5">
            <div className="flex rounded-xl bg-[#F4F1EA] dark:bg-[#0D131D] p-1 border border-[#E5E0D5] dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError("");
                }}
                className={`flex-1 py-2 text-sm font-semibold rounded-lg transition ${
                  mode === "login"
                    ? "bg-white dark:bg-[#192334] text-teal-800 dark:text-teal-200 shadow-sm border border-[#E5E0D5] dark:border-slate-700"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("register");
                  setError("");
                }}
                className={`flex-1 py-2 text-sm font-semibold rounded-lg transition ${
                  mode === "register"
                    ? "bg-white dark:bg-[#192334] text-teal-800 dark:text-teal-200 shadow-sm border border-[#E5E0D5] dark:border-slate-700"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
                }`}
              >
                Create Account
              </button>
            </div>

            {error && (
              <div className="rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-400/35 px-4 py-2.5 text-sm text-rose-700 dark:text-rose-200">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "register" && (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                    Display Name
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. Elena"
                    className="w-full rounded-xl bg-white dark:bg-[#0D131D] border border-stone-300 dark:border-slate-700 px-4 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none focus:border-teal-600 dark:focus:border-teal-400"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl bg-white dark:bg-[#0D131D] border border-stone-300 dark:border-slate-700 px-4 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none focus:border-teal-600 dark:focus:border-teal-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-xl bg-white dark:bg-[#0D131D] border border-stone-300 dark:border-slate-700 px-4 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none focus:border-teal-600 dark:focus:border-teal-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                    I Speak
                  </label>
                  <select
                    value={nativeLang}
                    onChange={(e) => setNativeLang(e.target.value)}
                    className="w-full rounded-xl bg-white dark:bg-[#0D131D] border border-stone-300 dark:border-slate-700 px-3 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-teal-600 dark:focus:border-teal-400"
                  >
                    {meta.language_names.map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                    I&apos;m Learning
                  </label>
                  <select
                    value={targetLang}
                    onChange={(e) => setTargetLang(e.target.value)}
                    className="w-full rounded-xl bg-white dark:bg-[#0D131D] border border-stone-300 dark:border-slate-700 px-3 py-2.5 text-sm font-medium text-teal-800 dark:text-teal-300 focus:outline-none focus:border-teal-600 dark:focus:border-teal-400"
                  >
                    {meta.language_names.map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {mode === "register" && (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                    Starting Level
                  </label>
                  <select
                    value={cefrLevel}
                    onChange={(e) => setCefrLevel(e.target.value)}
                    className="w-full rounded-xl bg-white dark:bg-[#0D131D] border border-stone-300 dark:border-slate-700 px-3 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-teal-600 dark:focus:border-teal-400"
                  >
                    {meta.cefr_levels.map((lvl) => (
                      <option key={lvl.code} value={lvl.code}>
                        {lvl.label} — {lvl.desc}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full btn-primary rounded-xl py-3 text-sm flex items-center justify-center gap-2"
              >
                {loading
                  ? "Connecting..."
                  : mode === "register"
                    ? "Start My Learning Path"
                    : "Sign In to Native Cadence"}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-[#E5E0D5] dark:border-slate-800" />
              <span className="shrink mx-3 text-xs text-zinc-400 uppercase tracking-wider">or</span>
              <div className="flex-grow border-t border-[#E5E0D5] dark:border-slate-800" />
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={handleGuest}
              className="w-full rounded-xl py-2.5 text-sm font-semibold bg-[#FAF8F4] dark:bg-[#101621] hover:bg-stone-100 dark:hover:bg-slate-800 border border-[#DDD6C7] dark:border-slate-700 text-teal-800 dark:text-teal-200 transition flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4 text-teal-700 dark:text-teal-300" />
              Try Free as Guest (No Signup Needed)
            </button>

            <p className="text-[11px] text-center text-zinc-500 dark:text-zinc-400">
              By continuing, you agree to Native Cadence&apos;s{" "}
              <button
                type="button"
                onClick={() => onOpenLegal("terms")}
                className="underline text-teal-700 dark:text-teal-300 hover:text-teal-900 dark:hover:text-teal-200 font-medium"
              >
                Terms
              </button>{" "}
              and{" "}
              <button
                type="button"
                onClick={() => onOpenLegal("privacy")}
                className="underline text-teal-700 dark:text-teal-300 hover:text-teal-900 dark:hover:text-teal-200 font-medium"
              >
                Privacy Policy
              </button>
              .
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-6xl w-full mx-auto text-center text-xs text-zinc-500 dark:text-zinc-400 py-2">
        © 2026 Native Cadence • Available for Web, iOS &amp; Android
      </div>
    </div>
  );
};
