/**
 * Pass A: item QoL metadata rules (locked, important, note). Pure, no engine imports, no RNG.
 *
 * - `locked`: blocks destructive/relinquishing verbs (drop, sell, fence, scrap, reverse-engineer, throw, Golem sacrifice).
 * - `important`: pins items to the top of pack sections and spares them from bulk scrap/fencing.
 * - `note`: short player-authored label shown on pack rows, the centered popup, Trade satchel, and Look.
 */

export const ITEM_NOTE_MAX_LEN = 80;

export interface ItemQoLLike {
  name: string;
  unidentified?: boolean;
  unidentifiedName?: string;
  locked?: boolean;
  important?: boolean;
  note?: string;
}

/** Collapse control characters/newlines/runs of whitespace, trim, and clamp to ITEM_NOTE_MAX_LEN. Empty -> undefined. */
export function sanitizeItemNote(raw: string | undefined): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const cleaned = raw.replace(/[\x00-\x1f\x7f]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!cleaned) return undefined;
  return cleaned.slice(0, ITEM_NOTE_MAX_LEN).trim() || undefined;
}

export function getItemDisplayLabel(item: Pick<ItemQoLLike, 'name' | 'unidentified' | 'unidentifiedName'>): string {
  return item.unidentified ? item.unidentifiedName || 'Strange Artifact' : item.name;
}

export function getLockedItemRefusal(
  item: Pick<ItemQoLLike, 'name' | 'unidentified' | 'unidentifiedName'>,
  verb: string
): string {
  return `${getItemDisplayLabel(item)} is locked — unlock it first before you ${verb} it.`;
}

/** True when an item should be spared by bulk operations (Scrap Junk, bulk fencing). */
export function isItemProtectedFromBulk(item: Pick<ItemQoLLike, 'locked' | 'important'>): boolean {
  return Boolean(item.locked || item.important);
}

/** Sort pack/satchel items within a section: important first, then alphabetical display label. */
export function comparePackItems<T extends ItemQoLLike>(a: T, b: T): number {
  const imp = (b.important ? 1 : 0) - (a.important ? 1 : 0);
  if (imp !== 0) return imp;
  return getItemDisplayLabel(a).localeCompare(getItemDisplayLabel(b));
}

/** Explicitly strip player QoL flags when duplicating items or handing ownership to a merchant. */
export function stripItemQoLFlags<T extends { locked?: boolean; important?: boolean; note?: string }>(item: T): T {
  return {
    ...item,
    locked: undefined,
    important: undefined,
    note: undefined,
  };
}
