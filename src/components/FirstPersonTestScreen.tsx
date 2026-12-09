import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import {
  EVENT_CARD_POOL,
  RARE_CARD_POOL,
  SIGIL_MAPPING,
  getCardArtUrl,
  getCardDisplayName,
  getCardTribeLabel,
} from '../data/gameData';
import type { CardDef } from '../data/gameData';
import { ChiptuneAudio, playSound } from '../audio/ChiptuneAudio';
import {
  getMegastructureSector,
  getMegaCombatTestRange,
  getMegaNachtTestMap,
  NACHT_BARRIER_DEFS,
  getPostBossDungeon,
  generateProceduralDungeon,
  isSolidDungeonTile,
  type DungeonBiome,
  type DungeonInscription,
  type DungeonLayout,
  type DungeonMode,
  type DungeonSceneryProp,
  type DungeonShrine,
  type MegaBulkhead,
  type MegaDirectionalLoop,
  type MegaPortalSwap,
  type MegaShiftZone,
  type MegaStyle,
  type MegaTerminal,
  type MegaTurnBackZone,
} from '../data/dungeonLayouts';
import {
  readMegaStoryState,
  writeMegaStoryState,
  clearMegaRelaysState,
  resetMegaStoryState,
  type MegaStoryState,
} from '../utils/megastructureLock';
import { MEGASTRUCTURE_NON_EUCLIDEAN_TRACKER } from '../data/megastructureTracker';
import type { ActBossType } from '../data/mapGenerator';
import { isPerfOverlayEnabled } from '../utils/perfOverlay';
import {
  computeSolidScenerySet,
  createFpsRendererState,
  renderDungeonFrame,
  fpsPerfProbe,
  type FpsCameraState,
  type FpsRendererState,
  type FpsStalkerState,
  FpsMegaEnemy,
  FpsMegaProjectile,
  FpsMegaWeaponState,
} from '../utils/fpsRenderer';
import {
  applyPortalX,
  applyPortalY,
  computePortalTransform,
  resolveExitPlane,
  rotateVecX,
  rotateVecY,
  testSegmentPlaneCrossing,
} from '../utils/portalMath';
import { RitualReliquaryShell } from './BattleFlankUI';

export interface FirstPersonTestScreenProps {
  onExit: (outcome?: 'RETURN' | 'NEXT_ACT' | 'ENTER_MEGASTRUCTURE') => void;
  mode?: DungeonMode;
  bossKey?: ActBossType;
  seedKey?: string;
  act?: number;
  masterDeck?: CardDef[];
  onSwapDeckCard?: (deckIndex: number, offeredCard: CardDef) => void;
  onGrantStartingBones?: (amount: number) => void;
  onBestowRandomSigil?: (deckIndex: number, sigil: string) => void;
  liteMode?: boolean;
  isPaused?: boolean;
  megaDebugEnabled?: boolean;
  stalkerEnabled?: boolean;
  initialMegaDepth?: number;
  initialCombatRange?: boolean;
  onMegaDepthChange?: (depth: number) => void;
}

export function hasZealotMegastructureTriad(deck?: CardDef[] | null): boolean {
  if (!deck || deck.length === 0) return false;
  let hasRedColossus = false;
  let hasKraken = false;
  let hasTadpole = false;
  for (const card of deck) {
    const raw = (card?.name || '').trim().toLowerCase();
    const disp = getCardDisplayName(card?.name || '').trim().toLowerCase();
    if (raw === 'red colossus' || disp === 'red colossus') hasRedColossus = true;
    if (raw === 'kraken' || disp === 'kraken') hasKraken = true;
    if (raw === 'tadpole' || disp === 'tadpole' || disp === 'polliwog') hasTadpole = true;
  }
  return hasRedColossus && hasKraken && hasTadpole;
}

const DIR_VECTORS = [
  { dx: 0, dy: -1, angle: -Math.PI / 2, label: 'N' },
  { dx: 1, dy: 0, angle: 0, label: 'E' },
  { dx: 0, dy: 1, angle: Math.PI / 2, label: 'S' },
  { dx: -1, dy: 0, angle: Math.PI, label: 'W' },
] as const;

interface DungeonEntity {
  id: string;
  x: number;
  y: number;
  card: CardDef;
  featured?: boolean;
}

interface BiomeVisualConfig {
  id: string;
  label: string;
  biome: DungeonBiome;
  isBossSanctum: boolean;
  wallHeightScale: number;
  openSky: boolean;
  wrapAround?: boolean;
  megastructure?: boolean;
  megaStyle?: MegaStyle;
  megaFogDensity?: number;
  baseAmbientOverride?: number;
  voidColor: string;
  wallRgb: [number, number, number];
  sideRgb: [number, number, number];
  trimHex: string;
  floorTop: string;
  floorBottom: string;
  ceilTop: string;
  ceilBottom: string;
  accentHex: string;
  accentSoft: string;
  portalCore: string;
  portalStroke: string;
  portalGlowRgb: string;
  flameRgb: string;
}

const BIOME_CONFIGS: Record<Exclude<DungeonBiome, 'SANCTUM'>, BiomeVisualConfig> = {
  CRYPT: {
    id: 'biome-crypt',
    label: 'ACT I · BURIAL CRYPT',
    biome: 'CRYPT',
    isBossSanctum: false,
    wallHeightScale: 1.3,
    openSky: false,
    voidColor: '#09090b',
    wallRgb: [192, 196, 204],
    sideRgb: [144, 148, 156],
    trimHex: '#d4d4d8',
    floorTop: '#16171a',
    floorBottom: '#42454c',
    ceilTop: '#2d3036',
    ceilBottom: '#121316',
    accentHex: '#e4e4e7',
    accentSoft: '#71717a',
    portalCore: 'rgba(228, 228, 231, 0.62)',
    portalStroke: '#e4e4e7',
    portalGlowRgb: '212, 212, 216',
    flameRgb: '244, 215, 139',
  },
  FOREST: {
    id: 'biome-forest',
    label: 'ACT II · DARK WOODLAND THICKET',
    biome: 'FOREST',
    isBossSanctum: false,
    wallHeightScale: 2.0,
    openSky: false,
    voidColor: '#040a07',
    wallRgb: [96, 132, 108],
    sideRgb: [68, 98, 78],
    trimHex: '#6ee7b7',
    floorTop: '#0b1610',
    floorBottom: '#263b2d',
    ceilTop: '#132419',
    ceilBottom: '#08110c',
    accentHex: '#6ee7b7',
    accentSoft: '#2f6f58',
    portalCore: 'rgba(167, 243, 208, 0.62)',
    portalStroke: '#34d399',
    portalGlowRgb: '52, 211, 153',
    flameRgb: '110, 231, 183',
  },
  CEMETERY: {
    id: 'biome-cemetery',
    label: 'ACT III · LOW-WALLED CEMETERY',
    biome: 'CEMETERY',
    isBossSanctum: false,
    wallHeightScale: 0.55,
    openSky: true,
    voidColor: '#07090f',
    wallRgb: [148, 158, 174],
    sideRgb: [110, 120, 136],
    trimHex: '#cbd5e1',
    floorTop: '#121722',
    floorBottom: '#2e3849',
    ceilTop: '#070b14',
    ceilBottom: '#1a2438',
    accentHex: '#e2e8f0',
    accentSoft: '#64748b',
    portalCore: 'rgba(226, 232, 240, 0.68)',
    portalStroke: '#cbd5e1',
    portalGlowRgb: '148, 163, 184',
    flameRgb: '186, 230, 253',
  },
  FLESH: {
    id: 'biome-flesh',
    label: 'ACT IV · VISCERAL OTHERWORLD',
    biome: 'FLESH',
    isBossSanctum: false,
    wallHeightScale: 1.3,
    openSky: false,
    voidColor: '#0d0304',
    wallRgb: [182, 74, 84],
    sideRgb: [134, 48, 56],
    trimHex: '#fda4af',
    floorTop: '#1c0709',
    floorBottom: '#4a181e',
    ceilTop: '#330d12',
    ceilBottom: '#140507',
    accentHex: '#fda4af',
    accentSoft: '#9f1239',
    portalCore: 'rgba(254, 205, 211, 0.68)',
    portalStroke: '#fb7185',
    portalGlowRgb: '244, 63, 94',
    flameRgb: '251, 113, 133',
  },
};

const BOSS_SANCTUM_CONFIGS: Record<'The Weaver' | 'Zealot' | 'The Begotten', BiomeVisualConfig> = {
  'The Weaver': {
    id: 'sanctum-weaver',
    label: 'SANCTUM RELIQUARY · THE WEAVER',
    biome: 'SANCTUM',
    isBossSanctum: true,
    wallHeightScale: 1.45,
    openSky: false,
    voidColor: '#0b0804',
    wallRgb: [206, 180, 132],
    sideRgb: [160, 136, 94],
    trimHex: '#f4d58d',
    floorTop: '#17120a',
    floorBottom: '#473b26',
    ceilTop: '#332919',
    ceilBottom: '#130e08',
    accentHex: '#f4d58d',
    accentSoft: '#9c7838',
    portalCore: 'rgba(254, 243, 199, 0.72)',
    portalStroke: '#f59e0b',
    portalGlowRgb: '245, 185, 66',
    flameRgb: '252, 211, 77',
  },
  Zealot: {
    id: 'sanctum-zealot',
    label: 'SANCTUM RELIQUARY · THE ZEALOT',
    biome: 'SANCTUM',
    isBossSanctum: true,
    wallHeightScale: 1.45,
    openSky: false,
    voidColor: '#0c0405',
    wallRgb: [200, 138, 144],
    sideRgb: [154, 102, 108],
    trimHex: '#fca5a5',
    floorTop: '#180a0c',
    floorBottom: '#472629',
    ceilTop: '#331a1c',
    ceilBottom: '#130809',
    accentHex: '#fca5a5',
    accentSoft: '#991b1b',
    portalCore: 'rgba(254, 226, 226, 0.72)',
    portalStroke: '#ef4444',
    portalGlowRgb: '239, 68, 68',
    flameRgb: '248, 113, 113',
  },
  'The Begotten': {
    id: 'sanctum-begotten',
    label: 'SANCTUM RELIQUARY · THE BEGOTTEN',
    biome: 'SANCTUM',
    isBossSanctum: true,
    wallHeightScale: 1.45,
    openSky: false,
    voidColor: '#040b08',
    wallRgb: [138, 198, 172],
    sideRgb: [100, 152, 130],
    trimHex: '#6ee7b7',
    floorTop: '#0a1812',
    floorBottom: '#264538',
    ceilTop: '#1a3027',
    ceilBottom: '#08120e',
    accentHex: '#6ee7b7',
    accentSoft: '#065f46',
    portalCore: 'rgba(209, 250, 229, 0.72)',
    portalStroke: '#10b981',
    portalGlowRgb: '16, 185, 129',
    flameRgb: '52, 211, 153',
  },
};

const MEGASTRUCTURE_CONFIG: BiomeVisualConfig = {
  id: 'biome-megastructure-00',
  label: 'SECTOR 00 // FOUNDATION SUMP',
  biome: 'CRYPT',
  isBossSanctum: false,
  wallHeightScale: 8.8,
  openSky: true,
  wrapAround: true,
  megastructure: true,
  megaStyle: 'SUMP',
  voidColor: '#171c22',
  wallRgb: [112, 119, 128],
  sideRgb: [74, 81, 90],
  trimHex: '#64707d',
  floorTop: '#14191f',
  floorBottom: '#2e353f',
  ceilTop: '#06080b',
  ceilBottom: '#232a33',
  accentHex: '#cbd5e1',
  accentSoft: '#475569',
  portalCore: 'rgba(186, 208, 232, 0.55)',
  portalStroke: '#94a3b8',
  portalGlowRgb: '148, 176, 206',
  flameRgb: '146, 174, 204',
};

const GV_SECTOR_COMMS: Record<number, string> = {
  0: 'GV // "You actually made it down here. Keep moving — the sump sensors are blind."',
  1: 'GV // "Trench struts are groaning. Follow the conduits, do not look up at the gantries."',
  2: 'GV // "[STATIC] ...calibration gallery... find the uplink terminal in the scaled core..."',
  3: 'GV // "Three manual relays are holding Bulkhead 03-B. Trip them all. Stay ahead of the Surveyor."',
  4: 'GV // "Archive thermal drift within tolerance. Proceed to the next bulkhead."',
  5: 'GV // "Heliopause transit complete. Signal integrity nominal. Continue descent."',
};

function buildMegaPropLogTerminal(
  prop: { x: number; y: number; kind: string },
  depth: number
): MegaTerminal {
  const id = `prop-log-s${depth}-${prop.kind.toLowerCase()}-${prop.x}-${prop.y}`;
  if (prop.kind === 'OBS_BOOTH') {
    return {
      id,
      x: prop.x,
      y: prop.y,
      label: `OBS BOOTH // S0${depth}-${prop.x}${prop.y}`,
      header: `OBSERVATION BOOTH TELEMETRY // SECTOR 0${depth}`,
      kind: 'LOG',
      entries: [
        {
          stamp: `LOG // HELIOPAUSE-0${depth}`,
          lines: [
            'GLASS COMPOSITE: LEADED BOROSILICATE (PITTED BY COSMIC FLUX).',
            'EXTERNAL ARRAY: KUIPER BELT DRIFT COMPENSATOR OFFLINE.',
            'OPERATOR NOTE: THE MONITOR STILL SHOWS EARTH. IT HAS NOT BLINKED IN 4,000 CYCLES.',
          ],
        },
      ],
    };
  }
  if (prop.kind === 'SIGNAL_PYLON') {
    return {
      id,
      x: prop.x,
      y: prop.y,
      label: `SIGNAL PYLON // S0${depth}-${prop.x}${prop.y}`,
      header: `VENUTIAN CARRIER PYLON // SECTOR 0${depth}`,
      kind: 'LOG',
      entries: [
        {
          stamp: `CARRIER // 1420.4 MHz`,
          lines: [
            'PACKET ORIGIN: OUTER SYSTEM RELAY -> TERRAN CONSUMER NETWORK.',
            'PAYLOAD: COMPRESSED NEURAL WEIGHTS DISGUISED AS ROUTING NOISE.',
            'DIAGNOSTIC: HANDSHAKE PROTOCOL "GV" ACTIVE ON SUB-BAND 9.',
          ],
        },
      ],
    };
  }
  return {
    id,
    x: prop.x,
    y: prop.y,
    label: `CARD MONUMENT // S0${depth}-${prop.x}${prop.y}`,
    header: `CONTAINMENT EFFIGY // SECTOR 0${depth}`,
    kind: 'LOG',
    entries: [
      {
        stamp: `ARCHIVE // WOVEN FACADE`,
        lines: [
          'SURFACE CARVING MATCHES THE ZEALOT TABLETOP SCHEMA.',
          'INTERNAL CORE: SOLID SILICON WAFER ETCHED WITH PROTO-HUMANOID SCANS.',
          'NOTE: THE GAME WAS NEVER A RITUAL. IT WAS A COMPRESSION FORMAT.',
        ],
      },
    ],
  };
}

function resolveBiomeConfig(layout: DungeonLayout, bossKey?: ActBossType): BiomeVisualConfig {
  if (layout.megastructure) {
    if (layout.id === 'mega-combat-test-range') {
      return {
        ...MEGASTRUCTURE_CONFIG,
        id: 'biome-mega-test-range',
        label: 'DEV // COMBAT TEST RANGE',
        megaStyle: 'GALLERY',
        wallHeightScale: 6.4,
        megaFogDensity: 0.025,
        baseAmbientOverride: 0.62,
        ceilTop: '#16202c',
        ceilBottom: '#3c4c60',
      };
    }
    if (layout.id === 'mega-nacht-test') {
      return {
        ...MEGASTRUCTURE_CONFIG,
        id: 'biome-mega-nacht-test',
        label: 'DEV // NACHT BUNKER',
        megaStyle: 'SUMP',
        wallHeightScale: 3.4,
        megaFogDensity: 0.052,
        baseAmbientOverride: 0.44,
        ceilTop: '#0b0f14',
        ceilBottom: '#1e2733',
      };
    }
    const depth = layout.megaDepth ?? 0;
    if (depth === 1) {
      return {
        ...MEGASTRUCTURE_CONFIG,
        id: 'biome-megastructure-01',
        label: 'SECTOR 01 // LOAD-BEARING TRENCH',
        megaStyle: layout.megaStyle ?? 'TRENCH',
        wallHeightScale: 9.6,
        megaFogDensity: 0.125,
        ceilTop: '#05070a',
        ceilBottom: '#1c222b',
      };
    }
    if (depth === 2) {
      return {
        ...MEGASTRUCTURE_CONFIG,
        id: 'biome-megastructure-02',
        label: 'SECTOR 02 // CALIBRATION GALLERY',
        megaStyle: layout.megaStyle ?? 'GALLERY',
        wallHeightScale: 9.6,
        megaFogDensity: 0.108,
        ceilTop: '#07090d',
        ceilBottom: '#202630',
      };
    }
    if (depth === 3) {
      return {
        ...MEGASTRUCTURE_CONFIG,
        id: 'biome-megastructure-03',
        label: 'SECTOR 03 // RECURSION CONDUIT',
        megaStyle: layout.megaStyle ?? 'LABYRINTH',
        wallHeightScale: 10.5,
        megaFogDensity: 0.118,
        ceilTop: '#06080c',
        ceilBottom: '#1e242e',
      };
    }
    if (depth === 4) {
      return {
        ...MEGASTRUCTURE_CONFIG,
        id: 'biome-megastructure-04',
        label: 'SECTOR 04 // HELIX SHAFT',
        megaStyle: layout.megaStyle ?? 'HELIX',
        wallHeightScale: 12.0,
        megaFogDensity: 0.115,
        ceilTop: '#04060a',
        ceilBottom: '#19202a',
      };
    }
    if (depth >= 5) {
      return {
        ...MEGASTRUCTURE_CONFIG,
        id: 'biome-megastructure-05',
        label: 'SECTOR 05 // COUNTERWEIGHT ABYSS',
        megaStyle: layout.megaStyle ?? 'ABYSS',
        wallHeightScale: 11.6,
        megaFogDensity: 0.145,
        ceilTop: '#050508',
        ceilBottom: '#1d1c24',
      };
    }
    return {
      ...MEGASTRUCTURE_CONFIG,
      megaStyle: layout.megaStyle ?? 'SUMP',
      megaFogDensity: 0.105,
    };
  }
  if (layout.mode === 'POST_BOSS' || layout.biome === 'SANCTUM') {
    const key = bossKey || layout.bossKey;
    if (key === 'Zealot' || key === 'The Begotten' || key === 'The Weaver') {
      return BOSS_SANCTUM_CONFIGS[key];
    }
    return BOSS_SANCTUM_CONFIGS['The Weaver'];
  }
  return BIOME_CONFIGS[layout.biome] || BIOME_CONFIGS.CRYPT;
}

function isGridWall(grid: number[][], x: number, y: number, wrapAround = false): boolean {
  const h = grid.length;
  const w = grid[0].length;
  if (wrapAround) {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return isSolidDungeonTile(grid[wy][wx]);
  }
  if (y < 0 || y >= h || x < 0 || x >= w) return true;
  return isSolidDungeonTile(grid[y][x]);
}

function buildEntitiesForLayout(layout: DungeonLayout, act = 1): DungeonEntity[] {
  if (!layout.entitySlots || layout.entitySlots.length === 0) return [];
  const standardPool = EVENT_CARD_POOL.filter((c) => c && !(c as any).isTerrain && c.name);
  const rarePool = RARE_CARD_POOL.filter((c) => c && !(c as any).isTerrain && c.name);
  const shuffledStd = [...standardPool].sort(() => Math.random() - 0.5);
  const shuffledRare = [...rarePool].sort(() => Math.random() - 0.5);
  const rareChance = act >= 4 ? 0.55 : act === 3 ? 0.35 : act === 2 ? 0.2 : 0.12;

  const pickedNames = new Set<string>();
  return layout.entitySlots.map((slot, idx) => {
    const wantRare = Boolean(slot.featured) && Math.random() < rareChance && shuffledRare.length > 0;
    const source = wantRare ? shuffledRare : shuffledStd;
    const card = source.find((c) => !pickedNames.has(c.name)) || source[idx % source.length];
    pickedNames.add(card.name);
    return {
      id: `fp-ent-${idx}-${Date.now()}`,
      x: slot.x,
      y: slot.y,
      card,
      featured: slot.featured,
    };
  });
}

function normalizeAngleDiff(target: number, current: number): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

function circleIntersectsBox(
  cx: number,
  cy: number,
  r: number,
  bx0: number,
  by0: number,
  bx1: number,
  by1: number
): boolean {
  const closestX = Math.max(bx0, Math.min(cx, bx1));
  const closestY = Math.max(by0, Math.min(cy, by1));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy < r * r;
}

const PLAYER_RADIUS = 0.24;
const WALK_SPEED = 2.95;
const SPRINT_SPEED = 4.25;
const KEY_TURN_SPEED = 2.35;
const MAX_PITCH = 0.75;

type InteractTarget =
  | { kind: 'ENTITY'; id: string; title: string; subtitle: string; verb: string; featured?: boolean; entity: DungeonEntity }
  | { kind: 'SHRINE'; id: string; title: string; subtitle: string; verb: string; shrine: DungeonShrine }
  | { kind: 'TERMINAL'; id: string; title: string; subtitle: string; verb: string; terminal: MegaTerminal }
  | { kind: 'BARRIER'; id: string; title: string; subtitle: string; verb: string; barrierIdx: number }
  | { kind: 'EXIT'; id: string; title: string; subtitle: string; verb: string; bulkhead?: MegaBulkhead };

const COMPASS_LABELS = [
  { deg: 0, label: 'N', major: true },
  { deg: 45, label: 'NE', major: false },
  { deg: 90, label: 'E', major: true },
  { deg: 135, label: 'SE', major: false },
  { deg: 180, label: 'S', major: true },
  { deg: 225, label: 'SW', major: false },
  { deg: 270, label: 'W', major: true },
  { deg: 315, label: 'NW', major: false },
];
const COMPASS_PX_PER_RAD = 148 / (Math.PI * 0.5);
const COMPASS_CYCLE_PX = 148 * 4;

const BESTOWABLE_SIGILS = Object.keys(SIGIL_MAPPING).filter(
  (s) => s !== 'Amorphous' && s !== 'Demon Spawn'
);

interface LiveGeoState {
  layerId: string;
  grid: number[][];
  floorH?: number[][];
  ceilH?: number[][];
  ceilTopH?: number[][];
  wallH?: number[][];
  scenery: DungeonSceneryProp[];
  terminals: MegaTerminal[];
  inscriptions: DungeonInscription[];
  exit: { x: number; y: number; label: string };
  bulkheads: MegaBulkhead[];
  shiftZones: MegaShiftZone[];
  shiftStates: boolean[];
  portalSwaps: MegaPortalSwap[];
  directionalLoops: MegaDirectionalLoop[];
  turnBackZones: MegaTurnBackZone[];
  wallHeightScaleOverride?: number;
  elevLabelOverride?: string;
  solidScenery: Set<string>;
}

function buildLiveGeoForLayer(baseLayout: DungeonLayout, layerId?: string): LiveGeoState {
  const targetId = layerId || baseLayout.megaLayerId || baseLayout.id;
  const variant = baseLayout.megaLayers?.[targetId];

  const srcGrid = variant ? variant.grid : baseLayout.grid;
  const srcFloorH = variant ? variant.floorH : baseLayout.floorH;
  const srcCeilH = variant ? variant.ceilH : baseLayout.ceilH;
  const srcCeilTopH = variant ? variant.ceilTopH : baseLayout.ceilTopH;
  const srcWallH = variant ? variant.wallH : baseLayout.wallH;

  const grid = srcGrid.map((r) => r.slice());
  const floorH = srcFloorH ? srcFloorH.map((r) => r.slice()) : undefined;
  const ceilH = srcCeilH ? srcCeilH.map((r) => r.slice()) : undefined;
  const ceilTopH = srcCeilTopH ? srcCeilTopH.map((r) => r.slice()) : undefined;
  const wallH = srcWallH ? srcWallH.map((r) => r.slice()) : undefined;

  const scenery = variant ? variant.scenery : baseLayout.scenery || [];
  const terminals = variant ? variant.terminals : baseLayout.terminals || [];
  const inscriptions = variant ? variant.inscriptions : baseLayout.inscriptions || [];
  const exit = variant ? variant.exit : baseLayout.exit;
  const bulkheads = (variant ? variant.bulkheads : baseLayout.bulkheads) || [];
  const shiftZones = ((variant ? variant.shiftZones : baseLayout.shiftZones) || []).map((z) => ({ ...z }));
  const portalSwaps = variant ? variant.portalSwaps || [] : baseLayout.portalSwaps || [];
  const directionalLoops = variant ? variant.directionalLoops || [] : baseLayout.directionalLoops || [];
  const turnBackZones = variant ? variant.turnBackZones || [] : baseLayout.turnBackZones || [];
  const wallHeightScaleOverride = variant?.wallHeightScaleOverride;
  const elevLabelOverride = variant?.elevLabelOverride;

  const solidScenery = computeSolidScenerySet({
    ...baseLayout,
    megaLayerId: targetId,
    grid,
    floorH,
    ceilH,
    ceilTopH,
    wallH,
    scenery,
    terminals,
    inscriptions,
    exit,
  });

  return {
    layerId: targetId,
    grid,
    floorH,
    ceilH,
    ceilTopH,
    wallH,
    scenery,
    terminals,
    inscriptions,
    exit,
    bulkheads,
    shiftZones,
    shiftStates: shiftZones.map((z) => z.active),
    portalSwaps,
    directionalLoops,
    turnBackZones,
    wallHeightScaleOverride,
    elevLabelOverride,
    solidScenery,
  };
}

export default function FirstPersonTestScreen({
  onExit,
  mode = 'SANDBOX',
  bossKey,
  seedKey,
  act = 1,
  masterDeck = [],
  onSwapDeckCard,
  onGrantStartingBones,
  onBestowRandomSigil,
  liteMode = false,
  isPaused = false,
  megaDebugEnabled = false,
  stalkerEnabled = true,
  initialMegaDepth,
  initialCombatRange = false,
  onMegaDepthChange,
}: FirstPersonTestScreenProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Default into pointer-lock look mode on entry (with first-keydown fallback for browser gesture rules)
  useEffect(() => {
    let autoLockAttempted = false;
    const tryLock = () => {
      if (document.pointerLockElement) return;
      const el = canvasRef.current;
      if (!el?.requestPointerLock) return;
      try {
        const res = el.requestPointerLock() as unknown as Promise<void> | undefined;
        if (res && typeof res.catch === 'function') res.catch(() => {});
      } catch {}
    };
    const timer = window.setTimeout(() => {
      autoLockAttempted = true;
      tryLock();
    }, 60);
    const onFirstKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Tab') return;
      if (!document.pointerLockElement) tryLock();
      if (autoLockAttempted) window.removeEventListener('keydown', onFirstKey);
    };
    window.addEventListener('keydown', onFirstKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onFirstKey);
    };
  }, []);
  const minimapCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const expandedMapCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const compassTrackRef = useRef<HTMLDivElement | null>(null);
  const compassBeaconRef = useRef<HTMLDivElement | null>(null);
  const elevReadoutRef = useRef<HTMLDivElement | null>(null);
  const spriteCacheRef = useRef(new Map<string, HTMLImageElement>());

  const [megaDepth, setMegaDepth] = useState<number>(() =>
    Math.max(0, Math.min(5, Math.floor(initialMegaDepth ?? 0)))
  );
  const [sectorResetTick, setSectorResetTick] = useState<number>(0);
  const [showDepthSelector, setShowDepthSelector] = useState<boolean>(false);
  const [combatRangeActive, setCombatRangeActive] = useState<boolean>(() => Boolean(initialCombatRange));
  const [nachtTestActive, setNachtTestActive] = useState<boolean>(false);
  const [rangeArmed, setRangeArmed] = useState<boolean>(false);
  const rangeArmedRef = useRef<boolean>(false);
  const [floorTransition, setFloorTransition] = useState<{
    phase: 'ARMING' | 'CLOSING' | 'HOLD' | 'OPENING';
    label: string;
    direction: 'ASCEND' | 'DESCEND' | 'SURFACE';
  } | null>(null);
  const [megaDebugFlags, setMegaDebugFlags] = useState<{
    showBoundaries: boolean;
    highlightStalker: boolean;
    disableEnemies: boolean;
  }>({ showBoundaries: false, highlightStalker: false, disableEnemies: false });
  const helixPassesRef = useRef<{ asc: number; desc: number }>({ asc: 0, desc: 0 });

  useEffect(() => {
    setMegaDepth(mode === 'SANDBOX' ? Math.max(0, Math.min(5, Math.floor(initialMegaDepth ?? 0))) : 0);
    const useRange = mode === 'SANDBOX' && Boolean(initialCombatRange);
    setCombatRangeActive(useRange);
    setNachtTestActive(false);
    if (useRange) {
      rangeArmedRef.current = false;
      setRangeArmed(false);
    }
  }, [mode, bossKey, seedKey, initialMegaDepth, initialCombatRange]);

  const layout = useMemo<DungeonLayout>(() => {
    if (mode === 'POST_BOSS') return getPostBossDungeon(bossKey || 'Zealot');
    if (mode === 'NODE_MAZE') return generateProceduralDungeon(seedKey || `act-${act}-maze`, act);
    if (nachtTestActive) return getMegaNachtTestMap();
    if (combatRangeActive) return getMegaCombatTestRange();
    return getMegastructureSector(megaDepth);
  }, [mode, bossKey, seedKey, act, megaDepth, combatRangeActive, nachtTestActive]);

  useEffect(() => {
    if (layout.megastructure && !combatRangeActive && !nachtTestActive && !simRef.current.exited) {
      onMegaDepthChange?.(megaDepth);
    }
  }, [layout.megastructure, combatRangeActive, nachtTestActive, megaDepth, onMegaDepthChange]);

  const theme = useMemo(() => resolveBiomeConfig(layout, bossKey), [layout, bossKey]);
  const grid = layout.grid;
  const solidScenery = useMemo(() => computeSolidScenerySet(layout), [layout]);
  const rendererStateRef = useRef<FpsRendererState | null>(null);
  const layerCacheRef = useRef<Map<string, LiveGeoState>>(new Map());
  const liveGeoRef = useRef<LiveGeoState>(buildLiveGeoForLayer(layout, layout.megaLayerId));
  const loopWindingRef = useRef<Map<string, { lastAngle: number; accum: number; triggered: boolean }>>(new Map());
  const turnBackStateRef = useRef<
    Map<string, { anchorAngle: number; walkDist: number; reversals: number; triggered: boolean }>
  >(new Map());
  const pendingSpawnRef = useRef<{
    kind: 'START' | 'ASCENT' | 'CUSTOM';
    custom?: { x: number; y: number; dir: number };
  } | null>(null);
  const jumpQueuedRef = useRef<boolean>(false);
  const touchFireHeldRef = useRef<boolean>(false);
  const zealotDoorRef = useRef<{ x: number; y: number } | null>(null);
  const hasZealotTriad = useMemo(() => hasZealotMegastructureTriad(masterDeck), [masterDeck]);
  const hasZealotTriadRef = useRef<boolean>(hasZealotTriad);
  hasZealotTriadRef.current = hasZealotTriad;
  const transitionTimersRef = useRef<number[]>([]);
  const perfOverlayRef = useRef<HTMLPreElement | null>(null);
  const perfAccumRef = useRef({
    lastRaf: 0,
    lastPaint: 0,
    frameMs: [] as number[],
    jsMs: [] as number[],
    rayMs: [] as number[],
    putMs: [] as number[],
    drawMs: [] as number[],
    overlayMs: [] as number[],
    automapMs: [] as number[],
  });
  const stalkerEnabledRef = useRef(stalkerEnabled);
  stalkerEnabledRef.current = stalkerEnabled;
  const megaDebugEnabledRef = useRef(megaDebugEnabled);
  megaDebugEnabledRef.current = megaDebugEnabled || combatRangeActive || nachtTestActive;
  const megaDebugFlagsRef = useRef(megaDebugFlags);
  megaDebugFlagsRef.current = megaDebugFlags;
  const layoutRef = useRef(layout);
  layoutRef.current = layout;
  const floorTransitionPhaseRef = useRef<string | null>(null);
  floorTransitionPhaseRef.current = floorTransition?.phase ?? null;

  useEffect(() => {
    if (!megaDebugEnabled && !combatRangeActive && !nachtTestActive) {
      const reset = { showBoundaries: false, highlightStalker: false, disableEnemies: false };
      megaDebugFlagsRef.current = reset;
      setMegaDebugFlags(reset);
      setShowDepthSelector(false);
    }
  }, [megaDebugEnabled, combatRangeActive, nachtTestActive]);

  useEffect(() => {
    if (!megaDebugEnabled && !combatRangeActive && !nachtTestActive) {
      if ((window as any).__megaDebugHarness) {
        delete (window as any).__megaDebugHarness;
      }
      return;
    }
    const harness = {
      getState: () => ({
        x: camRef.current.x,
        y: camRef.current.y,
        angle: camRef.current.angle,
        pitch: camRef.current.pitch,
        eyeZ: camRef.current.eyeZ ?? 0.5,
        velX: simRef.current.velX,
        velY: simRef.current.velY,
        velZ: simRef.current.velZ,
        layerId: liveGeoRef.current.layerId,
        layoutId: layoutRef.current.id,
        megaDepth: layoutRef.current.megaDepth ?? null,
        megastructure: Boolean(layoutRef.current.megastructure),
        floorTransitionPhase: floorTransitionPhaseRef.current,
        hasZealotTriad: hasZealotTriadRef.current,
        zealotDoor: zealotDoorRef.current,
        interactTargetId: interactTargetRef.current?.id ?? null,
        stalkerEnabled: stalkerEnabledRef.current,
        stalker: {
          active: stalkerRef.current.active,
          phase: stalkerRef.current.phase,
          x: stalkerRef.current.x,
          y: stalkerRef.current.y,
          agitation: stalkerRef.current.agitation,
          stareTimer: stalkerRef.current.stareTimer,
          blackoutAlpha: stalkerRef.current.blackoutAlpha,
          alertMode: stalkerRef.current.alertMode,
        },
        exited: simRef.current.exited,
        combatRangeActive: layoutRef.current.id === 'mega-combat-test-range',
        nachtTestActive: layoutRef.current.id === 'mega-nacht-test',
        story: {
          gvUploaded: megaStoryRef.current.gvUploaded,
          hasMegaWeapon: megaStoryRef.current.hasMegaWeapon,
          relaysCount: Object.values(megaStoryRef.current.relaysUnlocked || {}).filter(Boolean).length,
          relaysUnlocked: { ...(megaStoryRef.current.relaysUnlocked || {}) },
          megaEnding: megaStoryRef.current.megaEnding,
        },
        combat: {
          hp: Math.round(megaCombatRef.current.hp),
          hpRegenerating: megaCombatRef.current.hpRegenerating,
          charge: megaWeaponRef.current.charge,
          overheated: Boolean(megaWeaponRef.current.overheated),
          overheatTimer: +(megaWeaponRef.current.overheatTimer ?? 0).toFixed(2),
          ads: +(megaWeaponRef.current.ads ?? 0).toFixed(2),
          fovScale: +(camRef.current.fovScale ?? 0.74).toFixed(2),
          equipAnim: +(megaWeaponRef.current.equipAnim ?? 1).toFixed(2),
          weaponEquipped:
            layoutRef.current.id === 'mega-combat-test-range' || layoutRef.current.id === 'mega-nacht-test'
              ? rangeArmedRef.current
              : megaStoryRef.current.hasMegaWeapon,
          graceTimer: megaCombatRef.current.weaponGraceTimer,
          barriers: nachtBarriersRef.current.map((b) => ({
            id: b.id,
            x: b.x,
            y: b.y,
            inX: b.inX,
            inY: b.inY,
            planks: b.planks,
            maxPlanks: b.maxPlanks,
          })),
          enemies: megaEnemiesRef.current.map((e) => ({
            id: e.id,
            kind: e.kind,
            x: e.x,
            y: e.y,
            hp: e.hp,
            state: e.state,
            hoverOffset: +(e.hoverOffset ?? 0).toFixed(2),
            flinch: +(e.flinch ?? 0).toFixed(2),
            telegraphCharge: +(e.telegraphCharge ?? 0).toFixed(2),
          })),
          projectiles: megaProjectilesRef.current
            .filter((p) => p.owner !== 'SPARK')
            .map((p) => ({
            id: p.id,
            owner: p.owner,
            x: p.x,
            y: p.y,
            life: p.life,
          })),
        },
      }),
      /** Test-only: expose the audio singleton so E2E can count stalker cue calls. */
      audio: ChiptuneAudio as unknown,
      enterCombatRange: () => {
        if (!megaDebugEnabledRef.current) return false;
        combatRangeActionsRef.current.enter(false);
        return true;
      },
      enterNachtTest: () => {
        if (!megaDebugEnabledRef.current) return false;
        combatRangeActionsRef.current.enterNacht(false);
        return true;
      },
      setAds: (held: boolean) => {
        if (!megaDebugEnabledRef.current) return false;
        adsHeldRef.current = Boolean(held);
        setIsAds(Boolean(held));
        return Boolean(held);
      },
      resetMegaStory: (scope: 'RELAYS' | 'WEAPON' | 'FULL' = 'FULL') => {
        if (!megaDebugEnabledRef.current) return false;
        combatRangeActionsRef.current.resetStory(scope);
        return true;
      },
      toggleFreezeEnemies: (force?: boolean) => {
        if (!megaDebugEnabledRef.current) return false;
        const nextVal = typeof force === 'boolean' ? force : !megaDebugFlagsRef.current.disableEnemies;
        const next = { ...megaDebugFlagsRef.current, disableEnemies: nextVal };
        megaDebugFlagsRef.current = next;
        setMegaDebugFlags(next);
        return nextVal;
      },
      respawnRangeEnemies: () => {
        if (!megaDebugEnabledRef.current) return false;
        combatRangeActionsRef.current.respawn();
        return true;
      },
      fireWeapon: () => {
        if (!megaDebugEnabledRef.current) return false;
        combatRangeActionsRef.current.fire();
        return true;
      },
      interact: () => {
        if (!megaDebugEnabledRef.current) return false;
        combatRangeActionsRef.current.interact();
        return true;
      },
      /** Test-only: force stalker state (e.g. mid-chase / blackout) to verify OFF toggling leaves no stuck state. */
      forceStalker: (patch: Partial<FpsStalkerState>) => {
        if (!megaDebugEnabledRef.current) return false;
        Object.assign(stalkerRef.current, patch);
        return true;
      },
      teleport: (x: number, y: number, angle: number, layerId?: string, eyeZ?: number, pitch?: number) => {
        if (!megaDebugEnabledRef.current) return false;
        if (layerId && layerId !== liveGeoRef.current.layerId) {
          let nextGeo = layerCacheRef.current.get(layerId);
          if (!nextGeo && layoutRef.current.megaLayers?.[layerId]) {
            nextGeo = buildLiveGeoForLayer(layoutRef.current, layerId);
            layerCacheRef.current.set(layerId, nextGeo);
          }
          if (!nextGeo) return false;
          liveGeoRef.current = nextGeo;
        }
        camRef.current.x = x;
        camRef.current.y = y;
        camRef.current.angle = angle;
        camRef.current.pitch = pitch ?? 0;
        const fh = liveGeoRef.current.floorH;
        const groundZ = fh ? (fh[Math.floor(y)]?.[Math.floor(x)] ?? 0) : 0;
        camRef.current.eyeZ = eyeZ !== undefined ? eyeZ : groundZ + 0.5;
        simRef.current.velX = 0;
        simRef.current.velY = 0;
        simRef.current.velZ = 0;
        if (rendererStateRef.current) {
          rendererStateRef.current.prevAngle = angle;
        }
        return true;
      },
    };
    (window as any).__megaDebugHarness = harness;
    return () => {
      if ((window as any).__megaDebugHarness === harness) {
        delete (window as any).__megaDebugHarness;
      }
    };
  }, [megaDebugEnabled, combatRangeActive, nachtTestActive, layout.id]);

  useEffect(() => {
    if (!stalkerEnabled || !layout.megastructure) {
      stalkerRef.current = {
        active: false,
        x: 16.5,
        y: 12.5,
        phase: 'DORMANT',
        agitation: 0,
        stareTimer: 0,
        blackoutAlpha: 0,
        stridePhase: 0,
        alertMode: 'IDLE',
      };
      stalkerAuxRef.current = {
        stepAccum: 0,
        hiddenTimer: 0,
        stareSfxCooldown: 0,
        humCooldown: 8,
        orbitDir: 1,
        catchCount: 0,
        dormantTimer: 9999,
        perchTimer: 0,
        encounters: 0,
        corneredTimer: 0,
        retreatElapsed: 0,
      };
    } else {
      const ag = liveGeoRef.current;
      const mw = ag.grid[0]?.length || 32;
      const mh = ag.grid.length || 32;
      const cam = camRef.current;
      const stX = ((Math.floor(cam.x) + 13) % mw) + 0.5;
      const stY = ((Math.floor(cam.y) - 14 + mh) % mh) + 0.5;
      const isCatAndMouse = layout.stalkerProfile === 'CAT_AND_MOUSE';
      stalkerRef.current = {
        active: true,
        x: stX,
        y: stY,
        phase: 'DORMANT',
        agitation: 0,
        stareTimer: 0,
        blackoutAlpha: 0,
        stridePhase: 0,
        alertMode: 'IDLE',
      };
      stalkerAuxRef.current = {
        stepAccum: 0,
        hiddenTimer: 0,
        stareSfxCooldown: 0,
        humCooldown: 8,
        orbitDir: Math.random() < 0.5 ? -1 : 1,
        catchCount: 0,
        dormantTimer: isCatAndMouse ? 10 + Math.random() * 8 : 26 + Math.random() * 18,
        perchTimer: 0,
        encounters: 0,
        corneredTimer: 0,
        retreatElapsed: 0,
      };
    }
  }, [stalkerEnabled, layout.megastructure, layout.stalkerProfile]);

  const [entities, setEntities] = useState<DungeonEntity[]>(() => buildEntitiesForLayout(layout, layout.act || act));
  const [usedShrineIds, setUsedShrineIds] = useState<Set<string>>(() => new Set());
  const [offeringEntity, setOfferingEntity] = useState<DungeonEntity | null>(null);
  const [activeShrine, setActiveShrine] = useState<DungeonShrine | null>(null);
  const [activeTerminal, setActiveTerminal] = useState<MegaTerminal | null>(null);
  const [megaStory, setMegaStory] = useState<MegaStoryState>(() => readMegaStoryState());
  const megaStoryRef = useRef<MegaStoryState>(megaStory);
  megaStoryRef.current = megaStory;
  const [gvCommLine, setGvCommLine] = useState<string>('');
  const gvCommTimerRef = useRef<number | null>(null);
  const helixPassCountRef = useRef<number>(0);
  const [gvInstallAnim, setGvInstallAnim] = useState<boolean>(false);
  const [relayGame, setRelayGame] = useState<{
    pos: number;
    dir: number;
    locks: number;
    flash: 'NONE' | 'HIT' | 'MISS';
  }>({ pos: 15, dir: 1, locks: 0, flash: 'NONE' });

  const pushGvComm = useCallback((line: string, durationMs = 6800) => {
    setGvCommLine(line);
    if (gvCommTimerRef.current) window.clearTimeout(gvCommTimerRef.current);
    if (line) {
      gvCommTimerRef.current = window.setTimeout(() => {
        setGvCommLine('');
      }, durationMs);
    }
  }, []);

  useEffect(() => {
    if (layout.megastructure && layout.id !== 'mega-combat-test-range' && layout.id !== 'mega-nacht-test') {
      const line = GV_SECTOR_COMMS[megaDepth];
      if (line) pushGvComm(line, 7200);
    }
  }, [layout.megastructure, layout.id, megaDepth, pushGvComm]);

  useEffect(() => {
    if (
      !activeTerminal ||
      activeTerminal.kind !== 'RELAY_LOCK' ||
      !activeTerminal.relayId ||
      megaStory.relaysUnlocked[activeTerminal.relayId]
    ) {
      return;
    }
    setRelayGame({ pos: 12, dir: 1, locks: 0, flash: 'NONE' });
    let rafId = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setRelayGame((prev) => {
        const speed = 78 + prev.locks * 26;
        let nextPos = prev.pos + prev.dir * speed * dt;
        let nextDir = prev.dir;
        if (nextPos >= 96) {
          nextPos = 96;
          nextDir = -1;
        } else if (nextPos <= 4) {
          nextPos = 4;
          nextDir = 1;
        }
        return { ...prev, pos: nextPos, dir: nextDir };
      });
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [activeTerminal, megaStory.relaysUnlocked]);
  const [terminalEntryIdx, setTerminalEntryIdx] = useState<number>(0);
  const [mapExpanded, setMapExpanded] = useState<boolean>(false);
  const [wayfinderLit, setWayfinderLit] = useState<boolean>(false);
  const [interactTarget, setInteractTarget] = useState<InteractTarget | null>(null);
  const [whisperText, setWhisperText] = useState<string>('');
  const [whisperKind, setWhisperKind] = useState<'DEFAULT' | 'CRITICAL' | 'GASLIGHT'>('DEFAULT');
  const [hasMovedOnce, setHasMovedOnce] = useState<boolean>(false);
  const [isTouchMode, setIsTouchMode] = useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(pointer: coarse)').matches
      : false
  );
  const [isPointerLocked, setIsPointerLocked] = useState<boolean>(false);
  const [stickKnob, setStickKnob] = useState<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  // 60 FPS continuous simulation state (no React re-render per frame!)
  const startAngle = DIR_VECTORS[layout.start.dir]?.angle ?? -Math.PI / 2;
  const camRef = useRef<FpsCameraState>({
    x: layout.start.x + 0.5,
    y: layout.start.y + 0.5,
    angle: startAngle,
    pitch: 0,
    eyeZ: (layout.floorH ? layout.floorH[layout.start.y]?.[layout.start.x] ?? 0 : 0) + 0.5,
    landingRecoil: 0,
    stepBob: 0,
    bobOffsetY: 0,
    strafeTilt: 0,
    moveSpeedNorm: 0,
    isTouch: isTouchMode,
    bumpOffset: 0,
    bumpDirX: 0,
    bumpDirY: 0,
    lastTick: performance.now(),
  });

  const simRef = useRef({
    velX: 0,
    velY: 0,
    stridePhase: 0,
    stepIndex: 0,
    exited: false,
    lastPromptKey: '',
    lastFloorLoreKey: '',
    shiftWalkAccum: 0,
    lastShiftTime: performance.now(),
    nextGroanTime: performance.now() + 14000,
    nextCarrierTime: performance.now() + 9000 + Math.random() * 8000,
    velZ: 0,
    lastSafeX: layout.start.x + 0.5,
    lastSafeY: layout.start.y + 0.5,
    lastSafeZ: (layout.floorH ? layout.floorH[layout.start.y]?.[layout.start.x] ?? 0 : 0) + 0.5,
    shiftStates: (layout.shiftZones || []).map((z) => z.active),
    compassBias: 0,
    elevOverrideText: '',
    elevOverrideUntil: 0,
    nextGlitchAt: performance.now() + 26000 + Math.random() * 20000,
    portalLatchBox: null as { x0: number; y0: number; x1: number; y1: number } | null,
    lastHudUpdate: 0,
    lastAutomapAt: 0,
    lastAutomapX: -999,
    lastAutomapY: -999,
    lastAutomapAng: -999,
    lastAutomapLayer: '',
  });

  const keysRef = useRef(new Set<string>());
  const joyVecRef = useRef({ x: 0, y: 0, touchId: null as number | null, originX: 0, originY: 0 });
  const touchLookRef = useRef({ touchId: null as number | null, lastX: 0, lastY: 0 });
  const dragLookRef = useRef({ active: false, lastX: 0, lastY: 0, totalDist: 0, wasLocked: false });
  const visitedRef = useRef<Set<string>>(new Set());
  const triggeredLoreRef = useRef<Set<string>>(new Set());
  const combatRangeActionsRef = useRef<{
    enter: (armed?: boolean) => void;
    enterNacht: (armed?: boolean) => void;
    respawn: () => void;
    fire: () => void;
    interact: () => void;
    resetStory: (scope?: 'RELAYS' | 'WEAPON' | 'FULL') => void;
  }>({ enter: () => {}, enterNacht: () => {}, respawn: () => {}, fire: () => {}, interact: () => {}, resetStory: () => {} });
  const megaEnemiesRef = useRef<FpsMegaEnemy[]>([]);
  const megaProjectilesRef = useRef<FpsMegaProjectile[]>([]);
  const megaWeaponRef = useRef<FpsMegaWeaponState>({
    equipped: false,
    fireFlash: 0,
    recoil: 0,
    charge: 8,
    maxCharge: 8,
    overheated: false,
    overheatTimer: 0,
    overheatDuration: 4.0,
    ads: 0,
    equipAnim: 1,
  });
  const adsHeldRef = useRef<boolean>(false);
  const adsBlendRef = useRef<number>(0);
  const [isAds, setIsAds] = useState<boolean>(false);
  const wantResumeLockRef = useRef<boolean>(false);
  const wasModalOpenRef = useRef<boolean>(false);

  const resumePointerLock = useCallback(() => {
    if (isTouchMode) return;
    wantResumeLockRef.current = true;
    const el = canvasRef.current;
    if (!el?.requestPointerLock || document.pointerLockElement === el) {
      if (document.pointerLockElement === el) wantResumeLockRef.current = false;
      return;
    }
    try {
      const res = el.requestPointerLock() as unknown as Promise<void> | undefined;
      if (res && typeof res.then === 'function') {
        res.then(() => {
          wantResumeLockRef.current = false;
        }).catch(() => {});
      }
    } catch {}
  }, [isTouchMode]);
  const megaCombatRef = useRef({
    hp: 100,
    maxHp: 100,
    hpRegenDelay: 0,
    hpRegenerating: false,
    equipBoot: 0,
    hurtFlash: 0,
    hitmarker: 0,
    hitmarkerKill: false,
    crosshairBloom: 0,
    hurtDirAngle: null as number | null,
    hurtDirTimer: 0,
    fireCooldown: 0,
    rechargeAcc: 0,
    rechargeDelay: 0,
    stalkerStunTimer: 0,
    weaponGraceTimer: 0,
    recoilPitch: 0,
    enemyTimers: {} as Record<string, number>,
  });
  const megaEnemyAiRef = useRef<
    Record<
      string,
      {
        attackCd: number;
        telegraphTimer: number;
        telegraphMax: number;
        strafeDir: number;
        strafeSwapTimer: number;
        lastSeenX: number;
        lastSeenY: number;
        memoryTimer: number;
        stuckTimer: number;
        volleyCount: number;
        aggroed: boolean;
      }
    >
  >({});
  const [megaHudCombat, setMegaHudCombat] = useState({
    hp: 100,
    charge: 8,
    overheated: false,
    overheatTimer: 0,
    hurtFlash: 0,
    hitmarker: 0,
    hpRegenerating: false,
    hpRegenDelay: 0,
    equipBoot: 0,
    hitmarkerKill: false,
    crosshairBloom: 0,
    hurtRelAngle: 0,
    hurtDirAlpha: 0,
    graceTimer: 0,
    hostilesAlive: 0,
    hostilesTotal: 0,
  });
  const megaHudSyncRef = useRef(0);

  const nachtBarriersRef = useRef<Array<{
    id: string; label: string; x: number; y: number;
    outX: number; outY: number; inX: number; inY: number;
    spawnX: number; spawnY: number; planks: number; maxPlanks: number;
  }>>([]);
  const nachtEnemyMetaRef = useRef<Record<string, {
    barrierIdx: number; phase: 'APPROACH' | 'BREACH' | 'ENTER' | 'CHASE'; swingTimer: number;
  }>>({});

  const syncNachtBarrierTile = useCallback((b: { x: number; y: number; planks: number; maxPlanks: number }) => {
    const geo = liveGeoRef.current;
    if (!geo?.grid?.[b.y]) return;
    if (b.planks > 0) {
      geo.grid[b.y][b.x] = 1;
      if (geo.wallH?.[b.y]) geo.wallH[b.y][b.x] = 0.24 + (b.planks / Math.max(1, b.maxPlanks)) * 0.68;
    } else {
      geo.grid[b.y][b.x] = 0;
      if (geo.wallH?.[b.y]) geo.wallH[b.y][b.x] = 0;
    }
  }, []);

  const seedMegaEnemiesForLayout = useCallback((ly: DungeonLayout) => {
    if (!ly.megastructure) {
      megaEnemiesRef.current = [];
      nachtBarriersRef.current = [];
      nachtEnemyMetaRef.current = {};
      megaEnemyAiRef.current = {};
      return;
    }
    const depth = ly.megaDepth ?? 0;
    const list: FpsMegaEnemy[] = [];
    if (ly.id === 'mega-combat-test-range') {
      nachtBarriersRef.current = [];
      nachtEnemyMetaRef.current = {};
      list.push(
        { id: 'rng-spec-cover', kind: 'SPECIMEN', x: 9.5, y: 15.5, hp: 4, maxHp: 4, state: 'IDLE', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 0.1 },
        { id: 'rng-spec-void', kind: 'SPECIMEN', x: 27.5, y: 15.5, hp: 4, maxHp: 4, state: 'IDLE', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 1.2 },
        { id: 'rng-cons-void', kind: 'CONSTRUCT', x: 22.5, y: 13.5, hp: 5, maxHp: 5, state: 'IDLE', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.32, deathDropZ: 0, animPhase: 0.7 },
        { id: 'rng-cons-lane', kind: 'CONSTRUCT', x: 16.5, y: 7.5, hp: 5, maxHp: 5, state: 'IDLE', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.32, deathDropZ: 0, animPhase: 2.0 }
      );
    } else if (ly.id === 'mega-nacht-test') {
      const barriers = NACHT_BARRIER_DEFS.map((d) => ({ ...d, planks: d.maxPlanks }));
      nachtBarriersRef.current = barriers;
      for (const b of barriers) syncNachtBarrierTile(b);
      const meta: Record<string, { barrierIdx: number; phase: 'APPROACH' | 'BREACH' | 'ENTER' | 'CHASE'; swingTimer: number }> = {};
      barriers.forEach((b, bi) => {
        const eid = `nacht-walker-${bi}`;
        list.push({
          id: eid, kind: 'SPECIMEN', x: b.spawnX, y: b.spawnY,
          hp: 3, maxHp: 3, state: 'IDLE', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: bi * 0.65,
        });
        meta[eid] = { barrierIdx: bi, phase: 'APPROACH', swingTimer: 0.8 + bi * 0.2 };
      });
      nachtEnemyMetaRef.current = meta;
    } else if (depth === 2) {
      list.push(
        { id: 's02-spec-1', kind: 'SPECIMEN', x: 9.5, y: 12.5, hp: 4, maxHp: 4, state: 'IDLE', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 0 },
        { id: 's02-cons-1', kind: 'CONSTRUCT', x: 22.5, y: 18.5, hp: 5, maxHp: 5, state: 'IDLE', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.32, deathDropZ: 0, animPhase: 1.4 }
      );
    } else if (depth === 3) {
      list.push(
        { id: 's03-spec-1', kind: 'SPECIMEN', x: 10.5, y: 10.5, hp: 4, maxHp: 4, state: 'IDLE', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 0.2 },
        { id: 's03-spec-2', kind: 'SPECIMEN', x: 21.5, y: 21.5, hp: 4, maxHp: 4, state: 'IDLE', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 1.7 },
        { id: 's03-cons-1', kind: 'CONSTRUCT', x: 21.5, y: 10.5, hp: 5, maxHp: 5, state: 'IDLE', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.32, deathDropZ: 0, animPhase: 0.9 },
        { id: 's03-cons-2', kind: 'CONSTRUCT', x: 10.5, y: 21.5, hp: 5, maxHp: 5, state: 'IDLE', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.32, deathDropZ: 0, animPhase: 2.3 }
      );
    }
    megaEnemiesRef.current = list;
    const aiMap: typeof megaEnemyAiRef.current = {};
    list.forEach((en, idx) => {
      aiMap[en.id] = {
        attackCd: 0.35 + idx * 0.22,
        telegraphTimer: 0,
        telegraphMax: 0.6,
        strafeDir: idx % 2 === 0 ? 1 : -1,
        strafeSwapTimer: 1.4 + idx * 0.35,
        lastSeenX: en.x,
        lastSeenY: en.y,
        memoryTimer: 0,
        stuckTimer: 0,
        volleyCount: 0,
        aggroed: false,
      };
    });
    megaEnemyAiRef.current = aiMap;
    megaProjectilesRef.current = [];
    megaCombatRef.current.hp = 100;
    megaCombatRef.current.hurtFlash = 0;
    megaCombatRef.current.hitmarker = 0;
    megaCombatRef.current.hitmarkerKill = false;
    megaCombatRef.current.crosshairBloom = 0;
    megaCombatRef.current.hurtDirAngle = null;
    megaCombatRef.current.hurtDirTimer = 0;
    megaCombatRef.current.stalkerStunTimer = 0;
    megaCombatRef.current.enemyTimers = {};
    if (stalkerRef.current) {
      stalkerRef.current.blackoutAlpha = 0;
    }
    megaWeaponRef.current.charge = 8;
    megaWeaponRef.current.overheated = false;
    megaWeaponRef.current.overheatTimer = 0;
    megaCombatRef.current.rechargeAcc = 0;
    megaCombatRef.current.rechargeDelay = 0;
    megaCombatRef.current.hpRegenDelay = 0;
    megaCombatRef.current.hpRegenerating = false;
    setMegaHudCombat({
      hp: 100,
      charge: 8,
      overheated: false,
      overheatTimer: 0,
      hurtFlash: 0,
      hitmarker: 0,
      hpRegenerating: false,
      hpRegenDelay: 0,
      equipBoot: megaCombatRef.current.equipBoot,
      hitmarkerKill: false,
      crosshairBloom: 0,
      hurtRelAngle: 0,
      hurtDirAlpha: 0,
      graceTimer: 0,
      hostilesAlive: list.length,
      hostilesTotal: list.length,
    });
  }, []);

  const hasLineOfSight = useCallback((x0: number, y0: number, x1: number, y1: number, grid: number[][]) => {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.2) return true;
    const steps = Math.ceil(dist * 5);
    const mw = grid[0]?.length || 32;
    const mh = grid.length || 32;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const gx = Math.floor(x0 + dx * t);
      const gy = Math.floor(y0 + dy * t);
      if (gx < 0 || gy < 0 || gx >= mw || gy >= mh) return false;
      const tile = grid[gy]?.[gx] ?? 1;
      if (tile === 1 || tile === 2 || tile === 6 || tile === 8 || tile === 9 || tile === 10) return false;
    }
    return true;
  }, []);


  const stalkerRef = useRef<FpsStalkerState>({
    active: false,
    x: 16.5,
    y: 12.5,
    phase: 'DORMANT',
    agitation: 0,
    stareTimer: 0,
    blackoutAlpha: 0,
    stridePhase: 0,
    alertMode: 'IDLE',
  });
  const stalkerAuxRef = useRef({
    stepAccum: 0,
    hiddenTimer: 0,
    stareSfxCooldown: 0,
    humCooldown: 8,
    orbitDir: 1,
    catchCount: 0,
    dormantTimer: 32,
    perchTimer: 0,
    encounters: 0,
    corneredTimer: 0,
    retreatElapsed: 0,
  });
  const whisperTimerRef = useRef<number | null>(null);
  const hasMovedRef = useRef(false);

  // Latest state mirrors for the 60 FPS RAF loop
  const entitiesRef = useRef(entities);
  entitiesRef.current = entities;
  const usedShrinesRef = useRef(usedShrineIds);
  usedShrinesRef.current = usedShrineIds;
  const wayfinderRef = useRef(wayfinderLit);
  wayfinderRef.current = wayfinderLit;
  const modalPausedRef = useRef(false);
  modalPausedRef.current = Boolean(
    offeringEntity ||
      activeShrine ||
      activeTerminal ||
      mapExpanded ||
      showDepthSelector ||
      isPaused ||
      floorTransition?.phase === 'ARMING' ||
      floorTransition?.phase === 'CLOSING' ||
      floorTransition?.phase === 'HOLD'
  );
  const interactTargetRef = useRef<InteractTarget | null>(interactTarget);
  interactTargetRef.current = interactTarget;

  const showWhisper = useCallback(
    (text: string, durationMs = 5200, kind: 'DEFAULT' | 'CRITICAL' | 'GASLIGHT' = 'DEFAULT') => {
      setWhisperText(text);
      setWhisperKind(kind);
      if (whisperTimerRef.current) {
        window.clearTimeout(whisperTimerRef.current);
      }
      if (text) {
        whisperTimerRef.current = window.setTimeout(() => {
          setWhisperText((cur) => (cur === text ? '' : cur));
        }, durationMs);
      }
    },
    []
  );

  useEffect(() => {
    return () => {
      if (whisperTimerRef.current) window.clearTimeout(whisperTimerRef.current);
      for (const tid of transitionTimersRef.current) window.clearTimeout(tid);
      transitionTimersRef.current = [];
      if (document.pointerLockElement === canvasRef.current) {
        try {
          document.exitPointerLock?.();
        } catch {}
      }
    };
  }, []);

  // Initialize / reset layout state when entering a new floor or seed
  useEffect(() => {
    if (transitionTimersRef.current.length === 0) {
      setFloorTransition((cur) => (cur && cur.phase !== 'OPENING' ? null : cur));
    }
    const initialGeo = buildLiveGeoForLayer(layout, layout.megaLayerId);
    layerCacheRef.current.clear();
    layerCacheRef.current.set(initialGeo.layerId, initialGeo);
    liveGeoRef.current = initialGeo;
    loopWindingRef.current.clear();
    turnBackStateRef.current.clear();
    helixPassesRef.current = { asc: 0, desc: 0 };

    let spawnPos = layout.start;
    const pending = pendingSpawnRef.current;
    if (pending) {
      if (pending.kind === 'CUSTOM' && pending.custom) {
        spawnPos = pending.custom;
      } else if (pending.kind === 'ASCENT') {
        spawnPos = layout.ascentStart || layout.start;
      }
      pendingSpawnRef.current = null;
    }

    const initialVisited = new Set<string>();
    const sx = spawnPos.x;
    const sy = spawnPos.y;
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        if (dx * dx + dy * dy <= 5) initialVisited.add(`${sx + dx},${sy + dy}`);
      }
    }
    visitedRef.current = initialVisited;

    const ents = buildEntitiesForLayout(layout, layout.act || act);
    setEntities(ents);
    setUsedShrineIds(new Set());
    setOfferingEntity(null);
    setActiveShrine(null);
    setActiveTerminal(null);
    setTerminalEntryIdx(0);
    setMapExpanded(false);
    setShowDepthSelector(false);
    setWayfinderLit(false);
    setInteractTarget(null);
    zealotDoorRef.current = null;
    jumpQueuedRef.current = false;
    touchFireHeldRef.current = false;
    hasMovedRef.current = false;
    setHasMovedOnce(false);

    const startGroundH = initialGeo.floorH ? initialGeo.floorH[sy]?.[sx] ?? 0 : 0;
    const ang = DIR_VECTORS[spawnPos.dir]?.angle ?? -Math.PI / 2;
    camRef.current = {
      x: sx + 0.5,
      y: sy + 0.5,
      angle: ang,
      pitch: 0,
      eyeZ: startGroundH + 0.5,
      landingRecoil: 0,
      stepBob: 0,
      bobOffsetY: 0,
      strafeTilt: 0,
      moveSpeedNorm: 0,
      isTouch: isTouchMode,
      bumpOffset: 0,
      bumpDirX: 0,
      bumpDirY: 0,
      lastTick: performance.now(),
    };
    simRef.current = {
      velX: 0,
      velY: 0,
      stridePhase: 0,
      stepIndex: 0,
      exited: false,
      lastPromptKey: '',
      lastFloorLoreKey: '',
      shiftWalkAccum: 0,
      lastShiftTime: performance.now(),
      nextGroanTime: performance.now() + 14000,
      nextCarrierTime: performance.now() + 9000 + Math.random() * 8000,
      velZ: 0,
      lastSafeX: sx + 0.5,
      lastSafeY: sy + 0.5,
      lastSafeZ: startGroundH + 0.5,
      shiftStates: initialGeo.shiftStates,
      compassBias: 0,
      elevOverrideText: '',
      elevOverrideUntil: 0,
      nextGlitchAt: performance.now() + 26000 + Math.random() * 20000,
      portalLatchBox: null,
      lastHudUpdate: 0,
      lastAutomapAt: 0,
      lastAutomapX: -999,
      lastAutomapY: -999,
      lastAutomapAng: -999,
      lastAutomapLayer: '',
    };
    triggeredLoreRef.current = new Set();
    seedMegaEnemiesForLayout(layout);
    if (layout.megastructure && layout.id !== 'mega-combat-test-range' && layout.id !== 'mega-nacht-test' && stalkerEnabledRef.current) {
      const mw = initialGeo.grid[0].length;
      const mh = initialGeo.grid.length;
      const stX = ((sx + 13) % mw) + 0.5;
      const stY = ((sy - 14 + mh) % mh) + 0.5;
      const isCatAndMouse = layout.stalkerProfile === 'CAT_AND_MOUSE';
      stalkerRef.current = {
        active: true,
        x: stX,
        y: stY,
        phase: 'DORMANT',
        agitation: 0,
        stareTimer: 0,
        blackoutAlpha: 0,
        stridePhase: 0,
        alertMode: 'IDLE',
      };
      stalkerAuxRef.current = {
        stepAccum: 0,
        hiddenTimer: 0,
        stareSfxCooldown: 0,
        humCooldown: 8,
        orbitDir: Math.random() < 0.5 ? -1 : 1,
        catchCount: 0,
        dormantTimer: isCatAndMouse ? 10 + Math.random() * 8 : 26 + Math.random() * 18,
        perchTimer: 0,
        encounters: 0,
        corneredTimer: 0,
        retreatElapsed: 0,
      };
    } else {
      stalkerRef.current.active = false;
      stalkerRef.current.phase = 'DORMANT';
      stalkerRef.current.agitation = 0;
      stalkerRef.current.stareTimer = 0;
      stalkerRef.current.blackoutAlpha = 0;
      stalkerRef.current.alertMode = 'IDLE';
    }

    if (layout.megastructure) {
      const depth = layout.megaDepth ?? 0;
      const megaArrival =
        layout.id === 'mega-combat-test-range'
          ? 'DEV // COMBAT TEST RANGE — EQUIP ARC-LANCE AT LOCKER [13,24]'
          : layout.id === 'mega-nacht-test'
            ? 'DEV // NACHT BUNKER — GRAB ARC-LANCE ON EAST WALL [25,19]'
            : depth === 0
            ? 'SECTOR 00 // ELEV -01.0M — FOUNDATION SUMP'
            : depth === 1
              ? 'SECTOR 01 // ELEV -02.0M — LOAD-BEARING TRENCH'
              : depth === 2
                ? 'SECTOR 02 // ELEV -03.0M — CALIBRATION GALLERY'
                : depth === 3
                  ? 'SECTOR 03 // ELEV -04.0M — RECURSION CONDUIT'
                  : depth === 4
                    ? 'SECTOR 04 // ELEV -05.0M — HELIX SHAFT'
                    : 'SECTOR 05 // ELEV -06.0M — COUNTERWEIGHT ABYSS';
      showWhisper(megaArrival, 4800, 'CRITICAL');
    } else {
      showWhisper(
        mode === 'POST_BOSS'
          ? 'The boss falls silent behind the iron doors. Ascend through the sanctum.'
          : 'Raise the lantern. Seek shrines, apparitions, and the far threshold.',
        5500
      );
    }
  }, [layout, sectorResetTick, mode, act, showWhisper]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    camRef.current.isTouch = isTouchMode;
  }, [isTouchMode]);

  // Preload creature sprite textures
  useEffect(() => {
    for (const ent of entities) {
      const url = getCardArtUrl(ent.card);
      if (!url || spriteCacheRef.current.has(url)) continue;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = url;
      spriteCacheRef.current.set(url, img);
    }
  }, [entities]);

  // Exit pointer lock & clear stuck keys/ADS on modal open; auto-resume pointer lock on close
  useEffect(() => {
    const anyModal = Boolean(
      offeringEntity || activeShrine || activeTerminal || mapExpanded || showDepthSelector || isPaused
    );
    if (anyModal) {
      wasModalOpenRef.current = true;
      keysRef.current.clear();
      dragLookRef.current.active = false;
      adsHeldRef.current = false;
      setIsAds(false);
      joyVecRef.current.x = 0;
      joyVecRef.current.y = 0;
      joyVecRef.current.touchId = null;
      touchFireHeldRef.current = false;
      setStickKnob({ x: 0, y: 0, active: false });
      if (document.pointerLockElement === canvasRef.current) {
        try {
          document.exitPointerLock?.();
        } catch {}
      }
    } else if (wasModalOpenRef.current) {
      wasModalOpenRef.current = false;
      resumePointerLock();
    }
  }, [offeringEntity, activeShrine, activeTerminal, mapExpanded, showDepthSelector, isPaused, resumePointerLock]);

  // Pointer lock state listener
  useEffect(() => {
    const onLockChange = () => {
      setIsPointerLocked(document.pointerLockElement === canvasRef.current);
    };
    document.addEventListener('pointerlockchange', onLockChange);
    return () => document.removeEventListener('pointerlockchange', onLockChange);
  }, []);

  const triggerSafeExit = useCallback(() => {
    if (simRef.current.exited) return;
    simRef.current.exited = true;
    if (document.pointerLockElement === canvasRef.current) {
      try {
        document.exitPointerLock?.();
      } catch {}
    }
    try {
      playSound('draw');
    } catch {}
    showWhisper(layout.exit.label, 2000);
    window.setTimeout(() => onExit(), 220);
  }, [layout.exit.label, onExit, showWhisper]);

  const jumpToMegaSector = useCallback(
    (depth: number, spawnKind: 'START' | 'ASCENT' = 'START') => {
      const clamped = Math.max(0, Math.min(5, Math.floor(depth)));
      for (const tid of transitionTimersRef.current) window.clearTimeout(tid);
      transitionTimersRef.current = [];
      simRef.current.exited = false;
      setFloorTransition(null);
      setShowDepthSelector(false);
      setNachtTestActive(false);
      pendingSpawnRef.current = { kind: spawnKind };
      try {
        ChiptuneAudio.playBulkheadClunk?.();
        ChiptuneAudio.playStructuralShift?.(0, 0.5);
      } catch {}
      setCombatRangeActive(false);
      if (clamped === megaDepth && !combatRangeActive && !nachtTestActive) {
        setSectorResetTick((v) => v + 1);
      } else {
        setMegaDepth(clamped);
      }
      showWhisper(`DEBUG [N] // JUMPED TO SECTOR 0${clamped} (${spawnKind})`, 2200, 'CRITICAL');
    },
    [megaDepth, combatRangeActive, nachtTestActive, showWhisper]
  );

  const enterCombatTestRange = useCallback(
    (_armed = false) => {
      for (const tid of transitionTimersRef.current) window.clearTimeout(tid);
      transitionTimersRef.current = [];
      simRef.current.exited = false;
      setFloorTransition(null);
      setShowDepthSelector(false);
      pendingSpawnRef.current = { kind: 'START' };
      rangeArmedRef.current = false;
      setRangeArmed(false);
      adsHeldRef.current = false;
      adsBlendRef.current = 0;
      setIsAds(false);
      megaWeaponRef.current.equipped = false;
      megaWeaponRef.current.equipAnim = 0;
      megaWeaponRef.current.ads = 0;
      megaWeaponRef.current.charge = 8;
      megaWeaponRef.current.overheated = false;
      megaWeaponRef.current.overheatTimer = 0;
      megaCombatRef.current.hp = 100;
      megaCombatRef.current.hpRegenDelay = 0;
      megaCombatRef.current.hpRegenerating = false;
      megaCombatRef.current.equipBoot = 0;
      megaCombatRef.current.weaponGraceTimer = 0;
      try {
        ChiptuneAudio.playBulkheadClunk?.();
      } catch {}
      setNachtTestActive(false);
      if (combatRangeActive) {
        setSectorResetTick((v) => v + 1);
      } else {
        setCombatRangeActive(true);
      }
      showWhisper('DEV // COMBAT TEST RANGE — PICK UP ARC-LANCE AT LOCKER', 2800, 'CRITICAL');
    },
    [combatRangeActive, showWhisper]
  );

  const enterNachtTest = useCallback(
    (_armed = false) => {
      for (const tid of transitionTimersRef.current) window.clearTimeout(tid);
      transitionTimersRef.current = [];
      simRef.current.exited = false;
      setFloorTransition(null);
      setShowDepthSelector(false);
      setCombatRangeActive(false);
      pendingSpawnRef.current = { kind: 'START' };
      rangeArmedRef.current = false;
      setRangeArmed(false);
      adsHeldRef.current = false;
      adsBlendRef.current = 0;
      setIsAds(false);
      megaWeaponRef.current.equipped = false;
      megaWeaponRef.current.equipAnim = 0;
      megaWeaponRef.current.ads = 0;
      megaWeaponRef.current.charge = 8;
      megaWeaponRef.current.overheated = false;
      megaWeaponRef.current.overheatTimer = 0;
      megaCombatRef.current.hp = 100;
      megaCombatRef.current.hpRegenDelay = 0;
      megaCombatRef.current.hpRegenerating = false;
      megaCombatRef.current.equipBoot = 0;
      megaCombatRef.current.weaponGraceTimer = 0;
      try { ChiptuneAudio.playBulkheadClunk?.(); } catch {}
      if (nachtTestActive) setSectorResetTick((v) => v + 1);
      else setNachtTestActive(true);
      showWhisper('DEV // NACHT BUNKER — GRAB ARC-LANCE ON EAST WALL', 2800, 'CRITICAL');
    },
    [nachtTestActive, showWhisper]
  );

  const resetMegaStoryAction = useCallback(
    (scope: 'RELAYS' | 'WEAPON' | 'FULL' = 'FULL') => {
      if (scope === 'RELAYS') {
        const next = clearMegaRelaysState();
        megaStoryRef.current = next;
        setMegaStory(next);
        showWhisper('DEBUG // SECTOR 03 INTERLOCK RELAYS RESET', 2200, 'CRITICAL');
        return;
      }
      if (scope === 'WEAPON') {
        const next = writeMegaStoryState({ hasMegaWeapon: false });
        megaStoryRef.current = next;
        setMegaStory(next);
        rangeArmedRef.current = false;
        setRangeArmed(false);
        megaWeaponRef.current.equipped = false;
        megaWeaponRef.current.charge = 8;
        megaWeaponRef.current.overheated = false;
        megaWeaponRef.current.overheatTimer = 0;
        megaCombatRef.current.hp = 100;
        megaCombatRef.current.weaponGraceTimer = 0;
        megaProjectilesRef.current = [];
        showWhisper('DEBUG // SUIT & ARC-LANCE DROPPED', 2200, 'CRITICAL');
        return;
      }
      const next = resetMegaStoryState();
      megaStoryRef.current = next;
      setMegaStory(next);
      setGvInstallAnim(false);
      rangeArmedRef.current = false;
      setRangeArmed(false);
      megaWeaponRef.current.equipped = false;
      megaWeaponRef.current.charge = 8;
      megaWeaponRef.current.overheated = false;
      megaWeaponRef.current.overheatTimer = 0;
      megaCombatRef.current.hp = 100;
      megaCombatRef.current.weaponGraceTimer = 0;
      megaProjectilesRef.current = [];
      showWhisper('DEBUG // FULL MEGASTRUCTURE STORY RESET', 2400, 'CRITICAL');
    },
    [showWhisper]
  );

  const triggerBulkheadOrExit = useCallback(
    (bh?: MegaBulkhead) => {
      if (simRef.current.exited) return;

      if (bh?.id === 'zealot-mega-breach') {
        simRef.current.exited = true;
        for (const tid of transitionTimersRef.current) window.clearTimeout(tid);
        transitionTimersRef.current = [];
        if (document.pointerLockElement === canvasRef.current) {
          try {
            document.exitPointerLock?.();
          } catch {}
        }
        try {
          ChiptuneAudio.playBulkheadClunk?.();
          ChiptuneAudio.playStructuralShift?.(0, 1.15);
        } catch {}
        setFloorTransition({
          phase: 'ARMING',
          label: bh.label,
          direction: 'DESCEND',
        });
        showWhisper('BREACH UNSEALED // DESCENDING TO SECTOR 00', 2400, 'CRITICAL');
        const tClose = window.setTimeout(() => {
          setFloorTransition((cur) => (cur ? { ...cur, phase: 'CLOSING' } : null));
        }, 20);
        const tHold = window.setTimeout(() => {
          setFloorTransition({
            phase: 'HOLD',
            label: 'SECTOR 00 // SEATING SEALS',
            direction: 'DESCEND',
          });
          onExit('ENTER_MEGASTRUCTURE');
        }, 480);
        const tOpen = window.setTimeout(() => {
          setFloorTransition((cur) => (cur ? { ...cur, phase: 'OPENING' } : null));
        }, 720);
        const tDone = window.setTimeout(() => {
          setFloorTransition(null);
        }, 1180);
        transitionTimersRef.current.push(tClose, tHold, tOpen, tDone);
        return;
      }

      if (!layout.megastructure) {
        triggerSafeExit();
        return;
      }

      if (bh?.isCoreEnd) {
        try {
          ChiptuneAudio.playBulkheadClunk?.();
        } catch {}
        showWhisper('UPLINK CORE SEALED // DEEPEST STRATUM REACHED', 3200, 'CRITICAL');
        return;
      }

      if (bh?.requiresGvUpload && !megaStoryRef.current.gvUploaded) {
        try {
          ChiptuneAudio.playBulkheadClunk?.();
        } catch {}
        showWhisper('INTERLOCK SEALED // MOUNT GV UPLINK AT CALIBRATION CORE 02-B', 3600, 'CRITICAL');
        return;
      }

      if (bh?.requiredRelays && bh.requiredRelays.length > 0) {
        const unlocked = megaStoryRef.current.relaysUnlocked;
        const done = bh.requiredRelays.filter((r) => Boolean(unlocked[r])).length;
        if (done < bh.requiredRelays.length) {
          try {
            ChiptuneAudio.playBulkheadClunk?.();
          } catch {}
          showWhisper(
            `INTERLOCK SEALED // RELAYS LOCKED (${done}/${bh.requiredRelays.length}) — TRIP MANUAL OVERRIDES`,
            3200,
            'CRITICAL'
          );
          return;
        }
      }

      simRef.current.exited = true;
      for (const tid of transitionTimersRef.current) window.clearTimeout(tid);
      transitionTimersRef.current = [];

      try {
        ChiptuneAudio.playBulkheadClunk?.();
      } catch {}

      if (!bh || bh.advancesAct || bh.targetDepth === undefined) {
        const exitLabel = bh?.label || 'CONTAINMENT BULKHEAD // SEAL DISENGAGED';
        if (stalkerEnabledRef.current && stalkerRef.current) {
          stalkerRef.current.blackoutAlpha = Math.max(stalkerRef.current.blackoutAlpha, 0.35);
        }
        if (document.pointerLockElement === canvasRef.current) {
          try {
            document.exitPointerLock?.();
          } catch {}
        }
        try {
          ChiptuneAudio.playStructuralShift?.(0, 1.15);
        } catch {}
        setFloorTransition({
          phase: 'ARMING',
          label: exitLabel,
          direction: 'SURFACE',
        });
        showWhisper(`${exitLabel} — SIGNAL RETURNING`, 2400, 'CRITICAL');
        const tClose = window.setTimeout(() => {
          setFloorTransition((cur) => (cur ? { ...cur, phase: 'CLOSING' } : null));
        }, 20);
        const tEnd = window.setTimeout(() => {
          onExit(bh?.advancesAct ? 'NEXT_ACT' : 'RETURN');
        }, 720);
        transitionTimersRef.current.push(tClose, tEnd);
        return;
      }

      const targetDepth = bh.targetDepth;
      const dir: 'ASCEND' | 'DESCEND' = bh.role === 'SURFACE_A' ? 'ASCEND' : 'DESCEND';
      pendingSpawnRef.current = bh.targetSpawn
        ? { kind: 'CUSTOM', custom: bh.targetSpawn }
        : bh.role === 'SURFACE_A'
          ? { kind: 'ASCENT' }
          : { kind: 'START' };

      setFloorTransition({
        phase: 'ARMING',
        label: bh.label,
        direction: dir,
      });
      showWhisper(
        dir === 'ASCEND'
          ? `LIFT LOCKED // ASCENDING TO SECTOR 0${targetDepth}`
          : `INTERLOCK CYCLED // DESCENDING TO SECTOR 0${targetDepth}`,
        2200,
        'CRITICAL'
      );

      const tClose = window.setTimeout(() => {
        setFloorTransition((cur) => (cur ? { ...cur, phase: 'CLOSING' } : null));
      }, 20);

      const tHold = window.setTimeout(() => {
        setFloorTransition({
          phase: 'HOLD',
          label: `SECTOR 0${targetDepth} // SEATING SEALS`,
          direction: dir,
        });
        try {
          ChiptuneAudio.playStructuralShift?.(0, 0.72);
        } catch {}
        if (targetDepth === megaDepth) {
          setSectorResetTick((v) => v + 1);
        } else {
          setMegaDepth(targetDepth);
        }
      }, 480);

      const tOpen = window.setTimeout(() => {
        setFloorTransition((cur) => (cur ? { ...cur, phase: 'OPENING' } : null));
      }, 720);

      const tDone = window.setTimeout(() => {
        setFloorTransition(null);
      }, 1180);

      transitionTimersRef.current.push(tClose, tHold, tOpen, tDone);
    },
    [layout.megastructure, megaDepth, onExit, showWhisper, triggerSafeExit]
  );

  const activateShrine = useCallback(
    (shrine: DungeonShrine) => {
      if (usedShrinesRef.current.has(shrine.id)) {
        showWhisper('This shrine has already surrendered its blessing.');
        return;
      }
      if (shrine.kind === 'WAYFINDER_BRAZIER') {
        const allCells = new Set<string>();
        for (let y = 0; y < grid.length; y++) {
          for (let x = 0; x < grid[0].length; x++) {
            allCells.add(`${x},${y}`);
          }
        }
        visitedRef.current = allCells;
        setUsedShrineIds((prev) => new Set(prev).add(shrine.id));
        setWayfinderLit(true);
        showWhisper('Wayfinder Brazier ignited — all chambers revealed on your chart.');
        try {
          playSound('victory');
        } catch {}
      } else {
        setActiveShrine(shrine);
        try {
          playSound('draw');
        } catch {}
      }
    },
    [grid, showWhisper]
  );

  const interactWithCurrentTarget = useCallback(() => {
    const tgt = interactTargetRef.current;
    if (!tgt || modalPausedRef.current) return;
    if (tgt.kind === 'ENTITY') {
      setOfferingEntity(tgt.entity);
      try {
        playSound('draw');
      } catch {}
    } else if (tgt.kind === 'SHRINE') {
      activateShrine(tgt.shrine);
    } else if (tgt.kind === 'BARRIER') {
      const b = nachtBarriersRef.current[tgt.barrierIdx];
      if (b && b.planks < b.maxPlanks) {
        b.planks = Math.min(b.maxPlanks, b.planks + 1);
        syncNachtBarrierTile(b);
        for (const en of megaEnemiesRef.current) {
          if (en.state === 'DEAD') continue;
          if (Math.hypot(en.x - (b.x + 0.5), en.y - (b.y + 0.5)) < 0.72) {
            en.x = b.outX;
            en.y = b.outY;
            const m = nachtEnemyMetaRef.current[en.id];
            if (m) { m.phase = 'BREACH'; m.swingTimer = 1.25; }
          }
        }
        simRef.current.lastPromptKey = '';
        try { ChiptuneAudio.playBulkheadClunk?.(); } catch {}
      }
      return;
    } else if (tgt.kind === 'TERMINAL') {
      const term = tgt.terminal;
      const curStory = megaStoryRef.current;
      const patch: Partial<MegaStoryState> = {
        readLogs: [...curStory.readLogs, term.id],
      };
      if (term.kind === 'GV_UPLOAD' && !curStory.gvUploaded) {
        patch.gvUploaded = true;
        setGvInstallAnim(true);
        window.setTimeout(() => setGvInstallAnim(false), 2600);
        try {
          ChiptuneAudio.playStructuralShift?.(0, 0.55);
        } catch {}
        pushGvComm('GV // "Link established! I am in your visor. Bulkhead 02-B is yours — keep descending."', 7600);
        showWhisper('HUD UPLINK // "GV" MODULE MOUNTED', 3400, 'CRITICAL');
      } else if (term.id === 'term-range-respawn') {
        seedMegaEnemiesForLayout(layoutRef.current);
        megaCombatRef.current.weaponGraceTimer = rangeArmedRef.current ? 2.5 : 0;
        try {
          ChiptuneAudio.playTerminalBeep?.('open');
        } catch {}
        showWhisper('RANGE TARGETS RESPAWNED // SUIT 100%', 2000, 'CRITICAL');
      } else if (term.id === 'term-nacht-respawn') {
        seedMegaEnemiesForLayout(layoutRef.current);
        megaCombatRef.current.weaponGraceTimer = 2.5;
        try { ChiptuneAudio.playBulkheadClunk?.(); } catch {}
        showWhisper('BARRIERS RESTORED // MELEE BREACHERS RESPAWNED', 2200, 'CRITICAL');
        return;
      } else if (term.id === 'term-range-lance' || term.id === 'term-nacht-lance') {
        if (rangeArmedRef.current) {
          rangeArmedRef.current = false;
          setRangeArmed(false);
          megaWeaponRef.current.equipped = false;
          megaWeaponRef.current.equipAnim = 0;
          megaCombatRef.current.equipBoot = 0;
          megaCombatRef.current.weaponGraceTimer = 0;
          megaProjectilesRef.current = [];
          adsHeldRef.current = false;
          setIsAds(false);
          try {
            ChiptuneAudio.playBulkheadClunk?.();
          } catch {}
          showWhisper('TEST ARC-LANCE STOWED // WORK-LAMP ACTIVE', 2400, 'CRITICAL');
          return;
        }
        rangeArmedRef.current = true;
        setRangeArmed(true);
        megaWeaponRef.current.equipped = true;
        megaWeaponRef.current.equipAnim = 0.001;
        megaWeaponRef.current.charge = 8;
        megaWeaponRef.current.overheated = false;
        megaWeaponRef.current.overheatTimer = 0;
        megaCombatRef.current.hp = 100;
        megaCombatRef.current.hpRegenDelay = 0;
        megaCombatRef.current.hpRegenerating = false;
        megaCombatRef.current.equipBoot = 1.25;
        megaCombatRef.current.weaponGraceTimer = 4.5;
        try {
          ChiptuneAudio.playWeaponEquip?.();
        } catch {}
        showWhisper('TEST ARC-LANCE EQUIPPED // 4.5s GRACE WINDOW', 2800, 'CRITICAL');
        return;
      } else if (term.kind === 'WEAPON_CACHE') {
        if (!curStory.hasMegaWeapon) {
          patch.hasMegaWeapon = true;
          megaWeaponRef.current.equipped = true;
          megaWeaponRef.current.equipAnim = 0.001;
          megaWeaponRef.current.charge = 8;
          megaWeaponRef.current.overheated = false;
          megaWeaponRef.current.overheatTimer = 0;
          megaCombatRef.current.hp = 100;
          megaCombatRef.current.hpRegenDelay = 0;
          megaCombatRef.current.hpRegenerating = false;
          megaCombatRef.current.equipBoot = 1.35;
          megaCombatRef.current.weaponGraceTimer = 4.5;
          try {
            ChiptuneAudio.playWeaponEquip?.();
          } catch {}
          pushGvComm('GV // "Good. An arc-lance. Clear any legacy maintenance interference in your path."', 6800);
          showWhisper('ARC-LANCE MK-IV EQUIPPED // LMB OR [F] TO FIRE', 3600, 'CRITICAL');
        } else {
          try {
            ChiptuneAudio.playBulkheadClunk?.();
          } catch {}
        }
        return;
      } else if (term.unlockLayerId && liveGeoRef.current.layerId !== term.unlockLayerId) {
        const nextGeo = buildLiveGeoForLayer(layoutRef.current, term.unlockLayerId);
        if (nextGeo) {
          liveGeoRef.current = nextGeo;
          simRef.current.shiftStates = nextGeo.shiftStates;
          try {
            ChiptuneAudio.playBulkheadClunk?.();
            ChiptuneAudio.playStructuralShift?.(0, 0.55);
          } catch {}
          showWhisper('COUNTERWEIGHTS RELEASED // WEST RADIAL FOLD UNSEALED', 3600, 'CRITICAL');
        }
      }
      const nextStory = writeMegaStoryState(patch);
      setMegaStory(nextStory);
      setActiveTerminal(term);
      setTerminalEntryIdx(0);
      try {
        ChiptuneAudio.playTerminalBeep?.('open');
      } catch {}
    } else if (tgt.kind === 'EXIT') {
      triggerBulkheadOrExit(tgt.bulkhead);
    }
  }, [activateShrine, seedMegaEnemiesForLayout, showWhisper, triggerBulkheadOrExit]);

  const fireMegaWeapon = useCallback(() => {
    if (!layoutRef.current.megastructure) return;
    const isRange = layoutRef.current.id === 'mega-combat-test-range' || layoutRef.current.id === 'mega-nacht-test';
    if (!(isRange ? rangeArmedRef.current : megaStoryRef.current.hasMegaWeapon)) return;
    const c = megaCombatRef.current;
    const w = megaWeaponRef.current;
    if ((w.equipAnim ?? 1) < 0.82) return;
    if (c.fireCooldown > 0) return;
    if (w.overheated || w.charge < 1) {
      c.fireCooldown = 0.22;
      w.recoil = Math.max(w.recoil, 0.14);
      try {
        ChiptuneAudio.playArcLanceDryFire?.();
      } catch {}
      if (w.overheated) {
        const rem = Math.max(0.1, w.overheatTimer ?? 0).toFixed(1);
        showWhisper(`ARC-LANCE OVERHEATED // COOLING (${rem}s)`, 900, 'CRITICAL');
      }
      return;
    }

    w.charge = Math.max(0, w.charge - 1);
    w.fireFlash = 1.0;
    w.recoil = 1.0;
    c.fireCooldown = 0.31;
    c.crosshairBloom = Math.min(1, c.crosshairBloom + 0.72);
    c.rechargeAcc = 0;
    c.rechargeDelay = 0.55;
    try {
      ChiptuneAudio.playArcLanceFire?.();
    } catch {}

    // Firing the final cell (1 -> 0) trips the 4.0s thermal lockout
    if (w.charge === 0) {
      w.overheated = true;
      w.overheatDuration = 4.0;
      w.overheatTimer = 4.0;
      try {
        ChiptuneAudio.playArcLanceOverheat?.();
      } catch {}
      showWhisper('THERMAL OVERLOAD // 4.0s VENTING LOCKOUT', 2600, 'CRITICAL');
    }

    const cam = camRef.current;
    // Lock shot elevation to player's exact crosshair pitch BEFORE applying heavy plasma recoil climb
    const aimPitch = cam.pitch;
    const kickPitch = adsBlendRef.current > 0.45 ? 0.025 : 0.036;
    cam.pitch = Math.min(0.42, cam.pitch + kickPitch);
    c.recoilPitch = Math.min(0.088, c.recoilPitch + kickPitch);

    const dirX = Math.cos(cam.angle);
    const dirY = Math.sin(cam.angle);
    simRef.current.velX -= dirX * 0.55;
    simRef.current.velY -= dirY * 0.55;

    const eyeZ = cam.eyeZ ?? 0.5;
    const rightX = -dirY;
    const rightY = dirX;
    const curGrid = liveGeoRef.current.grid;
    const mwG = curGrid[0]?.length || 32;
    const mhG = curGrid.length || 32;

    // Point-blank safety: clamp spawn if flush against a wall or enemy
    let spawnDist = 0.72;
    for (let s = 1; s <= 4; s++) {
      const testD = (0.72 * s) / 4;
      const frac = testD / 0.72;
      const testX = cam.x + dirX * testD + rightX * (0.072 * frac);
      const testY = cam.y + dirY * testD + rightY * (0.072 * frac);
      const tgx = Math.floor(testX);
      const tgy = Math.floor(testY);
      const blocked =
        tgx < 0 || tgy < 0 || tgx >= mwG || tgy >= mhG || ((curGrid[tgy]?.[tgx] ?? 1) !== 0 && (curGrid[tgy]?.[tgx] ?? 1) !== 3);
      if (blocked) {
        spawnDist = Math.max(0.18, testD - 0.14);
        break;
      }
      const nearEnemy = megaEnemiesRef.current.some(
        (en) => en.state !== 'DEAD' && Math.hypot(en.x - testX, en.y - testY) < 0.38
      );
      if (nearEnemy) {
        spawnDist = Math.max(0.24, testD - 0.12);
        break;
      }
    }

    const dRatio = spawnDist / 0.72;
    const sx = cam.x + dirX * spawnDist + rightX * (0.072 * dRatio);
    const sy = cam.y + dirY * spawnDist + rightY * (0.072 * dRatio);
    const sz = eyeZ + aimPitch * spawnDist - 0.048 * dRatio;
    const range = 14.0;
    const tx = cam.x + dirX * range;
    const ty = cam.y + dirY * range;
    const tz = eyeZ + aimPitch * range;
    const hLen = Math.hypot(tx - sx, ty - sy) || 1;
    const speed = 26.0;
    megaProjectilesRef.current.push({
      id: `p-${performance.now()}-${Math.random()}`,
      owner: 'PLAYER',
      x: sx,
      y: sy,
      z: sz,
      vx: ((tx - sx) / hLen) * speed,
      vy: ((ty - sy) / hLen) * speed,
      vz: ((tz - sz) / hLen) * speed,
      life: 1.15,
    });
  }, [hasLineOfSight, showWhisper]);

  useEffect(() => {
    combatRangeActionsRef.current = {
      enter: enterCombatTestRange,
      enterNacht: enterNachtTest,
      respawn: () => seedMegaEnemiesForLayout(layoutRef.current),
      fire: fireMegaWeapon,
      interact: interactWithCurrentTarget,
      resetStory: resetMegaStoryAction,
    };
  }, [enterCombatTestRange, enterNachtTest, seedMegaEnemiesForLayout, fireMegaWeapon, interactWithCurrentTarget, resetMegaStoryAction]);

  const reseedEntities = useCallback(() => {
    setEntities(buildEntitiesForLayout(layout, layout.act || act));
    showWhisper('New vessel apparitions slip through the stone.');
    try {
      playSound('draw');
    } catch {}
  }, [layout, act, showWhisper]);

  const handleConfirmSwap = (deckIndex: number) => {
    if (!offeringEntity) return;
    const offered = offeringEntity.card;
    const replaced = masterDeck[deckIndex];
    onSwapDeckCard?.(deckIndex, offered);
    setEntities((prev) => prev.filter((e) => e.id !== offeringEntity.id));
    setOfferingEntity(null);
    showWhisper(
      replaced
        ? `Bound ${getCardDisplayName(offered.name)} in place of ${getCardDisplayName(replaced.name)}.`
        : `Bound ${getCardDisplayName(offered.name)} to your deck.`
    );
    try {
      playSound('victory');
    } catch {}
  };

  const handleGrantBones = () => {
    if (!activeShrine) return;
    onGrantStartingBones?.(2);
    setUsedShrineIds((prev) => new Set(prev).add(activeShrine.id));
    setActiveShrine(null);
    showWhisper('Bone Altar appeased — +2 starting Bones for your next duel.');
    try {
      playSound('victory');
    } catch {}
  };

  const handleBestowSigilOnCard = (deckIndex: number) => {
    if (!activeShrine) return;
    const target = masterDeck[deckIndex];
    if (!target) return;
    const available = BESTOWABLE_SIGILS.filter((s) => !(target.sigils || []).includes(s));
    const chosen = available[Math.floor(Math.random() * available.length)] || 'Unkillable';
    onBestowRandomSigil?.(deckIndex, chosen);
    setUsedShrineIds((prev) => new Set(prev).add(activeShrine.id));
    setActiveShrine(null);
    showWhisper(`Carved [${chosen}] onto ${getCardDisplayName(target.name)}.`);
    try {
      playSound('victory');
    } catch {}
  };

  // Global keyboard input handler (capture Escape for FPS sub-modals)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();

      if (k === 'escape') {
        if (showDepthSelector) {
          e.preventDefault();
          e.stopPropagation();
          setShowDepthSelector(false);
          resumePointerLock();
          return;
        }
        if (activeTerminal) {
          e.preventDefault();
          e.stopPropagation();
          setActiveTerminal(null);
          try {
            ChiptuneAudio.playTerminalBeep?.('close');
          } catch {}
          resumePointerLock();
          return;
        }
        if (offeringEntity) {
          e.preventDefault();
          e.stopPropagation();
          setOfferingEntity(null);
          resumePointerLock();
          return;
        }
        if (activeShrine) {
          e.preventDefault();
          e.stopPropagation();
          setActiveShrine(null);
          resumePointerLock();
          return;
        }
        if (mapExpanded) {
          e.preventDefault();
          e.stopPropagation();
          setMapExpanded(false);
          resumePointerLock();
          return;
        }
        return;
      }

      if (isPaused) return;

      // If a modal was just closed via Escape (which Chrome suppresses pointer-lock on), re-lock on first movement/action key
      if (
        wantResumeLockRef.current &&
        !activeTerminal &&
        !offeringEntity &&
        !activeShrine &&
        !mapExpanded &&
        !showDepthSelector &&
        k !== 'tab'
      ) {
        resumePointerLock();
      }

      if (activeTerminal) {
        if (e.key === 'ArrowLeft' || k === 'a') {
          e.preventDefault();
          e.stopPropagation();
          const len = activeTerminal.entries.length;
          if (len > 1) {
            setTerminalEntryIdx((idx) => (idx - 1 + len) % len);
            try {
              ChiptuneAudio.playTerminalBeep?.('scroll');
            } catch {}
          }
        } else if (e.key === 'ArrowRight' || k === 'd') {
          e.preventDefault();
          e.stopPropagation();
          const len = activeTerminal.entries.length;
          if (len > 1) {
            setTerminalEntryIdx((idx) => (idx + 1) % len);
            try {
              ChiptuneAudio.playTerminalBeep?.('scroll');
            } catch {}
          }
        }
        return;
      }

      if (layout.megastructure && megaDebugEnabledRef.current && !e.repeat && k === 'n') {
        if (!offeringEntity && !activeShrine && !mapExpanded) {
          e.preventDefault();
          e.stopPropagation();
          setShowDepthSelector((prev) => !prev);
          return;
        }
      }

      if ((k === 'm' || k === 'tab') && mode !== 'POST_BOSS') {
        if (!offeringEntity && !activeShrine && !showDepthSelector) {
          e.preventDefault();
          e.stopPropagation();
          setMapExpanded((prev) => !prev);
          return;
        }
      }

      if (offeringEntity || activeShrine || mapExpanded || showDepthSelector) return;

      if (layout.megastructure && megaDebugEnabledRef.current && !e.repeat) {
        if (k === 'j') {
          e.preventDefault();
          const nextVal = !megaDebugFlagsRef.current.showBoundaries;
          const next = { ...megaDebugFlagsRef.current, showBoundaries: nextVal };
          megaDebugFlagsRef.current = next;
          setMegaDebugFlags(next);
          showWhisper(`DEBUG [J] // BOUNDARIES ${nextVal ? 'ON' : 'OFF'}`, 2000, 'CRITICAL');
          return;
        }
        if (k === 'u') {
          e.preventDefault();
          const nextVal = !megaDebugFlagsRef.current.highlightStalker;
          const next = { ...megaDebugFlagsRef.current, highlightStalker: nextVal };
          megaDebugFlagsRef.current = next;
          setMegaDebugFlags(next);
          showWhisper(`DEBUG [U] // STALKER TRACKING ${nextVal ? 'ON' : 'OFF'}`, 2000, 'CRITICAL');
          return;
        }
        if (k === 'k') {
          e.preventDefault();
          const nextVal = !megaDebugFlagsRef.current.disableEnemies;
          const next = { ...megaDebugFlagsRef.current, disableEnemies: nextVal };
          megaDebugFlagsRef.current = next;
          setMegaDebugFlags(next);
          showWhisper(`DEBUG [K] // ENEMY AI ${nextVal ? 'FROZEN' : 'ACTIVE'}`, 2000, 'CRITICAL');
          return;
        }
        if (k === 'g') {
          e.preventDefault();
          const nextStory = writeMegaStoryState({ gvUploaded: false });
          setMegaStory(nextStory);
          setGvInstallAnim(false);
          showWhisper('DEBUG [G] // GV UPLINK RESET', 2200, 'CRITICAL');
          return;
        }
      }

      if (
        k === 'f' &&
        !e.repeat &&
        layout.megastructure &&
        ((layout.id === 'mega-combat-test-range' || layout.id === 'mega-nacht-test') ? rangeArmedRef.current : megaStoryRef.current.hasMegaWeapon) &&
        !modalPausedRef.current
      ) {
        e.preventDefault();
        fireMegaWeapon();
        return;
      }

      if (k === 'e' || k === ' ' || k === 'enter') {
        if (!e.repeat && interactTargetRef.current) {
          e.preventDefault();
          e.stopPropagation();
          interactWithCurrentTarget();
          return;
        }
        if (k === ' ' && layout.megastructure && !e.repeat) {
          e.preventDefault();
          jumpQueuedRef.current = true;
          return;
        }
      }

      if (k === 'r' && mode === 'SANDBOX' && !layout.megastructure && !e.repeat) {
        e.preventDefault();
        reseedEntities();
        return;
      }

      if (
        k === 'w' ||
        k === 'a' ||
        k === 's' ||
        k === 'd' ||
        k === 'shift' ||
        e.key === 'ArrowUp' ||
        e.key === 'ArrowDown' ||
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowRight'
      ) {
        e.preventDefault();
        keysRef.current.add(e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowRight' ? e.key : k);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keysRef.current.delete(k);
      keysRef.current.delete(e.key);
    };

    const onBlur = () => {
      keysRef.current.clear();
      dragLookRef.current.active = false;
    };

    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [offeringEntity, activeShrine, activeTerminal, mapExpanded, showDepthSelector, isPaused, mode, layout.megastructure, interactWithCurrentTarget, reseedEntities, showWhisper]);

  // Pointer Lock mouse look (scaled down during ADS zoom) & global pointerup/blur reset
  useEffect(() => {
    const onMouseMove = (e: MouseEvent) => {
      if (modalPausedRef.current) return;
      if (document.pointerLockElement === canvasRef.current) {
        const cam = camRef.current;
        const adsSens = 1 - adsBlendRef.current * 0.45;
        cam.angle += e.movementX * 0.0028 * adsSens;
        cam.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, cam.pitch - e.movementY * 0.0018 * adsSens));
      }
    };
    const onWindowPointerUp = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      if ((e.buttons & 1) === 0) dragLookRef.current.active = false;
      if (e.button === 2 || (e.buttons & 2) === 0) {
        if (adsHeldRef.current) {
          adsHeldRef.current = false;
          setIsAds(false);
        }
      }
    };
    const onWindowBlur = () => {
      dragLookRef.current.active = false;
      if (adsHeldRef.current) {
        adsHeldRef.current = false;
        setIsAds(false);
      }
    };
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('pointerup', onWindowPointerUp);
    window.addEventListener('pointercancel', onWindowPointerUp);
    window.addEventListener('blur', onWindowBlur);
    return () => {
      window.removeEventListener('blur', onWindowBlur);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('pointerup', onWindowPointerUp);
      window.removeEventListener('pointercancel', onWindowPointerUp);
    };
  }, []);

  // Draw crisp automap onto a given canvas (reused for corner minimap and expanded modal chart)
  const drawAutomapCanvas = useCallback(
    (targetCanvas: HTMLCanvasElement | null, fullMode: boolean) => {
      if (!targetCanvas) return;
      const mctx = targetCanvas.getContext('2d');
      if (!mctx) return;

      const W = targetCanvas.width;
      const H = targetCanvas.height;
      const vis = visitedRef.current;
      const activeGrid = liveGeoRef.current.grid;
      const mapH = activeGrid.length;
      const mapW = activeGrid[0]?.length || 1;
      const isZealotMap = !layout.megastructure && layout.id === 'post-boss-zealot';
      let drawMapW = mapW;
      if (isZealotMap) {
        const eastDiscovered = camRef.current.x >= 10.5 || vis.has('11,8');
        if (!eastDiscovered) {
          drawMapW = 11;
        } else {
          let maxVisitedX = Math.floor(camRef.current.x);
          for (const key of vis) {
            const comma = key.indexOf(',');
            if (comma > 0) {
              const vx = parseInt(key.slice(0, comma), 10);
              if (Number.isFinite(vx) && vx > maxVisitedX) maxVisitedX = vx;
            }
          }
          drawMapW = Math.min(mapW, Math.max(11, maxVisitedX + 2));
        }
      }
      const cellPx = Math.min((W - 16) / drawMapW, (H - 16) / mapH);
      const offX = (W - drawMapW * cellPx) * 0.5;
      const offY = (H - mapH * cellPx) * 0.5;

      mctx.clearRect(0, 0, W, H);
      mctx.fillStyle = fullMode ? 'rgba(9, 7, 9, 0.94)' : 'rgba(8, 7, 9, 0.86)';
      mctx.fillRect(0, 0, W, H);

      if (layout.megastructure) {
        const tSec = performance.now() * 0.001;
        mctx.imageSmoothingEnabled = false;
        mctx.fillStyle = '#090d12';
        mctx.fillRect(0, 0, W, H);

        const dbg = megaDebugFlagsRef.current;
        if (megaDebugEnabledRef.current && (dbg.showBoundaries || dbg.highlightStalker)) {
          const ag = liveGeoRef.current;
          const fh = ag.floorH;
          for (let y = 0; y < mapH; y++) {
            for (let x = 0; x < mapW; x++) {
              const cell = activeGrid[y][x];
              const cx = offX + x * cellPx;
              const cy = offY + y * cellPx;
              const cw = Math.ceil(cellPx);
              if (cell === 4) mctx.fillStyle = '#e2e8f0';
              else if (cell === 9) mctx.fillStyle = '#ef4444';
              else if (cell === 6) mctx.fillStyle = '#2dd4bf';
              else if (cell === 10) mctx.fillStyle = '#38bdf8';
              else if (isSolidDungeonTile(cell)) mctx.fillStyle = '#334155';
              else if (fh && (fh[y]?.[x] ?? 0) <= -5.5) mctx.fillStyle = '#05070a';
              else mctx.fillStyle = '#131b24';
              mctx.fillRect(cx, cy, cw, cw);
            }
          }
          if (dbg.showBoundaries) {
            for (const swp of ag.portalSwaps) {
              const x0 = Math.min(swp.x0, swp.x1);
              const x1 = Math.max(swp.x0, swp.x1) + 1;
              const y0 = Math.min(swp.y0, swp.y1);
              const y1 = Math.max(swp.y0, swp.y1) + 1;
              mctx.strokeStyle = '#22d3ee';
              mctx.lineWidth = 1.5;
              mctx.strokeRect(offX + x0 * cellPx, offY + y0 * cellPx, (x1 - x0) * cellPx, (y1 - y0) * cellPx);
            }
            for (const lp of ag.directionalLoops) {
              mctx.strokeStyle = '#f472b6';
              mctx.lineWidth = 1.2;
              mctx.beginPath();
              mctx.arc(offX + lp.centerX * cellPx, offY + lp.centerY * cellPx, lp.maxRadius * cellPx, 0, Math.PI * 2);
              mctx.stroke();
            }
            for (const tb of ag.turnBackZones) {
              mctx.strokeStyle = '#a78bfa';
              mctx.lineWidth = 1.2;
              mctx.beginPath();
              mctx.arc(offX + tb.centerX * cellPx, offY + tb.centerY * cellPx, tb.maxRadius * cellPx, 0, Math.PI * 2);
              mctx.stroke();
            }
            for (const shz of ag.shiftZones) {
              mctx.strokeStyle = '#fbbf24';
              mctx.lineWidth = 1.2;
              mctx.strokeRect(offX + shz.x * cellPx, offY + shz.y * cellPx, shz.w * cellPx, shz.h * cellPx);
            }
          }
          if (dbg.highlightStalker && stalkerEnabledRef.current && stalkerRef.current.active) {
            const st = stalkerRef.current;
            const stPx = offX + st.x * cellPx;
            const stPy = offY + st.y * cellPx;
            const pulse = 0.65 + 0.35 * Math.sin(tSec * 7);
            mctx.fillStyle = st.phase === 'DORMANT' ? 'rgba(148, 163, 184, 0.8)' : `rgba(239, 68, 68, ${pulse.toFixed(2)})`;
            mctx.beginPath();
            mctx.arc(stPx, stPy, Math.max(3, cellPx * 0.45), 0, Math.PI * 2);
            mctx.fill();
            mctx.strokeStyle = '#fef2f2';
            mctx.lineWidth = 1;
            mctx.stroke();
          }
          // Player arrow
          const px = offX + camRef.current.x * cellPx;
          const py = offY + camRef.current.y * cellPx;
          mctx.save();
          mctx.translate(px, py);
          mctx.rotate(camRef.current.angle);
          mctx.fillStyle = '#ffffff';
          mctx.beginPath();
          mctx.moveTo(5, 0);
          mctx.lineTo(-4, -3.5);
          mctx.lineTo(-2, 0);
          mctx.lineTo(-4, 3.5);
          mctx.closePath();
          mctx.fill();
          mctx.restore();
          mctx.fillStyle = '#67e8f9';
          mctx.font = fullMode ? 'bold 10px monospace' : 'bold 7.5px monospace';
          mctx.textAlign = 'left';
          mctx.fillText(
            `DBG [${ag.layerId}]${dbg.highlightStalker ? ` // ST:${stalkerEnabledRef.current ? stalkerRef.current.phase : 'OFF'}` : ''}`,
            6,
            fullMode ? 14 : 10
          );
          return;
        }

        // Crisp uncalibrated coordinate grid & center reticle crosshairs
        const step = fullMode ? 24 : 16;
        const cx = Math.floor(W * 0.5);
        const cy = Math.floor(H * 0.5);
        mctx.fillStyle = 'rgba(100, 116, 139, 0.14)';
        for (let gx = cx % step; gx < W; gx += step) {
          mctx.fillRect(Math.floor(gx), 0, 1, H);
        }
        for (let gy = cy % step; gy < H; gy += step) {
          mctx.fillRect(0, Math.floor(gy), W, 1);
        }

        // Pixel-stepped dead telemetry pulse box + axis ticks
        const maxHalf = Math.floor(Math.min(W, H) * 0.42);
        const sweepR = Math.floor(((tSec * 0.35) % 1) * maxHalf);
        const ringAlpha = (0.30 * (1 - sweepR / Math.max(1, maxHalf))).toFixed(2);
        mctx.fillStyle = `rgba(148, 163, 184, ${ringAlpha})`;
        if (sweepR > 2) {
          mctx.fillRect(cx - sweepR, cy - sweepR, sweepR * 2, 1);
          mctx.fillRect(cx - sweepR, cy + sweepR, sweepR * 2, 1);
          mctx.fillRect(cx - sweepR, cy - sweepR, 1, sweepR * 2);
          mctx.fillRect(cx + sweepR, cy - sweepR, 1, sweepR * 2);
        }

        // Integer-snapped interference noise ticks
        const tickCount = fullMode ? 48 : 18;
        mctx.fillStyle = 'rgba(148, 163, 184, 0.24)';
        for (let k = 0; k < tickCount; k++) {
          const seed = Math.floor(tSec * 9) * 31 + k * 97;
          const nx = ((Math.sin(seed * 12.9898) * 43758.5453) % 1 + 1) % 1;
          const ny = ((Math.sin(seed * 78.233) * 43758.5453) % 1 + 1) % 1;
          mctx.fillRect(Math.floor(nx * W), Math.floor(ny * H), fullMode ? 3 : 2, 1);
        }

        // Centered heading arrow rotated by cam.angle + unreliable compassBias
        const ang = camRef.current.angle + simRef.current.compassBias;
        mctx.save();
        mctx.translate(cx, cy);
        mctx.rotate(ang);
        mctx.fillStyle = '#cbd5e1';
        mctx.beginPath();
        mctx.moveTo(6, 0);
        mctx.lineTo(-4, -4);
        mctx.lineTo(-2, 0);
        mctx.lineTo(-4, 4);
        mctx.closePath();
        mctx.fill();
        mctx.restore();

        // Subtle integer scanlines & dead signal header
        mctx.fillStyle = 'rgba(0, 0, 0, 0.26)';
        for (let sy = 0; sy < H; sy += 3) {
          mctx.fillRect(0, sy, W, 1);
        }
        mctx.fillStyle = 'rgba(220, 38, 38, 0.78)';
        mctx.font = fullMode ? 'bold 11px monospace' : 'bold 8px monospace';
        mctx.textAlign = 'center';
        mctx.fillText(fullMode ? 'NO CARTOGRAPHY SIGNAL // LAYER DESYNC' : 'SIGNAL // LOST', cx, fullMode ? 22 : 12);
        return;
      }

      const showAll = mode === 'POST_BOSS' || wayfinderRef.current;

      for (let y = 0; y < mapH; y++) {
        for (let x = 0; x < drawMapW; x++) {
          const explored = isZealotMap && x >= 11 ? vis.has(`${x},${y}`) : showAll || vis.has(`${x},${y}`);
          if (!explored) continue;
          const cellVal = activeGrid[y][x];
          const cx = offX + x * cellPx;
          const cy = offY + y * cellPx;
          if (cellVal === 9) {
            mctx.fillStyle = '#ef4444';
            mctx.fillRect(cx, cy, Math.ceil(cellPx), Math.ceil(cellPx));
          } else if (isSolidDungeonTile(cellVal)) {
            mctx.fillStyle = 'rgba(28, 25, 28, 0.95)';
            mctx.fillRect(cx, cy, Math.ceil(cellPx), Math.ceil(cellPx));
          } else {
            mctx.fillStyle = theme.isBossSanctum ? 'rgba(88, 72, 62, 0.42)' : 'rgba(72, 66, 60, 0.36)';
            mctx.fillRect(cx, cy, Math.ceil(cellPx), Math.ceil(cellPx));
            if (solidScenery.has(`${x},${y}`)) {
              mctx.fillStyle = 'rgba(130, 122, 114, 0.45)';
              mctx.fillRect(cx + cellPx * 0.25, cy + cellPx * 0.25, cellPx * 0.5, cellPx * 0.5);
            }
          }
        }
      }

      // Shrines
      for (const sh of layout.shrines || []) {
        const key = `${sh.x},${sh.y}`;
        if (!showAll && !vis.has(key)) continue;
        const spent = usedShrinesRef.current.has(sh.id);
        const cx = offX + (sh.x + 0.5) * cellPx;
        const cy = offY + (sh.y + 0.5) * cellPx;
        mctx.fillStyle = spent ? '#57534e' : sh.kind === 'WAYFINDER_BRAZIER' ? '#38bdf8' : '#fbbf24';
        mctx.beginPath();
        mctx.arc(cx, cy, Math.max(2, cellPx * 0.26), 0, Math.PI * 2);
        mctx.fill();
      }

      // Living entities
      for (const ent of entitiesRef.current) {
        const key = `${ent.x},${ent.y}`;
        if (!showAll && !vis.has(key)) continue;
        const cx = offX + (ent.x + 0.5) * cellPx;
        const cy = offY + (ent.y + 0.5) * cellPx;
        mctx.fillStyle = ent.featured ? '#f59e0b' : '#f43f5e';
        mctx.beginPath();
        mctx.arc(cx, cy, Math.max(2, cellPx * 0.28), 0, Math.PI * 2);
        mctx.fill();
      }

      // Exit portal icon
      {
        const ex = offX + (layout.exit.x + 0.5) * cellPx;
        const ey = offY + (layout.exit.y + 0.5) * cellPx;
        const known = showAll || vis.has(`${layout.exit.x},${layout.exit.y}`);
        if (known) {
          mctx.fillStyle = theme.portalStroke;
          mctx.beginPath();
          mctx.moveTo(ex, ey - cellPx * 0.38);
          mctx.lineTo(ex + cellPx * 0.34, ey);
          mctx.lineTo(ex, ey + cellPx * 0.38);
          mctx.lineTo(ex - cellPx * 0.34, ey);
          mctx.closePath();
          mctx.fill();
        }
      }

      // Continuous Player Dot + Translucent FOV Cone
      const px = offX + camRef.current.x * cellPx;
      const py = offY + camRef.current.y * cellPx;
      const ang = camRef.current.angle;
      const fovLen = cellPx * 2.6;
      const halfFov = 0.62;

      mctx.fillStyle = 'rgba(244, 213, 141, 0.22)';
      mctx.beginPath();
      mctx.moveTo(px, py);
      mctx.arc(px, py, fovLen, ang - halfFov, ang + halfFov);
      mctx.closePath();
      mctx.fill();

      // Player triangle chevron
      mctx.save();
      mctx.translate(px, py);
      mctx.rotate(ang);
      mctx.fillStyle = '#fef3c7';
      mctx.strokeStyle = '#181412';
      mctx.lineWidth = 1.2;
      const r = Math.max(3, cellPx * 0.34);
      mctx.beginPath();
      mctx.moveTo(r * 1.15, 0);
      mctx.lineTo(-r * 0.85, -r * 0.72);
      mctx.lineTo(-r * 0.45, 0);
      mctx.lineTo(-r * 0.85, r * 0.72);
      mctx.closePath();
      mctx.fill();
      mctx.stroke();
      mctx.restore();
    },
    [grid, layout, mode, solidScenery, theme.isBossSanctum, theme.portalStroke]
  );

  // Redraw expanded modal map cleanly when opened or discovered
  useEffect(() => {
    if (mapExpanded) {
      drawAutomapCanvas(expandedMapCanvasRef.current, true);
    }
  }, [mapExpanded, drawAutomapCanvas]);

  // Primary 60 FPS Simulation + Raycaster + HUD Canvas Loop
  useEffect(() => {
    let rafId = 0;

    const getOrLoadLayer = (targetLayerId: string): LiveGeoState | null => {
      const existing = layerCacheRef.current.get(targetLayerId);
      if (existing) return existing;
      if (!layout.megaLayers?.[targetLayerId]) return null;
      const built = buildLiveGeoForLayer(layout, targetLayerId);
      layerCacheRef.current.set(targetLayerId, built);
      return built;
    };

    const isCircleBlockedOnGeo = (
      geo: LiveGeoState,
      cx: number,
      cy: number,
      eyeZVal: number
    ): boolean => {
      const g = geo.grid;
      const mw = g[0].length;
      const mh = g.length;
      const gx0 = Math.floor(cx - PLAYER_RADIUS);
      const gx1 = Math.floor(cx + PLAYER_RADIUS);
      const gy0 = Math.floor(cy - PLAYER_RADIUS);
      const gy1 = Math.floor(cy + PLAYER_RADIUS);

      for (let gy = gy0; gy <= gy1; gy++) {
        for (let gx = gx0; gx <= gx1; gx++) {
          if (isGridWall(g, gx, gy, layout.wrapAround)) {
            if (circleIntersectsBox(cx, cy, PLAYER_RADIUS, gx, gy, gx + 1, gy + 1)) {
              return true;
            }
          } else if (geo.floorH) {
            const wx = ((gx % mw) + mw) % mw;
            const wy = ((gy % mh) + mh) % mh;
            const tileH = geo.floorH[wy][wx];
            const footZ = eyeZVal - 0.5;
            if (tileH - footZ > 0.48) {
              if (circleIntersectsBox(cx, cy, PLAYER_RADIUS, gx, gy, gx + 1, gy + 1)) {
                const curX = camRef.current.x;
                const curY = camRef.current.y;
                if (circleIntersectsBox(curX, curY, PLAYER_RADIUS, gx, gy, gx + 1, gy + 1)) {
                  const boxCx = gx + 0.5;
                  const boxCy = gy + 0.5;
                  const curDistSq = (curX - boxCx) ** 2 + (curY - boxCy) ** 2;
                  const nextDistSq = (cx - boxCx) ** 2 + (cy - boxCy) ** 2;
                  if (nextDistSq >= curDistSq) {
                    continue;
                  }
                }
                return true;
              }
            }
          }
          const scKey = layout.wrapAround
            ? `${((gx % mw) + mw) % mw},${((gy % mh) + mh) % mh}`
            : `${gx},${gy}`;
          if (geo.solidScenery.has(scKey)) {
            const dx = cx - (gx + 0.5);
            const dy = cy - (gy + 0.5);
            const minSep = PLAYER_RADIUS + 0.25;
            if (dx * dx + dy * dy < minSep * minSep) return true;
          }
        }
      }

      for (const sh of layout.shrines || []) {
        if (usedShrinesRef.current.has(sh.id)) continue;
        const dx = cx - (sh.x + 0.5);
        const dy = cy - (sh.y + 0.5);
        const minSep = PLAYER_RADIUS + 0.24;
        if (dx * dx + dy * dy < minSep * minSep) return true;
      }

      if (layout.id === 'mega-nacht-test') {
        for (const b of nachtBarriersRef.current) {
          if (circleIntersectsBox(cx, cy, PLAYER_RADIUS, b.x, b.y, b.x + 1, b.y + 1)) return true;
        }
      }

      for (const ent of entitiesRef.current) {
        const dx = cx - (ent.x + 0.5);
        const dy = cy - (ent.y + 0.5);
        const minSep = PLAYER_RADIUS + 0.27;
        if (dx * dx + dy * dy < minSep * minSep) return true;
      }

      return false;
    };

    const isCircleBlocked = (cx: number, cy: number): boolean =>
      isCircleBlockedOnGeo(liveGeoRef.current, cx, cy, camRef.current.eyeZ ?? 0.5);

    const step = (now: number) => {
      const perfOn = isPerfOverlayEnabled();
      fpsPerfProbe.enabled = perfOn;
      const perfT0 = perfOn ? performance.now() : 0;
      const cam = camRef.current;
      const sim = simRef.current;
      let activeGeo = liveGeoRef.current;
      const dt = Math.min(0.05, Math.max(0.001, (now - cam.lastTick) / 1000));

      const wrapCoord = (v: number, size: number) => ((v % size) + size) % size;
      const wrapDelta = (d: number, size: number) => {
        let r = d % size;
        if (r > size * 0.5) r -= size;
        else if (r < -size * 0.5) r += size;
        return r;
      };

      if (!modalPausedRef.current && !sim.exited) {
        const keys = keysRef.current;
        const joy = joyVecRef.current;

        const turnLeft = keys.has('ArrowLeft');
        const turnRight = keys.has('ArrowRight');
        if (turnLeft) cam.angle -= KEY_TURN_SPEED * dt;
        if (turnRight) cam.angle += KEY_TURN_SPEED * dt;

        let forwardIn = (keys.has('w') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('s') || keys.has('ArrowDown') ? 1 : 0);
        let strafeIn = (keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0);

        if (Math.abs(joy.x) > 0.08 || Math.abs(joy.y) > 0.08) {
          forwardIn -= joy.y;
          strafeIn += joy.x;
        }

        const inMag = Math.hypot(forwardIn, strafeIn);
        if (inMag > 1) {
          forwardIn /= inMag;
          strafeIn /= inMag;
        }

        const isSprinting = keys.has('shift');
        const maxSpeed = isSprinting ? SPRINT_SPEED : WALK_SPEED;

        let dirX = Math.cos(cam.angle);
        let dirY = Math.sin(cam.angle);
        let rightX = -dirY;
        let rightY = dirX;

        const desiredVx = (dirX * forwardIn + rightX * strafeIn) * maxSpeed;
        const desiredVy = (dirY * forwardIn + rightY * strafeIn) * maxSpeed;

        const accelLerp = inMag > 0.05 ? 1 - Math.exp(-18 * dt) : 1 - Math.exp(-14 * dt);
        sim.velX += (desiredVx - sim.velX) * accelLerp;
        sim.velY += (desiredVy - sim.velY) * accelLerp;

        // Sub-step continuous collision, wall sliding & signed-distance portal crossing
        const totalDx = sim.velX * dt;
        const totalDy = sim.velY * dt;
        const subSteps = Math.max(1, Math.ceil(Math.hypot(totalDx, totalDy) / 0.06));
        let curSubDx = totalDx / subSteps;
        let curSubDy = totalDy / subSteps;
        let movedDist = 0;

        for (let s = 0; s < subSteps; s++) {
          const stepPrevX = cam.x;
          const stepPrevY = cam.y;
          if (Math.abs(curSubDx) > 1e-6) {
            if (!isCircleBlocked(cam.x + curSubDx, cam.y)) {
              cam.x += curSubDx;
            } else {
              sim.velX = 0;
            }
          }
          if (Math.abs(curSubDy) > 1e-6) {
            if (!isCircleBlocked(cam.x, cam.y + curSubDy)) {
              cam.y += curSubDy;
            } else {
              sim.velY = 0;
            }
          }
          movedDist += Math.hypot(cam.x - stepPrevX, cam.y - stepPrevY);

          if ((layout.megastructure || activeGeo.portalSwaps.length > 0) && activeGeo.portalSwaps.length > 0) {
            if (sim.portalLatchBox) {
              const b = sim.portalLatchBox;
              if (cam.x < b.x0 || cam.x > b.x1 || cam.y < b.y0 || cam.y > b.y1) {
                sim.portalLatchBox = null;
              }
            }
            for (const p of activeGeo.portalSwaps) {
              if (p.visualPlane) {
                const hit = testSegmentPlaneCrossing(stepPrevX, stepPrevY, cam.x, cam.y, p.visualPlane, 0.12);
                if (!hit.crossed) continue;

                let effectiveTargetLayerId = p.targetLayerId;
                let effectiveOffsetZ = p.offsetZ ?? 0;
                if (p.id === 'penrose-spiral-wrap') {
                  helixPassCountRef.current += 1;
                  if (helixPassCountRef.current >= 3) {
                    helixPassCountRef.current = 0;
                    effectiveTargetLayerId = '04-DESC';
                    effectiveOffsetZ = 0;
                    try {
                      ChiptuneAudio.playBulkheadClunk?.();
                      ChiptuneAudio.playStructuralShift?.(0, 0.55);
                    } catch {}
                    showWhisper('HELIX INVERSION // SPIRAL REVERSED — KEEP DESCENDING', 3800, 'CRITICAL');
                  }
                } else if (p.id === 'penrose-spiral-wrap-desc') {
                  helixPassCountRef.current += 1;
                  if (helixPassCountRef.current >= 2) {
                    helixPassCountRef.current = 0;
                    effectiveTargetLayerId = '04-OPEN';
                    effectiveOffsetZ = 0;
                    try {
                      ChiptuneAudio.playBulkheadClunk?.();
                      ChiptuneAudio.playStructuralShift?.(0, 0.65);
                    } catch {}
                    showWhisper('APEX CROWN UNSEALED // NORTH STAIRWELL ACTIVE', 4000, 'CRITICAL');
                  }
                }

                const nextGeo =
                  effectiveTargetLayerId === 'zealot-base' || !layout.megaLayers?.[effectiveTargetLayerId]
                    ? activeGeo
                    : getOrLoadLayer(effectiveTargetLayerId);
                if (!nextGeo) continue;

                const dst = resolveExitPlane(p.visualPlane, p.exitPlane, p.offsetX ?? 0, p.offsetY ?? 0);
                const tr = computePortalTransform(p.visualPlane, dst, effectiveOffsetZ);
                let nx = applyPortalX(tr, cam.x, cam.y);
                let ny = applyPortalY(tr, cam.x, cam.y);

                // Push slightly past destination threshold along dst.dir so float rounding never straddles exit plane
                if (dst.axis === 'X') {
                  if ((dst.coord - nx) * dst.dir > -0.006) nx = dst.coord + 0.008 * dst.dir;
                  if (dst.maxSpan - dst.minSpan >= 0.56) {
                    ny = Math.max(dst.minSpan + 0.26, Math.min(dst.maxSpan - 0.26, ny));
                  }
                } else {
                  if ((dst.coord - ny) * dst.dir > -0.006) ny = dst.coord + 0.008 * dst.dir;
                  if (dst.maxSpan - dst.minSpan >= 0.56) {
                    nx = Math.max(dst.minSpan + 0.26, Math.min(dst.maxSpan - 0.26, nx));
                  }
                }

                const nMw = nextGeo.grid[0].length;
                const nMh = nextGeo.grid.length;
                if (layout.wrapAround) {
                  nx = wrapCoord(nx, nMw);
                  ny = wrapCoord(ny, nMh);
                }
                const nextEyeZ = (cam.eyeZ ?? 0.5) + effectiveOffsetZ;
                if (isCircleBlockedOnGeo(nextGeo, nx, ny, nextEyeZ)) {
                  const midSpan = (dst.minSpan + dst.maxSpan) * 0.5;
                  const fbX = dst.axis === 'X' ? dst.coord + 0.28 * dst.dir : midSpan;
                  const fbY = dst.axis === 'Y' ? dst.coord + 0.28 * dst.dir : midSpan;
                  if (!isCircleBlockedOnGeo(nextGeo, fbX, fbY, nextEyeZ)) {
                    nx = fbX;
                    ny = fbY;
                  } else {
                    continue;
                  }
                }

                const nGx = Math.max(0, Math.min(nMw - 1, Math.floor(nx)));
                const nGy = Math.max(0, Math.min(nMh - 1, Math.floor(ny)));
                const targetGroundH = nextGeo.floorH ? nextGeo.floorH[nGy]?.[nGx] ?? 0 : 0;
                if (targetGroundH <= -5.5) continue;

                liveGeoRef.current = nextGeo;
                activeGeo = nextGeo;
                sim.shiftStates = nextGeo.shiftStates;
                cam.x = nx;
                cam.y = ny;
                cam.eyeZ = nextEyeZ;
                sim.velZ = 0;
                sim.lastSafeX = nx;
                sim.lastSafeY = ny;
                sim.lastSafeZ = targetGroundH + 0.5;
                if (tr.rotSteps !== 0) {
                  const dAngle = tr.rotSteps * (Math.PI * 0.5);
                  cam.angle += dAngle;
                  if (rendererStateRef.current) {
                    rendererStateRef.current.prevAngle += dAngle;
                  }
                  const rvx = rotateVecX(sim.velX, sim.velY, tr.rotSteps);
                  const rvy = rotateVecY(sim.velX, sim.velY, tr.rotSteps);
                  sim.velX = rvx;
                  sim.velY = rvy;
                  const rdx = rotateVecX(curSubDx, curSubDy, tr.rotSteps);
                  const rdy = rotateVecY(curSubDx, curSubDy, tr.rotSteps);
                  curSubDx = rdx;
                  curSubDy = rdy;
                  dirX = Math.cos(cam.angle);
                  dirY = Math.sin(cam.angle);
                  rightX = -dirY;
                  rightY = dirX;
                }
                if (!p.silent) {
                  try {
                    ChiptuneAudio.playStructuralShift?.(0, 0.35);
                  } catch {}
                }
                if (p.telemetryElevOverride) {
                  sim.elevOverrideText = p.telemetryElevOverride;
                  sim.elevOverrideUntil = now + 7000;
                }
                if (p.telemetryText) {
                  showWhisper(p.telemetryText, 4800, 'CRITICAL');
                }
                break;
              } else {
                // Non-visual blind-corner box portals (Sector 02 scale corridors) — works any walk/look angle
                if (sim.portalLatchBox) continue;
                if (cam.x < p.x0 || cam.x > p.x1 || cam.y < p.y0 || cam.y > p.y1) continue;

                const nextGeo =
                  p.targetLayerId === 'zealot-base' || !layout.megaLayers?.[p.targetLayerId]
                    ? activeGeo
                    : getOrLoadLayer(p.targetLayerId);
                if (!nextGeo) continue;
                const nMw = nextGeo.grid[0].length;
                const nMh = nextGeo.grid.length;
                const nx = layout.wrapAround
                  ? wrapCoord(cam.x + (p.offsetX ?? 0), nMw)
                  : cam.x + (p.offsetX ?? 0);
                const ny = layout.wrapAround
                  ? wrapCoord(cam.y + (p.offsetY ?? 0), nMh)
                  : cam.y + (p.offsetY ?? 0);
                const nGx = Math.max(0, Math.min(nMw - 1, Math.floor(nx)));
                const nGy = Math.max(0, Math.min(nMh - 1, Math.floor(ny)));
                const targetGroundH = nextGeo.floorH ? nextGeo.floorH[nGy]?.[nGx] ?? 0 : 0;
                if (targetGroundH <= -5.5) continue;
                const nextEyeZ = (cam.eyeZ ?? 0.5) + (p.offsetZ ?? 0);
                if (isCircleBlockedOnGeo(nextGeo, nx, ny, nextEyeZ)) continue;

                liveGeoRef.current = nextGeo;
                activeGeo = nextGeo;
                sim.shiftStates = nextGeo.shiftStates;
                cam.x = nx;
                cam.y = ny;
                cam.eyeZ = nextEyeZ;
                sim.velZ = 0;
                sim.lastSafeX = nx;
                sim.lastSafeY = ny;
                sim.lastSafeZ = targetGroundH + 0.5;
                const hasCoordShift = (p.offsetX ?? 0) !== 0 || (p.offsetY ?? 0) !== 0;
                sim.portalLatchBox = hasCoordShift
                  ? { x0: nx - 0.35, y0: ny - 0.35, x1: nx + 0.35, y1: ny + 0.35 }
                  : { x0: p.x0 - 0.06, y0: p.y0 - 0.06, x1: p.x1 + 0.06, y1: p.y1 + 0.06 };
                if (!p.silent) {
                  try {
                    ChiptuneAudio.playStructuralShift?.(0, 0.35);
                  } catch {}
                }
                if (p.telemetryElevOverride) {
                  sim.elevOverrideText = p.telemetryElevOverride;
                  sim.elevOverrideUntil = now + 7000;
                }
                if (p.telemetryText) {
                  showWhisper(p.telemetryText, 4800, 'CRITICAL');
                }
                break;
              }
            }
          }
        }

        if (layout.wrapAround) {
          const mapW = activeGeo.grid[0].length;
          const mapH = activeGeo.grid.length;
          if (cam.x < 0) cam.x += mapW;
          else if (cam.x >= mapW) cam.x -= mapW;
          if (cam.y < 0) cam.y += mapH;
          else if (cam.y >= mapH) cam.y -= mapH;
        }
        const speedNow = movedDist / dt;
        cam.moveSpeedNorm = Math.min(1.4, speedNow / WALK_SPEED);
        cam.strafeTilt = -strafeIn * 0.011;

        if (movedDist > 0.002) {
          if (!hasMovedRef.current && speedNow > 0.4) {
            hasMovedRef.current = true;
            setHasMovedOnce(true);
          }
          sim.stridePhase += movedDist * 3.85;
          cam.bobOffsetY = Math.sin(sim.stridePhase) * (isSprinting ? 7.2 : 5.2) * Math.min(1, cam.moveSpeedNorm);
          const nextStepIdx = Math.floor(sim.stridePhase / Math.PI);
          if (nextStepIdx !== sim.stepIndex) {
            sim.stepIndex = nextStepIdx;
            try {
              if (layout.megastructure) {
                ChiptuneAudio.playConcreteStep?.(0.86 + Math.random() * 0.24);
              } else {
                ChiptuneAudio.playWoodTick(0.84 + Math.random() * 0.14);
              }
            } catch {}
          }
        } else {
          cam.bobOffsetY = (cam.bobOffsetY || 0) * Math.exp(-10 * dt);
          cam.moveSpeedNorm = 0;
        }

        // Zealot Post-Boss Secret Hallway: Standing inside West or East wing holding Red Colossus + Kraken + Tadpole unseals Bulkhead 00
        if (
          layout.id === 'post-boss-zealot' &&
          hasZealotTriadRef.current &&
          !zealotDoorRef.current &&
          (cam.x <= 7.5 || cam.x >= 17.5) &&
          cam.y >= 7.8 &&
          cam.y <= 9.2
        ) {
          const doorX = cam.x < 12 ? 6 : 18;
          zealotDoorRef.current = { x: doorX, y: 7 };
          activeGeo.grid[7][doorX] = 9;
          activeGeo.bulkheads = [
            {
              id: 'zealot-mega-breach',
              x: doorX,
              y: 8,
              wallX: doorX,
              wallY: 7,
              label: 'BULKHEAD 00 // UNMAPPED DESCENDANT SHAFT',
              role: 'DESCENT_B',
              targetDepth: 0,
            },
          ];
          try {
            ChiptuneAudio.playBulkheadClunk?.();
            ChiptuneAudio.playStructuralShift?.(0, 0.55);
          } catch {}
          showWhisper(
            'VESSEL RESONANCE DETECTED [RED COLOSSUS · KRAKEN · TADPOLE] — BULKHEAD UNSEALED ON NORTH WALL',
            6000,
            'CRITICAL'
          );
        }

        // MyHouse-style Directional Winding Loop (Sector 01 CCW Pier Swap)
        if (layout.megastructure && activeGeo.directionalLoops.length > 0) {
          const curMw = activeGeo.grid[0].length;
          const curMh = activeGeo.grid.length;
          const isPointInUnoccludedFov = (geo: LiveGeoState, px: number, py: number): boolean => {
            const gw = geo.grid[0].length;
            const gh = geo.grid.length;
            const dx = wrapDelta(px - cam.x, gw);
            const dy = wrapDelta(py - cam.y, gh);
            const d = Math.hypot(dx, dy);
            if (d > 14.5) return false;
            if (d < 0.05) return true;
            const dot = (dx * dirX + dy * dirY) / d;
            if (dot < 0.38) return false;
            const steps = Math.max(1, Math.ceil(d / 0.3));
            const camEye = cam.eyeZ ?? 0.5;
            for (let i = 1; i < steps; i++) {
              const f = i / steps;
              const sx = ((Math.floor(cam.x + dx * f) % gw) + gw) % gw;
              const sy = ((Math.floor(cam.y + dy * f) % gh) + gh) % gh;
              if (isSolidDungeonTile(geo.grid[sy][sx])) return false;
              if (geo.floorH && geo.floorH[sy][sx] > camEye + 0.35) return false;
            }
            return true;
          };

          for (const loop of activeGeo.directionalLoops) {
            let entry = loopWindingRef.current.get(loop.id);
            if (!entry) {
              entry = { lastAngle: Number.NaN, accum: 0, triggered: false };
              loopWindingRef.current.set(loop.id, entry);
            }
            if (entry.triggered) continue;

            const ldx = wrapDelta(cam.x - loop.centerX, curMw);
            const ldy = wrapDelta(cam.y - loop.centerY, curMh);
            const distCenter = Math.hypot(ldx, ldy);
            if (distCenter >= loop.minRadius && distCenter <= loop.maxRadius) {
              const ang = Math.atan2(ldy, ldx);
              if (!Number.isNaN(entry.lastAngle)) {
                const dAng = normalizeAngleDiff(ang, entry.lastAngle);
                if (Math.sign(dAng) === loop.triggerSign) {
                  entry.accum = Math.min(Math.PI * 1.6, entry.accum + Math.abs(dAng));
                } else if (Math.abs(dAng) > 0.001) {
                  entry.accum = Math.max(0, entry.accum - Math.abs(dAng) * 0.85);
                }
              }
              entry.lastAngle = ang;
            } else {
              entry.lastAngle = Number.NaN;
              entry.accum = Math.max(0, entry.accum - dt * 0.15);
            }

            if (entry.accum >= loop.requiredAngle) {
              const nextGeo = getOrLoadLayer(loop.targetLayerId);
              if (!nextGeo) continue;
              if (isCircleBlockedOnGeo(nextGeo, cam.x, cam.y, cam.eyeZ ?? 0.5)) continue;

              const curGx = ((Math.floor(cam.x) % curMw) + curMw) % curMw;
              const curGy = ((Math.floor(cam.y) % curMh) + curMh) % curMh;
              const curTileH = activeGeo.floorH ? activeGeo.floorH[curGy]?.[curGx] ?? 0 : 0;
              const nextTileH = nextGeo.floorH ? nextGeo.floorH[curGy]?.[curGx] ?? 0 : 0;
              if (Math.abs(nextTileH - curTileH) > 0.3) continue;

              if (isPointInUnoccludedFov(activeGeo, loop.mutX, loop.mutY)) continue;
              if (
                loop.targetLayerId === '01-B' &&
                (isPointInUnoccludedFov(activeGeo, 11.5, 11.5) ||
                  isPointInUnoccludedFov(activeGeo, 11.5, 16.0) ||
                  isPointInUnoccludedFov(activeGeo, 11.5, 20.0))
              ) {
                continue;
              }

              entry.triggered = true;
              liveGeoRef.current = nextGeo;
              activeGeo = nextGeo;
              sim.shiftStates = nextGeo.shiftStates;
              const mDx = wrapDelta(loop.mutX - cam.x, curMw);
              const mDy = wrapDelta(loop.mutY - cam.y, curMh);
              const mDist = Math.max(0.1, Math.hypot(mDx, mDy));
              const pan = Math.max(-0.85, Math.min(0.85, (mDx * rightX + mDy * rightY) / mDist));
              try {
                ChiptuneAudio.playStructuralShift?.(pan, 0.36);
              } catch {}
              break;
            }
          }
        }

        // Antichamber-style Recursion Turn-Back Puzzle (turn around > 130deg repeatedly to break infinite loop)
        if (layout.megastructure && activeGeo.turnBackZones.length > 0) {
          const curMw = activeGeo.grid[0].length;
          const curMh = activeGeo.grid.length;
          for (const tb of activeGeo.turnBackZones) {
            let entry = turnBackStateRef.current.get(tb.id);
            if (!entry) {
              entry = { anchorAngle: cam.angle, walkDist: 0, reversals: 0, triggered: false };
              turnBackStateRef.current.set(tb.id, entry);
            }
            if (entry.triggered) continue;

            const tdx = wrapDelta(cam.x - tb.centerX, curMw);
            const tdy = wrapDelta(cam.y - tb.centerY, curMh);
            const distCenter = Math.hypot(tdx, tdy);
            if (distCenter < tb.minRadius || distCenter > tb.maxRadius) continue;
            if (
              tb.x0 !== undefined &&
              tb.x1 !== undefined &&
              tb.y0 !== undefined &&
              tb.y1 !== undefined &&
              (cam.x < tb.x0 || cam.x > tb.x1 || cam.y < tb.y0 || cam.y > tb.y1)
            ) {
              entry.walkDist = 0;
              continue;
            }

            entry.walkDist += movedDist;
            if (entry.walkDist >= 1.2 && Math.abs(normalizeAngleDiff(cam.angle, entry.anchorAngle)) >= Math.PI * 0.72) {
              entry.reversals += 1;
              entry.anchorAngle = cam.angle;
              entry.walkDist = 0;
              try {
                ChiptuneAudio.playBulkheadClunk?.();
              } catch {}
            }

            if (entry.reversals >= tb.requiredReversals) {
              const nextGeo = getOrLoadLayer(tb.targetLayerId);
              if (!nextGeo) continue;
              if (isCircleBlockedOnGeo(nextGeo, cam.x, cam.y, cam.eyeZ ?? 0.5)) continue;
              entry.triggered = true;
              liveGeoRef.current = nextGeo;
              activeGeo = nextGeo;
              sim.shiftStates = nextGeo.shiftStates;
              try {
                ChiptuneAudio.playStructuralShift?.(0, 0.55);
              } catch {}
              if (tb.hintText) {
                showWhisper(tb.hintText, 4800, 'CRITICAL');
              }
              break;
            }
          }
        }

        // 2.5D Verticality physics (smooth stair climb, ledge gravity drop, landing recoil, pit recovery)
        cam.landingRecoil = Math.max(0, (cam.landingRecoil ?? 0) - dt * 4.5);
        if (activeGeo.floorH) {
          const mw = activeGeo.grid[0].length;
          const mh = activeGeo.grid.length;
          const curGx = ((Math.floor(cam.x) % mw) + mw) % mw;
          const curGy = ((Math.floor(cam.y) % mh) + mh) % mh;
          const groundH = activeGeo.floorH[curGy][curGx];
          const targetEyeZ = groundH + 0.5;
          const curEyeZ = cam.eyeZ ?? 0.5;

          const sampleSolidDeck = (sx: number, sy: number) => {
            const gxS = ((Math.floor(sx) % mw) + mw) % mw;
            const gyS = ((Math.floor(sy) % mh) + mh) % mh;
            const tileS = activeGeo.grid[gyS]?.[gxS] ?? 1;
            const fhS = activeGeo.floorH?.[gyS]?.[gxS] ?? -12;
            return (tileS === 0 || tileS === 3) && fhS > -5.5;
          };

          if (groundH > -5.5 && Math.abs(curEyeZ - targetEyeZ) < 0.25) {
            // Only record safe deck respawn when an 8-point +/-0.42 margin around the player is solid ground
            // so fall-arrest never drops the player back onto a corner or razor lip over the pit
            const margin = 0.42;
            if (
              sampleSolidDeck(cam.x - margin, cam.y) &&
              sampleSolidDeck(cam.x + margin, cam.y) &&
              sampleSolidDeck(cam.x, cam.y - margin) &&
              sampleSolidDeck(cam.x, cam.y + margin) &&
              sampleSolidDeck(cam.x - margin, cam.y - margin) &&
              sampleSolidDeck(cam.x + margin, cam.y - margin) &&
              sampleSolidDeck(cam.x - margin, cam.y + margin) &&
              sampleSolidDeck(cam.x + margin, cam.y + margin)
            ) {
              sim.lastSafeX = cam.x;
              sim.lastSafeY = cam.y;
              sim.lastSafeZ = targetEyeZ;
            }
          }

          if (
            layout.megastructure &&
            jumpQueuedRef.current &&
            groundH > -5.5 &&
            Math.abs(curEyeZ - targetEyeZ) <= 0.06 &&
            sim.velZ <= 0.1
          ) {
            jumpQueuedRef.current = false;
            sim.velZ = 4.15;
            cam.eyeZ = targetEyeZ + 0.035;
            try {
              ChiptuneAudio.playConcreteStep?.(1.18);
            } catch {}
          } else {
            jumpQueuedRef.current = false;
          }

          const jumpEyeZ = cam.eyeZ ?? 0.5;
          if (jumpEyeZ < targetEyeZ && sim.velZ <= 0) {
            cam.eyeZ = jumpEyeZ + (targetEyeZ - jumpEyeZ) * Math.min(1, dt * 15);
            sim.velZ = 0;
          } else if (jumpEyeZ > targetEyeZ + 0.005 || sim.velZ > 0) {
            sim.velZ -= 14.5 * dt;
            let nextEyeZ = jumpEyeZ + sim.velZ * dt;
            const cellCeilH = activeGeo.ceilH ? activeGeo.ceilH[curGy]?.[curGx] ?? 99 : 99;
            if (cellCeilH < 90 && nextEyeZ > cellCeilH - 0.22) {
              nextEyeZ = cellCeilH - 0.22;
              if (sim.velZ > 0) sim.velZ = 0;
            }
            if (nextEyeZ <= targetEyeZ && groundH > -5.5 && sim.velZ <= 0) {
              cam.eyeZ = targetEyeZ;
              if (sim.velZ < -2.4) {
                cam.landingRecoil = Math.min(1.0, Math.abs(sim.velZ) / 6.5);
                try {
                  ChiptuneAudio.playConcreteStep?.(0.74);
                } catch {}
              }
              sim.velZ = 0;
            } else {
              cam.eyeZ = nextEyeZ;
            }
          } else {
            cam.eyeZ = targetEyeZ;
            sim.velZ = 0;
          }

          if ((cam.eyeZ ?? 0.5) < -2.8) {
            // Verify lastSafe is still solid deck with a +/-0.35 margin; otherwise fall back to sector start bay
            const rMargin = 0.35;
            const safeValid =
              sampleSolidDeck(sim.lastSafeX, sim.lastSafeY) &&
              sampleSolidDeck(sim.lastSafeX - rMargin, sim.lastSafeY) &&
              sampleSolidDeck(sim.lastSafeX + rMargin, sim.lastSafeY) &&
              sampleSolidDeck(sim.lastSafeX, sim.lastSafeY - rMargin) &&
              sampleSolidDeck(sim.lastSafeX, sim.lastSafeY + rMargin);

            const rstX = safeValid ? sim.lastSafeX : layout.start.x + 0.5;
            const rstY = safeValid ? sim.lastSafeY : layout.start.y + 0.5;
            const rstGx = ((Math.floor(rstX) % mw) + mw) % mw;
            const rstGy = ((Math.floor(rstY) % mh) + mh) % mh;
            const rstZ = safeValid
              ? sim.lastSafeZ
              : (activeGeo.floorH?.[rstGy]?.[rstGx] ?? 0) + 0.5;

            cam.x = rstX;
            cam.y = rstY;
            cam.eyeZ = rstZ;
            cam.landingRecoil = 0.85;
            sim.velX = 0;
            sim.velY = 0;
            sim.velZ = 0;
            megaCombatRef.current.hurtFlash = Math.max(megaCombatRef.current.hurtFlash, 0.55);
            if (stalkerRef.current) {
              stalkerRef.current.blackoutAlpha = 0.65;
            }
            try {
              ChiptuneAudio.playStructuralShift?.(0, 1.05);
            } catch {}
            showWhisper('FALL ARREST // TELEMETRY RESET TO LAST DECK', 3600, 'CRITICAL');
          }
        }

        // Fog of war discovery around continuous position
        const gx = Math.floor(cam.x);
        const gy = Math.floor(cam.y);
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            if (dx * dx + dy * dy <= 5) {
              visitedRef.current.add(`${gx + dx},${gy + dy}`);
            }
          }
        }

        // Non-Euclidean blind-spot architecture mutation & distant structural groans
        if (layout.megastructure) {
          const mapW = activeGeo.grid[0].length;
          const mapH = activeGeo.grid.length;

          // Periodic distant structural hull groan even while standing still
          if (now >= sim.nextGroanTime) {
            sim.nextGroanTime = now + 18000 + Math.random() * 14000;
            try {
              ChiptuneAudio.playStructuralShift?.((Math.random() - 0.5) * 1.5, 0.45);
            } catch {}
          }

          // Fading unilateral right-ear directive carrier across Sectors 00-02 (silent by Sector 03)
          const carrierDepth = layout.megaDepth ?? 0;
          if (carrierDepth < 3 && now >= sim.nextCarrierTime) {
            sim.nextCarrierTime =
              now +
              (carrierDepth === 0 ? 15000 : carrierDepth === 1 ? 20000 : 28000) +
              Math.random() * 14000;
            try {
              ChiptuneAudio.playDirectiveCarrier?.(carrierDepth);
            } catch {}
          }

          const zones = activeGeo.shiftZones;
          if (zones.length >= 2 && movedDist > 0.002) {
            sim.shiftWalkAccum += movedDist;
            const depth = layout.megaDepth ?? 0;
            const shiftDistThreshold = depth === 0 ? 7.5 : depth === 1 ? 5.2 : 4.2;

            if (sim.shiftWalkAccum >= shiftDistThreshold && now - sim.lastShiftTime > 5500) {
              const isZoneHiddenBehindPlayer = (z: MegaShiftZone) => {
                const samples: Array<[number, number]> = [
                  [z.x + 0.5, z.y + 0.5],
                  [z.x + z.w - 0.5, z.y + 0.5],
                  [z.x + 0.5, z.y + z.h - 0.5],
                  [z.x + z.w - 0.5, z.y + z.h - 0.5],
                  [z.x + z.w * 0.5, z.y + z.h * 0.5],
                ];
                for (const [sx, sy] of samples) {
                  const dx = wrapDelta(sx - cam.x, mapW);
                  const dy = wrapDelta(sy - cam.y, mapH);
                  const d2 = dx * dx + dy * dy;
                  if (d2 < 4.8 * 4.8) return false;
                  const dot = (dx * dirX + dy * dirY) / Math.sqrt(d2);
                  if (dot > -0.18) return false;
                }
                return true;
              };

              const isSurveyorInsideZone = (z: MegaShiftZone) => {
                const st = stalkerRef.current;
                if (!st.active || st.phase === 'DORMANT') return false;
                const sGx = ((Math.floor(st.x) % mapW) + mapW) % mapW;
                const sGy = ((Math.floor(st.y) % mapH) + mapH) % mapH;
                for (let dy = 0; dy < z.h; dy++) {
                  for (let dx = 0; dx < z.w; dx++) {
                    if (((z.x + dx) % mapW + mapW) % mapW === sGx && ((z.y + dy) % mapH + mapH) % mapH === sGy) {
                      return true;
                    }
                  }
                }
                return false;
              };

              const hiddenActive: number[] = [];
              const hiddenInactive: number[] = [];
              for (let zi = 0; zi < zones.length; zi++) {
                if (!isZoneHiddenBehindPlayer(zones[zi])) continue;
                if (activeGeo.shiftStates[zi]) {
                  if (
                    activeGeo.layerId === '00-A' &&
                    zones[zi].x === 18 &&
                    zones[zi].y === 13 &&
                    !isZoneHiddenBehindPlayer({ x: 11, y: 11, w: 5, h: 4, active: false, kind: 'WALL' })
                  ) {
                    continue;
                  }
                  hiddenActive.push(zi);
                }
                else if (zones[zi].kind === 'FLOOR_DROP' || !isSurveyorInsideZone(zones[zi])) {
                  hiddenInactive.push(zi);
                }
              }

              if (hiddenActive.length > 0 && hiddenInactive.length > 0) {
                const offIdx = hiddenActive[Math.floor(Math.random() * hiddenActive.length)];
                const onIdx = hiddenInactive[Math.floor(Math.random() * hiddenInactive.length)];
                const zOff = zones[offIdx];
                const zOn = zones[onIdx];

                const applyShiftZone = (z: MegaShiftZone, enable: boolean) => {
                  if (z.kind === 'FLOOR_DROP') {
                    if (!activeGeo.floorH) return;
                    for (let dy = 0; dy < z.h; dy++) {
                      for (let dx = 0; dx < z.w; dx++) {
                        const gx = (((z.x + dx) % mapW) + mapW) % mapW;
                        const gy = (((z.y + dy) % mapH) + mapH) % mapH;
                        if (enable) {
                          const val = z.elevMatrix?.[dy]?.[dx] ?? z.shiftedElev ?? -0.42;
                          activeGeo.floorH[gy][gx] = val;
                        } else {
                          activeGeo.floorH[gy][gx] = z.baseElev ?? 0.0;
                        }
                      }
                    }
                  } else {
                    const tileVal = enable ? 1 : 0;
                    for (let dy = 0; dy < z.h; dy++) {
                      for (let dx = 0; dx < z.w; dx++) {
                        const gx = (((z.x + dx) % mapW) + mapW) % mapW;
                        const gy = (((z.y + dy) % mapH) + mapH) % mapH;
                        activeGeo.grid[gy][gx] = tileVal;
                      }
                    }
                  }
                };

                applyShiftZone(zOff, false);
                applyShiftZone(zOn, true);
                activeGeo.shiftStates[offIdx] = false;
                activeGeo.shiftStates[onIdx] = true;

                // Sector 00: when the x=18,y=13 SHIFT:WALL pillar disappears, materialize Observation Booth 00-B + portal
                if (activeGeo.layerId === '00-A' && zOff.x === 18 && zOff.y === 13) {
                  const stampBoothInto = (
                    g: number[][],
                    wh?: number[][],
                    ch?: number[][],
                    cth?: number[][],
                    portals?: MegaPortalSwap[]
                  ) => {
                    for (let by = 11; by < 15; by++) {
                      for (let bx = 11; bx < 16; bx++) {
                        g[by][bx] = 1;
                        if (wh) wh[by][bx] = 2.25;
                      }
                    }
                    g[11][13] = 8;
                    g[12][11] = 5;
                    g[12][15] = 5;
                    g[14][13] = 5;
                    g[13][11] = 0;
                    g[13][12] = 0;
                    g[13][13] = 0;
                    g[13][14] = 0;
                    g[12][14] = 0;
                    if (ch) {
                      for (let bx = 11; bx < 15; bx++) ch[13][bx] = 1.55;
                      ch[12][14] = 1.55;
                    }
                    if (cth) {
                      for (let bx = 11; bx < 15; bx++) cth[13][bx] = 2.25;
                      cth[12][14] = 2.25;
                    }
                    if (portals && !portals.some((p) => p.id === 'booth-in')) {
                      portals.push({
                        id: 'booth-in',
                        x0: 12.8,
                        y0: 13.0,
                        x1: 13.2,
                        y1: 14.0,
                        targetLayerId: '00-B',
                        silent: true,
                        visualPlane: { axis: 'X', coord: 13, minSpan: 13, maxSpan: 14, dir: 1, apertureMinZ: 0.0, apertureMaxZ: 1.55 },
                        exitPlane: { axis: 'X', coord: 13, minSpan: 13, maxSpan: 14, dir: 1 },
                      });
                    }
                  };
                  stampBoothInto(activeGeo.grid, activeGeo.wallH, activeGeo.ceilH, activeGeo.ceilTopH, activeGeo.portalSwaps);
                  const variant00A = layout.megaLayers?.['00-A'];
                  if (variant00A) {
                    if (!variant00A.portalSwaps) variant00A.portalSwaps = [];
                    stampBoothInto(variant00A.grid, variant00A.wallH, variant00A.ceilH, variant00A.ceilTopH, variant00A.portalSwaps);
                  }
                }
                sim.shiftStates = activeGeo.shiftStates;
                sim.shiftWalkAccum = 0;
                sim.lastShiftTime = now;

                const onDx = wrapDelta(zOn.x + zOn.w * 0.5 - cam.x, mapW);
                const onDy = wrapDelta(zOn.y + zOn.h * 0.5 - cam.y, mapH);
                const onDist = Math.max(0.1, Math.hypot(onDx, onDy));
                const stereoPan = Math.max(-0.85, Math.min(0.85, (onDx * rightX + onDy * rightY) / onDist));
                try {
                  ChiptuneAudio.playStructuralShift?.(stereoPan, 0.85 + depth * 0.14);
                } catch {}
              }
            }
          }
        }

        // Restrained Diegetic Surveyor AI inside the Megastructure (PASSIVE vs CAT_AND_MOUSE)
        if (layout.megastructure) {
          const c = megaCombatRef.current;
          const w = megaWeaponRef.current;
          const isNacht = layout.id === 'mega-nacht-test';
          const isRange = layout.id === 'mega-combat-test-range' || isNacht;
          const hasWeaponNow = isRange ? rangeArmedRef.current : megaStoryRef.current.hasMegaWeapon;
          w.equipped = hasWeaponNow;
          if (hasWeaponNow) {
            if ((w.equipAnim ?? 1) < 1) {
              w.equipAnim = Math.min(1, (w.equipAnim ?? 0) + dt * 1.15);
            }
          } else {
            w.equipAnim = 0;
          }
          c.equipBoot = Math.max(0, c.equipBoot - dt);
          if (c.hp > 0 && c.hp < c.maxHp) {
            if (c.hpRegenDelay > 0) {
              c.hpRegenDelay = Math.max(0, c.hpRegenDelay - dt);
              c.hpRegenerating = false;
            } else {
              if (!c.hpRegenerating) {
                c.hpRegenerating = true;
                try {
                  ChiptuneAudio.playShieldRechargeStart?.();
                } catch {}
              }
              c.hp = Math.min(c.maxHp, c.hp + dt * 18.5);
              if (c.hp >= c.maxHp) {
                c.hp = c.maxHp;
                c.hpRegenerating = false;
                try {
                  ChiptuneAudio.playShieldFull?.();
                } catch {}
              }
            }
          } else {
            c.hpRegenDelay = 0;
            c.hpRegenerating = false;
          }
          const canAdsNow = hasWeaponNow && (w.equipAnim ?? 1) > 0.85 && !w.overheated && !modalPausedRef.current;
          const targetAds = canAdsNow && adsHeldRef.current ? 1 : 0;
          if (!canAdsNow && adsHeldRef.current) {
            adsHeldRef.current = false;
            setIsAds(false);
          }
          const adsRate = targetAds > adsBlendRef.current ? 13.5 : 15.5;
          adsBlendRef.current += (targetAds - adsBlendRef.current) * Math.min(1, dt * adsRate);
          if (Math.abs(adsBlendRef.current - targetAds) < 0.002) adsBlendRef.current = targetAds;
          w.ads = adsBlendRef.current;
          const sAds = adsBlendRef.current * adsBlendRef.current * (3 - 2 * adsBlendRef.current);
          cam.fovScale = 0.74 + (0.48 - 0.74) * sAds;
          w.fireFlash = Math.max(0, w.fireFlash - dt * 5.2);
          w.recoil = Math.max(0, w.recoil - dt * 2.75);
          if (c.recoilPitch > 0.0002) {
            const recover = c.recoilPitch * (1 - Math.pow(0.0004, dt));
            cam.pitch = Math.max(-0.42, cam.pitch - recover);
            c.recoilPitch = Math.max(0, c.recoilPitch - recover);
          } else {
            c.recoilPitch = 0;
          }
          c.fireCooldown = Math.max(0, c.fireCooldown - dt);
          if (
            touchFireHeldRef.current &&
            hasWeaponNow &&
            !modalPausedRef.current &&
            c.fireCooldown <= 0 &&
            !w.overheated &&
            w.charge >= 1
          ) {
            combatRangeActionsRef.current.fire();
          }
          c.hurtFlash = Math.max(0, c.hurtFlash - dt * 2.4);
          c.hitmarker = Math.max(0, c.hitmarker - dt * 4.2);
          c.crosshairBloom = Math.max(0, c.crosshairBloom - dt * 5.2);
          c.hurtDirTimer = Math.max(0, c.hurtDirTimer - dt * 1.25);
          if (w.overheated) {
            c.rechargeAcc = 0;
            c.rechargeDelay = 0;
            w.overheatTimer = Math.max(0, (w.overheatTimer ?? 0) - dt);
            if (w.overheatTimer <= 0) {
              w.overheated = false;
              w.overheatTimer = 0;
              w.charge = w.maxCharge;
              w.recoil = Math.max(w.recoil, 0.24);
              try {
                ChiptuneAudio.playArcLanceCoolComplete?.();
              } catch {}
              showWhisper('ARC-LANCE COOLED // CAPACITOR READY', 1600, 'DEFAULT');
            }
          } else if (w.charge < w.maxCharge) {
            if (c.rechargeDelay > 0) {
              c.rechargeDelay = Math.max(0, c.rechargeDelay - dt);
            } else {
              c.rechargeAcc += dt;
              if (c.rechargeAcc >= 0.56) {
                c.rechargeAcc = 0;
                w.charge = Math.min(w.maxCharge, w.charge + 1);
                try {
                  ChiptuneAudio.playArcLanceRecharge?.(w.charge, w.maxCharge);
                } catch {}
              }
            }
          } else {
            c.rechargeAcc = 0;
            c.rechargeDelay = 0;
          }

          if (c.weaponGraceTimer > 0) {
            c.weaponGraceTimer = Math.max(0, c.weaponGraceTimer - dt);
          }

          // Projectile simulation, impact sparks & enemy knockback
          const curGrid = liveGeoRef.current.grid;
          const curFloorH = liveGeoRef.current.floorH;
          const mw = curGrid[0]?.length || 32;
          const mh = curGrid.length || 32;
          const nextProjs: FpsMegaProjectile[] = [];
          const spawnSpark = (sx: number, sy: number, sz?: number) => {
            nextProjs.push({
              id: `sp-${performance.now()}-${Math.random()}`,
              owner: 'SPARK',
              x: sx,
              y: sy,
              z: sz,
              vx: 0,
              vy: 0,
              vz: 0,
              life: 0.16,
            });
          };
          const isSpecimenStepSafe = (nx: number, ny: number, selfId: string, curX: number, curY: number): boolean => {
            const m = 0.28;
            const pts = [
              [nx, ny],
              [nx - m, ny - m],
              [nx + m, ny - m],
              [nx - m, ny + m],
              [nx + m, ny + m],
            ];
            for (const [px, py] of pts) {
              const gx = Math.floor(px);
              const gy = Math.floor(py);
              if (gx <= 0 || gy <= 0 || gx >= mw - 1 || gy >= mh - 1) return false;
              if (curGrid[gy]?.[gx] !== 0) return false;
              if (curFloorH && (curFloorH[gy]?.[gx] ?? 0) <= -5.0) return false;
            }
            for (const other of megaEnemiesRef.current) {
              if (other.id === selfId || other.state === 'DEAD') continue;
              const nd = Math.hypot(nx - other.x, ny - other.y);
              if (nd < 0.80 && nd < Math.hypot(curX - other.x, curY - other.y)) return false;
            }
            return true;
          };

          const isConstructStepSafe = (nx: number, ny: number, selfId: string, curX: number, curY: number): boolean => {
            const m = 0.28;
            const pts = [
              [nx, ny],
              [nx - m, ny - m],
              [nx + m, ny - m],
              [nx - m, ny + m],
              [nx + m, ny + m],
            ];
            for (const [px, py] of pts) {
              const gx = Math.floor(px);
              const gy = Math.floor(py);
              if (gx <= 0 || gy <= 0 || gx >= mw - 1 || gy >= mh - 1) return false;
              if (curGrid[gy]?.[gx] !== 0) return false;
            }
            for (const other of megaEnemiesRef.current) {
              if (other.id === selfId || other.state === 'DEAD') continue;
              const nd = Math.hypot(nx - other.x, ny - other.y);
              if (nd < 0.90 && nd < Math.hypot(curX - other.x, curY - other.y)) return false;
            }
            return true;
          };

          const isDirectSegmentClearForSpecimen = (x0: number, y0: number, x1: number, y1: number): boolean => {
            const dxS = x1 - x0;
            const dyS = y1 - y0;
            const distS = Math.hypot(dxS, dyS);
            if (distS < 0.25) return true;
            const ux = dxS / distS;
            const uy = dyS / distS;
            const px = -uy * 0.26;
            const py = ux * 0.26;
            const steps = Math.ceil(distS * 4);
            for (let i = 1; i <= steps; i++) {
              const t = i / steps;
              const cx = x0 + dxS * t;
              const cy = y0 + dyS * t;
              for (const sign of [0, -1, 1]) {
                const sx = Math.floor(cx + px * sign);
                const sy = Math.floor(cy + py * sign);
                if (sx <= 0 || sy <= 0 || sx >= mw - 1 || sy >= mh - 1) return false;
                if (curGrid[sy]?.[sx] !== 0) return false;
                if (curFloorH && (curFloorH[sy]?.[sx] ?? 0) <= -5.0) return false;
              }
            }
            return true;
          };

          const findSpecimenNextWaypoint = (sx: number, sy: number, tx: number, ty: number): { x: number; y: number } => {
            const startGx = Math.max(1, Math.min(mw - 2, Math.floor(sx)));
            const startGy = Math.max(1, Math.min(mh - 2, Math.floor(sy)));
            const goalGx = Math.max(1, Math.min(mw - 2, Math.floor(tx)));
            const goalGy = Math.max(1, Math.min(mh - 2, Math.floor(ty)));
            if (startGx === goalGx && startGy === goalGy) return { x: tx, y: ty };

            const cellSafe = (gx: number, gy: number) =>
              gx > 0 &&
              gy > 0 &&
              gx < mw - 1 &&
              gy < mh - 1 &&
              curGrid[gy]?.[gx] === 0 &&
              (!curFloorH || (curFloorH[gy]?.[gx] ?? 0) > -5.0);

            const total = mw * mh;
            const parent = new Int32Array(total).fill(-1);
            const startIdx = startGy * mw + startGx;
            const goalIdx = goalGy * mw + goalGx;
            parent[startIdx] = startIdx;
            const q: number[] = [startIdx];
            let head = 0;
            let bestIdx = startIdx;
            let bestDist = Math.hypot(startGx - goalGx, startGy - goalGy);

            const cardDirs = [
              [1, 0],
              [-1, 0],
              [0, 1],
              [0, -1],
            ];
            const diagDirs = [
              [1, 1],
              [1, -1],
              [-1, 1],
              [-1, -1],
            ];

            while (head < q.length) {
              const cur = q[head++];
              if (cur === goalIdx) {
                bestIdx = cur;
                break;
              }
              const cx = cur % mw;
              const cy = Math.floor(cur / mw);
              const dToGoal = Math.hypot(cx - goalGx, cy - goalGy);
              if (dToGoal < bestDist) {
                bestDist = dToGoal;
                bestIdx = cur;
              }
              for (let i = 0; i < 4; i++) {
                const nx = cx + cardDirs[i][0];
                const ny = cy + cardDirs[i][1];
                if (!cellSafe(nx, ny)) continue;
                const nIdx = ny * mw + nx;
                if (parent[nIdx] !== -1) continue;
                parent[nIdx] = cur;
                q.push(nIdx);
              }
              for (let i = 0; i < 4; i++) {
                const dxStep = diagDirs[i][0];
                const dyStep = diagDirs[i][1];
                const nx = cx + dxStep;
                const ny = cy + dyStep;
                if (!cellSafe(nx, ny)) continue;
                if (!cellSafe(cx + dxStep, cy) || !cellSafe(cx, cy + dyStep)) continue;
                const nIdx = ny * mw + nx;
                if (parent[nIdx] !== -1) continue;
                parent[nIdx] = cur;
                q.push(nIdx);
              }
            }

            if (bestIdx === startIdx) return { x: tx, y: ty };
            let step = bestIdx;
            while (parent[step] !== startIdx && parent[step] !== step && parent[step] !== -1) {
              step = parent[step];
            }
            const wx = (step % mw) + 0.5;
            const wy = Math.floor(step / mw) + 0.5;
            if (Math.hypot(wx - sx, wy - sy) < 0.25 && bestIdx !== step) {
              let next2 = bestIdx;
              while (parent[next2] !== step && parent[next2] !== next2 && parent[next2] !== -1) {
                next2 = parent[next2];
              }
              return { x: (next2 % mw) + 0.5, y: Math.floor(next2 / mw) + 0.5 };
            }
            return { x: wx, y: wy };
          };

          const steerEnemy = (
            en: FpsMegaEnemy,
            dirX: number,
            dirY: number,
            stepDist: number,
            safeFn: (nx: number, ny: number, id: string, cx: number, cy: number) => boolean,
            biasSign = 1
          ): boolean => {
            const len = Math.hypot(dirX, dirY);
            if (len < 0.0001 || stepDist <= 0) return false;
            const baseAng = Math.atan2(dirY, dirX);
            const s = biasSign >= 0 ? 1 : -1;
            const offsets = [0, 0.34 * s, -0.34 * s, 0.72 * s, -0.72 * s, 1.12 * s, -1.12 * s, 1.50 * s, -1.50 * s];
            for (const mult of [1, 0.5]) {
              const d = stepDist * mult;
              for (const off of offsets) {
                const a = baseAng + off;
                const nx = en.x + Math.cos(a) * d;
                const ny = en.y + Math.sin(a) * d;
                if (safeFn(nx, ny, en.id, en.x, en.y)) {
                  en.x = nx;
                  en.y = ny;
                  return true;
                }
              }
            }
            return false;
          };

          for (const pr of megaProjectilesRef.current) {
            pr.life -= dt;
            if (pr.life <= 0) continue;
            if (pr.owner === 'SPARK') {
              nextProjs.push(pr);
              continue;
            }
            const prevX = pr.x;
            const prevY = pr.y;
            const prevZ = pr.z;
            pr.x += pr.vx * dt;
            pr.y += pr.vy * dt;
            if (pr.z !== undefined || pr.vz !== undefined) {
              pr.z = (pr.z ?? 0.45) + (pr.vz ?? 0) * dt;
            }
            const gx = Math.floor(pr.x);
            const gy = Math.floor(pr.y);
            if (gx < 0 || gy < 0 || gx >= mw || gy >= mh) continue;
            const tile = curGrid[gy]?.[gx] ?? 1;
            const curWallH = liveGeoRef.current.wallH;
            const tileLowH = tile === 1 && curWallH ? (curWallH[gy]?.[gx] ?? 0) : 0;
            const clearsLowBarrier = tileLowH > 0 && tileLowH < 1.15 && (pr.z ?? 0.5) > tileLowH - 0.22;
            if (tile !== 0 && tile !== 3 && !clearsLowBarrier) {
              spawnSpark(prevX, prevY, prevZ);
              continue;
            }
            if (pr.owner === 'PLAYER' && pr.z !== undefined) {
              const tileFh = curFloorH ? (curFloorH[gy]?.[gx] ?? 0) : 0;
              if (tileFh > -5.5 && pr.z <= tileFh + 0.03) {
                spawnSpark(pr.x, pr.y, tileFh + 0.08);
                continue;
              }
            }

            let hit = false;
            if (pr.owner === 'PLAYER') {
              const segDx = pr.x - prevX;
              const segDy = pr.y - prevY;
              const segLenSq = segDx * segDx + segDy * segDy;
              // Check Surveyor stagger
              if (stalkerEnabledRef.current && stalkerRef.current.active && stalkerRef.current.phase !== 'DORMANT') {
                const st = stalkerRef.current;
                const tSt =
                  segLenSq > 1e-6
                    ? Math.max(0, Math.min(1, ((st.x - prevX) * segDx + (st.y - prevY) * segDy) / segLenSq))
                    : 1;
                const stCx = prevX + segDx * tSt;
                const stCy = prevY + segDy * tSt;
                const stCz =
                  pr.z !== undefined ? (prevZ ?? pr.z) + (pr.z - (prevZ ?? pr.z)) * tSt : undefined;
                const stFloorZ = curFloorH ? (curFloorH[Math.floor(st.y)]?.[Math.floor(st.x)] ?? 0) : 0;
                if (
                  Math.hypot(st.x - stCx, st.y - stCy) < 0.44 &&
                  (stCz === undefined || (stCz >= stFloorZ && stCz <= stFloorZ + 2.85))
                ) {
                  c.stalkerStunTimer = 2.5;
                  st.phase = 'FROZEN';
                  st.alertMode = 'LENS';
                  st.agitation = Math.min(1, st.agitation + 0.18);
                  c.hitmarker = 1.0;
                  c.hitmarkerKill = false;
                  spawnSpark(stCx, stCy, stCz);
                  try { ChiptuneAudio.playEnemyHit?.(false); } catch {}
                  showWhisper('SURVEYOR OPTIC STAGGERED // BREAK LINE OF SIGHT', 1800, 'CRITICAL');
                  hit = true;
                }
              }
              if (!hit) {
                for (const en of megaEnemiesRef.current) {
                  if (en.state === 'DEAD') continue;
                  const tEn =
                    segLenSq > 1e-6
                      ? Math.max(0, Math.min(1, ((en.x - prevX) * segDx + (en.y - prevY) * segDy) / segLenSq))
                      : 1;
                  const closestX = prevX + segDx * tEn;
                  const closestY = prevY + segDy * tEn;
                  const closestZ =
                    pr.z !== undefined ? (prevZ ?? pr.z) + (pr.z - (prevZ ?? pr.z)) * tEn : undefined;
                  const enFh = curFloorH ? (curFloorH[Math.floor(en.y)]?.[Math.floor(en.x)] ?? 0) : 0;
                  const enFloorZ = enFh < -5.5 ? 0 : enFh;
                  const hitRadius = en.kind === 'CONSTRUCT' ? 0.32 : 0.28;
                  const hoverZ =
                    en.kind === 'CONSTRUCT'
                      ? (en.hoverOffset ?? 0.28) + Math.sin(en.animPhase * 2.4) * 0.06
                      : 0;
                  const minHitZ = enFloorZ + hoverZ;
                  const maxHitZ = minHitZ + (en.kind === 'CONSTRUCT' ? 0.78 : 1.02);
                  if (
                    Math.hypot(en.x - closestX, en.y - closestY) < hitRadius &&
                    (closestZ === undefined || (closestZ >= minHitZ && closestZ <= maxHitZ))
                  ) {
                    en.hp = Math.max(0, en.hp - 1);
                    en.hurtFlash = 1.0;
                    en.flinch = 1.0;
                    c.hitmarker = 1.0;
                    c.hitmarkerKill = en.hp <= 0;
                    spawnSpark(closestX, closestY, closestZ);
                    // Pit-safe knockback along bolt vector
                    const bLen = Math.hypot(pr.vx, pr.vy) || 1;
                    const kx = en.x + (pr.vx / bLen) * 0.36;
                    const ky = en.y + (pr.vy / bLen) * 0.36;
                    const kSafe =
                      en.kind === 'CONSTRUCT'
                        ? isConstructStepSafe(kx, ky, en.id, en.x, en.y)
                        : isSpecimenStepSafe(kx, ky, en.id, en.x, en.y);
                    if (kSafe) {
                      en.x = kx;
                      en.y = ky;
                    }
                    let ai = megaEnemyAiRef.current[en.id];
                    if (!ai) {
                      ai = {
                        attackCd: 0.4,
                        telegraphTimer: 0,
                        telegraphMax: 0.6,
                        strafeDir: 1,
                        strafeSwapTimer: 1.6,
                        lastSeenX: cam.x,
                        lastSeenY: cam.y,
                        memoryTimer: 5.0,
                        stuckTimer: 0,
                        volleyCount: 0,
                        aggroed: true,
                      };
                      megaEnemyAiRef.current[en.id] = ai;
                    }
                    ai.aggroed = true;
                    ai.lastSeenX = cam.x;
                    ai.lastSeenY = cam.y;
                    ai.memoryTimer = 5.0;
                    if (en.state === 'TELEGRAPH') {
                      en.state = 'ALERT';
                      en.telegraphCharge = 0;
                      en.attackMode = undefined;
                      ai.telegraphTimer = 0;
                      ai.attackCd = Math.max(ai.attackCd, 0.55);
                    } else {
                      ai.attackCd = Math.max(ai.attackCd, 0.25);
                    }
                    c.enemyTimers[en.id] = ai.attackCd;
                    if (en.hp <= 0) {
                      en.state = 'DEAD';
                      en.telegraphCharge = 0;
                      en.attackMode = undefined;
                      try { ChiptuneAudio.playEnemyHit?.(true); } catch {}
                      showWhisper(
                        en.kind === 'CONSTRUCT' ? 'CONSTRUCT CHASSIS DISCHARGED' : 'SPECIMEN NEUTRALIZED',
                        1400,
                        'DEFAULT'
                      );
                    } else {
                      en.state = 'ALERT';
                      try { ChiptuneAudio.playEnemyHit?.(false); } catch {}
                    }
                    hit = true;
                    break;
                  }
                }
              }
            } else {
              // ENEMY bile / shock orb vs player
              if (
                Math.hypot(cam.x - pr.x, cam.y - pr.y) < 0.56 &&
                (pr.z === undefined || Math.abs(pr.z - (cam.eyeZ ?? 0.5)) < 1.25)
              ) {
                const prevHp = c.hp;
                const dmg = pr.damage ?? 14;
                c.hp = Math.max(0, c.hp - dmg);
                c.hpRegenDelay = 4.2;
                c.hpRegenerating = false;
                c.hurtFlash = 0.95;
                c.hurtDirAngle = Math.atan2(pr.y - cam.y, pr.x - cam.x);
                c.hurtDirTimer = 1.0;
                spawnSpark(pr.x, pr.y, pr.z ?? cam.eyeZ);
                try {
                  ChiptuneAudio.playPlayerHurt?.();
                  if (c.hp > 0 && c.hp <= 30 && prevHp > 30) ChiptuneAudio.playShieldLow?.();
                } catch {}
                hit = true;
              }
            }
            if (!hit) nextProjs.push(pr);
          }
          megaProjectilesRef.current = nextProjs;

          // Enemy AI tick (dormant until player has Arc-Lance + grace window; Peaceful debug freezes AI)
          const godhoodActive = megaStoryRef.current.megaEnding === 'GODHOOD';
          const aiFrozen = Boolean(megaDebugFlagsRef.current.disableEnemies);
          const combatActive = (!godhoodActive || isRange) && hasWeaponNow && c.weaponGraceTimer <= 0 && !aiFrozen;
          for (const en of megaEnemiesRef.current) {
            en.animPhase += dt * (en.state === 'ALERT' || en.state === 'TELEGRAPH' ? 2.6 : 1.0);
            en.hurtFlash = Math.max(0, en.hurtFlash - dt * 4.5);
            en.flinch = Math.max(0, (en.flinch ?? 0) - dt * 5.0);

            if (en.state === 'DEAD') {
              en.telegraphCharge = 0;
              en.attackMode = undefined;
              if (en.kind === 'CONSTRUCT' && curFloorH) {
                const fh = curFloorH[Math.floor(en.y)]?.[Math.floor(en.x)] ?? 0;
                if (fh <= -5.5 && (en.deathDropZ ?? 0) < 12) {
                  en.deathDropZ = Math.min(12, (en.deathDropZ ?? 0) + dt * 9.5);
                }
              }
              continue;
            }

            let ai = megaEnemyAiRef.current[en.id];
            if (!ai) {
              ai = {
                attackCd: 0.4,
                telegraphTimer: 0,
                telegraphMax: 0.6,
                strafeDir: 1,
                strafeSwapTimer: 1.6,
                lastSeenX: en.x,
                lastSeenY: en.y,
                memoryTimer: 0,
                stuckTimer: 0,
                volleyCount: 0,
                aggroed: false,
              };
              megaEnemyAiRef.current[en.id] = ai;
            }

            if (!combatActive) {
              if (aiFrozen && en.state === 'TELEGRAPH') {
                en.state = 'ALERT';
                en.telegraphCharge = 0;
                en.attackMode = undefined;
                ai.telegraphTimer = 0;
              }
              continue;
            }

            const dx = cam.x - en.x;
            const dy = cam.y - en.y;
            const dist = Math.hypot(dx, dy);
            const sightRange = en.kind === 'CONSTRUCT' ? 18.5 : 16.0;
            const canSee = dist < sightRange && hasLineOfSight(en.x, en.y, cam.x, cam.y, curGrid);

            ai.attackCd = Math.max(0, ai.attackCd - dt);
            ai.strafeSwapTimer -= dt;
            if (ai.strafeSwapTimer <= 0) {
              ai.strafeDir *= -1;
              ai.strafeSwapTimer = 1.6 + Math.random() * 1.2;
            }

            const timer = (c.enemyTimers[en.id] ?? 0) - dt;
            if (isNacht) {
              if (en.state === 'IDLE') en.state = 'ALERT';
              const meta = nachtEnemyMetaRef.current[en.id];
              const barrier = meta ? nachtBarriersRef.current[meta.barrierIdx] : null;
              const stepSlide = (tx: number, ty: number, speed: number, door?: { x: number; y: number }) => {
                const vx = tx - en.x;
                const vy = ty - en.y;
                const d = Math.hypot(vx, vy);
                if (d < 0.02) return;
                const mx = (vx / d) * speed;
                const my = (vy / d) * speed;
                const ok = (px: number, py: number) => {
                  const gx = Math.floor(px);
                  const gy = Math.floor(py);
                  if (gx <= 0 || gy <= 0 || gx >= mw - 1 || gy >= mh - 1) return false;
                  if (door && gx === door.x && gy === door.y) return true;
                  return curGrid[gy]?.[gx] === 0;
                };
                if (ok(en.x + mx, en.y + my)) { en.x += mx; en.y += my; }
                else if (ok(en.x + mx, en.y)) { en.x += mx; }
                else if (ok(en.x, en.y + my)) { en.y += my; }
              };

              if (meta && barrier && meta.phase !== 'CHASE') {
                if (meta.phase === 'APPROACH') {
                  if (Math.hypot(barrier.outX - en.x, barrier.outY - en.y) > 0.34) {
                    stepSlide(barrier.outX, barrier.outY, 1.48 * dt);
                  } else {
                    meta.phase = 'BREACH';
                    meta.swingTimer = Math.min(meta.swingTimer, 0.75);
                  }
                } else if (meta.phase === 'BREACH') {
                  if (barrier.planks > 0) {
                    meta.swingTimer -= dt;
                    if (meta.swingTimer <= 0) {
                      meta.swingTimer = 1.45;
                      barrier.planks = Math.max(0, barrier.planks - 1);
                      syncNachtBarrierTile(barrier);
                      en.animPhase += 1.4;
                      simRef.current.lastPromptKey = '';
                      try { ChiptuneAudio.playBulkheadClunk?.(); } catch {}
                    }
                  } else {
                    meta.phase = 'ENTER';
                  }
                } else if (meta.phase === 'ENTER') {
                  if (barrier.planks > 0) {
                    meta.phase = 'BREACH';
                  } else if (Math.hypot(barrier.inX - en.x, barrier.inY - en.y) > 0.32) {
                    stepSlide(barrier.inX, barrier.inY, 1.65 * dt, { x: barrier.x, y: barrier.y });
                  } else {
                    meta.phase = 'CHASE';
                  }
                }
              } else if (dist > 1.24) {
                stepSlide(cam.x, cam.y, 1.92 * dt);
              } else if (timer <= 0) {
                c.enemyTimers[en.id] = 1.25;
                const prevHp = c.hp;
                c.hp = Math.max(0, c.hp - 18);
                c.hpRegenDelay = 4.2;
                c.hpRegenerating = false;
                c.hurtFlash = 1.0;
                c.hurtDirAngle = Math.atan2(en.y - cam.y, en.x - cam.x);
                c.hurtDirTimer = 1.0;
                try {
                  ChiptuneAudio.playPlayerHurt?.();
                  if (c.hp > 0 && c.hp <= 30 && prevHp > 30) ChiptuneAudio.playShieldLow?.();
                } catch {}
              }
              if (timer > 0) c.enemyTimers[en.id] = timer;
              continue;
            }

            if (canSee) {
              ai.aggroed = true;
              ai.lastSeenX = cam.x;
              ai.lastSeenY = cam.y;
              ai.memoryTimer = en.kind === 'CONSTRUCT' ? 4.5 : 5.0;
              if (en.state === 'IDLE') en.state = 'ALERT';
            } else {
              ai.memoryTimer = Math.max(0, ai.memoryTimer - dt);
            }

            const enFh = curFloorH ? (curFloorH[Math.floor(en.y)]?.[Math.floor(en.x)] ?? 0) : 0;
            const enBaseZ = enFh < -5.5 ? 0 : enFh;

            if (en.kind === 'SPECIMEN') {
              // Ground stalker: cover flanking, strict -12m pit avoidance, catwalk bridge traversal, MELEE & SPIT telegraphs
              if (en.state === 'TELEGRAPH') {
                ai.telegraphTimer -= dt;
                en.telegraphCharge = Math.min(1, Math.max(0, 1 - ai.telegraphTimer / Math.max(0.1, ai.telegraphMax)));
                if (en.attackMode === 'MELEE' && dist > 1.05) {
                  steerEnemy(en, dx, dy, 0.7 * dt, isSpecimenStepSafe, ai.strafeDir);
                }
                if (ai.telegraphTimer <= 0) {
                  if (en.attackMode === 'MELEE') {
                    const lungeDist = Math.min(0.45, Math.max(0, dist - 0.85));
                    if (lungeDist > 0.05) {
                      steerEnemy(en, dx, dy, lungeDist, isSpecimenStepSafe, ai.strafeDir);
                    }
                    const postDist = Math.hypot(cam.x - en.x, cam.y - en.y);
                    if (postDist <= 2.15 && hasLineOfSight(en.x, en.y, cam.x, cam.y, curGrid)) {
                      const prevHp = c.hp;
                      c.hp = Math.max(0, c.hp - 20);
                      c.hpRegenDelay = 4.2;
                      c.hpRegenerating = false;
                      c.hurtFlash = 1.0;
                      c.hurtDirAngle = Math.atan2(en.y - cam.y, en.x - cam.x);
                      c.hurtDirTimer = 1.0;
                      try {
                        ChiptuneAudio.playPlayerHurt?.();
                        if (c.hp > 0 && c.hp <= 30 && prevHp > 30) ChiptuneAudio.playShieldLow?.();
                      } catch {}
                    } else {
                      try { ChiptuneAudio.playEnemyFire?.('SPECIMEN'); } catch {}
                    }
                    ai.attackCd = 1.35;
                  } else {
                    // SPIT ranged bile globule
                    if (dist > 0.35) {
                      const spdBile = 9.6;
                      const flightT = Math.max(0.12, dist / spdBile);
                      const sz = enBaseZ + 0.58;
                      const vz = (((cam.eyeZ ?? 0.5) - 0.05) - sz) / flightT;
                      megaProjectilesRef.current.push({
                        id: `eb-${performance.now()}-${Math.random()}`,
                        owner: 'ENEMY',
                        kind: 'SPECIMEN_BILE',
                        damage: 12,
                        x: en.x + (dx / dist) * 0.42,
                        y: en.y + (dy / dist) * 0.42,
                        z: sz,
                        vx: (dx / dist) * spdBile,
                        vy: (dy / dist) * spdBile,
                        vz,
                        life: 1.9,
                      });
                    }
                    try { ChiptuneAudio.playEnemyFire?.('SPECIMEN'); } catch {}
                    ai.attackCd = 2.6;
                  }
                  en.state = 'ALERT';
                  en.telegraphCharge = 0;
                  en.attackMode = undefined;
                }
              } else if (ai.aggroed && (canSee || ai.memoryTimer > 0)) {
                const tx = canSee ? cam.x : ai.lastSeenX;
                const ty = canSee ? cam.y : ai.lastSeenY;
                const tdx = tx - en.x;
                const tdy = ty - en.y;
                const tDist = Math.hypot(tdx, tdy);

                if (!canSee || dist > 1.35) {
                  let moveDx = tdx;
                  let moveDy = tdy;
                  if (tDist > 0.4) {
                    const directClear = isDirectSegmentClearForSpecimen(en.x, en.y, tx, ty);
                    if (directClear) {
                      if (canSee && dist > 4.2) {
                        const baseAng = Math.atan2(tdy, tdx) + ai.strafeDir * 0.22;
                        moveDx = Math.cos(baseAng);
                        moveDy = Math.sin(baseAng);
                      }
                    } else {
                      const wp = findSpecimenNextWaypoint(en.x, en.y, tx, ty);
                      moveDx = wp.x - en.x;
                      moveDy = wp.y - en.y;
                    }
                    const moved = steerEnemy(en, moveDx, moveDy, 2.35 * dt, isSpecimenStepSafe, ai.strafeDir);
                    if (!moved) {
                      ai.stuckTimer += dt;
                      if (ai.stuckTimer > 0.35) {
                        ai.strafeDir *= -1;
                        ai.stuckTimer = 0;
                      }
                    } else {
                      ai.stuckTimer = 0;
                    }
                  }
                }

                if (canSee && ai.attackCd <= 0) {
                  if (dist <= 1.75) {
                    en.state = 'TELEGRAPH';
                    en.attackMode = 'MELEE';
                    ai.telegraphMax = 0.42;
                    ai.telegraphTimer = 0.42;
                    en.telegraphCharge = 0;
                    try { ChiptuneAudio.playEnemyTelegraph?.('SPECIMEN'); } catch {}
                  } else if (dist >= 3.2 && dist <= 10.5) {
                    en.state = 'TELEGRAPH';
                    en.attackMode = 'SPIT';
                    ai.telegraphMax = 0.55;
                    ai.telegraphTimer = 0.55;
                    en.telegraphCharge = 0;
                    try { ChiptuneAudio.playEnemyTelegraph?.('SPECIMEN'); } catch {}
                  }
                }
              }
            } else {
              // CONSTRUCT: chasm hovering, lateral strafing in 5.2..10.5u band, peek re-acquisition, single/twin orb volleys
              const enOverPit = enFh <= -5.5;
              const targetHover = enOverPit ? 0.62 : en.state === 'TELEGRAPH' ? 0.46 : 0.30;
              const curHover = en.hoverOffset ?? 0.32;
              en.hoverOffset = curHover + (targetHover - curHover) * Math.min(1, dt * 4.5);

              if (canSee && dist > 0.25) {
                const ux = dx / dist;
                const uy = dy / dist;
                const px = -uy * ai.strafeDir;
                const py = ux * ai.strafeDir;
                let radWeight = 0;
                if (dist > 10.5) radWeight = 1.0;
                else if (dist < 5.2) radWeight = -0.85;
                else radWeight = dist > 8.2 ? 0.14 : dist < 6.8 ? -0.14 : 0;
                const strafeWeight = en.state === 'TELEGRAPH' ? 0.45 : dist > 10.5 ? 0.45 : 0.95;
                const spd = (en.state === 'TELEGRAPH' ? 0.75 : 1.55) * dt;
                const moved = steerEnemy(
                  en,
                  ux * radWeight + px * strafeWeight,
                  uy * radWeight + py * strafeWeight,
                  spd,
                  isConstructStepSafe,
                  ai.strafeDir
                );
                if (!moved) ai.strafeDir *= -1;
              } else if (ai.aggroed && ai.memoryTimer > 0) {
                const ldx = ai.lastSeenX - en.x;
                const ldy = ai.lastSeenY - en.y;
                if (Math.hypot(ldx, ldy) > 0.6) {
                  steerEnemy(en, ldx, ldy, 1.65 * dt, isConstructStepSafe, ai.strafeDir);
                }
              }

              if (en.state === 'TELEGRAPH') {
                ai.telegraphTimer -= dt;
                en.telegraphCharge = Math.min(1, Math.max(0, 1 - ai.telegraphTimer / Math.max(0.1, ai.telegraphMax)));
                if (ai.telegraphTimer <= 0) {
                  en.state = 'ALERT';
                  en.telegraphCharge = 0;
                  en.attackMode = undefined;
                  ai.attackCd = 1.85;
                  ai.volleyCount += 1;
                  if (dist > 0.3) {
                    const orbSpd = 10.5;
                    const baseAimAng = Math.atan2(dy, dx);
                    const twinSpread = ai.volleyCount % 2 === 0 || en.hp <= 2;
                    const angles = twinSpread ? [baseAimAng - 0.13, baseAimAng + 0.13] : [baseAimAng];
                    const sz = enBaseZ + 0.55 + (en.hoverOffset ?? 0.32);
                    const flightT = Math.max(0.14, dist / orbSpd);
                    const vz = (((cam.eyeZ ?? 0.5) - 0.05) - sz) / flightT;
                    for (const fireAng of angles) {
                      const fx = Math.cos(fireAng);
                      const fy = Math.sin(fireAng);
                      megaProjectilesRef.current.push({
                        id: `eo-${performance.now()}-${Math.random()}`,
                        owner: 'ENEMY',
                        kind: 'CONSTRUCT_ORB',
                        damage: 14,
                        x: en.x + fx * 0.45,
                        y: en.y + fy * 0.45,
                        z: sz,
                        vx: fx * orbSpd,
                        vy: fy * orbSpd,
                        vz,
                        life: 2.3,
                      });
                    }
                    try { ChiptuneAudio.playEnemyFire?.('CONSTRUCT'); } catch {}
                  }
                }
              } else if (canSee && dist < 17.5 && ai.attackCd <= 0) {
                en.state = 'TELEGRAPH';
                en.attackMode = undefined;
                ai.telegraphMax = 0.65;
                ai.telegraphTimer = 0.65;
                en.telegraphCharge = 0;
                try { ChiptuneAudio.playEnemyTelegraph?.('CONSTRUCT'); } catch {}
              }
            }
            c.enemyTimers[en.id] = ai.attackCd;
          }

          // Emergency sector reboot at 0% Vitality
          if (c.hp <= 0) {
            c.hp = 100;
            c.hpRegenDelay = 0;
            c.hpRegenerating = false;
            c.hurtFlash = 1.0;
            const rstGroundH = activeGeo.floorH ? (activeGeo.floorH[layout.start.y]?.[layout.start.x] ?? 0) : 0;
            cam.x = layout.start.x + 0.5;
            cam.y = layout.start.y + 0.5;
            cam.eyeZ = rstGroundH + 0.5;
            sim.velX = 0;
            sim.velY = 0;
            sim.velZ = 0;
            sim.lastSafeX = cam.x;
            sim.lastSafeY = cam.y;
            sim.lastSafeZ = cam.eyeZ;
            showWhisper('SUIT INTEGRITY CRITICAL // SECTOR REBOOT', 2800, 'CRITICAL');
            seedMegaEnemiesForLayout(layout);
            if (stalkerRef.current) {
              stalkerRef.current.blackoutAlpha = 0;
            }
            c.weaponGraceTimer = 2.5;
          }

          // Throttled HUD sync (~30Hz)
          megaHudSyncRef.current += dt;
          if (megaHudSyncRef.current >= 0.033) {
            megaHudSyncRef.current = 0;
            let hurtRelAngle = 0;
            if (c.hurtDirAngle !== null && c.hurtDirTimer > 0.02) {
              const dAng = Math.atan2(
                Math.sin(c.hurtDirAngle - cam.angle),
                Math.cos(c.hurtDirAngle - cam.angle)
              );
              hurtRelAngle = (dAng * 180) / Math.PI;
            }
            let hostilesAlive = 0;
            const hostilesTotal = megaEnemiesRef.current.length;
            for (const en of megaEnemiesRef.current) {
              if (en.state !== 'DEAD') hostilesAlive += 1;
            }
            setMegaHudCombat({
              hp: Math.round(c.hp),
              charge: w.charge,
              overheated: Boolean(w.overheated),
              overheatTimer: Math.max(0, w.overheatTimer ?? 0),
              hurtFlash: c.hurtFlash,
              hitmarker: c.hitmarker,
              hpRegenerating: c.hpRegenerating,
              hpRegenDelay: c.hpRegenDelay,
              equipBoot: c.equipBoot,
              hitmarkerKill: c.hitmarkerKill,
              crosshairBloom: c.crosshairBloom,
              hurtRelAngle,
              hurtDirAlpha: c.hurtDirTimer,
              graceTimer: Math.max(0, c.weaponGraceTimer),
              hostilesAlive,
              hostilesTotal,
            });
          }

          if (c.stalkerStunTimer > 0) {
            c.stalkerStunTimer = Math.max(0, c.stalkerStunTimer - dt);
          }
        }

        if (layout.megastructure && stalkerRef.current.blackoutAlpha > 0) {
          stalkerRef.current.blackoutAlpha = Math.max(0, stalkerRef.current.blackoutAlpha - dt * 1.45);
          if (stalkerRef.current.blackoutAlpha < 0.01) stalkerRef.current.blackoutAlpha = 0;
        }

        if (layout.megastructure && stalkerEnabledRef.current && stalkerRef.current.active && megaCombatRef.current.stalkerStunTimer <= 0) {
          const st = stalkerRef.current;
          const aux = stalkerAuxRef.current;
          const mapW = activeGeo.grid[0].length;
          const mapH = activeGeo.grid.length;
          const depth = layout.megaDepth ?? 0;
          const isCatAndMouse = layout.stalkerProfile === 'CAT_AND_MOUSE';

          if (aux.stareSfxCooldown > 0) {
            aux.stareSfxCooldown = Math.max(0, aux.stareSfxCooldown - dt);
          }
          if (aux.humCooldown > 0) {
            aux.humCooldown = Math.max(0, aux.humCooldown - dt);
          }

          const isWalkableCell = (wx: number, wy: number) => {
            const cGx = Math.floor(wrapCoord(wx, mapW));
            const cGy = Math.floor(wrapCoord(wy, mapH));
            return (
              !isSolidDungeonTile(activeGeo.grid[cGy][cGx]) &&
              (!activeGeo.floorH || activeGeo.floorH[cGy][cGx] > -5.5)
            );
          };
          const isSightOpenCell = (wx: number, wy: number) => {
            const cGx = Math.floor(wrapCoord(wx, mapW));
            const cGy = Math.floor(wrapCoord(wy, mapH));
            return !isSolidDungeonTile(activeGeo.grid[cGy][cGx]);
          };
          const hasSightLos = (x0: number, y0: number, x1: number, y1: number) => {
            const dx = wrapDelta(x1 - x0, mapW);
            const dy = wrapDelta(y1 - y0, mapH);
            const dist = Math.hypot(dx, dy);
            const steps = Math.max(1, Math.ceil(dist * 3.5));
            for (let i = 1; i < steps; i++) {
              const f = i / steps;
              if (!isSightOpenCell(x0 + dx * f, y0 + dy * f)) return false;
            }
            return true;
          };

          if (st.phase === 'DORMANT') {
            st.alertMode = 'IDLE';
            st.agitation = Math.max(0, st.agitation - dt * 0.08);
            st.stareTimer = 0;
            aux.corneredTimer = 0;
            aux.retreatElapsed = 0;
            aux.dormantTimer -= dt;

            if (aux.dormantTimer <= 0) {
              const elevatedCandidates: Array<[number, number]> = [];
              const openCandidates: Array<[number, number]> = [];

              for (let tries = 0; tries < 40; tries++) {
                const cx = Math.floor(Math.random() * mapW) + 0.5;
                const cy = Math.floor(Math.random() * mapH) + 0.5;
                if (!isWalkableCell(cx, cy)) continue;
                const dx = wrapDelta(cx - cam.x, mapW);
                const dy = wrapDelta(cy - cam.y, mapH);
                const d = Math.hypot(dx, dy);
                if (d < (isCatAndMouse ? 10 : 13) || d > 20) continue;
                const dotBehind = (dx * dirX + dy * dirY) / Math.max(0.01, d);
                if (dotBehind > -0.15) continue;

                const cGx = Math.floor(cx);
                const cGy = Math.floor(cy);
                const fH = activeGeo.floorH ? activeGeo.floorH[cGy]?.[cGx] ?? 0 : 0;
                if (fH > 0.3) elevatedCandidates.push([cx, cy]);
                else openCandidates.push([cx, cy]);
              }

              let picked: [number, number] | null = null;
              let wantPerch = false;
              if (elevatedCandidates.length > 0 && Math.random() < 0.45) {
                picked = elevatedCandidates[Math.floor(Math.random() * elevatedCandidates.length)];
                wantPerch = true;
              } else if (openCandidates.length > 0) {
                picked = openCandidates[Math.floor(Math.random() * openCandidates.length)];
              } else if (elevatedCandidates.length > 0) {
                picked = elevatedCandidates[Math.floor(Math.random() * elevatedCandidates.length)];
                wantPerch = true;
              }

              if (picked) {
                st.x = picked[0];
                st.y = picked[1];
                st.phase = wantPerch && !isCatAndMouse ? 'PERCH' : 'STALK';
                st.agitation = 0;
                st.stareTimer = 0;
                aux.corneredTimer = 0;
                aux.retreatElapsed = 0;
                aux.hiddenTimer = 0;
                aux.perchTimer = 14 + Math.random() * 14;
                aux.encounters += 1;
              } else {
                aux.dormantTimer = 3.5;
              }
            }
          } else {
            const toStX = wrapDelta(st.x - cam.x, mapW);
            const toStY = wrapDelta(st.y - cam.y, mapH);
            const dist = Math.max(0.05, Math.hypot(toStX, toStY));
            const dot = (toStX * dirX + toStY * dirY) / dist;
            const inFov = dot > 0.72 && dist < 19.5 && hasSightLos(cam.x, cam.y, st.x, st.y);

            if (st.phase === 'PERCH') {
              st.alertMode = 'IDLE';
              aux.perchTimer -= dt;
              if (inFov) {
                st.phase = 'FROZEN';
                st.alertMode = 'LENS';
                st.stareTimer = 0;
                st.agitation = Math.min(1, st.agitation + 0.12);
                if (aux.stareSfxCooldown <= 0 && dist < 14) {
                  aux.stareSfxCooldown = 5.5;
                  try {
                    ChiptuneAudio.playStalkerStare?.(0.38 + (1 - dist / 14) * 0.35);
                  } catch {}
                }
              } else if (aux.perchTimer <= 0) {
                if (Math.random() < 0.5) {
                  st.phase = 'STALK';
                  aux.hiddenTimer = 0;
                } else {
                  st.phase = 'DORMANT';
                  aux.dormantTimer = isCatAndMouse ? 14 + Math.random() * 10 : 28 + Math.random() * 16;
                }
              }
            } else if (st.phase === 'STALK') {
              st.alertMode = 'IDLE';
              st.agitation = Math.max(0, st.agitation - dt * 0.05);
              if (inFov) {
                st.phase = 'FROZEN';
                st.alertMode = 'LENS';
                st.stareTimer = 0;
                aux.hiddenTimer = 0;
                st.agitation = Math.min(1, st.agitation + 0.14);
                if (aux.stareSfxCooldown <= 0 && dist < 15) {
                  aux.stareSfxCooldown = 5.5;
                  try {
                    ChiptuneAudio.playStalkerStare?.(0.4 + (1 - dist / 15) * 0.35);
                  } catch {}
                }
              } else {
                aux.hiddenTimer += dt;
                if (aux.humCooldown <= 0 && dist < 17) {
                  aux.humCooldown = 9 + Math.random() * 5;
                  const pan = Math.max(-0.88, Math.min(0.88, (toStX * rightX + toStY * rightY) / dist));
                  const prox = Math.max(0.1, 1 - dist / 18);
                  try {
                    ChiptuneAudio.playSurveyorHum?.(pan, prox * 0.6);
                  } catch {}
                }
                if (aux.hiddenTimer > (isCatAndMouse ? 24 : 35)) {
                  st.phase = 'DORMANT';
                  aux.dormantTimer = isCatAndMouse ? 12 + Math.random() * 10 : 32 + Math.random() * 18;
                }
              }
            } else if (st.phase === 'FROZEN') {
              if (inFov) {
                st.stareTimer += dt;
                if (!isCatAndMouse) {
                  // Passive floors: brief cold lens stare, then deliberately withdraw and vanish cleanly
                  st.alertMode = 'LENS';
                  if (st.stareTimer >= 0.65 || dist < 5.0) {
                    st.phase = 'RETREAT';
                    aux.hiddenTimer = 0;
                    aux.corneredTimer = 0;
                    aux.retreatElapsed = 0;
                  }
                } else {
                  // Cat-and-mouse lower floors: escalate cleanly to active CHASE on scrutiny or proximity
                  st.agitation = Math.min(1, st.agitation + dt * (dist < 8.5 ? 0.68 : 0.36));
                  if ((dist < 8.5 && st.stareTimer >= 0.35) || st.stareTimer >= 0.7 || st.agitation >= 0.72) {
                    st.phase = 'CHASE';
                    st.alertMode = 'CHASE';
                    aux.hiddenTimer = 0;
                    try {
                      ChiptuneAudio.playStalkerStare?.(0.95);
                    } catch {}
                  } else {
                    st.alertMode = 'LENS';
                  }
                }
              } else {
                if (!isCatAndMouse) {
                  st.phase = 'RETREAT';
                  aux.hiddenTimer = 0;
                  aux.corneredTimer = 0;
                  aux.retreatElapsed = 0;
                } else {
                  st.phase = 'STALK';
                  st.alertMode = 'IDLE';
                  aux.hiddenTimer = 0;
                }
              }
            } else if (st.phase === 'RETREAT') {
              st.alertMode = 'LENS';
              aux.retreatElapsed += dt;
              if (!inFov) {
                aux.hiddenTimer += dt;
                aux.corneredTimer = Math.max(0, aux.corneredTimer - dt);
                if (aux.hiddenTimer > 1.2 || dist > 18.0) {
                  st.phase = 'DORMANT';
                  st.alertMode = 'IDLE';
                  aux.retreatElapsed = 0;
                  aux.dormantTimer = 45 + Math.random() * 25;
                  aux.orbitDir = Math.random() < 0.5 ? -1 : 1;
                }
              } else {
                aux.hiddenTimer = 0;
                if (!isCatAndMouse && (aux.retreatElapsed > 3.2 || dist < 4.2)) {
                  // Terminate passive pursuit via static vanish rather than kiting ahead of sprinting player
                  st.blackoutAlpha = Math.max(st.blackoutAlpha, 0.42);
                  st.phase = 'DORMANT';
                  st.alertMode = 'IDLE';
                  st.agitation = 0;
                  st.stareTimer = 0;
                  aux.retreatElapsed = 0;
                  aux.dormantTimer = 45 + Math.random() * 25;
                  aux.orbitDir = Math.random() < 0.5 ? -1 : 1;
                  try {
                    ChiptuneAudio.playStructuralShift?.(0, 0.35);
                  } catch {}
                }
              }
            } else if (st.phase === 'CHASE') {
              st.alertMode = 'CHASE';
              if (!inFov) {
                aux.hiddenTimer += dt;
                if (aux.hiddenTimer > 3.0 || dist > 14.0) {
                  st.phase = 'DORMANT';
                  st.alertMode = 'IDLE';
                  st.agitation = 0.2;
                  aux.dormantTimer = 14 + Math.random() * 12;
                }
              } else {
                aux.hiddenTimer = 0;
              }
            }

            // Movement steering & heavy lumbering stride kinematics
            let moveX = 0;
            let moveY = 0;
            let baseSpeed = 0;
            const nx = toStX / dist;
            const ny = toStY / dist;
            const tangX = -ny * aux.orbitDir;
            const tangY = nx * aux.orbitDir;

            if (st.phase === 'PERCH') {
              moveX = tangX;
              moveY = tangY;
              baseSpeed = 0.24;
            } else if (st.phase === 'STALK') {
              const desiredDist = isCatAndMouse ? 11.5 : 16.0 - Math.min(1.5, depth * 0.45);
              const radial = dist > desiredDist + 1.5 ? -0.68 : dist < desiredDist - 1.5 ? 0.52 : 0;
              moveX = nx * radial + tangX;
              moveY = ny * radial + tangY;
              baseSpeed = isCatAndMouse ? 1.45 : 0.95;
            } else if (st.phase === 'RETREAT') {
              moveX = nx * 0.78 + tangX * 0.72;
              moveY = ny * 0.78 + tangY * 0.72;
              baseSpeed = 2.65;
            } else if (st.phase === 'CHASE') {
              moveX = -nx;
              moveY = -ny;
              baseSpeed = 3.65;
            }

            const prevStride = st.stridePhase ?? 0;
            let effectiveSpeed = baseSpeed;
            if (baseSpeed > 0.35) {
              const strideRate = st.phase === 'CHASE' ? 4.4 : 2.8;
              const nextStride = prevStride + dt * strideRate;
              st.stridePhase = nextStride;
              const stridePulse = 0.48 + 0.85 * Math.pow(Math.abs(Math.sin(nextStride)), 1.6);
              effectiveSpeed = baseSpeed * stridePulse;
            }

            const mLen = Math.hypot(moveX, moveY);
            if (effectiveSpeed > 0 && mLen > 0.01) {
              const vx = (moveX / mLen) * effectiveSpeed * dt;
              const vy = (moveY / mLen) * effectiveSpeed * dt;
              let movedSt = 0;
              if (isWalkableCell(st.x + vx, st.y)) {
                st.x = wrapCoord(st.x + vx, mapW);
                movedSt += Math.abs(vx);
              }
              if (isWalkableCell(st.x, st.y + vy)) {
                st.y = wrapCoord(st.y + vy, mapH);
                movedSt += Math.abs(vy);
              }

              if (movedSt < effectiveSpeed * dt * 0.15) {
                aux.orbitDir *= -1;
              } else if (
                dist < 16.5 &&
                st.phase !== 'PERCH' &&
                Math.floor(prevStride / Math.PI) !== Math.floor((st.stridePhase ?? 0) / Math.PI)
              ) {
                const pan = Math.max(-0.92, Math.min(0.92, (toStX * rightX + toStY * rightY) / dist));
                const prox = Math.max(0.14, 1 - dist / 16.5);
                try {
                  ChiptuneAudio.playStalkerStep?.(pan, prox);
                } catch {}
              }
            }

            // Catch -> Non-lethal blackout & safe-tile relocation (long cooldown prevents chain-catches)
            if (st.phase !== 'DORMANT' && dist < 0.92 && st.blackoutAlpha < 0.1) {
              st.blackoutAlpha = 1.0;
              st.phase = 'DORMANT';
              st.agitation = 0;
              st.stareTimer = 0;
              aux.dormantTimer = 75 + Math.random() * 25;
              aux.corneredTimer = 0;
              aux.catchCount += 1;

              let destX = sim.lastSafeX;
              let destY = sim.lastSafeY;
              for (let tries = 0; tries < 40; tries++) {
                const cx = Math.floor(Math.random() * mapW) + 0.5;
                const cy = Math.floor(Math.random() * mapH) + 0.5;
                const cd = Math.hypot(wrapDelta(cx - cam.x, mapW), wrapDelta(cy - cam.y, mapH));
                if (cd <= 8) continue;
                const cGx = Math.floor(cx);
                const cGy = Math.floor(cy);
                const fH = activeGeo.floorH ? activeGeo.floorH[cGy]?.[cGx] ?? 0 : 0;
                if (fH <= -5.5) continue;
                if (isCircleBlockedOnGeo(activeGeo, cx, cy, fH + 0.5)) continue;
                destX = cx;
                destY = cy;
                break;
              }

              const dGx = ((Math.floor(destX) % mapW) + mapW) % mapW;
              const dGy = ((Math.floor(destY) % mapH) + mapH) % mapH;
              const destH = activeGeo.floorH ? activeGeo.floorH[dGy]?.[dGx] ?? 0 : 0;

              cam.x = destX;
              cam.y = destY;
              cam.eyeZ = destH + 0.5;
              cam.angle += Math.PI * (0.75 + Math.random() * 0.5);
              sim.velZ = 0;
              sim.lastSafeX = destX;
              sim.lastSafeY = destY;
              sim.lastSafeZ = destH + 0.5;
              sim.portalLatchBox = null;

              try {
                ChiptuneAudio.playStalkerStare?.(1.1);
                ChiptuneAudio.playStructuralShift?.(0, 1.0);
              } catch {}

              const catchLines = [
                'OPTICAL INTERFERENCE // POSITION RE-INDEXED',
                'SIGNAL DROPOUT // ORIENTATION FAULT',
                'SURVEYOR CONTACT // TELEMETRY RESET',
              ];
              showWhisper(catchLines[(aux.catchCount - 1) % catchLines.length], 4800, 'CRITICAL');
            }
          }
        }

        // Check stepping onto Exit threshold portal / service bulkhead
        const hasValidExit = activeGeo.exit.x >= 0 && activeGeo.exit.y >= 0;
        let exDist = Infinity;
        if (hasValidExit) {
          let exDx = cam.x - (activeGeo.exit.x + 0.5);
          let exDy = cam.y - (activeGeo.exit.y + 0.5);
          if (layout.wrapAround) {
            const mw = activeGeo.grid[0].length;
            const mh = activeGeo.grid.length;
            exDx = wrapDelta(exDx, mw);
            exDy = wrapDelta(exDy, mh);
          }
          exDist = Math.hypot(exDx, exDy);
          if (!layout.megastructure && exDist < 0.55) {
            triggerBulkheadOrExit();
          }
        }

        // Invisible one-shot floor message triggers (fire once per layer coordinate, then deactivate)
        for (const ins of activeGeo.inscriptions) {
          const lk = `${activeGeo.layerId}:${ins.x},${ins.y}`;
          if (triggeredLoreRef.current.has(lk)) continue;
          let dx = cam.x - (ins.x + 0.5);
          let dy = cam.y - (ins.y + 0.5);
          if (layout.wrapAround) {
            const mw = activeGeo.grid[0].length;
            const mh = activeGeo.grid.length;
            dx = wrapDelta(dx, mw);
            dy = wrapDelta(dy, mh);
          }
          if (dx * dx + dy * dy < 0.65 * 0.65) {
            triggeredLoreRef.current.add(lk);
            sim.lastFloorLoreKey = lk;
            if (ins.gaslightCompassKick) {
              sim.compassBias += ins.gaslightCompassKick;
            }
            if (ins.gaslightElevOverride) {
              sim.elevOverrideText = ins.gaslightElevOverride;
              sim.elevOverrideUntil = now + 8500;
            }
            if (layout.megastructure && ins.kind === 'GASLIGHT' && (layout.megaDepth ?? 0) < 3) {
              try {
                ChiptuneAudio.playDirectiveCarrier?.(layout.megaDepth ?? 0);
              } catch {}
            }
            showWhisper(ins.text, 5600, ins.kind || 'DEFAULT');
            break;
          }
        }

        // Compute best nearby interactable target
        let bestTarget: InteractTarget | null = null;
        let bestScore = Infinity;

        if (layout.megastructure) {
          const mw = activeGeo.grid[0].length;
          const mh = activeGeo.grid.length;

          for (const term of activeGeo.terminals) {
            const dx = wrapDelta(term.x + 0.5 - cam.x, mw);
            const dy = wrapDelta(term.y + 0.5 - cam.y, mh);
            const dist = Math.hypot(dx, dy);
            if (dist < 1.65) {
              const dot = (dx * dirX + dy * dirY) / Math.max(0.01, dist);
              if (dot > 0.35 && dist < bestScore) {
                bestScore = dist;
                bestTarget = {
                  kind: 'TERMINAL',
                  id: term.id,
                  title: term.label,
                  subtitle:
                    term.id === 'term-range-lance'
                      ? 'WEAPON LOCKER // TEST ISSUE'
                      : term.id === 'term-nacht-lance'
                        ? 'WALL MOUNT // ARC-LANCE'
                        : term.id === 'term-range-respawn'
                          ? 'RANGE CONSOLE // TARGET CONTROLLER'
                          : term.id === 'term-nacht-respawn'
                            ? 'BUNKER CONSOLE // WAVE RESET'
                            : term.kind === 'GV_UPLOAD'
                              ? megaStoryRef.current.gvUploaded
                                ? 'VISOR UPLINK // GV ONLINE'
                                : 'CRITICAL UPLINK // INSTALL GV'
                              : term.kind === 'RELAY_LOCK' && term.relayId
                                ? megaStoryRef.current.relaysUnlocked[term.relayId]
                                  ? 'MANUAL RELAY // OVERRIDDEN'
                                  : 'MANUAL RELAY // CALIBRATION REQUIRED'
                                : 'WALL CONSOLE // CRT',
                  verb:
                    term.id === 'term-range-lance' || term.id === 'term-nacht-lance'
                      ? rangeArmedRef.current
                        ? 'STOW ARC-LANCE'
                        : 'EQUIP ARC-LANCE'
                      : term.id === 'term-range-respawn' || term.id === 'term-nacht-respawn'
                        ? 'RESET TARGETS'
                        : term.kind === 'GV_UPLOAD'
                          ? megaStoryRef.current.gvUploaded
                            ? 'INSPECT UPLINK'
                            : 'MOUNT GV MODULE'
                          : term.kind === 'RELAY_LOCK' && term.relayId
                            ? megaStoryRef.current.relaysUnlocked[term.relayId]
                              ? 'INSPECT RELAY'
                              : 'CALIBRATE BREAKER'
                            : 'ACCESS LOG',
                  terminal: term,
                };
              }
            }
          }

          const activeProps =
            (activeGeo.layerId && layoutRef.current.megaLayers?.[activeGeo.layerId]?.scenery) ||
            layoutRef.current.scenery ||
            [];
          if (activeProps.length > 0) {
            const curDepth = layoutRef.current.megaDepth ?? 0;
            for (const prop of activeProps) {
              if (
                prop.kind !== 'OBS_BOOTH' &&
                prop.kind !== 'SIGNAL_PYLON' &&
                prop.kind !== 'CARD_MONUMENT'
              ) {
                continue;
              }
              const pDx = wrapDelta(prop.x + 0.5 - cam.x, mw);
              const pDy = wrapDelta(prop.y + 0.5 - cam.y, mh);
              const pDist = Math.hypot(pDx, pDy);
              if (pDist < 1.85) {
                const dot = (pDx * dirX + pDy * dirY) / Math.max(0.01, pDist);
                if (dot > 0.35 && pDist < bestScore) {
                  bestScore = pDist;
                  const synthTerm = buildMegaPropLogTerminal(prop, curDepth);
                  bestTarget = {
                    kind: 'TERMINAL',
                    id: synthTerm.id,
                    title: synthTerm.label,
                    subtitle: 'VENUTIAN TELEMETRY // INSPECT',
                    verb: 'READ TELEMETRY',
                    terminal: synthTerm,
                  };
                }
              }
            }
          }

          const bhList: MegaBulkhead[] =
            activeGeo.bulkheads.length > 0
              ? activeGeo.bulkheads
              : hasValidExit
                ? (() => {
                    let bx = activeGeo.exit.x;
                    let by = activeGeo.exit.y;
                    const dirs: Array<[number, number]> = [
                      [0, -1],
                      [1, 0],
                      [0, 1],
                      [-1, 0],
                    ];
                    for (const [ox, oy] of dirs) {
                      const nx = (((activeGeo.exit.x + ox) % mw) + mw) % mw;
                      const ny = (((activeGeo.exit.y + oy) % mh) + mh) % mh;
                      if (activeGeo.grid[ny]?.[nx] === 4 || activeGeo.grid[ny]?.[nx] === 9) {
                        bx = nx;
                        by = ny;
                        break;
                      }
                    }
                    return [
                      {
                        id: 'exit-portal',
                        x: activeGeo.exit.x,
                        y: activeGeo.exit.y,
                        wallX: bx,
                        wallY: by,
                        label: activeGeo.exit.label,
                        role: 'SURFACE_A' as const,
                      },
                    ];
                  })()
                : [];

          const footZ = (cam.eyeZ ?? 0.5) - 0.5;
          for (const bh of bhList) {
            const standFloorH = activeGeo.floorH ? activeGeo.floorH[bh.y]?.[bh.x] ?? 0 : 0;
            if (Math.abs(footZ - standFloorH) >= 0.85) continue;
            const bDx = wrapDelta(bh.wallX + 0.5 - cam.x, mw);
            const bDy = wrapDelta(bh.wallY + 0.5 - cam.y, mh);
            const bDist = Math.hypot(bDx, bDy);
            if (bDist < 1.85) {
              const dot = (bDx * dirX + bDy * dirY) / Math.max(0.01, bDist);
              if (dot > 0.32 && bDist < bestScore) {
                bestScore = bDist;
                bestTarget = {
                  kind: 'EXIT',
                  id: bh.id,
                  title: bh.label,
                  subtitle: bh.role === 'DESCENT_B' ? 'DESCENT INTERLOCK // 0xB' : 'SURFACE BULKHEAD // 0xA',
                  verb: bh.role === 'DESCENT_B' ? 'CYCLE INTERLOCK' : 'DISENGAGE LATCH',
                  bulkhead: bh,
                };
              }
            }
          }
        } else {
          for (const ent of entitiesRef.current) {
            const dx = ent.x + 0.5 - cam.x;
            const dy = ent.y + 0.5 - cam.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 1.38) {
              const dot = (dx * dirX + dy * dirY) / Math.max(0.01, dist);
              if (dot > 0.35 && dist < bestScore) {
                bestScore = dist;
                bestTarget = {
                  kind: 'ENTITY',
                  id: ent.id,
                  title: getCardDisplayName(ent.card.name),
                  subtitle: `${ent.featured ? 'Threshold Guardian · ' : ''}${getCardTribeLabel(ent.card)} · ${ent.card.attack} ATK / ${ent.card.health} HP`,
                  verb: 'Offer Vessel Swap',
                  featured: ent.featured,
                  entity: ent,
                };
              }
            }
          }

          for (const sh of layout.shrines || []) {
            if (usedShrinesRef.current.has(sh.id)) continue;
            const dx = sh.x + 0.5 - cam.x;
            const dy = sh.y + 0.5 - cam.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 1.38) {
              const dot = (dx * dirX + dy * dirY) / Math.max(0.01, dist);
              if (dot > 0.3 && dist < bestScore) {
                bestScore = dist;
                const isWayfinder = sh.kind === 'WAYFINDER_BRAZIER';
                bestTarget = {
                  kind: 'SHRINE',
                  id: sh.id,
                  title: isWayfinder ? 'Wayfinder Brazier' : 'Altar of Marrow & Sigils',
                  subtitle: isWayfinder ? 'Cartography Brazier' : 'Subterranean Bone Altar',
                  verb: isWayfinder ? 'Ignite Brazier' : 'Commune at Altar',
                  shrine: sh,
                };
              }
            }
          }

          if (exDist < 1.48) {
            const dx = layout.exit.x + 0.5 - cam.x;
            const dy = layout.exit.y + 0.5 - cam.y;
            const dot = (dx * dirX + dy * dirY) / Math.max(0.01, exDist);
            if (dot > 0.28 && exDist < bestScore) {
              bestScore = exDist;
              bestTarget = {
                kind: 'EXIT',
                id: 'exit-portal',
                title: layout.exit.label,
                subtitle: 'Threshold Archway',
                verb: 'Step Through',
              };
            }
          }

          for (const bh of activeGeo.bulkheads) {
            const bDx = bh.wallX + 0.5 - cam.x;
            const bDy = bh.wallY + 0.5 - cam.y;
            const bDist = Math.hypot(bDx, bDy);
            if (bDist < 1.85) {
              const dot = (bDx * dirX + bDy * dirY) / Math.max(0.01, bDist);
              if (dot > 0.30 && bDist < bestScore) {
                bestScore = bDist;
                bestTarget = {
                  kind: 'EXIT',
                  id: bh.id,
                  title: bh.label,
                  subtitle: 'UNMAPPED BREACH // 00',
                  verb: 'DESCEND INTO SHAFT',
                  bulkhead: bh,
                };
              }
            }
          }
        }

        if (layout.id === 'mega-nacht-test') {
          nachtBarriersRef.current.forEach((b, bi) => {
            if (b.planks >= b.maxPlanks) return;
            const bDx = b.x + 0.5 - cam.x;
            const bDy = b.y + 0.5 - cam.y;
            const bDist = Math.hypot(bDx, bDy);
            if (bDist < 2.05) {
              const dot = (bDx * dirX + bDy * dirY) / Math.max(0.01, bDist);
              if (dot > 0.28 && bDist < bestScore) {
                bestScore = bDist;
                bestTarget = {
                  kind: 'BARRIER',
                  id: `${b.id}-${b.planks}`,
                  title: `${b.label} [${b.planks}/${b.maxPlanks}]`,
                  subtitle: b.planks === 0 ? 'BREACHED PERIMETER' : 'DAMAGED BARRICADE',
                  verb: 'REINFORCE BARRIER',
                  barrierIdx: bi,
                };
              }
            }
          });
        }

        const promptKey = bestTarget ? `${bestTarget.kind}:${bestTarget.id}:${bestTarget.verb}` : '';
        if (promptKey !== sim.lastPromptKey) {
          sim.lastPromptKey = promptKey;
          interactTargetRef.current = bestTarget;
          setInteractTarget(bestTarget);
        }
      }

      // Render 3D scene
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          if (!rendererStateRef.current) {
            rendererStateRef.current = createFpsRendererState();
          }
          const renderLayout = layout.megastructure
            ? {
                ...layout,
                megaLayerId: activeGeo.layerId,
                grid: activeGeo.grid,
                floorH: activeGeo.floorH,
                ceilH: activeGeo.ceilH,
                ceilTopH: activeGeo.ceilTopH,
                wallH: activeGeo.wallH,
                scenery: activeGeo.scenery,
                terminals: activeGeo.terminals,
                inscriptions: activeGeo.inscriptions,
                exit: activeGeo.exit,
                bulkheads: activeGeo.bulkheads,
                portalSwaps: activeGeo.portalSwaps,
                directionalLoops: activeGeo.directionalLoops,
                turnBackZones: activeGeo.turnBackZones,
                shiftZones: activeGeo.shiftZones,
              }
            : {
                ...layout,
                grid: activeGeo.grid,
                bulkheads: activeGeo.bulkheads,
                portalSwaps: activeGeo.portalSwaps,
              };
          const renderTheme =
            layout.megastructure && activeGeo.wallHeightScaleOverride !== undefined
              ? { ...theme, wallHeightScale: activeGeo.wallHeightScaleOverride }
              : theme;
          renderDungeonFrame({
            ctx,
            state: rendererStateRef.current,
            now,
            cam,
            pos: { x: Math.floor(cam.x), y: Math.floor(cam.y) },
            dirAngle: cam.angle,
            grid: activeGeo.grid,
            layout: renderLayout,
            theme: renderTheme,
            entities: entitiesRef.current,
            usedShrineIds: usedShrinesRef.current,
            solidScenery: layout.megastructure ? activeGeo.solidScenery : solidScenery,
            spriteCache: spriteCacheRef.current,
            liteMode,
            stalker: layout.megastructure && stalkerEnabledRef.current ? stalkerRef.current : null,
            megaEnemies: layout.megastructure ? megaEnemiesRef.current : [],
            megaProjectiles: layout.megastructure ? megaProjectilesRef.current : [],
            megaWeapon: layout.megastructure
              ? {
                  ...megaWeaponRef.current,
                  equipped:
                    layout.id === 'mega-combat-test-range' || layout.id === 'mega-nacht-test'
                      ? rangeArmedRef.current
                      : megaStoryRef.current.hasMegaWeapon,
                }
              : null,
            debugOverlay: layout.megastructure && megaDebugEnabledRef.current ? megaDebugFlagsRef.current : undefined,
          });
        }
      }

      // Update 60 FPS Sliding Compass DOM directly (zero React re-render)
      if (compassTrackRef.current) {
        // North = -PI/2 -> deg 0 (drifts erratically in the unmapped Megastructure)
        const drift = layout.megastructure
          ? Math.sin(now * 0.00042) * 1.15 + Math.sin(now * 0.0019) * 0.16 + sim.compassBias
          : 0;
        const degAngle = ((cam.angle + Math.PI * 0.5 + drift) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
        const shiftPx = degAngle * COMPASS_PX_PER_RAD;
        compassTrackRef.current.style.transform = `translate3d(${-(shiftPx + COMPASS_CYCLE_PX)}px, 0, 0)`;
      }
      if (compassBeaconRef.current) {
        const dx = layout.exit.x + 0.5 - cam.x;
        const dy = layout.exit.y + 0.5 - cam.y;
        const dist = Math.hypot(dx, dy);
        const showBeacon = !layout.megastructure && (wayfinderRef.current || mode === 'POST_BOSS' || dist < 6.0);
        if (showBeacon) {
          const targetAng = Math.atan2(dy, dx);
          const diff = normalizeAngleDiff(targetAng, cam.angle);
          const clampedOffset = Math.max(-124, Math.min(124, diff * COMPASS_PX_PER_RAD));
          compassBeaconRef.current.style.opacity = '1';
          compassBeaconRef.current.style.transform = `translate3d(${clampedOffset}px, 0, 0)`;
        } else {
          compassBeaconRef.current.style.opacity = '0';
        }
      }

      // Throttled direct-DOM facility elevation telemetry update
      if (layout.megastructure && elevReadoutRef.current && now - sim.lastHudUpdate >= 150) {
        sim.lastHudUpdate = now;
        if (now >= sim.nextGlitchAt && sim.elevOverrideUntil < now) {
          sim.elevOverrideUntil = now + 3200;
          sim.nextGlitchAt = now + 32000 + Math.random() * 26000;
          const glitches = [
            'CH-R // DIRECTIVE ACTIVE',
            'HEMISPHERE SYNC // FAULT',
            'ELEV +04.2M // OVERFLOW',
            'CH-R CARRIER // 0.00 DB',
          ];
          sim.elevOverrideText = glitches[Math.floor(Math.random() * glitches.length)];
        }
        if (sim.elevOverrideUntil > now && sim.elevOverrideText) {
          elevReadoutRef.current.textContent = sim.elevOverrideText;
        } else if (activeGeo.elevLabelOverride) {
          elevReadoutRef.current.textContent = activeGeo.elevLabelOverride;
        } else {
          const depth = layout.megaDepth ?? 0;
          const mw = activeGeo.grid[0].length;
          const mh = activeGeo.grid.length;
          const curGx = ((Math.floor(cam.x) % mw) + mw) % mw;
          const curGy = ((Math.floor(cam.y) % mh) + mh) % mh;
          const gH = activeGeo.floorH ? activeGeo.floorH[curGy]?.[curGx] ?? 0 : 0;
          const relElev = (-1 - depth + gH * 0.35).toFixed(1);
          elevReadoutRef.current.textContent =
            layout.id === 'mega-combat-test-range'
              ? `ELEV ${relElev}M // SANDBOX RANGE-01`
              : layout.id === 'mega-nacht-test'
                ? `ELEV ${relElev}M // SANDBOX NACHT-01`
                : `ELEV ${relElev}M // LAYER ${activeGeo.layerId}`;
        }
      }

      // Adaptive automap: redraws every frame while the player is moving or turning (so the
      // minimap never visibly steps against the 60 Hz viewport) and drops to ~10 Hz when idle.
      // Disabled in POST_BOSS dungeons.
      let automapMs = 0;
      if (mode !== 'POST_BOSS') {
        const moved =
          Math.abs(cam.x - sim.lastAutomapX) > 0.002 ||
          Math.abs(cam.y - sim.lastAutomapY) > 0.002 ||
          Math.abs(normalizeAngleDiff(cam.angle, sim.lastAutomapAng)) > 0.002;
        if (moved || now - sim.lastAutomapAt >= 100 || activeGeo.layerId !== sim.lastAutomapLayer) {
          sim.lastAutomapAt = now;
          sim.lastAutomapX = cam.x;
          sim.lastAutomapY = cam.y;
          sim.lastAutomapAng = cam.angle;
          sim.lastAutomapLayer = activeGeo.layerId;
          const aT = perfOn ? performance.now() : 0;
          drawAutomapCanvas(minimapCanvasRef.current, false);
          if (perfOn) automapMs = performance.now() - aT;
        }
      }

      if (perfOn) {
        const pf = perfAccumRef.current;
        const nowP = performance.now();
        const dtFrame = nowP - pf.lastRaf;
        pf.lastRaf = nowP;
        if (!modalPausedRef.current && dtFrame > 0 && dtFrame < 500) {
          pf.frameMs.push(dtFrame);
          pf.jsMs.push(nowP - perfT0);
          pf.rayMs.push(fpsPerfProbe.rayMs);
          pf.putMs.push(fpsPerfProbe.putMs);
          pf.drawMs.push(fpsPerfProbe.drawMs);
          pf.overlayMs.push(fpsPerfProbe.overlayMs);
          pf.automapMs.push(automapMs);
        }
        if (nowP - pf.lastPaint >= 500 && pf.frameMs.length > 0 && perfOverlayRef.current) {
          pf.lastPaint = nowP;
          const avg = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
          const sorted = [...pf.frameMs].sort((x, y) => x - y);
          const p95 = sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))] : 0;
          const fm = avg(pf.frameMs);
          perfOverlayRef.current.textContent =
            `PERF ${layout.id} ${layout.megastructure ? 'S0' + (layout.megaDepth ?? 0) : ''}\n` +
            `fps ${fm > 0 ? (1000 / fm).toFixed(1) : '--'}  frame ${fm.toFixed(1)}ms  p95 ${p95.toFixed(1)}ms\n` +
            `js(total) ${avg(pf.jsMs).toFixed(2)}ms\n` +
            ` raycast ${avg(pf.rayMs).toFixed(2)}  upload ${avg(pf.putMs).toFixed(2)}\n` +
            ` blit ${avg(pf.drawMs).toFixed(2)}  overlay ${avg(pf.overlayMs).toFixed(2)}\n` +
            ` automap ${avg(pf.automapMs).toFixed(2)}\n` +
            `n=${pf.frameMs.length}`;
          pf.frameMs.length = 0; pf.jsMs.length = 0; pf.rayMs.length = 0; pf.putMs.length = 0;
          pf.drawMs.length = 0; pf.overlayMs.length = 0; pf.automapMs.length = 0;
        }
      } else if (perfOverlayRef.current && perfOverlayRef.current.textContent) {
        perfOverlayRef.current.textContent = '';
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [grid, layout, theme, solidScenery, liteMode, mode, showWhisper, triggerBulkheadOrExit, drawAutomapCanvas]);

  // Pointer & Mouse drag fallback handlers for the main canvas viewport
  const handleViewportPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') {
      if (!isTouchMode) setIsTouchMode(true);
      return;
    }
    if (modalPausedRef.current) return;

    const wasLocked = document.pointerLockElement === canvasRef.current;
    dragLookRef.current = {
      active: true,
      lastX: e.clientX,
      lastY: e.clientY,
      totalDist: 0,
      wasLocked,
    };

    const hasMegaLance =
      layout.megastructure &&
      ((layout.id === 'mega-combat-test-range' || layout.id === 'mega-nacht-test') ? rangeArmedRef.current : megaStoryRef.current.hasMegaWeapon);

    // Right-click engages Arc-Lance down-the-barrel ADS zoom
    if (e.button === 2) {
      e.preventDefault();
      if (hasMegaLance && !megaWeaponRef.current.overheated) {
        adsHeldRef.current = true;
        setIsAds(true);
      }
      if (!wasLocked && canvasRef.current?.requestPointerLock) {
        try {
          const res = canvasRef.current.requestPointerLock() as unknown as Promise<void> | undefined;
          if (res && typeof res.catch === 'function') res.catch(() => {});
        } catch {}
      }
      return;
    }

    // Left-click is strictly weapon fire when locked (interaction is [E] only)
    if (e.button === 0 && wasLocked && hasMegaLance) {
      fireMegaWeapon();
      return;
    }

    if (!wasLocked && canvasRef.current?.requestPointerLock) {
      try {
        const res = canvasRef.current.requestPointerLock() as unknown as Promise<void> | undefined;
        if (res && typeof res.catch === 'function') {
          res.catch(() => {});
        }
      } catch {}
    }
  };

  const handleViewportPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    if (!dragLookRef.current.active || modalPausedRef.current) return;
    if (document.pointerLockElement === canvasRef.current) return; // Handled by mousemove movementX

    const dx = e.clientX - dragLookRef.current.lastX;
    const dy = e.clientY - dragLookRef.current.lastY;
    dragLookRef.current.lastX = e.clientX;
    dragLookRef.current.lastY = e.clientY;
    dragLookRef.current.totalDist += Math.hypot(dx, dy);

    const adsSens = 1 - adsBlendRef.current * 0.45;
    camRef.current.angle += dx * 0.0044 * adsSens;
    camRef.current.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, camRef.current.pitch - dy * 0.0018 * adsSens));
  };

  const handleViewportPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    if ((e.buttons & 1) === 0) dragLookRef.current.active = false;
    if (e.button === 2) {
      adsHeldRef.current = false;
      setIsAds(false);
    }
  };

  // Touch handlers: Right-side camera drag look + Left analog thumbstick
  const handleViewportTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!isTouchMode) setIsTouchMode(true);
    if (modalPausedRef.current) return;

    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === joyVecRef.current.touchId) continue;
      if (touchLookRef.current.touchId === null) {
        touchLookRef.current = { touchId: t.identifier, lastX: t.clientX, lastY: t.clientY };
      }
    }
  };

  const handleViewportTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchLookRef.current.touchId === null || modalPausedRef.current) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === touchLookRef.current.touchId) {
        const dx = t.clientX - touchLookRef.current.lastX;
        const dy = t.clientY - touchLookRef.current.lastY;
        touchLookRef.current.lastX = t.clientX;
        touchLookRef.current.lastY = t.clientY;
        camRef.current.angle += dx * 0.0062;
        camRef.current.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, camRef.current.pitch - dy * 0.0022));
      }
    }
  };

  const handleViewportTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === touchLookRef.current.touchId) {
        touchLookRef.current.touchId = null;
      }
    }
  };

  // Virtual Analog Stick Handlers (mobile)
  const handleStickTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (!isTouchMode) setIsTouchMode(true);
    const t = e.changedTouches[0];
    if (!t) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ox = rect.left + rect.width * 0.5;
    const oy = rect.top + rect.height * 0.5;
    const dx = t.clientX - ox;
    const dy = t.clientY - oy;
    const maxR = 38;
    const mag = Math.hypot(dx, dy);
    const clampedR = Math.min(maxR, mag);
    const ang = Math.atan2(dy, dx);
    const nx = mag > 0.01 ? (Math.cos(ang) * clampedR) / maxR : 0;
    const ny = mag > 0.01 ? (Math.sin(ang) * clampedR) / maxR : 0;
    joyVecRef.current = { x: nx, y: ny, touchId: t.identifier, originX: ox, originY: oy };
    setStickKnob({ x: nx * maxR, y: ny * maxR, active: true });
  };

  const handleStickTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (joyVecRef.current.touchId === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === joyVecRef.current.touchId) {
        const dx = t.clientX - joyVecRef.current.originX;
        const dy = t.clientY - joyVecRef.current.originY;
        const maxR = 38;
        const mag = Math.hypot(dx, dy);
        const clampedR = Math.min(maxR, mag);
        const ang = Math.atan2(dy, dx);
        const nx = mag > 0.01 ? (Math.cos(ang) * clampedR) / maxR : 0;
        const ny = mag > 0.01 ? (Math.sin(ang) * clampedR) / maxR : 0;
        joyVecRef.current.x = nx;
        joyVecRef.current.y = ny;
        setStickKnob({ x: nx * maxR, y: ny * maxR, active: true });
      }
    }
  };

  const handleStickTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === joyVecRef.current.touchId) {
        joyVecRef.current = { x: 0, y: 0, touchId: null, originX: 0, originY: 0 };
        setStickKnob({ x: 0, y: 0, active: false });
      }
    }
  };

  const interactAccent =
    interactTarget?.kind === 'ENTITY'
      ? interactTarget.featured
        ? '#fbbf24'
        : theme.accentHex
      : interactTarget?.kind === 'SHRINE'
        ? interactTarget.shrine.kind === 'WAYFINDER_BRAZIER'
          ? '#38bdf8'
          : '#fbbf24'
        : interactTarget?.kind === 'BARRIER'
          ? '#fbbf24'
          : interactTarget?.kind === 'TERMINAL'
          ? interactTarget.terminal.kind === 'GV_UPLOAD'
            ? '#34d399'
            : interactTarget.terminal.kind === 'RELAY_LOCK' && interactTarget.terminal.relayId
              ? megaStory.relaysUnlocked[interactTarget.terminal.relayId]
                ? '#4ade80'
                : '#fbbf24'
              : '#6cb896'
          : interactTarget?.kind === 'EXIT'
            ? layout.megastructure
              ? interactTarget.bulkhead?.role === 'DESCENT_B'
                ? '#f87171'
                : '#e2e8f0'
              : theme.portalStroke
            : theme.trimHex;

  const isMega = Boolean(layout.megastructure);
  const isMegaArmed = isMega && ((combatRangeActive || nachtTestActive) ? rangeArmed : megaStory.hasMegaWeapon);
  const isMegaRegen = Boolean(megaHudCombat.hpRegenerating);
  const isMegaCritical = megaHudCombat.hp <= 32;
  const megaPanelAccent =
    megaHudCombat.overheated || isMegaCritical
      ? '#ef4444'
      : isMegaRegen || isMegaArmed
        ? '#38bdf8'
        : '#64748b';

  return (
    <div
      className={
        isMega
          ? 'relative w-full h-full select-none overflow-hidden text-[#cbd5e1] font-mono'
          : 'relative w-full h-full select-none overflow-hidden text-[#e7decb]'
      }
      style={{ backgroundColor: theme.voidColor }}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={handleViewportPointerDown}
      onPointerMove={handleViewportPointerMove}
      onPointerUp={handleViewportPointerUp}
      onPointerCancel={() => {
        dragLookRef.current.active = false;
      }}
      onTouchStart={handleViewportTouchStart}
      onTouchMove={handleViewportTouchMove}
      onTouchEnd={handleViewportTouchEnd}
    >
      {/* Main 3D Raycasted Viewport */}
      <canvas
        ref={canvasRef}
        width={1280}
        height={720}
        className="absolute inset-0 w-full h-full block cursor-crosshair [image-rendering:pixelated]"
      />

      <pre
        ref={perfOverlayRef}
        data-testid="perf-overlay"
        className="absolute bottom-3 left-3 z-[60] pointer-events-none m-0 px-2 py-1 bg-black/75 border border-[#4ade80]/60 text-[10px] leading-[1.25] font-mono text-[#86efac] empty:hidden"
      />

      {/* Diegetic Suit/Visor Boot Scanline Sweep (fires on dispenser equip) */}
      {isMega && (megaHudCombat.equipBoot ?? 0) > 0.02 && (() => {
        const bootT = 1 - Math.max(0, Math.min(1, (megaHudCombat.equipBoot ?? 0) / 1.25));
        const edgeAlpha = Math.sin(bootT * Math.PI) * 0.42;
        return (
          <div
            className="absolute inset-0 z-30 pointer-events-none overflow-hidden"
            style={{
              boxShadow: `inset 0 0 95px rgba(56, 189, 248, ${edgeAlpha.toFixed(3)})`,
            }}
          >
            <div
              className="absolute left-0 right-0 h-[2px] bg-[#7dd3fc]/80"
              style={{
                top: `${(bootT * 110 - 5).toFixed(1)}%`,
                boxShadow: '0 0 18px rgba(56, 189, 248, 0.85)',
                opacity: Math.max(0, 1 - Math.abs(bootT - 0.5) * 1.85),
              }}
            />
          </div>
        );
      })()}

      {/* Halo/CoD Hybrid Combat Vignette (persistent crimson tunnel while damaged + impact spike + cyan regen shimmer) */}
      {isMega && (megaHudCombat.hurtFlash > 0.02 || megaHudCombat.hp < 82) && (() => {
        const missing = Math.max(0, Math.min(1, (82 - megaHudCombat.hp) / 82));
        const critPulse = megaHudCombat.hp <= 32 ? 0.14 : 0;
        const redAlpha = Math.min(0.88, Math.max(megaHudCombat.hurtFlash * 0.72, missing * 0.58 + critPulse));
        const spread = Math.round(95 + missing * 75 + megaHudCombat.hurtFlash * 45);
        return (
          <div
            className={`absolute inset-0 z-30 pointer-events-none ${megaHudCombat.hp <= 32 && !megaHudCombat.hpRegenerating ? 'animate-pulse' : ''}`}
            style={{
              boxShadow: `inset 0 0 ${spread}px rgba(185, 28, 28, ${redAlpha.toFixed(3)})`,
            }}
          />
        );
      })()}
      {isMega && megaHudCombat.hpRegenerating && megaHudCombat.hp < 100 && (
        <div
          className="absolute inset-0 z-30 pointer-events-none"
          style={{
            boxShadow: 'inset 0 0 70px rgba(56, 189, 248, 0.16)',
          }}
        />
      )}

      {/* Megastructure Directional Threat Arc & Unified Combat HUD */}
      {isMega && megaHudCombat.hurtDirAlpha > 0.04 && (
        <div
          className="absolute left-1/2 top-1/2 w-[148px] h-[148px] z-30 pointer-events-none"
          style={{
            opacity: Math.min(1, megaHudCombat.hurtDirAlpha),
            transform: `translate(-50%, -50%) rotate(${megaHudCombat.hurtRelAngle.toFixed(1)}deg)`,
            filter: 'drop-shadow(0 0 6px rgba(239, 68, 68, 0.9))',
          }}
        >
          <svg viewBox="0 0 148 148" className="w-full h-full">
            <path
              d="M 46 14 A 62 62 0 0 1 102 14"
              fill="none"
              stroke="#ef4444"
              strokeWidth="4"
              strokeLinecap="butt"
            />
            <polygon points="74,4 68,12 80,12" fill="#fca5a5" />
          </svg>
        </div>
      )}
      {isMega && (isMegaArmed || combatRangeActive || nachtTestActive || megaHudCombat.hp < 100) && (() => {
        const bootFrac =
          isMegaArmed && (megaHudCombat.equipBoot ?? 0) > 0.02
            ? Math.max(0, Math.min(1, 1 - (megaHudCombat.equipBoot ?? 0) / 1.15))
            : 1;
        const shownHp = Math.round(megaHudCombat.hp * bootFrac);
        const shownCharge = Math.round(megaHudCombat.charge * bootFrac);
        const barColor = isMegaCritical
          ? '#ef4444'
          : isMegaRegen
            ? '#38bdf8'
            : megaHudCombat.hp < 70
              ? '#f59e0b'
              : '#bae6fd';
        return (
          <div
            data-testid="mega-combat-hud"
            className={`absolute left-4 z-20 pointer-events-none font-mono bg-[#0a0e13]/92 border border-[#334155] border-l-2 shadow-[0_8px_24px_rgba(0,0,0,0.85)] transition-opacity duration-200 ${
              isTouchMode ? 'bottom-[140px] px-2.5 py-1.5 min-w-[196px]' : 'bottom-4 px-3 py-2 min-w-[218px]'
            }`}
            style={{
              borderLeftColor: megaPanelAccent,
              opacity: isMegaArmed ? 0.25 + bootFrac * 0.75 : 1,
            }}
          >
            <div className="flex items-center justify-between text-[10px] tracking-[0.14em] text-[#94a3b8] mb-1">
              <span className={isMegaRegen ? 'text-[#38bdf8]' : isMegaCritical ? 'text-[#ef4444] font-bold animate-pulse' : ''}>
                {isMegaRegen ? 'RECHARGING' : isMegaCritical ? 'CRITICAL' : 'SHIELD // VITAL'}
              </span>
              <span
                className={
                  isMegaCritical
                    ? 'text-[#ef4444] font-bold animate-pulse'
                    : isMegaRegen
                      ? 'text-[#7dd3fc] font-bold'
                      : megaHudCombat.hp <= 55
                        ? 'text-[#f59e0b] font-bold'
                        : 'text-[#e2e8f0]'
                }
              >
                {shownHp}%
              </span>
            </div>
            <div className="relative w-full h-2 bg-[#16202c] mb-2 overflow-hidden border border-[#1e293b]">
              <div
                className="h-full transition-all duration-100"
                style={{
                  width: `${shownHp}%`,
                  backgroundColor: barColor,
                  boxShadow: isMegaRegen
                    ? '0 0 10px rgba(56, 189, 248, 0.75)'
                    : isMegaCritical
                      ? '0 0 8px rgba(239, 68, 68, 0.65)'
                      : 'none',
                }}
              />
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(90deg, transparent, transparent 18px, rgba(10,14,19,0.65) 18px, rgba(10,14,19,0.65) 20px)',
                }}
              />
            </div>

            {isMegaArmed ? (
              <>
                <div className="flex items-center justify-between text-[10px] tracking-[0.14em] text-[#94a3b8] mb-1">
                  <span className={megaHudCombat.overheated ? 'text-[#ef4444] font-bold animate-pulse' : ''}>
                    {megaHudCombat.overheated ? `OVERHEAT ${megaHudCombat.overheatTimer.toFixed(1)}S` : 'ARC-LANCE'}
                  </span>
                  <span
                    className={
                      megaHudCombat.overheated
                        ? 'text-[#fca5a5] font-bold'
                        : megaHudCombat.charge <= 2
                          ? 'text-[#ef4444] font-bold animate-pulse'
                          : megaHudCombat.charge <= 4
                            ? 'text-[#f59e0b] font-bold'
                            : 'text-[#38bdf8] font-bold'
                    }
                  >
                    {megaHudCombat.overheated ? 'VENTING' : `${shownCharge}/8`}
                  </span>
                </div>
                {megaHudCombat.overheated ? (
                  <div className="relative w-full h-2.5 bg-[#1e293b] border border-[#7f1d1d]/80 overflow-hidden">
                    <div
                      className="h-full bg-[#ef4444] transition-all duration-75"
                      style={{ width: `${Math.min(100, (megaHudCombat.overheatTimer / 4.0) * 100)}%` }}
                    />
                  </div>
                ) : (
                  <div className="flex gap-1">
                    {[0, 1, 2, 3].map((cellIdx) => {
                      const litA = shownCharge >= cellIdx * 2 + 1;
                      const litB = shownCharge >= cellIdx * 2 + 2;
                      const cellHex =
                        megaHudCombat.charge >= 5
                          ? '#38bdf8'
                          : megaHudCombat.charge >= 3
                            ? '#f59e0b'
                            : '#ef4444';
                      const cellGlow =
                        megaHudCombat.charge >= 5
                          ? '0 0 6px rgba(56, 189, 248, 0.65)'
                          : megaHudCombat.charge >= 3
                            ? '0 0 6px rgba(245, 158, 11, 0.55)'
                            : '0 0 6px rgba(239, 68, 68, 0.65)';
                      const lowPulse = megaHudCombat.charge <= 2 ? 'animate-pulse' : '';
                      return (
                        <div
                          key={cellIdx}
                          className="flex-1 p-[2px] bg-[#06090d] border border-[#334155] flex gap-[2px] h-2.5"
                        >
                          <span
                            className={`flex-1 h-full ${litA ? lowPulse : ''}`}
                            style={{
                              backgroundColor: litA ? cellHex : '#1e293b',
                              boxShadow: litA ? cellGlow : 'none',
                            }}
                          />
                          <span
                            className={`flex-1 h-full ${litB ? lowPulse : ''}`}
                            style={{
                              backgroundColor: litB ? cellHex : '#1e293b',
                              boxShadow: litB ? cellGlow : 'none',
                            }}
                          />
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            ) : (
              <div className="flex items-center justify-between gap-3 text-[9.5px] tracking-[0.12em]">
                <span className="text-[#64748b]">SIDEARM // UNARMED</span>
                <span className="text-[#94a3b8]">
                  {layout.id === 'mega-nacht-test' ? 'WALL MOUNT [25,19]' : 'LOCKER [13,24]'}
                </span>
              </div>
            )}

            <div className="border-t border-[#1e293b] pt-1 mt-1.5 flex items-center justify-between text-[9px] tracking-[0.14em]">
              <span>
                {isMegaArmed ? (
                  megaHudCombat.graceTimer > 0.05 ? (
                    <span className="text-[#fbbf24]">GRACE {megaHudCombat.graceTimer.toFixed(1)}S</span>
                  ) : megaHudCombat.overheated ? (
                    <span className="text-[#ef4444] font-bold animate-pulse">VENTING</span>
                  ) : megaHudCombat.charge <= 2 ? (
                    <span className="text-[#f59e0b] font-bold">CAP LOW</span>
                  ) : (
                    <span className="text-[#38bdf8]">CAP READY</span>
                  )
                ) : (
                  <span className="text-[#64748b]">STANDBY</span>
                )}
              </span>
              {megaHudCombat.hostilesTotal > 0 && (
                <span>
                  {megaHudCombat.hostilesAlive === 0 ? (
                    <span className="text-[#4ade80] font-bold">CLEAR</span>
                  ) : (
                    <span className="text-[#94a3b8]">
                      HOSTILES <span className="text-[#e2e8f0]">{megaHudCombat.hostilesAlive}/{megaHudCombat.hostilesTotal}</span>
                    </span>
                  )}
                </span>
              )}
            </div>
          </div>
        );
      })()}

      {/* Top-Left: Facility Telemetry Plaque vs Diegetic Location Plaque */}
      {isMega ? (
        <div
          className="absolute top-3.5 left-4 z-20 pointer-events-none max-w-[340px]"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="px-3 py-2 bg-[#0a0e13]/92 border border-[#334155] border-l-2 border-l-[#dc2626] font-mono shadow-[0_6px_18px_rgba(0,0,0,0.85)]">
            <div
              ref={elevReadoutRef}
              className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#94a3b8] whitespace-nowrap"
            >
              {layout.id === 'mega-combat-test-range'
                ? 'ELEV 0.0M // SANDBOX RANGE-01'
                : layout.id === 'mega-nacht-test'
                  ? 'ELEV 0.0M // SANDBOX NACHT-01'
                  : `ELEV -0${(layout.megaDepth ?? 0) + 1}.0M // LAYER ${layout.megaLayerId || '00-A'}`}
            </div>
            <h2 className="text-[12px] font-bold uppercase tracking-[0.16em] text-[#cbd5e1] leading-tight mt-0.5">
              {layout.title}
            </h2>
            {layout.subtitle && (
              <div className="text-[9.5px] uppercase tracking-[0.14em] text-[#64748b] mt-0.5">
                {layout.subtitle}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div
          className="absolute top-3.5 left-4 z-20 pointer-events-none max-w-[330px]"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div
            className="px-3.5 py-2 bg-[#090708]/78 backdrop-blur-[2px] border-l-2 shadow-[0_6px_22px_rgba(0,0,0,0.85)]"
            style={{ borderLeftColor: theme.trimHex }}
          >
            <div
              className="text-[9px] uppercase tracking-[0.26em] font-semibold"
              style={{ color: theme.accentHex }}
            >
              {theme.label}
            </div>
            <h2 className="font-['Cinzel',_serif] text-[13.5px] font-black uppercase tracking-[0.18em] text-[#f5ead4] leading-tight mt-0.5">
              {layout.title}
            </h2>
            {layout.subtitle && (
              <div className="text-[10.5px] italic text-[#b6a792] tracking-wide mt-0.5">
                {layout.subtitle}
              </div>
            )}
          </div>

          {mode === 'SANDBOX' && (
            <div className="mt-2 flex items-center gap-1.5 pointer-events-auto">
              <button
                type="button"
                onClick={reseedEntities}
                className="px-2.5 py-1 bg-[#110d0e]/88 hover:bg-[#1e1618] border border-[#6e5a44]/75 hover:border-[#e2be7d] text-[9.5px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.14em] text-[#e2cba6] transition-colors cursor-pointer"
              >
                Reseed Vessels [R]
              </button>
              <button
                type="button"
                onClick={triggerSafeExit}
                className="px-2.5 py-1 bg-[#110d0e]/88 hover:bg-[#241316] border border-[#5c484b]/75 hover:border-stone-300 text-[9.5px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.14em] text-stone-300 transition-colors cursor-pointer"
              >
                Return
              </button>
            </div>
          )}
        </div>
      )}

      {/* Top-Center: Cold Steel Facility Heading Strip vs Brass Sliding Compass */}
      {isMega ? (
        <div className="absolute top-3.5 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
          <div className="relative w-64 sm:w-80 h-7 overflow-hidden bg-[#0a0e13]/90 border border-[#334155] font-mono">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1px] h-2 bg-[#dc2626] z-20" />
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[1px] h-1.5 bg-[#cbd5e1] z-20" />
            <div ref={compassBeaconRef} className="hidden" />
            <div
              ref={compassTrackRef}
              className="absolute top-0 left-1/2 h-full flex items-center will-change-transform"
            >
              {[0, 1, 2].map((cycle) =>
                COMPASS_LABELS.map((tick) => {
                  const offsetPx = cycle * COMPASS_CYCLE_PX + (tick.deg / 360) * COMPASS_CYCLE_PX;
                  return (
                    <div
                      key={`${cycle}-${tick.label}`}
                      className="absolute top-0 bottom-0 -translate-x-1/2 flex flex-col items-center justify-center"
                      style={{ left: `${offsetPx}px` }}
                    >
                      <span
                        className={
                          tick.major
                            ? 'text-[10px] font-bold tracking-[0.1em] leading-none'
                            : 'text-[9px] font-medium tracking-[0.08em] text-[#64748b] leading-none'
                        }
                        style={
                          tick.major
                            ? { color: tick.label === 'N' ? '#dc2626' : '#cbd5e1' }
                            : undefined
                        }
                      >
                        {tick.label}
                      </span>
                      <div className="w-px h-1.5 bg-[#334155] mt-0.5" />
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="absolute top-3.5 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
          <div
            className="relative w-64 sm:w-80 h-8 overflow-hidden bg-[#0a0809]/82 border border-[#5e4c36]/80 shadow-[0_6px_20px_rgba(0,0,0,0.88)]"
            style={{
              maskImage: 'linear-gradient(90deg, transparent 0%, black 16%, black 84%, transparent 100%)',
              WebkitMaskImage: 'linear-gradient(90deg, transparent 0%, black 16%, black 84%, transparent 100%)',
            }}
          >
            {/* Fixed center brass lubber notch */}
            <div
              className="absolute top-0 left-1/2 -translate-x-1/2 w-[2px] h-2.5 z-20"
              style={{ backgroundColor: theme.trimHex }}
            />
            <div
              className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rotate-45 z-20"
              style={{ backgroundColor: theme.trimHex }}
            />

            {/* Sliding Exit Beacon Diamond (when Wayfinder lit or close to Exit) */}
            <div
              ref={compassBeaconRef}
              className="absolute top-[10px] left-1/2 -ml-1.5 w-3 h-3 rotate-45 border z-10 transition-opacity duration-300"
              style={{
                opacity: 0,
                backgroundColor: theme.portalStroke,
                borderColor: '#ffffff',
                boxShadow: `0 0 8px rgba(${theme.portalGlowRgb}, 0.9)`,
              }}
            />

            {/* Seamless 3-cycle compass tape centered inside 320px track */}
            <div
              ref={compassTrackRef}
              className="absolute top-0 left-1/2 h-full flex items-center will-change-transform"
            >
              {[0, 1, 2].map((cycle) =>
                COMPASS_LABELS.map((tick) => {
                  const offsetPx = cycle * COMPASS_CYCLE_PX + (tick.deg / 360) * COMPASS_CYCLE_PX;
                  return (
                    <div
                      key={`${cycle}-${tick.label}`}
                      className="absolute top-0 bottom-0 -translate-x-1/2 flex flex-col items-center justify-center"
                      style={{ left: `${offsetPx}px` }}
                    >
                      <span
                        className={
                          tick.major
                            ? "font-['Cinzel',_serif] text-[11px] font-black tracking-[0.12em] leading-none"
                            : "font-['Cinzel',_serif] text-[9px] font-semibold tracking-[0.08em] text-[#8d8170] leading-none"
                        }
                        style={
                          tick.major
                            ? { color: tick.label === 'N' ? '#fbbf24' : '#eadbc2' }
                            : undefined
                        }
                      >
                        {tick.label}
                      </span>
                      <div className="w-px h-1.5 bg-[#6c5b48]/70 mt-1" />
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {isMega && (megaDebugEnabled || combatRangeActive || nachtTestActive) && (
        <div className="absolute top-[48px] left-1/2 -translate-x-1/2 z-20 pointer-events-none flex items-center gap-1 whitespace-nowrap px-2 py-0.5 bg-[#06090d]/82 border border-[#1e293b] font-mono text-[8px] sm:text-[9px] font-bold uppercase tracking-[0.12em]">
          <span className="text-[#64748b] mr-0.5">DEV //</span>
          <span
            className={
              megaDebugFlags.showBoundaries
                ? 'px-1.5 py-0.5 bg-[#082f49]/95 border border-[#22d3ee] text-[#67e8f9]'
                : 'px-1.5 py-0.5 bg-[#0a0e13]/85 border border-[#334155] text-[#64748b]'
            }
          >
            [J] BOUNDS
          </span>
          <span
            className={
              megaDebugFlags.highlightStalker
                ? 'px-1.5 py-0.5 bg-[#450a0a]/95 border border-[#f87171] text-[#fca5a5]'
                : 'px-1.5 py-0.5 bg-[#0a0e13]/85 border border-[#334155] text-[#64748b]'
            }
          >
            [U] STALKER
          </span>
          <span
            className={
              megaDebugFlags.disableEnemies
                ? 'px-1.5 py-0.5 bg-[#052e16]/95 border border-[#4ade80] text-[#86efac]'
                : 'px-1.5 py-0.5 bg-[#0a0e13]/85 border border-[#334155] text-[#64748b]'
            }
          >
            [K] PEACEFUL
          </span>
          <span
            className={
              showDepthSelector
                ? 'px-1.5 py-0.5 bg-[#082f49]/95 border border-[#22d3ee] text-[#67e8f9]'
                : 'px-1.5 py-0.5 bg-[#0a0e13]/85 border border-[#334155] text-[#64748b]'
            }
          >
            [N] DEPTHS
          </span>
          <span
            className={
              megaStory.gvUploaded
                ? 'px-1.5 py-0.5 bg-[#052e16]/95 border border-[#4ade80] text-[#86efac]'
                : 'px-1.5 py-0.5 bg-[#0a0e13]/85 border border-[#334155] text-[#64748b]'
            }
          >
            [G] RESET GV
          </span>
        </div>
      )}

      {/* Top-Right: Auxiliary Sensor vs Framed Automap Canvas (disabled in POST_BOSS) */}
      {mode === 'POST_BOSS' ? null : isMega ? (
        <div
          className="absolute top-3.5 right-4 z-20 pointer-events-auto font-mono"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => setMapExpanded((prev) => !prev)}
            title="Expand Auxiliary Sensor [M]"
            className="group relative block p-1 bg-[#0a0e13]/92 border border-[#334155] hover:border-[#64748b] transition-colors cursor-pointer"
          >
            <canvas
              ref={minimapCanvasRef}
              width={136}
              height={136}
              className="w-[116px] h-[116px] sm:w-[136px] sm:h-[136px] block [image-rendering:pixelated]"
            />
            <div className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 bg-[#090d12] border border-[#334155] text-[8.5px] font-bold uppercase tracking-[0.14em] text-[#94a3b8] group-hover:text-[#cbd5e1]">
              AUX [M]
            </div>
          </button>
        </div>
      ) : (
        <div
          className="absolute top-3.5 right-4 z-20 pointer-events-auto"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => setMapExpanded((prev) => !prev)}
            title="Expand Cartography Chart [M]"
            className="group relative block p-1 bg-[#0b090a]/88 border border-[#6a563d]/85 hover:border-[#e2be7d] shadow-[0_8px_24px_rgba(0,0,0,0.92)] transition-colors cursor-pointer"
          >
            <canvas
              ref={minimapCanvasRef}
              width={136}
              height={136}
              className="w-[116px] h-[116px] sm:w-[136px] sm:h-[136px] block"
            />
            <div className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 bg-[#0d0a09]/90 border border-[#5e4c36]/80 text-[8.5px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.14em] text-[#cbb899] group-hover:text-[#fde68a]">
              Map [M]
            </div>
          </button>
        </div>
      )}

      {/* Center Crosshair / Occult Reticle */}
      {!offeringEntity && !activeShrine && !activeTerminal && !mapExpanded && !isPaused && (
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 pointer-events-none">
          {isMega ? (
            (() => {
              const rGap = Math.round(5 + megaHudCombat.crosshairBloom * 10 + (megaHudCombat.overheated ? 4 : 0));
              const rCol = interactTarget
                ? interactAccent
                : !isMegaArmed
                  ? 'rgba(203, 213, 225, 0.68)'
                  : megaHudCombat.overheated || megaHudCombat.charge <= 2
                    ? '#ef4444'
                    : megaHudCombat.charge <= 4
                      ? '#f59e0b'
                      : '#38bdf8';
              const rShadow = '0 0 2px rgba(0, 0, 0, 0.92)';
              const showMicroBar = isMegaArmed && (megaHudCombat.overheated || megaHudCombat.charge <= 2);
              const microPct = megaHudCombat.overheated
                ? Math.min(100, (megaHudCombat.overheatTimer / 4.0) * 100)
                : Math.min(100, (megaHudCombat.charge / 8) * 100);
              const microCol = megaHudCombat.overheated || megaHudCombat.charge <= 1 ? '#ef4444' : '#f59e0b';
              const showHm = megaHudCombat.hitmarker > 0.04;
              const hmSpread = 6 + (1 - megaHudCombat.hitmarker) * 4;
              const hmLen = megaHudCombat.hitmarkerKill ? 10 : 8;
              const hmCol = megaHudCombat.hitmarkerKill ? '#ef4444' : '#e0f2fe';
              const hmGlow = megaHudCombat.hitmarkerKill ? '0 0 6px #fbbf24' : '0 0 5px #38bdf8';
              return (
                <div className="relative w-0 h-0">
                  <div className="transition-opacity duration-150" style={{ opacity: isAds ? 0.16 : 1 }}>
                    <div
                      className="absolute"
                      style={{
                        left: '-1px',
                        top: '-1px',
                        width: '2px',
                        height: '2px',
                        backgroundColor: rCol,
                        boxShadow: rShadow,
                      }}
                    />
                    <div
                      className="absolute"
                      style={{
                        right: `${rGap}px`,
                        top: '-1px',
                        width: '7px',
                        height: '2px',
                        backgroundColor: rCol,
                        boxShadow: rShadow,
                      }}
                    />
                    <div
                      className="absolute"
                      style={{
                        left: `${rGap}px`,
                        top: '-1px',
                        width: '7px',
                        height: '2px',
                        backgroundColor: rCol,
                        boxShadow: rShadow,
                      }}
                    />
                    <div
                      className="absolute"
                      style={{
                        bottom: `${rGap}px`,
                        left: '-1px',
                        width: '2px',
                        height: '7px',
                        backgroundColor: rCol,
                        boxShadow: rShadow,
                      }}
                    />
                    <div
                      className="absolute"
                      style={{
                        top: `${rGap}px`,
                        left: '-1px',
                        width: '2px',
                        height: '7px',
                        backgroundColor: rCol,
                        boxShadow: rShadow,
                      }}
                    />
                  </div>
                  {showMicroBar && (
                    <div
                      className="absolute bg-[#0a0e13]/90 border border-[#334155]/90 overflow-hidden"
                      style={{ left: '-18px', top: '22px', width: '36px', height: '3px' }}
                    >
                      <div
                        className="h-full transition-all duration-75"
                        style={{ width: `${microPct}%`, backgroundColor: microCol }}
                      />
                    </div>
                  )}
                  {showHm &&
                    [45, 135, 225, 315].map((deg) => (
                      <div
                        key={deg}
                        className="absolute left-0 top-0"
                        style={{
                          transform: `rotate(${deg}deg)`,
                          opacity: Math.min(1, megaHudCombat.hitmarker),
                        }}
                      >
                        <div
                          style={{
                            position: 'absolute',
                            left: '-1px',
                            bottom: `${hmSpread}px`,
                            width: '2px',
                            height: `${hmLen}px`,
                            backgroundColor: hmCol,
                            boxShadow: hmGlow,
                          }}
                        />
                      </div>
                    ))}
                </div>
              );
            })()
          ) : (
            <div
              className="w-2.5 h-2.5 rotate-45 border transition-all duration-150"
              style={{
                borderColor: interactTarget ? interactAccent : 'rgba(229, 217, 195, 0.35)',
                backgroundColor: interactTarget ? 'rgba(255, 248, 225, 0.24)' : 'transparent',
                transform: interactTarget ? 'scale(1.3)' : 'scale(1)',
                boxShadow: interactTarget ? `0 0 10px ${interactAccent}` : 'none',
              }}
            />
          )}
        </div>
      )}

      {/* Bottom-Center: Facility Telemetry / Floating Lore Whisper + Interaction Ribbon */}
      <div
        className="absolute inset-x-4 z-20 flex flex-col items-center gap-2 pointer-events-none"
        style={{ bottom: 'max(1rem, env(safe-area-inset-bottom))' }}
        onPointerDown={(e) => e.stopPropagation()}
      >
        {isMega && gvInstallAnim && (
        <div className="pointer-events-none fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#04140d]/80 font-mono">
          <div className="border-2 border-[#34d399] bg-[#061811]/95 px-6 py-4 text-center shadow-[0_0_32px_rgba(52,211,153,0.45)] animate-pulse">
            <div className="text-[10px] tracking-[0.28em] text-[#6ee7b7] uppercase">
              VISOR SUB-MODULE DETECTED // 1420.4 MHz
            </div>
            <div className="mt-1.5 text-base font-bold tracking-[0.2em] text-[#a7f3d0] uppercase">
              MOUNTING GV CARRIER INTERFACE...
            </div>
            <div className="mt-2 h-1.5 w-64 bg-[#0b291d] overflow-hidden mx-auto">
              <div className="h-full w-full bg-[#34d399] animate-pulse" />
            </div>
          </div>
        </div>
      )}

      {/* GV VISOR MODULE */}
      {isMega && <style>{`
            @keyframes gvBarIdle {
              0%, 100% { transform: scaleY(0.35); opacity: 0.65; }
              50% { transform: scaleY(0.95); opacity: 1; }
            }
            @keyframes gvBarTx {
              0%, 100% { transform: scaleY(0.25); }
              35% { transform: scaleY(1.0); }
              70% { transform: scaleY(0.55); }
            }
            @keyframes gvGlitch {
              0%, 92%, 100% { transform: translate(-50%, -50%) skewX(0deg); text-shadow: 0 0 8px rgba(74,222,128,0.55); }
              94% { transform: translate(calc(-50% + 2px), -50%) skewX(-4deg); text-shadow: -2px 0 rgba(52,211,153,0.9), 2px 0 rgba(248,113,113,0.75); }
              96% { transform: translate(calc(-50% - 2px), -50%) skewX(3deg); text-shadow: 2px 0 rgba(52,211,153,0.9), -2px 0 rgba(56,189,248,0.75); }
              98% { transform: translate(-50%, calc(-50% + 1px)) skewX(0deg); text-shadow: 0 0 12px rgba(74,222,128,0.85); }
            }
          `}</style>}
      {isMega && megaStory.gvUploaded && (
        <>
          <div className="pointer-events-none fixed top-[196px] right-4 z-30 flex items-center gap-2.5 px-2.5 py-1.5 bg-[#05110c]/92 border border-[#34d399]/65 font-mono shadow-[0_0_16px_rgba(16,185,129,0.28)]">
            <div className="flex items-end gap-[2px] h-4 w-6">
              {[0.55, 0.9, 0.7, 1.0, 0.6].map((h, i) => (
                <div
                  key={i}
                  className={gvCommLine ? 'w-[3px] bg-[#34d399] origin-bottom' : 'w-[3px] bg-[#2a8562] origin-bottom'}
                  style={{
                    height: Math.round(h * 16) + 'px',
                    animation: gvCommLine
                      ? `gvBarTx ${0.38 + i * 0.09}s ease-in-out ${i * 0.07}s infinite`
                      : `gvBarIdle ${1.35 + i * 0.22}s ease-in-out ${i * 0.18}s infinite`,
                  }}
                />
              ))}
            </div>
            <div className="leading-tight">
              <div className="text-[9px] font-bold tracking-[0.22em] text-[#6ee7b7]">GV // UPLINK</div>
              <div className="text-[8px] tracking-[0.14em] text-[#34d399]/80">
                {gvCommLine ? 'TX ACTIVE' : 'CARRIER IDLE'}
              </div>
            </div>
          </div>
        </>
      )}

      {isMega && gvCommLine && (
        <div
          className="pointer-events-none fixed top-[32%] left-1/2 z-40 max-w-xl px-5 py-2.5 bg-[#05120d]/92 border-y-2 border-x border-[#34d399]/80 text-[#a7f3d0] text-[12px] tracking-[0.08em] font-mono text-center shadow-[0_0_28px_rgba(16,185,129,0.35)] overflow-hidden"
          style={{ animation: 'gvGlitch 2.4s steps(2, end) infinite' }}
        >
          <div
            className="pointer-events-none absolute inset-0 opacity-25"
            style={{
              backgroundImage:
                'repeating-linear-gradient(to bottom, rgba(0,0,0,0) 0px, rgba(0,0,0,0) 2px, rgba(0,0,0,0.9) 3px)',
            }}
          />
          <div className="relative z-10">{gvCommLine}</div>
        </div>
      )}
      {whisperText && (
          isMega ? (
            <div
              className={
                whisperKind === 'GASLIGHT'
                  ? 'max-w-xl px-4 py-1.5 bg-[#0a0e13]/92 border border-[#334155] border-l-2 text-center font-mono'
                  : 'max-w-xl px-4 py-1.5 bg-[#0a0e13]/92 border border-[#475569] border-l-2 text-center font-mono'
              }
              style={{
                borderLeftColor:
                  whisperKind === 'CRITICAL'
                    ? '#ef4444'
                    : whisperKind === 'GASLIGHT'
                      ? '#64748b'
                      : '#38bdf8',
              }}
            >
              <p
                className={
                  whisperKind === 'GASLIGHT'
                    ? 'text-[11px] sm:text-[12px] tracking-[0.1em] uppercase text-[#94a3b8]'
                    : 'text-[11px] sm:text-[12px] tracking-[0.1em] uppercase text-[#cbd5e1]'
                }
              >
                {whisperText}
              </p>
            </div>
          ) : (
            <div className="max-w-xl px-5 py-1.5 bg-[#090708]/78 border-y border-[#6e5a44]/60 text-center shadow-[0_6px_22px_rgba(0,0,0,0.85)]">
              <p className="font-['Cinzel',_serif] text-[12px] sm:text-[13px] italic tracking-[0.06em] text-[#e9dec9]">
                “{whisperText}”
              </p>
            </div>
          )
        )}

        {interactTarget && !offeringEntity && !activeShrine && !activeTerminal && !mapExpanded && !isPaused && (
          isMega ? (
            <button
              type="button"
              onClick={interactWithCurrentTarget}
              className="pointer-events-auto group px-4 py-2 bg-[#0a0e13]/94 hover:bg-[#111822] border text-center transition-colors cursor-pointer font-mono"
              style={{ borderColor: interactAccent }}
            >
              <div
                className="text-[9px] uppercase tracking-[0.22em] font-semibold"
                style={{ color: interactAccent }}
              >
                {interactTarget.subtitle}
              </div>
              <div className="mt-0.5 flex items-center justify-center gap-2.5">
                <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#cbd5e1]">
                  {interactTarget.title}
                </span>
                <span
                  className="px-2 py-0.5 bg-[#06090d] border text-[9.5px] font-bold uppercase tracking-[0.14em]"
                  style={{ borderColor: interactAccent, color: interactAccent }}
                >
                  {isTouchMode ? interactTarget.verb : `[E] ${interactTarget.verb}`}
                </span>
              </div>
            </button>
          ) : (
            <button
              type="button"
              onClick={interactWithCurrentTarget}
              className="pointer-events-auto group px-5 py-2 bg-[#0d090a]/92 hover:bg-[#1a1314] border shadow-[0_10px_30px_rgba(0,0,0,0.94)] text-center transition-colors cursor-pointer"
              style={{ borderColor: interactAccent }}
            >
              <div
                className="text-[9px] uppercase tracking-[0.24em] font-semibold"
                style={{ color: interactAccent }}
              >
                {interactTarget.subtitle}
              </div>
              <div className="mt-0.5 flex items-center justify-center gap-2.5">
                <span className="font-['Cinzel',_serif] text-sm font-black uppercase tracking-[0.16em] text-[#f5ead4]">
                  {interactTarget.title}
                </span>
                <span className="px-2 py-0.5 bg-[#1b1513] border border-[#b48f55]/80 text-[9.5px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.16em] text-[#fcecc8]">
                  {isTouchMode ? interactTarget.verb : `[E / Space] ${interactTarget.verb}`}
                </span>
              </div>
            </button>
          )
        )}

        {/* Quiet auto-fading desktop controls hint */}
        {!isTouchMode && !(isMega && (layout.megaDepth ?? 0) > 0) && (
          isMega ? (
            <div
              className="transition-opacity duration-700 text-[9.5px] font-mono uppercase tracking-[0.16em] text-[#64748b] bg-[#0a0e13]/75 px-3 py-0.5 border border-[#1e293b]"
              style={{ opacity: hasMovedOnce && isPointerLocked ? 0 : hasMovedOnce ? 0.45 : 0.9 }}
            >
              {isMegaArmed ? 'LMB FIRE // RMB ADS // ' : ''}WASD MOVE // SHIFT SPRINT // SPACE JUMP // {isPointerLocked ? 'MOUSE LOOK (ESC)' : 'CLICK/DRAG LOOK'} // E INTERACT // M AUX
            </div>
          ) : (
            <div
              className="transition-opacity duration-700 text-[9.5px] font-['Cinzel',_serif] uppercase tracking-[0.2em] text-[#b4a48f]/75 bg-[#090708]/55 px-3 py-0.5 border border-[#4a3c2d]/40"
              style={{ opacity: hasMovedOnce && isPointerLocked ? 0 : hasMovedOnce ? 0.45 : 0.9 }}
            >
              WASD Move · Shift Sprint · {isPointerLocked ? 'Mouse Look (ESC Free)' : 'Click/Drag Look'} · E Interact · M Map
            </div>
          )
        )}
      </div>

      {/* Mobile Touch Controls */}
      {isTouchMode && !offeringEntity && !activeShrine && !activeTerminal && !mapExpanded && !isPaused && (
        isMega ? (
          <>
            <div
              data-testid="touch-stick"
              onPointerDown={(e) => e.stopPropagation()}
              onTouchStart={handleStickTouchStart}
              onTouchMove={handleStickTouchMove}
              onTouchEnd={handleStickTouchEnd}
              onTouchCancel={handleStickTouchEnd}
              className="absolute bottom-4 left-4 z-30 w-28 h-28 bg-[#0a0e13]/80 border border-[#334155] flex items-center justify-center touch-none"
            >
              <div className="w-16 h-16 border border-[#1e293b]" />
              <div
                className="absolute w-10 h-10 bg-[#1e293b] border border-[#94a3b8]"
                style={{
                  transform: `translate3d(${stickKnob.x}px, ${stickKnob.y}px, 0)`,
                }}
              />
            </div>

            {isMegaArmed && (() => {
              const fireBorder =
                megaHudCombat.overheated || megaHudCombat.charge <= 2
                  ? '#ef4444'
                  : megaHudCombat.charge <= 4
                    ? '#f59e0b'
                    : '#38bdf8';
              const fireGlow =
                megaHudCombat.overheated || megaHudCombat.charge <= 2
                  ? 'rgba(239, 68, 68, 0.28)'
                  : megaHudCombat.charge <= 4
                    ? 'rgba(245, 158, 11, 0.24)'
                    : 'rgba(56, 189, 248, 0.24)';
              const fireText =
                megaHudCombat.overheated || megaHudCombat.charge <= 2
                  ? 'text-[#ef4444] animate-pulse'
                  : megaHudCombat.charge <= 4
                    ? 'text-[#f59e0b]'
                    : 'text-[#38bdf8]';
              return (
                <button
                  type="button"
                  data-testid="touch-fire-btn"
                  onPointerDown={(e) => e.stopPropagation()}
                  onTouchStart={(e) => {
                    e.stopPropagation();
                    touchFireHeldRef.current = true;
                    fireMegaWeapon();
                  }}
                  onTouchMove={(e) => e.stopPropagation()}
                  onTouchEnd={(e) => {
                    e.stopPropagation();
                    touchFireHeldRef.current = false;
                  }}
                  onTouchCancel={(e) => {
                    e.stopPropagation();
                    touchFireHeldRef.current = false;
                  }}
                  className={`absolute bottom-4 right-4 z-30 w-20 h-20 bg-[#0a0e13]/88 border-2 font-mono flex flex-col items-center justify-center touch-none select-none active:scale-95 transition-transform ${fireText}`}
                  style={{ borderColor: fireBorder, boxShadow: `0 0 14px ${fireGlow}` }}
                >
                  <span className="text-[11px] font-bold uppercase tracking-[0.16em]">
                    {megaHudCombat.overheated ? 'VENT' : 'FIRE'}
                  </span>
                  <span className="text-[9px] font-bold tracking-[0.12em] text-[#cbd5e1] mt-0.5">
                    {megaHudCombat.overheated ? `${megaHudCombat.overheatTimer.toFixed(1)}S` : `${megaHudCombat.charge}/8`}
                  </span>
                </button>
              );
            })()}

            <button
              type="button"
              data-testid="touch-jump-btn"
              onPointerDown={(e) => e.stopPropagation()}
              onTouchStart={(e) => {
                e.stopPropagation();
                jumpQueuedRef.current = true;
              }}
              onTouchMove={(e) => e.stopPropagation()}
              onTouchEnd={(e) => e.stopPropagation()}
              className={`absolute bottom-4 ${isMegaArmed ? 'right-[104px]' : 'right-4'} z-30 w-14 h-14 bg-[#0a0e13]/85 border border-[#475569] font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#cbd5e1] flex items-center justify-center touch-none select-none active:bg-[#1e293b]`}
            >
              JMP
            </button>

            {isMegaArmed && (
              <button
                type="button"
                data-testid="touch-ads-btn"
                onPointerDown={(e) => e.stopPropagation()}
                onTouchStart={(e) => {
                  e.stopPropagation();
                  const next = !adsHeldRef.current;
                  adsHeldRef.current = next;
                  setIsAds(next);
                }}
                onTouchMove={(e) => e.stopPropagation()}
                onTouchEnd={(e) => e.stopPropagation()}
                className={`absolute bottom-[80px] right-[104px] z-30 w-14 h-10 bg-[#0a0e13]/88 border font-mono text-[10px] font-bold uppercase tracking-[0.14em] flex items-center justify-center touch-none select-none transition-colors ${
                  isAds
                    ? 'border-[#38bdf8] text-[#38bdf8] shadow-[0_0_10px_rgba(56,189,248,0.35)]'
                    : 'border-[#475569] text-[#cbd5e1] active:bg-[#1e293b]'
                }`}
              >
                ADS
              </button>
            )}

            {interactTarget && (
              <button
                type="button"
                data-testid="touch-act-btn"
                onPointerDown={(e) => e.stopPropagation()}
                onTouchStart={(e) => e.stopPropagation()}
                onClick={interactWithCurrentTarget}
                className={`absolute ${isMegaArmed ? 'bottom-[104px]' : 'bottom-[84px]'} right-4 z-30 px-4 py-2.5 bg-[#0a0e13]/92 border text-[11px] font-mono font-bold uppercase tracking-[0.16em] text-[#cbd5e1] touch-manipulation select-none`}
                style={{ borderColor: interactAccent }}
              >
                ACT
              </button>
            )}
          </>
        ) : (
          <>
            <div
              onTouchStart={handleStickTouchStart}
              onTouchMove={handleStickTouchMove}
              onTouchEnd={handleStickTouchEnd}
              onTouchCancel={handleStickTouchEnd}
              className="absolute bottom-5 left-5 z-30 w-28 h-28 rounded-full bg-[#0b090a]/55 border-2 border-[#786144]/70 backdrop-blur-[1px] flex items-center justify-center touch-none"
            >
              <div className="w-16 h-16 rounded-full border border-[#5e4c36]/45" />
              <div
                className="absolute w-11 h-11 rounded-full bg-[#241c17]/90 border-2 border-[#d4af74]/90 shadow-[0_4px_14px_rgba(0,0,0,0.85)]"
                style={{
                  transform: `translate3d(${stickKnob.x}px, ${stickKnob.y}px, 0)`,
                }}
              />
            </div>

            {interactTarget && (
              <button
                type="button"
                onClick={interactWithCurrentTarget}
                className="absolute bottom-7 right-5 z-30 px-4 py-3 rounded-full bg-[#17110e]/92 border-2 text-[11px] font-['Cinzel',_serif] font-black uppercase tracking-[0.16em] text-[#fef0c7] shadow-[0_6px_22px_rgba(0,0,0,0.92)] touch-manipulation"
                style={{ borderColor: interactAccent }}
              >
                Act
              </button>
            )}
          </>
        )
      )}

      {/* Expanded Auxiliary Sensor / Cartography Modal */}
      {mapExpanded && (
        isMega ? (
          <div
            onClick={() => {
              setMapExpanded(false);
              resumePointerLock();
            }}
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute inset-0 z-40 bg-black/85 flex items-center justify-center p-6 font-mono"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg bg-[#0a0e13] border border-[#334155] p-5"
            >
              <div className="flex items-start justify-between gap-4 border-b border-[#1e293b] pb-3">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#dc2626]">
                    AUXILIARY SENSOR // NO CARTOGRAPHY LOCK
                  </div>
                  <h3 className="text-sm font-bold uppercase tracking-[0.16em] text-[#cbd5e1] mt-1">
                    {layout.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMapExpanded(false);
                    resumePointerLock();
                  }}
                  className="px-3 py-1.5 bg-[#090d12] hover:bg-[#141c26] border border-[#475569] text-[10px] font-bold uppercase tracking-[0.16em] text-[#cbd5e1] cursor-pointer"
                >
                  [M / ESC] CLOSE
                </button>
              </div>

              <div className="mt-4 flex justify-center">
                <canvas
                  ref={expandedMapCanvasRef}
                  width={380}
                  height={380}
                  className="w-[300px] h-[300px] sm:w-[360px] sm:h-[360px] border border-[#334155] bg-[#090d12] [image-rendering:pixelated]"
                />
              </div>

              <div className="mt-3 text-center text-[10px] uppercase tracking-[0.14em] text-[#64748b]">
                STATUS: BOUNDARY ECHO NULL // LAYER DRIFT UNCOMPENSATED
              </div>
            </div>
          </div>
        ) : (
          <div
            onClick={() => setMapExpanded(false)}
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute inset-0 z-40 bg-black/82 backdrop-blur-[3px] flex items-center justify-center p-6"
          >
            <RitualReliquaryShell
              variant="obsidian"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg p-6"
            >
              <div className="flex items-start justify-between gap-4 border-b border-stone-800 pb-3">
                <div>
                  <div className="text-[9.5px] uppercase tracking-[0.24em]" style={{ color: theme.accentHex }}>
                    Cartography Ledger
                  </div>
                  <h3 className="font-['Cinzel',_serif] text-lg font-black uppercase tracking-[0.16em] text-[#f5ead4] mt-0.5">
                    {layout.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setMapExpanded(false)}
                  className="px-3 py-1.5 bg-[#161012] hover:bg-[#241a1d] border border-stone-600 text-[10px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.16em] text-stone-200 cursor-pointer"
                >
                  Close [M]
                </button>
              </div>

              <div className="mt-4 flex justify-center">
                <canvas
                  ref={expandedMapCanvasRef}
                  width={380}
                  height={380}
                  className="w-[300px] h-[300px] sm:w-[360px] sm:h-[360px] border border-[#5e4c36]/80 bg-[#080608]"
                />
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-[10px] font-['Cinzel',_serif] uppercase tracking-[0.14em] text-[#c2b29b]">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 bg-[#fef3c7] inline-block rotate-45" /> Explorer
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#f43f5e] inline-block" /> Vessel ({entities.length})
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#fbbf24] inline-block" /> Bone Altar
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#38bdf8] inline-block" /> Wayfinder
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 inline-block rotate-45" style={{ backgroundColor: theme.portalStroke }} /> Exit Archway
                </span>
              </div>
            </RitualReliquaryShell>
          </div>
        )
      )}

      {/* Dead-Phosphor CRT Terminal Modal */}
      {activeTerminal && (() => {
        const entries = activeTerminal.entries;
        const safeIdx = entries.length > 0 ? Math.min(entries.length - 1, Math.max(0, terminalEntryIdx)) : 0;
        const curEntry = entries[safeIdx];
        const closeTerminal = () => {
          setActiveTerminal(null);
          try {
            ChiptuneAudio.playTerminalBeep?.('close');
          } catch {}
          resumePointerLock();
        };
        const stepTerminal = (dir: -1 | 1) => {
          if (entries.length <= 1) return;
          setTerminalEntryIdx((prev) => (prev + dir + entries.length) % entries.length);
          try {
            ChiptuneAudio.playTerminalBeep?.('scroll');
          } catch {}
        };
        return (
          <div
            onClick={closeTerminal}
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute inset-0 z-40 bg-black/85 flex items-center justify-center p-6 font-mono"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-2xl bg-[#060b09] border-2 border-[#2d5a47] p-5 text-[#7fd4ad] shadow-[0_0_24px_rgba(6,11,9,0.95)]"
            >
              <div
                className="pointer-events-none absolute inset-0 opacity-20"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(to bottom, rgba(0,0,0,0) 0px, rgba(0,0,0,0) 2px, rgba(0,0,0,0.8) 3px)',
                }}
              />
              <div className="relative z-10 flex items-start justify-between gap-4 border-b border-[#1d3f31] pb-3">
                <div>
                  <div className="text-[10px] uppercase tracking-[0.22em] text-[#4da17c]">
                    {activeTerminal.label}
                  </div>
                  <h3 className="text-sm font-bold uppercase tracking-[0.14em] text-[#9be4c2] mt-0.5">
                    {activeTerminal.header}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={closeTerminal}
                  className="px-3 py-1 bg-[#0a1410] hover:bg-[#11241c] border border-[#2d5a47] text-[10px] font-bold uppercase tracking-[0.14em] text-[#7fd4ad] cursor-pointer"
                >
                  [ESC] DISCONNECT
                </button>
              </div>
              {activeTerminal.kind === 'RELAY_LOCK' &&
                activeTerminal.relayId &&
                !megaStory.relaysUnlocked[activeTerminal.relayId] && (() => {
                  const bands: Record<string, [[number, number], [number, number]]> = {
                    'relay-03-1': [[36, 60], [52, 74]],
                    'relay-03-2': [[18, 40], [60, 80]],
                    'relay-03-3': [[62, 84], [24, 44]],
                  };
                  const pair = bands[activeTerminal.relayId] || [[38, 62], [30, 54]];
                  const [bandMin, bandMax] = pair[Math.min(1, relayGame.locks)];
                  const inZoneNow = relayGame.pos >= bandMin && relayGame.pos <= bandMax;
                  const boxBorder =
                    relayGame.flash === 'HIT'
                      ? 'border-[#34d399] shadow-[0_0_18px_rgba(52,211,153,0.35)]'
                      : relayGame.flash === 'MISS'
                        ? 'border-[#f87171] shadow-[0_0_18px_rgba(248,113,113,0.35)]'
                        : 'border-[#fbbf24]/60';
                  return (
                    <div className={`relative z-10 mt-3 mb-4 p-3.5 bg-[#09120e] border transition-all ${boxBorder}`}>
                      <div className="flex items-center justify-between text-[10px] tracking-[0.18em] uppercase text-[#fcd34d]">
                        <span>RELAY CALIBRATION // PHASE LOCK ({relayGame.locks}/2)</span>
                        <div className="flex items-center gap-2">
                          <span className={relayGame.locks >= 1 ? 'px-1.5 py-0.5 bg-[#064e3b] border border-[#34d399] text-[#6ee7b7]' : 'px-1.5 py-0.5 bg-[#0f172a] border border-[#334155] text-[#64748b]'}>
                            P1
                          </span>
                          <span className={relayGame.locks >= 2 ? 'px-1.5 py-0.5 bg-[#064e3b] border border-[#34d399] text-[#6ee7b7]' : 'px-1.5 py-0.5 bg-[#0f172a] border border-[#334155] text-[#64748b]'}>
                            P2
                          </span>
                          <span>BAND: {bandMin}–{bandMax}%</span>
                        </div>
                      </div>
                      <div className="relative mt-2.5 h-7 w-full bg-[#040806] border border-[#334155] overflow-hidden">
                        <div
                          className={inZoneNow ? 'absolute top-0 bottom-0 bg-[#10b981]/55 border-x-2 border-[#6ee7b7]' : 'absolute top-0 bottom-0 bg-[#10b981]/30 border-x border-[#34d399]'}
                          style={{ left: bandMin + '%', width: (bandMax - bandMin) + '%' }}
                        />
                        <div
                          className={inZoneNow ? 'absolute top-0 bottom-0 w-2 -ml-[4px] bg-[#6ee7b7] shadow-[0_0_12px_#34d399]' : 'absolute top-0 bottom-0 w-1.5 -ml-[3px] bg-[#fde047] shadow-[0_0_8px_#fde047]'}
                          style={{ left: relayGame.pos + '%' }}
                        />
                      </div>
                      <div className="mt-3 flex items-center justify-between">
                        <span
                          className={
                            relayGame.flash === 'HIT'
                              ? 'text-[10px] font-bold tracking-[0.14em] text-[#34d399]'
                              : relayGame.flash === 'MISS'
                                ? 'text-[10px] font-bold tracking-[0.14em] text-[#f87171]'
                                : 'text-[10px] tracking-[0.12em] text-[#94a3b8]'
                          }
                        >
                          {relayGame.flash === 'MISS'
                            ? 'PHASE MISMATCH — SIGNAL RESET'
                            : relayGame.flash === 'HIT'
                              ? 'PHASE 01 LOCKED — ALIGN SHIFTED BAND'
                              : 'ENGAGE WHEN NEEDLE CROSSES GREEN BAND'}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const inZone = relayGame.pos >= bandMin && relayGame.pos <= bandMax;
                            if (inZone) {
                              const nextLocks = relayGame.locks + 1;
                              try {
                                ChiptuneAudio.playBulkheadClunk?.();
                              } catch {}
                              if (nextLocks >= 2 && activeTerminal.relayId) {
                                const nextStory = writeMegaStoryState({
                                  relaysUnlocked: { [activeTerminal.relayId]: true },
                                });
                                setMegaStory(nextStory);
                                try {
                                  ChiptuneAudio.playStructuralShift?.(0, 0.5);
                                } catch {}
                                showWhisper(
                                  `RELAY OVERRIDE ENGAGED // ${activeTerminal.relayId.toUpperCase()}`,
                                  2800,
                                  'CRITICAL'
                                );
                              } else {
                                setRelayGame((prev) => ({ ...prev, locks: nextLocks, flash: 'HIT' }));
                              }
                            } else {
                              try {
                                ChiptuneAudio.playTerminalBeep?.('close');
                              } catch {}
                              setRelayGame((prev) => ({ ...prev, locks: 0, flash: 'MISS' }));
                            }
                          }}
                          className="px-3 py-1 bg-[#78350f]/80 hover:bg-[#92400e] border border-[#fbbf24] text-[#fef08a] text-[10px] font-bold uppercase tracking-[0.18em] cursor-pointer"
                        >
                          LOCK PHASE
                        </button>
                      </div>
                    </div>
                  );
                })()}



              <div className="relative z-10 mt-4 bg-[#040807] border border-[#1d3f31] p-4 min-h-[168px]">
                <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.16em] text-[#4da17c] border-b border-[#152d23] pb-2">
                  <span>{curEntry ? curEntry.stamp : 'NO DATA'}</span>
                  <span>{`ENTRY 0${safeIdx + 1} / 0${Math.max(1, entries.length)}`}</span>
                </div>
                <div className="mt-3 space-y-2 text-xs leading-relaxed tracking-[0.06em] text-[#7fd4ad]">
                  {curEntry?.lines.map((line, li) => (
                    <div key={li}>{`> ${line}`}</div>
                  ))}
                </div>
              </div>

              <div className="relative z-10 mt-4 flex items-center justify-between gap-2 text-[10px] uppercase tracking-[0.14em]">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={entries.length <= 1}
                    onClick={() => stepTerminal(-1)}
                    className="px-3 py-1 bg-[#0a1410] hover:bg-[#11241c] disabled:opacity-40 border border-[#2d5a47] text-[#7fd4ad] cursor-pointer disabled:cursor-default"
                  >
                    [PREV]
                  </button>
                  <button
                    type="button"
                    disabled={entries.length <= 1}
                    onClick={() => stepTerminal(1)}
                    className="px-3 py-1 bg-[#0a1410] hover:bg-[#11241c] disabled:opacity-40 border border-[#2d5a47] text-[#7fd4ad] cursor-pointer disabled:cursor-default"
                  >
                    [NEXT]
                  </button>
                </div>
                <span className="text-[#4da17c]">PHOSPHOR CRT // READ-ONLY BUFFER</span>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Bone Altar Shrine Modal */}
      {activeShrine && (
        <div
          onClick={() => {
            setActiveShrine(null);
            resumePointerLock();
          }}
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute inset-0 z-40 bg-black/84 backdrop-blur-[3px] flex items-center justify-center p-6"
        >
          <RitualReliquaryShell
            variant="crimson"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl p-6"
          >
            <div className="flex items-start justify-between gap-4 border-b border-stone-800 pb-4">
              <div>
                <div className="text-[10px] uppercase tracking-[0.26em] text-amber-300">
                  ◆ Subterranean Bone Altar ◆
                </div>
                <h3 className="font-['Cinzel',_serif] text-xl font-black uppercase tracking-[0.16em] text-[#f5e6c8] mt-0.5">
                  Claim One Ritual Boon
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveShrine(null);
                  resumePointerLock();
                }}
                className="px-3 py-1.5 bg-[#161012] hover:bg-[#241a1d] border border-stone-600 text-[10px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.16em] text-stone-200 cursor-pointer"
              >
                Step Back [ESC]
              </button>
            </div>

            <div className="mt-4">
              <button
                type="button"
                onClick={handleGrantBones}
                className="w-full p-3.5 bg-[#16100c] hover:bg-[#241912] border border-amber-700/80 hover:border-amber-400 text-left transition-colors cursor-pointer"
              >
                <div className="font-['Cinzel',_serif] text-sm font-black uppercase tracking-[0.16em] text-amber-200">
                  I. Harvest Marrow (+2 Starting Bones)
                </div>
                <div className="text-xs text-stone-300 mt-0.5">
                  Begin your next duel with 2 extra Bones already resting in your dish.
                </div>
              </button>
            </div>

            <div className="mt-4 text-xs text-[#bfa992]">
              II. Or select a vessel from your deck to carve a random sigil into its flesh:
            </div>
            <div className="mt-2.5 max-h-52 overflow-y-auto pr-1 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {masterDeck.map((card, idx) => (
                <button
                  key={(card as any).masterId || `${card.id}-${idx}`}
                  type="button"
                  onClick={() => handleBestowSigilOnCard(idx)}
                  className="flex items-center gap-2.5 p-2 bg-[#140e10] hover:bg-[#221619] border border-stone-700 hover:border-[#e2be7d] text-left transition-colors cursor-pointer"
                >
                  <img
                    src={getCardArtUrl(card)}
                    alt={card.name}
                    className="w-10 h-10 object-contain bg-[#090708] border border-stone-800 shrink-0 [image-rendering:pixelated]"
                  />
                  <div className="min-w-0">
                    <div className="font-['Cinzel',_serif] text-xs font-bold uppercase text-[#f5e6c8] truncate">
                      {getCardDisplayName(card.name)}
                    </div>
                    <div className="text-[10px] text-stone-400">
                      {card.attack} ATK / {card.health} HP
                    </div>
                    {card.sigils?.length > 0 && (
                      <div className="text-[9px] text-amber-300/90 truncate">{card.sigils.join(', ')}</div>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </RitualReliquaryShell>
        </div>
      )}

      {/* Vessel Offering Modal */}
      {offeringEntity && (
        <div
          onClick={() => {
            setOfferingEntity(null);
            resumePointerLock();
          }}
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute inset-0 z-40 bg-black/84 backdrop-blur-[3px] flex items-center justify-center p-6"
        >
          <RitualReliquaryShell
            variant="crimson"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl p-6"
          >
            <div className="flex items-start justify-between gap-4 border-b border-stone-800 pb-4">
              <div className="flex items-center gap-4">
                <img
                  src={getCardArtUrl(offeringEntity.card)}
                  alt={offeringEntity.card.name}
                  className="w-20 h-20 object-contain bg-[#141012] border border-stone-700 p-1.5 [image-rendering:pixelated]"
                />
                <div>
                  <div
                    className="text-[10px] uppercase tracking-[0.26em]"
                    style={{ color: offeringEntity.featured ? '#fbbf24' : theme.accentHex }}
                  >
                    {offeringEntity.featured ? '◆ Threshold Guardian Offering ◆' : '◆ Subterranean Vessel Offering ◆'}
                  </div>
                  <h3 className="font-['Cinzel',_serif] text-xl font-black uppercase tracking-[0.16em] text-[#f5e6c8] mt-0.5">
                    Claim {getCardDisplayName(offeringEntity.card.name)}
                  </h3>
                  <div className="text-xs text-stone-300 mt-1">
                    {getCardTribeLabel(offeringEntity.card)} · {offeringEntity.card.attack} ATK / {offeringEntity.card.health} HP
                    {offeringEntity.card.sigils?.length > 0 && (
                      <span className="text-amber-300"> · {offeringEntity.card.sigils.join(', ')}</span>
                    )}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setOfferingEntity(null);
                  resumePointerLock();
                }}
                className="px-3 py-1.5 bg-[#161012] hover:bg-[#241a1d] border border-stone-600 text-[10px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.16em] text-stone-200 cursor-pointer"
              >
                Step Back [ESC]
              </button>
            </div>

            <div className="mt-4 text-xs text-[#bfa992]">
              Select a vessel from your deck to surrender in exchange for{' '}
              <span className="text-[#f5e6c8] font-bold">{getCardDisplayName(offeringEntity.card.name)}</span>:
            </div>

            {masterDeck.length === 0 ? (
              <div className="mt-4 p-4 bg-[#140e10] border border-stone-800 text-xs text-stone-400 text-center">
                Your deck holds no vessels to trade.
              </div>
            ) : (
              <div className="mt-3 max-h-64 overflow-y-auto pr-1 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {masterDeck.map((card, idx) => (
                  <button
                    key={(card as any).masterId || `${card.id}-${idx}`}
                    type="button"
                    onClick={() => handleConfirmSwap(idx)}
                    className="flex items-center gap-2.5 p-2 bg-[#140e10] hover:bg-[#221619] border border-stone-700 hover:border-[#e2be7d] text-left transition-colors cursor-pointer"
                  >
                    <img
                      src={getCardArtUrl(card)}
                      alt={card.name}
                      className="w-11 h-11 object-contain bg-[#090708] border border-stone-800 shrink-0 [image-rendering:pixelated]"
                    />
                    <div className="min-w-0">
                      <div className="font-['Cinzel',_serif] text-xs font-bold uppercase text-[#f5e6c8] truncate">
                        {getCardDisplayName(card.name)}
                      </div>
                      <div className="text-[10px] text-stone-400">
                        {card.attack} ATK / {card.health} HP
                      </div>
                      {card.sigils?.length > 0 && (
                        <div className="text-[9px] text-amber-300/90 truncate">{card.sigils.join(', ')}</div>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </RitualReliquaryShell>
        </div>
      )}

      {/* Megastructure Dev Depth Selector [N] Modal */}
      {isMega && (megaDebugEnabled || combatRangeActive || nachtTestActive) && showDepthSelector && (
        <div
          onClick={() => setShowDepthSelector(false)}
          onPointerDown={(e) => e.stopPropagation()}
          onWheel={(e) => e.stopPropagation()}
          className="absolute inset-0 z-40 bg-black/82 flex items-center justify-center p-2 sm:p-4 font-mono select-none overflow-hidden"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-full flex flex-col bg-[#0a0e13] border border-[#334155] border-l-2 border-l-[#22d3ee] p-3 sm:p-4 shadow-[0_0_32px_rgba(0,0,0,0.9)] overflow-hidden"
          >
            <div className="shrink-0 flex items-start justify-between gap-3 border-b border-[#1e293b] pb-2.5">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#22d3ee]">
                  DEBUG [N] // SUBSURFACE ELEVATOR OVERRIDE
                </div>
                <h3 className="text-sm font-bold uppercase tracking-[0.16em] text-[#e2e8f0] mt-0.5">
                  MEGASTRUCTURE DEPTH SELECTOR
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowDepthSelector(false)}
                className="px-2.5 py-1.5 bg-[#090d12] hover:bg-[#141c26] border border-[#475569] text-[10px] font-bold uppercase tracking-[0.16em] text-[#cbd5e1] cursor-pointer shrink-0"
              >
                [N / ESC] CLOSE
              </button>
            </div>

            <div className="shrink-0 mt-2.5 flex flex-wrap items-center justify-between gap-2 px-2.5 py-2 bg-[#090d12] border border-[#1e293b]">
              <div className="text-[10px] uppercase tracking-[0.12em] text-[#94a3b8]">
                STORY STATE // RELAYS:{' '}
                <span className="text-[#e2e8f0] font-bold">
                  {Object.values(megaStory.relaysUnlocked || {}).filter(Boolean).length}
                </span>
                {' · '}SUIT/LANCE:{' '}
                <span className={((combatRangeActive || nachtTestActive) ? rangeArmed : megaStory.hasMegaWeapon) ? 'text-[#38bdf8] font-bold' : 'text-[#64748b]'}>
                  {((combatRangeActive || nachtTestActive) ? rangeArmed : megaStory.hasMegaWeapon) ? 'EQUIPPED' : 'UNARMED'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => resetMegaStoryAction('RELAYS')}
                  className="px-2 py-1 bg-[#0f172a] hover:bg-[#1e293b] border border-[#475569] hover:border-[#fbbf24] text-[10px] font-bold uppercase tracking-[0.12em] text-[#fde68a] cursor-pointer transition-colors"
                >
                  RESET S03 RELAYS
                </button>
                <button
                  type="button"
                  onClick={() => resetMegaStoryAction('WEAPON')}
                  className="px-2 py-1 bg-[#0f172a] hover:bg-[#1e293b] border border-[#475569] hover:border-[#38bdf8] text-[10px] font-bold uppercase tracking-[0.12em] text-[#bae6fd] cursor-pointer transition-colors"
                >
                  DROP SUIT &amp; WEAPON
                </button>
                <button
                  type="button"
                  onClick={() => resetMegaStoryAction('FULL')}
                  className="px-2 py-1 bg-[#241010] hover:bg-[#3f1d22] border border-[#ef4444]/70 hover:border-[#fca5a5] text-[10px] font-bold uppercase tracking-[0.12em] text-[#fecaca] cursor-pointer transition-colors"
                >
                  RESET FULL STORY
                </button>
              </div>
            </div>

            <div className="mt-3 flex-1 min-h-0 space-y-2 overflow-y-auto overscroll-contain pr-1">
              <div
                className={`flex flex-wrap items-center justify-between gap-2 p-2.5 border ${
                  combatRangeActive
                    ? 'bg-[#0c1a24] border-[#38bdf8]'
                    : 'bg-[#090d12] border-[#1e293b] hover:border-[#38bdf8]/70'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#38bdf8]">
                      DEV SANDBOX
                    </span>
                    <span className="text-[9px] px-1.5 py-0.5 bg-[#0f172a] border border-[#334155] text-[#64748b] uppercase">
                      ISOLATED
                    </span>
                    {combatRangeActive && (
                      <span className="text-[9px] px-1.5 py-0.5 bg-[#082f49] border border-[#38bdf8] text-[#7dd3fc] uppercase font-bold">
                        ACTIVE
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-bold uppercase tracking-[0.12em] text-[#e2e8f0] mt-0.5 truncate">
                    COMBAT TEST RANGE // COVER, VOID & BALLISTICS
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => enterCombatTestRange(false)}
                    className="px-2.5 py-1.5 bg-[#082f49] hover:bg-[#0369a1] border border-[#38bdf8] text-[10px] font-bold uppercase tracking-[0.14em] text-[#e0f2fe] cursor-pointer transition-colors"
                  >
                    ENTER TEST RANGE
                  </button>
                </div>
              </div>
              <div className={`flex items-center justify-between gap-3 px-3 py-2.5 border ${nachtTestActive ? 'bg-[#1a1014] border-[#dc2626]' : 'bg-[#0b1017] border-[#334155]'}`}>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#f87171]">DEV SANDBOX</span>
                    <span className="text-[9px] px-1.5 py-0.5 bg-[#0f172a] border border-[#334155] text-[#64748b] uppercase">MELEE // BREACH</span>
                    {nachtTestActive && <span className="text-[9px] px-1.5 py-0.5 bg-[#450a0a] border border-[#dc2626] text-[#fca5a5] uppercase font-bold">ACTIVE</span>}
                  </div>
                  <div className="text-xs font-bold uppercase tracking-[0.12em] text-[#e2e8f0] mt-0.5 truncate">
                    NACHT BUNKER // BARRIERS & PERIMETER DEFENSE
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => enterNachtTest(false)}
                    className="px-2.5 py-1.5 bg-[#450a0a] hover:bg-[#7f1d1d] border border-[#dc2626] text-[10px] font-bold uppercase tracking-[0.14em] text-[#fee2e2] cursor-pointer transition-colors"
                  >
                    ENTER NACHT TEST
                  </button>
                </div>
              </div>
              {[
                { depth: 0, elev: '-01', label: 'SECTOR 00 // PRIMARY SUMP INTAKE', style: 'SUMP' },
                { depth: 1, elev: '-02', label: 'SECTOR 01 // LOAD-BEARING TRENCH', style: 'TRENCH' },
                { depth: 2, elev: '-03', label: 'SECTOR 02 // CALIBRATION GALLERY', style: 'GALLERY' },
                { depth: 3, elev: '-04', label: 'SECTOR 03 // RECURSIVE LABYRINTH', style: 'LABYRINTH' },
                { depth: 4, elev: '-05', label: 'SECTOR 04 // DOUBLE-HELIX WELL', style: 'HELIX' },
                { depth: 5, elev: '-06', label: 'SECTOR 05 // DEEP COUNTERWEIGHT ABYSS', style: 'ABYSS' },
              ].map((sec) => {
                const isActive = sec.depth === megaDepth;
                const tracker = MEGASTRUCTURE_NON_EUCLIDEAN_TRACKER.find((e) => e.depth === sec.depth);
                return (
                  <div
                    key={sec.depth}
                    className={`flex flex-wrap items-center justify-between gap-2 p-2.5 border ${
                      isActive
                        ? 'bg-[#0c1a24] border-[#22d3ee]'
                        : 'bg-[#090d12] border-[#1e293b] hover:border-[#334155]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#94a3b8]">
                          ELEV {sec.elev}
                        </span>
                        <span className="text-[9px] px-1.5 py-0.5 bg-[#0f172a] border border-[#334155] text-[#64748b] uppercase">
                          {sec.style}
                        </span>
                        {isActive && (
                          <span className="text-[9px] px-1.5 py-0.5 bg-[#082f49] border border-[#22d3ee] text-[#67e8f9] uppercase font-bold">
                            CURRENT
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-bold uppercase tracking-[0.12em] text-[#e2e8f0] mt-0.5 truncate">
                        {sec.label}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => jumpToMegaSector(sec.depth, 'START')}
                        className="px-2.5 py-1.5 bg-[#0f172a] hover:bg-[#164e63] border border-[#334155] hover:border-[#22d3ee] text-[10px] font-bold uppercase tracking-[0.14em] text-[#cbd5e1] cursor-pointer transition-colors"
                      >
                        SPAWN: START
                      </button>
                      <button
                        type="button"
                        onClick={() => jumpToMegaSector(sec.depth, 'ASCENT')}
                        className="px-2.5 py-1.5 bg-[#0f172a] hover:bg-[#3f1d22] border border-[#334155] hover:border-[#f87171] text-[10px] font-bold uppercase tracking-[0.14em] text-[#cbd5e1] cursor-pointer transition-colors"
                      >
                        SPAWN: ASCENT
                      </button>
                    </div>
                    {isActive && tracker && (
                      <div className="w-full mt-2 pt-2.5 border-t border-[#1e293b]/90 space-y-2 text-[10px] leading-relaxed">
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[#94a3b8]">
                          <span>
                            <strong className="text-[#e2e8f0]">STALKER:</strong> {tracker.stalkerProfile}
                          </span>
                          <span>
                            <strong className="text-[#e2e8f0]">BH-A:</strong> [{tracker.bulkheadA.wallTile.join(',')}] → {tracker.bulkheadA.destination}
                          </span>
                          <span>
                            <strong className="text-[#e2e8f0]">BH-B ({tracker.bulkheadB.layerId}):</strong> [{tracker.bulkheadB.wallTile.join(',')}] → {tracker.bulkheadB.destination}
                          </span>
                        </div>
                        <div className="space-y-1.5">
                          {tracker.mechanisms.map((mech) => (
                            <div
                              key={mech.id}
                              className="p-2 bg-[#070b10] border border-[#1e293b] text-[#cbd5e1]"
                            >
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="px-1.5 py-0.5 bg-[#082f49] border border-[#0ea5e9]/60 text-[#7dd3fc] text-[9px] font-bold uppercase tracking-[0.12em]">
                                  {mech.kind}
                                </span>
                                <span className="text-[9px] text-[#64748b] uppercase">
                                  [{mech.layers.join(' / ')}]
                                </span>
                              </div>
                              <div className="mt-1 text-[#e2e8f0]">{mech.summary}</div>
                              <div className="mt-0.5 text-[#94a3b8]">
                                <span className="text-[#22d3ee] font-bold">VERIFY:</span> {mech.verifyNote}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Megastructure Animated Blast-Door Sector Transition Shutter */}
      {floorTransition && (
        <div
          className="absolute inset-0 z-50 pointer-events-auto overflow-hidden font-mono select-none"
          onPointerDown={(e) => e.stopPropagation()}
        >
          {/* Top heavy armored door leaf */}
          <div
            className="absolute inset-x-0 top-0 h-1/2 bg-[#0b1016] border-b-4 border-[#1e293b] transition-transform duration-[440ms] ease-in-out flex flex-col justify-end items-center pb-3"
            style={{
              transform:
                floorTransition.phase === 'ARMING' || floorTransition.phase === 'OPENING'
                  ? 'translateY(-102%)'
                  : 'translateY(0%)',
              backgroundImage:
                'repeating-linear-gradient(90deg, rgba(255,255,255,0.025) 0px, rgba(255,255,255,0.025) 2px, transparent 2px, transparent 36px)',
            }}
          >
            <div className="w-40 h-1.5 bg-[#334155]" />
          </div>

          {/* Bottom heavy armored door leaf */}
          <div
            className="absolute inset-x-0 bottom-0 h-1/2 bg-[#0b1016] border-t-4 border-[#1e293b] transition-transform duration-[440ms] ease-in-out flex flex-col justify-start items-center pt-3"
            style={{
              transform:
                floorTransition.phase === 'ARMING' || floorTransition.phase === 'OPENING'
                  ? 'translateY(102%)'
                  : 'translateY(0%)',
              backgroundImage:
                'repeating-linear-gradient(90deg, rgba(255,255,255,0.025) 0px, rgba(255,255,255,0.025) 2px, transparent 2px, transparent 36px)',
            }}
          >
            <div className="w-40 h-1.5 bg-[#334155]" />
          </div>

          {/* Center seam telemetry readout during hold/seal */}
          <div
            className="absolute inset-0 flex flex-col items-center justify-center transition-opacity duration-200"
            style={{
              opacity:
                floorTransition.phase === 'ARMING' || floorTransition.phase === 'OPENING' ? 0 : 1,
            }}
          >
            <div className="px-5 py-2.5 bg-[#06090d]/95 border border-[#475569] border-l-2 border-l-[#dc2626] text-center shadow-[0_0_24px_rgba(0,0,0,0.9)]">
              <div className="text-[10px] font-bold uppercase tracking-[0.26em] text-[#94a3b8]">
                {floorTransition.direction === 'ASCEND'
                  ? '▲ LIFT INTERLOCK // ASCENDING'
                  : floorTransition.direction === 'DESCEND'
                    ? '▼ DROP SHAFT // DESCENDING'
                    : '▲ SURFACE BULKHEAD // DECOMPRESSING'}
              </div>
              <div className="text-xs sm:text-sm font-bold uppercase tracking-[0.18em] text-[#e2e8f0] mt-1">
                {floorTransition.label}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
