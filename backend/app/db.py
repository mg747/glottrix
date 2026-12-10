"""SQLite persistence layer for Native Cadence."""

from __future__ import annotations

import json
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Iterator

from .config import SURVIVAL_PHRASEBOOK, settings


def get_db_path() -> str:
    return settings.DB_PATH


@contextmanager
def get_conn() -> Iterator[sqlite3.Connection]:
    db_path = get_db_path()
    Path(db_path).parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(db_path, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def init_db() -> None:
    with get_conn() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                email TEXT UNIQUE NOT NULL,
                username TEXT NOT NULL,
                password_hash TEXT NOT NULL,
                is_guest INTEGER NOT NULL DEFAULT 0,
                native_lang TEXT NOT NULL DEFAULT 'English',
                target_lang TEXT NOT NULL DEFAULT 'Spanish',
                cefr_level TEXT NOT NULL DEFAULT 'A2',
                daily_goal_xp INTEGER NOT NULL DEFAULT 100,
                xp INTEGER NOT NULL DEFAULT 0,
                daily_xp INTEGER NOT NULL DEFAULT 0,
                streak_days INTEGER NOT NULL DEFAULT 1,
                last_active_date TEXT NOT NULL DEFAULT '',
                tier TEXT NOT NULL DEFAULT 'free',
                onboarding_completed INTEGER NOT NULL DEFAULT 0,
                avatar_seed TEXT NOT NULL DEFAULT 'CadenceLearner',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS messages (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                mode TEXT NOT NULL,
                target_lang TEXT NOT NULL,
                scenario TEXT NOT NULL DEFAULT '',
                partner_id TEXT NOT NULL DEFAULT '',
                role TEXT NOT NULL,
                content TEXT NOT NULL,
                translation TEXT NOT NULL DEFAULT '',
                phonetic TEXT NOT NULL DEFAULT '',
                correction TEXT NOT NULL DEFAULT '',
                cultural_note TEXT NOT NULL DEFAULT '',
                pronunciation_score INTEGER,
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS vocab_deck (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                word TEXT NOT NULL,
                language TEXT NOT NULL,
                phonetic TEXT NOT NULL DEFAULT '',
                part_of_speech TEXT NOT NULL DEFAULT '',
                definition TEXT NOT NULL,
                examples_json TEXT NOT NULL DEFAULT '[]',
                memory_strength INTEGER NOT NULL DEFAULT 20,
                repetitions INTEGER NOT NULL DEFAULT 0,
                interval_days INTEGER NOT NULL DEFAULT 0,
                ease_factor REAL NOT NULL DEFAULT 2.5,
                next_review_at TEXT NOT NULL,
                mastered INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                UNIQUE(user_id, word, language)
            );

            CREATE TABLE IF NOT EXISTS activity_log (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                event_type TEXT NOT NULL,
                summary TEXT NOT NULL,
                xp_earned INTEGER NOT NULL DEFAULT 0,
                language TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS contact_messages (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER,
                name TEXT NOT NULL,
                email TEXT NOT NULL,
                subject TEXT NOT NULL DEFAULT '',
                message TEXT NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS phrasebook_cache (
                language TEXT NOT NULL,
                native_lang TEXT NOT NULL DEFAULT 'English',
                phrases_json TEXT NOT NULL,
                created_at TEXT NOT NULL,
                PRIMARY KEY (language, native_lang)
            );

            CREATE TABLE IF NOT EXISTS shared_quizzes (
                share_code TEXT PRIMARY KEY,
                creator_name TEXT NOT NULL,
                target_lang TEXT NOT NULL,
                cefr_level TEXT NOT NULL,
                topic TEXT NOT NULL DEFAULT 'Daily Mix',
                questions_json TEXT NOT NULL,
                best_score INTEGER NOT NULL DEFAULT 0,
                plays_count INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL
            );
            """
        )


def today_utc_str() -> str:
    return datetime.now(timezone.utc).date().isoformat()


def award_xp(conn: sqlite3.Connection, user_id: int, amount: int, event_type: str, summary: str, language: str = "") -> dict[str, int]:
    """Award XP, update daily streak, and record activity log."""
    today = today_utc_str()
    yesterday = (datetime.now(timezone.utc).date() - timedelta(days=1)).isoformat()
    row = conn.execute(
        "SELECT xp, daily_xp, streak_days, last_active_date FROM users WHERE id = ?",
        (user_id,),
    ).fetchone()
    if not row:
        return {"xp": 0, "daily_xp": 0, "streak_days": 0}

    last_date = row["last_active_date"] or ""
    if last_date == today:
        new_daily_xp = int(row["daily_xp"]) + amount
        new_streak = max(1, int(row["streak_days"]))
    elif last_date == yesterday:
        new_daily_xp = amount
        new_streak = int(row["streak_days"]) + 1
    else:
        new_daily_xp = amount
        new_streak = 1

    new_xp = int(row["xp"]) + amount
    conn.execute(
        """
        UPDATE users
        SET xp = ?, daily_xp = ?, streak_days = ?, last_active_date = ?
        WHERE id = ?
        """,
        (new_xp, new_daily_xp, new_streak, today, user_id),
    )
    conn.execute(
        """
        INSERT INTO activity_log (user_id, event_type, summary, xp_earned, language, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
        """,
        (user_id, event_type, summary, amount, language, datetime.now(timezone.utc).isoformat()),
    )
    return {"xp": new_xp, "daily_xp": new_daily_xp, "streak_days": new_streak}


def seed_starter_vocab(conn: sqlite3.Connection, user_id: int, language: str) -> None:
    """Seed starter flashcards for a language if the user has none for it yet."""
    count = conn.execute(
        "SELECT COUNT(*) AS c FROM vocab_deck WHERE user_id = ? AND language = ?",
        (user_id, language),
    ).fetchone()["c"]
    if count > 0:
        return

    now_iso = datetime.now(timezone.utc).isoformat()
    starters = {
        "Spanish": [
            ("¡Qué chévere!", "keh CHEH-veh-reh", "interjection", "How cool! / Awesome!", ["¡Qué chévere que viniste hoy! — How cool that you came today!"]),
            ("Madrugada", "mah-droo-GAH-dah", "noun", "The early hours between midnight and dawn", ["Llegamos de madrugada al aeropuerto. — We arrived at the airport before dawn."]),
            ("Aprovechar", "ah-proh-veh-CHAR", "verb", "To make the most of / take advantage of an opportunity", ["Hay que aprovechar el buen tiempo. — We must make the most of the good weather."]),
        ],
        "French": [
            ("Dépaysement", "day-pay-eez-MAHN", "noun", "The exhilarating feeling of being in a completely new environment", ["Ce voyage offre un vrai dépaysement. — This trip offers a true change of scenery."]),
            ("Ça marche", "sah marsh", "phrase", "Sounds good / That works!", ["On se retrouve à midi ? — Ça marche ! — Meet at noon? — Works for me!"]),
            ("Flâner", "flah-NAY", "verb", "To stroll aimlessly while soaking in the city atmosphere", ["J'adore flâner le long de la Seine. — I love strolling along the Seine."]),
        ],
        "Japanese": [
            ("木漏れ日 (Komorebi)", "ko-mo-re-bi", "noun", "Sunlight filtering delicately through tree leaves", ["森の中の木漏れ日が美しい。 — The sunlight through the trees in the forest is beautiful."]),
            ("お疲れ様 (Otsukaresama)", "o-tsu-ka-re-sa-ma", "phrase", "Thank you for your hard work / Well done today", ["今日もお疲れ様でした！ — Great work today!"]),
            ("なるほど (Naruhodo)", "na-ru-ho-do", "expression", "I see / That makes total sense", ["なるほど、そういう意味ですか。 — Ah, I see, is that what it means?"]),
        ],
    }
    items = starters.get(language)
    if not items and language in SURVIVAL_PHRASEBOOK:
        items = [
            (p["phrase"], p["phonetic"], p["category"].lower(), p["meaning"], [f"{p['phrase']} — {p['meaning']}"])
            for p in SURVIVAL_PHRASEBOOK[language][:3]
        ]
    if not items:
        items = [
            ("Resilience", "ri-ZIL-yuhns", "noun", "Capacity to recover quickly and adapt across cultures", ["Language learning builds cognitive resilience."]),
            ("Polyglot", "POL-ee-glot", "noun", "Someone fluent in and curious about multiple languages", ["Every polyglot starts with a single daily habit."]),
        ]
    for word, phonetic, pos, definition, examples in items:
        conn.execute(
            """
            INSERT OR IGNORE INTO vocab_deck
            (user_id, word, language, phonetic, part_of_speech, definition, examples_json, next_review_at, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (user_id, word, language, phonetic, pos, definition, json.dumps(examples), now_iso, now_iso),
        )
