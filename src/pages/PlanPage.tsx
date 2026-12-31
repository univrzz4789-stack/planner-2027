import { useMemo, useState } from 'react';
import { format } from 'date-fns';
import { CalendarCheck2, Check, Plus, Trash2 } from 'lucide-react';
import { usePlannerStore } from '@/store';
import { todayISO, weekOf, isoOf, makeId, prettyDate, dowOf } from '@/lib/dates';
import { Checkbox, EmptyState } from '@/components/ui';

export function PlanPage() {
  const data = usePlannerStore((state) => state.data);
  const mutate = usePlannerStore((state) => state.mutate);
  const [selected, setSelected] = useState(todayISO());
  const [draft, setDraft] = useState('');
  const [time, setTime] = useState('');

  const today = todayISO();
  const week = useMemo(() => weekOf(today), [today]);
  const dayTasks = data.tasks
    .filter((t) => t.date === selected)
    .sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99'));
  const dayHabits = data.habits.filter((h) => h.days.includes(dowOf(selected)));
  const hasTasks = new Set(data.tasks.map((t) => t.date));
  const doneCount = dayTasks.filter((t) => t.done).length;
  const loggedHabits = dayHabits.filter((h) => h.log[selected]).length;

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
      d.tasks.push({ id: makeId('task'), title, date: selected, time, done: false, completedAt: '', createdAt: new Date().toISOString() });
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
      <div className="week-strip" role="group" aria-label="Pick a day this week">
        {week.map((day) => {
          const iso = isoOf(day);
          return (
            <button
              key={iso}
              type="button"
              aria-pressed={selected === iso}
              className={`week-day ${selected === iso ? 'selected' : ''} ${hasTasks.has(iso) ? 'has-dot' : ''}`}
              onClick={() => setSelected(iso)}
            >
              <span className="dow">{format(day, 'EEE')}</span>
              <span className="dnum">{format(day, 'd')}</span>
              <span className="dot" aria-hidden />
              <span className="sr-only">{format(day, 'MMMM yyyy')}</span>
            </button>
          );
        })}
      </div>

      <div className="split-grid">
        <section className="card pane" aria-labelledby="plan-day-title">
          <div className="pane-head">
            <div>
              <h2 className="card-title" id="plan-day-title">{prettyDate(selected)}</h2>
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

        <section className="card pane pane-habits" aria-labelledby="plan-habits-title">
          <div className="pane-head">
            <div>
              <h2 className="card-title" id="plan-habits-title">Habits this day</h2>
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
  );
}
