/**
 * Caverns of Tob engine: who and what is put in a zone: creatures, legendaries, feuds, patrols, containers, growing things.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { buildBodyPlanParts, inferBodyPlan, inferSpeciesProfile } from '../tobAnatomy';
import { physicalizeEnemyLoadout } from '../tobBuilds';
import { isManufacturedWeaponName } from '../tobCombat';
import { getOverworldHazardTier } from '../tobCrime';
import { isChromePyramid } from '../tobEndgame';
import { FLOOD_SPAWN_FACTOR } from '../tobEndings';
import {
  ALL_NON_PLAYER_FACTIONS,
  FACTION_LABELS,
  type FactionId,
  getFactionDisplayName,
  hasTileLineOfSight,
} from '../tobFactions';
import { type FeudDef, feudRoll, getFeudBandSize, getFeudLine, pickFeud } from '../tobFeuds';
import {
  FUGITIVE_SPILLWAY_FEUD,
  PURGE_AUTOMATON_NAME,
  PURGE_DRONE_NAME,
  SENTRIES_PER_ZONE,
  SENTRY_NAME,
  getPurgePatrol,
} from '../tobFugitive';
import { getHabitatWeight, isRoadNative } from '../tobHabitats';
import { getDomainHazardLiquid } from '../tobHistory';
import {
  FLOOR_LOOT_BUDGETS,
  type FloorLootProfile,
  getFloorLootProfile,
  pickDungeonContainerKind,
  rollContainerSpillCount,
  weightedPick,
} from '../tobLoot';
import { FLOOD_SPILLWAY_FEUD, SPILLWAY_FEUD, SUMP_CROWD_FACTOR } from '../tobSump';
import {
  type SettlementNpcSpec,
  getSatelliteVillageProfile,
  getSettlementBlueprint,
  resolveSettlementId,
} from '../tobVillages';
import type { BodyPart, IngredientKind, LandmarkId, OverworldBiome, TileCell, TobActor, TobGameState, TobItem } from './model';
import {
  LEGACY_MAP_H,
  LEGACY_MAP_W,
  MAP_H,
  MAP_W,
  idxOf,
  inBounds,
  isHostileToPlayer,
  isOpaqueTile,
  isWalkableTile,
  nextRand,
  owIdxOf,
  pickOne,
  pushLog,
  randInt,
} from './core';
import { ITEM_TEMPLATES } from './itemTemplates';
import { ENEMY_TEMPLATES, type EnemyTemplate } from './enemyTemplates';
import { buildBodyParts } from './stats';
import { createItemFromTemplate, pickWeightedItemTemplate } from './items';
import { TEETH_HP, getTeeth } from '../tobTeeth';
import { buildProduceStock, createMerchantActor, getMerchantPurse, stockTownEssentials } from './merchants';
import { getReachableFloor } from './joinery';
import { applyLandmarkAndAbyssHooks, getSetPieceFrame } from './setPieces';
import { applyEndingToFreshZone } from './worldgen';
import { createCodexItem, createSultanRelic, isFloorRelicFree, revealHistoricSiteForSultan } from './sultans';
import { getSultanTombDepth, getSultanTombRank } from './quests';
import { getErrandHere, placeErrandItem } from './errand';
import { furnishHomes } from './containers';
import { isEvicted, isFloodRun } from './act3';
import { furnishSumpStratum, getSpawnDepth, getSumpStratumHere } from './sump';
import { spawnSultanVaultBoss } from './bosses';
import { getThreatRating } from './look';

/** One template creature, physically kitted out. Shared by stratum population and road encounters. */
export function buildTemplateEnemy(state: TobGameState, tpl: EnemyTemplate, x: number, y: number, depthScale: number): TobActor {
  const pt = { x, y };
  const act = state.pylonEnding ? 3 : state.quests?.some((q) => q.kind === 'act2') ? 2 : 1;
  const teeth = getTeeth(getSpawnDepth(state), act);
  const maxHp = tpl.hp + depthScale * 4 + teeth * TEETH_HP;
  const plan = tpl.bodyPlan ?? inferBodyPlan(tpl.name, tpl.faction, tpl.aiRole);
  const sp = inferSpeciesProfile(tpl.name, tpl.faction, tpl.isBoss);
  const spawnedEnemy: TobActor = {
    id: `enemy-${state.nextId++}`,
    name: tpl.name,
    isPlayer: false,
    isFollower: false,
    aiRole: tpl.aiRole ?? 'melee',
    rangedRange: tpl.rangedRange,
    bolt: tpl.bolt,
    isBoss: tpl.isBoss,
    specialCooldown: isChromePyramid(tpl) ? 1 : 0,
    forceBubbleTurns: isChromePyramid(tpl) ? 99 : 0,
    faction: tpl.faction,
    genotype: tpl.genotype ?? sp.genotype,
    mutations: [],
    cybernetic: null,
    abilities: [],
    bodyParts: buildBodyPlanParts(plan) as BodyPart[],
    x: pt.x,
    y: pt.y,
    hp: maxHp,
    maxHp,
    attrs: {
      str: tpl.str,
      agi: tpl.agi,
      tou: tpl.tou ?? sp.tou,
      int: tpl.int ?? sp.int,
      wil: tpl.wil ?? sp.wil,
      ego: tpl.ego ?? sp.ego,
    },
    baseAV: tpl.av + Math.floor(depthScale / 2),
    baseDV: tpl.dv,
    ...(teeth > 0 ? { teeth } : {}),
    quickness: tpl.quickness,
    energy: randInt(state, 0, 75),
    level: Math.max(1, getSpawnDepth(state)),
    xp: 0,
    xpReward: tpl.xp + depthScale * 10,
    glyph: tpl.glyph,
    color: tpl.color,
    spriteSlug: tpl.spriteSlug,
    naturalWeapon: {
      name: tpl.weaponName,
      diceCount: tpl.diceCount,
      diceSides: tpl.diceSides,
      basePV: tpl.basePV + Math.floor(depthScale / 2),
      maxPV: tpl.maxPV + Math.floor(depthScale / 2),
    },
    inventory: [],
    waterDrams: randInt(state, 1, 5),
    thirst: 0,
    bleedTurns: 0,
    ammo: 0,
    sprintTurns: 0,
    sprintCooldown: 0,
    salveTurns: 0,
    shadeTurns: 0,
    temp: 25,
    burnTurns: 0,
    freezeTurns: 0,
    poisonTurns: 0,
    glotrot: false,
    glowcrust: false,
    bits: 0,
    hitFlash: 0,
    aiState: 'idle',
    lastSeenPlayer: null,
  };
  physicalizeEnemyLoadout(spawnedEnemy, tpl, depthScale, () => state.nextId++, isManufacturedWeaponName);
  return spawnedEnemy;
}

/** A settlement warden (or a bounty warden riding the salt roads, idPrefix 'bounty'). */
export function createWardenActor(
  state: TobGameState,
  x: number,
  y: number,
  spec: Pick<SettlementNpcSpec, 'name' | 'glyph' | 'color' | 'quote' | 'hp' | 'baseAV' | 'baseDV'>,
  idPrefix: 'warden' | 'bounty' = 'warden'
): TobActor {
  return {
    id: `${idPrefix}-${state.nextId++}`,
    name: spec.name,
    isPlayer: false,
    isFollower: false,
    aiRole: 'melee',
    faction: 'merchants',
    mutations: [],
    cybernetic: null,
    abilities: [],
    bodyParts: buildBodyParts(false),
    x,
    y,
    hp: spec.hp ?? 75,
    maxHp: spec.hp ?? 75,
    attrs: { str: 20, agi: 18, tou: 20, int: 14, wil: 18, ego: 16 },
    baseAV: spec.baseAV ?? 8,
    baseDV: spec.baseDV ?? 7,
    quickness: 108,
    energy: 0,
    level: 6,
    xp: 0,
    xpReward: 120,
    glyph: spec.glyph,
    color: spec.color,
    npcQuote: spec.quote,
    naturalWeapon: { name: 'warden halberd', diceCount: 2, diceSides: 6, basePV: 9, maxPV: 12 },
    inventory: [],
    waterDrams: 25,
    thirst: 0,
    bleedTurns: 0,
    ammo: 0,
    bits: 0,
    sprintTurns: 0,
    sprintCooldown: 0,
    salveTurns: 0,
    shadeTurns: 0,
    temp: 25,
    burnTurns: 0,
    freezeTurns: 0,
    poisonTurns: 0,
    glotrot: false,
    glowcrust: false,
    hitFlash: 0,
    aiState: 'idle',
    lastSeenPlayer: null,
  };
}

/**
 * Phase 24A: a count tuned for a 40x25 zone, for the live map. Grows with the square root of the area
 * (about 1.6x on the surface, 1.4x in strata) so bigger zones are livelier without every one becoming a swarm.
 * Exactly the old count on a 40x25 map.
 */
export function scaleForZoneSize(count: number): number {
  const k = Math.sqrt((MAP_W * MAP_H) / (LEGACY_MAP_W * LEGACY_MAP_H));
  return Math.round(count * k);
}

/** A peddler never moves, and one set down on a stair hides it: the nearest open floor beside it instead. No RNG. */
function clearOfStairs(state: TobGameState, pt: { x: number; y: number }, floorCoords: { x: number; y: number }[], occupied: Set<number>): { x: number; y: number } {
  const isStair = (c: { x: number; y: number }) => /^stairs_/.test(state.tiles[idxOf(c.x, c.y)].kind);
  if (MAP_W === LEGACY_MAP_W || !isStair(pt)) return pt;
  const far = (c: { x: number; y: number }) => Math.max(Math.abs(c.x - pt.x), Math.abs(c.y - pt.y));
  const free = floorCoords.filter((c) => !isStair(c) && !occupied.has(idxOf(c.x, c.y)) && isWalkableTile(state.tiles[idxOf(c.x, c.y)].kind));
  return free.length > 0 ? free.reduce((a, b) => (far(b) < far(a) ? b : a)) : pt;
}

export function populateStratum(
  state: TobGameState,
  floorCoords: Array<{ x: number; y: number }>,
  spawn: { x: number; y: number },
  biome: OverworldBiome
): void {
  applyEndingToFreshZone(state, spawn);
  const occupied = new Set<number>([idxOf(spawn.x, spawn.y)]);
  // Every caller brings its own followers along (placeRetinueNearPlayer). Keeping them here as well doubled the
  // retinue on each arrival in fresh ground.
  state.enemies = [];
  state.groundItems = [];

  // Settlement surface: unique town roster, themed merchants, warden, and local errand
  if (state.depth === 0 && biome === 'settlement') {
    const owTileNow = state.overworld[owIdxOf(state.owX, state.owY)];
    const settlementId = resolveSettlementId(owTileNow);
    const bp = getSettlementBlueprint({
      settlementId,
      settlementName: owTileNow?.name || 'Oakhaven Cistern',
      originBiome: owTileNow?.originBiome,
      seed: state.seed,
      owX: state.owX,
      owY: state.owY,
      sultans: state.sultans || [],
    });

    // Bind any shrine placed inside this settlement to its revered Sultan
    if (state.sultans && state.sultans.length > 0) {
      const sIdx = (bp.errand?.reveredSultanIdx ?? 0) % state.sultans.length;
      for (const t of state.tiles) {
        if (t.kind === 'shrine' && t.shrineSultanIdx === undefined) {
          t.shrineSultanIdx = sIdx;
          t.shrineInspected = false;
        }
      }
    }

    const pickNearestDryFloor = (tx: number, ty: number) =>
      floorCoords
        .filter(
          (c) =>
            !occupied.has(idxOf(c.x, c.y)) &&
            !state.tiles[idxOf(c.x, c.y)].liquid &&
            !state.tiles[idxOf(c.x, c.y)].isBecomingNook &&
            state.tiles[idxOf(c.x, c.y)].kind === 'floor'
        )
        .sort((a, b) => Math.hypot(a.x - tx, a.y - ty) - Math.hypot(b.x - tx, b.y - ty))[0];

    const frame = getSetPieceFrame();
    for (const spec of bp.npcs) {
      const pt = pickNearestDryFloor(spec.tx + frame.ox, spec.ty + frame.oy);
      if (!pt) continue;
      occupied.add(idxOf(pt.x, pt.y));

      if (spec.role === 'warden') {
        state.enemies.push(createWardenActor(state, pt.x, pt.y, spec));
        continue;
      }

      const npc = createMerchantActor(state, pt.x, pt.y, spec.name, spec.specialty);
      npc.glyph = spec.glyph;
      npc.color = spec.color;
      npc.spriteSlug = spec.spriteSlug;
      npc.merchantSpecialty = spec.specialty;
      npc.npcService = spec.service;
      npc.npcQuote = spec.quote;

      if (spec.role === 'mayor') {
        npc.id = `mayor-${state.nextId++}`;
        npc.hp = npc.maxHp = spec.hp ?? 55;
        npc.baseAV = spec.baseAV ?? 4;
        npc.baseDV = spec.baseDV ?? 6;
        npc.level = 4;
        npc.xpReward = 0;
        npc.waterDrams = 50;
        npc.naturalWeapon = { name: 'ceremonial staff', diceCount: 1, diceSides: 6, basePV: 5, maxPV: 7 };
      } else if (spec.role === 'resident') {
        npc.shopStock = buildProduceStock(state);
        npc.waterDrams = getMerchantPurse(npc);
        npc.hp = npc.maxHp = spec.hp ?? 24;
      }
      state.enemies.push(npc);
    }

    stockTownEssentials(state);

    const pickTpl = ITEM_TEMPLATES.find((t) => t.isPickaxe);
    if (pickTpl && bp.pickaxeSpot) {
      const spot = { x: bp.pickaxeSpot.x + frame.ox, y: bp.pickaxeSpot.y + frame.oy };
      const pickPt = pickNearestDryFloor(spot.x, spot.y) || spot;
      state.groundItems.push(createItemFromTemplate(state, pickTpl, pickPt.x, pickPt.y));
    }
    const canteenTpl = ITEM_TEMPLATES.find((t) => t.kind === 'waterskin' && t.waterDrams) || ITEM_TEMPLATES[0];
    for (let i = 0; i < 2; i++) {
      const pt = pickOne(state, floorCoords);
      if (!state.tiles[idxOf(pt.x, pt.y)].liquid) {
        const canteen = createItemFromTemplate(state, canteenTpl, pt.x, pt.y);
        canteen.ownerFaction = 'merchants';
        canteen.ownerLabel = bp.settlementName;
        canteen.description = `${canteen.description} Town stores: property of ${bp.settlementName}.`;
        state.groundItems.push(canteen);
      }
    }

    if (bp.errand) {
      pushLog(state, `${bp.errand.mayorName} greets you: "${bp.errand.errandNote}"`, 'system');
      const errandId = `errand-${bp.errand.settlementName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
      if (state.quests && !state.quests.some((q) => q.id === errandId)) {
        const targetSultan = state.sultans[bp.errand.reveredSultanIdx];
        state.quests = [
          ...state.quests,
          {
            id: errandId,
            title: `Errand of ${bp.errand.settlementName}`,
            giver: bp.errand.mayorName,
            description: bp.errand.errandNote,
            kind: 'relic',
            homeX: state.owX,
            homeY: state.owY,
            targetCount: 1,
            progress: 0,
            rewardDrams: 60,
            rewardXp: 150,
            completed: false,
            targetSultanIdx: targetSultan?.index ?? 0,
          },
        ];
        revealHistoricSiteForSultan(state, targetSultan?.index ?? 0);
        pushLog(state, `New Village Errand logged in Journal [J]: Errand of ${bp.errand.settlementName}.`, 'loot');
      }
    }
    furnishHomes(state, occupied, { faction: 'merchants', label: bp.settlementName });
    growWildPlants(state, floorCoords, occupied, ['witchwood_tree'], 2);
    return;
  }

  // Occasional wandering merchant in subterranean strata
  if (state.depth >= 1 && nextRand(state) < 0.35) {
    const pt = clearOfStairs(state, pickOne(state, floorCoords), floorCoords, occupied);
    if (!occupied.has(idxOf(pt.x, pt.y))) {
      occupied.add(idxOf(pt.x, pt.y));
      state.enemies.push(createMerchantActor(state, pt.x, pt.y, 'Wandering Salt Peddler'));
    }
  }

  // Tier 4: Spawn an inspectable Sultan Shrine (&) in wild zones & ruins
  const shrineChance = biome === 'kiln_ruins' || state.depth >= 1 ? 0.9 : 0.65;
  if (state.sultans && state.sultans.length > 0 && nextRand(state) < shrineChance) {
    const shrineSpot = (c: { x: number; y: number }) =>
      !occupied.has(idxOf(c.x, c.y)) &&
      Math.hypot(c.x - spawn.x, c.y - spawn.y) >= 4 &&
      state.tiles[idxOf(c.x, c.y)].kind === 'floor';
    // Open ground all round, so a shrine never plugs a corridor or the way to the stairs.
    const inTheOpen = (c: { x: number; y: number }) => {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          if (!inBounds(c.x + dx, c.y + dy)) return false;
          const nt = state.tiles[idxOf(c.x + dx, c.y + dy)];
          if (!isWalkableTile(nt.kind) || nt.kind === 'stairs_down' || nt.kind === 'stairs_up') return false;
        }
      }
      return true;
    };
    const sPt = floorCoords.find((c) => shrineSpot(c) && inTheOpen(c)) ?? floorCoords.find(shrineSpot);
    if (sPt) {
      const si = idxOf(sPt.x, sPt.y);
      occupied.add(si);
      state.tiles[si].kind = 'shrine';
      state.tiles[si].liquid = null;
      state.tiles[si].shrineSultanIdx = randInt(state, 0, state.sultans.length - 1);
      state.tiles[si].shrineInspected = false;
    }
  }

  // Phase 6.3: Historic Site domain hazards, cult garrison, & guaranteed Sultan Relic
  const owTileNow = state.overworld[owIdxOf(state.owX, state.owY)];
  const siteSultan =
    typeof owTileNow?.historicSiteSultanIdx === 'number'
      ? state.sultans[owTileNow.historicSiteSultanIdx]
      : undefined;
  const tombRank = siteSultan ? getSultanTombRank(state, siteSultan.index) : -1;
  const tombDepth = siteSultan ? getSultanTombDepth(state, siteSultan.index) : 1;

  if (siteSultan) {
    const hazardLiquid = getDomainHazardLiquid(siteSultan.domains?.[0]);
    const poolCount = tombRank === 1 && state.depth === tombDepth ? 12 : 6;
    for (let h = 0; h < poolCount; h++) {
      const hPt = pickOne(state, floorCoords);
      if (hPt && state.tiles[idxOf(hPt.x, hPt.y)].kind === 'floor') {
        state.tiles[idxOf(hPt.x, hPt.y)].liquid = { kind: hazardLiquid, drams: 5 };
      }
    }
    if (state.depth >= 1 && state.depth < tombDepth) {
      pushLog(state, `The inner vault of ${siteSultan.name} lies deeper — descend to Stratum -${tombDepth} for the relic.`, 'info');
    }
  } else {
    // Tier 4: Spawn an engraved Sultan Relic in Stratum 1+ or Kiln Ruins
    const relicChance = state.depth >= 1 ? 0.65 : biome === 'kiln_ruins' ? 0.35 : 0;
    if (state.sultans && state.sultans.length > 0 && nextRand(state) < relicChance) {
      const rPt = pickOne(state, floorCoords);
      if (rPt && !occupied.has(idxOf(rPt.x, rPt.y))) {
        // Same draws as ever, so seeds keep their rolls; a taken or tomb-bound Sultan yields to a free one.
        const rolled = state.sultans[randInt(state, 0, state.sultans.length - 1)];
        const sultan = isFloorRelicFree(state, rolled) ? rolled : state.sultans.find((s) => isFloorRelicFree(state, s));
        if (sultan) state.groundItems.push(createSultanRelic(state, sultan, rPt.x, rPt.y));
        else {
          // Every relic is spoken for: the find is an ordinary cache piece instead, so strata stay as rich.
          const tpl = pickWeightedItemTemplate(state, { depth: state.depth, biome, landmarkId: owTileNow?.landmarkId, mode: 'cache' });
          if (tpl) state.groundItems.push(createItemFromTemplate(state, tpl, rPt.x, rPt.y));
        }
      }
    }
  }

  // Phase 8.2: Spawn procedural Codex / Eater Data-Slate
  const codexChance = siteSultan ? 1 : state.depth >= 1 ? 0.85 : 0.45;
  if (nextRand(state) < codexChance) {
    const cPt = pickOne(state, floorCoords);
    if (cPt && !occupied.has(idxOf(cPt.x, cPt.y))) {
      state.groundItems.push(createCodexItem(state, cPt.x, cPt.y));
    }
  }

  // Keep getSatelliteVillageProfile referenced for backward compatibility; settlement casts spawn above.
  void getSatelliteVillageProfile;

  // Phase 17: creatures favour their own country. Under a town, that is the country the town was built in.
  const place = {
    biome: (biome === 'settlement' ? owTileNow?.originBiome : undefined) ?? biome,
    depth: state.depth,
    landmarkId: owTileNow?.landmarkId,
  };
  // Act III: under the Sump, creatures are drawn as if several strata deeper (the same depth everywhere else).
  const sumpKind = getSumpStratumHere(state);
  const spawnDepth = getSpawnDepth(state);
  // In the deadliest country, natives of the first stratum also hunt under the open sky.
  const climbsUp = (e: EnemyTemplate) =>
    state.depth === 0 && e.minDepth === 1 && getOverworldHazardTier(place.biome) >= 4 && isRoadNative(e, place.biome);
  const eligibleEnemies = ENEMY_TEMPLATES.filter(
    (e) => (spawnDepth >= e.minDepth && spawnDepth <= e.maxDepth) || climbsUp(e)
  );
  const pool = eligibleEnemies.length > 0 ? eligibleEnemies : ENEMY_TEMPLATES;
  const floodWild = state.depth === 0 && state.pylonEnding === 'flood' && state.sump?.verdict !== 'shatter' ? FLOOD_SPAWN_FACTOR : 1;
  // Act III: the sanctum holds the Cistern-Mind alone.
  // Act III: the sanctum holds the Cistern-Mind alone; the strata above it are deep-hard but not packed.
  const enemyCount =
    sumpKind === 'sanctum'
      ? 0
      : scaleForZoneSize(Math.round(Math.min(18, 6 + spawnDepth * 2) * floodWild * (sumpKind ? SUMP_CROWD_FACTOR : 1)));
  // The Chrome Pyramid is the deep's nightmare, not its rank and file: it spawns shielded for 99 turns and
  // only EMP, Normality, a Phase Cannon or the opening its own salvo leaves (payForSalvo) touch it. Uncapped,
  // Spindle Spire -6 held three on average (up to seven). One beside the Cherub in its Sanctum, two anywhere else; the rest roll again among the others.
  // Act III: once the ledger is shattered or amended, no Sultanate machine of this kind wakes again.
  const pyramidCap =
    sumpKind === 'spillway' || state.sump?.verdict === 'shatter' || state.sump?.verdict === 'amend'
      ? 0
      : sumpKind === 'manifold'
        ? 1
        : state.depth === 5 && owTileNow?.landmarkId === 'spindle_spire'
          ? 1
          : 2;
  let pyramids = 0;
  const notPyramid = pool.filter((t) => !isChromePyramid(t));

  for (let i = 0; i < enemyCount; i++) {
    let placed = false;
    for (let tries = 0; tries < 30 && !placed; tries++) {
      const pt = pickOne(state, floorCoords);
      const dist = Math.hypot(pt.x - spawn.x, pt.y - spawn.y);
      const ti = idxOf(pt.x, pt.y);
      if (dist < 5 || occupied.has(ti)) continue;
      occupied.add(ti);
      const weigh = (t: EnemyTemplate) => getHabitatWeight(t, place) * (climbsUp(t) ? 0.5 : 1);
      let tpl = weightedPick(pool, weigh, () => nextRand(state))!;
      if (isChromePyramid(tpl) && pyramids >= pyramidCap && notPyramid.length > 0) {
        tpl = weightedPick(notPyramid, weigh, () => nextRand(state)) ?? tpl;
      }
      if (isChromePyramid(tpl)) pyramids++;
      const depthScale = Math.max(0, spawnDepth - tpl.minDepth);
      const spawnedEnemy = buildTemplateEnemy(state, tpl, pt.x, pt.y, depthScale);
      state.enemies.push(spawnedEnemy);
      placed = true;
    }
  }

  const owTile = state.overworld[owIdxOf(state.owX, state.owY)];
  const landmarkId = owTile?.landmarkId;
  // Phase 13.1: calibrated loose-floor density; most of the old flat 5-8 budget now sits in containers.
  const lootProfile = getFloorLootProfile({
    depth: state.depth,
    biome,
    landmarkId,
    isHistoricSite: Boolean(siteSultan),
  });
  const lootBudget = FLOOR_LOOT_BUDGETS[lootProfile];
  const itemCount = scaleForZoneSize(randInt(state, lootBudget.looseMin, lootBudget.looseMax));
  for (let i = 0; i < itemCount; i++) {
    const pt = pickOne(state, floorCoords);
    const tpl = pickWeightedItemTemplate(state, {
      depth: state.depth,
      biome,
      landmarkId,
      mode: 'floor',
    });
    if (tpl) state.groundItems.push(createItemFromTemplate(state, tpl, pt.x, pt.y));
  }
  if (lootBudget.containerMax > 0) {
    const containerCount = scaleForZoneSize(randInt(state, lootBudget.containerMin, lootBudget.containerMax));
    placeDungeonContainers(state, floorCoords, spawn, occupied, containerCount, {
      biome,
      landmarkId,
      profile: lootProfile,
    });
  }

  for (let y = 1; y < MAP_H - 1; y++) {
    for (let x = 1; x < MAP_W - 1; x++) {
      const tile = state.tiles[idxOf(x, y)];
      if (tile.isHiddenCache) {
        const cacheTpl = pickWeightedItemTemplate(state, {
          depth: state.depth,
          biome,
          landmarkId,
          mode: 'cache',
        });
        if (cacheTpl) {
          const reward = createItemFromTemplate(state, cacheTpl, x, y);
          reward.unidentified = false;
          state.groundItems.push(reward);
        }
        const cellTpl = ITEM_TEMPLATES.find((t) => t.ammoKind === 'cell');
        if (cellTpl) state.groundItems.push(createItemFromTemplate(state, cellTpl, x, y));
      }
    }
  }

  const isSpireSanctum = state.depth === 5 && landmarkId === 'spindle_spire';
  if (getErrandHere(state)) {
    // A first errand should be winnable: nothing down here is worse than Fair against this very pilgrim.
    const tooMuch = new Set(['Risky', 'Deadly', 'Hopeless']);
    state.enemies = state.enemies.filter(
      (e) => !isHostileToPlayer(state, e) || !tooMuch.has(getThreatRating(state, e)?.label ?? '')
    );
  } else if (state.depth >= 1 && !isSpireSanctum && sumpKind !== 'sanctum') {
    maybePromoteLegendaryEnemy(state);
    // Act III: the Spillway's feud is always fought.
    placeFeud(state, spawn, occupied, sumpKind === 'spillway' ? (isFloodRun(state) ? FLOOD_SPILLWAY_FEUD : state.fugitive ? FUGITIVE_SPILLWAY_FEUD : SPILLWAY_FEUD) : undefined);
    if (!sumpKind) placePurgePatrol(state, spawn, occupied);
  }

  if (isSpireSanctum) {
    if (state.cherubBroken) pushLog(state, 'The Sanctum stands open. Somewhere under the floor, water is running.', 'water');
    else spawnSultanVaultBoss(state, floorCoords, occupied);
  }
  if (state.depth === 0 && !landmarkId) placeSentries(state, spawn, occupied);
  if (state.depth === 0) furnishHomes(state, occupied, null);
  growWildPlants(
    state,
    floorCoords,
    occupied,
    state.depth > 0 ? ['glowcap_patch'] : BIOME_GROWTH[biome] ?? [],
    randInt(state, 0, state.depth > 0 ? 1 : 3)
  );
  placeErrandItem(state, spawn, occupied);
  // An old save may already hold this tomb's relic from a stray floor; once its name is read, no second copy.
  const tombRelicSpent =
    Boolean(siteSultan) && (state.relicsMinted ?? []).includes(siteSultan!.index) && (state.sultanNames ?? []).includes(siteSultan!.index);
  if (siteSultan && state.depth === tombDepth && !tombRelicSpent) {
    // The main quest hangs on this relic, so it always lies somewhere the pilgrim can walk to.
    const spots = getReachableFloor(state, spawn, occupied);
    const at = spots[Math.floor(spots.length * (0.5 + nextRand(state) * 0.5))];
    if (at !== undefined) {
      const rx = at % MAP_W;
      const ry = Math.floor(at / MAP_W);
      state.groundItems.push(createSultanRelic(state, siteSultan, rx, ry));
      if (tombRank >= 2) {
        const bonusTpl = pickWeightedItemTemplate(state, { depth: state.depth, biome, landmarkId, mode: 'cache' });
        if (bonusTpl) {
          const bonusItem = createItemFromTemplate(state, bonusTpl, rx, ry);
          bonusItem.unidentified = false;
          state.groundItems.push(bonusItem);
        }
      }
      const guardSpot = floorCoords.find(
        (c) => !occupied.has(idxOf(c.x, c.y)) && Math.hypot(c.x - rx, c.y - ry) <= 3 && Math.hypot(c.x - spawn.x, c.y - spawn.y) >= 4
      );
      const guardTpl = pool[0];
      if (guardSpot && guardTpl) {
        occupied.add(idxOf(guardSpot.x, guardSpot.y));
        const guard = buildTemplateEnemy(state, guardTpl, guardSpot.x, guardSpot.y, Math.max(0, state.depth - guardTpl.minDepth));
        const titles = [`${siteSultan.name}'s Vault-Warden`, `${siteSultan.name}'s Reliquary-Keeper`, `${siteSultan.name}'s Chrome-Sworn Sentinel`];
        const hpBoost = [15, 30, 45][Math.min(2, Math.max(0, tombRank))];
        const avBoost = [1, 2, 3][Math.min(2, Math.max(0, tombRank))];
        const dvBoost = [0, 1, 2][Math.min(2, Math.max(0, tombRank))];
        guard.name = titles[Math.min(2, Math.max(0, tombRank))];
        guard.isLegendary = true;
        guard.maxHp += hpBoost;
        guard.hp = guard.maxHp;
        guard.baseAV += avBoost;
        guard.baseDV += dvBoost;
        guard.color = '#fde047';
        state.enemies.push(guard);
      }
    }
  }
  applyLandmarkAndAbyssHooks(state, floorCoords, occupied);
  if (sumpKind) furnishSumpStratum(state, sumpKind, occupied);
}

/**
 * Phase 13.1: drop searchable containers on open floor. Every neighbour must stay walkable, so a
 * container never seals a corridor, choke point or stair. Contents are pre-rolled in 'floor' mode,
 * keeping tobLoot depth curves and rarity ratios identical to loose drops.
 */
export function placeDungeonContainers(
  state: TobGameState,
  floorCoords: Array<{ x: number; y: number }>,
  spawn: { x: number; y: number },
  occupied: Set<number>,
  count: number,
  ctx: { biome: OverworldBiome; landmarkId?: LandmarkId; profile: FloorLootProfile }
): number {
  if (count <= 0) return 0;
  const itemSpots = new Set(state.groundItems.map((it) => idxOf(it.x ?? -1, it.y ?? -1)));
  const candidates = floorCoords.filter((pt) => {
    if (pt.x < 2 || pt.y < 2 || pt.x > MAP_W - 3 || pt.y > MAP_H - 3) return false;
    const i = idxOf(pt.x, pt.y);
    const t = state.tiles[i];
    if (!t || t.kind !== 'floor' || t.liquid || t.feature || t.isHiddenCache || t.isBecomingNook || t.isAscensionPylon) {
      return false;
    }
    if (occupied.has(i) || itemSpots.has(i)) return false;
    return Math.hypot(pt.x - spawn.x, pt.y - spawn.y) >= 4;
  });
  const clearAround = (x: number, y: number): boolean => {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        const nt = state.tiles[idxOf(x + dx, y + dy)];
        if (!nt || !isWalkableTile(nt.kind) || nt.kind === 'stairs_down' || nt.kind === 'stairs_up') return false;
      }
    }
    return true;
  };
  let placed = 0;
  while (placed < count && candidates.length > 0) {
    const pt = candidates.splice(randInt(state, 0, candidates.length - 1), 1)[0];
    if (!clearAround(pt.x, pt.y)) continue;
    const kind = pickDungeonContainerKind(() => nextRand(state), {
      depth: state.depth,
      biome: ctx.biome,
      profile: ctx.profile,
    });
    const spill = rollContainerSpillCount(() => nextRand(state));
    const loot: TobItem[] = [];
    for (let s = 0; s < spill; s++) {
      const tpl = pickWeightedItemTemplate(state, {
        depth: state.depth,
        biome: ctx.biome,
        landmarkId: ctx.landmarkId,
        mode: 'floor',
      });
      if (tpl) loot.push(createItemFromTemplate(state, tpl, pt.x, pt.y));
    }
    const i = idxOf(pt.x, pt.y);
    state.tiles[i] = { ...state.tiles[i], kind: 'furniture', feature: kind, liquid: null, container: { loot, opened: false } };
    occupied.add(i);
    placed++;
  }
  return placed;
}

export type HarvestFeature = 'witchwood_tree' | 'glowcap_patch' | 'brine_crust';

export const HARVEST_DEFS: Record<HarvestFeature, { label: string; ingredient: IngredientKind; line: string }> = {
  witchwood_tree: { label: 'Ripe Witchwood', ingredient: 'witchwood', line: 'You work a strip of ripe bark off the witchwood.' },
  glowcap_patch: { label: 'Glow-Cap Patch', ingredient: 'glowcap', line: 'You twist a fat glow-cap loose from its patch.' },
  brine_crust: { label: 'Brine Crust', ingredient: 'brine_salt', line: 'You crack a clean plate of salt off the crust.' },
};

export function getHarvest(tile: TileCell | undefined): (typeof HARVEST_DEFS)[HarvestFeature] | null {
  return tile?.kind === 'floor' && tile.feature ? HARVEST_DEFS[tile.feature as HarvestFeature] ?? null : null;
}

const BIOME_GROWTH: Partial<Record<string, HarvestFeature[]>> = {
  river: ['witchwood_tree'],
  bone_jungle: ['witchwood_tree', 'glowcap_patch'],
  banana_grove: ['witchwood_tree'],
  fungal_marshes: ['glowcap_patch'],
  salt_dunes: ['brine_crust'],
  salt_canyons: ['brine_crust'],
  brine_reef: ['brine_crust'],
  glass_steppe: ['brine_crust'],
  mountains: ['witchwood_tree'],
};

/** What a forager could turn up in this country; empty where nothing grows. */
export function getBiomeForage(biome: string): IngredientKind[] {
  return (BIOME_GROWTH[biome] ?? []).map((f) => HARVEST_DEFS[f].ingredient);
}

/** Scatters harvestable growth on bare open ground. */
function growWildPlants(
  state: TobGameState,
  floorCoords: Array<{ x: number; y: number }>,
  occupied: Set<number>,
  kinds: HarvestFeature[],
  count: number
): void {
  if (kinds.length === 0 || count <= 0) return;
  const spots = floorCoords.filter((pt) => {
    const i = idxOf(pt.x, pt.y);
    const t = state.tiles[i];
    return t.kind === 'floor' && !t.feature && !t.liquid && !t.isHiddenCache && !t.isBecomingNook && !t.isAscensionPylon && !occupied.has(i);
  });
  for (let k = 0; k < count && spots.length > 0; k++) {
    const pt = spots.splice(randInt(state, 0, spots.length - 1), 1)[0];
    const i = idxOf(pt.x, pt.y);
    state.tiles[i] = { ...state.tiles[i], feature: pickOne(state, kinds) };
  }
}

/**
 * Two rival bands already at war on this stratum (tobFeuds), set within sight of each other and well away
 * from the pilgrim's arrival. Hash-chosen: no RNG, so the rest of the zone is as it would have been.
 */
function placeFeud(state: TobGameState, spawn: { x: number; y: number }, occupied: Set<number>, forced?: FeudDef): void {
  const depth = getSpawnDepth(state);
  const fighters = (f: FactionId) =>
    ENEMY_TEMPLATES.filter(
      (t) => t.faction === f && !t.isBoss && t.aiRole !== 'turret' && !isChromePyramid(t) && depth >= t.minDepth && depth <= t.maxDepth
    );
  const feud = forced ?? pickFeud(state.seed, state.owX, state.owY, state.depth, (f) => fighters(f).length > 0);
  if (!feud) return;
  const roll = (salt: string) => feudRoll(state.seed, state.owX, state.owY, state.depth, salt);
  const reach = getReachableFloor(state, spawn, occupied).filter(
    (i) => Math.max(Math.abs((i % MAP_W) - spawn.x), Math.abs(Math.floor(i / MAP_W) - spawn.y)) >= 14
  );
  if (reach.length < 12) return;
  const at = (i: number) => ({ x: i % MAP_W, y: Math.floor(i / MAP_W) });
  const cheb = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
  // Two camps six to eight tiles apart with a clear line between them, so each side sees the other at once.
  let camps: [number, number] | null = null;
  const start = roll('camp') % reach.length;
  for (let n = 0; n < Math.min(80, reach.length) && !camps; n++) {
    const ia = reach[(start + n * 37) % reach.length];
    const a = at(ia);
    const ib = reach.find((j) => {
      const d = cheb(a, at(j));
      return d >= 6 && d <= 8 && hasTileLineOfSight(state.tiles, MAP_W, MAP_H, a.x, a.y, at(j).x, at(j).y, (t) => isOpaqueTile(t.kind));
    });
    if (ib !== undefined) camps = [ia, ib];
  }
  if (!camps) return;
  const key = `${state.owX},${state.owY},${state.depth}`;
  const free = new Set(reach.filter((i) => !occupied.has(i)));
  // The fighting has scattered whatever usually lives by the camps.
  const centres = camps.map(at);
  state.enemies = state.enemies.filter(
    (e) => e.isFollower || e.isMerchant || e.isLegendary || e.isBoss || e.isGuardian || centres.every((c) => cheb(c, e) > 5)
  );
  for (const [side, campIdx, rival, facing] of [
    ['a', camps[0], feud.b, centres[1]],
    ['b', camps[1], feud.a, centres[0]],
  ] as const) {
    const faction = side === 'a' ? feud.a : feud.b;
    const pool = fighters(faction);
    const c = at(campIdx);
    const spots = [...free]
      .filter((i) => cheb(c, at(i)) <= 2 && !state.enemies.some((e) => e.x === at(i).x && e.y === at(i).y))
      .sort((i, j) => cheb(c, at(i)) - cheb(c, at(j)) || i - j);
    const size = getFeudBandSize(state.seed, state.owX, state.owY, state.depth, side);
    for (let k = 0; k < Math.min(size, spots.length); k++) {
      const tpl = pool[roll(`member-${side}-${k}`) % pool.length];
      const p = at(spots[k]);
      const fighter = buildTemplateEnemy(state, tpl, p.x, p.y, Math.max(0, depth - tpl.minDepth));
      fighter.aiState = 'hunting';
      fighter.lastSeenPlayer = { x: facing.x, y: facing.y };
      fighter.feud = { rival, key, waiting: true };
      state.enemies.push(fighter);
      occupied.add(spots[k]);
      free.delete(spots[k]);
    }
  }
  // Told once the pilgrim has arrived (announceFeud), not in the middle of the descent.
  const first = state.enemies.find((e) => e.feud?.key === key);
  if (first?.feud) first.feud.heard = getFeudLine(feud, (f) => getFactionDisplayName(f, state.sultans));
}

/** buildTemplateEnemy with its small rolls (energy, drams) taken from the seed and place, so the run's RNG never moves. */
export function buildHashedEnemy(state: TobGameState, tpl: EnemyTemplate, i: number, depthScale: number): TobActor {
  const kept = state.rngState;
  state.rngState = feudRoll(state.seed, state.owX, state.owY, state.depth, `machine-${i}`);
  const m = buildTemplateEnemy(state, tpl, i % MAP_W, Math.floor(i / MAP_W), depthScale);
  state.rngState = kept;
  return m;
}

/** Free reachable floor at least `gap` tiles from the arrival, starting from a hashed place. No RNG. */
function pickHashedSpots(state: TobGameState, spawn: { x: number; y: number }, occupied: Set<number>, gap: number, salt: string, count: number): number[] {
  const reach = getReachableFloor(state, spawn, occupied).filter(
    (i) =>
      !occupied.has(i) &&
      state.tiles[i].kind === 'floor' &&
      !state.tiles[i].liquid &&
      !state.enemies.some((e) => idxOf(e.x, e.y) === i) &&
      Math.max(Math.abs((i % MAP_W) - spawn.x), Math.abs(Math.floor(i / MAP_W) - spawn.y)) >= gap
  );
  if (reach.length === 0) return [];
  const start = reach[feudRoll(state.seed, state.owX, state.owY, state.depth, salt) % reach.length];
  const from = (i: number) => Math.max(Math.abs((i % MAP_W) - (start % MAP_W)), Math.abs(Math.floor(i / MAP_W) - Math.floor(start / MAP_W)));
  const spots = [...reach].sort((a, b) => from(a) - from(b) || a - b).slice(0, count);
  for (const i of spots) occupied.add(i);
  return spots;
}

/** The Fugitive's eviction, on one new stratum in PURGE_ODDS: Eater machines already looking for them. */
function placePurgePatrol(state: TobGameState, spawn: { x: number; y: number }, occupied: Set<number>): void {
  if (!isEvicted(state)) return;
  const names = getPurgePatrol(state.seed, state.owX, state.owY, state.depth);
  const spots = pickHashedSpots(state, spawn, occupied, 12, 'purge-camp', names.length);
  spots.forEach((i, n) => {
    const tpl = ENEMY_TEMPLATES.find((t) => t.name === names[n]);
    if (!tpl) return;
    const m = buildHashedEnemy(state, tpl, i, Math.max(0, state.depth - tpl.minDepth));
    m.name = tpl.name === 'Salvage Automaton' ? PURGE_AUTOMATON_NAME : PURGE_DRONE_NAME;
    m.aiState = 'hunting';
    m.purge = 'new';
    state.enemies.push(m);
  });
}

/** Usurp: fresh surface ground has its machine sentries, at peace with the signatory. */
function placeSentries(state: TobGameState, spawn: { x: number; y: number }, occupied: Set<number>): void {
  if (state.sump?.verdict !== 'usurp') return;
  const tpl = ENEMY_TEMPLATES.find((t) => t.name === 'Cracked Survey Drone');
  if (!tpl) return;
  for (const i of pickHashedSpots(state, spawn, occupied, 6, 'sentry', SENTRIES_PER_ZONE)) {
    const m = buildHashedEnemy(state, tpl, i, 6);
    m.name = SENTRY_NAME;
    m.ledgerSworn = true;
    state.enemies.push(m);
  }
}

/** What the pilgrim hears of a feud on arriving: said once, after the arrival line. */
export function announceFeud(state: TobGameState): void {
  for (const e of state.enemies) {
    if (!e.feud?.heard) continue;
    pushLog(state, e.feud.heard, 'combat');
    e.feud = { ...e.feud, heard: undefined };
  }
}

// ============================================================================
// Phase 3.3: Water Ritual Exchange Economy & Seeded Legendaries
// ============================================================================
const LEGENDARY_PREFIXES = ['Khor-Vek', 'Sable-Eye', 'Ochre-Maw', 'Vesh', 'Tallow-King', 'Nadir', 'Ash-Tongue', 'Riven'];
const LEGENDARY_EPITHETS = ['the Salt-Sovereign', 'of the Deep Cistern', 'the Chrome-Bitten', 'Who Drinks Last', 'the Brine-Crowned'];

function maybePromoteLegendaryEnemy(state: TobGameState): void {
  if (nextRand(state) > 0.48) return;
  const candidates = state.enemies.filter((e) => !e.isMerchant && !e.isFollower && !e.isBoss && !e.isLegendary);
  if (candidates.length === 0) return;

  const target = pickOne(state, candidates);
  const allFactions = ALL_NON_PLAYER_FACTIONS;
  const otherFactions = allFactions.filter((f) => f !== target.faction);
  const loved = pickOne(state, otherFactions);
  const remaining = otherFactions.filter((f) => f !== loved);
  const hated = pickOne(state, remaining);

  const prefix = pickOne(state, LEGENDARY_PREFIXES);
  const epithet = pickOne(state, LEGENDARY_EPITHETS);
  target.isLegendary = true;
  target.name = `${prefix} ${epithet} (Legendary ${target.name})`;
  target.maxHp = Math.round(target.maxHp * 1.65) + 10;
  target.hp = target.maxHp;
  target.baseAV += 2;
  target.baseDV += 2;
  target.xpReward = Math.round(target.xpReward * 2.2);
  target.color = '#f0abfc';
  target.lovedBy = [loved];
  target.hatedBy = [hated];

  pushLog(
    state,
    `You sense a storied presence on this stratum: ${target.name} (Loved by ${FACTION_LABELS[loved]}, Hated by ${FACTION_LABELS[hated]}).`,
    'mutation'
  );
}
