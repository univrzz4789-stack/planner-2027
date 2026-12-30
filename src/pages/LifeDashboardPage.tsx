import { useMemo } from 'react';
import {
  Activity,
  ArrowUpRight,
  Minus,
  Repeat,
  Sun,
  Target,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { usePlannerStore } from '@/store';
import { todayISO } from '@/lib/dates';
import {
  DASH_WINDOW_DAYS,
  HEATMAP_WEEKS,
  consistencyHeatmap,
  dailyRhythm,
  dashboardSnapshot,
  lifeHeadline,
  routineSummaries,
  trackerSummaries,
  type DashboardSnapshot,
  type RhythmPoint,
  type TrackerSummary,
} from '@/lib/dashboard';
import { Button, Card, CardHead, EmptyState } from '@/components/ui';

type DashTarget = 'today' | 'goals' | 'trackers' | 'habits';

interface BalanceItem {
  key: string;
  label: string;
  value: number | null;
}

function joinFacts(facts: string[]): string {
  if (facts.length === 0) return '';
  if (facts.length === 1) return facts[0];
  if (facts.length === 2) return `${facts[0]} and ${facts[1]}`;
  return `${facts.slice(0, -1).join(', ')}, and ${facts[facts.length - 1]}`;
}

function heroSentence(snapshot: DashboardSnapshot): string {
  const win = snapshot.window;
  const facts: string[] = [];
  if (win.tasks.total > 0) {
    facts.push(`finished ${win.tasks.done} of ${win.tasks.total} planned task${win.tasks.total === 1 ? '' : 's'}`);
  }
  if (win.habits.scheduled > 0) {
    facts.push(`kept ${win.habits.logged} of ${win.habits.scheduled} scheduled routine${win.habits.scheduled === 1 ? '' : 's'}`);
  }
  if (win.trackers.entries > 0) {
    facts.push(`hit ${win.trackers.hits} of ${win.trackers.entries} tracker target${win.trackers.entries === 1 ? '' : 's'}`);
  }
  if (facts.length === 0) {
    if (win.goals.count > 0) {
      const goalWord = win.goals.count === 1 ? 'goal averages' : 'goals average';
      return `No plans, routines, or trackers logged in the last ${DASH_WINDOW_DAYS} days yet. Your ${win.goals.count} ${goalWord} ${win.goals.avg}%.`;
    }
    return `No plans, routines, or trackers logged in the last ${DASH_WINDOW_DAYS} days yet. Start with one small task or a habit and this dashboard fills in.`;
  }
  let sentence = `Over the last ${DASH_WINDOW_DAYS} days you ${joinFacts(facts)}.`;
  if (win.goals.count > 0) {
    sentence += ` Goals average ${win.goals.avg}% across ${win.goals.count} goal${win.goals.count === 1 ? '' : 's'}.`;
  }
  return sentence;
}

function formatValue(value: number): string {
  return value.toLocaleString(undefined, { maximumFractionDigits: Number.isInteger(value) ? 0 : 1 });
}

export function LifeDashboardPage({ onNavigate }: { onNavigate: (page: DashTarget) => void }) {
  const data = usePlannerStore((state) => state.data);
  const today = todayISO();

  const snapshot = useMemo(() => dashboardSnapshot(data, today), [data, today]);
  const rhythm = useMemo(() => dailyRhythm(data, today), [data, today]);
  const trackers = useMemo(() => trackerSummaries(data, today), [data, today]);
  const heatmap = useMemo(() => consistencyHeatmap(data, today), [data, today]);
  const routines = useMemo(() => routineSummaries(data, today), [data, today]);

  const win = snapshot.window;
  const pillars = [
    { key: 'tasks', label: 'Plans kept', value: win.pillars.tasks },
    { key: 'habits', label: 'Routines kept', value: win.pillars.habits },
    { key: 'trackers', label: 'Targets hit', value: win.pillars.trackers },
    { key: 'goals', label: 'Goal progress', value: win.pillars.goals },
  ];

  const balanceItems: BalanceItem[] = [
    { key: 'tasks', label: 'Plans', value: win.pillars.tasks },
    { key: 'habits', label: 'Routines', value: win.pillars.habits },
    { key: 'trackers', label: 'Trackers', value: win.pillars.trackers },
    { key: 'goals', label: 'Goals', value: win.pillars.goals },
  ];
  const hasBalance = balanceItems.some((item) => item.value !== null);
  const hasActivity = win.tasks.total > 0 || win.habits.scheduled > 0 || win.trackers.entries > 0;

  const rhythmActive = rhythm.filter((point) => point.hasData);
  const rhythmActiveDays = rhythmActive.length;
  const rhythmAvg =
    rhythmActiveDays > 0
      ? Math.round(rhythmActive.reduce((sum, point) => sum + point.score, 0) / rhythmActiveDays)
      : null;

  const bestStreak = routines.reduce((best, routine) => Math.max(best, routine.streak), 0);

  return (
    <div className="stack dash-stack">
      <Card className="dash-hero">
        <div className="dash-hero-copy">
          <p className="hero-kicker">The last {DASH_WINDOW_DAYS} days · from your planner</p>
          <h2 className="hero-tagline dash-tagline">{lifeHeadline(snapshot.score)}</h2>
          <p className="hero-sub dash-hero-sub">{heroSentence(snapshot)}</p>

          <div className="dash-pillars">
            {pillars.map((pillar) => (
              <div className="pillar" key={pillar.key}>
                <span className="pillar-label">{pillar.label}</span>
                <span className="pillar-value">
                  {pillar.value === null ? '—' : <>{pillar.value}<span className="pillar-pct">%</span></>}
                </span>
                <span className="pillar-bar" aria-hidden>
                  <span style={{ width: `${pillar.value ?? 0}%` }} />
                </span>
              </div>
            ))}
          </div>

          {!hasActivity ? (
            <div className="dash-hero-actions">
              <Button icon={<Sun size={16} aria-hidden />} onClick={() => onNavigate('today')}>
                Open Today
              </Button>
              {win.goals.count === 0 ? (
                <Button variant="ghost" icon={<Target size={16} aria-hidden />} onClick={() => onNavigate('goals')}>
                  Set a goal
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>

        <ScoreGauge score={snapshot.score} delta={snapshot.delta} />
      </Card>

      <div className="dash-two">
        <Card>
          <CardHead
            title="Daily rhythm"
            sub={`One point per active day over the last ${DASH_WINDOW_DAYS} days, scored across plans, routines, and trackers. Days with nothing scheduled are left blank.`}
            right={
              rhythmAvg !== null ? (
                <div className="dash-head-stat">
                  <span>Active-day average</span>
                  <strong className="tabular">{rhythmAvg}%</strong>
                </div>
              ) : undefined
            }
          />
          {rhythmActiveDays === 0 ? (
            <EmptyState
              icon={<TrendingUp size={22} aria-hidden />}
              title="No rhythm yet"
              sub="Finish a task or log a routine and the line starts here."
            />
          ) : (
            <div className="dash-chart-body">
              <RhythmChart points={rhythm} today={today} />
            </div>
          )}
        </Card>

        <Card>
          <CardHead title="Balance" sub="How the four pillars compare over the same window." />
          {!hasBalance ? (
            <EmptyState
              icon={<Target size={22} aria-hidden />}
              title="No balance to draw yet"
              sub="Add a goal or log a routine and the shape appears."
            />
          ) : (
            <div className="dash-chart-body">
              <RadarChart items={balanceItems} />
              <p className="dash-footnote">Each point is a percentage. Goals reflect current progress.</p>
            </div>
          )}
        </Card>
      </div>

      <Card>
        <CardHead
          title="Consistency"
          sub={`Every mark you have logged over the last ${HEATMAP_WEEKS} weeks. Darker squares mean more done that day.`}
        />
        <div className="heatmap-layout">
          <div className="heatmap-main">
            <div className="heatmap-months" aria-hidden>
              {heatmap.weeks.map((week) => (
                <span key={week.start}>{week.monthLabel}</span>
              ))}
            </div>
            <div className="heatmap-body">
              <div className="heatmap-days" aria-hidden>
                {['Mon', '', 'Wed', '', 'Fri', '', 'Sun'].map((label, index) => (
                  <span key={index}>{label}</span>
                ))}
              </div>
              <div
                className="heatmap-grid"
                role="img"
                aria-label={`Activity over the last ${HEATMAP_WEEKS} weeks: ${heatmap.activeDays} active days out of ${heatmap.elapsedDays}, with a longest streak of ${heatmap.longestStreak} days.`}
              >
                {heatmap.weeks.flatMap((week) =>
                  week.days.map((day) => (
                    <span
                      key={day.iso}
                      className={`heat-cell ${day.future ? 'future' : ''}`}
                      data-level={day.level}
                      title={
                        day.future
                          ? undefined
                          : `${day.dateLabel}: ${day.count === 0 ? 'no activity' : day.breakdown}`
                      }
                      aria-hidden="true"
                    />
                  )),
                )}
              </div>
            </div>
            <div className="heatmap-legend" aria-hidden>
              <span>Less</span>
              {[0, 1, 2, 3, 4].map((level) => (
                <span key={level} className="heat-swatch" data-level={level} />
              ))}
              <span>More</span>
            </div>
          </div>

          <div className="heatmap-stats">
            <div className="heatmap-stat">
              <span className="heatmap-stat-label">Active days</span>
              <strong className="tabular">
                {heatmap.activeDays} <small>of {heatmap.elapsedDays}</small>
              </strong>
            </div>
            <div className="heatmap-stat">
              <span className="heatmap-stat-label">Longest streak</span>
              <strong className="tabular">
                {heatmap.longestStreak} <small>{heatmap.longestStreak === 1 ? 'day' : 'days'}</small>
              </strong>
            </div>
            <div className="heatmap-stat">
              <span className="heatmap-stat-label">Marks logged</span>
              <strong className="tabular">{heatmap.totalActivity}</strong>
            </div>
          </div>
        </div>
      </Card>

      <Card>
        <CardHead
          title="Trackers"
          sub="Seven days of daily counts against each target. Bars that reach the dashed line hit the target."
          right={
            <Button
              variant="ghost"
              className="btn-sm"
              icon={<ArrowUpRight size={14} aria-hidden />}
              onClick={() => onNavigate('trackers')}
            >
              Open trackers
            </Button>
          }
        />
        {trackers.length === 0 ? (
          <EmptyState
            icon={<Activity size={22} aria-hidden />}
            title="No trackers yet"
            sub="Add water, focus minutes, steps, or anything you count."
          />
        ) : (
          <div className="tracker-dash-list">
            {trackers.map((tracker) => (
              <TrackerRow key={tracker.id} tracker={tracker} today={today} />
            ))}
          </div>
        )}
      </Card>

      <div className="dash-two">
        <Card>
          <CardHead
            title="Goals"
            sub="Current progress across everything you are working toward."
            right={
              win.goals.avg !== null ? (
                <div className="dash-head-stat">
                  <span>Average</span>
                  <strong className="tabular">{win.goals.avg}%</strong>
                </div>
              ) : undefined
            }
          />
          {data.goals.length === 0 ? (
            <EmptyState
              icon={<Target size={22} aria-hidden />}
              title="No goals yet"
              sub="Name one thing that matters and give it a number."
            />
          ) : (
            <div className="dash-goal-list">
              {data.goals.map((goal) => (
                <div key={goal.id} className="dash-goal">
                  <div className="row-between dash-goal-top">
                    <span className="dash-goal-name">{goal.title}</span>
                    <strong className="tabular">{goal.progress}%</strong>
                  </div>
                  <div
                    className="progress"
                    role="progressbar"
                    aria-valuenow={goal.progress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`${goal.title} progress`}
                  >
                    <div className="progress-fill" style={{ width: '100%', transform: `scaleX(${goal.progress / 100})` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <CardHead
            title="Routines"
            sub="The last seven days. A filled dot means logged."
            right={
              routines.length > 0 ? (
                <div className="dash-head-stat">
                  <span>Current best</span>
                  <strong className="tabular">
                    {bestStreak} <small>{bestStreak === 1 ? 'day' : 'days'}</small>
                  </strong>
                </div>
              ) : undefined
            }
          />
          {routines.length === 0 ? (
            <EmptyState
              icon={<Repeat size={22} aria-hidden />}
              title="No routines yet"
              sub="Pick a few days and start small."
            />
          ) : (
            <div className="routine-dash">
              <div className="routine-dash-head" aria-hidden>
                <span>Habit</span>
                <div className="routine-dash-dots">
                  {routines[0].days.map((day) => (
                    <span key={day.iso}>{day.letter}</span>
                  ))}
                </div>
                <span className="routine-dash-streak-head">Streak</span>
              </div>
              {routines.map((routine) => (
                <div key={routine.id} className="routine-dash-row">
                  <span className="routine-dash-name">{routine.name}</span>
                  <div
                    className="routine-dash-dots"
                    role="img"
                    aria-label={`${routine.name}, last seven days: ${routine.days
                      .map((day) => (day.logged ? 'logged' : day.scheduled ? 'missed' : 'not scheduled'))
                      .join(', ')}`}
                  >
                    {routine.days.map((day) => (
                      <span
                        key={day.iso}
                        className={`routine-dot ${day.logged ? 'logged' : day.scheduled ? 'scheduled' : 'off'}`}
                        title={`${day.letter}: ${day.logged ? 'logged' : day.scheduled ? 'not logged' : 'not scheduled'}`}
                      />
                    ))}
                  </div>
                  <span className="routine-dash-streak tabular" aria-label={`${routine.streak} day streak`}>
                    {routine.streak}
                    <small>d</small>
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

function ScoreGauge({ score, delta }: { score: number | null; delta: number | null }) {
  const value = Math.max(0, Math.min(100, score ?? 0));
  const deltaClass = delta === null ? 'flat' : delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat';
  return (
    <div className="dash-gauge-wrap">
      <div
        className="dash-gauge"
        role="img"
        aria-label={score === null ? 'No life score yet' : `Life score ${score} out of 100`}
      >
        <svg viewBox="0 0 180 180" aria-hidden>
          <circle
            cx="90"
            cy="90"
            r={68}
            pathLength={100}
            strokeDasharray="75 100"
            transform="rotate(135 90 90)"
            className="gauge-track"
          />
          {score !== null ? (
            <circle
              cx="90"
              cy="90"
              r={68}
              pathLength={100}
              strokeDasharray={`${(value * 0.75).toFixed(2)} 100`}
              transform="rotate(135 90 90)"
              className="gauge-arc"
            />
          ) : null}
          <text x="90" y="95" textAnchor="middle" className="gauge-value">
            {score === null ? '—' : score}
            {score === null ? null : (
              <tspan className="gauge-pct" dx="1">
                %
              </tspan>
            )}
          </text>
          <text x="90" y="118" textAnchor="middle" className="gauge-caption">
            Life score
          </text>
        </svg>
      </div>
      {delta !== null ? (
        <span className={`dash-delta ${deltaClass}`}>
          {delta > 0 ? (
            <TrendingUp size={14} aria-hidden />
          ) : delta < 0 ? (
            <TrendingDown size={14} aria-hidden />
          ) : (
            <Minus size={14} aria-hidden />
          )}
          {delta > 0 ? `+${delta}` : delta} pts vs prior {DASH_WINDOW_DAYS} days
        </span>
      ) : (
        <span className="dash-delta flat">
          <Minus size={14} aria-hidden /> No earlier period to compare
        </span>
      )}
    </div>
  );
}

interface RhythmCoord extends RhythmPoint {
  x: number;
  y: number;
}

function smoothSegment(run: RhythmCoord[]): string {
  return run.slice(1).reduce((path, point, index) => {
    const prev = run[index];
    const dx = (point.x - prev.x) / 3;
    return `${path} C ${(prev.x + dx).toFixed(2)} ${prev.y.toFixed(2)}, ${(point.x - dx).toFixed(2)} ${point.y.toFixed(2)}, ${point.x.toFixed(2)} ${point.y.toFixed(2)}`;
  }, `M ${run[0].x.toFixed(2)} ${run[0].y.toFixed(2)}`);
}

function RhythmChart({ points, today }: { points: RhythmPoint[]; today: string }) {
  const W = 680;
  const H = 250;
  const padTop = 18;
  const padRight = 16;
  const padBottom = 34;
  const padLeft = 42;
  const innerW = W - padLeft - padRight;
  const innerH = H - padTop - padBottom;
  const baseY = padTop + innerH;
  const maxIndex = Math.max(1, points.length - 1);
  const coords: RhythmCoord[] = points.map((point, index) => ({
    ...point,
    x: padLeft + (index / maxIndex) * innerW,
    y: padTop + innerH - (Math.max(0, Math.min(100, point.score)) / 100) * innerH,
  }));

  // Days with nothing scheduled are gaps, not zeroes: only connect days that actually had a rhythm.
  const segments: RhythmCoord[][] = [];
  let run: RhythmCoord[] = [];
  for (const point of coords) {
    if (point.hasData) {
      run.push(point);
    } else if (run.length > 0) {
      segments.push(run);
      run = [];
    }
  }
  if (run.length > 0) segments.push(run);

  const active = coords.filter((point) => point.hasData);
  const xLabelIndices = Array.from(new Set([0, 3, 6, 9, points.length - 1])).filter(
    (index) => index >= 0 && index < coords.length,
  );
  const todayPoint = coords.find((point) => point.iso === today);
  const aria = points
    .map((point) => `${point.dayLabel} ${point.dateLabel}: ${point.hasData ? `${point.score}%` : 'no activity'}`)
    .join(', ');

  return (
    <svg
      className="rhythm-chart"
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={`Daily rhythm over the last ${points.length} days: ${aria}`}
    >
      <defs>
        <linearGradient id="rhythm-area-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" className="rhythm-stop-top" />
          <stop offset="100%" className="rhythm-stop-bottom" />
        </linearGradient>
      </defs>

      {[0, 50, 100].map((tick) => {
        const y = padTop + innerH - (tick / 100) * innerH;
        return (
          <g key={tick}>
            <line x1={padLeft} y1={y} x2={W - padRight} y2={y} className="rhythm-grid" />
            <text x={padLeft - 9} y={y + 4} textAnchor="end" className="rhythm-tick">
              {tick}
            </text>
          </g>
        );
      })}

      {todayPoint ? (
        <line x1={todayPoint.x} y1={padTop} x2={todayPoint.x} y2={baseY} className="rhythm-today-rule" />
      ) : null}

      {segments.map((segment) => {
        const first = segment[0];
        const last = segment[segment.length - 1];
        if (segment.length === 1) return null;
        const line = smoothSegment(segment);
        return (
          <g key={first.iso}>
            <path d={`${line} L ${last.x.toFixed(2)} ${baseY} L ${first.x.toFixed(2)} ${baseY} Z`} fill="url(#rhythm-area-fill)" />
            <path d={line} className="rhythm-line" />
          </g>
        );
      })}

      {active.map((point) => (
        <g key={point.iso}>
          <title>{`${point.dateLabel}: ${point.score}%`}</title>
          {point.iso === today ? <circle cx={point.x} cy={point.y} r={10} className="rhythm-dot-halo" /> : null}
          <circle cx={point.x} cy={point.y} r={point.iso === today ? 4.8 : 3.2} className="rhythm-dot" />
        </g>
      ))}

      {xLabelIndices.map((index) => {
        const point = coords[index];
        const anchor = index === 0 ? 'start' : index === coords.length - 1 ? 'end' : 'middle';
        return (
          <text key={point.iso} x={point.x} y={H - 9} textAnchor={anchor} className="rhythm-x-label">
            {point.iso === today ? 'Today' : point.dateLabel}
          </text>
        );
      })}
    </svg>
  );
}

function RadarChart({ items }: { items: BalanceItem[] }) {
  const W = 340;
  const H = 300;
  const cx = 170;
  const cy = 148;
  const R = 88;
  const angles = [-Math.PI / 2, 0, Math.PI / 2, Math.PI];
  const rings = [0.25, 0.5, 0.75, 1];

  const ringPoints = (fraction: number) =>
    angles
      .map(
        (angle) =>
          `${(cx + Math.cos(angle) * R * fraction).toFixed(1)},${(cy + Math.sin(angle) * R * fraction).toFixed(1)}`,
      )
      .join(' ');

  const dataPoints = angles.map((angle, index) => {
    const value = Math.max(0, Math.min(100, items[index]?.value ?? 0)) / 100;
    return [cx + Math.cos(angle) * R * value, cy + Math.sin(angle) * R * value] as const;
  });
  const hasShape = items.some((item) => (item.value ?? 0) > 0);
  const labelPositions = [
    { x: cx, y: 26, anchor: 'middle' as const, valueY: 43 },
    { x: cx + R + 14, y: cy - 4, anchor: 'start' as const, valueY: cy + 13 },
    { x: cx, y: cy + R + 17, anchor: 'middle' as const, valueY: cy + R + 34 },
    { x: cx - R - 14, y: cy - 4, anchor: 'end' as const, valueY: cy + 13 },
  ];
  const aria = items
    .map((item) => `${item.label} ${item.value === null ? 'no data' : `${item.value} percent`}`)
    .join(', ');

  return (
    <svg className="radar-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Balance: ${aria}`}>
      {rings.map((fraction) => (
        <polygon
          key={fraction}
          points={ringPoints(fraction)}
          className={`radar-ring ${fraction === 1 ? 'outer' : ''}`}
        />
      ))}
      {angles.map((angle, index) => (
        <line
          key={index}
          x1={cx}
          y1={cy}
          x2={cx + Math.cos(angle) * R}
          y2={cy + Math.sin(angle) * R}
          className="radar-axis"
        />
      ))}
      {hasShape ? (
        <>
          <polygon
            points={dataPoints.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')}
            className="radar-shape"
          />
          {dataPoints.map(([x, y], index) => (
            <circle key={index} cx={x} cy={y} r={3.4} className="radar-dot" />
          ))}
        </>
      ) : null}
      {items.map((item, index) => {
        const pos = labelPositions[index];
        return (
          <g key={item.key}>
            <text x={pos.x} y={pos.y} textAnchor={pos.anchor} className="radar-label">
              {item.label}
            </text>
            <text x={pos.x} y={pos.valueY} textAnchor={pos.anchor} className="radar-value">
              {item.value === null ? '—' : `${item.value}%`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function TrackerRow({ tracker, today }: { tracker: TrackerSummary; today: string }) {
  const todayLabel = `Today: ${formatValue(tracker.today)} of ${formatValue(tracker.target)}${
    tracker.unit ? ` ${tracker.unit}` : ''
  }`;
  const avgLabel =
    tracker.avg === null ? '—' : `${formatValue(tracker.avg)}${tracker.unit ? ` ${tracker.unit}` : ''}`;
  const targetBottom = (tracker.target / tracker.max) * 100;

  return (
    <div className="tracker-dash-row">
      <div className="tracker-dash-info">
        <h3 className="tracker-dash-name">{tracker.name}</h3>
        <p className="tracker-dash-today">{todayLabel}</p>
      </div>

      <div className="tracker-dash-chart">
        <div
          className="tracker-dash-bars"
          role="img"
          aria-label={`${tracker.name}, last seven days: ${tracker.days
            .map((day) => `${day.label} ${day.logged ? formatValue(day.value) : 'not logged'}`)
            .join(', ')}. Daily target ${formatValue(tracker.target)}${tracker.unit ? ` ${tracker.unit}` : ''}.`}
        >
          <span className="tracker-dash-target" style={{ bottom: `${targetBottom}%` }} />
          {tracker.days.map((day) => {
            const height = day.value > 0 ? Math.max(6, (day.value / tracker.max) * 100) : 2;
            return (
              <span
                key={day.iso}
                className={`tracker-dash-bar ${day.hit ? 'hit' : ''} ${day.iso === today ? 'today' : ''} ${
                  day.logged ? '' : 'empty'
                }`}
                style={{ height: `${height}%` }}
                title={`${day.label}: ${day.logged ? formatValue(day.value) : 'not logged'}`}
              />
            );
          })}
        </div>
        <div className="tracker-dash-days" aria-hidden>
          {tracker.days.map((day) => (
            <span key={day.iso} className={day.iso === today ? 'today' : ''}>
              {day.label}
            </span>
          ))}
        </div>
      </div>

      <div className="tracker-dash-stats">
        <div>
          <span>7-day average</span>
          <strong className="tabular">{avgLabel}</strong>
        </div>
        <div>
          <span>On target</span>
          <strong className="tabular">
            {tracker.loggedDays === 0 ? '—' : `${tracker.hits} of ${tracker.loggedDays} days`}
          </strong>
        </div>
      </div>
    </div>
  );
}
