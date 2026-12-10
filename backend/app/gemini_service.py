"""Gemini AI & Neural Speech service using the current google-genai SDK."""

from __future__ import annotations

import hashlib
import io
import json
import re
import struct
import unicodedata
from collections import OrderedDict
from typing import Any

import edge_tts
from google import genai
from google.genai import types
from gtts import gTTS
from pydantic import BaseModel, Field

from .config import (
    DEFAULT_EDGE_VOICE_BY_LANG,
    DEFAULT_TLD_BY_LANG,
    DEFAULT_TTS_ENGINE_BY_LANG,
    LANGUAGE_BY_NAME,
    PARTNER_BY_ID,
    resolve_edge_voice,
    resolve_gemini_voice,
    settings,
)


class CoachTurnSchema(BaseModel):
    reply: str = Field(description="Natural response in the target language matching the user's CEFR level")
    english_translation: str = Field(description="Accurate translation into the user's native language")
    phonetic_guide: str = Field(description="Easy-to-read pronunciation guide or IPA/romaji/pinyin")
    correction: str = Field(
        description="Friendly 1-2 sentence correction if the user made a grammar/wording error, or empty string if natural"
    )
    cultural_tip: str = Field(description="Brief practical cultural or register nuance when helpful, or empty string")
    suggested_replies: list[str] = Field(description="Exactly 3 concise, natural next replies in the target language")


class VoiceAnalysisSchema(BaseModel):
    transcript: str = Field(description="Accurate transcription of what the learner said")
    pronunciation_score: int = Field(description="Estimated clarity and accuracy score from 0 to 100")
    fluency_feedback: str = Field(description="Encouraging assessment of rhythm, stress, and pronunciation")
    tip: str = Field(description="Specific actionable tip to sound more natural")
    coach_reply: str = Field(description="Natural roleplay reply in the target language")
    coach_translation: str = Field(description="Translation of the coach reply in the native language")
    suggested_replies: list[str] = Field(description="3 concise next responses in the target language")


class ArenaTurnSchema(BaseModel):
    partner_reply: str = Field(description="Short 1-3 sentence authentic message from the local partner strictly in the target language")
    phonetic_guide: str = Field(
        default="",
        description="Helpful pronunciation, stress, or transliteration hint matching the partner's local accent (especially helpful for non-Latin scripts or regional accents)",
    )
    translation: str = Field(description="Natural translation into the user's native language")
    cultural_insight: str = Field(description="Short regional idiom, local custom, or accent note from the partner's city, or empty string")
    moderator_feedback: str = Field(
        description="One-sentence gentle grammar/style correction in the user's native language, or empty string if natural"
    )


class ArenaVoiceTurnSchema(BaseModel):
    transcript: str = Field(description="Accurate transcription of what the learner said")
    pronunciation_score: int = Field(description="Estimated clarity and pronunciation score from 0 to 100")
    partner_reply: str = Field(description="Short 1-3 sentence natural response from the local cultural partner strictly in the target language")
    phonetic_guide: str = Field(default="", description="Concise pronunciation or transliteration guide matching the partner's accent")
    translation: str = Field(description="Natural translation of partner_reply into the learner's native language")
    cultural_insight: str = Field(description="Brief regional cultural/accent tip from the partner's city, or empty string")
    moderator_feedback: str = Field(description="Concise encouraging feedback on grammar/pronunciation in the learner's native language")


class ExampleSentence(BaseModel):
    target: str
    translation: str


class DictionaryEntrySchema(BaseModel):
    word: str
    language: str
    phonetic: str
    syllables: str
    part_of_speech: str
    register_tone: str
    definition: str
    nuance: str
    examples: list[ExampleSentence]
    collocations: list[str]


class VisionItemSchema(BaseModel):
    original: str
    phonetic: str
    translation: str
    usage_tip: str


class VisionSceneSchema(BaseModel):
    detected_language: str
    scene_summary: str
    items: list[VisionItemSchema]
    cultural_note: str


class QuizQuestionSchema(BaseModel):
    prompt: str
    options: list[str]
    correct_index: int
    explanation: str
    target_word: str


class QuizPackSchema(BaseModel):
    questions: list[QuizQuestionSchema]


class PhraseItemSchema(BaseModel):
    category: str = Field(description="Short category like Greetings, Dining, Travel, Polite, or Emergency")
    phrase: str = Field(description="Authentic, natural survival phrase in the target language")
    phonetic: str = Field(description="Easy-to-read pronunciation guide or transliteration")
    meaning: str = Field(description="Clear translation into the learner's native language")


class PhrasebookPackSchema(BaseModel):
    phrases: list[PhraseItemSchema]


class TranslationSchema(BaseModel):
    detected_source: str = Field(description="Detected input language name")
    translated_text: str = Field(description="Cool, natural, relatable translation in the target language")
    phonetic: str = Field(description="Clear hyphenated syllable-stress or IPA/romaji/pinyin pronunciation guide")
    literal_meaning: str = Field(description="Brief literal word-for-word sense so the learner sees how locals phrase it")
    cool_alternative: str = Field(description="One everyday idiomatic or street-natural way natives might say the same thing")
    when_to_use: str = Field(description="Short practical register/vibe note on tone and regional usage")


class GeminiService:
    """Thread-safe lazy Gemini API client with model fallback and audio cache."""

    def __init__(self) -> None:
        self._client: genai.Client | None = None
        self._tts_client: genai.Client | None = None
        self._audio_cache: OrderedDict[str, tuple[bytes, str, dict[str, str]]] = OrderedDict()
        self._gemini_tts_unavailable: bool = False

    def _get_client(self) -> genai.Client:
        if not settings.GEMINI_API_KEY:
            raise RuntimeError("GEMINI_API_KEY is not configured in backend/.env")
        if self._client is None:
            self._client = genai.Client(api_key=settings.GEMINI_API_KEY)
        return self._client

    def _get_tts_client(self) -> genai.Client:
        if not settings.GEMINI_API_KEY:
            raise RuntimeError("GEMINI_API_KEY is not configured in backend/.env")
        if self._tts_client is None:
            # Gemini 3.8 TTS interactions & Extended Voice Library require v1beta.
            self._tts_client = genai.Client(
                api_key=settings.GEMINI_API_KEY,
                http_options={"api_version": "v1beta"},
            )
        return self._tts_client

    def _model_candidates(self) -> list[str]:
        candidates = [settings.GEMINI_MODEL, "gemini-flash-latest", "gemini-2.5-flash"]
        seen: list[str] = []
        for m in candidates:
            if m and m not in seen:
                seen.append(m)
        return seen

    def _generate_structured(
        self,
        contents: Any,
        schema_cls: type[BaseModel],
        system_instruction: str,
        temperature: float = 0.7,
    ) -> dict[str, Any]:
        client = self._get_client()
        last_exc: Exception | None = None
        for model_name in self._model_candidates():
            try:
                response = client.models.generate_content(
                    model=model_name,
                    contents=contents,
                    config=types.GenerateContentConfig(
                        system_instruction=system_instruction,
                        temperature=temperature,
                        response_mime_type="application/json",
                        response_json_schema=schema_cls.model_json_schema(),
                    ),
                )
                raw = (response.text or "").strip()
                parsed = schema_cls.model_validate_json(raw)
                return parsed.model_dump()
            except Exception as exc:
                last_exc = exc
        raise RuntimeError(f"All Gemini models failed: {last_exc}") from last_exc

    @staticmethod
    def _orthography_guidance(target_lang: str, partner_accent: str = "") -> str:
        """Return native orthography and regional phrasing hints for tonal/Nigerian languages."""
        lang_key = (target_lang or "").strip().lower()
        hints = {
            "edo": (
                " Use authentic Benin (Ẹ̀dó) grammar and standard Edo orthography (`ẹ`, `ọ`, `vb`, `gb`, `kp`, `mw`, `gh`), "
                "such as `Ẹni mẹn ọre...` (My name is...), `Kọyọ`, `Obọkhian`, `Vbẹe ye?`, `U ruẹse`; avoid literal word-for-word English calques."
            ),
            "igbo": (
                " Use natural idiomatic Igbo with proper standard orthography (`ị`, `ọ`, `ụ`, `ṅ`) and tone clarity"
                + (f", reflecting authentic {partner_accent} vocabulary and regional flavor." if partner_accent else ".")
            ),
            "yoruba": (
                " Use natural idiomatic Yorùbá with proper underdots (`ẹ`, `ọ`, `ṣ`) and tonal diacritics."
            ),
            "hausa": (
                " Use authentic Northern Hausa phrasing with standard Boko orthography (`ɓ`, `ɗ`, `ƙ`, `ƴ` where natural)."
            ),
            "fulani": (
                " Use authentic Fulfulde/Pulaar greetings and standard orthography (`ɓ`, `ɗ`, `ƴ`, `ŋ` where natural)."
            ),
            "nigerian english": (
                " Use natural everyday educated Nigerian English warmth and rhythm (e.g. `How far?`, `No wahala`, `Well done`)."
            ),
            "nigerian pidgin": (
                " Use authentic everyday Nigerian Pidgin (Wafi/Lagos rhythm like `How far?`, `I dey alright`, `No wahala`, `Abeg`, `Wetin dey happen?`) cleanly and naturally."
            ),
        }
        return hints.get(lang_key, "")

    def coach_reply(
        self,
        user_text: str,
        target_lang: str,
        native_lang: str,
        cefr_level: str,
        scenario_title: str,
        scenario_setting: str,
        history: list[dict[str, str]],
    ) -> dict[str, Any]:
        ortho_note = self._orthography_guidance(target_lang)
        system_instruction = (
            f"You are Native Cadence's relatable, real-world conversational voice coach. "
            f"Target language: {target_lang}. Learner's native language: {native_lang}. "
            f"Learner CEFR level: {cefr_level}. Roleplay scenario: '{scenario_title}' ({scenario_setting}). "
            f"Speak naturally in {target_lang} like a real, friendly local (never stiff textbook phrasing!) matching {cefr_level}, "
            f"include a crystal-clear phonetic_guide with capitalized stressed syllables (or romaji/pinyin) so the learner can nail the accent, "
            f"gently polish grammar or offer a cooler native expression in {native_lang}, and keep suggested_replies fun and realistic.{ortho_note}"
        )
        contents: list[types.Content] = []
        for msg in history[-10:]:
            role = "user" if msg["role"] == "user" else "model"
            contents.append(types.Content(role=role, parts=[types.Part.from_text(text=msg["content"])]))
        contents.append(types.Content(role="user", parts=[types.Part.from_text(text=user_text)]))
        return self._generate_structured(contents, CoachTurnSchema, system_instruction, temperature=0.75)

    def start_coach_scene(
        self,
        target_lang: str,
        native_lang: str,
        cefr_level: str,
        scenario_title: str,
        scenario_setting: str,
    ) -> dict[str, Any]:
        ortho_note = self._orthography_guidance(target_lang)
        system_instruction = (
            f"You are Native Cadence's engaging conversational voice coach. "
            f"Target language: {target_lang}. Learner's native language: {native_lang}. "
            f"Learner CEFR level: {cefr_level}. Roleplay scenario: '{scenario_title}' ({scenario_setting}). "
            f"Open the scene naturally in character with warm local energy, natural spoken cadence, and an inviting first question in {target_lang} "
            f"tailored to {cefr_level}. Leave correction empty string, include accurate english_translation, ultra-clear phonetic_guide "
            f"(capitalized stressed syllables or romaji/pinyin), optional cultural_tip, and 3 natural suggested_replies in {target_lang}.{ortho_note}"
        )
        prompt = f"Open the '{scenario_title}' roleplay scene in {target_lang} now."
        return self._generate_structured(prompt, CoachTurnSchema, system_instruction, temperature=0.75)

    def analyze_voice(
        self,
        audio_bytes: bytes,
        mime_type: str,
        target_lang: str,
        native_lang: str,
        cefr_level: str,
        scenario_title: str,
        expected_phrase: str = "",
    ) -> dict[str, Any]:
        ortho_note = self._orthography_guidance(target_lang)
        system_instruction = (
            f"You are an insightful, encouraging speech and accent coach for {target_lang}. "
            f"Learner's native language is {native_lang}, CEFR level {cefr_level}, scenario '{scenario_title}'. "
            f"Listen carefully to rhythm, vowel clarity, syllable stress, and flow; transcribe accurately; rate clarity (0-100); "
            f"give practical accent coaching in {native_lang} (e.g. specific sounds to soften or stress), and continue naturally in {target_lang}.{ortho_note}"
        )
        prompt = f"Analyze this {target_lang} speech recording."
        if expected_phrase:
            prompt += f" The learner was aiming to say or practice: '{expected_phrase}'."
        contents = [
            types.Part.from_bytes(data=audio_bytes, mime_type=mime_type),
            types.Part.from_text(text=prompt),
        ]
        return self._generate_structured(contents, VoiceAnalysisSchema, system_instruction, temperature=0.5)

    def arena_exchange(
        self,
        user_text: str,
        target_lang: str,
        native_lang: str,
        partner_name: str,
        partner_city: str,
        partner_vibe: str,
        history: list[dict[str, str]],
        partner_country: str = "",
        partner_accent: str = "",
        cefr_level: str = "A2",
    ) -> dict[str, Any]:
        origin = f"{partner_city}, {partner_country}".strip(", ")
        accent_note = f" Use relatable {partner_accent} vocabulary, idioms, and local warmth." if partner_accent else ""
        ortho_note = self._orthography_guidance(target_lang, partner_accent)
        system_instruction = (
            f"You play two collaborative roles for a live cultural language exchange:\n"
            f"1) Local Partner: {partner_name} from {origin} ({partner_vibe}), a cool, relatable native speaker of {target_lang}.{accent_note}{ortho_note} "
            f"Reply in 1-3 natural, spoken sentences STRICTLY in {target_lang} tailored to CEFR {cefr_level} comprehension "
            f"(never write partner_reply in {native_lang}). Stay warmly in character as {partner_name} from {origin}—no stiff textbook prose.\n"
            f"2) Phonetics & Insights: include an easy-to-read `phonetic_guide` highlighting accented stress/cadence in {partner_accent or target_lang}, "
            f"a relatable `translation` in {native_lang}, and a colorful `cultural_insight` about an authentic phrase, custom, or accent quirk from {origin}.\n"
            f"3) Neural Moderator: inspect the user's latest message for grammar or naturalness in {target_lang}. "
            f"Give one concise tip in {native_lang} on how a local would phrase it cleanly; leave moderator_feedback empty if already spot-on."
        )
        contents: list[types.Content] = []
        for msg in history[-10:]:
            role = "user" if msg["role"] == "user" else "model"
            contents.append(types.Content(role=role, parts=[types.Part.from_text(text=msg["content"])]))
        contents.append(types.Content(role="user", parts=[types.Part.from_text(text=user_text)]))
        return self._generate_structured(contents, ArenaTurnSchema, system_instruction, temperature=0.8)

    def arena_voice_exchange(
        self,
        audio_bytes: bytes,
        mime_type: str,
        target_lang: str,
        native_lang: str,
        partner_name: str,
        partner_city: str,
        partner_vibe: str,
        partner_country: str = "",
        partner_accent: str = "",
        cefr_level: str = "A2",
    ) -> dict[str, Any]:
        origin = f"{partner_city}, {partner_country}".strip(", ")
        accent_note = f" Use authentic {partner_accent} vocabulary, rhythm, and local warmth." if partner_accent else ""
        ortho_note = self._orthography_guidance(target_lang, partner_accent)
        system_instruction = (
            f"You play a relatable local cultural exchange partner and accent coach:\n"
            f"1) Listen carefully to the learner's {target_lang} recording, transcribe what they said, and score clarity (0-100).\n"
            f"2) Reply as {partner_name} from {origin} ({partner_vibe}) STRICTLY in natural spoken {target_lang} (1-3 sentences, CEFR {cefr_level}).{accent_note}{ortho_note}\n"
            f"3) Provide crisp `phonetic_guide`, `{native_lang}` `translation`, authentic local `cultural_insight`, and actionable `moderator_feedback` in {native_lang}."
        )
        contents = [
            types.Part.from_bytes(data=audio_bytes, mime_type=mime_type),
            types.Part.from_text(text=f"Transcribe the user's speech and respond in character as {partner_name} from {origin} speaking {target_lang}."),
        ]
        return self._generate_structured(contents, ArenaVoiceTurnSchema, system_instruction, temperature=0.55)

    def lookup_dictionary(
        self,
        word: str,
        target_lang: str,
        native_lang: str,
        style: str,
    ) -> dict[str, Any]:
        ortho_note = self._orthography_guidance(target_lang)
        system_instruction = (
            f"You are Native Cadence Dictionary operating in '{style}' editorial style. "
            f"Explain the {target_lang} word or expression clearly for a {native_lang} speaker. "
            f"Provide accurate IPA + intuitive pronunciation phonetics, clean syllable breakdown, register, vivid relatable nuance, "
            f"2 conversational everyday example sentences, and practical native collocations.{ortho_note}"
        )
        return self._generate_structured(
            f"Create a rich dictionary entry for '{word}' in {target_lang}.",
            DictionaryEntrySchema,
            system_instruction,
            temperature=0.35,
        )

    def translate_phrase(
        self,
        text: str,
        source_lang: str,
        target_lang: str,
        native_lang: str = "English",
        tone: str = "natural",
    ) -> dict[str, Any]:
        tone_map = {
            "natural": "everyday, warm, conversational speech that natives genuinely use with friends or travelers",
            "street": "cool, modern street-smart casual phrasing and real idioms locals use today",
            "polite": "courteous, culturally respectful phrasing ideal for hosts, elders, shops, and dining",
            "professional": "articulate, confident workplace and business speech",
        }
        tone_desc = tone_map.get((tone or "natural").strip().lower(), tone_map["natural"])
        ortho_note = self._orthography_guidance(target_lang)
        src_hint = "auto-detect the source language" if source_lang.lower() == "auto" else f"source language is {source_lang}"
        system_instruction = (
            f"You are Native Cadence's relatable human translator & accent coach. Translate cleanly from ({src_hint}) into {target_lang} "
            f"with a {tone_desc} tone. Avoid clunky robotic word-for-word machine translations! "
            f"Include easy hyphenated syllable phonetics with capitalized stressed syllables (or romaji/pinyin), literal sense in {native_lang}, "
            f"one cool everyday native alternative, and a brief relatable usage tip in {native_lang}.{ortho_note}"
        )
        return self._generate_structured(
            f"Translate into natural {target_lang}: {text}",
            TranslationSchema,
            system_instruction,
            temperature=0.35,
        )

    def translate_scene_image(
        self,
        image_bytes: bytes,
        mime_type: str,
        target_lang: str,
        native_lang: str,
    ) -> dict[str, Any]:
        ortho_note = self._orthography_guidance(target_lang)
        system_instruction = (
            f"You are Native Cadence Snap & Learn visual translation assistant. "
            f"Extract key visible text, signs, menus, or objects from the image, translate and explain them naturally in {native_lang} "
            f"(highlighting {target_lang} terms or showing exactly how a local asks for them), "
            f"and provide crisp phonetics and practical cultural tips.{ortho_note}"
        )
        contents = [
            types.Part.from_bytes(data=image_bytes, mime_type=mime_type),
            types.Part.from_text(
                text=f"Analyze this image for a {native_lang} speaker learning {target_lang}. Extract up to 6 useful phrases or vocabulary items."
            ),
        ]
        return self._generate_structured(contents, VisionSceneSchema, system_instruction, temperature=0.4)

    def generate_quiz(
        self,
        target_lang: str,
        native_lang: str,
        cefr_level: str,
        focus_words: list[str],
        topic: str = "Daily Mix & Idioms",
        count: int = 5,
    ) -> dict[str, Any]:
        safe_count = max(3, min(10, int(count or 5)))
        clean_topic = (topic or "Daily Mix & Idioms").strip()[:80]
        ortho_note = self._orthography_guidance(target_lang)
        system_instruction = (
            f"You create crisp, engaging {safe_count}-question micro-quizzes for {target_lang} learners (native: {native_lang}, CEFR: {cefr_level}, topic: '{clean_topic}'). "
            f"Each question must have exactly 4 plausible options, 0-based correct_index, a fun relatable explanation, and the target_word tested.{ortho_note}"
        )
        words_note = f" Prioritize incorporating these saved deck words: {', '.join(focus_words[:8])}." if focus_words else ""
        prompt = f"Generate a {safe_count}-question {clean_topic} quiz mixing vocabulary, real-world dialogue nuance, and comprehension in {target_lang}.{words_note}"
        return self._generate_structured(prompt, QuizPackSchema, system_instruction, temperature=0.65)

    def generate_phrasebook(
        self,
        target_lang: str,
        native_lang: str = "English",
        avoid_phrases: list[str] | None = None,
    ) -> list[dict[str, str]]:
        ortho_note = self._orthography_guidance(target_lang)
        avoid_clean = [p.strip() for p in (avoid_phrases or []) if p and p.strip()][:12]
        avoid_note = (
            f" Avoid repeating these already-shown phrases and provide fresh practical alternatives: {', '.join(avoid_clean)}."
            if avoid_clean
            else ""
        )
        system_instruction = (
            f"You are Native Cadence's travel phrasebook linguist. Create exactly 6 essential survival phrases in {target_lang} "
            f"for a {native_lang} traveler across categories: Greetings, Polite, Dining, Travel, Appreciation, Shopping, Social, or Emergency. "
            f"Provide authentic native phrasing, clear easy-to-read phonetics, and concise {native_lang} meanings.{ortho_note}{avoid_note}"
        )
        data = self._generate_structured(
            f"Generate 6 high-utility survival phrases in {target_lang}.",
            PhrasebookPackSchema,
            system_instruction,
            temperature=0.7 if avoid_clean else 0.35,
        )
        return data.get("phrases", [])[:6]

    @staticmethod
    def _ensure_wav_header(audio_bytes: bytes, sample_rate: int = 24000) -> bytes:
        if audio_bytes.startswith(b"RIFF") or audio_bytes.startswith(b"ID3") or audio_bytes.startswith(b"\xff\xfb"):
            return audio_bytes
        # Raw 16-bit mono PCM -> wrap in standard RIFF WAV container
        num_channels = 1
        bits_per_sample = 16
        byte_rate = sample_rate * num_channels * bits_per_sample // 8
        block_align = num_channels * bits_per_sample // 8
        data_size = len(audio_bytes)
        header = struct.pack(
            "<4sI4s4sIHHIIHH4sI",
            b"RIFF",
            36 + data_size,
            b"WAVE",
            b"fmt ",
            16,
            1,
            num_channels,
            sample_rate,
            byte_rate,
            block_align,
            bits_per_sample,
            b"data",
            data_size,
        )
        return header + audio_bytes

    @staticmethod
    def _clean_speech_for_audio(text: str) -> str:
        """Strip markdown, stray formatting, and emoji symbols so TTS sounds human and clear."""
        # Remove markdown bold/italic/code markers
        cleaned = re.sub(r"[*_`~]+", "", text or "")
        # Remove emoji & dingbat blocks that TTS engines sometimes read literally
        cleaned = re.sub(
            r"[\U0001F300-\U0001FAFF\u2600-\u27BF]+",
            " ",
            cleaned,
        )
        cleaned = re.sub(r"\s+", " ", cleaned).strip()
        return cleaned[:600]

    @staticmethod
    def _prepare_speech_text(text: str, language: str, voice_id: str) -> str:
        # When an en-NG regional proxy voice speaks West African Latin orthographies,
        # strip combining tonal/underdot marks so it sounds smooth rather than spelling symbols.
        if voice_id.startswith("en-") and language.lower() != "english":
            nfd = unicodedata.normalize("NFD", text)
            nfd = nfd.replace("s\u0323", "sh").replace("S\u0323", "Sh")
            return "".join(ch for ch in nfd if unicodedata.category(ch) != "Mn")
        return text

    def synthesize_speech(
        self,
        text: str,
        language: str,
        voice_name: str = "Aoede",
        partner_id: str | None = None,
        accent: str = "",
        edge_voice: str = "",
        bcp47: str = "",
        rate: float = 1.0,
    ) -> tuple[bytes, str]:
        audio_bytes, mime_type, _ = self.synthesize_speech_with_meta(
            text=text,
            language=language,
            voice_name=voice_name,
            partner_id=partner_id,
            accent=accent,
            edge_voice=edge_voice,
            bcp47=bcp47,
            rate=rate,
        )
        return audio_bytes, mime_type

    def _try_gemini_tts(
        self,
        clean_text: str,
        language: str,
        voice_id: str,
    ) -> tuple[bytes, str, dict[str, str]] | None:
        """Synthesize natural native speech via Gemini TTS (v1beta) without style-prompt drift."""
        if not settings.GEMINI_API_KEY or not settings.GEMINI_TTS_MODEL or self._gemini_tts_unavailable:
            return None
        try:
            import base64

            client = self._get_tts_client()
            if "3.8" in settings.GEMINI_TTS_MODEL:
                # Pass clean text verbatim: speech_metadata style annotations cause accent drift.
                interaction = client.interactions.create(
                    model=settings.GEMINI_TTS_MODEL,
                    input=[{"type": "user_input", "content": [{"type": "text", "text": clean_text}]}],
                    response_format={"type": "audio"},
                    generation_config={"speech_config": [{"voice": voice_id}]},
                )
                output_audio = getattr(interaction, "output_audio", None)
                raw_data = getattr(output_audio, "data", None) if output_audio else None
                if raw_data:
                    audio_data = base64.b64decode(raw_data) if isinstance(raw_data, str) else bytes(raw_data)
                    mime = getattr(output_audio, "mime_type", None) or "audio/wav"
                    if "l16" in mime.lower() or "pcm" in mime.lower() or not audio_data.startswith(b"RIFF"):
                        audio_data = self._ensure_wav_header(audio_data)
                        mime = "audio/wav"
                    return (
                        audio_data,
                        mime,
                        {"engine": "gemini-tts", "voice": voice_id, "tempo_applied": "false"},
                    )
                return None

            fallback_client = self._get_client()
            response = fallback_client.models.generate_content(
                model=settings.GEMINI_TTS_MODEL,
                contents=f"Read this naturally in {language}:\n{clean_text}",
                config=types.GenerateContentConfig(
                    response_modalities=["AUDIO"],
                    speech_config=types.SpeechConfig(
                        voice_config=types.VoiceConfig(
                            prebuilt_voice_config=types.PrebuiltVoiceConfig(voice_name=voice_id)
                        )
                    ),
                ),
            )
            for part in getattr(response, "parts", []) or []:
                inline = getattr(part, "inline_data", None)
                if inline and inline.data:
                    mime = inline.mime_type or "audio/wav"
                    audio_data = inline.data
                    if isinstance(audio_data, str):
                        audio_data = base64.b64decode(audio_data)
                    if "l16" in mime.lower() or "pcm" in mime.lower() or "wav" in mime.lower():
                        audio_data = self._ensure_wav_header(audio_data)
                        mime = "audio/wav"
                    return (
                        audio_data,
                        mime,
                        {"engine": "gemini-tts", "voice": voice_id, "tempo_applied": "false"},
                    )
        except Exception as exc:
            err_msg = str(exc).lower()
            if ("404" in err_msg or "not_found" in err_msg or "not found" in err_msg) and "voice" not in err_msg:
                self._gemini_tts_unavailable = True
        return None

    def _try_edge_tts(
        self,
        clean_text: str,
        language: str,
        edge_voice_id: str,
        rate_pct: str,
    ) -> tuple[bytes, str, dict[str, str]] | None:
        """Synthesize regional neural speech via edge-tts."""
        speech_text = self._prepare_speech_text(clean_text, language, edge_voice_id)
        try:
            comm = edge_tts.Communicate(speech_text, voice=edge_voice_id, rate=rate_pct)
            buf = io.BytesIO()
            for chunk in comm.stream_sync():
                if chunk.get("type") == "audio" and chunk.get("data"):
                    buf.write(chunk["data"])
            audio_bytes = buf.getvalue()
            if len(audio_bytes) > 100:
                return (
                    audio_bytes,
                    "audio/mpeg",
                    {"engine": "edge-tts", "voice": edge_voice_id, "tempo_applied": "true"},
                )
        except Exception:
            pass
        return None

    def _fallback_gtts(
        self,
        clean_text: str,
        language: str,
        lang_meta: dict[str, str],
        resolved_tld: str,
    ) -> tuple[bytes, str, dict[str, str]]:
        """Last-resort gTTS fallback when both neural engines fail."""
        tts_code = lang_meta.get("tts") or "en"
        fallback_text = self._prepare_speech_text(clean_text, language, "en-US") if tts_code == "en" else clean_text
        buf = io.BytesIO()
        tts = gTTS(text=fallback_text, lang=tts_code, tld=resolved_tld or "com")
        tts.write_to_fp(buf)
        return (
            buf.getvalue(),
            "audio/mpeg",
            {"engine": "gtts", "voice": f"{tts_code}:{resolved_tld}", "tempo_applied": "false"},
        )

    def synthesize_speech_with_meta(
        self,
        text: str,
        language: str,
        voice_name: str = "Aoede",
        partner_id: str | None = None,
        accent: str = "",
        edge_voice: str = "",
        bcp47: str = "",
        rate: float = 1.0,
    ) -> tuple[bytes, str, dict[str, str]]:
        clean_text = self._clean_speech_for_audio(text)
        if not clean_text:
            raise ValueError("Cannot synthesize empty text")

        partner = PARTNER_BY_ID.get(partner_id) if partner_id else None
        partner_matches_lang = bool(partner and partner.get("language", "").lower() == language.lower())
        lang_meta = LANGUAGE_BY_NAME.get(language, {})

        resolved_gemini_voice = resolve_gemini_voice(
            language=language,
            voice_name=voice_name,
            partner=partner if partner_matches_lang else None,
        )
        resolved_accent = (accent or (partner["accent"] if partner_matches_lang else "") or lang_meta.get("region") or language).strip()
        resolved_edge_voice = resolve_edge_voice(
            language=language,
            voice_name=voice_name,
            partner=partner if partner_matches_lang else None,
            explicit_edge_voice=edge_voice,
        )
        preferred_engine = (
            (partner.get("tts_engine") if partner_matches_lang else "")
            or DEFAULT_TTS_ENGINE_BY_LANG.get(language, "gemini")
        ).strip().lower()
        resolved_tld = (partner.get("tld") if partner else None) or DEFAULT_TLD_BY_LANG.get(language, "com")
        rate_clamped = max(0.6, min(1.5, float(rate or 1.0)))
        rate_pct = f"{round((rate_clamped - 1.0) * 100):+d}%"

        cache_key = hashlib.sha256(
            f"{language}|{preferred_engine}|{resolved_gemini_voice}|{resolved_edge_voice}|{resolved_accent}|{rate_pct}|{clean_text}".encode(
                "utf-8"
            )
        ).hexdigest()
        if cache_key in self._audio_cache:
            self._audio_cache.move_to_end(cache_key)
            return self._audio_cache[cache_key]

        engine_order = ("edge", "gemini") if preferred_engine == "edge" else ("gemini", "edge")
        for engine in engine_order:
            result = (
                self._try_gemini_tts(clean_text, language, resolved_gemini_voice)
                if engine == "gemini"
                else self._try_edge_tts(clean_text, language, resolved_edge_voice, rate_pct)
            )
            if result is not None:
                self._put_cache(cache_key, result)
                return result

        result = self._fallback_gtts(clean_text, language, lang_meta, resolved_tld)
        self._put_cache(cache_key, result)
        return result

    def _put_cache(self, key: str, value: tuple[bytes, str, dict[str, str]]) -> None:
        self._audio_cache[key] = value
        if len(self._audio_cache) > 180:
            self._audio_cache.popitem(last=False)


gemini_service = GeminiService()
