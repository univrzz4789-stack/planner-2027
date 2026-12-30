import { ExternalLink, RefreshCw } from 'lucide-react';
import {
  gumroadLibraryUrl,
  gumroadProductUrl,
  OFFLINE_GRACE_DAYS,
  useLicenseStore,
} from '@/lib/license';
import { openExternal } from '@/lib/platform';
import { LogoMark } from '@/components/Brand';
import { LicenseKeyForm } from '@/components/LicenseForm';
import { Button } from '@/components/ui';

/** Full-window activation screen shown on first launch of a packaged app, or when a license lapses. */
export function LicenseGate() {
  const status = useLicenseStore((state) => state.status);
  const checking = useLicenseStore((state) => state.checking);
  const recheck = useLicenseStore((state) => state.recheck);
  const expired = status === 'expired';
  const productUrl = gumroadProductUrl();

  return (
    <div className="license-screen">
      <main className="license-card">
        <div className="license-brand">
          <span className="brand-mark" aria-hidden>
            <LogoMark />
          </span>
          <div>
            <div className="brand-name">2027 Planner</div>
            <div className="brand-sub">Digital planner and tracker</div>
          </div>
        </div>

        <p className="license-kicker">License</p>
        <h1 className="license-title">One key. Every device.</h1>
        <p className="license-lede">
          Enter the license key from your Gumroad receipt to unlock the planner on this device.
          You only need to do this once — after that it works offline.
        </p>

        {expired ? (
          <div className="note-box license-expired">
            <strong>{checking ? 'Confirming your license…' : 'Reconnect to confirm your license.'}</strong>
            {checking
              ? 'Talking to Gumroad to refresh this device. One moment.'
              : `It has been more than ${OFFLINE_GRACE_DAYS} days since this device last checked in. Connect to the internet and try again — your planner data is untouched.`}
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

        {expired ? <p className="license-alt">Or enter your key again:</p> : null}

        <LicenseKeyForm idPrefix="gate-license" autoFocus submitLabel="Activate license" />

        <div className="license-foot">
          <p className="tiny" style={{ margin: 0 }}>
            Lost your key? It is in your Gumroad receipt email and in your Gumroad library.
          </p>
          <div className="row-wrap">
            <button type="button" className="link-btn" onClick={() => void openExternal(gumroadLibraryUrl())}>
              Open Gumroad library <ExternalLink size={13} aria-hidden />
            </button>
            {productUrl ? (
              <button type="button" className="link-btn" onClick={() => void openExternal(productUrl)}>
                Buy a license <ExternalLink size={13} aria-hidden />
              </button>
            ) : null}
          </div>
          <p className="tiny faint" style={{ margin: 0 }}>
            Activation sends only your key to Gumroad. Your planner stays on this device unless you
            turn on sync.
          </p>
        </div>
      </main>
    </div>
  );
}
