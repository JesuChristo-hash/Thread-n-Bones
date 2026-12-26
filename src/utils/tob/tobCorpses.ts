/**
 * Quirk batch 8: what a body leaves when it dies, and who comes for it. Pure and hash-only: no engine import,
 * no RNG. Whether a death leaves a corpse is a hash of the seed and the dead actor's id, so corpses never
 * shift the sim RNG. How fresh a corpse is comes from the turn it died; nothing about it is ticked.
 */
import { unwrapActorBaseName } from './tobActorSprites';
import type { FactionId } from './tobFactions';

export interface CorpseWeapon {
  name: string;
  diceCount: number;
  diceSides: number;
  basePV: number;
  maxPV: number;
}

/** Everything a corpse remembers of the creature it was: enough to cook it, or to stand it back up. */
export interface CorpseInfo {
  base: string;
  faction: FactionId;
  level: number;
  maxHp: number;
  glyph: string;
  color: string;
  weapon: CorpseWeapon;
  av: number;
  dv: number;
  quickness: number;
  diedTurn: number;
  /** It had a name of its own. */
  legendary?: boolean;
}

/** A corpse turns at half a day, rots at a day and a half, and is gone from the ground after three days. */
export const CORPSE_STALE_AT = 600;
export const CORPSE_ROTTEN_AT = 1800;
export const CORPSE_GONE_AT = 3600;

export type CorpseState = 'fresh' | 'stale' | 'rotten';

export function getCorpseState(diedTurn: number, turn: number): CorpseState {
  const age = Math.max(0, turn - diedTurn);
  return age < CORPSE_STALE_AT ? 'fresh' : age < CORPSE_ROTTEN_AT ? 'stale' : 'rotten';
}

export const CORPSE_STATE_LABEL: Record<CorpseState, string> = { fresh: 'fresh', stale: 'turning', rotten: 'rotten' };

/** Factions with no flesh to leave: machines, slime, bone and things that were never alive. */
const FLESHLESS: ReadonlySet<string> = new Set(['robots', 'oozes', 'undead', 'newly_sentient']);

export interface CorpseSource {
  id: string;
  name: string;
  faction: FactionId;
  maxHp: number;
  aiRole?: string;
  isBoss?: boolean;
  isGuardian?: boolean;
  isLegendary?: boolean;
  isTemporalClone?: boolean;
  /** Woken by Spray-a-Brain: what falls apart was never flesh, or was already a corpse. */
  animated?: unknown;
}

/** Chance out of 100 that this death leaves a corpse. */
export function getCorpseChance(src: CorpseSource): number {
  if (FLESHLESS.has(src.faction) || src.animated || src.isTemporalClone || src.isBoss) return 0;
  if (src.aiRole === 'turret' || src.aiRole === 'decoy') return 0;
  if (src.isGuardian || src.isLegendary) return 100;
  return src.maxHp <= 8 ? 50 : 70;
}

function hashText(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function leavesCorpse(seed: string, src: CorpseSource): boolean {
  return hashText(`${seed}:corpse:${src.id}`) % 100 < getCorpseChance(src);
}

/** The creature's own name, without "Clone of" or a legendary's title. */
export function getCorpseBase(name: string): string {
  return unwrapActorBaseName(name) || name;
}

/** Bodies are heavy: a third of the creature's health in pounds, between 2 and 40. */
export function getCorpseWeight(maxHp: number): number {
  return Math.max(2, Math.min(40, Math.round(maxHp / 3)));
}

/** Scavengers that leave a fight, or a chase, for meat lying in the open. */
export const CARRION_FEEDERS: ReadonlySet<string> = new Set([
  'Cave Rat',
  'Cliff Vulture',
  'Ossuary Hound',
  'Salt Coyote',
  'Red Stray',
  'Rib Crawler',
  'Snapjaw Scavenger',
  'Brine Crab',
]);

export function isCarrionFeeder(name: string): boolean {
  return CARRION_FEEDERS.has(getCorpseBase(name));
}

/** How far a feeder smells meat it can see. */
export const CARRION_SCENT = 7;
/** Turns a feeder spends on a corpse once it reaches it (its own turns: a quick hound eats faster). */
export const FEED_TURNS = 10;

export interface RawMeal {
  heal: number;
  /** Toughness save against food poisoning. */
  saveDc: number;
  poisonTurns: number;
  /** Chance, before resistances, of catching glotrot from it. */
  diseaseChance: number;
}

/** Eating a corpse raw: some health back, and a gamble that grows with its age. */
export function getRawMeal(state: CorpseState, maxHp: number): RawMeal {
  const full = Math.max(2, Math.min(10, 2 + Math.round(maxHp / 6)));
  if (state === 'fresh') return { heal: full, saveDc: 10, poisonTurns: 3, diseaseChance: 0 };
  if (state === 'stale') return { heal: Math.ceil(full / 2), saveDc: 14, poisonTurns: 5, diseaseChance: 0.05 };
  return { heal: 0, saveDc: 18, poisonTurns: 8, diseaseChance: 0.2 };
}

/** Strips of jerky a corpse cuts into at a campfire. Rotten meat yields nothing. */
export function getButcherYield(state: CorpseState, maxHp: number): number {
  if (state === 'rotten') return 0;
  const full = Math.max(1, Math.min(4, Math.floor(maxHp / 12)));
  return state === 'fresh' ? full : Math.max(1, Math.floor(full / 2));
}

/** Turns butchering takes at the fire. */
export const BUTCHER_TURNS = 20;

/** Turns a risen corpse keeps walking before the slurry gives out: less, the longer it lay. */
export function getRisenLifespan(state: CorpseState): number {
  return state === 'fresh' ? 400 : state === 'stale' ? 250 : 120;
}
