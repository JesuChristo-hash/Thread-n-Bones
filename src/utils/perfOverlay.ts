/**
 * Dev-only FPS perf overlay switch. Enabled by URL flag `?perf=1` or the Dev Menu
 * (Archive tab) toggle. Persisted in sessionStorage only (never localStorage), default OFF.
 */
const KEY = 'tnb_perf_overlay';
let cached: boolean | null = null;

export function isPerfOverlayEnabled(): boolean {
  if (cached !== null) return cached;
  let v = false;
  try {
    const q = new URLSearchParams(window.location.search).get('perf');
    if (q === '1' || q === 'true') v = true;
    else if (q === '0' || q === 'false') v = false;
    else v = sessionStorage.getItem(KEY) === '1';
  } catch {}
  cached = v;
  return v;
}

export function setPerfOverlayEnabled(next: boolean): void {
  cached = next;
  try {
    sessionStorage.setItem(KEY, next ? '1' : '0');
  } catch {}
}
