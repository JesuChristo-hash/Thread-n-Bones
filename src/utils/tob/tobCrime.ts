/**
 * Phase 12.3: Crime, witnesses, Oathbreaker pressure and overworld danger (pure, no engine imports).
 *
 * The engine owns state mutation; this module owns the rules: who counts as a witness, what a crime
 * costs in standing, how dangerous each overworld biome is, and what lies in wait on the road.
 * Every random roll is drawn through an injected `rand` so the engine's seeded RNG stays authoritative.
 */

import type { FactionId, NonPlayerFactionId } from './tobFactions';

// ============================================================================
// Crime & Witnesses
// ============================================================================

export type CrimeKind = 'assault' | 'murder' | 'theft' | 'water_theft' | 'oathbreaking';

/** Lifetime tally of crimes the settlements of Tob have seen you commit. Lives on the pilot body. */
export interface CrimeRecord {
  assaults: number;
  murders: number;
  thefts: number;
  lastCrimeTurn: number;
}

export function emptyCrimeRecord(): CrimeRecord {
  return { assaults: 0, murders: 0, thefts: 0, lastCrimeTurn: -1 };
}

/** Chebyshev radius inside which an actor with line of sight sees a crime. */
export const WITNESS_RADIUS = 10;

/**
 * Standing lost with the victim's (or owner's) faction. Unwitnessed crimes cost nothing: nobody
 * is left to tell. Murder stacks on whatever getKillRepCost charges for the death itself.
 */
export const CRIME_REP_PENALTY: Record<CrimeKind, number> = {
  assault: 20,
  murder: 50,
  theft: 15,
  water_theft: 20,
  oathbreaking: 0, // Oathbreaking already strips 150 from every faction.
};

export function getCrimeRepPenalty(kind: CrimeKind, witnessed: boolean): number {
  return witnessed ? CRIME_REP_PENALTY[kind] : 0;
}

/**
 * Standing lost for a death, murder aside. Nobody mourns a beast that was already at your throat; a faction
 * at peace with you minds a little, and a storied member is missed either way.
 */
export function getKillRepCost(standing: number, isLegendary: boolean): number {
  if (isLegendary) return 25;
  return standing < 0 ? 0 : 5;
}

/** Days of clean living before the wardens' ledger stops sending anyone after old crimes. */
export const CRIME_FADE_DAYS = 10;
/** Days after which a townsperson you wronged lets it go, if their people bear you no grudge. */
export const PERSONAL_GRUDGE_DAYS = 3;

/** The Look card's line for a grudge time will mend, or '' (null) when it will not. */
export function describePersonalGrudge(days: number | null): string {
  if (days === null) return '';
  return days === 0 ? 'yours to outlast: they will have let it go when you next arrive' : `their own. Leave town, and in ${days === 1 ? 'a day' : `${days} days`} they will let it go`;
}

/** How much an old crime still weighs on the road: 1 on the day, 0 once it has faded. */
export function getCrimeHeat(daysSinceLastCrime: number): number {
  return Math.max(0, Math.min(1, 1 - daysSinceLastCrime / CRIME_FADE_DAYS));
}

export interface WitnessCandidate {
  id: string;
  name: string;
  x: number;
  y: number;
  hp: number;
  faction: FactionId;
  isPlayer: boolean;
  isFollower?: boolean;
  isMerchant?: boolean;
  isDormantBody?: boolean;
  provoked?: boolean;
}

/** Settlement law: wardens, and bounty wardens riding the salt roads. */
export function isWardenLike(a: { id: string; name: string }): boolean {
  return a.id.startsWith('warden-') || a.id.startsWith('bounty-') || a.name.startsWith('Warden ');
}

/** Anyone a settlement would rally to defend: traders, residents, mayors and wardens. */
export function isTownsfolk(a: { id: string; name: string; isMerchant?: boolean }): boolean {
  return Boolean(a.isMerchant) || a.id.startsWith('mayor-') || isWardenLike(a);
}

export interface CrimeScene {
  /** Where the crime happened (victim tile, stolen-from tile). */
  x: number;
  y: number;
  /** Where the offender stands. */
  offenderX: number;
  offenderY: number;
  /** Faction wronged: the victim's or the owner's. */
  victimFaction: FactionId;
  /** Victim id, excluded from the witness list (the victim is handled separately). */
  victimId?: string;
  /** Inside a settlement's town screen: any witness raises the alarm for every warden there. */
  inSettlement: boolean;
  /**
   * Inside a settlement, rally every townsfolk and same-faction bystander even without a direct
   * witness (oathbreaking: the water-bond itself carries the news).
   */
  rallyWholeTown?: boolean;
}

export interface WitnessResult<T> {
  /** Non-hostile actors who saw it happen. */
  witnesses: T[];
  /** Wardens (or, when rallying the whole town, all townsfolk) who did not see it but answer the alarm. */
  alarmed: T[];
}

/**
 * Picks out who saw a crime. A witness is alive, not on the player's side, not already hostile,
 * belongs to the wronged faction or to the town, stands within WITNESS_RADIUS of the offender or
 * the scene, and has line of sight to either.
 */
export function selectCrimeWitnesses<T extends WitnessCandidate>(
  actors: T[],
  scene: CrimeScene,
  isAlreadyHostile: (a: T) => boolean,
  hasLos: (ax: number, ay: number, bx: number, by: number) => boolean,
  /** Quirk batch 6: how far this witness sees (darkness, work); default WITNESS_RADIUS. */
  radiusFor?: (a: T) => number
): WitnessResult<T> {
  const witnesses: T[] = [];
  const bystanders: T[] = [];
  for (const a of actors) {
    if (a.hp <= 0 || a.isPlayer || a.isFollower || a.isDormantBody) continue;
    if (scene.victimId && a.id === scene.victimId) continue;
    if (a.provoked || isAlreadyHostile(a)) continue;
    const cares = a.faction === scene.victimFaction || isTownsfolk(a);
    if (!cares) continue;
    const dOff = Math.max(Math.abs(a.x - scene.offenderX), Math.abs(a.y - scene.offenderY));
    const dScene = Math.max(Math.abs(a.x - scene.x), Math.abs(a.y - scene.y));
    const r = radiusFor ? radiusFor(a) : WITNESS_RADIUS;
    const sees =
      (dOff <= r && hasLos(a.x, a.y, scene.offenderX, scene.offenderY)) ||
      (dScene <= r && hasLos(a.x, a.y, scene.x, scene.y));
    if (sees) witnesses.push(a);
    else bystanders.push(a);
  }
  const alarmed = !scene.inSettlement
    ? []
    : scene.rallyWholeTown
      ? bystanders
      : witnesses.length > 0
        ? bystanders.filter((a) => isWardenLike(a))
        : [];
  return { witnesses, alarmed };
}

export function describeAccusation(kind: CrimeKind, witnessName: string, thing: string): string {
  switch (kind) {
    case 'water_theft':
      return `${witnessName} cries out: "Thief! That is the town's water — every dram of it counted!"`;
    case 'theft':
      return `${witnessName} points at you: "Put back the ${thing}, salt-rat! Wardens!"`;
    case 'assault':
      return `${witnessName} shouts: "Blood in the commons! Take up staves!"`;
    case 'murder':
      return `${witnessName} screams: "Murderer! ${thing} lies dead — seize the killer!"`;
    case 'oathbreaking':
      return `${witnessName} recoils: "Oathbreaker! You drank with ${thing} and then spilled them!"`;
    default:
      return `${witnessName} raises the alarm!`;
  }
}

// ============================================================================
// Oathbreaker trade fallout
// ============================================================================

/** Spread added against an Oathbreaker on both sides of every deal. */
export const OATHBREAKER_TRADE_PENALTY = 0.3;

// ============================================================================
// Overworld danger
// ============================================================================

/**
 * 0 = safe (towns), 1 = well-trodden (dunes, river), 2 = rough, 3 = dangerous, 4 = deadly.
 * Unlisted biomes default to tier 3 so a new biome is never accidentally safe.
 */
export const OVERWORLD_HAZARD_TIER: Record<string, number> = {
  settlement: 0,
  river: 1,
  salt_dunes: 1,
  banana_grove: 2,
  glass_steppe: 3,
  salt_canyons: 3,
  brine_reef: 3,
  bone_jungle: 3,
  mountains: 4,
  kiln_ruins: 4,
  fungal_marshes: 4,
};

/** What the travel bar and Destinations list call each hazard tier. */
export const HAZARD_TIER_LABELS = ['Safe', 'Mild', 'Rough', 'Dangerous', 'Deadly'] as const;

export function getOverworldHazardTier(biome: string): number {
  return OVERWORLD_HAZARD_TIER[biome] ?? 3;
}

/** Unmitigated per-step odds of getting lost, by hazard tier. */
export const LOST_CHANCE_BY_TIER = [0, 0.02, 0.035, 0.06, 0.09];
/** Unmitigated per-step odds of a wilderness ambush, by hazard tier. */
export const AMBUSH_CHANCE_BY_TIER = [0, 0.01, 0.015, 0.02, 0.03];
/** Once lost, odds that something finds you before you find the trail again. */
export const LOST_AMBUSH_CHANCE_BY_TIER = [0, 0.1, 0.15, 0.25, 0.35];
/** Per-step odds of sighting something off the trail that can be investigated or passed by. */
export const SIGHTING_CHANCE_BY_TIER = [0, 0.05, 0.06, 0.07, 0.08];

/** Overworld legs guaranteed quiet after being lost, ambushed or hunted down. */
export const ROAD_CALM_AFTER_TROUBLE = 5;
/** Quiet legs after a sighting, so the prompt never nags. */
export const ROAD_CALM_AFTER_SIGHTING = 2;

export interface WayfindingProfile {
  intMod: number;
  calling?: string;
  mutations: string[];
  cybernetics?: string[];
  /** Phase 21: share of the odds taken away by what is worn (trail boots). */
  gear?: number;
}

/** Phase 21: with other country in sight, a desert traveller has something to steer by. */
export const SAND_EDGE_LOST_MULT = 0.5;

/**
 * Fraction of getting-lost odds shaved off (negative = worse). Sharp minds, road-born callings,
 * dowsing and wings all help; a dull mind hurts. Clamped to [-0.3, 0.75].
 */
export function computeWayfindingMitigation(p: WayfindingProfile): number {
  let m = p.intMod * 0.08;
  if (p.calling === 'nomad') m += 0.3;
  else if (p.calling === 'pilgrim') m += 0.15;
  if (p.mutations.includes('dowsing')) m += 0.15;
  if (p.mutations.includes('wings')) m += 0.25;
  if (p.cybernetics?.includes('optical_bioscanner')) m += 0.1;
  m += p.gear ?? 0;
  return Math.max(-0.3, Math.min(0.75, m));
}

export function computeOverworldLostChance(biome: string, p: WayfindingProfile): number {
  const base = LOST_CHANCE_BY_TIER[getOverworldHazardTier(biome)] ?? 0;
  if (base <= 0) return 0;
  return Math.max(0, Math.min(0.5, base * (1 - computeWayfindingMitigation(p))));
}

export interface RoadPressure {
  biome: string;
  isOathbreaker: boolean;
  /** Player's standing with the settlements' faction (merchants). */
  merchantRep: number;
  /** Lifetime witnessed-or-not crimes; murders count triple. */
  crimeScore: number;
  /** Most hated non-player faction with patrol templates, and its standing. */
  worstFaction?: { id: NonPlayerFactionId; rep: number };
}

/** Bounty wardens ride for Oathbreakers, settlement enemies and serial killers. */
export function computeBountyChance(p: RoadPressure): number {
  if (getOverworldHazardTier(p.biome) === 0) return 0;
  let c = 0;
  if (p.isOathbreaker) c += 0.1;
  if (p.merchantRep <= -100) c += 0.05;
  c += Math.min(0.08, p.crimeScore * 0.01);
  return Math.min(0.22, c);
}

/** Faction war-bands hunt anyone they truly loathe (beyond ordinary baseline enmity). */
export const PATROL_HATRED_THRESHOLD = -250;

export function computePatrolChance(p: RoadPressure): number {
  if (getOverworldHazardTier(p.biome) === 0 || !p.worstFaction) return 0;
  if (p.worstFaction.rep > PATROL_HATRED_THRESHOLD) return 0;
  const depthOfHate = Math.min(250, PATROL_HATRED_THRESHOLD - p.worstFaction.rep);
  return 0.03 + (depthOfHate / 250) * 0.05;
}

export type OverworldEncounterKind = 'ambush' | 'bounty' | 'patrol';

export interface OverworldEncounter {
  kind: OverworldEncounterKind;
  /** Factions to draw templates from (patrol); ambushes use the biome's natives and bounties use wardens. */
  factions: FactionId[];
  count: number;
  /** Highest template minDepth allowed. */
  maxTemplateDepth: number;
}

/**
 * Early-road mercy: a level 1-2 pilgrim meets shallower, smaller war-bands (so no laser turrets or
 * Stratum 2 hunters on a first outing). Bounties are earned, so they are never softened.
 */
export function easeEncounterForLevel<T extends { kind: string; count: number; maxTemplateDepth: number }>(
  enc: T,
  level: number
): T {
  if (enc.kind === 'bounty' || level >= 3) return enc;
  return {
    ...enc,
    count: Math.min(enc.count, level <= 1 ? 2 : 3),
    maxTemplateDepth: Math.min(enc.maxTemplateDepth, Math.max(0, level - 1)),
  };
}

/** Something noticed off the trail. Nothing happens unless the pilgrim chooses to look. */
export interface RoadSighting {
  kind: 'lair' | 'camp' | 'cache';
  count: number;
  maxTemplateDepth: number;
}

/** Rolled only on a step nothing else interrupted. `tradersShun` swaps friendly camps for abandoned packs. */
export function rollRoadSighting(rand: () => number, biome: string, tradersShun: boolean): RoadSighting | null {
  const tier = getOverworldHazardTier(biome);
  if (rand() >= (SIGHTING_CHANCE_BY_TIER[tier] ?? 0)) return null;
  const r = rand();
  const kind = r < 0.5 ? 'lair' : r < 0.75 && !tradersShun ? 'camp' : 'cache';
  const count = kind === 'lair' ? 1 + Math.ceil(tier / 2) : kind === 'cache' && rand() < 0.5 ? 1 : 0;
  return { kind, count, maxTemplateDepth: tier >= 4 ? 2 : tier >= 3 ? 1 : 0 };
}

/**
 * One roll per overworld step: bounty first (it is personal), then a hated faction's patrol,
 * then the biome's own predators. `lost` swaps the ambush odds for the much worse lost odds.
 */
export function rollOverworldEncounter(
  rand: () => number,
  p: RoadPressure,
  lost: boolean
): OverworldEncounter | null {
  const tier = getOverworldHazardTier(p.biome);
  if (tier === 0) return null;
  const maxTemplateDepth = tier >= 4 ? 2 : tier >= 3 ? 1 : 0;

  if (rand() < computeBountyChance(p)) {
    return { kind: 'bounty', factions: ['merchants'], count: p.isOathbreaker ? 3 : 2, maxTemplateDepth };
  }
  if (p.worstFaction && rand() < computePatrolChance(p)) {
    return { kind: 'patrol', factions: [p.worstFaction.id], count: 2 + (tier >= 3 ? 1 : 0), maxTemplateDepth: 2 };
  }
  const ambushOdds = (lost ? LOST_AMBUSH_CHANCE_BY_TIER : AMBUSH_CHANCE_BY_TIER)[tier] ?? 0;
  if (rand() < ambushOdds) {
    const count = 1 + Math.ceil(tier / 2) + (rand() < 0.5 ? 0 : 1);
    return { kind: 'ambush', factions: [], count, maxTemplateDepth };
  }
  return null;
}
