# LifeStudio

LifeStudio is a calm, glassy, local-first desktop planner and tracker for Windows and macOS,
also installable as a PWA. Built from scratch with React 19, TypeScript, Vite, and Zustand,
and packaged with Tauri v2.

Available for Windows 10/11 and macOS 11+ at
https://builtbyjo.gumroad.com/l/lifestudio ($29 one-time, lifetime access). Release
installers, checksums, and update feed:
https://github.com/univrzz4789-stack/lifestudio/releases/tag/v0.1.0.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
```

Production build and local preview:

```bash
npm run build
npm run preview
```

`npm run preview` is the way to try the installable PWA and offline mode; the service worker
registers only in production builds.

## What it does

- **Life Dashboard** — the opening page: a compact single-screen bento read on plans,
  routines, trackers, and goals. A vision quote with a life score gauge and prior-period
  delta, a year-in-numbers strip, this week's tasks and habit sparkline, a 16-week
  consistency heatmap beside a quarterly balance wheel, all habits grouped by cadence with
  7-day dots, goal progress bars, and 7-day tracker charts. Every figure is derived live
  from your planner; days before you started are left out rather than counted as misses.
  The grid collapses to two columns on tablets and one on phones
- **Today** — today's intention, a typographic day score, tasks, habits due today, and an
  **Up next** strip with the next three reminder alerts
- **Plan** — the week rail; add, complete, and delete tasks on any day; log habits for that day
- **Calendar** — a month grid synced with Plan: every task and habit comes from the same
  planner data, so adding, completing, or deleting a task and logging a habit on either page
  updates the other immediately. Browse months, jump to Today, see task/habit indicators on
  each day, and manage the selected day's tasks and routines in the side panes; the month
  and day lists scroll inside their cards on desktop
- **Goals** — stat cards and goal cards with a "why", a progress slider, and live averages
- **Sample data** — a fresh planner is seeded with a full realistic year: 365 days of task
  history (2,000+ tasks), 16 habits, 9 trackers, 15 goals, ~300 journal entries, hundreds of
  reflections, a week of current tasks, and 21 upcoming days, all generated deterministically
  relative to today. Long lists scroll inside their panels on desktop so every page still
  fits one screen; **Settings → Start blank** clears it, **Restore sample data** brings it
  back
- **Habits** — a weekly habit card, per-day schedules, streaks over scheduled days only
- **Trackers** — bento grid of daily count tiles (water, focus minutes, steps…): a 2×2
  spotlight tile for the first tracker plus compact tiles with stepper, progress bar, and
  7-day mini chart; add form below
- **Reflect** — bento grid for the evening ritual: a large three-line reflection tile, a
  journal composer, a tall scrollable past-entries archive, a 7-day evening rhythm chart,
  and small derived tiles (reflection streak, journal entries this month, reflection days)
- **Insights** — stat cards, 7-day chart with a headline figure, and goal momentum beside it
- **Settings** — profile, appearance, backdrop, local reminders, backup export/import, start
  blank or restore the sample data

Design — "The Quiet Ledger":

- Monochrome palette: graphite and chalk in the dark, ink and paper in the light
- Dark (default) and light themes, a CSS-lit backdrop with fine grain — customize it in
  **Settings → Backdrop**: six scenes (Dusk, Mist, Tide, Grove, Ember, Rose), custom
  colours per theme, or your own photo with a fade slider. Photos are shrunk on-device and
  stored with your planner; nothing is uploaded
- Floating clear glass everywhere: the sidebar is a rounded island inset from the top,
  bottom, and left edges; every card, pane, stat, ledger row, button, chip, and input is its
  own translucent glass surface with a specular rim, soft depth shadows, and a hover shadow
  lift
- Editorial Fraunces (optical sizing) for display figures and titles; Manrope for controls;
  both bundled locally via Fontsource
- **Clear glass** is the default; switching it off gives a more tinted, stronger-blur frosted look
- One aligned frame on desktop: every page fills the same centered 1440px shell with equal
  gutters (24px, tightening to 16px on short laptop screens), header top flush with the
  sidebar island. On short desktops the page header and card spacing tighten so Today, Plan,
  Calendar, Goals, Habits, Trackers, Reflect, and Insights all fit one screen at 1440×950
  and 1366×768; Settings scrolls for its long card list. The floating sidebar tightens its
  nav rows on short screens so all 10 sections fit without its own scrollbar
- Phone layout with a floating glass top bar, a scrollable pill nav, safe-area padding, and a
  compact 3-up stat row
- Installable PWA (home screen / desktop app icon), works offline after first visit
- Hash routes (`#/dashboard` by default, plus `#/today`, `#/plan`, `#/calendar`, …) so
  refresh, deep links, Back/Forward work

Everything lives in `localStorage` under `lifestudio-v1`. No account, network request, or
external font/CDN is needed for local use. Backup export/import is plain JSON.

## License activation & updates (packaged builds)

The web/PWA demo and dev builds never ask for a license. A packaged app (Tauri) asks for a
**Gumroad license key** on first launch when `VITE_GUMROAD_PRODUCT_ID` (or
`VITE_GUMROAD_PRODUCT_PERMALINK`) is set at build time. Add these to `.env.local`:

```bash
VITE_GUMROAD_PRODUCT_ID=your-gumroad-product-id
VITE_GUMROAD_PRODUCT_PERMALINK=your-gumroad-product-permalink   # optional fallback
VITE_GUMROAD_PRODUCT_URL=https://yourname.gumroad.com/l/lifestudio  # optional "Buy" link
VITE_UPDATE_FEED_URL=https://example.com/lifestudio/latest.json     # optional
```

How licensing behaves:

- The key is checked directly against Gumroad's `POST /v2/licenses/verify` with
  `increment_uses_count=true` on first activation and `false` on later checks.
- The key is stored under its own localStorage entry (`lifestudio-license-v1`), separate from
  planner data — it is never exported in backups.
- A refunded, chargebacked, or disputed purchase deactivates the device. Invalid keys show
  a friendly mismatch message; network/server errors are treated as transient.
- After activation the app works offline for **14 days**. Once the last successful check
  is older than 24 hours it quietly re-checks on launch, focus, or reconnect. If the grace
  period runs out offline, the activation screen asks you to reconnect; planner data is
  left untouched.
- **Settings → License** shows the buyer email, masked key, last check, a manual
  "Check now", and a two-tap "Deactivate this device". Deactivating keeps all planner data.
- **Settings → About & updates** shows the app version (`package.json` → injected as
  `__APP_VERSION__`) and "Check for updates". It fetches `VITE_UPDATE_FEED_URL` and compares
  its `version` using semver; if newer, it shows `notes` and a platform-matched download
  link (or the `gumroad` link as a fallback). See `docs/update-feed.example.json`:

  ```json
  {
    "version": "0.2.0",
    "releasedAt": "2027-01-15",
    "notes": "Faster backups and a refreshed planner.",
    "gumroad": "https://gumroad.com/library",
    "downloads": {
      "windows": "https://…/LifeStudio-0.2.0-windows-x64-setup.exe",
      "macos": "https://…/LifeStudio-0.2.0-macos-universal.dmg"
    }
  }
  ```

  The feed must be served over HTTPS with CORS enabled (GitHub Pages, raw GitHub, or a
  static host all work). Inside Tauri, external links open in the system browser through
  `@tauri-apps/plugin-opener`.

## Reminders

**Settings → Reminders** keeps gentle local reminders with your planner data (no account, no
server). Each reminder has a title, optional message, time, a repeat rule (every day,
weekdays, weekends, chosen days, monthly on a day — short months use their last day — or
one time), and one or more heads-up leads (1 hour, 30 min, 10 min, at time, or a custom
1–720 minutes). Each selected lead sends its own notification. Reminders are stored under
`lifestudio-v1` with the rest of the planner (persist v4; older planners migrate to an
empty list). The sample data includes one "Sleep" reminder at 10:00 PM with 1 hour, 30
minutes, and 10 minutes heads-ups, switched off; the **Today** page shows the next three
alerts in **Up next**.

How alerts are delivered:

- **Windows / macOS app** — the reminder list is expanded into concrete alert timestamps
  and handed to a Rust scheduler (`src-tauri/src/reminders.rs`). Closing the window hides
  the app to the system tray so alerts keep firing; choose **Quit** from the tray menu to
  stop them. A background tick also catches up alerts missed after sleep/wake (last 30
  minutes, latest missed alert per reminder only).
- **Browser / PWA** — reminders fire while the tab stays open via the Web Notifications
  API (falling back to `ServiceWorkerRegistration.showNotification()` on Android Chrome,
  which blocks the `Notification` constructor), with the same catch-up rule after the tab
  was asleep. Tapping a service-worker notification focuses or reopens the app.
- **Packaged mobile** — Android/iOS scheduling is not wired up yet; the Settings card
  explains that reminders fire in the desktop apps and browsers.

Notification permission is read when the Settings card mounts and is only *requested* from
an explicit action (switching a reminder on, saving an enabled one, or **Send test**). If
permission is denied, the reminder is saved switched off with a clear message.

## Packaged apps & releases (Tauri v2)

The native shell lives in `src-tauri/` (Tauri v2, identifier `com.lifestudio.app`,
window title `LifeStudio`, version read from `package.json`). It ships the same Vite
build as the PWA, with the service worker disabled. Extra Tauri plugins:

- `single-instance` — launching the app again focuses the existing window instead of
  starting a second copy (which would duplicate tray icons and reminder alerts)
- `opener` — external links (Gumroad, downloads) open in the system browser
- `dialog` + `fs` — "Download backup" uses a native save dialog in packaged apps; the web
  build keeps the normal `<a download>` path
- `notification` — native reminder toasts, plus the `tray-icon` feature for close-to-tray
- `log` — debug logging only in dev builds

Desktop bundle settings: macOS minimum system version `11.0` (Apple Silicon + Intel);
Windows NSIS installs per user (`currentUser`) and embeds the WebView2 bootstrapper, so a
PC that already has WebView2 does not need internet during install. Reminder delivery is
paused (and the native queue cleared) while the license gate locks the app.

Run a packaged build locally (needs Rust, plus the Tauri prerequisites for your OS):

```bash
npm run tauri dev      # dev window against http://localhost:5173
npm run tauri build    # installers in src-tauri/target/release/bundle/
```

Nothing is code-signed at launch: Windows shows a SmartScreen warning once ("More info →
Run anyway") and macOS Gatekeeper needs right-click → **Open** (or System Settings →
Privacy & Security → Open Anyway). Builds are produced in CI so no local Rust toolchain is
required day to day.

### GitHub Actions release pipeline

`.github/workflows/release.yml` is desktop-first. It runs on tags `v*`, on manual
*Run workflow* (builds artifacts only), and when a GitHub release is **published** (to
publish the update feed).

Build jobs:

- **Windows** (`windows-latest`) — NSIS `setup.exe` (per-user) + `.msi`; then
  `scripts/ci-smoke-windows.ps1` silently installs both, launches the app, checks the
  single-instance handoff, uninstalls, and verifies removal.
- **macOS** (`macos-latest`) — universal `.dmg` (Apple Silicon + Intel); then
  `scripts/ci-smoke-macos.sh` mounts the DMG, checks bundle identifier/version/minimum OS/
  icon and `lipo` architectures, launches the app, checks the single-instance handoff,
  and cleans up.

Each build job stages renamed assets plus per-platform checksums. On tags, a publish job
creates a **draft GitHub release** with the desktop installers, `latest.json`, and a
combined `SHA256SUMS.txt`. Publishing that release triggers the `update-feed` job, which
force-pushes `latest.json` to an orphan `update-feed` branch. Android/iOS packaging is
deferred until after the desktop launch; the Android job was removed from this workflow
(see *Deferred mobile packaging* below).

Release setup (shipped for v0.1.0 on 2027-01-02; repeat for later versions):

1. Push the repo to GitHub (public, so macOS minutes are free).
2. In **Settings → Secrets and variables → Actions → Variables** add the build-time
   values (Secrets of the same names also work):
   `VITE_GUMROAD_PRODUCT_ID` (or `VITE_GUMROAD_PRODUCT_PERMALINK`) and
   `VITE_GUMROAD_PRODUCT_URL`. Tagged builds **fail** if no license product is configured;
   manual dispatches warn and produce an ungated test build only.
3. `VITE_UPDATE_FEED_URL` is optional: when unset, builds use
   `https://raw.githubusercontent.com/<owner>/<repo>/update-feed/latest.json`
   automatically. Override it with a repo Variable only if you host the feed elsewhere.
   The branch is created when the first release is published.
4. Bump `version` in `package.json` (both the Tauri bundle and `__APP_VERSION__` read it),
   commit, then tag and push: `git tag v0.1.0 && git push origin v0.1.0`.
5. Open **Actions** to confirm the Windows/macOS build + smoke tests and the draft
   release. Check the assets in **Releases → draft**, then **Publish release**. Publishing
   runs the `update-feed` job and makes the feed live for installed apps.

Bundle identifier: `com.lifestudio.app` is set in `src-tauri/tauri.conf.json`. Keep it
stable once released — desktop user data (localStorage) is tied to it, and the iOS App
Store record will use it too.

### Deferred mobile packaging

Android/iOS native reminder scheduling and mobile packaging are deferred until after the
desktop launch. The Tauri mobile icons and `src-tauri/gen/android` scaffold remain in the
repo for later. When re-enabling Android builds, use a release keystore: generate one with
`keytool`, back it up offline twice, store `ANDROID_KEY_BASE64`, `ANDROID_KEY_ALIAS` and
`ANDROID_KEY_PASSWORD` as GitHub Secrets, and add `keystore.properties` plus the release
`signingConfig` to the generated Gradle project. Keep the same keystore forever — Android
will not install updates signed with a different key.

iOS is deferred until there is revenue for the $99/year Apple Developer Program; the same
Gumroad license key will work when an iOS build is added.

## Checks

```bash
npx tsc -b      # type check
npm run lint    # oxlint
npm run build   # production build (runs tsc + vite build)
```

Desktop release gates (local automated checks, CI smoke tests, and the manual
Windows/macOS checklist) are tracked in
[docs/DESKTOP_RELEASE_CHECKLIST.md](docs/DESKTOP_RELEASE_CHECKLIST.md); the manual run sheet
and evidence fields for a physical or cloud-VM tester are in
[docs/TESTER_PACKET.md](docs/TESTER_PACKET.md). End-user
install/activation/reminder instructions are in [docs/START_HERE.md](docs/START_HERE.md),
and the Gumroad listing copy, live state, and screenshot order is in
[docs/GUMROAD_LISTING.md](docs/GUMROAD_LISTING.md). The Store listing lives at
https://builtbyjo.gumroad.com/l/lifestudio.

`scripts/verify-live-license.mjs` is an optional Playwright check for the live Gumroad
license flow (activation, recheck uses count, 14-day offline grace boundary, recovery, and
deactivation) against a configured web preview. It reads a real test key from
`LIFESTUDIO_LICENSE_KEY`, never hardcodes or prints it, and skips cleanly when no key is
set; it does not replace the packaged-app manual gates.

## Project map

```
index.html                 app shell, PWA meta, pre-paint theme script
public/                    icons, manifest.webmanifest, sw.js (offline cache)
docs/START_HERE.md         end-user install, license, backup, and reminder guide
docs/LifeStudio-Start-Here.pdf  four-page Start Here guide shipped with the Gumroad download
docs/GUMROAD_LISTING.md    Gumroad listing copy, live state, screenshot order, and checklist
docs/DESKTOP_RELEASE_CHECKLIST.md  local gates + CI smoke tests + manual Windows/macOS checklist
docs/TESTER_PACKET.md      manual Windows/macOS run sheet, checksums, evidence fields, cloud-VM rules
docs/update-feed.example.json  example JSON served at VITE_UPDATE_FEED_URL
scripts/make-update-feed.mjs   generates latest.json for a GitHub release (used by CI)
scripts/make-checksums.mjs     writes SHA256SUMS.txt for staged release assets
scripts/ci-smoke-windows.ps1   silent install/launch/single-instance/uninstall smoke test
scripts/ci-smoke-macos.sh      DMG metadata/universal-binary/launch/single-instance smoke test
scripts/verify-live-license.mjs optional real-key Playwright check of the live Gumroad license flow
.github/workflows/release.yml  tag → Windows/macOS builds + smoke → draft release; publish → feed
src-tauri/                 Tauri v2 shell: config, capabilities, Rust entry, icons (desktop + mobile)
src/globals.d.ts           declares the build-time __APP_VERSION__ global
src/App.tsx                shell, glass sidebar, hash routing, theme/backdrop effects, license gate
src/index.css              Quiet Ledger design system, themes, responsive rules
src/store.ts               Zustand store persisted to localStorage
src/types.ts               planner data types
src/lib/seed.ts            relative-date sample dataset (year of history, goals, habits, trackers, journal, 21 upcoming days) + blank planner
src/lib/dates.ts           date helpers
src/lib/backdrop.ts        scene presets, CSS mesh builder, photo resize/sanitizer
src/lib/dashboard.ts       pure Life Dashboard selectors (pillars, heatmap, week + year summaries, trackers)
src/lib/validate.ts        backup import guard
src/lib/license.ts         Gumroad verify store, offline grace, re-check, gate predicate
src/lib/updates.ts         update feed check, semver compare, platform download picker
src/lib/platform.ts        isTauri(), OS detection, openExternal()
src/lib/reminders.ts       reminder schedule rules, validation, next-alert + catch-up selectors
src/lib/notifications.ts   reminder capability, permission, web/native delivery, native queue
src/lib/reminderRuntime.ts useReminderRuntime: desktop queue sync + in-tab web scheduler (paused by license gate)
src/components/ui.tsx      Card, Button, Switch, Checkbox, DayScore, Avatar, EmptyState
src/components/BackdropPicker.tsx  Backdrop presets, custom colours, photo upload UI
src/components/Brand.tsx   LogoMark + wordmark
src/components/LicenseGate.tsx  full-window activation screen (packaged builds)
src/components/LicenseForm.tsx  license key input + submit
src/components/LicenseCard.tsx  Settings license status, re-check, deactivate
src/components/AboutCard.tsx    version, update check, download link
src/components/RemindersCard.tsx  Settings reminders list, permission flow, test toast
src/components/ReminderEditor.tsx  add/edit reminder form (repeat, leads, message)
src/components/UpNextCard.tsx     Today "Up next" alert strip
src-tauri/src/reminders.rs        Rust alert scheduler, tray icon, close-to-tray
src/pages/                 Life Dashboard, Today, Plan, Calendar, Goals, Habits, Trackers, Reflect, Insights, Settings
```

Offline caching: `vite.config.ts` injects the hashed build assets into `dist/sw.js` after
bundling, so the service worker precaches the whole shell on install. Bump `VERSION` in
`public/sw.js` when you want to drop older caches. Inside Tauri the service worker is not
registered.

See [NOTES.md](NOTES.md) for the design brief behind this fresh start.
