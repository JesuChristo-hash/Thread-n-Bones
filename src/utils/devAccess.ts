import { DEV_KEY_SHA256 } from './devKeyHash';
import { isDesktopApp } from './desktopRuntime';

/**
 * Who may open the Dev Menu (five taps at the top centre).
 * - In a browser: always on a machine running the game locally; on the public site the browser must first be unlocked
 *   once by opening the page with `?dev=1` (`?dev=0` locks it again). This stops accidents, it is not a secret.
 * - In the desktop app: only on a machine holding the owner's key file (`hasDesktopDevKey`). The app serves itself from
 *   tauri.localhost on everyone's machine, so its address must never count as local.
 */
const KEY = 'tnb_dev_access';

const isLocalHost = (host: string): boolean =>
  host === 'localhost' ||
  host === '127.0.0.1' ||
  host === '[::1]' ||
  host.endsWith('.localhost') ||
  host.endsWith('.app.github.dev') || // Codespaces preview
  /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host);

export function hasDevAccess(): boolean {
  if (isDesktopApp()) return import.meta.env.DEV; // `npm run desktop:dev`
  try {
    const q = new URLSearchParams(window.location.search).get('dev');
    if (q === '1' || q === 'true') localStorage.setItem(KEY, '1');
    else if (q === '0' || q === 'false') {
      localStorage.removeItem(KEY);
      return false;
    }
    return isLocalHost(window.location.hostname) || localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

/** Does this machine hold the key file made by scripts/make-dev-key.mjs? Only its hash is in the game. */
export async function hasDesktopDevKey(): Promise<boolean> {
  if (!isDesktopApp() || !DEV_KEY_SHA256) return false;
  try {
    const { invoke } = await import('@tauri-apps/api/core');
    const key = await invoke<string | null>('read_dev_key');
    if (!key) return false;
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key));
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('') === DEV_KEY_SHA256;
  } catch {
    return false;
  }
}
