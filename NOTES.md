# 2027 Digital Planner — build notes

Fresh start, built from scratch. No old LockInArc code, assets, branding, or credentials were
carried over.

## Brief

- 2027 digital planner and tracker, calm and uncrowded
- Floating glass layout adapted from the `glass-sidebar-studio-focus` reference: rounded
  sidebar island inset from the viewport edges, active pill in the sidebar, Clear glass +
  Focus mode toggles, abstract dusk backdrop
- Local-first data, optional phone + laptop sync only. **No calendar sync**
- Installable web app

## Decisions

- React 19 + TypeScript + Vite, Zustand persistence under `planner-2027-v1`
- Hash routing (`#/dashboard` default, then `#/today` …) instead of a router dependency;
  keeps refresh/back/forward working
- Theme: monochrome, dark default with light option (graphite + chalk, then ink + paper)
- Typography: Fraunces Variable (`opsz.css`, optical sizing) for display figures and titles,
  Manrope Variable for UI, bundled locally. Note the registered family names include the
  `Variable` suffix; without it the app silently falls back to Georgia/system fonts
- Visual direction: "The Quiet Ledger", floating clear-glass edition — every card, pane,
  stat cell, ledger row, form footer, button, chip, and input is its own translucent glass
  surface (low-fill tint, specular rim/sheen, soft depth shadows, rounded corners, hover
  lift). The sidebar floats as a sticky rounded island inset from the top, bottom, and left
  edges. Editorial serif figures (typographic day score, stat cards, chart headline),
  direct-labeled charts, glass writing fields, and pill controls; monochrome only
- Clear glass is the default (`data-glass="clear"`): thinner fill and 12px blur so the scene
  shows through. The Clear glass toggle switches to a more tinted, stronger-blur frosted look
  (Zustand persist v2 migration + pre-paint script keep older saved planners on clear glass)
- Backdrop drawn in CSS (no image files by default); glass panels blur it; rich light
  pools at top-right and bottom-left give the panels something to refract. The whole scene
  is the single `--mesh` layer on `body::before`, customizable from Settings → Backdrop:
  six curated presets (Dusk default, Mist, Tide, Grove, Ember, Rose), three-colour custom
  mixes kept separately per theme, or an uploaded photo (resized on-device to a compact
  WebP/JPEG data URL) under a theme-aware fade slider. `src/lib/backdrop.ts` builds the
  gradients and sanitizes saved/imported/synced values; persist v3 migration and
  `replaceData` normalization fill defaults for older data. Grain is softened behind photos
- Life Dashboard is the first sidebar item and the default landing page (`#/dashboard`):
  derived entirely from existing planner data in the pure `src/lib/dashboard.ts` selectors,
  so no schema or persistence change was needed. The 14-day window scores four pillars
  (tasks due in the window, scheduled routines since each one started, tracker entries that
  hit target, and current goal progress) and averages the non-empty ones into a life score.
  Charts: a 270° score gauge with prior-period delta (only when the earlier window has real
  records), a daily rhythm line that breaks on days with nothing scheduled and averages
  active days only, a four-axis balance radar, a 16-week Monday-first consistency heatmap of
  everything logged (tasks, routines, trackers, journal, reflection), 7-day tracker bars
  against a dashed target, goal progress bars, and a 7-day routine dot matrix with streaks.
  Each chart is an accessible figure with an aria-label and labelled empty state
- Accessibility: skip link, focus-visible rings, semantic headings, aria labels on icon
  buttons, reduced-motion support, WCAG AA contrast in both themes
- Sample data is generated relative to today; "Start blank" leaves a genuinely quiet planner
- PWA: hand-written service worker precaching the hashed build assets (injected by a tiny
  Vite plugin), runtime cache for the rest, manifest with maskable icon and shortcuts
- Sync: one private JSON row per account in Supabase (`planner2027_states`, own-row RLS,
  realtime). The newest edit wins; a fresh, never-edited browser adopts the account's copy
  first so starter data cannot overwrite real work

## Phase 1 — commercial plumbing

- One-time-purchase model ($29 lifetime): license gate runs only when packaged
  (`isTauri()`) **and** a Gumroad product ID/permalink is configured; web/PWA and dev
  builds stay open as a demo
- License verification is browser-direct `POST https://api.gumroad.com/v2/licenses/verify`
  (CORS confirmed, form-encoded; product ID preferred, permalink fallback). 12s timeout;
  refunded / chargebacked / disputed purchases deactivate; 4xx = key mismatch; 429/5xx/network
  = transient
- Stored under `planner-license-v1` (key, email, purchase id, verifiedAt) — deliberately
  separate from `planner-2027-v1` so it is never exported, imported, synced, or wiped by
  "Start blank"
- Enforcement: 14-day offline grace (`OFFLINE_GRACE_DAYS`), quiet re-check when the last
  check is older than 24h on launch/focus/online (`increment_uses_count=false`), manual
  "Check now", two-tap "Deactivate this device" (keeps planner data)
- Sign-in moved to email OTP (`signInWithOtp` + `verifyOtp({ type: 'email' })`, 6–10 digits) so
  it works inside packaged webviews without deep links; magic link stays as a web-only
  alternate. Requires Supabase Magic Link template to include `{{ .Token }}` and custom
  SMTP (Resend) for real delivery
- About & updates: version injected from `package.json` via Vite `define.__APP_VERSION__`;
  `VITE_UPDATE_FEED_URL` points at a small JSON (`docs/update-feed.example.json`);
  platform-matched download link or Gumroad fallback; external links use
  `@tauri-apps/plugin-opener` inside Tauri and `window.open` otherwise
- Service worker skipped inside Tauri (`main.tsx`); cache version bumped to `v2`
- Platform helpers in `src/lib/platform.ts` (`isTauri`, `detectPlatform`, `openExternal`)

## Phase 2 — Tauri v2 shell + CI

- `src-tauri/`: `tauri.conf.json` (productName `2027 Planner`, version read from
  `../package.json`, identifier `com.quietledger.planner`, 1320×880 window with 980×660
  minimum, CSP allowing self + inline styles + data/blob images + https/wss connections,
  bundle metadata, Android minSdk 24), Cargo package `planner-2027` (lib
  `planner_2027_lib`), `capabilities/default.json` with `core:default`, `opener:default`,
  `dialog:default`, `fs:allow-write-text-file`
- Rust plugins: `tauri-plugin-opener`, `tauri-plugin-dialog`, `tauri-plugin-fs`, and the
  template's debug-only `tauri-plugin-log`
- Icons generated from `public/favicon.svg` with `npx tauri icon` — desktop `.ico`,
  `.icns`, PNG tiles plus Android mipmaps and iOS AppIcon set
- Backup export in packaged apps uses the native save dialog
  (`@tauri-apps/plugin-dialog` `save` + `@tauri-apps/plugin-fs` `writeTextFile`), with the
  web `<a download>` flow unchanged. The dialog plugin adds the chosen path to the fs
  scope automatically; only `fs:allow-write-text-file` is granted
- `.github/workflows/release.yml`: on tag `v*` (or manual dispatch, artifacts only)
  builds Windows NSIS+MSI, macOS universal DMG, and a universal debug-signed Android APK;
  the publish job generates `latest.json` (via `scripts/make-update-feed.mjs`), creates a
  draft GitHub release with renamed assets, and force-pushes `latest.json` to an orphan
  `update-feed` branch (raw.githubusercontent.com URL for `VITE_UPDATE_FEED_URL`)
- Android CI targets Tauri CLI 2.13.1's template: compileSdk/targetSdk 37, NDK
  29.0.13846066, Gradle 9.9.2, Java 21, Rust targets for all four ABIs. First APK is
  debug-signed (debugApplicationIdSuffix removed so it shares `com.quietledger.planner`
  with future release builds); a release keystore is a pre-sale task
- Build-time config in CI comes from repo Variables (or Secrets) with the same
  `VITE_*` names as `.env.local`; jobs emit warnings when licensing or sync vars are
  missing

## Not done / next

- Live Supabase sync has not been exercised against a real project yet: it needs keys in
  `.env.local` and the setup SQL run in Supabase (step-by-step in README and Settings)
- License flow verified against mocked Gumroad/Supabase responses (Playwright, 92 checks);
  still needs one real purchase key against a real Gumroad product
- Tauri shell has not been compiled yet (no Rust/WebKit toolchain locally, crates.io
  blocked here): first GitHub Actions run or local `npm run tauri dev` must confirm the
  Rust build, CSP in the packaged webview, native backup save dialog, opener links,
  OTP flow, and icons. Verify Android SDK 37 / NDK 29 / Gradle 9.9.2 are available to
  sdkmanager, and the macOS universal target path.
- Android release signing: generate a keystore, store base64/alias/password in GitHub
  Secrets, add `keystore.properties` + release signing config to the generated Gradle
  project before selling (first APK is debug-signed)
- Change `com.quietledger.planner` to the final reverse-DNS identifier before first
  public release; push repo to GitHub and add `VITE_*` repo Variables
- Update feed notes in `latest.json` are a generic sentence for now; optionally feed
  release notes from the tag/commit or edit them
- Calendar sync is intentionally out of scope
- Roll-over into future years (renaming "2027", dynamic year) still to do; also Start
  Here PDF (unsigned install warnings) and Gumroad listing copy/screenshots
