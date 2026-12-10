"""Comprehensive automated API & logic tests for Native Cadence backend."""

from __future__ import annotations

import os
from pathlib import Path
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient


@pytest.fixture()
def client(tmp_path: Path):
    db_file = tmp_path / "test_native_cadence.db"
    os.environ["DB_PATH"] = str(db_file)
    os.environ["JWT_SECRET"] = "test-secret-key-for-pytest"

    from app import config, main
    from app.rate_limit import rate_limiter

    config.settings.DB_PATH = str(db_file)
    config.settings.JWT_SECRET = "test-secret-key-for-pytest"
    rate_limiter.clear()

    with TestClient(main.app) as c:
        yield c
    rate_limiter.clear()


def test_health_and_meta(client: TestClient):
    r = client.get("/api/health")
    assert r.status_code == 200
    body = r.json()
    assert body["status"] == "ok"
    assert body["app"] == "Native Cadence"

    m = client.get("/api/meta")
    assert m.status_code == 200
    meta = m.json()
    assert len(meta["languages"]) >= 60
    assert "Igbo" in meta["language_names"]
    assert "Spanish" in meta["language_names"]
    assert "Nigerian Pidgin" in meta["language_names"]
    assert "Catalan" in meta["language_names"]
    assert len(meta["scenarios"]) >= 6
    assert len(meta["partners"]) >= len(meta["language_names"])
    partner_langs = {p["language"] for p in meta["partners"]}
    missing = set(meta["language_names"]) - partner_langs
    assert not missing, f"Languages missing local arena partners: {missing}"
    for p in meta["partners"]:
        assert p["name"] and p["city"] and p["accent"] and p["edge_voice"] and p["local_greeting"]
        assert p.get("gender") in {"female", "male"}
        assert p.get("voice")

    edo_partners = [p for p in meta["partners"] if p["language"] == "Edo"]
    assert {p["gender"] for p in edo_partners} == {"female", "male"}
    edo_by_id = {p["id"]: p for p in edo_partners}
    assert edo_by_id["osas-benin"]["voice"] == "en-za-advisor-2"
    assert edo_by_id["adesuwa-benin"]["voice"] == "en-za-podcaster-6"
    assert "Ẹni mẹn ọre" in edo_by_id["osas-benin"]["local_greeting"]
    assert "Ẹni mẹn ọre" in edo_by_id["adesuwa-benin"]["local_greeting"]

    igbo_partners = [p for p in meta["partners"] if p["language"] == "Igbo"]
    expected_states = {
        "Enugu State",
        "Imo State",
        "Anambra State",
        "Abia State",
        "Ebonyi State",
        "Delta State",
    }
    assert expected_states.issubset({p.get("state") for p in igbo_partners})
    for st in expected_states:
        genders_in_state = {p["gender"] for p in igbo_partners if p.get("state") == st}
        assert genders_in_state == {"female", "male"}, f"Igbo {st} missing F/M pair: {genders_in_state}"
    assert all(not p["voice"].endswith("Neural") for p in igbo_partners)
    assert len({p["voice"] for p in igbo_partners}) >= 10


def test_register_login_profile_and_delete_account(client: TestClient):
    reg = client.post(
        "/api/auth/register",
        json={
            "email": "ada@nativecadence.com",
            "username": "AdaPolyglot",
            "password": "password123",
            "native_lang": "English",
            "target_lang": "Spanish",
            "cefr_level": "A2",
        },
    )
    assert reg.status_code == 200
    data = reg.json()
    token = data["access_token"]
    assert data["user"]["username"] == "AdaPolyglot"
    assert data["user"]["xp"] == 25
    assert data["user"]["stats"]["deck_total"] == 3

    headers = {"Authorization": f"Bearer {token}"}
    me = client.get("/api/auth/me", headers=headers)
    assert me.status_code == 200

    upd = client.patch(
        "/api/profile",
        headers=headers,
        json={"target_lang": "French", "cefr_level": "B1", "daily_goal_xp": 150, "onboarding_completed": 1},
    )
    assert upd.status_code == 200
    assert upd.json()["user"]["target_lang"] == "French"
    assert upd.json()["user"]["cefr_level"] == "B1"
    assert upd.json()["user"]["onboarding_completed"] is True

    login = client.post("/api/auth/login", json={"email": "ada@nativecadence.com", "password": "password123"})
    assert login.status_code == 200

    bad = client.post("/api/auth/login", json={"email": "ada@nativecadence.com", "password": "wrong"})
    assert bad.status_code == 401

    dele = client.delete("/api/auth/account", headers=headers)
    assert dele.status_code == 200
    assert dele.json()["status"] == "deleted"

    after = client.get("/api/auth/me", headers=headers)
    assert after.status_code == 401


def test_guest_upgrade_deck_srs_and_billing(client: TestClient):
    guest = client.post(
        "/api/auth/guest",
        json={"native_lang": "English", "target_lang": "Japanese", "cefr_level": "A1"},
    )
    assert guest.status_code == 200
    token = guest.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    assert guest.json()["user"]["is_guest"] is True

    # Add flashcard
    add = client.post(
        "/api/deck",
        headers=headers,
        json={
            "word": "ありがとう",
            "language": "Japanese",
            "phonetic": "a-ri-ga-tou",
            "part_of_speech": "expression",
            "definition": "Thank you",
            "examples": ["いつもありがとうございます。 — Thank you as always."],
        },
    )
    assert add.status_code == 200

    deck = client.get("/api/deck", headers=headers).json()["cards"]
    assert any(c["word"] == "ありがとう" for c in deck)
    card_id = next(c["id"] for c in deck if c["word"] == "ありがとう")

    rev = client.post(f"/api/deck/{card_id}/review", headers=headers, json={"rating": "good"})
    assert rev.status_code == 200
    assert rev.json()["schedule"]["repetitions"] == 1
    assert rev.json()["schedule"]["interval_days"] == 1

    # Upgrade guest to registered account
    up = client.post(
        "/api/auth/upgrade-guest",
        headers=headers,
        json={"email": "upgraded@nativecadence.com", "username": "KenjiLearner", "password": "secretpassword"},
    )
    assert up.status_code == 200
    assert up.json()["user"]["is_guest"] is False
    assert up.json()["user"]["username"] == "KenjiLearner"

    # Pro preview billing flow
    checkout = client.post("/api/billing/checkout", headers=headers)
    assert checkout.status_code == 200
    assert checkout.json()["mode"] == "preview"

    pro = client.post("/api/billing/activate-demo-pro", headers=headers)
    assert pro.status_code == 200
    assert pro.json()["user"]["tier"] == "pro"


def test_coach_arena_dictionary_quiz_with_mocked_gemini(client: TestClient):
    reg = client.post(
        "/api/auth/guest",
        json={"native_lang": "English", "target_lang": "Spanish", "cefr_level": "A2"},
    )
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    mock_coach = {
        "reply": "¡Claro! ¿Qué café prefieres hoy?",
        "english_translation": "Of course! What coffee do you prefer today?",
        "phonetic_guide": "KLAH-roh! keh kah-FEH preh-FYEH-res oy?",
        "correction": "",
        "cultural_tip": "In Spain, asking for a 'café con leche' is standard in the morning.",
        "suggested_replies": ["Un café con leche, por favor.", "Quiero un espresso.", "¿Tienen té verde?"],
    }
    mock_arena = {
        "partner_reply": "¡Hola parce! Aquí en Bogotá está lloviendo un poco, ¿cómo va tu día?",
        "phonetic_guide": "OH-lah PAR-seh! ah-KEE en bo-go-TAH...",
        "translation": "Hi friend! Here in Bogota it's raining a bit, how is your day going?",
        "cultural_insight": "In Colombia, '¡qué más!' is a warm casual way to say 'what's up?'.",
        "moderator_feedback": "Tip: say 'me gustaría' instead of 'yo quiero' for extra politeness.",
    }
    mock_dict = {
        "word": "sobremesa",
        "language": "Spanish",
        "phonetic": "/so.βɾeˈme.sa/",
        "syllables": "so-bre-me-sa",
        "part_of_speech": "noun (feminine)",
        "register_tone": "Warm / Cultural",
        "definition": "The relaxed time spent chatting at the table after finishing a meal.",
        "nuance": "Represents unhurried connection with family and friends.",
        "examples": [
            {"target": "La sobremesa duró dos horas.", "translation": "The after-dinner conversation lasted two hours."},
            {"target": "Me encanta hacer sobremesa los domingos.", "translation": "I love lingering at the table on Sundays."},
        ],
        "collocations": ["hacer sobremesa", "larga sobremesa"],
    }
    mock_quiz = {
        "questions": [
            {
                "prompt": "What does 'sobremesa' refer to?",
                "options": ["Tablecloth", "Post-meal conversation", "Appetizer", "Bill"],
                "correct_index": 1,
                "explanation": "Sobremesa is lingering at the table talking after eating.",
                "target_word": "sobremesa",
            }
        ]
    }

    with (
        patch("app.main.gemini_service.coach_reply", return_value=mock_coach),
        patch("app.main.gemini_service.arena_exchange", return_value=mock_arena),
        patch("app.main.gemini_service.lookup_dictionary", return_value=mock_dict),
        patch("app.main.gemini_service.generate_quiz", return_value=mock_quiz),
    ):
        c_res = client.post(
            "/api/coach/chat",
            headers=headers,
            json={"message": "Hola, quiero un café", "target_lang": "Spanish", "scenario_id": "cafe"},
        )
        assert c_res.status_code == 200
        assert c_res.json()["turn"]["reply"] == mock_coach["reply"]

        msgs = client.get("/api/coach/messages?target_lang=Spanish&scenario_id=cafe", headers=headers)
        assert len(msgs.json()["messages"]) == 2

        a_res = client.post(
            "/api/arena/chat",
            headers=headers,
            json={"message": "Hola Mateo!", "target_lang": "Spanish", "partner_id": "mateo"},
        )
        assert a_res.status_code == 200
        assert a_res.json()["turn"]["moderator_feedback"]
        assert a_res.json()["turn"]["phonetic_guide"]
        assert a_res.json()["partner"]["accent"] == "Colombian Andean Spanish"

        a_msgs = client.get("/api/arena/messages?target_lang=Spanish&partner_id=mateo", headers=headers)
        assert a_msgs.status_code == 200
        assert any(m.get("phonetic") for m in a_msgs.json()["messages"] if m["role"] == "assistant")

        d_res = client.post(
            "/api/dictionary/lookup",
            headers=headers,
            json={"word": "sobremesa", "target_lang": "Spanish", "style": "Oxford Concise"},
        )
        assert d_res.status_code == 200
        assert d_res.json()["entry"]["syllables"] == "so-bre-me-sa"

        q_res = client.post(
            "/api/quiz/generate",
            headers=headers,
            json={"target_lang": "Spanish", "cefr_level": "A2"},
        )
        assert q_res.status_code == 200
        assert len(q_res.json()["quiz"]["questions"]) == 1

    comp = client.post("/api/quiz/complete", headers=headers, json={"target_lang": "Spanish", "score": 5, "total": 5})
    assert comp.status_code == 200
    assert comp.json()["xp_earned"] == 65


def test_contact_phrasebook_and_legal_routes(client: TestClient):
    pb = client.get("/api/phrasebook/Spanish")
    assert pb.status_code == 200
    assert len(pb.json()["phrases"]) >= 4

    contact = client.post(
        "/api/contact",
        json={"name": "Maya", "email": "maya@example.com", "subject": "Feedback", "message": "Love the new Native Cadence app!"},
    )
    assert contact.status_code == 200
    assert contact.json()["ticket_id"].startswith("NC-")

    priv = client.get("/privacy")
    assert priv.status_code == 200
    assert "Native Cadence Privacy Policy" in priv.text

    terms = client.get("/terms")
    assert terms.status_code == 200
    assert "Native Cadence Terms of Service" in terms.text

    deletion = client.get("/account-deletion")
    assert deletion.status_code == 200
    assert "DELETE /api/auth/account" in deletion.text


def test_tts_regional_accent_resolution(client: TestClient):
    guest = client.post(
        "/api/auth/guest",
        json={"native_lang": "English", "target_lang": "Spanish", "cefr_level": "A2"},
    )
    headers = {"Authorization": f"Bearer {guest.json()['access_token']}"}
    seen_voices: list[tuple[str, str]] = []

    class FakeCommunicate:
        def __init__(self, text: str, voice: str, rate: str = "+0%"):
            seen_voices.append((voice, rate))

        def stream_sync(self):
            yield {"type": "audio", "data": b"ID3-FAKE-MP3-BYTES" * 12}

    from app.gemini_service import gemini_service

    gemini_service._audio_cache.clear()
    gemini_service._gemini_tts_unavailable = True
    try:
        with patch("app.gemini_service.edge_tts.Communicate", FakeCommunicate):
            r_col = client.post(
                "/api/tts",
                headers=headers,
                json={"text": "¡Hola parce!", "language": "Spanish", "partner_id": "mateo", "rate": 0.75},
            )
            assert r_col.status_code == 200
            assert r_col.headers["x-cadence-voice"] == "es-CO-GonzaloNeural"
            assert r_col.headers["x-cadence-engine"] == "edge-tts"
            assert r_col.headers["x-cadence-tempo-applied"] == "true"

            r_mad = client.post(
                "/api/tts",
                headers=headers,
                json={"text": "¡Hola!", "language": "Spanish", "partner_id": "lucia-madrid", "rate": 1.0},
            )
            assert r_mad.status_code == 200
            assert r_mad.headers["x-cadence-voice"] == "es-ES-ElviraNeural"

            r_osa = client.post(
                "/api/tts",
                headers=headers,
                json={"text": "こんにちは！", "language": "Japanese", "partner_id": "haruto"},
            )
            assert r_osa.status_code == 200
            assert r_osa.headers["x-cadence-voice"] == "ja-JP-KeitaNeural"
    finally:
        gemini_service._gemini_tts_unavailable = False

    assert seen_voices == [
        ("es-CO-GonzaloNeural", "-25%"),
        ("es-ES-ElviraNeural", "+0%"),
        ("ja-JP-KeitaNeural", "+0%"),
    ]


def test_tts_gemini_v1beta_clean_and_engine_routing(client: TestClient):
    import base64
    from types import SimpleNamespace

    guest = client.post(
        "/api/auth/guest",
        json={"native_lang": "English", "target_lang": "Igbo", "cefr_level": "A2"},
    )
    headers = {"Authorization": f"Bearer {guest.json()['access_token']}"}

    gemini_calls: list[dict] = []
    edge_calls: list[str] = []
    client_init_kwargs: list[dict] = []

    fake_wav = b"RIFF" + b"\x00" * 40 + b"\x01\x02" * 60

    class FakeInteractions:
        def create(self, **kwargs):
            gemini_calls.append(kwargs)
            return SimpleNamespace(
                output_audio=SimpleNamespace(
                    data=base64.b64encode(fake_wav).decode("ascii"),
                    mime_type="audio/wav",
                )
            )

    class FakeGenAIClient:
        def __init__(self, **kwargs):
            client_init_kwargs.append(kwargs)
            self.interactions = FakeInteractions()

    class FakeEdgeCommunicate:
        def __init__(self, text: str, voice: str, rate: str = "+0%"):
            edge_calls.append(voice)

        def stream_sync(self):
            yield {"type": "audio", "data": b"ID3-FAKE-EDGE-BYTES" * 12}

    from app.config import settings
    from app.gemini_service import gemini_service

    prev_key = settings.GEMINI_API_KEY
    prev_tts_client = gemini_service._tts_client
    prev_unavailable = gemini_service._gemini_tts_unavailable
    settings.GEMINI_API_KEY = "test-key-for-v1beta-routing"
    gemini_service._tts_client = None
    gemini_service._gemini_tts_unavailable = False
    gemini_service._audio_cache.clear()
    try:
        with (
            patch("app.gemini_service.genai.Client", FakeGenAIClient),
            patch("app.gemini_service.edge_tts.Communicate", FakeEdgeCommunicate),
        ):
            # 1. Edo Male & Female use verified Extended Library voices with NO style drift annotations
            r_edo_m = client.post(
                "/api/tts",
                headers=headers,
                json={"text": "Kóyo! Ẹni mẹn ọre Osas.", "language": "Edo", "partner_id": "osas-benin"},
            )
            r_edo_f = client.post(
                "/api/tts",
                headers=headers,
                json={"text": "Ọb'ọ̀khiẹn! Ẹni mẹn ọre Adesuwa.", "language": "Edo", "partner_id": "adesuwa-benin"},
            )
            assert r_edo_m.status_code == 200
            assert r_edo_m.headers["x-cadence-engine"] == "gemini-tts"
            assert r_edo_m.headers["x-cadence-voice"] == "en-za-advisor-2"
            assert r_edo_f.headers["x-cadence-voice"] == "en-za-podcaster-6"

            # 2. Igbo state F & M voices
            r_igbo_f = client.post(
                "/api/tts",
                headers=headers,
                json={"text": "Ndewo! Aha m bụ Chiamaka.", "language": "Igbo", "partner_id": "chiamaka-awka"},
            )
            r_igbo_m = client.post(
                "/api/tts",
                headers=headers,
                json={"text": "Nnọọ! Abụ m Ikechukwu.", "language": "Igbo", "partner_id": "ikechukwu-umuahia"},
            )
            assert r_igbo_f.headers["x-cadence-voice"] == "en-za-podcaster-6"
            assert r_igbo_m.headers["x-cadence-voice"] == "en-za-commercial-1"

            # 3. Generic Voice Coach persona ("Aoede"/"Puck") resolves to language-native F/M Gemini voice
            r_coach_igbo_m = client.post(
                "/api/tts",
                headers=headers,
                json={"text": "Kedu ka ị mere?", "language": "Igbo", "voice": "Puck"},
            )
            r_coach_pa_f = client.post(
                "/api/tts",
                headers=headers,
                json={"text": "ਸਤ ਸ੍ਰੀ ਅਕਾਲ!", "language": "Punjabi", "voice": "Aoede"},
            )
            assert r_coach_igbo_m.headers["x-cadence-voice"] == "en-za-advisor-2"
            assert r_coach_pa_f.headers["x-cadence-voice"] == "pa-in-storyteller-1"

            # 4. Edge-preferred regional accents route to edge-tts BEFORE Gemini even when Gemini is healthy
            for pid, lang, expected_edge in [
                ("tunde-lagos", "English", "en-NG-AbeoNeural"),
                ("thando-durban", "Zulu", "zu-ZA-ThandoNeural"),
                ("tuti-bandung", "Sundanese", "su-ID-TutiNeural"),
                ("ariane-gva", "French", "fr-CH-ArianeNeural"),
                ("arnaud-antwerp", "Dutch", "nl-BE-ArnaudNeural"),
            ]:
                r_edge = client.post(
                    "/api/tts",
                    headers=headers,
                    json={"text": "Sample greeting", "language": lang, "partner_id": pid},
                )
                assert r_edge.status_code == 200
                assert r_edge.headers["x-cadence-engine"] == "edge-tts"
                assert r_edge.headers["x-cadence-voice"] == expected_edge
    finally:
        settings.GEMINI_API_KEY = prev_key
        gemini_service._tts_client = prev_tts_client
        gemini_service._gemini_tts_unavailable = prev_unavailable
        gemini_service._audio_cache.clear()

    assert client_init_kwargs and client_init_kwargs[0]["http_options"]["api_version"] == "v1beta"
    assert len(gemini_calls) == 6
    for call in gemini_calls:
        content_item = call["input"][0]["content"][0]
        assert "annotations" not in content_item
    assert edge_calls == [
        "en-NG-AbeoNeural",
        "zu-ZA-ThandoNeural",
        "su-ID-TutiNeural",
        "fr-CH-ArianeNeural",
        "nl-BE-ArnaudNeural",
    ]


def test_coach_start_phrasebook_cache_stripe_verify_and_daily_rollover(client: TestClient):
    from types import SimpleNamespace
    from app.config import settings
    from app.db import get_conn

    guest = client.post(
        "/api/auth/guest",
        json={"native_lang": "English", "target_lang": "Italian", "cefr_level": "A2"},
    )
    assert guest.status_code == 200
    token = guest.json()["access_token"]
    user_id = guest.json()["user"]["id"]
    headers = {"Authorization": f"Bearer {token}"}
    assert guest.json()["user"]["stats"]["deck_total"] == 3

    # Curated Italian phrasebook
    it_pb = client.get("/api/phrasebook/Italian", headers=headers)
    assert it_pb.status_code == 200
    assert it_pb.json()["source"] == "offline-curated"
    assert len(it_pb.json()["phrases"]) >= 4

    # AI-curated + cached phrasebook for language without static entry
    mock_phrases = [
        {"category": "Greetings", "phrase": "Hei!", "phonetic": "hey", "meaning": "Hi!"},
        {"category": "Polite", "phrase": "Kiitos!", "phonetic": "KEE-tos", "meaning": "Thank you!"},
    ]
    prev_key = settings.GEMINI_API_KEY
    settings.GEMINI_API_KEY = "test-key-for-phrasebook"
    try:
        with patch("app.main.gemini_service.generate_phrasebook", return_value=mock_phrases) as gen_pb:
            r1 = client.get("/api/phrasebook/Finnish", headers=headers)
            assert r1.status_code == 200
            assert r1.json()["source"] == "ai-curated"
            assert r1.json()["phrases"] == mock_phrases
            assert gen_pb.call_count == 1

            r2 = client.get("/api/phrasebook/Finnish", headers=headers)
            assert r2.status_code == 200
            assert r2.json()["source"] == "ai-cached"
            assert gen_pb.call_count == 1

            r3 = client.get("/api/phrasebook/Finnish?refresh=true", headers=headers)
            assert r3.status_code == 200
            assert gen_pb.call_count == 2
            assert gen_pb.call_args.kwargs.get("avoid_phrases") == ["Hei!", "Kiitos!"]
    finally:
        settings.GEMINI_API_KEY = prev_key

    # Deleting a flashcard returns updated user stats
    cards_before = client.get("/api/deck", headers=headers).json()["cards"]
    del_res = client.delete(f"/api/deck/{cards_before[0]['id']}", headers=headers)
    assert del_res.status_code == 200
    assert del_res.json()["status"] == "deleted"
    assert del_res.json()["user"]["stats"]["deck_total"] == len(cards_before) - 1

    # Quiz complete clamps score <= total
    q_comp = client.post("/api/quiz/complete", headers=headers, json={"target_lang": "Italian", "score": 9, "total": 5})
    assert q_comp.status_code == 200
    assert q_comp.json()["xp_earned"] == 65

    # Coach scene opener creates only assistant message (no fake user prompt)
    mock_opener = {
        "reply": "Buongiorno! Cosa desidera ordinare oggi?",
        "english_translation": "Good morning! What would you like to order today?",
        "phonetic_guide": "bwon-JOR-no!",
        "correction": "",
        "cultural_tip": "Saying 'Buongiorno' before noon is polite in Italian cafes.",
        "suggested_replies": ["Un espresso, per favore.", "Un cappuccino, grazie.", "Avete cornetti?"],
    }
    with patch("app.main.gemini_service.start_coach_scene", return_value=mock_opener):
        st = client.post("/api/coach/start", headers=headers, json={"target_lang": "Italian", "scenario_id": "cafe"})
        assert st.status_code == 200
        assert st.json()["turn"]["reply"] == mock_opener["reply"]
        msgs = client.get("/api/coach/messages?target_lang=Italian&scenario_id=cafe", headers=headers).json()["messages"]
        assert len(msgs) == 1
        assert msgs[0]["role"] == "assistant"

    # Stripe checkout session verification upgrades user tier
    prev_stripe_key = settings.STRIPE_SECRET_KEY
    prev_stripe_price = settings.STRIPE_PRICE_ID
    settings.STRIPE_SECRET_KEY = "sk_test_mock"
    settings.STRIPE_PRICE_ID = "price_test_mock"
    try:
        fake_session = SimpleNamespace(
            payment_status="paid",
            metadata={"user_id": str(user_id)},
            client_reference_id=str(user_id),
        )
        with patch("app.main.stripe.checkout.Session.retrieve", return_value=fake_session):
            ver = client.post("/api/billing/verify-session", headers=headers, json={"session_id": "cs_test_123"})
            assert ver.status_code == 200
            assert ver.json()["user"]["tier"] == "pro"

        wrong_session = SimpleNamespace(
            payment_status="paid",
            metadata={"user_id": "999999"},
            client_reference_id="999999",
        )
        with patch("app.main.stripe.checkout.Session.retrieve", return_value=wrong_session):
            bad = client.post("/api/billing/verify-session", headers=headers, json={"session_id": "cs_test_other"})
            assert bad.status_code == 403
    finally:
        settings.STRIPE_SECRET_KEY = prev_stripe_key
        settings.STRIPE_PRICE_ID = prev_stripe_price

    # Daily XP resets on a new UTC date when reading profile
    with get_conn() as conn:
        conn.execute("UPDATE users SET daily_xp = 80, last_active_date = '2020-01-01' WHERE id = ?", (user_id,))
    me_after = client.get("/api/auth/me", headers=headers).json()["user"]
    assert me_after["daily_xp"] == 0
    assert me_after["streak_days"] == 0


def test_pwa_manifest_mime_and_shortcut(client: TestClient):
    r = client.get("/manifest.webmanifest")
    if r.status_code == 200:
        assert "application/manifest+json" in r.headers.get("content-type", "")
        manifest = r.json()
        urls = [s["url"] for s in manifest.get("shortcuts", [])]
        assert "/?tab=lexicon&sub=dojo" in urls

    fav = client.get("/favicon.ico")
    assert fav.status_code in {200, 204}
    assert "text/html" not in fav.headers.get("content-type", "")


def test_rate_limiting_and_security_headers(client: TestClient):
    from app.config import settings
    from app.rate_limit import rate_limiter

    health = client.get("/api/health")
    assert health.status_code == 200
    assert health.headers.get("x-content-type-options") == "nosniff"
    assert health.headers.get("referrer-policy") == "strict-origin-when-cross-origin"

    guest = client.post(
        "/api/auth/guest",
        json={"native_lang": "English", "target_lang": "Spanish", "cefr_level": "A2"},
    )
    headers = {"Authorization": f"Bearer {guest.json()['access_token']}"}

    mock_dict = {
        "word": "hola",
        "language": "Spanish",
        "phonetic": "/ˈo.la/",
        "syllables": "ho-la",
        "part_of_speech": "interjection",
        "register_tone": "Casual",
        "definition": "Hello",
        "nuance": "Universal greeting",
        "examples": [{"target": "¡Hola!", "translation": "Hello!"}],
        "collocations": ["hola a todos"],
    }

    prev_ai_limit = settings.RATE_LIMIT_AI_PER_MIN
    prev_auth_limit = settings.RATE_LIMIT_AUTH_PER_MIN
    settings.RATE_LIMIT_AI_PER_MIN = 2
    settings.RATE_LIMIT_AUTH_PER_MIN = 2
    rate_limiter.clear()
    try:
        with patch("app.main.gemini_service.lookup_dictionary", return_value=mock_dict):
            assert client.post("/api/dictionary/lookup", headers=headers, json={"word": "hola", "target_lang": "Spanish"}).status_code == 200
            assert client.post("/api/dictionary/lookup", headers=headers, json={"word": "hola", "target_lang": "Spanish"}).status_code == 200
            limited = client.post("/api/dictionary/lookup", headers=headers, json={"word": "hola", "target_lang": "Spanish"})
            assert limited.status_code == 429
            assert int(limited.headers.get("retry-after", "0")) >= 1

        assert client.post("/api/auth/login", json={"email": "x@y.com", "password": "wrong"}).status_code == 401
        assert client.post("/api/auth/login", json={"email": "x@y.com", "password": "wrong"}).status_code == 401
        auth_limited = client.post("/api/auth/login", json={"email": "x@y.com", "password": "wrong"})
        assert auth_limited.status_code == 429
    finally:
        settings.RATE_LIMIT_AI_PER_MIN = prev_ai_limit
        settings.RATE_LIMIT_AUTH_PER_MIN = prev_auth_limit
        rate_limiter.clear()


def test_translate_shared_quiz_and_gender_voice_alignment(client: TestClient):
    from app.config import PARTNER_BY_ID, resolve_edge_voice, resolve_partner
    from app.gemini_service import GeminiService, gemini_service

    # Legacy alias & live French Edge-TTS voice check
    assert resolve_partner("diego-milan", "Italian")["id"] == "marco-milan"
    assert PARTNER_BY_ID["camille"]["edge_voice"] == "fr-FR-YvetteNeural"
    assert resolve_edge_voice("French", "male") == "fr-FR-YvesNeural"
    assert resolve_edge_voice("French", "Aoede") == "fr-FR-YvetteNeural"
    assert GeminiService._clean_speech_for_audio("¡Hola **amigo**! ☕🎉 `café`") == "¡Hola amigo! café"

    guest = client.post(
        "/api/auth/guest",
        json={"native_lang": "English", "target_lang": "Spanish", "cefr_level": "B1"},
    )
    assert guest.status_code == 200
    headers = {"Authorization": f"Bearer {guest.json()['access_token']}"}

    mock_tr = {
        "detected_source": "English",
        "translated_text": "¿Me invitas a un cafecito?",
        "phonetic": "meh een-VEE-tahs ah oon kah-feh-SEE-toh",
        "literal_meaning": "Do you treat me to a little coffee?",
        "cool_alternative": "¿Nos tomamos un tinto?",
        "when_to_use": "Warm casual invite popular in Latin America.",
    }
    with patch("app.main.gemini_service.translate_phrase", return_value=mock_tr):
        tr = client.post(
            "/api/translate",
            headers=headers,
            json={"text": "Want to grab a coffee?", "source_lang": "English", "target_lang": "Spanish", "tone": "street"},
        )
    assert tr.status_code == 200
    assert tr.json()["translation"]["translated_text"] == "¿Me invitas a un cafecito?"
    assert tr.json()["user"]["xp"] >= 3

    sample_questions = [
        {
            "prompt": "What does '¡Qué chévere!' mean?",
            "options": ["How cool!", "Where is it?", "Check please", "Good night"],
            "correct_index": 0,
            "explanation": "Common enthusiastic phrase in Colombia.",
            "target_word": "¡Qué chévere!",
        }
    ]
    shared = client.post(
        "/api/quiz/share",
        headers=headers,
        json={
            "target_lang": "Spanish",
            "cefr_level": "B1",
            "topic": "Street Slang",
            "questions": sample_questions,
            "score": 1,
        },
    )
    assert shared.status_code == 200
    share_code = shared.json()["share_code"]
    assert share_code.startswith("NCQ-")
    assert f"?quiz={share_code}" in shared.json()["share_url"]

    fetched = client.get(f"/api/quiz/shared/{share_code}")
    assert fetched.status_code == 200
    assert fetched.json()["topic"] == "Street Slang"
    assert len(fetched.json()["questions"]) == 1

    done = client.post(
        "/api/quiz/complete",
        headers=headers,
        json={"target_lang": "Spanish", "score": 1, "total": 1, "share_code": share_code},
    )
    assert done.status_code == 200

    fetched_after = client.get(f"/api/quiz/shared/{share_code}")
    assert fetched_after.json()["plays_count"] >= 2

    # Smoke clean cache attribute access
    gemini_service._audio_cache.clear()
