import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { OFFLINE_GRACE_DAYS, useLicenseStore } from '@/lib/license';
import { Card, CardHead, Button } from '@/components/ui';
import { LicenseKeyForm } from '@/components/LicenseForm';

function maskKey(key: string): string {
  const trimmed = key.trim();
  if (trimmed.length <= 8) return '••••••••';
  return `${trimmed.slice(0, 4)}…${trimmed.slice(-4)}`;
}

function formatChecked(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

export function LicenseCard() {
  const configured = useLicenseStore((state) => state.configured);
  const status = useLicenseStore((state) => state.status);
  const activation = useLicenseStore((state) => state.activation);
  const checking = useLicenseStore((state) => state.checking);
  const error = useLicenseStore((state) => state.error);
  const notice = useLicenseStore((state) => state.notice);
  const recheck = useLicenseStore((state) => state.recheck);
  const deactivate = useLicenseStore((state) => state.deactivate);
  const [confirmDeactivate, setConfirmDeactivate] = useState(false);

  return (
    <Card>
      <CardHead
        title="License"
        sub="One key unlocks every platform. Lifetime access, including future versions."
      />

      {!configured ? (
        <div className="note-box">
          <strong>License activation is off in this build.</strong> Packaged releases ask for a
          Gumroad license key on first launch. For local development, add{' '}
          <code>VITE_GUMROAD_PRODUCT_ID</code> (your Gumroad product ID) to <code>.env.local</code>{' '}
          and rebuild.
        </div>
      ) : status === 'active' && activation ? (
        <div className="stack-sm">
          <div className="license-overview">
            <span className="license-state on">
              <span className="license-dot ok" aria-hidden />
              Licensed
            </span>
            <span className="license-devices">Lifetime access · Windows, macOS, Android, iOS</span>
          </div>

          <dl className="license-meta">
            <div>
              <dt>Licensed to</dt>
              <dd>{activation.email || 'Gumroad customer'}</dd>
            </div>
            <div>
              <dt>License key</dt>
              <dd className="tabular">{maskKey(activation.key)}</dd>
            </div>
            <div>
              <dt>Last checked</dt>
              <dd>{formatChecked(activation.verifiedAt)}</dd>
            </div>
          </dl>

          {error ? <div className="note-box error" role="alert">{error}</div> : null}
          {notice ? <div className="note-box success" role="status">{notice}</div> : null}

          <div className="row-wrap" style={{ marginTop: 4 }}>
            <Button
              variant="ghost"
              icon={<RefreshCw size={16} aria-hidden />}
              disabled={checking}
              onClick={() => void recheck(true)}
            >
              {checking ? 'Checking…' : 'Check now'}
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                if (!confirmDeactivate) {
                  setConfirmDeactivate(true);
                  window.setTimeout(() => setConfirmDeactivate(false), 4000);
                  return;
                }
                setConfirmDeactivate(false);
                deactivate();
              }}
            >
              {confirmDeactivate ? 'Tap again to remove from this device' : 'Deactivate this device'}
            </Button>
          </div>
          <p className="field-hint" style={{ margin: 0 }}>
            Deactivating forgets the key on this device and leaves your planner data exactly where
            it is. You can activate again any time.
          </p>
        </div>
      ) : (
        <div className="stack-sm">
          {status === 'expired' ? (
            <div className="note-box">
              <strong>{checking ? 'Confirming your license…' : 'Time to confirm your license.'}</strong>{' '}
              {checking
                ? 'Talking to Gumroad to refresh this device. One moment.'
                : `It has been more than ${OFFLINE_GRACE_DAYS} days since this device last checked in. Reconnect and check again to keep using the planner here — your data is untouched.`}
              <div className="row-wrap" style={{ marginTop: 10 }}>
                <Button
                  variant="ghost"
                  icon={<RefreshCw size={16} aria-hidden />}
                  disabled={checking}
                  onClick={() => void recheck(true)}
                >
                  {checking ? 'Checking…' : 'Check again'}
                </Button>
              </div>
            </div>
          ) : null}
          {status === 'expired' ? <p className="license-alt">Or enter your key again:</p> : null}
          <LicenseKeyForm
            idPrefix="settings-license"
            submitLabel={status === 'expired' ? 'Use this key' : 'Activate license'}
          />
          {status !== 'expired' && notice ? (
            <div className="note-box success" role="status">{notice}</div>
          ) : null}
        </div>
      )}
    </Card>
  );
}
