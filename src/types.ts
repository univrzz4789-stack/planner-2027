export interface Profile {
  name: string;
  tagline: string;
  year: number;
}

export interface Task {
  id: string;
  title: string;
  date: string; // yyyy-MM-dd
  time: string; // HH:mm or ''
  done: boolean;
  completedAt: string; // ISO or ''
  createdAt: string;
}

export interface Goal {
  id: string;
  title: string;
  why: string;
  progress: number; // 0-100
  createdAt: string;
}

export interface Habit {
  id: string;
  name: string;
  days: number[]; // 0 Sun .. 6 Sat
  log: Record<string, boolean>; // yyyy-MM-dd -> true
  createdAt: string;
}

export interface Tracker {
  id: string;
  name: string;
  unit: string;
  target: number;
  logs: Record<string, number>; // yyyy-MM-dd -> value
  createdAt: string;
}

export interface JournalEntry {
  id: string;
  title: string;
  body: string;
  date: string;
  createdAt: string;
}

export interface DayReflection {
  date: string;
  wins: string;
  lessons: string;
  next: string;
}

export type ReminderRepeat = 'daily' | 'weekdays' | 'weekends' | 'custom' | 'monthly' | 'once';

export interface Reminder {
  id: string;
  title: string;
  /** Optional custom notification body; '' uses a sensible default. */
  message: string;
  /** Local wall-clock time, HH:mm (24-hour). */
  time: string;
  repeat: ReminderRepeat;
  /** 0 Sun .. 6 Sat — used when repeat is 'custom'. */
  days: number[];
  /** yyyy-MM-dd — used when repeat is 'once'. */
  date: string;
  /** 1–31 — used when repeat is 'monthly'; short months clamp to their last day. */
  dayOfMonth: number;
  /** Minutes before the reminder time to alert; 0 means at the time. Sorted descending. */
  leadMinutes: number[];
  enabled: boolean;
  createdAt: string;
}

export type ThemeMode = 'dark' | 'light';

export type SceneId = 'dusk' | 'mist' | 'tide' | 'grove' | 'ember' | 'rose';
export type BackgroundKind = 'preset' | 'custom' | 'image';

export interface ScenePalette {
  base: string;
  glowA: string;
  glowB: string;
}

export interface BackgroundSettings {
  kind: BackgroundKind;
  scene: SceneId;
  /** Data URL for an uploaded backdrop photo, or '' when none is set. */
  image: string;
  /** 0–90: how heavily the current theme's veil calms the photo for readability. */
  veil: number;
  customDark: ScenePalette;
  customLight: ScenePalette;
}

export interface PlannerSettings {
  mode: ThemeMode;
  clearGlass: boolean;
  focusMode: boolean;
  background: BackgroundSettings;
}

export interface PlannerMeta {
  updatedAt: string;
  seeded: boolean;
}

export interface PlannerData {
  profile: Profile;
  settings: PlannerSettings;
  tasks: Task[];
  goals: Goal[];
  habits: Habit[];
  trackers: Tracker[];
  journal: JournalEntry[];
  reflections: DayReflection[];
  reminders: Reminder[];
  meta: PlannerMeta;
}

