import { addDays, format, startOfWeek, subDays } from 'date-fns';
import type { Habit, PlannerData, Tracker } from '@/types';
import { habitStreak } from '@/store';

/** Trailing window used for the pillar scores, the rhythm chart, and period comparisons. */
export const DASH_WINDOW_DAYS = 14;
/** Columns in the consistency heatmap (one column per week). */
export const HEATMAP_WEEKS = 16;

export interface PillarScores {
  tasks: number | null;
  habits: number | null;
  trackers: number | null;
  goals: number | null;
}

export interface WindowStats {
  start: string;
  end: string;
  tasks: { done: number; total: number; pct: number | null };
  habits: { logged: number; scheduled: number; pct: number | null };
  trackers: { hits: number; entries: number; pct: number | null };
  goals: { count: number; avg: number | null };
  pillars: PillarScores;
}

const isoOfDate = (date: Date) => format(date, 'yyyy-MM-dd');
const dateOfIso = (iso: string) => new Date(`${iso}T12:00:00`);
const weekdayOfIso = (iso: string) => dateOfIso(iso).getDay();

function localDateOf(isoTimestamp: string): string {
  if (!isoTimestamp) return '';
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return '';
  return format(date, 'yyyy-MM-dd');
}

/** The first date a habit could have been kept: creation day or its earliest log. */
function habitStart(habit: Habit): string {
  let start = localDateOf(habit.createdAt);
  for (const [iso, logged] of Object.entries(habit.log)) {
    if (logged && (!start || iso < start)) start = iso;
  }
  return start;
}

/** The first date a tracker was in use: creation day or its earliest log entry. */
function trackerStart(tracker: Tracker): string {
  let start = localDateOf(tracker.createdAt);
  for (const [iso, value] of Object.entries(tracker.logs)) {
    if (typeof value === 'number' && (!start || iso < start)) start = iso;
  }
  return start;
}

export function isoRange(start: string, end: string): string[] {
  const list: string[] = [];
  let cursor = dateOfIso(start);
  const last = dateOfIso(end);
  while (cursor <= last) {
    list.push(isoOfDate(cursor));
    cursor = addDays(cursor, 1);
  }
  return list;
}

export function rangeStats(data: PlannerData, start: string, end: string): WindowStats {
  const days = isoRange(start, end);

  let tasksDone = 0;
  let tasksTotal = 0;
  for (const task of data.tasks) {
    if (task.date < start || task.date > end) continue;
    tasksTotal += 1;
    if (task.done) tasksDone += 1;
  }

  let habitScheduled = 0;
  let habitLogged = 0;
  for (const habit of data.habits) {
    if (habit.days.length === 0) continue;
    const first = habitStart(habit);
    for (const iso of days) {
      if (first && iso < first) continue;
      if (!habit.days.includes(weekdayOfIso(iso))) continue;
      habitScheduled += 1;
      if (habit.log[iso]) habitLogged += 1;
    }
  }

  let trackerEntries = 0;
  let trackerHits = 0;
  for (const tracker of data.trackers) {
    for (const iso of days) {
      const value = tracker.logs[iso];
      if (typeof value !== 'number') continue;
      trackerEntries += 1;
      if (value >= tracker.target) trackerHits += 1;
    }
  }

  const goalAvg = data.goals.length
    ? Math.round(data.goals.reduce((sum, goal) => sum + goal.progress, 0) / data.goals.length)
    : null;

  const pillars: PillarScores = {
    tasks: tasksTotal > 0 ? Math.round((tasksDone / tasksTotal) * 100) : null,
    habits: habitScheduled > 0 ? Math.round((habitLogged / habitScheduled) * 100) : null,
    trackers: trackerEntries > 0 ? Math.round((trackerHits / trackerEntries) * 100) : null,
    goals: goalAvg,
  };

  return {
    start,
    end,
    tasks: { done: tasksDone, total: tasksTotal, pct: pillars.tasks },
    habits: { logged: habitLogged, scheduled: habitScheduled, pct: pillars.habits },
    trackers: { hits: trackerHits, entries: trackerEntries, pct: pillars.trackers },
    goals: { count: data.goals.length, avg: goalAvg },
    pillars,
  };
}

export function scoreFromPillars(pillars: PillarScores): number | null {
  const values = [pillars.tasks, pillars.habits, pillars.trackers, pillars.goals].filter(
    (value): value is number => value !== null,
  );
  if (values.length === 0) return null;
  return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
}

function hasRecordsInRange(data: PlannerData, start: string, end: string): boolean {
  for (const task of data.tasks) {
    if (task.date >= start && task.date <= end) return true;
  }
  for (const habit of data.habits) {
    for (const [iso, logged] of Object.entries(habit.log)) {
      if (logged && iso >= start && iso <= end) return true;
    }
  }
  for (const tracker of data.trackers) {
    for (const iso of Object.keys(tracker.logs)) {
      if (iso >= start && iso <= end) return true;
    }
  }
  return false;
}

export interface DashboardSnapshot {
  today: string;
  window: WindowStats;
  previous: WindowStats | null;
  score: number | null;
  previousScore: number | null;
  delta: number | null;
  hasData: boolean;
}

export function dashboardSnapshot(data: PlannerData, today: string): DashboardSnapshot {
  const endDate = dateOfIso(today);
  const start = isoOfDate(subDays(endDate, DASH_WINDOW_DAYS - 1));
  const windowStats = rangeStats(data, start, today);
  const score = scoreFromPillars(windowStats.pillars);

  const prevEndDate = subDays(endDate, DASH_WINDOW_DAYS);
  const prevEnd = isoOfDate(prevEndDate);
  const prevStart = isoOfDate(subDays(endDate, DASH_WINDOW_DAYS * 2 - 1));
  const prevStats = rangeStats(data, prevStart, prevEnd);
  const hasPrev = hasRecordsInRange(data, prevStart, prevEnd);
  const previousScore = hasPrev ? scoreFromPillars(prevStats.pillars) : null;
  const delta = score !== null && previousScore !== null ? score - previousScore : null;

  return {
    today,
    window: windowStats,
    previous: hasPrev ? prevStats : null,
    score,
    previousScore,
    delta,
    hasData: score !== null,
  };
}

export function lifeHeadline(score: number | null): string {
  if (score === null) return 'A fresh page.';
  if (score >= 80) return 'A strong rhythm.';
  if (score >= 60) return 'Steady momentum.';
  if (score >= 40) return 'Building a base.';
  if (score >= 20) return 'Finding the thread.';
  return 'The first marks.';
}

export interface RhythmPoint {
  iso: string;
  dayLabel: string;
  dateLabel: string;
  score: number;
  hasData: boolean;
}

/** What each of the last days scored across tasks, scheduled habits, and trackers. */
export function dailyRhythm(data: PlannerData, today: string, days = DASH_WINDOW_DAYS): RhythmPoint[] {
  const endDate = dateOfIso(today);
  const habitStarts = data.habits.map((habit) => ({ habit, first: habitStart(habit) }));
  const trackerStarts = data.trackers.map((tracker) => ({ tracker, first: trackerStart(tracker) }));
  const points: RhythmPoint[] = [];

  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const date = subDays(endDate, offset);
    const iso = isoOfDate(date);
    const weekday = date.getDay();
    const parts: number[] = [];

    const dayTasks = data.tasks.filter((task) => task.date === iso);
    if (dayTasks.length > 0) {
      parts.push(dayTasks.filter((task) => task.done).length / dayTasks.length);
    }

    const dayHabits = habitStarts.filter(
      ({ habit, first }) => habit.days.includes(weekday) && (!first || iso >= first),
    );
    if (dayHabits.length > 0) {
      parts.push(dayHabits.filter(({ habit }) => Boolean(habit.log[iso])).length / dayHabits.length);
    }

    const dayTrackers = trackerStarts.filter(({ first }) => !first || iso >= first);
    if (dayTrackers.length > 0) {
      parts.push(dayTrackers.filter(({ tracker }) => (tracker.logs[iso] ?? 0) > 0).length / dayTrackers.length);
    }

    const score =
      parts.length > 0 ? Math.round((parts.reduce((sum, value) => sum + value, 0) / parts.length) * 100) : 0;
    points.push({
      iso,
      dayLabel: format(date, 'EEE'),
      dateLabel: format(date, 'MMM d'),
      score,
      hasData: parts.length > 0,
    });
  }

  return points;
}

export interface TrackerDay {
  iso: string;
  label: string;
  value: number;
  logged: boolean;
  hit: boolean;
}

export interface TrackerSummary {
  id: string;
  name: string;
  unit: string;
  target: number;
  days: TrackerDay[];
  today: number;
  loggedDays: number;
  hits: number;
  avg: number | null;
  /** Upper bound of the mini chart: the larger of target and busiest day, with headroom. */
  max: number;
}

export function trackerSummaries(data: PlannerData, today: string): TrackerSummary[] {
  const endDate = dateOfIso(today);
  const isos = Array.from({ length: 7 }, (_, i) => isoOfDate(subDays(endDate, 6 - i)));

  return data.trackers.map((tracker) => {
    const days = isos.map((iso) => {
      const raw = tracker.logs[iso];
      const logged = typeof raw === 'number';
      const value = logged ? (raw as number) : 0;
      return {
        iso,
        label: format(dateOfIso(iso), 'EEEEE'),
        value,
        logged,
        hit: logged && value >= tracker.target,
      };
    });
    const loggedDays = days.filter((day) => day.logged).length;
    const hits = days.filter((day) => day.hit).length;
    const total = days.reduce((sum, day) => sum + day.value, 0);
    const max = Math.max(tracker.target, ...days.map((day) => day.value), 1) * 1.08;

    return {
      id: tracker.id,
      name: tracker.name,
      unit: tracker.unit,
      target: tracker.target,
      days,
      today: days[days.length - 1]?.value ?? 0,
      loggedDays,
      hits,
      avg: loggedDays > 0 ? total / loggedDays : null,
      max,
    };
  });
}

export interface HeatCell {
  iso: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
  future: boolean;
  breakdown: string;
  dateLabel: string;
}

export interface HeatWeek {
  start: string;
  monthLabel: string;
  days: HeatCell[];
}

export interface ConsistencyData {
  weeks: HeatWeek[];
  activeDays: number;
  elapsedDays: number;
  longestStreak: number;
  totalActivity: number;
}

function dayActivity(data: PlannerData, iso: string): { count: number; breakdown: string } {
  const tasksDone = data.tasks.filter((task) => task.done && task.date === iso).length;
  const habitsLogged = data.habits.filter((habit) => Boolean(habit.log[iso])).length;
  const trackersLogged = data.trackers.filter(
    (tracker) => typeof tracker.logs[iso] === 'number' && (tracker.logs[iso] ?? 0) > 0,
  ).length;
  const journals = data.journal.filter((entry) => entry.date === iso).length;
  const reflections = data.reflections.filter(
    (entry) => entry.date === iso && Boolean(entry.wins.trim() || entry.lessons.trim() || entry.next.trim()),
  ).length;

  const parts: string[] = [];
  if (tasksDone) parts.push(`${tasksDone} task${tasksDone === 1 ? '' : 's'}`);
  if (habitsLogged) parts.push(`${habitsLogged} routine${habitsLogged === 1 ? '' : 's'}`);
  if (trackersLogged) parts.push(`${trackersLogged} tracker${trackersLogged === 1 ? '' : 's'}`);
  if (journals) parts.push(`${journals} journal entr${journals === 1 ? 'y' : 'ies'}`);
  if (reflections) parts.push(`${reflections} reflection${reflections === 1 ? '' : 's'}`);

  return {
    count: tasksDone + habitsLogged + trackersLogged + journals + reflections,
    breakdown: parts.join(', '),
  };
}

/** A Monday-first calendar grid of everything logged per day, plus a few streak totals. */
export function consistencyHeatmap(
  data: PlannerData,
  today: string,
  weeksCount = HEATMAP_WEEKS,
): ConsistencyData {
  const todayDate = dateOfIso(today);
  const currentWeekStart = startOfWeek(todayDate, { weekStartsOn: 1 });
  const firstWeekStart = subDays(currentWeekStart, (weeksCount - 1) * 7);

  const weeks: HeatWeek[] = [];
  let previousMonth = '';
  let activeDays = 0;
  let elapsedDays = 0;
  let totalActivity = 0;
  let longestStreak = 0;
  let runningStreak = 0;

  for (let w = 0; w < weeksCount; w += 1) {
    const weekStartDate = addDays(firstWeekStart, w * 7);
    const month = format(weekStartDate, 'MMM');
    const monthLabel = w === 0 || month !== previousMonth ? month : '';
    previousMonth = month;

    const days: HeatCell[] = [];
    for (let d = 0; d < 7; d += 1) {
      const date = addDays(weekStartDate, d);
      const iso = isoOfDate(date);
      const future = iso > today;
      const { count, breakdown } = dayActivity(data, iso);
      const level: HeatCell['level'] = count === 0 ? 0 : count === 1 ? 1 : count === 2 ? 2 : count <= 4 ? 3 : 4;

      if (!future) {
        elapsedDays += 1;
        totalActivity += count;
        if (count > 0) {
          activeDays += 1;
          runningStreak += 1;
          if (runningStreak > longestStreak) longestStreak = runningStreak;
        } else {
          runningStreak = 0;
        }
      }

      days.push({
        iso,
        count,
        level,
        future,
        breakdown,
        dateLabel: format(date, 'EEE, MMM d'),
      });
    }

    weeks.push({ start: isoOfDate(weekStartDate), monthLabel, days });
  }

  return { weeks, activeDays, elapsedDays, longestStreak, totalActivity };
}

export interface RoutineDay {
  iso: string;
  letter: string;
  scheduled: boolean;
  logged: boolean;
}

export interface RoutineSummary {
  id: string;
  name: string;
  streak: number;
  days: RoutineDay[];
}

export function routineSummaries(data: PlannerData, today: string): RoutineSummary[] {
  const endDate = dateOfIso(today);
  const dates = Array.from({ length: 7 }, (_, i) => subDays(endDate, 6 - i));

  return data.habits.map((habit) => ({
    id: habit.id,
    name: habit.name,
    streak: habitStreak(habit.log, habit.days, today),
    days: dates.map((date) => {
      const iso = isoOfDate(date);
      return {
        iso,
        letter: format(date, 'EEEEE'),
        scheduled: habit.days.includes(date.getDay()),
        logged: Boolean(habit.log[iso]),
      };
    }),
  }));
}
