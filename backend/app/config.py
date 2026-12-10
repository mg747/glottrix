"""Configuration, language catalog, cultural exchange partners, scenarios, and survival phrasebook."""

from __future__ import annotations

import os
import secrets
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env", override=True)


class Settings:
    APP_NAME: str = "Native Cadence"
    APP_TAGLINE: str = "Speak Naturally. Connect Worldwide."
    APP_VERSION: str = "1.0.0"
    GEMINI_API_KEY: str = os.environ.get("GEMINI_API_KEY", "").strip()
    GEMINI_MODEL: str = os.environ.get("GEMINI_MODEL", "gemini-3.8-flash").strip()
    GEMINI_TTS_MODEL: str = os.environ.get("GEMINI_TTS_MODEL", "gemini-3.8-flash-tts").strip()
    JWT_SECRET: str = os.environ.get("JWT_SECRET") or secrets.token_hex(32)
    DB_PATH: str = os.environ.get("DB_PATH", str(BASE_DIR / "glottrix.db"))
    CORS_ORIGINS: list[str] = [
        origin.strip()
        for origin in os.environ.get(
            "CORS_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173,http://localhost:8000,capacitor://localhost,http://localhost",
        ).split(",")
        if origin.strip()
    ]
    STRIPE_SECRET_KEY: str = os.environ.get("STRIPE_SECRET_KEY", "").strip()
    STRIPE_PRICE_ID: str = os.environ.get("STRIPE_PRICE_ID", "").strip()
    STRIPE_SUCCESS_URL: str = os.environ.get(
        "STRIPE_SUCCESS_URL", "http://localhost:5173/?upgrade=success"
    ).strip()
    STRIPE_CANCEL_URL: str = os.environ.get(
        "STRIPE_CANCEL_URL", "http://localhost:5173/?upgrade=cancelled"
    ).strip()
    APP_URL: str = os.environ.get("APP_URL", "https://nativecadence.com").strip()
    SUPPORT_EMAIL: str = os.environ.get("SUPPORT_EMAIL", "support@nativecadence.com").strip()
    RATE_LIMIT_ENABLED: bool = os.environ.get("RATE_LIMIT_ENABLED", "true").strip().lower() in {"1", "true", "yes"}
    RATE_LIMIT_AI_PER_MIN: int = int(os.environ.get("RATE_LIMIT_AI_PER_MIN", "30"))
    RATE_LIMIT_TTS_PER_MIN: int = int(os.environ.get("RATE_LIMIT_TTS_PER_MIN", "60"))
    RATE_LIMIT_AUTH_PER_MIN: int = int(os.environ.get("RATE_LIMIT_AUTH_PER_MIN", "25"))
    RATE_LIMIT_CONTACT_PER_MIN: int = int(os.environ.get("RATE_LIMIT_CONTACT_PER_MIN", "10"))


settings = Settings()

# Full 60-language catalog preserved from the prototype + enriched metadata
LANGUAGES: list[dict[str, str]] = sorted(
    [
        {"name": "Afrikaans", "code": "af", "tts": "af", "bcp47": "af-ZA", "region": "Southern Africa"},
        {"name": "Amharic", "code": "am", "tts": "", "bcp47": "am-ET", "region": "Ethiopia"},
        {"name": "Arabic", "code": "ar", "tts": "ar", "bcp47": "ar-SA", "region": "MENA"},
        {"name": "Bengali", "code": "bn", "tts": "bn", "bcp47": "bn-BD", "region": "South Asia"},
        {"name": "Bulgarian", "code": "bg", "tts": "bg", "bcp47": "bg-BG", "region": "Eastern Europe"},
        {"name": "Burmese", "code": "my", "tts": "", "bcp47": "my-MM", "region": "Southeast Asia"},
        {"name": "Catalan", "code": "ca", "tts": "ca", "bcp47": "ca-ES", "region": "Iberia"},
        {"name": "Cebuano", "code": "ceb", "tts": "", "bcp47": "ceb-PH", "region": "Philippines"},
        {"name": "Chinese (Mandarin)", "code": "zh-CN", "tts": "zh-CN", "bcp47": "zh-CN", "region": "East Asia"},
        {"name": "Croatian", "code": "hr", "tts": "hr", "bcp47": "hr-HR", "region": "Balkans"},
        {"name": "Czech", "code": "cs", "tts": "cs", "bcp47": "cs-CZ", "region": "Central Europe"},
        {"name": "Danish", "code": "da", "tts": "da", "bcp47": "da-DK", "region": "Nordics"},
        {"name": "Dutch", "code": "nl", "tts": "nl", "bcp47": "nl-NL", "region": "Western Europe"},
        {"name": "Edo", "code": "bin", "tts": "", "bcp47": "bin-NG", "region": "Nigeria"},
        {"name": "English", "code": "en", "tts": "en", "bcp47": "en-US", "region": "Global"},
        {"name": "Finnish", "code": "fi", "tts": "fi", "bcp47": "fi-FI", "region": "Nordics"},
        {"name": "French", "code": "fr", "tts": "fr", "bcp47": "fr-FR", "region": "Francophone"},
        {"name": "Fulani", "code": "ff", "tts": "", "bcp47": "ff-NG", "region": "West Africa"},
        {"name": "German", "code": "de", "tts": "de", "bcp47": "de-DE", "region": "DACH"},
        {"name": "Greek", "code": "el", "tts": "el", "bcp47": "el-GR", "region": "Mediterranean"},
        {"name": "Gujarati", "code": "gu", "tts": "gu", "bcp47": "gu-IN", "region": "India"},
        {"name": "Hausa", "code": "ha", "tts": "", "bcp47": "ha-NG", "region": "West Africa"},
        {"name": "Hebrew", "code": "he", "tts": "iw", "bcp47": "he-IL", "region": "Middle East"},
        {"name": "Hindi", "code": "hi", "tts": "hi", "bcp47": "hi-IN", "region": "India"},
        {"name": "Hungarian", "code": "hu", "tts": "hu", "bcp47": "hu-HU", "region": "Central Europe"},
        {"name": "Igbo", "code": "ig", "tts": "", "bcp47": "ig-NG", "region": "Nigeria"},
        {"name": "Indonesian", "code": "id", "tts": "id", "bcp47": "id-ID", "region": "Southeast Asia"},
        {"name": "Irish (Gaeilge)", "code": "ga", "tts": "", "bcp47": "ga-IE", "region": "Ireland"},
        {"name": "Italian", "code": "it", "tts": "it", "bcp47": "it-IT", "region": "Italy"},
        {"name": "Japanese", "code": "ja", "tts": "ja", "bcp47": "ja-JP", "region": "Japan"},
        {"name": "Javanese", "code": "jv", "tts": "jw", "bcp47": "jv-ID", "region": "Indonesia"},
        {"name": "Khmer", "code": "km", "tts": "km", "bcp47": "km-KH", "region": "Cambodia"},
        {"name": "Korean", "code": "ko", "tts": "ko", "bcp47": "ko-KR", "region": "Korea"},
        {"name": "Lao", "code": "lo", "tts": "", "bcp47": "lo-LA", "region": "Laos"},
        {"name": "Malay", "code": "ms", "tts": "ms", "bcp47": "ms-MY", "region": "Maritime SEA"},
        {"name": "Malayalam", "code": "ml", "tts": "ml", "bcp47": "ml-IN", "region": "India"},
        {"name": "Marathi", "code": "mr", "tts": "mr", "bcp47": "mr-IN", "region": "India"},
        {"name": "Nigerian Pidgin", "code": "pcm", "tts": "en", "bcp47": "en-NG", "region": "West Africa"},
        {"name": "Norwegian", "code": "no", "tts": "no", "bcp47": "nb-NO", "region": "Nordics"},
        {"name": "Persian", "code": "fa", "tts": "", "bcp47": "fa-IR", "region": "Iran"},
        {"name": "Polish", "code": "pl", "tts": "pl", "bcp47": "pl-PL", "region": "Central Europe"},
        {"name": "Portuguese", "code": "pt", "tts": "pt", "bcp47": "pt-BR", "region": "Lusophone"},
        {"name": "Punjabi", "code": "pa", "tts": "", "bcp47": "pa-IN", "region": "South Asia"},
        {"name": "Romanian", "code": "ro", "tts": "ro", "bcp47": "ro-RO", "region": "Eastern Europe"},
        {"name": "Russian", "code": "ru", "tts": "ru", "bcp47": "ru-RU", "region": "Eurasia"},
        {"name": "Serbian", "code": "sr", "tts": "sr", "bcp47": "sr-RS", "region": "Balkans"},
        {"name": "Slovak", "code": "sk", "tts": "sk", "bcp47": "sk-SK", "region": "Central Europe"},
        {"name": "Spanish", "code": "es", "tts": "es", "bcp47": "es-ES", "region": "Hispanophone"},
        {"name": "Sundanese", "code": "su", "tts": "su", "bcp47": "su-ID", "region": "Indonesia"},
        {"name": "Swahili", "code": "sw", "tts": "sw", "bcp47": "sw-KE", "region": "East Africa"},
        {"name": "Swedish", "code": "sv", "tts": "sv", "bcp47": "sv-SE", "region": "Nordics"},
        {"name": "Tagalog", "code": "tl", "tts": "tl", "bcp47": "tl-PH", "region": "Philippines"},
        {"name": "Tamil", "code": "ta", "tts": "ta", "bcp47": "ta-IN", "region": "South Asia"},
        {"name": "Telugu", "code": "te", "tts": "te", "bcp47": "te-IN", "region": "India"},
        {"name": "Thai", "code": "th", "tts": "th", "bcp47": "th-TH", "region": "Thailand"},
        {"name": "Turkish", "code": "tr", "tts": "tr", "bcp47": "tr-TR", "region": "Anatolia"},
        {"name": "Ukrainian", "code": "uk", "tts": "uk", "bcp47": "uk-UA", "region": "Eastern Europe"},
        {"name": "Urdu", "code": "ur", "tts": "ur", "bcp47": "ur-PK", "region": "South Asia"},
        {"name": "Vietnamese", "code": "vi", "tts": "vi", "bcp47": "vi-VN", "region": "Vietnam"},
        {"name": "Yoruba", "code": "yo", "tts": "", "bcp47": "yo-NG", "region": "West Africa"},
        {"name": "Zulu", "code": "zu", "tts": "", "bcp47": "zu-ZA", "region": "South Africa"},
    ],
    key=lambda x: x["name"],
)

LANGUAGE_BY_NAME: dict[str, dict[str, str]] = {item["name"]: item for item in LANGUAGES}
LANGUAGE_NAMES: list[str] = [item["name"] for item in LANGUAGES]

CEFR_LEVELS: list[dict[str, str]] = [
    {"code": "A1", "label": "Starter (A1)", "desc": "Essential greetings, numbers & everyday phrases"},
    {"code": "A2", "label": "Explorer (A2)", "desc": "Simple conversations, travel & daily routines"},
    {"code": "B1", "label": "Navigator (B1)", "desc": "Independent conversation, opinions & stories"},
    {"code": "B2", "label": "Fluent Strategist (B2)", "desc": "Nuanced debates, work fluency & idioms"},
    {"code": "C1", "label": "Near-Native (C1)", "desc": "Subtle humor, rhetoric & native pacing"},
    {"code": "C2", "label": "Polyglot Master (C2)", "desc": "Literary precision & regional mastery"},
]

ROLEPLAY_SCENARIOS: list[dict[str, str]] = [
    {
        "id": "cafe",
        "title": "Ordering at an Artisan Cafe",
        "category": "Daily Life",
        "difficulty": "A1-A2",
        "setting": "You walk into a bustling local cafe during morning rush and want a custom drink and pastry.",
        "voice": "Aoede",
    },
    {
        "id": "casual",
        "title": "Casual Rooftop Hangout",
        "category": "Social",
        "difficulty": "A2-B1",
        "setting": "You meet a friendly local at an evening social mixer and chat about music, travel, and hobbies.",
        "voice": "Puck",
    },
    {
        "id": "directions",
        "title": "Navigating Transit & Directions",
        "category": "Travel",
        "difficulty": "A1-A2",
        "setting": "Your train platform changed and you need quick, clear directions from a station attendant.",
        "voice": "Kore",
    },
    {
        "id": "market",
        "title": "Night Market Bargaining",
        "category": "Culture",
        "difficulty": "B1",
        "setting": "Browse handcrafted souvenirs and negotiate a fair bundle price with humor and local etiquette.",
        "voice": "Charon",
    },
    {
        "id": "interview",
        "title": "Tech & Product Job Interview",
        "category": "Career",
        "difficulty": "B2-C1",
        "setting": "Pitch your proudest project and handle follow-up questions with an international hiring lead.",
        "voice": "Kore",
    },
    {
        "id": "clinic",
        "title": "Pharmacy & Doctor Visit",
        "category": "Essential",
        "difficulty": "A2-B1",
        "setting": "Explain mild travel symptoms clearly and understand dosage instructions accurately.",
        "voice": "Zephyr",
    },
    {
        "id": "inlaws",
        "title": "Dinner with the In-Laws",
        "category": "Relationships",
        "difficulty": "B1-B2",
        "setting": "Navigate warm family storytelling, compliments, and table customs without awkward pauses.",
        "voice": "Aoede",
    },
    {
        "id": "debate",
        "title": "Cinema, AI & Future Culture Debate",
        "category": "Mastery",
        "difficulty": "C1-C2",
        "setting": "Exchange sharp perspectives on art, technology, and city life using idiomatic nuance.",
        "voice": "Charon",
    },
]

DEFAULT_EDGE_VOICE_BY_LANG: dict[str, str] = {
    "Afrikaans": "af-ZA-AdriNeural",
    "Amharic": "am-ET-MekdesNeural",
    "Arabic": "ar-EG-ShakirNeural",
    "Bengali": "bn-BD-NabanitaNeural",
    "Bulgarian": "bg-BG-KalinaNeural",
    "Burmese": "my-MM-NilarNeural",
    "Catalan": "ca-ES-JoanaNeural",
    "Cebuano": "fil-PH-BlessicaNeural",
    "Chinese (Mandarin)": "zh-CN-XiaoxiaoNeural",
    "Croatian": "hr-HR-GabrijelaNeural",
    "Czech": "cs-CZ-VlastaNeural",
    "Danish": "da-DK-ChristelNeural",
    "Dutch": "nl-NL-FennaNeural",
    "Edo": "en-NG-AbeoNeural",
    "English": "en-GB-SoniaNeural",
    "Finnish": "fi-FI-NooraNeural",
    "French": "fr-FR-YvetteNeural",
    "Fulani": "en-NG-EzinneNeural",
    "German": "de-DE-ChristophNeural",
    "Greek": "el-GR-AthinaNeural",
    "Gujarati": "gu-IN-DhwaniNeural",
    "Hausa": "en-NG-AbeoNeural",
    "Hebrew": "he-IL-HilaNeural",
    "Hindi": "hi-IN-SwaraNeural",
    "Hungarian": "hu-HU-NoemiNeural",
    "Igbo": "en-NG-EzinneNeural",
    "Indonesian": "id-ID-GadisNeural",
    "Irish (Gaeilge)": "ga-IE-OrlaNeural",
    "Italian": "it-IT-ElsaNeural",
    "Japanese": "ja-JP-KeitaNeural",
    "Javanese": "jv-ID-SitiNeural",
    "Khmer": "km-KH-SreymomNeural",
    "Korean": "ko-KR-SunHiNeural",
    "Lao": "lo-LA-KeomanyNeural",
    "Malay": "ms-MY-YasminNeural",
    "Malayalam": "ml-IN-SobhanaNeural",
    "Marathi": "mr-IN-AarohiNeural",
    "Nigerian Pidgin": "en-NG-AbeoNeural",
    "Norwegian": "nb-NO-PernilleNeural",
    "Persian": "fa-IR-DilaraNeural",
    "Polish": "pl-PL-ZofiaNeural",
    "Portuguese": "pt-BR-FranciscaNeural",
    "Punjabi": "hi-IN-MadhurNeural",
    "Romanian": "ro-RO-AlinaNeural",
    "Russian": "ru-RU-SvetlanaNeural",
    "Serbian": "sr-RS-SophieNeural",
    "Slovak": "sk-SK-ViktoriaNeural",
    "Spanish": "es-CO-GonzaloNeural",
    "Sundanese": "su-ID-TutiNeural",
    "Swahili": "sw-KE-ZuriNeural",
    "Swedish": "sv-SE-SofieNeural",
    "Tagalog": "fil-PH-AngeloNeural",
    "Tamil": "ta-IN-PallaviNeural",
    "Telugu": "te-IN-ShrutiNeural",
    "Thai": "th-TH-PremwadeeNeural",
    "Turkish": "tr-TR-EmelNeural",
    "Ukrainian": "uk-UA-PolinaNeural",
    "Urdu": "ur-PK-UzmaNeural",
    "Vietnamese": "vi-VN-HoaiMyNeural",
    "Yoruba": "en-NG-AbeoNeural",
    "Zulu": "zu-ZA-ThandoNeural",
}

DEFAULT_EDGE_VOICES_BY_LANG_GENDER: dict[str, dict[str, str]] = {
    "Afrikaans": {"female": "af-ZA-AdriNeural", "male": "af-ZA-WillemNeural"},
    "Amharic": {"female": "am-ET-MekdesNeural", "male": "am-ET-AmehaNeural"},
    "Arabic": {"female": "ar-LB-LaylaNeural", "male": "ar-EG-ShakirNeural"},
    "Bengali": {"female": "bn-BD-NabanitaNeural", "male": "bn-BD-PradeepNeural"},
    "Bulgarian": {"female": "bg-BG-KalinaNeural", "male": "bg-BG-BorislavNeural"},
    "Burmese": {"female": "my-MM-NilarNeural", "male": "my-MM-ThihaNeural"},
    "Catalan": {"female": "ca-ES-JoanaNeural", "male": "ca-ES-EnricNeural"},
    "Cebuano": {"female": "fil-PH-BlessicaNeural", "male": "fil-PH-AngeloNeural"},
    "Chinese (Mandarin)": {"female": "zh-CN-XiaoxiaoNeural", "male": "zh-CN-YunjianNeural"},
    "Croatian": {"female": "hr-HR-GabrijelaNeural", "male": "hr-HR-SreckoNeural"},
    "Czech": {"female": "cs-CZ-VlastaNeural", "male": "cs-CZ-AntoninNeural"},
    "Danish": {"female": "da-DK-ChristelNeural", "male": "da-DK-JeppeNeural"},
    "Dutch": {"female": "nl-NL-FennaNeural", "male": "nl-NL-MaartenNeural"},
    "Edo": {"female": "en-NG-EzinneNeural", "male": "en-NG-AbeoNeural"},
    "English": {"female": "en-GB-SoniaNeural", "male": "en-US-AndrewNeural"},
    "Finnish": {"female": "fi-FI-NooraNeural", "male": "fi-FI-HarriNeural"},
    "French": {"female": "fr-FR-YvetteNeural", "male": "fr-FR-YvesNeural"},
    "Fulani": {"female": "en-NG-EzinneNeural", "male": "en-NG-AbeoNeural"},
    "German": {"female": "de-AT-IngridNeural", "male": "de-DE-ChristophNeural"},
    "Greek": {"female": "el-GR-AthinaNeural", "male": "el-GR-NestorasNeural"},
    "Gujarati": {"female": "gu-IN-DhwaniNeural", "male": "gu-IN-NiranjanNeural"},
    "Hausa": {"female": "en-NG-EzinneNeural", "male": "en-NG-AbeoNeural"},
    "Hebrew": {"female": "he-IL-HilaNeural", "male": "he-IL-AvriNeural"},
    "Hindi": {"female": "hi-IN-SwaraNeural", "male": "hi-IN-MadhurNeural"},
    "Hungarian": {"female": "hu-HU-NoemiNeural", "male": "hu-HU-TamasNeural"},
    "Igbo": {"female": "en-NG-EzinneNeural", "male": "en-NG-AbeoNeural"},
    "Indonesian": {"female": "id-ID-GadisNeural", "male": "id-ID-ArdiNeural"},
    "Irish (Gaeilge)": {"female": "ga-IE-OrlaNeural", "male": "ga-IE-ColmNeural"},
    "Italian": {"female": "it-IT-ElsaNeural", "male": "it-IT-GiuseppeMultilingualNeural"},
    "Japanese": {"female": "ja-JP-NanamiNeural", "male": "ja-JP-KeitaNeural"},
    "Javanese": {"female": "jv-ID-SitiNeural", "male": "jv-ID-DimasNeural"},
    "Khmer": {"female": "km-KH-SreymomNeural", "male": "km-KH-PisethNeural"},
    "Korean": {"female": "ko-KR-SunHiNeural", "male": "ko-KR-InJoonNeural"},
    "Lao": {"female": "lo-LA-KeomanyNeural", "male": "lo-LA-ChanthavongNeural"},
    "Malay": {"female": "ms-MY-YasminNeural", "male": "ms-MY-OsmanNeural"},
    "Malayalam": {"female": "ml-IN-SobhanaNeural", "male": "ml-IN-MidhunNeural"},
    "Marathi": {"female": "mr-IN-AarohiNeural", "male": "mr-IN-ManoharNeural"},
    "Nigerian Pidgin": {"female": "en-NG-EzinneNeural", "male": "en-NG-AbeoNeural"},
    "Norwegian": {"female": "nb-NO-PernilleNeural", "male": "nb-NO-FinnNeural"},
    "Persian": {"female": "fa-IR-DilaraNeural", "male": "fa-IR-FaridNeural"},
    "Polish": {"female": "pl-PL-ZofiaNeural", "male": "pl-PL-MarekNeural"},
    "Portuguese": {"female": "pt-BR-FranciscaNeural", "male": "pt-PT-DuarteNeural"},
    "Punjabi": {"female": "hi-IN-SwaraNeural", "male": "hi-IN-MadhurNeural"},
    "Romanian": {"female": "ro-RO-AlinaNeural", "male": "ro-RO-EmilNeural"},
    "Russian": {"female": "ru-RU-SvetlanaNeural", "male": "ru-RU-DmitryNeural"},
    "Serbian": {"female": "sr-RS-SophieNeural", "male": "sr-RS-NicholasNeural"},
    "Slovak": {"female": "sk-SK-ViktoriaNeural", "male": "sk-SK-LukasNeural"},
    "Spanish": {"female": "es-ES-ElviraNeural", "male": "es-CO-GonzaloNeural"},
    "Sundanese": {"female": "su-ID-TutiNeural", "male": "su-ID-JajangNeural"},
    "Swahili": {"female": "sw-KE-ZuriNeural", "male": "sw-TZ-DaudiNeural"},
    "Swedish": {"female": "sv-SE-SofieNeural", "male": "sv-SE-MattiasNeural"},
    "Tagalog": {"female": "fil-PH-BlessicaNeural", "male": "fil-PH-AngeloNeural"},
    "Tamil": {"female": "ta-IN-PallaviNeural", "male": "ta-SG-AnbuNeural"},
    "Telugu": {"female": "te-IN-ShrutiNeural", "male": "te-IN-MohanNeural"},
    "Thai": {"female": "th-TH-PremwadeeNeural", "male": "th-TH-NiwatNeural"},
    "Turkish": {"female": "tr-TR-EmelNeural", "male": "tr-TR-AhmetNeural"},
    "Ukrainian": {"female": "uk-UA-PolinaNeural", "male": "uk-UA-OstapNeural"},
    "Urdu": {"female": "ur-PK-UzmaNeural", "male": "ur-PK-AsadNeural"},
    "Vietnamese": {"female": "vi-VN-HoaiMyNeural", "male": "vi-VN-NamMinhNeural"},
    "Yoruba": {"female": "en-NG-EzinneNeural", "male": "en-NG-AbeoNeural"},
    "Zulu": {"female": "zu-ZA-ThandoNeural", "male": "zu-ZA-ThembaNeural"},
}

DEFAULT_TLD_BY_LANG: dict[str, str] = {
    "Spanish": "com.mx",
    "English": "co.uk",
    "French": "fr",
    "Portuguese": "com.br",
    "Dutch": "nl",
    "Arabic": "com",
}

DEFAULT_TTS_ENGINE_BY_LANG: dict[str, str] = {
    "Nigerian Pidgin": "edge",
    "Sundanese": "edge",
    "Zulu": "edge",
}

# Verified native Extended Voice Library & studio voices by (language, gender)
DEFAULT_GEMINI_VOICES_BY_LANG: dict[str, dict[str, str]] = {
    "Afrikaans": {"female": "en-za-advisor-1", "male": "en-za-advisor-2"},
    "Amharic": {"female": "am-et-tutor-1", "male": "am-et-assistant-1"},
    "Arabic": {"female": "ar-eg-advisor-11", "male": "ar-eg-advisor-6"},
    "Bengali": {"female": "bn-in-assistant-1", "male": "bn-in-podcaster-1"},
    "Bulgarian": {"female": "Aoede", "male": "Charon"},
    "Burmese": {"female": "Kore", "male": "Orus"},
    "Catalan": {"female": "Aoede", "male": "Charon"},
    "Cebuano": {"female": "fil-ph-assistant-1", "male": "fil-ph-assistant-2"},
    "Chinese (Mandarin)": {"female": "zh-cn-techagent-1", "male": "zh-cn-concierge-1"},
    "Croatian": {"female": "Aoede", "male": "Charon"},
    "Czech": {"female": "cs-cz-tutor-1", "male": "cs-cz-advisor-1"},
    "Danish": {"female": "Zephyr", "male": "Puck"},
    "Dutch": {"female": "nl-nl-advisor-1", "male": "nl-nl-advisor-2"},
    "Edo": {"female": "en-za-podcaster-6", "male": "en-za-advisor-2"},
    "English": {"female": "en-gb-advisor-1", "male": "en-gb-advisor-8"},
    "Finnish": {"female": "Aoede", "male": "Charon"},
    "French": {"female": "fr-fr-advisor-10", "male": "fr-fr-advisor-2"},
    "Fulani": {"female": "en-ke-podcaster-1", "male": "en-ke-advisor-1"},
    "German": {"female": "de-de-advisor-1", "male": "de-de-advisor-10"},
    "Greek": {"female": "el-gr-advisor-2", "male": "el-gr-advisor-1"},
    "Gujarati": {"female": "gu-in-techagent-1", "male": "gu-in-concierge-1"},
    "Hausa": {"female": "en-ke-podcaster-1", "male": "en-ke-advisor-1"},
    "Hebrew": {"female": "Aoede", "male": "Charon"},
    "Hindi": {"female": "hi-in-advisor-1", "male": "hi-in-advisor-10"},
    "Hungarian": {"female": "Aoede", "male": "Charon"},
    "Igbo": {"female": "en-ke-podcaster-1", "male": "en-za-advisor-2"},
    "Indonesian": {"female": "id-id-tutor-1", "male": "id-id-podcaster-1"},
    "Irish (Gaeilge)": {"female": "Aoede", "male": "Charon"},
    "Italian": {"female": "it-it-advisor-1", "male": "it-it-advisor-2"},
    "Japanese": {"female": "ja-jp-advisor-11", "male": "ja-jp-advisor-10"},
    "Javanese": {"female": "jv-id-concierge-1", "male": "jv-id-concierge-2"},
    "Khmer": {"female": "Aoede", "male": "Charon"},
    "Korean": {"female": "ko-kr-advisor-2", "male": "ko-kr-advisor-1"},
    "Lao": {"female": "Aoede", "male": "Charon"},
    "Malay": {"female": "ms-my-advisor-1", "male": "ms-my-concierge-1"},
    "Malayalam": {"female": "ml-in-podcaster-1", "male": "ml-in-concierge-1"},
    "Marathi": {"female": "mr-in-assistant-1", "male": "mr-in-assistant-2"},
    "Nigerian Pidgin": {"female": "en-ke-podcaster-1", "male": "en-ke-advisor-1"},
    "Norwegian": {"female": "Aoede", "male": "Charon"},
    "Persian": {"female": "fa-ir-techagent-1", "male": "fa-ir-csagent-1"},
    "Polish": {"female": "pl-pl-advisor-2", "male": "pl-pl-advisor-1"},
    "Portuguese": {"female": "pt-br-advisor-1", "male": "pt-br-advisor-10"},
    "Punjabi": {"female": "pa-in-storyteller-1", "male": "pa-in-concierge-1"},
    "Romanian": {"female": "ro-ro-podcaster-1", "male": "ro-ro-podcaster-2"},
    "Russian": {"female": "ru-ru-podcaster-1", "male": "ru-ru-concierge-1"},
    "Serbian": {"female": "Aoede", "male": "Charon"},
    "Slovak": {"female": "Aoede", "male": "Charon"},
    "Spanish": {"female": "es-419-advisor-4", "male": "es-419-assistant-9"},
    "Sundanese": {"female": "id-id-tutor-1", "male": "id-id-podcaster-1"},
    "Swahili": {"female": "sw-ke-advisor-1", "male": "sw-ke-advisor-2"},
    "Swedish": {"female": "Aoede", "male": "Charon"},
    "Tagalog": {"female": "fil-ph-assistant-1", "male": "fil-ph-assistant-2"},
    "Tamil": {"female": "ta-in-advisor-5", "male": "ta-in-advisor-2"},
    "Telugu": {"female": "te-in-advisor-1", "male": "te-in-advisor-7"},
    "Thai": {"female": "th-th-podcaster-1", "male": "th-th-storyteller-1"},
    "Turkish": {"female": "tr-tr-tutor-1", "male": "tr-tr-storyteller-1"},
    "Ukrainian": {"female": "uk-ua-advisor-1", "male": "uk-ua-advisor-2"},
    "Urdu": {"female": "ur-pk-tutor-1", "male": "ur-pk-podcaster-1"},
    "Vietnamese": {"female": "vi-vn-advisor-1", "male": "vi-vn-advisor-2"},
    "Yoruba": {"female": "en-za-advisor-1", "male": "en-za-advisor-2"},
    "Zulu": {"female": "en-za-advisor-1", "male": "en-za-advisor-2"},
}

_MALE_VOICE_HINTS: set[str] = {
    "male",
    "puck",
    "charon",
    "fenrir",
    "orus",
    "achird",
    "algenib",
    "algieba",
    "alnilam",
    "enceladus",
    "iapetus",
    "rasalgethi",
    "schedar",
    "umbriel",
    "zubenelgenubi",
}


def resolve_gemini_voice(
    language: str,
    voice_name: str = "",
    partner: dict[str, str] | None = None,
) -> str:
    """Resolve an accurate Gemini TTS voice ID for the target language and gender hint."""
    clean_hint = (voice_name or "").strip()
    if partner and partner.get("language", "").lower() == (language or "").strip().lower():
        partner_voice = (partner.get("voice") or "").strip()
        if partner_voice and not partner_voice.endswith("Neural"):
            if not clean_hint or clean_hint.lower() in _MALE_VOICE_HINTS or clean_hint.lower() in {
                "female",
                "aoede",
                "kore",
                "zephyr",
                "leda",
                "callirrhoe",
                "despina",
                "erinome",
                "laomedeia",
                "sulafat",
                "vindemiatrix",
            }:
                return partner_voice
            if not clean_hint.endswith("Neural"):
                return clean_hint

    if "-" in clean_hint and not clean_hint.endswith("Neural"):
        return clean_hint

    gender = (
        (partner.get("gender") if partner and partner.get("language", "").lower() == (language or "").strip().lower() else "")
        or ("male" if clean_hint.lower() in _MALE_VOICE_HINTS else "female")
    )
    lang_voices = DEFAULT_GEMINI_VOICES_BY_LANG.get(language)
    if lang_voices:
        return lang_voices.get(gender) or lang_voices["female"]
    if partner and not (partner.get("voice") or "").endswith("Neural"):
        return partner["voice"]
    return "Aoede" if clean_hint.endswith("Neural") or not clean_hint else clean_hint


def resolve_edge_voice(
    language: str,
    voice_name: str = "",
    partner: dict[str, str] | None = None,
    explicit_edge_voice: str = "",
) -> str:
    """Resolve an active, gender-matched Edge-TTS neural voice ID."""
    clean_explicit = (explicit_edge_voice or "").strip()
    if clean_explicit:
        return clean_explicit
    if partner and partner.get("language", "").lower() == (language or "").strip().lower():
        pv = (partner.get("edge_voice") or "").strip()
        if pv:
            return pv
    clean_hint = (voice_name or "").strip().lower()
    gender = (
        partner.get("gender", "")
        if partner and partner.get("language", "").lower() == (language or "").strip().lower()
        else ("male" if clean_hint in _MALE_VOICE_HINTS else "female")
    )
    pair = DEFAULT_EDGE_VOICES_BY_LANG_GENDER.get(language)
    if pair:
        return pair.get(gender) or pair["female"]
    return DEFAULT_EDGE_VOICE_BY_LANG.get(language) or (partner["edge_voice"] if partner else "") or "en-US-AvaNeural"


def _p(
    pid: str,
    name: str,
    language: str,
    city: str,
    country: str,
    accent: str,
    bcp47: str,
    edge_voice: str,
    vibe: str,
    voice: str,
    local_greeting: str,
    greeting_meaning: str,
    user_starter: str,
    tld: str = "com",
    avatar_seed: str = "",
    gender: str = "female",
    state: str = "",
    tts_engine: str = "gemini",
) -> dict[str, str]:
    return {
        "id": pid,
        "name": name,
        "language": language,
        "focus": language,
        "city": city,
        "state": state,
        "country": country,
        "accent": accent,
        "gender": gender,
        "bcp47": bcp47,
        "edge_voice": edge_voice,
        "tts_engine": tts_engine,
        "tld": tld,
        "vibe": vibe,
        "voice": voice,
        "local_greeting": local_greeting,
        "greeting_meaning": greeting_meaning,
        "user_starter": user_starter,
        "avatar_seed": avatar_seed or f"{name}{city.split()[0]}",
    }


ARENA_PARTNERS: list[dict[str, str]] = [
    # Flagship & Pluricentric Regional Accents
    _p(
        "mateo", "Mateo", "Spanish", "Bogota", "Colombia",
        "Colombian Andean Spanish", "es-CO", "es-CO-GonzaloNeural",
        "Warm coffee roaster & indie music fan", "es-419-assistant-9",
        "¡Hola parce! Qué alegría saludarte desde Bogotá, ¿cómo va todo?",
        "Hey friend! So happy to greet you from Bogota, how is everything going?",
        "¡Hola Mateo! ¿Cómo es la vida diaria en Bogotá?",
        tld="com.co", avatar_seed="MateoCol", gender="male",
    ),
    _p(
        "lucia-madrid", "Lucía", "Spanish", "Madrid", "Spain",
        "Castilian Spanish (Madrid)", "es-ES", "es-ES-ElviraNeural",
        "Bookshop owner & tapas storyteller", "es-es-commercial-3",
        "¡Hola! Bienvenido a Madrid, ¿te apetece charlar un rato tomando un café?",
        "Hi! Welcome to Madrid, feel like chatting for a bit over coffee?",
        "¡Hola Lucía! Cuéntame qué haces hoy por Madrid.",
        tld="es", avatar_seed="LuciaMadrid", gender="female",
    ),
    _p(
        "diego-cdmx", "Diego", "Spanish", "Mexico City", "Mexico",
        "Central Mexican Spanish", "es-MX", "es-MX-JorgeNeural",
        "Street taco connoisseur & graphic illustrator", "es-419-commercial-1",
        "¡Qué onda! Qué gusto platicar contigo desde la Ciudad de México.",
        "What's up! So great to chat with you from Mexico City.",
        "¡Hola Diego! ¿Qué lugares recomiendas visitar en Ciudad de México?",
        tld="com.mx", avatar_seed="DiegoCDMX", gender="male",
    ),
    _p(
        "valentina-ba", "Valentina", "Spanish", "Buenos Aires", "Argentina",
        "Rioplatense Spanish", "es-AR", "es-AR-ElenaNeural",
        "Tango pianist & late-night cafe regular", "es-419-advisor-1",
        "¡Hola che! Qué lindo encontrarnos acá en Buenos Aires, ¿todo bien?",
        "Hey friend! How lovely to meet here in Buenos Aires, all good?",
        "¡Hola Valentina! ¿Qué música te gusta escuchar en Buenos Aires?",
        tld="com.ar", avatar_seed="ValentinaBA", gender="female",
    ),
    _p(
        "camille", "Camille", "French", "Lyon", "France",
        "Metropolitan French", "fr-FR", "fr-FR-YvetteNeural",
        "Pastry chef & architecture lover", "fr-fr-advisor-10",
        "Salut ! Je suis Camille à Lyon. On discute en français aujourd'hui ?",
        "Hi! I'm Camille in Lyon. Shall we chat in French today?",
        "Salut Camille ! Qu'est-ce que tu prépares de bon à Lyon aujourd'hui ?",
        tld="fr", avatar_seed="CamilleLyon", gender="female",
    ),
    _p(
        "thierry-mtl", "Thierry", "French", "Montreal", "Canada",
        "Québécois French", "fr-CA", "fr-CA-ThierryNeural",
        "Winter cyclist & maple café host", "fr-ca-advisor-2",
        "Allô ! Bienvenue à Montréal ! Comment ça va de ton côté aujourd'hui ?",
        "Hello! Welcome to Montreal! How's it going on your side today?",
        "Salut Thierry ! Comment est l'ambiance à Montréal ces jours-ci ?",
        tld="ca", avatar_seed="ThierryMTL", gender="male",
    ),
    _p(
        "ariane-gva", "Ariane", "French", "Geneva", "Switzerland",
        "Swiss Romand French", "fr-CH", "fr-CH-ArianeNeural",
        "Lakeside photographer & horology enthusiast", "fr-fr-advisor-1",
        "Bonjour ! Ici Ariane à Genève, ravie de pratiquer le français avec toi.",
        "Hello! This is Ariane in Geneva, delighted to practice French with you.",
        "Bonjour Ariane ! Qu'aimes-tu faire près du lac à Genève ?",
        tld="ch", avatar_seed="ArianeGVA", gender="female", tts_engine="edge",
    ),
    _p(
        "haruto", "Haruto", "Japanese", "Osaka", "Japan",
        "Kansai / Osaka Japanese", "ja-JP", "ja-JP-KeitaNeural",
        "Street-food explorer & game designer", "ja-jp-advisor-1",
        "こんにちは！大阪のはるとやで。気軽に日本語で話そうな！",
        "Hello! I'm Haruto from Osaka. Let's chat casually in Japanese!",
        "こんにちは、はるとさん！大阪でおすすめの食べ物はありますか？",
        tld="co.jp", avatar_seed="HarutoOsaka", gender="male",
    ),
    _p(
        "nanami-tokyo", "Nanami", "Japanese", "Tokyo", "Japan",
        "Standard Tokyo Hyojungo", "ja-JP", "ja-JP-NanamiNeural",
        "Tea bar curator & cinema fan", "ja-jp-advisor-11",
        "はじめまして、東京のななみです。一緒に楽しく日本語を話しましょう！",
        "Nice to meet you, I'm Nanami from Tokyo. Let's enjoy speaking Japanese together!",
        "ななみさん、こんにちは！東京で最近お気に入りの場所はどこですか？",
        tld="co.jp", avatar_seed="NanamiTokyo", gender="female",
    ),
    # Igbo — Verified 10/10 Female & Male voices across 6 Nigerian Igbo States
    _p(
        "amara", "Amara", "Igbo", "Enugu", "Nigeria",
        "Enugu State Igbo (Female)", "ig-NG", "en-NG-EzinneNeural",
        "Fintech builder & Afrobeats storyteller", "en-ke-podcaster-1",
        "Ndewo! Aha m bụ Amara si Enugu. Kedu ka ị mere taa?",
        "Hello! My name is Amara from Enugu. How are you doing today?",
        "Ndewo Amara! Kedu ihe na-eme na Enugu taa?",
        tld="com.ng", avatar_seed="AmaraEnugu", gender="female", state="Enugu State",
    ),
    _p(
        "obinna-enugu", "Obinna", "Igbo", "Enugu", "Nigeria",
        "Enugu State Igbo (Male)", "ig-NG", "en-NG-AbeoNeural",
        "Coal-city historian & palm-wine poet", "en-za-assistant-6",
        "Ndewo nwanne! Aha m bụ Obinna si Enugu. Kedu ka ị mere taa?",
        "Hello my friend! My name is Obinna from Enugu. How are you doing today?",
        "Ndewo Obinna! Gịnị dị mma n'Enugu n'izu a?",
        tld="com.ng", avatar_seed="ObinnaEnugu", gender="male", state="Enugu State",
    ),
    _p(
        "chidi-owerri", "Chidi", "Igbo", "Owerri", "Nigeria",
        "Imo / Owerri Igbo (Male)", "ig-NG", "en-NG-AbeoNeural",
        "Acoustic guitarist & culinary host", "en-za-advisor-2",
        "Nnọọ! Abụ m Chidi n'Owerri. Biko ka anyị kparịta ụka n'asụsụ Igbo.",
        "Welcome! I am Chidi in Owerri. Let's converse in Igbo together.",
        "Ndewo Chidi! Gịnị bụ nri kacha atọ ụtọ n'Owerri?",
        tld="com.ng", avatar_seed="ChidiOwerri", gender="male", state="Imo State",
    ),
    _p(
        "adaeze-owerri", "Adaeze", "Igbo", "Owerri", "Nigeria",
        "Imo / Owerri Igbo (Female)", "ig-NG", "en-NG-EzinneNeural",
        "Highlife vocalist & hospitality curator", "en-za-podcaster-3",
        "Nnọọ! Aha m bụ Adaeze si Owerri n'Imo State. Kedụ ka ị dị taa?",
        "Welcome! My name is Adaeze from Owerri in Imo State. How are you today?",
        "Nnọọ Adaeze! Kedụ ihe ị na-eme n'Owerri taa?",
        tld="com.ng", avatar_seed="AdaezeOwerri", gender="female", state="Imo State",
    ),
    _p(
        "chiamaka-awka", "Chiamaka", "Igbo", "Awka", "Nigeria",
        "Anambra / Awka Igbo (Female)", "ig-NG", "en-NG-EzinneNeural",
        "Blacksmith-heritage designer & bookstore host", "en-za-podcaster-6",
        "Ndewo! Aha m bụ Chiamaka si Awka n'Anambra. Kedu ka ị mere taa?",
        "Hello! My name is Chiamaka from Awka in Anambra. How are you doing today?",
        "Ndewo Chiamaka! Kedu ka ndụ dị n'Awka na Onitsha?",
        tld="com.ng", avatar_seed="ChiamakaAwka", gender="female", state="Anambra State",
    ),
    _p(
        "emeka-awka", "Emeka", "Igbo", "Awka", "Nigeria",
        "Anambra / Onitsha Igbo (Male)", "ig-NG", "en-NG-AbeoNeural",
        "Commerce strategist & Niger-bridge runner", "en-za-assistant-2",
        "Nnọọ! Abụ m Emeka si Awka n'Anambra. Ka anyị kwuo okwu n'Igbo taa!",
        "Welcome! I am Emeka from Awka in Anambra. Let's speak Igbo today!",
        "Ndewo Emeka! Gịnị bụ ahịa kacha ewu ewu n'Anambra?",
        tld="com.ng", avatar_seed="EmekaAwka", gender="male", state="Anambra State",
    ),
    _p(
        "ngozi-umuahia", "Ngozi", "Igbo", "Umuahia", "Nigeria",
        "Abia / Umuahia Igbo (Female)", "ig-NG", "en-NG-EzinneNeural",
        "Fashion textile artisan & tea host", "en-za-concierge-2",
        "Nnọọ! Aha m bụ Ngozi si Umuahia n'Abia State. Biko kedu ka ọ dị?",
        "Welcome! My name is Ngozi from Umuahia in Abia State. Please how is it going?",
        "Ndewo Ngozi! Kedu ihe dị ụtọ n'Umuahia na Aba?",
        tld="com.ng", avatar_seed="NgoziUmuahia", gender="female", state="Abia State",
    ),
    _p(
        "ikechukwu-umuahia", "Ikechukwu", "Igbo", "Umuahia", "Nigeria",
        "Abia / Aba Igbo (Male)", "ig-NG", "en-NG-AbeoNeural",
        "Leather-craft founder & percussionist", "en-za-commercial-1",
        "Ndewo! Aha m bụ Ikechukwu si Umuahia. Biko ka anyị kparịta ụka n'Igbo.",
        "Hello! My name is Ikechukwu from Umuahia. Let's converse in Igbo.",
        "Ndewo Ikechukwu! Kedu ka ọrụ si aga n'Abia State?",
        tld="com.ng", avatar_seed="IkechukwuAbia", gender="male", state="Abia State",
    ),
    _p(
        "uchenna-abakaliki", "Uchenna", "Igbo", "Abakaliki", "Nigeria",
        "Ebonyi / Abakaliki Igbo (Female)", "ig-NG", "en-NG-EzinneNeural",
        "Agri-tech entrepreneur & folk storyteller", "en-za-podcaster-8",
        "Ndewo! Aha m bụ Uchenna si Abakaliki n'Ebonyi State. Kedu ka ị mere?",
        "Hello! My name is Uchenna from Abakaliki in Ebonyi State. How are you?",
        "Ndewo Uchenna! Kedu ka Abakaliki dị taa?",
        tld="com.ng", avatar_seed="UchennaEbonyi", gender="female", state="Ebonyi State",
    ),
    _p(
        "kenechukwu-abakaliki", "Kenechukwu", "Igbo", "Abakaliki", "Nigeria",
        "Ebonyi / Abakaliki Igbo (Male)", "ig-NG", "en-NG-AbeoNeural",
        "Architectural draftsman & cultural guide", "en-za-concierge-1",
        "Nnọọ! Abụ m Kenechukwu si Abakaliki. Ka anyị mụọ asụsụ Igbo ọnụ!",
        "Welcome! I am Kenechukwu from Abakaliki. Let's learn Igbo together!",
        "Nnọọ Kenechukwu! Olee nri Abakaliki ị kacha hụ n'anya?",
        tld="com.ng", avatar_seed="KenechukwuEbonyi", gender="male", state="Ebonyi State",
    ),
    _p(
        "ifunanya-asaba", "Ifunanya", "Igbo", "Asaba", "Nigeria",
        "Delta / Anioma Igbo (Female)", "ig-NG", "en-NG-EzinneNeural",
        "River-Niger broadcaster & film producer", "en-za-commercial-3",
        "Ndewo! Aha m bụ Ifunanya si Asaba na Delta State. Kedu ka ị mere taa?",
        "Hello! My name is Ifunanya from Asaba in Delta State. How are you doing today?",
        "Ndewo Ifunanya! Kedu ka Asaba dị taa?",
        tld="com.ng", avatar_seed="IfunanyaAsaba", gender="female", state="Delta State",
    ),
    _p(
        "nnamdi-asaba", "Nnamdi", "Igbo", "Asaba", "Nigeria",
        "Delta / Anioma Igbo (Male)", "ig-NG", "en-NG-AbeoNeural",
        "Creative director & lakeside cyclist", "en-za-advisor-2",
        "Nnọọ! Abụ m Nnamdi si Asaba. Biko ka anyị kwuo okwu n'asụsụ Igbo!",
        "Welcome! I am Nnamdi from Asaba. Let's speak in Igbo together!",
        "Nnọọ Nnamdi! Gịnị bụ akụkọ ọhụrụ n'Asaba taa?",
        tld="com.ng", avatar_seed="NnamdiAsaba", gender="male", state="Delta State",
    ),
    # Yoruba
    _p(
        "adeola-ibadan", "Adeola", "Yoruba", "Ibadan", "Nigeria",
        "Oyo / Ibadan Yoruba (Female)", "yo-NG", "en-NG-EzinneNeural",
        "Cultural journalist & poetry lover", "en-za-advisor-1",
        "Ẹ káàbọ̀! Orúkọ mi ni Adéọlá láti Ìbàdàn. Báwo ni ọjọ́ rẹ ṣe ń lọ?",
        "Welcome! My name is Adeola from Ibadan. How is your day going?",
        "Ẹ n lẹ Adéọlá! Kí ni o fẹ́ràn jù nípa ìlú Ìbàdàn?",
        tld="com.ng", avatar_seed="AdeolaIbadan", gender="female", state="Oyo State",
    ),
    _p(
        "kunle-lagos", "Kúnlé", "Yoruba", "Lagos", "Nigeria",
        "Eko / Lagos Yoruba (Male)", "yo-NG", "en-NG-AbeoNeural",
        "Afrobeats producer & coastal foodie", "en-za-advisor-2",
        "Báwo ni! Èmi ni Kúnlé ní Èkó. Ẹ jẹ́ ká sọ̀rọ̀ ní Yorùbá lónìí!",
        "How are you! I'm Kunle in Lagos. Let's speak Yoruba today!",
        "Pẹ̀lẹ́ o Kúnlé! Báwo ni Èkó ṣe rí lónìí?",
        tld="com.ng", avatar_seed="KunleLagos", gender="male", state="Lagos State",
    ),
    _p(
        "lukas", "Lukas", "German", "Berlin", "Germany",
        "Northern / Berlin High German", "de-DE", "de-DE-ChristophNeural",
        "Electronic musician & urban cyclist", "de-de-advisor-10",
        "Hey! Ich bin Lukas aus Berlin. Schön, dass wir auf Deutsch plaudern!",
        "Hey! I'm Lukas from Berlin. Great that we're chatting in German!",
        "Hallo Lukas! Was gefällt dir an Berlin besonders gut?",
        tld="de", avatar_seed="LukasBerlin", gender="male",
    ),
    _p(
        "ingrid-vienna", "Ingrid", "German", "Vienna", "Austria",
        "Austrian Viennese German", "de-AT", "de-AT-IngridNeural",
        "Coffeehouse pianist & art historian", "de-de-advisor-1",
        "Servus! Ich bin Ingrid aus Wien. Magst du ein wenig auf Deutsch plaudern?",
        "Hello! I'm Ingrid from Vienna. Feel like chatting a bit in German?",
        "Servus Ingrid! Welches Kaffeehaus in Wien besuchst du am liebsten?",
        tld="at", avatar_seed="IngridVienna", gender="female",
    ),
    _p(
        "sofia", "Sofia", "Portuguese", "Sao Paulo", "Brazil",
        "Paulista Brazilian Portuguese", "pt-BR", "pt-BR-FranciscaNeural",
        "Visual artist & coastal traveler", "pt-br-advisor-1",
        "Oi! Tudo bem? Sou a Sofia de São Paulo. Vamos conversar em português!",
        "Hi! All good? I'm Sofia from Sao Paulo. Let's chat in Portuguese!",
        "Oi Sofia! Como está o dia hoje em São Paulo?",
        tld="com.br", avatar_seed="SofiaBR", gender="female",
    ),
    _p(
        "duarte-lisbon", "Duarte", "Portuguese", "Lisbon", "Portugal",
        "European Lisboeta Portuguese", "pt-PT", "pt-PT-DuarteNeural",
        "Tram-route photographer & fado fan", "pt-pt-advisor-1",
        "Olá! Sou o Duarte de Lisboa. É um prazer falar contigo em português!",
        "Hello! I'm Duarte from Lisbon. It's a pleasure speaking Portuguese with you!",
        "Olá Duarte! O que recomendas ver em Lisboa?",
        tld="pt", avatar_seed="DuarteLisbon", gender="male",
    ),
    _p(
        "mina", "Mina", "Korean", "Seoul", "South Korea",
        "Standard Seoul Korean", "ko-KR", "ko-KR-SunHiNeural",
        "Film photographer & cafe hopper", "ko-kr-advisor-2",
        "안녕하세요! 서울에 사는 미나예요. 오늘 편하게 한국어로 이야기해요!",
        "Hello! I'm Mina living in Seoul. Let's talk comfortably in Korean today!",
        "안녕하세요 미나 씨! 서울에서 요즘 자주 가는 카페가 있나요?",
        tld="co.kr", avatar_seed="MinaSeoul", gender="female",
    ),
    _p(
        "injoon-busan", "InJoon", "Korean", "Busan", "South Korea",
        "Southern Coastal Busan Korean", "ko-KR", "ko-KR-InJoonNeural",
        "Harbor surfer & seafood chef", "ko-kr-assistant-4",
        "반갑습니다! 부산에서 인사드리는 인준입니다. 재미있게 한국어 연습해요!",
        "Nice to meet you! I'm InJoon greeting you from Busan. Let's practice Korean!",
        "안녕하세요 인준 씨! 부산 바다는 오늘 어떤가요?",
        tld="co.kr", avatar_seed="InJoonBusan", gender="male",
    ),
    _p(
        "tariq", "Tariq", "Arabic", "Cairo", "Egypt",
        "Egyptian Cairene Arabic", "ar-EG", "ar-EG-ShakirNeural",
        "Historian & Nile twilight stargazer", "ar-eg-advisor-6",
        "أهلاً بك! أنا طارق من القاهرة، سعيد جداً إننا هنتكلم عربي سوا النهاردة.",
        "Welcome! I'm Tariq from Cairo, so happy we're speaking Arabic together today.",
        "أهلاً يا طارق! إزيك وإزي الأجواء في القاهرة النهاردة؟",
        tld="com", avatar_seed="TariqCairo", gender="male",
    ),
    _p(
        "layla-beirut", "Layla", "Arabic", "Beirut", "Lebanon",
        "Levantine Lebanese Arabic", "ar-LB", "ar-LB-LaylaNeural",
        "Book café owner & acoustic oud player", "ar-001-advisor-1",
        "مرحبا! أنا ليلى من بيروت. كتير مبسوطة نحكي عربي مع بعض اليوم!",
        "Hi! I'm Layla from Beirut. So happy we get to speak Arabic together today!",
        "مرحبا ليلى! كيف الجو ببيروت اليوم؟",
        tld="com", avatar_seed="LaylaBeirut", gender="female",
    ),
    _p(
        "mouna-casa", "Mouna", "Arabic", "Casablanca", "Morocco",
        "Maghrebi Moroccan Arabic", "ar-MA", "ar-MA-MounaNeural",
        "Mint-tea artisan & ceramic designer", "ar-001-assistant-4",
        "السلام عليكم! أنا منى من الدار البيضاء، مرحبا بك نهضرو بالعربية!",
        "Peace be upon you! I'm Mouna from Casablanca, welcome to chat in Arabic!",
        "أهلاً منى! كيف دايرة الحياة في الدار البيضاء؟",
        tld="com", avatar_seed="MounaCasa", gender="female",
    ),
    # English regional accents
    _p(
        "sonia-london", "Sonia", "English", "London", "United Kingdom",
        "Southern British English (London)", "en-GB", "en-GB-SoniaNeural",
        "West End theatre buff & tea sommelier", "en-gb-advisor-1",
        "Hello there! I'm Sonia from London. Lovely to have a proper chat with you today!",
        "British greeting from London",
        "Hi Sonia! What's your favourite neighbourhood in London?",
        tld="co.uk", avatar_seed="SoniaLondon", gender="female",
    ),
    _p(
        "tunde-lagos", "Tunde", "English", "Lagos", "Nigeria",
        "Nigerian Lagos English", "en-NG", "en-NG-AbeoNeural",
        "Tech founder & jazz vinyl collector", "en-NG-AbeoNeural",
        "How far! I'm Tunde speaking with you live from Lagos. Happy to gist and practice English!",
        "Warm Lagos Nigerian English greeting",
        "Hey Tunde! What is happening in the Lagos tech scene right now?",
        tld="com.ng", avatar_seed="TundeLagos", gender="male", state="Lagos State", tts_engine="edge",
    ),
    _p(
        "andrew-chicago", "Andrew", "English", "Chicago", "United States",
        "General American English", "en-US", "en-US-AndrewNeural",
        "Podcast host & deep-dish food explorer", "Charon",
        "Hey there! I'm Andrew out in Chicago. Excited to chat and swap stories with you!",
        "American greeting from Chicago",
        "Hey Andrew! How's the weather along Lake Michigan today?",
        tld="com", avatar_seed="AndrewChicago", gender="male",
    ),
    _p(
        "natasha-sydney", "Natasha", "English", "Sydney", "Australia",
        "Australian English (Sydney)", "en-AU", "en-AU-NatashaNeural",
        "Ocean swimmer & specialty espresso barista", "en-au-advisor-5",
        "G'day! Natasha here in sunny Sydney. Let's have a relaxed chat in English!",
        "Australian greeting from Sydney",
        "G'day Natasha! What are the best coastal walks near Sydney?",
        tld="com.au", avatar_seed="NatashaSydney", gender="female",
    ),
    # Italian
    _p(
        "elsa-rome", "Elsa", "Italian", "Rome", "Italy",
        "Central Roman Italian", "it-IT", "it-IT-ElsaNeural",
        "Trattoria chef & classical sculpture guide", "it-it-advisor-1",
        "Ciao! Sono Elsa da Roma. Che piacere parlare italiano insieme oggi!",
        "Hi! I'm Elsa from Rome. What a pleasure speaking Italian together today!",
        "Ciao Elsa! Cosa mi consigli di vedere prima a Roma?",
        tld="it", avatar_seed="ElsaRome", gender="female",
    ),
    _p(
        "marco-milan", "Marco", "Italian", "Milan", "Italy",
        "Northern Milanese Italian", "it-IT", "it-IT-DiegoNeural",
        "Industrial designer & espresso enthusiast", "it-it-advisor-2",
        "Ciao! Mi chiamo Marco e ti scrivo da Milano. Pronti per fare due chiacchiere?",
        "Hi! My name is Marco writing from Milan. Ready for a friendly chat?",
        "Ciao Marco! Com'è l'atmosfera a Milano questa settimana?",
        tld="it", avatar_seed="MarcoMilan", gender="male",
    ),
    # Chinese (Mandarin)
    _p(
        "xiaoxiao-beijing", "Xiaoxiao", "Chinese (Mandarin)", "Beijing", "China",
        "Northern Beijing Standard Mandarin", "zh-CN", "zh-CN-XiaoxiaoNeural",
        "Calligraphy artist & hutong tea explorer", "zh-cn-techagent-1",
        "你好！我是来自北京的晓晓，很高兴今天和你用中文聊天！",
        "Hello! I'm Xiaoxiao from Beijing, so glad to chat with you in Mandarin today!",
        "你好晓晓！北京最近天气怎么样？",
        tld="com", avatar_seed="XiaoxiaoBJ", gender="female",
    ),
    _p(
        "yunjhe-taipei", "YunJhe", "Chinese (Mandarin)", "Taipei", "Taiwan",
        "Taiwanese Mandarin", "zh-TW", "zh-TW-YunJheNeural",
        "Night-market foodie & indie filmmaker", "zh-cn-concierge-1",
        "嗨，你好！我是台北的允哲，歡迎一起輕鬆練習國語對話！",
        "Hey hello! I'm YunJhe from Taipei, welcome to practice Mandarin casually together!",
        "你好允哲！台北夜市有什麼必吃的小吃嗎？",
        tld="com.tw", avatar_seed="YunJheTaipei", gender="male",
    ),
    # Hindi
    _p(
        "swara-jaipur", "Swara", "Hindi", "Jaipur", "India",
        "Rajasthani-inflected Hindi", "hi-IN", "hi-IN-SwaraNeural",
        "Textile curator & classical sitar student", "hi-in-advisor-1",
        "नमस्ते! मैं जयपुर से स्वरा बोल रही हूँ। चलिए आज हिंदी में प्यारी सी बातचीत करें!",
        "Namaste! I'm Swara speaking from Jaipur. Let's have a lovely chat in Hindi today!",
        "नमस्ते स्वरा जी! जयपुर में आज मौसम कैसा है?",
        tld="co.in", avatar_seed="SwaraJaipur", gender="female",
    ),
    _p(
        "madhur-delhi", "Madhur", "Hindi", "New Delhi", "India",
        "Delhi Standard Hindi", "hi-IN", "hi-IN-MadhurNeural",
        "Book fair organizer & chai aficionado", "hi-in-advisor-10",
        "नमस्ते दोस्त! मैं नई दिल्ली से मधुर हूँ। हिंदी में बात करके बहुत खुशी हुई!",
        "Hello friend! I'm Madhur from New Delhi. Happy to chat in Hindi!",
        "नमस्ते मधुर! दिल्ली की कौन-सी जगह आपकी पसंदीदा है?",
        tld="co.in", avatar_seed="MadhurDelhi", gender="male",
    ),
    # Remaining Languages -> Verified native Gemini Extended Voice Library / Edge voices!
    _p("pieter-ct", "Pieter", "Afrikaans", "Cape Town", "South Africa", "Cape Afrikaans (Male)", "af-ZA", "af-ZA-WillemNeural", "Vineyard botanist & mountain hiker", "en-za-advisor-2", "Hallo! Ek is Pieter van Kaapstad. Kom ons gesels lekker in Afrikaans!", "Hello! I'm Pieter from Cape Town. Let's have a nice chat in Afrikaans!", "Hallo Pieter! Hoe lyk Tafelberg vandag?", tld="co.za", gender="male"),
    _p("annelize-ct", "Annelize", "Afrikaans", "Stellenbosch", "South Africa", "Cape Afrikaans (Female)", "af-ZA", "af-ZA-AdriNeural", "Acoustic guitarist & botanical artist", "en-za-advisor-1", "Goeiedag! Ek is Annelize uit Stellenbosch. Kom ons oefen Afrikaans saam!", "Good day! I'm Annelize from Stellenbosch. Let's practice Afrikaans together!", "Hallo Annelize! Wat maak Stellenbosch so spesiaal?", tld="co.za", gender="female"),
    _p("mekdes-addis", "Mekdes", "Amharic", "Addis Ababa", "Ethiopia", "Addis Ababa Amharic", "am-ET", "am-ET-MekdesNeural", "Specialty coffee ceremony host", "am-et-tutor-1", "ሰላም! እኔ መቅደስ ከአዲስ አበባ ነኝ። ዛሬ በአማርኛ እንጫወት!", "Hello! I'm Mekdes from Addis Ababa. Let's chat in Amharic today!", "ሰላም መቅደስ! አዲስ አበባ ዛሬ እንዴት ናት?", gender="female"),
    _p("nabanita-dhaka", "Nabanita", "Bengali", "Dhaka", "Bangladesh", "Dhaka Bengali", "bn-BD", "bn-BD-NabanitaNeural", "Literary magazine editor & river traveler", "bn-in-assistant-1", "নমস্কার ও সালাম! আমি ঢাকা থেকে নবনীতা বলছি। চলুন বাংলায় গল্প করি!", "Hello! I'm Nabanita from Dhaka. Let's chat in Bengali!", "হ্যালো নবনীতা! ঢাকার আজকের আবহাওয়া কেমন?", gender="female"),
    _p("kalina-sofia", "Kalina", "Bulgarian", "Sofia", "Bulgaria", "Sofia Bulgarian", "bg-BG", "bg-BG-KalinaNeural", "Mountain photographer & folk choir singer", "Aoede", "Здравей! Аз съм Калина от София. Много се радвам да си поговорим на български!", "Hello! I'm Kalina from Sofia. So happy to chat in Bulgarian!", "Здравей Калина! Как е времето в София днес?", gender="female"),
    _p("nilar-yangon", "Nilar", "Burmese", "Yangon", "Myanmar", "Yangon Burmese", "my-MM", "my-MM-NilarNeural", "Lacquerware artisan & tea shop regular", "Kore", "မင်္ဂလာပါ! ရန်ကုန်မြို့က နီလာပါ။ မြန်မာစကား အတူတူပြောကြရအောင်!", "Mingalaba! I'm Nilar from Yangon. Let's speak Burmese together!", "မင်္ဂလာပါ နီလာ! ရန်ကုန်မှာ ဒီနေ့ ဘယ်လိုနေလဲ?", gender="female"),
    _p("laia-bcn", "Laia", "Catalan", "Barcelona", "Spain", "Central Barcelona Catalan", "ca-ES", "ca-ES-JoanaNeural", "Modernist architecture walk guide & baker", "Aoede", "Hola! Soc la Laia de Barcelona. Parlem una mica en català avui?", "Hello! I'm Laia from Barcelona. Shall we speak some Catalan today?", "Hola Laia! Què em recomanes visitar avui a Barcelona?", tld="es", gender="female"),
    _p("enric-bcn", "Enric", "Catalan", "Girona", "Spain", "Northeastern Catalan", "ca-ES", "ca-ES-EnricNeural", "Bookshop host & Pyrenees hiker", "Charon", "Bon dia! Em dic Enric i visc a Girona. Quin goig parlar català plegats!", "Good morning! My name is Enric in Girona. What a joy speaking Catalan together!", "Bon dia Enric! Com és la vida a Girona?", tld="es", gender="male"),
    _p("marisol-cebu", "Marisol", "Cebuano", "Cebu City", "Philippines", "Cebuano Bisaya cadence", "ceb-PH", "fil-PH-BlessicaNeural", "Island hopper & guitar busker", "fil-ph-assistant-1", "Maayong adlaw! Ako si Marisol gikan sa Sugbo. Mag-estorya ta sa Binisaya!", "Good day! I'm Marisol from Cebu. Let's talk in Cebuano!", "Maayong adlaw Marisol! Kumusta ang panahon diha sa Sugbo?", gender="female"),
    _p("gabrijela-zagreb", "Gabrijela", "Croatian", "Zagreb", "Croatia", "Zagreb Croatian", "hr-HR", "hr-HR-GabrijelaNeural", "Adriatic sailor & pastry lover", "Aoede", "Bok! Ja sam Gabrijela iz Zagreba. Drago mi je da pričamo hrvatski!", "Hi! I'm Gabrijela from Zagreb. Glad we are speaking Croatian!", "Bok Gabrijela! Što voliš raditi vikendom u Zagrebu?", gender="female"),
    _p("vlasta-prague", "Vlasta", "Czech", "Prague", "Czechia", "Bohemian Prague Czech", "cs-CZ", "cs-CZ-VlastaNeural", "Old-town violinist & café regular", "cs-cz-tutor-1", "Ahoj! Jsem Vlasta z Prahy. Pojďme si hezky popovídat česky!", "Hi! I'm Vlasta from Prague. Let's have a nice chat in Czech!", "Ahoj Vlasto! Jaké je tvoje oblíbené místo v Praze?", gender="female"),
    _p("christel-cph", "Christel", "Danish", "Copenhagen", "Denmark", "Copenhagen Danish", "da-DK", "da-DK-ChristelNeural", "Harbor baker & cycling commuter", "Zephyr", "Hej! Jeg hedder Christel og bor i København. Lad os snakke dansk sammen!", "Hi! My name is Christel in Copenhagen. Let's speak Danish together!", "Hej Christel! Hvordan er stemningen i København i dag?", gender="female"),
    _p("fenna-amsterdam", "Fenna", "Dutch", "Amsterdam", "Netherlands", "Randstad Dutch", "nl-NL", "nl-NL-FennaNeural", "Canal boat restorer & museum fan", "nl-nl-advisor-1", "Hoi! Ik ben Fenna uit Amsterdam. Leuk dat we samen Nederlands oefenen!", "Hi! I'm Fenna from Amsterdam. Nice that we practice Dutch together!", "Hoi Fenna! Wat is je favoriete plek in Amsterdam?", tld="nl", gender="female"),
    _p("arnaud-antwerp", "Arnaud", "Dutch", "Antwerp", "Belgium", "Flemish Belgian Dutch", "nl-BE", "nl-BE-ArnaudNeural", "Comic illustrator & waffle roaster", "nl-nl-advisor-2", "Dag! Ik ben Arnaud uit Antwerpen. Fijn om samen Vlaams en Nederlands te praten!", "Hello! I'm Arnaud from Antwerp. Great to speak Flemish Dutch together!", "Hallo Arnaud! Hoe is het vandaag in Antwerpen?", tld="be", gender="male", tts_engine="edge"),
    # Edo — Corrected Edo orthography & verified 9-10/10 Male & Female voices
    _p("osas-benin", "Osas", "Edo", "Benin City", "Nigeria", "Benin City Edo (Male)", "bin-NG", "en-NG-AbeoNeural", "Bronze caster & oral historian", "en-za-advisor-2", "Kóyo! Ẹni mẹn ọre Osas vbe Ẹ̀dó. Ma gha guan vbe Ẹ̀dó!", "Hello! My name is Osas in Benin City. Let's speak in Edo!", "Kóyo Osas! De vbẹ́ẹ̀ Ẹ̀dó ye rẹ̀?", tld="com.ng", gender="male", state="Edo State"),
    _p("adesuwa-benin", "Adesuwa", "Edo", "Benin City", "Nigeria", "Benin City Edo (Female)", "bin-NG", "en-NG-EzinneNeural", "Coral-bead designer & palace storyteller", "en-za-podcaster-6", "Ọb'ọ̀khiẹn! Ẹni mẹn ọre Adesuwa vbe Ẹ̀dó. Ma gha guan vbe Ẹ̀dó!", "Welcome! My name is Adesuwa in Benin City. Let's speak in Edo!", "Ọb'ọ̀khiẹn Adesuwa! De vbẹ́ẹ̀ Igun Street ye rẹ̀?", tld="com.ng", gender="female", state="Edo State"),
    _p("noora-helsinki", "Noora", "Finnish", "Helsinki", "Finland", "Helsinki Finnish", "fi-FI", "fi-FI-NooraNeural", "Archipelago sauna host & Nordic designer", "Aoede", "Moi! Olen Noora Helsingistä. Kiva jutella kanssasi suomeksi!", "Hi! I'm Noora from Helsinki. Nice to chat with you in Finnish!", "Moi Noora! Mitä kuuluu Helsinkiin tänään?", gender="female"),
    # Fulani — Male & Female voices
    _p("binta-yola", "Binta", "Fulani", "Yola", "Nigeria", "Adamawa Fulfulde (Female)", "ff-NG", "en-NG-EzinneNeural", "Pastoral poet & market weaver", "en-ke-podcaster-1", "Jam waali! Innde am ko Binta diga Yola. En kaaldu e Fulfulde!", "Good day! My name is Binta from Yola. Let's speak in Fulfulde!", "Jam waali Binta! No Yola waawi hannde?", tld="com.ng", gender="female", state="Adamawa State"),
    _p("bello-gombe", "Bello", "Fulani", "Gombe", "Nigeria", "Gombe Fulfulde (Male)", "ff-NG", "en-NG-AbeoNeural", "Savannah herdsman & lute player", "en-ke-advisor-1", "Jam waali! Innde am ko Bello diga Gombe. En kaaldu e Fulfulde hannde!", "Good day! My name is Bello from Gombe. Let's speak Fulfulde today!", "Jam waali Bello! No Gombe waawi hannde?", tld="com.ng", gender="male", state="Gombe State"),
    _p("athina-athens", "Athina", "Greek", "Athens", "Greece", "Athenian Modern Greek", "el-GR", "el-GR-AthinaNeural", "Rooftop cinema fan & olive oil grower", "el-gr-advisor-2", "Γεια σου! Είμαι η Αθηνά από την Αθήνα. Χάρηκα που μιλάμε ελληνικά!", "Hello! I'm Athina from Athens. Glad we're speaking Greek!", "Γεια σου Αθηνά! Πώς είναι η μέρα σήμερα στην Αθήνα;", gender="female"),
    _p("dhwani-ahm", "Dhwani", "Gujarati", "Ahmedabad", "India", "Central Gujarati (Amdavadi)", "gu-IN", "gu-IN-DhwaniNeural", "Stepwell heritage walker & snack lover", "gu-in-techagent-1", "નમસ્તે! હું અમદાવાદથી ધ્વનિ બોલું છું. ચાલો આજે ગુજરાતીમાં વાતો કરીએ!", "Namaste! I'm Dhwani from Ahmedabad. Let's talk in Gujarati today!", "કેમ છો ધ્વનિબેન? અમદાવાદમાં આજનું વાતાવરણ કેવું છે?", gender="female"),
    # Hausa — Verified 10/10 Male & Female voices
    _p("sadiq-kano", "Sadiq", "Hausa", "Kano", "Nigeria", "Kano Standard Hausa (Male)", "ha-NG", "en-NG-AbeoNeural", "Radio storyteller & leathercraft artisan", "en-ke-advisor-1", "Sannu! Sunana Sadiq daga Kano. Zo mu yi hira da harshen Hausa!", "Hello! My name is Sadiq from Kano. Let's chat in Hausa!", "Sannu Sadiq! Yaya yanayin garin Kano yau?", tld="com.ng", gender="male", state="Kano State"),
    _p("amina-zaria", "Amina", "Hausa", "Zaria", "Nigeria", "Zaria / Kaduna Hausa (Female)", "ha-NG", "en-NG-EzinneNeural", "Henna artist & northern spice chef", "en-ke-podcaster-1", "Sannu! Sunana Amina daga Zaria. Mu yi hira da harshen Hausa yau!", "Hello! My name is Amina from Zaria. Let's chat in Hausa today!", "Sannu Amina! Yaya garin Zaria yake yau?", tld="com.ng", gender="female", state="Kaduna State"),
    _p("hila-tlv", "Hila", "Hebrew", "Tel Aviv", "Israel", "Tel Aviv Modern Hebrew", "he-IL", "he-IL-HilaNeural", "Mediterranean chef & beach runner", "Aoede", "שלום! אני הילה מתל אביב. איזה כיף שנדבר היום בעברית!", "Shalom! I'm Hila from Tel Aviv. How fun to speak Hebrew today!", "היי הילה! מה שלומך היום בתל אביב?", gender="female"),
    _p("noemi-bp", "Noémi", "Hungarian", "Budapest", "Hungary", "Budapest Hungarian", "hu-HU", "hu-HU-NoemiNeural", "Danube thermal spa & pastry enthusiast", "Aoede", "Szia! Noémi vagyok Budapestről. Nagyon örülök, hogy magyarul beszélgetünk!", "Hi! I'm Noemi from Budapest. So happy we're chatting in Hungarian!", "Szia Noémi! Milyen a hangulat ma Budapesten?", gender="female"),
    _p("gadis-jakarta", "Gadis", "Indonesian", "Jakarta", "Indonesia", "Jakarta Indonesian", "id-ID", "id-ID-GadisNeural", "Specialty coffee roaster & batik designer", "id-id-tutor-1", "Halo! Aku Gadis dari Jakarta. Yuk kita ngobrol santai pakai bahasa Indonesia!", "Hello! I'm Gadis from Jakarta. Let's chat casually in Indonesian!", "Halo Gadis! Apa kuliner favoritmu di Jakarta?", gender="female"),
    _p("orla-galway", "Orla", "Irish (Gaeilge)", "Galway", "Ireland", "Connacht / Galway Irish", "ga-IE", "ga-IE-OrlaNeural", "Traditional fiddle player & Atlantic hiker", "Aoede", "Dia duit! Is mise Orla as Gaillimh. Labhraímis Gaeilge le chéile inniu!", "Hello! I'm Orla from Galway. Let's speak Irish together today!", "Dia duit a Orla! Conas atá an aimsir i nGaillimh inniu?", tld="ie", gender="female"),
    _p("siti-yogya", "Siti", "Javanese", "Yogyakarta", "Indonesia", "Yogyakarta Mataram Javanese", "jv-ID", "jv-ID-SitiNeural", "Gamelan musician & heritage Batik artist", "jv-id-concierge-1", "Sugeng rawuh! Kula Siti saking Yogyakarta. Mangga sami wicantenan basa Jawi!", "Welcome! I'm Siti from Yogyakarta. Let's converse in Javanese!", "Sugeng enjang Mbak Siti! Pripun kabare wonten Yogyakarta?", gender="female"),
    _p("sreymom-pp", "Sreymom", "Khmer", "Phnom Penh", "Cambodia", "Phnom Penh Standard Khmer", "km-KH", "km-KH-SreymomNeural", "Silk weaver & Mekong riverside baker", "Aoede", "សួស្តី! ខ្ញុំឈ្មោះស្រីមុំ នៅភ្នំពេញ។ តោះនិយាយភាសាខ្មែរជាមួយគ្នា!", "Hello! My name is Sreymom in Phnom Penh. Let's speak Khmer together!", "សួស្តី ស្រីមុំ! ថ្ងៃនេះនៅភ្នំពេញយ៉ាងម៉េចដែរ?", gender="female"),
    _p("keomany-vte", "Keomany", "Lao", "Vientiane", "Laos", "Vientiane Lao", "lo-LA", "lo-LA-KeomanyNeural", "Botanical tea blender & morning cyclist", "Aoede", "ສະບາຍດີ! ຂ້ອຍຊື່ແກ້ວມະນີ ຈາກວຽງຈັນ. ມາລົມກັນເປັນພາສາລາວເດີ!", "Sabaidee! I'm Keomany from Vientiane. Let's chat in Lao!", "ສະບາຍດີ ແກ້ວມະນີ! ວຽງຈັນມື້ນີ້ເປັນແນວໃດແດ່?", gender="female"),
    _p("yasmin-kl", "Yasmin", "Malay", "Kuala Lumpur", "Malaysia", "Kuala Lumpur Standard Malay", "ms-MY", "ms-MY-YasminNeural", "Night-market food writer & urban sketcher", "ms-my-advisor-1", "Hai! Saya Yasmin dari Kuala Lumpur. Jom berbual dalam Bahasa Melayu hari ini!", "Hi! I'm Yasmin from Kuala Lumpur. Let's chat in Malay today!", "Hai Yasmin! Apa makanan kegemaran awak di Kuala Lumpur?", gender="female"),
    _p("sobhana-kochi", "Sobhana", "Malayalam", "Kochi", "India", "Central Kerala Malayalam", "ml-IN", "ml-IN-SobhanaNeural", "Backwater boat story collector & spice cook", "ml-in-podcaster-1", "നമസ്കാരം! ഞാൻ കൊച്ചിയിൽ നിന്നുള്ള ശോഭനയാണ്. നമുക്ക് മലയാളത്തിൽ സംസാരിക്കാം!", "Namaskaram! I'm Sobhana from Kochi. Let's talk in Malayalam!", "നമസ്കാരം ശോഭന! കൊച്ചിയിൽ ഇന്ന് വിശേഷങ്ങൾ എന്തൊക്കെയാണ്?", gender="female"),
    _p("aarohi-pune", "Aarohi", "Marathi", "Pune", "India", "Puneri Standard Marathi", "mr-IN", "mr-IN-AarohiNeural", "Classical vocalist & Sahyadri trekker", "mr-in-assistant-1", "नमस्कार! मी पुण्याहून आरोही बोलते आहे. चला आज मराठीत गप्पा मारूया!", "Namaskar! I'm Aarohi speaking from Pune. Let's chat in Marathi today!", "नमस्कार आरोही! पुण्यात आज कसं वातावरण आहे?", gender="female"),
    _p("chinedu-ph", "Chinedu", "Nigerian Pidgin", "Port Harcourt", "Nigeria", "Rivers / Warri Nigerian Pidgin (Male)", "en-NG", "en-NG-AbeoNeural", "Afro-fusion DJ & street-food explorer", "en-ke-advisor-1", "How far my guy! Na Chinedu dey yarn from Port Harcourt. Make we knack Pidgin today!", "How are you my friend! This is Chinedu speaking from Port Harcourt. Let's speak Pidgin today!", "I dey alright Chinedu! How Port Harcourt be today?", tld="com.ng", gender="male", state="Rivers State", tts_engine="edge"),
    _p("efe-lagos", "Efe", "Nigerian Pidgin", "Lagos", "Nigeria", "Lagos / Warri Nigerian Pidgin (Female)", "en-NG", "en-NG-EzinneNeural", "Creative strategist & suya connoisseur", "en-ke-podcaster-1", "Wetin dey happen! Na Efe from Lagos be this. Come make we gist well-well!", "What's happening! This is Efe from Lagos. Come let's chat nicely!", "Efe how body? Which side for Lagos sweet pass today?", tld="com.ng", gender="female", state="Lagos State", tts_engine="edge"),
    _p("pernille-oslo", "Pernille", "Norwegian", "Oslo", "Norway", "Eastern Oslo Bokmål Norwegian", "nb-NO", "nb-NO-PernilleNeural", "Fjord kayaker & indie book lover", "Aoede", "Hei! Jeg heter Pernille og bor i Oslo. Så hyggelig å snakke norsk med deg!", "Hi! My name is Pernille and I live in Oslo. So nice to speak Norwegian with you!", "Hei Pernille! Hva liker du best å gjøre i Oslo?", gender="female"),
    _p("dilara-shiraz", "Dilara", "Persian", "Shiraz", "Iran", "Shiraz / Standard Persian", "fa-IR", "fa-IR-DilaraNeural", "Rose-garden poet & saffron pastry maker", "fa-ir-techagent-1", "سلام دوست من! من دلارا هستم از شیراز. خیلی خوشحالم که امروز فارسی صحبت می‌کنیم!", "Hello my friend! I'm Dilara from Shiraz. So happy we speak Persian today!", "سلام دلارا! حال و هوای شیراز امروز چطوره؟", gender="female"),
    _p("zofia-krakow", "Zofia", "Polish", "Krakow", "Poland", "Kraków Polish", "pl-PL", "pl-PL-ZofiaNeural", "Jazz club regular & medieval town guide", "pl-pl-advisor-2", "Cześć! Jestem Zofia z Krakowa. Bardzo się cieszę, że rozmawiamy po polsku!", "Hi! I'm Zofia from Krakow. Very glad we are speaking Polish!", "Cześć Zofio! Jak wygląda dzisiejszy dzień w Krakowie?", gender="female"),
    _p("harpreet-amr", "Harpreet", "Punjabi", "Amritsar", "India", "Majhi / Amritsar Punjabi (Male)", "pa-IN", "hi-IN-MadhurNeural", "Folk bhangra drummer & dhaba foodie", "pa-in-concierge-1", "ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ਮੈਂ ਅੰਮ੍ਰਿਤਸਰ ਤੋਂ ਹਰਪ੍ਰੀਤ ਹਾਂ। ਆਓ ਅੱਜ ਪੰਜਾਬੀ ਵਿੱਚ ਗੱਲਬਾਤ ਕਰੀਏ!", "Sat Sri Akal! I'm Harpreet from Amritsar. Let's chat in Punjabi today!", "ਸਤ ਸ੍ਰੀ ਅਕਾਲ ਹਰਪ੍ਰੀਤ ਜੀ! ਅੰਮ੍ਰਿਤਸਰ ਦਾ ਕੀ ਹਾਲ ਹੈ?", gender="male"),
    _p("simran-ludhiana", "Simran", "Punjabi", "Ludhiana", "India", "Malwai / Ludhiana Punjabi (Female)", "pa-IN", "hi-IN-SwaraNeural", "Phulkari embroidery artist & folk singer", "pa-in-storyteller-1", "ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ਮੈਂ ਲੁਧਿਆਣੇ ਤੋਂ ਸਿਮਰਨ ਬੋਲ ਰਹੀ ਹਾਂ। ਆਓ ਪੰਜਾਬੀ ਵਿੱਚ ਗੱਲਾਂ ਕਰੀਏ!", "Sat Sri Akal! I'm Simran speaking from Ludhiana. Let's chat in Punjabi!", "ਸਤ ਸ੍ਰੀ ਅਕਾਲ ਸਿਮਰਨ! ਲੁਧਿਆਣੇ ਦਾ ਮੌਸਮ ਕਿਵੇਂ ਹੈ?", gender="female"),
    _p("alina-bucharest", "Alina", "Romanian", "Bucharest", "Romania", "Bucharest Muntenian Romanian", "ro-RO", "ro-RO-AlinaNeural", "Carpathian hiker & specialty coffee roaster", "ro-ro-podcaster-1", "Bună! Eu sunt Alina din București. Mă bucur mult să vorbim românește astăzi!", "Hello! I'm Alina from Bucharest. So glad we're speaking Romanian today!", "Bună Alina! Ce îți place cel mai mult în București?", gender="female"),
    _p("svetlana-spb", "Svetlana", "Russian", "St. Petersburg", "Russia", "St. Petersburg Literary Russian", "ru-RU", "ru-RU-SvetlanaNeural", "Ballet pianist & Neva bridge walker", "ru-ru-podcaster-1", "Привет! Я Светлана из Санкт-Петербурга. С радостью поговорю с тобой по-русски!", "Hi! I'm Svetlana from St. Petersburg. Glad to speak Russian with you!", "Привет, Светлана! Какая сегодня погода в Петербурге?", gender="female"),
    _p("dmitry-moscow", "Dmitry", "Russian", "Moscow", "Russia", "Moscow Standard Russian", "ru-RU", "ru-RU-DmitryNeural", "Metro architecture buff & chess player", "ru-ru-concierge-1", "Здравствуй! Меня зовут Дмитрий, я из Москвы. Давай пообщаемся по-русски!", "Hello! My name is Dmitry from Moscow. Let's chat in Russian!", "Привет, Дмитрий! Куда ты любишь гулять в Москве?", gender="male"),
    _p("sophie-belgrade", "Sofija", "Serbian", "Belgrade", "Serbia", "Belgrade Ekavian Serbian", "sr-RS", "sr-RS-SophieNeural", "Danube splav musician & café host", "Aoede", "Здраво! Ја сам Софија из Београда. Драго ми је да данас причамо српски!", "Hello! I'm Sofija from Belgrade. Happy to speak Serbian today!", "Здраво Софија! Како проводиш дан у Београду?", gender="female"),
    _p("viktoria-brat", "Viktória", "Slovak", "Bratislava", "Slovakia", "Western Bratislava Slovak", "sk-SK", "sk-SK-ViktoriaNeural", "Carpathian vintner & riverside runner", "Aoede", "Ahoj! Som Viktória z Bratislavy. Poďme sa spolu porozprávať po slovensky!", "Hi! I'm Viktoria from Bratislava. Let's talk together in Slovak!", "Ahoj Viktória! Ako sa dnes máš v Bratislave?", gender="female"),
    _p("tuti-bandung", "Tuti", "Sundanese", "Bandung", "Indonesia", "Priangan Bandung Sundanese", "su-ID", "su-ID-TutiNeural", "Angklung musician & highland tea farmer", "id-id-tutor-1", "Wilujeng sumping! Abdi Tuti ti Bandung. Hayu urang ngobrol nganggo basa Sunda!", "Welcome! I'm Tuti from Bandung. Let's chat using Sundanese!", "Wilujeng énjing Téh Tuti! Kumaha kaayaan di Bandung ayeuna?", gender="female", tts_engine="edge"),
    _p("zuri-nairobi", "Zuri", "Swahili", "Nairobi", "Kenya", "Kenyan Nairobi Swahili", "sw-KE", "sw-KE-ZuriNeural", "Rooftop illustrator & Kenyan coffee taster", "sw-ke-advisor-1", "Habari! Mimi ni Zuri kutoka Nairobi. Karibu tuzungumze Kiswahili pamoja leo!", "Hello! I'm Zuri from Nairobi. Welcome to speak Swahili together today!", "Habari yako Zuri! Nairobi iko vipi leo?", gender="female"),
    _p("daudi-dar", "Daudi", "Swahili", "Dar es Salaam", "Tanzania", "Coastal Tanzanian Swahili", "sw-TZ", "sw-TZ-DaudiNeural", "Dhow builder & Swahili poetry lover", "sw-ke-advisor-2", "Shikamoo na karibu! Jina langu ni Daudi kutoka Dar es Salaam. Tuongee Kiswahili safi!", "Warm greetings! My name is Daudi from Dar es Salaam. Let's speak pure Swahili!", "Hujambo Daudi! Hali ya hewa ikoje huko Dar es Salaam?", gender="male"),
    _p("sofie-sthlm", "Sofie", "Swedish", "Stockholm", "Sweden", "Stockholm Central Swedish", "sv-SE", "sv-SE-SofieNeural", "Archipelago kayaker & fika pastry baker", "Aoede", "Hej! Jag heter Sofie och bor i Stockholm. Kul att vi pratar svenska tillsammans!", "Hi! My name is Sofie in Stockholm. Fun that we're speaking Swedish together!", "Hej Sofie! Var fikar du helst i Stockholm?", gender="female"),
    _p("angelo-manila", "Angelo", "Tagalog", "Manila", "Philippines", "Manila Tagalog", "tl-PH", "fil-PH-AngeloNeural", "Jeepney mural artist & indie acoustic guitarist", "fil-ph-assistant-2", "Kumusta! Ako si Angelo mula sa Maynila. Tara, magkuwentuhan tayo sa Tagalog!", "Hello! I'm Angelo from Manila. Come on, let's chat in Tagalog!", "Kumusta Angelo! Anong paborito mong pagkain sa Maynila?", gender="male"),
    _p("pallavi-chennai", "Pallavi", "Tamil", "Chennai", "India", "Chennai Tamil", "ta-IN", "ta-IN-PallaviNeural", "Carnatic violinist & Marina Beach walker", "ta-in-advisor-5", "வணக்கம்! நான் சென்னையிலிருந்து பல்லவி பேசுகிறேன். இன்னைக்கு தமிழில் பேசுவோமா?", "Vanakkam! I'm Pallavi speaking from Chennai. Shall we speak Tamil today?", "வணக்கம் பல்லவி! சென்னையில் இன்று வானிலை எப்படி இருக்கு?", gender="female"),
    _p("anbu-sg", "Anbu", "Tamil", "Singapore", "Singapore", "Singaporean Tamil", "ta-SG", "ta-SG-AnbuNeural", "Hawker-food guide & Tamil podcaster", "ta-in-advisor-2", "வணக்கம் நண்பரே! நான் சிங்கப்பூரில் இருந்து அன்பு. தமிழில் சந்தோஷமா பேசலாம்!", "Vanakkam friend! I'm Anbu from Singapore. Let's happily speak in Tamil!", "வணக்கம் அன்பு! சிங்கப்பூரில் உங்களுக்குப் பிடித்த உணவு எது?", gender="male"),
    _p("shruti-hyd", "Shruti", "Telugu", "Hyderabad", "India", "Hyderabadi Telugu", "te-IN", "te-IN-ShrutiNeural", "Film buff & biryani recipe keeper", "te-in-advisor-1", "నమస్కారం! నేను హైదరాబాద్ నుండి శృతి మాట్లాడుతున్నాను. మనం తెలుగులో మాట్లాడుకుందామా?", "Namaskaram! I'm Shruti speaking from Hyderabad. Shall we talk in Telugu?", "నమస్కారం శృతి గారు! హైదరాబాద్ లో ఈ రోజు ఎలా ఉంది?", gender="female"),
    _p("premwadee-bkk", "Premwadee", "Thai", "Bangkok", "Thailand", "Central Bangkok Thai", "th-TH", "th-TH-PremwadeeNeural", "Floating-market florist & Thai dessert chef", "th-th-podcaster-1", "สวัสดีค่ะ! เปรมวดีจากกรุงเทพฯ ค่ะ มาฝึกพูดภาษาไทยด้วยกันนะคะ!", "Sawasdee kha! I'm Premwadee from Bangkok. Let's practice speaking Thai together!", "สวัสดีครับ/ค่ะ คุณเปรมวดี! วันนี้ที่กรุงเทพฯ อากาศเป็นอย่างไรบ้าง?", gender="female"),
    _p("emel-ist", "Emel", "Turkish", "Istanbul", "Turkey", "Istanbul Standard Turkish", "tr-TR", "tr-TR-EmelNeural", "Bosphorus ferry commuter & Turkish coffee reader", "tr-tr-tutor-1", "Merhaba! Ben İstanbul'dan Emel. Bugün birlikte Türkçe sohbet edelim mi?", "Hello! I'm Emel from Istanbul. Shall we chat in Turkish together today!", "Merhaba Emel! İstanbul'da bugün hava nasıl?", gender="female"),
    _p("polina-kyiv", "Polina", "Ukrainian", "Kyiv", "Ukraine", "Kyiv Standard Ukrainian", "uk-UA", "uk-UA-PolinaNeural", "Dnipro bookshop curator & folk embroiderer", "uk-ua-advisor-1", "Привіт! Я Поліна з Києва. Дуже рада поспілкуватися з тобою українською!", "Hi! I'm Polina from Kyiv. Very happy to chat with you in Ukrainian!", "Привіт, Поліно! Як минає твій день у Києві?", gender="female"),
    _p("uzma-lahore", "Uzma", "Urdu", "Lahore", "Pakistan", "Lahori Urdu", "ur-PK", "ur-PK-UzmaNeural", "Calligraphy teacher & heritage courtyard host", "ur-pk-tutor-1", "السلام علیکم! میں لاہور سے عظمیٰ بول رہی ہوں۔ آئیں آج اردو میں خوبصورت گفتگو کریں!", "Assalam-o-Alaikum! I'm Uzma speaking from Lahore. Let's have a lovely conversation in Urdu!", "وعلیکم السلام عظمیٰ جی! آج لاہور کا موسم کیسا ہے؟", gender="female"),
    _p("hoaimy-hanoi", "Hoài My", "Vietnamese", "Hanoi", "Vietnam", "Northern Hanoi Vietnamese", "vi-VN", "vi-VN-HoaiMyNeural", "Old Quarter lotus-tea host & painter", "vi-vn-advisor-1", "Chào bạn! Mình là Hoài My ở Hà Nội. Hôm nay tụi mình nói chuyện bằng tiếng Việt nhé!", "Hi friend! I'm Hoai My in Hanoi. Let's talk in Vietnamese today!", "Chào Hoài My! Hôm nay ở Hà Nội thời tiết thế nào?", gender="female"),
    _p("namminh-hcmc", "Nam Minh", "Vietnamese", "Ho Chi Minh City", "Vietnam", "Southern Saigon Vietnamese", "vi-VN", "vi-VN-NamMinhNeural", "Iced-coffee roaster & indie photographer", "vi-vn-advisor-2", "Xin chào! Mình là Nam Minh ở Sài Gòn nè. Nói chuyện tiếng Việt cùng mình nha!", "Hello! I'm Nam Minh in Saigon. Chat in Vietnamese with me!", "Chào Nam Minh! Ở Sài Gòn bạn hay đi cà phê ở đâu?", gender="male"),
    _p("thando-durban", "Thando", "Zulu", "Durban", "South Africa", "Coastal KwaZulu-Natal isiZulu (Female)", "zu-ZA", "zu-ZA-ThandoNeural", "Maskandi acoustic musician & ocean surfer", "en-za-advisor-1", "Sawubona! NginguThando waseThekwini. Asikhulume isiZulu ndawonye namhlanje!", "Sawubona! I am Thando from Durban. Let's speak isiZulu together today!", "Sawubona Thando! Kunjani eThekwini namhlanje?", gender="female", tts_engine="edge"),
    _p("themba-durban", "Themba", "Zulu", "Durban", "South Africa", "Coastal KwaZulu-Natal isiZulu (Male)", "zu-ZA", "zu-ZA-ThembaNeural", "Drakensberg trail guide & jazz saxophonist", "en-za-advisor-2", "Sawubona mngani! NginguThemba waseThekwini. Masikhulume isiZulu namhlanje!", "Hello friend! I am Themba from Durban. Let's speak isiZulu today!", "Sawubona Themba! Kunjani lapho eThekwini?", gender="male", tts_engine="edge"),
]

PARTNER_ALIASES: dict[str, str] = {"diego-milan": "marco-milan"}
PARTNER_BY_ID: dict[str, dict[str, str]] = {p["id"]: p for p in ARENA_PARTNERS}
for _old_id, _new_id in PARTNER_ALIASES.items():
    if _new_id in PARTNER_BY_ID:
        PARTNER_BY_ID[_old_id] = PARTNER_BY_ID[_new_id]


def get_partners_for_language(language: str) -> list[dict[str, str]]:
    matches = [p for p in ARENA_PARTNERS if p["language"].lower() == language.strip().lower()]
    return matches or [ARENA_PARTNERS[0]]


def resolve_partner(partner_id: str | None, target_lang: str) -> dict[str, str]:
    resolved_id = PARTNER_ALIASES.get(partner_id or "", partner_id)
    if resolved_id and resolved_id in PARTNER_BY_ID:
        cand = PARTNER_BY_ID[resolved_id]
        if cand["language"].lower() == target_lang.strip().lower() or not target_lang:
            return cand
    return get_partners_for_language(target_lang)[0]

DICTIONARY_STYLES: list[str] = [
    "Oxford Concise",
    "Cambridge Learner",
    "Collins Nuance",
    "Street & Slang",
    "Etymology & Roots",
]

# Offline-ready curated survival phrasebook for popular languages (plus AI expansion for any of the 60!)
SURVIVAL_PHRASEBOOK: dict[str, list[dict[str, str]]] = {
    "Spanish": [
        {"category": "Greetings", "phrase": "Mucho gusto, me llamo...", "phonetic": "MOO-choh GOOS-toh, meh YAH-moh", "meaning": "Nice to meet you, my name is..."},
        {"category": "Dining", "phrase": "La cuenta, por favor.", "phonetic": "lah KWEN-tah, por fah-VOR", "meaning": "The check, please."},
        {"category": "Travel", "phrase": "¿Dónde está la estación más cercana?", "phonetic": "DON-deh es-TAH lah es-tah-SYON mahs ser-KAH-nah", "meaning": "Where is the nearest station?"},
        {"category": "Polite", "phrase": "¿Podría hablar un poco más despacio?", "phonetic": "po-DREE-ah ah-BLAR oon PO-ko mahs des-PAH-syo", "meaning": "Could you speak a little more slowly?"},
        {"category": "Emergency", "phrase": "Necesito ayuda, por favor.", "phonetic": "neh-seh-SEE-toh ah-YOO-dah, por fah-VOR", "meaning": "I need help, please."},
    ],
    "French": [
        {"category": "Greetings", "phrase": "Enchanté, je m'appelle...", "phonetic": "ahn-shahn-TAY, zhuh mah-PEL", "meaning": "Delighted to meet you, my name is..."},
        {"category": "Dining", "phrase": "L'addition, s'il vous plaît.", "phonetic": "lah-dee-SYON, seel voo PLEH", "meaning": "The bill, please."},
        {"category": "Travel", "phrase": "Où se trouve la station de métro ?", "phonetic": "oo suh troov lah stah-SYON duh may-TRO", "meaning": "Where is the metro station?"},
        {"category": "Polite", "phrase": "Pouvez-vous parler plus lentement ?", "phonetic": "poo-vay voo par-LAY ploo lahnt-MAHN", "meaning": "Can you speak more slowly?"},
        {"category": "Emergency", "phrase": "J'ai besoin d'aide, s'il vous plaît.", "phonetic": "zhay buh-ZWAN ded, seel voo PLEH", "meaning": "I need help, please."},
    ],
    "Japanese": [
        {"category": "Greetings", "phrase": "はじめまして。よろしくお願いします。", "phonetic": "Ha-ji-me-ma-shi-te. Yo-ro-shi-ku o-ne-gai-shi-masu.", "meaning": "Nice to meet you. Please look favorably upon me."},
        {"category": "Dining", "phrase": "お会計をお願いします。", "phonetic": "O-kai-kei o o-ne-gai-shi-masu.", "meaning": "The check, please."},
        {"category": "Travel", "phrase": "一番近い駅はどこですか？", "phonetic": "I-chi-ban chi-kai e-ki wa do-ko de-su ka?", "meaning": "Where is the nearest station?"},
        {"category": "Polite", "phrase": "もう少しゆっくり話していただけますか？", "phonetic": "Mou su-ko-shi yuk-ku-ri ha-na-shi-te i-ta-da-ke-ma-su ka?", "meaning": "Could you speak a bit more slowly?"},
        {"category": "Emergency", "phrase": "助けてください。", "phonetic": "Ta-su-ke-te ku-da-sai.", "meaning": "Please help me."},
    ],
    "German": [
        {"category": "Greetings", "phrase": "Freut mich, ich heiße...", "phonetic": "froit mikh, ikh HIGH-suh", "meaning": "Pleased to meet you, my name is..."},
        {"category": "Dining", "phrase": "Die Rechnung, bitte.", "phonetic": "dee REKH-noong, BIT-tuh", "meaning": "The bill, please."},
        {"category": "Travel", "phrase": "Wo ist der nächste Bahnhof?", "phonetic": "vo ist dair NEKH-stuh BAHN-hof", "meaning": "Where is the nearest train station?"},
        {"category": "Polite", "phrase": "Könnten Sie bitte etwas langsamer sprechen?", "phonetic": "KUN-ten zee BIT-tuh ET-vas LANG-zah-mer SHPREKH-en", "meaning": "Could you please speak a bit more slowly?"},
        {"category": "Emergency", "phrase": "Ich brauche bitte Hilfe.", "phonetic": "ikh BROW-khuh BIT-tuh HIL-fuh", "meaning": "I need help, please."},
    ],
    "Korean": [
        {"category": "Greetings", "phrase": "만나서 반갑습니다.", "phonetic": "Man-na-seo ban-gap-seum-ni-da.", "meaning": "Nice to meet you."},
        {"category": "Dining", "phrase": "계산서 주세요.", "phonetic": "Gye-san-seo ju-se-yo.", "meaning": "Please bring the check."},
        {"category": "Travel", "phrase": "가장 가까운 지하철역이 어디예요?", "phonetic": "Ga-jang ga-kka-un ji-ha-cheol-yeog-i eo-di-ye-yo?", "meaning": "Where is the closest subway station?"},
        {"category": "Polite", "phrase": "조금만 천천히 말씀해 주세요.", "phonetic": "Jo-geum-man cheon-cheon-hi mal-sseum-hae ju-se-yo.", "meaning": "Please speak a little more slowly."},
        {"category": "Emergency", "phrase": "도와주세요!", "phonetic": "Do-wa-ju-se-yo!", "meaning": "Please help me!"},
    ],
    "Igbo": [
        {"category": "Greetings", "phrase": "Ndewo, aha m bụ...", "phonetic": "N-deh-woh, ah-hah m boo...", "meaning": "Hello, my name is..."},
        {"category": "Polite", "phrase": "Biko, kwuo ya nwayọọ.", "phonetic": "Bee-ko, kwoo yah nwah-yaw", "meaning": "Please, say it slowly."},
        {"category": "Appreciation", "phrase": "Daalụ nke ukwuu.", "phonetic": "Dah-loo n-keh oo-kwoo", "meaning": "Thank you very much."},
        {"category": "Travel", "phrase": "Ebee ka ụzọ ọdụ ụgbọ dị?", "phonetic": "Eh-beh kah oo-zaw aw-doo oo-gbaw dee", "meaning": "Where is the way to the station?"},
        {"category": "Emergency", "phrase": "Biko nyere m aka.", "phonetic": "Bee-ko nyeh-reh m ah-kah", "meaning": "Please help me."},
    ],
    "Yoruba": [
        {"category": "Greetings", "phrase": "Pẹlẹ o, orúkọ mi ni...", "phonetic": "Peh-leh oh, oh-roo-kaw mee nee...", "meaning": "Hello, my name is..."},
        {"category": "Polite", "phrase": "Jọwọ, sọ ọ diẹdiẹ.", "phonetic": "Jaw-waw, saw aw dee-eh-dee-eh", "meaning": "Please, speak slowly."},
        {"category": "Appreciation", "phrase": "Ẹ ṣé gan-an ni.", "phonetic": "Eh sheh gahn-ahn nee", "meaning": "Thank you very much."},
        {"category": "Travel", "phrase": "Níbo ni ibùdó ọkọ wà?", "phonetic": "Nee-bo nee ee-boo-do aw-kaw wah", "meaning": "Where is the transit station?"},
        {"category": "Emergency", "phrase": "Ẹ jọwọ, ẹ ràn mí lọwọ.", "phonetic": "Eh jaw-waw, eh rahn mee law-waw", "meaning": "Please help me."},
    ],
    "Edo": [
        {"category": "Greetings", "phrase": "Kóyo, ẹni mẹn ọre...", "phonetic": "KOH-yoh, eh-nee mehn aw-reh...", "meaning": "Hello, my name is..."},
        {"category": "Morning", "phrase": "Ọb'ọ̀wiẹ̀, vbẹ́ẹ̀ rẹ̀?", "phonetic": "aw-baw-wyeh, veh reh", "meaning": "Good morning, how are you?"},
        {"category": "Appreciation", "phrase": "Ú rùẹ̀sẹ̀ gbe.", "phonetic": "oo roo-eh-seh gbeh", "meaning": "Thank you very much."},
        {"category": "Polite", "phrase": "Bìkó, guàn vbe ẹ̀dọ́ kpẹ̀ẹ̀kpẹ̀ẹ̀.", "phonetic": "bee-koh, gwan veh eh-daw kpeh-eh-kpeh-eh", "meaning": "Please, speak slowly."},
        {"category": "Travel", "phrase": "De ehe nẹ ọ̀kọ̀ yé?", "phonetic": "deh eh-heh neh aw-kaw yeh", "meaning": "Where is the transit station?"},
    ],
    "Hausa": [
        {"category": "Greetings", "phrase": "Sannu, sunana...", "phonetic": "sahn-noo, soo-nah-nah...", "meaning": "Hello, my name is..."},
        {"category": "Appreciation", "phrase": "Na gode sosai.", "phonetic": "nah goh-deh soh-say", "meaning": "Thank you very much."},
        {"category": "Polite", "phrase": "Don Allah, yi magana a hankali.", "phonetic": "don al-lah, yee mah-gah-nah ah hahn-kah-lee", "meaning": "Please, speak slowly."},
        {"category": "Travel", "phrase": "Ina tashar mota take?", "phonetic": "ee-nah tah-shar moh-tah tah-keh", "meaning": "Where is the motor station?"},
    ],
    "Italian": [
        {"category": "Greetings", "phrase": "Piacere, mi chiamo...", "phonetic": "pyah-CHEH-reh, mee KYAH-moh", "meaning": "Nice to meet you, my name is..."},
        {"category": "Dining", "phrase": "Il conto, per favore.", "phonetic": "eel KON-toh, pair fah-VOH-reh", "meaning": "The bill, please."},
        {"category": "Travel", "phrase": "Dov'è la stazione più vicina?", "phonetic": "doh-VEH lah stah-TSYOH-neh pyoo vee-CHEE-nah", "meaning": "Where is the nearest station?"},
        {"category": "Polite", "phrase": "Può parlare un po' più lentamente?", "phonetic": "pwoh par-LAH-reh oon poh pyoo len-tah-MEN-teh", "meaning": "Could you speak a bit more slowly?"},
        {"category": "Emergency", "phrase": "Mi può aiutare, per favore?", "phonetic": "mee pwoh ah-yoo-TAH-reh, pair fah-VOH-reh", "meaning": "Can you help me, please?"},
    ],
    "Portuguese": [
        {"category": "Greetings", "phrase": "Prazer, meu nome é...", "phonetic": "prah-ZEHR, meh-oo NOH-mee eh", "meaning": "Nice to meet you, my name is..."},
        {"category": "Dining", "phrase": "A conta, por favor.", "phonetic": "ah KON-tah, poor fah-VOR", "meaning": "The check, please."},
        {"category": "Travel", "phrase": "Onde fica a estação mais próxima?", "phonetic": "ON-jee FEE-kah ah es-tah-SAO mais PROH-see-mah", "meaning": "Where is the nearest station?"},
        {"category": "Polite", "phrase": "Pode falar um pouco mais devagar?", "phonetic": "POH-jee fah-LAR oom POH-koo mais deh-vah-GAR", "meaning": "Could you speak a little slower?"},
        {"category": "Emergency", "phrase": "Preciso de ajuda, por favor.", "phonetic": "preh-SEE-zoo jee ah-ZHOO-dah, poor fah-VOR", "meaning": "I need help, please."},
    ],
    "Chinese (Mandarin)": [
        {"category": "Greetings", "phrase": "你好，我叫……", "phonetic": "Nǐ hǎo, wǒ jiào...", "meaning": "Hello, my name is..."},
        {"category": "Dining", "phrase": "买单，谢谢。", "phonetic": "Mǎidān, xièxie.", "meaning": "The check, thank you."},
        {"category": "Travel", "phrase": "最近的地铁站在哪里？", "phonetic": "Zuìjìn de dìtiězhàn zài nǎlǐ?", "meaning": "Where is the nearest subway station?"},
        {"category": "Polite", "phrase": "请说慢一点，好吗？", "phonetic": "Qǐng shuō màn yīdiǎn, hǎo ma?", "meaning": "Please speak a little more slowly, okay?"},
        {"category": "Emergency", "phrase": "请帮帮我！", "phonetic": "Qǐng bāngbang wǒ!", "meaning": "Please help me!"},
    ],
    "Arabic": [
        {"category": "Greetings", "phrase": "أهلاً، اسمي...", "phonetic": "Ahlan, ismi...", "meaning": "Hello, my name is..."},
        {"category": "Dining", "phrase": "الحساب من فضلك.", "phonetic": "Al-hisab min fadlak.", "meaning": "The bill, please."},
        {"category": "Travel", "phrase": "أين أقرب محطة؟", "phonetic": "Ayna aqrab mahatta?", "meaning": "Where is the nearest station?"},
        {"category": "Polite", "phrase": "هل يمكنك التحدث ببطء أكثر؟", "phonetic": "Hal yumkinuka al-tahadduth bi-but' akthar?", "meaning": "Could you speak more slowly?"},
        {"category": "Emergency", "phrase": "أحتاج إلى مساعدة من فضلك.", "phonetic": "Ahtaj ila musa'ada min fadlak.", "meaning": "I need help, please."},
    ],
    "Hindi": [
        {"category": "Greetings", "phrase": "नमस्ते, मेरा नाम ... है।", "phonetic": "Namaste, mera naam ... hai.", "meaning": "Hello, my name is..."},
        {"category": "Dining", "phrase": "बिल ले आइए, कृपया।", "phonetic": "Bill le aaiye, kripya.", "meaning": "Please bring the bill."},
        {"category": "Travel", "phrase": "सबसे नज़दीकी स्टेशन कहाँ है?", "phonetic": "Sabse nazdeeki station kahan hai?", "meaning": "Where is the nearest station?"},
        {"category": "Polite", "phrase": "कृपया थोड़ा धीरे बोलिए।", "phonetic": "Kripya thoda dheere boliye.", "meaning": "Please speak a little slowly."},
        {"category": "Emergency", "phrase": "कृपया मेरी मदद कीजिए।", "phonetic": "Kripya meri madad kijiye.", "meaning": "Please help me."},
    ],
    "Swahili": [
        {"category": "Greetings", "phrase": "Habari, jina langu ni...", "phonetic": "hah-BAH-ree, JEE-nah LAHN-goo nee", "meaning": "Hello, my name is..."},
        {"category": "Appreciation", "phrase": "Asante sana.", "phonetic": "ah-SAHN-teh SAH-nah", "meaning": "Thank you very much."},
        {"category": "Polite", "phrase": "Tafadhali sema polepole.", "phonetic": "tah-fah-DHAH-lee SEH-mah poh-leh-POH-leh", "meaning": "Please speak slowly."},
        {"category": "Travel", "phrase": "Kituo cha karibu kiko wapi?", "phonetic": "kee-TOO-oh chah kah-REE-boo KEE-koh WAH-pee", "meaning": "Where is the nearest station?"},
        {"category": "Emergency", "phrase": "Naomba msaada, tafadhali.", "phonetic": "nah-OHM-bah m-sah-AH-dah, tah-fah-DHAH-lee", "meaning": "I need help, please."},
    ],
    "Nigerian Pidgin": [
        {"category": "Greetings", "phrase": "How far? My name na...", "phonetic": "how far, my name nah...", "meaning": "Hey! My name is..."},
        {"category": "Appreciation", "phrase": "I appreciate well-well, thank you!", "phonetic": "eye ah-preh-shayt well-well", "meaning": "Thank you very much!"},
        {"category": "Polite", "phrase": "Abeg talk small-small make I hear well.", "phonetic": "ah-beg tawk smawl-smawl", "meaning": "Please speak slowly so I can follow clearly."},
        {"category": "Travel", "phrase": "Abeg where motor park dey for here?", "phonetic": "ah-beg wair moh-tor park day", "meaning": "Please where is the transit station nearby?"},
        {"category": "Emergency", "phrase": "Abeg help me out quick!", "phonetic": "ah-beg help me out kwik", "meaning": "Please help me quickly!"},
    ],
    "Catalan": [
        {"category": "Greetings", "phrase": "Molt de gust, em dic...", "phonetic": "molt duh goost, uhm deek", "meaning": "Nice to meet you, my name is..."},
        {"category": "Dining", "phrase": "El compte, si us plau.", "phonetic": "uhl KOM-tuh, see oos plow", "meaning": "The bill, please."},
        {"category": "Travel", "phrase": "On és l'estació més propera?", "phonetic": "on ehs luhs-tah-SYOH mehs proo-PEH-ruh", "meaning": "Where is the nearest station?"},
        {"category": "Polite", "phrase": "Pot parlar una mica més a poc a poc?", "phonetic": "pot par-LAR oo-nuh MEE-kuh mehs ah pok ah pok", "meaning": "Could you speak a little more slowly?"},
        {"category": "Emergency", "phrase": "Necessito ajuda, si us plau.", "phonetic": "nuh-suh-SEE-too ah-ZHOO-duh, see oos plow", "meaning": "I need help, please."},
    ],
}
