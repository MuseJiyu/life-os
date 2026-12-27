# LIFE OS — Personal Life Management System

A 100% offline, privacy-first Android application built with **Expo (SDK 58)**, **React Native**, **TypeScript**, **Expo Router**, **Zustand**, and local **SQLite (`expo-sqlite`)**.

No login, no backend, no cloud sync. Every record stays strictly on your device.

---

## Features & Modules

- **Home Dashboard:** Time-of-day greeting, daily rotating motivational message, honest daily progress ring, Today’s Top 3 Tasks, Habits & Islamic summaries, separated USD & Sl.Sh financial balances, and quick access to all modules.
- **Discipline & Habit Tracker:** Full CRUD for custom habits (daily/weekly/monthly), explicit `Completed` / `Missed` / `Unrecorded` tracking, streaks, completion rates, and calendar heatmap. Starts completely empty (optional one-tap starter habit template button in the empty state).
- **Money Manager (USD & Sl.Sh):** Strictly separated ledgers for **USD ($)** (stored as integer cents) and **Somaliland Shilling (Sl.Sh)** (stored as whole shillings). Manual exchange rate configuration with an opt-in labeled estimate toggle — balances are never silently mixed. Full CRUD for transactions, custom categories, category spending bars, and savings goals with contribution logging.
- **Islamic Companion:** Respectful five daily prayers checklist (`Fajr`, `Dhuhr`, `Asr`, `Maghrib`, `Isha`) with `Prayed` / `Missed` / `Unrecorded` states, daily Quran reading goal, session logger (CRUD), and weekly progress chart.
- **Task Manager:** Full CRUD with descriptions, `Low`/`Medium`/`High` priorities, due dates, overdue indicators, filters, and pinned **Top 3 Daily Priorities**.
- **Decision Journal:** Full 9-field decision record, open vs. reviewed filter, search, and outcome review flow.
- **Daily Journal & Reflection:** Calendar-based 5-prompt evening reflection editor with full-text search, edit, and delete.
- **Statistics & Progress:** Weekly (7-day) and monthly (30-day) performance views across all modules, explicitly separating unrecorded activity from missed activity.
- **Settings & Data Safety:** Dark (default) / Light theme toggle, default currency, manual exchange rate config, offline local notification reminders (`expo-notifications`), full JSON Backup & Restore, Transactions CSV export, Journal Markdown export, two-step data wipe, and About screen.

---

## Database & Data Safety

- Engine: `expo-sqlite` (`life_os.db`) with `PRAGMA foreign_keys = ON` and `WAL` mode.
- Schema versioning via `PRAGMA user_version` (`CURRENT_SCHEMA_VERSION = 1`).
- Unrecorded days are never stored or treated as failures.
- Backup restore runs inside an atomic SQLite transaction after validating the JSON schema.

---

## Running in Development (Expo Go)

```bash
cd /home/muusecabdidahir/.gemini/antigravity/scratch/life-os
npx expo start
```

1. Install **Expo Go** from the Google Play Store on your Samsung phone.
2. Scan the QR code shown in the terminal with Expo Go (same Wi-Fi network), or run `npx expo start --tunnel` if your phone is on a different network.

*(Note: For full background/scheduled notification testing on Android, a development build or preview APK is recommended.)*

---

## Building an Installable Android APK (EAS Build)

`eas.json` is pre-configured with a `preview` profile that outputs a direct, installable **`.apk`**.

1. Log in to your Expo account (create a free one at [expo.dev](https://expo.dev) if needed):
   ```bash
   npx eas-cli login
   ```
2. Initialize/link your EAS project (first time only):
   ```bash
   npx eas-cli init
   ```
3. Build the Android APK:
   ```bash
   npx eas-cli build -p android --profile preview
   ```
4. When the cloud build finishes, EAS prints a download URL and QR code for `LIFE OS.apk`.

---

## Installing the APK on a Samsung Android Phone

### Option A — Direct download
1. Open the EAS build download link/QR code on your Samsung phone and download the `.apk`.
2. Tap the downloaded file in **My Files → Downloads**.
3. If prompted *"For your security, your phone isn't allowed to install unknown apps from this source"*, tap **Settings** → toggle **Allow from this source** on for your browser or My Files.
4. Tap **Install**, then open **LIFE OS**.

### Option B — USB via `adb`
1. Enable **Developer options → USB debugging** on your Samsung phone and connect it via USB.
2. Run:
   ```bash
   adb install -r path/to/life-os.apk
   ```

### Rebuilding the APK after changes
Bump `version` in `app.json` (optional) and re-run:
```bash
npx eas-cli build -p android --profile preview
```
Install the new APK over the existing one—Android preserves your local SQLite database across same-package upgrades (`com.lifeos.personal`). Always export a JSON backup from **Settings** before major upgrades.
