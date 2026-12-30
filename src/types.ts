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
  meta: PlannerMeta;
}

export type SyncStatus = 'local' | 'signed-out' | 'syncing' | 'synced' | 'error';

export interface SyncState {
  configured: boolean;
  status: SyncStatus;
  email: string;
  lastSyncedAt: string;
  error: string;
}
