# Glottrix — Apple App Store Connect Submission Package

## Core App Metadata
- **App Name:** Glottrix: AI Language Coach
- **Subtitle (30 chars max):** Speak Fluently. Think Globally
- **Bundle ID:** `app.glottrix.mobile`
- **Primary Category:** Education
- **Secondary Category:** Reference
- **Age Rating:** 4+ (No objectionable content; AI conversations are moderated)
- **Privacy Policy URL:** `https://glottrix-production.up.railway.app/privacy` (served automatically by the backend at `/privacy`)
- **Support URL / Marketing URL:** `https://glottrix-production.up.railway.app/` (in-app Contact Support also logs tickets to `/api/contact`)

## Promotional Text (170 chars)
Speak any of 60+ languages from day one! Practice live AI voice roleplays with clarity scores, scan real-world menus via Snap & Learn, and lock vocabulary with SM-2 flashcards.

## Keywords (100 chars max)
language,learn spanish,french,japanese,ai tutor,pronunciation,flashcards,translator,vocabulary,speech

## Full Description
Master 60+ global and heritage languages — from Spanish, French, Japanese, Korean, and Mandarin to Igbo, Yoruba, Swahili, Arabic, and Irish — with **Glottrix**, your interactive AI fluency studio.

**WHY LEARNERS LOVE GLOTTRIX:**
- **1-on-1 AI Voice & Roleplay Studio:** Step into real-world scenarios (Artisan Cafe, Transit Directions, Night Market Bargaining, Tech Job Interviews, Doctor Visits). Speak into your mic for an instant Clarity Score (0–100%), actionable accent coaching, and adjustable 0.75x / 1.0x / 1.15x neural voice playback.
- **Global Cultural Exchange Arena:** Chat with curated AI Cultural Partners from Bogota, Lyon, Osaka, Lagos, Berlin, Seoul, and Cairo while our Neural Moderator gives gentle, inline grammar feedback.
- **Snap & Learn Visual Translator:** Point your camera at a restaurant menu, street sign, or book page to extract phrases, phonetics, and cultural tips — and save any word straight to your study deck.
- **Smart Lexicon & SM-2 Flashcard Dojo:** Look up words across five editorial styles (Oxford Concise, Cambridge Learner, Collins Nuance, Street & Slang, Etymology & Roots) and master them with scientifically timed SM-2 spaced repetition.
- **Offline Survival Phrasebooks & Blitz Quizzes:** Essential travel phrases stay cached offline, while 5-question AI Blitz Quizzes keep streaks alive.

## App Store Review Notes & Compliance Checklist
- **Guideline 5.1.1 (Account Optional Exploration):** Reviewers and users can tap **"Instant Explorer Mode (No Signup Needed)"** immediately on launch, OR sign up / convert guest sessions anytime.
- **Guideline 5.1.1(v) (Account Deletion):** Built-in permanent deletion at **Profile → Danger Zone → Delete Account & All Data** (`DELETE /api/auth/account`).
- **Required iOS `Info.plist` Keys (verified in `ios/App/App/Info.plist`):**
  - `NSMicrophoneUsageDescription`: "Glottrix uses your microphone to transcribe your spoken language practice and evaluate pronunciation clarity."
  - `NSCameraUsageDescription`: "Glottrix uses your camera for Snap & Learn to translate real-world signs, menus, and text."
  - `NSPhotoLibraryUsageDescription`: "Glottrix lets you choose saved photos of menus or notes for Snap & Learn visual translation."

## Store Visual Assets Ready in `store-assets/`
- `store-assets/icon-1024.png` — 1024×1024 opaque RGB PNG (no alpha channel)
- `store-assets/splash-2732.png` — 2732×2732 launch splash asset
