/**
 * Caverns of Tob engine: saving, loading, checkpoints and cloud sync, and mending old saves.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { inferSpeciesProfile } from '../tobAnatomy';
import { type ActorCondition, syncLegacyConditionFlags } from '../tobBody';
import { hydrateBitLocker, settleModdedItem } from '../tobArtifacts';
import { seatFloatingGear, syncActorDynamicAnatomy } from '../tobBuilds';
import { PATROL_HATRED_THRESHOLD } from '../tobCrime';
import { isChromePyramid } from '../tobEndgame';
import { ALL_NON_PLAYER_FACTIONS, hydrateFactionRep } from '../tobFactions';
import { hydrateChronicle } from '../tobChronicle';
import { sanitizeItemNote } from '../tobItemMeta';
import { enrichSultanRecords, stampHistoricSitesOnOverworld } from '../tobHistory';
import {
  TOB_META_KEY,
  type TobCloudSyncResult,
  idbDeleteSave,
  idbReadSave,
  idbWriteSave,
  pullTobSaveFromSupabase,
  pushTobSaveKeepalive,
  pushTobSaveToSupabase,
} from '../tobStorage';
import { ACT3_STEP, SUMP_CHIME_TURNS } from '../tobSump';
import {
  type CompressedZoneRecord,
  compressZoneRecord,
  decompressZoneRecord,
  getSubScreenBiome,
  getSubScreenSeed,
  packBitArray,
  parseZoneCacheKey,
  unpackBitArray,
} from '../tobZones';
import type { BossId, CachedZone, OverworldBiome, TileCell, TobActor, TobGameState, TobItem, TobQuest } from './model';
import {
  LEGACY_MAP_H,
  LEGACY_MAP_W,
  MAP_H,
  MAP_W,
  type MapDims,
  bindMapDims,
  getMapDims,
  getZoneDims,
  hashSeed,
  owIdxOf,
  pushLog,
  withMapDims,
} from './core';
import { SPRAY_A_BRAIN_TEXT } from './itemTemplates';
import { applyClairvoyanceToFov, computeFov, firesCells, getStateFovRadius } from './stats';
import { type ZoneGenContext, addFarShore, buildZoneGenContext, generateStratumMap } from './worldgen';
import { generateSultanHistory, layerLaterDeeds } from './sultans';
import { migrateQuests } from './quests';
import { isCherub } from './bosses';
import { syncElectricalPool } from './chemistry';
import { REP_RULES } from './travel';
import { migrateLegacyFlasks } from './liquids';
import { ensureBecomingNook } from './implants';

// ============================================================================
// Persistent Save / Load (localStorage with Uint8Array serialization)
// ============================================================================
export const TOB_SAVE_KEY = 'caverns_of_tob_save_v1';

export interface TobSaveMeta {
  name: string;
  level: number;
  zoneName: string;
  turn: number;
  depth: number;
  savedAt: number;
  /** Who to draw beside Continue. Saves from before this have none until they are next written. */
  look?: Pick<TobActor, 'id' | 'name' | 'genotype' | 'calling' | 'caste'>;
}

export function buildBaseTilesForZone(
  seed: string,
  owX: number,
  owY: number,
  subX: number,
  subY: number,
  depth: number,
  biome: OverworldBiome,
  ctx?: ZoneGenContext,
  dims: MapDims = getZoneDims(depth)
): TileCell[] {
  const rng = { rngState: hashSeed(getSubScreenSeed(seed, owX, owY, subX, subY, depth)) };
  return withMapDims(MAP_W, MAP_H, () => generateStratumMap(rng, depth, biome, ctx, dims).tiles);
}

export function serializeTobPayload(state: TobGameState): { meta: TobSaveMeta; payload: Record<string, any> } {
  const now = Date.now();
  const meta: TobSaveMeta = {
    name: state.player.name,
    level: state.player.level,
    zoneName: state.zoneName,
    turn: state.turn,
    depth: state.depth,
    savedAt: now,
    look: {
      id: state.player.id, name: state.player.name, genotype: state.player.genotype,
      calling: state.player.calling, caste: state.player.caste,
    },
  };

  const compressedCache: Record<string, CompressedZoneRecord> = {};
  for (const [k, z] of Object.entries(state.zoneCache || {})) {
    const parsedCoords = parseZoneCacheKey(k);
    const owX = z.owX ?? parsedCoords?.owX ?? state.owX;
    const owY = z.owY ?? parsedCoords?.owY ?? state.owY;
    const subX = z.subX ?? parsedCoords?.subX ?? 1;
    const subY = z.subY ?? parsedCoords?.subY ?? 1;
    const depth = z.depth ?? parsedCoords?.depth ?? 0;
    const owTile = state.overworld[owIdxOf(owX, owY)];
    const biome = (z.biome ?? getSubScreenBiome(owTile?.biome || 'bone_jungle', subX, subY, owTile?.originBiome)) as OverworldBiome;
    const zDims = getMapDims(z);
    const baseTiles = buildBaseTilesForZone(
      state.seed,
      owX,
      owY,
      subX,
      subY,
      depth,
      biome,
      buildZoneGenContext(owTile, state.sultans, subX, subY),
      zDims
    );
    compressedCache[k] = compressZoneRecord(z, baseTiles, { owX, owY, subX, subY, depth, biome, mapW: zDims.w, mapH: zDims.h });
  }

  const payload = {
    version: 2,
    savedAt: now,
    meta,
    state: {
      ...state,
      visible: [],
      exploredB64: packBitArray(state.explored),
      exploredLen: state.explored.length,
      ...(() => {
        const d = getMapDims(state);
        return { mapW: d.w, mapH: d.h };
      })(),
      explored: [],
      zoneCacheCompressed: compressedCache,
      zoneCache: {},
      pendingAudio: [],
      recentPopups: [],
      recentShots: [],
      activeTradeNpcId: null,
      activeTalkNpcId: null,
      precog: undefined,
      openContainer: null,
    },
  };
  return { meta, payload };
}

/**
 * Item retunes since Post-Phase 23: items that something cheaper beat in every way. Each row is [field, old, new].
 * A saved copy takes the new value only for a field still at the old base value, so a mod that changed that
 * field (Phase 19 bakes mod stats into the item) keeps its own number, and running it twice changes nothing.
 */
export const ITEM_RETUNES: Array<{ name: string; kind: 'weapon' | 'armor'; fields: Array<[keyof TobItem, any, any]> }> = [
  {
    name: 'Brine-Salt Sabre',
    kind: 'weapon',
    fields: [
      ['hitBonus', 1, 3],
      ['description', 'Salt-crusted curved sabre forged along the Brine Reef.', 'Salt-crusted curved sabre forged along the Brine Reef. Light in the hand and quick to find a gap (+3 to hit).'],
    ],
  },
  {
    name: 'Coral Flensing Axe',
    kind: 'weapon',
    fields: [
      ['hitBonus', undefined, 2],
      ['weight', 6.5, 5.5],
      ['valueDrams', 74, 52],
      ['description', 'Serrated calcified coral cleaver built to sever chitin and hide.', 'Serrated calcified coral cleaver built to sever chitin and hide. Its hooked beard finds purchase (+2 to hit), and coral never rusts.'],
    ],
  },
  {
    name: 'Marrow Jaw-Axe',
    kind: 'weapon',
    fields: [
      ['weight', 6, 5],
      ['valueDrams', 72, 38],
    ],
  },
  {
    name: 'Obsidian Sun-Axe',
    kind: 'weapon',
    fields: [
      ['diceSides', 10, 12],
      ['maxPV', 11, 13],
      ['valueDrams', 145, 110],
      ['description', 'Heavy vitrified crescent axe capable of clean dismemberment.', 'Heavy vitrified crescent axe capable of clean dismemberment. Its glass edge keeps biting where steel turns (PV cap 13).'],
    ],
  },
  {
    name: 'Carbide Plate',
    kind: 'armor',
    fields: [
      ['weight', undefined, 10],
      ['description', 'Heavy layered carbide cuirass (+4 AV, -1 DV).', 'Layered carbide cuirass, thin-rolled and lighter than it looks (+4 AV, -1 DV).'],
    ],
  },
  {
    name: 'Flawless Crysteel Shardmail',
    kind: 'armor',
    fields: [
      ['av', 6, 7],
      ['description', 'Interlocking emerald crystal scales (+6 AV, -1 DV).', 'Interlocking emerald crystal scales (+7 AV, -1 DV).'],
    ],
  },
  // Pre-Phase 24: the last twelve items a cheaper one beat in every way, and the Anchor moved to the Floating slot.
  {
    name: 'Carbide Longsword',
    kind: 'weapon',
    fields: [
      ['dmgBonus', 1, 2],
      ['weight', undefined, 5.5],
      ['description', 'Folded carbide blade. Cleanly shears iron plate.', 'Folded carbide blade, broad and long in the tang. Cleanly shears iron plate and bites harder than a longblade.'],
    ],
  },
  {
    name: 'Electrobow',
    kind: 'weapon',
    fields: [
      ['maxPV', 9, 10],
      ['weight', undefined, 5],
      ['description', 'Arc-assisted compound bow ([X] Fire).', 'Arc-assisted compound bow on a light frame. The charged bolt keeps driving through plate ([X] Fire).'],
    ],
  },
  {
    name: 'Freezing Ray',
    kind: 'weapon',
    fields: [
      ['maxPV', 10, 12],
      ['description', 'Cryo-projector sidearm. Chills targets solid ([X] Fire).', 'Cryo-projector sidearm. Chills targets solid, and frozen plate cracks deeper (PV cap 12) ([X] Fire).'],
    ],
  },
  {
    name: 'Dune Carbine',
    kind: 'weapon',
    fields: [
      ['diceSides', 9, 10],
      ['maxPV', 10, 11],
      ['valueDrams', 92, 72],
      ['description', 'Short-barreled salt-sealed slug rifle built for caravan outriders.', 'Short-barreled salt-sealed slug rifle built for caravan outriders. Heavy slugs, a long reach into armour (PV cap 11).'],
    ],
  },
  {
    name: 'Snapjaw Visage',
    kind: 'armor',
    fields: [
      ['weight', undefined, 2],
      ['description', 'Crude hyena-snout helm. Grants +150 Snapjaw standing while worn.', 'Crude hyena-snout mask of hide and teeth, light on the brow. Grants +150 Snapjaw standing while worn.'],
    ],
  },
  {
    name: 'Ape-Fur Mantle',
    kind: 'armor',
    fields: [
      ['av', 1, 2],
      ['dv', 1, 0],
      ['description', 'Silverback pelt cloak. Grants +150 Ape & Baboon standing while worn.', 'Thick silverback pelt cloak that soaks a blow (+2 AV). Grants +150 Ape & Baboon standing while worn.'],
    ],
  },
  {
    name: 'Templar Tabard',
    kind: 'armor',
    fields: [
      ['egoBonus', undefined, 1],
      ['weight', undefined, 6],
      ['description', 'Burnished Putus-style surcoat. Grants +150 Chrome Templar standing while worn.', 'Burnished Putus-style surcoat whose sigils command a room (+1 Ego). Grants +150 Chrome Templar standing while worn.'],
    ],
  },
  {
    name: 'Automaton Chassis Shell',
    kind: 'armor',
    fields: [
      ['av', 2, 3],
      ['description', 'Salvaged servo-carapace emitting IFF beacons. Grants +150 Robot standing while worn.', 'Salvaged servo-carapace emitting IFF beacons, plated like a hull (+3 AV). Grants +150 Robot standing while worn.'],
    ],
  },
  {
    name: 'Crysteel Visored Helm',
    kind: 'armor',
    fields: [
      ['dv', 0, 1],
      ['description', 'Faceted emerald-steel helm balanced for unobstructed footwork.', 'Faceted emerald-steel helm balanced for unobstructed footwork; the visor widens your read of a feint (+1 DV).'],
    ],
  },
  {
    name: 'Crysteel Brigandine',
    kind: 'armor',
    fields: [
      ['weight', 12, 9],
      ['description', 'Overlapping crysteel scales sewn into reinforced canvas—solid defense with zero dodge drag.', 'Overlapping crysteel scales sewn into reinforced canvas—solid defense with zero dodge drag, and the lightest 5 AV coat there is.'],
    ],
  },
  {
    name: 'Crysteel Lamellar Cape',
    kind: 'armor',
    fields: [
      ['av', 2, 3],
      ['dv', 2, 1],
      ['description', 'Shimmering mantle woven with crysteel micro-plates that deflect flank strikes.', 'Shimmering mantle woven with crysteel micro-plates that turn flank strikes (+3 AV, +1 DV).'],
    ],
  },
  {
    name: 'Ontological Anchor',
    kind: 'armor',
    fields: [
      ['slot', 'arm', 'floating'],
      ['av', 1, 0],
      ['description', 'Dense lead-quartz bracer that pins you to baseline reality: immune to vortices and forced blinks, but suppresses your own astral powers.', 'Dense lead-quartz plumb that floats at your shoulder and pins you to baseline reality: immune to vortices and forced blinks, but suppresses your own astral powers. Worn in the Floating slot, so it leaves your arms free.'],
    ],
  },
];

/** Brings a saved copy of a retuned item up to its template, field by field (see ITEM_RETUNES). */
export function retuneSavedItem<T extends { name?: string; kind?: string }>(it: T): T {
  // Quirk batch 8: Spray-a-Brain no longer makes followers; old canisters say what they do now.
  if ((it as any)?.isSprayABrain && (it as any).description !== SPRAY_A_BRAIN_TEXT) return { ...it, description: SPRAY_A_BRAIN_TEXT } as T;
  if (!it || (it.kind !== 'weapon' && it.kind !== 'armor')) return it;
  const name = it.name ?? '';
  const row = ITEM_RETUNES.find((r) => r.kind === it.kind && (name === r.name || name.endsWith(` ${r.name}`)));
  if (!row) return it;
  let next: any = it;
  for (const [field, oldVal, newVal] of row.fields) {
    const cur = (next as any)[field];
    const atOld = oldVal === undefined ? cur == null : cur === oldVal;
    if (!atOld) continue;
    if (next === it) next = { ...it };
    next[field] = newVal;
  }
  return next;
}

export function hydrateTobPayload(parsed: any): TobGameState | null {
  if (!parsed || !parsed.state) return null;
  const s = parsed.state;
  // Phase 24A: bind the saved map's own size first (saves from before it were all 40x25).
  const liveDims = getMapDims(s);
  s.mapW = liveDims.w;
  s.mapH = liveDims.h;
  bindMapDims(liveDims.w, liveDims.h);
  // Two blades once shared the name Vibrokhopesh; the one that never vibrated is the Resonant Khopesh.
  const rename = (it: any) =>
    it.kind === 'weapon' && !it.isVibro && /(^|\s)Vibrokhopesh$/.test(it.name ?? '') ? { ...it, name: it.name.replace('Vibrokhopesh', 'Resonant Khopesh') } : it;
  const settle = (it: any) => {
    if (!it) return it;
    const base = settleModdedItem(retuneSavedItem(rename(it)), firesCells(it));
    return typeof base.note === 'string' ? { ...base, note: sanitizeItemNote(base.note) } : base;
  };
  // Phase 23 containers keep their loot in the tile, so it is settled like ground items.
  const settleTiles = (tiles: any) =>
    Array.isArray(tiles)
      ? tiles.map((t: any) => (t?.container?.loot?.length ? { ...t, container: { ...t.container, loot: t.container.loot.map(settle) } } : t))
      : tiles;
  const settleZone = (z: any) => ({ ...z, tiles: settleTiles(z.tiles), groundItems: (z.groundItems || []).map(settle) });
  // Bodies saved before the Floating slot get one, and an Anchor worn on an arm moves into it (or the pack).
  const seatActor = (a: any) =>
    seatFloatingGear(
      (a.bodyParts || []).map((bp: any) => (bp.equipped ? { ...bp, equipped: settle(bp.equipped) } : bp)),
      (a.inventory || []).map(settle)
    );
  // The Chrome Pyramid's salvo once struck at 3d8 PV 16/22, eight or nine times a blow; saved ones catch up.
  const retunePyramid = (a: any, parts: any[]) =>
    isChromePyramid(a)
      ? parts.map((bp: any) =>
          bp.equipped && bp.equipped.basePV === 16 && /Swarm Rack/i.test(bp.equipped.name ?? '')
            ? { ...bp, equipped: { ...bp.equipped, diceCount: 2, diceSides: 8, basePV: 10, maxPV: 13 } }
            : bp
        )
      : parts;
  const hydrateActor = (a: any) => ({
    ...a,
    ...(({ parts, inventory }) => ({ bodyParts: retunePyramid(a, parts), inventory }))(seatActor(a)),
    shopStock: a.shopStock?.map(settle),
    // Holograms and woken walls were once saved without these, and a turn taken without them is lost or fatal.
    // The Cherub's everyday halberd once struck at PV 13/17; its burst is now the telegraphed Reaping.
    naturalWeapon:
      isCherub(a) && a.naturalWeapon?.name === 'sultanic halberd' && a.naturalWeapon.basePV === 13
        ? { ...a.naturalWeapon, basePV: 9, maxPV: 12 }
        : a.naturalWeapon ?? { name: 'heavy slam', diceCount: 1, diceSides: 6, basePV: 5, maxPV: 7 },
    aiRole: a.name === 'Hologram Decoy' ? 'decoy' : a.aiRole,
    quickness: a.quickness ?? a.speed ?? 100,
    energy: typeof a.energy === 'number' ? a.energy : 0,
    baseAV: a.baseAV ?? 0,
    baseDV: a.baseDV ?? 4,
    bleedTurns: a.bleedTurns ?? 0,
    abilities: a.abilities ?? [],
    temp: typeof a.temp === 'number' ? a.temp : 25,
    burnTurns: a.burnTurns ?? 0,
    freezeTurns: a.freezeTurns ?? 0,
    poisonTurns: a.poisonTurns ?? 0,
    glotrot: Boolean(a.glotrot),
    glowcrust: Boolean(a.glowcrust),
    bits: a.bits ?? 0,
    bitLocker: hydrateBitLocker(a.bitLocker),
    licenseTier: typeof a.licenseTier === 'number' ? a.licenseTier : 4,
    learnedBlueprints: Array.isArray(a.learnedBlueprints) ? a.learnedBlueprints : [],
    ...(a.isBoss && !a.bossId ? { bossId: 'cherub' as BossId } : {}),
  });
  s.player = hydrateActor(s.player);
  // Saves from before the retinue stopped doubling hold the same follower many times over: keep one of each.
  const oneEach = (list: TobActor[]): TobActor[] => {
    const seen = new Set<string>();
    return list.filter((a) => !a.isFollower || (!seen.has(a.id) && Boolean(seen.add(a.id))));
  };
  s.enemies = oneEach((s.enemies || []).map(hydrateActor));
  s.retinue = oneEach((s.retinue || []).map(hydrateActor));
  s.groundItems = (s.groundItems || []).map(settle);
  s.tiles = settleTiles(s.tiles);
  s.chronicle = hydrateChronicle(s.chronicle);
  s.subX = typeof s.subX === 'number' ? s.subX : 1;
  s.subY = typeof s.subY === 'number' ? s.subY : 1;
  if (!Array.isArray(s.sultans) || s.sultans.length === 0) {
    const hRng = { rngState: hashSeed(`${s.seed || 'tob'}:sultans`) };
    s.sultans = generateSultanHistory(hRng);
  } else if (!s.sultans[0]?.historicSiteName) {
    const hRng = { rngState: hashSeed(`${s.seed || 'tob'}:sultans-v63`) };
    s.sultans = enrichSultanRecords(s.sultans, hRng);
  }
  if (Array.isArray(s.overworld) && s.overworld.length > 0) {
    // Saves from before the far shore hold forty columns; the land beyond is worked out from the seed.
    s.overworld = addFarShore(s.overworld, s.seed);
    stampHistoricSitesOnOverworld(s.overworld, s.sultans, owIdxOf);
  }
  layerLaterDeeds(s);
  // Act III: a Weir or Flood run saved before its branch existed hears the news an hour after it loads.
  if ((s.pylonEnding === 'weir' || s.pylonEnding === 'flood' || s.pylonEnding === 'breach') && !s.sump) s.sump = { chimeAt: (s.turn ?? 1) + SUMP_CHIME_TURNS };
  // Act III step 3 added steps after the descent.
  if (Array.isArray(s.quests)) s.quests = s.quests.map((q: TobQuest) => (q.kind === 'act3' && q.targetCount < ACT3_STEP.DONE ? { ...q, targetCount: ACT3_STEP.DONE } : q));
  if (!Array.isArray(s.quests)) s.quests = [];
  if (Array.isArray(s.overworld)) migrateQuests(s);
  if (!Array.isArray(s.discoveredLoreIds)) {
    s.discoveredLoreIds = [];
  }
  s.factionRep = hydrateFactionRep(s.factionRep, s.playMode || 'classic');
  if (s.repRules !== REP_RULES) {
    // Before Phase 17 every kill cost 25 standing. Forgive what that piled up, but not an Oathbreaker.
    if (!s.player.oathbreaker) {
      for (const f of ALL_NON_PLAYER_FACTIONS) s.factionRep[f] = Math.max(s.factionRep[f], PATROL_HATRED_THRESHOLD + 10);
    }
    s.repRules = REP_RULES;
  }
  if (!s.player.ammoPool) {
    const legacy = Math.max(10, s.player.ammo || 12);
    s.player.ammoPool = { arrow: legacy, slug: legacy, cell: 8 };
    s.player.ammo = s.player.ammoPool.arrow + s.player.ammoPool.slug + s.player.ammoPool.cell;
  }
  if (s.player.skillPoints === undefined) {
    s.player.skillPoints = Math.max(1, s.player.level || 1);
  }
  if (!Array.isArray(s.player.skills)) {
    s.player.skills = [];
  }
  if (!s.player.stance) {
    s.player.stance = 'dueling';
  }
  if (!s.player.flasks) {
    s.player.flasks = { water: 0, oil: 4, acid: 2, blood: 0 };
  }
  // Phase 13.2: loose flask drams and consumable exotic phials become real vessels.
  migrateLegacyFlasks(s);
  if (!s.player.genotype) {
    s.player.genotype = inferSpeciesProfile(s.player.name, s.player.faction).genotype;
  }
  if (!s.player.conditions) {
    const migrated: ActorCondition[] = [];
    if (s.player.glotrot) migrated.push({ id: 'glotrot', stage: 'active', startedTurn: s.turn });
    if (s.player.glowcrust) migrated.push({ id: 'glowcrust', stage: 'active', startedTurn: s.turn });
    if (migrated.length > 0) {
      s.player.conditions = migrated;
      syncLegacyConditionFlags(s.player);
    }
  }
  if (s.player.lastAteTurn === undefined) {
    s.player.lastAteTurn = s.turn;
  }
  if (!Array.isArray(s.player.installedCybernetics)) {
    s.player.installedCybernetics = s.player.cybernetic ? [s.player.cybernetic] : [];
  }
  if (s.player.mutationPoints === undefined) {
    s.player.mutationPoints = s.player.genotype === 'mutant' ? Math.max(1, s.player.level || 1) : 0;
  }
  if (!s.player.mutationRanks) {
    s.player.mutationRanks = {};
    for (const m of s.player.mutations) s.player.mutationRanks[m] = 1;
  }
  syncElectricalPool(s.player);
  ensureBecomingNook(s);
  syncActorDynamicAnatomy(s.player);

  const restoredCache: Record<string, CachedZone> = {};
  if (s.zoneCacheCompressed && typeof s.zoneCacheCompressed === 'object') {
    for (const [k, rec] of Object.entries<CompressedZoneRecord>(s.zoneCacheCompressed)) {
      const owTile = Array.isArray(s.overworld) ? s.overworld[owIdxOf(rec.owX, rec.owY)] : undefined;
      const baseTiles = buildBaseTilesForZone(
        s.seed,
        rec.owX,
        rec.owY,
        rec.subX,
        rec.subY,
        rec.depth,
        (rec.biome || 'bone_jungle') as OverworldBiome,
        buildZoneGenContext(owTile, s.sultans, rec.subX, rec.subY),
        rec.mapW && rec.mapH ? { w: rec.mapW, h: rec.mapH } : { w: LEGACY_MAP_W, h: LEGACY_MAP_H }
      );
      const decompressed = decompressZoneRecord(rec, baseTiles);
      const recDims = getMapDims({ mapW: rec.mapW, mapH: rec.mapH, tiles: baseTiles });
      restoredCache[k] = {
        ...settleZone(decompressed),
        mapW: recDims.w,
        mapH: recDims.h,
        biome: decompressed.biome as OverworldBiome,
        enemies: (decompressed.enemies || []).map(hydrateActor),
      };
    }
  } else if (s.zoneCache && typeof s.zoneCache === 'object') {
    for (const [k, z] of Object.entries<any>(s.zoneCache)) {
      const zDims = getMapDims(z);
      restoredCache[k] = {
        ...settleZone(z),
        mapW: zDims.w,
        mapH: zDims.h,
        explored: new Uint8Array(z.explored || []),
        enemies: (z.enemies || []).map(hydrateActor),
      };
    }
  }

  const explored =
    typeof s.exploredB64 === 'string' && s.exploredB64.length > 0
      ? unpackBitArray(s.exploredB64, s.exploredLen || MAP_W * MAP_H)
      : new Uint8Array(s.explored || MAP_W * MAP_H);
  const visible = new Uint8Array(MAP_W * MAP_H);

  const hydrated: TobGameState = {
    ...s,
    visible,
    explored,
    zoneCache: restoredCache,
    pendingAudio: [],
    recentPopups: [],
    activeTradeNpcId: null,
    activeTalkNpcId: null,
    openContainer: null,
  };
  if (hydrated.viewMode === 'local' && hydrated.tiles?.length === MAP_W * MAP_H) {
    computeFov(
      hydrated.tiles,
      hydrated.player.x,
      hydrated.player.y,
      getStateFovRadius(hydrated),
      hydrated.visible,
      hydrated.explored
    );
    applyClairvoyanceToFov(hydrated);
  }
  return hydrated;
}

/** Saves the run; with `checkpoint`, the same payload also becomes the roleplay checkpoint (one serialize). */
export function saveTobGame(state: TobGameState, checkpoint = false): void {
  if (typeof window === 'undefined' || state.gameOver || state.precog) return;
  try {
    const { meta, payload } = serializeTobPayload(state);
    // Keep lightweight meta in localStorage for instant title-screen detection
    window.localStorage.setItem(TOB_META_KEY, JSON.stringify(meta));
    // Hot async write to IndexedDB (no 5MB localStorage wall, delta-compressed)
    void idbWriteSave('active', payload);
    if (checkpoint) writeTobCheckpointPayload(meta, payload);
  } catch {}
}

export async function loadTobGameAsync(): Promise<TobGameState | null> {
  if (typeof window === 'undefined') return null;
  try {
    const idbPayload = await idbReadSave('active');
    if (idbPayload) {
      const hydrated = hydrateTobPayload(idbPayload);
      if (hydrated) return hydrated;
    }
  } catch {}
  return loadTobGame();
}

export async function syncTobSaveToCloud(handle: string, state: TobGameState): Promise<TobCloudSyncResult> {
  const { meta, payload } = serializeTobPayload(state);
  return pushTobSaveToSupabase(handle, meta, payload);
}

export function syncTobSaveOnExit(handle: string, state: TobGameState): void {
  if (state.gameOver) return;
  const { meta, payload } = serializeTobPayload(state);
  pushTobSaveKeepalive(handle, meta, payload);
}

export async function loadTobSaveFromCloud(
  handle: string
): Promise<{ ok: boolean; message: string; state?: TobGameState; meta?: TobSaveMeta }> {
  const res = await pullTobSaveFromSupabase(handle);
  if (!res.ok || !res.payload) {
    return { ok: false, message: res.message };
  }
  const hydrated = hydrateTobPayload(res.payload);
  if (!hydrated) {
    return { ok: false, message: 'Cloud save payload could not be hydrated.' };
  }
  saveTobGame(hydrated);
  return {
    ok: true,
    message: res.message,
    state: hydrated,
    meta: res.payload.meta,
  };
}

export async function syncTobSaveFromCloudIfNewer(
  handle: string,
  localSavedAt: number
): Promise<{ updated: boolean; message: string; meta?: TobSaveMeta }> {
  const res = await pullTobSaveFromSupabase(handle);
  if (!res.ok || !res.payload) {
    return { updated: false, message: res.message };
  }
  const cloudSavedAt = Number(res.payload.meta?.savedAt ?? res.savedAt ?? 0);
  if (cloudSavedAt <= localSavedAt) {
    return { updated: false, message: 'Local save is already up to date.' };
  }
  const hydrated = hydrateTobPayload(res.payload);
  if (!hydrated) {
    return { updated: false, message: 'Cloud save payload could not be hydrated.' };
  }
  saveTobGame(hydrated);
  return {
    updated: true,
    message: `Auto-synced newer cloud save (T:${hydrated.turn}).`,
    meta: res.payload.meta,
  };
}

/** The localStorage copy: saves from before IndexedDB, and roleplay checkpoints. Upgraded like any other save. */
export function loadTobGame(): TobGameState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(TOB_SAVE_KEY);
    return raw ? hydrateTobPayload(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function getTobSaveMeta(): TobSaveMeta | null {
  if (typeof window === 'undefined') return null;
  try {
    const metaRaw = window.localStorage.getItem(TOB_META_KEY);
    if (metaRaw) {
      const m = JSON.parse(metaRaw);
      if (m && m.name && typeof m.level === 'number') return m as TobSaveMeta;
    }
    const raw = window.localStorage.getItem(TOB_SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.state?.player) return null;
    return {
      name: parsed.state.player.name,
      level: parsed.state.player.level,
      zoneName: parsed.state.zoneName,
      turn: parsed.state.turn,
      depth: parsed.state.depth,
      savedAt: parsed.savedAt || Date.now(),
    };
  } catch {
    return null;
  }
}

export function clearTobSave(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(TOB_SAVE_KEY);
    window.localStorage.removeItem(TOB_META_KEY);
    void idbDeleteSave('active');
  } catch {}
}

// ============================================================================
// Phase 3.1: Roleplay Checkpoints, Chimera Limbs & Unstable Genome Helpers
// ============================================================================
export const TOB_CHECKPOINT_KEY = 'caverns_of_tob_checkpoint_v1';

/**
 * Roleplay checkpoints live in IndexedDB, delta-compressed like the main save (`serializeTobPayload`). They
 * used to be raw JSON in localStorage, which overflowed its 5 MB after about 23 cached 64x40 zones; every
 * later write failed silently and reloading brought back a far older run. A small marker stays in
 * localStorage so the death screen can ask synchronously whether a checkpoint exists.
 */
export const TOB_CHECKPOINT_META_KEY = 'caverns_of_tob_checkpoint_meta_v2';
const TOB_CHECKPOINT_SLOT = 'checkpoint';

function writeTobCheckpointPayload(meta: TobSaveMeta, payload: Record<string, any>): void {
  window.localStorage.setItem(TOB_CHECKPOINT_META_KEY, JSON.stringify(meta));
  void idbWriteSave(TOB_CHECKPOINT_SLOT, payload);
  // The old raw checkpoint only eats the quota the main save's meta needs.
  window.localStorage.removeItem(TOB_CHECKPOINT_KEY);
}

export function saveTobCheckpoint(state: TobGameState): void {
  if (typeof window === 'undefined' || state.gameOver || state.precog) return;
  try {
    const { meta, payload } = serializeTobPayload(state);
    writeTobCheckpointPayload(meta, payload);
  } catch {}
}

export function hasTobCheckpoint(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return Boolean(window.localStorage.getItem(TOB_CHECKPOINT_META_KEY) || window.localStorage.getItem(TOB_CHECKPOINT_KEY));
  } catch {
    return false;
  }
}

export function clearTobCheckpoint(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(TOB_CHECKPOINT_META_KEY);
    window.localStorage.removeItem(TOB_CHECKPOINT_KEY);
    void idbDeleteSave(TOB_CHECKPOINT_SLOT);
  } catch {}
}

/** The checkpoint, read from IndexedDB, or from the old localStorage copy for runs saved before. */
export async function loadTobCheckpoint(): Promise<TobGameState | null> {
  if (typeof window === 'undefined') return null;
  let loaded: TobGameState | null = null;
  try {
    const stored = await idbReadSave(TOB_CHECKPOINT_SLOT);
    if (stored) loaded = hydrateTobPayload(stored);
  } catch {}
  if (!loaded) {
    try {
      const raw = window.localStorage.getItem(TOB_CHECKPOINT_KEY);
      if (raw) loaded = hydrateTobPayload(JSON.parse(raw));
    } catch {}
  }
  if (loaded) {
    loaded.gameOver = false;
    loaded.deathCause = null;
    loaded.deathProvenance = null;
    loaded.player.hp = Math.max(1, loaded.player.maxHp);
    pushLog(loaded, 'Roleplay Checkpoint restored. Time rewinds to your last safe settlement.', 'water');
  }
  return loaded;
}
