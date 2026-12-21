/**
 * Who may open the Dev Menu. The five-tap gesture always works on a machine running the game
 * locally; on the public site the browser must first be unlocked once by opening the page with
 * `?dev=1` (`?dev=0` locks it again). This stops accidents, it is not a secret.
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
