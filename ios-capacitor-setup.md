# Gym Log — iOS Standalone PWA & Capacitor HealthKit Setup Guide

Gym Log supports two clean deployment paths on iPhone and iPad depending on whether you want **$0 zero-fee distribution** or **native Apple HealthKit sync**:

| Capability | Path A: Safari Home Screen PWA (`$0`) | Path B: Capacitor 8 iOS + HealthKit |
|---|---|---|
| Apple Developer fee | **$0** (no Mac or Apple account required) | **$0** (Xcode 7-day personal team / SideStore) or **$99/yr** (TestFlight / App Store) |
| Full-screen standalone UI | Yes (`display: standalone` + `apple-touch-icon.png` + safe-area insets) | Yes (`WKWebView` native shell) |
| Offline workout logging & PRs | 100% offline (`sw.js` + IndexedDB) | 100% offline (bundled `www/` + IndexedDB) |
| Persistent storage protection | `navigator.storage.persist()` + JSON backup via `js/install-guide.js` | Native app container (never evicted by Safari ITP) |
| CSV & JSON export | Web Share API (`Files`, iCloud Drive, Zalo, AirDrop) | `@capacitor/filesystem` + `@capacitor/share` |
| Apple Watch / Apple Health sync | Manual sleep toggle & body-weight entry | Automatic read-only HealthKit via `@capgo/capacitor-health` |

---

## Path A: `$0` Standalone iOS PWA (`js/install-guide.js`)

1. Include `js/install-guide.js` in `index.html` right before `js/app.js` (and add `'js/install-guide.js'` to `sw.js` precache list if precaching explicit files; `scripts/build-www.js` already copies the entire `js/` directory automatically):
   ```html
   <script src="js/install-guide.js"></script>
   <script src="js/app.js"></script>
   ```
2. Add Optional iOS Web App meta tags inside `<head>` of `index.html` for crisp status-bar blending on notched iPhones:
   ```html
   <meta name="apple-mobile-web-app-capable" content="yes">
   <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
   <meta name="apple-mobile-web-app-title" content="Gym Log">
   ```
3. **How `self.InstallGuide` works on iOS**:
   - Detects iPhone, iPad (including iPadOS desktop-UA `MacIntel` + touch points), Safari vs Chrome iOS (`CriOS`), and in-app WebViews (`Zalo`, `Messenger`, `Facebook`, `Instagram`, `Telegram`, `TikTok`).
   - Guides users through the 2-step **Safari Share `[↑]` → Add to Home Screen `[+]`** flow.
   - Automatically invokes `navigator.storage.persist()` when launched from the Home Screen icon (iOS 17+ grants persistent IndexedDB quota to Home Screen web apps) and reminds users to export periodic JSON backups because iOS isolates Home Screen Web App storage from regular Safari tabs.

---

## Path B: Native Capacitor 8 iOS + Apple HealthKit (`@capgo/capacitor-health@8.11.12`)

Gym Log already depends on `@capacitor/core@8.5.3` and `@capgo/capacitor-health@8.11.12`, which ships a native Swift Package Manager (`Package.swift`) and CocoaPods (`CapgoCapacitorHealth.podspec`) implementation backed by `HKHealthStore`.

### 1. Add the Capacitor iOS Platform

Run on macOS (with Xcode 16+ installed) or in a GitHub Actions `macos-15` runner:

```bash
npm install --save-exact @capacitor/ios@8.5.3
npm run build:www
npx cap add ios
npx cap sync ios
```

Add the `ios` block to `capacitor.config.json` so `WKWebView` matches Gym Log's dark surface (`#0a0c0f`) and delegates safe-area insets cleanly to CSS `env(safe-area-inset-*)`:

```json
{
  "appId": "io.github.cuongphamisb.gymlog",
  "appName": "Gym Log",
  "webDir": "www",
  "android": {
    "backgroundColor": "#0a0c0f",
    "webContentsDebuggingEnabled": false
  },
  "ios": {
    "backgroundColor": "#0a0c0f",
    "contentInset": "never",
    "preferredContentMode": "mobile"
  }
}
```

### 2. Enable the HealthKit Entitlement (`ios/App/App/App.entitlements`)

In Xcode: open `ios/App/App.xcworkspace` (or `App.xcodeproj` if using Capacitor 8 SPM) → **App target → Signing & Capabilities → + Capability → HealthKit**.

Leave **Clinical Health Records** unchecked (App Store Review rejects apps declaring clinical entitlements without medical record usage). Your `ios/App/App/App.entitlements` file must look like this:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>com.apple.developer.healthkit</key>
    <true/>
    <key>com.apple.developer.healthkit.background-delivery</key>
    <false/>
</dict>
</plist>
```

### 3. Add Required Privacy Strings (`ios/App/App/Info.plist`)

Apple terminates any app at runtime if `HKHealthStore.requestAuthorization(toShare:read:)` is called without **both** `NSHealthShareUsageDescription` and `NSHealthUpdateUsageDescription` in `Info.plist` (even when `write` is empty):

```xml
<key>NSHealthShareUsageDescription</key>
<string>Gym Log chỉ đọc giấc ngủ, nhịp tim, nhịp tim nghỉ, HRV, bước chân, năng lượng tiêu hao, cân nặng và buổi tập từ Apple Health để tính mức hồi phục và ghép nhịp tim đồng hồ với buổi tập trên máy của bạn. Dữ liệu không rời khỏi thiết bị.</string>
<key>NSHealthUpdateUsageDescription</key>
<string>Gym Log hoạt động ở chế độ chỉ đọc và không tự động ghi hay sửa dữ liệu trong Apple Health.</string>
<key>ITSAppUsesNonExemptEncryption</key>
<false/>
```

### 4. Source-Verified iOS HealthKit Gotchas (`@capgo/capacitor-health@8.11.12`)

Inspection of `node_modules/@capgo/capacitor-health/ios/Sources/HealthPlugin/Health.swift` and `HealthPlugin.swift` reveals four platform nuances to account for when testing on iPhone:

1. **`totalCalories` maps to `activeEnergyBurned` on iOS (`Health.swift` line 660)**:
   - On Android Health Connect, `totalCalories` reads `TotalCaloriesBurnedRecord` (active + basal).
   - On iOS HealthKit, `@capgo/capacitor-health` maps `.totalCalories` to `HKQuantityTypeIdentifier.activeEnergyBurned` and exposes resting energy separately as `'basalCalories'` (`HKQuantityTypeIdentifier.basalEnergyBurned`).
   - **Recommended iOS adjustment in `js/health.js`**: When `window.Capacitor.getPlatform() === 'ios'`, include `'basalCalories'` in `READ` and query `queryAggregated({ dataType: 'basalCalories', bucket: 'day', aggregation: 'sum' })` + `queryAggregated({ dataType: 'calories', bucket: 'day', aggregation: 'sum' })` to compute accurate daily TDEE instead of pulling 20,000 raw `totalCalories` samples.
2. **Apple HealthKit hides read-permission grant state**:
   - By Apple design, `HKHealthStore.authorizationStatus(for:)` only reports authorization status for *write* permissions, never *read* permissions.
   - In `js/app.js` (`ACT.hcConnect`), if `window.Capacitor.getPlatform() === 'ios'` and `HealthSync.connect()` resolves without throwing, treat `db.settings.hcConnected = true` even if `st.readAuthorized` is empty, then verify data availability via `HealthSync.fetchAll()`.
3. **Android-only Health Connect helpers safely no-op on iOS (`HealthPlugin.swift` lines 31, 150–158)**:
   - `requestHistoryAccess: true` is automatically ignored on iOS because HealthKit imposes no 30-day history cap (90-day initial sync works out of the box).
   - `openHealthConnectSettings()` and `showPrivacyPolicy()` resolve immediately as no-ops on iOS. To revoke or adjust permissions on iPhone, direct users to **Cài đặt → Sức khoẻ → Truy cập dữ liệu & Thiết bị → Gym Log**.
4. **Apple Watch & Xiaomi Watch on iOS**:
   - Apple Watch writes sleep stages (`asleepDeep`, `asleepCore`, `asleepREM`, `awake`), resting HR, SDNN HRV, steps, active/basal kcal, and workouts directly to Apple Health.
   - Xiaomi Watch S4 paired with an iPhone via *Mi Fitness (iOS)* also syncs sleep, heart rate, steps, and workouts into Apple Health (enable in *Mi Fitness → Hồ sơ → Quyền của bên thứ ba → Apple Health*). Note that the Android `com.xiaomi.wearable` package-launcher intent is Android-only.

---

## Optional: Cloud Build on GitHub Actions (`macos-15`, No Mac Required)

If you want an unsigned `.ipa` (installable for `$0` on your personal iPhone via **SideStore / AltStore / Sideloadly**) without owning a Mac, add a workflow `.github/workflows/ios-unsigned.yml`:

```yaml
name: iOS Unsigned IPA
on:
  workflow_dispatch:

jobs:
  ios:
    runs-on: macos-15
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: |
          npm ci
          npm install --no-save @capacitor/ios@8.5.3
          node scripts/build-www.js
          npx cap add ios
          npx cap sync ios
      - name: Build unsigned archive
        run: |
          cd ios/App
          xcodebuild -project App.xcodeproj \
            -scheme App \
            -configuration Release \
            -sdk iphoneos \
            -derivedDataPath build \
            CODE_SIGNING_ALLOWED=NO \
            CODE_SIGNING_REQUIRED=NO \
            CODE_SIGN_IDENTITY=""
          mkdir -p Payload
          cp -R build/Build/Products/Release-iphoneos/App.app Payload/
          zip -qry "$GITHUB_WORKSPACE/GymLog-unsigned.ipa" Payload
      - uses: actions/upload-artifact@v4
        with:
          name: GymLog-ios-unsigned
          path: GymLog-unsigned.ipa
```
