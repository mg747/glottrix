# Native Cadence — Speak Naturally. Connect Worldwide.

Full-stack AI language & pronunciation studio built for **Web, Installable PWA, Google Play (Android), and Apple App Store (iOS)**.

## Architecture
- **`backend/`** — Python 3.12 + FastAPI + SQLite (`DB_PATH` configurable, `/app/data/glottrix.db` in Railway persistent volume) + official `google-genai` SDK (`gemini-3.8-flash` & `gemini-3.8-flash-tts` with gender-matched `edge-tts` & `gTTS` fallback) + SM-2 spaced repetition + JWT Auth + shareable challenges + serves built SPA in production.
- **`frontend/`** — React 18 + TypeScript + Vite + Tailwind CSS + Dark/Light themes + 3D Studio Icons & Gender-Aligned 3D Partner Portraits + PWA (`manifest.webmanifest`, `sw.js`) + Capacitor (`android/` & `ios/` native wrappers).
- **`store-assets/`** — App Store & Google Play icons (`1024x1024`, `512x512`, `1024x500` feature graphic, `2732x2732` splash), `1080x1920` phone & `1600x2560` tablet screenshots, plus full submission checklists.

## Core Features
1. **1-on-1 Voice & Roleplay Coach** — 8+ real-world roleplay scenarios across 60+ languages, live microphone pronunciation clarity scoring (0–100%), adjustable natural voice playback (`0.75x / 1.0x / 1.15x`), toggleable translations, cultural notes, and tap-to-reply suggestions.
2. **Cultural Exchange Partners** — Chat with 103 curated regional city partners with gender-aligned 3D studio portraits and authentic voices while an inline Language Moderator shares grammar tips and idioms.
3. **Natural Translator, Smart Dictionary, Shuffled SM-2 Dojo & Snap & Learn** — Bidirectional natural/street-smart translator, 5 editorial dictionary styles, 3D flip-card SM-2 spaced repetition with deck shuffle, and camera/photo visual translation.
4. **Custom Quiz Generator, Share Challenges & Offline Travel Phrasebook** — Generate custom topic/level/length quizzes, share challenge links (`/?quiz=NCQ-...`), build streaks, and access locally cached survival phrases offline.
5. **Store Compliance Built-In** — Try Free as Guest (no signup wall), guest-to-account upgrade, Contact Support ticket logging, `/privacy`, `/terms`, `/account-deletion`, and one-click permanent account deletion (`DELETE /api/auth/account`).

## Local Development
### 1. Backend
```powershell
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

### 2. Frontend (Dev)
```powershell
cd frontend
npm run dev
```
Open `http://localhost:5173`.

## Single-Server Production & Web Cloud Deploy (Docker / Render / Railway)
1. Build frontend: `cd frontend && npm run build:local` (or `npm run build` in clean Docker/CI)
2. Start backend (automatically serves `frontend/dist` + `/api/*` + `/privacy` + `/terms`):
   ```powershell
   cd backend
   .\.venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8000
   ```
   Or deploy via `Dockerfile` / `render.yaml` / `railway.json` / `docker-compose up --build`.

## Mobile App Store Packaging (Android & iOS)
1. Set `VITE_API_BASE_URL` in `frontend/.env.production` to your live HTTPS backend URL.
2. Sync native wrappers:
   ```powershell
   cd frontend
   npm run cap:sync
   ```
3. **Google Play:** Open `frontend/android` in Android Studio and build a signed `.aab` (`store-assets/GOOGLE_PLAY_LISTING.md`).
4. **Apple App Store:** Open `frontend/ios` in Xcode on macOS and archive for TestFlight / App Store Connect (`store-assets/APP_STORE_LISTING.md`).
