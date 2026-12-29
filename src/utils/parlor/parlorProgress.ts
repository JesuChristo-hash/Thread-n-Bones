/**
 * Standing in the parlor: what a solo player keeps from one sitting to the next.
 *
 * Marks are earned at solo tables only: one for each rival knocked out while you still sit, more for
 * clearing the table. They never go down. They raise your rank, and each rank brings a new felt or card
 * back, for looks alone. Clearing a table also opens the next one down the stair, where rivals sit with
 * more Bones and the stakes start higher; going broke sends you back to the first.
 */
export type ParlorGameKey = 'stud' | 'blackjack';

export interface TableTerms {
  name: string;
  rivalChips: number;
  /** How many steps up the stakes begin. */
  stakeStep: number;
  /** Marks for clearing it. */
  prize: number;
}

export const TABLES: TableTerms[] = [
  { name: 'The Front Table', rivalChips: 100, stakeStep: 0, prize: 2 },
  { name: 'The Long Table', rivalChips: 110, stakeStep: 0, prize: 3 },
  { name: 'The Cellar Table', rivalChips: 120, stakeStep: 1, prize: 4 },
  { name: 'The Red Table', rivalChips: 135, stakeStep: 1, prize: 6 },
  { name: 'The Last Table', rivalChips: 150, stakeStep: 2, prize: 8 },
];
export const MARKS_PER_RIVAL = 1;

export type FeltId = 'crimson' | 'moss' | 'midnight' | 'ash' | 'gilt';
export type BackId = 'blood' | 'bone' | 'ink' | 'gilt';

export interface Rank {
  name: string;
  marks: number;
  felt?: FeltId;
  back?: BackId;
}

export const RANKS: Rank[] = [
  { name: 'Stray', marks: 0, felt: 'crimson', back: 'blood' },
  { name: 'Regular', marks: 4, felt: 'moss' },
  { name: 'Sharp', marks: 10, back: 'bone' },
  { name: 'Cellar Hand', marks: 20, felt: 'midnight' },
  { name: 'Velvet Hand', marks: 35, back: 'ink' },
  { name: 'House Favourite', marks: 55, felt: 'ash' },
  { name: 'Keeper of the Parlor', marks: 80, felt: 'gilt', back: 'gilt' },
];

export interface ParlorProgress {
  marks: number;
  felled: number;
  cleared: Record<ParlorGameKey, number>;
  /** The table you sit at next, from 0. */
  rung: Record<ParlorGameKey, number>;
  /** The most tables cleared in a row. */
  best: Record<ParlorGameKey, number>;
  streak: Record<ParlorGameKey, number>;
  felt: FeltId;
  back: BackId;
}

const zero = () => ({ stud: 0, blackjack: 0 });
export const freshProgress = (): ParlorProgress => ({
  marks: 0, felled: 0, cleared: zero(), rung: zero(), best: zero(), streak: zero(), felt: 'crimson', back: 'blood',
});

export const rankIndex = (marks: number): number => RANKS.reduce((best, r, i) => (marks >= r.marks ? i : best), 0);
export const rankName = (i: number | undefined): string => RANKS[Math.max(0, Math.min(RANKS.length - 1, i ?? 0))].name;
export const nextRank = (marks: number): Rank | null => RANKS[rankIndex(marks) + 1] ?? null;
export const tableAt = (rung: number): TableTerms => TABLES[Math.max(0, Math.min(TABLES.length - 1, rung))];

export const feltsOf = (marks: number): FeltId[] => RANKS.slice(0, rankIndex(marks) + 1).flatMap((r) => (r.felt ? [r.felt] : []));
export const backsOf = (marks: number): BackId[] => RANKS.slice(0, rankIndex(marks) + 1).flatMap((r) => (r.back ? [r.back] : []));
export const rankOfFelt = (id: FeltId): Rank => RANKS.find((r) => r.felt === id) as Rank;
export const rankOfBack = (id: BackId): Rank => RANKS.find((r) => r.back === id) as Rank;

export function fellRivals(p: ParlorProgress, n: number): ParlorProgress {
  return n > 0 ? { ...p, felled: p.felled + n, marks: p.marks + n * MARKS_PER_RIVAL } : p;
}

export function clearTable(p: ParlorProgress, game: ParlorGameKey, rung: number): ParlorProgress {
  const streak = p.streak[game] + 1;
  return {
    ...p,
    marks: p.marks + tableAt(rung).prize,
    cleared: { ...p.cleared, [game]: p.cleared[game] + 1 },
    rung: { ...p.rung, [game]: Math.min(TABLES.length - 1, rung + 1) },
    streak: { ...p.streak, [game]: streak },
    best: { ...p.best, [game]: Math.max(p.best[game], streak) },
  };
}

/** Broke, or walked out on a table still in play. */
export function loseTable(p: ParlorProgress, game: ParlorGameKey): ParlorProgress {
  return { ...p, rung: { ...p.rung, [game]: 0 }, streak: { ...p.streak, [game]: 0 } };
}

const KEY = 'parlor_progress_v1';

export function loadProgress(): ParlorProgress {
  const base = freshProgress();
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<ParlorProgress> | null;
    if (!raw) return base;
    const whole = (v: unknown) => Math.max(0, Math.floor(Number(v)) || 0);
    const pair = (v?: Partial<Record<ParlorGameKey, number>>) => ({ stud: whole(v?.stud), blackjack: whole(v?.blackjack) });
    const p: ParlorProgress = {
      marks: whole(raw.marks), felled: whole(raw.felled), cleared: pair(raw.cleared), rung: pair(raw.rung),
      best: pair(raw.best), streak: pair(raw.streak), felt: raw.felt ?? base.felt, back: raw.back ?? base.back,
    };
    if (!feltsOf(p.marks).includes(p.felt)) p.felt = base.felt;
    if (!backsOf(p.marks).includes(p.back)) p.back = base.back;
    return p;
  } catch {
    return base;
  }
}

export function saveProgress(p: ParlorProgress) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {}
}
