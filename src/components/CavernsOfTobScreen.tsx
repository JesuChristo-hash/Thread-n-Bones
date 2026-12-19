import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Compass,
  Droplets,
  Eye,
  Hand,
  Heart,
  Hourglass,
  LogOut,
  Map as MapIcon,
  Menu,
  Volume2,
  Shield,
  Sparkles,
  Crosshair,
  FastForward,
  Swords,
  User,
  BookOpen,
  Users,
  Zap,
  Cpu,
  Flame,
} from 'lucide-react';
import { ChiptuneAudio, playSound } from '../audio/ChiptuneAudio';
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
  getActorWeapon,
  getPlayerMissileWeapon,
  getAutoExploreStep,
  performAutoExploreStep,
  getTravelPath,
  getTravelTargets,
  getOverworldTravelPath,
  performReportTravelBlocked,
  performSpendAttribute,
  performToggleCompanionHold,
  getOverworldLostChance,
  getHarvest,
  performReportAutoExploreStop,
  hasVisibleHostile,
  idxOf,
  inBounds,
  isHostileToPlayer,
  getCrimeRecord,
  isPlayerOathbreaker,
  LiquidKind,
  LogTone,
  MAP_H,
  MAP_W,
  MUTATION_DEFS,
  MutationId,
  OW_H,
  OW_W,
  owIdxOf,
  performBarterTrade,
  performEnterZone,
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
  performExamineItem,
  performFireMissile,
  performModItem,
  performSwapPowerCell,
  POWER_CELL_DEFS,
  PowerCellKind,
  performReverseEngineerItem,
  performRedeemCreditWedge,
  UI_MOD_ORDER,
  WEAPON_MOD_DEFS,
  getItemMods,
  getCyberneticLicenseCost,
  getUsedLicensePoints,
  performRequestQuest,
  performThrowGrenade,
  performUnlockSkill,
  performCycleStance,
  getActorAmmoCount,
  getMissileAmmoKind,
  AMMO_LABELS,
  SKILL_DEFS,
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
  getItemWeight,
  getTradeBuyPrice,
  getTradeSellPrice,
  getTradeStock,
  getTradeTerms,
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
} from '../utils/tobEngine';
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
import { hasTileLineOfSight } from '../utils/tob/tobFactions';
import { HAZARD_TIER_LABELS, getOverworldHazardTier } from '../utils/tob/tobCrime';
import { REMAPPABLE_KEYS, TobKeymap, bindKey, isAssignableKey, keyForAction, parseKeymap, translateKey } from '../utils/tob/tobKeymap';
import { getVesselBlurb } from '../utils/tob/tobLiquids';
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

export interface CavernsOfTobScreenProps {
  onExit: () => void;
}

const TILE_W = 22;
const TILE_H = 26;
const CANVAS_W = MAP_W * TILE_W;
const CANVAS_H = MAP_H * TILE_H;

const LIQUID_COLORS: Record<LiquidKind, string> = {
  water: '#38bdf8',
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

function renderAbilityIcon(id: MutationId) {
  if (id === 'light_manipulation') return <Zap className="w-4 h-4 text-[#fde047] shrink-0" />;
  if (id === 'sunder_mind') return <Zap className="w-4 h-4 text-[#e879f9] shrink-0" />;
  if (id === 'teleportation') return <Sparkles className="w-4 h-4 text-[#d8b4fe] shrink-0" />;
  if (id === 'cryo_glands') return <Sparkles className="w-4 h-4 text-[#67e8f9] shrink-0" />;
  if (id === 'clairvoyance') return <Sparkles className="w-4 h-4 text-[#c084fc] shrink-0" />;
  if (id === 'corrosive_gas') return <Droplets className="w-4 h-4 text-[#a3e635] shrink-0" />;
  if (id === 'mental_mirror') return <Shield className="w-4 h-4 text-[#e879f9] shrink-0" />;
  if (id === 'force_wall') return <Shield className="w-4 h-4 text-[#22d3ee] shrink-0" />;
  return <Heart className="w-4 h-4 text-[#38bdf8] shrink-0" />;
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
function drawPixelSprite(
  ctx: CanvasRenderingContext2D,
  grid: string[],
  palette: Record<string, string>,
  px: number,
  py: number,
  w: number,
  h: number,
  alpha = 1
): void {
  const size = Math.min(w, h) - 1;
  const cell = size / 12;
  const ox = px + (w - size) / 2;
  const oy = py + (h - size) / 2;
  ctx.save();
  ctx.globalAlpha = alpha;
  for (let r = 0; r < 12; r++) {
    const row = grid[r];
    for (let c = 0; c < 12; c++) {
      const ch = row[c];
      if (ch === '.') continue;
      ctx.fillStyle = palette[ch] || '#ffffff';
      ctx.fillRect(
        Math.floor(ox + c * cell),
        Math.floor(oy + r * cell),
        Math.ceil(cell),
        Math.ceil(cell)
      );
    }
  }
  ctx.restore();
}

const WALL_GRIDS: string[][] = [
  [
    'BBBBBBBBBBBB',
    'BMMMDMMMMMMB',
    'BMMMDMMMMMMB',
    'BDDDDDDDDDDB',
    'BMMMMMMMDMMB',
    'BMMMMMMMDMMB',
    'BDDDDDDDDDDB',
    'BMMMDMMMMMMB',
    'BMMMDMMMMMMB',
    'BDDDDDDDDDDB',
    'BMMMMMMMDMMB',
    'BBBBBBBBBBBB',
  ],
  [
    'BBBBBBBBBBBB',
    'BMMMMMDMMMMB',
    'BMMMMMDMMMMB',
    'BDDDDDDDDDDB',
    'BMMMDMMMMMMB',
    'BMMMDMMMMMMB',
    'BDDDDDDDDDDB',
    'BMMMMMMMDMMB',
    'BMMMMMMMDMMB',
    'BDDDDDDDDDDB',
    'BMMMDMMMMMMB',
    'BBBBBBBBBBBB',
  ],
];

const PILLAR_GRID = [
  '..BBBBBBBB..',
  '.BMMMMMMMMB.',
  '..BDDDDDDB..',
  '...BMMMMB...',
  '...BMDDMB...',
  '...BMMMMB...',
  '...BMDDMB...',
  '...BMMMMB...',
  '...BMDDMB...',
  '..BDDDDDDB..',
  '.BMMMMMMMMB.',
  '..BBBBBBBB..',
];

const STAIRS_DOWN_GRID = [
  '............',
  '.BBBBBBBBBB.',
  '.B........B.',
  '.B.CCCCCC.B.',
  '.B..CCCCC.B.',
  '.B...CCCC.B.',
  '.B....CCC.B.',
  '.B.....CC.B.',
  '.B......C.B.',
  '.B........B.',
  '.BBBBBBBBBB.',
  '............',
];

const STAIRS_UP_GRID = [
  '............',
  '.BBBBBBBBBB.',
  '.B........B.',
  '.B.C......B.',
  '.B.CC.....B.',
  '.B.CCC....B.',
  '.B.CCCC...B.',
  '.B.CCCCC..B.',
  '.B.CCCCCC.B.',
  '.B........B.',
  '.BBBBBBBBBB.',
  '............',
];

const RUBBLE_GRID = [
  '............',
  '............',
  '...BB.......',
  '..BMMB......',
  '...BB...BB..',
  '.......BMMB.',
  '........BB..',
  '..BB........',
  '.BMMB..BB...',
  '..BB..BMMB..',
  '.......BB...',
  '............',
];

const LIQUID_GRID = [
  '............',
  '............',
  '..CCC.......',
  '.CHHCCC.....',
  '..CCCCCCCC..',
  '.CCCCCHHCCC.',
  '.CCCCCCCCCC.',
  '..CCCCCCCC..',
  '....CCCCC...',
  '............',
  '............',
  '............',
];

const FIRE_GRID = [
  '.....Y......',
  '....YO......',
  '....OYY.....',
  '...OOYYO....',
  '..ROOYYOR...',
  '..ROYYYYR...',
  '.RROYYYYRR..',
  '.RROOYYORR..',
  '..RROOORR...',
  '...RRRRR....',
  '............',
  '............',
];

const NOOK_GRID = [
  '...CCCCCC...',
  '..CGGGGGGC..',
  '.CGWWWWWGGC.',
  '.CGWGGGGWGC.',
  '.CGWGGGGWGC.',
  '.CGWWWWWGGC.',
  '.CGGGGGGGGC.',
  '.CCGGGGGGCC.',
  '..CCCCCCCC..',
  '..CC.GG.CC..',
  '.CCC....CCC.',
  '............',
];

const HEDGE_GRID = [
  '..GG..GGG...',
  '.GLLG.GLLG.G',
  'GLLGGGGLLGGL',
  'GGLLGTGGLLGG',
  '.GGGLLGGGGG.',
  'GLLGGGLLGLLG',
  'GGTGGGGGGTGG',
  '.GGLLGGLLGG.',
  'GLLGGGGGGLLG',
  'GGGGLTGGGGGG',
  '.GGGGGGLLGG.',
  '..GG.GG.GG..',
];
const FENCE_GRID = [
  '............',
  '.P...P....P.',
  '.P...P....P.',
  'RRRRRRRRRRRR',
  '.P...P....P.',
  '.P...P....P.',
  '.P...P....P.',
  'RRRRRRRRRRRR',
  '.P...P....P.',
  '.P...P....P.',
  '.P...P....P.',
  '............',
];
const CROP_GRID = [
  '............',
  '..G...G...G.',
  '.GLG.GLG.GLG',
  '..G...G...G.',
  '..D...D...D.',
  'DDDDDDDDDDDD',
  '............',
  '..G...G...G.',
  '.GLG.GLG.GLG',
  '..G...G...G.',
  '..D...D...D.',
  'DDDDDDDDDDDD',
];
const FURROW_GRID = [
  '............',
  '............',
  'DDDDDDDDDDDD',
  '............',
  '............',
  '............',
  'DDDDDDDDDDDD',
  '............',
  '............',
  '............',
  'DDDDDDDDDDDD',
  '............',
];
const PATH_GRID = [
  '............',
  '..P.....P...',
  '............',
  '......P.....',
  '.P..........',
  '.........P..',
  '....P.......',
  '............',
  '..........P.',
  '..P....P....',
  '............',
  '.....P......',
];
/** Wild growth you can harvest; drawn over bare floor. */
const HARVEST_GRIDS: Record<string, { grid: string[]; palette: Record<string, string> }> = {
  witchwood_tree: {
    grid: [
      '....LLLL....',
      '..LLLDLLLL..',
      '.LLDLLLLDLL.',
      '.LLLLLDLLLL.',
      '..LDLLLLDL..',
      '....LBBL....',
      '.....BB.....',
      '.....BB.....',
      '.....RB.....',
      '.....BB.....',
      '....BBBB....',
      '............',
    ],
    palette: { L: '#4d7c0f', D: '#84cc16', B: '#78553a', R: '#fb7185' },
  },
  glowcap_patch: {
    grid: [
      '............',
      '............',
      '...CCC......',
      '..CGCCC.....',
      '....S...CC..',
      '....S..CCGC.',
      '....S....S..',
      '.CC......S..',
      'CGCC........',
      '..S...CCC...',
      '..S...CGC...',
      '.......S....',
    ],
    palette: { C: '#2dd4bf', G: '#ccfbf1', S: '#94a3b8' },
  },
  brine_crust: {
    grid: [
      '............',
      '............',
      '.......W....',
      '..W...WWH...',
      '.WWH..WHH...',
      '.WHHW.WHH.W.',
      'WWHHWWWHHWWH',
      '.WWWHHWWWHH.',
      '...WWWWW....',
      '............',
      '............',
      '............',
    ],
    palette: { W: '#e2e8f0', H: '#94a3b8' },
  },
};
const FURNITURE_GRIDS: Record<string, { grid: string[]; palette: Record<string, string> }> = {
  // Phase 13.1: searchable dungeon containers
  chest: {
    grid: [
      '............',
      '............',
      '..IIIIIIII..',
      '.IWWWWWWWWI.',
      '.IWWWWWWWWI.',
      '.IIIIGGIIII.',
      '.IWWWGGWWWI.',
      '.IWWWWWWWWI.',
      '.IWWWWWWWWI.',
      '.IIIIIIIIII.',
      '............',
      '............',
    ],
    palette: { W: '#8a5a2b', I: '#57534e', G: '#fbbf24' },
  },
  locker: {
    grid: [
      '..RRRRRRRR..',
      '..RMMMMMMR..',
      '..RMSSSSMR..',
      '..RMMMMMMR..',
      '..RMSSSSMR..',
      '..RMMMMMMR..',
      '..RMMMMHMR..',
      '..RMMMMMMR..',
      '..RMMMMMMR..',
      '..RMMMMMMR..',
      '..RRRRRRRR..',
      '............',
    ],
    palette: { R: '#9a3412', M: '#78716c', S: '#292524', H: '#e7e5e4' },
  },
  scav_pack: {
    grid: [
      '............',
      '.....SS.....',
      '....S..S....',
      '...CCCCCC...',
      '..CCCCCCCC..',
      '..CCBBBBCC..',
      '..CCBKKBCC..',
      '..CCBBBBCC..',
      '..CCCCCCCC..',
      '..CCCCCCCC..',
      '...CCCCCC...',
      '............',
    ],
    palette: { S: '#a16207', C: '#6b7d4e', B: '#4d5c36', K: '#e7e5e4' },
  },
  urn: {
    grid: [
      '............',
      '....WWWW....',
      '.....CC.....',
      '....CCCC....',
      '...CCCCCC...',
      '..CCDDDDCC..',
      '..CCCCCCCC..',
      '..CCDDDDCC..',
      '...CCCCCC...',
      '....CCCC....',
      '...CCCCCC...',
      '............',
    ],
    palette: { W: '#fde68a', C: '#b45309', D: '#0e7490' },
  },
  bed: {
    grid: [
      '............',
      '............',
      '............',
      '.WW.........',
      '.WWBBBBBBBB.',
      '.WWBBBBBBBB.',
      '.WWBBBBBBBB.',
      '.FFFFFFFFFF.',
      '.F........F.',
      '............',
      '............',
      '............',
    ],
    palette: { W: '#e7e5e4', B: '#9a3412', F: '#78350f' },
  },
  table: {
    grid: [
      '............',
      '............',
      '............',
      '..CC....C...',
      'FFFFFFFFFFFF',
      'FFFFFFFFFFFF',
      '.L........L.',
      '.L........L.',
      '.L........L.',
      '.L........L.',
      '............',
      '............',
    ],
    palette: { C: '#c2410c', F: '#a16207', L: '#78350f' },
  },
  shelf: {
    grid: [
      '.FFFFFFFFFF.',
      '.F.CC.JJ..F.',
      '.F.CC.JJ..F.',
      '.FFFFFFFFFF.',
      '.F.JJ..CCCF.',
      '.F.JJ..CCCF.',
      '.FFFFFFFFFF.',
      '.F.CCC.JJ.F.',
      '.F.CCC.JJ.F.',
      '.FFFFFFFFFF.',
      '.F........F.',
      '............',
    ],
    palette: { F: '#78350f', C: '#c2410c', J: '#a8a29e' },
  },
  hearth: {
    grid: [
      '............',
      '............',
      '.....Y......',
      '....YOY.....',
      '...YORRY....',
      '...ORRRO....',
      '....RRR.....',
      '..CCCCCCCC..',
      '.CKKKKKKKKC.',
      '.CKKKKKKKKC.',
      '..CCCCCCCC..',
      '............',
    ],
    palette: { Y: '#fde047', O: '#f97316', R: '#ef4444', C: '#9a3412', K: '#292524' },
  },
  workbench: {
    grid: [
      '............',
      '..M.....Y...',
      '..M....YYY..',
      '.MMM........',
      'FFFFFFFFFFFF',
      'FFFFFFFFFFFF',
      '.L..MM....L.',
      '.L..MM....L.',
      '.L........L.',
      '.L........L.',
      '............',
      '............',
    ],
    palette: { M: '#94a3b8', Y: '#38bdf8', F: '#57534e', L: '#44403c' },
  },
  stall: {
    grid: [
      'AAAAAAAAAAAA',
      'ASASASASASAS',
      '.L........L.',
      '.L........L.',
      '.L..GG.CC.L.',
      '.L..GG.CC.L.',
      'FFFFFFFFFFFF',
      'FFFFFFFFFFFF',
      '.L........L.',
      '.L........L.',
      '.L........L.',
      '............',
    ],
    palette: { A: '#b91c1c', S: '#fde68a', L: '#78350f', G: '#65a30d', C: '#f59e0b', F: '#a16207' },
  },
  torch: {
    grid: [
      '.....Y......',
      '....YOY.....',
      '....ORO.....',
      '.....R......',
      '....FFF.....',
      '.....F......',
      '.....F......',
      '.....F......',
      '.....F......',
      '.....F......',
      '....FFF.....',
      '...FFFFF....',
    ],
    palette: { Y: '#fef08a', O: '#f97316', R: '#dc2626', F: '#57534e' },
  },
  standing_stone: {
    grid: [
      '....SSSS....',
      '...SSSSSS...',
      '...SDSSDS...',
      '...SSSSSS...',
      '...SSDSSS...',
      '...SSSSSS...',
      '...SDSSDS...',
      '...SSSSSS...',
      '...SSSSSS...',
      '..SSSSSSSS..',
      '.GGSSSSSSGG.',
      '............',
    ],
    palette: { S: '#a8a29e', D: '#57534e', G: '#4d7c0f' },
  },
};

const DOOR_GRID = [
  'BBBBBBBBBBBB',
  'BMMMMMMMMMMB',
  'BMDDDDDDDDMB',
  'BMDMMMMMMDMB',
  'BMDMMMMMMDMB',
  'BMDMMMMHHDMB',
  'BMDMMMMHHDMB',
  'BMDMMMMMMDMB',
  'BMDMMMMMMDMB',
  'BMDDDDDDDDMB',
  'BMMMMMMMMMMB',
  'BBBBBBBBBBBB',
];

const VAULT_DOOR_GRID = [
  'CCCCCCCCCCCC',
  'CBBBBBBBBBBC',
  'CBHCCCCCCBHC',
  'CBCMMMMMMCBC',
  'CBCMGGGGMCBC',
  'CBCMGGGGMCBC',
  'CBCMGGGGMCBC',
  'CBCMMMMMMCBC',
  'CBHCCCCCCBHC',
  'CBBBBBBBBBBC',
  'CCCCCCCCCCCC',
  'CCCCCCCCCCCC',
];

const SHRINE_GRID = [
  '.....GG.....',
  '....GGGG....',
  '...GCCCCG...',
  '...GCGGC....',
  '...GCCCCG...',
  '...GCGGC....',
  '...GCCCCG...',
  '..GGGGGGGG..',
  '..GCCCCCC...',
  '.GGGGGGGGGG.',
  '.CCCCCCCCCC.',
  '............',
];

const ITEM_SPRITES: Record<string, string[]> = {
  weapon: [
    '.........MM.',
    '........MMM.',
    '.......MMM..',
    '......MMM...',
    '.....MMM....',
    '....MMM.....',
    '..HHMM......',
    '...HH.......',
    '..HH.H......',
    '.HH.........',
    '.H..........',
    '............',
  ],
  ranged: [
    '............',
    '....CCCC....',
    '..CC....CC..',
    '.C..MMMM..C.',
    '.C.MMMMMM.C.',
    '..MMMMMMMM..',
    '....HH......',
    '...HH.......',
    '..HH........',
    '............',
    '............',
    '............',
  ],
  armor: [
    '............',
    '..MM....MM..',
    '.MMMMMMMMMM.',
    '.MMHMMMMHMM.',
    '..MMMMMMMM..',
    '..MMHHHHMM..',
    '..MMMMMMMM..',
    '..MMMMMMMM..',
    '...MMMMMM...',
    '...MM..MM...',
    '............',
    '............',
  ],
  consumable: [
    '.....HH.....',
    '....HHHH....',
    '.....MM.....',
    '....MMMM....',
    '...MMCCMM...',
    '...MCCCCM...',
    '...MCCCCM...',
    '...MMMMMM...',
    '....MMMM....',
    '............',
    '............',
    '............',
  ],
  grenade: [
    '......HH....',
    '.....H..H...',
    '....MMMM....',
    '...MMCCMM...',
    '..MMCCCCMM..',
    '..MMCCCCMM..',
    '..MMMMMMMM..',
    '...MMMMMM...',
    '....MMMM....',
    '............',
    '............',
    '............',
  ],
  relic: [
    '.....MM.....',
    '....MHHM....',
    '...MHCCMH...',
    '..MHCCCCMH..',
    '.MCCCCCCCCM.',
    '..MHCCCCMH..',
    '...MHCCMH...',
    '....MHHM....',
    '.....MM.....',
    '............',
    '............',
    '............',
  ],
  unidentified: [
    '....CCCC....',
    '...CC..CC...',
    '........CC..',
    '.......CC...',
    '......CC....',
    '.....CC.....',
    '.....CC.....',
    '............',
    '.....HH.....',
    '.....HH.....',
    '............',
    '............',
  ],
  ammo: [
    '............',
    '....H..H....',
    '...HH..HH...',
    '...MM..MM...',
    '...MM..MM...',
    '...MM..MM...',
    '...CC..CC...',
    '...MM..MM...',
    '...MM..MM...',
    '...HH..HH...',
    '............',
    '............',
  ],
  ingredient: [
    '............',
    '....MMMM....',
    '..MMMMMMMM..',
    '.MMCCMMCCMM.',
    '..MMMMMMMM..',
    '....HHHH....',
    '....HHHH....',
    '....HHHH....',
    '...HHHHHH...',
    '............',
    '............',
    '............',
  ],
  recoiler: [
    '.....HH.....',
    '.....HH.....',
    '...CCCCCC...',
    '..CCMMMMCC..',
    '..CMHHHHMC..',
    '..CMHCCMHC..',
    '..CMHHHHMC..',
    '..CCMMMMCC..',
    '...CCCCCC...',
    '....H..H....',
    '............',
    '............',
  ],
  implant: [
    '............',
    '..H......H..',
    '...CCCCCC...',
    '..CMMMMMMC..',
    '.HCMHCCMCH..',
    '.HCMHCCMCH..',
    '..CMMMMMMC..',
    '...CCCCCC...',
    '..H......H..',
    '............',
    '............',
    '............',
  ],
  limb: [
    '............',
    '...MM.......',
    '..MMMM......',
    '...MMMM.....',
    '....MMMM....',
    '.....MMMM...',
    '......MMHH..',
    '.......HH...',
    '............',
    '............',
    '............',
    '............',
  ],
};

function drawGroundItemSprite(
  ctx: CanvasRenderingContext2D,
  item: TobItem,
  px: number,
  py: number
): void {
  const key = item.unidentified
    ? 'unidentified'
    : item.recoilerKind
      ? 'recoiler'
      : item.cyberneticId
        ? 'implant'
        : item.ingredientKind
          ? 'ingredient'
          : item.grenadeKind
            ? 'grenade'
            : item.isRanged
              ? 'ranged'
        : ITEM_SPRITES[item.kind]
          ? item.kind
          : 'relic';
  const color = item.unidentified ? '#e879f9' : item.color;
  drawPixelSprite(
    ctx,
    ITEM_SPRITES[key],
    { M: color, C: '#f8fafc', H: '#fde047' },
    px,
    py,
    TILE_W,
    TILE_H,
    0.96
  );
}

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
    const pv = (item.basePV ?? 4) + (item.mod === 'sharp' ? 1 : 0);
    const dice = `${item.diceCount ?? 1}d${item.diceSides ?? 4}${(item.dmgBonus ?? 0) > 0 ? `+${item.dmgBonus}` : ''}`;
    const avg = (item.diceCount ?? 1) * (((item.diceSides ?? 4) + 1) / 2) + (item.dmgBonus ?? 0);

    return (
      <div className="flex flex-col gap-1 mt-1">
        <div className="flex flex-wrap items-center gap-1">
          <span className="px-1 py-0.5 text-[10px] bg-[#071419] border border-[#1f444f] text-[#cbd5e1]">
            {dice} &middot; PV {pv}
          </span>
        </div>
        {equippedParts.map((bp) => {
          const eq = bp.equipped!;
          const eqPv = (eq.basePV ?? 4) + (eq.mod === 'sharp' ? 1 : 0);
          const eqAvg = (eq.diceCount ?? 1) * (((eq.diceSides ?? 4) + 1) / 2) + (eq.dmgBonus ?? 0);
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

/** Compact action button for the bottom dock: shrinks and truncates rather than pushing siblings off-screen. */
const DockBtn: React.FC<{
  icon?: React.ReactNode;
  label: string;
  status?: string;
  hotkey?: string;
  state: 'ready' | 'active' | 'disabled';
  accent: string;
  title?: string;
  onClick: () => void;
}> = ({ icon, label, status, hotkey, state, accent, title, onClick }) => (
  <button
    type="button"
    disabled={state === 'disabled'}
    onClick={onClick}
    title={title}
    className={`flex-[0_1_auto] min-w-0 max-w-[210px] h-full px-1.5 border flex items-center gap-1.5 text-left text-[11px] leading-none overflow-hidden transition-colors ${
      state === 'active'
        ? 'bg-[#1c2b3a] border-[#fde047] text-white'
        : state === 'ready'
          ? 'bg-[#0e2228] hover:bg-[#163640] border-[#2d6270] cursor-pointer'
          : 'bg-[#081418] border-[#18333b] text-[#4d6e75] cursor-not-allowed'
    }`}
  >
    {icon && <span className={`shrink-0 flex items-center ${state === 'disabled' ? 'opacity-40' : ''}`}>{icon}</span>}
    <span className="font-bold truncate min-w-0 capitalize" style={state === 'disabled' ? undefined : { color: accent }}>
      {label}
    </span>
    {status && <span className="text-[10px] text-[#92b8c2] shrink-0 whitespace-nowrap">{status}</span>}
    {hotkey && (
      <span className="ml-auto shrink-0 text-[9px] px-1 bg-[#071216] border border-[#2a5660] text-[#fde047]">{hotkey}</span>
    )}
  </button>
);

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
function pickInspectCardSide(targetX: number, playerX: number): 'left' | 'right' {
  const t = (targetX + 0.5) / MAP_W;
  const p = (playerX + 0.5) / MAP_W;
  const covers = (side: 'left' | 'right', at: number) =>
    side === 'left' ? at < INSPECT_CARD_SPAN : at > 1 - INSPECT_CARD_SPAN;
  const far = t >= 0.5 ? 'left' : 'right';
  const near = far === 'left' ? 'right' : 'left';
  return covers(far, p) && !covers(near, p) && !covers(near, t) ? near : far;
}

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

type TobPanelId = 'inventory' | 'factions' | 'journal' | 'skills' | 'campfire' | 'nook';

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
            desired = 'dungeon-postboss';
            play = () => ChiptuneAudio.playDungeonPostBoss?.(1.6);
          } else if (landmark === 'golgotha_pit') {
            if (game.depth >= 2) {
              desired = 'boss-The Begotten';
              play = () => ChiptuneAudio.playTheBegotten?.(1.8);
            } else {
              desired = 'dungeon';
              play = () => ChiptuneAudio.playDungeon?.(1.5);
            }
          } else if (landmark === 'rust_wells') {
            desired = 'caverns-of-tob-deep';
            play = () => ChiptuneAudio.playCavernsOfTobDeep?.(1.5);
          } else if (game.depth === 0 && biome === 'salt_canyons') {
            // Echoing ravine walls: the reverb-heavy secret theme
            desired = 'dungeon-secret';
            play = () => ChiptuneAudio.playDungeonSecret?.(1.6);
          } else if (game.depth === 0 && biome === 'settlement') {
            desired = 'caverns-of-tob-oasis';
            play = () => ChiptuneAudio.playCavernsOfTobOasis?.(1.4);
          } else if (
            game.depth === 0 &&
            (biome === 'kiln_ruins' || biome === 'bone_jungle' || biome === 'glass_steppe')
          ) {
            desired = 'cabin';
            play = () => ChiptuneAudio.playCabin?.(1.5);
          } else if (game.depth >= 3) {
            desired = 'dungeon';
            play = () => ChiptuneAudio.playDungeon?.(1.6);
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
  const [hoverTile, setHoverTile] = useState<{ x: number; y: number } | null>(null);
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
    };
  }, []);
  const showInventory = activePanel === 'inventory';
  const showFactions = activePanel === 'factions';
  const showJournal = activePanel === 'journal';
  const showSkills = activePanel === 'skills';
  const showCampfire = activePanel === 'campfire';
  const showNook = activePanel === 'nook';
  const setShowInventory = panelSetters.inventory;
  const setShowFactions = panelSetters.factions;
  const setShowJournal = panelSetters.journal;
  const setShowSkills = panelSetters.skills;
  const setShowCampfire = panelSetters.campfire;
  const setShowNook = panelSetters.nook;
  const [ccStep, setCcStep] = useState<'mode' | 'genotype' | 'calling' | 'attributes' | 'mutations' | 'location' | 'summary'>('mode');
  const [ccCursorByStep, setCcCursorByStep] = useState<Partial<Record<string, number>>>({});
  const ccKeyRef = useRef<((e: KeyboardEvent) => boolean) | null>(null);
  const invKeyRef = useRef<((e: KeyboardEvent) => boolean) | null>(null);
  const tradeKeyRef = useRef<((e: KeyboardEvent) => boolean) | null>(null);
  const [tradeOffer, setTradeOffer] = useState(EMPTY_TRADE_OFFER);
  const [invPane, setInvPane] = useState<'equip' | 'pack'>('equip');
  const [invTab, setInvTab] = useState<'gear' | 'tinker'>('gear');
  const [invEquipIdx, setInvEquipIdx] = useState(0);
  const [invPackIdx, setInvPackIdx] = useState(0);
  const [invTinkerIdx, setInvTinkerIdx] = useState(0);
  const [invSwapPartId, setInvSwapPartId] = useState<string | null>(null);
  const [invSwapIdx, setInvSwapIdx] = useState(0);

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
    if (!showInventory) setInvSwapPartId(null);
  }, [showInventory]);

  // A staged barter offer never outlives its conversation.
  useEffect(() => {
    setTradeOffer(EMPTY_TRADE_OFFER);
  }, [game.activeTradeNpcId]);

  useEffect(() => {
    if (!showInventory) return;
    document.querySelectorAll('[data-inv-cursor="1"]').forEach((el) => el.scrollIntoView({ block: 'nearest' }));
  }, [showInventory, invPane, invTab, invEquipIdx, invPackIdx, invTinkerIdx, invSwapPartId, invSwapIdx]);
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
  const [targetingVerb, setTargetingVerb] = useState<'charge' | 'juke' | 'disarm' | null>(null);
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
    const initial = createInitialTobState(undefined, cfg);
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
      saveTobGame(game);
      if (
        game.playMode === 'roleplay' &&
        game.viewMode === 'local' &&
        game.depth === 0 &&
        game.overworld[owIdxOf(game.owX, game.owY)]?.biome === 'settlement'
      ) {
        saveTobCheckpoint(game);
      }
    }
  }, [phase, game]);

  const applyUpdate = useCallback((updater: (prev: TobGameState) => TobGameState) => {
    setGame((prev) => {
      const next = updater(prev);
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
        const x = at % MAP_W;
        const y = Math.floor(at / MAP_W);
        if (at >= 0 && (x !== game.player.x || y !== game.player.y) && getClickWalkPath(game, x, y).length > 0) {
          travelTo(x, y);
          return;
        }
      }
      applyUpdate((prev) => performStairs(prev, dir));
    },
    [game, applyUpdate, travelTo]
  );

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
    const candidate = locked ?? game.enemies.find((e) => !e.isFollower && (!e.isMerchant || isHostileToPlayer(game, e)) && game.visible[idxOf(e.x, e.y)] === 1);
    setLookCursor(candidate ? { x: candidate.x, y: candidate.y } : { x: game.player.x, y: game.player.y });
  }, [game, applyUpdate]);

  const triggerJukeVerb = useCallback(() => {
    if (game.viewMode !== 'local' || game.gameOver) return;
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
  }, [game]);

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
    if (!mw || getActorAmmoCount(game.player, getMissileAmmoKind(mw)) <= 0) return;
    setAutoExploring(false);
    setShowInventory(false);
    setShowFactions(false);
    setTargetingAbility(null);
    setTargetingGrenadeId(null);
    setTargetingMissile(true);
    const visibleEnemy = game.enemies.find(
      (e) => !e.isFollower && (!e.isMerchant || isHostileToPlayer(game, e)) && game.visible[idxOf(e.x, e.y)] === 1
    );
    setLookCursor(
      visibleEnemy ? { x: visibleEnemy.x, y: visibleEnemy.y } : { x: game.player.x, y: game.player.y }
    );
  }, [game]);

  const beginGrenadeTargeting = useCallback(
    (itemId: string) => {
      if (game.viewMode !== 'local') return;
      const g = game.player.inventory.find((i) => i.id === itemId && i.grenadeKind);
      if (!g) return;
      setAutoExploring(false);
      setShowInventory(false);
      setShowFactions(false);
      setShowJournal(false);
      setTargetingAbility(null);
      setTargetingMissile(false);
      setTargetingGrenadeId(itemId);
      const visibleEnemy = game.enemies.find(
        (e) => !e.isFollower && (!e.isMerchant || isHostileToPlayer(game, e)) && game.visible[idxOf(e.x, e.y)] === 1
      );
      setLookCursor(
        visibleEnemy ? { x: visibleEnemy.x, y: visibleEnemy.y } : { x: game.player.x, y: game.player.y }
      );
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
        const visibleEnemy = game.enemies.find(
          (e) => !e.isFollower && (!e.isMerchant || isHostileToPlayer(game, e)) && !e.isDormantBody && game.visible[idxOf(e.x, e.y)] === 1
        );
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
    if (game.gameOver || hasVisibleHostile(game)) {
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
      const remap = showInventory || game.activeTradeNpcId ? null : translateKey(keymap, raw.key, raw.shiftKey);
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
      setOwTravel(null);
      if (showFirstTips) {
        e.preventDefault();
        if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') dismissFirstTips();
        else if (e.key === '?') {
          dismissFirstTips();
          setShowControlsGuide(true);
        }
        return;
      }
      if (showInventory && !game.gameOver && invKeyRef.current) {
        if (invKeyRef.current(e)) e.preventDefault();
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
          setGame((prev) => ({ ...prev, activeTradeNpcId: null }));
        } else if (showInventory) {
          setShowInventory(false);
        } else if (showFactions) {
          setShowFactions(false);
        } else if (showJournal) {
          setShowJournal(false);
        } else if (showSkills) {
          setShowSkills(false);
        } else if (showCampfire) {
          setShowCampfire(false);
        } else if (showNook) {
          setShowNook(false);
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

      if (e.key === '?' && !e.ctrlKey) {
        e.preventDefault();
        setShowControlsGuide((v) => !v);
        return;
      }

      if (showControlsGuide) return;

      if (game.viewMode === 'local' && !showPauseMenu && !showInventory && !showFactions && !showJournal && !showSkills && !showCampfire && !showNook) {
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

      if (e.key === 'i' || e.key === 'I') {
        e.preventDefault();
        setShowFactions(false);
        setTargetingAbility(null);
        setLookCursor(null);
        setShowInventory((v) => !v);
        return;
      }

      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        setShowInventory(false);
        setShowJournal(false);
        setShowFactions((v) => !v);
        return;
      }

      if (e.key === 'j' || e.key === 'J') {
        e.preventDefault();
        setShowInventory(false);
        setShowFactions(false);
        setShowSkills(false);
        setShowJournal((v) => !v);
        return;
      }

      if (e.key === 'k' || e.key === 'K') {
        e.preventDefault();
        setShowInventory(false);
        setShowFactions(false);
        setShowJournal(false);
        setShowCampfire(false);
        setShowNook(false);
        setShowSkills((v) => !v);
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

      if (showPauseMenu || showInventory || showFactions || showJournal || showSkills || showCampfire || showNook) return;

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
          applyUpdate((prev) => performEnterZone(prev));
          return;
        }
        let dx = 0;
        let dy = 0;
      // 8-Way Diagonal & Numpad Movement (Numpad 1-9 + Vi-keys y/u/b/n)
      if (e.code === 'Numpad7' || e.key === 'y' || e.key === 'Y') {
        e.preventDefault();
        if (game.viewMode === 'overworld') applyUpdate((prev) => performOverworldMove(prev, -1, -1));
        else applyUpdate((prev) => performMoveOrAttack(prev, -1, -1));
        return;
      }
      if (e.code === 'Numpad9' || e.key === 'u' || e.key === 'U') {
        e.preventDefault();
        if (game.viewMode === 'overworld') applyUpdate((prev) => performOverworldMove(prev, 1, -1));
        else applyUpdate((prev) => performMoveOrAttack(prev, 1, -1));
        return;
      }
      if (e.code === 'Numpad1' || e.key === 'b' || e.key === 'B') {
        e.preventDefault();
        if (game.viewMode === 'overworld') applyUpdate((prev) => performOverworldMove(prev, -1, 1));
        else applyUpdate((prev) => performMoveOrAttack(prev, -1, 1));
        return;
      }
      if (e.code === 'Numpad3' || e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        if (game.viewMode === 'overworld') applyUpdate((prev) => performOverworldMove(prev, 1, 1));
        else applyUpdate((prev) => performMoveOrAttack(prev, 1, 1));
        return;
      }
      if (e.code === 'Numpad8') {
        e.preventDefault();
        if (game.viewMode === 'overworld') applyUpdate((prev) => performOverworldMove(prev, 0, -1));
        else applyUpdate((prev) => performMoveOrAttack(prev, 0, -1));
        return;
      }
      if (e.code === 'Numpad2') {
        e.preventDefault();
        if (game.viewMode === 'overworld') applyUpdate((prev) => performOverworldMove(prev, 0, 1));
        else applyUpdate((prev) => performMoveOrAttack(prev, 0, 1));
        return;
      }
      if (e.code === 'Numpad4') {
        e.preventDefault();
        if (game.viewMode === 'overworld') applyUpdate((prev) => performOverworldMove(prev, -1, 0));
        else applyUpdate((prev) => performMoveOrAttack(prev, -1, 0));
        return;
      }
      if (e.code === 'Numpad6') {
        e.preventDefault();
        if (game.viewMode === 'overworld') applyUpdate((prev) => performOverworldMove(prev, 1, 0));
        else applyUpdate((prev) => performMoveOrAttack(prev, 1, 0));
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
        applyUpdate((prev) => performThrowGrenade(prev, gid, tx, ty));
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
        if (lockedMissileTarget && mw && getActorAmmoCount(game.player, getMissileAmmoKind(mw)) > 0) {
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
        } else if (lookCursor) {
          setLookCursor((cur) =>
            cur
              ? {
                  x: Math.max(0, Math.min(MAP_W - 1, cur.x + dx)),
                  y: Math.max(0, Math.min(MAP_H - 1, cur.y + dy)),
                }
              : null
          );
        } else {
          const forceAtk = e.ctrlKey;
          applyUpdate((prev) => performMoveOrAttack(prev, dx, dy, forceAtk));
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
    showCampfire,
    showNook,
    autoExploring,
    applyUpdate,
    beginTargeting,
  , keymap, showRemap, bindingAction, saveKeymap, showDestinations, travelTo, takeStairs, autoAttacking, targetingVerb, toggleAutoAttack, triggerChargeVerb, triggerJukeVerb, triggerDisarmVerb]);

  // Main Canvas Rendering
  useEffect(() => {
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
      drawOverworldMarkers(ctx, view, { x: game.owX, y: game.owY }, hoverTile);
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

    type LocalBiomePalette = {
      floorVis: string;
      floorFog: string;
      dotVis: string;
      dotFog: string;
      dots: [string, string, string];
      wallBgVis: string;
      wallBgFog: string;
      wallVis: { B: string; M: string; D: string };
      wallFog: { B: string; M: string; D: string };
      rubbleVis: { B: string; M: string };
      rubbleFog: { B: string; M: string };
      pillarVis: { B: string; M: string; D: string };
    };

    const LOCAL_BIOME_PALETTES: Record<string, LocalBiomePalette> = {
      salt_dunes: {
        floorVis: '#1c1810',
        floorFog: '#0d0b07',
        dotVis: '#5c4f37',
        dotFog: '#282217',
        dots: ['·', ',', '·'],
        wallBgVis: '#211b11',
        wallBgFog: '#0e0b07',
        wallVis: { B: '#3b301d', M: '#e6d5a7', D: '#6b593a' },
        wallFog: { B: '#1a150d', M: '#574a33', D: '#292114' },
        rubbleVis: { B: '#6e5c3e', M: '#d6c394' },
        rubbleFog: { B: '#2a2317', M: '#54472f' },
        pillarVis: { B: '#6b593a', M: '#e6d5a7', D: '#332919' },
      },
      bone_jungle: {
        floorVis: '#081711',
        floorFog: '#040c09',
        dotVis: '#275942',
        dotFog: '#11291e',
        dots: ['·', ',', '°'],
        wallBgVis: '#071b13',
        wallBgFog: '#030d09',
        wallVis: { B: '#113022', M: '#86efac', D: '#1d4f38' },
        wallFog: { B: '#081811', M: '#2c5e42', D: '#0e261b' },
        rubbleVis: { B: '#3c5446', M: '#cbd5c0' },
        rubbleFog: { B: '#17241c', M: '#47574c' },
        pillarVis: { B: '#3a4f43', M: '#d6d3c4', D: '#16261d' },
      },
      banana_grove: {
        floorVis: '#111a0a',
        floorFog: '#080d05',
        dotVis: '#4c6626',
        dotFog: '#202b10',
        dots: ['·', '"', ','],
        wallBgVis: '#121f09',
        wallBgFog: '#080e04',
        wallVis: { B: '#1f3610', M: '#bef264', D: '#3a5c1c' },
        wallFog: { B: '#0e1a07', M: '#455c24', D: '#1a290d' },
        rubbleVis: { B: '#4f5e24', M: '#fde047' },
        rubbleFog: { B: '#20260f', M: '#61561c' },
        pillarVis: { B: '#4a5724', M: '#d9f99d', D: '#1e290d' },
      },
      kiln_ruins: {
        floorVis: '#1a1010',
        floorFog: '#0d0808',
        dotVis: '#5c3430',
        dotFog: '#291715',
        dots: ['·', '▪', ','],
        wallBgVis: '#201112',
        wallBgFog: '#0f0708',
        wallVis: { B: '#3d1c1a', M: '#fca5a5', D: '#6e2f2b' },
        wallFog: { B: '#1b0c0b', M: '#5c3131', D: '#2b1312' },
        rubbleVis: { B: '#663430', M: '#d68a7c' },
        rubbleFog: { B: '#291513', M: '#54322d' },
        pillarVis: { B: '#6e342f', M: '#f5b7a1', D: '#2e1412' },
      },
      fungal_marshes: {
        floorVis: '#130e1f',
        floorFog: '#090610',
        dotVis: '#4f3773',
        dotFog: '#231836',
        dots: ['·', '°', '¨'],
        wallBgVis: '#160f26',
        wallBgFog: '#0a0712',
        wallVis: { B: '#291b45', M: '#c084fc', D: '#452b73' },
        wallFog: { B: '#130c21', M: '#4f3470', D: '#1f1336' },
        rubbleVis: { B: '#463366', M: '#b794e8' },
        rubbleFog: { B: '#1d142b', M: '#44355c' },
        pillarVis: { B: '#49346b', M: '#d8b4fe', D: '#1e1430' },
      },
      mountains: {
        floorVis: '#10171d',
        floorFog: '#070b0e',
        dotVis: '#3e5263',
        dotFog: '#1a242c',
        dots: ['·', ',', '^'],
        wallBgVis: '#131d26',
        wallBgFog: '#080d12',
        wallVis: { B: '#243442', M: '#cbd5e1', D: '#41586b' },
        wallFog: { B: '#101820', M: '#4c5e70', D: '#1d2933' },
        rubbleVis: { B: '#475569', M: '#94a3b8' },
        rubbleFog: { B: '#1e293b', M: '#3f4f63' },
        pillarVis: { B: '#475569', M: '#e2e8f0', D: '#1e293b' },
      },
      river: {
        floorVis: '#091924',
        floorFog: '#040c12',
        dotVis: '#255c78',
        dotFog: '#112a38',
        dots: ['·', '~', ','],
        wallBgVis: '#0a1e2b',
        wallBgFog: '#050e14',
        wallVis: { B: '#153a4f', M: '#7dd3fc', D: '#245875' },
        wallFog: { B: '#0a1c26', M: '#2c5c75', D: '#112b38' },
        rubbleVis: { B: '#2d566b', M: '#7cb5cf' },
        rubbleFog: { B: '#122630', M: '#304e5e' },
        pillarVis: { B: '#2c5870', M: '#bae6fd', D: '#122936' },
      },
      settlement: {
        floorVis: '#18140d',
        floorFog: '#0b0906',
        dotVis: '#524532',
        dotFog: '#241e15',
        dots: ['·', '·', ','],
        wallBgVis: '#1c160e',
        wallBgFog: '#0d0a06',
        wallVis: { B: '#3b2e1d', M: '#d6bc8b', D: '#665134' },
        wallFog: { B: '#1a140c', M: '#544732', D: '#292014' },
        rubbleVis: { B: '#5e4c34', M: '#b8a07c' },
        rubbleFog: { B: '#261f15', M: '#4a3f2f' },
        pillarVis: { B: '#665134', M: '#e6d5a7', D: '#2e2416' },
      },
      brine_reef: {
        floorVis: '#071b1f',
        floorFog: '#030d0f',
        dotVis: '#1f646e',
        dotFog: '#0e2d33',
        dots: ['·', '∙', '◊'],
        wallBgVis: '#082126',
        wallBgFog: '#041012',
        wallVis: { B: '#104047', M: '#2dd4bf', D: '#1d6970' },
        wallFog: { B: '#071e21', M: '#1e6661', D: '#0d3136' },
        rubbleVis: { B: '#1f5e66', M: '#5eead4' },
        rubbleFog: { B: '#0d292e', M: '#265c57' },
        pillarVis: { B: '#1d6970', M: '#99f6e4', D: '#0b3036' },
      },
      salt_canyons: {
        floorVis: '#22120a',
        floorFog: '#0f0805',
        dotVis: '#7c3f1d',
        dotFog: '#331a0c',
        dots: ['·', ',', '∙'],
        wallBgVis: '#2b140a',
        wallBgFog: '#120905',
        wallVis: { B: '#5c2410', M: '#e07a45', D: '#9a3f1b' },
        wallFog: { B: '#260f07', M: '#5e3018', D: '#3d190b' },
        rubbleVis: { B: '#7a3a1a', M: '#f0a067' },
        rubbleFog: { B: '#2e160a', M: '#5a2f17' },
        pillarVis: { B: '#8a3f1c', M: '#f5b083', D: '#3b170a' },
      },
      glass_steppe: {
        floorVis: '#14100b',
        floorFog: '#090705',
        dotVis: '#61431b',
        dotFog: '#291c0b',
        dots: ['·', '≡', '·'],
        wallBgVis: '#1a1209',
        wallBgFog: '#0c0804',
        wallVis: { B: '#2e1f0e', M: '#f59e0b', D: '#5e3c14' },
        wallFog: { B: '#140e06', M: '#634310', D: '#261909' },
        rubbleVis: { B: '#523819', M: '#d99a36' },
        rubbleFog: { B: '#21160a', M: '#523b18' },
        pillarVis: { B: '#5c3c16', M: '#fcd34d', D: '#241708' },
      },
    };

    const deepStrataPalette: LocalBiomePalette = {
      floorVis: game.depth >= 3 ? '#070e14' : '#081316',
      floorFog: '#04090b',
      dotVis: game.depth >= 3 ? '#223a4c' : '#29454e',
      dotFog: '#112026',
      dots: ['·', '·', ','],
      wallBgVis: game.depth >= 3 ? '#081119' : '#091519',
      wallBgFog: '#040a0c',
      wallVis: { B: '#0d1e24', M: game.biomeTint, D: '#10242b' },
      wallFog: { B: '#060e11', M: '#1e363e', D: '#091418' },
      rubbleVis: { B: '#334c54', M: '#7fa1ab' },
      rubbleFog: { B: '#142329', M: '#263f47' },
      pillarVis: { B: '#475569', M: '#cbd5e1', D: '#1e293b' },
    };

    const bp =
      game.depth === 0
        ? LOCAL_BIOME_PALETTES[localBiomeKey] ?? deepStrataPalette
        : deepStrataPalette;

    for (let y = 0; y < MAP_H; y++) {
      for (let x = 0; x < MAP_W; x++) {
        const i = idxOf(x, y);
        if (game.explored[i] !== 1) continue;

        const isVisible = game.visible[i] === 1;
        const tile = game.tiles[i];
        const px = x * TILE_W;
        const py = y * TILE_H;
        const cx = px + TILE_W / 2;
        const cy = py + TILE_H / 2 + 1;

        if (tile.kind === 'wall') {
          const vCx = Math.floor(MAP_W / 2);
          const vCy = Math.floor(MAP_H / 2);
          const isBossSanctumWall =
            game.depth === 5 &&
            x >= vCx - 7 &&
            x <= vCx + 7 &&
            y >= vCy - 4 &&
            y <= vCy + 4;
          ctx.fillStyle = isBossSanctumWall
            ? isVisible
              ? '#1f1606'
              : '#0e0a03'
            : isVisible
              ? bp.wallBgVis
              : bp.wallBgFog;
          ctx.fillRect(px, py, TILE_W, TILE_H);
          const wg = WALL_GRIDS[tile.glyphVariant % WALL_GRIDS.length];
          const isChromeWall = tile.material === 'chrome' && !isBossSanctumWall;
          if (tile.feature === 'hedge' || tile.feature === 'fence') {
            ctx.fillStyle = isVisible ? '#14110b' : '#0a0805';
            ctx.fillRect(px, py, TILE_W, TILE_H);
            drawPixelSprite(
              ctx,
              tile.feature === 'hedge' ? HEDGE_GRID : FENCE_GRID,
              tile.feature === 'hedge'
                ? { G: '#1f4d23', L: '#3f7a2a', T: '#d6d3c4' }
                : { P: '#78350f', R: '#a16207' },
              px,
              py,
              TILE_W,
              TILE_H,
              isVisible ? 0.95 : 0.4
            );
          } else drawPixelSprite(
            ctx,
            wg,
            isBossSanctumWall
              ? isVisible
                ? { B: '#3b2808', M: '#facc15', D: '#854d0e' }
                : { B: '#1a1204', M: '#713f12', D: '#2e1f06' }
              : isChromeWall
                ? isVisible
                  ? { B: '#1e293b', M: '#94a3b8', D: '#334155' }
                  : { B: '#0f172a', M: '#475569', D: '#1e293b' }
                : tile.feature === 'hut_wall'
                  ? isVisible
                    ? { B: '#4a3420', M: '#b08a5a', D: '#7a5a36' }
                    : { B: '#20170e', M: '#4a3a26', D: '#33271a' }
                  : isVisible
                    ? bp.wallVis
                    : bp.wallFog,
            px,
            py,
            TILE_W,
            TILE_H,
            isVisible ? 0.96 : 0.45
          );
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
        } else if (tile.kind === 'door') {
          ctx.fillStyle = isVisible ? '#1c140d' : '#0a0704';
          ctx.fillRect(px, py, TILE_W, TILE_H);
          drawPixelSprite(
            ctx,
            DOOR_GRID,
            isVisible
              ? { B: '#451a03', M: '#b45309', D: '#78350f', H: '#fde047' }
              : { B: '#271206', M: '#5c3111', D: '#3b1d08', H: '#854d0e' },
            px,
            py,
            TILE_W,
            TILE_H,
            isVisible ? 0.96 : 0.48
          );
        } else if (tile.kind === 'vault_door') {
          ctx.fillStyle = isVisible ? '#0f172a' : '#060a12';
          ctx.fillRect(px, py, TILE_W, TILE_H);
          drawPixelSprite(
            ctx,
            VAULT_DOOR_GRID,
            isVisible
              ? { C: '#cbd5e1', B: '#334155', M: '#475569', H: '#38bdf8', G: '#facc15' }
              : { C: '#475569', B: '#1e293b', M: '#334155', H: '#0369a1', G: '#854d0e' },
            px,
            py,
            TILE_W,
            TILE_H,
            isVisible ? 0.98 : 0.5
          );
          if (isVisible && tile.wallHp !== undefined && tile.maxWallHp && tile.wallHp < tile.maxWallHp) {
            const pct = Math.max(0, tile.wallHp / tile.maxWallHp);
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(px + 2, py + TILE_H - 3, TILE_W - 4, 2);
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(px + 2, py + TILE_H - 3, Math.round((TILE_W - 4) * pct), 2);
          }
        } else if (tile.kind === 'furniture') {
          const indoors = tile.feature === 'bed' || tile.feature === 'table' || tile.feature === 'shelf' || tile.feature === 'hearth' || tile.feature === 'workbench';
          ctx.fillStyle = indoors ? (isVisible ? '#1f170e' : '#0d0a06') : isVisible ? '#14110b' : '#0a0805';
          ctx.fillRect(px, py, TILE_W, TILE_H);
          const fg = FURNITURE_GRIDS[tile.feature ?? 'table'] ?? FURNITURE_GRIDS.table;
          // Searched containers stay put but read as spent.
          const spent = Boolean(tile.container?.opened);
          drawPixelSprite(ctx, fg.grid, fg.palette, px, py, TILE_W, TILE_H, (isVisible ? 1 : 0.4) * (spent ? 0.42 : 1));
        } else if (tile.kind === 'pillar') {
          ctx.fillStyle = isVisible ? bp.floorVis : bp.floorFog;
          ctx.fillRect(px, py, TILE_W, TILE_H);
          drawPixelSprite(
            ctx,
            PILLAR_GRID,
            isVisible
              ? bp.pillarVis
              : { B: '#1e293b', M: '#334155', D: '#0f172a' },
            px,
            py,
            TILE_W,
            TILE_H,
            isVisible ? 0.95 : 0.45
          );
        } else {
          ctx.fillStyle = isVisible ? bp.floorVis : bp.floorFog;
          ctx.fillRect(px, py, TILE_W, TILE_H);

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
          if ((tile.fireTurns ?? 0) > 0) {
            ctx.fillStyle = '#ea580c';
            ctx.globalAlpha = isVisible ? 0.2 : 0.08;
            ctx.fillRect(px + 1, py + 1, TILE_W - 2, TILE_H - 2);
            ctx.globalAlpha = 1;
            drawPixelSprite(
              ctx,
              FIRE_GRID,
              { R: '#ef4444', O: '#f97316', Y: '#fde047' },
              px,
              py,
              TILE_W,
              TILE_H,
              isVisible ? 0.96 : 0.35
            );
          } else if (tile.liquid) {
            const lc = LIQUID_COLORS[tile.liquid.kind];
            ctx.fillStyle = lc;
            ctx.globalAlpha = isVisible ? 0.14 : 0.05;
            ctx.fillRect(px + 1, py + 1, TILE_W - 2, TILE_H - 2);
            ctx.globalAlpha = 1;
            drawPixelSprite(
              ctx,
              LIQUID_GRID,
              { C: lc, H: '#f8fafc' },
              px,
              py,
              TILE_W,
              TILE_H,
              isVisible ? 0.9 : 0.32
            );
          } else if (tile.isAscensionPylon) {
            ctx.fillStyle = 'rgba(250, 204, 21, 0.24)';
            ctx.fillRect(px + 1, py + 1, TILE_W - 2, TILE_H - 2);
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 1.8;
            ctx.strokeRect(px + 2, py + 2, TILE_W - 4, TILE_H - 4);
            ctx.fillStyle = '#fef08a';
            ctx.font = 'bold 16px "DejaVu Sans Mono", monospace';
            ctx.fillText('▲', px + TILE_W / 2, py + TILE_H / 2 + 1);
          } else if (tile.isBecomingNook) {
            drawPixelSprite(
              ctx,
              NOOK_GRID,
              { C: '#94a3b8', G: '#22d3ee', W: '#e0f2fe' },
              px,
              py,
              TILE_W,
              TILE_H,
              isVisible ? 1 : 0.45
            );
          } else if (tile.kind === 'shrine') {
            drawPixelSprite(
              ctx,
              SHRINE_GRID,
              tile.shrineInspected
                ? { G: '#5eead4', C: '#155e75' }
                : { G: '#fde047', C: '#c084fc' },
              px,
              py,
              TILE_W,
              TILE_H,
              isVisible ? 1 : 0.4
            );
          } else if (tile.kind === 'stairs_down') {
            drawPixelSprite(
              ctx,
              STAIRS_DOWN_GRID,
              { B: isVisible ? '#155e75' : '#0c303d', C: isVisible ? '#22d3ee' : '#164e63' },
              px,
              py,
              TILE_W,
              TILE_H,
              isVisible ? 1 : 0.5
            );
          } else if (tile.kind === 'stairs_up') {
            drawPixelSprite(
              ctx,
              STAIRS_UP_GRID,
              { B: isVisible ? '#854d0e' : '#422006', C: isVisible ? '#fde047' : '#713f12' },
              px,
              py,
              TILE_W,
              TILE_H,
              isVisible ? 1 : 0.5
            );
          } else if (tile.kind === 'rubble') {
            drawPixelSprite(
              ctx,
              RUBBLE_GRID,
              isVisible ? bp.rubbleVis : bp.rubbleFog,
              px,
              py,
              TILE_W,
              TILE_H,
              isVisible ? 0.9 : 0.4
            );
          } else if (tile.feature === 'path' || tile.feature === 'hut_floor' || tile.feature === 'hut_door') {
            ctx.fillStyle = tile.feature === 'path' ? (isVisible ? '#1c1810' : '#0c0a07') : isVisible ? '#1f170e' : '#0d0a06';
            ctx.fillRect(px, py, TILE_W, TILE_H);
            if (tile.feature === 'path') {
              drawPixelSprite(ctx, PATH_GRID, { P: '#6b5f4b' }, px, py, TILE_W, TILE_H, isVisible ? 0.9 : 0.35);
            }
          } else if (tile.feature && HARVEST_GRIDS[tile.feature]) {
            const { grid, palette } = HARVEST_GRIDS[tile.feature];
            drawPixelSprite(ctx, grid, palette, px, py, TILE_W, TILE_H, isVisible ? 1 : 0.35);
          } else if (tile.feature === 'crop' || tile.feature === 'furrow') {
            ctx.fillStyle = isVisible ? '#17120a' : '#0a0805';
            ctx.fillRect(px, py, TILE_W, TILE_H);
            const cropLeaf = ['#65a30d', '#ca8a04', '#15803d', '#a16207'][(x * 3 + y * 5) % 4];
            drawPixelSprite(
              ctx,
              tile.feature === 'crop' ? CROP_GRID : FURROW_GRID,
              { G: '#3f6212', L: cropLeaf, D: '#44301a' },
              px,
              py,
              TILE_W,
              TILE_H,
              isVisible ? 0.95 : 0.35
            );
          } else {
            ctx.fillStyle = isVisible ? bp.dotVis : bp.dotFog;
            const dotGlyph =
              (x * 7 + y * 13 + tile.glyphVariant) % 11 === 0
                ? bp.dots[2]
                : (x * 5 + y * 3 + tile.glyphVariant) % 5 === 0
                  ? bp.dots[1]
                  : bp.dots[0];
            ctx.font = dotGlyph === '·' ? '14px "DejaVu Sans Mono", monospace' : '11px "DejaVu Sans Mono", monospace';
            ctx.fillText(dotGlyph, cx, cy);
          }
        }
      }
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
      drawGroundItemSprite(ctx, item, item.x * TILE_W, item.y * TILE_H);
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

    // Doors standing open: timber jambs, so a door that can be shut again reads differently from bare floor.
    for (let y = 0; y < MAP_H; y++) {
      for (let x = 0; x < MAP_W; x++) {
        const i = idxOf(x, y);
        if (game.explored[i] !== 1 || !isOpenDoorway(game.tiles[i])) continue;
        ctx.fillStyle = game.visible[i] === 1 ? '#b45309' : '#5c3111';
        ctx.fillRect(x * TILE_W, y * TILE_H, 2, TILE_H);
        ctx.fillRect((x + 1) * TILE_W - 2, y * TILE_H, 2, TILE_H);
      }
    }

    const drawCreature = (creature: TobActor, px: number, py: number) => {
      drawActorSpriteOnCanvas(ctx, creature, px, py, TILE_W, TILE_H);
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
      } else if (enemy.isFollower || calmMerchant) {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
        ctx.fillRect(px + 1, py + 1, TILE_W - 2, TILE_H - 2);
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

      if (enemy.isLegendary && !enemy.isBoss) {
        ctx.fillStyle = 'rgba(232, 121, 249, 0.2)';
        ctx.fillRect(px, py, TILE_W, TILE_H);
        ctx.strokeStyle = '#e879f9';
        ctx.lineWidth = 1;
        ctx.strokeRect(px + 0.5, py + 0.5, TILE_W - 1, TILE_H - 1);
      }
      if (enemy.isBoss) {
        ctx.fillStyle = 'rgba(250, 204, 21, 0.22)';
        ctx.fillRect(px, py, TILE_W, TILE_H);
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1;
        ctx.strokeRect(px + 0.5, py + 0.5, TILE_W - 1, TILE_H - 1);
      }
      if (enemy.isDormantBody || enemy.isTemporalClone) {
        // Your own body (empty) or an echo of it: same figure, half there.
        drawActorSpriteOnCanvas(ctx, enemy, px, py, TILE_W, TILE_H);
        ctx.save();
        ctx.setLineDash([2, 3]);
        ctx.strokeStyle = enemy.isDormantBody ? '#e879f9' : '#a78bfa';
        ctx.lineWidth = enemy.isDormantBody ? 2 : 1;
        ctx.strokeRect(px + 1, py + 1, TILE_W - 2, TILE_H - 2);
        ctx.restore();
      } else {
        drawCreature(enemy, px, py);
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
      ctx.fillStyle = 'rgba(254, 240, 138, 0.12)';
      ctx.fillRect(px + 1, py + 1, TILE_W - 2, TILE_H - 2);
      drawActorSpriteOnCanvas(ctx, p, px, py, TILE_W, TILE_H);
      if (p.id !== 'player') {
        // Wearing someone else (dominating, or trapped in a host for good).
        ctx.strokeStyle = '#e879f9';
        ctx.lineWidth = 2;
        ctx.strokeRect(px + 1, py + 1, TILE_W - 2, TILE_H - 2);
      }
    }

    for (const pop of game.recentPopups) {
      const cx = pop.x * TILE_W + TILE_W / 2;
      const cy = pop.y * TILE_H - 2;
      ctx.font = 'bold 12px "DejaVu Sans Mono", monospace';
      ctx.fillStyle = '#000000';
      ctx.fillText(pop.text, cx + 1, cy + 1);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, cx, cy);
    }

    if (targetingGrenadeId && lookCursor) {
      const gItem = game.player.inventory.find((i) => i.id === targetingGrenadeId);
      const outOfRange = Math.hypot(lookCursor.x - game.player.x, lookCursor.y - game.player.y) > 9.5;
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

      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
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
        (lookCursor.x - 1) * TILE_W + 1,
        (lookCursor.y - 1) * TILE_H + 1,
        TILE_W * 3 - 2,
        TILE_H * 3 - 2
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
        ctx.fillRect(0, 0, MAP_W * TILE_W, MAP_H * TILE_H);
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
          lt.kind !== 'pillar' &&
          hasTileLineOfSight(game.tiles, MAP_W, MAP_H, sx, sy, lookCursor.x, lookCursor.y, (t) => isOpaqueTile(t.kind));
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
  }, [phase, game, lookCursor, hoverTile, targetingAbility, targetingMissile, targetingGrenadeId, targetingPour, targetingSplashId, altOverlay, viewportTick]);

  // Zone Minimap Canvas
  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const mini = minimapRef.current;
    if (!mini) return;
    const ctx = mini.getContext('2d');
    if (!ctx) return;

    const scale = 6;
    const w = MAP_W * scale;
    const h = MAP_H * scale;
    if (mini.width !== w || mini.height !== h) {
      mini.width = w;
      mini.height = h;
    }

    ctx.fillStyle = '#03080a';
    ctx.fillRect(0, 0, w, h);

    for (let y = 0; y < MAP_H; y++) {
      for (let x = 0; x < MAP_W; x++) {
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
        ctx.fillRect(x * scale, y * scale, scale, scale);
      }
    }

    for (const e of game.enemies) {
      if (game.visible[idxOf(e.x, e.y)] !== 1) continue;
      ctx.fillStyle = e.isFollower || (e.isMerchant && !isHostileToPlayer(game, e)) ? '#38bdf8' : '#ef4444';
      ctx.fillRect(e.x * scale, e.y * scale, scale, scale);
    }

    ctx.fillStyle = '#fef08a';
    ctx.fillRect(game.player.x * scale, game.player.y * scale, scale, scale);
  }, [phase, game]);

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
    const gx = Math.floor(((e.clientX - rect.left) / rect.width) * MAP_W);
    const gy = Math.floor(((e.clientY - rect.top) / rect.height) * MAP_H);
    if (!inBounds(gx, gy)) return;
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
        applyUpdate((prev) => performEnterZone(prev));
      } else {
        travelTo(gx, gy);
      }
      return;
    }

    const gx = Math.floor(((e.clientX - rect.left) / rect.width) * MAP_W);
    const gy = Math.floor(((e.clientY - rect.top) / rect.height) * MAP_H);
    if (!inBounds(gx, gy)) return;

    if (targetingGrenadeId) {
      const gid = targetingGrenadeId;
      setTargetingGrenadeId(null);
      setLookCursor(null);
      applyUpdate((prev) => performThrowGrenade(prev, gid, gx, gy));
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
      rows.push({ key: 'h-pre', kind: 'header', label: 'Pregenerated Pilgrims' });
      for (const pr of CHARACTER_PRESETS) {
        rows.push({
          key: `pre-${pr.id}`,
          kind: 'action',
          label: pr.title,
          blurb: pr.subtitle,
          right: <span className="text-[#5e8089]">jump to summary &rsaquo;</span>,
          onActivate: () => {
            setBuild({ ...pr.build, playMode, customSeed: build.customSeed });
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
  const weapon = getActorWeapon(p);
  const hpPct = Math.max(0, Math.min(100, (p.hp / p.maxHp) * 100));
  const thirstLabel = p.thirst < 30 ? 'Quenched' : p.thirst < 65 ? 'Thirsty' : 'Parched';
  const thirstColor =
    p.thirst < 30 ? 'text-[#5eead4]' : p.thirst < 65 ? 'text-[#fbbf24]' : 'text-[#f87171]';
  const severedParts = p.bodyParts.filter((bp) => bp.severed);
  const tradeNpc = game.activeTradeNpcId
    ? game.enemies.find((e) => e.id === game.activeTradeNpcId) ?? null
    : null;
  const tradeStock = tradeNpc ? getTradeStock<TobItem>(tradeNpc) : [];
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
  const partParentId = (part: InvPart): string | null => {
    const has = (id: string) => p.bodyParts.some((bp) => bp.id === id);
    if (part.id === 'body' || part.id === 'missile') return null;
    let parent: string | null = null;
    const faceM = part.id.match(/^face(_\d+)?$/);
    const handM = part.id.match(/^([rl])_hand(_\d+)?$/);
    if (faceM) parent = `head${faceM[1] ?? ''}`;
    else if (handM) parent = `${handM[1]}_arm${handM[2] ?? ''}`;
    else if (part.grantedByItemId) {
      parent = p.bodyParts.find((bp) => bp.equipped?.id === part.grantedByItemId)?.id ?? null;
    }
    if (parent && has(parent)) return parent;
    return has('body') ? 'body' : null;
  };
  const equipRows: Array<{ part: InvPart; prefix: string }> = [];
  {
    const childrenOf = new Map<string | null, InvPart[]>();
    for (const bp of p.bodyParts) {
      const par = partParentId(bp);
      childrenOf.set(par, [...(childrenOf.get(par) ?? []), bp]);
    }
    const roots = [...(childrenOf.get(null) ?? [])].sort(
      (a, b) => (a.id === 'body' ? -1 : b.id === 'body' ? 1 : a.id === 'missile' ? 1 : b.id === 'missile' ? -1 : 0)
    );
    const walk = (part: InvPart, lead: string, isLast: boolean, depth: number) => {
      equipRows.push({ part, prefix: depth === 0 ? '' : `${lead}${isLast ? '└ ' : '├ '}` });
      const kids = childrenOf.get(part.id) ?? [];
      kids.forEach((k, i) => walk(k, depth === 0 ? '' : `${lead}${isLast ? '  ' : '│ '}`, i === kids.length - 1, depth + 1));
    };
    roots.forEach((r) => walk(r, '', true, 0));
  }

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
  const packGroups = PACK_CATEGORY_ORDER.map((cat) => ({
    cat,
    items: p.inventory.filter((it) => packCategory(it) === cat),
  })).filter((g) => g.items.length > 0);
  const packItems = packGroups.flatMap((g) => g.items);

  const itemStatLine = (it: TobItem): string => {
    if (it.unidentified) return '';
    if (isVesselItem(it)) {
      const held = getVesselDrams(it);
      const cap = getVesselCapacity(it);
      return held > 0 && it.liquidKind ? `${LIQUID_DEFS[it.liquidKind].shortLabel} ${held}/${cap}` : `empty 0/${cap}`;
    }
    if (it.kind === 'weapon') {
      const pv = (it.basePV ?? 4) + (it.mod === 'sharp' ? 1 : 0);
      return `PV${pv} ${it.diceCount ?? 1}d${it.diceSides ?? 4}${(it.dmgBonus ?? 0) > 0 ? `+${it.dmgBonus}` : ''}`;
    }
    if (it.kind === 'armor') {
      const tags: string[] = ['AV' + (it.av ?? 0) + ' DV' + (it.dv ?? 0)];
      if (it.maBonus) tags.push('MA+' + it.maBonus);
      if (it.intBonus) tags.push('INT+' + it.intBonus);
      if (it.wilBonus) tags.push('WIL+' + it.wilBonus);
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
    else applyUpdate((prev) => performUseOrEquipItem(prev, it.id));
  };
  const canScrap = (it: TobItem) => it.kind === 'weapon' || it.kind === 'armor';

  const eqIdx = Math.max(0, Math.min(invEquipIdx, equipRows.length - 1));
  const pkIdx = Math.max(0, Math.min(invPackIdx, packItems.length - 1));
  const tkIdx = Math.max(0, Math.min(invTinkerIdx, TINKER_RECIPES.length - 1));
  const cursorPart = equipRows[eqIdx]?.part ?? null;
  const cursorItem = packItems[pkIdx] ?? null;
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
    if (k === 'Escape' || k === 'i' || k === 'I') {
      setShowInventory(false);
      return true;
    }
    if (k === 't' || k === 'T') {
      setInvTab((t) => (t === 'gear' ? 'tinker' : 'gear'));
      return true;
    }
    if (invTab === 'tinker') {
      if (step) setInvTinkerIdx(clampStep(tkIdx, TINKER_RECIPES.length));
      else if (k === 'Enter' || k === ' ') {
        const rec = TINKER_RECIPES[tkIdx];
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
      else if ((k === 'Enter' || k === ' ') && cursorPart) openSwap(cursorPart);
      else if ((k === 'u' || k === 'U' || k === 'Delete' || k === 'Backspace') && cursorPart?.equipped) {
        const partId = cursorPart.id;
        applyUpdate((prev) => performUnequipPart(prev, partId));
      }
      return true;
    }
    if (step) setInvPackIdx(clampStep(pkIdx, packItems.length));
    else if (cursorItem) {
      const id = cursorItem.id;
      if (k === 'Enter' || k === ' ') doItemPrimary(cursorItem);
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
        label: `${e.name} (${e.hp}/${e.maxHp})${e.isFollower && e.holdZone === game.zoneName ? ' · holding' : ''}`,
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
    for (let y = 0; y < MAP_H; y++) {
      for (let x = 0; x < MAP_W; x++) {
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
        ? 'HERE · Enter/Click @ to descend'
        : `${steps} ${steps === 1 ? 'tile' : 'tiles'} (${focusOw.visited ? 'charted' : 'uncharted'})`;
    const tagStr = tags.length > 0 ? ` [${tags.join(' · ')}]` : '';
    const lost = Math.round(getOverworldLostChance(game, focusOw.biome) * 100);
    const danger = `${HAZARD_TIER_LABELS[getOverworldHazardTier(focusOw.biome)]}${lost > 0 ? `, ${lost}% to get lost` : ''}`;
    return `${focusOw.name}${tagStr} [${focusOw.x},${focusOw.y}] · ${danger} · ${status}`;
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
        return { verb: 'FIRE', detail: `${gun?.name ?? 'No missile'} · ${getActorAmmoCount(p, kind)} ${AMMO_LABELS[kind]}`, go: 'Fire' };
      }
      if (targetingAbility) return { verb: 'USE', detail: MUTATION_DEFS[targetingAbility].name, go: 'Use' };
      if (targetingGrenadeId) {
        const g = p.inventory.find((i) => i.id === targetingGrenadeId);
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
    const reach = aim.max === undefined ? '' : aim.min ? ` (${aim.min}-${aim.max})` : `/${aim.max}`;
    return {
      ...aim,
      target: !seen ? 'Out of sight' : foe ? foe.name : dx || dy ? 'Open tile' : 'Yourself',
      hp: foe ? `${foe.hp}/${foe.maxHp}` : '',
      range: `${aim.square ? steps : Math.round(Math.hypot(dx, dy))}${reach} tiles`,
      bad: !seen || tooFar || tooNear,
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

  const inspectCardSide = inspectCardData ? pickInspectCardSide(inspectCardData.x, p.x) : 'right';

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
      ? [{ key: 'over', label: 'OVERBURDENED', tone: '#ef4444', title: 'Carrying too much: Quickness is halved.' }]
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
  // One dock row until the pilgrim has enough abilities to need a second; keyed on count so the map never jitters.
  const dockRows = p.abilities.length <= 2 ? 1 : 2;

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
            <Stat k="STR">{p.attrs.str}</Stat>
            <Stat k="AGI">{p.attrs.agi}</Stat>
            <Stat k="TOU">{p.attrs.tou}</Stat>
            {/* Effective values: worn gear and implants move these three */}
            {([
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
              title={`Carry Weight: ${carryWt} / ${carryCap} lbs (Water = 0.25 lbs/dram). Overburdened halves Quickness.`}
            >
              {Math.round(carryWt)}/{carryCap}
            </Stat>
            <Stat k="BITS" tone="#c084fc" title="Tinkering bits">{p.bits ?? 0}</Stat>
            {getPsychicGlimmer(p) > 0 && (
              <Stat k="GLIM" tone="#e879f9" title="Psychic Glimmer: radiates across dimensions as your mental mutations & Ego grow">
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
                  ? applyUpdate((prev) => performEnterZone(prev))
                  : applyUpdate((prev) => performExitToOverworld(prev))
              }
            />
            <NavPill icon={<Shield className="w-3 h-3" />} k={kc('i')} tone="#fde68a" active={showInventory} title="Inventory, Limbs & Gear (I)" onClick={() => setShowInventory((v) => !v)} />
            <NavPill icon={<Users className="w-3 h-3" />} k={kc('f')} tone="#fbbf24" active={showFactions} title="Faction Reputation (F)" onClick={() => setShowFactions((v) => !v)} />
            <NavPill
              icon={<BookOpen className="w-3 h-3" />}
              k={kc('j')}
              tone="#c084fc"
              active={showJournal}
              badge={openQuests}
              title={`Journal: Sultan Lore & Quests (J)${openQuests > 0 ? ` · ${openQuests} open` : ''}`}
              onClick={() => setShowJournal((v) => !v)}
            />
            <NavPill
              icon={<Swords className="w-3 h-3" />}
              k={kc('k')}
              tone="#93c5fd"
              active={showSkills}
              badge={buildPoints}
              className={buildPoints > 0 && !showSkills ? '!bg-[#2a220a] !border-[#fde047]' : ''}
              title={`Attributes, Skills, Mutations & Stances (K)${buildPoints > 0 ? ` · ${buildPoints} points to spend` : ''}`}
              onClick={() => setShowSkills((v) => !v)}
            />
            <NavPill icon={<Flame className="w-3 h-3" />} k={kc('c')} tone="#fb923c" active={showCampfire} title="Campfire Cooking & Flasks (C)" onClick={() => setShowCampfire((v) => !v)} />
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
          {inspectCardData && !game.gameOver && !showInventory && !showFactions && !showJournal && !showSkills && !showCampfire && !showNook && !tradeNpc && (
            <div
              data-testid="tob-inspect-card"
              className={`pointer-events-none absolute z-10 w-[238px] overflow-hidden bg-[#061216]/95 border border-[#2d6270] p-2.5 text-[11px] shadow-lg space-y-1.5 ${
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
                return (
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <div className="bg-[#040b0e] border border-[#1f444f] p-1 shrink-0">
                        <ActorPortrait actor={a} size={28} />
                      </div>
                      <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className={`font-bold uppercase ${a.isFollower ? 'text-[#38bdf8]' : calmMerchant ? 'text-[#5eead4]' : hostile ? 'text-[#f87171]' : 'text-[#fde047]'}`}>
                        {a.isDormantBody ? 'Your empty body' : a.isFollower && a.beguiled ? 'Thrall' : a.isFollower ? 'Companion' : calmMerchant ? 'Water-Keeper' : hostile ? (a.provoked ? 'Provoked' : 'Hostile') : 'Neutral'}
                      </span>
                      <span className="text-[#9ec2cb]">
                        HP <strong className="text-white">{a.hp}/{a.maxHp}</strong>
                      </span>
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
                    <div className="flex items-center gap-2 text-[10px] text-[#92b8c2]">
                      <span>AV:<strong className="text-[#5eead4]">{getActorAV(a)}</strong></span>
                      <span>DV:<strong className="text-[#4ade80]">{getActorDV(a)}</strong></span>
                      <span>T:<strong className="text-[#e4f1f3]">{a.temp ?? 25}°</strong></span>
                      {threat && (
                        <strong className="ml-auto uppercase" style={{ color: threat.color }}>
                          {threat.label}
                        </strong>
                      )}
                    </div>
                      </div>
                    </div>
                    <div className="text-[10px] italic text-[#9ec2cb] border-t border-[#183942] pt-1.5 mt-1 leading-snug">
                      {getCreatureLore(a.name, a.faction, a.isMerchant)}
                    </div>
                    {((a.burnTurns ?? 0) > 0 || (a.freezeTurns ?? 0) > 0 || (a.stunTurns ?? 0) > 0 || (a.cleavePenalty ?? 0) > 0 || (a.poisonTurns ?? 0) > 0 || a.bleedTurns > 0) && (
                      <div className="flex flex-wrap gap-1">
                        {(a.burnTurns ?? 0) > 0 && <span className="px-1 bg-[#3b150c] text-[#fed7aa] text-[9px]">BURN {a.burnTurns}t</span>}
                        {(a.freezeTurns ?? 0) > 0 && <span className="px-1 bg-[#0c2c38] text-[#cffafe] text-[9px]">FROZEN {a.freezeTurns}t</span>}
                        {(a.stunTurns ?? 0) > 0 && <span className="px-1 bg-[#362c0b] text-[#fde047] text-[9px]">STUN {a.stunTurns}t</span>}
                        {(a.cleavePenalty ?? 0) > 0 && <span className="px-1 bg-[#3b190c] text-[#fdba74] text-[9px]">-{a.cleavePenalty} AV</span>}
                        {(a.poisonTurns ?? 0) > 0 && <span className="px-1 bg-[#1b2e0f] text-[#d9f99d] text-[9px]">POISON {a.poisonTurns}t</span>}
                        {a.bleedTurns > 0 && <span className="px-1 bg-[#3b1116] text-[#fecaca] text-[9px]">BLEED {a.bleedTurns}t</span>}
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
                    {inspectCardData.tile.liquid && (
                      <span className="text-[#38bdf8] uppercase">
                        Pool: {inspectCardData.tile.liquid.kind} ({inspectCardData.tile.liquid.drams} dr)
                      </span>
                    )}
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
                    <Volume2 className="w-3.5 h-3.5 text-[#5eead4]" /> Volume Controls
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
                    ['J', 'Open your journal. Someone in town has work for you, and it names them.'],
                    ['M', 'Leave for the overworld from any surface zone, then press Enter to explore where you stand.'],
                    ['O', 'Auto-explore. It gathers what nobody owns, searches chests, and halts when danger appears. > walks you to stairs you have seen.'],
                    ['`', 'Rest until healed. Backspace lists every place you know and walks you there.'],
                    ['L', 'Look before you fight. Every creature shows a threat rating against you as you stand.'],
                  ] as const).map(([k, text]) => (
                    <div key={k} className="flex gap-2.5">
                      <span className="w-10 shrink-0 text-right font-bold text-[#fde047]">{k}</span>
                      <span>{text}</span>
                    </div>
                  ))}
                  <div className="border-t border-[#1f444f] pt-2 text-[#9ec2cb]">
                    Water is both your drink and your coin. Dunes and river banks are the gentlest ground;
                    kiln ruins, mountains and fungal marshes kill the unready.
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
                    <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">;</span><span className="text-[#d7eef2] text-right">Companions: Hold Here / Follow</span></div>
                    <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">X / Shift+X</span><span className="text-[#d7eef2] text-right">Fire at Lock / Manual Aim</span></div>
                    <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">T</span><span className="text-[#d7eef2] text-right">Throw Grenade</span></div>
                    <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">Shift+A / Ctrl+A</span><span className="text-[#d7eef2] text-right">Attack Nearest / Auto-Attack</span></div>
                    <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">Ctrl + Dir</span><span className="text-[#d7eef2] text-right">Force-Attack Neutral / Ally</span></div>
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

          {/* Death Overlay */}
          {game.victory && !game.victoryDismissed && !game.gameOver && (
            <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-20">
              <div className="w-[480px] bg-[#09161b] border-2 border-[#facc15] p-6 text-center shadow-2xl">
                <div className="text-xs tracking-[0.28em] text-[#fde047] uppercase mb-1">
                  Stratum -5 Sanctum Cleared
                </div>
                <div className="text-2xl font-bold text-[#fef08a] tracking-[0.12em] mb-3">
                  SULTAN VAULT CONQUERED
                </div>
                <div className="text-sm text-[#e4f1f3] mb-4">
                  {game.victorySummary || 'The Chrome Cherub lies shattered and the Vault of Tob is yours.'}
                </div>
                <div className="text-xs text-[#92b8c2] mb-5">
                  Level {p.level} &middot; Turn {game.turn} &middot; Water: {p.waterDrams}$
                </div>
                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => applyUpdate((prev) => performDismissVictory(prev))}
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
                      onClick={() => {
                        const restored = loadTobCheckpoint();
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
            const nextSkill = (Object.keys(SKILL_DEFS) as SkillId[]).find((sk) => !p.skills?.includes(sk));
            const terms = getTradeTerms(game, tradeNpc);
            const canBarter = canBarterWith(game, tradeNpc);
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
              (terms.oathbreakerPenalty > 0 ? ` · Oathbreaker ${signedPct(-terms.oathbreakerPenalty)}` : '');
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
                onClick={() => setGame((prev) => ({ ...prev, activeTradeNpcId: null }))}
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
                        onClick={() => applyUpdate((prev) => performRequestQuest(prev))}
                        className="px-2 py-0.5 bg-[#1b1433] hover:bg-[#2c2152] border border-[#c084fc]/80 text-[10px] font-bold uppercase text-[#e9d5ff] cursor-pointer"
                      >
                        + Contract
                      </button>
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
                        onClick={() => setGame((prev) => ({ ...prev, activeTradeNpcId: null }))}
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
                      {prof.serviceLabel && (
                        <button
                          type="button"
                          onClick={() => applyUpdate((prev) => performNpcService(prev, tradeNpc.id))}
                          className="px-2 py-0.5 bg-[#0e2a33] hover:bg-[#164250] border border-[#22d3ee] text-[10px] font-bold uppercase text-[#a5f3fc] cursor-pointer shrink-0"
                        >
                          {prof.serviceLabel}
                        </button>
                      )}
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
                          {nextSkill && (
                            <button
                              type="button"
                              disabled={fRep < 100}
                              onClick={() => applyUpdate((prev) => performRitualLearnSkill(prev, tradeNpc.id, nextSkill))}
                              className="px-2 py-0.5 border border-[#fde047]/70 bg-[#262009] hover:bg-[#3d330f] disabled:opacity-40 text-[10px] font-bold uppercase text-[#fef08a] cursor-pointer disabled:cursor-not-allowed"
                            >
                              Learn {SKILL_DEFS[nextSkill].name} (-100 Rep)
                            </button>
                          )}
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
                          tradeStock.map((item) => {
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
                          })
                        )}
                      </div>
                    </div>

                    {/* Player Satchel */}
                    <div className="flex flex-col min-h-0">
                      <div className="px-3 py-1.5 bg-[#061115] border-b border-[#183640] flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.14em] text-[#4ade80] shrink-0">
                        <span>Your Satchel ({p.inventory.length})</span>
                        <span className="text-[#6e929c] normal-case tracking-normal font-normal">Click to stage</span>
                      </div>
                      <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
                        {p.inventory.length === 0 ? (
                          <div className="text-xs text-[#5d828a] italic p-1">Nothing to sell.</div>
                        ) : (
                          p.inventory.filter((item) => !item.questId).map((item) => {
                            const staged = stagedSellIds.includes(item.id);
                            return (
                              <button
                                key={item.id}
                                type="button"
                                aria-pressed={staged}
                                disabled={!canBarter}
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
                                  <span className="text-[#4ade80] font-bold shrink-0">
                                    {staged ? '✓ ' : ''}+{getTradeSellPrice(item, terms)} dr
                                  </span>
                                </div>
                              </button>
                            );
                          })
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

          {/* Becoming Nook Surgical Modal */}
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
                  className="relative w-full max-w-[980px] h-full max-h-[600px] bg-[#08151a] border border-[#60a5fa]/75 flex flex-col font-mono"
                  onClick={(e) => e.stopPropagation()}
                >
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
                        Martial &amp; Utility Styles
                      </div>
                      <div className={`flex-1 overflow-y-auto p-3 ${isMutant ? 'space-y-2' : 'grid grid-cols-2 gap-2 content-start'}`}>
                        {skillIds.map((sid) => {
                          const def = SKILL_DEFS[sid];
                          const owned = Boolean(p.skills?.includes(sid));
                          const canBuy = !owned && (p.skillPoints ?? 0) >= def.cost;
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
                                  <span className="text-[9px] uppercase px-1.5 py-0.5 bg-[#061013] border border-[#1f444f] text-[#5eead4]">
                                    {def.weaponClass.replace('_', ' ')}
                                  </span>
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
                                {owned ? 'Learned' : `${def.cost} SP`}
                              </button>
                            </div>
                          );
                        })}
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
            const doneCount = quests.filter((q) => q.completed).length;
            const sultans = game.sultans || [];
            const loreFound = (game.discoveredLoreIds || []).length;
            const loreTotal = sultans.length * 2;
            return (
              <div
                className="absolute inset-0 bg-black/80 flex items-center justify-center z-20 p-3"
                onClick={() => setShowJournal(false)}
              >
                <div
                  className="relative w-full max-w-[960px] h-full max-h-[600px] bg-[#08151a] border border-[#c084fc]/70 flex flex-col font-mono"
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Header */}
                  <div className="flex items-center justify-between gap-3 px-3 py-1.5 border-b border-[#1f444f] shrink-0">
                    <div className="flex items-baseline gap-2.5 min-w-0">
                      <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#e9d5ff]">
                        Chronicle of Sultans &amp; Quests
                      </span>
                      <span className="text-[10px] text-[#7fa4ad]">
                        Contracts <strong className="text-[#fde047]">{doneCount}/{quests.length}</strong>
                        {' · '}
                        Lore <strong className="text-[#c084fc]">{loreFound}/{loreTotal}</strong>
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowJournal(false)}
                      className="px-2 py-0.5 bg-[#0a171c] hover:bg-[#13303a] border border-[#2f6370] text-[10px] font-bold text-[#9ab7be] hover:text-white cursor-pointer"
                    >
                      [ESC / J]
                    </button>
                  </div>

                  {/* Split Body */}
                  <div className="grid grid-cols-2 divide-x divide-[#1f444f] flex-1 min-h-0">
                    {/* Quests Column */}
                    <div className="flex flex-col min-h-0">
                      <div className="px-3 py-1.5 bg-[#061115] border-b border-[#183640] text-[10px] font-bold uppercase tracking-[0.14em] text-[#fde047] shrink-0">
                        Pilgrimage Contracts
                      </div>
                      <div className="flex-1 overflow-y-auto p-3 space-y-2">
                        {quests.length === 0 ? (
                          <div className="text-xs text-[#6e929c] italic">
                            No active contracts. Speak with Water-Keepers to take on errands.
                          </div>
                        ) : (
                          quests.map((q) => {
                            const pct = Math.max(0, Math.min(100, Math.round((Math.min(q.progress, q.targetCount) / Math.max(1, q.targetCount)) * 100)));
                            return (
                              <div
                                key={q.id}
                                className={`p-2.5 border ${
                                  q.completed
                                    ? 'bg-[#0b241b]/80 border-[#4ade80]/60'
                                    : 'bg-[#0a181e] border-[#1f444f]'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className={`text-xs font-bold truncate ${q.completed ? 'text-[#86efac]' : 'text-[#fde047]'}`}>
                                    {q.completed ? '[DONE] ' : ''}{q.title}
                                  </span>
                                  <span className="text-[10px] font-bold text-[#5eead4] shrink-0">
                                    {Math.min(q.progress, q.targetCount)}/{q.targetCount}
                                  </span>
                                </div>
                                <div className="w-full h-1 bg-[#061013] mt-1.5 mb-1.5">
                                  <div
                                    className="h-full"
                                    style={{ width: `${pct}%`, backgroundColor: q.completed ? '#4ade80' : '#facc15' }}
                                  />
                                </div>
                                <div className="text-[11px] leading-snug text-[#b7d4dc]">{q.description}</div>
                                <div className="text-[10px] text-[#7fa4ad] mt-1.5 flex items-center justify-between">
                                  <span>Giver: {q.giver}</span>
                                  <span className="text-[#38bdf8]">+{q.rewardDrams}$ · +{q.rewardXp} XP</span>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>

                    {/* Sultan History Column */}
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
                            </div>
                          );
                        })}
                      </div>
                    </div>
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
                  className="relative w-full max-w-[860px] h-full max-h-[600px] bg-[#08151a] border border-[#fde047]/70 flex flex-col font-mono"
                  onClick={(e) => e.stopPropagation()}
                >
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
                                {status} ({rep >= 0 ? `+${rep}` : rep})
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
                    <span>Cross-faction rivalries are live — Hostile &lt; 0 · Neutral 0+ · Friendly 50+ · Allied 100+</span>
                    <span>[ESC / F] Close</span>
                  </div>
                </div>
              </div>
            );
          })()}

          {showInventory && !game.gameOver && (() => {
            const fitsCount = (part: InvPart) =>
              p.inventory.filter((it) => !it.unidentified && it.slot === part.slot).length;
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
                        title="Scrap into Tinker Bits & Tiered Salvage"
                        className="px-2 py-1 bg-[#1e1528] hover:bg-[#312142] border border-[#7e22ce] text-[10px] font-bold uppercase text-[#d8b4fe] cursor-pointer"
                      >
                        <span className="text-[#fde047]">X</span> Scrap
                      </button>
                    )}
                    {canScrap(it) && !it.unidentified && (
                      <button
                        type="button"
                        onClick={() => applyUpdate((prev) => performReverseEngineerItem(prev, it.id))}
                        title="Destroy item to permanently learn its blueprint (+25 XP & bonus bits)"
                        className="px-2 py-1 bg-[#0e222a] hover:bg-[#163642] border border-[#22d3ee] text-[10px] font-bold uppercase text-[#a5f3fc] cursor-pointer"
                      >
                        <span className="text-[#fde047]">R</span> RevEng
                      </button>
                    )}
                  </div>
                )}
                {inPack && !it.unidentified && (it.recoilerKind || it.ammoKind === 'cell') && (
                  <div className="flex flex-wrap items-center gap-1 pt-1.5 border-t border-[#16313a]">
                    <span className="text-[10px] text-[#7fa4ad] w-full">
                      Power cell: {it.powerCell ? POWER_CELL_DEFS[it.powerCell].label : 'empty'}
                    </span>
                    {(['solar', 'chem', 'nuclear', 'antimatter'] as PowerCellKind[]).map((ck) => {
                      const cost = ck === 'solar' ? 1 : ck === 'chem' ? 2 : ck === 'nuclear' ? 4 : 6;
                      const ok = (p.bits ?? 0) >= cost;
                      return (
                        <button
                          key={ck}
                          type="button"
                          disabled={!ok}
                          title={`Socket ${POWER_CELL_DEFS[ck].label} (${POWER_CELL_DEFS[ck].maxCharge} charge, ${cost}b)`}
                          onClick={() => applyUpdate((prev) => performSwapPowerCell(prev, it.id, ck))}
                          className={`px-1.5 py-0.5 text-[10px] uppercase border ${
                            ok
                              ? 'bg-[#0b232a] hover:bg-[#143d49] border-[#22d3ee]/70 text-[#a5f3fc] cursor-pointer'
                              : 'bg-[#071216] border-[#18333b] text-[#4b6a72] cursor-not-allowed'
                          }`}
                        >
                          {ck} {cost}b
                        </button>
                      );
                    })}
                  </div>
                )}
                {inPack && it.kind === 'weapon' && !it.unidentified && getItemMods(it).length < 3 && (
                  <div className="flex flex-wrap items-center gap-1 pt-1.5 border-t border-[#16313a]">
                    <span className="text-[10px] text-[#7fa4ad] w-full">Mods ({getItemMods(it).length}/3)</span>
                    {UI_MOD_ORDER.filter((m) => !getItemMods(it).includes(m)).map((m) => {
                      const mDef = WEAPON_MOD_DEFS[m];
                      const ok = (p.bits ?? 0) >= mDef.bitsCost;
                      return (
                        <button
                          key={m}
                          type="button"
                          disabled={!ok}
                          title={`${mDef.label} (${mDef.bitsCost}b): ${mDef.summary}`}
                          onClick={() => applyUpdate((prev) => performModItem(prev, it.id, m))}
                          className={`px-1.5 py-0.5 text-[10px] uppercase border ${
                            ok
                              ? 'bg-[#0b2028] hover:bg-[#153a47] border-[#38bdf8]/70 text-[#bae6fd] cursor-pointer'
                              : 'bg-[#071216] border-[#18333b] text-[#4b6a72] cursor-not-allowed'
                          }`}
                        >
                          {mDef.shortLabel}
                        </button>
                      );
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
                        <span className="text-[#7fa4ad]">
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
                      {/* LEFT: paper doll / limb tree */}
                      <div
                        className={`w-[300px] shrink-0 flex flex-col min-h-0 border-r ${invPane === 'equip' ? 'border-[#5eead4]/40' : 'border-[#1f444f]'}`}
                        onMouseDown={() => setInvPane('equip')}
                      >
                        {paneHead('Equipment', invPane === 'equip')}
                        <div className="flex items-center gap-2.5 px-2.5 py-2 border-b border-[#16313a] shrink-0">
                          <div className="border border-[#1f444f] bg-[#050d10] p-1">
                            <PilgrimPortrait actor={p} size={34} />
                          </div>
                          <div className="min-w-0 text-[11px] leading-tight">
                            <div className="text-[#fde047] font-bold truncate">{p.name}</div>
                            <div className="text-[#9ec2cb] mt-0.5">
                              <span className="text-[#5eead4]">AV</span> {av} · <span className="text-[#5eead4]">DV</span> {dv} · <span className="text-[#c084fc]">MA</span> {ma} · <span className="text-[#f87171]">HP</span> {p.hp}/{p.maxHp}
                            </div>
                            <div className="text-[#9ec2cb] truncate mt-0.5">
                              <span className="text-[#fde68a]">{weapon.name}</span> {weapon.diceCount}d{weapon.diceSides} PV{weapon.pv}
                            </div>
                          </div>
                        </div>
                        <div className="flex-1 min-h-0 overflow-y-auto py-1">
                          {equipRows.map(({ part, prefix }, i) => {
                            const isCur = invPane === 'equip' && i === eqIdx;
                            return (
                              <div
                                key={part.id}
                                data-inv-cursor={isCur ? '1' : undefined}
                                onMouseEnter={() => {
                                  setInvPane('equip');
                                  setInvEquipIdx(i);
                                }}
                                onClick={() => openSwap(part)}
                                className={`flex items-center gap-1 px-2 py-[3px] text-xs cursor-pointer border-l-2 ${
                                  isCur ? 'bg-[#12303a] border-[#fde047]' : i === eqIdx ? 'bg-[#0c1f25] border-transparent' : 'border-transparent hover:bg-[#0c2026]'
                                }`}
                              >
                                <span className="text-[#2f6370] whitespace-pre shrink-0">{prefix}</span>
                                <span
                                  className={`shrink-0 ${part.severed ? 'text-[#ef4444] line-through' : isCur ? 'text-[#ecfeff]' : 'text-[#7fa4ad]'}`}
                                >
                                  {part.label}
                                </span>
                                <span className="flex-1 border-b border-dotted border-[#16313a] mx-1 translate-y-[3px]" />
                                {part.severed ? (
                                  <span className="text-[10px] font-bold text-[#ef4444] shrink-0">
                                    SEVERED{part.regrowTurns > 0 ? ` ${part.regrowTurns}t` : ''}
                                  </span>
                                ) : part.equipped ? (
                                  <span className="truncate font-bold max-w-[150px]" style={{ color: part.equipped.color }}>
                                    {part.equipped.name}
                                  </span>
                                ) : (
                                  <span className="text-[#3b6570] shrink-0">-</span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* CENTER: categorized pack */}
                      <div
                        className={`flex-1 min-w-0 flex flex-col min-h-0 border-r ${invPane === 'pack' ? 'border-[#5eead4]/40' : 'border-[#1f444f]'}`}
                        onMouseDown={() => setInvPane('pack')}
                      >
                        {paneHead(
                          'Inventory',
                          invPane === 'pack',
                          <span className="normal-case tracking-normal font-normal text-[#7fa4ad]">{p.inventory.length} items</span>
                        )}
                        <div className="flex-1 min-h-0 overflow-y-auto py-1">
                          {packItems.length === 0 && (
                            <div className="px-3 py-2 text-xs text-[#5d828a] italic">Your pack is empty.</div>
                          )}
                          {packGroups.map((g) => (
                            <div key={g.cat}>
                              <div className="flex items-center justify-between px-3 pt-1.5 pb-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#5e8089]">
                                <span>{g.cat}</span>
                                <span className="font-normal tracking-normal">
                                  {Math.round(g.items.reduce((s, it) => s + getItemWeight(it), 0) * 10) / 10}#
                                </span>
                              </div>
                              {g.items.map((it) => {
                                const i = packItems.indexOf(it);
                                const isCur = invPane === 'pack' && i === pkIdx;
                                return (
                                  <div
                                    key={it.id}
                                    data-inv-cursor={isCur ? '1' : undefined}
                                    onMouseEnter={() => {
                                      setInvPane('pack');
                                      setInvPackIdx(i);
                                    }}
                                    onClick={() => doItemPrimary(it)}
                                    className={`flex items-center gap-2 pl-3 pr-3 py-[3px] text-xs cursor-pointer border-l-2 ${
                                      isCur ? 'bg-[#12303a] border-[#fde047]' : i === pkIdx ? 'bg-[#0c1f25] border-transparent' : 'border-transparent hover:bg-[#0c2026]'
                                    }`}
                                  >
                                    <span className="w-4 text-center font-bold shrink-0" style={{ color: it.unidentified ? '#e879f9' : it.color }}>
                                      {it.glyph}
                                    </span>
                                    <span
                                      className="truncate"
                                      style={{ color: it.unidentified ? '#e879f9' : isCur ? '#ecfeff' : '#b7d6de' }}
                                    >
                                      {it.unidentified ? `? ${it.unidentifiedName || 'Strange Artifact'}` : it.name}
                                    </span>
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
                          ))}
                        </div>
                      </div>

                      {/* RIGHT: detail of whatever the cursor is on */}
                      <div className="w-[290px] shrink-0 flex flex-col min-h-0">
                        {paneHead('Detail', false)}
                        <div className="flex-1 min-h-0 overflow-y-auto p-3">
                          {invPane === 'equip' ? (
                            cursorPart ? (
                              <div className="flex flex-col gap-2.5">
                                <div>
                                  <div className="text-[10px] uppercase tracking-[0.16em] text-[#7fa4ad]">
                                    {cursorPart.label} · {cursorPart.slot}
                                  </div>
                                  {cursorPart.severed && (
                                    <div className="text-xs text-[#ef4444] mt-1">
                                      Severed.{cursorPart.regrowTurns > 0 ? ` Regrows in ${cursorPart.regrowTurns} turns.` : ''}
                                    </div>
                                  )}
                                </div>
                                {cursorPart.equipped ? (
                                  renderItemDetail(cursorPart.equipped, false)
                                ) : (
                                  !cursorPart.severed && <div className="text-xs text-[#5e8089] italic">Nothing equipped.</div>
                                )}
                                {!cursorPart.severed && (
                                  <div className="text-[11px] text-[#9ec2cb] border-t border-[#16313a] pt-2">
                                    {fitsCount(cursorPart)} item{fitsCount(cursorPart) === 1 ? '' : 's'} in your pack fit this slot.
                                  </div>
                                )}
                              </div>
                            ) : null
                          ) : cursorItem ? (
                            renderItemDetail(cursorItem, true)
                          ) : (
                            <div className="text-xs text-[#5e8089] italic">Nothing selected.</div>
                          )}
                        </div>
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
                        </div>
                      </div>
                      <div className="w-[290px] shrink-0 flex flex-col min-h-0">
                        {paneHead('Detail', false)}
                        {(() => {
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
                              <KeyHint k="⏎">Swap</KeyHint>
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
                                  <KeyHint k="⏎">{cursorItem ? itemPrimaryLabel(cursorItem) ?? 'Use' : 'Use'}</KeyHint>
                                  <KeyHint k="X">Scrap</KeyHint>
                                  <KeyHint k="R">RevEng</KeyHint>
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
            <div className="text-[10px] uppercase tracking-[0.12em] text-[#7fa4ad] font-bold mb-0.5 shrink-0">
              Message log
            </div>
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
          {targetPrompt ? (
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
          <div className="shrink-0 flex items-center gap-1.5 text-[#a3c6cf]">
            <Swords className="w-3.5 h-3.5 text-[#fde68a]" />
            <strong className="text-[#fde68a]">{weapon.name}</strong> · PV{' '}
            <strong className="text-[#5eead4]">{weapon.pv}</strong> · {weapon.diceCount}d
            {weapon.diceSides}
          </div>
        </div>

        {/* Action dock: abilities, then weapon, target lock and combat verbs. Pills shrink, never overflow. */}
        {(() => {
          const lockedT = getLockedHostileTarget(game);
          const chargeCd = p.combatCooldowns?.charge ?? 0;
          const jukeCd = p.combatCooldowns?.juke ?? 0;
          const disarmCd = p.combatCooldowns?.disarm ?? 0;
          const missile = getPlayerMissileWeapon(p);
          const missileAmmoKind = getMissileAmmoKind(missile);
          const missileAmmo = getActorAmmoCount(p, missileAmmoKind);
          const stance = p.stance ?? 'dueling';
          return (
            <div className={`px-2 py-[3px] flex gap-1 overflow-hidden ${dockRows === 1 ? 'h-[28px]' : 'h-[50px] flex-col'}`}>
                {/* Abilities */}
                <div className={dockRows === 1 ? 'contents' : 'flex-1 min-h-0 flex gap-1'}>
                  {p.abilities.map((ab, idx) => {
                    const def = MUTATION_DEFS[ab.id];
                    const ready = ab.cooldownLeft === 0 && (ab.maxCharges === 0 || ab.charges > 0);
                    return (
                      <DockBtn
                        key={ab.id}
                        icon={renderAbilityIcon(ab.id)}
                        label={def.name}
                        status={ab.cooldownLeft > 0 ? `CD ${ab.cooldownLeft}t` : ab.maxCharges > 0 ? `${ab.charges}/${ab.maxCharges}` : ''}
                        hotkey={idx < 9 ? String(idx + 1) : undefined}
                        state={targetingAbility === ab.id ? 'active' : ready ? 'ready' : 'disabled'}
                        accent="#d8b4fe"
                        title={`${def.name}: ${def.summary}`}
                        onClick={() => beginTargeting(ab.id)}
                      />
                    );
                  })}
                </div>

                {/* Missile weapon, stance, target lock, combat verbs, movement */}
                <div className={dockRows === 1 ? 'contents' : 'flex-1 min-h-0 flex gap-1'}>
                  <DockBtn
                    icon={<Crosshair className="w-3.5 h-3.5 text-[#f87171] shrink-0" />}
                    label={missile?.name || 'No Missile'}
                    status={
                      missile
                        ? `${missileAmmo} ${missileAmmoKind === 'arrow' ? 'arr' : missileAmmoKind === 'slug' ? 'slugs' : 'cells'}`
                        : ''
                    }
                    hotkey="X"
                    state={targetingMissile ? 'active' : missile && missileAmmo > 0 ? 'ready' : 'disabled'}
                    accent="#f87171"
                    title={
                      missile
                        ? `Fire ${missile.name} — ${missileAmmo} ${AMMO_LABELS[missileAmmoKind]} (X)`
                        : 'No missile weapon equipped (X)'
                    }
                    onClick={beginMissileTargeting}
                  />
                  {p.skills?.includes('long_blade_stance') && (
                    <DockBtn
                      icon={<Swords className="w-3.5 h-3.5 text-[#93c5fd] shrink-0" />}
                      label={stance}
                      status={stance === 'defensive' ? '+1AV +2DV' : stance === 'dueling' ? '+2Hit +1PV' : '+2PV +2DMG'}
                      hotkey="V"
                      state="ready"
                      accent="#93c5fd"
                      title="Cycle Long Blade Stance (V)"
                      onClick={() => applyUpdate((prev) => performCycleStance(prev))}
                    />
                  )}
                  <div
                    className="flex-[0_1_auto] min-w-[150px] max-w-[240px] h-full px-1.5 border border-[#4c2432] bg-[#160b10] flex items-center gap-1 text-[10px]"
                    title={lockedT ? `${lockedT.name} ${lockedT.hp}/${lockedT.maxHp}` : 'No target locked (Tab to cycle, Alt for overlay)'}
                  >
                    <span className="font-bold uppercase text-[#fda4af] truncate min-w-0">
                      {lockedT ? lockedT.name : 'No Target'}
                    </span>
                    {lockedT && <span className="text-[#cbd5e1] shrink-0">{lockedT.hp}/{lockedT.maxHp}</span>}
                    <span className="ml-auto flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => applyUpdate((prev) => performCycleTargetLock(prev))}
                        className="px-1 bg-[#2a1219] hover:bg-[#3f1a24] border border-[#7f2d42] text-[#fda4af] cursor-pointer"
                        title="Cycle Sticky Target Lock (Tab)"
                      >
                        TAB
                      </button>
                      <button
                        type="button"
                        onClick={() => applyUpdate((prev) => performAttackNearest(prev))}
                        className="px-1 bg-[#1e293b] hover:bg-[#334155] border border-[#475569] text-[#f8fafc] cursor-pointer"
                        title="Attack Nearest Visible Hostile (Shift+A)"
                      >
                        ⇧A
                      </button>
                      <button
                        type="button"
                        onClick={toggleAutoAttack}
                        className={`px-1 border cursor-pointer ${autoAttacking ? 'bg-[#7f1d1d] border-[#f87171] text-white font-bold' : 'bg-[#1e293b] hover:bg-[#334155] border-[#475569] text-[#fca5a5]'}`}
                        title="Toggle Auto-Attack Locked Target (Ctrl+A)"
                      >
                        ^A
                      </button>
                    </span>
                  </div>
                  <DockBtn
                    label="Charge"
                    status={chargeCd > 0 ? `CD ${chargeCd}t` : '+2PV'}
                    hotkey="⇧C"
                    state={targetingVerb === 'charge' ? 'active' : chargeCd > 0 ? 'disabled' : 'ready'}
                    accent="#fef08a"
                    title={COMBAT_VERB_DEFS.charge.summary}
                    onClick={triggerChargeVerb}
                  />
                  <DockBtn
                    label="Juke"
                    status={targetingVerb === 'juke' ? 'Dir?' : jukeCd > 0 ? `CD ${jukeCd}t` : '0t'}
                    hotkey="⇧J"
                    state={targetingVerb === 'juke' ? 'active' : jukeCd > 0 ? 'disabled' : 'ready'}
                    accent="#bae6fd"
                    title={COMBAT_VERB_DEFS.juke.summary}
                    onClick={triggerJukeVerb}
                  />
                  <DockBtn
                    label="Disarm"
                    status={disarmCd > 0 ? `CD ${disarmCd}t` : ''}
                    hotkey="⇧D"
                    state={targetingVerb === 'disarm' ? 'active' : disarmCd > 0 ? 'disabled' : 'ready'}
                    accent="#fdba74"
                    title={COMBAT_VERB_DEFS.disarm.summary}
                    onClick={triggerDisarmVerb}
                  />
                  <DockBtn
                    icon={<FastForward className="w-3.5 h-3.5 text-[#5eead4] shrink-0" />}
                    label="Sprint"
                    status={p.sprintTurns > 0 ? `${p.sprintTurns}t` : p.sprintCooldown > 0 ? `CD ${p.sprintCooldown}t` : ''}
                    hotkey="P"
                    state={p.sprintTurns > 0 ? 'active' : p.sprintCooldown === 0 ? 'ready' : 'disabled'}
                    accent="#5eead4"
                    title="Toggle Sprint (P)"
                    onClick={() => applyUpdate((prev) => performToggleSprint(prev))}
                  />
                  <DockBtn
                    icon={<Hourglass className="w-3.5 h-3.5 text-[#9ab7be] shrink-0" />}
                    label="Wait"
                    hotkey="SPC"
                    state="ready"
                    accent="#e4f1f3"
                    title="Pass 1 turn (Space)"
                    onClick={() => applyUpdate((prev) => performWait(prev))}
                  />
                </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
};

export default CavernsOfTobScreen;
