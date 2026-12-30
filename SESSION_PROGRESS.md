# Planner 2027 — session progress

## Goal
Sell "pay once, lifetime access, all platforms (Win/macOS/Android+iOS via App Store unlocked by same key), $29, roll-over into future years, public repo". Launch at $0 cost first (unsigned builds).

## Status
- **Phase 1 (licensing, About/updates, platform plumbing): DONE + verified (77/77 Playwright checks).**
- **Phone + laptop sync: REMOVED from the app (2026-12-30)** — deferred until there is budget for a sending domain/email service. No Supabase/Resend dependency, no env vars, no network account.
- **Phase 2 (Tauri v2 shell, icons, GitHub Actions release pipeline): written + committed, NOT yet compiled (no Rust here).**
- Local git repo initialized on `main`, initial commit `7dd9066`; repo-local identity is `The Quiet Ledger <noreply@thequietledger.local>` — change before pushing.
- Preview server running at http://127.0.0.1:4173 (serves current `dist/`).

## Phase 1 — what exists
- `src/lib/license.ts` — Gumroad `POST /v2/licenses/verify`, 14-day offline grace, 24h quiet re-check, refund/chargeback/dispute deactivate, gate only when packaged (`isTauri()`) **and** product configured. Key under `planner-license-v1` (separate from planner data, never exported/imported).
- `src/lib/updates.ts` + `src/lib/platform.ts` — update feed check (semver), platform download picker, `isTauri`, `detectPlatform`, `openExternal` (plugin-opener in Tauri, `window.open` otherwise).
- Components: `LicenseGate`, `LicenseForm`, `LicenseCard`, `AboutCard`, `Brand`; `App.tsx` gate + auto-check; `SettingsPage` profile, appearance, backdrop, license, backup import/export, start blank/restore sample, about.
- Env: `src/globals.d.ts`, `vite.config.ts` injects `__APP_VERSION__` from `package.json` (0.1.0); `public/sw.js` cache `v3`; SW skipped in Tauri.
- Docs: `.env.example` (`VITE_GUMROAD_*`, `VITE_UPDATE_FEED_URL` only), `README.md` (licensing rules, update feed, release pipeline), `NOTES.md` (decisions + gaps), `docs/update-feed.example.json`, `SESSION_PROGRESS.md`.

## Sync removal (2026-12-30)
- Deleted `src/lib/sync.ts`; removed `@supabase/supabase-js` from `package.json`/lockfile.
- Removed sync UI/status from `SettingsPage.tsx`, sidebar footer in `App.tsx`, `SyncState`/`SyncStatus` types, sync state + `touched` flag from `store.ts`, sync CSS and `sync-*` classes (license card classes renamed `license-overview/state/dot/devices`), sync mentions from docs/copy, Supabase env vars from `.env.example`, `.env.local` and `.github/workflows/release.yml`; removed sync warnings from release jobs. SW cache bumped `v2` → `v3`.
- `replaceData` kept for backup import; `isPlannerShape` kept for import validation.
- External Supabase project + Resend setup remain untouched/dormant (see below) in case sync is re-implemented later.

## Phase 2 — what exists
- `src-tauri/tauri.conf.json` — product `2027 Planner`, version read from `../package.json`, identifier `com.quietledger.planner` (change before first public release), window 1320×880 (min 980×660), CSP (`default-src 'self'`; inline styles; data/blob/https images; https/wss connect; ipc), bundle metadata, Android minSdk 24, icons.
- `src-tauri/Cargo.toml` — package `planner-2027`, lib `planner_2027_lib`; tauri 2.13.1, tauri-build 2.8.1, plugins `opener`, `dialog`, `fs`, `log` (debug only).
- `src-tauri/src/lib.rs` / `main.rs` — builder registers opener, dialog, fs (+ log in debug).
- `src-tauri/capabilities/default.json` — `core:default`, `opener:default`, `dialog:default`, `fs:allow-write-text-file`.
- `src-tauri/icons/` — generated from `public/favicon.svg` via `npx tauri icon`: `.ico`, `.icns`, PNG tiles, Android mipmaps + iOS AppIcon set.
- Backup export in packaged apps uses native save dialog (`@tauri-apps/plugin-dialog` + `@tauri-apps/plugin-fs`, dynamic imports in `SettingsPage.tsx`); web keeps `<a download>`.
- `.github/workflows/release.yml` — on tag `v*` or manual dispatch:
  - `desktop` matrix: Windows (NSIS setup.exe + MSI), macOS universal `.dmg` (`--target universal-apple-darwin`), Rust cache, `npm ci`, `npx tauri build`, staged/renamed assets → workflow artifacts.
  - `android`: Java 21, SDK platform 37 + build-tools 37.0.0 + NDK 29.0.13846066 (matches CLI 2.13.1 template: Gradle 9.9.2, AGP 9.5.2), 4 Rust Android targets, `npx tauri android init --ci --skip-targets-install`, `npx tauri android build --debug --apk --ci` → `2027-Planner-<version>-android.apk` (debug-signed, installable, no keystore needed).
  - `publish` (only tags): generates `latest.json` via `scripts/make-update-feed.mjs`, creates **draft** GitHub release with all assets + `latest.json`, force-pushes `latest.json` to orphan `update-feed` branch → `VITE_UPDATE_FEED_URL=https://raw.githubusercontent.com/<owner>/<repo>/update-feed/latest.json`.
  - Build config comes from repo **Variables** (or Secrets): `VITE_GUMROAD_PRODUCT_ID`, `VITE_GUMROAD_PRODUCT_PERMALINK` (optional), `VITE_GUMROAD_PRODUCT_URL`, `VITE_UPDATE_FEED_URL`; jobs warn if licensing vars are missing.
- `package.json` script `"tauri": "tauri"`, deps `@tauri-apps/cli`, `@tauri-apps/plugin-dialog`, `@tauri-apps/plugin-fs`, `@tauri-apps/plugin-opener`.

## Verification done this session
- `npm run lint` clean; `npm run build` clean; `dist/` has no Supabase references.
- Playwright `/tmp/opencode/qa/phase1.mjs`: **77/77 checks pass** on production preview 4173 (unconfigured) + configured test build on 5176 (mock Gumroad/update env, simulated Tauri). Covers removal of sync UI, license activation/refund/grace/expired/reconnect/deactivate, update feed states, Windows label, light/dark + 390px gate layout, SW v3, web backup download. Screenshots `/tmp/opencode/shots/p1-*.png`.
- `scripts/make-update-feed.mjs` tested locally (valid JSON); workflow YAML parsed OK; `tauri info` read config/CSP/plugins without error.
- Earlier live Supabase/Resend OTP verification is preserved in the Dormant section below but is no longer part of the app or launch.

## Not verified yet (first CI run / local Rust)
- Rust compile + packaging of `src-tauri` (no Rust/WebKit locally; crates.io returned 403 here).
- CSP inside packaged webview, native backup save dialog + fs permission, opener links, icons.
- Android SDK package names/versions on sdkmanager (`platforms;android-37`, `build-tools;37.0.0`, `ndk;29.0.13846066`), universal APK path, macOS universal bundle path globs, `tauri android init --ci` in CI.
- `npx tauri icon` output not visually reviewed in an installed app.

## Dormant external services (unused by the app; kept for possible sync re-implementation)
- Supabase org **Builtbyjo**, project **planner-2027** (`flmptdhyzjdyxyxbvxmj`), region `us-west-2`, URL `https://flmptdhyzjdyxyxbvxmj.supabase.co`; table `public.planner2027_states` with own-row RLS + realtime; test user `univrzz4789@gmail.com` confirmed; one sync row with sample/real planner data. MCP server configured globally in `/root/.config/opencode/opencode.json`.
- Resend: MCP server connected; free plan, no verified domain; Supabase custom SMTP uses `smtp.resend.com:465`, sender `onboarding@resend.dev` (only delivers to `univrzz4789@gmail.com`); both auth templates include `{{ .Token }}` (project sends 8-digit codes).
- If sync returns: add a verified sending domain (or use Gmail/Brevo SMTP), re-add `src/lib/sync.ts` + `@supabase/supabase-js`, sync UI, env vars and CI vars. No code for it remains in the app.

## What I need from you (real builds / launch)
1. **Gumroad**: create product ("2027 Planner", $29) → `VITE_GUMROAD_PRODUCT_ID`, optional `VITE_GUMROAD_PRODUCT_PERMALINK`, `VITE_GUMROAD_PRODUCT_URL`.
2. **GitHub**: change git author, push public repo, add the `VITE_*` repo Variables, set `VITE_UPDATE_FEED_URL` after first release (URL pattern above). Push tag `v0.1.0` → workflow builds → review draft release → Publish.
3. **Before charging money / Play Store**: create Android release keystore, back it up offline twice, store `ANDROID_KEY_BASE64` / `ANDROID_KEY_ALIAS` / `ANDROID_KEY_PASSWORD` secrets, add `keystore.properties` + release `signingConfig` to the generated `src-tauri/gen/android/app/build.gradle.kts` (Tauri Android signing guide). Same keystore forever.
4. **Before first public release**: change bundle id `com.quietledger.planner` in `src-tauri/tauri.conf.json` if desired (tied to desktop localStorage + future iOS record).

## Still to build (Phase 3)
- Year roll-over: rename "2027 Planner" / dynamic year + future-year data migration.
- Start Here PDF (unsigned install warnings: Windows SmartScreen "More info → Run anyway", macOS right-click Open) + Gumroad listing copy/screenshots.
- Release notes in `latest.json` are generic; optionally derive from tag/commit.
- iOS deferred until revenue ($99/yr Apple Developer Program); reuse same license key.
- Optional: code signing/notarization (macOS Developer ID + Windows cert), Linux desktop build.
- Deferred: phone + laptop sync (needs budget for domain/email).

## Environment notes
- Preview: `npm run preview -- --host 0.0.0.0 --port 4173` (currently running), serving current `dist/` built with no sync env.
- Configured test build for QA lives in `/tmp/opencode/test-dist` (mock `VITE_GUMROAD_PRODUCT_ID=testprod`, `VITE_UPDATE_FEED_URL=https://updates.example.test/latest.json`), served on 5176 only during tests.
- QA scripts `/tmp/opencode/qa/` (`phase1.mjs`, `dashboard-live.mjs`, etc.); screenshots `/tmp/opencode/shots/`; `phase1-out.txt` holds latest run.
- No git remote; no Rust/cargo locally.
