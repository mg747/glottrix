# Native Cadence — Google Play Console Submission Package

## 1. App Identity & Target Compliance (Dec 2026)
- **App Name (30 chars max):** Native Cadence: Language App
- **Package Name:** `app.nativecadence.mobile`
- **Version:** `1.0` (`versionCode = 1`)
- **Android SDK Targets:** `compileSdkVersion = 36` · `targetSdkVersion = 36` (Android 16 compliant) · `minSdkVersion = 22`
- **Category:** Education
- **Pricing & Monetization:** **Free** (v1.0 mobile binary has all core practice tools unlocked with no external Stripe or simulated upgrade triggers)
- **Privacy Policy URL:** https://nativecadence.com/privacy
- **Account Deletion URL:** https://nativecadence.com/account-deletion
- **App Website:** https://nativecadence.com/
- **Support Email:** support@nativecadence.com

## 2. Store Listing Copy
- **Short Description (80 chars max):**
  `Speak 60+ languages with AI voice coaching, accent scoring & smart flashcards.`
- **Full Description:**
Break through textbook paralysis and start speaking from day one with **Native Cadence** — an all-in-one language and pronunciation studio covering 60+ world and heritage languages.

**KEY FEATURES:**
- **Live Voice & Pronunciation Coach:** Record yourself in real-world roleplay scenarios and receive an instant clarity score, gentle corrections, tap-to-reply hints, and crystal-clear gender-matched voice playback.
- **Natural & Cultural Translator:** Translate everyday phrases across Casual, Polite, Street/Slang, and Business vibes with syllable-stress phonetics, cool native alternatives, and instant audio.
- **Cultural Exchange Partners:** Practice everyday chats with regional partners across cities worldwide — featuring gender-aligned 3D studio portraits and an inline Language Moderator for natural idioms.
- **Snap & Learn Camera Translation:** Snap photos of menus, signs, or notes to translate phrases and save them into flashcards in one tap.
- **Smart Dictionary & Shuffled SM-2 Dojo:** Explore nuance across 5 editorial styles, then review with shuffled SM-2 spaced repetition, reverse card mode, auto-audio, and recall combos.
- **Quiz Studio & Shareable Challenges:** Generate custom 5–12 question drills on any topic and share challenge links with friends.
- **Offline Travel Phrasebooks & Daily Streaks:** Essential phrases cached offline so you are always prepared on the go.

## 3. Google Play Policy Declarations
### Data Safety Form
- **Does your app collect or share user data?** Yes
- **Is all user data encrypted in transit?** Yes (HTTPS / TLS)
- **Account creation & deletion:** App supports optional registration AND instant **Try Free as Guest** exploration. Users can permanently delete their account and all data in-app (**Profile -> Danger Zone -> Delete Account & All Data**, calling `DELETE /api/auth/account`) or via https://nativecadence.com/account-deletion.
- **Data types collected (App functionality & Personalization only — NOT sold or shared for ads):**
  - Personal info: Name / Email address (only if registered; optional in Guest Mode)
  - User content: Practice text/audio/photos sent securely for coaching & translation
  - App activity: Language level, daily XP, streaks, and saved flashcard decks

### App Access (For Play Reviewers)
- Reviewers do **not** need special test credentials: tap **"Try Free as Guest (No Signup Needed)"** on launch to immediately access all features, or register with any test email.

### Permissions Declaration (`android/app/src/main/AndroidManifest.xml`)
- `android.permission.INTERNET` — Live coaching, dictionary lookups, cloud sync
- `android.permission.RECORD_AUDIO` & `MODIFY_AUDIO_SETTINGS` — Optional Voice Coach spoken pronunciation feedback (prompted on user action)
- `android.permission.CAMERA` — Optional Snap & Learn menu/sign translation (prompted on user action)

## 4. Upload-Ready Graphic Assets (`store-assets/`)
- **App Icon (512x512):** `store-assets/play-icon-512.png`
- **Feature Graphic (1024x500):** `store-assets/feature-graphic-1024x500.png`
- **Phone Screenshots (1080x1920, 9:16):**
  - `store-assets/screenshots/phone-01-hub.png`
  - `store-assets/screenshots/phone-02-voice-coach.png`
  - `store-assets/screenshots/phone-03-partners.png`
  - `store-assets/screenshots/phone-04-dojo.png`
  - `store-assets/screenshots/phone-05-onboarding.png`
- **10-inch Tablet Screenshots (1600x2560):**
  - `store-assets/screenshots/tablet-01-hub.png`
  - `store-assets/screenshots/tablet-02-coach.png`

## 5. Building & Signing Your Play Release Bundle (`.aab`)
GitHub Actions workflow `.github/workflows/ci.yml` (`Android Play AAB & Debug APK`) automatically builds `app-release.aab` targeting Android 16 (`targetSdkVersion = 36`).

### Step A — Generate an Upload Keystore (once, locally or in Android Studio)
If using JDK `keytool` (or **Android Studio -> Build -> Generate Signed App Bundle**):
```bash
keytool -genkeypair -v -keystore nativecadence-upload.jks -alias nativecadence -keyalg RSA -keysize 2048 -validity 10000
```
*(Keep `nativecadence-upload.jks` backed up safely outside git — it is gitignored.)*

### Step B — Sign Automatically in GitHub Actions (Recommended)
Add these 4 **Repository Secrets** in `https://github.com/mg747/native-cadence` (**Settings -> Secrets and variables -> Actions**):
1. `ANDROID_KEYSTORE_BASE64` — Base64 output of `nativecadence-upload.jks` (`[Convert]::ToBase64String([IO.File]::ReadAllBytes("nativecadence-upload.jks"))` in PowerShell or `base64 -w0` on macOS/Linux)
2. `ANDROID_KEYSTORE_PASSWORD` — Keystore password
3. `ANDROID_KEY_ALIAS` — `nativecadence`
4. `ANDROID_KEY_PASSWORD` — Key password

Re-run the **Native Cadence CI & Android Build** workflow and download the **`nativecadence-android-play-aab`** artifact (`app-release.aab`).

### Step C — Upload to Google Play Console
1. Open Google Play Console -> **Create app** -> Name: `Native Cadence: Language App`, Free, Education.
2. Complete App Content (Privacy Policy, Data Safety, Ads = No, Content Rating, Target Audience = 13+/All Ages per your store preference).
3. Upload the `.aab` into **Testing -> Internal testing** first to opt in to **Play App Signing**, verify on device, then promote to **Production**.
