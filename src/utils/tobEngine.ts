/**
 * Caverns of Tob engine: the one door in. The rules live in ./tob/engine/ (see its README.md for which file
 * holds what); everything outside that folder imports from here.
 */
import {
  BLUEPRINT_MIN_INT,
  type BitTier,
  POWER_CELL_DEFS,
  type PowerCellKind,
  WEAPON_MOD_DEFS,
  type WeaponModKind,
  computeDisassembleYield,
  fitWeaponMod,
  getBlueprintCost,
  getCyberneticLicenseCost,
  getItemMods,
  getModClash,
  getUnmoddedName,
  getUsedLicensePoints,
  hydrateBitLocker,
  paySalvage,
  rollArtifactExamine,
  settleModdedItem,
} from './tob/tobArtifacts';
import { seatFloatingGear, syncActorDynamicAnatomy } from './tob/tobBuilds';
import { PHASE12_RECIPE_TEMPLATE_NAMES, type Phase12TinkerRecipeId } from './tob/tobCatalog';
import { buildCloningDraughtActor, cloneItemDeep, isActorUnderNormality, pickPolygelTarget } from './tob/tobChrono';
import { CALMED_BY_WATER, WATER_CALM_TURNS, WATER_INDIFFERENT, WATER_INSULT_REP } from './tob/tobCollisions';
import { type CookingIngredientChoice, type CookingTriggerId, compileCombinatorialMeal } from './tob/tobCooking';
import { PATROL_HATRED_THRESHOLD } from './tob/tobCrime';
import { isChromePyramid } from './tob/tobEndgame';
import { ALL_NON_PLAYER_FACTIONS, getFactionDisplayName, hydrateFactionRep } from './tob/tobFactions';
import { BOUND_LINE, MASK_LINE } from './tob/tobFugitive';
import { buildHologramDecoyActor } from './tob/tobGadgets';
import { enrichSultanRecords, stampHistoricSitesOnOverworld } from './tob/tobHistory';
import {
  ALL_LIQUID_KINDS,
  HARMFUL_LIQUIDS,
  LIQUID_DEFS,
  type LiquidKind,
  VESSEL_DEFS,
  type VesselKind,
  addLiquidToPool,
  describeVesselContents,
  drainVessel,
  fillVessel,
  getBoiledYield,
  getLegacyVesselFor,
  getMixtureSummary,
  getVesselDrams,
  getVesselFreeSpace,
  getVesselRefusal,
  isPotableLiquid,
  isVesselItem,
  isVolatileLiquid,
  isWaterLike,
  normalizeMixture,
  relabelVessel,
  repairVesselValue,
  takeLiquidFromPool,
} from './tob/tobLiquids';
import { SLATE_DECODE_INT, SLATE_NOTE_INT } from './tob/tobReactions';
import { RUST_CHANCE, RUST_REPAIR_COST, canScourRust, getRustServiceCost } from './tob/tobRust';
import {
  TOB_META_KEY,
  type TobCloudSyncResult,
  idbDeleteSave,
  idbReadSave,
  idbWriteSave,
  pullTobSaveFromSupabase,
  pushTobSaveKeepalive,
  pushTobSaveToSupabase,
} from './tob/tobStorage';
import { ACT3_STEP, SUMP_CHIME_TURNS } from './tob/tobSump';
import {
  type CompressedZoneRecord,
  compressZoneRecord,
  decompressZoneRecord,
  getSubScreenBiome,
  getSubScreenSeed,
  packBitArray,
  parseZoneCacheKey,
  unpackBitArray,
} from './tob/tobZones';
import type {
  AmmoKind,
  Attributes,
  BossId,
  CachedZone,
  CyberneticId,
  LongBladeStance,
  MealBuffId,
  MutationDef,
  MutationId,
  OverworldBiome,
  SkillId,
  TileCell,
  TinkerRecipeId,
  TobActor,
  TobGameState,
  TobItem,
  TobQuest,
} from './tob/engine/model';
import {
  LEGACY_MAP_H,
  LEGACY_MAP_W,
  MAP_H,
  MAP_W,
  type MapDims,
  bindMapDims,
  cloneForMutation,
  getActorAt,
  getMapDims,
  getZoneDims,
  hashSeed,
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
  withMapDims,
} from './tob/engine/core';
import {
  AMMO_LABELS,
  COOKING_RECIPES,
  CYBERNETIC_DEFS,
  MUTATION_DEFS,
  SKILL_DEFS,
  TINKER_RECIPES,
  grantSkill,
} from './tob/engine/defs';
import { ITEM_TEMPLATES, type ItemTemplate, SPRAY_A_BRAIN_TEXT } from './tob/engine/itemTemplates';
import {
  applyClairvoyanceToFov,
  canCraftTinkerRecipe,
  canHoldPowerCell,
  computeFov,
  findHeldItem,
  firesCells,
  getActorEffectiveEgo,
  getActorEffectiveInt,
  getBaseMutationRank,
  getBrainBrineBacklashChance,
  getHazardAvoidanceChance,
  getInstalledCybernetics,
  getItemWeight,
  getKnownTinkerRecipes,
  getStateFovRadius,
  hasCybernetic,
  hasLearnedTinkerRecipe,
  rollToughnessSave,
  rollWillpowerSave,
  rustActorGear,
  scanIntPassiveDetection,
  updateHeldItem,
} from './tob/engine/stats';
import { createItemFromTemplate } from './tob/engine/items';
import { isZoneTileWalkable } from './tob/engine/joinery';
import {
  type ZoneGenContext,
  bearsSeal,
  buildZoneGenContext,
  drinksBrineClean,
  generateStratumMap,
} from './tob/engine/worldgen';
import { getPsychicGlimmer } from './tob/engine/chargen';
import {
  canReadSlateHere,
  decodeSlateNearby,
  generateSultanHistory,
  layerLaterDeeds,
  revealHistoricSiteForSultan,
} from './tob/engine/sultans';
import { checkQuestProgress, migrateQuests } from './tob/engine/quests';
import { isEvicted, isShunnedByTowns } from './tob/engine/act3';
import { readLeaseMargin } from './tob/engine/sump';
import { isCherub } from './tob/engine/bosses';
import { provokeActor } from './tob/engine/towns';
import {
  type CrimeSceneInput,
  judgeStolenBreakup,
  registerAssault,
  reportCrime,
  warnBeforeTheft,
} from './tob/engine/crime';
import { absorbShock, clearBlastDead, handleEnemyDeath, settleLevelUps } from './tob/engine/combat';
import { checkShot, noteShot } from './tob/engine/missiles';
import { detonateCatalogGrenade, detonateChronoGrenade } from './tob/engine/grenades';
import { killPlayer, resolveOriginalBodyDeath } from './tob/engine/domination';
import { performEatCorpse } from './tob/engine/corpses';
import { corrodeWithAcid, meltContainer, raiseSteam, syncElectricalPool } from './tob/engine/chemistry';
import { advanceScheduler, hasVisibleHostile } from './tob/engine/scheduler';
import { REP_RULES, performActivateRecoiler } from './tob/engine/travel';
export type { CrimeKind, CrimeRecord } from './tob/tobCrime';
export type { FactionId, NonPlayerFactionId, RitualProtocol } from './tob/tobFactions';
export {
  ALL_NON_PLAYER_FACTIONS,
  FACTION_LABELS,
  FACTION_RITUAL_PROTOCOLS,
  areActorsHostile,
  getFactionDisplayName,
  getFactionStanding,
} from './tob/tobFactions';
export type { BitLocker, BitTier, PowerCellKind, WeaponModKind } from './tob/tobArtifacts';
export {
  POWER_CELL_DEFS,
  UI_MOD_ORDER,
  WEAPON_MOD_DEFS,
  computeDisassembleYield,
  getCyberneticLicenseCost,
  getItemMods,
  getUsedLicensePoints,
  hasItemMod,
} from './tob/tobArtifacts';
export type { FrontierOriginBiome, MerchantSpecialty, NpcServiceKind, SettlementId } from './tob/tobVillages';
export type { SultanDomain } from './tob/tobHistory';
export type { SpaceTimeVortex } from './tob/tobChrono';
export type { BarterQuote, BarterStatus, TradeTerms } from './tob/tobTrade';
export { MERCHANT_RESTOCK_TURNS, getTradeBuyPrice, getTradeSellPrice, getTradeStock } from './tob/tobTrade';
export type { CombatCooldowns, CombatVerbId } from './tob/tobCombat';
export { COMBAT_VERB_DEFS } from './tob/tobCombat';
export type { DominationLink } from './tob/tobMind';
export { COOKING_INGREDIENT_OPTIONS, compileCombinatorialMeal } from './tob/tobCooking';
export type { CookingIngredientChoice, CustomMealBuff } from './tob/tobCooking';
export type { GridPoint } from './tob/tobPathfinding';
export {
  ALL_LIQUID_KINDS,
  LIQUID_DEFS,
  VESSEL_DEFS,
  addLiquidToPool,
  describeVesselContents,
  getLiquidColor,
  getMixtureSummary,
  getVesselCapacity,
  getVesselDrams,
  isVesselItem,
  isVolatileLiquid,
} from './tob/tobLiquids';
export type { LiquidKind, LiquidMixture, TileLiquid, VesselKind } from './tob/tobLiquids';
export { getStoredCloudHandle, isCloudSyncAvailable, setStoredCloudHandle } from './tob/tobStorage';
export type { TobCloudSyncResult } from './tob/tobStorage';
export type {
  ActiveAbilityState,
  AmmoKind,
  Attributes,
  BodyPart,
  BodyPartSlot,
  BossId,
  CachedZone,
  CallingId,
  CasteId,
  CharacterBuildConfig,
  ContainerOwner,
  CookingRecipe,
  CyberneticDef,
  CyberneticId,
  DefectId,
  Genotype,
  IngredientKind,
  LandmarkId,
  LiquidPool,
  LogEntry,
  LogTone,
  LongBladeStance,
  MealBuff,
  MealBuffId,
  Morphotype,
  MutationDef,
  MutationId,
  OverworldBiome,
  OverworldTile,
  PlayMode,
  RoadOffer,
  SkillDef,
  SkillId,
  SkillTree,
  StartingVillageId,
  SultanRecord,
  SumpState,
  TileCell,
  TileFeature,
  TileKind,
  TinkerRecipe,
  TinkerRecipeId,
  TobActor,
  TobAudioCue,
  TobGameState,
  TobItem,
  TobQuest,
  WallMaterial,
  WeaponClass,
} from './tob/engine/model';
export {
  LEGACY_MAP_H,
  LEGACY_MAP_W,
  MAP_H,
  MAP_W,
  OW_H,
  OW_W,
  STRATUM_MAP_H,
  STRATUM_MAP_W,
  SURFACE_MAP_H,
  SURFACE_MAP_W,
  attrMod,
  bindMapDims,
  bindStateMap,
  getMapDims,
  getZoneDims,
  hashSeed,
  idxOf,
  inBounds,
  inferMapDims,
  isHostileToPlayer,
  isOpaqueTile,
  isSightBlocked,
  isWalkableTile,
  nextRand,
  owIdxOf,
  pickOne,
  pushLog,
  randInt,
  withMapDims,
} from './tob/engine/core';
export type { MapDims } from './tob/engine/core';
export {
  AMMO_LABELS,
  COOKING_RECIPES,
  CYBERNETIC_DEFS,
  MUTATION_DEFS,
  SKILL_DEFS,
  SKILL_TREE_LABELS,
  SKILL_TREE_ORDER,
  TINKER_RECIPES,
  hasArt,
  hasSkill,
  isSkillUnlockable,
} from './tob/engine/defs';
export { ITEM_TEMPLATES, SPRAY_A_BRAIN_TEXT } from './tob/engine/itemTemplates';
export {
  DEFAULT_KNOWN_TINKER_RECIPES,
  applyClairvoyanceToFov,
  buildBodyParts,
  canCraftTinkerRecipe,
  canHoldPowerCell,
  computeFov,
  computeLevelUpSpGain,
  getActorAV,
  getActorAmmoCount,
  getActorCarryCap,
  getActorCarryWeight,
  getActorDV,
  getActorEffectiveAgi,
  getActorEffectiveEgo,
  getActorEffectiveInt,
  getActorEffectiveQuickness,
  getActorEffectiveStr,
  getActorEffectiveTou,
  getActorEffectiveWil,
  getActorMoveCost,
  getActorMoveSpeed,
  getActorTinkerTier,
  getActorWeapon,
  getActorWeapons,
  getBaseMutationRank,
  getBrainBrineBacklashChance,
  getCurrentZoneBiome,
  getDiseaseExposureChance,
  getEffectiveMutationRank,
  getHazardAvoidanceChance,
  getInstalledCybernetics,
  getIntDetectionRadius,
  getItemWeight,
  getKnownTinkerRecipes,
  getMentalArmor,
  getMissileAmmoKind,
  getMutationRank,
  getOffhandTerms,
  getPassiveRegenInterval,
  getPlayerAmbientTemp,
  getPlayerBodyTempTarget,
  getPlayerFovRadius,
  getPlayerHeatThirstMultiplier,
  getPlayerThermalProtection,
  getRitualRecruitCost,
  getShotsLeft,
  getStateFovRadius,
  getStrengthBreachDamage,
  getSurfaceVisionModForState,
  hasCybernetic,
  hasEquippedWeaponClass,
  hasLearnedTinkerRecipe,
  hasRespiratorGear,
  hasThermalGear,
  inferWeaponClass,
  isActorThermallyDetected,
  isArmless,
  isOverburdened,
  isPlayerChilled,
  isPlayerLit,
  noteBurdenChange,
  resolveMentalContest,
  rollStrengthKnockbackResist,
  rollToughnessSave,
  rollWillpowerSave,
  scanIntPassiveDetection,
} from './tob/engine/stats';
export type { MentalContestResult, StatSaveResult, WeaponProfile } from './tob/engine/stats';
export { createItemFromTemplate, pickWeightedItemTemplate } from './tob/engine/items';
export { createBrinefatLamp, getMerchantRestockIn, getRoadKit, getTownAdvice } from './tob/engine/merchants';
export type { RoadKitLine } from './tob/engine/merchants';
export { HARVEST_DEFS, getHarvest, scaleForZoneSize } from './tob/engine/population';
export type { HarvestFeature } from './tob/engine/population';
export { getWallDig, getWallSmashRefusal } from './tob/engine/walls';
export { getSetPieceFrame } from './tob/engine/setPieces';
export {
  bearsSeal,
  buildZoneGenContext,
  drinksBrineClean,
  getOverworldTileName,
  getWildWaterKind,
} from './tob/engine/worldgen';
export {
  CALLING_DEFS,
  CASTE_DEFS,
  CHARACTER_PRESETS,
  CHARGEN_ATTR_KEYS,
  CHARGEN_ATTR_MAX,
  CHARGEN_ATTR_POOL,
  DEFAULT_BUILD,
  DEFECT_DEFS,
  MORPHOTYPE_DEFS,
  MUTATION_COSTS,
  PLAY_MODE_DEFS,
  STARTING_VILLAGE_DEFS,
  getChargenAttrBase,
  getChargenAttrSpent,
  getChargenStepCost,
  getDailyTobSeed,
  getMutationBudget,
  getMutationSpend,
  getPsychicGlimmer,
  makeBaseAttrs,
} from './tob/engine/chargen';
export type { CharacterPreset } from './tob/engine/chargen';
export { createInitialTobState } from './tob/engine/newGame';
export {
  canReadSlateHere,
  canTalkDown,
  chartDeepSump,
  getBodyRemarkFor,
  getBodyStandingWith,
  getMindPullOdds,
  getMindPullRefusal,
  getPilgrimMarks,
  getSultanSecretsIn,
  getTalkDownOdds,
  isFloorRelicFree,
  isSlateReadingSpot,
  layerLaterDeeds,
  performPullFourthName,
  performTalkDown,
  pickDeepSumpTile,
  pilgrimReadsMinds,
} from './tob/engine/sultans';
export {
  BODY_TEMP_MAX,
  BODY_TEMP_MIN,
  ENDGAME_PYLON_QUEST_ID,
  SCRY_SOUNDING_REACH,
  getKnownNames,
  getQuestInterest,
  getQuestMarkers,
  getQuestPlace,
  getQuestTask,
  getSultanTombDepth,
  getSultanTombRank,
  getTownGrudgeDays,
  isElderWaitingOnErrand,
  isQuestReady,
  isTownElder,
  performAskElder,
} from './tob/engine/quests';
export type { QuestMarker, QuestPlace } from './tob/engine/quests';
export {
  FENCED_PARCEL_REP,
  canOpenParcel,
  getContractOffer,
  getContractWith,
  getFenceOffer,
  getOpenContracts,
  getStolenGoodsOffer,
  getTownFence,
  performAbandonQuest,
  performFenceStolenGoods,
  performOpenParcel,
  performRequestQuest,
  performSellToFence,
  performToggleQuestMarker,
} from './tob/engine/contracts';
export type { StolenGoodsOffer } from './tob/engine/contracts';
export {
  getOpenContainer,
  isContainerForbidden,
  performCloseContainer,
  performStoreInContainer,
  performTakeFromContainer,
} from './tob/engine/containers';
export type { OpenContainerView } from './tob/engine/containers';
export {
  getAct3Quest,
  getBailiffPullRefusal,
  getKnownCounterSignatory,
  getLeaseFragmentCount,
  getMachineOrderRefusal,
  getSumpSeals,
  isEvicted,
  isFloodRun,
  isInDeepSump,
  isShunnedByTowns,
  performOrderMachine,
  performPullCounterSignatory,
} from './tob/engine/act3';
export {
  getClearanceOffer,
  getSumpStratumHere,
  getVerdictLedger,
  getVerdictOutcomeOf,
  getVerdictRefusal,
  performBuyClearance,
  performDismissVerdictCard,
  performDismissVerdictPrompt,
  performResolveVerdict,
} from './tob/engine/sump';
export {
  CHERUB_REAP_COOLDOWN,
  CHERUB_REAP_DAMAGE,
  CHERUB_REAP_PHASE2_BONUS,
  PYRAMID_LOCK_TURNS,
  PYRAMID_SHIELD_REST,
  getCherubReapTiles,
  getPyramidSalvoTiles,
  getStrikeTurn,
  getTelegraphedTiles,
  getTelegraphs,
  isCherub,
} from './tob/engine/bosses';
export {
  PYLON_DEAF_LINE,
  getEpitaphInput,
  getPylonMissing,
  performDismissPylonPrompt,
  performDismissVictory,
  performResolvePylon,
} from './tob/engine/endings';
export {
  canStepPast,
  canTradeWith,
  getCrimeRecord,
  getNpcProfile,
  getRoutineOf,
  isAtWork,
  isInSettlementTown,
  isPlayerOathbreaker,
  performEndTalk,
  performLeaveTrade,
  performNpcService,
  performOpenTrade,
  performStepPast,
} from './tob/engine/towns';
export type { NpcProfile } from './tob/engine/towns';
export {
  getLiftOdds,
  getLiftRefusal,
  getNpcSpotRange,
  getSleepersInEarshot,
  isPilgrimInShadow,
  performLift,
} from './tob/engine/stealth';
export {
  canBarterWith,
  getTradeTerms,
  performBarterTrade,
  performWaterRitual,
  quoteBarterTrade,
} from './tob/engine/trade';
export {
  getArtOffersFrom,
  getFourthNameRefusal,
  getLessonsFrom,
  getNextSecretFrom,
  getTeachLineFor,
  isHostKin,
  performAskForTrial,
  performLearnArt,
  performRitualBuyFourthName,
  performRitualBuySecret,
  performRitualLearnSchematic,
  performRitualLearnSkill,
  performRitualRecruit,
  performRitualShareLore,
} from './tob/engine/rituals';
export type { ArtOffer } from './tob/engine/rituals';
export { attemptDismember, performSpendAttribute, resolveHostileMentalAttack } from './tob/engine/combat';
export {
  checkShot,
  getAimCandidate,
  getPlayerMissileWeapon,
  performFireMissile,
  performToggleSprint,
} from './tob/engine/missiles';
export type { ShotCheck } from './tob/engine/missiles';
export { performThrowGrenade } from './tob/engine/grenades';
export { performUseAbility } from './tob/engine/powers';
export { getDominationStatus, getOriginalBody, performReleaseDomination } from './tob/engine/domination';
export type { DominationStatus } from './tob/engine/domination';
export {
  getLockedHostileTarget,
  getVisibleHostileCount,
  performAttackNearest,
  performCharge,
  performCycleTargetLock,
  performDisarm,
  performJuke,
  performSetTargetLock,
} from './tob/engine/tactics';
export {
  COMPANION_ORDER_LABELS,
  canTakeFrom,
  getCompanionBar,
  getCompanionOrder,
  getCompanionWorn,
  getCompanions,
  performGiveToCompanion,
  performPassAmmo,
  performTakeFromCompanion,
  performToggleCompanionHold,
  previewGift,
} from './tob/engine/companions';
export type { CompanionOrder, GiftVerdict } from './tob/engine/companions';
export {
  getCorpseFreshness,
  getCorpseThrowRange,
  getSprayRefusal,
  performButcherCorpse,
  performEatCorpse,
  performSprayABrain,
  performThrowItem,
} from './tob/engine/corpses';
export { hasVisibleHostile } from './tob/engine/scheduler';
export { isOpenDoorway, performCloseDoor } from './tob/engine/doors';
export {
  REST_MAX_TURNS,
  REST_THIRST_CRITICAL,
  getRestBlocker,
  performDropItem,
  performMoveOrAttack,
  performPickup,
  performRest,
  performWait,
} from './tob/engine/actions';
export type { RestTarget } from './tob/engine/actions';
export {
  buildRoadPressure,
  getOverworldLostChance,
  isSandEdge,
  performActivateRecoiler,
  performEnterHere,
  performEnterZone,
  performExitToOverworld,
  performOverworldMove,
  performPassBy,
  performStairs,
} from './tob/engine/travel';
export {
  getAutoExploreStep,
  getAutoExploreStopReason,
  getClickWalkPath,
  getOverworldTravelPath,
  getTravelPath,
  getTravelTargets,
  performAutoExploreStep,
  performReportAutoExploreStop,
  performReportTravelBlocked,
} from './tob/engine/explore';
export type { TravelTarget } from './tob/engine/explore';
export { describeTile, getThreatRating } from './tob/engine/look';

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
  // Saves from before the retinue stopped doubling hold the same follower many times over: keep one of each.
  const oneEach = (list: TobActor[]): TobActor[] => {
    const seen = new Set<string>();
    return list.filter((a) => !a.isFollower || (!seen.has(a.id) && Boolean(seen.add(a.id))));
  };
  s.enemies = oneEach((s.enemies || []).map(hydrateActor));
  s.retinue = oneEach((s.retinue || []).map(hydrateActor));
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

export function getCostBar(player: TobActor, bits: number, tier: BitTier, count: number): string | null {
  if ((player.bits ?? 0) < bits) return `Needs ${bits} bits`;
  if (!paySalvage(player.bitLocker, tier, count)) return `Needs ${count} ${tier} salvage: scrap something finer`;
  return null;
}

export function payTinkerCost(player: TobActor, bits: number, tier: BitTier, count: number): void {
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
export function ensureBecomingNook(state: TobGameState): void {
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

export function triggerUnstableGenomeMutation(state: TobGameState): void {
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
