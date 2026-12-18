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
  FACTION_LABELS,
  FactionId,
  Genotype,
  getActorAV,
  getActorDV,
  getActorWeapon,
  getPlayerMissileWeapon,
  getAutoExploreStep,
  hasVisibleHostile,
  idxOf,
  inBounds,
  isHostileToPlayer,
  LiquidKind,
  LogTone,
  MAP_H,
  MAP_W,
  MUTATION_DEFS,
  MutationId,
  OW_H,
  OW_W,
  owIdxOf,
  performBuyItem,
  performEnterZone,
  performExitToOverworld,
  performMoveOrAttack,
  performOverworldMove,
  performPickup,
  performSellItem,
  performStairs,
  performUnequipPart,
  performUseAbility,
  performUseOrEquipItem,
  performDisassembleItem,
  performExamineItem,
  performFireMissile,
  performModItem,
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
  performWait,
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
  performInstallCybernetic,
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
  loadTobGameAsync,
  syncTobSaveToCloud,
  loadTobSaveFromCloud,
  getStoredCloudHandle,
  setStoredCloudHandle,
  isCloudSyncAvailable,
  COOKING_INGREDIENT_OPTIONS,
  CookingIngredientChoice,
  compileCombinatorialMeal,
  performCookCustomMeal,
  getClickWalkPath,
  GridPoint,
  syncTobSaveFromCloudIfNewer,
  syncTobSaveOnExit,
} from '../utils/tobEngine';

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
const ALL_CYBERNETICS = Object.keys(CYBERNETIC_DEFS) as CyberneticId[];
const DISPLAY_FACTIONS: Array<Exclude<FactionId, 'player'>> = [
  'merchants',
  'beasts',
  'hive',
  'undead',
  'zealots',
];

function dirArrow(dx: number, dy: number): string {
  const sx = Math.sign(dx);
  const sy = Math.sign(dy);
  if (sx === 0 && sy === 0) return 'Â·';
  if (sx === 0 && sy < 0) return 'â†‘';
  if (sx > 0 && sy < 0) return 'â†—';
  if (sx > 0 && sy === 0) return 'â†’';
  if (sx > 0 && sy > 0) return 'â†˜';
  if (sx === 0 && sy > 0) return 'â†“';
  if (sx < 0 && sy > 0) return 'â†™';
  if (sx < 0 && sy === 0) return 'â†';
  return 'â†–';
}

function renderAbilityIcon(id: MutationId) {
  if (id === 'light_manipulation') return <Zap className="w-4 h-4 text-[#fde047] shrink-0" />;
  if (id === 'teleportation') return <Sparkles className="w-4 h-4 text-[#d8b4fe] shrink-0" />;
  return <Heart className="w-4 h-4 text-[#38bdf8] shrink-0" />;
}

function useTintedSpriteCache() {
  const rawImagesRef = useRef(new Map<string, HTMLImageElement>());
  const tintedCacheRef = useRef(new Map<string, HTMLCanvasElement>());
  const [loadedVersion, setLoadedVersion] = useState(0);

  const getSprite = useCallback((slug: string, tintHex: string): HTMLCanvasElement | null => {
    const key = `${slug}::${tintHex}`;
    const cached = tintedCacheRef.current.get(key);
    if (cached) return cached;

    let img = rawImagesRef.current.get(slug);
    if (!img) {
      img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => setLoadedVersion((v) => v + 1);
      const base = (import.meta as any).env?.BASE_URL || './';
      img.src = `${base}assets/cardart/${slug}.png`;
      rawImagesRef.current.set(slug, img);
      return null;
    }

    if (!img.complete || img.naturalWidth === 0) return null;

    const off = document.createElement('canvas');
    off.width = TILE_W;
    off.height = TILE_H;
    const octx = off.getContext('2d');
    if (!octx) return null;
    octx.imageSmoothingEnabled = false;

    const pad = 2;
    const maxW = TILE_W - pad * 2;
    const maxH = TILE_H - pad * 2;
    const scale = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight);
    const dw = Math.max(1, Math.round(img.naturalWidth * scale));
    const dh = Math.max(1, Math.round(img.naturalHeight * scale));
    const dx = Math.floor((TILE_W - dw) / 2);
    const dy = Math.floor((TILE_H - dh) / 2);

    octx.drawImage(img, dx, dy, dw, dh);
    octx.globalCompositeOperation = 'source-atop';
    octx.fillStyle = tintHex;
    octx.globalAlpha = 0.78;
    octx.fillRect(0, 0, TILE_W, TILE_H);
    octx.globalAlpha = 1;
    octx.globalCompositeOperation = 'source-over';

    tintedCacheRef.current.set(key, off);
    return off;
  }, []);

  return { getSprite, loadedVersion };
}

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
// Procedural 12x12 Qud-Style Pixel Pilgrim Sprite (Map Canvas + Corner HUD)
// Reacts to Genotype (Mutant vs True Kin), Mutations (Arms, Horns, Carapace),
// and Live Statuses (Burning, Frozen, Phased, Glowcrust).
// ============================================================================
function buildPilgrimSprite(actor: TobActor): {
  grid: string[];
  palette: Record<string, string>;
  alpha: number;
} {
  const isTrueKin = actor.cybernetic !== null;
  const hasArms = actor.mutations.includes('multiple_arms');
  const hasHorns = actor.mutations.includes('horns');
  const hasCarapace = actor.mutations.includes('carapace');

  const base = isTrueKin
    ? [
        '...CCCCCC...',
        '..CCCCCCCC..',
        '..CSSSSSSC..',
        '...CCCCCC...',
        '.CWWWWWWWWC.',
        '.WWWWWWWWWW.',
        '..WWBWWBWW..',
        '..WWWWWWWW..',
        '...WWWWWW...',
        '...WW..WW...',
        '..WW....WW..',
        '..CC....CC..',
      ]
    : [
        '....CCC.....',
        '...CCCCC....',
        '...CSWSC....',
        '..CWWWWWC...',
        '..WWWWWWW.B.',
        '.WWWWWWWW.B.',
        '.WWBWWBWW.B.',
        '..WWWWWWW.B.',
        '..WWWWWW....',
        '...WW.WW....',
        '..WW...WW...',
        '..CC...CC...',
      ];

  const rows = base.map((r) => r.split(''));

  if (hasHorns) {
    rows[0][2] = 'B';
    rows[1][2] = 'B';
    rows[0][8] = 'B';
    rows[1][8] = 'B';
  }
  if (hasArms) {
    rows[6][0] = 'W';
    rows[7][0] = 'W';
    rows[6][11] = 'W';
    rows[7][11] = 'W';
  }
  if (hasCarapace) {
    rows[5][4] = 'C';
    rows[5][6] = 'C';
    rows[6][5] = 'C';
  }

  let body = '#f8fafc';
  let cowl = isTrueKin ? '#38bdf8' : '#5eead4';
  let accent = '#fde047';
  let shadow = isTrueKin ? '#fde047' : '#081316';
  let alpha = 1;

  if (actor.hitFlash > 0) {
    body = '#ffffff';
    cowl = '#ffffff';
    accent = '#ffffff';
  } else if ((actor.freezeTurns ?? 0) > 0) {
    body = '#cffafe';
    cowl = '#22d3ee';
    accent = '#67e8f9';
  } else if ((actor.burnTurns ?? 0) > 0) {
    body = '#fed7aa';
    cowl = '#fb923c';
    accent = '#facc15';
  } else if (actor.shadeTurns > 0) {
    body = '#e9d5ff';
    cowl = '#a855f7';
    accent = '#c084fc';
    alpha = 0.65;
  } else if (actor.glowcrust) {
    cowl = '#a3e635';
    accent = '#d9f99d';
  }

  return {
    grid: rows.map((r) => r.join('')),
    palette: { W: body, C: cowl, B: accent, S: shadow },
    alpha,
  };
}

function drawPilgrimOnCanvas(
  ctx: CanvasRenderingContext2D,
  actor: TobActor,
  px: number,
  py: number,
  w: number,
  h: number
): void {
  const { grid, palette, alpha } = buildPilgrimSprite(actor);
  const size = Math.min(w, h) - 2;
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

const PilgrimPortrait: React.FC<{ actor: TobActor; size?: number }> = ({
  actor,
  size = 22,
}) => {
  const { grid, palette, alpha } = buildPilgrimSprite(actor);
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 12 12"
      shapeRendering="crispEdges"
      style={{ opacity: alpha }}
      className="shrink-0"
    >
      {grid.map((row, r) =>
        row.split('').map((ch, c) =>
          ch === '.' ? null : (
            <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill={palette[ch]} />
          )
        )
      )}
    </svg>
  );
};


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

const SPECIAL_ENEMY_GRIDS: Record<string, string[]> = {
  snapjaw: [
    '............',
    '...HH..HH...',
    '..HMMMMMMH..',
    '..MMEEMMEM..',
    '..MMMMMMMM..',
    '...MHHHHM...',
    '..CCMMMMCC..',
    '.CC.MMMM.CC.',
    '....M..M....',
    '...MM..MM...',
    '............',
    '............',
  ],
  puffer: [
    '....HHHH....',
    '..HHMMMMHH..',
    '.HMMC..CMMH.',
    '.MMCC..CCMM.',
    '.MMMMMMMMMM.',
    '.MMHMMMMHMM.',
    '..MMMMMMMM..',
    '...CCCCCC...',
    '...C.CC.C...',
    '..CC....CC..',
    '............',
    '............',
  ],
  turret: [
    '....CCCC....',
    '...CMMMMC...',
    '..CMHGGHMC..',
    '..CMGGGGMC..',
    '...CCCCCC...',
    '....MMMM....',
    '...CMMMMC...',
    '..CCMMMMCC..',
    '.CCC....CCC.',
    '.CC......CC.',
    '............',
    '............',
  ],
  beetle: [
    '............',
    '...H....H...',
    '..HHCCCCCH..',
    '..CCCCCCCC..',
    '.CCMHMMHMCC.',
    '.CCMMMMMMCC.',
    '.CCMMMMMMCC.',
    '..CCCCCCCC..',
    '.HH.CCCC.HH.',
    '....H..H....',
    '............',
    '............',
  ],
  saltback: [
    '....CCCC....',
    '...CHHHHC...',
    '..CCMMMMCC..',
    '..CMHGGHMC..',
    '.CCMMMMMMCC.',
    '.CMMMMMMMMC.',
    '..CCMMMMCC..',
    '...CM..MC...',
    '...CM..MC...',
    '..CC....CC..',
    '............',
    '............',
  ],
  cherub: [
    '.H..GGGG..H.',
    'HH.GYYYYG.HH',
    'HHHGYYYYGHHH',
    '.HHGCCCCGHH.',
    '..GGCMMCGG..',
    '.HGGCCCCGGH.',
    'HH.GGGGGG.HH',
    '.H..GGGG..H.',
    '...GG..GG...',
    '..GGG..GGG..',
    '............',
    '............',
  ],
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

const MERCHANT_GRID = [
  '....CCCC....',
  '...CCCCCC...',
  '...CWWWWC...',
  '..CCCCCCCC..',
  '.CCGGGGGGCC.',
  '.CGGGGGGGGC.',
  '.CGGWGGWGGC.',
  '..GGGGGGGG..',
  '..GGGGGGGG..',
  '...GG..GG...',
  '..CC....CC..',
  '............',
];

const CREATURE_GRIDS: Record<string, string[]> = {
  quadruped: [
    '............',
    '............',
    '..CC........',
    '.CCCC...CC..',
    '.CCECC.CCCC.',
    '..CCCCCCCCC.',
    '...CCCCCCC..',
    '...CC...CC..',
    '..CC....CC..',
    '..W......W..',
    '............',
    '............',
  ],
  insect: [
    '............',
    '..C......C..',
    '...CC..CC...',
    '....CCCC....',
    '..CCCECCEC..',
    '.C.CCCCCC.C.',
    '..CCCCCCCC..',
    '.C..CCCC..C.',
    '....C..C....',
    '...C....C...',
    '............',
    '............',
  ],
  humanoid: [
    '....CCCC....',
    '...CECCEC...',
    '....CCCC....',
    '..CCCCCCCC..',
    '.CC.CCCC.CC.',
    '.C..CCCC..C.',
    '....CCCC....',
    '...CC..CC...',
    '...CC..CC...',
    '..CC....CC..',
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

function drawFallbackEnemySprite(
  ctx: CanvasRenderingContext2D,
  enemy: TobActor,
  tint: string,
  px: number,
  py: number
): void {
  if (enemy.isMerchant) {
    drawPixelSprite(
      ctx,
      MERCHANT_GRID,
      { C: '#38bdf8', G: '#0e7490', W: '#fde047' },
      px,
      py,
      TILE_W,
      TILE_H,
      1
    );
    return;
  }
  const kind =
    enemy.faction === 'hive'
      ? 'insect'
      : enemy.faction === 'beasts'
        ? 'quadruped'
        : 'humanoid';
  drawPixelSprite(
    ctx,
    CREATURE_GRIDS[kind],
    { C: tint, E: '#040a0c', W: '#f8fafc' },
    px,
    py,
    TILE_W,
    TILE_H,
    1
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
  return (
    <div className="flex flex-col gap-1 mt-1">
      <div className="flex flex-wrap items-center gap-1">
        <span className="px-1 py-0.5 text-[10px] bg-[#071419] border border-[#1f444f] text-[#cbd5e1]">
          AV {av >= 0 ? `+${av}` : av} &middot; DV {dv >= 0 ? `+${dv}` : dv}
        </span>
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

export const CavernsOfTobScreen: React.FC<CavernsOfTobScreenProps> = ({ onExit }) => {
  const [phase, setPhase] = useState<'TITLE' | 'CHARGEN' | 'PLAYING'>('TITLE');
  const [saveMeta, setSaveMeta] = useState<TobSaveMeta | null>(() => getTobSaveMeta());
  const [showPauseMenu, setShowPauseMenu] = useState(false);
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

  // tob-dynamic-bgm: shift soundtrack across overworld, landmarks, biomes, and subterranean strata
  useEffect(() => {
    if (!ChiptuneAudio.currentTrack) return; // respect muted/stopped audio state
    const tile = game.overworld[owIdxOf(game.owX, game.owY)];
    const biome = tile?.biome;
    const landmark = tile?.landmarkId;

    if (game.viewMode === 'overworld') {
      if (ChiptuneAudio.currentTrack !== 'caverns-of-tob') {
        ChiptuneAudio.playCavernsOfTob?.(1.4);
      }
      return;
    }

    if (landmark === 'spindle_spire') {
      if (ChiptuneAudio.currentTrack !== 'dungeon-postboss') {
        ChiptuneAudio.playDungeonPostBoss?.(1.6);
      }
    } else if (landmark === 'golgotha_pit') {
      if (game.depth >= 2) {
        if (ChiptuneAudio.currentTrack !== 'boss-The Begotten') {
          ChiptuneAudio.playTheBegotten?.(1.8);
        }
      } else if (ChiptuneAudio.currentTrack !== 'dungeon') {
        ChiptuneAudio.playDungeon?.(1.5);
      }
    } else if (landmark === 'rust_wells') {
      if (ChiptuneAudio.currentTrack !== 'caverns-of-tob-deep') {
        ChiptuneAudio.playCavernsOfTobDeep?.(1.5);
      }
    } else if (game.depth === 0 && biome === 'settlement') {
      if (ChiptuneAudio.currentTrack !== 'parlor') {
        ChiptuneAudio.playParlor?.(1.4);
      }
    } else if (game.depth === 0 && (biome === 'kiln_ruins' || biome === 'bone_jungle')) {
      if (ChiptuneAudio.currentTrack !== 'cabin') {
        ChiptuneAudio.playCabin?.(1.5);
      }
    } else if (game.depth >= 3) {
      if (ChiptuneAudio.currentTrack !== 'dungeon') {
        ChiptuneAudio.playDungeon?.(1.6);
      }
    } else if (game.depth >= 1) {
      if (ChiptuneAudio.currentTrack !== 'caverns-of-tob-deep') {
        ChiptuneAudio.playCavernsOfTobDeep?.(1.6);
      }
    } else {
      if (ChiptuneAudio.currentTrack !== 'caverns-of-tob') {
        ChiptuneAudio.playCavernsOfTob?.(1.4);
      }
    }
  }, [game.viewMode, game.depth, game.owX, game.owY, game.overworld]);

  // tob-dynamic-bgm: keep tob_theme on title/chargen/surface/overworld, shift in deep strata
  useEffect(() => {
    const startDesiredTrack = () => {
      if (bgmVol <= 0) return;
      try {
        if (!ChiptuneAudio.ctx) ChiptuneAudio.init();
        if (ChiptuneAudio.ctx?.state === 'suspended') {
          void ChiptuneAudio.ctx.resume().catch(() => {});
        }
        ChiptuneAudio.setOverlayDuck?.(false);
        const desired =
          phase !== 'PLAYING' || game.viewMode === 'overworld' || game.depth === 0
            ? 'caverns-of-tob'
            : game.depth >= 3
              ? 'dungeon'
              : 'dungeon-secret';
        if (ChiptuneAudio.currentTrack === desired) return;
        if (desired === 'dungeon') {
          ChiptuneAudio.playDungeon?.(1.6);
        } else if (desired === 'dungeon-secret') {
          ChiptuneAudio.playDungeonSecret?.(1.6);
        } else {
          ChiptuneAudio.playCavernsOfTob?.(1.4);
        }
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
  }, [phase, bgmVol, game.viewMode, game.depth]);
  const [lookCursor, setLookCursor] = useState<{ x: number; y: number } | null>(null);
  const [targetingAbility, setTargetingAbility] = useState<MutationId | null>(null);
  const [targetingMissile, setTargetingMissile] = useState(false);
  const [targetingGrenadeId, setTargetingGrenadeId] = useState<string | null>(null);
  const [targetingPour, setTargetingPour] = useState<LiquidKind | null>(null);
  const [hoverTile, setHoverTile] = useState<{ x: number; y: number } | null>(null);
  const [showInventory, setShowInventory] = useState(false);
  const [showFactions, setShowFactions] = useState(false);
  const [showJournal, setShowJournal] = useState(false);
  const [showSkills, setShowSkills] = useState(false);
  const [showCampfire, setShowCampfire] = useState(false);
  const [showNook, setShowNook] = useState(false);
  const [autoExploring, setAutoExploring] = useState(false);
  const [walkPath, setWalkPath] = useState<GridPoint[]>([]);
  const [cookIngA, setCookIngA] = useState<CookingIngredientChoice>('water');
  const [cookIngB, setCookIngB] = useState<CookingIngredientChoice>('brine_salt');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const minimapRef = useRef<HTMLCanvasElement | null>(null);
  const logContainerRef = useRef<HTMLDivElement | null>(null);
  const { getSprite, loadedVersion } = useTintedSpriteCache();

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
        applyUpdate((prev) => performMoveOrAttack(prev, dx, dy));
        setWalkPath(rest);
      } else {
        setWalkPath([]);
      }
    }, 70);
    return () => window.clearTimeout(timer);
  }, [phase, walkPath, game, applyUpdate]);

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
      (e) => !e.isFollower && !e.isMerchant && game.visible[idxOf(e.x, e.y)] === 1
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
        (e) => !e.isFollower && !e.isMerchant && game.visible[idxOf(e.x, e.y)] === 1
      );
      setLookCursor(
        visibleEnemy ? { x: visibleEnemy.x, y: visibleEnemy.y } : { x: game.player.x, y: game.player.y }
      );
    },
    [game]
  );

  const beginPourTargeting = useCallback(
    (liquid: LiquidKind) => {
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
      setTargetingPour(liquid);
      setLookCursor({ x: game.player.x, y: game.player.y });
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
          (e) => !e.isFollower && !e.isMerchant && game.visible[idxOf(e.x, e.y)] === 1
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
      return;
    }
    const timer = window.setTimeout(() => {
      const step = getAutoExploreStep(game);
      if (!step) {
        setAutoExploring(false);
        return;
      }
      applyUpdate((prev) => {
        const next = performMoveOrAttack(prev, step[0], step[1]);
        if (next.player.x === prev.player.x && next.player.y === prev.player.y) {
          setAutoExploring(false);
        }
        return next;
      });
    }, 65);
    return () => window.clearTimeout(timer);
  }, [phase, autoExploring, game, applyUpdate]);

  // Keyboard bindings
  useEffect(() => {
    if (phase !== 'PLAYING') return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (autoExploring) setAutoExploring(false);

      if (e.key === 'Escape') {
        e.preventDefault();
        if (showPauseMenu) {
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
        } else if (targetingPour) {
          setTargetingPour(null);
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

      if (game.activeTradeNpcId) return;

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

      if (targetingPour && lookCursor && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        const liq = targetingPour;
        const tx = lookCursor.x;
        const ty = lookCursor.y;
        setTargetingPour(null);
        setLookCursor(null);
        applyUpdate((prev) => performPourLiquid(prev, liq, tx, ty));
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

      if (!e.location && (e.key === '1' || e.key === '2' || e.key === '3')) {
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
        beginMissileTargeting();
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
      switch (e.key) {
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
        case 'q':
        case 'Q':
        case '7':
          dx = -1;
          dy = -1;
          break;
        case 'e':
        case 'E':
        case '9':
          dx = 1;
          dy = -1;
          break;
        case 'z':
        case 'Z':
        case '1':
          dx = -1;
          dy = 1;
          break;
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
        if (lookCursor) {
          setLookCursor((cur) =>
            cur
              ? {
                  x: Math.max(0, Math.min(MAP_W - 1, cur.x + dx)),
                  y: Math.max(0, Math.min(MAP_H - 1, cur.y + dy)),
                }
              : null
          );
        } else {
          applyUpdate((prev) => performMoveOrAttack(prev, dx, dy));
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
        applyUpdate((prev) => performStairs(prev, 'down'));
      } else if (isAscendKey) {
        e.preventDefault();
        applyUpdate((prev) => performStairs(prev, 'up'));
      } else if (e.key === 'Enter') {
        if (curTile.kind === 'stairs_down') {
          e.preventDefault();
          applyUpdate((prev) => performStairs(prev, 'down'));
        } else if (curTile.kind === 'stairs_up') {
          e.preventDefault();
          applyUpdate((prev) => performStairs(prev, 'up'));
        }
      } else if (e.key === '.' || e.key === ' ' || e.key === '5') {
        e.preventDefault();
        applyUpdate((prev) => performWait(prev));
      } else if (e.key === 'g' || e.key === 'G' || e.key === ',') {
        e.preventDefault();
        applyUpdate((prev) => performPickup(prev));
      } else if (e.key === 'o' || e.key === 'O') {
        e.preventDefault();
        if (!hasVisibleHostile(game)) setAutoExploring(true);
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
    showPauseMenu,
    showInventory,
    showFactions,
    showJournal,
    showSkills,
    showCampfire,
    showNook,
    autoExploring,
    applyUpdate,
    beginTargeting,
  ]);

  // Main Canvas Rendering
  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    if (canvas.width !== CANVAS_W * dpr || canvas.height !== CANVAS_H * dpr) {
      canvas.width = CANVAS_W * dpr;
      canvas.height = CANVAS_H * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;

    ctx.fillStyle = '#040a0c';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (game.viewMode === 'overworld') {
      const biomeBg: Record<string, string> = {
        salt_dunes: '#0b181c',
        bone_jungle: '#071c15',
        kiln_ruins: '#1a1214',
        fungal_marshes: '#130f21',
        mountains: '#111d24',
        river: '#082742',
        settlement: '#0c2d3d',
      };

      for (const tile of game.overworld) {
        const px = tile.x * TILE_W;
        const py = tile.y * TILE_H;
        const cx = px + TILE_W / 2;
        const cy = py + TILE_H / 2 + 1;
        const isCurrent = tile.x === game.owX && tile.y === game.owY;

        ctx.fillStyle = biomeBg[tile.biome] || '#061013';
        ctx.fillRect(px, py, TILE_W, TILE_H);

        ctx.globalAlpha = tile.visited || isCurrent ? 0.95 : 0.62;
        ctx.fillStyle = tile.color;

        if (tile.biome === 'river') {
          ctx.fillStyle = '#1d6fa5';
          ctx.fillRect(px, py, TILE_W, TILE_H);
          ctx.fillStyle = '#7dd3fc';
          ctx.font = 'bold 14px "DejaVu Sans Mono", monospace';
          ctx.fillText('â‰ˆ', cx, cy);
        } else if (tile.biome === 'mountains') {
          ctx.font = 'bold 15px "DejaVu Sans Mono", monospace';
          ctx.fillText('â–²', cx, cy);
        } else if (tile.biome === 'bone_jungle') {
          ctx.font = 'bold 15px "DejaVu Sans Mono", monospace';
          ctx.fillText((tile.x + tile.y) % 2 === 0 ? 'â™£' : 'â™ ', cx, cy);
        } else if (tile.biome === 'salt_dunes') {
          ctx.font = '14px "DejaVu Sans Mono", monospace';
          ctx.fillText((tile.x * 3 + tile.y) % 2 === 0 ? '~' : 'â‰ˆ', cx, cy);
        } else if (tile.landmarkId) {
            ctx.strokeStyle = tile.landmarkId === 'rust_wells' ? '#f97316' : tile.landmarkId === 'golgotha_pit' ? '#84cc16' : '#38bdf8';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(px + 1, py + 1, TILE_W - 2, TILE_H - 2);
          }
          if (tile.biome === 'settlement') {
          ctx.fillStyle = '#0e3c52';
          ctx.fillRect(px + 1, py + 1, TILE_W - 2, TILE_H - 2);
          ctx.fillStyle = '#38bdf8';
          ctx.font = 'bold 17px "DejaVu Sans Mono", monospace';
          ctx.fillText('â™¦', cx, cy);
        } else {
          ctx.font = 'bold 14px "DejaVu Sans Mono", monospace';
          ctx.fillText(tile.glyph, cx, cy);
        }
        ctx.globalAlpha = 1;

        if (isCurrent) {
          ctx.fillStyle = 'rgba(253, 224, 71, 0.25)';
          ctx.fillRect(px, py, TILE_W, TILE_H);
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 2;
          ctx.strokeRect(px + 1, py + 1, TILE_W - 2, TILE_H - 2);
          ctx.fillStyle = '#fef08a';
          ctx.font = 'bold 17px "DejaVu Sans Mono", monospace';
          ctx.fillText('@', cx, cy);
        }
      }
      return;
    }

    // Local Zone Render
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
              ? '#091519'
              : '#040a0c';
          ctx.fillRect(px, py, TILE_W, TILE_H);
          const wg = WALL_GRIDS[tile.glyphVariant % WALL_GRIDS.length];
          const isChromeWall = tile.material === 'chrome' && !isBossSanctumWall;
          drawPixelSprite(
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
                : isVisible
                  ? { B: '#0d1e24', M: game.biomeTint, D: '#10242b' }
                  : { B: '#060e11', M: '#1e363e', D: '#091418' },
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
        } else if (tile.kind === 'pillar') {
          ctx.fillStyle = isVisible ? '#081316' : '#050b0d';
          ctx.fillRect(px, py, TILE_W, TILE_H);
          drawPixelSprite(
            ctx,
            PILLAR_GRID,
            isVisible
              ? { B: '#475569', M: '#cbd5e1', D: '#1e293b' }
              : { B: '#1e293b', M: '#334155', D: '#0f172a' },
            px,
            py,
            TILE_W,
            TILE_H,
            isVisible ? 0.95 : 0.45
          );
        } else {
          ctx.fillStyle = isVisible ? '#081316' : '#050b0d';
          ctx.fillRect(px, py, TILE_W, TILE_H);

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
              isVisible ? { B: '#334c54', M: '#7fa1ab' } : { B: '#142329', M: '#263f47' },
              px,
              py,
              TILE_W,
              TILE_H,
              isVisible ? 0.9 : 0.4
            );
          } else {
            ctx.fillStyle = isVisible ? '#29454e' : '#112026';
            ctx.font = '14px "DejaVu Sans Mono", monospace';
            ctx.fillText('Â·', cx, cy);
          }
        }
      }
    }

    for (const item of game.groundItems) {
      if (item.x === undefined || item.y === undefined) continue;
      if (game.visible[idxOf(item.x, item.y)] !== 1) continue;
      drawGroundItemSprite(ctx, item, item.x * TILE_W, item.y * TILE_H);
    }

    for (const enemy of game.enemies) {
      if (game.visible[idxOf(enemy.x, enemy.y)] !== 1) continue;
      const px = enemy.x * TILE_W;
      const py = enemy.y * TILE_H;
      const tint =
        enemy.hitFlash > 0
          ? '#ffffff'
          : enemy.isFollower || enemy.isMerchant
            ? '#38bdf8'
            : enemy.color;

      if (enemy.isFollower || enemy.isMerchant) {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
        ctx.fillRect(px + 1, py + 1, TILE_W - 2, TILE_H - 2);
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
      const specialGrid = !enemy.isMerchant && enemy.spriteSlug ? SPECIAL_ENEMY_GRIDS[enemy.spriteSlug] : null;
      const sprite = !specialGrid && !enemy.isMerchant && enemy.spriteSlug ? getSprite(enemy.spriteSlug, tint) : null;
      if (specialGrid) {
        drawPixelSprite(
          ctx,
          specialGrid,
          enemy.isBoss
            ? { G: '#facc15', Y: '#fef08a', C: '#e2e8f0', H: '#38bdf8', M: '#0f172a' }
            : { M: tint, C: '#cbd5e1', H: '#f8fafc', G: '#22d3ee', E: '#ef4444' },
          px,
          py,
          TILE_W,
          TILE_H,
          1
        );
      } else if (sprite) {
        ctx.drawImage(sprite, px, py);
      } else {
        drawFallbackEnemySprite(ctx, enemy, tint, px, py);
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
      const tint = p.hitFlash > 0 ? '#f87171' : p.color;
      ctx.fillStyle = 'rgba(254, 240, 138, 0.12)';
      ctx.fillRect(px + 1, py + 1, TILE_W - 2, TILE_H - 2);
      void tint;
      drawPilgrimOnCanvas(ctx, p, px, py, TILE_W, TILE_H);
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
            : 'rgba(251, 146, 60, 0.28)';
      const blastStroke = outOfRange
        ? '#ef4444'
        : gItem?.grenadeKind === 'freeze'
          ? '#67e8f9'
          : gItem?.grenadeKind === 'acid'
            ? '#a3e635'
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

    if (lookCursor) {
      const px = lookCursor.x * TILE_W;
      const py = lookCursor.y * TILE_H;
      ctx.strokeStyle = targetingGrenadeId
        ? '#fb923c'
        : targetingMissile
          ? '#f87171'
          : targetingPour
          ? `POURING ${targetingPour.toUpperCase()}: Click self or adjacent tile / press Enter (Esc cancel)`
        : targetingGrenadeId
          ? 'THROWING GRENADE: Aim 3x3 blast (max 9 tiles) ? Click or Enter (Esc cancel)'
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
  }, [phase, game, lookCursor, hoverTile, targetingAbility, targetingMissile, targetingGrenadeId, targetingPour, getSprite, loadedVersion]);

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
        if (t.kind === 'wall' || t.kind === 'pillar') {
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
      ctx.fillStyle = e.isMerchant || e.isFollower ? '#38bdf8' : '#ef4444';
      ctx.fillRect(e.x * scale, e.y * scale, scale, scale);
    }

    ctx.fillStyle = '#fef08a';
    ctx.fillRect(game.player.x * scale, game.player.y * scale, scale, scale);
  }, [phase, game]);

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (game.viewMode !== 'local') {
      if (hoverTile) setHoverTile(null);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const gx = Math.floor(((e.clientX - rect.left) / rect.width) * MAP_W);
    const gy = Math.floor(((e.clientY - rect.top) / rect.height) * MAP_H);
    if (!inBounds(gx, gy)) return;
    setHoverTile((prev) => (prev && prev.x === gx && prev.y === gy ? prev : { x: gx, y: gy }));
    if (targetingGrenadeId || targetingMissile || targetingAbility) {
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
        const dx = Math.sign(gx - game.owX);
        const dy = Math.sign(gy - game.owY);
        applyUpdate((prev) => performOverworldMove(prev, dx, dy));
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

    const dx = Math.sign(gx - game.player.x);
    const dy = Math.sign(gy - game.player.y);
    if (dx === 0 && dy === 0) {
      applyUpdate((prev) => performWait(prev));
    } else {
      applyUpdate((prev) => performMoveOrAttack(prev, dx, dy));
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
          setWalkPath(path);
        }
      }
    }
  };

  // ============================================================================
  // CHARACTER CREATION SCREEN
  // ============================================================================
  // ============================================================================
  // CAVERNS OF TOB ? MAIN MENU (TITLE)
  // ============================================================================
  if (phase === 'TITLE') {
    const titleAscii = "   â–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆ    â–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆ   â–ˆâ–ˆâ–ˆâ–ˆâ–ˆ   â–ˆâ–ˆâ–ˆâ–ˆâ–ˆ â–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆ â–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆ   â–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆ   â–ˆâ–ˆâ–ˆâ–ˆâ–ˆ  â–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆ           â–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆ    â–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆ       â–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆ    â–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆ    â–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆ \n  â–ˆâ–ˆâ–ˆâ–’â–’â–’â–’â–’â–ˆâ–ˆâ–ˆ  â–ˆâ–ˆâ–ˆâ–’â–’â–’â–’â–’â–ˆâ–ˆâ–ˆ â–’â–’â–ˆâ–ˆâ–ˆ   â–’â–’â–ˆâ–ˆâ–ˆ â–’â–’â–ˆâ–ˆâ–ˆâ–’â–’â–’â–’â–’â–ˆâ–’â–’â–ˆâ–ˆâ–ˆâ–’â–’â–’â–’â–’â–ˆâ–ˆâ–ˆ â–’â–’â–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆ â–’â–’â–ˆâ–ˆâ–ˆ  â–ˆâ–ˆâ–ˆâ–’â–’â–’â–’â–’â–ˆâ–ˆâ–ˆ        â–ˆâ–ˆâ–ˆâ–’â–’â–’â–’â–’â–ˆâ–ˆâ–ˆ â–’â–’â–ˆâ–ˆâ–ˆâ–’â–’â–’â–’â–’â–’â–ˆ      â–’â–ˆâ–’â–’â–’â–ˆâ–ˆâ–ˆâ–’â–’â–’â–ˆ  â–ˆâ–ˆâ–ˆâ–’â–’â–’â–’â–’â–ˆâ–ˆâ–ˆ â–’â–’â–ˆâ–ˆâ–ˆâ–’â–’â–’â–’â–’â–ˆâ–ˆâ–ˆ\n â–ˆâ–ˆâ–ˆ     â–’â–’â–’  â–’â–ˆâ–ˆâ–ˆ    â–’â–ˆâ–ˆâ–ˆ  â–’â–ˆâ–ˆâ–ˆ    â–’â–ˆâ–ˆâ–ˆ  â–’â–ˆâ–ˆâ–ˆ  â–ˆ â–’  â–’â–ˆâ–ˆâ–ˆ    â–’â–ˆâ–ˆâ–ˆ  â–’â–ˆâ–ˆâ–ˆâ–’â–ˆâ–ˆâ–ˆ â–’â–ˆâ–ˆâ–ˆ â–’â–ˆâ–ˆâ–ˆ    â–’â–’â–’        â–ˆâ–ˆâ–ˆ     â–’â–’â–ˆâ–ˆâ–ˆ â–’â–ˆâ–ˆâ–ˆ   â–ˆ â–’       â–’   â–’â–ˆâ–ˆâ–ˆ  â–’  â–ˆâ–ˆâ–ˆ     â–’â–’â–ˆâ–ˆâ–ˆ â–’â–ˆâ–ˆâ–ˆ    â–’â–ˆâ–ˆâ–ˆ\nâ–’â–ˆâ–ˆâ–ˆ          â–’â–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆ  â–’â–ˆâ–ˆâ–ˆ    â–’â–ˆâ–ˆâ–ˆ  â–’â–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆ    â–’â–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆ   â–’â–ˆâ–ˆâ–ˆâ–’â–’â–ˆâ–ˆâ–ˆâ–’â–ˆâ–ˆâ–ˆ â–’â–’â–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆ       â–’â–ˆâ–ˆâ–ˆ      â–’â–ˆâ–ˆâ–ˆ â–’â–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆ             â–’â–ˆâ–ˆâ–ˆ    â–’â–ˆâ–ˆâ–ˆ      â–’â–ˆâ–ˆâ–ˆ â–’â–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆ \nâ–’â–ˆâ–ˆâ–ˆ          â–’â–ˆâ–ˆâ–ˆâ–’â–’â–’â–’â–’â–ˆâ–ˆâ–ˆ  â–’â–’â–ˆâ–ˆâ–ˆ   â–ˆâ–ˆâ–ˆ   â–’â–ˆâ–ˆâ–ˆâ–’â–’â–ˆ    â–’â–ˆâ–ˆâ–ˆâ–’â–’â–’â–’â–’â–ˆâ–ˆâ–ˆ  â–’â–ˆâ–ˆâ–ˆ â–’â–’â–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆ  â–’â–’â–’â–’â–’â–’â–’â–’â–ˆâ–ˆâ–ˆ      â–’â–ˆâ–ˆâ–ˆ      â–’â–ˆâ–ˆâ–ˆ â–’â–ˆâ–ˆâ–ˆâ–’â–’â–’â–ˆ             â–’â–ˆâ–ˆâ–ˆ    â–’â–ˆâ–ˆâ–ˆ      â–’â–ˆâ–ˆâ–ˆ â–’â–ˆâ–ˆâ–ˆâ–’â–’â–’â–’â–’â–ˆâ–ˆâ–ˆ\nâ–’â–’â–ˆâ–ˆâ–ˆ     â–ˆâ–ˆâ–ˆ â–’â–ˆâ–ˆâ–ˆ    â–’â–ˆâ–ˆâ–ˆ   â–’â–’â–’â–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–’    â–’â–ˆâ–ˆâ–ˆ â–’   â–ˆ â–’â–ˆâ–ˆâ–ˆ    â–’â–ˆâ–ˆâ–ˆ  â–’â–ˆâ–ˆâ–ˆ  â–’â–’â–ˆâ–ˆâ–ˆâ–ˆâ–ˆ  â–ˆâ–ˆâ–ˆ    â–’â–ˆâ–ˆâ–ˆ      â–’â–’â–ˆâ–ˆâ–ˆ     â–ˆâ–ˆâ–ˆ  â–’â–ˆâ–ˆâ–ˆ  â–’              â–’â–ˆâ–ˆâ–ˆ    â–’â–’â–ˆâ–ˆâ–ˆ     â–ˆâ–ˆâ–ˆ  â–’â–ˆâ–ˆâ–ˆ    â–’â–ˆâ–ˆâ–ˆ\n â–’â–’â–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆ  â–ˆâ–ˆâ–ˆâ–ˆâ–ˆ   â–ˆâ–ˆâ–ˆâ–ˆâ–ˆ    â–’â–’â–ˆâ–ˆâ–ˆ      â–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆ â–ˆâ–ˆâ–ˆâ–ˆâ–ˆ   â–ˆâ–ˆâ–ˆâ–ˆâ–ˆ â–ˆâ–ˆâ–ˆâ–ˆâ–ˆ  â–’â–’â–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–’â–’â–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆ        â–’â–’â–’â–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–’   â–ˆâ–ˆâ–ˆâ–ˆâ–ˆ                â–ˆâ–ˆâ–ˆâ–ˆâ–ˆ    â–’â–’â–’â–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–’   â–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆ \n  â–’â–’â–’â–’â–’â–’â–’â–’â–’  â–’â–’â–’â–’â–’   â–’â–’â–’â–’â–’      â–’â–’â–’      â–’â–’â–’â–’â–’â–’â–’â–’â–’â–’ â–’â–’â–’â–’â–’   â–’â–’â–’â–’â–’ â–’â–’â–’â–’â–’    â–’â–’â–’â–’â–’  â–’â–’â–’â–’â–’â–’â–’â–’â–’           â–’â–’â–’â–’â–’â–’â–’    â–’â–’â–’â–’â–’                â–’â–’â–’â–’â–’       â–’â–’â–’â–’â–’â–’â–’    â–’â–’â–’â–’â–’â–’â–’â–’â–’â–’â–’  ";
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
      (build.genotype === 'truekin' && build.cybernetic === 'biodynamic_power_plant' ? 6 : 0);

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

    return (
      <div className="w-full h-full bg-[#061013] text-[#e4f1f3] font-mono flex flex-col p-4 select-none overflow-hidden gap-3">
        {/* Top Header + Play Modes + Presets */}
        <div className="flex flex-col gap-2 border-b border-[#234c57] pb-2.5 shrink-0">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-wrap">
              <div className="text-lg font-bold tracking-[0.18em] text-[#fde047]">
                PILGRIM ARCHITECT
              </div>
              <div className="flex items-center gap-1">
                {(['classic', 'roleplay', 'wander', 'daily'] as PlayMode[]).map((pm) => {
                  const def = PLAY_MODE_DEFS[pm];
                  const active = playMode === pm;
                  return (
                    <button
                      key={pm}
                      type="button"
                      title={def.summary}
                      onClick={() => setBuild((prev) => ({ ...prev, playMode: pm }))}
                      className={`px-2.5 py-1 border text-[11px] font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#13303a] border-[#5eead4] text-[#ccfbf1]'
                          : 'bg-[#091519] border-[#1f424c] text-[#7fa4ad] hover:border-[#3b7280]'
                      }`}
                    >
                      {def.name}
                    </button>
                  );
                })}
              </div>
              <span className="text-[11px] text-[#8cb0b8] hidden xl:inline">
                {PLAY_MODE_DEFS[playMode].summary}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setSaveMeta(getTobSaveMeta());
                setPhase('TITLE');
              }}
              className="px-3 py-1.5 bg-[#0e2228] hover:bg-[#193842] border border-[#2f6370] text-xs uppercase tracking-wider text-[#e4f1f3] flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Menu className="w-3.5 h-3.5" /> Main Menu
            </button>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[10px] uppercase tracking-widest text-[#7fa4ad] mr-1">Presets:</span>
            {CHARACTER_PRESETS.map((pr) => (
              <button
                key={pr.id}
                type="button"
                title={pr.subtitle}
                onClick={() =>
                  setBuild({
                    ...pr.build,
                    playMode,
                    customSeed: build.customSeed ?? '',
                  })
                }
                className="px-2 py-0.5 bg-[#0a191f] hover:bg-[#14303a] border border-[#244e59] hover:border-[#fde047]/80 text-[10px] font-bold text-[#e2f1f4] cursor-pointer"
              >
                {pr.title}
              </button>
            ))}
          </div>
        </div>

        {/* Main 12-Column Architect Studio */}
        <div className="grid grid-cols-12 gap-3 flex-1 min-h-0">
          {/* LEFT (col-span-4): Identity, Genotype, Morphotype, Calling/Caste, Village */}
          <div className="col-span-4 flex flex-col gap-2.5 overflow-y-auto pr-1">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#92b8c2] mb-1">
                  Pilgrim Name
                </label>
                <input
                  type="text"
                  value={build.name}
                  maxLength={24}
                  onChange={(e) => setBuild((prev) => ({ ...prev, name: e.target.value }))}
                  className="w-full px-2.5 py-1.5 bg-[#0a191e] border border-[#2a5660] focus:border-[#5eead4] outline-none text-xs font-bold text-[#fef08a]"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#92b8c2] mb-1">
                  World Seed {playMode === 'daily' ? '(Daily Locked)' : '(Optional)'}
                </label>
                <input
                  type="text"
                  disabled={playMode === 'daily'}
                  value={playMode === 'daily' ? getDailyTobSeed() : build.customSeed ?? ''}
                  placeholder="Auto-Random"
                  maxLength={24}
                  onChange={(e) => setBuild((prev) => ({ ...prev, customSeed: e.target.value }))}
                  className="w-full px-2.5 py-1.5 bg-[#0a191e] border border-[#2a5660] focus:border-[#5eead4] outline-none text-xs text-[#5eead4] disabled:opacity-60"
                />
              </div>
            </div>

            <div>
              <div className="text-[10px] uppercase tracking-wider text-[#92b8c2] mb-1">Genotype</div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setGenotype('mutant')}
                  className={`p-2.5 border text-left cursor-pointer ${
                    build.genotype === 'mutant'
                      ? 'bg-[#19132b] border-[#d8b4fe] text-[#f3e8ff]'
                      : 'bg-[#09161b] border-[#1f424c] text-[#8cb0b8]'
                  }`}
                >
                  <div className="text-xs font-bold text-[#d8b4fe]">MUTATED HUMAN</div>
                  <div className="text-[10px] mt-0.5 leading-tight">
                    16 base stats, mutations, defects &amp; MP growth.
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setGenotype('truekin')}
                  className={`p-2.5 border text-left cursor-pointer ${
                    build.genotype === 'truekin'
                      ? 'bg-[#0b232e] border-[#38bdf8] text-[#e0f2fe]'
                      : 'bg-[#09161b] border-[#1f424c] text-[#8cb0b8]'
                  }`}
                >
                  <div className="text-xs font-bold text-[#38bdf8]">TRUE KIN</div>
                  <div className="text-[10px] mt-0.5 leading-tight">
                    18 base stats, cybernetic implants &amp; Nooks.
                  </div>
                </button>
              </div>
            </div>

            {build.genotype === 'mutant' && (
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#92b8c2] mb-1">
                  Morphotype
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['standard', 'chimera', 'esper'] as Morphotype[]).map((m) => {
                    const def = MORPHOTYPE_DEFS[m];
                    const active = morphotype === m;
                    return (
                      <button
                        key={m}
                        type="button"
                        title={def.summary}
                        onClick={() => setMorphotype(m)}
                        className={`p-2 border text-left cursor-pointer ${
                          active
                            ? 'bg-[#211330] border-[#e879f9] text-[#fae8ff]'
                            : 'bg-[#09161b] border-[#1f424c] text-[#8cb0b8]'
                        }`}
                      >
                        <div className="text-[11px] font-bold">{def.name}</div>
                        <div className="text-[9px] text-[#c084fc]">
                          {def.bonusPts > 0 ? `+${def.bonusPts} Mut Pts` : 'Mixed'}
                        </div>
                      </button>
                    );
                  })}
                </div>
                <div className="text-[10px] text-[#9ec2cb] mt-1 leading-snug">
                  {MORPHOTYPE_DEFS[morphotype].summary}
                </div>
              </div>
            )}

            <div>
              <div className="text-[10px] uppercase tracking-wider text-[#92b8c2] mb-1">
                {build.genotype === 'truekin' ? 'Caste (True Kin)' : 'Calling (Mutant)'}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {build.genotype === 'truekin'
                  ? (Object.keys(CASTE_DEFS) as CasteId[]).map((cid) => {
                      const def = CASTE_DEFS[cid];
                      const active = caste === cid;
                      return (
                        <button
                          key={cid}
                          type="button"
                          onClick={() => setBuild((prev) => ({ ...prev, caste: cid }))}
                          className={`p-2 border text-left cursor-pointer ${
                            active
                              ? 'bg-[#0d2834] border-[#38bdf8] text-[#e0f2fe]'
                              : 'bg-[#09161b] border-[#1f424c] text-[#8cb0b8]'
                          }`}
                        >
                          <div className="text-[11px] font-bold text-[#7dd3fc]">{def.name}</div>
                          <div className="text-[9px] text-[#9ec2cb] leading-tight mt-0.5">
                            {def.gearSummary}
                          </div>
                        </button>
                      );
                    })
                  : (Object.keys(CALLING_DEFS) as CallingId[]).map((cid) => {
                      const def = CALLING_DEFS[cid];
                      const active = calling === cid;
                      return (
                        <button
                          key={cid}
                          type="button"
                          onClick={() => setBuild((prev) => ({ ...prev, calling: cid }))}
                          className={`p-2 border text-left cursor-pointer ${
                            active
                              ? 'bg-[#16272e] border-[#5eead4] text-[#e6fffa]'
                              : 'bg-[#09161b] border-[#1f424c] text-[#8cb0b8]'
                          }`}
                        >
                          <div className="text-[11px] font-bold text-[#5eead4]">{def.name}</div>
                          <div className="text-[9px] text-[#9ec2cb] leading-tight mt-0.5">
                            {def.gearSummary}
                          </div>
                        </button>
                      );
                    })}
              </div>
            </div>

            <div>
              <div className="text-[10px] uppercase tracking-wider text-[#92b8c2] mb-1">
                Starting Location
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {(Object.keys(STARTING_VILLAGE_DEFS) as StartingVillageId[]).map((vid) => {
                  const def = STARTING_VILLAGE_DEFS[vid];
                  const active = village === vid;
                  return (
                    <button
                      key={vid}
                      type="button"
                      title={def.summary}
                      onClick={() => setBuild((prev) => ({ ...prev, startingVillage: vid }))}
                      className={`px-2 py-1.5 border text-left cursor-pointer ${
                        active
                          ? 'bg-[#1a2414] border-[#4ade80] text-[#dcfce7]'
                          : 'bg-[#09161b] border-[#1f424c] text-[#8cb0b8]'
                      }`}
                    >
                      <div className="text-[11px] font-bold">{def.name}</div>
                    </button>
                  );
                })}
              </div>
              <div className="text-[10px] text-[#8cb0b8] mt-1">
                {STARTING_VILLAGE_DEFS[village].summary}
              </div>
            </div>
          </div>

          {/* MIDDLE (col-span-3): 6-Attribute Point-Buy */}
          <div className="col-span-3 bg-[#091519] border border-[#234c57] p-3 flex flex-col gap-2 min-h-0">
            <div className="flex items-center justify-between border-b border-[#1c3d47] pb-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-[#fde047]">
                Attributes
              </span>
              <span
                className={`text-xs font-bold ${
                  attrRemaining > 0 ? 'text-[#4ade80]' : 'text-[#92b8c2]'
                }`}
              >
                Pool: {attrRemaining} pts
              </span>
            </div>

            <div className="flex flex-col gap-2 flex-1">
              {(
                [
                  { k: 'str' as const, label: 'STR', note: 'Melee PV & Damage' },
                  { k: 'agi' as const, label: 'AGI', note: 'Hit Accuracy & DV' },
                  { k: 'tou' as const, label: 'TOU', note: 'Max HP & Endurance' },
                  { k: 'int' as const, label: 'INT', note: 'Tinkering & Examine' },
                  { k: 'wil' as const, label: 'WIL', note: 'Cooldowns & Resolve' },
                  { k: 'ego' as const, label: 'EGO', note: 'Mental Power & Trade' },
                ] as const
              ).map((row) => {
                const baseVal = baseAttrs[row.k];
                const finVal = finalAttrs[row.k];
                const bonus = finVal - baseVal;
                const mod = Math.floor((finVal - 16) / 2);
                const nextCost = getChargenStepCost(build.genotype, baseVal);
                const canInc = baseVal < CHARGEN_ATTR_MAX && attrRemaining >= nextCost;
                const canDec = baseVal > attrBase;
                return (
                  <div
                    key={row.k}
                    className="p-2 bg-[#061014] border border-[#1a3942] flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-[#e4f1f3]">{row.label}</span>
                        <span className="text-[11px] font-bold text-[#fde047]">{finVal}</span>
                        {bonus > 0 && (
                          <span className="text-[10px] text-[#4ade80]">(+{bonus})</span>
                        )}
                        <span className="text-[10px] text-[#5eead4]">
                          [{mod >= 0 ? `+${mod}` : mod}]
                        </span>
                      </div>
                      <div className="text-[9px] text-[#7fa4ad]">{row.note}</div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={!canDec}
                        onClick={() => adjustAttr(row.k, -1)}
                        className="w-6 h-6 border border-[#295561] bg-[#0b1f26] hover:bg-[#143540] disabled:opacity-35 text-xs font-bold cursor-pointer disabled:cursor-not-allowed"
                      >
                        -
                      </button>
                      <button
                        type="button"
                        disabled={!canInc}
                        title={`Costs ${nextCost} pt${nextCost > 1 ? 's' : ''}`}
                        onClick={() => adjustAttr(row.k, 1)}
                        className="w-6 h-6 border border-[#295561] bg-[#0b1f26] hover:bg-[#143540] disabled:opacity-35 text-xs font-bold cursor-pointer disabled:cursor-not-allowed"
                      >
                        +
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="border-t border-[#1c3d47] pt-2 text-[11px] space-y-1">
              <div className="flex justify-between text-[#9ec2cb]">
                <span>Starting Max HP:</span>
                <strong className="text-[#4ade80]">{previewHp}</strong>
              </div>
              <div className="flex justify-between text-[#9ec2cb]">
                <span>Step Cost (&gt;{attrBase + 4}):</span>
                <strong className="text-[#fde047]">2 pts</strong>
              </div>
            </div>
          </div>

          {/* RIGHT (col-span-5): Mutation Point-Buy + Defects OR Cybernetics */}
          <div className="col-span-5 bg-[#091519] border border-[#234c57] p-3 flex flex-col min-h-0 gap-2">
            {build.genotype === 'mutant' ? (
              <>
                <div className="flex items-center justify-between border-b border-[#1c3d47] pb-1.5 shrink-0">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#d8b4fe]">
                    Mutations ({MORPHOTYPE_DEFS[morphotype].name})
                  </span>
                  <span
                    className={`text-xs font-bold ${
                      mutRemaining >= 0 ? 'text-[#fde047]' : 'text-[#f87171]'
                    }`}
                  >
                    Budget: {mutRemaining} / {mutBudget} pts
                  </span>
                </div>

                {/* Unstable Genome Row */}
                <div className="p-2 bg-[#140d21] border border-[#6b21a8]/70 flex items-center justify-between gap-2 shrink-0">
                  <div>
                    <div className="text-[11px] font-bold text-[#f0abfc]">
                      Unstable Genome{' '}
                      <span className="text-[10px] font-normal text-[#fde047]">(3 pts / stack)</span>
                    </div>
                    <div className="text-[10px] text-[#c4b5fd]">
                      Gamble on random level-up mutations (0&ndash;3 stacks).
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={unstableGenome <= 0}
                      onClick={() => adjustUnstable(-1)}
                      className="w-6 h-6 border border-[#7e22ce] bg-[#211036] hover:bg-[#351a57] disabled:opacity-35 text-xs font-bold cursor-pointer"
                    >
                      -
                    </button>
                    <span className="w-4 text-center text-xs font-bold text-[#fde047]">
                      {unstableGenome}
                    </span>
                    <button
                      type="button"
                      disabled={unstableGenome >= 3 || mutRemaining < 3}
                      onClick={() => adjustUnstable(1)}
                      className="w-6 h-6 border border-[#7e22ce] bg-[#211036] hover:bg-[#351a57] disabled:opacity-35 text-xs font-bold cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Mutations Grid */}
                <div className="grid grid-cols-2 gap-1.5 overflow-y-auto pr-1 flex-1">
                  {ALL_MUTATIONS.map((id) => {
                    const def = MUTATION_DEFS[id];
                    const cost = MUTATION_COSTS[id] ?? 4;
                    const picked = build.mutations.includes(id);
                    const lockedOut =
                      (morphotype === 'chimera' && def.category !== 'physical') ||
                      (morphotype === 'esper' && def.category !== 'mental');
                    const cantAfford = !picked && mutRemaining < cost;
                    return (
                      <button
                        key={id}
                        type="button"
                        disabled={lockedOut || cantAfford}
                        onClick={() => toggleMutation(id)}
                        className={`p-2 border text-left transition-colors ${
                          picked
                            ? 'bg-[#1f1333] border-[#e879f9] text-[#faf5ff] cursor-pointer'
                            : lockedOut || cantAfford
                              ? 'bg-[#071014] border-[#152a30] text-[#456169] cursor-not-allowed'
                              : 'bg-[#0b191f] border-[#1f424c] hover:border-[#a855f7] text-[#a9c8d0] cursor-pointer'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[11px] font-bold truncate">{def.name}</span>
                          <span className="text-[10px] font-bold text-[#fde047] shrink-0">
                            {cost}p
                          </span>
                        </div>
                        <div className="text-[9px] uppercase text-[#c084fc]">
                          {def.category} {def.active ? 'Â· Active' : 'Â· Passive'}
                        </div>
                        <div className="text-[10px] leading-tight mt-0.5 line-clamp-2 opacity-90">
                          {def.summary}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Defects Strip */}
                <div className="border-t border-[#1c3d47] pt-2 shrink-0">
                  <div className="text-[10px] uppercase tracking-wider text-[#f87171] mb-1">
                    Optional Defect (Max 1 &middot; Refunds Mutation Pts)
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(Object.keys(DEFECT_DEFS) as DefectId[]).map((did) => {
                      const def = DEFECT_DEFS[did];
                      const active = defects.includes(did);
                      return (
                        <button
                          key={did}
                          type="button"
                          title={def.summary}
                          onClick={() => toggleDefect(did)}
                          className={`p-1.5 border text-left cursor-pointer ${
                            active
                              ? 'bg-[#2b1014] border-[#f87171] text-[#fee2e2]'
                              : 'bg-[#0a161b] border-[#1f424c] hover:border-[#f87171]/60 text-[#8cb0b8]'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[10px] font-bold">
                            <span className="truncate">{def.name}</span>
                            <span className="text-[#4ade80]">+{def.refundPts}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between border-b border-[#1c3d47] pb-1.5 shrink-0">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#38bdf8]">
                    Starting Cybernetic Implant
                  </span>
                  <span className="text-[10px] text-[#7dd3fc]">More installable at Becoming Nooks</span>
                </div>
                <div className="flex flex-col gap-2 overflow-y-auto pr-1 flex-1">
                  {ALL_CYBERNETICS.map((id) => {
                    const def = CYBERNETIC_DEFS[id];
                    const picked = build.cybernetic === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setBuild((prev) => ({ ...prev, cybernetic: id }))}
                        className={`p-3 border text-left cursor-pointer transition-colors ${
                          picked
                            ? 'bg-[#0c2633] border-[#38bdf8] text-[#e0f2fe]'
                            : 'bg-[#0b191f] border-[#1f424c] hover:border-[#38bdf8]/70 text-[#9ab7be]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-[#67e8f9]">{def.name}</span>
                          <span className="text-[10px] uppercase px-1.5 py-0.5 bg-[#061013] border border-[#1f444f] text-[#94a3b8]">
                            Slot: {def.slot}
                          </span>
                        </div>
                        <div className="text-[11px] mt-1 text-[#b7d6de]">{def.summary}</div>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Bottom Embark Bar */}
        <div className="border-t border-[#234c57] pt-2.5 flex items-center justify-between gap-4 shrink-0">
          <div className="text-xs text-[#9ec2cb] truncate">
            <strong className="text-[#fde047]">{PLAY_MODE_DEFS[playMode].name}</strong> &middot;{' '}
            {build.genotype === 'truekin'
              ? `True Kin ${CASTE_DEFS[caste].name}`
              : `${MORPHOTYPE_DEFS[morphotype].name} ${CALLING_DEFS[calling].name}`}{' '}
            &middot; {STARTING_VILLAGE_DEFS[village].name}
            {attrRemaining > 0 && (
              <span className="ml-2 text-[#4ade80]">({attrRemaining} unspent attr pts)</span>
            )}
          </div>
          <button
            type="button"
            disabled={!ready}
            onClick={() => startRunWithBuild({ ...build, attrs: baseAttrs })}
            className={`px-6 py-2.5 border text-xs font-bold uppercase tracking-[0.2em] transition-colors shrink-0 ${
              ready
                ? 'bg-[#113022] hover:bg-[#194732] border-[#4ade80] text-[#bbf7d0] cursor-pointer'
                : 'bg-[#0a171b] border-[#23454f] text-[#4d6e75] cursor-not-allowed'
            }`}
          >
            {ready ? `Embark â€” ${STARTING_VILLAGE_DEFS[village].name}` : 'Pick at least 1 Mutation'}
          </button>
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
  const weapon = getActorWeapon(p);
  const hpPct = Math.max(0, Math.min(100, (p.hp / p.maxHp) * 100));
  const thirstLabel = p.thirst < 30 ? 'Quenched' : p.thirst < 65 ? 'Thirsty' : 'Parched';
  const thirstColor =
    p.thirst < 30 ? 'text-[#5eead4]' : p.thirst < 65 ? 'text-[#fbbf24]' : 'text-[#f87171]';
  const severedParts = p.bodyParts.filter((bp) => bp.severed);
  const tradeNpc = game.activeTradeNpcId
    ? game.enemies.find((e) => e.id === game.activeTradeNpcId) ?? null
    : null;
  const currentOw = game.overworld[owIdxOf(game.owX, game.owY)];

  const nearbyObjects: Array<{ key: string; glyph: string; color: string; arrow: string; label: string }> = [];
  if (game.viewMode === 'local') {
    for (const e of game.enemies) {
      if (game.visible[idxOf(e.x, e.y)] !== 1) continue;
      nearbyObjects.push({
        key: e.id,
        glyph: e.glyph,
        color: e.isMerchant || e.isFollower ? '#38bdf8' : e.color,
        arrow: dirArrow(e.x - p.x, e.y - p.y),
        label: `${e.name} (${e.hp}/${e.maxHp})`,
      });
    }
    for (const it of game.groundItems) {
      if (it.x === undefined || it.y === undefined) continue;
      if (game.visible[idxOf(it.x, it.y)] !== 1) continue;
      nearbyObjects.push({
        key: it.id,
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
            glyph: k === 'stairs_down' ? '>' : '<',
            color: k === 'stairs_down' ? '#22d3ee' : '#fde047',
            arrow: dirArrow(x - p.x, y - p.y),
            label: k === 'stairs_down' ? 'Stairs Down' : game.depth === 0 ? 'Overworld Ridge' : 'Stairs Up',
          });
        }
      }
    }
  }

  const inspectedText =
    game.viewMode === 'overworld'
      ? `OVERWORLD [${game.owX},${game.owY}]: ${currentOw.name} â€” WASD/Arrows travel (1 dr), Enter or > to enter`
      : targetingMissile
        ? `FIRE MISSILE: Click visible foe or press Enter (${AMMO_LABELS[getMissileAmmoKind(getPlayerMissileWeapon(p))]}: ${getActorAmmoCount(p, getMissileAmmoKind(getPlayerMissileWeapon(p)))}) \u2014 Esc cancel`
        : targetingAbility
          ? `TARGETING [${MUTATION_DEFS[targetingAbility].name.toUpperCase()}]: Click tile or press Enter (Esc cancel)`
        : lookCursor
          ? describeTile(game, lookCursor.x, lookCursor.y, true)
          : describeTile(game, p.x, p.y);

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
      Boolean(tile.liquid);
    if (!lookCursor && !isInteresting) return null;
    return { x: inspectTarget.x, y: inspectTarget.y, tile, actor, items, isVis };
  })();

  const passiveBadges = [
    ...(p.genotype === 'truekin'
      ? getInstalledCybernetics(p).map((cid) => CYBERNETIC_DEFS[cid].name)
      : p.mutations.filter((m) => !MUTATION_DEFS[m].active).map((m) => MUTATION_DEFS[m].name)),
    ...(p.mealBuff ? [`${p.mealBuff.name} (${p.mealBuff.turns}t)`] : []),
    ...((p.forceBubbleTurns ?? 0) > 0 ? [`Force Bubble (${p.forceBubbleTurns}t)`] : []),
    ...((p.phaseTurns ?? 0) > 0 ? [`Phased (${p.phaseTurns}t)`] : []),
  ];

  return (
    <div className="w-full h-full bg-[#061013] text-[#e4f1f3] font-mono flex flex-col overflow-hidden select-none relative">
      {/* =====================================================================
          TOP QUD VITALS & ICON BAR (62px TOTAL)
         ===================================================================== */}
      <div className="shrink-0 bg-[#0a181d] border-b border-[#244e59] flex flex-col">
        {/* Row 1: Identity, Water, Turn, Core Stats, Exit (30px) */}
        <div className="h-[30px] px-3 border-b border-[#16333b] flex items-center justify-between text-xs">
          <div className="flex items-center gap-2.5">
            <div className="bg-[#040b0e] border border-[#244e59] p-0.5 flex items-center justify-center" title={p.cybernetic ? 'True Kin' : 'Mutant Pilgrim'}>
              <PilgrimPortrait actor={p} size={20} />
            </div>
            <span className="font-bold tracking-[0.1em] text-[#fde047]">{p.name}</span>
            {game.playMode && (
              <span className="px-1.5 py-0.5 text-[10px] uppercase font-bold border border-[#2a5660] bg-[#0a1d24] text-[#5eead4]">
                {PLAY_MODE_DEFS[game.playMode].name}
              </span>
            )}
            {(() => {
              const wt = getActorCarryWeight(p);
              const cap = getActorCarryCap(p);
              const over = isOverburdened(p);
              return (
                <span
                  title={`Carry Weight: ${wt} / ${cap} lbs (Water = 0.25 lbs/dram). Overburdened halves Quickness.`}
                  className={`px-1.5 py-0.5 text-[10px] uppercase font-bold border ${
                    over
                      ? 'border-[#ef4444] bg-[#2a0a0d] text-[#fca5a5]'
                      : wt >= cap * 0.8
                        ? 'border-[#f59e0b] bg-[#261a06] text-[#fde68a]'
                        : 'border-[#2a5660] bg-[#0a1d24] text-[#9ec2cb]'
                  }`}
                >
                  WT {Math.round(wt)}/{cap}{over ? ' OVER' : ''}
                </span>
              );
            })()}
            {p.oathbreaker && (
              <span
                title="Oathbreaker: You slew a water-sib. All factions distrust you."
                className="px-1.5 py-0.5 text-[10px] uppercase font-bold border border-[#ef4444] bg-[#2a0a0d] text-[#fca5a5]"
              >
                Oathbreaker
              </span>
            )}
            {getPsychicGlimmer(p) > 0 && (
              <span
                title="Psychic Glimmer: radiates across dimensions as your mental mutations & Ego grow"
                className="px-1.5 py-0.5 text-[10px] uppercase font-bold border border-[#a855f7]/70 bg-[#1c102b] text-[#e879f9]"
              >
                Glimmer {getPsychicGlimmer(p)}
              </span>
            )}
            <span className="text-[#2d5d69]">::</span>
            <span className={`font-bold ${thirstColor}`}>{thirstLabel}</span>
            <span className="text-[#2d5d69]">::</span>
            <span className="flex items-center gap-1 text-[#38bdf8] font-bold">
              <Droplets className="w-3.5 h-3.5" /> {p.waterDrams}$
            </span>
            <span className="text-[#2d5d69]">::</span>
            <span className="text-[#92b8c2]">T:{game.turn}</span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-xs">
              <span className="text-[#92b8c2]">
                QN:<strong className="text-[#fde047] ml-0.5">{p.quickness}</strong>
              </span>
              <span className="text-[#244e59]">::</span>
              <span className="text-[#92b8c2] flex items-center gap-0.5">
                <Shield className="w-3.5 h-3.5 text-[#5eead4]" />
                AV:<strong className="text-[#5eead4] ml-0.5">{av}</strong>
              </span>
              <span className="text-[#244e59]">::</span>
              <span className="text-[#92b8c2]">
                DV:<strong className="text-[#4ade80] ml-0.5">{dv}</strong>
              </span>
              <span className="text-[#244e59]">::</span>
              <span className="text-[#92b8c2]">
                T:<strong className={`ml-0.5 ${(p.temp ?? 25) >= 60 ? 'text-[#fb923c]' : (p.temp ?? 25) <= 0 ? 'text-[#67e8f9]' : 'text-[#e4f1f3]'}`}>{p.temp ?? 25}Â°</strong>
              </span>
              <span className="text-[#244e59]">::</span>
              <span className="text-[#92b8c2]">
                BITS:<strong className="text-[#c084fc] ml-0.5">{p.bits ?? 0}</strong>
              </span>
              <span className="text-[#244e59]">::</span>
              <span className="text-[#92b8c2]">
                STR <strong className="text-white">{p.attrs.str}</strong> Â· AGI{' '}
                <strong className="text-white">{p.attrs.agi}</strong> Â· TOU{' '}
                <strong className="text-white">{p.attrs.tou}</strong> Â· EGO{' '}
                <strong className="text-white">{p.attrs.ego}</strong>
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowPauseMenu((v) => !v)}
              title="System Menu & Audio (Esc)"
              className="px-2.5 py-0.5 bg-[#0e2228] hover:bg-[#173640] border border-[#2f6370] hover:border-[#5eead4] text-[11px] font-bold uppercase tracking-wider text-[#e4f1f3] flex items-center gap-1 cursor-pointer"
            >
              <Menu className="w-3 h-3" /> Menu
            </button>
          </div>
        </div>

        {/* Row 2: HP Bar + LVL/XP on left, Icon Action Strip on right (32px) */}
        <div className="h-[32px] px-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 max-w-[540px]">
            <div className="relative flex-1 h-[20px] bg-[#1c1012] border border-[#2f5f6b] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#166534] via-[#15803d] to-[#22c55e] transition-all duration-100"
                style={{ width: `${hpPct}%` }}
              />
              <div className="absolute inset-0 px-2.5 flex items-center justify-between text-xs font-bold text-[#f0fdf4] drop-shadow">
                <span>
                  HP: {p.hp} / {p.maxHp}
                </span>
                <span className="text-[#d8f3dc] font-normal">
                  LVL {p.level} Â· Exp {p.xp}/{p.level * 100}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 whitespace-nowrap text-[11px] font-bold">
            <button
              type="button"
              onClick={() =>
                game.viewMode === 'overworld'
                  ? applyUpdate((prev) => performEnterZone(prev))
                  : applyUpdate((prev) => performExitToOverworld(prev))
              }
              title="Overworld Map (M)"
              className="px-2 py-1 bg-[#0e2228] hover:bg-[#173640] border border-[#2a5660] text-[#38bdf8] flex items-center gap-1 cursor-pointer"
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span>{game.viewMode === 'overworld' ? 'Zone' : 'Map'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowInventory((v) => !v)}
              title="Anatomy, Limbs & Gear (I)"
              className="px-2 py-1 bg-[#0e2228] hover:bg-[#173640] border border-[#2a5660] text-[#fde68a] flex items-center gap-1 cursor-pointer"
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Limbs</span>
            </button>
            <button
              type="button"
              onClick={() => setShowFactions((v) => !v)}
              title="Faction Reputation (F)"
              className="px-2 py-1 bg-[#0e2228] hover:bg-[#173640] border border-[#2a5660] text-[#fbbf24] flex items-center gap-1 cursor-pointer"
            >
              <Users className="w-3.5 h-3.5" />
              <span>Rep</span>
            </button>
            <button
              type="button"
              onClick={() => setShowJournal((v) => !v)}
              title="Sultan Lore & Quests (J)"
              className="px-2 py-1 bg-[#0e2228] hover:bg-[#173640] border border-[#2a5660] text-[#c084fc] flex items-center gap-1 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Lore{(game.quests || []).filter((q) => !q.completed).length > 0 ? `(${(game.quests || []).filter((q) => !q.completed).length})` : ''}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowSkills((v) => !v)}
              title="Weapon Skills & Stances (K)"
              className={`px-2 py-1 border flex items-center gap-1 cursor-pointer ${
                (p.skillPoints ?? 0) + (p.genotype === 'mutant' ? p.mutationPoints ?? 0 : 0) > 0
                  ? 'bg-[#2a220a] hover:bg-[#3d310e] border-[#fde047] text-[#fef08a] font-bold'
                  : 'bg-[#0e2228] hover:bg-[#173640] border-[#2a5660] text-[#93c5fd]'
              }`}
            >
              <Swords className="w-3.5 h-3.5" />
              <span>
                Build
                {(p.skillPoints ?? 0) + (p.genotype === 'mutant' ? p.mutationPoints ?? 0 : 0) > 0
                  ? `(${(p.skillPoints ?? 0) + (p.genotype === 'mutant' ? p.mutationPoints ?? 0 : 0)})`
                  : ''}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setShowCampfire((v) => !v)}
              title="Campfire Cooking & Flasks (C)"
              className="px-2 py-1 border bg-[#26170b] hover:bg-[#3a2210] border-[#f59e0b]/80 text-[#fde68a] flex items-center gap-1 cursor-pointer"
            >
              <Flame className="w-3.5 h-3.5 text-[#fb923c]" />
              <span>Camp</span>
            </button>
            {isAdjacentToBecomingNook(game) && (
              <button
                type="button"
                onClick={() => setShowNook((v) => !v)}
                title="Open Becoming Nook (N)"
                className="px-2 py-1 border bg-[#0b2a36] hover:bg-[#113f52] border-[#22d3ee] text-[#a5f3fc] font-bold flex items-center gap-1 cursor-pointer animate-pulse"
              >
                <Cpu className="w-3.5 h-3.5 text-[#22d3ee]" />
                <span>Nook</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setTargetingAbility(null);
                setLookCursor((cur) => (cur ? null : { x: p.x, y: p.y }));
              }}
              title="Look / Inspect (L)"
              className={`px-2 py-1 border flex items-center gap-1 cursor-pointer ${
                lookCursor && !targetingAbility
                  ? 'bg-[#173d4a] border-[#5eead4] text-white'
                  : 'bg-[#0e2228] hover:bg-[#173640] border-[#2a5660] text-[#5eead4]'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Look</span>
            </button>
            <button
              type="button"
              onClick={() => applyUpdate((prev) => performPickup(prev))}
              title="Pickup / Scoop Water (G)"
              className="px-2 py-1 bg-[#0e2228] hover:bg-[#173640] border border-[#2a5660] text-[#4ade80] flex items-center gap-1 cursor-pointer"
            >
              <Hand className="w-3.5 h-3.5" />
              <span>Get</span>
            </button>
            <button
              type="button"
              onClick={() => setAutoExploring((v) => !v)}
              title="Auto-Explore (O)"
              className={`px-2 py-1 border flex items-center gap-1 cursor-pointer ${
                autoExploring
                  ? 'bg-[#153b25] border-[#4ade80] text-[#bbf7d0] animate-pulse'
                  : 'bg-[#0e2228] hover:bg-[#173640] border-[#2a5660] text-[#a3e635]'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Explore</span>
            </button>
            <button
              type="button"
              onClick={() => applyUpdate((prev) => performStairs(prev, 'up'))}
              title="Ascend Stairs / Overworld (<)"
              className="px-1.5 py-1 bg-[#0e2228] hover:bg-[#173640] border border-[#2a5660] text-[#fde047] flex items-center cursor-pointer"
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => applyUpdate((prev) => performStairs(prev, 'down'))}
              title="Descend Stairs (>)"
              className="px-1.5 py-1 bg-[#0e2228] hover:bg-[#173640] border border-[#2a5660] text-[#22d3ee] flex items-center cursor-pointer"
            >
              <ArrowDown className="w-3.5 h-3.5" />
            </button>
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

          {/* Floating Qud Inspect Card (Hover or Look) */}
          {inspectCardData && !game.gameOver && !showInventory && !showFactions && !showJournal && !showSkills && !showCampfire && !showNook && !tradeNpc && (
            <div className="pointer-events-none absolute top-2.5 right-2.5 z-10 w-[238px] bg-[#061216]/95 border border-[#2d6270] p-2.5 text-[11px] shadow-lg space-y-1.5">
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
                      : inspectCardData.tile.kind === 'vault_door'
                        ? `Chrome Vault Door (${inspectCardData.tile.wallHp ?? 28}/${inspectCardData.tile.maxWallHp ?? 28})`
                      : inspectCardData.tile.kind === 'door'
                        ? 'Stone Doorway'
                      : inspectCardData.tile.kind === 'wall'
                        ? `${(inspectCardData.tile.material ?? 'stone').toUpperCase()} Wall (${inspectCardData.tile.wallHp ?? 24}/${inspectCardData.tile.maxWallHp ?? 24})`
                      : (inspectCardData.tile.iceTurns ?? 0) > 0
                        ? `Frozen Ice (${inspectCardData.tile.iceTurns}t)`
                        : `Tile [${inspectCardData.x},${inspectCardData.y}]`}
                </span>
                <span className="text-[10px] text-[#7fa4ad]">
                  {inspectCardData.x},{inspectCardData.y}
                </span>
              </div>

              {inspectCardData.actor && (() => {
                const a = inspectCardData.actor;
                const hostile = !a.isFollower && !a.isMerchant && isHostileToPlayer(game, a);
                const hpPct = Math.max(0, Math.min(100, Math.round((a.hp / Math.max(1, a.maxHp)) * 100)));
                return (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className={`font-bold uppercase ${a.isFollower ? 'text-[#38bdf8]' : a.isMerchant ? 'text-[#5eead4]' : hostile ? 'text-[#f87171]' : 'text-[#fde047]'}`}>
                        {a.isFollower ? 'Companion' : a.isMerchant ? 'Water-Keeper' : hostile ? 'Hostile' : 'Neutral'}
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
                          backgroundColor: a.isFollower || a.isMerchant ? '#38bdf8' : hpPct > 40 ? '#f59e0b' : '#ef4444',
                        }}
                      />
                    </div>
                    <div className="flex items-center gap-2 text-[10px] text-[#92b8c2]">
                      <span>AV:<strong className="text-[#5eead4]">{getActorAV(a)}</strong></span>
                      <span>DV:<strong className="text-[#4ade80]">{getActorDV(a)}</strong></span>
                      <span>T:<strong className="text-[#e4f1f3]">{a.temp ?? 25}Â°</strong></span>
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
                    </div>
                  ))}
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

              {((inspectCardData.tile.fireTurns ?? 0) > 0 || inspectCardData.tile.liquid) && (
                <div className="flex gap-1.5 text-[10px]">
                  {(inspectCardData.tile.fireTurns ?? 0) > 0 && (
                    <span className="text-[#fb923c] font-bold">BURNING ({inspectCardData.tile.fireTurns}t)</span>
                  )}
                  {inspectCardData.tile.liquid && (
                    <span className="text-[#38bdf8] uppercase">
                      Pool: {inspectCardData.tile.liquid.kind} ({inspectCardData.tile.liquid.drams} dr)
                    </span>
                  )}
                </div>
              )}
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
                  Stratum {game.depth} Â· Level {p.level} Â· Turn {game.turn}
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
          {tradeNpc && !game.gameOver && (
            <div
              className="absolute inset-0 bg-black/80 flex items-center justify-center z-20 p-6"
              onClick={() => setGame((prev) => ({ ...prev, activeTradeNpcId: null }))}
            >
              <div
                className="w-[740px] max-h-[520px] bg-[#08151a] border border-[#38bdf8] p-5 flex flex-col gap-3"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between border-b border-[#1d404a] pb-2.5">
                  <div>
                    <div className="text-base font-bold tracking-[0.12em] text-[#38bdf8]">
                      {tradeNpc.name.toUpperCase()} â€” WATER EXCHANGE
                    </div>
                    <div className="text-xs text-[#a3c6cf] mt-0.5">
                      Your Fresh Water: <strong className="text-[#38bdf8]">{p.waterDrams} drams</strong>
                      <button
                        type="button"
                        onClick={() => applyUpdate((prev) => performRequestQuest(prev))}
                        className="ml-3 px-2 py-0.5 bg-[#1b1433] hover:bg-[#2c2152] border border-[#c084fc] text-[11px] font-bold uppercase text-[#e9d5ff] cursor-pointer"
                      >
                        + Contract
                      </button>
                    </div>
                    {tradeNpc.isLegendary && (
                      <div className="text-[10px] text-[#f0abfc] mt-0.5">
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
                    {(() => {
                      const prof = getNpcProfile(tradeNpc);
                      return (
                        <div className="mt-1.5 flex items-center gap-2 flex-wrap">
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
                      );
                    })()}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={Boolean(tradeNpc.waterRitualDone) || p.waterDrams < 1}
                      onClick={() =>
                        applyUpdate((prev) => performWaterRitual(prev, tradeNpc.id))
                      }
                      className={`px-3 py-1.5 border text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${
                        tradeNpc.waterRitualDone
                          ? 'bg-[#0b1c22] border-[#264b54] text-[#5e828a] cursor-default'
                          : 'bg-[#0c2d3f] hover:bg-[#124560] border-[#38bdf8] text-[#e0f2fe] cursor-pointer'
                      }`}
                    >
                      <Droplets className="w-3.5 h-3.5" />
                      {tradeNpc.waterRitualDone
                        ? 'Water Ritual Shared'
                        : 'Share Water Ritual (1 dr)'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setGame((prev) => ({ ...prev, activeTradeNpcId: null }))}
                      className="text-xs font-bold text-[#9ab7be] hover:text-white cursor-pointer px-2"
                    >
                      [ESC]
                    </button>
                  </div>
                </div>

                {/* Phase 3.3: Water-Sib Ritual Exchange */}
                {(() => {
                  const fKey = (tradeNpc.faction === 'player' ? 'merchants' : tradeNpc.faction) as Exclude<FactionId, 'player'>;
                  const proto = FACTION_RITUAL_PROTOCOLS[fKey] || FACTION_RITUAL_PROTOCOLS.merchants;
                  const fRep = game.factionRep[tradeNpc.faction] ?? 0;
                  const nextSkill = (Object.keys(SKILL_DEFS) as SkillId[]).find((sk) => !p.skills?.includes(sk));
                  return (
                    <div className="p-2.5 bg-[#061217] border border-[#1f4d5c] flex flex-col gap-1.5 shrink-0">
                      <div className="flex items-center justify-between text-[10px] uppercase tracking-wider">
                        <span className="font-bold text-[#38bdf8]">
                          WATER-SIB RITUAL EXCHANGE &middot; {FACTION_LABELS[fKey] || fKey} (Rep: {fRep})
                        </span>
                        <span className="text-[#9ec2cb]">
                          Sacred Medium: <strong className="text-[#5eead4]">{proto.liquidLabel}</strong>
                        </span>
                      </div>
                      {tradeNpc.waterRitualDone ? (
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <button
                            type="button"
                            disabled={Boolean(tradeNpc.ritualLoreTraded) || game.discoveredLoreIds.length === 0}
                            onClick={() => applyUpdate((prev) => performRitualShareLore(prev, tradeNpc.id))}
                            className="px-2 py-1 border border-[#38bdf8]/70 bg-[#0b232e] hover:bg-[#13384a] disabled:opacity-40 text-[10px] font-bold uppercase text-[#bae6fd] cursor-pointer disabled:cursor-not-allowed"
                          >
                            {tradeNpc.ritualLoreTraded ? 'Lore Shared' : 'Share Sultan Lore (+75 Rep)'}
                          </button>
                          <button
                            type="button"
                            disabled={fRep < 50}
                            onClick={() => applyUpdate((prev) => performRitualBuySecret(prev, tradeNpc.id))}
                            className="px-2 py-1 border border-[#a855f7]/70 bg-[#1a102b] hover:bg-[#2a1a45] disabled:opacity-40 text-[10px] font-bold uppercase text-[#e9d5ff] cursor-pointer disabled:cursor-not-allowed"
                          >
                            Buy Sultan Secret (-50 Rep)
                          </button>
                          {nextSkill && (
                            <button
                              type="button"
                              disabled={fRep < 100}
                              onClick={() => applyUpdate((prev) => performRitualLearnSkill(prev, tradeNpc.id, nextSkill))}
                              className="px-2 py-1 border border-[#fde047]/70 bg-[#262009] hover:bg-[#3d330f] disabled:opacity-40 text-[10px] font-bold uppercase text-[#fef08a] cursor-pointer disabled:cursor-not-allowed"
                            >
                              Learn {SKILL_DEFS[nextSkill].name} (-100 Rep)
                            </button>
                          )}
                          {!tradeNpc.isMerchant && !tradeNpc.isFollower && !tradeNpc.isBoss && (
                            <button
                              type="button"
                              disabled={fRep < 150}
                              onClick={() => applyUpdate((prev) => performRitualRecruit(prev, tradeNpc.id))}
                              className="px-2 py-1 border border-[#4ade80]/70 bg-[#0e291d] hover:bg-[#16422e] disabled:opacity-40 text-[10px] font-bold uppercase text-[#bbf7d0] cursor-pointer disabled:cursor-not-allowed"
                            >
                              Recruit to Retinue (-150 Rep)
                            </button>
                          )}
                        </div>
                      ) : (
                        <div className="text-[11px] text-[#8cb0b8]">
                          Share the ritual ({proto.liquidLabel}) to unlock reputation bartering, skill instruction, and recruitment.
                        </div>
                      )}
                    </div>
                  );
                })()}

                <div className="grid grid-cols-2 gap-4 overflow-y-auto">
                  <div>
                    <div className="text-xs uppercase tracking-wider text-[#92b8c2] mb-2">
                      Merchant Wares (Click to Buy)
                    </div>
                    <div className="flex flex-col gap-2 max-h-[360px] overflow-y-auto pr-1">
                      {(tradeNpc.shopStock || []).length === 0 ? (
                        <div className="text-xs text-[#5d828a] italic">Sold out.</div>
                      ) : (
                        (tradeNpc.shopStock || []).map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() =>
                              applyUpdate((prev) => performBuyItem(prev, tradeNpc.id, item.id))
                            }
                            className="text-left px-3 py-2 bg-[#0c1d24] hover:bg-[#15313b] border border-[#224752] hover:border-[#38bdf8] cursor-pointer"
                          >
                            <div className="flex justify-between text-sm">
                              <span style={{ color: item.color }} className="font-bold">
                                [{item.glyph}] {item.name}
                              </span>
                              <span className="text-[#38bdf8] font-bold">
                                {item.valueDrams} dr
                              </span>
                            </div>
                            <div className="text-xs text-[#a3c6cf] mt-0.5">
                              {item.description}
                            </div>
                                                      {renderGearComparison(item, p)}
                          </button>
                        ))
                      )}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs uppercase tracking-wider text-[#92b8c2] mb-2">
                      Your Satchel (Click to Sell for 70%)
                    </div>
                    <div className="flex flex-col gap-2 max-h-[360px] overflow-y-auto pr-1">
                      {p.inventory.length === 0 ? (
                        <div className="text-xs text-[#5d828a] italic">Nothing to sell.</div>
                      ) : (
                        p.inventory.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() =>
                              applyUpdate((prev) => performSellItem(prev, tradeNpc.id, item.id))
                            }
                            className="text-left px-3 py-2 bg-[#0c1b21] hover:bg-[#152e36] border border-[#20424c] hover:border-[#4ade80] cursor-pointer"
                          >
                            <div className="flex justify-between text-sm">
                              <span style={{ color: item.color }} className="font-bold">
                                [{item.glyph}] {item.name}
                              </span>
                              <span className="text-[#4ade80] font-bold">
                                +{Math.max(1, Math.floor(item.valueDrams * 0.7))} dr
                              </span>
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Campfire Cooking & Utility Flasks Modal */}
          {showCampfire && !game.gameOver && (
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
                    {p.mealBuff && (
                      <span className="ml-3 text-xs font-bold text-[#4ade80]">
                        Active: {p.mealBuff.name} ({p.mealBuff.turns}t)
                      </span>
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
                      const canCook = hasIng && hasWater && game.viewMode === 'local';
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
                          </div>
                          <button
                            type="button"
                            disabled={!canCook}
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
                  <div className="grid grid-cols-2 gap-1.5">
                    <select
                      value={cookIngA}
                      onChange={(e) => setCookIngA(e.target.value as CookingIngredientChoice)}
                      className="px-2 py-1 text-xs bg-[#040d10] border border-[#244e59] text-[#d7eef2]"
                    >
                      {COOKING_INGREDIENT_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>Trigger: {opt.label}</option>
                      ))}
                    </select>
                    <select
                      value={cookIngB}
                      onChange={(e) => setCookIngB(e.target.value as CookingIngredientChoice)}
                      className="px-2 py-1 text-xs bg-[#040d10] border border-[#244e59] text-[#d7eef2]"
                    >
                      {COOKING_INGREDIENT_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>Effect: {opt.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="text-[11px] text-[#5eead4] bg-[#040d10] border border-[#1d3f49] px-2 py-1.5">
                    {compileCombinatorialMeal(cookIngA, cookIngB).name}: {compileCombinatorialMeal(cookIngA, cookIngB).summary}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      applyUpdate((prev) => performCookCustomMeal(prev, cookIngA, cookIngB));
                      setShowCampfire(false);
                    }}
                    className="w-full py-1.5 text-xs font-bold uppercase tracking-wider bg-[#2a1c08] hover:bg-[#3f2a0c] border border-[#f59e0b]/70 text-[#fde68a] cursor-pointer"
                  >
                    Cook Combinatorial Meal
                  </button>
                </div>
                  </div>

                  <div className="col-span-5 flex flex-col gap-2">
                    <div className="text-xs uppercase tracking-wider text-[#5eead4]">
                      Liquid Flasks (Pour on self / adjacent)
                    </div>
                    <div className="text-[11px] text-[#8cb0b8]">
                      Stand on floor puddles and press <strong>G</strong> to bottle oil, acid, or blood.
                    </div>
                    {(
                      [
                        { kind: 'water' as LiquidKind, label: 'Fresh Water (Waterskin)', count: p.waterDrams, note: 'Douses fire & cools (2 dr)' },
                        { kind: 'oil' as LiquidKind, label: 'Volatile Oil Flask', count: p.flasks?.oil ?? 0, note: 'Ignites into 6t blaze (2 dr)' },
                        { kind: 'acid' as LiquidKind, label: 'Corrosive Acid Flask', count: p.flasks?.acid ?? 0, note: '5 dmg + acid pool (2 dr)' },
                        { kind: 'blood' as LiquidKind, label: 'Blood Flask', count: p.flasks?.blood ?? 0, note: 'Coats floor tile (2 dr)' },
                      ] as const
                    ).map((fl) => {
                      const canPour =
                        game.viewMode === 'local' &&
                        (fl.kind === 'water' ? fl.count >= 2 : fl.count > 0);
                      return (
                        <div
                          key={fl.kind}
                          className="p-2.5 border border-[#244e59] bg-[#0b1a20] flex items-center justify-between gap-2"
                        >
                          <div>
                            <div className="text-xs font-bold" style={{ color: LIQUID_COLORS[fl.kind] }}>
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
          )}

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
                    <div className="text-[11px] text-[#9ec2cb]">
                      Install looted Cybernetic Implants from your satchel for free, or commission clinic fabrication for 30 drams of fresh water.
                    </div>
                    {ALL_CYBERNETICS.map((cid) => {
                      const def = CYBERNETIC_DEFS[cid];
                      const owned = hasCybernetic(p, cid);
                      const wedge = p.inventory.find((it) => it.cyberneticId === cid);
                      const canFabricate = !owned && p.waterDrams >= 30;
                      return (
                        <div
                          key={cid}
                          className={`p-3 border flex items-center justify-between gap-3 ${
                            owned
                              ? 'bg-[#0b241b] border-[#4ade80]/70'
                              : 'bg-[#0b1a20] border-[#244e59]'
                          }`}
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className={`text-xs font-bold ${owned ? 'text-[#86efac]' : 'text-[#67e8f9]'}`}>
                                {def.name}
                              </span>
                              <span className="text-[10px] uppercase px-1.5 py-0.5 bg-[#061013] border border-[#1f444f] text-[#94a3b8]">
                                {def.slot}
                              </span>
                            </div>
                            <div className="text-[11px] text-[#9ec2cb] mt-0.5">{def.summary}</div>
                          </div>
                          {owned ? (
                            <span className="px-3 py-1.5 border border-[#4ade80]/50 bg-[#0a1f18] text-[#86efac] text-[10px] font-bold uppercase shrink-0">
                              Installed
                            </span>
                          ) : wedge ? (
                            <button
                              type="button"
                              onClick={() => applyUpdate((prev) => performInstallCybernetic(prev, cid, wedge.id))}
                              className="px-3 py-1.5 border border-[#22d3ee] bg-[#0e3240] hover:bg-[#164b60] text-[#a5f3fc] text-[10px] font-bold uppercase cursor-pointer shrink-0"
                            >
                              Install Wedge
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
                              Fabricate (30$)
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
          {showSkills && !game.gameOver && (
            <div
              className="absolute inset-0 bg-black/80 flex items-center justify-center z-20 p-6"
              onClick={() => setShowSkills(false)}
            >
              <div
                className="w-[660px] max-h-[540px] bg-[#08151a] border border-[#60a5fa]/80 p-5 flex flex-col gap-3"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between border-b border-[#1f444f] pb-2">
                  <div>
                    <span className="text-base font-bold tracking-[0.14em] text-[#93c5fd]">
                      WEAPON STYLES &amp; MUTATIONS
                    </span>
                    <span className="ml-3 text-xs font-bold text-[#fde047]">
                      SP: {p.skillPoints ?? 0}
                    </span>
                    {p.genotype === 'mutant' && (
                      <span className="ml-3 text-xs font-bold text-[#e879f9]">
                        Mutation Pts: {p.mutationPoints ?? 0}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowSkills(false)}
                    className="text-xs font-bold text-[#9ab7be] hover:text-white cursor-pointer"
                  >
                    [ESC / K] CLOSE
                  </button>
                </div>

                <div className="text-[11px] text-[#9ec2cb] flex items-center justify-between bg-[#061115] border border-[#1a3942] px-3 py-1.5">
                  <span>
                    Ammo Reserves &middot; Arrows: <strong className="text-[#fde047]">{getActorAmmoCount(p, 'arrow')}</strong> &middot; Slugs:{' '}
                    <strong className="text-[#e2e8f0]">{getActorAmmoCount(p, 'slug')}</strong> &middot; Cells:{' '}
                    <strong className="text-[#38bdf8]">{getActorAmmoCount(p, 'cell')}</strong>
                  </span>
                  {p.skills?.includes('long_blade_stance') && (
                    <button
                      type="button"
                      onClick={() => applyUpdate((prev) => performCycleStance(prev))}
                      className="px-2 py-0.5 bg-[#13293d] hover:bg-[#1d3f5e] border border-[#60a5fa] text-[10px] font-bold uppercase text-[#dbeafe] cursor-pointer"
                    >
                      Stance: {p.stance ?? 'dueling'} [V]
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-2.5 overflow-y-auto pr-1">
                  {(Object.keys(SKILL_DEFS) as SkillId[]).map((sid) => {
                    const def = SKILL_DEFS[sid];
                    const owned = Boolean(p.skills?.includes(sid));
                    const canBuy = !owned && (p.skillPoints ?? 0) >= def.cost;
                    return (
                      <div
                        key={sid}
                        className={`p-3 border flex items-center justify-between gap-3 ${
                          owned
                            ? 'bg-[#0b241b] border-[#4ade80]/70'
                            : 'bg-[#0b1a20] border-[#244e59]'
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className={`text-xs font-bold ${owned ? 'text-[#86efac]' : 'text-[#fde047]'}`}>
                              {def.name}
                            </span>
                            <span className="text-[10px] uppercase px-1.5 py-0.5 bg-[#061013] border border-[#1f444f] text-[#5eead4]">
                              {def.weaponClass.replace('_', ' ')}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#9ec2cb] mt-1">{def.summary}</div>
                        </div>
                        <button
                          type="button"
                          disabled={!canBuy}
                          onClick={() => applyUpdate((prev) => performUnlockSkill(prev, sid))}
                          className={`px-3 py-1.5 border text-[11px] font-bold uppercase shrink-0 ${
                            owned
                              ? 'bg-[#0a1f18] border-[#4ade80]/50 text-[#86efac] cursor-default'
                              : canBuy
                                ? 'bg-[#173640] hover:bg-[#1f4a57] border-[#fde047] text-[#fef08a] cursor-pointer'
                                : 'bg-[#081317] border-[#1b363e] text-[#4d6e75] cursor-not-allowed'
                          }`}
                        >
                          {owned ? 'Learned' : `Learn (${def.cost} SP)`}
                        </button>
                      </div>
                    );
                  })}

                  {p.genotype === 'mutant' && (
                    <div className="mt-2 pt-2 border-t border-[#244e59] flex flex-col gap-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-[#e879f9]">
                          GENOME EVOLUTION &amp; MUTATION RANKS
                        </span>
                        <span className="text-[10px] text-[#c084fc]">
                          Rank Up: 1 MP &middot; Manifest New: 2 MP
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {ALL_MUTATIONS.map((mid) => {
                          const def = MUTATION_DEFS[mid];
                          const rank = getMutationRank(p, mid);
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
                              className={`p-2.5 border flex flex-col justify-between gap-2 ${
                                owned
                                  ? 'bg-[#191026] border-[#c084fc]/70'
                                  : 'bg-[#09151b] border-[#1f3e47]'
                              }`}
                            >
                              <div>
                                <div className="flex items-center justify-between gap-1">
                                  <span className={`text-xs font-bold ${owned ? 'text-[#f0abfc]' : 'text-[#cbd5e1]'}`}>
                                    {def.name}
                                  </span>
                                  <span className="text-[10px] font-bold text-[#fde047]">
                                    {owned ? `Rank ${rank}/5` : 'Latent'}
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
                                {morphLocked ? 'Morphotype Locked' : maxed ? 'Max Rank' : owned ? 'Rank Up (1 MP)' : 'Manifest (2 MP)'}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Sultan Chronicle & Quests Modal */}
          {showJournal && !game.gameOver && (
            <div
              className="absolute inset-0 bg-black/80 flex items-center justify-center z-20 p-6"
              onClick={() => setShowJournal(false)}
            >
              <div
                className="w-[780px] max-h-[540px] bg-[#08151a] border border-[#c084fc]/80 p-5 flex flex-col gap-3"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between border-b border-[#1f444f] pb-2">
                  <span className="text-base font-bold tracking-[0.14em] text-[#e9d5ff]">
                    CHRONICLE OF SULTANS &amp; QUESTS
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowJournal(false)}
                    className="text-xs font-bold text-[#9ab7be] hover:text-white cursor-pointer"
                  >
                    [ESC / J] CLOSE
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-4 overflow-y-auto pr-1">
                  {/* Quests Column */}
                  <div className="flex flex-col gap-2">
                    <div className="text-xs uppercase tracking-wider text-[#fde047] font-bold">
                      Pilgrimage Contracts
                    </div>
                    {(game.quests || []).map((q) => (
                      <div
                        key={q.id}
                        className={`p-3 border ${
                          q.completed
                            ? 'bg-[#0b241b] border-[#4ade80]/70'
                            : 'bg-[#0b1a20] border-[#244e59]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className={`text-xs font-bold ${q.completed ? 'text-[#86efac]' : 'text-[#fde047]'}`}>
                            {q.completed ? '[DONE] ' : ''}{q.title}
                          </span>
                          <span className="text-[11px] text-[#5eead4] shrink-0">
                            {Math.min(q.progress, q.targetCount)}/{q.targetCount}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#9ec2cb] mt-1">{q.description}</div>
                        <div className="text-[10px] text-[#7fa4ad] mt-1.5 flex justify-between">
                          <span>From: {q.giver}</span>
                          <span className="text-[#38bdf8]">+{q.rewardDrams}$ / +{q.rewardXp} XP</span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Sultan History Column */}
                  <div className="flex flex-col gap-2">
                    <div className="text-xs uppercase tracking-wider text-[#c084fc] font-bold">
                      Seeded Sultan History ({(game.discoveredLoreIds || []).length}/{(game.sultans || []).length * 2} Passages)
                    </div>
                    {(game.sultans || []).map((s) => {
                      const has0 = (game.discoveredLoreIds || []).includes(`sultan-${s.index}-0`);
                      const has1 = (game.discoveredLoreIds || []).includes(`sultan-${s.index}-1`);
                      return (
                        <div
                          key={s.index}
                          className="p-3 bg-[#0b1a20] border border-[#2a3f54] space-y-1"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-[#fde047]">
                              {s.name} {s.epithet}
                            </span>
                            <span className="text-[10px] uppercase text-[#5eead4]">{s.era}</span>
                          </div>
                          <div className="text-[10px] text-[#8cb0b8]">
                            Cult Faction: <strong className="uppercase text-[#e4f1f3]">{s.faction}</strong> | Relic: <span className="text-[#facc15]">{s.relicName}</span>
                          </div>
                          <div className="text-[11px] text-[#cfe4e8] pt-1 border-t border-[#16313a]">
                            {has0 ? s.deeds[0] : <span className="text-[#5d828a] italic">[Inspect a Sultan Shrine (&amp;) to uncover passage I]</span>}
                          </div>
                          <div className="text-[11px] text-[#cfe4e8]">
                            {has1 ? s.deeds[1] : <span className="text-[#5d828a] italic">[Inspect a Sultan Shrine (&amp;) to uncover passage II]</span>}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Faction Reputation Modal */}
          {showFactions && !game.gameOver && (
            <div
              className="absolute inset-0 bg-black/80 flex items-center justify-center z-20 p-6"
              onClick={() => setShowFactions(false)}
            >
              <div
                className="w-[480px] bg-[#08151a] border border-[#fde047]/80 p-5 space-y-2.5"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between border-b border-[#1f444f] pb-2">
                  <span className="text-base font-bold tracking-[0.14em] text-[#fde047]">
                    FACTION STANDINGS
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowFactions(false)}
                    className="text-xs font-bold text-[#9ab7be] hover:text-white cursor-pointer"
                  >
                    [ESC]
                  </button>
                </div>
                {DISPLAY_FACTIONS.map((fid) => {
                  const rep = game.factionRep[fid] ?? 0;
                  const status = rep >= 50 ? 'Friendly' : rep >= 0 ? 'Neutral' : 'Hostile';
                  const cls =
                    rep >= 50
                      ? 'text-[#4ade80]'
                      : rep >= 0
                        ? 'text-[#38bdf8]'
                        : 'text-[#f87171]';
                  return (
                    <div
                      key={fid}
                      className="flex items-center justify-between px-3.5 py-2.5 bg-[#0c1d23] border border-[#1d3f49] text-sm"
                    >
                      <span className="font-bold text-[#e4f1f3]">{FACTION_LABELS[fid]}</span>
                      <span className={`font-bold ${cls}`}>
                        {status} ({rep >= 0 ? `+${rep}` : rep})
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Limbs & Equipment Modal */}
          {showInventory && !game.gameOver && (
            <div
              className="absolute inset-0 bg-black/80 flex items-center justify-center z-20 p-6"
              onClick={() => setShowInventory(false)}
            >
              <div
                className="w-[740px] max-h-[520px] bg-[#08151a] border border-[#5eead4]/80 p-5 flex flex-col gap-3"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between border-b border-[#1f444f] pb-2">
                  <span className="text-base font-bold tracking-[0.14em] text-[#5eead4]">
                    ANATOMY, LIMBS & SATCHEL &middot; Tinker Bits: {p.bits ?? 0}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowInventory(false)}
                    className="text-xs font-bold text-[#9ab7be] hover:text-white cursor-pointer"
                  >
                    [ESC] CLOSE
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-4 overflow-y-auto">
                  <div>
                    <div className="text-xs uppercase tracking-wider text-[#92b8c2] mb-2">
                      Body Parts (Click equipped to remove)
                    </div>
                    <div className="flex flex-col gap-1.5 max-h-[380px] overflow-y-auto pr-1">
                      {p.bodyParts.map((part) => (
                        <button
                          key={part.id}
                          type="button"
                          disabled={!part.equipped}
                          onClick={() =>
                            applyUpdate((prev) => performUnequipPart(prev, part.id))
                          }
                          className={`px-3 py-1.5 border text-xs flex justify-between items-center text-left ${
                            part.severed
                              ? 'bg-[#210d0f] border-[#7f1d1d] text-[#f87171]'
                              : part.equipped
                                ? 'bg-[#0e2229] hover:bg-[#16343e] border-[#26515e] cursor-pointer'
                                : 'bg-[#0a171c] border-[#19353d]'
                          }`}
                        >
                          <span className="text-[11px] uppercase text-[#9ab7be] w-36 truncate">
                            {part.label}
                          </span>
                          {part.severed ? (
                            <span className="text-xs font-bold text-[#ef4444]">
                              [SEVERED{part.regrowTurns > 0 ? ` Â· ${part.regrowTurns}t` : ''}]
                            </span>
                          ) : (
                            <span className={part.equipped ? 'text-[#fde68a] font-bold' : 'text-[#557880]'}>
                              {part.equipped ? part.equipped.name : 'â€” empty â€”'}
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs uppercase tracking-wider text-[#92b8c2] mb-2">
                      Satchel ({p.inventory.length}) â€” Click to Equip/Use
                    </div>
                    <div className="flex flex-col gap-2 max-h-[380px] overflow-y-auto pr-1">
                      {p.inventory.length === 0 ? (
                        <div className="text-xs text-[#5d828a] italic">Satchel is empty.</div>
                      ) : (
                        p.inventory.map((item) => (
                          <div
                            key={item.id}
                            className="px-3 py-2 bg-[#0c1b21] border border-[#20424c] flex flex-col gap-1.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  item.unidentified
                                    ? applyUpdate((prev) => performExamineItem(prev, item.id))
                                    : item.grenadeKind
                                      ? beginGrenadeTargeting(item.id)
                                      : applyUpdate((prev) => performUseOrEquipItem(prev, item.id))
                                }
                                className="flex-1 text-left cursor-pointer group"
                              >
                                <div className="text-xs font-bold group-hover:underline" style={{ color: item.unidentified ? '#e879f9' : item.color }}>
                                  [{item.glyph}] {item.unidentified ? `? ${item.unidentifiedName || 'Strange Artifact'}` : item.name}
                                </div>
                                <div className="text-[11px] text-[#8cb0b8]">
                                  {item.unidentified
                                    ? 'Unidentified artifact ? click to Examine'
                                    : item.description}
                                </div>
                                {renderGearComparison(item, p)}
                              </button>
                              <div className="flex items-center gap-1 shrink-0">
                                {item.unidentified ? (
                                  <button
                                    type="button"
                                    onClick={() => applyUpdate((prev) => performExamineItem(prev, item.id))}
                                    className="px-2 py-1 bg-[#29153b] hover:bg-[#3e2059] border border-[#c084fc] text-[10px] font-bold uppercase text-[#f3e8ff] cursor-pointer"
                                  >
                                    Examine
                                  </button>
                                ) : (
                                  (item.kind === 'weapon' || item.kind === 'armor' || item.kind === 'consumable' || Boolean(item.recoilerKind)) && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        item.grenadeKind
                                          ? beginGrenadeTargeting(item.id)
                                          : applyUpdate((prev) => performUseOrEquipItem(prev, item.id))
                                      }
                                      className="px-2 py-1 bg-[#0e2a24] hover:bg-[#164238] border border-[#4ade80] text-[10px] font-bold uppercase text-[#bbf7d0] cursor-pointer"
                                    >
                                      {item.recoilerKind ? 'Warp' : item.kind === 'consumable' ? (item.grenadeKind ? 'Aim' : 'Use') : 'Equip'}
                                    </button>
                                  )
                                )}
                                {(item.kind === 'weapon' || item.kind === 'armor') && (
                                  <button
                                    type="button"
                                    onClick={() => applyUpdate((prev) => performDisassembleItem(prev, item.id))}
                                    title="Scrap into Tinker Bits"
                                    className="px-1.5 py-1 bg-[#1e1528] hover:bg-[#312142] border border-[#7e22ce] text-[10px] font-bold uppercase text-[#d8b4fe] cursor-pointer"
                                  >
                                    Scrap
                                  </button>
                                )}
                              </div>
                            </div>
                            {item.kind === 'weapon' && !item.unidentified && !item.mod && (
                              <div className="flex items-center gap-1 pt-1 border-t border-[#16313a]">
                                <span className="text-[10px] text-[#7fa4ad] mr-1">Mod (3b):</span>
                                {(['sharp', 'flaming', 'freezing', 'masterwork'] as const).map((m) => (
                                  <button
                                    key={m}
                                    type="button"
                                    disabled={(p.bits ?? 0) < 3}
                                    onClick={() => applyUpdate((prev) => performModItem(prev, item.id, m))}
                                    className={`px-1.5 py-0.5 text-[10px] uppercase border ${
                                      (p.bits ?? 0) >= 3
                                        ? 'bg-[#0b2028] hover:bg-[#153a47] border-[#38bdf8]/70 text-[#bae6fd] cursor-pointer'
                                        : 'bg-[#071216] border-[#18333b] text-[#4b6a72] cursor-not-allowed'
                                    }`}
                                  >
                                    {m === 'masterwork' ? 'MW' : m}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>

                {/* Tinker Bench Fabrication Strip */}
                <div className="border-t border-[#1f444f] pt-2.5 mt-1 shrink-0">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#c084fc]">
                      TINKER BENCH &middot; FABRICATE FROM BITS
                    </span>
                    <span className="text-[10px] text-[#9ec2cb]">
                      Scrap spare weapons/armor above for Bits ({p.bits ?? 0} avail)
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {TINKER_RECIPES.map((rec) => {
                      const canMake = (p.bits ?? 0) >= rec.bitsCost;
                      return (
                        <button
                          key={rec.id}
                          type="button"
                          disabled={!canMake}
                          title={rec.summary}
                          onClick={() => applyUpdate((prev) => performCraftTinkerItem(prev, rec.id))}
                          className={`px-2 py-1.5 border text-left transition-colors ${
                            canMake
                              ? 'bg-[#171126] hover:bg-[#251a3d] border-[#a855f7] text-[#e9d5ff] cursor-pointer'
                              : 'bg-[#081317] border-[#1a343c] text-[#4d6e75] cursor-not-allowed'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[10px] font-bold">
                            <span className="truncate">{rec.name}</span>
                            <span className="text-[#fde047] ml-1 shrink-0">{rec.bitsCost}b</span>
                          </div>
                          <div className="text-[9px] text-[#92b8c2] truncate">{rec.summary}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT QUD SIDEBAR (330px: Zone Title + Minimap + Nearby Objects + Message Log) */}
        <div className="w-[330px] shrink-0 h-full bg-[#081519] flex flex-col min-h-0">
          {/* Zone Banner */}
          <div className="px-3 py-1.5 bg-[#0e2228] border-b border-[#244e59] text-xs text-[#5eead4] font-bold truncate">
            {game.viewMode === 'overworld' ? 'Overworld Salt Wastes (40Ã—25)' : game.zoneName}
          </div>

          {/* Live Zone Minimap */}
          <div className="px-3 py-2 border-b border-[#1c3d47] bg-[#050d10] flex items-center justify-center shrink-0">
            <canvas
              ref={minimapRef}
              className="w-[240px] h-[112px] border border-[#1d3e47] block"
              style={{ imageRendering: 'pixelated' }}
            />
          </div>

          {/* Nearby Objects Radar */}
          <div className="px-3 py-2 border-b border-[#1c3d47] bg-[#0a191e] shrink-0">
            <div className="text-[11px] uppercase tracking-[0.14em] text-[#7fa4ad] font-bold mb-1">
              Nearby objects ({nearbyObjects.length})
            </div>
            <div className="max-h-[86px] overflow-y-auto space-y-0.5 text-xs">
              {nearbyObjects.length === 0 ? (
                <div className="text-[#5a7f87] italic">Nothing notable in sight.</div>
              ) : (
                nearbyObjects.slice(0, 8).map((obj) => (
                  <div key={obj.key} className="flex items-center gap-1.5 truncate">
                    <span style={{ color: obj.color }} className="font-bold w-3.5 text-center">
                      {obj.glyph}
                    </span>
                    <span className="text-[#5eead4] w-3.5 text-center">{obj.arrow}</span>
                    <span className="text-[#e4f1f3] truncate">{obj.label}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Message Log */}
          <div className="flex-1 flex flex-col min-h-0 px-3 py-2">
            <div className="text-[11px] uppercase tracking-[0.14em] text-[#7fa4ad] font-bold mb-1 shrink-0">
              Message log
            </div>
            <div
              ref={logContainerRef}
              className="flex-1 overflow-y-auto pr-1 space-y-1.5 text-xs leading-snug"
            >
              {game.logs.map((entry) => (
                <div key={entry.id} className={LOG_TONE_CLASS[entry.tone]}>
                  <span className="text-[#4a7c87] mr-1.5">::</span>
                  {entry.text}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* =====================================================================
          BOTTOM QUD ABILITY & EFFECT DOCK (82px TOTAL)
         ===================================================================== */}
      <div className="shrink-0 bg-[#0a181d] border-t border-[#244e59] flex flex-col">
        {/* Inspection + Weapon Status Strip (26px) */}
        <div className="h-[26px] px-3 border-b border-[#16333b] flex items-center justify-between gap-4 text-xs">
          <div className="flex-1 min-w-0 truncate text-[#e4f1f3]" title={inspectedText}>
            <span className="text-[#7fa4ad] mr-1.5 font-bold">
              {game.viewMode === 'overworld'
                ? 'MAP:'
                : targetingAbility
                  ? 'TARGET:'
                  : lookCursor
                    ? 'LOOK:'
                    : 'HERE:'}
            </span>
            {inspectedText}
          </div>
          <div className="shrink-0 flex items-center gap-1.5 text-[#a3c6cf]">
            <Swords className="w-3.5 h-3.5 text-[#fde68a]" />
            <strong className="text-[#fde68a]">{weapon.name}</strong> Â· PV{' '}
            <strong className="text-[#5eead4]">{weapon.pv}</strong> Â· {weapon.diceCount}d
            {weapon.diceSides}
          </div>
        </div>

        {/* Bottom Dock: Active Effects (Left) + Ability Cards (56px) */}
        <div className="h-[56px] px-3 py-1.5 flex items-center gap-2.5 overflow-hidden">
          <div className="w-[245px] shrink-0 h-full bg-[#071216] border border-[#1d3f49] px-2.5 py-1 flex flex-col justify-center overflow-hidden">
            <div className="text-[10px] uppercase tracking-[0.14em] text-[#7fa4ad] font-bold">
              Active Effects
            </div>
            <div className="flex items-center gap-1.5 truncate text-xs mt-0.5">
              {game.isLost && (
                <span className="px-1.5 bg-[#3b1c0e] border border-[#f59e0b] text-[#fde68a] font-bold">
                  LOST ({game.lostTurns}t)
                </span>
              )}
              {(p.burnTurns ?? 0) > 0 && (
                <span className="px-1.5 bg-[#3b150c] border border-[#fb923c] text-[#fed7aa] font-bold">
                  BURN {p.burnTurns}t
                </span>
              )}
              {(p.freezeTurns ?? 0) > 0 && (
                <span className="px-1.5 bg-[#0c2c38] border border-[#67e8f9] text-[#cffafe] font-bold">
                  FROZEN {p.freezeTurns}t
                </span>
              )}
              {(p.poisonTurns ?? 0) > 0 && (
                <span className="px-1.5 bg-[#1b2e0f] border border-[#a3e635] text-[#d9f99d] font-bold">
                  POISON {p.poisonTurns}t
                </span>
              )}
              {p.glotrot && (
                <span className="px-1.5 bg-[#331026] border border-[#f472b6] text-[#fbcfe8] font-bold">
                  GLOTROT
                </span>
              )}
              {p.glowcrust && (
                <span className="px-1.5 bg-[#1f1638] border border-[#c084fc] text-[#e9d5ff] font-bold">
                  GLOWCRUST
                </span>
              )}
              {p.bleedTurns > 0 && (
                <span className="px-1.5 bg-[#3b1215] border border-[#ef4444] text-[#fca5a5] font-bold">
                  BLEED {p.bleedTurns}t
                </span>
              )}
              {severedParts.length > 0 && (
                <span className="px-1.5 bg-[#2e1014] border border-[#f87171] text-[#fecaca]">
                  LIMB -{severedParts.length}
                </span>
              )}
              {p.sprintTurns > 0 && (
                <span className="px-1.5 bg-[#0f2f36] border border-[#5eead4] text-[#99f6e4] font-bold">
                  SPRINT {p.sprintTurns}t
                </span>
              )}
              {p.salveTurns > 0 && (
                <span className="px-1.5 bg-[#0f2e1c] border border-[#4ade80] text-[#bbf7d0] font-bold">
                  SALVE {p.salveTurns}t
                </span>
              )}
              {p.shadeTurns > 0 && (
                <span className="px-1.5 bg-[#201638] border border-[#a78bfa] text-[#ddd6fe] font-bold">
                  PHASE {p.shadeTurns}t
                </span>
              )}
              {!game.isLost && p.bleedTurns === 0 && (p.burnTurns ?? 0) === 0 && (p.freezeTurns ?? 0) === 0 && (p.poisonTurns ?? 0) === 0 && !p.glotrot && !p.glowcrust && severedParts.length === 0 && p.sprintTurns === 0 && p.salveTurns === 0 && p.shadeTurns === 0 && (
                <span className="text-[#b7d0d6] truncate">
                  {passiveBadges.length > 0 ? passiveBadges.join(' Â· ') : 'Healthy'}
                </span>
              )}
            </div>
          </div>

          <div className="flex-1 min-w-0 h-full flex items-center gap-2 overflow-hidden">
            {p.abilities.map((ab, idx) => {
              const def = MUTATION_DEFS[ab.id];
              const ready = ab.cooldownLeft === 0 && (ab.maxCharges === 0 || ab.charges > 0);
              const isActive = targetingAbility === ab.id;
              return (
                <button
                  key={ab.id}
                  type="button"
                  disabled={!ready}
                  onClick={() => beginTargeting(ab.id)}
                  className={`h-full min-w-[185px] px-2.5 border flex items-center gap-2.5 text-left transition-colors ${
                    isActive
                      ? 'bg-[#1c2b3a] border-[#d8b4fe] text-white'
                      : ready
                        ? 'bg-[#0e2228] hover:bg-[#163640] border-[#2d6270] text-[#e4f1f3] cursor-pointer'
                        : 'bg-[#081418] border-[#18333b] text-[#4d6e75] cursor-not-allowed'
                  }`}
                >
                  {renderAbilityIcon(ab.id)}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="truncate">{def.name}</span>
                      <span className="text-[10px] px-1 bg-[#071216] border border-[#2a5660] text-[#fde047] ml-1.5">
                        {idx + 1}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#92b8c2]">
                      {ab.cooldownLeft > 0
                        ? `Cooldown: ${ab.cooldownLeft}t`
                        : ab.maxCharges > 0
                          ? `Charges: ${ab.charges}/${ab.maxCharges}`
                          : 'Ready'}
                    </div>
                  </div>
                </button>
              );
            })}

            <button
              type="button"
              disabled={!getPlayerMissileWeapon(p) || getActorAmmoCount(p, getMissileAmmoKind(getPlayerMissileWeapon(p))) <= 0}
              onClick={beginMissileTargeting}
              className={`h-full min-w-[155px] px-2.5 border flex items-center gap-2 text-left transition-colors ${
                targetingMissile
                  ? 'bg-[#36161a] border-[#f87171] text-white'
                  : getPlayerMissileWeapon(p) && p.ammo > 0
                    ? 'bg-[#0e2228] hover:bg-[#173640] border-[#2d6270] text-[#e4f1f3] cursor-pointer'
                    : 'bg-[#081418] border-[#18333b] text-[#4d6e75] cursor-not-allowed'
              }`}
            >
              <Crosshair className="w-4 h-4 text-[#f87171] shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="truncate">{getPlayerMissileWeapon(p)?.name || 'No Missile'}</span>
                  <span className="text-[10px] px-1 bg-[#071216] border border-[#2a5660] text-[#f87171] ml-1.5">
                    X
                  </span>
                </div>
                <div className="text-[11px] text-[#92b8c2]">
                  {(() => {
                    const mw = getPlayerMissileWeapon(p);
                    const ak = getMissileAmmoKind(mw);
                    return `${AMMO_LABELS[ak]}: ${getActorAmmoCount(p, ak)}`;
                  })()}
                </div>
              </div>
            </button>

            {p.skills?.includes('long_blade_stance') && (
              <button
                type="button"
                onClick={() => applyUpdate((prev) => performCycleStance(prev))}
                title="Cycle Long Blade Stance (V)"
                className="h-full min-w-[138px] px-2.5 border bg-[#131d2b] hover:bg-[#1c2b40] border-[#60a5fa] text-[#dbeafe] flex items-center gap-2 text-left cursor-pointer transition-colors"
              >
                <Swords className="w-4 h-4 text-[#93c5fd] shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="uppercase">{p.stance ?? 'dueling'}</span>
                    <span className="text-[10px] px-1 bg-[#071216] border border-[#2a5660] text-[#93c5fd] ml-1.5">
                      V
                    </span>
                  </div>
                  <div className="text-[10px] text-[#93c5fd]">
                    {(p.stance ?? 'dueling') === 'defensive'
                      ? '+1 AV / +2 DV'
                      : (p.stance ?? 'dueling') === 'dueling'
                        ? '+2 Hit / +1 PV'
                        : '+2 PV / +2 DMG'}
                  </div>
                </div>
              </button>
            )}

            <button
              type="button"
              disabled={p.sprintCooldown > 0 && p.sprintTurns === 0}
              onClick={() => applyUpdate((prev) => performToggleSprint(prev))}
              className={`h-full min-w-[132px] px-2.5 border flex items-center gap-2 text-left transition-colors ${
                p.sprintTurns > 0
                  ? 'bg-[#12383e] border-[#5eead4] text-[#ccfbf1]'
                  : p.sprintCooldown === 0
                    ? 'bg-[#0e2228] hover:bg-[#173640] border-[#2d6270] text-[#e4f1f3] cursor-pointer'
                    : 'bg-[#081418] border-[#18333b] text-[#4d6e75] cursor-not-allowed'
              }`}
            >
              <FastForward className="w-4 h-4 text-[#5eead4] shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span>Sprint</span>
                  <span className="text-[10px] px-1 bg-[#071216] border border-[#2a5660] text-[#5eead4] ml-1.5">
                    P
                  </span>
                </div>
                <div className="text-[11px] text-[#92b8c2]">
                  {p.sprintTurns > 0 ? `On (${p.sprintTurns}t)` : p.sprintCooldown > 0 ? `CD ${p.sprintCooldown}t` : 'Ready'}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => applyUpdate((prev) => performWait(prev))}
              className="h-full min-w-[130px] px-2.5 bg-[#0c1d22] hover:bg-[#15313a] border border-[#224752] flex items-center gap-2 text-left cursor-pointer"
            >
              <Hourglass className="w-4 h-4 text-[#9ab7be] shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between text-xs font-bold text-[#e4f1f3]">
                  <span>Wait</span>
                  <span className="text-[10px] px-1 bg-[#071216] border border-[#2a5660] text-[#9ab7be]">
                    SPC
                  </span>
                </div>
                <div className="text-[11px] text-[#7fa4ad]">Pass 1 turn</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => applyUpdate((prev) => performPickup(prev))}
              className="h-full min-w-[140px] px-2.5 bg-[#0c1d22] hover:bg-[#15313a] border border-[#224752] flex items-center gap-2 text-left cursor-pointer"
            >
              <Hand className="w-4 h-4 text-[#4ade80] shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between text-xs font-bold text-[#4ade80]">
                  <span>Get / Scoop</span>
                  <span className="text-[10px] px-1 bg-[#071216] border border-[#2a5660] text-[#4ade80]">
                    G
                  </span>
                </div>
                <div className="text-[11px] text-[#7fa4ad]">Loot or water</div>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CavernsOfTobScreen;
