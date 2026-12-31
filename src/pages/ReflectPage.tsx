import { useMemo, useState } from 'react';
import { differenceInCalendarDays, format } from 'date-fns';
import { NotebookPen, Plus, Trash2 } from 'lucide-react';
import { usePlannerStore } from '@/store';
import { todayISO, isoDaysFromToday, makeId, prettyDate } from '@/lib/dates';
import { Card, Button, EmptyState } from '@/components/ui';

export function ReflectPage() {
  const data = usePlannerStore((state) => state.data);
  const mutate = usePlannerStore((state) => state.mutate);
  const today = todayISO();

  const existing = data.reflections.find((r) => r.date === today);
  const [wins, setWins] = useState(existing?.wins ?? '');
  const [lessons, setLessons] = useState(existing?.lessons ?? '');
  const [next, setNext] = useState(existing?.next ?? '');
  const [savedAt, setSavedAt] = useState('');

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');

  const last7 = Array.from({ length: 7 }, (_, i) => isoDaysFromToday(i - 6));
  const reflectionDates = useMemo(() => new Set(data.reflections.map((r) => r.date)), [data.reflections]);
  const journalByDate = useMemo(() => {
    const counts = new Map<string, number>();
    for (const entry of data.journal) counts.set(entry.date, (counts.get(entry.date) ?? 0) + 1);
    return counts;
  }, [data.journal]);

  const week = useMemo(
    () =>
      last7.map((iso) => ({
        iso,
        letter: format(new Date(`${iso}T12:00:00`), 'EEEEE'),
        today: iso === today,
        reflected: reflectionDates.has(iso),
        journalCount: journalByDate.get(iso) ?? 0,
      })),
    [last7, today, reflectionDates, journalByDate],
  );

  const streak = useMemo(() => {
    const dates = [...reflectionDates].sort();
    let best = 0;
    let run = 0;
    let previous = '';
    for (const date of dates) {
      if (previous && Date.parse(`${date}T00:00:00Z`) - Date.parse(`${previous}T00:00:00Z`) === 86_400_000) run += 1;
      else run = 1;
      if (run > best) best = run;
      previous = date;
    }
    let current = 0;
    let offset = reflectionDates.has(today) ? 0 : -1;
    while (current <= reflectionDates.size && reflectionDates.has(isoDaysFromToday(offset))) {
      current += 1;
      offset -= 1;
    }
    return { current, best };
  }, [reflectionDates, today]);

  const monthEntries = data.journal.filter((entry) => entry.date.slice(0, 7) === today.slice(0, 7)).length;
  const daysElapsed =
    differenceInCalendarDays(new Date(`${today}T12:00:00`), new Date(`${today.slice(0, 4)}-01-01T12:00:00`)) + 1;
  const reflectionDaysThisYear = data.reflections.filter(
    (entry) =>
      entry.date >= `${today.slice(0, 4)}-01-01` &&
      entry.date <= today &&
      Boolean(entry.wins.trim() || entry.lessons.trim() || entry.next.trim()),
  ).length;
  const weekReflected = week.filter((day) => day.reflected).length;
  const weekJournaled = week.filter((day) => day.journalCount > 0).length;
  const rhythmLabel = `Last seven days. ${week
    .map((day) => {
      const dayName = format(new Date(`${day.iso}T12:00:00`), 'EEEE');
      const reflected = day.reflected ? 'reflected' : 'no reflection';
      const journal =
        day.journalCount > 0
          ? `${day.journalCount} journal ${day.journalCount === 1 ? 'entry' : 'entries'}`
          : 'no journal';
      return `${dayName}: ${reflected}, ${journal}`;
    })
    .join('. ')}.`;

  const saveReflection = () => {
    mutate((d) => {
      const idx = d.reflections.findIndex((r) => r.date === today);
      const record = { date: today, wins: wins.trim(), lessons: lessons.trim(), next: next.trim() };
      if (idx >= 0) d.reflections[idx] = record;
      else d.reflections.push(record);
    });
    setSavedAt(new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }));
  };

  const addEntry = () => {
    const t = title.trim();
    const b = body.trim();
    if (!t && !b) return;
    mutate((d) => {
      d.journal.unshift({ id: makeId('journal'), title: t || 'Untitled entry', body: b, date: today, createdAt: new Date().toISOString() });
    });
    setTitle('');
    setBody('');
  };

  return (
    <div className="stack">
      <div className="reflect-grid">
        <Card className="reflect-tile reflect-card">
          <div className="reflect-tile-head">
            <div className="reflect-tile-heading">
              <p className="bento-kicker">Tonight · {prettyDate(today)}</p>
              <h2 className="bento-title">Evening reflection</h2>
            </div>
            {savedAt ? <span className="saved-note" role="status">Saved {savedAt}</span> : null}
          </div>
          <div className="writing-stack">
            <div className="writing-field">
              <label className="writing-label" htmlFor="reflect-wins">What went well</label>
              <textarea id="reflect-wins" className="writing-area" rows={2} value={wins} onChange={(event) => setWins(event.target.value)} placeholder="One or two honest wins." />
            </div>
            <div className="writing-field">
              <label className="writing-label" htmlFor="reflect-lessons">What I learned</label>
              <textarea id="reflect-lessons" className="writing-area" rows={2} value={lessons} onChange={(event) => setLessons(event.target.value)} placeholder="What did today teach you?" />
            </div>
            <div className="writing-field">
              <label className="writing-label" htmlFor="reflect-next">Tomorrow, first step</label>
              <textarea id="reflect-next" className="writing-area" rows={2} value={next} onChange={(event) => setNext(event.target.value)} placeholder="The single first move for tomorrow." />
            </div>
          </div>
          <div className="writing-foot">
            <Button type="button" onClick={saveReflection}>Save reflection</Button>
          </div>
        </Card>

        <Card className="reflect-tile journal-card">
          <div className="reflect-tile-head">
            <div className="reflect-tile-heading">
              <p className="bento-kicker">Dated automatically</p>
              <h2 className="bento-title">Journal</h2>
            </div>
          </div>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              addEntry();
            }}
            className="writing-stack"
          >
            <div className="writing-field">
              <label className="writing-label" htmlFor="journal-title">Title</label>
              <input id="journal-title" className="writing-title" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Entry title" />
            </div>
            <div className="writing-field">
              <label className="writing-label" htmlFor="journal-body">Entry</label>
              <textarea id="journal-body" className="writing-area journal-area" rows={7} value={body} onChange={(event) => setBody(event.target.value)} placeholder="Write it the way you would tell a friend." />
            </div>
            <div className="writing-foot">
              <Button type="submit" icon={<Plus size={16} aria-hidden />} disabled={!title.trim() && !body.trim()}>Add entry</Button>
            </div>
          </form>
        </Card>

        <Card className="reflect-tile reflect-entries">
          <div className="reflect-tile-head">
            <div className="reflect-tile-heading">
              <p className="bento-kicker">Archive</p>
              <h2 className="bento-title">Past entries</h2>
              <p className="reflect-entries-sub">
                {data.journal.length > 3
                  ? `${data.journal.length} entries · scroll to browse`
                  : `${data.journal.length} total`}
              </p>
            </div>
          </div>
          {data.journal.length === 0 ? (
            <EmptyState icon={<NotebookPen size={22} aria-hidden />} title="Nothing written yet" sub="Your first entry takes thirty seconds." />
          ) : (
            <div className="entry-list" tabIndex={0} aria-label="Past journal entries">
              {data.journal.map((entry) => (
                <article key={entry.id} className="entry-row">
                  <time className="entry-date" dateTime={entry.date}>{prettyDate(entry.date)}</time>
                  <div className="entry-body">
                    <div className="entry-title-row">
                      <h3 className="entry-title">{entry.title}</h3>
                      <button
                        type="button"
                        className="icon-btn danger"
                        aria-label={`Delete ${entry.title}`}
                        onClick={() => mutate((d) => { d.journal = d.journal.filter((j) => j.id !== entry.id); })}
                      >
                        <Trash2 size={16} aria-hidden />
                      </button>
                    </div>
                    {entry.body ? <p className="entry-text">{entry.body}</p> : null}
                  </div>
                </article>
              ))}
            </div>
          )}
        </Card>

        <Card className="reflect-tile reflect-week">
          <div className="reflect-tile-head">
            <div className="reflect-tile-heading">
              <p className="bento-kicker">Last 7 days</p>
              <h2 className="bento-title">Evening rhythm</h2>
            </div>
          </div>
          <div className="reflect-rhythm" role="img" aria-label={rhythmLabel}>
            <span className="rhythm-corner" aria-hidden />
            {week.map((day) => (
              <span key={day.iso} className={`rhythm-day ${day.today ? 'today' : ''}`} aria-hidden>{day.letter}</span>
            ))}
            <span className="rhythm-label" aria-hidden>Reflect</span>
            {week.map((day) => (
              <span
                key={day.iso}
                className={`rhythm-dot ${day.reflected ? 'on' : ''} ${day.today ? 'today' : ''}`}
                aria-hidden
              />
            ))}
            <span className="rhythm-label" aria-hidden>Journal</span>
            {week.map((day) => (
              <span
                key={day.iso}
                className={`rhythm-dot journal ${day.journalCount > 0 ? 'on' : ''} ${day.today ? 'today' : ''}`}
                aria-hidden
              />
            ))}
          </div>
          <div className="reflect-week-foot">
            <span><strong className="tabular">{weekReflected}</strong> of 7 reflected</span>
            <span><strong className="tabular">{weekJournaled}</strong> of 7 journaled</span>
          </div>
        </Card>

        <Card className="reflect-tile reflect-streak">
          <p className="bento-kicker">Streak</p>
          <div className="reflect-streak-body">
            <span className="reflect-stat-value tabular">{streak.current}</span>
            <span className="reflect-streak-unit">{streak.current === 1 ? 'day' : 'days'} in a row</span>
          </div>
          <p className="reflect-stat-note">Best run {streak.best} {streak.best === 1 ? 'day' : 'days'}</p>
        </Card>

        <Card className="reflect-tile reflect-stat reflect-stat-entries">
          <p className="bento-kicker">Journal entries</p>
          <span className="reflect-stat-value tabular">{data.journal.length.toLocaleString()}</span>
          <p className="reflect-stat-note">{monthEntries} written this month</p>
        </Card>

        <Card className="reflect-tile reflect-stat reflect-stat-reflections">
          <p className="bento-kicker">Reflection days</p>
          <span className="reflect-stat-value tabular">{reflectionDaysThisYear.toLocaleString()}</span>
          <p className="reflect-stat-note">of {daysElapsed} days this year</p>
        </Card>
      </div>
    </div>
  );
}
