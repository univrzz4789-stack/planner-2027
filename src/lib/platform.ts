/**
 * Runtime helpers that behave differently inside the packaged desktop/mobile shell.
 * Tauri v2 injects `__TAURI_INTERNALS__` into the webview; a plain browser has neither.
 */

export function isTauri(): boolean {
  if (typeof window === 'undefined') return false;
  return '__TAURI_INTERNALS__' in window || '__TAURI__' in window;
}

export type ClientPlatform = 'windows' | 'macos' | 'android' | 'ios' | 'web';

export function detectPlatform(): ClientPlatform {
  if (typeof navigator === 'undefined') return 'web';
  const ua = navigator.userAgent;
  if (/android/i.test(ua)) return 'android';
  if (/iphone|ipad|ipod/i.test(ua)) return 'ios';
  if (/windows/i.test(ua)) return 'windows';
  if (/macintosh|mac os x/i.test(ua)) return 'macos';
  return 'web';
}

/** Open a URL in the user's browser from the app shell, or a new tab on the web. */
export async function openExternal(url: string): Promise<void> {
  const target = url.trim();
  if (!target) return;
  if (isTauri()) {
    try {
      const { openUrl } = await import('@tauri-apps/plugin-opener');
      await openUrl(target);
      return;
    } catch {
      /* fall through to window.open if the native opener is unavailable */
    }
  }
  window.open(target, '_blank', 'noopener,noreferrer');
}
