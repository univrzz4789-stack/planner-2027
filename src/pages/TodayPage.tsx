import { useState } from 'react';
import { CalendarCheck2, Flame, Plus } from 'lucide-react';
import { usePlannerStore, todayScore, habitStreak } from '@/store';
import { todayISO, dowOf, prettyDate, makeId, firstNameOf } from '@/lib/dates';
import { Card, DayScore, Checkbox, EmptyState } from '@/components/ui';
import { UpNextCard } from '@/components/UpNextCard';

export function TodayPage() {
  const data = usePlannerStore((state) => state.data);
  const mutate = usePlannerStore((state) => state.mutate);
  const [draft, setDraft] = useState('');
  const [time, setTime] = useState('');

  const today = todayISO();
  const weekday = dowOf(today);
  const score = todayScore(data, today, weekday);
  const todaysTasks = data.tasks
    .filter((t) => t.date === today)
    .sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99'));
  const todaysHabits = data.habits.filter((h) => h.days.includes(weekday));
  const openToday = todaysTasks.filter((t) => !t.done).length;
  const doneToday = todaysTasks.length - openToday;
  const loggedHabits = todaysHabits.filter((h) => h.log[today]).length;
  const name = firstNameOf(data.profile.name || 'there');
  const tagline = data.profile.tagline.trim();

  const toggleTask = (id: string) =>
    mutate((d) => {
      const task = d.tasks.find((t) => t.id === id);
      if (!task) return;
      task.done = !task.done;
      task.completedAt = task.done ? new Date().toISOString() : '';
    });

  const addTask = () => {
    const title = draft.trim();
    if (!title) return;
    mutate((d) => {
      d.tasks.push({ id: makeId('task'), title, date: today, time, done: false, completedAt: '', createdAt: new Date().toISOString() });
    });
    setDraft('');
    setTime('');
  };

  const toggleHabit = (id: string) =>
    mutate((d) => {
      const habit = d.habits.find((h) => h.id === id);
      if (!habit) return;
      if (habit.log[today]) delete habit.log[today];
      else habit.log[today] = true;
    });

  return (
    <div className="stack">
      <Card className="hero-card">
        <div className="hero-copy">
          <p className="hero-kicker">{tagline ? 'Today’s intention' : `Hello, ${name}`}</p>
          <h2 className="hero-tagline">{tagline || 'Make today count.'}</h2>
          <p className="hero-sub">
            {todaysTasks.length === 0
              ? 'Nothing scheduled yet. Add your first task below and make today count.'
              : `${openToday} open task${openToday === 1 ? '' : 's'} today. Small blocks, kept promises.`}
          </p>
        </div>
        <DayScore value={score} />
      </Card>

      <UpNextCard />

      <div className="split-grid">
        <section className="card pane" aria-labelledby="today-tasks-title">
          <div className="pane-head">
            <div>
              <h2 className="card-title" id="today-tasks-title">Tasks</h2>
              <p className="card-sub">{prettyDate(today)}</p>
            </div>
            <span className="pane-meta">{doneToday} of {todaysTasks.length} done</span>
          </div>
          {todaysTasks.length === 0 ? (
            <EmptyState icon={<CalendarCheck2 size={22} aria-hidden />} title="No tasks today" sub="Add one small thing below." />
          ) : (
            <div className="task-list" tabIndex={0} aria-label="Today’s tasks">
              {todaysTasks.map((task) => (
                <div key={task.id} className="task-row">
                  <Checkbox checked={task.done} onToggle={() => toggleTask(task.id)} label={`Mark ${task.title} ${task.done ? 'not done' : 'done'}`} />
                  <div className={`task-title grow ${task.done ? 'done' : ''}`}>{task.title}</div>
                  {task.time ? <span className="task-time">{task.time}</span> : null}
                </div>
              ))}
            </div>
          )}
          <form
            className="add-row"
            onSubmit={(event) => {
              event.preventDefault();
              addTask();
            }}
          >
            <input
              className="input add-title"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Add a task for today"
              aria-label="New task for today"
            />
            <input
              className="input add-time"
              type="time"
              value={time}
              onChange={(event) => setTime(event.target.value)}
              aria-label="Optional start time"
            />
            <button type="submit" className="btn btn-primary add-submit" disabled={!draft.trim()}>
              <Plus size={16} aria-hidden /> Add
            </button>
          </form>
        </section>

        <section className="card pane pane-habits" aria-labelledby="today-habits-title">
          <div className="pane-head">
            <div>
              <h2 className="card-title" id="today-habits-title">Today habits</h2>
              <p className="card-sub">Tap to log today</p>
            </div>
            <span className="pane-meta">{loggedHabits} of {todaysHabits.length}</span>
          </div>
          {todaysHabits.length === 0 ? (
            <EmptyState icon={<Flame size={22} aria-hidden />} title="No habits due today" sub="Add one in Habits." />
          ) : (
            <div className="habit-lines" tabIndex={0} aria-label="Today habits">
              {todaysHabits.map((habit) => {
                const logged = Boolean(habit.log[today]);
                const streak = habitStreak(habit.log, habit.days, today);
                return (
                  <div key={habit.id} className="row-between habit-line">
                    <div className="grow">
                      <div className="habit-line-name">{habit.name}</div>
                      <div className="tiny faint">{streak > 0 ? `${streak} day streak` : 'No streak yet today'}</div>
                    </div>
                    <button
                      type="button"
                      className={`btn ${logged ? 'btn-primary' : 'btn-ghost'} btn-sm habit-log`}
                      aria-pressed={logged}
                      onClick={() => toggleHabit(habit.id)}
                    >
                      {logged ? 'Logged' : 'Log today'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
