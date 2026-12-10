import React, { useEffect, useState } from "react";
import {
  Flame,
  Zap,
  CheckCircle2,
  Mail,
  Trash2,
  LogOut,
  UserPlus,
  History,
  Sun,
  Moon,
} from "lucide-react";
import { Capacitor } from "@capacitor/core";
import { api, setStoredToken } from "../api";
import type { AppMeta, UserProfile } from "../types";
import type { ThemeMode } from "../theme";
import { AVATAR_PRESETS, Avatar } from "./Avatar";
import { Studio3DIcon } from "./Studio3DIcon";

interface Props {
  user: UserProfile;
  meta: AppMeta;
  theme: ThemeMode;
  onChangeTheme: (theme: ThemeMode) => void;
  onUserUpdate: (u: UserProfile) => void;
  onLogout: () => void;
  onOpenLegal: (kind: "privacy" | "terms") => void;
}

export const ProfileSettingsView: React.FC<Props> = ({
  user,
  meta,
  theme,
  onChangeTheme,
  onUserUpdate,
  onLogout,
  onOpenLegal,
}) => {
  const [username, setUsername] = useState(user.username);
  const [nativeLang, setNativeLang] = useState(user.native_lang);
  const [targetLang, setTargetLang] = useState(user.target_lang);
  const [cefrLevel, setCefrLevel] = useState(user.cefr_level);
  const [dailyGoal, setDailyGoal] = useState(user.daily_goal_xp);
  const [avatarSeed, setAvatarSeed] = useState(user.avatar_seed);
  const [saving, setSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState("");

  const [upEmail, setUpEmail] = useState("");
  const [upName, setUpName] = useState(user.username);
  const [upPass, setUpPass] = useState("");
  const [upError, setUpError] = useState("");

  const [billingMsg, setBillingMsg] = useState("");

  const [cName, setCName] = useState(user.username);
  const [cEmail, setCEmail] = useState(user.is_guest ? "" : user.email);
  const [cSubject, setCSubject] = useState("");
  const [cMsg, setCMsg] = useState("");
  const [cStatus, setCStatus] = useState("");

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    setUsername(user.username);
    setNativeLang(user.native_lang);
    setTargetLang(user.target_lang);
    setCefrLevel(user.cefr_level);
    setDailyGoal(user.daily_goal_xp);
    setAvatarSeed(user.avatar_seed);
    setUpName(user.username);
    setCName(user.username);
    if (!user.is_guest) setCEmail(user.email);
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setProfileMsg("");
    try {
      const res = await api.updateProfile({
        username,
        native_lang: nativeLang,
        target_lang: targetLang,
        cefr_level: cefrLevel,
        daily_goal_xp: dailyGoal,
        avatar_seed: avatarSeed,
        onboarding_completed: 1,
      });
      onUserUpdate(res.user);
      setProfileMsg("Learning profile updated.");
    } catch (err) {
      setProfileMsg(err instanceof Error ? err.message : "Failed to save profile");
    } finally {
      setSaving(false);
    }
  };

  const handleUpgradeGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpError("");
    try {
      const res = await api.upgradeGuest({ email: upEmail, username: upName, password: upPass });
      setStoredToken(res.access_token);
      onUserUpdate(res.user);
    } catch (err) {
      setUpError(err instanceof Error ? err.message : "Upgrade failed");
    }
  };

  const handleUpgradePro = async () => {
    setBillingMsg("");
    try {
      const res = await api.checkout();
      if (res.checkout_url) {
        window.location.href = res.checkout_url;
        return;
      }
      const demo = await api.activateDemoPro();
      onUserUpdate(demo.user);
      setBillingMsg("Native Cadence Pro Preview unlocked (+50 XP)!");
    } catch (err) {
      setBillingMsg(err instanceof Error ? err.message : "Billing unavailable");
    }
  };

  const handleSendContact = async (e: React.FormEvent) => {
    e.preventDefault();
    setCStatus("");
    try {
      const res = await api.contact({ name: cName, email: cEmail, subject: cSubject, message: cMsg });
      setCStatus(res.message);
      setCSubject("");
      setCMsg("");
    } catch (err) {
      setCStatus(err instanceof Error ? err.message : "Could not send message");
    }
  };

  const handleDeleteAccount = async () => {
    setDeleteError("");
    setDeleting(true);
    try {
      await api.deleteAccount();
      onLogout();
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Could not delete account");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Top Identity & Stats Card */}
      <div className="glass-panel rounded-3xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <Avatar
            seed={avatarSeed || user.avatar_seed}
            alt={user.username}
            language={user.target_lang}
            className="w-16 h-16 rounded-2xl bg-[#FAF8F4] dark:bg-[#101621] border-2 border-teal-600/35 dark:border-teal-400/40 shadow-sm text-xl"
          />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl font-bold text-zinc-900 dark:text-zinc-50">{user.username}</h1>
              <span
                className={`text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
                  user.tier === "pro"
                    ? "bg-amber-50 dark:bg-amber-500/15 border-amber-300 dark:border-amber-400/40 text-amber-800 dark:text-amber-200"
                    : "bg-teal-50 dark:bg-teal-500/15 border-teal-200 dark:border-teal-500/35 text-teal-800 dark:text-teal-200"
                }`}
              >
                {user.tier === "pro" ? "NATIVE CADENCE PRO" : "FREE PLAN"}
              </span>
            </div>
            <div className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{user.email}</div>
            <div className="flex items-center gap-4 mt-2 text-xs font-mono text-zinc-700 dark:text-zinc-300">
              <span className="flex items-center gap-1 text-amber-700 dark:text-amber-300 font-semibold">
                <Flame className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" /> {user.streak_days}d streak
              </span>
              <span className="flex items-center gap-1 text-teal-700 dark:text-teal-300 font-semibold">
                <Zap className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" /> {user.xp} XP
              </span>
              <span>{user.stats.turns_practiced} turns</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="px-4 py-2 rounded-xl bg-[#FAF8F4] dark:bg-[#101621] border border-stone-300 dark:border-slate-700 text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:border-teal-600 dark:hover:border-teal-400 flex items-center gap-2 w-fit"
        >
          <LogOut className="w-4 h-4" /> Sign Out
        </button>
      </div>

      {/* Convert Guest Account */}
      {user.is_guest && (
        <form onSubmit={handleUpgradeGuest} className="glass-panel rounded-3xl p-6 border-teal-200 dark:border-teal-500/35 space-y-4">
          <div className="flex items-center gap-2 text-teal-800 dark:text-teal-300 font-display font-bold">
            <UserPlus className="w-5 h-5" /> Save Your Progress Permanently
          </div>
          <p className="text-xs text-zinc-600 dark:text-zinc-300">
            You are currently in Guest Mode. Add an email &amp; password to keep your {user.xp} XP, streaks, and
            flashcard deck across web &amp; mobile devices.
          </p>
          {upError && <div className="text-xs text-rose-700 dark:text-rose-300 font-medium">{upError}</div>}
          <div className="grid sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={upName}
              onChange={(e) => setUpName(e.target.value)}
              placeholder="Display Name"
              className="rounded-xl bg-white dark:bg-[#0D131D] border border-stone-300 dark:border-slate-700 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100"
            />
            <input
              type="email"
              required
              value={upEmail}
              onChange={(e) => setUpEmail(e.target.value)}
              placeholder="Email"
              className="rounded-xl bg-white dark:bg-[#0D131D] border border-stone-300 dark:border-slate-700 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100"
            />
            <input
              type="password"
              required
              minLength={6}
              value={upPass}
              onChange={(e) => setUpPass(e.target.value)}
              placeholder="Password (6+ chars)"
              className="rounded-xl bg-white dark:bg-[#0D131D] border border-stone-300 dark:border-slate-700 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100"
            />
          </div>
          <button type="submit" className="btn-primary px-5 py-2.5 rounded-xl text-xs">
            Convert to Permanent Account
          </button>
        </form>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Learning Preferences & Appearance */}
        <form onSubmit={handleSaveProfile} className="glass-panel rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50">
              Learning Preferences
            </h2>
            <div
              className="inline-flex rounded-xl bg-[#F4F1EA] dark:bg-[#0D131D] border border-[#E5E0D5] dark:border-slate-800 p-1 text-xs"
              role="group"
              aria-label="Theme preference"
            >
              <button
                type="button"
                onClick={() => onChangeTheme("dark")}
                className={`px-3 py-1 rounded-lg font-semibold flex items-center gap-1.5 transition ${
                  theme === "dark"
                    ? "bg-[#192334] text-teal-300 border border-slate-700 shadow-sm"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
                }`}
              >
                <Moon className="w-3.5 h-3.5" /> Dark
              </button>
              <button
                type="button"
                onClick={() => onChangeTheme("light")}
                className={`px-3 py-1 rounded-lg font-semibold flex items-center gap-1.5 transition ${
                  theme === "light"
                    ? "bg-white text-teal-800 border border-[#E5E0D5] shadow-sm"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
                }`}
              >
                <Sun className="w-3.5 h-3.5" /> Light
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1">
                Display Name
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full rounded-xl bg-white dark:bg-[#0D131D] border border-stone-300 dark:border-slate-700 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-teal-600 dark:focus:border-teal-400"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1">
                  Native Language
                </label>
                <select
                  value={nativeLang}
                  onChange={(e) => setNativeLang(e.target.value)}
                  className="w-full rounded-xl bg-white dark:bg-[#0D131D] border border-stone-300 dark:border-slate-700 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-teal-600 dark:focus:border-teal-400"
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
                  Target Language
                </label>
                <select
                  value={targetLang}
                  onChange={(e) => setTargetLang(e.target.value)}
                  className="w-full rounded-xl bg-white dark:bg-[#0D131D] border border-stone-300 dark:border-slate-700 px-3 py-2 text-sm font-medium text-teal-800 dark:text-teal-300 focus:outline-none focus:border-teal-600 dark:focus:border-teal-400"
                >
                  {meta.language_names.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1">
                  CEFR Level
                </label>
                <select
                  value={cefrLevel}
                  onChange={(e) => setCefrLevel(e.target.value)}
                  className="w-full rounded-xl bg-white dark:bg-[#0D131D] border border-stone-300 dark:border-slate-700 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-teal-600 dark:focus:border-teal-400"
                >
                  {meta.cefr_levels.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1">
                  Daily Goal ({dailyGoal} XP)
                </label>
                <input
                  type="range"
                  min={40}
                  max={400}
                  step={20}
                  value={dailyGoal}
                  onChange={(e) => setDailyGoal(Number(e.target.value))}
                  className="w-full accent-teal-700 dark:accent-teal-400 mt-2"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-2">
                3D Studio Portrait Avatar
              </label>
              <div className="grid grid-cols-6 gap-2">
                {AVATAR_PRESETS.map((preset) => {
                  const selected = avatarSeed === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setAvatarSeed(preset.id)}
                      title={preset.label}
                      aria-label={preset.label}
                      className={`relative rounded-xl overflow-hidden border-2 transition ${
                        selected
                          ? "border-teal-500 ring-2 ring-teal-500/35 scale-[1.04]"
                          : "border-[#E5E0D5] dark:border-slate-700 opacity-85 hover:opacity-100"
                      }`}
                    >
                      <img src={preset.src} alt={preset.label} className="w-full aspect-square object-cover" />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {profileMsg && <div className="text-xs text-emerald-700 dark:text-emerald-300 font-medium">{profileMsg}</div>}
          <button type="submit" disabled={saving} className="btn-primary px-5 py-2.5 rounded-xl text-xs">
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </form>

        {/* Native Cadence Pro & Recent Activity */}
        <div className="space-y-6">
          <div className="glass-panel rounded-3xl p-6 space-y-4 border-amber-200 dark:border-amber-400/25">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5 font-display font-bold text-lg text-zinc-900 dark:text-zinc-50">
                <Studio3DIcon name="crown" size={34} />
                {Capacitor.isNativePlatform() ? "Native Cadence Access" : "Native Cadence Pro"}
              </div>
              {(user.tier === "pro" || Capacitor.isNativePlatform()) && (
                <span className="text-xs text-emerald-700 dark:text-emerald-300 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" /> {user.tier === "pro" ? "Pro Active" : "Included Free"}
                </span>
              )}
            </div>
            {Capacitor.isNativePlatform() ? (
              <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                All 60+ languages, AI Voice Coach roleplays, Cultural Partners, Snap &amp; Learn scans, and SM-2
                Flashcard Dojo are included free on mobile with cloud sync across your devices.
              </p>
            ) : (
              <>
                <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                  Unlock unlimited AI voice coaching, natural regional voices across 60+ languages, Snap &amp; Learn
                  scene scans, and cloud sync across Web, iOS &amp; Android.
                </p>
                {billingMsg && <div className="text-xs text-emerald-700 dark:text-emerald-300 font-medium">{billingMsg}</div>}
                {user.tier !== "pro" && (
                  <button type="button" onClick={handleUpgradePro} className="btn-primary px-5 py-2.5 rounded-xl text-xs">
                    Upgrade to Native Cadence Pro
                  </button>
                )}
              </>
            )}
          </div>

          <div className="glass-panel rounded-3xl p-6 space-y-3">
            <div className="flex items-center gap-2 font-display font-bold text-base text-zinc-900 dark:text-zinc-50">
              <History className="w-4 h-4 text-teal-700 dark:text-teal-300" /> Recent Activity
            </div>
            {user.recent_activity.length === 0 ? (
              <div className="text-xs text-zinc-500 dark:text-zinc-400">
                No activity recorded yet. Start a roleplay or quiz!
              </div>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {user.recent_activity.map((act, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between text-xs bg-[#FAF8F4] dark:bg-[#101621] border border-[#E5E0D5] dark:border-slate-800 rounded-xl px-3 py-2"
                  >
                    <span className="text-zinc-800 dark:text-zinc-200 truncate mr-2">{act.summary}</span>
                    <span className="font-mono font-semibold text-teal-700 dark:text-teal-300 shrink-0">
                      +{act.xp_earned} XP
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Support + Legal + Account Deletion */}
      <div className="grid lg:grid-cols-2 gap-6">
        <form onSubmit={handleSendContact} className="glass-panel rounded-3xl p-6 space-y-3">
          <div className="flex items-center gap-2 font-display font-bold text-lg text-zinc-900 dark:text-zinc-50">
            <Mail className="w-4 h-4 text-teal-700 dark:text-teal-300" /> Contact &amp; Support
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={cName}
              onChange={(e) => setCName(e.target.value)}
              placeholder="Your Name"
              className="rounded-xl bg-white dark:bg-[#0D131D] border border-stone-300 dark:border-slate-700 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100"
            />
            <input
              type="email"
              required
              value={cEmail}
              onChange={(e) => setCEmail(e.target.value)}
              placeholder="Your Email"
              className="rounded-xl bg-white dark:bg-[#0D131D] border border-stone-300 dark:border-slate-700 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100"
            />
          </div>
          <input
            type="text"
            value={cSubject}
            onChange={(e) => setCSubject(e.target.value)}
            placeholder="Subject"
            className="w-full rounded-xl bg-white dark:bg-[#0D131D] border border-stone-300 dark:border-slate-700 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100"
          />
          <textarea
            required
            rows={3}
            value={cMsg}
            onChange={(e) => setCMsg(e.target.value)}
            placeholder="How can we help?"
            className="w-full rounded-xl bg-white dark:bg-[#0D131D] border border-stone-300 dark:border-slate-700 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100"
          />
          {cStatus && <div className="text-xs text-emerald-700 dark:text-emerald-300 font-medium">{cStatus}</div>}
          <button type="submit" className="btn-primary px-5 py-2.5 rounded-xl text-xs">
            Send Support Message
          </button>
        </form>

        <div className="glass-panel rounded-3xl p-6 space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 font-display font-bold text-lg text-zinc-900 dark:text-zinc-50">
              <Studio3DIcon name="shield" size={32} /> Privacy, Legal &amp; Data Control
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Native Cadence v{meta.version} • Direct Support: {meta.support_email || "support@nativecadence.com"}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onOpenLegal("privacy")}
                className="px-3.5 py-2 rounded-xl bg-[#FAF8F4] dark:bg-[#101621] border border-stone-300 dark:border-slate-700 text-xs font-semibold text-teal-800 dark:text-teal-200 hover:border-teal-600 dark:hover:border-teal-400"
              >
                Privacy Policy
              </button>
              <button
                type="button"
                onClick={() => onOpenLegal("terms")}
                className="px-3.5 py-2 rounded-xl bg-[#FAF8F4] dark:bg-[#101621] border border-stone-300 dark:border-slate-700 text-xs font-semibold text-teal-800 dark:text-teal-200 hover:border-teal-600 dark:hover:border-teal-400"
              >
                Terms of Service
              </button>
            </div>
          </div>

          <div className="pt-4 border-t border-[#E5E0D5] dark:border-slate-800 space-y-2">
            <div className="text-xs font-semibold text-rose-700 dark:text-rose-300">Danger Zone</div>
            {deleteError && <div className="text-xs text-rose-700 dark:text-rose-300">{deleteError}</div>}
            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="px-4 py-2 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-400/30 text-xs font-semibold text-rose-700 dark:text-rose-200 hover:bg-rose-100 dark:hover:bg-rose-500/20 flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete Account &amp; All Data
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleDeleteAccount}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold disabled:opacity-50"
                >
                  {deleting ? "Deleting..." : "Confirm Permanent Deletion"}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-3 py-2 rounded-xl bg-stone-200 dark:bg-slate-800 text-xs font-medium text-zinc-700 dark:text-zinc-200"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
