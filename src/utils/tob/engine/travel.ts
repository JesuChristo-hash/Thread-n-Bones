/**
 * Caverns of Tob engine: leaving a zone: the overworld, stairs, screen edges, vortices and recoilers.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import {
  type OverworldEncounter,
  PATROL_HATRED_THRESHOLD,
  ROAD_CALM_AFTER_SIGHTING,
  ROAD_CALM_AFTER_TROUBLE,
  type RoadPressure,
  type RoadSighting,
  SAND_EDGE_LOST_MULT,
  computeOverworldLostChance,
  easeEncounterForLevel,
  getCrimeHeat,
  getOverworldHazardTier,
  rollOverworldEncounter,
  rollRoadSighting,
} from '../tobCrime';
import { compassWord } from '../tobErrand';
import { ALL_NON_PLAYER_FACTIONS, fadeFactionGrudges, getFactionDisplayName } from '../tobFactions';
import { FUGITIVE_START_REP } from '../tobFugitive';
import { getHabitatWeight, isRoadNative } from '../tobHabitats';
import { clearPitonAnchor, isPitonAnchored } from './hoard';
import { buildEffectiveFactionRep } from '../tobHistory';
import { weightedPick } from '../tobLoot';
import { SUMP_STRATA, SUMP_STRATUM_NAMES } from '../tobSump';
import {
  TURNS_PER_DAY,
  didClockPhaseChange,
  getClockPhase,
  getEdgeCrossingTurns,
  getExposedBodyTarget,
  getHeatThirstMultiplier,
  getNightTravelLostMultiplier,
  getOverworldStepTurns,
  getSurfaceAmbientTemp,
  isAridBiome,
} from '../tobTime';
import {
  getSubScreenBiome,
  getSubScreenSeed,
  makeZoneCacheKey,
  placeRetinueNearPlayer,
  rescaleEdgeEntry,
} from '../tobZones';
import type { OverworldTile, RoadOffer, TobActor, TobGameState } from './model';
import {
  MAP_H,
  MAP_W,
  OW_H,
  OW_W,
  attrMod,
  cloneForMutation,
  getMapDims,
  getZoneDims,
  hashSeed,
  idxOf,
  inBounds,
  installZoneMap,
  recordChronicleMilestone,
  nextRand,
  owIdxOf,
  pickOne,
  pushLog,
  randInt,
} from './core';
import { hasArt, hasSkill } from './defs';
import { ENEMY_TEMPLATES, type EnemyTemplate } from './enemyTemplates';
import {
  announceClockPhase,
  computeFov,
  getActorAmmoCount,
  getActorEffectiveInt,
  getPlayerThermalProtection,
  getStateFovRadius,
  hasCybernetic,
  isOverburdened,
  updateHeldItem,
} from './stats';
import { createMerchantActor } from './merchants';
import {
  announceFeud,
  buildTemplateEnemy,
  createWardenActor,
  placeDungeonContainers,
  populateStratum,
} from './population';
import { isZoneTileWalkable } from './joinery';
import { buildZoneGenContext, generateStratumMap } from './worldgen';
import { checkQuestProgress } from './quests';
import { isEvicted, isInDeepSump } from './act3';
import { getSumpStratumHere } from './sump';
import { getCrimeRecord, isPlayerOathbreaker, settleOnArrival } from './towns';
import { settleLevelUps } from './combat';
import { getPilotBody, recallMindBeforeLeaving, snapBackFromDomination } from './domination';
import { hasVisibleHostile } from './scheduler';
import { ensureBecomingNook } from './implants';

// ============================================================================
// Overworld Travel
// ============================================================================
/** Per-step odds of getting lost in this biome for the current pilgrim (Phase 12.3). */
/** Open sands with other country next to them: there is something on the horizon to steer by. */
export function isSandEdge(state: TobGameState, x: number, y: number): boolean {
  const at = (tx: number, ty: number) => state.overworld.find((t) => t.x === tx && t.y === ty);
  if (!isAridBiome(at(x, y)?.biome)) return false;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const near = dx || dy ? at(x + dx, y + dy) : undefined;
      if (near && !isAridBiome(near.biome)) return true;
    }
  }
  return false;
}

/** Odds of losing the trail on a leg into this country. Give the tile as well, so its surroundings count. */
export function getOverworldLostChance(state: TobGameState, biome: string, at?: { x: number; y: number }): number {
  const p = state.player;
  const base = computeOverworldLostChance(biome, {
    intMod: attrMod(getActorEffectiveInt(p)),
    calling: p.calling,
    mutations: p.mutations,
    cybernetics: p.installedCybernetics ?? (p.cybernetic ? [p.cybernetic] : []),
    gear:
      p.bodyParts.reduce((n, bp) => n + (bp.severed ? 0 : bp.equipped?.wayfinding ?? 0), 0) +
      p.inventory.reduce((n, it) => n + (it.kind === 'relic' ? (it.wayfinding ?? 0) : 0), 0),
  });
  const edgeMult = base > 0 && at && isSandEdge(state, at.x, at.y) ? SAND_EDGE_LOST_MULT : 1;
  // Phase 13.1: travelling blind by starlight strays off the trail more often.
  const nightMult = getNightTravelLostMultiplier(
    getClockPhase(state.turn),
    hasCybernetic(p, 'night_vision') || hasCybernetic(p, 'nocturnal_thermograph')
  );
  if (hasArt(p, 'salt_road')) return 0;
  return base <= 0 ? base : Math.min(0.6, base * nightMult * edgeMult * (hasSkill(p, 'wf_pathwise') ? 0.5 : 1));
}

/** Everything on the road that wants the player dead, distilled for tobCrime's encounter roll. */
export function buildRoadPressure(state: TobGameState, biome: string): RoadPressure {
  const crimes = getCrimeRecord(state);
  const heat = getCrimeHeat((state.turn - crimes.lastCrimeTurn) / TURNS_PER_DAY);
  let worst: RoadPressure['worstFaction'];
  for (const f of ALL_NON_PLAYER_FACTIONS) {
    if (f === 'merchants') continue;
    if (!ENEMY_TEMPLATES.some((t) => t.faction === f && !t.isBoss)) continue;
    const rep = state.factionRep[f] ?? 0;
    if (!worst || rep < worst.rep) worst = { id: f, rep };
  }
  return {
    biome,
    isOathbreaker: Boolean(getPilotBody(state).oathbreaker),
    merchantRep: state.factionRep.merchants ?? 0,
    crimeScore: (crimes.assaults + crimes.thefts + crimes.murders * 3) * heat,
    worstFaction: worst,
  };
}

/** Ring of open floor 4–8 tiles out (widening if the zone is cramped), nearest-first shuffle via RNG. */
function pickEncounterSpots(
  state: TobGameState,
  count: number,
  rings: ReadonlyArray<readonly [number, number]> = [[4, 8], [3, 12], [2, 30]]
): Array<{ x: number; y: number }> {
  const taken = new Set<number>([idxOf(state.player.x, state.player.y), ...state.enemies.map((e) => idxOf(e.x, e.y))]);
  const spots: Array<{ x: number; y: number }> = [];
  for (const [lo, hi] of rings) {
    const ring: Array<{ x: number; y: number }> = [];
    for (let y = 1; y < MAP_H - 1; y++) {
      for (let x = 1; x < MAP_W - 1; x++) {
        const d = Math.max(Math.abs(x - state.player.x), Math.abs(y - state.player.y));
        if (d < lo || d > hi || taken.has(idxOf(x, y))) continue;
        const t = state.tiles[idxOf(x, y)];
        if (t.kind !== 'floor' || t.liquid?.kind === 'lava') continue;
        ring.push({ x, y });
      }
    }
    while (spots.length < count && ring.length > 0) {
      const i = randInt(state, 0, ring.length - 1);
      const [pt] = ring.splice(i, 1);
      taken.add(idxOf(pt.x, pt.y));
      spots.push(pt);
    }
    if (spots.length >= count) break;
  }
  return spots;
}

// ============================================================================
// Phase 17: Roadside sightings and cooling tempers
// ============================================================================
export const REP_RULES = 17;

/** Creatures native to this biome that may be met on its roads. */
function getRoadNatives(biome: string, maxDepth: number): EnemyTemplate[] {
  return ENEMY_TEMPLATES.filter((t) => !t.isBoss && t.minDepth <= maxDepth && isRoadNative(t, biome));
}

/** Natives that would attack this pilgrim on sight. Empty in Wander mode, where the roads keep the peace. */
export function getAmbushPool(state: TobGameState, biome: string, maxDepth: number): EnemyTemplate[] {
  const effRep = buildEffectiveFactionRep(state.factionRep, state.player, state.sultans);
  return getRoadNatives(biome, maxDepth).filter((t) => (effRep[t.faction] ?? -100) < 0);
}

function pickNative(state: TobGameState, pool: EnemyTemplate[], biome: string): EnemyTemplate {
  return weightedPick(pool, (t) => getHabitatWeight(t, { biome, depth: 0 }), () => nextRand(state))!;
}

function buildRoadOffer(state: TobGameState, rolled: RoadSighting, biome: string): RoadOffer {
  const s = easeEncounterForLevel(rolled, state.player.level);
  const natives = getRoadNatives(biome, s.maxTemplateDepth);
  const creatures: string[] = [];
  if (s.count > 0 && natives.length > 0) {
    const lead = pickNative(state, natives, biome).name;
    for (let i = 0; i < s.count; i++) creatures.push(lead);
  }
  const kin =
    creatures.length > 1
      ? `${creatures.length} ${creatures[0]}s`
      : `${/^[AEIOU]/.test(creatures[0] ?? '') ? 'an' : 'a'} ${creatures[0]}`;
  const line =
    s.kind === 'camp'
      ? "a trader's cook-smoke"
      : s.kind === 'cache'
        ? creatures.length > 0
          ? `an abandoned pack, and ${kin} beside it`
          : 'an abandoned pack'
        : `${kin} at rest`;
  return { ...s, count: creatures.length, creatures, line };
}

/** Once a day, standings that fell below where they began creep back. An Oathbreaker is never forgiven. */
export function easeGrudges(state: TobGameState, prevTurn: number): void {
  const days = Math.floor(state.turn / TURNS_PER_DAY) - Math.floor(prevTurn / TURNS_PER_DAY);
  if (days <= 0 || isPlayerOathbreaker(state)) return;
  const before = state.factionRep;
  state.factionRep = fadeFactionGrudges(before, state.playMode ?? 'classic', days, isEvicted(state) ? FUGITIVE_START_REP : undefined);
  for (const f of ALL_NON_PLAYER_FACTIONS) {
    if (before[f] <= PATROL_HATRED_THRESHOLD && state.factionRep[f] > PATROL_HATRED_THRESHOLD) {
      pushLog(state, `${getFactionDisplayName(f, state.sultans)} war-bands give up your trail.`, 'system');
    }
  }
}

/** Walks on past whatever was sighted. */
export function performPassBy(prev: TobGameState): TobGameState {
  return prev.roadOffer ? { ...cloneForMutation(prev), roadOffer: null } : prev;
}

/** Enter on the overworld: look into a sighting if there is one, otherwise just enter the zone. */
export function performEnterHere(prev: TobGameState): TobGameState {
  const offer = prev.roadOffer;
  if (!offer || prev.viewMode !== 'overworld' || prev.gameOver) return performEnterZone(prev);
  const state = performEnterZone({ ...prev, roadOffer: null });
  const tile = state.overworld[owIdxOf(state.owX, state.owY)];
  const rings = [[8, 14], [5, 20], [3, 40]] as const;
  const { x: px, y: py } = state.player;
  let at: { x: number; y: number } | undefined;

  if (offer.kind === 'camp') {
    at = pickEncounterSpots(state, 1, rings)[0];
    if (at) state.enemies.push(createMerchantActor(state, at.x, at.y, 'Wayside Salt Peddler'));
  } else if (offer.kind === 'cache') {
    const spots = pickEncounterSpots(state, 40, rings);
    const taken = new Set(state.enemies.map((e) => idxOf(e.x, e.y)));
    const closed = new Set(spots.filter((s) => state.tiles[idxOf(s.x, s.y)].container).map((s) => idxOf(s.x, s.y)));
    // The tile array may still be the cached zone's own: never write into it.
    state.tiles = [...state.tiles];
    placeDungeonContainers(state, spots, state.player, taken, 1, {
      biome: tile.biome,
      landmarkId: tile.landmarkId,
      profile: 'standard',
    });
    at = spots.find((s) => state.tiles[idxOf(s.x, s.y)].container && !closed.has(idxOf(s.x, s.y)));
  }

  // Whatever is here has not noticed you: the choice of how to begin is yours.
  const near = at;
  const spots = near
    ? pickEncounterSpots(state, 60, [[2, 60]])
        .sort((a, b) => Math.hypot(a.x - near.x, a.y - near.y) - Math.hypot(b.x - near.x, b.y - near.y))
        .slice(0, offer.creatures.length)
    : pickEncounterSpots(state, offer.creatures.length, rings);
  spots.forEach((pt, i) => {
    const tpl = ENEMY_TEMPLATES.find((t) => t.name === offer.creatures[i]);
    if (!tpl) return;
    state.enemies.push(buildTemplateEnemy(state, tpl, pt.x, pt.y, 0));
    at ??= pt;
  });
  pushLog(
    state,
    at
      ? `You turn off the trail: ${offer.line}, ${compassWord(at.x - px, at.y - py)} of you.`
      : 'You turn off the trail, but whatever was here has moved on.',
    'system'
  );
  return state;
}

/**
 * Drops a road encounter around the player in the zone they were just pulled into. Ambushes only
 * draw from natives already hostile to the player (Wander mode stays gentle); bounty wardens and
 * war-bands arrive hunting (bounty wardens also provoked: their faction may still tolerate you).
 */
function spawnOverworldEncounter(state: TobGameState, rolled: OverworldEncounter, owTile: OverworldTile): number {
  const enc = easeEncounterForLevel(rolled, state.player.level);
  const spots = pickEncounterSpots(state, enc.count);
  const spawned: TobActor[] = [];

  if (enc.kind === 'bounty') {
    for (let i = 0; i < spots.length; i++) {
      const w = createWardenActor(
        state,
        spots[i].x,
        spots[i].y,
        {
          name: i === 0 ? 'Warden-Captain of the Salt Roads' : 'Salt-Road Bounty Warden',
          glyph: 'W',
          color: '#f87171',
          quote: 'The cisterns keep a ledger of blood. Your line is due.',
          hp: i === 0 ? 85 : 60,
          baseAV: i === 0 ? 8 : 6,
          baseDV: 6,
        },
        'bounty'
      );
      spawned.push(w);
    }
  } else {
    let pool =
      enc.kind === 'ambush'
        ? getAmbushPool(state, owTile.biome, enc.maxTemplateDepth)
        : ENEMY_TEMPLATES.filter(
            (t) => !t.isBoss && enc.factions.includes(t.faction) && t.minDepth <= enc.maxTemplateDepth
          );
    if (pool.length === 0 && enc.kind === 'ambush') return 0;
    if (pool.length === 0) {
      // Nothing shallow enough serves this faction: send its shallowest members, never its deepest.
      const kin = ENEMY_TEMPLATES.filter((t) => !t.isBoss && enc.factions.includes(t.faction));
      const shallowest = Math.min(...kin.map((t) => t.minDepth));
      pool = kin.filter((t) => t.minDepth === shallowest);
    }
    if (pool.length === 0) return 0;
    for (const pt of spots) {
      const tpl = enc.kind === 'ambush' ? pickNative(state, pool, owTile.biome) : pickOne(state, pool);
      spawned.push(buildTemplateEnemy(state, tpl, pt.x, pt.y, 0));
    }
  }

  for (const a of spawned) {
    a.aiState = 'hunting';
    a.lastSeenPlayer = { x: state.player.x, y: state.player.y };
    // Bounty wardens may serve a faction that still tolerates you: the warrant is personal.
    if (enc.kind === 'bounty') a.provoked = true;
    state.enemies.push(a);
  }
  if (spawned.length === 0) return 0;

  const lead = spawned[0];
  if (enc.kind === 'bounty') {
    pushLog(
      state,
      `BOUNTY! ${lead.name} and ${spawned.length - 1} warden${spawned.length > 2 ? 's' : ''} ride you down in ${owTile.name}: "${lead.npcQuote}"`,
      'damage'
    );
  } else if (enc.kind === 'patrol') {
    pushLog(
      state,
      `A ${getFactionDisplayName(lead.faction, state.sultans)} war-band has tracked you across ${owTile.name}! (${spawned.length} hunters)`,
      'damage'
    );
  } else {
    const names = Array.from(new Set(spawned.map((a) => a.name))).join(', ');
    pushLog(state, `AMBUSH! ${names} burst from the ${owTile.name}!`, 'damage');
  }
  state.recentPopups.push({
    x: state.player.x,
    y: state.player.y,
    text: enc.kind === 'bounty' ? 'BOUNTY!' : enc.kind === 'patrol' ? 'WAR-BAND!' : 'AMBUSH!',
    color: '#f87171',
  });
  state.pendingAudio.push('hit');
  return spawned.length;
}

/** Phase 13.1: body temp tracks the open-sky ambient; High Sun desert legs cost extra water. */
function applyOverworldStepClimate(state: TobGameState, tile: OverworldTile, prevTurn: number): void {
  const p = state.player;
  const prot = getPlayerThermalProtection(p);
  const ambient = getSurfaceAmbientTemp(tile.biome, state.turn);
  p.temp = getExposedBodyTarget(ambient, prot);
  const heatMult = getHeatThirstMultiplier(ambient, prot);
  if (heatMult > 1.05 && p.waterDrams > 0 && nextRand(state) < Math.min(0.6, heatMult - 1)) {
    p.waterDrams -= 1;
    pushLog(state, `The High Sun over ${tile.name} bakes the water out of you (-1 extra dram).`, 'water');
  }
  if (didClockPhaseChange(prevTurn, state.turn)) announceClockPhase(state, tile.biome, tile.name);
}

export function performOverworldMove(prev: TobGameState, dx: number, dy: number): TobGameState {
  if (prev.viewMode !== 'overworld' || prev.gameOver) return prev;
  const nx = prev.owX + dx;
  const ny = prev.owY + dy;
  if (nx < 0 || ny < 0 || nx >= OW_W || ny >= OW_H) return prev;

  const state = cloneForMutation(prev);
  state.owX = nx;
  state.owY = ny;
  state.hikeSince = undefined;
  state.roadOffer = null;
  const calm = state.roadCalm ?? 0;
  state.roadCalm = Math.max(0, calm - 1);
  state.overworld = state.overworld.map((t) =>
    Math.abs(t.x - nx) <= 1 && Math.abs(t.y - ny) <= 1 ? { ...t, visited: true } : t
  );

  const tile = state.overworld[owIdxOf(nx, ny)];
  if (state.player.waterDrams > 0) {
    state.player.waterDrams -= 1;
  }
  // Phase 13.1: a parasang step takes 1-2 hours by terrain, so long journeys cross real days and nights.
  const prevTurn = state.turn;
  // Phase 15: an overburdened pilgrim takes twice as long over every leg.
  state.turn += getOverworldStepTurns(tile.biome) * (isOverburdened(state.player) ? 2 : 1);
  applyOverworldStepClimate(state, tile, prevTurn);
  easeGrudges(state, prevTurn);

  // Phase 12.3: Qud-style "Get Lost" roll scaled by biome hazard tier, eased by wayfinding.
  // Phase 17: nothing interrupts the first few legs after the last interruption.
  const lostChance = calm > 0 ? 0 : getOverworldLostChance(state, tile.biome, tile);
  const pressure = buildRoadPressure(state, tile.biome);

  if (lostChance > 0 && nextRand(state) < lostChance) {
    const dropped = performEnterZone(state);
    dropped.roadCalm = ROAD_CALM_AFTER_TROUBLE;
    dropped.isLost = true;
    dropped.lostTurns = randInt(dropped, 14, 24) + getOverworldHazardTier(tile.biome) * 3;
    pushLog(
      dropped,
      `You are LOST in ${tile.name}! Explore the zone to regain your bearings.`,
      'damage'
    );
    const lostEncounter = rollOverworldEncounter(() => nextRand(dropped), pressure, true);
    if (lostEncounter) spawnOverworldEncounter(dropped, lostEncounter, tile);
    return dropped;
  }

  const encounter = calm > 0 ? null : rollOverworldEncounter(() => nextRand(state), pressure, false);
  // An ambush with nobody hostile to spring it is no ambush: walk on.
  const eased = encounter && easeEncounterForLevel(encounter, state.player.level);
  if (encounter && (eased?.kind !== 'ambush' || getAmbushPool(state, tile.biome, eased.maxTemplateDepth).length > 0)) {
    const dropped = performEnterZone(state);
    dropped.roadCalm = ROAD_CALM_AFTER_TROUBLE;
    spawnOverworldEncounter(dropped, encounter, tile);
    return dropped;
  }

  pushLog(state, `Traveled to ${tile.name} [${nx},${ny}]. Press Enter or > to enter zone.`, 'system');
  const sighting = calm > 0 ? null : rollRoadSighting(() => nextRand(state), tile.biome, pressure.merchantRep < 0);
  if (sighting) {
    state.roadOffer = buildRoadOffer(state, sighting, tile.biome);
    state.roadCalm = ROAD_CALM_AFTER_SIGHTING;
    pushLog(state, `Off the trail you make out ${state.roadOffer.line}.`, 'system');
  }
  state.pendingAudio.push('step');
  return state;
}

export function performEnterZone(prev: TobGameState): TobGameState {
  if (prev.viewMode !== 'overworld' || prev.gameOver) return prev;
  const state = cloneForMutation(prev);
  const curSubX = 1;
  const curSubY = 1;
  state.subX = curSubX;
  state.subY = curSubY;
  const cacheKey = makeZoneCacheKey(state.owX, state.owY, curSubX, curSubY, 0);
  const legacyKey = `${state.owX}:${state.owY}:0`;
  const cached = state.zoneCache[cacheKey] || state.zoneCache[legacyKey];
  const migratingRetinue = (state.retinue || []).map((f) => ({ ...f }));
  state.retinue = [];

  state.viewMode = 'local';
  state.depth = 0;
  state.visible = new Uint8Array(MAP_W * MAP_H);

  if (cached) {
    state.zoneName = cached.zoneName;
    state.biomeTint = cached.biomeTint;
    installZoneMap(state, cached.tiles, cached.mapW, cached.mapH);
    state.explored = new Uint8Array(cached.explored);
    const residentEnemies = (cached.enemies || []).filter((e) => !e.isFollower);
    state.groundItems = cached.groundItems;
    state.player.x = cached.playerX;
    state.player.y = cached.playerY;
    const placedRetinue = placeRetinueNearPlayer(
      migratingRetinue,
      state.tiles,
      isZoneTileWalkable,
      residentEnemies,
      state.player.x,
      state.player.y,
      MAP_W,
      MAP_H
    );
    state.enemies = [...residentEnemies, ...placedRetinue];
    computeFov(
      state.tiles,
      state.player.x,
      state.player.y,
      getStateFovRadius(state),
      state.visible,
      state.explored
    );
    ensureBecomingNook(state);
  if (state.playMode === 'wander' && state.viewMode === 'local') {
    const zKey = `${state.owX}:${state.owY}:${state.depth}`;
    const seen = state.visitedZoneKeys ?? [];
    if (!seen.includes(zKey)) {
      state.visitedZoneKeys = [...seen, zKey];
      const bonusXp = 25 + state.depth * 15;
      pushLog(state, `WANDER DISCOVERY: Charted ${state.zoneName} (+${bonusXp} XP)!`, 'mutation');
      state.recentPopups.push({ x: state.player.x, y: state.player.y, text: `+${bonusXp} XP`, color: '#4ade80' });
      state.player.xp += bonusXp;
      settleLevelUps(state);
    }
  }
    pushLog(state, `Returned to ${state.zoneName}.`, 'system');
    settleOnArrival(state);
    state.pendingAudio.push('stairs');
    return state;
  }

  const owTile = state.overworld[owIdxOf(state.owX, state.owY)];
  const zoneRng = { rngState: hashSeed(`${state.seed}:ow:${state.owX}:${state.owY}:0`) };
  const map = generateStratumMap(zoneRng, 0, owTile.biome, buildZoneGenContext(owTile, state.sultans, curSubX, curSubY));

  state.zoneName = `${owTile.name} (Surface)`;
  state.biomeTint = owTile.color;
  installZoneMap(state, map.tiles, map.mapW, map.mapH);
  state.explored = new Uint8Array(MAP_W * MAP_H);
  state.player.x = map.spawn.x;
  state.player.y = map.spawn.y;

  populateStratum(state, map.floorCoords, map.spawn, owTile.biome);
  if (migratingRetinue.length > 0) {
    const placedRetinue = placeRetinueNearPlayer(
      migratingRetinue,
      state.tiles,
      isZoneTileWalkable,
      state.enemies,
      state.player.x,
      state.player.y,
      MAP_W,
      MAP_H
    );
    state.enemies.push(...placedRetinue);
  }
  computeFov(
    state.tiles,
    state.player.x,
    state.player.y,
    getStateFovRadius(state),
    state.visible,
    state.explored
  );
  pushLog(state, `Entered ${state.zoneName}.`, 'system');
  settleOnArrival(state);
  state.pendingAudio.push('stairs');
  return state;
}

export function performExitToOverworld(prev: TobGameState): TobGameState {
  if (prev.viewMode === 'overworld' || prev.gameOver) return prev;
  if (prev.depth > 0) {
    const s = cloneForMutation(prev);
    pushLog(s, 'You must ascend to the surface (Stratum 0) before opening the Overworld.', 'info');
    return s;
  }
  if (prev.isLost) {
    const s = cloneForMutation(prev);
    pushLog(s, `You are lost! Explore for ${prev.lostTurns} more turns to regain your bearings.`, 'damage');
    return s;
  }
  if (hasVisibleHostile(prev)) {
    const s = cloneForMutation(prev);
    pushLog(s, 'Cannot retreat to the Overworld while hostiles are in sight!', 'damage');
    return s;
  }
  const recalled = recallMindBeforeLeaving(prev);
  if (recalled) return recalled;
  const state = cloneForMutation(prev);
  clearPitonAnchor(state.player);
  const curSubX = state.subX ?? 1;
  const curSubY = state.subY ?? 1;
  const owTile = state.overworld[owIdxOf(state.owX, state.owY)];
  const followers = state.enemies.filter((e) => e.isFollower).map((f) => ({ ...f }));
  const residents = state.enemies.filter((e) => !e.isFollower);
  state.retinue = followers;
  const cacheKey = makeZoneCacheKey(state.owX, state.owY, curSubX, curSubY, state.depth);
  state.zoneCache = {
    ...state.zoneCache,
    [cacheKey]: {
      zoneName: state.zoneName,
      biomeTint: state.biomeTint,
      biome: getSubScreenBiome(owTile.biome, curSubX, curSubY, owTile.originBiome),
      owX: state.owX,
      owY: state.owY,
      subX: curSubX,
      subY: curSubY,
      depth: state.depth,
      mapW: MAP_W,
      mapH: MAP_H,
      tiles: state.tiles,
      explored: new Uint8Array(state.explored),
      enemies: residents,
      groundItems: state.groundItems,
      playerX: state.player.x,
      playerY: state.player.y,
    },
  };
  state.viewMode = 'overworld';
  state.activeTradeNpcId = null;
  state.activeTalkNpcId = null;
  state.openContainer = null;
  pushLog(state, 'You climb onto the salt ridge and consult the Overworld.', 'system');
  settleOnArrival(state);
  state.pendingAudio.push('stairs');
  return state;
}

export function warpPlayerViaVortex(state: TobGameState, targetDepth: number): void {
  if (isPitonAnchored(state, state.player)) {
    pushLog(state, 'Your piton holds you fast against the vortex’s pull!', 'info');
    return;
  }
  if (state.domination) {
    const hostId = state.player.id;
    if (snapBackFromDomination(state, 'The vortex swallows your host whole. The tether holds, and hauls you home.')) {
      state.enemies = state.enemies.filter((e) => e.id !== hostId);
      return;
    }
  }
  const curSubX = state.subX ?? 1;
  const curSubY = state.subY ?? 1;
  state.subX = curSubX;
  state.subY = curSubY;
  const owTile = state.overworld[owIdxOf(state.owX, state.owY)];
  const subBiome = getSubScreenBiome(owTile.biome, curSubX, curSubY, owTile.originBiome);
  const nextDepth = Math.min(12, Math.max(1, targetDepth));

  const migratingFollowers = state.enemies
    .filter((e) => e.isFollower && !e.isTemporalClone)
    .map((f) => ({ ...f }));
  const departingResidents = state.enemies.filter((e) => !e.isFollower);
  const fromCacheKey = makeZoneCacheKey(state.owX, state.owY, curSubX, curSubY, state.depth);
  state.zoneCache = {
    ...state.zoneCache,
    [fromCacheKey]: {
      zoneName: state.zoneName,
      biomeTint: state.biomeTint,
      biome: subBiome,
      owX: state.owX,
      owY: state.owY,
      subX: curSubX,
      subY: curSubY,
      depth: state.depth,
      mapW: MAP_W,
      mapH: MAP_H,
      tiles: state.tiles,
      explored: new Uint8Array(state.explored),
      enemies: departingResidents,
      groundItems: state.groundItems,
      playerX: state.player.x,
      playerY: state.player.y,
    },
  };

  state.depth = nextDepth;
  state.vortices = [];
  state.visible = new Uint8Array(MAP_W * MAP_H);

  const destCacheKey = makeZoneCacheKey(state.owX, state.owY, curSubX, curSubY, nextDepth);
  const cachedDest = state.zoneCache[destCacheKey];
  if (cachedDest) {
    state.zoneName = cachedDest.zoneName;
    state.biomeTint = cachedDest.biomeTint;
    installZoneMap(state, cachedDest.tiles, cachedDest.mapW, cachedDest.mapH);
    state.explored = new Uint8Array(cachedDest.explored);
    state.groundItems = cachedDest.groundItems;
    const residentDest = (cachedDest.enemies || []).filter((e) => !e.isFollower);
    state.player.x = cachedDest.playerX;
    state.player.y = cachedDest.playerY;
    const placedFollowers = placeRetinueNearPlayer(
      migratingFollowers,
      state.tiles,
      isZoneTileWalkable,
      residentDest,
      state.player.x,
      state.player.y,
      MAP_W,
      MAP_H
    );
    state.enemies = [...residentDest, ...placedFollowers];
  } else {
    const stratumRng = {
      rngState: hashSeed(getSubScreenSeed(state.seed, state.owX, state.owY, curSubX, curSubY, nextDepth)),
    };
    const map = generateStratumMap(
      stratumRng,
      nextDepth,
      subBiome,
      buildZoneGenContext(owTile, state.sultans, curSubX, curSubY)
    );
    const subTag = curSubX === 1 && curSubY === 1 ? '' : ` [${curSubX},${curSubY}]`;
    installZoneMap(state, map.tiles, map.mapW, map.mapH);
    state.explored = new Uint8Array(MAP_W * MAP_H);
    state.zoneName =
      owTile.landmarkId === 'deep_sump' && SUMP_STRATA[nextDepth]
        ? `${owTile.name} — ${SUMP_STRATUM_NAMES[SUMP_STRATA[nextDepth]]} (Stratum -${nextDepth})`
        : nextDepth >= 6
          ? `${owTile.name}${subTag} — Endless Abyss (Stratum -${nextDepth})`
          : `${owTile.name}${subTag} — Stratum -${nextDepth}`;
    state.biomeTint = owTile.color;
    state.player.x = map.spawn.x;
    state.player.y = map.spawn.y;
    populateStratum(state, map.floorCoords, map.spawn, subBiome);
    if (migratingFollowers.length > 0) {
      const placedFollowers = placeRetinueNearPlayer(
        migratingFollowers,
        state.tiles,
        isZoneTileWalkable,
        state.enemies,
        state.player.x,
        state.player.y,
        MAP_W,
        MAP_H
      );
      state.enemies.push(...placedFollowers);
    }
  }

  computeFov(
    state.tiles,
    state.player.x,
    state.player.y,
    getStateFovRadius(state),
    state.visible,
    state.explored
  );
  state.pendingAudio.push('mutation');
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: `WARPED -D${nextDepth}`, color: '#c084fc' });
  pushLog(state, `The space-time vortex spits you out into ${state.zoneName}!`, 'crit');
}

export function performStairs(prev: TobGameState, direction: 'down' | 'up'): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  const tile = prev.tiles[idxOf(prev.player.x, prev.player.y)];
  if (direction === 'down' && tile.kind !== 'stairs_down') {
    const s = cloneForMutation(prev);
    pushLog(s, 'There are no downward stairs beneath your feet.', 'info');
    return s;
  }
  if (direction === 'up') {
    if (prev.depth === 0) {
      return performExitToOverworld(prev);
    }
    if (tile.kind !== 'stairs_up') {
      const s = cloneForMutation(prev);
      pushLog(s, 'There are no upward stairs beneath your feet.', 'info');
      return s;
    }
  }

  // Act III: the Sump's shaft stays flooded until the lease-stone hears the name.
  if (direction === 'down' && isInDeepSump(prev) && !prev.sump?.drained) {
    const s = cloneForMutation(prev);
    pushLog(s, 'Black water stands in the shaft to the lip. The collar holds it there until the lease-stone hears the other party’s name.', 'info');
    return s;
  }

  const recalled = recallMindBeforeLeaving(prev);
  if (recalled) return recalled;

  const nextDepth = direction === 'down' ? prev.depth + 1 : Math.max(0, prev.depth - 1);
  const state = cloneForMutation(prev);
  clearPitonAnchor(state.player);
  const curSubX = state.subX ?? 1;
  const curSubY = state.subY ?? 1;
  state.subX = curSubX;
  state.subY = curSubY;
  const owTile = state.overworld[owIdxOf(state.owX, state.owY)];
  const subBiome = getSubScreenBiome(owTile.biome, curSubX, curSubY, owTile.originBiome);

  // Snapshot departing floor (excluding followers, who travel with you)
  const migratingFollowers = state.enemies.filter((e) => e.isFollower).map((f) => ({ ...f }));
  const departingResidents = state.enemies.filter((e) => !e.isFollower);
  const fromCacheKey = makeZoneCacheKey(state.owX, state.owY, curSubX, curSubY, prev.depth);
  state.zoneCache = {
    ...state.zoneCache,
    [fromCacheKey]: {
      zoneName: state.zoneName,
      biomeTint: state.biomeTint,
      biome: subBiome,
      owX: state.owX,
      owY: state.owY,
      subX: curSubX,
      subY: curSubY,
      depth: prev.depth,
      mapW: MAP_W,
      mapH: MAP_H,
      tiles: state.tiles,
      explored: new Uint8Array(state.explored),
      enemies: departingResidents,
      groundItems: state.groundItems,
      playerX: state.player.x,
      playerY: state.player.y,
    },
  };

  state.depth = nextDepth;
  state.visible = new Uint8Array(MAP_W * MAP_H);

  const destCacheKey = makeZoneCacheKey(state.owX, state.owY, curSubX, curSubY, nextDepth);
  const legacyDestKey = curSubX === 1 && curSubY === 1 ? `${state.owX}:${state.owY}:${nextDepth}` : '';
  const cachedDest = state.zoneCache[destCacheKey] || (legacyDestKey ? state.zoneCache[legacyDestKey] : undefined);

  if (cachedDest) {
    state.zoneName = cachedDest.zoneName;
    state.biomeTint = cachedDest.biomeTint;
    installZoneMap(state, cachedDest.tiles, cachedDest.mapW, cachedDest.mapH);
    state.explored = new Uint8Array(cachedDest.explored);
    state.groundItems = cachedDest.groundItems;
    const residentDest = (cachedDest.enemies || []).filter((e) => !e.isFollower);
    // Land on the matching stairs tile when returning, else cached position
    const wantStair = direction === 'down' ? 'stairs_up' : 'stairs_down';
    const stairIdx = state.tiles.findIndex((t) => t.kind === wantStair);
    if (stairIdx !== -1) {
      state.player.x = stairIdx % MAP_W;
      state.player.y = Math.floor(stairIdx / MAP_W);
    } else {
      state.player.x = cachedDest.playerX;
      state.player.y = cachedDest.playerY;
    }
    const placedFollowers = placeRetinueNearPlayer(
      migratingFollowers,
      state.tiles,
      isZoneTileWalkable,
      residentDest,
      state.player.x,
      state.player.y,
      MAP_W,
      MAP_H
    );
    state.enemies = [...residentDest, ...placedFollowers];
  } else {
    const stratumRng = {
      rngState: hashSeed(getSubScreenSeed(state.seed, state.owX, state.owY, curSubX, curSubY, nextDepth)),
    };
    const map = generateStratumMap(
      stratumRng,
      nextDepth,
      subBiome,
      buildZoneGenContext(owTile, state.sultans, curSubX, curSubY)
    );
    const subTag = curSubX === 1 && curSubY === 1 ? '' : ` [${curSubX},${curSubY}]`;
    installZoneMap(state, map.tiles, map.mapW, map.mapH);
    state.explored = new Uint8Array(MAP_W * MAP_H);
    state.zoneName =
      nextDepth === 0
        ? `${owTile.name}${subTag} (Surface)`
        : owTile.landmarkId === 'deep_sump' && SUMP_STRATA[nextDepth]
          ? `${owTile.name} — ${SUMP_STRATUM_NAMES[SUMP_STRATA[nextDepth]]} (Stratum -${nextDepth})`
          : nextDepth >= 6
          ? `${owTile.name}${subTag} — Endless Abyss (Stratum -${nextDepth})`
          : `${owTile.name}${subTag} — Stratum -${nextDepth}`;
    state.biomeTint = owTile.color;
    state.player.x = map.spawn.x;
    state.player.y = map.spawn.y;

    populateStratum(state, map.floorCoords, map.spawn, subBiome);
    if (migratingFollowers.length > 0) {
      const placedFollowers = placeRetinueNearPlayer(
        migratingFollowers,
        state.tiles,
        isZoneTileWalkable,
        state.enemies,
        state.player.x,
        state.player.y,
        MAP_W,
        MAP_H
      );
      state.enemies.push(...placedFollowers);
    }
  }

  computeFov(
    state.tiles,
    state.player.x,
    state.player.y,
    getStateFovRadius(state),
    state.visible,
    state.explored
  );

  pushLog(
    state,
    direction === 'down'
      ? `You descend into ${state.zoneName}.`
      : `You climb back to ${state.zoneName}.`,
    'system'
  );
  if (migratingFollowers.length > 0) {
    pushLog(state, `Your retinue (${migratingFollowers.length}) follows you across the stairs.`, 'info');
  }
  announceFeud(state);
  settleOnArrival(state);
  if (direction === 'down' && state.depth >= 1) {
    recordChronicleMilestone(
      state,
      'descent',
      `Descended to ${state.zoneName}`,
      `Entered stratum -${state.depth} on turn ${state.turn}.`,
      `descent:${state.owX},${state.owY},${state.depth}`
    );
  }
  // Act III: arriving under the Sump can move the quest on (the sanctum) at once.
  if (getSumpStratumHere(state)) checkQuestProgress(state);
  state.pendingAudio.push('stairs');
  return state;
}

export function performActivateRecoiler(prev: TobGameState): TobGameState {
  if (prev.gameOver) return prev;
  const recoilers = prev.player.inventory.filter((i) => i.recoilerKind === 'oakhaven');
  if (recoilers.length === 0) return prev;
  const charged = recoilers.find((i) => i.powerCell && (i.cellCharge ?? 0) >= 2);

  let townIdx = prev.overworld.findIndex(
    (t) => t.settlementId === 'oakhaven' || t.name === 'Oakhaven Cistern'
  );
  if (townIdx === -1) townIdx = prev.overworld.findIndex((t) => t.biome === 'settlement');
  if (townIdx === -1) return prev;
  const townX = townIdx % OW_W;
  const townY = Math.floor(townIdx / OW_W);

  if (prev.viewMode === 'local' && prev.owX === townX && prev.owY === townY && prev.depth === 0) {
    const s = cloneForMutation(prev);
    pushLog(s, 'You are already standing in Oakhaven Cistern.', 'info');
    return s;
  }

  if (!charged && getActorAmmoCount(prev.player, 'cell') < 2) {
    const s = cloneForMutation(prev);
    pushLog(s, 'The Oakhaven Recoiler needs 2 Energy Cells, or a socketed cell with 2 charge, to fold space.', 'damage');
    return s;
  }
  const recalled = recallMindBeforeLeaving(prev);
  if (recalled) return recalled;

  const state = cloneForMutation(prev);
  if (state.viewMode === 'local') {
    const srcDims = getMapDims(state);
    // Every companion comes, one told to hold included, as on any other road out: a zone never keeps followers.
    const migratingFollowers = state.enemies
      .filter((e) => e.isFollower && !e.isTemporalClone)
      .map((f) => ({ ...f }));
    const departingResidents = state.enemies.filter((e) => !e.isFollower);
    if (migratingFollowers.length > 0) {
      state.retinue = [...(state.retinue ?? []), ...migratingFollowers];
    }
    const curKey = makeZoneCacheKey(state.owX, state.owY, state.subX ?? 1, state.subY ?? 1, state.depth);
    state.zoneCache = {
      ...state.zoneCache,
      [curKey]: {
        zoneName: state.zoneName,
        biomeTint: state.biomeTint,
        mapW: srcDims.w,
        mapH: srcDims.h,
        tiles: state.tiles,
        explored: new Uint8Array(state.explored),
        enemies: departingResidents,
        groundItems: state.groundItems,
        playerX: state.player.x,
        playerY: state.player.y,
      },
    };
  }

  if (charged) {
    updateHeldItem(state.player, charged.id, (it) => ({ ...it, cellCharge: (it.cellCharge ?? 0) - 2 }));
  } else {
    const pool = state.player.ammoPool ?? { arrow: state.player.ammo, slug: 0, cell: 0 };
    pool.cell = Math.max(0, (pool.cell ?? 0) - 2);
    state.player.ammoPool = pool;
    state.player.ammo = pool.arrow + pool.slug + pool.cell;
  }

  state.owX = townX;
  state.owY = townY;
  state.subX = 1;
  state.subY = 1;
  state.depth = 0;
  state.isLost = false;
  state.lostTurns = 0;
  state.viewMode = 'overworld';

  state.roadOffer = null;
  const arrived = performEnterZone(state);
  ensureBecomingNook(arrived);
  pushLog(
    arrived,
    `The Oakhaven Recoiler hums and folds space — you materialize in Oakhaven Cistern (-2 ${charged ? 'charge' : 'Energy Cells'})!`,
    'mutation'
  );
  arrived.recentPopups.push({ x: arrived.player.x, y: arrived.player.y, text: 'RECOILED', color: '#22d3ee' });
  arrived.pendingAudio.push('mutation');
  return arrived;
}

// Phase 24B: 1-to-1 Surface Overworld Edge-Stepping
// ============================================================================
export function performScreenEdgeTransition(
  prev: TobGameState,
  nx: number,
  ny: number
): TobGameState {
  // Underground strata stay bounded; only surface maps (depth === 0) edge-step across the overworld.
  if (prev.depth > 0) {
    const s = cloneForMutation(prev);
    pushLog(s, 'Solid cavern bedrock bars the way beyond this stratum.', 'info');
    return s;
  }

  const srcDims = getMapDims(prev);
  const dx = nx < 0 ? -1 : nx >= srcDims.w ? 1 : 0;
  const dy = ny < 0 ? -1 : ny >= srcDims.h ? 1 : 0;
  const nextOwX = prev.owX + dx;
  const nextOwY = prev.owY + dy;

  if (nextOwX < 0 || nextOwX >= OW_W || nextOwY < 0 || nextOwY >= OW_H) {
    const s = cloneForMutation(prev);
    pushLog(s, 'An impassable salt chasm marks the edge of the known world.', 'info');
    return s;
  }

  const targetOwTile = prev.overworld[owIdxOf(nextOwX, nextOwY)];
  if (!targetOwTile || (targetOwTile as { impassable?: boolean }).impassable) {
    const s = cloneForMutation(prev);
    pushLog(s, 'Impassable terrain bars the border in that direction.', 'info');
    return s;
  }

  if (hasVisibleHostile(prev)) {
    const s = cloneForMutation(prev);
    pushLog(s, 'Cannot cross into the next zone while hostiles are in sight!', 'damage');
    return s;
  }

  const recalled = recallMindBeforeLeaving(prev);
  if (recalled) return recalled;

  const state = cloneForMutation(prev);
  const curSubX = state.subX ?? 1;
  const curSubY = state.subY ?? 1;
  const fromOwTile = state.overworld[owIdxOf(state.owX, state.owY)];
  const fromBiome = getSubScreenBiome(fromOwTile.biome, curSubX, curSubY, fromOwTile.originBiome);
  const migratingFollowers = state.enemies.filter((e) => e.isFollower).map((f) => ({ ...f }));
  const departingResidents = state.enemies.filter((e) => !e.isFollower);

  const fromKey = makeZoneCacheKey(state.owX, state.owY, curSubX, curSubY, state.depth);
  state.zoneCache = {
    ...state.zoneCache,
    [fromKey]: {
      zoneName: state.zoneName,
      biomeTint: state.biomeTint,
      biome: fromBiome,
      owX: state.owX,
      owY: state.owY,
      subX: curSubX,
      subY: curSubY,
      depth: state.depth,
      mapW: srcDims.w,
      mapH: srcDims.h,
      tiles: state.tiles,
      explored: new Uint8Array(state.explored),
      enemies: departingResidents,
      groundItems: state.groundItems,
      playerX: state.player.x,
      playerY: state.player.y,
    },
  };

  state.owX = nextOwX;
  state.owY = nextOwY;
  state.subX = 1;
  state.subY = 1;
  state.activeTradeNpcId = null;
  state.activeTalkNpcId = null;
  state.openContainer = null;
  state.lockedTargetId = null;

  // Clone overworld entry when marking visited (Phase 22: visited strictly charts Sultan sites on arrival).
  const destIdx = owIdxOf(state.owX, state.owY);
  state.overworld = state.overworld.map((t, i) => (i === destIdx ? { ...t, visited: true } : t));
  const destOwTile = state.overworld[destIdx];
  const destBiome = getSubScreenBiome(destOwTile.biome, 1, 1, destOwTile.originBiome);

  // Apply surface travel turn/thirst tick on overworld border crossing. Ground walked since the last crossing
  // has been paid for in turns and thirst already: it counts toward the step, and covers its dram once it is all
  // but the floor.
  const prevTurn = state.turn;
  const stepTurns = getOverworldStepTurns(destOwTile.biome) * (isOverburdened(state.player) ? 2 : 1);
  const charged = getEdgeCrossingTurns(stepTurns, state.hikeSince === undefined ? 0 : prevTurn - state.hikeSince);
  if (state.player.waterDrams > 0 && charged > getEdgeCrossingTurns(stepTurns, Infinity)) {
    state.player.waterDrams -= 1;
  }
  state.turn += charged;
  state.hikeSince = state.turn;
  applyOverworldStepClimate(state, destOwTile, prevTurn);
  easeGrudges(state, prevTurn);

  const destKey = makeZoneCacheKey(state.owX, state.owY, 1, 1, state.depth);
  const legacyDestKey = `${state.owX}:${state.owY}:${state.depth}`;
  const cached = state.zoneCache[destKey] || state.zoneCache[legacyDestKey];

  let landing: { x: number; y: number };
  if (cached) {
    const cachedDims = getMapDims(cached);
    state.zoneName = cached.zoneName;
    state.biomeTint = cached.biomeTint;
    installZoneMap(state, cached.tiles, cachedDims.w, cachedDims.h);
    landing = rescaleEdgeEntry(nx, ny, srcDims.w, srcDims.h, cachedDims.w, cachedDims.h);
    state.explored = new Uint8Array(cached.explored);
    state.groundItems = cached.groundItems;
    state.enemies = (cached.enemies || []).filter((e) => !e.isFollower);
  } else {
    const zoneRng = {
      rngState: hashSeed(getSubScreenSeed(state.seed, state.owX, state.owY, 1, 1, state.depth)),
    };
    const map = generateStratumMap(
      zoneRng,
      state.depth,
      destBiome,
      buildZoneGenContext(destOwTile, state.sultans, 1, 1),
      getZoneDims(state.depth)
    );
    installZoneMap(state, map.tiles, map.mapW, map.mapH);
    landing = rescaleEdgeEntry(nx, ny, srcDims.w, srcDims.h, map.mapW, map.mapH);
    state.explored = new Uint8Array(MAP_W * MAP_H);
    state.zoneName = `${destOwTile.name} (Surface)`;
    state.biomeTint = destOwTile.color;
    state.player.x = landing.x;
    state.player.y = landing.y;
    populateStratum(state, map.floorCoords, { x: landing.x, y: landing.y }, destBiome);
  }

  // Snap to nearest walkable, unoccupied tile near the opposite edge; carve only as a last resort.
  let landX = landing.x;
  let landY = landing.y;
  const isFree = (tx: number, ty: number) =>
    inBounds(tx, ty) &&
    isZoneTileWalkable(state.tiles[idxOf(tx, ty)]) &&
    !state.enemies.some((e) => e.x === tx && e.y === ty);

  if (!isFree(landX, landY)) {
    let found = false;
    for (let r = 1; r <= 4 && !found; r++) {
      for (let oy = -r; oy <= r && !found; oy++) {
        for (let ox = -r; ox <= r && !found; ox++) {
          if (Math.max(Math.abs(ox), Math.abs(oy)) !== r) continue;
          const tx = landX + ox;
          const ty = landY + oy;
          if (isFree(tx, ty)) {
            landX = tx;
            landY = ty;
            found = true;
          }
        }
      }
    }
    if (!found) {
      const landTile = state.tiles[idxOf(landX, landY)];
      if (landTile && !isZoneTileWalkable(landTile)) {
        landTile.kind = 'floor';
        if ('wallHp' in landTile) (landTile as any).wallHp = undefined;
      }
    }
  }

  state.player.x = landX;
  state.player.y = landY;

  if (migratingFollowers.length > 0) {
    const placedFollowers = placeRetinueNearPlayer(
      migratingFollowers,
      state.tiles,
      isZoneTileWalkable,
      state.enemies,
      state.player.x,
      state.player.y,
      MAP_W,
      MAP_H
    );
    state.enemies.push(...placedFollowers);
  }

  if (state.playMode === 'wander') {
    const seen = state.visitedZoneKeys ?? [];
    if (!seen.includes(destKey)) {
      state.visitedZoneKeys = [...seen, destKey];
      const bonusXp = 20 + state.depth * 15;
      pushLog(state, `WANDER DISCOVERY: Charted ${state.zoneName} (+${bonusXp} XP)!`, 'mutation');
      state.recentPopups.push({ x: state.player.x, y: state.player.y, text: `+${bonusXp} XP`, color: '#4ade80' });
      state.player.xp += bonusXp;
      settleLevelUps(state);
    }
  }

  computeFov(
    state.tiles,
    state.player.x,
    state.player.y,
    getStateFovRadius(state),
    state.visible,
    state.explored
  );

  pushLog(state, `Crossed into ${state.zoneName}.`, 'system');
  state.pendingAudio.push('step');
  return state;
}
