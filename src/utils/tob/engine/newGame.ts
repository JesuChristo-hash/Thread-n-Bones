/**
 * Caverns of Tob engine: createInitialTobState: a new run from a seed and a build.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { FRONTIER_BONUS_PACK, STARTING_PACK_DEFS, type StartingRoleId } from '../tobBuilds';
import { type FactionId, buildInitialFactionRep } from '../tobFactions';
import { FUGITIVE_ARRIVAL, FUGITIVE_START_REP, UNINDEXED_SHARD } from '../tobFugitive';
import { buildHoardItem } from '../tobHoard';
import { generateProceduralCodex } from '../tobLore';
import { stampHistoricSitesOnOverworld } from '../tobHistory';
import { getSubScreenSeed } from '../tobZones';
import type {
  ActiveAbilityState,
  AmmoKind,
  Attributes,
  CallingId,
  CasteId,
  CharacterBuildConfig,
  DefectId,
  Morphotype,
  MutationId,
  PlayMode,
  SkillId,
  StartingVillageId,
  TobActor,
  TobGameState,
  TobItem,
} from './model';
import { LEGACY_OW_W, OW_H, attrMod, hashSeed, nextRand, owIdxOf, pickOne, pushLog } from './core';
import { MUTATION_DEFS, grantSkill } from './defs';
import { ITEM_TEMPLATES } from './itemTemplates';
import { DEFAULT_KNOWN_TINKER_RECIPES, buildBodyParts, computeFov, getPlayerFovRadius } from './stats';
import { createItemFromTemplate } from './items';
import { populateStratum } from './population';
import { buildZoneGenContext, generateOverworld, generateStratumMap } from './worldgen';
import {
  CALLING_DEFS,
  CASTE_DEFS,
  CHARGEN_ATTR_KEYS,
  DEFAULT_BUILD,
  MORPHOTYPE_DEFS,
  PLAY_MODE_DEFS,
  getDailyTobSeed,
} from './chargen';
import { generateSultanHistory, layerLaterDeeds } from './sultans';
import { createMainQuest } from './quests';
import { offerFirstErrand } from './errand';
import { REP_RULES } from './travel';
import { makeVesselItem } from './liquids';
import { createBrinefatLamp } from './merchants';

export function createInitialTobState(
  seed?: string,
  build: CharacterBuildConfig = DEFAULT_BUILD
): TobGameState {
  const playMode: PlayMode = build.playMode ?? 'classic';
  const actualSeed =
    playMode === 'daily'
      ? getDailyTobSeed()
      : build.customSeed?.trim() || seed || `TOB-${Date.now().toString(36).toUpperCase()}`;
  const rng = { rngState: hashSeed(actualSeed) };
  const overworld = generateOverworld(rng, actualSeed);

  const village: StartingVillageId = build.startingVillage ?? 'oakhaven';
  let owX = 18;
  let owY = 12;
  if (village === 'salt_well') {
    owX = 7;
    owY = 17;
  } else if (village === 'spindle_bazaar') {
    owX = 31;
    owY = 6;
  } else if (village === 'random_frontier') {
    const frontierTown = overworld.find((t) => t.settlementId === 'frontier_village' && t.x < LEGACY_OW_W);
    if (frontierTown) {
      owX = frontierTown.x;
      owY = frontierTown.y;
    } else {
      const frontierCandidates: Array<{ x: number; y: number }> = [];
      for (let y = 2; y < OW_H - 2; y++) {
        for (let x = 2; x < LEGACY_OW_W - 2; x++) {
          const t = overworld[owIdxOf(x, y)];
          if (t.biome === 'salt_dunes' || t.biome === 'fungal_marshes' || t.biome === 'kiln_ruins') {
            frontierCandidates.push({ x, y });
          }
        }
      }
      if (frontierCandidates.length > 0) {
        const pick = pickOne(rng, frontierCandidates);
        owX = pick.x;
        owY = pick.y;
      }
    }
  }

  for (const t of overworld) {
    if (Math.hypot(t.x - owX, t.y - owY) <= 2.2) t.visited = true;
  }

  const startTile = overworld[owIdxOf(owX, owY)];
  const depth = 0;
  const startZoneRng = { rngState: hashSeed(getSubScreenSeed(actualSeed, owX, owY, 1, 1, depth)) };
  const map = generateStratumMap(
    startZoneRng,
    depth,
    startTile.biome,
    buildZoneGenContext(startTile, undefined, 1, 1)
  );

  const idGen = { nextId: 1 };
  const isTrueKin = build.genotype === 'truekin';
  const morphotype: Morphotype = isTrueKin ? 'standard' : build.morphotype ?? 'standard';
  const calling: CallingId | undefined = isTrueKin ? undefined : build.calling ?? 'warden';
  const caste: CasteId | undefined = isTrueKin ? build.caste ?? 'praetorian' : undefined;
  const defects: DefectId[] = isTrueKin ? [] : [...(build.defects ?? [])].slice(0, 1);
  const unstableGenome = isTrueKin ? 0 : Math.max(0, Math.min(3, build.unstableGenome ?? 0));

  const rawMutations = isTrueKin ? [] : [...build.mutations];
  const mutations = rawMutations.filter((m) => {
    const def = MUTATION_DEFS[m];
    if (!def) return false;
    if (morphotype === 'chimera' && def.category !== 'physical') return false;
    if (morphotype === 'esper' && def.category !== 'mental') return false;
    return true;
  });
  const cybernetic = isTrueKin ? build.cybernetic || 'night_vision' : null;

  const fallbackAttrs: Attributes = isTrueKin
    ? { str: 20, agi: 20, tou: 20, int: 18, wil: 18, ego: 18 }
    : { str: 18, agi: 18, tou: 18, int: 16, wil: 16, ego: 18 };
  const baseAttrs: Attributes = build.attrs ? { ...build.attrs } : { ...fallbackAttrs };
  const roleBonuses = isTrueKin
    ? CASTE_DEFS[caste!].attrBonuses
    : CALLING_DEFS[calling!].attrBonuses;
  for (const k of CHARGEN_ATTR_KEYS) {
    baseAttrs[k] += roleBonuses[k] ?? 0;
  }
  if (morphotype === 'esper') {
    baseAttrs.ego += 2;
  }

  const findTpl = (name: string) => ITEM_TEMPLATES.find((t) => t.name === name)!;
  const bodyParts = buildBodyParts(mutations, cybernetic ? [cybernetic] : []);
  const rHand = bodyParts.find((bp) => bp.id === 'r_hand');
  const lHand = bodyParts.find((bp) => bp.id === 'l_hand');
  const torso = bodyParts.find((bp) => bp.id === 'body');
  const feet = bodyParts.find((bp) => bp.id === 'feet');
  const missileSlot = bodyParts.find((bp) => bp.id === 'missile');

  const inventory: TobItem[] = [];
  let hasStarterCodex = false;

  let startingBits = 0;
  let startingWater = 48;
  const ammoPool: Record<AmmoKind, number> = { arrow: 0, slug: 0, cell: 0 };

  // Calling / Caste tailored starting gear & unlocked skill
  const roleId: StartingRoleId = isTrueKin ? caste! : calling!;
  if (roleId === 'marauder') {
    if (rHand) rHand.equipped = createItemFromTemplate(idGen, findTpl('Folded Carbide Battleaxe'));
    if (torso) torso.equipped = createItemFromTemplate(idGen, findTpl('Salt-Cured Leather'));
    if (missileSlot) missileSlot.equipped = createItemFromTemplate(idGen, findTpl('Short Bow'));
    ammoPool.arrow += 18;
  } else if (roleId === 'gunslinger') {
    if (rHand) rHand.equipped = createItemFromTemplate(idGen, findTpl('Bronze Dagger'));
    if (torso) torso.equipped = createItemFromTemplate(idGen, findTpl('Salt-Cured Leather'));
    if (missileSlot) missileSlot.equipped = createItemFromTemplate(idGen, findTpl('Issachar Rifle'));
    ammoPool.slug += 16;
  } else if (roleId === 'warden') {
    if (rHand) rHand.equipped = createItemFromTemplate(idGen, findTpl('Carbide Longblade'));
    if (lHand) lHand.equipped = createItemFromTemplate(idGen, findTpl('Buckler of Ribs'));
    if (torso) torso.equipped = createItemFromTemplate(idGen, findTpl('Chitin Carapace'));
    if (missileSlot) missileSlot.equipped = createItemFromTemplate(idGen, findTpl('Short Bow'));
    ammoPool.arrow += 18;
  } else if (roleId === 'pilgrim') {
    if (rHand) rHand.equipped = createItemFromTemplate(idGen, findTpl('Iron Cudgel'));
    if (torso) torso.equipped = createItemFromTemplate(idGen, findTpl('Salt-Cured Leather'));
    if (missileSlot) missileSlot.equipped = createItemFromTemplate(idGen, findTpl('Short Bow'));
    ammoPool.arrow += 16;
  } else if (roleId === 'tinker') {
    if (rHand) rHand.equipped = createItemFromTemplate(idGen, findTpl('Iron Short Sword'));
    if (torso) torso.equipped = createItemFromTemplate(idGen, findTpl('Salt-Cured Leather'));
    if (missileSlot) missileSlot.equipped = createItemFromTemplate(idGen, findTpl('Laser Pistol'));
    ammoPool.cell += 8;
    startingBits = 6;
  } else if (roleId === 'nomad') {
    if (rHand) rHand.equipped = createItemFromTemplate(idGen, findTpl('Bone Cleaver'));
    if (torso) torso.equipped = createItemFromTemplate(idGen, findTpl('Salt-Cured Leather'));
    if (feet) feet.equipped = createItemFromTemplate(idGen, findTpl('Stalker Wraps'));
    if (missileSlot) missileSlot.equipped = createItemFromTemplate(idGen, findTpl('Short Bow'));
    ammoPool.arrow += 20;
    startingWater += 24;
  } else if (roleId === 'apothecary') {
    if (rHand) rHand.equipped = createItemFromTemplate(idGen, findTpl('Bronze Dagger'));
    if (torso) torso.equipped = createItemFromTemplate(idGen, findTpl('Salt-Cured Leather'));
    if (missileSlot) missileSlot.equipped = createItemFromTemplate(idGen, findTpl('Short Bow'));
    ammoPool.arrow += 14;
  } else if (roleId === 'hydrarch') {
    if (rHand) rHand.equipped = createItemFromTemplate(idGen, findTpl('Iron Cudgel'));
    if (torso) torso.equipped = createItemFromTemplate(idGen, findTpl('Salt-Cured Leather'));
    if (missileSlot) missileSlot.equipped = createItemFromTemplate(idGen, findTpl('Issachar Rifle'));
    ammoPool.slug += 12;
    startingWater += 30;
  } else if (roleId === 'praetorian') {
    if (rHand) rHand.equipped = createItemFromTemplate(idGen, findTpl('Carbide Longblade'));
    if (lHand) lHand.equipped = createItemFromTemplate(idGen, findTpl('Buckler of Ribs'));
    if (torso) torso.equipped = createItemFromTemplate(idGen, findTpl('Carbide Plate'));
    if (missileSlot) missileSlot.equipped = createItemFromTemplate(idGen, findTpl('Issachar Rifle'));
    ammoPool.slug += 12;
  } else if (roleId === 'artifex') {
    if (rHand) rHand.equipped = createItemFromTemplate(idGen, findTpl('Iron Short Sword'));
    if (torso) torso.equipped = createItemFromTemplate(idGen, findTpl('Salt-Cured Leather'));
    if (missileSlot) missileSlot.equipped = createItemFromTemplate(idGen, findTpl('Laser Pistol'));
    ammoPool.cell += 10;
    startingBits = 8;
  } else if (roleId === 'syzygyrior') {
    if (rHand) rHand.equipped = createItemFromTemplate(idGen, findTpl('Iron Short Sword'));
    if (lHand) lHand.equipped = createItemFromTemplate(idGen, findTpl('Iron Short Sword'));
    if (torso) torso.equipped = createItemFromTemplate(idGen, findTpl('Salt-Cured Leather'));
    if (feet) feet.equipped = createItemFromTemplate(idGen, findTpl('Stalker Wraps'));
    if (missileSlot) missileSlot.equipped = createItemFromTemplate(idGen, findTpl('Short Bow'));
    ammoPool.arrow += 16;
  } else if (roleId === 'consul') {
    if (rHand) rHand.equipped = createItemFromTemplate(idGen, findTpl('Carbide Longblade'));
    if (torso) torso.equipped = createItemFromTemplate(idGen, findTpl('Salt-Cured Leather'));
    if (missileSlot) missileSlot.equipped = createItemFromTemplate(idGen, findTpl('Short Bow'));
    ammoPool.arrow += 16;
    startingWater += 20;
  } else {
    if (rHand) rHand.equipped = createItemFromTemplate(idGen, findTpl('Bone Cleaver'));
    if (torso) torso.equipped = createItemFromTemplate(idGen, findTpl('Salt-Cured Leather'));
    if (missileSlot) missileSlot.equipped = createItemFromTemplate(idGen, findTpl('Short Bow'));
  }

  // Materialize declarative starting pack (zero live RNG; Warden uses exactly 4 pack items to preserve invariance).
  const packEntries = [
    ...(STARTING_PACK_DEFS[roleId] ?? STARTING_PACK_DEFS.warden),
    ...(village === 'random_frontier' ? FRONTIER_BONUS_PACK : []),
  ];
  if (village === 'random_frontier') startingWater += 12;
  for (const entry of packEntries) {
    if (entry.kind === 'vessel') {
      inventory.push(makeVesselItem(idGen, entry.vessel, entry.liquid, entry.drams));
    } else if (entry.kind === 'template') {
      const count = entry.count ?? 1;
      for (let i = 0; i < count; i++) {
        inventory.push(createItemFromTemplate(idGen, findTpl(entry.templateName)));
      }
    } else if (entry.kind === 'hoard') {
      inventory.push(buildHoardItem(entry.hoardKey, `item-${idGen.nextId++}`) as TobItem);
    } else if (entry.kind === 'lamp') {
      inventory.push(createBrinefatLamp(idGen));
    } else if (entry.kind === 'ammo') {
      ammoPool[entry.ammoKind] += entry.count;
    } else if (entry.kind === 'codex') {
      hasStarterCodex = true;
    }
  }

  const abilities: ActiveAbilityState[] = mutations
    .filter((m) => MUTATION_DEFS[m].active)
    .map((m) => {
      const def = MUTATION_DEFS[m];
      return {
        id: m,
        cooldownLeft: 0,
        charges: def.maxCharges ?? 0,
        maxCharges: def.maxCharges ?? 0,
        rechargeCounter: 0,
      };
    });

  const maxHp =
    34 +
    attrMod(baseAttrs.tou) * 3 +
    (cybernetic === 'biodynamic_power_plant' ? 6 : 0) +
    (mutations.includes('mule_spine') ? 4 : 0);

  const player: TobActor = {
    id: 'player',
    name: build.name.trim() || 'Pilgrim of Tob',
    isPlayer: true,
    faction: 'player',
    genotype: build.genotype,
    morphotype,
    calling,
    caste,
    defects,
    unstableGenome,
    mutations,
    cybernetic,
    abilities,
    bodyParts,
    x: map.spawn.x,
    y: map.spawn.y,
    hp: maxHp,
    maxHp,
    attrs: baseAttrs,
    baseAV: 0,
    baseDV: 6,
    quickness: cybernetic === 'biodynamic_power_plant' ? 115 : 100,
    energy: 100,
    level: 1,
    xp: 0,
    xpReward: 0,
    glyph: '@',
    color: '#fef08a',
    spriteSlug: 'stoat',
    naturalWeapon: {
      name: 'bare fists',
      diceCount: 1,
      diceSides: 3,
      basePV: 3,
      maxPV: 5,
    },
    inventory,
    waterDrams: startingWater,
    thirst: 0,
    bleedTurns: 0,
    ammo: ammoPool.arrow + ammoPool.slug + ammoPool.cell,
    ammoPool,
    skillPoints: 1,
    skills: [],
    knownTinkerRecipes:
      roleId === 'tinker'
        ? [...DEFAULT_KNOWN_TINKER_RECIPES, 'acid_grenade']
        : roleId === 'artifex'
          ? [...DEFAULT_KNOWN_TINKER_RECIPES, 'energy_cells']
          : [...DEFAULT_KNOWN_TINKER_RECIPES],
    stance: 'dueling',
    // Phase 13.2: liquids live in vessels (seeded into the pack below); flasks stays as a legacy pool.
    flasks: {},
    mealBuff: null,
    installedCybernetics: cybernetic ? [cybernetic] : [],
    mutationPoints: isTrueKin ? 0 : 1,
    mutationRanks: Object.fromEntries(mutations.map((m) => [m, 1])) as Partial<Record<MutationId, number>>,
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
    bits: startingBits,
    hitFlash: 0,
    aiState: 'idle',
    lastSeenPlayer: null,
  };

  const sultans = generateSultanHistory(rng);
  stampHistoricSitesOnOverworld(overworld, sultans, owIdxOf);
  if (hasStarterCodex) {
    // Seeded strictly from a local hash stream so starter codices never disturb run RNG.
    const localRng = { rngState: hashSeed(`${actualSeed}:starter-codex:${roleId}`) };
    const c = generateProceduralCodex(() => nextRand(localRng), sultans, 0);
    inventory.push({
      id: `codex-${idGen.nextId++}`,
      name: c.name,
      kind: 'consumable',
      glyph: c.glyph,
      color: c.color,
      sultanIdx: c.sultanIdx,
      loreText: c.bookExcerpt,
      isBook: true,
      bookRead: false,
      bookTitle: c.bookTitle,
      bookExcerpt: c.bookExcerpt,
      bookEra: c.bookEra,
      bookAuthor: c.bookAuthor,
      valueDrams: c.valueDrams,
      description: c.description,
      weight: 1,
    });
  }
  const homeTown = startTile.biome === 'settlement' ? startTile : overworld.find((t) => t.biome === 'settlement') ?? startTile;
  const quests = [createMainQuest(homeTown.x, homeTown.y)];

  const consulBonus = caste === 'consul' ? 100 : 0;
  const factionRep: Record<FactionId, number> = buildInitialFactionRep(playMode, consulBonus);
  if (caste === 'hydrarch') factionRep.merchants = (factionRep.merchants ?? 0) + 100;
  if (build.fugitive) {
    Object.assign(factionRep, FUGITIVE_START_REP);
    const beside = player.bodyParts.find((bp) => bp.slot === 'floating');
    if (beside) beside.equipped = { ...UNINDEXED_SHARD };
  }
  if (build.defects?.includes('socially_repugnant')) {
    for (const k of Object.keys(factionRep) as FactionId[]) {
      if (k !== 'player') factionRep[k] = (factionRep[k] ?? 0) - 25;
    }
  }

  for (const id of (isTrueKin ? CASTE_DEFS[caste!] : CALLING_DEFS[calling!]).startingSkills) grantSkill(player, id);

  const state: TobGameState = {
    seed: actualSeed,
    rngState: rng.rngState,
    turn: 1,
    playMode,
    ...(build.fugitive ? { fugitive: true } : {}),
    startingVillage: village,
    visitedZoneKeys: [`${owX}:${owY}:${depth}`],
    viewMode: 'local',
    overworld,
    zoneCache: {},
    sultans,
    quests,
    discoveredLoreIds: [],
    owX,
    owY,
    isLost: false,
    lostTurns: 0,
    repRules: REP_RULES,
    depth,
    zoneName: `${startTile.name} (Surface)`,
    biomeTint: startTile.color,
    factionRep,
    activeTradeNpcId: null,
    mapW: map.mapW,
    mapH: map.mapH,
    tiles: map.tiles,
    visible: new Uint8Array(map.mapW * map.mapH),
    explored: new Uint8Array(map.mapW * map.mapH),
    player,
    enemies: [],
    groundItems: [],
    logs: [],
    nextId: idGen.nextId,
    gameOver: false,
    deathCause: null,
    deathProvenance: null,
    pendingAudio: [],
    recentPopups: [],
  };

  populateStratum(state, map.floorCoords, map.spawn, startTile.biome);
  computeFov(
    state.tiles,
    player.x,
    player.y,
    getPlayerFovRadius(player, depth),
    state.visible,
    state.explored
  );

  const roleLabel = isTrueKin ? CASTE_DEFS[caste!].name : CALLING_DEFS[calling!].name;
  const modeLabel = PLAY_MODE_DEFS[playMode].name;
  pushLog(
    state,
    `[${modeLabel}] ${player.name} (${isTrueKin ? 'True Kin' : MORPHOTYPE_DEFS[morphotype].name} ${roleLabel}) arrives at ${startTile.name}. Seed: ${actualSeed}.`,
    'system'
  );
  if (playMode === 'roleplay') {
    pushLog(state, 'Roleplay checkpoint recorded at your starting settlement.', 'water');
  } else if (playMode === 'wander') {
    pushLog(state, 'Wander mode active: wild factions hold peace and new discoveries award XP.', 'mutation');
  }
  if (state.fugitive) pushLog(state, FUGITIVE_ARRIVAL, 'damage');
  offerFirstErrand(state);
  layerLaterDeeds(state);
  return state;
}
