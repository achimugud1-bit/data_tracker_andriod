# Data Tracker (Android Internet Data Usage)

Offline-first Android **mobile & Wi-Fi internet data usage tracker** built with **Kotlin**, **Jetpack Compose**, **Material 3**, **NetworkStatsManager**, **TrafficStats**, and **Room SQLite**.

- **Package ID:** `com.example.datatracker`
- **Min SDK:** 26 (Android 8.0) · **Target / Compile SDK:** 35 (Android 15)
- **Toolchain:** Gradle 8.11.1 · AGP 8.8.0 · Kotlin 2.1.0 · KSP 2.1.0-1.0.29 · Room 2.7.0 · Compose BOM 2025.01.00

## What It Tracks

1. **Mobile, Wi-Fi & Combined totals** with download (`rxBytes`) and upload (`txBytes`) breakdown.
2. **Time ranges**: Today, Last 7 Days, and Billing Cycle (configurable start day 1–28).
3. **Monthly data limit bar** with configurable GB cap and warning percentage stored in Room (`internet_data_tracker.db`).
4. **Per-app internet usage** sorted highest-first using `NetworkStatsManager.querySummary` and `PackageManager` labels.
5. **Daily usage breakdown** plus offline Room snapshots saved automatically on refresh.
6. **Zero-permission fallback**: Shows live `TrafficStats` totals since last reboot until **Usage Access** is granted.

## Required Permission After Install

When you open the app on your phone for the first time, tap **Open Usage Access Settings** and enable **Data Tracker** in **Settings → Usage access**. Return to the app and it automatically refreshes with real historical mobile and Wi-Fi usage.

## Build via GitHub Actions

Push this repository to GitHub (the included `.github/workflows/main.yml` builds automatically on pushes to `main` or manual dispatch):

1. Open the **Actions** tab on GitHub.
2. Select the latest **Build Android Debug APK** run.
3. Download **`data-tracker-debug-apk`** under **Artifacts**, unzip it, and install `app-debug.apk` on your phone.

## Build Locally in Android Studio or CLI

```bash
gradle wrapper --gradle-version 8.11.1   # once, if gradlew is missing
./gradlew assembleDebug
adb install -r app/build/outputs/apk/debug/app-debug.apk
```
