/**
 * Caverns of Tob engine: townsfolk: provocation, talking, routines and services.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { type CrimeRecord, PERSONAL_GRUDGE_DAYS, emptyCrimeRecord, isTownsfolk } from '../tobCrime';
import { TURNS_PER_DAY } from '../tobTime';
import { PURGE_HEARD } from '../tobFugitive';
import { type Routine, dealSleepSpots, getRoutine, hashText } from '../tobStealth';
import { ROOM_PROP_RULES, buildTombstoneEpitaph, pickRoomPropFeature } from '../tobProps';
import type { NpcServiceKind } from '../tobVillages';
import type { TileFeature, TobActor, TobGameState } from './model';
import {
  LEGACY_MAP_H,
  LEGACY_MAP_W,
  MAP_H,
  MAP_W,
  cloneForMutation,
  getActorAt,
  getMapDims,
  idxOf,
  inBounds,
  isHostileToPlayer,
  isWalkableTile,
  owIdxOf,
  pushLog,
} from './core';
import { getActorMoveCost } from './stats';
import { placeArchiveRubbing, placeCherubConduit } from './sultans';
import { isTownElder, seatNewElder } from './quests';
import { getZoneKeyHere } from './containers';
import { swapPlacesWithPlayer } from './combat';
import { getPilotBody } from './domination';
import { settleTally } from './companionArc';
import { stockRecoiler, stockWrit } from './wildcards';
import { settleRecipes } from './recipes';
import { isSaltWellFreeService, settleSideQuests } from './sideQuests';
import { settleHoardItems } from './hoard';
import { cureActorCondition } from './body';
import { advanceScheduler } from './scheduler';
import { workDoor } from './doors';
import { getSumpStratumHere } from './sump';

// ============================================================================
// Phase 12.3: Crime, Witnesses & Provocation
// ============================================================================
/** The town screen of a settlement (center parasang, surface). */
export function isInSettlementTown(state: TobGameState): boolean {
  if (state.viewMode !== 'local' || state.depth !== 0) return false;
  if ((state.subX ?? 1) !== 1 || (state.subY ?? 1) !== 1) return false;
  return state.overworld[owIdxOf(state.owX, state.owY)]?.biome === 'settlement';
}

/** Crime tally for the pilot body (never the dominated host). */
export function getCrimeRecord(state: TobGameState): CrimeRecord {
  return getPilotBody(state).crimes ?? emptyCrimeRecord();
}

/** Oathbreaking is a stain on the pilot body, not on whatever host it currently wears. */
export function isPlayerOathbreaker(state: TobGameState): boolean {
  return Boolean(getPilotBody(state).oathbreaker);
}

/** Personally hostile to the player from now on; also slams the trade window shut on them. */
export function provokeActor(state: TobGameState, a: TobActor): void {
  a.provoked = true;
  a.provokedAt = state.turn;
  a.calmTurns = 0;
  a.aiState = 'hunting';
  a.lastSeenPlayer = { x: state.player.x, y: state.player.y };
  if (state.activeTradeNpcId === a.id) state.activeTradeNpcId = null;
  if (state.activeTalkNpcId === a.id) state.activeTalkNpcId = null;
}

/**
 * Whether this grudge is one that time mends: a townsperson's own, in their town, when nothing but the wrong itself
 * sets them against the pilgrim. Never an Oathbreaker's, and never a warden riding a bounty. Render-safe.
 */
export function canGrudgeCool(state: TobGameState, a: TobActor): boolean {
  if (!a.provoked || a.hp <= 0 || a.isFollower || a.isBoss || a.isGuardian || a.auditTruce || a.animated) return false;
  if (!isInSettlementTown(state) || !isTownsfolk(a) || a.id.startsWith('bounty-') || isPlayerOathbreaker(state)) return false;
  return !isHostileToPlayer(state, { ...a, provoked: false });
}

/** Whole days until they let it go; 0 once they would, on the pilgrim's next arrival. Null when time will not mend it. */
export function getPersonalGrudgeDays(state: TobGameState, a: TobActor): number | null {
  if (!canGrudgeCool(state, a)) return null;
  const left = (a.provokedAt ?? state.turn) + PERSONAL_GRUDGE_DAYS * TURNS_PER_DAY - state.turn;
  return Math.max(0, Math.ceil(left / TURNS_PER_DAY));
}

/** On arrival: those wronged long enough ago let it go. Trade refused for good (tradeRefused) stays refused. */
function coolTownGrudges(state: TobGameState): void {
  for (const a of state.enemies) {
    const days = getPersonalGrudgeDays(state, a);
    if (days === null) continue;
    // Wronged before grudges were dated (an older save): the days count from now.
    if (a.provokedAt === undefined) a.provokedAt = state.turn;
    else if (days === 0) {
      a.provoked = false;
      a.provokedAt = undefined;
      a.talkDownTried = undefined;
      a.aiState = 'idle';
      a.lastSeenPlayer = null;
      pushLog(state, `${a.name} has let it go. ${a.tradeRefused ? 'They will still not trade with you.' : 'Mostly.'}`, 'water');
    }
  }
}

/** Phase 23: only those who keep goods to sell will barter. Everyone else just talks. */
export function canTradeWith(state: TobGameState, npc: TobActor): boolean {
  return Boolean(npc.isMerchant) && !npc.tradeRefused && !npc.isFollower && !npc.provoked && !isHostileToPlayer(state, npc);
}

/** Phase 23: the dialogue card's Trade choice. Refuses (and says why) for anyone who does not trade. */
export function performOpenTrade(prev: TobGameState, npcId: string): TobGameState {
  const npc = prev.enemies.find((e) => e.id === npcId);
  if (prev.gameOver || !npc) return prev;
  if (!canTradeWith(prev, npc)) {
    const state = cloneForMutation(prev);
    pushLog(state, `${npc.name} has nothing to sell you.`, 'info');
    return state;
  }
  return { ...prev, activeTradeNpcId: npc.id, activeTalkNpcId: null };
}

/** Phase 23: leave the barter table and go back to the conversation. */
export function performLeaveTrade(prev: TobGameState): TobGameState {
  const id = prev.activeTradeNpcId;
  if (!id) return prev;
  const still = prev.enemies.some((e) => e.id === id && e.hp > 0 && !isHostileToPlayer(prev, e));
  return { ...prev, activeTradeNpcId: null, activeTalkNpcId: still ? id : null };
}

export function performEndTalk(prev: TobGameState): TobGameState {
  return prev.activeTalkNpcId || prev.activeTradeNpcId ? { ...prev, activeTalkNpcId: null, activeTradeNpcId: null } : prev;
}

/**
 * Whether the pilgrim may squeeze past this peaceful soul: beside them, and not a trader at a stall in town. A peddler
 * on the road or underground never moves, so one in a one-tile passage or on the stairs must let the pilgrim by.
 */
export function canStepPast(state: TobGameState, npc: TobActor): boolean {
  if (state.gameOver || state.viewMode !== 'local' || npc.isFollower || npc.isBoss) return false;
  if (npc.isMerchant && isInSettlementTown(state)) return false;
  if (isHostileToPlayer(state, npc) || isTownElder(state, npc)) return false;
  return Math.max(Math.abs(npc.x - state.player.x), Math.abs(npc.y - state.player.y)) === 1;
}

/**
 * Trades places with a peaceful creature, for one step's time. A bump on anyone peaceful opens the talk card,
 * so without this a docile baboon in a one-tile corridor could stand between the pilgrim and the stairs for
 * good, with only a force-attack (and the grudge it earns) to get by.
 */
export function performStepPast(prev: TobGameState, npcId: string): TobGameState {
  const npc = prev.enemies.find((e) => e.id === npcId);
  if (!npc || !canStepPast(prev, npc)) return prev;
  const state = cloneForMutation(prev);
  const live = state.enemies.find((e) => e.id === npcId)!;
  swapPlacesWithPlayer(state, live);
  state.activeTalkNpcId = null;
  state.activeTradeNpcId = null;
  pushLog(state, `You squeeze past the ${live.name}.`, 'info');
  state.player.energy -= getActorMoveCost(state.player);
  state.pendingAudio.push('step');
  advanceScheduler(state);
  return state;
}

/** Townsfolk who keep a routine: the traders and residents of the town you stand in, at peace. Wardens keep the watch. */
function keepsRoutine(state: TobGameState, npc: TobActor): boolean {
  return (
    npc.hp > 0 &&
    Boolean(npc.isMerchant) &&
    !npc.isFollower &&
    !npc.isDormantBody &&
    !npc.isTemporalClone &&
    !npc.provoked &&
    isInSettlementTown(state) &&
    !isHostileToPlayer(state, npc)
  );
}

/** What this townsperson is about now ('idle' for anyone without a routine, or just woken). Render-safe. */
export function getRoutineOf(state: TobGameState, npc: TobActor): Routine {
  if (!keepsRoutine(state, npc) || (npc.wokeUntil ?? 0) > state.turn) return 'idle';
  return getRoutine(state.seed, npc.name, state.turn);
}

/** Bent over their work at their post: they see only what is under their nose. Render-safe. */
export function isAtWork(state: TobGameState, npc: TobActor): boolean {
  return npc.post !== undefined && npc.post === idxOf(npc.x, npc.y) && getRoutineOf(state, npc) === 'work';
}

const sleepSpotCache = new Map<string, Map<string, number>>();

/** The walkable tile beside each bed (or hearth), one per fitting, dealt to residents by town index. */
function getSleepSpot(state: TobGameState, npc: TobActor): number | undefined {
  const residents = state.enemies
    .filter((e) => e.isMerchant && !e.isFollower && !e.isDormantBody && !e.isTemporalClone)
    .map((e) => e.id);
  const key = `${state.seed}|${getZoneKeyHere(state)}|${MAP_W}x${MAP_H}|${[...residents].sort().join(',')}`;
  let deal = sleepSpotCache.get(key);
  if (!deal) {
    const ring: Array<[number, number]> = [[0, -1], [1, 0], [0, 1], [-1, 0], [1, -1], [1, 1], [-1, 1], [-1, -1]];
    const beside = (feat: TileFeature, taken: Set<number>) => {
      const out: number[] = [];
      for (let i = 0; i < state.tiles.length; i++) {
        const t = state.tiles[i];
        if (t.kind !== 'furniture' || t.feature !== feat) continue;
        for (const [dx, dy] of ring) {
          const x = (i % MAP_W) + dx;
          const y = Math.floor(i / MAP_W) + dy;
          if (!inBounds(x, y)) continue;
          const n = idxOf(x, y);
          const nt = state.tiles[n];
          if (nt.kind !== 'floor' || nt.liquid || nt.openDoor || nt.feature === 'hut_door' || taken.has(n) || out.includes(n)) continue;
          out.push(n);
          break;
        }
      }
      return out;
    };
    const beds = dealSleepSpots(beside('bed', new Set()), residents);
    const used = new Set(beds.values());
    const hearths = dealSleepSpots(beside('hearth', used), residents.filter((id) => !beds.has(id)));
    deal = new Map([...beds, ...hearths]);
    if (sleepSpotCache.size > 64) sleepSpotCache.clear();
    sleepSpotCache.set(key, deal);
  }
  return deal.get(npc.id);
}

/** Where this townsperson should be now: their sleeping spot by night (or their post, if they have none), their post by day. */
function getRoutineGoal(state: TobGameState, npc: TobActor, r: Routine): number {
  return r === 'sleep' ? (getSleepSpot(state, npc) ?? npc.post!) : npc.post!;
}

/** One step along the shortest walk to `goal`; a shut door on the way is opened. */
export function walkTowardTile(state: TobGameState, npc: TobActor, goal: number): void {
  if ((npc.pinnedTurns ?? 0) > 0) return;
  const start = idxOf(npc.x, npc.y);
  if (start === goal) return;
  const passable = (i: number) => isWalkableTile(state.tiles[i].kind) || state.tiles[i].kind === 'door';
  const dist = new Map<number, number>([[goal, 0]]);
  let frontier = [goal];
  while (frontier.length > 0 && !dist.has(start)) {
    const next: number[] = [];
    for (const i of frontier) {
      const d = dist.get(i)!;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const x = (i % MAP_W) + dx;
          const y = Math.floor(i / MAP_W) + dy;
          if (!inBounds(x, y)) continue;
          const n = idxOf(x, y);
          if (dist.has(n) || (n !== start && !passable(n))) continue;
          dist.set(n, d + 1);
          next.push(n);
        }
    }
    frontier = next;
  }
  if (!dist.has(start)) return;
  let best = -1;
  let bestD = dist.get(start)!;
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const x = npc.x + dx;
      const y = npc.y + dy;
      if (!inBounds(x, y)) continue;
      const d = dist.get(idxOf(x, y));
      if (d === undefined || d >= bestD || getActorAt(state, x, y)) continue;
      best = idxOf(x, y);
      bestD = d;
    }
  if (best < 0) return;
  const bx = best % MAP_W;
  const by = Math.floor(best / MAP_W);
  if (state.tiles[best].kind === 'door') {
    workDoor(state, npc, bx, by);
    return;
  }
  npc.x = bx;
  npc.y = by;
}

/** A townsperson's turn at peace: walk to bed by night and back to work by day; asleep once there. */
export function followRoutine(state: TobGameState, npc: TobActor): void {
  if (!keepsRoutine(state, npc)) {
    npc.asleep = false;
    return;
  }
  const here = idxOf(npc.x, npc.y);
  if (npc.post === undefined) npc.post = here;
  if (state.activeTalkNpcId === npc.id || state.activeTradeNpcId === npc.id || (npc.wokeUntil ?? 0) > state.turn) {
    npc.asleep = false;
    return;
  }
  const r = getRoutineOf(state, npc);
  const goal = getRoutineGoal(state, npc, r);
  if (here === goal) {
    npc.asleep = r === 'sleep';
    return;
  }
  npc.asleep = false;
  walkTowardTile(state, npc, goal);
}

/**
 * On arrival in a town, everyone is already where the hour puts them (the clock ran while you were away).
 * Arrival-only work (the archive rubbing) runs here too. Once per zone entry (installZoneMap clears the key).
 */
/**
 * Pass B: hash-placed lived-in room props (chair, brazier, altar, curio_harp, tombstone).
 * Purely hash-deterministic (zero nextRand, zero nextId), guarded by `furnishedPropZones` so destroyed/woken
 * props never respawn, and skipped on legacy 40x25 maps and authored Deep Sump strata.
 * Enforces the `furnishHomes` single-open-run 8-neighbor ring test so props never cork corridors.
 */
export function settleRoomProps(state: TobGameState): void {
  if (state.viewMode !== 'local') return;
  const dims = getMapDims(state);
  if (dims.w === LEGACY_MAP_W && dims.h === LEGACY_MAP_H) return;
  if (getSumpStratumHere(state) !== null) return;
  const zoneKey = getZoneKeyHere(state);
  if (state.furnishedPropZones?.includes(zoneKey)) return;
  state.furnishedPropZones = [...(state.furnishedPropZones ?? []), zoneKey];

  const inTown = isInSettlementTown(state);
  const owTile = state.overworld[owIdxOf(state.owX, state.owY)];
  const biome = owTile?.biome ?? 'salt_dunes';
  const ring: Array<[number, number]> = [
    [0, -1], [1, -1], [1, 0], [1, 1],
    [0, 1], [-1, 1], [-1, 0], [-1, -1],
  ];
  const card: Array<[number, number]> = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const isBlockedSpot = (i: number): boolean => {
    const x = i % MAP_W;
    const y = Math.floor(i / MAP_W);
    const t = state.tiles[i];
    if (
      t.kind !== 'floor' ||
      (t.feature && t.feature !== 'hut_floor') ||
      t.liquid ||
      t.openDoor ||
      t.isBecomingNook ||
      t.isAscensionPylon ||
      t.container ||
      t.sluice ||
      (t.gasTurns ?? 0) > 0 ||
      (t.fireTurns ?? 0) > 0 ||
      (t.steamTurns ?? 0) > 0 ||
      (t.normalityTurns ?? 0) > 0 ||
      (t.forceWallTurns ?? 0) > 0
    ) {
      return true;
    }
    if (getActorAt(state, x, y)) return true;
    if (state.groundItems.some((it) => it.x === x && it.y === y)) return true;
    const around = ring.map(([dx, dy]) => state.tiles[idxOf(x + dx, y + dy)]);
    if (
      around.some(
        (a) =>
          !a ||
          a.kind === 'door' ||
          a.kind === 'vault_door' ||
          a.kind === 'stairs_down' ||
          a.kind === 'stairs_up' ||
          a.kind === 'shrine' ||
          a.openDoor ||
          a.isBecomingNook ||
          a.isAscensionPylon
      )
    ) {
      return true;
    }
    const wallAdj = card.some(([dx, dy]) => {
      const a = state.tiles[idxOf(x + dx, y + dy)];
      return a && a.kind === 'wall';
    });
    if (!wallAdj) return true;
    // Exact furnishHomes single-open-run ring test: filling this tile cannot split open space.
    const open = around.map((a) => isWalkableTile(a.kind));
    return open.filter((o, k) => o && !open[(k + 7) % 8]).length !== 1;
  };

  const candidates: number[] = [];
  for (let y = 2; y < dims.h - 2; y++) {
    for (let x = 2; x < dims.w - 2; x++) {
      const i = idxOf(x, y);
      if (!isBlockedSpot(i)) candidates.push(i);
    }
  }
  if (candidates.length === 0) return;

  candidates.sort(
    (a, b) =>
      hashText(`${state.seed}|propslot|${zoneKey}|${a}`) -
        hashText(`${state.seed}|propslot|${zoneKey}|${b}`) || a - b
  );
  const target = state.depth > 0 ? 5 : 3;
  const placed: Array<{ x: number; y: number }> = [];
  let hasTombstone = state.tiles.some((t) => t.feature === 'tombstone');

  for (const i of candidates) {
    if (placed.length >= target) break;
    const x = i % MAP_W;
    const y = Math.floor(i / MAP_W);
    if (placed.some((p) => Math.abs(p.x - x) + Math.abs(p.y - y) < 3)) continue;
    // Re-check single-open-run after prior placements.
    if (isBlockedSpot(i)) continue;
    const t = state.tiles[i];
    const feature = pickRoomPropFeature(state.seed, zoneKey, x, y, {
      depth: state.depth,
      inTown,
      inHut: t.feature === 'hut_floor',
      biome,
      hasTombstone,
    });
    const rule = ROOM_PROP_RULES[feature];
    state.tiles[i] = {
      ...t,
      kind: 'furniture',
      feature,
      wallHp: rule.smashHp,
      maxWallHp: rule.smashHp,
      epitaph:
        feature === 'tombstone'
          ? buildTombstoneEpitaph(state.seed, zoneKey, x, y, state.recentDeaths ?? [], state.sultans ?? [], state.depth)
          : undefined,
    };
    if (feature === 'tombstone') hasTombstone = true;
    placed.push({ x, y });
  }
}

/** Arrival work for the zone just entered: townsfolk where the hour puts them, the Cherub's conduit. Idempotent. */
export function settleOnArrival(state: TobGameState): void {
  coolTownGrudges(state);
  settleTally(state);
  settleSideQuests(state);
  settleHoardItems(state);
  stockWrit(state);
  stockRecoiler(state);
  settleRecipes(state);
  seatNewElder(state);
  settleRoutines(state);
  placeCherubConduit(state);
  settleRoomProps(state);
  if (state.enemies.some((e) => e.purge === 'new')) {
    for (const e of state.enemies) if (e.purge === 'new') e.purge = 'heard';
    pushLog(state, PURGE_HEARD, 'damage');
  }
}

export function settleRoutines(state: TobGameState): void {
  if (state.viewMode !== 'local') return;
  const key = getZoneKeyHere(state);
  if (state.routineZoneKey === key) return;
  state.routineZoneKey = key;
  if (!isInSettlementTown(state)) return;
  for (const npc of state.enemies) {
    if (!keepsRoutine(state, npc)) continue;
    if (npc.post === undefined) npc.post = idxOf(npc.x, npc.y);
    if ((npc.wokeUntil ?? 0) > state.turn) continue;
    const r = getRoutineOf(state, npc);
    const goal = getRoutineGoal(state, npc, r);
    const gx = goal % MAP_W;
    const gy = Math.floor(goal / MAP_W);
    if (goal !== idxOf(npc.x, npc.y) && !getActorAt(state, gx, gy)) {
      npc.x = gx;
      npc.y = gy;
    }
    npc.asleep = r === 'sleep' && idxOf(npc.x, npc.y) === goal;
  }
  placeArchiveRubbing(state);
}

export interface NpcProfile {
  quote: string;
  serviceLabel?: string;
  serviceCost?: number;
}

export function getNpcProfile(npc: TobActor): NpcProfile {
  const service: NpcServiceKind | undefined =
    npc.npcService ??
    (npc.name === 'Elder Mehmed'
      ? 'purgation'
      : npc.name === 'Tinker-Adept Yael'
        ? 'tinker'
        : undefined);

  if (service === 'purgation') {
    const label = npc.name === 'Elder Mehmed' ? 'Cistern Purgation' : 'Purge & Heal';
    return {
      quote:
        npc.npcQuote ||
        "The cistern keeps our blood cool and the salt keeps the Sultans' ghosts quiet. Live and drink, pilgrim.",
      serviceLabel: npc.waterRitualDone ? `${label} (Free)` : `${label} (6$)`,
      serviceCost: npc.waterRitualDone ? 0 : 6,
    };
  }
  if (service === 'tinker') {
    return {
      quote:
        npc.npcQuote ||
        'Bring me dead chrome and unlabelled relics. Half the things down there bite if you press the wrong stud.',
      serviceLabel: npc.waterRitualDone ? 'Identify All / +3 Bits (Free / 8$)' : 'Identify All (5$)',
      serviceCost: npc.waterRitualDone ? 0 : 5,
    };
  }
  if (npc.npcQuote) {
    return { quote: npc.npcQuote };
  }
  if (npc.name === 'Dromader Water-Keeper') {
    return {
      quote: 'Fresh drams only — no brackish well-slop. My caravan pulls steel straight off the salt flats.',
    };
  }
  if (npc.name === 'Cistern Factor') {
    return {
      quote: 'Munitions, injectors, and recoilers. Keep your cells topped off before you take the stairs down.',
    };
  }
  return {
    quote: 'Water is coin in the strata. Trade fair and keep your skin intact.',
  };
}

/** A water-priest: whoever offers the purge. They treat what they can see, so Glotrot does not shut them out. */
export function isWaterPriest(npc: TobActor): boolean {
  return npc.npcService === 'purgation' || (!npc.npcService && npc.name === 'Elder Mehmed');
}

export function performNpcService(prev: TobGameState, npcId: string): TobGameState {
  if (prev.gameOver) return prev;
  const npcPrev = prev.enemies.find((e) => e.id === npcId);
  if (!npcPrev) return prev;

  const service: NpcServiceKind | undefined =
    npcPrev.npcService ??
    (npcPrev.name === 'Elder Mehmed'
      ? 'purgation'
      : npcPrev.name === 'Tinker-Adept Yael'
        ? 'tinker'
        : undefined);
  if (!service) return prev;

  const state = cloneForMutation(prev);
  if (npcPrev.provoked || isHostileToPlayer(prev, npcPrev)) {
    pushLog(state, `${npcPrev.name} will not lift a finger for you.`, 'damage');
    return state;
  }

  if (service === 'purgation') {
    const cost = npcPrev.waterRitualDone || isSaltWellFreeService(prev, npcPrev) ? 0 : 6;
    if (state.player.waterDrams < cost) {
      pushLog(state, `${npcPrev.name} asks for ${cost} drams of fresh water (or share the Water Ritual first).`, 'water');
      return state;
    }
    state.player.waterDrams -= cost;
    state.player.hp = state.player.maxHp;
    cureActorCondition(state, state.player, 'all');
    state.player.glotrot = false;
    state.player.glowcrust = false;
    state.player.poisonTurns = 0;
    state.player.bleedTurns = 0;
    state.player.burnTurns = 0;
    state.player.freezeTurns = 0;
    state.player.temp = 25;
    pushLog(
      state,
      `${npcPrev.name} washes your wounds with pure water — full HP restored and all maladies purged!`,
      'water'
    );
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'PURIFIED', color: '#38bdf8' });
    state.pendingAudio.push('drink');
    return state;
  }

  if (service === 'tinker') {
    const unidCount = state.player.inventory.filter((i) => i.unidentified).length;
    if (unidCount > 0) {
      const cost = npcPrev.waterRitualDone ? 0 : 5;
      if (state.player.waterDrams < cost) {
        pushLog(state, `${npcPrev.name} charges ${cost} drams to calibrate and identify your artifacts (free after Water Ritual).`, 'water');
        return state;
      }
      state.player.waterDrams -= cost;
      state.player.inventory = state.player.inventory.map((i) => (i.unidentified ? { ...i, unidentified: false } : i));
      pushLog(state, `${npcPrev.name} identifies all ${unidCount} mysterious artifact${unidCount > 1 ? 's' : ''} in your satchel!`, 'system');
      state.pendingAudio.push('mutation');
      return state;
    }

    const bitsCost = 8;
    if (state.player.waterDrams < bitsCost) {
      pushLog(state, `All carried gear is already identified. Bring 8 drams if you want ${npcPrev.name} to sell +3 Tinker Bits.`, 'info');
      return state;
    }
    state.player.waterDrams -= bitsCost;
    state.player.bits = (state.player.bits ?? 0) + 3;
    pushLog(state, `${npcPrev.name} swaps 8 drams for +3 salvaged Tinker Bits (Total: ${state.player.bits}).`, 'loot');
    state.pendingAudio.push('pickup');
    return state;
  }

  return prev;
}
