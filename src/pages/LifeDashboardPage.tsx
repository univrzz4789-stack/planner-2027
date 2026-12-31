import type { ReactNode } from 'react';
import { useMemo } from 'react';
import {
  ArrowUpRight,
  Minus,
  Pencil,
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
  dashboardSnapshot,
  habitWeekRows,
  habitWeekSummary,
  lifeHeadline,
  trackerSummaries,
  weekTaskSummary,
  yearSummary,
  type DashboardSnapshot,
  type TrackerSummary,
  type WeekHabitRow,
  type WeekHabitSummary,
  type WeekTaskSummary,
} from '@/lib/dashboard';
import { Button, Card } from '@/components/ui';

type DashTarget = 'today' | 'goals' | 'trackers' | 'habits' | 'plan' | 'settings';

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

function timeLeftLabel(daysLeft: number): string {
  if (daysLeft <= 0) return 'Final day';
  if (daysLeft === 1) return '1 day left';
  if (daysLeft < 7) return `${daysLeft} days left`;
  const weeks = Math.ceil(daysLeft / 7);
  return weeks === 1 ? '1 week left' : `${weeks} weeks left`;
}

export function LifeDashboardPage({ onNavigate }: { onNavigate: (page: DashTarget) => void }) {
  const data = usePlannerStore((state) => state.data);
  const today = todayISO();

  const snapshot = useMemo(() => dashboardSnapshot(data, today), [data, today]);
  const tasksWeek = useMemo(() => weekTaskSummary(data, today), [data, today]);
  const habitsWeek = useMemo(() => habitWeekSummary(data, today), [data, today]);
  const habitRows = useMemo(() => habitWeekRows(data, today), [data, today]);
  const trackers = useMemo(() => trackerSummaries(data, today), [data, today]);
  const heatmap = useMemo(() => consistencyHeatmap(data, today), [data, today]);
  const year = useMemo(() => yearSummary(data, today), [data, today]);

  const win = snapshot.window;
  const visionQuote = data.profile.tagline.trim() || 'A quiet year, built one day at a time.';
  const hasActivity = win.tasks.total > 0 || win.habits.scheduled > 0 || win.trackers.entries > 0;

  const balanceItems: BalanceItem[] = [
    { key: 'tasks', label: 'Plans', value: win.pillars.tasks },
    { key: 'habits', label: 'Routines', value: win.pillars.habits },
    { key: 'trackers', label: 'Trackers', value: win.pillars.trackers },
    { key: 'goals', label: 'Goals', value: win.pillars.goals },
  ];
  const hasBalance = balanceItems.some((item) => item.value !== null);

  const numberTiles: { label: string; value: string; unit?: string }[] = [
    { label: 'Tasks done', value: formatValue(year.tasksDone) },
    { label: 'Routine check-ins', value: formatValue(year.routineLogs) },
    { label: 'Targets hit', value: formatValue(year.trackerHits) },
    { label: 'Active days', value: formatValue(year.activeDays) },
    { label: 'Goal average', value: year.goalAvg === null ? '—' : `${year.goalAvg}%` },
    { label: 'Journal entries', value: formatValue(year.journalEntries) },
    { label: 'Reflections', value: formatValue(year.reflections) },
    {
      label: 'Best streak',
      value: formatValue(year.longestStreak),
      unit: year.longestStreak === 1 ? 'day' : 'days',
    },
  ];

  const trackerLogged = trackers.reduce((sum, tracker) => sum + tracker.loggedDays, 0);
  const trackerHits = trackers.reduce((sum, tracker) => sum + tracker.hits, 0);
  const trackerPct = trackerLogged > 0 ? Math.round((trackerHits / trackerLogged) * 100) : null;

  const HABIT_PREVIEW_LIMIT = 4;
  const habitGroups = [
    { key: 'daily', label: 'Every day', rows: habitRows.filter((row) => row.cadence === 'daily') },
    { key: 'selected', label: 'Scheduled days', rows: habitRows.filter((row) => row.cadence === 'selected') },
  ].filter((group) => group.rows.length > 0);
  const shownHabitCount = habitGroups.reduce((sum, group) => sum + Math.min(group.rows.length, HABIT_PREVIEW_LIMIT), 0);
  const hiddenHabitCount = Math.max(0, habitRows.length - shownHabitCount);

  return (
    <div className="dash-board">
      <div className="bento-grid">
        <Card className="bento-card bento-vision">
          <div className="bento-vision-copy">
            <BentoHead
              kicker="Project you · Vision"
              right={
                <button
                  type="button"
                  className="bento-open"
                  onClick={() => onNavigate('settings')}
                  aria-label="Edit profile and vision"
                  title="Edit profile and vision"
                >
                  <Pencil size={13} aria-hidden />
                </button>
              }
            />
            <h2 className="bento-quote dash-tagline">{visionQuote}</h2>
            <p className="bento-vision-sub dash-hero-sub">{heroSentence(snapshot)}</p>
            <div className="bento-vision-foot">
              <DeltaChip delta={snapshot.delta} />
              {!hasActivity ? (
                <div className="dash-hero-actions bento-hero-actions">
                  <Button icon={<Sun size={15} aria-hidden />} onClick={() => onNavigate('today')}>
                    Open Today
                  </Button>
                  {win.goals.count === 0 ? (
                    <Button variant="ghost" icon={<Target size={15} aria-hidden />} onClick={() => onNavigate('goals')}>
                      Set a goal
                    </Button>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
          <div className="bento-score">
            <ScoreGauge score={snapshot.score} />
            <div className="bento-score-copy">
              <span className="bento-score-label">Life score</span>
              <span className="bento-score-headline">{lifeHeadline(snapshot.score)}</span>
            </div>
          </div>
        </Card>

        <Card className="bento-card bento-numbers">
          <BentoHead kicker="The year so far" title={`${year.year} in numbers`} />
          <div className="number-grid">
            {numberTiles.map((tile) => (
              <div key={tile.label} className="number-tile">
                <span className="number-value">
                  {tile.value}
                  {tile.unit ? <small>{tile.unit}</small> : null}
                </span>
                <span className="number-label">{tile.label}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="bento-card bento-tasks">
          <BentoHead
            kicker="This week"
            title="Tasks"
            right={
              <>
                <MiniRing value={tasksWeek.pct} />
                <OpenLink label="Open Plan" onClick={() => onNavigate('plan')} />
              </>
            }
          />
          {tasksWeek.planned === 0 ? (
            <p className="bento-empty">
              Nothing planned this week.{' '}
              <InlineLink onClick={() => onNavigate('plan')}>Open Plan</InlineLink>
            </p>
          ) : (
            <>
              <p className="bento-stat-line">
                {tasksWeek.total > 0 ? (
                  <>
                    <strong className="tabular">{formatValue(tasksWeek.done)}</strong> of{' '}
                    <strong className="tabular">{formatValue(tasksWeek.total)}</strong> done
                  </>
                ) : (
                  <>
                    <strong className="tabular">{formatValue(tasksWeek.planned)}</strong> planned
                  </>
                )}
              </p>
              <TaskWeekStrip summary={tasksWeek} />
            </>
          )}
        </Card>

        <Card className="bento-card bento-habits">
          <BentoHead
            kicker="This week"
            title="Habits"
            right={<OpenLink label="Open Habits" onClick={() => onNavigate('habits')} />}
          />
          {habitRows.length === 0 ? (
            <p className="bento-empty">
              No habits yet. <InlineLink onClick={() => onNavigate('habits')}>Add a habit</InlineLink>
            </p>
          ) : habitsWeek.scheduled === 0 ? (
            <p className="bento-empty">
              Nothing scheduled yet this week.{' '}
              <InlineLink onClick={() => onNavigate('habits')}>Open Habits</InlineLink>
            </p>
          ) : (
            <>
              <p className="bento-stat-line">
                <strong className="tabular">{habitsWeek.pct ?? 0}%</strong> done
                <span className="bento-stat-extra">
                  {' '}
                  · {habitsWeek.logged} of {habitsWeek.scheduled}
                </span>
              </p>
              <HabitWeekChart summary={habitsWeek} />
            </>
          )}
        </Card>

        <Card className="bento-card bento-balance">
          <BentoHead kicker={`${year.year} · ${timeLeftLabel(year.daysLeft)}`} title="Life balance" />
          <div className="bento-heatmap">
            <div className="heatmap-months" aria-hidden>
              {heatmap.weeks.map((week) => (
                <span key={week.start}>{week.monthLabel}</span>
              ))}
            </div>
            <div
              className="heatmap-grid bento-heatmap-grid"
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
            <div className="bento-heatmap-meta">
              <p className="bento-heatmap-stats">
                <strong className="tabular">{heatmap.activeDays}</strong> of{' '}
                <span className="tabular">{heatmap.elapsedDays}</span> active days
                <span className="bento-dot-sep" aria-hidden>·</span>
                <strong className="tabular">{heatmap.totalActivity}</strong> marks
                <span className="bento-dot-sep" aria-hidden>·</span>
                <span className="bento-nowrap">
                  <strong className="tabular">{heatmap.longestStreak}</strong>-day best streak
                </span>
              </p>
              <div className="heatmap-legend" aria-hidden>
                <span>Less</span>
                {[0, 1, 2, 3, 4].map((level) => (
                  <span key={level} className="heat-swatch" data-level={level} />
                ))}
                <span>More</span>
              </div>
            </div>
          </div>
          <div className="bento-balance-body">
            {hasBalance ? (
              <BalanceWheel items={balanceItems} />
            ) : (
              <p className="bento-empty">Log a plan, routine, or tracker and your balance appears.</p>
            )}
          </div>
        </Card>

        <Card className="bento-card bento-routines">
          <BentoHead
            kicker="This week"
            title={hiddenHabitCount > 0 ? 'Habits' : 'All habits'}
            right={<OpenLink label="Open Habits" onClick={() => onNavigate('habits')} />}
          />
          {habitRows.length === 0 ? (
            <p className="bento-empty">
              No habits yet. <InlineLink onClick={() => onNavigate('habits')}>Add a habit</InlineLink>
            </p>
          ) : (
            <>
              <div className="habit-groups">
                {habitGroups.map((group) => {
                  const groupLogged = group.rows.reduce((sum, row) => sum + row.logged, 0);
                  const groupScheduled = group.rows.reduce((sum, row) => sum + row.scheduled, 0);
                  return (
                    <div className="habit-group" key={group.key}>
                      <div className="habit-group-head">
                        <span>{group.label}</span>
                        <span className="tabular">
                          {groupLogged}/{groupScheduled}
                        </span>
                      </div>
                      {[...group.rows]
                        .sort((a, b) => b.streak - a.streak || b.logged - a.logged)
                        .slice(0, HABIT_PREVIEW_LIMIT)
                        .map((row) => (
                          <HabitRow key={row.id} row={row} />
                        ))}
                    </div>
                  );
                })}
              </div>
              <p className="bento-footnote">
                {habitsWeek.bestStreak > 0 ? (
                  <>
                    Best current streak <strong className="tabular">{habitsWeek.bestStreak}</strong>{' '}
                    {habitsWeek.bestStreak === 1 ? 'day' : 'days'}
                  </>
                ) : (
                  'No streak yet — one mark starts it.'
                )}
                {hiddenHabitCount > 0 ? (
                  <>
                    {' · '}
                    <InlineLink onClick={() => onNavigate('habits')}>+{hiddenHabitCount} more in Habits</InlineLink>
                  </>
                ) : null}
              </p>
            </>
          )}
        </Card>

        <Card className="bento-card bento-goals">
          <BentoHead
            kicker="The year"
            title="Goals"
            right={
              <>
                {win.goals.avg !== null ? (
                  <span className="bento-head-value tabular" title="Average goal progress">
                    {win.goals.avg}%
                  </span>
                ) : null}
                <OpenLink label="Open Goals" onClick={() => onNavigate('goals')} />
              </>
            }
          />
          {data.goals.length === 0 ? (
            <p className="bento-empty">
              No goals yet. <InlineLink onClick={() => onNavigate('goals')}>Set a goal</InlineLink>
            </p>
          ) : (
            <div className="bento-goal-list">
              {data.goals.slice(0, 3).map((goal) => (
                <div className="bento-goal dash-goal" key={goal.id} title={goal.why || undefined}>
                  <div className="bento-goal-top">
                    <span className="bento-goal-name">{goal.title}</span>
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
                    <div
                      className="progress-fill"
                      style={{ width: '100%', transform: `scaleX(${goal.progress / 100})` }}
                    />
                  </div>
                </div>
              ))}
              {data.goals.length > 3 ? (
                <p className="bento-more">+{data.goals.length - 3} more in Goals</p>
              ) : null}
            </div>
          )}
        </Card>

        <Card className="bento-card bento-trackers">
          <BentoHead
            kicker={trackers.length > 3 ? `Last 7 days · +${trackers.length - 3} more in Trackers` : 'Last 7 days'}
            title="Trackers"
            right={
              <>
                {trackerPct !== null ? (
                  <span
                    className="bento-head-value tabular"
                    title="On target for logged days this week"
                  >
                    {trackerPct}%
                  </span>
                ) : null}
                <OpenLink label="Open Trackers" onClick={() => onNavigate('trackers')} />
              </>
            }
          />
          {trackers.length === 0 ? (
            <p className="bento-empty">
              No trackers yet.{' '}
              <InlineLink onClick={() => onNavigate('trackers')}>Add a tracker</InlineLink>
            </p>
          ) : (
            <div className="bento-tracker-list">
              {trackers.slice(0, 3).map((tracker) => (
                <TrackerRow key={tracker.id} tracker={tracker} today={today} />
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

function BentoHead({ kicker, title, right }: { kicker: string; title?: string; right?: ReactNode }) {
  return (
    <div className="bento-head">
      <div className="bento-head-copy">
        <p className="bento-kicker">{kicker}</p>
        {title ? <h2 className="bento-title">{title}</h2> : null}
      </div>
      {right ? <div className="bento-head-right">{right}</div> : null}
    </div>
  );
}

function OpenLink({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" className="bento-open" onClick={onClick} aria-label={label} title={label}>
      <ArrowUpRight size={14} aria-hidden />
    </button>
  );
}

function InlineLink({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className="bento-inline-link" onClick={onClick}>
      {children}
    </button>
  );
}

function ScoreGauge({ score }: { score: number | null }) {
  const value = Math.max(0, Math.min(100, score ?? 0));
  return (
    <div
      className="dash-gauge"
      role="img"
      aria-label={score === null ? 'No life score yet' : `Life score ${score} out of 100`}
    >
      <svg viewBox="0 0 120 120" aria-hidden>
        <circle
          cx="60"
          cy="60"
          r="48"
          pathLength={100}
          strokeDasharray="75 100"
          transform="rotate(135 60 60)"
          className="gauge-track"
        />
        {score !== null ? (
          <circle
            cx="60"
            cy="60"
            r="48"
            pathLength={100}
            strokeDasharray={`${(value * 0.75).toFixed(2)} 100`}
            transform="rotate(135 60 60)"
            className="gauge-arc"
          />
        ) : null}
        <text x="60" y="66" textAnchor="middle" className="gauge-value">
          {score === null ? '—' : score}
          {score === null ? null : (
            <tspan className="gauge-pct" dx="1">
              %
            </tspan>
          )}
        </text>
      </svg>
    </div>
  );
}

function DeltaChip({ delta }: { delta: number | null }) {
  const deltaClass = delta === null ? 'flat' : delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat';
  return (
    <span className={`dash-delta ${deltaClass}`}>
      {delta === null ? (
        <Minus size={13} aria-hidden />
      ) : delta > 0 ? (
        <TrendingUp size={13} aria-hidden />
      ) : delta < 0 ? (
        <TrendingDown size={13} aria-hidden />
      ) : (
        <Minus size={13} aria-hidden />
      )}
      {delta === null
        ? 'No earlier period to compare'
        : `${delta > 0 ? `+${delta}` : delta} pts vs prior ${DASH_WINDOW_DAYS} days`}
    </span>
  );
}

function MiniRing({ value }: { value: number | null }) {
  const clamped = Math.max(0, Math.min(100, value ?? 0));
  return (
    <div
      className="mini-ring"
      role="img"
      aria-label={value === null ? 'No tasks due yet' : `${clamped}% of tasks done`}
    >
      <svg viewBox="0 0 44 44" aria-hidden>
        <circle cx="22" cy="22" r="18" className="mini-ring-track" />
        {value !== null ? (
          <circle
            cx="22"
            cy="22"
            r="18"
            className="mini-ring-value"
            strokeDasharray={`${((clamped / 100) * 113.1).toFixed(2)} 113.1`}
            transform="rotate(-90 22 22)"
          />
        ) : null}
        <text x="22" y="25.5" textAnchor="middle" className="mini-ring-text">
          {value === null ? '—' : `${clamped}%`}
        </text>
      </svg>
    </div>
  );
}

function TaskWeekStrip({ summary }: { summary: WeekTaskSummary }) {
  const maxPips = 5;
  return (
    <div
      className="task-week"
      role="img"
      aria-label={`Tasks this week: ${summary.days
        .map(
          (day) =>
            `${day.dateLabel}: ${day.total === 0 ? 'no tasks' : `${day.done} of ${day.total} done`}`,
        )
        .join(', ')}.`}
    >
      {summary.days.map((day) => {
        const shown = Math.min(maxPips, day.total);
        const extra = day.total - shown;
        return (
          <div
            key={day.iso}
            className={`task-week-day ${day.isToday ? 'today' : ''} ${day.future ? 'future' : ''}`}
            title={`${day.dateLabel}: ${day.total === 0 ? 'no tasks' : `${day.done} of ${day.total} done`}`}
          >
            <div className="task-week-pips" aria-hidden>
              {Array.from({ length: shown }, (_, index) => (
                <span key={index} className={`task-pip ${index < day.done ? 'done' : 'open'}`} />
              ))}
              {extra > 0 ? <span className="task-pip-more">+{extra}</span> : null}
            </div>
            <span className="task-week-letter" aria-hidden>
              {day.letter}
            </span>
          </div>
        );
      })}
    </div>
  );
}

interface ChartPoint {
  x: number;
  y: number;
}

function smoothLine(points: ChartPoint[]): string {
  if (points.length === 1) return `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  return points.slice(1).reduce((path, point, index) => {
    const prev = points[index];
    const dx = (point.x - prev.x) / 3;
    return `${path} C ${(prev.x + dx).toFixed(2)} ${prev.y.toFixed(2)}, ${(point.x - dx).toFixed(2)} ${point.y.toFixed(2)}, ${point.x.toFixed(2)} ${point.y.toFixed(2)}`;
  }, `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`);
}

function HabitWeekChart({ summary }: { summary: WeekHabitSummary }) {
  const W = 240;
  const H = 104;
  const padX = 4;
  const padTop = 10;
  const padBottom = 8;
  const innerH = H - padTop - padBottom;
  const baseY = padTop + innerH;

  const coords = summary.days.map((day, index) => ({
    ...day,
    x: padX + (index / 6) * (W - padX * 2),
    y: padTop + innerH - ((day.pct ?? 0) / 100) * innerH,
  }));
  const segments: (typeof coords)[] = [];
  let run: typeof coords = [];
  for (const point of coords) {
    if (point.pct !== null) run.push(point);
    else if (run.length > 0) {
      segments.push(run);
      run = [];
    }
  }
  if (run.length > 0) segments.push(run);

  const aria = summary.days
    .map(
      (day) =>
        `${day.dateLabel}: ${
          day.future ? 'upcoming' : day.pct === null ? 'no routines scheduled' : `${day.pct}%`
        }`,
    )
    .join(', ');

  return (
    <div className="habit-week">
      <svg
        className="habit-week-chart"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`Habits this week: ${aria}.`}
      >
        <defs>
          <linearGradient id="habit-area-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" className="habit-stop-top" />
            <stop offset="100%" className="habit-stop-bottom" />
          </linearGradient>
        </defs>
        {[50, 100].map((tick) => {
          const y = padTop + innerH - (tick / 100) * innerH;
          return <line key={tick} x1={padX} y1={y} x2={W - padX} y2={y} className="habit-grid" />;
        })}
        {segments.map((segment) => {
          const line = smoothLine(segment);
          const first = segment[0];
          const last = segment[segment.length - 1];
          const area =
            segment.length > 1
              ? `${line} L ${last.x.toFixed(2)} ${baseY} L ${first.x.toFixed(2)} ${baseY} Z`
              : '';
          return (
            <g key={first.iso}>
              {area ? <path d={area} fill="url(#habit-area-fill)" /> : null}
              {segment.length > 1 ? <path d={line} className="habit-line" /> : null}
            </g>
          );
        })}
        {coords
          .filter((point) => point.pct !== null)
          .map((point) => (
            <g key={point.iso}>
              <title>{`${point.dateLabel}: ${point.pct}%`}</title>
              {point.isToday ? (
                <circle cx={point.x} cy={point.y} r={7.5} className="habit-dot-halo" />
              ) : null}
              <circle
                cx={point.x}
                cy={point.y}
                r={point.isToday ? 3.4 : 2.4}
                className="habit-dot"
              />
            </g>
          ))}
      </svg>
      <div className="habit-week-days" aria-hidden>
        {summary.days.map((day) => (
          <span
            key={day.iso}
            className={`${day.isToday ? 'today' : ''} ${day.future ? 'future' : ''}`}
          >
            {day.letter}
          </span>
        ))}
      </div>
    </div>
  );
}

function HabitRow({ row }: { row: WeekHabitRow }) {
  const dayLabel = (day: WeekHabitRow['days'][number]) =>
    !day.scheduled
      ? 'not scheduled'
      : day.future
        ? 'upcoming'
        : day.logged
          ? 'logged'
          : 'not logged';
  return (
    <div className="bento-habit-row">
      <div className="bento-habit-top">
        <span className="bento-habit-name" title={row.name}>
          {row.name}
        </span>
        <span className="bento-habit-count tabular">
          {row.logged}/{row.scheduled}
        </span>
      </div>
      <div
        className="bento-habit-dots"
        role="img"
        aria-label={`${row.name}, this week: ${row.days
          .map((day) => `${day.dateLabel} ${dayLabel(day)}`)
          .join(', ')}`}
      >
        {row.days.map((day) => (
          <span
            key={day.iso}
            className={`routine-dot ${day.logged ? 'logged' : day.scheduled ? 'scheduled' : 'off'} ${
              day.future ? 'future' : ''
            }`}
            title={`${day.letter}: ${dayLabel(day)}`}
          />
        ))}
      </div>
    </div>
  );
}

const WHEEL_QUADS = [
  { start: 180, end: 270, opacity: 1, x: 8, anchor: 'start' as const, valueY: 30, labelY: 42 },
  { start: 270, end: 360, opacity: 0.72, x: 220, anchor: 'end' as const, valueY: 30, labelY: 42 },
  { start: 0, end: 90, opacity: 0.5, x: 220, anchor: 'end' as const, valueY: 134, labelY: 146 },
  { start: 90, end: 180, opacity: 0.34, x: 8, anchor: 'start' as const, valueY: 134, labelY: 146 },
];

function BalanceWheel({ items }: { items: BalanceItem[] }) {
  const W = 228;
  const H = 160;
  const cx = 114;
  const cy = 80;
  const R = 61;
  const gap = 9;

  const polar = (angle: number, radius = R) => {
    const rad = (angle * Math.PI) / 180;
    return [cx + Math.cos(rad) * radius, cy + Math.sin(rad) * radius] as const;
  };
  const arc = (from: number, to: number) => {
    const [x1, y1] = polar(from);
    const [x2, y2] = polar(to);
    const large = to - from > 180 ? 1 : 0;
    return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${R} ${R} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
  };

  const aria = items
    .map((item) => `${item.label} ${item.value === null ? 'no data' : `${item.value} percent`}`)
    .join(', ');

  return (
    <svg
      className="balance-wheel"
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={`Life balance over the last ${DASH_WINDOW_DAYS} days: ${aria}.`}
    >
      <text x={cx} y={cy - 1} textAnchor="middle" className="wheel-center-value">
        {DASH_WINDOW_DAYS} days
      </text>
      <text x={cx} y={cy + 11} textAnchor="middle" className="wheel-center-label">
        window
      </text>
      {items.map((item, index) => {
        const quad = WHEEL_QUADS[index % WHEEL_QUADS.length];
        const fullFrom = quad.start + gap;
        const fullTo = quad.end - gap;
        const fraction = Math.max(0, Math.min(100, item.value ?? 0)) / 100;
        const progressTo = fullFrom + fraction * (fullTo - fullFrom);
        return (
          <g key={item.key}>
            <path d={arc(fullFrom, fullTo)} className="wheel-track" />
            {fraction > 0 ? (
              <path
                d={arc(fullFrom, progressTo)}
                className="wheel-fill"
                style={{ strokeOpacity: quad.opacity }}
              />
            ) : null}
            <text x={quad.x} y={quad.valueY} textAnchor={quad.anchor} className="wheel-value">
              {item.value === null ? '—' : `${item.value}%`}
            </text>
            <text x={quad.x} y={quad.labelY} textAnchor={quad.anchor} className="wheel-label">
              {item.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function TrackerRow({ tracker, today }: { tracker: TrackerSummary; today: string }) {
  const todayLabel = `${formatValue(tracker.today)}/${formatValue(tracker.target)}`;
  const targetBottom = Math.max(0, Math.min(100, (tracker.target / tracker.max) * 100));
  return (
    <div className="bento-tracker-row">
      <div className="bento-tracker-head">
        <span
          className="bento-tracker-name"
          title={tracker.unit ? `${tracker.name} (${tracker.unit})` : tracker.name}
        >
          {tracker.name}
        </span>
        <span
          className="bento-tracker-today tabular"
          title={`Today: ${formatValue(tracker.today)} of ${formatValue(tracker.target)}${
            tracker.unit ? ` ${tracker.unit}` : ''
          }`}
        >
          {todayLabel}
        </span>
      </div>
      <div
        className="bento-tracker-bars"
        role="img"
        aria-label={`${tracker.name}, last seven days: ${tracker.days
          .map((day) => `${day.label} ${day.logged ? formatValue(day.value) : 'not logged'}`)
          .join(', ')}. Daily target ${formatValue(tracker.target)}${tracker.unit ? ` ${tracker.unit}` : ''}.`}
      >
        <span
          className="bento-tracker-target"
          style={{ bottom: `${targetBottom}%` }}
          aria-hidden
        />
        {tracker.days.map((day) => {
          const height = day.value > 0 ? Math.max(8, (day.value / tracker.max) * 100) : 3;
          return (
            <span
              key={day.iso}
              className={`bento-tracker-bar ${day.hit ? 'hit' : ''} ${
                day.iso === today ? 'today' : ''
              } ${day.logged ? '' : 'empty'}`}
              style={{ height: `${height}%` }}
              title={`${day.label}: ${day.logged ? formatValue(day.value) : 'not logged'}`}
            />
          );
        })}
      </div>
      <div className="bento-tracker-days" aria-hidden>
        {tracker.days.map((day) => (
          <span key={day.iso} className={day.iso === today ? 'today' : ''}>
            {day.label}
          </span>
        ))}
      </div>
    </div>
  );
}
