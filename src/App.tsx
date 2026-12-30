import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Activity,
  CalendarDays,
  Layers,
  LayoutDashboard,
  Moon,
  NotebookPen,
  Repeat,
  Settings as SettingsIcon,
  Sun,
  Target,
  TrendingUp,
} from 'lucide-react';
import { usePlannerStore } from '@/store';
import { useSyncEngine } from '@/lib/sync';
import { isLicenseGateRequired, useLicenseAutoCheck, useLicenseStore } from '@/lib/license';
import { todayISO, prettyDate } from '@/lib/dates';
import { resolveSceneCss } from '@/lib/backdrop';
import { Avatar, Switch } from '@/components/ui';
import { LogoMark } from '@/components/Brand';
import { LicenseGate } from '@/components/LicenseGate';
import { LifeDashboardPage } from '@/pages/LifeDashboardPage';
import { TodayPage } from '@/pages/TodayPage';
import { PlanPage } from '@/pages/PlanPage';
import { GoalsPage } from '@/pages/GoalsPage';
import { HabitsPage } from '@/pages/HabitsPage';
import { TrackersPage } from '@/pages/TrackersPage';
import { ReflectPage } from '@/pages/ReflectPage';
import { InsightsPage } from '@/pages/InsightsPage';
import { SettingsPage } from '@/pages/SettingsPage';

type PageId =
  | 'dashboard'
  | 'today'
  | 'plan'
  | 'goals'
  | 'habits'
  | 'trackers'
  | 'reflect'
  | 'insights'
  | 'settings';

const NAV: { id: PageId; label: string; icon: typeof Sun }[] = [
  { id: 'dashboard', label: 'Life Dashboard', icon: LayoutDashboard },
  { id: 'today', label: 'Today', icon: Sun },
  { id: 'plan', label: 'Plan', icon: CalendarDays },
  { id: 'goals', label: 'Goals', icon: Target },
  { id: 'habits', label: 'Habits', icon: Repeat },
  { id: 'trackers', label: 'Trackers', icon: Activity },
  { id: 'reflect', label: 'Reflect', icon: NotebookPen },
  { id: 'insights', label: 'Insights', icon: TrendingUp },
  { id: 'settings', label: 'Settings', icon: SettingsIcon },
];

const PAGE_META: Record<PageId, { title: string; sub: string }> = {
  dashboard: { title: 'Life Dashboard', sub: 'A living read on your plans, routines, trackers, and goals.' },
  today: { title: 'Today', sub: 'Tasks, habits, and how the day is going.' },
  plan: { title: 'Plan', sub: 'Pick a day, set its tasks, and see which routines run.' },
  goals: { title: 'Goals', sub: 'A few things that matter, with honest progress.' },
  habits: { title: 'Habits', sub: 'Log the days you planned. Streaks count scheduled days only.' },
  trackers: { title: 'Trackers', sub: 'Daily counts against a target you choose.' },
  reflect: { title: 'Reflect', sub: 'Three lines to close the day, plus free journaling.' },
  insights: { title: 'Insights', sub: 'What the last seven days add up to.' },
  settings: { title: 'Settings', sub: 'Profile, appearance, phone + laptop sync, and your data.' },
};

const PAGE_IDS: PageId[] = NAV.map((item) => item.id);

/** Hash routing keeps refresh, deep links, and Back/Forward working without a router dependency. */
function pageFromHash(): PageId {
  const raw = window.location.hash.replace(/^#\/?/, '').toLowerCase();
  return (PAGE_IDS as string[]).includes(raw) ? (raw as PageId) : 'dashboard';
}

export default function App() {
  const data = usePlannerStore((state) => state.data);
  const sync = usePlannerStore((state) => state.sync);
  const mutate = usePlannerStore((state) => state.mutate);
  const licenseStatus = useLicenseStore((state) => state.status);
  const [page, setPageState] = useState<PageId>(() => pageFromHash());
  const mobileNavRef = useRef<HTMLElement | null>(null);

  useSyncEngine();
  useLicenseAutoCheck();

  const setPage = useCallback((next: PageId) => {
    setPageState(next);
    const target = `#/${next}`;
    if (window.location.hash !== target) window.history.pushState(null, '', target);
  }, []);

  useEffect(() => {
    if (!window.location.hash) window.history.replaceState(null, '', '#/dashboard');
    const syncFromLocation = () => setPageState(pageFromHash());
    window.addEventListener('popstate', syncFromLocation);
    window.addEventListener('hashchange', syncFromLocation);
    return () => {
      window.removeEventListener('popstate', syncFromLocation);
      window.removeEventListener('hashchange', syncFromLocation);
    };
  }, []);

  // A new page starts at the top, and its pill scrolls into view on small screens.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    const nav = mobileNavRef.current;
    const active = nav?.querySelector<HTMLElement>('.nav-item.active');
    if (!nav || !active || nav.scrollWidth <= nav.clientWidth) return;
    const navRect = nav.getBoundingClientRect();
    const activeRect = active.getBoundingClientRect();
    const target = nav.scrollLeft + (activeRect.left - navRect.left) - (nav.clientWidth - activeRect.width) / 2;
    nav.scrollTo({ left: Math.max(0, target), behavior: 'smooth' });
  }, [page]);

  const settings = data.settings;
  const background = settings.background;

  // Apply the backdrop before paint so the scene behind the glass updates with no flash.
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = settings.mode;
    root.dataset.glass = settings.clearGlass ? 'clear' : 'frosted';
    const scene = resolveSceneCss(background, settings.mode);
    root.dataset.bg = scene.isImage ? 'image' : background.kind === 'custom' ? 'custom' : 'preset';
    root.style.setProperty('--mesh', scene.mesh);
    document.title = `${data.profile.year || 2027} Digital Planner`;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', settings.mode === 'light' ? '#e6e8eb' : '#090a0c');
  }, [settings.mode, settings.clearGlass, background, data.profile.year]);

  // Packaged apps unlock with a Gumroad key; the web demo and dev builds skip this screen.
  if (isLicenseGateRequired() && licenseStatus !== 'active') {
    return <LicenseGate />;
  }

  const todayCount = data.tasks.filter((t) => t.date === todayISO() && !t.done).length;
  const meta = PAGE_META[page];

  const navButton = (item: (typeof NAV)[number]) => {
    const Icon = item.icon;
    const active = page === item.id;
    return (
      <button
        key={item.id}
        type="button"
        className={`nav-item ${active ? 'active' : ''}`}
        aria-current={active ? 'page' : undefined}
        onClick={() => setPage(item.id)}
      >
        <Icon size={19} aria-hidden />
        <span>{item.label}</span>
        {item.id === 'today' && todayCount > 0 ? <span className="nav-count">{todayCount}</span> : null}
      </button>
    );
  };

  return (
    <div className="app-shell" data-focus={settings.focusMode ? 'on' : 'off'}>
      <a
        className="skip-link"
        href="#main-content"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById('main-content')?.focus();
        }}
      >
        Skip to content
      </a>
      <aside className="sidebar">
        <div className="brand-row">
          <span className="brand-mark" aria-hidden>
            <LogoMark />
          </span>
          <div>
            <div className="brand-name">2027 Planner</div>
            <div className="brand-sub">Digital planner and tracker</div>
          </div>
        </div>

        <p className="nav-label">Planner</p>
        <nav className="nav-list" aria-label="Primary navigation">{NAV.map(navButton)}</nav>

        <div className="sidebar-spacer" />

        <p className="nav-label">Preferences</p>
        <div className="pref-group">
          <div className="pref-row">
            <Layers size={17} aria-hidden />
            <span className="grow">Clear glass</span>
            <Switch
              label="Clear glass"
              checked={settings.clearGlass}
              onChange={(value) => mutate((d) => { d.settings.clearGlass = value; })}
            />
          </div>
          <div className="pref-row">
            <Moon size={17} aria-hidden />
            <span className="grow">Focus mode</span>
            <Switch
              label="Focus mode"
              checked={settings.focusMode}
              onChange={(value) => mutate((d) => { d.settings.focusMode = value; })}
            />
          </div>
        </div>

        <div className="sidebar-bottom">
          <button type="button" className="profile-row" onClick={() => setPage('settings')} title="Edit profile in Settings">
            <Avatar name={data.profile.name} />
            <span className="grow" style={{ minWidth: 0 }}>
              <span className="profile-name" style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {data.profile.name.trim() || 'Set your name'}
              </span>
              <span className="profile-sub" style={{ display: 'block' }}>Edit profile</span>
            </span>
          </button>

          <p className="sync-line">
            <span className={`sync-dot ${sync.status === 'synced' ? 'ok' : ''}`} aria-hidden />
            {!sync.configured
              ? 'Local only on this device'
              : sync.status === 'synced'
                ? `Synced${sync.email ? ` · ${sync.email}` : ''}`
                : sync.status === 'syncing'
                  ? 'Syncing…'
                  : sync.status === 'error'
                    ? 'Sync needs attention'
                    : 'Signed out'}
          </p>
        </div>
      </aside>

      <main className="main-column" id="main-content" tabIndex={-1}>
        <div className="mobile-bar">
          <div className="brand-row">
            <span className="brand-mark" aria-hidden>
              <LogoMark />
            </span>
            <div>
              <div className="brand-name">2027 Planner</div>
              <div className="brand-sub">Digital planner and tracker</div>
            </div>
          </div>
          <button type="button" className="mobile-avatar-btn" onClick={() => setPage('settings')} aria-label="Open settings">
            <Avatar name={data.profile.name} size={36} />
          </button>
        </div>
        <nav ref={mobileNavRef} className="mobile-nav" aria-label="Mobile navigation">{NAV.map(navButton)}</nav>

        <div className="main-inner">
          <header className={`page-head ${page === 'dashboard' ? 'page-head-dashboard' : ''}`}>
            <div className="page-head-copy">
              <p className="page-kicker">{prettyDate(todayISO())}</p>
              <h1 className="page-title">{meta.title}</h1>
            </div>
            <p className="page-sub">{meta.sub}</p>
          </header>

          <div key={page} className="page-enter">
            {page === 'dashboard' && <LifeDashboardPage onNavigate={setPage} />}
            {page === 'today' && <TodayPage />}
            {page === 'plan' && <PlanPage />}
            {page === 'goals' && <GoalsPage />}
            {page === 'habits' && <HabitsPage />}
            {page === 'trackers' && <TrackersPage />}
            {page === 'reflect' && <ReflectPage />}
            {page === 'insights' && <InsightsPage />}
            {page === 'settings' && <SettingsPage />}
          </div>
        </div>
      </main>
    </div>
  );
}
