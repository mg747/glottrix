import React, { useEffect, useState } from "react";
import {
  Crown,
  Flame,
  Zap,
  CheckCircle2,
  Mail,
  Trash2,
  LogOut,
  Shield,
  UserPlus,
  History,
} from "lucide-react";
import { api, setStoredToken } from "../api";
import type { AppMeta, UserProfile } from "../types";

interface Props {
  user: UserProfile;
  meta: AppMeta;
  onUserUpdate: (u: UserProfile) => void;
  onLogout: () => void;
  onOpenLegal: (kind: "privacy" | "terms") => void;
}

export const ProfileSettingsView: React.FC<Props> = ({
  user,
  meta,
  onUserUpdate,
  onLogout,
  onOpenLegal,
}) => {
  const [username, setUsername] = useState(user.username);
  const [nativeLang, setNativeLang] = useState(user.native_lang);
  const [targetLang, setTargetLang] = useState(user.target_lang);
  const [cefrLevel, setCefrLevel] = useState(user.cefr_level);
  const [dailyGoal, setDailyGoal] = useState(user.daily_goal_xp);
  const [saving, setSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState("");

  // Guest upgrade state
  const [upEmail, setUpEmail] = useState("");
  const [upName, setUpName] = useState(user.username);
  const [upPass, setUpPass] = useState("");
  const [upError, setUpError] = useState("");

  // Billing state
  const [billingMsg, setBillingMsg] = useState("");

  // Contact state
  const [cName, setCName] = useState(user.username);
  const [cEmail, setCEmail] = useState(user.is_guest ? "" : user.email);
  const [cSubject, setCSubject] = useState("");
  const [cMsg, setCMsg] = useState("");
  const [cStatus, setCStatus] = useState("");

  // Delete confirmation
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    setUsername(user.username);
    setNativeLang(user.native_lang);
    setTargetLang(user.target_lang);
    setCefrLevel(user.cefr_level);
    setDailyGoal(user.daily_goal_xp);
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
      setBillingMsg("Glottrix Pro Preview unlocked (+50 XP)!");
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
          <img
            src={`https://api.dicebear.com/9.x/bottts-neutral/svg?seed=${encodeURIComponent(user.avatar_seed)}`}
            alt={user.username}
            className="w-16 h-16 rounded-2xl bg-slate-900 border-2 border-cyan-400/50 shadow-neon"
          />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl font-bold text-white">{user.username}</h1>
              <span
                className={`text-[10px] font-mono uppercase px-2.5 py-0.5 rounded-full border ${
                  user.tier === "pro"
                    ? "bg-amber-500/15 border-amber-400/45 text-amber-300"
                    : "bg-cyan-500/15 border-cyan-400/35 text-cyan-300"
                }`}
              >
                {user.tier === "pro" ? "GLOTTRIX PRO" : "EXPLORER TIER"}
              </span>
            </div>
            <div className="text-xs text-slate-400 mt-0.5">{user.email}</div>
            <div className="flex items-center gap-4 mt-2 text-xs font-mono text-slate-300">
              <span className="flex items-center gap-1 text-amber-300">
                <Flame className="w-3.5 h-3.5" /> {user.streak_days}d streak
              </span>
              <span className="flex items-center gap-1 text-cyan-300">
                <Zap className="w-3.5 h-3.5" /> {user.xp} XP
              </span>
              <span>{user.stats.turns_practiced} turns</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-200 hover:border-cyan-400/40 flex items-center gap-2 w-fit"
        >
          <LogOut className="w-4 h-4" /> Sign Out
        </button>
      </div>

      {/* Convert Guest Account */}
      {user.is_guest && (
        <form onSubmit={handleUpgradeGuest} className="glass-panel rounded-3xl p-6 border-cyan-400/35 space-y-4">
          <div className="flex items-center gap-2 text-cyan-300 font-display font-bold">
            <UserPlus className="w-5 h-5" /> Save Your Progress Permanently
          </div>
          <p className="text-xs text-slate-300">
            You are currently in Instant Explorer Mode. Bind an email & password to keep your {user.xp} XP, streaks, and
            flashcard deck across web & mobile devices.
          </p>
          {upError && <div className="text-xs text-rose-300">{upError}</div>}
          <div className="grid sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={upName}
              onChange={(e) => setUpName(e.target.value)}
              placeholder="Display Name"
              className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
            />
            <input
              type="email"
              required
              value={upEmail}
              onChange={(e) => setUpEmail(e.target.value)}
              placeholder="Email"
              className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
            />
            <input
              type="password"
              required
              minLength={6}
              value={upPass}
              onChange={(e) => setUpPass(e.target.value)}
              placeholder="Password (6+ chars)"
              className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
            />
          </div>
          <button type="submit" className="btn-primary px-5 py-2.5 rounded-xl text-xs">
            Convert to Permanent Account
          </button>
        </form>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Learning Preferences */}
        <form onSubmit={handleSaveProfile} className="glass-panel rounded-3xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-white">Learning Preferences</h2>

          <div className="space-y-3">
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-slate-400 mb-1">Display Name</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-slate-400 mb-1">Native Language</label>
                <select
                  value={nativeLang}
                  onChange={(e) => setNativeLang(e.target.value)}
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
                >
                  {meta.language_names.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-slate-400 mb-1">Target Language</label>
                <select
                  value={targetLang}
                  onChange={(e) => setTargetLang(e.target.value)}
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-cyan-200"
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
                <label className="block text-[11px] uppercase tracking-wider text-slate-400 mb-1">CEFR Level</label>
                <select
                  value={cefrLevel}
                  onChange={(e) => setCefrLevel(e.target.value)}
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
                >
                  {meta.cefr_levels.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-slate-400 mb-1">
                  Daily Goal ({dailyGoal} XP)
                </label>
                <input
                  type="range"
                  min={40}
                  max={400}
                  step={20}
                  value={dailyGoal}
                  onChange={(e) => setDailyGoal(Number(e.target.value))}
                  className="w-full accent-cyan-400 mt-2"
                />
              </div>
            </div>
          </div>

          {profileMsg && <div className="text-xs text-emerald-300">{profileMsg}</div>}
          <button type="submit" disabled={saving} className="btn-primary px-5 py-2.5 rounded-xl text-xs">
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </form>

        {/* Glottrix Pro & Recent Activity */}
        <div className="space-y-6">
          <div className="glass-panel rounded-3xl p-6 space-y-4 border-amber-400/25">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-display font-bold text-lg text-white">
                <Crown className="w-5 h-5 text-amber-400" />
                Glottrix Pro
              </div>
              {user.tier === "pro" && (
                <span className="text-xs text-emerald-300 flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" /> Active
                </span>
              )}
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Unlock unlimited AI voice coaching, neural TTS voices across 60+ languages, Snap & Learn scene scans,
              and cloud sync across Web, iOS & Android.
            </p>
            {billingMsg && <div className="text-xs text-emerald-300">{billingMsg}</div>}
            {user.tier !== "pro" && (
              <button type="button" onClick={handleUpgradePro} className="btn-primary px-5 py-2.5 rounded-xl text-xs">
                Upgrade to Glottrix Pro
              </button>
            )}
          </div>

          <div className="glass-panel rounded-3xl p-6 space-y-3">
            <div className="flex items-center gap-2 font-display font-bold text-base text-white">
              <History className="w-4 h-4 text-cyan-300" /> Recent Activity
            </div>
            {user.recent_activity.length === 0 ? (
              <div className="text-xs text-slate-400">No activity recorded yet. Start a roleplay or quiz!</div>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {user.recent_activity.map((act, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between text-xs bg-slate-950/65 border border-slate-800/80 rounded-xl px-3 py-2"
                  >
                    <span className="text-slate-200 truncate mr-2">{act.summary}</span>
                    <span className="font-mono text-cyan-300 shrink-0">+{act.xp_earned} XP</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Support + Legal + App Store Required Account Deletion */}
      <div className="grid lg:grid-cols-2 gap-6">
        <form onSubmit={handleSendContact} className="glass-panel rounded-3xl p-6 space-y-3">
          <div className="flex items-center gap-2 font-display font-bold text-lg text-white">
            <Mail className="w-4 h-4 text-cyan-300" /> Contact & Support
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={cName}
              onChange={(e) => setCName(e.target.value)}
              placeholder="Your Name"
              className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
            />
            <input
              type="email"
              required
              value={cEmail}
              onChange={(e) => setCEmail(e.target.value)}
              placeholder="Your Email"
              className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
            />
          </div>
          <input
            type="text"
            value={cSubject}
            onChange={(e) => setCSubject(e.target.value)}
            placeholder="Subject"
            className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
          />
          <textarea
            required
            rows={3}
            value={cMsg}
            onChange={(e) => setCMsg(e.target.value)}
            placeholder="How can we help?"
            className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
          />
          {cStatus && <div className="text-xs text-emerald-300">{cStatus}</div>}
          <button type="submit" className="btn-primary px-5 py-2.5 rounded-xl text-xs">
            Send Support Message
          </button>
        </form>

        <div className="glass-panel rounded-3xl p-6 space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-2 font-display font-bold text-lg text-white">
              <Shield className="w-4 h-4 text-violet-300" /> Privacy, Legal & Data Control
            </div>
            <p className="text-xs text-slate-400">
              Glottrix v{meta.version} • Direct Support: support@glottrix.app
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onOpenLegal("privacy")}
                className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-cyan-200 hover:border-cyan-400/40"
              >
                Privacy Policy
              </button>
              <button
                type="button"
                onClick={() => onOpenLegal("terms")}
                className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-cyan-200 hover:border-cyan-400/40"
              >
                Terms of Service
              </button>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800 space-y-2">
            <div className="text-xs font-semibold text-rose-300">Danger Zone</div>
            {deleteError && <div className="text-xs text-rose-300">{deleteError}</div>}
            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="px-4 py-2 rounded-xl bg-rose-500/10 border border-rose-400/30 text-xs text-rose-200 hover:bg-rose-500/20 flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete Account & All Data
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleDeleteAccount}
                  className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold disabled:opacity-50"
                >
                  {deleting ? "Deleting..." : "Confirm Permanent Deletion"}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-3 py-2 rounded-xl bg-slate-800 text-xs text-slate-300"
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
