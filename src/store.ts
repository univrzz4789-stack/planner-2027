import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { PlannerData, SyncState } from '@/types';
import { seedData, blankData } from '@/lib/seed';
import { ensureBackground } from '@/lib/backdrop';

interface PlannerStore {
  data: PlannerData;
  sync: SyncState;
  /** False until this browser's planner is edited or replaced. Lets sync adopt a signed-in account's copy on a fresh device. */
  touched: boolean;
  mutate: (recipe: (draft: PlannerData) => void) => void;
  replaceData: (data: PlannerData) => void;
  setSync: (partial: Partial<SyncState>) => void;
  startBlank: () => void;
  restoreSample: () => void;
}

export const usePlannerStore = create<PlannerStore>()(
  persist(
    (set) => ({
      data: seedData(),
      sync: { configured: false, status: 'local', email: '', lastSyncedAt: '', error: '' },
      touched: false,
      mutate: (recipe) =>
        set((state) => {
          const draft = structuredClone(state.data);
          recipe(draft);
          draft.meta.updatedAt = new Date().toISOString();
          return { data: draft, touched: true };
        }),
      replaceData: (data) =>
        set({
          data: {
            ...data,
            settings: { ...data.settings, background: ensureBackground(data.settings.background) },
          },
          touched: true,
        }),
      setSync: (partial) => set((state) => ({ sync: { ...state.sync, ...partial } })),
      startBlank: () => set({ data: blankData(), touched: true }),
      restoreSample: () => set({ data: seedData(), touched: true }),
    }),
    {
      name: 'planner-2027-v1',
      // v2: default glass switched to clear. v3: customizable backdrop settings.
      version: 3,
      migrate: (persisted, version) => {
        const state = persisted as { data?: PlannerData; touched?: boolean };
        if (state?.data?.settings) {
          if (version < 2) state.data.settings.clearGlass = true;
          state.data.settings.background = ensureBackground(state.data.settings.background);
        }
        return state as unknown as PlannerStore;
      },
      // Normalizes hydrated data too, so older rows pulled from sync or storage never lack a backdrop.
      merge: (persisted, current) => {
        const saved = persisted as Partial<PlannerStore> | undefined;
        if (saved?.data?.settings) {
          saved.data.settings.background = ensureBackground(saved.data.settings.background);
        }
        return { ...current, ...saved } as PlannerStore;
      },
      partialize: (state) => ({ data: state.data, touched: state.touched }),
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
