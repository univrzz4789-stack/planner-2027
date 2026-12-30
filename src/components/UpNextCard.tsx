import { useEffect, useState } from 'react';
import { BellRing } from 'lucide-react';
import { usePlannerStore } from '@/store';
import { alertWhenLabel, upcomingAlerts } from '@/lib/reminders';

/** Compact strip of the next few reminder alerts, shown on Today. */
export function UpNextCard() {
  const reminders = usePlannerStore((state) => state.data.reminders);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  if (reminders.length === 0) return null;

  const alerts = upcomingAlerts(reminders, now, 3);
  const anyEnabled = reminders.some((reminder) => reminder.enabled);

  return (
    <section className="card up-next-card" aria-labelledby="up-next-title">
      <div className="up-next-head">
        <span className="up-next-icon" aria-hidden><BellRing size={17} /></span>
        <h2 className="card-title" id="up-next-title">Up next</h2>
        <a className="up-next-link" href="#/settings">Manage reminders</a>
      </div>
      {alerts.length === 0 ? (
        <p className="up-next-empty">
          {anyEnabled
            ? 'No reminder alerts coming up in the next few weeks.'
            : 'All reminders are off. Turn one on in Settings to get heads-up notifications.'}
        </p>
      ) : (
        <ul className="up-next-list">
          {alerts.map((alert) => (
            <li key={`${alert.reminderId}-${alert.startAt}-${alert.leadMinutes}`} className="up-next-item">
              <span className="up-next-when tabular">{alertWhenLabel(alert, now)}</span>
              <span className="up-next-title">{alert.title}</span>
              <span className="up-next-body">{alert.body}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
