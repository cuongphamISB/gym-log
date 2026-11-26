# Gym Log (v2.0)

Offline-first gym workout, recovery, and nutrition logger (Vietnamese default + English UI). Runs as an installable **PWA** (GitHub Pages / iOS / desktop) and as a **Capacitor 8 Android app** with Xiaomi Mi Fitness cloud + Health Connect integration.

## What's New in v2.0

- **239-Exercise Biomechanical Library (`js/catalog-pro.js`)**: Home & commercial gym exercises across dumbbell, barbell, machine/cable, bodyweight, band, kettlebell, and mobility, with **1-tap equivalent exercise swap** and accent-insensitive Vietnamese/English search.
- **10 Evidence-Based Programs & Smart Onboarding (`js/programs-library.js`)**: 20-second program recommender for brand-new users and non-destructive track switching (existing installs keep Vietnamese UI, dark theme, templates, and history untouched).
- **Workout Pro Flow**:
  - **One-Tap Logging Dock** with owned-dumbbell stepping (`kg/quả`), RIR chips, and auto rest timer (vibration + Web Audio beep + screen wake lock).
  - **Supersets (`A1` / `A2`)**: Alternating dock progression that skips intra-pair rest and triggers full rest after each round.
  - **IPF / Spinlock Plate Calculator & Progressive Warm-up Generator** (`js/tools-pro.js`).
  - **Landscape Gym Stand HUD** for across-the-room visibility + **1080×1350 PR Share Card PNG** export.
- **Anatomical SVG BodyMap & Weekly Volume Bands (`js/body-map.js`)**: Front + back primary/secondary muscle map, 16-week consistency heatmap, per-exercise e1RM progression, and weekly hypertrophy target bands.
- **Readiness v2 & Weekly TDEE Auto-Tune (`js/tools-pro.js`)**:
  - **Readiness v2 (0–100)**: 3-day sleep debt, 28-day MAD night/resting HR z-score, SpO2, and respiratory rate early illness warning (zero stress-metric clutter).
  - **Weekly TDEE Auto-Tune**: 10-day EMA body-weight slope + intake tracking with 1-tap calorie target adjustment.
- **Adaptive Multi-Device UI (`css/responsive.css`, `js/i18n.js`, `js/install-guide.js`)**: Scales cleanly from `320px` phones to foldable/tablet 2-column dashboards and `1440px` 3-pane desktop inspector (`#side-panel`), with **Dark / OLED / Light** themes, **VI / EN** toggle, and iOS / in-app browser (Zalo, Messenger) install guidance.
- **Zero-Regression Exports & Universal Importers**:
  - Stable **30-column per-set CSV**, **15-column daily CSV**, full offline `GymLogBackup` JSON, and legacy `FitnessCoach_v4_backup_*.json` import.
  - External **Strong / Hevy / FitNotes** workout CSV importer (auto `lbs → kg`, idempotent dedup) and **Garmin / Apple Health** CSV importer.
- **Xiaomi Watch & Health Connect (Android)**:
  - **Primary — Xiaomi Mi Fitness Cloud (`js/micloud.js`, `js/misync.js`)**: Sleep score + stages, sleep HR/SpO2/breathing, resting HR, all-day HR, steps, and watch workouts (HR zones, training effect, load, recovery). Login via QR in Settings (or `node tools/micloud_login.js qr.png session.json` on PC); auto-renews via `passToken`. Protocol reference: [Jenwein/mifit](https://github.com/Jenwein/mifit) / [mi-health-exporter](https://github.com/LilZeeCN/mi-health-exporter).
  - **Fallback — Health Connect (`js/health.js`, read-only)**: Sleep stages, resting HR, HRV, steps, calories, weight, and watch workout HR matching, with 1-tap *"Mở Mi Fitness"* wakeup + sync-on-resume.
- **Optional BYOK AI Coach (`js/coach.js`)**: Anthropic or any OpenAI-compatible endpoint; every proposed template change requires explicit user approval. **100% of data stays on your device.**

## Links & Distribution

| Channel | Link / Artifact |
|---|---|
| **Web PWA** | https://cuongphamisb.github.io/gym-log/ |
| **Android Direct APK (`sideloadRelease`)** | https://github.com/cuongphamISB/gym-log/releases/latest/download/GymLog.apk |
| **Multi-Store Publishing Playbook** | [STORE-PUBLISHING-PLAYBOOK.md](STORE-PUBLISHING-PLAYBOOK.md) (`$0` Galaxy Store, Amazon, IzzyOnDroid/Obtainium, Microsoft Store PWABuilder, iOS PWA & Google Play `GymLog-play.aab`) |

## Development & Verification

- **Local dev server**: `python -m http.server 8765`
- **Unit & zero-regression tests**: `npm test`
- **6-device Playwright E2E benchtest**: `node test/e2e-devices.mjs` (writes report to `store-assets/device-benchtest-report.json`)
- **Regenerate store graphics**: `node tools/generate_store_assets.mjs` (outputs 8 PNGs in `store-assets/`)
- **Sync Capacitor Android assets**: `npm run sync` (copies `www/` and syncs `android/`), then build `assembleSideloadRelease` (`GymLog.apk`) or `bundlePlayRelease` (`GymLog-play.aab`), or push to `main` for `.github/workflows/android.yml`.
- **Icon & catalog utilities**: `node tools/extract_catalog.js <old.html>`, `python tools/make_icons.py`, `python tools/make_android_icons.py`.
