# Stage 2 Integrator Spec — `sideload` vs `play` Android Product Flavors

> **CRITICAL KEYSTORE SAFETY RULE**
> NEVER touch, overwrite, move, or regenerate `C:\Users\Admin\.gymlog\` (or GitHub secrets `ANDROID_KEYSTORE_B64` / `ANDROID_KEYSTORE_PASSWORD`).
> Both `sideload` and `play` flavors MUST keep `applicationId "io.github.cuongphamisb.gymlog"` (no `applicationIdSuffix`) and sign with the existing release keystore so Xiaomi 14 Ultra (`bd91fb14`) and GitHub Releases upgrades install seamlessly over v1.9.x without data loss.

---

## 1. Why Two Product Flavors Are Required

Inspection of `android/app/src/main/AndroidManifest.xml` and Capacitor plugin manifests (`node_modules/@capacitor/local-notifications` and `node_modules/@capgo/capacitor-health`) shows two distinct distribution needs:

| Capability / Manifest Entry | `sideload` (`GymLog.apk`) | `play` (`GymLog-play.aab`) | Why |
|---|---|---|---|
| `applicationId` | `io.github.cuongphamisb.gymlog` | `io.github.cuongphamisb.gymlog` | Preserves in-place APK update compatibility & single package identity |
| `USE_EXACT_ALARM` (`src/main`) | **Kept** | **Removed** (`tools:node="remove"`) | Google Play restricts `USE_EXACT_ALARM` strictly to alarm clock / calendar apps |
| `SCHEDULE_EXACT_ALARM` (`@capacitor/local-notifications`) | **Kept** | **Removed** (`tools:node="remove"`) | Avoids Play Console Exact Alarm declaration; `LocalNotificationManager.kt:369` falls back cleanly to `setAndAllowWhileIdle(RTC_WAKEUP)` |
| `<queries>` `com.xiaomi.wearable` (`src/main`) | **Kept** | **Kept** | Single-package `<queries>` is permitted by Google Play and powers one-tap "Mở Mi Fitness" |
| 9 active Health Connect `READ_*` + `READ_HEALTH_DATA_HISTORY` | **Kept** | **Kept** | Matches `js/health.js:7` (`sleep`, `heartRate`, `restingHeartRate`, `heartRateVariability`, `steps`, `calories`, `totalCalories`, `weight`, `workouts`) |
| 15 unused Health Connect `READ_*` from `@capgo/capacitor-health` | Kept (inert) | **Removed** (`tools:node="remove"`) | Prevents Play Console Health Connect policy rejection for undeclared medical scopes (`READ_BLOOD_GLUCOSE`, `READ_BLOOD_PRESSURE`, etc.) |
| 23 Health Connect `WRITE_*` | Removed in `src/main` | Removed in `src/main` | App is strictly read-only |

---

## 2. File 1 (New): `android/app/src/play/AndroidManifest.xml`

Create `android/app/src/play/AndroidManifest.xml` with the exact content below. Android's Manifest Merger applies this overlay **only** to `playDebug` / `playRelease` (`bundlePlayRelease` and `assemblePlayRelease`), leaving `sideloadRelease` (`assembleSideloadRelease`) 100% untouched:

```xml
<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:tools="http://schemas.android.com/tools">

    <!-- Google Play Exact Alarm policy: strip both exact-alarm permissions.
         Capacitor LocalNotificationManager.kt falls back automatically to
         AlarmManager.setAndAllowWhileIdle(RTC_WAKEUP), while the in-app rest timer
         and screen WakeLock run unaffected during active workouts. -->
    <uses-permission android:name="android.permission.USE_EXACT_ALARM" tools:node="remove" />
    <uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" tools:node="remove" />

    <!-- Google Play Health Connect least-privilege policy: strip the 15 read scopes
         injected by @capgo/capacitor-health that Gym Log (js/health.js) never requests. -->
    <uses-permission android:name="android.permission.health.READ_DISTANCE" tools:node="remove" />
    <uses-permission android:name="android.permission.health.READ_RESPIRATORY_RATE" tools:node="remove" />
    <uses-permission android:name="android.permission.health.READ_OXYGEN_SATURATION" tools:node="remove" />
    <uses-permission android:name="android.permission.health.READ_VO2_MAX" tools:node="remove" />
    <uses-permission android:name="android.permission.health.READ_BLOOD_PRESSURE" tools:node="remove" />
    <uses-permission android:name="android.permission.health.READ_BLOOD_GLUCOSE" tools:node="remove" />
    <uses-permission android:name="android.permission.health.READ_BODY_TEMPERATURE" tools:node="remove" />
    <uses-permission android:name="android.permission.health.READ_HEIGHT" tools:node="remove" />
    <uses-permission android:name="android.permission.health.READ_FLOORS_CLIMBED" tools:node="remove" />
    <uses-permission android:name="android.permission.health.READ_BODY_FAT" tools:node="remove" />
    <uses-permission android:name="android.permission.health.READ_BASAL_BODY_TEMPERATURE" tools:node="remove" />
    <uses-permission android:name="android.permission.health.READ_BASAL_METABOLIC_RATE" tools:node="remove" />
    <uses-permission android:name="android.permission.health.READ_MINDFULNESS" tools:node="remove" />
    <uses-permission android:name="android.permission.health.READ_HYDRATION" tools:node="remove" />
    <uses-permission android:name="android.permission.health.READ_NUTRITION" tools:node="remove" />

</manifest>
```

---

## 3. File 2 (Edit): `android/app/build.gradle`

Add `flavorDimensions` and `productFlavors` right inside `android { ... }` below `buildTypes { ... }` (lines 32–39 of `android/app/build.gradle`):

```groovy
    buildTypes {
        release {
            if (System.getenv("KEYSTORE_FILE")) signingConfig signingConfigs.release
            minifyEnabled false
            proguardFiles getDefaultProguardFile('proguard-android.txt'), 'proguard-rules.pro'
        }
    }
    flavorDimensions = ["distribution"]
    productFlavors {
        sideload {
            dimension "distribution"
            // Default direct APK for Xiaomi 14 Ultra, GitHub Releases, Samsung Galaxy Store,
            // Amazon Appstore, and IzzyOnDroid. Retains USE_EXACT_ALARM & com.xiaomi.wearable queries.
        }
        play {
            dimension "distribution"
            // Google Play App Bundle (.aab) target. Uses src/play/AndroidManifest.xml to strip
            // USE_EXACT_ALARM, SCHEDULE_EXACT_ALARM, and unused Health Connect permissions.
        }
    }
```

> **Note on `npx cap sync android`**: Capacitor's CLI reads `android/app/build.gradle` without overwriting `productFlavors` (only `android/app/capacitor.build.gradle` is regenerated). Keep `flavorDimensions` inside `android/app/build.gradle`.

---

## 4. File 3 (Edit): `.github/workflows/android.yml`

Replace the build, verify, artifact upload, and release steps (lines 55–88 of `.github/workflows/android.yml`) so CI produces **both** `GymLog.apk` (`sideloadRelease`) and `GymLog-play.aab` (`playRelease`), verifies the APK signature + merged manifests, and attaches both to GitHub Releases:

```yaml
      - name: Build signed sideload APK and Play AAB
        env:
          KEYSTORE_B64: ${{ secrets.ANDROID_KEYSTORE_B64 }}
          KEYSTORE_PASSWORD: ${{ secrets.ANDROID_KEYSTORE_PASSWORD }}
        run: |
          echo "$KEYSTORE_B64" | base64 -d > "$RUNNER_TEMP/release.p12"
          export KEYSTORE_FILE="$RUNNER_TEMP/release.p12"
          export VERSION_CODE=$((100 + GITHUB_RUN_NUMBER))
          export VERSION_NAME="$(node -p "require('./package.json').version").${GITHUB_RUN_NUMBER}"
          echo "VERSION_NAME=$VERSION_NAME" >> "$GITHUB_ENV"
          cd android
          chmod +x gradlew
          ./gradlew --no-daemon assembleSideloadRelease bundlePlayRelease
          cp app/build/outputs/apk/sideload/release/app-sideload-release.apk "$GITHUB_WORKSPACE/GymLog.apk"
          cp app/build/outputs/bundle/playRelease/app-play-release.aab "$GITHUB_WORKSPACE/GymLog-play.aab"
          rm -f "$RUNNER_TEMP/release.p12"

      - name: Verify signatures and flavor manifests
        run: |
          APKSIGNER=$(ls "$ANDROID_HOME"/build-tools/*/apksigner | sort -V | tail -1)
          "$APKSIGNER" verify --print-certs GymLog.apk | head -5
          jarsigner -verify GymLog-play.aab | tail -3
          SIDELOAD_MF=$(find android/app/build/intermediates/merged_manifest/sideloadRelease -name AndroidManifest.xml | head -1)
          PLAY_MF=$(find android/app/build/intermediates/merged_manifest/playRelease -name AndroidManifest.xml | head -1)
          grep -q "android.permission.USE_EXACT_ALARM" "$SIDELOAD_MF"
          grep -q "com.xiaomi.wearable" "$SIDELOAD_MF"
          ! grep -q "android.permission.USE_EXACT_ALARM" "$PLAY_MF"
          ! grep -q "android.permission.SCHEDULE_EXACT_ALARM" "$PLAY_MF"
          ! grep -q "android.permission.health.READ_BLOOD_GLUCOSE" "$PLAY_MF"

      - uses: actions/upload-artifact@v4
        with:
          name: GymLog-${{ env.VERSION_NAME }}
          path: |
            GymLog.apk
            GymLog-play.aab

      - name: Publish release
        if: github.ref == 'refs/heads/main'
        env:
          GH_TOKEN: ${{ github.token }}
        run: |
          gh release create "v${VERSION_NAME}" GymLog.apk GymLog-play.aab --latest \
            --title "Gym Log ${VERSION_NAME}" \
            --notes "Android build ${VERSION_NAME} from ${GITHUB_SHA::7}. Direct phone install (Xiaomi / Galaxy Store / sideload): GymLog.apk. Google Play Console bundle: GymLog-play.aab."
```

---

## 5. Optional Web Integration Hook: `index.html`

To activate the guided iOS Safari 2-step `"Add to Home Screen"` + Android APK bottom-sheet (`self.InstallGuide`) without modifying `js/app.js`, insert one `<script>` tag before `js/app.js` in `index.html`:

```html
<script src="js/install-guide.js"></script>
<script src="js/app.js"></script>
```
(`scripts/build-www.js` already copies the entire `js/` folder into `www/js/` automatically.)
