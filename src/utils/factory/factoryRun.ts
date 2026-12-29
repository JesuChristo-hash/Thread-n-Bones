import { DEX, SPECIES } from './factoryDex';
import type { Skill } from './factoryAi';
import { makeUnit, newBattle, nextRand, openBattle, pickOne, randInt, restoreUnit } from './factoryEngine';
import type { Battle, Unit } from './factoryEngine';
import { BRAIN, TRAINERS } from './factoryTrainers';
import type { TypeId } from './factoryTypes';

/**
 * Battle Factory: a run, by the rules of the fourth generation's Battle Factory at level 50 (singles). Seven bouts make a
 * round; every round starts with a fresh three from six; the Factory Head comes at the 21st and the 49th bout.
 * Pure and seeded: every step takes a run and gives back a new one. Rounds count from 1 here, as they do on screen.
 */
export const BOUTS = 7;
export const TEAM = 3;
export const SHELF = 6;
/** The bouts, counted from 1, at which the Head comes down, with the talent of its creatures and the print it gives */
export const HEAD_AT = { 21: { iv: 12, print: 'Silver' }, 49: { iv: 31, print: 'Gold' } } as const;
export const PRINTS = ['Silver', 'Gold'] as const;
export type PrintId = (typeof PRINTS)[number];
export const getHead = (streak: number): { iv: number; print: PrintId } | null => (HEAD_AT as Record<number, { iv: number; print: PrintId }>)[streak + 1] ?? null;

const at = <T>(rows: readonly T[], round: number): T => rows[Math.min(round, rows.length) - 1];
/** Talent (the same in every stat) of everything met in a round, rentals and foes alike */
export const TALENT = [0, 4, 8, 12, 16, 20, 24, 31];
/** Battle Points for finishing a round */
export const POINTS = [5, 5, 20, 5, 7, 7, 20, 9];
/** Every seven creatures taken, first rentals and swaps alike, put one from the next round on the shelf, up to five */
export const TAKEN_PER_BETTER = 7;
export const BETTER_MAX = 5;
export const getBetterCount = (taken: number): number => Math.min(BETTER_MAX, Math.floor(taken / TAKEN_PER_BETTER));
/** From this round on the full roster is out, sovereigns included, with any of their sets */
export const OPEN_ROUND = 8;
/** How well trainers think, round by round: at first they use whatever comes to hand, then what is not useless, then their heads. The Head does from the start. */
const SKILLS: Skill[] = [-2, -2, -2, -1, 0, 1, 1, 2];
/** The last trainers of a round already think like the next round's */
const EARLY_FROM = 4;

interface Rental { sp: string; kit: number }
const everyKit = (tiers: number[], kit?: number): Rental[] =>
  SPECIES.filter(s => tiers.includes(s.tier)).flatMap(s => s.kits.flatMap((_, i) => (kit === undefined || i === kit ? [{ sp: s.id, kit: i }] : [])));
/** What may be met in a round: the young, then the middling with their first and second set, then the full grown with their first to fourth, then anything */
export const getPool = (round: number): Rental[] =>
  round <= 1 ? everyKit([1]) : round <= 3 ? everyKit([2], round - 2) : round < OPEN_ROUND ? everyKit([3], round - 4) : everyKit([3, 4]);
const getHeadPool = (streak: number): Rental[] => (streak < 30 ? everyKit([3], 0) : [...everyKit([3], 3), ...everyKit([4])]);

export interface Foe { trainer: string; team: Unit[]; skill: Skill }
export type Phase = 'draft' | 'scout' | 'bout' | 'spoils' | 'round' | 'over' | 'retired';
export interface Run {
  v: 2;
  seed: number;
  rng: number;
  phase: Phase;
  /** Round under way, from 1; once its seven are won it is already the next one */
  round: number;
  /** Bouts won in this round */
  bout: number;
  streak: number;
  squad: Unit[];
  offer: Unit[];
  foe: Foe | null;
  battle: Battle | null;
  /** This interval's trade has been made */
  traded: boolean;
  trades: number;
  /** Rounds drafted for and swaps made: what betters the shelf */
  taken: number;
  points: number;
  kos: number;
  met: string[];
  uid: number;
}

const copy = (run: Run): Run => structuredClone(run);
const shuffle = <T>(s: { rng: number }, list: T[]): T[] => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand(s) * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};
/** One from a pool: no species and no item twice among those already there */
const rent = (run: Run, pool: Rental[], beside: Unit[], iv: number): Unit => {
  const free = pool.filter(p => !beside.some(u => u.sp === p.sp || DEX[u.sp].kits[u.kit].item === DEX[p.sp].kits[p.kit].item));
  const { sp, kit } = pickOne(run, free);
  return makeUnit(sp, kit, iv, `u${run.uid++}`);
};

const stockShelf = (run: Run) => {
  const better = getBetterCount(run.taken);
  const shelf: Unit[] = [];
  for (let i = 0; i < SHELF; i++) {
    const round = run.round + (i < better ? 1 : 0);
    shelf.push(rent(run, getPool(round), shelf, at(TALENT, round)));
  }
  run.offer = shuffle(run, shelf);
  run.squad = [];
  run.foe = null;
  run.phase = 'draft';
};

const nextFoe = (run: Run) => {
  const head = getHead(run.streak);
  const trainer = head ? BRAIN : pickOne(run, TRAINERS.filter(t => !run.met.includes(t.id)));
  if (!head) run.met = [...run.met, trainer.id].slice(-10);
  // The first six bring this round's creatures or the last one's, the seventh the next one's
  const from = run.bout === BOUTS - 1 ? run.round + 1 : Math.max(1, run.round - randInt(run, 0, 1));
  const pool = head ? getHeadPool(run.streak) : getPool(from);
  const team: Unit[] = [];
  while (team.length < TEAM) team.push(rent(run, pool, [...run.squad, ...team], head ? head.iv : at(TALENT, from)));
  run.foe = { trainer: trainer.id, team, skill: head ? (run.streak < 30 ? 1 : 2) : at(SKILLS, run.round + (run.bout >= EARLY_FROM ? 1 : 0)) };
  run.phase = 'scout';
};

export const startRun = (seed: number): Run => {
  const run: Run = { v: 2, seed, rng: seed | 0, phase: 'draft', round: 1, bout: 0, streak: 0, squad: [], offer: [], foe: null, battle: null, traded: false, trades: 0, taken: 0, points: 0, kos: 0, met: [], uid: 1 };
  stockShelf(run);
  return run;
};

/** Takes the picked creatures, in the order they were picked, and sends for the first trainer. */
export const draft = (prev: Run, uids: string[]): Run => {
  const run = copy(prev);
  if (run.phase !== 'draft' || new Set(uids).size !== TEAM || !uids.every(id => run.offer.some(u => u.uid === id))) return prev;
  run.squad = uids.map(id => run.offer.find(u => u.uid === id)!);
  run.offer = [];
  run.taken++;
  nextFoe(run);
  return run;
};

/** What the desk will say about the next trainer: less with every round */
export interface Hint { names: string[]; move: string | null; type: TypeId | null }
/** The games break a tie between types by this order */
const TYPE_INDEX: TypeId[] = ['Normal', 'Fighting', 'Flying', 'Poison', 'Ground', 'Rock', 'Bug', 'Ghost', 'Steel', 'Fire', 'Water', 'Grass', 'Electric', 'Psychic', 'Ice', 'Dragon', 'Dark'];
export const getHint = (run: Run): Hint => {
  const team = run.foe?.team ?? [];
  const names = team.slice(0, [3, 2, 1][run.round - 1] ?? 0).map(u => u.sp);
  const move = run.round === 3 || run.round === 4 ? team[0]?.moves[0].id ?? null : null;
  const count = (t: TypeId) => team.filter(u => u.types.includes(t)).length;
  const type = run.round >= 5 ? TYPE_INDEX.reduce((best, t) => (count(t) > count(best) ? t : best)) : null;
  return { names, move, type };
};

/** Puts a creature first in line */
export const lead = (prev: Run, idx: number): Run => {
  const run = copy(prev);
  if (run.phase !== 'scout' || !run.squad[idx]) return prev;
  run.squad.unshift(...run.squad.splice(idx, 1));
  return run;
};

export const startBout = (prev: Run): Run => {
  const run = copy(prev);
  if (run.phase !== 'scout' || !run.foe) return prev;
  run.squad = run.squad.map(restoreUnit);
  run.battle = newBattle(Math.floor(nextRand(run) * 2 ** 31), run.squad, run.foe.team);
  openBattle(run.battle);
  run.phase = 'bout';
  return run;
};

/** Settles a bout that has a winner. The seventh won ends the round: no swap, points, and everything goes back. */
export const finishBout = (prev: Run): Run => {
  const run = copy(prev);
  const b = run.battle;
  if (run.phase !== 'bout' || !b || b.winner === null || !run.foe) return prev;
  run.kos += b.sides[0].units.reduce((n, u) => n + u.kos, 0) - run.squad.reduce((n, u) => n + u.kos, 0);
  run.battle = null;
  if (b.winner === 1) {
    run.squad = b.sides[0].units;
    run.foe.team = b.sides[1].units;
    run.phase = 'over';
    return run;
  }
  // Back in the order they stood in before the bout
  run.squad = run.squad.map(old => restoreUnit(b.sides[0].units.find(x => x.uid === old.uid)!));
  // Theirs are mended too, but what they showed is remembered: a swap is made on that alone
  run.foe.team = b.sides[1].units.map(u => {
    const own = DEX[u.sp].kits[u.kit].moves;
    return { ...restoreUnit(u), seen: { ...u.seen, moves: u.seen.moves.filter(m => own.includes(m)) } };
  });
  run.streak++;
  run.bout++;
  run.traded = false;
  run.phase = 'spoils';
  if (run.bout === BOUTS) {
    run.points += at(POINTS, run.round);
    run.round++;
    run.bout = 0;
    run.phase = 'round';
  }
  return run;
};

/** One of yours for one of theirs, once after each bout won */
export const trade = (prev: Run, mine: number, theirs: number): Run => {
  const run = copy(prev);
  const got = run.foe?.team[theirs];
  if (run.phase !== 'spoils' || run.traded || !got || !run.squad[mine]) return prev;
  run.squad[mine] = makeUnit(got.sp, got.kit, got.iv, `u${run.uid++}`);
  run.traded = true;
  run.trades++;
  run.taken++;
  return run;
};

/** On from an interval to the next trainer, or from a round won to the next shelf */
export const moveOn = (prev: Run): Run => {
  const run = copy(prev);
  if (run.phase === 'spoils') nextFoe(run);
  else if (run.phase === 'round') stockShelf(run);
  else return prev;
  return run;
};

export const retire = (prev: Run): Run => (prev.phase === 'round' ? { ...copy(prev), phase: 'retired' } : prev);
