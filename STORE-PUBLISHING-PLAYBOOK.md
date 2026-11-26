# Gym Log — Multi-Store Publishing Playbook (`$0` Stores + Google Play + iOS)

This playbook documents how to ship **Gym Log** (`io.github.cuongphamisb.gymlog`) across **$0 distribution channels** first and **Google Play** when ready, with **zero feature regressions** on Xiaomi 14 Ultra + Xiaomi Watch S4 and **zero policy rejections**.

> **KEYSTORE INVARIANT (CRITICAL)**
> Signing credentials live in `C:\Users\Admin\.gymlog\` and GitHub Actions secrets `ANDROID_KEYSTORE_B64` / `ANDROID_KEYSTORE_PASSWORD` (alias `gymlog`, PKCS#12).
> **NEVER regenerate, re-key, or overwrite this keystore.** Changing the signing certificate breaks over-the-top APK updates on Xiaomi 14 Ultra and permanently locks out store package updates.

---

## 1. Distribution Matrix & Cost Breakdown

| Channel | Developer Fee | Artifact / Source | Target Audience | Key Advantage |
|---|---|---|---|---|
| **GitHub Releases + Direct APK** | **$0** | `GymLog.apk` (`sideloadRelease`) | Xiaomi / Android power users | Instant updates on push to `main`; keeps `USE_EXACT_ALARM` + Xiaomi Watch QR + Health Connect |
| **Samsung Galaxy Store** | **$0** | `GymLog.apk` (`sideloadRelease`) | Samsung Galaxy phones & tablets (VN + global) | Free commercial/indie seller account; accepts signed APK directly with `USE_EXACT_ALARM` |
| **Obtainium / IzzyOnDroid** | **$0** | GitHub Releases (`GymLog.apk`) + `fastlane/` | Privacy-conscious Android users | Zero trackers, zero ads, 100% reproducible open repo; auto-pulls `fastlane/metadata/android/` |
| **Microsoft Store (PWABuilder)** | **$0** (Individual) | `https://cuongphamisb.github.io/gym-log/` | Windows 11 laptops/tablets | Individual MSA account fee waived by Microsoft; wraps live GitHub Pages PWA in 5 minutes |
| **iOS / iPadOS Guided Standalone PWA** | **$0** | `https://cuongphamisb.github.io/gym-log/` + `js/install-guide.js` | iPhone & iPad lifters | Bypasses `$99/yr` Apple fee; guided Share → Add to Home Screen flow + `navigator.storage.persist()` |
| **Google Play Store** | **$25** (one-time) | `GymLog-play.aab` (`playRelease`) | Global Android Play users + Play Health Connect | Official Play listing; uses `play` flavor manifest overlay for 0 policy rejections |

> **Note:** Amazon Appstore is omitted because Amazon shut down its Appstore on general Android devices in August 2025. Focus `$0` Android distribution on GitHub Releases, Samsung Galaxy Store, and Obtainium/IzzyOnDroid first, validate retention, then expand to Google Play (`$25`) and optionally native iOS (`$99/yr` via `ios-capacitor-setup.md`).

---

## 2. Android Dual-Flavor Architecture (`sideload` vs `play`)

Exact Gradle and CI patch details for Stage 2 Integrator live in `tools/play-flavor-spec.md`.

### `sideload` Flavor (`./gradlew assembleSideloadRelease` → `GymLog.apk`)
- **Used for**: Xiaomi 14 Ultra, GitHub Releases (`releases/latest/download/GymLog.apk`), Samsung Galaxy Store, Obtainium, and IzzyOnDroid.
- **Manifest (`android/app/src/main/AndroidManifest.xml`)**:
  - Retains `android.permission.USE_EXACT_ALARM` + `SCHEDULE_EXACT_ALARM` for exact rest-timer wakeup notifications even under aggressive HyperOS battery management.
  - Retains `<queries><package android:name="com.xiaomi.wearable" /></queries>` so one-tap **"Mở Mi Fitness"** wakes Mi Fitness (`3.52.0i`) and syncs on resume.
  - Retains `android.permission.health.READ_HEALTH_DATA_HISTORY` and read-only Health Connect permissions while stripping all 23 `WRITE_*` permissions.

### `play` Flavor (`./gradlew bundlePlayRelease` → `GymLog-play.aab`)
- **Used for**: Google Play Console (Internal, Closed Testing, and Production tracks).
- **Manifest Overlay (`android/app/src/play/AndroidManifest.xml`)**:
  1. **Removes `USE_EXACT_ALARM` and `SCHEDULE_EXACT_ALARM` via `tools:node="remove"`**:
     - Google Play's Exact Alarm policy automatically rejects non-alarm-clock/non-calendar apps declaring `USE_EXACT_ALARM`.
     - Verified in `node_modules/@capacitor/local-notifications/.../LocalNotificationManager.kt` (lines 357–370): when exact alarms are unavailable, `schedule({ allowWhileIdle: true })` automatically falls back to `AlarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP)` with zero crashes, while the in-app 500ms rest countdown and `navigator.wakeLock` run identically during workouts.
  2. **Removes 15 unused `@capgo/capacitor-health` `READ_*` permissions via `tools:node="remove"`**:
     - `@capgo/capacitor-health`'s library manifest declares 24 `READ_*` scopes (including `READ_BLOOD_GLUCOSE`, `READ_BLOOD_PRESSURE`, `READ_OXYGEN_SATURATION`, `READ_BODY_TEMPERATURE`, etc.).
     - Gym Log (`js/health.js` line 7) only requests 9 scopes (`sleep`, `heartRate`, `restingHeartRate`, `heartRateVariability`, `steps`, `calories`, `totalCalories`, `weight`, `workouts`) + `READ_HEALTH_DATA_HISTORY`.
     - Stripping the 15 unused scopes ensures the merged `.aab` manifest matches `store-assets/play-data-safety.json` 1-to-1, preventing Play Console Health Connect least-privilege rejections.
  3. **Keeps `<queries><package android:name="com.xiaomi.wearable" /></queries>`**:
     - Specific `<package>` declarations inside `<queries>` are fully compliant with Google Play's Package Visibility policy (only broad `QUERY_ALL_PACKAGES` is restricted).

---

## 3. Promotional Store Assets & Fastlane Metadata

### Fastlane Metadata (`fastlane/metadata/android/`)
Keyword-first and USP-first copy (`100% Offline · No Account · 239 Exercises · Body Heatmap · Watch Sync`), ready for IzzyOnDroid, F-Droid, Triple-T Gradle Play Publisher, and Fastlane `supply` in both **Vietnamese (`vi`)** and **English (`en-US`)**:
- `title.txt` (≤ 30 chars: `Gym Log - Lịch Tập & Sổ Tạ` / `Gym Log - Workout Tracker`)
- `short_description.txt` (≤ 80 chars, leading with the offline/no-account/heatmap/watch USP)
- `full_description.txt` (≤ 4,000 chars, plain text leading with the zero-subscription USP + Health Connect read-only disclosure)
- `changelogs/default.txt` (≤ 500 chars)

### Generating Promotional Graphics (`store-assets/`)
Run the automated Playwright generator at any time from `C:\Projects\gym-tracker`:

```powershell
node tools/generate_store_assets.mjs
```

Outputs into `store-assets/`:
- `feature-graphic-vi.png` (`1024×500` — Dark OLED 1-second visual hook cover banner: Readiness 95/100, 16-week consistency grid & anatomical Body Muscle Heatmap, Vietnamese)
- `feature-graphic-en.png` (`1024×500` — Dark OLED 1-second visual hook cover banner, English)
- `phone-01-today-readiness.png` (`1080×1920` — Dark OLED 1-Second Hook: Readiness Score, 16-Week Consistency Grid & Anatomical Body Muscle Heatmap)
- `phone-02-workout-dock.png` (`1080×1920` — Active Set Table, Rest Timer & 1-Tap Logging Dock)
- `phone-03-health-hypnogram.png` (`1080×1920` — Sleep Stage Hypnogram, Score & Resting HR)
- `phone-04-progress-volume.png` (`1080×1920` — Anatomical BodyMap Heatmap, Muscle Volume Bands & Targets)
- `tablet-portrait-1600x2560.png` (`1600×2560` — 10-inch Portrait Tablet Split Workspace)
- `tablet-landscape-2048x1536.png` (`2048×1536` — Landscape Tablet Split-Screen Master/Detail)

---

## 4. Step-by-Step Submission Checklists

### Channel 1: `$0` GitHub Releases + Direct APK (`sideloadRelease`)
1. Push to `main` to trigger `.github/workflows/android.yml`, which builds and signs `GymLog.apk` with the invariant `.gymlog` keystore.
2. Verify the release asset at `https://github.com/cuongphamISB/gym-log/releases/latest/download/GymLog.apk`.
3. Share the direct APK link for Xiaomi / HyperOS power users (preserves `USE_EXACT_ALARM`, Xiaomi Mi Fitness QR sync, and read-only Health Connect).

### Channel 2: `$0` Samsung Galaxy Store (Seller Portal)
1. Sign in at `https://seller.samsungapps.com` with your Samsung Account (Individual / Private Seller, `$0` fee).
2. Click **Add New App → Android**, default language **Vietnamese** (add **English** secondary).
3. Upload **`GymLog.apk`** (`sideloadRelease` — Galaxy Store accepts signed APKs directly and permits `USE_EXACT_ALARM` for workout timers).
4. Paste copy from `fastlane/metadata/android/vi/` and `en-US/`, upload `icons/icon-512.png`, `store-assets/feature-graphic-vi.png`, and the 4 `phone-*.png` + 2 `tablet-*.png` screenshots.
5. Set Category: **Health & Fitness**, Age Rating: **All / 3+**, Privacy Policy URL: `https://cuongphamisb.github.io/gym-log/privacypolicy.html`, Price: **Free**.
6. In **Review Notes**, state: *"100% offline workout tracker; no login required. Health Connect sync in Settings is optional."*

### Channel 3: `$0` Obtainium & IzzyOnDroid (Instant FOSS / Indie Distribution)
- **Obtainium** (works immediately today with zero review): users paste `https://github.com/cuongphamISB/gym-log` into Obtainium; it tracks `releases/latest/download/GymLog.apk` and verifies the signing cert automatically.
- **IzzyOnDroid**:
  1. Ensure `LICENSE` (e.g., MIT or GPL-3.0) is committed to the public `cuongphamISB/gym-log` repo alongside `fastlane/metadata/android/`.
  2. Open a request issue at `https://gitlab.com/IzzyOnDroid/repo/-/issues` with repo URL `https://github.com/cuongphamISB/gym-log`.
  3. IzzyOnDroid's scanner (`iod-scan`) verifies zero proprietary tracking SDKs (Gym Log has 0 Google Play Services / Firebase binaries) and automatically pulls descriptions and changelogs from `fastlane/metadata/android/`.

### Channel 4: `$0` Microsoft Store (Windows 11 via PWABuilder)
1. Register an Individual Microsoft Partner Center developer account at `https://developer.microsoft.com/microsoft-store/register` (`$0` for individuals, no credit card required).
2. Open `https://www.pwabuilder.com` and enter `https://cuongphamisb.github.io/gym-log/`.
3. Click **Package for Stores → Windows (MSIX)**, enter Publisher ID (`CN=...`) and Package ID from Partner Center, download the `.msixbundle` / `.pwa` package, and upload it with `store-assets/tablet-landscape-2048x1536.png` + `phone-01..04.png`.

### Channel 5: `$0` iOS / iPadOS Guided Standalone PWA (`js/install-guide.js`)
1. Direct iPhone/iPad lifters to `https://cuongphamisb.github.io/gym-log/`.
2. `js/install-guide.js` automatically detects Safari iOS, Chrome iOS (`CriOS`), and in-app browsers (`Zalo`, `Messenger`, `Facebook`, `Instagram`, `Telegram`, `TikTok`), guiding users through **Share `[↑]` → Add to Home Screen `[+]`** so it runs full-screen (`display: standalone`) with offline Service Worker caching and `navigator.storage.persist()`.
3. Validate Day-7 / Day-30 retention on `$0` channels before paying `$99/yr` for Apple Developer + native Capacitor HealthKit (`ios-capacitor-setup.md`).

### Channel 6: Google Play Console (`GymLog-play.aab` — `$25` One-Time Account)
1. **Play App Signing**: Create app `Gym Log` (Default language: `vi-VN`, App, Free). Let Play App Signing generate Google's distribution key while your `.gymlog` key acts as the **Upload Key** (used to sign `GymLog-play.aab`).
2. **Privacy Policy & App Content** (use exact answers from `store-assets/play-data-safety.json`):
   - Privacy Policy URL: `https://cuongphamisb.github.io/gym-log/privacypolicy.html`
   - Ads: **No** · App Access: **All functionality available without special access** · Target Audience: **18 and over**.
   - **Data Safety**: Select **No** to *"Does your app collect or share any of the required user data types?"* (all workout and Health Connect data is stored and processed locally on-device; see `store-assets/play-data-safety.json` for full reviewer notes).
3. **Health Apps & Health Connect Declaration**:
   - Select **Fitness and wellness → Workout / strength training & recovery**.
   - Check ONLY the **9 active `READ_*` permissions + `READ_HEALTH_DATA_HISTORY`** listed in `store-assets/play-data-safety.json` and paste the pre-written per-permission justifications directly into the console form.
   - Record a 30-second screen capture on Xiaomi 14 Ultra showing: Settings → Đồng hồ · Health Connect → Kết nối → Android Health Connect permission sheet → Readiness card & Sleep Hypnogram updating (Play Console asks for a short YouTube unlisted / Drive video link demonstrating the Health Connect permission flow).
4. **12-Tester Closed Testing Gate (Personal Developer Accounts)**:
   - Upload `GymLog-play.aab` to **Closed testing** first before Production if using a personal Play developer account created after Nov 2023; opt in 12 testers for 14 continuous days, then promote the exact same `GymLog-play.aab` build to **Production** with 1 click.
