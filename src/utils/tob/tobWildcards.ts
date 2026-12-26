/**
 * Step 6: Factions, Asymmetric Creatures & Wildcards — persistent friction-curable Stat Drain,
 * blank faction-rep writs, and reprogrammable recoilers (pure, no engine imports, no RNG).
 */
export type AttrKey = 'str' | 'agi' | 'tou' | 'int' | 'wil' | 'ego';

export type AttrDrainMap = Partial<Record<AttrKey, number>>;

export interface ImprintedZone {
  owX: number;
  owY: number;
  subX: number;
  subY: number;
  depth: number;
  zoneName: string;
}

export const DRAIN_CURE_DRAMS = 60;
/**
 * Blank Writs of Standing. Four at most in a run (two under shrines, one folded into the first Sultan's relic read,
 * one on one stall in all of Tob), a modest sum each, and no faction honours a second: a writ is worth pairing with
 * something, never a way past a grudge by itself.
 */
export const REP_WRIT_BONUS = 60;
export const WRIT_NAME = 'Blank Writ of Standing';
export const WRIT_SHRINE_CAP = 2;
/** One underground shrine in this many has one under it, by hash. */
export const WRIT_SHRINE_ODDS = 3;
export const WRIT_VALUE = 180;

/** The one Reprogrammable Recoiler: sold once, on one tinker's (or arms seller's) stall, in one town the seed picks. */
export const RECOILER_NAME = 'Reprogrammable Recoiler';
export const RECOILER_VALUE = 120;
/** Energy Cells, or charge from a socketed cell, that one jump burns (the Oakhaven Recoiler's price). */
export const RECOILER_CELLS = 2;

export interface WritLedger {
  shrines: number;
  relic?: boolean;
  stocked?: boolean;
  /** Factions that have honoured one. */
  signed: string[];
}

/** Applies persistent attribute drain onto an actor without mutating base `attrs`. */
export function applyStatDrain(
  actor: { attrDrain?: AttrDrainMap },
  key: AttrKey,
  amount: number
): void {
  if (amount <= 0) return;
  const next = { ...(actor.attrDrain ?? {}) };
  next[key] = (next[key] ?? 0) + amount;
  actor.attrDrain = next;
}

/** Reads the drained amount for a single attribute. */
export function getStatDrain(actor: { attrDrain?: AttrDrainMap }, key: AttrKey): number {
  return Math.max(0, actor.attrDrain?.[key] ?? 0);
}

/** Total points drained across all six attributes. */
export function getTotalStatDrain(actor: { attrDrain?: AttrDrainMap }): number {
  if (!actor.attrDrain) return 0;
  return Object.values(actor.attrDrain).reduce((acc, v) => acc + Math.max(0, v ?? 0), 0);
}

/** Clears persistent stat drain (one attribute or all). Returns true if anything was drained. */
export function cureStatDrain(actor: { attrDrain?: AttrDrainMap }, key?: AttrKey): boolean {
  if (!actor.attrDrain) return false;
  if (key) {
    if (!(actor.attrDrain[key] ?? 0)) return false;
    const next = { ...actor.attrDrain };
    delete next[key];
    actor.attrDrain = Object.keys(next).length > 0 ? next : undefined;
    return true;
  }
  if (getTotalStatDrain(actor) <= 0) return false;
  actor.attrDrain = undefined;
  return true;
}
