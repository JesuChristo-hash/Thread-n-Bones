import {
  BAILIFF_NAME,
  BAILIFF_QUOTE,
  BOUND_LINE,
  BREACH_ACT3_WORDS,
  BREACH_SUMMARY,
  CORDON_ARRIVAL,
  CORDON_DRONE,
  EVICTED_ROBOT_CAP,
  FUGITIVE_ARRIVAL,
  FUGITIVE_SHUN_LINE,
  FUGITIVE_SPILLWAY_FEUD,
  FUGITIVE_START_REP,
  FUGITIVE_VERDICT_PROMPT,
  MASK_LINE,
  PURGE_AUTOMATON_NAME,
  PURGE_DRONE_NAME,
  PURGE_HEARD,
  SENTRIES_PER_ZONE,
  SENTRY_NAME,
  SIGNATORY_SEAL,
  SPENT_SHARD_TEXT,
  UNINDEXED_SHARD,
  USURP_REFUSAL,
  USURP_ROBOT_REP,
  ZEALOT_SIGNATORY_LINE,
  getFugitiveVerdictRep,
  getPurgePatrol,
  type LedgerMark,
} from './tob/tobFugitive';
import {
  FactionId,
  NonPlayerFactionId,
  ALL_NON_PLAYER_FACTIONS,
  FACTION_LABELS,
  RitualProtocol,
  FACTION_RITUAL_PROTOCOLS,
  buildInitialFactionRep,
  hydrateFactionRep,
  fadeFactionGrudges,
  GRUDGE_FADE_PER_DAY,
  getFactionDisplayName,
  getFactionStanding,
  areActorsHostile,
  isKinOfHost,
  hasTileLineOfSight,
  selectNpcTarget,
} from './tob/tobFactions';
import {
  CrimeKind,
  CrimeRecord,
  emptyCrimeRecord,
  getCrimeRepPenalty,
  selectCrimeWitnesses,
  describeAccusation,
  isWardenLike,
  OATHBREAKER_TRADE_PENALTY,
  getOverworldHazardTier,
  computeOverworldLostChance,
  SAND_EDGE_LOST_MULT,
  HAZARD_TIER_LABELS,
  rollOverworldEncounter,
  easeEncounterForLevel,
  OverworldEncounter,
  RoadPressure,
  RoadSighting,
  rollRoadSighting,
  getKillRepCost,
  getCrimeHeat,
  PATROL_HATRED_THRESHOLD,
  ROAD_CALM_AFTER_TROUBLE,
  ROAD_CALM_AFTER_SIGHTING,
  WITNESS_RADIUS,
} from './tob/tobCrime';
import { getHabitatWeight, isRoadNative } from './tob/tobHabitats';
export type { CrimeRecord, CrimeKind };

export type { FactionId, NonPlayerFactionId, RitualProtocol };
export {
  ALL_NON_PLAYER_FACTIONS,
  FACTION_LABELS,
  FACTION_RITUAL_PROTOCOLS,
  getFactionDisplayName,
  getFactionStanding,
  areActorsHostile,
};

import {
  BitTier,
  BitLocker,
  PowerCellKind,
  WeaponModKind,
  WEAPON_MOD_DEFS,
  UI_MOD_ORDER,
  POWER_CELL_DEFS,
  createEmptyBitLocker,
  hydrateBitLocker,
  getItemMods,
  hasItemMod,
  computeDisassembleYield,
  paySalvage,
  fitWeaponMod,
  getModClash,
  getUnmoddedName,
  settleModdedItem,
  getBlueprintCost,
  BLUEPRINT_MIN_INT,
  rollArtifactExamine,
  getCyberneticLicenseCost,
  getUsedLicensePoints,
} from './tob/tobArtifacts';

export type { BitTier, BitLocker, PowerCellKind, WeaponModKind };
export {
  WEAPON_MOD_DEFS,
  UI_MOD_ORDER,
  POWER_CELL_DEFS,
  getItemMods,
  hasItemMod,
  computeDisassembleYield,
  getCyberneticLicenseCost,
  getUsedLicensePoints,
};

import {
  SultanDomain,
  enrichSultanRecords,
  stampHistoricSitesOnOverworld,
  getDomainHazardLiquid,
  buildEffectiveFactionRep,
} from './tob/tobHistory';
import { DEEDS_VERSION, drawLaterDeeds, getCounterSignatory, getKnownLeaseFragments, getLaterDeeds, type LeaseRecord, type SultanDeed } from './tob/tobDeeds';
import {
  ACT3_QUEST_ID,
  ACT3_QUEST_TITLE,
  ACT3_STEP,
  ACT3_WORDS,
  ANATHEMA_WORDS,
  ANATHEMA_ZEALOT_REP,
  AUDIT_ENGINEER_NAME,
  FLOOD_ACT3_WORDS,
  FLOOD_ENGINEER_NAME,
  FLOOD_LAYOUT,
  FLOOD_LEAD_NAME,
  FLOOD_LEASE_FOLIO,
  FLOOD_SPILLWAY_FEUD,
  HOLD_REACH,
  INTAKE_BROOD,
  INTAKE_BROOD_NAME,
  INTAKE_MOTHER,
  INTAKE_MOTHER_NAME,
  KILN_BAND_PV,
  SHUN_GUILD_REP,
  SHUN_LINE,
  getAnathemaGuildRep,
  getVerdictOutcome,
  type VerdictOutcome,
  CLEARANCE_DRAMS,
  CLEARANCE_EGO,
  CLEARANCE_GUILD_REP,
  CORDON_BROKEN,
  CORDON_WARNING,
  FRAGMENTS_NEEDED,
  FRAGMENTS_WITH_INSIGHT,
  GATE_TINKER_BITS,
  GATE_TINKER_INT,
  KEY_ROD,
  KEY_ROD_ID,
  LEAD_AUDITOR_NAME,
  LEASE_FOLIO,
  LEASE_FOLIO_ID,
  PLUG_HP,
  PLUG_SPORE_DAMAGE,
  PLUG_SPORE_POISON,
  SUMP_CHIME_TURNS,
  SUMP_LAYOUT,
  describeAct3Step,
  getClearanceRefusal,
  isInCordon,
  type SumpSeals,
  CISTERN_MIND_NAME,
  CONSOLE_LAPSE,
  CONSOLE_SETBACK,
  CONSOLE_WORK,
  GOVERNOR_ACID_DAMAGE,
  GOVERNOR_HP,
  GOVERNOR_SCALD_HEAT,
  MIND_BLAST_COOLDOWN,
  MIND_BLAST_DAMAGE,
  MIND_BLAST_RANGE,
  MIND_MEND,
  MIND_STATS,
  MIND_SWEEP_COOLDOWN,
  MIND_SWEEP_DAMAGE,
  MIND_SWEEP_REACH,
  MIND_WARD_PERIOD,
  MIND_WARD_TURNS,
  MIND_WINDUP_TURNS,
  MIST_RADIUS,
  MIST_TURNS,
  SPILLWAY_FEUD,
  SUMP_DEPTH_OFFSET,
  SUMP_CROWD_FACTOR,
  SUMP_PLAN_H,
  SUMP_PLAN_W,
  SUMP_STRATA,
  SUMP_STRATUM_NAMES,
  VENT_HEAT,
  VENT_PERIOD,
  findInPlan,
  getBlastTiles,
  getConsoleRefusal,
  getSluicePhase,
  getSumpPlan,
  getSweepTiles,
  isMistTurn,
  isVentTurn,
  type SumpStratum,
  VERDICT_PROMPT,
  VERDICT_STANDING,
  VERDICT_SUMMARY,
  VERDICT_XP,
  getLedgerHolder,
  type SumpLedger,
  type SumpVerdict,
} from './tob/tobSump';
import type { FeudDef } from './tob/tobFeuds';
import {
  SettlementId,
  SettlementNpcSpec,
  FrontierOriginBiome,
  MerchantSpecialty,
  NpcServiceKind,
  MERCHANT_SPECIALTY_TAG_BOOSTS,
  generateFrontierVillageName,
  resolveSettlementId,
  getSettlementBlueprint,
  buildSettlementLayout,
  getSatelliteVillageProfile,
} from './tob/tobVillages';
export type { SettlementId, FrontierOriginBiome, MerchantSpecialty, NpcServiceKind };
import { PHASE7_ARSENAL } from './tob/tobArsenal';
import { CreatureBolt, PHASE7_BESTIARY } from './tob/tobBestiary';
import { PHASE7_GADGETS, GadgetKind, buildHologramDecoyActor } from './tob/tobGadgets';
import {
  AMMO_HANDFUL,
  COMPANION_DRINK_AT,
  COMPANION_MEND_TURNS,
  COMPANION_REACH,
  COMPANION_SHOT_RANGE,
  RefitResult,
  getCompanionMend,
  getDraughtHeal,
  hasHands,
  pickDraught,
  refitCompanion,
} from './tob/tobCompanions';
import {
  PHASE11_TRADE_GOODS,
  PHASE11_ARMOR_PARITY,
  PHASE11_DATA_DISKS,
  LootRarity,
  LootTag,
  LootSpawnMode,
  computeLootWeight,
  weightedPick,
  FLOOR_LOOT_BUDGETS,
  getFloorLootProfile,
  rollContainerSpillCount,
  pickDungeonContainerKind,
  DUNGEON_CONTAINER_META,
  DungeonContainerKind,
  FloorLootProfile,
} from './tob/tobLoot';
import {
  ClockPhase,
  getClockPhase,
  TURNS_PER_DAY,
  getTobTime,
  formatClockReadout,
  turnsUntilPhase,
  didClockPhaseChange,
  getOverworldStepTurns,
  getSurfaceAmbientTemp,
  getExposedBodyTarget,
  getHeatThirstMultiplier,
  isAridBiome,
  isChilledAmbient,
  getSurfaceVisionModifier,
  getNightTravelLostMultiplier,
  describePhaseArrival,
  ThermalProtection,
  NEUTRAL_TEMP,
  getEdgeCrossingTurns,
} from './tob/tobTime';
import {
  CatalogConsumableEffect,
  CatalogGrenadeKind,
  Phase12TinkerRecipeId,
  PHASE12_TINKER_RECIPES,
  PHASE12_RECIPE_TEMPLATE_NAMES,
  PHASE12_CATALOG_ITEMS,
  PHASE13_VESSEL_ITEMS,
} from './tob/tobCatalog';

export type { SultanDomain };

import {
  buildAnatomyParts,
  syncActorDynamicAnatomy,
  seatFloatingGear,
  computeEffectiveEgo,
  computeUncappedMentalRank,
  computeRecursivePsychicGlimmer,
  buildSeveredFaceMeta,
  physicalizeEnemyLoadout,
} from './tob/tobBuilds';
import {
  SpaceTimeVortex,
  PHASE8_CHRONO_ITEMS,
  isActorUnderNormality,
  suppressAstralEffects,
  cloneItemDeep,
  pickPolygelTarget,
  buildTemporalCloneActor,
  buildCloningDraughtActor,
  stepSpaceTimeVortices,
} from './tob/tobChrono';
export type { SpaceTimeVortex };
import { generateProceduralCodex } from './tob/tobLore';
import { FIRE_SPREAD_AT, UNDERGROWTH_BIOMES, burnOut, getFuel, survivesFire } from './tob/tobFire';
import { getArt, getArtStandingBar, getArtsTaughtBy, type ArtDef, type ArtId } from './tob/tobArts';
import {
  ACID_WALL_DAMAGE,
  CALMED_BY_WATER,
  KIN_TRADE_REP,
  STEAM_TURNS,
  WATER_CALM_TURNS,
  WATER_INDIFFERENT,
  WATER_INSULT_REP,
  getFencePrice,
  isFenceNever,
  isKnownStolen,
  pickTownFence,
  survivesAcid,
} from './tob/tobCollisions';
import {
  BOND_BREAK_REP,
  CONDUIT_REAP_FACTOR,
  EYELESS,
  FIGHT_NOISE,
  LIFT_NOISE,
  LID_NOISE,
  OOZE_REACH_BURN,
  OOZE_REACH_RUST,
  POCKETLESS,
  SHOT_NOISE,
  SPOT_RANGE,
  dealArchiveRubbings,
  dealSleepSpots,
  getLiftChance,
  getPurseTake,
  getRoutine,
  getSpotRange,
  hashText as hashStealth,
  isDarkAt,
  isQuietMissile,
  spreadNoise,
  type Routine,
} from './tob/tobStealth';
import {
  type BodyLike,
  type BodyMark,
  MIND_TRADE_NUDGE,
  SLATE_NOTE_INT,
  SLATE_DECODE_INT,
  canDecodeSlateAnywhere,
  getBodyRemark,
  getBodyStanding,
  getMindPullChance,
  getTalkDownChance,
  getVisibleMarks,
  readsMinds,
} from './tob/tobReactions';
import {
  BUTCHER_TURNS,
  CARRION_SCENT,
  CORPSE_GONE_AT,
  CORPSE_STATE_LABEL,
  FEED_TURNS,
  getButcherYield,
  getCorpseBase,
  getCorpseState,
  getCorpseWeight,
  getRawMeal,
  getRisenLifespan,
  isCarrionFeeder,
  leavesCorpse,
  type CorpseInfo,
  type CorpseSource,
} from './tob/tobCorpses';
import {
  EDGE_REFUSAL,
  OCCUPIED_REFUSAL,
  getAnimateRule,
  getAnimatedBody,
  getRisenBody,
  type AnimateMaterial,
  type AnimateWake,
} from './tob/tobAnimate';

/** Quirk batch 8: what the canister says it does (saved copies catch up through retuneSavedItem). */
export const SPRAY_A_BRAIN_TEXT =
  'Aerosolized neuro-slurry. Use it, then pick a direction: a wall, door, fence, chest, hedge, torch or corpse there wakes with a mind of its own. It is not yours: it answers to your standing with the Newly Sentient, and is won over with water or a stronger mind.';
import { getCurriculum, getTeachLine, type Lesson, type TeachSchematic, type Teacher } from './tob/tobTeaching';
import { FEUD_WAKE_RANGE, feudRoll, getFeudAid, getFeudBandSize, getFeudLine, pickFeud } from './tob/tobFeuds';
import { FIRST_ERRANDS, compassWord } from './tob/tobErrand';
import {
  CONTRACT_ABANDON_REP,
  CONTRACT_OFFER_TURNS,
  CONTRACT_REP,
  ContractDraft,
  ContractPlace,
  MAIN_NAMES_DRAMS,
  MAIN_NAMES_XP,
  MAIN_QUEST_ID,
  MAIN_QUEST_TITLE,
  MAIN_REWARD_DRAMS,
  MAIN_REWARD_XP,
  MAIN_STEP,
  MAIN_WORDS,
  ACT2_QUEST_ID,
  ACT2_QUEST_TITLE,
  ACT2_STEP,
  ACT2_WORDS,
  FOURTH_NAME_PRICE,
  PylonEnding,
  describeAct2Step,
  MAX_OPEN_CONTRACTS,
  NAMES_NEEDED,
  NAME_AV_LOSS,
  NAME_HP_LOSS,
  describeMainStep,
  describeTownGrudge,
  describeWay,
  draftContract,
  getContractReach,
  getContractTier,
  PARCEL_CONTENTS,
  PARCEL_OPENED_SUFFIX,
  RecoveryVariant,
} from './tob/tobQuests';
import {
  buildAscensionEpitaph,
  EpitaphInput,
  FLOOD_SPAWN_FACTOR,
  floodZoneSeed,
  FourthNamePath,
  getFloodBasins,
} from './tob/tobEndings';
import { hashTile, isSiteCharted } from './tob/tobOverworldArt';
import { getNextSecret, getSecretSalt, getSultanSecrets, SultanSecret } from './tob/tobSecrets';
import {
  BALANCED_OFFHAND_SWING_CHANCE,
  OFFHAND_HIT_PENALTY,
  OFFHAND_SWING_CHANCE,
  PHASE21_ITEMS,
} from './tob/tobOutfit';
import {
  getMissingEssentials,
  getRoadAdvice,
  getRoadKitSteps,
  pickEssentialSeller,
  ROAD_KIT_MAX_LEVEL,
  TOWN_ESSENTIALS,
  type KitOffer,
  type RoadKitId,
  type RoadKitStep,
} from './tob/tobRoadKit';
import {
  BarterQuote,
  BarterStatus,
  MERCHANT_RESTOCK_TURNS,
  TradeTerms,
  computeBarterQuote,
  computeTradeTerms,
  getTradeBuyPrice,
  getTradeSellPrice,
  getTradeStock,
} from './tob/tobTrade';

export type { BarterQuote, BarterStatus, TradeTerms };
export { MERCHANT_RESTOCK_TURNS, getTradeBuyPrice, getTradeSellPrice, getTradeStock };
import {
  PHASE8_ENDGAME_ITEMS,
  isChromePyramid,
  canPierceForceBubble,
} from './tob/tobEndgame';

import {
  CombatVerbId,
  CombatCooldowns,
  COMBAT_VERB_DEFS,
  chebyshevDist,
  getVisibleHostiles,
  getValidLockedTarget,
  cycleLockedTargetId,
  findChargeLandingTile,
  isManufacturedWeaponName,
  pickApproachStep,
  rollQudPenetrations,
  expectedQudPenetrations,
  rateThreat,
  ThreatRating,
  computeEffectiveQuickness,
  computeEffectiveMoveSpeed,
  computeMoveEnergyCost,
  getSeverChance,
  LIMB_GUARD_TURNS,
} from './tob/tobCombat';

export type { CombatVerbId, CombatCooldowns };
export { COMBAT_VERB_DEFS };

import {
  DominationLink,
  buildAnimatedActor,
  getGlimmerHunterChance,
  swapActorBodies,
} from './tob/tobMind';

export type { DominationLink };

import {
  findPhaseExit,
  getBeguilingCooldown,
  getBeguilingProfile,
  getBorrowedYearsCooldown,
  getBorrowedYearsHealFraction,
  getDischargeStunChance,
  getDominationCooldown,
  getDominationDuration,
  getDowsingCooldown,
  getElectricalProfile,
  getFugueCooldownFloor,
  getFugueProfile,
  getHornsProfile,
  getPhasingProfile,
  getRecallXpMultiplier,
  getTetherPainThreshold,
  getForceBubbleProfile,
  getForceBubbleCooldownFloor,
  getMultipleLegsProfile,
  getPhotosyntheticProfile,
  getCryoGlandsProfile,
  getCryoGlandsCooldownFloor,
  getCorrosiveGasProfile,
  getCorrosiveGasCooldownFloor,
  getSunderMindProfile,
  getSunderMindCooldown,
  getClairvoyanceProfile,
  getClairvoyanceCooldownFloor,
  getMentalMirrorProfile,
  getMentalMirrorCooldownFloor,
  getForceWallProfile,
  getForceWallCooldownFloor,
} from './tob/tobMutations';

import {
  COOKING_INGREDIENT_OPTIONS,
  CookingIngredientChoice,
  CookingTriggerId,
  CustomMealBuff,
  compileCombinatorialMeal,
} from './tob/tobCooking';
import { GridPoint, findHazardAwarePath } from './tob/tobPathfinding';
import { traceShot } from './tob/tobLineOfFire';
import {
  RUST_CHANCE,
  RUST_REPAIR_COST,
  canScourRust,
  describeRustPenalty,
  getRustPenalty,
  getRustServiceCost,
  getRustTouchChance,
  hasRustableGear,
  isRustProne,
  pickRustTarget,
} from './tob/tobRust';
import type { ShotStyle, TobShot } from './tob/tobEffects';

export {
  COOKING_INGREDIENT_OPTIONS,
  compileCombinatorialMeal,
};
export type { CookingIngredientChoice, CustomMealBuff, GridPoint };

import {
  ALL_LIQUID_KINDS,
  LIQUID_DEFS,
  LiquidKind,
  LiquidMixture,
  TileLiquid,
  addLiquidToPool,
  getLiquidColor,
  getMixtureSummary,
  normalizeMixture,
  isConductiveLiquid,
  VesselKind,
  VESSEL_DEFS,
  HARMFUL_LIQUIDS,
  isVesselItem,
  isVolatileLiquid,
  getVesselDrams,
  getVesselCapacity,
  getVesselFreeSpace,
  getVesselRefusal,
  fillVessel,
  drainVessel,
  relabelVessel,
  repairVesselValue,
  takeLiquidFromPool,
  getLegacyVesselFor,
  describeVesselContents,
  isWaterLike,
  isPotableLiquid,
  getBoiledYield,
} from './tob/tobLiquids';

export {
  ALL_LIQUID_KINDS,
  LIQUID_DEFS,
  addLiquidToPool,
  getLiquidColor,
  getMixtureSummary,
  VESSEL_DEFS,
  isVesselItem,
  isVolatileLiquid,
  getVesselDrams,
  getVesselCapacity,
  describeVesselContents,
};
export type { LiquidKind, LiquidMixture, TileLiquid, VesselKind };

import {
  CompressedZoneRecord,
  compressZoneRecord,
  decompressZoneRecord,
  getSubScreenBiome,
  getSubScreenSeed,
  makeZoneCacheKey,
  packBitArray,
  parseZoneCacheKey,
  placeRetinueNearPlayer,
  resolveScreenEdgeStep,
  rescaleEdgeEntry,
  unpackBitArray,
} from './tob/tobZones';
import {
  TOB_META_KEY,
  TobCloudSyncResult,
  getStoredCloudHandle,
  idbDeleteSave,
  idbReadSave,
  idbWriteSave,
  isCloudSyncAvailable,
  pullTobSaveFromSupabase,
  pushTobSaveToSupabase,
  setStoredCloudHandle,
  pushTobSaveKeepalive,
} from './tob/tobStorage';

export {
  getStoredCloudHandle,
  isCloudSyncAvailable,
  setStoredCloudHandle,
};
export type { TobCloudSyncResult };

// Caverns of Tob — Core Roguelike Engine (Phase 3: Overworld, Strata, Factions, Water Economy & Trading)

/**
 * Phase 24A: the live local map's size. Zones differ in size (saves from before Phase 24A hold 40x25 zones,
 * new surface zones are 64x40 and strata 56x36), so these are rebound to whichever map the engine is working
 * on (bindStateMap, installZoneMap, withMapDims, generateStratumMap) and everything reads them through
 * idxOf / inBounds. Never assign them directly; outside the engine ask getMapDims(state).
 */
export let MAP_W = 40;
export let MAP_H = 25;
export const LEGACY_MAP_W = 40;
export const LEGACY_MAP_H = 25;
export const SURFACE_MAP_W = 64;
export const SURFACE_MAP_H = 40;
export const STRATUM_MAP_W = 56;
export const STRATUM_MAP_H = 36;
export const OW_W = 40;
export const OW_H = 25;

export type TileKind =
  | 'wall'
  | 'floor'
  | 'rubble'
  | 'pillar'
  | 'door'
  | 'vault_door'
  | 'stairs_down'
  | 'stairs_up'
  | 'shrine'
  | 'furniture';

/** Optional set-dressing tag: drives the Look label, lore and how the tile is drawn. */
export type TileFeature =
  | 'hedge'
  | 'hut_wall'
  | 'hut_floor'
  | 'hut_door'
  | 'fence'
  | 'path'
  | 'crop'
  | 'furrow'
  | 'bed'
  | 'table'
  | 'shelf'
  | 'hearth'
  | 'workbench'
  | 'stall'
  | 'torch'
  | 'standing_stone'
  // Wild growth underfoot: G harvests it (HARVEST_DEFS)
  | 'witchwood_tree'
  | 'glowcap_patch'
  | 'brine_crust'
  | 'old_cistern'
  // Phase 13.1: searchable dungeon containers (furniture; bump to open)
  | 'chest'
  | 'locker'
  | 'scav_pack'
  | 'urn'
  // Quirk batch 6: the conduit behind a chrome bulkhead on the Cherub's stratum
  | 'conduit'
  // Act III: the Deep Sump's collar (tobSump). Flotsam is walkable; the other three are furniture.
  | 'flotsam'
  | 'bio_plug'
  | 'lease_stone'
  | 'pressure_gate'
  | 'heat_vent'
  | 'rust_vent'
  | 'manifold_governor'
  | 'verdict_console';

export type OverworldBiome =
  | 'salt_dunes'
  | 'bone_jungle'
  | 'banana_grove'
  | 'kiln_ruins'
  | 'fungal_marshes'
  | 'mountains'
  | 'river'
  | 'settlement'
  | 'brine_reef'
  | 'glass_steppe'
  | 'salt_canyons';

/** `deep_sump` (Act III) is never on the map at worldgen: `chartDeepSump` places it when Act III opens. */
export type LandmarkId = 'rust_wells' | 'golgotha_pit' | 'spindle_spire' | 'deep_sump';

export interface OverworldTile {
  x: number;
  y: number;
  biome: OverworldBiome;
  settlementId?: SettlementId;
  originBiome?: OverworldBiome;
  landmarkId?: LandmarkId;
  historicSiteSultanIdx?: number;
  historicSiteRevealed?: boolean;
  name: string;
  glyph: string;
  color: string;
  visited: boolean;
}


// FactionId re-exported from ./tob/tobFactions (15-faction N×N matrix)

export type LogTone =
  | 'info'
  | 'combat'
  | 'crit'
  | 'damage'
  | 'loot'
  | 'system'
  | 'mutation'
  | 'water';

// WeaponModKind re-exported from ./tob/tobArtifacts (Phase 6.2 3-mod chassis)

export type WeaponClass = 'long_blade' | 'axe' | 'short_blade' | 'cudgel';
export type LongBladeStance = 'defensive' | 'dueling' | 'aggressive';
export type AmmoKind = 'arrow' | 'slug' | 'cell';
export type SkillId =
  | 'long_blade_stance'
  | 'lb_discipline'
  | 'lb_parry'
  | 'lb_master'
  | 'axe_cleave'
  | 'axe_hew'
  | 'axe_berserk'
  | 'axe_headsman'
  | 'short_blade_flurry'
  | 'sb_quick_hands'
  | 'sb_backstab'
  | 'sb_rapid_jab'
  | 'cudgel_slam'
  | 'cg_bonecrusher'
  | 'cg_concussive'
  | 'cg_shatterer'
  | 'ar_steady_aim'
  | 'ar_deep_draw'
  | 'ar_sharpshooter'
  | 'ar_kill_shot'
  | 'tac_footwork'
  | 'tac_steel_skin'
  | 'tac_fleet'
  | 'tac_veteran'
  | 'sv_hardy'
  | 'sv_salt_tough'
  | 'sv_last_stand';

export type SkillTree = 'long_blade' | 'axe' | 'short_blade' | 'cudgel' | 'archery' | 'tactics' | 'survival';

export const SKILL_TREE_LABELS: Record<SkillTree, string> = {
  long_blade: 'Long Blade',
  axe: 'Axe',
  short_blade: 'Short Blade',
  cudgel: 'Cudgel',
  archery: 'Archery & Firearms',
  tactics: 'Tactics',
  survival: 'Survival',
};

export const SKILL_TREE_ORDER: SkillTree[] = ['long_blade', 'axe', 'short_blade', 'cudgel', 'archery', 'tactics', 'survival'];

export interface SkillDef {
  id: SkillId;
  name: string;
  tree: SkillTree;
  /** The weapon the skill works through, if any. */
  weaponClass?: WeaponClass;
  cost: number;
  /** Skill that must be known first. */
  requires?: SkillId;
  summary: string;
}

const skill = (d: SkillDef): SkillDef => d;

export const SKILL_DEFS: Record<SkillId, SkillDef> = {
  // Long Blade
  long_blade_stance: skill({ id: 'long_blade_stance', name: 'Long Blade Stances', tree: 'long_blade', weaponClass: 'long_blade', cost: 1,
    summary: 'Cycle Defensive (+1 AV/+2 DV), Dueling (+2 Hit/+1 PV), or Aggressive (+2 PV/+2 DMG/-2 DV) via [V].' }),
  lb_discipline: skill({ id: 'lb_discipline', name: 'Blade Discipline', tree: 'long_blade', weaponClass: 'long_blade', cost: 1, requires: 'long_blade_stance',
    summary: '+1 Hit and +1 PV with long blades in every stance.' }),
  lb_parry: skill({ id: 'lb_parry', name: 'Parry', tree: 'long_blade', weaponClass: 'long_blade', cost: 2, requires: 'long_blade_stance',
    summary: 'With a long blade in hand, turn aside 15% of melee blows (25% in Defensive stance).' }),
  lb_master: skill({ id: 'lb_master', name: 'Swordmaster', tree: 'long_blade', weaponClass: 'long_blade', cost: 3, requires: 'lb_discipline',
    summary: 'Long blades crit on a natural 19-20 and gain +2 damage.' }),
  // Axe
  axe_cleave: skill({ id: 'axe_cleave', name: 'Axe Cleave', tree: 'axe', weaponClass: 'axe', cost: 1,
    summary: 'Axe penetrations have a 55% chance to cleave -1 AV (stacks to -5) and boost dismemberment.' }),
  axe_hew: skill({ id: 'axe_hew', name: 'Hew', tree: 'axe', weaponClass: 'axe', cost: 1, requires: 'axe_cleave',
    summary: '+2 damage with axes.' }),
  axe_berserk: skill({ id: 'axe_berserk', name: 'Berserk', tree: 'axe', weaponClass: 'axe', cost: 2, requires: 'axe_cleave',
    summary: 'Below half HP, axes gain +2 PV and +2 damage.' }),
  axe_headsman: skill({ id: 'axe_headsman', name: 'Headsman', tree: 'axe', weaponClass: 'axe', cost: 3, requires: 'axe_hew',
    summary: 'Cleave triggers 80% of the time and stacks to -8 AV.' }),
  // Short Blade
  short_blade_flurry: skill({ id: 'short_blade_flurry', name: 'Short Blade Flurry', tree: 'short_blade', weaponClass: 'short_blade', cost: 1,
    summary: 'Offhand short blades strike 90% of the time and inflict 3-turn bleeding on 45% of hits.' }),
  sb_quick_hands: skill({ id: 'sb_quick_hands', name: 'Quick Hands', tree: 'short_blade', weaponClass: 'short_blade', cost: 1, requires: 'short_blade_flurry',
    summary: '+2 Hit with short blades.' }),
  sb_backstab: skill({ id: 'sb_backstab', name: 'Find the Gap', tree: 'short_blade', weaponClass: 'short_blade', cost: 2, requires: 'short_blade_flurry',
    summary: 'Short blades deal +3 damage to bleeding, stunned or frozen foes.' }),
  sb_rapid_jab: skill({ id: 'sb_rapid_jab', name: 'Rapid Jab', tree: 'short_blade', weaponClass: 'short_blade', cost: 3, requires: 'sb_quick_hands',
    summary: 'Short blades crit on a natural 19-20, and Flurry bleeds on 70% of hits.' }),
  // Cudgel
  cudgel_slam: skill({ id: 'cudgel_slam', name: 'Cudgel Slam', tree: 'cudgel', weaponClass: 'cudgel', cost: 1,
    summary: 'Cudgels, warhammers, and mauls have a 40% chance on penetration to stun foes for 2 turns.' }),
  cg_bonecrusher: skill({ id: 'cg_bonecrusher', name: 'Bonecrusher', tree: 'cudgel', weaponClass: 'cudgel', cost: 1, requires: 'cudgel_slam',
    summary: '+1 PV with cudgels.' }),
  cg_concussive: skill({ id: 'cg_concussive', name: 'Concussive Blows', tree: 'cudgel', weaponClass: 'cudgel', cost: 2, requires: 'cudgel_slam',
    summary: 'Slam stuns 60% of the time, for 3 turns.' }),
  cg_shatterer: skill({ id: 'cg_shatterer', name: 'Shatterer', tree: 'cudgel', weaponClass: 'cudgel', cost: 3, requires: 'cg_bonecrusher',
    summary: 'Cudgels deal +3 damage to stunned foes and crit on a natural 19-20.' }),
  // Archery & Firearms
  ar_steady_aim: skill({ id: 'ar_steady_aim', name: 'Steady Aim', tree: 'archery', cost: 1,
    summary: '+2 Hit with bows and guns.' }),
  ar_deep_draw: skill({ id: 'ar_deep_draw', name: 'Deep Draw', tree: 'archery', cost: 1, requires: 'ar_steady_aim',
    summary: '+1 PV with bows and guns.' }),
  ar_sharpshooter: skill({ id: 'ar_sharpshooter', name: 'Sharpshooter', tree: 'archery', cost: 2, requires: 'ar_steady_aim',
    summary: 'Bows and guns crit on a natural 19-20.' }),
  ar_kill_shot: skill({ id: 'ar_kill_shot', name: 'Kill Shot', tree: 'archery', cost: 3, requires: 'ar_deep_draw',
    summary: 'Shots deal +3 damage to foes below half HP.' }),
  // Tactics
  tac_footwork: skill({ id: 'tac_footwork', name: 'Footwork', tree: 'tactics', cost: 1,
    summary: '+1 DV.' }),
  tac_steel_skin: skill({ id: 'tac_steel_skin', name: 'Brace', tree: 'tactics', cost: 1,
    summary: '+1 AV.' }),
  tac_fleet: skill({ id: 'tac_fleet', name: 'Fleet-Footed', tree: 'tactics', cost: 2, requires: 'tac_footwork',
    summary: '+10 Move Speed.' }),
  tac_veteran: skill({ id: 'tac_veteran', name: 'Battle-Hardened', tree: 'tactics', cost: 3, requires: 'tac_steel_skin',
    summary: '+1 AV and +1 DV.' }),
  // Survival
  sv_hardy: skill({ id: 'sv_hardy', name: 'Hardy', tree: 'survival', cost: 1,
    summary: '+8 Max HP.' }),
  sv_salt_tough: skill({ id: 'sv_salt_tough', name: 'Salt-Tough', tree: 'survival', cost: 2, requires: 'sv_hardy',
    summary: '+12 Max HP.' }),
  sv_last_stand: skill({ id: 'sv_last_stand', name: 'Last Stand', tree: 'survival', cost: 3, requires: 'sv_hardy',
    summary: 'Below a quarter HP, gain +3 DV and +2 AV.' }),
};

/** Max HP a skill grants the moment it is learned. */
const SKILL_MAX_HP: Partial<Record<SkillId, number>> = { sv_hardy: 8, sv_salt_tough: 12 };

/** Player-only: an art (tobArts) the pilgrim has been taught. Every rule in ARTS is applied where this is asked. */
export function hasArt(actor: TobActor, id: ArtId): boolean {
  return Boolean(actor.isPlayer && actor.arts?.includes(id));
}

/** Player-only: NPCs never hold skills, so every hook can ask this. */
export function hasSkill(actor: TobActor, id: SkillId): boolean {
  return Boolean(actor.isPlayer && actor.skills?.includes(id));
}

/** Whether this skill could be learned now (prerequisite known, not already owned). Points are checked separately. */
export function isSkillUnlockable(actor: TobActor, id: SkillId): boolean {
  const def = SKILL_DEFS[id];
  if (!def || actor.skills?.includes(id)) return false;
  return !def.requires || Boolean(actor.skills?.includes(def.requires));
}

/** Adds a skill and applies its one-off effects. The caller pays for it. */
function grantSkill(actor: TobActor, id: SkillId): void {
  actor.skills = [...(actor.skills ?? []), id];
  const hp = SKILL_MAX_HP[id] ?? 0;
  if (hp) {
    actor.maxHp += hp;
    actor.hp = Math.min(actor.maxHp, actor.hp + hp);
  }
  if (id === 'long_blade_stance' && !actor.stance) actor.stance = 'dueling';
}

const isBelowHpFraction = (a: TobActor, f: number): boolean => a.maxHp > 0 && a.hp < a.maxHp * f;

export const AMMO_LABELS: Record<AmmoKind, string> = {
  arrow: 'Arrows',
  slug: 'Lead Slugs',
  cell: 'Energy Cells',
};

export type IngredientKind = 'glowcap' | 'brine_salt' | 'jerky' | 'witchwood';
export type MealBuffId =
  | 'hearth_warmed'
  | 'hydration_surge'
  | 'thermal_carapace'
  | 'sand_strider'
  | 'vitality_brew';

export interface MealBuff {
  id: MealBuffId;
  name: string;
  turns: number;
  summary: string;
}

export interface CookingRecipe {
  id: MealBuffId;
  name: string;
  ingredient?: IngredientKind;
  ingredientLabel: string;
  waterCost?: number;
  turns: number;
  summary: string;
}

export type TinkerRecipeId =
  | 'thermal_grenade'
  | 'freeze_grenade'
  | 'acid_grenade'
  | 'energy_cells'
  | 'lead_slugs'
  | 'oakhaven_recoiler'
  | 'mining_pickaxe'
  | 'spray_a_brain'
  | Phase12TinkerRecipeId;

export interface TinkerRecipe {
  id: TinkerRecipeId;
  name: string;
  bitsCost: number;
  tinkerTier: 1 | 2 | 3;
  minInt: number;
  summary: string;
}

export const TINKER_RECIPES: TinkerRecipe[] = [
  { id: 'thermal_grenade', name: 'Thermal Grenade', bitsCost: 2, tinkerTier: 1, minInt: 12, summary: '3x3 incendiary blast (+fire).' },
  { id: 'freeze_grenade', name: 'Freeze Grenade', bitsCost: 2, tinkerTier: 1, minInt: 12, summary: '3x3 cryogenic flash-freeze.' },
  { id: 'acid_grenade', name: 'Acid Grenade', bitsCost: 2, tinkerTier: 2, minInt: 16, summary: '3x3 caustic splash + pools.' },
  { id: 'energy_cells', name: '+6 Energy Cells', bitsCost: 2, tinkerTier: 2, minInt: 16, summary: 'Refill energy weapon & Recoiler cells.' },
  { id: 'lead_slugs', name: '+10 Lead Slugs', bitsCost: 1, tinkerTier: 1, minInt: 12, summary: 'Press fresh rifle ammunition.' },
  { id: 'oakhaven_recoiler', name: 'Oakhaven Recoiler', bitsCost: 5, tinkerTier: 3, minInt: 20, summary: 'Reusable town transponder.' },
  { id: 'mining_pickaxe', name: 'Mining Pickaxe', bitsCost: 3, tinkerTier: 1, minInt: 12, summary: 'Dig straight through stone walls & vault doors.' },
  { id: 'spray_a_brain', name: 'Spray-a-Brain', bitsCost: 4, tinkerTier: 3, minInt: 20, summary: 'Wake an adjacent wall, door, chest, hedge, torch or corpse into a creature of its own: not a follower.' },
  ...PHASE12_TINKER_RECIPES,
];

export const COOKING_RECIPES: CookingRecipe[] = [
  {
    id: 'hearth_warmed',
    name: 'Hearth-Warmed Broth',
    ingredientLabel: '1 dram water',
    waterCost: 1,
    turns: 80,
    summary: 'Instant +10 HP, normalizes body temp, and grants +1 DV for 80 turns.',
  },
  {
    id: 'hydration_surge',
    name: 'Spiced Brine Stew',
    ingredient: 'brine_salt',
    ingredientLabel: 'Cured Brine Salt',
    turns: 120,
    summary: 'Whenever you sip water, surge for +6 HP. Lasts 120 turns.',
  },
  {
    id: 'thermal_carapace',
    name: 'Phosphor Cap Skewer',
    ingredient: 'glowcap',
    ingredientLabel: 'Glow-Cap Fungus',
    turns: 120,
    summary: '+2 AV, immune to Burn & Freeze, and standing in fire heals +2 HP.',
  },
  {
    id: 'sand_strider',
    name: 'Jerky & Ash Broth',
    ingredient: 'jerky',
    ingredientLabel: 'Sun-Dried Jerky',
    turns: 120,
    summary: '+2 Hit, +1 melee PV, and +1 HP regen every 4 turns.',
  },
  {
    id: 'vitality_brew',
    name: 'Witchwood Decoction',
    ingredient: 'witchwood',
    ingredientLabel: 'Witchwood Bark',
    turns: 100,
    summary: 'Instant +18 HP, cures Bleed/Poison, and +2 AV / +2 DV for 100 turns.',
  },
];

export type BodyPartSlot = 'head' | 'face' | 'body' | 'back' | 'arm' | 'hand' | 'feet' | 'missile' | 'floating';

export type Genotype = 'mutant' | 'truekin';

export type MutationId =
  | 'multiple_arms'
  | 'two_headed'
  | 'carapace'
  | 'regeneration'
  | 'horns'
  | 'wings'
  | 'light_manipulation'
  | 'teleportation'
  | 'beguiling'
  | 'electrical_generation'
  | 'force_bubble'
  | 'phasing'
  | 'domination'
  | 'temporal_fugue'
  | 'brine_gills'
  | 'prehensile_tail'
  | 'ember_blood'
  | 'mule_spine'
  | 'lantern_eyes'
  | 'spore_bellows'
  | 'dowsing'
  | 'kinetic_lash'
  | 'dread_hymn'
  | 'borrowed_years'
  | 'afterimage'
  | 'ancestral_recall'
  | 'multiple_legs'
  | 'photosynthetic_skin'
  | 'cryo_glands'
  | 'corrosive_gas'
  | 'sunder_mind'
  | 'clairvoyance'
  | 'mental_mirror'
  | 'force_wall';

export type CyberneticId =
  | 'night_vision'
  | 'carbide_hand_bones'
  | 'biodynamic_power_plant'
  | 'dermal_insulation'
  | 'optical_bioscanner'
  | 'filter_lung'
  | 'spring_tendons'
  | 'cranial_faraday_lattice'
  | 'neural_coprocessor'
  | 'nocturnal_thermograph'
  | 'stabilizer_arm_locks'
  | 'hydraulic_treads'
  | 'intravenous_med_port'
  | 'equipment_rack'
  | 'subdermal_aegis_weave';

export interface MutationDef {
  id: MutationId;
  name: string;
  category: 'physical' | 'mental';
  active: boolean;
  targetKind?: 'enemy' | 'tile' | 'self';
  cooldown: number;
  maxCharges?: number;
  summary: string;
}

export interface CyberneticDef {
  id: CyberneticId;
  name: string;
  slot: string;
  summary: string;
}

export const MUTATION_DEFS: Record<MutationId, MutationDef> = {
  multiple_arms: {
    id: 'multiple_arms',
    name: 'Multiple Arms',
    category: 'physical',
    active: false,
    cooldown: 0,
    summary: 'Grows an extra pair of arms and hands. Extra melee weapons can strike in tandem.',
  },
  two_headed: {
    id: 'two_headed',
    name: 'Two-Headed',
    category: 'physical',
    active: false,
    cooldown: 0,
    summary: 'Grows a second Head and Face slot for extra helms or wearable severed faces, and cuts ability cooldowns by 20%.',
  },
  carapace: {
    id: 'carapace',
    name: 'Carapace',
    category: 'physical',
    active: false,
    cooldown: 0,
    summary: 'Hardened chitin shell granting +3 AV and acid resistance.',
  },
  regeneration: {
    id: 'regeneration',
    name: 'Regeneration',
    category: 'physical',
    active: false,
    cooldown: 0,
    summary: 'Rapidly mends wounds every 4 turns and regrows severed limbs.',
  },
  horns: {
    id: 'horns',
    name: 'Horns',
    category: 'physical',
    active: false,
    cooldown: 0,
    summary: 'Jagged cranial horns: a bonus gore in melee that can open a bleed. On a Charge they always swing, pierce deeper and bleed. Dice, PV and bleed grow with rank.',
  },
  light_manipulation: {
    id: 'light_manipulation',
    name: 'Light Manipulation',
    category: 'mental',
    active: true,
    targetKind: 'enemy',
    cooldown: 1,
    maxCharges: 4,
    summary: 'Fire a focused lase beam at any visible foe (2d6+EGO, bypasses AV). 4 charges, recharges over time.',
  },
  teleportation: {
    id: 'teleportation',
    name: 'Teleportation',
    category: 'mental',
    active: true,
    targetKind: 'tile',
    cooldown: 16,
    summary: 'Instantly fold space to any visible walkable tile.',
  },
  beguiling: {
    id: 'beguiling',
    name: 'Beguiling',
    category: 'mental',
    active: true,
    targetKind: 'enemy',
    cooldown: 22,
    summary: 'Enthrall a visible creature (Ego vs Mental Armor) into fighting for you, toughened by your will. Holds 1 thrall, 2 at effective rank 4, 3 at 8; the oldest slips free.',
  },
wings: {
    id: 'wings',
    name: 'Wings',
    category: 'physical',
    active: false,
    cooldown: 0,
    summary: 'Membranous salt-wings: +2 DV and hover safely over floor acid and flames.',
  },
  electrical_generation: {
    id: 'electrical_generation',
    name: 'Electrical Generation',
    category: 'physical',
    active: true,
    targetKind: 'self',
    cooldown: 3,
    maxCharges: 4,
    summary: 'Your body is a capacitor: charge builds by itself. Discharge all of it into every hostile within 3 tiles (1d4+ per charge, bypasses AV, can stun). Resists shock; a full capacitor slowly refills drained power cells.',
  },
  force_bubble: {
    id: 'force_bubble',
    name: 'Force Bubble',
    category: 'mental',
    active: true,
    targetKind: 'self',
    cooldown: 18,
    summary: 'Project a 6-turn stasis shield that blocks all attacks and shoves adjacent foes back.',
  },
  phasing: {
    id: 'phasing',
    name: 'Phasing',
    category: 'physical',
    active: true,
    targetKind: 'self',
    cooldown: 28,
    summary: 'Shift out of phase for 4+rank turns: drift through solid matter, untouched by weapons, bolts and burning ground. Striking a foe pulls you back into phase; ending inside rock shunts you out for damage.',
  },
  domination: {
    id: 'domination',
    name: 'Domination',
    category: 'mental',
    active: true,
    targetKind: 'enemy',
    cooldown: 35,
    summary: 'Pilot a creature (Ego vs Mental Armor) while your own body lies dormant. Returning [R], host death, leaving the zone, or pain in your body snaps you back. If your body dies, you are trapped in the host.',
  },
  temporal_fugue: {
    id: 'temporal_fugue',
    name: 'Temporal Fugue',
    category: 'mental',
    active: true,
    targetKind: 'self',
    cooldown: 28,
    summary: 'Pulls 1–4 armed temporal clones of yourself from adjacent timelines. They fight with your gear and combat powers, then dissolve before you can call the next set.',
  },
  brine_gills: {
    id: 'brine_gills',
    name: 'Brine Gills',
    category: 'physical',
    active: false,
    cooldown: 0,
    summary: 'Feathery gill-slits along the neck. Thirst builds 35% slower, brackish water from a vessel drinks as clean as fresh, and standing in water mends 1 HP every other turn.',
  },
  prehensile_tail: {
    id: 'prehensile_tail',
    name: 'Prehensile Tail',
    category: 'physical',
    active: false,
    cooldown: 0,
    summary: 'A muscular balancing tail: +1 DV and a bonus tail-lash in melee (1d4, PV 5).',
  },
  ember_blood: {
    id: 'ember_blood',
    name: 'Ember Blood',
    category: 'physical',
    active: false,
    cooldown: 0,
    summary: 'Your blood smoulders on contact with air. Melee attackers who wound you take 1d4+rank fire damage and heat up.',
  },
  mule_spine: {
    id: 'mule_spine',
    name: 'Mule Spine',
    category: 'physical',
    active: false,
    cooldown: 0,
    summary: 'A thickened, double-braced spine: +75 lbs carrying capacity and +4 Max HP.',
  },
  lantern_eyes: {
    id: 'lantern_eyes',
    name: 'Lantern Eyes',
    category: 'physical',
    active: false,
    cooldown: 0,
    summary: 'Wide reflective eyes that glow faintly in the dark: +3 sight radius and +1 to hit with missile weapons.',
  },
  spore_bellows: {
    id: 'spore_bellows',
    name: 'Spore Bellows',
    category: 'physical',
    active: true,
    targetKind: 'self',
    cooldown: 14,
    summary: 'Exhale a choking cloud from a second lung: poisons every hostile within 2 tiles for 4+rank turns.',
  },
  dowsing: {
    id: 'dowsing',
    name: 'Dowsing',
    category: 'mental',
    active: true,
    targetKind: 'self',
    cooldown: 40,
    summary: 'Listen to where the water wants to go. Reveals every stairway, liquid pool and hidden cache in the zone. Rank shortens the cooldown.',
  },
  kinetic_lash: {
    id: 'kinetic_lash',
    name: 'Kinetic Lash',
    category: 'mental',
    active: true,
    targetKind: 'enemy',
    cooldown: 9,
    summary: 'Hurl a visible creature up to 3 tiles straight away from you. Slamming into a wall deals 2d4+rank and stuns it.',
  },
  dread_hymn: {
    id: 'dread_hymn',
    name: 'Dread Hymn',
    category: 'mental',
    active: true,
    targetKind: 'self',
    cooldown: 24,
    summary: 'Hum a note that should not exist. Hostiles within 5 tiles must resist with Willpower or be stunned for 2 turns.',
  },
  borrowed_years: {
    id: 'borrowed_years',
    name: 'Borrowed Years',
    category: 'mental',
    active: true,
    targetKind: 'self',
    cooldown: 30,
    summary: 'Spend your future to survive the present: restore 40% Max HP (+5% per rank) and stop bleeding, but permanently lose 1 Max HP.',
  },
  afterimage: {
    id: 'afterimage',
    name: 'Afterimage',
    category: 'mental',
    active: false,
    cooldown: 0,
    summary: 'You leave a lagging copy of yourself a heartbeat behind. 12% (+2% per rank) of melee attacks strike it instead.',
  },
  ancestral_recall: {
    id: 'ancestral_recall',
    name: 'Ancestral Recall',
    category: 'mental',
    active: false,
    cooldown: 0,
    summary: 'Your forebears\' lessons surface when you need them: +25% experience from every kill (+5% per rank).',
  },
  multiple_legs: {
    id: 'multiple_legs',
    name: 'Multiple Legs',
    category: 'physical',
    active: false,
    cooldown: 0,
    summary: 'Grows an extra Feet slot, +20 Move Speed (+5/rank), +40 lbs carry cap (+15/rank), longer Sprints, and surer footing over floor hazards.',
  },
  photosynthetic_skin: {
    id: 'photosynthetic_skin',
    name: 'Photosynthetic Skin',
    category: 'physical',
    active: false,
    cooldown: 0,
    summary: 'Under open daylight, gain +QN, slower thirst, and solar HP regen—peaking during High Sun. Dormant underground or at night.',
  },
  cryo_glands: {
    id: 'cryo_glands',
    name: 'Cryo Glands',
    category: 'physical',
    active: true,
    targetKind: 'tile',
    cooldown: 15,
    summary: 'Wards off ambient chill and blasts a 3x3 cryo-burst (range 6) that extinguishes flames, freezes pools, and chills/freezes creatures.',
  },
  corrosive_gas: {
    id: 'corrosive_gas',
    name: 'Corrosive Gas',
    category: 'physical',
    active: true,
    targetKind: 'self',
    cooldown: 19,
    summary: 'Vent a lingering caustic cloud around you (radius 1, radius 2 at Rank 4+). You are immune; respirators halve damage and Filter Lungs scrub it.',
  },
  sunder_mind: {
    id: 'sunder_mind',
    name: 'Sunder Mind',
    category: 'mental',
    active: true,
    targetKind: 'enemy',
    cooldown: 12,
    summary: 'Psychic lance (Ego vs Mental Armor): deals 2d6+2*rank AV-bypassing damage and shreds the target\'s Mental Armor for 4 turns.',
  },
  clairvoyance: {
    id: 'clairvoyance',
    name: 'Clairvoyance',
    category: 'mental',
    active: true,
    targetKind: 'tile',
    cooldown: 21,
    summary: 'Scry any tile in the zone through solid rock, revealing tiles and creatures inside a growing radius for several turns.',
  },
  mental_mirror: {
    id: 'mental_mirror',
    name: 'Mental Mirror',
    category: 'mental',
    active: true,
    targetKind: 'self',
    cooldown: 18,
    summary: 'Passive +MA and half Brain Brine backlash. Activate for +4 bonus MA and reflect hostile psychic attacks back at their caster.',
  },
  force_wall: {
    id: 'force_wall',
    name: 'Force Wall',
    category: 'mental',
    active: true,
    targetKind: 'tile',
    cooldown: 17,
    summary: 'Project a translucent 3-tile force barrier (5 tiles at Rank 4+) that blocks movement, missiles and throws while preserving sightlines. Light passes through. Collapses under Normality.',
  },
};

export const CYBERNETIC_DEFS: Record<CyberneticId, CyberneticDef> = {
  night_vision: {
    id: 'night_vision',
    name: 'Night Vision',
    slot: 'Face',
    summary: 'Expands sight radius from 9 to 13 tiles in subterranean dark.',
  },
  carbide_hand_bones: {
    id: 'carbide_hand_bones',
    name: 'Carbide Hand Bones',
    slot: 'Hands',
    summary: 'Unarmed strikes hit with 1d8 damage and PV 7 (+2 bonus PV on all melee).',
  },
  biodynamic_power_plant: {
    id: 'biodynamic_power_plant',
    name: 'Biodynamic Power Plant',
    slot: 'Body',
    summary: '+15 Quickness, +6 Max HP, slower thirst drain, and current for Jacked weapons.',
  },
  dermal_insulation: {
    id: 'dermal_insulation',
    name: 'Dermal Insulation',
    slot: 'Body',
    summary: 'Subdermal ceramic mesh: +1 AV and full immunity to burning and freezing.',
  },
  optical_bioscanner: {
    id: 'optical_bioscanner',
    name: 'Optical Bioscanner',
    slot: 'Face',
    summary: 'Target telemetry overlay: +2 Hit on melee & missile attacks and +1 DV.',
  },
  filter_lung: {
    id: 'filter_lung',
    name: 'Filter Lung',
    slot: 'Body',
    summary: 'A ceramic membrane lung that scrubs toxins: immune to poison and to spore infections.',
  },
  spring_tendons: {
    id: 'spring_tendons',
    name: 'Spring Tendons',
    slot: 'Feet',
    summary: 'Coiled alloy tendons in both legs: +20 Move Speed.',
  },
  cranial_faraday_lattice: {
    id: 'cranial_faraday_lattice',
    name: 'Cranial Faraday Lattice',
    slot: 'Head',
    summary: 'Copper-silver skull mesh: +4 Mental Armor, half Brain Brine backlash, and shocks hostile psionics back.',
  },
  neural_coprocessor: {
    id: 'neural_coprocessor',
    name: 'Neural Co-Processor',
    slot: 'Head',
    summary: 'Cortex logic co-rail: +3 effective INT (Tinker tiers, SP, secret detection), +2 artifact examine, and +1 Bit on disassemble.',
  },
  nocturnal_thermograph: {
    id: 'nocturnal_thermograph',
    name: 'Nocturnal Thermograph',
    slot: 'Face',
    summary: 'Infrared optics: +2 sight radius, erases night vision & lost penalties, and tracks warm creatures through walls within 8 tiles.',
  },
  stabilizer_arm_locks: {
    id: 'stabilizer_arm_locks',
    name: 'Stabilizer Arm Locks',
    slot: 'Arm',
    summary: 'Gyro-locked wrist braces: +2 missile Hit, +2 missile PV, expanded 19-20 ranged crits, and immune to disarm.',
  },
  hydraulic_treads: {
    id: 'hydraulic_treads',
    name: 'Hydraulic Treads',
    slot: 'Feet',
    summary: 'Piston-driven greave mounts: +15 Move Speed, +2 PV & +1d6 impact on Charge, and heavy knockback resistance.',
  },
  intravenous_med_port: {
    id: 'intravenous_med_port',
    name: 'Intravenous Med-Port',
    slot: 'Body',
    summary: 'Subclavian injector manifold: +50% instant heal and +2 turns duration on tonics, salves, shade oil, and medical vials.',
  },
  equipment_rack: {
    id: 'equipment_rack',
    name: 'Equipment Rack',
    slot: 'Back',
    summary: 'Articulated dorsal frame: adds an extra Back slot and Utility Arm slot, plus +40 lbs carrying capacity.',
  },
  subdermal_aegis_weave: {
    id: 'subdermal_aegis_weave',
    name: 'Subdermal Aegis Weave',
    slot: 'Body',
    summary: 'Ballistic filament mesh: +2 AV, +1 DV, halves bleed duration, and wards limbs against severing.',
  },
};

// FACTION_LABELS, RitualProtocol, and FACTION_RITUAL_PROTOCOLS re-exported from ./tob/tobFactions

export type PlayMode = 'classic' | 'roleplay' | 'wander' | 'daily';
export type Morphotype = 'standard' | 'chimera' | 'esper';
export type CallingId = 'marauder' | 'gunslinger' | 'warden' | 'pilgrim' | 'tinker' | 'nomad' | 'apothecary';
export type CasteId = 'praetorian' | 'artifex' | 'syzygyrior' | 'consul' | 'hydrarch';
export type DefectId = 'amphibious' | 'brittle_bones' | 'blinking_tic' | 'sun_blind' | 'palsied_hands' | 'thin_blood';
export type StartingVillageId = 'oakhaven' | 'salt_well' | 'spindle_bazaar' | 'random_frontier';

export interface CharacterBuildConfig {
  name: string;
  playMode?: PlayMode;
  genotype: Genotype;
  morphotype?: Morphotype;
  calling?: CallingId;
  caste?: CasteId;
  attrs?: Attributes;
  mutations: MutationId[];
  defects?: DefectId[];
  unstableGenome?: number;
  cybernetic: CyberneticId | null;
  startingVillage?: StartingVillageId;
  customSeed?: string;
  /**
   * Act III step 6: the Ontological Fugitive, over any build. The screen offers it only once tobUnlocks says so;
   * the engine does not ask, so scripts start one with `{ ...DEFAULT_BUILD, fugitive: true }`.
   */
  fugitive?: boolean;
}

export interface LiquidPool {
  kind: LiquidKind;
  drams: number;
}

export type WallMaterial = 'salt' | 'stone' | 'chrome';

/** Whose stores these are. Opening them is theft, unless that villager has shared water with you. */
export interface ContainerOwner {
  faction: FactionId;
  label: string;
  npcId?: string;
}

export interface TileCell {
  kind: TileKind;
  material?: WallMaterial;
  wallHp?: number;
  maxWallHp?: number;
  iceTurns?: number;
  isHiddenCache?: boolean;
  isBecomingNook?: boolean;
  isAscensionPylon?: boolean;
  liquid: LiquidPool | null;
  fireTurns?: number;
  /** Post-audit: the creature (never the pilgrim's side) that lit this fire, carried as it spreads. Absent: the
   *  pilgrim's fire, or nobody's. Read only while `fireTurns` is up. */
  fireBy?: string;
  normalityTurns?: number;
  /** Phase 13.3: translucent solid barrier projected by Force Wall. */
  forceWallTurns?: number;
  /** Phase 13.3: lingering caustic cloud emitted by Corrosive Gas. */
  gasTurns?: number;
  gasDmg?: number;
  /** Quirk batch 5: steam from water meeting fire or lava. Blocks sight (isSightBlocked), never steps or shots. */
  steamTurns?: number;
  /** Act III: rust mist from a vent under the Sump. Hides nothing; eats unkept steel. */
  mistTurns?: number;
  /** Act III: a sanctum floor tile the Cistern-Mind floods and drains on its cycle. */
  sluice?: boolean;
  glyphVariant: number;
  shrineSultanIdx?: number;
  shrineInspected?: boolean;
  feature?: TileFeature;
  /** Phase 12.3: settlement cistern/pool water; scooping it under watch is theft. */
  civicWater?: boolean;
  /** Phase 13.1: searchable container contents (pre-rolled 'floor'-mode loot); emptied once opened. */
  container?: { loot: TobItem[]; opened?: boolean; owner?: ContainerOwner; forced?: boolean };
  /** True while a door stands open (kind 'floor') and can be shut again; false once it is smashed. */
  openDoor?: boolean;
  /** Burned out (tobFire): ash that will not catch again. */
  scorched?: boolean;
}

export interface Attributes {
  str: number;
  agi: number;
  tou: number;
  int: number;
  wil: number;
  ego: number;
}

export interface TobItem {
  id: string;
  name: string;
  kind: 'weapon' | 'armor' | 'consumable' | 'waterskin' | 'relic' | 'limb' | 'ammo';
  slot?: BodyPartSlot;
  sultanIdx?: number;
  loreText?: string;
  isBook?: boolean;
  bookRead?: boolean;
  bookTitle?: string;
  bookExcerpt?: string;
  bookEra?: string;
  bookAuthor?: string;
  glyph: string;
  color: string;
  spriteSlug?: string;
  diceCount?: number;
  diceSides?: number;
  dmgBonus?: number;
  basePV?: number;
  maxPV?: number;
  hitBonus?: number;
  canDismember?: boolean;
  isPickaxe?: boolean;
  weight?: number;
  isTradeGood?: boolean;
  exoticPhial?: LiquidKind;
  isSprayABrain?: boolean;
  av?: number;
  dv?: number;
  healHp?: number;
  waterDrams?: number;
  /** Phase 13.2: utility vessel (kind 'waterskin'). One liquid at a time; see tobLiquids VESSEL_DEFS. */
  vesselKind?: VesselKind;
  liquidKind?: LiquidKind | null;
  liquidDrams?: number;
  liquidCapacity?: number;
  isRanged?: boolean;
  weaponClass?: WeaponClass;
  ammoKind?: AmmoKind;
  ammoCount?: number;
  ingredientKind?: IngredientKind;
  recoilerKind?: 'oakhaven';
  cyberneticId?: CyberneticId;
  tonicKind?: 'salve' | 'ubernostrum' | 'shade' | 'cure';
  grenadeKind?: 'thermal' | 'freeze' | 'acid' | 'normality' | 'vortex' | 'emp' | CatalogGrenadeKind;
  isEatersNectar?: boolean;
  isBrainBrine?: boolean;
  isOntologicalAnchor?: boolean;
  isCloningDraught?: boolean;
  isMetamorphicPolygel?: boolean;
  unidentified?: boolean;
  unidentifiedName?: string;
  mod?: WeaponModKind;
  mods?: WeaponModKind[];
  powerCell?: PowerCellKind;
  cellCharge?: number;
  bricked?: boolean;
  isCreditWedge?: boolean;
  valueDrams: number;
  description: string;
  x?: number;
  y?: number;
  isVibro?: boolean;
  /** Phase 21 item rules, one per family; see tobOutfit. */
  volley?: number;
  offhand?: boolean;
  aimBonus?: number;
  wayfinding?: number;
  quicknessBonus?: number;
  moveSpeedBonus?: number;
  egoBonus?: number;
  maBonus?: number;
  intBonus?: number;
  wilBonus?: number;
  touBonus?: number;
  agiBonus?: number;
  strBonus?: number;
  fovBonus?: number;
  respirator?: boolean;
  thermalResist?: boolean;
  consumableEffect?: CatalogConsumableEffect;
  grantsExtraHands?: boolean;
  gadgetKind?: GadgetKind;
  disguiseFaction?: FactionId;
  dataDiskRecipeId?: TinkerRecipeId;
  /** Phase 12.3: town property lying on the ground. Cleared once it changes hands. */
  ownerFaction?: FactionId;
  ownerLabel?: string;
  /**
   * Quirk batch 5: taken from this faction's stores. It stays through the pack, a drop, a companion's hands and
   * being worn; only a fence, or putting it back in that faction's own store, clears it.
   */
  stolenFrom?: FactionId;
  /** Quirk batch 6: an archive rubbing of this Sultan's epitaph. Carried, it gives the name (never the relic's pull). */
  rubbingOf?: number;
  /** Set when the pilgrim drops this item so auto-explore leaves it where it lies. */
  droppedByPlayer?: boolean;
  /** Set when fitted mods are fully counted in this item's own stats. */
  modRules?: number;
  /** Worn, it counts as a burning light (see isPlayerLit). */
  lightSource?: boolean;
  /** Id of the errand this belongs to. It cannot be sold or broken down. */
  questId?: string;
  /** Phase 23: corroded metal. Penalties come from getRustPenalty where stats are read, never baked in. */
  rusted?: boolean;
  /** Quirk batch 8: a body. How fresh it is comes from `corpse.diedTurn` (tobCorpses), never stored. */
  corpse?: CorpseInfo;
  /** The Fugitive's shard, and what it becomes: it cannot be taken off, dropped or copied (tobFugitive). */
  bound?: LedgerMark;
}

export interface BodyPart {
  id: string;
  label: string;
  slot: BodyPartSlot;
  severable: boolean;
  severed: boolean;
  regrowTurns: number;
  equipped: TobItem | null;
  grantedByItemId?: string;
  grantedByCyberneticId?: string;
}

export interface ActiveAbilityState {
  id: MutationId;
  cooldownLeft: number;
  charges: number;
  maxCharges: number;
  rechargeCounter: number;
}

export interface TobActor {
  id: string;
  name: string;
  isPlayer: boolean;
  isFollower?: boolean;
  /** Companion told to hold. Names the zone, so the order lapses as soon as they leave it. */
  holdZone?: string;
  /** Companion order: strike only what the pilgrim marks (target lock), wherever they go. */
  standDown?: boolean;
  /** Attribute points the pilgrim has earned and not yet spent. */
  attributePoints?: number;
  isMerchant?: boolean;
  waterRitualDone?: boolean;
  shopStock?: TobItem[];
  /** Turn this merchant last took on stock; undefined means never (or a pre-11.2 save). */
  lastRestockTurn?: number;
  merchantSpecialty?: MerchantSpecialty;
  npcService?: NpcServiceKind;
  npcQuote?: string;
  /** Phase 20: what they say when no quest puts other words in their mouth. Set the first time you talk. */
  homeQuote?: string;
  /** Phase 20: names already spoken in the Cherub's hearing, so each costs it a plate only once. */
  namesSpoken?: number;
  faction: FactionId;
  genotype?: Genotype;
  mutations: MutationId[];
  cybernetic: CyberneticId | null;
  abilities: ActiveAbilityState[];
  bodyParts: BodyPart[];
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  attrs: Attributes;
  baseAV: number;
  baseDV: number;
  quickness: number;
  moveSpeed?: number;
  energy: number;
  level: number;
  xp: number;
  xpReward: number;
  glyph: string;
  color: string;
  spriteSlug?: string;
  naturalWeapon: {
    name: string;
    diceCount: number;
    diceSides: number;
    basePV: number;
    maxPV: number;
  };
  inventory: TobItem[];
  waterDrams: number;
  thirst: number;
  /** Phase 13.1: turns of carried flare-light left; lifts the surface night vision penalty. */
  lightTurns?: number;
  bleedTurns: number;
  ammo: number;
  ammoPool?: Record<AmmoKind, number>;
  skillPoints?: number;
  spRemainder?: number;
  skills?: SkillId[];
  knownTinkerRecipes?: TinkerRecipeId[];
  stance?: LongBladeStance;
  cleavePenalty?: number;
  stunTurns?: number;
  flasks?: Partial<Record<LiquidKind, number>>;
  mealBuff?: MealBuff | null;
  installedCybernetics?: CyberneticId[];
  mutationPoints?: number;
  mutationRanks?: Partial<Record<MutationId, number>>;
  morphotype?: Morphotype;
  calling?: CallingId;
  caste?: CasteId;
  defects?: DefectId[];
  unstableGenome?: number;
  forceBubbleTurns?: number;
  phaseTurns?: number;
  /** Phase 13.3: active Mental Mirror turns (+MA and reflects hostile psionics). */
  mentalMirrorTurns?: number;
  /** Phase 13.3: temporary Mental Armor shred inflicted by Sunder Mind. */
  maPenalty?: number;
  maPenaltyTurns?: number;
  isLegendary?: boolean;
  lovedBy?: FactionId[];
  hatedBy?: FactionId[];
  waterBonded?: boolean;
  ritualLoreTraded?: boolean;
  oathbreaker?: boolean;
  /** A 'decoy' is made of light: it stands where it was cast and never strikes. */
  aiRole?: 'melee' | 'turret' | 'puffer' | 'skirmisher' | 'boss' | 'decoy';
  /** Phase 17: what a skirmisher looses, if not the zealots' sun-bolt. */
  bolt?: CreatureBolt;
  isBoss?: boolean;
  /** Which boss this is (Act III groundwork). Missing on a boss means the Cherub (saves before it). */
  bossId?: BossId;
  rangedRange?: number;
  specialCooldown?: number;
  sprintTurns: number;
  sprintCooldown: number;
  salveTurns: number;
  shadeTurns: number;
  temp: number;
  burnTurns: number;
  /** Post-audit: who set this creature alight, when it was not the pilgrim's side (see `TileCell.fireBy`). */
  burnBy?: string;
  freezeTurns: number;
  poisonTurns: number;
  glotrot: boolean;
  glowcrust: boolean;
  bits: number;
  bitLocker?: BitLocker;
  licenseTier?: number;
  learnedBlueprints?: string[];
  /** Arts (tobArts): taught only by their masters, after a trial. */
  arts?: ArtId[];
  hitFlash: number;
  aiState: 'idle' | 'hunting';
  lastSeenPlayer: { x: number; y: number } | null;
  naturalAV?: number;
  customMeal?: CustomMealBuff | null;
  isDormantBody?: boolean;
  combatCooldowns?: CombatCooldowns;
  bossPhase?: number;
  /** Carries an Act II part: always hostile to the pilgrim, whatever their standing, but not a boss. */
  isGuardian?: boolean;
  /** Act III: a Templar auditor under the audit's truce, at peace with the pilgrim's side until provoked. */
  auditTruce?: boolean;
  /** Usurp: an Eater machine under the pilgrim's orders (areActorsHostile). Set by keepLedgerTerms. */
  ledgerSworn?: boolean;
  /** Sent for the Fugitive: `new` until the pilgrim has been told. */
  purge?: 'new' | 'heard';
  /**
   * Act III, the Flood: holds a place (tile index) and leaves it only for a foe within HOLD_REACH, or once hurt.
   * `brood` crabs gather where one of them feeds and go to `wallow` while calmed; a `watch` leaves its place
   * for the pilgrim's side on sight.
   */
  holds?: { post: number; wallow?: number; brood?: boolean; watch?: boolean };
  /** Quirk batch 8: woken by Spray-a-Brain. `material` for fire, `crumblesAt` for a risen corpse's last turn. */
  animated?: { material: AnimateMaterial; rooted?: boolean; crumblesAt?: number };
  /**
   * Quirk batch 8: a carrion feeder at a corpse: turns left, its health when it began (a wound stops it), and
   * what it set down to eat (picked back up after a full meal, if it is still lying there).
   */
  feeding?: { turnsLeft: number; hpAtStart: number; corpseId: string; setDown?: { x: number; y: number; ids: string[] } };
  /** Fights in a stratum's feud (tobFeuds): the rival side, and the feud's key in `state.feudAid`. */
  feud?: { rival: FactionId; key: string; waiting?: boolean; heard?: string };
  /** Quirk batch 5: turns left at peace with the player side after drinking fresh water poured for it. */
  calmTurns?: number;
  /** Quirk batch 6: asleep at their sleeping spot (town routine, see followRoutine). */
  asleep?: boolean;
  /** Awake whatever the hour until this turn (woken by a bump or a noise). */
  wokeUntil?: number;
  /** Where this townsperson works (tile index), set the first time their routine runs. */
  post?: number;
  /** This purse has been lifted once already. */
  purseLifted?: boolean;
  /** A water-bond broken by a caught hand: they will never pour for the pilgrim again. */
  bondBroken?: boolean;
  /** Quirk batch 7: the pilgrim has tried once to talk this provoked person down. */
  talkDownTried?: boolean;
  /** Quirk batch 7: the standoff card has opened once for them; after that a bump strikes. */
  talkDownOffered?: boolean;
  /** Quirk batch 7: the pilgrim has reached into this mind once for the Fourth Name. */
  mindPulled?: boolean;
  /** A score to settle with this actor id, stronger than any standing (areActorsHostile). */
  grudgeId?: string;
  /** Quirk batch 5: provoked by a crime done in this host's body; forgiven when the pilgrim goes home. */
  blamesHost?: string;
  /** The Cherub's telegraphed Gilded Reaping: the tiles it will strike, and the turn it raised the halberd. */
  /** A telegraphed blow: raised on `turn`, lands on `firesAt` (read `getStrikeTurn`; missing means turn + 1). */
  windup?: { turn: number; tiles: number[]; firesAt?: number; kind?: 'blast' | 'sweep' } | null;
  /** Until this turn, no second limb is taken from one of the pilgrim's side (`getSeverChance`). */
  limbGuardUntil?: number;
  /** A Chrome Pyramid's forcefield: the turn it last went down, while it is down. */
  shieldDownAt?: number;
  /** Cherub turns until it can raise the Gilded Reaping again. */
  reapCooldown?: number;
  isTemporalClone?: boolean;
  temporalTurnsLeft?: number;
  /** Set while held by Beguiling (as opposed to hired, recruited or summoned followers). */
  beguiled?: { fromFaction: FactionId; sinceTurn: number; bonusHp: number };
  /** Phase 12.3: personally wronged by the player; hostile to the player side whatever its faction thinks. */
  provoked?: boolean;
  /** Phase 12.3: crime tally, kept on the pilot body (see getPilotBody). Deep-copied in cloneForMutation. */
  crimes?: CrimeRecord;
}

export interface LogEntry {
  id: number;
  turn: number;
  text: string;
  tone: LogTone;
}

export type TobAudioCue =
  | 'step'
  | 'hit'
  | 'crit'
  | 'miss'
  | 'clang'
  | 'hurt'
  | 'kill'
  | 'pickup'
  | 'drink'
  | 'stairs'
  | 'death'
  | 'mutation'
  | 'sever'
  | 'fire';

export interface SultanRecord {
  index: number;
  name: string;
  epithet: string;
  era: string;
  faction: FactionId;
  relicName: string;
  deeds: string[];
  domains?: SultanDomain[];
  hatedFaction?: FactionId;
  historicSiteName?: string;
  historicSiteCoords?: { x: number; y: number };
  /** Act III groundwork (tobDeeds): favours with strings attached, and the lease lines. */
  laterDeeds?: SultanDeed[];
}

/** Act III: where the Weir's reckoning stands. Every flag only ever goes from unset to true. */
export interface SumpState {
  /** The turn the chime sounds and the Deep Sump is charted. */
  chimeAt: number;
  charted?: boolean;
  /** The Flood: the Zealots' anathema has been read, once (tobSump). */
  anathema?: boolean;
  /** The audit band and the plug's keeper are placed (on first arrival). */
  bandPlaced?: boolean;
  /** Inspection clearance bought: the cordon lets the pilgrim through. */
  cleared?: boolean;
  /** The cordon's one warning has been given. */
  warned?: boolean;
  /** What is left of the Bio-Plug, once it has been cut at. */
  plugHp?: number;
  plugOpen?: boolean;
  nameKnown?: boolean;
  namePath?: 'deeds' | 'insight' | 'folio' | 'pulled';
  /** The lease-stone heard the name: the shaft is drained. */
  drained?: boolean;
  gateOpen?: boolean;
  // Step 3: the strata under the Sump.
  /** The side of the Spillway's feud the pilgrim last fought for, and whether its survivors now hold the stairs. */
  spillwaySide?: FactionId;
  spillwayHeld?: boolean;
  governorHp?: number;
  /** The Manifold Governor is broken: the vents go cold and the sanctum's mist and sluices slow. */
  governorBroken?: boolean;
  /** The Null Name was spoken in the Cistern-Mind's sight: its ward is gone. */
  nameSpoken?: boolean;
  /** Turns of work at the console, and the turn of the last. */
  consoleWork?: number;
  consoleWorkTurn?: number;
  /** How the Cistern-Mind was silenced. */
  mindSilenced?: 'broken' | 'override';
  // Step 4: the verdict on the lease.
  verdict?: SumpVerdict;
  /** Who holds a ratified lease's ledger. */
  ledger?: SumpLedger;
  /** The Act III card has been closed. */
  verdictCardClosed?: boolean;
}

export interface TobQuest {
  id: string;
  title: string;
  giver: string;
  description: string;
  /** 'errand' progress: 1 = spoken to the giver, 2 = item in hand, 3 = returned. 'main' progress: see MAIN_STEP. */
  kind: 'main' | 'act2' | 'act3' | 'errand' | 'relic' | 'shrines' | 'depth' | 'hunt' | 'fetch' | 'deliver' | 'trial';
  /** Trials (tobArts): the art a master teaches once the trial's deeds are done. */
  artId?: ArtId;
  /** Phase 20: taken from a townsperson, who pays when you come back (a delivery pays on arrival). */
  contract?: boolean;
  /** Phase 20: overworld tile and stratum the work is at, until it is done and the way leads home. */
  placeX?: number;
  placeY?: number;
  placeDepth?: number;
  /** Hunts: the creature's plain name. */
  quarry?: string;
  /** Recoveries and deliveries: the thing, and who signs for it. */
  itemName?: string;
  itemDescription?: string;
  toName?: string;
  /** Said when the work is paid for. */
  thanks?: string;
  /** Rubbings: shrines already read when the work was taken. */
  baseline?: number;
  /** The lost thing or the pack has been put in its stratum. */
  placed?: boolean;
  /** Times a hunt's den has been restocked after wildlife killed the quarry (at most HUNT_DEN_REFILLS). */
  refills?: number;
  /** Hunts: quarry beguiled or recruited rather than killed (they count as progress too). */
  spared?: number;
  /** Runaway hunts: extra drams for each one spared. */
  sparedBonus?: number;
  /** Recoveries: on the stratum's floor, carried by something there, or on a stall in a town (see tobQuests). */
  whereLost?: RecoveryVariant;
  stallPrice?: number;
  /** Carried recoveries: what picked the thing up (set when it is placed). */
  carrierName?: string;
  /** Deliveries: someone in a third town who buys parcels that never arrive. */
  fence?: { name: string; x: number; y: number; town: string; drams: number };
  /** Deliveries: the parcel was opened on the way. */
  parcelOpened?: boolean;
  /** Standing with the Water Guild on completion (50 unless set). */
  rewardRep?: number;
  /** Left off the map by the pilgrim. */
  unmarked?: boolean;
  /** Errands: what the journal says at each step, and the overworld tile they belong to. */
  steps?: string[];
  homeX?: number;
  homeY?: number;
  settlementId?: SettlementId;
  targetCount: number;
  progress: number;
  rewardDrams: number;
  rewardXp: number;
  completed: boolean;
  targetSultanIdx?: number;
}

export interface CachedZone {
  zoneName: string;
  biomeTint: string;
  /** Phase 24A: this zone's map size; missing in older saves (40x25). */
  mapW?: number;
  mapH?: number;
  biome?: OverworldBiome;
  owX?: number;
  owY?: number;
  subX?: number;
  subY?: number;
  depth?: number;
  tiles: TileCell[];
  explored: Uint8Array;
  enemies: TobActor[];
  groundItems: TobItem[];
  playerX: number;
  playerY: number;
}

export interface TobGameState {
  seed: string;
  /** Phase 24A: the live local map's size (see getMapDims; missing in older saves, which were 40x25). */
  mapW?: number;
  mapH?: number;
  rngState: number;
  turn: number;
  viewMode: 'overworld' | 'local';
  overworld: OverworldTile[];
  zoneCache: Record<string, CachedZone>;
  sultans: SultanRecord[];
  /** Act III groundwork: the water-lease the Fourth Sultan signed, and with whom (tobDeeds). */
  lease?: LeaseRecord | null;
  quests: TobQuest[];
  discoveredLoreIds: string[];
  /** Count of Sultan Shrines the player has inspected (quest progress). */
  shrinesInspected?: number;
  /** Codices read for the first time (they count toward rubbings contracts). */
  codicesRead?: number;
  /** Standing each feud (by key) has paid the pilgrim for taking its side (tobFeuds). */
  feudAid?: Record<string, number>;
  /** Phase 20: Sultans (by index) whose relic has been held and whose name is therefore known for good. */
  sultanNames?: number[];
  /** Phase 20: the Chrome Cherub is dead, and with it every Sanctum in Tob stands open. */
  cherubBroken?: boolean;
  /** Sultans (by index) whose named relic has been made this run. Each exists once (see `isFloorRelicFree`). */
  relicsMinted?: number[];
  /** Act II: the Fourth Sultan's override name has been uncovered. */
  fourthNameKnown?: boolean;
  /** How the Fourth Name was learned (water-bonds, the slate at a shrine, or bought). */
  fourthNamePath?: FourthNamePath | null;
  /** How many souls the pilgrim has shared water with, ever. Two give the Fourth Name in Act II. */
  waterBondCount?: number;
  /** Quirk batch 6: the zone whose townsfolk were last settled into their routine (cleared by installZoneMap). */
  routineZoneKey?: string;
  /** The chrome conduit on the Cherub's stratum: placed once; broken, the Reaping comes half as often. */
  conduitPlaced?: boolean;
  conduitBroken?: boolean;
  /** Act II: player bumped the Ascension Pylon and is choosing an ending. */
  pylonPromptOpen?: boolean;
  /** Act III: the Verdict Console's choice is on screen. */
  verdictPromptOpen?: boolean;
  /** Act II: which ending the pilgrim chose at the Ascension Pylon. */
  pylonEnding?: PylonEnding | null;
  /** Act III step 6: this pilgrim is an Ontological Fugitive (tobFugitive). */
  fugitive?: boolean;
  /** Act III (tobSump): the Deep Sump's chime, audit and seals. Copy-on-write: replace, never mutate. */
  sump?: SumpState;
  /** When true, auto-explore skips heavy mundane gear (>= 8#) on the floor. */
  autoLootSkipHeavy?: boolean;
  /** Phase 22: the one-time "Ctrl + direction digs" hint has been shown. */
  digHintShown?: boolean;
  owX: number;
  owY: number;
  subX?: number;
  subY?: number;
  retinue?: TobActor[];
  isLost: boolean;
  lostTurns: number;
  /** Phase 17: something noticed off the trail on this overworld tile, waiting for the pilgrim to look or walk on. */
  roadOffer?: RoadOffer | null;
  /** Phase 17: overworld legs left that nothing may interrupt. */
  roadCalm?: number;
  /** The turn the pilgrim last walked off one surface map onto the next; cleared by any step on the world map. */
  hikeSince?: number;
  /** Phase 17: which standing rules this save was last played under. */
  repRules?: number;
  /** Phase 12.3: "turn:x:y:what" of the last theft warning; a second identical attempt goes through. */
  theftWarnKey?: string | null;
  depth: number; // 0 = Surface, 1+ = Subterranean Strata
  zoneName: string;
  biomeTint: string;
  factionRep: Record<FactionId, number>;
  activeTradeNpcId: string | null;
  /** Phase 23: the person whose dialogue card is open. Trade opens from it (performOpenTrade). */
  activeTalkNpcId?: string | null;
  /** Phase 23: the container whose window is open, keyed to the zone it stands in. Never saved. */
  openContainer?: { x: number; y: number; zoneKey: string } | null;
  tiles: TileCell[];
  visible: Uint8Array;
  explored: Uint8Array;
  player: TobActor;
  enemies: TobActor[];
  groundItems: TobItem[];
  logs: LogEntry[];
  nextId: number;
  gameOver: boolean;
  deathCause: string | null;
  victory?: boolean;
  victoryDismissed?: boolean;
  victorySummary?: string | null;
  playMode?: PlayMode;
  startingVillage?: StartingVillageId;
  visitedZoneKeys?: string[];
  pendingAudio: TobAudioCue[];
  recentPopups: Array<{ x: number; y: number; text: string; color: string }>;
  /** Phase 16: shots loosed by the last action, for the effects layer only. Transient, like recentPopups. */
  recentShots?: TobShot[];
  domination?: DominationLink | null;
  lockedTargetId?: string | null;
  vortices?: SpaceTimeVortex[];
  /** Phase 13.3: active Clairvoyance remote scrying window. */
  clairvoyance?: { x: number; y: number; radius: number; turnsLeft: number } | null;
}

// ============================================================================
// Seeded PRNG
// ============================================================================
export function hashSeed(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) || 0x9e3779b9;
}

export function nextRand(state: { rngState: number }): number {
  let t = (state.rngState = (state.rngState + 0x6d2b79f5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function randInt(state: { rngState: number }, min: number, max: number): number {
  return min + Math.floor(nextRand(state) * (max - min + 1));
}

export function pickOne<T>(state: { rngState: number }, list: readonly T[]): T {
  return list[Math.floor(nextRand(state) * list.length)];
}

export function idxOf(x: number, y: number): number {
  return y * MAP_W + x;
}

export function owIdxOf(x: number, y: number): number {
  return y * OW_W + x;
}

export function inBounds(x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < MAP_W && y < MAP_H;
}

export interface MapDims {
  w: number;
  h: number;
}

/** Points the engine at a map of this size. */
export function bindMapDims(w: number, h: number): void {
  MAP_W = w;
  MAP_H = h;
}

/** The size a newly generated zone gets: surface (towns and landmarks included) 64x40, every stratum 56x36. */
export function getZoneDims(depth: number): MapDims {
  return depth > 0 ? { w: STRATUM_MAP_W, h: STRATUM_MAP_H } : { w: SURFACE_MAP_W, h: SURFACE_MAP_H };
}

/** A map's size from its cell count, for saves that never recorded one (all 40x25 before Phase 24A). */
export function inferMapDims(cells: number | undefined): MapDims {
  for (const d of [
    { w: SURFACE_MAP_W, h: SURFACE_MAP_H },
    { w: STRATUM_MAP_W, h: STRATUM_MAP_H },
  ]) {
    if (cells === d.w * d.h) return d;
  }
  return { w: LEGACY_MAP_W, h: LEGACY_MAP_H };
}

/** The live map's size for this state. */
export function getMapDims(state: { mapW?: number; mapH?: number; tiles?: readonly unknown[] }): MapDims {
  if (state.mapW && state.mapH && (!state.tiles || state.tiles.length === state.mapW * state.mapH)) {
    return { w: state.mapW, h: state.mapH };
  }
  return inferMapDims(state.tiles?.length);
}

/** Binds the engine to this state's map. The UI calls it once per render; every action does it on cloning. */
export function bindStateMap(state: { mapW?: number; mapH?: number; tiles?: readonly unknown[] }): MapDims {
  const d = getMapDims(state);
  bindMapDims(d.w, d.h);
  return d;
}

/** Runs `fn` against a map of another size and rebinds the previous one afterwards. */
export function withMapDims<T>(w: number, h: number, fn: () => T): T {
  const prevW = MAP_W;
  const prevH = MAP_H;
  bindMapDims(w, h);
  try {
    return fn();
  } finally {
    bindMapDims(prevW, prevH);
  }
}

export function isWalkableTile(kind: TileKind): boolean {
  return (
    kind !== 'wall' &&
    kind !== 'pillar' &&
    kind !== 'shrine' &&
    kind !== 'door' &&
    kind !== 'vault_door' &&
    kind !== 'furniture'
  );
}

export function isOpaqueTile(kind: TileKind): boolean {
  return kind === 'wall' || kind === 'pillar' || kind === 'door' || kind === 'vault_door';
}

/** Quirk batch 5: what stops an eye: anything opaque, or a cloud of steam. */
export function isSightBlocked(tile: TileCell): boolean {
  return isOpaqueTile(tile.kind) || (tile.steamTurns ?? 0) > 0;
}

export function attrMod(score: number): number {
  return Math.floor((score - 16) / 2);
}

export function isHostileToPlayer(state: TobGameState, actor: TobActor): boolean {
  if (actor.isPlayer || actor.isFollower || actor.isDormantBody) return false;
  const effRep = buildEffectiveFactionRep(state.factionRep, state.player, state.sultans);
  return areActorsHostile(state.player, actor, effRep);
}

// ============================================================================
// Body Parts Builder
// ============================================================================
export function buildBodyParts(
  hasMultipleArmsOrMutations: boolean | MutationId[],
  cybernetics: readonly CyberneticId[] = []
): BodyPart[] {
  const muts = Array.isArray(hasMultipleArmsOrMutations)
    ? hasMultipleArmsOrMutations
    : hasMultipleArmsOrMutations
      ? (['multiple_arms'] as MutationId[])
      : [];
  return buildAnatomyParts(muts, cybernetics) as BodyPart[];
}

// ============================================================================
// Item & Enemy Templates
// ============================================================================
interface ItemTemplate {
  name: string;
  kind: TobItem['kind'];
  slot?: BodyPartSlot;
  glyph: string;
  color: string;
  spriteSlug?: string;
  diceCount?: number;
  diceSides?: number;
  dmgBonus?: number;
  basePV?: number;
  maxPV?: number;
  hitBonus?: number;
  canDismember?: boolean;
  isPickaxe?: boolean;
  weight?: number;
  isTradeGood?: boolean;
  exoticPhial?: LiquidKind;
  isSprayABrain?: boolean;
  av?: number;
  dv?: number;
  healHp?: number;
  waterDrams?: number;
  /** Phase 13.2: utility vessel (kind 'waterskin'). One liquid at a time; see tobLiquids VESSEL_DEFS. */
  vesselKind?: VesselKind;
  liquidKind?: LiquidKind | null;
  liquidDrams?: number;
  liquidCapacity?: number;
  isRanged?: boolean;
  weaponClass?: WeaponClass;
  ammoKind?: AmmoKind;
  ammoCount?: number;
  ingredientKind?: IngredientKind;
  recoilerKind?: 'oakhaven';
  cyberneticId?: CyberneticId;
  tonicKind?: 'salve' | 'ubernostrum' | 'shade' | 'cure';
  grenadeKind?: 'thermal' | 'freeze' | 'acid' | 'normality' | 'vortex' | 'emp' | CatalogGrenadeKind;
  isEatersNectar?: boolean;
  isBrainBrine?: boolean;
  isOntologicalAnchor?: boolean;
  isCloningDraught?: boolean;
  isMetamorphicPolygel?: boolean;
  unidentified?: boolean;
  unidentifiedName?: string;
  mod?: WeaponModKind;
  mods?: WeaponModKind[];
  powerCell?: PowerCellKind;
  cellCharge?: number;
  isCreditWedge?: boolean;
  valueDrams: number;
  minDepth: number;
  description: string;
  isVibro?: boolean;
  volley?: number;
  offhand?: boolean;
  aimBonus?: number;
  wayfinding?: number;
  quicknessBonus?: number;
  moveSpeedBonus?: number;
  egoBonus?: number;
  maBonus?: number;
  intBonus?: number;
  wilBonus?: number;
  touBonus?: number;
  agiBonus?: number;
  strBonus?: number;
  fovBonus?: number;
  respirator?: boolean;
  thermalResist?: boolean;
  consumableEffect?: CatalogConsumableEffect;
  grantsExtraHands?: boolean;
  gadgetKind?: GadgetKind;
  disguiseFaction?: FactionId;
  dataDiskRecipeId?: TinkerRecipeId;
  rarity?: LootRarity;
  lootTags?: LootTag[];
}

export const ITEM_TEMPLATES: ItemTemplate[] = [
  {
    name: 'Bronze Dagger',
    kind: 'weapon',
    slot: 'hand',
    glyph: '/',
    color: '#d97706',
    diceCount: 1,
    diceSides: 4,
    basePV: 4,
    maxPV: 6,
    hitBonus: 1,
    valueDrams: 8,
    minDepth: 0,
    description: 'Light bronze blade. Quick to land, modest penetration.',
  },
  {
    name: 'Iron Short Sword',
    kind: 'weapon',
    slot: 'hand',
    glyph: '/',
    color: '#cbd5e1',
    diceCount: 1,
    diceSides: 6,
    basePV: 5,
    maxPV: 7,
    valueDrams: 14,
    minDepth: 0,
    description: 'Reliable forged iron edge. Balanced AV penetration.',
  },
  {
    name: 'Bone Cleaver',
    kind: 'weapon',
    slot: 'hand',
    glyph: ')',
    color: '#f5e6c8',
    diceCount: 1,
    diceSides: 8,
    basePV: 5,
    maxPV: 8,
    canDismember: true,
    valueDrams: 18,
    minDepth: 0,
    description: 'Jagged ossuary axe. Can sever limbs on crits or heavy penetrations.',
  },
  {
    name: 'Carbide Longblade',
    kind: 'weapon',
    slot: 'hand',
    glyph: '/',
    color: '#38bdf8',
    diceCount: 1,
    diceSides: 8,
    dmgBonus: 1,
    basePV: 7,
    maxPV: 10,
    hitBonus: 1,
    valueDrams: 34,
    minDepth: 1,
    description: 'Blue-sheen carbide edge capable of piercing heavy carapace.',
  },
  {
    name: 'Folded Carbide Battleaxe',
    kind: 'weapon',
    slot: 'hand',
    glyph: ')',
    color: '#22d3ee',
    diceCount: 2,
    diceSides: 6,
    basePV: 8,
    maxPV: 11,
    canDismember: true,
    valueDrams: 48,
    minDepth: 2,
    description: 'Heavy mono-edged war axe built to cleave bone and sever limbs.',
  },
  {
    name: 'Buckler of Ribs',
    kind: 'armor',
    slot: 'arm',
    glyph: '[',
    color: '#e6d5a7',
    av: 1,
    dv: 1,
    valueDrams: 12,
    minDepth: 0,
    description: 'Bound ribcage buckler strapped to the forearm. +1 AV, +1 DV.',
  },
  {
    name: 'Salt-Cured Leather',
    kind: 'armor',
    slot: 'body',
    glyph: '[',
    color: '#b45309',
    av: 2,
    dv: 0,
    valueDrams: 16,
    minDepth: 0,
    description: 'Stiff hide vest cured in brine. +2 AV.',
  },
  {
    name: 'Chitin Carapace',
    kind: 'armor',
    slot: 'body',
    glyph: '[',
    color: '#a3e635',
    av: 4,
    dv: -1,
    valueDrams: 32,
    minDepth: 1,
    description: 'Layered insectoid plates. +4 AV, -1 DV.',
  },
  {
    name: 'Skullcap Helm',
    kind: 'armor',
    slot: 'head',
    glyph: '^',
    color: '#94a3b8',
    av: 1,
    dv: 0,
    valueDrams: 14,
    minDepth: 0,
    description: 'Riveted iron dome. +1 AV.',
  },
  {
    name: 'Bone Visor',
    kind: 'armor',
    slot: 'face',
    glyph: '"',
    color: '#f1f5f9',
    av: 1,
    dv: 0,
    valueDrams: 16,
    minDepth: 0,
    description: 'Carved marrow mask shielding the face. +1 AV.',
  },
  {
    name: 'Woven Ash Cloak',
    kind: 'armor',
    slot: 'back',
    glyph: '(',
    color: '#a78bfa',
    av: 0,
    dv: 2,
    valueDrams: 20,
    minDepth: 0,
    description: 'Billowing cinder-cloth mantle. +2 DV.',
  },
  {
    name: 'Stalker Wraps',
    kind: 'armor',
    slot: 'feet',
    glyph: ']',
    color: '#a8a29e',
    av: 0,
    dv: 2,
    valueDrams: 15,
    minDepth: 0,
    description: 'Silent woven boots for slick cave stone. +2 DV.',
  },
  {
    name: 'Short Bow',
    kind: 'weapon',
    slot: 'missile',
    glyph: '}',
    color: '#d97706',
    isRanged: true,
    diceCount: 1,
    diceSides: 6,
    basePV: 5,
    maxPV: 7,
    hitBonus: 1,
    valueDrams: 16,
    minDepth: 0,
    description: 'Recurve salt-wood bow. Fires arrows at any visible foe ([X] Fire).',
  },
  {
    name: 'Issachar Rifle',
    kind: 'weapon',
    slot: 'missile',
    glyph: '}',
    color: '#cbd5e1',
    isRanged: true,
    diceCount: 1,
    diceSides: 10,
    basePV: 7,
    maxPV: 9,
    hitBonus: 2,
    valueDrams: 36,
    minDepth: 1,
    description: 'Long-barreled slug rifle. High penetration at range ([X] Fire).',
  },
  {
    name: 'Laser Pistol',
    kind: 'weapon',
    slot: 'missile',
    glyph: '}',
    color: '#38bdf8',
    isRanged: true,
    diceCount: 2,
    diceSides: 6,
    basePV: 8,
    maxPV: 10,
    hitBonus: 2,
    valueDrams: 52,
    minDepth: 2,
    description: 'Ancient beam sidearm. Punctures heavy armor ([X] Fire).',
  },
  {
    name: 'Salve Injector',
    kind: 'consumable',
    glyph: '!',
    color: '#22c55e',
    tonicKind: 'salve',
    healHp: 8,
    valueDrams: 16,
    minDepth: 0,
    description: 'Medical tonic: heals 8 HP immediately + 3 HP/turn for 4 turns.',
  },
  {
    name: 'Ubernostrum Injector',
    kind: 'consumable',
    glyph: '!',
    color: '#f472b6',
    tonicKind: 'ubernostrum',
    healHp: 10,
    valueDrams: 38,
    minDepth: 0,
    description: 'Rare regenerative tonic: heals 10 HP and instantly regrows a severed limb.',
  },
  {
    name: 'Shade Oil Injector',
    kind: 'consumable',
    glyph: '!',
    color: '#a78bfa',
    tonicKind: 'shade',
    valueDrams: 26,
    minDepth: 1,
    description: 'Phase tonic: +10 DV and acid/bleed immunity for 6 turns.',
  },
  {
    name: 'Carbide Longsword',
    kind: 'weapon',
    slot: 'hand',
    glyph: '/',
    color: '#94a3b8',
    diceCount: 1,
    diceSides: 8,
    dmgBonus: 2,
    basePV: 7,
    maxPV: 9,
    hitBonus: 1,
    weight: 5.5,
    valueDrams: 38,
    minDepth: 1,
    description: 'Folded carbide blade, broad and long in the tang. Cleanly shears iron plate and bites harder than a longblade.',
  },
  {
    name: 'Fullerite Battleaxe',
    kind: 'weapon',
    slot: 'hand',
    glyph: '/',
    color: '#64748b',
    diceCount: 1,
    diceSides: 10,
    dmgBonus: 2,
    basePV: 9,
    maxPV: 11,
    hitBonus: 0,
    canDismember: true,
    valueDrams: 64,
    minDepth: 2,
    description: 'Carbon-lattice executioner axe. High dismemberment risk.',
  },
  {
    name: 'Crysteel Dagger',
    kind: 'weapon',
    slot: 'hand',
    glyph: '/',
    color: '#34d399',
    diceCount: 2,
    diceSides: 4,
    dmgBonus: 2,
    basePV: 10,
    maxPV: 13,
    hitBonus: 2,
    valueDrams: 78,
    minDepth: 3,
    description: 'Emerald-edged crystalline short blade.',
  },
  {
    name: 'Carbide Plate',
    kind: 'armor',
    slot: 'body',
    glyph: '[',
    color: '#94a3b8',
    av: 4,
    dv: -1,
    weight: 10,
    valueDrams: 46,
    minDepth: 1,
    description: 'Layered carbide cuirass, thin-rolled and lighter than it looks (+4 AV, -1 DV).',
  },
  {
    name: 'Fullerite Mail',
    kind: 'armor',
    slot: 'body',
    glyph: '[',
    color: '#475569',
    av: 5,
    dv: -1,
    valueDrams: 72,
    minDepth: 2,
    description: 'Interlocking fullerite rings (+5 AV, -1 DV).',
  },
  {
    name: 'Electrobow',
    kind: 'weapon',
    slot: 'missile',
    glyph: '}',
    color: '#38bdf8',
    isRanged: true,
    diceCount: 1,
    diceSides: 8,
    dmgBonus: 1,
    basePV: 7,
    maxPV: 10,
    hitBonus: 2,
    weight: 5,
    valueDrams: 44,
    minDepth: 1,
    description: 'Arc-assisted compound bow on a light frame. The charged bolt keeps driving through plate ([X] Fire).',
  },
  {
    name: 'Freezing Ray',
    kind: 'weapon',
    slot: 'missile',
    glyph: '}',
    color: '#67e8f9',
    isRanged: true,
    mod: 'freezing',
    diceCount: 1,
    diceSides: 8,
    basePV: 8,
    maxPV: 12,
    hitBonus: 1,
    valueDrams: 62,
    minDepth: 2,
    description: 'Cryo-projector sidearm. Chills targets solid, and frozen plate cracks deeper (PV cap 12) ([X] Fire).',
  },
  {
    name: 'Resonant Khopesh',
    kind: 'weapon',
    slot: 'hand',
    glyph: '/',
    color: '#c084fc',
    unidentified: true,
    unidentifiedName: 'Humming Curved Rod',
    diceCount: 2,
    diceSides: 6,
    dmgBonus: 1,
    basePV: 11,
    maxPV: 14,
    hitBonus: 1,
    canDismember: true,
    valueDrams: 110,
    minDepth: 1,
    description: 'Oscillating eater-tech blade. Resonates through armor.',
  },
  {
    name: 'Phase-Harmonic Carbine',
    kind: 'weapon',
    slot: 'missile',
    glyph: '}',
    color: '#e879f9',
    isRanged: true,
    unidentified: true,
    unidentifiedName: 'Blinking Cylinder',
    diceCount: 2,
    diceSides: 8,
    basePV: 10,
    maxPV: 13,
    hitBonus: 2,
    valueDrams: 125,
    minDepth: 2,
    description: 'Ancient beam carbine. Punches straight through heavy plating.',
  },
  {
    name: 'Crystalline Aegis',
    kind: 'armor',
    slot: 'body',
    glyph: '[',
    color: '#67e8f9',
    unidentified: true,
    unidentifiedName: 'Prismatic Disc',
    av: 6,
    dv: 1,
    valueDrams: 130,
    minDepth: 2,
    description: 'Hard-light lattice harness (+6 AV, +1 DV).',
  },
  {
    name: 'Thermal Grenade',
    kind: 'consumable',
    glyph: '*',
    color: '#fb923c',
    grenadeKind: 'thermal',
    valueDrams: 22,
    minDepth: 0,
    description: 'Explosive incendiary: 3x3 fireball that ignites oil and burns foes.',
  },
  {
    name: 'Freeze Grenade',
    kind: 'consumable',
    glyph: '*',
    color: '#67e8f9',
    grenadeKind: 'freeze',
    valueDrams: 24,
    minDepth: 0,
    description: 'Cryo canister: 3x3 flash-freeze that locks foes in ice and douses fire.',
  },
  {
    name: 'Acid Flask',
    kind: 'consumable',
    glyph: '*',
    color: '#a3e635',
    grenadeKind: 'acid',
    valueDrams: 20,
    minDepth: 0,
    description: 'Corrosive vial: splashes a 3x3 pool of burning acid.',
  },
  {
    name: 'Corpus Draught',
    kind: 'consumable',
    glyph: '!',
    color: '#5eead4',
    tonicKind: 'cure',
    healHp: 6,
    valueDrams: 30,
    minDepth: 0,
    description: 'Alchemical panacea: cures Glotrot, Glowcrust, and Poison (+6 HP).',
  },
  {
    name: 'Witchwood Bark',
    kind: 'consumable',
    ingredientKind: 'witchwood',
    glyph: '!',
    color: '#4ade80',
    healHp: 14,
    valueDrams: 10,
    minDepth: 0,
    description: 'Bitter restorative strip. Chewing recovers 14 HP (WIL save vs brief stupor).',
  },
  {
    name: 'Canteen (Fresh Water)',
    kind: 'waterskin',
    glyph: '~',
    color: '#38bdf8',
    waterDrams: 16,
    valueDrams: 16,
    minDepth: 0,
    description: 'Sealed vessel holding 16 drams of clean water.',
  },
  {
    name: 'Iron Cudgel',
    kind: 'weapon',
    slot: 'hand',
    weaponClass: 'cudgel',
    glyph: ')',
    color: '#94a3b8',
    diceCount: 1,
    diceSides: 6,
    dmgBonus: 1,
    basePV: 5,
    maxPV: 8,
    valueDrams: 14,
    minDepth: 0,
    description: 'Heavy iron bludgeon. Pairs with Cudgel Slam to daze and stun foes.',
  },
  {
    name: 'Carbide Warhammer',
    kind: 'weapon',
    slot: 'hand',
    weaponClass: 'cudgel',
    glyph: ')',
    color: '#38bdf8',
    diceCount: 1,
    diceSides: 8,
    dmgBonus: 2,
    basePV: 7,
    maxPV: 10,
    valueDrams: 46,
    minDepth: 2,
    description: 'Dense carbide hammerhead built to stagger armored cavern dwellers.',
  },
  {
    name: 'Fullerite Maul',
    kind: 'weapon',
    slot: 'hand',
    weaponClass: 'cudgel',
    glyph: ')',
    color: '#a855f7',
    diceCount: 1,
    diceSides: 10,
    dmgBonus: 3,
    basePV: 9,
    maxPV: 13,
    valueDrams: 88,
    minDepth: 4,
    description: 'Monolithic fullerite great-maul capable of shattering bone and plate.',
  },
  {
    name: 'Quiver of Arrows',
    kind: 'ammo',
    ammoKind: 'arrow',
    ammoCount: 12,
    glyph: '|',
    color: '#eab308',
    valueDrams: 6,
    minDepth: 0,
    description: 'Bundle of 12 fletched salt-wood arrows for bows.',
  },
  {
    name: 'Box of Lead Slugs',
    kind: 'ammo',
    ammoKind: 'slug',
    ammoCount: 12,
    glyph: '=',
    color: '#cbd5e1',
    valueDrams: 9,
    minDepth: 0,
    description: 'Tin of 12 heavy lead slugs for Issachar rifles.',
  },
  {
    name: 'Chem Energy Cell',
    kind: 'ammo',
    ammoKind: 'cell',
    ammoCount: 10,
    glyph: '+',
    color: '#38bdf8',
    valueDrams: 14,
    minDepth: 1,
    description: 'Pressurized Eater battery providing 10 charges for energy weapons.',
  },
  {
    name: 'Glow-Cap Fungus',
    kind: 'consumable',
    ingredientKind: 'glowcap',
    glyph: ',',
    color: '#c084fc',
    healHp: 4,
    valueDrams: 7,
    minDepth: 0,
    description: 'Bioluminescent cavern cap. Cook at a campfire [C] for Thermal Carapace.',
  },
  {
    name: 'Cured Brine Salt',
    kind: 'consumable',
    ingredientKind: 'brine_salt',
    glyph: ',',
    color: '#e2e8f0',
    healHp: 2,
    valueDrams: 6,
    minDepth: 0,
    description: 'Coarse mineral crystals. Cook at a campfire [C] for Hydration Surge.',
  },
  {
    name: 'Sun-Dried Jerky',
    kind: 'consumable',
    ingredientKind: 'jerky',
    glyph: ',',
    color: '#f59e0b',
    healHp: 6,
    valueDrams: 8,
    minDepth: 0,
    description: 'Tough cured strips. Cook at a campfire [C] for Sand-Strider Vigor.',
  },
  {
    name: 'Oakhaven Recoiler',
    kind: 'relic',
    recoilerKind: 'oakhaven',
    glyph: '*',
    color: '#22d3ee',
    valueDrams: 34,
    minDepth: 0,
    description: 'Reusable Eater transponder. Consumes 2 Energy Cells to warp straight to Oakhaven Cistern.',
  },
  {
    name: 'Implant: Night Vision',
    kind: 'relic',
    cyberneticId: 'night_vision',
    glyph: '+',
    color: '#38bdf8',
    valueDrams: 32,
    minDepth: 1,
    description: 'True Kin cybernetic wedge. Install at a Becoming Nook [N] for 13-tile sight.',
  },
  {
    name: 'Implant: Carbide Hand Bones',
    kind: 'relic',
    cyberneticId: 'carbide_hand_bones',
    glyph: '+',
    color: '#38bdf8',
    valueDrams: 38,
    minDepth: 1,
    description: 'True Kin cybernetic wedge. Install at a Becoming Nook [N] for +2 melee PV & 1d8 fists.',
  },
  {
    name: 'Implant: Biodynamic Power Plant',
    kind: 'relic',
    cyberneticId: 'biodynamic_power_plant',
    glyph: '+',
    color: '#38bdf8',
    valueDrams: 42,
    minDepth: 1,
    description: 'True Kin cybernetic wedge. Install at a Becoming Nook [N] for +15 QN, +6 HP, slower thirst.',
  },
  {
    name: 'Implant: Dermal Insulation',
    kind: 'relic',
    cyberneticId: 'dermal_insulation',
    glyph: '+',
    color: '#67e8f9',
    valueDrams: 36,
    minDepth: 1,
    description: 'True Kin cybernetic wedge. Install at a Becoming Nook [N] for +1 AV & thermal immunity.',
  },
  {
    name: 'Implant: Optical Bioscanner',
    kind: 'relic',
    cyberneticId: 'optical_bioscanner',
    glyph: '+',
    color: '#67e8f9',
    valueDrams: 38,
    minDepth: 1,
    description: 'True Kin cybernetic wedge. Install at a Becoming Nook [N] for +2 Hit & +1 DV.',
  },
  {
    name: 'Implant: Filter Lung',
    kind: 'relic',
    cyberneticId: 'filter_lung',
    glyph: '+',
    color: '#67e8f9',
    valueDrams: 34,
    minDepth: 1,
    description: 'True Kin cybernetic wedge. Install at a Becoming Nook [N] for poison, spore, and corrosive gas immunity.',
  },
  {
    name: 'Implant: Spring Tendons',
    kind: 'relic',
    cyberneticId: 'spring_tendons',
    glyph: '+',
    color: '#38bdf8',
    valueDrams: 36,
    minDepth: 1,
    description: 'True Kin cybernetic wedge. Install at a Becoming Nook [N] for +20 Move Speed.',
  },
  {
    name: 'Implant: Intravenous Med-Port',
    kind: 'relic',
    cyberneticId: 'intravenous_med_port',
    glyph: '+',
    color: '#4ade80',
    valueDrams: 40,
    minDepth: 1,
    description: 'True Kin cybernetic wedge. Install at a Becoming Nook [N] for +50% tonic healing & +2t duration.',
  },
  {
    name: 'Implant: Cranial Faraday Lattice',
    kind: 'relic',
    cyberneticId: 'cranial_faraday_lattice',
    glyph: '+',
    color: '#c084fc',
    valueDrams: 48,
    minDepth: 2,
    description: 'True Kin cybernetic wedge. Install at a Becoming Nook [N] for +4 Mental Armor & psionic feedback.',
  },
  {
    name: 'Implant: Neural Co-Processor',
    kind: 'relic',
    cyberneticId: 'neural_coprocessor',
    glyph: '+',
    color: '#38bdf8',
    valueDrams: 52,
    minDepth: 2,
    description: 'True Kin cybernetic wedge. Install at a Becoming Nook [N] for +3 effective INT, examine bonus & +1 Bit salvage.',
  },
  {
    name: 'Implant: Nocturnal Thermograph',
    kind: 'relic',
    cyberneticId: 'nocturnal_thermograph',
    glyph: '+',
    color: '#fb923c',
    valueDrams: 50,
    minDepth: 2,
    description: 'True Kin cybernetic wedge. Install at a Becoming Nook [N] for night vision & 8-tile thermal creature sense.',
  },
  {
    name: 'Implant: Stabilizer Arm Locks',
    kind: 'relic',
    cyberneticId: 'stabilizer_arm_locks',
    glyph: '+',
    color: '#facc15',
    valueDrams: 54,
    minDepth: 2,
    description: 'True Kin cybernetic wedge. Install at a Becoming Nook [N] for +2 missile Hit/PV, 19-20 crits & disarm immunity.',
  },
  {
    name: 'Implant: Hydraulic Treads',
    kind: 'relic',
    cyberneticId: 'hydraulic_treads',
    glyph: '+',
    color: '#38bdf8',
    valueDrams: 56,
    minDepth: 2,
    description: 'True Kin cybernetic wedge. Install at a Becoming Nook [N] for +15 Move Speed, stronger Charge & knockback brace.',
  },
  {
    name: 'Implant: Subdermal Aegis Weave',
    kind: 'relic',
    cyberneticId: 'subdermal_aegis_weave',
    glyph: '+',
    color: '#22d3ee',
    valueDrams: 64,
    minDepth: 3,
    description: 'True Kin cybernetic wedge. Install at a Becoming Nook [N] for +2 AV, +1 DV, bleed & dismember ward.',
  },
  {
    name: 'Implant: Equipment Rack',
    kind: 'relic',
    cyberneticId: 'equipment_rack',
    glyph: '+',
    color: '#e879f9',
    valueDrams: 78,
    minDepth: 3,
    description: 'True Kin cybernetic wedge. Install at a Becoming Nook [N] for extra Back & Utility Arm slots plus +40 lbs carry cap.',
  },
  {
    name: 'Mining Pickaxe',
    kind: 'weapon',
    slot: 'hand',
    weaponClass: 'axe',
    glyph: 'T',
    color: '#cbd5e1',
    diceCount: 1,
    diceSides: 6,
    basePV: 6,
    maxPV: 9,
    isPickaxe: true,
    valueDrams: 22,
    minDepth: 0,
    description: 'Heavy salt-iron pickaxe. Bump walls or vault doors while wielded to dig straight through rock.',
  },
  {
    name: 'Zetachrome Longsword',
    kind: 'weapon',
    slot: 'hand',
    weaponClass: 'long_blade',
    glyph: '/',
    color: '#e879f9',
    diceCount: 2,
    diceSides: 8,
    dmgBonus: 4,
    basePV: 12,
    maxPV: 16,
    valueDrams: 185,
    minDepth: 6,
    description: 'Prismatic abyssal alloy that hums at harmonic frequencies.',
  },
  {
    name: 'Zetachrome Battleaxe',
    kind: 'weapon',
    slot: 'hand',
    weaponClass: 'axe',
    glyph: 'P',
    color: '#e879f9',
    diceCount: 2,
    diceSides: 10,
    dmgBonus: 4,
    basePV: 13,
    maxPV: 17,
    canDismember: true,
    valueDrams: 210,
    minDepth: 6,
    description: 'Razor-edged zetachrome cleaver forged for the Endless Abyss.',
  },
  {
    name: 'Vibroblade',
    kind: 'weapon',
    slot: 'hand',
    weaponClass: 'long_blade',
    glyph: '/',
    color: '#22d3ee',
    diceCount: 1,
    diceSides: 8,
    dmgBonus: 1,
    basePV: 4,
    maxPV: 4,
    isVibro: true,
    valueDrams: 115,
    minDepth: 3,
    description: 'Oscillating monomolecular blade whose penetration automatically matches enemy AV.',
  },
  {
    name: 'Vibrokhopesh',
    kind: 'weapon',
    slot: 'hand',
    weaponClass: 'long_blade',
    glyph: '/',
    color: '#38bdf8',
    diceCount: 1,
    diceSides: 10,
    dmgBonus: 2,
    basePV: 5,
    maxPV: 5,
    isVibro: true,
    hitBonus: 1,
    valueDrams: 175,
    minDepth: 5,
    description: 'Hooked harmonic saber engineered to shear straight through chrome plate.',
  },
  ...PHASE7_ARSENAL,
  ...PHASE7_GADGETS,
  ...PHASE8_CHRONO_ITEMS,
  ...PHASE8_ENDGAME_ITEMS,
  ...PHASE11_TRADE_GOODS,
  ...PHASE11_ARMOR_PARITY,
  ...PHASE11_DATA_DISKS,
  ...PHASE12_CATALOG_ITEMS,
  ...PHASE21_ITEMS,
  ...PHASE13_VESSEL_ITEMS,
  {
    name: 'Hydraulic Stride Boots',
    kind: 'armor',
    slot: 'feet',
    glyph: '[',
    color: '#5eead4',
    av: 1,
    dv: 1,
    moveSpeedBonus: 35,
    valueDrams: 95,
    minDepth: 2,
    description: 'Pneumatic tendon-assisted boots (+35 Move Speed).',
  },
  {
    name: 'Chrono-Weave Bracers',
    kind: 'armor',
    slot: 'arm',
    glyph: '[',
    color: '#fde047',
    av: 1,
    dv: 1,
    quicknessBonus: 20,
    valueDrams: 145,
    minDepth: 4,
    description: 'Phase-synced brass vambraces that accelerate neural throughput (+20 Quickness).',
  },
  {
    name: 'Helping Hands',
    kind: 'armor',
    slot: 'back',
    glyph: ']',
    color: '#fbbf24',
    av: 1,
    dv: 0,
    grantsExtraHands: true,
    valueDrams: 165,
    minDepth: 3,
    description: 'Articulated chrome harness worn on the Back that unfolds two extra mechanical hands for wielding weapons.',
  },
  {
    name: 'Gilded Death Mask',
    kind: 'armor',
    slot: 'face',
    glyph: '"',
    color: '#e879f9',
    av: 1,
    dv: 0,
    egoBonus: 2,
    valueDrams: 120,
    minDepth: 2,
    description: 'Beaten gold funerary visage of an old sultanate courtier (+2 EGO while worn).',
  },
  {
    name: 'Zetachrome Plate',
    kind: 'armor',
    slot: 'body',
    glyph: '[',
    color: '#e879f9',
    av: 8,
    dv: -1,
    valueDrams: 220,
    minDepth: 6,
    description: 'Iridescent abyssal harness prized by deep-strata delvers.',
  },
  {
    name: 'Zetachrome Carbine',
    kind: 'weapon',
    slot: 'missile',
    ammoKind: 'cell',
    glyph: '}',
    color: '#e879f9',
    diceCount: 3,
    diceSides: 6,
    dmgBonus: 3,
    basePV: 13,
    maxPV: 16,
    valueDrams: 230,
    minDepth: 6,
    description: 'Prismatic energy carbine firing coherent violet lances.',
  },
  {
    name: 'Copper Nugget',
    kind: 'relic',
    glyph: '$',
    color: '#d97706',
    weight: 0.5,
    isTradeGood: true,
    valueDrams: 10,
    minDepth: 0,
    description: 'Trade good (0.5 lbs). Always buys and sells at a fixed 10 drams regardless of Ego.',
  },
  {
    name: 'Silver Nugget',
    kind: 'relic',
    glyph: '$',
    color: '#e2e8f0',
    weight: 0.5,
    isTradeGood: true,
    valueDrams: 50,
    minDepth: 0,
    description: 'Trade good (0.5 lbs). Always buys and sells at a fixed 50 drams regardless of Ego.',
  },
  {
    name: 'Crystalline Gem',
    kind: 'relic',
    glyph: '*',
    color: '#38bdf8',
    weight: 0.2,
    isTradeGood: true,
    valueDrams: 120,
    minDepth: 1,
    description: 'Trade good (0.2 lbs). Near-weightless wealth that always trades at a fixed 120 drams.',
  },
  {
    name: 'Phial of Cloning Draught',
    kind: 'waterskin',
    vesselKind: 'glass_phial',
    liquidKind: 'cloning_draught',
    liquidDrams: 2,
    liquidCapacity: 4,
    glyph: '!',
    color: '#f472b6',
    weight: 0.3,
    exoticPhial: 'cloning_draught',
    valueDrams: 95,
    minDepth: 1,
    description: 'Glass phial holding 2 drams of Cloning Draught. Pour or splash it on any creature or merchant to raise a twin.',
  },
  {
    name: 'Phial of Neutron Flux',
    kind: 'waterskin',
    vesselKind: 'glass_phial',
    liquidKind: 'neutron_flux',
    liquidDrams: 2,
    liquidCapacity: 4,
    glyph: '!',
    color: '#e879f9',
    weight: 0.3,
    exoticPhial: 'neutron_flux',
    valueDrams: 110,
    minDepth: 2,
    description: 'Glass phial holding 2 drams of Neutron Flux. Pour on self for +1 AV (15% collapse); throw it for a micro-singularity.',
  },
  {
    name: 'Phial of Molten Lava',
    kind: 'waterskin',
    vesselKind: 'glass_phial',
    liquidKind: 'lava',
    liquidDrams: 2,
    liquidCapacity: 4,
    glyph: '!',
    color: '#f97316',
    weight: 0.3,
    exoticPhial: 'lava',
    valueDrams: 45,
    minDepth: 1,
    description: 'Glass phial holding 2 drams of Molten Lava. Scorches foes, ignites on a shatter, cools to shale when doused.',
  },
  {
    name: 'Phial of Warm Static',
    kind: 'waterskin',
    vesselKind: 'glass_phial',
    liquidKind: 'warm_static',
    liquidDrams: 2,
    liquidCapacity: 4,
    glyph: '!',
    color: '#2dd4bf',
    weight: 0.3,
    exoticPhial: 'warm_static',
    valueDrams: 125,
    minDepth: 2,
    description: 'Glass phial holding 2 drams of Warm Static. Scrambles reality on whatever it touches.',
  },
  {
    name: 'Cybernetic Credit Wedge',
    kind: 'relic',
    glyph: '$',
    color: '#22d3ee',
    isCreditWedge: true,
    valueDrams: 65,
    minDepth: 1,
    description: 'True Kin arcology license wedge. Redeem at a Becoming Nook [N] for +2 Cybernetic License Tier.',
  },
  {
    name: 'Spray-a-Brain Canister',
    kind: 'consumable',
    glyph: '!',
    color: '#5eead4',
    weight: 1,
    isSprayABrain: true,
    valueDrams: 85,
    minDepth: 2,
    description: SPRAY_A_BRAIN_TEXT,
  },
];

interface EnemyTemplate {
  name: string;
  faction: FactionId;
  spriteSlug: string;
  glyph: string;
  color: string;
  minDepth: number;
  maxDepth: number;
  hp: number;
  av: number;
  dv: number;
  quickness: number;
  str: number;
  agi: number;
  xp: number;
  weaponName: string;
  diceCount: number;
  diceSides: number;
  basePV: number;
  maxPV: number;
  canDismember?: boolean;
  aiRole?: TobActor['aiRole'];
  rangedRange?: number;
  bolt?: CreatureBolt;
  isBoss?: boolean;
}

const ENEMY_TEMPLATES: EnemyTemplate[] = [
  {
    name: 'Cave Rat',
    faction: 'beasts',
    spriteSlug: 'fieldmice',
    glyph: 'r',
    color: '#d6c3a5',
    minDepth: 0,
    maxDepth: 2,
    hp: 9,
    av: 1,
    dv: 7,
    quickness: 105,
    str: 13,
    agi: 17,
    xp: 18,
    weaponName: 'gnawing incisors',
    diceCount: 1,
    diceSides: 3,
    basePV: 3,
    maxPV: 4,
  },
  {
    name: 'Worker Ant',
    faction: 'insects',
    spriteSlug: 'workerant',
    glyph: 'a',
    color: '#f59e0b',
    minDepth: 0,
    maxDepth: 3,
    hp: 13,
    av: 3,
    dv: 6,
    quickness: 95,
    str: 16,
    agi: 15,
    xp: 26,
    weaponName: 'mandibles',
    diceCount: 1,
    diceSides: 4,
    basePV: 4,
    maxPV: 6,
  },
  {
    name: 'Skeletal Thrall',
    faction: 'undead',
    spriteSlug: 'skeleton',
    glyph: 's',
    color: '#e2e8f0',
    minDepth: 0,
    maxDepth: 4,
    hp: 15,
    av: 2,
    dv: 6,
    quickness: 90,
    str: 16,
    agi: 14,
    xp: 32,
    weaponName: 'rusted cleaver',
    diceCount: 1,
    diceSides: 5,
    basePV: 4,
    maxPV: 6,
    canDismember: true,
  },
  {
    name: 'Salt Coyote',
    faction: 'beasts',
    spriteSlug: 'coyote',
    glyph: 'd',
    color: '#fbbf24',
    minDepth: 0,
    maxDepth: 4,
    hp: 18,
    av: 2,
    dv: 8,
    quickness: 110,
    str: 17,
    agi: 18,
    xp: 38,
    weaponName: 'snapping jaws',
    diceCount: 1,
    diceSides: 5,
    basePV: 5,
    maxPV: 7,
  },
  {
    name: 'Cave Scorpion',
    faction: 'insects',
    spriteSlug: 'scorpion',
    glyph: 'x',
    color: '#a3e635',
    minDepth: 1,
    maxDepth: 6,
    hp: 24,
    av: 5,
    dv: 7,
    quickness: 100,
    str: 18,
    agi: 16,
    xp: 54,
    weaponName: 'barbed stinger',
    diceCount: 1,
    diceSides: 6,
    basePV: 6,
    maxPV: 8,
  },
  {
    name: 'Ossuary Hound',
    faction: 'undead',
    spriteSlug: 'skeletoncanine',
    glyph: 'h',
    color: '#cbd5e1',
    minDepth: 1,
    maxDepth: 6,
    hp: 26,
    av: 3,
    dv: 9,
    quickness: 115,
    str: 18,
    agi: 19,
    xp: 60,
    weaponName: 'bone fangs',
    diceCount: 1,
    diceSides: 6,
    basePV: 6,
    maxPV: 8,
  },
  {
    name: 'Zealot Acolyte',
    faction: 'zealots',
    spriteSlug: 'blackgoat',
    glyph: 'Z',
    color: '#f87171',
    minDepth: 1,
    maxDepth: 99,
    hp: 28,
    av: 4,
    dv: 7,
    quickness: 100,
    str: 18,
    agi: 16,
    xp: 72,
    weaponName: 'ritual censer',
    diceCount: 1,
    diceSides: 7,
    basePV: 6,
    maxPV: 9,
  },
  {
    name: 'Mantis Stalker',
    faction: 'insects',
    spriteSlug: 'mantis',
    glyph: 'M',
    color: '#4ade80',
    minDepth: 2,
    maxDepth: 99,
    hp: 34,
    av: 4,
    dv: 10,
    quickness: 120,
    str: 20,
    agi: 20,
    xp: 95,
    weaponName: 'scythe forearms',
    diceCount: 1,
    diceSides: 8,
    basePV: 7,
    maxPV: 10,
    canDismember: true,
  },
  {
    name: 'Red Stray',
    faction: 'beasts',
    spriteSlug: 'redstray',
    glyph: 'W',
    color: '#ef4444',
    minDepth: 2,
    maxDepth: 99,
    hp: 40,
    av: 5,
    dv: 8,
    quickness: 108,
    str: 21,
    agi: 18,
    xp: 110,
    weaponName: 'crimson claws',
    diceCount: 2,
    diceSides: 5,
    basePV: 7,
    maxPV: 10,
  },
  {
    name: 'Strata Amalgam',
    faction: 'undead',
    spriteSlug: 'amalgam',
    glyph: 'A',
    color: '#c084fc',
    minDepth: 3,
    maxDepth: 99,
    hp: 58,
    av: 7,
    dv: 6,
    quickness: 92,
    str: 23,
    agi: 14,
    xp: 165,
    weaponName: 'fused bone maul',
    diceCount: 2,
    diceSides: 7,
    basePV: 8,
    maxPV: 12,
    canDismember: true,
  },
  {
    name: 'Snapjaw Scavenger',
    faction: 'beasts',
    spriteSlug: 'snapjaw',
    glyph: 's',
    color: '#fb923c',
    minDepth: 0,
    maxDepth: 3,
    hp: 16,
    av: 2,
    dv: 9,
    quickness: 112,
    str: 15,
    agi: 18,
    xp: 34,
    weaponName: 'rusty cleaver',
    diceCount: 1,
    diceSides: 5,
    basePV: 5,
    maxPV: 7,
    aiRole: 'skirmisher',
  },
  {
    name: 'Spore Puffer',
    faction: 'hive',
    spriteSlug: 'puffer',
    glyph: 'p',
    color: '#d946ef',
    minDepth: 1,
    maxDepth: 5,
    hp: 26,
    av: 3,
    dv: 4,
    quickness: 85,
    str: 12,
    agi: 10,
    xp: 64,
    weaponName: 'spore sac',
    diceCount: 1,
    diceSides: 4,
    basePV: 4,
    maxPV: 5,
    aiRole: 'puffer',
  },
  {
    name: 'Eater Laser Turret',
    faction: 'robots',
    spriteSlug: 'turret',
    glyph: 'T',
    color: '#38bdf8',
    minDepth: 2,
    maxDepth: 99,
    hp: 36,
    av: 7,
    dv: 3,
    quickness: 100,
    str: 14,
    agi: 18,
    xp: 105,
    weaponName: 'laser emitter',
    diceCount: 1,
    diceSides: 8,
    basePV: 7,
    maxPV: 9,
    aiRole: 'turret',
    rangedRange: 7,
  },
  {
    name: 'Chrome Beetle',
    faction: 'insects',
    spriteSlug: 'beetle',
    glyph: 'B',
    color: '#e2e8f0',
    minDepth: 3,
    maxDepth: 99,
    hp: 52,
    av: 9,
    dv: 4,
    quickness: 88,
    str: 22,
    agi: 12,
    xp: 145,
    weaponName: 'chrome mandibles',
    diceCount: 2,
    diceSides: 6,
    basePV: 8,
    maxPV: 11,
    aiRole: 'melee',
  },
  {
    name: 'Saltback Zealot',
    faction: 'zealots',
    spriteSlug: 'saltback',
    glyph: 'K',
    color: '#f43f5e',
    minDepth: 3,
    maxDepth: 99,
    hp: 46,
    av: 6,
    dv: 8,
    quickness: 106,
    str: 20,
    agi: 18,
    xp: 140,
    weaponName: 'sun-lance',
    diceCount: 1,
    diceSides: 9,
    basePV: 8,
    maxPV: 11,
    aiRole: 'skirmisher',
    rangedRange: 5,
  },
  // Phase 6.1: Ecosystem Expansion Fauna (Oozes, Robots, Apes, Hive, Chrome Templars, Sultan Cults)
  {
    name: 'Caustic Ooze',
    faction: 'oozes',
    spriteSlug: 'puffer',
    glyph: 'j',
    color: '#84cc16',
    minDepth: 1,
    maxDepth: 6,
    hp: 30,
    av: 2,
    dv: 2,
    quickness: 78,
    str: 16,
    agi: 10,
    xp: 65,
    weaponName: 'acidic pseudopod',
    diceCount: 1,
    diceSides: 7,
    basePV: 6,
    maxPV: 8,
    aiRole: 'melee',
  },
  {
    name: 'Mycelial Stalker',
    faction: 'hive',
    spriteSlug: 'puffer',
    glyph: 'f',
    color: '#c084fc',
    minDepth: 1,
    maxDepth: 6,
    hp: 32,
    av: 4,
    dv: 6,
    quickness: 96,
    str: 16,
    agi: 15,
    xp: 75,
    weaponName: 'hypha whip',
    diceCount: 1,
    diceSides: 6,
    basePV: 5,
    maxPV: 8,
    aiRole: 'melee',
  },
  {
    name: 'Salvage Automaton',
    faction: 'robots',
    spriteSlug: 'turret',
    glyph: 'R',
    color: '#7dd3fc',
    minDepth: 1,
    maxDepth: 99,
    hp: 38,
    av: 7,
    dv: 4,
    quickness: 92,
    str: 18,
    agi: 13,
    xp: 95,
    weaponName: 'arc-cutter',
    diceCount: 1,
    diceSides: 8,
    basePV: 7,
    maxPV: 10,
    aiRole: 'melee',
  },
  {
    name: 'Cavern Silverback',
    faction: 'apes',
    spriteSlug: 'saltback',
    glyph: 'A',
    color: '#e2e8f0',
    minDepth: 1,
    maxDepth: 5,
    hp: 40,
    av: 4,
    dv: 7,
    quickness: 104,
    str: 21,
    agi: 16,
    xp: 92,
    weaponName: 'crushing fist',
    diceCount: 1,
    diceSides: 8,
    basePV: 7,
    maxPV: 10,
    aiRole: 'melee',
  },
  {
    name: 'Chrome Templar Squire',
    faction: 'chrome_zealots',
    spriteSlug: 'saltback',
    glyph: 'P',
    color: '#f8fafc',
    minDepth: 2,
    maxDepth: 99,
    hp: 44,
    av: 8,
    dv: 6,
    quickness: 100,
    str: 19,
    agi: 15,
    xp: 125,
    weaponName: 'fullerite broadsword',
    diceCount: 1,
    diceSides: 9,
    basePV: 8,
    maxPV: 11,
    aiRole: 'melee',
  },
  {
    name: 'First-Reign Cultist',
    faction: 'cult_1',
    spriteSlug: 'saltback',
    glyph: 'c',
    color: '#fbbf24',
    minDepth: 1,
    maxDepth: 99,
    hp: 28,
    av: 4,
    dv: 6,
    quickness: 98,
    str: 15,
    agi: 15,
    xp: 72,
    weaponName: 'ritual khopesh',
    diceCount: 1,
    diceSides: 6,
    basePV: 6,
    maxPV: 8,
    aiRole: 'skirmisher',
    rangedRange: 5,
  },
  {
    name: 'Second-Reign Devotee',
    faction: 'cult_2',
    spriteSlug: 'saltback',
    glyph: 'c',
    color: '#f97316',
    minDepth: 2,
    maxDepth: 99,
    hp: 36,
    av: 5,
    dv: 6,
    quickness: 100,
    str: 17,
    agi: 15,
    xp: 96,
    weaponName: 'anointed cleaver',
    diceCount: 1,
    diceSides: 8,
    basePV: 7,
    maxPV: 10,
    aiRole: 'melee',
  },
  {
    name: 'Third-Reign Acolyte',
    faction: 'cult_3',
    spriteSlug: 'saltback',
    glyph: 'c',
    color: '#fb7185',
    minDepth: 2,
    maxDepth: 99,
    hp: 34,
    av: 5,
    dv: 7,
    quickness: 102,
    str: 16,
    agi: 17,
    xp: 104,
    weaponName: 'crimson pike',
    diceCount: 1,
    diceSides: 8,
    basePV: 7,
    maxPV: 10,
    aiRole: 'skirmisher',
    rangedRange: 5,
  },
  ...PHASE7_BESTIARY,
];

/**
 * Phase 22: the name an overworld tile goes by on the map. An uncharted Sultan site answers to its plain
 * terrain, so hovering the revealed map never names a tomb before a shrine, a codex or a visit charts it.
 */
export function getOverworldTileName(t: OverworldTile): string {
  const hiddenSite = typeof t.historicSiteSultanIdx === 'number' && !(t.historicSiteRevealed || t.visited);
  return hiddenSite ? BIOME_META[t.biome].name : t.name;
}

const BIOME_META: Record<OverworldBiome, { name: string; glyph: string; color: string }> = {
  salt_dunes: { name: 'Salt Dunes', glyph: '~', color: '#e6d5a7' },
  bone_jungle: { name: 'Bone Jungle', glyph: 'T', color: '#86efac' },
  banana_grove: { name: 'Banana Grove', glyph: '¥', color: '#facc15' },
  kiln_ruins: { name: 'Kiln Ruins', glyph: 'Π', color: '#fca5a5' },
  fungal_marshes: { name: 'Fungal Marshes', glyph: '"', color: '#c084fc' },
  mountains: { name: 'Spindle Mountains', glyph: '^', color: '#cbd5e1' },
  river: { name: 'Salt River', glyph: '≈', color: '#38bdf8' },
  settlement: { name: 'Oakhaven Cistern', glyph: '♦', color: '#38bdf8' },
  brine_reef: { name: 'Brine Reef', glyph: '◊', color: '#2dd4bf' },
  glass_steppe: { name: 'Vitrified Steppe', glyph: '≡', color: '#f59e0b' },
  salt_canyons: { name: 'Red-Salt Canyons', glyph: '∩', color: '#e07a45' },
};

// ============================================================================
// Derived Combat Stats
// ============================================================================
type GearNumericStatKey =
  | 'maBonus'
  | 'intBonus'
  | 'wilBonus'
  | 'touBonus'
  | 'agiBonus'
  | 'strBonus'
  | 'fovBonus';

function sumEquippedStatBonus(actor: TobActor, key: GearNumericStatKey): number {
  let total = 0;
  for (const bp of actor.bodyParts ?? []) {
    if (bp.severed || !bp.equipped) continue;
    const val = bp.equipped[key];
    if (typeof val === 'number' && Number.isFinite(val)) total += val;
  }
  return total;
}

export function getActorEffectiveEgo(actor: TobActor): number {
  return computeEffectiveEgo(actor);
}

export function getActorEffectiveInt(actor: TobActor): number {
  const cyberInt = hasCybernetic(actor, 'neural_coprocessor') ? 3 : 0;
  return Math.max(1, actor.attrs.int + sumEquippedStatBonus(actor, 'intBonus') + cyberInt);
}

export function getActorEffectiveWil(actor: TobActor): number {
  return Math.max(1, actor.attrs.wil + sumEquippedStatBonus(actor, 'wilBonus'));
}

export function getActorEffectiveTou(actor: TobActor): number {
  return Math.max(1, actor.attrs.tou + sumEquippedStatBonus(actor, 'touBonus'));
}

export function getActorEffectiveAgi(actor: TobActor): number {
  return Math.max(1, actor.attrs.agi + sumEquippedStatBonus(actor, 'agiBonus'));
}

export function getActorEffectiveStr(actor: TobActor): number {
  return Math.max(1, actor.attrs.str + sumEquippedStatBonus(actor, 'strBonus'));
}

export function hasRespiratorGear(actor: TobActor): boolean {
  return (actor.bodyParts ?? []).some((bp) => !bp.severed && Boolean(bp.equipped?.respirator));
}

export function hasThermalGear(actor: TobActor): boolean {
  return (actor.bodyParts ?? []).some((bp) => !bp.severed && Boolean(bp.equipped?.thermalResist));
}

/** Rank as bought with Mutation Points (1-5), before Ego bends mental mutations. */
export function getBaseMutationRank(actor: TobActor, id: MutationId): number {
  if (!actor.mutations.includes(id)) return 0;
  return Math.max(1, actor.mutationRanks?.[id] ?? 1);
}

export function getEffectiveMutationRank(actor: TobActor, id: MutationId): number {
  if (!actor.mutations.includes(id)) return 0;
  const base = Math.max(1, actor.mutationRanks?.[id] ?? 1);
  const isMental = MUTATION_DEFS[id]?.category === 'mental';
  if (!isMental) return base;
  const egoMod = attrMod(getActorEffectiveEgo(actor));
  if (egoMod < 0) return Math.max(1, base + egoMod);
  return computeUncappedMentalRank(base, getActorEffectiveEgo(actor), attrMod);
}

export function getMutationRank(actor: TobActor, id: MutationId): number {
  return getEffectiveMutationRank(actor, id);
}

export function getMentalArmor(actor: TobActor): number {
  let ma = 4 + attrMod(getActorEffectiveWil(actor));
  if (actor.morphotype === 'esper') ma += 1;
  if (actor.mutations.includes('two_headed')) ma += 1;
  if (actor.mutations.includes('mental_mirror')) {
    const mm = getMentalMirrorProfile(getEffectiveMutationRank(actor, 'mental_mirror'));
    ma += mm.passiveMA;
    if ((actor.mentalMirrorTurns ?? 0) > 0) ma += mm.activeMA;
  }
  if (hasCybernetic(actor, 'cranial_faraday_lattice')) ma += 4;
  if ((actor.forceBubbleTurns ?? 0) > 0) ma += 2;
  ma += sumEquippedStatBonus(actor, 'maBonus');
  if ((actor.maPenaltyTurns ?? 0) > 0 && (actor.maPenalty ?? 0) > 0) {
    ma -= actor.maPenalty!;
  }
  return Math.max(1, ma);
}

export interface MentalContestResult {
  success: boolean;
  roll: number;
  attackScore: number;
  defenseMA: number;
  margin: number;
}

export function resolveMentalContest(
  attacker: TobActor,
  defender: TobActor,
  rng: () => number = Math.random,
  opts?: { bonus?: number; defenseBonus?: number }
): MentalContestResult {
  const roll = Math.floor(rng() * 8) + 1;
  const attackScore =
    (attacker.level ?? 1) +
    attrMod(getActorEffectiveEgo(attacker)) +
    (opts?.bonus ?? 0) +
    roll;
  const defenseMA = getMentalArmor(defender) + (opts?.defenseBonus ?? 0);
  const margin = attackScore - defenseMA;
  return { success: attackScore >= defenseMA, roll, attackScore, defenseMA, margin };
}

export interface StatSaveResult {
  success: boolean;
  roll: number;
  total: number;
  dc: number;
}

export function rollWillpowerSave(
  actor: TobActor,
  dc: number,
  rng: () => number = Math.random
): StatSaveResult {
  const roll = Math.floor(rng() * 20) + 1;
  const total = roll + attrMod(getActorEffectiveWil(actor));
  return { success: total >= dc, roll, total, dc };
}

export function rollToughnessSave(
  actor: TobActor,
  dc: number,
  rng: () => number = Math.random
): StatSaveResult {
  const roll = Math.floor(rng() * 20) + 1;
  const total = roll + attrMod(getActorEffectiveTou(actor));
  return { success: total >= dc, roll, total, dc };
}

export function getBrainBrineBacklashChance(actor: TobActor): number {
  let chance = Math.max(0.05, Math.min(0.65, 0.3 - attrMod(getActorEffectiveWil(actor)) * 0.06));
  if (actor.mutations.includes('mental_mirror') || hasCybernetic(actor, 'cranial_faraday_lattice')) {
    chance *= 0.5;
  }
  return Math.max(0.02, chance);
}

export function getDiseaseExposureChance(actor: TobActor, baseChance: number): number {
  const mult = Math.max(0.25, Math.min(1.75, 1 - attrMod(getActorEffectiveTou(actor)) * 0.15));
  return Math.max(0.005, Math.min(0.65, baseChance * mult));
}

export function getPassiveRegenInterval(actor: TobActor): number {
  const touMod = attrMod(getActorEffectiveTou(actor));
  const wilHalf = Math.floor(attrMod(getActorEffectiveWil(actor)) / 2);
  return Math.max(3, Math.min(14, 10 - touMod - wilHalf));
}

export function computeLevelUpSpGain(
  intScore: number,
  currentRemainder = 0
): { spGain: number; nextRemainder: number } {
  const rate = Math.max(1, 1 + (intScore - 14) * 0.125);
  const total = currentRemainder + rate;
  const spGain = Math.max(1, Math.floor(total + 1e-9));
  const nextRemainder = Number(Math.max(0, total - spGain).toFixed(4));
  return { spGain, nextRemainder };
}

export function getActorTinkerTier(actor: TobActor): 0 | 1 | 2 | 3 {
  const effInt = getActorEffectiveInt(actor);
  if (effInt >= 20) return 3;
  if (effInt >= 16) return 2;
  if (effInt >= 12) return 1;
  return 0;
}

export const DEFAULT_KNOWN_TINKER_RECIPES: TinkerRecipeId[] = [
  'thermal_grenade',
  'freeze_grenade',
  'lead_slugs',
  'mining_pickaxe',
];

export function getKnownTinkerRecipes(actor: TobActor): TinkerRecipeId[] {
  if (!actor.knownTinkerRecipes) return [...DEFAULT_KNOWN_TINKER_RECIPES];
  return actor.knownTinkerRecipes;
}

export function hasLearnedTinkerRecipe(actor: TobActor, recipeId: TinkerRecipeId): boolean {
  const recipe = TINKER_RECIPES.find((r) => r.id === recipeId);
  if (recipe && recipe.tinkerTier <= 1) return true;
  return getKnownTinkerRecipes(actor).includes(recipeId);
}

export function canCraftTinkerRecipe(
  actor: TobActor,
  recipe: TinkerRecipe
): { ok: boolean; reason?: 'schematic' | 'int' | 'bits'; requiredInt: number; requiredBits: number; schematicKnown: boolean } {
  const schematicKnown = hasLearnedTinkerRecipe(actor, recipe.id);
  if (!schematicKnown) {
    return { ok: false, reason: 'schematic', requiredInt: recipe.minInt, requiredBits: recipe.bitsCost, schematicKnown: false };
  }
  if (getActorEffectiveInt(actor) < recipe.minInt) {
    return { ok: false, reason: 'int', requiredInt: recipe.minInt, requiredBits: recipe.bitsCost, schematicKnown: true };
  }
  if ((actor.bits ?? 0) < recipe.bitsCost) {
    return { ok: false, reason: 'bits', requiredInt: recipe.minInt, requiredBits: recipe.bitsCost, schematicKnown: true };
  }
  return { ok: true, requiredInt: recipe.minInt, requiredBits: recipe.bitsCost, schematicKnown: true };
}

export function getIntDetectionRadius(actor: TobActor): number {
  const effInt = getActorEffectiveInt(actor);
  if (effInt < 14) return 0;
  return Math.min(8, Math.floor((effInt - 12) / 2) + 1);
}

export function scanIntPassiveDetection(state: TobGameState): number {
  const radius = getIntDetectionRadius(state.player);
  if (radius <= 0) return 0;
  let found = 0;
  const px = state.player.x;
  const py = state.player.y;
  for (let y = Math.max(1, py - radius); y <= Math.min(MAP_H - 2, py + radius); y++) {
    for (let x = Math.max(1, px - radius); x <= Math.min(MAP_W - 2, px + radius); x++) {
      const idx = idxOf(x, y);
      const t = state.tiles[idx];
      if (!t?.isHiddenCache || state.explored[idx] === 1) continue;
      state.explored[idx] = 1;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const ax = x + dx;
          const ay = y + dy;
          if (!inBounds(ax, ay)) continue;
          const ai = idxOf(ax, ay);
          if (state.tiles[ai]?.kind === 'vault_door') state.explored[ai] = 1;
        }
      }
      found++;
      state.recentPopups.push({ x, y, text: 'CACHE SENSED', color: '#38bdf8' });
    }
  }
  if (found > 0) {
    pushLog(
      state,
      `Your sharp intellect catches a hollow seam — ${found} hidden Chrome Cache${found > 1 ? 's' : ''} mapped nearby!`,
      'system'
    );
  }
  return found;
}

export function rollStrengthKnockbackResist(
  defender: TobActor,
  attacker: TobActor,
  rng: () => number = Math.random,
  attackerBonus = 0
): { resisted: boolean; defScore: number; atkScore: number } {
  const treadBrace = hasCybernetic(defender, 'hydraulic_treads') ? 4 : 0;
  const defScore = Math.floor(rng() * 10) + 1 + attrMod(getActorEffectiveStr(defender)) + treadBrace;
  const atkScore = Math.floor(rng() * 10) + 1 + attrMod(getActorEffectiveStr(attacker)) + attackerBonus;
  return { resisted: defScore >= atkScore + 2, defScore, atkScore };
}

export function getStrengthBreachDamage(
  actor: TobActor,
  tileKind: TileKind,
  hasPickaxe: boolean,
  bestPV: number,
  material?: WallMaterial
): number {
  const strBonus = Math.max(0, attrMod(getActorEffectiveStr(actor)));
  let dmg = hasPickaxe
    ? 14 + strBonus * 2
    : bestPV >= 8
      ? 6 + strBonus * 2
      : strBonus >= 2
        ? 4 + strBonus * 2
        : 2 + strBonus;
  if ((material === 'chrome' || tileKind === 'vault_door') && !hasPickaxe) {
    dmg = Math.max(strBonus >= 2 ? 3 + strBonus : 1, Math.floor(dmg / 2));
  }
  return Math.max(1, dmg);
}

export function getHazardAvoidanceChance(actor: TobActor): number {
  const agiMod = attrMod(getActorEffectiveAgi(actor));
  let chance = agiMod > 0 ? Math.min(0.45, agiMod * 0.08) : 0;
  if (actor.mutations.includes('multiple_legs')) {
    chance = Math.min(0.65, chance + getMultipleLegsProfile(getBaseMutationRank(actor, 'multiple_legs')).hazardAvoidBonus);
  }
  if (isOverburdened(actor)) chance *= 0.5;
  return chance;
}

export function getRitualRecruitCost(player: TobActor, npc: TobActor): number {
  const delta = attrMod(getActorEffectiveEgo(player)) - attrMod(getActorEffectiveWil(npc));
  return Math.max(100, Math.min(175, 150 - delta * 10));
}

export function getInstalledCybernetics(actor: TobActor): CyberneticId[] {
  const list: CyberneticId[] = [];
  if (actor.cybernetic) list.push(actor.cybernetic);
  if (Array.isArray(actor.installedCybernetics)) {
    for (const c of actor.installedCybernetics) {
      if (!list.includes(c)) list.push(c);
    }
  }
  return list;
}

export function hasCybernetic(actor: TobActor, id: CyberneticId): boolean {
  return actor.cybernetic === id || Boolean(actor.installedCybernetics?.includes(id));
}

export function getPlayerFovRadius(player: TobActor, depth?: number): number {
  let r = hasCybernetic(player, 'night_vision') ? 13 : 9;
  if (hasCybernetic(player, 'nocturnal_thermograph')) r += 2;
  if (player.mutations.includes('lantern_eyes')) r += 3;
  r += sumEquippedStatBonus(player, 'fovBonus');
  if (depth === 0 && player.defects?.includes('sun_blind')) r -= 3;
  return Math.max(3, r);
}

/** Phase 13.3: Nocturnal Thermograph detects warm living/non-robot creatures through walls within 8 tiles. */
export function isActorThermallyDetected(state: TobGameState, actor: TobActor): boolean {
  if (!hasCybernetic(state.player, 'nocturnal_thermograph')) return false;
  if (actor.hp <= 0 || actor.isPlayer) return false;
  if (actor.faction === 'robots' || actor.faction === 'newly_sentient' || actor.aiRole === 'turret') return false;
  const dist = Math.hypot(actor.x - state.player.x, actor.y - state.player.y);
  return dist <= 8.5;
}

/** Phase 13.3: Applies active Clairvoyance scrying window into visible & explored arrays. */
export function applyClairvoyanceToFov(state: TobGameState): void {
  const cv = state.clairvoyance;
  if (!cv || cv.turnsLeft <= 0) return;
  const r2 = cv.radius * cv.radius + 0.5;
  for (let y = Math.max(0, cv.y - cv.radius); y <= Math.min(MAP_H - 1, cv.y + cv.radius); y++) {
    for (let x = Math.max(0, cv.x - cv.radius); x <= Math.min(MAP_W - 1, cv.x + cv.radius); x++) {
      const dx = x - cv.x;
      const dy = y - cv.y;
      if (dx * dx + dy * dy <= r2) {
        const i = idxOf(x, y);
        state.visible[i] = 1;
        state.explored[i] = 1;
      }
    }
  }
}

/** Phase 13.1: biome of the zone the pilgrim stands in (settlement outskirts resolve to their origin biome). */
export function getCurrentZoneBiome(state: TobGameState): OverworldBiome | undefined {
  const ow = state.overworld[owIdxOf(state.owX, state.owY)];
  if (!ow) return undefined;
  if (state.viewMode === 'overworld') return ow.biome;
  return getSubScreenBiome(ow.biome, state.subX ?? 1, state.subY ?? 1, ow.originBiome);
}

/** Phase 13.1: a torch post, hearth or open flame within 4 tiles, or carried flare-light. */
export function isPlayerLit(state: TobGameState): boolean {
  const p = state.player;
  if ((p.lightTurns ?? 0) > 0) return true;
  if (p.bodyParts.some((bp) => !bp.severed && bp.equipped?.lightSource)) return true;
  if (state.viewMode !== 'local' || !state.tiles?.length) return false;
  for (let dy = -4; dy <= 4; dy++) {
    for (let dx = -4; dx <= 4; dx++) {
      const x = p.x + dx;
      const y = p.y + dy;
      if (!inBounds(x, y)) continue;
      const t = state.tiles[idxOf(x, y)];
      if (t && (t.feature === 'torch' || t.feature === 'hearth' || (t.fireTurns ?? 0) > 0)) return true;
    }
  }
  return false;
}

/** Phase 13.1: open-sky radius modifier from the clock (night, heat-shimmer); 0 underground. */
export function getSurfaceVisionModForState(state: TobGameState): number {
  if (state.depth !== 0) return 0;
  const p = state.player;
  return getSurfaceVisionModifier({
    phase: getClockPhase(state.turn),
    depth: state.depth,
    biome: getCurrentZoneBiome(state),
    hasNightVision: hasCybernetic(p, 'night_vision') || hasCybernetic(p, 'nocturnal_thermograph'),
    hasLightMutation: p.mutations.includes('lantern_eyes'),
    fovBonus: sumEquippedStatBonus(p, 'fovBonus'),
    lit: isPlayerLit(state),
  });
}

/** Phase 13.1: the pilgrim's sight radius in this state (base radius + clock/biome surface modifier). */
export function getStateFovRadius(state: TobGameState): number {
  return Math.max(3, getPlayerFovRadius(state.player, state.depth) + getSurfaceVisionModForState(state));
}

export function getPlayerThermalProtection(p: TobActor): ThermalProtection {
  if (hasCybernetic(p, 'dermal_insulation') || p.mealBuff?.id === 'thermal_carapace') return 'insulated';
  if (hasThermalGear(p) || p.mutations.includes('cryo_glands')) return 'gear';
  return 'none';
}

/** Phase 13.1: surface ambient (°) where the pilgrim stands; null underground. */
export function getPlayerAmbientTemp(state: TobGameState): number | null {
  if (state.depth !== 0) return null;
  return getSurfaceAmbientTemp(getCurrentZoneBiome(state), state.turn);
}

export function isPlayerChilled(state: TobGameState): boolean {
  const ambient = getPlayerAmbientTemp(state);
  return ambient !== null && isChilledAmbient(ambient, getPlayerThermalProtection(state.player));
}

export function getPlayerHeatThirstMultiplier(state: TobGameState): number {
  const ambient = getPlayerAmbientTemp(state);
  return ambient === null ? 1 : getHeatThirstMultiplier(ambient, getPlayerThermalProtection(state.player));
}

/** Body temperature the pilgrim drifts toward: surface ambient (softened by thermal gear) or a neutral 25. */
export function getPlayerBodyTempTarget(state: TobGameState): number {
  const ambient = getPlayerAmbientTemp(state);
  return ambient === null ? NEUTRAL_TEMP : getExposedBodyTarget(ambient, getPlayerThermalProtection(state.player));
}

function announceClockPhase(state: TobGameState, biome: string | undefined, placeName: string): void {
  const t = getTobTime(state.turn);
  pushLog(state, `${t.icon} ${formatClockReadout(t)} — ${describePhaseArrival(t.phase, biome, placeName)}`, 'system');
}

export function inferWeaponClass(item: Pick<TobItem, 'name' | 'weaponClass'>): WeaponClass {
  if (item.weaponClass) return item.weaponClass;
  const n = item.name.toLowerCase();
  if (n.includes('dagger') || n.includes('short sword') || n.includes('knife')) return 'short_blade';
  if (n.includes('axe') || n.includes('cleaver')) return 'axe';
  if (n.includes('cudgel') || n.includes('hammer') || n.includes('maul') || n.includes('mace') || n.includes('club') || n.includes('staff')) {
    return 'cudgel';
  }
  return 'long_blade';
}

export function getMissileAmmoKind(missile: TobItem | null): AmmoKind {
  if (!missile) return 'arrow';
  if (missile.ammoKind) return missile.ammoKind;
  const n = missile.name.toLowerCase();
  if (n.includes('rifle') || n.includes('musket') || n.includes('revolver')) return 'slug';
  if (n.includes('laser') || n.includes('electro') || n.includes('freezing') || n.includes('phase') || n.includes('plasma')) {
    return 'cell';
  }
  return 'arrow';
}

export function getActorAmmoCount(actor: TobActor, kind: AmmoKind): number {
  if (actor.ammoPool) return actor.ammoPool[kind] ?? 0;
  return actor.ammo ?? 0;
}

/** Guns that burn Energy Cells, the Recoiler and the bracelets all take a socketed power cell. */
export function canHoldPowerCell(item: TobItem): boolean {
  return (
    Boolean(item.recoilerKind) ||
    item.gadgetKind === 'hologram_bracelet' ||
    item.gadgetKind === 'force_bracelet' ||
    firesCells(item)
  );
}

function firesCells(item: TobItem): boolean {
  return item.kind === 'weapon' && item.slot === 'missile' && getMissileAmmoKind(item) === 'cell';
}

/** Shots this shooter can still fire: body current if the gun is Jacked, then its socketed cell, then loose ammunition. */
export function getShotsLeft(actor: TobActor, missile: TobItem | null): number {
  const kind = getMissileAmmoKind(missile);
  const loose = getActorAmmoCount(actor, kind);
  if (!missile || kind !== 'cell') return loose;
  const body = !hasItemMod(missile, 'jacked')
    ? 0
    : hasCybernetic(actor, 'biodynamic_power_plant')
      ? Infinity
      : actor.abilities?.find((a) => a.id === 'electrical_generation')?.charges ?? 0;
  return body + (missile.powerCell ? missile.cellCharge ?? 0 : 0) + loose;
}

/** Takes one shot from wherever `getShotsLeft` found it, in the same order. */
function spendShot(actor: TobActor, missile: TobItem): void {
  const kind = getMissileAmmoKind(missile);
  if (kind === 'cell') {
    if (hasItemMod(missile, 'jacked')) {
      if (hasCybernetic(actor, 'biodynamic_power_plant')) return;
      if ((actor.abilities?.find((a) => a.id === 'electrical_generation')?.charges ?? 0) > 0) {
        actor.abilities = actor.abilities.map((a) =>
          a.id === 'electrical_generation' ? { ...a, charges: a.charges - 1 } : a
        );
        return;
      }
    }
    if (missile.powerCell && (missile.cellCharge ?? 0) > 0) {
      updateHeldItem(actor, missile.id, (it) => ({ ...it, cellCharge: (it.cellCharge ?? 0) - 1 }));
      return;
    }
  }
  const pool = { ...(actor.ammoPool ?? { arrow: actor.ammo ?? 0, slug: 0, cell: 0 }) };
  pool[kind] = Math.max(0, (pool[kind] ?? 0) - 1);
  actor.ammoPool = pool;
  if (actor.isPlayer) actor.ammo = pool.arrow + pool.slug + pool.cell;
}

/** Phase 23: rusts the item on this limb and says so. The limb must belong to a cloned actor. */
function rustPart(state: TobGameState, actor: TobActor, part: BodyPart, cause: string): void {
  if (!part.equipped) return;
  const it: TobItem = { ...part.equipped, rusted: true };
  part.equipped = it;
  if (actor.isPlayer) {
    pushLog(state, `${cause} eats into your ${it.name}: it rusts (${describeRustPenalty(it)}). A tinker can scour it.`, 'damage');
    state.recentPopups.push({ x: actor.x, y: actor.y, text: 'RUSTED', color: '#c2410c' });
  } else if (actor.isFollower || state.visible[idxOf(actor.x, actor.y)] === 1) {
    pushLog(state, `${cause} rusts ${actor.name}'s ${it.name}.`, actor.isFollower ? 'damage' : 'info');
  }
}

/**
 * Phase 23: may rust one piece of exposed metal on this actor (preferring the given slots).
 * Draws from the sim RNG only when something on them could rust, so bare or chrome-clad actors
 * leave every roll where it was.
 */
function rustActorGear(state: TobGameState, actor: TobActor, chance: number, prefer: BodyPartSlot[], cause: string): boolean {
  if (hasArt(actor, 'rustless_hand')) return false;
  if (chance <= 0 || actor.hp <= 0 || !hasRustableGear(actor.bodyParts)) return false;
  if (nextRand(state) >= chance) return false;
  const partId = pickRustTarget(actor.bodyParts, prefer, nextRand(state));
  const part = partId ? actor.bodyParts.find((bp) => bp.id === partId) : undefined;
  if (!part) return false;
  rustPart(state, actor, part, cause);
  return true;
}

/** Phase 23: the weapon that struck a rusting hide may rust in turn. */
function rustWieldedWeapon(state: TobGameState, actor: TobActor, weaponName: string, chance: number, cause: string): void {
  if (hasArt(actor, 'rustless_hand')) return;
  const part = actor.bodyParts.find(
    (bp) => !bp.severed && bp.slot === 'hand' && bp.equipped?.kind === 'weapon' && bp.equipped.name === weaponName
  );
  if (!part?.equipped || part.equipped.rusted || !isRustProne(part.equipped) || chance <= 0) return;
  if (nextRand(state) >= chance) return;
  rustPart(state, actor, part, cause);
}

/** Replaces an item in the pack or in hand with a changed copy. */
function updateHeldItem(actor: TobActor, itemId: string, change: (item: TobItem) => TobItem): void {
  actor.inventory = actor.inventory.map((it) => (it.id === itemId ? change(it) : it));
  for (const bp of actor.bodyParts) if (bp.equipped?.id === itemId) bp.equipped = change(bp.equipped);
}

function findHeldItem(actor: TobActor, itemId: string): TobItem | undefined {
  return (
    actor.inventory.find((it) => it.id === itemId) ??
    actor.bodyParts.find((bp) => bp.equipped?.id === itemId)?.equipped ??
    undefined
  );
}

export function hasEquippedWeaponClass(actor: TobActor, cls: WeaponClass): boolean {
  return actor.bodyParts.some(
    (bp) => !bp.severed && bp.slot === 'hand' && bp.equipped?.kind === 'weapon' && inferWeaponClass(bp.equipped) === cls
  );
}

export function getActorAV(actor: TobActor): number {
  let av = actor.baseAV + (actor.glowcrust ? 1 : 0) - (actor.cleavePenalty ?? 0);
  av += actor.naturalAV ?? 0;
  if (actor.mutations.includes('carapace')) av += 2 + getMutationRank(actor, 'carapace');
  if (actor.defects?.includes('brittle_bones')) av = Math.max(0, av - 2);
  if (hasCybernetic(actor, 'dermal_insulation')) av += 1;
  if (hasCybernetic(actor, 'subdermal_aegis_weave')) av += 2;
  if (actor.mealBuff?.id === 'thermal_carapace' || actor.mealBuff?.id === 'vitality_brew') av += 2;
  if (
    actor.isPlayer &&
    actor.skills?.includes('long_blade_stance') &&
    (actor.stance ?? 'dueling') === 'defensive' &&
    hasEquippedWeaponClass(actor, 'long_blade')
  ) {
    av += 1;
  }
  if (hasSkill(actor, 'tac_steel_skin')) av += 1;
  if (hasSkill(actor, 'tac_veteran')) av += 1;
  if (hasSkill(actor, 'sv_last_stand') && isBelowHpFraction(actor, 0.25)) av += 2;
  if (hasArt(actor, 'brine_ward')) av += 2;
  for (const part of actor.bodyParts) {
    if (!part.severed && part.equipped?.av) {
      av += Math.max(0, part.equipped.av - getRustPenalty(part.equipped).av);
    }
  }
  return Math.max(0, av);
}

export function getActorDV(actor: TobActor): number {
  let dv = actor.baseDV + attrMod(getActorEffectiveAgi(actor)) + (actor.shadeTurns > 0 ? 10 : 0) - (actor.glowcrust ? 1 : 0);
  if (hasCybernetic(actor, 'optical_bioscanner')) dv += 1;
  if (hasCybernetic(actor, 'subdermal_aegis_weave')) dv += 1;
  if (actor.mutations.includes('wings')) dv += 1 + getMutationRank(actor, 'wings');
  if (actor.mutations.includes('prehensile_tail')) dv += 1;
  if (actor.mealBuff?.id === 'vitality_brew') dv += 2;
  else if (actor.mealBuff?.id === 'hearth_warmed') dv += 1;
  if (actor.isPlayer && actor.skills?.includes('long_blade_stance') && hasEquippedWeaponClass(actor, 'long_blade')) {
    const st = actor.stance ?? 'dueling';
    if (st === 'defensive') dv += 2;
    else if (st === 'aggressive') dv -= 2;
  }
  if (hasSkill(actor, 'tac_footwork')) dv += 1;
  if (hasSkill(actor, 'tac_veteran')) dv += 1;
  if (hasSkill(actor, 'sv_last_stand') && isBelowHpFraction(actor, 0.25)) dv += 3;
  if (hasArt(actor, 'brine_ward')) dv += 2;
  for (const part of actor.bodyParts) {
    if (!part.severed && part.equipped?.dv) {
      dv += part.equipped.dv - getRustPenalty(part.equipped).dv;
    }
  }
  return Math.max(1, dv);
}

export interface WeaponProfile {
  name: string;
  diceCount: number;
  diceSides: number;
  dmgBonus: number;
  pv: number;
  maxPV?: number;
  uncappedPV?: number;
  isVibro?: boolean;
  hitBonus: number;
  canDismember: boolean;
  weaponClass?: WeaponClass;
  /** Fired from a bow or gun (archery skills apply). */
  isMissile?: boolean;
  /** Crits on a natural 19-20. */
  expandedCrit?: boolean;
  /** Every mod on the weapon. PV, damage and hit bonuses are already in the numbers above. */
  mods?: WeaponModKind[];
  /** Made for the off hand: no accuracy penalty there, and it finds its opening more often. */
  offhand?: boolean;
  /** Chance for a penetrating hit to open a bleed, and how long it runs. */
  bleedChance?: number;
  bleedTurns?: number;
  /** Extra penetration when charging. Weapons with this never skip their swing on a charge. */
  chargePV?: number;
}

export function getActorEffectiveQuickness(
  actor: TobActor,
  clockCtx?: { turn: number; depth: number }
): number {
  let gearQn = 0;
  for (const bp of actor.bodyParts) {
    if (!bp.severed && bp.equipped?.quicknessBonus) {
      gearQn += bp.equipped.quicknessBonus;
    }
  }
  let solarQn = 0;
  if (clockCtx && actor.mutations.includes('photosynthetic_skin')) {
    const photo = getPhotosyntheticProfile(
      getBaseMutationRank(actor, 'photosynthetic_skin'),
      getClockPhase(clockCtx.turn),
      clockCtx.depth
    );
    solarQn = photo.quicknessBonus;
  }
  return computeEffectiveQuickness(actor.quickness, gearQn + solarQn, 0);
}

export function getActorMoveSpeed(actor: TobActor): number {
  let gearMs =
    (hasCybernetic(actor, 'spring_tendons') ? 20 : 0) +
    (hasCybernetic(actor, 'hydraulic_treads') ? 15 : 0) +
    (hasSkill(actor, 'tac_fleet') ? 10 : 0) +
    (hasArt(actor, 'salt_road') ? 15 : 0);
  if (actor.mutations.includes('multiple_legs')) {
    gearMs += getMultipleLegsProfile(getBaseMutationRank(actor, 'multiple_legs')).moveSpeedBonus;
  }
  for (const bp of actor.bodyParts) {
    if (!bp.severed && bp.equipped?.moveSpeedBonus) {
      gearMs += bp.equipped.moveSpeedBonus;
    }
  }
  return computeEffectiveMoveSpeed(
    actor.moveSpeed ?? 100,
    gearMs,
    actor.sprintTurns > 0,
    actor.isPlayer && isOverburdened(actor)
  );
}

export function getActorMoveCost(actor: TobActor): number {
  return computeMoveEnergyCost(getActorMoveSpeed(actor));
}

/** How often an extra hand swings, and the to-hit it gives up when it does. */
export function getOffhandTerms(attacker: TobActor, weapon: WeaponProfile): { chance: number; penalty: number } {
  const flurry = attacker.isPlayer && Boolean(attacker.skills?.includes('short_blade_flurry')) && weapon.weaponClass === 'short_blade';
  return {
    chance: flurry ? 0.9 : weapon.offhand ? BALANCED_OFFHAND_SWING_CHANCE : OFFHAND_SWING_CHANCE,
    penalty: weapon.offhand ? 0 : OFFHAND_HIT_PENALTY,
  };
}

/** Flat bonuses the skill trees give a melee weapon of this class (player only). */
function getWeaponSkillBonus(actor: TobActor, wClass: WeaponClass | undefined): { hit: number; pv: number; dmg: number; expandedCrit: boolean } {
  const out = { hit: 0, pv: 0, dmg: 0, expandedCrit: false };
  if (!actor.isPlayer) return out;
  if (hasArt(actor, 'rustless_hand')) { out.hit += 1; out.pv += 1; }
  if (!wClass) return out;
  if (wClass === 'long_blade') {
    if (hasSkill(actor, 'lb_discipline')) { out.hit += 1; out.pv += 1; }
    if (hasSkill(actor, 'lb_master')) { out.dmg += 2; out.expandedCrit = true; }
  } else if (wClass === 'axe') {
    if (hasSkill(actor, 'axe_hew')) out.dmg += 2;
    if (hasSkill(actor, 'axe_berserk') && isBelowHpFraction(actor, 0.5)) { out.pv += 2; out.dmg += 2; }
  } else if (wClass === 'short_blade') {
    if (hasSkill(actor, 'sb_quick_hands')) out.hit += 2;
    if (hasSkill(actor, 'sb_rapid_jab')) out.expandedCrit = true;
  } else if (wClass === 'cudgel') {
    if (hasSkill(actor, 'cg_bonecrusher')) out.pv += 1;
    if (hasSkill(actor, 'cg_shatterer')) out.expandedCrit = true;
  }
  return out;
}

/** A body that has hands, and every one of them severed. Beasts without hands are never armless. */
export function isArmless(actor: TobActor): boolean {
  const hands = actor.bodyParts.filter((bp) => bp.slot === 'hand');
  return hands.length > 0 && hands.every((bp) => bp.severed);
}

export function getActorWeapons(actor: TobActor): WeaponProfile[] {
  const strBonus = attrMod(getActorEffectiveStr(actor));
  const carbideBonus = hasCybernetic(actor, 'carbide_hand_bones') ? 2 : 0;
  const weapons: WeaponProfile[] = [];

  for (const part of actor.bodyParts) {
    if (part.severed || part.slot !== 'hand') continue;
    const eq = part.equipped;
    if (eq && eq.kind === 'weapon') {
      const wClass = inferWeaponClass(eq);
      const lbActive =
        actor.isPlayer &&
        actor.skills?.includes('long_blade_stance') &&
        wClass === 'long_blade';
      const st = actor.stance ?? 'dueling';
      const stancePV = lbActive ? (st === 'aggressive' ? 2 : st === 'dueling' ? 1 : 0) : 0;
      const stanceHit = lbActive && st === 'dueling' ? 2 : 0;
      const stanceDmg = lbActive && st === 'aggressive' ? 2 : 0;
      const sk = getWeaponSkillBonus(actor, wClass);
      const mealPV = (actor.mealBuff?.id === 'sand_strider' ? 1 : 0) + sk.pv;
      const mealHit = (actor.mealBuff?.id === 'sand_strider' ? 2 : 0) + (hasCybernetic(actor, 'optical_bioscanner') ? 2 : 0) + sk.hit;
      const rust = getRustPenalty(eq);
      const sharpPV = (eq.basePV ?? 4) + carbideBonus + stancePV + mealPV;
      const basePV = sharpPV - rust.pv;
      const maxPV = (eq.maxPV ?? sharpPV + 2) + carbideBonus + stancePV + mealPV - rust.pv;
      weapons.push({
        name: eq.name,
        diceCount: eq.diceCount ?? 1,
        diceSides: eq.diceSides ?? 4,
        dmgBonus: (eq.dmgBonus ?? 0) + stanceDmg + sk.dmg - rust.dmg,
        expandedCrit: sk.expandedCrit,
        pv: Math.max(1, Math.min(maxPV, basePV + strBonus)),
        maxPV,
        uncappedPV: Math.max(1, basePV + strBonus),
        isVibro: Boolean(eq.isVibro),
        hitBonus: (eq.hitBonus ?? 0) + stanceHit + mealHit,
        canDismember: Boolean(eq.canDismember) || (wClass === 'axe' && Boolean(actor.skills?.includes('axe_cleave'))),
        weaponClass: wClass,
        offhand: Boolean(eq.offhand),
        mods: getItemMods(eq),
      });
    }
  }

  if (weapons.length === 0) {
    if (hasCybernetic(actor, 'carbide_hand_bones') && !isArmless(actor)) {
      weapons.push({
        name: 'carbide fists',
        diceCount: 1,
        diceSides: 8,
        dmgBonus: 1,
        pv: Math.max(1, Math.min(10, 7 + strBonus)),
        maxPV: 10,
        uncappedPV: Math.max(1, 7 + strBonus),
        hitBonus: 1,
        canDismember: false,
      });
    } else if (isArmless(actor) && /fist/i.test(actor.naturalWeapon.name)) {
      // No hand left to make a fist: a kick while there are feet, else the forehead. A torso once went on
      // punching "with bare fists" after a Mantis Stalker took both arms.
      const feet = actor.bodyParts.some((bp) => bp.slot === 'feet' && !bp.severed);
      weapons.push({
        name: feet ? 'a desperate kick' : 'a headbutt',
        diceCount: 1,
        diceSides: feet ? 3 : 2,
        dmgBonus: 0,
        pv: Math.max(1, Math.min(feet ? 4 : 3, (feet ? 2 : 1) + strBonus)),
        maxPV: feet ? 4 : 3,
        uncappedPV: Math.max(1, (feet ? 2 : 1) + strBonus),
        hitBonus: -2,
        canDismember: false,
      });
    } else {
      const nw = actor.naturalWeapon;
      weapons.push({
        name: nw.name,
        diceCount: nw.diceCount,
        diceSides: nw.diceSides,
        dmgBonus: 0,
        pv: Math.max(1, Math.min(nw.maxPV, nw.basePV + strBonus)),
        maxPV: nw.maxPV,
        uncappedPV: Math.max(1, nw.basePV + strBonus),
        hitBonus: 0,
        canDismember: nw.name.includes('cleaver') || nw.name.includes('scythe') || nw.name.includes('maul'),
      });
    }
  }

  if (actor.mutations.includes('prehensile_tail')) {
    weapons.push({
      name: 'tail-lash',
      diceCount: 1,
      diceSides: 4,
      dmgBonus: 0,
      pv: Math.max(1, Math.min(7, 5 + strBonus)),
      hitBonus: 0,
      canDismember: false,
    });
  }

  if (actor.mutations.includes('horns')) {
    const head = actor.bodyParts.find((bp) => bp.slot === 'head');
    if (!head || !head.severed) {
      const horns = getHornsProfile(getMutationRank(actor, 'horns'));
      weapons.push({
        name: 'jagged horns',
        diceCount: 1,
        diceSides: horns.diceSides,
        dmgBonus: horns.dmgBonus,
        pv: Math.max(1, Math.min(horns.maxPV, horns.basePV + strBonus)),
        maxPV: horns.maxPV,
        uncappedPV: Math.max(1, horns.basePV + strBonus),
        hitBonus: horns.hitBonus,
        canDismember: false,
        bleedChance: horns.bleedChance,
        bleedTurns: horns.bleedTurns,
        chargePV: horns.chargePV,
      });
    }
  }

  return weapons;
}

export function getActorWeapon(actor: TobActor): WeaponProfile {
  return getActorWeapons(actor)[0];
}

// ============================================================================
// Recursive Shadowcasting FOV
// ============================================================================
const OCTANT_TRANSFORMS: readonly [number, number, number, number][] = [
  [1, 0, 0, 1],
  [0, 1, 1, 0],
  [0, -1, 1, 0],
  [-1, 0, 0, 1],
  [-1, 0, 0, -1],
  [0, -1, -1, 0],
  [0, 1, -1, 0],
  [1, 0, 0, -1],
];

export function computeFov(
  tiles: TileCell[],
  originX: number,
  originY: number,
  radius: number,
  visible: Uint8Array,
  explored: Uint8Array
): void {
  visible.fill(0);
  if (inBounds(originX, originY)) {
    const oIdx = idxOf(originX, originY);
    visible[oIdx] = 1;
    explored[oIdx] = 1;
  }

  const r2 = radius * radius;

  const castLight = (
    row: number,
    startSlope: number,
    endSlope: number,
    xx: number,
    xy: number,
    yx: number,
    yy: number
  ) => {
    if (startSlope < endSlope) return;
    let nextStart = startSlope;

    for (let j = row; j <= radius; j++) {
      let dx = -j - 1;
      const dy = -j;
      let blocked = false;

      while (dx <= 0) {
        dx += 1;
        const mapX = originX + dx * xx + dy * xy;
        const mapY = originY + dx * yx + dy * yy;
        const lSlope = (dx - 0.5) / (dy + 0.5);
        const rSlope = (dx + 0.5) / (dy - 0.5);

        if (startSlope < rSlope) continue;
        if (endSlope > lSlope) break;

        if (inBounds(mapX, mapY)) {
          if (dx * dx + dy * dy <= r2) {
            const i = idxOf(mapX, mapY);
            visible[i] = 1;
            explored[i] = 1;
          }

          const opaque = isSightBlocked(tiles[idxOf(mapX, mapY)]);
          if (blocked) {
            if (opaque) {
              nextStart = rSlope;
            } else {
              blocked = false;
              startSlope = nextStart;
            }
          } else if (opaque && j < radius) {
            blocked = true;
            castLight(j + 1, startSlope, lSlope, xx, xy, yx, yy);
            nextStart = rSlope;
          }
        }
      }
      if (blocked) break;
    }
  };

  for (const [xx, xy, yx, yy] of OCTANT_TRANSFORMS) {
    castLight(1, 1.0, 0.0, xx, xy, yx, yy);
  }
}

// ============================================================================
// 7x7 Overworld Generator
// ============================================================================
function generateOverworld(rng: { rngState: number }): OverworldTile[] {
  const tiles: OverworldTile[] = [];
  const riverX = new Int32Array(OW_H);
  let rx = 16 + randInt(rng, -2, 2);
  for (let y = 0; y < OW_H; y++) {
    riverX[y] = rx;
    rx = Math.max(10, Math.min(26, rx + randInt(rng, -1, 1)));
  }

  const lakeCx = 32;
  const lakeCy = 18;
  // Banana groves grow in a few tight pockets (~4% of the map), not as basin-wide speckle.
  // Centres come from a private LCG seeded off the world rng, so the shared stream is untouched.
  let groveSeed = (rng.rngState ^ 0x9e3779b9) >>> 0;
  const groveRand = () => {
    groveSeed = (Math.imul(groveSeed, 1664525) + 1013904223) >>> 0;
    return groveSeed / 4294967296;
  };
  const groveCentres: Array<{ x: number; y: number; r: number }> = [];
  for (let tries = 0; groveCentres.length < 3 && tries < 200; tries++) {
    const gx = 11 + Math.floor(groveRand() * 17);
    const gy = 5 + Math.floor(groveRand() * 16);
    if (Math.hypot(gx - 18, gy - 12) < 4) continue; // keep the home village clear
    if (groveCentres.some((c) => Math.hypot(c.x - gx, c.y - gy) < 7)) continue;
    groveCentres.push({ x: gx, y: gy, r: 2.0 + groveRand() * 0.8 });
  }

  for (let y = 0; y < OW_H; y++) {
    for (let x = 0; x < OW_W; x++) {
      let biome: OverworldBiome;
      let customName: string | null = null;
      let landmarkId: LandmarkId | undefined;
      let settlementId: SettlementId | undefined;
      let originBiome: OverworldBiome | undefined;

      // 3 Named Settlements + 3 Named Destination Landmarks
      if (x === 18 && y === 12) {
        biome = 'settlement';
        settlementId = 'oakhaven';
        originBiome = 'bone_jungle';
        customName = 'Oakhaven Cistern';
      } else if (x === 7 && y === 17) {
        biome = 'settlement';
        settlementId = 'salt_well';
        originBiome = 'salt_dunes';
        customName = 'Salt-Well Outpost';
      } else if (x === 31 && y === 6) {
        biome = 'settlement';
        settlementId = 'spindle_bazaar';
        originBiome = 'mountains';
        customName = 'Spindle Bazaar';
      } else if (x === 13 && y === 15) {
        biome = 'kiln_ruins';
        landmarkId = 'rust_wells';
        customName = 'The Rust Wells';
      } else if (x === 25 && y === 16) {
        biome = 'fungal_marshes';
        landmarkId = 'golgotha_pit';
        customName = 'Golgotha Pit';
      } else if (x === 29 && y === 3) {
        biome = 'mountains';
        landmarkId = 'spindle_spire';
        customName = 'Spindle Spire';
      } else {
        // Southeastern Salt Lake
        const lakeDist = Math.hypot((x - lakeCx) * 0.85, (y - lakeCy) * 1.15);
        // Winding River
        const onRiver = Math.abs(x - riverX[y]) <= (y > 14 && y < 20 ? 1 : 0);

        if (lakeDist < 3.6 || onRiver) {
          biome = 'river';
          customName = lakeDist < 3.6 ? 'Brine Mere' : 'Salt River';
        } else if (y <= 2 + (x % 3 === 0 ? 1 : 0) || (x > 24 && y < 6 && nextRand(rng) < 0.55)) {
          biome = 'mountains';
        } else if (lakeDist < 5.7) {
          biome = 'brine_reef';
        } else if (x < 9 + Math.floor(Math.sin(y * 0.4) * 2)) {
          biome = 'salt_dunes';
        } else if (x > 28 + Math.floor(Math.cos(y * 0.35) * 2)) {
          biome = 'fungal_marshes';
        } else if (y <= 5 + ((x * 7 + 3) % 3 === 0 ? 1 : 0) && x >= 11 && x <= 26) {
          biome = 'glass_steppe';
        } else {
          // Central basin: Bone Jungle with pockets of Kiln Ruins
          const ruinNoise = Math.sin(x * 0.55) * Math.cos(y * 0.55) + (nextRand(rng) - 0.5) * 0.6;
          const inGrove = groveCentres.some(
            (c) => Math.hypot(x - c.x, (y - c.y) * 1.15) < c.r + ruinNoise * 0.6
          );
          biome = inGrove ? 'banana_grove' : ruinNoise > 0.35 ? 'kiln_ruins' : 'bone_jungle';
        }
      }

      const meta = BIOME_META[biome];
      tiles.push({
        x,
        y,
        biome,
        settlementId,
        originBiome,
        landmarkId,
        name: customName || meta.name,
        glyph: meta.glyph,
        color: meta.color,
        visited: Math.hypot(x - 18, y - 12) <= 2.2,
      });
    }
  }

  // 4th Settlement: Seeded Procedural Frontier Hamlet (isolated LCG so shared rng stream stays untouched)
  const reservedAnchors: Array<[number, number]> = [
    [18, 12], [7, 17], [31, 6],
    [13, 15], [25, 16], [29, 3],
    [9, 6], [34, 12], [19, 21],
  ];
  const frontierPool = tiles.filter((t) => {
    if (t.x < 3 || t.x >= OW_W - 3 || t.y < 3 || t.y >= OW_H - 3) return false;
    if (t.biome !== 'salt_dunes' && t.biome !== 'kiln_ruins' && t.biome !== 'fungal_marshes') return false;
    if (t.landmarkId || t.settlementId) return false;
    return reservedAnchors.every(([ax, ay]) => Math.hypot(t.x - ax, t.y - ay) >= 4.5);
  });
  if (frontierPool.length > 0) {
    let fSeed = (rng.rngState ^ 0x517cc1b7) >>> 0;
    fSeed = (Math.imul(fSeed, 1664525) + 1013904223) >>> 0;
    const chosen = frontierPool[fSeed % frontierPool.length];
    const hostBiome = chosen.biome as FrontierOriginBiome;
    chosen.originBiome = hostBiome;
    chosen.biome = 'settlement';
    chosen.settlementId = 'frontier_village';
    chosen.name = generateFrontierVillageName(fSeed, hostBiome);
    chosen.glyph = BIOME_META.settlement.glyph;
    chosen.color = BIOME_META.settlement.color;
  }

  // Phase 13.1: Red-Salt Canyons — mesa ravines eroded into the inland rim of the dune sea.
  // Pure post-pass with no rng draws, run after every settlement/landmark/frontier pick, so the
  // shared stream and every named site stay exactly where they were.
  for (const t of tiles) {
    if (t.biome !== 'salt_dunes' || t.settlementId || t.landmarkId) continue;
    if (t.y < 4 || t.y > OW_H - 3) continue;
    const duneEdge = 9 + Math.floor(Math.sin(t.y * 0.4) * 2);
    if (t.x < duneEdge - 4) continue;
    if (reservedAnchors.some(([ax, ay]) => Math.hypot(t.x - ax, t.y - ay) < 1.5)) continue;
    const mesa = Math.sin(t.x * 1.3 + t.y * 0.45) + Math.cos(t.y * 0.8 - t.x * 0.35);
    if (mesa < 0.15) continue;
    t.biome = 'salt_canyons';
    t.name = BIOME_META.salt_canyons.name;
    t.glyph = BIOME_META.salt_canyons.glyph;
    t.color = BIOME_META.salt_canyons.color;
  }

  return tiles;
}

/**
 * Phase 13.1: Red-Salt Canyons surface geometry — meandering east-west ravines pinching to 1-tile
 * choke points, north-south slot canyons tying them together, and open sunlit flats.
 */
function carveCanyonRavines(rng: { rngState: number }) {
  const solid = new Uint8Array(MAP_W * MAP_H).fill(1);
  const carve = (x: number, y: number) => {
    if (x > 0 && y > 0 && x < MAP_W - 1 && y < MAP_H - 1) solid[idxOf(x, y)] = 0;
  };
  const ravines = randInt(rng, 2, 3);
  for (let r = 0; r < ravines; r++) {
    let cy = Math.round(((r + 1) * MAP_H) / (ravines + 1)) + randInt(rng, -1, 1);
    let width = randInt(rng, 2, 3);
    for (let x = 1; x < MAP_W - 1; x++) {
      const m = nextRand(rng);
      if (m < 0.2) cy -= 1;
      else if (m > 0.8) cy += 1;
      cy = Math.max(2, Math.min(MAP_H - 3, cy));
      const w = nextRand(rng);
      if (w < 0.1) width = 1;
      else if (w < 0.32) width = randInt(rng, 2, 4);
      const top = cy - Math.floor((width - 1) / 2);
      for (let y = top; y < top + width; y++) carve(x, y);
    }
  }
  const slots = randInt(rng, 2, 4);
  for (let s = 0; s < slots; s++) {
    let cx = Math.round(((s + 1) * MAP_W) / (slots + 1)) + randInt(rng, -3, 3);
    const w = randInt(rng, 1, 2);
    for (let y = 1; y < MAP_H - 1; y++) {
      const m = nextRand(rng);
      if (m < 0.25) cx -= 1;
      else if (m > 0.75) cx += 1;
      cx = Math.max(2, Math.min(MAP_W - 3, cx));
      for (let x = cx; x < cx + w; x++) carve(x, y);
    }
  }
  const flats = randInt(rng, 2, 3);
  for (let f = 0; f < flats; f++) {
    const fx = randInt(rng, 6, MAP_W - 7);
    const fy = randInt(rng, 5, MAP_H - 6);
    const rx = randInt(rng, 3, 5);
    const ry = randInt(rng, 2, 3);
    for (let y = fy - ry - 1; y <= fy + ry + 1; y++) {
      for (let x = fx - rx - 1; x <= fx + rx + 1; x++) {
        const d = ((x - fx) / rx) ** 2 + ((y - fy) / ry) ** 2;
        if (d <= 1 + (nextRand(rng) - 0.5) * 0.35) carve(x, y);
      }
    }
  }
  return solid;
}

// ============================================================================
// Procedural Zone / Stratum Generator
// ============================================================================
interface ZoneGenContext {
  settlementId?: SettlementId;
  originBiome?: OverworldBiome;
  landmarkId?: LandmarkId;
  historicDomain?: SultanDomain;
  historicSultanIdx?: number;
  subX?: number;
  subY?: number;
}

export function buildZoneGenContext(
  owTile: OverworldTile | undefined,
  sultans: SultanRecord[] | undefined,
  subX = 1,
  subY = 1
): ZoneGenContext {
  const isCenter = subX === 1 && subY === 1;
  const historicSultan =
    isCenter && typeof owTile?.historicSiteSultanIdx === 'number'
      ? sultans?.[owTile.historicSiteSultanIdx]
      : undefined;
  return {
    settlementId: isCenter && owTile?.biome === 'settlement' ? resolveSettlementId(owTile) : undefined,
    originBiome: owTile?.originBiome,
    landmarkId: isCenter ? owTile?.landmarkId : undefined,
    historicDomain: historicSultan?.domains?.[0],
    historicSultanIdx: historicSultan?.index,
    subX,
    subY,
  };
}

/**
 * Phase 22: fresh water is scarce. Wild pools in the fungal marshes, on the brine reefs and in the salt
 * canyons are brackish, and so are three in four pools underground. Rivers, other surface puddles and every
 * town cistern stay fresh. Decided from the roll already made for the pool, so seeds keep their layouts.
 */
/** Brine drinks clean for brine gills, and for everyone once the Flood has salted their blood. */
/** The body the pilgrim is in wears the Signatory Seal: brackish water runs fresh as they draw it. Render-safe. */
export function bearsSeal(state: TobGameState): boolean {
  return state.player.bodyParts.some((bp) => bp.equipped?.bound === 'seal');
}

export function drinksBrineClean(state: TobGameState): boolean {
  return state.player.mutations.includes('brine_gills') || state.pylonEnding === 'flood' || bearsSeal(state);
}

/**
 * What an Act II ending does to a surface zone generated after it (never to one already walked, which keeps
 * its cache). Weir: wild brackish pools run fresh. Flood: hash-picked brackish basins on open floor.
 * Draws no RNG, so the zone's spawns and loot roll exactly as they would have.
 */
function applyEndingToFreshZone(state: TobGameState, spawn: { x: number; y: number }): void {
  if (state.depth !== 0 || !state.pylonEnding) return;
  // The breach turned no water; only Usurp does, and it runs clear like the Weir's.
  if (state.pylonEnding === 'weir' || (state.pylonEnding === 'breach' && state.sump?.verdict === 'usurp')) {
    // Act III: a shattered ledger leaves the water to the rock.
    if (state.sump?.verdict === 'shatter') return;
    state.tiles.forEach((t, i) => {
      if (t.liquid?.kind === 'brackish_water') state.tiles[i] = { ...t, liquid: { ...t.liquid, kind: 'water' } };
    });
  } else if (state.pylonEnding === 'flood') {
    const owTile = state.overworld[owIdxOf(state.owX, state.owY)];
    if (owTile?.landmarkId === 'deep_sump') {
      dressFloodIntake(state, spawn);
      return;
    }
    // Act III: a shattered ledger lets the tide go out.
    if (state.sump?.verdict === 'shatter') return;
    if (owTile?.biome === 'settlement' || owTile?.landmarkId) return;
    const open = (i: number) => {
      const t = state.tiles[i];
      if (!t || t.kind !== 'floor' || t.liquid || t.feature || t.isHiddenCache || t.isBecomingNook || t.container) return false;
      return Math.max(Math.abs((i % MAP_W) - spawn.x), Math.abs(Math.floor(i / MAP_W) - spawn.y)) > 2;
    };
    for (const { i, drams } of getFloodBasins(MAP_W, MAP_H, floodZoneSeed(state.seed, state.owX, state.owY), open)) {
      state.tiles[i] = { ...state.tiles[i], liquid: { kind: 'brackish_water', drams } };
    }
  }
}

/**
 * Act III under the Flood: the Sump's collar as the Weir finds it, then drowned. The plug and its dry flotsam
 * are gone, brine lies over the threshold, and flood basins cover the ground outside. Same walls, stone, gate
 * and shaft; no RNG.
 */
function dressFloodIntake(state: TobGameState, spawn: { x: number; y: number }): void {
  const c = SUMP_LAYOUT.collar;
  const { ox, oy } = getSetPieceFrame();
  state.tiles.forEach((t, i) => {
    if (t.feature === 'bio_plug' || t.feature === 'flotsam') state.tiles[i] = { ...t, kind: 'floor', feature: undefined };
  });
  const brine = (i: number, drams: number) => {
    const t = state.tiles[i];
    if (t.kind === 'floor' && !t.feature) state.tiles[i] = { ...t, liquid: { kind: 'brackish_water', drams } };
  };
  const open = (i: number) => {
    const x = i % MAP_W;
    const y = Math.floor(i / MAP_W);
    const t = state.tiles[i];
    if (!t || t.kind !== 'floor' || t.liquid || t.feature || t.container) return false;
    if (x - ox >= c.x0 && x - ox <= c.x1 && y - oy >= c.y0 && y - oy <= c.y1) return false;
    return Math.max(Math.abs(x - spawn.x), Math.abs(y - spawn.y)) > 2;
  };
  for (const b of getFloodBasins(MAP_W, MAP_H, floodZoneSeed(state.seed, state.owX, state.owY), open)) brine(b.i, b.drams);
  for (const p of FLOOD_LAYOUT.brine) brine(idxOf(p.x + ox, p.y + oy), 8);
}

export function getWildWaterKind(depth: number, biome: OverworldBiome, lRoll: number): LiquidKind {
  if (depth === 0) {
    return biome === 'fungal_marshes' || biome === 'brine_reef' || biome === 'salt_canyons' ? 'brackish_water' : 'water';
  }
  return Math.floor(lRoll * 4096) % 4 === 0 ? 'water' : 'brackish_water';
}

function generateStratumMap(
  rng: { rngState: number },
  depth: number,
  biome: OverworldBiome,
  ctx?: ZoneGenContext,
  dims: MapDims = getZoneDims(depth)
): {
  tiles: TileCell[];
  mapW: number;
  mapH: number;
  spawn: { x: number; y: number };
  stairsDown: { x: number; y: number };
  stairsUp: { x: number; y: number } | null;
  floorCoords: Array<{ x: number; y: number }>;
} {
  // Phase 24A: the engine now works on the new zone's grid; the caller installs it (installZoneMap).
  bindMapDims(dims.w, dims.h);
  let solid = new Uint8Array(MAP_W * MAP_H);
  const wallDensity =
    depth === 0 && biome === 'settlement'
      ? 0.14
      : depth === 0 && biome === 'salt_dunes'
        ? 0.28
        : depth === 0 && biome === 'glass_steppe'
          ? 0.3
          : depth === 0 && biome === 'brine_reef'
            ? 0.38
            : depth === 0 && biome === 'banana_grove'
              ? 0.4
              : depth === 0 && biome === 'mountains'
                ? 0.52
                : 0.45;

  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const border = x === 0 || y === 0 || x === MAP_W - 1 || y === MAP_H - 1;
      solid[idxOf(x, y)] = border ? 1 : nextRand(rng) < wallDensity ? 1 : 0;
    }
  }

  for (let pass = 0; pass < 4; pass++) {
    const next = new Uint8Array(MAP_W * MAP_H);
    for (let y = 0; y < MAP_H; y++) {
      for (let x = 0; x < MAP_W; x++) {
        if (x === 0 || y === 0 || x === MAP_W - 1 || y === MAP_H - 1) {
          next[idxOf(x, y)] = 1;
          continue;
        }
        let walls = 0;
        for (let oy = -1; oy <= 1; oy++) {
          for (let ox = -1; ox <= 1; ox++) {
            if (ox === 0 && oy === 0) continue;
            if (solid[idxOf(x + ox, y + oy)]) walls++;
          }
        }
        next[idxOf(x, y)] = walls >= 5 || (walls === 4 && solid[idxOf(x, y)]) ? 1 : 0;
      }
    }
    solid = next;
  }

  const chamberCount = depth === 0 && biome === 'settlement' ? 5 : randInt(rng, 3, 4);
  for (let c = 0; c < chamberCount; c++) {
    const rw = randInt(rng, 5, 9);
    const rh = randInt(rng, 4, 6);
    const rx = randInt(rng, 2, MAP_W - rw - 3);
    const ry = randInt(rng, 2, MAP_H - rh - 3);
    for (let y = ry; y < ry + rh; y++) {
      for (let x = rx; x < rx + rw; x++) {
        solid[idxOf(x, y)] = 0;
      }
    }
  }

  // Phase 13.1: Red-Salt Canyons swap cave noise for carved ravines (new biome; other biomes' rng untouched).
  if (depth === 0 && biome === 'salt_canyons') solid = carveCanyonRavines(rng);

  const comp = new Int32Array(MAP_W * MAP_H).fill(-1);
  const regions: Array<Array<{ x: number; y: number }>> = [];

  for (let y = 1; y < MAP_H - 1; y++) {
    for (let x = 1; x < MAP_W - 1; x++) {
      const startIdx = idxOf(x, y);
      if (solid[startIdx] || comp[startIdx] !== -1) continue;
      const cid = regions.length;
      const cells: Array<{ x: number; y: number }> = [];
      const queue: Array<{ x: number; y: number }> = [{ x, y }];
      comp[startIdx] = cid;
      while (queue.length > 0) {
        const cur = queue.shift()!;
        cells.push(cur);
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const nx = cur.x + dx;
          const ny = cur.y + dy;
          if (nx <= 0 || ny <= 0 || nx >= MAP_W - 1 || ny >= MAP_H - 1) continue;
          const ni = idxOf(nx, ny);
          if (!solid[ni] && comp[ni] === -1) {
            comp[ni] = cid;
            queue.push({ x: nx, y: ny });
          }
        }
      }
      regions.push(cells);
    }
  }

  regions.sort((a, b) => b.length - a.length);
  if (regions.length > 1) {
    const main = regions[0];
    for (let r = 1; r < regions.length; r++) {
      const src = pickOne(rng, regions[r]);
      const dst = pickOne(rng, main);
      let cx = src.x;
      let cy = src.y;
      while (cx !== dst.x) {
        solid[idxOf(cx, cy)] = 0;
        cx += cx < dst.x ? 1 : -1;
      }
      while (cy !== dst.y) {
        solid[idxOf(cx, cy)] = 0;
        cy += cy < dst.y ? 1 : -1;
      }
    }
  }

  const tiles: TileCell[] = new Array(MAP_W * MAP_H);
  const floorCoords: Array<{ x: number; y: number }> = [];

  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const i = idxOf(x, y);
      if (solid[i]) {
        tiles[i] = { kind: 'wall', liquid: null, glyphVariant: randInt(rng, 0, 3) };
      } else {
        const roll = nextRand(rng);
        const kind: TileKind = roll < 0.08 ? 'rubble' : 'floor';
        let liquid: LiquidPool | null = null;
        const puddleChance =
          biome === 'river'
            ? 0.14
            : biome === 'brine_reef'
              ? 0.11
              : biome === 'fungal_marshes'
                ? 0.07
                : biome === 'glass_steppe'
                  ? 0.045
                  : biome === 'salt_canyons'
                    ? 0.02
                    : 0.035;
        if (roll >= 0.08 && roll < 0.08 + puddleChance) {
          const lRoll = nextRand(rng);
          const lKind: LiquidKind =
            biome === 'settlement'
              ? 'water'
              : biome === 'brine_reef'
                ? lRoll < 0.65
                  ? 'water'
                  : 'acid'
                : biome === 'glass_steppe'
                  ? lRoll < 0.55
                    ? 'oil'
                    : lRoll < 0.85
                      ? 'acid'
                      : 'water'
                  : biome === 'salt_canyons'
                    ? lRoll < 0.6
                      ? 'water'
                      : 'oil'
                  : lRoll < 0.55
                    ? 'water'
                    : lRoll < 0.78
                      ? 'blood'
                      : lRoll < 0.9
                        ? 'oil'
                        : 'acid';
          liquid = { kind: lKind === 'water' ? getWildWaterKind(depth, biome, lRoll) : lKind, drams: randInt(rng, 5, 16) };
        }
        tiles[i] = { kind, liquid, glyphVariant: randInt(rng, 0, 3) };
        floorCoords.push({ x, y });
      }
    }
  }

  if (floorCoords.length < 10) {
    for (let y = 8; y <= 16; y++) {
      for (let x = 10; x <= 30; x++) {
        tiles[idxOf(x, y)] = { kind: 'floor', liquid: null, glyphVariant: 0 };
        floorCoords.push({ x, y });
      }
    }
  }

  const spawn = pickOne(rng, floorCoords);
  let stairsDown = floorCoords[0];
  let bestDist = -1;
  for (const pt of floorCoords) {
    const d = Math.hypot(pt.x - spawn.x, pt.y - spawn.y);
    if (d > bestDist) {
      bestDist = d;
      stairsDown = pt;
    }
  }
  tiles[idxOf(stairsDown.x, stairsDown.y)].kind = 'stairs_down';
  tiles[idxOf(stairsDown.x, stairsDown.y)].liquid = null;

  const stairsUp = { x: spawn.x, y: spawn.y };
  tiles[idxOf(spawn.x, spawn.y)].kind = 'stairs_up';
  tiles[idxOf(spawn.x, spawn.y)].liquid = null;

  const built = applyArchitecturalSetPieces(rng, tiles, depth, biome, spawn, stairsDown, stairsUp, floorCoords, ctx);

  // Phase 24B: open 64x40 surface outer borders where interior terrain is walkable, plus guaranteed
  // cardinal trailheads. Legacy 40x25 maps are untouched so they stay byte-identical.
  if (depth === 0 && dims.w === SURFACE_MAP_W && dims.h === SURFACE_MAP_H) {
    const openBorderCell = (x: number, y: number) => {
      const t = tiles[idxOf(x, y)];
      if (t && t.kind === 'wall') {
        t.kind = 'floor';
        t.liquid = null;
        if ('wallHp' in t) (t as any).wallHp = undefined;
        built.floorCoords.push({ x, y });
      }
    };
    for (let x = 1; x < MAP_W - 1; x++) {
      if (isZoneTileWalkable(tiles[idxOf(x, 1)])) openBorderCell(x, 0);
      if (isZoneTileWalkable(tiles[idxOf(x, MAP_H - 2)])) openBorderCell(x, MAP_H - 1);
    }
    for (let y = 1; y < MAP_H - 1; y++) {
      if (isZoneTileWalkable(tiles[idxOf(1, y)])) openBorderCell(0, y);
      if (isZoneTileWalkable(tiles[idxOf(MAP_W - 2, y)])) openBorderCell(MAP_W - 1, y);
    }
    // Guarantee a 3-tile trailhead on each cardinal edge, carving inward until it meets walkable floor.
    const cx = Math.floor(MAP_W / 2);
    const cy = Math.floor(MAP_H / 2);
    const carveInward = (sx: number, sy: number, dx: number, dy: number) => {
      for (let step = 0; step < 10; step++) {
        const tx = sx + dx * step;
        const ty = sy + dy * step;
        if (!inBounds(tx, ty)) break;
        const t = tiles[idxOf(tx, ty)];
        if (step > 0 && isZoneTileWalkable(t)) break;
        if (t.kind === 'wall') openBorderCell(tx, ty);
      }
    };
    for (const off of [-1, 0, 1]) {
      carveInward(cx + off, 0, 0, 1);
      carveInward(cx + off, MAP_H - 1, 0, -1);
      carveInward(0, cy + off, 1, 0);
      carveInward(MAP_W - 1, cy + off, -1, 0);
    }
    // A trailhead or border opening can end short of open ground and leave a stub cut off from the map.
    // Join every such pocket to the largest region of open ground.
    for (const c of joinStrandedBorderPockets(tiles)) built.floorCoords.push(c);
  }

  // A cave pocket can wall the arrival point off from the way down, and a cached stratum never re-rolls.
  // New-size maps only (56x36 strata, 64x40 surface): legacy 40x25 maps stay byte-identical.
  if (
    (depth >= 1 && dims.w === STRATUM_MAP_W && dims.h === STRATUM_MAP_H) ||
    (depth === 0 && dims.w === SURFACE_MAP_W && dims.h === SURFACE_MAP_H)
  ) {
    // The Deep Sump's shaft is sealed on purpose: its seals are the way down, never a carved corridor.
    if (ctx?.landmarkId !== 'deep_sump') joinStairsToArrival(tiles, built.spawn, built.stairsDown);
  }

  return {
    tiles,
    mapW: dims.w,
    mapH: dims.h,
    spawn: built.spawn,
    stairsDown: built.stairsDown,
    stairsUp: built.stairsUp,
    floorCoords: built.floorCoords,
  };
}

// ============================================================================
// Game Initialization & Zone Population
// ============================================================================
export function createItemFromTemplate(
  state: { nextId: number },
  tpl: ItemTemplate,
  x?: number,
  y?: number
): TobItem {
  return {
    id: `item-${state.nextId++}`,
    name: tpl.name,
    kind: tpl.kind,
    slot: tpl.slot,
    glyph: tpl.glyph,
    color: tpl.color,
    spriteSlug: tpl.spriteSlug,
    diceCount: tpl.diceCount,
    diceSides: tpl.diceSides,
    dmgBonus: tpl.dmgBonus,
    basePV: tpl.basePV,
    maxPV: tpl.maxPV,
    isVibro: tpl.isVibro,
    volley: tpl.volley,
    offhand: tpl.offhand,
    aimBonus: tpl.aimBonus,
    wayfinding: tpl.wayfinding,
    quicknessBonus: tpl.quicknessBonus,
    moveSpeedBonus: tpl.moveSpeedBonus,
    egoBonus: tpl.egoBonus,
    maBonus: tpl.maBonus,
    intBonus: tpl.intBonus,
    wilBonus: tpl.wilBonus,
    touBonus: tpl.touBonus,
    agiBonus: tpl.agiBonus,
    strBonus: tpl.strBonus,
    fovBonus: tpl.fovBonus,
    respirator: tpl.respirator,
    thermalResist: tpl.thermalResist,
    consumableEffect: tpl.consumableEffect,
    grantsExtraHands: tpl.grantsExtraHands,
    hitBonus: tpl.hitBonus,
    canDismember: tpl.canDismember,
    isPickaxe: tpl.isPickaxe,
    weight: tpl.weight,
    isTradeGood: tpl.isTradeGood,
    exoticPhial: tpl.exoticPhial,
    isSprayABrain: tpl.isSprayABrain,
    av: tpl.av,
    dv: tpl.dv,
    healHp: tpl.healHp,
    waterDrams: tpl.waterDrams,
    vesselKind: tpl.vesselKind,
    liquidKind: tpl.vesselKind ? tpl.liquidKind ?? null : undefined,
    liquidDrams: tpl.vesselKind ? tpl.liquidDrams ?? 0 : undefined,
    liquidCapacity: tpl.liquidCapacity,
    isRanged: tpl.isRanged,
    weaponClass: tpl.weaponClass,
    ammoKind: tpl.ammoKind,
    ammoCount: tpl.ammoCount,
    ingredientKind: tpl.ingredientKind,
    recoilerKind: tpl.recoilerKind,
    cyberneticId: tpl.cyberneticId,
    tonicKind: tpl.tonicKind,
    grenadeKind: tpl.grenadeKind,
    isOntologicalAnchor: tpl.isOntologicalAnchor,
    isCloningDraught: tpl.isCloningDraught,
    isMetamorphicPolygel: tpl.isMetamorphicPolygel,
    isEatersNectar: tpl.isEatersNectar,
    isBrainBrine: tpl.isBrainBrine,
    unidentified: tpl.unidentified,
    unidentifiedName: tpl.unidentifiedName,
    mod: tpl.mod,
    mods: tpl.mods ? [...tpl.mods] : tpl.mod ? [tpl.mod] : undefined,
    powerCell: tpl.powerCell,
    cellCharge: tpl.cellCharge,
    isCreditWedge: tpl.isCreditWedge,
    gadgetKind: tpl.gadgetKind,
    disguiseFaction: tpl.disguiseFaction,
    dataDiskRecipeId: tpl.dataDiskRecipeId,
    valueDrams: tpl.valueDrams,
    description: tpl.description,
    x,
    y,
  };
}

export function pickWeightedItemTemplate(
  rng: { rngState: number },
  opts: {
    depth: number;
    biome?: string;
    landmarkId?: string;
    tagBoosts?: Partial<Record<LootTag, number>>;
    mode: LootSpawnMode;
  }
): ItemTemplate | undefined {
  return weightedPick(ITEM_TEMPLATES, (tpl) => computeLootWeight(tpl, opts), () => nextRand(rng));
}

function buildCaravanStock(
  state: TobGameState,
  merchantName?: string,
  specialty?: MerchantSpecialty
): TobItem[] {
  const stock: TobItem[] = [];
  const owTile = state.overworld[owIdxOf(state.owX, state.owY)];
  const tagBoosts = specialty ? MERCHANT_SPECIALTY_TAG_BOOSTS[specialty] : undefined;
  const effectiveBiome = owTile?.originBiome ?? owTile?.biome;
  for (let i = 0; i < 5; i++) {
    const tpl = pickWeightedItemTemplate(state, {
      depth: state.depth + (specialty === 'tinker' || specialty === 'arms' ? 2 : 1),
      biome: effectiveBiome,
      landmarkId: owTile?.landmarkId,
      tagBoosts,
      mode: 'merchant',
    });
    if (tpl) stock.push(createItemFromTemplate(state, tpl));
  }
  const ammoPoolTpls = ITEM_TEMPLATES.filter((it) => it.kind === 'ammo');
  for (const aTpl of ammoPoolTpls) {
    stock.push(createItemFromTemplate(state, aTpl));
  }
  const recoilerTpl = ITEM_TEMPLATES.find((it) => it.recoilerKind === 'oakhaven');
  if (recoilerTpl) stock.push(createItemFromTemplate(state, recoilerTpl));
  const ingTpls = ITEM_TEMPLATES.filter((it) => Boolean(it.ingredientKind));
  if (ingTpls.length > 0) {
    stock.push(createItemFromTemplate(state, pickOne(state, ingTpls)));
  }
  stock.push(createCodexItem(state));

  // Specialty signature stock (distinct merchant identity per settlement)
  if (specialty === 'provisions') {
    const canteenTpl = ITEM_TEMPLATES.find((it) => it.kind === 'waterskin' && it.waterDrams);
    if (canteenTpl) stock.push(createItemFromTemplate(state, canteenTpl));
    const skinTpl = ITEM_TEMPLATES.find((it) => it.vesselKind === 'waterskin' && !it.liquidKind);
    if (skinTpl) stock.push(createItemFromTemplate(state, skinTpl));
    stock.push(createBrinefatLamp(state));
    if (ingTpls.length > 0) stock.push(createItemFromTemplate(state, pickOne(state, ingTpls)));
  } else if (specialty === 'arms') {
    const wepTpl = pickWeightedItemTemplate(state, {
      depth: state.depth + 2,
      biome: effectiveBiome,
      tagBoosts: { weapon: 4.0, tech: 1.8 },
      mode: 'merchant',
    });
    if (wepTpl) stock.push(createItemFromTemplate(state, wepTpl));
  } else if (specialty === 'armor') {
    const armTpl = pickWeightedItemTemplate(state, {
      depth: state.depth + 2,
      biome: effectiveBiome,
      tagBoosts: { armor: 4.0, salvage: 1.6 },
      mode: 'merchant',
    });
    if (armTpl) stock.push(createItemFromTemplate(state, armTpl));
  } else if (specialty === 'apothecary') {
    const tonicTpl = pickWeightedItemTemplate(state, {
      depth: state.depth + 2,
      biome: effectiveBiome,
      tagBoosts: { tonic: 4.0, organic: 2.5 },
      mode: 'merchant',
    });
    if (tonicTpl) stock.push(createItemFromTemplate(state, tonicTpl));
    if (ingTpls.length > 0) stock.push(createItemFromTemplate(state, pickOne(state, ingTpls)));
  }

  // Tinker Data Disks: tinker specialists always stock schematics; caravans occasionally carry one.
  const diskTpls = ITEM_TEMPLATES.filter((it) => Boolean(it.dataDiskRecipeId));
  if (diskTpls.length > 0) {
    const isTinkerSpecialist =
      specialty === 'tinker' || Boolean(merchantName && /Yael|Vex|Tinker/i.test(merchantName));
    if (isTinkerSpecialist) {
      const t2Disks = diskTpls.filter((d) => d.minDepth <= 2);
      const first = t2Disks.length > 0 ? pickOne(state, t2Disks) : pickOne(state, diskTpls);
      stock.push(createItemFromTemplate(state, first));
      const others = diskTpls.filter((d) => d.name !== first.name);
      if (others.length > 0) stock.push(createItemFromTemplate(state, pickOne(state, others)));
    } else if (nextRand(state) < 0.45) {
      const eligibleDisks = diskTpls.filter((d) => d.minDepth <= state.depth + 2);
      if (eligibleDisks.length > 0) stock.push(createItemFromTemplate(state, pickOne(state, eligibleDisks)));
    }
  }
  return stock;
}

/**
 * Phase 21: whatever else its caravans bring, a settlement never runs out of the road kit: cheap plate for
 * four places, a gun, a salve and a light. With `only`, that trader alone takes on what is missing.
 */
function stockTownEssentials(state: TobGameState, only?: TobActor): void {
  if (state.depth !== 0 || state.overworld[owIdxOf(state.owX, state.owY)]?.biome !== 'settlement') return;
  const traders = state.enemies.filter((e) => e.isMerchant && e.hp > 0 && !e.isFollower && !e.isTemporalClone && e.shopStock && !sellsProduce(e));
  for (const need of getMissingEssentials(traders.flatMap((t) => t.shopStock ?? []))) {
    const seller = only ?? pickEssentialSeller(need, traders);
    const tpl = ITEM_TEMPLATES.find((t) => t.name === need.stock);
    if (!seller) continue;
    const ware = need.kit === 'light' ? createBrinefatLamp(state) : tpl && createItemFromTemplate(state, tpl);
    if (ware) seller.shopStock = [...(seller.shopStock ?? []), ware];
  }
}

export type RoadKitLine = RoadKitStep & { offer?: KitOffer };

/** The cheapest ware in this town that closes a gap in the kit, by the pilgrim's own prices. */
function findKitOffer(state: TobGameState, kit: RoadKitId, gun: TobItem | undefined): KitOffer | undefined {
  const p = state.player;
  const worn = (slot?: string) => {
    const parts = p.bodyParts.filter((bp) => !bp.severed && bp.slot === slot);
    return parts.length === 0 ? Infinity : Math.min(...parts.map((bp) => bp.equipped?.av ?? 0));
  };
  const fits = (w: TobItem): boolean => {
    if (kit === 'recall') return Boolean(w.recoilerKind);
    if (kit === 'gun' && gun) return w.kind === 'ammo' && w.ammoKind === getMissileAmmoKind(gun);
    return TOWN_ESSENTIALS.some((e) => e.kit === kit && e.fits(w)) && (kit !== 'armor' || (w.av ?? 0) > worn(w.slot));
  };
  let best: KitOffer | undefined;
  for (const npc of state.enemies) {
    if (!npc.isMerchant || !npc.shopStock?.length || !canBarterWith(state, npc)) continue;
    const terms = getTradeTerms(state, npc);
    for (const w of npc.shopStock) {
      if (!fits(w)) continue;
      const cost = getTradeBuyPrice(w, terms);
      if (!best || cost < best.cost) best = { seller: npc.name, item: w.name, cost };
    }
  }
  return best;
}

/** What a new pilgrim should own before a long road, and who here sells what is missing. Changes nothing. */
export function getRoadKit(state: TobGameState): RoadKitLine[] {
  const p = state.player;
  const guns = [...p.inventory, ...p.bodyParts.flatMap((bp) => (!bp.severed && bp.equipped ? [bp.equipped] : []))].filter(
    (it) => it.kind === 'weapon' && it.slot === 'missile' && getMissileAmmoKind(it) !== 'arrow'
  );
  const gun = [...guns].sort((a, b) => getShotsLeft(p, b) - getShotsLeft(p, a))[0];
  const steps = getRoadKitSteps({
    av: getActorAV(p),
    gunShots: gun ? getShotsLeft(p, gun) : -1,
    heals: p.inventory.filter((it) => it.tonicKind === 'salve' || it.tonicKind === 'ubernostrum' || it.ingredientKind === 'witchwood').length,
    hasLight:
      p.mutations.includes('lantern_eyes') ||
      hasCybernetic(p, 'night_vision') ||
      hasCybernetic(p, 'nocturnal_thermograph') ||
      p.inventory.some((it) => it.lightSource) ||
      p.bodyParts.some((bp) => !bp.severed && bp.equipped?.lightSource),
    hasRecall: p.inventory.some((it) => it.recoilerKind),
  });
  return steps.map((s) => (s.done ? s : { ...s, offer: findKitOffer(state, s.id, gun) }));
}

/** Townsfolk who live by their own produce have time to advise a new pilgrim. Null once the kit is outgrown. */
export function getTownAdvice(state: TobGameState, npc: TobActor): string | null {
  // Act III under the Flood: what an anathematised pilgrim hears instead, whatever their level.
  if (npc.isMerchant && !npc.isFollower && state.depth === 0 && npc.faction === 'merchants' && isInSettlementTown(state) && isShunnedByTowns(state)) return state.fugitive ? FUGITIVE_SHUN_LINE : SHUN_LINE;
  if (state.player.level > ROAD_KIT_MAX_LEVEL || state.depth !== 0 || !npc.isMerchant || !sellsProduce(npc) || npc.isFollower) return null;
  const turn = state.enemies.filter((e) => e.isMerchant && sellsProduce(e)).findIndex((e) => e.id === npc.id);
  if (turn < 0) return null;
  const kit = getRoadKit(state);
  return getRoadAdvice(kit, Object.fromEntries(kit.map((s) => [s.id, s.offer])), turn);
}

/** Residents sell what they grow or make, not the caravan's general stock. */
const PRODUCE_SELLERS = new Set(['Farmer Odile', 'Goatherd Pell', 'Sefa the Basket-Weaver']);

function sellsProduce(npc: TobActor): boolean {
  return npc.merchantSpecialty === 'produce' || PRODUCE_SELLERS.has(npc.name.replace(/^Clone of /, ''));
}

function buildProduceStock(state: TobGameState): TobItem[] {
  const produce = ITEM_TEMPLATES.filter((t) => Boolean(t.ingredientKind));
  return [0, 1, 2].map(() => createItemFromTemplate(state, pickOne(state, produce)));
}

/** Sold by every provisioner and given for the first errand; kept out of ITEM_TEMPLATES so loot rolls are untouched. */
export function createBrinefatLamp(state: { nextId: number }): TobItem {
  return {
    id: `item-${state.nextId++}`,
    name: 'Brinefat Lamp',
    kind: 'armor',
    slot: 'arm',
    glyph: '(',
    color: '#fbbf24',
    fovBonus: 1,
    lightSource: true,
    valueDrams: 14,
    weight: 2,
    description: 'Tin lamp fed on rendered brine-fat, strapped to the forearm. Worn, it burns away the sight penalty of night. FOV +1.',
  };
}

function getMerchantPurse(npc: TobActor): number {
  if (sellsProduce(npc)) return 25;
  return npc.id.startsWith('mayor-') ? 50 : 70;
}

/** Turns until this merchant's next restock; 0 means it happens the next time you talk. */
export function getMerchantRestockIn(state: TobGameState, npc: TobActor): number {
  if (!npc.isMerchant || npc.lastRestockTurn === undefined) return 0;
  return Math.max(0, npc.lastRestockTurn + MERCHANT_RESTOCK_TURNS - state.turn);
}

/**
 * Evaluated lazily when the player opens a conversation, so merchants in cached zones and old
 * saves catch up without a per-turn tick. Mutates `npc`; call only on a cloned state.
 */
function restockMerchantIfDue(state: TobGameState, npc: TobActor): void {
  if (!npc.isMerchant || getMerchantRestockIn(state, npc) > 0) return;
  const hadStock = npc.shopStock !== undefined;
  // A contract's lost thing on this stall stays on it through a restock.
  const questGoods = (npc.shopStock ?? []).filter((it) => it.questId);
  npc.shopStock = sellsProduce(npc)
    ? buildProduceStock(state)
    : buildCaravanStock(state, npc.name, npc.merchantSpecialty);
  npc.shopStock = [...npc.shopStock, ...questGoods];
  if (!sellsProduce(npc)) stockTownEssentials(state, npc);
  // Never confiscate water the player already spent here.
  npc.waterDrams = Math.max(npc.waterDrams ?? 0, getMerchantPurse(npc));
  npc.lastRestockTurn = state.turn;
  if (hadStock) pushLog(state, `${npc.name} has taken on fresh wares and water.`, 'info');
}

function createMerchantActor(
  state: TobGameState,
  x: number,
  y: number,
  name: string,
  specialty?: MerchantSpecialty
): TobActor {
  const stock = buildCaravanStock(state, name, specialty);
  return {
    id: `merchant-${state.nextId++}`,
    name,
    isPlayer: false,
    isMerchant: true,
    waterRitualDone: false,
    shopStock: stock,
    lastRestockTurn: state.turn,
    faction: 'merchants',
    mutations: [],
    cybernetic: null,
    abilities: [],
    bodyParts: buildBodyParts(false),
    x,
    y,
    hp: 45,
    maxHp: 45,
    attrs: { str: 16, agi: 16, tou: 18, int: 18, wil: 18, ego: 20 },
    baseAV: 4,
    baseDV: 8,
    quickness: 100,
    energy: 0,
    level: 3,
    xp: 0,
    xpReward: 40,
    glyph: 'D',
    color: '#38bdf8',
    spriteSlug: 'dromedary',
    naturalWeapon: {
      name: 'caravan staff',
      diceCount: 1,
      diceSides: 6,
      basePV: 5,
      maxPV: 7,
    },
    inventory: [],
    waterDrams: 70,
    thirst: 0,
    bleedTurns: 0,
    ammo: 12,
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
}

/** One template creature, physically kitted out. Shared by stratum population and road encounters. */
function buildTemplateEnemy(state: TobGameState, tpl: EnemyTemplate, x: number, y: number, depthScale: number): TobActor {
  const pt = { x, y };
  const maxHp = tpl.hp + depthScale * 4;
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
    mutations: [],
    cybernetic: null,
    abilities: [],
    bodyParts: buildBodyParts(false),
    x: pt.x,
    y: pt.y,
    hp: maxHp,
    maxHp,
    attrs: { str: tpl.str, agi: tpl.agi, tou: 16, int: 12, wil: 14, ego: 12 },
    baseAV: tpl.av + Math.floor(depthScale / 2),
    baseDV: tpl.dv,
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
function createWardenActor(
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

function populateStratum(
  state: TobGameState,
  floorCoords: Array<{ x: number; y: number }>,
  spawn: { x: number; y: number },
  biome: OverworldBiome
): void {
  applyEndingToFreshZone(state, spawn);
  const occupied = new Set<number>([idxOf(spawn.x, spawn.y)]);
  const existingFollowers = state.enemies.filter((e) => e.isFollower);
  state.enemies = [];
  state.groundItems = [];

  for (const f of existingFollowers) {
    const adj = floorCoords.find(
      (pt) => !occupied.has(idxOf(pt.x, pt.y)) && Math.hypot(pt.x - spawn.x, pt.y - spawn.y) <= 3
    );
    if (adj) {
      occupied.add(idxOf(adj.x, adj.y));
      state.enemies.push({ ...f, x: adj.x, y: adj.y });
    }
  }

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
    const pt = pickOne(state, floorCoords);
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
  // only EMP, Normality or a Phase Cannon touch it. Uncapped, Spindle Spire -6 held three on average (up to
  // seven). One beside the Cherub in its Sanctum, two anywhere else; the rest roll again among the others.
  // Act III: once the ledger is shattered, no Sultanate machine of this kind wakes again.
  const pyramidCap =
    sumpKind === 'spillway' || state.sump?.verdict === 'shatter'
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
function placeDungeonContainers(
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

function getOpenErrand(state: TobGameState): TobQuest | undefined {
  return (state.quests ?? []).find((q) => q.kind === 'errand' && !q.completed);
}

/** The open errand, while its item still waits in this very stratum: the first one under its town's centre. */
function getErrandHere(state: TobGameState): TobQuest | undefined {
  const q = getOpenErrand(state);
  if (!q || q.progress >= 2 || state.depth !== 1 || q.homeX !== state.owX || q.homeY !== state.owY) return undefined;
  return (state.subX ?? 1) === 1 && (state.subY ?? 1) === 1 ? q : undefined;
}

/**
 * Ground a Blinking Tic may throw the pilgrim onto: whatever they could walk to from here, doors included. A
 * stratum can hold pockets shut in by plain stone, and a pilgrim dropped into one without a pickaxe would never
 * leave. Null (anywhere will do) when they are already shut away from every stair underground. No RNG.
 */
function getTicGround(state: TobGameState, from: { x: number; y: number }): Set<number> | null {
  const order = [idxOf(from.x, from.y)];
  const seen = new Set(order);
  let stair = state.depth === 0;
  for (let n = 0; n < order.length; n++) {
    const x = order[n] % MAP_W;
    const y = Math.floor(order[n] / MAP_W);
    const here = state.tiles[order[n]].kind;
    stair ||= here === 'stairs_up' || here === 'stairs_down';
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!inBounds(x + dx, y + dy)) continue;
        const i = idxOf(x + dx, y + dy);
        if (seen.has(i) || (!isWalkableTile(state.tiles[i].kind) && state.tiles[i].kind !== 'door')) continue;
        seen.add(i);
        order.push(i);
      }
    }
  }
  return stair ? seen : null;
}

/** Dry, empty floor that can be walked to from here, nearest first. Anything put there is alone on its tile, so one G takes it. */
function getReachableFloor(state: TobGameState, from: { x: number; y: number }, occupied: ReadonlySet<number>): number[] {
  const order = [idxOf(from.x, from.y)];
  const seen = new Set(order);
  for (let n = 0; n < order.length; n++) {
    const x = order[n] % MAP_W;
    const y = Math.floor(order[n] / MAP_W);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (!inBounds(x + dx, y + dy)) continue;
      const i = idxOf(x + dx, y + dy);
      const t = state.tiles[i];
      if (seen.has(i) || (!isWalkableTile(t.kind) && t.kind !== 'door')) continue;
      if (t.liquid?.kind === 'acid' || t.liquid?.kind === 'lava') continue;
      seen.add(i);
      order.push(i);
    }
  }
  const littered = new Set(state.groundItems.map((it) => (it.x === undefined || it.y === undefined ? -1 : idxOf(it.x, it.y))));
  return order.filter(
    (i, n) => n > 0 && state.tiles[i].kind === 'floor' && !state.tiles[i].liquid && !occupied.has(i) && !littered.has(i)
  );
}

/** Leaves the first errand's item a fair walk from the stair. */
function placeErrandItem(state: TobGameState, spawn: { x: number; y: number }, occupied: Set<number>): void {
  const q = getErrandHere(state);
  if (!q?.settlementId) return;
  const spots = getReachableFloor(state, spawn, occupied);
  if (spots.length === 0) return;
  // Breadth-first order is walking distance, so this lands well away from the stair.
  const at = spots[Math.floor((spots.length - 1) * 0.8)];
  const def = FIRST_ERRANDS[q.settlementId];
  state.groundItems.push({
    id: `item-${state.nextId++}`,
    name: def.itemName,
    kind: 'relic',
    glyph: '*',
    color: '#5eead4',
    valueDrams: 0,
    weight: 1,
    questId: q.id,
    description: def.itemDescription,
    x: at % MAP_W,
    y: Math.floor(at / MAP_W),
  });
}

/** The starting town's elder wants a word. Nothing happens if the pilgrim wakes somewhere without one. */
function offerFirstErrand(state: TobGameState): void {
  const giver =
    state.enemies.find((e) => e.id.startsWith('mayor-')) ??
    state.enemies.find((e) => e.isMerchant && e.npcService === 'purgation');
  const town = state.overworld[owIdxOf(state.owX, state.owY)];
  if (!giver || town?.biome !== 'settlement') return;
  const settlementId = resolveSettlementId(town);
  const def = FIRST_ERRANDS[settlementId];
  const way = compassWord(giver.x - state.player.x, giver.y - state.player.y);
  const steps = [
    `${giver.name} wants a word. Look ${way} of where you arrived in ${town.name}, and bump into them to talk.`,
    `Take the stair down (>) from ${town.name} and search the first stratum for the ${def.itemName}.`,
    `You have the ${def.itemName}. Carry it back to ${giver.name} in ${town.name}.`,
    `${giver.name} has the ${def.itemName} back.`,
  ];
  state.quests = [
    {
      id: 'errand-first',
      title: def.title,
      giver: giver.name,
      description: steps[0],
      kind: 'errand',
      steps,
      homeX: state.owX,
      homeY: state.owY,
      settlementId,
      targetCount: 3,
      progress: 0,
      rewardDrams: 30,
      rewardXp: 120,
      completed: false,
    },
    ...state.quests,
  ];
  pushLog(state, `${giver.name}, ${way} of you, is asking after a pair of willing hands. (J for your journal)`, 'loot');
}

/** Talking to an errand's giver moves it along. Their words land in npcQuote, where the talk window shows them. */
function talkToErrandGiver(state: TobGameState, npc: TobActor): boolean {
  const q = getOpenErrand(state);
  if (!q?.settlementId || q.giver !== npc.name || q.homeX !== state.owX || q.homeY !== state.owY) return false;
  const def = FIRST_ERRANDS[q.settlementId];
  const setProgress = (progress: number) => {
    state.quests = state.quests.map((o) => (o.id === q.id ? { ...o, progress, description: o.steps?.[progress] ?? o.description } : o));
  };
  if (state.player.inventory.some((it) => it.questId === q.id)) {
    state.player.inventory = state.player.inventory.filter((it) => it.questId !== q.id);
    state.player.inventory.push(createBrinefatLamp(state));
    setProgress(3);
    npc.npcQuote = def.thanks;
    pushLog(state, `${npc.name} takes the ${def.itemName} and presses a Brinefat Lamp into your hands.`, 'loot');
    checkQuestProgress(state);
    return true;
  }
  if (q.progress === 0) pushLog(state, `Errand accepted: ${def.title}. One stratum down the stair.`, 'loot');
  npc.npcQuote = q.progress === 0 ? def.ask : def.nag;
  setProgress(1);
  return true;
}

// ============================================================================
// Phase 20: the main quest, contracts and where they point
// ============================================================================
function createMainQuest(homeX: number, homeY: number): TobQuest {
  return {
    id: MAIN_QUEST_ID,
    title: MAIN_QUEST_TITLE,
    giver: 'Any town elder',
    description: describeMainStep(MAIN_STEP.ASK, 0),
    kind: 'main',
    homeX,
    homeY,
    targetCount: MAIN_STEP.DONE,
    progress: MAIN_STEP.ASK,
    rewardDrams: MAIN_REWARD_DRAMS,
    rewardXp: MAIN_REWARD_XP,
    rewardRep: 100,
    completed: false,
  };
}

function getMainQuest(state: TobGameState): TobQuest | undefined {
  return (state.quests ?? []).find((q) => q.kind === 'main');
}

function updateQuest(state: TobGameState, id: string, change: Partial<TobQuest>): void {
  state.quests = state.quests.map((q) => (q.id === id ? { ...q, ...change } : q));
}

/** 0-based order of a Sultan's tomb among the 3 historic sites on the overworld. */
export function getSultanTombRank(state: TobGameState, sultanIdx: number): number {
  return state.sultans.filter((s) => s.historicSiteCoords).findIndex((s) => s.index === sultanIdx);
}

/** Stratum depth where this Sultan's tomb relic rests (1 for the 1st tomb, 2 for the 2nd & 3rd). */
export function getSultanTombDepth(state: TobGameState, sultanIdx: number): number {
  return getSultanTombRank(state, sultanIdx) >= 1 ? 2 : 1;
}

/** Names the pilgrim can speak, counting only Sultans who have a tomb. */
export function getKnownNames(state: TobGameState): number[] {
  return (state.sultanNames ?? []).filter((i) => Boolean(state.sultans[i]?.historicSiteCoords));
}

/** Tombs whose name is still unread, nearest first. */
function getUnreadTombs(state: TobGameState): SultanRecord[] {
  const known = getKnownNames(state);
  const far = (s: SultanRecord) =>
    Math.max(Math.abs(s.historicSiteCoords!.x - state.owX), Math.abs(s.historicSiteCoords!.y - state.owY));
  return state.sultans.filter((s) => s.historicSiteCoords && !known.includes(s.index)).sort((a, b) => far(a) - far(b));
}

const isTombCharted = (state: TobGameState, s: SultanRecord): boolean => {
  const t = s.historicSiteCoords && state.overworld[owIdxOf(s.historicSiteCoords.x, s.historicSiteCoords.y)];
  return Boolean(t && (t.historicSiteRevealed || t.visited));
};

/** Makes sure the pilgrim knows where one unread tomb is, and returns it. */
function chartNextTomb(state: TobGameState): SultanRecord | undefined {
  const tombs = getUnreadTombs(state);
  const charted = tombs.find((s) => isTombCharted(state, s));
  if (charted || tombs.length === 0) return charted;
  revealHistoricSiteForSultan(state, tombs[0].index);
  return tombs[0];
}

/** Whoever speaks for a town: its mayor, or Elder Mehmed in Oakhaven. */
export function isTownElder(state: TobGameState, npc: TobActor): boolean {
  if (state.viewMode !== 'local' || state.depth !== 0) return false;
  if (state.overworld[owIdxOf(state.owX, state.owY)]?.biome !== 'settlement') return false;
  return npc.id.startsWith('mayor-') || npc.name === 'Elder Mehmed';
}

/** Post-Cherub Act II main quest: The Souring Tide. */
export const ENDGAME_PYLON_QUEST_ID = ACT2_QUEST_ID;

/** True when this elder still wants their starter errand finished before starting the main quest. */
export function isElderWaitingOnErrand(state: TobGameState, npc: TobActor): boolean {
  const q = getMainQuest(state);
  const errand = getOpenErrand(state);
  return Boolean(
    q &&
      q.progress === MAIN_STEP.ASK &&
      errand &&
      errand.giver === npc.name &&
      isQuestHome(state, errand)
  );
}

/** The main quest's answer to an elder. True if it moved. */
function talkToElder(state: TobGameState, npc: TobActor): boolean {
  const q = getMainQuest(state);
  if (!q || !isTownElder(state, npc)) return false;
  const say = (words: string) => {
    npc.npcQuote = words;
  };
  const step = (progress: number) => updateQuest(state, q.id, { progress, homeX: state.owX, homeY: state.owY });
  const finish = () => {
    say(MAIN_WORDS.word);
    const done = completeQuest(state, { ...q, progress: MAIN_STEP.DONE });
    updateQuest(state, q.id, done);
    if (!state.quests.some((o) => o.id === ACT2_QUEST_ID)) {
      const rust = state.overworld.find((t) => t.landmarkId === 'rust_wells');
      state.quests = [
        ...state.quests,
        {
          id: ACT2_QUEST_ID,
          title: ACT2_QUEST_TITLE,
          giver: npc.name,
          description: describeAct2Step(ACT2_STEP.PARTS, false, false),
          kind: 'act2',
          placeX: rust?.x,
          placeY: rust?.y,
          placeDepth: 2,
          targetCount: ACT2_STEP.DONE,
          progress: ACT2_STEP.PARTS,
          rewardDrams: 0,
          rewardXp: 600,
          completed: false,
        },
      ];
      pushLog(state, ACT2_WORDS.start, 'water');
      pushLog(state, `Act II begun: ${ACT2_QUEST_TITLE} (J for your journal).`, 'loot');
    }
    settleLevelUps(state);
  };
  const tellNames = (before = '') => {
    getPilotBody(state).waterDrams += MAIN_NAMES_DRAMS;
    state.player.xp += MAIN_NAMES_XP;
    pushLog(state, `${npc.name} pays the town's thanks for the three names (+${MAIN_NAMES_DRAMS} drams, +${MAIN_NAMES_XP} XP).`, 'loot');
    if (state.cherubBroken) return finish();
    say(before + MAIN_WORDS.names);
    step(MAIN_STEP.CHERUB);
    settleLevelUps(state);
  };

  if (q.progress === MAIN_STEP.ASK) {
    if (isElderWaitingOnErrand(state, npc)) {
      say('Bring me what I asked for from the first stratum first, pilgrim — then I will tell you why the wells are falling.');
      return false;
    }
    pushLog(state, `Main quest begun: ${MAIN_QUEST_TITLE}. (J for your journal)`, 'loot');
    if (state.cherubBroken) {
      finish();
      say(MAIN_WORDS.brokenFirst);
      return true;
    }
    const tomb = chartNextTomb(state);
    if (!tomb) {
      tellNames(`${MAIN_WORDS.askAllKnown} `);
      return true;
    }
    step(MAIN_STEP.NAMES);
    say(MAIN_WORDS.ask(tomb.historicSiteName!, `${tomb.name} ${tomb.epithet}`, describeWay({ x: state.owX, y: state.owY }, tomb.historicSiteCoords!)));
    return true;
  }
  if (q.progress === MAIN_STEP.REPORT) {
    tellNames();
    return true;
  }
  if (q.progress === MAIN_STEP.WORD) {
    finish();
    return true;
  }
  say(
    q.progress === MAIN_STEP.NAMES
      ? MAIN_WORDS.nag(getKnownNames(state).length)
      : q.progress === MAIN_STEP.CHERUB
        ? MAIN_WORDS.nagCherub
        : MAIN_WORDS.after
  );
  return false;
}

/** The pilgrim stands in this quest's home town. */
const isQuestHome = (state: TobGameState, q: TobQuest): boolean => q.homeX === state.owX && q.homeY === state.owY && state.depth === 0;

const carriesQuestItem = (state: TobGameState, q: TobQuest): boolean => state.player.inventory.some((it) => it.questId === q.id);

/** The work is finished and only the telling is left. */
export function isQuestReady(q: TobQuest): boolean {
  return !q.completed && q.homeX !== undefined && q.kind !== 'main' && q.kind !== 'errand' && q.kind !== 'deliver' && q.progress >= q.targetCount;
}

/** Quests this person would close if spoken to now. */
function getQuestsToClose(state: TobGameState, npc: TobActor): TobQuest[] {
  return state.quests.filter((q) => {
    if (q.completed) return false;
    if (q.kind === 'deliver') {
      return q.toName === npc.name && q.placeX === state.owX && q.placeY === state.owY && state.depth === 0 && carriesQuestItem(state, q);
    }
    return isQuestReady(q) && q.giver === npc.name && isQuestHome(state, q);
  });
}

/** Everything a conversation can do for a quest. The most important thing said ends up in npcQuote. */
function talkToQuestFolk(state: TobGameState, npc: TobActor): void {
  // Whatever changed since the last turn (a trade, a companion's pack) is counted before anyone pays.
  checkQuestProgress(state);
  if (npc.homeQuote === undefined) npc.homeQuote = npc.npcQuote ?? '';
  npc.npcQuote = npc.homeQuote || undefined;
  const closing = getQuestsToClose(state, npc);
  const errandBefore = getOpenErrand(state);
  const errandWasNag = Boolean(errandBefore && errandBefore.progress > 0 && !carriesQuestItem(state, errandBefore));
  const onErrand = talkToErrandGiver(state, npc);
  const errandWords = npc.npcQuote;
  // An elder who also gave the first errand still answers the main quest; both are said, errand first,
  // unless the errand was only nagging ("Still dropping") while the main quest moved or finished.
  const mainMoved = talkToElder(state, npc);
  if (onErrand) {
    if (mainMoved && npc.npcQuote) {
      npc.npcQuote = errandWasNag ? npc.npcQuote : `${errandWords ?? ''} ${npc.npcQuote}`.trim();
    } else {
      npc.npcQuote = errandWords;
    }
  }
  for (const q of closing) {
    if (q.kind === 'fetch' || q.kind === 'deliver') {
      state.player.inventory = state.player.inventory.filter((it) => it.questId !== q.id);
      pushLog(state, `${npc.name} takes the ${q.itemName}.`, 'loot');
    }
    updateQuest(state, q.id, completeQuest(state, q));
    if (mainMoved || onErrand) continue;
    npc.npcQuote =
      q.thanks ?? (q.kind === 'relic' ? 'Hold it to the light. There, where the edge is worn. I have what I need. Keep it, pilgrim, it was never ours.' : npc.npcQuote);
  }
  if (closing.length > 0) settleLevelUps(state);
}

/** People with a fixed home in a settlement who can take in a parcel or hand out work. */
function getTownFolk(state: TobGameState, tile: OverworldTile | undefined): string[] {
  if (tile?.biome !== 'settlement') return [];
  return getSettlementBlueprint({
    settlementId: resolveSettlementId(tile),
    settlementName: tile.name,
    originBiome: tile.originBiome,
    seed: state.seed,
    owX: tile.x,
    owY: tile.y,
    sultans: state.sultans,
  })
    .npcs.filter((n) => (n.role === 'merchant' || n.role === 'resident') && n.name !== 'Elder Mehmed')
    .map((n) => n.name);
}

export const getOpenContracts = (state: TobGameState): TobQuest[] => (state.quests ?? []).filter((q) => q.contract && !q.completed);

/** Whether this person is the sort who hands out work, here and now. Elders ask for other things. */
function givesWork(state: TobGameState, npc: TobActor): boolean {
  if (state.viewMode !== 'local' || state.depth !== 0 || !npc.isMerchant || npc.isFollower || npc.provoked) return false;
  if (isHostileToPlayer(state, npc) || isShunnedByTowns(state)) return false;
  return getTownFolk(state, state.overworld[owIdxOf(state.owX, state.owY)]).includes(npc.name);
}

/** The contract this person already has open with the pilgrim. */
export function getContractWith(state: TobGameState, npc: TobActor): TobQuest | undefined {
  return getOpenContracts(state).find((q) => q.giver === npc.name && q.homeX === state.owX && q.homeY === state.owY);
}

/** Creatures of this wild that are hostile to the pilgrim and a fair fight for them at full health. */
function getQuarry(state: TobGameState, place: ContractPlace): Array<{ name: string; depth: number; faction: string }> {
  const biome = state.overworld[owIdxOf(place.x, place.y)].biome;
  const tooMuch = new Set(['Risky', 'Deadly', 'Hopeless']);
  // A shallow copy, so sizing up a creature moves neither the sim RNG nor the id counter.
  const probe: TobGameState = { ...state, player: { ...state.player, hp: state.player.maxHp } };
  return getAmbushPool(state, biome, getContractTier(state.player.level) - 1)
    .filter((t) => !tooMuch.has(getThreatRating(probe, buildTemplateEnemy(probe, t, 0, 0, 0))?.label ?? ''))
    .map((t) => ({ name: t.name, depth: t.minDepth, faction: t.faction }));
}

/** The work this townsperson has for the pilgrim, or null if they have none to give. Changes nothing. */
export function getContractOffer(state: TobGameState, npc: TobActor): ContractDraft | null {
  if (!givesWork(state, npc) || getContractWith(state, npc)) return null;
  const town = state.overworld[owIdxOf(state.owX, state.owY)];
  const tier = getContractTier(state.player.level);
  const reach = getContractReach(tier);
  const taken = new Set(getOpenContracts(state).map((q) => `${q.placeX}:${q.placeY}`));
  const wilds = state.overworld.filter((t) => {
    const d = Math.max(Math.abs(t.x - town.x), Math.abs(t.y - town.y));
    return (
      d >= 2 && d <= reach &&
      t.biome !== 'settlement' && t.biome !== 'river' &&
      !t.landmarkId && t.historicSiteSultanIdx === undefined &&
      getOverworldHazardTier(t.biome) <= 1 + tier &&
      !taken.has(`${t.x}:${t.y}`)
    );
  });
  const done = state.quests.filter((q) => q.contract && q.completed && q.giver === npc.name).length;
  const date = Math.floor(state.turn / CONTRACT_OFFER_TURNS);
  return draftContract({
    seedText: `${state.seed}:contract:${town.x}:${town.y}:${npc.name}:${done}:${date}`,
    deckText: `${state.seed}:deck:${town.x}:${town.y}:${date}`,
    seat: getTownFolk(state, town).indexOf(npc.name) + done,
    level: state.player.level,
    town,
    wilds,
    getQuarry: (place) => getQuarry(state, place),
    otherTowns: state.overworld
      .filter((t) => t.biome === 'settlement' && t !== town)
      .map((t) => ({ x: t.x, y: t.y, name: t.name, people: getTownFolk(state, t) })),
  });
}

/** Take the work a townsperson is offering. */
/** The talk card's "ask about the main quest" choice: the elder answers (and moves the quest) without a fresh bump. */
export function performAskElder(prev: TobGameState, npcId: string): TobGameState {
  const npc = prev.enemies.find((e) => e.id === npcId);
  if (prev.gameOver || !npc || !isTownElder(prev, npc)) return prev;
  const state = cloneForMutation(prev);
  const live = state.enemies.find((e) => e.id === npcId)!;
  talkToElder(state, live);
  return state;
}

export function performRequestQuest(prev: TobGameState, npcId: string): TobGameState {
  const npc = prev.enemies.find((e) => e.id === npcId);
  if (prev.gameOver || !npc) return prev;
  const offer = getContractOffer(prev, npc);
  if (!offer) return prev;
  const state = cloneForMutation(prev);
  if (getOpenContracts(state).length >= MAX_OPEN_CONTRACTS) {
    pushLog(state, `You already carry ${MAX_OPEN_CONTRACTS} contracts. Finish one, or give one up in your journal (J).`, 'info');
    return state;
  }
  const q: TobQuest = {
    id: `contract-${state.nextId++}`,
    title: offer.title,
    giver: npc.name,
    description: offer.task,
    kind: offer.kind,
    contract: true,
    homeX: state.owX,
    homeY: state.owY,
    placeX: offer.place?.x,
    placeY: offer.place?.y,
    placeDepth: offer.placeDepth,
    quarry: offer.quarry,
    itemName: offer.item?.name,
    itemDescription: offer.item?.description,
    toName: offer.toName,
    thanks: offer.thanks,
    baseline: offer.kind === 'shrines' ? (state.shrinesInspected ?? 0) + (state.codicesRead ?? 0) : undefined,
    sparedBonus: offer.sparedBonus,
    whereLost: offer.whereLost,
    stallPrice: offer.stallPrice,
    fence: offer.fence,
    targetCount: offer.targetCount,
    progress: 0,
    rewardDrams: offer.rewardDrams,
    rewardXp: offer.rewardXp,
    rewardRep: CONTRACT_REP,
    completed: false,
  };
  if (q.kind === 'deliver') state.player.inventory = [...state.player.inventory, createQuestItem(state, q)];
  state.quests = [...state.quests, q];
  pushLog(state, `Contract taken: ${q.title}. ${q.description}`, 'water');
  state.pendingAudio.push('drink');
  return state;
}

/** Hand back a contract. Costs a little standing, and whatever was carried for it. */
export function performAbandonQuest(prev: TobGameState, questId: string): TobGameState {
  const q = prev.quests.find((o) => o.id === questId);
  if (prev.gameOver || !q?.contract || q.completed) return prev;
  const state = cloneForMutation(prev);
  const keep = (it: TobItem) => it.questId !== questId;
  state.quests = state.quests.filter((o) => o.id !== questId);
  state.player.inventory = state.player.inventory.filter(keep);
  state.groundItems = state.groundItems.filter(keep);
  state.zoneCache = Object.fromEntries(
    Object.entries(state.zoneCache).map(([k, z]) => [k, z.groundItems.every(keep) ? z : { ...z, groundItems: z.groundItems.filter(keep) }])
  );
  state.factionRep.merchants = (state.factionRep.merchants ?? 0) - CONTRACT_ABANDON_REP;
  pushLog(state, `You give up on "${q.title}". The Water Guild makes a note of it (-${CONTRACT_ABANDON_REP} rep).`, 'info');
  return state;
}

/** Puts a quest's pennant on the map, or takes it off. */
export function performToggleQuestMarker(prev: TobGameState, questId: string): TobGameState {
  return { ...prev, quests: prev.quests.map((q) => (q.id === questId ? { ...q, unmarked: !q.unmarked } : q)) };
}

function createQuestItem(state: TobGameState, q: TobQuest, at?: { x: number; y: number }): TobItem {
  return {
    id: `item-${state.nextId++}`,
    name: q.itemName ?? 'Sealed Parcel',
    kind: 'relic',
    glyph: '*',
    color: '#5eead4',
    valueDrams: 0,
    weight: 1,
    questId: q.id,
    description: q.itemDescription ?? '',
    ...at,
  };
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
function buildHashedEnemy(state: TobGameState, tpl: EnemyTemplate, i: number, depthScale: number): TobActor {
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
function announceFeud(state: TobGameState): void {
  for (const e of state.enemies) {
    if (!e.feud?.heard) continue;
    pushLog(state, e.feud.heard, 'combat');
    e.feud = { ...e.feud, heard: undefined };
  }
}

/**
 * The first time the pilgrim stands on a contract's stratum, the lost thing or the pack is put there, out
 * of sight. Done on arrival, not at worldgen, so it also works in places visited before.
 */
function placeContractThings(state: TobGameState): void {
  if (state.viewMode !== 'local' || (state.subX ?? 1) !== 1 || (state.subY ?? 1) !== 1) return;
  for (const q of getOpenContracts(state)) {
    if (q.placed || (q.kind !== 'fetch' && q.kind !== 'hunt')) continue;
    if (q.placeX !== state.owX || q.placeY !== state.owY || q.placeDepth !== state.depth) continue;
    const busy = new Set(state.enemies.map((e) => idxOf(e.x, e.y)));
    let spots = getReachableFloor(state, state.player, busy).filter((i) => state.visible[i] !== 1);
    if (spots.length === 0) continue;
    if (q.kind === 'hunt') {
      // Nothing that cannot be driven off (a legendary, a boss, a guardian) may be camped by the den: a
      // Legendary Silverback ate a whole pack of hounds before the pilgrim found them.
      const tpl = ENEMY_TEMPLATES.find((t) => t.name === q.quarry);
      const pack = { id: 'contract-pack', faction: tpl?.faction ?? 'beasts' } as TobActor;
      const strong = state.enemies.filter(
        (e) => (e.isLegendary || e.isBoss || e.isGuardian) && e.name !== q.quarry && areActorsHostile(pack, e, state.factionRep)
      );
      const clear = spots.filter((i) => strong.every((e) => Math.hypot(e.x - (i % MAP_W), e.y - Math.floor(i / MAP_W)) >= 10));
      if (clear.length > 0) spots = clear;
    }
    const at = spots[Math.floor(spots.length * (0.6 + nextRand(state) * 0.35))];
    const ax = at % MAP_W;
    const ay = Math.floor(at / MAP_W);
    if (q.kind === 'fetch' && q.whereLost === 'stall') {
      // Sold on: it sits on a trader's stall here, priced like anything else (the pay covers it).
      const stall = state.enemies.find((e) => e.isMerchant && !e.isFollower && !sellsProduce(e) && !isHostileToPlayer(state, e))
        ?? state.enemies.find((e) => e.isMerchant && !e.isFollower && !isHostileToPlayer(state, e));
      if (!stall) continue;
      const item = { ...createQuestItem(state, q), valueDrams: q.stallPrice ?? 20 };
      stall.shopStock = [...(stall.shopStock ?? []), item];
      pushLog(state, `Word in the square: ${stall.name} has a ${q.itemName} on the stall.`, 'loot');
    } else if (q.kind === 'fetch' && q.whereLost === 'carried') {
      // Something down here picked it up and carries it still; it spills when the carrier dies, and a carrier
      // made a companion hands it over like any of its gear.
      // Only something the work is fair for picks it up: never the stratum's apex (a Cavern Silverback
      // carried one at level 5), judged as hunts judge their quarry.
      const tooMuch = new Set(['Risky', 'Deadly', 'Hopeless']);
      const probe: TobGameState = { ...state, player: { ...state.player, hp: state.player.maxHp } };
      // ...and only something standing where the pilgrim can walk to (a Mantis Stalker sealed in a side
      // pocket carried one out of reach).
      const walkable = new Set(getReachableFloor(state, state.player, new Set()));
      const carriers = state.enemies.filter(
        (e) => !e.isMerchant && !e.isFollower && !e.isBoss && !e.isGuardian && !e.isLegendary && !e.isDormantBody && e.hp > 0 &&
          walkable.has(idxOf(e.x, e.y)) && state.visible[idxOf(e.x, e.y)] !== 1 && !tooMuch.has(getThreatRating(probe, e)?.label ?? '')
      );
      // ...and, as a den is, kept 10+ tiles from anything that would prey on it and cannot be driven off: in the
      // dark a legendary Mantis Stalker that could not see the pilgrim ate the carrier instead.
      const preyedOn = (c: TobActor) =>
        state.enemies.some(
          (e) => (e.isLegendary || e.isBoss || e.isGuardian) && e.id !== c.id && areActorsHostile(c, e, state.factionRep) && Math.hypot(e.x - c.x, e.y - c.y) < 10
        );
      // Best of all, nothing hostile within 8 at all: a Hulking Baboon beside it ate the carrier in three turns.
      const alone = (c: TobActor) => !state.enemies.some((e) => e.id !== c.id && areActorsHostile(c, e, state.factionRep) && Math.hypot(e.x - c.x, e.y - c.y) < 8);
      const safe = carriers.filter((c) => !preyedOn(c));
      const quiet = safe.filter(alone);
      const carrier = (quiet.length > 0 ? quiet : safe.length > 0 ? safe : carriers).sort((a, b) => Math.hypot(a.x - ax, a.y - ay) - Math.hypot(b.x - ax, b.y - ay))[0];
      if (carrier) {
        carrier.inventory = [...carrier.inventory, createQuestItem(state, q)];
        updateQuest(state, q.id, { carrierName: carrier.name });
      } else {
        state.groundItems = [...state.groundItems, createQuestItem(state, q, { x: ax, y: ay })];
      }
    } else if (q.kind === 'fetch') {
      state.groundItems = [...state.groundItems, createQuestItem(state, q, { x: ax, y: ay })];
    } else {
      const tpl = ENEMY_TEMPLATES.find((t) => t.name === q.quarry);
      if (!tpl) continue;
      // A restock tops the den up to what is still owed, counting the quarry still about.
      const about = q.refills ? state.enemies.filter((e) => e.name === q.quarry).length : 0;
      const need = Math.max(0, q.targetCount - q.progress - about);
      // The pack has driven off as many of the usual creatures, so the place is no more crowded for it.
      const ordinary = state.enemies.filter(
        (e) => !e.isMerchant && !e.isFollower && !e.isLegendary && !e.isBoss && !e.isDormantBody && e.name !== q.quarry &&
          isHostileToPlayer(state, e) && state.visible[idxOf(e.x, e.y)] !== 1
      );
      // A pack that has taken a den has cleared it: anything near that would prey on it goes first (Banana
      // Groves' roaming Sunder-Banana Trees ate whole packs of rats before the pilgrim arrived), then the
      // nearest of the rest, as many as the pack is strong.
      const pack = { id: 'contract-pack', faction: tpl.faction } as TobActor;
      const fromDen = (e: TobActor) => Math.hypot(e.x - ax, e.y - ay);
      const preys = (e: TobActor) => areActorsHostile(pack, e, state.factionRep);
      const predators = ordinary.filter((e) => preys(e) && fromDen(e) <= 12);
      const rest = ordinary.filter((e) => !predators.includes(e)).sort((a, b) => fromDen(a) - fromDen(b));
      const driven = new Set([...predators, ...rest.slice(0, Math.max(0, need - predators.length))].map((e) => e.id));
      state.enemies = state.enemies.filter((e) => !driven.has(e.id));
      const den = [...spots].sort(
        (a, b) => Math.hypot((a % MAP_W) - ax, Math.floor(a / MAP_W) - ay) - Math.hypot((b % MAP_W) - ax, Math.floor(b / MAP_W) - ay)
      );
      for (const i of den.slice(0, need)) {
        state.enemies.push(buildTemplateEnemy(state, tpl, i % MAP_W, Math.floor(i / MAP_W), Math.max(0, state.depth - tpl.minDepth)));
      }
    }
    updateQuest(state, q.id, { placed: true });
  }
}

const ACT2_PARTS = [
  {
    id: 'act2-regulator',
    landmark: 'rust_wells' as LandmarkId,
    depth: 2,
    name: 'Chrome-Lined Regulator',
    color: '#38bdf8',
    weight: 4,
    description: 'Corrosion-proof chrome valve assembly tuned to stabilize Tob’s deep weir.',
    line: 'A Chrome-Lined Regulator hums somewhere on Stratum -2 of The Rust Wells.',
    guardianBase: 'Caustic Ooze',
    guardianName: 'Oxblood the Rust-Warden',
    guardianColor: '#fb923c',
    guardianLine:
      'Something on this stratum has swallowed the Chrome-Lined Regulator whole: Oxblood the Rust-Warden, a slow red tide that rusts whatever it touches.',
  },
  {
    id: 'act2-filter-heart',
    landmark: 'golgotha_pit' as LandmarkId,
    depth: 3,
    name: 'Mycelial Filter-Heart',
    color: '#4ade80',
    weight: 3,
    description: 'Living fungal bio-core that purges iron-salt brine from deep aquifers.',
    line: 'A Mycelial Filter-Heart pulses somewhere in the sludge of Golgotha Pit Stratum -3.',
    guardianBase: 'Ossuary Hound',
    guardianName: 'Marrowgrin the Chute-Stalker',
    guardianColor: '#e2e8f0',
    guardianLine:
      'Something quick is carrying the Mycelial Filter-Heart through the chutes of this stratum: Marrowgrin the Chute-Stalker, and it will not stand still to be caught.',
  },
];

/** Whether an item with this id is anywhere in the run: carried, worn, lying, boxed or in a cached zone. */
function isItemInWorld(state: TobGameState, id: string): boolean {
  const has = (list?: TobItem[] | null) => Boolean(list?.some((it) => it.id === id));
  const carried = (a: TobActor) => has(a.inventory) || Boolean(a.bodyParts?.some((bp) => bp.equipped?.id === id));
  const boxed = (tiles: TileCell[]) => tiles.some((t) => has(t.container?.loot));
  if (carried(state.player) || has(state.groundItems) || state.enemies.some(carried) || boxed(state.tiles)) return true;
  if ((state.retinue ?? []).some(carried)) return true;
  return Object.values(state.zoneCache ?? {}).some((z) => has(z.groundItems) || z.enemies.some(carried) || boxed(z.tiles));
}

/**
 * Act II's two parts wait on their strata whenever the pilgrim arrives there and the part is nowhere else in
 * the world, so ground explored before Act II began (and cached without them) still yields them. Each is
 * carried by a named guardian (`isGuardian`: always hostile, never a boss), placed out of sight on the far
 * side of the reachable floor; killing it spills the part like any pack. Placement itself draws no RNG.
 */
function placeAct2Parts(state: TobGameState): void {
  if (state.viewMode !== 'local' || state.depth < 2) return;
  const act2 = state.quests.find((q) => q.kind === 'act2' && !q.completed && q.progress === ACT2_STEP.PARTS);
  if (!act2) return;
  const lm = state.overworld[owIdxOf(state.owX, state.owY)]?.landmarkId;
  const part = ACT2_PARTS.find((p) => p.landmark === lm && p.depth === state.depth);
  if (!part || isItemInWorld(state, part.id)) return;
  const busy = new Set(state.enemies.map((e) => idxOf(e.x, e.y)));
  const spots = getReachableFloor(state, state.player, busy);
  const unseen = spots.filter((i) => state.visible[i] !== 1);
  const pool = unseen.length > 0 ? unseen : spots;
  const at = pool[Math.floor(pool.length * 0.75)];
  if (at === undefined) return;
  const thing: TobItem = {
    id: part.id,
    name: part.name,
    kind: 'relic',
    glyph: '*',
    color: part.color,
    weight: part.weight,
    valueDrams: 0,
    questId: ACT2_QUEST_ID,
    description: part.description,
  };
  const x = at % MAP_W;
  const y = Math.floor(at / MAP_W);
  const tpl = ENEMY_TEMPLATES.find((t) => t.name === part.guardianBase);
  if (!tpl) {
    state.groundItems = [...state.groundItems, { ...thing, x, y }];
    pushLog(state, part.line, 'loot');
    return;
  }
  state.enemies.push(buildAct2Guardian(state, tpl, part, x, y, thing));
  pushLog(state, part.guardianLine, 'crit');
}

/** A named guardian for an Act II part: the base creature, made tougher, carrying the part. */
function buildAct2Guardian(state: TobGameState, tpl: EnemyTemplate, part: (typeof ACT2_PARTS)[number], x: number, y: number, thing: TobItem): TobActor {
  const g = buildTemplateEnemy(state, tpl, x, y, Math.max(0, state.depth - tpl.minDepth));
  g.id = `guardian-${part.id}`;
  g.name = `${part.guardianName} (Legendary ${tpl.name})`;
  g.isGuardian = true;
  g.color = part.guardianColor;
  g.maxHp = Math.round(g.maxHp * 2.4) + 30;
  g.hp = g.maxHp;
  g.baseAV += 2;
  g.baseDV += 1;
  g.quickness += 10;
  g.xpReward = Math.round(g.xpReward * 3);
  g.inventory = [...(g.inventory ?? []), thing];
  return g;
}

/**
 * Before deaths from the elements went through handleEnemyDeath, a Cherub that bled or burned out vanished
 * unbroken and its Sanctum was cached without it. A pilgrim standing in such a Sanctum finds it guarded again.
 */
function restoreLostCherub(state: TobGameState): void {
  if (state.cherubBroken || state.viewMode !== 'local' || state.depth !== 5) return;
  if (state.overworld[owIdxOf(state.owX, state.owY)]?.landmarkId !== 'spindle_spire') return;
  if (state.enemies.some((e) => isCherub(e))) return;
  const occupied = new Set(state.enemies.map((e) => idxOf(e.x, e.y)));
  const floor = getReachableFloor(state, state.player, occupied).map((i) => ({ x: i % MAP_W, y: Math.floor(i / MAP_W) }));
  if (floor.length === 0) return;
  spawnSultanVaultBoss(state, floor, occupied);
  pushLog(state, 'Something gilded unfolds from the Sanctum wall. The Cherub was never broken; it was only waiting.', 'combat');
}

/** The hottest and coldest a body gets: about 18 turns of burning, or 13 of freezing, once the source is gone. */
export const BODY_TEMP_MAX = 240;
export const BODY_TEMP_MIN = -120;

/** How often a hunt's den restocks after something else killed the quarry. */
const HUNT_DEN_REFILLS = 2;

/**
 * The quarry died at its den by another hand (a carnivorous tree, a rival pack): that kill is not the
 * pilgrim's, so the den restocks out of sight, a couple of times at most, rather than leave the job
 * unfinishable.
 */
function noteQuarryLostToWild(state: TobGameState, dead: TobActor): void {
  if (state.viewMode !== 'local') return;
  for (const q of getOpenContracts(state)) {
    if (q.kind !== 'hunt' || !q.placed || q.progress >= q.targetCount || (q.refills ?? 0) >= HUNT_DEN_REFILLS) continue;
    if (dead.name !== q.quarry) continue;
    if (q.placeX !== state.owX || q.placeY !== state.owY || q.placeDepth !== state.depth) continue;
    updateQuest(state, q.id, { placed: false, refills: (q.refills ?? 0) + 1 });
  }
}

/** A hunt's quarry beguiled or recruited instead of killed: it is off the land all the same, and counts. */
function noteQuarrySpared(state: TobGameState, spared: TobActor): void {
  if (spared.isFollower) return;
  for (const q of getOpenContracts(state)) {
    if (q.kind !== 'hunt' || q.progress >= q.targetCount) continue;
    if (spared.name !== q.quarry && !spared.name.endsWith(`(Legendary ${q.quarry})`)) continue;
    const progress = q.progress + 1;
    updateQuest(state, q.id, { progress, spared: (q.spared ?? 0) + 1 });
    pushLog(state, `${q.title}: ${progress} of ${q.targetCount} (spared).`, 'loot');
    if (progress >= q.targetCount) announceReady(state, q);
    return;
  }
}

/** Counts a kill toward every hunt for that creature, wherever it fell. */
function noteQuarryKill(state: TobGameState, dead: TobActor): void {
  for (const q of getOpenContracts(state)) {
    if (q.kind !== 'hunt' || q.progress >= q.targetCount) continue;
    if (dead.name !== q.quarry && !dead.name.endsWith(`(Legendary ${q.quarry})`)) continue;
    const progress = q.progress + 1;
    updateQuest(state, q.id, { progress });
    pushLog(state, `${q.title}: ${progress} of ${q.targetCount}.`, 'loot');
    if (progress >= q.targetCount) announceReady(state, q);
  }
}

function announceReady(state: TobGameState, q: TobQuest): void {
  const home = q.homeX === undefined || q.homeY === undefined ? null : state.overworld[owIdxOf(q.homeX, q.homeY)];
  pushLog(state, `"${q.title}" is done. ${q.giver}${home ? ` in ${home.name}` : ''} will pay when you return.`, 'loot');
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'JOB DONE', color: '#fde047' });
}

export interface QuestPlace {
  x: number;
  y: number;
  name: string;
  /** Stratum to go down to; 0 or absent is the surface. */
  depth?: number;
}

/** Where the next step of a quest is, or null if it can be done anywhere. Never names a tomb the pilgrim has not heard of. */
export function getQuestPlace(state: TobGameState, q: TobQuest): QuestPlace | null {
  if (q.completed) return null;
  const at = (x: number | undefined, y: number | undefined, depth?: number): QuestPlace | null => {
    const t = x === undefined || y === undefined ? undefined : state.overworld[owIdxOf(x, y)];
    return t ? { x: t.x, y: t.y, name: t.name, depth } : null;
  };
  if (q.kind === 'act3') {
    const sump = state.overworld.find((o) => o.landmarkId === 'deep_sump');
    return sump ? at(sump.x, sump.y, q.progress >= ACT3_STEP.DESCEND ? 3 : 0) : null;
  }
  if (q.kind === 'act2') {
    const hasReg = state.player.inventory.some((i) => i.id === 'act2-regulator');
    const hasHeart = state.player.inventory.some((i) => i.id === 'act2-filter-heart');
    if (q.progress === ACT2_STEP.PARTS) {
      const lm = hasReg ? 'golgotha_pit' : 'rust_wells';
      const t = state.overworld.find((o) => o.landmarkId === lm);
      return t ? at(t.x, t.y, hasReg ? 3 : 2) : null;
    }
    if (q.progress === ACT2_STEP.NAME) {
      const far = (t: OverworldTile) => Math.max(Math.abs(t.x - state.owX), Math.abs(t.y - state.owY));
      const town = state.overworld.filter((t) => t.biome === 'settlement').sort((a, b) => far(a) - far(b))[0];
      return town ? at(town.x, town.y) : null;
    }
    if (q.progress === ACT2_STEP.PYLON) {
      const spire = state.overworld.find((o) => o.landmarkId === 'spindle_spire');
      return spire ? at(spire.x, spire.y, 6) : null;
    }
    void hasHeart;
    return null;
  }
  if (q.kind === 'main') {
    if (q.progress === MAIN_STEP.CHERUB) {
      const spire = state.overworld.find((t) => t.landmarkId === 'spindle_spire');
      return spire ? at(spire.x, spire.y, 5) : null;
    }
    if (q.progress === MAIN_STEP.NAMES) {
      const tomb = getUnreadTombs(state).find((s) => isTombCharted(state, s));
      return tomb ? at(tomb.historicSiteCoords!.x, tomb.historicSiteCoords!.y, getSultanTombDepth(state, tomb.index)) : null;
    }
    const far = (t: OverworldTile) => Math.max(Math.abs(t.x - state.owX), Math.abs(t.y - state.owY));
    const town = state.overworld.filter((t) => t.biome === 'settlement').sort((a, b) => far(a) - far(b))[0];
    return town ? at(town.x, town.y) : null;
  }
  if (q.kind === 'errand') return at(q.homeX, q.homeY, q.progress === 1 ? 1 : undefined);
  if (isQuestReady(q)) return at(q.homeX, q.homeY);
  if (q.kind === 'relic' && q.homeX !== undefined) {
    const s = state.sultans[q.targetSultanIdx ?? 0];
    return s?.historicSiteCoords && isTombCharted(state, s) ? at(s.historicSiteCoords.x, s.historicSiteCoords.y, getSultanTombDepth(state, s.index)) : null;
  }
  return at(q.placeX, q.placeY, q.placeDepth);
}

/** What the journal says is to be done now. */
/** Strata a scrying mind reaches below the pilgrim when sounding a contract's depth. */
export const SCRY_SOUNDING_REACH = 2;

/**
 * Clairvoyance cast above a sounding contract's place, within SCRY_SOUNDING_REACH strata of the depth asked
 * for, counts as having been there: the mind went down even if the feet did not.
 */
function noteSoundingByMind(state: TobGameState): void {
  if (state.viewMode !== 'local') return;
  for (const q of getOpenContracts(state)) {
    if (q.kind !== 'depth' || q.progress >= q.targetCount) continue;
    if (q.placeX !== state.owX || q.placeY !== state.owY) continue;
    if (state.depth + SCRY_SOUNDING_REACH < (q.placeDepth ?? 1)) continue;
    updateQuest(state, q.id, { progress: q.targetCount });
    pushLog(state, `Your mind sinks through the stone to Stratum -${q.placeDepth}, and comes back able to describe it.`, 'mutation');
    announceReady(state, { ...q, progress: q.targetCount });
  }
}

/** The delivery whose parcel this is, while it is still open work. */
function getParcelQuest(state: TobGameState, item: TobItem): TobQuest | null {
  if (!item.questId) return null;
  const q = state.quests.find((o) => o.id === item.questId);
  return q && q.kind === 'deliver' && !q.completed ? q : null;
}

/** Whether a carried item is an unopened parcel that can be opened. Pure. */
export function canOpenParcel(state: TobGameState, item: TobItem): boolean {
  const q = getParcelQuest(state, item);
  return Boolean(q && !q.parcelOpened && PARCEL_CONTENTS[q.itemName ?? '']);
}

/**
 * Opens a parcel on the way. What comes out depends on the parcel (PARCEL_CONTENTS); the recipient pays
 * half for one they can tell was opened, and the Guild hears of it (completeQuest).
 */
export function performOpenParcel(prev: TobGameState, itemId: string): TobGameState {
  if (prev.gameOver) return prev;
  const itemPrev = prev.player.inventory.find((it) => it.id === itemId);
  if (!itemPrev || !canOpenParcel(prev, itemPrev)) return prev;
  const state = cloneForMutation(prev);
  const q = getParcelQuest(state, itemPrev)!;
  const contents = PARCEL_CONTENTS[q.itemName ?? '']!;
  state.player.inventory = state.player.inventory.map((it) =>
    it.id === itemId ? { ...it, name: `${q.itemName}${PARCEL_OPENED_SUFFIX}` } : it
  );
  updateQuest(state, q.id, { parcelOpened: true });
  pushLog(state, contents.line, 'loot');
  const gives = contents.gives;
  if (gives && 'item' in gives) {
    const tpl = ITEM_TEMPLATES.find((t) => t.name === gives.item);
    if (tpl) {
      const found = createItemFromTemplate(state, tpl);
      state.player.inventory = [...state.player.inventory, found];
      pushLog(state, `You keep the ${found.name}.`, 'loot');
    }
  } else if (gives && 'secret' in gives) {
    const secret = getNextSecret(state.sultans, state.discoveredLoreIds, undefined, (sul) => getSultanSecretsIn(state, sul));
    if (secret) {
      state.discoveredLoreIds = [...state.discoveredLoreIds, secret.key];
      state.player.xp += 20;
      pushLog(state, `The letter says: ${secret.text}`, 'mutation');
      if (secret.kind === 'tomb') revealHistoricSiteForSultan(state, secret.sultanIdx);
      settleLevelUps(state);
    } else {
      pushLog(state, 'It tells you nothing you did not already know.', 'info');
    }
  } else if (gives && 'creature' in gives) {
    const tpl = ENEMY_TEMPLATES.find((t) => t.name === gives.creature);
    const at = state.viewMode === 'local' ? findOpenTileNear(state, state.player.x, state.player.y) : null;
    if (tpl && at) {
      const it = buildTemplateEnemy(state, tpl, at.x, at.y, Math.max(0, state.depth - tpl.minDepth));
      state.enemies.push(it);
      state.recentPopups.push({ x: at.x, y: at.y, text: 'UNFOLDS', color: '#f87171' });
    } else {
      pushLog(state, 'Out here under the sky it has nowhere to unfold, and goes back in.', 'info');
    }
  }
  if (contents.noticed) pushLog(state, `${q.toName ?? 'Whoever signs for it'} will be able to tell.`, 'info');
  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}

/** What this townsperson pays for a parcel that never reaches its recipient, or null. Pure. */
export function getFenceOffer(state: TobGameState, npc: TobActor): { questId: string; itemName: string; drams: number } | null {
  if (state.depth !== 0) return null;
  for (const q of getOpenContracts(state)) {
    if (q.kind !== 'deliver' || !q.fence || q.fence.name !== npc.name) continue;
    if (q.fence.x !== state.owX || q.fence.y !== state.owY || !carriesQuestItem(state, q)) continue;
    return { questId: q.id, itemName: q.itemName ?? 'parcel', drams: q.fence.drams };
  }
  return null;
}

/**
 * Quirk batch 5: the one stallholder in this town who also buys what should not be sold, or null. Picked by hash
 * among ordinary townsfolk (never an elder, warden, healer, tinker, master of an art or keeper of the town's
 * water), so it is stable for a seed. Render-safe: no RNG, no nextId.
 */
export function getTownFence(state: TobGameState): TobActor | null {
  if (!isInSettlementTown(state)) return null;
  const town = state.overworld[owIdxOf(state.owX, state.owY)];
  const settlement = resolveSettlementId(town);
  const people = state.enemies.filter(
    (e) =>
      e.hp > 0 &&
      e.faction === 'merchants' &&
      !e.npcService &&
      !isFenceNever(e.name) &&
      getArtsTaughtBy(settlement, e.name, false).length === 0 &&
      !e.isFollower &&
      !e.isDormantBody &&
      !e.isBoss &&
      !e.isGuardian &&
      !e.id.startsWith('bounty-') &&
      !isWardenLike(e) &&
      !isTownElder(state, e)
  );
  return pickTownFence(people, state.seed, state.zoneName);
}

export interface StolenGoodsOffer {
  items: TobItem[];
  drams: number;
}

/** What the town fence would give for the stolen goods in the pack, or null. Render-safe. */
export function getStolenGoodsOffer(state: TobGameState, npc: TobActor): StolenGoodsOffer | null {
  if (state.gameOver || npc.provoked || isHostileToPlayer(state, npc)) return null;
  if (getTownFence(state)?.id !== npc.id) return null;
  const items = state.player.inventory.filter((it) => it.stolenFrom && !it.questId);
  if (items.length === 0) return null;
  return { items, drams: items.reduce((n, it) => n + getFencePrice(it.valueDrams), 0) };
}

/** Sells every stolen thing in the pack to the town fence, at half its worth, with no questions and no record. */
export function performFenceStolenGoods(prev: TobGameState, npcId: string): TobGameState {
  const npcPrev = prev.enemies.find((e) => e.id === npcId);
  const offer = npcPrev ? getStolenGoodsOffer(prev, npcPrev) : null;
  if (!npcPrev || !offer) return prev;
  const state = cloneForMutation(prev);
  const ids = new Set(offer.items.map((it) => it.id));
  state.player.inventory = state.player.inventory.filter((it) => !ids.has(it.id));
  getPilotBody(state).waterDrams += offer.drams;
  const names = offer.items.map((it) => it.name);
  pushLog(
    state,
    `${npcPrev.name} turns over ${names.length > 3 ? `${names.slice(0, 3).join(', ')} and ${names.length - 3} more` : names.join(', ')} and pays ${offer.drams} drams. Whatever they were, they are nobody's now.`,
    'water'
  );
  state.enemies.find((e) => e.id === npcId)!.npcQuote = 'Never saw them. Never saw you.';
  state.pendingAudio.push('drink');
  return state;
}

/** Standing lost with the Water Guild when a parcel is fenced. */
export const FENCED_PARCEL_REP = CONTRACT_ABANDON_REP * 3;

/**
 * Sells a parcel to the fence instead of delivering it: paid at once, the contract is dropped, and the
 * Water Guild remembers it (FENCED_PARCEL_REP) as theft from those who trusted it to you.
 */
export function performSellToFence(prev: TobGameState, npcId: string): TobGameState {
  if (prev.gameOver) return prev;
  const npcPrev = prev.enemies.find((e) => e.id === npcId);
  const offer = npcPrev ? getFenceOffer(prev, npcPrev) : null;
  if (!npcPrev || !offer || isHostileToPlayer(prev, npcPrev)) return prev;
  const state = cloneForMutation(prev);
  const q = state.quests.find((o) => o.id === offer.questId)!;
  state.player.inventory = state.player.inventory.filter((it) => it.questId !== q.id);
  state.quests = state.quests.filter((o) => o.id !== q.id);
  getPilotBody(state).waterDrams += offer.drams;
  state.factionRep.merchants = (state.factionRep.merchants ?? 0) - FENCED_PARCEL_REP;
  const body = getPilotBody(state);
  body.crimes = { ...(body.crimes ?? emptyCrimeRecord()), thefts: (body.crimes?.thefts ?? 0) + 1, lastCrimeTurn: state.turn };
  pushLog(
    state,
    `${npcPrev.name} weighs the ${offer.itemName} and pays ${offer.drams} drams without a word. ${q.toName} will wait in vain, and the Water Guild hears of it (-${FENCED_PARCEL_REP} rep).`,
    'water'
  );
  const npc = state.enemies.find((e) => e.id === npcId)!;
  npc.npcQuote = 'Never saw you. Never saw it.';
  return state;
}

/**
 * Days until the towns stop striking the pilgrim on sight, or null while they are at peace. Every elder,
 * merchant and warden is Water Guild, so one low standing shuts every town at once. Infinity for an
 * Oathbreaker, whose grudges never fade. Render-safe.
 */
export function getTownGrudgeDays(state: TobGameState): number | null {
  const standing = buildEffectiveFactionRep(state.factionRep, state.player, state.sultans).merchants;
  if (standing >= 0) return null;
  return isPlayerOathbreaker(state) ? Infinity : Math.ceil(-standing / GRUDGE_FADE_PER_DAY);
}

export function getQuestTask(state: TobGameState, q: TobQuest): string {
  if (q.kind === 'main') {
    const words = describeMainStep(q.progress, getKnownNames(state).length);
    const needsElder = q.progress === MAIN_STEP.ASK || q.progress === MAIN_STEP.REPORT || q.progress === MAIN_STEP.WORD;
    const days = needsElder ? getTownGrudgeDays(state) : null;
    return days === null ? words : `${words} ${describeTownGrudge(days)}`;
  }
  if (q.kind === 'act3') {
    const v = state.sump?.verdict;
    if (q.completed && v) return VERDICT_SUMMARY[getVerdictOutcomeOf(state, v)];
    return describeAct3Step(q.progress, getSumpSeals(state));
  }
  if (q.kind === 'act2') {
    const hasReg = state.player.inventory.some((i) => i.id === 'act2-regulator');
    const hasHeart = state.player.inventory.some((i) => i.id === 'act2-filter-heart');
    return describeAct2Step(q.progress, hasReg, hasHeart);
  }
  if (q.completed || q.homeX === undefined || q.homeY === undefined || q.kind === 'errand') return q.description;
  const home = state.overworld[owIdxOf(q.homeX, q.homeY)]?.name ?? 'town';
  if (isQuestReady(q)) {
    if (q.kind === 'fetch') return `You have the ${q.itemName}. Take it back to ${q.giver} in ${home}.`;
    if (q.kind === 'relic') return `You have the relic. Show it to ${q.giver} in ${home}. It stays yours.`;
    return `Done. Tell ${q.giver} in ${home} and be paid.`;
  }
  if (q.kind === 'relic') {
    const s = state.sultans[q.targetSultanIdx ?? 0];
    return `Bring up the ${s?.relicName ?? 'lost relic'} from under the ${s?.historicSiteName ?? 'old tomb'}, and show it to ${q.giver} in ${home}.`;
  }
  if (q.kind === 'deliver' && !carriesQuestItem(state, q)) return `${q.description} You are not carrying it.`;
  if (q.kind === 'trial') return `${q.description} (${q.progress}/${q.targetCount}), then return to ${q.giver} in ${home}.`;
  if (q.kind === 'fetch' && q.carrierName) {
    return `${q.description} It is a ${q.carrierName} that has it: kill it, or make it a companion and take it.`;
  }
  return q.description;
}

export interface QuestMarker extends QuestPlace {
  questId: string;
  title: string;
  isMain: boolean;
  /** Going there finishes the quest. */
  ready: boolean;
}

/** Pennants for the overworld: the next place of every open quest the pilgrim wants to see. */
export function getQuestMarkers(state: TobGameState): QuestMarker[] {
  const out: QuestMarker[] = [];
  for (const q of state.quests ?? []) {
    const place = q.unmarked ? null : getQuestPlace(state, q);
    if (!place) continue;
    out.push({ ...place, questId: q.id, title: q.title, isMain: q.kind === 'main', ready: isQuestReady(q) });
  }
  return out;
}

/** Whether speaking to this person would move a quest ('act') or they have fresh work ('offer'). */
export function getQuestInterest(state: TobGameState, npc: TobActor): 'act' | 'offer' | null {
  if (!npc.isMerchant || npc.isFollower || isHostileToPlayer(state, npc)) return null;
  if (getQuestsToClose(state, npc).length > 0) return 'act';
  const errand = getOpenErrand(state);
  const errandIsTheirs = errand?.giver === npc.name && isQuestHome(state, errand);
  if (errandIsTheirs && (errand!.progress === 0 || carriesQuestItem(state, errand!))) return 'act';
  if (isTownElder(state, npc)) {
    const step = getMainQuest(state)?.progress;
    if (step === MAIN_STEP.ASK || step === MAIN_STEP.REPORT || step === MAIN_STEP.WORD) return 'act';
    return null;
  }
  return getOpenContracts(state).length < MAX_OPEN_CONTRACTS && givesWork(state, npc) && !getContractWith(state, npc) ? 'offer' : null;
}

/** Remembers every name read off a relic, and charts the next tomb while the main quest wants one. */
function noteSultanNames(state: TobGameState): void {
  // An archive rubbing gives the name as surely as the relic does (quirk batch 6), without the relic's pull.
  const held = state.player.inventory.filter(
    (it) => (it.kind === 'relic' && typeof it.sultanIdx === 'number') || typeof it.rubbingOf === 'number'
  );
  for (const it of held) {
    const idx = (typeof it.sultanIdx === 'number' ? it.sultanIdx : it.rubbingOf) as number;
    if ((state.sultanNames ?? []).includes(idx)) continue;
    state.sultanNames = [...(state.sultanNames ?? []), idx];
    if (!state.sultans[idx]?.historicSiteCoords) continue;
    const have = getKnownNames(state).length;
    pushLog(state, `A name is cut into the ${it.name}, where a thumb would cover it. You will not forget it. (${have} of ${NAMES_NEEDED})`, 'mutation');
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'NAME READ', color: '#fde047' });
    if (getMainQuest(state)?.progress !== MAIN_STEP.NAMES) continue;
    const next = chartNextTomb(state);
    if (next) {
      const way = describeWay({ x: state.owX, y: state.owY }, next.historicSiteCoords!);
      const nextDepth = getSultanTombDepth(state, next.index);
      pushLog(state, `The next name lies on Stratum -${nextDepth} under the ${next.historicSiteName}, ${way}.`, 'loot');
    }
  }
}

/** Once an elder has explained them, each name spoken in the Cherub's sight costs it a plate. */
function speakNamesAtCherub(state: TobGameState): void {
  if ((getMainQuest(state)?.progress ?? 0) < MAIN_STEP.CHERUB) return;
  const names = getKnownNames(state);
  for (const boss of state.enemies) {
    if (!isCherub(boss) || boss.isFollower || state.visible[idxOf(boss.x, boss.y)] !== 1) continue;
    const spoken = boss.namesSpoken ?? 0;
    if (spoken >= names.length) continue;
    for (const idx of names.slice(spoken)) {
      pushLog(state, `You say the name that ${state.sultans[idx].name} kept. A plate drops off the Cherub and rings on the floor (-${NAME_AV_LOSS} AV, -${NAME_HP_LOSS} HP).`, 'crit');
    }
    const fresh = names.length - spoken;
    boss.baseAV -= NAME_AV_LOSS * fresh;
    boss.maxHp -= NAME_HP_LOSS * fresh;
    boss.hp = Math.max(1, boss.hp - NAME_HP_LOSS * fresh);
    boss.namesSpoken = names.length;
    state.recentPopups.push({ x: boss.x, y: boss.y, text: `${fresh} PLATE${fresh === 1 ? '' : 'S'} FALL${fresh === 1 ? 'S' : ''}`, color: '#fde047' });
  }
}

/** Saves from before Phase 20: give them the main quest, and their open work a fair goal and a home. */
function migrateQuests(state: TobGameState): void {
  if (state.waterBondCount === undefined) {
    // Saves from before: count every water-bonded soul the save still holds.
    const zonesB = [...Object.values(state.zoneCache ?? {}), ...Object.values((state as any).zoneCacheCompressed ?? {})] as Array<{ enemies?: TobActor[] }>;
    state.waterBondCount = [...state.enemies, ...zonesB.flatMap((z) => z.enemies ?? [])].filter((a) => a?.waterRitualDone).length;
  }
  if (state.relicsMinted === undefined) {
    // Saves from before relics were unique: every Sultan relic already in the world counts as made.
    const seen = new Set<number>(state.sultanNames ?? []);
    const note = (it: TobItem | null | undefined) => {
      if (it?.kind === 'relic' && typeof it.sultanIdx === 'number') seen.add(it.sultanIdx);
    };
    const noteActor = (a: TobActor) => {
      (a.inventory ?? []).forEach(note);
      (a.bodyParts ?? []).forEach((bp) => note(bp.equipped));
    };
    noteActor(state.player);
    state.enemies.forEach(noteActor);
    state.groundItems.forEach(note);
    // Runs on the raw save, so the cached zones may still be in their compressed form.
    const zones = [...Object.values(state.zoneCache ?? {}), ...Object.values((state as any).zoneCacheCompressed ?? {})] as Array<{
      groundItems?: TobItem[];
      enemies?: TobActor[];
    }>;
    for (const z of zones) {
      (z.groundItems ?? []).forEach(note);
      (z.enemies ?? []).forEach(noteActor);
    }
    state.relicsMinted = [...seen].sort((a, b) => a - b);
  }
  if (state.cherubBroken === undefined && (state.victorySummary ?? '').startsWith('You shattered')) state.cherubBroken = true;
  state.quests = state.quests.map((q) => {
    if (q.completed) return q;
    // The old shrine contract asked for lore known + 2, but counted shrines read.
    if (q.kind === 'shrines' && !q.contract && q.baseline === undefined && q.id !== 'quest-shrines-1') {
      return { ...q, baseline: state.shrinesInspected ?? 0, targetCount: 2, progress: 0, description: 'Read 2 Sultan Shrines (&) you have not read before.' };
    }
    if (q.kind === 'relic' && q.homeX === undefined && q.id.startsWith('errand-')) {
      const town = state.overworld.find((t) => t.biome === 'settlement' && q.title === `Errand of ${t.name}`);
      if (town) return { ...q, homeX: town.x, homeY: town.y };
    }
    return q;
  });
  if (!getMainQuest(state)) {
    const near = state.overworld.find((t) => t.biome === 'settlement');
    state.quests = [createMainQuest(near?.x ?? state.owX, near?.y ?? state.owY), ...state.quests];
  }
}

/** Bedside chests per town; the rest of a town's goods sit on its shelves. */
const TOWN_CHEST_MAX = 2;

/**
 * Stocks the huts of a surface zone: a shelf holds a household's food and simples (ammunition beside a
 * workbench), and up to TOWN_CHEST_MAX sleeping rooms get a chest in a corner that blocks no one's way.
 * With a `town` the stores belong to whoever lives in that room, else to the town; with null the hut is
 * abandoned and free to search. Call after the residents are placed.
 */
function furnishHomes(state: TobGameState, occupied: Set<number>, town: ContainerOwner | null): void {
  const steps: Array<[number, number]> = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const seen = new Set<number>();
  const sleepingRooms: Array<{ floor: number[]; beds: number[]; owner?: ContainerOwner }> = [];
  const pantry = ITEM_TEMPLATES.filter((t) => Boolean(t.ingredientKind));
  const canteen = ITEM_TEMPLATES.find((t) => t.kind === 'waterskin' && t.waterDrams);
  const munitions = ITEM_TEMPLATES.filter((t) => t.kind === 'ammo');
  const stock = (i: number, feature: 'shelf' | 'chest', tpls: Array<ItemTemplate | undefined>, owner?: ContainerOwner) => {
    const loot = tpls
      .filter((t): t is ItemTemplate => Boolean(t))
      .map((t) => createItemFromTemplate(state, t, i % MAP_W, Math.floor(i / MAP_W)));
    state.tiles[i] = { ...state.tiles[i], kind: 'furniture', feature, liquid: null, container: { loot, opened: false, owner } };
  };

  for (let start = 0; start < state.tiles.length; start++) {
    if (seen.has(start) || state.tiles[start].kind !== 'floor' || state.tiles[start].feature !== 'hut_floor') continue;
    const floor = [start];
    const fittings = new Set<number>();
    seen.add(start);
    for (let q = 0; q < floor.length; q++) {
      for (const [dx, dy] of steps) {
        const nx = (floor[q] % MAP_W) + dx;
        const ny = Math.floor(floor[q] / MAP_W) + dy;
        if (!inBounds(nx, ny)) continue;
        const ni = idxOf(nx, ny);
        const t = state.tiles[ni];
        if (t.kind === 'furniture') fittings.add(ni);
        else if (t.kind === 'floor' && t.feature === 'hut_floor' && !seen.has(ni)) {
          seen.add(ni);
          floor.push(ni);
        }
      }
    }
    const resident = town
      ? state.enemies.find((e) => e.isMerchant && !e.isFollower && floor.includes(idxOf(e.x, e.y)))
      : undefined;
    const owner = town && resident ? { ...town, label: resident.name, npcId: resident.id } : (town ?? undefined);
    const has = (f: TileFeature) => [...fittings].filter((i) => state.tiles[i].feature === f);
    const shelfPool = has('workbench').length > 0 ? munitions : pantry;
    for (const i of has('shelf')) {
      if (state.tiles[i].container) continue;
      const tpls = Array.from({ length: randInt(state, 1, 2) }, () => pickOne(state, shelfPool));
      if (shelfPool === pantry && canteen && nextRand(state) < 0.2) tpls[0] = canteen;
      stock(i, 'shelf', tpls, owner);
    }
    if (town && has('bed').length > 0) sleepingRooms.push({ floor, beds: has('bed'), owner });
  }

  const biome = state.overworld[owIdxOf(state.owX, state.owY)]?.originBiome;
  const ring: Array<[number, number]> = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];
  for (let placed = 0; placed < TOWN_CHEST_MAX && sleepingRooms.length > 0; ) {
    const room = sleepingRooms.splice(randInt(state, 0, sleepingRooms.length - 1), 1)[0];
    const spots = room.floor.filter((i) => {
      const x = i % MAP_W;
      const y = Math.floor(i / MAP_W);
      const t = state.tiles[i];
      if (occupied.has(i) || t.liquid || t.isBecomingNook || getActorAt(state, x, y)) return false;
      if (state.groundItems.some((it) => it.x === x && it.y === y)) return false;
      const around = ring.map(([dx, dy]) => state.tiles[idxOf(x + dx, y + dy)]);
      if (around.some((a) => a.kind === 'door')) return false;
      // One unbroken run of open ground around the spot: filling it cannot cut the room in two.
      const open = around.map((a) => isWalkableTile(a.kind));
      return open.filter((o, k) => o && !open[(k + 7) % 8]).length === 1;
    });
    if (spots.length === 0) continue;
    const bedside = (i: number) =>
      Math.min(...room.beds.map((b) => Math.abs((b % MAP_W) - (i % MAP_W)) + Math.abs(Math.floor(b / MAP_W) - Math.floor(i / MAP_W))));
    const spot = spots.reduce((best, i) => (bedside(i) < bedside(best) ? i : best));
    const tpls = Array.from({ length: randInt(state, 1, 2) }, () =>
      pickWeightedItemTemplate(state, { depth: 0, biome, mode: 'floor' })
    );
    stock(spot, 'chest', tpls, room.owner);
    occupied.add(spot);
    placed++;
  }
}

/** Opening someone's stores is theft unless its owner shares a water-bond with you and is still friendly. */
export function isContainerForbidden(state: TobGameState, tile: TileCell): boolean {
  const owner = tile.container?.owner;
  if (!owner || tile.container?.opened) return false;
  return isStoreGuarded(state, owner);
}

/** Whether these stores' keeper would call taking from them theft: anyone but a water-sib still at peace with you. */
function isStoreGuarded(state: TobGameState, owner: ContainerOwner): boolean {
  const keeper = owner.npcId ? state.enemies.find((e) => e.id === owner.npcId && e.hp > 0) : undefined;
  return !(keeper?.waterRitualDone && !isHostileToPlayer(state, keeper));
}

/** Quirk batch 5: what a store spills when it is burned or melted. Guarded goods stay their owners' on the floor. */
function spillStore(state: TobGameState, x: number, y: number, owner: ContainerOwner | undefined, items: TobItem[]): void {
  const owned = owner && isStoreGuarded(state, owner) ? owner : undefined;
  for (const it of items) {
    state.groundItems.push(owned ? { ...it, x, y, ownerFaction: owned.faction, ownerLabel: owned.label } : { ...it, x, y });
  }
}

/**
 * Phase 13.1 / 23: bump-open a container. Its contents stay inside and its window opens
 * (state.openContainer); returns true if time passes. Copy-on-write tile. Owned stores warn on the
 * first bump (no time passes) and are broken into on the second; reopening a searched one is free.
 */
function openDungeonContainer(state: TobGameState, cx: number, cy: number): boolean {
  const i = idxOf(cx, cy);
  const tile = state.tiles[i];
  const box = tile.container;
  if (!box) return false;
  const kind = (tile.feature ?? 'chest') as DungeonContainerKind;
  const meta = DUNGEON_CONTAINER_META[kind] ?? DUNGEON_CONTAINER_META.chest;
  if (box.opened) {
    state.openContainer = { x: cx, y: cy, zoneKey: getZoneKeyHere(state) };
    return false;
  }
  let forced = false;
  if (box.owner && isContainerForbidden(state, tile)) {
    const thing = 'household goods';
    const scene: CrimeSceneInput = { x: cx, y: cy, victimFaction: box.owner.faction, thing };
    const key = `${state.turn}:${cx}:${cy}:open`;
    if (state.theftWarnKey !== key) {
      state.theftWarnKey = key;
      const watcher = findCrimeWitnesses(state, scene).witnesses[0];
      const sleepers = getSleepersInEarshot(state, cx, cy, LID_NOISE);
      const earshot = sleepers.length === 0 ? '' : sleepers.length === 1 ? ` ${sleepers[0].name} sleeps within earshot of the lid.` : ` ${sleepers.length} sleepers lie within earshot of the lid.`;
      pushLog(
        state,
        `This ${meta.name} belongs to ${box.owner.label}${watcher ? `, and ${watcher.name} is watching` : '. No one is watching'}.${earshot} Bump it again to steal from it.`,
        watcher || sleepers.length > 0 ? 'damage' : 'info'
      );
      return false;
    }
    forced = true;
    // Post-audit: a forced lid is loud. It wakes the household first, and whoever wakes in sight of it is a witness.
    if (getSleepersInEarshot(state, cx, cy, LID_NOISE).length > 0) {
      pushLog(state, `The ${meta.name}'s lid gives with a groan of old hinges.`, 'damage');
      makeNoise(state, cx, cy, LID_NOISE, false);
    }
    if (reportCrime(state, 'theft', scene) === 0) pushLog(state, 'No one sees you at it.', 'info');
  } else if (box.owner) {
    pushLog(state, `${box.owner.label} has shared water with you, and opens the household stores to a friend.`, 'water');
  }
  state.tiles = state.tiles.slice();
  state.tiles[i] = { ...tile, container: { ...box, loot: [...box.loot], opened: true, ...(forced ? { forced: true } : {}) } };
  state.openContainer = { x: cx, y: cy, zoneKey: getZoneKeyHere(state) };
  if (box.loot.length === 0) {
    pushLog(state, `${meta.openLine} ${meta.emptyLine}`, 'info');
  } else {
    pushLog(state, `${meta.openLine} Inside: ${box.loot.length} thing${box.loot.length === 1 ? '' : 's'}.`, 'loot');
  }
  state.pendingAudio.push('pickup');
  return true;
}

/** Phase 23: which zone the pilgrim stands in, so a container window never outlives its zone. */
function getZoneKeyHere(state: TobGameState): string {
  return `${state.owX},${state.owY},${state.depth},${state.zoneName}`;
}

export interface OpenContainerView {
  x: number;
  y: number;
  kind: DungeonContainerKind;
  name: string;
  loot: TobItem[];
  owner?: ContainerOwner;
}

/** Phase 23: the container whose window is open, if it is still within reach. Changes nothing. */
export function getOpenContainer(state: TobGameState): OpenContainerView | null {
  const oc = state.openContainer;
  if (!oc || state.viewMode !== 'local' || state.gameOver || oc.zoneKey !== getZoneKeyHere(state)) return null;
  if (Math.max(Math.abs(oc.x - state.player.x), Math.abs(oc.y - state.player.y)) > 1) return null;
  const tile = state.tiles[idxOf(oc.x, oc.y)];
  if (!tile?.container) return null;
  const kind = (tile.feature ?? 'chest') as DungeonContainerKind;
  const meta = DUNGEON_CONTAINER_META[kind] ?? DUNGEON_CONTAINER_META.chest;
  return { x: oc.x, y: oc.y, kind, name: meta.name, loot: tile.container.loot, owner: tile.container.owner };
}

export function performCloseContainer(prev: TobGameState): TobGameState {
  return prev.openContainer ? { ...prev, openContainer: null } : prev;
}

/** Puts a found item where it belongs: water into the reserve, ammunition into the pouch, the rest into the pack. */
function receiveItem(state: TobGameState, found: TobItem, stolenFrom?: FactionId): string {
  const p = state.player;
  if (found.kind === 'waterskin' && found.waterDrams) {
    p.waterDrams += found.waterDrams;
    return `${found.waterDrams} drams of fresh water`;
  }
  if (found.kind === 'ammo' && found.ammoKind && found.ammoCount) {
    const pool = p.ammoPool ?? { arrow: p.ammo, slug: 0, cell: 0 };
    pool[found.ammoKind] = (pool[found.ammoKind] ?? 0) + found.ammoCount;
    p.ammoPool = pool;
    p.ammo = pool.arrow + pool.slug + pool.cell;
    return `${found.ammoCount} ${AMMO_LABELS[found.ammoKind]}`;
  }
  p.inventory.push({ ...found, x: undefined, y: undefined, ownerFaction: undefined, ownerLabel: undefined, stolenFrom: stolenFrom ?? found.stolenFrom });
  return found.unidentified ? found.unidentifiedName || 'a strange artifact' : found.name;
}

/** Phase 23: take one thing (or 'all') out of the open container. One action, whatever the count. */
export function performTakeFromContainer(prev: TobGameState, itemId: string | 'all'): TobGameState {
  const box = getOpenContainer(prev);
  if (!box) return prev;
  const taking = itemId === 'all' ? box.loot : box.loot.filter((it) => it.id === itemId);
  if (taking.length === 0) return prev;
  const state = cloneForMutation(prev);
  const i = idxOf(box.x, box.y);
  const tile = state.tiles[i];
  const ids = new Set(taking.map((it) => it.id));
  state.tiles[i] = { ...tile, container: { ...tile.container!, loot: tile.container!.loot.filter((it) => !ids.has(it.id)) } };
  // Goods taken from a store that was broken into are stolen goods, wherever they go next.
  const owner = tile.container!.owner;
  const stolenFrom = owner && tile.container!.forced ? owner.faction : undefined;
  const got = taking.map((it) => receiveItem(state, it, stolenFrom));
  pushLog(state, `From the ${box.name} you take ${got.join(', ')}.`, 'loot');
  state.pendingAudio.push('pickup');
  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}

/** Phase 23: put something from the pack into the open container. Quest goods stay with you. */
export function performStoreInContainer(prev: TobGameState, itemId: string): TobGameState {
  const box = getOpenContainer(prev);
  const item = prev.player.inventory.find((it) => it.id === itemId);
  if (!box || !item) return prev;
  const state = cloneForMutation(prev);
  if (item.questId) {
    pushLog(state, `You keep the ${item.name} on you. Someone is waiting for it.`, 'info');
    return state;
  }
  const i = idxOf(box.x, box.y);
  const tile = state.tiles[i];
  state.player.inventory = state.player.inventory.filter((it) => it.id !== itemId);
  // Stolen goods put back in their owners' own store are theirs again.
  const returned = Boolean(item.stolenFrom) && item.stolenFrom === tile.container!.owner?.faction;
  const stored: TobItem = { ...item, x: undefined, y: undefined, stolenFrom: returned ? undefined : item.stolenFrom };
  state.tiles[i] = { ...tile, container: { ...tile.container!, loot: [...tile.container!.loot, stored] } };
  pushLog(
    state,
    returned
      ? `You put the ${item.name} back where it belongs.`
      : `You stow ${item.unidentified ? item.unidentifiedName || 'a strange artifact' : item.name} in the ${box.name}.`,
    'info'
  );
  state.pendingAudio.push('pickup');
  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}

export const PLAY_MODE_DEFS: Record<
  PlayMode,
  { id: PlayMode; name: string; tag: string; summary: string }
> = {
  classic: {
    id: 'classic',
    name: 'Classic',
    tag: 'Permadeath',
    summary: 'True roguelike stakes. Death erases the pilgrim and ends the chronicle.',
  },
  roleplay: {
    id: 'roleplay',
    name: 'Roleplay',
    tag: 'Checkpoints',
    summary: 'Automatically checkpoints at settlements so you can reload on death.',
  },
  wander: {
    id: 'wander',
    name: 'Wander',
    tag: 'Discovery XP',
    summary: 'Wild factions start neutral. Exploring new zones and strata grants bonus XP.',
  },
  daily: {
    id: 'daily',
    name: 'Daily',
    tag: 'Fixed Seed',
    summary: 'One shared seeded world for today across every run. Classic permadeath rules.',
  },
};

export const MORPHOTYPE_DEFS: Record<
  Morphotype,
  { id: Morphotype; name: string; bonusPts: number; summary: string }
> = {
  standard: {
    id: 'standard',
    name: 'Standard',
    bonusPts: 0,
    summary: 'Freely mix physical and mental mutations with standard 12-point budget.',
  },
  chimera: {
    id: 'chimera',
    name: 'Chimera',
    bonusPts: 2,
    summary: '+2 Mutation Pts. Physical mutations only; manifesting new mutations sprouts extra equippable limbs.',
  },
  esper: {
    id: 'esper',
    name: 'Esper',
    bonusPts: 2,
    summary: '+2 Mutation Pts, +2 EGO. Mental mutations only; radiates Psychic Glimmer as powers scale.',
  },
};

export const CALLING_DEFS: Record<
  CallingId,
  {
    id: CallingId;
    name: string;
    attrBonuses: Partial<Attributes>;
    startingSkill?: SkillId;
    gearSummary: string;
    summary: string;
  }
> = {
  marauder: {
    id: 'marauder',
    name: 'Marauder',
    attrBonuses: { str: 2, tou: 1 },
    startingSkill: 'axe_cleave',
    gearSummary: 'Folded Carbide Battleaxe, Short Bow, Axe Cleave',
    summary: 'Cleave armor and sever limbs straight out of the gate.',
  },
  gunslinger: {
    id: 'gunslinger',
    name: 'Gunslinger',
    attrBonuses: { agi: 2, int: 1 },
    startingSkill: 'short_blade_flurry',
    gearSummary: 'Issachar Rifle (+14 slugs), Bronze Dagger, Short Blade Flurry',
    summary: 'Rifle accuracy across open dunes backed by fast offhand steel.',
  },
  warden: {
    id: 'warden',
    name: 'Warden',
    attrBonuses: { tou: 2, str: 1 },
    startingSkill: 'long_blade_stance',
    gearSummary: 'Carbide Longblade, Buckler of Ribs, Chitin Carapace, Long Blade Stances',
    summary: 'Disciplined frontline duelist with heavy starting AV.',
  },
  pilgrim: {
    id: 'pilgrim',
    name: 'Pilgrim',
    attrBonuses: { wil: 2, ego: 1 },
    startingSkill: 'cudgel_slam',
    gearSummary: 'Iron Cudgel, Oakhaven Recoiler, Glow-Cap Fungus, Cudgel Slam',
    summary: 'Salt-road mystic carrying a town Recoiler and sturdy bludgeon.',
  },
  tinker: {
    id: 'tinker',
    name: 'Tinker',
    attrBonuses: { int: 2, agi: 1 },
    gearSummary: 'Laser Pistol (+8 cells), +6 Tinker Bits, Freeze & Acid Grenades',
    summary: 'Eater salvage artisan ready to mod weapons and fabricate ordnance.',
  },
  nomad: {
    id: 'nomad',
    name: 'Dune Nomad',
    attrBonuses: { agi: 2, tou: 1 },
    gearSummary: 'Bone Cleaver, Short Bow, Stalker Wraps, +24 Water, Jerky & Brine Salt',
    summary: 'Long-haul salt walker who travels light, fast, and never runs dry.',
  },
  apothecary: {
    id: 'apothecary',
    name: 'Apothecary',
    attrBonuses: { int: 2, wil: 1 },
    gearSummary: 'Bronze Dagger, Short Bow, 3 Salve Injectors, Glow-Cap, Witchwood Bark, extra Acid',
    summary: 'Field healer who cooks, doses and bandages through every scrape.',
  },
};

export const CASTE_DEFS: Record<
  CasteId,
  {
    id: CasteId;
    name: string;
    attrBonuses: Partial<Attributes>;
    startingSkill?: SkillId;
    gearSummary: string;
    summary: string;
  }
> = {
  praetorian: {
    id: 'praetorian',
    name: 'Praetorian',
    attrBonuses: { str: 2, tou: 1 },
    startingSkill: 'long_blade_stance',
    gearSummary: 'Carbide Longblade, Buckler of Ribs, Carbide Plate, Issachar Rifle',
    summary: 'Arcology shock-trooper clad in heavy carbide plate.',
  },
  artifex: {
    id: 'artifex',
    name: 'Artifex',
    attrBonuses: { int: 2, agi: 1 },
    gearSummary: 'Laser Pistol (+10 cells), +8 Tinker Bits, Oakhaven Recoiler, Freeze Grenade',
    summary: 'Master chrome-wright equipped with high-tier Eater hardware.',
  },
  syzygyrior: {
    id: 'syzygyrior',
    name: 'Syzygyrior',
    attrBonuses: { agi: 2, str: 1 },
    startingSkill: 'short_blade_flurry',
    gearSummary: 'Twin Iron Short Swords, Stalker Wraps, Short Blade Flurry',
    summary: 'Twin-bladed acrobat built to shred foes with high DV and bleeds.',
  },
  consul: {
    id: 'consul',
    name: 'Consul',
    attrBonuses: { ego: 2, wil: 1 },
    gearSummary: 'Carbide Longblade, +20 Water Drams, +100 Faction Rep across Tob',
    summary: 'Silver-tongued arcology envoy welcomed by traders and wild clans alike.',
  },
  hydrarch: {
    id: 'hydrarch',
    name: 'Hydrarch',
    attrBonuses: { wil: 2, tou: 1 },
    startingSkill: 'cudgel_slam',
    gearSummary: 'Iron Cudgel, Issachar Rifle, +30 Water Drams, +100 Merchant Rep, Cudgel Slam',
    summary: 'Arcology water-regulator who knows what every dram is worth, and who owes them.',
  },
};

export const MUTATION_COSTS: Record<MutationId, number> = {
  multiple_arms: 4,
  two_headed: 4,
  carapace: 3,
  regeneration: 4,
  horns: 3,
  wings: 4,
  light_manipulation: 4,
  teleportation: 4,
  beguiling: 4,
  electrical_generation: 4,
  force_bubble: 4,
  phasing: 4,
  domination: 4,
  temporal_fugue: 4,
  brine_gills: 2,
  prehensile_tail: 3,
  ember_blood: 3,
  mule_spine: 2,
  lantern_eyes: 3,
  spore_bellows: 4,
  dowsing: 3,
  kinetic_lash: 4,
  dread_hymn: 4,
  borrowed_years: 3,
  afterimage: 4,
  ancestral_recall: 3,
  multiple_legs: 4,
  photosynthetic_skin: 3,
  cryo_glands: 4,
  corrosive_gas: 4,
  sunder_mind: 4,
  clairvoyance: 3,
  mental_mirror: 3,
  force_wall: 4,
};

export const DEFECT_DEFS: Record<
  DefectId,
  { id: DefectId; name: string; refundPts: number; summary: string }
> = {
  amphibious: {
    id: 'amphibious',
    name: 'Amphibious',
    refundPts: 3,
    summary: '+3 Mutation Pts. Mucous skin dries fast — thirst builds 50% quicker.',
  },
  brittle_bones: {
    id: 'brittle_bones',
    name: 'Brittle Bones',
    refundPts: 4,
    summary: '+4 Mutation Pts. Hollow skeletal structure reduces effective AV by 2.',
  },
  blinking_tic: {
    id: 'blinking_tic',
    name: 'Blinking Tic',
    refundPts: 3,
    summary: '+3 Mutation Pts. Taking a hit has an 18% chance to involuntarily blink you nearby.',
  },
  sun_blind: {
    id: 'sun_blind',
    name: 'Sun-Blind',
    refundPts: 3,
    summary: '+3 Mutation Pts. Pale, light-starved eyes: -3 sight radius anywhere under the open sky.',
  },
  palsied_hands: {
    id: 'palsied_hands',
    name: 'Palsied Hands',
    refundPts: 3,
    summary: '+3 Mutation Pts. A tremor you cannot still: -2 to hit with missile weapons.',
  },
  thin_blood: {
    id: 'thin_blood',
    name: 'Thin Blood',
    refundPts: 4,
    summary: '+4 Mutation Pts. Your blood will not clot: bleeding costs 2 HP a turn instead of 1.',
  },
};

export const STARTING_VILLAGE_DEFS: Record<
  StartingVillageId,
  { id: StartingVillageId; name: string; summary: string }
> = {
  oakhaven: {
    id: 'oakhaven',
    name: 'Oakhaven Cistern',
    summary: 'Walled oasis town ("Jobbo" to locals) around a deep cistern. Elder Mehmed heals in the northwest house, Tinker-Adept Yael works the northeast shop, and a Becoming Nook serves True Kin.',
  },
  salt_well: {
    id: 'salt_well',
    name: 'Salt-Well Outpost',
    summary: 'Western dune settlement perched beside the deep Salt Dunes.',
  },
  spindle_bazaar: {
    id: 'spindle_bazaar',
    name: 'Spindle Bazaar',
    summary: 'Northeastern highland trade camp beneath the Spindle Mountains.',
  },
  random_frontier: {
    id: 'random_frontier',
    name: 'Random Frontier',
    summary: 'Start in a seeded frontier hamlet perched in the dunes, kiln ruins, or fungal marshes with extra camp rations.',
  },
};

export const CHARGEN_ATTR_KEYS: Array<keyof Attributes> = ['str', 'agi', 'tou', 'int', 'wil', 'ego'];
export const CHARGEN_ATTR_POOL = 18;
export const CHARGEN_ATTR_MAX = 24;

export function getChargenAttrBase(genotype: Genotype): number {
  return genotype === 'truekin' ? 18 : 16;
}

export function getChargenAttrSpent(genotype: Genotype, attrs: Attributes): number {
  const base = getChargenAttrBase(genotype);
  let spent = 0;
  for (const k of CHARGEN_ATTR_KEYS) {
    const val = Math.max(base, Math.min(CHARGEN_ATTR_MAX, attrs[k]));
    for (let v = base + 1; v <= val; v++) {
      spent += v > base + 4 ? 2 : 1;
    }
  }
  return spent;
}

export function getChargenStepCost(genotype: Genotype, currentVal: number): number {
  const base = getChargenAttrBase(genotype);
  return currentVal + 1 > base + 4 ? 2 : 1;
}

export function getMutationBudget(morphotype: Morphotype, defects: DefectId[]): number {
  const base = 12 + (MORPHOTYPE_DEFS[morphotype]?.bonusPts ?? 0);
  const refund = defects.reduce((acc, d) => acc + (DEFECT_DEFS[d]?.refundPts ?? 0), 0);
  return base + refund;
}

export function getMutationSpend(mutations: MutationId[], unstableGenome: number): number {
  const mCost = mutations.reduce((acc, m) => acc + (MUTATION_COSTS[m] ?? 4), 0);
  return mCost + Math.max(0, unstableGenome) * 3;
}

export function getDailyTobSeed(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `TOB-DAILY-${y}-${m}-${d}`;
}

export function getPsychicGlimmer(actor: TobActor): number {
  return computeRecursivePsychicGlimmer<MutationId, TobItem, BodyPart>(
    actor,
    (m) => getMutationRank(actor, m),
    (m) => MUTATION_DEFS[m]?.category === 'mental'
  );
}

export function makeBaseAttrs(genotype: Genotype, offsets?: Partial<Attributes>): Attributes {
  const b = getChargenAttrBase(genotype);
  return {
    str: b + (offsets?.str ?? 0),
    agi: b + (offsets?.agi ?? 0),
    tou: b + (offsets?.tou ?? 0),
    int: b + (offsets?.int ?? 0),
    wil: b + (offsets?.wil ?? 0),
    ego: b + (offsets?.ego ?? 0),
  };
}

export const DEFAULT_BUILD: CharacterBuildConfig = {
  name: 'Pilgrim of Tob',
  playMode: 'classic',
  genotype: 'mutant',
  morphotype: 'standard',
  calling: 'warden',
  caste: 'praetorian',
  attrs: makeBaseAttrs('mutant', { str: 3, agi: 3, tou: 4, int: 2, wil: 2, ego: 4 }),
  mutations: ['carapace', 'light_manipulation', 'regeneration'],
  defects: [],
  unstableGenome: 0,
  cybernetic: null,
  startingVillage: 'oakhaven',
  customSeed: '',
};

export interface CharacterPreset {
  id: string;
  title: string;
  subtitle: string;
  build: CharacterBuildConfig;
}

export const CHARACTER_PRESETS: CharacterPreset[] = [
  {
    id: 'salt_taur',
    title: 'Salt Taur',
    subtitle: 'Chimera Marauder · Multi-Arm Axe Bruiser',
    build: {
      name: 'Khor the Salt Taur',
      playMode: 'classic',
      genotype: 'mutant',
      morphotype: 'chimera',
      calling: 'marauder',
      caste: 'praetorian',
      attrs: makeBaseAttrs('mutant', { str: 5, agi: 3, tou: 5, int: 1, wil: 2, ego: 0 }),
      mutations: ['multiple_arms', 'horns', 'carapace', 'regeneration'],
      defects: ['amphibious'],
      unstableGenome: 0,
      cybernetic: null,
      startingVillage: 'oakhaven',
    },
  },
  {
    id: 'gunwing',
    title: 'Gunwing',
    subtitle: 'Winged Gunslinger · High-DV Skirmisher',
    build: {
      name: 'Sera Gunwing',
      playMode: 'classic',
      genotype: 'mutant',
      morphotype: 'standard',
      calling: 'gunslinger',
      caste: 'artifex',
      attrs: makeBaseAttrs('mutant', { str: 1, agi: 5, tou: 3, int: 3, wil: 2, ego: 3 }),
      mutations: ['wings', 'light_manipulation', 'teleportation'],
      defects: ['brittle_bones'],
      unstableGenome: 1,
      cybernetic: null,
      startingVillage: 'salt_well',
    },
  },
  {
    id: 'mind_scribe',
    title: 'Mind-Scribe',
    subtitle: 'Esper Pilgrim · High-Glimmer Psychic',
    build: {
      name: 'Vespera the Scribe',
      playMode: 'classic',
      genotype: 'mutant',
      morphotype: 'esper',
      calling: 'pilgrim',
      caste: 'consul',
      attrs: makeBaseAttrs('mutant', { str: 1, agi: 2, tou: 3, int: 2, wil: 4, ego: 5 }),
      mutations: ['light_manipulation', 'beguiling', 'force_bubble'],
      defects: ['blinking_tic'],
      unstableGenome: 1,
      cybernetic: null,
      startingVillage: 'oakhaven',
    },
  },
  {
    id: 'praetorian',
    title: 'Praetorian',
    subtitle: 'True Kin · Carbide Plate & Hand Bones',
    build: {
      name: 'Cassian of Ibul',
      playMode: 'classic',
      genotype: 'truekin',
      morphotype: 'standard',
      calling: 'warden',
      caste: 'praetorian',
      attrs: makeBaseAttrs('truekin', { str: 5, agi: 3, tou: 4, int: 2, wil: 2, ego: 1 }),
      mutations: [],
      defects: [],
      unstableGenome: 0,
      cybernetic: 'carbide_hand_bones',
      startingVillage: 'oakhaven',
    },
  },
  {
    id: 'artifex',
    title: 'Artifex',
    subtitle: 'True Kin · Bioscanner Laser Tinker',
    build: {
      name: 'Nadia the Artifex',
      playMode: 'classic',
      genotype: 'truekin',
      morphotype: 'standard',
      calling: 'tinker',
      caste: 'artifex',
      attrs: makeBaseAttrs('truekin', { str: 1, agi: 4, tou: 3, int: 5, wil: 2, ego: 2 }),
      mutations: [],
      defects: [],
      unstableGenome: 0,
      cybernetic: 'optical_bioscanner',
      startingVillage: 'spindle_bazaar',
    },
  },
  {
    id: 'apostle_static',
    title: 'Static Apostle',
    subtitle: 'Mutant Tinker · Volts & Force Bubble',
    build: {
      name: 'Orin Spark-Tongue',
      playMode: 'classic',
      genotype: 'mutant',
      morphotype: 'standard',
      calling: 'tinker',
      caste: 'artifex',
      attrs: makeBaseAttrs('mutant', { str: 2, agi: 3, tou: 3, int: 4, wil: 3, ego: 3 }),
      mutations: ['electrical_generation', 'force_bubble', 'regeneration'],
      defects: ['amphibious'],
      unstableGenome: 1,
      cybernetic: null,
      startingVillage: 'oakhaven',
    },
  },
];


// ============================================================================
// Tier 4: Procedural Sultan History, Shrines, Engraved Relics, & Quests
// ============================================================================
const SULTAN_FIRST = ['Resheph', 'Eshmun', 'Khepri', 'Ozymar', 'Tebah', 'Uzziel', 'Nergal', 'Saboth', 'Malkor', 'Vespera'];
const SULTAN_EPITHET = [
  'the Salt-Crowned',
  'of the Glass Kilns',
  'Who Spoke to Rust',
  'the Cinder Pilgrim',
  'of the Seven Cisterns',
  'the Marrow-Scribe',
  'Breaker of Spindles',
  'the Brine-Eyed',
];
const SULTAN_ERAS = ['First Salt Epoch', 'Age of Vitreous Bone', 'Kiln Regency', 'Sunken Dusk'];
const SULTAN_RELIC_NOUNS = ['Astrolabe', 'Censer', 'Signet', 'Chalice', 'Diadem', 'Reliquary', 'Prism', 'Scepter'];
const SULTAN_RELIC_MATS = ['Crysteel', 'Vitreous', 'Ochre-Brass', 'Bone-Inlaid', 'Obsidian', 'Gilded'];
const SULTAN_DEEDS_A = [
  'forged a water-pact beneath the drying aquifers',
  'shattered the obsidian bell atop the Spindle Mountains',
  'mapped the whispering tunnels under the Kiln Ruins',
  'fed the hungry with luminous spores from the eastern marshes',
  'crowned a mechanical jackal to judge disputes of salt',
  'sealed a plague-vault with seven layers of molten glass',
];
const SULTAN_DEEDS_B = [
  'wept salt for forty nights until the Brine Mere rose',
  'bartered half a dynasty for a single dram of living water',
  'carved laws of chrome and bone into the living cavern walls',
  'vanished into the lower strata seeking the chrome sleepers',
  'raised twin cisterns that still hum with Eater machinery',
  'taught the guild-keepers to read futures in rusted gears',
];
const SULTAN_CULT_FACTIONS: FactionId[] = ['cult_1', 'cult_2', 'cult_3'];
const SULTAN_EXTRA_FACTIONS: FactionId[] = ['merchants', 'robots', 'zealots', 'chrome_zealots', 'apes'];

/** Where the Deep Sump opens: wet low ground first, never a town, a landmark or a Sultan's site. */
const DEEP_SUMP_BIOMES: readonly OverworldBiome[] = ['fungal_marshes', 'brine_reef', 'salt_canyons', 'river'];

/**
 * Act III groundwork: the tile the Deep Sump would open on, or null. Pure (hash of the seed, no RNG, no
 * `nextId`). It refuses any tile whose ground has ever been cached at any depth, so the Sump is always
 * generated fresh on first entry and never written into a zone the pilgrim has seen; and the pilgrim's own
 * tile and those around it, so it never opens underfoot.
 */
export function pickDeepSumpTile(state: TobGameState): { x: number; y: number } | null {
  const placed = state.overworld.find((t) => t.landmarkId === 'deep_sump');
  if (placed) return { x: placed.x, y: placed.y };
  const seen = new Set<string>();
  const keys = [...Object.keys(state.zoneCache ?? {}), ...Object.keys((state as { zoneCacheCompressed?: object }).zoneCacheCompressed ?? {})];
  for (const k of keys) {
    const p = k.split(':');
    seen.add(`${p[0]},${p[1]}`);
  }
  const salt = hashSeed(`${state.seed || 'tob'}:deep-sump`);
  const free = state.overworld.filter(
    (t) =>
      t.biome !== 'settlement' &&
      !t.settlementId &&
      !t.landmarkId &&
      t.historicSiteSultanIdx === undefined &&
      !seen.has(`${t.x},${t.y}`) &&
      Math.max(Math.abs(t.x - state.owX), Math.abs(t.y - state.owY)) > 1
  );
  const wet = free.filter((t) => DEEP_SUMP_BIOMES.includes(t.originBiome ?? t.biome));
  const pool = wet.length > 0 ? wet : free;
  let best: OverworldTile | null = null;
  let bestH = Infinity;
  for (const t of pool) {
    const h = hashTile(t.x, t.y, salt);
    if (h < bestH) {
      bestH = h;
      best = t;
    }
  }
  return best ? { x: best.x, y: best.y } : null;
}

/**
 * Act III groundwork: puts the Deep Sump on the map (copy-on-write on `overworld`; call it on a mutable
 * state). Charting names it on screen; the ground itself is only built when the pilgrim first enters.
 * Returns whether it is on the map afterwards.
 */
export function chartDeepSump(state: TobGameState): boolean {
  const at = pickDeepSumpTile(state);
  if (!at) return false;
  const i = owIdxOf(at.x, at.y);
  const t = state.overworld[i];
  if (t.landmarkId === 'deep_sump') return true;
  state.overworld = state.overworld.slice();
  state.overworld[i] = { ...t, landmarkId: 'deep_sump', originBiome: t.originBiome ?? t.biome, name: 'The Deep Sump' };
  return true;
}

/**
 * Act III groundwork: lays the later deeds and the lease onto the run's Sultans, drawn from their own
 * stream (hashSeed(`${seed}:deeds`)), never the run's. A save without them, or drawn from older tables,
 * gains exactly what a fresh run of its seed would have.
 */
export function layerLaterDeeds(state: TobGameState): void {
  if (!Array.isArray(state.sultans) || state.sultans.length === 0) return;
  if (state.lease?.version === DEEDS_VERSION && state.sultans.every((s) => Array.isArray(s.laterDeeds))) return;
  const { deeds, lease } = drawLaterDeeds(state.sultans, { rngState: hashSeed(`${state.seed || 'tob'}:deeds`) });
  state.sultans = state.sultans.map((s) => ({ ...s, laterDeeds: deeds.get(s.index) ?? [] }));
  state.lease = lease;
}

function generateSultanHistory(rng: { rngState: number }): SultanRecord[] {
  const usedNames = new Set<string>();
  const list: SultanRecord[] = [];
  for (let i = 0; i < 4; i++) {
    let name = pickOne(rng, SULTAN_FIRST);
    while (usedNames.has(name)) name = pickOne(rng, SULTAN_FIRST);
    usedNames.add(name);
    const epithet = pickOne(rng, SULTAN_EPITHET);
    const faction =
      i < SULTAN_CULT_FACTIONS.length
        ? SULTAN_CULT_FACTIONS[i]
        : pickOne(rng, SULTAN_EXTRA_FACTIONS);
    const relicName = `${pickOne(rng, SULTAN_RELIC_MATS)} ${pickOne(rng, SULTAN_RELIC_NOUNS)} of ${name}`;
    const deed1 = `In the ${SULTAN_ERAS[i]}, ${name} ${epithet} ${pickOne(rng, SULTAN_DEEDS_A)}.`;
    const deed2 = `Chronicles record that ${name} ${pickOne(rng, SULTAN_DEEDS_B)}.`;
    list.push({
      index: i,
      name,
      epithet,
      era: SULTAN_ERAS[i],
      faction,
      relicName,
      deeds: [deed1, deed2],
    });
  }
  return enrichSultanRecords(list, rng);
}

/**
 * Whether a stray stratum floor may hold this Sultan's relic. A Sultan with a tomb keeps the relic there
 * (the main quest, the errand and relic contracts all send you for it), and no relic is ever made twice.
 */
export function isFloorRelicFree(state: TobGameState, sultan: SultanRecord | undefined): boolean {
  return Boolean(sultan) && !sultan!.historicSiteCoords && !(state.relicsMinted ?? []).includes(sultan!.index);
}

function createSultanRelic(
  state: TobGameState,
  sultan: SultanRecord,
  x: number,
  y: number
): TobItem {
  if (!(state.relicsMinted ?? []).includes(sultan.index)) state.relicsMinted = [...(state.relicsMinted ?? []), sultan.index];
  return {
    id: `item-${state.nextId++}`,
    name: sultan.relicName,
    kind: 'relic',
    glyph: '*',
    color: '#facc15',
    valueDrams: 95,
    description: `Engraved artifact of ${sultan.name} ${sultan.epithet}. ${sultan.deeds[0]}`,
    sultanIdx: sultan.index,
    loreText: sultan.deeds[0],
    x,
    y,
  };
}

function createCodexItem(state: TobGameState, x?: number, y?: number): TobItem {
  const c = generateProceduralCodex(() => nextRand(state), state.sultans || [], state.depth);
  return {
    id: `codex-${state.nextId++}`,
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
    x,
    y,
  };
}

/** A Sultan's secrets as this run tells them (the tomb secret knows how deep the tomb lies). */
export function getSultanSecretsIn(state: TobGameState, sultan: SultanRecord): SultanSecret[] {
  return getSultanSecrets(sultan, {
    tombDepth: sultan.historicSiteCoords ? getSultanTombDepth(state, sultan.index) : undefined,
    sultans: state.sultans,
    runSalt: getSecretSalt(state.seed),
  });
}

function revealHistoricSiteForSultan(state: TobGameState, sultanIdx: number): boolean {
  const sultan = state.sultans?.[sultanIdx];
  if (!sultan?.historicSiteCoords || !sultan.historicSiteName) return false;
  const idx = owIdxOf(sultan.historicSiteCoords.x, sultan.historicSiteCoords.y);
  const owTile = state.overworld[idx];
  if (!owTile) return false;
  if (owTile.historicSiteRevealed) return false;
  // Copy on write: cloneForMutation shares the overworld with the previous state.
  state.overworld = state.overworld.slice();
  state.overworld[idx] = { ...owTile, historicSiteRevealed: true, glyph: 'Ω', color: '#facc15' };
  pushLog(
    state,
    `Historic Site charted on your Overworld map: ${sultan.historicSiteName} (Ω at ${sultan.historicSiteCoords.x}, ${sultan.historicSiteCoords.y})!`,
    'system'
  );
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'SITE CHARTED: Ω', color: '#fde047' });
  return true;
}

function inspectShrine(state: TobGameState, tile: TileCell): void {
  const sultans = state.sultans || [];
  if (sultans.length === 0) return;
  const sIdx = (tile.shrineSultanIdx ?? 0) % sultans.length;
  const sultan = sultans[sIdx];
  const loreKey0 = `sultan-${sIdx}-0`;
  const loreKey1 = `sultan-${sIdx}-1`;
  const alreadyHas0 = state.discoveredLoreIds.includes(loreKey0);
  const loreKey = alreadyHas0 ? loreKey1 : loreKey0;
  const deedText = alreadyHas0 ? sultan.deeds[1] : sultan.deeds[0];

  if (tile.shrineInspected) {
    pushLog(state, `Shrine of ${sultan.name} ${sultan.epithet}: "${deedText}"`, 'system');
    revealHistoricSiteForSultan(state, sIdx);
    return;
  }

  tile.shrineInspected = true;
  state.shrinesInspected = (state.shrinesInspected ?? 0) + 1;
  if (!state.discoveredLoreIds.includes(loreKey)) {
    state.discoveredLoreIds = [...state.discoveredLoreIds, loreKey];
  }
  state.player.xp += 25;
  state.factionRep[sultan.faction] = (state.factionRep[sultan.faction] ?? 0) + 50;

  pushLog(
    state,
    `You read the Shrine of ${sultan.name} ${sultan.epithet}: "${deedText}" (+25 XP, +50 ${getFactionDisplayName(sultan.faction, state.sultans)} rep)`,
    'mutation'
  );
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: '+25 XP LORE', color: '#fde047' });
  revealHistoricSiteForSultan(state, sIdx);
  state.pendingAudio.push('mutation');
  checkQuestProgress(state);
}

/** Pays a quest out and returns it closed. The caller stores it. */
function completeQuest(state: TobGameState, q: TobQuest): TobQuest {
  let rep = q.rewardRep ?? 50;
  let drams = q.rewardDrams;
  if (q.sparedBonus && q.spared) {
    const bonus = q.sparedBonus * q.spared;
    drams += bonus;
    pushLog(state, `${q.giver} counts the ones you brought round alive: +${bonus} drams.`, 'water');
  }
  if (q.kind === 'deliver' && q.parcelOpened && (PARCEL_CONTENTS[q.itemName ?? '']?.noticed ?? true)) {
    drams = Math.floor(drams / 2);
    rep = -CONTRACT_ABANDON_REP;
    pushLog(state, `${q.toName ?? 'The recipient'} turns the ${q.itemName} over and sees it has been opened. Half pay, and the Guild hears of it.`, 'damage');
  }
  q = { ...q, rewardDrams: drams, rewardRep: rep };
  getPilotBody(state).waterDrams += q.rewardDrams;
  state.player.xp += q.rewardXp;
  state.factionRep.merchants = (state.factionRep.merchants ?? 0) + rep;
  pushLog(state, `QUEST COMPLETE: ${q.title}! Reward: +${q.rewardDrams} drams, +${q.rewardXp} XP, ${rep >= 0 ? '+' : ''}${rep} Water Guild rep.`, 'crit');
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'QUEST COMPLETE!', color: '#4ade80' });
  state.pendingAudio.push('mutation');
  return { ...q, progress: q.targetCount, completed: true };
}

/** Unlocks the Fourth Sultan's override name during Act II if not yet known. */
function unlockFourthName(state: TobGameState, sourceLine: string, path: FourthNamePath): void {
  if (state.fourthNameKnown) return;
  const act2 = state.quests?.find((q) => q.kind === 'act2' && !q.completed);
  if (!act2 || act2.progress !== ACT2_STEP.NAME) return;
  state.fourthNameKnown = true;
  state.fourthNamePath = path;
  pushLog(state, sourceLine, 'mutation');
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'FOURTH NAME KNOWN', color: '#fde047' });
}

/** Where an identified Fourth-Reign Slate reads: beside (or on) a Sultan Shrine or a Becoming Nook. */
export function isSlateReadingSpot(state: TobGameState): boolean {
  if (state.viewMode !== 'local') return false;
  const { x, y } = state.player;
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      if (!inBounds(x + dx, y + dy)) continue;
      const t = state.tiles[idxOf(x + dx, y + dy)];
      if (t?.kind === 'shrine' || t?.isBecomingNook) return true;
    }
  return false;
}

/** The slate path to the Fourth Name: identified (by Examine) and brought to a shrine or Nook. */
function decodeSlateNearby(state: TobGameState): void {
  if (state.fourthNameKnown) return;
  const slate = state.player.inventory.find((i) => i.id === 'act2-fourth-slate');
  if (!slate || slate.unidentified) return;
  if (isSlateReadingSpot(state)) {
    unlockFourthName(state, 'In a Sultan’s presence the Fourth-Reign Slate wakes: its cipher unfolds, and the Fourth Sultan’s name is yours!', 'slate');
  } else if (canReadSlateHere(state)) {
    // Quirk batch 7: a sharp enough mind, or chrome that reads glyphs, needs no Sultan to wake it.
    unlockFourthName(state, 'You need no Sultan to wake it: row by row you walk the cipher yourself, and the Fourth Sultan’s name is yours!', 'slate');
  }
}

/** Quirk batch 7: Intelligence 24, or a coprocessor or bioscanner, reads the slate anywhere. Render-safe. */
export function canReadSlateHere(state: TobGameState): boolean {
  return canDecodeSlateAnywhere(getActorEffectiveInt(state.player), getPilgrimImplants(state.player));
}

function getPilgrimImplants(p: TobActor): CyberneticId[] {
  return [...new Set([...(p.installedCybernetics ?? []), ...(p.cybernetic ? [p.cybernetic] : [])])];
}

/** Quirk batch 7: the body a stranger sees: the host's while dominating. */
function getPilgrimBodyLike(state: TobGameState): BodyLike {
  const p = state.player;
  return {
    mutations: p.mutations ?? [],
    implants: getPilgrimImplants(p),
    disguised: (p.bodyParts ?? []).some((bp) => !bp.severed && Boolean(bp.equipped?.disguiseFaction)),
    trueKin: p.genotype === 'truekin',
  };
}

/** What strangers see of the pilgrim's body. Render-safe. */
export function getPilgrimMarks(state: TobGameState): BodyMark[] {
  return getVisibleMarks(getPilgrimBodyLike(state));
}

/** How a faction's standing bends for the body in front of them, where they choose how to deal with you. Render-safe. */
export function getBodyStandingWith(state: TobGameState, faction: FactionId): number {
  const body = getPilgrimBodyLike(state);
  return getBodyStanding(faction, getVisibleMarks(body), body.trueKin);
}

function withBodyStanding(state: TobGameState, rep: Record<FactionId, number>): Record<FactionId, number> {
  const out = { ...rep };
  for (const f of ['chrome_zealots', 'robots'] as FactionId[]) out[f] = (out[f] ?? 0) + getBodyStandingWith(state, f);
  return out;
}

/** A remark on the pilgrim's body from this speaker, or null. Render-safe (a hash, never the RNG). */
export function getBodyRemarkFor(state: TobGameState, npc: TobActor): string | null {
  if (npc.isFollower || npc.isBoss || npc.provoked) return null;
  if (npc.faction === 'zealots' && state.sump?.verdict === 'usurp') return ZEALOT_SIGNATORY_LINE;
  const body = getPilgrimBodyLike(state);
  return getBodyRemark(state.seed, npc, getVisibleMarks(body), body.trueKin);
}

/** A mental mutation that hears thoughts (beguiling, domination, sunder mind, clairvoyance, mental mirror). */
export function pilgrimReadsMinds(state: TobGameState): boolean {
  return readsMinds(state.player.mutations ?? []);
}

/** Anyone with a mind to read or a temper to cool: not a beast, insect, machine, hive or ooze. */
function hasTalkingMind(npc: TobActor): boolean {
  return !POCKETLESS.has(npc.faction) && npc.faction !== 'oozes' && !npc.isBoss && !npc.isGuardian && !npc.isFollower;
}

/**
 * Quirk batch 7: someone who turned on the pilgrim over a quarrel, not by nature, may be talked down,
 * once, before blood is drawn. A bump opens the card instead of a blow. Render-safe.
 */
export function canTalkDown(state: TobGameState, npc: TobActor): boolean {
  if (!npc.provoked || npc.talkDownTried || npc.hp < npc.maxHp || !hasTalkingMind(npc) || npc.isDormantBody) return false;
  const calm = { ...npc, provoked: false, grudgeId: undefined };
  return !areActorsHostile(state.player, calm, buildEffectiveFactionRep(state.factionRep, state.player, state.sultans));
}

/** Ego against their Willpower, and the levels between you. Render-safe. */
export function getTalkDownOdds(state: TobGameState, npc: TobActor): number {
  return getTalkDownChance(getActorEffectiveEgo(state.player), getActorEffectiveWil(npc), state.player.level, npc.level ?? 1);
}

export function performTalkDown(prev: TobGameState, npcId: string): TobGameState {
  const before = prev.enemies.find((e) => e.id === npcId);
  if (prev.gameOver || !before || !canTalkDown(prev, before)) return prev;
  const state = cloneForMutation(prev);
  const npc = state.enemies.find((e) => e.id === npcId)!;
  const odds = getTalkDownOdds(state, npc);
  const pct = Math.round(odds * 100);
  npc.talkDownTried = true;
  if (nextRand(state) < odds) {
    npc.provoked = false;
    npc.aiState = 'idle';
    npc.lastSeenPlayer = null;
    if (state.lockedTargetId === npc.id) state.lockedTargetId = null;
    pushLog(state, `You hold ${npc.name}’s eye and talk them down (Ego, ${pct}%). "...Fine. Keep your hands where I can see them."`, 'water');
    state.recentPopups.push({ x: npc.x, y: npc.y, text: 'TALKED DOWN', color: '#fde68a' });
  } else {
    state.activeTalkNpcId = null;
    pushLog(state, `${npc.name} will not hear a word of it (Ego, ${pct}%).`, 'damage');
    state.recentPopups.push({ x: npc.x, y: npc.y, text: 'UNMOVED', color: '#f87171' });
  }
  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}

/**
 * Quirk batch 7: a telepath may reach into anyone with a mind for the Fourth Name, once each, while Act II
 * asks for it. 'Not now' hides the choice. Render-safe.
 */
export function getMindPullRefusal(state: TobGameState, npc: TobActor): string | null {
  const act2 = state.quests?.find((q) => q.kind === 'act2' && !q.completed);
  if (!act2 || act2.progress !== ACT2_STEP.NAME || state.fourthNameKnown) return 'Not now';
  if (!pilgrimReadsMinds(state) || !hasTalkingMind(npc) || isHostileToPlayer(state, npc)) return 'Not now';
  if (npc.mindPulled) return 'Their mind is shut to you';
  return null;
}

/** Your Willpower against theirs. Render-safe. */
export function getMindPullOdds(state: TobGameState, npc: TobActor): number {
  return getMindPullChance(getActorEffectiveWil(state.player), getActorEffectiveWil(npc), state.player.level, npc.level ?? 1);
}

export function performPullFourthName(prev: TobGameState, npcId: string): TobGameState {
  const before = prev.enemies.find((e) => e.id === npcId);
  if (prev.gameOver || !before) return prev;
  const refusal = getMindPullRefusal(prev, before);
  if (refusal) {
    if (refusal === 'Not now') return prev;
    const s = cloneForMutation(prev);
    pushLog(s, `${before.name}: ${refusal.toLowerCase()}.`, 'info');
    return s;
  }
  const state = cloneForMutation(prev);
  const npc = state.enemies.find((e) => e.id === npcId)!;
  const odds = getMindPullOdds(state, npc);
  const pct = Math.round(odds * 100);
  npc.mindPulled = true;
  if (nextRand(state) < odds) {
    unlockFourthName(state, `You slip past ${npc.name}’s words into the quiet behind them (Will, ${pct}%). The Fourth Sultan’s name is lying there, unguarded, and now it is yours!`, 'pulled');
    state.pendingAudio.push('mutation');
  } else {
    state.factionRep.zealots = (state.factionRep.zealots ?? 0) - FOURTH_NAME_PRICE.zealotRep;
    provokeActor(state, npc);
    pushLog(
      state,
      `${npc.name} feels you in their head and wrenches free (Will, ${pct}%). They turn on you, and somewhere the Zealots of the Spire hear of a mind forced (-${FOURTH_NAME_PRICE.zealotRep} Zealot rep).`,
      'damage'
    );
    state.recentPopups.push({ x: npc.x, y: npc.y, text: 'MIND SHUT', color: '#f87171' });
  }
  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}

// ============================================================================
// Act III: the Aquifer's Reply (Weir slice). Words and numbers live in tobSump.
// ============================================================================

export function getAct3Quest(state: TobGameState): TobQuest | undefined {
  return state.quests?.find((q) => q.kind === 'act3' && !q.completed);
}

/** The run ended Act II by the Flood: the Sump, the Spillway and the verdict have their drowned forms. Render-safe. */
export function isFloodRun(state: TobGameState): boolean {
  return state.pylonEnding === 'flood';
}

/**
 * Under the anathema, with the Guild's standing below SHUN_GUILD_REP, the towns give no work and mend nothing.
 * They still trade. The verdict ends it. Render-safe.
 */
export function isShunnedByTowns(state: TobGameState): boolean {
  return Boolean(state.sump?.anathema || state.fugitive) && !state.sump?.verdict && (state.factionRep.merchants ?? 0) < SHUN_GUILD_REP;
}

/** The Flood's reckoning, once, with the drowned scout's news. The Guild cools but never turns hostile by it. */
function declareAnathema(state: TobGameState): void {
  if (!state.sump || state.sump.anathema) return;
  patchSump(state, { anathema: true });
  const guild = state.factionRep.merchants ?? 0;
  const cooled = getAnathemaGuildRep(guild);
  state.factionRep.zealots = (state.factionRep.zealots ?? 0) - ANATHEMA_ZEALOT_REP;
  state.factionRep.merchants = cooled;
  pushLog(state, `${ANATHEMA_WORDS} (-${ANATHEMA_ZEALOT_REP} Kiln Zealots, -${guild - cooled} Water Guild.)`, 'damage');
}

/** The Fugitive, until the console has their verdict: listed as an error, hunted by the ledger's machines. Render-safe. */
export function isEvicted(state: TobGameState): boolean {
  return Boolean(state.fugitive) && !state.sump?.verdict;
}

/** The item bound beside the pilgrim, whichever body they are in. */
function findBoundPart(state: TobGameState): BodyPart | undefined {
  return getPilotBody(state).bodyParts.find((bp) => bp.equipped?.bound);
}

/** Every turn: the machines' standing stays where the ledger puts it, and under Usurp those here take orders. */
function keepLedgerTerms(state: TobGameState): void {
  if (!state.fugitive) return;
  if (isEvicted(state)) {
    if (state.factionRep.robots > EVICTED_ROBOT_CAP) state.factionRep.robots = EVICTED_ROBOT_CAP;
    return;
  }
  if (state.sump?.verdict !== 'usurp') return;
  if (state.factionRep.robots < USURP_ROBOT_REP) state.factionRep.robots = USURP_ROBOT_REP;
  for (const e of state.enemies) {
    if (e.faction !== 'robots' || e.ledgerSworn || e.isBoss || e.isGuardian || e.isFollower) continue;
    // What it held against the old number is struck from the record.
    e.ledgerSworn = true;
    e.provoked = false;
    e.purge = undefined;
    e.holds = undefined;
    e.feud = undefined;
    e.aiState = 'idle';
    e.lastSeenPlayer = null;
  }
}

/** Why a machine cannot be ordered to follow; null when it can; 'Not now' hides the choice. Render-safe. */
export function getMachineOrderRefusal(state: TobGameState, npc: TobActor): string | null {
  if (state.sump?.verdict !== 'usurp' || npc.faction !== 'robots' || npc.isFollower || npc.isBoss || npc.isGuardian || npc.isMerchant) return 'Not now';
  if (isHostileToPlayer(state, npc)) return 'Not now';
  if (npc.aiRole === 'turret' || npc.animated?.rooted) return 'It is bolted where it stands';
  return null;
}

/** Usurp's machine authority: the order is simply obeyed. No ritual, no contest, no standing spent. One action. */
export function performOrderMachine(prev: TobGameState, npcId: string): TobGameState {
  const before = prev.enemies.find((e) => e.id === npcId);
  if (prev.gameOver || !before || getMachineOrderRefusal(prev, before) !== null) return prev;
  const state = cloneForMutation(prev);
  const npc = state.enemies.find((e) => e.id === npcId)!;
  noteQuarrySpared(state, npc);
  npc.isFollower = true;
  npc.faction = 'player';
  npc.ledgerSworn = undefined;
  state.activeTalkNpcId = null;
  state.activeTradeNpcId = null;
  pushLog(state, `“SIGNATORY RECOGNISED.” ${npc.name} falls in behind you.`, 'water');
  state.recentPopups.push({ x: npc.x, y: npc.y, text: 'UNDER ORDERS', color: '#fde047' });
  state.pendingAudio.push('mutation');
  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}

/** A telepath's way to the Null Name through the Ledger-Bailiff. 'Not now' hides the choice. Render-safe. */
export function getBailiffPullRefusal(state: TobGameState, npc: TobActor): string | null {
  if (npc.name !== BAILIFF_NAME || !getAct3Quest(state) || state.sump?.nameKnown || !state.lease) return 'Not now';
  if (!pilgrimReadsMinds(state) || !hasTalkingMind(npc) || isHostileToPlayer(state, npc)) return 'Not now';
  return npc.mindPulled ? 'Their mind is shut to you' : null;
}

export function performPullCounterSignatory(prev: TobGameState, npcId: string): TobGameState {
  const before = prev.enemies.find((e) => e.id === npcId);
  if (prev.gameOver || !before || getBailiffPullRefusal(prev, before) !== null) return prev;
  const state = cloneForMutation(prev);
  const npc = state.enemies.find((e) => e.id === npcId)!;
  const odds = getMindPullOdds(state, npc);
  const pct = Math.round(odds * 100);
  npc.mindPulled = true;
  if (nextRand(state) < odds) {
    patchSump(state, { nameKnown: true, namePath: 'pulled' });
    pushLog(state, `The bailiff has read the folio so often it reads itself (Will, ${pct}%). The Fourth Sultan leased the basin from ${getCounterSignatory(state.lease!)}. Speak it at the Sump’s lease-stone.`, 'mutation');
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'COUNTER-SIGNATORY', color: '#fde047' });
    state.pendingAudio.push('mutation');
  } else {
    provokeActor(state, npc);
    pushLog(state, `${npc.name} feels a hand among their papers (Will, ${pct}%), and there is a form for this too. They draw.`, 'damage');
    state.recentPopups.push({ x: npc.x, y: npc.y, text: 'MIND SHUT', color: '#f87171' });
  }
  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}

function patchSump(state: TobGameState, change: Partial<SumpState>): SumpState {
  state.sump = { ...(state.sump ?? { chimeAt: state.turn }), ...change };
  return state.sump;
}

/** The pilgrim stands on the Deep Sump's surface ground. */
export function isInDeepSump(state: TobGameState): boolean {
  return state.viewMode === 'local' && state.depth === 0 && state.overworld[owIdxOf(state.owX, state.owY)]?.landmarkId === 'deep_sump';
}

/** A Sump layout point on the live map (the collar is drawn on the 40x25 frame and set in the middle). */
function sumpAt(p: { x: number; y: number }): { x: number; y: number } {
  const { ox, oy } = getSetPieceFrame();
  return { x: p.x + ox, y: p.y + oy };
}

function inSumpRect(x: number, y: number, r: { x0: number; y0: number; x1: number; y1: number }): boolean {
  const { ox, oy } = getSetPieceFrame();
  return x - ox > r.x0 && x - ox < r.x1 && y - oy > r.y0 && y - oy < r.y1;
}

/** Lease fragments the pilgrim has heard, and whether their mind reads ciphers (the slate's thresholds). */
export function getLeaseFragmentCount(state: TobGameState): number {
  return getKnownLeaseFragments(state.sultans ?? [], state.discoveredLoreIds ?? []).length;
}

/** The seals as the journal tells them. Render-safe. */
export function getSumpSeals(state: TobGameState): SumpSeals {
  const s = state.sump;
  return {
    plugOpen: Boolean(s?.plugOpen),
    nameKnown: Boolean(s?.nameKnown),
    drained: Boolean(s?.drained),
    gateOpen: Boolean(s?.gateOpen),
    fragments: getLeaseFragmentCount(state),
    flood: isFloodRun(state),
    evicted: Boolean(state.fugitive),
  };
}

/** The Counter-Signatory, once the pilgrim knows them; null before. Render-safe. */
export function getKnownCounterSignatory(state: TobGameState): string | null {
  return state.sump?.nameKnown && state.lease ? getCounterSignatory(state.lease) : null;
}

/** The chime, the quest, the audit on arrival, the name and the seals. Runs with every quest check. */
function advanceAct3(state: TobGameState): void {
  keepLedgerTerms(state);
  if (!state.sump) return;
  if (!state.sump.charted && state.turn >= state.sump.chimeAt) {
    // No free ground (every tile walked): the chime waits for the map to change, which it will not; never fires.
    if (!chartDeepSump(state)) return;
    const t = state.overworld.find((o) => o.landmarkId === 'deep_sump')!;
    patchSump(state, { charted: true });
    state.quests = [
      ...state.quests,
      {
        id: ACT3_QUEST_ID,
        title: ACT3_QUEST_TITLE,
        giver: isFloodRun(state) ? FLOOD_ACT3_WORDS.giver : state.fugitive ? BREACH_ACT3_WORDS.giver : 'the chime',
        description: describeAct3Step(ACT3_STEP.REACH, getSumpSeals(state)),
        kind: 'act3',
        placeX: t.x,
        placeY: t.y,
        placeDepth: 0,
        targetCount: ACT3_STEP.DONE,
        progress: ACT3_STEP.REACH,
        rewardDrams: 0,
        rewardXp: 800,
        completed: false,
      },
    ];
    const words = isFloodRun(state) ? FLOOD_ACT3_WORDS : state.fugitive ? BREACH_ACT3_WORDS : ACT3_WORDS;
    pushLog(state, words.chime, 'crit');
    pushLog(state, words.start, 'water');
    if (isFloodRun(state)) declareAnathema(state);
    pushLog(state, `Act III begun: ${ACT3_QUEST_TITLE}. The Deep Sump is charted at (${t.x}, ${t.y}) (J for your journal).`, 'loot');
    state.pendingAudio.push('mutation');
  }
  if (state.fugitive && state.sump.verdict && isInDeepSump(state) && state.enemies.some((e) => (e.auditTruce || e.purge) && e.hp > 0)) {
    state.enemies = state.enemies.filter((e) => !e.auditTruce && !e.purge);
    pushLog(
      state,
      state.sump.verdict === 'usurp'
        ? 'The cordon’s drones dip their lenses as you pass. The bailiff has put in for a transfer, and gone.'
        : 'The cordon is gone. There is a neat square of flattened ground where the bailiff’s desk stood, and a receipt under a stone.',
      'info'
    );
  }
  if (state.sump.verdict === 'shatter' && isInDeepSump(state) && state.enemies.some((e) => e.auditTruce && e.hp > 0)) {
    // The audit's charter is slag: the band packs up and goes (after Act III is closed, too).
    state.enemies = state.enemies.filter((e) => !e.auditTruce);
    pushLog(state, 'The audit’s camp is struck: flags down, desk folded, and the Templars gone up the road with their ledger’s ashes.', 'info');
  }
  const q = getAct3Quest(state);
  if (!q) return;
  const here = isInDeepSump(state);
  if (here) placeSumpAudit(state);
  resolveCounterSignatory(state);
  if (here) {
    const { x, y } = state.player;
    const insideCollar = inSumpRect(x, y, SUMP_LAYOUT.collar);
    const plugGone = !state.tiles.some((t) => t.feature === 'bio_plug');
    if (isFloodRun(state)) {
      if (!state.sump.plugOpen) openFloodThroat(state);
    } else if (!state.sump.plugOpen && (plugGone || insideCollar)) {
      patchSump(state, { plugOpen: true });
      if (plugGone) pushLog(state, 'The Sump’s throat is clear: what was left of the Bio-Plug sloughs away into the dark.', 'loot');
    }
    const gateGone = !state.tiles.some((t) => t.feature === 'pressure_gate');
    if (!state.sump.gateOpen && (gateGone || inSumpRect(x, y, SUMP_LAYOUT.gateRoom))) {
      patchSump(state, { gateOpen: true });
      if (!gateGone) pushLog(state, 'You are past the Pressure Gate without ever turning its valve.', 'loot');
    }
    // An audit is one body: strike one auditor and the band answers as one.
    if (state.enemies.some((e) => e.auditTruce && e.provoked)) {
      for (const e of state.enemies) if (e.auditTruce && !e.provoked) provokeActor(state, e);
    }
  }
  const sumpKind = state.viewMode === 'local' ? getSumpStratumHere(state) : null;
  if (sumpKind) advanceSumpStrata(state, sumpKind);
  let progress = q.progress;
  if (progress === ACT3_STEP.REACH && here) {
    progress = ACT3_STEP.SEALS;
    pushLog(state, isFloodRun(state) ? FLOOD_ACT3_WORDS.seals : state.fugitive ? BREACH_ACT3_WORDS.seals : ACT3_WORDS.seals, 'water');
  }
  const seals = getSumpSeals(state);
  if (progress === ACT3_STEP.SEALS && seals.plugOpen && seals.drained && seals.gateOpen) {
    progress = ACT3_STEP.DESCEND;
    state.player.xp += 400;
    pushLog(state, 'The collar is open: throat clear, shaft drained, gate behind you (+400 XP).', 'crit');
    state.pendingAudio.push('mutation');
    settleLevelUps(state);
  }
  if (progress === ACT3_STEP.DESCEND && sumpKind === 'sanctum') {
    progress = ACT3_STEP.SANCTUM;
    pushLog(state, 'The sanctum of the Cistern-Mind: a great oval floor ringed in chrome, sluice-channels across it, and on the far rim a console that still glows.', 'water');
  }
  if (progress === ACT3_STEP.SANCTUM && state.sump.mindSilenced) {
    progress = ACT3_STEP.VERDICT;
    state.player.xp += 300;
    settleLevelUps(state);
  }
  if (progress !== q.progress || q.description !== describeAct3Step(progress, seals)) {
    updateQuest(state, q.id, { progress, description: describeAct3Step(progress, seals) });
  }
}

// ============================================================================
// Act III, step 3: the strata under the Sump (plans, hazards and numbers in tobSump)
// ============================================================================

/** Which Sump stratum this state's map is, or null. Read at generation too, so it asks no view mode. */
export function getSumpStratumHere(state: TobGameState): SumpStratum | null {
  if (state.depth < 1) return null;
  if (state.overworld?.[owIdxOf(state.owX, state.owY)]?.landmarkId !== 'deep_sump') return null;
  return SUMP_STRATA[state.depth] ?? null;
}

/** The depth creatures are drawn for: deeper under the Sump, the stratum itself everywhere else. */
function getSpawnDepth(state: TobGameState): number {
  return getSumpStratumHere(state) ? state.depth + SUMP_DEPTH_OFFSET : state.depth;
}

/** Lays a Sump stratum down from its plan. The Governor's room is left out of the spawn floor (it is sealed). */
function buildSumpStratum(
  tiles: TileCell[],
  depth: number,
  biome: OverworldBiome,
  kind: SumpStratum
): { spawn: { x: number; y: number }; stairsDown: { x: number; y: number }; stairsUp: { x: number; y: number }; floorCoords: Array<{ x: number; y: number }> } {
  const plan = getSumpPlan(kind);
  const materials = new Map<number, WallMaterial>();
  const gov = findInPlan(plan, 'G');
  const floors: Array<{ x: number; y: number }> = [];
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const ch = plan[y][x];
      const i = idxOf(x, y);
      const cell: TileCell = { kind: 'floor', liquid: null, glyphVariant: (x * 7 + y * 3) % 4 };
      if (ch === '#' || ch === 'C') {
        cell.kind = 'wall';
        materials.set(i, ch === 'C' ? 'chrome' : 'stone');
      } else if (ch === 'P') cell.kind = 'pillar';
      else if (ch === '~') cell.liquid = { kind: 'water', drams: 12 };
      else if (ch === ',') cell.liquid = { kind: 'brackish_water', drams: 12 };
      else if (ch === '^') cell.feature = 'heat_vent';
      else if (ch === '*') cell.feature = 'rust_vent';
      else if (ch === 'S') cell.sluice = true;
      else if (ch === 'G') {
        cell.kind = 'furniture';
        cell.feature = 'manifold_governor';
      } else if (ch === 'K') {
        cell.kind = 'furniture';
        cell.feature = 'verdict_console';
      } else if (ch === 'V') cell.kind = 'vault_door';
      else if (ch === '<') cell.kind = 'stairs_up';
      else if (ch === '>') cell.kind = 'stairs_down';
      tiles[i] = cell;
      const inGovernorRoom = gov && Math.abs(x - gov.x) <= 2 && Math.abs(y - gov.y) <= 2;
      if (cell.kind === 'floor' && !cell.feature && !inGovernorRoom) floors.push({ x, y });
    }
  }
  assignWallMaterials(tiles, depth, biome);
  for (const [i, m] of materials) tiles[i].material = m;
  const up = findInPlan(plan, '<')!;
  const down = findInPlan(plan, '>') ?? findInPlan(plan, 'M')!;
  return { spawn: { x: up.x + 1, y: up.y }, stairsDown: { ...down }, stairsUp: { ...up }, floorCoords: floors };
}

/** What each Sump stratum holds beyond its creatures: the Governor's cache, and the Cistern-Mind. */
function furnishSumpStratum(state: TobGameState, kind: SumpStratum, occupied: Set<number>): void {
  const plan = getSumpPlan(kind);
  if (kind === 'manifold') {
    // The Governor's room is sealed: whatever wandered into it at generation was never there.
    const g = findInPlan(plan, 'G')!;
    state.enemies = state.enemies.filter((e) => e.isFollower || Math.max(Math.abs(e.x - g.x), Math.abs(e.y - g.y)) > 2);
    const tpl = pickWeightedItemTemplate(state, { depth: getSpawnDepth(state), biome: 'fungal_marshes', mode: 'cache' });
    if (tpl) {
      const it = createItemFromTemplate(state, tpl, g.x, g.y + 1);
      it.unidentified = false;
      state.groundItems.push(it);
    }
  }
  if (kind === 'sanctum') {
    // Only the Mind keeps the sanctum; it waits on the rim before its console.
    state.enemies = state.enemies.filter((e) => e.isFollower);
    if (!state.sump?.mindSilenced) {
      const m = findInPlan(plan, 'M')!;
      occupied.add(idxOf(m.x, m.y));
      state.enemies.push(spawnCisternMind(state, m.x, m.y));
    }
  }
}

function spawnCisternMind(state: TobGameState, x: number, y: number): TobActor {
  return {
    id: `mind-${state.nextId++}`,
    name: CISTERN_MIND_NAME,
    isPlayer: false,
    isFollower: false,
    isBoss: true,
    bossId: 'cistern_mind',
    aiRole: 'melee',
    faction: 'robots',
    mutations: [],
    cybernetic: null,
    abilities: [],
    bodyParts: buildBodyParts(false),
    x,
    y,
    hp: MIND_STATS.hp,
    maxHp: MIND_STATS.hp,
    attrs: { str: 26, agi: 18, tou: 26, int: 24, wil: 24, ego: 22 },
    baseAV: MIND_STATS.av,
    baseDV: MIND_STATS.dv,
    quickness: 100,
    energy: 0,
    level: MIND_STATS.level,
    xp: 0,
    xpReward: MIND_STATS.xpReward,
    glyph: 'Ψ',
    color: '#67e8f9',
    naturalWeapon: { name: 'sluice-arms', diceCount: 3, diceSides: 6, basePV: 14, maxPV: 20 },
    inventory: [],
    waterDrams: 0,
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
}

/** Per turn under the Sump: the vents breathe heat, the rust vents breathe mist, and the sanctum's sluices turn. */
function tickSumpHazards(state: TobGameState): void {
  if (state.viewMode !== 'local') return;
  const kind = getSumpStratumHere(state);
  if (!kind || state.sump?.verdict) return;
  const broken = Boolean(state.sump?.governorBroken);
  for (const t of state.tiles) if ((t.mistTurns ?? 0) > 0) t.mistTurns = (t.mistTurns ?? 1) - 1;
  const living = [state.player, ...state.enemies].filter((a) => a.hp > 0);
  const actorAt = (i: number) => living.find((a) => idxOf(a.x, a.y) === i);
  if (kind !== 'spillway') {
    const vent = isVentTurn(state.turn, broken);
    const warn = !broken && (state.turn + 1) % VENT_PERIOD === 0;
    const mist = isMistTurn(state.turn, broken);
    let warned = false;
    let scalded = false;
    for (let i = 0; i < state.tiles.length; i++) {
      const f = state.tiles[i].feature;
      if (f !== 'heat_vent' && f !== 'rust_vent') continue;
      const vx = i % MAP_W;
      const vy = Math.floor(i / MAP_W);
      if (f === 'heat_vent' && (vent || warn)) {
        for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const tx = vx + dx;
          const ty = vy + dy;
          if (!inBounds(tx, ty)) continue;
          const a = actorAt(idxOf(tx, ty));
          if (!a) continue;
          if (warn && a.isPlayer && !warned) {
            warned = true;
            pushLog(state, 'The vent beside you shudders: it breathes next turn. Step off it and its four neighbours.', 'damage');
          }
          // Bosses keep their own heat (no ground hazard touches them).
          if (vent && !a.isBoss) {
            a.temp = Math.min(BODY_TEMP_MAX, a.temp + VENT_HEAT);
            if (state.visible[idxOf(tx, ty)] === 1) state.recentPopups.push({ x: tx, y: ty, text: 'SCALD', color: '#fb923c' });
            if (a.isPlayer) scalded = true;
          }
        }
        if (vent && state.visible[i] === 1) state.recentPopups.push({ x: vx, y: vy, text: 'HISS', color: '#fdba74' });
      }
      if (f === 'rust_vent' && mist) {
        for (let dy = -MIST_RADIUS; dy <= MIST_RADIUS; dy++)
          for (let dx = -MIST_RADIUS; dx <= MIST_RADIUS; dx++) {
            if (Math.abs(dx) + Math.abs(dy) > MIST_RADIUS) continue;
            const tx = vx + dx;
            const ty = vy + dy;
            if (!inBounds(tx, ty)) continue;
            const t = state.tiles[idxOf(tx, ty)];
            if (isOpaqueTile(t.kind) || t.kind === 'pillar') continue;
            t.mistTurns = Math.max(t.mistTurns ?? 0, MIST_TURNS);
          }
      }
    }
    if (scalded) pushLog(state, 'The vent breathes: scalding air rolls over you.', 'damage');
    // The Cistern-Mind draws on the Manifold's heat while the Governor runs it.
    if (vent) {
      for (const m of state.enemies) {
        if (m.bossId !== 'cistern_mind' || m.hp <= 0 || m.hp >= m.maxHp) continue;
        m.hp = Math.min(m.maxHp, m.hp + MIND_MEND);
        if (state.visible[idxOf(m.x, m.y)] === 1) state.recentPopups.push({ x: m.x, y: m.y, text: `+${MIND_MEND}`, color: '#4ade80' });
      }
    }
    // Whoever stands in the mist risks their steel (Rustless Hand, as ever, keeps it).
    for (const a of living) {
      if ((state.tiles[idxOf(a.x, a.y)].mistTurns ?? 0) > 0 && !a.isBoss) {
        rustActorGear(state, a, 0.2, ['hand', 'body', 'arm', 'head', 'feet'], 'The rust mist');
      }
    }
  }
  if (kind === 'sanctum') {
    const phase = getSluicePhase(state.turn, broken);
    if (phase !== getSluicePhase(state.turn - 1, broken) && !state.sump?.mindSilenced) {
      let doused = 0;
      for (let i = 0; i < state.tiles.length; i++) {
        const t = state.tiles[i];
        if (!t.sluice || t.kind !== 'floor') continue;
        if (phase === 0) t.liquid = null;
        else {
          t.liquid = { kind: phase === 1 ? 'water' : 'brackish_water', drams: 8 };
          // Water on a fire puts it out and throws up steam (which hides, but stops nothing).
          if ((t.fireTurns ?? 0) > 0) {
            t.fireTurns = 0;
            t.fireBy = undefined;
            raiseSteam(state, i % MAP_W, Math.floor(i / MAP_W));
            doused++;
          }
        }
      }
      const words =
        phase === 0
          ? 'The sanctum’s sluices drain with a long gargle: the channels stand dry.'
          : phase === 1
            ? 'The sluices open: fresh water sheets across the sanctum floor.'
            : 'The sluices turn: the water in the channels goes brackish.';
      pushLog(state, doused > 0 ? `${words} Fire hisses out into steam.` : words, 'water');
    }
  }
}

/** Damage to the Manifold Governor, from blows or acid. At nothing, it breaks: the vents below go cold. */
function damageGovernor(state: TobGameState, x: number, y: number, dmg: number, how: string): void {
  if (!state.sump || state.sump.governorBroken) return;
  const left = Math.max(0, (state.sump.governorHp ?? GOVERNOR_HP) - dmg);
  patchSump(state, { governorHp: left });
  state.recentPopups.push({ x, y, text: `-${dmg}`, color: '#fb923c' });
  if (left > 0) {
    pushLog(state, `${how} (-${dmg}, ${left} left).`, 'combat');
    return;
  }
  const i = idxOf(x, y);
  state.tiles[i] = { ...state.tiles[i], kind: 'floor', feature: undefined, scorched: true };
  patchSump(state, { governorBroken: true });
  state.player.xp += 120;
  pushLog(
    state,
    'The Manifold Governor bursts its bleed-valves and dies with a long sigh of steam. Every vent below it goes cold, and somewhere under your feet the sanctum’s cycle falters and slows (+120 XP).',
    'crit'
  );
  state.pendingAudio.push('clang');
  settleLevelUps(state);
}

/**
 * The Cistern-Mind's turn: its ward, and its two strikes. Both are marked two turns ahead (a full two-turn
 * window to get clear) and land on whatever still stands on the marked tiles: the pressure blast on the 3x3
 * round its mark, the ring sweep on everything two or three tiles out. True when it spent its action here.
 */
function runCisternMind(state: TobGameState, npc: TobActor, target: TobActor | null | undefined, sees: boolean, dist: number): boolean {
  const seen = state.visible[idxOf(npc.x, npc.y)] === 1;
  if (!state.sump?.nameSpoken && state.turn % MIND_WARD_PERIOD === 0 && (npc.forceBubbleTurns ?? 0) <= 0) {
    npc.forceBubbleTurns = MIND_WARD_TURNS;
    if (seen) {
      pushLog(state, `The Cistern-Mind’s administrative ward closes round it: nothing touches it for ${MIND_WARD_TURNS} turns.`, 'crit');
      state.recentPopups.push({ x: npc.x, y: npc.y, text: 'WARD', color: '#22d3ee' });
    }
  }
  if (!npc.windup) {
    if ((npc.specialCooldown ?? 0) > 0) npc.specialCooldown = (npc.specialCooldown ?? 1) - 1;
    if ((npc.reapCooldown ?? 0) > 0) npc.reapCooldown = (npc.reapCooldown ?? 1) - 1;
  }
  if (npc.windup) {
    const strike = getStrikeTurn(npc.windup);
    if (state.turn > strike + 2) {
      npc.windup = null;
      return false;
    }
    if (state.turn < strike) {
      npc.energy -= 100;
      return true;
    }
    const sweep = npc.windup.kind === 'sweep';
    const tiles = new Set(npc.windup.tiles);
    npc.windup = null;
    if (sweep) npc.reapCooldown = MIND_SWEEP_COOLDOWN;
    else npc.specialCooldown = MIND_BLAST_COOLDOWN;
    const [lo, hi] = sweep ? MIND_SWEEP_DAMAGE : MIND_BLAST_DAMAGE;
    if (seen || [...tiles].some((i) => state.visible[i] === 1)) {
      pushLog(state, sweep ? 'The Cistern-Mind sweeps its sluice-arms round in a ring of pressure!' : 'The marked ground bursts with a column of pressure!', 'crit');
    }
    const struck = [state.player, ...state.enemies].filter((a) => a.id !== npc.id && a.hp > 0 && tiles.has(idxOf(a.x, a.y)));
    for (const v of struck) {
      if ((v.forceBubbleTurns ?? 0) > 0) {
        state.recentPopups.push({ x: v.x, y: v.y, text: 'BUBBLE', color: '#22d3ee' });
        continue;
      }
      const dmg = Math.max(8, randInt(state, lo, hi) - getActorAV(v));
      v.hp -= dmg;
      v.hitFlash = 1;
      state.recentPopups.push({ x: v.x, y: v.y, text: `-${dmg} ${sweep ? 'SWEEP' : 'BLAST'}`, color: '#67e8f9' });
      if (v.isPlayer) {
        pushLog(state, `The pressure catches you for ${dmg} damage!`, 'damage');
        if ((state.sump?.consoleWork ?? 0) > 0) {
          patchSump(state, { consoleWork: Math.max(0, (state.sump?.consoleWork ?? 0) - CONSOLE_SETBACK) });
          pushLog(state, 'The blow knocks your hands off the console: the session drops back.', 'damage');
        }
        if (v.hp <= 0) killPlayer(state, 'Crushed by the Cistern-Mind’s pressure');
      } else if (v.hp <= 0) handleEnemyDeath(state, v, npc);
      else if (!v.isFollower && !v.isBoss && !v.isDormantBody && v.grudgeId !== npc.id) {
        // Whatever the pressure caught and left standing turns on the Mind.
        v.grudgeId = npc.id;
        v.aiState = 'hunting';
        v.lastSeenPlayer = { x: npc.x, y: npc.y };
      }
    }
    state.pendingAudio.push('clang');
    npc.energy -= 100;
    return true;
  }
  if (!target || !sees) return false;
  if (dist >= 2 && dist <= MIND_SWEEP_REACH && (npc.reapCooldown ?? 0) <= 0) {
    npc.windup = { turn: state.turn, tiles: getSweepTiles(npc.x, npc.y, MAP_W, MAP_H), firesAt: state.turn + MIND_WINDUP_TURNS, kind: 'sweep' };
    pushLog(state, 'The Cistern-Mind spreads its sluice-arms: the ring two and three tiles round it is marked. Step in close, or get clear!', 'crit');
    state.recentPopups.push({ x: npc.x, y: npc.y, text: 'SWEEP', color: '#67e8f9' });
    npc.energy -= 100;
    return true;
  }
  if (dist >= 2 && dist <= MIND_BLAST_RANGE && (npc.specialCooldown ?? 0) <= 0 && checkShot(state, npc, target.x, target.y, 'lob').verdict !== 'wall') {
    npc.windup = { turn: state.turn, tiles: getBlastTiles(target.x, target.y, MAP_W, MAP_H), firesAt: state.turn + MIND_WINDUP_TURNS, kind: 'blast' };
    pushLog(state, `The Cistern-Mind marks the ground ${target.isPlayer ? 'under you' : `under the ${target.name}`}: pressure builds there. Get clear!`, 'crit');
    state.recentPopups.push({ x: target.x, y: target.y, text: 'MARKED', color: '#67e8f9' });
    npc.energy -= 100;
    return true;
  }
  return false;
}

/** Act III, the sanctum and the strata above it: the Null Name, the Spillway's payoff and the steps. */
function advanceSumpStrata(state: TobGameState, kind: SumpStratum): void {
  if (!state.sump) return;
  if (kind === 'sanctum' && state.sump.nameKnown && !state.sump.nameSpoken && state.lease) {
    const mind = state.enemies.find((e) => e.bossId === 'cistern_mind' && e.hp > 0 && state.visible[idxOf(e.x, e.y)] === 1);
    if (mind) {
      patchSump(state, { nameSpoken: true });
      mind.baseAV = Math.ceil(mind.baseAV / 2);
      mind.forceBubbleTurns = 0;
      pushLog(state, `You speak the Null Name: ${getCounterSignatory(state.lease)}. The Cistern-Mind falters, hearing the other party to its own lease. Its ward falls away and does not close again (AV halved).`, 'crit');
      state.recentPopups.push({ x: mind.x, y: mind.y, text: 'WARD BROKEN', color: '#fde047' });
      state.pendingAudio.push('mutation');
    }
  }
  if (kind === 'spillway' && state.sump.spillwaySide && !state.sump.spillwayHeld) {
    const key = `${state.owX},${state.owY},${state.depth}`;
    const band = state.enemies.filter((e) => e.hp > 0 && e.feud?.key === key);
    const winners = band.filter((e) => e.faction === state.sump!.spillwaySide && !e.provoked);
    if (winners.length > 0 && band.every((e) => e.faction === state.sump!.spillwaySide)) {
      const up = state.tiles.findIndex((t) => t.kind === 'stairs_up');
      const ux = up % MAP_W;
      const uy = Math.floor(up / MAP_W);
      const posts = getReachableFloor(state, { x: ux, y: uy }, new Set([up]))
        .filter((i) => Math.max(Math.abs((i % MAP_W) - ux), Math.abs(Math.floor(i / MAP_W) - uy)) <= 3)
        .slice(0, winners.length);
      winners.forEach((w, n) => {
        w.feud = undefined;
        w.auditTruce = true;
        w.provoked = false;
        w.aiState = 'idle';
        w.lastSeenPlayer = null;
        if (posts[n] !== undefined) w.post = posts[n];
      });
      patchSump(state, { spillwayHeld: true });
      const side = getFactionDisplayName(state.sump.spillwaySide, state.sultans);
      pushLog(
        state,
        isFloodRun(state)
          ? `The last of the other pack goes down. The ${side} you fought beside settle across the stairs up, full and incurious. Nothing will follow you past them.`
          : `The last of the other band goes down. The ${side} you fought beside take the stairs up and say they will hold them behind you.`,
        'loot'
      );
    }
  }
}

// ----------------------------------------------------------------------------
// Act III, step 4: the verdict on the lease (words and numbers in tobSump)
// ----------------------------------------------------------------------------

/** Who would hold the ledger if the pilgrim ratified now. Render-safe. */
export function getVerdictLedger(state: TobGameState): SumpLedger {
  // Under the Flood no one keeps the meter: the drowned basin itself is what the lease now holds to.
  if (isFloodRun(state)) return 'basin';
  const eff = buildEffectiveFactionRep(state.factionRep, state.player, state.sultans);
  return getLedgerHolder(eff.chrome_zealots ?? 0);
}

/** Which of Act III's endings verdict `v` is (or was) in this run. Render-safe. */
export function getVerdictOutcomeOf(state: TobGameState, v: SumpVerdict): VerdictOutcome {
  return getVerdictOutcome(v, state.sump?.ledger ?? getVerdictLedger(state), isFloodRun(state), Boolean(state.fugitive));
}

/** Why a verdict cannot be given now, or null. Render-safe. */
export function getVerdictRefusal(state: TobGameState, v: SumpVerdict): string | null {
  const s = state.sump;
  if (!s?.mindSilenced) return 'The Cistern-Mind still holds the console';
  if (s.verdict) return 'The lease has had its answer';
  if (v === 'ratify' && state.fugitive) return FUGITIVE_VERDICT_PROMPT.ratify;
  if (v === 'usurp' && !state.fugitive) return USURP_REFUSAL;
  if (v === 'ratify' && !s.nameKnown) return VERDICT_PROMPT.ratifyNeedsName;
  return null;
}

export function performDismissVerdictPrompt(prev: TobGameState): TobGameState {
  if (!prev.verdictPromptOpen) return prev;
  const state = cloneForMutation(prev);
  state.verdictPromptOpen = false;
  pushLog(state, 'You step back from the console. It waits.', 'info');
  return state;
}

export function performDismissVerdictCard(prev: TobGameState): TobGameState {
  if (!prev.sump?.verdict || prev.sump.verdictCardClosed) return prev;
  const state = cloneForMutation(prev);
  patchSump(state, { verdictCardClosed: true });
  return state;
}

/**
 * Gives the verdict. Ratify signs the lease as its other party (the Null Name): the Weir holds for good and
 * the ledger goes to the Templars by charter or to the towns through the Guild, by Templar standing. Shatter
 * burns the ledger: fresh ground is no longer sweetened, no Chrome Pyramid or Cherub wakes again, and the audit
 * leaves. Under the Flood, Ratify makes the drowned basin the lease's own terms (no holder) and Shatter lets the
 * tide out of fresh ground. Either settles the Sump's machinery and closes Act III. One action.
 */
export function performResolveVerdict(prev: TobGameState, v: SumpVerdict): TobGameState {
  if (prev.gameOver) return prev;
  const why = getVerdictRefusal(prev, v);
  const state = cloneForMutation(prev);
  state.verdictPromptOpen = false;
  if (why) {
    pushLog(state, `${why}.`, 'info');
    return state;
  }
  const moves: Partial<Record<FactionId, number>> = {};
  const settled = state.fugitive && v !== 'ratify' ? getFugitiveVerdictRep(v, state.factionRep) : null;
  if (v === 'usurp') {
    patchSump(state, { verdict: 'usurp' });
    const mark = findBoundPart(state);
    if (mark?.equipped) mark.equipped = { ...mark.equipped, ...SIGNATORY_SEAL };
    pushLog(state, VERDICT_SUMMARY.usurped, 'crit');
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'SIGNATORY', color: '#fde047' });
  } else if (v === 'ratify') {
    const ledger = getVerdictLedger(state);
    patchSump(state, { verdict: 'ratify', ledger });
    Object.assign(moves, VERDICT_STANDING[ledger]);
    pushLog(state, VERDICT_SUMMARY[ledger], 'crit');
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'LEASE RATIFIED', color: '#4ade80' });
  } else {
    patchSump(state, { verdict: 'shatter' });
    const outcome = isFloodRun(state) ? 'ebb' : state.fugitive ? 'voided' : 'shatter';
    if (outcome === 'voided') {
      const mark = findBoundPart(state);
      if (mark?.equipped) mark.equipped = { ...mark.equipped, bound: 'spent', description: SPENT_SHARD_TEXT };
    } else Object.assign(moves, VERDICT_STANDING[outcome]);
    state.cherubBroken = true;
    // Anything of the audit still standing here leaves with its charter.
    if (isInDeepSump(state)) state.enemies = state.enemies.filter((e) => !e.auditTruce);
    pushLog(state, VERDICT_SUMMARY[outcome], 'crit');
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'LEDGER SHATTERED', color: '#38bdf8' });
  }
  for (const [f, to] of Object.entries(settled ?? {}) as Array<[FactionId, number]>) moves[f] = to - (state.factionRep[f] ?? 0);
  for (const [f, d] of Object.entries(moves) as Array<[FactionId, number]>) {
    state.factionRep[f] = (state.factionRep[f] ?? 0) + d;
    const label = FACTION_LABELS[f as Exclude<FactionId, 'player'>] ?? f;
    pushLog(state, `${label}: ${d >= 0 ? '+' : ''}${d} standing.`, d >= 0 ? 'loot' : 'damage');
  }
  // The sanctum goes quiet at once.
  for (let i = 0; i < state.tiles.length; i++) {
    const t = state.tiles[i];
    if (t.sluice && t.liquid) state.tiles[i] = { ...t, liquid: v !== 'shatter' ? { kind: isFloodRun(state) ? 'brackish_water' : 'water', drams: 8 } : null };
    if ((t.mistTurns ?? 0) > 0) state.tiles[i] = { ...state.tiles[i], mistTurns: 0 };
  }
  keepLedgerTerms(state);
  state.player.xp += VERDICT_XP;
  state.quests = state.quests.map((q) => (q.kind === 'act3' && !q.completed ? completeQuest(state, { ...q, rewardRep: 0 }) : q));
  settleLevelUps(state);
  state.pendingAudio.push('mutation');
  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}

/** Puts the name together once the pilgrim has enough of it: three fragments, two for a cipher-reading mind, or the folio. */
function resolveCounterSignatory(state: TobGameState): void {
  if (!state.sump || state.sump.nameKnown || !state.lease) return;
  const frags = getLeaseFragmentCount(state);
  const insight = canReadSlateHere(state);
  const folio = state.player.inventory.some((i) => i.id === LEASE_FOLIO_ID);
  const path: SumpState['namePath'] = folio ? 'folio' : frags >= FRAGMENTS_NEEDED ? 'deeds' : insight && frags >= FRAGMENTS_WITH_INSIGHT ? 'insight' : undefined;
  if (!path) return;
  patchSump(state, { nameKnown: true, namePath: path });
  const who = getCounterSignatory(state.lease);
  const how =
    path === 'folio'
      ? 'You break the folio’s wax. The second signature on the Fourth Sultan’s water-lease is written out plain'
      : path === 'deeds'
        ? 'The three fragments fit: a title, the head of a name and its tail. The Fourth Sultan leased the basin'
        : 'Two fragments are enough for a mind that reads ciphers: the rest of the name falls into place. The Fourth Sultan leased the basin';
  pushLog(state, `${how}: from ${who}. Speak it at the Sump’s lease-stone.`, 'mutation');
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'COUNTER-SIGNATORY', color: '#fde047' });
  state.pendingAudio.push('mutation');
}

/**
 * The Flood's first seal: the throat is open once the Intake-Mother is dead or on the pilgrim's side, or once
 * the pilgrim (in their own skin or a host's) stands inside the collar. Past that the brood gives the throat up
 * for its pools, so whoever went in can come out, and a host's walk opens the way for the body it left behind.
 */
function openFloodThroat(state: TobGameState): void {
  if (!state.sump?.bandPlaced) return;
  const { ox } = getSetPieceFrame();
  const inside = inSumpRect(state.player.x, state.player.y, SUMP_LAYOUT.collar) && state.player.x - ox > SUMP_LAYOUT.plug.x;
  const mother = state.enemies.some((e) => e.name === INTAKE_MOTHER_NAME && e.hp > 0 && !e.isFollower && !e.isTemporalClone);
  if (mother && !inside) return;
  patchSump(state, { plugOpen: true });
  const pools = [FLOOD_LAYOUT.wallowIn, FLOOD_LAYOUT.wallowOut].map(sumpAt);
  for (const e of state.enemies) {
    if (!e.holds?.brood) continue;
    const far = (p: { x: number; y: number }) => Math.max(Math.abs(p.x - e.x), Math.abs(p.y - e.y));
    const pool = far(pools[0]) <= far(pools[1]) ? pools[0] : pools[1];
    e.holds = { ...e.holds, post: idxOf(pool.x, pool.y) };
  }
  pushLog(
    state,
    !mother
      ? 'Nothing holds the Sump’s throat now but brine.'
      : state.domination
        ? 'You walk in on borrowed legs, and the brood takes it that the throat is one of its own’s to mind. The Intake-Mother heaves off toward the pools: the way is open for anyone.'
        : 'You are past the Intake-Mother. With the throat already lost, the brood gives it up and makes for the pools.',
    'loot'
  );
}

/** First arrival at the Sump: the Templar audit takes up its posts, and the plug's keeper waits inside. */
function placeSumpAudit(state: TobGameState): void {
  if (!state.sump || state.sump.bandPlaced) return;
  patchSump(state, { bandPlaced: true });
  // The ground was rolled moments ago: the wild that spawned inside the sealed collar, or in the audit's
  // camp, was never there. (Under the Flood, nothing else contests the brood's threshold either.) The keeper is the collar's only tenant, and the camp starts quiet.
  const { ox, oy } = getSetPieceFrame();
  const c = SUMP_LAYOUT.collar;
  const lead = sumpAt(SUMP_LAYOUT.lead);
  state.enemies = state.enemies.filter(
    (e) =>
      e.isFollower ||
      e.isMerchant ||
      !(
        (e.x - ox >= c.x0 && e.x - ox <= c.x1 && e.y - oy >= c.y0 && e.y - oy <= c.y1) ||
        Math.max(Math.abs(e.x - lead.x), Math.abs(e.y - lead.y)) <= 8 ||
        (isFloodRun(state) && Math.max(Math.abs(e.x - ox - SUMP_LAYOUT.plug.x), Math.abs(e.y - oy - SUMP_LAYOUT.plug.y)) <= 9)
      )
  );
  if (isFloodRun(state)) {
    placeFloodBand(state);
    return;
  }
  const tpl = ENEMY_TEMPLATES.find((t) => t.name === 'Chrome Templar Squire');
  const occupied = new Set([idxOf(state.player.x, state.player.y), ...state.enemies.map((e) => idxOf(e.x, e.y))]);
  const near = (p: { x: number; y: number }): { x: number; y: number } | null => {
    const at = sumpAt(p);
    for (let r = 0; r <= 3; r++)
      for (let dy = -r; dy <= r; dy++)
        for (let dx = -r; dx <= r; dx++) {
          const x = at.x + dx;
          const y = at.y + dy;
          if (!inBounds(x, y) || occupied.has(idxOf(x, y))) continue;
          const t = state.tiles[idxOf(x, y)];
          if (t.kind !== 'floor' || t.feature || t.liquid) continue;
          occupied.add(idxOf(x, y));
          return { x, y };
        }
    return null;
  };
  const audit = (p: { x: number; y: number }, name?: string, carry?: { id: string; name: string; description: string }, lead = false, also?: typeof KEY_ROD): void => {
    const at = near(p);
    if (!tpl || !at) return;
    const a = buildTemplateEnemy(state, tpl, at.x, at.y, 2);
    a.auditTruce = true;
    a.post = idxOf(at.x, at.y);
    if (name) a.name = name;
    if (lead) {
      a.maxHp = Math.round(a.maxHp * 1.6);
      a.hp = a.maxHp;
      a.baseAV += 1;
      a.color = '#fde047';
    }
    for (const thing of [carry, also]) {
      if (!thing) continue;
      a.inventory = [
        ...(a.inventory ?? []),
        { id: thing.id, name: thing.name, kind: 'relic', glyph: '~', color: '#e2e8f0', weight: 0.5, valueDrams: 0, questId: ACT3_QUEST_ID, description: thing.description },
      ];
    }
    state.enemies.push(a);
  };
  const folio = isItemInWorld(state, LEASE_FOLIO_ID) ? undefined : LEASE_FOLIO;
  const rod = isItemInWorld(state, KEY_ROD_ID) ? undefined : KEY_ROD;
  if (state.fugitive) {
    // The Purge Cordon: machines that shoot, and one living bailiff at their head with everything that needs a pocket.
    patchSump(state, { cleared: true });
    audit(SUMP_LAYOUT.lead, BAILIFF_NAME, folio, true, rod);
    for (const e of state.enemies) if (e.name === BAILIFF_NAME) e.npcQuote = BAILIFF_QUOTE;
    const drone = ENEMY_TEMPLATES.find((t) => t.name === 'Cracked Survey Drone');
    for (const post of [SUMP_LAYOUT.engineer, ...SUMP_LAYOUT.posts]) {
      const at = near(post);
      if (!drone || !at) continue;
      const d = buildHashedEnemy(state, drone, idxOf(at.x, at.y), 0);
      Object.assign(d, { name: PURGE_DRONE_NAME, hp: CORDON_DRONE.hp, maxHp: CORDON_DRONE.hp, baseAV: CORDON_DRONE.av, level: CORDON_DRONE.level, xpReward: CORDON_DRONE.xpReward, bolt: CORDON_DRONE.bolt, rangedRange: 7 });
      d.holds = { post: idxOf(at.x, at.y), watch: true };
      d.purge = 'heard';
      state.enemies.push(d);
    }
  } else {
    audit(SUMP_LAYOUT.lead, LEAD_AUDITOR_NAME, folio, true);
    audit(SUMP_LAYOUT.engineer, AUDIT_ENGINEER_NAME, rod);
    for (const post of SUMP_LAYOUT.posts) audit(post);
  }
  // The plug's keeper, shut in the collar with it: whoever opens the throat meets it.
  const keeperTpl = ENEMY_TEMPLATES.find((t) => t.name === 'Mycelial Stalker');
  const kAt = state.tiles.some((t) => t.feature === 'bio_plug') ? near(SUMP_LAYOUT.keeper) : null;
  if (keeperTpl && kAt) {
    const k = buildTemplateEnemy(state, keeperTpl, kAt.x, kAt.y, 3);
    k.name = 'Sump-Keeper (Mycelial Stalker)';
    state.enemies.push(k);
  }
  if (state.fugitive) pushLog(state, CORDON_ARRIVAL, 'damage');
  else pushLog(state, `A Chrome Templar audit has staked the Sump: survey flags, a folding desk, and ${LEAD_AUDITOR_NAME} with a ledger open.`, 'info');
}

/** The Flood's tenants: Kiln Zealots in the drowned audit's camp, and the brood in the throat. */
function placeFloodBand(state: TobGameState): void {
  const taken = new Set([idxOf(state.player.x, state.player.y), ...state.enemies.map((e) => idxOf(e.x, e.y))]);
  const near = (p: { x: number; y: number }): { x: number; y: number } | null => {
    const at = sumpAt(p);
    for (let r = 0; r <= 3; r++)
      for (let dy = -r; dy <= r; dy++)
        for (let dx = -r; dx <= r; dx++) {
          const x = at.x + dx;
          const y = at.y + dy;
          if (!inBounds(x, y) || taken.has(idxOf(x, y)) || state.tiles[idxOf(x, y)].kind !== 'floor') continue;
          taken.add(idxOf(x, y));
          return { x, y };
        }
    return null;
  };
  const place = (template: string, p: { x: number; y: number }, scale: number, holds: Omit<NonNullable<TobActor['holds']>, 'post'>): TobActor | null => {
    const tpl = ENEMY_TEMPLATES.find((t) => t.name === template);
    const at = near(p);
    if (!tpl || !at) return null;
    const a = buildTemplateEnemy(state, tpl, at.x, at.y, scale);
    a.holds = { ...holds, post: idxOf(at.x, at.y) };
    if (holds.watch) a.naturalWeapon = { ...a.naturalWeapon, basePV: a.naturalWeapon.basePV + KILN_BAND_PV, maxPV: a.naturalWeapon.maxPV + KILN_BAND_PV };
    state.enemies.push(a);
    return a;
  };
  const give = (a: TobActor | null, thing: { id: string; name: string; description: string }) => {
    if (!a || isItemInWorld(state, thing.id)) return;
    a.inventory = [
      ...(a.inventory ?? []),
      { id: thing.id, name: thing.name, kind: 'relic', glyph: '~', color: '#e2e8f0', weight: 0.5, valueDrams: 0, questId: ACT3_QUEST_ID, description: thing.description },
    ];
  };
  const prior = place('Saltback Zealot', SUMP_LAYOUT.lead, 9, { watch: true });
  if (prior) {
    prior.name = FLOOD_LEAD_NAME;
    prior.maxHp = Math.round(prior.maxHp * 1.6);
    prior.hp = prior.maxHp;
    prior.baseAV += 1;
    prior.color = '#fde047';
  }
  give(prior, FLOOD_LEASE_FOLIO);
  const breaker = place('Saltback Zealot', SUMP_LAYOUT.engineer, 9, { watch: true });
  if (breaker) breaker.name = FLOOD_ENGINEER_NAME;
  give(breaker, KEY_ROD);
  for (const post of SUMP_LAYOUT.posts) place('Zealot Acolyte', post, 11, { watch: true });

  const pool = sumpAt(FLOOD_LAYOUT.wallowIn);
  const outer = sumpAt(FLOOD_LAYOUT.wallowOut);
  const crab = (at: { x: number; y: number }, wallow: { x: number; y: number }, name: string, k: typeof INTAKE_BROOD) => {
    const a = place('Brine Crab', at, 0, { brood: true, wallow: idxOf(wallow.x, wallow.y) });
    if (!a) return;
    a.name = name;
    a.hp = a.maxHp = k.hp;
    a.baseAV = k.av;
    a.level = k.level;
    a.xpReward = k.xpReward;
    a.naturalWeapon = { ...a.naturalWeapon, diceCount: k.diceCount, diceSides: k.diceSides, basePV: k.basePV, maxPV: k.maxPV };
  };
  crab(FLOOD_LAYOUT.mother, pool, INTAKE_MOTHER_NAME, INTAKE_MOTHER);
  for (const b of FLOOD_LAYOUT.brood) crab(b, outer, INTAKE_BROOD_NAME, INTAKE_BROOD);
  pushLog(
    state,
    `Kiln Zealots have moved into a drowned Templar camp: soot-flags over survey flags, and ${FLOOD_LEAD_NAME} reading a dead auditor’s papers. Beyond them something very large fills the Sump’s throat.`,
    'info'
  );
}

/**
 * Act III, the Flood: one that holds a place. Returns whether its turn is spent keeping (or going back to) it;
 * false hands the turn to the ordinary hunt. Runs after carrion, so meat still draws the brood. No RNG.
 */
function keepHeldPlace(state: TobGameState, npc: TobActor, target: TobActor | null, dist: number, sees: boolean): boolean {
  const h = npc.holds;
  if (!h || npc.provoked) return false;
  let goal = h.post;
  if (h.brood) {
    // The brood eats together: one at a meal draws the rest off to it.
    const feeder = state.enemies.find((e) => e.id !== npc.id && e.holds?.brood && e.feeding && e.hp > 0);
    if (feeder && !(target && sees && dist <= 1)) {
      if (Math.max(Math.abs(feeder.x - npc.x), Math.abs(feeder.y - npc.y)) > 1) walkTowardTile(state, npc, idxOf(feeder.x, feeder.y));
      npc.energy -= 100;
      return true;
    }
    if ((npc.calmTurns ?? 0) > 0 && h.wallow !== undefined && !state.sump?.plugOpen) goal = h.wallow;
  }
  if (target && sees && (dist <= HOLD_REACH || npc.hp < npc.maxHp || (h.watch && (target.isPlayer || target.isFollower || target.isDormantBody)))) return false;
  if (goal !== idxOf(npc.x, npc.y)) walkTowardTile(state, npc, goal);
  npc.aiState = 'idle';
  npc.energy -= 100;
  return true;
}

/** An auditor at truce sees the pilgrim (fixed sight: range and line, no dice). */
function auditorSeesPilgrim(state: TobGameState): boolean {
  return state.enemies.some(
    (e) =>
      e.auditTruce &&
      !e.provoked &&
      e.hp > 0 &&
      !e.asleep &&
      Math.max(Math.abs(e.x - state.player.x), Math.abs(e.y - state.player.y)) <= getNpcSpotRange(state, e) &&
      hasTileLineOfSight(state.tiles, MAP_W, MAP_H, e.x, e.y, state.player.x, state.player.y, isSightBlocked)
  );
}

/**
 * The cordon: stepping into the collar's ground while an auditor at truce can see you, without clearance.
 * The first time is a warning and the step is refused at no cost; after that the step is taken and the band
 * draws. Returns a state to hand back (the refusal), or null to let the move go on.
 */
function checkSumpCordon(state: TobGameState, nx: number, ny: number): TobGameState | null {
  if (!state.sump?.bandPlaced || state.sump.cleared || !isInDeepSump(state) || !getAct3Quest(state)) return null;
  const { ox, oy } = getSetPieceFrame();
  if (!isInCordon(nx - ox, ny - oy) || isInCordon(state.player.x - ox, state.player.y - oy)) return null;
  if (!auditorSeesPilgrim(state)) return null;
  if (!state.sump.warned) {
    patchSump(state, { warned: true });
    pushLog(state, `${LEAD_AUDITOR_NAME}: ${CORDON_WARNING}`, 'damage');
    return state;
  }
  for (const e of state.enemies) if (e.auditTruce && !e.provoked) provokeActor(state, e);
  pushLog(state, CORDON_BROKEN, 'crit');
  return null;
}

/** Whether the Lead Auditor sells clearance, and if not why; 'Not now' hides the choice. Render-safe. */
export function getClearanceOffer(state: TobGameState, npc: TobActor): string | null {
  return getClearanceRefusal({
    isLeadAuditor: Boolean(npc.auditTruce) && npc.name === LEAD_AUDITOR_NAME && isInDeepSump(state),
    questOpen: Boolean(getAct3Quest(state)),
    cleared: Boolean(state.sump?.cleared),
    provoked: Boolean(npc.provoked) || isHostileToPlayer(state, npc),
    templarRep: (state.factionRep.chrome_zealots ?? 0) + getBodyStandingWith(state, 'chrome_zealots'),
    ego: getActorEffectiveEgo(state.player),
    drams: getPilotBody(state).waterDrams,
  });
}

export function performBuyClearance(prev: TobGameState, npcId: string): TobGameState {
  const npc = prev.enemies.find((e) => e.id === npcId);
  if (prev.gameOver || !npc) return prev;
  const why = getClearanceOffer(prev, npc);
  const state = cloneForMutation(prev);
  if (why) {
    pushLog(state, why === 'Not now' ? `${npc.name} has nothing to sell you.` : `${npc.name} closes the ledger: ${why}.`, 'info');
    return state;
  }
  getPilotBody(state).waterDrams -= CLEARANCE_DRAMS;
  state.factionRep.merchants = (state.factionRep.merchants ?? 0) - CLEARANCE_GUILD_REP;
  patchSump(state, { cleared: true });
  const talked = (state.factionRep.chrome_zealots ?? 0) < 0 && getActorEffectiveEgo(state.player) >= CLEARANCE_EGO;
  const who = state.enemies.find((e) => e.id === npcId);
  if (who) who.npcQuote = talked ? 'Hm. You do not sound like a thief. Clearance granted; mind the plug.' : 'Clearance granted. The intake is yours to inspect. Mind the plug.';
  pushLog(
    state,
    `You pay the Templars’ tithe on the basin’s water (-${CLEARANCE_DRAMS} drams, -${CLEARANCE_GUILD_REP} Water Guild): inspection clearance${talked ? ', talked out of a sceptic' : ''}.`,
    'water'
  );
  return state;
}

/** Bumping one of the Sump's seals. Returns the state to hand back, or null if the tile is not a seal. */
function workSumpSeal(state: TobGameState, nx: number, ny: number): TobGameState | null {
  const i = idxOf(nx, ny);
  const tile = state.tiles[i];
  if (tile.kind !== 'furniture') return null;
  const spend = () => {
    state.player.energy -= 100;
    advanceScheduler(state);
    checkQuestProgress(state);
    return state;
  };
  if (tile.feature === 'bio_plug') {
    const w = getActorWeapons(state.player)[0];
    let dmg = w ? w.dmgBonus : 0;
    for (let d = 0; d < (w?.diceCount ?? 1); d++) dmg += randInt(state, 1, w?.diceSides ?? 3);
    dmg = Math.max(1, dmg);
    const left = Math.max(0, (state.sump?.plugHp ?? PLUG_HP) - dmg);
    patchSump(state, { plugHp: left });
    state.recentPopups.push({ x: nx, y: ny, text: `-${dmg}`, color: '#c084fc' });
    if (left <= 0) {
      state.tiles[i] = { ...tile, kind: 'floor', feature: undefined, liquid: null };
      pushLog(state, 'You cut the last of the Bio-Plug out of the throat. It slumps, wet and grey, and the Sump breathes cold air at you.', 'crit');
      state.pendingAudio.push('clang');
    } else {
      const spore = randInt(state, PLUG_SPORE_DAMAGE[0], PLUG_SPORE_DAMAGE[1]);
      state.player.hp -= spore;
      state.player.poisonTurns = (state.player.poisonTurns ?? 0) + PLUG_SPORE_POISON;
      state.recentPopups.push({ x: state.player.x, y: state.player.y, text: `-${spore} SPORES`, color: '#86efac' });
      pushLog(state, `You hack at the Bio-Plug (-${dmg}, ${left} left). It coughs spores in your face (-${spore} HP, poisoned).`, 'combat');
      if (state.player.hp <= 0 && killPlayer(state, 'Choked by the Bio-Plug’s spores')) return state;
    }
    return spend();
  }
  if (tile.feature === 'lease_stone') {
    resolveCounterSignatory(state);
    if (!state.sump?.nameKnown || !state.lease) {
      pushLog(state, 'The lease-stone’s first panel bears the Fourth Sultan’s seal. The second waits blank for the other party’s name, and you do not have it.', 'info');
      return state;
    }
    if (state.sump.drained) {
      pushLog(state, 'Both panels of the lease-stone are lit. It has heard the name.', 'info');
      return state;
    }
    patchSump(state, { drained: true });
    state.player.xp += 150;
    state.recentPopups.push({ x: nx, y: ny, text: 'SHAFT DRAINS', color: '#38bdf8' });
    pushLog(state, `You speak ${getCounterSignatory(state.lease)} to the lease-stone. The second panel lights, and somewhere below the collar a great volume of water goes down a drain it has waited a dynasty to use (+150 XP).`, 'crit');
    state.pendingAudio.push('mutation');
    settleLevelUps(state);
    return spend();
  }
  if (tile.feature === 'manifold_governor') {
    const w = getActorWeapons(state.player)[0];
    let dmg = w ? w.dmgBonus : 0;
    for (let d = 0; d < (w?.diceCount ?? 1); d++) dmg += randInt(state, 1, w?.diceSides ?? 3);
    damageGovernor(state, nx, ny, Math.max(1, dmg), 'You smash at the Manifold Governor');
    if (state.tiles[i].feature === 'manifold_governor') {
      state.player.temp = Math.min(BODY_TEMP_MAX, state.player.temp + GOVERNOR_SCALD_HEAT);
      pushLog(state, 'A bleed-valve spits scalding steam at you.', 'damage');
    }
    return spend();
  }
  if (tile.feature === 'verdict_console') {
    const mind = state.enemies.find((e) => e.bossId === 'cistern_mind' && e.hp > 0);
    if (state.sump?.mindSilenced || !mind) {
      if (!state.sump?.mindSilenced) patchSump(state, { mindSilenced: 'broken' });
      if (state.sump?.verdict) {
        pushLog(state, 'The console is dark. The lease has had its answer.', 'info');
        return state;
      }
      // The choice costs no time until it is made.
      state.verdictPromptOpen = true;
      return state;
    }
    const why = getConsoleRefusal({
      nameKnown: Boolean(state.sump?.nameKnown),
      int: getActorEffectiveInt(state.player),
      telepath: readsMinds(state.player.mutations),
    });
    if (why) {
      pushLog(state, `${why}.`, 'info');
      return state;
    }
    const lapsed = state.sump?.consoleWorkTurn !== undefined && state.turn - state.sump.consoleWorkTurn > CONSOLE_LAPSE;
    const work = (lapsed ? 0 : state.sump?.consoleWork ?? 0) + 1;
    if (lapsed && (state.sump?.consoleWork ?? 0) > 0) pushLog(state, 'The console has timed your session out. You start again.', 'info');
    patchSump(state, { consoleWork: work, consoleWorkTurn: state.turn });
    if (work >= CONSOLE_WORK) {
      // Administrative hold: the Mind folds itself down into the sluice and is gone. Not a kill.
      state.enemies = state.enemies.filter((e) => e.id !== mind.id);
      patchSump(state, { mindSilenced: 'override', consoleWork: 0 });
      state.player.xp += 600;
      pushLog(state, `You countersign as the lease’s other party and order an administrative hold. The Cistern-Mind stops mid-motion, folds its sluice-arms, and sinks into the channel beneath it (+600 XP).`, 'crit');
      state.pendingAudio.push('mutation');
      settleLevelUps(state);
    } else {
      pushLog(state, `You work the console, countersigning line by line (${work}/${CONSOLE_WORK}). The Mind knows what you are doing.`, 'mutation');
    }
    return spend();
  }
  if (tile.feature === 'pressure_gate') {
    const rod = state.player.inventory.some((it) => it.id === KEY_ROD_ID);
    const sharp = getActorEffectiveInt(state.player) >= GATE_TINKER_INT;
    const bar = sharp ? getCostBar(state.player, GATE_TINKER_BITS, 'C', 1) : `Needs INT ${GATE_TINKER_INT}`;
    if (!rod && bar) {
      pushLog(state, `The Pressure Gate’s valve takes a hexagonal key-rod, ${isFloodRun(state) ? `which ${FLOOD_ENGINEER_NAME} took off a drowned Templar` : 'which a Templar engineer would carry'}; or a tinker’s hand (INT ${GATE_TINKER_INT} and ${GATE_TINKER_BITS} bits: ${bar}). The walls either side are only stone.`, 'info');
      return state;
    }
    if (rod) {
      state.player.inventory = state.player.inventory.filter((it) => it.id !== KEY_ROD_ID);
      pushLog(state, 'You seat the key-rod and lean on it. The valve cycles with a sigh, and the Pressure Gate swings up off the shaft. The rod stays in the housing.', 'crit');
    } else {
      payTinkerCost(state.player, GATE_TINKER_BITS, 'C', 1);
      pushLog(state, `You open the valve housing and bridge its cycle by hand (-${GATE_TINKER_BITS} bits). The Pressure Gate swings up off the shaft.`, 'crit');
    }
    state.tiles[i] = { ...tile, kind: 'floor', feature: undefined };
    patchSump(state, { gateOpen: true });
    state.pendingAudio.push('clang');
    return spend();
  }
  return null;
}

/** Act III: the Sump's later deeds, told during Act III. Lease lines first, favours once all else is told. */
function getNextLaterDeed(state: TobGameState, npc: TobActor, kind: 'lease' | 'favour') {
  const order = [...(state.sultans ?? [])].sort(
    (a, b) => Number(b.faction === npc.faction) - Number(a.faction === npc.faction) || a.index - b.index
  );
  for (const s of order)
    for (const d of getLaterDeeds(s))
      if (d.kind === kind && !state.discoveredLoreIds.includes(d.key)) return { key: d.key, sultanIdx: s.index, kind: 'deed' as const, text: d.text };
  return null;
}

/** A codex of a Sultan who keeps a lease fragment, read (or read again) during Act III, gives it up. */
function readLeaseMargin(state: TobGameState, sultanIdx: number | undefined): void {
  if (typeof sultanIdx !== 'number' || !getAct3Quest(state)) return;
  const d = getLaterDeeds(state.sultans?.[sultanIdx] ?? {}).find((x) => x.leaseFragment !== undefined);
  if (!d || state.discoveredLoreIds.includes(d.key)) return;
  state.discoveredLoreIds = [...state.discoveredLoreIds, d.key];
  pushLog(state, `Read with the lease in mind, a later hand in the margin: “${d.text}”`, 'mutation');
}

function checkQuestProgress(state: TobGameState): void {
  if (!state.quests) return;
  noteSultanNames(state);
  announceFeud(state);
  placeContractThings(state);
  placeAct2Parts(state);
  advanceAct3(state);
  restoreLostCherub(state);
  placeCherubConduit(state);
  settleRoutines(state);
  speakNamesAtCherub(state);
  // Two water-bonds, made anywhere and at any time, give the Fourth Name once Act II asks for it.
  if ((state.waterBondCount ?? 0) >= 2 && !state.fourthNameKnown) {
    unlockFourthName(state, 'Those you share water with piece the Fourth Sultan’s override name together for you!', 'water');
  }
  // Quirk batch 6: a liturgy strip lifted off a water-sib carries the name, written out for the faithful.
  if (!state.fourthNameKnown && state.player.inventory.some((it) => it.id === LITURGY_ID)) {
    unlockFourthName(state, 'You unroll the stolen liturgy strip: the Fourth Sultan’s override name is written out for the faithful, and now for you.', 'stolen');
  }
  decodeSlateNearby(state);
  // Shrines: only physically inspected Sultan Shrines count (books and lore trades add the same
  // sultan-* lore keys, so the lore list is not a shrine tally).
  const shrineCount = state.shrinesInspected ?? 0;
  // Relics: only an engraved Sultan Relic counts, and only the quest's own Sultan when it names one.
  // Starting gear such as the Oakhaven Recoiler and implant kits are also kind 'relic'.
  const relicCountFor = (q: TobQuest) =>
    state.player.inventory.filter(
      (i) =>
        i.kind === 'relic' &&
        typeof i.sultanIdx === 'number' &&
        (q.targetSultanIdx === undefined || i.sultanIdx === q.targetSultanIdx)
    ).length;

  let changed = false;
  const nextQuests = state.quests.map((q) => {
    if (q.completed) return q;
    let progress = q.progress;
    if (q.kind === 'main') {
      // Broken without every name (or without any): the names are moot, and word is all that is left.
      if ((progress === MAIN_STEP.NAMES || progress === MAIN_STEP.CHERUB) && state.cherubBroken) progress = MAIN_STEP.WORD;
      else if (progress === MAIN_STEP.NAMES && getUnreadTombs(state).length === 0) progress = MAIN_STEP.REPORT;
    } else if (q.kind === 'act2') {
      const hasReg = state.player.inventory.some((i) => i.id === 'act2-regulator');
      const hasHeart = state.player.inventory.some((i) => i.id === 'act2-filter-heart');
      if (progress === ACT2_STEP.PARTS && hasReg && hasHeart) {
        progress = ACT2_STEP.NAME;
        if (!state.player.inventory.some((i) => i.id === 'act2-fourth-slate') && !state.fourthNameKnown) {
          state.player.inventory.push({
            id: 'act2-fourth-slate',
            name: 'Fourth-Reign Override Slate',
            kind: 'relic',
            glyph: '*',
            color: '#c084fc',
            weight: 1,
            valueDrams: 35,
            unidentified: true,
            unidentifiedName: 'Corrupted Fourth-Reign Slate',
            questId: ACT2_QUEST_ID,
            description: 'A salt-corroded slate etched with the Fourth Sultan’s override cipher.',
          });
        }
        pushLog(state, ACT2_WORDS.needName, 'mutation');
      } else if (progress === ACT2_STEP.NAME && state.fourthNameKnown) {
        progress = ACT2_STEP.PYLON;
        pushLog(state, ACT2_WORDS.pylon, 'loot');
      }
    } else if (q.kind === 'shrines') progress = shrineCount + (q.contract ? state.codicesRead ?? 0 : 0) - (q.baseline ?? 0);
    else if (q.kind === 'relic') progress = relicCountFor(q);
    else if (q.kind === 'trial') progress = getArtDeedCount(state, q) - (q.baseline ?? 0);
    else if (q.kind === 'depth') {
      if (q.id === ENDGAME_PYLON_QUEST_ID) return q;
      if (!q.contract) progress = Math.max(q.progress, state.depth);
      else if (state.owX === q.placeX && state.owY === q.placeY && state.viewMode === 'local' && state.depth >= (q.placeDepth ?? 1)) progress = q.targetCount;
    } else if (q.kind === 'fetch') progress = carriesQuestItem(state, q) ? 1 : 0;
    else if (q.kind === 'errand' && q.progress < 2 && carriesQuestItem(state, q)) progress = 2;
    progress = Math.min(progress, q.targetCount);

    if (progress === q.progress && progress < q.targetCount) return q;
    // Work with a giver is paid in person (talkToQuestFolk). Only the first errand, whose giver has just
    // taken the thing, and contracts from older saves pay out here.
    if (progress >= q.targetCount && (q.kind === 'errand' || q.homeX === undefined)) {
      changed = true;
      return completeQuest(state, q);
    }
    if (progress === q.progress) return q;
    changed = true;
    const next = { ...q, progress, description: q.steps?.[progress] ?? q.description };
    if (isQuestReady(next)) announceReady(state, next);
    if (q.kind === 'main') pushLog(state, `${q.title}: ${describeMainStep(progress, getKnownNames(state).length)}`, 'loot');
    return next;
  });

  if (changed) state.quests = nextQuests;
  // Runs every turn, so quest, shrine and codex XP (and older saves holding unspent XP) all level here.
  settleLevelUps(state);
}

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
  const overworld = generateOverworld(rng);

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
    const frontierTown = overworld.find((t) => t.settlementId === 'frontier_village');
    if (frontierTown) {
      owX = frontierTown.x;
      owY = frontierTown.y;
    } else {
      const frontierCandidates: Array<{ x: number; y: number }> = [];
      for (let y = 2; y < OW_H - 2; y++) {
        for (let x = 2; x < OW_W - 2; x++) {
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

  const starterSkills: SkillId[] = [];
  const inventory: TobItem[] = [
    createItemFromTemplate(idGen, findTpl('Salve Injector')),
  ];

  let startingBits = 0;
  let startingWater = 48;
  const ammoPool: Record<AmmoKind, number> = { arrow: 0, slug: 0, cell: 0 };

  // Calling / Caste tailored starting gear & unlocked skill
  const roleId = isTrueKin ? caste! : calling!;
  if (roleId === 'marauder') {
    if (rHand) rHand.equipped = createItemFromTemplate(idGen, findTpl('Folded Carbide Battleaxe'));
    if (torso) torso.equipped = createItemFromTemplate(idGen, findTpl('Salt-Cured Leather'));
    if (missileSlot) missileSlot.equipped = createItemFromTemplate(idGen, findTpl('Short Bow'));
    ammoPool.arrow += 18;
    starterSkills.push('axe_cleave');
  } else if (roleId === 'gunslinger') {
    if (rHand) rHand.equipped = createItemFromTemplate(idGen, findTpl('Bronze Dagger'));
    if (torso) torso.equipped = createItemFromTemplate(idGen, findTpl('Salt-Cured Leather'));
    if (missileSlot) missileSlot.equipped = createItemFromTemplate(idGen, findTpl('Issachar Rifle'));
    ammoPool.slug += 24;
    starterSkills.push('short_blade_flurry');
  } else if (roleId === 'warden') {
    if (rHand) rHand.equipped = createItemFromTemplate(idGen, findTpl('Carbide Longblade'));
    if (lHand) lHand.equipped = createItemFromTemplate(idGen, findTpl('Buckler of Ribs'));
    if (torso) torso.equipped = createItemFromTemplate(idGen, findTpl('Chitin Carapace'));
    if (missileSlot) missileSlot.equipped = createItemFromTemplate(idGen, findTpl('Short Bow'));
    ammoPool.arrow += 18;
    starterSkills.push('long_blade_stance');
  } else if (roleId === 'pilgrim') {
    if (rHand) rHand.equipped = createItemFromTemplate(idGen, findTpl('Iron Cudgel'));
    if (torso) torso.equipped = createItemFromTemplate(idGen, findTpl('Salt-Cured Leather'));
    if (missileSlot) missileSlot.equipped = createItemFromTemplate(idGen, findTpl('Short Bow'));
    ammoPool.arrow += 16;
    inventory.push(createItemFromTemplate(idGen, findTpl('Oakhaven Recoiler')));
    inventory.push(createItemFromTemplate(idGen, findTpl('Glow-Cap Fungus')));
    starterSkills.push('cudgel_slam');
  } else if (roleId === 'tinker') {
    if (rHand) rHand.equipped = createItemFromTemplate(idGen, findTpl('Iron Short Sword'));
    if (torso) torso.equipped = createItemFromTemplate(idGen, findTpl('Salt-Cured Leather'));
    if (missileSlot) missileSlot.equipped = createItemFromTemplate(idGen, findTpl('Laser Pistol'));
    ammoPool.cell += 14;
    startingBits = 6;
    inventory.push(createItemFromTemplate(idGen, findTpl('Freeze Grenade')));
    inventory.push(createItemFromTemplate(idGen, findTpl('Acid Flask')));
  } else if (roleId === 'nomad') {
    if (rHand) rHand.equipped = createItemFromTemplate(idGen, findTpl('Bone Cleaver'));
    if (torso) torso.equipped = createItemFromTemplate(idGen, findTpl('Salt-Cured Leather'));
    if (feet) feet.equipped = createItemFromTemplate(idGen, findTpl('Stalker Wraps'));
    if (missileSlot) missileSlot.equipped = createItemFromTemplate(idGen, findTpl('Short Bow'));
    ammoPool.arrow += 20;
    startingWater += 24;
    inventory.push(createItemFromTemplate(idGen, findTpl('Sun-Dried Jerky')));
    inventory.push(createItemFromTemplate(idGen, findTpl('Cured Brine Salt')));
  } else if (roleId === 'apothecary') {
    if (rHand) rHand.equipped = createItemFromTemplate(idGen, findTpl('Bronze Dagger'));
    if (torso) torso.equipped = createItemFromTemplate(idGen, findTpl('Salt-Cured Leather'));
    if (missileSlot) missileSlot.equipped = createItemFromTemplate(idGen, findTpl('Short Bow'));
    ammoPool.arrow += 14;
    inventory.push(createItemFromTemplate(idGen, findTpl('Salve Injector')));
    inventory.push(createItemFromTemplate(idGen, findTpl('Salve Injector')));
    inventory.push(createItemFromTemplate(idGen, findTpl('Glow-Cap Fungus')));
    inventory.push(createItemFromTemplate(idGen, findTpl('Witchwood Bark')));
  } else if (roleId === 'hydrarch') {
    if (rHand) rHand.equipped = createItemFromTemplate(idGen, findTpl('Iron Cudgel'));
    if (torso) torso.equipped = createItemFromTemplate(idGen, findTpl('Salt-Cured Leather'));
    if (missileSlot) missileSlot.equipped = createItemFromTemplate(idGen, findTpl('Issachar Rifle'));
    ammoPool.slug += 12;
    startingWater += 30;
    starterSkills.push('cudgel_slam');
  } else if (roleId === 'praetorian') {
    if (rHand) rHand.equipped = createItemFromTemplate(idGen, findTpl('Carbide Longblade'));
    if (lHand) lHand.equipped = createItemFromTemplate(idGen, findTpl('Buckler of Ribs'));
    if (torso) torso.equipped = createItemFromTemplate(idGen, findTpl('Carbide Plate'));
    if (missileSlot) missileSlot.equipped = createItemFromTemplate(idGen, findTpl('Issachar Rifle'));
    ammoPool.slug += 16;
    starterSkills.push('long_blade_stance');
  } else if (roleId === 'artifex') {
    if (rHand) rHand.equipped = createItemFromTemplate(idGen, findTpl('Iron Short Sword'));
    if (torso) torso.equipped = createItemFromTemplate(idGen, findTpl('Salt-Cured Leather'));
    if (missileSlot) missileSlot.equipped = createItemFromTemplate(idGen, findTpl('Laser Pistol'));
    ammoPool.cell += 16;
    startingBits = 8;
    inventory.push(createItemFromTemplate(idGen, findTpl('Freeze Grenade')));
    inventory.push(createItemFromTemplate(idGen, findTpl('Oakhaven Recoiler')));
  } else if (roleId === 'syzygyrior') {
    if (rHand) rHand.equipped = createItemFromTemplate(idGen, findTpl('Iron Short Sword'));
    if (lHand) lHand.equipped = createItemFromTemplate(idGen, findTpl('Iron Short Sword'));
    if (torso) torso.equipped = createItemFromTemplate(idGen, findTpl('Salt-Cured Leather'));
    if (feet) feet.equipped = createItemFromTemplate(idGen, findTpl('Stalker Wraps'));
    if (missileSlot) missileSlot.equipped = createItemFromTemplate(idGen, findTpl('Short Bow'));
    ammoPool.arrow += 16;
    starterSkills.push('short_blade_flurry');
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

  if (village === 'random_frontier') {
    inventory.push(createItemFromTemplate(idGen, findTpl('Sun-Dried Jerky')));
    inventory.push(createItemFromTemplate(idGen, findTpl('Cured Brine Salt')));
    startingWater += 12;
  }

  // Phase 13.2 starter vessels: same liquid totals as the old flask pool (4 oil, 2 acid / 4 apothecary).
  inventory.push(makeVesselItem(idGen, 'waterskin'));
  inventory.push(makeVesselItem(idGen, 'glass_phial', 'oil', 4));
  inventory.push(makeVesselItem(idGen, 'glass_phial', 'acid', roleId === 'apothecary' ? 4 : 2));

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
    skills: starterSkills,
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
export function pushLog(state: TobGameState, text: string, tone: LogTone = 'info'): void {
  state.logs.push({
    id: state.nextId++,
    turn: state.turn,
    // A name that brings its own article ("The Cistern-Mind") keeps just the one.
    text: text.replace(/\b([Tt])he The /g, '$1he '),
    tone,
  });
  if (state.logs.length > 140) {
    state.logs.splice(0, state.logs.length - 140);
  }
}

// ============================================================================
// Combat & Dismemberment
// ============================================================================
function rollExplodingD10Minus2(state: { rngState: number }): number {
  let total = 0;
  for (let guard = 0; guard < 8; guard++) {
    const r = randInt(state, 1, 10) - 2;
    total += r;
    if (r < 8) break;
  }
  return total;
}

function rollPenetrations(
  state: { rngState: number },
  pv: number,
  av: number,
  maxPV?: number,
  isVibro = false,
  bonusPV = 0
): number {
  return rollQudPenetrations(
    (min, max) => randInt(state, min, max),
    pv,
    av,
    maxPV,
    isVibro,
    bonusPV
  );
}

export function attemptDismember(
  state: TobGameState,
  attacker: TobActor,
  defender: TobActor
): void {
  const intact = defender.bodyParts.filter((bp) => bp.severable && !bp.severed);
  if (intact.length === 0) return;

  const victimLimb = pickOne(state, intact);
  victimLimb.severed = true;
  defender.limbGuardUntil = state.turn + LIMB_GUARD_TURNS;
  victimLimb.regrowTurns = defender.mutations.includes('regeneration') ? 30 : 0;
  // An arm takes its hand with it (and what the hand held): a pilgrim once lost the arm and kept the hand.
  if (victimLimb.slot === 'arm') {
    const hand = defender.bodyParts.find((bp) => bp.slot === 'hand' && !bp.severed && bp.label === victimLimb.label.replace(/Arm$/, 'Hand'));
    if (hand) {
      hand.severed = true;
      hand.regrowTurns = victimLimb.regrowTurns;
      if (hand.equipped) {
        if (!defender.isTemporalClone) state.groundItems.push({ ...hand.equipped, x: defender.x, y: defender.y });
        hand.equipped = null;
      }
    }
  }

  // A Fugue echo's gear is a copy of the caster's: it dissolves with the limb, never drops.
  const isEcho = Boolean(defender.isTemporalClone);
  if (victimLimb.equipped) {
    const droppedEq: TobItem = { ...victimLimb.equipped, x: defender.x, y: defender.y };
    if (!isEcho) state.groundItems.push(droppedEq);
    victimLimb.equipped = null;
  }

  const faceMeta =
    victimLimb.slot === 'face'
      ? buildSeveredFaceMeta(defender.name, defender.level, defender.isBoss, defender.isLegendary)
      : null;
  const limbItem: TobItem = {
    id: `limb-${state.nextId++}`,
    name: `${defender.name}'s Severed ${victimLimb.label}`,
    kind: 'limb',
    ...(faceMeta ? { slot: 'face' as BodyPartSlot, egoBonus: faceMeta.egoBonus } : {}),
    glyph: faceMeta ? '"' : '%',
    color: faceMeta ? '#f472b6' : '#ef4444',
    valueDrams: faceMeta ? faceMeta.valueDrams : 3,
    description: faceMeta
      ? faceMeta.description
      : `A freshly severed ${victimLimb.label.toLowerCase()} still slick with blood.`,
    x: defender.x,
    y: defender.y,
  };
  if (!isEcho) state.groundItems.push(limbItem);

  defender.bleedTurns = Math.max(defender.bleedTurns, 6);
  const cell = state.tiles[idxOf(defender.x, defender.y)];
  cell.liquid = { kind: 'blood', drams: (cell.liquid?.drams ?? 0) + randInt(state, 3, 6) };

  const atkName = attacker.isPlayer ? 'You' : `The ${attacker.name}`;
  const defPoss = defender.isPlayer ? 'your' : `the ${defender.name}'s`;
  pushLog(
    state,
    `DISMEMBERED! ${atkName} ${attacker.isPlayer ? 'sever' : 'severs'} ${defPoss} ${victimLimb.label}! It hits the stone!`,
    'damage'
  );
  state.recentPopups.push({
    x: defender.x,
    y: defender.y,
    text: `SEVERED ${victimLimb.label.toUpperCase()}!`,
    color: '#ef4444',
  });
  state.pendingAudio.push('sever');
}

function resolveSingleWeaponSwing(
  state: TobGameState,
  attacker: TobActor,
  defender: TobActor,
  weapon: WeaponProfile,
  isOffhand: boolean,
  bonusPV = 0
): void {
  if (defender.hp <= 0) return;

  if (isOutOfPhaseWith(defender, attacker) && !weapon.name.toLowerCase().includes('phase cannon')) {
    if (!isOffhand && (defender.isPlayer || attacker.isPlayer || state.visible[idxOf(defender.x, defender.y)] === 1)) {
      pushLog(
        state,
        `${attacker.isPlayer ? 'Your' : `The ${attacker.name}'s`} ${weapon.name} passes straight through ${defender.isPlayer ? 'your' : `the ${defender.name}'s`} phase-shifted body.`,
        'mutation'
      );
      state.recentPopups.push({ x: defender.x, y: defender.y, text: 'OUT OF PHASE', color: '#c084fc' });
    }
    return;
  }

  if ((defender.forceBubbleTurns ?? 0) > 0 && !canPierceForceBubble(attacker, weapon.name)) {
    const label = defender.isPlayer ? 'Your Force Bubble' : `The ${defender.name}'s chrome forcefield`;
    pushLog(state, `${label} deflects ${attacker.isPlayer ? 'your' : `${attacker.name}'s`} ${weapon.name}! (Use EMP, Normality, or Phase Cannon)`, 'mutation');
    state.recentPopups.push({ x: defender.x, y: defender.y, text: 'SHIELDED', color: '#22d3ee' });
    state.pendingAudio.push('clang');
    return;
  }

  if (defender.isPlayer && !attacker.isPlayer && defender.mutations.includes('afterimage')) {
    const chance = 0.12 + 0.02 * (getMutationRank(defender, 'afterimage') - 1);
    if (nextRand(state) < chance) {
      pushLog(state, `The ${attacker.name}'s ${weapon.name} tears through your lagging afterimage!`, 'mutation');
      state.recentPopups.push({ x: defender.x, y: defender.y, text: 'AFTERIMAGE', color: '#c4b5fd' });
      return;
    }
  }

  const agiMod = attrMod(getActorEffectiveAgi(attacker));
  const targetDV = getActorDV(defender);
  const targetAV = getActorAV(defender);

  // Skill: Parry. A long blade in the player's hand turns aside some melee blows.
  if (
    !weapon.isMissile &&
    !attacker.isPlayer &&
    hasSkill(defender, 'lb_parry') &&
    hasEquippedWeaponClass(defender, 'long_blade') &&
    nextRand(state) < ((defender.stance ?? 'dueling') === 'defensive' ? 0.25 : 0.15)
  ) {
    pushLog(state, `You parry the ${attacker.name}'s ${weapon.name}!`, 'combat');
    state.recentPopups.push({ x: defender.x, y: defender.y, text: 'PARRY', color: '#93c5fd' });
    state.pendingAudio.push('clang');
    return;
  }

  const d20 = randInt(state, 1, 20);
  const modded = (mod: WeaponModKind) => Boolean(weapon.mods?.includes(mod));
  const critFloor = modded('masterwork') || Boolean(weapon.expandedCrit) ? 19 : 20;
  const isCrit = d20 >= critFloor;
  const isFumble = d20 === 1;
  const hitRoll = d20 + agiMod + weapon.hitBonus - (isOffhand ? getOffhandTerms(attacker, weapon).penalty : 0);

  const atkName = attacker.isPlayer ? 'You' : `The ${attacker.name}`;
  const defName = defender.isPlayer ? 'you' : `the ${defender.name}`;
  const isPlayerInvolved =
    attacker.isPlayer || defender.isPlayer || Boolean(attacker.isFollower) || Boolean(defender.isFollower);
  const isObserved =
    isPlayerInvolved ||
    state.visible[idxOf(attacker.x, attacker.y)] === 1 ||
    state.visible[idxOf(defender.x, defender.y)] === 1;

  if (isFumble || (!isCrit && hitRoll < targetDV)) {
    if (!isOffhand && isObserved) {
      pushLog(
        state,
        `${atkName} ${attacker.isPlayer ? 'miss' : 'misses'} ${defName} (${hitRoll} vs DV ${targetDV}).`,
        'info'
      );
      state.recentPopups.push({ x: defender.x, y: defender.y, text: 'MISS', color: '#94a3b8' });
      if (isPlayerInvolved) state.pendingAudio.push('miss');
    }
    return;
  }

  const extraPV = bonusPV + (isCrit ? 2 : 0);
  let pens = rollPenetrations(
    state,
    weapon.uncappedPV ?? weapon.pv,
    targetAV,
    weapon.maxPV,
    Boolean(weapon.isVibro),
    extraPV
  );
  if (isCrit && pens === 0) pens = 1;
  if (weapon.isVibro && pens > 0 && targetAV >= 6 && isObserved) {
    pushLog(state, `${weapon.name} harmonizes straight through AV ${targetAV} (x${pens})!`, 'mutation');
  }

  if (pens === 0) {
    if (isObserved) {
      pushLog(
        state,
        `${atkName} ${attacker.isPlayer ? 'strike' : 'strikes'} ${defName}, failing to pierce AV ${targetAV}!`,
        'info'
      );
      state.recentPopups.push({ x: defender.x, y: defender.y, text: 'CLANG', color: '#cbd5e1' });
      if (isPlayerInvolved) state.pendingAudio.push('clang');
    }
    return;
  }

  let totalDmg = 0;
  for (let p = 0; p < pens; p++) {
    for (let d = 0; d < weapon.diceCount; d++) {
      totalDmg += randInt(state, 1, weapon.diceSides);
    }
    totalDmg += weapon.dmgBonus;
  }
  // Skill trees: damage against a foe already in trouble.
  if (attacker.isPlayer) {
    const reeling = defender.bleedTurns > 0 || (defender.stunTurns ?? 0) > 0 || (defender.freezeTurns ?? 0) > 0;
    if (weapon.weaponClass === 'short_blade' && hasSkill(attacker, 'sb_backstab') && reeling) totalDmg += 3;
    if (weapon.weaponClass === 'cudgel' && hasSkill(attacker, 'cg_shatterer') && (defender.stunTurns ?? 0) > 0) totalDmg += 3;
    if (weapon.isMissile && hasSkill(attacker, 'ar_kill_shot') && isBelowHpFraction(defender, 0.5)) totalDmg += 3;
  }
  totalDmg = Math.max(1, totalDmg);

  defender.hp -= totalDmg;
  defender.hitFlash = 1;

  // Phase 23: a rusting touch corrodes the armour it strikes, and the metal that strikes it.
  if (!attacker.isPlayer) {
    const touch = getRustTouchChance(attacker.name);
    if (touch > 0) rustActorGear(state, defender, touch, ['body', 'arm', 'head', 'face', 'back', 'feet'], `The ${attacker.name}'s touch`);
  }
  if (!defender.isPlayer) {
    const hide = getRustTouchChance(defender.name);
    if (hide > 0) rustWieldedWeapon(state, attacker, weapon.name, hide, `The ${defender.name}'s hide`);
  }

  if (defender.isPlayer && !attacker.isPlayer && defender.mutations.includes('ember_blood') && attacker.hp > 0) {
    const burn = randInt(state, 1, 4) + getMutationRank(defender, 'ember_blood');
    attacker.hp -= burn;
    attacker.hitFlash = 1;
    attacker.temp = (attacker.temp ?? 25) + 30;
    state.recentPopups.push({ x: attacker.x, y: attacker.y, text: `-${burn} EMBER`, color: '#fb923c' });
    pushLog(state, `Your smouldering blood spatters the ${attacker.name} (-${burn} HP)!`, 'mutation');
    if (attacker.hp <= 0) handleEnemyDeath(state, attacker, defender);
  }

  if (modded('electrified')) {
    const voltDmg = absorbShock(state, defender, randInt(state, 1, 4));
    defender.hp -= voltDmg;
    if (isObserved) {
      state.recentPopups.push({ x: defender.x, y: defender.y, text: `-${voltDmg} VOLT`, color: '#38bdf8' });
    }
    const underTile = state.tiles[idxOf(defender.x, defender.y)];
    if (isConductiveLiquid(underTile?.liquid)) {
      const arcTargets = [state.player, ...state.enemies].filter(
        (a) =>
          a.id !== defender.id &&
          a.id !== attacker.id &&
          a.hp > 0 &&
          Math.max(Math.abs(a.x - defender.x), Math.abs(a.y - defender.y)) <= 2 &&
          isConductiveLiquid(state.tiles[idxOf(a.x, a.y)]?.liquid)
      );
      for (const arcT of arcTargets) {
        const arcDmg = absorbShock(state, arcT, randInt(state, 2, 5));
        arcT.hp -= arcDmg;
        if (isObserved || arcT.isPlayer) {
          pushLog(state, `Current arcs across the liquid pool into ${arcT.isPlayer ? 'you' : arcT.name} (-${arcDmg} HP)!`, 'mutation');
          state.recentPopups.push({ x: arcT.x, y: arcT.y, text: `-${arcDmg} ARC`, color: '#67e8f9' });
        }
        if (!arcT.isPlayer && arcT.hp <= 0) handleEnemyDeath(state, arcT, attacker);
      }
    }
  }
  if (modded('serrated') && defender.hp > 0 && nextRand(state) < 0.45) {
    defender.bleedTurns = Math.max(defender.bleedTurns, 3);
    if (isObserved) state.recentPopups.push({ x: defender.x, y: defender.y, text: 'SERRATED BLEED', color: '#f87171' });
  }
  if (
    weapon.bleedChance !== undefined &&
    defender.hp > 0 &&
    (weapon.bleedChance >= 1 || nextRand(state) < weapon.bleedChance)
  ) {
    defender.bleedTurns = Math.max(defender.bleedTurns, weapon.bleedTurns ?? 3);
    if (isObserved) state.recentPopups.push({ x: defender.x, y: defender.y, text: 'GORED', color: '#f87171' });
  }
  if (modded('flaming') || weapon.name.includes('Laser')) {
    defender.temp = (defender.temp ?? 25) + 45;
    const lit = attacker.isPlayer || attacker.isFollower ? undefined : attacker.id;
    defender.burnBy = lit;
    const tileUnder = state.tiles[idxOf(defender.x, defender.y)];
    if (tileUnder.liquid?.kind === 'oil') {
      tileUnder.fireTurns = Math.max(tileUnder.fireTurns ?? 0, 6);
      tileUnder.fireBy = lit;
      pushLog(state, 'The oil pool beneath them erupts into flame!', 'crit');
    }
    if (defender.temp >= 100) {
      defender.burnTurns = Math.max(defender.burnTurns ?? 0, 3);
      pushLog(state, `${defender.isPlayer ? 'You catch' : `The ${defender.name} catches`} fire!`, 'damage');
    }
  }
  if (modded('freezing')) {
    defender.temp = (defender.temp ?? 25) - 45;
    if (defender.temp <= -20) {
      defender.freezeTurns = Math.max(defender.freezeTurns ?? 0, 2);
      pushLog(state, `${defender.isPlayer ? 'You freeze' : `The ${defender.name} freezes`} solid!`, 'mutation');
    }
  }

  if (pens >= 2) {
    const cell = state.tiles[idxOf(defender.x, defender.y)];
    if (!cell.liquid) {
      cell.liquid = { kind: 'blood', drams: randInt(state, 2, 5) };
    }
  }

  // Phase 2.2: Weapon-Class Skill Procs
  if (defender.hp > 0 && attacker.isPlayer) {
    if (weapon.weaponClass === 'axe' && attacker.skills?.includes('axe_cleave') && nextRand(state) < (hasSkill(attacker, 'axe_headsman') ? 0.8 : 0.55)) {
      const nextPen = Math.min(hasSkill(attacker, 'axe_headsman') ? 8 : 5, (defender.cleavePenalty ?? 0) + 1);
      if (nextPen > (defender.cleavePenalty ?? 0)) {
        defender.cleavePenalty = nextPen;
        pushLog(state, `Your ${weapon.name} cleaves ${defName}'s armor (-1 AV, total -${nextPen})!`, 'crit');
        state.recentPopups.push({ x: defender.x, y: defender.y, text: 'CLEAVE -1 AV', color: '#f97316' });
      }
    } else if (
      weapon.weaponClass === 'short_blade' &&
      attacker.skills?.includes('short_blade_flurry') &&
      nextRand(state) < (hasSkill(attacker, 'sb_rapid_jab') ? 0.7 : 0.45)
    ) {
      defender.bleedTurns = Math.max(defender.bleedTurns, 3);
      pushLog(state, `Your ${weapon.name} opens a bleeding gash on ${defName}!`, 'combat');
      state.recentPopups.push({ x: defender.x, y: defender.y, text: 'BLEED', color: '#f87171' });
    } else if (
      weapon.weaponClass === 'cudgel' &&
      attacker.skills?.includes('cudgel_slam') &&
      nextRand(state) < (hasSkill(attacker, 'cg_concussive') ? 0.6 : 0.4)
    ) {
      const stun = hasSkill(attacker, 'cg_concussive') ? 3 : 2;
      defender.stunTurns = Math.max(defender.stunTurns ?? 0, stun);
      pushLog(state, `Your ${weapon.name} slams ${defName}, stunning them for ${stun} turns!`, 'crit');
      state.recentPopups.push({ x: defender.x, y: defender.y, text: 'STUNNED!', color: '#fde047' });
    }
  }

  const critTag = isCrit ? 'CRITICAL! ' : '';
  const penTag = `(x${pens})`;
  const tone: LogTone = defender.isPlayer
    ? 'damage'
    : pens >= 2 || isCrit
      ? 'crit'
      : 'combat';

  if (isObserved) {
    pushLog(
      state,
      `${critTag}${atkName} ${attacker.isPlayer ? 'hit' : 'hits'} ${defName} ${penTag} with ${weapon.name} for ${totalDmg} damage!`,
      tone
    );

    state.recentPopups.push({
      x: defender.x,
      y: defender.y,
      text: `-${totalDmg}${pens > 1 ? ` x${pens}` : ''}`,
      color: defender.isPlayer ? '#f87171' : pens >= 2 ? '#facc15' : '#fef08a',
    });

    if (defender.isPlayer) {
      state.pendingAudio.push('hurt');
    } else if (isPlayerInvolved) {
      state.pendingAudio.push(pens >= 2 || isCrit ? 'crit' : 'hit');
    }
  }

  // Phase 4.4: Cudgel Slam wall-smashing knockback
  if (
    defender.hp > 0 &&
    weapon.weaponClass === 'cudgel' &&
    attacker.skills?.includes('cudgel_slam') &&
    (isCrit || nextRand(state) < 0.45)
  ) {
    const kdx = Math.sign(defender.x - attacker.x);
    const kdy = Math.sign(defender.y - attacker.y);
    const kx = defender.x + kdx;
    const ky = defender.y + kdy;
    const kbResist = rollStrengthKnockbackResist(defender, attacker, () => nextRand(state), 1);
    if (kbResist.resisted) {
      pushLog(state, `${defender.name} braces hard and resists ${attacker.name}'s slam!`, 'combat');
    } else if (kx > 0 && kx < MAP_W - 1 && ky > 0 && ky < MAP_H - 1) {
      const kt = state.tiles[idxOf(kx, ky)];
      const occupied = state.enemies.some((e) => e.x === kx && e.y === ky) || (state.player.x === kx && state.player.y === ky);
      if (kt && (kt.kind === 'wall' || kt.kind === 'door' || kt.kind === 'pillar')) {
        kt.kind = 'floor';
        if ('wallHp' in kt) (kt as any).wallHp = undefined;
        defender.x = kx;
        defender.y = ky;
        defender.hp -= 8;
        state.recentPopups.push({ x: kx, y: ky, text: 'WALL SLAM -8', color: '#fb923c' });
        pushLog(state, `${attacker.name} slams ${defender.name} straight through the stone wall (+8 impact damage)!`, 'crit');
      } else if (kt && isZoneTileWalkable(kt) && !occupied) {
        defender.x = kx;
        defender.y = ky;
        pushLog(state, `${attacker.name} knocks ${defender.name} backward!`, 'combat');
      }
    }
  }

  const severChance =
    defender.hp > 0 && weapon.canDismember
      ? getSeverChance({
          crit: isCrit,
          pens,
          nanon: modded('nanon'),
          onPilgrimSide: Boolean(defender.isPlayer || defender.isFollower) && !attacker.isPlayer && !attacker.isFollower,
          guarded: (defender.limbGuardUntil ?? 0) > state.turn,
        })
      : 0;
  if (severChance >= 1 || (severChance > 0 && nextRand(state) < severChance)) {
    const aegisBlocked =
      hasCybernetic(defender, 'subdermal_aegis_weave') && (!isCrit || nextRand(state) < 0.5);
    if (aegisBlocked) {
      if (defender.isPlayer) {
        pushLog(state, 'Your Subdermal Aegis Weave turns the severing blow!', 'mutation');
        state.recentPopups.push({ x: defender.x, y: defender.y, text: 'AEGIS WARD', color: '#22d3ee' });
      }
    } else {
      attemptDismember(state, attacker, defender);
    }
  }

  if (defender.hp <= 0) {
    if (defender.isPlayer) {
      if (killPlayer(state, `Slain by ${attacker.name} in ${state.zoneName}`)) {
        pushLog(state, `You perish in the dark. (${state.deathCause})`, 'damage');
      }
    } else {
      handleEnemyDeath(state, defender, attacker);
    }
  }
}

/** True when blows aimed at `target` find nothing solid to land on. */
function isOutOfPhaseWith(target: TobActor, attacker: TobActor): boolean {
  return (target.phaseTurns ?? 0) > 0 && (attacker.phaseTurns ?? 0) <= 0;
}

function resolveMeleeAttack(
  state: TobGameState,
  attacker: TobActor,
  defender: TobActor,
  bonusPV = 0,
  isCharge = false
): void {
  // Quirk batch 6: a fight is loud; sleepers within earshot wake.
  if (state.depth === 0 && state.enemies.some((e) => e.asleep)) makeNoise(state, defender.x, defender.y, FIGHT_NOISE, false);
  if (
    attacker.isPlayer &&
    !defender.isPlayer &&
    !defender.isFollower &&
    !defender.isDormantBody &&
    !isHostileToPlayer(state, defender)
  ) {
    registerAssault(state, defender);
  }
  const weapons = getActorWeapons(attacker);
  for (let i = 0; i < weapons.length; i++) {
    if (defender.hp <= 0 || state.gameOver) break;
    const chargePV = isCharge ? weapons[i].chargePV : undefined;
    if (chargePV !== undefined) {
      // Horns lead a charge: they always swing, at full accuracy, and a piercing hit always bleeds.
      resolveSingleWeaponSwing(state, attacker, defender, { ...weapons[i], bleedChance: 1 }, false, bonusPV + chargePV);
      continue;
    }
    if (i > 0 && nextRand(state) > getOffhandTerms(attacker, weapons[i]).chance) continue;
    resolveSingleWeaponSwing(state, attacker, defender, weapons[i], i > 0, bonusPV);
  }
  endPhaseOnStrike(state, attacker);
}

/** Landing a blow takes solid hands: attacking from out of phase ends the phase. */
function endPhaseOnStrike(state: TobGameState, attacker: TobActor): void {
  if ((attacker.phaseTurns ?? 0) <= 0 || attacker.hp <= 0 || state.gameOver) return;
  attacker.phaseTurns = 0;
  if (attacker.isPlayer) pushLog(state, 'The blow drags you back into phase with the world.', 'mutation');
  settlePhaseExit(state, attacker);
}

function findOpenTileNear(state: TobGameState, fromX: number, fromY: number): { x: number; y: number } | null {
  return findPhaseExit(
    fromX,
    fromY,
    MAP_W,
    MAP_H,
    (x, y) => isWalkableTile(state.tiles[idxOf(x, y)].kind) && !getActorAt(state, x, y),
    (x, y) => {
      const t = state.tiles[idxOf(x, y)];
      return (t.fireTurns ?? 0) > 0 || t.liquid?.kind === 'acid' || t.liquid?.kind === 'lava';
    }
  );
}

/**
 * Player and `other` trade tiles. A phased player may be standing in solid rock, where an in-phase
 * creature cannot go: it steps aside to the nearest open tile instead of being entombed.
 */
function swapPlacesWithPlayer(state: TobGameState, other: TobActor): void {
  const { x: fromX, y: fromY } = state.player;
  state.player.x = other.x;
  state.player.y = other.y;
  other.x = fromX;
  other.y = fromY;
  if (isWalkableTile(state.tiles[idxOf(fromX, fromY)].kind) || (other.phaseTurns ?? 0) > 0) return;
  const aside = findOpenTileNear(state, state.player.x, state.player.y);
  if (aside) {
    other.x = aside.x;
    other.y = aside.y;
  }
}

/**
 * Call whenever an actor's phase ends, for any reason. If they are inside solid matter they are
 * shunted to the nearest open tile, for rank-reduced damage that can never kill.
 * Returns true if a shunt happened.
 */
function settlePhaseExit(state: TobGameState, actor: TobActor): boolean {
  const here = state.tiles[idxOf(actor.x, actor.y)];
  if (isWalkableTile(here.kind)) return false;
  const exit = findOpenTileNear(state, actor.x, actor.y);
  if (exit) {
    actor.x = exit.x;
    actor.y = exit.y;
  } else {
    here.kind = 'rubble';
  }
  const rank = Math.max(1, getMutationRank(actor, 'phasing'));
  const dmg = Math.min(getPhasingProfile(rank).shuntDamage, Math.max(0, actor.hp - 1));
  actor.hp -= dmg;
  actor.hitFlash = 1;
  if (actor.isPlayer) {
    pushLog(state, `PHASE COLLAPSE! Solid matter closes around you and spits you out (-${dmg} HP)!`, 'damage');
    state.pendingAudio.push('hurt');
  }
  state.recentPopups.push({ x: actor.x, y: actor.y, text: `SHUNT -${dmg}`, color: '#f87171' });
  return true;
}

/** Electrical Generation drinks part of any shock and banks it as charge. Returns the damage left. */
function absorbShock(state: TobGameState, actor: TobActor, dmg: number): number {
  const rank = getMutationRank(actor, 'electrical_generation');
  if (rank <= 0 || dmg <= 0) return dmg;
  const ab = actor.abilities.find((a) => a.id === 'electrical_generation');
  if (ab && ab.charges < ab.maxCharges) {
    actor.abilities = actor.abilities.map((a) => (a === ab ? { ...a, charges: a.charges + 1 } : a));
    state.recentPopups.push({ x: actor.x, y: actor.y, text: '+1 CHARGE', color: '#38bdf8' });
  }
  return Math.max(0, Math.round(dmg * (1 - getElectricalProfile(rank).shockResist)));
}

/** Spends the whole capacitor on every hostile in reach. Returns false (spending nothing) if none are. */
function dischargeVoltaic(state: TobGameState, source: TobActor): boolean {
  const ab = source.abilities.find((a) => a.id === 'electrical_generation');
  if (!ab || ab.charges <= 0) return false;
  const profile = getElectricalProfile(getMutationRank(source, 'electrical_generation'));
  const hits = state.enemies.filter(
    (e) =>
      e.id !== source.id &&
      isHostileToPlayer(state, e) &&
      e.hp > 0 &&
      Math.max(Math.abs(e.x - source.x), Math.abs(e.y - source.y)) <= profile.radius
  );
  if (hits.length === 0) return false;

  const spent = ab.charges;
  const cooldownLeft = applyWillpowerCooldown(source, profile.cooldown);
  source.abilities = source.abilities.map((a) =>
    a === ab ? { ...a, charges: 0, rechargeCounter: 0, cooldownLeft } : a
  );
  for (const foe of hits) {
    let dmg = 0;
    for (let c = 0; c < spent; c++) dmg += randInt(state, 1, 4) + profile.dmgPerCharge;
    foe.hp -= dmg;
    foe.hitFlash = 1;
    let stunNote = '';
    if (foe.hp > 0 && nextRand(state) < getDischargeStunChance(spent)) {
      foe.stunTurns = Math.max(foe.stunTurns ?? 0, 1);
      stunNote = ' (STUNNED)';
    }
    pushLog(
      state,
      `${source.isPlayer ? 'Your' : `${source.name}'s`} ${spent}-charge discharge jolts the ${foe.name} for ${dmg} shock damage${stunNote}!`,
      'crit'
    );
    state.recentPopups.push({ x: foe.x, y: foe.y, text: `-${dmg} ZAP`, color: '#38bdf8' });
    if (foe.hp <= 0) handleEnemyDeath(state, foe, source);
  }
  return true;
}

/** Light Manipulation's lase beam, usable by the player or an echo of them. */
function fireLaseBeam(state: TobGameState, source: TobActor, target: TobActor): boolean {
  const ab = source.abilities.find((a) => a.id === 'light_manipulation');
  if (!ab || ab.charges <= 0) return false;
  noteShot(state, source, target, 'beam', '#fde047');
  const cooldownLeft = applyWillpowerCooldown(source, MUTATION_DEFS.light_manipulation.cooldown);
  source.abilities = source.abilities.map((a) =>
    a === ab ? { ...a, charges: a.charges - 1, cooldownLeft } : a
  );
  const lRank = getEffectiveMutationRank(source, 'light_manipulation');
  const dmg = randInt(state, 1, 6) + randInt(state, 1, 6) + 1 + lRank;
  target.hp -= dmg;
  target.hitFlash = 1;
  pushLog(
    state,
    `${source.isPlayer ? 'A' : `${source.name}'s`} searing lase beam strikes the ${target.name} for ${dmg} light damage!`,
    'mutation'
  );
  state.recentPopups.push({ x: target.x, y: target.y, text: `-${dmg} LASE`, color: '#fde047' });
  state.pendingAudio.push('mutation');
  if (target.hp <= 0) handleEnemyDeath(state, target, source);
  return true;
}

function scaleKillXp(player: TobActor, xp: number): number {
  const rank = getEffectiveMutationRank(player, 'ancestral_recall');
  // Round up so even a 1 XP kill is worth more.
  return rank > 0 ? Math.ceil(xp * getRecallXpMultiplier(rank)) : xp;
}

/** Credits a kill and returns the XP actually earned. The pilot's memory counts, not the host's. */
function awardKillXp(state: TobGameState, xp: number): number {
  const gained = scaleKillXp(getPilotBody(state), xp);
  state.player.xp += gained;
  return gained;
}

/** Cashes in every level the pilgrim's XP covers. Call after any XP award, once its own log line is out. */
function settleLevelUps(state: TobGameState): void {
  while (applyPlayerLevelUp(state)) {
    // Each pass spends one level's worth of XP.
  }
}

/** Spends one attribute point. A Toughness modifier gained pays out its Max HP for every level already earned. */
export function performSpendAttribute(prev: TobGameState, key: keyof Attributes): TobGameState {
  if (prev.gameOver || prev.domination || (prev.player.attributePoints ?? 0) <= 0) return prev;
  const state = cloneForMutation(prev);
  const p = state.player;
  const oldMod = attrMod(p.attrs[key]);
  p.attrs[key] += 1;
  p.attributePoints = (p.attributePoints ?? 1) - 1;
  const retroHp = key === 'tou' && attrMod(p.attrs.tou) > oldMod ? p.level : 0;
  p.maxHp += retroHp;
  p.hp = Math.min(p.maxHp, p.hp + retroHp);
  pushLog(state, `${key.toUpperCase()} rises to ${p.attrs[key]}${retroHp ? ` (+${retroHp} Max HP)` : ''}.`, 'mutation');
  state.pendingAudio.push('mutation');
  return state;
}

function applyPlayerLevelUp(state: TobGameState): boolean {
  // A borrowed body learns nothing: XP earned while piloting is banked and goes home with the mind.
  if (state.domination) return false;
  const xpNeeded = state.player.level * 100;
  if (state.player.xp < xpNeeded) return false;
  state.player.xp -= xpNeeded;
  state.player.level += 1;
  const hpGain = Math.max(4, 5 + attrMod(state.player.attrs.tou));
  state.player.maxHp += hpGain;
  state.player.hp = Math.min(state.player.maxHp, state.player.hp + hpGain);
  // Two points on even levels, one on odd: what levels always granted, now the pilgrim's to place.
  const apGain = state.player.level % 2 === 0 ? 2 : 1;
  state.player.attributePoints = (state.player.attributePoints ?? 0) + apGain;
  const spRes = computeLevelUpSpGain(state.player.attrs.int, state.player.spRemainder ?? 0);
  const spGain = spRes.spGain;
  state.player.spRemainder = spRes.nextRemainder;
  state.player.skillPoints = (state.player.skillPoints ?? 0) + spGain;
  const gainedMp = state.player.genotype === 'mutant';
  if (gainedMp) {
    state.player.mutationPoints = (state.player.mutationPoints ?? 0) + 1;
  }
  pushLog(
    state,
    `LEVEL UP! You reach Level ${state.player.level} (+${hpGain} Max HP, +${apGain} AP, +${spGain} SP${gainedMp ? ', +1 MP' : ''} — press K).`,
    'mutation'
  );
  if (
    state.player.genotype === 'mutant' &&
    (state.player.unstableGenome ?? 0) > 0 &&
    (nextRand(state) < 0.45 || state.player.level >= 4)
  ) {
    triggerUnstableGenomeMutation(state);
  }
  return true;
}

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
function provokeActor(state: TobGameState, a: TobActor): void {
  a.provoked = true;
  a.calmTurns = 0;
  a.aiState = 'hunting';
  a.lastSeenPlayer = { x: state.player.x, y: state.player.y };
  if (state.activeTradeNpcId === a.id) state.activeTradeNpcId = null;
  if (state.activeTalkNpcId === a.id) state.activeTalkNpcId = null;
}

/** Phase 23: only those who keep goods to sell will barter. Everyone else just talks. */
export function canTradeWith(state: TobGameState, npc: TobActor): boolean {
  return Boolean(npc.isMerchant) && !npc.isFollower && !npc.provoked && !isHostileToPlayer(state, npc);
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

/** Whether the pilgrim may squeeze past this peaceful soul: beside them, and not someone who keeps a stall. */
export function canStepPast(state: TobGameState, npc: TobActor): boolean {
  if (state.gameOver || state.viewMode !== 'local' || npc.isMerchant || npc.isFollower || npc.isBoss) return false;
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

// ----------------------------------------------------------------------------
// Quirk batch 6: noticing, routines, noise and lifting (rules in tob/tobStealth.ts).
// ----------------------------------------------------------------------------
const WAKE_TURNS = 100;
const LITURGY_ID = 'act2-liturgy-strip';

/** The pilgrim stands in the dark (night above, anywhere below) with no light carried and no fire near. */
export function isPilgrimInShadow(state: TobGameState): boolean {
  return state.viewMode === 'local' && isDarkAt(state.depth, getClockPhase(state.turn)) && !isPlayerLit(state);
}

function hasDarkSight(a: TobActor): boolean {
  return Boolean(a.mutations?.includes('lantern_eyes')) || hasCybernetic(a, 'night_vision') || hasCybernetic(a, 'nocturnal_thermograph');
}

function isDarkFor(state: TobGameState, observer: TobActor): boolean {
  return state.viewMode === 'local' && isDarkAt(state.depth, getClockPhase(state.turn)) && !hasDarkSight(observer);
}

/**
 * How far `npc` first picks out the pilgrim's side right now. Stealth only decides the first sighting: a
 * creature already hunting, or hurt by anything, sees at its full range. Render-safe.
 */
export function getNpcSpotRange(state: TobGameState, npc: TobActor): number {
  if (npc.aiState === 'hunting' || npc.hp < npc.maxHp) return SPOT_RANGE;
  return getSpotRange({ faction: npc.faction, dark: isDarkFor(state, npc), lit: isPlayerLit(state), distracted: isAtWork(state, npc) });
}

function getWitnessRadius(state: TobGameState, a: TobActor): number {
  return getSpotRange({
    faction: a.faction,
    dark: isDarkFor(state, a),
    lit: isPlayerLit(state),
    distracted: isAtWork(state, a),
    base: WITNESS_RADIUS,
  });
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
function walkTowardTile(state: TobGameState, npc: TobActor, goal: number): void {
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
function followRoutine(state: TobGameState, npc: TobActor): void {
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
/** Arrival work for the zone just entered: townsfolk where the hour puts them, the Cherub's conduit. Idempotent. */
function settleOnArrival(state: TobGameState): void {
  settleRoutines(state);
  placeCherubConduit(state);
  if (state.enemies.some((e) => e.purge === 'new')) {
    for (const e of state.enemies) if (e.purge === 'new') e.purge = 'heard';
    pushLog(state, PURGE_HEARD, 'damage');
  }
}

function settleRoutines(state: TobGameState): void {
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

/**
 * A noise carried by walking distance through open ground (walls and shut doors stop it). Sleepers it
 * reaches wake; with `alertHostiles`, hostiles that had not noticed the pilgrim come to look. A feud's
 * standoff keeps to its own earshot rule.
 */
/** Post-audit: sleepers a noise this many steps from (x, y) would wake. Changes nothing; render-safe. */
export function getSleepersInEarshot(state: TobGameState, x: number, y: number, steps: number): TobActor[] {
  if (state.viewMode !== 'local' || !state.enemies.some((a) => a.asleep && a.hp > 0)) return [];
  const reach = spreadNoise(MAP_W, MAP_H, x, y, steps, (i) => isWalkableTile(state.tiles[i].kind));
  return state.enemies.filter((a) => a.asleep && a.hp > 0 && reach.has(idxOf(a.x, a.y)));
}

function makeNoise(state: TobGameState, x: number, y: number, steps: number, alertHostiles: boolean): void {
  if (state.viewMode !== 'local') return;
  const reach = spreadNoise(MAP_W, MAP_H, x, y, steps, (i) => isWalkableTile(state.tiles[i].kind));
  let woke = 0;
  for (const a of state.enemies) {
    if (a.hp <= 0 || !reach.has(idxOf(a.x, a.y))) continue;
    if (a.asleep) {
      a.asleep = false;
      a.wokeUntil = state.turn + WAKE_TURNS;
      woke++;
      if (state.visible[idxOf(a.x, a.y)] === 1) state.recentPopups.push({ x: a.x, y: a.y, text: 'AWAKE', color: '#fde68a' });
    }
    if (alertHostiles && a.aiState !== 'hunting' && !a.feud?.waiting && !a.isFollower && !a.isDormantBody && isHostileToPlayer(state, a)) {
      a.aiState = 'hunting';
      a.lastSeenPlayer = { x, y };
    }
  }
  if (woke > 0) pushLog(state, woke === 1 ? 'Someone nearby wakes with a start.' : `${woke} sleepers nearby wake with a start.`, 'info');
}

/** Why the pilgrim cannot lift from this one (null = they can try). Render-safe. */
export function getLiftRefusal(state: TobGameState, npc: TobActor): string | null {
  if (npc.hp <= 0) return 'There is no one there to lift from.';
  if (npc.isFollower) return 'You do not pick a companion’s pocket: ask for what you want.';
  if (npc.isDormantBody || state.domination?.originalBodyId === npc.id) return 'That is your own body.';
  if (npc.isBoss) return `Nothing on ${npc.name} is within a thief’s reach.`;
  if (POCKETLESS.has(npc.faction)) {
    return npc.inventory.some((it) => it.questId)
      ? `The ${npc.name} carries it in its jaws: there is no pocket to pick.`
      : `The ${npc.name} has nothing a hand could lift.`;
  }
  if (state.activeTalkNpcId === npc.id || state.activeTradeNpcId === npc.id) return 'Not while they are looking you in the eye.';
  if (isHostileToPlayer(state, npc) && (npc.aiState === 'hunting' || npc.hp < npc.maxHp)) {
    return `The ${npc.name} has seen you: there is no lifting from it now.`;
  }
  return null;
}

/** The odds of a clean lift from `npc` right now (after getLiftRefusal). Render-safe. */
export function getLiftOdds(state: TobGameState, npc: TobActor): number {
  const hands = state.player.bodyParts.filter((bp) => bp.slot === 'hand' && !bp.severed).length;
  return getLiftChance({
    agi: getActorEffectiveAgi(state.player),
    wil: npc.attrs?.wil ?? 10,
    level: npc.level ?? 1,
    asleep: npc.asleep,
    distracted: isAtWork(state, npc),
    dark: !EYELESS.has(npc.faction) && isPilgrimInShadow(state),
    extraHands: hands - 2,
  });
}

/** A water-sib who would sell the Fourth Name keeps it written on a liturgy strip, while Act II asks for it. */
function carriesLiturgy(state: TobGameState, npc: TobActor): boolean {
  if (state.fourthNameKnown || !npc.waterRitualDone || npc.bondBroken) return false;
  const act2 = state.quests?.find((q) => q.kind === 'act2' && !q.completed);
  return act2?.progress === ACT2_STEP.NAME;
}

/**
 * Lift from the person (or the unaware creature) beside you. One roll: a clean lift takes one thing from
 * their own pocket (never a stall's shelves), or a slice of their purse once; goods lifted from the peaceful
 * are stolen goods. A botch is a theft in plain sight: the mark turns, the room hears it, and a water-sib's
 * bond breaks for good (waterBondCount keeps its tally). Reaching into an ooze burns, clean or not.
 */
export function performLift(prev: TobGameState, dx: number, dy: number): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local' || (!dx && !dy) || Math.abs(dx) > 1 || Math.abs(dy) > 1) return prev;
  const markPrev = prev.enemies.find((e) => e.x === prev.player.x + dx && e.y === prev.player.y + dy && e.hp > 0);
  const why = markPrev ? getLiftRefusal(prev, markPrev) : 'There is no one there to lift from.';
  if (why || !markPrev) {
    const s = cloneForMutation(prev);
    pushLog(s, why ?? 'There is no one there to lift from.', 'info');
    return s;
  }
  const state = cloneForMutation(prev);
  const npc = state.enemies.find((e) => e.id === markPrev.id)!;
  const hostile = isHostileToPlayer(state, npc);
  const chance = getLiftOdds(state, npc);
  if (carriesLiturgy(state, npc) && !isItemInWorld(state, LITURGY_ID)) {
    npc.inventory = [
      ...npc.inventory,
      {
        id: LITURGY_ID,
        name: 'Liturgy Strip of the Fourth Reign',
        kind: 'relic',
        glyph: '~',
        color: '#fde047',
        weight: 0.1,
        valueDrams: 0,
        questId: ACT2_QUEST_ID,
        description: 'A strip of oiled linen lettered for the faithful, wound tight. The Fourth Sultan’s override name is on it.',
      },
    ];
  }
  const clean = nextRand(state) < chance;
  if (EYELESS.has(npc.faction)) {
    const burn = randInt(state, OOZE_REACH_BURN[0], OOZE_REACH_BURN[1]);
    state.player.hp -= burn;
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: `-${burn} ACID`, color: '#a3e635' });
    pushLog(state, `You reach into the ${npc.name} to the elbow; its acid bites (-${burn} HP).`, 'damage');
    rustActorGear(state, state.player, OOZE_REACH_RUST, ['hand', 'arm'], `the ${npc.name}`);
    if (state.player.hp <= 0 && killPlayer(state, `Dissolved reaching into ${npc.name}`)) return state;
  }
  if (clean) {
    const take = npc.purseLifted ? 0 : getPurseTake(npc.waterDrams ?? 0);
    const options = npc.inventory.length + (take > 0 ? 1 : 0);
    if (options === 0) {
      pushLog(state, `${npc.name}’s pockets are empty.`, 'info');
    } else {
      const k = randInt(state, 0, options - 1);
      if (k === npc.inventory.length) {
        npc.waterDrams = (npc.waterDrams ?? 0) - take;
        npc.purseLifted = true;
        state.player.waterDrams += take;
        pushLog(state, `You lift ${take} drams from ${npc.name}’s purse${npc.asleep ? ' as they sleep' : ''}, unnoticed.`, 'loot');
      } else {
        const item = npc.inventory[k];
        npc.inventory = npc.inventory.filter((_, j) => j !== k);
        const mark = !item.questId && !hostile && npc.faction !== 'player' ? npc.faction : undefined;
        const got = receiveItem(state, item, mark);
        pushLog(state, `You lift ${got} off ${npc.name}${npc.asleep ? ' as they sleep' : ''}, unnoticed.`, 'loot');
      }
      state.recentPopups.push({ x: npc.x, y: npc.y, text: 'LIFTED', color: '#a5f3fc' });
    }
  } else {
    pushLog(state, `${npc.name} catches your hand${npc.asleep ? ' as they wake' : ''}!`, 'damage');
    state.recentPopups.push({ x: npc.x, y: npc.y, text: 'CAUGHT', color: '#f87171' });
    npc.asleep = false;
    npc.wokeUntil = state.turn + WAKE_TURNS;
    if (hostile) {
      npc.aiState = 'hunting';
      npc.lastSeenPlayer = { x: state.player.x, y: state.player.y };
    } else {
      const sib = Boolean(npc.waterRitualDone) && !state.domination;
      provokeActor(state, npc);
      reportCrime(state, 'theft', { x: npc.x, y: npc.y, victimFaction: npc.faction, victimId: npc.id, thing: 'purse' }, true);
      if (sib) {
        // The oldest taboo: the bond ends for good. What they told you stays told (waterBondCount keeps its tally).
        npc.waterRitualDone = false;
        npc.bondBroken = true;
        if (npc.faction !== 'player') state.factionRep[npc.faction] = (state.factionRep[npc.faction] ?? 0) - BOND_BREAK_REP;
        pushLog(state, `"We shared water, and you put your hand in my purse." ${npc.name} will never pour for you again (-${BOND_BREAK_REP} ${getFactionDisplayName(npc.faction, state.sultans)}).`, 'damage');
      }
    }
    makeNoise(state, npc.x, npc.y, LIFT_NOISE, true);
  }
  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}

/**
 * Act I: each town's archive keeps a rubbing of one tomb Sultan's epitaph (dealArchiveRubbings: no two towns
 * share a name), set in the elder's chest (else any guarded chest, else a shelf) on arrival while the names
 * are still wanted. Taking it is theft like any guarded store. No RNG, no nextId.
 */
function placeArchiveRubbing(state: TobGameState): void {
  if (!isInSettlementTown(state)) return;
  const main = getMainQuest(state);
  if (main && (main.completed || main.progress > MAIN_STEP.NAMES)) return;
  const towns = state.overworld.filter((t) => t.biome === 'settlement').map((t) => `${t.x},${t.y}`);
  const tombs = state.sultans.filter((s) => s.historicSiteCoords).map((s) => s.index);
  const idx = dealArchiveRubbings(state.seed, towns, tombs).get(`${state.owX},${state.owY}`);
  if (idx === undefined || (state.sultanNames ?? []).includes(idx)) return;
  const id = `rubbing-${idx}`;
  if (isItemInWorld(state, id)) return;
  const elder = state.enemies.find((e) => isTownElder(state, e));
  const stores = state.tiles
    .map((t, i) => ({ t, i }))
    .filter(({ t }) => t.kind === 'furniture' && t.container?.owner && (t.feature === 'chest' || t.feature === 'shelf'));
  const pick =
    stores.find(({ t }) => t.feature === 'chest' && elder && t.container!.owner!.npcId === elder.id) ??
    stores.find(({ t }) => t.feature === 'chest') ??
    stores[0];
  const sultan = state.sultans[idx];
  if (!pick || !sultan) return;
  const rubbing: TobItem = {
    id,
    name: `Rubbing of ${sultan.name}’s Epitaph`,
    kind: 'relic',
    glyph: '?',
    color: '#e9d5ff',
    weight: 0.2,
    valueDrams: 0,
    questId: MAIN_QUEST_ID,
    rubbingOf: idx,
    description: `Charcoal on brine-paper, taken from ${sultan.name}’s tomb long ago and kept in the town’s archive. Carry it and the name is yours to speak.`,
  };
  const c = pick.t.container!;
  state.tiles[pick.i] = { ...pick.t, container: { ...c, loot: [...c.loot, rubbing] } };
  if (main?.progress === MAIN_STEP.NAMES) {
    pushLog(state, `The archive here keeps a rubbing of ${sultan.name}’s epitaph, in ${c.owner?.label ?? 'the town'}’s ${pick.t.feature}.`, 'info');
  }
}

/**
 * The Cherub's stratum hides a conduit behind one chrome bulkhead (5 acid pours or a pickaxe), set once on
 * arrival in a sealed cell off the reachable floor, chosen by hash. Torn open, it halves the Reaping's cadence
 * (never its telegraph).
 */
function placeCherubConduit(state: TobGameState): void {
  if (state.conduitPlaced || state.cherubBroken || state.viewMode !== 'local' || state.depth !== 5) return;
  if (state.overworld[owIdxOf(state.owX, state.owY)]?.landmarkId !== 'spindle_spire') return;
  if (!state.enemies.some((e) => isCherub(e))) return;
  const dirs: Array<[number, number]> = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const spots: Array<{ wall: number; cell: number }> = [];
  for (const f of getReachableFloor(state, state.player, new Set())) {
    const fx = f % MAP_W;
    const fy = Math.floor(f / MAP_W);
    for (const [dx, dy] of dirs) {
      const cx = fx + 2 * dx;
      const cy = fy + 2 * dy;
      if (cx < 1 || cy < 1 || cx >= MAP_W - 1 || cy >= MAP_H - 1) continue;
      const wall = idxOf(fx + dx, fy + dy);
      const cell = idxOf(cx, cy);
      if (state.tiles[wall].kind !== 'wall' || state.tiles[cell].kind !== 'wall') continue;
      let sealed = true;
      for (let ey = -1; ey <= 1 && sealed; ey++)
        for (let ex = -1; ex <= 1; ex++) {
          const n = idxOf(cx + ex, cy + ey);
          if ((ex || ey) && n !== wall && state.tiles[n].kind !== 'wall') sealed = false;
        }
      if (sealed) spots.push({ wall, cell });
    }
  }
  if (spots.length === 0) return;
  spots.sort((a, b) => a.wall - b.wall || a.cell - b.cell);
  const pick = spots[hashStealth(`${state.seed}|conduit`) % spots.length];
  state.tiles[pick.wall] = { ...state.tiles[pick.wall], kind: 'wall', material: 'chrome', wallHp: undefined, maxWallHp: undefined };
  state.tiles[pick.cell] = { ...state.tiles[pick.cell], kind: 'furniture', feature: 'conduit', liquid: null, container: undefined };
  state.conduitPlaced = true;
  const wx = pick.wall % MAP_W;
  const wy = Math.floor(pick.wall / MAP_W);
  const ns = wy < state.player.y - 2 ? 'north' : wy > state.player.y + 2 ? 'south' : '';
  const ew = wx < state.player.x - 2 ? 'west' : wx > state.player.x + 2 ? 'east' : '';
  const way = ns || ew ? `to the ${ns}${ns && ew ? '-' : ''}${ew}` : 'close by';
  pushLog(state, `Behind a chrome bulkhead ${way}, something hums in time with the Cherub’s halberd.`, 'mutation');
}

interface CrimeSceneInput {
  x: number;
  y: number;
  victimFaction: FactionId;
  victimId?: string;
  /** Victim or stolen thing, for the accusation line. */
  thing: string;
}

function findCrimeWitnesses(state: TobGameState, scene: CrimeSceneInput, kind?: CrimeKind) {
  return selectCrimeWitnesses(
    state.enemies.filter((a) => !a.asleep),
    {
      x: scene.x,
      y: scene.y,
      offenderX: state.player.x,
      offenderY: state.player.y,
      victimFaction: scene.victimFaction,
      victimId: scene.victimId,
      inSettlement: isInSettlementTown(state),
      rallyWholeTown: kind === 'oathbreaking',
    },
    (a) => isHostileToPlayer(state, a),
    (ax, ay, bx, by) => hasTileLineOfSight(state.tiles, MAP_W, MAP_H, ax, ay, bx, by, isSightBlocked),
    (a) => getWitnessRadius(state, a)
  );
}

/**
 * Records a crime, provokes every witness (plus wardens answering a settlement alarm) and docks
 * the wronged faction's standing when anyone saw it. Witnesses are judged BEFORE any standing
 * changes. Returns how many actors were turned against the player.
 */
function reportCrime(state: TobGameState, kind: CrimeKind, scene: CrimeSceneInput, victimSawIt = false): number {
  const { witnesses, alarmed } = findCrimeWitnesses(state, scene, kind);
  const witnessed = witnesses.length > 0 || victimSawIt;
  const isTheft = kind === 'theft' || kind === 'water_theft';
  // Quirk batch 5: done in a dominated host's body, it is the host they saw, and the host they blame.
  const host = state.domination ? state.player : null;

  if (!host && (!isTheft || witnessed)) {
    const body = getPilotBody(state);
    const rec: CrimeRecord = { ...(body.crimes ?? emptyCrimeRecord()) };
    if (kind === 'assault') rec.assaults += 1;
    else if (isTheft) rec.thefts += 1;
    else rec.murders += 1;
    rec.lastCrimeTurn = state.turn;
    body.crimes = rec;
  }

  const penalty = host ? 0 : getCrimeRepPenalty(kind, witnessed);
  if (penalty > 0 && scene.victimFaction !== 'player') {
    state.factionRep[scene.victimFaction] = (state.factionRep[scene.victimFaction] ?? 0) - penalty;
  }

  for (const a of [...witnesses, ...alarmed]) {
    provokeActor(state, a);
    if (host) a.blamesHost = host.id;
  }
  if (host && witnesses.length > 0) pushLog(state, `They know the ${host.name}'s face, not yours.`, 'mutation');

  if (witnesses.length > 0) {
    const lead = witnesses[0];
    const repNote =
      penalty > 0 && scene.victimFaction !== 'player'
        ? ` (-${penalty} ${getFactionDisplayName(scene.victimFaction, state.sultans)})`
        : '';
    pushLog(state, `${describeAccusation(kind, lead.name, scene.thing)}${repNote}`, 'damage');
    const others = witnesses.length - 1;
    if (others > 0) pushLog(state, `${others} other witness${others > 1 ? 'es turn' : ' turns'} on you.`, 'damage');
    state.recentPopups.push({
      x: lead.x,
      y: lead.y,
      text: isTheft ? 'THIEF!' : kind === 'oathbreaking' ? 'OATHBREAKER!' : 'ALARM!',
      color: '#f87171',
    });
  }
  if (alarmed.length > 0) {
    pushLog(
      state,
      `${alarmed[0].name} answers the alarm${alarmed.length > 1 ? ` with ${alarmed.length - 1} more` : ''}: "Halt, lawbreaker!"`,
      'damage'
    );
    state.recentPopups.push({
      x: alarmed[0].x,
      y: alarmed[0].y,
      text: isWardenLike(alarmed[0]) ? 'WARDEN AGGRO!' : 'RALLY!',
      color: '#f87171',
    });
  }
  return witnesses.length + alarmed.length;
}

/** The player struck a non-hostile actor: the victim and every witness turn on them. */
function registerAssault(state: TobGameState, victim: TobActor): void {
  if (victim.provoked) return;
  // A beast that drank your water and was struck for it is no victim of a crime, only of a lesson.
  if ((victim.calmTurns ?? 0) > 0) {
    provokeActor(state, victim);
    pushLog(state, `The ${victim.name} remembers what your water was worth, and turns on you.`, 'damage');
    return;
  }
  const scene: CrimeSceneInput = {
    x: victim.x,
    y: victim.y,
    victimFaction: victim.faction,
    victimId: victim.id,
    thing: victim.name,
  };
  provokeActor(state, victim);
  pushLog(state, `${victim.name} turns on you!`, 'damage');
  reportCrime(state, 'assault', scene, true);
}

/** Phase 13.3: routes kills to handleEnemyDeath (murder) and surviving peaceful victims to registerAssault. */
function finalizePlayerOffensiveHit(state: TobGameState, victim: TobActor, wasHostileBefore: boolean): void {
  if (victim.hp <= 0) {
    handleEnemyDeath(state, victim, state.player);
  } else if (!wasHostileBefore && !victim.isFollower && !victim.isDormantBody) {
    registerAssault(state, victim);
  }
}

/**
 * Phase 13.3: Resolves a hostile psionic attack (Ego vs MA) against a defender,
 * triggering Mental Mirror reflection or Cranial Faraday Lattice feedback.
 */
export function resolveHostileMentalAttack(
  state: TobGameState,
  attacker: TobActor,
  defender: TobActor,
  attackName: string,
  diceCount = 2,
  diceSides = 5
): { landed: boolean; reflected: boolean; damage: number; reflectedDamage: number } {
  const check = resolveMentalContest(attacker, defender, () => nextRand(state));
  const mirrorActive = defender.mutations.includes('mental_mirror') && (defender.mentalMirrorTurns ?? 0) > 0;
  const faraday = hasCybernetic(defender, 'cranial_faraday_lattice');

  if (mirrorActive) {
    const mm = getMentalMirrorProfile(getEffectiveMutationRank(defender, 'mental_mirror'));
    const refDmg = randInt(state, 1, 6) + mm.reflectDmgBonus;
    attacker.hp -= refDmg;
    attacker.hitFlash = 1;
    state.recentPopups.push({ x: defender.x, y: defender.y, text: 'MIRRORED!', color: '#e879f9' });
    state.recentPopups.push({ x: attacker.x, y: attacker.y, text: `-${refDmg} REFLECT`, color: '#e879f9' });
    pushLog(
      state,
      `${defender.isPlayer ? 'Your' : `${defender.name}'s`} Mental Mirror reflects ${attacker.name}'s ${attackName} back for ${refDmg} psychic damage!`,
      'mutation'
    );
    state.pendingAudio.push('mutation');
    if (!attacker.isPlayer && attacker.hp <= 0) handleEnemyDeath(state, attacker, defender);
    return { landed: false, reflected: true, damage: 0, reflectedDamage: refDmg };
  }

  if (!check.success) {
    let refDmg = 0;
    if (faraday) {
      refDmg = randInt(state, 1, 4) + 2;
      attacker.hp -= refDmg;
      attacker.hitFlash = 1;
      state.recentPopups.push({ x: attacker.x, y: attacker.y, text: `-${refDmg} FARADAY`, color: '#38bdf8' });
      if (!attacker.isPlayer && attacker.hp <= 0) handleEnemyDeath(state, attacker, defender);
    }
    if (defender.isPlayer || state.visible[idxOf(defender.x, defender.y)] === 1) {
      pushLog(
        state,
        `${defender.isPlayer ? 'Your' : `${defender.name}'s`} Mental Armor (${check.defenseMA}) repels ${attacker.name}'s ${attackName}${refDmg > 0 ? ` — Faraday feedback shocks it for ${refDmg}!` : '!'}`,
        'mutation'
      );
      state.recentPopups.push({ x: defender.x, y: defender.y, text: 'MA RESIST', color: '#c084fc' });
    }
    return { landed: false, reflected: refDmg > 0, damage: 0, reflectedDamage: refDmg };
  }

  let dmg = Math.max(0, check.margin);
  for (let i = 0; i < diceCount; i++) dmg += randInt(state, 1, diceSides);
  if (faraday) dmg = Math.max(1, Math.floor(dmg * 0.65));
  defender.hp -= dmg;
  defender.hitFlash = 1;
  let refDmg = 0;
  if (faraday) {
    refDmg = randInt(state, 1, 4) + 2;
    attacker.hp -= refDmg;
    attacker.hitFlash = 1;
    state.recentPopups.push({ x: attacker.x, y: attacker.y, text: `-${refDmg} FARADAY`, color: '#38bdf8' });
    if (!attacker.isPlayer && attacker.hp <= 0) handleEnemyDeath(state, attacker, defender);
  }
  pushLog(
    state,
    `${attacker.name}'s ${attackName} pierces ${defender.isPlayer ? 'your' : `${defender.name}'s`} mind (${check.attackScore} vs MA ${check.defenseMA}) for ${dmg} psychic damage${refDmg > 0 ? ` (Faraday shocks back for ${refDmg})` : ''}!`,
    defender.isPlayer ? 'damage' : 'combat'
  );
  state.recentPopups.push({ x: defender.x, y: defender.y, text: `-${dmg} PSY`, color: '#e879f9' });
  if (defender.isPlayer) {
    state.pendingAudio.push('hurt');
    if (defender.hp <= 0) killPlayer(state, `Mind shattered by ${attacker.name} in ${state.zoneName}`);
  } else if (defender.hp <= 0) {
    handleEnemyDeath(state, defender, attacker);
  }
  return { landed: true, reflected: refDmg > 0, damage: dmg, reflectedDamage: refDmg };
}

/**
 * Theft guard: with witnesses watching, the first attempt only warns (no time passes); the same
 * attempt repeated on the same turn goes through. Returns true when the pickup should stop here.
 */
function warnBeforeTheft(
  state: TobGameState,
  what: string,
  scene: CrimeSceneInput,
  ownerLabel: string,
  retry = 'Take it again to steal it anyway.'
): boolean {
  const { witnesses } = findCrimeWitnesses(state, scene);
  if (witnesses.length === 0) return false;
  const key = `${state.turn}:${scene.x}:${scene.y}:${what}`;
  if (state.theftWarnKey === key) return false;
  state.theftWarnKey = key;
  pushLog(
    state,
    `${/^[a-z]/.test(scene.thing) ? `The ${scene.thing}` : scene.thing} belongs to ${ownerLabel}, and ${witnesses[0].name} is watching. ${retry}`,
    'damage'
  );
  return true;
}

/**
 * Quirk batch 5: breaking up stolen goods where their owners can see is theft all over again; out of sight it
 * is only a waste. Warns first. Returns true when the act should stop here.
 */
function judgeStolenBreakup(state: TobGameState, item: TobItem, retry: string): boolean {
  if (!item.stolenFrom) return false;
  const scene: CrimeSceneInput = { x: state.player.x, y: state.player.y, victimFaction: item.stolenFrom, thing: item.name };
  if (warnBeforeTheft(state, `breakup:${item.id}`, scene, getFactionDisplayName(item.stolenFrom, state.sultans), retry)) return true;
  reportCrime(state, 'theft', scene);
  return false;
}

/** Everything a fallen companion wore, carried and had to shoot. Echoes and holograms leave nothing. */
function dropCompanionGear(state: TobGameState, npc: TobActor): void {
  if (npc.isTemporalClone || npc.aiRole === 'decoy') return;
  const gear = [...getCompanionWorn(npc), ...npc.inventory];
  for (const kind of ['arrow', 'slug', 'cell'] as const) {
    const left = npc.ammoPool?.[kind] ?? 0;
    const tpl = left > 0 ? ITEM_TEMPLATES.find((t) => t.kind === 'ammo' && t.ammoKind === kind) : undefined;
    if (tpl) gear.push({ ...createItemFromTemplate(state, tpl), ammoCount: left });
  }
  for (const bp of npc.bodyParts) bp.equipped = null;
  npc.inventory = [];
  npc.ammoPool = undefined;
  if (gear.length === 0) return;
  for (const it of gear) state.groundItems.push({ ...it, x: npc.x, y: npc.y });
  pushLog(state, `${npc.name} leaves behind ${gear.map((it) => it.name).join(', ')}.`, 'loot');
}

/** Sweeps up whoever a blast of the pilgrim's killed. Companions leave their gear, and a boss still counts as beaten. */
function clearBlastDead(state: TobGameState): void {
  for (const e of state.enemies.filter((a) => a.hp <= 0)) {
    if (e.isFollower || e.isBoss) {
      handleEnemyDeath(state, e, state.player);
      continue;
    }
    state.enemies = state.enemies.filter((a) => a.id !== e.id);
    // Packs survive the blast (an Act II guardian's part above all), as they do any other death.
    if (e.inventory.length > 0) state.groundItems.push(...e.inventory.map((it) => ({ ...it, x: e.x, y: e.y })));
    const gainedXp = awardKillXp(state, e.xpReward);
    triggerCustomMealEffect(state, 'on_kill');
    pushLog(state, `The ${e.name} is obliterated (+${gainedXp} XP).`, 'crit');
  }
}

function handleEnemyDeath(state: TobGameState, enemy: TobActor, killer?: TobActor): void {
  const isOriginalBody = state.domination?.originalBodyId === enemy.id;
  // Judged before the corpse leaves the roster and before any standing changes below.
  const wasWronged =
    !isOriginalBody &&
    !enemy.isFollower &&
    !enemy.isDormantBody &&
    enemy.faction !== 'player' &&
    // Cutting down a bounty warden who rode you down is self-defence, not murder.
    !enemy.id.startsWith('bounty-') &&
    (Boolean(enemy.provoked) || !isHostileToPlayer(state, enemy));
  state.enemies = state.enemies.filter((e) => e.id !== enemy.id);
  if (state.lockedTargetId === enemy.id) state.lockedTargetId = null;

  const creditedToPlayer = !killer || killer.isPlayer || Boolean(killer.isFollower);
  // A water-sworn companion who bleeds out or falls to a foe was not slain by you.
  const isOathbreaking =
    creditedToPlayer && Boolean(enemy.waterBonded || enemy.waterRitualDone) && (!enemy.isFollower || Boolean(killer?.isPlayer));
  // A killer-less death (bleed tick, hazard) only counts as murder if the player already wronged them.
  const isMurder = creditedToPlayer && wasWronged && (Boolean(killer) || Boolean(enemy.provoked));
  if (isMurder || isOathbreaking) {
    reportCrime(state, isOathbreaking ? 'oathbreaking' : 'murder', {
      x: enemy.x,
      y: enemy.y,
      victimFaction: enemy.faction,
      victimId: enemy.id,
      thing: enemy.name,
    });
  }
  const isObserved = creditedToPlayer || state.visible[idxOf(enemy.x, enemy.y)] === 1;
  if (creditedToPlayer) state.pendingAudio.push('kill');

  const cell = state.tiles[idxOf(enemy.x, enemy.y)];
  cell.liquid = { kind: 'blood', drams: (cell.liquid?.drams ?? 0) + randInt(state, 3, 6) };

  if (!creditedToPlayer && killer && killer.id !== enemy.id && isObserved) {
    pushLog(state, `The ${killer.name} slays the ${enemy.name}!`, 'combat');
  }

  // Taking a side in a feud: the other band sees whose side you are on, while any of them still stand.
  if (creditedToPlayer && enemy.feud && enemy.feud.rival !== 'player') {
    const { rival, key } = enemy.feud;
    const earned = state.feudAid?.[key] ?? 0;
    const aid = getFeudAid(earned);
    const witnesses = state.enemies.some((e) => e.hp > 0 && e.faction === rival && e.feud?.key === key);
    if (getSumpStratumHere(state) === 'spillway' && state.sump) patchSump(state, { spillwaySide: rival });
    if (aid > 0 && witnesses) {
      state.factionRep[rival] = (state.factionRep[rival] ?? 0) + aid;
      state.feudAid = { ...(state.feudAid ?? {}), [key]: earned + aid };
      pushLog(state, `The ${getFactionDisplayName(rival, state.sultans)} saw whose side you took (+${aid} standing).`, 'info');
    }
  }

  if (creditedToPlayer && !enemy.isFollower && enemy.faction !== 'player') {
    const standing = state.factionRep[enemy.faction] ?? 0;
    state.factionRep[enemy.faction] = standing - getKillRepCost(standing, Boolean(enemy.isLegendary));
    if (!enemy.isTemporalClone) noteQuarryKill(state, enemy);
  }
  if (!creditedToPlayer && !enemy.isTemporalClone && !enemy.isFollower) noteQuarryLostToWild(state, enemy);

  if (isOathbreaking) {
    getPilotBody(state).oathbreaker = true;
    for (const f of ALL_NON_PLAYER_FACTIONS) {
      state.factionRep[f] = (state.factionRep[f] ?? 0) - 150;
    }
    pushLog(
      state,
      `OATHBREAKER! You slew your water-sib ${enemy.name}! Every faction in Tob recoils (-150 all rep)!`,
      'damage'
    );
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'OATHBREAKER!', color: '#ef4444' });
  }

  if (creditedToPlayer && enemy.isLegendary && !enemy.isFollower) {
    const townsWereOpen = getTownGrudgeDays(state) === null;
    const ripples: string[] = [];
    for (const lf of enemy.lovedBy ?? []) {
      state.factionRep[lf] = (state.factionRep[lf] ?? 0) - 100;
      ripples.push(`-100 ${getFactionDisplayName(lf, state.sultans)}`);
    }
    for (const hf of enemy.hatedBy ?? []) {
      state.factionRep[hf] = (state.factionRep[hf] ?? 0) + 100;
      ripples.push(`+100 ${getFactionDisplayName(hf, state.sultans)}`);
    }
    if (ripples.length > 0) {
      pushLog(state, `Word of ${enemy.name}'s fall spreads: ${ripples.join(', ')}.`, 'system');
    }
    const grudge = getTownGrudgeDays(state);
    if (townsWereOpen && grudge !== null) pushLog(state, describeTownGrudge(grudge), 'damage');
  }

  const droppedPhysicalGear: TobItem[] = [];
  if (!enemy.isFollower) {
    for (const bp of enemy.bodyParts) {
      if (!bp.severed && bp.equipped) {
        droppedPhysicalGear.push({ ...bp.equipped, x: enemy.x, y: enemy.y });
        bp.equipped = null;
      }
    }
    if (droppedPhysicalGear.length > 0) {
      for (const gear of droppedPhysicalGear) {
        if (
          !isOriginalBody &&
          (gear.kind === 'weapon' || gear.kind === 'armor') &&
          gear.sultanIdx === undefined &&
          state.sultans.length > 0 &&
          nextRand(state) < 0.22
        ) {
          const s = state.sultans[randInt(state, 0, Math.min(2, state.sultans.length - 1))];
          gear.sultanIdx = s.index;
          gear.name = `Engraved ${gear.name}`;
          gear.valueDrams += 15;
          gear.loreText = s.deeds[0];
          gear.description = `${gear.description} Engraved with the sigil of ${s.name} (+100 cult standing while carried).`;
        }
        state.groundItems.push(gear);
      }
      if (isObserved) {
        pushLog(
          state,
          `${enemy.name} drops ${droppedPhysicalGear.map((g) => g.name).join(', ')}.`,
          'loot'
        );
      }
    } else if (nextRand(state) < 0.3) {
      const owTile = state.overworld[owIdxOf(state.owX, state.owY)];
      const tpl = pickWeightedItemTemplate(state, {
        depth: state.depth,
        biome: owTile?.biome,
        landmarkId: owTile?.landmarkId,
        mode: 'enemy',
      });
      if (tpl) state.groundItems.push(createItemFromTemplate(state, tpl, enemy.x, enemy.y));
    }
  }

  // A contract's lost thing on a trader's stall is not lost again with the trader.
  const stallQuestGoods = (enemy.shopStock ?? []).filter((it) => it.questId);
  if (stallQuestGoods.length > 0) {
    enemy.shopStock = enemy.shopStock!.filter((it) => !it.questId);
    enemy.inventory = [...enemy.inventory, ...stallQuestGoods];
  }
  if (!enemy.isFollower && (!enemy.isDormantBody || isOriginalBody) && enemy.inventory.length > 0) {
    for (const it of enemy.inventory) state.groundItems.push({ ...it, x: enemy.x, y: enemy.y });
    if (isObserved) pushLog(state, `${enemy.name}'s pack spills open: ${enemy.inventory.map((it) => it.name).join(', ')}.`, 'loot');
    enemy.inventory = [];
  }

  // Quirk batch 8: what is left of the body, by a hash of the seed and its id (never the RNG). It lies last in
  // the pile, so G and auto-explore take the gear first.
  if (!isOriginalBody && !enemy.isDormantBody && leavesCorpse(state.seed, corpseSourceOf(enemy))) dropCorpse(state, enemy);

  if (isOriginalBody) {
    markMindTrapped(state);
    return;
  }

  if (enemy.isFollower) {
    pushLog(state, `Your companion ${enemy.name} falls in battle!`, 'damage');
    dropCompanionGear(state, enemy);
    return;
  }

  if (enemy.bossId === 'cistern_mind' && state.sump && !state.sump.mindSilenced) {
    patchSump(state, { mindSilenced: 'broken' });
    pushLog(state, 'The Cistern-Mind comes apart along its seams. Its sluice-arms fall still, and every sluice in the sanctum stops mid-cycle. The console on the rim goes on glowing.', 'crit');
    state.pendingAudio.push('mutation');
  }
  if (isCherub(enemy)) {
    const sultanName = state.sultans[0]?.name || 'the Ancient Sultan';
    const mythicBlade: TobItem = {
      id: `item-${state.nextId++}`,
      name: `${sultanName}'s Chrome Halberd`,
      kind: 'weapon',
      slot: 'hand',
      weaponClass: 'long_blade',
      glyph: '/',
      color: '#fde047',
      diceCount: 2,
      diceSides: 8,
      dmgBonus: 3,
      basePV: 12,
      maxPV: 16,
      hitBonus: 4,
      canDismember: true,
      mod: 'masterwork',
      valueDrams: 180,
      description: `Mythic chrome halberd claimed from the Stratum -5 Vault of ${sultanName}.`,
      x: enemy.x,
      y: enemy.y,
    };
    state.groundItems.push(mythicBlade);
    state.victory = true;
    state.victoryDismissed = false;
    state.victorySummary = `You shattered ${enemy.name} in the Stratum -5 Sultan Vault; ${mythicBlade.name} lies on the sanctum floor. Under the floor, for the first time in living memory, water is running.`;
    state.cherubBroken = true;
    pushLog(
      state,
      `VICTORY! ${enemy.name} shatters into gilded shards! Claim ${mythicBlade.name} from the sanctum floor!`,
      'crit'
    );
    state.recentPopups.push({ x: enemy.x, y: enemy.y, text: 'VAULT CONQUERED!', color: '#fde047' });
    state.pendingAudio.push('mutation');
  }

  if (nextRand(state) < 0.35) {
    const ammoTpls = ITEM_TEMPLATES.filter((it) => it.kind === 'ammo' && it.minDepth <= state.depth + 1);
    if (ammoTpls.length > 0) {
      state.groundItems.push(createItemFromTemplate(state, pickOne(state, ammoTpls), enemy.x, enemy.y));
    }
  }
  if (!creditedToPlayer) return;
  const gainedXp = awardKillXp(state, enemy.xpReward);
  triggerCustomMealEffect(state, 'on_kill');
  pushLog(state, `The ${enemy.name} collapses! (+${gainedXp} XP)`, 'loot');

  settleLevelUps(state);
}

// ============================================================================
// Active Mental Mutations
// ============================================================================
export function performUseAbility(
  prev: TobGameState,
  abilityId: MutationId,
  targetX: number,
  targetY: number
): TobGameState {
  if (prev.gameOver || !inBounds(targetX, targetY)) return prev;
  const abPrev = prev.player.abilities.find((a) => a.id === abilityId);
  if (!abPrev) return prev;
  if (abPrev.cooldownLeft > 0) return prev;
  if (abPrev.maxCharges > 0 && abPrev.charges <= 0) return prev;
  if (abilityId !== 'clairvoyance' && prev.visible[idxOf(targetX, targetY)] !== 1) {
    const s = cloneForMutation(prev);
    pushLog(s, 'You can only target tiles within your line of sight.', 'info');
    return s;
  }

  const state = cloneForMutation(prev);
  const ab = state.player.abilities.find((a) => a.id === abilityId)!;
  const def = MUTATION_DEFS[abilityId];
  const astralMutSet = new Set<MutationId>([
    'phasing',
    'force_bubble',
    'teleportation',
    'temporal_fugue',
    'light_manipulation',
    'beguiling',
    'domination',
    'kinetic_lash',
    'dread_hymn',
    'sunder_mind',
    'clairvoyance',
    'mental_mirror',
    'force_wall',
  ]);
  if (
    astralMutSet.has(abilityId) &&
    isActorUnderNormality(state.tiles[idxOf(state.player.x, state.player.y)], state.player)
  ) {
    pushLog(state, `Ontological normality collapses ${def.name} before it can manifest!`, 'info');
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'ANCHORED', color: '#cbd5e1' });
    return state;
  }

  if (abilityId === 'electrical_generation') {
    if (!dischargeVoltaic(state, state.player)) {
      pushLog(state, 'Static crawls over your skin, but no hostile is within 3 tiles. You hold the charge.', 'info');
      return state;
    }
    state.pendingAudio.push('mutation');
    state.player.energy -= 100;
    advanceScheduler(state);
    return state;
  }

  if (abilityId === 'phasing') {
    const pRank = getMutationRank(state.player, 'phasing');
    const { duration: dur, cooldown } = getPhasingProfile(pRank);
    state.player.phaseTurns = dur;
    ab.cooldownLeft = Math.max(dur + 6, applyWillpowerCooldown(state.player, cooldown));
    pushLog(
      state,
      `Your matter desynchronizes for ${dur} turns — walls, blades and bolts all pass through you. Striking will end it.`,
      'mutation'
    );
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'PHASED', color: '#c084fc' });
    state.pendingAudio.push('mutation');
    state.player.energy -= 100;
    advanceScheduler(state);
    return state;
  }

  if (abilityId === 'temporal_fugue') {
    const fRank = getMutationRank(state.player, 'temporal_fugue');
    const { cloneCount: desiredCount, duration, cooldown } = getFugueProfile(fRank);
    const dirs = [
      [1, 0], [-1, 0], [0, 1], [0, -1],
      [1, 1], [-1, 1], [1, -1], [-1, -1],
      [2, 0], [-2, 0], [0, 2], [0, -2],
    ];
    let spawned = 0;
    for (const [dx, dy] of dirs) {
      if (spawned >= desiredCount) break;
      const sx = state.player.x + dx;
      const sy = state.player.y + dy;
      if (!inBounds(sx, sy)) continue;
      if (!isWalkableTile(state.tiles[idxOf(sx, sy)].kind) || getActorAt(state, sx, sy)) continue;
      spawned++;
      const clone = buildTemporalCloneActor(
        state.player,
        sx,
        sy,
        duration,
        spawned,
        () => state.nextId++
      );
      state.enemies.push(clone);
      state.recentPopups.push({ x: sx, y: sy, text: 'FUGUE', color: '#c084fc' });
    }
    if (spawned === 0) {
      pushLog(state, 'No open space nearby to pull temporal clones through.', 'info');
      return state;
    }
    ab.cooldownLeft = Math.max(getFugueCooldownFloor(duration), applyWillpowerCooldown(state.player, cooldown));
    pushLog(
      state,
      `Timeline bifurcates! ${spawned} armed temporal clone${spawned > 1 ? 's' : ''} step beside you for ${duration} turns.`,
      'mutation'
    );
    state.pendingAudio.push('mutation');
    state.player.energy -= 100;
    advanceScheduler(state);
    return state;
  }

  if (abilityId === 'force_bubble') {
    const fRank = getMutationRank(state.player, 'force_bubble');
    const { duration: bubbleDur, cooldown: bubbleBaseCd } = getForceBubbleProfile(fRank);
    state.player.forceBubbleTurns = bubbleDur;
    ab.cooldownLeft = Math.max(
      getForceBubbleCooldownFloor(bubbleDur),
      applyWillpowerCooldown(state.player, bubbleBaseCd)
    );
    let pushed = 0;
    for (const foe of state.enemies) {
      if (foe.isFollower || foe.hp <= 0 || (foe.isMerchant && !isHostileToPlayer(state, foe))) continue;
      const dx = foe.x - state.player.x;
      const dy = foe.y - state.player.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) === 1) {
        const shoveResist = rollStrengthKnockbackResist(foe, state.player, () => nextRand(state), 2);
        if (shoveResist.resisted) {
          state.recentPopups.push({ x: foe.x, y: foe.y, text: 'BRACED', color: '#94a3b8' });
          continue;
        }
        const nx = foe.x + Math.sign(dx);
        const ny = foe.y + Math.sign(dy);
        if (inBounds(nx, ny) && isWalkableTile(state.tiles[idxOf(nx, ny)].kind) && !getActorAt(state, nx, ny)) {
          foe.x = nx;
          foe.y = ny;
          pushed++;
          state.recentPopups.push({ x: nx, y: ny, text: 'PUSHED', color: '#22d3ee' });
        }
      }
    }
    pushLog(
      state,
      `A shimmering Force Bubble expands around you for ${bubbleDur} turns${pushed > 0 ? ` (shoved ${pushed} foe${pushed > 1 ? 's' : ''} back)` : ''}!`,
      'mutation'
    );
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'FORCE BUBBLE', color: '#22d3ee' });
    state.pendingAudio.push('mutation');
    state.player.energy -= 100;
    advanceScheduler(state);
    return state;
  }

  const finishAbility = (): TobGameState => {
    state.pendingAudio.push('mutation');
    state.player.energy -= 100;
    advanceScheduler(state);
    return state;
  };

  if (abilityId === 'spore_bellows') {
    const rank = getMutationRank(state.player, 'spore_bellows');
    ab.cooldownLeft = applyWillpowerCooldown(state.player, def.cooldown);
    const hits = state.enemies.filter(
      (e) =>
        isHostileToPlayer(state, e) &&
        e.hp > 0 &&
        Math.max(Math.abs(e.x - state.player.x), Math.abs(e.y - state.player.y)) <= 2
    );
    for (const foe of hits) {
      foe.poisonTurns = Math.max(foe.poisonTurns ?? 0, 4 + rank);
      state.recentPopups.push({ x: foe.x, y: foe.y, text: 'POISONED', color: '#a3e635' });
    }
    pushLog(
      state,
      hits.length > 0
        ? `You exhale a choking green cloud. ${hits.length} foe${hits.length > 1 ? 's' : ''} gag on the spores (poisoned ${4 + rank} turns)!`
        : 'You exhale a choking green cloud. It drifts off, finding nobody to bother.',
      'mutation'
    );
    return finishAbility();
  }

  if (abilityId === 'dowsing') {
    ab.cooldownLeft = applyWillpowerCooldown(
      state.player,
      getDowsingCooldown(getEffectiveMutationRank(state.player, 'dowsing'))
    );
    let stairs = 0;
    let pools = 0;
    let caches = 0;
    for (let i = 0; i < state.tiles.length; i++) {
      const t = state.tiles[i];
      if (t.kind === 'stairs_down' || t.kind === 'stairs_up') {
        state.explored[i] = 1;
        stairs++;
      } else if (t.liquid) {
        state.explored[i] = 1;
        pools++;
      }
      if (t.isHiddenCache) {
        // Chart the walls and vault doors ringing the cache too: a lone explored floor tile in the
        // dark reads as nothing.
        const cx = i % MAP_W;
        const cy = Math.floor(i / MAP_W);
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (inBounds(cx + dx, cy + dy)) state.explored[idxOf(cx + dx, cy + dy)] = 1;
          }
        }
        state.recentPopups.push({ x: cx, y: cy, text: 'CACHE', color: '#38bdf8' });
        caches++;
      }
    }
    pushLog(
      state,
      `You still your breath and listen for water. The zone answers: ${stairs} stairway${stairs === 1 ? '' : 's'}, ${pools} pool${pools === 1 ? '' : 's'}${caches > 0 ? `, and ${caches} hollow${caches === 1 ? '' : 's'} where something is hidden` : ''}.`,
      'mutation'
    );
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'DOWSED', color: '#38bdf8' });
    return finishAbility();
  }

  if (abilityId === 'dread_hymn') {
    const baseRank = Math.max(1, state.player.mutationRanks?.dread_hymn ?? 1);
    ab.cooldownLeft = applyWillpowerCooldown(state.player, def.cooldown);
    let stunned = 0;
    let resisted = 0;
    for (const foe of state.enemies) {
      if (!isHostileToPlayer(state, foe) || foe.hp <= 0) continue;
      if (Math.max(Math.abs(foe.x - state.player.x), Math.abs(foe.y - state.player.y)) > 5) continue;
      if (state.visible[idxOf(foe.x, foe.y)] !== 1) continue;
      const contest = resolveMentalContest(state.player, foe, () => nextRand(state), {
        bonus: Math.max(0, baseRank - 1),
        defenseBonus: Math.floor(Math.max(0, (foe.level ?? 1) - 1) / 2),
      });
      if (!contest.success) {
        resisted++;
        continue;
      }
      foe.stunTurns = Math.max(foe.stunTurns ?? 0, 2);
      stunned++;
      state.recentPopups.push({ x: foe.x, y: foe.y, text: 'DREAD', color: '#a78bfa' });
    }
    pushLog(
      state,
      stunned + resisted === 0
        ? 'You hum the impossible note. The stones shiver; nothing else is close enough to hear.'
        : `You hum the impossible note. ${stunned} foe${stunned === 1 ? '' : 's'} freeze${stunned === 1 ? 's' : ''} in dread${resisted > 0 ? `; ${resisted} shake${resisted === 1 ? 's' : ''} it off` : ''}.`,
      'mutation'
    );
    return finishAbility();
  }

  if (abilityId === 'borrowed_years') {
    if (state.player.hp >= state.player.maxHp && state.player.bleedTurns <= 0) {
      pushLog(state, 'You are whole. You will not spend a year on nothing.', 'info');
      return state;
    }
    const yRank = getEffectiveMutationRank(state.player, 'borrowed_years');
    ab.cooldownLeft = applyWillpowerCooldown(state.player, getBorrowedYearsCooldown(yRank));
    const heal = Math.round(state.player.maxHp * getBorrowedYearsHealFraction(yRank));
    state.player.maxHp = Math.max(10, state.player.maxHp - 1);
    const before = state.player.hp;
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + heal);
    state.player.bleedTurns = 0;
    pushLog(
      state,
      `You spend a year you had not lived yet. Wounds close (+${state.player.hp - before} HP), and something in you is permanently older (-1 Max HP).`,
      'mutation'
    );
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: `+${state.player.hp - before} HP`, color: '#fbbf24' });
    return finishAbility();
  }

  if (abilityId === 'teleportation') {
    const tile = state.tiles[idxOf(targetX, targetY)];
    if (!isWalkableTile(tile.kind) || (tile.forceWallTurns ?? 0) > 0 || getActorAt(state, targetX, targetY)) {
      pushLog(state, 'Cannot teleport into an occupied or solid tile.', 'info');
      return state;
    }
    state.player.x = targetX;
    state.player.y = targetY;
    ab.cooldownLeft = applyWillpowerCooldown(state.player, Math.max(6, def.cooldown - (getMutationRank(state.player, 'teleportation') - 1) * 2));
    pushLog(state, 'Space folds with a dry snap—you blink across the cavern!', 'mutation');
    state.recentPopups.push({ x: targetX, y: targetY, text: 'BLINK', color: '#d8b4fe' });
    state.pendingAudio.push('mutation');
    state.player.energy -= 100;
    advanceScheduler(state);
    return state;
  }

  if (abilityId === 'cryo_glands') {
    const rank = getBaseMutationRank(state.player, 'cryo_glands');
    const prof = getCryoGlandsProfile(rank);
    const dist = Math.max(Math.abs(targetX - state.player.x), Math.abs(targetY - state.player.y));
    if (dist > prof.range) {
      pushLog(state, `Cryo Glands reach up to ${prof.range} tiles.`, 'info');
      return state;
    }
    ab.cooldownLeft = Math.max(
      getCryoGlandsCooldownFloor(prof.freezeTurns),
      applyWillpowerCooldown(state.player, prof.cooldown)
    );
    let frozenPools = 0;
    let dousedFires = 0;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const tx = targetX + dx;
        const ty = targetY + dy;
        if (!inBounds(tx, ty)) continue;
        const t = state.tiles[idxOf(tx, ty)];
        if (t.kind === 'wall' || t.kind === 'pillar' || t.kind === 'vault_door') continue;
        if ((t.fireTurns ?? 0) > 0) {
          t.fireTurns = 0;
          dousedFires++;
        }
        if (t.liquid) {
          t.iceTurns = Math.max(t.iceTurns ?? 0, prof.iceTurns);
          frozenPools++;
        }
      }
    }
    let hitCount = 0;
    const victims = [...state.enemies].filter(
      (e) => e.hp > 0 && Math.abs(e.x - targetX) <= 1 && Math.abs(e.y - targetY) <= 1
    );
    for (const foe of victims) {
      if (isOutOfPhaseWith(foe, state.player)) continue;
      if ((foe.forceBubbleTurns ?? 0) > 0) {
        state.recentPopups.push({ x: foe.x, y: foe.y, text: 'BUBBLE', color: '#22d3ee' });
        continue;
      }
      const wasHostile = isHostileToPlayer(state, foe);
      let dmg = prof.dmgBonus;
      for (let d = 0; d < prof.diceCount; d++) dmg += randInt(state, 1, prof.diceSides);
      foe.hp -= dmg;
      foe.hitFlash = 1;
      foe.burnTurns = 0;
      foe.temp = (foe.temp ?? 25) + prof.tempDelta;
      const save = rollToughnessSave(foe, 12 + rank, () => nextRand(state));
      if (!save.success) {
        foe.freezeTurns = Math.max(foe.freezeTurns ?? 0, prof.freezeTurns);
      }
      hitCount++;
      state.recentPopups.push({ x: foe.x, y: foe.y, text: `-${dmg} CRYO`, color: '#67e8f9' });
      finalizePlayerOffensiveHit(state, foe, wasHostile);
    }
    const notes: string[] = [];
    if (hitCount > 0) notes.push(`${hitCount} creature${hitCount === 1 ? '' : 's'} blasted`);
    if (frozenPools > 0) notes.push(`${frozenPools} pool${frozenPools === 1 ? '' : 's'} frozen`);
    if (dousedFires > 0) notes.push(`${dousedFires} flame${dousedFires === 1 ? '' : 's'} doused`);
    pushLog(
      state,
      `A howling cone of frost erupts at (${targetX},${targetY})${notes.length > 0 ? `: ${notes.join(', ')}` : ''}.`,
      'mutation'
    );
    return finishAbility();
  }

  if (abilityId === 'corrosive_gas') {
    const rank = getBaseMutationRank(state.player, 'corrosive_gas');
    const prof = getCorrosiveGasProfile(rank);
    ab.cooldownLeft = Math.max(
      getCorrosiveGasCooldownFloor(prof.duration),
      applyWillpowerCooldown(state.player, prof.cooldown)
    );
    let cells = 0;
    for (let dy = -prof.radius; dy <= prof.radius; dy++) {
      for (let dx = -prof.radius; dx <= prof.radius; dx++) {
        const tx = state.player.x + dx;
        const ty = state.player.y + dy;
        if (!inBounds(tx, ty)) continue;
        const t = state.tiles[idxOf(tx, ty)];
        if (!isWalkableTile(t.kind)) continue;
        t.gasTurns = Math.max(t.gasTurns ?? 0, prof.duration);
        t.gasDmg = Math.max(t.gasDmg ?? 0, prof.dmgPerTurn);
        cells++;
      }
    }
    let hitCount = 0;
    const victims = [...state.enemies].filter(
      (e) =>
        e.hp > 0 &&
        Math.abs(e.x - state.player.x) <= prof.radius &&
        Math.abs(e.y - state.player.y) <= prof.radius
    );
    for (const foe of victims) {
      if (isOutOfPhaseWith(foe, state.player)) continue;
      if ((foe.forceBubbleTurns ?? 0) > 0 || hasCybernetic(foe, 'filter_lung') || foe.mutations.includes('corrosive_gas')) continue;
      const wasHostile = isHostileToPlayer(state, foe);
      const dmg = hasRespiratorGear(foe) ? Math.max(1, Math.floor(prof.dmgPerTurn / 2)) : prof.dmgPerTurn;
      foe.hp -= dmg;
      foe.hitFlash = 1;
      hitCount++;
      state.recentPopups.push({ x: foe.x, y: foe.y, text: `-${dmg} GAS`, color: '#a3e635' });
      finalizePlayerOffensiveHit(state, foe, wasHostile);
    }
    pushLog(
      state,
      `You vent a hissing corrosive cloud across ${cells} tiles for ${prof.duration} turns${hitCount > 0 ? ` (${hitCount} seared)` : ''}!`,
      'mutation'
    );
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'CORROSIVE GAS', color: '#a3e635' });
    return finishAbility();
  }

  if (abilityId === 'clairvoyance') {
    const effRank = getEffectiveMutationRank(state.player, 'clairvoyance');
    const prof = getClairvoyanceProfile(effRank);
    ab.cooldownLeft = Math.max(
      getClairvoyanceCooldownFloor(prof.duration),
      applyWillpowerCooldown(state.player, prof.cooldown)
    );
    state.clairvoyance = { x: targetX, y: targetY, radius: prof.radius, turnsLeft: prof.duration };
    applyClairvoyanceToFov(state);
    noteSoundingByMind(state);
    pushLog(
      state,
      `Your mind peels back the stone around (${targetX},${targetY}) — radius ${prof.radius} revealed for ${prof.duration} turns.`,
      'mutation'
    );
    state.recentPopups.push({ x: targetX, y: targetY, text: 'SCRIED', color: '#c084fc' });
    return finishAbility();
  }

  if (abilityId === 'mental_mirror') {
    const effRank = getEffectiveMutationRank(state.player, 'mental_mirror');
    const prof = getMentalMirrorProfile(effRank);
    state.player.mentalMirrorTurns = prof.duration;
    ab.cooldownLeft = Math.max(
      getMentalMirrorCooldownFloor(prof.duration),
      applyWillpowerCooldown(state.player, prof.cooldown)
    );
    pushLog(
      state,
      `You polish your psychic shell into a Mental Mirror for ${prof.duration} turns (+${prof.activeMA} bonus MA, reflects hostile psionics).`,
      'mutation'
    );
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'MIRROR UP', color: '#e879f9' });
    return finishAbility();
  }

  if (abilityId === 'force_wall') {
    const effRank = getEffectiveMutationRank(state.player, 'force_wall');
    const prof = getForceWallProfile(effRank);
    const dx = targetX - state.player.x;
    const dy = targetY - state.player.y;
    const perpX = Math.abs(dx) >= Math.abs(dy) ? 0 : 1;
    const perpY = Math.abs(dx) >= Math.abs(dy) ? 1 : 0;
    const half = Math.floor(prof.length / 2);
    let placed = 0;
    for (let offset = -half; offset <= half; offset++) {
      const wx = targetX + perpX * offset;
      const wy = targetY + perpY * offset;
      if (!inBounds(wx, wy)) continue;
      const t = state.tiles[idxOf(wx, wy)];
      if (!isWalkableTile(t.kind) || (t.normalityTurns ?? 0) > 0 || getActorAt(state, wx, wy)) continue;
      t.forceWallTurns = Math.max(t.forceWallTurns ?? 0, prof.duration);
      placed++;
    }
    if (placed === 0) {
      pushLog(state, 'No clear tiles to anchor a Force Wall there.', 'info');
      return state;
    }
    ab.cooldownLeft = Math.max(
      getForceWallCooldownFloor(prof.duration),
      applyWillpowerCooldown(state.player, prof.cooldown)
    );
    pushLog(
      state,
      `A shimmering ${placed}-tile Force Wall snaps across the passage for ${prof.duration} turns.`,
      'mutation'
    );
    state.recentPopups.push({ x: targetX, y: targetY, text: 'FORCE WALL', color: '#22d3ee' });
    return finishAbility();
  }

  const targetEnemy = state.enemies.find((e) => e.x === targetX && e.y === targetY);
  if (!targetEnemy) {
    pushLog(state, 'No creature stands on that tile.', 'info');
    return state;
  }

  if (abilityId === 'kinetic_lash') {
    if (targetEnemy.isFollower || (targetEnemy.isMerchant && !isHostileToPlayer(state, targetEnemy))) {
      pushLog(state, `You cannot bring yourself to hurl ${targetEnemy.name}.`, 'info');
      return state;
    }
    const rank = getEffectiveMutationRank(state.player, 'kinetic_lash');
    const sx = Math.sign(targetEnemy.x - state.player.x);
    const sy = Math.sign(targetEnemy.y - state.player.y);
    ab.cooldownLeft = applyWillpowerCooldown(state.player, def.cooldown);
    const brace = rollStrengthKnockbackResist(targetEnemy, state.player, () => nextRand(state), 1);
    const maxSteps = brace.resisted ? 1 : 3;
    let moved = 0;
    let slammed = false;
    for (let step = 0; step < maxSteps; step++) {
      const nx = targetEnemy.x + sx;
      const ny = targetEnemy.y + sy;
      if (
        !inBounds(nx, ny) ||
        !isZoneTileWalkable(state.tiles[idxOf(nx, ny)]) ||
        getActorAt(state, nx, ny)
      ) {
        slammed = true;
        break;
      }
      targetEnemy.x = nx;
      targetEnemy.y = ny;
      moved++;
    }
    if (slammed) {
      const dmg = randInt(state, 1, 4) + randInt(state, 1, 4) + rank;
      targetEnemy.hp -= dmg;
      targetEnemy.hitFlash = 1;
      targetEnemy.stunTurns = Math.max(targetEnemy.stunTurns ?? 0, 1);
      state.recentPopups.push({ x: targetEnemy.x, y: targetEnemy.y, text: `-${dmg} SLAM`, color: '#e879f9' });
      pushLog(state, `A kinetic lash hurls the ${targetEnemy.name} ${moved} tile${moved === 1 ? '' : 's'} into an obstacle for ${dmg} damage (stunned)!`, 'mutation');
      if (targetEnemy.hp <= 0) handleEnemyDeath(state, targetEnemy);
    } else {
      state.recentPopups.push({ x: targetEnemy.x, y: targetEnemy.y, text: 'HURLED', color: '#e879f9' });
      pushLog(state, `A kinetic lash flings the ${targetEnemy.name} ${moved} tiles away!`, 'mutation');
    }
    return finishAbility();
  }

  if (abilityId === 'light_manipulation') {
    const shot = checkShot(state, state.player, targetX, targetY, 'beam');
    if (shot.verdict === 'wall' || shot.verdict === 'friend') {
      pushLog(state, `No clear line for the beam: ${shot.what} is in the way.`, 'info');
      return state;
    }
    const struck = shot.blocker ?? targetEnemy;
    if (shot.blocker) pushLog(state, `The ${struck.name} stands in the beam's path.`, 'info');
    if (!struck.isFollower && !struck.isDormantBody && !isHostileToPlayer(state, struck)) registerAssault(state, struck);
    fireLaseBeam(state, state.player, struck);
    state.player.energy -= 100;
    advanceScheduler(state);
    return state;
  }

  if (abilityId === 'sunder_mind') {
    if (targetEnemy.isFollower || targetEnemy.isDormantBody) {
      pushLog(state, `You will not sunder ${targetEnemy.name}'s mind.`, 'info');
      return state;
    }
    if (targetEnemy.aiRole === 'turret') {
      pushLog(state, `There is no mind inside the ${targetEnemy.name} to sunder.`, 'info');
      return state;
    }
    const baseRank = getBaseMutationRank(state.player, 'sunder_mind');
    const effRank = getEffectiveMutationRank(state.player, 'sunder_mind');
    const prof = getSunderMindProfile(effRank);
    const wasHostile = isHostileToPlayer(state, targetEnemy);
    ab.cooldownLeft = applyWillpowerCooldown(state.player, getSunderMindCooldown(baseRank));
    const check = resolveMentalContest(state.player, targetEnemy, () => nextRand(state), {
      bonus: Math.max(0, baseRank - 1),
      defenseBonus: Math.floor(Math.max(0, (targetEnemy.level ?? 1) - 1) / 2),
    });
    if (!check.success) {
      pushLog(
        state,
        `${targetEnemy.name}'s mental armor shrugs off your Sunder Mind (${check.attackScore} vs MA ${check.defenseMA})!`,
        'info'
      );
      state.recentPopups.push({ x: targetEnemy.x, y: targetEnemy.y, text: 'MA RESIST', color: '#c084fc' });
      return finishAbility();
    }
    let dmg = prof.dmgBonus;
    for (let d = 0; d < prof.diceCount; d++) dmg += randInt(state, 1, prof.diceSides);
    targetEnemy.hp -= dmg;
    targetEnemy.hitFlash = 1;
    targetEnemy.maPenalty = Math.max(targetEnemy.maPenalty ?? 0, prof.maShred);
    targetEnemy.maPenaltyTurns = Math.max(targetEnemy.maPenaltyTurns ?? 0, prof.shredTurns);
    state.recentPopups.push({ x: targetEnemy.x, y: targetEnemy.y, text: `-${dmg} SUNDER`, color: '#e879f9' });
    pushLog(
      state,
      `You drive a psychic lance through ${targetEnemy.name}'s mind (${check.attackScore} vs MA ${check.defenseMA}) for ${dmg} damage (-${prof.maShred} MA for ${prof.shredTurns}t)!`,
      'mutation'
    );
    finalizePlayerOffensiveHit(state, targetEnemy, wasHostile);
    return finishAbility();
  }

  if (abilityId === 'beguiling') {
    if (targetEnemy.isFollower || targetEnemy.isMerchant || targetEnemy.isBoss || targetEnemy.isDormantBody) {
      pushLog(state, `You cannot beguile ${targetEnemy.name}.`, 'info');
      return state;
    }
    if (targetEnemy.animated?.rooted) {
      pushLog(state, `The ${targetEnemy.name} has a mind now, but no feet to follow you with.`, 'info');
      return state;
    }
    const baseRank = Math.max(1, state.player.mutationRanks?.beguiling ?? 1);
    const check = resolveMentalContest(state.player, targetEnemy, () => nextRand(state), {
      bonus: Math.max(0, baseRank - 1),
      defenseBonus: Math.floor(Math.max(0, (targetEnemy.level ?? 1) - 1) / 2),
    });
    ab.cooldownLeft = applyWillpowerCooldown(state.player, getBeguilingCooldown(baseRank));
    if (!check.success) {
      pushLog(
        state,
        `${targetEnemy.name}'s mental armor repels your beguiling (${check.attackScore} vs MA ${check.defenseMA})!`,
        'info'
      );
      state.recentPopups.push({ x: targetEnemy.x, y: targetEnemy.y, text: 'MA RESIST', color: '#c084fc' });
      return finishAbility();
    }
    const { followerCap, bonusHp } = getBeguilingProfile(getEffectiveMutationRank(state.player, 'beguiling'));
    // Only thralls count against the cap. Hired, recruited and summoned followers are untouched.
    const thralls = state.enemies
      .filter((e) => e.isFollower && e.beguiled)
      .sort((a, b) => a.beguiled!.sinceTurn - b.beguiled!.sinceTurn);
    for (const old of thralls.slice(0, Math.max(0, thralls.length - followerCap + 1))) releaseThrall(state, old);
    noteQuarrySpared(state, targetEnemy);
    targetEnemy.beguiled = { fromFaction: targetEnemy.faction, sinceTurn: state.turn, bonusHp };
    targetEnemy.isFollower = true;
    targetEnemy.faction = 'player';
    targetEnemy.maxHp += bonusHp;
    targetEnemy.hp += bonusHp;
    targetEnemy.aiState = 'idle';
    targetEnemy.lastSeenPlayer = null;
    if (state.lockedTargetId === targetEnemy.id) state.lockedTargetId = null;
    const held = state.enemies.filter((e) => e.isFollower && e.beguiled).length;
    pushLog(
      state,
      `Your ego overwhelms the ${targetEnemy.name} (${check.attackScore} vs MA ${check.defenseMA})—it now fights at your side, +${bonusHp} HP (thralls ${held}/${followerCap})! Press ' to see to its gear.`,
      'mutation'
    );
    state.recentPopups.push({ x: targetEnemy.x, y: targetEnemy.y, text: 'BEGUILED', color: '#38bdf8' });
    return finishAbility();
  }

  if (abilityId === 'domination') {
    if (state.domination) {
      pushLog(state, 'Your consciousness is already projected into a host.', 'info');
      return state;
    }
    if (targetEnemy.isFollower || targetEnemy.isMerchant || targetEnemy.isBoss || targetEnemy.isDormantBody) {
      pushLog(state, `You cannot dominate ${targetEnemy.name}.`, 'info');
      return state;
    }
    if (targetEnemy.animated?.rooted) {
      pushLog(state, `The ${targetEnemy.name} is rooted where it stands: there would be nowhere to take it.`, 'info');
      return state;
    }
    if (targetEnemy.aiRole === 'turret') {
      pushLog(state, `There is no mind inside the ${targetEnemy.name} to push out.`, 'info');
      return state;
    }
    const baseRank = Math.max(1, state.player.mutationRanks?.domination ?? 1);
    const effRank = getEffectiveMutationRank(state.player, 'domination');
    const check = resolveMentalContest(state.player, targetEnemy, () => nextRand(state), {
      bonus: Math.max(0, baseRank - 1),
      defenseBonus: Math.floor(Math.max(0, (targetEnemy.level ?? 1) - 1) / 2),
    });
    ab.cooldownLeft = applyWillpowerCooldown(state.player, getDominationCooldown(baseRank));
    if (!check.success) {
      pushLog(
        state,
        `${targetEnemy.name}'s mental armor repels your Domination (${check.attackScore} vs MA ${check.defenseMA})!`,
        'info'
      );
      state.recentPopups.push({ x: targetEnemy.x, y: targetEnemy.y, text: 'MA RESIST', color: '#c084fc' });
      return finishAbility();
    }
    const origId = state.player.id;
    const duration = getDominationDuration(effRank);
    state.domination = {
      originalBodyId: origId,
      turnsLeft: duration,
      bodyHpStart: state.player.hp,
      hostXpStart: targetEnemy.xp ?? 0,
    };
    const { nextPlayer, nextEnemies } = swapActorBodies(state.player, targetEnemy, state.enemies, true);
    state.player = detachNestedRefs(nextPlayer);
    state.enemies = nextEnemies;
    // The host starts level; finishAbility() then charges it for the turn the swap took.
    state.player.energy = 100;
    state.lockedTargetId = null;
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
      `Your mind pierces ${targetEnemy.name}'s mental armor (${check.attackScore} vs MA ${check.defenseMA}) — dominating host for ${duration} turns!`,
      'mutation'
    );
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'DOMINATED', color: '#e879f9' });
    return finishAbility();
  }

  return prev;
}

// ============================================================================
// Water Ritual & Trading
// ============================================================================
export function performWaterRitual(prev: TobGameState, npcId: string): TobGameState {
  const npcPrev = prev.enemies.find((e) => e.id === npcId);
  if (!npcPrev || npcPrev.waterRitualDone) return prev;
  if (npcPrev.bondBroken) {
    const s = cloneForMutation(prev);
    pushLog(s, `${npcPrev.name} turns the cup over and lets it run into the sand. They will never pour for you again.`, 'damage');
    return s;
  }
  if (isHostileToPlayer(prev, npcPrev)) {
    const s = cloneForMutation(prev);
    pushLog(s, `${npcPrev.name} spits on the ground. There will be no water shared between you.`, 'damage');
    return s;
  }
  if (getPilotBody(prev).oathbreaker) {
    const s = cloneForMutation(prev);
    pushLog(
      s,
      `${npcPrev.name} covers the cup with a palm: "Your last water-sib is still drying in the sand, Oathbreaker. No one in Tob will drink with you."`,
      'damage'
    );
    return s;
  }

  const factionKey = (npcPrev.faction === 'player' ? 'merchants' : npcPrev.faction) as Exclude<FactionId, 'player'>;
  const proto = FACTION_RITUAL_PROTOCOLS[factionKey] || FACTION_RITUAL_PROTOCOLS.merchants;

  if (proto.liquid === 'water') {
    if (prev.player.waterDrams < 1) {
      const s = cloneForMutation(prev);
      pushLog(s, 'You need at least 1 dram of fresh water to share the Water Ritual.', 'water');
      return s;
    }
  } else {
    const flaskAmt = getCarriedLiquidDrams(prev.player, proto.liquid);
    if (flaskAmt < 1) {
      const s = cloneForMutation(prev);
      pushLog(
        s,
        `The ${FACTION_LABELS[factionKey]} observe the ritual in ${proto.liquid} — you need 1 dram of ${proto.liquid} in a vessel.`,
        'water'
      );
      return s;
    }
  }

  const state = cloneForMutation(prev);
  const npc = state.enemies.find((e) => e.id === npcId)!;
  if (proto.liquid === 'water') {
    state.player.waterDrams -= 1;
  } else {
    drawCarriedLiquid(state, proto.liquid, 1);
  }

  npc.waterRitualDone = true;
  npc.waterBonded = true;
  const socialCheck = resolveMentalContest(state.player, npc, () => nextRand(state));
  const persuasionBonus = socialCheck.success ? Math.min(40, 10 + Math.max(0, socialCheck.margin) * 5) : 0;
  const repGain = (state.player.oathbreaker ? 50 : 100) + persuasionBonus;
  state.factionRep[npc.faction] = (state.factionRep[npc.faction] ?? 0) + repGain;
  if (persuasionBonus > 0) {
    pushLog(state, `Your poise impresses ${npc.name} (+${persuasionBonus} persuasion rep).`, 'water');
  }
  state.player.maxHp += 2;
  state.player.hp = Math.min(state.player.maxHp, state.player.hp + 4);
  state.waterBondCount = (state.waterBondCount ?? 0) + 1;
  if (state.waterBondCount >= 2) {
    unlockFourthName(state, `Across shared water-bonds, ${npc.name} pieces together the Fourth Sultan’s override name for you!`, 'water');
  }

  const ripples: string[] = [];
  if (npc.isLegendary) {
    for (const lf of npc.lovedBy ?? []) {
      state.factionRep[lf] = (state.factionRep[lf] ?? 0) + 75;
      ripples.push(`+75 ${FACTION_LABELS[lf as Exclude<FactionId, 'player'>] || lf}`);
    }
    for (const hf of npc.hatedBy ?? []) {
      state.factionRep[hf] = (state.factionRep[hf] ?? 0) - 75;
      ripples.push(`-75 ${FACTION_LABELS[hf as Exclude<FactionId, 'player'>] || hf}`);
    }
  }

  pushLog(
    state,
    `"${proto.greeting}" You bond with ${npc.name} (+${repGain} ${getFactionDisplayName(npc.faction, state.sultans)} rep, +2 Max HP${ripples.length ? `; ${ripples.join(', ')}` : ''}).`,
    'water'
  );
  state.recentPopups.push({ x: npc.x, y: npc.y, text: 'WATER-SIB', color: '#38bdf8' });
  state.pendingAudio.push('drink');
  return state;
}

/** Price terms between the player and this NPC: Ego, effective faction standing, Water-Sib bond. */
export function getTradeTerms(state: TobGameState, npc: TobActor): TradeTerms {
  const effRep = buildEffectiveFactionRep(state.factionRep, state.player, state.sultans);
  const faction: FactionId = npc.faction === 'player' ? 'merchants' : npc.faction;
  // Quirk batch 5: speaking through a host, its own kind deal with one of their own, not with the pilgrim.
  const kin = Boolean(state.domination) && isKinOfHost(state.player, npc);
  // Quirk batch 7: what they make of the body in front of them, and a telepath hearing their real floor.
  const seen = (effRep[faction] ?? 0) + getBodyStandingWith(state, faction);
  return computeTradeTerms(
    attrMod(getActorEffectiveEgo(state.player)),
    kin ? Math.max(seen, KIN_TRADE_REP) : seen,
    Boolean(npc.waterRitualDone),
    !kin && getPilotBody(state).oathbreaker ? OATHBREAKER_TRADE_PENALTY : 0,
    pilgrimReadsMinds(state) ? MIND_TRADE_NUDGE : 0
  );
}

/**
 * Non-hostile dedicated merchants always barter; any other non-hostile NPC does while carrying
 * something. Provoked or faction-hostile traders refuse outright (Phase 12.3).
 */
export function canBarterWith(state: TobGameState, npc: TobActor): boolean {
  if (npc.hp <= 0 || npc.isFollower || npc.isDormantBody) return false;
  if (npc.provoked || isHostileToPlayer(state, npc)) return false;
  if (npc.isMerchant) return true;
  return !isHostileToPlayer(state, npc) && getTradeStock<TobItem>(npc).length > 0;
}

export function quoteBarterTrade(
  state: TobGameState,
  npc: TobActor,
  buyIds: string[],
  sellIds: string[]
): BarterQuote<TobItem> {
  return computeBarterQuote<TobItem>({
    stock: getTradeStock<TobItem>(npc),
    satchel: state.player.inventory.filter((it) => !it.questId && !isKnownStolen(it, npc.faction)),
    buyIds,
    sellIds,
    terms: getTradeTerms(state, npc),
    playerDrams: state.player.waterDrams,
    traderDrams: npc.waterDrams ?? 0,
  });
}

/**
 * Swaps every staged item and the net water balance in one step, or changes nothing but the log.
 */
export function performBarterTrade(
  prev: TobGameState,
  npcId: string,
  buyIds: string[],
  sellIds: string[]
): TobGameState {
  if (prev.gameOver) return prev;
  const npcPrev = prev.enemies.find((e) => e.id === npcId);
  if (!npcPrev || !canBarterWith(prev, npcPrev)) return prev;
  const quote = quoteBarterTrade(prev, npcPrev, buyIds, sellIds);
  if (quote.status === 'empty' || quote.status === 'stale') return prev;

  const state = cloneForMutation(prev);
  if (quote.status === 'player_short') {
    pushLog(state, `Not enough fresh water (${quote.net} drams required).`, 'water');
    return state;
  }
  if (quote.status === 'merchant_short') {
    pushLog(
      state,
      `${npcPrev.name} has only ${npcPrev.waterDrams ?? 0} drams and cannot cover ${-quote.net}. Take goods in exchange.`,
      'water'
    );
    return state;
  }

  const npc = state.enemies.find((e) => e.id === npcId)!;
  const bought = new Set(quote.buys.map((it) => it.id));
  const sold = new Set(quote.sells.map((it) => it.id));

  npc.shopStock = npc.shopStock?.filter((it) => !bought.has(it.id));
  npc.inventory = (npc.inventory ?? []).filter((it) => !bought.has(it.id));
  for (const bp of npc.bodyParts) {
    if (bp.equipped && bought.has(bp.equipped.id)) bp.equipped = null;
  }
  state.player.inventory = state.player.inventory.filter((it) => !sold.has(it.id));

  const received = quote.sells.map((it) => ({ ...it, x: undefined, y: undefined }));
  if (npc.isMerchant) npc.shopStock = [...(npc.shopStock ?? []), ...received];
  else npc.inventory = [...npc.inventory, ...received];

  for (const it of quote.buys) {
    if (it.kind === 'ammo' && it.ammoKind && it.ammoCount) {
      const pool = { ...(state.player.ammoPool ?? { arrow: state.player.ammo, slug: 0, cell: 0 }) };
      pool[it.ammoKind] = (pool[it.ammoKind] ?? 0) + it.ammoCount;
      state.player.ammoPool = pool;
      state.player.ammo = pool.arrow + pool.slug + pool.cell;
    } else {
      // Poured Cloning Draught twins share item ids with their source.
      const id = state.player.inventory.some((own) => own.id === it.id) ? `item-${state.nextId++}` : it.id;
      state.player.inventory.push({ ...it, id, x: undefined, y: undefined });
    }
  }

  state.player.waterDrams -= quote.net;
  npc.waterDrams = (npc.waterDrams ?? 0) + quote.net;

  const soldNames = quote.sells.map((it) => (it.unidentified ? it.unidentifiedName || 'Strange Artifact' : it.name));
  const boughtNames = quote.buys.map((it) =>
    it.kind === 'ammo' && it.ammoKind && it.ammoCount ? `${it.ammoCount} ${AMMO_LABELS[it.ammoKind]}` : it.name
  );
  const deal =
    boughtNames.length > 0 && soldNames.length > 0
      ? `You barter ${soldNames.join(', ')} for ${boughtNames.join(', ')}`
      : boughtNames.length > 0
        ? `Purchased ${boughtNames.join(', ')}`
        : `Sold ${soldNames.join(', ')}`;
  const balance =
    quote.net > 0
      ? `paying ${quote.net} drams of fresh water`
      : quote.net < 0
        ? `receiving ${-quote.net} drams of fresh water`
        : 'an even trade';
  pushLog(state, `${deal}, ${balance}.`, 'water');
  state.pendingAudio.push('drink');
  // A contract's lost thing bought off a stall counts at once, not a turn later.
  if (quote.buys.some((it) => it.questId)) checkQuestProgress(state);
  return state;
}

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
    gear: p.bodyParts.reduce((n, bp) => n + (bp.severed ? 0 : bp.equipped?.wayfinding ?? 0), 0),
  });
  const edgeMult = base > 0 && at && isSandEdge(state, at.x, at.y) ? SAND_EDGE_LOST_MULT : 1;
  // Phase 13.1: travelling blind by starlight strays off the trail more often.
  const nightMult = getNightTravelLostMultiplier(
    getClockPhase(state.turn),
    hasCybernetic(p, 'night_vision') || hasCybernetic(p, 'nocturnal_thermograph')
  );
  if (hasArt(p, 'salt_road')) return 0;
  return base <= 0 ? base : Math.min(0.6, base * nightMult * edgeMult);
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
const REP_RULES = 17;

/** A sighting with its creatures already chosen, so the prompt names what is really there. */
export interface RoadOffer extends RoadSighting {
  creatures: string[];
  /** Prompt text: "2 Cliff Vultures at rest". */
  line: string;
}

/** Creatures native to this biome that may be met on its roads. */
function getRoadNatives(biome: string, maxDepth: number): EnemyTemplate[] {
  return ENEMY_TEMPLATES.filter((t) => !t.isBoss && t.minDepth <= maxDepth && isRoadNative(t, biome));
}

/** Natives that would attack this pilgrim on sight. Empty in Wander mode, where the roads keep the peace. */
function getAmbushPool(state: TobGameState, biome: string, maxDepth: number): EnemyTemplate[] {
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
function easeGrudges(state: TobGameState, prevTurn: number): void {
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

// ============================================================================
// Enemy & Follower AI + Turn Scheduler
// ============================================================================
function getActorAt(state: TobGameState, x: number, y: number): TobActor | null {
  if (state.player.x === x && state.player.y === y) return state.player;
  return state.enemies.find((e) => e.x === x && e.y === y) ?? null;
}

// ============================================================================
// Doors: shutting them, and what happens on the other side
// ============================================================================
const DOOR_HP = 14;
/** No hands for a latch: these hammer a shut door down instead of opening it. */
const LATCHLESS_FACTIONS = new Set<FactionId>(['beasts', 'insects', 'oozes', 'hive']);

/** An open doorway whose door still hangs. Settlement doorways from older saves count by their feature. */
export function isOpenDoorway(tile: TileCell | undefined): boolean {
  if (!tile || tile.kind !== 'floor') return false;
  return tile.openDoor ?? tile.feature === 'hut_door';
}

/** Shuts an open door beside the pilgrim (one turn). With several in reach, the one nearest a visible foe. */
export function performCloseDoor(prev: TobGameState): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  const state = cloneForMutation(prev);
  const { x: px, y: py } = state.player;
  const doors: Array<{ x: number; y: number }> = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if ((dx || dy) && inBounds(px + dx, py + dy) && isOpenDoorway(state.tiles[idxOf(px + dx, py + dy)])) {
        doors.push({ x: px + dx, y: py + dy });
      }
    }
  }
  if (doors.length === 0) {
    pushLog(
      state,
      isOpenDoorway(state.tiles[idxOf(px, py)])
        ? 'You are standing in the doorway. Step through, then shut it behind you.'
        : 'There is no open door within reach.',
      'info'
    );
    return state;
  }
  const free = doors.filter((d) => {
    const t = state.tiles[idxOf(d.x, d.y)];
    return (
      !getActorAt(state, d.x, d.y) &&
      !state.groundItems.some((it) => it.x === d.x && it.y === d.y) &&
      (t.fireTurns ?? 0) <= 0 &&
      (t.forceWallTurns ?? 0) <= 0
    );
  });
  if (free.length === 0) {
    pushLog(state, 'Something in the doorway keeps the door from shutting.', 'info');
    return state;
  }
  const foe = getVisibleHostiles(state, idxOf, isHostileToPlayer)[0];
  if (foe) free.sort((a, b) => Math.hypot(a.x - foe.x, a.y - foe.y) - Math.hypot(b.x - foe.x, b.y - foe.y));
  const tile = state.tiles[idxOf(free[0].x, free[0].y)];
  tile.kind = 'door';
  tile.openDoor = undefined;
  pushLog(state, 'You pull the door shut.', 'info');
  settleOnArrival(state);
  state.pendingAudio.push('stairs');
  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}

/** A pursuer spends its turn on a shut door: hands work the latch, claws take it apart. */
function workDoor(state: TobGameState, actor: TobActor, x: number, y: number): void {
  const tile = state.tiles[idxOf(x, y)];
  const noticed = state.visible[idxOf(x, y)] === 1;
  const who = state.visible[idxOf(actor.x, actor.y)] === 1 ? `The ${actor.name}` : 'Something';
  if (actor.isFollower || !LATCHLESS_FACTIONS.has(actor.faction)) {
    tile.kind = 'floor';
    tile.openDoor = true;
    if (noticed) pushLog(state, `${who} opens the door.`, 'combat');
    return;
  }
  const left = (tile.wallHp ?? DOOR_HP) - Math.max(2, randInt(state, 2, 5) + attrMod(getActorEffectiveStr(actor)));
  if (left > 0) {
    tile.wallHp = left;
    if (noticed) {
      pushLog(state, `${who} hammers at the door!`, 'combat');
      state.recentPopups.push({ x, y, text: 'THUD', color: '#b45309' });
      state.pendingAudio.push('clang');
    }
    return;
  }
  tile.kind = 'floor';
  tile.openDoor = false;
  tile.wallHp = undefined;
  if (noticed) {
    pushLog(state, `${who} smashes the door to splinters!`, 'damage');
    state.pendingAudio.push('hit');
  }
}

/** Orders every companion here to hold or, if all of them already are, to follow again. Takes no time. */
export type CompanionOrder = 'follow' | 'hold' | 'stand_down';

/** The band's standing order, read from its first member. Pure. */
export function getCompanionOrder(state: TobGameState, npc: TobActor): CompanionOrder {
  if (npc.holdZone === state.zoneName) return 'hold';
  return npc.standDown ? 'stand_down' : 'follow';
}

export const COMPANION_ORDER_LABELS: Record<CompanionOrder, string> = {
  follow: 'follow',
  hold: 'hold',
  stand_down: 'yield',
};

/** Names of quarry the pilgrim's open runaway hunts want brought round alive. Pure. */
function getSparedQuarryNames(state: TobGameState): Set<string> {
  const names = new Set<string>();
  for (const q of getOpenContracts(state)) {
    if (q.kind === 'hunt' && q.sparedBonus && q.quarry && q.progress < q.targetCount) names.add(q.quarry);
  }
  return names;
}

/** Cycles the band's order: follow (fight what is near), hold this ground, stand down (only the marked foe). */
export function performToggleCompanionHold(prev: TobGameState): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  const state = cloneForMutation(prev);
  const band = state.enemies.filter((e) => e.isFollower && e.hp > 0);
  if (band.length === 0) {
    pushLog(state, 'You have no companions here to order.', 'info');
    return state;
  }
  const now = getCompanionOrder(state, band[0]);
  const next: CompanionOrder = now === 'follow' ? 'hold' : now === 'hold' ? 'stand_down' : 'follow';
  for (const e of band) {
    e.holdZone = next === 'hold' ? state.zoneName : undefined;
    e.standDown = next === 'stand_down' ? true : undefined;
  }
  const who = band.length === 1 ? band[0].name : 'Your companions';
  const s = band.length === 1 ? 's' : '';
  const words: Record<CompanionOrder, string> = {
    follow: `${who} fall${s} in behind you, ready to fight what comes near.`,
    hold: `${who} hold${s} this ground, striking only what comes close.`,
    stand_down: `${who} stand${s} down: they follow, and strike only what you mark.`,
  };
  pushLog(state, words[next], 'system');
  return state;
}

// ============================================================================
// Phase 18: Companion gear
// ============================================================================
/** Everyone fighting at the pilgrim's side here. Holograms are light, not company. */
export function getCompanions(state: TobGameState): TobActor[] {
  return state.enemies.filter((e) => e.isFollower && e.hp > 0 && !e.isDormantBody && e.aiRole !== 'decoy');
}

export function getCompanionWorn(npc: TobActor): TobItem[] {
  return npc.bodyParts.flatMap((bp) => (bp.equipped ? [bp.equipped] : []));
}

/** Why nothing can change hands with this companion right now, or null when it can. */
export function getCompanionBar(state: TobGameState, npc: TobActor): string | null {
  if (npc.isTemporalClone) return 'An echo of you. Its gear is only an image.';
  const d = Math.max(Math.abs(npc.x - state.player.x), Math.abs(npc.y - state.player.y));
  if (d > COMPANION_REACH || state.visible[idxOf(npc.x, npc.y)] !== 1) return 'Too far away. Stand closer.';
  return null;
}

/** A body without hands was born with what it wears: that cannot be taken. */
export function canTakeFrom(npc: TobActor, item: TobItem): boolean {
  return hasHands(npc.name) || npc.inventory.some((it) => it.id === item.id);
}

function refit(npc: TobActor): RefitResult<TobItem> {
  return refitCompanion<TobItem, BodyPart>(npc, (missile) => getShotsLeft(npc, missile) > 0);
}

export type GiftVerdict = 'wear' | 'drink' | 'carry' | 'heavy' | 'keep';

/** What a companion would do with an item. 'heavy' and 'keep' (errand goods) cannot be given. */
export function previewGift(npc: TobActor, item: TobItem): GiftVerdict {
  if (item.questId) return 'keep';
  if (getActorCarryWeight(npc) + getItemWeight(item) > getActorCarryCap(npc)) return 'heavy';
  if (getDraughtHeal(item) > 0) return 'drink';
  const trial = { ...npc, bodyParts: npc.bodyParts.map((bp) => ({ ...bp })), inventory: [...npc.inventory, item] };
  return refit(trial).donned.some((it) => it.id === item.id) ? 'wear' : 'carry';
}

/** Shared opening of every exchange: the copied state, and the companion unless something stands in the way. */
function openExchange(prev: TobGameState, npcId: string): { state: TobGameState; npc: TobActor | null } {
  const state = cloneForMutation(prev);
  const npc = getCompanions(state).find((e) => e.id === npcId);
  const bar = npc && getCompanionBar(state, npc);
  if (npc && bar) pushLog(state, `${npc.name}: ${bar}`, 'info');
  return { state, npc: npc && !bar ? npc : null };
}

/** Lets the companion dress itself again, says what changed, and spends the pilgrim's turn. */
function closeExchange(state: TobGameState, npc: TobActor, line: string): TobGameState {
  const { donned, doffed } = refit(npc);
  const names = (items: TobItem[]) => items.map((it) => it.name).join(', ');
  const change =
    donned.length > 0
      ? ` They put on ${names(donned)}${doffed.length > 0 ? ` in place of ${names(doffed)}` : ''}.`
      : doffed.length > 0
        ? ` They put away ${names(doffed)}.`
        : '';
  pushLog(state, `${line}${change}`, 'loot');
  state.pendingAudio.push('pickup');
  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}

/** Hands one item to a companion within reach. They wear it if it beats what they have. Takes a turn. */
export function performGiveToCompanion(prev: TobGameState, npcId: string, itemId: string): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  const item = prev.player.inventory.find((it) => it.id === itemId);
  if (!item) return prev;
  const { state, npc } = openExchange(prev, npcId);
  if (!npc) return state;
  const name = item.unidentified ? item.unidentifiedName || 'Strange Artifact' : item.name;
  const verdict = previewGift(npc, item);
  if (verdict === 'keep' || verdict === 'heavy') {
    pushLog(state, verdict === 'keep' ? `${name} is promised to someone. Keep it yourself.` : `${npc.name} cannot carry ${name} as well.`, 'info');
    return state;
  }
  state.player.inventory = state.player.inventory.filter((it) => it.id !== itemId);
  // A poured twin can hold an item with the same id as yours.
  const clash = [...npc.inventory, ...getCompanionWorn(npc)].some((it) => it.id === itemId);
  npc.inventory = [...npc.inventory, { ...item, id: clash ? `item-${state.nextId++}` : itemId, x: undefined, y: undefined }];
  return closeExchange(state, npc, `You hand ${name} to ${npc.name}.`);
}

/** Takes back anything a companion wears or carries. Takes a turn. */
export function performTakeFromCompanion(prev: TobGameState, npcId: string, itemId: string): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  const { state, npc } = openExchange(prev, npcId);
  if (!npc) return state;
  const part = npc.bodyParts.find((bp) => bp.equipped?.id === itemId);
  const item = part?.equipped ?? npc.inventory.find((it) => it.id === itemId);
  if (!item) return prev;
  if (!canTakeFrom(npc, item)) {
    pushLog(state, `The ${item.name} is part of ${npc.name}. It does not come off.`, 'info');
    return state;
  }
  if (part) part.equipped = null;
  else npc.inventory = npc.inventory.filter((it) => it.id !== itemId);
  const clash = state.player.inventory.some((it) => it.id === itemId);
  state.player.inventory.push({ ...item, id: clash ? `item-${state.nextId++}` : itemId });
  return closeExchange(state, npc, `You take ${item.name} from ${npc.name}.`);
}

/** Passes a handful of shots over (`dir` 1) or takes one back (-1). Takes a turn. */
export function performPassAmmo(prev: TobGameState, npcId: string, kind: AmmoKind, dir: 1 | -1): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  const { state, npc } = openExchange(prev, npcId);
  if (!npc) return state;
  const p = state.player;
  const mine = { arrow: 0, slug: 0, cell: 0, ...p.ammoPool };
  const theirs = { arrow: 0, slug: 0, cell: 0, ...npc.ammoPool };
  const n = Math.min(AMMO_HANDFUL, dir === 1 ? mine[kind] : theirs[kind]);
  if (n <= 0) return prev;
  mine[kind] -= dir * n;
  theirs[kind] += dir * n;
  p.ammoPool = mine;
  p.ammo = mine.arrow + mine.slug + mine.cell;
  npc.ammoPool = theirs;
  const shots = `${n} ${AMMO_LABELS[kind].toLowerCase()}`;
  return closeExchange(state, npc, dir === 1 ? `You pass ${npc.name} ${shots}.` : `${npc.name} hands back ${shots}.`);
}

/** How far round an obstacle a creature will look when the straight way is shut: a pillar, a wall's corner. */
const DETOUR_REACH = 6;

/**
 * The first step of the shortest way round to (tx, ty), over open ground clear of others and of acid and lava.
 * A target further off than DETOUR_REACH steps is headed for by way of the nearest ground to it within reach,
 * so long as that is nearer than here; null if there is none. No RNG.
 */
function findDetourStep(state: TobGameState, actor: TobActor, tx: number, ty: number): GridPoint | null {
  const goal = idxOf(tx, ty);
  const start = idxOf(actor.x, actor.y);
  const first = new Map<number, number>([[start, -1]]);
  let frontier = [start];
  let nearest = -1;
  let nearestDist = (tx - actor.x) ** 2 + (ty - actor.y) ** 2;
  for (let d = 0; d < DETOUR_REACH && frontier.length > 0; d++) {
    const next: number[] = [];
    for (const i of frontier) {
      for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0], [1, -1], [1, 1], [-1, 1], [-1, -1]]) {
        const x = (i % MAP_W) + dx;
        const y = Math.floor(i / MAP_W) + dy;
        if (!inBounds(x, y)) continue;
        const n = idxOf(x, y);
        if (first.has(n)) continue;
        const lead = i === start ? n : first.get(i)!;
        if (n === goal) return lead === goal && getActorAt(state, x, y) ? null : { x: lead % MAP_W, y: Math.floor(lead / MAP_W) };
        const t = state.tiles[n];
        if (!isWalkableTile(t.kind) || (t.forceWallTurns ?? 0) > 0 || t.liquid?.kind === 'acid' || t.liquid?.kind === 'lava' || getActorAt(state, x, y)) continue;
        first.set(n, lead);
        next.push(n);
        const dist = (tx - x) ** 2 + (ty - y) ** 2;
        if (dist < nearestDist) {
          nearestDist = dist;
          nearest = lead;
        }
      }
    }
    frontier = next;
  }
  return nearest < 0 ? null : { x: nearest % MAP_W, y: Math.floor(nearest / MAP_W) };
}

function stepToward(state: TobGameState, actor: TobActor, tx: number, ty: number): void {
  const stepX = Math.sign(tx - actor.x);
  const stepY = Math.sign(ty - actor.y);
  const candidates: Array<[number, number]> = [
    [stepX, stepY],
    [stepX, 0],
    [0, stepY],
  ];
  // Terrain across the straight way: the short way round it, before any sidestep (which would only step back
  // again next turn). One pillar once held a hunting Automaton two tiles off for good. Someone else in the way
  // is still a queue: creatures do not flow round each other to surround.
  const ahead = idxOf(actor.x + stepX, actor.y + stepY);
  if ((stepX || stepY) && inBounds(actor.x + stepX, actor.y + stepY) && !isWalkableTile(state.tiles[ahead].kind) && state.tiles[ahead].kind !== 'door') {
    const round = findDetourStep(state, actor, tx, ty);
    if (round) {
      actor.x = round.x;
      actor.y = round.y;
      return;
    }
  }
  for (const [dx, dy] of candidates) {
    if (dx === 0 && dy === 0) continue;
    const nx = actor.x + dx;
    const ny = actor.y + dy;
    if (!inBounds(nx, ny)) continue;
    const stepTile = state.tiles[idxOf(nx, ny)];
    if (!isWalkableTile(stepTile.kind) || ((stepTile.forceWallTurns ?? 0) > 0 && (actor.phaseTurns ?? 0) <= 0)) continue;
    if (getActorAt(state, nx, ny)) continue;
    actor.x = nx;
    actor.y = ny;
    return;
  }
  // No open ground that way: deal with a shut door if one is what stands between.
  for (const [dx, dy] of candidates) {
    if ((dx || dy) && inBounds(actor.x + dx, actor.y + dy) && state.tiles[idxOf(actor.x + dx, actor.y + dy)].kind === 'door') {
      workDoor(state, actor, actor.x + dx, actor.y + dy);
      return;
    }
  }
}

/** A badly hurt companion drinks the best draught in its pack. Costs its turn. */
function drinkWhenHurt(state: TobGameState, npc: TobActor): boolean {
  if (npc.hp > npc.maxHp * COMPANION_DRINK_AT) return false;
  const draught = pickDraught(npc.inventory);
  if (!draught) return false;
  const before = npc.hp;
  npc.hp = Math.min(npc.maxHp, npc.hp + getDraughtHeal(draught));
  npc.bleedTurns = 0;
  if (draught.tonicKind === 'cure') npc.poisonTurns = 0;
  npc.inventory = npc.inventory.filter((it) => it.id !== draught.id);
  pushLog(state, `${npc.name} takes ${draught.name} (+${npc.hp - before} HP).`, 'mutation');
  state.recentPopups.push({ x: npc.x, y: npc.y, text: `+${npc.hp - before} HP`, color: '#4ade80' });
  return true;
}

/**
 * A companion looses its own bolt, or the missile weapon it holds while the shots it was given last, at the
 * marked foe first and then the nearest. Only over a clear line: it never fires through anyone.
 */
function shootAsCompanion(state: TobGameState, npc: TobActor, hostiles: TobActor[], marked?: TobActor): boolean {
  const missile = npc.isTemporalClone ? null : getPlayerMissileWeapon(npc);
  const ammoKind = missile && getMissileAmmoKind(missile);
  const armed = Boolean(missile && getShotsLeft(npc, missile) > 0);
  const innate = npc.rangedRange && (npc.aiRole === 'turret' || npc.aiRole === 'skirmisher') ? npc.rangedRange : 0;
  const range = Math.max(armed ? COMPANION_SHOT_RANGE : 0, innate);
  if (range === 0) return false;
  const far = (h: TobActor) => Math.max(Math.abs(h.x - npc.x), Math.abs(h.y - npc.y));
  const target = hostiles
    .filter((h) => far(h) >= 2 && far(h) <= range && checkShot(state, npc, h.x, h.y).verdict === 'clear')
    .sort((a, b) => Number(b.id === marked?.id) - Number(a.id === marked?.id) || far(a) - far(b))[0];
  if (!target) return false;

  if (innate > 0 && far(target) <= innate) {
    if (npc.aiRole === 'turret') {
      fireEnemyBolt(state, npc, target, 'laser pulse', 1, 8, 2, true);
      return true;
    }
    if (nextRand(state) < 0.6) {
      const bolt = npc.bolt ?? { name: 'sun-bolt', dice: 1, sides: 6, bonus: 2 };
      fireEnemyBolt(state, npc, target, bolt.name, bolt.dice, bolt.sides, bolt.bonus, Boolean(bolt.thermal));
      return true;
    }
  }
  if (!armed || !missile || !ammoKind) return false;
  state.pendingAudio.push('fire');
  noteShot(state, npc, target, 'bolt', MISSILE_STREAKS[ammoKind]);
  looseVolley(state, npc, target);
  if (getShotsLeft(npc, getPlayerMissileWeapon(npc)) <= 0) pushLog(state, `${npc.name} is out of ${AMMO_LABELS[ammoKind].toLowerCase()}.`, 'info');
  return true;
}

/** Raw damage of the Gilded Reaping, before the victim's AV: telegraphed, so it may hit as hard as the old spike. */
export const CHERUB_REAP_DAMAGE: readonly [number, number] = [40, 60];
/** Extra raw damage once the Cherub's carapace has cracked (phase II). */
export const CHERUB_REAP_PHASE2_BONUS = 10;
/** Cherub turns between one Reaping and the next wind-up. */
export const CHERUB_REAP_COOLDOWN = 4;

/** The bosses Tob knows (Act III groundwork). Each answers to its own rules; `isBoss` alone is any boss. */
export type BossId = 'cherub' | 'cistern_mind';

/**
 * The Chrome Cherub of Act I: its Reaping, its names, its conduit and its death breaking Act I. Never ask
 * `isBoss` for these. A boss with no `bossId` is the Cherub (every boss before Act III was).
 */
export function isCherub(a: { isBoss?: boolean; bossId?: BossId }): boolean {
  return Boolean(a.isBoss) && (a.bossId ?? 'cherub') === 'cherub';
}

/** Every tile the Gilded Reaping will strike: the eight around the Cherub. */
export function getCherubReapTiles(x: number, y: number): number[] {
  const out: number[] = [];
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && inBounds(x + dx, y + dy)) out.push(idxOf(x + dx, y + dy));
  return out;
}

/** Turns between a Chrome Pyramid's lock-on and its salvo: two steps clear a 3x3 from its middle. */
export const PYRAMID_LOCK_TURNS = 2;
/** Turns a Chrome Pyramid's forcefield stays down before it can snap back. */
export const PYRAMID_SHIELD_REST = 4;
/** The 3x3 a Chrome Pyramid's Swarm Rack locks round its mark, centre in the middle of the list. */
export function getPyramidSalvoTiles(x: number, y: number): number[] {
  const out: number[] = [];
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (inBounds(x + dx, y + dy)) out.push(idxOf(x + dx, y + dy));
  return out;
}

/**
 * Post-audit: whoever lit the fire that killed a burning creature, when it was not the pilgrim's side: a woken
 * torch's trail and everything it spread to are the torch's, so they pay no hunt, feud or standing to the
 * pilgrim. Gone already (a torch that guttered out), it stands in as 'wildfire'. Undefined: the pilgrim's fire,
 * or nobody's, credited as before.
 */
function getFireKiller(state: TobGameState, e: TobActor): TobActor | undefined {
  if (!e.burnBy) return undefined;
  const t = state.tiles[idxOf(e.x, e.y)];
  if (!(e.burnTurns > 0 || (t.fireTurns ?? 0) > 0 || e.temp >= 100)) return undefined;
  const lit = state.enemies.find((o) => o.id === e.burnBy && o.id !== e.id);
  if (lit) return lit;
  return { ...e, id: e.burnBy, name: 'wildfire', isPlayer: false, isFollower: false };
}

/** The turn a telegraphed blow lands. A wind-up from before Act III's groundwork lands the turn after. */
export function getStrikeTurn(w: { turn: number; firesAt?: number }): number {
  return w.firesAt ?? w.turn + 1;
}

/** Tiles under any telegraphed blow in the zone in play (a Reaping, a Swarm Rack lock), for the playfield and the Look card. */
export function getTelegraphedTiles(state: TobGameState): Set<number> {
  const out = new Set<number>();
  for (const e of state.enemies) for (const i of e.windup?.tiles ?? []) out.add(i);
  return out;
}

/**
 * Every telegraph in the zone, with the pilgrim's moves left before it lands (1: one step, then it
 * lands). One contract for the playfield, the pilgrim and the bot: a new burst sets `firesAt` and needs
 * nothing else to be read right.
 */
export function getTelegraphs(state: TobGameState): Array<{ by: string; tiles: number[]; movesLeft: number }> {
  return state.enemies
    .filter((e) => e.windup && e.hp > 0)
    .map((e) => ({ by: e.id, tiles: e.windup!.tiles, movesLeft: Math.max(0, getStrikeTurn(e.windup!) - state.turn + 1) }));
}

/**
 * The Cherub's heavy blow, on a two-step cycle. Beside its target and off cooldown, it raises the halberd and
 * locks the eight tiles around it (logged, drawn and shown on the Look card). It strikes on its next action,
 * but never before the pilgrim has had a turn to step out, cover or raise a Force Bubble; whatever is still
 * on a locked tile is hit. A wind-up older than three turns (the pilgrim left and came back) lapses unswung.
 * Deaths go through handleEnemyDeath. True when the Cherub spent its action here.
 */
function runCherubReaping(state: TobGameState, npc: TobActor, target: TobActor | null | undefined, sees: boolean, dist: number): boolean {
  if ((npc.reapCooldown ?? 0) > 0 && !npc.windup) npc.reapCooldown = (npc.reapCooldown ?? 1) - 1;
  if (npc.windup) {
    const firesAt = getStrikeTurn(npc.windup);
    if (state.turn > firesAt + 2) {
      npc.windup = null;
      return false;
    }
    // Holds the stance until the pilgrim has had their turn.
    if (state.turn < firesAt) {
      npc.energy -= 100;
      return true;
    }
    const tiles = new Set(npc.windup.tiles);
    npc.windup = null;
    npc.reapCooldown = CHERUB_REAP_COOLDOWN * (state.conduitBroken ? CONDUIT_REAP_FACTOR : 1);
    const seen = state.visible[idxOf(npc.x, npc.y)] === 1;
    if (seen) pushLog(state, `${npc.name} brings the halberd round in a gilded arc!`, 'crit');
    const bonus = (npc.bossPhase ?? 1) >= 2 ? CHERUB_REAP_PHASE2_BONUS : 0;
    const struck = [state.player, ...state.enemies].filter((a) => a.id !== npc.id && a.hp > 0 && tiles.has(idxOf(a.x, a.y)));
    for (const v of struck) {
      if ((v.forceBubbleTurns ?? 0) > 0) {
        state.recentPopups.push({ x: v.x, y: v.y, text: 'BUBBLE', color: '#22d3ee' });
        continue;
      }
      const dmg = Math.max(8, randInt(state, CHERUB_REAP_DAMAGE[0], CHERUB_REAP_DAMAGE[1]) + bonus - getActorAV(v));
      v.hp -= dmg;
      v.hitFlash = 1;
      state.recentPopups.push({ x: v.x, y: v.y, text: `-${dmg} REAP`, color: '#fde047' });
      if (v.isPlayer) {
        pushLog(state, `The Gilded Reaping cuts into you for ${dmg} damage!`, 'damage');
        if (v.hp <= 0) killPlayer(state, `Reaped by ${npc.name}'s gilded halberd`);
      } else if (v.hp <= 0) handleEnemyDeath(state, v, npc);
      else if (!v.isFollower && !v.isBoss && !v.isDormantBody && v.grudgeId !== npc.id) {
        // Quirk batch 6: whatever the arc cut and left standing turns on the Cherub, whatever its colours.
        v.grudgeId = npc.id;
        v.aiState = 'hunting';
        v.lastSeenPlayer = { x: npc.x, y: npc.y };
        if (seen) pushLog(state, `The ${v.name} wheels on ${npc.name}: the Reaping has made an enemy of it.`, 'combat');
      }
    }
    if (struck.length === 0 && seen) pushLog(state, 'The arc cuts only air.', 'info');
    state.pendingAudio.push('clang');
    npc.energy -= 100;
    return true;
  }
  if (!target || !sees || dist !== 1 || (npc.reapCooldown ?? 0) > 0) return false;
  npc.windup = { turn: state.turn, tiles: getCherubReapTiles(npc.x, npc.y), firesAt: state.turn + 1 };
  pushLog(state, `${npc.name} raises its halberd high: the tiles around it are marked. Step away!`, 'crit');
  state.recentPopups.push({ x: npc.x, y: npc.y, text: 'WINDING UP', color: '#fde047' });
  npc.energy -= 100;
  return true;
}

// ============================================================================
// Quirk batch 8: corpses, carrion and Spray-a-Brain (rules in tobCorpses / tobAnimate)
// ============================================================================

function corpseSourceOf(a: TobActor): CorpseSource {
  return { ...a, faction: a.beguiled?.fromFaction ?? a.faction };
}

/** Lays the body down where it fell. Called once, from handleEnemyDeath. */
function dropCorpse(state: TobGameState, a: TobActor): void {
  const base = getCorpseBase(a.name);
  const w = a.naturalWeapon;
  const info: CorpseInfo = {
    base,
    faction: a.beguiled?.fromFaction ?? a.faction,
    level: a.level ?? 1,
    maxHp: a.maxHp,
    glyph: a.glyph,
    color: a.color,
    weapon: w
      ? { name: w.name, diceCount: w.diceCount, diceSides: w.diceSides, basePV: w.basePV, maxPV: w.maxPV }
      : { name: 'bite', diceCount: 1, diceSides: 4, basePV: 4, maxPV: 6 },
    av: a.baseAV ?? 0,
    dv: a.baseDV ?? 0,
    quickness: a.quickness ?? 100,
    diedTurn: state.turn,
  };
  state.groundItems.push({
    id: `item-${state.nextId++}`,
    name: `${base} Corpse`,
    kind: 'consumable',
    glyph: '%',
    color: a.color,
    weight: getCorpseWeight(a.maxHp),
    valueDrams: 0,
    description: `The body of a ${base}. Eat it raw if you must, butcher it at a campfire for jerky, or leave it for whatever comes sniffing.`,
    corpse: info,
    x: a.x,
    y: a.y,
  });
}

/** Bodies left lying three days are gone: picked clean, dragged off, sunk into the ground. */
function rotAwayCorpses(state: TobGameState): void {
  const gone = (it: TobItem) => Boolean(it.corpse) && state.turn - it.corpse!.diedTurn >= CORPSE_GONE_AT;
  if (state.groundItems.some(gone)) state.groundItems = state.groundItems.filter((it) => !gone(it));
}

/** What a corpse is now, for the pack and the Look line: "fresh", "turning" or "rotten". */
export function getCorpseFreshness(state: TobGameState, item: TobItem): string | null {
  return item.corpse ? CORPSE_STATE_LABEL[getCorpseState(item.corpse.diedTurn, state.turn)] : null;
}

/** A risen corpse's slurry has given out: it falls, and leaves nothing. */
function crumbleRisen(state: TobGameState, npc: TobActor): void {
  if (state.visible[idxOf(npc.x, npc.y)] === 1) {
    pushLog(state, `The slurry gives out: the ${npc.name} folds up and is only meat again, then not even that.`, 'info');
  }
  npc.hp = 0;
  handleEnemyDeath(state, npc, npc);
}

/** A woken torch sets alight whatever will burn on the tile it walks off. */
function trailFire(state: TobGameState, npc: TobActor, fx: number, fy: number): void {
  if (npc.animated?.material !== 'flame' || (npc.x === fx && npc.y === fy) || !inBounds(fx, fy)) return;
  const i = idxOf(fx, fy);
  const t = state.tiles[i];
  if ((t.fireTurns ?? 0) > 0) return;
  const fuel = getFuel(t, isUndergrowthHere(state));
  if (fuel > 0) state.tiles[i] = { ...t, fireTurns: fuel, fireBy: npc.id };
}

/**
 * Carrion feeders leave a fight, or a chase, for meat lying in the open: a corpse they can see within
 * CARRION_SCENT that is nearer than whatever they are after, or meat thrown at their very feet, even mid-fight.
 * One that reaches it eats for FEED_TURNS, dropping
 * what it carries in its mouth beside the meal, and keeps eating unless it is wounded. Fed, it takes up again
 * whatever it set down and is still lying there: the meal is the window. Draws no RNG.
 */
function feedOnCarrion(state: TobGameState, npc: TobActor, target: TobActor | null, dist: number, sees: boolean): boolean {
  if (npc.isFollower || npc.isMerchant || npc.isBoss || npc.isDormantBody || !isCarrionFeeder(npc.name)) return false;
  const seen = state.visible[idxOf(npc.x, npc.y)] === 1;
  if (npc.feeding) {
    const f = npc.feeding;
    const meal = state.groundItems.find((it) => it.id === f.corpseId && it.x === npc.x && it.y === npc.y);
    if (!meal || npc.hp < f.hpAtStart) {
      npc.feeding = undefined;
      if (meal && seen) pushLog(state, `The ${npc.name} leaves its meal, snarling.`, 'combat');
      return false;
    }
    if (f.turnsLeft > 1) {
      npc.feeding = { ...f, turnsLeft: f.turnsLeft - 1 };
    } else {
      npc.feeding = undefined;
      state.groundItems = state.groundItems.filter((it) => it.id !== meal.id);
      npc.hp = Math.min(npc.maxHp, npc.hp + Math.max(2, Math.round((meal.corpse?.maxHp ?? 6) / 3)));
      // Fed, it takes up again whatever it set down, if no one has taken it meanwhile.
      const back = f.setDown
        ? state.groundItems.filter((it) => f.setDown!.ids.includes(it.id) && it.x === f.setDown!.x && it.y === f.setDown!.y)
        : [];
      if (back.length > 0) {
        state.groundItems = state.groundItems.filter((it) => !back.includes(it));
        npc.inventory = [...npc.inventory, ...back.map((it) => ({ ...it, x: undefined, y: undefined }))];
      }
      if (seen) {
        const took = back.length > 0 ? `, and takes up the ${back.map((it) => it.name).join(' and the ')} again` : '';
        pushLog(state, `The ${npc.name} finishes the ${meal.name.toLowerCase()}${took}.`, 'info');
      }
    }
    npc.energy -= 100;
    return true;
  }
  // Meat thrown at its very feet wins even in the middle of a fight; anything further must beat the target.
  const underfoot = state.groundItems.find((it) => it.corpse && it.x === npc.x && it.y === npc.y && !state.enemies.some((e) => e.id !== npc.id && e.feeding?.corpseId === it.id));
  if (target && sees && dist <= 1 && !underfoot) return false;
  let best: TobItem | null = underfoot ?? null;
  let bestD = underfoot ? 0 : Infinity;
  for (const it of underfoot ? [] : state.groundItems) {
    if (!it.corpse || it.x === undefined || it.y === undefined) continue;
    const d = Math.max(Math.abs(it.x - npc.x), Math.abs(it.y - npc.y));
    if (d > CARRION_SCENT || d >= bestD) continue;
    if (sees && target && d >= dist) continue;
    const there = getActorAt(state, it.x, it.y);
    if (there && there.id !== npc.id) continue;
    if (state.enemies.some((e) => e.id !== npc.id && e.feeding?.corpseId === it.id)) continue;
    if (d > 0 && !hasTileLineOfSight(state.tiles, MAP_W, MAP_H, npc.x, npc.y, it.x, it.y, isSightBlocked)) continue;
    best = it;
    bestD = d;
  }
  if (!best) return false;
  if (bestD === 0) {
    const carried = hasHands(npc.name) ? [] : npc.inventory;
    let setDown: { x: number; y: number; ids: string[] } | undefined;
    if (carried.length > 0) {
      const spot = findDropSpotBeside(state, npc.x, npc.y);
      for (const it of carried) state.groundItems.push({ ...it, x: spot.x, y: spot.y });
      npc.inventory = [];
      setDown = { x: spot.x, y: spot.y, ids: carried.map((it) => it.id) };
    }
    npc.feeding = { turnsLeft: FEED_TURNS, hpAtStart: npc.hp, corpseId: best.id, ...(setDown ? { setDown } : {}) };
    if (seen) {
      const dropped = carried.length > 0 ? `drops the ${carried.map((it) => it.name).join(' and the ')} and ` : '';
      pushLog(state, `The ${npc.name} ${dropped}tears into the ${best.name.toLowerCase()}.`, 'combat');
      state.recentPopups.push({ x: npc.x, y: npc.y, text: 'FEEDING', color: '#a3a380' });
    }
    npc.energy -= 100;
    return true;
  }
  const fx = npc.x;
  const fy = npc.y;
  stepToward(state, npc, best.x!, best.y!);
  if (npc.x === fx && npc.y === fy) return false;
  npc.energy -= getActorMoveCost(npc);
  return true;
}

/** A free floor tile next to (x, y) for something set down, or (x, y) itself. */
function findDropSpotBeside(state: TobGameState, x: number, y: number): { x: number; y: number } {
  for (const [dx, dy] of [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const nx = x + dx;
    const ny = y + dy;
    if (!inBounds(nx, ny) || !isZoneTileWalkable(state.tiles[idxOf(nx, ny)]) || getActorAt(state, nx, ny)) continue;
    return { x: nx, y: ny };
  }
  return { x, y };
}

/** Eat a corpse from the pack, raw: some health back, and a gamble that grows with its age. */
export function performEatCorpse(prev: TobGameState, itemId: string): TobGameState {
  if (prev.gameOver) return prev;
  const item = prev.player.inventory.find((i) => i.id === itemId && i.corpse);
  if (!item || !item.corpse) return prev;
  const state = cloneForMutation(prev);
  const cs = getCorpseState(item.corpse.diedTurn, state.turn);
  const meal = getRawMeal(cs, item.corpse.maxHp);
  const p = state.player;
  state.player.inventory = p.inventory.filter((i) => i.id !== itemId);
  const before = p.hp;
  p.hp = Math.min(p.maxHp, p.hp + meal.heal);
  pushLog(
    state,
    cs === 'rotten'
      ? `You force down the rotten ${item.corpse.base}. There is nothing left in it worth having.`
      : `You eat the ${CORPSE_STATE_LABEL[cs]} ${item.corpse.base} raw (+${p.hp - before} HP).`,
    cs === 'fresh' ? 'info' : 'damage'
  );
  if (!rollToughnessSave(p, meal.saveDc, () => nextRand(state)).success) {
    p.poisonTurns = Math.max(p.poisonTurns ?? 0, meal.poisonTurns);
    pushLog(state, 'It does not sit well. Your gut knots (poisoned).', 'damage');
    state.recentPopups.push({ x: p.x, y: p.y, text: 'SICK', color: '#a3e635' });
  }
  if (meal.diseaseChance > 0 && !p.glotrot && nextRand(state) < getDiseaseExposureChance(p, meal.diseaseChance)) {
    p.glotrot = true;
    pushLog(state, 'Something in the meat takes root in your throat: you have contracted GLOTROT!', 'damage');
  }
  p.energy -= 100;
  advanceScheduler(state);
  return state;
}

/** Cut a corpse from the pack into jerky over a campfire. Needs no hostiles in sight, like any campfire work. */
export function performButcherCorpse(prev: TobGameState, itemId: string): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  const item = prev.player.inventory.find((i) => i.id === itemId && i.corpse);
  if (!item || !item.corpse) return prev;
  const state = cloneForMutation(prev);
  if (hasVisibleHostile(prev)) {
    pushLog(state, 'Cannot spark a campfire while hostiles are in sight!', 'damage');
    return state;
  }
  const cs = getCorpseState(item.corpse.diedTurn, state.turn);
  const strips = getButcherYield(cs, item.corpse.maxHp);
  if (strips <= 0) {
    pushLog(state, `The ${item.name.toLowerCase()} is past cutting. There is nothing on it you would keep.`, 'info');
    return state;
  }
  const jerky = ITEM_TEMPLATES.find((t) => t.ingredientKind === 'jerky');
  if (!jerky) return state;
  state.player.inventory = state.player.inventory.filter((i) => i.id !== itemId);
  for (let n = 0; n < strips; n++) state.player.inventory.push(createItemFromTemplate(state, jerky));
  pushLog(state, `You spark a campfire and cut the ${item.corpse.base} into ${strips} strip${strips > 1 ? 's' : ''} of ${jerky.name}.`, 'loot');
  state.pendingAudio.push('pickup');
  for (let i = 0; i < BUTCHER_TURNS && !state.gameOver; i++) {
    state.player.energy -= 100;
    advanceScheduler(state);
    if (hasVisibleHostile(state)) {
      pushLog(state, 'Something hostile comes into view as the meat smokes!', 'damage');
      break;
    }
  }
  return state;
}

/** How far a corpse can be thrown: heavier bodies go less far. */
export function getCorpseThrowRange(item: TobItem): number {
  return Math.max(2, 6 - Math.floor(getItemWeight(item) / 10));
}

/** Throw a grenade, or a corpse to bait whatever eats carrion. One entry point for the throw cursor. */
export function performThrowItem(prev: TobGameState, itemId: string, targetX: number, targetY: number): TobGameState {
  const item = prev.player.inventory.find((i) => i.id === itemId);
  if (!item) return prev;
  if (item.grenadeKind) return performThrowGrenade(prev, itemId, targetX, targetY);
  if (!item.corpse || prev.gameOver || prev.viewMode !== 'local' || !inBounds(targetX, targetY)) return prev;
  const state = cloneForMutation(prev);
  const range = getCorpseThrowRange(item);
  if (Math.hypot(targetX - state.player.x, targetY - state.player.y) > range + 0.5) {
    pushLog(state, `The ${item.name.toLowerCase()} is too heavy to throw that far (${range} tiles).`, 'info');
    return state;
  }
  const arc = checkShot(state, state.player, targetX, targetY, 'lob');
  if (arc.verdict === 'wall' || !isZoneTileWalkable(state.tiles[idxOf(targetX, targetY)])) {
    pushLog(state, `It would only thud against ${arc.verdict === 'wall' ? arc.what : 'that'}.`, 'info');
    return state;
  }
  noteShot(state, state.player, { x: targetX, y: targetY }, 'lob', item.color);
  state.player.inventory = state.player.inventory.filter((i) => i.id !== itemId);
  state.groundItems.push({ ...item, x: targetX, y: targetY, droppedByPlayer: true });
  const struck = getActorAt(state, targetX, targetY);
  pushLog(
    state,
    struck && !struck.isPlayer
      ? `The ${item.name.toLowerCase()} thuds against the ${struck.name} and flops to the ground.`
      : `You heave the ${item.name.toLowerCase()}. It lands with a wet slap.`,
    'info'
  );
  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}

type SprayTarget =
  | { ok: false; why: string }
  | { ok: true; noun: string; owner: ContainerOwner | null; corpse?: TobItem; rule?: AnimateWake };

/** What Spray-a-Brain would wake at (x, y), whose it is, or why nothing will. Reads only; safe on every render. */
function getSprayTarget(state: TobGameState, x: number, y: number): SprayTarget {
  if (!inBounds(x, y)) return { ok: false, why: EDGE_REFUSAL };
  if (getActorAt(state, x, y)) return { ok: false, why: OCCUPIED_REFUSAL };
  const body = [...state.groundItems].reverse().find((it) => it.corpse && it.x === x && it.y === y);
  if (body) return { ok: true, noun: body.name, owner: null, corpse: body };
  const t = state.tiles[idxOf(x, y)];
  const edge = x <= 0 || y <= 0 || x >= MAP_W - 1 || y >= MAP_H - 1;
  const town = isInSettlementTown(state);
  const rule = getAnimateRule(t, edge, town && t.kind === 'wall' && !t.feature);
  if (!rule.wakes) return { ok: false, why: rule.why };
  const store = t.container?.owner && isStoreGuarded(state, t.container.owner) ? t.container.owner : null;
  const townName = state.overworld[owIdxOf(state.owX, state.owY)]?.name ?? 'the settlement';
  const owner = store ?? (town ? { faction: 'merchants' as FactionId, label: townName } : null);
  return { ok: true, noun: rule.noun, owner, rule };
}

/** The line Spray-a-Brain would refuse with in that direction, or null if something would wake. */
export function getSprayRefusal(state: TobGameState, dx: number, dy: number): string | null {
  bindStateMap(state);
  const t = getSprayTarget(state, state.player.x + dx, state.player.y + dy);
  return t.ok ? null : t.why;
}

/**
 * Quirk batch 8: Spray-a-Brain, aimed. The thing in that direction wakes as a Newly Sentient Being of its own
 * (tobAnimate decides what, or refuses at no cost), at whatever the pilgrim's standing with them is. Waking
 * someone's property is theft, warned first like any other.
 */
export function performSprayABrain(prev: TobGameState, itemId: string, dx: number, dy: number): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local' || (dx === 0 && dy === 0)) return prev;
  if (!prev.player.inventory.some((i) => i.id === itemId && i.isSprayABrain)) return prev;
  const state = cloneForMutation(prev);
  const x = state.player.x + dx;
  const y = state.player.y + dy;
  const target = getSprayTarget(state, x, y);
  if (!target.ok) {
    pushLog(state, target.why, 'info');
    return state;
  }
  const scene: CrimeSceneInput | null = target.owner
    ? { x, y, victimFaction: target.owner.faction, thing: target.noun.toLowerCase() }
    : null;
  if (scene && warnBeforeTheft(state, `spray:${x}:${y}`, scene, target.owner!.label, 'Spray it again to wake it anyway.')) return state;

  state.player.inventory = state.player.inventory.filter((i) => i.id !== itemId);
  let woken: TobActor;
  if (target.corpse) {
    const info = target.corpse.corpse!;
    const lifespan = getRisenLifespan(getCorpseState(info.diedTurn, state.turn));
    woken = buildAnimatedActor(`animated_${state.nextId++}`, x, y, getRisenBody(info), {
      material: 'flesh',
      crumblesAt: state.turn + lifespan,
    }) as TobActor;
    state.groundItems = state.groundItems.filter((it) => it.id !== target.corpse!.id);
    pushLog(state, `The slurry soaks in. The ${info.base} twitches, then stands: the ${woken.name} is up, and its own, for a while.`, 'mutation');
  } else {
    const rule = target.rule!;
    const i = idxOf(x, y);
    const t = state.tiles[i];
    const body = getAnimatedBody(rule, state.depth);
    woken = buildAnimatedActor(`animated_${state.nextId++}`, x, y, body, {
      material: rule.material as AnimateMaterial,
      ...(body.rooted ? { rooted: true } : {}),
    }) as TobActor;
    if (rule.shape === 'chest') {
      woken.inventory = (t.container?.loot ?? []).map((it) => (target.owner ? { ...it, stolenFrom: target.owner.faction } : { ...it }));
    }
    state.tiles[i] = {
      ...t,
      kind: 'floor',
      feature: undefined,
      container: undefined,
      wallHp: undefined,
      maxWallHp: undefined,
      openDoor: undefined,
      fireTurns: undefined,
    };
    const held = woken.inventory.length > 0 ? `, still holding ${woken.inventory.length === 1 ? 'what was in it' : `all ${woken.inventory.length} things that were in it`}` : '';
    pushLog(
      state,
      body.rooted
        ? `The slurry takes. The ${rule.noun.toLowerCase()} stirs and turns toward you where it stands: the ${woken.name} is awake, and its own.`
        : `The slurry takes. The ${rule.noun.toLowerCase()} shudders and pulls itself loose${held}: the ${woken.name} is awake, and its own.`,
      'mutation'
    );
  }
  woken.bodyParts = buildBodyParts(false);
  state.enemies.push(woken);
  state.recentPopups.push({ x, y, text: 'AWAKENED!', color: '#5eead4' });
  if (isHostileToPlayer(state, woken)) {
    pushLog(state, `It looks at you the way the ${getFactionDisplayName('newly_sentient', state.sultans)} have learned to.`, 'damage');
  } else {
    pushLog(state, 'It owes you nothing. Water, or a stronger mind, might change that.', 'info');
  }
  if (scene && reportCrime(state, 'theft', scene) === 0) pushLog(state, 'No one sees you at it.', 'info');
  computeFov(state.tiles, state.player.x, state.player.y, getStateFovRadius(state), state.visible, state.explored);
  state.pendingAudio.push('mutation');
  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}

function takeNpcTurn(state: TobGameState, npc: TobActor): void {
  if (npc.animated?.crumblesAt !== undefined && state.turn >= npc.animated.crumblesAt) {
    crumbleRisen(state, npc);
    return;
  }
  if ((npc.stunTurns ?? 0) > 0 || (npc.freezeTurns ?? 0) > 0) {
    npc.energy -= 100;
    return;
  }
  if ((npc.specialCooldown ?? 0) > 0) {
    npc.specialCooldown = (npc.specialCooldown ?? 1) - 1;
  }
  if (npc.bleedTurns > 0) {
    npc.bleedTurns -= 1;
    npc.hp -= 1;
    if (npc.hp <= 0) {
      handleEnemyDeath(state, npc);
      return;
    }
  }

  // A feud holds its standoff until the pilgrim comes near enough to see it, or someone draws blood.
  if (npc.feud?.waiting) {
    if (Math.max(Math.abs(npc.x - state.player.x), Math.abs(npc.y - state.player.y)) > FEUD_WAKE_RANGE && npc.hp >= npc.maxHp) {
      npc.energy -= 100;
      return;
    }
    const key = npc.feud.key;
    for (const e of state.enemies) if (e.feud?.key === key) e.feud = { ...e.feud, waiting: false };
    pushLog(state, 'The standoff breaks: the two bands fall on each other.', 'combat');
  }

  // Phase 12.3: traders idle at their stalls until provoked or until their faction turns on you.
  // Quirk batch 6: at peace, they keep their routine instead: work by day, bed by night.
  if (npc.isDormantBody || (npc.isMerchant && !isHostileToPlayer(state, npc))) {
    if (!npc.isDormantBody) followRoutine(state, npc);
    npc.energy -= 100;
    return;
  }
  // Act III: an auditor at truce keeps its post, unless something it would fight comes within three steps.
  if (npc.auditTruce && !npc.provoked && !isHostileToPlayer(state, npc)) {
    const threat = state.enemies.some(
      (e) => e.id !== npc.id && e.hp > 0 && Math.max(Math.abs(e.x - npc.x), Math.abs(e.y - npc.y)) <= 3 && areActorsHostile(npc, e, state.factionRep)
    );
    if (!threat) {
      // Back to the post after seeing something off.
      if (npc.post !== undefined && npc.post !== idxOf(npc.x, npc.y)) walkTowardTile(state, npc, npc.post);
      npc.energy -= 100;
      return;
    }
  }

  if (npc.isFollower) {
    if (npc.aiRole === 'decoy' || drinkWhenHurt(state, npc)) {
      npc.energy -= 100;
      return;
    }
    // Companions know the pilgrim's work: runaways to be brought round alive are left alone unless marked,
    // and a companion told to stand down strikes only the marked foe.
    const spare = getSparedQuarryNames(state);
    const hostiles = state.enemies.filter(
      (e) =>
        e.id !== npc.id && e.hp > 0 && areActorsHostile(npc, e, state.factionRep) &&
        (e.id === state.lockedTargetId || (!npc.standDown && !spare.has(e.name)))
    );
    let nearest: TobActor | null = null;
    let bestD = Infinity;
    for (const h of hostiles) {
      const d = Math.max(Math.abs(h.x - npc.x), Math.abs(h.y - npc.y));
      if (d < bestD) {
        bestD = d;
        nearest = h;
      }
    }
    // The pilgrim's target lock is an order: companions close on it before anything else.
    const marked = hostiles.find((h) => h.id === state.lockedTargetId);
    const markedD = marked ? Math.max(Math.abs(marked.x - npc.x), Math.abs(marked.y - npc.y)) : Infinity;
    if (npc.holdZone && npc.holdZone !== state.zoneName) npc.holdZone = undefined;
    if (npc.holdZone) {
      // Holding: strike what is adjacent (the marked foe first) or shoot what is in range, never take a step.
      const struck = markedD === 1 ? marked : bestD === 1 ? nearest : null;
      if (struck) resolveMeleeAttack(state, npc, struck);
      else shootAsCompanion(state, npc, hostiles, marked);
      npc.energy -= 100;
      return;
    }
    if (marked && markedD <= 8) {
      nearest = marked;
      bestD = markedD;
    }
    const prevFx = npc.x;
    const prevFy = npc.y;
    if (npc.isTemporalClone && nearest && useEchoAbility(state, npc, hostiles, nearest, bestD)) {
      npc.energy -= 100;
      return;
    }
    if (nearest && bestD === 1) {
      resolveMeleeAttack(state, npc, nearest);
      npc.energy -= 100;
    } else if (shootAsCompanion(state, npc, hostiles, marked)) {
      npc.energy -= 100;
    } else if (nearest && bestD <= 8) {
      stepToward(state, npc, nearest.x, nearest.y);
      trailFire(state, npc, prevFx, prevFy);
      npc.energy -= npc.x !== prevFx || npc.y !== prevFy ? getActorMoveCost(npc) : 100;
    } else {
      const pDist = Math.max(Math.abs(state.player.x - npc.x), Math.abs(state.player.y - npc.y));
      if (pDist > 2) stepToward(state, npc, state.player.x, state.player.y);
      trailFire(state, npc, prevFx, prevFy);
      npc.energy -= npc.x !== prevFx || npc.y !== prevFy ? getActorMoveCost(npc) : 100;
    }
    return;
  }

  // Phase 6.1/6.4: Decentered N×N Faction AI Targeting + Engraved Sultan Rep Aura
  const effRep = buildEffectiveFactionRep(state.factionRep, state.player, state.sultans);
  const allActors: TobActor[] = [state.player, ...state.enemies];
  // Quirk batch 6: darkness (and an eyeless hide) shortens how far it first picks out the pilgrim's side.
  const spot = getNpcSpotRange(state, npc);
  let { target: targetActor, dist, seesTarget } = selectNpcTarget(
    npc,
    allActors,
    effRep,
    state.tiles,
    MAP_W,
    MAP_H,
    isSightBlocked,
    SPOT_RANGE,
    (cand) => (cand.isPlayer || cand.isFollower ? spot : SPOT_RANGE)
  );

  // A dominator's abandoned body is helpless, not invisible: foes of the player will go for it.
  const emptyBody = getOriginalBody(state);
  if (emptyBody && emptyBody.hp > 0) {
    const bodyDist = Math.max(Math.abs(emptyBody.x - npc.x), Math.abs(emptyBody.y - npc.y));
    if (
      bodyDist <= 9 &&
      (!seesTarget || bodyDist < dist) &&
      areActorsHostile(npc, { ...emptyBody, isDormantBody: false }, effRep) &&
      hasTileLineOfSight(state.tiles, MAP_W, MAP_H, npc.x, npc.y, emptyBody.x, emptyBody.y, isSightBlocked)
    ) {
      targetActor = emptyBody;
      dist = bodyDist;
      seesTarget = true;
    }
  }

  if (targetActor && seesTarget) {
    npc.aiState = 'hunting';
    npc.lastSeenPlayer = { x: targetActor.x, y: targetActor.y };
  }

  // Phase 2.4: Distinct AI Behaviors (Puffer, Turret, Skirmisher, Boss)
  if (npc.aiRole === 'puffer') {
    if (targetActor && seesTarget && dist <= 2 && (npc.specialCooldown ?? 0) <= 0) {
      npc.specialCooldown = 3;
      const observedBurst = state.visible[idxOf(npc.x, npc.y)] === 1;
      if (observedBurst) {
        pushLog(state, `The ${npc.name} vents a billowing violet spore cloud!`, 'mutation');
        state.recentPopups.push({ x: npc.x, y: npc.y, text: 'SPORE BURST', color: '#d946ef' });
      }
      const victims: TobActor[] = [state.player, ...state.enemies].filter(
        (a) =>
          a.id !== npc.id &&
          a.faction !== 'hive' &&
          a.faction !== 'robots' &&
          a.faction !== 'oozes' &&
          a.hp > 0 &&
          Math.max(Math.abs(a.x - npc.x), Math.abs(a.y - npc.y)) <= 2
      );
      for (const v of victims) {
        if (v.isPlayer && (v.forceBubbleTurns ?? 0) > 0) {
          pushLog(state, 'Your Force Bubble seals out the spore cloud!', 'mutation');
          continue;
        }
        if (isOutOfPhaseWith(v, npc)) continue;
        const sporeSave = rollToughnessSave(v, 12, () => nextRand(state));
        const sporeDmg = sporeSave.success ? 3 : 5;
        const sporePoison = sporeSave.success ? 1 : 3;
        v.hp -= sporeDmg;
        v.poisonTurns = Math.max(v.poisonTurns ?? 0, sporePoison);
        if (observedBurst || v.isPlayer) {
          state.recentPopups.push({ x: v.x, y: v.y, text: `-${sporeDmg} SPORES`, color: '#d946ef' });
        }
        if (v.isPlayer) {
          pushLog(
            state,
            sporeSave.success
              ? `Your constitution dulls the spore cloud (-${sporeDmg} HP, brief poison).`
              : `Toxic spores sear your lungs (-${sporeDmg} HP, Poisoned)!`,
            'damage'
          );
          if (!v.glowcrust && nextRand(state) < getDiseaseExposureChance(v, 0.25)) {
            v.glowcrust = true;
            pushLog(state, 'Spores root on your skin — you contract GLOWCRUST (+1 AV, -1 DV)!', 'mutation');
          }
          if (v.hp <= 0) {
            killPlayer(state, `Suffocated by a Spore Puffer in ${state.zoneName}`);
          }
        } else if (v.hp <= 0) {
          handleEnemyDeath(state, v, npc);
        }
      }
      npc.energy -= 100;
      return;
    }
    if (targetActor && dist === 1) {
      resolveMeleeAttack(state, npc, targetActor);
    }
    npc.energy -= 100;
    return;
  }

  if (npc.aiRole === 'turret') {
    const maxR = npc.rangedRange ?? 7;
    if (targetActor && seesTarget && dist <= maxR && hasClearShot(state, npc, targetActor)) {
      fireEnemyBolt(state, npc, targetActor, 'laser pulse', 1, 8, 2, true);
    }
    npc.energy -= 100;
    return;
  }

  if (isCherub(npc) && npc.hp <= Math.floor(npc.maxHp / 2) && (npc.bossPhase ?? 1) < 2) {
    npc.bossPhase = 2;
    npc.quickness += 20;
    npc.specialCooldown = 0;
    pushLog(
      state,
      `PHASE II: ${npc.name}'s chrome carapace fractures, venting a blinding Sultanic shockwave (+20 QN)!`,
      'crit'
    );
    state.recentPopups.push({ x: npc.x, y: npc.y, text: 'PHASE II: OVERCLOCK', color: '#fde047' });
    state.pendingAudio.push('mutation');
    const shockTargets = [state.player, ...state.enemies].filter(
      (a) => a.id !== npc.id && a.hp > 0 && Math.max(Math.abs(a.x - npc.x), Math.abs(a.y - npc.y)) <= 3
    );
    for (const st of shockTargets) {
      const sdmg = randInt(state, 5, 10);
      st.hp -= sdmg;
      st.temp = (st.temp ?? 25) + 40;
      state.recentPopups.push({ x: st.x, y: st.y, text: `-${sdmg} NOVA`, color: '#fb923c' });
      if (st.isPlayer && st.hp <= 0) {
        killPlayer(state, `Vaporized by ${npc.name}'s Phase II shockwave`);
      } else if (!st.isPlayer && st.hp <= 0) {
        handleEnemyDeath(state, st, npc);
      }
    }
    npc.energy -= 100;
    return;
  }

  if (isChromePyramid(npc)) {
    const underNorm = isActorUnderNormality(state.tiles[idxOf(npc.x, npc.y)], npc);
    // Once down, the field recharges before it can snap back: a window worth waiting for. Without one it was
    // up four turns in five, and its fights were lost to attrition rather than to anything the pilgrim did.
    if ((npc.forceBubbleTurns ?? 0) > 0) npc.shieldDownAt = undefined;
    else if (npc.shieldDownAt === undefined) {
      npc.shieldDownAt = state.turn;
      if (state.visible[idxOf(npc.x, npc.y)] === 1) {
        state.recentPopups.push({ x: npc.x, y: npc.y, text: 'SHIELD DOWN!', color: '#38bdf8' });
        pushLog(state, `The ${npc.name}'s forcefield gutters out. It needs ${PYRAMID_SHIELD_REST} turns to recharge: strike now!`, 'crit');
      }
    }
    const recharged = state.turn - (npc.shieldDownAt ?? state.turn) >= PYRAMID_SHIELD_REST;
    if (!underNorm && recharged && (npc.forceBubbleTurns ?? 0) <= 0 && (npc.stunTurns ?? 0) <= 0 && nextRand(state) < 0.35) {
      npc.forceBubbleTurns = 6;
      npc.shieldDownAt = undefined;
      // Only worth a line when you can see it; out of sight it crowded the log every few turns.
      if (state.visible[idxOf(npc.x, npc.y)] === 1) {
        state.recentPopups.push({ x: npc.x, y: npc.y, text: 'SHIELD UP', color: '#22d3ee' });
        pushLog(state, `The ${npc.name}'s forcefield snaps back online in C-sharp!`, 'crit');
      }
    }
    // Post-audit: the salvo is telegraphed like the Gilded Reaping. Unwarned, it killed five honest pilgrims
    // in eight at Spindle Spire -5. It locks the 3x3 round its mark and fires two turns later: the mark stands
    // in the middle, so getting clear takes two steps. What still stands there is hit. A stale lock lapses.
    if (npc.windup && state.turn > getStrikeTurn(npc.windup) + 2) npc.windup = null;
    if (npc.windup && state.turn < getStrikeTurn(npc.windup)) {
      npc.energy -= 100;
      return;
    }
    if (!npc.windup && targetActor && seesTarget && dist <= 8 && (npc.specialCooldown ?? 0) <= 0 && checkShot(state, npc, targetActor.x, targetActor.y, 'lob').verdict !== 'wall' && hasFairShot(state, npc, targetActor)) {
      npc.windup = { turn: state.turn, tiles: getPyramidSalvoTiles(targetActor.x, targetActor.y), firesAt: state.turn + PYRAMID_LOCK_TURNS };
      if (state.visible[idxOf(npc.x, npc.y)] === 1 || targetActor.isPlayer) {
        pushLog(state, `The ${npc.name}'s Swarm Rack whirs and locks on${targetActor.isPlayer ? ' to you' : ` to the ${targetActor.name}`}: the ground around ${targetActor.isPlayer ? 'you' : 'it'} is marked. Get clear!`, 'crit');
        state.recentPopups.push({ x: npc.x, y: npc.y, text: 'LOCKING ON', color: '#fb923c' });
      }
      npc.energy -= 100;
      return;
    }
    if (npc.windup) {
      const locked = npc.windup.tiles;
      npc.windup = null;
      npc.specialCooldown = 2;
      const mid = locked[Math.floor(locked.length / 2)] ?? locked[0];
      const aim = { x: mid % MAP_W, y: Math.floor(mid / MAP_W) };
      if (state.visible[idxOf(npc.x, npc.y)] === 1 || locked.some((i) => state.visible[i] === 1)) pushLog(state, `The ${npc.name} unleashes a Swarm Rack missile salvo!`, 'crit');
      state.pendingAudio.push('fire');
      noteShot(state, npc, aim, 'lob', '#fb923c');
      for (const ti of locked) {
        const bx = ti % MAP_W;
        const by = Math.floor(ti / MAP_W);
        const bTile = state.tiles[idxOf(bx, by)];
        if (bTile.kind === 'wall' && bTile.material !== 'chrome') {
          bTile.kind = 'rubble';
        }
        const victim = getActorAt(state, bx, by);
        // A sworn machine's salvo is addressed: it does not land on the signatory or theirs.
        if (npc.ledgerSworn && (victim?.isPlayer || victim?.isFollower)) continue;
        if (victim && victim.id !== npc.id) {
          if ((victim.forceBubbleTurns ?? 0) > 0) {
            state.recentPopups.push({ x: bx, y: by, text: 'BUBBLE', color: '#22d3ee' });
            continue;
          }
          const dmg = randInt(state, 2, 16) + 4;
          victim.hp -= dmg;
          victim.hitFlash = 1;
          state.recentPopups.push({ x: bx, y: by, text: `-${dmg} SWARM`, color: '#fb923c' });
          if (victim.isPlayer && victim.hp <= 0) {
            killPlayer(state, `Obliterated by a ${npc.name}'s Swarm Rack missile salvo`);
          } else if (!victim.isPlayer && victim.hp <= 0) {
            handleEnemyDeath(state, victim, npc);
          }
        }
      }
      npc.energy -= 100;
      return;
    }
  }

  if (isCherub(npc) && runCherubReaping(state, npc, targetActor, seesTarget, dist)) return;
  if (npc.bossId === 'cistern_mind' && runCisternMind(state, npc, targetActor, seesTarget, dist)) return;

  const bossMinDist = (npc.bossPhase ?? 1) >= 2 ? 1 : 2;
  if (targetActor && isCherub(npc) && npc.aiRole === 'boss' && seesTarget && dist >= bossMinDist && dist <= 7 && (npc.specialCooldown ?? 0) <= 0 && hasClearShot(state, npc, targetActor)) {
    npc.specialCooldown = (npc.bossPhase ?? 1) >= 2 ? 2 : 3;
    fireEnemyBolt(state, npc, targetActor, 'Sultanic Lase Lance', 2, 6, 4, true);
    npc.energy -= 100;
    return;
  }

  if (
    targetActor &&
    npc.id.startsWith('glimmer-hunter-') &&
    seesTarget &&
    dist >= 2 &&
    dist <= (npc.rangedRange ?? 7) &&
    (npc.specialCooldown ?? 0) <= 0 &&
    hasFairShot(state, npc, targetActor)
  ) {
    npc.specialCooldown = 3;
    resolveHostileMentalAttack(state, npc, targetActor, 'psionic sunder', 2, 5);
    npc.energy -= 100;
    return;
  }

  // Quirk batch 8: a woken hedge or tree strikes what stands next to it and never takes a step.
  if (npc.animated?.rooted) {
    if (targetActor && dist === 1) resolveMeleeAttack(state, npc, targetActor);
    npc.energy -= 100;
    return;
  }
  if (feedOnCarrion(state, npc, targetActor, dist, seesTarget)) return;
  if (keepHeldPlace(state, npc, targetActor, dist, seesTarget)) return;

  if (targetActor && npc.aiRole === 'skirmisher' && npc.rangedRange && seesTarget && dist >= 2 && dist <= npc.rangedRange && hasClearShot(state, npc, targetActor) && nextRand(state) < 0.6) {
    const bolt = npc.bolt ?? { name: 'sun-bolt', dice: 1, sides: 6, bonus: 2 };
    fireEnemyBolt(state, npc, targetActor, bolt.name, bolt.dice, bolt.sides, bolt.bonus, Boolean(bolt.thermal));
    npc.energy -= 100;
    return;
  }

  if (targetActor && dist === 1) {
    resolveMeleeAttack(state, npc, targetActor);
    npc.energy -= 100;
    return;
  }

  let goal = npc.aiState === 'hunting' ? npc.lastSeenPlayer : null;
  if (goal && goal.x === npc.x && goal.y === npc.y) {
    npc.aiState = 'idle';
    npc.lastSeenPlayer = null;
    goal = null;
  }

  const moveStartX = npc.x;
  const moveStartY = npc.y;
  if (goal) {
    stepToward(state, npc, goal.x, goal.y);
  } else if (nextRand(state) < 0.35) {
    const dx = randInt(state, -1, 1);
    const dy = randInt(state, -1, 1);
    const nx = npc.x + dx;
    const ny = npc.y + dy;
    if (
      (dx !== 0 || dy !== 0) &&
      inBounds(nx, ny) &&
      isZoneTileWalkable(state.tiles[idxOf(nx, ny)]) &&
      !getActorAt(state, nx, ny)
    ) {
      npc.x = nx;
      npc.y = ny;
    }
  }

  trailFire(state, npc, moveStartX, moveStartY);
  npc.energy -= npc.x !== moveStartX || npc.y !== moveStartY ? getActorMoveCost(npc) : 100;
}


/** Whether bare ground here is dry undergrowth that burns (tobFire). */
function isUndergrowthHere(state: TobGameState): boolean {
  if (state.viewMode !== 'local' || state.depth !== 0) return false;
  return UNDERGROWTH_BIOMES.has(state.overworld[owIdxOf(state.owX, state.owY)]?.biome ?? '');
}

/** A tile whose fuel is spent: what is left, and what of a container's contents comes through. */
function burnOutTile(state: TobGameState, i: number, undergrowth: boolean): void {
  const t = state.tiles[i];
  const x = i % MAP_W;
  const y = Math.floor(i / MAP_W);
  const loot = t.container?.loot ?? [];
  state.tiles[i] = burnOut(t, undergrowth);
  if (loot.length === 0) return;
  const kept = loot.filter(survivesFire);
  spillStore(state, x, y, t.container?.owner, kept);
  if (state.visible[i] === 1) {
    pushLog(
      state,
      kept.length > 0
        ? `The ${t.feature ?? 'store'} burns away; ${kept.map((it) => it.name).join(', ')} come${kept.length === 1 ? 's' : ''} through the fire.`
        : `The ${t.feature ?? 'store'} burns away with everything in it.`,
      'damage'
    );
  }
}

/** Quirk batch 5: acid eats a store and spills what it cannot eat. A guarded store's goods stay owned on the floor. */
function meltContainer(state: TobGameState, x: number, y: number): void {
  const i = idxOf(x, y);
  const t = state.tiles[i];
  if (!t.container) return;
  const loot = t.container.loot;
  const kept = loot.filter(survivesAcid);
  state.tiles[i] = { ...t, kind: 'floor', feature: undefined, container: undefined };
  spillStore(state, x, y, t.container.owner, kept);
  if (state.openContainer?.x === x && state.openContainer?.y === y) state.openContainer = null;
  if (state.visible[i] === 1) {
    const name = t.feature ?? 'store';
    pushLog(
      state,
      kept.length > 0
        ? `The acid eats the ${name} away; ${kept.map((it) => it.name).join(', ')} come${kept.length === 1 ? 's' : ''} through it.`
        : loot.length > 0
          ? `The acid eats the ${name} away, and all it held.`
          : `The acid eats the empty ${name} away.`,
      'damage'
    );
  }
}

/** Quirk batch 5: water on fire or lava throws up a cloud that hides what is behind it for a few turns. */
function raiseSteam(state: TobGameState, x: number, y: number): void {
  for (const [dx, dy] of [
    [0, 0],
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    const tx = x + dx;
    const ty = y + dy;
    if (!inBounds(tx, ty)) continue;
    const t = state.tiles[idxOf(tx, ty)];
    if (isOpaqueTile(t.kind) || t.kind === 'pillar') continue;
    t.steamTurns = Math.max(t.steamTurns ?? 0, STEAM_TURNS);
  }
  state.recentPopups.push({ x, y, text: 'STEAM', color: '#e2e8f0' });
}

/** Quirk batch 5: acid poured on a door, wall or vault door. Doors go at once; walls lose HP by material. */
function corrodeWithAcid(state: TobGameState, x: number, y: number, potency: number): void {
  const i = idxOf(x, y);
  const tile = state.tiles[i];
  if (tile.feature === 'manifold_governor') {
    damageGovernor(state, x, y, Math.max(1, Math.round(GOVERNOR_ACID_DAMAGE * Math.max(0.25, Math.min(3, potency)))), 'The acid eats into the Governor');
    return;
  }
  if (tile.kind === 'door') {
    state.tiles[i] = { ...tile, kind: 'rubble', liquid: { kind: 'acid', drams: 1 } };
    pushLog(state, 'The acid eats the door off its hinges.', 'combat');
    state.recentPopups.push({ x, y, text: 'EATEN', color: '#a3e635' });
    return;
  }
  const mat = tile.kind === 'vault_door' ? 'vault' : tile.material ?? 'stone';
  const dmg = Math.max(1, Math.round(ACID_WALL_DAMAGE[mat] * Math.max(0.25, Math.min(3, potency))));
  damageWallTile(state, x, y, dmg, 'The acid', true, false);
}

function tickChemistryAndStatuses(state: TobGameState): void {
  ensureBecomingNook(state);
  tickSumpHazards(state);
  const undergrowth = isUndergrowthHere(state);

  // 1. Spread fire across oil (at once) and anything else that burns (on a clock), tick down burning tiles
  const newlyIgnited: number[] = [];
  const catching = new Map<number, number>();
  const spreadBy = new Map<number, string | undefined>();
  const burnedOut: number[] = [];
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const i = idxOf(x, y);
      const t = state.tiles[i];
      if ((t.steamTurns ?? 0) > 0) t.steamTurns = (t.steamTurns ?? 1) - 1;
      if (t.fireBy && !((t.fireTurns ?? 0) > 0)) t.fireBy = undefined;
      if ((t.fireTurns ?? 0) > 0) {
        const dirs = [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ];
        for (const [dx, dy] of dirs) {
          const nx = x + dx;
          const ny = y + dy;
          if (!inBounds(nx, ny)) continue;
          const ni = idxOf(nx, ny);
          const nt = state.tiles[ni];
          if (nt.liquid?.kind === 'oil' && !(nt.fireTurns && nt.fireTurns > 0)) {
            newlyIgnited.push(ni);
            spreadBy.set(ni, t.fireBy);
          }
        }
        if ((t.iceTurns ?? 0) > 0) {
          t.iceTurns = 0;
        }
        if (isWaterLike(t.liquid?.kind)) {
          t.liquid = null;
          t.fireTurns = 0;
          t.fireBy = undefined;
          continue;
        }
        t.fireTurns = (t.fireTurns ?? 1) - 1;
        if (t.fireTurns === FIRE_SPREAD_AT) {
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            if (!inBounds(x + dx, y + dy)) continue;
            const ni = idxOf(x + dx, y + dy);
            const nt = state.tiles[ni];
            const fuel = (nt.fireTurns ?? 0) > 0 ? 0 : getFuel(nt, undergrowth);
            if (fuel > 0) {
              catching.set(ni, fuel);
              if (!spreadBy.has(ni)) spreadBy.set(ni, t.fireBy);
            }
          }
        }
        if (t.fireTurns <= 0) {
          t.fireTurns = 0;
          t.fireBy = undefined;
          if (t.liquid?.kind === 'oil') t.liquid = null;
          if (getFuel(t, undergrowth) > 0) burnedOut.push(i);
        }
      } else if ((t.iceTurns ?? 0) > 0) {
        t.iceTurns = (t.iceTurns ?? 1) - 1;
      }
      if ((t.normalityTurns ?? 0) > 0) {
        t.normalityTurns = (t.normalityTurns ?? 1) - 1;
        if ((t.forceWallTurns ?? 0) > 0) t.forceWallTurns = 0;
      }
      if ((t.forceWallTurns ?? 0) > 0) {
        t.forceWallTurns = (t.forceWallTurns ?? 1) - 1;
      }
      if ((t.gasTurns ?? 0) > 0) {
        t.gasTurns = (t.gasTurns ?? 1) - 1;
        if (t.gasTurns <= 0) {
          t.gasTurns = 0;
          t.gasDmg = 0;
        }
      }
    }
  }
  for (const ni of newlyIgnited) {
    state.tiles[ni].fireTurns = 6;
    state.tiles[ni].fireBy = spreadBy.get(ni);
  }
  for (const [ni, fuel] of catching) {
    if ((state.tiles[ni].fireTurns ?? 0) === 0) {
      state.tiles[ni].fireTurns = fuel;
      state.tiles[ni].fireBy = spreadBy.get(ni);
    }
  }
  for (const i of burnedOut) burnOutTile(state, i, undergrowth);

  // 1b. Tick Temporal Fugue clones, Normality suppression, and Space-Time Vortices
  state.enemies = state.enemies.filter((e) => {
    if (e.isTemporalClone) {
      e.temporalTurnsLeft = (e.temporalTurnsLeft ?? 1) - 1;
      if (e.temporalTurnsLeft <= 0) {
        state.recentPopups.push({ x: e.x, y: e.y, text: 'DISSOLVED', color: '#a855f7' });
        pushLog(state, `${e.name} snaps back into its parent timeline.`, 'info');
        return false;
      }
    }
    return true;
  });

  if (state.vortices && state.vortices.length > 0) {
    const vRes = stepSpaceTimeVortices({
      vortices: state.vortices,
      tiles: state.tiles,
      mapW: MAP_W,
      mapH: MAP_H,
      player: state.player,
      enemies: state.enemies,
      groundItems: state.groundItems,
      randInt: (min, max) => randInt(state, min, max),
      isWalkable: isWalkableTile,
      onLog: (msg, tone) => pushLog(state, msg, tone),
      onPopup: (x, y, text, color) => state.recentPopups.push({ x, y, text, color }),
    });
    state.vortices = vRes.survivingVortices;
    if (vRes.removedItemIds.size > 0) {
      state.groundItems = state.groundItems.filter((it) => !vRes.removedItemIds.has(it.id));
    }
    if (vRes.swallowedEnemyIds.size > 0) {
      state.enemies = state.enemies.filter((e) => !vRes.swallowedEnemyIds.has(e.id));
    }
    if (vRes.playerWarpDepth !== null) {
      warpPlayerViaVortex(state, vRes.playerWarpDepth);
      return;
    }
  }

  // 2. Apply thermal/liquid/status ticks to player and enemies
  const allActors: TobActor[] = [state.player, ...state.enemies];
  for (const a of allActors) {
    const aTile = state.tiles[idxOf(a.x, a.y)];
    if (isActorUnderNormality(aTile, a)) {
      const stripped = suppressAstralEffects(a);
      if (stripped.length > 0) {
        state.recentPopups.push({ x: a.x, y: a.y, text: 'NORMALITY!', color: '#cbd5e1' });
        pushLog(
          state,
          `${a.isPlayer ? 'Your' : `${a.name}'s`} ${stripped.join(', ')} is suppressed by normality!`,
          'mutation'
        );
        if (stripped.includes('Phasing')) settlePhaseExit(state, a);
      }
    }
  }
  for (const a of allActors) {
    if (a.hp <= 0) continue;
    a.temp = a.temp ?? 25;
    a.burnTurns = a.burnTurns ?? 0;
    a.freezeTurns = a.freezeTurns ?? 0;
    a.poisonTurns = a.poisonTurns ?? 0;
    if ((a.calmTurns ?? 0) > 0) a.calmTurns = (a.calmTurns ?? 1) - 1;

    const tile = state.tiles[idxOf(a.x, a.y)];
    // Winged or out-of-phase actors never touch burning or acid ground.
    // Post-audit: the Cherub strides through its Sanctum's braziers unhurt. Idling over them, it once burned
    // itself to half its HP with no one in the room.
    const isFlying = a.mutations.includes('wings') || (a.phaseTurns ?? 0) > 0 || Boolean(a.isBoss);
    // Thermal Carapace meal / Dermal Insulation: genuinely immune to fire, burning and freezing.
    const thermalImmune =
      a.isPlayer && (a.mealBuff?.id === 'thermal_carapace' || hasCybernetic(a, 'dermal_insulation'));
    if ((tile.fireTurns ?? 0) > 0 && !isFlying) {
      if (!thermalImmune) {
        if (nextRand(state) < getHazardAvoidanceChance(a)) {
          if (a.isPlayer) pushLog(state, 'You sidestep the licking flames cleanly!', 'info');
        } else {
          const tGear = hasThermalGear(a);
          const tSpike = tGear ? 17 : 35;
          const fDmg = tGear ? 1 : 3;
          a.temp += tSpike;
          a.hp -= fDmg;
          a.burnBy = tile.fireBy;
          if (a.isPlayer) {
            pushLog(state, tGear ? 'Insulated gear blunts the flames (-1 HP).' : 'Flames sear you for 3 damage!', 'damage');
            triggerCustomMealEffect(state, 'on_fire_damage');
          }
        }
      }
    } else if (isWaterLike(tile.liquid?.kind)) {
      if (a.burnTurns > 0) {
        a.burnTurns = 0;
        raiseSteam(state, a.x, a.y);
        if (a.isPlayer) pushLog(state, 'The water douses the flames in a gout of steam.', 'info');
      }
      if (a.temp > 25) a.temp = Math.max(25, a.temp - 25);
      // Phase 23: the Rust Wells bleed orange water that corrodes whatever wades through it.
      if (!isFlying && state.viewMode === 'local' && state.overworld[owIdxOf(state.owX, state.owY)]?.landmarkId === 'rust_wells') {
        rustActorGear(state, a, RUST_CHANCE.rustWater, ['feet'], 'The orange water of the Rust Wells');
      }
    } else if (tile.liquid?.kind === 'acid' && a.shadeTurns === 0 && !isFlying && !(tile.iceTurns && tile.iceTurns > 0)) {
      if (nextRand(state) < getHazardAvoidanceChance(a)) {
        if (a.isPlayer) pushLog(state, 'You pick your footing cleanly over the caustic acid!', 'info');
      } else {
        a.hp -= 3;
        rustActorGear(state, a, RUST_CHANCE.acidPool, ['feet'], 'The acid underfoot');
        if (a.isPlayer) {
          pushLog(state, 'Acid burns your feet for 3 damage!', 'damage');
          if (!a.glotrot && nextRand(state) < getDiseaseExposureChance(a, 0.08)) {
            a.glotrot = true;
            pushLog(state, 'Caustic fumes blister your throat — you have contracted GLOTROT!', 'damage');
          }
        }
      }
    }
    if (
      (tile.gasTurns ?? 0) > 0 &&
      (a.phaseTurns ?? 0) <= 0 &&
      (a.forceBubbleTurns ?? 0) <= 0 &&
      !a.mutations.includes('corrosive_gas') &&
      !hasCybernetic(a, 'filter_lung')
    ) {
      const baseGas = tile.gasDmg ?? 3;
      const gDmg = hasRespiratorGear(a) ? Math.max(1, Math.floor(baseGas / 2)) : baseGas;
      const wasHostile = !a.isPlayer && isHostileToPlayer(state, a);
      a.hp -= gDmg;
      a.hitFlash = 1;
      rustActorGear(state, a, RUST_CHANCE.gas, ['body', 'head', 'face', 'arm'], 'The corrosive cloud');
      if (a.isPlayer) {
        pushLog(state, hasRespiratorGear(a) ? `Respirator dampens the corrosive cloud (-${gDmg} HP).` : `Corrosive gas sears you (-${gDmg} HP)!`, 'damage');
      } else if (a.hp > 0 && !wasHostile && !a.isFollower && !a.isDormantBody) {
        registerAssault(state, a);
      }
    }
    if ((a.forceBubbleTurns ?? 0) > 0) {
      a.forceBubbleTurns = (a.forceBubbleTurns ?? 1) - 1;
      if (a.forceBubbleTurns === 0 && a.isPlayer) {
        pushLog(state, 'Your Force Bubble flickers and collapses.', 'info');
      }
    }
    if ((a.mentalMirrorTurns ?? 0) > 0) {
      a.mentalMirrorTurns = (a.mentalMirrorTurns ?? 1) - 1;
      if (a.mentalMirrorTurns === 0 && a.isPlayer) {
        pushLog(state, 'Your Mental Mirror dims.', 'info');
      }
    }
    if ((a.maPenaltyTurns ?? 0) > 0) {
      a.maPenaltyTurns = (a.maPenaltyTurns ?? 1) - 1;
      if (a.maPenaltyTurns <= 0) {
        a.maPenaltyTurns = 0;
        a.maPenalty = 0;
      }
    }
    if ((a.phaseTurns ?? 0) > 0) {
      a.phaseTurns = (a.phaseTurns ?? 1) - 1;
      if (a.phaseTurns === 0) {
        if (!settlePhaseExit(state, a) && a.isPlayer) {
          pushLog(state, 'Your phase stabilizes — you return to normal matter.', 'info');
        }
      } else if (a.isPlayer && a.phaseTurns <= 2 && !isWalkableTile(state.tiles[idxOf(a.x, a.y)].kind)) {
        pushLog(state, `Your phase is failing (${a.phaseTurns}t) and you are still inside solid matter!`, 'damage');
      }
    }
    if (a.combatCooldowns) {
      if ((a.combatCooldowns.charge ?? 0) > 0) a.combatCooldowns.charge = Math.max(0, (a.combatCooldowns.charge ?? 0) - 1);
      if ((a.combatCooldowns.juke ?? 0) > 0) a.combatCooldowns.juke = Math.max(0, (a.combatCooldowns.juke ?? 0) - 1);
      if ((a.combatCooldowns.disarm ?? 0) > 0) a.combatCooldowns.disarm = Math.max(0, (a.combatCooldowns.disarm ?? 0) - 1);
    }
    if (a.isPlayer && a.customMeal && a.customMeal.turnsLeft > 0) {
      if (a.customMeal.trigger === 'on_low_hp') {
        if (a.hp > 0 && a.hp < a.maxHp / 3) triggerCustomMealEffect(state, 'on_low_hp');
        else if (a.hp > a.maxHp / 2 && a.customMeal) a.customMeal.lowHpArmed = true;
      }
    }
    if (a.isPlayer && a.customMeal && a.customMeal.turnsLeft > 0) {
      a.customMeal.turnsLeft -= 1;
      if (a.customMeal.turnsLeft <= 0) {
        a.customMeal = null;
        pushLog(state, 'Your alchemical meal buff fades.', 'info');
      }
    }
    // Natural TOU + WIL regen when not actively bleeding/burning/poisoned
    if (a.isPlayer && a.hp < a.maxHp && a.bleedTurns === 0 && a.burnTurns === 0 && a.poisonTurns === 0 && !isPlayerChilled(state)) {
      const regenInterval = getPassiveRegenInterval(a);
      if (state.turn % regenInterval === 0) {
        a.hp = Math.min(a.maxHp, a.hp + 1);
      }
    }
    if (a.isPlayer && a.hitFlash >= 0.9 && a.defects?.includes('blinking_tic') && nextRand(state) < 0.18) {
      const candidates: Array<{ x: number; y: number }> = [];
      const joined = getTicGround(state, a);
      for (let dy = -4; dy <= 4; dy++) {
        for (let dx = -4; dx <= 4; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = a.x + dx;
          const ny = a.y + dy;
          if (!inBounds(nx, ny)) continue;
          if (!isWalkableTile(state.tiles[idxOf(nx, ny)].kind)) continue;
          if (getActorAt(state, nx, ny)) continue;
          if (joined && !joined.has(idxOf(nx, ny))) continue;
          candidates.push({ x: nx, y: ny });
        }
      }
      if (candidates.length > 0) {
        const dst = pickOne(state, candidates);
        a.x = dst.x;
        a.y = dst.y;
        pushLog(state, 'Blinking Tic! Spatial spasm teleports you across the room!', 'mutation');
        state.recentPopups.push({ x: dst.x, y: dst.y, text: 'TIC BLINK', color: '#e879f9' });
        state.pendingAudio.push('mutation');
      }
    }

    // Drift toward ambient: the open-sky diurnal temperature for the pilgrim on the surface, 25C otherwise
    const driftTarget = a.isPlayer ? getPlayerBodyTempTarget(state) : NEUTRAL_TEMP;
    // A body holds only so much heat or cold. Uncapped, a turret's laser (+85 a hit against 8 a turn of
    // cooling) stacked a pilgrim to tens of thousands of degrees, to burn for thousands of turns after.
    a.temp = Math.max(BODY_TEMP_MIN, Math.min(BODY_TEMP_MAX, a.temp));
    if (a.temp > driftTarget) a.temp = Math.max(driftTarget, a.temp - 8);
    else if (a.temp < driftTarget) a.temp = Math.min(driftTarget, a.temp + 8);

    if (thermalImmune) {
      a.temp = 25;
      a.burnTurns = 0;
      a.freezeTurns = 0;
    }
    if (a.temp >= 100 && a.burnTurns === 0) a.burnTurns = 3;
    if (a.temp <= -20 && a.freezeTurns === 0) a.freezeTurns = 2;

    if (a.burnTurns > 0) {
      a.burnTurns -= 1;
      const bDmg = hasThermalGear(a) ? 1 : 3;
      a.hp -= bDmg;
      if (tile.liquid?.kind === 'oil') {
        if (!((tile.fireTurns ?? 0) > 0)) tile.fireBy = a.burnBy;
        tile.fireTurns = Math.max(tile.fireTurns ?? 0, 6);
      }
      // A burning creature sets what it stands on alight, if it will burn.
      else if ((tile.fireTurns ?? 0) === 0) {
        const fuel = getFuel(tile, isUndergrowthHere(state));
        if (fuel > 0) {
          tile.fireTurns = fuel;
          tile.fireBy = a.burnBy;
        }
      }
      if (a.isPlayer) {
        pushLog(state, bDmg === 1 ? 'Your insulation dampens the burn (-1 HP).' : 'You burn for 3 damage!', 'damage');
        triggerCustomMealEffect(state, 'on_fire_damage');
      }
    }
    if (a.freezeTurns > 0) {
      a.freezeTurns -= 1;
    }
    if ((a.stunTurns ?? 0) > 0) {
      a.stunTurns = (a.stunTurns ?? 0) - 1;
    }
    if (thermalImmune && (tile.fireTurns ?? 0) > 0 && a.mealBuff?.id === 'thermal_carapace') {
      a.hp = Math.min(a.maxHp, a.hp + 2);
    }
    if (a.isPlayer && a.mealBuff) {
      if (a.mealBuff.id === 'sand_strider' && state.turn % 4 === 0 && a.hp < a.maxHp) {
        a.hp = Math.min(a.maxHp, a.hp + 1);
      }
      a.mealBuff.turns -= 1;
      if (a.mealBuff.turns <= 0) {
        pushLog(state, `The lingering effect of ${a.mealBuff.name} fades.`, 'info');
        a.mealBuff = null;
      }
    }
    if (a.poisonTurns > 0 && a.isPlayer && hasCybernetic(a, 'filter_lung')) {
      a.poisonTurns = 0;
      pushLog(state, 'Your Filter Lung scrubs the venom from your blood.', 'mutation');
    }
    if (a.poisonTurns > 0) {
      a.poisonTurns -= 1;
      const pGear = hasRespiratorGear(a);
      const pDmg = pGear ? 1 : 2;
      a.hp -= pDmg;
      if (a.isPlayer) pushLog(state, pGear ? 'Respirator filters ease the venom (-1 HP).' : 'Venom courses through your veins (-2 HP).', 'damage');
      if (a.poisonTurns > 0 && rollToughnessSave(a, pGear ? 10 : 14, () => nextRand(state)).success) {
        a.poisonTurns = Math.max(0, a.poisonTurns - 1);
        if (a.isPlayer && a.poisonTurns === 0) {
          pushLog(state, 'Your constitution burns off the last of the venom.', 'info');
        }
      }
    }

    // Fungal Marshes spore infection
    if (a.isPlayer && !a.glowcrust && !hasCybernetic(a, 'filter_lung') && !hasRespiratorGear(a) && state.zoneName.includes('Fungal Marshes') && nextRand(state) < getDiseaseExposureChance(a, 0.015)) {
      a.glowcrust = true;
      pushLog(state, 'Luminous spores take root on your skin — you have contracted GLOWCRUST (+1 AV, -1 DV)!', 'mutation');
    }
  }

  // Clean up enemies slain by fire/acid/poison. Every death goes through handleEnemyDeath, as a bleed does:
  // a Cherub that burned or bled out here once left the roster unbroken, and its Sanctum was cached without
  // it for good (Act I could never end), and companions dying this way dropped none of their gear.
  resolveOriginalBodyDeath(state);
  for (const e of state.enemies.filter((en) => en.hp <= 0)) {
    if (state.visible[idxOf(e.x, e.y)] === 1) pushLog(state, `The ${e.name} succumbs to the elements.`, 'combat');
    handleEnemyDeath(state, e, getFireKiller(state, e));
  }

  if (state.player.hp <= 0 && !state.gameOver && killPlayer(state, 'Claimed by fire, acid, or cavern affliction')) {
    state.player.hp = 0;
    pushLog(state, 'You collapse in the caverns.', 'damage');
  }
  tickDominationTether(state);
}

/** Builds bodily charge; once full, trickles the surplus into the first drained power cell carried. */
function tickElectricalCapacitor(state: TobGameState, ab: ActiveAbilityState): void {
  const profile = getElectricalProfile(getMutationRank(state.player, 'electrical_generation'));
  ab.maxCharges = profile.maxCharges;
  ab.rechargeCounter += 1;
  if (ab.charges < ab.maxCharges) {
    if (ab.rechargeCounter >= profile.chargeInterval) {
      ab.rechargeCounter = 0;
      ab.charges += 1;
    }
    return;
  }
  ab.charges = ab.maxCharges;
  if (ab.rechargeCounter < profile.cellTrickleInterval) return;
  ab.rechargeCounter = 0;
  const worn = state.player.bodyParts.flatMap((bp) => (bp.equipped ? [bp.equipped] : []));
  const drained = [...worn, ...state.player.inventory].find(
    (it) => it.powerCell && (it.cellCharge ?? 0) < POWER_CELL_DEFS[it.powerCell].maxCharge
  );
  if (!drained?.powerCell) return;
  const nextCharge = (drained.cellCharge ?? 0) + 1;
  updateHeldItem(state.player, drained.id, (it) => ({ ...it, cellCharge: nextCharge }));
  pushLog(
    state,
    `Surplus voltage seeps into your ${drained.name} (${nextCharge}/${POWER_CELL_DEFS[drained.powerCell].maxCharge} charge).`,
    'mutation'
  );
}

/** Aligns the stored charge pool with the rank; saves from before 11.3 have no pool at all. */
function syncElectricalPool(actor: TobActor, refill = false): void {
  const ab = actor.abilities?.find((a) => a.id === 'electrical_generation');
  if (!ab) return;
  const { maxCharges } = getElectricalProfile(getMutationRank(actor, 'electrical_generation'));
  const hadPool = ab.maxCharges > 0;
  ab.maxCharges = maxCharges;
  ab.charges = refill || !hadPool ? maxCharges : Math.min(ab.charges, maxCharges);
}

/** Lets a Fugue echo use the caster's combat powers. Returns true if it spent its turn. */
function useEchoAbility(
  state: TobGameState,
  echo: TobActor,
  hostiles: TobActor[],
  nearest: TobActor,
  nearestDist: number
): boolean {
  if (isActorUnderNormality(state.tiles[idxOf(echo.x, echo.y)], echo)) return false;
  echo.abilities = echo.abilities.map((a) => (a.cooldownLeft > 0 ? { ...a, cooldownLeft: a.cooldownLeft - 1 } : a));
  const ready = (id: MutationId) => echo.abilities.some((a) => a.id === id && a.cooldownLeft <= 0 && a.charges > 0);
  if (ready('electrical_generation')) {
    const reach = getElectricalProfile(getMutationRank(echo, 'electrical_generation')).radius;
    const inReach = hostiles.filter((h) => Math.max(Math.abs(h.x - echo.x), Math.abs(h.y - echo.y)) <= reach).length;
    // Echoes cannot recharge, so they hold the discharge until it is worth a turn.
    if ((inReach >= 2 || nearestDist === 1) && dischargeVoltaic(state, echo)) return true;
  }
  if (
    nearestDist >= 2 &&
    nearestDist <= 8 &&
    ready('light_manipulation') &&
    checkShot(state, echo, nearest.x, nearest.y, 'beam').verdict === 'clear'
  ) {
    return fireLaseBeam(state, echo, nearest);
  }
  return false;
}

/** Frees a beguiled creature: its old allegiance returns and the borrowed vigour leaves. */
function releaseThrall(state: TobGameState, thrall: TobActor): void {
  const bond = thrall.beguiled;
  if (!bond) return;
  thrall.isFollower = false;
  thrall.faction = bond.fromFaction;
  thrall.maxHp = Math.max(1, thrall.maxHp - bond.bonusHp);
  thrall.hp = Math.min(thrall.hp, thrall.maxHp);
  thrall.beguiled = undefined;
  pushLog(state, `Your hold on the ${thrall.name} slips, and it remembers itself.`, 'info');
  state.recentPopups.push({ x: thrall.x, y: thrall.y, text: 'FREED', color: '#94a3b8' });
}

function advanceScheduler(state: TobGameState): void {
  state.player.hitFlash = Math.max(0, state.player.hitFlash - 0.5);
  for (const e of state.enemies) {
    e.hitFlash = Math.max(0, e.hitFlash - 0.5);
  }

  let guard = 0;
  while (state.player.energy < 100 && !state.gameOver && guard < 120) {
    guard++;
    const actors: TobActor[] = [state.player, ...state.enemies];
    let minTicks = Infinity;
    const clockCtx = { turn: state.turn, depth: state.depth };
    for (const a of actors) {
      const needed = Math.max(0, 100 - a.energy);
      const effQn = getActorEffectiveQuickness(a, clockCtx);
      const ticks = needed / Math.max(25, effQn);
      if (ticks < minTicks) minTicks = ticks;
    }
    if (minTicks > 0 && Number.isFinite(minTicks)) {
      for (const a of actors) {
        const effQn = getActorEffectiveQuickness(a, clockCtx);
        a.energy += effQn * minTicks;
      }
    }

    const readyNpcs = state.enemies
      .filter((e) => e.energy >= 100)
      .sort((a, b) => b.energy - a.energy);

    for (const npc of readyNpcs) {
      if (state.gameOver) break;
      // The second test skips a body the player has snapped back into earlier in this same round.
      if (npc.hp <= 0 || npc.isPlayer) continue;
      takeNpcTurn(state, npc);
      checkDominationTether(state);
    }
  }

  if (!state.gameOver) {
    state.turn += 1;
    easeGrudges(state, state.turn - 1);
    if (state.turn % 50 === 0) rotAwayCorpses(state);
    if (state.depth === 0 && didClockPhaseChange(state.turn - 1, state.turn)) {
      announceClockPhase(state, getCurrentZoneBiome(state), state.zoneName);
    }
    if ((state.player.lightTurns ?? 0) > 0) {
      state.player.lightTurns = (state.player.lightTurns ?? 1) - 1;
      if (state.player.lightTurns === 0 && state.depth === 0 && getTobTime(state.turn).isDark) {
        pushLog(state, 'Your flare-light gutters out. The dark closes back in.', 'info');
      }
    }
    if (state.clairvoyance && state.clairvoyance.turnsLeft > 0) {
      state.clairvoyance.turnsLeft -= 1;
      if (state.clairvoyance.turnsLeft <= 0) {
        state.clairvoyance = null;
        pushLog(state, 'Your Clairvoyance recedes; the stone turns opaque again.', 'info');
      }
    }

    for (const ab of state.player.abilities) {
      if (ab.cooldownLeft > 0) ab.cooldownLeft -= 1;
      if (ab.id === 'electrical_generation') {
        tickElectricalCapacitor(state, ab);
      } else if (ab.maxCharges > 0 && ab.charges < ab.maxCharges) {
        ab.rechargeCounter += 1;
        if (ab.rechargeCounter >= 8) {
          ab.rechargeCounter = 0;
          ab.charges += 1;
        }
      }
    }

    if (state.isLost) {
      state.lostTurns -= 1;
      if (state.lostTurns <= 0) {
        state.isLost = false;
        state.lostTurns = 0;
        pushLog(state, 'You recognize a ridge landmark and regain your bearings!', 'system');
      }
    }

    if (state.player.sprintTurns > 0) {
      state.player.sprintTurns -= 1;
      if (state.player.sprintTurns === 0) pushLog(state, 'Your sprint ends.', 'info');
    }
    if (state.player.sprintCooldown > 0) state.player.sprintCooldown -= 1;
    if (state.player.salveTurns > 0) {
      state.player.salveTurns -= 1;
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + 3);
    }
    if (state.player.shadeTurns > 0) {
      state.player.shadeTurns -= 1;
      if (state.player.shadeTurns === 0) pushLog(state, 'The shade oil fades—you return to full phase.', 'mutation');
    }

    tickChemistryAndStatuses(state);
    checkQuestProgress(state);
    if (state.gameOver) return;

    if (state.player.bleedTurns > 0 && state.player.shadeTurns === 0) {
      state.player.bleedTurns -= 1;
      if (hasCybernetic(state.player, 'subdermal_aegis_weave') && state.player.bleedTurns > 0) {
        state.player.bleedTurns = Math.max(0, state.player.bleedTurns - 1);
      }
      const bleedLoss = state.player.defects?.includes('thin_blood') ? 2 : 1;
      state.player.hp -= bleedLoss;
      pushLog(state, `Blood trickles from your wound (-${bleedLoss} HP).`, 'damage');
      if (hasArt(state.player, 'stanching') && state.player.bleedTurns > 0) {
        state.player.bleedTurns = 0;
        pushLog(state, 'Your hands find the wound and close it.', 'info');
      }
      if (
        state.player.bleedTurns > 0 &&
        !state.player.defects?.includes('thin_blood') &&
        rollToughnessSave(state.player, 14, () => nextRand(state)).success
      ) {
        state.player.bleedTurns = Math.max(0, state.player.bleedTurns - 1);
        if (state.player.bleedTurns === 0) {
          pushLog(state, 'Your wound clots cleanly.', 'info');
        }
      }
      if (state.player.hp <= 0) {
        killPlayer(state, `Bled out in ${state.zoneName}`);
        return;
      }
    }

    if (state.player.mutations.includes('regeneration')) {
      for (const bp of state.player.bodyParts) {
        if (bp.severed) {
          if (bp.regrowTurns <= 1) {
            bp.severed = false;
            bp.regrowTurns = 0;
            pushLog(state, `Your severed ${bp.label} knits back into place!`, 'mutation');
            state.pendingAudio.push('mutation');
          } else {
            bp.regrowTurns -= 1;
          }
        }
      }
    }

    const photoProfile = state.player.mutations.includes('photosynthetic_skin')
      ? getPhotosyntheticProfile(
          getBaseMutationRank(state.player, 'photosynthetic_skin'),
          getClockPhase(state.turn),
          state.depth
        )
      : null;
    const thirstRate =
      (hasCybernetic(state.player, 'biodynamic_power_plant') ? 0.22 : 0.35) *
      (state.player.mutations.includes('brine_gills') ? 0.65 : 1) *
      (state.player.defects?.includes('amphibious') ? 1.5 : 1) *
      (photoProfile?.active ? photoProfile.thirstMult : 1) *
      getPlayerHeatThirstMultiplier(state) *
      (hasArt(state.player, 'dry_fast') ? 0.6 : 1);
    if (
      photoProfile?.active &&
      photoProfile.regenInterval > 0 &&
      state.turn % photoProfile.regenInterval === 0 &&
      state.player.hp < state.player.maxHp &&
      !isPlayerChilled(state)
    ) {
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + 1);
    }
    if (
      state.player.mutations.includes('brine_gills') &&
      isWaterLike(state.tiles[idxOf(state.player.x, state.player.y)].liquid?.kind) &&
      state.turn % 2 === 0 &&
      state.player.hp < state.player.maxHp
    ) {
      state.player.hp += 1;
    }
    state.player.thirst += thirstRate;
    if (state.player.thirst >= 35 && state.player.waterDrams > 0) {
      state.player.waterDrams -= 1;
      state.player.thirst = 0;
      pushLog(state, 'You sip a dram of cool water from your waterskin.', 'water');
      triggerCustomMealEffect(state, 'on_drink');
      if (state.player.mealBuff?.id === 'hydration_surge' && state.player.hp < state.player.maxHp) {
        const before = state.player.hp;
        state.player.hp = Math.min(state.player.maxHp, state.player.hp + 6);
        pushLog(state, `Your Spiced Brine Stew surges as you drink (+${state.player.hp - before} HP)!`, 'mutation');
      }
      state.pendingAudio.push('drink');
    } else if (state.player.thirst >= 90) {
      state.player.hp -= 1;
      pushLog(state, 'Your throat cracks from dehydration (-1 HP)!', 'damage');
      if (state.player.hp <= 0) {
        killPlayer(state, `Died of thirst in ${state.zoneName}`);
        return;
      }
    }

    const regenInterval = state.player.mutations.includes('regeneration') ? 4 : 12;
    if (
      state.turn % regenInterval === 0 &&
      state.player.hp < state.player.maxHp &&
      state.player.thirst < 75 &&
      !isPlayerChilled(state) &&
      (state.player.mutations.includes('regeneration') || !hasVisibleHostile(state))
    ) {
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + 1);
    }
    if (state.turn % COMPANION_MEND_TURNS === 0 && !hasVisibleHostile(state)) {
      for (const e of getCompanions(state)) {
        if (!e.isTemporalClone && e.bleedTurns <= 0) e.hp = Math.min(e.maxHp, e.hp + getCompanionMend(e.maxHp));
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
    applyClairvoyanceToFov(state);
  }
}

export function hasVisibleHostile(state: TobGameState): boolean {
  return state.enemies.some((e) => isHostileToPlayer(state, e) && state.visible[idxOf(e.x, e.y)] === 1);
}

// ============================================================================
// Player Actions
// ============================================================================
/**
 * Phase 24A: makes `tiles` the live local map, binds the engine to its size and resizes `visible`.
 * Every zone change goes through here; `explored` is the caller's to set (fresh or from the cache).
 */
function installZoneMap(state: TobGameState, tiles: TileCell[], mapW?: number, mapH?: number): void {
  const d = mapW && mapH && tiles.length === mapW * mapH ? { w: mapW, h: mapH } : inferMapDims(tiles.length);
  state.tiles = tiles;
  state.mapW = d.w;
  state.mapH = d.h;
  bindMapDims(d.w, d.h);
  state.visible = new Uint8Array(d.w * d.h);
  state.routineZoneKey = undefined;
}

function cloneForMutation(prev: TobGameState): TobGameState {
  bindStateMap(prev);
  return {
    ...prev,
    // Phase 13.2: copy every cell so in-place writes to liquid / fireTurns / iceTurns / kind on the
    // clone can never leak into `prev.tiles` (React may replay an update against the old state).
    tiles: prev.tiles.map((c) => ({ ...c })),
    visible: new Uint8Array(prev.visible),
    explored: new Uint8Array(prev.explored),
    factionRep: { ...prev.factionRep },
    player: {
      ...prev.player,
      attrs: { ...prev.player.attrs },
      mutations: [...prev.player.mutations],
      mutationRanks: prev.player.mutationRanks ? { ...prev.player.mutationRanks } : prev.player.mutationRanks,
      installedCybernetics: prev.player.installedCybernetics ? [...prev.player.installedCybernetics] : prev.player.installedCybernetics,
      abilities: prev.player.abilities.map((a) => ({ ...a })),
      bodyParts: prev.player.bodyParts.map((bp) => ({ ...bp })),
      // Vessels are replaced copy-on-write by the liquid verbs; copy them anyway so a stray
      // in-place write cannot reach the previous state.
      inventory: prev.player.inventory.map((it) => (it.vesselKind ? { ...it } : it)),
      // Mutated in place by pour/scoop/decant and the per-turn meal countdowns; copy so the
      // previous state is never edited (React may replay an update against it).
      flasks: prev.player.flasks ? { ...prev.player.flasks } : prev.player.flasks,
      ammoPool: prev.player.ammoPool ? { ...prev.player.ammoPool } : prev.player.ammoPool,
      mealBuff: prev.player.mealBuff ? { ...prev.player.mealBuff } : prev.player.mealBuff,
      customMeal: prev.player.customMeal ? { ...prev.player.customMeal } : prev.player.customMeal,
      combatCooldowns: prev.player.combatCooldowns ? { ...prev.player.combatCooldowns } : prev.player.combatCooldowns,
      crimes: prev.player.crimes ? { ...prev.player.crimes } : prev.player.crimes,
    },
    enemies: prev.enemies.map((e) => ({
      ...e,
      bodyParts: e.bodyParts.map((bp) => ({ ...bp })),
      shopStock: e.shopStock ? [...e.shopStock] : undefined,
      ammoPool: e.ammoPool ? { ...e.ammoPool } : e.ammoPool,
      // Present on a dominator's empty body and on bodies they have left.
      combatCooldowns: e.combatCooldowns ? { ...e.combatCooldowns } : undefined,
      // A dominator's empty body carries the crime tally.
      crimes: e.crimes ? { ...e.crimes } : e.crimes,
    })),
    clairvoyance: prev.clairvoyance ? { ...prev.clairvoyance } : prev.clairvoyance,
    groundItems: [...prev.groundItems],
    logs: [...prev.logs],
    pendingAudio: [],
    recentPopups: [],
    recentShots: [],
  };
}

export function performMoveOrAttack(
  prev: TobGameState,
  dx: number,
  dy: number,
  forceAttack = false
): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  const state = cloneForMutation(prev);
  const nx = state.player.x + dx;
  const ny = state.player.y + dy;

  if (!inBounds(nx, ny)) return performScreenEdgeTransition(prev, nx, ny);

  const conduit = state.tiles[idxOf(nx, ny)];
  if (conduit.kind === 'furniture' && conduit.feature === 'conduit') {
    state.tiles[idxOf(nx, ny)] = { ...conduit, kind: 'floor', feature: undefined, scorched: true };
    state.conduitBroken = true;
    pushLog(state, 'You tear the conduit open in a spray of gold sparks. Somewhere in the vault the Cherub’s halberd falters: its Reaping will come half as often.', 'crit');
    state.recentPopups.push({ x: nx, y: ny, text: 'CONDUIT CUT', color: '#fde047' });
    state.pendingAudio.push('clang');
    state.player.energy -= 100;
    advanceScheduler(state);
    return state;
  }
  // Act III: the Sump's seals answer a bump, and its cordon answers a step in sight of the audit.
  const sealed = workSumpSeal(state, nx, ny);
  if (sealed) return sealed;
  if (!getActorAt(state, nx, ny)) {
    const stopped = checkSumpCordon(state, nx, ny);
    if (stopped) return stopped;
  }

  const occupant = state.enemies.find((e) => e.x === nx && e.y === ny);
  if (occupant) {
    if (state.domination?.originalBodyId === occupant.id) {
      snapBackFromDomination(state, 'You lay a borrowed hand on your own brow and fall back into yourself.');
      return state;
    }
    // Companions, and a dominated host's own kind, make way: the host moves through its herd.
    // A merchant of the host's own kind talks and trades instead (getTradeTerms prices it as kin).
    if (!forceAttack && (occupant.isFollower || (isKinOfHost(state.player, occupant) && !occupant.isMerchant))) {
      swapPlacesWithPlayer(state, occupant);
      state.player.energy -= getActorMoveCost(state.player);
      state.pendingAudio.push('step');
      advanceScheduler(state);
      return state;
    }
    if (!forceAttack && !isHostileToPlayer(state, occupant)) {
      if (state.player.glotrot) {
        pushLog(state, 'Your tongue is rotted by Glotrot—you cannot speak to barter! Cure it with a Corpus Draught.', 'damage');
        return state;
      }
      // Quirk batch 6: a bump wakes a sleeper gently. No grudge, no crime: night is never a waiting room.
      const groggy = Boolean(occupant.asleep);
      if (groggy) {
        occupant.asleep = false;
        occupant.wokeUntil = state.turn + WAKE_TURNS;
      }
      restockMerchantIfDue(state, occupant);
      talkToQuestFolk(state, occupant);
      // Phase 23: a bump opens the dialogue card; trade is one of its choices, for those who trade.
      state.activeTalkNpcId = occupant.id;
      state.activeTradeNpcId = null;
      pushLog(
        state,
        groggy ? `${occupant.name} startles awake and blinks at you: "Mm? At this hour? ...Speak, then."` : `${occupant.name}: "Live and drink, pilgrim."`,
        'water'
      );
      return state;
    }
    // Quirk batch 7: one who turned on you over a quarrel may yet be talked down: the first bump opens the card.
    if (!forceAttack && !occupant.talkDownOffered && canTalkDown(state, occupant)) {
      occupant.talkDownOffered = true;
      state.activeTalkNpcId = occupant.id;
      state.activeTradeNpcId = null;
      pushLog(state, `${occupant.name} squares up to you, but has not struck yet. There may still be words for this.`, 'info');
      return state;
    }
    if (forceAttack && (occupant.isFollower || !isHostileToPlayer(state, occupant))) {
      // Phase 12.3: the blow itself (resolveMeleeAttack -> registerAssault) provokes the victim and
      // every witness; no faction-wide hostility is hard-set here.
      occupant.isFollower = false;
      pushLog(state, `You force-attack ${occupant.name}!`, 'damage');
    }
    state.lockedTargetId = occupant.id;
    resolveMeleeAttack(state, state.player, occupant);
    state.player.energy -= 100;
    advanceScheduler(state);
    return state;
  }

  if (forceAttack) {
    const fTile = state.tiles[idxOf(nx, ny)];
    // Phase 22: digging is deliberate. A wall the pilgrim can work (pickaxe, cracked, salt, vault door) is dug.
    const dig = getWallDig(state, fTile, nx, ny);
    if (dig) {
      damageWallTile(state, nx, ny, dig.damage, dig.source, false, false);
      if (fTile.kind === 'vault_door' && !dig.hasPickaxe && dig.damage <= 3) {
        pushLog(state, 'Tip: Wield a Mining Pickaxe, use Acid/Thermal grenades, or Phase through chrome doors.', 'info');
      }
      state.player.energy -= 100;
      advanceScheduler(state);
      return state;
    }
    const isInterior = nx > 0 && nx < MAP_W - 1 && ny > 0 && ny < MAP_H - 1;
    // A wall getWallDig turns away does not give to blows: stone wants a pickaxe, chrome a pickaxe or a charge.
    // Walls only ever lose HP through damageWallTile, on its material scale.
    const refusal = isInterior ? getWallSmashRefusal(fTile) : null;
    if (refusal) {
      pushLog(state, refusal, 'info');
      state.recentPopups.push({ x: nx, y: ny, text: 'NO GIVE', color: '#64748b' });
      return state;
    }
    if (isInterior && fTile.kind === 'door') {
      // A shut door is timber: the same DOOR_HP a pursuer's claws work through.
      const curHp = fTile.wallHp ?? DOOR_HP;
      const dmg = Math.max(4, 5 + attrMod(getActorEffectiveStr(state.player)) * 2);
      const nextHp = curHp - dmg;
      if (nextHp <= 0) {
        fTile.openDoor = false;
        fTile.kind = 'floor';
        fTile.wallHp = undefined;
        computeFov(state.tiles, state.player.x, state.player.y, getStateFovRadius(state), state.visible, state.explored);
        state.recentPopups.push({ x: nx, y: ny, text: 'SMASHED', color: '#fb923c' });
        pushLog(state, 'You smash the door to splinters!', 'combat');
      } else {
        fTile.wallHp = nextHp;
        state.recentPopups.push({ x: nx, y: ny, text: `-${dmg}`, color: '#cbd5e1' });
        pushLog(state, `You batter the door (${nextHp}/${DOOR_HP} HP).`, 'info');
      }
      state.pendingAudio.push('hit');
    } else {
      pushLog(state, 'You swing into empty air.', 'info');
      state.pendingAudio.push('miss');
    }
    state.player.energy -= 100;
    advanceScheduler(state);
    return state;
  }

  const tile = state.tiles[idxOf(nx, ny)];
  if (tile.isAscensionPylon) {
    state.pylonPromptOpen = true;
    return state;
  }
  if (tile.kind === 'shrine') {
    inspectShrine(state, tile);
    state.player.energy -= 100;
    advanceScheduler(state);
    return state;
  }
  if (tile.container) {
    if (!openDungeonContainer(state, nx, ny)) return state;
    state.player.energy -= 100;
    advanceScheduler(state);
    return state;
  }
  const isInterior = nx > 0 && ny > 0 && nx < MAP_W - 1 && ny < MAP_H - 1;

  if ((tile.forceWallTurns ?? 0) > 0 && (state.player.phaseTurns ?? 0) <= 0) {
    pushLog(state, 'A shimmering Force Wall blocks the passage.', 'info');
    return prev;
  }

  if (!isWalkableTile(tile.kind)) {
    // Phased pilgrims drift straight through solid interior matter
    if ((state.player.phaseTurns ?? 0) > 0 && isInterior) {
      state.player.x = nx;
      state.player.y = ny;
      state.player.energy -= getActorMoveCost(state.player);
      state.pendingAudio.push('step');
      pushLog(state, 'You drift through solid strata out of phase.', 'mutation');
      advanceScheduler(state);
      return state;
    }

    // Standard doors swing open on bump
    if (tile.kind === 'door') {
      tile.kind = 'floor';
      tile.openDoor = true;
      pushLog(state, 'You push open the doorway. (Press H to shut it)', 'info');
      settleOnArrival(state);
      state.pendingAudio.push('stairs');
      state.player.energy -= 100;
      advanceScheduler(state);
      return state;
    }

    // Phase 22: walking into a wall never digs it, held keys and all. Digging takes Ctrl + direction (or the
    // Dig key, then a direction); the first workable wall bumped says so once.
    if (!state.digHintShown && getWallDig(state, tile, nx, ny)) {
      state.digHintShown = true;
      pushLog(state, 'This wall could be dug. Hold Ctrl with a direction (or press - then a direction) to dig or smash.', 'system');
      return state;
    }

    return prev;
  }

  state.player.x = nx;
  state.player.y = ny;
  state.player.energy -= getActorMoveCost(state.player);
  state.pendingAudio.push('step');

  const underfoot = state.groundItems.filter((it) => it.x === nx && it.y === ny);
  if (underfoot.length > 0) {
    const names = underfoot.map((it) => it.name).join(', ');
    pushLog(state, `You see here: ${names}. (Press G to pick up)`, 'loot');
  }

  if (tile.kind === 'stairs_down') {
    pushLog(state, 'A jagged spiral stair leads deeper into the dark. (Press > to descend)', 'system');
  } else if (tile.kind === 'stairs_up') {
    pushLog(
      state,
      state.depth === 0
        ? 'A ridge path leads out to the Overworld. (Press < or M)'
        : 'Stone steps ascend toward the upper stratum. (Press < to ascend)',
      'system'
    );
  }

  scanIntPassiveDetection(state);
  advanceScheduler(state);
  return state;
}

export function performWait(prev: TobGameState): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  const state = cloneForMutation(prev);
  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}

/** Phase 13.1: thirst level at which resting refuses/halts when the waterskin is dry. */
export const REST_THIRST_CRITICAL = 75;
/** Longest single rest: one full day. */
export const REST_MAX_TURNS = 1200;

export type RestTarget = { kind: 'turns'; turns: number } | { kind: 'phase'; phase: ClockPhase } | { kind: 'healed' };

/** Why a rest could not start (null = it may). */
export function getRestBlocker(state: TobGameState): string | null {
  if (state.gameOver) return 'You are dead.';
  if (state.viewMode !== 'local') return 'Enter a zone to make camp before resting.';
  if (hasVisibleHostile(state)) return 'You cannot rest with hostiles in sight.';
  if (state.player.thirst >= REST_THIRST_CRITICAL && state.player.waterDrams <= 0) {
    return 'You are too parched to rest — find water first.';
  }
  return null;
}

/**
 * Phase 13.1: safe wait. Steps whole turns through the normal scheduler and halts the moment a
 * hostile enters line of sight, the pilgrim loses HP, or thirst turns critical with no water left.
 */
export function performRest(prev: TobGameState, target: RestTarget): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  const state = cloneForMutation(prev);
  const blocker = getRestBlocker(state);
  if (blocker) {
    pushLog(state, blocker, 'info');
    return state;
  }
  if (target.kind === 'healed' && state.player.hp >= state.player.maxHp) {
    pushLog(state, 'You have no wounds to sleep off.', 'info');
    return state;
  }
  const goal =
    target.kind === 'healed'
      ? REST_MAX_TURNS
      : target.kind === 'turns'
      ? Math.max(1, Math.min(REST_MAX_TURNS, Math.floor(target.turns)))
      : Math.min(REST_MAX_TURNS, turnsUntilPhase(state.turn, target.phase));
  const startTurn = state.turn;
  const startDrams = state.player.waterDrams;
  const firstRestLogId = state.nextId;
  let halt: string | null = null;
  for (let i = 0; i < goal && !state.gameOver; i++) {
    const hpBefore = state.player.hp;
    state.player.energy -= 100;
    advanceScheduler(state);
    if (state.gameOver) break;
    if (state.player.hp < hpBefore) {
      halt = 'Pain jolts you out of your rest!';
      break;
    }
    if (hasVisibleHostile(state)) {
      halt = 'Something hostile comes into view — you scramble up!';
      break;
    }
    if (state.player.thirst >= REST_THIRST_CRITICAL && state.player.waterDrams <= 0) {
      halt = 'Your throat is cracking — you cannot rest without water.';
      break;
    }
    if (target.kind === 'healed' && state.player.hp >= state.player.maxHp) break;
  }
  state.pendingAudio = Array.from(new Set(state.pendingAudio));
  // Fold the per-dram sips of a long rest into one line (the log keeps only the last 140 entries).
  const SIP_LINE = 'You sip a dram of cool water from your waterskin.';
  state.logs = state.logs.filter((l) => l.id < firstRestLogId || l.text !== SIP_LINE);
  if (!state.gameOver) {
    const t = getTobTime(state.turn);
    const elapsed = state.turn - startTurn;
    const drank = startDrams - state.player.waterDrams;
    if (drank > 0) pushLog(state, `You drank ${drank} dram${drank === 1 ? '' : 's'} of water while resting.`, 'water');
    pushLog(
      state,
      halt
        ? `${halt} (rested ${elapsed} turns · ${formatClockReadout(t)})`
        : `You rest for ${elapsed} turns. ${t.icon} ${formatClockReadout(t)}.`,
      halt ? 'damage' : 'system'
    );
  }
  return state;
}

/** Phase 23: set a pack item down at your feet (local zones only). Errand goods stay with you. */
export function performDropItem(prev: TobGameState, itemId: string): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  const item = prev.player.inventory.find((it) => it.id === itemId);
  if (!item) return prev;
  const state = cloneForMutation(prev);
  if (item.questId) {
    pushLog(state, `You keep the ${item.name}. Someone is waiting for it.`, 'info');
    return state;
  }
  state.player.inventory = state.player.inventory.filter((it) => it.id !== itemId);
  state.groundItems.push({ ...item, x: state.player.x, y: state.player.y, droppedByPlayer: true });
  pushLog(state, `You set down ${item.unidentified ? item.unidentifiedName || 'a strange artifact' : item.name}.`, 'info');
  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}

export function performPickup(prev: TobGameState): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  const { x, y } = prev.player;
  const found = prev.groundItems.filter((it) => it.x === x && it.y === y);
  if (found.length === 0) {
    const cell = prev.tiles[idxOf(x, y)];
    const harvest = getHarvest(cell);
    const harvestTpl = harvest && ITEM_TEMPLATES.find((t) => t.ingredientKind === harvest.ingredient);
    if (harvest && harvestTpl) {
      const state = cloneForMutation(prev);
      state.tiles[idxOf(x, y)] = { ...state.tiles[idxOf(x, y)], feature: undefined };
      const item = createItemFromTemplate(state, harvestTpl);
      state.player.inventory.push(item);
      pushLog(state, `${harvest.line} (+${item.name})`, 'loot');
      state.pendingAudio.push('pickup');
      state.player.energy -= 100;
      advanceScheduler(state);
      return state;
    }
    if (cell.feature === 'crop') {
      const state = cloneForMutation(prev);
      pushLog(state, 'These crops are weeks from ripe, and somebody is counting the rows.', 'info');
      return state;
    }
    if (cell.liquid && cell.liquid.drams > 0) {
      const state = cloneForMutation(prev);
      const tIdx = idxOf(x, y);
      const lKind = cell.liquid.kind;
      const purified = lKind === 'brackish_water' && bearsSeal(state);
      if (lKind === 'water' || purified) {
        // Water rejoins the hydration/currency ledger; the whole (possibly mixed) pool is scooped.
        const scooped = cell.liquid.drams;
        const isTownWater = Boolean(cell.civicWater);
        const townName = state.overworld[owIdxOf(state.owX, state.owY)]?.name ?? 'the settlement';
        const waterScene: CrimeSceneInput = { x, y, victimFaction: 'merchants', thing: `${scooped} drams of cistern water` };
        if (isTownWater && warnBeforeTheft(state, 'water', waterScene, townName)) return state;
        // Copy-on-write: never touch the cell object `prev.tiles` still holds.
        state.tiles[tIdx] = { ...state.tiles[tIdx], liquid: null };
        if (isTownWater && reportCrime(state, 'water_theft', waterScene) === 0) {
          pushLog(state, 'No one sees you dip into the town water.', 'info');
        }
        state.player.waterDrams += scooped;
        pushLog(state, purified ? `The brine runs clear as you draw it: ${scooped} drams of fresh water.` : `You collect ${scooped} drams of fresh water from the pool.`, 'water');
      } else {
        // Anything else needs a vessel that can safely hold it; the rest stays on the ground.
        const avail = normalizeMixture(cell.liquid)[lKind] ?? 0;
        const res = storeCarriedLiquid(state, lKind, avail);
        if (res.stored <= 0) {
          pushLog(state, `${res.refusal} The ${LIQUID_DEFS[lKind]?.label.toLowerCase() ?? lKind} stays where it is.`, 'info');
          return state;
        }
        state.tiles[tIdx] = { ...state.tiles[tIdx], liquid: takeLiquidFromPool(cell.liquid, lKind, res.stored).remaining };
        pushLog(
          state,
          lKind === 'brackish_water'
            ? `You bottle ${res.stored} drams of brackish water. Not fit to drink: boil it at a campfire (C) for fresh.`
            : `You bottle ${res.stored} drams of ${LIQUID_DEFS[lKind]?.label.toLowerCase() ?? lKind} into your vessels (pour, splash or throw from the pack).`,
          'loot'
        );
      }
      state.pendingAudio.push('drink');
      state.player.energy -= 100;
      advanceScheduler(state);
      return state;
    }
    return prev;
  }

  const state = cloneForMutation(prev);
  // A body in the pile is picked up last, and only on purpose.
  const picked = found.find((it) => !it.corpse) ?? found[0];
  if (picked.ownerFaction) {
    const owner = picked.ownerLabel ?? getFactionDisplayName(picked.ownerFaction, state.sultans);
    const itemScene: CrimeSceneInput = { x, y, victimFaction: picked.ownerFaction, thing: picked.name };
    if (warnBeforeTheft(state, picked.id, itemScene, owner)) return state;
    if (reportCrime(state, 'theft', itemScene) === 0) {
      pushLog(state, `No one sees you lift the ${picked.name}.`, 'info');
    }
  }
  state.groundItems = state.groundItems.filter((it) => it.id !== picked.id);

  if (picked.kind === 'waterskin' && picked.waterDrams) {
    state.player.waterDrams += picked.waterDrams;
    pushLog(state, `You pour ${picked.waterDrams} drams of fresh water into your waterskin.`, 'water');
    state.pendingAudio.push('drink');
  } else if (picked.kind === 'ammo' && picked.ammoKind && picked.ammoCount) {
    const pool = state.player.ammoPool ?? { arrow: state.player.ammo, slug: 0, cell: 0 };
    pool[picked.ammoKind] = (pool[picked.ammoKind] ?? 0) + picked.ammoCount;
    state.player.ammoPool = pool;
    state.player.ammo = pool.arrow + pool.slug + pool.cell;
    pushLog(state, `Picked up ${picked.ammoCount} ${AMMO_LABELS[picked.ammoKind]}.`, 'loot');
    state.pendingAudio.push('pickup');
  } else {
    // Stolen goods stay stolen (stolenFrom) whoever holds them; only a fence or the owners' own store clears it.
    const cleanItem: TobItem = {
      ...picked,
      x: undefined,
      y: undefined,
      ownerFaction: undefined,
      ownerLabel: undefined,
      droppedByPlayer: undefined,
      stolenFrom: picked.ownerFaction ?? picked.stolenFrom,
    };
    state.player.inventory.push(cleanItem);
    pushLog(state, `Picked up ${cleanItem.name}.`, 'loot');
    state.pendingAudio.push('pickup');
  }

  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}

/**
 * Use a consumable or equip gear. When `targetPartId` is given and names an intact body part
 * whose slot matches the item, gear goes onto that exact limb (quick-swap from the limb tree);
 * otherwise the first free matching limb is used, falling back to the first matching limb.
 */
export function performUseOrEquipItem(prev: TobGameState, itemId: string, targetPartId?: string): TobGameState {
  if (prev.gameOver) return prev;
  const item = prev.player.inventory.find((i) => i.id === itemId);
  if (!item) return prev;
  if (item.recoilerKind) return performActivateRecoiler(prev);
  if (item.corpse) return performEatCorpse(prev, itemId);
  if (isVesselItem(item)) return performDrinkVessel(prev, itemId);

  const state = cloneForMutation(prev);

  if (item.kind === 'consumable') {
    if (item.dataDiskRecipeId) {
      const recipe = TINKER_RECIPES.find((r) => r.id === item.dataDiskRecipeId);
      if (!recipe) return state;
      if (hasLearnedTinkerRecipe(state.player, recipe.id)) {
        pushLog(
          state,
          `You already know the ${recipe.name} schematic. Keep the disk to barter.`,
          'info'
        );
        return state;
      }
      state.player.knownTinkerRecipes = [...getKnownTinkerRecipes(state.player), recipe.id];
      state.player.inventory = state.player.inventory.filter((it) => it.id !== item.id);
      state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'SCHEMATIC LEARNED!', color: '#38bdf8' });
      const effInt = getActorEffectiveInt(state.player);
      const intNote =
        effInt < recipe.minInt
          ? ` Requires INT ${recipe.minInt} to fabricate (your INT: ${effInt}).`
          : ' Ready to fabricate in the Tinkering tab.';
      pushLog(
        state,
        `Uploaded Data Disk: ${recipe.name} (Tinker Tier ${recipe.tinkerTier}).${intNote}`,
        'mutation'
      );
      state.pendingAudio.push('mutation');
      return state;
    }
    if (item.gadgetKind === 'portable_wall') {
      const dirs = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];
      let placed = 0;
      for (const [dx, dy] of dirs) {
        if (placed >= 3) break;
        const tx = state.player.x + dx;
        const ty = state.player.y + dy;
        if (tx <= 0 || tx >= MAP_W - 1 || ty <= 0 || ty >= MAP_H - 1) continue;
        const t = state.tiles[idxOf(tx, ty)];
        if (t && t.kind === 'floor' && !getActorAt(state, tx, ty)) {
          t.kind = 'wall';
          (t as any).wallHp = 18;
          placed++;
        }
      }
      if (placed === 0) {
        pushLog(state, 'No open adjacent floor tiles to deploy Portable Wall.', 'info');
        return state;
      }
      state.player.inventory = state.player.inventory.filter((it) => it.id !== item.id);
      computeFov(state.tiles, state.player.x, state.player.y, getStateFovRadius(state), state.visible, state.explored);
      state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'WALL DEPLOYED!', color: '#cbd5e1' });
      pushLog(state, `Portable Wall expands with a hiss, sealing ${placed} adjacent tiles in solid stone.`, 'mutation');
      state.pendingAudio.push('pickup');
      return state;
    }
    if (item.gadgetKind === 'hologram_bracelet') {
      if (isActorUnderNormality(state.tiles[idxOf(state.player.x, state.player.y)], state.player)) {
        pushLog(state, 'Ontological normality scrambles the Hologram Bracelet projection!', 'info');
        return state;
      }
      const charge = item.cellCharge ?? 1;
      if (charge <= 0) {
        pushLog(state, 'Hologram Bracelet is drained! Socket a fresh Power Cell.', 'info');
        return state;
      }
      const dirs = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];
      let spot: { x: number; y: number } | null = null;
      for (const [dx, dy] of dirs) {
        const tx = state.player.x + dx;
        const ty = state.player.y + dy;
        if (tx <= 0 || tx >= MAP_W - 1 || ty <= 0 || ty >= MAP_H - 1) continue;
        const t = state.tiles[idxOf(tx, ty)];
        if (t && isWalkableTile(t.kind) && !getActorAt(state, tx, ty)) {
          spot = { x: tx, y: ty };
          break;
        }
      }
      if (!spot) {
        pushLog(state, 'No open adjacent tile to project a Hologram Decoy.', 'info');
        return state;
      }
      const decoy = buildHologramDecoyActor(`holo_${state.nextId++}`, spot.x, spot.y);
      state.enemies.push(decoy as unknown as TobActor);
      state.player.inventory = state.player.inventory.map((it) =>
        it.id === item.id ? { ...it, cellCharge: Math.max(0, charge - 1) } : it
      );
      state.recentPopups.push({ x: spot.x, y: spot.y, text: 'HOLOGRAM!', color: '#38bdf8' });
      pushLog(state, `Your Hologram Bracelet projects a shimmering decoy (${Math.max(0, charge - 1)} charge left).`, 'mutation');
      state.pendingAudio.push('mutation');
      return state;
    }
    if (item.gadgetKind === 'force_bracelet') {
      if (isActorUnderNormality(state.tiles[idxOf(state.player.x, state.player.y)], state.player)) {
        pushLog(state, 'Ontological normality collapses the Force Bracelet field immediately!', 'info');
        return state;
      }
      const charge = item.cellCharge ?? 1;
      if (charge <= 0) {
        pushLog(state, 'Force Bracelet is drained! Socket a fresh Power Cell.', 'info');
        return state;
      }
      state.player.shadeTurns = Math.max(state.player.shadeTurns, 5);
      state.player.inventory = state.player.inventory.map((it) =>
        it.id === item.id ? { ...it, cellCharge: Math.max(0, charge - 1) } : it
      );
      state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'FORCEFIELD!', color: '#a855f7' });
      pushLog(state, `Force Bracelet hums to life — a personal phase-forcefield shields you for 5 turns (${Math.max(0, charge - 1)} charge left).`, 'mutation');
      state.pendingAudio.push('mutation');
      return state;
    }
    if (item.isSprayABrain) {
      pushLog(state, 'Spray-a-Brain needs aiming: use it from the pack, then pick a direction.', 'info');
      return state;
    }
    if (item.isEatersNectar) {
      state.player.attrs.str += 1;
      state.player.attrs.agi += 1;
      state.player.attrs.tou += 1;
      state.player.attrs.int += 1;
      state.player.attrs.wil += 1;
      state.player.attrs.ego += 1;
      state.player.maxHp += 12;
      state.player.hp = state.player.maxHp;
      state.player.inventory = state.player.inventory.filter((it) => it.id !== item.id);
      state.recentPopups.push({ x: state.player.x, y: state.player.y, text: '+1 ALL STATS', color: '#fde047' });
      pushLog(
        state,
        "Golden Eater's Nectar floods your veins: +1 to all attributes, +12 Max HP, and full restoration!",
        'mutation'
      );
      state.pendingAudio.push('mutation');
      state.player.energy -= 100;
      advanceScheduler(state);
      return state;
    }
    if (item.isBrainBrine) {
      state.player.attrs.int += 2;
      state.player.attrs.ego += 1;
      state.player.inventory = state.player.inventory.filter((it) => it.id !== item.id);
      // Draw only from real mental mutations (the old list named two that do not exist and crashed).
      const mentalPool: MutationId[] = (Object.values(MUTATION_DEFS) as MutationDef[])
        .filter((d) => d.category === 'mental' && !state.player.mutations.includes(d.id))
        .map((d) => d.id);
      let granted = '';
      if (state.player.genotype === 'mutant' && mentalPool.length > 0) {
        const gained = pickOne(state, mentalPool);
        state.player.mutations.push(gained);
        const mDef = MUTATION_DEFS[gained];
        if (mDef.active) {
          state.player.abilities.push({
            id: gained,
            cooldownLeft: 0,
            charges: mDef.maxCharges ?? 0,
            maxCharges: mDef.maxCharges ?? 0,
            rechargeCounter: 0,
          });
        }
        granted = ` Gained mental mutation: ${mDef.name}!`;
      }
      const backlashChance = getBrainBrineBacklashChance(state.player);
      if (nextRand(state) < backlashChance) {
        state.player.attrs.wil = Math.max(8, state.player.attrs.wil - 2);
        state.player.hp = Math.max(1, state.player.hp - 14);
        state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'BRAIN BURN!', color: '#f43f5e' });
        pushLog(
          state,
          `Brain Brine sears your cortex! (Failed WIL resist — +2 INT, +1 EGO, -2 WIL, -14 HP).${granted}`,
          'damage'
        );
      } else {
        state.recentPopups.push({ x: state.player.x, y: state.player.y, text: '+2 INT +1 EGO', color: '#c084fc' });
        pushLog(
          state,
          `Brain Brine crystallizes your thoughts! (+2 INT, +1 EGO).${granted}`,
          'mutation'
        );
      }
      state.pendingAudio.push('mutation');
      state.player.energy -= 100;
      advanceScheduler(state);
      return state;
    }
    if (item.isBook) {
      const title = item.bookTitle || item.name;
      const excerpt = item.bookExcerpt || item.loreText || item.description;
      pushLog(state, `[${title}] — ${excerpt}`, 'system');
      if (!item.bookRead) {
        state.player.inventory = state.player.inventory.map((it) =>
          it.id === item.id ? { ...it, bookRead: true } : it
        );
        state.player.xp += 30;
        state.codicesRead = (state.codicesRead ?? 0) + 1;
        state.recentPopups.push({ x: state.player.x, y: state.player.y, text: '+30 XP CODEX', color: '#fde047' });
        if (typeof item.sultanIdx === 'number' && state.sultans?.[item.sultanIdx]) {
          const k0 = `sultan-${item.sultanIdx}-0`;
          const k1 = `sultan-${item.sultanIdx}-1`;
          const addKey = !state.discoveredLoreIds.includes(k0) ? k0 : !state.discoveredLoreIds.includes(k1) ? k1 : null;
          if (addKey) state.discoveredLoreIds = [...state.discoveredLoreIds, addKey];
          revealHistoricSiteForSultan(state, item.sultanIdx);
        }
        readLeaseMargin(state, item.sultanIdx);
        state.pendingAudio.push('mutation');
        checkQuestProgress(state);
      } else {
        const before = state.discoveredLoreIds.length;
        readLeaseMargin(state, item.sultanIdx);
        if (state.discoveredLoreIds.length > before) checkQuestProgress(state);
        else pushLog(state, '(Already studied—you can still barter this volume to merchants.)', 'info');
      }
      return state;
    }
    if (item.isCloningDraught) {
      const adjTarget = state.enemies.find(
        (e) => !e.isTemporalClone && e.hp > 0 && Math.max(Math.abs(e.x - state.player.x), Math.abs(e.y - state.player.y)) <= 1
      );
      const sourceActor = adjTarget ?? state.player;
      const dirs = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];
      let spot: { x: number; y: number } | null = null;
      for (const [dx, dy] of dirs) {
        const sx = sourceActor.x + dx;
        const sy = sourceActor.y + dy;
        if (inBounds(sx, sy) && isWalkableTile(state.tiles[idxOf(sx, sy)].kind) && !getActorAt(state, sx, sy)) {
          spot = { x: sx, y: sy };
          break;
        }
      }
      if (!spot) {
        pushLog(state, 'No adjacent open tile for the Cloning Draught to coalesce.', 'info');
        return state;
      }
      const cloned = buildCloningDraughtActor(sourceActor, spot.x, spot.y, () => state.nextId++);
      state.enemies.push(cloned);
      state.player.inventory = state.player.inventory.filter((it) => it.id !== item.id);
      state.recentPopups.push({ x: spot.x, y: spot.y, text: 'CLONED!', color: '#f472b6' });
      pushLog(
        state,
        `Pink bio-foam surges and hardens into ${cloned.name}!`,
        'mutation'
      );
      state.pendingAudio.push('mutation');
      state.player.energy -= 100;
      advanceScheduler(state);
      return state;
    }
    if (item.isMetamorphicPolygel) {
      const targetItem = pickPolygelTarget(state.player, item.id);
      if (!targetItem) {
        pushLog(state, 'You have no eligible item or relic to replicate with Metamorphic Polygel.', 'info');
        return state;
      }
      const dup = cloneItemDeep(targetItem, () => state.nextId++);
      state.player.inventory = state.player.inventory.filter((it) => it.id !== item.id);
      state.player.inventory.push(dup);
      state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'DUPLICATED!', color: '#38bdf8' });
      pushLog(
        state,
        `Metamorphic Polygel flows over ${targetItem.name} and hardens into an exact replica!`,
        'loot'
      );
      state.pendingAudio.push('mutation');
      state.player.energy -= 100;
      advanceScheduler(state);
      return state;
    }
    if (item.exoticPhial && !item.vesselKind) {
      // Legacy consumable phial (pre-13.2 save): it becomes a real Glass Phial vessel in place.
      const phial: TobItem = {
        ...item,
        kind: 'waterskin',
        vesselKind: 'glass_phial',
        liquidKind: item.exoticPhial,
        liquidDrams: 2,
        liquidCapacity: VESSEL_DEFS.glass_phial.capacity,
      };
      replacePlayerItem(state, phial);
      const label = LIQUID_DEFS[item.exoticPhial]?.label ?? item.exoticPhial;
      pushLog(state, `You check the seal on ${item.name}: 2 drams of ${label}, ready to pour, splash or throw from your pack.`, 'mutation');
      return state;
    }
    state.player.inventory = state.player.inventory.filter((i) => i.id !== itemId);
    if (item.consumableEffect) {
      applyCatalogConsumable(state, item);
      state.player.energy -= 100;
      advanceScheduler(state);
      return state;
    }
    const medPort = hasCybernetic(state.player, 'intravenous_med_port');
    const medHeal = (base: number) => (medPort ? Math.ceil(base * 1.5) : base);
    const medDur = (base: number) => (medPort ? base + 2 : base);
    if (item.tonicKind === 'salve') {
      const before = state.player.hp;
      const dur = medDur(4);
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + medHeal(item.healHp ?? 8));
      state.player.salveTurns = Math.max(state.player.salveTurns, dur);
      pushLog(state, `You inject Salve (+${state.player.hp - before} HP, +3 HP/turn for ${dur} turns${medPort ? ' via Med-Port' : ''}).`, 'mutation');
      state.pendingAudio.push('drink');
    } else if (item.tonicKind === 'ubernostrum') {
      const before = state.player.hp;
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + medHeal(item.healHp ?? 10));
      state.player.bleedTurns = 0;
      const severed = state.player.bodyParts.find((bp) => bp.severed);
      if (severed) {
        severed.severed = false;
        severed.regrowTurns = 0;
        pushLog(state, `Ubernostrum surges through you—your severed ${severed.label} regrows instantly!`, 'mutation');
      } else {
        pushLog(state, `You inject Ubernostrum (+${state.player.hp - before} HP, bleeding stopped${medPort ? ', Med-Port boosted' : ''}).`, 'mutation');
      }
      state.pendingAudio.push('mutation');
    } else if (item.tonicKind === 'cure') {
      const before = state.player.hp;
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + medHeal(item.healHp ?? 6));
      state.player.glotrot = false;
      state.player.glowcrust = false;
      state.player.poisonTurns = 0;
      pushLog(state, `You drink the Corpus Draught (+${state.player.hp - before} HP). All diseases and venoms are purged!`, 'mutation');
      state.pendingAudio.push('drink');
    } else if (item.grenadeKind) {
      const hostiles = state.enemies
        .filter((e) => !e.isFollower && isHostileToPlayer(state, e) && state.visible[idxOf(e.x, e.y)] === 1)
        .sort((a, b) => Math.hypot(a.x - state.player.x, a.y - state.player.y) - Math.hypot(b.x - state.player.x, b.y - state.player.y));
      const target = hostiles[0];
      const cx = target ? target.x : state.player.x;
      const cy = target ? target.y : state.player.y;
      const kind = item.grenadeKind;
      pushLog(state, `You hurl ${item.name} at (${cx},${cy})!`, 'crit');
      state.pendingAudio.push('mutation');
      if (kind === 'normality' || kind === 'vortex' || kind === 'emp') {
        detonateChronoGrenade(state, kind, cx, cy);
        state.player.energy -= 100;
        advanceScheduler(state);
        return state;
      }
      if (kind === 'flare' || kind === 'concussion' || kind === 'brine') {
        detonateCatalogGrenade(state, kind, cx, cy);
        state.player.energy -= 100;
        advanceScheduler(state);
        return state;
      }

      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const tx = cx + dx;
          const ty = cy + dy;
          if (!inBounds(tx, ty)) continue;
          const tile = state.tiles[idxOf(tx, ty)];
          if (tile.kind === 'wall' || tile.kind === 'pillar') continue;
          if (kind === 'thermal') {
            tile.fireTurns = Math.max(tile.fireTurns ?? 0, 5);
            tile.fireBy = undefined;
          } else if (kind === 'freeze') {
            tile.fireTurns = 0;
          } else if (kind === 'acid') {
            tile.liquid = { kind: 'acid', drams: 4 };
          }
        }
      }

      const blastActors: TobActor[] = [state.player, ...state.enemies];
      for (const a of blastActors) {
        if (Math.abs(a.x - cx) <= 1 && Math.abs(a.y - cy) <= 1) {
          const evaded = nextRand(state) < getHazardAvoidanceChance(a);
          const mult = evaded ? 0.5 : 1;
          if (kind === 'thermal') {
            const dmg = Math.max(1, Math.round(10 * mult));
            a.temp = (a.temp ?? 25) + (evaded ? 40 : 85);
            if (!evaded) a.burnTurns = Math.max(a.burnTurns ?? 0, 3);
            a.hp -= dmg;
            state.recentPopups.push({ x: a.x, y: a.y, text: evaded ? `-${dmg} EVADE` : `-${dmg} FIRE`, color: '#fb923c' });
          } else if (kind === 'freeze') {
            const dmg = Math.max(1, Math.round(6 * mult));
            a.temp = (a.temp ?? 25) - (evaded ? 35 : 75);
            if (!evaded) a.freezeTurns = Math.max(a.freezeTurns ?? 0, 3);
            a.burnTurns = 0;
            a.hp -= dmg;
            state.recentPopups.push({ x: a.x, y: a.y, text: evaded ? `-${dmg} EVADE` : 'FROZEN', color: '#67e8f9' });
          } else if (kind === 'acid') {
            const dmg = Math.max(1, Math.round(8 * mult));
            a.hp -= dmg;
            state.recentPopups.push({ x: a.x, y: a.y, text: evaded ? `-${dmg} EVADE` : `-${dmg} ACID`, color: '#a3e635' });
          }
        }
      }
      resolveOriginalBodyDeath(state);
      clearBlastDead(state);
    } else if (item.tonicKind === 'shade') {
      const sDur = medDur(6);
      state.player.shadeTurns = Math.max(state.player.shadeTurns, sDur);
      pushLog(state, `You inject Shade Oil—your silhouette blurs out of phase (+10 DV for ${sDur} turns${medPort ? ' via Med-Port' : ''})!`, 'mutation');
      state.pendingAudio.push('mutation');
    } else if (item.ingredientKind === 'witchwood') {
      const before = state.player.hp;
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + (item.healHp ?? 14));
      const wilSave = rollWillpowerSave(state.player, 12, () => nextRand(state));
      if (!wilSave.success) {
        state.player.stunTurns = Math.max(state.player.stunTurns ?? 0, 2);
        state.player.energy -= 60;
        state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'WITCHWOOD DAZE', color: '#c084fc' });
        pushLog(
          state,
          `You chew ${item.name} (+${state.player.hp - before} HP), but the bitter sap clouds your mind (failed WIL save)!`,
          'damage'
        );
      } else {
        pushLog(
          state,
          `You chew ${item.name} (+${state.player.hp - before} HP) and steady your mind against its stupor.`,
          'mutation'
        );
      }
      state.pendingAudio.push('drink');
    } else if (item.healHp) {
      const before = state.player.hp;
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + item.healHp);
      pushLog(state, `You consume ${item.name} (+${state.player.hp - before} HP).`, 'mutation');
      state.pendingAudio.push('drink');
    }
    state.player.energy -= 100;
    advanceScheduler(state);
    return state;
  }

  if (item.slot) {
    const intactMatching = state.player.bodyParts.filter(
      (bp) => bp.slot === item.slot && !bp.severed
    );
    if (intactMatching.length === 0) {
      pushLog(state, `You have no intact ${item.slot} to equip ${item.name}!`, 'damage');
      return state;
    }
    if (item.slot === 'floating' && intactMatching.every((bp) => bp.equipped?.bound)) {
      pushLog(state, `There is no room beside you for ${item.name}. ${BOUND_LINE}`, 'info');
      return state;
    }
    const targetPart =
      (targetPartId ? intactMatching.find((bp) => bp.id === targetPartId) : undefined) ??
      intactMatching.find((bp) => !bp.equipped) ??
      intactMatching[0];
    state.player.inventory = state.player.inventory.filter((i) => i.id !== itemId);
    if (targetPart.equipped) {
      state.player.inventory.push(targetPart.equipped);
    }
    targetPart.equipped = item;
    if (item.disguiseFaction === 'robots' && isEvicted(state)) pushLog(state, MASK_LINE, 'info');
    const syncRes = syncActorDynamicAnatomy(state.player);
    pushLog(state, `Equipped ${item.name} on ${targetPart.label}.`, 'system');
    if (syncRes.addedLabels.length > 0) {
      pushLog(state, `Dynamic anatomy online: +${syncRes.addedLabels.join(', ')}!`, 'mutation');
    }
    if (syncRes.returnedItems.length > 0) {
      pushLog(
        state,
        `Retracted limbs returned to pack: ${syncRes.returnedItems.map((it) => it.name).join(', ')}.`,
        'info'
      );
    }
    if (item.egoBonus) {
      const effEgo = getActorEffectiveEgo(state.player);
      const glim = getPsychicGlimmer(state.player);
      pushLog(
        state,
        `Your psyche swells (+${item.egoBonus} EGO → ${effEgo}${glim > 0 ? '; Glimmer ' + glim : ''}).`,
        'mutation'
      );
    }
    const statNotes: string[] = [];
    if (item.maBonus) statNotes.push('MA ' + (item.maBonus > 0 ? '+' : '') + item.maBonus);
    if (item.intBonus) statNotes.push('INT ' + (item.intBonus > 0 ? '+' : '') + item.intBonus);
    if (item.wilBonus) statNotes.push('WIL ' + (item.wilBonus > 0 ? '+' : '') + item.wilBonus);
    if (item.touBonus) statNotes.push('TOU ' + (item.touBonus > 0 ? '+' : '') + item.touBonus);
    if (item.agiBonus) statNotes.push('AGI ' + (item.agiBonus > 0 ? '+' : '') + item.agiBonus);
    if (item.strBonus) statNotes.push('STR ' + (item.strBonus > 0 ? '+' : '') + item.strBonus);
    if (item.fovBonus) statNotes.push('FOV +' + item.fovBonus);
    if (item.respirator) statNotes.push('Respirator');
    if (item.thermalResist) statNotes.push('Insulated');
    if (statNotes.length > 0) {
      pushLog(state, 'Worn gear online: ' + statNotes.join(', ') + '.', 'info');
    }
    state.pendingAudio.push('pickup');
    state.player.energy -= 100;
    advanceScheduler(state);
    return state;
  }

  return prev;
}

export function performUnequipPart(prev: TobGameState, partId: string): TobGameState {
  if (prev.gameOver) return prev;
  const state = cloneForMutation(prev);
  const part = state.player.bodyParts.find((bp) => bp.id === partId);
  if (!part || !part.equipped) return prev;
  const removed = part.equipped;
  if (removed.bound) {
    pushLog(state, BOUND_LINE, 'info');
    return state;
  }
  part.equipped = null;
  state.player.inventory.push(removed);
  const syncRes = syncActorDynamicAnatomy(state.player);
  pushLog(state, `Unequipped ${removed.name} from ${part.label}.`, 'info');
  if (syncRes.removedLabels.length > 0) {
    pushLog(state, `Retracted ${syncRes.removedLabels.join(', ')}.`, 'info');
  }
  if (syncRes.returnedItems.length > 0) {
    pushLog(
      state,
      `Returned held gear to inventory: ${syncRes.returnedItems.map((it) => it.name).join(', ')}.`,
      'info'
    );
  }
  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}

function applyCatalogConsumable(state: TobGameState, item: TobItem): void {
  const p = state.player;
  const eff = item.consumableEffect;
  if (!eff) return;
  const medBoost = hasCybernetic(p, 'intravenous_med_port');
  const boostHeal = (n: number) => (medBoost ? Math.ceil(n * 1.5) : n);

  if (eff === 'thermal_regulator') {
    const before = p.hp;
    p.temp = 25;
    p.burnTurns = 0;
    p.freezeTurns = 0;
    p.hp = Math.min(p.maxHp, p.hp + boostHeal(6));
    state.recentPopups.push({ x: p.x, y: p.y, text: 'TEMP 25°C', color: '#67e8f9' });
    pushLog(state, 'Thermal Regulator clicks cool — body temp locked at 25°C, burn/freeze cleared (+' + (p.hp - before) + ' HP).', 'mutation');
    state.pendingAudio.push('drink');
    return;
  }
  if (eff === 'alkali_purger') {
    p.poisonTurns = 0;
    p.bleedTurns = 0;
    p.thirst = Math.max(0, (p.thirst ?? 0) - 20);
    const save = rollToughnessSave(p, 12, () => nextRand(state));
    if (save.success) {
      const before = p.hp;
      p.hp = Math.min(p.maxHp, p.hp + 10);
      pushLog(state, 'Alkali Purger scours venom & bleeding (TOU save passed: +' + (p.hp - before) + ' HP).', 'mutation');
    } else {
      p.hp = Math.max(1, p.hp - 2);
      pushLog(state, 'Alkali Purger purges venom & bleeding, but scalds your gut (TOU save failed: -2 HP).', 'damage');
    }
    state.pendingAudio.push('drink');
    return;
  }
  if (eff === 'mycelium_lucid') {
    const before = p.hp;
    p.hp = Math.min(p.maxHp, p.hp + 10);
    const save = rollWillpowerSave(p, 14, () => nextRand(state));
    if (save.success) {
      p.stunTurns = 0;
      p.shadeTurns = Math.max(p.shadeTurns, 4);
      p.xp += 25;
      const secrets = scanIntPassiveDetection(state);
      state.recentPopups.push({ x: p.x, y: p.y, text: 'LUCID +25 XP', color: '#c084fc' });
      pushLog(
        state,
        'Mycelium Lucid Extract opens your sight (+' + (p.hp - before) + ' HP, +25 XP, 4t blur' + (secrets > 0 ? ', ' + secrets + ' secret(s) spotted' : '') + ').',
        'mutation'
      );
    } else {
      p.stunTurns = Math.max(p.stunTurns ?? 0, 2);
      state.recentPopups.push({ x: p.x, y: p.y, text: 'SPORE STUPOR', color: '#c084fc' });
      pushLog(state, 'Mycelium Extract heals +' + (p.hp - before) + ' HP, then overwhelms your mind (WIL save failed: 2t stun).', 'damage');
    }
    state.pendingAudio.push('mutation');
    return;
  }
  if (eff === 'mnemon_salt') {
    for (const ab of p.abilities ?? []) {
      if (ab.cooldownLeft > 0) ab.cooldownLeft = Math.max(0, ab.cooldownLeft - 3);
    }
    const save = rollWillpowerSave(p, 13, () => nextRand(state));
    if (!save.success) {
      p.hp = Math.max(1, p.hp - 6);
      pushLog(state, 'Mnemon-Salt snaps cooldowns down (-3 turns), drawing a sharp cortical nosebleed (WIL fail: -6 HP).', 'damage');
    } else {
      pushLog(state, 'Mnemon-Salt snaps all ability cooldowns down by 3 turns cleanly.', 'mutation');
    }
    state.pendingAudio.push('mutation');
    return;
  }
  if (eff === 'cortex_grounding') {
    const before = p.hp;
    p.stunTurns = 0;
    p.temp = 25;
    p.hp = Math.min(p.maxHp, p.hp + 12);
    for (const ab of p.abilities ?? []) {
      if (ab.cooldownLeft > 0) ab.cooldownLeft = Math.max(0, ab.cooldownLeft - 2);
    }
    pushLog(state, 'Cortex Grounding Tonic settles your nerves (+' + (p.hp - before) + ' HP, stun cleared, cooldowns -2t).', 'mutation');
    state.pendingAudio.push('drink');
    return;
  }
  if (eff === 'marrow_clot') {
    const before = p.hp;
    p.bleedTurns = 0;
    p.hp = Math.min(p.maxHp, p.hp + 18);
    const save = rollToughnessSave(p, 12, () => nextRand(state));
    if (!save.success) {
      p.temp -= 25;
      p.stunTurns = Math.max(p.stunTurns ?? 0, 1);
      pushLog(state, 'Marrow Clot-Spike seals your wounds (+' + (p.hp - before) + ' HP), leaving a brutal bone chill (TOU fail: -25°C, 1t stun).', 'damage');
    } else {
      pushLog(state, 'Marrow Clot-Spike knits your torn flesh (+' + (p.hp - before) + ' HP, bleeding stopped).', 'mutation');
    }
    state.pendingAudio.push('drink');
    return;
  }
  if (eff === 'prism_flare') {
    p.lightTurns = Math.max(p.lightTurns ?? 0, 60);
    const r = 14;
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const tx = p.x + dx;
        const ty = p.y + dy;
        if (inBounds(tx, ty)) state.explored[idxOf(tx, ty)] = 1;
      }
    }
    const secrets = scanIntPassiveDetection(state);
    let stunned = 0;
    for (const e of state.enemies) {
      if (Math.max(Math.abs(e.x - p.x), Math.abs(e.y - p.y)) <= 3) {
        e.stunTurns = Math.max(e.stunTurns ?? 0, 2);
        stunned++;
      }
    }
    state.recentPopups.push({ x: p.x, y: p.y, text: 'FLASH!', color: '#fde047' });
    pushLog(
      state,
      'Prism Flare erupts! Terrain mapped within 14 tiles' + (secrets > 0 ? ', ' + secrets + ' secret(s) exposed' : '') + ', ' + stunned + ' foe(s) dazzled.',
      'crit'
    );
    state.pendingAudio.push('mutation');
    return;
  }
  if (eff === 'voltaic_overcharger') {
    let recharged = 0;
    const refillList = (arr: TobItem[]) =>
      arr.map((it) => {
        if (!it.powerCell) return it;
        const maxC = POWER_CELL_DEFS[it.powerCell].maxCharge;
        if ((it.cellCharge ?? 0) < maxC) {
          recharged++;
          return { ...it, cellCharge: maxC };
        }
        return it;
      });
    p.inventory = refillList(p.inventory);
    for (const bp of p.bodyParts) {
      if (bp.equipped && bp.equipped.powerCell) {
        const maxC = POWER_CELL_DEFS[bp.equipped.powerCell].maxCharge;
        if ((bp.equipped.cellCharge ?? 0) < maxC) {
          recharged++;
          bp.equipped = { ...bp.equipped, cellCharge: maxC };
        }
      }
    }
    const pool = p.ammoPool ?? { arrow: p.ammo, slug: 0, cell: 0 };
    pool.cell = (pool.cell ?? 0) + 4;
    p.ammoPool = pool;
    p.ammo = pool.arrow + pool.slug + pool.cell;
    const eg = p.abilities?.find((ab) => ab.id === 'electrical_generation');
    if (eg && eg.maxCharges > 0) eg.charges = eg.maxCharges;
    state.recentPopups.push({ x: p.x, y: p.y, text: 'OVERCHARGED!', color: '#38bdf8' });
    pushLog(state, 'Voltaic Overcharger spikes your pack: ' + recharged + ' device(s) topped to max charge, +4 Energy Cells.', 'mutation');
    state.pendingAudio.push('mutation');
    return;
  }
  if (eff === 'normality_phial') {
    p.stunTurns = 0;
    let stripped = 0;
    for (const e of state.enemies) {
      if (Math.max(Math.abs(e.x - p.x), Math.abs(e.y - p.y)) <= 3) {
        if ((e.forceBubbleTurns ?? 0) > 0 || (e.phaseTurns ?? 0) > 0) {
          e.forceBubbleTurns = 0;
          e.phaseTurns = 0;
          stripped++;
          state.recentPopups.push({ x: e.x, y: e.y, text: 'ANCHORED!', color: '#cbd5e1' });
        }
      }
    }
    pushLog(state, 'Normality Phial snaps local space flat — your stun clears, ' + stripped + ' hostile astral effect(s) collapsed.', 'mutation');
    state.pendingAudio.push('mutation');
    return;
  }
  if (eff === 'nerve_sap') {
    const save = rollToughnessSave(p, 14, () => nextRand(state));
    if (save.success) {
      const before = p.hp;
      p.sprintTurns = Math.max(p.sprintTurns, 8);
      p.hp = Math.min(p.maxHp, p.hp + 12);
      pushLog(state, 'Gilded Nerve-Sap lights your reflexes (TOU passed: 8t Sprint, +' + (p.hp - before) + ' HP).', 'mutation');
    } else {
      p.sprintTurns = Math.max(p.sprintTurns, 5);
      p.poisonTurns = Math.max(p.poisonTurns, 3);
      pushLog(state, 'Gilded Nerve-Sap spurs a frantic 5t Sprint, tainted with 3t venom (TOU fail).', 'damage');
    }
    state.pendingAudio.push('drink');
    return;
  }
  if (eff === 'ambrosia_vault') {
    p.attrs.wil += 1;
    p.attrs.tou += 1;
    p.maxHp += 8;
    p.hp = Math.min(p.maxHp, p.hp + 8);
    const save = rollWillpowerSave(p, 16, () => nextRand(state));
    if (save.success) {
      p.attrs.ego += 1;
      state.recentPopups.push({ x: p.x, y: p.y, text: '+WIL +TOU +EGO', color: '#fde68a' });
      pushLog(state, 'Sovereign Ambrosia crowns your nervous system: permanently +1 WIL, +1 TOU, +1 EGO, +8 Max HP!', 'mutation');
    } else {
      p.waterDrams = Math.max(0, p.waterDrams - 6);
      p.hp = Math.max(1, p.hp - 8);
      state.recentPopups.push({ x: p.x, y: p.y, text: '+WIL +TOU', color: '#fde68a' });
      pushLog(state, 'Sovereign Ambrosia burns permanently into +1 WIL, +1 TOU, +8 Max HP (WIL fail: -6 drams water, -8 HP).', 'damage');
    }
    state.pendingAudio.push('mutation');
    return;
  }
  if (eff === 'chrono_ampoule') {
    p.attrs.int += 1;
    p.attrs.agi += 1;
    for (const ab of p.abilities ?? []) ab.cooldownLeft = 0;
    const heal = Math.floor((p.maxHp - p.hp) * 0.5);
    p.hp = Math.min(p.maxHp, p.hp + heal);
    const save = rollToughnessSave(p, 15, () => nextRand(state));
    if (!save.success) {
      p.stunTurns = Math.max(p.stunTurns ?? 0, 2);
      state.recentPopups.push({ x: p.x, y: p.y, text: '+INT +AGI (SHEAR)', color: '#f59e0b' });
      pushLog(state, 'Chrono-Glass Ampoule rewrites your tempo: +1 INT, +1 AGI, cooldowns reset, +' + heal + ' HP (TOU fail: 2t shear stun).', 'damage');
    } else {
      state.recentPopups.push({ x: p.x, y: p.y, text: '+INT +AGI', color: '#f59e0b' });
      pushLog(state, 'Chrono-Glass Ampoule snaps your future forward: +1 INT, +1 AGI, cooldowns reset, +' + heal + ' HP!', 'mutation');
    }
    state.pendingAudio.push('mutation');
  }
}

function detonateCatalogGrenade(
  state: TobGameState,
  kind: CatalogGrenadeKind,
  cx: number,
  cy: number
): void {
  if (kind === 'flare') {
    const r = 9;
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (inBounds(cx + dx, cy + dy)) state.explored[idxOf(cx + dx, cy + dy)] = 1;
      }
    }
    if (Math.max(Math.abs(state.player.x - cx), Math.abs(state.player.y - cy)) <= 6) {
      state.player.lightTurns = Math.max(state.player.lightTurns ?? 0, 40);
    }
    for (const e of state.enemies) {
      const d = Math.max(Math.abs(e.x - cx), Math.abs(e.y - cy));
      if (d <= 2) {
        e.stunTurns = Math.max(e.stunTurns ?? 0, 2);
        if (d <= 1) {
          e.hp -= 2;
          e.temp = (e.temp ?? 25) + 10;
          state.recentPopups.push({ x: e.x, y: e.y, text: '-2 FLARE', color: '#fde047' });
        } else {
          state.recentPopups.push({ x: e.x, y: e.y, text: 'DAZZLED', color: '#fde047' });
        }
      }
    }
    pushLog(state, 'Magnesium brilliance erupts — terrain mapped and close hostiles dazzled!', 'crit');
  } else if (kind === 'concussion') {
    const actors: TobActor[] = [state.player, ...state.enemies];
    for (const a of actors) {
      if (Math.abs(a.x - cx) <= 1 && Math.abs(a.y - cy) <= 1) {
        a.hp -= 6;
        const save = rollToughnessSave(a, 13, () => nextRand(state));
        if (!save.success) a.stunTurns = Math.max(a.stunTurns ?? 0, 3);
        const dx = Math.sign(a.x - cx);
        const dy = Math.sign(a.y - cy);
        if (dx !== 0 || dy !== 0) {
          const nx = a.x + dx;
          const ny = a.y + dy;
          if (inBounds(nx, ny) && isWalkableTile(state.tiles[idxOf(nx, ny)].kind) && !getActorAt(state, nx, ny)) {
            a.x = nx;
            a.y = ny;
          }
        }
        state.recentPopups.push({ x: a.x, y: a.y, text: save.success ? '-6 SHOCK' : 'STUNNED', color: '#e2e8f0' });
      }
    }
    pushLog(state, 'A bone-rattling concussion wave batters everyone in the blast radius!', 'crit');
  } else if (kind === 'brine') {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const tx = cx + dx;
        const ty = cy + dy;
        if (!inBounds(tx, ty)) continue;
        const tile = state.tiles[idxOf(tx, ty)];
        if (tile.kind === 'wall' || tile.kind === 'pillar' || tile.kind === 'shrine') continue;
        tile.liquid = { kind: 'acid', drams: 2 };
      }
    }
    const actors: TobActor[] = [state.player, ...state.enemies];
    for (const a of actors) {
      if (Math.abs(a.x - cx) <= 1 && Math.abs(a.y - cy) <= 1) {
        const evaded = nextRand(state) < getHazardAvoidanceChance(a);
        const dmg = evaded ? 5 : 9;
        a.hp -= dmg;
        a.temp = (a.temp ?? 25) - 15;
        a.cleavePenalty = Math.max(a.cleavePenalty ?? 0, 2);
        state.recentPopups.push({ x: a.x, y: a.y, text: '-' + dmg + ' BRINE', color: '#2dd4bf' });
      }
    }
    pushLog(state, 'Caustic reef brine splashes across the floor, biting armor and flesh!', 'crit');
  }

  resolveOriginalBodyDeath(state);
  clearBlastDead(state);
}

function detonateChronoGrenade(
  state: TobGameState,
  kind: 'normality' | 'vortex' | 'emp',
  targetX: number,
  targetY: number
): void {
  if (kind === 'emp') {
    const actors: TobActor[] = [state.player, ...state.enemies];
    for (const a of actors) {
      if (Math.abs(a.x - targetX) <= 1 && Math.abs(a.y - targetY) <= 1) {
        if ((a.forceBubbleTurns ?? 0) > 0) {
          a.forceBubbleTurns = 0;
          state.recentPopups.push({ x: a.x, y: a.y, text: 'SHIELD DOWN!', color: '#38bdf8' });
          pushLog(state, `EMP shatters ${a.isPlayer ? 'your' : `${a.name}'s`} forcefield!`, 'mutation');
        }
        const isMech =
          !a.isPlayer &&
          (a.faction === 'robots' || isChromePyramid(a) || a.name.includes('Chrome') || a.name.includes('Turret'));
        if (isMech) {
          const empDmg = randInt(state, 22, 34);
          a.hp -= empDmg;
          a.stunTurns = Math.max(a.stunTurns ?? 0, 4);
          state.recentPopups.push({ x: a.x, y: a.y, text: `-${empDmg} EMP`, color: '#38bdf8' });
          pushLog(state, `EMP arcs through ${a.name} for ${empDmg} dmg and stuns it for 4 turns!`, 'crit');
          if (a.hp <= 0) handleEnemyDeath(state, a);
        }
      }
    }
    pushLog(state, 'A blinding blue electromagnetic pulse washes across the sector!', 'mutation');
    return;
  }

  if (kind === 'normality') {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const tx = targetX + dx;
        const ty = targetY + dy;
        if (!inBounds(tx, ty)) continue;
        const tile = state.tiles[idxOf(tx, ty)];
        if (tile.kind === 'wall' || tile.kind === 'pillar' || tile.kind === 'shrine') continue;
        tile.normalityTurns = Math.max(tile.normalityTurns ?? 0, 10);
      }
    }
    if (state.vortices && state.vortices.length > 0) {
      const before = state.vortices.length;
      state.vortices = state.vortices.filter(
        (v) => Math.abs(v.x - targetX) > 1 || Math.abs(v.y - targetY) > 1
      );
      if (state.vortices.length < before) {
        pushLog(state, 'Normality vapor collapses the nearby space-time vortex!', 'mutation');
        state.recentPopups.push({ x: targetX, y: targetY, text: 'COLLAPSED!', color: '#cbd5e1' });
      }
    }
    const actors: TobActor[] = [state.player, ...state.enemies];
    for (const a of actors) {
      if (Math.abs(a.x - targetX) <= 1 && Math.abs(a.y - targetY) <= 1) {
        const stripped = suppressAstralEffects(a);
        if (stripped.includes('Phasing')) settlePhaseExit(state, a);
        if (stripped.length > 0) {
          state.recentPopups.push({ x: a.x, y: a.y, text: 'NORMALITY!', color: '#cbd5e1' });
          pushLog(
            state,
            `${a.isPlayer ? 'Your' : `${a.name}'s`} ${stripped.join(', ')} collapses in normality gas!`,
            'mutation'
          );
        }
        if (!a.isPlayer && (a.isBoss || a.name.includes('Glimmer') || a.name.includes('Chrome') || a.name.includes('Hologram'))) {
          a.hp -= 16;
          state.recentPopups.push({ x: a.x, y: a.y, text: '-16 NORM', color: '#cbd5e1' });
          if (a.hp <= 0) handleEnemyDeath(state, a);
        }
      }
    }
    pushLog(state, 'Heavy silver normality vapor blankets the area, pinning reality flat.', 'mutation');
    return;
  }

  // Space-Time Vortex Grenade
  const clampedX = Math.max(1, Math.min(MAP_W - 2, targetX));
  const clampedY = Math.max(1, Math.min(MAP_H - 2, targetY));
  const vTile = state.tiles[idxOf(clampedX, clampedY)];
  if ((vTile.normalityTurns ?? 0) > 0) {
    pushLog(state, 'Normality vapor smothers the vortex core before it can open!', 'info');
    state.recentPopups.push({ x: clampedX, y: clampedY, text: 'FIZZLED', color: '#94a3b8' });
    return;
  }
  if (!state.vortices) state.vortices = [];
  const destDepth = Math.min(12, Math.max(1, state.depth + randInt(state, 1, 3)));
  state.vortices.push({
    id: `vortex-${state.nextId++}`,
    x: clampedX,
    y: clampedY,
    turnsLeft: 10,
    targetDepth: destDepth,
  });
  state.recentPopups.push({ x: clampedX, y: clampedY, text: 'VORTEX!', color: '#c084fc' });
  pushLog(state, `A howling Space-Time Vortex tears open at (${clampedX},${clampedY})!`, 'crit');
}

function warpPlayerViaVortex(state: TobGameState, targetDepth: number): void {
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
  // Act III: arriving under the Sump can move the quest on (the sanctum) at once.
  if (getSumpStratumHere(state)) checkQuestProgress(state);
  state.pendingAudio.push('stairs');
  return state;
}

/** Why auto-explore has no next step, phrased for the log. Empty when there is nothing to say. */
export function getAutoExploreStopReason(state: TobGameState): string {
  if (state.gameOver || state.viewMode !== 'local') return '';
  const threat = getVisibleHostiles(state, idxOf, isHostileToPlayer)[0];
  if (threat) return `Auto-explore stops: ${threat.name} in sight.`;
  if (getAutoExploreStep(state)) return 'Auto-explore stops: something blocks the way.';
  if (getAutoExploreStep(state, true)) return 'Auto-explore stops: someone is standing in the only way on. Bump them to step past.';
  if (getAutoExploreStep(state, false, true) || getAutoExploreStep(state, true, true)) {
    return 'Auto-explore stops at acid: the rest of this floor lies past it. Wade it yourself, or find another way.';
  }
  const sealed = state.tiles.some((t, i) => t.kind === 'vault_door' && state.explored[i] === 1);
  return sealed
    ? 'Auto-explore: everything within reach is explored. A sealed vault door remains.'
    : 'Auto-explore: everything within reach is explored.';
}

/** Logs why auto-explore halted, so it never stops in silence. Takes no time. */
export function performReportAutoExploreStop(prev: TobGameState): TobGameState {
  const reason = getAutoExploreStopReason(prev);
  if (!reason) return prev;
  const state = cloneForMutation(prev);
  pushLog(state, reason, 'info');
  return state;
}

/** Tiles auto-explore will stop to gather from: ripe growth, and loose goods that are unowned, no limb, and light enough. */
function getAutoGatherTiles(state: TobGameState): Set<number> {
  const room = getActorCarryCap(state.player) - getActorCarryWeight(state.player);
  // G takes the first thing in a pile, so only the first thing decides whether the pile is worth a stop.
  const top = new Map<number, TobItem>();
  for (const it of state.groundItems) {
    if (it.x === undefined || it.y === undefined || it.corpse) continue;
    const i = idxOf(it.x, it.y);
    if (!top.has(i)) top.set(i, it);
  }
  const tiles = new Set<number>();
  for (const [i, it] of top) {
    if (
      state.explored[i] === 1 &&
      !it.ownerFaction &&
      !it.droppedByPlayer &&
      it.kind !== 'limb' &&
      getItemWeight(it) <= room &&
      !(state.autoLootSkipHeavy && isScrapJunk(it) && getItemWeight(it) >= 8)
    ) {
      tiles.add(i);
    }
  }
  state.tiles.forEach((t, i) => {
    if (state.explored[i] === 1 && !top.has(i) && getHarvest(t)) tiles.add(i);
  });
  return tiles;
}

/** One auto-explore action. `stuck` means nothing changed and the caller should stop. */
export function performAutoExploreStep(prev: TobGameState): { state: TobGameState; stuck: boolean } {
  const step = getAutoExploreStep(prev);
  if (!step) return { state: prev, stuck: true };
  const [dx, dy] = step;
  const next = dx === 0 && dy === 0 ? performPickup(prev) : performMoveOrAttack(prev, dx, dy);
  const i = idxOf(prev.player.x + dx, prev.player.y + dy);
  const before = prev.tiles[i];
  const after = next.tiles[i];
  const stuck =
    next.player.x === prev.player.x &&
    next.player.y === prev.player.y &&
    next.groundItems.length === prev.groundItems.length &&
    before?.kind === after?.kind &&
    before?.feature === after?.feature &&
    before?.container?.opened === after?.container?.opened;
  return { state: next, stuck };
}

/**
 * The next auto-explore move: toward the nearest fog, loose item, ripe growth or container that is free to take.
 * [0, 0] means "gather here" (G). Containers are opened by bumping, so the step may point at furniture.
 * Auto-explore never wades acid; `crossAcid` asks only whether fog would be in reach if it did.
 */
export function getAutoExploreStep(state: TobGameState, ignoreActors = false, crossAcid = false): [number, number] | null {
  bindStateMap(state);
  if (state.gameOver || state.viewMode !== 'local' || hasVisibleHostile(state)) return null;

  const startX = state.player.x;
  const startY = state.player.y;
  const occupied = new Set<number>(ignoreActors ? [] : state.enemies.map((e) => idxOf(e.x, e.y)));
  const visited = new Uint8Array(MAP_W * MAP_H);
  const parent = new Int32Array(MAP_W * MAP_H).fill(-1);
  const queue: number[] = [idxOf(startX, startY)];
  visited[idxOf(startX, startY)] = 1;

  const dirs: Array<[number, number]> = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
    [1, -1],
    [1, 1],
    [-1, 1],
    [-1, -1],
  ];

  let targetIdx = -1;
  const gather = getAutoGatherTiles(state);

  while (queue.length > 0) {
    const cur = queue.shift()!;
    const cx = cur % MAP_W;
    const cy = Math.floor(cur / MAP_W);

    if (gather.has(cur)) {
      if (cur === idxOf(startX, startY)) return [0, 0];
      targetIdx = cur;
      break;
    }
    const box = dirs.find(([dx, dy]) => {
      if (!inBounds(cx + dx, cy + dy)) return false;
      const i = idxOf(cx + dx, cy + dy);
      const t = state.tiles[i];
      return t.container && !t.container.opened && state.explored[i] === 1 && !isContainerForbidden(state, t);
    });
    if (box) {
      if (cur === idxOf(startX, startY)) return box;
      targetIdx = cur;
      break;
    }

    if (cur !== idxOf(startX, startY)) {
      let touchesFog = false;
      for (const [dx, dy] of dirs) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (inBounds(nx, ny) && state.explored[idxOf(nx, ny)] === 0) {
          touchesFog = true;
          break;
        }
      }
      if (touchesFog) {
        targetIdx = cur;
        break;
      }
    }

    for (const [dx, dy] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (!inBounds(nx, ny)) continue;
      const ni = idxOf(nx, ny);
      if (visited[ni] || occupied.has(ni)) continue;
      const cell = state.tiles[ni];
      // Plain doors swing open on a bump, so they are part of the route; vault doors are not.
      if (!isWalkableTile(cell.kind) && cell.kind !== 'door') continue;
      if ((cell.forceWallTurns ?? 0) > 0) continue;
      if (cell.liquid?.kind === 'acid' && !crossAcid) continue;
      visited[ni] = 1;
      parent[ni] = cur;
      queue.push(ni);
    }
  }

  if (targetIdx === -1) return null;

  let step = targetIdx;
  const startIdx = idxOf(startX, startY);
  while (parent[step] !== -1 && parent[step] !== startIdx) {
    step = parent[step];
  }
  const sx = step % MAP_W;
  const sy = Math.floor(step / MAP_W);
  if (sx === startX && sy === startY) return null;
  return [sx - startX, sy - startY];
}

/** Mean melee damage per 100 ticks: the same hit, penetration and offhand rules as a real swing. */
function estimateMeleeDamage(attacker: TobActor, defender: TobActor, quickness: number): number {
  const dv = getActorDV(defender);
  const av = getActorAV(defender);
  let total = 0;
  getActorWeapons(attacker).forEach((w, i) => {
    const bonus = attrMod(getActorEffectiveAgi(attacker)) + w.hitBonus - (i > 0 ? getOffhandTerms(attacker, w).penalty : 0);
    const hit = Math.max(0.05, Math.min(0.95, (21 - dv + bonus) / 20));
    const swing = i === 0 ? 1 : getOffhandTerms(attacker, w).chance;
    const pens = expectedQudPenetrations(w.uncappedPV ?? w.pv, av, w.maxPV, Boolean(w.isVibro));
    total += swing * hit * pens * ((w.diceCount * (w.diceSides + 1)) / 2 + w.dmgBonus);
    if (w.mods?.includes('electrified')) total += swing * hit * Math.min(1, pens) * 2.5;
  });
  return (total * quickness) / 100;
}

/** Mean damage of an NPC's own bolt per 100 ticks (dice as passed to fireEnemyBolt), 0 if it has none. */
function estimateBoltDamage(attacker: TobActor, defender: TobActor, quickness: number): number {
  const bolt =
    attacker.aiRole === 'turret'
      ? { mean: 6.5, rate: 1 }
      : attacker.aiRole === 'boss'
        ? { mean: 10, rate: 0.3 }
        : attacker.aiRole === 'skirmisher' && attacker.rangedRange
          ? { mean: attacker.bolt ? (attacker.bolt.dice * (attacker.bolt.sides + 1)) / 2 + attacker.bolt.bonus : 5.5, rate: 0.6 }
          : null;
  if (!bolt) return 0;
  const hit = Math.max(0, Math.min(1, (21 - getActorDV(defender) + attrMod(getActorEffectiveAgi(attacker)) + 2) / 20));
  return (bolt.rate * hit * Math.max(1, bolt.mean - Math.floor(getActorAV(defender) / 3)) * quickness) / 100;
}

/**
 * How a straight one-on-one fight would go at current health. Melee and innate bolts only: tonics,
 * abilities, missiles and friends are the pilgrim's to add. Null for followers and empty bodies.
 */
export function getThreatRating(state: TobGameState, foe: TobActor): ThreatRating | null {
  if (foe.isPlayer || foe.isFollower || foe.isDormantBody || foe.hp <= 0) return null;
  const ctx = { turn: state.turn, depth: state.depth };
  const foeQn = getActorEffectiveQuickness(foe, ctx);
  const taken = Math.max(estimateMeleeDamage(foe, state.player, foeQn), estimateBoltDamage(foe, state.player, foeQn));
  const dealt =
    (foe.forceBubbleTurns ?? 0) > 0
      ? 0
      : estimateMeleeDamage(state.player, foe, getActorEffectiveQuickness(state.player, ctx));
  return rateThreat((Math.max(1, state.player.hp) * dealt) / (foe.hp * Math.max(0.01, taken)));
}

export function describeTile(state: TobGameState, x: number, y: number, includeSelf = false): string {
  if (!inBounds(x, y)) return 'Void';
  const i = idxOf(x, y);
  if (!state.explored[i]) return 'Unexplored darkness.';

  const visible = state.visible[i] === 1;
  const tile = state.tiles[i];
  const parts: string[] = [];

  if (visible) {
    if (state.player.x === x && state.player.y === y) {
      if (includeSelf) {
        parts.push(`${state.player.name} (HP ${state.player.hp}/${state.player.maxHp}, AV ${getActorAV(state.player)}, DV ${getActorDV(state.player)})`);
      }
    } else {
      const enemy = state.enemies.find((e) => e.x === x && e.y === y);
      if (enemy) {
        const tag = enemy.isDormantBody ? 'DORMANT BODY' : enemy.isFollower ? 'FOLLOWER' : enemy.isMerchant ? 'MERCHANT' : getFactionDisplayName(enemy.faction, state.sultans).toUpperCase();
        const threat = getThreatRating(state, enemy);
        parts.push(
          `${enemy.name} [${tag}] — HP ${enemy.hp}/${enemy.maxHp} | AV ${getActorAV(enemy)} | DV ${getActorDV(enemy)}${threat ? ` | Threat: ${threat.label}` : ''}`
        );
      }
    }
    const items = state.groundItems.filter((it) => it.x === x && it.y === y);
    if (items.length > 0) {
      parts.push(`Items: ${items.map((it) => it.name).join(', ')}`);
    }
  }

  const terrainName: Record<TileKind, string> = {
    shrine: 'Ancient Sultan Shrine (&)',
    door: 'stone doorway',
    vault_door: 'chrome vault door',
    wall: 'Cavern Wall',
    floor: 'Stone Floor',
    rubble: 'Cracked Rubble',
    pillar: 'Carved Pillar',
    stairs_down: 'Stairs Descending (>)',
    stairs_up: state.depth === 0 ? 'Surface Ridge (< / M Overworld)' : 'Stairs Ascending (<)',
    furniture: 'Furnishing',
  };
  const zoneBiome = state.overworld[owIdxOf(state.owX, state.owY)]?.biome;
  const SURFACE_FLOOR_NAME: Record<OverworldBiome, string> = {
    salt_dunes: 'Salt Sand',
    bone_jungle: 'Jungle Floor',
    banana_grove: 'Grove Loam',
    kiln_ruins: 'Kiln Tile',
    fungal_marshes: 'Marsh Moss',
    mountains: 'Scree',
    river: 'Riverbank',
    settlement: 'Packed Earth',
    brine_reef: 'Crystal Shelf',
    glass_steppe: 'Vitrified Flat',
    salt_canyons: 'Redrock Wash',
  };
  const SURFACE_WALL_NAME: Record<OverworldBiome, string> = {
    salt_dunes: 'Salt Hummock',
    bone_jungle: 'Bone-Wood Thicket',
    banana_grove: 'Plantain Thicket',
    kiln_ruins: 'Kiln Brick',
    fungal_marshes: 'Fungal Shelf',
    mountains: 'Rock Face',
    river: 'Bank Stone',
    settlement: 'Mud-Brick Wall',
    brine_reef: 'Evaporite Reef',
    glass_steppe: 'Obsidian Ridge',
    salt_canyons: 'Sandstone Cliff',
  };
  let label = terrainName[tile.kind];
  if (tile.kind === 'wall') {
    const mat = tile.material ?? 'stone';
    label =
      mat === 'chrome'
        ? 'Chrome Bulkhead'
        : state.depth === 0 && zoneBiome
          ? SURFACE_WALL_NAME[zoneBiome]
          : mat === 'salt'
            ? 'Rock-Salt Wall'
            : 'Cavern Wall';
  } else if (tile.kind === 'floor' && state.depth === 0 && zoneBiome) {
    label = SURFACE_FLOOR_NAME[zoneBiome];
  }
  const FEATURE_NAME: Partial<Record<TileFeature, string>> = {
    hedge: 'Thorn Hedge',
    hut_wall: 'Mud-Brick Wall',
    hut_floor: 'Swept Clay Floor',
    hut_door: tile.kind === 'door' ? 'Plank Door' : 'Open Doorway',
    fence: 'Wattle Fence',
    path: 'Footpath',
    crop: ['Millet Row', 'Squash Vines', 'Bean Trellis', 'Saltroot Bed'][(x * 3 + y * 5) % 4],
    furrow: 'Tilled Furrow',
    bed: 'Straw Bed',
    table: 'Plank Table',
    shelf: 'Pot Shelf',
    hearth: 'Clay Hearth',
    workbench: "Tinker's Workbench",
    stall: 'Market Stall',
    torch: 'Torch Post',
    standing_stone: 'Standing Stone',
    conduit: 'Chrome Conduit (bump to tear it open)',
    flotsam: 'Dry Flotsam (it would burn)',
    bio_plug: 'Bio-Plug (bump to cut at it; it burns)',
    lease_stone: 'Lease-Stone (bump to speak a name)',
    pressure_gate: 'Pressure Gate (bump to work the valve)',
    heat_vent: 'Heat Vent',
    rust_vent: 'Rust Vent',
    manifold_governor: 'Manifold Governor (bump to smash; acid eats it)',
    verdict_console: 'Verdict Console (bump to work it)',
    witchwood_tree: `${HARVEST_DEFS.witchwood_tree.label} (G to harvest)`,
    glowcap_patch: `${HARVEST_DEFS.glowcap_patch.label} (G to harvest)`,
    brine_crust: `${HARVEST_DEFS.brine_crust.label} (G to harvest)`,
    old_cistern: 'Old Cistern Stair (>)',
    chest: DUNGEON_CONTAINER_META.chest.name,
    locker: DUNGEON_CONTAINER_META.locker.name,
    scav_pack: DUNGEON_CONTAINER_META.scav_pack.name,
    urn: DUNGEON_CONTAINER_META.urn.name,
  };
  if (tile.feature && FEATURE_NAME[tile.feature]) label = FEATURE_NAME[tile.feature]!;
  if (tile.openDoor && tile.kind === 'floor') label = 'Open Doorway';
  if (tile.container) {
    const owner = isContainerForbidden(state, tile) ? tile.container.owner : undefined;
    const left = tile.container.loot.length;
    label = `${label} ${tile.container.opened ? (left > 0 ? `(searched, ${left} left inside)` : '(searched, empty)') : owner ? `(belongs to ${owner.label})` : '(bump to search)'}`;
  }
  if (tile.isBecomingNook) label = 'Becoming Nook (stand adjacent, N)';
  if ((tile.fireTurns ?? 0) > 0) label = `${label} (burning)`;
  else if (tile.scorched) label = `${label} (scorched)`;
  if ((tile.steamTurns ?? 0) > 0) label = `${label}, veiled in steam`;
  else if ((tile.iceTurns ?? 0) > 0) label = `${label} (iced over)`;
  parts.push(label);

  if (tile.liquid) {
    const note = tile.liquid.kind === 'brackish_water' ? ' (not fit to drink)' : tile.civicWater ? ' (town water)' : '';
    parts.push(`${tile.liquid.drams} drams of ${LIQUID_DEFS[tile.liquid.kind]?.label.toLowerCase() ?? tile.liquid.kind}${note}`);
  }

  return parts.join(' — ');
}

// ============================================================================
// Sprint & Missile Weapon Firing (Tier 1)
// ============================================================================
const MISSILE_STREAKS: Record<AmmoKind, string> = { arrow: '#e7dcc0', slug: '#fbbf24', cell: '#67e8f9' };

/** A missile weapon as this shooter handles it. Shared by the pilgrim and armed companions. */
function getMissileProfile(shooter: TobActor, missile: TobItem): WeaponProfile {
  const hasStabilizer = hasCybernetic(shooter, 'stabilizer_arm_locks');
  const rust = getRustPenalty(missile);
  return {
    name: missile.name,
    diceCount: missile.diceCount ?? 1,
    diceSides: missile.diceSides ?? 6,
    dmgBonus: (missile.dmgBonus ?? 0) - rust.dmg,
    pv: Math.max(1, (missile.basePV ?? 5) + (hasStabilizer ? 2 : 0) + (hasSkill(shooter, 'ar_deep_draw') ? 1 : 0) - rust.pv),
    hitBonus:
      (missile.hitBonus ?? 1) +
      (hasSkill(shooter, 'ar_steady_aim') ? 2 : 0) +
      (hasCybernetic(shooter, 'optical_bioscanner') ? 2 : 0) +
      (hasStabilizer ? 2 : 0) +
      (shooter.mutations.includes('lantern_eyes') ? 1 : 0) +
      shooter.bodyParts.reduce((n, bp) => n + (bp.severed ? 0 : bp.equipped?.aimBonus ?? 0), 0) -
      (shooter.defects?.includes('palsied_hands') ? 2 : 0),
    canDismember: Boolean(missile.canDismember),
    mods: getItemMods(missile),
    expandedCrit: hasStabilizer || hasSkill(shooter, 'ar_sharpshooter'),
    isMissile: true,
  };
}

/** One pull of the trigger: every shot of the volley is paid for and rolled on its own, until the foe or the pouch gives out. */
function looseVolley(state: TobGameState, shooter: TobActor, target: TobActor): void {
  const volley = Math.max(1, getPlayerMissileWeapon(shooter)?.volley ?? 1);
  for (let i = 0; i < volley; i++) {
    const missile = getPlayerMissileWeapon(shooter);
    if (!missile || getShotsLeft(shooter, missile) <= 0 || target.hp <= 0 || state.gameOver) return;
    spendShot(shooter, missile);
    resolveSingleWeaponSwing(state, shooter, target, getMissileProfile(shooter, missile), false);
  }
}

export function getPlayerMissileWeapon(player: TobActor): TobItem | null {
  const slot = player.bodyParts.find((bp) => bp.slot === 'missile' && !bp.severed);
  return slot?.equipped ?? null;
}

export function performToggleSprint(prev: TobGameState): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  if (prev.player.sprintTurns > 0) return prev;
  const tooHeavy = refuseWhenOverburdened(prev, 'Sprint');
  if (tooHeavy) return tooHeavy;
  if (prev.player.sprintCooldown > 0) {
    const s = cloneForMutation(prev);
    pushLog(s, `Sprint is on cooldown (${prev.player.sprintCooldown} turns).`, 'info');
    return s;
  }
  const state = cloneForMutation(prev);
  const legBonus = state.player.mutations.includes('multiple_legs')
    ? getMultipleLegsProfile(getBaseMutationRank(state.player, 'multiple_legs')).sprintBonusTurns
    : 0;
  const sprintDur = 6 + legBonus;
  state.player.sprintTurns = sprintDur;
  state.player.sprintCooldown = 20;
  pushLog(state, `You break into a Sprint (+100 Move Speed for ${sprintDur} turns)!`, 'system');
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'SPRINT!', color: '#5eead4' });
  state.pendingAudio.push('step');
  return state;
}

export function performFireMissile(
  prev: TobGameState,
  targetX: number,
  targetY: number
): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local' || !inBounds(targetX, targetY)) return prev;
  const missile = getPlayerMissileWeapon(prev.player);
  if (!missile) {
    const s = cloneForMutation(prev);
    pushLog(s, 'You have no missile weapon equipped.', 'info');
    return s;
  }
  const ammoKind = getMissileAmmoKind(missile);
  if (getShotsLeft(prev.player, missile) <= 0) {
    const s = cloneForMutation(prev);
    pushLog(s, `Out of ${AMMO_LABELS[ammoKind]} for ${missile.name}!`, 'damage');
    return s;
  }
  if (prev.visible[idxOf(targetX, targetY)] !== 1) {
    const s = cloneForMutation(prev);
    pushLog(s, 'Target is outside your line of sight.', 'info');
    return s;
  }

  const target = prev.enemies.find((e) => e.x === targetX && e.y === targetY);
  if (!target) {
    const s = cloneForMutation(prev);
    pushLog(s, 'No creature stands on that tile.', 'info');
    return s;
  }
  const shot = checkShot(prev, prev.player, targetX, targetY);
  if (shot.verdict === 'wall' || shot.verdict === 'friend') {
    const s = cloneForMutation(prev);
    pushLog(s, `No clear shot at the ${target.name}: ${shot.what} is in the way.`, 'info');
    return s;
  }

  const state = cloneForMutation(prev);
  const liveTarget = state.enemies.find((e) => e.x === targetX && e.y === targetY);
  if (liveTarget) state.lockedTargetId = liveTarget.id;
  state.pendingAudio.push('fire');

  const struckId = shot.blocker?.id ?? target.id;
  const defender = state.enemies.find((e) => e.id === struckId)!;
  if (shot.blocker) pushLog(state, `The ${defender.name} stands between you and the ${target.name}.`, 'info');
  noteShot(state, state.player, defender, 'bolt', MISSILE_STREAKS[ammoKind]);
  // Quirk batch 6: anything but a bow, sling or thrown thing is heard: stealth ends for all in earshot.
  if (!isQuietMissile(missile.name)) makeNoise(state, state.player.x, state.player.y, SHOT_NOISE, true);
  if (!defender.isFollower && !defender.isDormantBody && !isHostileToPlayer(state, defender)) {
    registerAssault(state, defender);
  }

  looseVolley(state, state.player, defender);
  endPhaseOnStrike(state, state.player);
  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}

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
  const settle = (it: any) => (it ? settleModdedItem(retuneSavedItem(rename(it)), firesCells(it)) : it);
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
  s.enemies = (s.enemies || []).map(hydrateActor);
  s.retinue = (s.retinue || []).map(hydrateActor);
  s.groundItems = (s.groundItems || []).map(settle);
  s.tiles = settleTiles(s.tiles);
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
  if (typeof window === 'undefined' || state.gameOver) return;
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
// Tier 3: Artifact Examination, Disassembly (Bits), & Weapon Modding
// ============================================================================
export function performExamineItem(prev: TobGameState, itemId: string): TobGameState {
  if (prev.gameOver) return prev;
  const target = prev.player.inventory.find((i) => i.id === itemId && i.unidentified);
  if (!target) return prev;

  const state = cloneForMutation(prev);
  const roll = randInt(state, 1, 20);
  const isTinker =
    (state.player.bits ?? 0) >= 6 ||
    Boolean(state.player.learnedBlueprints?.length) ||
    hasCybernetic(state.player, 'neural_coprocessor');
  const coprocessorBonus = hasCybernetic(state.player, 'neural_coprocessor') ? 2 : 0;
  const outcome = rollArtifactExamine(
    getActorEffectiveInt(state.player),
    isTinker,
    target.valueDrams,
    Math.min(20, roll + coprocessorBonus)
  );

  if (outcome.result === 'success') {
    state.player.inventory = state.player.inventory.map((i) =>
      i.id === itemId ? { ...i, unidentified: false } : i
    );
    state.player.xp += 15;
    pushLog(
      state,
      `You examine the ${target.unidentifiedName || 'artifact'} (Roll ${outcome.rollTotal} vs DC ${outcome.difficulty}) and identify: ${target.name}! (+15 XP)`,
      'mutation'
    );
    if (target.id === 'act2-fourth-slate' && !state.fourthNameKnown) {
      if (!canReadSlateHere(state)) {
        pushLog(state, 'The cipher is legible now, but it is keyed to a Sultan’s presence: carry the slate to a Sultan Shrine or a Becoming Nook and it will read.', 'mutation');
        // Quirk batch 7: a keen mind sees how near it came.
        if (getActorEffectiveInt(state.player) >= SLATE_NOTE_INT) {
          pushLog(
            state,
            `You can almost follow it yourself: the rows repeat in fours, a liturgy one turn of thought from plain. A mind of Intelligence ${SLATE_DECODE_INT}, or a coprocessor or bioscanner, would read it anywhere.`,
            'mutation'
          );
        }
      }
      decodeSlateNearby(state);
    }
    state.pendingAudio.push('mutation');
  } else if (outcome.result === 'arc') {
    const dmg = absorbShock(state, state.player, outcome.arcDamage ?? 4);
    state.player.hp -= dmg;
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: `-${dmg} ARC`, color: '#38bdf8' });
    pushLog(
      state,
      `Short-circuit! The ${target.unidentifiedName || 'artifact'} arcs across your fingers (-${dmg} HP, Roll ${outcome.rollTotal} vs DC ${outcome.difficulty}).`,
      'damage'
    );
    state.pendingAudio.push('hurt');
    if (state.player.hp <= 0) {
      killPlayer(state, `Electrocuted examining ${target.unidentifiedName || 'an artifact'}`);
    }
  } else if (outcome.result === 'brick' && !target.questId) {
    state.player.inventory = state.player.inventory.filter((i) => i.id !== itemId);
    state.player.bits = (state.player.bits ?? 0) + 1;
    pushLog(
      state,
      `Catastrophic mis-wiring! The ${target.unidentifiedName || 'artifact'} melts into slag (+1 salvaged Bit).`,
      'damage'
    );
    state.pendingAudio.push('clang');
  } else {
    pushLog(
      state,
      `You poke at the ${target.unidentifiedName || 'artifact'} (Roll ${outcome.rollTotal} vs DC ${outcome.difficulty}) and learn nothing yet.`,
      'info'
    );
  }

  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}

export function performDisassembleItem(prev: TobGameState, itemId: string): TobGameState {
  if (prev.gameOver) return prev;
  const item = prev.player.inventory.find((i) => i.id === itemId);
  if (!item || item.kind === 'consumable' || item.questId) return prev;

  const state = cloneForMutation(prev);
  if (judgeStolenBreakup(state, item, 'Scrap it again to break it up anyway.')) return state;
  const { bits: baseGain, tier, tierCount } = computeDisassembleYield(item.valueDrams);
  const gain = baseGain + (hasCybernetic(state.player, 'neural_coprocessor') ? 1 : 0);
  const locker = hydrateBitLocker(state.player.bitLocker);
  locker[tier] += tierCount;
  state.player.bitLocker = locker;
  state.player.inventory = state.player.inventory.filter((i) => i.id !== itemId);
  state.player.bits = (state.player.bits ?? 0) + gain;
  pushLog(
    state,
    `Disassembled ${item.unidentified ? item.unidentifiedName || 'artifact' : item.name} into +${gain} Bits & +${tierCount} Tier-${tier} salvage.`,
    'system'
  );
  state.pendingAudio.push('pickup');
  return state;
}

/** Bulk scrapping never touches deep-strata materials or gear worth selling rather than breaking down. */
export const SCRAP_JUNK_SPARED_MATERIAL = /crysteel|zetachrome/i;
export const SCRAP_JUNK_MAX_VALUE = 150;

/**
 * True for unmodded, identified, non-quest, non-utility mundane weapons and armor safe to bulk-scrap.
 * Crysteel, zetachrome and anything worth `SCRAP_JUNK_MAX_VALUE` drams or more is never junk.
 */
export function isScrapJunk(item: TobItem): boolean {
  if (item.kind !== 'weapon' && item.kind !== 'armor') return false;
  if (SCRAP_JUNK_SPARED_MATERIAL.test(item.name) || (item.valueDrams ?? 0) >= SCRAP_JUNK_MAX_VALUE) return false;
  if (
    item.questId ||
    item.unidentified ||
    item.isPickaxe ||
    item.isVibro ||
    item.recoilerKind ||
    item.grantsExtraHands ||
    item.lightSource ||
    item.disguiseFaction ||
    typeof item.sultanIdx === 'number'
  ) {
    return false;
  }
  return getItemMods(item).length === 0;
}

/** Bulk-scrap all mundane unequipped weapons/armor in the pack into Bits & salvage. */
export function performScrapAllJunk(prev: TobGameState): TobGameState {
  if (prev.gameOver) return prev;
  // Stolen goods are left for the pilgrim to decide about one at a time.
  const junk = prev.player.inventory.filter((it) => isScrapJunk(it) && !it.stolenFrom);
  if (junk.length === 0) return prev;

  const state = cloneForMutation(prev);
  const locker = hydrateBitLocker(state.player.bitLocker);
  const coproc = hasCybernetic(state.player, 'neural_coprocessor') ? 1 : 0;
  let totalBits = 0;
  for (const it of junk) {
    const { bits: baseGain, tier, tierCount } = computeDisassembleYield(it.valueDrams);
    totalBits += baseGain + coproc;
    locker[tier] += tierCount;
  }
  const junkIds = new Set(junk.map((j) => j.id));
  state.player.bitLocker = locker;
  state.player.inventory = state.player.inventory.filter((i) => !junkIds.has(i.id));
  state.player.bits = (state.player.bits ?? 0) + totalBits;
  pushLog(
    state,
    `Scrapped ${junk.length} mundane item${junk.length === 1 ? '' : 's'} into +${totalBits} Bits & salvage.`,
    'system'
  );
  state.pendingAudio.push('pickup');
  return state;
}

/** Toggle whether Auto-Explore (O) skips heavy (>= 8#) mundane gear on the floor. */
export function performToggleAutoLootFilter(prev: TobGameState): TobGameState {
  const state = cloneForMutation(prev);
  state.autoLootSkipHeavy = !prev.autoLootSkipHeavy;
  pushLog(
    state,
    state.autoLootSkipHeavy
      ? 'Auto-Loot: Light & Valuables (skipping heavy mundane gear >= 8#).'
      : 'Auto-Loot: All (gathering all unowned gear).',
    'system'
  );
  return state;
}

/** What studying an item would teach: a Fabricate recipe if there is one, otherwise a blueprint of its own. */
function getItemDesign(item: TobItem): { template: ItemTemplate; recipeId?: TinkerRecipeId } | null {
  if (item.unidentified || (item.kind !== 'weapon' && item.kind !== 'armor')) return null;
  const find = (name: string) => ITEM_TEMPLATES.find((t) => t.name === name && t.kind === item.kind);
  const template = find(getUnmoddedName(item.name, (n) => Boolean(find(n))));
  if (!template) return null;
  const recipeId = template.isPickaxe
    ? 'mining_pickaxe'
    : (Object.entries(PHASE12_RECIPE_TEMPLATE_NAMES).find(([, n]) => n === template.name)?.[0] as TinkerRecipeId | undefined);
  return { template, recipeId };
}

/** Why there is nothing to gain from reverse engineering this item, or null. */
export function getReverseEngineerBar(player: TobActor, item: TobItem): string | null {
  if (item.unidentified) return 'Examine it first';
  if (item.questId) return 'It is promised to someone';
  const design = getItemDesign(item);
  if (!design) return 'One of a kind: it cannot be copied';
  const known = design.recipeId
    ? hasLearnedTinkerRecipe(player, design.recipeId)
    : getLearnedBlueprints(player).some((bp) => bp.name === design.template.name);
  return known ? 'You already know how it is made' : null;
}

export function performReverseEngineerItem(prev: TobGameState, itemId: string): TobGameState {
  if (prev.gameOver) return prev;
  const item = prev.player.inventory.find((i) => i.id === itemId);
  if (!item) return prev;
  const bar = getReverseEngineerBar(prev.player, item);
  const design = getItemDesign(item);
  const state = cloneForMutation(prev);
  if (bar || !design) {
    pushLog(state, `No point taking ${item.unidentified ? item.unidentifiedName || 'that' : item.name} apart: ${(bar ?? '').toLowerCase()}.`, 'info');
    return state;
  }

  if (judgeStolenBreakup(state, item, 'Take it apart again to do it anyway.')) return state;
  const { template, recipeId } = design;
  if (recipeId) state.player.knownTinkerRecipes = [...getKnownTinkerRecipes(state.player), recipeId];
  else state.player.learnedBlueprints = [...(state.player.learnedBlueprints ?? []), template.name];
  // Careful work spares the rare parts but not the loose bits: scrapping pays better, this teaches.
  const { tier, tierCount } = computeDisassembleYield(item.valueDrams);
  const locker = hydrateBitLocker(state.player.bitLocker);
  locker[tier] += tierCount;
  state.player.bitLocker = locker;
  state.player.xp += 25;
  state.player.inventory = state.player.inventory.filter((i) => i.id !== itemId);
  pushLog(
    state,
    `You take ${item.name} apart piece by piece and learn to build ${template.name} (+${tierCount} ${tier} salvage, +25 XP). See the Tinkering tab.`,
    'mutation'
  );
  settleLevelUps(state);
  state.pendingAudio.push('mutation');
  return state;
}

export interface TobBlueprint {
  name: string;
  template: ItemTemplate;
  bitsCost: number;
  tier: BitTier;
  tierCost: number;
  minInt: number;
}

/** Blueprints the pilgrim has worked out. Old saves logged modded names: those count for the plain item. */
export function getLearnedBlueprints(player: TobActor): TobBlueprint[] {
  const find = (name: string) => ITEM_TEMPLATES.find((t) => t.name === name && (t.kind === 'weapon' || t.kind === 'armor'));
  const names = new Set((player.learnedBlueprints ?? []).map((n) => getUnmoddedName(n, (x) => Boolean(find(x)))));
  return [...names].flatMap((name) => {
    const template = find(name);
    if (!template) return [];
    const cost = getBlueprintCost(template.valueDrams);
    return [{ name, template, ...cost, minInt: BLUEPRINT_MIN_INT[cost.tier] }];
  });
}

/** Why the pilgrim cannot build this yet, or null. */
export function getBlueprintBar(player: TobActor, bp: TobBlueprint): string | null {
  if (getActorEffectiveInt(player) < bp.minInt) return `Needs INT ${bp.minInt}`;
  return getCostBar(player, bp.bitsCost, bp.tier, bp.tierCost);
}

function getCostBar(player: TobActor, bits: number, tier: BitTier, count: number): string | null {
  if ((player.bits ?? 0) < bits) return `Needs ${bits} bits`;
  if (!paySalvage(player.bitLocker, tier, count)) return `Needs ${count} ${tier} salvage: scrap something finer`;
  return null;
}

function payTinkerCost(player: TobActor, bits: number, tier: BitTier, count: number): void {
  player.bits = (player.bits ?? 0) - bits;
  player.bitLocker = paySalvage(player.bitLocker, tier, count) ?? player.bitLocker;
}

export function performBuildBlueprint(prev: TobGameState, name: string): TobGameState {
  if (prev.gameOver) return prev;
  const bp = getLearnedBlueprints(prev.player).find((b) => b.name === name);
  if (!bp) return prev;
  const state = cloneForMutation(prev);
  const bar = getBlueprintBar(prev.player, bp);
  if (bar) {
    pushLog(state, `You cannot build ${bp.name} yet. ${bar}.`, 'info');
    return state;
  }
  payTinkerCost(state.player, bp.bitsCost, bp.tier, bp.tierCost);
  const built = createItemFromTemplate(state, bp.template);
  built.unidentified = false;
  state.player.inventory.push(built);
  pushLog(state, `You build ${built.name} from your own blueprint (-${bp.bitsCost} bits, -${bp.tierCost} ${bp.tier} salvage).`, 'mutation');
  state.pendingAudio.push('mutation');
  return state;
}

/** Why this mod cannot go on this weapon now, or null. */
export function getModBar(player: TobActor, item: TobItem, mod: WeaponModKind): string | null {
  const def = WEAPON_MOD_DEFS[mod];
  return getModClash(item, mod, firesCells(item)) ?? getCostBar(player, def.bitsCost, def.tier, 1);
}

/** Fits a mod to a weapon in the pack or in hand. */
export function performModItem(
  prev: TobGameState,
  itemId: string,
  mod: WeaponModKind
): TobGameState {
  if (prev.gameOver) return prev;
  const item = findHeldItem(prev.player, itemId);
  if (!item || item.kind !== 'weapon' || item.unidentified) return prev;

  const def = WEAPON_MOD_DEFS[mod];
  const state = cloneForMutation(prev);
  const bar = getModBar(prev.player, item, mod);
  if (bar) {
    pushLog(state, `${def.label} will not go on ${item.name}. ${bar}.`, 'info');
    return state;
  }

  payTinkerCost(state.player, def.bitsCost, def.tier, 1);
  updateHeldItem(state.player, itemId, (it) => fitWeaponMod(it, mod, getItemWeight(it)));
  pushLog(
    state,
    `Tinkered ${def.label} onto ${item.name} (-${def.bitsCost} bits, -1 ${def.tier} salvage, ${getItemMods(item).length + 1}/3 mod slots).`,
    'mutation'
  );
  state.pendingAudio.push('mutation');
  return state;
}

/** Phase 23: why this item cannot be scoured of rust at your own bench now, or null. */
export function getRustRepairBar(player: TobActor, item: TobItem): string | null {
  if (!item.rusted) return 'Not rusted';
  return getCostBar(player, RUST_REPAIR_COST.bitsCost, RUST_REPAIR_COST.tier, RUST_REPAIR_COST.count);
}

/** Phase 23: scour the rust off an item in the pack or in hand, for a few bits and a piece of salvage. */
export function performRepairRust(prev: TobGameState, itemId: string): TobGameState {
  if (prev.gameOver) return prev;
  const item = findHeldItem(prev.player, itemId);
  if (!item?.rusted) return prev;
  const state = cloneForMutation(prev);
  const bar = getRustRepairBar(prev.player, item);
  if (bar) {
    pushLog(state, `You cannot scour ${item.name} yet. ${bar}.`, 'info');
    return state;
  }
  payTinkerCost(state.player, RUST_REPAIR_COST.bitsCost, RUST_REPAIR_COST.tier, RUST_REPAIR_COST.count);
  updateHeldItem(state.player, itemId, (it) => ({ ...it, rusted: false }));
  pushLog(
    state,
    `You scour the rust from ${item.name} and oil it bright (-${RUST_REPAIR_COST.bitsCost} bits, -${RUST_REPAIR_COST.count} ${RUST_REPAIR_COST.tier} salvage).`,
    'mutation'
  );
  state.pendingAudio.push('mutation');
  return state;
}

/** Phase 23: every rusted item the pilgrim carries or wears. */
export function getRustedGear(player: TobActor): TobItem[] {
  return [
    ...player.inventory.filter((it) => it.rusted),
    ...player.bodyParts.flatMap((bp) => (bp.equipped?.rusted ? [bp.equipped] : [])),
  ];
}

/** Phase 23: what this townsperson asks to scour all your rust, or null if they do not do the work. */
export function getTownRepairQuote(state: TobGameState, npc: TobActor): { count: number; cost: number } | null {
  if (!canScourRust(npc) || isHostileToPlayer(state, npc) || isShunnedByTowns(state)) return null;
  const count = getRustedGear(state.player).length;
  return { count, cost: getRustServiceCost(count, Boolean(npc.waterRitualDone)) };
}

/** Phase 23: a town tinker or smith scours every rusted thing you carry, for drams. */
export function performTownRepair(prev: TobGameState, npcId: string): TobGameState {
  if (prev.gameOver) return prev;
  const npc = prev.enemies.find((e) => e.id === npcId);
  const quote = npc ? getTownRepairQuote(prev, npc) : null;
  if (!npc || !quote) return prev;
  const state = cloneForMutation(prev);
  if (quote.count === 0) {
    pushLog(state, `${npc.name} turns your gear over in the light. "No rust on any of it. Come back when the wells have had a lick."`, 'info');
    return state;
  }
  if (state.player.waterDrams < quote.cost) {
    pushLog(state, `${npc.name} wants ${quote.cost} drams to scour ${quote.count} rusted piece${quote.count === 1 ? '' : 's'}.`, 'water');
    return state;
  }
  state.player.waterDrams -= quote.cost;
  npc.waterDrams = (npc.waterDrams ?? 0) + quote.cost;
  const p = state.player;
  p.inventory = p.inventory.map((it) => (it.rusted ? { ...it, rusted: false } : it));
  for (const bp of p.bodyParts) if (bp.equipped?.rusted) bp.equipped = { ...bp.equipped, rusted: false };
  pushLog(state, `${npc.name} scours and oils ${quote.count} rusted piece${quote.count === 1 ? '' : 's'} (-${quote.cost} drams).`, 'water');
  state.pendingAudio.push('pickup');
  return state;
}

/** Why this cell cannot be made and socketed now, or null. */
export function getPowerCellBar(player: TobActor, cellKind: PowerCellKind): string | null {
  const def = POWER_CELL_DEFS[cellKind];
  return getCostBar(player, def.bitsCost, def.tier, 1);
}

/** Makes a fresh cell and sockets it, in the pack or in hand. Whatever charge the old one held is lost. */
export function performSwapPowerCell(
  prev: TobGameState,
  itemId: string,
  cellKind: PowerCellKind
): TobGameState {
  if (prev.gameOver) return prev;
  const item = findHeldItem(prev.player, itemId);
  if (!item || item.unidentified || !canHoldPowerCell(item)) return prev;

  const def = POWER_CELL_DEFS[cellKind];
  const state = cloneForMutation(prev);
  const bar = getPowerCellBar(prev.player, cellKind);
  if (bar) {
    pushLog(state, `You cannot make a ${def.label}. ${bar}.`, 'info');
    return state;
  }

  payTinkerCost(state.player, def.bitsCost, def.tier, 1);
  updateHeldItem(state.player, itemId, (it) => ({ ...it, powerCell: cellKind, cellCharge: def.maxCharge }));
  pushLog(
    state,
    `Socketed a ${def.label} (${def.maxCharge} charge) into ${item.name} (-${def.bitsCost} bits, -1 ${def.tier} salvage).`,
    'mutation'
  );
  state.pendingAudio.push('pickup');
  return state;
}

// ============================================================================
// Phase 2.1: Aimed 3x3 Grenade Throwing
// ============================================================================
export function performThrowGrenade(
  prev: TobGameState,
  itemId: string,
  targetX: number,
  targetY: number
): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  const item = prev.player.inventory.find((i) => i.id === itemId && i.grenadeKind);
  if (!item || !item.grenadeKind || !inBounds(targetX, targetY)) return prev;

  const dist = Math.hypot(targetX - prev.player.x, targetY - prev.player.y);
  const state = cloneForMutation(prev);
  if (dist > 9.5) {
    pushLog(state, 'Target is out of throwing range (max 9 tiles).', 'info');
    return state;
  }
  const arc = checkShot(state, state.player, targetX, targetY, 'lob');
  if (arc.verdict === 'wall') {
    pushLog(state, `You cannot throw past ${arc.what}.`, 'info');
    return state;
  }
  noteShot(state, state.player, { x: targetX, y: targetY }, 'lob', item.color);

  state.player.inventory = state.player.inventory.filter((i) => i.id !== itemId);
  const kind = item.grenadeKind;
  pushLog(state, `You hurl ${item.name} at (${targetX},${targetY})!`, 'crit');
  state.pendingAudio.push('mutation');

  if (kind === 'normality' || kind === 'vortex' || kind === 'emp') {
    detonateChronoGrenade(state, kind, targetX, targetY);
    state.player.energy -= 100;
    advanceScheduler(state);
    return state;
  }
  if (kind === 'flare' || kind === 'concussion' || kind === 'brine') {
    detonateCatalogGrenade(state, kind, targetX, targetY);
    if (state.player.hp <= 0 && !state.gameOver) {
      pushLog(state, 'You are caught in your own blast.', 'damage');
      if (killPlayer(state, 'Consumed by your own ' + item.name)) {
        state.player.hp = 0;
        return state;
      }
    }
    state.player.energy -= 100;
    advanceScheduler(state);
    return state;
  }

  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const tx = targetX + dx;
      const ty = targetY + dy;
      if (!inBounds(tx, ty)) continue;
      const tile = state.tiles[idxOf(tx, ty)];
      const interior = tx > 0 && ty > 0 && tx < MAP_W - 1 && ty < MAP_H - 1;
      if (tile.kind === 'wall' || tile.kind === 'vault_door') {
        if (interior) {
          if (kind === 'acid') {
            damageWallTile(state, tx, ty, tile.material === 'chrome' ? 14 : 26, 'Caustic acid', true, false);
          } else if (kind === 'thermal') {
            damageWallTile(state, tx, ty, tile.material === 'chrome' ? 8 : 18, 'Thermal blast', false, true);
          }
        }
        continue;
      }
      if (tile.kind === 'pillar' || tile.kind === 'shrine') continue;
      if (tile.kind === 'door' && (kind === 'thermal' || kind === 'acid')) {
        tile.kind = 'rubble';
      }
      if (kind === 'thermal') {
        tile.iceTurns = 0;
        if (isWaterLike(tile.liquid?.kind)) {
          tile.liquid = null;
          tile.steamTurns = Math.max(tile.steamTurns ?? 0, STEAM_TURNS);
          state.recentPopups.push({ x: tx, y: ty, text: 'STEAM', color: '#e2e8f0' });
        } else {
          tile.fireTurns = Math.max(tile.fireTurns ?? 0, 5);
          tile.fireBy = undefined;
        }
      } else if (kind === 'freeze') {
        tile.fireTurns = 0;
        if (tile.liquid) {
          tile.iceTurns = Math.max(tile.iceTurns ?? 0, 12);
          state.recentPopups.push({ x: tx, y: ty, text: 'FROZEN', color: '#a5f3fc' });
        }
      } else if (kind === 'acid') {
        tile.iceTurns = 0;
        tile.liquid = { kind: 'acid', drams: 4 };
      }
    }
  }

  const blastActors: TobActor[] = [state.player, ...state.enemies];
  for (const a of blastActors) {
    if (Math.abs(a.x - targetX) <= 1 && Math.abs(a.y - targetY) <= 1) {
      if (kind === 'thermal') {
        a.temp = (a.temp ?? 25) + 85;
        a.burnTurns = Math.max(a.burnTurns ?? 0, 3);
        a.hp -= 10;
        state.recentPopups.push({ x: a.x, y: a.y, text: '-10 FIRE', color: '#fb923c' });
      } else if (kind === 'freeze') {
        a.temp = (a.temp ?? 25) - 75;
        a.freezeTurns = Math.max(a.freezeTurns ?? 0, 3);
        a.burnTurns = 0;
        a.hp -= 6;
        state.recentPopups.push({ x: a.x, y: a.y, text: 'FROZEN', color: '#67e8f9' });
      } else if (kind === 'acid') {
        a.hp -= 8;
        state.recentPopups.push({ x: a.x, y: a.y, text: '-8 ACID', color: '#a3e635' });
        rustActorGear(state, a, RUST_CHANCE.acidSplash, ['body', 'arm', 'head', 'hand'], 'The acid burst');
      }
    }
  }

  resolveOriginalBodyDeath(state);
  clearBlastDead(state);

  if (state.player.hp <= 0 && !state.gameOver) {
    pushLog(state, 'You are caught in your own blast.', 'damage');
    if (killPlayer(state, `Consumed by your own ${item.name}`)) {
      state.player.hp = 0;
      return state;
    }
  }

  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}

// ============================================================================
// Phase 2.2: Weapon-Class Skills & Long Blade Stance Actions
// ============================================================================
export function performUnlockSkill(prev: TobGameState, skillId: SkillId): TobGameState {
  if (prev.gameOver) return prev;
  const def = SKILL_DEFS[skillId];
  if (!def) return prev;
  const currentSkills = prev.player.skills ?? [];
  if (currentSkills.includes(skillId)) return prev;
  if (def.requires && !currentSkills.includes(def.requires)) {
    const s = cloneForMutation(prev);
    pushLog(s, `Learn ${SKILL_DEFS[def.requires].name} before ${def.name}.`, 'info');
    return s;
  }
  const sp = prev.player.skillPoints ?? 0;
  if (sp < def.cost) {
    const s = cloneForMutation(prev);
    pushLog(s, `Need ${def.cost} Skill Point${def.cost === 1 ? '' : 's'} to learn ${def.name}.`, 'info');
    return s;
  }

  const state = cloneForMutation(prev);
  state.player.skillPoints = sp - def.cost;
  grantSkill(state.player, skillId);
  pushLog(state, `Learned skill: ${def.name} — ${def.summary}`, 'mutation');
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: def.name.toUpperCase(), color: '#fde047' });
  state.pendingAudio.push('mutation');
  return state;
}

export function performCycleStance(prev: TobGameState): TobGameState {
  if (prev.gameOver) return prev;
  if (!prev.player.skills?.includes('long_blade_stance')) {
    const s = cloneForMutation(prev);
    pushLog(s, 'Learn Long Blade Stances (K) before shifting combat stances.', 'info');
    return s;
  }
  const order: LongBladeStance[] = ['defensive', 'dueling', 'aggressive'];
  const cur = prev.player.stance ?? 'dueling';
  const next = order[(order.indexOf(cur) + 1) % order.length];
  const state = cloneForMutation(prev);
  state.player.stance = next;
  const desc =
    next === 'defensive'
      ? '+1 AV, +2 DV'
      : next === 'dueling'
        ? '+2 Hit, +1 PV'
        : '+2 PV, +2 DMG, -2 DV';
  pushLog(state, `Shifted Long Blade stance to ${next.toUpperCase()} (${desc}).`, 'system');
  state.pendingAudio.push('step');
  return state;
}

// ============================================================================
// Phase 2.3: Becoming Nooks, Campfire Cooking, Liquid Pouring, & Recoiler
// ============================================================================
function ensureBecomingNook(state: TobGameState): void {
  if (state.viewMode !== 'local' || !state.tiles || state.tiles.length === 0) return;
  const owTileNow = state.overworld?.[owIdxOf(state.owX, state.owY)];
  const isSettlementCenter =
    owTileNow?.biome === 'settlement' && (state.subX ?? 1) === 1 && (state.subY ?? 1) === 1;
  const qualifies =
    state.depth >= 1 ||
    isSettlementCenter ||
    state.zoneName.includes('Oakhaven') ||
    state.zoneName.includes('Ruins');
  if (!qualifies) return;
  if (state.tiles.some((t) => t.isBecomingNook)) return;

  const px = state.player.x;
  const py = state.player.y;
  let bestIdx = -1;
  let bestScore = Infinity;

  for (let y = 2; y < MAP_H - 2; y++) {
    for (let x = 2; x < MAP_W - 2; x++) {
      const i = idxOf(x, y);
      const t = state.tiles[i];
      if (t.kind !== 'floor' || t.liquid || (t.fireTurns ?? 0) > 0) continue;
      if (x === px && y === py) continue;
      if (state.enemies.some((e) => e.x === x && e.y === y)) continue;
      const dist = Math.hypot(x - px, y - py);
      if (dist < 2.5) continue;
      const targetDist = state.zoneName.includes('Oakhaven') ? 5 : 10;
      const score = Math.abs(dist - targetDist);
      if (score < bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }
  }
  if (bestIdx !== -1) {
    state.tiles[bestIdx].isBecomingNook = true;
  }
}

export function isAdjacentToBecomingNook(state: TobGameState): boolean {
  if (state.viewMode !== 'local') return false;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const tx = state.player.x + dx;
      const ty = state.player.y + dy;
      if (!inBounds(tx, ty)) continue;
      if (state.tiles[idxOf(tx, ty)]?.isBecomingNook) return true;
    }
  }
  return false;
}

export function performCookMeal(prev: TobGameState, recipeId: MealBuffId): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  if (hasVisibleHostile(prev)) {
    const s = cloneForMutation(prev);
    pushLog(s, 'Cannot spark a campfire while hostiles are in sight!', 'damage');
    return s;
  }
  const recipe = COOKING_RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return prev;

  const state = cloneForMutation(prev);
  const ingItem = recipe.ingredient
    ? state.player.inventory.find((it) => it.ingredientKind === recipe.ingredient)
    : undefined;
  if (recipe.ingredient && !ingItem) {
    pushLog(state, `Missing ingredient: ${recipe.ingredientLabel}.`, 'info');
    return state;
  }
  if (recipe.waterCost && state.player.waterDrams < recipe.waterCost) {
    pushLog(state, `Need ${recipe.waterCost} dram of fresh water to brew ${recipe.name}.`, 'water');
    return state;
  }
  if (ingItem) state.player.inventory = state.player.inventory.filter((it) => it.id !== ingItem.id);
  if (recipe.waterCost) state.player.waterDrams -= recipe.waterCost;

  if (recipe.id === 'hearth_warmed') {
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + 10);
    state.player.temp = 25;
    state.player.burnTurns = 0;
    state.player.freezeTurns = 0;
  } else if (recipe.id === 'vitality_brew') {
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + 18);
    state.player.bleedTurns = 0;
    state.player.poisonTurns = 0;
  }

  state.player.mealBuff = {
    id: recipe.id,
    name: recipe.name,
    turns: recipe.turns,
    summary: recipe.summary,
  };
  pushLog(state, `You spark a campfire and cook ${recipe.name}: ${recipe.summary}`, 'mutation');
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'WELL FED', color: '#fbbf24' });
  state.pendingAudio.push('drink');
  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}

// ── Phase 13.2: utility vessels & liquid verbs ───────────────────────────────────────────────
// Vessels are inventory items (kind 'waterskin' + vesselKind). Every liquid verb replaces vessel
// items copy-on-write and relies on cloneForMutation's per-cell tile copy, so `prev` is never edited.

/** Drams moved by one pour or splash: 2 for mundane liquids, 1 for exotics. */
export function getLiquidPourDrams(liquid: LiquidKind): number {
  return LIQUID_DEFS[liquid]?.exotic ? 1 : 2;
}
export const SPLASH_RANGE = 4;
export const PHIAL_THROW_RANGE = 5;

const roundDrams = (n: number): number => Math.round(n * 10) / 10;

export function getVesselTemplate(kind: VesselKind): ItemTemplate | undefined {
  return ITEM_TEMPLATES.find((t) => t.vesselKind === kind && !t.liquidKind);
}

/** A fresh vessel item, optionally pre-filled (contents clamped to capacity and safety). */
export function makeVesselItem(
  idSrc: { nextId: number },
  kind: VesselKind,
  liquid?: LiquidKind | null,
  drams = 0
): TobItem {
  const tpl = getVesselTemplate(kind)!;
  const base = createItemFromTemplate(idSrc, tpl);
  if (!liquid || drams <= 0) return base;
  return fillVessel(base, liquid, drams).item;
}

export function getActorVessels(actor: TobActor): TobItem[] {
  return actor.inventory.filter((it) => isVesselItem(it));
}

/** Drams of `liquid` carried in vessels plus any un-migrated legacy flask pool (water ledger excluded). */
export function getCarriedLiquidDrams(actor: TobActor, liquid: LiquidKind): number {
  let total = actor.flasks?.[liquid] ?? 0;
  for (const it of actor.inventory) {
    if (isVesselItem(it) && it.liquidKind === liquid) total += getVesselDrams(it);
  }
  return roundDrams(total);
}

function replacePlayerItem(state: TobGameState, item: TobItem): void {
  state.player.inventory = state.player.inventory.map((it) => (it.id === item.id ? item : it));
}

/**
 * Draw up to `drams` of `liquid`: from the named vessel only, else from vessels in pack order and
 * then any legacy flask pool. Returns the drams actually drawn.
 */
export function drawCarriedLiquid(
  state: TobGameState,
  liquid: LiquidKind,
  drams: number,
  vesselId?: string
): number {
  let need = roundDrams(drams);
  let drawn = 0;
  for (const it of state.player.inventory) {
    if (need <= 0) break;
    if (!isVesselItem(it) || it.liquidKind !== liquid) continue;
    if (vesselId && it.id !== vesselId) continue;
    const r = drainVessel(it, need);
    if (r.drained > 0) {
      replacePlayerItem(state, r.item);
      need = roundDrams(need - r.drained);
      drawn += r.drained;
    }
  }
  const legacy = state.player.flasks?.[liquid] ?? 0;
  if (!vesselId && need > 0 && legacy > 0) {
    const take = Math.min(legacy, need);
    state.player.flasks = { ...state.player.flasks, [liquid]: roundDrams(legacy - take) };
    drawn += take;
  }
  return roundDrams(drawn);
}

/**
 * Store `drams` of `liquid` in the named vessel, else in same-liquid vessels first and then empty
 * ones. Unsafe vessels are skipped; `refusal` explains a total failure.
 */
export function storeCarriedLiquid(
  state: TobGameState,
  liquid: LiquidKind,
  drams: number,
  vesselId?: string
): { stored: number; refusal: string | null } {
  const vessels = state.player.inventory.filter(
    (it): it is TobItem & { vesselKind: VesselKind } => isVesselItem(it) && (!vesselId || it.id === vesselId)
  );
  if (vessels.length === 0) {
    return { stored: 0, refusal: vesselId ? 'That vessel is no longer in your pack.' : 'You carry no vessel to hold it.' };
  }
  const ordered = vesselId
    ? vessels
    : [
        ...vessels.filter((v) => v.liquidKind === liquid && getVesselDrams(v) > 0),
        ...vessels.filter((v) => getVesselDrams(v) <= 0),
      ];
  let left = roundDrams(drams);
  let stored = 0;
  let refusal: string | null = null;
  for (const v of ordered) {
    if (left <= 0) break;
    const why = getVesselRefusal(v, liquid);
    if (why) {
      refusal = refusal ?? why;
      continue;
    }
    const r = fillVessel(v, liquid, left);
    if (r.accepted > 0) {
      replacePlayerItem(state, r.item);
      left = roundDrams(left - r.accepted);
      stored += r.accepted;
    }
  }
  if (stored > 0) return { stored: roundDrams(stored), refusal: null };
  return {
    stored: 0,
    refusal: refusal ?? `No vessel in your pack has room for ${LIQUID_DEFS[liquid]?.label.toLowerCase() ?? liquid}.`,
  };
}

/**
 * Legacy saves: move loose `flasks` drams into real vessels (water rejoins the ledger) and turn
 * old consumable exotic phials into Glass Phial vessels, and correct vessels saved with the
 * name or value of contents they no longer hold. Idempotent; mutates the hydrating state.
 */
export function migrateLegacyFlasks(state: TobGameState): void {
  const actor = state.player;
  actor.inventory = actor.inventory.map((it) =>
    it.exoticPhial && !it.vesselKind && it.kind === 'consumable'
      ? {
          ...it,
          kind: 'waterskin' as const,
          vesselKind: 'glass_phial' as VesselKind,
          liquidKind: it.exoticPhial,
          liquidDrams: 2,
          liquidCapacity: VESSEL_DEFS.glass_phial.capacity,
        }
      : repairVesselValue(relabelVessel(it), it.exoticPhial)
  );
  const flasks = actor.flasks;
  if (!flasks) return;
  for (const kind of ALL_LIQUID_KINDS) {
    let drams = roundDrams(flasks[kind] ?? 0);
    if (drams <= 0) continue;
    if (kind === 'water') {
      actor.waterDrams += drams;
      continue;
    }
    actor.inventory = actor.inventory.map((it) => {
      if (drams <= 0 || !isVesselItem(it) || it.liquidKind !== kind) return it;
      const r = fillVessel(it, kind, drams);
      drams = roundDrams(drams - r.accepted);
      return r.item;
    });
    while (drams > 0) {
      const v = makeVesselItem(state, getLegacyVesselFor(kind), kind, drams);
      const got = getVesselDrams(v);
      if (got <= 0) break;
      actor.inventory.push(v);
      drams = roundDrams(drams - got);
    }
  }
  actor.flasks = {};
}

type LiquidImpactMode = 'pour' | 'splash' | 'shatter';

/**
 * Quirk batch 5: how a creature takes water that lands on it. A beast drinks fresh water set down for it and
 * forgets its quarrel (calmTurns); a person who was not on fire takes water in the face as an insult.
 */
function answerWater(state: TobGameState, a: TobActor, liquid: LiquidKind, mode: LiquidImpactMode, wasBurning: boolean, wasPeaceful: boolean): void {
  if (a.isPlayer || a.isFollower || a.isDormantBody || a.hp <= 0) return;
  const seen = state.visible[idxOf(a.x, a.y)] === 1;
  if (CALMED_BY_WATER.has(a.faction)) {
    if (mode !== 'pour') return;
    if (liquid !== 'water') {
      if (seen) pushLog(state, `The ${a.name} sniffs the brackish water and turns away.`, 'info');
      return;
    }
    if (a.isBoss || a.isGuardian || a.isLegendary || a.provoked) {
      if (seen) pushLog(state, `The ${a.name} pays the water no mind.`, 'info');
      return;
    }
    a.calmTurns = WATER_CALM_TURNS;
    a.aiState = 'idle';
    a.lastSeenPlayer = null;
    state.recentPopups.push({ x: a.x, y: a.y, text: 'CALMED', color: '#7dd3fc' });
    pushLog(state, `The ${a.name} laps at the water and loses interest in you.`, 'water');
    return;
  }
  if (WATER_INDIFFERENT.has(a.faction) || a.faction === 'player') return;
  if (wasBurning) {
    if (wasPeaceful) pushLog(state, `The ${a.name} gasps, steaming, and thanks you.`, 'water');
    return;
  }
  if (mode === 'pour' || !wasPeaceful || a.isBoss || a.isGuardian) return;
  state.factionRep[a.faction] = (state.factionRep[a.faction] ?? 0) - WATER_INSULT_REP;
  provokeActor(state, a);
  state.recentPopups.push({ x: a.x, y: a.y, text: 'INSULTED', color: '#f87171' });
  pushLog(
    state,
    `The ${a.name} splutters, dripping: "Water is for drinking, salt-rat!" (-${WATER_INSULT_REP} ${getFactionDisplayName(a.faction, state.sultans)})`,
    'damage'
  );
}

interface LiquidImpactOpts {
  /** Drams delivered to the primary tile. */
  drams: number;
  mode: LiquidImpactMode;
  /** False for the spatter ring around a shattered phial: weaker, quiet, no singular effects. */
  primary: boolean;
  /** Collects ids of actors the liquid hurt (for the assault check). */
  harmed: Set<string>;
}

function snapshotPeacefulActors(state: TobGameState): Set<string> {
  return new Set(
    state.enemies
      .filter((a) => !a.isFollower && !a.isDormantBody && !isHostileToPlayer(state, a))
      .map((a) => a.id)
  );
}

/**
 * Shared reaction core for pour / splash / shatter. Potency scales the classic 2-dram pour
 * numbers (acid 6, lava 14, flux 32) by drams delivered; a shatter hits its centre 25% harder
 * and spatters the ring at half strength.
 */
function applyLiquidImpact(
  state: TobGameState,
  liquid: LiquidKind,
  targetX: number,
  targetY: number,
  opts: LiquidImpactOpts
): void {
  if (!inBounds(targetX, targetY)) return;
  const tile = state.tiles[idxOf(targetX, targetY)];
  if (tile.kind === 'wall' || tile.kind === 'pillar') return;
  const { primary, mode, harmed } = opts;
  const quiet = !primary;
  let potency = Math.max(0.25, Math.min(3, opts.drams / getLiquidPourDrams(liquid)));
  if (mode === 'shatter') potency *= primary ? 1.25 : 0.5;
  const poolDrams = roundDrams(primary ? Math.max(0.5, opts.drams) : 0.5);
  const verb = mode === 'pour' ? 'pour' : mode === 'splash' ? 'splash' : 'spatter';
  const log = (msg: string, kind: Parameters<typeof pushLog>[2]) => {
    if (!quiet) pushLog(state, msg, kind);
  };
  const hurt = (a: TobActor, dmg: number, text: string, color: string) => {
    const d = Math.max(1, Math.round(dmg));
    a.hp -= d;
    a.hitFlash = 1;
    harmed.add(a.id);
    state.recentPopups.push({ x: a.x, y: a.y, text: `-${d} ${text}`, color });
  };
  const targetActors: TobActor[] = [state.player, ...state.enemies].filter(
    (a) => a.x === targetX && a.y === targetY && a.hp > 0
  );
  const onSelf = targetX === state.player.x && targetY === state.player.y;

  if (isWaterLike(liquid)) {
    // Brackish water is still water to a fire or a lava flow; only a throat can tell the difference.
    const wetName = liquid === 'water' ? 'fresh water' : 'brackish water';
    const wasBurning = (tile.fireTurns ?? 0) > 0;
    tile.fireTurns = 0;
    if (tile.liquid?.kind === 'lava') {
      tile.liquid = null;
      raiseSteam(state, targetX, targetY);
      log(`${liquid === 'water' ? 'Fresh' : 'Brackish'} water hisses against molten lava, solidifying it into walkable shale!`, 'water');
    } else {
      const burning = new Set(targetActors.filter((a) => (a.burnTurns ?? 0) > 0).map((a) => a.id));
      const peacefulHere = new Set(targetActors.filter((a) => !a.isPlayer && !isHostileToPlayer(state, a)).map((a) => a.id));
      const hadAcid = (normalizeMixture(tile.liquid).acid ?? 0) > 0;
      if (hadAcid) tile.liquid = takeLiquidFromPool(tile.liquid, 'acid', 999).remaining;
      tile.liquid = addLiquidToPool(tile.liquid, liquid, poolDrams);
      let doused = false;
      for (const a of targetActors) {
        if ((a.burnTurns ?? 0) > 0) doused = true;
        a.burnTurns = 0;
        a.temp = Math.min(a.temp ?? 25, 22);
      }
      if (wasBurning || doused) raiseSteam(state, targetX, targetY);
      log(
        `You ${verb} ${wetName}${doused ? ', dousing the flames' : ''}${hadAcid ? ' and rinsing the acid away' : ''}${wasBurning || doused ? ' in a cloud of steam' : ''} (${getMixtureSummary(tile.liquid)}).`,
        'water'
      );
      if (primary) {
        for (const a of targetActors) answerWater(state, a, liquid, mode, burning.has(a.id), peacefulHere.has(a.id));
      }
    }
  } else if (liquid === 'oil') {
    tile.liquid = addLiquidToPool(tile.liquid, 'oil', poolDrams);
    log(`You ${verb} a slick of oil (${getMixtureSummary(tile.liquid)}).`, 'info');
  } else if (liquid === 'acid') {
    tile.liquid = addLiquidToPool(tile.liquid, 'acid', poolDrams);
    if (primary && tile.container) meltContainer(state, targetX, targetY);
    for (const a of targetActors) {
      hurt(a, 6 * potency, 'ACID', '#a3e635');
      rustActorGear(state, a, primary ? RUST_CHANCE.acidSplash : RUST_CHANCE.acidSplash / 2, ['body', 'arm', 'head', 'hand'], 'Splashed acid');
    }
    log(`You ${verb} corrosive acid (${getMixtureSummary(tile.liquid)})!`, 'combat');
  } else if (liquid === 'blood') {
    tile.liquid = addLiquidToPool(tile.liquid, 'blood', poolDrams);
    log(`You ${verb} blood (${getMixtureSummary(tile.liquid)}).`, 'info');
  } else if (liquid === 'cloning_draught') {
    if (!primary) return;
    if (targetActors.length > 0) {
      const src = targetActors[0];
      const spawnSpot = (() => {
        for (let r = 1; r <= 3; r++) {
          for (let dy = -r; dy <= r; dy++) {
            for (let dx = -r; dx <= r; dx++) {
              const tx = src.x + dx;
              const ty = src.y + dy;
              if (
                inBounds(tx, ty) &&
                isZoneTileWalkable(state.tiles[idxOf(tx, ty)]) &&
                !(state.player.x === tx && state.player.y === ty) &&
                !state.enemies.some((e) => e.x === tx && e.y === ty)
              ) {
                return { x: tx, y: ty };
              }
            }
          }
        }
        return null;
      })();

      if (spawnSpot) {
        const nextId = () => state.nextId++;
        const cloneId = `clone_${nextId()}`;
        const clonedParts = src.bodyParts.map((bp) => ({
          ...bp,
          equipped: bp.equipped && !bp.equipped.bound ? cloneItemDeep(bp.equipped, nextId) : null,
        }));
        const clonedInventory = src.inventory.map((it) => cloneItemDeep(it, nextId));
        const clonedStock = src.shopStock
          ? src.shopStock.map((it) => cloneItemDeep(it, nextId))
          : undefined;
        const clone: TobActor = {
          ...JSON.parse(JSON.stringify(src)),
          id: cloneId,
          name: src.name.startsWith('Clone of ') ? src.name : `Clone of ${src.name}`,
          x: spawnSpot.x,
          y: spawnSpot.y,
          isPlayer: false,
          isFollower: src.isPlayer ? true : src.isFollower,
          faction: src.isPlayer ? 'player' : src.faction,
          hp: src.maxHp,
          bodyParts: clonedParts,
          inventory: clonedInventory,
          shopStock: clonedStock,
          energy: 0,
        };
        state.enemies.push(clone);
        state.recentPopups.push({ x: clone.x, y: clone.y, text: 'CLONED!', color: '#f472b6' });
        pushLog(
          state,
          `Iridescent pink mist coalesces! ${clone.name} steps out of the Cloning Draught${clonedStock ? ' with duplicated wares' : ''}!`,
          'mutation'
        );
      } else {
        tile.liquid = addLiquidToPool(tile.liquid, 'cloning_draught', 1);
        pushLog(state, 'Cloning Draught pools on the floor — no adjacent space for a twin to form.', 'mutation');
      }
    } else {
      tile.liquid = addLiquidToPool(tile.liquid, 'cloning_draught', 1);
      pushLog(state, `You ${verb} shimmering Cloning Draught onto the ground.`, 'mutation');
    }
  } else if (liquid === 'neutron_flux') {
    if (!primary) return;
    if (onSelf && mode === 'pour') {
      if (nextRand(state) < 0.15) {
        const dmg = 45;
        state.player.hp -= dmg;
        state.player.hitFlash = 1;
        state.recentPopups.push({ x: state.player.x, y: state.player.y, text: `-${dmg} COLLAPSE`, color: '#e879f9' });
        pushLog(state, 'GRAVITATIONAL COLLAPSE! The Neutron Flux crushes your frame for 45 damage!', 'damage');
      } else {
        state.player.naturalAV = (state.player.naturalAV ?? 0) + 1;
        state.recentPopups.push({ x: state.player.x, y: state.player.y, text: '+1 AV', color: '#e879f9' });
        pushLog(state, 'Your cells condense under degenerate pressure! Permanently gained +1 Natural AV.', 'mutation');
      }
    } else {
      // Micro-singularity detonation (3x3, enemies only, as the classic pour).
      const dmg = 32 * Math.min(1.5, potency);
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const tx = targetX + dx;
          const ty = targetY + dy;
          if (!inBounds(tx, ty)) continue;
          const t = state.tiles[idxOf(tx, ty)];
          if (t.kind === 'wall' || t.kind === 'door' || t.kind === 'vault_door') {
            if (tx > 0 && tx < MAP_W - 1 && ty > 0 && ty < MAP_H - 1) {
              if (t.kind === 'door') t.openDoor = false;
              t.kind = 'floor';
            }
          }
          for (const e of state.enemies) {
            if (e.x === tx && e.y === ty && e.hp > 0) hurt(e, dmg, 'FLUX', '#e879f9');
          }
        }
      }
      pushLog(state, 'NEUTRON FLUX DETONATION! A micro-singularity shears through stone and flesh!', 'crit');
    }
  } else if (liquid === 'lava') {
    if (isWaterLike(tile.liquid?.kind) || (tile.iceTurns ?? 0) > 0) {
      tile.liquid = null;
      tile.iceTurns = 0;
      log('Molten lava hisses against water/ice and cools into walkable shale!', 'info');
    } else if (!primary) {
      // Spatter ring: embers ignite whatever they land on.
      tile.fireTurns = Math.max(tile.fireTurns ?? 0, 4);
      tile.fireBy = undefined;
      for (const a of targetActors) {
        hurt(a, 14 * potency, 'LAVA', '#f97316');
        a.burnTurns = Math.max(a.burnTurns ?? 0, 3);
      }
    } else {
      tile.liquid = addLiquidToPool(tile.liquid, 'lava', Math.min(4, roundDrams(2 * potency)));
      tile.fireTurns = 8;
      tile.fireBy = undefined;
      for (const a of targetActors) {
        hurt(a, 14 * potency, 'LAVA', '#f97316');
        a.burnTurns = Math.max(a.burnTurns ?? 0, 4);
        a.temp = Math.max(a.temp ?? 25, 180);
      }
      pushLog(state, mode === 'shatter' ? 'The phial bursts into a fan of incandescent lava!' : `You ${verb} incandescent Molten Lava!`, 'combat');
    }
  } else if (liquid === 'warm_static') {
    if (!primary) {
      tile.liquid = addLiquidToPool(tile.liquid, 'warm_static', 0.5);
      return;
    }
    const targetEnemy = state.enemies.find((e) => e.x === targetX && e.y === targetY && e.hp > 0);
    const groundItemIdx = state.groundItems.findIndex((it) => it.x === targetX && it.y === targetY);

    if (onSelf) {
      const keys: Array<keyof Attributes> = ['str', 'agi', 'tou', 'int', 'wil', 'ego'];
      const up = keys[Math.floor(nextRand(state) * keys.length)];
      const down = keys[Math.floor(nextRand(state) * keys.length)];
      state.player.attrs[up] += 2;
      if (down !== up) state.player.attrs[down] = Math.max(8, state.player.attrs[down] - 1);
      state.recentPopups.push({ x: state.player.x, y: state.player.y, text: `${up.toUpperCase()} +2`, color: '#2dd4bf' });
      pushLog(
        state,
        `Warm Static scrambles your timeline! ${up.toUpperCase()} +2${down !== up ? `, ${down.toUpperCase()} -1` : ''}.`,
        'mutation'
      );
    } else if (targetEnemy) {
      const glyphs = ['&', '%', '?', '@', 'X', 'W', 'S'];
      const colors = ['#2dd4bf', '#f472b6', '#fde047', '#a855f7', '#fb923c'];
      targetEnemy.glyph = glyphs[Math.floor(nextRand(state) * glyphs.length)];
      targetEnemy.color = colors[Math.floor(nextRand(state) * colors.length)];
      targetEnemy.name = `Entropic ${targetEnemy.name.replace(/^Entropic /, '')}`;
      targetEnemy.hp = Math.max(1, Math.round(targetEnemy.maxHp * (0.4 + nextRand(state) * 0.8)));
      state.recentPopups.push({ x: targetEnemy.x, y: targetEnemy.y, text: 'GLITCHED', color: '#2dd4bf' });
      pushLog(state, `Warm Static scrambles ${targetEnemy.name} into an entropic anomaly!`, 'mutation');
    } else if (groundItemIdx !== -1) {
      const tpl = ITEM_TEMPLATES[Math.floor(nextRand(state) * ITEM_TEMPLATES.length)];
      const replacement = createItemFromTemplate(state, tpl);
      replacement.x = targetX;
      replacement.y = targetY;
      const oldName = state.groundItems[groundItemIdx].name;
      state.groundItems[groundItemIdx] = replacement;
      state.recentPopups.push({ x: targetX, y: targetY, text: 'TRANSMUTED', color: '#2dd4bf' });
      pushLog(state, `Warm Static transmutes ${oldName} into ${replacement.name}!`, 'loot');
    } else {
      tile.liquid = addLiquidToPool(tile.liquid, 'warm_static', 1);
      pushLog(state, 'Warm Static crackles across the floor in shifting cyan-gold static.', 'mutation');
    }
  }
}

/**
 * After any liquid verb: a peaceful NPC that a harmful liquid hurt but did not kill is assaulted
 * (crime + provocation); the dead go through handleEnemyDeath (which reports murder for the
 * wronged); a player killed by their own liquid dies properly.
 */
function finishLiquidVerb(
  state: TobGameState,
  liquid: LiquidKind,
  peaceful: Set<string>,
  harmed: Set<string>,
  cause: string
): void {
  if (HARMFUL_LIQUIDS.has(liquid)) {
    for (const e of state.enemies) {
      if (e.hp > 0 && harmed.has(e.id) && peaceful.has(e.id)) registerAssault(state, e);
    }
  }
  for (const e of state.enemies.filter((en) => en.hp <= 0)) handleEnemyDeath(state, e, state.player);
  if (state.player.hp <= 0 && !state.gameOver) killPlayer(state, cause);
}

export function performPourLiquid(
  prev: TobGameState,
  liquid: LiquidKind,
  targetX: number,
  targetY: number,
  vesselId?: string
): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local' || !inBounds(targetX, targetY)) return prev;
  const dist = Math.max(Math.abs(targetX - prev.player.x), Math.abs(targetY - prev.player.y));
  const state = cloneForMutation(prev);
  if (dist > 1) {
    pushLog(state, 'You can only pour liquids onto yourself or an adjacent tile.', 'info');
    return state;
  }
  const tile = state.tiles[idxOf(targetX, targetY)];
  const interior = targetX > 0 && targetY > 0 && targetX < MAP_W - 1 && targetY < MAP_H - 1;
  // Quirk batch 5: acid is a key for anything a pickaxe would open, and for a door.
  const corrodes =
    liquid === 'acid' && interior && (tile.kind === 'wall' || tile.kind === 'vault_door' || tile.kind === 'door' || tile.feature === 'manifold_governor');
  if (!corrodes && (tile.kind === 'wall' || tile.kind === 'pillar' || tile.kind === 'vault_door')) {
    pushLog(state, 'You cannot pour liquid into solid stone.', 'info');
    return state;
  }

  const label = LIQUID_DEFS[liquid]?.label ?? liquid;
  const pourAmount = getLiquidPourDrams(liquid);
  let drawn = 0;
  if (vesselId) {
    const v = state.player.inventory.find((it) => it.id === vesselId);
    if (!v || !isVesselItem(v) || v.liquidKind !== liquid || getVesselDrams(v) <= 0) {
      pushLog(state, `That vessel holds no ${label.toLowerCase()}.`, 'info');
      return state;
    }
    drawn = drawCarriedLiquid(state, liquid, pourAmount, vesselId);
  } else if (liquid === 'water') {
    if (state.player.waterDrams < 2) {
      pushLog(state, 'Need at least 2 drams of fresh water to pour.', 'water');
      return state;
    }
    state.player.waterDrams -= 2;
    drawn = 2;
  } else {
    drawn = drawCarriedLiquid(state, liquid, pourAmount);
    if (drawn <= 0) {
      pushLog(state, `You carry no ${label.toLowerCase()}.`, 'info');
      return state;
    }
  }

  if (corrodes) {
    corrodeWithAcid(state, targetX, targetY, drawn / pourAmount);
  } else {
    const peaceful = snapshotPeacefulActors(state);
    const harmed = new Set<string>();
    applyLiquidImpact(state, liquid, targetX, targetY, { drams: drawn, mode: 'pour', primary: true, harmed });
    finishLiquidVerb(state, liquid, peaceful, harmed, `Killed by your own ${label} in ${state.zoneName}`);
  }

  state.player.energy -= 100;
  state.pendingAudio.push('drink');
  advanceScheduler(state);
  return state;
}

/**
 * Ranged liquid use. A shattering vessel (Glass Phial) is thrown whole (range 5) and bursts over a
 * 3x3; any other vessel flings one pour's worth (range 4) onto a single tile. Both need a clear
 * line of sight and a non-solid target.
 */
export function performSplashLiquid(
  prev: TobGameState,
  vesselId: string,
  targetX: number,
  targetY: number
): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local' || !inBounds(targetX, targetY)) return prev;
  const v = prev.player.inventory.find((it) => it.id === vesselId);
  if (!v || !isVesselItem(v)) return prev;
  const state = cloneForMutation(prev);
  const def = VESSEL_DEFS[v.vesselKind];
  const held = getVesselDrams(v);
  const liquid = v.liquidKind;
  if (!liquid || held <= 0) {
    pushLog(state, `The ${v.name} is empty.`, 'info');
    return state;
  }
  const label = LIQUID_DEFS[liquid]?.label ?? liquid;
  const { x: px, y: py } = state.player;
  if (targetX === px && targetY === py) {
    pushLog(state, 'To use it on yourself, pour it instead.', 'info');
    return state;
  }
  const range = def.shatters ? PHIAL_THROW_RANGE : SPLASH_RANGE;
  if (Math.hypot(targetX - px, targetY - py) > range + 0.5) {
    pushLog(state, `Out of reach: ${def.shatters ? 'a phial carries' : 'a splash carries'} ${range} tiles.`, 'info');
    return state;
  }
  const tile = state.tiles[idxOf(targetX, targetY)];
  if (isOpaqueTile(tile.kind) || tile.kind === 'pillar') {
    pushLog(state, 'There is no open ground there to hit.', 'info');
    return state;
  }
  const arc = checkShot(state, state.player, targetX, targetY, 'lob');
  if (arc.verdict === 'wall') {
    pushLog(state, `You have no clear line to that spot: ${arc.what} is in the way.`, 'info');
    return state;
  }
  noteShot(state, state.player, { x: targetX, y: targetY }, 'lob', LIQUID_DEFS[liquid]?.color ?? '#bae6fd');

  const peaceful = snapshotPeacefulActors(state);
  const harmed = new Set<string>();
  if (def.shatters) {
    state.player.inventory = state.player.inventory.filter((it) => it.id !== v.id);
    pushLog(state, `You hurl the ${v.name}; it bursts in a spray of ${label.toLowerCase()}!`, 'combat');
    state.recentPopups.push({ x: targetX, y: Math.max(0, targetY - 1), text: 'SHATTER', color: LIQUID_DEFS[liquid]?.color ?? '#bae6fd' });
    applyLiquidImpact(state, liquid, targetX, targetY, { drams: held, mode: 'shatter', primary: true, harmed });
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        applyLiquidImpact(state, liquid, targetX + dx, targetY + dy, { drams: held, mode: 'shatter', primary: false, harmed });
      }
    }
  } else {
    const drawn = drawCarriedLiquid(state, liquid, getLiquidPourDrams(liquid), v.id);
    pushLog(state, `You fling ${drawn} drams of ${label.toLowerCase()} from the ${def.label.toLowerCase()}.`, 'info');
    applyLiquidImpact(state, liquid, targetX, targetY, { drams: drawn, mode: 'splash', primary: true, harmed });
  }
  finishLiquidVerb(state, liquid, peaceful, harmed, `Caught in your own ${label} in ${state.zoneName}`);

  state.player.energy -= 100;
  state.pendingAudio.push(def.shatters ? 'mutation' : 'drink');
  advanceScheduler(state);
  return state;
}

/**
 * Fill a vessel from the pool underfoot, else an adjacent pool, else (water only) from the water
 * reserve. Unsafe liquids are refused with a warning and cost no time; town cistern water is
 * theft when witnessed (warn first, then report).
 */
export function performFillVessel(prev: TobGameState, vesselId: string): TobGameState {
  if (prev.gameOver) return prev;
  const v0 = prev.player.inventory.find((it) => it.id === vesselId);
  if (!v0 || !isVesselItem(v0)) return prev;
  const state = cloneForMutation(prev);
  const v = state.player.inventory.find((it) => it.id === vesselId) as TobItem & { vesselKind: VesselKind };
  const vLabel = v.name;
  if (getVesselFreeSpace(v) <= 0) {
    pushLog(state, `The ${vLabel} is full.`, 'info');
    return state;
  }
  const heldKind = getVesselDrams(v) > 0 ? v.liquidKind ?? null : null;

  let refusal: string | null = null;
  if (state.viewMode === 'local') {
    const { x: px, y: py } = state.player;
    const spots: Array<[number, number]> = [[0, 0], [0, -1], [1, 0], [0, 1], [-1, 0], [1, -1], [1, 1], [-1, 1], [-1, -1]];
    for (const [dx, dy] of spots) {
      const x = px + dx;
      const y = py + dy;
      if (!inBounds(x, y)) continue;
      const idx = idxOf(x, y);
      const cell = state.tiles[idx];
      if (!cell.liquid || cell.liquid.drams <= 0) continue;
      // The Signatory Seal draws brackish water as fresh, into anything that would hold fresh water.
      const mix = normalizeMixture(cell.liquid);
      const purify = bearsSeal(state) && (heldKind === null ? cell.liquid.kind === 'brackish_water' : heldKind === 'water' && !(mix.water ?? 0) && (mix.brackish_water ?? 0) > 0);
      const kind = purify ? 'water' : heldKind ?? cell.liquid.kind;
      const drawn: LiquidKind = purify ? 'brackish_water' : kind;
      const avail = mix[drawn] ?? 0;
      if (avail <= 0) {
        refusal = refusal ?? `There is no ${LIQUID_DEFS[kind]?.label.toLowerCase() ?? kind} here to top up the ${vLabel}.`;
        continue;
      }
      const why = getVesselRefusal(v, kind);
      if (why) {
        refusal = refusal ?? why;
        continue;
      }
      const want = Math.min(getVesselFreeSpace(v), avail);
      const isTownWater = kind === 'water' && Boolean(cell.civicWater);
      const townName = state.overworld[owIdxOf(state.owX, state.owY)]?.name ?? 'the settlement';
      const scene: CrimeSceneInput = { x, y, victimFaction: 'merchants', thing: `${roundDrams(want)} drams of cistern water` };
      if (isTownWater && warnBeforeTheft(state, 'water', scene, townName)) return state;
      const { taken, remaining } = takeLiquidFromPool(cell.liquid, drawn, want);
      state.tiles[idx] = { ...cell, liquid: remaining };
      if (isTownWater && reportCrime(state, 'water_theft', scene) === 0) {
        pushLog(state, 'No one sees you dip into the town water.', 'info');
      }
      const r = fillVessel(v, kind, taken);
      replacePlayerItem(state, r.item);
      pushLog(
        state,
        `You fill the ${vLabel} with ${r.accepted} drams of ${LIQUID_DEFS[kind]?.label.toLowerCase() ?? kind} [${describeVesselContents(r.item)}].`,
        isVolatileLiquid(kind) ? 'mutation' : 'water'
      );
      state.pendingAudio.push('drink');
      state.player.energy -= 100;
      advanceScheduler(state);
      return state;
    }
  }

  if (!refusal && (heldKind === null || heldKind === 'water') && state.player.waterDrams > 0 && !getVesselRefusal(v, 'water')) {
    const amt = Math.min(getVesselFreeSpace(v), state.player.waterDrams);
    const r = fillVessel(v, 'water', amt);
    state.player.waterDrams = roundDrams(state.player.waterDrams - r.accepted);
    replacePlayerItem(state, r.item);
    pushLog(state, `You decant ${r.accepted} drams from your water reserve into the ${vLabel} [${describeVesselContents(r.item)}].`, 'water');
    state.pendingAudio.push('drink');
    state.player.energy -= 100;
    advanceScheduler(state);
    return state;
  }

  pushLog(state, refusal ?? 'There is no liquid here to collect.', refusal ? 'damage' : 'info');
  return state;
}

const DRINK_WARNINGS: Record<LiquidKind, string> = {
  water: '',
  brackish_water: 'Salt and silt: it will leave you thirstier, and may turn your stomach. Boil it at a campfire first.',
  blood: 'Your stomach may not keep it down.',
  oil: 'It will not go down kindly.',
  acid: 'It will burn all the way down.',
  cloning_draught: 'Your self may not stay singular.',
  neutron_flux: 'Degenerate matter does not care about your organs.',
  lava: 'This is a very bad idea.',
  warm_static: 'Your timeline will notice.',
};

/** Thirst one dram of brackish water adds (a waterskin sip resets at 35). */
export const BRACKISH_THIRST = 15;
/** Toughness save against a turned stomach after drinking brackish water. */
export const BRACKISH_NAUSEA_DC = 12;
/** Turns a campfire boil takes per fresh dram it yields (at least 10). */
export const BOIL_TURNS_PER_DRAM = 5;

/**
 * Boil every dram of brackish water carried in vessels down to fresh water for the reserve, at half yield
 * (`getBoiledYield`). Needs no hostiles in sight, like any campfire work, and takes time.
 */
export function performBoilBrackish(prev: TobGameState): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  const state = cloneForMutation(prev);
  if (hasVisibleHostile(prev)) {
    pushLog(state, 'Cannot spark a campfire while hostiles are in sight!', 'damage');
    return state;
  }
  const held = getCarriedLiquidDrams(state.player, 'brackish_water');
  const fresh = getBoiledYield(held);
  if (fresh <= 0) {
    pushLog(state, 'You need at least 2 drams of brackish water in your vessels to boil anything worth drinking.', 'info');
    return state;
  }
  state.player.inventory = state.player.inventory.map((it) =>
    isVesselItem(it) && it.liquidKind === 'brackish_water' ? drainVessel(it, getVesselDrams(it)).item : it
  );
  if (state.player.flasks?.brackish_water) delete state.player.flasks.brackish_water;
  state.player.waterDrams += fresh;
  const turns = Math.max(10, fresh * BOIL_TURNS_PER_DRAM);
  pushLog(state, `You boil ${held} drams of brackish water down to ${fresh} drams of fresh water, leaving a crust of salt in the pot.`, 'water');
  state.pendingAudio.push('drink');
  for (let i = 0; i < turns && !state.gameOver; i++) {
    state.player.energy -= 100;
    advanceScheduler(state);
    if (hasVisibleHostile(state)) {
      pushLog(state, 'Something hostile comes into view as the pot cools!', 'damage');
      break;
    }
  }
  return state;
}

/** Drink one dram from a vessel. Anything but water warns first and needs `confirm`. */
export function performDrinkVessel(prev: TobGameState, vesselId: string, confirm = false): TobGameState {
  if (prev.gameOver) return prev;
  const v = prev.player.inventory.find((it) => it.id === vesselId);
  if (!v || !isVesselItem(v)) return prev;
  const state = cloneForMutation(prev);
  const liquid = v.liquidKind;
  if (!liquid || getVesselDrams(v) <= 0) {
    pushLog(state, `The ${v.name} is empty.`, 'info');
    return state;
  }
  const label = LIQUID_DEFS[liquid]?.label ?? liquid;
  const gillsDrinkBrine = liquid === 'brackish_water' && drinksBrineClean(prev);
  if (!isPotableLiquid(liquid) && !gillsDrinkBrine && !confirm) {
    pushLog(state, `Drink ${label.toLowerCase()}? ${DRINK_WARNINGS[liquid]} Drink again to commit.`, 'damage');
    return state;
  }
  drawCarriedLiquid(state, liquid, 1, vesselId);
  const p = state.player;
  const rng = () => nextRand(state);
  const hurt = (dmg: number, text: string, color: string) => {
    const d = Math.max(1, Math.round(dmg));
    p.hp -= d;
    p.hitFlash = 1;
    state.recentPopups.push({ x: p.x, y: p.y, text: `-${d} ${text}`, color });
  };

  if (liquid === 'water') {
    p.thirst = 0;
    pushLog(state, `You drink a dram of water from the ${v.name}.`, 'water');
    triggerCustomMealEffect(state, 'on_drink');
    if (p.mealBuff?.id === 'hydration_surge' && p.hp < p.maxHp) {
      const before = p.hp;
      p.hp = Math.min(p.maxHp, p.hp + 6);
      pushLog(state, `Your Spiced Brine Stew surges as you drink (+${p.hp - before} HP)!`, 'mutation');
    }
  } else if (liquid === 'brackish_water') {
    if (gillsDrinkBrine) {
      p.thirst = 0;
      pushLog(
        state,
        p.mutations.includes('brine_gills')
          ? `Your brine gills sieve the salt out. The ${v.name} gives you a clean dram.`
          : bearsSeal(state)
          ? `The Seal turns once at your shoulder, and the salt is struck from the record. The ${v.name} gives you a clean dram.`
          : `Since the Flood, salt sits in your blood like a native's. The ${v.name} gives you a clean dram.`,
        'water'
      );
    } else {
      // Phase 22: salt water parches. A dram of it costs more thirst than it slakes.
      p.thirst += BRACKISH_THIRST;
      if (rollToughnessSave(p, BRACKISH_NAUSEA_DC, rng).success) {
        pushLog(state, 'Salt-sour and gritty. Your mouth is drier than before you drank.', 'damage');
      } else {
        p.poisonTurns = Math.max(p.poisonTurns ?? 0, 2);
        pushLog(state, 'The brackish water turns your stomach and leaves you parched (nauseous).', 'damage');
      }
    }
  } else if (liquid === 'blood') {
    p.thirst = Math.max(0, p.thirst - 10);
    if (rollToughnessSave(p, 11, rng).success) {
      pushLog(state, 'Warm and coppery. It wets the throat, at least.', 'info');
    } else {
      p.poisonTurns = Math.max(p.poisonTurns ?? 0, 3);
      pushLog(state, 'You gag on the blood and it sours in your gut (poisoned).', 'damage');
    }
  } else if (liquid === 'oil') {
    if (rollToughnessSave(p, 13, rng).success) {
      pushLog(state, 'You force the oil down. Nothing good comes of it, but nothing bad either.', 'info');
    } else {
      hurt(3, 'OIL', '#475569');
      p.poisonTurns = Math.max(p.poisonTurns ?? 0, 5);
      pushLog(state, 'You retch black oil and your guts cramp (poisoned).', 'damage');
    }
  } else if (liquid === 'acid') {
    const save = rollToughnessSave(p, 15, rng);
    hurt(save.success ? 4 : 9, 'ACID', '#a3e635');
    pushLog(state, save.success ? 'Acid scalds your throat; you spit most of it out.' : 'Acid sears all the way down!', 'damage');
  } else if (liquid === 'lava') {
    const save = rollToughnessSave(p, 18, rng);
    hurt(save.success ? 11 : 22, 'LAVA', '#f97316');
    p.burnTurns = Math.max(p.burnTurns ?? 0, 4);
    p.temp = Math.max(p.temp ?? 25, 180);
    pushLog(state, 'You swallow molten rock. Your insides glow.', 'damage');
  } else if (liquid === 'cloning_draught') {
    if (rollWillpowerSave(p, 15, rng).success) {
      const harmed = new Set<string>();
      applyLiquidImpact(state, 'cloning_draught', p.x, p.y, { drams: 1, mode: 'pour', primary: true, harmed });
    } else {
      p.stunTurns = Math.max(p.stunTurns ?? 0, 2);
      pushLog(state, 'Your outline doubles and smears; you lose track of which of you is moving (stunned).', 'mutation');
    }
  } else if (liquid === 'neutron_flux') {
    if (rollToughnessSave(p, 17, rng).success) {
      p.naturalAV = (p.naturalAV ?? 0) + 1;
      state.recentPopups.push({ x: p.x, y: p.y, text: '+1 AV', color: '#e879f9' });
      pushLog(state, 'The flux settles into your bones. Permanently gained +1 Natural AV.', 'mutation');
    } else {
      hurt(40, 'COLLAPSE', '#e879f9');
      pushLog(state, 'The flux collapses inside you!', 'damage');
    }
  } else if (liquid === 'warm_static') {
    if (rollWillpowerSave(p, 14, rng).success) {
      const keys: Array<keyof Attributes> = ['str', 'agi', 'tou', 'int', 'wil', 'ego'];
      const up = keys[Math.floor(rng() * keys.length)];
      p.attrs[up] += 1;
      state.recentPopups.push({ x: p.x, y: p.y, text: `${up.toUpperCase()} +1`, color: '#2dd4bf' });
      pushLog(state, `You hold your timeline steady through the static. ${up.toUpperCase()} +1.`, 'mutation');
    } else {
      const harmed = new Set<string>();
      applyLiquidImpact(state, 'warm_static', p.x, p.y, { drams: 1, mode: 'pour', primary: true, harmed });
      p.stunTurns = Math.max(p.stunTurns ?? 0, 1);
    }
  }

  if (p.hp <= 0 && !state.gameOver) killPlayer(state, `Drank ${label.toLowerCase()} in ${state.zoneName}`);
  for (const e of state.enemies.filter((en) => en.hp <= 0)) handleEnemyDeath(state, e, state.player);
  p.energy -= 100;
  state.pendingAudio.push('drink');
  advanceScheduler(state);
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
    const curKey = `${state.owX}:${state.owY}:${state.depth}`;
    state.zoneCache = {
      ...state.zoneCache,
      [curKey]: {
        zoneName: state.zoneName,
        biomeTint: state.biomeTint,
        mapW: MAP_W,
        mapH: MAP_H,
        tiles: state.tiles,
        explored: new Uint8Array(state.explored),
        enemies: state.enemies,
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

export function performInstallCybernetic(
  prev: TobGameState,
  cyberId: CyberneticId,
  fromItemId?: string
): TobGameState {
  if (prev.gameOver || !isAdjacentToBecomingNook(prev)) return prev;
  const state = cloneForMutation(prev);

  if (state.player.genotype !== 'truekin') {
    pushLog(
      state,
      'The Becoming Nook chimes politely: "Aristocrat genome not detected. Mutated tissue rejected."',
      'system'
    );
    return state;
  }

  if (hasCybernetic(state.player, cyberId)) {
    pushLog(state, `${CYBERNETIC_DEFS[cyberId].name} is already integrated into your frame.`, 'info');
    return state;
  }

  const installedNow = getInstalledCybernetics(state.player);
  const licenseMax = state.player.licenseTier ?? 4;
  const licenseUsed = getUsedLicensePoints(installedNow);
  const licenseNeed = getCyberneticLicenseCost(cyberId);
  if (licenseUsed + licenseNeed > licenseMax) {
    pushLog(
      state,
      `Insufficient License Tier (${licenseUsed}/${licenseMax}; ${CYBERNETIC_DEFS[cyberId].name} requires ${licenseNeed}). Redeem a Cybernetic Credit Wedge at this Nook.`,
      'system'
    );
    return state;
  }

  if (fromItemId) {
    const wedge = state.player.inventory.find((i) => i.id === fromItemId && i.cyberneticId === cyberId);
    if (!wedge) return state;
    state.player.inventory = state.player.inventory.filter((i) => i.id !== fromItemId);
  } else {
    const cost = 30;
    if (state.player.waterDrams < cost) {
      pushLog(state, `Clinic fabrication requires ${cost} drams of fresh water (or bring a looted Implant wedge).`, 'water');
      return state;
    }
    state.player.waterDrams -= cost;
  }

  const installed = getInstalledCybernetics(state.player);
  installed.push(cyberId);
  state.player.installedCybernetics = installed;
  if (!state.player.cybernetic) state.player.cybernetic = cyberId;

  if (cyberId === 'biodynamic_power_plant') {
    state.player.maxHp += 6;
    state.player.hp += 6;
    state.player.quickness = Math.max(state.player.quickness, 115);
  }

  const syncRes = syncActorDynamicAnatomy(state.player);
  computeFov(
    state.tiles,
    state.player.x,
    state.player.y,
    getStateFovRadius(state),
    state.visible,
    state.explored
  );
  applyClairvoyanceToFov(state);

  pushLog(
    state,
    `Becoming Nook surgical needles hum — ${CYBERNETIC_DEFS[cyberId].name} installed! (${CYBERNETIC_DEFS[cyberId].summary})`,
    'mutation'
  );
  if (syncRes.addedLabels.length > 0) {
    pushLog(state, `Chassis expansion online: +${syncRes.addedLabels.join(', ')}!`, 'mutation');
  }
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'BECOMING!', color: '#38bdf8' });
  state.pendingAudio.push('mutation');
  return state;
}

/** Phase 13.3: Safely extract an installed cybernetic at a Becoming Nook, reclaiming it as a wedge and syncing anatomy. */
export function performUninstallCybernetic(
  prev: TobGameState,
  cyberId: CyberneticId
): TobGameState {
  if (prev.gameOver || !isAdjacentToBecomingNook(prev)) return prev;
  if (prev.player.genotype !== 'truekin' || !hasCybernetic(prev.player, cyberId)) return prev;

  const state = cloneForMutation(prev);
  const remaining = getInstalledCybernetics(state.player).filter((id) => id !== cyberId);
  state.player.installedCybernetics = remaining;
  state.player.cybernetic = remaining[0] ?? null;

  if (cyberId === 'biodynamic_power_plant') {
    state.player.maxHp = Math.max(10, state.player.maxHp - 6);
    state.player.hp = Math.min(state.player.hp, state.player.maxHp);
    state.player.quickness = Math.max(100, state.player.quickness - 15);
  }

  const syncRes = syncActorDynamicAnatomy(state.player);
  const wedgeTpl = ITEM_TEMPLATES.find((t) => t.cyberneticId === cyberId);
  const reclaimed: TobItem = wedgeTpl
    ? createItemFromTemplate(state, wedgeTpl)
    : {
        id: `item-${state.nextId++}`,
        name: `Implant: ${CYBERNETIC_DEFS[cyberId].name}`,
        kind: 'relic',
        cyberneticId: cyberId,
        glyph: '+',
        color: '#67e8f9',
        valueDrams: 36,
        description: `True Kin cybernetic wedge. Install at a Becoming Nook [N]: ${CYBERNETIC_DEFS[cyberId].summary}`,
      };
  state.player.inventory.push(reclaimed);

  computeFov(
    state.tiles,
    state.player.x,
    state.player.y,
    getStateFovRadius(state),
    state.visible,
    state.explored
  );
  applyClairvoyanceToFov(state);

  pushLog(
    state,
    `Becoming Nook extracts ${CYBERNETIC_DEFS[cyberId].name} intact and returns the wedge to your pack (${getUsedLicensePoints(remaining)}/${state.player.licenseTier ?? 4} License).`,
    'system'
  );
  if (syncRes.returnedItems.length > 0) {
    pushLog(
      state,
      `Detached rack gear returned to pack: ${syncRes.returnedItems.map((it) => it.name).join(', ')}.`,
      'info'
    );
  }
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'EXTRACTED', color: '#94a3b8' });
  state.pendingAudio.push('mutation');
  return state;
}

export function performRedeemCreditWedge(prev: TobGameState, itemId: string): TobGameState {
  if (prev.gameOver || !isAdjacentToBecomingNook(prev)) return prev;
  const wedge = prev.player.inventory.find((i) => i.id === itemId && i.isCreditWedge);
  if (!wedge) return prev;

  const state = cloneForMutation(prev);
  state.player.inventory = state.player.inventory.filter((i) => i.id !== itemId);
  state.player.licenseTier = (state.player.licenseTier ?? 4) + 2;
  pushLog(
    state,
    `Becoming Nook accepts the Cybernetic Credit Wedge! License Tier expanded to ${state.player.licenseTier}.`,
    'mutation'
  );
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'LICENSE +2', color: '#22d3ee' });
  state.pendingAudio.push('mutation');
  return state;
}

// ============================================================================
// Phase 2.4: Built-Out Oakhaven, Architectural Vaults, Ranged AI & Stratum -5 Boss
// ============================================================================
/** Phase 24A: whether the live map is larger than the 40x25 frame towns and landmarks are drawn for. */
function isFramedMap(): boolean {
  return MAP_W !== LEGACY_MAP_W || MAP_H !== LEGACY_MAP_H;
}

/**
 * Phase 24A: where a 40x25 town or landmark frame sits on the live map: centred, or at (0, 0) on a legacy map.
 * Town residents, the pickaxe and every other spot a layout names in frame coordinates shift by this.
 */
export function getSetPieceFrame(): { ox: number; oy: number } {
  return {
    ox: Math.max(0, Math.floor((MAP_W - LEGACY_MAP_W) / 2)),
    oy: Math.max(0, Math.floor((MAP_H - LEGACY_MAP_H) / 2)),
  };
}

/**
 * Phase 24A: draws a town or landmark on a 40x25 frame exactly as before, then sets it in the middle of the
 * live map. The frame's outermost ring (its old map border) is dropped so the town opens onto the country
 * around it, every pocket is joined back to the main ground (carving wild rock, never the frame), and a
 * town's outskirts stay dry: its water is the cistern's, not free puddles.
 */
function frameLegacySetPiece(
  rng: { rngState: number },
  tiles: TileCell[],
  depth: number,
  biome: OverworldBiome,
  ctx?: ZoneGenContext
): {
  spawn: { x: number; y: number };
  stairsDown: { x: number; y: number };
  stairsUp: { x: number; y: number };
  floorCoords: Array<{ x: number; y: number }>;
} {
  const W = MAP_W;
  const H = MAP_H;
  const FW = LEGACY_MAP_W;
  const FH = LEGACY_MAP_H;
  const { ox, oy } = getSetPieceFrame();
  const sub: TileCell[] = new Array(FW * FH);
  const subFloors: Array<{ x: number; y: number }> = [];
  for (let y = 0; y < FH; y++) {
    for (let x = 0; x < FW; x++) {
      sub[y * FW + x] = { ...tiles[(y + oy) * W + (x + ox)] };
      if (sub[y * FW + x].kind === 'floor') subFloors.push({ x, y });
    }
  }
  const mid = { x: Math.floor(FW / 2), y: Math.floor(FH / 2) };
  const built = withMapDims(FW, FH, () =>
    applyArchitecturalSetPieces(rng, sub, depth, biome, mid, mid, mid, subFloors, ctx)
  );
  const inFrame = (x: number, y: number) => x > ox && y > oy && x < ox + FW - 1 && y < oy + FH - 1;
  for (let y = 1; y < FH - 1; y++) {
    for (let x = 1; x < FW - 1; x++) tiles[(y + oy) * W + (x + ox)] = sub[y * FW + x];
  }
  for (let i = 0; i < tiles.length; i++) {
    const x = i % W;
    const y = Math.floor(i / W);
    if (inFrame(x, y)) continue;
    // The country's own stairs were placed before the frame: the frame's stairs are the zone's.
    if (tiles[i].kind === 'stairs_up' || tiles[i].kind === 'stairs_down') tiles[i] = { ...tiles[i], kind: 'floor' };
    if (biome === 'settlement' && tiles[i].liquid) tiles[i] = { ...tiles[i], liquid: null };
  }

  // Join every pocket of open ground to the spawn's, cheapest through wild rock (Dijkstra, no RNG).
  const spawn = { x: built.spawn.x + ox, y: built.spawn.y + oy };
  const open = (i: number) => isZoneTileWalkable(tiles[i]) || tiles[i].kind === 'door';
  const region = new Int32Array(W * H).fill(-1);
  const flood = (start: number, id: number) => {
    const q = [start];
    region[start] = id;
    for (let k = 0; k < q.length; k++) {
      const cx = q[k] % W;
      const cy = Math.floor(q[k] / W);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx <= 0 || ny <= 0 || nx >= W - 1 || ny >= H - 1) continue;
        const ni = ny * W + nx;
        if (region[ni] === -1 && open(ni)) {
          region[ni] = id;
          q.push(ni);
        }
      }
    }
  };
  flood(spawn.y * W + spawn.x, 0);
  for (let i = 0; i < W * H; i++) {
    const x = i % W;
    const y = Math.floor(i / W);
    if (region[i] !== -1 || x <= 0 || y <= 0 || x >= W - 1 || y >= H - 1 || !open(i)) continue;
    // Shortest carve from this pocket to ground already joined. Frame cells cost far more than wild rock.
    const pocket: number[] = [];
    const pq = [i];
    const mark = new Uint8Array(W * H);
    mark[i] = 1;
    for (let k = 0; k < pq.length; k++) {
      pocket.push(pq[k]);
      const px = pq[k] % W;
      const py = Math.floor(pq[k] / W);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = px + dx;
        const ny = py + dy;
        if (nx <= 0 || ny <= 0 || nx >= W - 1 || ny >= H - 1) continue;
        const ni = ny * W + nx;
        if (!mark[ni] && region[ni] === -1 && open(ni)) {
          mark[ni] = 1;
          pq.push(ni);
        }
      }
    }
    if (pocket.every((c) => inFrame(c % W, Math.floor(c / W)))) {
      // Sealed by the layout itself (a vault behind its door): left as drawn.
      for (const c of pocket) region[c] = -2;
      continue;
    }
    const dist = new Float64Array(W * H).fill(Infinity);
    const from = new Int32Array(W * H).fill(-1);
    const frontier: number[] = [];
    for (const c of pocket) {
      dist[c] = 0;
      frontier.push(c);
    }
    let reached = -1;
    while (frontier.length > 0) {
      let best = 0;
      for (let k = 1; k < frontier.length; k++) if (dist[frontier[k]] < dist[frontier[best]]) best = k;
      const cur = frontier.splice(best, 1)[0];
      if (region[cur] === 0) {
        reached = cur;
        break;
      }
      const px = cur % W;
      const py = Math.floor(cur / W);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = px + dx;
        const ny = py + dy;
        if (nx <= 0 || ny <= 0 || nx >= W - 1 || ny >= H - 1) continue;
        const ni = ny * W + nx;
        const step = open(ni) ? 0.01 : inFrame(nx, ny) ? 60 : 1;
        if (dist[cur] + step < dist[ni]) {
          if (dist[ni] === Infinity) frontier.push(ni);
          dist[ni] = dist[cur] + step;
          from[ni] = cur;
        }
      }
    }
    for (let c = reached; c !== -1; c = from[c]) {
      if (!open(c)) tiles[c] = { kind: 'floor', liquid: null, glyphVariant: tiles[c].glyphVariant ?? 0 };
    }
    for (const c of pocket) region[c] = 0;
    flood(spawn.y * W + spawn.x, 0);
  }
  assignWallMaterials(tiles, depth, biome);

  const floorCoords: Array<{ x: number; y: number }> = [];
  for (const f of built.floorCoords) floorCoords.push({ x: f.x + ox, y: f.y + oy });
  for (let y = 2; y < H - 2; y++) {
    for (let x = 2; x < W - 2; x++) {
      if (!inFrame(x, y) && tiles[y * W + x].kind === 'floor') floorCoords.push({ x, y });
    }
  }
  return {
    spawn,
    stairsDown: { x: built.stairsDown.x + ox, y: built.stairsDown.y + oy },
    stairsUp: { x: built.stairsUp.x + ox, y: built.stairsUp.y + oy },
    floorCoords,
  };
}

function applyArchitecturalSetPieces(
  rng: { rngState: number },
  tiles: TileCell[],
  depth: number,
  biome: OverworldBiome,
  spawn: { x: number; y: number },
  stairsDown: { x: number; y: number },
  stairsUp: { x: number; y: number },
  floorCoords: Array<{ x: number; y: number }>,
  ctx?: ZoneGenContext
): {
  spawn: { x: number; y: number };
  stairsDown: { x: number; y: number };
  stairsUp: { x: number; y: number };
  floorCoords: Array<{ x: number; y: number }>;
} {
  // Phase 24A: towns and named landmarks are drawn for a 40x25 frame. On a larger map they are drawn at that
  // size and set in the middle of the wider country around them (identical layouts, just more room).
  if (depth === 0 && (biome === 'settlement' || ctx?.landmarkId) && isFramedMap()) {
    return frameLegacySetPiece(rng, tiles, depth, biome, ctx);
  }

  const cx = Math.floor(MAP_W / 2);
  const cy = Math.floor(MAP_H / 2);

  // 1. Settlements: per-settlement layout generator (Oakhaven, Salt-Well, Spindle Bazaar, Frontier)
  if (depth === 0 && biome === 'settlement') {
    const built = buildSettlementLayout({
      settlementId: ctx?.settlementId ?? 'oakhaven',
      originBiome: ctx?.originBiome,
      tiles,
      mapW: MAP_W,
      mapH: MAP_H,
      idxOf,
      nextRand: () => nextRand(rng),
    });
    // Phase 12.3: every pool the layout lays down belongs to the town.
    for (const t of tiles) {
      if (t.liquid?.kind === 'water') t.civicWater = true;
    }
    assignWallMaterials(tiles, depth, biome);
    return built;
  }

  // 1b. Named Destination Landmarks (Surface entry architecture)
  if (depth === 0 && ctx?.landmarkId) {
    const put = (
      x: number,
      y: number,
      kind: TileKind,
      feature?: TileFeature,
      material?: WallMaterial
    ) => {
      if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) return;
      tiles[idxOf(x, y)] = { kind, liquid: null, glyphVariant: (x * 7 + y * 3) % 4, feature };
      if (kind === 'wall') tiles[idxOf(x, y)].material = material ?? 'stone';
    };
    const collectAllFloors = () => {
      const out: Array<{ x: number; y: number }> = [];
      for (let y = 1; y < MAP_H - 1; y++) {
        for (let x = 1; x < MAP_W - 1; x++) {
          if (tiles[idxOf(x, y)].kind === 'floor') out.push({ x, y });
        }
      }
      return out;
    };

    if (ctx.landmarkId === 'rust_wells') {
      // Three iron-ringed bore-wells connected by slag catwalks & a scavenger gantry
      for (let y = 0; y < MAP_H; y++) {
        for (let x = 0; x < MAP_W; x++) {
          const border = x === 0 || y === 0 || x === MAP_W - 1 || y === MAP_H - 1;
          const rim =
            (x === 1 || y === 1 || x === MAP_W - 2 || y === MAP_H - 2) && nextRand(rng) < 0.55;
          put(x, y, border || rim ? 'wall' : 'floor', undefined, 'stone');
        }
      }
      for (let x = 3; x <= 34; x++) put(x, cy, 'floor', 'path');
      for (let y = 5; y <= 19; y++) put(15, y, 'floor', 'path');
      for (let y = 6; y <= 18; y++) put(28, y, 'floor', 'path');

      const wells: Array<[number, number, LiquidKind]> = [
        [15, 7, 'water'],
        [15, 17, 'oil'],
        [28, cy, 'water'],
      ];
      for (const [wx, wy, lq] of wells) {
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            const d = Math.abs(dx) + Math.abs(dy);
            if (d === 3) {
              put(wx + dx, wy + dy, 'pillar');
            } else if (d === 2 && (Math.abs(dx) === 2 || Math.abs(dy) === 2)) {
              put(wx + dx, wy + dy, 'floor', 'path');
            } else if (d === 1) {
              tiles[idxOf(wx + dx, wy + dy)] = { kind: 'floor', liquid: { kind: lq, drams: 10 }, glyphVariant: 0 };
            }
          }
        }
      }
      for (let y = 4; y <= 8; y++) {
        for (let x = 4; x <= 9; x++) {
          const edge = x === 4 || x === 9 || y === 4 || y === 8;
          put(x, y, edge ? 'wall' : 'floor', edge ? 'hut_wall' : 'hut_floor', 'chrome');
        }
      }
      put(7, 8, 'door', 'hut_door');
      put(5, 5, 'furniture', 'workbench');
      put(8, 5, 'furniture', 'shelf');
      for (let y = 9; y < cy; y++) put(7, y, 'floor', 'path');

      put(26, cy, 'floor', 'path');
      put(27, cy, 'floor', 'path');
      const newSpawn = { x: 6, y: cy };
      const newUp = { x: 4, y: cy };
      const newDown = { x: 28, y: cy };
      put(newUp.x, newUp.y, 'stairs_up');
      put(newDown.x, newDown.y, 'stairs_down');
      assignWallMaterials(tiles, depth, biome);
      return { spawn: newSpawn, stairsDown: newDown, stairsUp: newUp, floorCoords: collectAllFloors() };
    }

    if (ctx.landmarkId === 'golgotha_pit') {
      // Concentric sunken sump with four cardinal chute gates and caustic trenches
      for (let y = 0; y < MAP_H; y++) {
        for (let x = 0; x < MAP_W; x++) {
          const border = x === 0 || y === 0 || x === MAP_W - 1 || y === MAP_H - 1;
          put(x, y, border ? 'wall' : 'floor', undefined, 'stone');
        }
      }
      for (let y = 5; y <= 19; y++) {
        for (let x = 8; x <= 32; x++) {
          const edge = x === 8 || x === 32 || y === 5 || y === 19;
          if (!edge) continue;
          const gate =
            (x === cx && (y === 5 || y === 19)) ||
            (y === cy && (x === 8 || x === 32));
          put(x, y, gate ? 'door' : 'wall', undefined, 'stone');
        }
      }
      for (let y = 8; y <= 16; y++) {
        for (let x = 13; x <= 27; x++) {
          const onRing = x === 13 || x === 27 || y === 8 || y === 16;
          if (!onRing) continue;
          if (x === cx || y === cy) {
            put(x, y, 'floor', 'path');
          } else {
            tiles[idxOf(x, y)] = {
              kind: 'floor',
              liquid: { kind: (x + y) % 2 === 0 ? 'acid' : 'oil', drams: 8 },
              glyphVariant: 0,
            };
          }
        }
      }
      for (const [px, py] of [[15, 10], [25, 10], [15, 14], [25, 14], [10, 7], [30, 7], [10, 17], [30, 17]] as Array<[number, number]>) {
        put(px, py, 'pillar');
      }
      for (let y = 2; y <= 22; y++) {
        if (y !== 5 && y !== 19) put(cx, y, 'floor', 'path');
      }
      for (let x = 4; x <= 36; x++) {
        if (x !== 8 && x !== 32) put(x, cy, 'floor', 'path');
      }

      const newSpawn = { x: cx, y: 3 };
      const newUp = { x: cx, y: 2 };
      const newDown = { x: cx, y: cy };
      put(newUp.x, newUp.y, 'stairs_up');
      put(newDown.x, newDown.y, 'stairs_down');
      assignWallMaterials(tiles, depth, biome);
      return { spawn: newSpawn, stairsDown: newDown, stairsUp: newUp, floorCoords: collectAllFloors() };
    }

    if (ctx.landmarkId === 'deep_sump') {
      // Act III: the Deep Sump's collar (tobSump.SUMP_LAYOUT), the audit camp before it, wet ground all round.
      const L = SUMP_LAYOUT;
      for (let y = 0; y < MAP_H; y++) {
        for (let x = 0; x < MAP_W; x++) {
          const border = x === 0 || y === 0 || x === MAP_W - 1 || y === MAP_H - 1;
          put(x, y, border ? 'wall' : 'floor', undefined, 'stone');
        }
      }
      const pool = (x: number, y: number, kind: LiquidKind, drams: number) => {
        tiles[idxOf(x, y)] = { kind: 'floor', liquid: { kind, drams }, glyphVariant: (x * 7 + y * 3) % 4 };
      };
      for (const [x, y] of [[5, 4], [6, 4], [5, 5], [8, 19], [9, 19], [9, 20], [29, 21], [30, 21], [31, 20], [17, 3], [18, 3]] as Array<[number, number]>) {
        pool(x, y, 'brackish_water', 6);
      }
      const c = L.collar;
      for (let y = c.y0; y <= c.y1; y++) {
        for (let x = c.x0; x <= c.x1; x++) {
          // The west wall is two thick: the throat runs through both.
          const wall = x <= c.x0 + 1 || x === c.x1 || y === c.y0 || y === c.y1;
          put(x, y, wall ? 'wall' : 'floor', undefined, 'chrome');
        }
      }
      for (const [x, y] of [[25, 8], [25, 16], [34, 8], [34, 16], [27, 15]] as Array<[number, number]>) pool(x, y, 'brackish_water', 5);
      const g = L.gateRoom;
      for (let y = g.y0; y <= g.y1; y++) {
        for (let x = g.x0; x <= g.x1; x++) {
          const wall = x === g.x0 || x === g.x1 || y === g.y0 || y === g.y1;
          put(x, y, wall ? 'wall' : 'floor', undefined, 'stone');
        }
      }
      for (const f of L.flotsam) put(f.x, f.y, 'floor', 'flotsam');
      put(L.plug.x, L.plug.y, 'furniture', 'bio_plug');
      put(L.leaseStone.x, L.leaseStone.y, 'furniture', 'lease_stone');
      put(L.gate.x, L.gate.y, 'furniture', 'pressure_gate');
      // The audit camp: a folding desk, a survey bench, a stake.
      put(12, 13, 'furniture', 'table');
      put(16, 10, 'furniture', 'workbench');
      put(17, 14, 'furniture', 'standing_stone');
      put(L.up.x, L.up.y, 'stairs_up');
      put(L.shaft.x, L.shaft.y, 'stairs_down');
      assignWallMaterials(tiles, depth, biome);
      // The collar is Sultanate chrome; the shaft room and its gate frame are plain stone (dig or melt round it).
      for (let y = c.y0; y <= c.y1; y++) {
        for (let x = c.x0; x <= c.x1; x++) {
          const t = tiles[idxOf(x, y)];
          if (t.kind !== 'wall') continue;
          const inGateRoom = x >= g.x0 && x <= g.x1 && y >= g.y0 && y <= g.y1;
          t.material = inGateRoom && x !== c.x1 ? 'stone' : 'chrome';
        }
      }
      return { spawn: { ...L.spawn }, stairsDown: { ...L.shaft }, stairsUp: { ...L.up }, floorCoords: collectAllFloors() };
    }

    if (ctx.landmarkId === 'spindle_spire') {
      // Mirrored chrome colonnade leading to an octagonal pre-collapse Spire Plinth
      for (let y = 0; y < MAP_H; y++) {
        for (let x = 0; x < MAP_W; x++) {
          const border = x === 0 || y === 0 || x === MAP_W - 1 || y === MAP_H - 1;
          const mountainFlank = (x <= 5 || x >= MAP_W - 6) && y <= 14;
          put(x, y, border || mountainFlank ? 'wall' : 'floor', undefined, mountainFlank ? 'stone' : 'chrome');
        }
      }
      for (let y = 6; y <= MAP_H - 2; y++) {
        put(cx - 1, y, 'floor', 'path');
        put(cx, y, 'floor', 'path');
        put(cx + 1, y, 'floor', 'path');
      }
      for (const py of [12, 15, 18, 21]) {
        put(cx - 4, py, 'pillar');
        put(cx + 4, py, 'pillar');
        put(cx - 2, py, 'furniture', 'torch');
        put(cx + 2, py, 'furniture', 'torch');
      }
      for (let y = 3; y <= 11; y++) {
        for (let x = 13; x <= 27; x++) {
          const cornerCut =
            (x <= 14 || x >= 26) && (y <= 4 || y >= 10);
          if (cornerCut) continue;
          const edge =
            x === 13 || x === 27 || y === 3 || y === 11 ||
            ((x === 15 || x === 25) && (y === 4 || y === 10));
          const southEntry = y === 11 && Math.abs(x - cx) <= 1;
          const sideVault = y === 7 && (x === 13 || x === 27);
          if (sideVault) {
            tiles[idxOf(x, y)] = {
              kind: 'vault_door',
              material: 'chrome',
              wallHp: 28,
              maxWallHp: 28,
              liquid: null,
              glyphVariant: 0,
            };
          } else {
            put(x, y, edge && !southEntry ? 'wall' : 'floor', undefined, 'chrome');
          }
        }
      }
      for (const [px, py] of [[16, 6], [24, 6], [16, 9], [24, 9]] as Array<[number, number]>) {
        put(px, py, 'pillar');
      }
      tiles[idxOf(cx, 5)].isBecomingNook = true;

      const newSpawn = { x: cx, y: 20 };
      const newUp = { x: cx, y: MAP_H - 2 };
      const newDown = { x: cx, y: 7 };
      put(newUp.x, newUp.y, 'stairs_up');
      put(newDown.x, newDown.y, 'stairs_down');
      assignWallMaterials(tiles, depth, biome);
      return { spawn: newSpawn, stairsDown: newDown, stairsUp: newUp, floorCoords: collectAllFloors() };
    }
  }

  // 1c. Sultan Historic Site surface reliquary dais (distinct domain-themed temple court)
  if (depth === 0 && ctx?.historicDomain && !ctx.landmarkId && biome !== 'settlement') {
    const wallMat: WallMaterial =
      ctx.historicDomain === 'chrome'
        ? 'chrome'
        : ctx.historicDomain === 'salt' || ctx.historicDomain === 'frost'
          ? 'salt'
          : 'stone';
    const x1 = cx - 6;
    const x2 = cx + 6;
    const y1 = cy - 4;
    const y2 = cy + 4;
    for (let y = y1; y <= y2; y++) {
      for (let x = x1; x <= x2; x++) {
        const edge = x === x1 || x === x2 || y === y1 || y === y2;
        const gate =
          (x === cx && (y === y1 || y === y2)) ||
          (y === cy && (x === x1 || x === x2));
        tiles[idxOf(x, y)] = {
          kind: edge && !gate ? 'wall' : 'floor',
          material: edge && !gate ? wallMat : undefined,
          liquid: null,
          glyphVariant: (x * 5 + y * 3) % 4,
          feature: !edge ? 'path' : undefined,
        };
      }
    }
    for (const [px, py] of [[x1 + 2, y1 + 2], [x2 - 2, y1 + 2], [x1 + 2, y2 - 2], [x2 - 2, y2 - 2]] as Array<[number, number]>) {
      tiles[idxOf(px, py)] = { kind: 'furniture', liquid: null, glyphVariant: 0, feature: 'standing_stone' };
    }
    tiles[idxOf(cx, y1 + 1)] = {
      kind: 'shrine',
      liquid: null,
      glyphVariant: 0,
      shrineSultanIdx: ctx.historicSultanIdx ?? 0,
      shrineInspected: false,
    };
    let curX = spawn.x;
    let curY = spawn.y;
    while (curX !== cx) {
      if (tiles[idxOf(curX, curY)].kind !== 'stairs_up') {
        tiles[idxOf(curX, curY)] = { kind: 'floor', liquid: null, glyphVariant: 0, feature: 'path' };
      }
      curX += curX < cx ? 1 : -1;
    }
    while (curY !== cy) {
      if (tiles[idxOf(curX, curY)].kind !== 'stairs_up') {
        tiles[idxOf(curX, curY)] = { kind: 'floor', liquid: null, glyphVariant: 0, feature: 'path' };
      }
      curY += curY < cy ? 1 : -1;
    }
    if (tiles[idxOf(stairsDown.x, stairsDown.y)].kind === 'stairs_down') {
      tiles[idxOf(stairsDown.x, stairsDown.y)].kind = 'floor';
    }
    const newDown = { x: cx, y: cy + 1 };
    tiles[idxOf(newDown.x, newDown.y)] = { kind: 'stairs_down', liquid: null, glyphVariant: 0 };

    assignWallMaterials(tiles, depth, biome);
    const rebuilt: Array<{ x: number; y: number }> = [];
    for (let y = 1; y < MAP_H - 1; y++) {
      for (let x = 1; x < MAP_W - 1; x++) {
        if (tiles[idxOf(x, y)].kind === 'floor') rebuilt.push({ x, y });
      }
    }
    return { spawn, stairsDown: newDown, stairsUp, floorCoords: rebuilt };
  }

  // Act III: the strata under the Deep Sump are drawn from fixed plans (tobSump).
  if (depth >= 1 && ctx?.landmarkId === 'deep_sump' && SUMP_STRATA[depth] && MAP_W === SUMP_PLAN_W && MAP_H === SUMP_PLAN_H) {
    return buildSumpStratum(tiles, depth, biome, SUMP_STRATA[depth]);
  }

  // 2. Stratum -5: Grand Sultan Sanctum Boss Vault
  if (depth === 5) {
    const x1 = cx - 7;
    const x2 = cx + 7;
    const y1 = cy - 4;
    const y2 = cy + 4;
    for (let y = y1; y <= y2; y++) {
      for (let x = x1; x <= x2; x++) {
        const edge = x === x1 || x === x2 || y === y1 || y === y2;
        const door = (x === x1 || x === x2) && Math.abs(y - cy) <= 1;
        tiles[idxOf(x, y)] = {
          kind: edge && !door ? 'wall' : 'floor',
          liquid: null,
          glyphVariant: 0,
        };
      }
    }
    // Carve clear approach corridors from both doors
    for (let x = Math.max(2, x1 - 5); x <= Math.min(MAP_W - 3, x2 + 5); x++) {
      if (x < x1 || x > x2) {
        tiles[idxOf(x, cy)].kind = 'floor';
        tiles[idxOf(x, cy)].liquid = null;
      }
    }
    // Four Sanctum pillars + flanking flame braziers + shrine behind throne
    for (const [px, py] of [
      [cx - 4, cy - 2],
      [cx + 4, cy - 2],
      [cx - 4, cy + 2],
      [cx + 4, cy + 2],
    ]) {
      tiles[idxOf(px, py)].kind = 'pillar';
    }
    tiles[idxOf(cx, y1 + 1)].kind = 'shrine';
    tiles[idxOf(cx - 2, cy - 2)].fireTurns = 99;
    tiles[idxOf(cx + 2, cy - 2)].fireTurns = 99;
    // The vault is carved over whatever lay there: put back a stair it covered (a pilgrim who arrived on
    // the vault's door had no way back up, and a lost down-stair cut off the sixth stratum).
    for (const [at, kind] of [
      [stairsUp, 'stairs_up'],
      [stairsDown, 'stairs_down'],
    ] as const) {
      if (at && tiles[idxOf(at.x, at.y)].kind !== kind) tiles[idxOf(at.x, at.y)] = { kind, liquid: null, glyphVariant: 0 };
    }
    assignWallMaterials(tiles, depth, biome);

    const rebuilt: Array<{ x: number; y: number }> = [];
    for (let y = 1; y < MAP_H - 1; y++) {
      for (let x = 1; x < MAP_W - 1; x++) {
        if (tiles[idxOf(x, y)].kind === 'floor') rebuilt.push({ x, y });
      }
    }
    return { spawn, stairsDown, stairsUp, floorCoords: rebuilt };
  }

  // 3. Subterranean Set-Piece Chamber (Strata 1-4)
  if (depth >= 1) {
    const vw = 9;
    const vh = 7;
    const vx = Math.max(3, Math.min(MAP_W - vw - 4, cx - 4 + randInt(rng, -5, 5)));
    const vy = Math.max(3, Math.min(MAP_H - vh - 4, cy - 3 + randInt(rng, -3, 3)));
    const avoidSpawn = Math.hypot(vx + 4 - spawn.x, vy + 3 - spawn.y) > 5;
    if (avoidSpawn) {
      for (let y = vy; y < vy + vh; y++) {
        for (let x = vx; x < vx + vw; x++) {
          if (x === stairsDown.x && y === stairsDown.y) continue;
          if (x === stairsUp.x && y === stairsUp.y) continue;
          const edge = x === vx || x === vx + vw - 1 || y === vy || y === vy + vh - 1;
          const door = (x === vx + 4 && (y === vy || y === vy + vh - 1)) || (y === vy + 3 && (x === vx || x === vx + vw - 1));
          tiles[idxOf(x, y)] = {
            kind: edge ? (door ? 'door' : 'wall') : 'floor',
            liquid: null,
            glyphVariant: 1,
          };
        }
      }
      tiles[idxOf(vx + 2, vy + 2)].kind = 'pillar';
      tiles[idxOf(vx + vw - 3, vy + 2)].kind = 'pillar';
      tiles[idxOf(vx + 2, vy + vh - 3)].kind = 'pillar';
      tiles[idxOf(vx + vw - 3, vy + vh - 3)].kind = 'pillar';

      if (biome === 'fungal_marshes' || depth === 2) {
        tiles[idxOf(vx + 4, vy + 3)].liquid = { kind: 'acid', drams: 8 };
      } else if (depth >= 3) {
        tiles[idxOf(vx + 4, vy + 3)].isBecomingNook = true;
      } else {
        tiles[idxOf(vx + 4, vy + 3)].liquid = { kind: 'oil', drams: 10 };
        tiles[idxOf(vx + 4, vy + 3)].fireTurns = 12;
      }

      // Carve a sealed 3x3 Chrome Cache pocket with a vault_door for diggers/phasers
      const cacheX = vx > cx ? 4 : MAP_W - 8;
      const cacheY = vy > cy ? 4 : MAP_H - 8;
      const farEnough =
        Math.hypot(cacheX + 1 - spawn.x, cacheY + 1 - spawn.y) > 4 &&
        Math.hypot(cacheX + 1 - stairsDown.x, cacheY + 1 - stairsDown.y) > 3;
      if (farEnough) {
        const doorSideX = cacheX < cx ? cacheX + 2 : cacheX;
        for (let y = cacheY; y < cacheY + 3; y++) {
          for (let x = cacheX; x < cacheX + 3; x++) {
            const isCenter = x === cacheX + 1 && y === cacheY + 1;
            const isVaultDoor = x === doorSideX && y === cacheY + 1;
            tiles[idxOf(x, y)] = {
              kind: isCenter ? 'floor' : isVaultDoor ? 'vault_door' : 'wall',
              material: 'chrome',
              wallHp: isCenter ? undefined : isVaultDoor ? 28 : 48,
              maxWallHp: isCenter ? undefined : isVaultDoor ? 28 : 48,
              isHiddenCache: isCenter,
              liquid: null,
              glyphVariant: 0,
            };
          }
        }
        // Ensure walkable approach outside the vault_door
        const outerX = doorSideX + (cacheX < cx ? 1 : -1);
        if (outerX > 1 && outerX < MAP_W - 2) {
          tiles[idxOf(outerX, cacheY + 1)] = {
            kind: 'floor',
            liquid: null,
            glyphVariant: 0,
          };
        }
      }

      assignWallMaterials(tiles, depth, biome);
      const rebuilt: Array<{ x: number; y: number }> = [];
      for (let y = 1; y < MAP_H - 1; y++) {
        for (let x = 1; x < MAP_W - 1; x++) {
          if (tiles[idxOf(x, y)].kind === 'floor' && !tiles[idxOf(x, y)].isHiddenCache) {
            rebuilt.push({ x, y });
          }
        }
      }
      return { spawn, stairsDown, stairsUp, floorCoords: rebuilt };
    }
  }

  assignWallMaterials(tiles, depth, biome);
  return { spawn, stairsDown, stairsUp, floorCoords };
}

/**
 * Ranged fair play: NPC sight is a Bresenham line while the pilgrim's is a round shadowcast, so the two
 * can disagree. A shooter may only fire on the pilgrim from a tile the pilgrim's own eyes can reach.
 * Recomputed from the live position, because `state.visible` is still last turn's while NPCs act.
 */
function hasFairShot(state: TobGameState, shooter: TobActor, target: TobActor): boolean {
  if (!target.isPlayer) return true;
  const seen = new Uint8Array(MAP_W * MAP_H);
  computeFov(state.tiles, target.x, target.y, getStateFovRadius(state), seen, new Uint8Array(MAP_W * MAP_H));
  return seen[idxOf(shooter.x, shooter.y)] === 1;
}

// ============================================================================
// Phase 16: Line of fire, one rule for every shooter
// ============================================================================
export interface ShotCheck {
  /** Tiles crossed after the shooter's own, ending on the target or on whatever is in the way. */
  path: GridPoint[];
  /** 'foe': an enemy of the shooter stands in the line and takes the shot. 'friend' and 'wall' spoil it. */
  verdict: 'clear' | 'wall' | 'friend' | 'foe';
  blocker?: TobActor;
  /** What is in the way, for messages: "a wall", "Warden Ysolde". Empty when clear. */
  what: string;
}

const SHOT_WALL_NAMES: Partial<Record<TileKind, string>> = {
  door: 'a shut door',
  pillar: 'a pillar',
  vault_door: 'a vault door',
};

/**
 * Traces a shot over the live map. Bolts stop at walls, force walls and bodies; a beam of light passes through
 * force walls; a lobbed throw clears bodies but not walls. Symmetric: whoever can shoot you, you can shoot back.
 */
export function checkShot(
  state: TobGameState,
  shooter: TobActor,
  tx: number,
  ty: number,
  style: ShotStyle = 'bolt'
): ShotCheck {
  bindStateMap(state);
  const bodies = new Map<number, TobActor>();
  if (style !== 'lob') {
    for (const a of [state.player, ...state.enemies]) {
      if (a.id !== shooter.id && a.hp > 0 && !isOutOfPhaseWith(a, shooter)) bodies.set(idxOf(a.x, a.y), a);
    }
  }
  const { path, stop } = traceShot(shooter.x, shooter.y, tx, ty, (x, y) => {
    if (!inBounds(x, y)) return 'wall';
    const t = state.tiles[idxOf(x, y)];
    if (isOpaqueTile(t.kind) || (style !== 'beam' && (t.forceWallTurns ?? 0) > 0)) return 'wall';
    return bodies.has(idxOf(x, y)) ? 'body' : null;
  });
  if (!stop) return { path, verdict: 'clear', what: '' };
  const end = path[path.length - 1];
  if (stop === 'wall') {
    const t = inBounds(end.x, end.y) ? state.tiles[idxOf(end.x, end.y)] : null;
    return { path, verdict: 'wall', what: t && !isOpaqueTile(t.kind) ? 'a force wall' : (t && SHOT_WALL_NAMES[t.kind]) || 'a wall' };
  }
  const blocker = bodies.get(idxOf(end.x, end.y))!;
  const foe = shooter.isPlayer
    ? isHostileToPlayer(state, blocker)
    : areActorsHostile(shooter, blocker, buildEffectiveFactionRep(state.factionRep, state.player, state.sultans));
  return { path, verdict: foe ? 'foe' : 'friend', blocker, what: blocker.isPlayer ? 'you' : blocker.name };
}

/** The visible hostile an aiming cursor should start on: a clear shot first, then the nearest. */
export function getAimCandidate(state: TobGameState, style?: ShotStyle): TobActor | undefined {
  const p = state.player;
  return state.enemies
    .filter((e) => e.hp > 0 && state.visible[idxOf(e.x, e.y)] === 1 && isHostileToPlayer(state, e))
    .map((e) => ({
      e,
      spoiled: style && checkShot(state, p, e.x, e.y, style).verdict !== 'clear' ? 1 : 0,
      d: Math.max(Math.abs(e.x - p.x), Math.abs(e.y - p.y)),
    }))
    .sort((a, b) => a.spoiled - b.spoiled || a.d - b.d)[0]?.e;
}

function noteShot(state: TobGameState, from: GridPoint, to: GridPoint, style: ShotStyle, color: string): void {
  state.recentShots = [...(state.recentShots ?? []), { x0: from.x, y0: from.y, x1: to.x, y1: to.y, style, color }];
}

/** An NPC looses a bolt only when the pilgrim could see it coming and nothing at all stands between. */
function hasClearShot(state: TobGameState, shooter: TobActor, target: TobActor): boolean {
  return checkShot(state, shooter, target.x, target.y).verdict === 'clear' && hasFairShot(state, shooter, target);
}

function fireEnemyBolt(
  state: TobGameState,
  attacker: TobActor,
  defender: TobActor,
  boltName: string,
  diceCount: number,
  diceSides: number,
  dmgBonus: number,
  isThermal: boolean
): void {
  const isPlayerInvolved =
    attacker.isPlayer || defender.isPlayer || Boolean(attacker.isFollower) || Boolean(defender.isFollower);
  const isObserved =
    isPlayerInvolved ||
    state.visible[idxOf(attacker.x, attacker.y)] === 1 ||
    state.visible[idxOf(defender.x, defender.y)] === 1;

  if (isObserved) {
    state.pendingAudio.push('fire');
    noteShot(state, attacker, defender, 'bolt', isThermal ? '#f87171' : '#fbbf24');
  }
  if (isOutOfPhaseWith(defender, attacker)) {
    if (isObserved) {
      pushLog(
        state,
        `The ${attacker.name}'s ${boltName} passes through ${defender.isPlayer ? 'your' : `the ${defender.name}'s`} phase-shifted body.`,
        'mutation'
      );
      state.recentPopups.push({ x: defender.x, y: defender.y, text: 'OUT OF PHASE', color: '#c084fc' });
    }
    return;
  }
  if (defender.isPlayer && (defender.forceBubbleTurns ?? 0) > 0) {
    pushLog(state, `Your Force Bubble vaporizes the ${attacker.name}'s ${boltName}!`, 'mutation');
    state.recentPopups.push({ x: defender.x, y: defender.y, text: 'BUBBLE', color: '#22d3ee' });
    return;
  }

  const targetDV = getActorDV(defender);
  const roll = randInt(state, 1, 20) + attrMod(getActorEffectiveAgi(attacker)) + 2;
  if (roll < targetDV) {
    if (isObserved) {
      pushLog(state, `The ${attacker.name}'s ${boltName} streaks past ${defender.isPlayer ? 'you' : `the ${defender.name}`}!`, 'info');
      state.recentPopups.push({ x: defender.x, y: defender.y, text: 'DODGE', color: '#94a3b8' });
    }
    return;
  }

  let dmg = dmgBonus;
  for (let i = 0; i < diceCount; i++) dmg += randInt(state, 1, diceSides);
  dmg = Math.max(1, dmg - Math.floor(getActorAV(defender) / 3));
  defender.hp -= dmg;
  defender.hitFlash = 1;
  if (isThermal) {
    defender.temp = (defender.temp ?? 25) + 25;
    if (defender.isPlayer) triggerCustomMealEffect(state, 'on_fire_damage');
  }
  if (isObserved) {
    pushLog(
      state,
      `The ${attacker.name} blasts ${defender.isPlayer ? 'you' : `the ${defender.name}`} with a ${boltName} for ${dmg} damage!`,
      defender.isPlayer ? 'damage' : 'combat'
    );
    state.recentPopups.push({ x: defender.x, y: defender.y, text: `-${dmg}${isThermal ? ' LASE' : ''}`, color: '#38bdf8' });
    if (isPlayerInvolved) state.pendingAudio.push(defender.isPlayer ? 'hurt' : 'hit');
  }
  if (defender.isPlayer && defender.hp <= 0) {
    killPlayer(state, `${isThermal ? 'Incinerated' : 'Struck down'} by ${/^The |['’]s /.test(attacker.name) ? '' : 'a '}${attacker.name} in ${state.zoneName}`);
  } else if (!defender.isPlayer && defender.hp <= 0) {
    handleEnemyDeath(state, defender, attacker);
  }
}

function spawnSultanVaultBoss(
  state: TobGameState,
  floorCoords: Array<{ x: number; y: number }>,
  occupied: Set<number>
): void {
  const cx = Math.floor(MAP_W / 2);
  const cy = Math.floor(MAP_H / 2);
  const spot =
    floorCoords
      .filter((p) => !occupied.has(idxOf(p.x, p.y)) && Math.hypot(p.x - state.player.x, p.y - state.player.y) >= 4)
      .sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy))[0] || { x: cx, y: cy };

  occupied.add(idxOf(spot.x, spot.y));
  const sultanName = state.sultans[0]?.name || 'the Chrome Sultan';
  const boss: TobActor = {
    id: `boss-${state.nextId++}`,
    name: `${sultanName}'s Chrome Cherub`,
    isPlayer: false,
    isFollower: false,
    isBoss: true,
    bossId: 'cherub',
    aiRole: 'boss',
    rangedRange: 7,
    specialCooldown: 1,
    faction: 'zealots',
    mutations: [],
    cybernetic: null,
    abilities: [],
    bodyParts: buildBodyParts(false),
    x: spot.x,
    y: spot.y,
    hp: 195,
    maxHp: 195,
    attrs: { str: 24, agi: 20, tou: 24, int: 18, wil: 20, ego: 20 },
    baseAV: 11,
    baseDV: 8,
    quickness: 110,
    energy: 0,
    level: 6,
    xp: 0,
    xpReward: 450,
    glyph: 'C',
    color: '#fde047',
    spriteSlug: 'cherub',
    naturalWeapon: {
      name: 'sultanic halberd',
      diceCount: 2,
      diceSides: 8,
      // Trimmed from PV 13/17 (37 a turn on average, 113 at worst, against AV 3): the burst now comes
      // from the telegraphed Gilded Reaping, which a pilgrim can see coming and step out of.
      basePV: 9,
      maxPV: 12,
    },
    inventory: [],
    waterDrams: 0,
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
  state.enemies.push(boss);
  pushLog(
    state,
    `A harmonic chime shakes the vault — ${boss.name} awakens inside the Stratum -5 Sanctum!`,
    'crit'
  );
}

export function performDismissVictory(prev: TobGameState): TobGameState {
  // The Ascension ends the run: there is no Tob left to delve.
  if (!prev.victory || prev.pylonEnding === 'ascend') return prev;
  const state = cloneForMutation(prev);
  state.victoryDismissed = true;
  pushLog(state, 'You choose to remain in the deep strata. The cavern remembers your triumph.', 'system');
  return state;
}

export function performDismissPylonPrompt(prev: TobGameState): TobGameState {
  if (!prev.pylonPromptOpen) return prev;
  const state = cloneForMutation(prev);
  state.pylonPromptOpen = false;
  return state;
}

/**
 * What the Ascension Pylon still lacks before it will answer at all. Every ending (weir, ascend, flood) needs
 * Act II at its PYLON step with both parts in hand and the Fourth Name known: before that, the lattice is deaf.
 */
export function getPylonMissing(state: TobGameState): string[] {
  const act2 = state.quests?.find((q) => q.kind === 'act2' && !q.completed);
  const has = (id: string) => state.player.inventory.some((i) => i.id === id);
  const missing: string[] = [];
  if (!act2) missing.push('the word of the souring tide (Act II)');
  if (!has('act2-regulator')) missing.push('the Chrome-Lined Regulator');
  if (!has('act2-filter-heart')) missing.push('the Mycelial Filter-Heart');
  if (!state.fourthNameKnown || (act2 && act2.progress < ACT2_STEP.PYLON)) missing.push('the Fourth Name');
  return missing;
}

export const PYLON_DEAF_LINE = 'The lattice is deaf. Without the Fourth Name and the missing hardware, the Pylon answers nothing you could ask of it.';

/** What the Ascension's epitaph is written from. */
export function getEpitaphInput(state: TobGameState): EpitaphInput {
  const p = state.player;
  const sultanName = (i: number | undefined) => (typeof i === 'number' ? state.sultans?.[i]?.name : undefined);
  return {
    name: p.name,
    level: p.level,
    turn: state.turn,
    mutations: p.mutations.map((m) => MUTATION_DEFS[m]?.name ?? m),
    cybernetics: (p.installedCybernetics ?? []).map((c) => CYBERNETIC_DEFS[c]?.name ?? c),
    chartedSultans: state.overworld
      .filter((t) => isSiteCharted(t))
      .map((t) => sultanName(t.historicSiteSultanIdx))
      .filter((n): n is string => Boolean(n)),
    namesSpoken: state.sultanNames?.length ?? 0,
    fourthNamePath: state.fourthNamePath ?? null,
    cherubBroken: Boolean(state.cherubBroken),
  };
}

/** Resolve the Ascension Pylon choice: re-key Tob's weir, ascend, or shatter the counterweight. */
export function performResolvePylon(prev: TobGameState, choice: PylonEnding): TobGameState {
  if (prev.gameOver) return prev;
  const state = cloneForMutation(prev);
  const missing = getPylonMissing(state);
  if (missing.length > 0) {
    pushLog(state, `${PYLON_DEAF_LINE} (Missing: ${missing.join(', ')}.)`, 'info');
    return state;
  }
  // The Pylon offers the Fugitive the breach and nothing else, and offers it to no one else.
  if ((choice === 'breach') !== Boolean(state.fugitive)) return prev;

  // Every ending spends the hardware: fitted into the weir, burned to ride the beam, or lost in the breach.
  const consumed = new Set(['act2-regulator', 'act2-filter-heart', 'act2-fourth-slate']);
  state.player.inventory = state.player.inventory.filter((i) => !consumed.has(i.id));
  state.pylonPromptOpen = false;
  state.pylonEnding = choice;
  state.victory = true;
  state.victoryDismissed = false;
  if (choice === 'weir') {
    state.victorySummary =
      'You fit the Chrome-Lined Regulator and Mycelial Filter-Heart into the Spindle Pylon and spoke the Fourth Name. Sweet, clear water rises in every cistern across Tob.';
    state.factionRep.zealots = Math.max(0, state.factionRep.zealots ?? 0);
    // Act III: re-keying the weir countersigned the lease. The Sump will call to collect.
    if (!state.sump) state.sump = { chimeAt: state.turn + SUMP_CHIME_TURNS };
    pushLog(state, 'THE WEIR HOLDS! Sweet water surges back up the Spindle shaft!', 'crit');
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'WEIR RESTORED!', color: '#4ade80' });
  } else if (choice === 'breach') {
    state.victorySummary = BREACH_SUMMARY;
    // Act III at once: the Pylon itself reads the notice.
    state.sump = { ...(state.sump ?? {}), chimeAt: state.turn };
    pushLog(state, BREACH_SUMMARY, 'crit');
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'BREACH', color: '#a78bfa' });
  } else if (choice === 'ascend') {
    state.victorySummary = buildAscensionEpitaph(getEpitaphInput(state));
    pushLog(state, 'ASCENSION! The Spindle Pylon locks onto your signal and lifts you into the upper firmament!', 'crit');
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'ASCENDED!', color: '#fde047' });
  } else {
    state.victorySummary = `You shattered the Fourth Sultan’s counterweight on Stratum -${state.depth}, drowning the old chrome order in a wild, rising deep flood.`;
    // Act III: the tide went down as well as up, and broke the lock on the Sump.
    if (!state.sump) state.sump = { chimeAt: state.turn + SUMP_CHIME_TURNS };
    pushLog(state, 'THE DEEP FLOOD! The Pylon fractures, unleashing the untamed abyssal tide!', 'crit');
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'COUNTERWEIGHT SHATTERED!', color: '#38bdf8' });
  }
  state.quests = state.quests.map((q) =>
    q.kind === 'act2' && !q.completed ? completeQuest(state, { ...q, progress: ACT2_STEP.DONE, ...(choice === 'breach' ? { rewardRep: 0 } : {}) }) : q
  );
  if (choice === 'breach') advanceAct3(state);
  settleLevelUps(state);
  state.pendingAudio.push('mutation');
  return state;
}

// ============================================================================
// Phase 2.5: Mid-Run Mutations, Tinker Bench Crafting & Named NPC Services
// ============================================================================
export function performUpgradeOrLearnMutation(prev: TobGameState, mutId: MutationId): TobGameState {
  if (prev.gameOver || prev.player.genotype !== 'mutant') return prev;
  const def = MUTATION_DEFS[mutId];
  if (!def) return prev;

  const owned = prev.player.mutations.includes(mutId);
  if (!owned && prev.player.morphotype === 'chimera' && def.category !== 'physical') {
    const s = cloneForMutation(prev);
    pushLog(s, 'Chimeras can only manifest physical mutations.', 'info');
    return s;
  }
  if (!owned && prev.player.morphotype === 'esper' && def.category !== 'mental') {
    const s = cloneForMutation(prev);
    pushLog(s, 'Espers can only manifest mental mutations.', 'info');
    return s;
  }
  // Base rank, not effective: the effective one already contains Ego, and storing it back here
  // would count Ego twice and let a high-Ego esper skip straight to the cap.
  const currentRank = getBaseMutationRank(prev.player, mutId);
  if (owned && currentRank >= 5) {
    const s = cloneForMutation(prev);
    pushLog(s, `${def.name} is already at maximum Rank 5.`, 'info');
    return s;
  }

  const cost = owned ? 1 : 2;
  const mp = prev.player.mutationPoints ?? 0;
  if (mp < cost) {
    const s = cloneForMutation(prev);
    pushLog(s, `Need ${cost} Mutation Point${cost > 1 ? 's' : ''} to ${owned ? 'rank up' : 'manifest'} ${def.name}.`, 'info');
    return s;
  }

  const state = cloneForMutation(prev);
  state.player.mutationPoints = mp - cost;
  state.player.mutationRanks = { ...(state.player.mutationRanks ?? {}) };

  if (owned) {
    const nextRank = currentRank + 1;
    state.player.mutationRanks[mutId] = nextRank;
    if (mutId === 'light_manipulation') {
      const ab = state.player.abilities.find((a) => a.id === 'light_manipulation');
      if (ab) {
        ab.maxCharges = 4 + (nextRank - 1);
        ab.charges = ab.maxCharges;
      }
    }
    if (mutId === 'electrical_generation') syncElectricalPool(state.player, true);
    pushLog(state, `Your ${def.name} intensifies to Rank ${nextRank}!`, 'mutation');
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: `${def.name.toUpperCase()} R${nextRank}`, color: '#d8b4fe' });
  } else {
    state.player.mutations = [...state.player.mutations, mutId];
    state.player.mutationRanks[mutId] = 1;
    if (mutId === 'mule_spine') {
      state.player.maxHp += 4;
      state.player.hp += 4;
    }
    syncActorDynamicAnatomy(state.player);
    if (def.active && !state.player.abilities.some((a) => a.id === mutId)) {
      state.player.abilities.push({
        id: mutId,
        cooldownLeft: 0,
        charges: def.maxCharges ?? 0,
        maxCharges: def.maxCharges ?? 0,
        rechargeCounter: 0,
      });
    }
    if (state.player.morphotype === 'chimera') {
      const limbLabel = sproutChimeraLimb(state);
      pushLog(state, `Chimeric growth! You sprout an extra ${limbLabel} alongside ${def.name}!`, 'mutation');
    } else {
      pushLog(state, `Your genome erupts — manifested ${def.name} (Rank 1)!`, 'mutation');
    }
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: `MUTATED: ${def.name.toUpperCase()}`, color: '#e879f9' });
  }

  state.pendingAudio.push('mutation');
  return state;
}

export function performCraftTinkerItem(prev: TobGameState, recipeId: TinkerRecipeId): TobGameState {
  if (prev.gameOver) return prev;
  const recipe = TINKER_RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return prev;
  const gate = canCraftTinkerRecipe(prev.player, recipe);
  if (!gate.ok) {
    const s = cloneForMutation(prev);
    if (gate.reason === 'schematic') {
      pushLog(
        s,
        `Schematic locked: ${recipe.name} requires a Tinker Data Disk before you can fabricate it.`,
        'info'
      );
    } else if (gate.reason === 'int') {
      pushLog(
        s,
        `Tinker Tier ${recipe.tinkerTier} schematic (${recipe.name}) requires INT ${gate.requiredInt} (you have ${getActorEffectiveInt(prev.player)}).`,
        'info'
      );
    } else {
      pushLog(s, `Need ${recipe.bitsCost} Tinker Bits to fabricate ${recipe.name}.`, 'info');
    }
    return s;
  }

  const bits = prev.player.bits ?? 0;
  const state = cloneForMutation(prev);
  state.player.bits = bits - recipe.bitsCost;

  if (recipeId === 'energy_cells' || recipeId === 'lead_slugs' || recipeId === 'arrows_bundle') {
    const kind: AmmoKind = recipeId === 'energy_cells' ? 'cell' : recipeId === 'lead_slugs' ? 'slug' : 'arrow';
    const count = recipeId === 'energy_cells' ? 6 : recipeId === 'lead_slugs' ? 10 : 12;
    const pool = state.player.ammoPool ?? { arrow: state.player.ammo, slug: 0, cell: 0 };
    pool[kind] = (pool[kind] ?? 0) + count;
    state.player.ammoPool = pool;
    state.player.ammo = pool.arrow + pool.slug + pool.cell;
    pushLog(state, `Fabricated +${count} ${AMMO_LABELS[kind]} (-${recipe.bitsCost} Bits).`, 'loot');
  } else {
    let tpl: ItemTemplate | undefined;
    if (recipeId === 'thermal_grenade') tpl = ITEM_TEMPLATES.find((t) => t.grenadeKind === 'thermal');
    else if (recipeId === 'freeze_grenade') tpl = ITEM_TEMPLATES.find((t) => t.grenadeKind === 'freeze');
    else if (recipeId === 'acid_grenade') tpl = ITEM_TEMPLATES.find((t) => t.grenadeKind === 'acid');
    else if (recipeId === 'oakhaven_recoiler') tpl = ITEM_TEMPLATES.find((t) => t.recoilerKind === 'oakhaven');
    else if (recipeId === 'spray_a_brain') tpl = ITEM_TEMPLATES.find((t) => t.isSprayABrain);
    else if (recipeId === 'mining_pickaxe') tpl = ITEM_TEMPLATES.find((t) => t.isPickaxe);
    else {
      const targetName = PHASE12_RECIPE_TEMPLATE_NAMES[recipeId as Phase12TinkerRecipeId];
      if (targetName) tpl = ITEM_TEMPLATES.find((t) => t.name === targetName);
    }
    if (!tpl) return prev;
    const crafted = createItemFromTemplate(state, tpl);
    crafted.unidentified = false;
    state.player.inventory.push(crafted);
    pushLog(
      state,
      recipeId === 'spray_a_brain'
        ? `Tinkered a Spray-a-Brain Canister (-${recipe.bitsCost} Bits)! Use it, then pick a direction: what wakes answers to itself.`
        : `Fabricated ${crafted.name} at the Tinker Bench (-${recipe.bitsCost} Bits).`,
      'mutation'
    );
  }

  state.pendingAudio.push('mutation');
  return state;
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
    const cost = npcPrev.waterRitualDone ? 0 : 6;
    if (state.player.waterDrams < cost) {
      pushLog(state, `${npcPrev.name} asks for ${cost} drams of fresh water (or share the Water Ritual first).`, 'water');
      return state;
    }
    state.player.waterDrams -= cost;
    state.player.hp = state.player.maxHp;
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
  if (typeof window === 'undefined' || state.gameOver) return;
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
    loaded.player.hp = Math.max(1, loaded.player.maxHp);
    pushLog(loaded, 'Roleplay Checkpoint restored. Time rewinds to your last safe settlement.', 'water');
  }
  return loaded;
}

function sproutChimeraLimb(state: TobGameState): string {
  const names = ['Chimera Hand', 'Chitinous Appendage', 'Extra Bone Arm', 'Spore Tendril'];
  const idx = state.player.bodyParts.filter((bp) => bp.id.startsWith('chimera_')).length;
  const label = names[idx % names.length];
  state.player.bodyParts.push({
    id: `chimera_hand_${state.nextId++}`,
    label,
    slot: 'hand',
    severable: true,
    severed: false,
    regrowTurns: 0,
    equipped: null,
  });
  return label;
}

function triggerUnstableGenomeMutation(state: TobGameState): void {
  const allIds = Object.keys(MUTATION_DEFS) as MutationId[];
  const pool = allIds.filter((id) => {
    if (state.player.mutations.includes(id)) return false;
    const def = MUTATION_DEFS[id];
    if (state.player.morphotype === 'chimera' && def.category !== 'physical') return false;
    if (state.player.morphotype === 'esper' && def.category !== 'mental') return false;
    return true;
  });
  if (pool.length === 0) {
    state.player.unstableGenome = 0;
    return;
  }
  const picked = pickOne(state, pool);
  const def = MUTATION_DEFS[picked];
  state.player.unstableGenome = Math.max(0, (state.player.unstableGenome ?? 1) - 1);
  state.player.mutations = [...state.player.mutations, picked];
  state.player.mutationRanks = { ...(state.player.mutationRanks ?? {}), [picked]: 1 };
  if (picked === 'mule_spine') {
    state.player.maxHp += 4;
    state.player.hp += 4;
  }
  syncActorDynamicAnatomy(state.player);
  if (def.active && !state.player.abilities.some((a) => a.id === picked)) {
    state.player.abilities.push({
      id: picked,
      cooldownLeft: 0,
      charges: def.maxCharges ?? 0,
      maxCharges: def.maxCharges ?? 0,
      rechargeCounter: 0,
    });
  }
  if (state.player.morphotype === 'chimera') {
    const limb = sproutChimeraLimb(state);
    pushLog(state, `UNSTABLE GENOME ERUPTS! Manifested ${def.name} and sprouted an extra ${limb}!`, 'mutation');
  } else {
    pushLog(state, `UNSTABLE GENOME ERUPTS! Your DNA rewrites itself — manifested ${def.name}!`, 'mutation');
  }
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: `UNSTABLE: ${def.name.toUpperCase()}`, color: '#f0abfc' });
  state.pendingAudio.push('mutation');
}

// ============================================================================
// Phase 3.2: Physical Wall Durability, Materials & Breaching
// ============================================================================
function assignWallMaterials(tiles: TileCell[], depth: number, biome: OverworldBiome): void {
  const cx = Math.floor(MAP_W / 2);
  const cy = Math.floor(MAP_H / 2);
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const t = tiles[idxOf(x, y)];
      if (t.kind === 'vault_door') {
        t.material = t.material ?? 'chrome';
        t.maxWallHp = t.maxWallHp ?? 28;
        t.wallHp = t.wallHp ?? t.maxWallHp;
      } else if (t.kind === 'wall') {
        if (!t.material) {
          const isBossSanctum =
            depth === 5 && x >= cx - 7 && x <= cx + 7 && y >= cy - 4 && y <= cy + 4;
          if (isBossSanctum) t.material = 'chrome';
          else if (biome === 'salt_dunes' || biome === 'settlement' || biome === 'brine_reef') t.material = 'salt';
          else t.material = 'stone';
        }
        const defaultHp = t.material === 'chrome' ? 48 : t.material === 'salt' ? 14 : 24;
        t.maxWallHp = t.maxWallHp ?? defaultHp;
        t.wallHp = t.wallHp ?? t.maxWallHp;
      }
    }
  }
}

/**
 * Whether the pilgrim can dig the interior wall or vault door at (x, y), and how hard each blow lands.
 * The same rules bump-digging used before Phase 22: a pickaxe, a vault door, a wall already cracked, or salt
 * against a strong arm or a keen edge.
 */
export function getWallDig(
  state: TobGameState,
  tile: TileCell,
  x: number,
  y: number
): { damage: number; source: string; hasPickaxe: boolean } | null {
  const isInterior = x > 0 && y > 0 && x < MAP_W - 1 && y < MAP_H - 1;
  if (!isInterior || (tile.kind !== 'wall' && tile.kind !== 'vault_door')) return null;
  const hasPickaxe = state.player.bodyParts.some((bp) => !bp.severed && bp.equipped?.isPickaxe);
  const bestPV = getActorWeapons(state.player).reduce((acc, w) => Math.max(acc, w.pv), 3);
  const alreadyCracked = tile.wallHp !== undefined && tile.maxWallHp !== undefined && tile.wallHp < tile.maxWallHp;
  const canStrForce = attrMod(getActorEffectiveStr(state.player)) >= 2;
  const workable =
    hasPickaxe || tile.kind === 'vault_door' || alreadyCracked || (tile.material === 'salt' && (bestPV >= 8 || canStrForce));
  if (!workable) return null;
  return {
    damage: getStrengthBreachDamage(state.player, tile.kind, hasPickaxe, bestPV, tile.material),
    source: hasPickaxe ? 'Your Mining Pickaxe' : 'Your strike',
    hasPickaxe,
  };
}

/**
 * Why a forced blow does nothing to a wall, pillar or vault door that getWallDig turned away; null when the tile
 * is not one. Pure: no RNG, no state.
 */
export function getWallSmashRefusal(tile: TileCell): string | null {
  if (tile.kind === 'pillar') return 'The pillar is solid load-bearing stone. It will not give.';
  if (tile.kind !== 'wall' && tile.kind !== 'vault_door') return null;
  const mat: WallMaterial = tile.material ?? (tile.kind === 'vault_door' ? 'chrome' : 'stone');
  if (mat === 'chrome' || tile.kind === 'vault_door') {
    return 'The chrome bulkhead does not so much as scratch. A pickaxe, acid or a thermal charge might.';
  }
  if (mat === 'salt') return 'The salt crust shrugs off the blow. A stronger arm, a keen edge or a pickaxe would bite.';
  return 'The stone wall will not yield to blows. A pickaxe, or acid to crack it first, would.';
}

function damageWallTile(
  state: TobGameState,
  x: number,
  y: number,
  dmg: number,
  sourceLabel: string,
  leaveAcid: boolean,
  leaveFire: boolean
): void {
  if (x <= 0 || y <= 0 || x >= MAP_W - 1 || y >= MAP_H - 1) return;
  const tile = state.tiles[idxOf(x, y)];
  if (tile.kind !== 'wall' && tile.kind !== 'vault_door') return;

  const mat: WallMaterial = tile.material ?? (tile.kind === 'vault_door' ? 'chrome' : 'stone');
  const maxHp = tile.maxWallHp ?? (tile.kind === 'vault_door' ? 28 : mat === 'chrome' ? 48 : mat === 'salt' ? 14 : 24);
  const curHp = tile.wallHp ?? maxHp;
  const nextHp = curHp - dmg;
  tile.material = mat;
  tile.maxWallHp = maxHp;
  tile.wallHp = nextHp;

  const targetName =
    tile.kind === 'vault_door'
      ? 'chrome vault door'
      : mat === 'chrome'
        ? 'chrome bulkhead'
        : mat === 'salt'
          ? 'salt crust wall'
          : 'stone wall';

  if (nextHp <= 0) {
    tile.kind = 'rubble';
    tile.wallHp = undefined;
    tile.maxWallHp = undefined;
    tile.material = undefined;
    if (leaveAcid) tile.liquid = { kind: 'acid', drams: 4 };
    if (leaveFire) tile.fireTurns = Math.max(tile.fireTurns ?? 0, 4);
    pushLog(state, `${sourceLabel} shatters the ${targetName} into walkable rubble!`, 'crit');
    state.recentPopups.push({ x, y, text: 'BREACHED', color: '#fde047' });
    settleOnArrival(state);
    state.pendingAudio.push('stairs');
  } else {
    pushLog(state, `${sourceLabel} chips the ${targetName} (${nextHp}/${maxHp} HP).`, 'combat');
    state.recentPopups.push({ x, y, text: `-${dmg}`, color: '#cbd5e1' });
    state.pendingAudio.push('clang');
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

export function performRitualShareLore(prev: TobGameState, npcId: string): TobGameState {
  if (prev.gameOver) return prev;
  const npcPrev = prev.enemies.find((e) => e.id === npcId);
  if (!npcPrev || !npcPrev.waterRitualDone || npcPrev.ritualLoreTraded || isHostileToPlayer(prev, npcPrev)) return prev;
  if (prev.discoveredLoreIds.length === 0) {
    const s = cloneForMutation(prev);
    pushLog(s, 'You have no discovered Sultan lore to share yet. Inspect a Sultan Shrine first.', 'info');
    return s;
  }

  const state = cloneForMutation(prev);
  const npc = state.enemies.find((e) => e.id === npcId)!;
  npc.ritualLoreTraded = true;
  state.factionRep[npc.faction] = (state.factionRep[npc.faction] ?? 0) + 75;
  pushLog(
    state,
    `You share whispered Sultan history with ${npc.name} (+75 ${getFactionDisplayName(npc.faction, state.sultans)} rep).`,
    'water'
  );
  state.pendingAudio.push('pickup');
  return state;
}

/** What this water-sibling would whisper next (their own cult's Sultan first), or null once all is known. Pure. */
export function getNextSecretFrom(state: TobGameState, npc: TobActor) {
  // Act III: while the Sump asks who signed the lease, the lease's own lines come first, and once every older
  // secret is told the Sultans' favours follow.
  const act3 = Boolean(getAct3Quest(state));
  const lease = act3 ? getNextLaterDeed(state, npc, 'lease') : null;
  if (lease) return lease;
  const next = getNextSecret(state.sultans, state.discoveredLoreIds, npc.faction, (sul) => getSultanSecretsIn(state, sul));
  return next ?? (act3 ? getNextLaterDeed(state, npc, 'favour') : null);
}

export function performRitualBuySecret(prev: TobGameState, npcId: string): TobGameState {
  if (prev.gameOver) return prev;
  const npcPrev = prev.enemies.find((e) => e.id === npcId);
  if (!npcPrev || !npcPrev.waterRitualDone || isHostileToPlayer(prev, npcPrev)) return prev;
  const rep = prev.factionRep[npcPrev.faction] ?? 0;
  if (rep < 50) {
    const s = cloneForMutation(prev);
    pushLog(s, 'Need at least +50 faction reputation to trade for a Sultan secret.', 'info');
    return s;
  }

  const state = cloneForMutation(prev);
  const unseen = getNextSecretFrom(state, npcPrev);
  if (!unseen) {
    pushLog(state, 'You already know every secret the Sultans left behind.', 'info');
    return state;
  }

  state.factionRep[npcPrev.faction] = rep - 50;
  state.discoveredLoreIds = [...state.discoveredLoreIds, unseen.key];
  state.player.xp += 20;
  pushLog(state, `${npcPrev.name} whispers a secret (-50 rep, +20 XP): ${unseen.text}`, 'mutation');
  // The tomb secret is a map: it charts the Sultan's site, as a shrine would.
  if (unseen.kind === 'tomb') revealHistoricSiteForSultan(state, unseen.sultanIdx);
  settleLevelUps(state);
  state.pendingAudio.push('mutation');
  return state;
}

/** Whether the Fourth Name is for sale from this water-sibling, and if not, why not (null = they will sell). */
export function getFourthNameRefusal(state: TobGameState, npc: TobActor): string | null {
  const act2 = state.quests?.find((q) => q.kind === 'act2' && !q.completed);
  if (!act2 || act2.progress !== ACT2_STEP.NAME || state.fourthNameKnown) return 'Not now';
  if (!npc.waterRitualDone && !isHostKin(state, npc)) return 'Not now';
  if (getSellerStanding(state, npc) < FOURTH_NAME_PRICE.sellerRep) return `Needs ${FOURTH_NAME_PRICE.sellerRep} rep`;
  if (getPilotBody(state).waterDrams < FOURTH_NAME_PRICE.drams) return `Needs ${FOURTH_NAME_PRICE.drams} drams`;
  return null;
}

/**
 * Quirk batch 6: the pilgrim wears a host of this person's own kind (a warden among townsfolk). They answer
 * the host's face: a seller of the Fourth Name sells to one of their own, water-bond or no. Render-safe.
 */
export function isHostKin(state: TobGameState, npc: TobActor): boolean {
  return Boolean(state.domination) && isKinOfHost(state.player, npc);
}

/** The standing a seller weighs: the pilgrim's, or kin standing for a host of their own kind. */
function getSellerStanding(state: TobGameState, npc: TobActor): number {
  const rep = (state.factionRep[npc.faction] ?? 0) + getBodyStandingWith(state, npc.faction);
  return isHostKin(state, npc) ? Math.max(rep, KIN_TRADE_REP) : rep;
}

/**
 * The third path to the Fourth Name: buy it from someone you share water with. It costs drams and the
 * Zealots' standing (the name is theirs to keep sealed, and they hear of the sale), not the seller's.
 */
export function performRitualBuyFourthName(prev: TobGameState, npcId: string): TobGameState {
  if (prev.gameOver) return prev;
  const npcPrev = prev.enemies.find((e) => e.id === npcId);
  if (!npcPrev || (!npcPrev.waterRitualDone && !isHostKin(prev, npcPrev)) || isHostileToPlayer(prev, npcPrev)) return prev;
  const refusal = getFourthNameRefusal(prev, npcPrev);
  if (refusal) {
    const s = cloneForMutation(prev);
    pushLog(s, `${npcPrev.name} will not part with that name. (${refusal}.)`, 'info');
    return s;
  }
  const state = cloneForMutation(prev);
  // Bought through a host's face, the water is still the pilgrim's own.
  getPilotBody(state).waterDrams -= FOURTH_NAME_PRICE.drams;
  state.factionRep.zealots = (state.factionRep.zealots ?? 0) - FOURTH_NAME_PRICE.zealotRep;
  pushLog(
    state,
    `You pour out ${FOURTH_NAME_PRICE.drams} drams, and ${npcPrev.name} leans close. Somewhere, the Zealots of the Spire hear it spoken (-${FOURTH_NAME_PRICE.zealotRep} Zealot rep).`,
    'water'
  );
  unlockFourthName(state, `${npcPrev.name} whispers the Fourth Sultan’s suppressed override name!`, 'bought');
  state.pendingAudio.push('mutation');
  return state;
}

/** Deeds a trial counts, done anywhere in the run (the trial counts from its baseline). */
function getArtDeedCount(state: TobGameState, q: Pick<TobQuest, 'artId' | 'homeX' | 'homeY'>): number {
  const art = getArt(q.artId ?? '');
  if (!art) return 0;
  const done = state.quests.filter((x) => x.contract && x.completed);
  switch (art.trial.deed) {
    case 'town_contracts':
      return done.filter((x) => x.homeX === q.homeX && x.homeY === q.homeY).length;
    case 'deliveries':
      return done.filter((x) => x.kind === 'deliver').length;
    case 'water_bonds':
      return state.waterBondCount ?? 0;
    case 'feud_aid':
      return Object.values(state.feudAid ?? {}).reduce((a, b) => a + b, 0);
  }
}

export interface ArtOffer {
  art: ArtDef;
  /** ask: set the trial; trial: under way; learn: trial done, can be taught; known: already taught. */
  status: 'ask' | 'trial' | 'learn' | 'known';
  /** Why it cannot be chosen now, or null. */
  bar: string | null;
  trial?: TobQuest;
}

/** The arts this person teaches and where the pilgrim stands with each. Render-safe: no RNG, no `nextId`. */
export function getArtOffersFrom(state: TobGameState, npc: TobActor): ArtOffer[] {
  if (state.viewMode !== 'local' || state.depth !== 0) return [];
  const town = state.overworld[owIdxOf(state.owX, state.owY)];
  if (town?.biome !== 'settlement') return [];
  const arts = getArtsTaughtBy(resolveSettlementId(town), npc.name, isTownElder(state, npc));
  return arts.map((art) => {
    if (hasArt(state.player, art.id)) return { art, status: 'known', bar: 'You know it' };
    const trial = state.quests.find((q) => q.kind === 'trial' && q.artId === art.id);
    const standingBar = getArtStandingBar(art, withBodyStanding(state, state.factionRep), (f) => getFactionDisplayName(f, state.sultans));
    const notSib = !npc.waterRitualDone ? 'Share water first' : isHostileToPlayer(state, npc) ? 'They will not teach you' : null;
    if (!trial) return { art, status: 'ask', bar: notSib ?? standingBar };
    if (!trial.completed) return { art, status: 'trial', bar: `Trial ${trial.progress}/${trial.targetCount}`, trial };
    const cannotPay = (state.factionRep[npc.faction] ?? 0) < art.price ? `Needs ${art.price} rep` : null;
    return { art, status: 'learn', bar: notSib ?? standingBar ?? cannotPay, trial };
  });
}

/** A master sets the trial for their art. */
export function performAskForTrial(prev: TobGameState, npcId: string, artId: ArtId): TobGameState {
  if (prev.gameOver) return prev;
  const npcPrev = prev.enemies.find((e) => e.id === npcId);
  const offer = npcPrev ? getArtOffersFrom(prev, npcPrev).find((o) => o.art.id === artId) : undefined;
  if (!npcPrev || !offer || offer.status !== 'ask' || offer.bar) return prev;
  const state = cloneForMutation(prev);
  const npc = state.enemies.find((e) => e.id === npcId)!;
  const { art } = offer;
  const base: Pick<TobQuest, 'artId' | 'homeX' | 'homeY'> = { artId: art.id, homeX: state.owX, homeY: state.owY };
  state.quests = [
    ...state.quests,
    {
      id: `trial-${art.id}`,
      title: `Trial: ${art.name}`,
      giver: npc.name,
      description: art.trial.ask,
      kind: 'trial',
      artId: art.id,
      targetCount: art.trial.count,
      progress: 0,
      baseline: getArtDeedCount(state, base),
      rewardDrams: 0,
      rewardXp: 100,
      rewardRep: 0,
      completed: false,
      homeX: state.owX,
      homeY: state.owY,
    } as TobQuest,
  ];
  npc.npcQuote = `${art.quote} ${art.trial.ask}`;
  pushLog(state, `${npc.name} sets you a trial before teaching ${art.name}: ${art.trial.ask}`, 'mutation');
  return state;
}

/** A master teaches their art, once the trial is done. Paid in their people's standing. */
export function performLearnArt(prev: TobGameState, npcId: string, artId: ArtId): TobGameState {
  if (prev.gameOver) return prev;
  const npcPrev = prev.enemies.find((e) => e.id === npcId);
  const offer = npcPrev ? getArtOffersFrom(prev, npcPrev).find((o) => o.art.id === artId) : undefined;
  if (!npcPrev || !offer || offer.status !== 'learn' || offer.bar) return prev;
  const state = cloneForMutation(prev);
  const { art } = offer;
  state.factionRep[npcPrev.faction] = (state.factionRep[npcPrev.faction] ?? 0) - art.price;
  state.player.arts = [...(state.player.arts ?? []), art.id];
  if (art.id === 'stanching') {
    state.player.maxHp += 10;
    state.player.hp += 10;
  }
  pushLog(state, `${npcPrev.name} teaches you ${art.name}. ${art.rule} (-${art.price} standing)`, 'mutation');
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: `ART: ${art.name.toUpperCase()}`, color: '#fde047' });
  state.pendingAudio.push('mutation');
  return state;
}

/** Who this water-sib is as a teacher (tobTeaching). */
function getTeacher(state: TobGameState, npc: TobActor): Teacher {
  return {
    id: npc.id,
    faction: (npc.faction === 'player' ? 'merchants' : npc.faction) as NonPlayerFactionId,
    isElder: isTownElder(state, npc),
    isLegendary: npc.isLegendary,
    service: npc.npcService ?? (npc.name === 'Elder Mehmed' ? 'purgation' : npc.name === 'Tinker-Adept Yael' ? 'tinker' : undefined),
    specialty: npc.isMerchant ? npc.merchantSpecialty : undefined,
  };
}

let teachSchematicsCache: TeachSchematic[] | null = null;
/** Every weapon and armour that can be taught as a schematic. */
function getTeachSchematics(): TeachSchematic[] {
  if (!teachSchematicsCache) {
    teachSchematicsCache = ITEM_TEMPLATES.filter((t) => t.kind === 'weapon' || t.kind === 'armor').map((t) => ({
      name: t.name,
      kind: t.kind as 'weapon' | 'armor',
      slot: t.slot,
      weaponClass: t.weaponClass,
      isRanged: t.isRanged,
      tier: getBlueprintCost(t.valueDrams).tier,
    }));
  }
  return teachSchematicsCache;
}

/**
 * What a water-sib can teach the pilgrim now (tobTeaching). Runs on every render of the talk card: no RNG,
 * no `nextId`. Empty unless the water is shared and they are not hostile.
 */
export function getLessonsFrom(state: TobGameState, npc: TobActor): Lesson[] {
  if (!npc.waterRitualDone || isHostileToPlayer(state, npc)) return [];
  return getCurriculum(
    state.seed,
    getTeacher(state, npc),
    Object.values(SKILL_DEFS),
    state.player.skills ?? [],
    getTeachSchematics(),
    getLearnedBlueprints(state.player).map((bp) => bp.name)
  );
}

/** How this water-sib's lessons are described on the talk card. */
export function getTeachLineFor(state: TobGameState, npc: TobActor): string {
  return getTeachLine(getTeacher(state, npc));
}

/** A lesson from a water-sib, paid in their faction's standing: a skill or a schematic. */
function learnFrom(prev: TobGameState, npcId: string, kind: Lesson['kind'], lessonId: string): TobGameState {
  if (prev.gameOver) return prev;
  const npcPrev = prev.enemies.find((e) => e.id === npcId);
  if (!npcPrev) return prev;
  const lesson = getLessonsFrom(prev, npcPrev).find((l) => l.kind === kind && l.id === lessonId);
  if (!lesson) return prev;
  const rep = prev.factionRep[npcPrev.faction] ?? 0;
  if (rep < lesson.price) {
    const s = cloneForMutation(prev);
    pushLog(s, `${npcPrev.name} will teach ${lesson.name} to a closer friend of their kind (needs +${lesson.price} standing).`, 'info');
    return s;
  }
  const state = cloneForMutation(prev);
  state.factionRep[npcPrev.faction] = rep - lesson.price;
  if (kind === 'skill') grantSkill(state.player, lessonId as SkillId);
  else state.player.learnedBlueprints = [...(state.player.learnedBlueprints ?? []), lessonId];
  pushLog(
    state,
    kind === 'skill'
      ? `${npcPrev.name} teaches you ${lesson.name} through the water-bond (-${lesson.price} standing).`
      : `${npcPrev.name} shows you how a ${lesson.name} is made: the schematic is yours (-${lesson.price} standing).`,
    'mutation'
  );
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: `LEARNED: ${lesson.name.toUpperCase()}`, color: '#fde047' });
  state.pendingAudio.push('mutation');
  return state;
}

export function performRitualLearnSkill(prev: TobGameState, npcId: string, skillId: SkillId): TobGameState {
  return learnFrom(prev, npcId, 'skill', skillId);
}

export function performRitualLearnSchematic(prev: TobGameState, npcId: string, templateName: string): TobGameState {
  return learnFrom(prev, npcId, 'schematic', templateName);
}

export function performRitualRecruit(prev: TobGameState, npcId: string): TobGameState {
  if (prev.gameOver) return prev;
  const npcPrev = prev.enemies.find((e) => e.id === npcId);
  if (!npcPrev || !npcPrev.waterRitualDone || npcPrev.isMerchant || npcPrev.isFollower || npcPrev.isBoss) return prev;
  if (isHostileToPlayer(prev, npcPrev)) return prev;
  if (npcPrev.animated?.rooted) {
    const s = cloneForMutation(prev);
    pushLog(s, `${npcPrev.name} would walk with you if it could. It cannot: it is rooted where it woke.`, 'info');
    return s;
  }

  const rep = prev.factionRep[npcPrev.faction] ?? 0;
  const cost = getRitualRecruitCost(prev.player, npcPrev);
  if (rep < cost) {
    const s = cloneForMutation(prev);
    pushLog(s, `Need at least +${cost} faction reputation to invite ${npcPrev.name} into your retinue.`, 'info');
    return s;
  }

  const state = cloneForMutation(prev);
  const npc = state.enemies.find((e) => e.id === npcId)!;
  state.factionRep[npc.faction] = rep - cost;
  noteQuarrySpared(state, npc);
  npc.isFollower = true;
  npc.faction = 'player';
  state.activeTradeNpcId = null;
  state.activeTalkNpcId = null;
  pushLog(state, `${npc.name} swears the road-oath and joins your retinue (-${cost} rep)! Press ' to see to their gear.`, 'water');
  state.recentPopups.push({ x: npc.x, y: npc.y, text: 'JOINED RETINUE', color: '#38bdf8' });
  state.pendingAudio.push('mutation');
  return state;
}

// ============================================================================
// Phase 3.4: Named Landmarks, Endless Abyss (-6+) & Psychic Glimmer Hunters
// ============================================================================
function applyLandmarkAndAbyssHooks(
  state: TobGameState,
  floorCoords: Array<{ x: number; y: number }>,
  occupied: Set<number>
): void {
  const owTile = state.overworld[owIdxOf(state.owX, state.owY)];
  const lm = owTile?.landmarkId;

  // 1. Named Landmark flavor & signature caches
  if (lm === 'rust_wells') {
    if (state.depth >= 1) {
      const cellTpl = ITEM_TEMPLATES.find((t) => t.ammoKind === 'cell');
      if (cellTpl && floorCoords.length > 4) {
        const pt = pickOne(state, floorCoords);
        state.groundItems.push(createItemFromTemplate(state, cellTpl, pt.x, pt.y));
      }
    }
    pushLog(
      state,
      state.depth === 0
        ? 'The Rust Wells yawn open — corroded shafts humming with salvaged Eater cells.'
        : `Rust-caked conduits drip down Stratum -${state.depth} of The Rust Wells.`,
      'system'
    );
  } else if (lm === 'golgotha_pit') {
    // Scatter caustic sludge pools in Golgotha Pit
    for (let i = 0; i < Math.min(8, floorCoords.length); i++) {
      const pt = pickOne(state, floorCoords);
      const t = state.tiles[idxOf(pt.x, pt.y)];
      if (t.kind === 'floor' && !t.liquid) {
        t.liquid = { kind: nextRand(state) < 0.6 ? 'acid' : 'oil', drams: 4 };
      }
    }
    if (state.depth >= 2) {
      const implants = ITEM_TEMPLATES.filter((t) => Boolean(t.cyberneticId));
      if (implants.length > 0 && floorCoords.length > 4) {
        const pt = pickOne(state, floorCoords);
        state.groundItems.push(createItemFromTemplate(state, pickOne(state, implants), pt.x, pt.y));
      }
    }
    pushLog(
      state,
      state.depth === 0
        ? 'Golgotha Pit reeks of caustic sludge and ancient refuse chutes.'
        : `Conveyor shafts groan overhead in Golgotha Pit (Stratum -${state.depth}).`,
      'system'
    );
  } else if (lm === 'spindle_spire') {
    if (state.depth >= 1 && floorCoords.length > 4) {
      const highGear = ITEM_TEMPLATES.filter(
        (t) => (t.kind === 'weapon' || t.kind === 'armor') && t.minDepth >= 3 && t.minDepth <= Math.max(4, state.depth + 1)
      );
      if (highGear.length > 0) {
        const pt = pickOne(state, floorCoords);
        const gear = createItemFromTemplate(state, pickOne(state, highGear), pt.x, pt.y);
        gear.unidentified = false;
        state.groundItems.push(gear);
      }
    }
    pushLog(
      state,
      state.depth === 0
        ? 'The Spindle Spire pierces the clouds in silent chrome geometry.'
        : `High-altitude Eater alloys hum along Spindle Spire (Stratum -${state.depth}).`,
      'system'
    );
  }

  // 2. Endless Abyss (Stratum -6+) extra scaling & Zetachrome drops
  if (state.depth >= 6) {
    const abyssTier = state.depth - 5;
    for (const e of state.enemies) {
      if (e.isMerchant || e.isFollower) continue;
      e.maxHp += abyssTier * 14;
      e.hp = e.maxHp;
      e.baseAV += Math.min(6, abyssTier);
      e.xpReward += abyssTier * 35;
    }
    if ((lm === 'spindle_spire' && state.depth >= 5) || state.depth >= 7) {
      const pPt = floorCoords.find((c) => !occupied.has(idxOf(c.x, c.y)) && Math.hypot(c.x - state.player.x, c.y - state.player.y) >= 6);
      if (pPt) {
        occupied.add(idxOf(pPt.x, pPt.y));
        state.tiles[idxOf(pPt.x, pPt.y)].isAscensionPylon = true;
        pushLog(
          state,
          'An Ascension Pylon hums in the dark—bump it to ride the Spindle beam beyond the strata!',
          'crit'
        );
      }
    }
    if (nextRand(state) < 0.55 && floorCoords.length > 4) {
      const zetaPool = ITEM_TEMPLATES.filter((t) => t.minDepth >= 6);
      if (zetaPool.length > 0) {
        const pt = pickOne(state, floorCoords);
        const zItem = createItemFromTemplate(state, pickOne(state, zetaPool), pt.x, pt.y);
        zItem.unidentified = false;
        state.groundItems.push(zItem);
      }
    }
    pushLog(
      state,
      `ENDLESS ABYSS (Stratum -${state.depth}): Reality thins. Zetachrome relics and apex foes stir in the dark.`,
      'mutation'
    );
  }

  // 3. Psychic Glimmer Hunters for seasoned Espers (Glimmer 20+, level 6+; see getGlimmerHunterChance)
  const glimmer = getPsychicGlimmer(state.player);
  // (They hold off while a first errand is still being run.)
  const hunterChance = getGlimmerHunterChance(glimmer, state.player.level);
  if (!getErrandHere(state) && hunterChance > 0 && state.depth >= 1 && nextRand(state) < hunterChance) {
    const spots = floorCoords.filter(
      (pt) => !occupied.has(idxOf(pt.x, pt.y)) && Math.hypot(pt.x - state.player.x, pt.y - state.player.y) >= 6
    );
    if (spots.length > 0) {
      const pt = pickOne(state, spots);
      occupied.add(idxOf(pt.x, pt.y));
      const hunterHp = 48 + state.depth * 10 + Math.floor(glimmer / 2);
      state.enemies.push({
        id: `glimmer-hunter-${state.nextId++}`,
        name: 'Extradimensional Glimmer Assassin',
        isPlayer: false,
        isFollower: false,
        isLegendary: true,
        aiRole: 'skirmisher',
        rangedRange: 7,
        specialCooldown: 0,
        faction: 'zealots',
        mutations: ['light_manipulation', 'teleportation'],
        cybernetic: null,
        abilities: [],
        bodyParts: buildBodyParts(false),
        x: pt.x,
        y: pt.y,
        hp: hunterHp,
        maxHp: hunterHp,
        attrs: { str: 18, agi: 20, tou: 18, int: 18, wil: 20, ego: 22 },
        baseAV: 4 + Math.floor(state.depth / 2),
        baseDV: 10,
        quickness: 115,
        energy: 50,
        level: Math.max(3, state.depth + 2),
        xp: 0,
        xpReward: 160 + state.depth * 30,
        glyph: 'Ψ',
        color: '#e879f9',
        spriteSlug: 'mothman',
        naturalWeapon: {
          name: 'psionic lance',
          diceCount: 2,
          diceSides: 6,
          basePV: 9,
          maxPV: 12,
        },
        inventory: [],
        waterDrams: 18,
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
        bits: 4,
        hitFlash: 0,
        aiState: 'hunting',
        lastSeenPlayer: { x: state.player.x, y: state.player.y },
      });
      pushLog(
        state,
        `PSYCHIC GLIMMER (${glimmer}): Reality tears open! An Extradimensional Glimmer Assassin locks onto your mind!`,
        'damage'
      );
      state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'GLIMMER HUNTER!', color: '#e879f9' });
    }
  }
}

// ============================================================================
// Phase 3.5: Encumbrance (Weight), Trade Goods & Qud Stat Parity Helpers
// ============================================================================
export function getItemWeight(item: TobItem): number {
  if (isVesselItem(item)) {
    const tare = VESSEL_DEFS[item.vesselKind].tare;
    return Math.round((tare + getVesselDrams(item) * 0.25) * 100) / 100;
  }
  if (typeof item.weight === 'number') return item.weight;
  if (item.isTradeGood) return 0.5;
  if (item.kind === 'armor') return item.slot === 'body' ? 14 : 4;
  if (item.kind === 'weapon') {
    if (item.isPickaxe) return 8;
    if (item.slot === 'missile') return 6;
    if (item.weaponClass === 'axe' || item.weaponClass === 'cudgel') return 7;
    if (item.weaponClass === 'short_blade') return 2;
    return 5;
  }
  if (item.grenadeKind) return 1;
  if (item.kind === 'consumable') return 0.5;
  if (item.kind === 'limb') return 2;
  if (item.kind === 'relic') return 1.5;
  if (item.kind === 'ammo') return 2;
  if (item.kind === 'waterskin') return 4;
  return 1.5;
}

export function getActorCarryCap(actor: TobActor): number {
  let cap = Math.max(60, getActorEffectiveStr(actor) * 15);
  if (actor.mutations.includes('mule_spine')) cap += 75;
  if (actor.mutations.includes('multiple_legs')) {
    cap += getMultipleLegsProfile(getBaseMutationRank(actor, 'multiple_legs')).carryCapBonus;
  }
  if (hasCybernetic(actor, 'equipment_rack')) cap += 40;
  return cap;
}

export function getActorCarryWeight(actor: TobActor): number {
  let total = 0;
  for (const bp of actor.bodyParts) {
    if (bp.equipped) total += getItemWeight(bp.equipped);
  }
  for (const it of actor.inventory) {
    total += getItemWeight(it);
  }
  // Every dram of fresh water & flask liquid weighs 0.25 lbs (Qud standard)
  total += Math.max(0, actor.waterDrams) * 0.25;
  if (actor.flasks) {
    const flaskDrams = Object.values(actor.flasks).reduce((s, v) => s + (v ?? 0), 0);
    total += flaskDrams * 0.25;
  }
  return Math.round(total * 10) / 10;
}

export function isOverburdened(actor: TobActor): boolean {
  return getActorCarryWeight(actor) > getActorCarryCap(actor);
}

/** Logs the moment the pilgrim goes over, or back under, their carry limit. Call on every committed update. */
export function noteBurdenChange(prev: TobGameState, next: TobGameState): TobGameState {
  if (next === prev || next.gameOver || prev.player.id !== next.player.id) return next;
  const now = isOverburdened(next.player);
  if (now === isOverburdened(prev.player)) return next;
  const state = { ...next, logs: [...next.logs] };
  const load = `${getActorCarryWeight(state.player)}/${getActorCarryCap(state.player)} lbs`;
  pushLog(
    state,
    now
      ? `You are OVERBURDENED (${load}): every step takes twice as long, and you cannot Sprint, Charge or Juke.`
      : `You shed enough weight to move freely again (${load}).`,
    now ? 'damage' : 'system'
  );
  return state;
}

/** Overburdened pilgrims cannot burst into motion. Returns the refusal, or null when they can. */
function refuseWhenOverburdened(prev: TobGameState, verb: string): TobGameState | null {
  if (!isOverburdened(prev.player)) return null;
  const s = cloneForMutation(prev);
  pushLog(
    s,
    `You carry too much to ${verb} (${getActorCarryWeight(prev.player)}/${getActorCarryCap(prev.player)} lbs). Drop, sell or scrap something.`,
    'info'
  );
  return s;
}

function applyWillpowerCooldown(actor: TobActor, baseCooldown: number): number {
  const wilOver = Math.max(0, actor.attrs.wil - 16);
  const headMult = actor.mutations.includes('two_headed') ? 0.8 : 1;
  const mult = Math.max(0.35, (1 - wilOver * 0.05) * headMult);
  return Math.max(2, Math.round(baseCooldown * mult));
}

// ============================================================================
const BLOCKED_ZONE_TILE_KINDS = new Set<string>(['wall', 'pillar', 'shrine', 'door', 'vault_door', 'furniture']);
function isZoneTileWalkable(tile: TileCell | undefined): boolean {
  return Boolean(tile && !BLOCKED_ZONE_TILE_KINDS.has(tile.kind) && (tile.forceWallTurns ?? 0) <= 0);
}

/**
 * Phase 24B: joins every open pocket that touches the map's border to the largest region of open ground,
 * by the cheapest carve through plain walls (open ground ~0, rock 1, a framed town's footprint 60). Only
 * `wall` tiles are carved and never on the border itself. No RNG. Returns the cells it opened.
 */
/**
 * Makes sure the down-stairs can be walked to from where the pilgrim arrives. If they cannot, carves the
 * cheapest four-way corridor through plain rock (open ground ~0, wall 1; the border, doors, vault doors and
 * every other fixture are never cut). No RNG. Returns the cells carved.
 */
function joinStairsToArrival(tiles: TileCell[], from: GridPoint, to: GridPoint): GridPoint[] {
  const W = MAP_W;
  const H = MAP_H;
  const n = W * H;
  const start = from.y * W + from.x;
  const goal = to.y * W + to.x;
  const open = (i: number) => isWalkableTile(tiles[i].kind) || tiles[i].kind === 'door';
  const onBorder = (i: number) => {
    const x = i % W;
    const y = Math.floor(i / W);
    return x === 0 || y === 0 || x === W - 1 || y === H - 1;
  };
  // Already joined (eight-way, as the pilgrim walks)?
  const seen = new Uint8Array(n);
  const stack = [start];
  seen[start] = 1;
  while (stack.length) {
    const c = stack.pop()!;
    if (c === goal) return [];
    const cx = c % W;
    const cy = Math.floor(c / W);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const x = cx + dx;
        const y = cy + dy;
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const j = y * W + x;
        if (!seen[j] && open(j)) {
          seen[j] = 1;
          stack.push(j);
        }
      }
    }
  }
  const stepCost = (i: number) => (open(i) ? 0.01 : tiles[i].kind === 'wall' && !onBorder(i) ? 1 : Infinity);
  const dist = new Float64Array(n).fill(Infinity);
  const prev = new Int32Array(n).fill(-1);
  const heap: Array<[number, number]> = [[0, start]];
  dist[start] = 0;
  const push = (d: number, c: number) => {
    heap.push([d, c]);
    let k = heap.length - 1;
    while (k > 0) {
      const p = (k - 1) >> 1;
      if (heap[p][0] <= heap[k][0]) break;
      [heap[p], heap[k]] = [heap[k], heap[p]];
      k = p;
    }
  };
  const pop = (): [number, number] => {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      let k = 0;
      for (;;) {
        const l = 2 * k + 1;
        const r = l + 1;
        let m = k;
        if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
        if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
        if (m === k) break;
        [heap[m], heap[k]] = [heap[k], heap[m]];
        k = m;
      }
    }
    return top;
  };
  while (heap.length) {
    const [d, c] = pop();
    if (d > dist[c]) continue;
    if (c === goal) break;
    const x = c % W;
    for (const j of [c + 1, c - 1, c + W, c - W]) {
      if (j < 0 || j >= n || (j === c + 1 && x === W - 1) || (j === c - 1 && x === 0)) continue;
      const nd = d + stepCost(j);
      if (nd < dist[j]) {
        dist[j] = nd;
        prev[j] = c;
        push(nd, j);
      }
    }
  }
  if (!Number.isFinite(dist[goal])) return [];
  const carved: GridPoint[] = [];
  for (let c = goal; c !== -1 && c !== start; c = prev[c]) {
    if (tiles[c].kind === 'wall') {
      tiles[c] = { ...tiles[c], kind: 'floor', liquid: null };
      carved.push({ x: c % W, y: Math.floor(c / W) });
    }
  }
  return carved;
}

function joinStrandedBorderPockets(tiles: TileCell[]): GridPoint[] {
  const W = MAP_W;
  const H = MAP_H;
  const n = W * H;
  const open = (i: number) => isWalkableTile(tiles[i].kind) || tiles[i].kind === 'door';
  const onBorder = (i: number) => {
    const x = i % W;
    const y = Math.floor(i / W);
    return x === 0 || y === 0 || x === W - 1 || y === H - 1;
  };
  const steps = [1, -1, W, -W];
  const neighbours = (i: number) => {
    const x = i % W;
    return steps.filter((d) => {
      const j = i + d;
      return j >= 0 && j < n && !(d === 1 && x === W - 1) && !(d === -1 && x === 0);
    }).map((d) => i + d);
  };
  const region = new Int32Array(n).fill(-1);
  const sizes: number[] = [];
  for (let i = 0; i < n; i++) {
    if (region[i] !== -1 || !open(i)) continue;
    const id = sizes.length;
    let count = 0;
    const stack = [i];
    region[i] = id;
    while (stack.length) {
      const c = stack.pop()!;
      count++;
      for (const j of neighbours(c)) {
        if (region[j] === -1 && open(j)) {
          region[j] = id;
          stack.push(j);
        }
      }
    }
    sizes.push(count);
  }
  if (sizes.length < 2) return [];
  const main = sizes.indexOf(Math.max(...sizes));
  const frame = isFramedMap() ? getSetPieceFrame() : null;
  const inFrame = (i: number) => {
    if (!frame) return false;
    const x = i % W;
    const y = Math.floor(i / W);
    return x >= frame.ox && y >= frame.oy && x < frame.ox + LEGACY_MAP_W && y < frame.oy + LEGACY_MAP_H;
  };
  const stepCost = (i: number) => {
    if (open(i)) return 0.01;
    if (tiles[i].kind !== 'wall' || onBorder(i)) return Infinity;
    return inFrame(i) ? 60 : 1;
  };
  const carved: GridPoint[] = [];
  const done = new Set<number>([main]);
  for (let i = 0; i < n; i++) {
    const id = region[i];
    if (id < 0 || done.has(id) || !onBorder(i)) continue;
    done.add(id);
    // Dijkstra from the whole pocket to the first cell of the main region.
    const dist = new Float64Array(n).fill(Infinity);
    const from = new Int32Array(n).fill(-1);
    const heap: Array<[number, number]> = [];
    const push = (d: number, c: number) => {
      heap.push([d, c]);
      let k = heap.length - 1;
      while (k > 0) {
        const p = (k - 1) >> 1;
        if (heap[p][0] <= heap[k][0]) break;
        [heap[p], heap[k]] = [heap[k], heap[p]];
        k = p;
      }
    };
    const pop = (): [number, number] => {
      const top = heap[0];
      const last = heap.pop()!;
      if (heap.length) {
        heap[0] = last;
        let k = 0;
        for (;;) {
          const l = 2 * k + 1;
          const r = l + 1;
          let m = k;
          if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
          if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
          if (m === k) break;
          [heap[m], heap[k]] = [heap[k], heap[m]];
          k = m;
        }
      }
      return top;
    };
    for (let c = 0; c < n; c++) {
      if (region[c] === id) {
        dist[c] = 0;
        push(0, c);
      }
    }
    let reached = -1;
    while (heap.length) {
      const [d, c] = pop();
      if (d > dist[c]) continue;
      if (region[c] === main) {
        reached = c;
        break;
      }
      for (const j of neighbours(c)) {
        const nd = d + stepCost(j);
        if (nd < dist[j]) {
          dist[j] = nd;
          from[j] = c;
          push(nd, j);
        }
      }
    }
    if (reached < 0) continue;
    for (let c = reached; c !== -1; c = from[c]) {
      if (!open(c)) {
        tiles[c] = { ...tiles[c], kind: 'floor', liquid: null, wallHp: undefined, maxWallHp: undefined };
        carved.push({ x: c % W, y: Math.floor(c / W) });
      }
    }
  }
  return carved;
}

// Phase 24B: 1-to-1 Surface Overworld Edge-Stepping
// ============================================================================
function performScreenEdgeTransition(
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

// ============================================================================
// Phase 4.3: Combinatorial Cooking & Hazard-Aware A* Pathfinding
// ============================================================================
export function triggerCustomMealEffect(state: TobGameState, trigger: CookingTriggerId): void {
  const meal = state.player.customMeal;
  if (!meal || meal.turnsLeft <= 0 || meal.trigger !== trigger || state.gameOver) return;
  // At most once per turn, so a turn spent burning or a multi-kill does not chain-fire.
  if (meal.lastProcTurn === state.turn) return;
  if (trigger === 'on_low_hp' && meal.lowHpArmed === false) return;
  state.player.customMeal = {
    ...meal,
    lastProcTurn: state.turn,
    lowHpArmed: trigger === 'on_low_hp' ? false : meal.lowHpArmed,
  };

  if (meal.effect === 'frost_pulse') {
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const tx = state.player.x + dx;
        const ty = state.player.y + dy;
        if (!inBounds(tx, ty)) continue;
        const t = state.tiles[idxOf(tx, ty)];
        if (isWaterLike(t.liquid?.kind) || t.liquid?.kind === 'acid') {
          t.iceTurns = Math.max(t.iceTurns ?? 0, 8);
        }
        for (const e of state.enemies) {
          if (e.x === tx && e.y === ty && isHostileToPlayer(state, e)) {
            e.hp -= 8;
            e.freezeTurns = Math.max(e.freezeTurns ?? 0, 2);
            state.recentPopups.push({ x: e.x, y: e.y, text: '-8 FROST', color: '#38bdf8' });
          }
        }
      }
    }
    pushLog(state, `[${meal.name}] triggers a freezing pulse around you!`, 'mutation');
  } else if (meal.effect === 'phase_shift') {
    state.player.phaseTurns = Math.max(state.player.phaseTurns ?? 0, 3);
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'PHASED', color: '#c084fc' });
    pushLog(state, `[${meal.name}] shifts you out of phase for 3 turns!`, 'mutation');
  } else if (meal.effect === 'blood_mend') {
    const heal = Math.max(4, Math.round(state.player.maxHp * 0.15));
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + heal);
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: `+${heal} HP`, color: '#4ade80' });
    pushLog(state, `[${meal.name}] mends your wounds for +${heal} HP!`, 'mutation');
  } else if (meal.effect === 'quickness_burst') {
    state.player.sprintTurns = Math.max(state.player.sprintTurns ?? 0, 4);
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'SURGE', color: '#fde047' });
    pushLog(state, `[${meal.name}] ignites a 4-turn Quickness surge!`, 'mutation');
  } else if (meal.effect === 'cleanse') {
    state.player.burnTurns = 0;
    state.player.poisonTurns = 0;
    state.player.bleedTurns = 0;
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'CLEANSED', color: '#86efac' });
    pushLog(state, `[${meal.name}] purges burning, poison, and bleeding!`, 'mutation');
  }
}

export function performCookCustomMeal(
  prev: TobGameState,
  ingA: CookingIngredientChoice,
  ingB: CookingIngredientChoice
): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  if (hasVisibleHostile(prev)) {
    const s = cloneForMutation(prev);
    pushLog(s, 'Cannot spark a campfire while hostiles are in sight!', 'damage');
    return s;
  }

  // Check the whole recipe before consuming anything (the same ingredient twice needs two of it).
  const need = new Map<CookingIngredientChoice, number>();
  for (const c of [ingA, ingB]) need.set(c, (need.get(c) ?? 0) + 1);
  const missing: string[] = [];
  for (const [choice, count] of need) {
    const have =
      choice === 'water'
        ? prev.player.waterDrams
        : prev.player.inventory.filter((it) => it.ingredientKind === choice).length;
    if (have < count) missing.push(`${count}x ${choice.replace('_', ' ')}`);
  }
  if (missing.length > 0) {
    const s = cloneForMutation(prev);
    pushLog(s, `Missing ingredients: ${missing.join(', ')}.`, 'info');
    return s;
  }

  const state = cloneForMutation(prev);
  for (const choice of [ingA, ingB]) {
    if (choice === 'water') {
      state.player.waterDrams -= 1;
    } else {
      const idx = state.player.inventory.findIndex((it) => it.ingredientKind === choice);
      state.player.inventory.splice(idx, 1);
    }
  }

  const meal = compileCombinatorialMeal(ingA, ingB);
  state.player.customMeal = meal;
  state.player.hp = Math.min(state.player.maxHp, state.player.hp + 8);
  pushLog(state, `Cooked ${meal.name}! ${meal.summary}`, 'mutation');
  state.pendingAudio.push('drink');
  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}

/** Path to a place, or to the nearest open tile beside it when the place itself is filled (people, chests, shrines). */
export function getTravelPath(state: TobGameState, x: number, y: number): GridPoint[] {
  const taken = (tx: number, ty: number) => state.enemies.some((e) => !e.isFollower && e.x === tx && e.y === ty);
  if (!taken(x, y)) {
    const direct = getClickWalkPath(state, x, y);
    if (direct.length > 0) return direct;
  }
  let best: GridPoint[] = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if ((!dx && !dy) || taken(x + dx, y + dy)) continue;
      const path = getClickWalkPath(state, x + dx, y + dy);
      if (path.length > 0 && (best.length === 0 || path.length < best.length)) best = path;
    }
  }
  return best;
}

/**
 * Overworld route that steers round dangerous ground: each step costs 1 plus half its hazard tier. Uncharted
 * tiles count as tier 2, so the route never gives away what lies under the fog. Excludes the starting tile.
 */
export function getOverworldTravelPath(state: TobGameState, x: number, y: number): GridPoint[] {
  if (state.viewMode !== 'overworld' || x < 0 || y < 0 || x >= OW_W || y >= OW_H) return [];
  const start = owIdxOf(state.owX, state.owY);
  const goal = owIdxOf(x, y);
  const cost = new Array<number>(OW_W * OW_H).fill(Infinity);
  const parent = new Array<number>(OW_W * OW_H).fill(-1);
  const open = new Set([start]);
  cost[start] = 0;
  while (open.size > 0) {
    let cur = -1;
    for (const i of open) if (cur === -1 || cost[i] < cost[cur]) cur = i;
    open.delete(cur);
    if (cur === goal) break;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = (cur % OW_W) + dx;
        const ny = Math.floor(cur / OW_W) + dy;
        if ((!dx && !dy) || nx < 0 || ny < 0 || nx >= OW_W || ny >= OW_H) continue;
        const ni = owIdxOf(nx, ny);
        const tile = state.overworld[ni];
        // The sliver for diagonals keeps straight journeys straight.
        const next = cost[cur] + 1 + (tile.visited ? getOverworldHazardTier(tile.biome) : 2) * 0.5 + (dx && dy ? 0.001 : 0);
        if (next < cost[ni]) {
          cost[ni] = next;
          parent[ni] = cur;
          open.add(ni);
        }
      }
    }
  }
  const path: GridPoint[] = [];
  for (let i = goal; i !== start && i !== -1; i = parent[i]) path.unshift({ x: i % OW_W, y: Math.floor(i / OW_W) });
  return path;
}

/** Says why a chosen destination cannot be walked to. Takes no time. */
export function performReportTravelBlocked(prev: TobGameState): TobGameState {
  if (prev.gameOver) return prev;
  const state = cloneForMutation(prev);
  pushLog(state, hasVisibleHostile(state) ? 'You cannot travel with hostiles in sight.' : 'You know of no clear way there.', 'info');
  return state;
}

export interface TravelTarget {
  key: string;
  label: string;
  note: string;
  x: number;
  y: number;
  dist: number;
}

/** Places the pilgrim already knows: in a zone, ways out, people, shrines, stores and loot; on the map, every marked site. */
export function getTravelTargets(state: TobGameState): TravelTarget[] {
  bindStateMap(state);
  const out: TravelTarget[] = [];
  const onMap = state.viewMode === 'overworld';
  const fromX = onMap ? state.owX : state.player.x;
  const fromY = onMap ? state.owY : state.player.y;
  const add = (key: string, label: string, note: string, x: number, y: number) =>
    out.push({ key, label, note, x, y, dist: Math.max(Math.abs(x - fromX), Math.abs(y - fromY)) });
  if (onMap) {
    const markers = getQuestMarkers(state);
    for (const t of state.overworld) {
      const charted = typeof t.historicSiteSultanIdx === 'number' && Boolean(t.historicSiteRevealed || t.visited);
      // The map draws settlements and landmarks through the fog; only uncharted Sultan sites are secret.
      const quest = markers.find((m) => m.x === t.x && m.y === t.y);
      if (!charted && t.biome !== 'settlement' && !t.landmarkId && !quest) continue;
      const note = quest ? `Quest: ${quest.title}` : t.biome === 'settlement' ? 'Settlement' : t.landmarkId ? 'Landmark' : 'Sultan site';
      add(`ow-${t.x}-${t.y}`, t.name, `${note} · ${HAZARD_TIER_LABELS[getOverworldHazardTier(t.biome)]}`, t.x, t.y);
    }
  } else {
    const deeper = (state.subX ?? 1) === 1 && (state.subY ?? 1) === 1 &&
      getQuestMarkers(state).some((m) => m.x === state.owX && m.y === state.owY && (m.depth ?? 0) > state.depth);
    state.tiles.forEach((t, i) => {
      if (state.explored[i] !== 1) return;
      const x = i % MAP_W;
      const y = Math.floor(i / MAP_W);
      if (t.kind === 'stairs_down') add(`t${i}`, 'Stairs down', deeper ? 'Quest' : 'Way', x, y);
      else if (t.kind === 'stairs_up') add(`t${i}`, state.depth === 0 ? 'Overworld ridge' : 'Stairs up', 'Way', x, y);
      else if (t.kind === 'shrine') add(`t${i}`, 'Sultan Shrine', t.shrineInspected ? 'Read' : 'Unread', x, y);
      else if (t.container && !t.container.opened) {
        const meta = DUNGEON_CONTAINER_META[(t.feature ?? 'chest') as DungeonContainerKind];
        add(`t${i}`, meta?.name ?? 'Container', isContainerForbidden(state, t) ? 'Owned' : 'Unsearched', x, y);
      } else {
        const harvest = getHarvest(t);
        if (harvest) add(`t${i}`, harvest.label, 'Harvest', x, y);
      }
    });
    for (const e of state.enemies) {
      // Traders and elders keep to their posts, so they stay listed once out of sight.
      const seen = e.isMerchant ? state.explored : state.visible;
      if (seen[idxOf(e.x, e.y)] !== 1 || isHostileToPlayer(state, e) || e.isDormantBody) continue;
      add(e.id, e.name, getQuestInterest(state, e) === 'act' ? 'Quest' : e.isFollower ? 'Companion' : 'Person', e.x, e.y);
    }
    for (const it of state.groundItems) {
      if (it.x === undefined || it.y === undefined || state.visible[idxOf(it.x, it.y)] !== 1) continue;
      add(it.id, it.unidentified ? it.unidentifiedName ?? 'Strange Artifact' : it.name, it.ownerFaction ? 'Owned' : 'Item', it.x, it.y);
    }
  }
  const rank = (t: TravelTarget) => (t.note.startsWith('Quest') ? 0 : 1);
  return out.filter((t) => t.dist > 0).sort((a, b) => rank(a) - rank(b) || a.dist - b.dist || a.label.localeCompare(b.label));
}

export function getClickWalkPath(
  state: TobGameState,
  goalX: number,
  goalY: number
): GridPoint[] {
  bindStateMap(state);
  if (state.gameOver || state.viewMode !== 'local' || !inBounds(goalX, goalY)) return [];
  if (state.explored[idxOf(goalX, goalY)] !== 1) return [];

  const blocked = new Set<number>();
  for (const e of state.enemies) {
    if (!e.isFollower) blocked.add(idxOf(e.x, e.y));
  }

  return findHazardAwarePath(
    state.tiles,
    MAP_W,
    MAP_H,
    state.player.x,
    state.player.y,
    goalX,
    goalY,
    (tile) => {
      if (!tile) return false;
      // Plain doors open on a bump; the walker simply takes the same step again.
      if (tile.kind === 'door') return (tile.forceWallTurns ?? 0) <= 0;
      return isZoneTileWalkable(tile);
    },
    (tile) => {
      if (!tile) return 0;
      let cost = tile.kind === 'door' ? 1 : 0;
      if ((tile.fireTurns ?? 0) > 0) cost += 25;
      if (tile.liquid?.kind === 'lava') cost += 40;
      else if (tile.liquid?.kind === 'acid' && (tile.iceTurns ?? 0) <= 0) cost += 20;
      else if (tile.liquid?.kind === 'oil') cost += 5;
      return cost;
    },
    blocked
  );
}

// ============================================================================
// Phase 4.4: Domination Snap-Back Helpers
// ============================================================================
/** The player's real body while their mind is elsewhere, or null when they are home. */
export function getOriginalBody(state: TobGameState): TobActor | null {
  const id = state.domination?.originalBodyId;
  return id ? state.enemies.find((e) => e.id === id) ?? null : null;
}

/** Whoever the player really is: their dormant body while dominating, otherwise the player actor. */
function getPilotBody(state: TobGameState): TobActor {
  return getOriginalBody(state) ?? state.player;
}

export interface DominationStatus {
  hostName: string;
  bodyName: string;
  turnsLeft: number;
  bodyHp: number;
  bodyMaxHp: number;
  /** HP the body can still lose before pain breaks the tether. */
  painLeft: number;
}

export function getDominationStatus(state: TobGameState): DominationStatus | null {
  const body = getOriginalBody(state);
  if (!state.domination || !body) return null;
  const start = state.domination.bodyHpStart ?? body.hp;
  return {
    hostName: state.player.name,
    bodyName: body.name,
    turnsLeft: state.domination.turnsLeft,
    bodyHp: body.hp,
    bodyMaxHp: body.maxHp,
    painLeft: Math.max(0, getTetherPainThreshold(body.maxHp) - Math.max(0, start - body.hp)),
  };
}

/**
 * cloneForMutation() deep-copies the player but only shallow-copies everyone else. An actor
 * promoted to player mid-action still shares nested objects with the previous state, so copy
 * them before the turn loop edits them.
 */
function detachNestedRefs(actor: TobActor): TobActor {
  actor.attrs = { ...actor.attrs };
  actor.mutations = [...actor.mutations];
  actor.abilities = (actor.abilities ?? []).map((a) => ({ ...a }));
  actor.inventory = [...(actor.inventory ?? [])];
  if (actor.flasks) actor.flasks = { ...actor.flasks };
  if (actor.mealBuff) actor.mealBuff = { ...actor.mealBuff };
  if (actor.customMeal) actor.customMeal = { ...actor.customMeal };
  return actor;
}

function snapBackFromDomination(state: TobGameState, reason: string): boolean {
  const link = state.domination;
  if (!link) return false;
  const orig = getOriginalBody(state);
  if (!orig || orig.hp <= 0) {
    state.domination = null;
    return false;
  }
  const host = state.player;
  const hostDied = host.hp <= 0;
  const bankedXp = Math.max(0, host.xp - (link.hostXpStart ?? host.xp));
  host.xp -= bankedXp;

  const { nextPlayer, nextEnemies } = swapActorBodies(host, orig, state.enemies, false);
  state.player = detachNestedRefs(nextPlayer);
  state.enemies = nextEnemies;
  state.domination = null;
  // What they saw the host do, they hold against the host: the pilgrim walks away clean.
  let forgiven = 0;
  for (const e of state.enemies) {
    if (e.blamesHost !== host.id) continue;
    e.blamesHost = undefined;
    e.provoked = false;
    e.aiState = 'idle';
    e.lastSeenPlayer = null;
    forgiven++;
  }
  if (forgiven > 0) pushLog(state, `Those who saw the ${host.name} at it look for the ${host.name}, not for you.`, 'mutation');
  state.lockedTargetId = null;
  state.player.energy = Math.max(100, host.energy);

  if (hostDied) {
    state.enemies = state.enemies.filter((e) => e.id !== host.id);
    const worn = host.bodyParts.flatMap((bp) => (!bp.severed && bp.equipped ? [bp.equipped] : []));
    for (const it of [...worn, ...host.inventory]) state.groundItems.push({ ...it, x: host.x, y: host.y });
    const backlash = Math.min(Math.max(1, Math.round(state.player.maxHp * 0.1)), Math.max(0, state.player.hp - 1));
    state.player.hp -= backlash;
    state.player.hitFlash = 1;
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: `-${backlash} BACKLASH`, color: '#e879f9' });
  } else {
    // The evicted mind needs a moment before it can act on its grudge.
    host.stunTurns = Math.max(host.stunTurns ?? 0, 2);
    host.energy = 0;
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'RETURNED', color: '#e879f9' });
  }

  computeFov(state.tiles, state.player.x, state.player.y, getStateFovRadius(state), state.visible, state.explored);
  pushLog(state, reason, 'mutation');
  state.pendingAudio.push('mutation');
  if (bankedXp > 0) {
    state.player.xp += bankedXp;
    pushLog(state, `What you learned in the borrowed body comes home with you (+${bankedXp} XP).`, 'loot');
    settleLevelUps(state);
  }
  return true;
}

/** Ends the run, unless the body that just died was only a dominated host. Returns true if it ended. */
function killPlayer(state: TobGameState, cause: string): boolean {
  if (state.gameOver) return true;
  if (snapBackFromDomination(state, 'Host body destroyed! Your mind snaps violently back to your original frame.')) {
    return false;
  }
  state.gameOver = true;
  state.deathCause = cause;
  state.pendingAudio.push('death');
  return true;
}

function markMindTrapped(state: TobGameState): void {
  state.domination = null;
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'TETHER SEVERED', color: '#ef4444' });
  pushLog(state, 'Your original body has perished! You are permanently trapped in this host.', 'damage');
}

/** Area damage sweeps dead actors away as anonymous kills; your own corpse must drop your gear first. */
function resolveOriginalBodyDeath(state: TobGameState): void {
  const orig = getOriginalBody(state);
  if (orig && orig.hp <= 0) handleEnemyDeath(state, orig);
}

/** Breaks the tether if the empty body has been hurt badly enough, or no longer exists. */
function checkDominationTether(state: TobGameState): void {
  if (!state.domination || state.gameOver) return;
  const orig = getOriginalBody(state);
  if (!orig) {
    markMindTrapped(state);
    return;
  }
  const start = state.domination.bodyHpStart;
  if (start === undefined) {
    state.domination = { ...state.domination, bodyHpStart: orig.hp };
    return;
  }
  if (orig.hp > 0 && start - orig.hp >= getTetherPainThreshold(orig.maxHp)) {
    snapBackFromDomination(state, 'Something is hurting your body! Pain hauls your mind home.');
  }
}

function tickDominationTether(state: TobGameState): void {
  checkDominationTether(state);
  if (!state.domination || state.gameOver) return;
  // Reassign rather than decrement: the previous state shares this object.
  const turnsLeft = state.domination.turnsLeft - 1;
  state.domination = { ...state.domination, turnsLeft };
  if (turnsLeft <= 0) {
    snapBackFromDomination(state, 'Domination expires. Your consciousness snaps back to your original body.');
  } else if (turnsLeft === 5) {
    pushLog(state, 'The tether to your host is fraying (5 turns left).', 'info');
  }
}

/** The tether does not reach between zones: trying to leave returns the mind instead. */
function recallMindBeforeLeaving(prev: TobGameState): TobGameState | null {
  if (!prev.domination) return null;
  const state = cloneForMutation(prev);
  return snapBackFromDomination(state, 'The tether stretches past breaking at the edge of the zone, and you are dragged home.')
    ? state
    : null;
}

export function performReleaseDomination(prev: TobGameState): TobGameState {
  if (!prev.domination || prev.gameOver) return prev;
  const state = cloneForMutation(prev);
  snapBackFromDomination(state, 'You sever the psychic tether and return to your original body.');
  return state;
}

// ============================================================================
// Phase 5.1: Tactical Ergonomics & Spatial Melee Verbs
// ============================================================================
export function getLockedHostileTarget(state: TobGameState): TobActor | null {
  return getValidLockedTarget(state, idxOf, isHostileToPlayer);
}

export function getVisibleHostileCount(state: TobGameState): number {
  return getVisibleHostiles(state, idxOf, isHostileToPlayer).length;
}

export function performCycleTargetLock(prev: TobGameState): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  const state = cloneForMutation(prev);
  const next = cycleLockedTargetId(state, idxOf, isHostileToPlayer);
  if (!next) {
    state.lockedTargetId = null;
    pushLog(state, 'No visible hostiles to lock onto.', 'info');
    return state;
  }
  state.lockedTargetId = next.id;
  pushLog(
    state,
    `Target locked: ${next.name} (HP ${next.hp}/${next.maxHp} · AV ${getActorAV(next)} · DV ${getActorDV(next)}).`,
    'info'
  );
  return state;
}

export function performSetTargetLock(prev: TobGameState, targetId: string | null): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  const state = cloneForMutation(prev);
  state.lockedTargetId = targetId;
  return state;
}

export function performAttackNearest(prev: TobGameState): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  const locked = getValidLockedTarget(prev, idxOf, isHostileToPlayer);
  const hostiles = getVisibleHostiles(prev, idxOf, isHostileToPlayer);
  const target = locked ?? hostiles[0] ?? null;
  if (!target) {
    const s = cloneForMutation(prev);
    pushLog(s, 'No visible hostiles in range.', 'info');
    return s;
  }

  const dist = chebyshevDist(prev.player.x, prev.player.y, target.x, target.y);
  if (dist <= 1) {
    const state = cloneForMutation(prev);
    const live = state.enemies.find((e) => e.id === target.id);
    if (!live) return prev;
    state.lockedTargetId = live.id;
    resolveMeleeAttack(state, state.player, live);
    state.player.energy -= 100;
    advanceScheduler(state);
    return state;
  }

  const isOpen = (x: number, y: number): boolean => {
    if (!inBounds(x, y)) return false;
    const t = prev.tiles[idxOf(x, y)];
    if (!t || !isZoneTileWalkable(t)) return false;
    if (prev.enemies.some((e) => e.x === x && e.y === y)) return false;
    return true;
  };

  const step = pickApproachStep(
    prev.player.x,
    prev.player.y,
    target.x,
    target.y,
    isOpen,
    (gx, gy) => getClickWalkPath(prev, gx, gy)
  );

  if (!step) {
    const s = cloneForMutation(prev);
    s.lockedTargetId = target.id;
    pushLog(s, `No clear approach to ${target.name}.`, 'info');
    return s;
  }

  const moved = performMoveOrAttack(prev, step.x - prev.player.x, step.y - prev.player.y);
  if (moved !== prev) {
    moved.lockedTargetId = target.id;
  }
  return moved;
}

export function performCharge(
  prev: TobGameState,
  targetX?: number,
  targetY?: number
): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  const tooHeavy = refuseWhenOverburdened(prev, 'Charge');
  if (tooHeavy) return tooHeavy;
  const cd = prev.player.combatCooldowns?.charge ?? 0;
  if (cd > 0) {
    const s = cloneForMutation(prev);
    pushLog(s, `Charge is on cooldown (${cd}t).`, 'info');
    return s;
  }

  const state = cloneForMutation(prev);
  let target: TobActor | undefined;
  if (targetX != null && targetY != null) {
    target = state.enemies.find((e) => e.x === targetX && e.y === targetY && e.hp > 0);
  } else {
    const locked = getValidLockedTarget(state, idxOf, isHostileToPlayer);
    if (locked && chebyshevDist(state.player.x, state.player.y, locked.x, locked.y) >= 2 && chebyshevDist(state.player.x, state.player.y, locked.x, locked.y) <= 5) {
      target = locked;
    } else {
      target = getVisibleHostiles(state, idxOf, isHostileToPlayer).find((h) => {
        const d = chebyshevDist(state.player.x, state.player.y, h.x, h.y);
        return d >= 2 && d <= 5;
      });
    }
  }

  if (!target) {
    pushLog(state, 'Charge requires a hostile target 2–5 tiles away.', 'info');
    return state;
  }

  const landing = findChargeLandingTile(
    state.player.x,
    state.player.y,
    target.x,
    target.y,
    (x, y) => {
      if (!inBounds(x, y)) return false;
      const t = state.tiles[idxOf(x, y)];
      if (!t || !isZoneTileWalkable(t) || t.kind === 'shrine') return false;
      if (state.enemies.some((e) => e.x === x && e.y === y)) return false;
      return true;
    }
  );

  if (!landing) {
    pushLog(state, `Charge path to ${target.name} is obstructed or out of range (2–5 tiles).`, 'info');
    return state;
  }

  state.player.x = landing.x;
  state.player.y = landing.y;
  state.lockedTargetId = target.id;
  state.player.combatCooldowns = { ...(state.player.combatCooldowns ?? {}), charge: COMBAT_VERB_DEFS.charge.cooldown };
  computeFov(state.tiles, state.player.x, state.player.y, getStateFovRadius(state), state.visible, state.explored);
  const hasTreads = hasCybernetic(state.player, 'hydraulic_treads');
  const chargePV = hasTreads ? 4 : 2;
  state.recentPopups.push({ x: target.x, y: target.y, text: `CHARGE +${chargePV}PV`, color: '#facc15' });
  pushLog(
    state,
    hasTreads
      ? `Your Hydraulic Treads thunder into ${target.name} (+${chargePV} PV + piston impact)!`
      : `You CHARGE across the floor into ${target.name} (+2 PV)!`,
    'crit'
  );
  if (hasTreads && target.hp > 0) {
    const impact = randInt(state, 1, 6);
    target.hp -= impact;
    target.hitFlash = 1;
    state.recentPopups.push({ x: target.x, y: target.y, text: `-${impact} TREAD`, color: '#38bdf8' });
    if (target.hp <= 0) handleEnemyDeath(state, target, state.player);
  }
  if (target.hp > 0) resolveMeleeAttack(state, state.player, target, chargePV, true);
  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}

export function performJuke(prev: TobGameState, dx: number, dy: number): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  const tooHeavy = refuseWhenOverburdened(prev, 'Juke');
  if (tooHeavy) return tooHeavy;
  const cd = prev.player.combatCooldowns?.juke ?? 0;
  if (cd > 0) {
    const s = cloneForMutation(prev);
    pushLog(s, `Juke is on cooldown (${cd}t).`, 'info');
    return s;
  }

  const nx = prev.player.x + dx;
  const ny = prev.player.y + dy;
  if (!inBounds(nx, ny)) return prev;
  const tile = prev.tiles[idxOf(nx, ny)];
  if (!tile || !isZoneTileWalkable(tile)) {
    const s = cloneForMutation(prev);
    pushLog(s, 'Cannot Juke into solid rock.', 'info');
    return s;
  }

  const state = cloneForMutation(prev);
  const occupant = state.enemies.find((e) => e.x === nx && e.y === ny);
  if (occupant) {
    swapPlacesWithPlayer(state, occupant);
    pushLog(state, `You JUKE and swap places with ${occupant.name} (free action)!`, 'combat');
  } else {
    state.player.x = nx;
    state.player.y = ny;
    pushLog(state, 'You JUKE cleanly into position (free action)!', 'combat');
  }

  state.player.combatCooldowns = { ...(state.player.combatCooldowns ?? {}), juke: COMBAT_VERB_DEFS.juke.cooldown };
  computeFov(state.tiles, state.player.x, state.player.y, getStateFovRadius(state), state.visible, state.explored);
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'JUKE', color: '#38bdf8' });
  state.pendingAudio.push('step');
  return state;
}

export function performDisarm(
  prev: TobGameState,
  targetX?: number,
  targetY?: number
): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  const cd = prev.player.combatCooldowns?.disarm ?? 0;
  if (cd > 0) {
    const s = cloneForMutation(prev);
    pushLog(s, `Disarm is on cooldown (${cd}t).`, 'info');
    return s;
  }

  const state = cloneForMutation(prev);
  let target: TobActor | undefined;
  if (targetX != null && targetY != null) {
    target = state.enemies.find(
      (e) => e.x === targetX && e.y === targetY && e.hp > 0 && chebyshevDist(state.player.x, state.player.y, e.x, e.y) <= 1
    );
  } else {
    const locked = getValidLockedTarget(state, idxOf, isHostileToPlayer);
    if (locked && chebyshevDist(state.player.x, state.player.y, locked.x, locked.y) <= 1) {
      target = locked;
    } else {
      target = getVisibleHostiles(state, idxOf, isHostileToPlayer).find(
        (h) => chebyshevDist(state.player.x, state.player.y, h.x, h.y) <= 1
      );
    }
  }

  if (!target) {
    pushLog(state, 'Disarm requires an adjacent enemy.', 'info');
    return state;
  }
  if (hasCybernetic(target, 'stabilizer_arm_locks')) {
    pushLog(state, `${target.name}'s Stabilizer Arm Locks refuse to release their weapon!`, 'info');
    state.recentPopups.push({ x: target.x, y: target.y, text: 'LOCKED', color: '#facc15' });
    return state;
  }

  state.lockedTargetId = target.id;
  state.player.combatCooldowns = { ...(state.player.combatCooldowns ?? {}), disarm: COMBAT_VERB_DEFS.disarm.cooldown };

  const atkRoll = randInt(state, 1, 20) + attrMod(getActorEffectiveAgi(state.player)) + 3;
  const defDC = 10 + attrMod(getActorEffectiveStr(target)) + Math.floor(target.level / 2);

  if (atkRoll < defDC) {
    state.recentPopups.push({ x: target.x, y: target.y, text: 'RESIST', color: '#94a3b8' });
    pushLog(state, `Your Disarm attempt against ${target.name} fails (${atkRoll} vs DC ${defDC}).`, 'info');
    state.pendingAudio.push('miss');
  } else {
    const armedPart = target.bodyParts.find(
      (bp) => !bp.severed && bp.slot === 'hand' && bp.equipped && bp.equipped.kind === 'weapon'
    );
    if (armedPart && armedPart.equipped) {
      const dropped: TobItem = { ...armedPart.equipped, x: target.x, y: target.y };
      armedPart.equipped = null;
      state.groundItems.push(dropped);
      state.recentPopups.push({ x: target.x, y: target.y, text: 'DISARMED!', color: '#f97316' });
      pushLog(state, `You DISARM ${target.name}! Their ${dropped.name} clatters to the floor!`, 'loot');
      state.pendingAudio.push('crit');
    } else if (isManufacturedWeaponName(target.naturalWeapon.name)) {
      const nw = target.naturalWeapon;
      const dropped: TobItem = {
        id: `disarm_${state.nextId++}`,
        name: nw.name,
        kind: 'weapon',
        slot: 'hand',
        glyph: '/',
        color: '#fbbf24',
        diceCount: nw.diceCount,
        diceSides: nw.diceSides,
        basePV: nw.basePV,
        maxPV: nw.maxPV,
        hitBonus: 1,
        weight: 4,
        valueDrams: Math.max(12, nw.basePV * 8 + nw.diceSides * 2),
        x: target.x,
        y: target.y,
        description: `Wrenched straight from ${target.name}'s grip.`,
      };
      target.naturalWeapon = {
        name: 'Unarmed Fists',
        diceCount: 1,
        diceSides: 3,
        basePV: 1,
        maxPV: 2,
      };
      state.groundItems.push(dropped);
      state.recentPopups.push({ x: target.x, y: target.y, text: 'DISARMED!', color: '#f97316' });
      pushLog(state, `You rip ${dropped.name} straight out of ${target.name}'s grip and drop it at their feet!`, 'loot');
      state.pendingAudio.push('crit');
    } else {
      target.stunTurns = Math.max(target.stunTurns ?? 0, 1);
      state.recentPopups.push({ x: target.x, y: target.y, text: 'STAGGER', color: '#f59e0b' });
      pushLog(state, `${target.name}'s ${target.naturalWeapon.name} cannot be disarmed, but you stagger them!`, 'combat');
      state.pendingAudio.push('hit');
    }
  }

  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}
