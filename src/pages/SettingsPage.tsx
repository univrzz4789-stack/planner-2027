import { useRef, useState } from 'react';
import { Download, Upload } from 'lucide-react';
import { usePlannerStore } from '@/store';
import { isTauri } from '@/lib/platform';
import type { PlannerData } from '@/types';
import { isPlannerShape } from '@/lib/validate';
import { Card, CardHead, Button, Switch, Avatar } from '@/components/ui';
import { BackdropPicker } from '@/components/BackdropPicker';
import { LicenseCard } from '@/components/LicenseCard';
import { AboutCard } from '@/components/AboutCard';
import { RemindersCard } from '@/components/RemindersCard';

export function SettingsPage() {
  const data = usePlannerStore((state) => state.data);
  const mutate = usePlannerStore((state) => state.mutate);
  const startBlank = usePlannerStore((state) => state.startBlank);
  const restoreSample = usePlannerStore((state) => state.restoreSample);

  const [dataError, setDataError] = useState('');
  const [dataNotice, setDataNotice] = useState('');
  const [confirmBlank, setConfirmBlank] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const settings = data.settings;

  const exportData = async () => {
    const payload = JSON.stringify(data, null, 2);
    const filename = `planner-2027-backup-${new Date().toISOString().slice(0, 10)}.json`;
    setDataError('');
    if (isTauri()) {
      // Packaged webviews do not reliably trigger <a download>; use the native save dialog.
      try {
        const [{ save }, { writeTextFile }] = await Promise.all([
          import('@tauri-apps/plugin-dialog'),
          import('@tauri-apps/plugin-fs'),
        ]);
        const path = await save({
          defaultPath: filename,
          filters: [{ name: 'JSON backup', extensions: ['json'] }],
        });
        if (!path) return;
        await writeTextFile(path, payload);
        setDataNotice('Backup saved. Keep it somewhere safe.');
      } catch (err) {
        setDataNotice('');
        setDataError(err instanceof Error ? err.message : 'Could not save the backup.');
      }
      return;
    }
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
    setDataNotice('Backup downloaded. Keep it somewhere safe.');
  };

  const importData = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      if (!isPlannerShape(parsed)) throw new Error('That file does not look like a Planner 2027 backup.');
      usePlannerStore.getState().replaceData({
        ...parsed,
        meta: { ...parsed.meta, updatedAt: new Date().toISOString() },
      });
      setDataError('');
      setDataNotice('Backup imported. Your planner now matches that file.');
    } catch (err) {
      setDataNotice('');
      setDataError(err instanceof Error ? err.message : 'Import failed.');
    }
  };

  return (
    <div className="stack">
      <div className="settings-top">
        <Card>
          <CardHead title="Profile" sub="Your name and words appear on Today." />
          <div className="profile-edit">
            <Avatar name={data.profile.name} size={52} />
            <p className="small muted" style={{ margin: 0, maxWidth: 360 }}>
              Your initials appear beside your name. Leave the name blank and the avatar stays quiet.
            </p>
          </div>
          <div className="stack-sm">
            <div className="field">
              <label className="field-label" htmlFor="profile-name">Your name</label>
              <input
                id="profile-name"
                className="input"
                value={data.profile.name}
                onChange={(event) => mutate((d) => { d.profile.name = event.target.value; })}
                placeholder="e.g. Alex"
              />
            </div>
            <div className="form-row">
              <div className="field grow">
                <label className="field-label" htmlFor="profile-tagline">Today headline</label>
                <input
                  id="profile-tagline"
                  className="input"
                  value={data.profile.tagline}
                  onChange={(event) => mutate((d) => { d.profile.tagline = event.target.value; })}
                  placeholder="Lock in. Win the day."
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="profile-year">Year</label>
                <input
                  id="profile-year"
                  className="input tabular"
                  type="number"
                  value={data.profile.year}
                  style={{ width: 104 }}
                  onChange={(event) => mutate((d) => { d.profile.year = Number(event.target.value) || 2027; })}
                />
              </div>
            </div>
          </div>
        </Card>

        <Card>
          <CardHead title="Appearance" sub="Glass, focus, and light. Changes apply instantly." />
          <div className="setting-list">
            <div className="setting-row">
              <div>
                <div className="setting-name">Theme</div>
                <div className="setting-hint">Graphite night or paper day.</div>
              </div>
              <div className="segmented" role="group" aria-label="Theme">
                <button type="button" className={settings.mode === 'dark' ? 'active' : ''} aria-pressed={settings.mode === 'dark'} onClick={() => mutate((d) => { d.settings.mode = 'dark'; })}>Dark</button>
                <button type="button" className={settings.mode === 'light' ? 'active' : ''} aria-pressed={settings.mode === 'light'} onClick={() => mutate((d) => { d.settings.mode = 'light'; })}>Light</button>
              </div>
            </div>
            <div className="setting-row">
              <div>
                <div className="setting-name">Clear glass</div>
                <div className="setting-hint">More transparent panels, less blur.</div>
              </div>
              <Switch label="Clear glass" checked={settings.clearGlass} onChange={(value) => mutate((d) => { d.settings.clearGlass = value; })} />
            </div>
            <div className="setting-row">
              <div>
                <div className="setting-name">Focus mode</div>
                <div className="setting-hint">Dims the sidebar until you need it.</div>
              </div>
              <Switch label="Focus mode" checked={settings.focusMode} onChange={(value) => mutate((d) => { d.settings.focusMode = value; })} />
            </div>
          </div>
        </Card>
      </div>

      <BackdropPicker
        background={settings.background}
        mode={settings.mode}
        onChange={(recipe) => mutate((d) => recipe(d.settings.background))}
      />

      <RemindersCard />

      <LicenseCard />

      <Card>
        <CardHead title="Your data" sub="Export a backup any time. Import replaces this device copy." />
        <div className="data-groups">
          <div className="data-group">
            <div className="setting-name">Backup</div>
            <p className="setting-hint">Keep a JSON copy of everything, or load one back onto this device.</p>
            <div className="row-wrap">
              <Button variant="ghost" icon={<Download size={16} aria-hidden />} onClick={() => void exportData()}>Download backup</Button>
              <Button variant="ghost" icon={<Upload size={16} aria-hidden />} onClick={() => fileRef.current?.click()}>Import backup</Button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                style={{ display: 'none' }}
                aria-label="Import backup file"
                onChange={(event) => {
                  void importData(event.target.files?.[0]);
                  event.target.value = '';
                }}
              />
            </div>
          </div>
          <div className="data-group">
            <div className="setting-name">Start over</div>
            <p className="setting-hint">Clear everything here for a fresh planner, or bring the sample week back.</p>
            <div className="row-wrap">
              <Button
                variant="ghost"
                onClick={() => {
                  if (!confirmBlank) {
                    setConfirmBlank(true);
                    window.setTimeout(() => setConfirmBlank(false), 4000);
                    return;
                  }
                  startBlank();
                  setConfirmBlank(false);
                  setDataError('');
                  setDataNotice('Blank planner started. Sample content removed from this device.');
                }}
              >
                {confirmBlank ? 'Tap again to erase everything here' : 'Start blank'}
              </Button>
              <Button variant="ghost" onClick={() => { restoreSample(); setDataError(''); setDataNotice('Sample week restored on this device.'); }}>
                Restore sample week
              </Button>
            </div>
          </div>
        </div>
        {dataError ? <div className="note-box error" role="alert" style={{ marginTop: 18 }}>{dataError}</div> : null}
        {dataNotice ? <div className="note-box success" role="status" style={{ marginTop: 18 }}>{dataNotice}</div> : null}
      </Card>

      <AboutCard />
    </div>
  );
}

export type { PlannerData };
