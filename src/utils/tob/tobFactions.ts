import type { LiquidKind } from './tobLiquids';

export type FactionId =
  | 'player'
  | 'merchants'
  | 'beasts'
  | 'hive'
  | 'undead'
  | 'zealots'
  | 'robots'
  | 'oozes'
  | 'insects'
  | 'apes'
  | 'newly_sentient'
  | 'chrome_zealots'
  | 'cult_1'
  | 'cult_2'
  | 'cult_3';

export type NonPlayerFactionId = Exclude<FactionId, 'player'>;

export const ALL_NON_PLAYER_FACTIONS: NonPlayerFactionId[] = [
  'merchants',
  'beasts',
  'insects',
  'hive',
  'oozes',
  'apes',
  'undead',
  'zealots',
  'robots',
  'chrome_zealots',
  'newly_sentient',
  'cult_1',
  'cult_2',
  'cult_3',
];

export const FACTION_LABELS: Record<NonPlayerFactionId, string> = {
  merchants: 'Water Guild',
  beasts: 'Salt Beasts',
  insects: 'Carapace Insects',
  hive: 'Spore Hive',
  oozes: 'Caustic Oozes',
  apes: 'Cavern Apes',
  undead: 'Ossuary Dead',
  zealots: 'Kiln Zealots',
  robots: 'Eater Automata',
  chrome_zealots: 'Chrome Templars',
  newly_sentient: 'Newly Sentient Beings',
  cult_1: 'First Sultan Cult',
  cult_2: 'Second Sultan Cult',
  cult_3: 'Third Sultan Cult',
};

export interface RitualProtocol {
  liquid: LiquidKind;
  liquidLabel: string;
  greeting: string;
}

export const FACTION_RITUAL_PROTOCOLS: Record<NonPlayerFactionId, RitualProtocol> = {
  merchants: {
    liquid: 'water',
    liquidLabel: '1 dram Fresh Water',
    greeting: 'Live and drink. Your thirst is mine, my water is yours.',
  },
  beasts: {
    liquid: 'water',
    liquidLabel: '1 dram Fresh Water',
    greeting: 'You pour cool water onto the salt-dust; the beast laps it and bows its head.',
  },
  insects: {
    liquid: 'acid',
    liquidLabel: '1 dram Acid (flask)',
    greeting: 'Mandibles click in quiet cadence over the pungent offering.',
  },
  hive: {
    liquid: 'acid',
    liquidLabel: '1 dram Acid (flask)',
    greeting: 'A drop of caustic nectar seals the pheromone pact.',
  },
  oozes: {
    liquid: 'acid',
    liquidLabel: '1 dram Acid (flask)',
    greeting: 'The gelatinous mass ripples approvingly as the reagent dissolves into its membrane.',
  },
  apes: {
    liquid: 'water',
    liquidLabel: '1 dram Fresh Water',
    greeting: 'The silverback drinks from your palm and pounds its chest in kinship.',
  },
  undead: {
    liquid: 'blood',
    liquidLabel: '1 dram Blood (flask)',
    greeting: 'A drop of warm blood upon dry bone binds the ossuary oath.',
  },
  zealots: {
    liquid: 'oil',
    liquidLabel: '1 dram Oil (flask)',
    greeting: 'Oil for the kiln-joints. May your chrome never seize.',
  },
  robots: {
    liquid: 'oil',
    liquidLabel: '1 dram Oil (flask)',
    greeting: 'SERVO HANDSHAKE ACCEPTED. Lubrication pact logged to non-volatile memory.',
  },
  chrome_zealots: {
    liquid: 'oil',
    liquidLabel: '1 dram Oil (flask)',
    greeting: 'Pure oil for pure lineage. Walk cleanly among the unblemished.',
  },
  newly_sentient: {
    liquid: 'water',
    liquidLabel: '1 dram Fresh Water',
    greeting: 'The freshly awakened stone trembles with strange, grateful clarity.',
  },
  cult_1: {
    liquid: 'water',
    liquidLabel: '1 dram Fresh Water',
    greeting: 'We drink in remembrance of the First Reign. Live and remember.',
  },
  cult_2: {
    liquid: 'oil',
    liquidLabel: '1 dram Oil (flask)',
    greeting: 'Anointed in dark oil, the Second Chronicle binds us.',
  },
  cult_3: {
    liquid: 'blood',
    liquidLabel: '1 dram Blood (flask)',
    greeting: 'Crimson seals the Third Covenant. Speak the Sultan name in peace.',
  },
};

/**
 * Sparse symmetric/asymmetric overrides for the 14x14 non-player faction matrix.
 * Unlisted pairs default to 0 (neutral). Negative (< 0) means active hostility.
 */
const PAIRWISE_STANDING_OVERRIDES: Partial<
  Record<NonPlayerFactionId, Partial<Record<NonPlayerFactionId, number>>>
> = {
  merchants: {
    beasts: -120,
    insects: -100,
    hive: -100,
    oozes: -150,
    undead: -150,
    zealots: -50,
    robots: 25,
    apes: 25,
    newly_sentient: 50,
    chrome_zealots: 25,
  },
  beasts: {
    insects: -100,
    hive: -80,
    oozes: -120,
    apes: -60,
    undead: -120,
    zealots: -100,
    robots: -150,
    chrome_zealots: -150,
    cult_1: -100,
    cult_2: -100,
    cult_3: -100,
  },
  insects: {
    hive: 50,
    oozes: -120,
    apes: -100,
    undead: -120,
    zealots: -100,
    robots: -150,
    chrome_zealots: -150,
    cult_1: -80,
    cult_2: -80,
    cult_3: -80,
  },
  hive: {
    oozes: 25,
    apes: -100,
    undead: -100,
    zealots: -120,
    robots: -150,
    chrome_zealots: -150,
    cult_1: -80,
    cult_2: -80,
    cult_3: -80,
  },
  oozes: {
    apes: -150,
    undead: -150,
    zealots: -150,
    robots: -150,
    chrome_zealots: -150,
    newly_sentient: -100,
    cult_1: -150,
    cult_2: -150,
    cult_3: -150,
  },
  apes: {
    undead: -120,
    zealots: -100,
    robots: -100,
    chrome_zealots: -150,
    newly_sentient: 50,
    cult_1: -60,
    cult_2: -60,
    cult_3: -60,
  },
  undead: {
    zealots: -150,
    robots: -150,
    chrome_zealots: -200,
    newly_sentient: -120,
    cult_1: -120,
    cult_2: -120,
    cult_3: -120,
  },
  zealots: {
    robots: -120,
    chrome_zealots: -120,
    newly_sentient: -100,
    cult_1: -80,
    cult_2: -80,
    cult_3: -80,
  },
  robots: {
    chrome_zealots: 50,
    newly_sentient: -60,
    cult_1: -120,
    cult_2: -120,
    cult_3: -120,
  },
  chrome_zealots: {
    newly_sentient: -150,
    cult_1: -120,
    cult_2: -120,
    cult_3: -120,
  },
  cult_1: {
    cult_2: -120,
    cult_3: -120,
  },
  cult_2: {
    cult_3: -120,
  },
};

export function getBaselinePairwiseStanding(a: NonPlayerFactionId, b: NonPlayerFactionId): number {
  if (a === b) return 200;
  const direct = PAIRWISE_STANDING_OVERRIDES[a]?.[b];
  if (typeof direct === 'number') return direct;
  const reverse = PAIRWISE_STANDING_OVERRIDES[b]?.[a];
  if (typeof reverse === 'number') return reverse;
  return 0;
}

export function buildInitialFactionRep(
  playMode: string,
  consulBonus = 0
): Record<FactionId, number> {
  if (playMode === 'wander') {
    return {
      player: 500,
      merchants: 150 + consulBonus,
      beasts: 0 + consulBonus,
      insects: 0 + consulBonus,
      hive: 0 + consulBonus,
      oozes: 0 + consulBonus,
      apes: 25 + consulBonus,
      undead: 0 + consulBonus,
      zealots: 0 + consulBonus,
      robots: 0 + consulBonus,
      chrome_zealots: 0 + consulBonus,
      newly_sentient: 100 + consulBonus,
      cult_1: 0 + consulBonus,
      cult_2: 0 + consulBonus,
      cult_3: 0 + consulBonus,
    };
  }
  return {
    player: 500,
    merchants: 100 + consulBonus,
    beasts: -150 + consulBonus,
    insects: -150 + consulBonus,
    hive: -150 + consulBonus,
    oozes: -175 + consulBonus,
    apes: -75 + consulBonus,
    undead: -200 + consulBonus,
    zealots: -100 + consulBonus,
    robots: -125 + consulBonus,
    chrome_zealots: -125 + consulBonus,
    newly_sentient: 50 + consulBonus,
    cult_1: -100 + consulBonus,
    cult_2: -100 + consulBonus,
    cult_3: -100 + consulBonus,
  };
}

/** Standing a grudge recovers per day, up to where the faction stood when the pilgrimage began. */
export const GRUDGE_FADE_PER_DAY = 15;

/** Lets every standing below its starting point drift back up. Never lifts anyone above it. */
export function fadeFactionGrudges(
  rep: Record<FactionId, number>,
  playMode: string,
  days: number,
  /** Where some factions began for this pilgrim, if not where the play mode puts them (the Fugitive). */
  began: Partial<Record<FactionId, number>> = {}
): Record<FactionId, number> {
  const start = { ...buildInitialFactionRep(playMode), ...began };
  const next = { ...rep };
  for (const f of ALL_NON_PLAYER_FACTIONS) {
    if (next[f] < start[f]) next[f] = Math.min(start[f], next[f] + GRUDGE_FADE_PER_DAY * days);
  }
  return next;
}

export function hydrateFactionRep(
  existing: Partial<Record<FactionId, number>> | undefined,
  playMode = 'classic'
): Record<FactionId, number> {
  const defaults = buildInitialFactionRep(playMode, 0);
  const merged: Record<FactionId, number> = { ...defaults };
  if (existing && typeof existing === 'object') {
    for (const key of Object.keys(defaults) as FactionId[]) {
      const val = existing[key];
      if (typeof val === 'number' && Number.isFinite(val)) {
        merged[key] = val;
      }
    }
  }
  return merged;
}

export function getFactionDisplayName(
  faction: FactionId,
  sultans?: Array<{ index: number; name: string }>
): string {
  if (faction === 'player') return 'Player';
  if (sultans && sultans.length > 0) {
    if (faction === 'cult_1' && sultans[0]?.name) return `Cult of ${sultans[0].name}`;
    if (faction === 'cult_2' && sultans[1]?.name) return `Cult of ${sultans[1].name}`;
    if (faction === 'cult_3' && sultans[2]?.name) return `Cult of ${sultans[2].name}`;
  }
  return FACTION_LABELS[faction] ?? faction;
}

export interface FactionAwareActor {
  id: string;
  x: number;
  y: number;
  hp: number;
  faction: FactionId;
  isPlayer: boolean;
  isFollower?: boolean;
  isMerchant?: boolean;
  isDormantBody?: boolean;
  isBoss?: boolean;
  /** Guards an Act II part: always hostile to the player side. */
  isGuardian?: boolean;
  /** Phase 12.3: personally wronged by the player (assault, theft, murder witnessed). */
  provoked?: boolean;
  /** In a feud's standoff (tobFeuds): only the pilgrim's side counts as a foe until it breaks. */
  feud?: { waiting?: boolean };
  /** Quirk batch 5: at peace with the player side while it lasts (fresh water poured for a beast). */
  calmTurns?: number;
  /** Quirk batch 6: an actor this one has a score to settle with, whatever their factions think. */
  grudgeId?: string;
  /** Act III: a Templar auditor under the audit's truce: at peace with the pilgrim's side until provoked. */
  auditTruce?: boolean;
  /** Usurp: an Eater machine that answers to the pilgrim, and fights whoever is hostile to them. */
  ledgerSworn?: boolean;
}

export function getFactionStanding(
  actorA: FactionAwareActor,
  actorB: FactionAwareActor,
  playerFactionRep: Record<FactionId, number>
): number {
  if (actorA.id === actorB.id) return 200;

  const aPlayerSide = actorA.isPlayer || Boolean(actorA.isFollower);
  const bPlayerSide = actorB.isPlayer || Boolean(actorB.isFollower);

  if (aPlayerSide && bPlayerSide) return 200;

  // A provoked NPC wants the player's blood whatever its faction thinks.
  if (aPlayerSide && actorB.provoked) return -200;
  if (bPlayerSide && actorA.provoked) return -200;

  if (aPlayerSide) {
    if (actorB.faction === 'player') return 200;
    return playerFactionRep[actorB.faction] ?? -100;
  }

  if (bPlayerSide) {
    if (actorA.faction === 'player') return 200;
    return playerFactionRep[actorA.faction] ?? -100;
  }

  if (actorA.faction === actorB.faction) return 200;
  if (actorA.faction === 'player' || actorB.faction === 'player') {
    const other = actorA.faction === 'player' ? actorB.faction : actorA.faction;
    return playerFactionRep[other] ?? -100;
  }

  return getBaselinePairwiseStanding(actorA.faction, actorB.faction);
}

/**
 * The pilgrim's mind in a dominated host (the player actor keeps the host's own faction) and `other` is of
 * the host's kind and has not been wronged. Pure.
 */
export function isKinOfHost(pilot: FactionAwareActor, other: FactionAwareActor): boolean {
  return pilot.isPlayer && pilot.faction !== 'player' && other.faction === pilot.faction && !other.isPlayer && !other.isFollower && !other.provoked;
}

export function areActorsHostile(
  actorA: FactionAwareActor,
  actorB: FactionAwareActor,
  playerFactionRep: Record<FactionId, number>
): boolean {
  if (actorA.id === actorB.id) return false;
  if (actorA.isDormantBody || actorB.isDormantBody) return false;
  // A score to settle (the Cherub's Reaping cut them): personal, and stronger than any standing.
  if ((actorA.grudgeId && actorA.grudgeId === actorB.id) || (actorB.grudgeId && actorB.grudgeId === actorA.id)) return true;
  // Phase 12.3: merchants have no hard-coded immunity toward the player side; standing and
  // provocation decide. Between NPCs, caravaneers stay non-combatants so wildlife does not
  // butcher every peddler before the player arrives.
  const aPlayerSide = actorA.isPlayer || Boolean(actorA.isFollower);
  const bPlayerSide = actorB.isPlayer || Boolean(actorB.isFollower);
  if (!aPlayerSide && !bPlayerSide && (actorA.isMerchant || actorB.isMerchant)) return false;
  // Post-audit: the wild leaves the Cherub be, and it them, unless the Reaping made it personal (above). A
  // wandering Chrome Pyramid once broke it unaided while the pilgrim waited elsewhere: Act I for nothing.
  // Act II's guardians likewise: two in five fell to the stratum before the pilgrim ever saw them.
  const setApart = (a: FactionAwareActor) => Boolean(a.isBoss || a.isGuardian);
  if (!aPlayerSide && !bPlayerSide && (setApart(actorA) || setApart(actorB))) return false;
  // A Sultan's guardian answers to no standing: however well the Zealots think of the pilgrim, the Cherub
  // is the quest's last door, and it must never greet them or turn a bump into small talk.
  // Act II's part guardians likewise.
  if ((aPlayerSide && (actorB.isBoss || actorB.isGuardian)) || (bPlayerSide && (actorA.isBoss || actorA.isGuardian))) return true;
  // A feud's standoff: the bands watch only each other, and the wild gives armed men a wide berth.
  if ((actorA.feud?.waiting && !bPlayerSide) || (actorB.feud?.waiting && !aPlayerSide)) return false;
  // Act III: an audit keeps its truce with the pilgrim's side whatever the Templars think of them, until provoked.
  if ((actorA.auditTruce && !actorA.provoked && bPlayerSide) || (actorB.auditTruce && !actorB.provoked && aPlayerSide)) return false;
  // A beast that drank the pilgrim's water leaves the pilgrim's side alone, until struck.
  if (((actorA.calmTurns ?? 0) > 0 && bPlayerSide) || ((actorB.calmTurns ?? 0) > 0 && aPlayerSide)) return false;
  // A dominated host walks among its own kind: they see one of theirs, until it strikes one of them.
  if (isKinOfHost(actorA, actorB) || isKinOfHost(actorB, actorA)) return false;
  // Usurp: a sworn machine makes the pilgrim's enemies its own.
  if (!aPlayerSide && !bPlayerSide && (actorA.ledgerSworn || actorB.ledgerSworn)) {
    if (actorA.ledgerSworn && actorB.ledgerSworn) return false;
    const other = actorA.ledgerSworn ? actorB : actorA;
    return Boolean(other.provoked) || (playerFactionRep[other.faction] ?? 0) < 0;
  }
  return getFactionStanding(actorA, actorB, playerFactionRep) < 0;
}

export function hasTileLineOfSight<Tile>(
  tiles: Tile[],
  width: number,
  height: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  isOpaqueTileFn: (tile: Tile) => boolean
): boolean {
  let cx = x0;
  let cy = y0;
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;

  while (cx !== x1 || cy !== y1) {
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      cx += sx;
    }
    if (e2 < dx) {
      err += dx;
      cy += sy;
    }
    if (cx === x1 && cy === y1) return true;
    if (cx < 0 || cy < 0 || cx >= width || cy >= height) return false;
    const tile = tiles[cy * width + cx];
    if (tile && isOpaqueTileFn(tile)) return false;
  }
  return true;
}

export function selectNpcTarget<TActor extends FactionAwareActor, Tile>(
  npc: TActor,
  allActors: TActor[],
  playerFactionRep: Record<FactionId, number>,
  tiles: Tile[],
  width: number,
  height: number,
  isOpaqueTileFn: (tile: Tile) => boolean,
  visionRange = 9,
  /** Quirk batch 6: how far this NPC picks out a given candidate (darkness, distraction); default visionRange. */
  rangeFor?: (cand: TActor) => number
): { target: TActor | null; dist: number; seesTarget: boolean } {
  let bestVisible: TActor | null = null;
  let bestVisibleDist = Infinity;
  let bestNearby: TActor | null = null;
  let bestNearbyDist = Infinity;

  for (const cand of allActors) {
    if (cand.id === npc.id || cand.hp <= 0) continue;
    if (!areActorsHostile(npc, cand, playerFactionRep)) continue;

    const d = Math.max(Math.abs(cand.x - npc.x), Math.abs(cand.y - npc.y));
    if (d < bestNearbyDist) {
      bestNearbyDist = d;
      bestNearby = cand;
    }
    if (d <= (rangeFor ? rangeFor(cand) : visionRange) && d < bestVisibleDist) {
      if (hasTileLineOfSight(tiles, width, height, npc.x, npc.y, cand.x, cand.y, isOpaqueTileFn)) {
        bestVisibleDist = d;
        bestVisible = cand;
      }
    }
  }

  if (bestVisible) {
    return { target: bestVisible, dist: bestVisibleDist, seesTarget: true };
  }
  if (bestNearby) {
    return { target: bestNearby, dist: bestNearbyDist, seesTarget: false };
  }
  return { target: null, dist: Infinity, seesTarget: false };
}
