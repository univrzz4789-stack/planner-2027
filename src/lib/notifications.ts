import type { Reminder } from '@/types';
import type { ReminderAlert } from '@/lib/reminders';
import { upcomingAlerts } from '@/lib/reminders';
import { detectPlatform, isTauri } from '@/lib/platform';

/**
 * Reminder delivery capability.
 *
 * - desktop: packaged Windows / macOS app — native scheduler runs in Rust and survives
 *   closing the window to the system tray.
 * - web: browser/PWA — alerts fire while the tab is open (Web Notification API).
 * - unsupported: packaged mobile builds for now; Android/iOS scheduling is intentionally
 *   not wired up yet.
 */
export type ReminderCapability = 'desktop' | 'web' | 'unsupported';

export type ReminderPermission = 'granted' | 'denied' | 'default' | 'unsupported';

export function reminderCapability(): ReminderCapability {
  if (isTauri()) {
    const platform = detectPlatform();
    return platform === 'windows' || platform === 'macos' ? 'desktop' : 'unsupported';
  }
  return typeof window !== 'undefined' && 'Notification' in window ? 'web' : 'unsupported';
}

export async function readNotificationPermission(): Promise<ReminderPermission> {
  const capability = reminderCapability();
  if (capability === 'unsupported') return 'unsupported';
  if (capability === 'desktop') {
    try {
      const { isPermissionGranted } = await import('@tauri-apps/plugin-notification');
      return (await isPermissionGranted()) ? 'granted' : 'default';
    } catch {
      return 'unsupported';
    }
  }
  if (typeof Notification === 'undefined') return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  if (Notification.permission === 'denied') return 'denied';
  return 'default';
}

/**
 * Called only from an explicit user action (enabling a reminder, saving a new one, or
 * pressing "Send test"). Never on app launch.
 */
export async function requestNotificationPermission(): Promise<ReminderPermission> {
  const capability = reminderCapability();
  if (capability === 'unsupported') return 'unsupported';
  if (capability === 'desktop') {
    try {
      const { requestPermission } = await import('@tauri-apps/plugin-notification');
      const result = await requestPermission();
      return result === 'granted' ? 'granted' : 'denied';
    } catch {
      return 'denied';
    }
  }
  if (typeof Notification === 'undefined') return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  if (Notification.permission === 'denied') return 'denied';
  try {
    const result = await Notification.requestPermission();
    return result === 'granted' ? 'granted' : 'denied';
  } catch {
    return 'denied';
  }
}

/** Sends an immediate test toast. Requests permission first if needed. */
export async function sendTestReminderNotification(): Promise<{ ok: boolean; message: string }> {
  const capability = reminderCapability();
  if (capability === 'unsupported') {
    return { ok: false, message: 'Notifications are not available in this build on this platform.' };
  }
  const permission = await requestNotificationPermission();
  if (permission !== 'granted') {
    return {
      ok: false,
      message:
        permission === 'denied'
          ? 'Notifications are blocked for 2027 Planner. Allow them in your system or browser settings, then try again.'
          : 'Notification permission was not granted.',
    };
  }
  const title = '2027 Planner';
  const body = 'Test reminder — notifications are working.';
  try {
    if (capability === 'desktop') {
      const { sendNotification } = await import('@tauri-apps/plugin-notification');
      sendNotification({ title, body });
    } else {
      new Notification(title, { body, tag: 'planner-reminder-test' });
    }
    return {
      ok: true,
      message:
        capability === 'desktop'
          ? 'Test sent. If you do not see it, check your system notification settings for 2027 Planner.'
          : 'Test sent. If you do not see it, check your browser site settings for notifications.',
    };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : 'Could not send the test notification.' };
  }
}

/** Browser-only immediate toast for the in-tab scheduler. */
export function showWebReminderNotification(alert: ReminderAlert): boolean {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return false;
  try {
    const notification = new Notification(alert.title, {
      body: alert.body,
      tag: `planner-reminder-${alert.reminderId}`,
    });
    notification.onclick = () => {
      window.focus();
      notification.close();
    };
    return true;
  } catch {
    return false;
  }
}

/** Concrete alert handed to the Rust scheduler for exact-time delivery. */
export interface NativeQueuedAlert {
  id: string;
  reminderId: string;
  title: string;
  body: string;
  /** Unix epoch milliseconds when this toast should fire. */
  alertAt: number;
}

/** How far ahead concrete alerts are handed to the native scheduler. */
export const NATIVE_QUEUE_DAYS = 60;

/**
 * Expands enabled reminders into concrete alert timestamps for the next NATIVE_QUEUE_DAYS.
 * The Rust side only needs to watch the clock and deliver these — all repeat, weekday,
 * monthly-clamp, one-time, and lead-time rules stay in one tested TypeScript module.
 * The desktop scheduler asks for a refresh before the queue runs dry.
 */
export function buildNativeAlertQueue(reminders: Reminder[], now = Date.now(), horizonDays = NATIVE_QUEUE_DAYS): NativeQueuedAlert[] {
  const horizonEnd = now + horizonDays * 24 * 60 * 60 * 1000;
  const alerts: NativeQueuedAlert[] = [];
  // Ask for a generous slice so a long horizon with many reminders still fills completely.
  for (const alert of upcomingAlerts(reminders, now, 10_000)) {
    if (alert.alertAt > horizonEnd) break;
    alerts.push({
      id: `${alert.reminderId}:${alert.startAt}:${alert.leadMinutes}`,
      reminderId: alert.reminderId,
      title: alert.title,
      body: alert.body,
      alertAt: alert.alertAt,
    });
  }
  return alerts;
}

/**
 * Pushes the concrete alert queue to the native Windows/macOS scheduler.
 * Returns the number of scheduled alerts now registered.
 */
export async function syncNativeReminders(reminders: Reminder[]): Promise<number> {
  const alerts = buildNativeAlertQueue(reminders);
  const { invoke } = await import('@tauri-apps/api/core');
  const scheduled = await invoke<number>('sync_reminders', { alerts });
  return typeof scheduled === 'number' ? scheduled : alerts.length;
}
