import type { PlannerData } from '@/types';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isString = (value: unknown): value is string => typeof value === 'string';
const isBoolean = (value: unknown): value is boolean => typeof value === 'boolean';
const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const hasStrings = (value: Record<string, unknown>, keys: string[]): boolean =>
  keys.every((key) => isString(value[key]));

/**
 * Strict guard for anything entering the store from outside: backup files and synced rows.
 * Validates the nested shape so a malformed file is rejected instead of crashing a page.
 */
export function isPlannerShape(value: unknown): value is PlannerData {
  if (!isRecord(value)) return false;
  const { profile, settings, meta, tasks, goals, habits, trackers, journal, reflections } = value;

  if (!isRecord(profile) || !isString(profile.name) || !isString(profile.tagline) || !isNumber(profile.year)) {
    return false;
  }
  if (
    !isRecord(settings) ||
    (settings.mode !== 'dark' && settings.mode !== 'light') ||
    !isBoolean(settings.clearGlass) ||
    !isBoolean(settings.focusMode) ||
    (settings.background !== undefined && !isRecord(settings.background))
  ) {
    return false;
  }
  if (!isRecord(meta) || !isString(meta.updatedAt) || !isBoolean(meta.seeded)) return false;

  if (
    !Array.isArray(tasks) ||
    !tasks.every(
      (task) =>
        isRecord(task) &&
        isBoolean(task.done) &&
        hasStrings(task, ['id', 'title', 'date', 'time', 'completedAt', 'createdAt']),
    )
  ) {
    return false;
  }
  if (
    !Array.isArray(goals) ||
    !goals.every(
      (goal) => isRecord(goal) && isNumber(goal.progress) && hasStrings(goal, ['id', 'title', 'why', 'createdAt']),
    )
  ) {
    return false;
  }
  if (
    !Array.isArray(habits) ||
    !habits.every(
      (habit) =>
        isRecord(habit) &&
        hasStrings(habit, ['id', 'name', 'createdAt']) &&
        Array.isArray(habit.days) &&
        habit.days.every((day) => Number.isInteger(day) && (day as number) >= 0 && (day as number) <= 6) &&
        isRecord(habit.log) &&
        Object.values(habit.log).every(isBoolean),
    )
  ) {
    return false;
  }
  if (
    !Array.isArray(trackers) ||
    !trackers.every(
      (tracker) =>
        isRecord(tracker) &&
        isNumber(tracker.target) &&
        tracker.target > 0 &&
        isRecord(tracker.logs) &&
        Object.values(tracker.logs).every(isNumber) &&
        hasStrings(tracker, ['id', 'name', 'unit', 'createdAt']),
    )
  ) {
    return false;
  }
  if (
    !Array.isArray(journal) ||
    !journal.every((entry) => isRecord(entry) && hasStrings(entry, ['id', 'title', 'body', 'date', 'createdAt']))
  ) {
    return false;
  }
  if (
    !Array.isArray(reflections) ||
    !reflections.every((entry) => isRecord(entry) && hasStrings(entry, ['date', 'wins', 'lessons', 'next']))
  ) {
    return false;
  }
  return true;
}
