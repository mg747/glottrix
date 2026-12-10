export interface LanguageItem {
  name: string;
  code: string;
  tts: string;
  bcp47: string;
  region: string;
}

export interface CefrLevel {
  code: string;
  label: string;
  desc: string;
}

export interface Scenario {
  id: string;
  title: string;
  category: string;
  difficulty: string;
  setting: string;
  voice: string;
}

export interface Partner {
  id: string;
  name: string;
  language: string;
  city: string;
  country: string;
  state?: string;
  gender?: string;
  tts_engine?: string;
  accent: string;
  bcp47: string;
  edge_voice: string;
  focus: string;
  vibe: string;
  voice: string;
  local_greeting: string;
  greeting_meaning: string;
  user_starter: string;
  avatar_seed: string;
}

export interface ActivityItem {
  event_type: string;
  summary: string;
  xp_earned: number;
  language: string;
  created_at: string;
}

export interface UserStats {
  deck_total: number;
  deck_mastered: number;
  deck_due: number;
  turns_practiced: number;
}

export interface UserProfile {
  id: number;
  email: string;
  username: string;
  is_guest: boolean;
  native_lang: string;
  target_lang: string;
  cefr_level: string;
  daily_goal_xp: number;
  xp: number;
  daily_xp: number;
  streak_days: number;
  tier: string;
  onboarding_completed: boolean;
  avatar_seed: string;
  stats: UserStats;
  recent_activity: ActivityItem[];
}

export interface AppMeta {
  app_name: string;
  tagline: string;
  version: string;
  support_email?: string;
  languages: LanguageItem[];
  language_names: string[];
  cefr_levels: CefrLevel[];
  scenarios: Scenario[];
  partners: Partner[];
  dictionary_styles: string[];
  phrasebook_languages: string[];
}

export interface ChatMessage {
  id?: number;
  role: "user" | "assistant" | "moderator" | "system";
  content: string;
  translation?: string;
  phonetic?: string;
  correction?: string;
  cultural_note?: string;
  pronunciation_score?: number | null;
  suggested_replies?: string[];
  created_at?: string;
}

export interface DictionaryEntry {
  word: string;
  language: string;
  phonetic: string;
  syllables: string;
  part_of_speech: string;
  register_tone: string;
  definition: string;
  nuance: string;
  examples: { target: string; translation: string }[];
  collocations: string[];
}

export interface DeckCard {
  id: number;
  word: string;
  language: string;
  phonetic: string;
  part_of_speech: string;
  definition: string;
  examples: string[];
  memory_strength: number;
  repetitions: number;
  interval_days: number;
  ease_factor: number;
  next_review_at: string;
  is_due: boolean;
  mastered: boolean;
}

export interface QuizQuestion {
  prompt: string;
  options: string[];
  correct_index: number;
  explanation: string;
  target_word: string;
}

export interface VisionScene {
  detected_language: string;
  scene_summary: string;
  items: {
    original: string;
    phonetic: string;
    translation: string;
    usage_tip: string;
  }[];
  cultural_note: string;
}

export interface PhraseItem {
  category: string;
  phrase: string;
  phonetic: string;
  meaning: string;
}

export interface TranslationResult {
  detected_source: string;
  translated_text: string;
  phonetic: string;
  literal_meaning: string;
  cool_alternative: string;
  when_to_use: string;
}

export interface SharedQuizData {
  share_code: string;
  creator_name: string;
  target_lang: string;
  cefr_level: string;
  topic: string;
  questions: QuizQuestion[];
  best_score: number;
  plays_count: number;
  created_at: string;
}
