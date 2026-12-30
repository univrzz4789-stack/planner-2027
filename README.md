# Planner 2027

A digital planner and tracker for 2027: a calm, glassy, local-first web app with optional
private sync between your phone and laptop. Built from scratch with React 19, TypeScript,
Vite, and Zustand.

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

- **Life Dashboard** — the opening page: a 14-day read on plans, routines, trackers, and
  goals with a life score gauge, daily rhythm line chart, balance radar, 16-week consistency
  heatmap, tracker mini charts, goal progress bars, and routine streaks. Every figure is
  derived live from your planner; days before you started are left out rather than counted
  as misses
- **Today** — today's intention, a typographic day score, tasks, and habits due today
- **Plan** — the week rail; add, complete, and delete tasks on any day; log habits for that day
- **Goals** — stat cards and goal cards with a "why", a progress slider, and live averages
- **Habits** — a weekly habit card, per-day schedules, streaks over scheduled days only
- **Trackers** — daily counts (water, focus minutes, steps…) with a stepper and a 7-day trend
- **Reflect** — three-line evening writing surface plus free journal entries
- **Insights** — stat cards, 7-day chart with a headline figure, and goal momentum
- **Settings** — profile, appearance, sync, backup export/import, start blank or restore a sample week

Design — "The Quiet Ledger":

- Monochrome palette: graphite and chalk in the dark, ink and paper in the light
- Dark (default) and light themes, a CSS-lit backdrop with fine grain — customize it in
  **Settings → Backdrop**: six scenes (Dusk, Mist, Tide, Grove, Ember, Rose), custom
  colours per theme, or your own photo with a fade slider. Photos are shrunk on-device and
  stored with your planner; nothing is uploaded
- Floating clear glass everywhere: the sidebar is a rounded island inset from the top,
  bottom, and left edges; every card, pane, stat, ledger row, button, chip, and input is its
  own translucent glass surface with a specular rim, soft depth shadows, and a hover lift
- Editorial Fraunces (optical sizing) for display figures and titles; Manrope for controls;
  both bundled locally via Fontsource
- **Clear glass** is the default; switching it off gives a more tinted, stronger-blur frosted look
- **Focus mode** dims the floating sidebar until you hover or tab into it
- Phone layout with a floating glass top bar, a scrollable pill nav, safe-area padding, and a
  compact 3-up stat row
- Installable PWA (home screen / desktop app icon), works offline after first visit
- Hash routes (`#/dashboard` by default, plus `#/today`, `#/plan`, …) so refresh, deep
  links, Back/Forward work

Everything lives in `localStorage` under `planner-2027-v1`. No account, network request, or
external font/CDN is needed for local use. Backup export/import is plain JSON.

## Turn on phone + laptop sync (optional)

Sync is **off in this build** until you connect your own Supabase project. This app has no
calendar sync of any kind; it only syncs its own planner data between devices.

1. Create a free Supabase project at [supabase.com](https://supabase.com).
2. In the project folder, create `.env.local` (see `.env.example`):

   ```bash
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-public-key
   ```

   Both values are in Supabase → Project Settings → API. The anon public key is safe in a
   browser app when Row Level Security is on. **Never** put the service-role key here.
3. In Supabase → SQL Editor → New query, paste the SQL shown in the app under
   **Settings → Phone + laptop sync → Show setup SQL**, and Run it. It creates
   `public.planner2027_states` with Row Level Security so each signed-in user can only read
   and write their own row, and adds the table to the realtime publication.
4. Under Authentication → URL Configuration, set **Site URL** to your deployed origin and
   add **Redirect URLs** for `https://your-site/**` plus `http://localhost:5173/**` (dev
   server) and `http://localhost:4173/**` (preview build) (used by the web magic-link
   fallback and sign-in redirects).
5. Under Authentication → Emails, edit **both** templates so each body includes
   `{{ .Token }}`: **Magic link or OTP** and **Confirm sign up**. New/unconfirmed email
   addresses get the Confirm sign up template; already-confirmed addresses get Magic link
   or OTP. The app accepts the numeric one-time code (6–10 digits, depending on your
   project's OTP length); without `{{ .Token }}` the email only contains a link and the
   code field has nothing to accept. (Editing templates requires custom SMTP below.)
6. Under Authentication → SMTP Settings, connect your own sender (Resend's free tier works:
   host `smtp.resend.com`, port `465`, user `resend`, password = your Resend API key, from
   a verified domain). Supabase's built-in SMTP is rate-limited for testing only and will
   not reliably deliver real sign-in codes.
7. Restart `npm run dev` (or rebuild). In the app: **Settings → Phone + laptop sync →
   enter your email → Email me a code**, then type the code from the inbox. Use the
   same email on your other device. On the web (not packaged builds) a "sign-in link
   instead" fallback is also offered; packaged desktop/mobile builds use the code flow only.

`.env.local` is read when the dev server starts and baked into production builds, so after
changing it restart `npm run dev` (port 5173) or run `npm run build` before `npm run
preview` (port 4173).

How syncing behaves:

- Each account stores one private JSON copy of the planner; edits debounce and push,
  and realtime pushes changes to your other open device.
- The newest edit wins on every sync. On a **new device**, sign in before editing and the
  app adopts your synced planner instead of overwriting it with the starter data.
- Sign out to keep that browser local-only again; local data stays on the device.
- The seed data is generated relative to today, so the sample week always feels current.

## License activation & updates (packaged builds)

The web/PWA demo and dev builds never ask for a license. A packaged app (Tauri) asks for a
**Gumroad license key** on first launch when `VITE_GUMROAD_PRODUCT_ID` (or
`VITE_GUMROAD_PRODUCT_PERMALINK`) is set at build time. Add these to `.env.local`:

```bash
VITE_GUMROAD_PRODUCT_ID=your-gumroad-product-id
VITE_GUMROAD_PRODUCT_PERMALINK=your-gumroad-product-permalink   # optional fallback
VITE_GUMROAD_PRODUCT_URL=https://yourname.gumroad.com/l/planner-2027  # optional "Buy" link
VITE_UPDATE_FEED_URL=https://example.com/planner-2027/latest.json     # optional
```

How licensing behaves:

- The key is checked directly against Gumroad's `POST /v2/licenses/verify` with
  `increment_uses_count=true` on first activation and `false` on later checks.
- The key is stored under its own localStorage entry (`planner-license-v1`), separate from
  planner data — it is never exported in backups and never synced.
- A refunded, chargebacked, or disputed purchase deactivates the device. Invalid keys show
  a friendly mismatch message; network/server errors are treated as transient.
- After activation the app works offline for **14 days**. Once the last successful check
  is older than 24 hours it quietly re-checks on launch, focus, or reconnect. If the grace
  period runs out offline, the activation screen asks you to reconnect; planner data is
  left untouched.
- **Settings → License** shows the masked key, masked email, last check, a manual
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
      "windows": "https://…/2027Planner-windows.exe",
      "macos": "https://…/2027Planner-macos.dmg",
      "android": "https://…/2027Planner-android.apk",
      "ios": "https://apps.apple.com/app/id…"
    }
  }
  ```

  The feed must be served over HTTPS with CORS enabled (GitHub Pages, raw GitHub, or a
  static host all work). Inside Tauri, external links open in the system browser through
  `@tauri-apps/plugin-opener`.

## Packaged apps & releases (Tauri v2)

The native shell lives in `src-tauri/` (Tauri v2, identifier `com.quietledger.planner`,
window title `2027 Planner`, version read from `package.json`). It ships the same Vite
build as the PWA, with the service worker disabled. Extra Tauri plugins:

- `opener` — external links (Gumroad, downloads) open in the system browser
- `dialog` + `fs` — "Download backup" uses a native save dialog in packaged apps; the web
  build keeps the normal `<a download>` path
- `log` — debug logging only in dev builds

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

`.github/workflows/release.yml` runs on tags `v*` (and manually via *Run workflow*, which
builds artifacts without publishing). It has three build jobs:

- **Windows** (`windows-latest`) — NSIS `setup.exe` + `.msi`
- **macOS** (`macos-latest`) — universal `.dmg` (Apple Silicon + Intel)
- **Android** (`ubuntu-latest`) — universal debug-signed `.apk` (SDK 37, NDK 29, Java 21)

and a publish job that creates a **draft GitHub release** with all installers plus
`latest.json`, and force-pushes `latest.json` to an orphan `update-feed` branch.

Before the first release:

1. Push the repo to GitHub (public, so macOS minutes are free).
2. In **Settings → Secrets and variables → Actions → Variables** add the build-time
   values (Secrets of the same names also work):
   `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_GUMROAD_PRODUCT_ID`,
   `VITE_GUMROAD_PRODUCT_PERMALINK` (optional), `VITE_GUMROAD_PRODUCT_URL`,
   `VITE_UPDATE_FEED_URL`. The workflow warns in the log if licensing or sync values are
   missing.
3. Set `VITE_UPDATE_FEED_URL` to
   `https://raw.githubusercontent.com/<owner>/<repo>/update-feed/latest.json` (the branch
   is created by the first tagged release, so the very first build can leave it unset and
   add it after the initial release).
4. Bump `version` in `package.json` (both the Tauri bundle and `__APP_VERSION__` read it),
   commit, then tag and push: `git tag v0.1.0 && git push origin v0.1.0`.
5. Open **Releases → draft**, check the assets, and **Publish release**. The update feed is
   written when the workflow finishes, so push the tag only when you are ready to announce.

Android notes: the first APK is debug-signed so it installs with no keystore setup. Before
selling (or before a Play Store listing) switch to a release keystore: generate a keystore
with `keytool`, back it up offline twice, store `ANDROID_KEY_BASE64`, `ANDROID_KEY_ALIAS`
and `ANDROID_KEY_PASSWORD` as GitHub Secrets, and follow the Tauri Android signing guide
(`keystore.properties` + the release `signingConfig` in
`src-tauri/gen/android/app/build.gradle.kts`) in the Android job. Keep the same keystore
forever — Android will not install updates signed with a different key.

Bundle identifier: `com.quietledger.planner` is set in `src-tauri/tauri.conf.json`. Change
it to your own reverse-DNS identifier **before** the first public release — desktop user
data (localStorage) is tied to it, and the iOS App Store record will use it too.

iOS is deferred until there is revenue for the $99/year Apple Developer Program; the same
Gumroad license key and Supabase account will work when an iOS build is added.

## Checks

```bash
npx tsc -b      # type check
npm run lint    # oxlint
npm run build   # production build (runs tsc + vite build)
```

## Project map

```
index.html                 app shell, PWA meta, pre-paint theme script
public/                    icons, manifest.webmanifest, sw.js (offline cache)
docs/update-feed.example.json  example JSON served at VITE_UPDATE_FEED_URL
scripts/make-update-feed.mjs   generates latest.json for a GitHub release (used by CI)
.github/workflows/release.yml  tag → Windows/macOS/Android builds → draft release + feed
src-tauri/                 Tauri v2 shell: config, capabilities, Rust entry, icons (desktop + mobile)
src/globals.d.ts           declares the build-time __APP_VERSION__ global
src/App.tsx                shell, glass sidebar, hash routing, theme/Focus effects, license gate
src/index.css              Quiet Ledger design system, themes, responsive rules
src/store.ts               Zustand store persisted to localStorage
src/types.ts               planner data types
src/lib/seed.ts            relative-date sample week + blank planner
src/lib/dates.ts           date helpers
src/lib/backdrop.ts        scene presets, CSS mesh builder, photo resize/sanitizer
src/lib/dashboard.ts       pure Life Dashboard selectors (pillars, rhythm, heatmap, trackers)
src/lib/validate.ts        backup import guard
src/lib/sync.ts            Supabase client, email-code (OTP) + magic link, push/pull, realtime, RLS SQL
src/lib/license.ts         Gumroad verify store, offline grace, re-check, gate predicate
src/lib/updates.ts         update feed check, semver compare, platform download picker
src/lib/platform.ts        isTauri(), OS detection, openExternal()
src/components/ui.tsx      Card, Button, Switch, Checkbox, DayScore, Avatar, EmptyState
src/components/BackdropPicker.tsx  Backdrop presets, custom colours, photo upload UI
src/components/Brand.tsx   LogoMark + wordmark
src/components/LicenseGate.tsx  full-window activation screen (packaged builds)
src/components/LicenseForm.tsx  license key input + submit
src/components/LicenseCard.tsx  Settings license status, re-check, deactivate
src/components/AboutCard.tsx    version, update check, download link
src/pages/                 Life Dashboard, Today, Plan, Goals, Habits, Trackers, Reflect, Insights, Settings
```

Offline caching: `vite.config.ts` injects the hashed build assets into `dist/sw.js` after
bundling, so the service worker precaches the whole shell on install. Bump `VERSION` in
`public/sw.js` when you want to drop older caches. Inside Tauri the service worker is not
registered.

See [NOTES.md](NOTES.md) for the design brief behind this fresh start.
