import { useEffect, useRef } from 'react';
import { create } from 'zustand';
import type { Reminder } from '@/types';
import { dueAlerts } from '@/lib/reminders';
import {
  reminderCapability,
  showWebReminderNotification,
  syncNativeReminders,
} from '@/lib/notifications';

interface ReminderRuntimeState {
  nativeError: string;
  nativeSyncedAt: number;
  nativeActiveCount: number;
  setNativeSynced: (count: number) => void;
  setNativeError: (message: string) => void;
}

export const useReminderRuntimeStore = create<ReminderRuntimeState>()((set) => ({
  nativeError: '',
  nativeSyncedAt: 0,
  nativeActiveCount: 0,
  setNativeSynced: (count) => set({ nativeError: '', nativeSyncedAt: Date.now(), nativeActiveCount: count }),
  setNativeError: (message) => set({ nativeError: message }),
}));

const WEB_TICK_MS = 10_000;
/** Same threshold as the Rust scheduler: a gap this large means the device slept or stalled. */
const WAKE_GAP_MS = 90_000;
const NATIVE_REFRESH_EVENT = 'reminders://refresh';

/**
 * Keeps reminder delivery in step with planner data.
 * - Desktop (Windows/macOS): pushes concrete alerts to the Rust scheduler, which owns
 *   delivery so alerts still fire while the window sits in the tray.
 * - Web: a lightweight in-tab scheduler fires Web Notifications while the tab is open.
 * - Packaged mobile: intentionally idle for now (no Android implementation).
 */
export function useReminderRuntime(reminders: Reminder[], enabled = true): void {
  const remindersRef = useRef(reminders);
  const capability = reminderCapability();

  useEffect(() => {
    remindersRef.current = reminders;
  }, [reminders]);

  // Push whenever planner reminder data changes, and extend the queue when Rust asks.
  useEffect(() => {
    if (capability !== 'desktop') return;
    let disposed = false;
    let unlisten: (() => void) | undefined;

    const push = () => {
      syncNativeReminders(enabled ? remindersRef.current : [])
        .then((count) => {
          if (!disposed) useReminderRuntimeStore.getState().setNativeSynced(count);
        })
        .catch((err) => {
          if (!disposed) {
            useReminderRuntimeStore
              .getState()
              .setNativeError(err instanceof Error ? err.message : 'Could not start the reminder scheduler.');
          }
        });
    };

    push();
    if (!enabled) {
      return () => {
        disposed = true;
      };
    }
    // The native queue covers 60 days; Rust emits this when it gets within 14 days.
    import('@tauri-apps/api/event')
      .then(({ listen }) => listen(NATIVE_REFRESH_EVENT, () => push()))
      .then((fn) => {
        if (disposed) fn();
        else unlisten = fn;
      })
      .catch(() => {
        // Listener setup failing should not block the initial schedule push above.
      });

    return () => {
      disposed = true;
      unlisten?.();
    };
    // `reminders` drives the push; `capability` is stable per build.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [capability, reminders, enabled]);

  useEffect(() => {
    if (capability !== 'web' || !enabled) return;
    let lastTick = Date.now();
    const tick = () => {
      const now = Date.now();
      if (now <= lastTick) {
        if (now < lastTick) lastTick = now;
        return;
      }
      const gap = now - lastTick;
      const due = dueAlerts(remindersRef.current, lastTick, now);
      lastTick = now;
      if (due.length === 0) return;
      if (gap > WAKE_GAP_MS && due.length > 1) {
        // Woke from sleep: only the latest missed alert, never a pile of toasts.
        due.sort((a, b) => a.alertAt - b.alertAt);
        showWebReminderNotification(due[due.length - 1]);
        return;
      }
      for (const alert of due) showWebReminderNotification(alert);
    };
    const timer = window.setInterval(tick, WEB_TICK_MS);
    const onFocus = () => tick();
    const onVisibility = () => {
      if (document.visibilityState === 'visible') tick();
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [capability, enabled]);
}
