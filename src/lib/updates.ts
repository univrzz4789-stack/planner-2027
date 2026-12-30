import { detectPlatform, type ClientPlatform } from '@/lib/platform';

/** Injected by Vite from package.json. Falls back to a placeholder in non-Vite contexts. */
export const APP_VERSION: string = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '0.0.0';

export type UpdateDownloadKey = 'windows' | 'macos' | 'android' | 'ios';

export interface UpdateFeed {
  version: string;
  releasedAt?: string;
  notes?: string;
  /** Where buyers can always find every platform download (Gumroad library or product page). */
  gumroad?: string;
  downloads?: Partial<Record<UpdateDownloadKey, string>>;
}

export type UpdateCheckResult =
  | { status: 'unconfigured' }
  | { status: 'latest'; current: string; latest: string }
  | { status: 'available'; current: string; feed: UpdateFeed }
  | { status: 'error'; message: string };

const DOWNLOAD_KEYS: UpdateDownloadKey[] = ['windows', 'macos', 'android', 'ios'];

export function updateFeedUrl(): string {
  return (import.meta.env.VITE_UPDATE_FEED_URL ?? '').trim();
}

function stripVersion(value: string): string {
  return value.trim().replace(/^v/i, '');
}

/** Returns 1 when a is newer than b, -1 when older, 0 when equal. Handles `1.2.3` and `-beta`. */
export function compareVersions(a: string, b: string): number {
  const [aMain = '', aPre = ''] = stripVersion(a).split('-', 2);
  const [bMain = '', bPre = ''] = stripVersion(b).split('-', 2);
  const aParts = aMain.split('.').map((part) => Number.parseInt(part, 10) || 0);
  const bParts = bMain.split('.').map((part) => Number.parseInt(part, 10) || 0);
  const length = Math.max(aParts.length, bParts.length);
  for (let i = 0; i < length; i += 1) {
    const diff = (aParts[i] ?? 0) - (bParts[i] ?? 0);
    if (diff !== 0) return diff > 0 ? 1 : -1;
  }
  if (!aPre && bPre) return 1;
  if (aPre && !bPre) return -1;
  if (aPre === bPre) return 0;
  return aPre > bPre ? 1 : -1;
}

function optionalString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

export function parseUpdateFeed(raw: unknown): UpdateFeed | null {
  if (!raw || typeof raw !== 'object') return null;
  const record = raw as Record<string, unknown>;
  const version = optionalString(record.version);
  if (!version) return null;
  const feed: UpdateFeed = {
    version,
    releasedAt: optionalString(record.releasedAt),
    notes: optionalString(record.notes),
    gumroad: optionalString(record.gumroad),
  };
  if (record.downloads && typeof record.downloads === 'object') {
    const downloads: Partial<Record<UpdateDownloadKey, string>> = {};
    for (const key of DOWNLOAD_KEYS) {
      const url = optionalString((record.downloads as Record<string, unknown>)[key]);
      if (url) downloads[key] = url;
    }
    if (Object.keys(downloads).length > 0) feed.downloads = downloads;
  }
  return feed;
}

export async function checkForUpdates(): Promise<UpdateCheckResult> {
  const url = updateFeedUrl();
  if (!url) return { status: 'unconfigured' };

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(url, { cache: 'no-store', signal: controller.signal });
    if (!response.ok) {
      throw new Error(`The update server answered with ${response.status}. Try again in a moment.`);
    }
    let raw: unknown;
    try {
      raw = await response.json();
    } catch {
      throw new Error("The update feed couldn't be read. Try again in a moment.");
    }
    const feed = parseUpdateFeed(raw);
    if (!feed) throw new Error("The update feed couldn't be read. Try again in a moment.");
    if (compareVersions(feed.version, APP_VERSION) > 0) {
      return { status: 'available', current: APP_VERSION, feed };
    }
    return { status: 'latest', current: APP_VERSION, latest: feed.version };
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      return { status: 'error', message: 'The update check timed out. Check your connection and try again.' };
    }
    if (error instanceof TypeError) {
      return { status: 'error', message: "Couldn't reach the update server. Check your connection and try again." };
    }
    return { status: 'error', message: error instanceof Error ? error.message : "Couldn't check for updates." };
  } finally {
    window.clearTimeout(timer);
  }
}

const PLATFORM_DOWNLOAD: Record<Exclude<ClientPlatform, 'web'>, { key: UpdateDownloadKey; label: string }> = {
  windows: { key: 'windows', label: 'Windows' },
  macos: { key: 'macos', label: 'macOS' },
  android: { key: 'android', label: 'Android' },
  ios: { key: 'ios', label: 'iOS' },
};

/** Pick the best download link for the device the app is running on. */
export function updateDownloadLink(
  feed: UpdateFeed,
  platform: ClientPlatform = detectPlatform(),
): { url: string; label: string } | null {
  if (platform !== 'web') {
    const entry = PLATFORM_DOWNLOAD[platform];
    const url = feed.downloads?.[entry.key];
    if (url) return { url, label: `Download for ${entry.label}` };
  }
  if (feed.gumroad) return { url: feed.gumroad, label: 'Open download page' };
  const first = feed.downloads ? DOWNLOAD_KEYS.map((key) => feed.downloads?.[key]).find(Boolean) : undefined;
  if (first) return { url: first, label: 'Open download page' };
  return null;
}
