import { addDays, format, startOfWeek } from 'date-fns';

export function todayISO(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

export function isoDaysFromToday(offset: number): string {
  return format(addDays(new Date(), offset), 'yyyy-MM-dd');
}

/** Monday-first week (configurable start) containing the given ISO date. */
export function weekOf(iso: string, weekStartsOn: 0 | 1 = 1): Date[] {
  const base = new Date(`${iso}T12:00:00`);
  const start = startOfWeek(base, { weekStartsOn });
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function isoOf(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

export function prettyDate(iso: string): string {
  const date = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(date.getTime())) return iso;
  return format(date, 'EEEE, MMM d');
}

export function longDate(iso: string): string {
  const date = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(date.getTime())) return iso;
  return format(date, 'EEEE, MMMM d');
}

export function prettyShort(iso: string): string {
  const date = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(date.getTime())) return iso;
  return format(date, 'EEE d');
}

export function dowOf(iso: string): number {
  return new Date(`${iso}T12:00:00`).getDay();
}

export function makeId(prefix: string): string {
  const rand = typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random()}`;
  return `${prefix}-${rand}`;
}

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function firstNameOf(name: string): string {
  return name.trim().split(/\s+/).filter(Boolean)[0] ?? 'there';
}
