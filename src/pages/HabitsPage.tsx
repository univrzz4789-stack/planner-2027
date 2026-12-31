import { useMemo, useState } from 'react';
import { format } from 'date-fns';
import { Check, Plus, Repeat, Trash2 } from 'lucide-react';
import { usePlannerStore, habitStreak } from '@/store';
import { todayISO, weekOf, isoOf, makeId } from '@/lib/dates';
import { Card, Button, EmptyState } from '@/components/ui';

const DAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function HabitsPage() {
  const data = usePlannerStore((state) => state.data);
  const mutate = usePlannerStore((state) => state.mutate);
  const [name, setName] = useState('');
  const [days, setDays] = useState<number[]>([1, 2, 3, 4, 5]);

  const today = todayISO();
  const week = useMemo(() => weekOf(today), [today]);
  const weekRange = `${format(week[0], 'MMM d')} – ${format(week[6], 'MMM d')}`;

  const toggleDay = (id: string, iso: string) =>
    mutate((d) => {
      const habit = d.habits.find((h) => h.id === id);
      if (!habit) return;
      if (habit.log[iso]) delete habit.log[iso];
      else habit.log[iso] = true;
    });

  const addHabit = () => {
    const t = name.trim();
    if (!t || days.length === 0) return;
    mutate((d) => {
      d.habits.push({ id: makeId('habit'), name: t, days: [...days].sort((a, b) => a - b), log: {}, createdAt: new Date().toISOString() });
    });
    setName('');
  };

  return (
    <div className="stack">
      <Card className="habits-sheet">
        <div className="sheet-body">
          <div className="card-head">
            <div className="grow">
              <h2 className="card-title">This week</h2>
              <p className="card-sub">
                {data.habits.length > 6 ? `${data.habits.length} habits · Scroll the list for all. ` : data.habits.length > 0 ? `${data.habits.length} habits · ` : ''}
                Tap a day to log it. Dashed days sit outside the habit’s schedule.
              </p>
            </div>
            <span className="card-aside tabular">{weekRange}</span>
          </div>

          {data.habits.length === 0 ? (
            <EmptyState icon={<Repeat size={22} aria-hidden />} title="No habits yet" sub="Add your first habit below." />
          ) : (
            <div className="habit-grid" role="group" aria-label="Habits this week">
              <div className="habit-row head" aria-hidden>
                <span className="habit-name faint small">Habit</span>
                {week.map((day) => (
                  <span key={isoOf(day)} className="habit-dow">
                    <span className="habit-dow-day">{format(day, 'EEE')}</span>
                    <span className="habit-dow-date">{format(day, 'd')}</span>
                  </span>
                ))}
                <span className="habit-dow streak-col">Streak</span>
              </div>
              <div className="habit-rows" tabIndex={0} aria-label="Habit check-ins">
              {data.habits.map((habit) => (
                <div key={habit.id} className="habit-row">
                  <span className="habit-name">
                    <span>{habit.name}</span>
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label={`Delete ${habit.name}`}
                      onClick={() => mutate((d) => { d.habits = d.habits.filter((h) => h.id !== habit.id); })}
                    >
                      <Trash2 size={15} aria-hidden />
                    </button>
                  </span>
                  {week.map((day) => {
                    const iso = isoOf(day);
                    const scheduled = habit.days.includes(day.getDay());
                    const logged = Boolean(habit.log[iso]);
                    return (
                      <button
                        key={iso}
                        type="button"
                        className={`habit-cell ${scheduled ? 'scheduled' : ''} ${logged ? 'logged' : ''}`}
                        aria-pressed={logged}
                        aria-label={`${habit.name} on ${format(day, 'EEEE')}${logged ? ', logged' : ''}`}
                        onClick={() => toggleDay(habit.id, iso)}
                      >
                        {logged ? <Check size={16} strokeWidth={2.8} aria-hidden /> : null}
                      </button>
                    );
                  })}
                  <span className="habit-streak tabular" aria-label={`${habitStreak(habit.log, habit.days, today)} day streak`}>
                    {habitStreak(habit.log, habit.days, today)}
                  </span>
                </div>
              ))}
              </div>
            </div>
          )}
        </div>

      </Card>

      <Card className="sheet-foot">
          <div className="sheet-foot-head">
            <h2 className="card-title">New habit</h2>
            <p className="card-sub">Pick the days it runs. Fewer days kept beats every day attempted.</p>
          </div>
          <form
            className="form-row"
            onSubmit={(event) => {
              event.preventDefault();
              addHabit();
            }}
          >
            <div className="field grow">
              <label className="field-label" htmlFor="habit-name">Habit</label>
              <input id="habit-name" className="input" value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Read 20 minutes" />
            </div>
            <div className="field">
              <span className="field-label" id="habit-days-label">Days</span>
              <div className="day-chips" role="group" aria-labelledby="habit-days-label">
                {DAY_LETTERS.map((letter, index) => {
                  const on = days.includes(index);
                  return (
                    <button
                      key={index}
                      type="button"
                      className={`day-chip ${on ? 'on' : ''}`}
                      aria-pressed={on}
                      aria-label={DAY_NAMES[index]}
                      onClick={() => setDays((prev) => (on ? prev.filter((d) => d !== index) : [...prev, index]))}
                    >
                      {on ? <Check size={15} strokeWidth={2.8} aria-hidden /> : letter}
                    </button>
                  );
                })}
              </div>
            </div>
            <Button type="submit" icon={<Plus size={16} aria-hidden />} disabled={!name.trim() || days.length === 0}>Add habit</Button>
          </form>
      </Card>
    </div>
  );
}
