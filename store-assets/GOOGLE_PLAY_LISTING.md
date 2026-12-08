# Native Cadence — Google Play Console Submission Package

## Store Listing Copy
- **App Name (30 chars max):** Native Cadence: Language App
- **Package Name:** `app.nativecadence.mobile`
- **Category:** Education
- **Short Description (80 chars max):** Speak 60+ languages with AI voice coaching, accent scoring & smart flashcards.
- **Full Description:**
Break through textbook paralysis and start speaking from day one with **Native Cadence** — an all-in-one language and pronunciation studio covering 60+ world and heritage languages.

**KEY FEATURES:**
- **Live Voice & Pronunciation Coach:** Record yourself in 8+ real-world roleplay scenarios and receive an instant clarity score, gentle corrections, tap-to-reply hints, and natural voice playback.
- **Cultural Exchange Partners:** Practice everyday chats with regional partners across cities worldwide, backed by a real-time Language Moderator that shares natural idioms and cultural tips.
- **Snap & Learn Camera Translation:** Snap photos of menus, signs, or notes to translate phrases and save them into flashcards in one tap.
- **Smart Dictionary & SM-2 Flashcards:** Explore phonetics, register, and nuance across 5 editorial dictionary styles, then retain them with SM-2 spaced repetition.
- **Offline Travel Phrasebooks & Daily Streaks:** Essential phrases cached offline so you are always prepared on the go.

## Google Play Data Safety Form Guide
- **Data collected:** Account info (email/username if registered; optional via Guest Mode), user-generated practice messages/audio/images sent over TLS for coaching/translation, app activity (XP/streaks/flashcards).
- **Is data encrypted in transit?** Yes (HTTPS / TLS).
- **Do you provide a way for users to request data deletion?** Yes — in-app via **Profile → Delete Account & All Data** (`DELETE /api/auth/account`), plus support contact at `https://nativecadence.com/privacy`.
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
1. `frontend/.env.production` is configured with `VITE_API_BASE_URL=https://nativecadence.com`.
2. Run `cd frontend && npm run cap:sync`.
3. Open `frontend/android` in Android Studio (`npx cap open android`), or download the CI debug APK from GitHub Actions.
4. Choose **Build → Generate Signed Bundle / APK → Android App Bundle (.aab)** and upload to Google Play Console.
