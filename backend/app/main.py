"""FastAPI application for Native Cadence Web, PWA, and Mobile App Store clients."""

from __future__ import annotations

import json
import mimetypes
import secrets
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

mimetypes.add_type("application/manifest+json", ".webmanifest")
mimetypes.add_type("application/javascript", ".js")

import stripe
from fastapi import Depends, FastAPI, File, Form, HTTPException, Request, Response, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, HTMLResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from .auth import (
    create_access_token,
    get_current_user,
    get_optional_user,
    hash_password,
    verify_password,
)
from .config import (
    ARENA_PARTNERS,
    CEFR_LEVELS,
    DICTIONARY_STYLES,
    LANGUAGE_NAMES,
    LANGUAGES,
    ROLEPLAY_SCENARIOS,
    SURVIVAL_PHRASEBOOK,
    resolve_partner,
    settings,
)
from .db import award_xp, get_conn, init_db, seed_starter_vocab, today_utc_str
from .gemini_service import gemini_service
from .rate_limit import (
    get_client_ip,
    rate_limit_ai,
    rate_limit_auth,
    rate_limit_contact,
    rate_limit_tts,
    rate_limiter,
)
from .srs import compute_sm2

FRONTEND_DIST = Path(__file__).resolve().parent.parent.parent / "frontend" / "dist"


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="Native Cadence API",
    version=settings.APP_VERSION,
    description="Spoken Language Coaching, Pronunciation & Spaced Repetition API",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_origin_regex=r"^(capacitor://localhost|ionic://localhost|http://localhost(:\d+)?|https://localhost(:\d+)?|http://127\.0\.0\.1(:\d+)?)$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    return response


# -------------------- Pydantic Schemas --------------------


class RegisterRequest(BaseModel):
    email: str = Field(min_length=3, max_length=160)
    username: str = Field(min_length=2, max_length=60)
    password: str = Field(min_length=6, max_length=128)
    native_lang: str = "English"
    target_lang: str = "Spanish"
    cefr_level: str = "A2"


class LoginRequest(BaseModel):
    email: str
    password: str


class GuestRequest(BaseModel):
    native_lang: str = "English"
    target_lang: str = "Spanish"
    cefr_level: str = "A2"


class UpgradeGuestRequest(BaseModel):
    email: str = Field(min_length=3, max_length=160)
    username: str = Field(min_length=2, max_length=60)
    password: str = Field(min_length=6, max_length=128)


class ProfileUpdateRequest(BaseModel):
    username: str | None = None
    native_lang: str | None = None
    target_lang: str | None = None
    cefr_level: str | None = None
    daily_goal_xp: int | None = Field(default=None, ge=20, le=1000)
    onboarding_completed: int | None = None
    avatar_seed: str | None = None


class CoachChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    target_lang: str
    scenario_id: str = "cafe"


class CoachStartRequest(BaseModel):
    target_lang: str
    scenario_id: str = "cafe"


class ArenaChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    target_lang: str
    partner_id: str = "mateo"


class DictionaryRequest(BaseModel):
    word: str = Field(min_length=1, max_length=200)
    target_lang: str
    style: str = "Oxford Concise"


class TranslateRequest(BaseModel):
    text: str = Field(min_length=1, max_length=1000)
    source_lang: str = "auto"
    target_lang: str
    tone: str = "natural"


class DeckCreateRequest(BaseModel):
    word: str = Field(min_length=1, max_length=200)
    language: str
    phonetic: str = ""
    part_of_speech: str = ""
    definition: str = Field(min_length=1, max_length=1000)
    examples: list[str] = Field(default_factory=list)


class DeckReviewRequest(BaseModel):
    rating: str = Field(pattern="^(again|hard|good|easy)$")


class QuizGenerateRequest(BaseModel):
    target_lang: str
    cefr_level: str = "A2"
    topic: str = Field(default="Daily Mix & Idioms", max_length=80)
    count: int = Field(default=5, ge=3, le=10)


class SharedQuizQuestion(BaseModel):
    prompt: str
    options: list[str]
    correct_index: int = Field(ge=0, le=3)
    explanation: str = ""
    target_word: str = ""


class QuizShareRequest(BaseModel):
    target_lang: str
    cefr_level: str = "A2"
    topic: str = Field(default="Daily Mix & Idioms", max_length=80)
    questions: list[SharedQuizQuestion] = Field(min_length=1, max_length=10)
    score: int = Field(default=0, ge=0, le=10)


class QuizCompleteRequest(BaseModel):
    target_lang: str
    score: int = Field(ge=0, le=20)
    total: int = Field(ge=1, le=20)
    share_code: str = Field(default="", max_length=24)


class TtsRequest(BaseModel):
    text: str = Field(min_length=1, max_length=600)
    language: str = "English"
    voice: str = "Aoede"
    partner_id: str | None = None
    accent: str = ""
    edge_voice: str = ""
    bcp47: str = ""
    rate: float = Field(default=1.0, ge=0.6, le=1.5)


class ContactRequest(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    email: str = Field(min_length=3, max_length=160)
    subject: str = Field(default="", max_length=160)
    message: str = Field(min_length=3, max_length=3000)


class VerifySessionRequest(BaseModel):
    session_id: str = Field(min_length=3, max_length=256)


# -------------------- Helpers --------------------


def _serialize_user(user_row: dict[str, Any]) -> dict[str, Any]:
    with get_conn() as conn:
        deck_stats = conn.execute(
            """
            SELECT COUNT(*) AS total,
                   SUM(CASE WHEN mastered = 1 THEN 1 ELSE 0 END) AS mastered,
                   SUM(CASE WHEN next_review_at <= ? THEN 1 ELSE 0 END) AS due
            FROM vocab_deck WHERE user_id = ?
            """,
            (datetime.now(timezone.utc).isoformat(), user_row["id"]),
        ).fetchone()
        msg_count = conn.execute(
            "SELECT COUNT(*) AS cnt FROM messages WHERE user_id = ? AND role = 'user'",
            (user_row["id"],),
        ).fetchone()["cnt"]
        activity_rows = conn.execute(
            "SELECT event_type, summary, xp_earned, language, created_at FROM activity_log WHERE user_id = ? ORDER BY id DESC LIMIT 12",
            (user_row["id"],),
        ).fetchall()

    today = today_utc_str()
    yesterday = (datetime.now(timezone.utc).date() - timedelta(days=1)).isoformat()
    last_active = user_row.get("last_active_date") or ""
    effective_daily_xp = int(user_row["daily_xp"]) if last_active == today else 0
    effective_streak = int(user_row["streak_days"]) if last_active in {today, yesterday} else 0

    return {
        "id": user_row["id"],
        "email": user_row["email"],
        "username": user_row["username"],
        "is_guest": bool(user_row["is_guest"]),
        "native_lang": user_row["native_lang"],
        "target_lang": user_row["target_lang"],
        "cefr_level": user_row["cefr_level"],
        "daily_goal_xp": user_row["daily_goal_xp"],
        "xp": user_row["xp"],
        "daily_xp": effective_daily_xp,
        "streak_days": effective_streak,
        "tier": user_row["tier"],
        "onboarding_completed": bool(user_row["onboarding_completed"]),
        "avatar_seed": user_row["avatar_seed"],
        "stats": {
            "deck_total": int(deck_stats["total"] or 0),
            "deck_mastered": int(deck_stats["mastered"] or 0),
            "deck_due": int(deck_stats["due"] or 0),
            "turns_practiced": int(msg_count or 0),
        },
        "recent_activity": [dict(r) for r in activity_rows],
    }


def _get_user_row(user_id: int) -> dict[str, Any]:
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="User not found")
    return dict(row)


# -------------------- Meta & Health --------------------


@app.get("/api/health")
def health() -> dict[str, Any]:
    return {
        "status": "ok",
        "app": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "gemini_configured": bool(settings.GEMINI_API_KEY),
        "stripe_configured": bool(settings.STRIPE_SECRET_KEY and settings.STRIPE_PRICE_ID),
    }


@app.get("/api/meta")
def meta() -> dict[str, Any]:
    return {
        "app_name": settings.APP_NAME,
        "tagline": settings.APP_TAGLINE,
        "version": settings.APP_VERSION,
        "support_email": settings.SUPPORT_EMAIL,
        "languages": LANGUAGES,
        "language_names": LANGUAGE_NAMES,
        "cefr_levels": CEFR_LEVELS,
        "scenarios": ROLEPLAY_SCENARIOS,
        "partners": ARENA_PARTNERS,
        "dictionary_styles": DICTIONARY_STYLES,
        "phrasebook_languages": list(SURVIVAL_PHRASEBOOK.keys()),
    }


# -------------------- Auth Endpoints --------------------


@app.post("/api/auth/register", dependencies=[Depends(rate_limit_auth)])
def register(req: RegisterRequest) -> dict[str, Any]:
    email_norm = req.email.strip().lower()
    username_clean = req.username.strip()
    if "@" not in email_norm:
        raise HTTPException(status_code=422, detail="Please provide a valid email address")
    if len(username_clean) < 2:
        raise HTTPException(status_code=422, detail="Display name must be at least 2 characters")
    now_iso = datetime.now(timezone.utc).isoformat()
    today = today_utc_str()
    pw_hash = hash_password(req.password)
    with get_conn() as conn:
        existing = conn.execute("SELECT id FROM users WHERE email = ?", (email_norm,)).fetchone()
        if existing:
            raise HTTPException(status_code=409, detail="An account with this email already exists")
        cur = conn.execute(
            """
            INSERT INTO users
            (email, username, password_hash, is_guest, native_lang, target_lang, cefr_level,
             last_active_date, avatar_seed, created_at)
            VALUES (?, ?, ?, 0, ?, ?, ?, ?, ?, ?)
            """,
            (
                email_norm,
                username_clean,
                pw_hash,
                req.native_lang,
                req.target_lang,
                req.cefr_level,
                today,
                username_clean or "Learner",
                now_iso,
            ),
        )
        user_id = int(cur.lastrowid)
        seed_starter_vocab(conn, user_id, req.target_lang)
        award_xp(conn, user_id, 25, "welcome", f"Started {req.target_lang} learning path", req.target_lang)

    user_row = _get_user_row(user_id)
    token = create_access_token(user_id, email_norm)
    return {"access_token": token, "token_type": "bearer", "user": _serialize_user(user_row)}


@app.post("/api/auth/login", dependencies=[Depends(rate_limit_auth)])
def login(req: LoginRequest) -> dict[str, Any]:
    email_norm = req.email.strip().lower()
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM users WHERE email = ?", (email_norm,)).fetchone()
    if not row or not verify_password(req.password, row["password_hash"]):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")
    token = create_access_token(int(row["id"]), email_norm)
    return {"access_token": token, "token_type": "bearer", "user": _serialize_user(dict(row))}


@app.post("/api/auth/guest", dependencies=[Depends(rate_limit_auth)])
def guest_session(req: GuestRequest) -> dict[str, Any]:
    suffix = secrets.token_hex(4)
    email = f"guest_{suffix}@guest.nativecadence.com"
    now_iso = datetime.now(timezone.utc).isoformat()
    today = today_utc_str()
    with get_conn() as conn:
        cur = conn.execute(
            """
            INSERT INTO users
            (email, username, password_hash, is_guest, native_lang, target_lang, cefr_level,
             last_active_date, avatar_seed, created_at)
            VALUES (?, ?, ?, 1, ?, ?, ?, ?, ?, ?)
            """,
            (
                email,
                f"Guest-{suffix[:4].upper()}",
                hash_password(secrets.token_urlsafe(16)),
                req.native_lang,
                req.target_lang,
                req.cefr_level,
                today,
                f"Cadence{suffix}",
                now_iso,
            ),
        )
        user_id = int(cur.lastrowid)
        seed_starter_vocab(conn, user_id, req.target_lang)
        award_xp(conn, user_id, 25, "welcome", f"Started guest session in {req.target_lang}", req.target_lang)

    user_row = _get_user_row(user_id)
    token = create_access_token(user_id, email)
    return {"access_token": token, "token_type": "bearer", "user": _serialize_user(user_row)}


@app.post("/api/auth/upgrade-guest")
def upgrade_guest(req: UpgradeGuestRequest, user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    email_norm = req.email.strip().lower()
    with get_conn() as conn:
        conflict = conn.execute(
            "SELECT id FROM users WHERE email = ? AND id != ?",
            (email_norm, user["id"]),
        ).fetchone()
        if conflict:
            raise HTTPException(status_code=409, detail="Email already registered to another account")
        conn.execute(
            """
            UPDATE users
            SET email = ?, username = ?, password_hash = ?, is_guest = 0
            WHERE id = ?
            """,
            (email_norm, req.username.strip(), hash_password(req.password), user["id"]),
        )
    updated = _get_user_row(user["id"])
    token = create_access_token(user["id"], email_norm)
    return {"access_token": token, "token_type": "bearer", "user": _serialize_user(updated)}


@app.get("/api/auth/me")
def get_me(user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    return {"user": _serialize_user(user)}


@app.patch("/api/profile")
def update_profile(req: ProfileUpdateRequest, user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    fields: list[str] = []
    values: list[Any] = []
    updates = req.model_dump(exclude_none=True)
    for col in ["username", "native_lang", "target_lang", "cefr_level", "daily_goal_xp", "onboarding_completed", "avatar_seed"]:
        if col in updates:
            fields.append(f"{col} = ?")
            values.append(updates[col])
    if fields:
        values.append(user["id"])
        with get_conn() as conn:
            conn.execute(f"UPDATE users SET {', '.join(fields)} WHERE id = ?", values)
            if "target_lang" in updates:
                seed_starter_vocab(conn, user["id"], updates["target_lang"])
    return {"user": _serialize_user(_get_user_row(user["id"]))}


@app.delete("/api/auth/account")
def delete_account(user: dict[str, Any] = Depends(get_current_user)) -> dict[str, str]:
    with get_conn() as conn:
        conn.execute("DELETE FROM users WHERE id = ?", (user["id"],))
    return {"status": "deleted", "message": "Your account and all associated learning data have been permanently deleted."}


# -------------------- AI Immersion Coach --------------------


@app.get("/api/coach/messages")
def get_coach_messages(
    target_lang: str,
    scenario_id: str = "cafe",
    user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    with get_conn() as conn:
        rows = conn.execute(
            """
            SELECT id, role, content, translation, phonetic, correction, cultural_note, pronunciation_score, created_at
            FROM messages
            WHERE user_id = ? AND mode = 'coach' AND target_lang = ? AND scenario = ?
            ORDER BY id ASC
            """,
            (user["id"], target_lang, scenario_id),
        ).fetchall()
    return {"messages": [dict(r) for r in rows]}


@app.post("/api/coach/start")
def coach_start(req: CoachStartRequest, user: dict[str, Any] = Depends(rate_limit_ai)) -> dict[str, Any]:
    scenario = next((s for s in ROLEPLAY_SCENARIOS if s["id"] == req.scenario_id), ROLEPLAY_SCENARIOS[0])
    try:
        ai_res = gemini_service.start_coach_scene(
            target_lang=req.target_lang,
            native_lang=user["native_lang"],
            cefr_level=user["cefr_level"],
            scenario_title=scenario["title"],
            scenario_setting=scenario["setting"],
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"AI Coach unavailable: {exc}") from exc

    now_iso = datetime.now(timezone.utc).isoformat()
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO messages
            (user_id, mode, target_lang, scenario, role, content, translation, phonetic, correction, cultural_note, created_at)
            VALUES (?, 'coach', ?, ?, 'assistant', ?, ?, ?, ?, ?, ?)
            """,
            (
                user["id"],
                req.target_lang,
                req.scenario_id,
                ai_res["reply"],
                ai_res.get("english_translation", ""),
                ai_res.get("phonetic_guide", ""),
                "",
                ai_res.get("cultural_tip", ""),
                now_iso,
            ),
        )
        award_xp(conn, user["id"], 10, "coach", f"Opened '{scenario['title']}' in {req.target_lang}", req.target_lang)

    return {
        "turn": ai_res,
        "voice": scenario.get("voice", "Aoede"),
        "user": _serialize_user(_get_user_row(user["id"])),
    }


@app.post("/api/coach/chat")
def coach_chat(req: CoachChatRequest, user: dict[str, Any] = Depends(rate_limit_ai)) -> dict[str, Any]:
    scenario = next((s for s in ROLEPLAY_SCENARIOS if s["id"] == req.scenario_id), ROLEPLAY_SCENARIOS[0])
    with get_conn() as conn:
        history_rows = conn.execute(
            """
            SELECT role, content FROM messages
            WHERE user_id = ? AND mode = 'coach' AND target_lang = ? AND scenario = ?
            ORDER BY id ASC
            """,
            (user["id"], req.target_lang, req.scenario_id),
        ).fetchall()
        history = [dict(r) for r in history_rows]

    try:
        ai_res = gemini_service.coach_reply(
            user_text=req.message,
            target_lang=req.target_lang,
            native_lang=user["native_lang"],
            cefr_level=user["cefr_level"],
            scenario_title=scenario["title"],
            scenario_setting=scenario["setting"],
            history=history,
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"AI Coach unavailable: {exc}") from exc

    now_iso = datetime.now(timezone.utc).isoformat()
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO messages (user_id, mode, target_lang, scenario, role, content, created_at)
            VALUES (?, 'coach', ?, ?, 'user', ?, ?)
            """,
            (user["id"], req.target_lang, req.scenario_id, req.message, now_iso),
        )
        conn.execute(
            """
            INSERT INTO messages
            (user_id, mode, target_lang, scenario, role, content, translation, phonetic, correction, cultural_note, created_at)
            VALUES (?, 'coach', ?, ?, 'assistant', ?, ?, ?, ?, ?, ?)
            """,
            (
                user["id"],
                req.target_lang,
                req.scenario_id,
                ai_res["reply"],
                ai_res.get("english_translation", ""),
                ai_res.get("phonetic_guide", ""),
                ai_res.get("correction", ""),
                ai_res.get("cultural_tip", ""),
                now_iso,
            ),
        )
        award_xp(conn, user["id"], 15, "coach", f"Practiced '{scenario['title']}' in {req.target_lang}", req.target_lang)

    return {
        "turn": ai_res,
        "voice": scenario.get("voice", "Aoede"),
        "user": _serialize_user(_get_user_row(user["id"])),
    }


@app.post("/api/coach/voice")
async def coach_voice(
    audio: UploadFile = File(...),
    target_lang: str = Form(...),
    scenario_id: str = Form("cafe"),
    expected_phrase: str = Form(""),
    user: dict[str, Any] = Depends(rate_limit_ai),
) -> dict[str, Any]:
    raw_bytes = await audio.read()
    if not raw_bytes:
        raise HTTPException(status_code=400, detail="Empty audio upload")
    if len(raw_bytes) > 15 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Audio clip exceeds 15 MB limit")

    mime_type = (audio.content_type or "audio/webm").split(";")[0].strip()
    scenario = next((s for s in ROLEPLAY_SCENARIOS if s["id"] == scenario_id), ROLEPLAY_SCENARIOS[0])

    try:
        analysis = gemini_service.analyze_voice(
            audio_bytes=raw_bytes,
            mime_type=mime_type,
            target_lang=target_lang,
            native_lang=user["native_lang"],
            cefr_level=user["cefr_level"],
            scenario_title=scenario["title"],
            expected_phrase=expected_phrase,
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Voice analysis unavailable: {exc}") from exc

    score = max(0, min(100, int(analysis.get("pronunciation_score", 0))))
    analysis["pronunciation_score"] = score
    now_iso = datetime.now(timezone.utc).isoformat()
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO messages (user_id, mode, target_lang, scenario, role, content, pronunciation_score, created_at)
            VALUES (?, 'coach', ?, ?, 'user', ?, ?, ?)
            """,
            (
                user["id"],
                target_lang,
                scenario_id,
                analysis["transcript"],
                score,
                now_iso,
            ),
        )
        conn.execute(
            """
            INSERT INTO messages (user_id, mode, target_lang, scenario, role, content, translation, correction, cultural_note, created_at)
            VALUES (?, 'coach', ?, ?, 'assistant', ?, ?, ?, ?, ?)
            """,
            (
                user["id"],
                target_lang,
                scenario_id,
                analysis["coach_reply"],
                analysis["coach_translation"],
                analysis["fluency_feedback"],
                analysis["tip"],
                now_iso,
            ),
        )
        award_xp(conn, user["id"], 25, "voice", f"Voice coach session ({score}% clarity)", target_lang)

    return {
        "analysis": analysis,
        "voice": scenario.get("voice", "Aoede"),
        "user": _serialize_user(_get_user_row(user["id"])),
    }


@app.delete("/api/coach/messages")
def clear_coach_messages(
    target_lang: str,
    scenario_id: str = "cafe",
    user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, str]:
    with get_conn() as conn:
        conn.execute(
            "DELETE FROM messages WHERE user_id = ? AND mode = 'coach' AND target_lang = ? AND scenario = ?",
            (user["id"], target_lang, scenario_id),
        )
    return {"status": "cleared"}


# -------------------- Global Cultural Arena --------------------


@app.get("/api/arena/messages")
def get_arena_messages(
    target_lang: str,
    partner_id: str = "mateo",
    user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    with get_conn() as conn:
        rows = conn.execute(
            """
            SELECT id, role, content, translation, phonetic, correction, cultural_note, pronunciation_score, created_at
            FROM messages
            WHERE user_id = ? AND mode = 'arena' AND target_lang = ? AND partner_id = ?
            ORDER BY id ASC
            """,
            (user["id"], target_lang, partner_id),
        ).fetchall()
    return {"messages": [dict(r) for r in rows]}


@app.post("/api/arena/chat")
def arena_chat(req: ArenaChatRequest, user: dict[str, Any] = Depends(rate_limit_ai)) -> dict[str, Any]:
    partner = resolve_partner(req.partner_id, req.target_lang)
    effective_partner_id = partner["id"]
    with get_conn() as conn:
        history_rows = conn.execute(
            """
            SELECT role, content FROM messages
            WHERE user_id = ? AND mode = 'arena' AND target_lang = ? AND partner_id = ?
            ORDER BY id ASC
            """,
            (user["id"], req.target_lang, effective_partner_id),
        ).fetchall()
        history = [dict(r) for r in history_rows]

    try:
        ai_res = gemini_service.arena_exchange(
            user_text=req.message,
            target_lang=req.target_lang,
            native_lang=user["native_lang"],
            partner_name=partner["name"],
            partner_city=partner["city"],
            partner_vibe=partner["vibe"],
            history=history,
            partner_country=partner.get("country", ""),
            partner_accent=partner.get("accent", ""),
            cefr_level=user["cefr_level"],
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Cultural Arena unavailable: {exc}") from exc

    now_iso = datetime.now(timezone.utc).isoformat()
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO messages (user_id, mode, target_lang, partner_id, role, content, created_at)
            VALUES (?, 'arena', ?, ?, 'user', ?, ?)
            """,
            (user["id"], req.target_lang, effective_partner_id, req.message, now_iso),
        )
        if ai_res.get("moderator_feedback"):
            conn.execute(
                """
                INSERT INTO messages (user_id, mode, target_lang, partner_id, role, content, created_at)
                VALUES (?, 'arena', ?, ?, 'moderator', ?, ?)
                """,
                (user["id"], req.target_lang, effective_partner_id, ai_res["moderator_feedback"], now_iso),
            )
        conn.execute(
            """
            INSERT INTO messages (user_id, mode, target_lang, partner_id, role, content, translation, phonetic, cultural_note, created_at)
            VALUES (?, 'arena', ?, ?, 'assistant', ?, ?, ?, ?, ?)
            """,
            (
                user["id"],
                req.target_lang,
                effective_partner_id,
                ai_res["partner_reply"],
                ai_res.get("translation", ""),
                ai_res.get("phonetic_guide", ""),
                ai_res.get("cultural_insight", ""),
                now_iso,
            ),
        )
        award_xp(conn, user["id"], 15, "arena", f"Cultural exchange with {partner['name']} ({req.target_lang})", req.target_lang)

    return {
        "turn": ai_res,
        "partner": partner,
        "user": _serialize_user(_get_user_row(user["id"])),
    }


@app.post("/api/arena/voice")
async def arena_voice(
    audio: UploadFile = File(...),
    target_lang: str = Form(...),
    partner_id: str = Form("mateo"),
    user: dict[str, Any] = Depends(rate_limit_ai),
) -> dict[str, Any]:
    raw_bytes = await audio.read()
    if not raw_bytes:
        raise HTTPException(status_code=400, detail="Empty audio upload")
    if len(raw_bytes) > 15 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Audio clip exceeds 15 MB limit")

    mime_type = (audio.content_type or "audio/webm").split(";")[0].strip()
    partner = resolve_partner(partner_id, target_lang)
    effective_partner_id = partner["id"]

    try:
        analysis = gemini_service.arena_voice_exchange(
            audio_bytes=raw_bytes,
            mime_type=mime_type,
            target_lang=target_lang,
            native_lang=user["native_lang"],
            partner_name=partner["name"],
            partner_city=partner["city"],
            partner_vibe=partner["vibe"],
            partner_country=partner.get("country", ""),
            partner_accent=partner.get("accent", ""),
            cefr_level=user["cefr_level"],
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Arena voice analysis unavailable: {exc}") from exc

    score = max(0, min(100, int(analysis.get("pronunciation_score", 0))))
    analysis["pronunciation_score"] = score
    now_iso = datetime.now(timezone.utc).isoformat()
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO messages (user_id, mode, target_lang, partner_id, role, content, pronunciation_score, created_at)
            VALUES (?, 'arena', ?, ?, 'user', ?, ?, ?)
            """,
            (
                user["id"],
                target_lang,
                effective_partner_id,
                analysis["transcript"],
                score,
                now_iso,
            ),
        )
        if analysis.get("moderator_feedback"):
            conn.execute(
                """
                INSERT INTO messages (user_id, mode, target_lang, partner_id, role, content, created_at)
                VALUES (?, 'arena', ?, ?, 'moderator', ?, ?)
                """,
                (user["id"], target_lang, effective_partner_id, analysis["moderator_feedback"], now_iso),
            )
        conn.execute(
            """
            INSERT INTO messages (user_id, mode, target_lang, partner_id, role, content, translation, phonetic, cultural_note, created_at)
            VALUES (?, 'arena', ?, ?, 'assistant', ?, ?, ?, ?, ?)
            """,
            (
                user["id"],
                target_lang,
                effective_partner_id,
                analysis["partner_reply"],
                analysis.get("translation", ""),
                analysis.get("phonetic_guide", ""),
                analysis.get("cultural_insight", ""),
                now_iso,
            ),
        )
        award_xp(
            conn,
            user["id"],
            25,
            "arena_voice",
            f"Voice exchange with {partner['name']} in {target_lang} ({score}% clarity)",
            target_lang,
        )

    return {
        "analysis": analysis,
        "partner": partner,
        "user": _serialize_user(_get_user_row(user["id"])),
    }


@app.delete("/api/arena/messages")
def clear_arena_messages(
    target_lang: str,
    partner_id: str = "mateo",
    user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, str]:
    with get_conn() as conn:
        conn.execute(
            "DELETE FROM messages WHERE user_id = ? AND mode = 'arena' AND target_lang = ? AND partner_id = ?",
            (user["id"], target_lang, partner_id),
        )
    return {"status": "cleared"}


# -------------------- Smart Dictionary & Snap & Learn Vision --------------------


@app.post("/api/dictionary/lookup")
def dictionary_lookup(req: DictionaryRequest, user: dict[str, Any] = Depends(rate_limit_ai)) -> dict[str, Any]:
    try:
        entry = gemini_service.lookup_dictionary(
            word=req.word.strip(),
            target_lang=req.target_lang,
            native_lang=user["native_lang"],
            style=req.style,
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Dictionary lookup failed: {exc}") from exc

    with get_conn() as conn:
        award_xp(conn, user["id"], 5, "dictionary", f"Looked up '{req.word.strip()}' ({req.target_lang})", req.target_lang)

    return {"entry": entry, "user": _serialize_user(_get_user_row(user["id"]))}


@app.post("/api/translate")
def translate_phrase_route(req: TranslateRequest, user: dict[str, Any] = Depends(rate_limit_ai)) -> dict[str, Any]:
    try:
        translation = gemini_service.translate_phrase(
            text=req.text.strip(),
            source_lang=req.source_lang.strip() or "auto",
            target_lang=req.target_lang,
            native_lang=user["native_lang"],
            tone=req.tone,
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Translator unavailable: {exc}") from exc

    with get_conn() as conn:
        award_xp(conn, user["id"], 3, "translator", f"Translated phrase into {req.target_lang}", req.target_lang)

    return {"translation": translation, "user": _serialize_user(_get_user_row(user["id"]))}


@app.post("/api/vision/translate")
async def vision_translate(
    image: UploadFile = File(...),
    target_lang: str = Form(...),
    user: dict[str, Any] = Depends(rate_limit_ai),
) -> dict[str, Any]:
    raw_bytes = await image.read()
    if not raw_bytes:
        raise HTTPException(status_code=400, detail="Empty image upload")
    if len(raw_bytes) > 10 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Image exceeds 10 MB limit")

    mime_type = (image.content_type or "image/jpeg").split(";")[0].strip()
    try:
        scene = gemini_service.translate_scene_image(
            image_bytes=raw_bytes,
            mime_type=mime_type,
            target_lang=target_lang,
            native_lang=user["native_lang"],
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Visual translation unavailable: {exc}") from exc

    with get_conn() as conn:
        award_xp(conn, user["id"], 20, "vision", f"Scanned visual scene in {target_lang}", target_lang)

    return {"scene": scene, "user": _serialize_user(_get_user_row(user["id"]))}


# -------------------- SM-2 Flashcard Deck & Micro-Quizzes --------------------


@app.get("/api/deck")
def get_deck(
    due_only: bool = False,
    language: str | None = None,
    user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    now_iso = datetime.now(timezone.utc).isoformat()
    query = "SELECT * FROM vocab_deck WHERE user_id = ?"
    params: list[Any] = [user["id"]]
    if language:
        query += " AND language = ?"
        params.append(language)
    if due_only:
        query += " AND next_review_at <= ?"
        params.append(now_iso)
    query += " ORDER BY next_review_at ASC, id DESC"

    with get_conn() as conn:
        rows = conn.execute(query, params).fetchall()

    cards = []
    for r in rows:
        item = dict(r)
        try:
            item["examples"] = json.loads(item.pop("examples_json", "[]"))
        except Exception:
            item["examples"] = []
        item["is_due"] = item["next_review_at"] <= now_iso
        item["mastered"] = bool(item["mastered"])
        cards.append(item)

    return {"cards": cards}


@app.post("/api/deck")
def add_to_deck(req: DeckCreateRequest, user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    now_iso = datetime.now(timezone.utc).isoformat()
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO vocab_deck
            (user_id, word, language, phonetic, part_of_speech, definition, examples_json, next_review_at, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(user_id, word, language) DO UPDATE SET
                phonetic = excluded.phonetic,
                part_of_speech = excluded.part_of_speech,
                definition = excluded.definition,
                examples_json = excluded.examples_json
            """,
            (
                user["id"],
                req.word.strip(),
                req.language,
                req.phonetic.strip(),
                req.part_of_speech.strip(),
                req.definition.strip(),
                json.dumps(req.examples),
                now_iso,
                now_iso,
            ),
        )
        award_xp(conn, user["id"], 10, "deck_add", f"Saved '{req.word.strip()}' to flashcard deck", req.language)
    return {"status": "saved", "user": _serialize_user(_get_user_row(user["id"]))}


@app.post("/api/deck/{card_id}/review")
def review_card(card_id: int, req: DeckReviewRequest, user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    with get_conn() as conn:
        card = conn.execute(
            "SELECT * FROM vocab_deck WHERE id = ? AND user_id = ?",
            (card_id, user["id"]),
        ).fetchone()
        if not card:
            raise HTTPException(status_code=404, detail="Flashcard not found")

        sm2 = compute_sm2(
            rating=req.rating,
            repetitions=int(card["repetitions"]),
            interval_days=int(card["interval_days"]),
            ease_factor=float(card["ease_factor"]),
        )
        conn.execute(
            """
            UPDATE vocab_deck
            SET repetitions = ?, interval_days = ?, ease_factor = ?,
                next_review_at = ?, memory_strength = ?, mastered = ?
            WHERE id = ?
            """,
            (
                sm2["repetitions"],
                sm2["interval_days"],
                sm2["ease_factor"],
                sm2["next_review_at"],
                sm2["memory_strength"],
                sm2["mastered"],
                card_id,
            ),
        )
        award_xp(conn, user["id"], 10, "srs_review", f"Reviewed '{card['word']}' ({req.rating})", card["language"])

    return {"schedule": sm2, "user": _serialize_user(_get_user_row(user["id"]))}


@app.delete("/api/deck/{card_id}")
def delete_card(card_id: int, user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    with get_conn() as conn:
        conn.execute("DELETE FROM vocab_deck WHERE id = ? AND user_id = ?", (card_id, user["id"]))
    return {"status": "deleted", "user": _serialize_user(_get_user_row(user["id"]))}


@app.post("/api/quiz/generate")
def generate_quiz(req: QuizGenerateRequest, user: dict[str, Any] = Depends(rate_limit_ai)) -> dict[str, Any]:
    with get_conn() as conn:
        words_rows = conn.execute(
            "SELECT word FROM vocab_deck WHERE user_id = ? AND language = ? ORDER BY next_review_at ASC LIMIT 8",
            (user["id"], req.target_lang),
        ).fetchall()
    focus_words = [r["word"] for r in words_rows]
    try:
        quiz = gemini_service.generate_quiz(
            target_lang=req.target_lang,
            native_lang=user["native_lang"],
            cefr_level=req.cefr_level,
            focus_words=focus_words,
            topic=req.topic,
            count=req.count,
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Quiz generator unavailable: {exc}") from exc
    return {"quiz": quiz, "topic": req.topic}


@app.post("/api/quiz/share")
def share_quiz(req: QuizShareRequest, user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    share_code = f"NCQ-{secrets.token_hex(3).upper()}"
    questions_payload = [q.model_dump() for q in req.questions]
    now_iso = datetime.now(timezone.utc).isoformat()
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO shared_quizzes
            (share_code, creator_name, target_lang, cefr_level, topic, questions_json, best_score, plays_count, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                share_code,
                user["username"],
                req.target_lang,
                req.cefr_level,
                req.topic.strip() or "Daily Mix",
                json.dumps(questions_payload),
                min(req.score, len(questions_payload)),
                1 if req.score > 0 else 0,
                now_iso,
            ),
        )
    base_url = settings.APP_URL.rstrip("/")
    return {
        "share_code": share_code,
        "share_url": f"{base_url}/?quiz={share_code}",
        "creator_name": user["username"],
        "target_lang": req.target_lang,
        "cefr_level": req.cefr_level,
        "topic": req.topic.strip() or "Daily Mix",
    }


@app.get("/api/quiz/shared/{share_code}")
def get_shared_quiz(share_code: str) -> dict[str, Any]:
    code = share_code.strip().upper()
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM shared_quizzes WHERE share_code = ?", (code,)).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Shared quiz challenge not found")
    return {
        "share_code": row["share_code"],
        "creator_name": row["creator_name"],
        "target_lang": row["target_lang"],
        "cefr_level": row["cefr_level"],
        "topic": row["topic"],
        "questions": json.loads(row["questions_json"]),
        "best_score": row["best_score"],
        "plays_count": row["plays_count"],
        "created_at": row["created_at"],
    }


@app.post("/api/quiz/complete")
def complete_quiz(req: QuizCompleteRequest, user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    safe_score = min(req.score, req.total)
    earned = safe_score * 10 + 15
    clean_code = (req.share_code or "").strip().upper()
    with get_conn() as conn:
        if clean_code:
            conn.execute(
                """
                UPDATE shared_quizzes
                SET plays_count = plays_count + 1,
                    best_score = CASE WHEN ? > best_score THEN ? ELSE best_score END
                WHERE share_code = ?
                """,
                (safe_score, safe_score, clean_code),
            )
        award_xp(
            conn,
            user["id"],
            earned,
            "quiz",
            f"Completed Blitz Quiz ({safe_score}/{req.total}) in {req.target_lang}",
            req.target_lang,
        )
    return {"xp_earned": earned, "user": _serialize_user(_get_user_row(user["id"]))}


# -------------------- Neural TTS & Survival Phrasebook --------------------


@app.post("/api/tts")
def tts(req: TtsRequest, _: dict[str, Any] = Depends(rate_limit_tts)) -> Response:
    try:
        audio_bytes, mime_type, meta = gemini_service.synthesize_speech_with_meta(
            text=req.text,
            language=req.language,
            voice_name=req.voice,
            partner_id=req.partner_id,
            accent=req.accent,
            edge_voice=req.edge_voice,
            bcp47=req.bcp47,
            rate=req.rate,
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"TTS unavailable: {exc}") from exc
    return Response(
        content=audio_bytes,
        media_type=mime_type,
        headers={
            "X-Cadence-Engine": meta.get("engine", "unknown"),
            "X-Cadence-Voice": meta.get("voice", req.voice),
            "X-Cadence-Tempo-Applied": meta.get("tempo_applied", "false"),
            "Access-Control-Expose-Headers": "X-Cadence-Engine, X-Cadence-Voice, X-Cadence-Tempo-Applied",
        },
    )


@app.get("/api/phrasebook/{language}")
def get_phrasebook(
    language: str,
    request: Request,
    refresh: bool = False,
    user: dict[str, Any] | None = Depends(get_optional_user),
) -> dict[str, Any]:
    if language in SURVIVAL_PHRASEBOOK and not refresh:
        return {"language": language, "source": "offline-curated", "phrases": SURVIVAL_PHRASEBOOK[language]}

    native_lang = user["native_lang"] if user else "English"
    avoid_phrases: list[str] = [p["phrase"] for p in SURVIVAL_PHRASEBOOK.get(language, [])]
    with get_conn() as conn:
        cached = conn.execute(
            "SELECT phrases_json FROM phrasebook_cache WHERE language = ? AND native_lang = ?",
            (language, native_lang),
        ).fetchone()
        if cached:
            try:
                cached_phrases = json.loads(cached["phrases_json"])
                if cached_phrases:
                    if not refresh:
                        return {"language": language, "source": "ai-cached", "phrases": cached_phrases}
                    avoid_phrases.extend(p.get("phrase", "") for p in cached_phrases if isinstance(p, dict))
            except Exception:
                pass

    if settings.GEMINI_API_KEY:
        ident = f"user:{user['id']}" if user else f"ip:{get_client_ip(request)}"
        rate_limiter.check("phrasebook", ident, 12, 60)
        try:
            phrases = gemini_service.generate_phrasebook(
                language,
                native_lang=native_lang,
                avoid_phrases=avoid_phrases if refresh else None,
            )
            if phrases:
                now_iso = datetime.now(timezone.utc).isoformat()
                with get_conn() as conn:
                    conn.execute(
                        """
                        INSERT INTO phrasebook_cache (language, native_lang, phrases_json, created_at)
                        VALUES (?, ?, ?, ?)
                        ON CONFLICT(language, native_lang) DO UPDATE SET
                            phrases_json = excluded.phrases_json,
                            created_at = excluded.created_at
                        """,
                        (language, native_lang, json.dumps(phrases), now_iso),
                    )
                return {"language": language, "source": "ai-curated", "phrases": phrases}
        except Exception:
            pass

    if language in SURVIVAL_PHRASEBOOK:
        return {"language": language, "source": "offline-curated", "phrases": SURVIVAL_PHRASEBOOK[language]}

    return {
        "language": language,
        "source": "universal-starter",
        "phrases": [
            {
                "category": "Greetings",
                "phrase": f"Ask AI Coach for local {language} greetings",
                "phonetic": "Interactive audio ready",
                "meaning": "Use Voice Coach or Smart Dictionary to generate & save phrases for offline study.",
            },
        ],
    }


# -------------------- Billing, Contact & Legal --------------------


@app.post("/api/billing/checkout")
def create_checkout(user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    if settings.STRIPE_SECRET_KEY and settings.STRIPE_PRICE_ID:
        try:
            stripe.api_key = settings.STRIPE_SECRET_KEY
            success_url = settings.STRIPE_SUCCESS_URL
            if "{CHECKOUT_SESSION_ID}" not in success_url:
                sep = "&" if "?" in success_url else "?"
                success_url = f"{success_url}{sep}session_id={{CHECKOUT_SESSION_ID}}"
            session = stripe.checkout.Session.create(
                mode="subscription",
                line_items=[{"price": settings.STRIPE_PRICE_ID, "quantity": 1}],
                customer_email=None if user["is_guest"] else user["email"],
                client_reference_id=str(user["id"]),
                success_url=success_url,
                cancel_url=settings.STRIPE_CANCEL_URL,
                metadata={"user_id": str(user["id"])},
            )
            return {"mode": "stripe", "checkout_url": session.url}
        except Exception as exc:
            raise HTTPException(status_code=502, detail=f"Stripe checkout error: {exc}") from exc

    return {
        "mode": "preview",
        "checkout_url": None,
        "message": "Stripe keys are not configured yet. Activate Native Cadence Pro Preview instantly to test all Pro features.",
    }


@app.post("/api/billing/verify-session")
def verify_checkout_session(
    req: VerifySessionRequest,
    user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    if not (settings.STRIPE_SECRET_KEY and settings.STRIPE_PRICE_ID):
        raise HTTPException(status_code=400, detail="Stripe billing is not configured")
    try:
        stripe.api_key = settings.STRIPE_SECRET_KEY
        session = stripe.checkout.Session.retrieve(req.session_id)
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Could not verify checkout session: {exc}") from exc

    meta_uid = (getattr(session, "metadata", None) or {}).get("user_id") or getattr(session, "client_reference_id", None)
    if str(meta_uid or "") != str(user["id"]):
        raise HTTPException(status_code=403, detail="Checkout session does not belong to this account")
    if getattr(session, "payment_status", None) not in {"paid", "no_payment_required"}:
        raise HTTPException(status_code=402, detail="Checkout payment is not completed")

    if user["tier"] != "pro":
        with get_conn() as conn:
            conn.execute("UPDATE users SET tier = 'pro' WHERE id = ?", (user["id"],))
            award_xp(conn, user["id"], 50, "upgrade", "Upgraded to Native Cadence Pro", user["target_lang"])

    return {"user": _serialize_user(_get_user_row(user["id"]))}


@app.post("/api/billing/activate-demo-pro")
def activate_demo_pro(user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    if settings.STRIPE_SECRET_KEY and settings.STRIPE_PRICE_ID:
        raise HTTPException(status_code=403, detail="Demo upgrade disabled when live Stripe billing is active")
    with get_conn() as conn:
        conn.execute("UPDATE users SET tier = 'pro' WHERE id = ?", (user["id"],))
        award_xp(conn, user["id"], 50, "upgrade", "Activated Native Cadence Pro Preview", user["target_lang"])
    return {"user": _serialize_user(_get_user_row(user["id"]))}


@app.post("/api/contact", dependencies=[Depends(rate_limit_contact)])
def submit_contact(
    req: ContactRequest,
    user: dict[str, Any] | None = Depends(get_optional_user),
) -> dict[str, Any]:
    now_iso = datetime.now(timezone.utc).isoformat()
    with get_conn() as conn:
        cur = conn.execute(
            """
            INSERT INTO contact_messages (user_id, name, email, subject, message, created_at)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (user["id"] if user else None, req.name.strip(), req.email.strip(), req.subject.strip(), req.message.strip(), now_iso),
        )
        ticket_id = int(cur.lastrowid)
    return {
        "status": "received",
        "ticket_id": f"NC-{ticket_id:05d}",
        "message": f"Thank you, {req.name.strip()}! Support ticket NC-{ticket_id:05d} has been logged.",
    }


@app.get("/api/legal/privacy")
def legal_privacy() -> dict[str, Any]:
    return {
        "app": settings.APP_NAME,
        "effective_date": "2026-11-15",
        "contact": settings.SUPPORT_EMAIL,
        "sections": [
            {
                "title": "Data We Collect",
                "body": "Account credentials (email and username), target language preferences, CEFR level, saved flashcard vocabulary, and practice transcripts you choose to create.",
            },
            {
                "title": "Voice & Camera Processing",
                "body": "Microphone recordings and Snap & Learn photos are sent securely over TLS solely to analyze pronunciation or translate visible text. Native Cadence does not sell audio or image data.",
            },
            {
                "title": "Account & Data Deletion",
                "body": "You can permanently delete your account and all associated chat history, flashcards, and XP metrics directly inside Profile -> Security -> Delete Account at any time.",
            },
        ],
    }


@app.get("/api/legal/terms")
def legal_terms() -> dict[str, Any]:
    return {
        "app": settings.APP_NAME,
        "effective_date": "2026-11-15",
        "contact": settings.SUPPORT_EMAIL,
        "sections": [
            {
                "title": "Use of Service",
                "body": "Native Cadence provides AI-powered language coaching, pronunciation feedback, and spaced repetition tools for personal educational use.",
            },
            {
                "title": "AI Cultural Partners Disclaimer",
                "body": "Partners inside the Global Cultural Arena are AI-simulated personas engineered for safe, 24/7 language practice and moderated feedback.",
            },
            {
                "title": "Subscriptions & Cancellation",
                "body": "Pro subscriptions billed via Stripe or App Store / Google Play renew automatically unless canceled prior to the end of the billing period.",
            },
        ],
    }


def _render_legal_html(title: str, subtitle: str, sections: list[dict[str, str]]) -> str:
    blocks = "".join(f"<h2>{s['title']}</h2><p>{s['body']}</p>" for s in sections)
    return (
        f"<!doctype html><html><head><meta charset='utf-8'>"
        f"<meta name='viewport' content='width=device-width,initial-scale=1'>"
        f"<title>{title}</title>"
        f"<style>body{{font-family:system-ui,-apple-system,sans-serif;max-width:760px;margin:40px auto;padding:0 20px;background:#0B0F16;color:#F4F4F5;line-height:1.65}}"
        f"h1,h2{{color:#2DD4BF}}p{{color:#CBD5E1}}a{{color:#5EEAD4}}"
        f"@media(prefers-color-scheme:light){{body{{background:#F7F5F0;color:#18181B}}h1,h2{{color:#0F766E}}p{{color:#3F3F46}}a{{color:#0F766E}}}}</style>"
        f"</head><body><h1>{title}</h1><p>{subtitle}</p>{blocks}</body></html>"
    )


@app.get("/privacy", response_class=HTMLResponse)
def privacy_html() -> str:
    data = legal_privacy()
    return _render_legal_html(
        "Native Cadence Privacy Policy",
        f"Effective: {data['effective_date']} | Contact: {data['contact']}",
        data["sections"],
    )


@app.get("/terms", response_class=HTMLResponse)
def terms_html() -> str:
    data = legal_terms()
    return _render_legal_html(
        "Native Cadence Terms of Service",
        f"Effective: {data['effective_date']} | Contact: {data['contact']}",
        data["sections"],
    )


@app.get("/account-deletion", response_class=HTMLResponse)
def account_deletion_html() -> str:
    """Public web instructions for Google Play Data Safety account & data deletion."""
    sections = [
        {
            "title": "Option 1 — Instant In-App Deletion",
            "body": "Open Native Cadence, go to Profile -> Danger Zone -> Delete Account & All Data. This immediately invokes DELETE /api/auth/account and permanently erases your account profile, target language preferences, voice/chat transcripts, SM-2 flashcard deck, and XP/streak records.",
        },
        {
            "title": "Option 2 — Email Deletion Request",
            "body": f"If you uninstalled the app or prefer assisted deletion, email {settings.SUPPORT_EMAIL} from your registered email address with subject 'Delete Native Cadence Account'. Verified requests are completed within 7 business days.",
        },
        {
            "title": "Retention & Privacy",
            "body": "No personal conversation transcripts or voice recordings are sold or retained after account deletion. Only aggregate anonymized telemetry or legally required billing logs (if any) are retained as described in our Privacy Policy (/privacy).",
        },
    ]
    return _render_legal_html(
        "Native Cadence Account & Data Deletion",
        f"Developer: Native Cadence | Package: app.nativecadence.mobile | Support: {settings.SUPPORT_EMAIL}",
        sections,
    )


@app.get("/favicon.ico", include_in_schema=False)
def favicon_ico() -> Response:
    icon = FRONTEND_DIST / "favicon.png"
    if icon.is_file():
        return FileResponse(icon, media_type="image/png")
    return Response(status_code=204)


# -------------------- Production Static SPA Serving --------------------

if FRONTEND_DIST.exists():
    assets_dir = FRONTEND_DIST / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        if full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="API endpoint not found")
        target = FRONTEND_DIST / full_path
        if full_path and target.is_file():
            headers = {"Cache-Control": "no-cache"} if full_path == "sw.js" else None
            return FileResponse(target, headers=headers)
        index_file = FRONTEND_DIST / "index.html"
        if index_file.exists():
            return FileResponse(index_file, headers={"Cache-Control": "no-cache"})
        raise HTTPException(status_code=404, detail="Frontend bundle not built")
