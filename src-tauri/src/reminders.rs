//! Desktop reminder delivery for Windows and macOS.
//!
//! The web layer expands repeating reminders into concrete timestamps and calls
//! `sync_reminders`. This module keeps that queue, watches the clock on a background
//! thread, and posts OS notifications even while the window is hidden in the tray.
//!
//! Catch-up rule: after the machine sleeps or the app is stuck, several alerts may be
//! due at once. Only the single latest missed alert is shown, never a burst.

use std::sync::Mutex;
use std::thread;
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use serde::{Deserialize, Serialize};
use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Emitter, Manager, Runtime, State, WindowEvent};
use tauri_plugin_notification::NotificationExt;

/// Matches `CATCH_UP_WINDOW_MS` in `src/lib/reminders.ts`.
const CATCH_UP_WINDOW_MS: i64 = 30 * 60 * 1000;
/// A check gap longer than this means timers were suspended (sleep, hibernate, stall).
const WAKE_GAP_MS: i64 = 90 * 1000;
const TICK: Duration = Duration::from_secs(5);
const REFRESH_AHEAD_MS: i64 = 14 * 24 * 60 * 60 * 1000;
const REFRESH_THROTTLE_MS: i64 = 6 * 60 * 60 * 1000;
const MAX_QUEUE: usize = 50_000;
const REFRESH_EVENT: &str = "reminders://refresh";

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct QueuedAlert {
    pub id: String,
    pub reminder_id: String,
    pub title: String,
    pub body: String,
    /// Unix epoch milliseconds.
    pub alert_at: i64,
}

#[derive(Default)]
struct SchedulerInner {
    alerts: Vec<QueuedAlert>,
    last_check_ms: Option<i64>,
    initialized: bool,
    last_refresh_emit_ms: Option<i64>,
}

#[derive(Default)]
pub struct ReminderScheduler {
    inner: Mutex<SchedulerInner>,
}

impl ReminderScheduler {
    fn lock(&self) -> std::sync::MutexGuard<'_, SchedulerInner> {
        self.inner.lock().unwrap_or_else(|poisoned| poisoned.into_inner())
    }
}

fn now_ms() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as i64)
        .unwrap_or(0)
}

/// Replaces the pending native alert queue. Called by the frontend whenever reminders change.
#[tauri::command]
pub fn sync_reminders(
    state: State<'_, ReminderScheduler>,
    alerts: Vec<QueuedAlert>,
) -> Result<usize, String> {
    let mut queue: Vec<QueuedAlert> = alerts
        .into_iter()
        .filter(|alert| alert.alert_at > 0 && !alert.title.trim().is_empty())
        .collect();
    queue.sort_by_key(|alert| alert.alert_at);
    queue.truncate(MAX_QUEUE);
    let count = queue.len();

    let now = now_ms();
    let mut inner = state.lock();
    inner.alerts = queue;
    if !inner.initialized {
        inner.initialized = true;
        // First sync of this process: look back over the catch-up window so a reminder
        // missed just before launch still shows once (collapsed to the latest alert).
        inner.last_check_ms = Some(now - CATCH_UP_WINDOW_MS);
        inner.last_refresh_emit_ms = None;
    }
    Ok(count)
}

pub fn show_main_window<R: Runtime>(app: &AppHandle<R>) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.show();
        let _ = window.unminimize();
        let _ = window.set_focus();
    }
}

#[cfg(desktop)]
fn build_tray<R: Runtime>(app: &AppHandle<R>) -> tauri::Result<()> {
    let open_item = MenuItem::with_id(app, "open", "Open 2027 Planner", true, None::<&str>)?;
    let quit_item = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&open_item, &quit_item])?;

    let mut builder = TrayIconBuilder::with_id("planner-tray")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .tooltip("2027 Planner")
        .on_menu_event(|app, event| match event.id().as_ref() {
            "open" => show_main_window(app),
            "quit" => app.exit(0),
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                show_main_window(tray.app_handle());
            }
        });

    if let Some(icon) = app.default_window_icon() {
        builder = builder.icon(icon.clone());
    }

    builder.build(app)?;
    Ok(())
}

fn deliver<R: Runtime>(app: &AppHandle<R>, alert: &QueuedAlert) {
    let _ = app
        .notification()
        .builder()
        .title(&alert.title)
        .body(&alert.body)
        .show();
}

fn maybe_request_refresh<R: Runtime>(app: &AppHandle<R>, inner: &mut SchedulerInner, now: i64) {
    let needs_refresh = match inner.alerts.last() {
        Some(last) => last.alert_at - now < REFRESH_AHEAD_MS,
        None => true,
    };
    if !needs_refresh {
        return;
    }
    let due = match inner.last_refresh_emit_ms {
        Some(last) => now - last > REFRESH_THROTTLE_MS,
        None => true,
    };
    if !due {
        return;
    }
    inner.last_refresh_emit_ms = Some(now);
    let _ = app.emit(REFRESH_EVENT, ());
}

fn tick<R: Runtime>(app: &AppHandle<R>) {
    let Some(state) = app.try_state::<ReminderScheduler>() else {
        return;
    };
    let now = now_ms();
    let mut inner = state.lock();
    if !inner.initialized {
        return;
    }
    let previous = inner.last_check_ms.unwrap_or(now);
    if now <= previous {
        // Clock moved backwards or we are within the same millisecond; wait.
        if now < previous {
            inner.last_check_ms = Some(now);
        }
        return;
    }

    let gap = now - previous;
    let scan_start = previous.max(now - CATCH_UP_WINDOW_MS);
    let mut due: Vec<QueuedAlert> = inner
        .alerts
        .iter()
        .filter(|alert| alert.alert_at > scan_start && alert.alert_at <= now)
        .cloned()
        .collect();
    inner.last_check_ms = Some(now);

    if !due.is_empty() {
        // After sleep or a long stall, collapse missed alerts down to the latest one.
        if gap > WAKE_GAP_MS && due.len() > 1 {
            due.sort_by_key(|alert| alert.alert_at);
            due.drain(..due.len() - 1);
        } else {
            due.sort_by_key(|alert| alert.alert_at);
        }
        for alert in &due {
            deliver(app, alert);
        }
    }

    maybe_request_refresh(app, &mut inner, now);
}

fn start_scheduler<R: Runtime>(app: AppHandle<R>) {
    thread::spawn(move || loop {
        tick(&app);
        thread::sleep(TICK);
    });
}

/// Registers scheduler state and the `sync_reminders` command (desktop only).
pub fn configure<R: Runtime>(builder: tauri::Builder<R>) -> tauri::Builder<R> {
    builder
        .manage(ReminderScheduler::default())
        .invoke_handler(tauri::generate_handler![sync_reminders])
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                // Closing the window hides it to the tray so reminders keep running.
                api.prevent_close();
                let _ = window.hide();
            }
        })
}

/// Creates the tray icon and starts the background scheduler.
pub fn setup<R: Runtime>(app: &AppHandle<R>) -> tauri::Result<()> {
    build_tray(app)?;
    start_scheduler(app.clone());
    Ok(())
}
