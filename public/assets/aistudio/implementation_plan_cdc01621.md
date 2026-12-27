# Data Tracker — Kotlin & Jetpack Compose Android Project

A minimal, offline-first Android data tracker built with Kotlin, Jetpack Compose, and Room SQLite, delivered alongside a working web preview and one-click project zip export so you can immediately test the core loop, download the Gradle project, push it to GitHub, and sideload the APK onto your phone.

### User Review & Critical Decisions

> [!IMPORTANT]
> All four clarifying choices from Phase 1 are locked in below. Also note one key environment limitation before we build: this workspace cannot create or push directly to a GitHub repository on your behalf, so the final delivery will include the AI Studio GitHub action button alongside exact copy-paste `git` / `gh` commands (highlighting where your credentials are required) and step-by-step APK build and sideload instructions.

- **Confirmed App Name & Package ID**: `Data Tracker` (`com.example.datatracker`).
- **Confirmed Local Persistence**: Room SQLite database on Android (`localStorage` in the interactive web preview so both behave identically offline).
- **Confirmed Timestamp Behavior**: Automatically defaults to the current date and time when adding an entry, with an editable date and time picker to adjust it before saving.
- **Confirmed Workspace Layout**: Complete, Gradle-buildable Android project folder bundled inside the workspace, paired with an interactive web preview, source file viewer, and one-click zip download for the Android project.
- **Gradle Wrapper Binary Note**: Because this web environment does not run the Android SDK or Gradle CLI, the generated wrapper properties will target Gradle `8.11.1` (paired with AGP `8.8.0`, Kotlin `2.1.0`, KSP `2.1.0-1.0.29`, Room `2.7.0`, and Compose BOM `2025.01.00`) without fabricating a binary wrapper jar. Opening the project in Android Studio automatically syncs the wrapper, and the README will cover the single CLI command if you build headlessly.

### 1. Overview & Core Concept

- **What It Does**: A focused single-screen utility for logging numeric measurements with a label, numeric value, and timestamp. Entries persist locally between app launches and can be deleted cleanly from the list.
- **Target Audience / Persona**: Individual Android users who want a fast, private, zero-account numeric log they can compile and install directly on their phone without cloud services or extra screens.
- **Key Value**: Strict core-loop simplicity—open the app, enter or adjust a label, value, and timestamp, save directly to on-device SQLite storage, review chronological history, and remove entries with a single action and safe confirmation/undo.

### 2. User Experience & Visual Design

- **Key User Flows**:
  1. **Zero-State First Launch**: Opens directly to the single tracker screen with the entry form anchored cleanly and a calm empty-state prompt explaining that saved entries stay on the device.
  2. **Add an Entry**: User types a label (e.g., `Coffee`, `Weight`, `Mileage`), enters a numeric value (integers or decimals, positive or negative), and optionally taps the pre-filled date/time controls to adjust the timestamp via native Material 3 DatePicker & TimePicker dialogs (or the HTML date/time picker in the web preview). Tapping **Save Entry** validates non-empty label and valid number inline, persists to Room (or `localStorage`), resets the label and value fields, refreshes the default timestamp to *now*, and shows a brief confirmation feedback toast/snackbar.
  3. **Review Entries**: Saved entries appear newest-first in a clean, scrollable list displaying the label, formatted timestamp as quiet unboxed metadata, and right-aligned tabular numeric value.
  4. **Delete an Entry**: Each row exposes an accessible delete button (`≥ 44px` / `48dp` touch target). Deleting removes the record from Room/storage and displays a brief **Undo** snackbar so accidental taps can be reversed immediately.
  5. **Web Companion Workflow (Desktop & Mobile)**: Alongside the live interactive tracker preview, users can switch cleanly to the **Project Files** view to inspect every Kotlin, Gradle, resource, `.gitignore`, and `README.md` file with copy support, view **Setup & GitHub** instructions for pushing and sideloading, or trigger **Download ZIP** from the top action bar to export the standalone Android project ready for Android Studio.

- **Visual Identity & Theme**:
  - *Aesthetic Direction*: Crisp utilitarian Swiss notebook—calm, legible, daylight-ready, with zero ornamental chrome or dashboard clutter. Both the native Material 3 Compose app and the web companion share the same cohesive visual language.
  - *Color Palette & Mood* (60-30-10 discipline):
    - Dominant neutral canvas (60%): Soft cool-slate white (`--background: #F7F8FA` / dark `#0F1115`).
    - Structural surfaces (30%): Pure white cards and hairline borders (`--surface: #FFFFFF`, `--border: #E5E7EB`, muted ink `#5C6470`).
    - Primary accent (10%): Deep slate-teal (`--primary: #0F5C6E`, hover `#0B4857`, soft tint `#EAF3F5`) reserved exclusively for primary actions, active tabs, and focus rings; semantic destructive red (`#B42318`) paired with a trash icon and explicit text/aria label for delete actions.
  - *Typography & Hierarchy*:
    - Display / Headings: `Plus Jakarta Sans` (SemiBold 600–700, tight tracking, `text-wrap: balance`).
    - Body & Labels: `Manrope` (Regular 400 / Medium 500, 15px–16px, relaxed line height).
    - Numeric Values, Timestamps & Code View: `JetBrains Mono` with `font-variant-numeric: tabular-nums` so values align cleanly down every column.
    - Native Android app mirrors this with clean Material 3 typography scale and `fontFeatureSettings = "tnum"` on numeric values and timestamps.
  - *Component Styling & Layout*:
    - Full desktop width (`max-w-6xl` workspace) using a balanced two-column split on desktop (`lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]` or `items-stretch`) pairing the mobile-ergonomic interactive Tracker phone canvas with the Android project overview, quick file preview, and export controls—never a cramped card floating in an empty void.
    - Top bar strictly follows a single-row 3-zone contract: wordmark (`Data Tracker`), concise single-line section tabs (`Preview`, `Files`, `Setup`), and one primary action button (`Download ZIP`).
    - Zero static pill badges or box-inside-box nesting: metadata (timestamp, file sizes, line counts, SDK targets) renders as quiet unboxed text with `·` separators and hairline row dividers.
    - Mobile-first touch ergonomics: all interactive buttons, picker triggers, and row delete actions enforce a minimum `44×44px` hitbox (`48dp` in Jetpack Compose), and sticky elements stay under 15% of viewport height.

- **Interactive Feedback & Motion**:
  - Inline field validation messages (no modal alert popups) paired with concise helper text.
  - Smooth compositor-only transitions (`≤ 200ms`, `transform` and `opacity` only) for tab switches, entry insertion/removal, and bottom snackbar undo notifications.
  - Respects `prefers-reduced-motion` and provides clear `focus-visible` outlines.

### 3. Key Product Decisions & Trade-Offs

- **Single Source of Truth for the Android Project**:
  - *Chosen Approach*: Generate every Android project file as real files inside an `android/` subdirectory (including Gradle version catalog, Kotlin source, Room schema/DAO/Database, ViewModel, Material 3 Compose UI, Android manifest, XML resources, `.gitignore`, and `README.md`) **and** bundle the exact same files dynamically into the client-side **Download ZIP** exporter via `jszip`.
  - *Why*: Keeping the real project files inside the repository lets users push straight to GitHub, browse them directly in the repo, or download a clean standalone zip in one click without ever drifting out of sync.
  - *Alternatives Considered*: Only showing code snippets in Markdown (harder to export cleanly) or replacing the Vite app entirely (breaks the live preview).

- **Room SQLite + Repository + StateFlow Architecture**:
  - *Chosen Approach*: Clean minimal MVVM stack inside the Android app (`DataEntry` Room entity → `DataEntryDao` returning `Flow<List<DataEntry>>` → `TrackerDatabase` singleton → `TrackerViewModel` exposing `StateFlow` UI state → single `TrackerScreen` composable).
  - *Why*: Standard, idiomatic Jetpack architecture that handles process death, configuration changes, and reactive UI updates without extra screens, dependency-injection frameworks, or boilerplate.
  - *Alternatives Considered*: Adding Hilt/Dagger (unnecessary complexity for a single-screen tracker) or putting raw SQL in composables (unmaintainable).

- **Minimal Scope Fidelity**:
  - *Chosen Approach*: Strictly keep the core loop—create entry (label, numeric value, editable timestamp defaulting to now), view saved list, and delete entry (with instant Undo snackbar). Zero accounts, zero cloud sync, zero charts/analytics dashboards, zero extra screens.
  - *Why*: Matches the user's explicit scope constraint and makes the starter codebase effortless to read and extend in Android Studio.

- **Authentic Local Packaging & GitHub Instructions**:
  - *Chosen Approach*: Explicitly surface the platform GitHub integration action alongside exact `gh repo create` / `git` commands and Android Studio + `adb install` sideload instructions.
  - *Why*: This environment has no pre-authorized GitHub credentials, so transparent, copy-ready commands and the built-in GitHub sync button give the fastest reliable path to the user's phone.

### 4. Technical Architecture & Data Strategy *(Technical Reference)*

- **Architecture & Component Diagram**:

```text
┌──────────────────────────────────────────────────────────────────────┐
│                   Native Android App (android/)                      │
├──────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  ┌──────────────────────┐    StateFlow / Actions   ┌──────────────┐  │
│  │    TrackerScreen     │ ◄─────────────────────── │  Tracker     │  │
│  │  (Jetpack Compose    │ ───────────────────────► │  ViewModel   │  │
│  │   + M3 Date/Time     │   save / delete / undo   │  (AndroidVM) │  │
│  │   Pickers + Snackbar)│                          └──────┬───────┘  │
│  └──────────────────────┘                                 │          │
│                                                  suspend / Flow      │
│                                                           ▼          │
│                                                    ┌──────────────┐  │
│                                                    │ DataEntryDao │  │
│                                                    │  (Room DAO)  │  │
│                                                    └──────┬───────┘  │
│                                                           │          │
│                                                           ▼          │
│                                                    ┌──────────────┐  │
│                                                    │   Tracker    │  │
│                                                    │   Database   │  │
│                                                    │  (SQLite DB) │  │
│                                                    └──────────────┘  │
└──────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────┐
│              Web Companion Preview & Project Exporter                │
├──────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  ┌────────────────────────────────────────────────────────────────┐  │
│  │  App Header  [Data Tracker]   [Preview | Files | Setup]  [ZIP] │  │
│  └────────────────────────────────────────────────────────────────┘  │
│         │                    │                       │               │
│         ▼                    ▼                       ▼               │
│  ┌──────────────┐   ┌──────────────────┐   ┌──────────────────────┐  │
│  │ Live Tracker │   │ Project File     │   │ GitHub & APK         │  │
│  │ Preview      │   │ Inspector        │   │ Sideload Guide       │  │
│  │ (Add / List  │   │ (Read-only view  │   │ (Copyable commands,  │  │
│  │  / Delete +  │   │  + Copy file)    │   │  ADB steps, creds    │  │
│  │  Undo toast) │   │                  │   │  notes)              │  │
│  └──────┬───────┘   └────────┬─────────┘   └──────────────────────┘  │
│         │                    │                                       │
│         ▼                    ▼                                       │
│  ┌──────────────┐   ┌──────────────────┐                             │
│  │ localStorage │   │ Vite Raw Imports │                             │
│  │ (Browser DB) │   │ of android/* +   │                             │
│  │              │   │ JSZip Export     │                             │
│  └──────────────┘   └──────────────────┘                             │
└──────────────────────────────────────────────────────────────────────┘
```

- **Data Model & State**:
  - **Android Room Entity (`data_entries` table)**:
    - `id: Long` (auto-generated primary key)
    - `label: String` (trimmed, non-blank entry name)
    - `value: Double` (numeric measurement, formatted cleanly without trailing `.0` for integers and tabular alignment)
    - `timestampMillis: Long` (Unix epoch milliseconds, ordered newest-first in queries)
  - **Web Preview Entity**: Mirrors the exact four fields in `localStorage` under a versioned key so edits persist across browser refreshes.
  - **Transient UI State**: Form inputs (`label`, `value`, `selectedTimestampMillis`), inline validation errors (`labelError`, `valueError`), picker visibility flags, and last deleted entry reference for one-tap Undo restoration.

- **Interactive Component & State Mapping**:
  - **Entry Form Card**: Validates non-empty label and finite numeric value on submit; opens date and time picker controls initialized to the current timestamp (resets to current time after successful save); clears inline errors as the user types.
  - **Saved Entries List**: Streams reactive updates from Room `Flow` (or React state synced to `localStorage`), sorted descending by `timestampMillis`; shows clean empty state when no entries exist.
  - **Row Delete & Undo Flow**: Clicking delete removes the item immediately from persistence and opens a bottom snackbar with an **Undo** action that re-inserts the exact record (preserving its original label, value, and timestamp).
  - **Project File Inspector**: Uses Vite glob raw imports to display the exact real files inside `android/` (so the UI always matches the repository contents), supports selecting any file and copying its contents to the clipboard with confirmation feedback.
  - **ZIP Export Handler**: Packages every file under `android/` (preserving relative paths, `.gitignore`, and `README.md`) into `data-tracker-android.zip` using `jszip` and triggers a client-side download with error handling if generation fails.
  - **Setup & GitHub Guide**: Organizes copy-ready steps for (1) initializing and pushing a new GitHub repo via `gh` CLI or standard `git` + Personal Access Token/SSH, (2) opening and syncing in Android Studio, (3) generating the debug APK via UI or Gradle CLI, and (4) sideloading onto an Android phone via USB (`adb install`) or direct file transfer.
