import { useState } from 'react';
import { Plus, Target, Trash2 } from 'lucide-react';
import { usePlannerStore } from '@/store';
import { makeId } from '@/lib/dates';
import { Card, Button, EmptyState } from '@/components/ui';

export function GoalsPage() {
  const data = usePlannerStore((state) => state.data);
  const mutate = usePlannerStore((state) => state.mutate);
  const [title, setTitle] = useState('');
  const [why, setWhy] = useState('');

  const active = data.goals.filter((g) => g.progress < 100).length;
  const done = data.goals.filter((g) => g.progress >= 100).length;
  const avg = data.goals.length > 0 ? Math.round(data.goals.reduce((a, g) => a + g.progress, 0) / data.goals.length) : 0;

  const addGoal = () => {
    const t = title.trim();
    if (!t) return;
    mutate((d) => {
      d.goals.push({ id: makeId('goal'), title: t, why: why.trim(), progress: 0, createdAt: new Date().toISOString() });
    });
    setTitle('');
    setWhy('');
  };

  return (
    <div className="stack">
      <div className="stat-grid">
        <Card className="stat-cell">
          <div className="stat-label">Active goals</div>
          <div className="stat-value">{active}</div>
        </Card>
        <Card className="stat-cell">
          <div className="stat-label">Average progress</div>
          <div className="stat-value">{avg}%</div>
        </Card>
        <Card className="stat-cell">
          <div className="stat-label">Completed</div>
          <div className="stat-value">{done}</div>
        </Card>
      </div>

      <div className="ledger-stack">
        {data.goals.length === 0 ? (
          <Card>
            <EmptyState icon={<Target size={22} aria-hidden />} title="No goals yet" sub="Add the first goal below. Keep the why next to it." />
          </Card>
        ) : (
          <>
          {data.goals.length > 4 ? (
            <div className="list-meta">
              <span>{data.goals.length} goals</span>
              <span>Scroll the list to browse</span>
            </div>
          ) : null}
          <div className="goal-list" tabIndex={0} aria-label="Goals">
            {data.goals.map((goal) => (
              <Card key={goal.id} className="goal-row">
              <div className="goal-copy">
                <div className="goal-title-row">
                  <h2 className="card-title">{goal.title}</h2>
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label={`Delete ${goal.title}`}
                    onClick={() => mutate((d) => { d.goals = d.goals.filter((g) => g.id !== goal.id); })}
                  >
                    <Trash2 size={16} aria-hidden />
                  </button>
                </div>
                {goal.why ? <p className="goal-why">{goal.why}</p> : null}
              </div>
              <div className="goal-meter">
                <div className="goal-meter-top">
                  <span className="goal-meter-label">Progress</span>
                  <strong className="goal-pct tabular">{goal.progress}%</strong>
                </div>
                <div className="goal-progress">
                  <div className="progress" role="progressbar" aria-valuenow={goal.progress} aria-valuemin={0} aria-valuemax={100} aria-label={`${goal.title} progress`}>
                    <div className="progress-fill" style={{ transform: `scaleX(${goal.progress / 100})`, width: '100%' }} />
                  </div>
                  <input
                    type="range"
                    className="goal-slider"
                    min={0}
                    max={100}
                    value={goal.progress}
                    aria-label={`Set progress for ${goal.title}`}
                    onChange={(event) =>
                      mutate((d) => {
                        const g = d.goals.find((item) => item.id === goal.id);
                        if (g) g.progress = Number(event.target.value);
                      })
                    }
                  />
                </div>
              </div>
            </Card>
            ))}
          </div>
          </>
        )}

        <Card className="sheet-foot">
          <div className="sheet-foot-head">
            <h2 className="card-title">New goal</h2>
            <p className="card-sub">Name it, then say why it matters.</p>
          </div>
          <form
            className="form-row"
            onSubmit={(event) => {
              event.preventDefault();
              addGoal();
            }}
          >
            <div className="field grow">
              <label className="field-label" htmlFor="goal-title">Goal</label>
              <input id="goal-title" className="input" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Run a half marathon" />
            </div>
            <div className="field grow">
              <label className="field-label" htmlFor="goal-why">Why</label>
              <input id="goal-why" className="input" value={why} onChange={(event) => setWhy(event.target.value)} placeholder="e.g. Feel strong and finish what I start" />
            </div>
            <Button type="submit" icon={<Plus size={16} aria-hidden />} disabled={!title.trim()}>Add goal</Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
