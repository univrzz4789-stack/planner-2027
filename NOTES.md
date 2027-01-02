# LifeStudio — build notes

Fresh start, built from scratch. No old LockInArc code, assets, branding, or credentials were
carried over.

## Brief

- Calm, local-first digital planner and tracker
- Floating glass layout adapted from the `glass-sidebar-studio-focus` reference: rounded
  sidebar island inset from the viewport edges, active pill in the sidebar, Clear glass
  toggle, abstract dusk backdrop
- Local-first data. No account, no server, and **no external calendar sync** (the built-in
  Calendar page is simply another view of the local Plan data)
- Installable web app

## Decisions

- React 19 + TypeScript + Vite, Zustand persistence under `lifestudio-v1`
- Hash routing (`#/dashboard` default, then `#/today` …) instead of a router dependency;
  keeps refresh/back/forward working
- Theme: monochrome, dark default with light option (graphite + chalk, then ink + paper)
- Typography: Fraunces Variable (`opsz.css`, optical sizing) for display figures and titles,
  Manrope Variable for UI, bundled locally. Note the registered family names include the
  `Variable` suffix; without it the app silently falls back to Georgia/system fonts
- Visual direction: "The Quiet Ledger", floating clear-glass edition — every card, pane,
  stat cell, ledger row, form footer, button, chip, and input is its own translucent glass
  surface (low-fill tint, specular rim/sheen, soft depth shadows, rounded corners, hover
  shadow lift without moving the box under the pointer). The sidebar floats as a sticky
  rounded island inset from the top, bottom, and left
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
  gradients and sanitizes saved/imported values; persist v3 migration and
  `replaceData` normalization fill defaults for older data. Grain is softened behind photos
- Life Dashboard is the first sidebar item and the default landing page (`#/dashboard`):
  a compact single-screen bento grid (three rows fit 1440×950 and 1366×768; collapses to two
  columns ≤1180px and one column ≤720px, with 2×4 number tiles and a stacked score row ≤520px),
  derived entirely from existing planner data in the pure `src/lib/dashboard.ts` selectors, so
  no schema or persistence change was needed. The 14-day window scores four pillars (tasks due
  in the window, scheduled routines since each one started, tracker entries that hit target,
  and current goal progress) and averages the non-empty ones into a life score. Cards: vision
  quote + 270° score gauge with prior-period delta (only when the earlier window has real
  records); "year in numbers" (8 stat tiles from the calendar year: tasks done, routine
  check-ins, targets hit, active days, goal average, journal entries, reflections, best
  streak); tasks week strip; habits week sparkline; life balance (16-week Monday-first
  consistency heatmap of everything logged — tasks, routines, trackers, journal, reflection —
  next to a quarterly balance wheel for Plans/Routines/Goals/Trackers); all habits grouped by
  real cadence (Every day / Scheduled days) with 7-day dots and streaks; goal progress bars;
  and 7-day tracker bars against targets. Each chart is an accessible figure with an
  aria-label and labelled empty state
- Desktop frame: the app shell is centered with max-width 1440px and equal outer gutters
  (24px; 16px on short screens), and every page's content fills the main column so its edges
  line up with the sidebar island. The page header tightens on short desktops
  (`max-height: 900px`) alongside reduced card padding/gaps, keeping Today through Insights
  on a single screen at 1440×950 and 1366×768. Insights puts the 7-day chart beside Goal
  momentum and stacks them ≤1080px
- Accessibility: skip link, focus-visible rings, semantic headings, aria labels on icon
  buttons, reduced-motion support, WCAG AA contrast in both themes
- Sample data is generated deterministically (seeded PRNG) relative to today: 365 days of
  history plus 21 upcoming days, 16 habits, 9 trackers, 15 goals, 2,100+ tasks, ~300 journal
  entries, ~290 reflections, current-day tasks and the disabled Sleep reminder. "Start
  blank" leaves a genuinely quiet planner; Settings → "Restore sample data" reseeds it.
- Large-data layout: desktop non-Settings pages stay fitted to the viewport with lists
  (Today/Plan tasks + habits, Goals, Trackers, Habits, Past entries, Goal momentum)
  scrolling inside their glass panels, with thin visible scrollbars and list count/hints.
- Trackers page uses a bento grid instead of ledger rows: 4 columns on desktop with the
  first tracker as a 2×2 spotlight tile (big serif value, stepper, 7-day bars with target
  line, "X of Y logged days on target" insight), remaining trackers as compact 1×1 tiles
  (name, stepper, progress, 7-day bars + day letters); 2 columns ≤1180px, 1 column ≤720px,
  and a sparse layout when ≤4 trackers. All 9 seed trackers fit 1366×768/1280×720 with no
  scroll; more trackers scroll inside the grid. Meta line shows "N trackers" and "X of N on
  target today".
- Reflect page uses a mixed-size bento grid (12 columns × 4 flexible rows on desktop) built
  from real planner data only: a 5×2 evening reflection tile with three prompt areas and
  Save, a 4×2 journal composer with flexing body area, a 3×4 tall Past entries archive that
  scrolls inside, a 4×2 Last 7 days rhythm tile (Reflect circles + Journal rounded squares,
  day letters, foot counts), a 2×2 tall Reflection streak tile (current + best run), and two
  3×1 stat tiles (Journal entries with this-month count, Reflection days of days elapsed
  this year). On ≤1180px the grid reflows to 6 columns (reflection 4 + journal 2, archive 3
  + rhythm 3, three stats) and ≤720px to 2 columns (full-width tiles with streak and journal
  count side by side, reflection days full width). Past entries scrolls inside the tile at
  every breakpoint (max-height 320px ≤1180px, 420px ≤720px) and stacks date over copy so the
  narrow archive column stays readable. All 10 pages remain fitted at 1440×950/1366×768.
  Dashboard previews cap habits (4 per cadence), goals (3), and trackers (3) with "+N
  more" links.
  Settings remains a natural scrolling page.
- Calendar page (`CalendarPage.tsx`, `#/calendar`) is a month view that stays in sync with
  Plan through the shared `usePlannerStore` (`data.tasks`, `data.habits`, `mutate`) — no
  duplicated state and no new persisted fields. Plan and Calendar both add, complete, and
  delete the same tasks and log the same habits, so changes appear on the other page
  immediately. The month card is a fixed six-row, Monday-first grid with month navigation,
  a Today shortcut, selected-day highlight, two task previews per day, task counts, and
  habit completion badges; each day's accessible label reads the full date plus task/habit
  counts. The side column repeats Plan's selected-day task form and habits panel (shared
  labels and controls) with internal scrolling for long days. Clicking an adjacent-month
  day jumps to that month. Desktop uses a month card + two stacked side panes sized by flex
  ratios to fit the viewport frame; ≤1180px stacks the month above a two-column side area;
  ≤720px stacks the side panes, compacts day cells to dot previews, and keeps cards inside
  the screen. Short-height tiers tighten cells, rows, and buttons. Sidebar spacing gained a
  921–1180px/short-height tier so the 10 nav items fit without scrolling on laptops.
- PWA: hand-written service worker precaching the hashed build assets (injected by a tiny
  Vite plugin), runtime cache for the rest, manifest with maskable icon and shortcuts
- Phone + laptop sync was prototyped with Supabase OTP + one private JSON row per account, then **removed from the app** (2026-12-30) to keep launch at $0 with no email/domain dependency. The Supabase project remains dormant for a possible future re-implementation.

## Phase 1 — commercial plumbing

- One-time-purchase model ($29 lifetime): license gate runs only when packaged
  (`isTauri()`) **and** a Gumroad product ID/permalink is configured; web/PWA and dev
  builds stay open as a demo
- License verification is browser-direct `POST https://api.gumroad.com/v2/licenses/verify`
  (CORS confirmed, form-encoded; product ID preferred, permalink fallback). 12s timeout;
  refunded / chargebacked / disputed purchases deactivate; 4xx = key mismatch; 429/5xx/network
  = transient
- Stored under `lifestudio-license-v1` (key, email, purchase id, verifiedAt) — deliberately
  separate from `lifestudio-v1` so it is never exported, imported, or wiped by
  "Start blank"
- Enforcement: 14-day offline grace (`OFFLINE_GRACE_DAYS`), quiet re-check when the last
  check is older than 24h on launch/focus/online (`increment_uses_count=false`), manual
  "Check now", two-tap "Deactivate this device" (keeps planner data)
- About & updates: version injected from `package.json` via Vite `define.__APP_VERSION__`;
  `VITE_UPDATE_FEED_URL` points at a small JSON (`docs/update-feed.example.json`);
  platform-matched download link or Gumroad fallback; external links use
  `@tauri-apps/plugin-opener` inside Tauri and `window.open` otherwise
- Service worker skipped inside Tauri (`main.tsx`); cache version bumped to `v2`
- Platform helpers in `src/lib/platform.ts` (`isTauri`, `detectPlatform`, `openExternal`)

## Phase 2 — Tauri v2 shell + CI

- `src-tauri/`: `tauri.conf.json` (productName `LifeStudio`, version read from
  `../package.json`, identifier `com.lifestudio.app`, 1320×880 window with 980×660
  minimum, CSP allowing self + inline styles + data/blob images + https/wss connections,
  bundle metadata, macOS minimum system version `11.0`, Windows WebView2
  `embedBootstrapper` + per-user NSIS, Android minSdk 24), Cargo package `lifestudio`
  (lib `lifestudio_lib`), `capabilities/default.json` with `core:default`,
  `opener:default`, `dialog:default`, `fs:allow-write-text-file`, `notification:default`
- Rust plugins: `tauri-plugin-single-instance` (desktop targets; registered first, second
  launch focuses the existing window), `tauri-plugin-opener`, `tauri-plugin-dialog`,
  `tauri-plugin-fs`, `tauri-plugin-notification`, and the template's debug-only
  `tauri-plugin-log`
- Reminder runtime is paused (native queue cleared) while the license gate locks the app
- Icons generated from the supplied LifeStudio logo with `npx tauri icon` — desktop `.ico`,
  `.icns`, PNG tiles plus Android mipmaps and iOS AppIcon set
- Backup export in packaged apps uses the native save dialog
  (`@tauri-apps/plugin-dialog` `save` + `@tauri-apps/plugin-fs` `writeTextFile`), with the
  web `<a download>` flow unchanged. The dialog plugin adds the chosen path to the fs
  scope automatically; only `fs:allow-write-text-file` is granted
- `.github/workflows/release.yml` is desktop-first: on tag `v*` or manual dispatch it
  builds Windows NSIS+MSI and macOS universal DMG, writes per-platform checksums, and runs
  real-OS installer smoke tests (`scripts/ci-smoke-windows.ps1` installs both installers
  silently, launches the app, verifies single-instance handoff, uninstalls and checks
  removal; `scripts/ci-smoke-macos.sh` mounts the DMG, verifies bundle id/version/minimum
  OS/icon and arm64+x86_64 arches, launches and checks single-instance). A publish job on
  tags creates a draft GitHub release with renamed assets, `latest.json`, and combined
  `SHA256SUMS.txt` (via `scripts/make-checksums.mjs`). Publishing the release triggers the
  `update-feed` job, which verifies the tag matches `package.json` and force-pushes
  `latest.json` to an orphan `update-feed` branch. `VITE_UPDATE_FEED_URL` defaults to the
  raw.githubusercontent feed URL derived from the repo when not set.
- Tagged builds fail if no Gumroad product ID/permalink is configured; manual dispatches
  warn and build an ungated test artifact. Android/iOS packaging is deferred, so the
  Android job was removed from `release.yml` (the Tauri Android scaffold remains for
  later; a release keystore is still a pre-sale mobile task)
- Build-time config in CI comes from repo Variables (or Secrets) with the same
  `VITE_*` names as `.env.local`

## Desktop release prep

- Desktop-first release path: no new features before shipping the Windows/macOS desktop
  v0.1.0; mobile packaging and native mobile reminder scheduling are deferred until after
  desktop launch.
- Local desktop audit (2026-12-31): all 10 pages at Tauri default `1320×880` and laptop
  sizes `1366×768` / `1440×900` fit the viewport exactly for non-Settings pages; window
  minimum `980×660` uses the compact stacked layout with natural vertical scrolling, no
  horizontal overflow, no clipped controls, and the sidebar fits exactly. Fixed a 1px
  sidebar overflow at 980×660 in the compact-height sidebar tier (padding-bottom 5px).
- Offline/PWA audit: production service worker `lifestudio-v5` precaches the built
  assets (28 cache entries), reload + navigation work offline, local Fraunces/Manrope
  fonts load, no external launch requests. Mocked Tauri environment registers no service
  worker. `cargo check` + `cargo build` pass in `src-tauri`.
- Added `docs/DESKTOP_RELEASE_CHECKLIST.md` (local automated gates completed; manual
  Windows/macOS install/license/update/backup/tray/reminder checks pending real machines
  and Gumroad values) and `docs/START_HERE.md` (draft end-user install, SmartScreen/
  Gatekeeper, license, backup, reminders, updates, privacy, uninstall guide), plus
  `docs/GUMROAD_LISTING.md` (draft listing copy, screenshot order, publishing checklist).
- Desktop implementation without local hardware (2026-12-31): added single-instance
  handoff, macOS 11 minimum, Windows WebView2 embedded bootstrapper + per-user NSIS,
  license-gated reminder delivery, desktop-only release workflow with CI smoke tests and
  combined checksums, update feed publication on release-published, and auto-derived
  update feed URL. Verified locally with lint/build/cargo and a debug Tauri binary run
  under Xvfb on Linux (see checklist). CI smoke tests run on GitHub-hosted Windows/macOS
  runners once the repo is pushed; physical-hardware GUI checks (SmartScreen/Gatekeeper
  dialogs, notification toasts/tray clicks, native save dialog, real Gumroad key) remain
  unverified because no local Windows/macOS machine is available.

## Reminders (local notifications)

- Data: `Reminder` on `PlannerData.reminders`; persist v4 migrates old planners to an empty
  list (never sample reminders). `src/lib/reminders.ts` is the single scheduling core:
  repeat rules (daily / weekdays / weekends / chosen days / monthly with month-end
  clamping / one time), lead presets [60, 30, 10, 0] plus custom 1–720 minutes,
  normalization, draft validation, next-alert preview, and overdue catch-up (`dueAlerts`,
  30-minute window, at most the latest missed alert per reminder)
- Delivery: desktop (Windows/macOS) expands reminders into a 60-day queue of concrete
  alerts (`buildNativeAlertQueue`, extended via the `reminders://refresh` event) and hands
  it to `src-tauri/src/reminders.rs` — 5-second background tick, catch-up/wake-gap rules,
  system toasts via `tauri-plugin-notification`, and a `tray-icon` tray (Open/Quit,
  left-click shows the window) with close-to-tray. Web/PWA runs an in-tab 10-second tick
  with Web Notifications while the tab is open (Chrome on Android blocks the `Notification`
  constructor, so `showWebNotification` falls back to the service worker's
  `showNotification()`, waiting briefly for `serviceWorker.ready`; `sw.js` handles
  `notificationclick` to focus/reopen the app and cache version is now `v4`). Packaged
  Android/iOS is intentionally not implemented yet; the Settings card says so
- Permission is read on mount only; requested only from explicit actions (enabling a
  reminder, saving an enabled one, or Send test). Defaults: a heads-up is its own
  notification ("Sleep in 1 hour", "Sleep in 30 minutes", … then "Sleep")
- UI: Settings → Reminders card + editor; Today → Up next strip showing the next 3 alerts.
  Seed data includes one "Sleep" reminder at 10:00 PM with 1 hr / 30 min / 10 min / at-time
  leads, switched off
- Verified by Playwright with a fake clock and mocked Notification permission/Tauri invoke:
  add / edit / delete (double-tap confirm) / toggle / test / permission granted and denied /
  validation (empty title, custom leads 0 and 721, no chosen days, monthly day range, past
  one-time date) / Up next / in-tab scheduled firing / v3 → v4 migration / desktop queue
  push and scheduler error recovery / Android Chrome illegal-constructor fallback through
  the service worker. Linux `cargo check` and `cargo build` pass. Still to
  verify on a real Windows/macOS run: OS notification permission dialogs, tray and
  close-to-tray behavior, native toast delivery
- Tauri wiring: `tauri-plugin-notification = "2"`, `notification:default` capability,
  `tray-icon` feature on the `tauri` crate; `ReminderScheduler` also lives in Rust so the
  queue survives closing the window to the tray

## Cloud-VM GUI QA in progress (2027-01-02 ~18:12 UTC)

- Temporary GitHub Actions workflow on branch `cloud-vm-qa2` (commit `4e34bc2`, run
  53321918479) starts two free hosted runners as interactive cloud VMs for the manual
  Windows/macOS GUI gates. Cloud VMs, not physical hardware; 1024×768 display; jobs expire
  ~21:35 UTC. No app code, tag, release or feed changed.
- Windows (Server 2025 Datacenter 26100, WebView2 preinstalled): Edge download of exe/msi
  with SmartScreen download warnings (hashes match release), MSI install, activation gate,
  empty/invalid/real test key, sample seed, License Check now success, Check for updates
  "You're on the latest version", custom photo backdrop, DND default On → off, Send test
  toast visible, reminders scheduling/count/minimized toast/close-to-tray toast, tray
  Open/left-click, second launch kept one process. Pending: tray Quit, NSIS install,
  backup/import round-trip, offline/CSP, deactivate/locked reminders, Gumroad link,
  uninstall/reinstall.
- macOS (15.8.3 24H241, universal app): Safari DMG download with quarantine (earlier run
  captured Gatekeeper flow), install, activation gate, real test key, sample seed, window
  resized to 980×660; notification permission Off → enabled (VM NotificationCenter agent
  had to be bootstrapped), Send test delivered per `usernoted` logs (no visible banner
  captured on VM screenshots). Pending: tray/close-to-tray, second instance, offline,
  deactivate/reactivate, Gumroad link, backup round-trip, uninstall/reinstall.
- Local resume notes (not committed): `/tmp/opencode/cloudvm/RESUME.md`.

## Release status (2027-01-02)

- LifeStudio v0.1.0 is live on GitHub
  (https://github.com/univrzz4789-stack/lifestudio/releases/tag/v0.1.0) and Gumroad
  (https://builtbyjo.gumroad.com/l/lifestudio, $29 lifetime). Tagged CI run 53169335954
  passed Windows/macOS installer smoke tests and created the draft release; publishing it
  ran update-feed run 53237512807, and the live feed at
  https://raw.githubusercontent.com/univrzz4789-stack/lifestudio/update-feed/latest.json
  matches the release `latest.json`.
- Gumroad product `o5ODooMqubZOQuKcTHTiZA==` has 5 attached files (three installers,
  `SHA256SUMS.txt`, 4-page `LifeStudio-Start-Here.pdf`; all re-downloaded from Gumroad
  and SHA-256 verified), 11 covers, a 1000×1000 thumbnail, and the `licenseKey` block on
  its **Start here** page. Public page returns 200; invalid-key probe returns Gumroad 404
  "That license does not exist for the provided product."
- Zero-cost follow-ups (2027-01-02):
  - Missing-variables release guard verified in temp repo run 53243684211 (no Actions
    Variables): both Desktop jobs failed at `Check release configuration` with the
    `License gate off` annotation, publish/feed skipped, 0 releases/artifacts; temp repo
    deleted (404). Configured success side remains run 53169335954.
  - Gumroad API exposes no `support_email` field (product `custom_receipt: null`, no
    `custom_fields`); Help article 352 confirms receipt replies route to the Support email
    setting or fall back to the account login email when blank. Dashboard field not
    readable via API; owner still to confirm fallback inbox or set dedicated alias.
    Generic "reply to your Gumroad receipt email" wording unchanged (PDF unchanged).
  - Tester packet added at `docs/TESTER_PACKET.md` (checksums, environment/evidence fields,
    real-key privacy, Windows/macOS run sheet, cloud-VM rules, optional script).
  - `scripts/verify-live-license.mjs` added: reads `LIFESTUDIO_LICENSE_KEY` env, drives a
    configured preview with simulated Tauri flag against live Gumroad (invalid key,
    activation, increment flags/uses count, 13-day grace, 15-day lockout, recovery,
    deactivation, optional refunded key). Dry run without key passed live invalid-key
    preflight and skipped cleanly; full flow passed against local mock endpoint (not a
    live-key result); **real Gumroad test-purchase key live run ALL PASS** (activation,
    non-incrementing rechecks, planner-edit persistence, 13-day grace, 15-day lockout,
    online recovery, two-tap deactivation; refunded-key check skipped). Key passed only via
    env, masked output, never written to the repo. This is the live frontend flow with a
    simulated Tauri flag, not the packaged desktop app.
- Still unverified: real Windows/macOS GUI/runtime gates in
  `docs/DESKTOP_RELEASE_CHECKLIST.md` (SmartScreen/Gatekeeper, clean-PC WebView2,
  notifications/tray/close-to-tray, native save dialog, packaged CSP, packaged-app
  purchase-key activation/offline grace, update click-through). Packaging smoke tests cover
  mechanics only; no physical or cloud Windows/macOS environment has been used yet.

## Not done / next

- Live frontend license flow is verified (Playwright against live Gumroad): invalid-key
  rejection, and a real test-purchase key passed activation, non-incrementing rechecks,
  13-day grace, 15-day lockout, online recovery, and two-tap deactivation. Payload
  packaging/app installation is still unverified for the desktop app.
- Real Windows/macOS GUI behavior needs a tester run on the released installers using
  `docs/TESTER_PACKET.md`: SmartScreen/Gatekeeper dialogs, CSP in the packaged webview,
  native backup save dialog, opener links, icons, notification toasts/tray/close-to-tray,
  and packaged-app Gumroad license activation. Physical hardware or a genuine
  Windows/macOS cloud VM is acceptable; record the actual environment.
- No local laptop/PC is available in this workspace, so GUI checks cannot be completed
  here; have a real Windows/macOS tester (or cloud VM) run the packet before broad
  promotion. Owner also to decide Gumroad support inbox (account-email fallback vs
  dedicated alias).
- Android/iOS packaging and native reminder scheduling are deferred until after desktop
  launch; Android release signing (release keystore in GitHub Secrets + Gradle signing
  config) is required before shipping mobile builds.
- Bundle identifier is `com.lifestudio.app`; keep it stable after release. Repo is live
  with Gumroad repo Variables configured
  (`VITE_GUMROAD_PRODUCT_ID`/`VITE_GUMROAD_PRODUCT_PERMALINK`, `VITE_GUMROAD_PRODUCT_URL`)
  and the `update-feed` branch published.
- Update feed notes in `latest.json` are a generic sentence for now; optionally feed
  release notes from the tag/commit or edit them.
- Phone + laptop sync is deferred until there is budget for a sending domain/email service; external calendar sync (Google/Apple) is intentionally out of scope (the in-app Calendar is synced with Plan).
- Dynamic year rollover still to do.
