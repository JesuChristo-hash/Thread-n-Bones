import { ARTS } from '../utils/tob/tobArts';
import { isKnownStolen } from '../utils/tob/tobCollisions';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Compass,
  Droplets,
  Eye,
  Hand,
  Hourglass,
  HeartHandshake,
  LogOut,
  Map as MapIcon,
  Menu,
  Volume2,
  Shield,
  Swords,
  BookOpen,
  Users,
  Cpu,
  Flame,
} from 'lucide-react';
import { ChiptuneAudio, playSound } from '../audio/ChiptuneAudio';
import { TobEffectsLayer } from './TobEffectsLayer';
import { ENDING_CONSEQUENCES, FOURTH_NAME_PATH_LABELS } from '../utils/tob/tobEndings';
import { getCamera, getViewBounds, isTileInView, screenToTile, TobCamera, tileToScreen } from '../utils/tob/tobCamera';
import { ABILITY_SLOTS, ActionCellSpec, formatDice, shortWeaponName, TobActionBar } from './TobActionBar';
import {
  CharacterBuildConfig,
  createInitialTobState,
  CYBERNETIC_DEFS,
  CyberneticId,
  DEFAULT_BUILD,
  describeTile,
  ALL_NON_PLAYER_FACTIONS,
  FACTION_LABELS,
  FactionId,
  getFactionDisplayName,
  Genotype,
  getActorAV,
  getActorDV,
  getActorWeapons,
  getPlayerMissileWeapon,
  getAutoExploreStep,
  performAutoExploreStep,
  getTravelPath,
  getTravelTargets,
  getOverworldTravelPath,
  performReportTravelBlocked,
  performSpendAttribute,
  performToggleCompanionHold,
  getCompanionOrder,
  COMPANION_ORDER_LABELS,
  getCompanions,
  getOverworldLostChance,
  isSandEdge,
  getRoadKit,
  getTownAdvice,
  getHarvest,
  performReportAutoExploreStop,
  hasVisibleHostile,
  checkShot,
  getAimCandidate,
  idxOf,
  inBounds,
  isHostileToPlayer,
  canTalkDown,
  getCrimeRecord,
  isPlayerOathbreaker,
  LiquidKind,
  LogTone,
  bindStateMap,
  getMapDims,
  MUTATION_DEFS,
  MutationId,
  OW_H,
  OW_W,
  owIdxOf,
  performBarterTrade,
  performEnterHere,
  performPassBy,
  performExitToOverworld,
  performMoveOrAttack,
  performOverworldMove,
  performPickup,
  performCloseDoor,
  getThreatRating,
  isOpenDoorway,
  isContainerForbidden,
  performStairs,
  performUnequipPart,
  performUseAbility,
  performUseOrEquipItem,
  performDisassembleItem,
  isScrapJunk,
  SCRAP_JUNK_MAX_VALUE,
  performScrapAllJunk,
  performToggleAutoLootFilter,
  performExamineItem,
  performFireMissile,
  performModItem,
  performSwapPowerCell,
  POWER_CELL_DEFS,
  PowerCellKind,
  performReverseEngineerItem,
  performBuildBlueprint,
  computeDisassembleYield,
  canHoldPowerCell,
  getActorEffectiveAgi,
  getActorEffectiveStr,
  getActorEffectiveTou,
  getBlueprintBar,
  getLearnedBlueprints,
  getModBar,
  getPowerCellBar,
  getReverseEngineerBar,
  getShotsLeft,
  performRedeemCreditWedge,
  UI_MOD_ORDER,
  WEAPON_MOD_DEFS,
  getItemMods,
  getCyberneticLicenseCost,
  getUsedLicensePoints,
  performRequestQuest,
  performAbandonQuest,
  performToggleQuestMarker,
  type TobQuest,
  getContractOffer,
  getContractWith,
  getKnownNames,
  getOpenContracts,
  getQuestInterest,
  getQuestMarkers,
  getQuestPlace,
  getQuestTask,
  isQuestReady,
  performThrowItem,
  performSprayABrain,
  performButcherCorpse,
  getCorpseFreshness,
  getCorpseThrowRange,
  performUnlockSkill,
  performCycleStance,
  getActorAmmoCount,
  getMissileAmmoKind,
  AMMO_LABELS,
  SKILL_DEFS,
  SKILL_TREE_LABELS,
  SKILL_TREE_ORDER,
  isSkillUnlockable,
  SkillId,
  performToggleSprint,
  performReleaseDomination,
  getDominationStatus,
  getBaseMutationRank,
  performWait,
  performRest,
  getRestBlocker,
  getPlayerAmbientTemp,
  getPlayerHeatThirstMultiplier,
  isPlayerChilled,
  performWaterRitual,
  TobAudioCue,
  clearTobSave,
  getTobSaveMeta,
  loadTobGame,
  saveTobGame,
  TobActor,
  TobItem,
  TobGameState,
  TobSaveMeta,
  COOKING_RECIPES,
  getInstalledCybernetics,
  hasCybernetic,
  isAdjacentToBecomingNook,
  performCookMeal,
  performPourLiquid,
  performFillVessel,
  performDrinkVessel,
  performBoilBrackish,
  getOverworldTileName,
  BOIL_TURNS_PER_DRAM,
  performSplashLiquid,
  getCarriedLiquidDrams,
  SPLASH_RANGE,
  PHIAL_THROW_RANGE,
  VESSEL_DEFS,
  isVesselItem,
  isVolatileLiquid,
  getVesselDrams,
  getVesselCapacity,
  isOpaqueTile,
  performInstallCybernetic,
  performUninstallCybernetic,
  isActorThermallyDetected,
  performDismissVictory,
  performDismissPylonPrompt,
  performDismissVerdictPrompt,
  performDismissVerdictCard,
  performResolveVerdict,
  getVerdictOutcomeOf,
  bearsSeal,
  isFloodRun,
  getVerdictRefusal,
  performResolvePylon,
  getPylonMissing,
  PYLON_DEAF_LINE,
  getTelegraphedTiles,
  getKnownCounterSignatory,
  getStrikeTurn,
  getSultanSecretsIn,
  TINKER_RECIPES,
  getMutationRank,
  getNpcProfile,
  performUpgradeOrLearnMutation,
  performCraftTinkerItem,
  performNpcService,
  PlayMode,
  Morphotype,
  CallingId,
  CasteId,
  DefectId,
  StartingVillageId,
  PLAY_MODE_DEFS,
  MORPHOTYPE_DEFS,
  CALLING_DEFS,
  CASTE_DEFS,
  DEFECT_DEFS,
  MUTATION_COSTS,
  STARTING_VILLAGE_DEFS,
  CHARACTER_PRESETS,
  CHARGEN_ATTR_KEYS,
  CHARGEN_ATTR_POOL,
  CHARGEN_ATTR_MAX,
  getChargenAttrBase,
  getChargenAttrSpent,
  getChargenStepCost,
  getMutationBudget,
  getMutationSpend,
  getDailyTobSeed,
  getPsychicGlimmer,
  makeBaseAttrs,
  saveTobCheckpoint,
  loadTobCheckpoint,
  hasTobCheckpoint,
  clearTobCheckpoint,
  Attributes,
  FACTION_RITUAL_PROTOCOLS,
  performRitualShareLore,
  performRitualBuySecret,
  performRitualLearnSkill,
  performRitualRecruit,
  getActorCarryWeight,
  getActorCarryCap,
  isOverburdened,
  noteBurdenChange,
  getItemWeight,
  getTradeBuyPrice,
  getTradeSellPrice,
  getTradeStock,
  getTradeTerms,
  getTownFence,
  getLiftRefusal,
  getLiftOdds,
  getRoutineOf,
  isAtWork,
  performLift,
  getMerchantRestockIn,
  canBarterWith,
  quoteBarterTrade,
  getRitualRecruitCost,
  loadTobGameAsync,
  syncTobSaveToCloud,
  loadTobSaveFromCloud,
  getStoredCloudHandle,
  setStoredCloudHandle,
  isCloudSyncAvailable,
  COOKING_INGREDIENT_OPTIONS,
  ALL_LIQUID_KINDS,
  LIQUID_DEFS,
  CookingIngredientChoice,
  compileCombinatorialMeal,
  performCookCustomMeal,
  getClickWalkPath,
  GridPoint,
  syncTobSaveFromCloudIfNewer,
  syncTobSaveOnExit,
  COMBAT_VERB_DEFS,
  getLockedHostileTarget,
  getVisibleHostileCount,
  performCycleTargetLock,
  performAttackNearest,
  performCharge,
  performJuke,
  performDisarm,
  getActorEffectiveQuickness,
  getActorMoveSpeed,
  getActorEffectiveEgo,
  getActorEffectiveInt,
  getActorEffectiveWil,
  getMentalArmor,
  canCraftTinkerRecipe,
  hasLearnedTinkerRecipe,
  getActorTinkerTier,
  getOpenContainer,
  performCloseContainer,
  performEndTalk,
  performLeaveTrade,
  performDropItem,
  performOpenParcel,
  canOpenParcel,
  performRepairRust,
  getRustRepairBar,
  getRustedGear,
} from '../utils/tobEngine';
import { SECRET_KINDS } from '../utils/tob/tobSecrets';
import { TobContainerWindow } from './TobContainerWindow';
import { getBodyRegions, getPackSection, PACK_SECTIONS, PackSectionId } from '../utils/tob/tobEquipment';
import { RUST_REPAIR_COST, describeRustPenalty, getRustPenalty, isRustProne } from '../utils/tob/tobRust';
import { TobTalkCard } from './TobTalkCard';
import {
  getCreatureLore,
  getItemLore,
  getMutationLore,
  getItemProvenance,
  getTerrainLore,
  getOverworldLore,
} from '../utils/tob/tobLore';
import { getTobTime, formatClockReadout, formatTobDate, TURNS_PER_HOUR } from '../utils/tob/tobTime';
import { DUNGEON_CONTAINER_META, DungeonContainerKind } from '../utils/tob/tobLoot';
import { HAZARD_TIER_LABELS, PATROL_HATRED_THRESHOLD, getOverworldHazardTier } from '../utils/tob/tobCrime';
import { GRUDGE_FADE_PER_DAY } from '../utils/tob/tobFactions';
import { TobCompanionWindow } from './TobCompanionWindow';
import { REMAPPABLE_KEYS, TobKeymap, bindKey, isAssignableKey, keyForAction, parseKeymap, translateKey } from '../utils/tob/tobKeymap';
import { getBoiledYield, getVesselBlurb } from '../utils/tob/tobLiquids';
import { ROAD_KIT_MAX_LEVEL } from '../utils/tob/tobRoadKit';
import {
  ACTOR_RASTER_W,
  ACTOR_RASTER_H,
  ActorSpriteInput,
  buildActorPortraitRects,
  drawActorSpriteOnCanvas,
  resolveActorVisual,
} from '../utils/tob/tobActorSprites';
import {
  artSeedFromString,
  drawOverworldMarkers,
  drawOverworldTerrain,
  getOverworldArtKey,
  OverworldArtView,
} from '../utils/tob/tobOverworldArt';
import { FLOOD_VERDICT_PROMPT, getAct3StepsDone, VERDICT_CONSEQUENCES, VERDICT_PROMPT, VERDICT_SUMMARY, VERDICT_TITLES, type SumpVerdict } from '../utils/tob/tobSump';
import { BREACH_PROMPT, FUGITIVE_BLURB, FUGITIVE_BODY, FUGITIVE_LOCKED, FUGITIVE_NAME, FUGITIVE_VERDICT_PROMPT } from '../utils/tob/tobFugitive';
import { readTobUnlocks, unlockFugitive } from '../utils/tob/tobUnlocks';
import { ACT2_STEP, ACT2_STEP_DONE, CONTRACT_ABANDON_REP, CONTRACT_KIND_LABELS, MAIN_STEP, MAIN_STEP_DONE, MAX_OPEN_CONTRACTS, PylonEnding, describeWay } from '../utils/tob/tobQuests';
import type { OverworldBiome } from '../utils/tobEngine';
import {
  drawLocalGroundItemOnCanvas,
  drawLocalTileOnCanvas,
  drawOpenDoorwayOnCanvas,
  localArtSeedFromString,
} from '../utils/tob/tobLocalTiles';

export interface CavernsOfTobScreenProps {
  onExit: () => void;
}

const TILE_W = 22;
/** Phase 22: a held key steps at most this often; OS key-repeat is faster than a turn can render. */
const HELD_KEY_STEP_MS = 80;
const TILE_H = 26;
/** Phase 24A: the playfield shows this many tiles; larger maps scroll under a camera (tobCamera). */
const VIEW_COLS = 40;
const VIEW_ROWS = 25;
const CANVAS_W = VIEW_COLS * TILE_W;
const CANVAS_H = VIEW_ROWS * TILE_H;

const LIQUID_COLORS: Record<LiquidKind, string> = {
  water: '#38bdf8',
  brackish_water: '#6b8f71',
  blood: '#dc2626',
  oil: '#78716c',
  acid: '#a3e635',
  cloning_draught: '#f472b6',
  neutron_flux: '#e879f9',
  lava: '#f97316',
  warm_static: '#2dd4bf',
};

const LOG_TONE_CLASS: Record<LogTone, string> = {
  info: 'text-[#cde0e4]',
  combat: 'text-[#fde68a]',
  crit: 'text-[#fbbf24] font-bold',
  damage: 'text-[#f87171]',
  loot: 'text-[#4ade80]',
  system: 'text-[#5eead4]',
  mutation: 'text-[#d8b4fe]',
  water: 'text-[#38bdf8]',
};

const ALL_MUTATIONS = Object.keys(MUTATION_DEFS) as MutationId[];
const EMPTY_TRADE_OFFER: { buyIds: string[]; sellIds: string[] } = { buyIds: [], sellIds: [] };
const ALL_CYBERNETICS = Object.keys(CYBERNETIC_DEFS) as CyberneticId[];
const DISPLAY_FACTIONS: Array<Exclude<FactionId, 'player'>> = ALL_NON_PLAYER_FACTIONS;

function dirArrow(dx: number, dy: number): string {
  const sx = Math.sign(dx);
  const sy = Math.sign(dy);
  if (sx === 0 && sy === 0) return '·';
  if (sx === 0 && sy < 0) return '↑';
  if (sx > 0 && sy < 0) return '↗';
  if (sx > 0 && sy === 0) return '→';
  if (sx > 0 && sy > 0) return '↘';
  if (sx === 0 && sy > 0) return '↓';
  if (sx < 0 && sy > 0) return '↙';
  if (sx < 0 && sy === 0) return '←';
  return '↖';
}


// Actor sprites are rasterized and cached natively in src/utils/tob/tobActorSprites.ts.

function playTobAudioCues(cues: TobAudioCue[]) {
  if (!cues.length) return;
  const unique = new Set(cues);
  try {
    if (unique.has('death')) {
      playSound('defeat');
      return;
    }
    if (unique.has('sever')) playSound('heavy_hit');
    if (unique.has('fire')) ChiptuneAudio.playPistolFire?.();
    if (unique.has('mutation')) ChiptuneAudio.playArcLanceFire?.(1.15, 0.55);
    if (unique.has('stairs')) playSound('stone_move');
    if (unique.has('crit')) {
      ChiptuneAudio.playHeadshotHit?.(unique.has('kill'));
    } else if (unique.has('kill')) {
      ChiptuneAudio.playEnemyHit?.(true);
    } else if (unique.has('hit')) {
      ChiptuneAudio.playEnemyHit?.(false);
    } else if (unique.has('clang')) {
      playSound('armor');
    } else if (unique.has('miss')) {
      playSound('whoosh');
    }
    if (unique.has('hurt')) ChiptuneAudio.playPlayerHurt?.();
    if (unique.has('drink')) playSound('blood_fill');
    else if (unique.has('pickup')) playSound('bone');
    else if (unique.has('step') && unique.size === 1) {
      ChiptuneAudio.playConcreteStep?.(0.92 + Math.random() * 0.16);
    }
  } catch {}
}


// ============================================================================
// Phase 14.1: Crisp 16x20 (+1px halo -> 18x22) Actor Portrait (SVG)
// Used in Chargen, HUD, Equipment, Inspect card, and Trade modal.
// ============================================================================
const ActorPortrait: React.FC<{ actor: ActorSpriteInput; size?: number }> = ({
  actor,
  size = 22,
}) => {
  const visual = resolveActorVisual(actor);
  const rects = buildActorPortraitRects(visual);
  const width = Math.max(10, Math.round((size * ACTOR_RASTER_W) / ACTOR_RASTER_H));
  return (
    <svg
      width={width}
      height={size}
      viewBox={`0 0 ${ACTOR_RASTER_W} ${ACTOR_RASTER_H}`}
      shapeRendering="crispEdges"
      style={{ opacity: visual.alpha }}
      className="shrink-0"
    >
      {rects.map((rect, i) => (
        <rect
          key={i}
          x={rect.x}
          y={rect.y}
          width={1}
          height={1}
          fill={rect.fill}
          fillOpacity={rect.opacity}
        />
      ))}
    </svg>
  );
};
const PilgrimPortrait = ActorPortrait;


// ============================================================================
// Phase 2.1: 12x12 Procedural Pixel World, Loot, & Bestiary Sprites
// ============================================================================
// Local 22x26 tiles, autotiled walls/liquids, flora, props & ground items live in src/utils/tob/tobLocalTiles.ts.

function renderGearComparison(item: TobItem, actor: TobActor): React.ReactNode {
  if (item.unidentified || (item.kind !== 'weapon' && item.kind !== 'armor') || !item.slot) {
    return null;
  }

  const equippedParts = actor.bodyParts.filter(
    (bp) => !bp.severed && bp.slot === item.slot && bp.equipped && bp.equipped.kind === item.kind
  );

  const shortLabel = (raw: string) =>
    raw
      .replace(/Lower Right|lower_r|r2/i, 'Low R')
      .replace(/Lower Left|lower_l|l2/i, 'Low L')
      .replace(/^r_|Right/i, 'R')
      .replace(/^l_|Left/i, 'L')
      .replace(/[_\s]*(Hand|Arm)/gi, '')
      .replace(/_2$/i, ' 2')
      .trim() || raw;

  const fmtDelta = (key: string, label: string, diff: number) => {
    if (diff === 0) return null;
    const pos = diff > 0;
    return (
      <span
        key={key}
        className={`px-1 py-0.5 text-[10px] font-bold border ${
          pos
            ? 'bg-[#092418] border-[#4ade80]/60 text-[#86efac]'
            : 'bg-[#2b1014] border-[#f87171]/60 text-[#fca5a5]'
        }`}
      >
        {label} {pos ? `+${diff}` : diff}
      </span>
    );
  };

  const isMultiSlot = item.slot === 'hand' || item.slot === 'arm';

  if (item.kind === 'weapon') {
    const pv = item.basePV ?? 4;
    const volley = Math.max(1, item.volley ?? 1);
    const dice = formatDice(item);
    const avg = volley * ((item.diceCount ?? 1) * (((item.diceSides ?? 4) + 1) / 2) + (item.dmgBonus ?? 0));

    return (
      <div className="flex flex-col gap-1 mt-1">
        <div className="flex flex-wrap items-center gap-1">
          <span className="px-1 py-0.5 text-[10px] bg-[#071419] border border-[#1f444f] text-[#cbd5e1]">
            {dice} &middot; PV {pv}
          </span>
          {item.offhand && (
            <span className="px-1 py-0.5 text-[10px] bg-[#0b1f27] border border-[#2c5d6b] text-[#5eead4]">Off-hand blade</span>
          )}
        </div>
        {equippedParts.map((bp) => {
          const eq = bp.equipped!;
          const eqPv = eq.basePV ?? 4;
          const eqAvg = Math.max(1, eq.volley ?? 1) * ((eq.diceCount ?? 1) * (((eq.diceSides ?? 4) + 1) / 2) + (eq.dmgBonus ?? 0));
          const pvDiff = pv - eqPv;
          const dmgDiff = Math.round((avg - eqAvg) * 10) / 10;
          return (
            <div key={bp.id} className="flex flex-wrap items-center gap-1">
              {isMultiSlot && (
                <span className="text-[9px] uppercase tracking-wider text-[#7fa4ad]">
                  vs {shortLabel(bp.label)}:
                </span>
              )}
              {fmtDelta(`${bp.id}-pv`, 'PV', pvDiff)}
              {fmtDelta(`${bp.id}-dmg`, 'DMG', dmgDiff)}
              {pvDiff === 0 && dmgDiff === 0 && (
                <span className="px-1 py-0.5 text-[10px] bg-[#0b1b21] border border-[#244e59] text-[#8cb0b8]">
                  same
                </span>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  const av = item.av ?? 0;
  const dv = item.dv ?? 0;
  const extras: string[] = [];
  if (item.maBonus) extras.push('MA ' + (item.maBonus > 0 ? '+' : '') + item.maBonus);
  if (item.intBonus) extras.push('INT ' + (item.intBonus > 0 ? '+' : '') + item.intBonus);
  if (item.wilBonus) extras.push('WIL ' + (item.wilBonus > 0 ? '+' : '') + item.wilBonus);
  if (item.touBonus) extras.push('TOU ' + (item.touBonus > 0 ? '+' : '') + item.touBonus);
  if (item.agiBonus) extras.push('AGI ' + (item.agiBonus > 0 ? '+' : '') + item.agiBonus);
  if (item.strBonus) extras.push('STR ' + (item.strBonus > 0 ? '+' : '') + item.strBonus);
  if (item.egoBonus) extras.push('EGO ' + (item.egoBonus > 0 ? '+' : '') + item.egoBonus);
  if (item.fovBonus) extras.push('FOV +' + item.fovBonus);
  if (item.quicknessBonus) extras.push('QN +' + item.quicknessBonus);
  if (item.moveSpeedBonus) extras.push('MS +' + item.moveSpeedBonus);
  if (item.aimBonus) extras.push('AIM +' + item.aimBonus);
  if (item.wayfinding) extras.push('LOST -' + Math.round(item.wayfinding * 100) + '%');
  if (item.respirator) extras.push('Respirator');
  if (item.thermalResist) extras.push('Insulated');
  return (
    <div className="flex flex-col gap-1 mt-1">
      <div className="flex flex-wrap items-center gap-1">
        <span className="px-1 py-0.5 text-[10px] bg-[#071419] border border-[#1f444f] text-[#cbd5e1]">
          AV {av >= 0 ? `+${av}` : av} &middot; DV {dv >= 0 ? `+${dv}` : dv}
        </span>
        {extras.length > 0 && (
          <span className="px-1 py-0.5 text-[10px] bg-[#0b1f27] border border-[#2c5d6b] text-[#5eead4]">
            {extras.join(' · ')}
          </span>
        )}
      </div>
      {equippedParts.map((bp) => {
        const eq = bp.equipped!;
        const avDiff = av - (eq.av ?? 0);
        const dvDiff = dv - (eq.dv ?? 0);
        return (
          <div key={bp.id} className="flex flex-wrap items-center gap-1">
            {isMultiSlot && (
              <span className="text-[9px] uppercase tracking-wider text-[#7fa4ad]">
                vs {shortLabel(bp.label)}:
              </span>
            )}
            {fmtDelta(`${bp.id}-av`, 'AV', avDiff)}
            {fmtDelta(`${bp.id}-dv`, 'DV', dvDiff)}
            {avDiff === 0 && dvDiff === 0 && (
              <span className="px-1 py-0.5 text-[10px] bg-[#0b1b21] border border-[#244e59] text-[#8cb0b8]">
                same
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

type EffectChip = { key: string; label: string; tone: string; title: string; passive?: boolean };

/** Wrapping effect tags that never clip: whatever does not fit collapses into a "+N" tag whose tooltip lists it. */
const EffectChips: React.FC<{ chips: EffectChip[] }> = ({ chips }) => {
  const boxRef = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(chips.length);
  const signature = chips.map((c) => c.key + c.label).join('|');
  React.useLayoutEffect(() => {
    setVisible(chips.length);
  }, [signature, chips.length]);
  React.useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box || visible < chips.length) return;
    const kids = Array.from(box.children) as HTMLElement[];
    const limit = box.clientHeight;
    const fit = kids.filter((k) => k.offsetTop + k.offsetHeight <= limit + 1).length;
    if (fit < chips.length) setVisible(Math.max(0, fit - 1));
  }, [visible, signature, chips.length]);
  if (chips.length === 0) {
    return <div className="flex-1 text-[10px] leading-[15px] text-[#5e8089]">Healthy</div>;
  }
  const hidden = chips.slice(visible);
  return (
    <div
      ref={boxRef}
      className="relative flex-1 min-w-0 min-h-0 flex flex-wrap content-start gap-1 overflow-hidden"
      title={chips.map((c) => `${c.label} - ${c.title}`).join('\n')}
    >
      {chips.slice(0, visible).map((c) => (
        <span
          key={c.key}
          className={`px-1 text-[10px] leading-[13px] border whitespace-nowrap ${c.passive ? '' : 'font-bold'}`}
          style={{ color: c.passive ? '#9ec2cb' : c.tone, borderColor: `${c.tone}99`, background: `${c.tone}1f` }}
        >
          {c.label}
        </span>
      ))}
      {hidden.length > 0 && (
        <span
          className="px-1 text-[10px] leading-[13px] border border-[#5eead4]/60 text-[#5eead4] font-bold whitespace-nowrap"
          title={hidden.map((c) => `${c.label} - ${c.title}`).join('\n')}
        >
          +{hidden.length}
        </span>
      )}
    </div>
  );
};

/** Action-bar names, at most ACTION_LABEL_MAX characters so they always fit; tooltips carry the full name. */
const ABILITY_BAR_LABELS: Partial<Record<MutationId, string>> = {
  light_manipulation: 'Light Beam',
  teleportation: 'Teleport',
  beguiling: 'Beguile',
  electrical_generation: 'Discharge',
  force_bubble: 'Bubble',
  phasing: 'Phase',
  domination: 'Dominate',
  temporal_fugue: 'Fugue',
  spore_bellows: 'Spores',
  dowsing: 'Dowse',
  kinetic_lash: 'Lash',
  dread_hymn: 'Dread Hymn',
  borrowed_years: 'Borrow Yrs',
  cryo_glands: 'Cryo',
  corrosive_gas: 'Gas Cloud',
  sunder_mind: 'Sunder',
  clairvoyance: 'Scry',
  mental_mirror: 'Mirror',
  force_wall: 'Force Wall',
};

/** Icon + keycap pill for the top ribbon; the tooltip carries the full name. */
const NavPill: React.FC<{
  icon: React.ReactNode;
  k: string;
  title: string;
  tone: string;
  active?: boolean;
  badge?: number;
  className?: string;
  onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
}> = ({ icon, k, title, tone, active, badge, className, onClick }) => (
  <button
    type="button"
    title={title}
    aria-label={title}
    onClick={onClick}
    className={`h-[18px] px-1 border flex items-center gap-1 text-[10px] leading-none font-bold cursor-pointer ${
      active ? 'bg-[#173d4a] border-[#5eead4]' : 'bg-[#0e2228] hover:bg-[#173640] border-[#2a5660]'
    } ${className ?? ''}`}
    style={{ color: tone }}
  >
    {icon}
    {badge ? <span className="text-[#fef08a]">{badge}</span> : null}
    <span className="text-[#fde047]">{k}</span>
  </button>
);

/** One "LABEL value" telemetry cell. */
const Stat: React.FC<{ k: string; tone?: string; title?: string; children: React.ReactNode }> = ({ k, tone, title, children }) => (
  <span className="text-[#7fa4ad]" title={title}>
    {k} <strong style={{ color: tone ?? '#ffffff' }}>{children}</strong>
  </span>
);

/** Share of the playfield width the docked inspect card (plus a tile of breathing room) covers. */
const INSPECT_CARD_SPAN = 0.28;

/**
 * Docks the inspect card on the half of the map away from the inspected tile. It only stays on the
 * tile's own half when the far side would bury the pilgrim and the near side would hide neither.
 */
function pickInspectCardSide(targetX: number, playerX: number, cam: TobCamera): 'left' | 'right' {
  const t = (targetX - cam.x + 0.5) / cam.cols;
  const p = (playerX - cam.x + 0.5) / cam.cols;
  const covers = (side: 'left' | 'right', at: number) =>
    side === 'left' ? at < INSPECT_CARD_SPAN : at > 1 - INSPECT_CARD_SPAN;
  const far = t >= 0.5 ? 'left' : 'right';
  const near = far === 'left' ? 'right' : 'left';
  return covers(far, p) && !covers(near, p) && !covers(near, t) ? near : far;
}

const TOB_MOTION_KEY = 'tob_motion';
const TOB_TIPS_SEEN_KEY = 'tob_first_tips_seen';
const TOB_KEYMAP_KEY = 'tob_keymap';
const ATTRIBUTE_ROWS: ReadonlyArray<[keyof Attributes, string]> = [
  ['str', 'Strength: melee penetration and how much you can carry'],
  ['agi', 'Agility: aim and dodge'],
  ['tou', 'Toughness: hit points for every level, and faster healing'],
  ['int', 'Intelligence: more skill points per level, and finding your way'],
  ['wil', 'Willpower: shorter cooldowns and a guarded mind'],
  ['ego', 'Ego: mental mutations and better prices'],
];

/** A Jacked gun on a power plant never runs dry. */
const shotsText = (n: number) => (Number.isFinite(n) ? String(n) : '∞');

type TobPanelId = 'inventory' | 'factions' | 'journal' | 'skills' | 'campfire' | 'nook' | 'band' | 'log';

/**
 * Phase 22: the character window. One tabbed shell over the core info screens; each tab is a view of an
 * existing panel (Equipment and Tinkering share the pack, Quests and Journal share the journal).
 */
type CharTab = 'skills' | 'equipment' | 'tinkering' | 'journal' | 'quests' | 'reputation' | 'log';
const CHAR_TABS: ReadonlyArray<{ id: CharTab; label: string; panel: TobPanelId; hotkey?: string; accent: string }> = [
  { id: 'skills', label: 'Skills', panel: 'skills', hotkey: 'k', accent: '#93c5fd' },
  { id: 'equipment', label: 'Equipment', panel: 'inventory', hotkey: 'i', accent: '#5eead4' },
  { id: 'tinkering', label: 'Tinkering', panel: 'inventory', accent: '#38bdf8' },
  { id: 'journal', label: 'Journal', panel: 'journal', accent: '#c084fc' },
  { id: 'quests', label: 'Quests', panel: 'journal', hotkey: 'j', accent: '#fde047' },
  { id: 'reputation', label: 'Reputation', panel: 'factions', hotkey: 'f', accent: '#fbbf24' },
  { id: 'log', label: 'Message Log', panel: 'log', accent: '#7fa4ad' },
];

/** The two verdicts the console shows this pilgrim, in key order. */
const getVerdictChoices = (game: TobGameState): SumpVerdict[] => (game.fugitive ? ['shatter', 'usurp'] : ['ratify', 'shatter']);

const VERDICT_TONES: Record<SumpVerdict, { label: string; box: string; list: string }> = {
  ratify: { label: 'Ratify the Lease', box: 'bg-[#0b241b] hover:bg-[#12382b] border-[#4ade80] text-[#bbf7d0]', list: 'text-[#9fd8b8]' },
  shatter: { label: 'Shatter the Ledger', box: 'bg-[#0d1c2b] hover:bg-[#142c44] border-[#38bdf8] text-[#bae6fd]', list: 'text-[#8cc4e0]' },
  usurp: { label: 'Usurp the Ledger', box: 'bg-[#1f1b0a] hover:bg-[#2e2810] border-[#facc15] text-[#fef08a]', list: 'text-[#dccf8a]' },
};

type CcRow = {
  key: string;
  kind: 'header' | 'option' | 'adjust' | 'input' | 'action';
  label: string;
  blurb?: string;
  right?: React.ReactNode;
  tag?: string;
  accent?: string;
  marker?: 'radio' | 'check';
  selected?: boolean;
  disabled?: boolean;
  advance?: boolean;
  onActivate?: () => void;
  onAdjust?: (delta: number) => void;
  inputValue?: string;
  placeholder?: string;
  onInput?: (value: string) => void;
  inspect?: { title: string; subtitle?: string; body: string; meta?: string };
};

const KeyHint: React.FC<{ k: string; children: React.ReactNode }> = ({ k, children }) => (
  <span className="flex items-center gap-1 whitespace-nowrap">
    <span className="px-1 border border-[#2f6370] bg-[#0b1c21] text-[#fde047]">{k}</span>
    <span className="text-[#8cb0b8]">{children}</span>
  </span>
);

export const CavernsOfTobScreen: React.FC<CavernsOfTobScreenProps> = ({ onExit }) => {
  const [phase, setPhase] = useState<'TITLE' | 'CHARGEN' | 'PLAYING'>('TITLE');
  const [saveMeta, setSaveMeta] = useState<TobSaveMeta | null>(() => getTobSaveMeta());
  const [showPauseMenu, setShowPauseMenu] = useState(false);
  const [showControlsGuide, setShowControlsGuide] = useState(false);
  const [showFirstTips, setShowFirstTips] = useState(false);
  const dismissFirstTips = useCallback(() => {
    setShowFirstTips(false);
    try {
      window.localStorage.setItem(TOB_TIPS_SEEN_KEY, '1');
    } catch {}
  }, []);
  const [showTitleAudio, setShowTitleAudio] = useState(false);
  const [bgmVol, setBgmVol] = useState<number>(() => {
    try {
      const audioAny = ChiptuneAudio as any;
      const live =
        audioAny.getMusicVolume?.() ??
        audioAny.getBgmVolume?.() ??
        audioAny.musicVolume ??
        audioAny.bgmVolume ??
        (document.querySelector('audio') as HTMLAudioElement | null)?.volume;
      if (typeof live === 'number' && Number.isFinite(live) && live >= 0 && live <= 1) {
        return live;
      }
      const raw = window.localStorage.getItem('tob_bgm_vol');
      if (raw !== null && raw !== '') {
        const v = Number(raw);
        if (Number.isFinite(v) && v >= 0 && v <= 1) return v;
      }
    } catch {}
    return 0.7;
  });
  const [sfxVol, setSfxVol] = useState<number>(() => {
    try {
      const audioAny = ChiptuneAudio as any;
      const live =
        audioAny.getSfxVolume?.() ??
        audioAny.getMasterVolume?.() ??
        audioAny.sfxVolume ??
        audioAny.masterVolume;
      if (typeof live === 'number' && Number.isFinite(live) && live >= 0 && live <= 1) {
        return live;
      }
      const raw = window.localStorage.getItem('tob_sfx_vol');
      if (raw !== null && raw !== '') {
        const v = Number(raw);
        if (Number.isFinite(v) && v >= 0 && v <= 1) return v;
      }
    } catch {}
    return 0.8;
  });
  const [build, setBuild] = useState<CharacterBuildConfig>(DEFAULT_BUILD);

  const [game, setGame] = useState<TobGameState>(() => createInitialTobState(undefined, DEFAULT_BUILD));

  // Unified dynamic BGM router: handles audio unlock, overlay unduck, and biome/landmark/depth transitions
  useEffect(() => {
    const startDesiredTrack = () => {
      if (bgmVol <= 0) return;
      try {
        if (!ChiptuneAudio.ctx) ChiptuneAudio.init();
        if (ChiptuneAudio.ctx?.state === 'suspended') {
          void ChiptuneAudio.ctx.resume().catch(() => {});
        }
        ChiptuneAudio.setOverlayDuck?.(false);

        let desired = 'caverns-of-tob';
        let play = () => ChiptuneAudio.playCavernsOfTob?.(1.4);

        if (phase === 'PLAYING' && game.viewMode !== 'overworld') {
          const tile = game.overworld[owIdxOf(game.owX, game.owY)];
          const biome = tile?.biome;
          const landmark = tile?.landmarkId;

          if (landmark === 'spindle_spire') {
            desired = 'caverns-of-tob-spindle';
            play = () => ChiptuneAudio.playCavernsOfTobSpindle?.(1.6);
          } else if (landmark === 'golgotha_pit') {
            desired = 'caverns-of-tob-abyss';
            play = () => ChiptuneAudio.playCavernsOfTobAbyss?.(1.6);
          } else if (landmark === 'rust_wells') {
            desired = 'caverns-of-tob-deep';
            play = () => ChiptuneAudio.playCavernsOfTobDeep?.(1.5);
          } else if (game.depth === 0 && biome === 'salt_canyons') {
            desired = 'caverns-of-tob-deep';
            play = () => ChiptuneAudio.playCavernsOfTobDeep?.(1.6);
          } else if (game.depth === 0 && biome === 'settlement') {
            desired = 'caverns-of-tob-oasis';
            play = () => ChiptuneAudio.playCavernsOfTobOasis?.(1.4);
          } else if (game.depth === 0 && (biome === 'kiln_ruins' || biome === 'glass_steppe')) {
            desired = 'caverns-of-tob-kiln';
            play = () => ChiptuneAudio.playCavernsOfTobKiln?.(1.5);
          } else if (game.depth === 0 && biome === 'bone_jungle') {
            desired = 'caverns-of-tob-jungle';
            play = () => ChiptuneAudio.playCavernsOfTobJungle?.(1.5);
          } else if (game.depth >= 3) {
            desired = 'caverns-of-tob-abyss';
            play = () => ChiptuneAudio.playCavernsOfTobAbyss?.(1.6);
          } else if (game.depth >= 1) {
            desired = 'caverns-of-tob-deep';
            play = () => ChiptuneAudio.playCavernsOfTobDeep?.(1.6);
          }
        }

        if (ChiptuneAudio.currentTrack === desired) return;
        play();
      } catch {}
    };

    startDesiredTrack();

    const unlockOnInteract = () => {
      startDesiredTrack();
    };
    window.addEventListener('pointerdown', unlockOnInteract, { once: true });
    window.addEventListener('keydown', unlockOnInteract, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlockOnInteract);
      window.removeEventListener('keydown', unlockOnInteract);
    };
  }, [phase, bgmVol, game.viewMode, game.depth, game.owX, game.owY, game.overworld]);
  const [lookCursor, setLookCursor] = useState<{ x: number; y: number } | null>(null);
  const [targetingAbility, setTargetingAbility] = useState<MutationId | null>(null);
  const [targetingMissile, setTargetingMissile] = useState(false);
  const [targetingGrenadeId, setTargetingGrenadeId] = useState<string | null>(null);
  const [targetingPour, setTargetingPour] = useState<LiquidKind | null>(null);
  // Phase 13.2: pour from a specific vessel, ranged splash/throw from a vessel, hazardous-drink confirm.
  const [pourVesselId, setPourVesselId] = useState<string | null>(null);
  const [targetingSplashId, setTargetingSplashId] = useState<string | null>(null);
  const [drinkConfirmId, setDrinkConfirmId] = useState<string | null>(null);
  const [abandonConfirmId, setAbandonConfirmId] = useState<string | null>(null);
  const [hoverTile, setHoverTile] = useState<{ x: number; y: number } | null>(null);
  // Phase 24A: bind the engine to this map once per render, then frame it. The camera follows the pilgrim,
  // and a Look or aiming cursor that leaves the view takes the camera with it.
  const mapDims = bindStateMap(game);
  const camFocusX = game.player.x;
  const camFocusY = game.player.y;
  const camLookX = lookCursor?.x ?? -1;
  const camLookY = lookCursor?.y ?? -1;
  const camera = React.useMemo(() => {
    const onPlayer = getCamera(camFocusX, camFocusY, mapDims.w, mapDims.h, VIEW_COLS, VIEW_ROWS, TILE_W, TILE_H);
    if (camLookX < 0 || isTileInView(onPlayer, camLookX, camLookY)) return onPlayer;
    return getCamera(camLookX, camLookY, mapDims.w, mapDims.h, VIEW_COLS, VIEW_ROWS, TILE_W, TILE_H);
  }, [camFocusX, camFocusY, camLookX, camLookY, mapDims.w, mapDims.h]);
  // One panel at a time: opening any panel replaces whichever was open, so panels can never stack
  // (they share a z-layer, so a second open panel would otherwise land behind the first).
  const [activePanel, setActivePanel] = useState<TobPanelId | null>(null);
  const panelSetters = React.useMemo(() => {
    const make = (id: TobPanelId) => (v: boolean | ((open: boolean) => boolean)) =>
      setActivePanel((cur) => {
        const wasOpen = cur === id;
        const open = typeof v === 'function' ? v(wasOpen) : v;
        if (open) return id;
        return wasOpen ? null : cur;
      });
    return {
      inventory: make('inventory'),
      factions: make('factions'),
      journal: make('journal'),
      skills: make('skills'),
      campfire: make('campfire'),
      nook: make('nook'),
      band: make('band'),
      log: make('log'),
    };
  }, []);
  const showInventory = activePanel === 'inventory';
  const showFactions = activePanel === 'factions';
  const showJournal = activePanel === 'journal';
  const showSkills = activePanel === 'skills';
  const showCampfire = activePanel === 'campfire';
  const showNook = activePanel === 'nook';
  const showBand = activePanel === 'band';
  const showLog = activePanel === 'log';
  const setShowInventory = panelSetters.inventory;
  const setShowFactions = panelSetters.factions;
  const setShowJournal = panelSetters.journal;
  const setShowSkills = panelSetters.skills;
  const setShowCampfire = panelSetters.campfire;
  const setShowNook = panelSetters.nook;
  const setShowBand = panelSetters.band;
  const setShowLog = panelSetters.log;
  const [ccStep, setCcStep] = useState<'mode' | 'genotype' | 'calling' | 'attributes' | 'mutations' | 'location' | 'summary'>('mode');
  const [ccCursorByStep, setCcCursorByStep] = useState<Partial<Record<string, number>>>({});
  const ccKeyRef = useRef<((e: KeyboardEvent) => boolean) | null>(null);
  const invKeyRef = useRef<((e: KeyboardEvent) => boolean) | null>(null);
  const bandKeyRef = useRef<((e: KeyboardEvent) => boolean) | null>(null);
  const tradeKeyRef = useRef<((e: KeyboardEvent) => boolean) | null>(null);
  const talkKeyRef = useRef<((e: KeyboardEvent) => boolean) | null>(null);
  const boxKeyRef = useRef<((e: KeyboardEvent) => boolean) | null>(null);
  const [tradeOffer, setTradeOffer] = useState(EMPTY_TRADE_OFFER);
  const [invPane, setInvPane] = useState<'equip' | 'pack'>('equip');
  const [invTab, setInvTab] = useState<'gear' | 'tinker'>('gear');
  const [journalView, setJournalView] = useState<'quests' | 'chronicle'>('quests');
  const charTabStripRef = useRef<HTMLDivElement | null>(null);
  const logModalRef = useRef<HTMLDivElement | null>(null);
  const charTab: CharTab | null =
    activePanel === 'inventory'
      ? invTab === 'tinker'
        ? 'tinkering'
        : 'equipment'
      : activePanel === 'journal'
        ? journalView === 'chronicle'
          ? 'journal'
          : 'quests'
        : activePanel === 'skills'
          ? 'skills'
          : activePanel === 'factions'
            ? 'reputation'
            : activePanel === 'log'
              ? 'log'
              : null;
  /** Opens a tab of the character window (null closes it). Setters only, so it is safe in stale closures. */
  const openCharTab = (tab: CharTab | null) => {
    if (tab === 'equipment') setInvTab('gear');
    else if (tab === 'tinkering') setInvTab('tinker');
    else if (tab === 'quests') setJournalView('quests');
    else if (tab === 'journal') setJournalView('chronicle');
    setInvSwapPartId(null);
    setAbandonConfirmId(null);
    setActivePanel(tab ? CHAR_TABS.find((t) => t.id === tab)!.panel : null);
  };
  /** Opens `tab`, or closes the window if `tab` is what is showing (the I/K/J/F toggles). */
  const toggleCharTab = (tab: CharTab, alsoClosesOn: CharTab[] = []) =>
    openCharTab(charTab === tab || (charTab !== null && alsoClosesOn.includes(charTab)) ? null : tab);
  const cycleCharTab = (step: number) => {
    if (!charTab) return;
    const i = CHAR_TABS.findIndex((t) => t.id === charTab);
    openCharTab(CHAR_TABS[(i + step + CHAR_TABS.length) % CHAR_TABS.length].id);
  };
  const [invEquipIdx, setInvEquipIdx] = useState(0);
  const [invPackIdx, setInvPackRow] = useState(0);
  // A fitted mod renames its weapon and re-sorts the pack: the cursor stays with the weapon until it is moved.
  const [invFollowId, setInvFollowId] = useState<string | null>(null);
  const setInvPackIdx = (next: React.SetStateAction<number>) => {
    setInvFollowId(null);
    setInvPackRow(next);
  };
  const [invTinkerIdx, setInvTinkerIdx] = useState(0);
  const [invSwapPartId, setInvSwapPartId] = useState<string | null>(null);
  const [invSwapIdx, setInvSwapIdx] = useState(0);
  // Phase 23: collapsed pack sections, and the centred item popup (actions, a mod list, or a full look).
  const [packCollapsed, setPackCollapsed] = useState<PackSectionId[]>([]);
  const [invPopup, setInvPopup] = useState<{ itemId: string; partId?: string } | null>(null);
  const [invPopupIdx, setInvPopupIdx] = useState(0);
  const [invPopupMode, setInvPopupMode] = useState<'actions' | 'mods' | 'look'>('actions');

  // Character creation: keyboard driven list navigation (handler is rebuilt each render).
  useEffect(() => {
    if (phase !== 'CHARGEN') return;
    const onKey = (e: KeyboardEvent) => {
      if (ccKeyRef.current?.(e)) e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'CHARGEN') return;
    document.querySelector('[data-cc-cursor="1"]')?.scrollIntoView({ block: 'nearest' });
  }, [phase, ccStep, ccCursorByStep]);

  useEffect(() => {
    if (!showInventory) {
      setInvSwapPartId(null);
      setInvPopup(null);
    }
  }, [showInventory]);

  // A staged barter offer never outlives its conversation.
  useEffect(() => {
    setTradeOffer(EMPTY_TRADE_OFFER);
  }, [game.activeTradeNpcId]);

  // Phase 24B: clear transient targeting, Look cursor, and stale walk paths on any zone change.
  useEffect(() => {
    setLookCursor(null);
    setWalkPath([]);
    setTargetingAbility(null);
    setTargetingMissile(false);
    setTargetingGrenadeId(null);
    setTargetingPour(null);
    setPourVesselId(null);
    setTargetingSplashId(null);
    setTargetingVerb(null);
    setAutoExploring(false);
    setAutoAttacking(false);
  }, [game.owX, game.owY, game.subX, game.subY, game.depth, game.viewMode]);

  useEffect(() => {
    if (!showInventory) return;
    document.querySelectorAll('[data-inv-cursor="1"]').forEach((el) => el.scrollIntoView({ block: 'nearest' }));
  }, [showInventory, invPane, invTab, invEquipIdx, invPackIdx, invTinkerIdx, invSwapPartId, invSwapIdx, invPopup, invPopupIdx, invPopupMode]);
  const [autoExploring, setAutoExploring] = useState(false);
  const [walkPath, setWalkPath] = useState<GridPoint[]>([]);
  const [owTravel, setOwTravel] = useState<GridPoint | null>(null);
  const [showDestinations, setShowDestinations] = useState(false);
  const [showRemap, setShowRemap] = useState(false);
  const [bindingAction, setBindingAction] = useState<string | null>(null);
  const [keymap, setKeymap] = useState<TobKeymap>(() => {
    try {
      return parseKeymap(window.localStorage.getItem(TOB_KEYMAP_KEY));
    } catch {
      return {};
    }
  });
  // Phase 16: map animation. Off by default only for players whose system asks for reduced motion.
  const [motionOn, setMotionOn] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem(TOB_MOTION_KEY);
      if (saved) return saved === 'on';
      return !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    } catch {
      return true;
    }
  });
  const toggleMotion = () => {
    const next = !motionOn;
    setMotionOn(next);
    try {
      window.localStorage.setItem(TOB_MOTION_KEY, next ? 'on' : 'off');
    } catch {}
  };
  const saveKeymap = useCallback((next: TobKeymap) => {
    setKeymap(next);
    try {
      window.localStorage.setItem(TOB_KEYMAP_KEY, JSON.stringify(next));
    } catch {}
  }, []);
  /** Keycap for an action, after remapping. */
  const kc = (action: string) => keyForAction(keymap, action).toUpperCase();
  const [autoAttacking, setAutoAttacking] = useState(false);
  const [altOverlay, setAltOverlay] = useState(false);
  const [targetingVerb, setTargetingVerb] = useState<'charge' | 'juke' | 'disarm' | 'dig' | 'lift' | 'spray' | null>(null);
  const [sprayItemId, setSprayItemId] = useState<string | null>(null);
  // Phase 22: held-key cadence. Repeats wait for HELD_KEY_STEP_MS and for the last step to reach the screen.
  const heldKeyAtRef = useRef(0);
  const heldKeyBusyRef = useRef(false);
  const autoAttackMetaRef = useRef<{ hp: number; hostiles: number }>({ hp: 999, hostiles: 0 });
  const [cookIngA, setCookIngA] = useState<CookingIngredientChoice>('water');
  const [cookIngB, setCookIngB] = useState<CookingIngredientChoice>('brine_salt');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  // Phase 13.4: the overworld terrain layer is painted once per reveal/resize; hovers only redraw markers on top.
  const overworldLayerRef = useRef<{ key: string; canvas: HTMLCanvasElement } | null>(null);
  const [viewportTick, setViewportTick] = useState(0);
  useEffect(() => {
    let raf = 0;
    // Wait a frame: the app shell applies its stage scale in response to the same resize event.
    const onResize = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setViewportTick((v) => v + 1));
    };
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
  }, []);
  const minimapRef = useRef<HTMLCanvasElement | null>(null);
  const logContainerRef = useRef<HTMLDivElement | null>(null);

  const startRunWithBuild = useCallback((cfg: CharacterBuildConfig) => {
    // The Fugitive origin is offered only once it is unlocked (tobUnlocks); the engine does not ask.
    const initial = createInitialTobState(undefined, { ...cfg, fugitive: Boolean(cfg.fugitive) && readTobUnlocks().fugitiveUnlocked });
    setGame(initial);
    setLookCursor(null);
    setTargetingAbility(null);
    setShowInventory(false);
    setShowFactions(false);
    setAutoExploring(false);
    clearTobSave();
    if (cfg.playMode === 'roleplay') {
      saveTobCheckpoint(initial);
    } else {
      clearTobCheckpoint();
    }
    setShowPauseMenu(false);
    try {
      setShowFirstTips(window.localStorage.getItem(TOB_TIPS_SEEN_KEY) !== '1');
    } catch {}
    setPhase('PLAYING');
    try {
      playSound('ritual_begin');
    } catch {}
  }, []);

  const [cloudHandle, setCloudHandle] = useState<string>(() => getStoredCloudHandle());
  const [cloudStatus, setCloudStatus] = useState<string | null>(null);
  const [cloudBusy, setCloudBusy] = useState<boolean>(false);
  const cloudEnabled = isCloudSyncAvailable();

  // Auto-pull newer cloud save on Title Screen when a handle is stored
  useEffect(() => {
    if (phase !== 'TITLE' || !cloudEnabled) return;
    const handle = cloudHandle.trim();
    if (handle.length < 2) return;
    let cancelled = false;
    void (async () => {
      const localTs = saveMeta?.savedAt ?? 0;
      const res = await syncTobSaveFromCloudIfNewer(handle, localTs);
      if (cancelled) return;
      if (res.updated && res.meta) {
        setSaveMeta(res.meta);
        setCloudStatus(res.message);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [phase, cloudEnabled, cloudHandle]);

  // Keep latest run state in a ref so exit/close listeners never re-bind per turn
  const cloudExitRef = useRef({ phase, game, cloudHandle });
  cloudExitRef.current = { phase, game, cloudHandle };

  // Auto-push to Supabase only on window/tab close or backgrounding
  useEffect(() => {
    if (!cloudEnabled) return;
    const flushCloudSave = () => {
      const { phase: p, game: g, cloudHandle: h } = cloudExitRef.current;
      if (p !== 'PLAYING' || g.gameOver || h.trim().length < 2) return;
      syncTobSaveOnExit(h, g);
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flushCloudSave();
    };
    window.addEventListener('pagehide', flushCloudSave);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      flushCloudSave();
      window.removeEventListener('pagehide', flushCloudSave);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [cloudEnabled]);

  const continueSavedRun = useCallback(async () => {
    const loaded = await loadTobGameAsync();
    if (!loaded) return;
    setGame(loaded);
    setLookCursor(null);
    setTargetingAbility(null);
    setTargetingMissile(false);
    setShowInventory(false);
    setShowFactions(false);
    setShowPauseMenu(false);
    setAutoExploring(false);
    setPhase('PLAYING');
  }, []);

  const handleCloudPush = useCallback(async () => {
    if (!cloudEnabled || cloudBusy) return;
    setCloudBusy(true);
    setCloudStatus('Syncing to cloud...');
    setStoredCloudHandle(cloudHandle);
    const res = await syncTobSaveToCloud(cloudHandle, game);
    setCloudStatus(res.message);
    setCloudBusy(false);
  }, [cloudEnabled, cloudBusy, cloudHandle, game]);

  const handleCloudPull = useCallback(async () => {
    if (!cloudEnabled || cloudBusy) return;
    setCloudBusy(true);
    setCloudStatus('Pulling from cloud...');
    setStoredCloudHandle(cloudHandle);
    const res = await loadTobSaveFromCloud(cloudHandle);
    setCloudStatus(res.message);
    setCloudBusy(false);
    if (res.ok && res.state) {
      setGame(res.state);
      if (res.meta) setSaveMeta(res.meta);
      setLookCursor(null);
      setTargetingAbility(null);
      setTargetingMissile(false);
      setShowInventory(false);
      setShowFactions(false);
      setShowPauseMenu(false);
      setAutoExploring(false);
      setPhase('PLAYING');
    }
  }, [cloudEnabled, cloudBusy, cloudHandle]);

  const updateBgmVol = useCallback((val: number) => {
    const v = Math.max(0, Math.min(1, val));
    setBgmVol(v);
    try {
      window.localStorage.setItem('tob_bgm_vol', String(v));
      const audioAny = ChiptuneAudio as any;
      audioAny.setMusicVolume?.(v);
      audioAny.setBgmVolume?.(v);
      audioAny.setVolume?.(v);
      document.querySelectorAll('audio').forEach((el) => {
        (el as HTMLAudioElement).volume = v;
      });
    } catch {}
  }, []);

  const updateSfxVol = useCallback((val: number) => {
    const v = Math.max(0, Math.min(1, val));
    setSfxVol(v);
    try {
      window.localStorage.setItem('tob_sfx_vol', String(v));
      const audioAny = ChiptuneAudio as any;
      audioAny.setSfxVolume?.(v);
      audioAny.setMasterVolume?.(v);
    } catch {}
  }, []);


  // Rising from the Pylon once, on any seed, opens the Fugitive origin for good.
  useEffect(() => {
    if (phase === 'PLAYING' && game.pylonEnding === 'ascend') unlockFugitive();
  }, [phase, game.pylonEnding]);

  // Auto-save active run; checkpoint settlements in Roleplay mode
  useEffect(() => {
    if (phase !== 'PLAYING') return;
    if (game.gameOver) {
      clearTobSave();
      if (game.playMode !== 'roleplay') {
        clearTobCheckpoint();
      }
      setSaveMeta(null);
    } else {
      saveTobGame(
        game,
        game.playMode === 'roleplay' &&
          game.viewMode === 'local' &&
          game.depth === 0 &&
          game.overworld[owIdxOf(game.owX, game.owY)]?.biome === 'settlement'
      );
    }
  }, [phase, game]);

  const applyUpdate = useCallback((updater: (prev: TobGameState) => TobGameState) => {
    setGame((prev) => {
      const next = noteBurdenChange(prev, updater(prev));
      if (next !== prev && next.pendingAudio.length > 0) {
        playTobAudioCues(next.pendingAudio);
      }
      return next;
    });
  }, []);

  // Click-to-walk A* stepper (aborts immediately if hostile enters FOV)
  useEffect(() => {
    if (phase !== 'PLAYING' || walkPath.length === 0) return;
    if (game.gameOver || game.viewMode !== 'local' || hasVisibleHostile(game)) {
      setWalkPath([]);
      return;
    }
    const timer = window.setTimeout(() => {
      const [nextStep, ...rest] = walkPath;
      const dx = nextStep.x - game.player.x;
      const dy = nextStep.y - game.player.y;
      if (Math.abs(dx) <= 1 && Math.abs(dy) <= 1 && (dx !== 0 || dy !== 0)) {
        const i = idxOf(nextStep.x, nextStep.y);
        if (game.tiles[i].kind === 'door') {
          // The first bump only opens it; take the same step again unless it refused to budge.
          applyUpdate((prev) => {
            const next = performMoveOrAttack(prev, dx, dy);
            if (next.tiles[i].kind === 'door') setWalkPath([]);
            return next;
          });
          return;
        }
        applyUpdate((prev) => performMoveOrAttack(prev, dx, dy));
        setWalkPath(rest);
      } else {
        setWalkPath([]);
      }
    }, 70);
    return () => window.clearTimeout(timer);
  }, [phase, walkPath, game, applyUpdate]);

  // Overworld travel: one step at a time until arrival, an encounter, or the last dram.
  useEffect(() => {
    if (phase !== 'PLAYING' || !owTravel) return;
    if (game.viewMode !== 'overworld') {
      setOwTravel(null);
      return;
    }
    // A sighting holds the journey until the pilgrim looks into it or passes by.
    if (game.roadOffer) return;
    const next = getOverworldTravelPath(game, owTravel.x, owTravel.y)[0];
    if (!next || game.gameOver || game.player.waterDrams <= 0) {
      setOwTravel(null);
      return;
    }
    const timer = window.setTimeout(
      () => applyUpdate((prev) => performOverworldMove(prev, next.x - prev.owX, next.y - prev.owY)),
      160
    );
    return () => window.clearTimeout(timer);
  }, [phase, owTravel, game, applyUpdate]);

  /** Sets off for a known place; something right beside the pilgrim is simply bumped. */
  const travelTo = useCallback(
    (x: number, y: number) => {
      setAutoExploring(false);
      if (game.viewMode === 'overworld') {
        const step = getOverworldTravelPath(game, x, y)[0];
        if (!step) return;
        applyUpdate((prev) => performOverworldMove(prev, step.x - prev.owX, step.y - prev.owY));
        setOwTravel({ x, y });
        return;
      }
      const dx = x - game.player.x;
      const dy = y - game.player.y;
      if (dx === 0 && dy === 0) return;
      const path = hasVisibleHostile(game) ? [] : getTravelPath(game, x, y);
      if (Math.max(Math.abs(dx), Math.abs(dy)) === 1) applyUpdate((prev) => performMoveOrAttack(prev, dx, dy));
      else if (path.length > 0) setWalkPath(path);
      else applyUpdate(performReportTravelBlocked);
    },
    [game, applyUpdate]
  );

  /** > and <: use the stairs underfoot, otherwise walk to a known flight. The surface is left from anywhere. */
  const takeStairs = useCallback(
    (dir: 'up' | 'down') => {
      const kind = dir === 'down' ? 'stairs_down' : 'stairs_up';
      const leaving = dir === 'up' && game.depth === 0;
      if (game.viewMode === 'local' && !leaving && !hasVisibleHostile(game)) {
        const at = game.tiles.findIndex((t, i) => t.kind === kind && game.explored[i] === 1);
        const x = at % mapDims.w;
        const y = Math.floor(at / mapDims.w);
        if (at >= 0 && (x !== game.player.x || y !== game.player.y) && getClickWalkPath(game, x, y).length > 0) {
          travelTo(x, y);
          return;
        }
      }
      applyUpdate((prev) => performStairs(prev, dir));
    },
    [game, applyUpdate, travelTo]
  );

  // Phase 22: the Message Log tab opens at the newest entry.
  useEffect(() => {
    if (showLog && logModalRef.current) logModalRef.current.scrollTop = logModalRef.current.scrollHeight;
  }, [showLog]);

  // Phase 22: keep the active character-window tab in view when the strip is narrower than its tabs.
  useEffect(() => {
    const el = charTabStripRef.current?.querySelector<HTMLElement>('[data-active="1"]');
    el?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [charTab]);

  // Phase 22: releasing keys (or leaving the window) ends a held-key run, so the next tap is never throttled.
  useEffect(() => {
    const reset = () => {
      heldKeyAtRef.current = 0;
      heldKeyBusyRef.current = false;
    };
    window.addEventListener('keyup', reset);
    window.addEventListener('blur', reset);
    return () => {
      window.removeEventListener('keyup', reset);
      window.removeEventListener('blur', reset);
    };
  }, []);

  // Phase 5.1: Hold Alt for hostility/loot overlay
  useEffect(() => {
    const onAltDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Alt') setAltOverlay(true);
    };
    const onAltUp = (ev: KeyboardEvent) => {
      if (ev.key === 'Alt') setAltOverlay(false);
    };
    const onBlur = () => setAltOverlay(false);
    window.addEventListener('keydown', onAltDown);
    window.addEventListener('keyup', onAltUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onAltDown);
      window.removeEventListener('keyup', onAltUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  // Phase 5.1: Ctrl+A continuous Auto-Attack stepper (aborts on damage, low HP, or new hostile)
  useEffect(() => {
    if (!autoAttacking || phase !== 'PLAYING' || game.gameOver || game.viewMode !== 'local') {
      if (autoAttacking) setAutoAttacking(false);
      return;
    }
    const visCount = getVisibleHostileCount(game);
    const lowHp = game.player.hp <= Math.ceil(game.player.maxHp * 0.25);
    const tookDamage = game.player.hp < autoAttackMetaRef.current.hp;
    const newHostile = visCount > autoAttackMetaRef.current.hostiles;
    if (visCount === 0 || lowHp || tookDamage || newHostile) {
      setAutoAttacking(false);
      return;
    }
    autoAttackMetaRef.current = { hp: game.player.hp, hostiles: visCount };
    const timer = window.setTimeout(() => {
      applyUpdate((prev) => performAttackNearest(prev));
    }, 95);
    return () => window.clearTimeout(timer);
  }, [autoAttacking, phase, game, applyUpdate]);

  const toggleAutoAttack = useCallback(() => {
    if (game.viewMode !== 'local' || game.gameOver) return;
    setAutoExploring(false);
    setWalkPath([]);
    setAutoAttacking((cur) => {
      if (!cur) {
        autoAttackMetaRef.current = {
          hp: game.player.hp,
          hostiles: getVisibleHostileCount(game),
        };
      }
      return !cur;
    });
  }, [game]);

  const triggerChargeVerb = useCallback(() => {
    if (game.viewMode !== 'local' || game.gameOver) return;
    if (isOverburdened(game.player)) {
      applyUpdate((prev) => performCharge(prev));
      return;
    }
    setAutoExploring(false);
    setAutoAttacking(false);
    setWalkPath([]);
    const locked = getLockedHostileTarget(game);
    if (locked) {
      const d = Math.max(Math.abs(locked.x - game.player.x), Math.abs(locked.y - game.player.y));
      if (d >= 2 && d <= 5) {
        setTargetingVerb(null);
        setLookCursor(null);
        applyUpdate((prev) => performCharge(prev, locked.x, locked.y));
        return;
      }
    }
    setTargetingAbility(null);
    setTargetingMissile(false);
    setTargetingGrenadeId(null);
    setTargetingPour(null);
    setTargetingSplashId(null);
    setTargetingVerb('charge');
    const candidate = locked ?? getAimCandidate(game);
    setLookCursor(candidate ? { x: candidate.x, y: candidate.y } : { x: game.player.x, y: game.player.y });
  }, [game, applyUpdate]);

  const triggerJukeVerb = useCallback(() => {
    if (game.viewMode !== 'local' || game.gameOver) return;
    if (isOverburdened(game.player)) {
      applyUpdate((prev) => performJuke(prev, 0, 0));
      return;
    }
    setAutoExploring(false);
    setAutoAttacking(false);
    setWalkPath([]);
    setTargetingAbility(null);
    setTargetingMissile(false);
    setTargetingGrenadeId(null);
    setTargetingPour(null);
    setTargetingSplashId(null);
    setLookCursor(null);
    setTargetingVerb((cur) => (cur === 'juke' ? null : 'juke'));
  }, [game, applyUpdate]);

  const triggerDisarmVerb = useCallback(() => {
    if (game.viewMode !== 'local' || game.gameOver) return;
    setAutoExploring(false);
    setAutoAttacking(false);
    setWalkPath([]);
    setTargetingVerb(null);
    setLookCursor(null);
    applyUpdate((prev) => performDisarm(prev));
  }, [game, applyUpdate]);

  const beginMissileTargeting = useCallback(() => {
    if (game.viewMode !== 'local') return;
    const mw = getPlayerMissileWeapon(game.player);
    if (!mw || getShotsLeft(game.player, mw) <= 0) return;
    setAutoExploring(false);
    setShowInventory(false);
    setShowFactions(false);
    setTargetingAbility(null);
    setTargetingGrenadeId(null);
    setTargetingMissile(true);
    const visibleEnemy = getAimCandidate(game, 'bolt');
    setLookCursor(
      visibleEnemy ? { x: visibleEnemy.x, y: visibleEnemy.y } : { x: game.player.x, y: game.player.y }
    );
  }, [game]);

  const beginGrenadeTargeting = useCallback(
    (itemId: string) => {
      if (game.viewMode !== 'local') return;
      // Quirk batch 8: a corpse is thrown through the same cursor, to one tile, as bait.
      const g = game.player.inventory.find((i) => i.id === itemId && (i.grenadeKind || i.corpse));
      if (!g) return;
      setAutoExploring(false);
      setShowInventory(false);
      setShowFactions(false);
      setShowJournal(false);
      setTargetingAbility(null);
      setTargetingMissile(false);
      setTargetingGrenadeId(itemId);
      const visibleEnemy = getAimCandidate(game, 'lob');
      setLookCursor(
        visibleEnemy ? { x: visibleEnemy.x, y: visibleEnemy.y } : { x: game.player.x, y: game.player.y }
      );
    },
    [game]
  );

  // Quirk batch 8: Spray-a-Brain is aimed like Lift and Dig: use it, then press a direction.
  const beginSprayTargeting = useCallback(
    (itemId: string) => {
      if (game.viewMode !== 'local') return;
      setAutoExploring(false);
      setShowInventory(false);
      setShowFactions(false);
      setShowJournal(false);
      setTargetingAbility(null);
      setTargetingMissile(false);
      setTargetingGrenadeId(null);
      setLookCursor(null);
      setSprayItemId(itemId);
      setTargetingVerb('spray');
    },
    [game]
  );

  const beginPourTargeting = useCallback(
    (liquid: LiquidKind, vesselId?: string) => {
      if (game.viewMode !== 'local') return;
      setAutoExploring(false);
      setShowCampfire(false);
      setShowInventory(false);
      setShowFactions(false);
      setShowJournal(false);
      setShowSkills(false);
      setShowNook(false);
      setTargetingAbility(null);
      setTargetingMissile(false);
      setTargetingGrenadeId(null);
      setTargetingSplashId(null);
      setTargetingPour(liquid);
      setPourVesselId(vesselId ?? null);
      setLookCursor({ x: game.player.x, y: game.player.y });
    },
    [game]
  );

  const beginSplashTargeting = useCallback(
    (vesselId: string) => {
      if (game.viewMode !== 'local') return;
      const v = game.player.inventory.find((i) => i.id === vesselId);
      if (!v || !isVesselItem(v) || getVesselDrams(v) <= 0) return;
      const range = VESSEL_DEFS[v.vesselKind].shatters ? PHIAL_THROW_RANGE : SPLASH_RANGE;
      setAutoExploring(false);
      setShowCampfire(false);
      setShowInventory(false);
      setTargetingAbility(null);
      setTargetingMissile(false);
      setTargetingGrenadeId(null);
      setTargetingPour(null);
      setTargetingSplashId(vesselId);
      const foe = game.enemies.find(
        (e) =>
          !e.isFollower &&
          isHostileToPlayer(game, e) &&
          game.visible[idxOf(e.x, e.y)] === 1 &&
          Math.hypot(e.x - game.player.x, e.y - game.player.y) <= range + 0.5
      );
      setLookCursor(foe ? { x: foe.x, y: foe.y } : { x: game.player.x, y: game.player.y });
    },
    [game]
  );

  const beginTargeting = useCallback(
    (abId: MutationId) => {
      if (game.viewMode !== 'local') return;
      const ab = game.player.abilities.find((a) => a.id === abId);
      if (!ab || ab.cooldownLeft > 0 || (ab.maxCharges > 0 && ab.charges <= 0)) return;
      if (MUTATION_DEFS[abId].targetKind === 'self') {
        setAutoExploring(false);
        setShowInventory(false);
        setShowFactions(false);
        applyUpdate((prev) => performUseAbility(prev, abId, prev.player.x, prev.player.y));
        return;
      }
      setAutoExploring(false);
      setShowInventory(false);
      setShowFactions(false);
      setTargetingAbility(abId);
      if (MUTATION_DEFS[abId].targetKind === 'enemy') {
        const visibleEnemy = getAimCandidate(game, abId === 'light_manipulation' ? 'beam' : undefined);
        setLookCursor(
          visibleEnemy ? { x: visibleEnemy.x, y: visibleEnemy.y } : { x: game.player.x, y: game.player.y }
        );
      } else {
        setLookCursor({ x: game.player.x, y: game.player.y });
      }
    },
    [game, applyUpdate]
  );

  // Scroll message log internally (never scrollIntoView so outer 1280x720 stage stays locked)
  const lastLogId = game.logs.length > 0 ? game.logs[game.logs.length - 1].id : 0;
  useEffect(() => {
    const el = logContainerRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
    const raf = requestAnimationFrame(() => {
      if (logContainerRef.current) {
        logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [lastLogId, game.logs.length, phase]);

  // Auto-explore interval loop
  useEffect(() => {
    if (phase !== 'PLAYING' || !autoExploring || game.viewMode !== 'local') return;
    if (game.gameOver || hasVisibleHostile(game) || getOpenContainer(game) || talkKeyRef.current) {
      setAutoExploring(false);
      applyUpdate(performReportAutoExploreStop);
      return;
    }
    const timer = window.setTimeout(() => {
      const step = getAutoExploreStep(game);
      if (!step) {
        setAutoExploring(false);
        applyUpdate(performReportAutoExploreStop);
        return;
      }
      applyUpdate((prev) => {
        const { state: next, stuck } = performAutoExploreStep(prev);
        if (!stuck) return next;
        setAutoExploring(false);
        return performReportAutoExploreStop(next);
      });
    }, 65);
    return () => window.clearTimeout(timer);
  }, [phase, autoExploring, game, applyUpdate]);

  // Keyboard bindings
  useEffect(() => {
    if (phase !== 'PLAYING') return;

    const onKeyDown = (raw: KeyboardEvent) => {
      if (raw.metaKey || raw.altKey) return;
      // Typing in a text box (cloud sync handle, character name, search) never drives the game.
      const typingIn = raw.target as HTMLElement | null;
      if (typingIn && (typingIn.tagName === 'INPUT' || typingIn.tagName === 'TEXTAREA' || typingIn.isContentEditable)) {
        if (raw.key === 'Escape' || raw.key === 'Enter') typingIn.blur();
        return;
      }
      // A button keeps focus after a click (the Auto-Explore pill, a Mend button, a closed window's last
      // button). Space and Enter would then press it as well as drive the game: auto-explore toggled back
      // on, or a key seemed to be eaten. The game reads its own keys, so let the button go.
      if (typingIn && typingIn !== document.body && typingIn.tagName !== 'SELECT' && raw.key !== 'Tab') {
        if (raw.key === ' ' || raw.key === 'Enter') raw.preventDefault();
        typingIn.blur();
      }
      // A held key steps on a steady beat; taps always go straight through.
      if (raw.repeat) {
        const now = performance.now();
        if (heldKeyBusyRef.current || now - heldKeyAtRef.current < HELD_KEY_STEP_MS) {
          raw.preventDefault();
          return;
        }
        // Advance by whole slots so the average lands on the step even though repeats arrive every ~33ms,
        // but never bank more than a fraction of a slot after a stall (no burst of catch-up steps).
        heldKeyAtRef.current = Math.max(heldKeyAtRef.current + HELD_KEY_STEP_MS, now - HELD_KEY_STEP_MS / 4);
        heldKeyBusyRef.current = true;
        requestAnimationFrame(() => {
          heldKeyBusyRef.current = false;
        });
      } else {
        heldKeyAtRef.current = performance.now();
      }
      if (showRemap) {
        raw.preventDefault();
        if (bindingAction) {
          if (raw.key === 'Escape') setBindingAction(null);
          else if (isAssignableKey(raw.key)) {
            saveKeymap(bindKey(keymap, bindingAction, raw.key));
            setBindingAction(null);
          }
        } else if (raw.key === 'Escape') setShowRemap(false);
        return;
      }
      if (showDestinations) {
        raw.preventDefault();
        if (raw.key === 'Escape' || raw.key === 'Backspace') setShowDestinations(false);
        const pick = /^[1-9]$/.test(raw.key) ? getTravelTargets(game)[Number(raw.key) - 1] : undefined;
        if (pick) {
          setShowDestinations(false);
          travelTo(pick.x, pick.y);
        }
        return;
      }
      // Remapped keys are read as the default key they stand in for. The pack and the trade window have
      // letter commands of their own, so they always see the real key.
      // Phase 24B: held-key repeats stop at the map border; crossing into a neighboring zone requires a fresh tap.
      const stepLocal = (sdx: number, sdy: number, forceAtk = false) => {
        applyUpdate((prev) => {
          if (raw.repeat) {
            const d = getMapDims(prev);
            const tnx = prev.player.x + sdx;
            const tny = prev.player.y + sdy;
            if (tnx < 0 || tnx >= d.w || tny < 0 || tny >= d.h) return prev;
          }
          return performMoveOrAttack(prev, sdx, sdy, forceAtk);
        });
      };
      const remap =
        showInventory || game.activeTradeNpcId || talkKeyRef.current || boxKeyRef.current ? null : translateKey(keymap, raw.key, raw.shiftKey);
      const e = {
        key: remap?.key ?? raw.key,
        code: remap?.code ?? raw.code,
        location: raw.location,
        shiftKey: raw.shiftKey,
        ctrlKey: raw.ctrlKey,
        altKey: raw.altKey,
        metaKey: raw.metaKey,
        preventDefault: () => raw.preventDefault(),
      } as KeyboardEvent;
      setWalkPath((path) => (path.length > 0 ? [] : path));
      // Any key breaks a journey, except Space to pass by what is holding it up.
      if (!(e.key === ' ' && game.roadOffer)) setOwTravel(null);
      if (showFirstTips) {
        e.preventDefault();
        if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') dismissFirstTips();
        else if (e.key === '?') {
          dismissFirstTips();
          setShowControlsGuide(true);
        }
        return;
      }
      // Phase 22: [ and ] page through the character window, read from the physical key so nothing remaps them.
      if (charTab && !game.gameOver && !raw.ctrlKey && !invPopup && !invSwapPartId && (raw.key === '[' || raw.key === ']')) {
        raw.preventDefault();
        cycleCharTab(raw.key === ']' ? 1 : -1);
        return;
      }
      // The pack keeps its own letters, but K and J (unused there) still jump to their tabs.
      if (showInventory && !game.gameOver && !invSwapPartId && !invPopup && !raw.ctrlKey && /^[kKjJ]$/.test(raw.key)) {
        raw.preventDefault();
        openCharTab(/^[kK]$/.test(raw.key) ? 'skills' : 'quests');
        return;
      }
      if (showInventory && !game.gameOver && invKeyRef.current) {
        if (invKeyRef.current(e)) e.preventDefault();
        return;
      }
      // Phase 23: the dialogue card and the container window own every key while they are open.
      if (!game.gameOver && !game.activeTradeNpcId && game.activeTalkNpcId && talkKeyRef.current) {
        if (talkKeyRef.current(e)) e.preventDefault();
        return;
      }
      if (!game.gameOver && game.openContainer && boxKeyRef.current) {
        if (boxKeyRef.current(e)) e.preventDefault();
        return;
      }
      if (e.ctrlKey) {
        const k = e.key.toLowerCase();
        const isAllowedCtrl =
          k === 'a' ||
          /^Numpad[1-9]$/.test(e.code) ||
          ['w', 's', 'd', 'q', 'e', 'z', 'c', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', '1', '2', '3', '4', '6', '7', '8', '9'].includes(k);
        if (!isAllowedCtrl) return;
      }
      if (autoExploring) setAutoExploring(false);

      if (e.key === 'Escape') {
        e.preventDefault();
        if (showControlsGuide) {
          setShowControlsGuide(false);
        } else if (showPauseMenu) {
          setShowPauseMenu(false);
        } else if (game.activeTradeNpcId) {
          setGame(performLeaveTrade);
        } else if (showInventory) {
          setShowInventory(false);
        } else if (showFactions) {
          setShowFactions(false);
        } else if (showJournal) {
          setShowJournal(false);
        } else if (showSkills) {
          setShowSkills(false);
        } else if (showLog) {
          setShowLog(false);
        } else if (showCampfire) {
          setShowCampfire(false);
        } else if (showNook) {
          setShowNook(false);
        } else if (showBand) {
          setShowBand(false);
        } else if (targetingMissile) {
          setTargetingMissile(false);
          setLookCursor(null);
        } else if (targetingAbility) {
          setTargetingAbility(null);
          setLookCursor(null);
        } else if (targetingGrenadeId) {
          setTargetingGrenadeId(null);
          setLookCursor(null);
        } else if (autoAttacking) {
          setAutoAttacking(false);
        } else if (targetingVerb) {
          setTargetingVerb(null);
          setLookCursor(null);
        } else if (targetingSplashId) {
          setTargetingSplashId(null);
          setLookCursor(null);
        } else if (targetingPour) {
          setTargetingPour(null);
          setTargetingSplashId(null);
          setLookCursor(null);
        } else if (lookCursor) {
          setLookCursor(null);
        } else {
          setShowPauseMenu(true);
        }
        return;
      }

      if (game.gameOver) {
        if (e.key === 'r' || e.key === 'R' || e.key === 'Enter') {
          e.preventDefault();
          setPhase('CHARGEN');
        }
        return;
      }

      if (game.activeTradeNpcId) {
        if (tradeKeyRef.current?.(e)) e.preventDefault();
        return;
      }

      if (showBand) {
        if (bandKeyRef.current?.(e)) e.preventDefault();
        return;
      }

      if (e.key === '?' && !e.ctrlKey) {
        e.preventDefault();
        setShowControlsGuide((v) => !v);
        return;
      }

      if (game.pylonPromptOpen) {
        e.preventDefault();
        if (e.key === 'Escape') applyUpdate((prev) => performDismissPylonPrompt(prev));
        return;
      }

      if (game.verdictPromptOpen) {
        e.preventDefault();
        if (e.key === 'Escape') applyUpdate((prev) => performDismissVerdictPrompt(prev));
        const v = getVerdictChoices(game)[Number(e.key) - 1];
        if (v && !getVerdictRefusal(game, v)) applyUpdate((prev) => performResolveVerdict(prev, v));
        return;
      }

      if (showControlsGuide) return;

      if (game.viewMode === 'local' && !showPauseMenu && !showInventory && !showFactions && !showJournal && !showSkills && !showLog && !showCampfire && !showNook) {
        if (game.domination && !e.ctrlKey && !e.altKey && (e.key === 'r' || e.key === 'R')) {
          e.preventDefault();
          setTargetingAbility(null);
          setTargetingMissile(false);
          setLookCursor(null);
          applyUpdate((prev) => performReleaseDomination(prev));
          return;
        }
        if (e.key === 'Tab') {
          e.preventDefault();
          applyUpdate((prev) => performCycleTargetLock(prev));
          return;
        }
        if (e.ctrlKey && !e.altKey && (e.key === 'a' || e.key === 'A')) {
          e.preventDefault();
          toggleAutoAttack();
          return;
        }
        if (e.shiftKey && !e.ctrlKey && !e.altKey && (e.key === 'A' || e.key === 'a')) {
          e.preventDefault();
          setAutoExploring(false);
          setAutoAttacking(false);
          setWalkPath([]);
          applyUpdate((prev) => performAttackNearest(prev));
          return;
        }
        if (e.shiftKey && !e.ctrlKey && !e.altKey && (e.key === 'C' || e.key === 'c')) {
          e.preventDefault();
          triggerChargeVerb();
          return;
        }
        if (e.shiftKey && !e.ctrlKey && !e.altKey && (e.key === 'J' || e.key === 'j')) {
          e.preventDefault();
          triggerJukeVerb();
          return;
        }
        if (e.shiftKey && !e.ctrlKey && !e.altKey && (e.key === 'D' || e.key === 'd')) {
          e.preventDefault();
          triggerDisarmVerb();
          return;
        }
      }

      // The character window: each key opens its own tab, and closes the window from that tab.
      if (e.key === 'i' || e.key === 'I') {
        e.preventDefault();
        setTargetingAbility(null);
        setLookCursor(null);
        toggleCharTab('equipment', ['tinkering']);
        return;
      }

      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleCharTab('reputation');
        return;
      }

      if (e.key === 'j' || e.key === 'J') {
        e.preventDefault();
        toggleCharTab('quests', ['journal']);
        return;
      }

      if (e.key === 'k' || e.key === 'K') {
        e.preventDefault();
        toggleCharTab('skills');
        return;
      }

      if (e.key === 'c' || e.key === 'C') {
        e.preventDefault();
        setShowInventory(false);
        setShowFactions(false);
        setShowJournal(false);
        setShowSkills(false);
        setShowNook(false);
        setShowCampfire((v) => !v);
        return;
      }

      if ((e.key === 'n' || e.key === 'N') && (showNook || isAdjacentToBecomingNook(game))) {
        e.preventDefault();
        setShowInventory(false);
        setShowFactions(false);
        setShowJournal(false);
        setShowSkills(false);
        setShowCampfire(false);
        setShowNook((v) => !v);
        return;
      }

      if (showPauseMenu || showInventory || showFactions || showJournal || showSkills || showLog || showCampfire || showNook) return;

      if (e.key === 'Backspace') {
        e.preventDefault();
        setAutoExploring(false);
        setShowDestinations(true);
        return;
      }

      if (e.key === '`' && game.viewMode === 'local') {
        e.preventDefault();
        applyUpdate((prev) => performRest(prev, { kind: 'healed' }));
        return;
      }

      if (e.key === "'" && game.viewMode === 'local') {
        e.preventDefault();
        setLookCursor(null);
        setShowBand(true);
        return;
      }

      if (e.key === ';' && game.viewMode === 'local') {
        e.preventDefault();
        applyUpdate(performToggleCompanionHold);
        return;
      }

      // Phase 13.1: z = wait one hour, Shift+Z = rest until dawn (both halt on hostiles, damage or critical thirst)
      if ((e.key === 'z' || e.key === 'Z') && !e.ctrlKey && !e.altKey && game.viewMode === 'local') {
        e.preventDefault();
        const restShift = e.shiftKey;
        applyUpdate((prev) =>
          performRest(prev, restShift ? { kind: 'phase', phase: 'dawn' } : { kind: 'turns', turns: TURNS_PER_HOUR })
        );
        return;
      }

      // Overworld controls
      if (game.viewMode === 'overworld') {
        if (e.key === 'Enter' || e.key === '>' || e.key === '.' || e.code === 'Period') {
          e.preventDefault();
          applyUpdate(performEnterHere);
          return;
        }
        if (e.key === ' ' && game.roadOffer) {
          e.preventDefault();
          applyUpdate(performPassBy);
          return;
        }
        let dx = 0;
        let dy = 0;
      // 8-Way Diagonal & Numpad Movement (Numpad 1-9 + Vi-keys y/u/b/n)
      if (e.code === 'Numpad7' || e.key === 'y' || e.key === 'Y') {
        e.preventDefault();
        if (game.viewMode === 'overworld') applyUpdate((prev) => performOverworldMove(prev, -1, -1));
        else stepLocal(-1, -1);
        return;
      }
      if (e.code === 'Numpad9' || e.key === 'u' || e.key === 'U') {
        e.preventDefault();
        if (game.viewMode === 'overworld') applyUpdate((prev) => performOverworldMove(prev, 1, -1));
        else stepLocal(1, -1);
        return;
      }
      if (e.code === 'Numpad1' || e.key === 'b' || e.key === 'B') {
        e.preventDefault();
        if (game.viewMode === 'overworld') applyUpdate((prev) => performOverworldMove(prev, -1, 1));
        else stepLocal(-1, 1);
        return;
      }
      if (e.code === 'Numpad3' || e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        if (game.viewMode === 'overworld') applyUpdate((prev) => performOverworldMove(prev, 1, 1));
        else stepLocal(1, 1);
        return;
      }
      if (e.code === 'Numpad8') {
        e.preventDefault();
        if (game.viewMode === 'overworld') applyUpdate((prev) => performOverworldMove(prev, 0, -1));
        else stepLocal(0, -1);
        return;
      }
      if (e.code === 'Numpad2') {
        e.preventDefault();
        if (game.viewMode === 'overworld') applyUpdate((prev) => performOverworldMove(prev, 0, 1));
        else stepLocal(0, 1);
        return;
      }
      if (e.code === 'Numpad4') {
        e.preventDefault();
        if (game.viewMode === 'overworld') applyUpdate((prev) => performOverworldMove(prev, -1, 0));
        else stepLocal(-1, 0);
        return;
      }
      if (e.code === 'Numpad6') {
        e.preventDefault();
        if (game.viewMode === 'overworld') applyUpdate((prev) => performOverworldMove(prev, 1, 0));
        else stepLocal(1, 0);
        return;
      }
      if (e.code === 'Numpad5') {
        e.preventDefault();
        applyUpdate((prev) => performWait(prev));
        return;
      }

        if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') dy = -1;
        else if (e.key === 's' || e.key === 'S' || e.key === 'ArrowDown') dy = 1;
        else if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') dx = -1;
        else if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') dx = 1;
        if (dx !== 0 || dy !== 0) {
          e.preventDefault();
          applyUpdate((prev) => performOverworldMove(prev, dx, dy));
        }
        return;
      }

      if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        applyUpdate((prev) => performExitToOverworld(prev));
        return;
      }

      if (targetingVerb === 'charge' && lookCursor && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        const tx = lookCursor.x;
        const ty = lookCursor.y;
        setTargetingVerb(null);
        setLookCursor(null);
        applyUpdate((prev) => performCharge(prev, tx, ty));
        return;
      }

      if (targetingPour && lookCursor && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        const liq = targetingPour;
        const vid = pourVesselId ?? undefined;
        const tx = lookCursor.x;
        const ty = lookCursor.y;
        setTargetingPour(null);
        setTargetingSplashId(null);
        setLookCursor(null);
        applyUpdate((prev) => performPourLiquid(prev, liq, tx, ty, vid));
        return;
      }

      if (targetingSplashId && lookCursor && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        const vid = targetingSplashId;
        const tx = lookCursor.x;
        const ty = lookCursor.y;
        setTargetingSplashId(null);
        setLookCursor(null);
        applyUpdate((prev) => performSplashLiquid(prev, vid, tx, ty));
        return;
      }

      if (targetingGrenadeId && lookCursor && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        const gid = targetingGrenadeId;
        const tx = lookCursor.x;
        const ty = lookCursor.y;
        setTargetingGrenadeId(null);
        setLookCursor(null);
        applyUpdate((prev) => performThrowItem(prev, gid, tx, ty));
        return;
      }

      if (targetingMissile && lookCursor && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        const tx = lookCursor.x;
        const ty = lookCursor.y;
        setTargetingMissile(false);
        setLookCursor(null);
        applyUpdate((prev) => performFireMissile(prev, tx, ty));
        return;
      }

      if (targetingAbility && lookCursor && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        const ab = targetingAbility;
        const tx = lookCursor.x;
        const ty = lookCursor.y;
        setTargetingAbility(null);
        setLookCursor(null);
        applyUpdate((prev) => performUseAbility(prev, ab, tx, ty));
        return;
      }

      // The number pad always moves; the number row fires the ability in that slot (and only moves if the
      // slot is empty). Read the physical key, so the pad works with NumLock off too (7 arrives as "Home").
      const padDigit =
        /^Numpad([1-9])$/.exec(e.code)?.[1] ?? (e.location === 3 && /^[1-9]$/.test(e.key) ? e.key : null);

      if (!padDigit && !e.ctrlKey && e.key >= '1' && e.key <= '9') {
        const idx = Number(e.key) - 1;
        const ab = game.player.abilities[idx];
        if (ab) {
          e.preventDefault();
          beginTargeting(ab.id);
          return;
        }
      }

      if (e.key === 'x' || e.key === 'X') {
        e.preventDefault();
        const mw = getPlayerMissileWeapon(game.player);
        const lockedMissileTarget = !e.shiftKey ? getLockedHostileTarget(game) : null;
        if (lockedMissileTarget && mw && getShotsLeft(game.player, mw) > 0) {
          setAutoExploring(false);
          setAutoAttacking(false);
          applyUpdate((prev) => performFireMissile(prev, lockedMissileTarget.x, lockedMissileTarget.y));
        } else {
          beginMissileTargeting();
        }
        return;
      }

      if (e.key === 't' || e.key === 'T') {
        const g = game.player.inventory.find((i) => i.grenadeKind);
        if (g) {
          e.preventDefault();
          beginGrenadeTargeting(g.id);
          return;
        }
      }

      if (e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        applyUpdate((prev) => performToggleSprint(prev));
        return;
      }

      if (e.key === 'v' || e.key === 'V') {
        e.preventDefault();
        applyUpdate((prev) => performCycleStance(prev));
        return;
      }

      // Phase 22: Dig / force, the browser-safe twin of Ctrl + direction (Ctrl+W closes the tab).
      if (e.key === '-' && !e.ctrlKey && game.viewMode === 'local') {
        e.preventDefault();
        setLookCursor(null);
        setTargetingVerb((v) => (v === 'dig' ? null : 'dig'));
        return;
      }

      // Quirk batch 6: Lift, then a direction: pick the pocket of whoever stands there.
      if ((e.key === '=' || e.key === '+') && !e.ctrlKey && game.viewMode === 'local') {
        e.preventDefault();
        setLookCursor(null);
        setTargetingVerb((v) => (v === 'lift' ? null : 'lift'));
        return;
      }

      if (e.key === 'l' || e.key === 'L') {
        e.preventDefault();
        setTargetingAbility(null);
        setTargetingMissile(false);
        setTargetingGrenadeId(null);
        setLookCursor((cur) => (cur ? null : { x: game.player.x, y: game.player.y }));
        return;
      }

      let dx = 0;
      let dy = 0;
      switch (padDigit ?? e.key) {
        case 'w':
        case 'W':
        case 'ArrowUp':
        case '8':
          dy = -1;
          break;
        case 's':
        case 'S':
        case 'ArrowDown':
        case '2':
          dy = 1;
          break;
        case 'a':
        case 'A':
        case 'ArrowLeft':
        case '4':
          dx = -1;
          break;
        case 'd':
        case 'D':
        case 'ArrowRight':
        case '6':
          dx = 1;
          break;
        case 'y':
        case 'Y':
        case 'q':
        case 'Q':
        case '7':
          dx = -1;
          dy = -1;
          break;
        case 'u':
        case 'U':
        case 'e':
        case 'E':
        case '9':
          dx = 1;
          dy = -1;
          break;
        case 'b':
        case 'B':
        case 'z':
        case 'Z':
        case '1':
          dx = -1;
          dy = 1;
          break;
        case 'n':
        case 'N':
        case 'c':
        case 'C':
        case '3':
          dx = 1;
          dy = 1;
          break;
        default:
          break;
      }

      if (dx !== 0 || dy !== 0) {
        e.preventDefault();
        setAutoAttacking(false);
        if (targetingVerb === 'juke') {
          setTargetingVerb(null);
          applyUpdate((prev) => performJuke(prev, dx, dy));
        } else if (targetingVerb === 'dig') {
          setTargetingVerb(null);
          applyUpdate((prev) => performMoveOrAttack(prev, dx, dy, true));
        } else if (targetingVerb === 'lift') {
          setTargetingVerb(null);
          applyUpdate((prev) => performLift(prev, dx, dy));
        } else if (targetingVerb === 'spray') {
          setTargetingVerb(null);
          const sid = sprayItemId;
          if (sid) applyUpdate((prev) => performSprayABrain(prev, sid, dx, dy));
        } else if (lookCursor) {
          setLookCursor((cur) =>
            cur
              ? {
                  x: Math.max(0, Math.min(mapDims.w - 1, cur.x + dx)),
                  y: Math.max(0, Math.min(mapDims.h - 1, cur.y + dy)),
                }
              : null
          );
        } else {
          const forceAtk = e.ctrlKey;
          stepLocal(dx, dy, forceAtk);
        }
        return;
      }

      if (lookCursor) return;

      const curTile = game.tiles[idxOf(game.player.x, game.player.y)];
      const isDescendKey =
        e.key === '>' ||
        (e.shiftKey && e.code === 'Period') ||
        ((e.key === '.' || e.code === 'Period') && curTile.kind === 'stairs_down');
      const isAscendKey =
        e.key === '<' ||
        (e.shiftKey && e.code === 'Comma') ||
        ((e.key === ',' || e.code === 'Comma') && curTile.kind === 'stairs_up');

      if (isDescendKey) {
        e.preventDefault();
        takeStairs('down');
      } else if (isAscendKey) {
        e.preventDefault();
        takeStairs('up');
      } else if (e.key === 'Enter') {
        if (curTile.kind === 'stairs_down') {
          e.preventDefault();
          applyUpdate((prev) => performStairs(prev, 'down'));
        } else if (curTile.kind === 'stairs_up') {
          e.preventDefault();
          applyUpdate((prev) => performStairs(prev, 'up'));
        }
      } else if (e.key === '.' || e.key === ' ' || padDigit === '5') {
        e.preventDefault();
        applyUpdate((prev) => performWait(prev));
      } else if (e.key === 'g' || e.key === 'G' || e.key === ',') {
        e.preventDefault();
        applyUpdate((prev) => performPickup(prev));
      } else if (e.key === 'h' || e.key === 'H') {
        e.preventDefault();
        applyUpdate((prev) => performCloseDoor(prev));
      } else if (e.key === 'o' || e.key === 'O') {
        e.preventDefault();
        setAutoExploring(true);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    phase,
    game,
    lookCursor,
    targetingAbility,
    targetingMissile,
    beginMissileTargeting,
    beginGrenadeTargeting,
    targetingGrenadeId,
    targetingPour,
    pourVesselId,
    targetingSplashId,
    showPauseMenu,
    showControlsGuide,
    showFirstTips,
    dismissFirstTips,
    showInventory,
    showFactions,
    showJournal,
    showSkills,
    showLog,
    charTab,
    invSwapPartId,
    invPopup,
    showCampfire,
    showNook,
    showBand,
    autoExploring,
    applyUpdate,
    beginTargeting,
  , keymap, showRemap, bindingAction, saveKeymap, showDestinations, travelTo, takeStairs, autoAttacking, targetingVerb, sprayItemId, toggleAutoAttack, triggerChargeVerb, triggerJukeVerb, triggerDisarmVerb]);

  // Clear lingering button focus when all modals close so Enter/Space drive the game cleanly.
  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const anyModal =
      showPauseMenu ||
      showInventory ||
      showFactions ||
      showJournal ||
      showSkills ||
      showLog ||
      showCampfire ||
      showNook ||
      showBand ||
      showControlsGuide ||
      showRemap ||
      showDestinations ||
      showFirstTips ||
      Boolean(game.activeTalkNpcId) ||
      Boolean(game.activeTradeNpcId) ||
      Boolean(game.openContainer) ||
      Boolean(game.pylonPromptOpen) ||
      Boolean(game.verdictPromptOpen);
    if (!anyModal && document.activeElement instanceof HTMLButtonElement) {
      document.activeElement.blur();
    }
  }, [
    phase,
    showPauseMenu,
    showInventory,
    showFactions,
    showJournal,
    showSkills,
    showLog,
    showCampfire,
    showNook,
    showBand,
    showControlsGuide,
    showRemap,
    showDestinations,
    showFirstTips,
    game.activeTalkNpcId,
    game.activeTradeNpcId,
    game.openContainer,
    game.pylonPromptOpen,
    game.verdictPromptOpen,
  ]);

  /** How the thing being aimed flies, or null when nothing that flies is being aimed. */
  const aimStyle = targetingMissile ? 'bolt' : targetingAbility === 'light_manipulation' ? 'beam' : targetingGrenadeId ? 'lob' : null;

  // Main Canvas Rendering
  useEffect(() => {
    bindStateMap(game);
    if (phase !== 'PLAYING') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const shown = canvas.getBoundingClientRect();

    if (game.viewMode === 'overworld') {
      // Cartography is drawn at native device resolution, so nothing is resampled at any stage scale.
      const view: OverworldArtView = {
        tiles: game.overworld,
        cols: OW_W,
        rows: OW_H,
        width: Math.max(OW_W, Math.round(shown.width * dpr)),
        height: Math.max(OW_H, Math.round(shown.height * dpr)),
        seed: artSeedFromString(game.seed),
      };
      if (canvas.width !== view.width || canvas.height !== view.height) {
        canvas.width = view.width;
        canvas.height = view.height;
      }
      const key = getOverworldArtKey(view);
      let layer = overworldLayerRef.current;
      if (!layer || layer.key !== key) {
        const layerCanvas = layer?.canvas ?? document.createElement('canvas');
        layerCanvas.width = view.width;
        layerCanvas.height = view.height;
        const layerCtx = layerCanvas.getContext('2d');
        if (!layerCtx) return;
        drawOverworldTerrain(layerCtx, view);
        layer = { key, canvas: layerCanvas };
        overworldLayerRef.current = layer;
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(layer.canvas, 0, 0);
      drawOverworldMarkers(ctx, view, { x: game.owX, y: game.owY }, hoverTile, getQuestMarkers(game));
      return;
    }

    // Whole-number supersampling keeps tile edges and sprites seam-free while matching the enlarged playfield.
    const res = Math.max(1, Math.min(4, Math.ceil((shown.width * dpr) / CANVAS_W - 0.05)));
    if (canvas.width !== CANVAS_W * res || canvas.height !== CANVAS_H * res) {
      canvas.width = CANVAS_W * res;
      canvas.height = CANVAS_H * res;
    }
    ctx.setTransform(res, 0, 0, res, 0, 0);
    ctx.imageSmoothingEnabled = false;

    ctx.fillStyle = '#040a0c';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    // Phase 24A: from here on everything is drawn in map pixels; the camera shifts them into the view.
    const camOrigin = tileToScreen(camera, 0, 0);
    ctx.setTransform(res, 0, 0, res, camOrigin.x * res, camOrigin.y * res);
    const cull = getViewBounds(camera);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Local Zone Render — per-biome palettes for surface zones, shifting darker/colder in deep strata
    const activeOwTile = game.overworld[owIdxOf(game.owX, game.owY)];
    const rawLocalBiome = activeOwTile?.biome ?? 'salt_dunes';
    const localBiomeKey =
      rawLocalBiome === 'settlement'
        ? (game.subX ?? 1) !== 1 || (game.subY ?? 1) !== 1
          ? activeOwTile?.originBiome ?? 'bone_jungle'
          : activeOwTile?.settlementId === 'salt_well' || activeOwTile?.name === 'Salt-Well Outpost'
            ? 'salt_dunes'
            : activeOwTile?.settlementId === 'spindle_bazaar' || activeOwTile?.name === 'Spindle Bazaar'
              ? 'mountains'
              : activeOwTile?.settlementId === 'frontier_village' && activeOwTile?.originBiome
                ? activeOwTile.originBiome
                : 'settlement'
        : rawLocalBiome;

    const localArtSeed = localArtSeedFromString(
      `${game.seed}:${game.owX},${game.owY}:${game.subX ?? 1},${game.subY ?? 1}:${game.depth}`
    );
    const resolvedBiome = localBiomeKey as OverworldBiome;
    const vCx = Math.floor(camera.mapW / 2);
    const vCy = Math.floor(camera.mapH / 2);

    for (let y = cull.y0; y <= cull.y1; y++) {
      for (let x = cull.x0; x <= cull.x1; x++) {
        const i = idxOf(x, y);
        if (game.explored[i] !== 1) continue;

        const isVisible = game.visible[i] === 1;
        const tile = game.tiles[i];
        const px = x * TILE_W;
        const py = y * TILE_H;
        const isBossSanctumWall =
          tile.kind === 'wall' &&
          game.depth === 5 &&
          x >= vCx - 7 &&
          x <= vCx + 7 &&
          y >= vCy - 4 &&
          y <= vCy + 4;

        drawLocalTileOnCanvas(ctx, {
          tiles: game.tiles,
          x,
          y,
          cols: camera.mapW,
          rows: camera.mapH,
          px,
          py,
          tileW: TILE_W,
          tileH: TILE_H,
          biome: resolvedBiome,
          depth: game.depth,
          biomeTint: game.biomeTint,
          isVisible,
          artSeed: localArtSeed,
          isBossSanctumWall,
        });

        if (tile.kind === 'wall') {
          if (isVisible && tile.wallHp !== undefined && tile.maxWallHp && tile.wallHp < tile.maxWallHp) {
            ctx.strokeStyle = '#020617';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(px + 3, py + 3);
            ctx.lineTo(px + TILE_W * 0.52, py + TILE_H * 0.48);
            ctx.lineTo(px + TILE_W - 4, py + TILE_H - 3);
            ctx.stroke();
            const pct = Math.max(0, tile.wallHp / tile.maxWallHp);
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(px + 2, py + TILE_H - 3, TILE_W - 4, 2);
            ctx.fillStyle = '#fbbf24';
            ctx.fillRect(px + 2, py + TILE_H - 3, Math.round((TILE_W - 4) * pct), 2);
          }
        } else if (tile.kind === 'vault_door') {
          if (isVisible && tile.wallHp !== undefined && tile.maxWallHp && tile.wallHp < tile.maxWallHp) {
            const pct = Math.max(0, tile.wallHp / tile.maxWallHp);
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(px + 2, py + TILE_H - 3, TILE_W - 4, 2);
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(px + 2, py + TILE_H - 3, Math.round((TILE_W - 4) * pct), 2);
          }
        } else if (tile.kind !== 'door' && tile.kind !== 'furniture' && tile.kind !== 'pillar') {
          if ((tile.normalityTurns ?? 0) > 0) {
            ctx.fillStyle = '#cbd5e1';
            ctx.globalAlpha = isVisible ? 0.22 : 0.08;
            ctx.fillRect(px + 1, py + 1, TILE_W - 2, TILE_H - 2);
            ctx.globalAlpha = isVisible ? 0.65 : 0.25;
            ctx.strokeStyle = '#e2e8f0';
            ctx.lineWidth = 1;
            ctx.strokeRect(px + 3.5, py + 3.5, TILE_W - 7, TILE_H - 7);
            ctx.globalAlpha = 1;
          }
          if ((tile.gasTurns ?? 0) > 0) {
            ctx.fillStyle = '#a3e635';
            ctx.globalAlpha = isVisible ? 0.24 : 0.09;
            ctx.fillRect(px + 1, py + 1, TILE_W - 2, TILE_H - 2);
            ctx.globalAlpha = isVisible ? 0.6 : 0.22;
            ctx.strokeStyle = '#bef264';
            ctx.lineWidth = 1;
            ctx.strokeRect(px + 2.5, py + 2.5, TILE_W - 5, TILE_H - 5);
            ctx.globalAlpha = 1;
          }
          if ((tile.forceWallTurns ?? 0) > 0) {
            ctx.fillStyle = '#22d3ee';
            ctx.globalAlpha = isVisible ? 0.34 : 0.14;
            ctx.fillRect(px + 1, py + 1, TILE_W - 2, TILE_H - 2);
            ctx.globalAlpha = isVisible ? 0.92 : 0.4;
            ctx.strokeStyle = '#a5f3fc';
            ctx.lineWidth = 1.6;
            ctx.strokeRect(px + 2, py + 2, TILE_W - 4, TILE_H - 4);
            ctx.globalAlpha = 1;
          }
        }
      }
    }

    // The Cherub's raised halberd: the tiles its Gilded Reaping will strike on its next action.
    for (const i of getTelegraphedTiles(game)) {
      if (game.visible[i] !== 1) continue;
      const tx = i % camera.mapW;
      const ty = Math.floor(i / camera.mapW);
      ctx.fillStyle = '#ef4444';
      ctx.globalAlpha = 0.28;
      ctx.fillRect(tx * TILE_W + 1, ty * TILE_H + 1, TILE_W - 2, TILE_H - 2);
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(tx * TILE_W + 1.5, ty * TILE_H + 1.5, TILE_W - 3, TILE_H - 3);
      ctx.globalAlpha = 1;
    }

    for (const item of game.groundItems) {
      if (item.x === undefined || item.y === undefined) continue;
      if (game.visible[idxOf(item.x, item.y)] !== 1) continue;
      if (altOverlay) {
        ctx.fillStyle = 'rgba(16, 185, 129, 0.28)';
        ctx.fillRect(item.x * TILE_W + 1, item.y * TILE_H + 1, TILE_W - 2, TILE_H - 2);
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 1;
        ctx.strokeRect(item.x * TILE_W + 0.5, item.y * TILE_H + 0.5, TILE_W - 1, TILE_H - 1);
      }
      drawLocalGroundItemOnCanvas(ctx, item, item.x * TILE_W, item.y * TILE_H, TILE_W, TILE_H);
    }

    for (const vortex of game.vortices ?? []) {
      if (game.visible[idxOf(vortex.x, vortex.y)] !== 1) continue;
      const vx = vortex.x * TILE_W + TILE_W / 2;
      const vy = vortex.y * TILE_H + TILE_H / 2;
      ctx.save();
      ctx.beginPath();
      ctx.arc(vx, vy, TILE_W * 0.44, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(168, 85, 247, 0.34)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#e879f9';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(vx, vy, TILE_W * 0.22, 0, Math.PI * 2);
      ctx.fillStyle = '#090212';
      ctx.fill();
      ctx.strokeStyle = '#f5d0fe';
      ctx.lineWidth = 1.25;
      ctx.stroke();
      ctx.restore();
    }

    // Doors standing open: oriented timber jambs & swung-open leaf nub.
    for (let y = cull.y0; y <= cull.y1; y++) {
      for (let x = cull.x0; x <= cull.x1; x++) {
        const i = idxOf(x, y);
        if (game.explored[i] !== 1 || !isOpenDoorway(game.tiles[i])) continue;
        drawOpenDoorwayOnCanvas(ctx, game.tiles, x, y, camera.mapW, camera.mapH, x * TILE_W, y * TILE_H, TILE_W, TILE_H, game.visible[i] === 1);
      }
    }

    // The effects layer flashes a hit for a moment; only without motion does the struck figure stay white.
    const settled = (a: TobActor): TobActor => (motionOn && a.hitFlash ? { ...a, hitFlash: 0 } : a);
    const drawCreature = (creature: TobActor, px: number, py: number) => {
      drawActorSpriteOnCanvas(ctx, settled(creature), px, py, TILE_W, TILE_H);
    };

    for (const enemy of game.enemies) {
      if (game.visible[idxOf(enemy.x, enemy.y)] !== 1) {
        if (isActorThermallyDetected(game, enemy)) {
          const tpx = enemy.x * TILE_W;
          const tpy = enemy.y * TILE_H;
          ctx.save();
          ctx.fillStyle = 'rgba(251, 146, 60, 0.28)';
          ctx.fillRect(tpx + 2, tpy + 2, TILE_W - 4, TILE_H - 4);
          ctx.strokeStyle = '#fb923c';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(tpx + 2.5, tpy + 2.5, TILE_W - 5, TILE_H - 5);
          ctx.fillStyle = '#fed7aa';
          ctx.font = 'bold 12px "DejaVu Sans Mono", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('◎', tpx + TILE_W / 2, tpy + TILE_H / 2 + 1);
          ctx.restore();
        }
        continue;
      }
      const px = enemy.x * TILE_W;
      const py = enemy.y * TILE_H;
      // Phase 12.3: a provoked or faction-hostile trader loses the calm blue wash.
      const calmMerchant = !!enemy.isMerchant && !isHostileToPlayer(game, enemy);

      if (altOverlay) {
        const isAlly = !!enemy.isFollower;
        const isNeutral = calmMerchant || (!enemy.isMerchant && !isHostileToPlayer(game, enemy) && !enemy.isBoss);
        ctx.fillStyle = isAlly
          ? 'rgba(56, 189, 248, 0.34)'
          : isNeutral
            ? 'rgba(245, 158, 11, 0.32)'
            : 'rgba(239, 68, 68, 0.36)';
        ctx.fillRect(px + 1, py + 1, TILE_W - 2, TILE_H - 2);
        ctx.strokeStyle = isAlly ? '#38bdf8' : isNeutral ? '#fbbf24' : '#f87171';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(px + 0.75, py + 0.75, TILE_W - 1.5, TILE_H - 1.5);
      } else if (enemy.isFollower) {
        // Subtle underfoot companion line instead of a boxy tile wash
        ctx.fillStyle = 'rgba(56, 189, 248, 0.6)';
        ctx.fillRect(px + 5, py + TILE_H - 2, TILE_W - 10, 1);
      } else if (calmMerchant) {
        // Understated ground marker (muted underline + tiny brass coin pip) — never a UI border box
        ctx.fillStyle = 'rgba(217, 178, 92, 0.45)';
        ctx.fillRect(px + 6, py + TILE_H - 2, TILE_W - 12, 1);
        ctx.fillStyle = '#05080c';
        ctx.fillRect(px + TILE_W - 5, py + TILE_H - 5, 4, 4);
        ctx.fillStyle = '#d4a64a';
        ctx.fillRect(px + TILE_W - 4, py + TILE_H - 4, 2, 2);
      }

      if (enemy.asleep) {
        ctx.save();
        ctx.fillStyle = '#05080c';
        ctx.fillRect(px + TILE_W - 8, py, 8, 9);
        ctx.fillStyle = '#c7d2fe';
        ctx.font = 'bold 9px "DejaVu Sans Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText('z', px + TILE_W - 4, py);
        ctx.restore();
      }

      if ((enemy.forceBubbleTurns ?? 0) > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(px + TILE_W / 2, py + TILE_H / 2, TILE_W * 0.48, 0, Math.PI * 2);
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.restore();
      }

      if (game.lockedTargetId && enemy.id === game.lockedTargetId) {
        ctx.fillStyle = 'rgba(244, 63, 94, 0.22)';
        ctx.fillRect(px, py, TILE_W, TILE_H);
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 2;
        const c = 5;
        ctx.beginPath();
        ctx.moveTo(px + 1, py + c); ctx.lineTo(px + 1, py + 1); ctx.lineTo(px + c, py + 1);
        ctx.moveTo(px + TILE_W - c, py + 1); ctx.lineTo(px + TILE_W - 1, py + 1); ctx.lineTo(px + TILE_W - 1, py + c);
        ctx.moveTo(px + 1, py + TILE_H - c); ctx.lineTo(px + 1, py + TILE_H - 1); ctx.lineTo(px + c, py + TILE_H - 1);
        ctx.moveTo(px + TILE_W - c, py + TILE_H - 1); ctx.lineTo(px + TILE_W - 1, py + TILE_H - 1); ctx.lineTo(px + TILE_W - 1, py + TILE_H - c);
        ctx.stroke();
      }

      if (enemy.isLegendary && !enemy.isBoss && !calmMerchant) {
        ctx.fillStyle = 'rgba(232, 121, 249, 0.16)';
        ctx.fillRect(px, py, TILE_W, TILE_H);
        ctx.strokeStyle = '#e879f9';
        ctx.lineWidth = 1;
        ctx.strokeRect(px + 0.5, py + 0.5, TILE_W - 1, TILE_H - 1);
      }
      if (enemy.isBoss && !calmMerchant) {
        ctx.fillStyle = 'rgba(250, 204, 21, 0.18)';
        ctx.fillRect(px, py, TILE_W, TILE_H);
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1;
        ctx.strokeRect(px + 0.5, py + 0.5, TILE_W - 1, TILE_H - 1);
      }
      if (enemy.isDormantBody || enemy.isTemporalClone) {
        // Your own body (empty) or an echo of it: same figure, half there.
        drawCreature(enemy, px, py);
        ctx.save();
        ctx.setLineDash([2, 3]);
        ctx.strokeStyle = enemy.isDormantBody ? '#e879f9' : '#a78bfa';
        ctx.lineWidth = enemy.isDormantBody ? 2 : 1;
        ctx.strokeRect(px + 1, py + 1, TILE_W - 2, TILE_H - 2);
        ctx.restore();
      } else {
        drawCreature(enemy, px, py);
      }

      // Gold mark: speaking to them moves a quest. Teal pip: they have work to offer.
      const interest = calmMerchant ? getQuestInterest(game, enemy) : null;
      if (interest === 'act') {
        ctx.fillStyle = '#05080c';
        ctx.fillRect(px + TILE_W - 6, py, 6, 11);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(px + TILE_W - 4, py + 1, 2, 6);
        ctx.fillRect(px + TILE_W - 4, py + 8, 2, 2);
      } else if (interest === 'offer') {
        ctx.fillStyle = '#05080c';
        ctx.fillRect(px + TILE_W - 5, py, 5, 5);
        ctx.fillStyle = '#5eead4';
        ctx.fillRect(px + TILE_W - 4, py + 1, 3, 3);
      }

      if (enemy.hp < enemy.maxHp) {
        const pct = Math.max(0, enemy.hp / enemy.maxHp);
        ctx.fillStyle = '#2a0e10';
        ctx.fillRect(px + 2, py + TILE_H - 3, TILE_W - 4, 2);
        ctx.fillStyle = enemy.isFollower ? '#38bdf8' : pct > 0.4 ? '#f59e0b' : '#ef4444';
        ctx.fillRect(px + 2, py + TILE_H - 3, Math.round((TILE_W - 4) * pct), 2);
      }
    }

    {
      const p = game.player;
      const px = p.x * TILE_W;
      const py = p.y * TILE_H;
      ctx.fillStyle = 'rgba(254, 240, 138, 0.38)';
      ctx.fillRect(px + 5, py + TILE_H - 2, TILE_W - 10, 1);
      drawCreature(p, px, py);
      if (p.id !== 'player') {
        // Wearing someone else (dominating, or trapped in a host for good).
        ctx.strokeStyle = '#e879f9';
        ctx.lineWidth = 2;
        ctx.strokeRect(px + 1, py + 1, TILE_W - 2, TILE_H - 2);
      }
    }


    if (targetingGrenadeId && lookCursor) {
      const gItem = game.player.inventory.find((i) => i.id === targetingGrenadeId);
      const throwR = gItem?.corpse ? getCorpseThrowRange(gItem) : 9;
      const blastR = gItem?.corpse ? 0 : 1;
      const outOfRange = Math.hypot(lookCursor.x - game.player.x, lookCursor.y - game.player.y) > throwR + 0.5;
      const blastFill = outOfRange
        ? 'rgba(239, 68, 68, 0.28)'
        : gItem?.grenadeKind === 'freeze'
          ? 'rgba(103, 232, 249, 0.24)'
          : gItem?.grenadeKind === 'acid'
            ? 'rgba(163, 230, 53, 0.24)'
            : gItem?.grenadeKind === 'normality'
              ? 'rgba(203, 213, 225, 0.26)'
              : gItem?.grenadeKind === 'vortex'
                ? 'rgba(192, 132, 252, 0.30)'
                : gItem?.grenadeKind === 'emp'
                  ? 'rgba(56, 189, 248, 0.28)'
                  : gItem?.grenadeKind === 'flare'
                    ? 'rgba(253, 224, 71, 0.26)'
                    : gItem?.grenadeKind === 'concussion'
                      ? 'rgba(226, 232, 240, 0.28)'
                      : gItem?.grenadeKind === 'brine'
                        ? 'rgba(45, 212, 191, 0.28)'
                : 'rgba(251, 146, 60, 0.28)';
      const blastStroke = outOfRange
        ? '#ef4444'
        : gItem?.grenadeKind === 'freeze'
          ? '#67e8f9'
          : gItem?.grenadeKind === 'acid'
            ? '#a3e635'
            : gItem?.grenadeKind === 'normality'
              ? '#cbd5e1'
              : gItem?.grenadeKind === 'vortex'
                ? '#c084fc'
                : gItem?.grenadeKind === 'emp'
                  ? '#38bdf8'
                  : gItem?.grenadeKind === 'flare'
                    ? '#fde047'
                    : gItem?.grenadeKind === 'concussion'
                      ? '#e2e8f0'
                      : gItem?.grenadeKind === 'brine'
                        ? '#2dd4bf'
                : '#fb923c';

      for (let dy = -blastR; dy <= blastR; dy++) {
        for (let dx = -blastR; dx <= blastR; dx++) {
          const bx = lookCursor.x + dx;
          const by = lookCursor.y + dy;
          if (!inBounds(bx, by)) continue;
          ctx.fillStyle = blastFill;
          ctx.fillRect(bx * TILE_W + 1, by * TILE_H + 1, TILE_W - 2, TILE_H - 2);
        }
      }
      ctx.strokeStyle = blastStroke;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(
        (lookCursor.x - blastR) * TILE_W + 1,
        (lookCursor.y - blastR) * TILE_H + 1,
        TILE_W * (2 * blastR + 1) - 2,
        TILE_H * (2 * blastR + 1) - 2
      );
    }

    if ((game.player.phaseTurns ?? 0) > 0) {
      // PHASED AURA
      const pcx = game.player.x * TILE_W + TILE_W / 2;
      const pcy = game.player.y * TILE_H + TILE_H / 2;
      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = '#e879f9';
      ctx.fillStyle = 'rgba(192, 132, 252, 0.18)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pcx, pcy, TILE_W * 0.78, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    if ((game.player.forceBubbleTurns ?? 0) > 0) {
      // FORCE BUBBLE AURA
      const bcx = game.player.x * TILE_W + TILE_W / 2;
      const bcy = game.player.y * TILE_H + TILE_H / 2;
      ctx.save();
      ctx.strokeStyle = '#22d3ee';
      ctx.fillStyle = 'rgba(34, 211, 238, 0.14)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(bcx, bcy, TILE_W * 0.85, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Phase 13.1: open-sky light — cool wash at night, warm cast at dawn/dusk and over a desert High Sun.
    if (game.depth === 0) {
      const clk = getTobTime(game.turn);
      const tint =
        clk.phase === 'midnight'
          ? 'rgba(8, 14, 48, 0.26)'
          : clk.phase === 'night'
            ? 'rgba(10, 18, 56, 0.18)'
            : clk.phase === 'dusk' || clk.phase === 'dawn'
              ? 'rgba(120, 52, 24, 0.07)'
              : clk.phase === 'high_sun' && (localBiomeKey === 'salt_dunes' || localBiomeKey === 'glass_steppe' || localBiomeKey === 'salt_canyons')
                ? 'rgba(255, 196, 96, 0.05)'
                : null;
      if (tint) {
        ctx.fillStyle = tint;
        ctx.fillRect(camera.x * TILE_W, camera.y * TILE_H, CANVAS_W, CANVAS_H);
      }
    }

    if (targetingPour) {
      // POUR REACH RING (self + 8 adjacent tiles)
      const col = LIQUID_COLORS[targetingPour];
      ctx.fillStyle = col;
      ctx.globalAlpha = 0.14;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const rx = game.player.x + dx;
          const ry = game.player.y + dy;
          if (!inBounds(rx, ry)) continue;
          ctx.fillRect(rx * TILE_W + 1, ry * TILE_H + 1, TILE_W - 2, TILE_H - 2);
        }
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(
        (game.player.x - 1) * TILE_W + 1,
        (game.player.y - 1) * TILE_H + 1,
        TILE_W * 3 - 2,
        TILE_H * 3 - 2
      );
    }

    const splashVessel = targetingSplashId
      ? game.player.inventory.find((i) => i.id === targetingSplashId)
      : undefined;
    if (splashVessel && isVesselItem(splashVessel)) {
      // SPLASH / THROW: reach disc, arc line (red when blocked) and impact footprint.
      const shatters = VESSEL_DEFS[splashVessel.vesselKind].shatters;
      const range = shatters ? PHIAL_THROW_RANGE : SPLASH_RANGE;
      const col = splashVessel.liquidKind ? LIQUID_COLORS[splashVessel.liquidKind] : '#bae6fd';
      const { x: sx, y: sy } = game.player;
      ctx.fillStyle = col;
      ctx.globalAlpha = 0.07;
      for (let dy = -range; dy <= range; dy++) {
        for (let dx = -range; dx <= range; dx++) {
          const rx = sx + dx;
          const ry = sy + dy;
          if (!inBounds(rx, ry) || Math.hypot(dx, dy) > range + 0.5) continue;
          if (game.visible[idxOf(rx, ry)] !== 1) continue;
          ctx.fillRect(rx * TILE_W + 1, ry * TILE_H + 1, TILE_W - 2, TILE_H - 2);
        }
      }
      ctx.globalAlpha = 1;
      if (lookCursor) {
        const lt = game.tiles[idxOf(lookCursor.x, lookCursor.y)];
        const clear =
          !(lookCursor.x === sx && lookCursor.y === sy) &&
          Math.hypot(lookCursor.x - sx, lookCursor.y - sy) <= range + 0.5 &&
          !isOpaqueTile(lt.kind) &&
          checkShot(game, game.player, lookCursor.x, lookCursor.y, 'lob').verdict !== 'wall';
        const lineCol = clear ? col : '#ef4444';
        ctx.strokeStyle = lineCol;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(sx * TILE_W + TILE_W / 2, sy * TILE_H + TILE_H / 2);
        ctx.lineTo(lookCursor.x * TILE_W + TILE_W / 2, lookCursor.y * TILE_H + TILE_H / 2);
        ctx.stroke();
        ctx.setLineDash([]);
        const r = shatters ? 1 : 0;
        ctx.fillStyle = lineCol;
        ctx.globalAlpha = 0.26;
        ctx.fillRect((lookCursor.x - r) * TILE_W, (lookCursor.y - r) * TILE_H, TILE_W * (2 * r + 1), TILE_H * (2 * r + 1));
        ctx.globalAlpha = 1;
        ctx.strokeRect((lookCursor.x - r) * TILE_W + 1, (lookCursor.y - r) * TILE_H + 1, TILE_W * (2 * r + 1) - 2, TILE_H * (2 * r + 1) - 2);
      }
    }

    if (aimStyle && lookCursor && (lookCursor.x !== game.player.x || lookCursor.y !== game.player.y)) {
      // SHOT PATH: every tile the shot crosses; red from whatever stops it to where you were aiming.
      const shot = checkShot(game, game.player, lookCursor.x, lookCursor.y, aimStyle);
      const spoiled = shot.verdict === 'wall' || shot.verdict === 'friend';
      const col = aimStyle === 'beam' ? '#fde047' : aimStyle === 'lob' ? '#fdba74' : '#e7dcc0';
      const end = shot.path[shot.path.length - 1];
      const mid = (v: number, size: number) => v * size + size / 2;
      for (const pt of shot.path) {
        if (pt === end) continue;
        ctx.fillStyle = '#05080c';
        ctx.fillRect(mid(pt.x, TILE_W) - 3, mid(pt.y, TILE_H) - 3, 6, 6);
        ctx.fillStyle = col;
        ctx.fillRect(mid(pt.x, TILE_W) - 2, mid(pt.y, TILE_H) - 2, 4, 4);
      }
      if (shot.verdict !== 'clear') {
        ctx.strokeStyle = spoiled ? '#ef4444' : '#fb923c';
        ctx.lineWidth = 2;
        const ex = end.x * TILE_W;
        const ey = end.y * TILE_H;
        ctx.strokeRect(ex + 2, ey + 2, TILE_W - 4, TILE_H - 4);
        if (spoiled) {
          ctx.beginPath();
          ctx.moveTo(ex + 5, ey + 6);
          ctx.lineTo(ex + TILE_W - 5, ey + TILE_H - 6);
          ctx.moveTo(ex + TILE_W - 5, ey + 6);
          ctx.lineTo(ex + 5, ey + TILE_H - 6);
          ctx.stroke();
        }
        ctx.save();
        ctx.setLineDash([3, 4]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(mid(end.x, TILE_W), mid(end.y, TILE_H));
        ctx.lineTo(mid(lookCursor.x, TILE_W), mid(lookCursor.y, TILE_H));
        ctx.stroke();
        ctx.restore();
      }
    }

    if (lookCursor) {
      const px = lookCursor.x * TILE_W;
      const py = lookCursor.y * TILE_H;
      ctx.strokeStyle = targetingGrenadeId
        ? '#fb923c'
        : targetingMissile
          ? '#f87171'
          : targetingSplashId
            ? '#5eead4'
            : targetingPour
              ? LIQUID_COLORS[targetingPour]
              : targetingAbility
                ? '#d8b4fe'
                : '#38bdf8';
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 1, py + 1, TILE_W - 2, TILE_H - 2);
    } else if (hoverTile && game.explored[idxOf(hoverTile.x, hoverTile.y)] === 1) {
      ctx.strokeStyle = 'rgba(94, 234, 212, 0.45)';
      ctx.lineWidth = 1;
      ctx.strokeRect(hoverTile.x * TILE_W + 1, hoverTile.y * TILE_H + 1, TILE_W - 2, TILE_H - 2);
    }
  }, [phase, game, camera, lookCursor, hoverTile, targetingAbility, targetingMissile, targetingGrenadeId, targetingPour, targetingSplashId, aimStyle, motionOn, altOverlay, viewportTick]);

  // Zone Minimap Canvas
  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const mini = minimapRef.current;
    if (!mini) return;
    const ctx = mini.getContext('2d');
    if (!ctx) return;

    // Phase 24A: the whole map, unstretched and centred, drawn at device pixels with rounded cell edges so
    // every size stays crisp; a frame marks what the playfield shows.
    const dpr = window.devicePixelRatio || 1;
    const box = mini.getBoundingClientRect();
    const w = Math.max(1, Math.round(box.width * dpr));
    const h = Math.max(1, Math.round(box.height * dpr));
    if (mini.width !== w || mini.height !== h) {
      mini.width = w;
      mini.height = h;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#03080a';
    ctx.fillRect(0, 0, w, h);
    const scale = Math.min(w / camera.mapW, h / camera.mapH);
    const ox = Math.floor((w - camera.mapW * scale) / 2);
    const oy = Math.floor((h - camera.mapH * scale) / 2);
    const edge = (n: number, o: number) => o + Math.round(n * scale);
    const cell = (x: number, y: number) => {
      const x0 = edge(x, ox);
      const y0 = edge(y, oy);
      ctx.fillRect(x0, y0, edge(x + 1, ox) - x0, edge(y + 1, oy) - y0);
    };
    ctx.fillStyle = '#050d10';
    ctx.fillRect(ox, oy, edge(camera.mapW, 0), edge(camera.mapH, 0));

    for (let y = 0; y < camera.mapH; y++) {
      for (let x = 0; x < camera.mapW; x++) {
        const i = idxOf(x, y);
        if (game.explored[i] !== 1) continue;
        const vis = game.visible[i] === 1;
        const t = game.tiles[i];
        if (t.kind === 'wall' || t.kind === 'pillar' || t.kind === 'furniture') {
          ctx.fillStyle = vis ? '#2f5d68' : '#142a30';
        } else if (t.kind === 'stairs_down') {
          ctx.fillStyle = '#22d3ee';
        } else if (t.kind === 'stairs_up') {
          ctx.fillStyle = '#fde047';
        } else if (t.liquid) {
          ctx.fillStyle = vis ? LIQUID_COLORS[t.liquid.kind] : '#173842';
        } else {
          ctx.fillStyle = vis ? '#102429' : '#081316';
        }
        cell(x, y);
      }
    }

    for (const e of game.enemies) {
      if (game.visible[idxOf(e.x, e.y)] !== 1) continue;
      ctx.fillStyle = e.isFollower || (e.isMerchant && !isHostileToPlayer(game, e)) ? '#38bdf8' : '#ef4444';
      cell(e.x, e.y);
    }

    if (camera.mapW > camera.cols || camera.mapH > camera.rows) {
      const lw = Math.max(1, Math.round(dpr));
      const fx = edge(camera.x, ox);
      const fy = edge(camera.y, oy);
      ctx.strokeStyle = 'rgba(94, 234, 212, 0.8)';
      ctx.lineWidth = lw;
      ctx.strokeRect(fx + lw / 2, fy + lw / 2, edge(camera.x + camera.cols, ox) - fx - lw, edge(camera.y + camera.rows, oy) - fy - lw);
    }

    // The pilgrim: a bright cell with a dark ring, so it reads over any ground.
    const px0 = edge(game.player.x, ox);
    const py0 = edge(game.player.y, oy);
    const ring = Math.max(1, Math.round(dpr));
    ctx.fillStyle = '#020617';
    ctx.fillRect(px0 - ring, py0 - ring, edge(game.player.x + 1, ox) - px0 + ring * 2, edge(game.player.y + 1, oy) - py0 + ring * 2);
    ctx.fillStyle = '#fef08a';
    cell(game.player.x, game.player.y);
  }, [phase, game, camera, viewportTick]);

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (game.viewMode === 'overworld') {
      const gx = Math.floor(((e.clientX - rect.left) / rect.width) * OW_W);
      const gy = Math.floor(((e.clientY - rect.top) / rect.height) * OW_H);
      if (gx < 0 || gy < 0 || gx >= OW_W || gy >= OW_H) {
        if (hoverTile) setHoverTile(null);
        return;
      }
      setHoverTile((prev) => (prev && prev.x === gx && prev.y === gy ? prev : { x: gx, y: gy }));
      return;
    }
    if (game.viewMode !== 'local') {
      if (hoverTile) setHoverTile(null);
      return;
    }
    const hit = screenToTile(camera, ((e.clientX - rect.left) / rect.width) * CANVAS_W, ((e.clientY - rect.top) / rect.height) * CANVAS_H);
    if (!hit) return;
    const { x: gx, y: gy } = hit;
    setHoverTile((prev) => (prev && prev.x === gx && prev.y === gy ? prev : { x: gx, y: gy }));
    if (targetingGrenadeId || targetingMissile || targetingAbility || targetingPour || targetingSplashId) {
      setLookCursor((prev) => (prev && prev.x === gx && prev.y === gy ? prev : { x: gx, y: gy }));
    }
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (game.viewMode === 'overworld') {
      const gx = Math.floor(((e.clientX - rect.left) / rect.width) * OW_W);
      const gy = Math.floor(((e.clientY - rect.top) / rect.height) * OW_H);
      if (gx === game.owX && gy === game.owY) {
        applyUpdate(performEnterHere);
      } else {
        travelTo(gx, gy);
      }
      return;
    }

    const hit = screenToTile(camera, ((e.clientX - rect.left) / rect.width) * CANVAS_W, ((e.clientY - rect.top) / rect.height) * CANVAS_H);
    if (!hit) return;
    const { x: gx, y: gy } = hit;

    if (targetingGrenadeId) {
      const gid = targetingGrenadeId;
      setTargetingGrenadeId(null);
      setLookCursor(null);
      applyUpdate((prev) => performThrowItem(prev, gid, gx, gy));
      return;
    }

    if (targetingSplashId) {
      const vid = targetingSplashId;
      setTargetingSplashId(null);
      setLookCursor(null);
      applyUpdate((prev) => performSplashLiquid(prev, vid, gx, gy));
      return;
    }

    if (targetingPour) {
      const liq = targetingPour;
      const vid = pourVesselId ?? undefined;
      setTargetingPour(null);
      setLookCursor(null);
      applyUpdate((prev) => performPourLiquid(prev, liq, gx, gy, vid));
      return;
    }

    if (targetingMissile) {
      setTargetingMissile(false);
      setLookCursor(null);
      applyUpdate((prev) => performFireMissile(prev, gx, gy));
      return;
    }

    if (targetingAbility) {
      const ab = targetingAbility;
      setTargetingAbility(null);
      setLookCursor(null);
      applyUpdate((prev) => performUseAbility(prev, ab, gx, gy));
      return;
    }

    if (lookCursor) {
      setLookCursor({ x: gx, y: gy });
      return;
    }

    if (gx === game.player.x && gy === game.player.y) {
      applyUpdate((prev) => performWait(prev));
      return;
    }

    // Phase 4.3: Click-to-walk hazard-aware A* pathfinding
    if (gx !== game.player.x || gy !== game.player.y) {
      const dist = Math.max(Math.abs(gx - game.player.x), Math.abs(gy - game.player.y));
      if (dist === 1) {
        setWalkPath([]);
        applyUpdate((prev) => performMoveOrAttack(prev, gx - prev.player.x, gy - prev.player.y));
      } else {
        const path = getClickWalkPath(game, gx, gy);
        if (path.length > 0) {
          setAutoExploring(false);
          if (hasVisibleHostile(game)) {
            // Walking halts on sight of a foe, so a far click then buys exactly one step that way.
            const { x, y } = path[0];
            applyUpdate((prev) => performMoveOrAttack(prev, x - game.player.x, y - game.player.y));
          } else {
            setWalkPath(path);
          }
        }
      }
    }
  };

  // ============================================================================
  // CHARACTER CREATION SCREEN
  // ============================================================================
  // ============================================================================
  // CAVERNS OF TOB — MAIN MENU (TITLE)
  // ============================================================================
  if (phase === 'TITLE') {
    const titleAscii = "   █████████    █████████   █████   █████ ██████████ ███████████   ██████   █████  █████████           ███████    ███████████       ███████████    ███████    ███████████ \n  ███▒▒▒▒▒███  ███▒▒▒▒▒███ ▒▒███   ▒▒███ ▒▒███▒▒▒▒▒█▒▒███▒▒▒▒▒███ ▒▒██████ ▒▒███  ███▒▒▒▒▒███        ███▒▒▒▒▒███ ▒▒███▒▒▒▒▒▒█      ▒█▒▒▒███▒▒▒█  ███▒▒▒▒▒███ ▒▒███▒▒▒▒▒███\n ███     ▒▒▒  ▒███    ▒███  ▒███    ▒███  ▒███  █ ▒  ▒███    ▒███  ▒███▒███ ▒███ ▒███    ▒▒▒        ███     ▒▒███ ▒███   █ ▒       ▒   ▒███  ▒  ███     ▒▒███ ▒███    ▒███\n▒███          ▒███████████  ▒███    ▒███  ▒██████    ▒██████████   ▒███▒▒███▒███ ▒▒█████████       ▒███      ▒███ ▒███████             ▒███    ▒███      ▒███ ▒██████████ \n▒███          ▒███▒▒▒▒▒███  ▒▒███   ███   ▒███▒▒█    ▒███▒▒▒▒▒███  ▒███ ▒▒██████  ▒▒▒▒▒▒▒▒███      ▒███      ▒███ ▒███▒▒▒█             ▒███    ▒███      ▒███ ▒███▒▒▒▒▒███\n▒▒███     ███ ▒███    ▒███   ▒▒▒█████▒    ▒███ ▒   █ ▒███    ▒███  ▒███  ▒▒█████  ███    ▒███      ▒▒███     ███  ▒███  ▒              ▒███    ▒▒███     ███  ▒███    ▒███\n ▒▒█████████  █████   █████    ▒▒███      ██████████ █████   █████ █████  ▒▒█████▒▒█████████        ▒▒▒███████▒   █████                █████    ▒▒▒███████▒   ███████████ \n  ▒▒▒▒▒▒▒▒▒  ▒▒▒▒▒   ▒▒▒▒▒      ▒▒▒      ▒▒▒▒▒▒▒▒▒▒ ▒▒▒▒▒   ▒▒▒▒▒ ▒▒▒▒▒    ▒▒▒▒▒  ▒▒▒▒▒▒▒▒▒           ▒▒▒▒▒▒▒    ▒▒▒▒▒                ▒▒▒▒▒       ▒▒▒▒▒▒▒    ▒▒▒▒▒▒▒▒▒▒▒  ";
    const DOT = '\u00b7';
    const DASH = '\u2014';
    const DIAMOND = '\u25c8';
    return (
      <div
        className="w-full h-full bg-[#050c0f] bg-cover bg-center text-[#e4f1f3] font-mono flex flex-col items-center justify-center gap-6 px-6 pb-8 select-none overflow-hidden relative"
        style={{ backgroundImage: "url('./assets/backgrounds/tob_bg.jpeg')" }}
      >
        {/* Atmospheric radial vignette so cavern art stays visible */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(4,10,12,0.28) 0%, rgba(4,10,12,0.78) 72%, rgba(2,6,8,0.94) 100%)',
          }}
        />
        <div className="absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-[#03080a]/90 to-transparent pointer-events-none" />
        <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#03080a]/90 to-transparent pointer-events-none" />

        {/* ASCII Banner */}
        <div className="relative z-10 flex flex-col items-center gap-3">
          <pre
            className="font-mono whitespace-pre leading-[1.06] text-[#fde047] text-center"
            style={{
              fontSize: 'clamp(4.6px, 0.78vw, 10.2px)',
              textShadow: '0 2px 0 #422006, 0 0 22px rgba(253, 224, 71, 0.28)',
            }}
          >
            {titleAscii}
          </pre>
          <div className="flex items-center gap-3 w-[320px] opacity-60">
            <div className="h-px flex-1 bg-gradient-to-r from-transparent via-[#5eead4]/70 to-[#5eead4]" />
            <span className="text-[10px] text-[#fde047]">{DIAMOND}</span>
            <div className="h-px flex-1 bg-gradient-to-l from-transparent via-[#5eead4]/70 to-[#5eead4]" />
          </div>
        </div>

        {/* Sleek Terminal Command Frame */}
        <div className="relative z-10 w-[372px] max-w-[92vw] bg-[#050e12]/76 backdrop-blur-[4px] border border-[#2a5660]/80 shadow-[0_20px_60px_rgba(0,0,0,0.85)] p-1.5">
          {/* Inner hairline border + corner ticks */}
          <div className="relative border border-[#193842]/90 px-4 py-3.5 flex flex-col gap-1.5">
            <span className="pointer-events-none absolute -top-px -left-px w-2.5 h-2.5 border-t-2 border-l-2 border-[#5eead4]/80" />
            <span className="pointer-events-none absolute -top-px -right-px w-2.5 h-2.5 border-t-2 border-r-2 border-[#5eead4]/80" />
            <span className="pointer-events-none absolute -bottom-px -left-px w-2.5 h-2.5 border-b-2 border-l-2 border-[#5eead4]/80" />
            <span className="pointer-events-none absolute -bottom-px -right-px w-2.5 h-2.5 border-b-2 border-r-2 border-[#5eead4]/80" />

            {saveMeta && (
              <button
                type="button"
                onClick={continueSavedRun}
                className="group w-full px-3 py-2.5 bg-[#0a231c]/70 hover:bg-[#10362a]/90 border-l-2 border-l-[#4ade80] border-y border-r border-[#1f4d3b]/80 hover:border-[#4ade80]/70 text-left cursor-pointer transition-all"
              >
                <div className="flex items-center justify-between text-xs font-bold uppercase tracking-[0.18em] text-[#bbf7d0]">
                  <span className="flex items-center gap-2">
                    <span className="text-[#4ade80] opacity-70 group-hover:opacity-100 group-hover:translate-x-0.5 transition-transform">
                      &gt;
                    </span>
                    Continue
                  </span>
                  <span className="text-[11px] font-normal tracking-wider text-[#fde047]">
                    LVL {saveMeta.level} {DOT} T:{saveMeta.turn}
                  </span>
                </div>
                <div className="text-[11px] text-[#86efac]/85 mt-1 pl-4 truncate">
                  {saveMeta.name} {DASH} {saveMeta.zoneName}
                </div>
              </button>
            )}

            {cloudEnabled && (
              <div className="w-full px-3 py-2 bg-[#07151b]/80 border border-[#1e434d] space-y-1.5">
                <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.16em] text-[#7fa4ad] font-bold">
                  <span>Cloud Save Sync</span>
                  <span className="text-[#5eead4]/80 font-normal">Supabase</span>
                </div>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={cloudHandle}
                    onChange={(e) => setCloudHandle(e.target.value)}
                    placeholder="sync handle..."
                    className="flex-1 px-2 py-1 text-xs bg-[#040c0f] border border-[#214852] text-[#d7eef2] focus:outline-none focus:border-[#5eead4]"
                  />
                  <button
                    type="button"
                    disabled={cloudBusy}
                    onClick={handleCloudPull}
                    className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider bg-[#0b2620] hover:bg-[#113b31] border border-[#245949] text-[#86efac] disabled:opacity-50 cursor-pointer"
                  >
                    Pull Cloud Save
                  </button>
                </div>
                {cloudStatus && (
                  <div className="text-[11px] text-[#9ec2cb] truncate">{cloudStatus}</div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => setPhase('CHARGEN')}
              className="group w-full px-3 py-2.5 bg-[#08171d]/55 hover:bg-[#102b35]/90 border border-transparent hover:border-[#38bdf8]/60 text-left cursor-pointer transition-all flex items-center justify-between"
            >
              <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[#e0f2fe]">
                <span className="text-[#38bdf8] opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all">
                  &gt;
                </span>
                New Pilgrim
              </span>
              <span className="text-[10px] uppercase tracking-widest text-[#648a94] group-hover:text-[#7dd3fc]">
                Enter
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowTitleAudio((v) => !v)}
              className="group w-full px-3 py-2.5 bg-[#08171d]/55 hover:bg-[#102b35]/90 border border-transparent hover:border-[#5eead4]/50 text-left cursor-pointer transition-all flex items-center justify-between"
            >
              <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[#cfe4e8]">
                <span className="text-[#5eead4] opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all">
                  &gt;
                </span>
                Audio
              </span>
              <span className="flex items-center gap-1.5 text-[10px] tracking-wider text-[#7fa4ad]">
                <Volume2 className="w-3 h-3 text-[#5eead4]" />
                {Math.round(bgmVol * 100)}% / {Math.round(sfxVol * 100)}%
              </span>
            </button>

            {showTitleAudio && (
              <div className="mx-1 my-1 px-3 py-2.5 bg-[#040b0e]/90 border border-[#1d3f49] space-y-2.5">
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-[#9ec2cb]">
                    <span className="uppercase tracking-widest">Music</span>
                    <span className="text-[#5eead4]">{Math.round(bgmVol * 100)}%</span>
                  </div>
                  <div className="relative h-2 bg-[#0c2026] border border-[#1f444f]">
                    <div
                      className="absolute inset-y-0 left-0 bg-[#5eead4]"
                      style={{ width: `${Math.round(bgmVol * 100)}%` }}
                    />
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={bgmVol}
                      onChange={(e) => updateBgmVol(Number(e.target.value))}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-[#9ec2cb]">
                    <span className="uppercase tracking-widest">SFX</span>
                    <span className="text-[#fde047]">{Math.round(sfxVol * 100)}%</span>
                  </div>
                  <div className="relative h-2 bg-[#0c2026] border border-[#1f444f]">
                    <div
                      className="absolute inset-y-0 left-0 bg-[#fde047]"
                      style={{ width: `${Math.round(sfxVol * 100)}%` }}
                    />
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={sfxVol}
                      onChange={(e) => updateSfxVol(Number(e.target.value))}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="h-px bg-[#193842]/80 my-1" />

            <button
              type="button"
              onClick={onExit}
              className="group w-full px-3 py-2 bg-transparent hover:bg-[#241217]/80 border border-transparent hover:border-[#6b3c46]/80 text-left cursor-pointer transition-all flex items-center justify-between"
            >
              <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[#cfa8b0] group-hover:text-[#f8d7dc]">
                <span className="text-[#f87171] opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all">
                  &gt;
                </span>
                Exit
              </span>
              <LogOut className="w-3 h-3 text-[#7d525c] group-hover:text-[#f87171]" />
            </button>
          </div>
        </div>

      </div>
    );
  }

  if (phase === 'CHARGEN') {
    const playMode: PlayMode = build.playMode ?? 'classic';
    const morphotype: Morphotype = build.genotype === 'truekin' ? 'standard' : build.morphotype ?? 'standard';
    const calling: CallingId = build.calling ?? 'warden';
    const caste: CasteId = build.caste ?? 'praetorian';
    const village: StartingVillageId = build.startingVillage ?? 'oakhaven';
    const defects: DefectId[] = build.genotype === 'truekin' ? [] : build.defects ?? [];
    const unstableGenome = build.genotype === 'truekin' ? 0 : build.unstableGenome ?? 0;
    const baseAttrs = build.attrs ?? makeBaseAttrs(build.genotype);

    const attrBase = getChargenAttrBase(build.genotype);
    const attrSpent = getChargenAttrSpent(build.genotype, baseAttrs);
    const attrRemaining = CHARGEN_ATTR_POOL - attrSpent;

    const mutBudget = getMutationBudget(morphotype, defects);
    const mutSpent = getMutationSpend(build.mutations, unstableGenome);
    const mutRemaining = mutBudget - mutSpent;

    const roleBonuses =
      build.genotype === 'truekin' ? CASTE_DEFS[caste].attrBonuses : CALLING_DEFS[calling].attrBonuses;

    const finalAttrs: Attributes = {
      str: baseAttrs.str + (roleBonuses.str ?? 0),
      agi: baseAttrs.agi + (roleBonuses.agi ?? 0),
      tou: baseAttrs.tou + (roleBonuses.tou ?? 0),
      int: baseAttrs.int + (roleBonuses.int ?? 0),
      wil: baseAttrs.wil + (roleBonuses.wil ?? 0),
      ego: baseAttrs.ego + (roleBonuses.ego ?? 0) + (morphotype === 'esper' ? 2 : 0),
    };
    const previewHp =
      34 +
      Math.floor((finalAttrs.tou - 16) / 2) * 3 +
      (build.genotype === 'truekin' && build.cybernetic === 'biodynamic_power_plant' ? 6 : 0) +
      (build.genotype !== 'truekin' && build.mutations.includes('mule_spine') ? 4 : 0);

    const setGenotype = (g: Genotype) => {
      setBuild((prev) => ({
        ...prev,
        genotype: g,
        morphotype: g === 'truekin' ? 'standard' : prev.morphotype ?? 'standard',
        attrs: makeBaseAttrs(g, { str: 3, agi: 3, tou: 3, int: 3, wil: 3, ego: 3 }),
        cybernetic: g === 'truekin' ? prev.cybernetic || 'night_vision' : null,
        defects: g === 'truekin' ? [] : prev.defects ?? [],
        unstableGenome: g === 'truekin' ? 0 : prev.unstableGenome ?? 0,
      }));
    };

    const setMorphotype = (m: Morphotype) => {
      setBuild((prev) => {
        const filtered = prev.mutations.filter((mid) => {
          const cat = MUTATION_DEFS[mid].category;
          if (m === 'chimera') return cat === 'physical';
          if (m === 'esper') return cat === 'mental';
          return true;
        });
        return { ...prev, morphotype: m, mutations: filtered };
      });
    };

    const adjustAttr = (k: keyof Attributes, delta: number) => {
      setBuild((prev) => {
        const cur = prev.attrs ?? makeBaseAttrs(prev.genotype);
        const curVal = cur[k];
        if (delta > 0) {
          if (curVal >= CHARGEN_ATTR_MAX) return prev;
          const stepCost = getChargenStepCost(prev.genotype, curVal);
          const rem = CHARGEN_ATTR_POOL - getChargenAttrSpent(prev.genotype, cur);
          if (rem < stepCost) return prev;
          return { ...prev, attrs: { ...cur, [k]: curVal + 1 } };
        } else {
          if (curVal <= getChargenAttrBase(prev.genotype)) return prev;
          return { ...prev, attrs: { ...cur, [k]: curVal - 1 } };
        }
      });
    };

    const toggleMutation = (id: MutationId) => {
      setBuild((prev) => {
        const curMorph = prev.morphotype ?? 'standard';
        const def = MUTATION_DEFS[id];
        if (curMorph === 'chimera' && def.category !== 'physical') return prev;
        if (curMorph === 'esper' && def.category !== 'mental') return prev;
        const has = prev.mutations.includes(id);
        if (has) return { ...prev, mutations: prev.mutations.filter((m) => m !== id) };
        const budget = getMutationBudget(curMorph, prev.defects ?? []);
        const spent = getMutationSpend(prev.mutations, prev.unstableGenome ?? 0);
        const cost = MUTATION_COSTS[id] ?? 4;
        if (spent + cost > budget) return prev;
        return { ...prev, mutations: [...prev.mutations, id] };
      });
    };

    const toggleDefect = (id: DefectId) => {
      setBuild((prev) => {
        const cur = prev.defects ?? [];
        if (cur.includes(id)) {
          const nextDefects = cur.filter((d) => d !== id);
          const nextBudget = getMutationBudget(prev.morphotype ?? 'standard', nextDefects);
          let nextMuts = [...prev.mutations];
          let nextUnstable = prev.unstableGenome ?? 0;
          while (getMutationSpend(nextMuts, nextUnstable) > nextBudget) {
            if (nextUnstable > 0) nextUnstable -= 1;
            else if (nextMuts.length > 0) nextMuts.pop();
            else break;
          }
          return { ...prev, defects: nextDefects, mutations: nextMuts, unstableGenome: nextUnstable };
        }
        return { ...prev, defects: [id] };
      });
    };

    const adjustUnstable = (delta: number) => {
      setBuild((prev) => {
        const cur = prev.unstableGenome ?? 0;
        const next = Math.max(0, Math.min(3, cur + delta));
        if (next === cur) return prev;
        if (delta > 0) {
          const budget = getMutationBudget(prev.morphotype ?? 'standard', prev.defects ?? []);
          const spent = getMutationSpend(prev.mutations, cur);
          if (spent + 3 > budget) return prev;
        }
        return { ...prev, unstableGenome: next };
      });
    

  };

    const ready =
      attrRemaining >= 0 &&
      (build.genotype === 'truekin'
        ? Boolean(build.cybernetic)
        : mutRemaining >= 0 && (build.mutations.length > 0 || unstableGenome > 0));
    const notReadyReason =
      attrRemaining < 0
        ? `Attributes are ${-attrRemaining} point${attrRemaining === -1 ? '' : 's'} over budget`
        : build.genotype === 'truekin'
          ? 'Choose a starting implant'
          : mutRemaining < 0
            ? `Mutations are ${-mutRemaining} point${mutRemaining === -1 ? '' : 's'} over budget`
            : 'Pick at least 1 mutation';

    const CC_STEPS: Array<{ id: typeof ccStep; num: string; label: string; title: string }> = [
      { id: 'mode', num: '1', label: 'Mode', title: 'Choose Game Mode' },
      { id: 'genotype', num: '2', label: 'Genotype', title: 'Choose Genotype' },
      {
        id: 'calling',
        num: '3',
        label: build.genotype === 'truekin' ? 'Caste' : 'Calling',
        title: build.genotype === 'truekin' ? 'Choose Arcology Caste' : 'Choose Calling',
      },
      { id: 'attributes', num: '4', label: 'Attributes', title: 'Allocate Attributes' },
      {
        id: 'mutations',
        num: '5',
        label: build.genotype === 'truekin' ? 'Cybernetics' : 'Mutations',
        title: build.genotype === 'truekin' ? 'Choose Starting Implant' : 'Choose Mutations',
      },
      { id: 'location', num: '6', label: 'Location', title: 'Choose Starting Location' },
      { id: 'summary', num: '7', label: 'Summary', title: 'Pilgrim Chronicle' },
    ];
    const stepIdx = CC_STEPS.findIndex((s) => s.id === ccStep);
    const goPrev = () => {
      if (stepIdx > 0) setCcStep(CC_STEPS[stepIdx - 1].id);
    };
    const goNext = () => {
      if (stepIdx < CC_STEPS.length - 1) setCcStep(CC_STEPS[stepIdx + 1].id);
    };
    const embark = () => {
      if (ready) startRunWithBuild({ ...build, attrs: baseAttrs });
    };
    const attrKeys: Array<{ key: keyof Attributes; label: string; desc: string }> = [
      { key: 'str', label: 'Strength', desc: 'Governs melee penetration (PV), melee damage, carry capacity, and breaking obstacles.' },
      { key: 'agi', label: 'Agility', desc: 'Governs Dodge Value (DV), melee & ranged accuracy, and defensive footwork.' },
      { key: 'tou', label: 'Toughness', desc: 'Governs Maximum HP, poison/disease resistance, and natural endurance.' },
      { key: 'int', label: 'Intelligence', desc: 'Governs artifact Examination rolls, Tinkering competence, and skill point growth.' },
      { key: 'wil', label: 'Willpower', desc: 'Governs ability cooldown reduction, mental armor (MA), and natural HP regeneration.' },
      { key: 'ego', label: 'Ego', desc: 'Governs mental mutation potency, barter prices, and Beguiling/Proselytize checks.' },
    ];
    const fmtBonuses = (b: Partial<Attributes>) =>
      (Object.entries(b) as Array<[keyof Attributes, number]>)
        .filter(([, v]) => v)
        .map(([k, v]) => `${v > 0 ? '+' : ''}${v} ${k.toUpperCase()}`)
        .join('  ');
    const fmtMod = (v: number) => {
      const m = Math.floor((v - 16) / 2);
      return m >= 0 ? `+${m}` : `${m}`;
    };
    const originLabel =
      build.genotype === 'truekin'
        ? `True Kin ${CASTE_DEFS[caste].name}`
        : `${MORPHOTYPE_DEFS[morphotype].name} ${CALLING_DEFS[calling].name}`;

    // ---- Row model for the active step (one list renderer drives every step) ----
    const rows: CcRow[] = [];
    if (ccStep === 'mode') {
      rows.push({ key: 'h-mode', kind: 'header', label: 'Game Mode' });
      for (const pm of ['classic', 'roleplay', 'wander', 'daily'] as PlayMode[]) {
        const def = PLAY_MODE_DEFS[pm];
        rows.push({
          key: `mode-${pm}`,
          kind: 'option',
          marker: 'radio',
          label: def.name,
          blurb: def.summary,
          selected: playMode === pm,
          advance: true,
          onActivate: () => setBuild((prev) => ({ ...prev, playMode: pm })),
          inspect: { title: def.name, subtitle: 'Play Mode', body: def.summary },
        });
      }
      const fugitiveOpen = readTobUnlocks().fugitiveUnlocked;
      rows.push({ key: 'h-origin', kind: 'header', label: 'Origin' });
      rows.push({
        key: 'origin-fugitive',
        kind: 'option',
        marker: 'check',
        accent: '#a78bfa',
        label: FUGITIVE_NAME,
        blurb: fugitiveOpen ? FUGITIVE_BLURB : FUGITIVE_LOCKED,
        selected: fugitiveOpen && Boolean(build.fugitive),
        disabled: !fugitiveOpen,
        onActivate: () => fugitiveOpen && setBuild((prev) => ({ ...prev, fugitive: !prev.fugitive })),
        inspect: { title: FUGITIVE_NAME, subtitle: 'Origin · any build', body: fugitiveOpen ? FUGITIVE_BODY : FUGITIVE_LOCKED },
      });
      rows.push({ key: 'h-pre', kind: 'header', label: 'Pregenerated Pilgrims' });
      for (const pr of CHARACTER_PRESETS) {
        rows.push({
          key: `pre-${pr.id}`,
          kind: 'action',
          label: pr.title,
          blurb: pr.subtitle,
          right: <span className="text-[#5e8089]">jump to summary &rsaquo;</span>,
          onActivate: () => {
            setBuild({ ...pr.build, playMode, customSeed: build.customSeed, fugitive: build.fugitive });
            setCcStep('summary');
          },
          inspect: { title: pr.title, subtitle: 'Pregenerated Pilgrim', body: pr.subtitle },
        });
      }
    } else if (ccStep === 'genotype') {
      rows.push({ key: 'h-geno', kind: 'header', label: 'Genotype' });
      rows.push({
        key: 'geno-mutant',
        kind: 'option',
        marker: 'radio',
        accent: '#f0abfc',
        label: 'Mutated Human',
        blurb: 'Spend Mutation Points on physical & mental mutations, defects, and Unstable Genome.',
        right: <span className="text-[#c084fc]">16 base</span>,
        selected: build.genotype === 'mutant',
        onActivate: () => setGenotype('mutant'),
        inspect: {
          title: 'Mutated Human',
          subtitle: 'Genotype · 16 base attributes',
          body: 'Access to Physical & Mental Mutations, Defects, Unstable Genome, and Rapid Advancements.',
        },
      });
      rows.push({
        key: 'geno-truekin',
        kind: 'option',
        marker: 'radio',
        accent: '#67e8f9',
        label: 'True Kin',
        blurb: 'Start with a cybernetic implant and expand your chrome frame at Becoming Nooks.',
        right: <span className="text-[#38bdf8]">18 base</span>,
        selected: build.genotype === 'truekin',
        advance: true,
        onActivate: () => setGenotype('truekin'),
        inspect: {
          title: 'True Kin',
          subtitle: 'Genotype · 18 base attributes',
          body: 'Arcology aristocrats who install cybernetic implants at Becoming Nooks using License Tiers & Credit Wedges.',
        },
      });
      if (build.genotype === 'mutant') {
        rows.push({ key: 'h-morph', kind: 'header', label: 'Morphotype' });
        for (const m of ['standard', 'chimera', 'esper'] as Morphotype[]) {
          const def = MORPHOTYPE_DEFS[m];
          rows.push({
            key: `morph-${m}`,
            kind: 'option',
            marker: 'radio',
            accent: '#f0abfc',
            label: def.name,
            blurb: def.summary,
            selected: morphotype === m,
            advance: true,
            onActivate: () => setMorphotype(m),
            inspect: { title: def.name, subtitle: 'Morphotype', body: def.summary },
          });
        }
      }
    } else if (ccStep === 'calling') {
      if (build.genotype === 'truekin') {
        rows.push({ key: 'h-caste', kind: 'header', label: 'Arcology Caste' });
        for (const cid of Object.keys(CASTE_DEFS) as CasteId[]) {
          const def = CASTE_DEFS[cid];
          rows.push({
            key: `caste-${cid}`,
            kind: 'option',
            marker: 'radio',
            accent: '#67e8f9',
            label: def.name,
            blurb: def.summary,
            right: <span className="text-[#4ade80]">{fmtBonuses(def.attrBonuses)}</span>,
            selected: caste === cid,
            advance: true,
            onActivate: () => setBuild((prev) => ({ ...prev, caste: cid })),
            inspect: { title: def.name, subtitle: `True Kin Caste · ${fmtBonuses(def.attrBonuses)}`, body: def.summary },
          });
        }
      } else {
        rows.push({ key: 'h-calling', kind: 'header', label: 'Calling' });
        for (const cid of Object.keys(CALLING_DEFS) as CallingId[]) {
          const def = CALLING_DEFS[cid];
          rows.push({
            key: `calling-${cid}`,
            kind: 'option',
            marker: 'radio',
            label: def.name,
            blurb: def.summary,
            right: <span className="text-[#4ade80]">{fmtBonuses(def.attrBonuses)}</span>,
            selected: calling === cid,
            advance: true,
            onActivate: () => setBuild((prev) => ({ ...prev, calling: cid })),
            inspect: { title: def.name, subtitle: `Mutant Calling · ${fmtBonuses(def.attrBonuses)}`, body: def.summary },
          });
        }
      }
    } else if (ccStep === 'attributes') {
      rows.push({
        key: 'h-attr',
        kind: 'header',
        label: 'Attributes',
        right: (
          <span className={attrRemaining > 0 ? 'text-[#fde047]' : 'text-[#5e8089]'}>
            Points remaining: {attrRemaining} / {CHARGEN_ATTR_POOL}
          </span>
        ),
      });
      const attrFloor = getChargenAttrBase(build.genotype);
      const pipCount = Math.max(1, CHARGEN_ATTR_MAX - attrFloor);
      for (const { key, label, desc } of attrKeys) {
        const baseVal = baseAttrs[key];
        const finalVal = finalAttrs[key];
        const bonus = finalVal - baseVal;
        const stepCost = getChargenStepCost(build.genotype, baseVal);
        const canInc = baseVal < CHARGEN_ATTR_MAX && attrRemaining >= stepCost;
        const canDec = baseVal > attrFloor;
        rows.push({
          key: `attr-${key}`,
          kind: 'adjust',
          label,
          onAdjust: (d) => adjustAttr(key, d),
          right: (
            <span className="flex items-center gap-3">
              <span className="flex gap-[2px]" aria-hidden>
                {Array.from({ length: pipCount }, (_, i) => (
                  <span
                    key={i}
                    className={`w-[6px] h-[10px] ${i < baseVal - attrFloor ? 'bg-[#5eead4]' : 'bg-[#12282e]'}`}
                  />
                ))}
              </span>
              <span className="flex items-center gap-1.5">
                <button
                  type="button"
                  tabIndex={-1}
                  disabled={!canDec}
                  onClick={(e) => {
                    e.stopPropagation();
                    adjustAttr(key, -1);
                  }}
                  className="w-5 text-[#9ec2cb] hover:text-white disabled:opacity-25 cursor-pointer"
                >
                  &lsaquo;
                </button>
                <span className="w-6 text-center text-sm font-bold text-[#fde047]">{finalVal}</span>
                <button
                  type="button"
                  tabIndex={-1}
                  disabled={!canInc}
                  onClick={(e) => {
                    e.stopPropagation();
                    adjustAttr(key, 1);
                  }}
                  className="w-5 text-[#9ec2cb] hover:text-white disabled:opacity-25 cursor-pointer"
                >
                  &rsaquo;
                </button>
              </span>
              <span className="w-7 text-right text-[#4ade80]">{fmtMod(finalVal)}</span>
              <span className="w-12 text-right text-[10px] text-[#67e8f9]">{bonus ? `+${bonus} bns` : ''}</span>
              <span className="w-10 text-right text-[10px] text-[#7fa4ad]">
                {baseVal < CHARGEN_ATTR_MAX ? `${stepCost}pt` : 'max'}
              </span>
            </span>
          ),
          inspect: {
            title: `${label} ${finalVal}`,
            subtitle: `Modifier ${fmtMod(finalVal)} · Base ${baseVal}${bonus ? ` · +${bonus} from ${build.genotype === 'truekin' ? 'caste' : 'calling'}` : ''}`,
            body: desc,
            meta:
              baseVal < CHARGEN_ATTR_MAX
                ? `Next point costs ${stepCost}. Raise with → / decrease with ←.`
                : 'Already at the creation cap.',
          },
        });
      }
    } else if (ccStep === 'mutations') {
      if (build.genotype === 'mutant') {
        rows.push({
          key: 'h-mut',
          kind: 'header',
          label: `Mutations · ${MORPHOTYPE_DEFS[morphotype].name}`,
          right: (
            <span className={mutRemaining > 0 ? 'text-[#fde047]' : 'text-[#5e8089]'}>
              Points remaining: {mutRemaining} / {mutBudget}
            </span>
          ),
        });
        rows.push({
          key: 'unstable',
          kind: 'adjust',
          accent: '#f0abfc',
          label: 'Unstable Genome',
          onAdjust: adjustUnstable,
          onActivate: () => adjustUnstable(unstableGenome >= 3 || mutRemaining < 3 ? -unstableGenome : 1),
          right: (
            <span className="flex items-center gap-1.5">
              <span className="text-[#9ec2cb]">&lsaquo;</span>
              <span className="w-4 text-center font-bold text-[#fde047]">{unstableGenome}</span>
              <span className="text-[#9ec2cb]">&rsaquo;</span>
              <span className="w-10 text-right text-[#fde047]">3 ea</span>
            </span>
          ),
          inspect: {
            title: 'Unstable Genome',
            subtitle: '3 pts / stack · max 3 stacks',
            body: 'Each stack grants a chance on level-up to spontaneously manifest a random new mutation.',
            meta: '← / → to add or remove stacks.',
          },
        });
        for (const cat of ['physical', 'mental'] as const) {
          const ids = ALL_MUTATIONS.filter((id) => MUTATION_DEFS[id].category === cat);
          if (ids.length === 0) continue;
          const catLocked =
            (morphotype === 'chimera' && cat !== 'physical') || (morphotype === 'esper' && cat !== 'mental');
          rows.push({
            key: `h-${cat}`,
            kind: 'header',
            label: `${cat === 'physical' ? 'Physical' : 'Mental'} Mutations${catLocked ? ' · locked by morphotype' : ''}`,
          });
          for (const id of ids) {
            const def = MUTATION_DEFS[id];
            const cost = MUTATION_COSTS[id] ?? 4;
            const picked = build.mutations.includes(id);
            const cantAfford = !picked && mutRemaining < cost;
            rows.push({
              key: `mut-${id}`,
              kind: 'option',
              marker: 'check',
              accent: '#f0abfc',
              label: def.name,
              tag: def.active ? 'A' : 'P',
              selected: picked,
              disabled: catLocked || cantAfford,
              right: <span className="text-[#fde047]">{cost}</span>,
              onActivate: () => toggleMutation(id),
              inspect: {
                title: def.name,
                subtitle: `${def.category} · ${def.active ? 'active' : 'passive'} · ${cost} pts`,
                body: `${def.summary} ${getMutationLore(def.name)}`,
                meta: catLocked
                  ? `${MORPHOTYPE_DEFS[morphotype].name} pilgrims cannot take ${cat} mutations.`
                  : cantAfford
                    ? `Needs ${cost} points; ${mutRemaining} remaining.`
                    : undefined,
              },
            });
          }
        }
        rows.push({ key: 'h-def', kind: 'header', label: 'Defects · max 1 · refunds points' });
        for (const did of Object.keys(DEFECT_DEFS) as DefectId[]) {
          const def = DEFECT_DEFS[did];
          rows.push({
            key: `def-${did}`,
            kind: 'option',
            marker: 'check',
            accent: '#f87171',
            label: def.name,
            selected: defects.includes(did),
            right: <span className="text-[#4ade80]">+{def.refundPts}</span>,
            onActivate: () => toggleDefect(did),
            inspect: { title: def.name, subtitle: `Defect · +${def.refundPts} mutation pts`, body: def.summary },
          });
        }
      } else {
        rows.push({ key: 'h-cyber', kind: 'header', label: 'Starting Implant' });
        for (const id of ALL_CYBERNETICS) {
          const def = CYBERNETIC_DEFS[id];
          rows.push({
            key: `cyb-${id}`,
            kind: 'option',
            marker: 'radio',
            accent: '#67e8f9',
            label: def.name,
            selected: build.cybernetic === id,
            advance: true,
            right: <span className="uppercase text-[#94a3b8]">{def.slot}</span>,
            onActivate: () => setBuild((prev) => ({ ...prev, cybernetic: id })),
            inspect: {
              title: def.name,
              subtitle: `Slot: ${def.slot} · License cost ${getCyberneticLicenseCost(id)}`,
              body: def.summary,
            },
          });
        }
      }
    } else if (ccStep === 'location') {
      rows.push({ key: 'h-loc', kind: 'header', label: 'Starting Settlement' });
      for (const vid of Object.keys(STARTING_VILLAGE_DEFS) as StartingVillageId[]) {
        const def = STARTING_VILLAGE_DEFS[vid];
        rows.push({
          key: `loc-${vid}`,
          kind: 'option',
          marker: 'radio',
          label: def.name,
          blurb: def.summary,
          selected: village === vid,
          advance: true,
          onActivate: () => setBuild((prev) => ({ ...prev, startingVillage: vid })),
          inspect: { title: def.name, subtitle: 'Starting Village', body: def.summary },
        });
      }
    } else if (ccStep === 'summary') {
      rows.push({ key: 'h-id', kind: 'header', label: 'Identity' });
      rows.push({
        key: 'in-name',
        kind: 'input',
        label: 'Name',
        inputValue: build.name,
        placeholder: 'Pilgrim of Tob',
        onInput: (v) => setBuild((prev) => ({ ...prev, name: v })),
        inspect: { title: 'Name', subtitle: 'Identity', body: 'What the chronicles will call you. Enter to edit, Enter again to confirm.' },
      });
      rows.push({
        key: 'in-seed',
        kind: 'input',
        label: 'World Seed',
        inputValue: build.customSeed ?? '',
        placeholder: 'auto-random',
        onInput: (v) => setBuild((prev) => ({ ...prev, customSeed: v })),
        inspect: {
          title: 'World Seed',
          subtitle: 'Optional',
          body: 'Leave blank for a fresh world. Share a seed to walk the same salt wastes as another pilgrim.',
        },
      });
      rows.push({ key: 'h-go', kind: 'header', label: 'Begin' });
      rows.push({
        key: 'embark',
        kind: 'action',
        accent: '#4ade80',
        label: ready ? `Embark for ${STARTING_VILLAGE_DEFS[village].name}` : notReadyReason,
        disabled: !ready,
        onActivate: embark,
        inspect: {
          title: 'Embark',
          subtitle: originLabel,
          body: ready
            ? `Leave the architect and wake in ${STARTING_VILLAGE_DEFS[village].name}.`
            : `${notReadyReason} before embarking.`,
        },
      });
    }

    const selectable = rows.map((r, i) => (r.kind === 'header' ? -1 : i)).filter((i) => i >= 0);
    const storedCursor = ccCursorByStep[ccStep];
    const defaultCursor = rows.findIndex((r) => r.kind !== 'header' && r.selected);
    let cursor = storedCursor ?? (defaultCursor >= 0 ? defaultCursor : selectable[0] ?? 0);
    if (!selectable.includes(cursor)) {
      cursor = selectable.find((i) => i >= cursor) ?? selectable[selectable.length - 1] ?? 0;
    }
    const cursorRow: CcRow | undefined = rows[cursor];
    const setCursor = (i: number) => setCcCursorByStep((prev) => ({ ...prev, [ccStep]: i }));
    const moveCursor = (d: number) => {
      const pos = selectable.indexOf(cursor);
      if (pos < 0 || selectable.length === 0) return;
      const next = selectable[(pos + d + selectable.length) % selectable.length];
      setCursor(next);
    };
    const activateRow = (row: CcRow | undefined, viaEnter: boolean) => {
      if (!row || row.kind === 'header') return;
      if (row.kind === 'input') {
        document.getElementById(`cc-input-${row.key}`)?.focus();
        return;
      }
      if (row.disabled || !row.onActivate) return;
      row.onActivate();
      if (viaEnter && row.advance) goNext();
    };

    ccKeyRef.current = (e: KeyboardEvent) => {
      const tgt = e.target as HTMLElement | null;
      if (tgt && (tgt.tagName === 'INPUT' || tgt.tagName === 'TEXTAREA')) {
        if (e.key === 'Enter' || e.key === 'Escape' || e.key === 'Tab') {
          (tgt as HTMLInputElement).blur();
          return true;
        }
        return false;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return false;
      switch (e.key) {
        case 'ArrowUp':
        case '8':
          moveCursor(-1);
          return true;
        case 'ArrowDown':
        case '2':
          moveCursor(1);
          return true;
        case 'Home':
          if (selectable.length) setCursor(selectable[0]);
          return true;
        case 'End':
          if (selectable.length) setCursor(selectable[selectable.length - 1]);
          return true;
        case 'PageUp':
          moveCursor(-5);
          return true;
        case 'PageDown':
          moveCursor(5);
          return true;
        case 'ArrowLeft':
        case '4':
          cursorRow?.onAdjust?.(-1);
          return true;
        case 'ArrowRight':
        case '6':
          cursorRow?.onAdjust?.(1);
          return true;
        case ' ':
          activateRow(cursorRow, false);
          return true;
        case 'Enter':
          activateRow(cursorRow, true);
          return true;
        case 'Tab':
          if (e.shiftKey) goPrev();
          else goNext();
          return true;
        case 'Backspace':
          goPrev();
          return true;
        case 'Escape':
          if (stepIdx > 0) goPrev();
          else {
            setSaveMeta(getTobSaveMeta());
            setPhase('TITLE');
          }
          return true;
        case 'e':
        case 'E':
          if (ccStep === 'summary') {
            embark();
            return true;
          }
          return false;
        default:
          return false;
      }
    };

    const inspect = cursorRow?.inspect;

    return (
      <div className="w-full h-full bg-[#061013] text-[#e4f1f3] font-mono flex flex-col px-4 py-3 select-none overflow-hidden gap-2.5">
        {/* Header: title, step rail, main menu */}
        <div className="flex items-center justify-between gap-3 border-b border-[#234c57] pb-2 shrink-0">
          <div className="flex items-baseline gap-3 min-w-0">
            <span className="text-sm font-bold tracking-[0.2em] text-[#fde047] shrink-0">PILGRIM ARCHITECT</span>
            <span className="text-[#2f6370]">::</span>
            <span className="text-sm font-bold uppercase tracking-[0.14em] text-[#5eead4] truncate">
              {CC_STEPS[stepIdx].title}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setSaveMeta(getTobSaveMeta());
              setPhase('TITLE');
            }}
            className="px-2.5 py-1 bg-[#0e2228] hover:bg-[#193842] border border-[#2f6370] text-[11px] uppercase tracking-wider text-[#e4f1f3] flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Menu className="w-3.5 h-3.5" /> Main Menu
          </button>
        </div>

        <div className="flex items-center gap-0 shrink-0 text-[11px] uppercase tracking-wider">
          {CC_STEPS.map((st, idx) => {
            const active = idx === stepIdx;
            const passed = idx < stepIdx;
            return (
              <React.Fragment key={st.id}>
                {idx > 0 && <span className={`w-5 h-px ${passed || active ? 'bg-[#2f6370]' : 'bg-[#16313a]'}`} />}
                <button
                  type="button"
                  onClick={() => setCcStep(st.id)}
                  className={`px-2 py-0.5 border cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#13303a] border-[#5eead4] text-[#ccfbf1] font-bold'
                      : passed
                        ? 'bg-[#0b1f24] border-[#26525e] text-[#9ec2cb] hover:border-[#5eead4]/70'
                        : 'bg-[#081317] border-[#19353d] text-[#5e8089] hover:border-[#2f6370]'
                  }`}
                >
                  {st.num} {st.label}
                </button>
              </React.Fragment>
            );
          })}
        </div>

        {/* Main split: option list | inspect + build sheet */}
        <div className="flex-1 min-h-0 flex gap-3 overflow-hidden">
          <div className="flex-1 min-w-0 bg-[#081519] border border-[#20454f] flex flex-col min-h-0">
            <div className="flex-1 min-h-0 overflow-y-auto py-1.5">
              {rows.map((row, i) => {
                if (row.kind === 'header') {
                  return (
                    <div
                      key={row.key}
                      className={`flex items-center justify-between px-3 pt-2.5 pb-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[#7fa4ad] ${
                        i > 0 ? 'mt-1 border-t border-[#13292f]' : ''
                      }`}
                    >
                      <span>{row.label}</span>
                      {row.right && <span className="normal-case tracking-normal">{row.right}</span>}
                    </div>
                  );
                }
                const isCursor = i === cursor;
                const accent = row.accent ?? '#5eead4';
                const marker =
                  row.marker === 'radio' ? (row.selected ? '(•)' : '( )') : row.marker === 'check' ? (row.selected ? '[■]' : '[ ]') : '';
                return (
                  <div
                    key={row.key}
                    data-cc-cursor={isCursor ? '1' : undefined}
                    // Not onMouseEnter: that also fires when a list appears under a resting pointer.
                    onMouseMove={isCursor ? undefined : () => setCursor(i)}
                    onClick={() => activateRow(row, false)}
                    onDoubleClick={() => activateRow(row, true)}
                    className={`relative flex items-start gap-2 px-3 py-1 cursor-pointer border-l-2 ${
                      isCursor ? 'bg-[#12303a] border-[#fde047]' : 'border-transparent hover:bg-[#0c2026]'
                    } ${row.disabled ? 'opacity-45' : ''}`}
                  >
                    <span className={`w-3 shrink-0 text-xs ${isCursor ? 'text-[#fde047]' : 'text-transparent'}`}>›</span>
                    {marker && (
                      <span className="w-7 shrink-0 text-xs" style={{ color: row.selected ? accent : '#3b6570' }}>
                        {marker}
                      </span>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className="text-xs font-bold"
                          style={{
                            color:
                              row.selected || (row.kind === 'action' && row.accent)
                                ? accent
                                : isCursor
                                  ? '#ecfeff'
                                  : '#b7d6de',
                            minWidth: row.kind === 'input' ? '6.5rem' : undefined,
                          }}
                        >
                          {row.label}
                        </span>
                        {row.tag && (
                          <span className="text-[9px] px-1 border border-[#3b2a52] text-[#c084fc]">{row.tag}</span>
                        )}
                        {row.kind === 'input' && (
                          <input
                            id={`cc-input-${row.key}`}
                            type="text"
                            value={row.inputValue ?? ''}
                            placeholder={row.placeholder}
                            onChange={(e) => row.onInput?.(e.target.value)}
                            onFocus={(e) => {
                              setCursor(i);
                              e.currentTarget.select();
                            }}
                            className="flex-1 min-w-0 px-2 py-0.5 bg-[#061013] border border-[#244e59] text-xs text-[#fde047] placeholder:text-[#3b6570] focus:outline-none focus:border-[#5eead4]"
                          />
                        )}
                        {row.right && row.kind !== 'input' && (
                          <span className="ml-auto shrink-0 text-[11px] pl-3">{row.right}</span>
                        )}
                      </div>
                      {row.blurb && (
                        <div className={`text-[11px] leading-snug mt-0.5 ${isCursor ? 'text-[#a9c8d0]' : 'text-[#6f939b]'}`}>
                          {row.blurb}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {ccStep === 'summary' && (
                <div className="mx-3 mt-3 p-3 border border-[#1f424c] bg-[#0a171c] text-xs leading-relaxed text-[#b7d6de]">
                  <span className="text-[#fde047] font-bold">{build.name || 'Pilgrim of Tob'}</span>, a{' '}
                  <span className="text-[#e4f1f3]">{originLabel}</span>, sets out from{' '}
                  <span className="text-[#5eead4]">{STARTING_VILLAGE_DEFS[village].name}</span> under the{' '}
                  <span className="text-[#5eead4]">{PLAY_MODE_DEFS[playMode].name}</span> covenant.{' '}
                  {build.genotype === 'truekin' ? (
                    <>
                      Their chrome frame carries{' '}
                      <span className="text-[#67e8f9]">
                        {build.cybernetic ? CYBERNETIC_DEFS[build.cybernetic].name : 'no implant'}
                      </span>
                      .
                    </>
                  ) : (
                    <>
                      Their blood carries{' '}
                      <span className="text-[#f0abfc]">
                        {build.mutations.length > 0 ? build.mutations.map((m) => MUTATION_DEFS[m].name).join(', ') : 'nothing yet'}
                      </span>
                      {unstableGenome > 0 && <span className="text-[#fde047]"> and an unstable genome (x{unstableGenome})</span>}
                      {defects.length > 0 && (
                        <span className="text-[#fca5a5]">, marred by {defects.map((d) => DEFECT_DEFS[d].name).join(', ')}</span>
                      )}
                      .
                    </>
                  )}
                  {build.fugitive && <span className="text-[#c4b5fd]"> The ledger has them down as an error.</span>}
                </div>
              )}
            </div>
          </div>

          <div className="w-[340px] shrink-0 flex flex-col gap-3 min-h-0">
            {/* Inspect: always follows the cursor */}
            <div className="bg-[#081519] border border-[#20454f] p-3 flex flex-col gap-1.5 min-h-[150px] overflow-y-auto">
              <div className="text-[10px] uppercase tracking-[0.16em] text-[#7fa4ad] border-b border-[#1b3d47] pb-1">
                Description
              </div>
              {inspect ? (
                <>
                  <div className="text-sm font-bold text-[#fde047]">{inspect.title}</div>
                  {inspect.subtitle && (
                    <div className="text-[10px] uppercase tracking-wider text-[#5eead4]">{inspect.subtitle}</div>
                  )}
                  <div className="text-xs leading-relaxed text-[#cfe3e8]">{inspect.body}</div>
                  {inspect.meta && <div className="text-[11px] text-[#fbbf24] mt-1">{inspect.meta}</div>}
                </>
              ) : (
                <div className="text-xs text-[#7fa4ad] italic">Nothing under the cursor.</div>
              )}
            </div>

            {/* Live build sheet */}
            <div className="flex-1 min-h-0 bg-[#081519] border border-[#20454f] p-3 flex flex-col gap-2.5 overflow-y-auto text-[11px]">
              <div className="flex items-baseline justify-between border-b border-[#1b3d47] pb-1">
                <span className="text-[10px] uppercase tracking-[0.16em] text-[#5eead4] font-bold">Build Sheet</span>
                <span className="text-[#fde047] font-bold truncate ml-2">{build.name || 'Pilgrim of Tob'}</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="bg-[#040b0e] border border-[#244e59] p-1.5 shrink-0" title="Live portrait">
                  <PilgrimPortrait
                    actor={{
                      genotype: build.genotype,
                      morphotype,
                      calling,
                      caste,
                      cybernetic: build.genotype === 'truekin' ? build.cybernetic : null,
                      mutations: build.genotype === 'truekin' ? [] : build.mutations,
                    }}
                    size={72}
                  />
                </div>
              <div className="flex-1 min-w-0 space-y-0.5">
                <div className="flex justify-between"><span className="text-[#7fa4ad]">Origin</span><span>{originLabel}</span></div>
                <div className="flex justify-between"><span className="text-[#7fa4ad]">Mode</span><span className="text-[#fde047]">{PLAY_MODE_DEFS[playMode].name}</span></div>
                <div className="flex justify-between"><span className="text-[#7fa4ad]">Start</span><span>{STARTING_VILLAGE_DEFS[village].name}</span></div>
              </div>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {attrKeys.map(({ key }) => (
                  <div
                    key={key}
                    className={`px-1.5 py-1 border text-center ${
                      cursorRow?.key === `attr-${key}` ? 'border-[#fde047] bg-[#16301f]/40' : 'border-[#19353d] bg-[#061013]'
                    }`}
                  >
                    <div className="text-[9px] uppercase text-[#7fa4ad]">{key}</div>
                    <div className="text-sm font-bold text-[#fde047] leading-tight">{finalAttrs[key]}</div>
                    <div className="text-[10px] text-[#4ade80]">{fmtMod(finalAttrs[key])}</div>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-x-3 gap-y-0.5">
                <div className="flex justify-between"><span className="text-[#7fa4ad]">HP</span><span className="text-[#f87171] font-bold">{previewHp}</span></div>
                <div className="flex justify-between"><span className="text-[#7fa4ad]">Carry</span><span>{Math.max(60, finalAttrs.str * 15) + (build.genotype !== 'truekin' && build.mutations.includes('mule_spine') ? 75 : 0)}#</span></div>
                <div className="flex justify-between">
                  <span className="text-[#7fa4ad]">Attr pts</span>
                  <span className={attrRemaining > 0 ? 'text-[#4ade80] font-bold' : 'text-[#5e8089]'}>{attrRemaining}</span>
                </div>
                {build.genotype === 'mutant' && (
                  <div className="flex justify-between">
                    <span className="text-[#7fa4ad]">Mut pts</span>
                    <span className={mutRemaining > 0 ? 'text-[#f0abfc] font-bold' : 'text-[#5e8089]'}>{mutRemaining}</span>
                  </div>
                )}
              </div>
              <div className="flex flex-wrap gap-1">
                {build.genotype === 'truekin' ? (
                  build.cybernetic ? (
                    <span className="px-1.5 py-0.5 bg-[#0c2633] border border-[#38bdf8]/70 text-[#67e8f9]">
                      {CYBERNETIC_DEFS[build.cybernetic].name}
                    </span>
                  ) : (
                    <span className="text-[#5e8089] italic">No implant</span>
                  )
                ) : (
                  <>
                    {build.mutations.map((m) => (
                      <span key={m} className="px-1.5 py-0.5 bg-[#1f1333] border border-[#a855f7]/70 text-[#f0abfc]">
                        {MUTATION_DEFS[m].name}
                      </span>
                    ))}
                    {unstableGenome > 0 && (
                      <span className="px-1.5 py-0.5 bg-[#29153b] border border-[#c084fc]/70 text-[#fde047]">
                        Unstable x{unstableGenome}
                      </span>
                    )}
                    {defects.map((d) => (
                      <span key={d} className="px-1.5 py-0.5 bg-[#2e1015] border border-[#f87171]/70 text-[#fca5a5]">
                        {DEFECT_DEFS[d].name}
                      </span>
                    ))}
                    {build.mutations.length === 0 && unstableGenome === 0 && (
                      <span className="text-[#5e8089] italic">No mutations yet</span>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Footer: key legend + nav */}
        <div className="border-t border-[#234c57] pt-2 flex items-center justify-between gap-4 shrink-0 text-[11px]">
          <div className="flex items-center gap-3 flex-wrap min-w-0">
            <KeyHint k="↑↓">Move</KeyHint>
            <KeyHint k="Space">Select</KeyHint>
            <KeyHint k="Enter">Select &amp; next</KeyHint>
            {rows.some((r) => r.onAdjust) && <KeyHint k="←→">Adjust</KeyHint>}
            <KeyHint k="Tab">Next step</KeyHint>
            <KeyHint k="Esc">Back</KeyHint>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={stepIdx === 0}
              onClick={goPrev}
              className="px-3 py-1.5 border border-[#26525e] bg-[#0a1c22] hover:bg-[#13303a] disabled:opacity-35 font-bold uppercase tracking-wider text-[#cfe3e8] cursor-pointer"
            >
              &lsaquo; Back
            </button>
            {stepIdx < CC_STEPS.length - 1 && (
              <button
                type="button"
                onClick={goNext}
                className="px-4 py-1.5 border border-[#5eead4] bg-[#0e2a30] hover:bg-[#16404a] font-bold uppercase tracking-wider text-[#ccfbf1] cursor-pointer"
              >
                Next &rsaquo;
              </button>
            )}
            <button
              type="button"
              disabled={!ready}
              onClick={embark}
              title={ready ? undefined : notReadyReason}
              className={`px-4 py-1.5 border font-bold uppercase tracking-[0.16em] transition-colors ${
                ready
                  ? 'bg-[#113022] hover:bg-[#194732] border-[#4ade80] text-[#bbf7d0] cursor-pointer'
                  : 'bg-[#0a171b] border-[#23454f] text-[#4d6e75] cursor-not-allowed'
              }`}
            >
              Embark
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // ACTIVE GAMEPLAY SCREEN (Qud-Inspired Slate-Teal HUD with Icons & Crisp Type)
  // ============================================================================
  const p = game.player;
  const av = getActorAV(p);
  const dv = getActorDV(p);
  const ma = getMentalArmor(p);
  const weapons = getActorWeapons(p);
  const flurry = Boolean(p.skills?.includes('short_blade_flurry'));
  const weaponsTitle = weapons
    .map((w, i) => {
      const swing =
        i === 0 ? 'always swings' : `${flurry && w.weaponClass === 'short_blade' ? 90 : 55}% chance to follow, -2 to hit`;
      return `${w.name}: PV ${w.pv}, ${formatDice(w)} per penetration, ${swing}`;
    })
    .join('\n');
  const hpPct = Math.max(0, Math.min(100, (p.hp / p.maxHp) * 100));
  const thirstLabel = p.thirst < 30 ? 'Quenched' : p.thirst < 65 ? 'Thirsty' : 'Parched';
  const thirstColor =
    p.thirst < 30 ? 'text-[#5eead4]' : p.thirst < 65 ? 'text-[#fbbf24]' : 'text-[#f87171]';
  const severedParts = p.bodyParts.filter((bp) => bp.severed);
  const tradeNpc = game.activeTradeNpcId
    ? game.enemies.find((e) => e.id === game.activeTradeNpcId) ?? null
    : null;
  const tradeStock = tradeNpc ? getTradeStock<TobItem>(tradeNpc) : [];
  // Phase 23: the dialogue card and container window, each only while its subject is still there.
  const talkNpc =
    game.activeTalkNpcId && !game.activeTradeNpcId
      ? game.enemies.find((e) => e.id === game.activeTalkNpcId && e.hp > 0 && (!isHostileToPlayer(game, e) || canTalkDown(game, e))) ?? null
      : null;
  const openBox = getOpenContainer(game);
  // Drop staged ids whose item has since left either side (services, rituals).
  const stagedBuyIds = tradeOffer.buyIds.filter((id) => tradeStock.some((it) => it.id === id));
  const stagedSellIds = tradeOffer.sellIds.filter((id) => p.inventory.some((it) => it.id === id));
  const tradeQuote = tradeNpc ? quoteBarterTrade(game, tradeNpc, stagedBuyIds, stagedSellIds) : null;
  const clearTradeOffer = () => setTradeOffer(EMPTY_TRADE_OFFER);
  const toggleTradeItem = (side: 'buyIds' | 'sellIds', id: string) =>
    setTradeOffer((prev) => ({
      ...prev,
      [side]: prev[side].includes(id) ? prev[side].filter((x) => x !== id) : [...prev[side], id],
    }));
  const confirmTradeOffer = () => {
    if (!tradeNpc || tradeQuote?.status !== 'ok') return;
    const npcId = tradeNpc.id;
    applyUpdate((prev) => performBarterTrade(prev, npcId, stagedBuyIds, stagedSellIds));
    clearTradeOffer();
  };
  tradeKeyRef.current = tradeNpc
    ? (e: KeyboardEvent) => {
        if (e.ctrlKey) return false;
        if (e.key === 'Enter') confirmTradeOffer();
        else if (e.key === 'x' || e.key === 'X') clearTradeOffer();
        else return false;
        return true;
      }
    : null;
  const currentOw = game.overworld[owIdxOf(game.owX, game.owY)];

  // ---- Inventory & Equipment screen model (Qud-style limb tree + categorized pack) ----
  type InvPart = (typeof p.bodyParts)[number];
  // Phase 23: the body diagram, head to toe; extra limbs land in the region of their slot.
  const bodyRegions = getBodyRegions(p.bodyParts);
  const equipRows: Array<{ part: InvPart }> = bodyRegions.flatMap((r) => r.parts.map((part) => ({ part })));

  const PACK_CATEGORY_ORDER = [
    'Melee Weapons',
    'Missile Weapons',
    'Ammunition',
    'Armor',
    'Grenades',
    'Tonics',
    'Tools & Gadgets',
    'Data Disks',
    'Consumables',
    'Liquid Containers',
    'Limbs',
    'Books',
    'Relics',
    'Trade Goods',
    'Unidentified',
  ];
  const packCategory = (it: TobItem): string => {
    if (it.unidentified) return 'Unidentified';
    if (it.isTradeGood) return 'Trade Goods';
    if (it.dataDiskRecipeId) return 'Data Disks';
    if (it.kind === 'weapon') return it.slot === 'missile' ? 'Missile Weapons' : 'Melee Weapons';
    if (it.kind === 'armor') return 'Armor';
    if (it.grenadeKind) return 'Grenades';
    if (it.tonicKind) return 'Tonics';
    if (it.isBook) return 'Books';
    if (it.gadgetKind || it.recoilerKind) return 'Tools & Gadgets';
    if (it.kind === 'consumable') return 'Consumables';
    if (it.kind === 'ammo') return 'Ammunition';
    if (it.kind === 'waterskin') return 'Liquid Containers';
    if (it.kind === 'limb') return 'Limbs';
    return 'Relics';
  };
  // One order for every item list (pack and both sides of a barter): category, then name.
  const groupItems = (items: TobItem[]) => {
    const shown = (it: TobItem) => (it.unidentified ? it.unidentifiedName || 'Strange Artifact' : it.name);
    return PACK_CATEGORY_ORDER.map((cat) => ({
      cat,
      items: items.filter((it) => packCategory(it) === cat).sort((a, b) => shown(a).localeCompare(shown(b))),
    })).filter((g) => g.items.length > 0);
  };
  const tradeGroupHead = (cat: string, count: number) => (
    <div className="flex items-center justify-between px-1 pt-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#5e8089]">
      <span>{cat}</span>
      <span className="font-normal tracking-normal">{count}</span>
    </div>
  );
  const packGroups = groupItems(p.inventory);
  const packItems = packGroups.flatMap((g) => g.items);
  // Phase 23: the Equipment tab files the pack under nine sections, each one collapsible.
  const shownItemName = (it: TobItem) => (it.unidentified ? it.unidentifiedName || 'Strange Artifact' : it.name);
  const packSections = PACK_SECTIONS.map((sec) => {
    const items = p.inventory.filter((it) => getPackSection(it) === sec.id).sort((a, b) => shownItemName(a).localeCompare(shownItemName(b)));
    return { ...sec, items, weight: Math.round(items.reduce((n, it) => n + getItemWeight(it), 0) * 10) / 10 };
  }).filter((sec) => sec.items.length > 0);
  type PackRow = { kind: 'head'; sec: (typeof packSections)[number] } | { kind: 'item'; it: TobItem };
  const packRows: PackRow[] = packSections.flatMap((sec): PackRow[] => [
    { kind: 'head', sec },
    ...(packCollapsed.includes(sec.id) ? [] : sec.items.map((it): PackRow => ({ kind: 'item', it }))),
  ]);
  const togglePackSection = (id: PackSectionId) =>
    setPackCollapsed((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const itemStatLine = (it: TobItem): string => {
    if (it.unidentified) return '';
    if (isVesselItem(it)) {
      const held = getVesselDrams(it);
      const cap = getVesselCapacity(it);
      return held > 0 && it.liquidKind ? `${LIQUID_DEFS[it.liquidKind].shortLabel} ${held}/${cap}` : `empty 0/${cap}`;
    }
    // Rust is read-time: show what the item does now, not what it did bright.
    const rust = getRustPenalty(it);
    if (it.kind === 'weapon') {
      return `PV${(it.basePV ?? 4) - rust.pv} ${formatDice({ ...it, dmgBonus: (it.dmgBonus ?? 0) - rust.dmg })}`;
    }
    if (it.kind === 'armor') {
      const tags: string[] = ['AV' + Math.max(0, (it.av ?? 0) - rust.av) + ' DV' + ((it.dv ?? 0) - rust.dv)];
      if (it.maBonus) tags.push('MA+' + it.maBonus);
      if (it.intBonus) tags.push('INT+' + it.intBonus);
      if (it.wilBonus) tags.push('WIL+' + it.wilBonus);
      if (it.strBonus) tags.push('STR+' + it.strBonus);
      if (it.agiBonus) tags.push('AGI+' + it.agiBonus);
      if (it.touBonus) tags.push('TOU+' + it.touBonus);
      if (it.egoBonus) tags.push('EGO+' + it.egoBonus);
      return tags.join(' ');
    }
    if (it.kind === 'ammo' && it.ammoCount !== undefined) return `x${it.ammoCount}`;
    if (it.dataDiskRecipeId) {
      if (hasLearnedTinkerRecipe(p, it.dataDiskRecipeId)) return 'KNOWN';
      const rec = TINKER_RECIPES.find((r) => r.id === it.dataDiskRecipeId);
      return rec ? `T${rec.tinkerTier} DISK` : 'DISK';
    }
    if (it.powerCell) return `${it.cellCharge ?? 0}⚡`;
    if (it.corpse) return getCorpseFreshness(game, it) ?? '';
    return '';
  };
  const itemBlurb = (it: TobItem): string => (isVesselItem(it) ? getVesselBlurb(it) : it.description);
  const itemPrimaryLabel = (it: TobItem): string | null =>
    it.unidentified
      ? 'Examine'
      : isVesselItem(it)
        ? getVesselDrams(it) > 0
          ? drinkConfirmId === it.id
            ? 'Confirm Drink'
            : 'Drink'
          : null
      : it.recoilerKind
        ? 'Warp'
        : it.grenadeKind
          ? 'Aim'
          : it.corpse
            ? 'Eat raw'
            : it.isSprayABrain
              ? 'Spray'
          : it.kind === 'consumable'
            ? it.dataDiskRecipeId
              ? 'Learn'
              : it.isBook
                ? 'Read'
                : 'Use'
            : it.slot
              ? 'Equip'
              : null;
  // Hazardous drinks warn first (engine logs the risk, no time passes); the second press commits.
  const drinkVessel = (it: TobItem) => {
    if (!isVesselItem(it) || getVesselDrams(it) <= 0) return;
    const id = it.id;
    const risky = it.liquidKind !== 'water';
    const confirmed = !risky || drinkConfirmId === id;
    setDrinkConfirmId(confirmed ? null : id);
    applyUpdate((prev) => performDrinkVessel(prev, id, confirmed));
  };
  const fillVesselAction = (it: TobItem) => {
    const id = it.id;
    applyUpdate((prev) => performFillVessel(prev, id));
  };
  const pourVesselAction = (it: TobItem) => {
    if (!isVesselItem(it) || !it.liquidKind || getVesselDrams(it) <= 0 || game.viewMode !== 'local') return;
    beginPourTargeting(it.liquidKind, it.id);
  };
  const doItemPrimary = (it: TobItem) => {
    if (isVesselItem(it)) {
      drinkVessel(it);
      return;
    }
    if (it.unidentified) applyUpdate((prev) => performExamineItem(prev, it.id));
    else if (it.grenadeKind) beginGrenadeTargeting(it.id);
    else if (it.isSprayABrain && game.viewMode === 'local') beginSprayTargeting(it.id);
    else applyUpdate((prev) => performUseOrEquipItem(prev, it.id));
  };
  const canScrap = (it: TobItem) => it.kind === 'weapon' || it.kind === 'armor';

  const eqIdx = Math.max(0, Math.min(invEquipIdx, equipRows.length - 1));
  const followIdx = invFollowId ? packRows.findIndex((r) => r.kind === 'item' && r.it.id === invFollowId) : -1;
  const pkIdx = followIdx >= 0 ? followIdx : Math.max(0, Math.min(invPackIdx, packRows.length - 1));
  const blueprints = getLearnedBlueprints(p);
  const rustedGear = getRustedGear(p);
  const tinkerCount = TINKER_RECIPES.length + blueprints.length + rustedGear.length;
  const tkIdx = Math.max(0, Math.min(invTinkerIdx, tinkerCount - 1));
  const cursorPart = equipRows[eqIdx]?.part ?? null;
  const cursorRow = packRows[pkIdx] ?? null;
  const cursorItem = cursorRow?.kind === 'item' ? cursorRow.it : null;
  const swapPart = invSwapPartId ? p.bodyParts.find((bp) => bp.id === invSwapPartId) ?? null : null;
  const swapOptions: Array<{ key: string; item: TobItem | null }> = swapPart
    ? [
        ...(swapPart.equipped ? [{ key: '__remove', item: null }] : []),
        ...p.inventory.filter((it) => !it.unidentified && it.slot === swapPart.slot).map((it) => ({ key: it.id, item: it })),
      ]
    : [];
  const swIdx = Math.max(0, Math.min(invSwapIdx, swapOptions.length - 1));
  const carryWt = getActorCarryWeight(p);
  const carryCap = getActorCarryCap(p);

  const openSwap = (part: InvPart) => {
    if (part.severed) return;
    setInvSwapPartId(part.id);
    setInvSwapIdx(0);
  };
  const applySwap = (opt: { item: TobItem | null } | undefined) => {
    if (!swapPart || !opt) return;
    const partId = swapPart.id;
    if (opt.item) {
      const itemId = opt.item.id;
      applyUpdate((prev) => performUseOrEquipItem(prev, itemId, partId));
    } else {
      applyUpdate((prev) => performUnequipPart(prev, partId));
    }
    setInvSwapPartId(null);
  };

  // ---- Phase 23: the centred item popup ----
  const popupItem = invPopup
    ? p.inventory.find((it) => it.id === invPopup.itemId) ??
      p.bodyParts.find((bp) => bp.equipped?.id === invPopup.itemId)?.equipped ??
      null
    : null;
  const popupPart = invPopup?.partId ? p.bodyParts.find((bp) => bp.id === invPopup.partId && bp.equipped?.id === invPopup.itemId) ?? null : null;
  const openItemPopup = (it: TobItem, partId?: string) => {
    setInvPopup({ itemId: it.id, partId });
    setInvPopupIdx(0);
    setInvPopupMode('actions');
  };
  const closeItemPopup = () => setInvPopup(null);
  type PopAction = { key: string; hot: string; label: string; bar?: string | null; tone: string; run: () => void; stay?: boolean };
  const popupActions = (it: TobItem): PopAction[] => {
    const id = it.id;
    const inPack = p.inventory.some((x) => x.id === id);
    const local = game.viewMode === 'local';
    const acts: PopAction[] = [];
    if (popupPart) {
      const part = popupPart;
      acts.push({ key: 'swap', hot: 'W', label: `Swap ${part.label}…`, tone: '#fde68a', run: () => openSwap(part) });
      acts.push({ key: 'unequip', hot: 'U', label: 'Unequip', tone: '#fca5a5', run: () => applyUpdate((prev) => performUnequipPart(prev, part.id)) });
    }
    if (inPack && !it.unidentified && it.slot && (it.kind === 'weapon' || it.kind === 'armor')) {
      acts.push({ key: 'equip', hot: 'E', label: 'Equip', tone: '#bbf7d0', run: () => applyUpdate((prev) => performUseOrEquipItem(prev, id)) });
    }
    const primary = inPack && !isVesselItem(it) ? itemPrimaryLabel(it) : null;
    if (primary && primary !== 'Equip') {
      acts.push({ key: 'use', hot: 'U', label: primary, tone: '#bbf7d0', run: () => doItemPrimary(it) });
    }
    if (inPack && isVesselItem(it)) {
      const held = getVesselDrams(it);
      const liq = held > 0 ? it.liquidKind : null;
      const vdef = VESSEL_DEFS[it.vesselKind];
      acts.push({
        key: 'drink',
        hot: 'D',
        label: drinkConfirmId === id ? 'Confirm drink' : 'Drink',
        bar: liq ? null : 'Empty',
        tone: '#bbf7d0',
        run: () => drinkVessel(it),
        stay: liq !== 'water' && drinkConfirmId !== id,
      });
      if (liq === 'brackish_water') {
        acts.push({ key: 'boil', hot: 'B', label: `Boil brackish (+${getBoiledYield(held)} fresh)`, bar: local ? null : 'Only in a zone', tone: '#fdba74', run: () => applyUpdate(performBoilBrackish) });
      }
      acts.push({ key: 'fill', hot: 'F', label: 'Fill', bar: held >= getVesselCapacity(it) ? 'Full' : null, tone: '#bae6fd', run: () => fillVesselAction(it), stay: true });
      acts.push({ key: 'pour', hot: 'P', label: 'Pour', bar: !liq ? 'Empty' : !local ? 'Only in a zone' : null, tone: '#ccfbf1', run: () => pourVesselAction(it) });
      acts.push({
        key: 'splash',
        hot: 'S',
        label: vdef.shatters ? `Throw (${PHIAL_THROW_RANGE})` : `Splash (${SPLASH_RANGE})`,
        bar: !liq ? 'Empty' : !local ? 'Only in a zone' : null,
        tone: '#fed7aa',
        run: () => beginSplashTargeting(id),
      });
    }
    if (it.kind === 'weapon' && !it.unidentified) {
      acts.push({
        key: 'mod',
        hot: 'M',
        label: `Mod (${getItemMods(it).length}/3)`,
        bar: getItemMods(it).length >= 3 ? 'No free mod slots' : null,
        tone: '#bae6fd',
        run: () => {
          setInvPopupMode('mods');
          setInvPopupIdx(0);
        },
        stay: true,
      });
    }
    if (it.rusted) {
      acts.push({
        key: 'mend',
        hot: 'N',
        label: `Mend rust (${RUST_REPAIR_COST.bitsCost}b ${RUST_REPAIR_COST.count}${RUST_REPAIR_COST.tier})`,
        bar: getRustRepairBar(p, it),
        tone: '#fdba74',
        run: () => applyUpdate((prev) => performRepairRust(prev, id)),
        stay: true,
      });
    }
    if (inPack && it.corpse) {
      acts.push({ key: 'throw', hot: 'T', label: `Throw as bait (${getCorpseThrowRange(it)})`, bar: !local ? 'Only in a zone' : null, tone: '#fed7aa', run: () => beginGrenadeTargeting(id) });
      acts.push({ key: 'butcher', hot: 'B', label: 'Butcher at a campfire', bar: !local ? 'Only in a zone' : null, tone: '#fdba74', run: () => applyUpdate((prev) => performButcherCorpse(prev, id)) });
    }
    if (inPack && canOpenParcel(game, it)) {
      acts.push({ key: 'open', hot: 'O', label: 'Open the parcel', tone: '#fca5a5', run: () => applyUpdate((prev) => performOpenParcel(prev, id)) });
    }
    if (inPack && canScrap(it)) {
      const y = computeDisassembleYield(it.valueDrams);
      acts.push({ key: 'scrap', hot: 'X', label: `Scrap (+${y.bits} bits)`, bar: it.questId ? 'Someone is waiting for it' : null, tone: '#d8b4fe', run: () => applyUpdate((prev) => performDisassembleItem(prev, id)) });
      if (!it.unidentified) {
        acts.push({ key: 'reveng', hot: 'R', label: 'Reverse engineer', bar: getReverseEngineerBar(p, it), tone: '#a5f3fc', run: () => applyUpdate((prev) => performReverseEngineerItem(prev, id)) });
      }
    }
    if (inPack) {
      acts.push({ key: 'drop', hot: 'G', label: 'Drop', bar: !local ? 'Only in a zone' : it.questId ? 'Someone is waiting for it' : null, tone: '#fca5a5', run: () => applyUpdate((prev) => performDropItem(prev, id)) });
    }
    acts.push({ key: 'look', hot: 'L', label: 'Look', tone: '#e4f1f3', run: () => setInvPopupMode('look'), stay: true });
    acts.push({ key: 'cancel', hot: 'Esc', label: 'Cancel', tone: '#9ab7be', run: () => undefined });
    return acts;
  };
  const popupModRows = popupItem && popupItem.kind === 'weapon' ? UI_MOD_ORDER.filter((m) => !getItemMods(popupItem).includes(m)) : [];
  const runPopupAction = (a: PopAction | undefined) => {
    if (!a || a.bar) return;
    a.run();
    if (!a.stay) closeItemPopup();
  };
  const popupKey = (k: string): boolean => {
    if (!popupItem) {
      closeItemPopup();
      return true;
    }
    const up = k === 'ArrowUp' || k === '8';
    const down = k === 'ArrowDown' || k === '2';
    if (invPopupMode === 'look') {
      if (k === 'Escape' || k === 'Backspace' || k === 'l' || k === 'L' || k === 'Enter') setInvPopupMode('actions');
      return true;
    }
    if (invPopupMode === 'mods') {
      const n = popupModRows.length;
      if (k === 'Escape' || k === 'Backspace') setInvPopupMode('actions');
      else if (up) setInvPopupIdx((i) => (n ? (i - 1 + n) % n : 0));
      else if (down) setInvPopupIdx((i) => (n ? (i + 1) % n : 0));
      else if (k === 'Enter' || k === ' ') {
        const m = popupModRows[Math.min(invPopupIdx, n - 1)];
        const id = popupItem.id;
        if (m && !getModBar(p, popupItem, m)) {
          setInvFollowId(id);
          applyUpdate((prev) => performModItem(prev, id, m));
          setInvPopupMode('actions');
        }
      }
      return true;
    }
    const acts = popupActions(popupItem);
    const n = acts.length;
    if (k === 'Escape' || k === 'Backspace') closeItemPopup();
    else if (up) setInvPopupIdx((i) => (i - 1 + n) % n);
    else if (down) setInvPopupIdx((i) => (i + 1) % n);
    else if (k === 'Enter' || k === ' ') runPopupAction(acts[Math.min(invPopupIdx, n - 1)]);
    else {
      const hit = acts.find((a) => a.hot.length === 1 && a.hot.toLowerCase() === k.toLowerCase());
      if (hit) runPopupAction(hit);
    }
    return true;
  };

  invKeyRef.current = (e: KeyboardEvent) => {
    if (e.ctrlKey) return true;
    const k = e.key;
    const up = k === 'ArrowUp' || k === '8';
    const down = k === 'ArrowDown' || k === '2';
    const step = k === 'PageUp' ? -8 : k === 'PageDown' ? 8 : up ? -1 : down ? 1 : 0;
    const wrap = (i: number, n: number) => (n <= 0 ? 0 : (i + n) % n);
    const clampStep = (i: number, n: number) => (Math.abs(step) > 1 ? Math.max(0, Math.min(n - 1, i + step)) : wrap(i + step, n));

    if (swapPart) {
      if (k === 'Escape' || k === 'Backspace') setInvSwapPartId(null);
      else if (step) setInvSwapIdx(clampStep(swIdx, swapOptions.length));
      else if (k === 'Enter' || k === ' ') applySwap(swapOptions[swIdx]);
      return true;
    }
    if (invPopup) return popupKey(k);
    if (k === 'Escape' || k === 'i' || k === 'I') {
      setShowInventory(false);
      return true;
    }
    if (k === 't' || k === 'T') {
      setInvTab((t) => (t === 'gear' ? 'tinker' : 'gear'));
      return true;
    }
    if (invTab === 'tinker') {
      if (step) setInvTinkerIdx(clampStep(tkIdx, tinkerCount));
      else if (k === 'Enter' || k === ' ') {
        const rec = TINKER_RECIPES[tkIdx];
        const bp = blueprints[tkIdx - TINKER_RECIPES.length];
        const rusty = rustedGear[tkIdx - TINKER_RECIPES.length - blueprints.length];
        if (rusty && !getRustRepairBar(p, rusty)) applyUpdate((prev) => performRepairRust(prev, rusty.id));
        if (bp && !getBlueprintBar(p, bp)) applyUpdate((prev) => performBuildBlueprint(prev, bp.name));
        if (rec && canCraftTinkerRecipe(p, rec).ok) applyUpdate((prev) => performCraftTinkerItem(prev, rec.id));
      } else if (k === 'Tab') setInvTab('gear');
      return true;
    }
    if (k === 'Tab' || k === 'ArrowLeft' || k === 'ArrowRight' || k === '4' || k === '6') {
      const target =
        k === 'Tab' ? (invPane === 'equip' ? 'pack' : 'equip') : k === 'ArrowLeft' || k === '4' ? 'equip' : 'pack';
      setInvPane(target);
      return true;
    }
    if (invPane === 'equip') {
      if (step) setInvEquipIdx(clampStep(eqIdx, equipRows.length));
      else if ((k === 'Enter' || k === ' ') && cursorPart) {
        if (cursorPart.equipped && !cursorPart.severed) openItemPopup(cursorPart.equipped, cursorPart.id);
        else openSwap(cursorPart);
      } else if ((k === 'w' || k === 'W') && cursorPart) openSwap(cursorPart);
      else if ((k === 'u' || k === 'U' || k === 'Delete' || k === 'Backspace') && cursorPart?.equipped) {
        const partId = cursorPart.id;
        applyUpdate((prev) => performUnequipPart(prev, partId));
      }
      return true;
    }
    if (step) setInvPackIdx(clampStep(pkIdx, packRows.length));
    else if (cursorRow?.kind === 'head' && (k === 'Enter' || k === ' ')) togglePackSection(cursorRow.sec.id);
    else if (cursorItem) {
      const id = cursorItem.id;
      if (k === 'Enter' || k === ' ') openItemPopup(cursorItem);
      else if (k === 'e' || k === 'E') doItemPrimary(cursorItem);
      else if ((k === 'g' || k === 'G') && game.viewMode === 'local') applyUpdate((prev) => performDropItem(prev, id));
      else if (isVesselItem(cursorItem) && (k === 'f' || k === 'F')) fillVesselAction(cursorItem);
      else if (isVesselItem(cursorItem) && (k === 'd' || k === 'D')) drinkVessel(cursorItem);
      else if (isVesselItem(cursorItem) && (k === 'p' || k === 'P')) pourVesselAction(cursorItem);
      else if (isVesselItem(cursorItem) && (k === 's' || k === 'S')) beginSplashTargeting(id);
      else if ((k === 'x' || k === 'X') && canScrap(cursorItem)) applyUpdate((prev) => performDisassembleItem(prev, id));
      else if ((k === 'r' || k === 'R') && canScrap(cursorItem) && !cursorItem.unidentified)
        applyUpdate((prev) => performReverseEngineerItem(prev, id));
    }
    return true;
  };
  if (!showInventory) invKeyRef.current = null;

  const nearbyObjects: Array<{ key: string; glyph: string; color: string; arrow: string; label: string; x: number; y: number }> = [];
  if (game.viewMode === 'local') {
    for (const e of game.enemies) {
      if (game.visible[idxOf(e.x, e.y)] !== 1) continue;
      nearbyObjects.push({
        key: e.id,
        x: e.x,
        y: e.y,
        glyph: e.glyph,
        color: e.isFollower || (e.isMerchant && !isHostileToPlayer(game, e)) ? '#38bdf8' : e.color,
        arrow: dirArrow(e.x - p.x, e.y - p.y),
        label: `${e.name} (${e.hp}/${e.maxHp})${e.isFollower && getCompanionOrder(game, e) !== 'follow' ? ` · ${COMPANION_ORDER_LABELS[getCompanionOrder(game, e)]}` : ''}`,
      });
    }
    for (const it of game.groundItems) {
      if (it.x === undefined || it.y === undefined) continue;
      if (game.visible[idxOf(it.x, it.y)] !== 1) continue;
      nearbyObjects.push({
        key: it.id,
        x: it.x,
        y: it.y,
        glyph: it.glyph,
        color: it.color,
        arrow: dirArrow(it.x - p.x, it.y - p.y),
        label: it.name,
      });
    }
    for (let y = 0; y < mapDims.h; y++) {
      for (let x = 0; x < mapDims.w; x++) {
        const i = idxOf(x, y);
        if (game.visible[i] !== 1) continue;
        const k = game.tiles[i].kind;
        if (k === 'stairs_down' || k === 'stairs_up') {
          nearbyObjects.push({
            key: `stair-${x}-${y}`,
            x,
            y,
            glyph: k === 'stairs_down' ? '>' : '<',
            color: k === 'stairs_down' ? '#22d3ee' : '#fde047',
            arrow: dirArrow(x - p.x, y - p.y),
            label: k === 'stairs_down' ? 'Stairs Down' : game.depth === 0 ? 'Overworld Ridge' : 'Stairs Up',
          });
        } else if (game.tiles[i].container && !game.tiles[i].container!.opened) {
          nearbyObjects.push({
            key: `box-${x}-${y}`,
            x,
            y,
            glyph: '¤',
            color: '#fbbf24',
            arrow: dirArrow(x - p.x, y - p.y),
            label: `${DUNGEON_CONTAINER_META[(game.tiles[i].feature ?? 'chest') as DungeonContainerKind]?.name ?? 'Container'} (${isContainerForbidden(game, game.tiles[i]) ? 'owned' : 'unsearched'})`,
          });
        } else if (getHarvest(game.tiles[i])) {
          nearbyObjects.push({
            key: `plant-${x}-${y}`,
            x,
            y,
            glyph: '♣',
            color: '#84cc16',
            arrow: dirArrow(x - p.x, y - p.y),
            label: getHarvest(game.tiles[i])!.label,
          });
        }
      }
    }
  }

  const hoveredOw =
    game.viewMode === 'overworld' &&
    hoverTile &&
    hoverTile.x >= 0 &&
    hoverTile.y >= 0 &&
    hoverTile.x < OW_W &&
    hoverTile.y < OW_H
      ? game.overworld[owIdxOf(hoverTile.x, hoverTile.y)]
      : null;
  const focusOw = hoveredOw ?? currentOw;
  const owInfoStrip = (() => {
    if (!focusOw) return '';
    const tags: string[] = [];
    if (focusOw.landmarkId) tags.push('LANDMARK');
    else if (focusOw.biome === 'settlement') tags.push('SETTLEMENT');
    if (typeof focusOw.historicSiteSultanIdx === 'number' && (focusOw.historicSiteRevealed || focusOw.visited)) {
      tags.push('SULTAN SITE Ω');
    }
    const dx = focusOw.x - game.owX;
    const dy = focusOw.y - game.owY;
    const steps = Math.max(Math.abs(dx), Math.abs(dy));
    const status =
      steps === 0
        ? `HERE · Enter/Click @ to descend${(game.roadCalm ?? 0) > 0 ? ` · road quiet for ${game.roadCalm} legs` : ''}`
        : `${steps} ${steps === 1 ? 'tile' : 'tiles'}${focusOw.visited ? ' (walked)' : ''}`;
    for (const m of getQuestMarkers(game)) if (m.x === focusOw.x && m.y === focusOw.y) tags.push(`QUEST: ${m.title}`);
    const tagStr = tags.length > 0 ? ` [${tags.join(' · ')}]` : '';
    const lost = Math.round(getOverworldLostChance(game, focusOw.biome, focusOw) * 100);
    const danger = `${HAZARD_TIER_LABELS[getOverworldHazardTier(focusOw.biome)]}${lost > 0 ? `, ${lost}% to get lost${isSandEdge(game, focusOw.x, focusOw.y) ? ' (edge of the sands)' : ''}` : ''}`;
    return `${getOverworldTileName(focusOw)}${tagStr} [${focusOw.x},${focusOw.y}] · ${danger} · ${status}`;
  })();

  const inspectedText =
    game.viewMode === 'overworld'
      ? owInfoStrip
      : lookCursor
        ? describeTile(game, lookCursor.x, lookCursor.y, true)
        : describeTile(game, p.x, p.y);

  // While aiming, the bar is an order form (action, target, range), never flavour text.
  const targetPrompt = (() => {
    if (game.viewMode !== 'local') return null;
    const aim = ((): { verb: string; detail: string; go: string; max?: number; min?: number; square?: boolean } | null => {
      if (targetingMissile) {
        const gun = getPlayerMissileWeapon(p);
        const kind = getMissileAmmoKind(gun);
        return { verb: 'FIRE', detail: `${gun?.name ?? 'No missile'} · ${shotsText(getShotsLeft(p, gun))} ${AMMO_LABELS[kind]}`, go: 'Fire' };
      }
      if (targetingAbility) return { verb: 'USE', detail: MUTATION_DEFS[targetingAbility].name, go: 'Use' };
      if (targetingGrenadeId) {
        const g = p.inventory.find((i) => i.id === targetingGrenadeId);
        if (g?.corpse) return { verb: 'THROW', detail: `${g.name} · bait`, go: 'Throw', max: getCorpseThrowRange(g) };
        return { verb: 'THROW', detail: `${g?.name ?? 'Grenade'} · 3x3 blast`, go: 'Throw', max: 9 };
      }
      if (targetingSplashId) {
        const v = p.inventory.find((i) => i.id === targetingSplashId);
        if (!v || !isVesselItem(v)) return { verb: 'SPLASH', detail: 'Vessel missing', go: 'Splash' };
        const liq = v.liquidKind ? LIQUID_DEFS[v.liquidKind].label : 'Nothing';
        return VESSEL_DEFS[v.vesselKind].shatters
          ? { verb: 'THROW', detail: `${v.name} · ${liq} · 3x3 burst`, go: 'Throw', max: PHIAL_THROW_RANGE }
          : { verb: 'SPLASH', detail: `${liq} · one tile`, go: 'Splash', max: SPLASH_RANGE };
      }
      if (targetingPour) return { verb: 'POUR', detail: LIQUID_DEFS[targetingPour].label, go: 'Pour', max: 1, square: true };
      if (targetingVerb === 'charge') return { verb: 'CHARGE', detail: '+2PV', go: 'Charge', min: 2, max: 5, square: true };
      if (targetingVerb === 'juke') return { verb: 'JUKE', detail: 'Press a direction', go: '' };
      if (targetingVerb === 'dig') return { verb: 'DIG', detail: 'Press a direction to dig, smash or force-attack', go: '' };
      if (targetingVerb === 'lift') return { verb: 'LIFT', detail: 'Press a direction to pick a pocket', go: '' };
      if (targetingVerb === 'spray') return { verb: 'SPRAY', detail: 'Press a direction to wake what is there', go: '' };
      return null;
    })();
    if (!aim) return null;
    if (!lookCursor || !aim.go) return { ...aim, target: '', hp: '', range: '', bad: false };
    const dx = lookCursor.x - p.x;
    const dy = lookCursor.y - p.y;
    const seen = inBounds(lookCursor.x, lookCursor.y) && game.visible[idxOf(lookCursor.x, lookCursor.y)] === 1;
    const foe = seen && (dx || dy) ? game.enemies.find((e) => e.x === lookCursor.x && e.y === lookCursor.y) : undefined;
    const steps = Math.max(Math.abs(dx), Math.abs(dy));
    // Same reach tests the engine applies: square for pour/charge, half-tile-padded circle for throws.
    const tooFar = aim.max !== undefined && (aim.square ? steps > aim.max : Math.hypot(dx, dy) > aim.max + 0.5);
    const tooNear = aim.min !== undefined && steps < aim.min;
    const shot = aimStyle && seen && (dx || dy) ? checkShot(game, p, lookCursor.x, lookCursor.y, aimStyle) : null;
    const spoiled = shot?.verdict === 'wall' || shot?.verdict === 'friend';
    const note = spoiled ? ` · ${shot.what} in the way` : shot?.verdict === 'foe' ? ` · hits ${shot.what} first` : '';
    const reach = aim.max === undefined ? '' : aim.min ? ` (${aim.min}-${aim.max})` : `/${aim.max}`;
    return {
      ...aim,
      target: !seen ? 'Out of sight' : foe ? foe.name : dx || dy ? 'Open tile' : 'Yourself',
      hp: foe ? `${foe.hp}/${foe.maxHp}` : '',
      range: `${aim.square ? steps : Math.round(Math.hypot(dx, dy))}${reach} tiles${note}`,
      bad: !seen || tooFar || tooNear || spoiled,
    };
  })();

  const terrainLoreAt = (x: number, y: number): string => {
    const t = game.tiles[idxOf(x, y)];
    return getTerrainLore({
      kind: t.kind,
      feature: t.feature,
      material: t.material,
      biome: currentOw?.biome,
      landmarkId: currentOw?.landmarkId,
      depth: game.depth,
      x,
      y,
      zoneKey: `${game.owX}:${game.owY}:${game.depth}`,
      liquidKind: t.liquid?.kind,
      fire: (t.fireTurns ?? 0) > 0,
      ice: (t.iceTurns ?? 0) > 0,
      normality: (t.normalityTurns ?? 0) > 0,
      isBecomingNook: t.isBecomingNook,
      isAscensionPylon: t.isAscensionPylon,
    });
  };
  // Lore for the Look/HERE line: the creature standing there, else the top item, else the ground itself.
  const inspectedLore = (() => {
    if (game.viewMode === 'overworld') {
      return focusOw ? getOverworldLore(focusOw.biome, focusOw.landmarkId, focusOw.x, focusOw.y) : '';
    }
    if (targetPrompt) return '';
    const at = lookCursor ?? { x: p.x, y: p.y };
    if (!inBounds(at.x, at.y)) return '';
    const i = idxOf(at.x, at.y);
    if (game.explored[i] !== 1) return '';
    if (game.visible[i] === 1) {
      const actor = at.x === p.x && at.y === p.y ? null : game.enemies.find((e) => e.x === at.x && e.y === at.y);
      if (actor) return getCreatureLore(actor.name, actor.faction, actor.isMerchant);
      const item = game.groundItems.find((it) => it.x === at.x && it.y === at.y);
      if (item) {
        return item.unidentified
          ? 'An artifact of unknown purpose. It could be anything, which is the problem.'
          : item.bookExcerpt || getItemLore(item.name, itemBlurb(item));
      }
    }
    return terrainLoreAt(at.x, at.y);
  })();

  /** Phase 22: the shared tab strip at the top of every character-window panel. Never wraps; scrolls sideways. */
  const renderCharTabs = () => (
    <div
      data-testid="tob-char-tabs"
      className="h-[24px] shrink-0 flex items-stretch border-b border-[#1f444f] bg-[#061115] text-[10px] font-bold uppercase tracking-[0.12em]"
    >
      <button
        type="button"
        title="Previous tab ([)"
        onClick={() => cycleCharTab(-1)}
        className="px-2 shrink-0 border-r border-[#1f444f] text-[#7fa4ad] hover:text-white hover:bg-[#10282f] cursor-pointer"
      >
        [ ‹
      </button>
      <div
        ref={charTabStripRef}
        className="flex-1 min-w-0 flex items-stretch overflow-x-auto overflow-y-hidden whitespace-nowrap [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {CHAR_TABS.map((t) => {
          const active = charTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              data-char-tab={t.id}
              data-active={active ? '1' : undefined}
              onClick={() => openCharTab(t.id)}
              className={`px-3 shrink-0 flex items-center gap-1.5 border-r border-[#1f444f] cursor-pointer ${
                active ? 'bg-[#10282f] text-white' : 'text-[#7fa4ad] hover:text-[#d7eef2] hover:bg-[#0b1d23]'
              }`}
              style={active ? { boxShadow: `inset 0 -2px 0 ${t.accent}` } : undefined}
            >
              <span style={active ? { color: t.accent } : undefined}>{t.label}</span>
              {t.hotkey && <span className="text-[9px] text-[#4a7c87] normal-case">{kc(t.hotkey)}</span>}
            </button>
          );
        })}
      </div>
      <button
        type="button"
        title="Next tab (])"
        onClick={() => cycleCharTab(1)}
        className="px-2 shrink-0 border-l border-[#1f444f] text-[#7fa4ad] hover:text-white hover:bg-[#10282f] cursor-pointer"
      >
        › ]
      </button>
    </div>
  );

  const inspectTarget = game.viewMode === 'local' ? lookCursor ?? hoverTile : null;
  const inspectCardData = (() => {
    if (!inspectTarget || !inBounds(inspectTarget.x, inspectTarget.y)) return null;
    const ti = idxOf(inspectTarget.x, inspectTarget.y);
    const isVis = game.visible[ti] === 1;
    const isExp = game.explored[ti] === 1;
    if (!isExp) return null;
    const tile = game.tiles[ti];
    const actor = isVis
      ? inspectTarget.x === p.x && inspectTarget.y === p.y
        ? null
        : game.enemies.find((e) => e.x === inspectTarget.x && e.y === inspectTarget.y) ?? null
      : null;
    const items = isVis
      ? game.groundItems.filter((it) => it.x === inspectTarget.x && it.y === inspectTarget.y)
      : [];
    const isInteresting =
      Boolean(actor) ||
      items.length > 0 ||
      tile.kind === 'shrine' ||
      Boolean(tile.isBecomingNook) ||
      (tile.fireTurns ?? 0) > 0 ||
      (tile.forceWallTurns ?? 0) > 0 ||
      (tile.gasTurns ?? 0) > 0 ||
      Boolean(tile.liquid);
    if (!lookCursor && !isInteresting) return null;
    return { x: inspectTarget.x, y: inspectTarget.y, tile, actor, items, isVis };
  })();

  const inspectCardSide = inspectCardData ? pickInspectCardSide(inspectCardData.x, p.x, camera) : 'right';

  const dominationStatus = getDominationStatus(game);

  const passiveBadges = [
    ...(p.genotype === 'truekin'
      ? getInstalledCybernetics(p).map((cid) => CYBERNETIC_DEFS[cid].name)
      : p.mutations.filter((m) => !MUTATION_DEFS[m].active).map((m) => MUTATION_DEFS[m].name)),
    ...(p.mealBuff ? [`${p.mealBuff.name} (${p.mealBuff.turns}t)`] : []),
    ...((p.forceBubbleTurns ?? 0) > 0 ? [`Force Bubble (${p.forceBubbleTurns}t)`] : []),
    ...((p.phaseTurns ?? 0) > 0 ? [`Phased (${p.phaseTurns}t)`] : []),
  ];

  const effectChips: EffectChip[] = [
    ...(isPlayerOathbreaker(game)
      ? [{ key: 'oath', label: 'OATHBREAKER', tone: '#ef4444', title: 'You slew a water-sib. All factions distrust you.' }]
      : []),
    ...(isOverburdened(p)
      ? [{ key: 'over', label: 'OVERBURDENED', tone: '#ef4444', title: 'Carrying too much: every step takes twice as long, overworld legs too. No Sprint, Charge or Juke. Attacks are not slowed.' }]
      : []),
    ...(dominationStatus
      ? [{ key: 'dominating', label: `PILOTING ${dominationStatus.turnsLeft}t`, tone: '#e879f9', title: `Dominating ${dominationStatus.hostName}. Press R to return.` }]
      : []),
    ...(game.isLost ? [{ key: 'lost', label: `LOST ${game.lostTurns}t`, tone: '#f59e0b', title: 'Lost in the wilds' }] : []),
    ...((p.burnTurns ?? 0) > 0 ? [{ key: 'burn', label: `BURN ${p.burnTurns}t`, tone: '#fb923c', title: 'Burning' }] : []),
    ...((p.freezeTurns ?? 0) > 0 ? [{ key: 'frozen', label: `FROZEN ${p.freezeTurns}t`, tone: '#67e8f9', title: 'Frozen' }] : []),
    ...((p.poisonTurns ?? 0) > 0 ? [{ key: 'poison', label: `POISON ${p.poisonTurns}t`, tone: '#a3e635', title: 'Poisoned' }] : []),
    ...(p.bleedTurns > 0 ? [{ key: 'bleed', label: `BLEED ${p.bleedTurns}t`, tone: '#ef4444', title: 'Bleeding' }] : []),
    ...(p.glotrot ? [{ key: 'glotrot', label: 'GLOTROT', tone: '#f472b6', title: 'Glotrot (disease)' }] : []),
    ...(p.glowcrust ? [{ key: 'glowcrust', label: 'GLOWCRUST', tone: '#c084fc', title: 'Glowcrust (disease)' }] : []),
    ...(severedParts.length > 0
      ? [{ key: 'limb', label: `LIMB -${severedParts.length}`, tone: '#f87171', title: `Severed: ${severedParts.map((bp) => bp.label).join(', ')}` }]
      : []),
    ...(p.sprintTurns > 0 ? [{ key: 'sprint', label: `SPRINT ${p.sprintTurns}t`, tone: '#5eead4', title: 'Sprinting' }] : []),
    ...(p.salveTurns > 0 ? [{ key: 'salve', label: `SALVE ${p.salveTurns}t`, tone: '#4ade80', title: 'Salve regeneration' }] : []),
    ...(p.shadeTurns > 0 ? [{ key: 'shade', label: `PHASE ${p.shadeTurns}t`, tone: '#a78bfa', title: 'Phased (shade tonic)' }] : []),
    ...((p.phaseTurns ?? 0) > 0 ? [{ key: 'phased', label: `PHASED ${p.phaseTurns}t`, tone: '#c084fc', title: 'Phased out of reality' }] : []),
    ...((p.forceBubbleTurns ?? 0) > 0
      ? [{ key: 'bubble', label: `BUBBLE ${p.forceBubbleTurns}t`, tone: '#22d3ee', title: 'Force Bubble' }]
      : []),
    ...((p.mentalMirrorTurns ?? 0) > 0
      ? [{ key: 'mirror', label: `MIRROR ${p.mentalMirrorTurns}t`, tone: '#e879f9', title: 'Mental Mirror (+MA & reflects hostile psionics)' }]
      : []),
    ...(game.clairvoyance && game.clairvoyance.turnsLeft > 0
      ? [{ key: 'scry', label: `SCRY ${game.clairvoyance.turnsLeft}t`, tone: '#c084fc', title: 'Clairvoyance scrying window active' }]
      : []),
    ...(p.mealBuff ? [{ key: 'meal', label: `${p.mealBuff.name} ${p.mealBuff.turns}t`, tone: '#fbbf24', title: p.mealBuff.summary }] : []),
    ...(p.customMeal && p.customMeal.turnsLeft > 0
      ? [{ key: 'cmeal', label: `${p.customMeal.name} ${p.customMeal.turnsLeft}t`, tone: '#fbbf24', title: p.customMeal.summary }]
      : []),
    ...passiveBadges
      .filter((b) => !/\(\d+t\)$/.test(b))
      .map((b) => ({ key: `pas-${b}`, label: b, tone: '#5e8089', title: 'Passive', passive: true })),
  ];

  const clk = getTobTime(game.turn);
  const ambientTemp = getPlayerAmbientTemp(game);
  const heatStress = getPlayerHeatThirstMultiplier(game);
  const chilled = isPlayerChilled(game);
  const clockTip = [
    formatTobDate(clk),
    `${clk.phaseLabel} · ${clk.moonName}`,
    `Turn ${game.turn}`,
    ambientTemp !== null ? `Open-sky ambient ${ambientTemp}°` : 'Underground: no sun, no stars.',
    heatStress > 1.01 ? `Heat stress: thirst x${heatStress.toFixed(2)}` : '',
    chilled ? 'Chilled: no passive healing until warmer or insulated.' : '',
  ]
    .filter(Boolean)
    .join('\n');
  const bodyTemp = p.temp ?? 25;
  const moveSpeed = getActorMoveSpeed(p);
  const openQuests = (game.quests || []).filter((q) => !q.completed).length;
  const buildPoints = (p.attributePoints ?? 0) + (p.skillPoints ?? 0) + (p.genotype === 'mutant' ? p.mutationPoints ?? 0 : 0);

  return (
    <div className="w-full h-full bg-[#061013] text-[#e4f1f3] font-mono flex flex-col overflow-hidden select-none relative">
      {/* =====================================================================
          TOP TELEMETRY RIBBON (26px vitals + 22px attributes, effects & panel keys)
         ===================================================================== */}
      <div className="shrink-0 bg-[#0a181d] border-b border-[#244e59] flex flex-col">
        {/* Row 1: vitals. Only the name and the zone may shrink; nothing else is ever pushed off. */}
        <div className="h-[26px] px-2 border-b border-[#16333b] flex items-center gap-3 text-[11px] leading-none whitespace-nowrap overflow-hidden">
          <div className="flex items-center gap-1.5 min-w-[60px] shrink">
            <span className="shrink-0" title={p.cybernetic ? 'True Kin' : 'Mutant Pilgrim'}>
              <PilgrimPortrait actor={p} size={18} />
            </span>
            <span
              className="font-bold text-[#fde047] truncate max-w-[130px] leading-[16px]"
              title={`${p.name}${game.playMode ? ` · ${PLAY_MODE_DEFS[game.playMode].name} mode` : ''}`}
            >
              {p.name}
            </span>
          </div>
          <div className="relative shrink-0 w-[132px] h-[16px] bg-[#1c1012] border border-[#2f5f6b] overflow-hidden" title={`HP ${p.hp} / ${p.maxHp}`}>
            <div
              className="h-full transition-all duration-100"
              style={{ width: `${hpPct}%`, background: hpPct > 50 ? '#15803d' : hpPct > 25 ? '#a16207' : '#b91c1c' }}
            />
            <div className="absolute inset-0 flex items-center justify-center font-bold text-[#f0fdf4] drop-shadow">
              HP {p.hp}/{p.maxHp}
            </div>
          </div>
          <div className="shrink-0 flex items-center gap-2">
            <Stat k="AV" tone="#5eead4" title="Armor Value">{av}</Stat>
            <Stat k="DV" tone="#4ade80" title="Dodge Value">{dv}</Stat>
            <Stat k="MA" tone="#c084fc" title="Mental Armor (4 + WIL mod + Esper/gear bonuses)">{ma}</Stat>
          </div>
          <div className="shrink-0 flex items-center gap-2">
            <Stat k="QN" tone="#fde047" title="Quickness (action speed)">
              {getActorEffectiveQuickness(p, { turn: game.turn, depth: game.depth })}
            </Stat>
            <Stat k="MS" tone={moveSpeed > 100 ? '#5eead4' : moveSpeed < 100 ? '#f87171' : '#38bdf8'} title="Move Speed (walking energy cost)">
              {moveSpeed}
            </Stat>
          </div>
          <div className="shrink-0 flex items-center gap-2">
            <Stat k="LV" title="Level">{p.level}</Stat>
            <Stat k="XP" tone="#d8f3dc" title="Experience to next level">
              {p.xp}/{p.level * 100}
            </Stat>
          </div>
          <span className="shrink-0 flex items-center gap-1 font-bold" title={`Body temperature ${bodyTemp}°C`}>
            <span className={bodyTemp >= 60 ? 'text-[#fb923c]' : bodyTemp <= 0 ? 'text-[#67e8f9]' : 'text-[#e4f1f3]'}>{bodyTemp}°C</span>
            {heatStress > 1.01 && (
              <span className="px-1 py-px border border-[#fb923c]/60 bg-[#fb923c]/15 text-[10px] text-[#fb923c]" title={`Hot air (${ambientTemp}°C), not your body: you thirst x${heatStress.toFixed(2)} until the day cools or you wear thermal gear.`}>
                THIRST x{heatStress.toFixed(1)}
              </span>
            )}
            {chilled && (
              <span className="px-1 py-px border border-[#67e8f9]/60 bg-[#67e8f9]/15 text-[10px] text-[#67e8f9]" title="Chilled: no passive healing until warmer or insulated.">
                COLD
              </span>
            )}
          </span>
          <span className="shrink-0 flex items-center gap-1 font-bold text-[#38bdf8]" title={`Water: ${p.waterDrams} drams (also your coin)`}>
            <Droplets className="w-3 h-3" /> {p.waterDrams}$ <span className={thirstColor}>{thirstLabel}</span>
          </span>
          <span className="shrink-0 font-bold" style={{ color: clk.color }} title={clockTip}>
            {clk.icon} {formatClockReadout(clk)}
          </span>
          <span
            className="flex-1 min-w-0 truncate text-right font-bold text-[#5eead4] leading-[16px]"
            title={game.viewMode === 'overworld' ? 'Overworld Salt Wastes (40×25)' : `${game.zoneName} · Depth ${game.depth}`}
          >
            {game.viewMode === 'overworld' ? 'Overworld Salt Wastes' : `${game.zoneName}${game.depth > 0 ? ` · D${game.depth}` : ''}`}
          </span>
          <button
            type="button"
            onClick={() => setShowPauseMenu((v) => !v)}
            title="System Menu & Audio (Esc)"
            className="shrink-0 h-[18px] px-1.5 bg-[#0e2228] hover:bg-[#173640] border border-[#2f6370] hover:border-[#5eead4] text-[10px] font-bold uppercase text-[#e4f1f3] flex items-center gap-1 cursor-pointer"
          >
            <Menu className="w-3 h-3" /> Menu
          </button>
        </div>

        {/* Row 2: attributes & load, status chips (overflow folds into +N), panel and action keys */}
        <div className="h-[22px] px-2 flex items-center gap-3 text-[10px] leading-none whitespace-nowrap overflow-hidden">
          <div className="shrink-0 flex items-center gap-2">
            {/* Effective values: worn gear and implants move these */}
            {([
              ['STR', p.attrs.str, getActorEffectiveStr(p)],
              ['AGI', p.attrs.agi, getActorEffectiveAgi(p)],
              ['TOU', p.attrs.tou, getActorEffectiveTou(p)],
              ['INT', p.attrs.int, getActorEffectiveInt(p)],
              ['WIL', p.attrs.wil, getActorEffectiveWil(p)],
              ['EGO', p.attrs.ego, getActorEffectiveEgo(p)],
            ] as const).map(([k, base, eff]) => (
              <Stat
                key={k}
                k={k}
                tone={eff > base ? '#e879f9' : eff < base ? '#f87171' : undefined}
                title={eff === base ? `Base ${k} ${base}` : `Base ${k} ${base} ${eff > base ? '+' : '-'} ${Math.abs(eff - base)} from gear & implants`}
              >
                {eff}
              </Stat>
            ))}
          </div>
          <div className="shrink-0 flex items-center gap-2">
            <Stat
              k="WT"
              tone={isOverburdened(p) ? '#f87171' : carryWt >= carryCap * 0.8 ? '#fde68a' : '#9ec2cb'}
              title={`Carry Weight: ${carryWt} / ${carryCap} lbs (water 0.25 lbs a dram, ammunition weighs nothing). Overburdened halves Move Speed and rules out Sprint, Charge and Juke.`}
            >
              {Math.round(carryWt)}/{carryCap}
            </Stat>
            <Stat k="BITS" tone="#c084fc" title="Tinkering bits">{p.bits ?? 0}</Stat>
            {getPsychicGlimmer(p) > 0 && (
              <Stat k="GLIM" tone="#e879f9" title="Psychic Glimmer: grows with your mental mutations & Ego. At 20 or more, hunters may come for you underground from level 6 on">
                {getPsychicGlimmer(p)}
              </Stat>
            )}
          </div>
          <div className="flex-1 min-w-0 h-[16px] flex">
            <EffectChips chips={effectChips} />
          </div>
          <div className="shrink-0 flex items-center gap-[3px]">
            <NavPill
              icon={<MapIcon className="w-3 h-3" />}
              k={game.viewMode === 'overworld' ? '⏎' : kc('m')}
              tone="#38bdf8"
              title={game.viewMode === 'overworld' ? 'Enter Zone (Enter)' : 'Overworld Map (M)'}
              onClick={() =>
                game.viewMode === 'overworld'
                  ? applyUpdate(performEnterHere)
                  : applyUpdate((prev) => performExitToOverworld(prev))
              }
            />
            <NavPill icon={<Shield className="w-3 h-3" />} k={kc('i')} tone="#fde68a" active={showInventory} title="Equipment, Limbs & Gear (I)" onClick={() => toggleCharTab('equipment', ['tinkering'])} />
            <NavPill icon={<Users className="w-3 h-3" />} k={kc('f')} tone="#fbbf24" active={showFactions} title="Faction Reputation (F)" onClick={() => toggleCharTab('reputation')} />
            <NavPill
              icon={<BookOpen className="w-3 h-3" />}
              k={kc('j')}
              tone="#c084fc"
              active={showJournal}
              badge={openQuests}
              title={`Quests & Journal (J)${openQuests > 0 ? ` · ${openQuests} open` : ''}`}
              onClick={() => toggleCharTab('quests', ['journal'])}
            />
            <NavPill
              icon={<Swords className="w-3 h-3" />}
              k={kc('k')}
              tone="#93c5fd"
              active={showSkills}
              badge={buildPoints}
              className={buildPoints > 0 && !showSkills ? '!bg-[#2a220a] !border-[#fde047]' : ''}
              title={`Attributes, Skills, Mutations & Stances (K)${buildPoints > 0 ? ` · ${buildPoints} points to spend` : ''}`}
              onClick={() => toggleCharTab('skills')}
            />
            <NavPill icon={<Flame className="w-3 h-3" />} k={kc('c')} tone="#fb923c" active={showCampfire} title="Campfire Cooking & Flasks (C)" onClick={() => setShowCampfire((v) => !v)} />
            {game.viewMode === 'local' && getCompanions(game).length > 0 && (
              <NavPill
                icon={<HeartHandshake className="w-3 h-3" />}
                k={kc("'")}
                tone="#38bdf8"
                active={showBand}
                badge={getCompanions(game).length}
                title={`Companions: health and gear (${kc("'")}) · ${kc(';')} follow, hold or stand down`}
                onClick={() => setShowBand((v) => !v)}
              />
            )}
            {isAdjacentToBecomingNook(game) && (
              <NavPill
                icon={<Cpu className="w-3 h-3" />}
                k={kc('n')}
                tone="#22d3ee"
                active={showNook}
                className="!border-[#22d3ee] animate-pulse"
                title="Open Becoming Nook (N)"
                onClick={() => setShowNook((v) => !v)}
              />
            )}
            <NavPill
              icon={<Eye className="w-3 h-3" />}
              k={kc('l')}
              tone="#5eead4"
              active={Boolean(lookCursor) && !targetPrompt}
              title="Look / Inspect (L)"
              onClick={() => {
                setTargetingAbility(null);
                setLookCursor((cur) => (cur ? null : { x: p.x, y: p.y }));
              }}
            />
            <NavPill icon={<Hand className="w-3 h-3" />} k={kc('g')} tone="#4ade80" title="Pick up loot, harvest or scoop liquid (G)" onClick={() => applyUpdate((prev) => performPickup(prev))} />
            <NavPill
              icon={<Compass className="w-3 h-3" />}
              k={kc('o')}
              tone="#a3e635"
              active={autoExploring}
              className={autoExploring ? 'animate-pulse' : ''}
              title="Auto-Explore (O)"
              onClick={() => setAutoExploring((v) => !v)}
            />
            <NavPill
              icon={<Hourglass className="w-3 h-3" />}
              k={kc('z')}
              tone="#9ab7be"
              title="Wait one hour (Z) · Shift: rest until dawn · Backquote: rest until healed"
              onClick={(e) => {
                if (game.viewMode !== 'local') return;
                const untilDawn = e.shiftKey;
                applyUpdate((prev) => performRest(prev, untilDawn ? { kind: 'phase', phase: 'dawn' } : { kind: 'turns', turns: TURNS_PER_HOUR }));
              }}
            />
            <NavPill icon={<ArrowUp className="w-3 h-3" />} k="<" tone="#fde047" title="Go up: walk to the stairs, then climb; on the surface, leave for the overworld (<)" onClick={() => takeStairs('up')} />
            <NavPill icon={<ArrowDown className="w-3 h-3" />} k=">" tone="#22d3ee" title="Go down: walk to known stairs, then descend (>)" onClick={() => takeStairs('down')} />
          </div>
        </div>
      </div>

      {/* =====================================================================
          MIDDLE STAGE: MAIN TILE CANVAS (LEFT) + MINIMAP/NEARBY/LOG (RIGHT)
         ===================================================================== */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Main Playfield Canvas */}
        <div className="flex-1 min-w-0 h-full bg-[#040a0c] relative overflow-hidden flex items-center justify-center border-r border-[#244e59]">
          <canvas
            ref={canvasRef}
            onClick={handleCanvasClick}
            onMouseMove={handleCanvasMouseMove}
            onMouseLeave={() => setHoverTile(null)}
            className="w-full h-full block cursor-crosshair"
          />
          <TobEffectsLayer game={game} camera={camera} motion={motionOn} redrawKey={viewportTick} />

          {/* Domination banner: always visible while piloting, so the player never forgets whose body this is */}
          {dominationStatus && !game.gameOver && (
            <div className="absolute top-2.5 left-2.5 z-10 w-[300px] bg-[#140a1c]/95 border border-[#e879f9] px-2.5 py-2 text-[11px] shadow-lg space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold uppercase tracking-wider text-[#f5d0fe] truncate" title={dominationStatus.hostName}>
                  Piloting: {dominationStatus.hostName}
                </span>
                <span className={`font-bold shrink-0 ${dominationStatus.turnsLeft <= 5 ? 'text-[#f87171]' : 'text-[#e879f9]'}`}>
                  {dominationStatus.turnsLeft}t
                </span>
              </div>
              <div>
                <div className="flex items-center justify-between text-[10px] text-[#c9a8d6]">
                  <span>Your body</span>
                  <span>
                    HP <strong className="text-white">{dominationStatus.bodyHp}/{dominationStatus.bodyMaxHp}</strong>
                  </span>
                </div>
                <div className="w-full h-1.5 mt-0.5 bg-[#1b0c1e] border border-[#4a2757]">
                  <div
                    className="h-full bg-[#e879f9]"
                    style={{ width: `${Math.max(0, Math.min(100, Math.round((dominationStatus.bodyHp / Math.max(1, dominationStatus.bodyMaxHp)) * 100)))}%` }}
                  />
                </div>
                <div className="text-[10px] text-[#a98ab5] mt-0.5">
                  {dominationStatus.painLeft} more damage to it breaks the tether
                </div>
              </div>
              <button
                type="button"
                onClick={() => applyUpdate((prev) => performReleaseDomination(prev))}
                className="w-full py-1 bg-[#2b1240] hover:bg-[#3f1b5e] border border-[#e879f9] text-[10px] font-bold uppercase text-[#fae8ff] cursor-pointer"
              >
                Return to your body [R]
              </button>
            </div>
          )}

          {/* Floating Qud Inspect Card (Hover or Look) */}
          {inspectCardData && !game.gameOver && !showInventory && !showFactions && !showJournal && !showSkills && !showLog && !showCampfire && !showNook && !showBand && !tradeNpc && !talkNpc && !openBox && (
            <div
              data-testid="tob-inspect-card"
              className={`pointer-events-none absolute z-10 w-[264px] overflow-hidden bg-[#061216]/95 border border-[#2d6270] p-2.5 text-[11px] shadow-lg space-y-1.5 ${
                inspectCardSide === 'left' ? 'left-2.5' : 'right-2.5'
              } ${
                // The domination banner owns the top-left corner while piloting.
                inspectCardSide === 'left' && dominationStatus ? 'top-[136px] max-h-[calc(100%-146px)]' : 'top-2.5 max-h-[calc(100%-20px)]'
              }`}
            >
              <div className="flex items-center justify-between border-b border-[#183842] pb-1">
                <span className="font-bold tracking-wider text-[#5eead4] uppercase">
                  {inspectCardData.actor
                    ? inspectCardData.actor.name
                    : inspectCardData.items[0]
                      ? inspectCardData.items[0].unidentified
                        ? inspectCardData.items[0].unidentifiedName || 'Strange Artifact'
                        : inspectCardData.items[0].name
                      : inspectCardData.tile.isBecomingNook
                        ? 'Becoming Nook'
                      : inspectCardData.tile.kind === 'shrine'
                        ? 'Sultan Shrine'
                      : inspectCardData.tile.kind === 'furniture'
                        ? describeTile(game, inspectCardData.x, inspectCardData.y).split(' — ')[0]
                      : inspectCardData.tile.kind === 'vault_door'
                        ? `Chrome Vault Door (${inspectCardData.tile.wallHp ?? 28}/${inspectCardData.tile.maxWallHp ?? 28})`
                      : inspectCardData.tile.kind === 'door'
                        ? 'Stone Doorway'
                      : inspectCardData.tile.kind === 'wall'
                        ? `${(inspectCardData.tile.material ?? 'stone').toUpperCase()} Wall (${inspectCardData.tile.wallHp ?? 24}/${inspectCardData.tile.maxWallHp ?? 24})`
                      : isOpenDoorway(inspectCardData.tile)
                        ? 'Open Doorway'
                      : (inspectCardData.tile.iceTurns ?? 0) > 0
                        ? `Frozen Ice (${inspectCardData.tile.iceTurns}t)`
                      : inspectCardData.tile.liquid
                        ? inspectCardData.tile.liquid.kind === 'brackish_water'
                          ? bearsSeal(game)
                            ? 'Brackish Water — runs fresh as you draw it'
                            : p.mutations.includes('brine_gills')
                            ? 'Brackish Water — your gills can drink it'
                            : 'Brackish Water — undrinkable'
                          : LIQUID_DEFS[inspectCardData.tile.liquid.kind]?.label ?? 'Pool'
                        : (({
                            floor: 'Ground',
                            rubble: 'Rubble',
                            pillar: 'Pillar',
                            stairs_down: 'Way Down',
                            stairs_up: game.depth === 0 ? 'Surface Ridge' : 'Way Up',
                          } as Record<string, string>)[inspectCardData.tile.kind] ?? 'Ground')}
                </span>
                <span className="text-[10px] text-[#7fa4ad]">
                  {inspectCardData.x},{inspectCardData.y}
                </span>
              </div>

              {inspectCardData.actor && (() => {
                const a = inspectCardData.actor;
                const hostile = !a.isFollower && isHostileToPlayer(game, a);
                const calmMerchant = !!a.isMerchant && !hostile;
                const threat = getThreatRating(game, a);
                const hpPct = Math.max(0, Math.min(100, Math.round((a.hp / Math.max(1, a.maxHp)) * 100)));
                // Phase 22: a Qud-style dossier. Attitude is what they will do to you; the role says why.
                const rep = a.faction === 'player' ? 0 : game.factionRep[a.faction] ?? 0;
                const attitude = hostile ? 'Hostile' : a.isFollower || rep >= 50 ? 'Friendly' : 'Neutral';
                const attitudeColor = hostile ? '#f87171' : attitude === 'Friendly' ? '#38bdf8' : '#fde047';
                const role = a.isDormantBody
                  ? 'your empty body'
                  : a.isFollower && a.beguiled
                    ? 'thrall'
                    : a.isFollower
                      ? 'companion'
                      : calmMerchant
                        ? 'water-keeper'
                        : hostile && a.provoked
                          ? 'provoked'
                          : a.isBoss
                            ? 'boss'
                            : a.isLegendary
                              ? 'legendary'
                              : '';
                const factionName = a.faction === 'player' ? 'Your retinue' : getFactionDisplayName(a.faction, game.sultans);
                const swings = getActorWeapons(a).slice(0, 2).map((w) => `${w.name} ${formatDice(w)}`);
                const worn = a.bodyParts
                  .filter((bp) => !bp.severed && bp.equipped && bp.equipped.kind !== 'weapon' && !bp.grantedByCyberneticId)
                  .map((bp) => `${bp.equipped!.name}${bp.equipped!.rusted ? ' (rusted)' : ''}`);
                const wornText = worn.length > 3 ? `${worn.slice(0, 3).join(', ')} +${worn.length - 3}` : worn.join(', ');
                const mutations = (a.mutations ?? []).map((m) => MUTATION_DEFS[m]?.name ?? m);
                const implants = Array.from(new Set([...(a.installedCybernetics ?? []), ...(a.cybernetic ? [a.cybernetic] : [])])).map(
                  (c) => CYBERNETIC_DEFS[c]?.name ?? c
                );
                const severed = a.bodyParts.filter((bp) => bp.severed).map((bp) => bp.label);
                const featureRow = (label: string, text: string, color: string) =>
                  text ? (
                    <div className="text-[10px] leading-snug">
                      <span className="text-[#5e8a94] uppercase tracking-wide">{label} </span>
                      <span style={{ color }}>{text}</span>
                    </div>
                  ) : null;
                return (
                  <div className="space-y-1">
                    <div className="flex items-start gap-2">
                      <div className="bg-[#040b0e] border border-[#1f444f] p-1 shrink-0" data-testid="tob-inspect-portrait">
                        <ActorPortrait actor={a} size={56} />
                      </div>
                      <div className="flex-1 min-w-0 space-y-0.5 text-[10px]">
                        <div className="flex items-baseline justify-between gap-1">
                          <span className="font-bold uppercase" style={{ color: attitudeColor }}>
                            {attitude}
                          </span>
                          {role && <span className="text-[#9ec2cb] italic">{role}</span>}
                        </div>
                        <div className="text-[#cbd5e1] leading-tight">{factionName}</div>
                        {threat && (
                          <div className="flex items-baseline justify-between gap-1">
                            <span className="text-[#5e8a94] uppercase tracking-wide">Difficulty</span>
                            <strong className="uppercase" style={{ color: threat.color }}>
                              {threat.label}
                            </strong>
                          </div>
                        )}
                        <div className="flex items-baseline justify-between gap-1 text-[#9ec2cb]">
                          <span>Lv {a.level}</span>
                          <span>
                            HP <strong className="text-white">{a.hp}/{a.maxHp}</strong>
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="w-full h-1.5 bg-[#1b0c0e] border border-[#2c4e57]">
                      <div
                        className="h-full"
                        style={{
                          width: `${hpPct}%`,
                          backgroundColor: a.isFollower || calmMerchant ? '#38bdf8' : hpPct > 40 ? '#f59e0b' : '#ef4444',
                        }}
                      />
                    </div>
                    <div className="flex items-center gap-2.5 text-[10px] text-[#92b8c2]">
                      <span>AV <strong className="text-[#5eead4]">{getActorAV(a)}</strong></span>
                      <span>DV <strong className="text-[#4ade80]">{getActorDV(a)}</strong></span>
                      <span>MA <strong className="text-[#c084fc]">{getMentalArmor(a)}</strong></span>
                      <span className="ml-auto">T <strong className="text-[#e4f1f3]">{a.temp ?? 25}°</strong></span>
                    </div>
                    <div className="space-y-0.5 border-t border-[#183942] pt-1">
                      {featureRow('Wields', swings.join(' · ') || a.naturalWeapon.name, '#e4f1f3')}
                      {(a.rangedRange ?? 0) > 0 && featureRow('Shoots', `${a.bolt?.name ?? 'bolts'} to ${a.rangedRange} tiles`, '#fdba74')}
                      {featureRow('Wears', wornText, '#cbd5e1')}
                      {featureRow('Mutations', mutations.join(', '), '#e879f9')}
                      {featureRow('Implants', implants.join(', '), '#67e8f9')}
                      {featureRow('Severed', severed.join(', '), '#fca5a5')}
                      {(() => {
                        // Quirk batch 6: what they are about, and the odds of a lift, all render-safe.
                        const about = a.asleep
                          ? 'Asleep'
                          : isAtWork(game, a)
                            ? 'At work, head down'
                            : hostile && !a.isBoss
                              ? a.aiState === 'hunting' || a.hp < a.maxHp ? 'Has seen you' : 'Has not noticed you'
                              : getRoutineOf(game, a) === 'sleep'
                                ? 'Bound for bed'
                                : '';
                        const lift = getLiftRefusal(game, a) ? '' : `lift ${Math.round(getLiftOdds(game, a) * 100)}% [${kc('=')}]`;
                        return featureRow('Aware', [about, lift].filter(Boolean).join(' · '), '#a5f3fc');
                      })()}
                    </div>
                    <div className="text-[10px] italic text-[#9ec2cb] border-t border-[#183942] pt-1.5 mt-1 leading-snug">
                      {getCreatureLore(a.name, a.faction, a.isMerchant)}
                    </div>
                    {a.isFollower && a.aiRole !== 'decoy' && (
                      <div className="text-[10px] text-[#38bdf8]">[{kc("'")}] health and gear · [{kc(';')}] follow / hold / stand down</div>
                    )}
                    {(Boolean(a.windup) || (a.burnTurns ?? 0) > 0 || (a.freezeTurns ?? 0) > 0 || (a.stunTurns ?? 0) > 0 || (a.cleavePenalty ?? 0) > 0 || (a.poisonTurns ?? 0) > 0 || a.bleedTurns > 0 || (a.sprintTurns ?? 0) > 0 || (a.forceBubbleTurns ?? 0) > 0 || (a.phaseTurns ?? 0) > 0 || (a.maPenalty ?? 0) > 0) && (
                      <div className="flex flex-wrap gap-1">
                        {(a.burnTurns ?? 0) > 0 && <span className="px-1 bg-[#3b150c] text-[#fed7aa] text-[9px]">BURN {a.burnTurns}t</span>}
                        {(a.freezeTurns ?? 0) > 0 && <span className="px-1 bg-[#0c2c38] text-[#cffafe] text-[9px]">FROZEN {a.freezeTurns}t</span>}
                        {a.windup && (() => { const left = Math.max(1, getStrikeTurn(a.windup) - game.turn + 1); return <span className="px-1 bg-[#3b0d0d] text-[#fde047] text-[9px] font-bold">{left > 1 ? `STRIKES IN ${left} MOVES: STEP AWAY` : 'WINDING UP: STEP AWAY'}</span>; })()}
                        {(a.stunTurns ?? 0) > 0 && <span className="px-1 bg-[#362c0b] text-[#fde047] text-[9px]">STUN {a.stunTurns}t</span>}
                        {(a.cleavePenalty ?? 0) > 0 && <span className="px-1 bg-[#3b190c] text-[#fdba74] text-[9px]">-{a.cleavePenalty} AV</span>}
                        {(a.poisonTurns ?? 0) > 0 && <span className="px-1 bg-[#1b2e0f] text-[#d9f99d] text-[9px]">POISON {a.poisonTurns}t</span>}
                        {a.bleedTurns > 0 && <span className="px-1 bg-[#3b1116] text-[#fecaca] text-[9px]">BLEED {a.bleedTurns}t</span>}
                        {(a.sprintTurns ?? 0) > 0 && <span className="px-1 bg-[#0f2a1a] text-[#86efac] text-[9px]">SPRINT {a.sprintTurns}t</span>}
                        {(a.forceBubbleTurns ?? 0) > 0 && <span className="px-1 bg-[#0c2238] text-[#93c5fd] text-[9px]">BUBBLE {a.forceBubbleTurns}t</span>}
                        {(a.phaseTurns ?? 0) > 0 && <span className="px-1 bg-[#26113a] text-[#e9d5ff] text-[9px]">PHASED {a.phaseTurns}t</span>}
                        {(a.maPenalty ?? 0) > 0 && <span className="px-1 bg-[#2a1033] text-[#f0abfc] text-[9px]">-{a.maPenalty} MA</span>}
                      </div>
                    )}
                  </div>
                );
              })()}

              {inspectCardData.items.length > 0 && (
                <div className="space-y-1 border-t border-[#16313a] pt-1">
                  {inspectCardData.items.slice(0, 2).map((it) => (
                    <div key={it.id} className="text-[10px]">
                      <div className="font-bold" style={{ color: it.unidentified ? '#e879f9' : it.color }}>
                        {it.unidentified ? `? ${it.unidentifiedName || 'Artifact'}` : it.name}{' '}
                        <span className="text-[#38bdf8]">({it.valueDrams}$)</span>
                      </div>
                      {!it.unidentified && renderGearComparison(it, p)}
                      {!it.unidentified && (() => {
                        const prov = getItemProvenance(it, game.sultans);
                        return (
                          <div className="text-[9px] text-[#7ca6b2] leading-snug mt-0.5 space-y-0.5 border-t border-[#143038] pt-0.5">
                            <div className="text-[#94a3b8] uppercase tracking-wide">{prov.material} · {prov.era}</div>
                            <div className="italic">{it.bookExcerpt || getItemLore(it.name, itemBlurb(it))}</div>
                            <div className="text-[#cbd5e1]">{prov.makersMark}</div>
                          </div>
                        );
                      })()}
                    </div>
                  ))}
                </div>
              )}

              {!inspectCardData.actor && inspectCardData.items.length === 0 && (
                <div className="text-[10px] italic text-[#9ec2cb] leading-snug">
                  {terrainLoreAt(inspectCardData.x, inspectCardData.y)}
                </div>
              )}

              {inspectCardData.tile.isBecomingNook && (
                <div className="text-[10px] text-[#67e8f9]">
                  <strong>BECOMING NOOK:</strong> Chrome surgical pod for True Kin cybernetics. Stand adjacent &amp; press <strong>[N]</strong>.
                </div>
              )}

              {inspectCardData.tile.kind === 'shrine' && (() => {
                const s = game.sultans?.[inspectCardData.tile.shrineSultanIdx ?? 0];
                return s ? (
                  <div className="text-[10px] text-[#fde68a]">
                    Shrine of <strong>{s.name} {s.epithet}</strong> ({s.era}).{' '}
                    {inspectCardData.tile.shrineInspected ? 'Read.' : 'Bump to inspect.'}
                  </div>
                ) : null;
              })()}

              {(() => {
                const vortexHere = (game.vortices || []).find(
                  (v) => v.x === inspectCardData.x && v.y === inspectCardData.y
                );
                const hasHaz =
                  (inspectCardData.tile.fireTurns ?? 0) > 0 ||
                  (inspectCardData.tile.steamTurns ?? 0) > 0 ||
                  (inspectCardData.tile.mistTurns ?? 0) > 0 ||
                  (inspectCardData.tile.normalityTurns ?? 0) > 0 ||
                  (inspectCardData.tile.forceWallTurns ?? 0) > 0 ||
                  (inspectCardData.tile.gasTurns ?? 0) > 0 ||
                  Boolean(inspectCardData.tile.liquid) ||
                  Boolean(vortexHere);
                if (!hasHaz) return null;
                return (
                  <div className="flex flex-wrap gap-1.5 text-[10px]">
                    {(inspectCardData.tile.fireTurns ?? 0) > 0 && (
                      <span className="text-[#fb923c] font-bold">BURNING ({inspectCardData.tile.fireTurns}t)</span>
                    )}
                    {(inspectCardData.tile.steamTurns ?? 0) > 0 && (
                      <span className="text-[#e2e8f0] font-bold">STEAM ({inspectCardData.tile.steamTurns}t)</span>
                    )}
                    {(inspectCardData.tile.mistTurns ?? 0) > 0 && (
                      <span className="text-[#fb923c] font-bold">RUST MIST ({inspectCardData.tile.mistTurns}t)</span>
                    )}
                    {(inspectCardData.tile.normalityTurns ?? 0) > 0 && (
                      <span className="text-[#cbd5e1] font-bold">NORMALITY ({inspectCardData.tile.normalityTurns}t)</span>
                    )}
                    {(inspectCardData.tile.forceWallTurns ?? 0) > 0 && (
                      <span className="text-[#22d3ee] font-bold">FORCE WALL ({inspectCardData.tile.forceWallTurns}t)</span>
                    )}
                    {(inspectCardData.tile.gasTurns ?? 0) > 0 && (
                      <span className="text-[#a3e635] font-bold">CORROSIVE GAS ({inspectCardData.tile.gasTurns}t)</span>
                    )}
                    {vortexHere && (
                      <span className="text-[#e879f9] font-bold">VORTEX (-D{vortexHere.targetDepth}, {vortexHere.turnsLeft}t)</span>
                    )}
                    {inspectCardData.tile.liquid && (() => {
                      const lq = inspectCardData.tile.liquid;
                      const def = LIQUID_DEFS[lq.kind];
                      const verdict =
                        lq.kind === 'brackish_water'
                          ? bearsSeal(game)
                            ? 'fresh once drawn'
                            : p.mutations.includes('brine_gills')
                            ? 'drinkable with gills'
                            : 'undrinkable'
                          : lq.kind === 'water'
                            ? inspectCardData.tile.civicWater
                              ? 'town water'
                              : 'fresh, drinkable'
                            : 'not water';
                      return (
                        <span className="uppercase" style={{ color: LIQUID_COLORS[lq.kind] }}>
                          {def?.label ?? lq.kind} · {lq.drams} dr ·{' '}
                          <strong className={lq.kind === 'brackish_water' ? 'text-[#fca5a5]' : lq.kind === 'water' ? 'text-[#86efac]' : ''}>
                            {verdict}
                          </strong>
                        </span>
                      );
                    })()}
                  </div>
                );
              })()}
            </div>
          )}

          {/* System / Pause Menu Modal */}
          {showPauseMenu && !game.gameOver && (
            <div
              className="absolute inset-0 bg-black/80 flex items-center justify-center z-30 p-6"
              onClick={() => setShowPauseMenu(false)}
            >
              <div
                className="w-[420px] bg-[#08151a] border-2 border-[#2f6370] p-5 flex flex-col gap-4 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between border-b border-[#1d404a] pb-2.5">
                  <span className="text-base font-bold tracking-[0.16em] text-[#fde047]">
                    SYSTEM MENU
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowPauseMenu(false)}
                    className="text-xs font-bold text-[#9ab7be] hover:text-white cursor-pointer"
                  >
                    [ESC]
                  </button>
                </div>

                {cloudEnabled && (
                  <div className="bg-[#061013] border border-[#1d3f49] p-3 space-y-2">
                    <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.14em] text-[#7fa4ad] font-bold">
                      <span>CLOUD SYNC (SUPABASE)</span>
                      <span className="text-[10px] font-normal text-[#5eead4]">IDB + CLOUD</span>
                    </div>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={cloudHandle}
                        onChange={(e) => setCloudHandle(e.target.value)}
                        placeholder="handle (e.g. ken-tob)"
                        className="flex-1 px-2 py-1 text-xs bg-[#030a0c] border border-[#244e59] text-[#d7eef2] focus:outline-none focus:border-[#5eead4]"
                      />
                      <button
                        type="button"
                        disabled={cloudBusy}
                        onClick={handleCloudPush}
                        className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider bg-[#0d2a2e] hover:bg-[#134046] border border-[#2f6370] text-[#5eead4] disabled:opacity-50 cursor-pointer"
                      >
                        Push
                      </button>
                      <button
                        type="button"
                        disabled={cloudBusy}
                        onClick={handleCloudPull}
                        className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider bg-[#152414] hover:bg-[#1e381c] border border-[#2f6340] text-[#86efac] disabled:opacity-50 cursor-pointer"
                      >
                        Pull
                      </button>
                    </div>
                    {cloudStatus && (
                      <div className="text-[11px] text-[#9ec2cb] truncate">{cloudStatus}</div>
                    )}
                  </div>
                )}

                <div className="bg-[#061013] border border-[#1d3f49] p-3 space-y-2.5">
                  <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-[#7fa4ad] font-bold">
                    <Volume2 className="w-3.5 h-3.5 text-[#5eead4]" /> Sound and Motion
                  </div>
                  <label className="flex items-center justify-between gap-3 text-xs text-[#e4f1f3]">
                    <span className="w-24">Music ({Math.round(bgmVol * 100)}%)</span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={bgmVol}
                      onChange={(e) => updateBgmVol(Number(e.target.value))}
                      className="flex-1 accent-[#5eead4] cursor-pointer"
                    />
                  </label>
                  <label className="flex items-center justify-between gap-3 text-xs text-[#e4f1f3]">
                    <span className="w-24">SFX ({Math.round(sfxVol * 100)}%)</span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={sfxVol}
                      onChange={(e) => updateSfxVol(Number(e.target.value))}
                      className="flex-1 accent-[#fde047] cursor-pointer"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={toggleMotion}
                    aria-pressed={motionOn}
                    className="w-full flex items-center justify-between text-xs text-[#e4f1f3] cursor-pointer"
                  >
                    <span>Map animation (shots, hits, fire and water)</span>
                    <strong className={motionOn ? 'text-[#5eead4]' : 'text-[#7fa4ad]'}>{motionOn ? 'ON' : 'OFF'}</strong>
                  </button>
                </div>

                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => setShowPauseMenu(false)}
                    className="w-full py-2.5 bg-[#0f2e22] hover:bg-[#174533] border border-[#4ade80] text-xs font-bold uppercase tracking-[0.16em] text-[#bbf7d0] cursor-pointer"
                  >
                    Resume Pilgrimage
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowControlsGuide(true)}
                    className="w-full py-2.5 bg-[#122029] hover:bg-[#1b313f] border border-[#5eead4] text-xs font-bold uppercase tracking-[0.16em] text-[#ccfbf1] cursor-pointer"
                  >
                    Controls & Keybinds Guide [?]
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      saveTobGame(game);
                      setSaveMeta(getTobSaveMeta());
                      setShowPauseMenu(false);
                      setPhase('TITLE');
                    }}
                    className="w-full py-2.5 bg-[#0e2228] hover:bg-[#173640] border border-[#38bdf8] text-xs font-bold uppercase tracking-[0.16em] text-[#e0f2fe] cursor-pointer"
                  >
                    Save & Caverns Main Menu
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      saveTobGame(game);
                      onExit();
                    }}
                    className="w-full py-2.5 bg-[#1b1216] hover:bg-[#331a22] border border-[#6b3c46] text-xs font-bold uppercase tracking-[0.16em] text-[#f8d7dc] flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" /> Save & Exit to Splash
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* First-run tips: shown once per device, on the first turn of a new pilgrim */}
          {showFirstTips && !game.gameOver && (
            <div className="absolute inset-0 bg-black/70 flex items-center justify-center z-40 p-4" onClick={dismissFirstTips}>
              <div
                className="w-full max-w-[520px] max-h-full flex flex-col bg-[#08151a] border border-[#2f6370] shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="px-3 py-1.5 border-b border-[#1f444f] flex items-center justify-between shrink-0">
                  <span className="text-xs font-bold tracking-[0.14em] text-[#fde047]">FIRST STEPS IN TOB</span>
                  <button
                    type="button"
                    onClick={dismissFirstTips}
                    className="px-2 py-0.5 bg-[#0a171c] hover:bg-[#13303a] border border-[#2f6370] text-[10px] font-bold text-[#9ab7be] hover:text-white cursor-pointer"
                  >
                    [ESC]
                  </button>
                </div>
                <div className="px-3 py-2.5 space-y-2 text-[11px] leading-snug text-[#d7eef2] overflow-y-auto">
                  {([
                    ['WASD', 'Walk, or click a tile to walk there. Bump people to talk and trade; bump enemies to strike.'],
                    ['J', 'Open your journal. Someone in town has work for you, and it names them. It also lists your road kit: what to own before a long road, and who here sells it.'],
                    ['M', 'Leave for the overworld from any surface zone, then press Enter to explore where you stand.'],
                    ['O', 'Auto-explore. It gathers what nobody owns, searches chests, and halts when danger appears. > walks you to stairs you have seen.'],
                    ['`', 'Rest until healed. Backspace lists every place you know and walks you there.'],
                    ['L', 'Look before you fight. Every creature shows a threat rating against you as you stand. From the worst, walk away: break its line of sight, and it only goes to where it last saw you.'],
                    ['X', 'Fire a missile weapon. Slugs pierce shells that turn a blade, so save them for armoured foes.'],
                  ] as const).map(([k, text]) => (
                    <div key={k} className="flex gap-2.5">
                      <span className="w-10 shrink-0 text-right font-bold text-[#fde047]">{k}</span>
                      <span>{text}</span>
                    </div>
                  ))}
                  <div className="border-t border-[#1f444f] pt-2 text-[#9ec2cb]">
                    Water is both your drink and your coin. Dunes and river banks are the gentlest ground;
                    kiln ruins, mountains and fungal marshes kill the unready. Cross sands by day, along their edges.
                  </div>
                </div>
                <div className="px-3 py-1 border-t border-[#1f444f] bg-[#061115] text-[10px] text-[#6e929c] flex items-center justify-between shrink-0">
                  <span>[?] All controls</span>
                  <span>[ENTER] Begin · [ESC] Close</span>
                </div>
              </div>
            </div>
          )}

          {/* Destinations: walk or travel to a known place */}
          {showDestinations && !game.gameOver && (() => {
            const targets = getTravelTargets(game);
            return (
              <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-20 p-3" onClick={() => setShowDestinations(false)}>
                <div
                  className="w-full max-w-[460px] max-h-[520px] bg-[#08151a] border border-[#5eead4]/70 flex flex-col font-mono"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center justify-between px-3 py-1.5 border-b border-[#1f444f] shrink-0">
                    <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#99f6e4]">Go to</span>
                    <button
                      type="button"
                      onClick={() => setShowDestinations(false)}
                      className="px-2 py-0.5 bg-[#0a171c] hover:bg-[#13303a] border border-[#2f6370] text-[10px] font-bold text-[#9ab7be] hover:text-white cursor-pointer"
                    >
                      [ESC]
                    </button>
                  </div>
                  <div className="flex-1 min-h-0 overflow-y-auto p-2 space-y-0.5 text-[11px]">
                    {targets.length === 0 && (
                      <div className="p-1 italic text-[#7fa4ad]">You know of nowhere to go yet. Explore a little first.</div>
                    )}
                    {targets.map((t, n) => (
                      <button
                        key={t.key}
                        type="button"
                        onClick={() => {
                          setShowDestinations(false);
                          travelTo(t.x, t.y);
                        }}
                        className="w-full flex items-center gap-2 px-2 py-1 text-left border border-transparent hover:border-[#2f6370] hover:bg-[#13303a] cursor-pointer"
                      >
                        <span className="w-3 text-[#fde047] font-bold">{n < 9 ? n + 1 : ''}</span>
                        <span className="text-[#e4f1f3] flex-1 min-w-0 truncate">{t.label}</span>
                        <span className="text-[#7fa4ad] shrink-0">{t.note}</span>
                        <span className="w-8 text-right text-[#5eead4] shrink-0">{t.dist}</span>
                      </button>
                    ))}
                  </div>
                  <div className="px-3 py-1 border-t border-[#1f444f] bg-[#061115] text-[10px] text-[#6e929c] flex justify-between shrink-0">
                    <span>[1-9] or click to set off</span>
                    <span>Any key stops you on the way</span>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Remap Keys */}
          {showRemap && (
            <div className="absolute inset-0 bg-black/85 flex items-center justify-center z-50 p-3" onClick={() => setShowRemap(false)}>
              <div
                className="w-full max-w-[680px] max-h-[560px] bg-[#08151a] border border-[#fde047]/70 flex flex-col font-mono"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between px-3 py-1.5 border-b border-[#1f444f] shrink-0">
                  <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#fde047]">Remap keys</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setBindingAction(null);
                        saveKeymap({});
                      }}
                      className="px-2 py-0.5 bg-[#0a171c] hover:bg-[#13303a] border border-[#2f6370] text-[10px] font-bold text-[#9ab7be] hover:text-white cursor-pointer"
                    >
                      Restore defaults
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowRemap(false)}
                      className="px-2 py-0.5 bg-[#0a171c] hover:bg-[#13303a] border border-[#2f6370] text-[10px] font-bold text-[#9ab7be] hover:text-white cursor-pointer"
                    >
                      [ESC]
                    </button>
                  </div>
                </div>
                <div className="flex-1 min-h-0 overflow-y-auto p-3 grid grid-cols-2 gap-1 content-start text-[11px]">
                  {REMAPPABLE_KEYS.map(({ key, label }) => {
                    const waiting = bindingAction === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setBindingAction(waiting ? null : key)}
                        className={`flex items-center justify-between gap-2 px-2 py-1 border cursor-pointer ${
                          waiting ? 'bg-[#2a220a] border-[#fde047]' : 'bg-[#0a181e] border-[#1f444f] hover:border-[#5eead4]'
                        }`}
                      >
                        <span className="text-[#d7eef2]">{label}</span>
                        <span className={`font-bold ${keymap[keyForAction(keymap, key)] ? 'text-[#5eead4]' : 'text-[#fde047]'}`}>
                          {waiting ? 'press a key' : kc(key)}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="px-3 py-1 border-t border-[#1f444f] bg-[#061115] text-[10px] text-[#6e929c] shrink-0">
                  Taking a key already in use swaps the two. Shift commands move with their letter. The pack and trade windows keep their own keys.
                </div>
              </div>
            </div>
          )}

          {/* Controls & Keybinds Guide Modal */}
          {showControlsGuide && (
            <div
              className="absolute inset-0 bg-black/85 flex items-center justify-center z-40 p-4"
              onClick={() => setShowControlsGuide(false)}
            >
              <div
                className="w-full max-w-[740px] max-h-[88vh] overflow-y-auto bg-[#071318] border-2 border-[#5eead4] p-5 flex flex-col gap-4 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between border-b border-[#1d404a] pb-2.5">
                  <div>
                    <div className="text-sm font-bold tracking-[0.16em] text-[#fde047]">
                      PILGRIM FIELD MANUAL // CONTROLS
                    </div>
                    <div className="text-[11px] text-[#7fa4ad]">
                      {Object.keys(keymap).length > 0
                        ? 'Default keys are shown below. Your own are under Remap Keys.'
                        : 'Press [?] anytime in play to toggle this reference'}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setBindingAction(null);
                        setShowRemap(true);
                      }}
                      className="px-2 py-1 text-xs font-bold text-[#fde047] hover:text-white border border-[#244e59] hover:border-[#5eead4] cursor-pointer"
                    >
                      REMAP KEYS
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowControlsGuide(false)}
                      className="px-2 py-1 text-xs font-bold text-[#9ab7be] hover:text-white border border-[#244e59] hover:border-[#5eead4] cursor-pointer"
                    >
                      CLOSE [ESC]
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="bg-[#050e11] border border-[#1d3f49] p-3 space-y-1.5">
                    <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#5eead4] border-b border-[#15313a] pb-1">
                      Movement & Exploration
                    </div>
                    <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">WASD / Arrows / Num 1-9</span><span className="text-[#d7eef2] text-right">Move / Bump-Attack</span></div>
                    <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">Click</span><span className="text-[#d7eef2] text-right">Walk or Travel There / Hit Adjacent Foe</span></div>
                    <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">Backspace</span><span className="text-[#d7eef2] text-right">Go To: Pick a Known Place</span></div>
                    <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">Y / U / B / N</span><span className="text-[#d7eef2] text-right">Diagonal Steps ↖ ↗ ↙ ↘</span></div>
                    <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">. / Space / Num 5</span><span className="text-[#d7eef2] text-right">Wait 1 Turn</span></div>
                    <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">O</span><span className="text-[#d7eef2] text-right">Auto-Explore, Gather Loot, Search Chests</span></div>
                    <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">G / ,</span><span className="text-[#d7eef2] text-right">Pick Up / Harvest Underfoot</span></div>
                    <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">H</span><span className="text-[#d7eef2] text-right">Shut an Open Door Beside You</span></div>
                    <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">&gt; / &lt;</span><span className="text-[#d7eef2] text-right">Walk to Known Stairs, Then Take Them</span></div>
                    <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">M</span><span className="text-[#d7eef2] text-right">Exit to Overworld</span></div>
                    <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">L</span><span className="text-[#d7eef2] text-right">Look Cursor (Enter confirms)</span></div>
                  </div>

                  <div className="bg-[#050e11] border border-[#1d3f49] p-3 space-y-1.5">
                    <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#f472b6] border-b border-[#15313a] pb-1">
                      Tactical Combat & Verbs
                    </div>
                    <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">Tab</span><span className="text-[#d7eef2] text-right">Lock Target (Companions Attack It)</span></div>
                    <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">; / '</span><span className="text-[#d7eef2] text-right">Companions: Hold or Follow / Health &amp; Gear</span></div>
                    <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">X / Shift+X</span><span className="text-[#d7eef2] text-right">Fire at Lock / Manual Aim</span></div>
                    <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">T</span><span className="text-[#d7eef2] text-right">Throw Grenade</span></div>
                    <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">Shift+A / Ctrl+A</span><span className="text-[#d7eef2] text-right">Attack Nearest / Auto-Attack</span></div>
                    <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">Ctrl + Dir / -</span><span className="text-[#d7eef2] text-right">Dig a wall / Force-Attack</span></div>
                    <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">Shift+C / J / D</span><span className="text-[#d7eef2] text-right">Charge / Juke / Disarm</span></div>
                    <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">P / V</span><span className="text-[#d7eef2] text-right">Sprint (+100 MS) / Blade Stance</span></div>
                    <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">1–9</span><span className="text-[#d7eef2] text-right">Active Mutations / Abilities</span></div>
                    <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">R</span><span className="text-[#d7eef2] text-right">Return to Own Body (Dominating)</span></div>
                  </div>

                  <div className="bg-[#050e11] border border-[#1d3f49] p-3 space-y-1.5">
                    <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#38bdf8] border-b border-[#15313a] pb-1">
                      Character, Gear & World
                    </div>
                    <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">I</span><span className="text-[#d7eef2] text-right">Inventory, Anatomy & Tinker</span></div>
                    <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">K</span><span className="text-[#d7eef2] text-right">Skills & Weapon Trees</span></div>
                    <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">C</span><span className="text-[#d7eef2] text-right">Campfire & Cooking</span></div>
                    <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">Z / Shift+Z</span><span className="text-[#d7eef2] text-right">Wait 1 Hour / Rest Until Dawn</span></div>
                    <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">` (Backquote)</span><span className="text-[#d7eef2] text-right">Rest Until Healed</span></div>
                    <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">J / F</span><span className="text-[#d7eef2] text-right">Journal / Factions & Rituals</span></div>
                    <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">N</span><span className="text-[#d7eef2] text-right">Becoming Nook (when adjacent)</span></div>
                    <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">Hold Alt</span><span className="text-[#d7eef2] text-right">Outline Foes, Friends & Loot</span></div>
                    <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">Esc</span><span className="text-[#d7eef2] text-right">Cancel Mode / System Menu</span></div>
                  </div>

                  <div className="bg-[#050e11] border border-[#1d3f49] p-3 space-y-1.5">
                    <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#a78bfa] border-b border-[#15313a] pb-1">
                      Systems Quick Notes
                    </div>
                    <p className="text-[11px] text-[#b9d7de] leading-relaxed">
                      <strong className="text-[#5eead4]">QN vs MS:</strong> Quickness governs all action speed; Move Speed only lowers walking energy cost (Sprint grants +100 MS).
                    </p>
                    <p className="text-[11px] text-[#b9d7de] leading-relaxed">
                      <strong className="text-[#22d3ee]">Penetration & Vibro:</strong> Excess STR bleeds off before weapon PV caps on multi-pen rolls. Vibro blades auto-match enemy AV.
                    </p>
                    <p className="text-[11px] text-[#b9d7de] leading-relaxed">
                      <strong className="text-[#f472b6]">Anatomy & Ego:</strong> Severed enemy faces can be worn on Face slots for +EGO, recursively boosting mental ranks and Psychic Glimmer.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Ascension Pylon 3-Choice Modal (Act II Climax) */}
          {game.pylonPromptOpen && !game.gameOver && (() => {
            const pylonMissing = getPylonMissing(game);
            const canWeir = pylonMissing.length === 0;
            const choose = (c: PylonEnding) => applyUpdate((prev) => performResolvePylon(prev, c));
            return (
              <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-20 p-3">
                <div className="w-[520px] bg-[#08151b] border-2 border-[#38bdf8] p-5 shadow-2xl space-y-3">
                  <div className="flex items-center justify-between border-b border-[#1b3d4a] pb-2">
                    <span className="text-sm font-bold uppercase tracking-[0.2em] text-[#7dd3fc]">
                      Ascension Pylon · Stratum -{game.depth}
                    </span>
                    <button
                      type="button"
                      onClick={() => applyUpdate((prev) => performDismissPylonPrompt(prev))}
                      className="text-xs font-bold text-[#9ab7be] hover:text-white cursor-pointer"
                    >
                      [ESC]
                    </button>
                  </div>
                  <p className="text-xs text-[#cfe3e8] leading-relaxed">
                    The Fourth Sultan’s counterweight hums in the dark, balancing Tob’s deep aquifer against the upper firmament.
                  </p>
                  {!canWeir && (
                    <p className="text-[11px] text-[#fca5a5] leading-relaxed border border-[#4b1d1d] bg-[#1a0b0b] px-2 py-1.5">
                      {PYLON_DEAF_LINE} Missing: {pylonMissing.join(', ')}.
                    </p>
                  )}
                  {game.fugitive ? (
                    <button
                      type="button"
                      disabled={!canWeir}
                      onClick={() => choose('breach')}
                      className={`w-full text-left p-2.5 border ${canWeir ? 'bg-[#1a1230] hover:bg-[#271b47] border-[#a78bfa] text-[#ddd6fe] cursor-pointer' : 'bg-[#081216] border-[#1f3b44] text-[#5c7d85] cursor-not-allowed'}`}
                    >
                      <div className="text-xs font-bold uppercase tracking-wider">{BREACH_PROMPT.title}</div>
                      <div className="text-[11px] mt-0.5">{canWeir ? BREACH_PROMPT.text : BREACH_PROMPT.needs}</div>
                    </button>
                  ) : (
                  <div className="space-y-2">
                    <button
                      type="button"
                      disabled={!canWeir}
                      onClick={() => choose('weir')}
                      className={`w-full text-left p-2.5 border ${
                        canWeir
                          ? 'bg-[#0b241b] hover:bg-[#12382b] border-[#4ade80] text-[#bbf7d0] cursor-pointer'
                          : 'bg-[#081216] border-[#1f3b44] text-[#5c7d85] cursor-not-allowed'
                      }`}
                    >
                      <div className="text-xs font-bold uppercase tracking-wider">1. Re-key the Weir (Save Tob)</div>
                      <div className="text-[11px] mt-0.5">
                        {canWeir
                          ? 'Fit the Regulator & Filter-Heart and speak the Fourth Name. Sweet water rises forever.'
                          : 'Requires Chrome-Lined Regulator, Mycelial Filter-Heart, and the Fourth Name.'}
                      </div>
                    </button>
                    <button
                      type="button"
                      disabled={!canWeir}
                      onClick={() => choose('ascend')}
                      className={`w-full text-left p-2.5 border ${canWeir ? 'bg-[#1f1b0a] hover:bg-[#2e2810] border-[#facc15] text-[#fef08a] cursor-pointer' : 'bg-[#081216] border-[#1f3b44] text-[#5c7d85] cursor-not-allowed'}`}
                    >
                      <div className="text-xs font-bold uppercase tracking-wider">2. Ride the Spindle Beam (Ascend)</div>
                      <div className={`text-[11px] mt-0.5 ${canWeir ? 'text-[#e6dc9c]' : ''}`}>
                        Lock onto the Spindle signal and rise above the salt-crusted heavens of Tob. Ends the run.
                      </div>
                    </button>
                    <button
                      type="button"
                      disabled={!canWeir}
                      onClick={() => choose('flood')}
                      className={`w-full text-left p-2.5 border ${canWeir ? 'bg-[#0d1c2b] hover:bg-[#142c44] border-[#38bdf8] text-[#bae6fd] cursor-pointer' : 'bg-[#081216] border-[#1f3b44] text-[#5c7d85] cursor-not-allowed'}`}
                    >
                      <div className="text-xs font-bold uppercase tracking-wider">3. Shatter the Counterweight (The Deep Flood)</div>
                      <div className={`text-[11px] mt-0.5 ${canWeir ? 'text-[#9fd3f0]' : ''}`}>
                        Break the fourth Sultan’s machine completely, drowning the old chrome order in a wild tide. The surface floods and grows wilder.
                      </div>
                    </button>
                  </div>
                  )}
                </div>
              </div>
            );
          })()}

          {game.verdictPromptOpen && !game.gameOver && (() => {
            const verdicts = getVerdictChoices(game);
            const words = game.fugitive ? FUGITIVE_VERDICT_PROMPT : isFloodRun(game) ? FLOOD_VERDICT_PROMPT : VERDICT_PROMPT;
            const texts: Record<SumpVerdict, string> = { ratify: words.ratify, shatter: words.shatter, usurp: FUGITIVE_VERDICT_PROMPT.usurp };
            const choose = (v: SumpVerdict) => applyUpdate((prev) => performResolveVerdict(prev, v));
            return (
              <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-20 p-3">
                <div className="w-[540px] bg-[#08151a] border-2 border-[#38bdf8] shadow-2xl">
                  <div className="flex items-center justify-between px-3 py-1.5 border-b border-[#1f444f]">
                    <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#7dd3fc]">Verdict Console · The Cistern Sanctum</span>
                    <button
                      type="button"
                      onClick={() => applyUpdate((prev) => performDismissVerdictPrompt(prev))}
                      className="text-xs font-bold text-[#9ab7be] hover:text-white cursor-pointer"
                    >
                      [ESC]
                    </button>
                  </div>
                  <div className="p-4 space-y-3">
                    <p className="text-xs text-[#cfe3e8] leading-relaxed">{words.intro}</p>
                    {verdicts.map((v, n) => {
                      const why = getVerdictRefusal(game, v);
                      const tone = VERDICT_TONES[v];
                      return (
                        <button
                          key={v}
                          type="button"
                          disabled={Boolean(why)}
                          onClick={() => choose(v)}
                          className={`w-full text-left p-2.5 border ${why ? 'bg-[#081216] border-[#1f3b44] text-[#5c7d85] cursor-not-allowed' : `${tone.box} cursor-pointer`}`}
                        >
                          <div className="text-xs font-bold uppercase tracking-wider">
                            {n + 1}. {tone.label}
                          </div>
                          <div className="text-[11px] mt-0.5">{why ?? texts[v]}</div>
                          {!why && (
                            <ul className={`text-[10px] mt-1 space-y-0.5 ${tone.list}`}>
                              {VERDICT_CONSEQUENCES[getVerdictOutcomeOf(game, v)].map((line) => (
                                <li key={line}>· {line}</li>
                              ))}
                            </ul>
                          )}
                        </button>
                      );
                    })}
                  </div>
                  <div className="px-3 py-1.5 border-t border-[#1f444f] text-[10px] text-[#6e929c]">
                    {verdicts.map((v, n) => `[${n + 1}] ${v[0].toUpperCase()}${v.slice(1)}`).join(' · ')} · [ESC] Step back (no time passes)
                  </div>
                </div>
              </div>
            );
          })()}

          {game.sump?.verdict && !game.sump.verdictCardClosed && !game.gameOver && !game.verdictPromptOpen && (
            <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-20">
              <div className="w-[500px] bg-[#09161b] border-2 border-[#38bdf8] p-6 text-center shadow-2xl">
                <div className="text-xs tracking-[0.28em] text-[#7dd3fc] uppercase mb-1">Act III · The Aquifer’s Reply</div>
                <div className="text-2xl font-bold text-[#e0f2fe] tracking-[0.12em] mb-3">{VERDICT_TITLES[game.sump.verdict]}</div>
                <div className="text-sm text-[#e4f1f3] mb-4">
                  {VERDICT_SUMMARY[getVerdictOutcomeOf(game, game.sump.verdict)]}
                </div>
                <ul className="text-[11px] text-left text-[#bfe3ea] mb-4 space-y-1 border-t border-[#1f444f] pt-2">
                  {VERDICT_CONSEQUENCES[getVerdictOutcomeOf(game, game.sump.verdict)].map((line) => (
                    <li key={line}>· {line}</li>
                  ))}
                </ul>
                <div className="text-xs text-[#92b8c2] mb-5">
                  Level {p.level} &middot; Turn {game.turn} &middot; Water: {p.waterDrams}$
                </div>
                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => applyUpdate((prev) => performDismissVerdictCard(prev))}
                    className="px-4 py-2 bg-[#0e2a24] hover:bg-[#164238] border border-[#4ade80] text-[#bbf7d0] text-xs font-bold uppercase tracking-wider cursor-pointer"
                  >
                    Continue Delving
                  </button>
                  <button
                    type="button"
                    onClick={() => setPhase('CHARGEN')}
                    className="px-4 py-2 bg-[#2b220c] hover:bg-[#403212] border border-[#facc15] text-[#fef08a] text-xs font-bold uppercase tracking-wider cursor-pointer"
                  >
                    New Pilgrim
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Death Overlay */}
          {game.victory && !game.victoryDismissed && !game.gameOver && (
            <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-20">
              <div className="w-[480px] bg-[#09161b] border-2 border-[#facc15] p-6 text-center shadow-2xl">
                <div className="text-xs tracking-[0.28em] text-[#fde047] uppercase mb-1">
                  {game.pylonEnding === 'weir'
                    ? 'The Souring Tide · Restored'
                    : game.pylonEnding === 'breach'
                      ? 'The Souring Tide · Overruled'
                    : game.pylonEnding === 'flood'
                      ? 'The Souring Tide · Unbound'
                      : game.pylonEnding === 'ascend' || game.victorySummary?.includes('Ascension Pylon')
                        ? 'Spindle Ascension'
                        : 'Stratum -5 Sanctum Cleared'}
                </div>
                <div className="text-2xl font-bold text-[#fef08a] tracking-[0.12em] mb-3">
                  {game.pylonEnding === 'weir'
                    ? 'THE WEIR HOLDS'
                    : game.pylonEnding === 'breach'
                      ? 'THE BREACH IS FORCED'
                    : game.pylonEnding === 'flood'
                      ? 'THE DEEP FLOOD'
                      : game.pylonEnding === 'ascend' || game.victorySummary?.includes('Ascension Pylon')
                        ? 'RISEN FROM TOB'
                        : 'SULTAN VAULT CONQUERED'}
                </div>
                <div className="text-sm text-[#e4f1f3] mb-4">
                  {game.victorySummary || 'The Chrome Cherub lies shattered and the Vault of Tob is yours.'}
                </div>
                {game.pylonEnding && (
                  <ul className="text-[11px] text-left text-[#bfe3ea] mb-4 space-y-1 border-t border-[#1f444f] pt-2">
                    {ENDING_CONSEQUENCES[game.pylonEnding].map((line) => (
                      <li key={line}>· {line}</li>
                    ))}
                    {game.fourthNamePath && game.pylonEnding !== 'ascend' && (
                      <li className="text-[#8cb0b8]">· The Fourth Name was {FOURTH_NAME_PATH_LABELS[game.fourthNamePath]}.</li>
                    )}
                  </ul>
                )}
                <div className="text-xs text-[#92b8c2] mb-5">
                  Level {p.level} &middot; Turn {game.turn} &middot; Water: {p.waterDrams}$
                </div>
                <div className="flex items-center justify-center gap-3">
                  {game.pylonEnding !== 'ascend' && (
                    <button
                      type="button"
                      onClick={() => applyUpdate((prev) => performDismissVictory(prev))}
                      className="px-4 py-2 bg-[#0e2a24] hover:bg-[#164238] border border-[#4ade80] text-[#bbf7d0] text-xs font-bold uppercase tracking-wider cursor-pointer"
                    >
                      Continue Delving
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setPhase('CHARGEN')}
                    className="px-4 py-2 bg-[#2b220c] hover:bg-[#403212] border border-[#facc15] text-[#fef08a] text-xs font-bold uppercase tracking-wider cursor-pointer"
                  >
                    New Pilgrim
                  </button>
                </div>
              </div>
            </div>
          )}

          {game.gameOver && (
            <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-20">
              <div className="w-[440px] bg-[#0a1316] border-2 border-[#ef4444] p-6 text-center shadow-2xl">
                <div className="text-xs tracking-[0.28em] text-[#f87171] uppercase mb-1">
                  Life Extinguished
                </div>
                <div className="text-2xl font-bold text-[#fef08a] tracking-[0.12em] mb-3">
                  YOU HAVE PERISHED
                </div>
                <div className="text-sm text-[#e4f1f3] mb-4">{game.deathCause}</div>
                <div className="text-xs text-[#92b8c2] mb-5">
                  Stratum {game.depth} · Level {p.level} · Turn {game.turn}
                </div>
                <div className="flex items-center justify-center gap-3 flex-wrap">
                  {game.playMode === 'roleplay' && hasTobCheckpoint() && (
                    <button
                      type="button"
                      onClick={async () => {
                        const restored = await loadTobCheckpoint();
                        if (restored) {
                          setGame(restored);
                          setLookCursor(null);
                          setTargetingAbility(null);
                          setTargetingMissile(false);
                          setTargetingGrenadeId(null);
                          setTargetingPour(null);
                          setTargetingSplashId(null);
                          setAutoExploring(false);
                        }
                      }}
                      className="px-4 py-2 bg-[#0b2a36] hover:bg-[#124154] border border-[#22d3ee] text-[#a5f3fc] text-xs font-bold uppercase tracking-wider cursor-pointer"
                    >
                      Reload Settlement Checkpoint
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setPhase('CHARGEN')}
                    className="px-4 py-2 bg-[#231515] hover:bg-[#3a1d1d] border border-[#f87171] text-[#fee2e2] text-xs font-bold uppercase tracking-wider cursor-pointer"
                  >
                    New Pilgrim (R)
                  </button>
                  <button
                    type="button"
                    onClick={onExit}
                    className="px-4 py-2 bg-[#0e2228] hover:bg-[#193842] border border-[#2f6370] text-[#e4f1f3] text-xs uppercase tracking-wider cursor-pointer"
                  >
                    Exit to Splash
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Trade & Water Ritual Modal */}
          {tradeNpc && tradeQuote && !game.gameOver && (() => {
            const prof = getNpcProfile(tradeNpc);
            const fKey = (tradeNpc.faction === 'player' ? 'merchants' : tradeNpc.faction) as Exclude<FactionId, 'player'>;
            const proto = FACTION_RITUAL_PROTOCOLS[fKey] || FACTION_RITUAL_PROTOCOLS.merchants;
            const fRep = game.factionRep[tradeNpc.faction] ?? 0;
            const terms = getTradeTerms(game, tradeNpc);
            const canBarter = canBarterWith(game, tradeNpc);
            // Quirk batch 5: a merchant knows its own faction's stolen goods, and names who might buy them.
            const knownStolen = (it: TobItem) => isKnownStolen(it, tradeNpc.faction);
            const refusedCount = p.inventory.filter((it) => !it.questId && knownStolen(it)).length;
            const fenceName = refusedCount > 0 ? getTownFence(game)?.name ?? null : null;
            const workOpen = getContractWith(game, tradeNpc);
            const workOffer = getContractOffer(game, tradeNpc);
            const advice = getTownAdvice(game, tradeNpc);
            const handsFull = getOpenContracts(game).length >= MAX_OPEN_CONTRACTS;
            const oathbroken = isPlayerOathbreaker(game);
            const recruitCost = getRitualRecruitCost(p, tradeNpc);
            const traderDrams = tradeNpc.waterDrams ?? 0;
            const restockIn = getMerchantRestockIn(game, tradeNpc);
            const wornIds = new Set(
              tradeNpc.isMerchant ? [] : tradeNpc.bodyParts.filter((bp) => bp.equipped).map((bp) => bp.equipped!.id)
            );
            const pct = (n: number) => `${Math.round(n * 100)}%`;
            const signedPct = (n: number) => `${n >= 0 ? '+' : ''}${Math.round(n * 1000) / 10}%`;
            const spreadTitle =
              `Ego modifier ${terms.egoMod >= 0 ? '+' : ''}${terms.egoMod} · ` +
              `Reputation ${terms.rep} (${signedPct(terms.repNudge)}) · ` +
              `Water-Sib ${terms.sibNudge > 0 ? signedPct(terms.sibNudge) : 'not bonded'}` +
              (terms.oathbreakerPenalty > 0 ? ` · Oathbreaker ${signedPct(-terms.oathbreakerPenalty)}` : '') +
              (terms.mindNudge > 0 ? ` · Their real floor, heard ${signedPct(terms.mindNudge)}` : '');
            const sellLabel = (it: TobItem) => (it.unidentified ? it.unidentifiedName || 'Strange Artifact' : it.name);
            const tradeGoodBadge = (
              <span className="px-1 border border-[#fde047]/60 bg-[#262009] text-[9px] font-bold uppercase text-[#fef08a] shrink-0">
                Trade Good (100%)
              </span>
            );
            const { net, status } = tradeQuote;
            const balanceText =
              status === 'empty'
                ? 'Nothing staged'
                : net > 0
                  ? `You pay ${net} dr`
                  : net < 0
                    ? `${tradeNpc.isMerchant ? 'Merchant' : 'Trader'} owes ${-net} dr`
                    : 'Even trade';
            const shortText =
              status === 'player_short'
                ? `You are ${net - p.waterDrams} dr short`
                : status === 'merchant_short'
                  ? `They hold only ${traderDrams} dr — take goods instead`
                  : null;

            return (
              <div
                className="absolute inset-0 bg-black/80 flex items-center justify-center z-20 p-3"
                onClick={() => setGame(performLeaveTrade)}
              >
                <div
                  className="relative w-full max-w-[1000px] h-full max-h-[620px] bg-[#08151a] border border-[#38bdf8]/75 flex flex-col font-mono"
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Header */}
                  <div className="flex items-center justify-between gap-3 px-3 py-1.5 border-b border-[#1f444f] shrink-0">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="bg-[#040b0e] border border-[#1f444f] px-1 py-0.5 shrink-0">
                        <ActorPortrait actor={tradeNpc} size={22} />
                      </div>
                      <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#38bdf8] truncate">
                        {tradeNpc.name} — Water Exchange
                      </span>
                      <span className="text-[10px] text-[#7fa4ad] shrink-0">
                        You: <strong className="text-[#38bdf8]">{p.waterDrams} dr</strong>
                        {' · '}Them: <strong className="text-[#38bdf8]">{traderDrams} dr</strong>
                      </span>
                      <span className="text-[10px] text-[#7fa4ad] shrink-0 cursor-help" title={spreadTitle}>
                        Buy <strong className="text-[#fde047]">{pct(terms.buyMult)}</strong>
                        {' · '}Sell <strong className="text-[#4ade80]">{pct(terms.sellMult)}</strong>
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={Boolean(tradeNpc.waterRitualDone) || oathbroken || p.waterDrams < 1}
                        title={oathbroken && !tradeNpc.waterRitualDone ? 'No one in Tob shares water with an Oathbreaker.' : undefined}
                        onClick={() => applyUpdate((prev) => performWaterRitual(prev, tradeNpc.id))}
                        className={`px-2 py-0.5 border text-[10px] font-bold uppercase flex items-center gap-1 ${
                          tradeNpc.waterRitualDone
                            ? 'bg-[#0b1c22] border-[#264b54] text-[#5e828a] cursor-default'
                            : 'bg-[#0c2d3f] hover:bg-[#124560] border-[#38bdf8] text-[#e0f2fe] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed'
                        }`}
                      >
                        <Droplets className="w-3 h-3" />
                        {tradeNpc.waterRitualDone ? 'Ritual Shared' : oathbroken ? 'Ritual Refused' : 'Water Ritual (1 dr)'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setGame(performLeaveTrade)}
                        className="px-2 py-0.5 bg-[#0a171c] hover:bg-[#13303a] border border-[#2f6370] text-[10px] font-bold text-[#9ab7be] hover:text-white cursor-pointer"
                      >
                        [ESC]
                      </button>
                    </div>
                  </div>

                  {/* NPC Quote, Service & Ritual Exchange Strip */}
                  <div className="px-3 py-2 bg-[#061115] border-b border-[#183640] flex flex-col gap-1.5 shrink-0">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-[11px] italic text-[#9ec2cb]">&ldquo;{prof.quote}&rdquo;</span>
                    </div>
                    {tradeNpc.isLegendary && (
                      <div className="text-[10px] text-[#f0abfc]">
                        Legendary &middot; Loved by{' '}
                        <strong>
                          {(tradeNpc.lovedBy ?? []).map((f) => FACTION_LABELS[f as Exclude<FactionId, 'player'>] || f).join(', ')}
                        </strong>{' '}
                        &middot; Hated by{' '}
                        <strong className="text-[#fca5a5]">
                          {(tradeNpc.hatedBy ?? []).map((f) => FACTION_LABELS[f as Exclude<FactionId, 'player'>] || f).join(', ')}
                        </strong>
                      </div>
                    )}
                    <div className="pt-1 border-t border-[#14303a] flex items-center justify-between gap-2 flex-wrap">
                      <div className="text-[10px] uppercase tracking-wider text-[#7fa4ad]">
                        <span className="font-bold text-[#38bdf8]">{FACTION_LABELS[fKey] || fKey}</span>
                        {' · '}Rep <strong className={fRep >= 50 ? 'text-[#4ade80]' : fRep >= 0 ? 'text-[#38bdf8]' : 'text-[#f87171]'}>{fRep >= 0 ? `+${fRep}` : fRep}</strong>
                        {' · '}Medium: <strong className="text-[#5eead4]">{proto.liquidLabel}</strong>
                      </div>
                      {tradeNpc.waterRitualDone ? (
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <button
                            type="button"
                            disabled={Boolean(tradeNpc.ritualLoreTraded) || game.discoveredLoreIds.length === 0}
                            onClick={() => applyUpdate((prev) => performRitualShareLore(prev, tradeNpc.id))}
                            className="px-2 py-0.5 border border-[#38bdf8]/70 bg-[#0b232e] hover:bg-[#13384a] disabled:opacity-40 text-[10px] font-bold uppercase text-[#bae6fd] cursor-pointer disabled:cursor-not-allowed"
                          >
                            {tradeNpc.ritualLoreTraded ? 'Lore Shared' : 'Share Lore (+75 Rep)'}
                          </button>
                          <button
                            type="button"
                            disabled={fRep < 50}
                            onClick={() => applyUpdate((prev) => performRitualBuySecret(prev, tradeNpc.id))}
                            className="px-2 py-0.5 border border-[#a855f7]/70 bg-[#1a102b] hover:bg-[#2a1a45] disabled:opacity-40 text-[10px] font-bold uppercase text-[#e9d5ff] cursor-pointer disabled:cursor-not-allowed"
                          >
                            Sultan Secret (-50 Rep)
                          </button>
                          {!tradeNpc.isMerchant && !tradeNpc.isFollower && !tradeNpc.isBoss && (
                            <button
                              type="button"
                              disabled={fRep < recruitCost}
                              onClick={() => applyUpdate((prev) => performRitualRecruit(prev, tradeNpc.id))}
                              className="px-2 py-0.5 border border-[#4ade80]/70 bg-[#0e291d] hover:bg-[#16422e] disabled:opacity-40 text-[10px] font-bold uppercase text-[#bbf7d0] cursor-pointer disabled:cursor-not-allowed"
                            >
                              Recruit (-{recruitCost} Rep)
                            </button>
                          )}
                        </div>
                      ) : (
                        <span className="text-[10px] text-[#6e929c] italic">
                          Share the Water Ritual to unlock lore bartering, skill instruction &amp; recruitment.
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Split Trade Panes */}
                  <div className="grid grid-cols-2 divide-x divide-[#1f444f] flex-1 min-h-0">
                    {/* Merchant Wares */}
                    <div className="flex flex-col min-h-0">
                      <div className="px-3 py-1.5 bg-[#061115] border-b border-[#183640] flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.14em] text-[#38bdf8] shrink-0">
                        <span>
                          {tradeNpc.isMerchant ? 'Merchant Wares' : 'Carried Gear'} ({tradeStock.length})
                        </span>
                        <span className="text-[#6e929c] normal-case tracking-normal font-normal">
                          {tradeNpc.isMerchant ? `Restock in ${restockIn} turns · ` : ''}Click to stage
                        </span>
                      </div>
                      <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
                        {tradeStock.length === 0 ? (
                          <div className="text-xs text-[#5d828a] italic p-1">
                            {tradeNpc.isMerchant ? 'Sold out.' : `${tradeNpc.name} carries nothing to trade.`}
                          </div>
                        ) : (
                          groupItems(tradeStock).map((g) => (
                          <React.Fragment key={g.cat}>
                          {tradeGroupHead(g.cat, g.items.length)}
                          {g.items.map((item) => {
                            const staged = stagedBuyIds.includes(item.id);
                            const prov = getItemProvenance(item, game.sultans);
                            return (
                              <button
                                key={item.id}
                                type="button"
                                aria-pressed={staged}
                                disabled={!canBarter}
                                onClick={() => toggleTradeItem('buyIds', item.id)}
                                className={`w-full text-left px-2.5 py-2 border cursor-pointer transition-colors ${
                                  staged
                                    ? 'bg-[#0c2d3f] border-[#38bdf8]'
                                    : 'bg-[#0a181e] hover:bg-[#132c36] border-[#1f444f] hover:border-[#38bdf8]'
                                }`}
                              >
                                <div className="flex justify-between gap-2 text-xs">
                                  <span className="flex items-center gap-1.5 min-w-0">
                                    <span style={{ color: item.color }} className="font-bold truncate">
                                      [{item.glyph}] {item.name}
                                    </span>
                                    {item.isTradeGood && tradeGoodBadge}
                                    {wornIds.has(item.id) && (
                                      <span className="px-1 border border-[#2f6370] text-[9px] font-bold uppercase text-[#9ab7be] shrink-0">
                                        Worn
                                      </span>
                                    )}
                                  </span>
                                  <span className="font-bold shrink-0 text-[#38bdf8]">
                                    {staged ? '✓ ' : ''}{getTradeBuyPrice(item, terms)} dr
                                  </span>
                                </div>
                                <div className="text-[11px] text-[#a3c6cf] mt-0.5 leading-snug">{itemBlurb(item)}</div>
                                <div className="text-[10px] text-[#7fa4ad] mt-0.5 space-y-0.5">
                                  <div className="uppercase tracking-wide text-[#94a3b8]">
                                    {prov.material} · {prov.era} — {prov.makersMark}
                                  </div>
                                  {(item.bookExcerpt || getItemLore(item.name) !== item.description) && (
                                    <div className="italic text-[#7ca6b2] leading-snug">
                                      {item.bookExcerpt || getItemLore(item.name)}
                                    </div>
                                  )}
                                </div>
                                {renderGearComparison(item, p)}
                              </button>
                            );
                          })}
                          </React.Fragment>
                          ))
                        )}
                      </div>
                    </div>

                    {/* Player Satchel */}
                    <div className="flex flex-col min-h-0">
                      <div className="px-3 py-1.5 bg-[#061115] border-b border-[#183640] flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.14em] text-[#4ade80] shrink-0">
                        <span>Your Satchel ({p.inventory.length})</span>
                        <span className="text-[#6e929c] normal-case tracking-normal font-normal">
                          <span className={isOverburdened(p) ? 'text-[#f87171]' : undefined}>{carryWt}/{carryCap}#</span> · Click to stage
                        </span>
                      </div>
                      <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
                        {refusedCount > 0 && (
                          <div className="text-[10px] text-[#fca5a5] px-1">
                            {tradeNpc.name} knows {refusedCount === 1 ? 'one thing' : `${refusedCount} things`} here for their own stores and will not buy {refusedCount === 1 ? 'it' : 'them'} back.
                            {fenceName === tradeNpc.name ? ' Not over the stall, anyway: ask them quietly.' : fenceName ? ` ${fenceName} buys what the stalls will not.` : ''}
                          </div>
                        )}
                        {p.inventory.length === 0 ? (
                          <div className="text-xs text-[#5d828a] italic p-1">Nothing to sell.</div>
                        ) : (
                          groupItems(p.inventory.filter((item) => !item.questId)).map((g) => (
                          <React.Fragment key={g.cat}>
                          {tradeGroupHead(g.cat, g.items.length)}
                          {g.items.map((item) => {
                            const staged = stagedSellIds.includes(item.id);
                            const refused = knownStolen(item);
                            return (
                              <button
                                key={item.id}
                                type="button"
                                aria-pressed={staged}
                                disabled={!canBarter || refused}
                                onClick={() => toggleTradeItem('sellIds', item.id)}
                                className={`w-full text-left px-2.5 py-2 border cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                                  staged
                                    ? 'bg-[#0e291d] border-[#4ade80]'
                                    : 'bg-[#0a181e] hover:bg-[#132b26] border-[#1d3d45] hover:border-[#4ade80]'
                                }`}
                              >
                                <div className="flex justify-between gap-2 text-xs">
                                  <span className="flex items-center gap-1.5 min-w-0">
                                    <span style={{ color: item.color }} className="font-bold truncate">
                                      [{item.glyph}] {sellLabel(item)}
                                    </span>
                                    {item.isTradeGood && tradeGoodBadge}
                                  </span>
                                  <span className="flex items-center gap-2 shrink-0">
                                    <span className="text-[10px] text-[#67e8f9]">{itemStatLine(item)}</span>
                                    <span className="text-[10px] text-[#7fa4ad]">{getItemWeight(item)}#</span>
                                    {refused ? (
                                      <span className="text-[#fca5a5] font-bold">stolen</span>
                                    ) : (
                                      <span className="text-[#4ade80] font-bold">
                                        {staged ? '✓ ' : ''}+{getTradeSellPrice(item, terms)} dr
                                      </span>
                                    )}
                                  </span>
                                </div>
                              </button>
                            );
                          })}
                          </React.Fragment>
                          ))
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Barter Ledger */}
                  <div className="px-3 py-2 border-t border-[#1f444f] bg-[#0a1b21] flex items-center justify-between gap-3 shrink-0">
                    <div className="min-w-0 flex-1 text-[10px] text-[#7fa4ad] space-y-0.5">
                      <div className="truncate">
                        You receive <strong className="text-[#38bdf8]">({tradeQuote.buyTotal} dr)</strong>:{' '}
                        {tradeQuote.buys.map((it) => it.name).join(', ') || '—'}
                      </div>
                      <div className="truncate">
                        You give <strong className="text-[#4ade80]">({tradeQuote.sellTotal} dr)</strong>:{' '}
                        {tradeQuote.sells.map(sellLabel).join(', ') || '—'}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div
                        className={`text-xs font-bold ${
                          shortText
                            ? 'text-[#f87171]'
                            : status === 'empty'
                              ? 'text-[#5d828a]'
                              : net > 0
                                ? 'text-[#38bdf8]'
                                : net < 0
                                  ? 'text-[#4ade80]'
                                  : 'text-[#fde047]'
                        }`}
                      >
                        {balanceText}
                      </div>
                      {shortText && <div className="text-[10px] text-[#fca5a5]">{shortText}</div>}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={status === 'empty'}
                        onClick={clearTradeOffer}
                        className="px-2 py-1 bg-[#0a171c] hover:bg-[#13303a] border border-[#2f6370] text-[10px] font-bold uppercase text-[#9ab7be] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        Clear Offer
                      </button>
                      <button
                        type="button"
                        disabled={status !== 'ok'}
                        onClick={confirmTradeOffer}
                        className="px-2 py-1 bg-[#0c2d3f] hover:bg-[#124560] border border-[#38bdf8] text-[10px] font-bold uppercase text-[#e0f2fe] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        Confirm Trade
                      </button>
                    </div>
                  </div>

                  {/* Footer */}
                  <div className="px-3 py-1 border-t border-[#1f444f] bg-[#061115] text-[10px] text-[#6e929c] flex items-center justify-between shrink-0">
                    <span>Ego, faction standing and the Water Ritual all improve your rates.</span>
                    <span>[ENTER] Confirm · [X] Clear · [ESC] Close</span>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Campfire Cooking & Utility Flasks Modal */}
          {showCampfire && !game.gameOver && (() => {
            const campHostile = hasVisibleHostile(game);
            const ingCount = (id: CookingIngredientChoice) =>
              id === 'water'
                ? p.waterDrams
                : p.inventory.filter((it) => it.ingredientKind === id).length;
            const stewPreview = compileCombinatorialMeal(cookIngA, cookIngB);
            const stewNeed = new Map<CookingIngredientChoice, number>();
            for (const c of [cookIngA, cookIngB]) stewNeed.set(c, (stewNeed.get(c) ?? 0) + 1);
            const stewMissing = [...stewNeed]
              .filter(([id, n]) => ingCount(id) < n)
              .map(([id, n]) => `${n}x ${COOKING_INGREDIENT_OPTIONS.find((o) => o.id === id)?.label ?? id}`);
            const stewWhy = campHostile
              ? 'Hostiles in sight'
              : stewMissing.length > 0
                ? `Missing: ${stewMissing.join(', ')}`
                : '';
            const POUR_NOTES: Partial<Record<LiquidKind, string>> = {
              water: 'Douses fire, cools whoever it lands on, and hardens lava into shale.',
              brackish_water: 'Douses fire and hardens lava like fresh water. Not fit to drink.',
              oil: 'Slicks the tile. Inert until a flame finds it, then it burns.',
              acid: '6 damage to whoever stands there, and leaves an acid pool.',
              blood: 'Pools on the tile. Inert, but it mixes with other liquids.',
            };
            const flaskRows = ALL_LIQUID_KINDS.filter(
              (k) => !LIQUID_DEFS[k].exotic || getCarriedLiquidDrams(p, k) > 0
            ).map((k) => {
              const def = LIQUID_DEFS[k];
              const cost = def.exotic ? 1 : 2;
              return {
                kind: k,
                label: k === 'water' ? `${def.label} (reserve)` : `${def.label} (vessels)`,
                count: k === 'water' ? p.waterDrams : getCarriedLiquidDrams(p, k),
                cost,
                note: `${POUR_NOTES[k] ?? def.description} Pours ${cost} dr.`,
              };
            });
            return (
            <div
              className="absolute inset-0 bg-black/80 flex items-center justify-center z-20 p-6"
              onClick={() => setShowCampfire(false)}
            >
              <div
                className="w-[740px] max-h-[560px] bg-[#08151a] border border-[#f59e0b]/80 p-5 flex flex-col gap-3"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between border-b border-[#1f444f] pb-2">
                  <div>
                    <span className="text-base font-bold tracking-[0.14em] text-[#fde68a]">
                      CAMPFIRE COOKING &amp; UTILITY FLASKS
                    </span>
                    {(p.mealBuff || p.customMeal) && (
                      <div className="mt-0.5">
                    {p.mealBuff && (
                      <span className="mr-3 text-xs font-bold text-[#4ade80]">
                        Meal: {p.mealBuff.name} ({p.mealBuff.turns}t)
                      </span>
                    )}
                    {p.customMeal && (
                      <span className="text-xs font-bold text-[#5eead4]" title={p.customMeal.summary}>
                        Stew: {p.customMeal.name} ({p.customMeal.turnsLeft}t)
                      </span>
                    )}
                      </div>
                    )}
                    {campHostile && (
                      <div className="text-[11px] font-bold text-[#f87171] mt-0.5">
                        Hostiles in sight &mdash; the fire won&apos;t catch.
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowCampfire(false)}
                    className="text-xs font-bold text-[#9ab7be] hover:text-white cursor-pointer"
                  >
                    [ESC / C] CLOSE
                  </button>
                </div>

                {(() => {
                  const clk = getTobTime(game.turn);
                  const restWhy = getRestBlocker(game);
                  const restBtn = (label: string, hint: string, run: () => void) => (
                    <button
                      type="button"
                      disabled={Boolean(restWhy)}
                      title={restWhy ?? hint}
                      onClick={() => {
                        run();
                        setShowCampfire(false);
                      }}
                      className={`px-2.5 py-1 text-[11px] font-bold border ${
                        restWhy
                          ? 'border-[#1f444f] text-[#4b6b73] cursor-not-allowed'
                          : 'border-[#2f6370] bg-[#0b1a20] text-[#d7eef2] hover:border-[#5eead4] cursor-pointer'
                      }`}
                    >
                      {label}
                    </button>
                  );
                  return (
                    <div className="flex items-center justify-between gap-3 border-b border-[#1f444f] pb-2">
                      <div className="text-xs">
                        <span className="font-bold" style={{ color: clk.color }}>
                          {clk.icon} {formatClockReadout(clk)}
                        </span>
                        <span className="ml-2 text-[#7fa4ad]">{formatTobDate(clk)}</span>
                        {restWhy && <div className="text-[11px] text-[#f87171] mt-0.5">{restWhy}</div>}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {restBtn('Wait 10t', 'Wait 10 turns.', () => applyUpdate((prev) => performRest(prev, { kind: 'turns', turns: 10 })))}
                        {restBtn('Wait 1h [Z]', 'Wait one hour (50 turns).', () =>
                          applyUpdate((prev) => performRest(prev, { kind: 'turns', turns: TURNS_PER_HOUR }))
                        )}
                        {restBtn(`Rest until Healed [${kc('`')}]`, 'Sleep until your wounds close. Halts if a hostile appears, you take damage, or thirst turns critical.', () =>
                          applyUpdate((prev) => performRest(prev, { kind: 'healed' }))
                        )}
                        {restBtn('Rest until Dawn [Shift+Z]', 'Sleep until 05:00. Halts if a hostile appears, you take damage, or thirst turns critical.', () =>
                          applyUpdate((prev) => performRest(prev, { kind: 'phase', phase: 'dawn' }))
                        )}
                      </div>
                    </div>
                  );
                })()}

                <div className="grid grid-cols-12 gap-4 overflow-y-auto pr-1">
                  <div className="col-span-7 flex flex-col gap-2">
                    <div className="text-xs uppercase tracking-wider text-[#fbbf24]">
                      Campfire Recipes (Requires no hostiles in sight)
                    </div>
                    {COOKING_RECIPES.map((rec) => {
                      const hasIng = rec.ingredient
                        ? p.inventory.some((it) => it.ingredientKind === rec.ingredient)
                        : true;
                      const hasWater = rec.waterCost ? p.waterDrams >= rec.waterCost : true;
                      const canCook = hasIng && hasWater && !campHostile && game.viewMode === 'local';
                      const why = campHostile
                        ? 'Hostiles in sight'
                        : !hasIng
                          ? `Need ${rec.ingredientLabel}`
                          : !hasWater
                            ? `Need ${rec.waterCost} dr water`
                            : '';
                      return (
                        <div
                          key={rec.id}
                          className="p-2.5 border border-[#244e59] bg-[#0b1a20] flex items-center justify-between gap-2"
                        >
                          <div>
                            <div className="text-xs font-bold text-[#fde68a]">
                              {rec.name}{' '}
                              <span className="text-[10px] font-normal text-[#9ec2cb]">
                                ({rec.ingredientLabel})
                              </span>
                            </div>
                            <div className="text-[11px] text-[#9ec2cb] mt-0.5">{rec.summary}</div>
                            {why && <div className="text-[10px] text-[#b45309] mt-0.5">{why}</div>}
                          </div>
                          <button
                            type="button"
                            disabled={!canCook}
                            title={why || undefined}
                            onClick={() => {
                              setShowCampfire(false);
                              applyUpdate((prev) => performCookMeal(prev, rec.id));
                            }}
                            className={`px-2.5 py-1 border text-[10px] font-bold uppercase shrink-0 ${
                              canCook
                                ? 'bg-[#2b1a0c] hover:bg-[#402612] border-[#f59e0b] text-[#fde68a] cursor-pointer'
                                : 'bg-[#081317] border-[#1b363e] text-[#4d6e75] cursor-not-allowed'
                            }`}
                          >
                            Cook
                          </button>
                        </div>
                      );
                    })}
                <div className="mt-2 pt-2 border-t border-[#2a4d57] space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#fde047]">
                    COMBINATORIAL STEW (TRIGGER + EFFECT)
                  </div>
                  <div className="grid grid-cols-1 gap-1.5">
                    <select
                      value={cookIngA}
                      onChange={(e) => setCookIngA(e.target.value as CookingIngredientChoice)}
                      className="px-2 py-1 text-xs bg-[#040d10] border border-[#244e59] text-[#d7eef2]"
                    >
                      {COOKING_INGREDIENT_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          Trigger: {opt.label} [{ingCount(opt.id)}]
                        </option>
                      ))}
                    </select>
                    <select
                      value={cookIngB}
                      onChange={(e) => setCookIngB(e.target.value as CookingIngredientChoice)}
                      className="px-2 py-1 text-xs bg-[#040d10] border border-[#244e59] text-[#d7eef2]"
                    >
                      {COOKING_INGREDIENT_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          Effect: {opt.label} [{ingCount(opt.id)}]
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="text-[11px] text-[#5eead4] bg-[#040d10] border border-[#1d3f49] px-2 py-1.5">
                    {stewPreview.name}: {stewPreview.summary}
                    {p.customMeal && (
                      <div className="text-[10px] text-[#b45309] mt-0.5">
                        Replaces your current stew ({p.customMeal.name}).
                      </div>
                    )}
                  </div>
                  {stewWhy && <div className="text-[10px] text-[#b45309]">{stewWhy}</div>}
                  <button
                    type="button"
                    disabled={!!stewWhy}
                    title={stewWhy || undefined}
                    onClick={() => {
                      applyUpdate((prev) => performCookCustomMeal(prev, cookIngA, cookIngB));
                      setShowCampfire(false);
                    }}
                    className={`w-full py-1.5 text-xs font-bold uppercase tracking-wider border ${
                      stewWhy
                        ? 'bg-[#081317] border-[#1b363e] text-[#4d6e75] cursor-not-allowed'
                        : 'bg-[#2a1c08] hover:bg-[#3f2a0c] border-[#f59e0b]/70 text-[#fde68a] cursor-pointer'
                    }`}
                  >
                    Cook Combinatorial Meal (1 turn)
                  </button>
                </div>
                  </div>

                  <div className="col-span-5 flex flex-col gap-2">
                    <div className="text-xs uppercase tracking-wider text-[#5eead4]">
                      Liquids (Pour on self / adjacent)
                    </div>
                    <div className="text-[11px] text-[#8cb0b8]">
                      Press <strong>G</strong> on a puddle to bottle it into a safe vessel. Fill, splash or throw single vessels from the pack. Pouring costs a turn.
                    </div>
                    {flaskRows.map((fl) => {
                      const canPour =
                        game.viewMode === 'local' &&
                        (fl.kind === 'water' ? fl.count >= fl.cost : fl.count > 0);
                      return (
                        <div
                          key={fl.kind}
                          className="p-2.5 border border-[#244e59] bg-[#0b1a20] flex items-center justify-between gap-2"
                        >
                          <div>
                            <div className="text-xs font-bold" style={{ color: fl.kind === 'oil' ? '#94a3b8' : LIQUID_COLORS[fl.kind] }}>
                              {fl.label}: {fl.count} dr
                            </div>
                            <div className="text-[10px] text-[#8cb0b8]">{fl.note}</div>
                          </div>
                          {fl.kind === 'brackish_water' && (() => {
                            const yieldDr = getBoiledYield(fl.count);
                            const canBoil = game.viewMode === 'local' && !campHostile && yieldDr > 0;
                            return (
                              <button
                                type="button"
                                disabled={!canBoil}
                                title={campHostile ? 'Hostiles in sight' : `Boil all of it down to ${yieldDr} dr of fresh water for the reserve (${Math.max(10, yieldDr * BOIL_TURNS_PER_DRAM)} turns).`}
                                onClick={() => applyUpdate(performBoilBrackish)}
                                className={`px-2.5 py-1 border text-[10px] font-bold uppercase shrink-0 ${
                                  canBoil
                                    ? 'bg-[#2a1c08] hover:bg-[#3f2a0c] border-[#f59e0b]/70 text-[#fde68a] cursor-pointer'
                                    : 'bg-[#081317] border-[#1b363e] text-[#4d6e75] cursor-not-allowed'
                                }`}
                              >
                                Boil +{yieldDr}
                              </button>
                            );
                          })()}
                          <button
                            type="button"
                            disabled={!canPour}
                            onClick={() => beginPourTargeting(fl.kind)}
                            className={`px-2.5 py-1 border text-[10px] font-bold uppercase shrink-0 ${
                              canPour
                                ? 'bg-[#0e2a33] hover:bg-[#164250] border-[#38bdf8] text-[#bae6fd] cursor-pointer'
                                : 'bg-[#081317] border-[#1b363e] text-[#4d6e75] cursor-not-allowed'
                            }`}
                          >
                            Pour
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
            );
          })()}

          {/* Phase 23: dialogue card (trade opens from it) */}
          {talkNpc && !tradeNpc && !game.gameOver && (
            <TobTalkCard
              game={game}
              npc={talkNpc}
              applyUpdate={applyUpdate}
              onClose={() => setGame(performEndTalk)}
              keyRef={talkKeyRef}
              portrait={(a, size) => <ActorPortrait actor={a} size={size} />}
            />
          )}

          {/* Phase 23: container window */}
          {openBox && !talkNpc && !tradeNpc && !game.gameOver && (
            <TobContainerWindow
              key={`${openBox.x},${openBox.y}`}
              game={game}
              box={openBox}
              applyUpdate={applyUpdate}
              onClose={() => setGame(performCloseContainer)}
              keyRef={boxKeyRef}
              statLine={itemStatLine}
              blurb={itemBlurb}
              pack={packItems}
              danger={hasVisibleHostile(game)}
            />
          )}

          {/* Becoming Nook Surgical Modal */}
          {showBand && !game.gameOver && (
            <TobCompanionWindow
              game={game}
              applyUpdate={applyUpdate}
              onClose={() => setShowBand(false)}
              keyRef={bandKeyRef}
              openKey={kc("'")}
              holdKey={kc(';')}
              portrait={(a, size) => <ActorPortrait actor={a} size={size} />}
              statLine={itemStatLine}
              blurb={itemBlurb}
              pack={packItems}
            />
          )}

          {showNook && !game.gameOver && (
            <div
              className="absolute inset-0 bg-black/80 flex items-center justify-center z-20 p-6"
              onClick={() => setShowNook(false)}
            >
              <div
                className="w-[680px] max-h-[540px] bg-[#06151c] border border-[#22d3ee] p-5 flex flex-col gap-3"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between border-b border-[#1b4a59] pb-2">
                  <div>
                    <span className="text-base font-bold tracking-[0.14em] text-[#67e8f9]">
                      BECOMING NOOK &middot; CHROME SURGICAL POD
                    </span>
                    <span className="ml-3 text-xs text-[#38bdf8]">Water: {p.waterDrams}$</span>
                    <span className="ml-3 text-xs text-[#fde047]">
                      License: {getUsedLicensePoints(getInstalledCybernetics(p))}/{p.licenseTier ?? 4}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowNook(false)}
                    className="text-xs font-bold text-[#9ab7be] hover:text-white cursor-pointer"
                  >
                    [ESC / N] CLOSE
                  </button>
                </div>

                {p.genotype !== 'truekin' ? (
                  <div className="p-4 border border-[#7f1d1d] bg-[#1c0c0f] text-xs text-[#fecaca] space-y-1.5">
                    <div className="font-bold uppercase tracking-wider text-[#f87171]">
                      ARISTOCRAT GENOME NOT DETECTED
                    </div>
                    <div>
                      The chrome surgical cradles retract behind frosted glass. Only True Kin arcology stock may integrate cybernetic wedges in a Becoming Nook.
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2.5 overflow-y-auto pr-1">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#9ec2cb]">
                      <span>Install looted implants for free or fabricate for 30$ (subject to License Tier).</span>
                      {p.inventory.find((it) => it.isCreditWedge) && (
                        <button
                          type="button"
                          onClick={() => {
                            const cw = p.inventory.find((it) => it.isCreditWedge);
                            if (cw) applyUpdate((prev) => performRedeemCreditWedge(prev, cw.id));
                          }}
                          className="px-2.5 py-1 border border-[#fde047] bg-[#2a2208] hover:bg-[#3f330c] text-[#fef08a] text-[10px] font-bold uppercase cursor-pointer shrink-0"
                        >
                          Redeem Credit Wedge (+2 License)
                        </button>
                      )}
                    </div>
                    {ALL_CYBERNETICS.map((cid) => {
                      const def = CYBERNETIC_DEFS[cid];
                      const owned = hasCybernetic(p, cid);
                      const wedge = p.inventory.find((it) => it.cyberneticId === cid);
                      const licCost = getCyberneticLicenseCost(cid);
                      const licUsed = getUsedLicensePoints(getInstalledCybernetics(p));
                      const licMax = p.licenseTier ?? 4;
                      const licOk = licUsed + licCost <= licMax;
                      const canInstallWedge = !owned && Boolean(wedge) && licOk;
                      const canFabricate = !owned && !wedge && licOk && p.waterDrams >= 30;
                      return (
                        <div
                          key={cid}
                          className={`p-2.5 border flex items-center justify-between gap-3 ${
                            owned
                              ? 'bg-[#0b241b] border-[#4ade80]/70'
                              : 'bg-[#0b1a20] border-[#244e59]'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className={`text-xs font-bold ${owned ? 'text-[#86efac]' : 'text-[#67e8f9]'}`}>
                                {def.name}
                              </span>
                              <span className="text-[10px] uppercase px-1.5 py-0.5 bg-[#061013] border border-[#1f444f] text-[#94a3b8] shrink-0">
                                {def.slot}
                              </span>
                              <span className="text-[10px] uppercase px-1.5 py-0.5 bg-[#061013] border border-[#3a3314] text-[#fde047] shrink-0">
                                Lic {licCost}
                              </span>
                            </div>
                            <div className="text-[11px] text-[#9ec2cb] mt-0.5">{def.summary}</div>
                          </div>
                          {owned ? (
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className="px-2.5 py-1.5 border border-[#4ade80]/50 bg-[#0a1f18] text-[#86efac] text-[10px] font-bold uppercase shrink-0">
                                Installed
                              </span>
                              <button
                                type="button"
                                onClick={() => applyUpdate((prev) => performUninstallCybernetic(prev, cid))}
                                className="px-2.5 py-1.5 border border-[#475569] bg-[#0f172a] hover:bg-[#1e293b] text-[#cbd5e1] text-[10px] font-bold uppercase cursor-pointer shrink-0"
                                title="Extract implant intact into your pack and free License points"
                              >
                                Extract
                              </button>
                            </div>
                          ) : wedge ? (
                            <button
                              type="button"
                              disabled={!canInstallWedge}
                              onClick={() => applyUpdate((prev) => performInstallCybernetic(prev, cid, wedge.id))}
                              className={`px-3 py-1.5 border text-[10px] font-bold uppercase shrink-0 ${
                                canInstallWedge
                                  ? 'border-[#22d3ee] bg-[#0e3240] hover:bg-[#164b60] text-[#a5f3fc] cursor-pointer'
                                  : 'bg-[#081317] border-[#1b363e] text-[#4d6e75] cursor-not-allowed'
                              }`}
                            >
                              {licOk ? 'Install Wedge' : `Need Lic ${licCost}`}
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={!canFabricate}
                              onClick={() => applyUpdate((prev) => performInstallCybernetic(prev, cid))}
                              className={`px-3 py-1.5 border text-[10px] font-bold uppercase shrink-0 ${
                                canFabricate
                                  ? 'bg-[#173640] hover:bg-[#1f4a57] border-[#38bdf8] text-[#e0f2fe] cursor-pointer'
                                  : 'bg-[#081317] border-[#1b363e] text-[#4d6e75] cursor-not-allowed'
                              }`}
                            >
                              {licOk ? 'Fabricate (30$)' : `Need Lic ${licCost}`}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Weapon Skills & Stances Modal */}
          {showSkills && !game.gameOver && (() => {
            const isMutant = p.genotype === 'mutant';
            const skillIds = Object.keys(SKILL_DEFS) as SkillId[];
            const learnedCount = skillIds.filter((sid) => p.skills?.includes(sid)).length;

            return (
              <div
                className="absolute inset-0 bg-black/80 flex items-center justify-center z-20 p-3"
                onClick={() => setShowSkills(false)}
              >
                <div
                  className="relative w-full max-w-[1100px] h-full max-h-[640px] bg-[#08151a] border border-[#60a5fa]/75 flex flex-col font-mono"
                  onClick={(e) => e.stopPropagation()}
                >
                  {renderCharTabs()}
                  {/* Header */}
                  <div className="flex items-center justify-between gap-3 px-3 py-1.5 border-b border-[#1f444f] shrink-0">
                    <div className="flex items-baseline gap-3 min-w-0">
                      <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#93c5fd]">
                        {isMutant ? 'Weapon Styles & Mutations' : 'Weapon Styles & Discipline'}
                      </span>
                      <span className="text-[11px] font-bold text-[#fde047]">
                        SP: {p.skillPoints ?? 0}
                      </span>
                      {isMutant && (
                        <span className="text-[11px] font-bold text-[#e879f9]">
                          MP: {p.mutationPoints ?? 0}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {p.skills?.includes('long_blade_stance') && (
                        <button
                          type="button"
                          onClick={() => applyUpdate((prev) => performCycleStance(prev))}
                          className="px-2 py-0.5 bg-[#13293d] hover:bg-[#1d3f5e] border border-[#60a5fa] text-[10px] font-bold uppercase text-[#dbeafe] cursor-pointer"
                        >
                          Stance: {p.stance ?? 'dueling'} [V]
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setShowSkills(false)}
                        className="px-2 py-0.5 bg-[#0a171c] hover:bg-[#13303a] border border-[#2f6370] text-[10px] font-bold text-[#9ab7be] hover:text-white cursor-pointer"
                      >
                        [ESC / K]
                      </button>
                    </div>
                  </div>

                  {/* Attributes: points from levelling are placed here */}
                  <div className="px-3 py-1.5 border-b border-[#183640] text-[11px] flex items-center gap-2 shrink-0">
                    <span className={`font-bold ${p.attributePoints ? 'text-[#fde047]' : 'text-[#7fa4ad]'}`}>
                      {p.attributePoints ? `Attributes: ${p.attributePoints} to place` : 'Attributes'}
                    </span>
                    {ATTRIBUTE_ROWS.map(([key, hint]) => (
                      <button
                        key={key}
                        type="button"
                        disabled={!p.attributePoints}
                        title={hint}
                        onClick={() => applyUpdate((prev) => performSpendAttribute(prev, key))}
                        className={`px-2 py-0.5 border font-bold ${
                          p.attributePoints
                            ? 'border-[#fde047]/70 bg-[#2a220a] text-[#fef08a] hover:bg-[#443710] cursor-pointer'
                            : 'border-[#1f444f] text-[#b7d4dc]'
                        }`}
                      >
                        {key.toUpperCase()} {p.attrs[key]}
                        {p.attributePoints ? ' +' : ''}
                      </button>
                    ))}
                  </div>

                  {/* Ammo Bar */}
                  <div className="px-3 py-1.5 bg-[#061115] border-b border-[#183640] text-[10px] text-[#9ec2cb] flex items-center justify-between shrink-0">
                    <span>
                      Ammo Reserves &middot; Arrows: <strong className="text-[#fde047]">{getActorAmmoCount(p, 'arrow')}</strong>
                      {' · '}Slugs: <strong className="text-[#e2e8f0]">{getActorAmmoCount(p, 'slug')}</strong>
                      {' · '}Cells: <strong className="text-[#38bdf8]">{getActorAmmoCount(p, 'cell')}</strong>
                    </span>
                    <span className="text-[#7fa4ad]">
                      Learned Styles: <strong className="text-[#86efac]">{learnedCount}/{skillIds.length}</strong>
                    </span>
                  </div>

                  {/* Body */}
                  <div className={`${isMutant ? 'grid grid-cols-2 divide-x divide-[#1f444f]' : 'flex flex-col'} flex-1 min-h-0`}>
                    {/* Weapon Styles Column */}
                    <div className="flex flex-col min-h-0">
                      <div className="px-3 py-1.5 bg-[#061115] border-b border-[#183640] text-[10px] font-bold uppercase tracking-[0.14em] text-[#93c5fd] shrink-0">
                        Skill Trees · costs rise deeper in each tree
                      </div>
                      <div className="flex-1 overflow-y-auto p-3 space-y-3">
                        {SKILL_TREE_ORDER.map((tree) => {
                          const ids = skillIds.filter((sid) => SKILL_DEFS[sid].tree === tree);
                          const have = ids.filter((sid) => p.skills?.includes(sid)).length;
                          return (
                            <div key={tree}>
                              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.14em] text-[#5eead4] mb-1">
                                <span>{SKILL_TREE_LABELS[tree]}</span>
                                <span className="text-[#7fa4ad] font-normal">{have}/{ids.length}</span>
                              </div>
                              <div className={isMutant ? 'space-y-1.5' : 'grid grid-cols-2 gap-1.5'}>
                        {ids.map((sid) => {
                          const def = SKILL_DEFS[sid];
                          const owned = Boolean(p.skills?.includes(sid));
                          const locked = !owned && !isSkillUnlockable(p, sid);
                          const canBuy = !owned && !locked && (p.skillPoints ?? 0) >= def.cost;
                          return (
                            <div
                              key={sid}
                              className={`p-2.5 border flex items-center justify-between gap-2.5 ${
                                owned
                                  ? 'bg-[#0b241b]/80 border-[#4ade80]/60'
                                  : 'bg-[#0a181e] border-[#1f444f]'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className={`text-xs font-bold ${owned ? 'text-[#86efac]' : 'text-[#fde047]'}`}>
                                    {def.name}
                                  </span>
                                  {def.requires && !owned && (
                                    <span className={`text-[9px] uppercase px-1.5 py-0.5 bg-[#061013] border border-[#1f444f] ${locked ? 'text-[#f87171]' : 'text-[#7fa4ad]'}`}>
                                      needs {SKILL_DEFS[def.requires].name}
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-[#9ec2cb] mt-1 leading-snug">{def.summary}</div>
                              </div>
                              <button
                                type="button"
                                disabled={!canBuy}
                                onClick={() => applyUpdate((prev) => performUnlockSkill(prev, sid))}
                                className={`px-2.5 py-1 border text-[10px] font-bold uppercase shrink-0 ${
                                  owned
                                    ? 'bg-[#0a1f18] border-[#4ade80]/50 text-[#86efac] cursor-default'
                                    : canBuy
                                      ? 'bg-[#173640] hover:bg-[#1f4a57] border-[#fde047] text-[#fef08a] cursor-pointer'
                                      : 'bg-[#081317] border-[#1b363e] text-[#4d6e75] cursor-not-allowed'
                                }`}
                              >
                                {owned ? 'Learned' : locked ? `Locked · ${def.cost} SP` : `${def.cost} SP`}
                              </button>
                            </div>
                          );
                        })}
                              </div>
                            </div>
                          );
                        })}
                        {/* Arts: taught only by their masters, after a trial (tobArts). */}
                        <div data-arts="1">
                          <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#fde047] mb-1">
                            Arts · taught by masters, never bought
                          </div>
                          {ARTS.map((art) => {
                            const known = p.arts?.includes(art.id);
                            const trial = game.quests.find((q) => q.kind === 'trial' && q.artId === art.id);
                            return (
                              <div key={art.id} className={`text-[11px] leading-snug py-0.5 ${known ? 'text-[#fef08a]' : 'text-[#5e8089]'}`}>
                                <span className="font-bold">{known ? art.name : trial ? art.name : '? ? ?'}</span>
                                {known
                                  ? ` · ${art.rule}`
                                  : trial
                                    ? ` · ${trial.completed ? `trial done: return to ${trial.giver}` : `trial ${trial.progress}/${trial.targetCount} for ${trial.giver}`}`
                                    : ' · a master somewhere knows it'}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Genome Evolution Column (Mutants Only) */}
                    {isMutant && (
                      <div className="flex flex-col min-h-0">
                        <div className="px-3 py-1.5 bg-[#061115] border-b border-[#183640] flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.14em] text-[#e879f9] shrink-0">
                          <span>Genome Evolution</span>
                          <span className="text-[#9ec2cb] normal-case tracking-normal font-normal">Rank Up: 1 MP · Manifest: 2 MP</span>
                        </div>
                        <div className="flex-1 overflow-y-auto p-3 grid grid-cols-2 gap-2 content-start">
                          {ALL_MUTATIONS.map((mid) => {
                            const def = MUTATION_DEFS[mid];
                            // Rank-ups buy base rank; Ego then bends mental mutations above or below it.
                            const rank = getBaseMutationRank(p, mid);
                            const effRank = getMutationRank(p, mid);
                            const owned = rank > 0;
                            const maxed = rank >= 5;
                            const morphLocked =
                              !owned &&
                              ((p.morphotype === 'chimera' && def.category !== 'physical') ||
                                (p.morphotype === 'esper' && def.category !== 'mental'));
                            const cost = owned ? 1 : 2;
                            const canSpend = !maxed && !morphLocked && (p.mutationPoints ?? 0) >= cost;
                            return (
                              <div
                                key={mid}
                                className={`p-2 border flex flex-col justify-between gap-2 ${
                                  owned
                                    ? 'bg-[#191026] border-[#c084fc]/70'
                                    : 'bg-[#09151b] border-[#1f3e47]'
                                }`}
                              >
                                <div>
                                  <div className="flex items-center justify-between gap-1">
                                    <span className={`text-[11px] font-bold truncate ${owned ? 'text-[#f0abfc]' : 'text-[#cbd5e1]'}`}>
                                      {def.name}
                                    </span>
                                    <span
                                      className="text-[10px] font-bold text-[#fde047] shrink-0"
                                      title={owned && effRank !== rank ? `Base rank ${rank}, effective rank ${effRank} from Ego` : undefined}
                                    >
                                      {owned ? `R${rank}/5` : 'Latent'}
                                      {owned && effRank !== rank && <span className="text-[#e879f9]"> (eff {effRank})</span>}
                                    </span>
                                  </div>
                                  <div className="text-[10px] text-[#9ec2cb] mt-0.5 leading-snug">{def.summary}</div>
                                </div>
                                <button
                                  type="button"
                                  disabled={!canSpend}
                                  onClick={() => applyUpdate((prev) => performUpgradeOrLearnMutation(prev, mid))}
                                  className={`w-full py-1 border text-[10px] font-bold uppercase ${
                                    maxed
                                      ? 'bg-[#120b1c] border-[#581c87] text-[#a855f7] cursor-default'
                                      : canSpend
                                        ? 'bg-[#2b1240] hover:bg-[#3f1b5e] border-[#e879f9] text-[#fae8ff] cursor-pointer'
                                        : 'bg-[#071115] border-[#1a343c] text-[#4d6e75] cursor-not-allowed'
                                  }`}
                                >
                                  {morphLocked ? 'Morph Locked' : maxed ? 'Max Rank' : owned ? 'Rank Up (1 MP)' : 'Manifest (2 MP)'}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Footer */}
                  <div className="px-3 py-1 border-t border-[#1f444f] bg-[#061115] text-[10px] text-[#6e929c] flex items-center justify-between shrink-0">
                    <span>Gain Skill Points &amp; Mutation Points on level-up or via Water-Sib instruction.</span>
                    <span>[ESC / K] Close</span>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Sultan Chronicle & Quests Modal */}
          {showJournal && !game.gameOver && (() => {
            const quests = game.quests || [];
            const mainQuest = quests.find((q) => q.kind === 'main');
            // The acts have cards of their own above the work list.
            const isAct = (q: TobQuest) => q.kind === 'main' || q.kind === 'act2' || q.kind === 'act3';
            const openWork = quests.filter((q) => !isAct(q) && !q.completed);
            const doneWork = quests.filter((q) => !isAct(q) && q.completed);
            const roadKit = p.level <= ROAD_KIT_MAX_LEVEL ? getRoadKit(game) : [];
            const kitDone = roadKit.filter((s) => s.done).length;
            const knownNames = getKnownNames(game);
            const here = { x: game.owX, y: game.owY };
            const closeJournal = () => {
              setAbandonConfirmId(null);
              setShowJournal(false);
            };
            /** Where the next step is, and the two things that can be done about it. */
            const questFooter = (q: TobQuest) => {
              const place = getQuestPlace(game, q);
              return (
                <>
                  {place && (
                    <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px]">
                      <span className="text-[#67e8f9]">
                        {place.name} ({place.x}, {place.y})
                        {(place.depth ?? 0) > 0 ? ` · Stratum -${place.depth}` : ''} · {describeWay(here, place)}
                      </span>
                      <span className="flex gap-1 shrink-0">
                        {game.viewMode === 'overworld' && (place.x !== here.x || place.y !== here.y) && (
                          <button
                            type="button"
                            onClick={() => {
                              closeJournal();
                              travelTo(place.x, place.y);
                            }}
                            className="px-1.5 bg-[#0a171c] hover:bg-[#13303a] border border-[#2f6370] font-bold text-[#99f6e4] cursor-pointer"
                          >
                            Travel
                          </button>
                        )}
                        <button
                          type="button"
                          title="Show or hide this quest's pennant on the overworld"
                          onClick={() => applyUpdate((prev) => performToggleQuestMarker(prev, q.id))}
                          className={`px-1.5 border font-bold cursor-pointer ${
                            q.unmarked
                              ? 'bg-[#0a171c] border-[#264b54] text-[#5e828a] hover:text-[#9ab7be]'
                              : 'bg-[#0c2a2b] border-[#5eead4]/70 text-[#ccfbf1] hover:bg-[#134244]'
                          }`}
                        >
                          {q.unmarked ? 'Off map' : 'On map'}
                        </button>
                      </span>
                    </div>
                  )}
                </>
              );
            };
            const sultans = game.sultans || [];
            // Lore = each Sultan's two deeds and its secrets.
            const loreFound = (game.discoveredLoreIds || []).filter((k) => k.startsWith('sultan-') || k.startsWith('secret-')).length;
            const loreTotal = sultans.length * (2 + SECRET_KINDS.length);
            return (
              <div
                className="absolute inset-0 bg-black/80 flex items-center justify-center z-20 p-3"
                onClick={closeJournal}
              >
                <div
                  className="relative w-full max-w-[1100px] h-full max-h-[640px] bg-[#08151a] border border-[#c084fc]/70 flex flex-col font-mono"
                  onClick={(e) => e.stopPropagation()}
                >
                  {renderCharTabs()}
                  {/* Header */}
                  <div className="flex items-center justify-between gap-3 px-3 py-1.5 border-b border-[#1f444f] shrink-0">
                    <div className="flex items-baseline gap-2.5 min-w-0">
                      <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#e9d5ff]">
                        {journalView === 'quests' ? 'Quests' : 'Journal · Chronicle of Sultans'}
                      </span>
                      <span className="text-[10px] text-[#7fa4ad]">
                        Open <strong className="text-[#fde047]">{openWork.length + (mainQuest && !mainQuest.completed ? 1 : 0)}</strong>
                        {' · '}
                        Finished <strong className="text-[#86efac]">{doneWork.length + (mainQuest?.completed ? 1 : 0)}</strong>
                        {' · '}
                        Lore <strong className="text-[#c084fc]">{loreFound}/{loreTotal}</strong>
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={closeJournal}
                      className="px-2 py-0.5 bg-[#0a171c] hover:bg-[#13303a] border border-[#2f6370] text-[10px] font-bold text-[#9ab7be] hover:text-white cursor-pointer"
                    >
                      [ESC / J]
                    </button>
                  </div>

                  {/* Body: the Quests tab or the Journal tab (chronicle of the Sultans) */}
                  <div className="grid grid-cols-1 flex-1 min-h-0">
                    {/* Quests Column */}
                    {journalView === 'quests' && (
                    <div className="flex flex-col min-h-0">
                      <div className="px-3 py-1.5 bg-[#061115] border-b border-[#183640] text-[10px] font-bold uppercase tracking-[0.14em] text-[#fde047] shrink-0">
                        Quests
                      </div>
                      <div className="flex-1 overflow-y-auto p-3 space-y-2">
                        {(() => {
                          const act3 = quests.find((q) => q.kind === 'act3');
                          if (!act3) return null;
                          const who = getKnownCounterSignatory(game);
                          return (
                            <div className={`p-2.5 border ${act3.completed ? 'bg-[#0b241b]/80 border-[#4ade80]/60' : 'bg-[#0b1d1f] border-[#2dd4bf]/60'}`}>
                              <div className="flex items-center justify-between gap-2">
                                <span className={`text-xs font-bold ${act3.completed ? 'text-[#86efac]' : 'text-[#5eead4]'}`}>{act3.title}</span>
                                <span className="text-[10px] uppercase tracking-wider text-[#99f6e4] shrink-0">
                                  Act III{act3.completed ? ' · done' : ''}
                                </span>
                              </div>
                              {getAct3StepsDone(act3.progress, isFloodRun(game) || Boolean(game.fugitive)).map((line) => (
                                <div key={line} className="text-[10px] leading-snug text-[#7aa89e] mt-1">✓ {line}</div>
                              ))}
                              <div className="text-[11px] leading-snug text-[#e2f1f8] mt-1">{getQuestTask(game, act3)}</div>
                              {who && <div className="text-[10px] text-[#fde68a] mt-1">The other party to the lease: {who}</div>}
                              {questFooter(act3)}
                            </div>
                          );
                        })()}
                        {(() => {
                          const act2 = quests.find((q) => q.kind === 'act2');
                          if (!act2) return null;
                          return (
                            <div className={`p-2.5 border ${act2.completed ? 'bg-[#0b241b]/80 border-[#4ade80]/60' : 'bg-[#0d1924] border-[#38bdf8]/60'}`}>
                              <div className="flex items-center justify-between gap-2">
                                <span className={`text-xs font-bold ${act2.completed ? 'text-[#86efac]' : 'text-[#38bdf8]'}`}>
                                  {act2.title}
                                </span>
                                <span className="text-[10px] uppercase tracking-wider text-[#7dd3fc] shrink-0">
                                  Act II{act2.completed ? ' · done' : ''}
                                </span>
                              </div>
                              {ACT2_STEP_DONE.slice(0, act2.progress).map((line) => (
                                <div key={line} className="text-[10px] leading-snug text-[#7aa89e] mt-1">✓ {line}</div>
                              ))}
                              <div className="text-[11px] leading-snug text-[#e2f1f8] mt-1">{getQuestTask(game, act2)}</div>
                              {questFooter(act2)}
                            </div>
                          );
                        })()}
                        {mainQuest && (
                          <div className={`p-2.5 border ${mainQuest.completed ? 'bg-[#0b241b]/80 border-[#4ade80]/60' : 'bg-[#191607] border-[#fde047]/60'}`}>
                            <div className="flex items-center justify-between gap-2">
                              <span className={`text-xs font-bold ${mainQuest.completed ? 'text-[#86efac]' : 'text-[#fde047]'}`}>
                                {mainQuest.title}
                              </span>
                              <span className="text-[10px] uppercase tracking-wider text-[#bfa94a] shrink-0">
                                Main quest{mainQuest.completed ? ' · done' : ''}
                              </span>
                            </div>
                            {MAIN_STEP_DONE.slice(0, mainQuest.progress).map((line) => (
                              <div key={line} className="text-[10px] leading-snug text-[#8c9a6e] mt-1">✓ {line}</div>
                            ))}
                            <div className="text-[11px] leading-snug text-[#f1ead0] mt-1">{getQuestTask(game, mainQuest)}</div>
                            {mainQuest.progress >= MAIN_STEP.NAMES && !mainQuest.completed && (
                              <div className="mt-1.5 flex gap-1 flex-wrap text-[10px]">
                                {sultans.filter((s) => s.historicSiteCoords).map((s) => {
                                  const known = knownNames.includes(s.index);
                                  return (
                                    <span
                                      key={s.index}
                                      className={`px-1.5 border ${known ? 'border-[#fde047]/70 text-[#fef08a]' : 'border-[#3a3a28] text-[#77785c]'}`}
                                    >
                                      {known ? `✓ ${s.name}` : 'Name unread'}
                                    </span>
                                  );
                                })}
                              </div>
                            )}
                            {questFooter(mainQuest)}
                          </div>
                        )}
                        {kitDone < roadKit.length && (
                          <div className="p-2.5 border border-[#1f444f] bg-[#0a181e]">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-[#7dd3fc]">Road kit</span>
                              <span className="text-[10px] text-[#7fa4ad]">{kitDone}/{roadKit.length} before a long road</span>
                            </div>
                            {roadKit.map((s) => (
                              <div key={s.id} className={`mt-1 text-[11px] leading-snug ${s.done ? 'text-[#5f8f78]' : 'text-[#b7d4dc]'}`}>
                                {s.done ? '✓' : '·'} {s.label} <span className="text-[10px] text-[#7fa4ad]">({s.status})</span>
                                {s.offer && (
                                  <span className="block pl-3 text-[10px] text-[#67e8f9]">
                                    {s.offer.seller}: {s.offer.item}, {s.offer.cost} dr
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                        {openWork.map((q) => {
                          const ready = isQuestReady(q);
                          return (
                            <div key={q.id} className={`p-2.5 border bg-[#0a181e] ${ready ? 'border-[#4ade80]/60' : 'border-[#1f444f]'}`}>
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-[#99f6e4]">{q.title}</span>
                                <span className={`text-[10px] font-bold shrink-0 ${ready ? 'text-[#86efac]' : 'text-[#5eead4]'}`}>
                                  {ready ? 'RETURN' : q.targetCount > 1 && q.kind !== 'errand' ? `${q.progress}/${q.targetCount}` : ''}
                                </span>
                              </div>
                              <div className="text-[11px] leading-snug text-[#b7d4dc] mt-1">{getQuestTask(game, q)}</div>
                              {questFooter(q)}
                              <div className="text-[10px] text-[#7fa4ad] mt-1.5 flex items-center justify-between gap-2">
                                <span>For {q.giver}</span>
                                <span className="flex items-center gap-2 shrink-0">
                                  <span className="text-[#38bdf8]">+{q.rewardDrams} dr · +{q.rewardXp} XP</span>
                                  {q.contract && (
                                    <button
                                      type="button"
                                      title={`Hand the work back: -${CONTRACT_ABANDON_REP} Water Guild rep`}
                                      onClick={() => {
                                        if (abandonConfirmId !== q.id) {
                                          setAbandonConfirmId(q.id);
                                          return;
                                        }
                                        setAbandonConfirmId(null);
                                        applyUpdate((prev) => performAbandonQuest(prev, q.id));
                                      }}
                                      className="px-1.5 bg-[#0a171c] hover:bg-[#2a1214] border border-[#7f3a3f] text-[#fca5a5] cursor-pointer"
                                    >
                                      {abandonConfirmId === q.id ? `Sure? (-${CONTRACT_ABANDON_REP} rep)` : 'Give up'}
                                    </button>
                                  )}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                        {openWork.length === 0 && (
                          <div className="text-[11px] text-[#6e929c] italic">
                            No other work. Townspeople with a teal pip have some to give.
                          </div>
                        )}
                        {doneWork.length > 0 && (
                          <div className="pt-1 space-y-0.5 text-[10px] text-[#5f8f78]">
                            <div className="uppercase tracking-wider">Finished</div>
                            {doneWork.map((q) => (
                              <div key={q.id}>✓ {q.title}</div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                    )}

                    {/* Sultan History Column */}
                    {journalView === 'chronicle' && (
                    <div className="flex flex-col min-h-0">
                      <div className="px-3 py-1.5 bg-[#061115] border-b border-[#183640] text-[10px] font-bold uppercase tracking-[0.14em] text-[#c084fc] shrink-0">
                        Seeded Sultan History
                      </div>
                      <div className="flex-1 overflow-y-auto p-3 space-y-2">
                        {sultans.map((s) => {
                          const has0 = (game.discoveredLoreIds || []).includes(`sultan-${s.index}-0`);
                          const has1 = (game.discoveredLoreIds || []).includes(`sultan-${s.index}-1`);
                          return (
                            <div
                              key={s.index}
                              className="p-2.5 bg-[#0a181e] border border-[#243d4f] space-y-1"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-[#fde047] truncate">
                                  {s.name} {s.epithet}
                                </span>
                                <span className="text-[10px] uppercase text-[#5eead4] shrink-0">{s.era}</span>
                              </div>
                              <div className="text-[10px] text-[#8cb0b8]">
                                Cult: <strong className="text-[#e4f1f3]">{getFactionDisplayName(s.faction, game.sultans)}</strong>
                                {' · '}
                                Relic: <span className="text-[#facc15]">{s.relicName}</span>
                                {s.historicSiteName && s.historicSiteCoords && (() => {
                                  const siteTile = game.overworld.find(
                                    (ot) => ot.x === s.historicSiteCoords!.x && ot.y === s.historicSiteCoords!.y
                                  );
                                  const charted = Boolean(siteTile?.historicSiteRevealed || siteTile?.visited);
                                  return (
                                    <span className="block text-[10px] text-[#67e8f9] mt-0.5">
                                      {charted
                                        ? `Historic Site Ω: ${s.historicSiteName} (${s.historicSiteCoords.x}, ${s.historicSiteCoords.y})`
                                        : 'Historic Site Ω: Uncharted — inspect Sultan Shrines or Codices to locate'}
                                      {s.domains?.length ? ` · ${s.domains.join(' / ')}` : ''}
                                    </span>
                                  );
                                })()}
                              </div>
                              <div className="text-[11px] leading-snug text-[#cfe4e8] pt-1 border-t border-[#16313a]">
                                {has0 ? s.deeds[0] : <span className="text-[#5d828a] italic">[Inspect a Sultan Shrine (&amp;) to uncover passage I]</span>}
                              </div>
                              <div className="text-[11px] leading-snug text-[#cfe4e8]">
                                {has1 ? s.deeds[1] : <span className="text-[#5d828a] italic">[Inspect a Sultan Shrine (&amp;) to uncover passage II]</span>}
                              </div>
                              {(() => {
                                const secrets = getSultanSecretsIn(game, s);
                                const known = secrets.filter((x) => (game.discoveredLoreIds || []).includes(x.key));
                                return (
                                  <div className="pt-1 border-t border-[#16313a] space-y-0.5">
                                    <div className="text-[10px] uppercase tracking-wider text-[#c084fc]">
                                      Secrets {known.length}/{secrets.length}
                                      {known.length < secrets.length && (
                                        <span className="normal-case tracking-normal text-[#5d828a] italic"> · bought from those you share water with</span>
                                      )}
                                    </div>
                                    {known.map((x) => (
                                      <div key={x.key} className="text-[11px] leading-snug text-[#e9d5ff]">
                                        {x.text}
                                      </div>
                                    ))}
                                  </div>
                                );
                              })()}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                    )}
                  </div>

                  {/* Footer */}
                  <div className="px-3 py-1 border-t border-[#1f444f] bg-[#061115] text-[10px] text-[#6e929c] flex items-center justify-between shrink-0">
                    <span>Inspect Sultan Shrines (&amp;) and Codices to chart Historic Sites (Ω) on the overworld.</span>
                    <span>[ESC / J] Close</span>
                  </div>
                </div>
              </div>
            );
          })()}

          {showFactions && !game.gameOver && (() => {
            const alliedCnt = DISPLAY_FACTIONS.filter((f) => (game.factionRep[f] ?? 0) >= 100).length;
            const friendlyCnt = DISPLAY_FACTIONS.filter((f) => {
              const r = game.factionRep[f] ?? 0;
              return r >= 50 && r < 100;
            }).length;
            const hostileCnt = DISPLAY_FACTIONS.filter((f) => (game.factionRep[f] ?? 0) < 0).length;
            const crimes = getCrimeRecord(game);
            const oathbroken = isPlayerOathbreaker(game);
            const crimeTotal = crimes.assaults + crimes.thefts + crimes.murders;
            return (
              <div
                className="absolute inset-0 bg-black/80 flex items-center justify-center z-20 p-3"
                onClick={() => setShowFactions(false)}
              >
                <div
                  className="relative w-full max-w-[1100px] h-full max-h-[640px] bg-[#08151a] border border-[#fde047]/70 flex flex-col font-mono"
                  onClick={(e) => e.stopPropagation()}
                >
                  {renderCharTabs()}
                  {/* Header */}
                  <div className="flex items-center justify-between gap-3 px-3 py-1.5 border-b border-[#1f444f] shrink-0">
                    <div className="flex items-baseline gap-2.5 min-w-0">
                      <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#fde047]">
                        Faction Standings ({DISPLAY_FACTIONS.length} Polities)
                      </span>
                      <span className="text-[10px] text-[#7fa4ad]">
                        <strong className="text-[#4ade80]">{alliedCnt}</strong> Allied
                        {' · '}
                        <strong className="text-[#5eead4]">{friendlyCnt}</strong> Friendly
                        {' · '}
                        <strong className="text-[#f87171]">{hostileCnt}</strong> Hostile
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowFactions(false)}
                      className="px-2 py-0.5 bg-[#0a171c] hover:bg-[#13303a] border border-[#2f6370] text-[10px] font-bold text-[#9ab7be] hover:text-white cursor-pointer"
                    >
                      [ESC / F]
                    </button>
                  </div>

                  {/* Phase 12.3: Oathbreaker brand & crime ledger */}
                  {(oathbroken || crimeTotal > 0) && (
                    <div className="px-3 py-1.5 border-b border-[#1f444f] bg-[#1a0a0d] flex items-center gap-3 flex-wrap text-[10px] shrink-0">
                      {oathbroken && (
                        <span
                          title="You slew a water-sib. Water Rituals are refused, traders gouge you, and bounty wardens ride the roads."
                          className="px-1.5 py-0.5 uppercase font-bold border border-[#ef4444] bg-[#2a0a0d] text-[#fca5a5] cursor-help"
                        >
                          Oathbreaker
                        </span>
                      )}
                      {crimeTotal > 0 && (
                        <span className="text-[#c9a3a3]">
                          Crimes seen: <strong className="text-[#fca5a5]">{crimes.murders}</strong> murder{crimes.murders === 1 ? '' : 's'}
                          {' · '}<strong className="text-[#fca5a5]">{crimes.assaults}</strong> assault{crimes.assaults === 1 ? '' : 's'}
                          {' · '}<strong className="text-[#fca5a5]">{crimes.thefts}</strong> theft{crimes.thefts === 1 ? '' : 's'}
                        </span>
                      )}
                      {oathbroken && (
                        <span className="text-[#8f6f6f] italic">No one in Tob will share water with you.</span>
                      )}
                    </div>
                  )}

                  {/* Body */}
                  <div className="flex-1 overflow-y-auto p-3">
                    <div className="grid grid-cols-2 gap-2">
                      {DISPLAY_FACTIONS.map((fid) => {
                        const rep = game.factionRep[fid] ?? 0;
                        const status = rep >= 100 ? 'Allied' : rep >= 50 ? 'Friendly' : rep >= 0 ? 'Neutral' : 'Hostile';
                        const cls =
                          rep >= 100
                            ? 'text-[#4ade80]'
                            : rep >= 50
                              ? 'text-[#5eead4]'
                              : rep >= 0
                                ? 'text-[#38bdf8]'
                                : 'text-[#f87171]';
                        const barColor =
                          rep >= 100 ? '#4ade80' : rep >= 50 ? '#5eead4' : rep >= 0 ? '#38bdf8' : '#f87171';
                        const barPct = Math.max(0, Math.min(100, Math.round(((rep + 100) / 200) * 100)));
                        const ritual = FACTION_RITUAL_PROTOCOLS[fid];
                        return (
                          <div
                            key={fid}
                            className="px-3 py-2 bg-[#0a181e] border border-[#1d3f49] flex flex-col gap-1.5"
                          >
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="font-bold text-[#e4f1f3] truncate">
                                {getFactionDisplayName(fid, game.sultans)}
                              </span>
                              <span className={`text-[11px] font-bold shrink-0 ${cls}`}>
                                {rep <= PATROL_HATRED_THRESHOLD && fid !== 'merchants' ? 'Hunting you' : status} ({rep >= 0 ? `+${rep}` : rep})
                              </span>
                            </div>
                            <div className="relative w-full h-1 bg-[#061013]">
                              <div className="absolute left-1/2 top-0 bottom-0 w-px bg-[#2f6370]" />
                              <div
                                className="h-full"
                                style={{ width: `${barPct}%`, backgroundColor: barColor }}
                              />
                            </div>
                            <div className="text-[10px] text-[#7ea1aa] uppercase tracking-wider">
                              Water Ritual: <span className="text-[#b7d4dc]">{ritual?.liquid ?? 'water'}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Footer */}
                  <div className="px-3 py-1 border-t border-[#1f444f] bg-[#061115] text-[10px] text-[#6e929c] flex items-center justify-between shrink-0">
                    <span title="Legendary kills, rituals, quests and crimes move standing. Killing those already hostile to you costs nothing.">
                      Hostile &lt; 0 · Friendly 50+ · Allied 100+ · Hunted on the road at {PATROL_HATRED_THRESHOLD} · Grudges ease {GRUDGE_FADE_PER_DAY} a day
                    </span>
                    <span>[ESC / F] Close</span>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Phase 22: Message Log tab of the character window: the whole kept log, stamped with day and hour. */}
          {showLog && !game.gameOver && (
            <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-20 p-3" onClick={() => setShowLog(false)}>
              <div
                className="relative w-full max-w-[1100px] h-full max-h-[640px] bg-[#08151a] border border-[#7fa4ad]/70 flex flex-col font-mono"
                onClick={(e) => e.stopPropagation()}
              >
                {renderCharTabs()}
                <div className="flex items-center justify-between gap-3 px-3 py-1.5 border-b border-[#1f444f] shrink-0">
                  <div className="flex items-baseline gap-2.5 min-w-0">
                    <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#d7eef2]">Message Log</span>
                    <span className="text-[10px] text-[#7fa4ad]">
                      {game.logs.length} entries kept · newest at the bottom
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowLog(false)}
                    className="px-2 py-0.5 bg-[#0a171c] hover:bg-[#13303a] border border-[#2f6370] text-[10px] font-bold text-[#9ab7be] hover:text-white cursor-pointer"
                  >
                    [ESC]
                  </button>
                </div>
                <div ref={logModalRef} data-testid="tob-log-modal" className="flex-1 min-h-0 overflow-y-auto px-3 py-2 space-y-[3px] text-[11px] leading-[15px]">
                  {game.logs.map((entry, i) => {
                    const t = getTobTime(entry.turn);
                    const prevT = i > 0 ? getTobTime(game.logs[i - 1].turn) : null;
                    const newDay = !prevT || prevT.day !== t.day;
                    return (
                      <React.Fragment key={entry.id}>
                        {newDay && (
                          <div className="pt-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#4a7c87] border-b border-[#16333b]">
                            Day {t.day}
                          </div>
                        )}
                        <div className={`flex gap-2 ${LOG_TONE_CLASS[entry.tone]}`}>
                          <span className="shrink-0 w-[42px] text-[#4a7c87] tabular-nums">{t.hhmm}</span>
                          <span className="min-w-0">{entry.text}</span>
                        </div>
                      </React.Fragment>
                    );
                  })}
                </div>
                <div className="px-3 py-1 border-t border-[#1f444f] bg-[#061115] text-[10px] text-[#6e929c] flex items-center justify-between shrink-0">
                  <span>The pilgrim remembers the last 140 things that happened.</span>
                  <span>[ / ] tabs · [ESC] Close</span>
                </div>
              </div>
            </div>
          )}

          {showInventory && !game.gameOver && (() => {
            const fitsCount = (part: InvPart) =>
              p.inventory.filter((it) => !it.unidentified && it.slot === part.slot).length;
            const tinkerRow = (
              key: string,
              label: string,
              effect: string,
              cost: { bitsCost: number; tier: string },
              bar: string | null,
              about: string,
              run: () => void
            ) => (
              <button
                key={key}
                type="button"
                disabled={Boolean(bar)}
                title={bar ? `${bar}. ${about}` : about}
                onClick={run}
                className={`flex items-center gap-2 px-1.5 py-px text-[10px] text-left border ${
                  bar
                    ? 'bg-[#071216] border-[#18333b] text-[#5b7d86] cursor-not-allowed'
                    : 'bg-[#0b2028] hover:bg-[#153a47] border-[#38bdf8]/70 text-[#bae6fd] cursor-pointer'
                }`}
              >
                <span className="font-bold shrink-0">{label}</span>
                <span className="truncate opacity-80">{effect}</span>
                <span className={`ml-auto shrink-0 ${bar ? '' : 'text-[#fde047]'}`}>
                  {cost.bitsCost}b {cost.tier}
                </span>
              </button>
            );
            const renderItemDetail = (it: TobItem, inPack: boolean) => (
              <div className="flex flex-col gap-2">
                <div>
                  <div className="text-sm font-bold leading-tight" style={{ color: it.unidentified ? '#e879f9' : it.color }}>
                    <span className="mr-1.5">{it.unidentified ? '?' : it.glyph}</span>
                    {it.unidentified ? it.unidentifiedName || 'Strange Artifact' : it.name}
                  </div>
                  <div className="text-[10px] uppercase tracking-wider text-[#5eead4] mt-0.5">
                    {packCategory(it)}
                    {it.slot ? ` · ${it.slot}` : ''} · {getItemWeight(it)}# · {it.valueDrams}$
                  </div>
                </div>
                <div className="text-xs leading-relaxed text-[#cfe3e8]">
                  {it.unidentified ? 'An unidentified artifact. Examine it to learn what it is.' : itemBlurb(it)}
                  {!it.unidentified && it.powerCell && (
                    <span className="ml-1.5 text-[#38bdf8] font-bold">
                      [{POWER_CELL_DEFS[it.powerCell].label}: {it.cellCharge ?? 0}]
                    </span>
                  )}
                </div>
                {inPack && renderGearComparison(it, p)}
                {inPack && isVesselItem(it) && (() => {
                  const vdef = VESSEL_DEFS[it.vesselKind];
                  const held = getVesselDrams(it);
                  const cap = getVesselCapacity(it);
                  const liq = held > 0 && it.liquidKind ? it.liquidKind : null;
                  const volatile = liq ? isVolatileLiquid(liq) : false;
                  const btn = 'px-2 py-1 border text-[10px] font-bold uppercase cursor-pointer disabled:cursor-not-allowed disabled:opacity-40';
                  const local = game.viewMode === 'local';
                  return (
                    <div className="flex flex-col gap-1.5 pt-1.5 border-t border-[#16313a]">
                      <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider">
                        <span className="px-1 border border-[#2f6370] text-[#9ec2cb]">{vdef.label}</span>
                        <span className="px-1 border border-[#2f6370] text-[#9ec2cb]">{vdef.trait}</span>
                        {liq && (
                          <span
                            className={`px-1 border ${volatile ? 'border-[#f97316] text-[#fdba74]' : 'border-[#22c55e] text-[#86efac]'}`}
                          >
                            {volatile ? 'volatile' : 'safe'}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-xs">
                        <span
                          className="w-3 h-3 shrink-0 border border-[#2f6370]"
                          style={{ backgroundColor: liq ? LIQUID_COLORS[liq] : 'transparent' }}
                        />
                        <span className="text-[#cfe3e8]">{liq ? LIQUID_DEFS[liq].label : 'Empty'}</span>
                        <span className="ml-auto text-[#67e8f9] font-bold">
                          {held}/{cap} dr
                        </span>
                      </div>
                      <div className="h-1 w-full bg-[#061013]">
                        <div
                          className="h-full"
                          style={{ width: `${cap > 0 ? Math.round((held / cap) * 100) : 0}%`, backgroundColor: liq ? LIQUID_COLORS[liq] : '#1f444f' }}
                        />
                      </div>
                      <div className="text-[10px] text-[#7fa4ad]">
                        Holds: {vdef.safe.map((k) => LIQUID_DEFS[k].shortLabel).join(', ')}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <button type="button" onClick={() => fillVesselAction(it)} disabled={held >= cap}
                          className={`${btn} bg-[#0e2a33] hover:bg-[#164250] border-[#38bdf8] text-[#bae6fd]`}>
                          <span className="text-[#fde047]">F</span> Fill
                        </button>
                        <button type="button" onClick={() => drinkVessel(it)} disabled={!liq}
                          className={`${btn} ${drinkConfirmId === it.id ? 'bg-[#3a1212] border-[#f87171] text-[#fecaca]' : 'bg-[#0e2a24] hover:bg-[#164238] border-[#4ade80] text-[#bbf7d0]'}`}>
                          <span className="text-[#fde047]">D</span> {drinkConfirmId === it.id ? 'Confirm Drink' : 'Drink'}
                        </button>
                        <button type="button" onClick={() => pourVesselAction(it)} disabled={!liq || !local}
                          className={`${btn} bg-[#0e2a33] hover:bg-[#164250] border-[#5eead4] text-[#ccfbf1]`}>
                          <span className="text-[#fde047]">P</span> Pour
                        </button>
                        <button type="button" onClick={() => beginSplashTargeting(it.id)} disabled={!liq || !local}
                          className={`${btn} bg-[#2a1a0e] hover:bg-[#402612] border-[#fb923c] text-[#fed7aa]`}>
                          <span className="text-[#fde047]">S</span> {vdef.shatters ? `Throw (${PHIAL_THROW_RANGE})` : `Splash (${SPLASH_RANGE})`}
                        </button>
                      </div>
                    </div>
                  );
                })()}
                {inPack && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {!isVesselItem(it) && itemPrimaryLabel(it) && (
                      <button
                        type="button"
                        onClick={() => doItemPrimary(it)}
                        className="px-2 py-1 bg-[#0e2a24] hover:bg-[#164238] border border-[#4ade80] text-[10px] font-bold uppercase text-[#bbf7d0] cursor-pointer"
                      >
                        <span className="text-[#fde047]">⏎</span> {itemPrimaryLabel(it)}
                      </button>
                    )}
                    {canScrap(it) && (
                      <button
                        type="button"
                        onClick={() => applyUpdate((prev) => performDisassembleItem(prev, it.id))}
                        title={(() => {
                          const y = computeDisassembleYield(it.valueDrams);
                          return `Scrap for ${y.bits} bits and ${y.tierCount} ${y.tier} salvage`;
                        })()}
                        className="px-2 py-1 bg-[#1e1528] hover:bg-[#312142] border border-[#7e22ce] text-[10px] font-bold uppercase text-[#d8b4fe] cursor-pointer"
                      >
                        <span className="text-[#fde047]">X</span> Scrap
                      </button>
                    )}
                    {canScrap(it) && !it.unidentified && (
                      <button
                        type="button"
                        disabled={Boolean(getReverseEngineerBar(p, it))}
                        onClick={() => applyUpdate((prev) => performReverseEngineerItem(prev, it.id))}
                        title={getReverseEngineerBar(p, it) ?? 'Destroy it to learn how to build it (+25 XP, salvage but no bits)'}
                        className="px-2 py-1 bg-[#0e222a] hover:bg-[#163642] border border-[#22d3ee] text-[10px] font-bold uppercase text-[#a5f3fc] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <span className="text-[#fde047]">R</span> RevEng
                      </button>
                    )}
                  </div>
                )}
                {!it.unidentified && canHoldPowerCell(it) && (
                  <div className="flex flex-col gap-0.5 pt-1.5 border-t border-[#16313a]" data-cell-panel="1">
                    <span className="text-[10px] text-[#7fa4ad]">
                      Power cell: {it.powerCell ? `${POWER_CELL_DEFS[it.powerCell].label}, ${it.cellCharge ?? 0} of ${POWER_CELL_DEFS[it.powerCell].maxCharge} charge` : 'none'}
                    </span>
                    {(Object.keys(POWER_CELL_DEFS) as PowerCellKind[]).map((ck) => {
                      const def = POWER_CELL_DEFS[ck];
                      const bar = getPowerCellBar(p, ck);
                      return tinkerRow(ck, def.label, `${def.maxCharge} charge`, def, bar, 'Replaces the cell inside and any charge left in it', () =>
                        applyUpdate((prev) => performSwapPowerCell(prev, it.id, ck))
                      );
                    })}
                  </div>
                )}
                {it.kind === 'weapon' && !it.unidentified && (
                  <div className="flex flex-col gap-0.5 pt-1.5 border-t border-[#16313a]" data-mod-panel="1">
                    <span className="text-[10px] text-[#7fa4ad]">Mods ({getItemMods(it).length}/3)</span>
                    {getItemMods(it).map((m) => (
                      <div key={m} className="flex gap-2 px-1.5 text-[10px] text-[#5eead4]" title={WEAPON_MOD_DEFS[m].summary}>
                        <span className="font-bold">{WEAPON_MOD_DEFS[m].label}</span>
                        <span className="text-[#9ec2cb]">{WEAPON_MOD_DEFS[m].effect}</span>
                      </div>
                    ))}
                    {getItemMods(it).length < 3 &&
                      UI_MOD_ORDER.filter((m) => !getItemMods(it).includes(m)).map((m) => {
                        const mDef = WEAPON_MOD_DEFS[m];
                        return tinkerRow(m, mDef.label, mDef.effect, mDef, getModBar(p, it, m), mDef.summary, () => {
                          if (inPack) setInvFollowId(it.id);
                          applyUpdate((prev) => performModItem(prev, it.id, m));
                        });
                      })}
                  </div>
                )}
              </div>
            );
            const paneHead = (label: string, active: boolean, right?: React.ReactNode) => (
              <div
                className={`flex items-center justify-between px-2.5 py-1 border-b text-[11px] font-bold uppercase tracking-[0.16em] shrink-0 ${
                  active ? 'bg-[#10282f] border-[#5eead4]/60 text-[#5eead4]' : 'bg-[#0a171c] border-[#1f444f] text-[#7fa4ad]'
                }`}
              >
                <span>{label}</span>
                {right}
              </div>
            );
            const overloaded = carryWt > carryCap;
            return (
              <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-20 p-3" onClick={() => setShowInventory(false)}>
                <div
                  className="relative w-full max-w-[1100px] h-full max-h-[640px] bg-[#08151a] border border-[#5eead4]/70 flex flex-col font-mono"
                  onClick={(e) => e.stopPropagation()}
                >
                  {renderCharTabs()}
                  {/* Header: tabs + currencies */}
                  <div className="flex items-center justify-between gap-3 px-3 py-1.5 border-b border-[#1f444f] shrink-0">
                    <div className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-[0.14em]">
                      {(
                        [
                          ['gear', 'Equipment & Inventory'],
                          ['tinker', 'Tinkering'],
                        ] as const
                      ).map(([id, label]) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setInvTab(id)}
                          className={`px-2.5 py-1 border cursor-pointer ${
                            invTab === id
                              ? 'bg-[#13303a] border-[#5eead4] text-[#ccfbf1]'
                              : 'bg-[#0a171c] border-[#1f444f] text-[#7fa4ad] hover:border-[#2f6370]'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                      <span className="ml-1 text-[10px] text-[#5e8089] normal-case tracking-normal">[T] switch</span>
                    </div>
                    <div className="flex items-center gap-3 text-[11px]">
                      <span className="text-[#38bdf8]">{p.waterDrams}$</span>
                      <span className="text-[#c084fc]">
                        Bits {p.bits ?? 0}{' '}
                        <span className="text-[#7fa4ad]" title="Salvage by grade, from scrapped gear: A is common, D the finest. A finer piece can stand in for a coarser one.">
                          [A{p.bitLocker?.A ?? 0} B{p.bitLocker?.B ?? 0} C{p.bitLocker?.C ?? 0} D{p.bitLocker?.D ?? 0}]
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowInventory(false)}
                        className="font-bold text-[#9ab7be] hover:text-white cursor-pointer"
                      >
                        [Esc] Close
                      </button>
                    </div>
                  </div>

                  {invTab === 'gear' ? (
                    <div className="flex-1 min-h-0 flex">
                      {/* LEFT: body diagram, head to toe (Phase 23) */}
                      <div
                        className={`w-[400px] shrink-0 flex flex-col min-h-0 border-r ${invPane === 'equip' ? 'border-[#5eead4]/40' : 'border-[#1f444f]'}`}
                        onMouseDown={() => setInvPane('equip')}
                      >
                        {paneHead('Body', invPane === 'equip', <span className="normal-case tracking-normal font-normal text-[#7fa4ad]">{equipRows.length} slots</span>)}
                        <div className="flex items-center gap-2.5 px-2.5 py-1.5 border-b border-[#16313a] shrink-0">
                          <div className="border border-[#1f444f] bg-[#050d10] p-1">
                            <PilgrimPortrait actor={p} size={34} />
                          </div>
                          <div className="min-w-0 text-[11px] leading-tight">
                            <div className="text-[#fde047] font-bold truncate">{p.name}</div>
                            <div className="text-[#9ec2cb] mt-0.5">
                              <span className="text-[#5eead4]">AV</span> {av} · <span className="text-[#5eead4]">DV</span> {dv} · <span className="text-[#c084fc]">MA</span> {ma} · <span className="text-[#f87171]">HP</span> {p.hp}/{p.maxHp}
                            </div>
                          </div>
                        </div>
                        {/* Every weapon that swings, not just the main hand */}
                        <div className="px-2.5 py-1 border-b border-[#16313a] shrink-0 text-[11px] leading-[15px]" title={weaponsTitle}>
                          {weapons.map((w, i) => (
                            <div key={i} className="flex items-center gap-2">
                              <span className={`min-w-0 truncate ${i === 0 ? 'text-[#fde68a]' : 'text-[#c9b27a]'}`}>{w.name}</span>
                              <span className="ml-auto shrink-0 text-[#9ec2cb]">
                                PV<span className="text-[#5eead4]">{w.pv}</span> {formatDice(w)}
                              </span>
                            </div>
                          ))}
                        </div>
                        <div className="flex-1 min-h-0 overflow-y-auto pb-1" data-body-diagram="1">
                          {bodyRegions.map((r) => {
                            const thrown = r.id === 'thrown' ? p.inventory.filter((it) => it.grenadeKind && !it.unidentified) : [];
                            return (
                              <div key={r.id} data-body-region={r.id}>
                                <div className="flex items-center gap-2 px-2.5 pt-1 text-[9px] font-bold uppercase tracking-[0.18em] text-[#5e8089]">
                                  <span>{r.label}</span>
                                  <span className="flex-1 border-b border-[#16313a]" />
                                  {r.parts.length > 1 && <span className="font-normal tracking-normal">{r.parts.length}</span>}
                                </div>
                                {r.parts.map((part) => {
                                  const i = equipRows.findIndex((row) => row.part.id === part.id);
                                  const isCur = invPane === 'equip' && i === eqIdx;
                                  return (
                                    <div
                                      key={part.id}
                                      data-inv-cursor={isCur ? '1' : undefined}
                                      data-body-part={part.id}
                                      onMouseEnter={() => {
                                        setInvPane('equip');
                                        setInvEquipIdx(i);
                                      }}
                                      onClick={() => (part.equipped && !part.severed ? openItemPopup(part.equipped, part.id) : openSwap(part))}
                                      className={`flex items-center gap-1 pl-4 pr-2 py-[2px] text-xs cursor-pointer border-l-2 ${
                                        isCur ? 'bg-[#12303a] border-[#fde047]' : i === eqIdx ? 'bg-[#0c1f25] border-transparent' : 'border-transparent hover:bg-[#0c2026]'
                                      }`}
                                    >
                                      <span className={`shrink-0 ${part.severed ? 'text-[#ef4444] line-through' : isCur ? 'text-[#ecfeff]' : 'text-[#7fa4ad]'}`}>
                                        {part.label}
                                      </span>
                                      <span className="flex-1 border-b border-dotted border-[#16313a] mx-1 translate-y-[3px]" />
                                      {part.severed ? (
                                        <span className="text-[10px] font-bold text-[#ef4444] shrink-0">SEVERED{part.regrowTurns > 0 ? ` ${part.regrowTurns}t` : ''}</span>
                                      ) : part.equipped ? (
                                        <>
                                          {part.equipped.rusted && (
                                            <span className="px-1 border border-[#c2410c] text-[9px] font-bold text-[#fdba74] shrink-0" title={describeRustPenalty(part.equipped)}>
                                              RUST
                                            </span>
                                          )}
                                          <span className="truncate font-bold max-w-[190px]" style={{ color: part.equipped.color }}>
                                            {part.equipped.name}
                                          </span>
                                        </>
                                      ) : (
                                        <span className="text-[#3b6570] shrink-0">-</span>
                                      )}
                                    </div>
                                  );
                                })}
                                {r.id === 'floating' && r.parts.length === 0 && (
                                  <div className="pl-4 pr-2 py-[2px] text-[11px] text-[#3b6570] italic">Nothing floats beside you.</div>
                                )}
                                {r.id === 'thrown' &&
                                  (thrown.length === 0 ? (
                                    <div className="pl-4 pr-2 py-[2px] text-[11px] text-[#3b6570] italic">No grenades in the pack.</div>
                                  ) : (
                                    thrown.map((it) => (
                                      <div
                                        key={it.id}
                                        onClick={() => beginGrenadeTargeting(it.id)}
                                        title="Aim and throw"
                                        className="flex items-center gap-1 pl-4 pr-2 py-[2px] text-xs cursor-pointer border-l-2 border-transparent hover:bg-[#0c2026]"
                                      >
                                        <span className="truncate font-bold" style={{ color: it.color }}>
                                          {it.name}
                                        </span>
                                        <span className="ml-auto shrink-0 text-[10px] text-[#fde047]">Aim</span>
                                      </div>
                                    ))
                                  ))}
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* RIGHT: the pack, nine collapsible sections (Phase 23) */}
                      <div className="flex-1 min-w-0 flex flex-col min-h-0" onMouseDown={() => setInvPane('pack')}>
                        {paneHead(
                          'Pack',
                          invPane === 'pack',
                          (() => {
                            const junkCount = p.inventory.filter(isScrapJunk).length;
                            return (
                              <span className="flex items-center gap-2 normal-case tracking-normal font-normal text-[#7fa4ad]">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    applyUpdate((prev) => performToggleAutoLootFilter(prev));
                                  }}
                                  title="Toggle whether Auto-Explore (O) skips heavy (>= 8#) mundane armor & weapons"
                                  className={`px-1.5 py-0.5 border text-[10px] font-bold cursor-pointer ${
                                    game.autoLootSkipHeavy
                                      ? 'bg-[#102b35] border-[#38bdf8]/60 text-[#7dd3fc]'
                                      : 'bg-[#08151a] border-[#1f444f] text-[#7fa4ad] hover:text-[#cfe3e8]'
                                  }`}
                                >
                                  Auto-Loot: {game.autoLootSkipHeavy ? 'Light' : 'All'}
                                </button>
                                {junkCount > 0 && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      applyUpdate((prev) => performScrapAllJunk(prev));
                                    }}
                                    title={`Scrap all unmodded, identified, non-relic, non-quest gear in pack (spares relics, quests, unidentified, modded & utility items, crysteel, zetachrome, and anything worth ${SCRAP_JUNK_MAX_VALUE}+ drams)`}
                                    className="px-1.5 py-0.5 bg-[#20132e] hover:bg-[#2f1c45] border border-[#c084fc]/60 text-[10px] font-bold text-[#e9d5ff] cursor-pointer"
                                  >
                                    Scrap Junk ({junkCount})
                                  </button>
                                )}
                                <span>
                                  {p.inventory.length} items · {carryWt}/{carryCap}#
                                </span>
                              </span>
                            );
                          })()
                        )}
                        <div className="flex-1 min-h-0 overflow-y-auto py-1" data-pack-list="1">
                          {packRows.length === 0 && <div className="px-3 py-2 text-xs text-[#5d828a] italic">Your pack is empty.</div>}
                          {packRows.map((row, i) => {
                            const isCur = invPane === 'pack' && i === pkIdx;
                            if (row.kind === 'head') {
                              const shut = packCollapsed.includes(row.sec.id);
                              return (
                                <div
                                  key={`sec-${row.sec.id}`}
                                  data-inv-cursor={isCur ? '1' : undefined}
                                  data-pack-section={row.sec.id}
                                  onMouseEnter={() => {
                                    setInvPane('pack');
                                    setInvPackIdx(i);
                                  }}
                                  onClick={() => togglePackSection(row.sec.id)}
                                  className={`flex items-center gap-2 px-3 pt-1.5 pb-0.5 text-[10px] font-bold uppercase tracking-[0.16em] cursor-pointer border-l-2 ${
                                    isCur ? 'bg-[#12303a] border-[#fde047] text-[#ccfbf1]' : 'border-transparent text-[#5e8089] hover:text-[#9ec2cb]'
                                  }`}
                                >
                                  <span className="w-3 text-center">{shut ? '▸' : '▾'}</span>
                                  <span>{row.sec.label}</span>
                                  <span className="font-normal tracking-normal">({row.sec.items.length})</span>
                                  <span className="ml-auto font-normal tracking-normal">{row.sec.weight}#</span>
                                </div>
                              );
                            }
                            const it = row.it;
                            return (
                              <div
                                key={it.id}
                                data-inv-cursor={isCur ? '1' : undefined}
                                data-pack-item={it.id}
                                onMouseEnter={() => {
                                  setInvPane('pack');
                                  setInvPackIdx(i);
                                }}
                                onClick={() => openItemPopup(it)}
                                className={`flex items-center gap-2 pl-7 pr-3 py-[2px] text-xs cursor-pointer border-l-2 ${
                                  isCur ? 'bg-[#12303a] border-[#fde047]' : i === pkIdx ? 'bg-[#0c1f25] border-transparent' : 'border-transparent hover:bg-[#0c2026]'
                                }`}
                              >
                                <span className="w-4 text-center font-bold shrink-0" style={{ color: it.unidentified ? '#e879f9' : it.color }}>
                                  {it.glyph}
                                </span>
                                <span className="truncate" style={{ color: it.unidentified ? '#e879f9' : isCur ? '#ecfeff' : '#b7d6de' }}>
                                  {it.unidentified ? `? ${it.unidentifiedName || 'Strange Artifact'}` : it.name}
                                </span>
                                {it.rusted && (
                                  <span className="px-1 border border-[#c2410c] text-[9px] font-bold text-[#fdba74] shrink-0" title={describeRustPenalty(it)}>
                                    RUST
                                  </span>
                                )}
                                {isVesselItem(it) && (
                                  <span
                                    className="ml-auto w-2 h-2 shrink-0 border border-[#2f6370]"
                                    title={it.liquidKind ? LIQUID_DEFS[it.liquidKind].label : 'Empty'}
                                    style={{ backgroundColor: it.liquidKind && getVesselDrams(it) > 0 ? LIQUID_COLORS[it.liquidKind] : 'transparent' }}
                                  />
                                )}
                                <span className={`${isVesselItem(it) ? '' : 'ml-auto '}shrink-0 text-[10px] text-[#67e8f9]`}>{itemStatLine(it)}</span>
                                <span className="w-10 text-right shrink-0 text-[11px] text-[#7fa4ad]">{getItemWeight(it)}#</span>
                              </div>
                            );
                          })}
                        </div>
                        {/* What the cursor is on, in brief; ⏎ opens everything about it */}
                        {(() => {
                          const focus = invPane === 'equip' ? cursorPart?.equipped ?? null : cursorItem;
                          return (
                            <div className="px-3 py-1 border-t border-[#1f444f] shrink-0 h-[46px] text-[11px] leading-snug overflow-hidden" data-inv-brief="1">
                              {focus ? (
                                <>
                                  <span className="font-bold" style={{ color: focus.unidentified ? '#e879f9' : focus.color }}>
                                    {focus.unidentified ? focus.unidentifiedName || 'Strange Artifact' : focus.name}
                                  </span>
                                  <span className="text-[#67e8f9]"> {itemStatLine(focus)}</span>
                                  {focus.rusted && <span className="text-[#fdba74]"> · rusted: {describeRustPenalty(focus)}</span>}
                                  <span className="block truncate text-[#9ec2cb]">{focus.unidentified ? 'An unidentified artifact.' : itemBlurb(focus)}</span>
                                </>
                              ) : (
                                <span className="text-[#5e8089] italic">
                                  {invPane === 'pack' && cursorRow?.kind === 'head' ? 'Enter folds or opens this section.' : 'Nothing here.'}
                                </span>
                              )}
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  ) : (
                    /* TINKERING tab */
                    <div className="flex-1 min-h-0 flex">
                      <div className="flex-1 min-w-0 flex flex-col min-h-0 border-r border-[#1f444f]">
                        {paneHead(
                          'Fabricate from bits',
                          true,
                          <span className="normal-case tracking-normal font-normal text-[#7fa4ad]">scrap gear with [X] for more bits</span>
                        )}
                        <div className="flex-1 min-h-0 overflow-y-auto py-1">
                          {TINKER_RECIPES.map((rec, i) => {
                            const gate = canCraftTinkerRecipe(p, rec);
                            const canMake = gate.ok;
                            const known = gate.schematicKnown;
                            const intMet = getActorEffectiveInt(p) >= rec.minInt;
                            const isCur = i === tkIdx;
                            return (
                              <div
                                key={rec.id}
                                data-inv-cursor={isCur ? '1' : undefined}
                                onMouseEnter={() => setInvTinkerIdx(i)}
                                onClick={() => canMake && applyUpdate((prev) => performCraftTinkerItem(prev, rec.id))}
                                className={`flex items-center gap-2 px-3 py-1 text-xs cursor-pointer border-l-2 ${
                                  isCur ? 'bg-[#12303a] border-[#fde047]' : 'border-transparent hover:bg-[#0c2026]'
                                } ${canMake ? '' : 'opacity-50'}`}
                              >
                                <span className={isCur ? 'text-[#ecfeff] font-bold' : known ? 'text-[#d8b4fe]' : 'text-[#7fa4ad]'}>
                                  {known ? rec.name : `[LOCKED] ${rec.name}`}
                                </span>
                                {!known ? (
                                  <span className="ml-auto text-[10px] text-[#fbbf24]">
                                    NEEDS DISK · T{rec.tinkerTier}
                                  </span>
                                ) : (
                                  <span className={`ml-auto text-[10px] ${intMet ? 'text-[#7fa4ad]' : 'text-[#f87171]'}`}>
                                    T{rec.tinkerTier} · INT {rec.minInt}
                                  </span>
                                )}
                                <span className="text-[#fde047] w-7 text-right">{rec.bitsCost}b</span>
                              </div>
                            );
                          })}
                          <div className="px-3 pt-2 pb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#22d3ee]">
                            Your blueprints ({blueprints.length})
                          </div>
                          {blueprints.length === 0 && (
                            <div className="px-3 pb-1 text-[11px] text-[#5e8089] italic">
                              Reverse engineer a weapon or a piece of armour with [R] to learn how to build it.
                            </div>
                          )}
                          {blueprints.map((bp, j) => {
                            const i = TINKER_RECIPES.length + j;
                            const isCur = i === tkIdx;
                            const bar = getBlueprintBar(p, bp);
                            return (
                              <div
                                key={bp.name}
                                data-inv-cursor={isCur ? '1' : undefined}
                                data-blueprint={bp.name}
                                title={bar ?? undefined}
                                onMouseEnter={() => setInvTinkerIdx(i)}
                                onClick={() => !bar && applyUpdate((prev) => performBuildBlueprint(prev, bp.name))}
                                className={`flex items-center gap-2 px-3 py-1 text-xs cursor-pointer border-l-2 ${
                                  isCur ? 'bg-[#12303a] border-[#fde047]' : 'border-transparent hover:bg-[#0c2026]'
                                } ${bar ? 'opacity-50' : ''}`}
                              >
                                <span className="font-bold" style={{ color: bp.template.color }}>
                                  {bp.name}
                                </span>
                                <span className="ml-auto text-[10px] text-[#7fa4ad]">INT {bp.minInt}</span>
                                <span className="text-[#fde047] w-14 text-right">
                                  {bp.bitsCost}b {bp.tierCost}{bp.tier}
                                </span>
                              </div>
                            );
                          })}
                          <div className="px-3 pt-2 pb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#fdba74]">
                            Rusted gear ({rustedGear.length})
                          </div>
                          {rustedGear.length === 0 && (
                            <div className="px-3 pb-1 text-[11px] text-[#5e8089] italic">
                              Nothing you carry is rusted. Acid, corrosive gas, the Rust Wells and some creatures rust metal.
                            </div>
                          )}
                          {rustedGear.map((it, j) => {
                            const i = TINKER_RECIPES.length + blueprints.length + j;
                            const isCur = i === tkIdx;
                            const bar = getRustRepairBar(p, it);
                            return (
                              <button
                                type="button"
                                key={`rust-${it.id}`}
                                data-inv-cursor={isCur ? '1' : undefined}
                                data-rust-repair={it.id}
                                title={bar ?? `Mend ${it.name}`}
                                aria-disabled={bar ? true : undefined}
                                onMouseEnter={() => setInvTinkerIdx(i)}
                                onClick={() => !bar && applyUpdate((prev) => performRepairRust(prev, it.id))}
                                className={`w-full text-left flex items-center gap-2 px-3 py-1 text-xs border-l-2 ${
                                  bar ? 'cursor-not-allowed' : 'cursor-pointer'
                                } ${isCur ? 'bg-[#12303a] border-[#fde047]' : 'border-transparent hover:bg-[#0c2026]'} ${bar ? 'opacity-50' : ''}`}
                              >
                                <span className="font-bold" style={{ color: it.color }}>
                                  Mend {it.name}
                                </span>
                                <span className="ml-auto text-[10px] text-[#fdba74]">{describeRustPenalty(it)}</span>
                                <span className="text-[#fde047] w-14 text-right">
                                  {RUST_REPAIR_COST.bitsCost}b {RUST_REPAIR_COST.count}{RUST_REPAIR_COST.tier}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      <div className="w-[290px] shrink-0 flex flex-col min-h-0">
                        {paneHead('Detail', false)}
                        {(() => {
                          const rusty = rustedGear[tkIdx - TINKER_RECIPES.length - blueprints.length];
                          if (rusty) {
                            const bar = getRustRepairBar(p, rusty);
                            return (
                              <div className="p-3 flex flex-col gap-1.5">
                                <div className="text-sm font-bold" style={{ color: rusty.color }}>{rusty.name}</div>
                                <div className="text-[11px] text-[#fdba74]">Rusted: {describeRustPenalty(rusty)}</div>
                                <div className="text-[10px] uppercase tracking-wider text-[#fde047]">
                                  Scouring costs {RUST_REPAIR_COST.bitsCost} bits and {RUST_REPAIR_COST.count} {RUST_REPAIR_COST.tier} salvage
                                </div>
                                <div className={`text-[10px] uppercase tracking-wider ${bar ? 'text-[#f87171]' : 'text-[#4ade80]'}`}>{bar ?? 'Ready to mend'}</div>
                                <div className="text-xs leading-relaxed text-[#cfe3e8]">
                                  A town tinker, smith or armourer will scour it for drams instead.
                                </div>
                              </div>
                            );
                          }
                          const bp = blueprints[tkIdx - TINKER_RECIPES.length];
                          if (bp) {
                            const bar = getBlueprintBar(p, bp);
                            return (
                              <div className="p-3 flex flex-col gap-1.5">
                                <div className="text-sm font-bold" style={{ color: bp.template.color }}>{bp.name}</div>
                                <div className="text-[11px] text-[#67e8f9]">
                                  {itemStatLine({ ...bp.template, id: bp.name, unidentified: false } as TobItem)}
                                </div>
                                <div className="text-[10px] uppercase tracking-wider text-[#fde047]">
                                  Costs {bp.bitsCost} bits and {bp.tierCost} {bp.tier} salvage · Requires INT {bp.minInt}
                                </div>
                                <div className={`text-[10px] uppercase tracking-wider ${bar ? 'text-[#f87171]' : 'text-[#4ade80]'}`}>
                                  {bar ?? 'Ready to build'}
                                </div>
                                <div className="text-xs leading-relaxed text-[#cfe3e8]">{bp.template.description}</div>
                              </div>
                            );
                          }
                          const activeRec = TINKER_RECIPES[tkIdx];
                          const activeKnown = activeRec ? hasLearnedTinkerRecipe(p, activeRec.id) : false;
                          return (
                            <div className="p-3 flex flex-col gap-1.5">
                              <div className="text-sm font-bold text-[#d8b4fe]">{activeRec?.name}</div>
                              <div className={`text-[10px] uppercase tracking-wider ${activeKnown ? 'text-[#4ade80]' : 'text-[#fbbf24]'}`}>
                                {activeKnown
                                  ? 'Schematic: Learned'
                                  : `Schematic: Locked — Find or buy Data Disk: ${activeRec?.name}`}
                              </div>
                              <div className="text-[10px] uppercase tracking-wider text-[#fde047]">
                                Costs {activeRec?.bitsCost} bits · you have {p.bits ?? 0}
                              </div>
                              <div className={`text-[10px] uppercase tracking-wider ${getActorEffectiveInt(p) >= (activeRec?.minInt ?? 0) ? 'text-[#5eead4]' : 'text-[#f87171]'}`}>
                                Tinker Tier {activeRec?.tinkerTier} · Requires INT {activeRec?.minInt} (your INT: {getActorEffectiveInt(p)}, Tier {getActorTinkerTier(p)})
                              </div>
                              <div className="text-xs leading-relaxed text-[#cfe3e8]">{activeRec?.summary}</div>
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  )}

                  {/* Footer: carry weight + key legend */}
                  <div className="flex items-center justify-between gap-4 px-3 py-1.5 border-t border-[#1f444f] text-[11px] shrink-0">
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[#7fa4ad]">Weight</span>
                      <span className="w-28 h-2 bg-[#0b1b21] border border-[#1f444f] relative overflow-hidden">
                        <span
                          className={`absolute inset-y-0 left-0 ${overloaded ? 'bg-[#ef4444]' : carryWt / carryCap > 0.8 ? 'bg-[#fbbf24]' : 'bg-[#5eead4]'}`}
                          style={{ width: `${Math.min(100, (carryWt / Math.max(1, carryCap)) * 100)}%` }}
                        />
                      </span>
                      <span className={overloaded ? 'text-[#f87171] font-bold' : 'text-[#e4f1f3]'}>
                        {carryWt}/{carryCap}#
                      </span>
                      {overloaded && <span className="text-[#f87171] font-bold">OVERBURDENED</span>}
                    </div>
                    <div className="flex items-center gap-3 flex-wrap justify-end">
                      <KeyHint k="↑↓">Move</KeyHint>
                      {invTab === 'gear' ? (
                        <>
                          <KeyHint k="←→">Pane</KeyHint>
                          {invPane === 'equip' ? (
                            <>
                              <KeyHint k="⏎">Actions</KeyHint>
                              <KeyHint k="W">Swap</KeyHint>
                              <KeyHint k="U">Unequip</KeyHint>
                            </>
                          ) : (
                            <>
                              {cursorItem && isVesselItem(cursorItem) ? (
                                <>
                                  <KeyHint k="F">Fill</KeyHint>
                                  <KeyHint k="D">Drink</KeyHint>
                                  <KeyHint k="P">Pour</KeyHint>
                                  <KeyHint k="S">{VESSEL_DEFS[cursorItem.vesselKind].shatters ? 'Throw' : 'Splash'}</KeyHint>
                                </>
                              ) : (
                                <>
                                  <KeyHint k="⏎">{cursorRow?.kind === 'head' ? 'Fold' : 'Actions'}</KeyHint>
                                  <KeyHint k="E">{cursorItem ? itemPrimaryLabel(cursorItem) ?? 'Use' : 'Use'}</KeyHint>
                                  <KeyHint k="G">Drop</KeyHint>
                                  <KeyHint k="X">Scrap</KeyHint>
                                </>
                              )}
                            </>
                          )}
                        </>
                      ) : (
                        <KeyHint k="⏎">Fabricate</KeyHint>
                      )}
                      <span className="text-[#fbbf24]" title="Using, equipping, swapping or removing an item lets everyone else act.">Item actions take a turn</span>
                      <KeyHint k="T">Tinker</KeyHint>
                      <KeyHint k="Esc">Close</KeyHint>
                    </div>
                  </div>

                  {/* Phase 23: centred item popup — actions, a mod list, or the full look */}
                  {popupItem && !swapPart && (() => {
                    const it = popupItem;
                    const inPack = p.inventory.some((x) => x.id === it.id);
                    const acts = popupActions(it);
                    const at = Math.min(invPopupIdx, acts.length - 1);
                    return (
                      <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-10" onClick={closeItemPopup}>
                        <div
                          className="w-[480px] max-h-[540px] bg-[#0a1a20] border border-[#5eead4]/70 flex flex-col"
                          data-item-popup={it.id}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="px-3 py-1.5 border-b border-[#1f444f] flex items-center justify-between gap-2 shrink-0">
                            <span className="text-sm font-bold truncate" style={{ color: it.unidentified ? '#e879f9' : it.color }}>
                              <span className="mr-1.5">{it.unidentified ? '?' : it.glyph}</span>
                              {it.unidentified ? it.unidentifiedName || 'Strange Artifact' : it.name}
                            </span>
                            <button type="button" onClick={closeItemPopup} className="text-[11px] font-bold text-[#9ab7be] hover:text-white cursor-pointer shrink-0">
                              [Esc]
                            </button>
                          </div>
                          <div className="px-3 py-1.5 border-b border-[#16313a] shrink-0 text-[10px] uppercase tracking-wider text-[#5eead4] flex flex-wrap gap-x-2">
                            <span>{PACK_SECTIONS.find((sec) => sec.id === getPackSection(it))?.label}</span>
                            {popupPart && <span className="text-[#fde68a]">worn · {popupPart.label}</span>}
                            {it.slot && <span>{it.slot}</span>}
                            <span>{getItemWeight(it)}#</span>
                            <span>{it.valueDrams}$</span>
                            {itemStatLine(it) && <span className="text-[#67e8f9] normal-case">{itemStatLine(it)}</span>}
                            {it.rusted ? (
                              <span className="text-[#fdba74] font-bold" data-rust-badge="1">Rusted: {describeRustPenalty(it)}</span>
                            ) : (
                              isRustProne(it) && <span className="text-[#7fa4ad] normal-case">metal, can rust</span>
                            )}
                            {it.stolenFrom && (
                              <span className="text-[#fca5a5] font-bold" data-stolen-badge="1">
                                Stolen from {getFactionDisplayName(it.stolenFrom, game.sultans)}
                              </span>
                            )}
                          </div>
                          {invPopupMode === 'look' ? (
                            <div className="flex-1 min-h-0 overflow-y-auto p-3">{renderItemDetail(it, false)}</div>
                          ) : invPopupMode === 'mods' ? (
                            <div className="flex-1 min-h-0 overflow-y-auto py-1">
                              <div className="px-3 pb-1 text-[10px] text-[#7fa4ad]">
                                Fitted: {getItemMods(it).map((m) => WEAPON_MOD_DEFS[m].label).join(', ') || 'none'} ({getItemMods(it).length}/3)
                              </div>
                              {popupModRows.map((m, i) => {
                                const def = WEAPON_MOD_DEFS[m];
                                const bar = getModBar(p, it, m);
                                const isCur = i === Math.min(invPopupIdx, popupModRows.length - 1);
                                return (
                                  <div
                                    key={m}
                                    data-inv-cursor={isCur ? '1' : undefined}
                                    onMouseEnter={() => setInvPopupIdx(i)}
                                    onClick={() => {
                                      if (bar) return;
                                      setInvFollowId(it.id);
                                      applyUpdate((prev) => performModItem(prev, it.id, m));
                                      setInvPopupMode('actions');
                                    }}
                                    title={bar ? `${bar}. ${def.summary}` : def.summary}
                                    className={`flex items-center gap-2 px-3 py-1 text-xs border-l-2 ${bar ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer'} ${
                                      isCur ? 'bg-[#12303a] border-[#fde047]' : 'border-transparent hover:bg-[#0c2026]'
                                    }`}
                                  >
                                    <span className="font-bold text-[#bae6fd]">{def.label}</span>
                                    <span className="truncate text-[#9ec2cb]">{def.effect}</span>
                                    <span className={`ml-auto shrink-0 text-[10px] ${bar ? 'text-[#f87171]' : 'text-[#fde047]'}`}>{bar ?? `${def.bitsCost}b ${def.tier}`}</span>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <div className="flex-1 min-h-0 overflow-y-auto">
                              <div className="px-3 py-1.5 text-xs leading-relaxed text-[#cfe3e8] line-clamp-3">
                                {it.unidentified ? 'An unidentified artifact. Examine it to learn what it is.' : itemBlurb(it)}
                              </div>
                              {inPack && <div className="px-3">{renderGearComparison(it, p)}</div>}
                              <div className="py-1">
                                {acts.map((a, i) => {
                                  const isCur = i === at;
                                  return (
                                    <div
                                      key={a.key}
                                      data-inv-cursor={isCur ? '1' : undefined}
                                      data-popup-action={a.key}
                                      onMouseEnter={() => setInvPopupIdx(i)}
                                      onClick={() => runPopupAction(a)}
                                      title={a.bar ?? undefined}
                                      className={`flex items-center gap-2 px-3 py-[3px] text-xs border-l-2 ${a.bar ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer'} ${
                                        isCur ? 'bg-[#12303a] border-[#fde047]' : 'border-transparent hover:bg-[#0c2026]'
                                      }`}
                                    >
                                      <span className="w-8 text-center shrink-0 px-1 border border-[#2f6370] bg-[#0b1c21] text-[10px] text-[#fde047]">{a.hot}</span>
                                      <span className="font-bold" style={{ color: a.tone }}>
                                        {a.label}
                                      </span>
                                      {a.bar && <span className="ml-auto shrink-0 text-[10px] text-[#f87171]">{a.bar}</span>}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                          <div className="px-3 py-1 border-t border-[#1f444f] shrink-0 flex items-center gap-3 text-[11px]">
                            <KeyHint k="↑↓">Move</KeyHint>
                            <KeyHint k="⏎">{invPopupMode === 'actions' ? 'Do' : invPopupMode === 'mods' ? 'Fit' : 'Back'}</KeyHint>
                            <KeyHint k="Esc">{invPopupMode === 'actions' ? 'Cancel' : 'Back'}</KeyHint>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Quick-swap popup for the selected limb */}
                  {swapPart && (
                    <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-10" onClick={() => setInvSwapPartId(null)}>
                      <div
                        className="w-[440px] max-h-[440px] bg-[#0a1a20] border border-[#fde047]/70 flex flex-col"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="px-3 py-1.5 border-b border-[#1f444f] text-[11px] font-bold uppercase tracking-[0.16em] text-[#fde047] flex justify-between">
                          <span>Equip: {swapPart.label}</span>
                          <span className="text-[#7fa4ad] font-normal tracking-normal normal-case">[Esc] cancel</span>
                        </div>
                        <div className="flex-1 min-h-0 overflow-y-auto py-1">
                          {swapOptions.length === 0 && (
                            <div className="px-3 py-3 text-xs text-[#5e8089] italic">
                              Nothing in your pack fits a {swapPart.slot} slot.
                            </div>
                          )}
                          {swapOptions.map((opt, i) => {
                            const isCur = i === swIdx;
                            return (
                              <div
                                key={opt.key}
                                data-inv-cursor={isCur ? '1' : undefined}
                                onMouseEnter={() => setInvSwapIdx(i)}
                                onClick={() => applySwap(opt)}
                                className={`px-3 py-1.5 text-xs cursor-pointer border-l-2 ${
                                  isCur ? 'bg-[#12303a] border-[#fde047]' : 'border-transparent hover:bg-[#0c2026]'
                                }`}
                              >
                                {opt.item ? (
                                  <>
                                    <div className="flex items-center gap-2">
                                      <span className="font-bold" style={{ color: opt.item.color }}>
                                        <span className="mr-1.5">{opt.item.glyph}</span>
                                        {opt.item.name}
                                      </span>
                                      <span className="ml-auto text-[10px] text-[#67e8f9]">{itemStatLine(opt.item)}</span>
                                      <span className="text-[11px] text-[#7fa4ad]">{getItemWeight(opt.item)}#</span>
                                    </div>
                                    {isCur && renderGearComparison(opt.item, p)}
                                  </>
                                ) : (
                                  <span className="text-[#f87171] font-bold">
                                    Remove {swapPart.equipped?.name}
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}
        </div>

        {/* RIGHT SIDEBAR (256px: Minimap + Nearby Objects + Message Log; the overworld is all log) */}
        <div className="w-[256px] shrink-0 h-full bg-[#081519] flex flex-col min-h-0">
          {game.viewMode === 'local' && (
            <>
              {/* Live Zone Minimap */}
              <div className="p-1.5 border-b border-[#1c3d47] bg-[#050d10] shrink-0">
                <canvas
                  ref={minimapRef}
                  className="w-full h-[112px] border border-[#1d3e47] block"
                  style={{ imageRendering: 'pixelated' }}
                />
              </div>

              {/* Nearby Objects Radar */}
              <div className="px-2 py-1 border-b border-[#1c3d47] bg-[#0a191e] shrink-0">
                <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.12em] text-[#7fa4ad] font-bold">
                  <span>Nearby ({nearbyObjects.length})</span>
                  <button
                    type="button"
                    onClick={() => setShowDestinations(true)}
                    title="Walk to a place you know (Backspace)"
                    className="text-[#5eead4] hover:text-white uppercase tracking-[0.08em] cursor-pointer"
                  >
                    Go to [⌫]
                  </button>
                </div>
                <div className="max-h-[92px] overflow-y-auto text-[11px] leading-[15px]">
                  {nearbyObjects.length === 0 ? (
                    <div className="text-[#5a7f87] italic">Nothing notable in sight.</div>
                  ) : (
                    nearbyObjects.slice(0, 8).map((obj) => (
                      <div
                        key={obj.key}
                        onClick={() => travelTo(obj.x, obj.y)}
                        className="flex items-center gap-1 cursor-pointer hover:bg-[#13303a]"
                        title={`${obj.label} (click to walk there)`}
                      >
                        <span style={{ color: obj.color }} className="font-bold w-3 text-center">
                          {obj.glyph}
                        </span>
                        <span className="text-[#5eead4] w-3 text-center">{obj.arrow}</span>
                        <span className="text-[#e4f1f3] truncate">{obj.label}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}

          {/* Message Log */}
          <div className="flex-1 flex flex-col min-h-0 px-2 py-1">
            <button
              type="button"
              title="Open the full Message Log"
              onClick={() => openCharTab('log')}
              className="text-left text-[10px] uppercase tracking-[0.12em] text-[#7fa4ad] hover:text-[#d7eef2] font-bold mb-0.5 shrink-0 cursor-pointer"
            >
              Message log ›
            </button>
            <div
              ref={logContainerRef}
              className="flex-1 overflow-y-auto space-y-[3px] text-[11px] leading-[14px]"
            >
              {game.logs.map((entry) => (
                <div key={entry.id} className={`pl-2 -indent-2 ${LOG_TONE_CLASS[entry.tone]}`}>
                  <span className="text-[#4a7c87]">{'› '}</span>
                  {entry.text}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* =====================================================================
          BOTTOM: INSPECT / TARGET PROMPT + ACTION DOCK
         ===================================================================== */}
      <div className="shrink-0 bg-[#0a181d] border-t border-[#244e59] flex flex-col">
        {/* Inspect line, or a structured prompt while aiming; weapon readout on the right (20px) */}
        <div
          className={`h-[20px] px-2 border-b flex items-center justify-between gap-4 text-[11px] leading-none whitespace-nowrap ${
            targetPrompt ? 'border-[#7f2d42] bg-[#1a0d12]' : 'border-[#16333b]'
          }`}
        >
          {game.viewMode === 'overworld' && game.roadOffer ? (
            <div className="flex-1 min-w-0 flex items-center gap-3 overflow-hidden" data-road-offer={game.roadOffer.kind}>
              <span className="shrink-0 px-1 py-0.5 bg-[#fde68a] text-[#1a1608] font-bold">SIGHTED</span>
              <span className="min-w-0 truncate leading-[16px] text-[#e4f1f3]" title={game.roadOffer.line}>{game.roadOffer.line}</span>
              <span className="shrink-0 flex items-center gap-2 text-[10px]">
                <button type="button" className="cursor-pointer" onClick={() => applyUpdate(performEnterHere)}>
                  <KeyHint k="⏎">Investigate</KeyHint>
                </button>
                <button type="button" className="cursor-pointer" onClick={() => applyUpdate(performPassBy)}>
                  <KeyHint k="SPC">Pass by</KeyHint>
                </button>
              </span>
            </div>
          ) : targetPrompt ? (
            <div className="flex-1 min-w-0 flex items-center gap-3 overflow-hidden">
              <span className="shrink-0 px-1 py-0.5 bg-[#fda4af] text-[#1a0d12] font-bold">{targetPrompt.verb}</span>
              <span className="min-w-0 truncate leading-[16px] text-[#e4f1f3]">{targetPrompt.detail}</span>
              {targetPrompt.target && (
                <span className="shrink-0 flex items-center gap-1.5">
                  <span className="text-[#7fa4ad]">›</span>
                  <strong className="text-[#fde68a]">{targetPrompt.target}</strong>
                  {targetPrompt.hp && <span className="text-[#f87171]">HP {targetPrompt.hp}</span>}
                </span>
              )}
              {targetPrompt.range && (
                <span className={`shrink-0 font-bold ${targetPrompt.bad ? 'text-[#f87171]' : 'text-[#4ade80]'}`}>{targetPrompt.range}</span>
              )}
              <span className="shrink-0 flex items-center gap-2 text-[10px]">
                {targetPrompt.go && <KeyHint k="Click / ⏎">{targetPrompt.go}</KeyHint>}
                <KeyHint k="Esc">Cancel</KeyHint>
              </span>
            </div>
          ) : (
            <div
              className="flex-1 min-w-0 truncate leading-[16px] text-[#e4f1f3]"
              title={inspectedLore ? `${inspectedText} — ${inspectedLore}` : inspectedText}
            >
              <span className="text-[#7fa4ad] mr-1.5 font-bold">
                {game.viewMode === 'overworld' ? 'MAP:' : lookCursor ? 'LOOK:' : 'HERE:'}
              </span>
              {inspectedText}
              {inspectedLore && <span className="ml-2 italic text-[#7aa4af]">— {inspectedLore}</span>}
            </div>
          )}
          <div className="shrink-0 max-w-[62%] overflow-hidden flex items-center gap-2 text-[10px] text-[#a3c6cf]" title={weaponsTitle}>
            <Swords className="shrink-0 w-3.5 h-3.5 text-[#fde68a]" />
            {weapons.map((w, i) => (
              <span key={i} className="shrink-0" data-weapon={i}>
                <strong className={i === 0 ? 'text-[#fde68a]' : 'text-[#c9b27a]'}>{shortWeaponName(w.name)}</strong>{' '}
                PV<strong className="text-[#5eead4]">{w.pv}</strong> {formatDice(w)}
              </span>
            ))}
          </div>
        </div>

        {/* Action bar (Phase 15): fixed two-row grid of identical cells, see TobActionBar. */}
        {(() => {
          const local = game.viewMode === 'local' && !game.gameOver;
          const lockedT = local ? getLockedHostileTarget(game) : null;
          const hostileSeen = local && hasVisibleHostile(game);
          const heavy = isOverburdened(p);
          const heavyTip = 'Overburdened: drop, sell or scrap weight first.';
          const missile = getPlayerMissileWeapon(p);
          const ammoKind = getMissileAmmoKind(missile);
          const ammo = getShotsLeft(p, missile);
          const stance = p.stance ?? 'dueling';
          const hasStance = Boolean(p.skills?.includes('long_blade_stance'));
          const verb = (
            id: 'charge' | 'juke' | 'disarm',
            label: string,
            k: string,
            idle: string,
            onClick: () => void
          ): ActionCellSpec => {
            const cd = p.combatCooldowns?.[id] ?? 0;
            const tooHeavy = heavy && id !== 'disarm';
            const aiming = targetingVerb === id;
            return {
              id,
              k,
              label,
              status: tooHeavy ? 'heavy' : aiming ? 'aim' : cd > 0 ? `${cd}t` : idle,
              state: !local || tooHeavy ? 'off' : aiming ? 'active' : cd > 0 ? 'cooling' : 'ready',
              title: `${COMBAT_VERB_DEFS[id].summary}${tooHeavy ? ` ${heavyTip}` : ''} (${k})`,
              onClick,
            };
          };
          const abilities: ActionCellSpec[] = p.abilities.map((ab, i) => {
            const def = MUTATION_DEFS[ab.id];
            const cooling = ab.cooldownLeft > 0 || (ab.maxCharges > 0 && ab.charges <= 0);
            return {
              id: ab.id,
              k: i < ABILITY_SLOTS ? String(i + 1) : '',
              label: ABILITY_BAR_LABELS[ab.id] ?? def.name,
              status: ab.cooldownLeft > 0 ? `${ab.cooldownLeft}t` : ab.maxCharges > 0 ? `${ab.charges}/${ab.maxCharges}` : '',
              state: !local ? 'off' : targetingAbility === ab.id ? 'active' : cooling ? 'cooling' : 'ready',
              kind: 'ability',
              title: `${def.name}: ${def.summary}`,
              onClick: () => beginTargeting(ab.id),
            };
          });
          const commands: ActionCellSpec[] = [
            {
              id: 'target',
              k: 'TAB',
              span: 2,
              label: lockedT ? lockedT.name : 'No target',
              status: lockedT ? `${lockedT.hp}/${lockedT.maxHp}` : '',
              state: lockedT || hostileSeen ? 'ready' : 'off',
              kind: lockedT ? 'target' : undefined,
              gauge: lockedT ? lockedT.hp / Math.max(1, lockedT.maxHp) : undefined,
              title: lockedT
                ? `Target: ${lockedT.name} ${lockedT.hp}/${lockedT.maxHp}. Next target (Tab), overlay (Alt)`
                : 'No target locked. Cycle targets (Tab), overlay (Alt)',
              onClick: () => applyUpdate((prev) => performCycleTargetLock(prev)),
            },
            {
              id: 'attack',
              k: '⇧A',
              label: 'Attack',
              state: hostileSeen ? 'ready' : 'off',
              title: 'Attack or close on the nearest visible hostile (Shift+A)',
              onClick: () => applyUpdate((prev) => performAttackNearest(prev)),
            },
            {
              id: 'auto',
              k: '^A',
              label: 'Auto',
              status: autoAttacking ? 'on' : '',
              state: autoAttacking ? 'active' : hostileSeen ? 'ready' : 'off',
              title: 'Keep attacking the locked target until something changes (Ctrl+A)',
              onClick: toggleAutoAttack,
            },
            {
              id: 'fire',
              k: kc('x'),
              label: 'Fire',
              status: missile ? shotsText(ammo) : '',
              state: !local || !missile || ammo <= 0 ? 'off' : targetingMissile ? 'active' : 'ready',
              title: missile
                ? `Fire ${missile.name}: PV${missile.basePV ?? 5} ${formatDice(missile)}, ${shotsText(ammo)} ${AMMO_LABELS[ammoKind]} (${kc('x')})`
                : 'No missile weapon equipped',
              onClick: beginMissileTargeting,
            },
            {
              id: 'stance',
              k: kc('v'),
              label: hasStance ? stance.charAt(0).toUpperCase() + stance.slice(1) : 'Stance',
              state: local && hasStance ? 'ready' : 'off',
              title: hasStance
                ? `${stance} stance: ${stance === 'defensive' ? '+1 AV, +2 DV' : stance === 'dueling' ? '+2 Hit, +1 PV' : '+2 PV, +2 damage, -2 DV'} with long blades. Next stance (${kc('v')})`
                : 'Learn Long Blade Stances in Skills to use this',
              onClick: () => applyUpdate((prev) => performCycleStance(prev)),
            },
            verb('charge', 'Charge', '⇧C', '+2PV', triggerChargeVerb),
            verb('juke', 'Juke', '⇧J', 'free', triggerJukeVerb),
            verb('disarm', 'Disarm', '⇧D', '', triggerDisarmVerb),
            {
              id: 'sprint',
              k: kc('p'),
              label: 'Sprint',
              status: heavy ? 'heavy' : p.sprintTurns > 0 ? `${p.sprintTurns}t` : p.sprintCooldown > 0 ? `${p.sprintCooldown}t` : '',
              state: !local || heavy ? 'off' : p.sprintTurns > 0 ? 'active' : p.sprintCooldown > 0 ? 'cooling' : 'ready',
              title: heavy ? `Sprint. ${heavyTip}` : `Sprint: +100 Move Speed for a few turns (${kc('p')})`,
              onClick: () => applyUpdate((prev) => performToggleSprint(prev)),
            },
          ];
          const wait: ActionCellSpec = {
            id: 'wait',
            k: 'SPC',
            label: 'Wait',
            state: local ? 'ready' : 'off',
            title: 'Pass one turn (Space)',
            onClick: () => applyUpdate((prev) => performWait(prev)),
          };
          return <TobActionBar abilities={abilities} wait={wait} commands={commands} />;
        })()}
      </div>
    </div>
  );
};

export default CavernsOfTobScreen;
