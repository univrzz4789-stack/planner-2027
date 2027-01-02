# LifeStudio — session progress

## Goal
Sell "pay once, lifetime access, all platforms (Win/macOS/Android+iOS via App Store unlocked by same key), $29, roll-over into future years, public repo". Launch at $0 cost first (unsigned builds).

## STATUS — LIFESTUDIO v0.1.0 LAUNCHED; CLOUD-VM GUI QA IN PROGRESS (2027-01-02, ~18:12 UTC)

### Cloud-VM GUI QA — in progress on free GitHub Actions hosted runners
- Two genuine cloud VMs driven by a temporary control server (workflow on temporary branch
  `cloud-vm-qa2`, commit `4e34bc2`, never merged to `main`; run
  [53321918479](https://github.com/univrzz4789-stack/lifestudio/actions/runs/53321918479):
  Windows job `165132422714` runner `GitHub Actions 1000000039` — Windows Server 2025
  Datacenter, build 26100; macOS job `165132422422` runner `GitHub Actions 1000000040` —
  macOS 15.8.3 build 24H241; display 1024×768; WebView2 158 preinstalled). This is a cloud
  VM run, **not physical hardware**. Sessions expire ~21:35 UTC; local resume notes at
  `/tmp/opencode/cloudvm/RESUME.md` (not committed).
- **Windows (new VM, MSI install so far):** Edge downloaded the NSIS exe and MSI in the VM
  with SmartScreen download warnings captured; hashes match the release (exe
  `bd1093…0122b`, msi `e291d2…8eb2`). MSI installed (per-machine, HKLM), app `0.1.0`; first
  launch showed the activation gate; empty submit no-op; invalid key rejected; real
  test-purchase key activated and sample planner seeded. Settings → License showed Licensed
  with masked key; **Check now** succeeded ("License checked. Everything is in order.");
  **Check for updates** with the live feed reported "You're on the latest version." A custom
  photo backdrop was selected through the native Open dialog and applied. Cloud VM had
  Windows Do Not Disturb ON by default (turned off, recorded as VM default); **Send test**
  then showed a visible Windows toast. One-time/one-day reminders created, "upcoming alerts
  scheduled" count updated (1 → 60 after enabling an every-day reminder); minimized window
  delivered a scheduled toast; closing the window hid it to the tray (process alive, no
  window) while a scheduled toast still fired; tray overflow menu shows **Open LifeStudio** /
  **Quit**; left-click on the tray icon reopened the window; a second launch kept a single
  process (focus behavior to re-verify). Tray **Quit**, NSIS install/uninstall, backup
  round-trip, offline checks, deactivate/locked-reminder, Gumroad link, uninstall/reinstall
  persistence were **not yet run** when this note was saved.
- **macOS (new VM):** Safari downloaded the DMG inside the VM (quarantine xattr present);
  installed to /Applications; version `0.1.0`, bundle `com.lifestudio.app`, universal
  `x86_64 arm64`. Gatekeeper block/first-launch bypass was captured on the earlier cloud-VM
  run (see below). Real test key activated and sample planner seeded; window resized to
  minimum `980×660` (default window is clipped by the VM's 1024×768 display). Notification
  permission was Off initially in System Settings → Notifications, then enabled (the VM's
  `NotificationCenter` LaunchAgent was disabled and had to be bootstrapped too); **Send
  test** showed the in-app "Test sent…" line and macOS `usernoted` logs show the
  notification was delivered (`shouldDeliver: true`, `.alert .lockScreen
  .notificationCenter`, records 4 and 5), but no on-screen banner could be captured in
  screenshots on the VM. Tray/close-to-tray, second-instance, offline, deactivate/
  reactivate, Gumroad link, backup round-trip and uninstall/reinstall persistence were
  **not yet run** on this VM when this note was saved.
- Earlier cloud-VM run 53281055377 (same free-runner route, expired 15:10 UTC) already
  verified on macOS: Safari DMG download + quarantine (`080f…952d`), Gatekeeper first-launch
  flow, version/icon/bundle/min macOS 11/universal checks, invalid key
  (`FAKE-KEY-TEST-0000`) rejection, real-key activation, Settings Check now + Check for
  updates, native backup save (JSON verified without license key), valid import + malformed
  JSON error, custom backdrop, `980×660` resize, OS notification permission Off→enabled,
  Send test delivered (usernoted logs), scheduled reminder fired; and on Windows: Edge
  SmartScreen download warnings, MSI install, app version, activation gate, invalid key
  rejection, real-key activation and sample seed. Both VMs then expired before remaining
  checks.
- Still pending after QA: finalize checklist sections A–F with truthful Pass/Not-run notes,
  delete temporary `cloud-vm-qa*` / `cloud-vm-info-*` branches and workflow, ask owner about
  Gumroad Support inbox (fallback vs dedicated alias). Tag `v0.1.0`, release `v0.1.0`,
  `update-feed` branch and `main` code remain untouched.

### Zero-cost follow-up checks (2027-01-02, latest work)
- **Missing-Gumroad-variables guard exercised at runtime.** Temporary public throwaway repo
  `univrzz4789-stack/lifestudio-guard-path-test` (no Actions Variables) was pushed with
  `main` + tag `v0.1.0` at `c62ae57`. Tagged run `53243684211`: `Version` passed; Desktop
  (macos) and Desktop (windows) both failed at `Check release configuration` with the
  `License gate off` annotation / `Set VITE_GUMROAD_PRODUCT_ID or ...` error after
  `npm ci` + `npm run lint`; build/stage/checksum/smoke/upload skipped; `Draft release` and
  `Publish update feed` skipped; 0 releases, 0 artifacts. Temp repo deleted (verify 404).
  Local log `/tmp/opencode/guard-path-test.log`. Real repo/tag/Actions Variables untouched.
- **Gumroad Support setting check (API-limited).** `GET /v2/user` and product GET expose
  no `support_email`/support-contact field; product has `custom_receipt: null` and empty
  `custom_fields`; account login email present (value not recorded in public repo). Per
  Gumroad Help article 352, receipt replies route to Settings → Support → Email and fall
  back to account login email when blank. Dashboard field can't be read via API; owner still
  to confirm fallback inbox or set dedicated alias. Listing/guide wording stays generic
  ("reply to your Gumroad receipt email"), no dedicated inbox/SLA; `START_HERE.md`/PDF
  unchanged.
- **Tester packet:** `docs/TESTER_PACKET.md` — exact release URLs + SHA-256s, environment/
  evidence fields, SmartScreen/Gatekeeper steps, real test-key acquisition/privacy (creator
  test purchase or 100%-off fallback; never owner's card), Windows/macOS run sheet, cloud
  VM rules (record actual environment), optional live-license script.
- **Real-key Playwright script:** `scripts/verify-live-license.mjs` reads
  `LIFESTUDIO_LICENSE_KEY` env (never hardcoded/logged), runs configured web frontend with
  simulated Tauri flag against live Gumroad: invalid key, activation, increment flags/uses
  count, settings, planner-edit persistence, 13-day grace, 15-day lockout, online recovery,
  two-tap deactivation keeping planner data, optional refunded key. Results 2027-01-02:
  - Dry run without key on configured build: live invalid-key preflight PASS, live-key
    portion SKIP exit 0 (`/tmp/opencode/live-license-dryrun.log`).
  - Local mock-endpoint harness ALL PASS (`/tmp/opencode/live-license-mocktest3.log`) —
    not a live-key result.
  - **Real Gumroad test-purchase key live run: ALL PASS**
    (`/tmp/opencode/live-license-real.log`): activation succeeded; rechecks used
    `increment_uses_count=false` and did not change `uses`; planner edit persisted without
    key in planner data; 13-day offline grace active; 15-day offline lockout; online
    recovery unlocked without incrementing uses; two-tap deactivation cleared activation
    and preserved planner data. Key passed only via env, masked output, never written to
    repo; optional refunded-key check skipped (no refunded test key). This is the live
    frontend flow with simulated Tauri, not the packaged Windows/macOS GUI.
- Docs updated: `docs/DESKTOP_RELEASE_CHECKLIST.md` (zero-cost checks, guard checkbox,
  support record, tester packet, live-key run), `docs/GUMROAD_LISTING.md` (support/license
  help refs, live-key result, tester pending wording), `docs/TESTER_PACKET.md`, `README.md`,
  `NOTES.md`, this file.
- Still pending: real Windows/macOS GUI/runtime gates (physical hardware or genuine cloud
  VM, actual environment recorded): SmartScreen/Gatekeeper, clean-PC WebView2 bootstrap,
  notification permission/toasts, tray/close-to-tray/Quit, native save dialog, packaged CSP,
  packaged-app real-key activation/offline-grace/deactivation GUI, update-feed
  click-through; no Windows/macOS tester or cloud VM used yet. Owner to decide
  Gumroad support inbox (fallback vs dedicated alias). Android/iOS packaging + native
  reminders, phone↔laptop sync, external calendar sync, and dynamic year rollover remain
  deferred. GitHub Actions Node 20 notices remain non-blocking.

### LifeStudio v0.1.0 release + Gumroad publication (2027-01-02)
- Rebrand commit `c62ae57c1345d93307df1060f309a2e11f7e18b0` pushed to `main`; tag `v0.1.0`
  recreated at that commit and pushed. Local QA after rebrand: `phase1.mjs` 161/161 ALL
  PASS, `calendar-sync.mjs`, `pages-align.mjs`, `desktop-audit.mjs`, `pwa.mjs` 12/12 ALL
  PASS; `npm run lint`, `npm run build`, and `cargo check` clean (outputs under
  `/tmp/opencode/qa/*-lifestudio.txt`).
- Tagged CI run
  [53169335954](https://github.com/univrzz4789-stack/lifestudio/actions/runs/53169335954)
  completed **success** on attempt 2. Attempt 1: Desktop windows success; Desktop macos
  cancelled before any step (GitHub-hosted macOS runner allocation). `rerun-failed-jobs`
  (attempt 2) passed macOS and Draft release.
  - Desktop (windows): NSIS setup 4,997,668 bytes + MSI 6,369,280 bytes; installer smoke
    test PASS; artifact `desktop-windows` 11,029,370 bytes.
  - Desktop (macos): universal DMG 9,558,683 bytes; DMG smoke test PASS (bundle id,
    version 0.1.0, min macOS 11.0, icon, arm64 + x86_64, single-instance); artifact
    `desktop-macos` 9,511,004 bytes.
  - Both build jobs passed `Check release configuration` with Gumroad repo Variables
    configured (no `License gate off` warning) and logged the default update-feed URL, so
    the released installers are gated builds. Non-blocking Tauri warning: bundle id
    `com.lifestudio.app` ends with `.app`; kept stable as the agreed identifier.
  - Draft release `507161413` created with three installers, combined `SHA256SUMS.txt`,
    and `latest.json`; all assets downloaded and checksum-verified:
    - exe `bd1093815d4874c6afbe2951a1c8419c036b8a07915a6fe3874186c9d1d0122b`
    - msi `e291d27c3547170319323ecad30f50755027959d8113158ff347c39c1c3d8eb2`
    - dmg `080f06c7f06e1f14f6f8cf7be026b7a60f76eab5591edf9ae4d82304a185952d`
    - combined SHA256SUMS.txt `b2903bf0286eadde5006221bae72dd216c4b084699c21b5f21bf2971a01e807e`
    - latest.json `b71c40311a3e737ebac886a6802eb935511913d10af7d198d564b6ce9138ba40`
  - Draft release published 2027-01-02T02:43:59Z:
    https://github.com/univrzz4789-stack/lifestudio/releases/tag/v0.1.0. The
    release-published run
    [53237512807](https://github.com/univrzz4789-stack/lifestudio/actions/runs/53237512807)
    succeeded: tag matched package version, `latest.json` pushed to the orphan
    `update-feed` branch, and the raw feed at
    `https://raw.githubusercontent.com/univrzz4789-stack/lifestudio/update-feed/latest.json`
    matches the release `latest.json`; public release asset URLs were re-downloaded and
    hashes match.
- Screenshots: all 10 pages recaptured at 1440×950 dark clear glass, 2027-01-01, into
  `/root/screenshots/lifestudio-1440x950/` (zipped as
  `/root/screenshots/lifestudio-screenshots.zip`, 14,464,624 bytes); page dims verified
  (Settings scrolls, other desktop pages fit).
- Start Here guide: `docs/START_HERE.md` finalized (draft note removed, version 0.1.0,
  Gumroad link added); 4-page PDF `docs/LifeStudio-Start-Here.pdf` generated (541,580
  bytes, SHA-256 `d5bc1e6274081a5db595a9dade34d263737ce8ecd42f1afc3ab0fce44980c3ae`).
- Gumroad product `o5ODooMqubZOQuKcTHTiZA==` (builtbyjo_ account):
  - Cover art + 10 screenshots imported from a temporary `product-media` branch raw URLs
    (branch deleted afterwards): 11 covers in order (cover art first), main cover
    `6abcc97f4344fe70308786ceb3baa9d2`; square 1000×1000 thumbnail attached.
  - Files uploaded via presigned multipart flow (`/v2/files/presign` → local PUT →
    `/v2/files/complete`) using a temporary `gumroad-upload-tmp` branch (deleted after
    uploads; canonical URLs saved in `/root/release-artifacts-life/gumroad-files.json`):
    `LifeStudio-0.1.0-windows-x64-setup.exe`, `LifeStudio-0.1.0-windows-x64.msi`,
    `LifeStudio-0.1.0-macos-universal.dmg`, `LifeStudio-Start-Here.pdf`, `SHA256SUMS.txt`.
    All 5 attached in one `PUT /v2/products/:id` (`files`); each was re-downloaded from its
    Gumroad signed URL and matched byte-for-byte by SHA-256.
  - Product published via `PUT /v2/products/:id/enable` (no warning); verified
    `published: true`, `price: 2900`, permalink `lifestudio`, 5 files, 11 covers, square
    thumbnail, `custom_summary`, tags, `taxonomy_id: 85`, and `licenseKey` preserved in the
    **Start here** rich-content page. Public page
    https://builtbyjo.gumroad.com/l/lifestudio returns HTTP 200 (title LifeStudio, `$29`).
    An invalid-key probe against `/v2/licenses/verify` returned Gumroad 404 "That license
    does not exist for the provided product."
- Docs updated: `docs/START_HERE.md` + `docs/LifeStudio-Start-Here.pdf`,
  `docs/DESKTOP_RELEASE_CHECKLIST.md` (CI/Gumroad/publication results + sign-off),
  `docs/GUMROAD_LISTING.md` (live state + checklist), `README.md`, `NOTES.md`, this file.
- Still blocked / unverified: real Windows/macOS GUI and runtime gates
  (SmartScreen/Gatekeeper, clean-PC WebView2 bootstrapper, notification permission/toasts,
  tray/close-to-tray/Quit, native save dialog, packaged CSP, real Gumroad purchase-key
  activation/offline grace/deactivation, update-feed click-through); no Windows/macOS
  tester or cloud VM has been used yet. Android/iOS packaging + native reminders,
  phone↔laptop sync, external calendar sync, and dynamic year rollover remain deferred.
  Follow-ups completed in the zero-cost section above: missing-Gumroad-variables failure
  path verified in temporary repo run 53243684211; Gumroad Help article 352 confirms
  receipt replies route to the Support email setting or account login email fallback (API
  exposes no `support_email`, so owner to confirm fallback inbox/dedicated alias); support
  wording remains generic ("reply to your Gumroad receipt email"; no dedicated inbox/SLA
  claimed). GitHub Actions Node 20 deprecation notices remain non-blocking.

## Previous status — LifeStudio rebrand complete locally (2027-01-01)

### LifeStudio rebrand (2027-01-01)
- Renamed the product from 2027 Planner to **LifeStudio** everywhere: app brand/logo
  (`src/assets/life-studio-mark.png` from the supplied `LifeStudio_Logo.zip`), document title,
  license gate/settings/about copy, reminders copy, backup filename
  (`lifestudio-backup-YYYY-MM-DD.json`), storage keys (`lifestudio-v1`,
  `lifestudio-license-v1`), notification tags (`lifestudio-reminder-*`), service worker
  cache (`lifestudio-v5`, plus cleanup of old `planner-2027-*` caches).
- Config/identity: npm package `lifestudio`, Tauri productName/window title `LifeStudio`,
  bundle id `com.lifestudio.app`, Cargo package `lifestudio` / lib `lifestudio_lib`, tray id
  `lifestudio-tray`, release assets `LifeStudio-<version>-windows-x64-setup.exe`,
  `LifeStudio-<version>-windows-x64.msi`, `LifeStudio-<version>-macos-universal.dmg`.
- Icons regenerated from the supplied logo: `public/` favicon.svg/ico/32, apple-touch,
  icon-192/512, maskable-512; `src-tauri/icons` desktop `.icns`/`.ico`/Windows tiles and
  Android/iOS icon sets via `npx tauri icon`.
- Docs/config updated to LifeStudio: `README.md`, `NOTES.md`, `docs/START_HERE.md`,
  `docs/GUMROAD_LISTING.md`, `docs/DESKTOP_RELEASE_CHECKLIST.md`, `docs/update-feed.example.json`,
  `.env.example`, `index.html`, `public/manifest.webmanifest`, `public/sw.js`,
  `vite.config.ts`, `.github/workflows/release.yml`, `scripts/make-update-feed.mjs`,
  `scripts/ci-smoke-macos.sh`, `scripts/ci-smoke-windows.ps1`.
- Seed-data year `2027` and the design language name "The Quiet Ledger" intentionally kept.
- QA scripts updated for the new brand/keys: `phase1.mjs` (161/161 ALL PASS),
  `calendar-sync.mjs` (ALL PASS), `pages-align.mjs` (ALL PASS), `desktop-audit.mjs`
  (ALL PASS), `pwa.mjs` (12/12 ALL PASS after refreshing stale manifest/theme/default-page
  expectations). `npm run lint`, `npm run build`, and `cargo check` clean; `Cargo.lock` now
  resolves `lifestudio` 0.1.0.
- GitHub: deleted old-brand draft release `506649513` and tag `v0.1.0`; renamed public repo
  to https://github.com/univrzz4789-stack/lifestudio (old URLs redirect); updated local
  remote; updated repo Actions Variables to LifeStudio Gumroad values
  (`VITE_GUMROAD_PRODUCT_ID=o5ODooMqubZOQuKcTHTiZA==`,
  `VITE_GUMROAD_PRODUCT_PERMALINK=lifestudio`,
  `VITE_GUMROAD_PRODUCT_URL=https://builtbyjo.gumroad.com/l/lifestudio`).
- Gumroad draft product (builtbyjo_ account) rebranded via API: ID
  `o5ODooMqubZOQuKcTHTiZA==`, name `LifeStudio`, permalink `lifestudio`, URL
  https://builtbyjo.gumroad.com/l/lifestudio, $29, unpublished, category
  `self-improvement/productivity`, description/summary/tags updated, rich-content page
  `Start here` updated and `licenseKey` block preserved; still no files/covers/thumbnail.
- Pending after this snapshot (all completed 2027-01-02 — see latest status above):
  commit/push rebrand, re-tag `v0.1.0` and wait for tagged CI, verify new draft release
  assets/hashes, capture LifeStudio screenshots, generate Start Here PDF, attach
  files/cover/thumbnail to Gumroad, publish product and release.


### Completed this session
- Rust compile: `cargo check` and `cargo build` (dev) both pass on Linux with WebKitGTK 2.52.6
  and Rust 1.101.0. Build took ~9 min (check) + ~22 min (build) cold.
- Test build regenerated into `/tmp/opencode/test-dist` with
  `VITE_GUMROAD_PRODUCT_ID=testprod`, `VITE_GUMROAD_PRODUCT_URL=https://gumroad.com/l/testprod`,
  `VITE_UPDATE_FEED_URL=https://updates.example.test/latest.json`.
- Playwright QA extended in `/tmp/opencode/qa/phase1.mjs`:
  - Existing license / gate / visuals checks still pass.
  - New section 5 — web reminders (fake clock at 2026-12-30 21:58:30 UTC, paused + `runFor`) with mocked Notification: Up next card (off state, link to settings), capability + read-only permission copy, seed Sleep reminder, enable permission request + next alert, Send test, add reminder validation (empty title, custom leads 0/721, custom lead add/remove, preset lead), save + persistence, in-tab scheduled firing ("Sleep" at 10 PM and "Stretch" with custom message), edit cancel/save keeping id, double-confirm delete, chosen days (empty rejected, Sat/Sun + 1hr/45m/30m leads), monthly (day 0/32 rejected, 31st, next tomorrow), one-time (past rejected, future accepted), Up next top 3 alerts, reload persistence, v3 → v4 migration to empty reminders (no Up next).
  - New section 6 — permission denied: reminder saved off, blocked copy/notice, toggle stays off, Send test error, no notification fired, permission requested once.
  - New section 7 — desktop simulation (Windows UA + mocked Tauri invoke/events, Notification granted): launch syncs empty queue, enabling pushes concrete alerts (id/title/body/alertAt/reminderId), native count shown, Send test fires, scheduler rejection shows error box, resync clears it, disabling pushes empty queue.
  - New section 8 — Android Chrome fallback (mobile UA + Notification constructor throwing "Illegal constructor" + mocked service worker registration): Send test and in-tab alert go through `ServiceWorkerRegistration.showNotification()`, no error shown, toggle enables reminder.
  - Final run: **161 ok, ALL PASS**, no unexpected console/page errors. Output: `/tmp/opencode/qa/phase1-out-today.txt`.
- Android Chrome bug fixed (found from phone screenshot on `localhost:4173`): `src/lib/notifications.ts` now routes web notifications through `showWebNotification`: tries `new Notification(...)` first (desktop browsers + test mocks), and when that throws (Chrome Android) falls back to the registered service worker's `showNotification()`, waiting briefly for `serviceWorker.ready` if the registration is not active yet. `public/sw.js` adds a `notificationclick` handler (focus or reopen app) and bumps cache VERSION to `v4` (QA check updated).
- `npm run lint` clean, `npm run build` clean.
- Docs updated: `NOTES.md` (new "Reminders (local notifications)" section; Rust build note), `README.md` (Today/Settings bullets, new "Reminders" section, notification plugin, project map).
- Reminders work committed (types, lib, components, styles, Rust scheduler, Cargo.lock, docs) as `fcddb9c`; Android Chrome SW fallback + sw v4 committed immediately after.

### Life Dashboard bento redesign (this session, after reminders commits)
- Replaced the long scrolling dashboard with a compact bento grid derived only from real
  planner data, matching the Quiet Ledger monochrome glass style. Layout: row 1 vision
  (span 2) + year-in-numbers (span 2, 8 tiles); row 2 tasks / habits / life balance (span 2);
  row 3 goals / trackers / all habits (span 2).
- `src/lib/dashboard.ts`: added `weekTaskSummary`, `habitWeekRows`, `habitWeekSummary`,
  `yearSummary` helpers and types alongside the existing pillar/heatmap/tracker selectors.
- `src/pages/LifeDashboardPage.tsx`: rewritten as bento cards (Vision + `ScoreGauge`,
  year-in-numbers, tasks week strip, habits week sparkline, balance heatmap + quarterly
  wheel, cadence-grouped all-habits dots, goals, trackers with day labels). Preserved
  existing aria/data hooks and empty states/CTAs (`.dash-gauge`, `.dash-tagline`,
  `.dash-hero-sub`, `.dash-delta`, `.dash-hero-actions`, `.heatmap-grid`, `.dash-goal`,
  `.page-title` = "Life Dashboard").
- Compact dashboard page header (`page-head-dashboard`) with date kicker + title inline;
  sub hidden ≤1180px, stacked title ≤920px. Responsive bento: 4-col desktop → 2-col ≤1180px
  → 1-col ≤720px; ≤520px 2×4 number tiles and stacked Vision score. A short-desktop
  (`max-height: 840px`) query keeps the whole grid on one screen at 1366×768 (scrollH 768).
- Verified at 1440×950 (fits, scrollH 950), 1366×768 (fits, scrollH 768), 1024×900,
  768×1024, 390×844; dark/light, clear/frosted, blank and goals-only states. No horizontal
  overflow. `npm run lint`, `npm run build` clean; phase1 QA re-run ALL PASS (161 checks).

### Layout polish — compact sidebar, centered shell, unified spacing
- Sidebar card reduced to 244px wide (from 272px) with tighter inner padding, 34px brand mark,
  40px nav rows, 38px preference rows and a 34px avatar.
- App shell centered with max-width 1440px, 16px outer gutter and 16px sidebar/main gap;
  main content fills the shell symmetrically (aligned to sidebar top) and centers on wide screens.
- Unified spacing scale: `--space: 16px` for section/grid gaps and `--pad: 20px` for all card
  padding (bento cards, stat cells, goal/tracker rows, hero card, up-next card); all page grids
  use 16px gaps and the header/content gap is 16px everywhere.
- Kept the latest bento Life Dashboard design; still one screen at 1440×950 and 1366×768.
  Re-ran lint, build and phase1 QA (ALL PASS).

### Alignment pass — equal gutters and flush bento bottom
- App shell uses a 24px outer gutter / sidebar gap (16px on short screens) and stretches its
  main column, so the gutter above, below, left and right of the whole UI is equal (24px at
  1440×950, 16px at 1366×768) and the floating sidebar card lines up with the bento grid:
  grid left/right/top sit flush with the sidebar island, grid bottom sits flush with the
  sidebar bottom.
- Bento grid now uses `grid-template-rows: auto minmax(0, 9fr) minmax(0, 10fr)` inside a
  flex column (`page-enter` → `dash-board` → `bento-grid` flex:1) so row 2 and row 3 share the
  remaining height, keeping every card the same row height and filling the shell.
- Short-desktop media query widened to `min-width: 1181px and max-height: 900px` (was 840px)
  with its own 16px shell gutter so 1536×864, 1440×900 and 1366×768 all fit one screen;
  tablet (≤1180px) resets `grid-template-rows` and stops stretching (`flex: 0 0 auto`).
- Verified: 1440×950 (scrollH 950, grid bottom 926 = sidebar bottom), 1366×768 (scrollH 768),
  1536×864, 1440×900, 1920×1080 (shell centered, x 240..1680), 1024×900, 768×1024, 390×844
  (no horizontal overflow); all 9 pages re-shot at 1440×950.

### Remaining pages alignment — full main column, Reflect 3-col, Insights split
- `.main-inner` is now `width: 100%` so every page fills the main column instead of
  shrink-wrapping and centering at its intrinsic width. All 9 pages share the sidebar/shell
  gutters (24px normal, 16px on short screens), flush top, and equal right edge:
  1440×950 x=292..1416 y=24; 1366×768 x=276..1350 y=16; 1536×864/1440×900 x=324..1472 /
  276..1424 at y=16; 1920×1080 centered x=532..1656 (shell max-width 1440).
- Reflect: moved Past entries into `.reflect-grid` as a third card; desktop ≥1181px uses
  three columns (1.06fr / 1fr / 0.88fr) with entry rows stacked date-over-copy, ≤1180px keeps
  two columns with Past entries spanning full width, and ≤720px stacks. Content height drops
  to 520 (1440×950) / 494 (1366×768), fitting one screen.
- Insights: wrapped the 7-day chart and Goal momentum cards in `.insights-split`
  (`minmax(0,1.55fr) minmax(0,1fr)`, stacks ≤1080px); content height 552 / 528, fitting one
  screen.
- Short-desktop compaction (`min-width:1181px and max-height:900px`) now also tightens
  non-dashboard page headers (title 46px, smaller kicker/sub), `--pad: 16px` / `--space: 12px`,
  sheet padding, writing gaps, journal/textarea min-heights, week-day height, and habit rows.
  Today/Plan/Goals/Habits/Trackers/Reflect/Insights fit one screen at 1440×950 (636/459/666/
  602/683/520/552 content px) and 1366×768 (scrollH 768). Added a `max-height:760px` tier
  (tighter bento card padding/gap, 42px page titles, 14px/10px tokens) so 1280×720 also fits
  every page including Dashboard (scrollH 720). Settings still scrolls (1824 / 1701 / 1673).
- Hover-lift fix: removed `translateY` from `.card:hover` / `.bento-card:hover` (shadow and
  edge still lift). Moving the hovered box up 3px could pull its bottom edge out from under
  the pointer, causing a hover flicker loop when the cursor sat in that strip; this surfaced
  in phase1 after the alignment shifted Settings card positions (Playwright "element is not
  stable"). Buttons keep their own hover translate.
- Verified with `npm run lint` / `npm run build` clean and new `/tmp/opencode/qa/pages-align.mjs`
  across 9 viewports × 9 pages (1440×950, 1366×768, 1536×864, 1440×900, 1920×1080, 1280×720,
  1024×900, 768×1024, 390×844): equal gutters, flush edges, no horizontal overflow, no card
  overflow, non-Settings pages fit desktop viewport heights. Light + clear glass re-shot for
  Reflect/Insights/Today/Settings (no overflow). Phase1 QA re-run **ALL PASS (161)**.

### Large sample dataset + large-data layout hardening (this session)
- Rewrote `src/lib/seed.ts` into a large deterministic dataset (PRNG seed `20270101`,
  dates relative to today): 365 days of history + 21 future days, 16 habits (daily and
  selected-day cadences, 2,160 check-ins), 9 trackers, 15 goals (13 active / 2 complete),
  2,121 tasks (1,555 done), 312 journal entries, ~290 reflections, 7 tasks today, and the
  seeded disabled Sleep reminder. IDs are readable (`sample-task-N`, `sample-habit-N`, …).
  Stored planner JSON is ~610 KB; `restoreSample()` reloads it.
- Desktop large-data layout:
  - `.main-column:not(.main-column-settings)` is viewport-height flex; `.page-enter > .stack`
    fills it. Today/Plan split panes scroll task and habit lists inside; Goals and Trackers
    list panels scroll; Habits sheet body scrolls the 16-row grid; Reflect Past entries
    (312 rows) scrolls inside its card; Insights Goal momentum scrolls inside its card.
  - Added thin scrollbars, focusable scroll regions with aria labels, and list-meta/count
    hints ("15 goals · Scroll the list to browse", "312 entries · scroll the list to browse",
    "All 15 goals · scroll the list to browse", 16 habits hint). Trackers list meta sits
    under the page head; Goals/Trackers list meta are inside `.ledger-stack`.
  - Dashboard: bento now fits again by capping habits to 4 per cadence group (sorted by
    streak then logged count) with "+N more in Habits", goals preview to 3 ("+12 more in
    Goals"), and trackers preview to 3 with "+6 more" moved into the kicker. Added
    `main-column-${page}` class in `App.tsx`.
  - Reflect Past entries also scrolls at ≤1180px (max-height 520px; 420px ≤720px), so
    tablets/phones stay compact; mobile/tablet page flow otherwise stays natural.
- Settings wording updated from "Restore sample week" to "Restore sample data" (button,
  notice, hint) and README/NOTES updated; QA `functional.mjs` label updated too.
- QA: fixed fake-clock setup race in `/tmp/opencode/qa/phase1.mjs` (install 5s before
  `FIXED_NOW`, then `pauseAt(FIXED_NOW)`); `pages-align.mjs` passes 9 viewports × 9 pages
  with the new seed (settings scrolls, all other desktop pages fit exact viewport and stay
  aligned to the shell); phase1 QA **ALL PASS (161)** after rebuilding
  `/tmp/opencode/test-dist` with test Gumroad/update-feed env vars.
- Screenshots re-shot at 1366×768 and 1440×950 into /root/screenshots (plus zip).

### Trackers bento grid (this session)
- Rewrote `src/pages/TrackersPage.tsx` from stacked ledger rows into a bento tile grid.
  Desktop 4 columns: when ≥5 trackers the first is a 2×2 spotlight tile (kicker, serif
  name, large stepper, progress, taller 7-day bars with target line, insight + today %);
  the rest are compact tiles with name + delete, stacked stepper value ("5 of 8 glasses"),
  progress, 7-day bars/day letters. ≤4 trackers use `.is-sparse` fixed-ish rows; tablet
  2 columns, phone 1 column with 34–38px stepper buttons. Meta line now shows tracker count
  and "X of N on target today". Grid scrolls inside the frame if more trackers are added
  (9 seed trackers fill 3 rows exactly and fit 1366×768 / 1280×720 / 1440×950).
- Replaced `.tracker-row`/`.tracker-main`/`.tracker-week` CSS with `.tracker-bento`/
  `.tracker-tile` styles (hit/today/empty bar states, target line, featured/compact tiers,
  short-height compaction) and kept `.stepper` classes/aria labels.
- Verified stepper/progress/summary updates, add/delete, sparse layout (3 trackers), empty
  state, no console errors; `pages-align.mjs` ALL PASS (9 viewports × 9 pages);
  `phase1.mjs` ALL PASS (161); lint/build clean. Rebuilt test-dist and re-shot laptop
  screenshots.

### Reflect bento grid (this session)
- Rewrote the Reflect page into a mixed-size bento grid using `.reflect-grid` with 12
  columns × 4 `fr` rows on desktop (fits the flex frame; no page scroll at 1366×768, 1280×720,
  1440×950): Evening reflection 5×2, Journal 4×2, Past entries 3×4, Last 7 days rhythm 4×2,
  Reflection streak 2×2, Journal entries 3×1, Reflection days 3×1.
- Derived all new tile values from existing planner data (no schema changes): reflection
  streak current + best, journal entries total + count written this month, reflection days
  in the current year, last-7-days reflected/journaled dots, and a full aria-label summary
  for the rhythm figure. `Saved` status, labels, archives (`article.entry-row`), delete
  buttons, empty state, and "N total" text are preserved.
- Responsive: ≤1180px 6-col grid (reflection 4 + journal 2 / archive 3 + rhythm 3 / three
  stats), ≤720px 2-col grid (full-width reflection, journal, archive, rhythm; streak and
  journal count side by side; reflection days full width). Short-desktop 900px/760px tiers
  compact type, paddings, buttons, dots, and stats so all tiles fit 1366×768 and 1280×720.
- Replaced old `.reflect-grid` 3-column CSS with `.reflect-tile`, mixed-size tile areas,
  `.reflect-rhythm`, and stat tile styles; entries stack date over copy in the narrow
  archive column and scroll inside it at every breakpoint.
- Verified save reflection, add/delete journal (counts update, long unbroken text does not
  overflow), empty-state preservation, no console errors; `pages-align.mjs` ALL PASS;
  `phase1.mjs` 161/161 ALL PASS; lint/build clean; rebuilt test-dist and refreshed laptop
  screenshots/zip; docs updated.

### Calendar page synced with Plan (this session)
- Added `src/pages/CalendarPage.tsx` and wired the 10th sidebar section (`#/calendar`) into
  `App.tsx` (`PageId`, nav entry with `CalendarRange` icon, page meta, render switch).
- Calendar has no separate data source: it reads `usePlannerStore` `data.tasks` and
  `data.habits` and writes through `mutate`, using the same add/toggle/delete task and
  toggle habit semantics as Plan. Changes on either page appear on the other immediately
  (tasks, times, done state, deletions, habit logs; habit schedules follow `habit.days`).
- Month card: six-row Monday-first grid (always 42 cells so the frame stays steady), month
  title + month task/done count, Previous/Next month and Today controls, selected-day
  highlight, today badge, up to two task previews, `+N` overflow count, and logged/scheduled
  habit badge; each day is a button with `aria-pressed` and a full date + task/habit count
  label. Moving months keeps the selected day-of-month (clamped to the month length);
  clicking an adjacent-month day jumps to that month.
- Side column: selected-day task pane mirroring Plan (same labels `New task title`,
  `Optional start time`, `Add`, `Mark …`, `Delete …`, empty state) and habits pane
  (`Habits this day`, `Log it`/`Logged`, count meta), with internal list scrolling and the
  add form anchored at the bottom.
- CSS in `src/index.css`: month card + stacked side panes on desktop (flex ratios, internal
  scroll, desktop flex-frame rules under `.main-column-calendar`); ≤1180px stacks month
  above a two-column side area with capped list heights; ≤720px stacks side panes, swaps
  day task text for dot previews, and compacts cells; short-height tiers tighten cells,
  rows, buttons, and forms. Added a 921–1180px/short-height sidebar compaction tier so 10
  nav items fit at 950×700 and all listed tablet heights without sidebar scrolling.
- QA: `/tmp/opencode/qa/calendar-sync.mjs` covers default today/month/42 cells, add/complete
  task + log habit in Calendar reflected in Plan (time, done, logged), Plan adds reflected
  back in Calendar, Plan delete reflected in Calendar, month navigation, Today + Previous
  month, adjacent-month day jump, future-day add + localStorage persistence after reload,
  light theme, desktop exact fit (768/768, 1366/1366, sidebar 734/734, no card overflow),
  mobile 390px sync and no horizontal overflow, no console/page errors. `pages-align.mjs`
  now includes `calendar` (9 viewports × 10 pages, ALL PASS); `laptop-shots.mjs` now also
  captures Calendar and refreshed `/root/screenshots` + `planner-laptop-screenshots.zip`
  (20 PNGs). `npm run lint`, `npm run build` clean; test-dist rebuilt with the three
  `VITE_*` env vars; `phase1.mjs` 161 ok, ALL PASS. Docs (`README.md`, `NOTES.md`, this
  file) updated.
- Note: the dark band seen below 844px in the 390×844 full-page QA screenshot is a capture
  artifact, not an app issue: the scene (`body::before/::after`) is `position: fixed` and
  sized to the viewport, so Playwright's full-page capture beyond the first viewport shows
  the body background (`#090a0c`); in a real browser the fixed scene stays behind content
  while scrolling. Normal viewport screenshots do not show it.

### Focus mode removed (this session)
- Removed the Focus mode preference row from the sidebar and the Appearance card in
  Settings, the `data-focus` shell attribute and sidebar dimming CSS, the `focusMode`
  field from `PlannerSettings`, seed/blank data, and backup shape validation, plus README /
  NOTES mentions. `store.ts` now normalizes settings on hydrate/import to strip legacy
  flags from older saves/backups.

### Desktop release prep — step 1 local audit (this session)
- Desktop-first priority agreed: freeze features and ship desktop v0.1.0 before mobile.
- Audited all 10 pages at Tauri window sizes `1320×880` (default), `980×660` (minimum),
  `1366×768`, and `1440×900`: non-Settings pages fit exactly at ≥1181px width; at the
  980×660 minimum the app uses the compact stacked layout with natural vertical scroll,
  no horizontal overflow, no clipped controls, cards contained. Fixed a 1px sidebar
  overflow at 980×660 (`padding-bottom: 5px` in the 921–1180px/short-height tier), now
  sidebar 610/610.
- Verified offline/PWA behavior on the production build: `planner-2027-v4` cache active,
  28 entries, 18/18 built assets precached, offline reload + Calendar/Reflect navigation
  work, Fraunces/Manrope load locally, no external requests on launch, no console errors.
  Mocked `__TAURI_INTERNALS__` environment registers zero service workers. `cargo check`
  and `cargo build` in `src-tauri` pass; `tauri info` confirms WebKitGTK 4.1, Tauri
  2.13.1, CSP/frontendDist/devUrl config.
- Added `docs/DESKTOP_RELEASE_CHECKLIST.md` with the local automated results and the
  blocking real Windows/macOS manual gates (install/uninstall, offline/CSP, real Gumroad
  license activation/grace/deactivate, real update feed, native save dialog, reminder
  permission/tray/close-to-tray/quit, artifact/feed verification), plus the release
  candidate identity table. Added draft `docs/START_HERE.md` covering install (SmartScreen
  / Gatekeeper), license, tour, backup, desktop reminders/tray, updates, privacy,
  uninstall, and troubleshooting. README/NOTES updated with pointers.
- Still blocked externally for step 1 completion: Windows/macOS test machines for the
  manual gates, real Gumroad product ID/permalink/URL + purchase key, GitHub remote and
  update-feed URL.

### Reminders implementation (already in place)
- `src/types.ts` — `ReminderRepeat`, `Reminder`, `PlannerData.reminders`.
- `src/lib/reminders.ts` — scheduling core: repeats, month-end clamp, leads 60/30/10/0 + custom 1–720, normalize/validate/draftToReminder, upcomingAlerts, nextAlertForReminder, dueAlerts catch-up (30 min, latest per reminder), labels/summaries.
- `src/lib/notifications.ts` — capability ('desktop' | 'web' | 'unsupported'), read/request permission (explicit actions only), test toast, web toast, native queue (`NATIVE_QUEUE_DAYS = 60`), `syncNativeReminders` invoke('sync_reminders').
- `src/lib/reminderRuntime.ts` — `useReminderRuntime`: desktop queue push + `reminders://refresh`; web 10s tick with sleep/wake collapse (gap > 90s → latest only).
- `src/lib/seed.ts` — seeded "Sleep" 22:00 daily, leads [60,30,10,0], enabled false; blank empty.
- `src/store.ts` — persist v4, migrate/merge/replaceData normalize reminders.
- `src/lib/validate.ts` — backup guard accepts absent reminders; present must be well-formed.
- `src/components/ReminderEditor.tsx`, `RemindersCard.tsx`, `UpNextCard.tsx`; inserted in `SettingsPage.tsx` (before LicenseCard) and `TodayPage.tsx` (below hero, before split-grid).
- `src/App.tsx` — `useReminderRuntime(data.reminders)`; `src/components/ui.tsx` — Switch disabled prop; `src/index.css` — reminder/up-next styles.
- `src-tauri/Cargo.toml` — `tray-icon` feature + `tauri-plugin-notification = "2"`.
- `src-tauri/capabilities/default.json` — `notification:default`.
- `src-tauri/src/lib.rs` — notification plugin, desktop reminders configure/setup, macOS Reopen shows window.
- `src-tauri/src/reminders.rs` — `ReminderScheduler`, `sync_reminders`, 5s tick, catch-up 30 min, wake-gap 90s, tray Open/Quit + left-click, close-to-tray, refresh event ahead of 14d / throttle 6h.

### Desktop implementation without local hardware (2026-12-31 → 2027-01-01)
- User confirmed no laptop/PC access, but wants desktop first. Implemented the remaining
  desktop packaging/release work in code and added automated real-OS installer smoke tests
  on GitHub-hosted Windows/macOS runners.
- Native shell: added `tauri-plugin-single-instance` (desktop targets; registered first,
  second launch calls `reminders::show_main_window`); macOS `minimumSystemVersion: "11.0"`;
  Windows WebView2 `embedBootstrapper` + NSIS `installMode: "currentUser"`; reminder runtime
  pauses delivery and clears the native queue while the license gate locks the app
  (`useReminderRuntime(reminders, enabled)`).
- Release workflow `.github/workflows/release.yml` is now desktop-only for v0.1.0:
  Windows NSIS+MSI and macOS universal DMG builds, per-platform checksums, real-OS
  installer smoke tests (`scripts/ci-smoke-windows.ps1`, `scripts/ci-smoke-macos.sh`),
  draft GitHub release on tags with combined `SHA256SUMS.txt` + `latest.json`, and
  `update-feed` publication when the release is published (verifies tag matches
  `package.json`). Android job removed for now (mobile packaging deferred; scaffold/icons
  kept). Update feed URL auto-defaults to
  `https://raw.githubusercontent.com/<owner>/<repo>/update-feed/latest.json` when
  `VITE_UPDATE_FEED_URL` is unset. Tagged builds fail without Gumroad product ID/permalink;
  manual dispatches warn and build an ungated test artifact.
- Added `scripts/make-checksums.mjs`; `scripts/make-update-feed.mjs` now emits desktop
  downloads only; updated `docs/update-feed.example.json`.
- Docs: rewrote `docs/START_HERE.md` for desktop-only v0.1.0 (macOS 11+, WebView2/per-user
  install, single-instance, mobile deferred, Cmd+Q, local-storage wording); added
  `docs/GUMROAD_LISTING.md` ($29 lifetime listing copy, screenshot order, publishing
  checklist); updated `docs/DESKTOP_RELEASE_CHECKLIST.md`, `README.md`, `NOTES.md`.
- Verification (2027-01-01): `phase1.mjs` **161 ok, ALL PASS**; `pages-align.mjs` ALL
  PASS; `desktop-audit.mjs` ALL PASS; `calendar-sync.mjs` ALL PASS after re-pinning its
  QA clock to `2026-12-31` with Playwright so the December-2026 seed expectations stay
  deterministic; `npm run lint` + `npm run build` clean; `cargo check` clean; Tauri
  debug build succeeded with single-instance plugin (`--config` skipped the broken
  environment `beforeBuildCommand` spawn); packaged binary launched under Xvfb/WebKitGTK
  2.52.6 with embedded assets and rendered the Life Dashboard (`/tmp/opencode/tauri-wait.png`);
  second launch under a D-Bus session exited 0 while first stayed alive; workflow YAML
  parsed and script checks passed.
- Still unverified: physical Windows/macOS GUI checks (SmartScreen/Gatekeeper dialogs,
  WebView2 bootstrapper on a clean PC, notification permission/toasts, tray clicks,
  close-to-tray/Quit behavior, native save dialog cancel/save, real Gumroad activation,
  update feed click-through) because no local PC/Mac exists.

### GitHub push + first CI run (2027-01-01)
- Created public repo `univrzz4789-stack/planner-2027` and pushed `main`; rewrote all
  commit author/committer emails to the GitHub noreply identity before the first push.
- Manual `workflow_dispatch` run
  [53086963677](https://github.com/univrzz4789-stack/planner-2027/actions/runs/53086963677)
  at commit `0638212` completed **success** at 04:22 UTC:
  - **Desktop (windows)** success: built NSIS setup (4.7 MB) + MSI (6.0 MB), silently
    installed both under `C:\Users\runneradmin\AppData\Local\2027 Planner`, verified
    launch and single-instance handoff (version resource `0.1.0`), uninstalled both, and
    reported `Windows installer smoke test PASS`.
  - **Desktop (macos)** success: built universal DMG (7.9 MB), found `2027 Planner.app`,
    confirmed `Architectures: x86_64 arm64` plus bundle metadata, verified launch and
    single-instance handoff, and reported `macOS DMG smoke test PASS`.
  - Artifacts `desktop-windows` (exe, msi, `SHA256SUMS-windows.txt`) and
    `desktop-macos` (dmg, `SHA256SUMS-macos.txt`) uploaded; downloaded and checksum-verified
    locally.
  - Both jobs emitted the expected `License gate off` warning because Gumroad Actions
    Variables are not configured; these are **ungated test artifacts, not for
    distribution**. `Draft release` and `Publish update feed` skipped (not a tag/release).
  - Non-blocking CI notice: actions/checkout@v4, setup-node@v4, upload-artifact@v4
    targeted Node 20 and were forced onto Node 24; consider bumping action majors later.

### Blocked / pending verification
- Real Windows/macOS GUI runtime still unverified: needs a tester with real Windows and
  macOS machines against the draft-release artifacts (SmartScreen/Gatekeeper,
  notification permission/toasts, tray/close-to-tray/Quit, native save dialog, packaged
  CSP, real Gumroad activation, update feed).
- Pre-rebrand Gumroad values were missing during the old manual run; LifeStudio Gumroad
  draft values are now configured in repo Actions Variables, but the new tagged build,
  draft release, `update-feed` publication, and real-key activation remain unrun/unverified.
- Android/iOS packaging + native reminder scheduling intentionally deferred until after
  desktop launch (Tauri Android scaffold/icons kept; release keystore still needed later).
- Phone↔laptop sync, external calendar sync, dynamic year rollover, Start Here PDF, and
  more page redesigns remain deferred.
- Old tag `v0.1.0` was deleted with the old-brand release; the LifeStudio tag has not been re-created yet.

## Relevant files (changed this session)
- Reminders feature files listed above, plus `NOTES.md`, `README.md`, `SESSION_PROGRESS.md`, `src-tauri/Cargo.lock` (new, committed).
- `/tmp/opencode/qa/phase1.mjs` — extended QA (not in repo); `/tmp/opencode/qa/debug-reminders.mjs` — scratch debug (not needed).

## Next moves (in order)
1. Get a real Windows/macOS tester (physical hardware or a genuine cloud VM; record the
   actual environment) to complete the manual gates in `docs/TESTER_PACKET.md` /
   `docs/DESKTOP_RELEASE_CHECKLIST.md` against the released `v0.1.0` installers
   (https://github.com/univrzz4789-stack/lifestudio/releases/tag/v0.1.0) and a real
   Gumroad purchase key; record pass/fail in the sign-off section.
2. Packaged-app license gate: the owner's real test-purchase key passed the live frontend
   Playwright flow on 2027-01-02; reuse that key privately (never commit it) when the
   tester exercises activation/offline-grace/deactivation in the installed Windows/macOS
   apps.
3. Owner: check the Gumroad Settings → Support inbox directly (the API exposes no
   `support_email` field; Help article 352 says a blank field falls back to the account
   login email, which exists). Set a dedicated alias if preferred; the public wording
   stays the generic receipt-reply text and claims no dedicated inbox/SLA.
4. Fix any issues found and ship a patch release through the same tag → CI → draft
   release → publish → `update-feed` workflow.
5. After desktop launch stabilizes: mobile packaging/native reminders (Android release
   keystore required), dynamic year rollover, and any deferred sync work. Consider bumping
   deprecated Node-20 GitHub Action majors in `release.yml`.

## Environment notes
- Preview: `npm run preview -- --host 0.0.0.0 --port 4173 --bypass-lock` (start when running QA; stopped after the 2027-01-01 checks).
- Test build server: `./node_modules/.bin/vite preview --outDir /tmp/opencode/test-dist --port 5176 --host 127.0.0.1 --strictPort --bypass-lock` (start together with Preview for `phase1.mjs`; stopped after checks; `npx vite ...` is slow to start — invoke the local binary directly).
- Stale Vite preview lock files live in `node_modules/.vite/lock/*.json`; remove them and kill stale `vite preview` PIDs if Vite refuses with "Found another Vite preview process". `--bypass-lock` avoids the check.
- QA: `cd /tmp/opencode/qa && node phase1.mjs` (needs both preview servers; ~1–2 min). Screenshots in `/tmp/opencode/shots/` (new: `p1-reminders-web.png`, `p1-reminders-upnext.png`).
- Playwright clock note: use `page.clock.pauseAt(FIXED_NOW)` after `install` for frozen time; use `runFor(ms)` to fire all intermediate intervals (testing in-tab firing); `fastForward` jumps and fires at most once (triggers the wake-gap collapse path instead).
- Cargo: `export PATH="$HOME/.cargo/bin:$PATH"`; `cargo check` / `cargo build` in `src-tauri`.
