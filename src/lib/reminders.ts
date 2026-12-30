import type { Reminder, ReminderRepeat } from '@/types';
import { format } from 'date-fns';
import { makeId } from '@/lib/dates';

/** Preset heads-up choices offered in the editor, in minutes before the reminder time. */
export const REMINDER_PRESET_LEADS = [60, 30, 10, 0] as const;
/** Largest custom heads-up accepted (12 hours). */
export const MAX_CUSTOM_LEAD_MINUTES = 720;
/** After sleep/wake or a throttled timer, a missed alert is still worth showing this long. */
export const CATCH_UP_WINDOW_MS = 30 * 60 * 1000;
/** Repeats are bounded well inside this window (monthly clamping keeps gaps under 32 days). */
const HORIZON_DAYS = 70;

export const REMINDER_REPEATS: { id: ReminderRepeat; label: string }[] = [
  { id: 'daily', label: 'Every day' },
  { id: 'weekdays', label: 'Weekdays (Mon–Fri)' },
  { id: 'weekends', label: 'Weekends (Sat–Sun)' },
  { id: 'custom', label: 'Chosen days' },
  { id: 'monthly', label: 'Monthly' },
  { id: 'once', label: 'One time only' },
];

export const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const WEEKDAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
export const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
/** Display order for chosen-day summaries (Monday first, like the planner week). */
const DISPLAY_DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

export interface ReminderAlert {
  reminderId: string;
  reminderTitle: string;
  /** Notification title, e.g. "Sleep in 1 hour" or "Sleep". */
  title: string;
  body: string;
  /** Epoch ms when the alert should fire. */
  alertAt: number;
  /** Epoch ms of the reminder occurrence the alert belongs to. */
  startAt: number;
  leadMinutes: number;
}

export interface ReminderDraft {
  id: string | null;
  title: string;
  message: string;
  time: string;
  repeat: ReminderRepeat;
  days: number[];
  date: string;
  dayOfMonth: number;
  leadMinutes: number[];
  enabled: boolean;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const pad2 = (value: number) => String(value).padStart(2, '0');

export function isReminderRepeat(value: unknown): value is ReminderRepeat {
  return value === 'daily' || value === 'weekdays' || value === 'weekends' || value === 'custom' || value === 'monthly' || value === 'once';
}

export function localISO(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function isValidISODate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const date = new Date(year, month - 1, day, 12, 0, 0, 0);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

/** Parses "HH:mm" or "H:mm" into a 24-hour clock, or null. */
export function parseReminderTime(value: string): { hours: number; minutes: number } | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return { hours, minutes };
}

/** Stored form is always zero-padded 24-hour HH:mm. */
export function normalizeReminderTime(value: string): string | null {
  const parsed = parseReminderTime(value);
  if (!parsed) return null;
  return `${pad2(parsed.hours)}:${pad2(parsed.minutes)}`;
}

/** Friendly 12-hour clock used in notification copy and previews ("10:00 PM"). */
export function formatReminderClock(time: string): string {
  const parsed = parseReminderTime(time);
  if (!parsed) return time;
  const suffix = parsed.hours >= 12 ? 'PM' : 'AM';
  const hour12 = parsed.hours % 12 || 12;
  return `${hour12}:${pad2(parsed.minutes)} ${suffix}`;
}

/** "1 hour", "1 hour 30 minutes", "30 minutes" — for notification titles. */
export function leadHuman(minutes: number): string {
  if (minutes <= 0) return '';
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  const parts: string[] = [];
  if (hours > 0) parts.push(`${hours} hour${hours === 1 ? '' : 's'}`);
  if (mins > 0) parts.push(`${mins} minute${mins === 1 ? '' : 's'}`);
  return parts.join(' ');
}

/** Compact chip/summary wording: "1 hr", "30 min", "1 hr 30 min". */
export function leadCompact(minutes: number): string {
  if (minutes <= 0) return 'At time';
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  const parts: string[] = [];
  if (hours > 0) parts.push(`${hours} hr`);
  if (mins > 0) parts.push(`${mins} min`);
  return parts.join(' ');
}

export function leadBeforeLabel(minutes: number): string {
  return minutes === 0 ? 'At time' : `${leadHuman(minutes)} before`;
}

export function leadsSummary(leads: number[]): string {
  const sorted = [...new Set(leads.filter((n) => Number.isInteger(n) && n >= 0))].sort((a, b) => b - a);
  if (sorted.length === 0) return 'No alerts selected';
  const positives = sorted.filter((n) => n > 0).map(leadCompact);
  const atTime = sorted.includes(0);
  if (positives.length === 0) return 'At time';
  return `${positives.join(', ')}${atTime ? ', at time' : ' before'}`;
}

export function ordinal(day: number): string {
  const mod100 = day % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${day}th`;
  switch (day % 10) {
    case 1:
      return `${day}st`;
    case 2:
      return `${day}nd`;
    case 3:
      return `${day}rd`;
    default:
      return `${day}th`;
  }
}

export function repeatSummary(reminder: Pick<Reminder, 'repeat' | 'days' | 'date' | 'dayOfMonth'>): string {
  switch (reminder.repeat) {
    case 'daily':
      return 'Every day';
    case 'weekdays':
      return 'Weekdays · Mon–Fri';
    case 'weekends':
      return 'Weekends · Sat & Sun';
    case 'custom': {
      const days = DISPLAY_DAY_ORDER.filter((day) => reminder.days.includes(day));
      if (days.length === 0) return 'No days selected';
      if (days.length === 7) return 'Every day';
      return days.map((day) => WEEKDAY_SHORT[day]).join(', ');
    }
    case 'monthly':
      return `Monthly on the ${ordinal(reminder.dayOfMonth)}`;
    case 'once': {
      if (!isValidISODate(reminder.date)) return 'One time';
      return `Once · ${format(new Date(`${reminder.date}T12:00:00`), 'MMM d, yyyy')}`;
    }
  }
}

function sortLeads(leads: number[]): number[] {
  return [...new Set(leads.filter((n) => Number.isInteger(n) && n >= 0 && n <= MAX_CUSTOM_LEAD_MINUTES))].sort((a, b) => b - a);
}

/** Safely normalizes unknown/persisted reminder data; returns null if it cannot be salvaged. */
export function normalizeReminder(value: unknown, now = new Date()): Reminder | null {
  if (!isRecord(value)) return null;
  const title = typeof value.title === 'string' ? value.title.trim().slice(0, 80) : '';
  if (!title) return null;
  const time = normalizeReminderTime(typeof value.time === 'string' ? value.time : '') ?? '09:00';
  const repeat = isReminderRepeat(value.repeat) ? value.repeat : 'daily';
  const days = Array.isArray(value.days)
    ? [...new Set(value.days.filter((day): day is number => typeof day === 'number' && Number.isInteger(day) && day >= 0 && day <= 6))].sort((a, b) => a - b)
    : [];
  const date = typeof value.date === 'string' && isValidISODate(value.date) ? value.date : localISO(now);
  const rawDay = typeof value.dayOfMonth === 'number' && Number.isFinite(value.dayOfMonth) ? Math.round(value.dayOfMonth) : now.getDate();
  const dayOfMonth = Math.min(31, Math.max(1, rawDay));
  const rawLeads = Array.isArray(value.leadMinutes) ? value.leadMinutes.filter((n): n is number => typeof n === 'number') : [];
  const leads = sortLeads(rawLeads.length > 0 ? rawLeads : [0]);
  const mv = typeof value.message === 'string' ? value.message.trim().slice(0, 200) : '';
  const createdAt = typeof value.createdAt === 'string' && !Number.isNaN(Date.parse(value.createdAt)) ? value.createdAt : now.toISOString();
  const id = typeof value.id === 'string' && value.id.trim() ? value.id.trim() : makeId('reminder');
  return {
    id,
    title,
    message: mv,
    time,
    repeat,
    days,
    date,
    dayOfMonth,
    leadMinutes: leads.length > 0 ? leads : [0],
    enabled: value.enabled === true,
    createdAt,
  };
}

export function normalizeReminders(value: unknown, now = new Date()): Reminder[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const out: Reminder[] = [];
  for (const item of value) {
    const reminder = normalizeReminder(item, now);
    if (!reminder || seen.has(reminder.id)) continue;
    seen.add(reminder.id);
    out.push(reminder);
  }
  return out;
}

function occursOnDate(reminder: Reminder, date: Date): boolean {
  if (reminder.repeat === 'daily') return true;
  if (reminder.repeat === 'weekdays') {
    const day = date.getDay();
    return day >= 1 && day <= 5;
  }
  if (reminder.repeat === 'weekends') {
    const day = date.getDay();
    return day === 0 || day === 6;
  }
  if (reminder.repeat === 'custom') return reminder.days.includes(date.getDay());
  if (reminder.repeat === 'monthly') {
    const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
    return date.getDate() === Math.min(reminder.dayOfMonth, lastDay);
  }
  return localISO(date) === reminder.date;
}

/** Local occurrence timestamp for an ISO date + HH:mm. JS rolls DST gaps forward like a clock would. */
function occurrenceStartMs(isoDate: string, time: { hours: number; minutes: number }): number | null {
  if (!isValidISODate(isoDate)) return null;
  const [year, month, day] = isoDate.split('-').map(Number);
  return new Date(year, month - 1, day, time.hours, time.minutes, 0, 0).getTime();
}

function buildAlert(reminder: Reminder, startAt: number, leadMinutes: number, alertAt: number): ReminderAlert {
  const clock = formatReminderClock(reminder.time);
  const custom = reminder.message.trim();
  const title = leadMinutes === 0 ? reminder.title : `${reminder.title} in ${leadHuman(leadMinutes)}`;
  const body = custom || (leadMinutes === 0 ? `Scheduled for ${clock}.` : `Starts at ${clock}.`);
  return {
    reminderId: reminder.id,
    reminderTitle: reminder.title,
    title,
    body,
    alertAt,
    startAt,
    leadMinutes,
  };
}

function localDayStart(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0, 0);
}

function addLocalDays(date: Date, days: number): Date {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0, 0);
  next.setDate(next.getDate() + days);
  return next;
}

/** Earliest upcoming alert events across enabled reminders (used by "Up next" and per-reminder previews). */
export function upcomingAlerts(reminders: Reminder[], now: number, limit = 3): ReminderAlert[] {
  const alerts: ReminderAlert[] = [];
  for (const reminder of reminders) {
    if (!reminder.enabled) continue;
    const time = parseReminderTime(reminder.time);
    if (!time) continue;
    const leads = reminder.leadMinutes.filter((n) => Number.isInteger(n) && n >= 0);
    if (leads.length === 0) continue;

    const considerStart = (startAt: number) => {
      for (const lead of leads) {
        const alertAt = startAt - lead * 60_000;
        if (alertAt > now) alerts.push(buildAlert(reminder, startAt, lead, alertAt));
      }
    };

    if (reminder.repeat === 'once') {
      const startAt = occurrenceStartMs(reminder.date, time);
      if (startAt !== null) considerStart(startAt);
      continue;
    }

    const firstDay = localDayStart(new Date(now));
    for (let offset = 0; offset <= HORIZON_DAYS; offset += 1) {
      const day = addLocalDays(firstDay, offset);
      if (!occursOnDate(reminder, day)) continue;
      const startAt = new Date(day.getFullYear(), day.getMonth(), day.getDate(), time.hours, time.minutes, 0, 0).getTime();
      considerStart(startAt);
    }
  }
  alerts.sort((a, b) => a.alertAt - b.alertAt || a.reminderTitle.localeCompare(b.reminderTitle));
  return alerts.slice(0, limit);
}

export function nextAlertForReminder(reminder: Reminder, now: number): ReminderAlert | null {
  return upcomingAlerts([reminder], now, 1)[0] ?? null;
}

/**
 * Alerts to fire for the slice of time (sinceMs, nowMs]. Mirrors the native scheduler:
 * during catch-up only a recent window is considered, and each reminder contributes
 * at most its latest missed alert so a sleeping laptop does not wake up to a pile of toasts.
 */
export function dueAlerts(reminders: Reminder[], sinceMs: number, nowMs: number, catchUpMs = CATCH_UP_WINDOW_MS): ReminderAlert[] {
  if (!(nowMs > sinceMs)) return [];
  const scanStart = Math.max(sinceMs, nowMs - catchUpMs);
  const due: ReminderAlert[] = [];

  for (const reminder of reminders) {
    if (!reminder.enabled) continue;
    const time = parseReminderTime(reminder.time);
    if (!time) continue;
    const leads = reminder.leadMinutes.filter((n) => Number.isInteger(n) && n >= 0);
    if (leads.length === 0) continue;

    let latest: ReminderAlert | null = null;
    const considerStart = (startAt: number) => {
      for (const lead of leads) {
        const alertAt = startAt - lead * 60_000;
        if (alertAt <= scanStart || alertAt > nowMs) continue;
        const alert = buildAlert(reminder, startAt, lead, alertAt);
        if (!latest || alert.alertAt > latest.alertAt) latest = alert;
      }
    };

    if (reminder.repeat === 'once') {
      const startAt = occurrenceStartMs(reminder.date, time);
      if (startAt !== null) considerStart(startAt);
    } else {
      const maxLeadMs = Math.max(...leads) * 60_000;
      const firstDay = localDayStart(new Date(scanStart));
      const lastDay = localDayStart(new Date(nowMs + maxLeadMs));
      for (let day = firstDay; day.getTime() <= lastDay.getTime(); day = addLocalDays(day, 1)) {
        if (!occursOnDate(reminder, day)) continue;
        const startAt = new Date(day.getFullYear(), day.getMonth(), day.getDate(), time.hours, time.minutes, 0, 0).getTime();
        considerStart(startAt);
      }
    }
    if (latest) due.push(latest);
  }

  due.sort((a, b) => a.alertAt - b.alertAt || a.reminderTitle.localeCompare(b.reminderTitle));
  return due;
}

/** "Today", "Tomorrow", or "Thu, Jan 1" for a timestamp relative to now. */
export function dayLabelFor(timestamp: number, now: number): string {
  const a = new Date(timestamp);
  const b = new Date(now);
  const dayA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const dayB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  const diff = Math.round((dayA - dayB) / 86_400_000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  return format(a, 'EEE, MMM d');
}

export function alertWhenLabel(alert: ReminderAlert, now: number): string {
  const clock = format(new Date(alert.alertAt), 'h:mm a');
  return `${dayLabelFor(alert.alertAt, now)} · ${clock}`;
}

export function defaultReminderDraft(now = new Date()): ReminderDraft {
  return {
    id: null,
    title: '',
    message: '',
    time: '09:00',
    repeat: 'daily',
    days: [1, 2, 3, 4, 5],
    date: localISO(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)),
    dayOfMonth: now.getDate(),
    leadMinutes: [0],
    enabled: true,
  };
}

export function draftFromReminder(reminder: Reminder): ReminderDraft {
  return {
    id: reminder.id,
    title: reminder.title,
    message: reminder.message,
    time: reminder.time,
    repeat: reminder.repeat,
    days: [...reminder.days],
    date: reminder.date,
    dayOfMonth: reminder.dayOfMonth,
    leadMinutes: [...reminder.leadMinutes],
    enabled: reminder.enabled,
  };
}

export function validateReminderDraft(draft: ReminderDraft, now = new Date()): string | null {
  if (!draft.title.trim()) return 'Give this reminder a title.';
  const time = parseReminderTime(draft.time);
  if (!time) return 'Pick a time for this reminder.';
  if (draft.repeat === 'custom' && draft.days.length === 0) return 'Pick at least one day for this reminder.';
  if (draft.repeat === 'monthly' && (!Number.isInteger(draft.dayOfMonth) || draft.dayOfMonth < 1 || draft.dayOfMonth > 31)) {
    return 'Pick a day of the month between 1 and 31.';
  }
  if (draft.repeat === 'once') {
    if (!isValidISODate(draft.date)) return 'Pick a date for this one-time reminder.';
    const startAt = occurrenceStartMs(draft.date, time);
    if (startAt === null || startAt <= now.getTime()) return 'Pick a future date and time for a one-time reminder.';
  }
  if (draft.leadMinutes.length === 0) return 'Choose at least one alert time.';
  return null;
}

export function draftToReminder(draft: ReminderDraft, existing: Reminder | undefined, now = new Date()): Reminder {
  const time = normalizeReminderTime(draft.time) ?? '09:00';
  const leads = sortLeads(draft.leadMinutes);
  return {
    id: existing?.id ?? draft.id ?? makeId('reminder'),
    title: draft.title.trim(),
    message: draft.message.trim(),
    time,
    repeat: draft.repeat,
    days: [...new Set(draft.days)].sort((a, b) => a - b),
    date: draft.date,
    dayOfMonth: Math.min(31, Math.max(1, Math.round(draft.dayOfMonth))),
    leadMinutes: leads.length > 0 ? leads : [0],
    enabled: draft.enabled,
    createdAt: existing?.createdAt ?? now.toISOString(),
  };
}
