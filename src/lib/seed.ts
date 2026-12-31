import type {
  DayReflection,
  Goal,
  Habit,
  JournalEntry,
  PlannerData,
  Reminder,
  Task,
  Tracker,
} from '@/types';
import { defaultBackground } from '@/lib/backdrop';
import { isoDaysFromToday, makeId } from '@/lib/dates';

/** Roughly a full year of daily history plus three weeks of upcoming plans. */
const HISTORY_DAYS = 365;
const FUTURE_DAYS = 21;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(rng: () => number, list: readonly T[]): T {
  return list[Math.floor(rng() * list.length)] as T;
}

function chance(rng: () => number, probability: number): boolean {
  return rng() < probability;
}

function sampleWithoutReplacement<T>(rng: () => number, pool: readonly T[], count: number): T[] {
  const copy = [...pool];
  const chosen: T[] = [];
  while (chosen.length < count && copy.length > 0) {
    const index = Math.floor(rng() * copy.length);
    chosen.push(copy.splice(index, 1)[0] as T);
  }
  return chosen;
}

const TASK_TITLES = [
  'Morning pages and plan the day',
  'Deep work block: project milestone',
  'Call dentist to book a checkup',
  'Review budget and subscriptions',
  'Send invoice for freelance work',
  'Strength training session',
  'Write chapter outline',
  'Weekly review and tidy desk',
  'Reply to Maya about Saturday plans',
  'Finish expense report',
  'Book train tickets for the trip',
  'Clear inbox to zero',
  'Outline the next sprint',
  'Prep slides for the Thursday review',
  'Draft the project update',
  'Research suppliers for the new brief',
  'Grocery run and meal prep',
  'Walk 30 minutes at lunch',
  'Book a haircut',
  'Return library books',
  'Water the balcony plants',
  'Plan the weekend hike',
  'Pay the electricity bill',
  'Back up laptop files',
  'Read one chapter',
  'Practice Spanish for 15 minutes',
  'Tidy the kitchen counters',
  'Call the bank about the card',
  'Book an annual health check',
  'Sort photos from the trip',
  'Write three pages without editing',
  'Refine the landing page copy',
  'Test the checkout flow',
  'Review pull requests',
  'Pair on the onboarding bug',
  'Prepare questions for the interview',
  'Post the weekly update',
  'Set up next week’s calendar',
  'Pick up dry cleaning',
  'Order replacement headphones',
  'Make soup for dinner',
  'Journal for ten minutes',
  'Stretch and foam roll',
  'Clean out the downloads folder',
  'Plan a screen-free evening',
] as const;

const TASK_TIMES = ['07:00', '07:30', '08:30', '09:00', '10:00', '11:30', '13:00', '14:00', '16:00', '18:00', '20:00'] as const;

interface HabitSeed {
  name: string;
  days: number[];
  rate: number;
  guaranteed: number;
  today?: boolean;
}

const HABIT_SEEDS: HabitSeed[] = [
  { name: 'Read 20 minutes', days: [0, 1, 2, 3, 4, 5, 6], rate: 0.86, guaranteed: 6, today: true },
  { name: 'No phone after 22:00', days: [0, 1, 2, 3, 4, 5, 6], rate: 0.78, guaranteed: 4 },
  { name: 'Drink 2L water', days: [1, 2, 3, 4, 5], rate: 0.82, guaranteed: 5, today: true },
  { name: 'Walk 8,000 steps', days: [1, 2, 3, 4, 5], rate: 0.75, guaranteed: 4, today: true },
  { name: 'Deep work block', days: [1, 2, 3, 4, 5], rate: 0.82, guaranteed: 5 },
  { name: 'Morning workout', days: [1, 3, 5], rate: 0.85, guaranteed: 4 },
  { name: 'Tidy desk', days: [1, 3, 5], rate: 0.7, guaranteed: 2 },
  { name: 'Meditate', days: [2, 4], rate: 0.72, guaranteed: 3 },
  { name: 'Language practice', days: [1, 2, 3, 5], rate: 0.65, guaranteed: 3 },
  { name: 'Yoga', days: [0, 2, 6], rate: 0.7, guaranteed: 2 },
  { name: 'Cook at home', days: [0, 2, 6], rate: 0.68, guaranteed: 2 },
  { name: 'Slow breakfast', days: [0, 6], rate: 0.8, guaranteed: 2 },
  { name: 'Call family', days: [0, 3], rate: 0.75, guaranteed: 2 },
  { name: 'Weekly review', days: [5], rate: 0.88, guaranteed: 2 },
  { name: 'Meal prep', days: [0, 6], rate: 0.72, guaranteed: 2 },
  { name: 'Budget check', days: [1, 5], rate: 0.76, guaranteed: 2 },
];

interface TrackerSeed {
  name: string;
  unit: string;
  target: number;
  step: number;
  factorMin: number;
  factorMax: number;
  skipRate: number;
  today: number;
}

const TRACKER_SEEDS: TrackerSeed[] = [
  { name: 'Water', unit: 'glasses', target: 8, step: 1, factorMin: 0.5, factorMax: 1.35, skipRate: 0.04, today: 5 },
  { name: 'Focus', unit: 'min', target: 90, step: 5, factorMin: 0.4, factorMax: 1.25, skipRate: 0.05, today: 55 },
  { name: 'Steps', unit: 'steps', target: 8000, step: 100, factorMin: 0.45, factorMax: 1.35, skipRate: 0.05, today: 4300 },
  { name: 'Reading', unit: 'pages', target: 25, step: 5, factorMin: 0.4, factorMax: 1.4, skipRate: 0.08, today: 18 },
  { name: 'Sleep', unit: 'hours', target: 8, step: 0.5, factorMin: 0.75, factorMax: 1.15, skipRate: 0.03, today: 7.5 },
  { name: 'Meditation', unit: 'min', target: 15, step: 5, factorMin: 0.33, factorMax: 1.33, skipRate: 0.1, today: 10 },
  { name: 'Protein', unit: 'g', target: 120, step: 10, factorMin: 0.5, factorMax: 1.25, skipRate: 0.06, today: 95 },
  { name: 'Savings', unit: 'dollars', target: 20, step: 5, factorMin: 0.25, factorMax: 1.5, skipRate: 0.09, today: 20 },
  { name: 'Push-ups', unit: 'reps', target: 40, step: 5, factorMin: 0.4, factorMax: 1.4, skipRate: 0.1, today: 25 },
];

const GOAL_SEEDS: Array<[string, string, number]> = [
  ['Run a half marathon', 'Feel strong and finish what I start.', 42],
  ['Save an emergency fund', 'Sleep better at night, no surprises.', 63],
  ['Write 30,000 words', 'Finally draft the book idea.', 18],
  ['Read 24 books', 'Trade scrolling for a few pages before bed.', 75],
  ['Learn conversational Spanish', 'Order dinner and make small talk without freezing.', 35],
  ['Meditate 100 days', 'Make the pause between feeling and reacting a habit.', 58],
  ['Visit five national parks', 'See more of the map with people I like.', 40],
  ['Cook 50 new recipes', 'Get out of the same seven dinners.', 28],
  ['Build a consistent sleep routine', 'Lights out by 22:30, most nights.', 80],
  ['Launch a personal website', 'Give the work a quiet place to live online.', 100],
  ['Digitize family photo albums', 'Keep the history safe and easy to share.', 55],
  ['Run 500 km this year', 'A few easy kilometres beat one heroic Sunday.', 72],
  ['Take a ceramics class', 'Make something with my hands once a week.', 100],
  ['Pay off the credit card', 'Start the next year with less on the statement.', 64],
  ['Plant a balcony garden', 'Herbs, tomatoes, and a chair in the sun.', 25],
];

const JOURNAL_TITLES = [
  'Steady start',
  'What worked',
  'Morning clarity',
  'Small wins',
  'A quieter evening',
  'Momentum',
  'A slow Sunday',
  'Reset day',
  'Deep focus',
  'Lessons from a busy day',
  'The middle of the week',
  'Finding margin',
  'One thing at a time',
  'A good kind of tired',
  'Clearing the deck',
  'Notes on patience',
  'A full day',
  'Halfway there',
  'Keeping promises',
  'Tiny progress',
  'When the plan bends',
  'An ordinary Tuesday',
  'Room to breathe',
  'Small experiments',
  'The long view',
  'Finishing well',
  'Making space',
  'A rainy afternoon',
  'Forward motion',
  'A softer pace',
  'Taking stock',
  'No rush',
  'The next small step',
  'On consistency',
  'A fresh start',
  'Wrapping up the week',
  'Keeping it simple',
  'Just beginning',
  'Eyes on the horizon',
  'The work in progress',
] as const;

const JOURNAL_OPENERS = [
  'Started the morning slowly and let the list stay short.',
  'Woke before the alarm and wrote three pages before coffee.',
  'The day looked crowded from the calendar but moved better than expected.',
  'Kept the first hour quiet and the rest of the day benefited.',
  'A grey morning outside, which made the desk feel like a good place to be.',
  'Picked the one task that mattered and started there.',
  'Left the phone in another room until lunch.',
  'Took the long way home and let the day settle.',
  'Nothing dramatic happened, which was exactly the point.',
  'Said no to a small yes that would have eaten the afternoon.',
  'Woke up thinking about the week and decided to narrow the focus.',
  'Made a cup of tea and read the notes from yesterday.',
  'The calendar had more gaps than I remembered.',
  'Started with ten minutes of stretching and a glass of water.',
  'A clear desk made the next decision easier.',
] as const;

const JOURNAL_MIDDLES = [
  'Deep work came in two clean blocks with a walk between them.',
  'The hard conversation went better than the rehearsal in my head.',
  'I spent too long on a tiny detail, then noticed and moved on.',
  'Lunched away from the screen and came back with a better idea.',
  'Progress was quiet: a few paragraphs, a tidy inbox, one honest note.',
  'I wrote down the worry instead of carrying it around all day.',
  'A short workout cleared more noise than another cup of coffee.',
  'The plan bent around an unexpected request and still held together.',
  'I caught myself rushing and deliberately slowed the next hour down.',
  'Finished the thing I had been circling for three days.',
  'A friend called at the right moment and the afternoon felt lighter.',
  'I left one small thing undone on purpose so the evening stayed soft.',
  'The middle of the day went sideways, and a twenty-minute reset fixed it.',
  'Kept the promise to take a proper lunch break.',
  'Reviewed the week’s notes and spotted the same lesson again.',
] as const;

const JOURNAL_CLOSERS = [
  'Tomorrow starts with the same small ritual.',
  'Going to bed a little earlier tonight.',
  'The next step is already written down.',
  'Grateful for a day that asked for less than I feared.',
  'One clear block tomorrow morning will keep the thread.',
  'Leaving the desk as I found it.',
  'A good reminder that steady beats perfect.',
  'Phone stays out of the bedroom tonight.',
  'Looking forward to starting again in the morning.',
  'That is enough for today.',
  'Keep the bar low and the consistency high.',
  'Curious what tomorrow will bring.',
] as const;

const REFLECTION_WINS = [
  'Finished the report draft and got outside for a walk.',
  'Kept the morning routine and started deep work on time.',
  'Had a difficult conversation without putting it off.',
  'Cleared the inbox and made a real dent in the project plan.',
  'Trained even though I was tired, and felt better for it.',
  'Cooked a proper dinner instead of ordering in.',
  'Caught up with a friend I had been meaning to call.',
  'Left work at a sensible hour and protected the evening.',
  'Stayed patient during a slow afternoon.',
  'Wrote a page I was nervous to start.',
  'Kept my phone away during the first half of the day.',
  'Asked for help before the task became urgent.',
  'Tidied the kitchen and planned tomorrow’s first step.',
  'Got through the admin pile I had been avoiding.',
  'Said no to one thing so there was room for something better.',
] as const;

const REFLECTION_LESSONS = [
  'Meetings after 16:00 drain the evening. Protect the late afternoon.',
  'The first hour sets the tone; don’t hand it to email.',
  'A short walk is the fastest way through a stuck afternoon.',
  'Two big tasks are enough for one day.',
  'I do better when the phone is out of reach, not just face down.',
  'Tiredness makes small decisions look bigger than they are.',
  'Write the draft badly first; editing is easier than starting.',
  'I need a real lunch away from the desk.',
  'Saying yes too quickly costs the evening.',
  'The list is lighter when the top three are chosen the night before.',
  'Starting is usually the hardest part; ten minutes breaks the seal.',
  'Slow mornings make faster afternoons.',
  'Not every message needs an answer today.',
  'The gym bag by the door works better than a reminder.',
  'I can be busy and still move the important thing forward.',
] as const;

const REFLECTION_NEXT = [
  'Block 90 minutes for the milestone before checking email.',
  'Prepare tomorrow’s top three before closing the laptop.',
  'Walk before opening the inbox.',
  'Send the first draft even if it feels rough.',
  'Book the appointment I keep forgetting.',
  'Set out workout clothes tonight.',
  'Start with the smallest version of the hard task.',
  'Keep the morning calendar clear until 09:30.',
  'Cook lunch before sitting down to work.',
  'Ask for feedback on the outline first thing.',
  'Leave the phone in the other room until lunch.',
  'Write for fifteen minutes before anything else.',
  'Do the billing task first so it is off the list.',
  'Take the longer route for the morning walk.',
  'Choose one thing and finish it before opening a new tab.',
] as const;

function isoCacheBuilder(): (offset: number) => string {
  const values = new Map<number, string>();
  for (let offset = -HISTORY_DAYS; offset <= FUTURE_DAYS; offset += 1) {
    values.set(offset, isoDaysFromToday(offset));
  }
  return (offset: number) => values.get(offset) as string;
}

/** A believable full year of history, so every page and chart has something real to show. */
export function seedData(): PlannerData {
  const rng = mulberry32(20270101);
  const now = new Date().toISOString();
  const isoAt = isoCacheBuilder();
  const weekdayAt = (offset: number) => new Date(`${isoAt(offset)}T12:00:00`).getDay();
  const isRestDay = (offset: number) => offset < 0 && Math.abs(offset) % 29 === 0;

  let taskSeq = 0;
  const makeTask = (title: string, offset: number, time: string, done: boolean): Task => {
    const iso = isoAt(offset);
    taskSeq += 1;
    return {
      id: `sample-task-${taskSeq}`,
      title,
      date: iso,
      time,
      done,
      completedAt: done ? `${iso}T18:00:00.000Z` : '',
      createdAt: `${iso}T06:00:00.000Z`,
    };
  };

  const tasks: Task[] = [];

  // A year of historical plans, with occasional lighter/rest days.
  for (let offset = -HISTORY_DAYS; offset <= -1; offset += 1) {
    if (isRestDay(offset)) continue;
    const weekday = weekdayAt(offset);
    const isWeekend = weekday === 0 || weekday === 6;
    const count = isWeekend ? 3 + Math.floor(rng() * 3) : 5 + Math.floor(rng() * 4);
    const titles = sampleWithoutReplacement(rng, TASK_TITLES, count);
    for (const title of titles) {
      const time = chance(rng, 0.62) ? pick(rng, TASK_TIMES) : '';
      const done = chance(rng, isWeekend ? 0.68 : 0.79);
      tasks.push(makeTask(title, offset, time, done));
    }
  }

  // Today: recognizable anchors plus a realistic mix of done/open work.
  const todayTasks: Array<[string, string, boolean]> = [
    ['Morning pages and plan the day', '07:00', true],
    ['Strength training session', '07:30', true],
    ['Deep work block: project milestone', '09:00', false],
    ['Call dentist to book a checkup', '', false],
    ['Review budget and subscriptions', '18:30', false],
    ['Send invoice for freelance work', '', true],
    ['Write chapter outline', '20:00', false],
  ];
  for (const [title, time, done] of todayTasks) {
    tasks.push(makeTask(title, 0, time, done));
  }

  // The next three weeks are planned but not yet done.
  for (let offset = 1; offset <= FUTURE_DAYS; offset += 1) {
    const weekday = weekdayAt(offset);
    const isWeekend = weekday === 0 || weekday === 6;
    const count = isWeekend ? 2 + Math.floor(rng() * 3) : 4 + Math.floor(rng() * 3);
    const titles = sampleWithoutReplacement(rng, TASK_TITLES, count);
    for (const title of titles) {
      const time = chance(rng, 0.6) ? pick(rng, TASK_TIMES) : '';
      tasks.push(makeTask(title, offset, time, false));
    }
  }

  const habits: Habit[] = HABIT_SEEDS.map((seed, index) => {
    const log: Record<string, boolean> = {};
    const recentScheduled: number[] = [];

    for (let offset = -HISTORY_DAYS; offset <= -1; offset += 1) {
      if (isRestDay(offset)) continue;
      if (!seed.days.includes(weekdayAt(offset))) continue;
      recentScheduled.push(offset);
      if (chance(rng, seed.rate)) log[isoAt(offset)] = true;
    }

    // Keep a handful of current streaks alive without making every day perfect.
    for (const offset of recentScheduled.slice(-seed.guaranteed)) {
      log[isoAt(offset)] = true;
    }

    if (seed.today && seed.days.includes(weekdayAt(0))) {
      log[isoAt(0)] = true;
    }

    return {
      id: `sample-habit-${index + 1}`,
      name: seed.name,
      days: seed.days,
      log,
      createdAt: now,
    };
  });

  const trackers: Tracker[] = TRACKER_SEEDS.map((seed, index) => {
    const logs: Record<string, number> = {};
    for (let offset = -HISTORY_DAYS; offset <= -1; offset += 1) {
      if (isRestDay(offset) || chance(rng, seed.skipRate)) continue;
      const raw = seed.target * (seed.factorMin + rng() * (seed.factorMax - seed.factorMin));
      const stepped = Math.max(seed.step, Math.round(raw / seed.step) * seed.step);
      logs[isoAt(offset)] = seed.step < 1 ? Number(stepped.toFixed(1)) : Math.round(stepped);
    }
    logs[isoAt(0)] = seed.today;
    return {
      id: `sample-tracker-${index + 1}`,
      name: seed.name,
      unit: seed.unit,
      target: seed.target,
      logs,
      createdAt: now,
    };
  });

  const goals: Goal[] = GOAL_SEEDS.map(([title, why, progress], index) => ({
    id: `sample-goal-${index + 1}`,
    title,
    why,
    progress,
    createdAt: now,
  }));

  const journal: JournalEntry[] = [];
  const addJournal = (offset: number, slot: number, title?: string, body?: string) => {
    const date = isoAt(offset);
    journal.push({
      id: `sample-journal-${Math.abs(offset)}-${slot}`,
      title: title ?? pick(rng, JOURNAL_TITLES),
      body:
        body ??
        `${pick(rng, JOURNAL_OPENERS)} ${pick(rng, JOURNAL_MIDDLES)} ${pick(rng, JOURNAL_CLOSERS)}`,
      date,
      createdAt: `${date}T21:30:00.000Z`,
    });
  };

  for (let offset = 0; offset >= -HISTORY_DAYS; offset -= 1) {
    if (isRestDay(offset)) continue;
    if (offset === -1) {
      addJournal(
        offset,
        0,
        'Steady start',
        'Kept the morning simple: workout, plan, then straight into deep work. Energy held up better than expected.',
      );
      continue;
    }
    if (offset === -3) {
      addJournal(
        offset,
        0,
        'What worked',
        'Phone in another room during focus blocks. Writing the top three for tomorrow the night before removes the morning fog.',
      );
      continue;
    }
    const writeToday = offset === 0 || chance(rng, 0.7);
    if (!writeToday) continue;
    addJournal(offset, 0);
    if (chance(rng, 0.16)) addJournal(offset, 1);
  }

  const reflections: DayReflection[] = [];
  for (let offset = 0; offset >= -HISTORY_DAYS; offset -= 1) {
    if (isRestDay(offset)) continue;
    if (offset !== 0 && !chance(rng, 0.84)) continue;
    reflections.push({
      date: isoAt(offset),
      wins: pick(rng, REFLECTION_WINS),
      lessons: pick(rng, REFLECTION_LESSONS),
      next: pick(rng, REFLECTION_NEXT),
    });
  }

  const reminders: Reminder[] = [
    {
      // A ready-made example, left off until the owner chooses to turn it on.
      id: makeId('reminder'),
      title: 'Sleep',
      message: '',
      time: '22:00',
      repeat: 'daily',
      days: [],
      date: isoAt(0),
      dayOfMonth: new Date().getDate(),
      leadMinutes: [60, 30, 10, 0],
      enabled: false,
      createdAt: now,
    },
  ];

  return {
    profile: { name: 'Alex', tagline: 'Lock in. Win the day.', year: 2027 },
    settings: { mode: 'dark', clearGlass: true, focusMode: false, background: defaultBackground() },
    tasks,
    goals,
    habits,
    trackers,
    journal,
    reflections,
    reminders,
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
