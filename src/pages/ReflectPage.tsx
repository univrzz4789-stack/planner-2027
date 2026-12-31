import { useState } from 'react';
import { NotebookPen, Plus, Trash2 } from 'lucide-react';
import { usePlannerStore } from '@/store';
import { todayISO, makeId, prettyDate } from '@/lib/dates';
import { Card, CardHead, Button, EmptyState } from '@/components/ui';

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
        <Card className="reflect-card">
          <div className="pane-head">
            <div>
              <h2 className="card-title">Evening reflection</h2>
              <p className="card-sub">{prettyDate(today)} · Three short lines</p>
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

        <Card className="journal-card">
          <div className="pane-head">
            <div>
              <h2 className="card-title">Journal</h2>
              <p className="card-sub">Free writing, dated automatically.</p>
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

        <Card className="reflect-entries">
          <CardHead
            title="Past entries"
            sub={
              data.journal.length > 3
                ? `${data.journal.length} entries · scroll the list to browse`
                : `${data.journal.length} total`
            }
          />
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
      </div>
    </div>
  );
}
