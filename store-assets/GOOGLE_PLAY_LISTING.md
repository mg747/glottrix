# Glottrix — Google Play Console Submission Package

## Store Listing Copy
- **App Name (30 chars max):** Glottrix: AI Language Coach
- **Package Name:** `app.glottrix.mobile`
- **Category:** Education
- **Short Description (80 chars max):** Master 60+ languages with AI voice roleplay, accent scoring & smart flashcards.
- **Full Description:**
Break through textbook paralysis and start speaking from day one with **Glottrix** — an all-in-one AI language immersion studio covering 60+ world and heritage languages.

**KEY FEATURES:**
- **Live Voice & Pronunciation Coach:** Record yourself in 8+ real-world roleplay scenarios and receive an instant clarity score, gentle corrections, tap-to-reply hints, and neural voice playback.
- **Global Cultural Arena:** Practice natural chats with AI Cultural Partners across cities worldwide, backed by a real-time Neural Moderator that teaches authentic idioms.
- **Snap & Learn Camera Translation:** Snap photos of menus, signs, or notes to translate phrases and turn them into flashcards in one tap.
- **Smart Dictionary & SM-2 Flashcards:** Explore phonetics, register, and nuance across 5 editorial dictionary styles, then review with SM-2 spaced repetition.
- **Offline Travel Phrasebooks & Daily Streaks:** Essential phrases cached offline so you are always prepared on the go.

## Google Play Data Safety Form Guide
- **Data collected:** Account info (email/username if registered; optional via Explorer Mode), user-generated practice messages/audio/images sent transiently for AI feedback, app activity (XP/streaks/flashcards).
- **Is data encrypted in transit?** Yes (HTTPS / TLS).
- **Do you provide a way for users to request data deletion?** Yes — in-app via **Profile → Delete Account & All Data** (`DELETE /api/auth/account`), plus support contact at `/privacy`.
- **Is data sold or shared for advertising?** No.

## Required Android Manifest Permissions (`android/app/src/main/AndroidManifest.xml`)
- `android.permission.INTERNET`
- `android.permission.RECORD_AUDIO`
- `android.permission.CAMERA`

## Graphics Ready in `store-assets/`
- `store-assets/play-icon-512.png` — 512×512 Hi-res Store Icon
- `store-assets/feature-graphic-1024x500.png` — 1024×500 Feature Graphic
- `store-assets/splash-2732.png` — Splash Screen Master

## Release Build Steps (Android Studio)
1. `frontend/.env.production` is configured with `VITE_API_BASE_URL=https://glottrix-production.up.railway.app`.
2. Run `cd frontend && npm run cap:sync`.
3. Open `frontend/android` in Android Studio (`npx cap open android`), or download the CI debug APK from GitHub Actions.
4. Choose **Build → Generate Signed Bundle / APK → Android App Bundle (.aab)** and upload to Google Play Console.
