import { useEffect, useRef, useSyncExternalStore } from 'react';
import { playSound } from '../../audio/ChiptuneAudio';
import type { ParlorSession } from '../../utils/parlor/parlorSession';

/** Redraw whenever the session's table, line or pending move changes. */
export function useSession(session: ParlorSession<any, any>): number {
  return useSyncExternalStore(session.subscribe, () => session.version);
}

export function sound(name: Parameters<typeof playSound>[0]) {
  try {
    playSound(name);
  } catch {}
}

/**
 * Keys for the table's buttons. A key with no entry is left alone, and so is any key typed into a field
 * or held with Ctrl. Handled keys never also press the focused button.
 */
export function useKeys(keys: Record<string, (() => void) | undefined | false>, on = true) {
  const latest = useRef(keys);
  latest.current = keys;
  useEffect(() => {
    if (!on) return;
    const down = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey || /^(INPUT|TEXTAREA)$/.test((e.target as HTMLElement)?.tagName)) return;
      const run = latest.current[e.key.length === 1 ? e.key.toLowerCase() : e.key];
      if (!run) return;
      e.preventDefault();
      if (!e.repeat) run();
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, [on]);
}
