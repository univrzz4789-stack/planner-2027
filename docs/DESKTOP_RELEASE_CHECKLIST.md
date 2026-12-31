# Desktop release verification checklist

Use this checklist to gate the first Windows/macOS desktop release (`v0.1.0`). The
automated checks run on Linux in this repo; the manual gates must be completed on real
Windows and macOS machines against the actual workflow artifacts.

## Release candidate identity

- Version: `0.1.0` (`package.json` → also injected into the app and Tauri bundle)
- Bundle identifier: `com.quietledger.planner`
- Tauri window: default `1320×880`, minimum `980×660`
- Builds: unsigned (no code signing / notarization at launch)
- Workflow: `.github/workflows/release.yml`
- Artifact names:
  - `2027-Planner-0.1.0-windows-x64-setup.exe`
  - `2027-Planner-0.1.0-windows-x64.msi`
  - `2027-Planner-0.1.0-macos-universal.dmg`
  - `latest.json` (published to the `update-feed` branch)

Record for each candidate:

| Field | Value |
| --- | --- |
| Commit | |
| Build date | |
| Windows SHA-256 (exe / msi) | |
| macOS SHA-256 (dmg) | |
| License product configured? | |
| Update feed URL configured? | |

## Automated gates — completed locally

All of these were run from `/root/lock-in` on the release candidate commit and passed:

- `npm run lint` — clean.
- `npm run build` — TypeScript + Vite production build clean.
- `pages-align.mjs` — 9 viewports × 10 pages: equal gutters, flush shell edges, no
  horizontal overflow, all non-Settings desktop pages fit the viewport.
- `desktop-audit.mjs` — 4 window sizes × 10 pages:
  - `1320×880` / `1366×768` / `1440×900`: every non-Settings page fits the viewport
    exactly (`scrollHeight === innerHeight`), Settings scrolls naturally, sidebar fits
    without scrolling, no horizontal card overflow, no clipped controls.
  - `980×660` (Tauri minimum): no horizontal overflow, sidebar fits exactly
    (`610/610`), cards stay within the window, no clipped controls. Pages use the
    compact stacked layout below 1180px and scroll vertically by design.
- `calendar-sync.mjs` — Calendar ↔ Plan task/habit sync, month navigation, persistence,
  light theme, 390px mobile, no overflow, no console errors.
- `phase1.mjs` — 161 checks, ALL PASS (license/gate/backup/reminders/PWA/cache).
- `cargo check` + `cargo build` in `src-tauri` — clean debug build on Linux with
  WebKitGTK 2.52.6.
- Offline PWA audit — production preview registers `planner-2027-v4`, precaches all 18
  built assets (plus shell files, 28 cache entries), serves reload + navigation offline,
  loads local Fraunces/Manrope faces, and makes no external requests on launch.
- Tauri shell check — with mocked `__TAURI_INTERNALS__`, the app loads without
  registering a service worker; packaged builds skip the PWA cache.
- Asset/CSP audit — fonts, icons, and CSS are local; built HTML/CSS reference no external
  fonts or CDNs; `tauri.conf.json` CSP allows self + inline styles + data/blob images +
  Gumroad/feed HTTPS + Tauri IPC; `capabilities/default.json` grants core, opener,
  dialog, fs write-text-file, and notification.
- Service worker cache version remains `planner-2027-v4`; injected asset list matches
  `dist/assets` (18/18).

Note: these checks verify the web bundle, layout, and Rust compilation only. They do not
replace running the signed-off installers on real Windows/macOS systems.

## Manual gates — required before publishing a release

Mark each as Pass / Fail with notes. Test the **installed release build**, not `npm run
dev`.

### A. Install, launch, and remove

- [ ] Windows: run `...setup.exe`, complete install, launch from Start menu; confirm
      app icon, product name **2027 Planner**, and version `0.1.0` in Settings → About &
      updates.
- [ ] Windows: repeat on a clean user profile or with no prior app data (fresh WebView2
      data) and confirm the sample planner seeds.
- [ ] macOS: open the DMG, drag to Applications, first-launch via right-click → Open (or
      Privacy & Security → Open Anyway), confirm icon/name/version.
- [ ] macOS: test on Apple Silicon (and Intel if available) — DMG is universal.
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

- [ ] With `VITE_UPDATE_FEED_URL` pointing to the release feed, Settings → About &
      updates shows the current version.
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
      still fires; tray menu can reopen the window.
- [ ] Tray menu **Quit** stops the app; scheduled alert does not fire while quit (relaunch
      catches up per 30-minute rule).
- [ ] Restart the app: enabled reminders and their schedules persist.
- [ ] Check Windows Focus Assist/Do Not Disturb and macOS Focus behavior is documented,
      not treated as an app bug.
- [ ] Android/iOS packaged reminder scheduling is out of scope for this release; Settings
      copy still explains the limitation.

### G. Release pipeline and assets

- [ ] Repo pushed to GitHub; Actions Variables set for Gumroad product ID/permalink/URL
      and update feed URL.
- [ ] Manual `workflow_dispatch` succeeds for Windows and macOS artifacts.
- [ ] `latest.json` generated and fetchable at the configured `VITE_UPDATE_FEED_URL`.
- [ ] Installer filenames match the download-link logic in `scripts/make-update-feed.mjs`.
- [ ] Start Here/install guide published with the product, including unsigned install
      warnings (SmartScreen / Gatekeeper) and tray/reminder behavior.
- [ ] Gumroad product live at `$29` lifetime with downloads attached and listing copy/
      screenshots from `/root/screenshots`.

## Sign-off

- Tester / date:
- Windows result:
- macOS result:
- Known issues accepted for launch:
- Release tag / workflow run:
