# Gumroad listing draft — 2027 Planner

> **Draft copy.** Confirm support wording and add the live Gumroad product URL/ID before
> publishing. Pricing follows the existing plan: **$29 one-time, lifetime access**.

## Product name

2027 Planner — a calm, local-first digital planner and tracker (Windows + macOS)

## Short description (Gumroad tagline)

A quiet, offline 2027 planner for your desktop: daily plan, calendar, goals, habits,
trackers, reflection, reminders, and insights in one calm glass workspace. Pay once, own
it for life.

## Long description

**Plan the year without handing your life to another account.**

2027 Planner is a desktop planner and tracker built around one idea: your plans should
stay yours. No sign-in, no cloud sync, no calendar access, and no subscription. Install
it, and everything lives on your computer.

### What's inside

- **Life Dashboard** — a one-screen read on your plans, routines, goals, and trackers
  for the last 14 days and the year so far.
- **Today** — your focus, tasks, habits, day score, and the next reminders in one calm
  view.
- **Plan + Calendar** — a daily plan and a Monday-first month calendar that stay in
  sync. Add, complete, or delete a task in one place and it updates in the other.
- **Goals** — the few things that matter, with a why, a progress slider, and momentum
  over time.
- **Habits** — weekly grid, flexible schedules, and streaks that count scheduled days
  only.
- **Trackers** — daily counts against a target you choose: water, focus minutes, steps,
  or anything you add.
- **Reflect** — a three-line evening reflection plus free journaling and a 7-day rhythm.
- **Insights** — a seven-day chart, goal momentum, and summary figures.
- **Reminders** — local desktop reminders with repeat rules, heads-up leads, and a system
  tray that keeps them running while the window is closed.
- **Backups** — export and import a JSON backup whenever you like.

A full sample planner is included so every page has something to show. Start over with a
blank planner whenever you are ready.

### Works offline, stays local

- No account and no cloud connection required after activation.
- Your planner data lives in local app storage on your computer.
- Network requests happen only for license checks (Gumroad) and when you click
  **Check for updates**.
- Backdrop photos you add are resized on-device and stored locally.

### What you get

- Windows 10 / 11 (64-bit) installer — `.exe` (per-user install, no admin password) and
  `.msi`.
- macOS 11 Big Sur or later universal `.dmg` for Apple Silicon and Intel Macs.
- One license key for first launch, with a 14-day offline grace period.
- Free updates through the in-app **Check for updates** button.
- Lifetime access to the v0.1.0 desktop apps, plus future Android and iOS apps when they
  ship — the same license key will unlock them.

### A note about installation

The v0.1.0 installers are **not code-signed or notarized yet**:

- **Windows:** SmartScreen may say "Windows protected your PC". Click **More info → Run
  anyway**.
- **macOS:** first launch needs right-click → **Open** in Applications, or **System
  Settings → Privacy & Security → Open Anyway**.

The included **Start Here** guide walks through installation, license activation,
backups, reminders, and updates.

### System requirements

- **Windows:** Windows 10 or 11, 64-bit. The installer bundles the WebView2 bootstrapper;
  a PC without WebView2 may need an internet connection for that first install.
- **macOS:** macOS 11 Big Sur or later, Apple Silicon or Intel.
- **Display:** 1320×880 or larger recommended; the window supports a minimum size of
  980×660.

### Questions

**Is this a subscription?** No. $29 once, lifetime access, including future versions.

**Does it sync between my phone and laptop?** Not yet. Planner data stays on the
computer where you enter it; use **Download backup** / **Import backup** to move it.
Phone/laptop sync, external calendar sync, and Android/iOS apps are deferred until after
the desktop launch.

**Does it connect to Google Calendar or Apple Calendar?** No. The in-app Calendar stays
in sync with the in-app Plan; external calendar access is intentionally out of scope.

**Where is my data stored?** In the app's local webview storage on your computer. Export
a JSON backup from **Settings → Your data** before uninstalling or moving computers.

**How do license checks work?** The first activation needs the internet. After that the
app re-checks quietly when online and works offline for up to 14 days between checks.
Deactivating a device keeps your planner data.

**What if I need help?** Reply to your Gumroad receipt email with your app version
(shown in **Settings → About & updates**) and a short description of what happened.

## Screenshot order

Use the refreshed desktop captures in `/root/screenshots/` (also packaged in
`/root/screenshots/planner-laptop-screenshots.zip`). The 1440×950 set is best for the
listing gallery; the 1366×768 set can be used for smaller previews.

1. `planner-1440x950/dashboard.png` — "A calm one-screen read on your year"
2. `planner-1440x950/today.png` — "Today's plan, habits, and reminders"
3. `planner-1440x950/calendar.png` — "A month calendar synced with your daily plan"
4. `planner-1440x950/plan.png` — "Pick a day and shape it"
5. `planner-1440x950/goals.png` — "The few things that matter"
6. `planner-1440x950/habits.png` — "Routines and streaks that count scheduled days"
7. `planner-1440x950/trackers.png` — "Daily counts against your own targets"
8. `planner-1440x950/reflect.png` — "A quiet end to the day"
9. `planner-1440x950/insights.png` — "What the last seven days add up to"
10. `planner-1440x950/settings.png` — "Appearance, reminders, backups, and license"

## Publishing checklist (fill in before going live)

- [ ] Gumroad product created with license keys enabled
- [ ] Product ID / permalink pasted into repo Actions Variables
      (`VITE_GUMROAD_PRODUCT_ID` or `VITE_GUMROAD_PRODUCT_PERMALINK`)
- [ ] Product URL added as `VITE_GUMROAD_PRODUCT_URL`
- [ ] A tester installs the release artifacts on Windows and macOS, activates a real
      license key, sends a test reminder, and confirms tray/close-to-tray behavior
- [ ] Installer files (`.exe`, `.msi`, `.dmg`), `SHA256SUMS.txt`, and the Start Here PDF
      attached to the product
- [ ] `docs/START_HERE.md` support wording and Gumroad links reviewed
- [ ] Price confirmed at **$29 lifetime**
