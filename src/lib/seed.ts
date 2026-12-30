import type { PlannerData } from '@/types';
import { defaultBackground } from '@/lib/backdrop';
import { isoDaysFromToday, makeId } from '@/lib/dates';

function daysAgoLogs(isoList: string[]): Record<string, boolean> {
  const log: Record<string, boolean> = {};
  for (const iso of isoList) log[iso] = true;
  return log;
}

/** A believable first week relative to today, so the app feels alive on any date. */
export function seedData(): PlannerData {
  const now = new Date().toISOString();
  const task = (title: string, offset: number, time = '', done = false) => ({
    id: makeId('task'),
    title,
    date: isoDaysFromToday(offset),
    time,
    done,
    completedAt: done ? `${isoDaysFromToday(offset)}T18:00:00.000Z` : '',
    createdAt: now,
  });

  return {
    profile: { name: 'Alex', tagline: 'Lock in. Win the day.', year: 2027 },
    settings: { mode: 'dark', clearGlass: true, focusMode: false, background: defaultBackground() },
    tasks: [
      task('Morning pages and plan the day', 0, '07:00', true),
      task('Deep work block: project milestone', 0, '09:00'),
      task('Call dentist to book a checkup', 0),
      task('Review budget and subscriptions', 1, '18:30'),
      task('Send invoice for freelance work', 1),
      task('Strength training session', 2, '07:30'),
      task('Write chapter outline', 3, '20:00'),
      task('Weekly review and tidy desk', 5, '16:00'),
      task('Reply to Maya about Saturday plans', -1),
      task('Finish expense report', -1, '15:00', true),
      task('Book train tickets for the trip', 4),
    ],
    goals: [
      { id: makeId('goal'), title: 'Run a half marathon', why: 'Feel strong and finish what I start.', progress: 42, createdAt: now },
      { id: makeId('goal'), title: 'Save an emergency fund', why: 'Sleep better at night, no surprises.', progress: 63, createdAt: now },
      { id: makeId('goal'), title: 'Write 30,000 words', why: 'Finally draft the book idea.', progress: 18, createdAt: now },
    ],
    habits: [
      {
        id: makeId('habit'),
        name: 'Morning workout',
        days: [1, 3, 5],
        log: daysAgoLogs([isoDaysFromToday(-9), isoDaysFromToday(-7), isoDaysFromToday(-5), isoDaysFromToday(-3), isoDaysFromToday(-1)]),
        createdAt: now,
      },
      {
        id: makeId('habit'),
        name: 'Read 20 minutes',
        days: [0, 1, 2, 3, 4, 5, 6],
        log: daysAgoLogs([
          isoDaysFromToday(-6), isoDaysFromToday(-5), isoDaysFromToday(-4),
          isoDaysFromToday(-2), isoDaysFromToday(-1),
        ]),
        createdAt: now,
      },
      {
        id: makeId('habit'),
        name: 'No phone after 22:00',
        days: [0, 1, 2, 3, 4, 5, 6],
        log: daysAgoLogs([isoDaysFromToday(-4), isoDaysFromToday(-3), isoDaysFromToday(-1)]),
        createdAt: now,
      },
      {
        id: makeId('habit'),
        name: 'Meditate',
        days: [2, 4],
        log: daysAgoLogs([isoDaysFromToday(-8), isoDaysFromToday(-6), isoDaysFromToday(-2)]),
        createdAt: now,
      },
    ],
    trackers: [
      {
        id: makeId('tracker'),
        name: 'Water',
        unit: 'glasses',
        target: 8,
        logs: {
          [isoDaysFromToday(-6)]: 6, [isoDaysFromToday(-5)]: 8, [isoDaysFromToday(-4)]: 7,
          [isoDaysFromToday(-3)]: 8, [isoDaysFromToday(-2)]: 5, [isoDaysFromToday(-1)]: 8,
          [isoDaysFromToday(0)]: 3,
        },
        createdAt: now,
      },
      {
        id: makeId('tracker'),
        name: 'Focus',
        unit: 'min',
        target: 90,
        logs: {
          [isoDaysFromToday(-6)]: 60, [isoDaysFromToday(-5)]: 90, [isoDaysFromToday(-4)]: 45,
          [isoDaysFromToday(-3)]: 90, [isoDaysFromToday(-2)]: 30, [isoDaysFromToday(-1)]: 75,
          [isoDaysFromToday(0)]: 25,
        },
        createdAt: now,
      },
      {
        id: makeId('tracker'),
        name: 'Steps',
        unit: 'steps',
        target: 8000,
        logs: {
          [isoDaysFromToday(-3)]: 9200, [isoDaysFromToday(-2)]: 6400,
          [isoDaysFromToday(-1)]: 10300, [isoDaysFromToday(0)]: 2100,
        },
        createdAt: now,
      },
    ],
    journal: [
      {
        id: makeId('journal'),
        title: 'Steady start',
        body: 'Kept the morning simple: workout, plan, then straight into deep work. Energy held up better than expected.',
        date: isoDaysFromToday(-1),
        createdAt: now,
      },
      {
        id: makeId('journal'),
        title: 'What worked',
        body: 'Phone in another room during focus blocks. Writing the top three for tomorrow the night before removes the morning fog.',
        date: isoDaysFromToday(-3),
        createdAt: now,
      },
    ],
    reflections: [
      {
        date: isoDaysFromToday(-1),
        wins: 'Finished the report draft and got outside for a walk.',
        lessons: 'Meetings after 16:00 drain the evening. Protect the late afternoon.',
        next: 'Block 90 minutes for the milestone before checking email.',
      },
    ],
    reminders: [
      {
        // A ready-made example, left off until the owner chooses to turn it on.
        id: makeId('reminder'),
        title: 'Sleep',
        message: '',
        time: '22:00',
        repeat: 'daily',
        days: [],
        date: isoDaysFromToday(0),
        dayOfMonth: new Date().getDate(),
        leadMinutes: [60, 30, 10, 0],
        enabled: false,
        createdAt: now,
      },
    ],
    meta: { updatedAt: now, seeded: true },
  };
}

export function blankData(): PlannerData {
  const now = new Date().toISOString();
  return {
    profile: { name: '', tagline: '', year: 2027 },
    settings: { mode: 'dark', clearGlass: true, focusMode: false, background: defaultBackground() },
    tasks: [],
    goals: [],
    habits: [],
    trackers: [],
    journal: [],
    reflections: [],
    reminders: [],
    meta: { updatedAt: now, seeded: false },
  };
}
