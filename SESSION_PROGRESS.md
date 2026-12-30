# Planner 2027 — session progress

## Goal
Sell "pay once, lifetime access, all platforms (Win/macOS/Android+iOS via App Store unlocked by same key), $29, roll-over into future years, public repo". Launch at $0 cost first (unsigned builds).

## Status
- **Phase 1 (licensing, OTP sync, About/updates, platform plumbing): DONE + verified (94/94 Playwright checks).**
- **Phase 2 (Tauri v2 shell, icons, GitHub Actions release pipeline): written + committed, NOT yet compiled (no Rust here).**
- Local git repo initialized on `main`, initial commit `7dd9066`, 115 files tracked. Repo-local identity is `The Quiet Ledger <noreply@thequietledger.local>` — change it before pushing.
- Preview server running at http://127.0.0.1:4173 (serves current `dist/`).

## Phase 1 — what exists
- `src/lib/license.ts` — Gumroad `POST /v2/licenses/verify`, 14-day offline grace, 24h quiet re-check, refund/chargeback/dispute deactivate, gate only when packaged (`isTauri()`) **and** product configured. Key under `planner-license-v1` (separate from planner data, never exported/synced).
- `src/lib/updates.ts` + `src/lib/platform.ts` — update feed check (semver), platform download picker, `isTauri`, `detectPlatform`, `openExternal` (plugin-opener in Tauri, `window.open` otherwise).
- `src/lib/sync.ts` — email one-time code OTP (`signInWithOtp` + `verifyOtp({ type: 'email' })`, 6–10 digits; live Supabase project sends 8); magic link kept web-only. `sendEmailCode`, `verifyEmailCode`.
- Components: `LicenseGate`, `LicenseForm`, `LicenseCard`, `AboutCard`, `Brand`; `App.tsx` gate + auto-check; `SettingsPage` OTP flow, license card, about card, data export notice.
- Env: `src/globals.d.ts`, `vite.config.ts` injects `__APP_VERSION__` from `package.json` (0.1.0); `public/sw.js` cache `v2`; SW skipped in Tauri.
- Docs: `.env.example` (all `VITE_*`), `README.md` (sync OTP/Resend setup, licensing rules, update feed, release pipeline), `NOTES.md` (decisions + gaps), `docs/update-feed.example.json`, `SESSION_PROGRESS.md`.

## Phase 2 — what exists
- `src-tauri/tauri.conf.json` — product `2027 Planner`, version read from `../package.json`, identifier `com.quietledger.planner` (change before first public release), window 1320×880 (min 980×660), CSP (`default-src 'self'`; inline styles; data/blob/https images; https/wss connect; ipc), bundle metadata, Android minSdk 24, icons.
- `src-tauri/Cargo.toml` — package `planner-2027`, lib `planner_2027_lib`; tauri 2.13.1, tauri-build 2.8.1, plugins `opener`, `dialog`, `fs`, `log` (debug only).
- `src-tauri/src/lib.rs` / `main.rs` — builder registers opener, dialog, fs (+ log in debug).
- `src-tauri/capabilities/default.json` — `core:default`, `opener:default`, `dialog:default`, `fs:allow-write-text-file`.
- `src-tauri/icons/` — generated from `public/favicon.svg` via `npx tauri icon`: `.ico`, `.icns`, PNG tiles, Android mipmaps + iOS AppIcon set.
- Backup export in packaged apps now uses native save dialog (`@tauri-apps/plugin-dialog` + `@tauri-apps/plugin-fs`, dynamic imports in `SettingsPage.tsx`); web keeps `<a download>`.
- `.github/workflows/release.yml` — on tag `v*` or manual dispatch:
  - `desktop` matrix: Windows (NSIS setup.exe + MSI), macOS universal `.dmg` (`--target universal-apple-darwin`), Rust cache, `npm ci`, `npx tauri build`, staged/renamed assets → workflow artifacts.
  - `android`: Java 21, SDK platform 37 + build-tools 37.0.0 + NDK 29.0.13846066 (matches CLI 2.13.1 template: Gradle 9.9.2, AGP 9.5.2), 4 Rust Android targets, `npx tauri android init --ci --skip-targets-install`, `npx tauri android build --debug --apk --ci` → `2027-Planner-<version>-android.apk` (debug-signed, installable, no keystore needed).
  - `publish` (only tags): generates `latest.json` via `scripts/make-update-feed.mjs`, creates **draft** GitHub release with all assets + `latest.json`, force-pushes `latest.json` to orphan `update-feed` branch → `VITE_UPDATE_FEED_URL=https://raw.githubusercontent.com/<owner>/<repo>/update-feed/latest.json`.
  - Build config comes from repo **Variables** (or Secrets) named `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_GUMROAD_PRODUCT_ID`, `VITE_GUMROAD_PRODUCT_PERMALINK` (optional), `VITE_GUMROAD_PRODUCT_URL`, `VITE_UPDATE_FEED_URL`; jobs warn if licensing/sync vars missing.
- `package.json` script `"tauri": "tauri"`, deps `@tauri-apps/cli`, `@tauri-apps/plugin-dialog`, `@tauri-apps/plugin-fs`, `@tauri-apps/plugin-opener`.

## Verification done this session
- `npm run lint` clean; `npm run build` clean.
- Playwright `/tmp/opencode/qa/phase1.mjs`: 94 checks pass on production preview 4173 (unconfigured) + test build 5176 (configured env, mocked Gumroad/Supabase/update feed, simulated Tauri). Includes gate activation/refund/grace expiry/reconnect/deactivate, update states, Windows label, OTP send/verify/resend/reset/magic-link, packaged hides magic link, light/dark + 390px gate layout, SW v2, web backup download. Screenshots `/tmp/opencode/shots/p1-*.png`.
- `scripts/make-update-feed.mjs` tested locally (valid JSON); workflow YAML parsed OK (node `yaml`); `tauri info` read the config/CSP/plugins without error; Tauri config JSON valid (ajv schema check crashed on a Tauri-schema regex quirk, not a config error).

## Not verified yet (first CI run / local Rust)
- Rust compile + packaging of `src-tauri` (no Rust/WebKit locally; crates.io returned 403 here).
- CSP inside packaged webview, native backup save dialog + fs permission, opener links, OTP in webview, icons.
- Android SDK package names/versions on sdkmanager (`platforms;android-37`, `build-tools;37.0.0`, `ndk;29.0.13846066`), universal APK path, macOS universal bundle path globs, `tauri android init --ci` in CI.
- `npx tauri icon` output not visually reviewed in an installed app.

## Supabase (live project, set up via MCP)
- Org **Builtbyjo**, project **planner-2027** (`flmptdhyzjdyxyxbvxmj`), region `us-west-2`.
- URL `https://flmptdhyzjdyxyxbvxmj.supabase.co`; publishable key `sb_publishable_p8-D6SFAPOTTRkgfXusWRQ_ota-z_y0` (legacy anon also available). Written to `.env.local` (gitignored) as `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`.
- Applied migrations `planner_sync_table` and `optimize_planner_sync_policies`: table `public.planner2027_states` (user_id PK → auth.users cascade, data jsonb, updated_at), RLS enabled with 4 own-row policies using `(select auth.uid())`, grants only to `authenticated` + `service_role` (anon revoked), added to `supabase_realtime`. Security/performance advisors clean.
- Verified: auth health 200, email provider enabled + signups allowed, anon REST select returns 401 (permission denied), `npm run build` bakes the URL in, preview 4173 Settings shows the email-code form (not "Sync is off"). `src/lib/sync.ts` `SYNC_SQL` updated to match the optimized policies.
- Supabase MCP configured globally in `/root/.config/opencode/opencode.json` (project-scoped URL `project_ref=flmptdhyzjdyxyxbvxmj`), OAuth done.
- **Resend live**: MCP server connected globally. No verified domain yet; custom SMTP in Supabase uses `smtp.resend.com:465`, user `resend`, sender `onboarding@resend.dev` (sandbox: delivers only to the Resend account email `univrzz4789@gmail.com`). Both **Magic link or OTP** and **Confirm sign up** templates updated with `{{ .Token }}` + subject `Your 2027 Planner sign-in code`.
- **Live OTP + sync verified** (2026-12-30): real code email delivered via Resend (project sends **8-digit** codes; UI copy changed from "6-digit" to generic "code", input accepts 6–10 digits); real user `univrzz4789@gmail.com` confirmed + signed in, sync row `public.planner2027_states` upserted (11 tasks / 3 goals / 4 habits / 2 journal / 1 reflection, meta.updatedAt 2026-12-30T04:40:23.592Z). Fresh second-device Playwright session verified via real OTP → Settings shows signed in + Synced → pulled identical remote data (6/6 checks, `/tmp/opencode/qa/sync-e2e.mjs`).
- Remaining before launch: add a domain to Resend (~$10/yr; currently 0 domains so buyer emails won't deliver), then swap Supabase SMTP sender to e.g. `hello@yourdomain.com`; optional Auth → URL Configuration Site URL `http://localhost:4173` + Redirect URLs `http://localhost:4173/**`, `http://localhost:5173/**` (+ deployed `/**`).

## What I need from you (real builds / launch)
1. **Supabase / Resend**: add a verified sending domain to Resend before launch and switch the Supabase SMTP sender from `onboarding@resend.dev` to that domain (sandbox only delivers to your own Resend email). Optional: URL Configuration for the web magic-link fallback. Reuse the two Supabase values from `.env.local` as GitHub repo Variables too.
2. **Gumroad**: create product ("2027 Planner", $29) → `VITE_GUMROAD_PRODUCT_ID`, optional `VITE_GUMROAD_PRODUCT_PERMALINK`, `VITE_GUMROAD_PRODUCT_URL`
3. **GitHub**: change git author, push public repo, add the `VITE_*` repo Variables, set `VITE_UPDATE_FEED_URL` after first release (URL pattern above). Push tag `v0.1.0` → workflow builds → review draft release → Publish.
4. **Before charging money / Play Store**: create Android release keystore, back it up offline twice, store `ANDROID_KEY_BASE64` / `ANDROID_KEY_ALIAS` / `ANDROID_KEY_PASSWORD` secrets, add `keystore.properties` + release `signingConfig` to the generated `src-tauri/gen/android/app/build.gradle.kts` (Tauri Android signing guide). Same keystore forever.
5. **Before first public release**: change bundle id `com.quietledger.planner` in `src-tauri/tauri.conf.json` if desired (tied to desktop localStorage + future iOS record).

## Still to build (Phase 3)
- Year roll-over: rename "2027 Planner" / dynamic year + future-year data migration.
- Start Here PDF (unsigned install warnings: Windows SmartScreen "More info → Run anyway", macOS right-click Open) + Gumroad listing copy/screenshots.
- Release notes in `latest.json` are generic; optionally derive from tag/commit.
- iOS deferred until revenue ($99/yr Apple Developer Program); reuse same key/Supabase.
- Optional: code signing/notarization (macOS Developer ID + Windows cert), Linux desktop build.

## Environment notes
- Preview: `npm run preview -- --host 0.0.0.0 --port 4173` (currently running).
- QA scripts `/tmp/opencode/qa/` (`phase1.mjs`, `dashboard*.mjs`, etc.); screenshots `/tmp/opencode/shots/`.
- `dist/` current and built with `.env.local` (Supabase configured); no git remote; no Rust/cargo locally.
- Preview test build with mock env was `/tmp/opencode/test-dist` (served on 5176 only during tests; stopped).
