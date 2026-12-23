/**
 * Key remapping. A keymap is built only from swaps, so it is always a permutation: giving an action another
 * action's key hands that action the old key, and nothing can end up unreachable.
 * Digits, arrows, the number pad, Space, Tab, Enter, Esc, Backspace, comma, period and ? are fixed.
 * Inside the character window, the physical [ and ] always cycle its tabs, whatever they are bound to.
 */
export const REMAPPABLE_KEYS: ReadonlyArray<{ key: string; label: string }> = [
  { key: 'w', label: 'Move north' },
  { key: 'a', label: 'Move west' },
  { key: 's', label: 'Move south' },
  { key: 'd', label: 'Move east' },
  { key: 'y', label: 'Move northwest' },
  { key: 'u', label: 'Move northeast' },
  { key: 'b', label: 'Move southwest' },
  { key: 'n', label: 'Move southeast / Nook' },
  { key: 'o', label: 'Auto-explore' },
  { key: 'g', label: 'Pick up / harvest' },
  { key: 'h', label: 'Shut a door' },
  { key: 'l', label: 'Look' },
  { key: 'z', label: 'Wait an hour' },
  { key: '`', label: 'Rest until healed' },
  { key: 'm', label: 'Overworld' },
  { key: 'x', label: 'Fire missile' },
  { key: 't', label: 'Throw grenade' },
  { key: 'p', label: 'Sprint' },
  { key: 'v', label: 'Blade stance' },
  { key: '-', label: 'Dig / force (then a direction)' },
  { key: '=', label: 'Lift / pick a pocket (then a direction)' },
  { key: ';', label: 'Companions follow / hold / stand down' },
  { key: "'", label: 'Companions: gear' },
  { key: 'i', label: 'Inventory' },
  { key: 'k', label: 'Skills' },
  { key: 'j', label: 'Journal' },
  { key: 'f', label: 'Factions' },
  { key: 'c', label: 'Campfire' },
  { key: 'r', label: 'Return to own body' },
];

/** Physical key -> the default key it now acts as. Identity entries are never stored. */
export type TobKeymap = Record<string, string>;

const ASSIGNABLE = /^[a-z`;'[\]\\=-]$/;

export function isAssignableKey(key: string): boolean {
  return ASSIGNABLE.test(key.toLowerCase());
}

/** The physical key that currently performs the action whose default key is `action`. */
export function keyForAction(map: TobKeymap, action: string): string {
  return Object.keys(map).find((physical) => map[physical] === action) ?? action;
}

/** Puts `action` on `physical`; whatever was there moves to the key `action` just left. */
export function bindKey(map: TobKeymap, action: string, physical: string): TobKeymap {
  const to = physical.toLowerCase();
  const from = keyForAction(map, action);
  if (from === to || !isAssignableKey(to)) return map;
  const next: TobKeymap = { ...map, [to]: action, [from]: map[to] ?? to };
  for (const k of Object.keys(next)) if (next[k] === k) delete next[k];
  return next;
}

/** Accepts only a clean permutation; anything else (old or hand-edited storage) falls back to defaults. */
export function parseKeymap(raw: string | null): TobKeymap {
  try {
    const data: unknown = raw ? JSON.parse(raw) : null;
    if (!data || typeof data !== 'object') return {};
    const entries = Object.entries(data as Record<string, unknown>);
    const ok = entries.every(([k, v]) => isAssignableKey(k) && typeof v === 'string' && isAssignableKey(v));
    const keys = entries.map(([k]) => k).sort().join(' ');
    const values = entries.map(([, v]) => String(v)).sort().join(' ');
    return ok && keys === values ? (data as TobKeymap) : {};
  } catch {
    return {};
  }
}

const UNSHIFTED: Record<string, string> = {
  '~': '`', ':': ';', '"': "'", '{': '[', '}': ']', '|': '\\', '+': '=', _: '-',
};

/** What a keypress should be read as, or null when it is not remapped. Shift keeps its letter case. */
export function translateKey(map: TobKeymap, key: string, shift: boolean): { key: string; code: string } | null {
  const to = map[UNSHIFTED[key] ?? key.toLowerCase()];
  if (!to) return null;
  const isLetter = /^[a-z]$/.test(to);
  return { key: isLetter && shift ? to.toUpperCase() : to, code: isLetter ? `Key${to.toUpperCase()}` : '' };
}
