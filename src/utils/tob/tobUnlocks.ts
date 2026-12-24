/**
 * Unlocks that outlive a run, in a localStorage key of their own. Nothing that saves, loads, wipes or compresses
 * a run touches it: the save summary (`caverns_of_tob_meta_v2`) is rebuilt from the active run on every save,
 * so nothing that must last may live there. No engine import.
 */
export const TOB_UNLOCKS_KEY = 'tob_unlocks_v1';

export interface TobUnlocks {
  /** The pilgrim has risen from the Ascension Pylon once, on any seed: the Fugitive origin is open. */
  fugitiveUnlocked: boolean;
}

type Store = Pick<Storage, 'getItem' | 'setItem'>;

function defaultStore(): Store | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function readTobUnlocks(store: Store | null = defaultStore()): TobUnlocks {
  try {
    const raw = JSON.parse(store?.getItem(TOB_UNLOCKS_KEY) ?? '{}');
    return { fugitiveUnlocked: raw?.fugitiveUnlocked === true };
  } catch {
    return { fugitiveUnlocked: false };
  }
}

/** Opens the Fugitive origin for good. Written once; a second Ascension changes nothing. */
export function unlockFugitive(store: Store | null = defaultStore()): void {
  if (!store || readTobUnlocks(store).fugitiveUnlocked) return;
  try {
    store.setItem(TOB_UNLOCKS_KEY, JSON.stringify({ fugitiveUnlocked: true } satisfies TobUnlocks));
  } catch {
    // Storage full or refused: the run itself is unharmed.
  }
}
