import { useMemo, useState } from 'react';
import { format } from 'date-fns';
import { Activity, Minus, Plus, Trash2 } from 'lucide-react';
import { usePlannerStore } from '@/store';
import { todayISO, isoDaysFromToday, makeId } from '@/lib/dates';
import { Card, Button, EmptyState } from '@/components/ui';

const formatNumber = (value: number) => value.toLocaleString(undefined, { maximumFractionDigits: 1 });

export function TrackersPage() {
  const data = usePlannerStore((state) => state.data);
  const mutate = usePlannerStore((state) => state.mutate);
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('');
  const [target, setTarget] = useState('8');

  const today = todayISO();
  const last7 = useMemo(() => Array.from({ length: 7 }, (_, i) => isoDaysFromToday(i - 6)), []);
  const dayLetters = useMemo(
    () =>
      last7.map((iso) => ({
        iso,
        letter: format(new Date(`${iso}T12:00:00`), 'EEEEE'),
      })),
    [last7],
  );
  const onTargetToday = data.trackers.filter((tracker) => (tracker.logs[today] ?? 0) >= tracker.target).length;
  const showFeatured = data.trackers.length >= 5;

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
            <div className="list-meta">
              <span>{data.trackers.length} trackers</span>
              <span>{onTargetToday} of {data.trackers.length} on target today</span>
            </div>
            <div className={`tracker-bento ${showFeatured ? '' : 'is-sparse'}`} tabIndex={0} aria-label="Trackers">
              {data.trackers.map((tracker, index) => {
                const value = tracker.logs[today] ?? 0;
                const pct = Math.min(100, Math.round((value / tracker.target) * 100));
                const featured = showFeatured && index === 0;
                const unit = tracker.unit ? ` ${tracker.unit}` : '';
                const week = last7.map((iso) => {
                  const raw = tracker.logs[iso];
                  const logged = typeof raw === 'number';
                  const dayValue = logged ? (raw as number) : 0;
                  return { iso, logged, value: dayValue, hit: logged && dayValue >= tracker.target };
                });
                const hitDays = week.filter((day) => day.hit).length;
                const loggedDays = week.filter((day) => day.logged).length;
                const max = Math.max(tracker.target, ...week.map((day) => day.value), 1) * 1.08;
                const targetBottom = Math.max(0, Math.min(100, (tracker.target / max) * 100));
                const weekSummary = week
                  .map((day) => `${format(new Date(`${day.iso}T12:00:00`), 'EEE')} ${day.logged ? formatNumber(day.value) : 'not logged'}`)
                  .join(', ');

                return (
                  <Card key={tracker.id} className={`tracker-tile ${featured ? 'is-featured' : ''}`}>
                    <div className="tracker-tile-head">
                      <div className="tracker-tile-heading">
                        {featured ? <p className="bento-kicker">Spotlight · Today</p> : null}
                        <h2 className="tracker-tile-name" title={tracker.name}>{tracker.name}</h2>
                      </div>
                      <button
                        type="button"
                        className="icon-btn tracker-tile-delete"
                        aria-label={`Delete ${tracker.name} tracker`}
                        onClick={() => mutate((d) => { d.trackers = d.trackers.filter((t) => t.id !== tracker.id); })}
                      >
                        <Trash2 size={featured ? 16 : 14} aria-hidden />
                      </button>
                    </div>

                    <div className="tracker-tile-main">
                      <div className="stepper" role="group" aria-label={`${tracker.name} today`}>
                        <button type="button" aria-label={`Decrease ${tracker.name}`} onClick={() => change(tracker.id, -1)}>
                          <Minus size={featured ? 17 : 14} aria-hidden />
                        </button>
                        <span
                          className="stepper-value"
                          aria-label={`${formatNumber(value)} of ${formatNumber(tracker.target)}${unit}`}
                          title={`${formatNumber(value)} of ${formatNumber(tracker.target)}${unit}`}
                        >
                          <strong className="tabular">{formatNumber(value)}</strong>
                          <span>of {formatNumber(tracker.target)}{unit}</span>
                        </span>
                        <button type="button" aria-label={`Increase ${tracker.name}`} onClick={() => change(tracker.id, 1)}>
                          <Plus size={featured ? 17 : 14} aria-hidden />
                        </button>
                      </div>
                      <div className="progress" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${tracker.name} today progress`}>
                        <div className="progress-fill" style={{ width: '100%', transform: `scaleX(${pct / 100})` }} />
                      </div>
                    </div>

                    <div className="tracker-tile-week">
                      <div
                        className="tracker-tile-chart"
                        role="img"
                        aria-label={`${tracker.name}, last seven days: ${weekSummary}. Daily target ${formatNumber(tracker.target)}${unit}.`}
                      >
                        <div className="mini-bars">
                          {featured ? (
                            <span className="tracker-target-line" style={{ bottom: `${targetBottom}%` }} aria-hidden />
                          ) : null}
                          {week.map((day) => {
                            const height =
                              day.logged && day.value > 0
                                ? Math.max(8, Math.min(100, (day.value / max) * 100))
                                : 3;
                            return (
                              <span
                                key={day.iso}
                                className={`mini-bar ${day.logged ? '' : 'empty'} ${day.hit ? 'hit' : ''} ${
                                  day.iso === today ? 'today' : ''
                                }`}
                                style={{ height: `${height}%` }}
                              />
                            );
                          })}
                        </div>
                        <div className="tracker-tile-days" aria-hidden>
                          {dayLetters.map((day) => (
                            <span key={day.iso} className={day.iso === today ? 'today' : ''}>
                              {day.letter}
                            </span>
                          ))}
                        </div>
                      </div>
                      {featured ? (
                        <div className="tracker-tile-insight">
                          <span>
                            {loggedDays > 0
                              ? `${hitDays} of ${loggedDays} logged day${loggedDays === 1 ? '' : 's'} on target`
                              : 'No days logged yet'}
                          </span>
                          <strong className="tabular">{pct}% today</strong>
                        </div>
                      ) : null}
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
