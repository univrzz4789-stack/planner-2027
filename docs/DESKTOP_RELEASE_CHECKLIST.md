# Desktop release verification checklist

Use this checklist to gate the first Windows/macOS desktop release (`v0.1.0`). Automated
checks ran on Linux in this workspace; the release workflow's first manual run also passed
real-OS installer smoke tests on GitHub-hosted Windows/macOS runners (2027-01-01).
Physical Windows/macOS GUI checks still need a human/tester against the workflow artifacts.

## Release candidate identity

- Repository: https://github.com/univrzz4789-stack/planner-2027
- Version: `0.1.0` (`package.json` → also injected into the app and Tauri bundle)
- Bundle identifier: `com.quietledger.planner`
- Tauri window: default `1320×880`, minimum `980×660`
- Desktop bundle settings:
  - macOS minimum system version `11.0` (universal Apple Silicon + Intel DMG)
  - Windows NSIS per-user install (`currentUser`), WebView2 `embedBootstrapper`
  - Single-instance handoff (second launch focuses the existing window)
  - Reminder delivery paused/queue cleared while the license gate locks the app
- Builds: unsigned (no code signing / notarization at launch)
- Workflow: `.github/workflows/release.yml`
- Artifact names:
  - `2027-Planner-0.1.0-windows-x64-setup.exe`
  - `2027-Planner-0.1.0-windows-x64.msi`
  - `2027-Planner-0.1.0-macos-universal.dmg`
  - `SHA256SUMS.txt` (combined), `latest.json` (published to the `update-feed` branch)

Record for each candidate:

| Field | Value |
| --- | --- |
| Commit | `0638212` (first CI-tested `main`; docs added after the run) |
| Build date | 2027-01-01 |
| Windows SHA-256 (exe / msi) | exe `11158604ba0ce1e258ea151d7e7edf6ae3ea8419385e43e0ae169da845d8e301`<br>msi `a10e6f98bf409f176fe1fd857a8f5f23f6e2019e0cfd8d47240a81424512c47e` |
| macOS SHA-256 (dmg) | `e4d3178c7ea3d649741adfc53836c3ab848e19f2de9d60ca5018ca9ea0f4e146` |
| License product configured? | No — manual run produced ungated test artifacts (Gumroad Variables unset) |
| Update feed URL configured? | Auto-derived default: `https://raw.githubusercontent.com/univrzz4789-stack/planner-2027/update-feed/latest.json` |
| CI workflow run URL | https://github.com/univrzz4789-stack/planner-2027/actions/runs/53086963677 |

## Automated gates — completed locally (Linux)

Run from `/root/lock-in` on 2026-12-31 / 2027-01-01 and passed unless noted:

- `npm run lint` — clean.
- `npm run build` — TypeScript + Vite production build clean.
- `phase1.mjs` — **161 checks, ALL PASS** (license/gate/backup/reminders/PWA/cache,
  including desktop-reminder simulation and license gate). Output:
  `/tmp/opencode/qa/phase1-desktop-features.txt`.
- `pages-align.mjs` — 9 viewports × 10 pages: equal gutters, flush shell edges, no
  horizontal overflow, all non-Settings desktop pages fit the viewport. ALL PASS.
- `desktop-audit.mjs` — 4 window sizes × 10 pages:
  - `1320×880` / `1366×768` / `1440×900`: every non-Settings page fits the viewport
    exactly (`scrollHeight === innerHeight`), Settings scrolls naturally, sidebar fits
    without scrolling, no horizontal card overflow, no clipped controls.
  - `980×660` (Tauri minimum): no horizontal overflow, sidebar fits exactly
    (`610/610`), cards stay within the window, no clipped controls. Pages use the
    compact stacked layout below 1180px and scroll vertically by design.
  - Result: DESKTOP AUDIT ALL PASS. Output:
    `/tmp/opencode/qa/desktop-audit-desktop-features.txt`.
- `calendar-sync.mjs` — passed on 2026-12-31 and passed again on 2027-01-01 after
  re-pinning the QA script's clock to `2026-12-31` with Playwright (`page.clock.install`)
  so the December-2026 seed expectations stay deterministic (Calendar ↔ Plan task/habit
  sync, month navigation, persistence, light theme, mobile, no overflow/console errors).
  App Calendar/Plan sync code was not changed. Output:
  `/tmp/opencode/qa/calendar-sync-jan.txt`.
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
- Offline PWA audit (before these changes, still applicable) — production preview registers
  `planner-2027-v4`, precaches all 18 built assets (28 cache entries), serves reload +
  navigation offline, loads local Fraunces/Manrope faces, and makes no external requests on
  launch.
- Tauri shell check — with mocked `__TAURI_INTERNALS__`, the app loads without
  registering a service worker; packaged builds skip the PWA cache.
- Asset/CSP audit — fonts, icons, and CSS are local; built HTML/CSS reference no external
  fonts or CDNs; `tauri.conf.json` CSP allows self + inline styles + data/blob images +
  Gumroad/feed HTTPS + Tauri IPC; `capabilities/default.json` grants core, opener,
  dialog, fs write-text-file, and notification.

Note: local checks verify the web bundle, layout, Rust compilation, and a Linux headless
packaged-shell run. They do not replace running the installers on real Windows/macOS
systems.

## CI smoke tests — passed on GitHub-hosted runners (2027-01-01)

The first manual `workflow_dispatch` run,
[53086963677](https://github.com/univrzz4789-stack/planner-2027/actions/runs/53086963677),
completed **success** at commit `0638212`:

- **Desktop (windows)** — success (04:13:55–04:19:38 UTC). Built the NSIS setup and MSI
  (version resource `0.1.0`), installed both silently to
  `C:\Users\runneradmin\AppData\Local\2027 Planner`, verified launch and second-instance
  handoff for each, uninstalled both, and reported `Windows installer smoke test PASS`.
  Artifact `desktop-windows` (10.7 MB) contains the `.exe`, `.msi`, and
  `SHA256SUMS-windows.txt`.
- **Desktop (macos)** — success (04:13:55–04:22:01 UTC). Built the universal DMG (8.3 MB),
  mounted it, found `2027 Planner.app`, confirmed `Architectures: x86_64 arm64` plus bundle
  metadata, verified launch and single-instance handoff, and reported
  `macOS DMG smoke test PASS`. Artifact `desktop-macos` (8.2 MB) contains the `.dmg` and
  `SHA256SUMS-macos.txt`.
- Both jobs emitted the expected `License gate off` warning because the Gumroad Actions
  Variables are unset; these workflow artifacts are **ungated test builds, not for
  distribution**. `Draft release` and `Publish update feed` were skipped because this was
  a `workflow_dispatch` run, not a tag push or published release.
- The uploaded checksum files were verified against the downloaded artifacts (all OK;
  hashes recorded in the candidate table above).

`.github/workflows/release.yml` runs these checks after each desktop build:

- **Windows** (`scripts/ci-smoke-windows.ps1`) — silently installs the NSIS per-user
  installer and MSI, locates the installed app, launches it, checks it stays running,
  launches a second copy and verifies it hands off and exits while the first stays alive,
  uninstalls both, and verifies removal.
- **macOS** (`scripts/ci-smoke-macos.sh`) — mounts the universal DMG, checks bundle
  identifier `com.quietledger.planner`, version `0.1.0`, minimum system version `11.0`,
  icon presence, and `lipo` architectures (arm64 + x86_64), launches the app, checks the
  single-instance handoff, and cleans up.

These cover packaging mechanics, installer/uninstaller behavior, bundle metadata, and
process-level single-instance handoff. They do **not** click through the GUI or verify
SmartScreen/Gatekeeper dialogs, notification permission/toasts, tray clicks, native save
dialogs, or real Gumroad keys. Tagged publish/update-feed jobs have not run yet because the
Gumroad build variables and `v0.1.0` tag are still pending.

## Manual gates — required before publishing a release

Mark each as Pass / Fail with notes. Test the **installed release build**, not `npm run
dev`, on real Windows and macOS hardware.

### A. Install, launch, and remove

- [ ] Windows: run `...setup.exe` as a normal user (no admin prompt expected because NSIS
      installs per-user), complete install, launch from Start menu; confirm app icon,
      product name **2027 Planner**, and version `0.1.0` in Settings → About & updates.
- [ ] Windows: repeat on a clean user profile or with no prior app data (fresh WebView2
      data) and confirm the sample planner seeds. On a PC without WebView2, confirm the
      embedded bootstrapper installs it (online) or shows a clear error (offline).
- [ ] Windows: repeat install/uninstall with the `.msi`; confirm uninstall removes the app.
- [ ] macOS: open the DMG, drag to Applications, first-launch via right-click → Open (or
      Privacy & Security → Open Anyway), confirm icon/name/version and macOS 11+ minimum.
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
- [ ] Canceling the dialog leaves data untouched; saving writes a JSON file.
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
      still fires; tray menu **Open 2027 Planner** / left-click reopens the window.
- [ ] Tray menu **Quit** stops the app; scheduled alert does not fire while quit (relaunch
      catches up per 30-minute rule).
- [ ] Restart the app: enabled reminders and their schedules persist.
- [ ] Check Windows Focus Assist/Do Not Disturb and macOS Focus behavior is documented,
      not treated as an app bug.
- [ ] Android/iOS packaged reminder scheduling is out of scope for this release; Settings
      copy still explains the limitation.

### G. Release pipeline and assets

- [x] Repo pushed public to GitHub: https://github.com/univrzz4789-stack/planner-2027.
- [ ] Actions Variables set for Gumroad product ID/permalink and product URL
      (`VITE_UPDATE_FEED_URL` optional; auto-derived when unset).
- [x] Manual `workflow_dispatch` succeeds for Windows and macOS artifacts, including both
      CI smoke tests (run
      [53086963677](https://github.com/univrzz4789-stack/planner-2027/actions/runs/53086963677)).
- [ ] Tagged build fails clearly if no Gumroad product ID/permalink is configured (and
      succeeds once configured).
- [ ] Tagged build creates a draft release with the three installers, `SHA256SUMS.txt`,
      and `latest.json`.
- [ ] Publishing the draft release runs `update-feed`, verifies tag matches
      `package.json`, and publishes `latest.json` to the orphan `update-feed` branch.
- [ ] `latest.json` is fetchable at the default `VITE_UPDATE_FEED_URL` and installer
      filenames match the download-link logic in `scripts/make-update-feed.mjs`.
- [ ] Start Here/install guide published with the product, including unsigned install
      warnings (SmartScreen / Gatekeeper) and tray/reminder behavior.
- [ ] Gumroad product live at `$29` lifetime with downloads attached and listing copy/
      screenshots from `/root/screenshots` (`docs/GUMROAD_LISTING.md`).

## Sign-off

- Tester / date:
- Windows result:
- macOS result:
- CI workflow runs (Windows / macOS / publish+feed):
- Known issues accepted for launch:
- Release tag / workflow run:
