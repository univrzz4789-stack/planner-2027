import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { PlannerData, PlannerSettings } from '@/types';
import { seedData, blankData } from '@/lib/seed';
import { ensureBackground } from '@/lib/backdrop';
import { normalizeReminders } from '@/lib/reminders';

/** Keep only the current settings fields; strips legacy flags from older saves. */
function normalizeSettings(settings: PlannerSettings): PlannerSettings {
  const { mode, clearGlass, background } = settings;
  return { mode, clearGlass, background: ensureBackground(background) };
}

interface PlannerStore {
  data: PlannerData;
  mutate: (recipe: (draft: PlannerData) => void) => void;
  replaceData: (data: PlannerData) => void;
  startBlank: () => void;
  restoreSample: () => void;
}

export const usePlannerStore = create<PlannerStore>()(
  persist(
    (set) => ({
      data: seedData(),
      mutate: (recipe) =>
        set((state) => {
          const draft = structuredClone(state.data);
          recipe(draft);
          draft.meta.updatedAt = new Date().toISOString();
          return { data: draft };
        }),
      replaceData: (data) =>
        set({
          data: {
            ...data,
            settings: normalizeSettings(data.settings),
            reminders: normalizeReminders(data.reminders),
          },
        }),
      startBlank: () => set({ data: blankData() }),
      restoreSample: () => set({ data: seedData() }),
    }),
    {
      name: 'planner-2027-v1',
      // v2: default glass switched to clear. v3: customizable backdrop settings.
      // v4: local reminders (old planners get an empty list, never sample reminders).
      version: 4,
      migrate: (persisted, version) => {
        const state = persisted as { data?: PlannerData };
        if (state?.data) {
          if (state.data.settings) {
            if (version < 2) state.data.settings.clearGlass = true;
            state.data.settings = normalizeSettings(state.data.settings);
          }
          state.data.reminders = normalizeReminders(state.data.reminders);
        }
        return state as unknown as PlannerStore;
      },
      // Normalizes hydrated data too, so older saved planners never lack a backdrop or reminders list.
      merge: (persisted, current) => {
        const saved = persisted as Partial<PlannerStore> | undefined;
        if (saved?.data) {
          if (saved.data.settings) {
            saved.data.settings = normalizeSettings(saved.data.settings);
          }
          saved.data.reminders = normalizeReminders(saved.data.reminders);
        }
        return { ...current, ...saved } as PlannerStore;
      },
      partialize: (state) => ({ data: state.data }),
    },
  ),
);

export function todayScore(data: PlannerData, today: string, weekday: number): number {
  const parts: number[] = [];
  const tasks = data.tasks.filter((t) => t.date === today);
  if (tasks.length > 0) parts.push(tasks.filter((t) => t.done).length / tasks.length);
  const habits = data.habits.filter((h) => h.days.includes(weekday));
  if (habits.length > 0) parts.push(habits.filter((h) => h.log[today]).length / habits.length);
  if (data.trackers.length > 0) {
    parts.push(data.trackers.filter((t) => (t.logs[today] ?? 0) > 0).length / data.trackers.length);
  }
  if (parts.length === 0) return 0;
  return Math.round((parts.reduce((a, b) => a + b, 0) / parts.length) * 100);
}

export function habitStreak(log: Record<string, boolean>, days: number[], today: string): number {
  let streak = 0;
  const cursor = new Date(`${today}T12:00:00`);
  // Step backwards over scheduled days only; today counts only if already logged
  // is handled by the caller checking the streak from the last scheduled day.
  for (let i = 0; i < 366; i += 1) {
    const iso = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`;
    if (days.includes(cursor.getDay())) {
      if (log[iso]) streak += 1;
      else if (i === 0) {
        // today not yet logged does not break the streak
      } else break;
    }
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}
