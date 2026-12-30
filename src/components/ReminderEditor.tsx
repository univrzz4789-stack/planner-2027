import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import type { ReminderDraft } from '@/lib/reminders';
import {
  MAX_CUSTOM_LEAD_MINUTES,
  REMINDER_PRESET_LEADS,
  REMINDER_REPEATS,
  WEEKDAY_LETTERS,
  WEEKDAY_NAMES,
  leadBeforeLabel,
  leadCompact,
  localISO,
} from '@/lib/reminders';
import { Button } from '@/components/ui';

/** Monday-first day order for the picker, matching the planner week. */
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

function toggleValue(values: number[], value: number): number[] {
  return values.includes(value) ? values.filter((item) => item !== value) : [...values, value].sort((a, b) => a - b);
}

export function ReminderEditor({
  draft,
  error,
  saving,
  onChange,
  onCancel,
  onSave,
}: {
  draft: ReminderDraft;
  error: string;
  saving?: boolean;
  onChange: (next: ReminderDraft) => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  const [customLead, setCustomLead] = useState('');
  const [customError, setCustomError] = useState('');
  const [minDate] = useState(() => localISO(new Date()));

  const presetLeads: number[] = [...REMINDER_PRESET_LEADS];
  const customLeads = draft.leadMinutes.filter((minutes) => !presetLeads.includes(minutes));
  const allLeads = [...new Set([...presetLeads, ...customLeads])].sort((a, b) => b - a);

  const toggleLead = (minutes: number) => {
    onChange({ ...draft, leadMinutes: toggleValue(draft.leadMinutes, minutes).sort((a, b) => b - a) });
  };

  const addCustomLead = () => {
    const value = Number(customLead);
    if (!Number.isFinite(value) || !Number.isInteger(value) || value < 1 || value > MAX_CUSTOM_LEAD_MINUTES) {
      setCustomError(`Enter a whole number of minutes from 1 to ${MAX_CUSTOM_LEAD_MINUTES}.`);
      return;
    }
    setCustomError('');
    if (!draft.leadMinutes.includes(value)) toggleLead(value);
    setCustomLead('');
  };

  const toggleDay = (day: number) => {
    onChange({ ...draft, days: toggleValue(draft.days, day) });
  };

  return (
    <div className="reminder-editor" role="group" aria-label={draft.id ? 'Edit reminder' : 'New reminder'}>
      <div className="reminder-editor-head">
        <h3 className="reminder-editor-title">{draft.id ? 'Edit reminder' : 'New reminder'}</h3>
        <button type="button" className="icon-btn" onClick={onCancel} aria-label="Close reminder editor">
          <X size={16} aria-hidden />
        </button>
      </div>

      <div className="form-row">
        <div className="field grow">
          <label className="field-label" htmlFor="reminder-title">Title</label>
          <input
            id="reminder-title"
            className="input"
            value={draft.title}
            maxLength={80}
            onChange={(event) => onChange({ ...draft, title: event.target.value })}
            placeholder="e.g. Sleep"
            autoComplete="off"
          />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="reminder-time">Time</label>
          <input
            id="reminder-time"
            className="input tabular"
            type="time"
            value={draft.time}
            onChange={(event) => onChange({ ...draft, time: event.target.value })}
          />
        </div>
      </div>

      <div className="form-row reminder-repeat-row">
        <div className="field">
          <label className="field-label" htmlFor="reminder-repeat">Repeat</label>
          <select
            id="reminder-repeat"
            className="input"
            value={draft.repeat}
            onChange={(event) => onChange({ ...draft, repeat: event.target.value as ReminderDraft['repeat'] })}
          >
            {REMINDER_REPEATS.map((repeat) => (
              <option key={repeat.id} value={repeat.id}>{repeat.label}</option>
            ))}
          </select>
        </div>

        {draft.repeat === 'custom' ? (
          <div className="field">
            <span className="field-label" id="reminder-days-label">Days</span>
            <div className="day-chips reminder-day-chips" role="group" aria-labelledby="reminder-days-label">
              {DAY_ORDER.map((day) => {
                const on = draft.days.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    className={`day-chip ${on ? 'on' : ''}`}
                    aria-pressed={on}
                    aria-label={WEEKDAY_NAMES[day]}
                    onClick={() => toggleDay(day)}
                  >
                    {WEEKDAY_LETTERS[day]}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {draft.repeat === 'monthly' ? (
          <div className="field">
            <label className="field-label" htmlFor="reminder-dom">Day of month</label>
            <input
              id="reminder-dom"
              className="input tabular"
              type="number"
              min={1}
              max={31}
              value={draft.dayOfMonth}
              style={{ width: 120 }}
              onChange={(event) => onChange({ ...draft, dayOfMonth: Number(event.target.value) })}
            />
            <span className="field-hint">Short months use their last day.</span>
          </div>
        ) : null}

        {draft.repeat === 'once' ? (
          <div className="field">
            <label className="field-label" htmlFor="reminder-date">Date</label>
            <input
              id="reminder-date"
              className="input tabular"
              type="date"
              min={minDate}
              value={draft.date}
              onChange={(event) => onChange({ ...draft, date: event.target.value })}
            />
          </div>
        ) : null}
      </div>

      <div className="field">
        <label className="field-label" htmlFor="reminder-message">Message <span className="faint">(optional)</span></label>
        <input
          id="reminder-message"
          className="input"
          value={draft.message}
          maxLength={200}
          onChange={(event) => onChange({ ...draft, message: event.target.value })}
          placeholder="e.g. Screens off and wind down."
          autoComplete="off"
        />
        <span className="field-hint">Left empty, the notification says “Starts at 10:00 PM.”</span>
      </div>

      <fieldset className="reminder-leads">
        <legend className="field-label">Heads-up alerts</legend>
        <p className="field-hint reminder-leads-hint">
          Each selected heads-up sends its own notification — for a 10:00 PM Sleep reminder:
          “Sleep in 1 hour”, “Sleep in 30 minutes”, “Sleep in 10 minutes”, then “Time to sleep” at 10:00 PM.
        </p>
        <div className="reminder-lead-list" role="group" aria-label="Heads-up alerts">
          {allLeads.map((minutes) => {
            const on = draft.leadMinutes.includes(minutes);
            const custom = !presetLeads.includes(minutes);
            return (
              <div key={minutes} className="reminder-lead-wrap">
                <button
                  type="button"
                  className={`reminder-lead-chip ${on ? 'on' : ''}`}
                  aria-pressed={on}
                  title={leadBeforeLabel(minutes)}
                  onClick={() => toggleLead(minutes)}
                >
                  {minutes === 0 ? 'At time' : `${leadCompact(minutes)} before`}
                </button>
                {custom ? (
                  <button
                    type="button"
                    className="reminder-lead-remove"
                    aria-label={`Remove ${leadCompact(minutes)} heads-up`}
                    onClick={() => toggleLead(minutes)}
                  >
                    <X size={12} aria-hidden />
                  </button>
                ) : null}
              </div>
            );
          })}
        </div>
        <div className="reminder-custom-lead">
          <label className="field-label" htmlFor="reminder-custom-lead">Custom heads-up</label>
          <div className="reminder-custom-row">
            <input
              id="reminder-custom-lead"
              className="input tabular"
              type="number"
              min={1}
              max={MAX_CUSTOM_LEAD_MINUTES}
              placeholder="Minutes before"
              style={{ width: 150 }}
              value={customLead}
              onChange={(event) => setCustomLead(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  addCustomLead();
                }
              }}
            />
            <Button variant="ghost" className="btn-sm" icon={<Plus size={14} aria-hidden />} onClick={addCustomLead}>
              Add
            </Button>
          </div>
          {customError ? <span className="field-hint reminder-error-text" role="alert">{customError}</span> : null}
        </div>
      </fieldset>

      <div className="reminder-editor-foot">
        <label className="reminder-enable-check">
          <input
            type="checkbox"
            checked={draft.enabled}
            onChange={(event) => onChange({ ...draft, enabled: event.target.checked })}
          />
          <span>Turn on after saving</span>
        </label>
        <div className="row-wrap">
          <Button variant="ghost" onClick={onCancel}>Cancel</Button>
          <Button variant="primary" onClick={onSave} disabled={saving}>{draft.id ? 'Save changes' : 'Add reminder'}</Button>
        </div>
      </div>

      {error ? <div className="note-box error" role="alert">{error}</div> : null}
    </div>
  );
}
