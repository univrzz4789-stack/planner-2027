# Planner 2027 — session progress

## Goal
Sell "pay once, lifetime access, all platforms (Win/macOS/Android+iOS via App Store unlocked by same key), $29, roll-over into future years, public repo". Launch at $0 cost first (unsigned builds).

## Phase 1 — DONE & verified (92/92 Playwright checks)
New files:
- `src/globals.d.ts` — declares `__APP_VERSION__`
- `src/lib/platform.ts` — `isTauri()`, `detectPlatform()`, `openExternal(url)` (opener plugin in Tauri, `window.open` otherwise)
- `src/lib/updates.ts` — `checkForUpdates()`, `compareVersions()`, `parseUpdateFeed()`, `updateDownloadLink()`, `APP_VERSION`
- `src/lib/license.ts` — license store: Gumroad `verify` (POST), 14-day offline grace, 24h quiet re-check, refund/chargeback/dispute deactivate, `isLicenseGateRequired()`, `gumroadProductUrl()`, `gumroadLibraryUrl()`
- `src/components/Brand.tsx` — extracted `LogoMark`
- `src/components/LicenseForm.tsx` — key input + activate
- `src/components/LicenseGate.tsx` — full-screen activation screen
- `src/components/LicenseCard.tsx` — Settings license status / Check now / two-tap Deactivate
- `src/components/AboutCard.tsx` — version + update check + platform download link
- `docs/update-feed.example.json` — example update feed
- `SESSION_PROGRESS.md` — this file

Edited:
- `src/lib/sync.ts` — `sendEmailCode()` + `verifyEmailCode()` (6–10 digit OTP, `type: 'email'`); kept `sendMagicLink()` web-only
- `src/App.tsx` — renders `LicenseGate` when `isLicenseGateRequired() && status !== 'active'`; `useLicenseAutoCheck()`
- `src/main.tsx` — service worker skipped inside Tauri
- `vite.config.ts` — `define: { __APP_VERSION__: package.json version }`
- `public/sw.js` — `VERSION = 'v2'`
- `src/pages/SettingsPage.tsx` — email → 6-digit code flow, resend cooldown, "Use a different email", web-only magic-link fallback, `LicenseCard`, `AboutCard`, updated unconfigured sync instructions
- `src/index.css` — Phase 1 styles for gate, license card/form, about row, OTP input + mobile tweaks
- `.env.example`, `README.md`, `NOTES.md` — documented all env vars, OTP/Resend/`{{ .Token }}` setup, licensing rules, update feed format

Verified:
- `npm run lint` clean, `npm run build` clean (`dist/` current)
- Playwright `phase1.mjs` (92 checks) against production preview 4173 (unconfigured) + test build 5176 (configured env, mocked Gumroad/Supabase/update feed): no-gate on web, gate on simulated Tauri, auto-focus, disabled submit, invalid / network / refund / good key, 24h recheck skip, 2-day offline grace + settings note, 15-day expiry gate + "Check again" reconnect, expired auto-recheck, key replacement, refund on Check now, two-tap deactivate, update states (available/latest/bad feed/500/network/unconfigured), Windows download label, OTP request + verify + resend cooldown + reset + magic link, packaged app hides magic link, light/dark gate, 390px no overflow, PWA SW v2 active
- Screenshots in `/tmp/opencode/shots/p1-*.png`

## What I need from you (Phase 2 real builds)
1. Supabase project: `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` → put in `/root/lock-in/.env.local`
   - SQL Editor: run `SYNC_SQL` (from `src/lib/sync.ts` or Settings → Show setup SQL)
   - Auth → URL Configuration: Site URL + `http://localhost:5173/**` + deployed URL `/**`
   - Auth → Emails → Magic Link: include `{{ .Token }}` in the body (sends the 6-digit code)
   - Auth → SMTP Settings: connect Resend (host `smtp.resend.com`, port 465, user `resend`, password = Resend API key, verified from-address)
2. Gumroad: create product ("2027 Planner", $29), get **Product ID** (and permalink) → `VITE_GUMROAD_PRODUCT_ID`, optional `VITE_GUMROAD_PRODUCT_PERMALINK`, `VITE_GUMROAD_PRODUCT_URL`
3. Later: host `latest.json` for `VITE_UPDATE_FEED_URL` (see `docs/update-feed.example.json`)

`.env.example` lists all build-time Vite vars. Web/PWA/dev builds stay open even with license vars set; only packaged (Tauri) builds gate.

## Phase 2 — next (Tauri v2 shell + CI, $0 upfront)
- `npx tauri init` → `src-tauri/tauri.conf.json`, identifier e.g. `com.quietledger.planner2027`, version synced from package.json, windows/macos/android targets, opener plugin capability, CSP, icons
- Generate `.ico` / `.icns` / Android icons from `public/*.png`
- No Rust toolchain here — do Tauri build via GitHub Actions (public repo)
- GitHub Actions matrix: tag → Windows `.exe` (NSIS/MSI), macOS `.dmg` (unsigned), Android `.apk` (debug-signed or keystore in Secrets) → GitHub Release assets → update `latest.json`
- Test packaged builds: license gate, OTP sign-in, backup export/import (download in webview), photo upload/backdrop, external links, back button, no service worker
- `git init` + public GitHub repo (also unlocks free macOS CI minutes)
- Start Here PDF for unsigned install warnings

## Phase 3 — after launch
- iOS: deferred (needs $99/yr Apple Dev + App Store review); same license key unlocks it when live
- Year roll-over: rename "2027 Planner" / make year dynamic + future-year data migration
- Host update feed (`latest.json`) on GitHub Pages/raw

## Environment
- Preview running on port 4173 (`npm run preview -- --host 0.0.0.0 --port 4173`), serving current `dist/`
- Test build with mock env was in `/tmp/opencode/test-dist` (port 5176, stopped)
- QA scripts in `/tmp/opencode/qa/` (`phase1.mjs`, `dashboard*.mjs`); screenshots `/tmp/opencode/shots/`
- `/root/lock-in` is NOT a git repo yet; no `.env.local` yet
- No Rust/cargo installed locally

## Open decisions / notes
- iOS not included at $0 launch (Apple $99/yr)
- Unsigned `.exe`/`.dmg` show one-time OS warning — covered by Start Here PDF
- Gumroad license `increment_uses_count`: note Gumroad's "uses" count is just informational here (we never enforce a device cap); activation uses true, rechecks use false
