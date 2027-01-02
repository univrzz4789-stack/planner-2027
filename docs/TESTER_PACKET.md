# LifeStudio v0.1.0 — tester packet

Status (2027-01-02): **manual Windows/macOS GUI and packaged-app gates are still pending.**
The live frontend license flow has passed with a real test-purchase key via Playwright
(see section 6), but the installed desktop app still needs the manual checks below.
The GitHub-hosted CI smoke tests only install/launch/uninstall the packages and check
bundle metadata; they do not replace these checks. No physical or cloud Windows/macOS
tester has run this packet yet.

Use this packet on a **real Windows 10/11 or macOS 11+ environment** — physical hardware
or a genuine Windows/macOS cloud VM. Record which one you used. Do not mark a cloud VM run
as physical hardware, and do not substitute Linux/Wine/emulators.

The detailed Pass/Fail checklist lives in
[`DESKTOP_RELEASE_CHECKLIST.md`](DESKTOP_RELEASE_CHECKLIST.md) (sections A–G). This packet
tells you what to download, how to test the real license flow, and what evidence to send
back.

## 1. What to collect

Record this environment table with every run:

| Field | Value |
| --- | --- |
| OS + build | e.g. Windows 11 24H2 (26100) / macOS 15.2 |
| Environment | Physical PC / physical Mac / cloud VM (provider + instance type) |
| Architecture | Windows x64 / macOS Apple Silicon / macOS Intel |
| Clean profile / fresh VM? | Yes/No (note any prior LifeStudio install or app data) |
| WebView2 installed before install? | Yes/No/Unknown (Windows) |
| Display / scale | e.g. 1920×1080 @ 100%, 1440×900 |
| Installer source | GitHub release / Gumroad library (file name) |
| Tester + date (UTC) | Name/handle; timestamp |
| Result | PASS / FAIL per check (include notes) |

Privacy and safety:

- **Never** send, commit, screenshot, or paste the real license key, buyer/account email,
  or a full backup that contains personal data. Use a test purchase address or crop/blur
  account details in screenshots.
- Use a fresh test profile or throwaway cloud VM where possible. Do not use a personal
  account email in public issues or commits.
- A Gumroad **creator test purchase** (while logged in to the creator account) needs no
  payment method and is not charged; a **100%-off discount code** is the fallback. Never
  pay for your own product with a credit card. References:
  [Testing a purchase](https://gumroad.com/help/article/62-testing-a-purchase),
  [License keys](https://gumroad.com/help/article/76-license-keys).
- Product: https://builtbyjo.gumroad.com/l/lifestudio (`$29` lifetime, product ID
  `o5ODooMqubZOQuKcTHTiZA==`, permalink `lifestudio`).

## 2. Downloads and checksums

Download with a **browser** on the test machine so the OS sees a normal browser-downloaded
file (Windows Mark-of-the-Web / macOS quarantine). The GitHub release assets are the same
artifacts attached to Gumroad.

| File | Download | Bytes | SHA-256 |
| --- | --- | ---: | --- |
| Windows installer | https://github.com/univrzz4789-stack/lifestudio/releases/download/v0.1.0/LifeStudio-0.1.0-windows-x64-setup.exe | 4,997,668 | `bd1093815d4874c6afbe2951a1c8419c036b8a07915a6fe3874186c9d1d0122b` |
| Windows MSI | https://github.com/univrzz4789-stack/lifestudio/releases/download/v0.1.0/LifeStudio-0.1.0-windows-x64.msi | 6,369,280 | `e291d27c3547170319323ecad30f50755027959d8113158ff347c39c1c3d8eb2` |
| macOS universal DMG | https://github.com/univrzz4789-stack/lifestudio/releases/download/v0.1.0/LifeStudio-0.1.0-macos-universal.dmg | 9,558,683 | `080f06c7f06e1f14f6f8cf7be026b7a60f76eab5591edf9ae4d82304a185952d` |
| Checksums | https://github.com/univrzz4789-stack/lifestudio/releases/download/v0.1.0/SHA256SUMS.txt | 385 | `b2903bf0286eadde5006221bae72dd216c4b084699c21b5f21bf2971a01e807e` |

Verify before installing:

- **Windows PowerShell:** `Get-FileHash .\LifeStudio-0.1.0-windows-x64-setup.exe -Algorithm SHA256`
  (repeat for the MSI).
- **macOS Terminal:** `shasum -a 256 ~/Downloads/LifeStudio-0.1.0-macos-universal.dmg`

Record the actual hash if it does not match; do not install a mismatched file.

## 3. Test license key

You need one **real** Gumroad license key for this product:

- Preferred: the owner creates one through Gumroad's logged-in creator test purchase (no
  payment method, no charge) and sends it privately. Fallback: create one via a 100%-off
  discount code.
- A key from an actual paid order also works, but never use the owner's own card to test.
- The public invalid-key probe has already been verified separately; the manual gate here
  is that a **real** key activates, persists, checks, goes offline, and deactivates.

The Gumroad API does not expose the **Settings → Support** email setting. Per
[Supporting your customers](https://gumroad.com/help/article/352-supporting-your-customers),
receipt replies go to the configured Support email and fall back to the account login email
when blank. The listing copy only says "reply to your Gumroad receipt email" and makes no
dedicated-inbox/SLA claim. The owner still needs to confirm in the Gumroad dashboard whether
the fallback inbox is acceptable or set a dedicated alias.

## 4. Manual run sheet (do on Windows and on macOS)

Mark each item Pass/Fail in
[`DESKTOP_RELEASE_CHECKLIST.md`](DESKTOP_RELEASE_CHECKLIST.md) sections A–F. A compact
order that catches the highest-risk items first:

1. **Install and launch (section A)**
   - Windows: run the `.exe` as a normal user — no admin prompt expected (per-user install);
     confirm SmartScreen appears and **More info → Run anyway** works. Launch from Start
     menu; confirm icon, name **LifeStudio**, and `0.1.0` in **Settings → About & updates**.
     Repeat install/uninstall with the `.msi`. On a clean VM/profile, confirm sample data
     seeds and note whether WebView2 was already present or the embedded bootstrapper ran
     (needs internet if missing).
   - macOS: open the DMG, drag to Applications, first launch via right-click → **Open** (or
     **Privacy & Security → Open Anyway**). Confirm icon/name/version and that it launches
     on the available architecture; record Apple Silicon vs Intel (DMG is universal).
   - Launch a second copy; the existing window should come forward with no duplicate tray/
     Dock icon or reminder schedule. Resize to minimum `980×660` and default `1320×880`;
     check navigation, no horizontal scrollbar, and usable pages. Minimize/maximize/restore,
     close, reopen.
2. **License gate and real key (section C)**
   - First launch shows the activation gate; empty submit is disabled.
   - Enter an obviously fake key: mismatch error appears; key is not stored.
   - Enter the real test key: app unlocks to the planner. **Settings → License** shows
     Licensed, lifetime row, buyer email/test address, masked key (`ABCD…WXYZ`), and last
     check time.
   - **Settings → License → Check now** succeeds online. Restart while online; stays
     activated.
   - Disconnect networking and relaunch: app stays usable offline inside the 14-day grace
     period. (The 13-day/15-day boundary is covered by the automated browser script in
     section 6; manually, just confirm offline relaunch works right after activation.)
   - **Backup export** (Download backup) opens the native save dialog; cancel leaves data
     untouched, saving writes `lifestudio-backup-YYYY-MM-DD.json`. Confirm the exported JSON
     does **not** contain the license key (inspect locally, do not share the file). Import a
     valid backup and reject malformed JSON after confirmation behavior.
   - **Deactivate this device** (two taps) returns to the activation gate, clears the stored
     key, and leaves planner data (tasks/notes/backups) intact. Re-activate with the test key
     if you need the app open for later checks.
   - With the gate locked (before activation or after deactivation), confirm no reminder
     notifications fire; confirm the Gumroad/product link opens the system browser, not an
     in-app webview.
3. **Offline, assets, and CSP (section B)**
   - Disconnect networking, launch, visit every page: fonts/icons/glass backdrop load; no
     blank page. Add a custom backdrop photo, restart offline, confirm it persists.
   - Confirm no PWA/service-worker prompt appears in the desktop app. If a debug build or
     devtools is available, confirm no CSP violations in the console.
4. **Updates (section D)**
   - With the live release feed, **Settings → About & updates** shows version `0.1.0`;
     **Check for updates** reports it is on the latest version.
   - Click the feed/external download or product link and confirm it opens the **system
     browser**. Disconnect networking and check updates: clean error, app keeps working.
   - The "newer version available" branch was covered by automated mocked-feed tests; the
     packaged app's feed URL is compiled in, so a real newer-feed click-through is optional
     unless you have a separate preview build. Record it as not run rather than passing it
     by assumption.
5. **Native reminders, tray, and close-to-tray (section F)**
   - **Settings → Reminders → Send test** triggers an OS notification; the permission
     prompt appears once if needed; denial shows clear blocked copy.
   - Create a one-time reminder 2 minutes ahead, enable it, confirm the upcoming count.
     Minimize the window and wait: OS toast/notification appears.
   - Close the window with the close button: app hides to the system tray/menu bar; the
     scheduled alert still fires; tray **Open LifeStudio** / left-click reopens it.
   - Tray **Quit** stops the app; a scheduled alert does not fire while quit. Restart:
     enabled reminders and schedules persist.
   - Note Windows Focus Assist / macOS Focus or Do Not Disturb if it hides a toast; record
     it, do not treat it as an app bug.
6. **Uninstall / reinstall (section A)**
   - Windows Settings → Apps uninstall `LifeStudio`; macOS move the app to Trash. Reinstall
     and note whether local planner data persisted. Confirm clean launch.

Record any failure with exact steps, OS build, time (UTC), and a non-sensitive screenshot or
log excerpt. Stop and report a failure immediately if the key leaks into a backup, a crash
blocks launch, or activation cannot complete.

## 5. Cloud VM notes

Cloud Windows/macOS VMs are acceptable **if genuinely running that OS**:

- Record the provider and instance type in the environment table; do not label it physical
  hardware. Use an interactive GUI session (e.g. RDP/VNC/console) and test through the real
  desktop, not just a scripted install.
- Download the installer **inside the VM's browser** so SmartScreen/macOS quarantine
  behavior matches a normal download; do not sideload a file in a way that strips
  Mark-of-the-Web and then claim SmartScreen was tested. If a provider image already has
  WebView2, note that the clean-PC bootstrap path was not exercised.
- VM clipboard/file sharing is fine for transferring the private test key and returning
  evidence; never put the key in the public repo, ticket, or shared screenshot.
- If a cloud macOS VM is unavailable, complete Windows on a VM and leave macOS pending
  rather than substituting a non-macOS result.

## 6. Optional automated live-license browser check

[`scripts/verify-live-license.mjs`](../scripts/verify-live-license.mjs) drives the real
frontend license flow in Playwright with a simulated Tauri flag against a configured web
build and the **live Gumroad API**. It checks: invalid-key rejection, real-key activation,
`increment_uses_count=true` on activation and `false` on rechecks, masked settings display,
a real planner edit being persisted, 13-day offline grace, 15-day lockout, online recovery,
two-tap deactivation keeping planner data, and optional refunded-key rejection.

It does **not** replace the packaged desktop GUI/tray/CSP gates, because it runs the web
build in Chromium rather than the installed Tauri app.

Run it only with a build that has the real product values configured (public values already
embedded in the released installers):

```bash
VITE_GUMROAD_PRODUCT_ID='o5ODooMqubZOQuKcTHTiZA==' \
VITE_GUMROAD_PRODUCT_PERMALINK='lifestudio' \
VITE_GUMROAD_PRODUCT_URL='https://builtbyjo.gumroad.com/l/lifestudio' \
VITE_UPDATE_FEED_URL='https://raw.githubusercontent.com/univrzz4789-stack/lifestudio/update-feed/latest.json' \
  ./node_modules/.bin/vite build --outDir /tmp/opencode/live-test-dist

./node_modules/.bin/vite preview --outDir /tmp/opencode/live-test-dist \
  --port 5177 --host 127.0.0.1 --strictPort --bypass-lock
```

In another terminal (set `PLAYWRIGHT_MODULE` to Playwright's `index.mjs` only if Playwright
is not installed in the repo/node path):

```bash
# Preflight only: live invalid-key test; skips live-key checks cleanly with exit 0
PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs \
  node scripts/verify-live-license.mjs

# With a real test-purchase key supplied privately via env (never committed/logged)
LIFESTUDIO_LICENSE_KEY='<real test key>' \
PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs \
  node scripts/verify-live-license.mjs
```

Optional: set `LIFESTUDIO_REFUNDED_KEY` to a refunded/revoked test-purchase key to check
that activation is rejected. The script prints a masked key only and never writes the key
to disk. As of 2027-01-02 the live invalid-key dry run passed, and a real test-purchase
key passed the full live flow against the Gumroad product (activation, rechecks, 13-day
grace, 15-day lockout, recovery, deactivation; optional refunded-key check skipped). That
was the configured web frontend in Chromium with a simulated Tauri flag, **not** the
installed Windows/macOS app; the manual packaged-app gates in this packet are still
pending.

## 7. What to send back

Send privately to the owner:

1. Completed environment table (section 1) and Pass/Fail results for each checklist section
   A–F, with timestamps and notes for any failure.
2. Non-sensitive screenshots for the high-risk gates:
   - Windows SmartScreen prompt and macOS Gatekeeper/first-launch step
   - Installed app on the activation gate (no key/email visible)
   - Settings → License showing Licensed with the key masked (crop/blur email if desired)
   - Backup save dialog and a notification/toast or tray menu (if captured)
3. Any console/CSP error text, crash message, or unexpected behavior. Do not send the
   license key, buyer email, or a full backup file.
4. State explicitly which items were **not** run (e.g. no newer-feed test, macOS arch not
   available, Focus/DND suppressed a toast). Pending/not-run is not a pass.
