import { useState } from 'react';
import { Download, RefreshCw } from 'lucide-react';
import {
  APP_VERSION,
  checkForUpdates,
  updateDownloadLink,
  type UpdateCheckResult,
} from '@/lib/updates';
import { openExternal } from '@/lib/platform';
import { Card, CardHead, Button } from '@/components/ui';

export function AboutCard() {
  const [result, setResult] = useState<UpdateCheckResult | null>(null);
  const [checking, setChecking] = useState(false);

  const runCheck = async () => {
    setChecking(true);
    try {
      setResult(await checkForUpdates());
    } finally {
      setChecking(false);
    }
  };

  const availableFeed = result?.status === 'available' ? result.feed : null;
  const downloadLink = availableFeed ? updateDownloadLink(availableFeed) : null;
  const gumroadUrl = availableFeed?.gumroad ?? '';

  return (
    <Card>
      <CardHead title="About & updates" sub="Version, downloads, and a quick check for a newer release." />

      <div className="about-row">
        <div>
          <div className="setting-name">2027 Planner</div>
          <div className="setting-hint">Version {APP_VERSION} · Windows, macOS, Android, and iOS</div>
        </div>
        <Button
          variant="ghost"
          icon={<RefreshCw size={16} aria-hidden />}
          disabled={checking}
          onClick={() => void runCheck()}
        >
          {checking ? 'Checking…' : 'Check for updates'}
        </Button>
      </div>

      {result?.status === 'unconfigured' ? (
        <div className="note-box">
          <strong>Update checks are off in this build.</strong> Release builds point{' '}
          <code>VITE_UPDATE_FEED_URL</code> at a small <code>latest.json</code> hosted alongside
          the downloads.
        </div>
      ) : null}

      {result?.status === 'latest' ? (
        <div className="note-box success" role="status">
          <strong>You&apos;re on the latest version.</strong> Version {result.current} is the newest release.
        </div>
      ) : null}

      {result?.status === 'error' ? (
        <div className="note-box error" role="alert">{result.message}</div>
      ) : null}

      {availableFeed ? (
        <div className="note-box success" role="status">
          <strong>Version {availableFeed.version} is available.</strong>
          {availableFeed.notes ? ` ${availableFeed.notes}` : null}
          <div className="row-wrap" style={{ marginTop: 12 }}>
            {downloadLink ? (
              <Button icon={<Download size={16} aria-hidden />} onClick={() => void openExternal(downloadLink.url)}>
                {downloadLink.label}
              </Button>
            ) : null}
            {gumroadUrl && downloadLink?.url !== gumroadUrl ? (
              <Button variant="ghost" onClick={() => void openExternal(gumroadUrl)}>
                Open Gumroad library
              </Button>
            ) : null}
          </div>
          {!downloadLink && !gumroadUrl ? (
            <p className="field-hint" style={{ margin: '10px 0 0' }}>
              The update feed doesn&apos;t include download links yet. Grab the new build from your
              Gumroad receipt.
            </p>
          ) : null}
        </div>
      ) : null}

      <p className="field-hint" style={{ margin: '14px 0 0' }}>
        One purchase covers every platform and future versions. Your planner data stays put when you
        update.
      </p>
    </Card>
  );
}
