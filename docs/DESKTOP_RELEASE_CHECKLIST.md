# Desktop release verification checklist

Use this checklist to gate the first Windows/macOS desktop release (`v0.1.0`). Automated
checks ran on Linux in this workspace. The LifeStudio release candidate passed real-OS
installer smoke tests on GitHub-hosted Windows/macOS runners (2027-01-02), and its
artifacts were downloaded and checksum-verified, attached to the live Gumroad product,
and published in the GitHub release. Real Windows/macOS GUI checks still need a
tester (physical hardware or a genuine Windows/macOS cloud VM) against the released
installers; packaging smoke tests do not click through the GUI. Use
[`TESTER_PACKET.md`](TESTER_PACKET.md) for the manual run sheet and evidence fields.

## Release candidate identity

- Repository: https://github.com/univrzz4789-stack/lifestudio
- Version: `0.1.0` (`package.json` → also injected into the app and Tauri bundle)
- Bundle identifier: `com.lifestudio.app`
- Product name / window title: `LifeStudio`
- Tauri window: default `1320×880`, minimum `980×660`
- Desktop bundle settings:
  - macOS minimum system version `11.0` (universal Apple Silicon + Intel DMG)
  - Windows NSIS per-user install (`currentUser`), WebView2 `embedBootstrapper`
  - Single-instance handoff (second launch focuses the existing window)
  - Reminder delivery paused/queue cleared while the license gate locks the app
- Builds: unsigned (no code signing / notarization at launch)
- Workflow: `.github/workflows/release.yml`
- Artifact names:
  - `LifeStudio-0.1.0-windows-x64-setup.exe`
  - `LifeStudio-0.1.0-windows-x64.msi`
  - `LifeStudio-0.1.0-macos-universal.dmg`
  - `SHA256SUMS.txt` (combined), `latest.json` (published to the `update-feed` branch)

Record for each candidate:

| Field | Value |
| --- | --- |
| Commit | `c62ae57c1345d93307df1060f309a2e11f7e18b0` (`Rebrand to LifeStudio`) |
| Build date | 2027-01-02 (build run started 2027-01-01 16:56 UTC, completed 2027-01-02 02:40 UTC; release published 2027-01-02 02:43:59 UTC) |
| Windows SHA-256 (exe / msi) | `bd1093815d4874c6afbe2951a1c8419c036b8a07915a6fe3874186c9d1d0122b` / `e291d27c3547170319323ecad30f50755027959d8113158ff347c39c1c3d8eb2` |
| macOS SHA-256 (dmg) | `080f06c7f06e1f14f6f8cf7be026b7a60f76eab5591edf9ae4d82304a185952d` |
| License product configured? | Yes — Gumroad product ID `o5ODooMqubZOQuKcTHTiZA==`, permalink `lifestudio`, URL `https://builtbyjo.gumroad.com/l/lifestudio`; published 2027-01-02 with `licenseKey` block, 5 attached files, 11 covers, square thumbnail, `$29` one-time |
| Update feed URL configured? | Auto-derived default: `https://raw.githubusercontent.com/univrzz4789-stack/lifestudio/update-feed/latest.json` (live) |
| CI workflow run URL | Build: https://github.com/univrzz4789-stack/lifestudio/actions/runs/53169335954 (attempt 2 success); update-feed: https://github.com/univrzz4789-stack/lifestudio/actions/runs/53237512807 |
| GitHub release | https://github.com/univrzz4789-stack/lifestudio/releases/tag/v0.1.0 (published 2027-01-02) |

### Superseded pre-rebrand run (historical reference only)

- Manual `workflow_dispatch` run
  [53086963677](https://github.com/univrzz4789-stack/planner-2027/actions/runs/53086963677)
  at commit `0638212` passed Windows NSIS/MSI and macOS universal DMG smoke tests using the
  old 2027 Planner identity (`com.quietledger.planner`, old brand names/filenames).
- Tagged release run
  [53163623365](https://github.com/univrzz4789-stack/planner-2027/actions/runs/53163623365)
  at `de5f776` produced the old-brand draft release `506649513` and tag `v0.1.0`.
- On 2027-01-01 the old draft release and tag were deleted, the repository was renamed to
  `lifestudio`, the product/Gumroad identifiers were rebound to LifeStudio, and the
  LifeStudio rebrand was re-tagged as `v0.1.0` for fresh artifacts.

## Automated gates — completed locally (Linux)

Run from `/root/lock-in` on 2026-12-31 / 2027-01-01 (pre-rebrand) and re-run after the
LifeStudio rebrand; outputs below are the LifeStudio re-runs:

- `npm run lint` — clean.
- `npm run build` — TypeScript + Vite production build clean.
- `phase1.mjs` — **161 checks, ALL PASS** (license/gate/backup/reminders/PWA/cache,
  including desktop-reminder simulation and license gate). LifeStudio rebrand re-run:
  output `/tmp/opencode/qa/phase1-lifestudio.txt`.
- `pages-align.mjs` — 9 viewports × 10 pages: equal gutters, flush shell edges, no
  horizontal overflow, all non-Settings desktop pages fit the viewport. ALL PASS.
  LifeStudio rebrand re-run: output `/tmp/opencode/qa/pages-align-lifestudio.txt`.
- `desktop-audit.mjs` — 4 window sizes × 10 pages:
  - `1320×880` / `1366×768` / `1440×900`: every non-Settings page fits the viewport
    exactly (`scrollHeight === innerHeight`), Settings scrolls naturally, sidebar fits
    without scrolling, no horizontal card overflow, no clipped controls.
  - `980×660` (Tauri minimum): no horizontal overflow, sidebar fits exactly
    (`610/610`), cards stay within the window, no clipped controls. Pages use the
    compact stacked layout below 1180px and scroll vertically by design.
  - Result: DESKTOP AUDIT ALL PASS. LifeStudio rebrand re-run: output
    `/tmp/opencode/qa/desktop-audit-lifestudio.txt`.
- `calendar-sync.mjs` — Calendar ↔ Plan task/habit sync, month navigation,
  persistence, light theme, mobile, no overflow/console errors; passed with the QA clock
  pinned to `2026-12-31`. LifeStudio rebrand re-run: output
  `/tmp/opencode/qa/calendar-sync-lifestudio.txt`.
- `pwa.mjs` — LifeStudio manifest name/short_name, icons, shortcuts, service worker cache
  `lifestudio-v5`, offline reload/navigation, theme/glass boot script, no console errors.
  ALL PASS. Output `/tmp/opencode/qa/pwa-lifestudio.txt`.
- `cargo check` (in `src-tauri`) — clean.
- Tauri debug build with single-instance plugin — `npx tauri build --debug --no-bundle
  --ci --config '{"build":{"beforeBuildCommand":""}}'` succeeded after running
  `npm run build` separately. (The CLI's own `beforeBuildCommand` spawn hit an
  environment-level `Function not implemented (os error 38)`; this does not affect the
  normal CI command on real runners, which still uses `beforeBuildCommand`.)
- Packaged shell run under Xvfb (`1440×950`, WebKitGTK 2.52.6) — built debug binary
  launched with embedded assets (no dev server), created the `1320×880` window, and
  rendered the Life Dashboard with fonts/icons/glass styling; screenshot at
  `/tmp/opencode/tauri-wait.png`. Single-instance under a D-Bus session: second launch
  exited `0` quickly and the first process stayed alive (the callback focuses the existing
  window). Without a D-Bus session on Linux the plugin logs a warning and launches
  normally; Windows/macOS use native single-instance mechanisms.
- `.github/workflows/release.yml` — parsed successfully with YAML parser; jobs/needs/triggers
  verified (`meta`, `desktop` Windows+macOS matrix, `publish` draft release on tags,
  `update-feed` on release-published).
- Script checks — `make-checksums.mjs` (combined `SHA256SUMS.txt`), `make-update-feed.mjs`
  (desktop-only download URLs, `releasedAt`, Gumroad fallback), `bash -n
  scripts/ci-smoke-macos.sh`, `node --check` on both scripts.
- Offline PWA audit — production preview registers `lifestudio-v5`, precaches all built
  assets (re-verified after rebrand), serves reload + navigation offline, loads local
  Fraunces/Manrope faces, and makes no external requests on launch.
- Tauri shell check — with mocked `__TAURI_INTERNALS__`, the app loads without
  registering a service worker; packaged builds skip the PWA cache.
- Asset/CSP audit — fonts, icons, and CSS are local; built HTML/CSS reference no external
  fonts or CDNs; `tauri.conf.json` CSP allows self + inline styles + data/blob images +
  Gumroad/feed HTTPS + Tauri IPC; `capabilities/default.json` grants core, opener,
  dialog, fs write-text-file, and notification.
- Brand cleanup — app shell, icons, desktop/mobile icon sets, docs, PWA manifest/service
  worker, Tauri metadata, tray strings, storage keys, backup filename, notification tags,
  and CI scripts now use LifeStudio. The only remaining old-brand token outside the
  historical session log is the deliberate service-worker cleanup filter for old
  `planner-2027-*` caches.

Note: local checks verify the web bundle, layout, Rust compilation, and a Linux headless
packaged-shell run. They do not replace running the installers on real Windows/macOS
systems.

## CI smoke tests — LifeStudio run passed (2027-01-02)

- Tagged run [53169335954](https://github.com/univrzz4789-stack/lifestudio/actions/runs/53169335954)
  at `c62ae57` (`v0.1.0`) completed **success** on attempt 2:
  - Attempt 1: the Windows job succeeded, but the macOS job was cancelled before any
    step ran (GitHub-hosted macOS runner allocation issue). `rerun-failed-jobs`
    (attempt 2) ran macOS successfully.
  - **Desktop (windows)** — built NSIS setup (4,997,668 bytes) + MSI (6,369,280 bytes);
    silently installed both, verified launch and single-instance handoff for each, and
    uninstalled both (`Windows installer smoke test PASS`); artifact
    `desktop-windows` (11,029,370-byte zip) downloaded and checksum-verified locally.
  - **Desktop (macos)** — built universal DMG (9,558,683 bytes); mounted the DMG,
    confirmed bundle identifier `com.lifestudio.app`, version `0.1.0`, minimum system
    version `11.0`, icon, `Architectures: x86_64 arm64`, launch and single-instance
    handoff (`macOS DMG smoke test PASS`); artifact `desktop-macos` (9,511,004-byte zip)
    downloaded and checksum-verified locally.
  - Both build jobs passed `Check release configuration` with the Gumroad repo Variables
    configured (no `License gate off` warning) and logged the auto-derived update-feed URL
    `https://raw.githubusercontent.com/univrzz4789-stack/lifestudio/update-feed/latest.json`,
    so the released installers are gated builds.
  - **Draft release** — created release `507161413` with 5 assets (three installers,
    combined `SHA256SUMS.txt`, `latest.json`); all assets downloaded and verified against
    `SHA256SUMS.txt`. Release published 2027-01-02T02:43:59Z; public download URLs were
    re-downloaded and their SHA-256 hashes match the local artifacts.
  - **Publish update feed** — release-published run
    [53237512807](https://github.com/univrzz4789-stack/lifestudio/actions/runs/53237512807)
    succeeded: tag/version verification passed, `latest.json` was pushed to the orphan
    `update-feed` branch, and
    `https://raw.githubusercontent.com/univrzz4789-stack/lifestudio/update-feed/latest.json`
    matches the release's `latest.json` (version `0.1.0`, `releasedAt` `2027-01-02`,
    platform download URLs point at the `v0.1.0` release assets).
  - Gumroad: the three installers, combined `SHA256SUMS.txt`, and
    `LifeStudio-Start-Here.pdf` were uploaded to product `o5ODooMqubZOQuKcTHTiZA==`,
    attached, re-downloaded from Gumroad signed URLs, and matched byte-for-byte by
    SHA-256; the product was published at `$29` with 11 covers and a square thumbnail.
- The pre-rebrand manual run (old 2027 Planner identity, old artifact names, old bundle id)
  also passed on GitHub-hosted Windows/macOS runners, but was an ungated test build and is
  superseded by the LifeStudio release above. Those old artifacts must not be distributed.

`.github/workflows/release.yml` runs these checks after each desktop build:

- **Windows** (`scripts/ci-smoke-windows.ps1`) — silently installs the NSIS per-user
  installer and MSI, locates the installed app under `LifeStudio`, launches it, checks it
  stays running, launches a second copy and verifies it hands off and exits while the
  first stays alive, uninstalls both, and verifies removal.
- **macOS** (`scripts/ci-smoke-macos.sh`) — mounts the universal DMG, checks bundle
  identifier `com.lifestudio.app`, version `0.1.0`, minimum system version `11.0`, icon
  presence, and `lipo` architectures (arm64 + x86_64), launches the app, checks the
  single-instance handoff, and cleans up.

These cover packaging mechanics, installer/uninstaller behavior, bundle metadata, and
process-level single-instance handoff. They do **not** click through the GUI or verify
SmartScreen/Gatekeeper dialogs, notification permission/toasts, tray clicks, native save
dialogs, or real Gumroad keys.

## Zero-cost follow-up checks — completed (2027-01-02)

- **Missing-credentials release guard exercised at runtime.** A temporary public throwaway
  repo (`univrzz4789-stack/lifestudio-guard-path-test`) with no Actions Variables was
  pushed with `main` and tag `v0.1.0` at `c62ae57`. Tagged run `53243684211`:
  - `Version` succeeded; **Desktop (macos)** and **Desktop (windows)** both failed at
    step 8 **Check release configuration** with the `License gate off` annotation and
    `Set VITE_GUMROAD_PRODUCT_ID or VITE_GUMROAD_PRODUCT_PERMALINK (repo Variables) before
    tagging a release.` after `npm ci` and `npm run lint` passed.
  - Build, stage, checksum, smoke-test, and upload steps were skipped; `Draft release`
    and `Publish update feed` were skipped; **0 releases and 0 Actions artifacts** were
    created.
  - The temporary repo was deleted and verified 404 afterwards (so its run URL is no
    longer public). Local log: `/tmp/opencode/guard-path-test.log`. The configured success
    side remains run `53169335954` above; the real repo, its tag, and its Actions Variables
    were not modified.
- **Live Gumroad/feed preflight checks.** `OPTIONS` and `POST` to
  `https://api.gumroad.com/v2/licenses/verify` accept the packaged-app origin
  (`access-control-allow-origin: *`), an invalid key returns Gumroad's 404 product-specific
  message, the raw update feed returns `access-control-allow-origin: *`, and
  `tauri.conf.json` CSP `connect-src` allows HTTPS + IPC. These confirm transport reachability
  only, not a real-key activation.
- **Gumroad Support setting check (API-limited).** Authenticated `GET /v2/user` and
  `GET /v2/products/o5ODooMqubZOQuKcTHTiZA==` expose no `support_email` or support-contact
  field; the product has `custom_receipt: null` and no `custom_fields`, and the account
  login email exists (value deliberately not recorded in this public repo). Per Gumroad
  Help [Supporting your customers](https://gumroad.com/help/article/352-supporting-your-customers),
  receipt replies route to **Settings → Support → Email** and fall back to the account login
  email when blank; product-specific support emails are also supported. The dashboard field
  itself cannot be read through the API, so the owner still needs to confirm whether the
  fallback inbox is acceptable or set a dedicated alias. The user-facing wording remains
  the generic "reply to your Gumroad receipt email" (no dedicated inbox/SLA claimed), so
  `START_HERE.md` and the shipped PDF are unchanged.
- **Real-key Playwright script + live run passed.** `scripts/verify-live-license.mjs`
  reads `LIFESTUDIO_LICENSE_KEY` from the environment (never hardcoded or printed; masked
  output only), runs the configured web frontend with a simulated Tauri flag against the
  live Gumroad API, and covers invalid-key rejection, activation, increment flags/uses
  count, settings display, planner-edit persistence, 13-day offline grace, 15-day lockout,
  online recovery, two-tap deactivation preserving planner data, and optional refunded-key
  rejection. Results on 2027-01-02:
  - Dry run without a key against a configured build (real product values): live
    invalid-key rejection passed and the live-key section **skipped cleanly with exit 0**
    (`/tmp/opencode/live-license-dryrun.log`).
  - **Real test-purchase key run against the live Gumroad product: ALL PASS**
    (`/tmp/opencode/live-license-real.log`). Activation succeeded with
    `increment_uses_count=true`; Settings showed Licensed/masked key/buyer email; manual
    rechecks sent `increment_uses_count=false` and did **not** increment `uses`; a planner
    edit persisted and the license key was absent from planner data; 13 days offline stayed
    active, 15 days offline locked with the grace-expiry message, and reconnecting unlocked
    with `increment_uses_count=false`; two-tap deactivation cleared activation while
    preserving planner data. The key was passed only via env, masked in output, never
    written to the repo; the optional refunded-key check was skipped (no refunded test
    key). This verifies the live frontend license flow, not the packaged Windows/macOS GUI.
  - The same script flow also previously passed against a local mock-endpoint harness
    (`/tmp/opencode/live-license-mocktest3.log`); that harness result is not a live-key
    result.
- **Tester packet created.** [`TESTER_PACKET.md`](TESTER_PACKET.md) covers download URLs and
  SHA-256 checksums, environment/evidence fields, SmartScreen/Gatekeeper steps, real test
  key acquisition/privacy (creator test purchase or 100%-off fallback; never owner's card),
  the Windows/macOS run sheet, cloud-VM rules (record actual environment), and the optional
  live-license script.

## Manual gates — still unverified (real Windows/macOS environment required)

Status: **not yet run** — no real Windows/macOS environment (physical hardware or cloud VM)
has been used yet. The Gumroad product and GitHub release were published with these manual
GUI/runtime checks explicitly recorded as pending. Mark each as Pass / Fail with notes in
[`TESTER_PACKET.md`](TESTER_PACKET.md). Test the **installed release build**, not
`npm run dev`, on a real Windows or macOS system, and record whether it was physical
hardware or a cloud VM.

### A. Install, launch, and remove

- [ ] Windows: run `LifeStudio-0.1.0-windows-x64-setup.exe` as a normal user (no admin
      prompt expected because NSIS installs per-user), complete install, launch from Start
      menu; confirm app icon, product name **LifeStudio**, and version `0.1.0` in
      Settings → About & updates.
- [ ] Windows: repeat on a clean user profile or with no prior app data (fresh WebView2
      data) and confirm the sample planner seeds. On a PC without WebView2, confirm the
      embedded bootstrapper installs it (online) or shows a clear error (offline).
- [ ] Windows: repeat install/uninstall with the `.msi`; confirm uninstall removes the app.
- [ ] macOS: open `LifeStudio-0.1.0-macos-universal.dmg`, drag to Applications,
      first-launch via right-click → Open (or Privacy & Security → Open Anyway), confirm
      icon/name/version and macOS 11+ minimum.
- [ ] macOS: test on Apple Silicon (and Intel if available) — DMG is universal.
- [ ] Launch a second copy while the app is running (Windows Start menu / macOS Finder):
      the existing window comes to the front; no second window, tray/Dock icon, or
      duplicate reminder schedule appears.
- [ ] Resize to minimum `980×660`: sidebar fits without scrolling; pages stack and
      scroll naturally; no horizontal scrollbar; every page remains usable.
- [ ] Resize to default `1320×880`: all non-Settings pages fit one screen; Settings
      scrolls; sidebar lines up with the page.
- [ ] Window minimize / maximize / restore; close button; reopen from taskbar/Dock.
- [ ] Uninstall via Windows Settings / move macOS app to Trash; confirm app launches
      cleanly after reinstall (and note whether local data persisted).

### B. Offline, assets, and CSP

- [ ] Disconnect networking, launch the app, and visit every page: fonts, icons,
      backdrop, and glass styling load; no blank page or missing asset errors.
- [ ] Add a custom backdrop photo, restart offline, confirm it persists.
- [ ] Confirm no service worker/PWA cache prompt appears in the desktop app.
- [ ] If devtools/console is available in a debug build, confirm no CSP violations.

### C. License gate (needs real Gumroad product values)

- [ ] Launch with `VITE_GUMROAD_PRODUCT_ID`/permalink configured: activation screen
      appears on first launch.
- [ ] Invalid key shows a clear mismatch error; empty key submit is disabled.
- [ ] Real purchase key activates successfully against Gumroad; app opens to the
      planner; settings shows masked key, email, last check, and "Licensed".
- [ ] While the license gate is locked, create/refresh the app and confirm no reminder
      notifications fire and the native queue is cleared.
- [ ] Restart app while online: stays activated; re-check does not increment uses count
      unexpectedly.
- [ ] Quit, disconnect network, relaunch: remains usable offline inside the 14-day grace
      period.
- [ ] Settings → License → **Check now** succeeds online and reports failures clearly.
- [ ] Settings → License → **Deactivate this device** (two taps) returns to activation
      screen but keeps planner data.
- [ ] Backup export JSON does not contain the license key.
- [ ] `VITE_GUMROAD_PRODUCT_URL` opens the product/library link in the system browser
      (not inside the app webview).

### D. Updates

- [ ] With `VITE_UPDATE_FEED_URL` pointing to the release feed (default:
      `https://raw.githubusercontent.com/<owner>/<repo>/update-feed/latest.json`),
      Settings → About & updates shows the current version.
- [ ] **Check for updates** with same/older feed version reports up to date.
- [ ] With a feed advertising a newer version, notes and a platform-matched download
      link (or Gumroad fallback) appear.
- [ ] Clicking the download link opens the system browser; offline check fails cleanly
      without breaking the app.

### E. Native backup and links

- [ ] Settings → Your data → **Download backup** opens the native save dialog.
- [ ] Canceling the dialog leaves data untouched; saving writes a JSON file
      (`lifestudio-backup-YYYY-MM-DD.json`).
- [ ] **Import backup** loads a valid backup and replaces local data after confirmation
      behavior; malformed JSON shows an error and does not corrupt data.
- [ ] Backup/restore round-trip preserves tasks, habits, goals, trackers, journal,
      reflections, reminders, profile, and appearance/backdrop.

### F. Desktop reminders and tray

- [ ] Settings → Reminders → **Send test** triggers an OS notification (permission
      dialog appears once if needed; denial shows clear blocked copy).
- [ ] Create a one-time reminder 2 minutes ahead, enable it, confirm "upcoming alerts
      scheduled" count.
- [ ] Minimize the window, wait for the alert: OS toast/notification appears.
- [ ] Close the window with the close button: app hides to system tray; scheduled alert
      still fires; tray menu **Open LifeStudio** / left-click reopens the window.
- [ ] Tray menu **Quit** stops the app; scheduled alert does not fire while quit (relaunch
      catches up per 30-minute rule).
- [ ] Restart the app: enabled reminders and their schedules persist.
- [ ] Check Windows Focus Assist/Do Not Disturb and macOS Focus behavior is documented,
      not treated as an app bug.
- [ ] Android/iOS packaged reminder scheduling is out of scope for this release; Settings
      copy still explains the limitation.

### G. Release pipeline and assets

- [x] Repo renamed public to GitHub: https://github.com/univrzz4789-stack/lifestudio.
- [x] Actions Variables set for LifeStudio Gumroad product ID/permalink and product URL
      (`VITE_UPDATE_FEED_URL` optional; auto-derived when unset).
- [x] LifeStudio tagged workflow run succeeds for Windows and macOS artifacts, including
      both CI smoke tests (run 53169335954 attempt 2: Windows first attempt, macOS rerun).
- [x] Tagged build fails clearly if no Gumroad product ID/permalink is configured (and
      succeeds once configured) — verified 2027-01-02: configured success path in tagged
      run 53169335954; unconfigured failure path exercised in temporary throwaway repo run
      53243684211 (no Actions Variables): both Desktop jobs failed at `Check release
      configuration` with the `License gate off` annotation, publish jobs were skipped, and
      0 releases/artifacts were created; temporary repo deleted afterwards.
- [x] Tagged build creates a draft release with the three LifeStudio installers,
      `SHA256SUMS.txt`, and `latest.json`.
- [x] Publishing the draft release runs `update-feed`, verifies tag matches
      `package.json`, and publishes `latest.json` to the orphan `update-feed` branch.
- [x] `latest.json` is fetchable at the default `VITE_UPDATE_FEED_URL` and installer
      filenames match the download-link logic in `scripts/make-update-feed.mjs`.
- [x] Start Here/install guide published with the product, including unsigned install
      warnings (SmartScreen / Gatekeeper) and tray/reminder behavior.
- [x] Gumroad product live at `$29` lifetime with downloads attached and listing copy/
      screenshots from `/root/screenshots` (`docs/GUMROAD_LISTING.md`): published
      2027-01-02 at https://builtbyjo.gumroad.com/l/lifestudio with 5 byte-verified files,
      11 covers, square thumbnail, and `licenseKey` rich-content block.

## Sign-off

- Tester / date: Not yet — no real Windows/macOS tester or cloud VM used as of 2027-01-02;
  packet ready at [`TESTER_PACKET.md`](TESTER_PACKET.md)
- Windows result: CI packaging smoke test PASS (2027-01-02); real Windows GUI/install/
  SmartScreen/reminder/tray/license gates pending
- macOS result: CI packaging smoke test PASS (2027-01-02); real macOS GUI/install/
  Gatekeeper/reminder/tray/license gates pending
- Automated follow-up: missing-variables guard failure path PASS in temporary repo run
  53243684211 (repo deleted afterwards); live invalid-key preflight PASS without a key;
  real test-purchase-key Playwright run against live Gumroad ALL PASS (activation,
  recheck uses count, 13-day grace, 15-day lockout, recovery, deactivation; not a packaged
  Windows/macOS GUI run).
- CI workflow runs (Windows / macOS / publish+feed):
  - Build: https://github.com/univrzz4789-stack/lifestudio/actions/runs/53169335954
    (attempt 2 success — Desktop windows, Desktop macos, Draft release)
  - Update feed: https://github.com/univrzz4789-stack/lifestudio/actions/runs/53237512807
    (success)
- Known issues accepted for launch: unsigned/not-notarized installers (SmartScreen /
  Gatekeeper warnings documented); real Windows/macOS GUI and packaged-app purchase-key
  activation/offline-grace/update-click-through gates still pending (live frontend
  license flow passed with a real test-purchase key via Playwright); Gumroad Support email
  setting is not exposed by the API (receipt replies fall back to the account login email
  when blank per Gumroad Help article 352 — owner to confirm fallback inbox or set a
  dedicated alias), and support wording remains the generic Gumroad receipt-reply wording
  with no dedicated inbox/SLA; Android/iOS packaging and native reminders, phone↔laptop
  sync, external calendar sync, and dynamic year rollover deferred; GitHub Actions Node 20
  deprecation notices and the Tauri warning that bundle id `com.lifestudio.app` ends with
  `.app` are non-blocking (identifier kept stable to avoid changing app identity/data
  paths).
- Release tag / workflow run: `v0.1.0` at
  `c62ae57c1345d93307df1060f309a2e11f7e18b0`; build run 53169335954 (attempt 2);
  update-feed run 53237512807; release
  https://github.com/univrzz4789-stack/lifestudio/releases/tag/v0.1.0
- Live Gumroad listing: https://builtbyjo.gumroad.com/l/lifestudio
