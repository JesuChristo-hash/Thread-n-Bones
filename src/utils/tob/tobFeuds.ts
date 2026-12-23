/**
 * Feuds (Phase 2 quirk, batch 3): on some strata two rival bands are already at each other's throats when the
 * pilgrim arrives. Pure: no engine import, no RNG. Every choice is a hash of the seed and the place, so a
 * stratum's feud is the same however and whenever it is reached.
 *
 * Who hates whom is not decided here: a feud only ever pairs factions whose standing toward each other
 * (tobFactions' pairwise table) is already at war.
 */
import type { FactionId, NonPlayerFactionId } from './tobFactions';

export interface FeudDef {
  id: string;
  a: NonPlayerFactionId;
  b: NonPlayerFactionId;
  /** Shallowest stratum this feud is fought on. */
  minDepth: number;
  /** What the pilgrim hears on arrival. {A} and {B} are the two sides' names. */
  heard: string;
}

export const FEUDS: readonly FeudDef[] = [
  { id: 'purge', a: 'zealots', b: 'robots', minDepth: 1, heard: 'Hammer on hull, somewhere ahead: {A} are breaking {B} for scrap and sin.' },
  { id: 'unburial', a: 'zealots', b: 'undead', minDepth: 1, heard: 'Chanting, and bones that will not stay down: {A} are laying {B} to rest by force.' },
  { id: 'schism', a: 'zealots', b: 'chrome_zealots', minDepth: 2, heard: 'Two hymns sung against each other: {A} and {B} are settling the question of chrome.' },
  { id: 'rust_tithe', a: 'chrome_zealots', b: 'cult_1', minDepth: 2, heard: 'Someone is shouting a Sultan’s name and someone else is shouting it down: {A} and {B} are at war here.' },
  { id: 'old_reign', a: 'cult_2', b: 'cult_3', minDepth: 2, heard: 'Two reigns, two names, one stratum: {A} and {B} are fighting over whose Sultan it was.' },
  { id: 'audit', a: 'robots', b: 'cult_1', minDepth: 2, heard: 'A machine voice reads out a list of trespasses: {B} are on it, and {A} are carrying out the sentence.' },
  { id: 'harvest', a: 'robots', b: 'undead', minDepth: 1, heard: 'Grinding, and a dry rattle: {A} are salvaging {B} that do not agree they are salvage.' },
];

/** About one stratum in this many holds a feud. */
export const FEUD_ODDS = 5;

/**
 * The bands hold a standoff until the pilgrim comes within this many tiles (or blood is drawn), so a feud is
 * met in progress rather than found long over.
 */
export const FEUD_WAKE_RANGE = 12;

/** Standing gained with one side for each of its enemies the pilgrim kills while the feud is on. */
export const FEUD_AID_REP = 10;

/** The most standing one feud can earn. */
export const FEUD_AID_CAP = 40;

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 13;
  h = Math.imul(h, 0x5bd1e995);
  return (h ^ (h >>> 15)) >>> 0;
}

/** A stable number for one choice about one place: `salt` keeps the choices about a place apart. */
export function feudRoll(seed: string, owX: number, owY: number, depth: number, salt: string): number {
  return hash(`${seed}|feud|${owX},${owY}|${depth}|${salt}`);
}

/**
 * The feud fought on this stratum, or null. `canField(f)` says whether faction f has anyone to send at this
 * depth. Never on the surface.
 */
export function pickFeud(
  seed: string,
  owX: number,
  owY: number,
  depth: number,
  canField: (f: NonPlayerFactionId) => boolean
): FeudDef | null {
  if (depth < 1) return null;
  if (feudRoll(seed, owX, owY, depth, 'odds') % FEUD_ODDS !== 0) return null;
  const open = FEUDS.filter((f) => depth >= f.minDepth && canField(f.a) && canField(f.b));
  if (open.length === 0) return null;
  return open[feudRoll(seed, owX, owY, depth, 'which') % open.length];
}

/** How many fight on each side: two or three, one more from stratum 4 down. */
export function getFeudBandSize(seed: string, owX: number, owY: number, depth: number, side: 'a' | 'b'): number {
  return 2 + (feudRoll(seed, owX, owY, depth, `size-${side}`) % 2) + (depth >= 4 ? 1 : 0);
}

/** The line heard on arrival, with each side's display name. */
export function getFeudLine(feud: FeudDef, nameOf: (f: FactionId) => string): string {
  return feud.heard.replace('{A}', nameOf(feud.a)).replace('{B}', nameOf(feud.b));
}

/** Standing a kill earns with the other side, given what this feud has already paid. */
export function getFeudAid(alreadyEarned: number): number {
  return Math.max(0, Math.min(FEUD_AID_REP, FEUD_AID_CAP - alreadyEarned));
}
