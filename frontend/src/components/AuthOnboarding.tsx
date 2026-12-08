import React, { useState } from "react";
import { Sparkles, ArrowRight, Globe2, Mic, ShieldCheck, BookOpen } from "lucide-react";
import { api, setStoredToken } from "../api";
import type { AppMeta, UserProfile } from "../types";
import { BrandLogo } from "./BrandLogo";

interface Props {
  meta: AppMeta;
  onAuthenticated: (user: UserProfile) => void;
  onOpenLegal: (kind: "privacy" | "terms") => void;
}

export const AuthOnboarding: React.FC<Props> = ({ meta, onAuthenticated, onOpenLegal }) => {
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
      <div className="max-w-6xl w-full mx-auto flex items-center justify-between py-2">
        <BrandLogo size={42} />
        <div className="hidden sm:flex items-center gap-2 text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 px-3.5 py-1.5 rounded-full">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          60+ Languages • Web, iOS &amp; Android
        </div>
      </div>

      <div className="max-w-6xl w-full mx-auto grid lg:grid-cols-12 gap-8 items-center my-8">
        {/* Left Value Proposition */}
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold tracking-wide">
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            SPOKEN FLUENCY &amp; CULTURAL IMMERSION
          </div>

          <h1 className="font-display text-4xl sm:text-6xl font-extrabold tracking-tight text-zinc-900 leading-[1.08]">
            Speak Naturally. <br />
            <span className="gradient-text">Connect Worldwide.</span>
          </h1>

          <p className="text-zinc-600 text-base sm:text-lg max-w-xl leading-relaxed">
            Practice realistic conversations with instant pronunciation feedback, explore regional accents, scan signs
            and menus with Snap &amp; Learn, and build lasting recall with smart SM-2 flashcards.
          </p>

          <div className="grid sm:grid-cols-2 gap-3 pt-2">
            {[
              { icon: Mic, title: "Live Voice & Accent Coach", desc: "Real-time clarity scoring and practical spoken tips" },
              { icon: Globe2, title: "Cultural Exchange Arena", desc: "Natural chats with city-based regional partners" },
              { icon: BookOpen, title: "Smart Lexicon & SM-2 Deck", desc: "60+ languages, audio playback & spaced repetition" },
              { icon: ShieldCheck, title: "Offline Travel Phrasebooks", desc: "Works on web, iOS, and Android wherever you travel" },
            ].map((item) => (
              <div key={item.title} className="glass-panel rounded-2xl p-4 flex items-start gap-3">
                <div className="p-2 rounded-xl bg-teal-50 border border-teal-200 text-teal-700 shrink-0">
                  <item.icon className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-semibold text-sm text-zinc-900">{item.title}</div>
                  <div className="text-xs text-zinc-500 mt-0.5">{item.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Auth Card */}
        <div className="lg:col-span-5">
          <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-5">
            <div className="flex rounded-xl bg-[#F4F1EA] p-1 border border-[#E5E0D5]">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError("");
                }}
                className={`flex-1 py-2 text-sm font-semibold rounded-lg transition ${
                  mode === "login"
                    ? "bg-white text-teal-800 shadow-sm border border-[#E5E0D5]"
                    : "text-zinc-600 hover:text-zinc-900"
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
                    ? "bg-white text-teal-800 shadow-sm border border-[#E5E0D5]"
                    : "text-zinc-600 hover:text-zinc-900"
                }`}
              >
                Create Account
              </button>
            </div>

            {error && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-sm text-rose-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "register" && (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                    Display Name
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. Elena"
                    className="w-full rounded-xl bg-white border border-stone-300 px-4 py-2.5 text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl bg-white border border-stone-300 px-4 py-2.5 text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-xl bg-white border border-stone-300 px-4 py-2.5 text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                    I Speak
                  </label>
                  <select
                    value={nativeLang}
                    onChange={(e) => setNativeLang(e.target.value)}
                    className="w-full rounded-xl bg-white border border-stone-300 px-3 py-2.5 text-sm text-zinc-900 focus:outline-none focus:border-teal-600"
                  >
                    {meta.language_names.map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                    I&apos;m Learning
                  </label>
                  <select
                    value={targetLang}
                    onChange={(e) => setTargetLang(e.target.value)}
                    className="w-full rounded-xl bg-white border border-stone-300 px-3 py-2.5 text-sm font-medium text-teal-800 focus:outline-none focus:border-teal-600"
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
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                    Starting Level
                  </label>
                  <select
                    value={cefrLevel}
                    onChange={(e) => setCefrLevel(e.target.value)}
                    className="w-full rounded-xl bg-white border border-stone-300 px-3 py-2.5 text-sm text-zinc-900 focus:outline-none focus:border-teal-600"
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
              <div className="flex-grow border-t border-[#E5E0D5]" />
              <span className="shrink mx-3 text-xs text-zinc-400 uppercase tracking-wider">or</span>
              <div className="flex-grow border-t border-[#E5E0D5]" />
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={handleGuest}
              className="w-full rounded-xl py-2.5 text-sm font-semibold bg-[#FAF8F4] hover:bg-stone-100 border border-[#DDD6C7] text-teal-800 transition flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4 text-teal-700" />
              Try Free as Guest (No Signup Needed)
            </button>

            <p className="text-[11px] text-center text-zinc-500">
              By continuing, you agree to Native Cadence&apos;s{" "}
              <button
                type="button"
                onClick={() => onOpenLegal("terms")}
                className="underline text-teal-700 hover:text-teal-900 font-medium"
              >
                Terms
              </button>{" "}
              and{" "}
              <button
                type="button"
                onClick={() => onOpenLegal("privacy")}
                className="underline text-teal-700 hover:text-teal-900 font-medium"
              >
                Privacy Policy
              </button>
              .
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-6xl w-full mx-auto text-center text-xs text-zinc-500 py-2">
        © 2026 Native Cadence • Available for Web, iOS &amp; Android
      </div>
    </div>
  );
};
