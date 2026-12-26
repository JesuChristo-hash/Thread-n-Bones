/**
 * Quirk batch 6: noticing, town routines and lifting. Pure and hash-only: nothing here reads or writes the
 * sim RNG or `nextId`, so it is safe on render paths and cannot shift a seed's world.
 *
 * Noticing is not a dice roll per tick. Darkness shortens how far a creature can first pick the pilgrim out;
 * once it is hunting (or hurt), it sees at its full range as before. The only rolls in the system are made
 * once per act, in the engine: a lift.
 */
import { getTobTime, type ClockPhase } from './tobTime';

/** How far a creature picks the pilgrim out in plain sight (the old fixed vision range). */
export const SPOT_RANGE = 9;
/** ...in the dark, against a pilgrim who carries no light and stands by no fire. */
export const DARK_SPOT_RANGE = 5;
/** Eyeless things feel for you instead: no light helps them, and none hides you from them. */
export const EYELESS_SPOT_RANGE = 3;
/** Someone with their head down in their work notices only what is under their nose. */
export const DISTRACTED_SPOT_RANGE = 3;
/** Factions that see as well in the dark as in the light (sensors, hive-sense, the dead). */
export const DARK_SIGHTED: ReadonlySet<string> = new Set(['robots', 'hive', 'undead']);
/** Factions with no eyes to blind. */
export const EYELESS: ReadonlySet<string> = new Set(['oozes']);

/** Underground there is no light but what is carried or burning; on the surface, night is dark. */
export function isDarkAt(depth: number, phase: ClockPhase): boolean {
  return depth > 0 || phase === 'night' || phase === 'midnight';
}

export interface SpotInput {
  faction: string;
  dark: boolean;
  /** The pilgrim carries a light or stands near a fire (isPlayerLit). */
  lit: boolean;
  /** The observer is busy at their work. */
  distracted?: boolean;
  base?: number;
}

/** How far this observer first notices the pilgrim. */
export function getSpotRange(i: SpotInput): number {
  const base = i.base ?? SPOT_RANGE;
  if (EYELESS.has(i.faction)) return Math.min(base, EYELESS_SPOT_RANGE);
  let r = base;
  if (i.dark && !i.lit && !DARK_SIGHTED.has(i.faction)) r = Math.min(r, DARK_SPOT_RANGE);
  if (i.distracted) r = Math.min(r, DISTRACTED_SPOT_RANGE);
  return r;
}

// ----------------------------------------------------------------------------
// Noise: carried by walking distance through open ground, stopped by walls and shut doors.
// ----------------------------------------------------------------------------
/** A fight wakes sleepers this many steps away. */
export const FIGHT_NOISE = 8;
/** A botched lift, a yelp and a scuffle. */
export const LIFT_NOISE = 4;
/** A loud shot (anything but a bow, sling or thrown thing). */
export const SHOT_NOISE = 8;
/** Post-audit: forcing an owned chest, crate or wardrobe: enough to rouse the household, not the street. */
export const LID_NOISE = 5;
/** A blow on a wall: iron on stone carries further than a shot. */
export const DIG_NOISE = 12;

export function isQuietMissile(name: string): boolean {
  return /\b(bow|sling|dart|javelin|throwing|blowgun)\b/i.test(name);
}

/**
 * Every tile a noise reaches, with its walking distance, by breadth-first steps (eight ways) through tiles
 * `carries` lets it pass. The source tile is always reached.
 */
export function spreadNoise(
  w: number,
  h: number,
  x: number,
  y: number,
  steps: number,
  carries: (i: number) => boolean
): Map<number, number> {
  const out = new Map<number, number>([[y * w + x, 0]]);
  let frontier = [y * w + x];
  for (let d = 1; d <= steps && frontier.length > 0; d++) {
    const next: number[] = [];
    for (const i of frontier) {
      const cx = i % w;
      const cy = Math.floor(i / w);
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const nx = cx + dx;
          const ny = cy + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const ni = ny * w + nx;
          if (out.has(ni) || !carries(ni)) continue;
          out.set(ni, d);
          next.push(ni);
        }
    }
    frontier = next;
  }
  return out;
}

// ----------------------------------------------------------------------------
// Town routines: derived from the clock and a hash of the person, never stored.
// ----------------------------------------------------------------------------
export type Routine = 'sleep' | 'work' | 'idle';

export function hashText(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Hours (fractional) this person goes to bed and gets up: bed 21:00-23:00, up 05:00-06:30. */
export const SLEEP_WINDOW_START = 21;
export const SLEEP_WINDOW_END = 5;

export function getSleepHours(seed: string, name: string): { bed: number; rise: number } {
  const h = hashText(`${seed}|sleep|${name}`);
  return { bed: SLEEP_WINDOW_START + (h % 5) * 0.5, rise: SLEEP_WINDOW_END + ((h >>> 4) % 4) * 0.5 };
}

/**
 * What a townsperson is doing at this turn. Asleep between their bed and rise hours; by day (08:00-17:00)
 * at work two hours in three, bent over it and distracted; otherwise about.
 */
export function getRoutine(seed: string, name: string, turn: number): Routine {
  const t = getTobTime(turn);
  const { bed, rise } = getSleepHours(seed, name);
  if (t.hourFloat >= bed || t.hourFloat < rise) return 'sleep';
  if (t.hour >= 8 && t.hour < 17) return hashText(`${seed}|work|${name}|${t.day}|${t.hour}`) % 3 !== 0 ? 'work' : 'idle';
  return 'idle';
}

/**
 * Deals sleeping spots to residents by town index: both lists sorted, the i-th resident gets the i-th spot,
 * so no two people make for the same pillow. Residents past the last spot get none (they sleep where they work).
 */
export function dealSleepSpots(spots: number[], residentIds: string[]): Map<string, number> {
  const s = [...new Set(spots)].sort((a, b) => a - b);
  const r = [...residentIds].sort();
  const out = new Map<string, number>();
  for (let i = 0; i < r.length && i < s.length; i++) out.set(r[i], s[i]);
  return out;
}

// ----------------------------------------------------------------------------
// Lifting
// ----------------------------------------------------------------------------
/** Factions with nothing to lift: a beast carries in its jaws, a machine has plating, a hive has none. */
export const POCKETLESS: ReadonlySet<string> = new Set(['beasts', 'insects', 'robots', 'hive']);
/** At most this many drams come out of one purse, and a purse is lifted once. */
export const PURSE_CAP = 8;
/** Standing lost with a water-sib's people on top of the theft, when the sib catches your hand. */
export const BOND_BREAK_REP = 50;
/** An ooze's acid on the arm that reaches in, success or not. */
export const OOZE_REACH_BURN: [number, number] = [3, 7];
export const OOZE_REACH_RUST = 0.6;

export interface LiftInput {
  agi: number;
  /** The mark's Willpower and level. */
  wil: number;
  level: number;
  asleep?: boolean;
  distracted?: boolean;
  /** Dark here, and the pilgrim carries no light. */
  dark?: boolean;
  /** Hands beyond two. */
  extraHands?: number;
}

/** The odds of a clean lift, 5%..95%. */
export function getLiftChance(i: LiftInput): number {
  let c = 0.5 + (i.agi - i.wil) * 0.03 - Math.max(0, i.level - 1) * 0.02;
  if (i.asleep) c += 0.35;
  else if (i.distracted) c += 0.2;
  if (i.dark) c += 0.1;
  c += Math.min(0.1, Math.max(0, i.extraHands ?? 0) * 0.05);
  return Math.max(0.05, Math.min(0.95, c));
}

/** Drams a purse gives up: a slice of what they carry, never their whole trading purse. */
export function getPurseTake(waterDrams: number): number {
  return Math.max(0, Math.min(PURSE_CAP, Math.floor(waterDrams / 3)));
}

// ----------------------------------------------------------------------------
// Act I: archive rubbings. The three tomb Sultans are dealt across the towns by a seeded permutation, so
// no two archives hold the same name; towns past the third hold none.
// ----------------------------------------------------------------------------
export function dealArchiveRubbings(seed: string, townKeys: string[], tombSultans: number[]): Map<string, number> {
  const perm = [...tombSultans].sort((a, b) => hashText(`${seed}|rub|${a}`) - hashText(`${seed}|rub|${b}`) || a - b);
  const towns = [...townKeys].sort();
  const out = new Map<string, number>();
  for (let i = 0; i < towns.length && i < perm.length; i++) out.set(towns[i], perm[i]);
  return out;
}

/** A broken chrome conduit on the Cherub's stratum: its Reaping comes this many times more slowly. */
export const CONDUIT_REAP_FACTOR = 2;
