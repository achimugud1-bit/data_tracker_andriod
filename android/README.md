# Data Tracker (Android)

Minimal, offline-first Android data tracker built with **Kotlin**, **Jetpack Compose**, **Material 3**, and **Room SQLite**.

- **Package ID:** `com.example.datatracker`
- **Min SDK:** 26 (Android 8.0) · **Target / Compile SDK:** 35 (Android 15)
- **Toolchain:** Gradle 8.11.1 · AGP 8.8.0 · Kotlin 2.1.0 · KSP 2.1.0-1.0.29 · Room 2.7.0 · Compose BOM 2025.01.00

## Core Loop

1. Enter a **label** and a **numeric value** (integers or decimals, positive or negative).
2. Accept the pre-filled current **date and time**, or tap either button to adjust via Material 3 pickers.
3. Tap **Save Entry** to store the record in on-device Room SQLite storage (`data_tracker.db`).
4. Review entries newest-first and delete any row with one tap (including an **Undo** snackbar).

## Open in Android Studio

> **Note on the Gradle Wrapper JAR:** This project includes `gradle/wrapper/gradle-wrapper.properties` targeting Gradle `8.11.1`, without a pre-generated binary `gradle-wrapper.jar`. Opening the folder in Android Studio automatically syncs Gradle. If you prefer building purely from the command line, run `gradle wrapper --gradle-version 8.11.1` once (requires Gradle installed locally).

1. Launch **Android Studio** (Ladybug or newer).
2. Choose **File → Open…** and select this folder.
3. Wait for Gradle Sync and SDK resolution to finish.

## Build the Debug APK

**From Android Studio:**

- Click **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
- Find the APK at `app/build/outputs/apk/debug/app-debug.apk`.

**From the command line:**

```bash
gradle wrapper --gradle-version 8.11.1   # once, if gradlew is missing
./gradlew assembleDebug
```

## Sideload onto Your Android Phone

### Option A: USB with `adb`

1. Enable **Developer Options** and **USB Debugging** on your phone.
2. Connect via USB and confirm the device is listed:
   ```bash
   adb devices
   ```
3. Install the debug APK:
   ```bash
   adb install -r app/build/outputs/apk/debug/app-debug.apk
   ```

### Option B: Direct Transfer

1. Copy `app/build/outputs/apk/debug/app-debug.apk` to your phone (USB, Quick Share, or Drive).
2. Tap the APK in your phone's Files app and allow installing unknown apps for that app when prompted.

## Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit: Data Tracker Android app"
git branch -M main

# Option 1: GitHub CLI (requires `gh auth login`)
gh repo create data-tracker-android --private --source=. --remote=origin --push

# Option 2: Standard Git (requires SSH key or Personal Access Token)
git remote add origin https://github.com/<your-username>/data-tracker-android.git
git push -u origin main
```
