# 2027 Planner — Start Here

A calm, local-first planner and tracker for 2027. Everything you plan stays on your
computer: no account, no cloud sync, and no calendar access.

> **Draft for the desktop release.** Final support wording and Gumroad links should be
> confirmed before publishing this as the Start Here PDF.

The **v0.1.0 release** ships the Windows and macOS desktop apps. Android and iOS apps
are planned for later releases, and the same license key will unlock them when they
arrive.

## 1. Install

### Windows 10 / 11 (64-bit)

1. Download the Windows installer from your Gumroad receipt/library:
   `2027-Planner-<version>-windows-x64-setup.exe` (or the `.msi` if you prefer).
2. Run the installer. Because the app is not code-signed yet, Windows SmartScreen may
   show **"Windows protected your PC"**. Click **More info → Run anyway**, then finish
   the installer. The installer includes the WebView2 bootstrapper and may need an
   internet connection on a PC that doesn't already have WebView2.
3. Launch **2027 Planner** from the Start menu.

The default installer installs for the current Windows user, so it does not need an
administrator password.

### macOS 11 Big Sur or later (Apple Silicon and Intel)

1. Download `2027-Planner-<version>-macos-universal.dmg`.
2. Open the DMG and drag **2027 Planner** into **Applications**.
3. The first time, right-click **2027 Planner** in Applications and choose **Open**, or
   go to **System Settings → Privacy & Security** and click **Open Anyway**. The app is
   not notarized yet, so macOS asks for this confirmation once.
4. Open the app from Applications (or Spotlight).

### One copy at a time

If you launch **2027 Planner** again while it is running, the existing window comes back
to the front instead of starting a second copy. This keeps reminder schedules and your
planner data in one place.

## 2. Activate your license

If you bought a packaged release that includes licensing, the first launch asks for a
**License key**.

1. Paste the key from your Gumroad receipt into the **License key** field and click
   **Activate license**.
2. Keep the device online for that first check. After activation the app works offline;
   it re-checks quietly when online and allows up to **14 days offline** between checks.
3. To move to another computer, use **Settings → License → Deactivate this device**
   (click twice to confirm), then activate on the new computer. Deactivating keeps your
   planner data on the old computer and does not delete your planner.

Your license key is stored separately from your planner data. It is never included in
backup exports.

## 3. Find your way around

The sidebar has ten sections:

- **Life Dashboard** — a one-screen read on your plans, routines, goals, and trackers
  over the last 14 days and the year so far. This is the landing page.
- **Today** — today's intention, day score, tasks, habits, and the next three reminder
  alerts in **Up next**.
- **Plan** — pick a day in the week rail and add, complete, or delete tasks and log that
  day's habits.
- **Calendar** — a month view of the same Plan tasks and habits. Add, complete, or delete
  tasks and log habits here, and they update in Plan too (and vice versa).
- **Goals** — the few things that matter, with a why, a progress slider, and averages.
- **Habits** — weekly habit grid, schedules, and streaks over scheduled days.
- **Trackers** — daily counts against a target (water, focus minutes, steps, and anything
  you add).
- **Reflect** — evening reflection, journal entries, your past entries, and a 7-day
  reflection/journal rhythm.
- **Insights** — chart, goal momentum, and summary figures.
- **Settings** — profile, appearance and backdrop, reminders, license, backups, and
  about/updates.

A fresh install includes a full sample planner so every page has something to show.
To start with your own clean planner, open **Settings → Your data → Start over** and
choose **Start blank** (click twice to confirm). **Restore sample data** brings the
example planner back.

## 4. Backups and moving computers

- **Settings → Your data → Download backup** saves a JSON backup of your planner. In
  the desktop app this opens the native save dialog.
- **Import backup** loads a backup file onto this computer and replaces the local copy.
- Backups include tasks, goals, habits, trackers, journal entries, reflections, profile,
  settings, and reminders. They do **not** include your license key.
- Export a backup before uninstalling or moving to a new computer.

Your planner lives in the app's local webview storage, which is managed by Windows or
macOS rather than a folder you edit by hand. Use **Download backup** to keep a portable
copy; simply copying an app-data folder is not a supported way to move or restore your
planner.

## 5. Desktop reminders

Reminders are built for the Windows and macOS desktop apps.

1. Open **Settings → Reminders**.
2. Create a reminder (title, optional message, time, repeat rule, and heads-up leads),
   or edit the sample **Sleep** reminder.
3. Use **Send test** to check that your computer shows notifications for the app, then
   switch the reminder on.
4. When you close the window, the app stays in the **system tray** (macOS menu bar) so
   reminders can keep firing. Use the tray icon menu to reopen the window or choose
   **Quit**. **Quit** stops reminder delivery. On macOS, **⌘Q** also quits the app.

If you don't see a notification:

- check that notifications are allowed for **2027 Planner** in your OS settings;
- check that Do Not Disturb / Focus / notification summary is not hiding it;
- make sure the app is still in the system tray (you chose **Quit** from the tray menu
  to stop the app completely);
- use **Send test** in Settings → Reminders to confirm permission and delivery.

The browser/PWA version only fires reminders while its tab stays open. Android and iOS
apps are planned for later releases; their native reminder scheduling is not part of the
v0.1.0 desktop release.

## 6. Updates

Open **Settings → About & updates** and click **Check for updates** while online. If a
newer version is available, the app shows its notes and a download link for your
platform (or the Gumroad library link as a fallback). Install the new version over the
old one; your planner data stays in place.

## 7. Privacy

- Your planner data lives in local app storage on this computer. Nothing is uploaded.
- The app does not connect to your calendar, contacts, or email.
- Network requests happen only for:
  - license activation/periodic re-checks (Gumroad);
  - checking for updates when you click **Check for updates**.
- Backdrop photos you add are resized on-device and stored locally in your planner data.

## 8. Uninstall

Export a backup first if you might want your planner data later.

- **Windows:** Settings → Apps → Installed apps → **2027 Planner** → Uninstall.
- **macOS:** quit the app, then move **2027 Planner** from Applications to the Trash.

Planner data is stored in the app's local webview storage; uninstalling the app may not
remove it immediately. Keep your exported backup safe.

## 9. If something goes wrong

- **License error:** check that the key matches your Gumroad receipt, that this device is
  online for the first activation, and that the purchase is not refunded or disputed. If
  you have been offline for more than 14 days, reconnect and open the app.
- **Update check fails:** confirm you are online and that the release feed is reachable.
  The app keeps working offline either way.
- **Wrong window size or clipped content:** resize the window wider (the default
  `1320×880` fits every page on one screen; the minimum `980×660` switches to a compact
  stacked layout with normal page scrolling) and report the window size with your issue.
- **Need help:** reply to your Gumroad receipt email with your app version (shown in
  **Settings → About & updates**) and a short description of what happened.
