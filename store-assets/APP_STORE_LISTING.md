# Native Cadence — Apple App Store Connect Submission Package

## Core App Metadata
- **App Name:** Native Cadence: Language Coach
- **Subtitle (30 chars max):** Speak Naturally. Sound fluent.
- **Bundle ID:** `app.nativecadence.mobile`
- **Primary Category:** Education
- **Secondary Category:** Reference
- **Age Rating:** 4+ (No objectionable content; AI conversations are moderated)
- **Privacy Policy URL:** `https://glottrix-production.up.railway.app/privacy` (served automatically by the backend at `/privacy`)
- **Support URL / Marketing URL:** `https://glottrix-production.up.railway.app/` (in-app Contact Support also logs tickets to `/api/contact`)

## Promotional Text (170 chars)
Speak any of 60+ languages from day one! Practice realistic AI voice roleplays with clarity scores, scan real-world menus via Snap & Learn, and retain vocabulary with flashcards.

## Keywords (100 chars max)
language,learn spanish,french,japanese,ai tutor,pronunciation,flashcards,translator,vocabulary,speech

## Full Description
Master 60+ global and heritage languages — from Spanish, French, Japanese, Korean, and Mandarin to Igbo, Yoruba, Swahili, Arabic, and Irish — with **Native Cadence**, your interactive language and pronunciation studio.

**WHY LEARNERS LOVE NATIVE CADENCE:**
- **1-on-1 Voice & Roleplay Coach:** Step into real-world scenarios (Artisan Cafe, Transit Directions, Night Market Bargaining, Tech Job Interviews, Doctor Visits). Speak into your mic for an instant Clarity Score (0–100%), practical accent coaching, and adjustable 0.75x / 1.0x / 1.15x natural voice playback.
- **Cultural Exchange Partners:** Chat with curated regional partners from Bogota, Lyon, Osaka, Lagos, Berlin, Seoul, and Cairo while our built-in Language Tip moderator gives gentle, inline grammar feedback.
- **Snap & Learn Visual Translator:** Point your camera at a restaurant menu, street sign, or book page to extract phrases, phonetics, and cultural context — and save any word straight to your study deck.
- **Smart Dictionary & SM-2 Flashcard Dojo:** Look up words across five editorial styles (Oxford Concise, Cambridge Learner, Collins Nuance, Street & Slang, Etymology & Roots) and review them with scientifically timed SM-2 spaced repetition.
- **Offline Survival Phrasebooks & Blitz Quizzes:** Essential travel phrases stay cached offline, while 5-question micro-quizzes keep daily streaks alive.

## App Store Review Notes & Compliance Checklist
- **Guideline 5.1.1 (Account Optional Exploration):** Reviewers and users can tap **"Try Free as Guest (No Signup Needed)"** immediately on launch, OR create/upgrade a permanent account anytime.
- **Guideline 5.1.1(v) (Account Deletion):** Built-in permanent deletion at **Profile → Danger Zone → Delete Account & All Data** (`DELETE /api/auth/account`).
- **Required iOS `Info.plist` Keys (verified in `ios/App/App/Info.plist`):**
  - `NSMicrophoneUsageDescription`: "Native Cadence uses your microphone to transcribe your spoken language practice and evaluate pronunciation clarity."
  - `NSCameraUsageDescription`: "Native Cadence uses your camera for Snap & Learn to translate real-world signs, menus, and text."
  - `NSPhotoLibraryUsageDescription`: "Native Cadence lets you choose saved photos of menus or notes for Snap & Learn visual translation."

## Store Visual Assets Ready in `store-assets/`
- `store-assets/icon-1024.png` — 1024×1024 opaque RGB PNG (no alpha channel)
- `store-assets/splash-2732.png` — 2732×2732 launch splash asset
