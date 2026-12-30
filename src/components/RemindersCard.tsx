import { useEffect, useState } from 'react';
import { BellRing, Pencil, Plus, Send, Trash2 } from 'lucide-react';
import { usePlannerStore } from '@/store';
import type { Reminder } from '@/types';
import { Card, CardHead, Button, Switch } from '@/components/ui';
import { ReminderEditor } from '@/components/ReminderEditor';
import {
  readNotificationPermission,
  reminderCapability,
  requestNotificationPermission,
  sendTestReminderNotification,
  type ReminderPermission,
} from '@/lib/notifications';
import {
  alertWhenLabel,
  draftFromReminder,
  draftToReminder,
  defaultReminderDraft,
  formatReminderClock,
  leadsSummary,
  nextAlertForReminder,
  repeatSummary,
  validateReminderDraft,
  type ReminderDraft,
} from '@/lib/reminders';
import { useReminderRuntimeStore } from '@/lib/reminderRuntime';

interface Notice {
  tone: 'success' | 'error';
  message: string;
}

function permissionProblem(status: ReminderPermission): string {
  if (status === 'denied') {
    return 'Notifications are blocked for 2027 Planner. Allow them in your system or browser settings, then turn this reminder on again.';
  }
  if (status === 'unsupported') return 'Notifications are not available in this build on this platform.';
  return 'Notification permission was not granted, so the reminder stays off.';
}

export function RemindersCard() {
  const reminders = usePlannerStore((state) => state.data.reminders);
  const mutate = usePlannerStore((state) => state.mutate);
  const capability = reminderCapability();
  const nativeActiveCount = useReminderRuntimeStore((state) => state.nativeActiveCount);
  const nativeError = useReminderRuntimeStore((state) => state.nativeError);

  const [permission, setPermission] = useState<ReminderPermission>(() =>
    capability === 'unsupported' ? 'unsupported' : capability === 'desktop' ? 'granted' : 'default',
  );
  const [editing, setEditing] = useState<ReminderDraft | null>(null);
  const [editorError, setEditorError] = useState('');
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  // Read-only check on mount; permission is only *requested* from an explicit user action.
  useEffect(() => {
    let cancelled = false;
    void readNotificationPermission().then((status) => {
      if (!cancelled) setPermission(status);
    });
    return () => {
      cancelled = true;
    };
  }, [capability]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const capabilityCopy =
    capability === 'desktop'
      ? 'Runs in the background. Closing the window hides it to the system tray so reminders keep firing; choose Quit from the tray icon to stop them.'
      : capability === 'web'
        ? 'Browser demo: reminders fire while this tab stays open. The Windows and macOS apps keep running in the system tray after you close the window.'
        : 'Reminders are available in the Windows and macOS apps and in browsers. This mobile build does not schedule notifications yet.';

  const permissionCopy =
    capability === 'unsupported'
      ? ''
      : permission === 'granted'
        ? capability === 'desktop'
          ? 'System notifications are available for 2027 Planner.'
          : 'Notifications are allowed for this site.'
        : permission === 'denied'
          ? 'Notifications are blocked. Allow them in your system or browser settings to receive reminders.'
          : 'Permission is requested only when you turn on a reminder or send a test.';

  const startAdd = () => {
    setEditing(defaultReminderDraft());
    setEditorError('');
    setNotice(null);
    setConfirmDeleteId(null);
  };

  const startEdit = (reminder: Reminder) => {
    setEditing(draftFromReminder(reminder));
    setEditorError('');
    setNotice(null);
    setConfirmDeleteId(null);
  };

  const handleSave = async () => {
    if (!editing || saving) return;
    const validation = validateReminderDraft(editing);
    if (validation) {
      setEditorError(validation);
      return;
    }

    setSaving(true);
    let enabled = editing.enabled && capability !== 'unsupported';
    let blocked = '';
    if (enabled && permission !== 'granted') {
      const result = await requestNotificationPermission();
      setPermission(result);
      if (result !== 'granted') {
        enabled = false;
        blocked = permissionProblem(result);
      }
    }

    const existing = usePlannerStore.getState().data.reminders.find((item) => item.id === editing.id);
    const reminder = draftToReminder({ ...editing, enabled }, existing);
    mutate((d) => {
      const index = d.reminders.findIndex((item) => item.id === reminder.id);
      if (index >= 0) d.reminders[index] = reminder;
      else d.reminders.push(reminder);
    });
    setEditing(null);
    setEditorError('');
    setSaving(false);
    setNotice(blocked ? { tone: 'error', message: blocked } : null);
  };

  const toggleReminder = async (reminder: Reminder, nextEnabled: boolean) => {
    if (nextEnabled) {
      if (capability === 'unsupported') {
        setNotice({ tone: 'error', message: capabilityCopy });
        return;
      }
      if (permission !== 'granted') {
        const result = await requestNotificationPermission();
        setPermission(result);
        if (result !== 'granted') {
          setNotice({ tone: 'error', message: permissionProblem(result) });
          return;
        }
      }
    }
    setNotice(null);
    mutate((d) => {
      const target = d.reminders.find((item) => item.id === reminder.id);
      if (target) target.enabled = nextEnabled;
    });
  };

  const deleteReminder = (id: string) => {
    mutate((d) => {
      d.reminders = d.reminders.filter((item) => item.id !== id);
    });
    if (editing?.id === id) setEditing(null);
    setConfirmDeleteId(null);
  };

  const handleTest = async () => {
    if (testing) return;
    setTesting(true);
    const result = await sendTestReminderNotification();
    setPermission(await readNotificationPermission());
    setNotice({ tone: result.ok ? 'success' : 'error', message: result.message });
    setTesting(false);
  };

  return (
    <Card className="reminders-card">
      <CardHead
        title="Reminders"
        sub="Gentle heads-up notifications, stored on this device with your planner."
        right={
          <div className="row-wrap reminders-head-actions">
            <Button variant="ghost" icon={<Send size={15} aria-hidden />} disabled={capability === 'unsupported' || testing} onClick={() => void handleTest()}>
              {testing ? 'Sending…' : 'Send test'}
            </Button>
            <Button variant="primary" icon={<Plus size={16} aria-hidden />} disabled={capability === 'unsupported'} onClick={startAdd}>
              Add reminder
            </Button>
          </div>
        }
      />

      <div className="reminders-status">
        <div className="reminders-status-row">
          <BellRing size={16} aria-hidden />
          <p>{capabilityCopy}</p>
        </div>
        {permissionCopy ? <p className="reminders-permission">{permissionCopy}</p> : null}
        {capability === 'desktop' && !nativeError && nativeActiveCount > 0 ? (
          <p className="reminders-permission">{nativeActiveCount} upcoming alert{nativeActiveCount === 1 ? '' : 's'} scheduled with the system tray.</p>
        ) : null}
      </div>

      {nativeError ? (
        <div className="note-box error" role="alert" style={{ marginBottom: 16 }}>
          The background reminder scheduler could not start: {nativeError}
        </div>
      ) : null}

      {editing ? (
        <ReminderEditor
          draft={editing}
          error={editorError}
          saving={saving}
          onChange={(next) => {
            setEditing(next);
            setEditorError('');
          }}
          onCancel={() => {
            setEditing(null);
            setEditorError('');
          }}
          onSave={() => void handleSave()}
        />
      ) : null}

      {notice ? (
        <div className={`note-box ${notice.tone === 'success' ? 'success' : 'error'}`} role={notice.tone === 'error' ? 'alert' : 'status'} style={{ marginBottom: 16 }}>
          {notice.message}
        </div>
      ) : null}

      {reminders.length === 0 && !editing ? (
        <div className="reminders-empty">
          <strong>No reminders yet</strong>
          <p>
            Add a daily nudge like “Sleep” at 10:00 PM with 1 hour, 30 minutes, and 10 minutes heads-ups.
            Reminders are generic — use them for medicine, calls, breaks, or anything else.
          </p>
        </div>
      ) : null}

      {reminders.length > 0 ? (
        <div className="reminder-list">
          {reminders.map((reminder) => {
            const next = reminder.enabled ? nextAlertForReminder(reminder, now) : null;
            const confirming = confirmDeleteId === reminder.id;
            return (
              <div key={reminder.id} className={`reminder-item ${reminder.enabled ? '' : 'off'}`}>
                <div className="reminder-time-block">
                  <span className="reminder-clock tabular">{formatReminderClock(reminder.time)}</span>
                  <span className="reminder-repeat">{repeatSummary(reminder)}</span>
                </div>
                <div className="reminder-body grow">
                  <div className="reminder-name">{reminder.title}</div>
                  <div className="reminder-meta">{leadsSummary(reminder.leadMinutes)}</div>
                  {reminder.message ? <div className="reminder-message">{reminder.message}</div> : null}
                  <div className="reminder-next">
                    {next
                      ? `Next: ${alertWhenLabel(next, now)}${next.leadMinutes > 0 ? ' · heads-up' : ''}`
                      : reminder.enabled
                        ? 'No upcoming alerts in the next weeks.'
                        : 'Off'}
                  </div>
                </div>
                <div className="reminder-actions">
                  <Switch
                    label={`Enable ${reminder.title}`}
                    checked={reminder.enabled}
                    disabled={capability === 'unsupported'}
                    onChange={(value) => void toggleReminder(reminder, value)}
                  />
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label={`Edit ${reminder.title}`}
                    title="Edit reminder"
                    onClick={() => startEdit(reminder)}
                  >
                    <Pencil size={16} aria-hidden />
                  </button>
                  <button
                    type="button"
                    className={`icon-btn ${confirming ? 'icon-btn-danger' : ''}`}
                    aria-label={confirming ? `Confirm delete ${reminder.title}` : `Delete ${reminder.title}`}
                    title={confirming ? 'Click again to delete' : 'Delete reminder'}
                    onClick={() => {
                      if (confirming) deleteReminder(reminder.id);
                      else setConfirmDeleteId(reminder.id);
                    }}
                  >
                    {confirming ? <span className="reminder-delete-confirm">Delete?</span> : <Trash2 size={16} aria-hidden />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : null}
    </Card>
  );
}
