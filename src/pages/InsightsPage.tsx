import { useMemo } from 'react';
import { format } from 'date-fns';
import { TrendingUp } from 'lucide-react';
import { usePlannerStore, habitStreak } from '@/store';
import { todayISO, isoDaysFromToday, weekOf, isoOf } from '@/lib/dates';
import { Card, CardHead, EmptyState } from '@/components/ui';

export function InsightsPage() {
  const data = usePlannerStore((state) => state.data);
  const today = todayISO();

  const stats = useMemo(() => {
    const total = data.tasks.length;
    const done = data.tasks.filter((t) => t.done).length;
    const completion = total > 0 ? Math.round((done / total) * 100) : 0;

    const week = weekOf(today);
    let scheduled = 0;
    let logged = 0;
    for (const day of week) {
      if (isoOf(day) > today) continue;
      for (const habit of data.habits) {
        if (!habit.days.includes(day.getDay())) continue;
        scheduled += 1;
        if (habit.log[isoOf(day)]) logged += 1;
      }
    }
    const habitPct = scheduled > 0 ? Math.round((logged / scheduled) * 100) : 0;
    const bestStreak = data.habits.reduce((best, h) => Math.max(best, habitStreak(h.log, h.days, today)), 0);

    const last7 = Array.from({ length: 7 }, (_, i) => isoDaysFromToday(i - 6));
    const counts = last7.map((iso) => data.tasks.filter((t) => (t.completedAt || '').slice(0, 10) === iso).length);
    const maxCount = Math.max(1, ...counts);
    const finishedWeek = counts.reduce((sum, value) => sum + value, 0);

    return { completion, done, total, habitPct, bestStreak, last7, counts, maxCount, finishedWeek };
  }, [data, today]);

  return (
    <div className="stack">
      <div className="stat-grid">
        <Card className="stat-cell">
          <div className="stat-label">Task completion</div>
          <div className="stat-value">{stats.completion}%</div>
          <div className="stat-note">{stats.done} of {stats.total} done</div>
        </Card>
        <Card className="stat-cell">
          <div className="stat-label">Habits this week</div>
          <div className="stat-value">{stats.habitPct}%</div>
          <div className="stat-note">Scheduled days logged so far</div>
        </Card>
        <Card className="stat-cell">
          <div className="stat-label">Best habit streak</div>
          <div className="stat-value">{stats.bestStreak} <span className="stat-unit">days</span></div>
          <div className="stat-note">Current run, scheduled days only</div>
        </Card>
      </div>

      <div className="insights-split">
        <Card className="chart-card">
          <div className="chart-intro">
            <h2 className="chart-kicker">The last seven days</h2>
            <p className="chart-figure"><span className="tabular">{stats.finishedWeek}</span> tasks finished</p>
            <p className="card-sub">One column per day. The filled column is today.</p>
          </div>
          <div
            className="history-bars"
            role="img"
            aria-label={`Finished tasks in the last seven days: ${stats.counts.map((c, i) => `${format(new Date(`${stats.last7[i]}T12:00:00`), 'EEEE')} ${c}`).join(', ')}`}
          >
            {stats.counts.map((count, i) => {
              const iso = stats.last7[i];
              const height = count === 0 ? '2px' : `${Math.max(8, Math.round((count / stats.maxCount) * 82))}%`;
              return (
                <div key={iso} className={`history-col ${iso === today ? 'today' : ''}`}>
                  <span className="history-count tabular">{count}</span>
                  <div className="history-bar" style={{ height }} />
                </div>
              );
            })}
          </div>
          <div className="chart-days" aria-hidden>
            {stats.last7.map((iso, i) => (
              <span key={iso} className={iso === today ? 'today' : ''}>
                {i === 6 ? 'Today' : format(new Date(`${iso}T12:00:00`), 'EEE')}
              </span>
            ))}
          </div>
        </Card>

        <Card className="momentum-card">
          <CardHead
            title="Goal momentum"
            sub={
              data.goals.length > 7
                ? `All ${data.goals.length} goals · scroll the list to browse.`
                : data.goals.length > 0
                  ? `Live progress across all ${data.goals.length} goals.`
                  : 'Live progress across every goal.'
            }
          />
          {data.goals.length === 0 ? (
            <EmptyState icon={<TrendingUp size={22} aria-hidden />} title="No goals yet" sub="Add one in Goals and watch it move here." />
          ) : (
            <div className="momentum-list" tabIndex={0} aria-label="Goal momentum">
              {data.goals.map((goal) => (
                <div key={goal.id} className="momentum-row">
                  <div className="row-between">
                    <span className="momentum-name">{goal.title}</span>
                    <strong className="tabular">{goal.progress}%</strong>
                  </div>
                  <div className="progress" role="progressbar" aria-valuenow={goal.progress} aria-valuemin={0} aria-valuemax={100} aria-label={`${goal.title} progress`}>
                    <div className="progress-fill" style={{ width: '100%', transform: `scaleX(${goal.progress / 100})` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
