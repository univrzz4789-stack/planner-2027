import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Cloud, Download, Laptop, Smartphone, Upload } from 'lucide-react';
import { usePlannerStore } from '@/store';
import { SYNC_SQL, sendEmailCode, sendMagicLink, signOutSync, syncNow, verifyEmailCode } from '@/lib/sync';
import { isTauri } from '@/lib/platform';
import type { PlannerData } from '@/types';
import { isPlannerShape } from '@/lib/validate';
import { Card, CardHead, Button, Switch, Avatar } from '@/components/ui';
import { BackdropPicker } from '@/components/BackdropPicker';
import { LicenseCard } from '@/components/LicenseCard';
import { AboutCard } from '@/components/AboutCard';

export function SettingsPage() {
  const data = usePlannerStore((state) => state.data);
  const sync = usePlannerStore((state) => state.sync);
  const mutate = usePlannerStore((state) => state.mutate);
  const startBlank = usePlannerStore((state) => state.startBlank);
  const restoreSample = usePlannerStore((state) => state.restoreSample);

  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [codeSentTo, setCodeSentTo] = useState('');
  const [code, setCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [sentTo, setSentTo] = useState('');
  const [syncNotice, setSyncNotice] = useState('');
  const [syncError, setSyncError] = useState('');
  const [dataError, setDataError] = useState('');
  const [dataNotice, setDataNotice] = useState('');
  const [confirmBlank, setConfirmBlank] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const settings = data.settings;

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const requestCode = async (target: string) => {
    setSyncError('');
    setSending(true);
    const resent = Boolean(codeSentTo);
    try {
      await sendEmailCode(target);
      const normalized = target.trim().toLowerCase();
      setEmail(normalized);
      setCodeSentTo(normalized);
      setCode('');
      setSentTo('');
      setCooldown(45);
      setSyncNotice(resent ? `A new code is on its way to ${normalized}.` : '');
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Could not send the sign-in code.');
    } finally {
      setSending(false);
    }
  };

  const submitEmail = async (event: FormEvent) => {
    event.preventDefault();
    await requestCode(email);
  };

  const submitCode = async (event: FormEvent) => {
    event.preventDefault();
    setSyncError('');
    setSyncNotice('');
    setVerifying(true);
    try {
      await verifyEmailCode(codeSentTo, code);
      setCode('');
      setCodeSentTo('');
      setCooldown(0);
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'That code did not work. Check it and try again.');
    } finally {
      setVerifying(false);
    }
  };

  const requestMagicLink = async () => {
    setSyncError('');
    setSyncNotice('');
    setSending(true);
    try {
      await sendMagicLink(email);
      setSentTo(email.trim().toLowerCase());
      setCodeSentTo('');
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Could not send the sign-in email.');
    } finally {
      setSending(false);
    }
  };

  const resetSignIn = () => {
    setCodeSentTo('');
    setCode('');
    setSentTo('');
    setCooldown(0);
    setSyncNotice('');
    setSyncError('');
  };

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
      // Treat the import as a fresh edit so it wins newest-wins sync on the next push.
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

      <Card>
        <CardHead
          title="Phone + laptop sync"
          sub="Same email on both devices. Sign in with a one-time code — no password to remember."
        />
        <div className="sync-overview">
          <span className={`sync-state ${sync.status === 'synced' ? 'on' : ''}`}>
            <span className={`sync-dot ${sync.status === 'synced' ? 'ok' : ''}`} aria-hidden />
            {syncLabel(sync)}
          </span>
          <span className="sync-devices">
            <Smartphone size={14} aria-hidden /> Phone
            <span className="sync-plus" aria-hidden>+</span>
            <Laptop size={14} aria-hidden /> laptop
          </span>
          <span className="tiny faint">One account, one private copy.</span>
        </div>
        <p className="field-hint" style={{ margin: '-6px 0 18px' }}>
          On a new device, sign in before editing and it adopts your synced planner. After that, the newest edit wins on every sync.
        </p>

        {!sync.configured ? (
          <div className="stack-sm">
            <div className="note-box">
              <strong>Sync is off in this build.</strong> Everything works on this device. To turn on phone + laptop sync, add your Supabase keys to a file named <code>.env.local</code> in the project folder, then rebuild:
              <pre style={{ margin: '10px 0 0', whiteSpace: 'pre-wrap', fontSize: 12.5 }}>{'VITE_SUPABASE_URL=https://your-project.supabase.co\nVITE_SUPABASE_ANON_KEY=your-anon-public-key'}</pre>
            </div>
            <p className="small muted" style={{ margin: 0 }}>
              Then in Supabase: run this SQL (SQL Editor → New query → Run); under Authentication → URL Configuration add your Site URL and Redirect URLs for <code>http://localhost:5173/**</code> (dev) and <code>http://localhost:4173/**</code> (preview); under Authentication → Emails add <code>{'{{ .Token }}'}</code> to both the <em>Magic link or OTP</em> and <em>Confirm sign up</em> templates so every email carries the one-time code; and under Authentication → SMTP Settings connect your own sender (Resend) — Supabase&apos;s built-in email is rate-limited for testing only. Keys are baked in at build time, so run <code>npm run build</code> before previewing.
            </p>
            <details>
              <summary className="small" style={{ cursor: 'pointer', fontWeight: 600 }}>Show setup SQL</summary>
              <pre className="tiny" style={{ whiteSpace: 'pre-wrap', marginTop: 10, padding: 14, borderRadius: 12, border: '1px solid var(--line)', background: 'var(--field)', maxHeight: 320, overflow: 'auto' }}>{SYNC_SQL}</pre>
            </details>
          </div>
        ) : sync.email ? (
          <div className="stack-sm">
            <div className="note-box success">
              <strong>Signed in as {sync.email}.</strong> Edits push automatically after a moment. On your other device, sign in with the same email to pull this planner down.
              {sync.lastSyncedAt ? <div className="tiny" style={{ marginTop: 6 }}>Last synced {new Date(sync.lastSyncedAt).toLocaleString()}</div> : null}
            </div>
            <div className="row-wrap">
              <Button variant="ghost" icon={<Cloud size={16} aria-hidden />} onClick={() => void syncNow()}>Sync now</Button>
              <Button
                variant="ghost"
                onClick={async () => {
                  await signOutSync();
                  resetSignIn();
                }}
              >
                Sign out
              </Button>
            </div>
          </div>
        ) : codeSentTo ? (
          <form onSubmit={(event) => void submitCode(event)} className="stack-sm" noValidate>
            <div className="note-box success">
              <strong>Check your inbox for {codeSentTo}.</strong> Enter the code from the email below — it expires in one hour.
            </div>
            <div className="form-row">
              <div className="field grow">
                <label className="field-label" htmlFor="sync-code">Sign-in code</label>
                <input
                  id="sync-code"
                  className="input code-input"
                  value={code}
                  onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 10))}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="Code from email"
                  autoFocus
                />
              </div>
              <Button type="submit" disabled={verifying || code.length < 6}>{verifying ? 'Verifying…' : 'Verify code'}</Button>
            </div>
            <div className="sync-alt">
              <Button
                variant="ghost"
                className="btn-sm"
                type="button"
                disabled={sending || cooldown > 0}
                onClick={() => void requestCode(codeSentTo)}
              >
                {sending ? 'Sending…' : cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
              </Button>
              <button type="button" className="link-btn" onClick={resetSignIn}>Use a different email</button>
            </div>
            {syncNotice ? <div className="note-box success" role="status">{syncNotice}</div> : null}
          </form>
        ) : (
          <div className="stack-sm">
            <form onSubmit={(event) => void submitEmail(event)} className="stack-sm" noValidate>
              <div className="form-row">
                <div className="field grow">
                  <label className="field-label" htmlFor="sync-email">Email</label>
                  <input id="sync-email" className="input" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" />
                </div>
                <Button type="submit" disabled={sending || !email.trim()}>{sending ? 'Sending…' : 'Email me a code'}</Button>
              </div>
            </form>
            {!isTauri() ? (
              <div className="sync-alt">
                <span>Prefer a link?</span>
                <button type="button" className="link-btn" onClick={() => void requestMagicLink()} disabled={sending || !email.trim()}>
                  Email me a sign-in link instead
                </button>
              </div>
            ) : null}
            {sentTo ? (
              <div className="note-box success"><strong>Check your inbox for {sentTo}.</strong> Tap the link, then come back here. Signed in on phone and laptop with the same email keeps both copies together.</div>
            ) : null}
          </div>
        )}

        {sync.error ? <div className="note-box error" role="alert" style={{ marginTop: 12 }}>{sync.error}</div> : null}
        {syncError ? <div className="note-box error" role="alert" style={{ marginTop: 12 }}>{syncError}</div> : null}
      </Card>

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

function syncLabel(sync: { configured: boolean; status: string }): string {
  if (!sync.configured) return 'Local only';
  if (sync.status === 'synced') return 'Synced';
  if (sync.status === 'syncing') return 'Syncing';
  if (sync.status === 'error') return 'Needs attention';
  return 'Signed out';
}

export type { PlannerData };
