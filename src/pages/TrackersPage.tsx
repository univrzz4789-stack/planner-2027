import { useMemo, useState } from 'react';
import { format } from 'date-fns';
import { Activity, Minus, Plus, Trash2 } from 'lucide-react';
import { usePlannerStore } from '@/store';
import { todayISO, isoDaysFromToday, makeId } from '@/lib/dates';
import { Card, Button, EmptyState } from '@/components/ui';

export function TrackersPage() {
  const data = usePlannerStore((state) => state.data);
  const mutate = usePlannerStore((state) => state.mutate);
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('');
  const [target, setTarget] = useState('8');

  const today = todayISO();
  const last7 = useMemo(() => Array.from({ length: 7 }, (_, i) => isoDaysFromToday(i - 6)), []);

  const change = (id: string, delta: number) =>
    mutate((d) => {
      const tracker = d.trackers.find((t) => t.id === id);
      if (!tracker) return;
      const step = tracker.target >= 1000 ? 500 : tracker.target >= 100 ? 5 : 1;
      const next = Math.max(0, (tracker.logs[today] ?? 0) + delta * step);
      if (next === 0) delete tracker.logs[today];
      else tracker.logs[today] = next;
    });

  const addTracker = () => {
    const t = name.trim();
    const goal = Number(target);
    if (!t || !Number.isFinite(goal) || goal <= 0) return;
    mutate((d) => {
      d.trackers.push({ id: makeId('tracker'), name: t, unit: unit.trim(), target: goal, logs: {}, createdAt: new Date().toISOString() });
    });
    setName('');
    setUnit('');
    setTarget('8');
  };

  return (
    <div className="stack">
      <div className="ledger-stack">
        {data.trackers.length === 0 ? (
          <Card>
            <EmptyState icon={<Activity size={22} aria-hidden />} title="No trackers yet" sub="Add water, focus minutes, steps, or anything you count." />
          </Card>
        ) : (
          <>
          {data.trackers.length > 3 ? (
            <div className="list-meta">
              <span>{data.trackers.length} trackers</span>
              <span>Scroll the list to browse</span>
            </div>
          ) : null}
          <div className="tracker-list" tabIndex={0} aria-label="Trackers">
            {data.trackers.map((tracker) => {
            const value = tracker.logs[today] ?? 0;
            const pct = Math.min(100, Math.round((value / tracker.target) * 100));
            return (
              <Card key={tracker.id} className="tracker-row">
                <div className="tracker-main">
                  <div className="goal-title-row">
                    <h2 className="card-title">{tracker.name}</h2>
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label={`Delete ${tracker.name} tracker`}
                      onClick={() => mutate((d) => { d.trackers = d.trackers.filter((t) => t.id !== tracker.id); })}
                    >
                      <Trash2 size={16} aria-hidden />
                    </button>
                  </div>
                  <div className="stepper" role="group" aria-label={`${tracker.name} today`}>
                    <button type="button" aria-label={`Decrease ${tracker.name}`} onClick={() => change(tracker.id, -1)}>
                      <Minus size={17} aria-hidden />
                    </button>
                    <span className="stepper-value">
                      <strong className="tabular">{value.toLocaleString()}</strong>{' '}
                      <span>of {tracker.target.toLocaleString()} {tracker.unit}</span>
                    </span>
                    <button type="button" aria-label={`Increase ${tracker.name}`} onClick={() => change(tracker.id, 1)}>
                      <Plus size={17} aria-hidden />
                    </button>
                  </div>
                  <div className="progress" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${tracker.name} today progress`}>
                    <div className="progress-fill" style={{ width: '100%', transform: `scaleX(${pct / 100})` }} />
                  </div>
                </div>
                <div className="tracker-week" aria-hidden>
                  <div className="mini-bars">
                    {last7.map((iso) => {
                      const v = tracker.logs[iso] ?? 0;
                      const h = v === 0 ? 7 : Math.max(10, Math.min(100, (v / tracker.target) * 100));
                      return <div key={iso} className={`mini-bar ${iso === today ? 'today' : ''}`} style={{ height: `${h}%` }} />;
                    })}
                  </div>
                  <div className="tracker-week-foot">
                    <span>{format(new Date(`${last7[0]}T12:00:00`), 'EEE')}</span>
                    <span>Last 7 days</span>
                    <span>Today</span>
                  </div>
                </div>
              </Card>
            );
            })}
          </div>
          </>
        )}

        <Card className="sheet-foot">
          <div className="sheet-foot-head">
            <h2 className="card-title">New tracker</h2>
            <p className="card-sub">A daily count with a target. Steps count in bigger jumps.</p>
          </div>
          <form
            className="form-row"
            onSubmit={(event) => {
              event.preventDefault();
              addTracker();
            }}
          >
            <div className="field grow">
              <label className="field-label" htmlFor="tracker-name">Name</label>
              <input id="tracker-name" className="input" value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Water" />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="tracker-unit">Unit</label>
              <input id="tracker-unit" className="input" value={unit} onChange={(event) => setUnit(event.target.value)} placeholder="glasses" style={{ width: 140 }} />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="tracker-target">Daily target</label>
              <input id="tracker-target" className="input tabular" type="number" min={1} value={target} onChange={(event) => setTarget(event.target.value)} style={{ width: 120 }} />
            </div>
            <Button type="submit" icon={<Plus size={16} aria-hidden />} disabled={!name.trim()}>Add tracker</Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
