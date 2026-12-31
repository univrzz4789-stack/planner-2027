import { useMemo, useState } from 'react';
import {
  addDays,
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import { CalendarCheck2, Check, ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { usePlannerStore } from '@/store';
import { todayISO, dowOf, makeId, prettyDate } from '@/lib/dates';
import { Checkbox, EmptyState } from '@/components/ui';
import type { Task } from '@/types';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

function dateOfISO(iso: string): Date {
  return new Date(`${iso}T12:00:00`);
}

function byTime(a: Task, b: Task): number {
  return (a.time || '99:99').localeCompare(b.time || '99:99');
}

export function CalendarPage() {
  const data = usePlannerStore((state) => state.data);
  const mutate = usePlannerStore((state) => state.mutate);
  const today = todayISO();
  const [selected, setSelected] = useState(today);
  const [monthCursor, setMonthCursor] = useState(() => startOfMonth(dateOfISO(today)));
  const [draft, setDraft] = useState('');
  const [time, setTime] = useState('');

  const tasksByDate = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const task of data.tasks) {
      const list = map.get(task.date);
      if (list) list.push(task);
      else map.set(task.date, [task]);
    }
    for (const list of map.values()) list.sort(byTime);
    return map;
  }, [data.tasks]);

  const habitsByDow = useMemo(
    () => Array.from({ length: 7 }, (_, dow) => data.habits.filter((habit) => habit.days.includes(dow))),
    [data.habits],
  );

  const calendarDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(monthCursor), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(monthCursor), { weekStartsOn: 1 });
    const days = eachDayOfInterval({ start, end });
    // Keep the month frame steady at six weeks so the calendar fits one screen.
    while (days.length < 42) days.push(addDays(days[days.length - 1], 1));
    return days.slice(0, 42);
  }, [monthCursor]);

  const monthPrefix = format(monthCursor, 'yyyy-MM');
  const monthTasks = data.tasks.filter((task) => task.date.slice(0, 7) === monthPrefix);
  const monthDone = monthTasks.filter((task) => task.done).length;

  const dayTasks = tasksByDate.get(selected) ?? [];
  const dayHabits = habitsByDow[dowOf(selected)] ?? [];
  const doneCount = dayTasks.filter((task) => task.done).length;
  const loggedHabits = dayHabits.filter((habit) => habit.log[selected]).length;

  const selectDay = (iso: string) => {
    setSelected(iso);
    if (iso.slice(0, 7) !== monthPrefix) setMonthCursor(startOfMonth(dateOfISO(iso)));
  };

  const moveMonth = (delta: number) => {
    const next = addMonths(monthCursor, delta);
    const nextPrefix = format(next, 'yyyy-MM');
    if (selected.slice(0, 7) !== nextPrefix) {
      const wantedDay = Number(selected.slice(8, 10));
      const daysInMonth = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
      const day = Math.min(wantedDay, daysInMonth);
      setSelected(format(new Date(next.getFullYear(), next.getMonth(), day, 12), 'yyyy-MM-dd'));
    }
    setMonthCursor(next);
  };

  const goToToday = () => {
    setSelected(today);
    setMonthCursor(startOfMonth(dateOfISO(today)));
  };

  const toggleTask = (id: string) =>
    mutate((d) => {
      const task = d.tasks.find((t) => t.id === id);
      if (!task) return;
      task.done = !task.done;
      task.completedAt = task.done ? new Date().toISOString() : '';
    });

  const deleteTask = (id: string) =>
    mutate((d) => {
      d.tasks = d.tasks.filter((t) => t.id !== id);
    });

  const addTask = () => {
    const title = draft.trim();
    if (!title) return;
    mutate((d) => {
      d.tasks.push({
        id: makeId('task'),
        title,
        date: selected,
        time,
        done: false,
        completedAt: '',
        createdAt: new Date().toISOString(),
      });
    });
    setDraft('');
    setTime('');
  };

  const toggleHabit = (id: string) =>
    mutate((d) => {
      const habit = d.habits.find((h) => h.id === id);
      if (!habit) return;
      if (habit.log[selected]) delete habit.log[selected];
      else habit.log[selected] = true;
    });

  return (
    <div className="stack">
      <div className="calendar-layout">
        <section className="card calendar-card" aria-labelledby="calendar-month-title">
          <div className="calendar-head">
            <div className="calendar-head-copy">
              <p className="bento-kicker">Synced with Plan</p>
              <div className="calendar-title-row">
                <h2 className="calendar-month" id="calendar-month-title" aria-live="polite">
                  {format(monthCursor, 'MMMM yyyy')}
                </h2>
                <span className="calendar-month-meta tabular">
                  {monthTasks.length} tasks · {monthDone} done
                </span>
              </div>
            </div>
            <div className="calendar-nav" role="group" aria-label="Calendar month controls">
              <button
                type="button"
                className="icon-btn calendar-nav-btn"
                aria-label="Previous month"
                onClick={() => moveMonth(-1)}
              >
                <ChevronLeft size={17} aria-hidden />
              </button>
              <button type="button" className="btn btn-ghost btn-sm calendar-today-btn" onClick={goToToday}>
                Today
              </button>
              <button
                type="button"
                className="icon-btn calendar-nav-btn"
                aria-label="Next month"
                onClick={() => moveMonth(1)}
              >
                <ChevronRight size={17} aria-hidden />
              </button>
            </div>
          </div>

          <div className="calendar-weekdays" aria-hidden>
            {WEEKDAYS.map((day) => (
              <span key={day} className="calendar-weekday">{day}</span>
            ))}
          </div>

          <div className="calendar-grid" role="group" aria-labelledby="calendar-month-title">
            {calendarDays.map((day) => {
              const iso = format(day, 'yyyy-MM-dd');
              const dayTaskList = tasksByDate.get(iso) ?? [];
              const dayDone = dayTaskList.filter((task) => task.done).length;
              const scheduledHabits = habitsByDow[day.getDay()] ?? [];
              const habitCount = scheduledHabits.length;
              const habitDone = scheduledHabits.filter((habit) => habit.log[iso]).length;
              const isSelected = iso === selected;
              const isToday = iso === today;
              const inMonth = isSameMonth(day, monthCursor);
              const taskWord = dayTaskList.length === 1 ? 'task' : 'tasks';
              const habitWord = habitCount === 1 ? 'habit' : 'habits';
              const habitLabel = habitCount > 0
                ? `${habitDone} of ${habitCount} ${habitWord} logged.`
                : 'No habits scheduled.';
              const label = `${format(day, 'EEEE, MMMM d')}${isToday ? ', today' : ''}. ${dayTaskList.length} ${taskWord}, ${dayDone} done. ${habitLabel}`;

              return (
                <button
                  key={iso}
                  type="button"
                  className={`cal-day ${inMonth ? '' : 'outside'} ${isToday ? 'today' : ''} ${isSelected ? 'selected' : ''}`}
                  aria-label={label}
                  aria-pressed={isSelected}
                  data-date={iso}
                  onClick={() => selectDay(iso)}
                >
                  <span className="cal-day-top">
                    <span className="cal-day-num tabular">{format(day, 'd')}</span>
                    {isToday ? <span className="cal-day-today" aria-hidden>Today</span> : null}
                  </span>
                  <span className="cal-day-tasks" aria-hidden>
                    {dayTaskList.slice(0, 2).map((task) => (
                      <span key={task.id} className={`cal-task ${task.done ? 'done' : ''}`}>
                        <span className="cal-task-pip" />
                        <span className="cal-task-text">{task.title}</span>
                      </span>
                    ))}
                  </span>
                  <span className="cal-day-foot" aria-hidden>
                    {dayTaskList.length > 2 ? <span className="cal-more">+{dayTaskList.length - 2}</span> : null}
                    {habitCount > 0 ? (
                      <span className={`cal-habits ${habitDone === habitCount ? 'complete' : ''}`}>
                        {habitDone}/{habitCount}
                      </span>
                    ) : null}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <div className="calendar-side">
          <section className="card pane calendar-day-pane" aria-labelledby="calendar-day-title">
            <div className="pane-head">
              <div>
                <h2 className="card-title" id="calendar-day-title">{prettyDate(selected)}</h2>
                <p className="card-sub">{doneCount} of {dayTasks.length} done</p>
              </div>
            </div>
            {dayTasks.length === 0 ? (
              <EmptyState icon={<CalendarCheck2 size={22} aria-hidden />} title="Nothing planned" sub="Add the first task for this day." />
            ) : (
              <div className="task-list" tabIndex={0} aria-label="Tasks for the selected day">
                {dayTasks.map((task) => (
                  <div key={task.id} className="task-row">
                    <Checkbox checked={task.done} onToggle={() => toggleTask(task.id)} label={`Mark ${task.title} ${task.done ? 'not done' : 'done'}`} />
                    <div className={`task-title grow ${task.done ? 'done' : ''}`}>{task.title}</div>
                    {task.time ? <span className="task-time">{task.time}</span> : null}
                    <button type="button" className="icon-btn task-delete" aria-label={`Delete ${task.title}`} onClick={() => deleteTask(task.id)}>
                      <Trash2 size={16} aria-hidden />
                    </button>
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
              <input className="input add-title" value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Add a task" aria-label="New task title" />
              <input className="input add-time" type="time" value={time} onChange={(event) => setTime(event.target.value)} aria-label="Optional start time" />
              <button type="submit" className="btn btn-primary add-submit" disabled={!draft.trim()}>
                <Plus size={16} aria-hidden /> Add
              </button>
            </form>
          </section>

          <section className="card pane calendar-habits-pane" aria-labelledby="calendar-habits-title">
            <div className="pane-head">
              <div>
                <h2 className="card-title" id="calendar-habits-title">Habits this day</h2>
                <p className="card-sub">Scheduled routines</p>
              </div>
              <span className="pane-meta">{loggedHabits} of {dayHabits.length}</span>
            </div>
            {dayHabits.length === 0 ? (
              <EmptyState icon={<Check size={22} aria-hidden />} title="No habits scheduled" sub="Pick days in the Habits tab." />
            ) : (
              <div className="habit-lines" tabIndex={0} aria-label="Habits scheduled this day">
                {dayHabits.map((habit) => {
                  const logged = Boolean(habit.log[selected]);
                  return (
                    <div key={habit.id} className="row-between habit-line">
                      <span className="habit-line-name">{habit.name}</span>
                      <button
                        type="button"
                        className={`btn ${logged ? 'btn-primary' : 'btn-ghost'} btn-sm habit-log`}
                        aria-pressed={logged}
                        onClick={() => toggleHabit(habit.id)}
                      >
                        {logged ? 'Logged' : 'Log it'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
