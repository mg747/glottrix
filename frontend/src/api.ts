import type {
  AppMeta,
  ChatMessage,
  DeckCard,
  DictionaryEntry,
  PhraseItem,
  QuizQuestion,
  SharedQuizData,
  TranslationResult,
  UserProfile,
  VisionScene,
} from "./types";

const TOKEN_KEY = "nativecadence_token";
const LEGACY_TOKEN_KEY = "glottrix_token";
const META_CACHE_KEY = "nativecadence_meta_cache";
const USER_CACHE_KEY = "nativecadence_user_cache";
const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, "") || "";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function getCachedMeta(): AppMeta | null {
  try {
    const raw = localStorage.getItem(META_CACHE_KEY);
    return raw ? (JSON.parse(raw) as AppMeta) : null;
  } catch {
    return null;
  }
}

export function setCachedMeta(meta: AppMeta): void {
  try {
    localStorage.setItem(META_CACHE_KEY, JSON.stringify(meta));
  } catch {
    // ignore storage quota errors
  }
}

export function getCachedUser(): UserProfile | null {
  try {
    const raw = localStorage.getItem(USER_CACHE_KEY);
    return raw ? (JSON.parse(raw) as UserProfile) : null;
  } catch {
    return null;
  }
}

export function setCachedUser(user: UserProfile | null): void {
  try {
    if (user) localStorage.setItem(USER_CACHE_KEY, JSON.stringify(user));
    else localStorage.removeItem(USER_CACHE_KEY);
  } catch {
    // ignore storage quota errors
  }
}

function audioExtensionFromBlob(blob: Blob): string {
  const t = (blob.type || "").toLowerCase();
  if (t.includes("mp4") || t.includes("m4a") || t.includes("aac")) return "mp4";
  if (t.includes("ogg")) return "ogg";
  if (t.includes("wav")) return "wav";
  return "webm";
}

export interface SpeakOptions {
  partnerId?: string;
  accent?: string;
  edgeVoice?: string;
  bcp47?: string;
  onStart?: () => void;
  onEnd?: () => void;
}

let activeAudio: HTMLAudioElement | null = null;
let activeAudioUrl: string | null = null;
let activeOnEnd: (() => void) | undefined;

export function stopSpeaking(): void {
  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.currentTime = 0;
    } catch {
      // ignore
    }
    activeAudio = null;
  }
  if (activeAudioUrl) {
    URL.revokeObjectURL(activeAudioUrl);
    activeAudioUrl = null;
  }
  if ("speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
  if (activeOnEnd) {
    const cb = activeOnEnd;
    activeOnEnd = undefined;
    cb();
  }
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY) || localStorage.getItem(LEGACY_TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.removeItem(LEGACY_TOKEN_KEY);
  } else {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(LEGACY_TOKEN_KEY);
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers || {});
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (!(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const err = await res.json();
      if (err?.detail) message = typeof err.detail === "string" ? err.detail : JSON.stringify(err.detail);
    } catch {
      // ignore json parse failure
    }
    throw new ApiError(message, res.status);
  }
  return (await res.json()) as T;
}

export const api = {
  health: () => request<{ status: string; gemini_configured: boolean; stripe_configured: boolean }>("/api/health"),
  meta: () => request<AppMeta>("/api/meta"),

  register: (payload: {
    email: string;
    username: string;
    password: string;
    native_lang: string;
    target_lang: string;
    cefr_level: string;
  }) => request<{ access_token: string; user: UserProfile }>("/api/auth/register", { method: "POST", body: JSON.stringify(payload) }),

  login: (payload: { email: string; password: string }) =>
    request<{ access_token: string; user: UserProfile }>("/api/auth/login", { method: "POST", body: JSON.stringify(payload) }),

  guest: (payload: { native_lang: string; target_lang: string; cefr_level: string }) =>
    request<{ access_token: string; user: UserProfile }>("/api/auth/guest", { method: "POST", body: JSON.stringify(payload) }),

  upgradeGuest: (payload: { email: string; username: string; password: string }) =>
    request<{ access_token: string; user: UserProfile }>("/api/auth/upgrade-guest", { method: "POST", body: JSON.stringify(payload) }),

  me: () => request<{ user: UserProfile }>("/api/auth/me"),

  updateProfile: (payload: Partial<{
    username: string;
    native_lang: string;
    target_lang: string;
    cefr_level: string;
    daily_goal_xp: number;
    onboarding_completed: number;
    avatar_seed: string;
  }>) => request<{ user: UserProfile }>("/api/profile", { method: "PATCH", body: JSON.stringify(payload) }),

  deleteAccount: () => request<{ status: string; message: string }>("/api/auth/account", { method: "DELETE" }),

  getCoachMessages: (targetLang: string, scenarioId: string) =>
    request<{ messages: ChatMessage[] }>(`/api/coach/messages?target_lang=${encodeURIComponent(targetLang)}&scenario_id=${encodeURIComponent(scenarioId)}`),

  startCoachScene: (payload: { target_lang: string; scenario_id: string }) =>
    request<{
      turn: {
        reply: string;
        english_translation: string;
        phonetic_guide: string;
        correction: string;
        cultural_tip: string;
        suggested_replies: string[];
      };
      voice: string;
      user: UserProfile;
    }>("/api/coach/start", { method: "POST", body: JSON.stringify(payload) }),

  sendCoachMessage: (payload: { message: string; target_lang: string; scenario_id: string }) =>
    request<{
      turn: {
        reply: string;
        english_translation: string;
        phonetic_guide: string;
        correction: string;
        cultural_tip: string;
        suggested_replies: string[];
      };
      voice: string;
      user: UserProfile;
    }>("/api/coach/chat", { method: "POST", body: JSON.stringify(payload) }),

  sendCoachVoice: (audioBlob: Blob, targetLang: string, scenarioId: string, expectedPhrase = "") => {
    const fd = new FormData();
    fd.append("audio", audioBlob, `recording.${audioExtensionFromBlob(audioBlob)}`);
    fd.append("target_lang", targetLang);
    fd.append("scenario_id", scenarioId);
    fd.append("expected_phrase", expectedPhrase);
    return request<{
      analysis: {
        transcript: string;
        pronunciation_score: number;
        fluency_feedback: string;
        tip: string;
        coach_reply: string;
        coach_translation: string;
        suggested_replies: string[];
      };
      voice: string;
      user: UserProfile;
    }>("/api/coach/voice", { method: "POST", body: fd });
  },

  clearCoachMessages: (targetLang: string, scenarioId: string) =>
    request<{ status: string }>(`/api/coach/messages?target_lang=${encodeURIComponent(targetLang)}&scenario_id=${encodeURIComponent(scenarioId)}`, { method: "DELETE" }),

  getArenaMessages: (targetLang: string, partnerId: string) =>
    request<{ messages: ChatMessage[] }>(`/api/arena/messages?target_lang=${encodeURIComponent(targetLang)}&partner_id=${encodeURIComponent(partnerId)}`),

  sendArenaMessage: (payload: { message: string; target_lang: string; partner_id: string }) =>
    request<{
      turn: {
        partner_reply: string;
        phonetic_guide?: string;
        translation: string;
        cultural_insight: string;
        moderator_feedback: string;
      };
      partner: import("./types").Partner;
      user: UserProfile;
    }>("/api/arena/chat", { method: "POST", body: JSON.stringify(payload) }),

  sendArenaVoice: (audioBlob: Blob, targetLang: string, partnerId: string) => {
    const fd = new FormData();
    fd.append("audio", audioBlob, `arena_recording.${audioExtensionFromBlob(audioBlob)}`);
    fd.append("target_lang", targetLang);
    fd.append("partner_id", partnerId);
    return request<{
      analysis: {
        transcript: string;
        pronunciation_score: number;
        partner_reply: string;
        phonetic_guide?: string;
        translation: string;
        cultural_insight: string;
        moderator_feedback: string;
      };
      partner: import("./types").Partner;
      user: UserProfile;
    }>("/api/arena/voice", { method: "POST", body: fd });
  },

  clearArenaMessages: (targetLang: string, partnerId: string) =>
    request<{ status: string }>(`/api/arena/messages?target_lang=${encodeURIComponent(targetLang)}&partner_id=${encodeURIComponent(partnerId)}`, { method: "DELETE" }),

  lookupWord: (payload: { word: string; target_lang: string; style: string }) =>
    request<{ entry: DictionaryEntry; user: UserProfile }>("/api/dictionary/lookup", { method: "POST", body: JSON.stringify(payload) }),

  translatePhrase: (payload: { text: string; source_lang: string; target_lang: string; tone: string }) =>
    request<{ translation: TranslationResult; user: UserProfile }>("/api/translate", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  translateScene: (imageFile: File, targetLang: string) => {
    const fd = new FormData();
    fd.append("image", imageFile);
    fd.append("target_lang", targetLang);
    return request<{ scene: VisionScene; user: UserProfile }>("/api/vision/translate", { method: "POST", body: fd });
  },

  getDeck: (dueOnly = false, language?: string) => {
    const params = new URLSearchParams();
    if (dueOnly) params.set("due_only", "true");
    if (language) params.set("language", language);
    return request<{ cards: DeckCard[] }>(`/api/deck?${params.toString()}`);
  },

  addCard: (payload: {
    word: string;
    language: string;
    phonetic: string;
    part_of_speech: string;
    definition: string;
    examples: string[];
  }) => request<{ status: string; user: UserProfile }>("/api/deck", { method: "POST", body: JSON.stringify(payload) }),

  reviewCard: (cardId: number, rating: "again" | "hard" | "good" | "easy") =>
    request<{ schedule: Record<string, unknown>; user: UserProfile }>(`/api/deck/${cardId}/review`, {
      method: "POST",
      body: JSON.stringify({ rating }),
    }),

  deleteCard: (cardId: number) =>
    request<{ status: string; user?: UserProfile }>(`/api/deck/${cardId}`, { method: "DELETE" }),

  generateQuiz: (payload: { target_lang: string; cefr_level: string; topic?: string; count?: number }) =>
    request<{ quiz: { questions: QuizQuestion[] }; topic?: string }>("/api/quiz/generate", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  shareQuiz: (payload: {
    target_lang: string;
    cefr_level: string;
    topic: string;
    questions: QuizQuestion[];
    score: number;
  }) =>
    request<{
      share_code: string;
      share_url: string;
      creator_name: string;
      target_lang: string;
      cefr_level: string;
      topic: string;
    }>("/api/quiz/share", { method: "POST", body: JSON.stringify(payload) }),

  getSharedQuiz: (shareCode: string) =>
    request<SharedQuizData>(`/api/quiz/shared/${encodeURIComponent(shareCode)}`),

  completeQuiz: (payload: { target_lang: string; score: number; total: number; share_code?: string }) =>
    request<{ xp_earned: number; user: UserProfile }>("/api/quiz/complete", { method: "POST", body: JSON.stringify(payload) }),

  getPhrasebook: (language: string, refresh = false) =>
    request<{ language: string; source: string; phrases: PhraseItem[] }>(
      `/api/phrasebook/${encodeURIComponent(language)}${refresh ? "?refresh=true" : ""}`
    ),

  checkout: () =>
    request<{ mode: string; checkout_url: string | null; message?: string }>("/api/billing/checkout", { method: "POST" }),

  verifyCheckoutSession: (sessionId: string) =>
    request<{ user: UserProfile }>("/api/billing/verify-session", {
      method: "POST",
      body: JSON.stringify({ session_id: sessionId }),
    }),

  activateDemoPro: () => request<{ user: UserProfile }>("/api/billing/activate-demo-pro", { method: "POST" }),

  contact: (payload: { name: string; email: string; subject: string; message: string }) =>
    request<{ status: string; ticket_id: string; message: string }>("/api/contact", { method: "POST", body: JSON.stringify(payload) }),

  stopSpeaking,

  speak: async (
    text: string,
    language: string,
    voice = "Aoede",
    playbackRate = 1.0,
    options?: SpeakOptions
  ): Promise<void> => {
    stopSpeaking();
    const clean = text.trim();
    if (!clean) return;
    const token = getStoredToken();
    let blob: Blob;
    let tempoAppliedByServer = false;

    try {
      const res = await fetch(`${API_BASE}/api/tts`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          text: clean,
          language,
          voice,
          partner_id: options?.partnerId || null,
          accent: options?.accent || "",
          edge_voice: options?.edgeVoice || "",
          bcp47: options?.bcp47 || "",
          rate: playbackRate,
        }),
      });
      if (!res.ok) throw new Error("TTS request failed");
      tempoAppliedByServer =
        res.headers.get("X-Cadence-Tempo-Applied") === "true" ||
        res.headers.get("X-Glottrix-Tempo-Applied") === "true";
      blob = await res.blob();
    } catch {
      // Offline / network fallback via browser Web Speech API with regional BCP-47 locale selection
      if ("speechSynthesis" in window) {
        const utter = new SpeechSynthesisUtterance(clean);
        const targetLocale = options?.bcp47 || "";
        if (targetLocale) {
          utter.lang = targetLocale;
          const voices = window.speechSynthesis.getVoices();
          const exact = voices.find((v) => v.lang.toLowerCase() === targetLocale.toLowerCase());
          const prefix = voices.find((v) =>
            v.lang.toLowerCase().startsWith(targetLocale.split("-")[0].toLowerCase())
          );
          if (exact || prefix) utter.voice = exact || prefix || null;
        }
        utter.rate = playbackRate;
        activeOnEnd = options?.onEnd;
        options?.onStart?.();
        utter.onend = () => {
          activeOnEnd = undefined;
          options?.onEnd?.();
        };
        utter.onerror = () => {
          activeOnEnd = undefined;
          options?.onEnd?.();
        };
        window.speechSynthesis.speak(utter);
      }
      return;
    }

    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    audio.playbackRate = tempoAppliedByServer ? 1.0 : playbackRate;
    activeAudio = audio;
    activeAudioUrl = url;
    activeOnEnd = options?.onEnd;
    options?.onStart?.();

    const cleanup = () => {
      if (activeAudio === audio) {
        activeAudio = null;
        activeAudioUrl = null;
        activeOnEnd = undefined;
      }
      URL.revokeObjectURL(url);
      options?.onEnd?.();
    };
    audio.onended = cleanup;
    audio.onerror = cleanup;

    try {
      await audio.play();
    } catch {
      cleanup();
    }
  },
};
