import { Jobs4BlueStealthOverlay } from './Jobs4BlueStealthOverlay';
import { COMBAT_TEST_WEAPON_ORDER, WEAPON_DEFS, createInitialMegaLoadout, type MegaWeaponId, type MegaWeaponRuntimeState } from '../data/megaWeapons';
import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import {
  EVENT_CARD_POOL,
  RARE_CARD_POOL,
  SIGIL_MAPPING,
  getCardArtUrl,
  getCardDisplayName,
  getCardTribeLabel,
  getSigilDisplayName,
} from '../data/gameData';
import type { CardDef } from '../data/gameData';
import { ChiptuneAudio, playSound } from '../audio/ChiptuneAudio';
import {
  NACHT_PAP_COST,
  NACHT_PERK_DEFS,
  getNachtMapConfig,
  getMegastructureSector,
  getMegaCombatTestRange,
  getMegaNachtTestMap,
  getMegaMapLab,
  getPostBossDungeon,
  generateProceduralDungeon,
  isSolidDungeonTile,
  type DungeonBiome,
  type DungeonInscription,
  type DungeonLayout,
  type DungeonMode,
  type NachtMapId,
  type DungeonSceneryProp,
  type DungeonShrine,
  type MegaBulkhead,
  type MegaDirectionalLoop,
  type MegaPortalSwap,
  type MegaShiftZone,
  type MegaStyle,
  type MegaTerminal,
  type MegaTurnBackZone,
  type NachtPerkDef,
  type NachtPerkId,
  type NachtWallBuyDef,
} from '../data/dungeonLayouts';
import { getWardStage, setWardStage } from '../data/megaLooks';
import MegaMapEditorModal from './MegaMapEditorModal';
import {
  readMegaStoryState,
  writeMegaStoryState,
  clearMegaRelaysState,
  resetMegaStoryState,
  buildMegaStoryForDepth,
  seedMegaStoryForDepth,
  toggleS06BreachDecodeState,
  resetFullMegastructureCampaign,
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
import { drawMegaSensor } from '../utils/megaSensor';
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
import {
  NACHT_MYSTERY_BOX_COST,
  NACHT_PAP_NAMES,
  NACHT_WEAPON_STATS,
  buyNachtPerk,
  claimNachtMysteryBox,
  claimNachtPackAPunch,
  createEmptyNachtSession,
  findNachtBarrierTarget,
  findNachtInteractTarget,
  formatNachtRoundBadge,
  getNachtTerminalPrompt,
  getNachtWeaponDisplayName,
  getNachtWeaponEffectiveStats,
  grantNachtWeapon,
  isBlockedByNachtBarrier,
  recordNachtHit,
  refillNachtWeaponAmmo,
  addNachtPoints,
  repairNachtBarrier,
  saveNachtBestRound,
  seedNachtSession,
  spendNachtPoints,
  startNachtMysteryBox,
  startNachtPackAPunch,
  stepNachtWaveSystem,
  toggleNachtRadio,
  buildNachtCoopWorldSnap,
  applyNachtCoopWorldSnap,
  unlockNachtDoor,
  type NachtPointPopup,
  type NachtPowerUpKind,
  type NachtSessionState,
  type NachtWavePhase,
} from '../utils/nachtMode';
import {
  buildMegaSectorEnemies,
  createMegaEnemyAiMap,
  filterSameLayerPortals,
  intersectSameLayerPortalSegment,
  stepMegaEnemiesAi,
  stepMegaProjectiles,
  tryCrossSameLayerPortal,
  type MegaEnemyAiState,
} from '../utils/megaCombat';

import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from '../lib/supabaseClient';
import { MenuFade } from './MenuFade';
import {
  NACHT_COOP_COLORS,
  getNachtChannelName,
  type NachtCoopConfig,
  type NachtCoopPlayerStatePacket,
  type NachtCoopWorldSnap,
  type NachtCoopClientIntent,
  type NachtCoopHostEvent,
} from '../utils/nachtCoop';
import type { FpsCoopPlayer } from '../utils/fpsRenderer';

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
  /** Altars already spent on an earlier visit (a resumed post-boss room) */
  initialUsedShrineIds?: string[];
  onShrineUsed?: (shrineId: string) => void;
  liteMode?: boolean;
  isPaused?: boolean;
  onRequestPause?: () => void;
  showDevTools?: boolean;
  openDevMenu?: () => void;
  megaDebugEnabled?: boolean;
  setMegaDebugEnabled?: React.Dispatch<React.SetStateAction<boolean>>;
  stalkerEnabled?: boolean;
  setStalkerEnabled?: React.Dispatch<React.SetStateAction<boolean>>;
  initialMegaDepth?: number;
  initialCombatRange?: boolean;
  initialNacht?: boolean;
  nachtCoop?: NachtCoopConfig | null;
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
  megaFogRgb?: [number, number, number];
  megaLanternRgb?: [number, number, number];
  megaLanternStrength?: number;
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
    voidColor: '#0a0605',
    wallRgb: [164, 136, 112],
    sideRgb: [122, 101, 83],
    trimHex: '#cda985',
    floorTop: '#160d09',
    floorBottom: '#3b2b1f',
    ceilTop: '#2a1e16',
    ceilBottom: '#120a07',
    accentHex: '#cda985',
    accentSoft: '#4d3b27',
    portalCore: 'rgba(246, 226, 204, 0.72)',
    portalStroke: '#a87850',
    portalGlowRgb: '168, 120, 80',
    flameRgb: '224, 168, 116',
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
  0: 'GV // "Good, you\'re in. Make your way to the lower Sectors. Use the Access Terminal nearby to open the Bulkhead."',
  1: 'GV // "No security yet. Keep moving, find the next Access Terminal."',
  2: 'GV // "The system-wide security is active, establish an uplink to me at the Access Terminal and I can override the defense lockout."',
  3: 'GV // "Keep descending. Security will find us again."',
  4: '',
  5: '',
  6: '',
  7: '',
  8: 'GV // "That\'s it. No resistance left. Run the handshake."',
  9: 'GV // "It\'s done. Finish the handshake."',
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
      if (layout.nachtMapId === 'REACTOR_YARD') {
        return {
          ...MEGASTRUCTURE_CONFIG,
          id: 'biome-mega-nacht-reactor',
          label: 'BLACKSITE // PROVING GROUNDS',
          megaStyle: 'FOUNDRY_YARD',
          wallHeightScale: 4.0,
          megaFogDensity: 0.044,
          baseAmbientOverride: 0.48,
          megaFogRgb: [36, 17, 16],
          megaLanternRgb: [1.0, 0.80, 0.58],
          megaLanternStrength: 0.58,
          ceilTop: '#14060b',
          ceilBottom: '#5e231a',
        };
      }
      return {
        ...MEGASTRUCTURE_CONFIG,
        id: 'biome-mega-nacht-test',
        label: 'OUTPOST // CYBORG RISING',
        megaStyle: 'NACHT',
        wallHeightScale: 4.0,
        megaFogDensity: 0.068,
        baseAmbientOverride: 0.42,
        megaFogRgb: [16, 21, 18],
        megaLanternRgb: [0.95, 0.88, 0.72],
        megaLanternStrength: 0.56,
        ceilTop: '#070a09',
        ceilBottom: '#1a221f',
      };
    }
    if (layout.id === 'mega-map-lab') {
      return {
        ...MEGASTRUCTURE_CONFIG,
        id: 'biome-mega-map-lab',
        label: 'DEV // MAP LAB',
        megaStyle: 'GALLERY',
        wallHeightScale: 5.2,
        megaFogDensity: 0.02,
        baseAmbientOverride: 0.68,
        ceilTop: '#16202c',
        ceilBottom: '#3c4c60',
      };
    }
    const depth = layout.megaDepth ?? 0;
    if (depth === 1) {
      return {
        ...MEGASTRUCTURE_CONFIG,
        wrapAround: Boolean(layout.wrapAround),
        id: 'biome-megastructure-01',
        label: 'SECTOR 01 // SPATIAL LOOP',
        megaStyle: layout.megaStyle ?? 'TRENCH',
        wallHeightScale: 4.5,
        megaFogDensity: 0.105,
        baseAmbientOverride: 0.46,
        megaFogRgb: [14, 18, 22],
        megaLanternRgb: [0.86, 0.80, 0.70],
        megaLanternStrength: 0.44,
        ceilTop: '#040609',
        ceilBottom: '#1a222b',
      };
    }
    if (depth === 2) {
      return {
        ...MEGASTRUCTURE_CONFIG,
        wrapAround: Boolean(layout.wrapAround),
        id: 'biome-megastructure-02',
        label: 'SECTOR 02 // UPLINK RELAY DECK',
        megaStyle: layout.megaStyle ?? 'GALLERY',
        wallHeightScale: 5.4,
        megaFogDensity: 0.078,
        baseAmbientOverride: 0.46,
        megaFogRgb: [16, 21, 28],
        megaLanternRgb: [0.82, 0.90, 0.98],
        megaLanternStrength: 0.44,
        ceilTop: '#06090e',
        ceilBottom: '#222b38',
      };
    }
    if (depth === 3) {
      return {
        ...MEGASTRUCTURE_CONFIG,
        id: 'biome-megastructure-03',
        label: 'SECTOR 03 // HELIX SHAFT',
        megaStyle: layout.megaStyle ?? 'LABYRINTH',
        wallHeightScale: 13.5,
        megaFogDensity: 0.095,
        baseAmbientOverride: 0.44,
        megaFogRgb: [10, 14, 22],
        megaLanternRgb: [0.76, 0.84, 0.96],
        megaLanternStrength: 0.42,
        ceilTop: '#04060a',
        ceilBottom: '#151c26',
      };
    }
    if (depth === 4) {
      return {
        ...MEGASTRUCTURE_CONFIG,
        id: 'biome-megastructure-04',
        label: 'SECTOR 04 // HELIX SHAFT',
        megaStyle: layout.megaStyle ?? 'HELIX',
        wallHeightScale: 12.0,
        megaFogDensity: 0.092,
        baseAmbientOverride: 0.42,
        megaFogRgb: [12, 14, 20],
        megaLanternRgb: [0.84, 0.78, 0.72],
        megaLanternStrength: 0.42,
        ceilTop: '#04060a',
        ceilBottom: '#19202a',
      };
    }
    if (depth === 5) {
      return {
        ...MEGASTRUCTURE_CONFIG,
        id: 'biome-megastructure-05',
        label: 'SECTOR 05 // QUARANTINE WARD',
        megaStyle: layout.megaStyle ?? 'FIREWALL',
        wallHeightScale: 9.6,
        megaFogDensity: 0.044,
        baseAmbientOverride: 0.56,
        megaFogRgb: [12, 24, 34],
        megaLanternRgb: [0.78, 0.94, 1.0],
        megaLanternStrength: 0.46,
        ceilTop: '#0a1926',
        ceilBottom: '#213c50',
      };
    }
    if (depth === 6) {
      return {
        ...MEGASTRUCTURE_CONFIG,
        id: 'biome-megastructure-06',
        label: 'SECTOR 06 // COLD-STORAGE DATA TRENCH',
        megaStyle: layout.megaStyle ?? 'TRENCH',
        wallHeightScale: 2.4,
        megaFogDensity: 0.25,
        baseAmbientOverride: 0.026,
        megaFogRgb: [2, 4, 7],
        megaLanternRgb: [0.38, 0.66, 0.86],
        megaLanternStrength: 0.30,
        ceilTop: '#010204',
        ceilBottom: '#05080d',
      };
    }
    if (depth === 7) {
      return {
        ...MEGASTRUCTURE_CONFIG,
        wrapAround: false,
        id: 'biome-megastructure-07',
        label: 'SECTOR 07 // ABYSS GANTRY',
        megaStyle: layout.megaStyle ?? 'ABYSS',
        wallHeightScale: 12.2,
        megaFogDensity: 0.036,
        baseAmbientOverride: 0.46,
        voidColor: '#080407',
        ceilTop: '#060306',
        ceilBottom: '#1c1218',
      };
    }
    if (depth === 8) {
      return {
        ...MEGASTRUCTURE_CONFIG,
        wrapAround: false,
        id: 'biome-megastructure-08-sandbox',
        label: 'SECTOR 08 // LOOPBACK CHAMBER',
        megaStyle: 'GALLERY',
        wallHeightScale: 5.8,
        megaFogDensity: 0.032,
        baseAmbientOverride: 0.64,
        megaFogRgb: [188, 198, 206],
        megaLanternRgb: [0.92, 0.98, 1.0],
        megaLanternStrength: 0.45,
        voidColor: '#b8c4ce',
        ceilTop: '#dce6ec',
        ceilBottom: '#b8c8d4',
      };
    }
    if (depth >= 9) {
      return {
        ...MEGASTRUCTURE_CONFIG,
        id: 'biome-megastructure-09',
        label: 'SECTOR 09 // INJECTION CORE',
        megaStyle: layout.megaStyle ?? 'ABYSS',
        wallHeightScale: 15.0,
        baseAmbientOverride: 0.24,
        megaFogDensity: 0.042,
        ceilTop: '#03050a',
        ceilBottom: '#14263b',
      };
    }
    if (depth === 0) {
      return {
        ...MEGASTRUCTURE_CONFIG,
        wrapAround: Boolean(layout.wrapAround),
        id: 'biome-megastructure-00',
        label: 'SECTOR 00 // ERROR 803: UNDEFINED STATE',
        megaStyle: layout.megaStyle ?? 'ABYSS',
        wallHeightScale: 9.2,
        megaFogDensity: 0.068,
        baseAmbientOverride: 0.50,
        megaFogRgb: [8, 12, 18],
        megaLanternRgb: [0.76, 0.88, 1.0],
        megaLanternStrength: 0.42,
        voidColor: '#04060a',
        ceilTop: '#020408',
        ceilBottom: '#141e2b',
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

/** A height on the facility's plaques: sign, two digits, one decimal, as in "-05.0" */
const formatElev = (metres: number): string => `${metres < 0 ? '-' : '+'}${Math.abs(metres).toFixed(1).padStart(4, '0')}`;

const PLAYER_RADIUS = 0.24;
const WALK_SPEED = 2.95;
const SPRINT_SPEED = 4.25;
const KEY_TURN_SPEED = 2.35;
const MAX_PITCH = 0.75;
const PROMPT_KEY_DIRTY = '__DIRTY__';

type InteractTarget =
  | { kind: 'ENTITY'; id: string; title: string; subtitle: string; verb: string; featured?: boolean; entity: DungeonEntity }
  | { kind: 'SHRINE'; id: string; title: string; subtitle: string; verb: string; shrine: DungeonShrine }
  | { kind: 'TERMINAL'; id: string; title: string; subtitle: string; verb: string; terminal: MegaTerminal }
  | { kind: 'BARRIER'; id: string; title: string; subtitle: string; verb: string; barrierIdx: number }
  | { kind: 'NACHT_DOOR'; id: string; title: string; subtitle: string; verb: string; doorId: string }
  | { kind: 'NACHT_WALLBUY'; id: string; title: string; subtitle: string; verb: string; wallBuy: NachtWallBuyDef }
  | { kind: 'NACHT_BOX'; id: string; title: string; subtitle: string; verb: string }
  | { kind: 'NACHT_PERK'; id: string; title: string; subtitle: string; verb: string; perk: NachtPerkDef }
  | { kind: 'NACHT_PAP'; id: string; title: string; subtitle: string; verb: string }
  | { kind: 'NACHT_RADIO'; id: string; title: string; subtitle: string; verb: string }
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
  initialUsedShrineIds,
  onShrineUsed,
  liteMode = false,
  isPaused = false,
  onRequestPause,
  showDevTools = false,
  openDevMenu,
  megaDebugEnabled = false,
  setMegaDebugEnabled,
  stalkerEnabled = true,
  setStalkerEnabled,
  initialMegaDepth,
  initialCombatRange = false,
  initialNacht = false,
  nachtCoop = null,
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
    Math.max(0, Math.min(9, Math.floor(initialMegaDepth ?? 0)))
  );
  const [sectorResetTick, setSectorResetTick] = useState<number>(0);
  const s05SiegeRef = useRef<{
    lockedIn: boolean;
    rising: boolean;
    riseT: number;
    riseLocked: boolean;
    stage: 0 | 1 | 2 | 3;
    shielded: boolean;
    destroying: boolean;
    destroyT: number;
    destroySparkCd: number;
    destroyBlastDone: boolean;
    breached: boolean;
    hatchTriggered: boolean;
    alarmTimer: number;
    shockCd: number;
    shockCharge: number;
    waveActive: boolean;
    waveRadius: number;
    waveHitPlayer: boolean;
    firstWaveEmitted: boolean;
    gvIntroPlayed: boolean;
    gvIntroDelay: number;
    pushVx: number;
    pushVy: number;
    pushTimer: number;
    endlessCd: number;
    endlessSerial: number;
    lastHudKey: string;
  }>({
    lockedIn: false,
    rising: false,
    riseT: 0,
    riseLocked: false,
    stage: 0,
    shielded: false,
    destroying: false,
    destroyT: 0,
    destroySparkCd: 0,
    destroyBlastDone: false,
    breached: false,
    hatchTriggered: false,
    alarmTimer: 0,
    shockCd: 0.75,
    shockCharge: 0,
    waveActive: false,
    waveRadius: 0,
    waveHitPlayer: false,
    firstWaveEmitted: false,
    gvIntroPlayed: false,
    gvIntroDelay: -1,
    pushVx: 0,
    pushVy: 0,
    pushTimer: 0,
    endlessCd: 4.0,
    endlessSerial: 0,
    lastHudKey: '',
  });
  const [s05HudState, setS05HudState] = useState<{
    banner: string;
    tone: 'LOCKDOWN' | 'BREACH';
    coreHp: number;
    coreMaxHp: number;
    shielded: boolean;
    invulnerable: boolean;
    destroying: boolean;
    addsLeft: number;
  } | null>(null);
  const s07GantryRef = useRef<{
    b1State: 'RETRACTED' | 'EXTENDING' | 'LIT';
    b2State: 'RETRACTED' | 'EXTENDING' | 'LIT';
    b3State: 'RETRACTED' | 'EXTENDING_HALF' | 'STALLED' | 'EXTENDING_FINAL' | 'LIT';
    b1Timer: number;
    b2Timer: number;
    b3Timer: number;
    b1Segs: number;
    b2Segs: number;
    b3Segs: number;
    w3Spawned: boolean;
    w3Cleared: boolean;
    handshakePct: number;
    errTick: number;
  }>({
    b1State: 'RETRACTED',
    b2State: 'RETRACTED',
    b3State: 'RETRACTED',
    b1Timer: 0,
    b2Timer: 0,
    b3Timer: 0,
    b1Segs: 0,
    b2Segs: 0,
    b3Segs: 0,
    w3Spawned: false,
    w3Cleared: false,
    handshakePct: 90.8,
    errTick: 0,
  });
  const [s07HudState, setS07HudState] = useState<{
    errCode: string;
    handshakePct: number;
    status: string;
  } | null>(null);
  const s07ErrPopupsRef = useRef<Array<{
    id: number;
    code: string;
    detail: string;
    leftPct: number;
    topPct: number;
    size: 'sm' | 'md' | 'lg';
    expiresAt: number;
  }>>([]);
  const s07ErrSeqRef = useRef<number>(1);
  const [s07ErrPopups, setS07ErrPopups] = useState<Array<{
    id: number;
    code: string;
    detail: string;
    leftPct: number;
    topPct: number;
    size: 'sm' | 'md' | 'lg';
    expiresAt: number;
  }>>([]);
  const s06AmberRef = useRef<boolean>(false);
  const [s06AmberFlood, setS06AmberFlood] = useState<boolean>(false);
  const s08BreachedRef = useRef<boolean>(false);
  const [s08Breached, setS08Breached] = useState<boolean>(false);
  const s08AnchorKilledRef = useRef<boolean>(false);
  const [s08AnchorKilled, setS08AnchorKilled] = useState<boolean>(false);
  const s08PendingBreachRef = useRef<boolean>(false);
  const s08BreachTimerRef = useRef<number | null>(null);
  const triggerS08LoopbackBreachRef = useRef<() => void>(() => {});
  const S08_ANCHOR_CALIBRATION_SEC = 18.0;
  const s08VaultRef = useRef<{
    killed: { W: boolean; E: boolean; S: boolean };
    killedCount: number;
    activeWing: 'W' | 'E' | 'S' | null;
    overloadProgress: number;
    overloadPaused: boolean;
    midWaveSpawned: boolean;
    loopbackCd: number;
    loopbackHits: number;
    surveyorDropped: boolean;
    surveyorNextBfsAt: number;
    surveyorStepX: number;
    surveyorStepY: number;
    surveyorContactCd: number;
    surveyorRecoilPause: number;
    endlessCd: number;
    endlessSerial: number;
    hudTick: number;
  }>({
    killed: { W: false, E: false, S: false },
    killedCount: 0,
    activeWing: null,
    overloadProgress: 0,
    overloadPaused: false,
    midWaveSpawned: false,
    loopbackCd: 0,
    loopbackHits: 0,
    surveyorDropped: false,
    surveyorNextBfsAt: 0,
    surveyorStepX: 22.5,
    surveyorStepY: 12.5,
    surveyorContactCd: 0,
    surveyorRecoilPause: 0,
    endlessCd: 4.5,
    endlessSerial: 0,
    hudTick: 0,
  });
  const [s08HudState, setS08HudState] = useState<{
    killedCount: number;
    killedW: boolean;
    killedE: boolean;
    killedS: boolean;
    activeWing: 'W' | 'E' | 'S' | null;
    overloadPct: number;
    overloadRemSec: number;
    overloadPaused: boolean;
    surveyorActive: boolean;
  }>({
    killedCount: 0,
    killedW: false,
    killedE: false,
    killedS: false,
    activeWing: null,
    overloadPct: 0,
    overloadRemSec: 0,
    overloadPaused: false,
    surveyorActive: false,
  });
  const s09ConfirmExtractRef = useRef<boolean>(false);
  const s09RelayStateRef = useRef<{
    lastAlive: number;
    warnedFirst: boolean;
    clockTick: number;
  }>({ lastAlive: 4, warnedFirst: false, clockTick: 0 });
  const [s09RelaysAlive, setS09RelaysAlive] = useState<number>(4);
  const [s09BreakerTripped, setS09BreakerTripped] = useState<boolean>(false);
  const s09BreakerTrippedRef = useRef<boolean>(false);
  const [s09LiveClock, setS09LiveClock] = useState<string>(() => new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC');
  const [s09LocalClock, setS09LocalClock] = useState<string>(() => new Date().toLocaleTimeString());
  const s06SurveyorRef = useRef<{
    mode: 'PATROL' | 'INVESTIGATE' | 'HUNT';
    wpIndex: number;
    goalX: number;
    goalY: number;
    nextBfsAt: number;
    stepX: number;
    stepY: number;
    losConfirm: number;
    losLost: number;
    searchPause: number;
    contactCd: number;
    recoilPause: number;
    lingerTimer: number;
    lastQuadX: number;
    lastQuadY: number;
    prevCamX: number;
    prevCamY: number;
    noiseX: number | null;
    noiseY: number | null;
    noisePriority: number;
  }>({
    mode: 'PATROL',
    wpIndex: 0,
    goalX: 15.5,
    goalY: 13.5,
    nextBfsAt: 0,
    stepX: 21.5,
    stepY: 7.5,
    losConfirm: 0,
    losLost: 0,
    searchPause: 0,
    contactCd: 0,
    recoilPause: 0,
    lingerTimer: 0,
    lastQuadX: 0,
    lastQuadY: 3,
    prevCamX: 2.5,
    prevCamY: 28.5,
    noiseX: null,
    noiseY: null,
    noisePriority: 0,
  });
  const [showDepthSelector, setShowDepthSelector] = useState<boolean>(false);
  useEffect(() => {
    if (!showDevTools) setShowDepthSelector(false);
  }, [showDevTools]);
  const startInNacht = mode === 'SANDBOX' && (Boolean(initialNacht) || Boolean(nachtCoop));
  const [combatRangeActive, setCombatRangeActive] = useState<boolean>(() => Boolean(initialCombatRange) && !startInNacht);
  const [nachtTestActive, setNachtTestActive] = useState<boolean>(() => startInNacht);
  const [mapLabActive, setMapLabActive] = useState<boolean>(false);
  const [showMapEditor, setShowMapEditor] = useState<boolean>(false);
  const [showGvConfrontation, setShowGvConfrontation] = useState<boolean>(false);
  const [showRangeMenu, setShowRangeMenu] = useState<boolean>(false);
  const [rangeWave, setRangeWave] = useState<number>(1);
  const [rangeArmed, setRangeArmed] = useState<boolean>(() => Boolean(initialCombatRange) || startInNacht);
  const rangeArmedRef = useRef<boolean>(Boolean(initialCombatRange) || startInNacht);
  const [floorTransition, setFloorTransition] = useState<{
    phase: 'ARMING' | 'CLOSING' | 'HOLD' | 'OPENING';
    label: string;
    direction: 'ASCEND' | 'DESCEND' | 'SURFACE';
  } | null>(null);
  const [showNachtDevPanel, setShowNachtDevPanel] = useState<boolean>(false);
  const [megaDebugFlags, setMegaDebugFlags] = useState<{
    showBoundaries: boolean;
    highlightStalker: boolean;
    disableEnemies: boolean;
    freePurchases: boolean;
  }>({ showBoundaries: false, highlightStalker: false, disableEnemies: false, freePurchases: false });
  const helixPassesRef = useRef<{ asc: number; desc: number }>({ asc: 0, desc: 0 });

  useEffect(() => {
    setMegaDepth(mode === 'SANDBOX' ? Math.max(0, Math.min(9, Math.floor(initialMegaDepth ?? 0))) : 0);
    const useNacht = mode === 'SANDBOX' && (Boolean(initialNacht) || Boolean(nachtCoop));
    const useRange = mode === 'SANDBOX' && Boolean(initialCombatRange) && !useNacht;
    setCombatRangeActive(useRange);
    if (useNacht) {
      setNachtTestActive(true);
      rangeArmedRef.current = true;
      setRangeArmed(true);
    } else if (!megaStoryRef.current.thirdEndingNachtLocked) {
      setNachtTestActive(false);
    }
    if (useRange) {
      rangeArmedRef.current = false;
      setRangeArmed(false);
    }
  }, [mode, bossKey, seedKey, initialMegaDepth, initialCombatRange, initialNacht, nachtCoop]);

  const activeNachtMapId: NachtMapId = nachtCoop?.mapId ?? 'OUTPOST_NACHT';

  const layout = useMemo<DungeonLayout>(() => {
    if (mode === 'POST_BOSS') return getPostBossDungeon(bossKey || 'Zealot');
    if (mode === 'NODE_MAZE') return generateProceduralDungeon(seedKey || `act-${act}-maze`, act);
    if (mapLabActive) return getMegaMapLab();
    if (nachtTestActive) return getMegaNachtTestMap(activeNachtMapId);
    if (combatRangeActive) return getMegaCombatTestRange();
    return getMegastructureSector(megaDepth);
  }, [mode, bossKey, seedKey, act, megaDepth, combatRangeActive, nachtTestActive, mapLabActive, activeNachtMapId]);

  const leavingMegaRef = useRef<boolean>(false);
  const onMegaDepthChangeRef = useRef(onMegaDepthChange);
  onMegaDepthChangeRef.current = onMegaDepthChange;

  useEffect(() => {
    if (
      layout.megastructure &&
      !combatRangeActive &&
      !nachtTestActive &&
      !mapLabActive &&
      !leavingMegaRef.current
    ) {
      onMegaDepthChangeRef.current?.(megaDepth);
    }
  }, [layout.megastructure, combatRangeActive, nachtTestActive, mapLabActive, megaDepth]);

  const theme = useMemo(() => resolveBiomeConfig(layout, bossKey), [layout, bossKey]);
  const grid = layout.grid;
  const solidScenery = useMemo(() => computeSolidScenerySet(layout), [layout]);
  const rendererStateRef = useRef<FpsRendererState | null>(null);
  const layerCacheRef = useRef<Map<string, LiveGeoState>>(new Map());
  const liveGeoRef = useRef<LiveGeoState>(buildLiveGeoForLayer(layout, layout.megaLayerId));
  const loopWindingRef = useRef<Map<string, { lastAngle: number; accum: number; triggered: boolean }>>(new Map());
  const s01StraightRepeatRef = useRef<number>(0);
  const turnBackStateRef = useRef<
    Map<string, { anchorAngle: number; walkDist: number; reversals: number; triggered: boolean }>
  >(new Map());
  const pendingSpawnRef = useRef<{
    kind: 'START' | 'ASCENT' | 'CUSTOM';
    custom?: { x: number; y: number; dir: number };
  } | null>(null);
  const jumpQueuedRef = useRef<boolean>(false);
  const touchFireHeldRef = useRef<boolean>(false);
  const mouseFireHeldRef = useRef<boolean>(false);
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
  megaDebugEnabledRef.current = megaDebugEnabled || combatRangeActive || nachtTestActive || mapLabActive;
  const megaDebugFlagsRef = useRef(megaDebugFlags);
  megaDebugFlagsRef.current = megaDebugFlags;
  const layoutRef = useRef(layout);
  layoutRef.current = layout;
  const floorTransitionPhaseRef = useRef<string | null>(null);
  floorTransitionPhaseRef.current = floorTransition?.phase ?? null;

  useEffect(() => {
    if (!megaDebugEnabled && !combatRangeActive && !nachtTestActive) {
      const reset = { showBoundaries: false, highlightStalker: false, disableEnemies: false, freePurchases: false };
      megaDebugFlagsRef.current = reset;
      setMegaDebugFlags(reset);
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
          shield: Math.round(megaCombatRef.current.shield),
          shieldRegenerating: megaCombatRef.current.hpRegenerating,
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
          barriers: nachtSessionRef.current.barriers.map((b) => ({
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
          nacht: {
            round: nachtSessionRef.current.round,
            wavePhase: nachtSessionRef.current.wavePhase,
            kills: nachtSessionRef.current.kills,
            points: nachtSessionRef.current.points,
            totalPointsEarned: nachtSessionRef.current.totalPointsEarned,
            weapons: [...nachtSessionRef.current.weapons],
            activeWeaponSlot: nachtSessionRef.current.activeWeaponSlot,
            ammo: Object.fromEntries(
              Object.entries(nachtSessionRef.current.ammo).map(([k, v]) => [k, { ...v }]),
            ),
            drops: nachtSessionRef.current.drops.map((d) => ({ ...d })),
            mysteryBox: { ...nachtSessionRef.current.mysteryBox },
            doublePointsTimer: nachtSessionRef.current.doublePointsTimer,
            instaKillTimer: nachtSessionRef.current.instaKillTimer,
            minimapHidden: nachtMinimapHiddenRef.current,
            statsOpen: nachtStatsOpenRef.current,
            hpRegenDelay: megaCombatRef.current.hpRegenDelay,
            maxHp: megaCombatRef.current.maxHp,
            perks: { ...nachtSessionRef.current.perks },
            upgradedWeapons: { ...nachtSessionRef.current.upgradedWeapons },
            packAPunch: { ...nachtSessionRef.current.packAPunch },
            radioOn: nachtSessionRef.current.radioOn,
            pointPopups: nachtSessionRef.current.pointPopups.map((p) => ({ ...p })),
          },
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
      resetMegaStory: (scope: 'RELAYS' | 'WEAPON' | 'FULL' | 'CAMPAIGN' = 'FULL') => {
        if (!megaDebugEnabledRef.current) return false;
        combatRangeActionsRef.current.resetStory(scope);
        return true;
      },
      resetFullCampaign: () => {
        if (!megaDebugEnabledRef.current) return false;
        combatRangeActionsRef.current.resetStory('CAMPAIGN');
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
        dormantTimer: layout.id === 'megastructure-06' ? 2.4 : (9999),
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
      const stX = layout.id === 'megastructure-06' ? 21.5 : ((Math.floor(cam.x) + 13) % mw) + 0.5;
      const stY = layout.id === 'megastructure-06' ? 7.5 : ((Math.floor(cam.y) - 14 + mh) % mh) + 0.5;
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
        dormantTimer: layout.id === 'megastructure-06' ? 2.4 : (isCatAndMouse ? 10 + Math.random() * 8 : 26 + Math.random() * 18),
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
  const [megaStory, setMegaStory] = useState<MegaStoryState>(() => {
    const saved = readMegaStoryState();
    const resumeDepth =
      mode === 'SANDBOX' ? Math.max(0, Math.min(9, Math.floor(initialMegaDepth ?? 0))) : 0;
    if (mode === 'SANDBOX' && !initialCombatRange && resumeDepth >= 3 && !saved.hasMegaWeapon) {
      const priorPreset = buildMegaStoryForDepth(resumeDepth);
      return writeMegaStoryState({
        hasMegaWeapon: true,
        gvUploaded: saved.gvSevered || Boolean(saved.megaEnding) ? saved.gvUploaded : true,
        relaysUnlocked: {
          ...priorPreset.relaysUnlocked,
          ...saved.relaysUnlocked,
        },
      });
    }
    return saved;
  });
  const megaStoryRef = useRef<MegaStoryState>(megaStory);
  megaStoryRef.current = megaStory;
  const [gvCommLine, setGvCommLine] = useState<string>('');
  const gvCommTimerRef = useRef<number | null>(null);
  const helixPassCountRef = useRef<number>(0);
  const s03SpiralRef = useRef<{
    prevAng: number;
    totalAngle: number;
    wrapOffset: number;
    upwardClimbRad: number;
    termPhase: 'WAITING' | 'FLASHING' | 'DEAD';
    termKillAt: number;
    deadPassedAngle: number | null;
    deadLoopConfirmed: boolean;
    bridgeUnlocked: boolean;
    fallLoops: number;
  }>({
    prevAng: -Math.PI / 2,
    totalAngle: 0,
    wrapOffset: 0,
    upwardClimbRad: 0,
    termPhase: 'WAITING',
    termKillAt: 0,
    deadPassedAngle: null,
    deadLoopConfirmed: false,
    bridgeUnlocked: false,
    fallLoops: 0,
  });

  const syncSector03SpiralFloor = useCallback((geo: LiveGeoState, _curAng: number) => {
    const fh = geo.floorH;
    if (!fh) return;
    const s03 = s03SpiralRef.current;
    const PITCH = 4.0;
    const SLOPE = PITCH / (Math.PI * 2);
    const localElev = s03.totalAngle * SLOPE - s03.wrapOffset;

    for (let y = 12; y <= 19; y++) {
      const row = fh[y];
      if (!row) continue;
      for (let x = 12; x <= 19; x++) {
        if (x >= 14 && x <= 17 && y >= 14 && y <= 17) continue;
        let h0: number;
        if (y >= 18) {
          h0 = x <= 13 ? 3.5 : x === 14 ? 3.75 : x <= 16 ? 0.0 : x === 17 ? 0.25 : 0.5;
        } else if (y <= 13) {
          h0 = x >= 18 ? 1.5 : x === 17 ? 1.75 : x >= 15 ? 2.0 : x === 14 ? 2.25 : 2.5;
        } else if (x >= 18) {
          h0 = y === 17 ? 0.75 : y >= 15 ? 1.0 : 1.25;
        } else {
          h0 = y === 14 ? 2.75 : y <= 16 ? 3.0 : 3.25;
        }
        const k = Math.round((localElev - h0) / PITCH);
        row[x] = h0 + k * PITCH;
      }
    }

    if (geo.layerId === '03-BRIDGE') {
      for (let y = 16; y <= 17; y++) {
        for (let x = 15; x <= 16; x++) fh[y][x] = 0.0;
      }
    }
  }, []);
  const [gvInstallAnim, setGvInstallAnim] = useState<boolean>(false);
  const [sector00Boot, setSector00Boot] = useState<'NONE' | 'CRASH' | 'SCAN' | 'VOID_HOLD' | 'REBUILD' | 'FLASH'>('NONE');
  const sector00BootTimersRef = useRef<number[]>([]);
  const [relayGame, setRelayGame] = useState<{
    pos: number;
    dir: number;
    locks: number;
    flash: 'NONE' | 'HIT' | 'MISS';
  }>({ pos: 15, dir: 1, locks: 0, flash: 'NONE' });
  const [s00SpoofReg, setS00SpoofReg] = useState<[number, number, number, number]>([0, 0, 0, 0]);
  const [s01LoopBreak, setS01LoopBreak] = useState<{
    broken: string[];
    flash: 'NONE' | 'HIT' | 'MISS';
  }>({ broken: [], flash: 'NONE' });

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
    if (
      layout.megastructure &&
      layout.id !== 'mega-combat-test-range' &&
      layout.id !== 'mega-nacht-test' &&
      layout.id !== 'mega-map-lab'
    ) {
      const st = megaStoryRef.current;
      if (st.gvSevered || st.megaEnding === 'SEVERANCE' || st.megaEnding === 'THIRD_PATH') {
        return;
      }
      if (megaDepth === 6) {
        pushGvComm('', 0);
        return;
      }
      if (megaDepth === 7) {
        pushGvComm(
          'GV // "I can see you again, there must have been a power cycle. You’ll have to remake these connections yourself, don’t take too long."',
          8800
        );
        return;
      }
      if (megaDepth >= 4 && !st.gvUploaded) {
        pushGvComm('CH-R // [CARRIER STATIC — NO UPLINK MOUNTED]', 4800);
        return;
      }
      if (megaDepth === 0) return;
      const line = GV_SECTOR_COMMS[megaDepth];
      if (line) pushGvComm(line, 7200);
    }
  }, [layout.megastructure, layout.id, megaDepth, sectorResetTick, pushGvComm]);

  useEffect(() => {
    if (layout.id !== 'mega-nacht-test') return;
    try { ChiptuneAudio.playNachtBunker?.(1.2); } catch {}
    return () => {
      try { ChiptuneAudio.playDungeon?.(1.4); } catch {}
    };
  }, [layout.id]);

  useEffect(() => {
    if (
      !activeTerminal ||
      activeTerminal.kind !== 'RELAY_LOCK' ||
      !activeTerminal.relayId ||
      megaStory.relaysUnlocked[activeTerminal.relayId]
    ) {
      return;
    }
    if (activeTerminal.relayId === 'sysadmin-00') {
      setS00SpoofReg([0, 0, 0, 0]);
      return;
    }
    if (activeTerminal.relayId === 'loop-01') {
      setS01LoopBreak({ broken: [], flash: 'NONE' });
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
    resetStory: (scope?: 'RELAYS' | 'WEAPON' | 'FULL' | 'CAMPAIGN') => void;
  }>({ enter: () => {}, enterNacht: () => {}, respawn: () => {}, fire: () => {}, interact: () => {}, resetStory: () => {} });
  const megaEnemiesRef = useRef<FpsMegaEnemy[]>([]);
  const megaProjectilesRef = useRef<FpsMegaProjectile[]>([]);
  const ARC_LANCE_MAX_CHARGE = 12;
  const ARC_LANCE_OVERHEAT_SEC = 3.1;
  const ARC_LANCE_FIRE_CD = 0.20;
  const ARC_LANCE_BOLT_SPEED = 48.0;
  const ARC_LANCE_BOLT_LIFE = 1.05;
  const ARC_LANCE_CONVERGE_RANGE = 26.0;
  const PISTOL_MAX_MAG = 10;
  const PISTOL_FIRE_CD = 0.15;
  const PISTOL_RELOAD_SEC = 1.15;
  const PISTOL_BOLT_SPEED = 65.0;
  const PISTOL_BOLT_LIFE = 0.85;
  const megaLoadoutRef = useRef<Record<MegaWeaponId, MegaWeaponRuntimeState>>(createInitialMegaLoadout());
  const megaWeaponRef = useRef<FpsMegaWeaponState>({
    equipped: startInNacht || Boolean(initialCombatRange) || megaStory.hasMegaWeapon,
    weaponId: startInNacht ? 'PISTOL' : 'ARC_LANCE',
    fireFlash: 0,
    recoil: 0,
    charge: startInNacht ? NACHT_WEAPON_STATS.PISTOL.magSize : ARC_LANCE_MAX_CHARGE,
    maxCharge: startInNacht ? NACHT_WEAPON_STATS.PISTOL.magSize : ARC_LANCE_MAX_CHARGE,
    overheated: false,
    manualVent: false,
    overheatTimer: 0,
    overheatDuration: startInNacht ? NACHT_WEAPON_STATS.PISTOL.reloadSec : ARC_LANCE_OVERHEAT_SEC,
    ads: 0,
    equipAnim: 1,
  });
  useEffect(() => {
    if (!combatRangeActive) return;
    rangeArmedRef.current = true;
    setRangeArmed(true);
    megaWeaponRef.current.equipped = true;
    megaWeaponRef.current.equipAnim = 1;
  }, [combatRangeActive]);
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
    shield: startInNacht ? 0 : 100,
    maxShield: startInNacht ? 0 : 100,
    hpRegenDelay: 0,
    hpRegenerating: false,
    equipBoot: 0,
    hurtFlash: 0,
    hitmarker: 0,
    hitmarkerKill: false,
    hitmarkerCrit: false,
    crosshairBloom: 0,
    hurtDirAngle: null as number | null,
    hurtDirTimer: 0,
    fireCooldown: 0,
    rechargeAcc: 0,
    rechargeDelay: 0,
    stalkerStunTimer: 0,
    stalkerStunImmuneTimer: 0,
    weaponGraceTimer: 0,
    recoilPitch: 0,
    enemyTimers: {} as Record<string, number>,
  });
  const megaEnemyAiRef = useRef<Record<string, MegaEnemyAiState>>({});
  const [megaHudCombat, setMegaHudCombat] = useState<{
    hp: number;
    maxHp?: number;
    shield: number;
    weaponId?: MegaWeaponId;
    charge: number;
    maxCharge?: number;
    overheated: boolean;
    manualVent?: boolean;
    overheatTimer: number;
    overheatDuration?: number;
    hurtFlash: number;
    hitmarker: number;
    hpRegenerating: boolean;
    hpRegenDelay: number;
    equipBoot: number;
    hitmarkerKill: boolean;
    hitmarkerCrit?: boolean;
    crosshairBloom: number;
    hurtRelAngle: number;
    hurtDirAlpha: number;
    graceTimer: number;
    hostilesAlive: number;
    hostilesTotal: number;
  }>({
    hp: 100,
    maxHp: 100,
    shield: startInNacht ? 0 : 100,
    weaponId: startInNacht ? 'PISTOL' : 'ARC_LANCE',
    charge: startInNacht ? NACHT_WEAPON_STATS.PISTOL.magSize : ARC_LANCE_MAX_CHARGE,
    maxCharge: startInNacht ? NACHT_WEAPON_STATS.PISTOL.magSize : ARC_LANCE_MAX_CHARGE,
    overheated: false,
    manualVent: false,
    overheatTimer: 0,
    overheatDuration: startInNacht ? NACHT_WEAPON_STATS.PISTOL.reloadSec : ARC_LANCE_OVERHEAT_SEC,
    hurtFlash: 0,
    hitmarker: 0,
    hpRegenerating: false,
    hpRegenDelay: 0,
    equipBoot: 0,
    hitmarkerKill: false,
    hitmarkerCrit: false,
    crosshairBloom: 0,
    hurtRelAngle: 0,
    hurtDirAlpha: 0,
    graceTimer: 0,
    hostilesAlive: 0,
    hostilesTotal: 0,
  });
  const megaHudSyncRef = useRef(0);

  const nachtSessionRef = useRef<NachtSessionState>(createEmptyNachtSession());
  const nachtGameOverRef = useRef<boolean>(false);
  const [nachtMinimapHidden, setNachtMinimapHidden] = useState<boolean>(false);
  const nachtMinimapHiddenRef = useRef<boolean>(false);
  const [nachtStatsOpen, setNachtStatsOpen] = useState<boolean>(false);
  const nachtStatsOpenRef = useRef<boolean>(false);
  const nachtTabDownAtRef = useRef<number>(0);
  const nachtTabOpenedOnDownRef = useRef<boolean>(false);
  const [nachtGameOver, setNachtGameOver] = useState<{
    round: number;
    kills: number;
    headshots: number;
    barriersRepaired: number;
    bestRound: number;
    totalPointsEarned: number;
  } | null>(null);
  const [nachtHud, setNachtHud] = useState<{
    round: number;
    roundBadge: string;
    wavePhase: NachtWavePhase;
    phaseTimer: number;
    isHoundWave: boolean;
    remaining: number;
    kills: number;
    headshots: number;
    barriersRepaired: number;
    bestRound: number;
    bannerText: string;
    bannerSub: string;
    bannerTimer: number;
    bannerTone: 'NORMAL' | 'HOUND' | 'CLEAR';
    points: number;
    totalPointsEarned: number;
    pointPopups: NachtPointPopup[];
    weapons: MegaWeaponId[];
    activeWeaponSlot: number;
    activeMag: number;
    activeReserve: number;
    weaponAmmos: Partial<Record<MegaWeaponId, { mag: number; reserve: number }>>;
    doublePointsTimer: number;
    instaKillTimer: number;
    nukeFlash: number;
    curFloor: 1 | 2;
    unlockedZones: Record<'SPAWN' | 'HELP_ROOM' | 'UPSTAIRS', boolean>;
    mysteryBoxPhase: 'IDLE' | 'ROLLING' | 'READY' | 'COOLDOWN';
    mysteryBoxLabel: string;
    perks: Record<NachtPerkId, boolean>;
    upgradedWeapons: Partial<Record<MegaWeaponId, boolean>>;
    packAPunchPhase: 'IDLE' | 'FORGING' | 'READY';
    radioOn: boolean;
  }>({
    round: 1,
    roundBadge: 'I',
    wavePhase: 'INTRO',
    phaseTimer: 2.0,
    isHoundWave: false,
    remaining: 6,
    kills: 0,
    headshots: 0,
    barriersRepaired: 0,
    bestRound: 1,
    bannerText: '',
    bannerSub: '',
    bannerTimer: 0,
    bannerTone: 'NORMAL',
    points: 500,
    totalPointsEarned: 500,
    pointPopups: [],
    weapons: ['PISTOL'],
    activeWeaponSlot: 0,
    activeMag: NACHT_WEAPON_STATS.PISTOL.magSize,
    activeReserve: 30,
    weaponAmmos: {
      PISTOL: {
        mag: NACHT_WEAPON_STATS.PISTOL.magSize,
        reserve: 30,
      },
    },
    doublePointsTimer: 0,
    instaKillTimer: 0,
    nukeFlash: 0,
    curFloor: 1,
    unlockedZones: { SPAWN: true, HELP_ROOM: false, UPSTAIRS: false },
    mysteryBoxPhase: 'IDLE',
    mysteryBoxLabel: '',
    perks: { VITAL_CORE: false, SERVO_LOADER: false, OVERDRIVE_AMP: false },
    upgradedWeapons: {},
    packAPunchPhase: 'IDLE',
    radioOn: false,
  });
  const syncNachtWeaponToRef = useCallback(
    (ns: NachtSessionState, opts?: { equipAnimVal?: number; preserveAim?: boolean }) => {
      const wid = (ns.weapons[ns.activeWeaponSlot] ?? ns.weapons[0] ?? 'PISTOL') as MegaWeaponId;
      const stats = getNachtWeaponEffectiveStats(ns, wid);
      const ammo = ns.ammo[wid] ?? { mag: stats.magSize, reserve: stats.maxReserve };
      const mw = megaWeaponRef.current;
      mw.equipped = true;
      mw.weaponId = wid;
      mw.maxCharge = stats.magSize;
      mw.charge = Math.max(0, Math.min(stats.magSize, ammo.mag));
      mw.overheated = false;
      mw.manualVent = false;
      mw.overheatTimer = 0;
      mw.overheatDuration = stats.reloadSec;
      mw.upgraded = stats.upgraded;
      if (!opts?.preserveAim) {
        mw.fireFlash = 0;
        mw.recoil = 0;
        mw.equipAnim = opts?.equipAnimVal ?? 1;
      }
    },
    [],
  );
  const medStationUsesRef = useRef<Record<string, number>>({});


  const createUplinkStagePuzzle = useCallback(() => {
    const pool = [
      '09', '1A', '2C', '3E', '4F', '5B', '61', '7D',
      '84', '92', 'A7', 'B3', 'C8', 'D5', 'E1', 'F4',
      '1F', '2E', '3A', '4C', '59', '6E', '73', '8B',
    ];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }
    const buffer = pool.slice(0, 12);
    const idxs = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
    for (let i = idxs.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = idxs[i];
      idxs[i] = idxs[j];
      idxs[j] = tmp;
    }
    const targetSeq = [buffer[idxs[0]], buffer[idxs[1]], buffer[idxs[2]]];
    return { buffer, targetSeq };
  }, []);

  const [uplinkGame, setUplinkGame] = useState<{
    stage: number;
    waveTriggered: number;
    matched: number;
    targetSeq: string[];
    buffer: string[];
    flash: 'NONE' | 'HIT' | 'MISS' | 'STAGE';
  }>(() => {
    const init = {
      buffer: ['4F', '1A', 'C8', '7D', '92', '09', 'B3', 'E1', '2C', '61', 'D5', '3E'],
      targetSeq: ['4F', '92', 'D5'],
    };
    return { stage: 0, waveTriggered: 0, matched: 0, targetSeq: init.targetSeq, buffer: init.buffer, flash: 'NONE' };
  });
  const uplinkGameRef = useRef(uplinkGame);
  uplinkGameRef.current = uplinkGame;

  const resetUplinkGame = useCallback(() => {
    const p = createUplinkStagePuzzle();
    const next = {
      stage: 0,
      waveTriggered: 0,
      matched: 0,
      targetSeq: p.targetSeq,
      buffer: p.buffer,
      flash: 'NONE' as const,
    };
    uplinkGameRef.current = next;
    setUplinkGame(next);
  }, [createUplinkStagePuzzle]);

  const seedMegaEnemiesForLayout = useCallback((ly: DungeonLayout) => {
    resetUplinkGame();
    medStationUsesRef.current = {};
    if (!ly.megastructure) {
      megaEnemiesRef.current = [];
      nachtSessionRef.current = createEmptyNachtSession();
      nachtGameOverRef.current = false;
      setNachtGameOver(null);
      megaEnemyAiRef.current = {};
      return;
    }
    let list: FpsMegaEnemy[] = [];
    if (ly.id === 'mega-nacht-test') {
      const seeded = seedNachtSession(liveGeoRef.current, ly.nachtMapId ?? 'OUTPOST_NACHT');
      nachtSessionRef.current = seeded.session;
      list = seeded.enemies;
      nachtGameOverRef.current = false;
      setNachtGameOver(null);
      setNachtHud({
        round: seeded.session.round,
        roundBadge: formatNachtRoundBadge(seeded.session.round),
        wavePhase: seeded.session.wavePhase,
        phaseTimer: seeded.session.phaseTimer,
        isHoundWave: seeded.session.isHoundWave,
        remaining: seeded.session.remainingToSpawn,
        kills: seeded.session.kills,
        headshots: seeded.session.headshots,
        barriersRepaired: seeded.session.barriersRepaired,
        bestRound: seeded.session.bestRound,
        bannerText: seeded.session.bannerText,
        bannerSub: seeded.session.bannerSub,
        bannerTimer: seeded.session.bannerTimer,
        bannerTone: seeded.session.bannerTone,
        points: seeded.session.points,
        totalPointsEarned: seeded.session.totalPointsEarned,
        pointPopups: [],
        weapons: [...seeded.session.weapons],
        activeWeaponSlot: seeded.session.activeWeaponSlot,
        activeMag: NACHT_WEAPON_STATS.PISTOL.magSize,
        activeReserve: 30,
        weaponAmmos: {
          PISTOL: {
            mag: NACHT_WEAPON_STATS.PISTOL.magSize,
            reserve: 30,
          },
        },
        doublePointsTimer: 0,
        instaKillTimer: 0,
        nukeFlash: 0,
        curFloor: 1,
        unlockedZones: { ...seeded.session.unlockedZones },
        mysteryBoxPhase: 'IDLE',
        mysteryBoxLabel: '',
        perks: { ...seeded.session.perks },
        upgradedWeapons: { ...seeded.session.upgradedWeapons },
        packAPunchPhase: seeded.session.packAPunch.phase,
        radioOn: seeded.session.radioOn,
      });
    } else {
      nachtSessionRef.current = createEmptyNachtSession();
      nachtGameOverRef.current = false;
      setNachtGameOver(null);
      list = buildMegaSectorEnemies(ly);
    }
    megaEnemiesRef.current = list;
    megaEnemyAiRef.current = createMegaEnemyAiMap(list);
    megaProjectilesRef.current = [];
    if (ly.id === 'megastructure-05') {
      setWardStage(ly, 'CLINICAL');
      s05SiegeRef.current = {
        lockedIn: false,
        rising: false,
        riseT: 0,
        riseLocked: false,
        stage: 0,
        shielded: false,
        destroying: false,
        destroyT: 0,
        destroySparkCd: 0,
        destroyBlastDone: false,
        breached: false,
        hatchTriggered: false,
        alarmTimer: 0,
        shockCd: 0.75,
        shockCharge: 0,
        waveActive: false,
        waveRadius: 0,
        waveHitPlayer: false,
        firstWaveEmitted: false,
        gvIntroPlayed: false,
        gvIntroDelay: -1,
        pushVx: 0,
        pushVy: 0,
        pushTimer: 0,
        endlessCd: 4.0,
        endlessSerial: 0,
        lastHudKey: '',
      };
      setS05HudState(null);
      const geo = liveGeoRef.current;
      if (geo && geo.grid && geo.floorH) {
        for (let x = 15; x <= 17; x++) {
          if (geo.grid[24]) geo.grid[24][x] = 0;
        }
        for (let y = 15; y <= 17; y++) {
          if (geo.grid[y]) {
            geo.grid[y][5] = 1;
            geo.grid[y][26] = 1;
          }
          for (let x = 15; x <= 17; x++) {
            if (geo.floorH[y]) geo.floorH[y][x] = -2.55;
          }
        }
        geo.bulkheads = [];
        simRef.current.lastAutomapLayer = '';
      }
    } else {
      setS05HudState(null);
    }
    if (ly.id === 'megastructure-07') {
      const s07Done = Boolean(megaStoryRef.current.relaysUnlocked?.['bridge-07-final']);
      s07GantryRef.current = s07Done
        ? {
            b1State: 'LIT',
            b2State: 'LIT',
            b3State: 'LIT',
            b1Timer: 13.4,
            b2Timer: 14.4,
            b3Timer: 6.8,
            b1Segs: 8,
            b2Segs: 9,
            b3Segs: 13,
            w3Spawned: true,
            w3Cleared: true,
            handshakePct: 99.4,
            errTick: 0,
          }
        : {
            b1State: 'RETRACTED',
            b2State: 'RETRACTED',
            b3State: 'RETRACTED',
            b1Timer: 0,
            b2Timer: 0,
            b3Timer: 0,
            b1Segs: 0,
            b2Segs: 0,
            b3Segs: 0,
            w3Spawned: false,
            w3Cleared: false,
            handshakePct: 90.8,
            errTick: 0,
          };
      const geo7Rst = liveGeoRef.current;
      if (geo7Rst.layerId === '07-A' && geo7Rst.floorH) {
        const b1H = s07Done ? 0.05 : -12.0;
        const b2H = s07Done ? 0.06 : -12.0;
        const b3H = s07Done ? 0.05 : -12.0;
        const lockTile = s07Done ? 14 : 13;
        for (let y = 32; y <= 34; y++) for (let x = 20; x <= 27; x++) if (geo7Rst.floorH[y]) geo7Rst.floorH[y][x] = b1H;
        for (let k = 0; k < 9; k++) {
          const cx = 29 - k;
          const cy = 24 - k;
          if (geo7Rst.floorH[cy]) { geo7Rst.floorH[cy][cx] = b2H; geo7Rst.floorH[cy][cx + 1] = b2H; }
          if (geo7Rst.floorH[cy + 1]) geo7Rst.floorH[cy + 1][cx] = b2H;
        }
        for (let y = 6; y <= 8; y++) for (let x = 21; x <= 33; x++) if (geo7Rst.floorH[y]) geo7Rst.floorH[y][x] = b3H;
        if (geo7Rst.grid[33]) geo7Rst.grid[33][17] = lockTile;
        if (geo7Rst.grid[26]) geo7Rst.grid[26][33] = lockTile;
        if (geo7Rst.grid[10]) geo7Rst.grid[10][19] = lockTile;
      }
      s07ErrPopupsRef.current = [];
      setS07ErrPopups([]);
      setS07HudState({
        errCode: 'PURGE HOST // 0x7F_VOID_BREACH',
        handshakePct: s07Done ? 99.4 : 90.8,
        status: s07Done ? 'BULKHEAD 07-B UNSEALED' : 'OUTBOUND HANDSHAKE CREEPING',
      });
    } else {
      s07ErrPopupsRef.current = [];
      setS07ErrPopups([]);
      setS07HudState(null);
    }
    if (ly.id === 'megastructure-06') {
      s06SurveyorRef.current = {
        mode: 'PATROL',
        wpIndex: 0,
        goalX: 15.5,
        goalY: 13.5,
        nextBfsAt: 0,
        stepX: 21.5,
        stepY: 7.5,
        losConfirm: 0,
        losLost: 0,
        searchPause: 0,
        contactCd: 0,
        recoilPause: 0,
        lingerTimer: 0,
        lastQuadX: 0,
        lastQuadY: 3,
        prevCamX: 2.5,
        prevCamY: 28.5,
        noiseX: null,
        noiseY: null,
        noisePriority: 0,
      };
      if (stalkerRef.current) {
        stalkerRef.current.x = 21.5;
        stalkerRef.current.y = 7.5;
        stalkerRef.current.phase = 'STALK';
        stalkerRef.current.alertMode = 'IDLE';
        stalkerRef.current.agitation = 0.2;
        stalkerRef.current.stareTimer = 0;
        stalkerRef.current.dirX = 0;
        stalkerRef.current.dirY = 1;
      }
      const broken = Boolean(megaStoryRef.current.relaysUnlocked?.['aux-breaker-06']);
      s06AmberRef.current = broken;
      setS06AmberFlood(broken);
      if (broken && liveGeoRef.current.layerId !== '06-AMBER' && ly.megaLayers?.['06-AMBER']) {
        const ambGeo = buildLiveGeoForLayer(ly, '06-AMBER');
        liveGeoRef.current = ambGeo;
        simRef.current.shiftStates = ambGeo.shiftStates;
        simRef.current.lastAutomapLayer = '';
      }
    } else {
      s06AmberRef.current = false;
      setS06AmberFlood(false);
    }
    if (s08BreachTimerRef.current) {
      window.clearTimeout(s08BreachTimerRef.current);
      s08BreachTimerRef.current = null;
    }
    s08PendingBreachRef.current = false;
    if (ly.id === 'megastructure-08') {
      const allCleared = Boolean(megaStoryRef.current.relaysUnlocked?.['sandbox-anchor-08']);
      s08AnchorKilledRef.current = allCleared;
      setS08AnchorKilled(allCleared);
      s08BreachedRef.current = allCleared;
      setS08Breached(allCleared);
      s08VaultRef.current = {
        killed: { W: allCleared, E: allCleared, S: allCleared },
        killedCount: allCleared ? 3 : 0,
        activeWing: null,
        overloadProgress: 0,
        overloadPaused: false,
        midWaveSpawned: false,
        loopbackCd: 0,
        loopbackHits: 0,
        surveyorDropped: false,
        surveyorNextBfsAt: 0,
        surveyorStepX: 22.5,
        surveyorStepY: 12.5,
        surveyorContactCd: 0,
        surveyorRecoilPause: 0,
        endlessCd: 4.5,
        endlessSerial: 0,
        hudTick: 0,
      };
      setS08HudState({
        killedCount: allCleared ? 3 : 0,
        killedW: allCleared,
        killedE: allCleared,
        killedS: allCleared,
        activeWing: null,
        overloadPct: 0,
        overloadRemSec: 0,
        overloadPaused: false,
        surveyorActive: false,
      });
      if (stalkerRef.current) {
        stalkerRef.current.active = false;
        stalkerRef.current.phase = 'DORMANT';
        stalkerRef.current.agitation = 0;
        stalkerRef.current.stareTimer = 0;
        stalkerRef.current.alertMode = 'IDLE';
      }
      if (allCleared && ly.megaLayers?.['08-B']) {
        const bGeo = buildLiveGeoForLayer(ly, '08-B');
        if (bGeo.grid[22]) {
          bGeo.grid[22][3] = 14;
          bGeo.grid[22][40] = 14;
        }
        if (bGeo.grid[40]) bGeo.grid[40][22] = 14;
        if (!megaStoryRef.current.s06BreachLogDecoded && bGeo.grid[38]) {
          bGeo.grid[38][5] = 12;
        }
        liveGeoRef.current = bGeo;
        simRef.current.shiftStates = bGeo.shiftStates;
        simRef.current.lastAutomapLayer = '';
      } else if (ly.megaLayers?.['08-A'] && liveGeoRef.current.layerId !== '08-A') {
        const aGeo = buildLiveGeoForLayer(ly, '08-A');
        liveGeoRef.current = aGeo;
        simRef.current.shiftStates = aGeo.shiftStates;
        simRef.current.lastAutomapLayer = '';
      }
    } else {
      s08BreachedRef.current = false;
      setS08Breached(false);
      s08AnchorKilledRef.current = false;
      setS08AnchorKilled(false);
      setS08HudState({
        killedCount: 0,
        killedW: false,
        killedE: false,
        killedS: false,
        activeWing: null,
        overloadPct: 0,
        overloadRemSec: 0,
        overloadPaused: false,
        surveyorActive: false,
      });
    }

    if (ly.id === 'megastructure-09') {
      s09ConfirmExtractRef.current = false;
      s09BreakerTrippedRef.current = false;
      setS09BreakerTripped(false);
      if (stalkerRef.current) {
        stalkerRef.current.active = false;
        stalkerRef.current.phase = 'DORMANT';
        stalkerRef.current.agitation = 0;
        stalkerRef.current.stareTimer = 0;
        stalkerRef.current.alertMode = 'IDLE';
      }
      const hasS06Trigger = Boolean(megaStoryRef.current.s06BreachLogDecoded);
      if (liveGeoRef.current.grid[21]) {
        liveGeoRef.current.grid[21][8] = 13;
        liveGeoRef.current.grid[21][36] = hasS06Trigger ? 10 : 12;
      }
      const alreadySevered =
        megaStoryRef.current.megaEnding === 'SEVERANCE' ||
        megaStoryRef.current.gvSevered;
      if (alreadySevered) {
        megaEnemiesRef.current = [];
        megaEnemyAiRef.current = {};
        s09RelayStateRef.current = { lastAlive: 0, warnedFirst: true, clockTick: 0 };
        setS09RelaysAlive(0);
      } else {
        const relays: FpsMegaEnemy[] = [
          { id: 's09-relay-nw', kind: 'FIREWALL_CORE', x: 17.5, y: 17.5, hp: 4, maxHp: 4, state: 'IDLE', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 0.2, shielded: true, invulnerable: true },
          { id: 's09-relay-ne', kind: 'FIREWALL_CORE', x: 27.5, y: 17.5, hp: 4, maxHp: 4, state: 'IDLE', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 1.4, shielded: true, invulnerable: true },
          { id: 's09-relay-sw', kind: 'FIREWALL_CORE', x: 17.5, y: 25.5, hp: 4, maxHp: 4, state: 'IDLE', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 2.5, shielded: true, invulnerable: true },
          { id: 's09-relay-se', kind: 'FIREWALL_CORE', x: 27.5, y: 25.5, hp: 4, maxHp: 4, state: 'IDLE', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 3.6, shielded: true, invulnerable: true },
        ];
        megaEnemiesRef.current = relays;
        megaEnemyAiRef.current = {};
        s09RelayStateRef.current = { lastAlive: 4, warnedFirst: false, clockTick: 0 };
        setS09RelaysAlive(4);
      }
      setS09LiveClock(new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC');
      setS09LocalClock(new Date().toLocaleTimeString());
    }
    const isNachtLy = ly.id === 'mega-nacht-test';
    megaCombatRef.current.hp = 100;
    megaCombatRef.current.maxHp = 100;
    megaCombatRef.current.maxShield = isNachtLy ? 0 : 100;
    megaCombatRef.current.shield = isNachtLy ? 0 : 100;
    megaCombatRef.current.hurtFlash = 0;
    megaCombatRef.current.hitmarker = 0;
    megaCombatRef.current.hitmarkerKill = false;
    megaCombatRef.current.crosshairBloom = 0;
    megaCombatRef.current.hurtDirAngle = null;
    megaCombatRef.current.hurtDirTimer = 0;
    megaCombatRef.current.stalkerStunTimer = 0;
    megaCombatRef.current.stalkerStunImmuneTimer = 0;
    megaCombatRef.current.enemyTimers = {};
    if (stalkerRef.current) {
      stalkerRef.current.blackoutAlpha = 0;
    }
    if (isNachtLy) {
      syncNachtWeaponToRef(nachtSessionRef.current, { equipAnimVal: 1 });
    } else {
      megaWeaponRef.current.charge = ARC_LANCE_MAX_CHARGE;
      megaWeaponRef.current.overheated = false;
      megaWeaponRef.current.manualVent = false;
      megaWeaponRef.current.overheatTimer = 0;
      megaWeaponRef.current.upgraded = false;
    }
    megaCombatRef.current.rechargeAcc = 0;
    megaCombatRef.current.rechargeDelay = 0;
    megaCombatRef.current.hpRegenDelay = 0;
    megaCombatRef.current.hpRegenerating = false;
    setMegaHudCombat({
      hp: 100,
      maxHp: 100,
      shield: isNachtLy ? 0 : 100,
      weaponId: isNachtLy ? (megaWeaponRef.current.weaponId ?? 'PISTOL') : megaWeaponRef.current.weaponId,
      charge: isNachtLy ? megaWeaponRef.current.charge : ARC_LANCE_MAX_CHARGE,
      maxCharge: isNachtLy ? megaWeaponRef.current.maxCharge : ARC_LANCE_MAX_CHARGE,
      overheated: false,
      manualVent: false,
      overheatTimer: 0,
      overheatDuration: isNachtLy ? NACHT_WEAPON_STATS.PISTOL.reloadSec : ARC_LANCE_OVERHEAT_SEC,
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
  }, [resetUplinkGame]);

  const hasLineOfSight = useCallback((x0: number, y0: number, x1: number, y1: number, grid: number[][]) => {
    const mw = grid[0]?.length || 32;
    const mh = grid.length || 32;
    const wrap = Boolean(layoutRef.current.wrapAround);
    let dx = x1 - x0;
    let dy = y1 - y0;
    if (wrap) {
      if (dx > mw * 0.5) dx -= mw;
      else if (dx < -mw * 0.5) dx += mw;
      if (dy > mh * 0.5) dy -= mh;
      else if (dy < -mh * 0.5) dy += mh;
    }
    const dist = Math.hypot(dx, dy);
    if (dist < 0.2) return true;
    const steps = Math.ceil(dist * 5);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      let gx = Math.floor(x0 + dx * t);
      let gy = Math.floor(y0 + dy * t);
      if (wrap) {
        gx = ((gx % mw) + mw) % mw;
        gy = ((gy % mh) + mh) % mh;
      } else if (gx < 0 || gy < 0 || gx >= mw || gy >= mh) {
        return false;
      }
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
  const initialUsedShrineIdsRef = useRef(initialUsedShrineIds);
  initialUsedShrineIdsRef.current = initialUsedShrineIds;
  const usedShrinesRef = useRef(usedShrineIds);
  usedShrinesRef.current = usedShrineIds;
  const wayfinderRef = useRef(wayfinderLit);
  wayfinderRef.current = wayfinderLit;
  const onRequestPauseRef = useRef(onRequestPause);
  onRequestPauseRef.current = onRequestPause;
  const isPausedRef = useRef(isPaused);
  isPausedRef.current = isPaused;
  const wasPointerLockedRef = useRef(false);
  const suppressNextUnlockPauseRef = useRef(false);
  const lastUnlockPauseAtRef = useRef(0);
  const coopMenuOpenRef = useRef(false);
  coopMenuOpenRef.current = Boolean(isPaused && nachtCoop?.mode === 'COOP');
  const modalPausedRef = useRef(false);
  modalPausedRef.current = Boolean(
    offeringEntity ||
      activeShrine ||
      activeTerminal ||
      mapExpanded ||
      showDepthSelector ||
      showNachtDevPanel ||
      nachtGameOver ||
      (isPaused && nachtCoop?.mode !== 'COOP') ||
      floorTransition?.phase === 'ARMING' ||
      floorTransition?.phase === 'CLOSING' ||
      floorTransition?.phase === 'HOLD'
  );
  const liveTerminalCombatRef = useRef(false);
  liveTerminalCombatRef.current = Boolean(
    activeTerminal &&
      activeTerminal.id === 'term-02-core' &&
      layout.id === 'megastructure-02' &&
      !megaStory.relaysUnlocked['core-02'] &&
      !offeringEntity &&
      !activeShrine &&
      !mapExpanded &&
      !showDepthSelector &&
      !isPaused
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

  const screenShakeRef = useRef<{ timer: number; duration: number; intensity: number }>({
    timer: 0,
    duration: 0.75,
    intensity: 0,
  });
  const [securityAlarm, setSecurityAlarm] = useState<{
    mode: 'YELLOW' | 'RED' | 'GREEN';
    title: string;
    sub: string;
  } | null>(null);
  const securityAlarmTimerRef = useRef<number | null>(null);

  const triggerSecurityEvent = useCallback(
    (mode: 'YELLOW' | 'RED' | 'GREEN', title: string, sub: string, shakeIntensity = 13, shakeDuration = 0.85) => {
      screenShakeRef.current = { timer: shakeDuration, duration: shakeDuration, intensity: shakeIntensity };
      setSecurityAlarm({ mode, title, sub });
      if (securityAlarmTimerRef.current) window.clearTimeout(securityAlarmTimerRef.current);
      securityAlarmTimerRef.current = window.setTimeout(() => setSecurityAlarm(null), 4600);
      try {
        ChiptuneAudio.playSecurityAlarm?.(mode);
        if (mode === 'GREEN') {
          ChiptuneAudio.playBulkheadUnseal?.();
          ChiptuneAudio.playStructuralShift?.(0, 0.88);
        } else if (mode === 'RED') {
          ChiptuneAudio.playStructuralShift?.(0, 0.96);
          ChiptuneAudio.playBulkheadClunk?.();
        } else {
          ChiptuneAudio.playStructuralShift?.(0, 0.72);
        }
      } catch {}
    },
    []
  );

  const sector02SpawnerRef = useRef<{
    breatherCd: number;
    inBreather: boolean;
    waveNum: number;
    serial: number;
  }>({ breatherCd: 0, inBreather: false, waveNum: 0, serial: 0 });

  const spawnSector02SingleEnemy = useCallback((preferredKind?: 'SPECIMEN' | 'CONSTRUCT', slotIdx?: number) => {
    const spots: Array<{ x: number; y: number }> = [
      { x: 7.5, y: 16.5 },
      { x: 23.5, y: 16.5 },
      { x: 7.5, y: 19.5 },
      { x: 23.5, y: 19.5 },
      { x: 7.5, y: 22.5 },
      { x: 23.5, y: 22.5 },
      { x: 13.5, y: 13.5 },
      { x: 17.5, y: 13.5 },
      { x: 13.5, y: 25.5 },
      { x: 17.5, y: 25.5 },
    ];
    const cam = camRef.current;
    const ranked = spots
      .map((s) => ({ ...s, d: Math.hypot(s.x - cam.x, s.y - cam.y) }))
      .sort((a, b) => b.d - a.d);
    const farPool = ranked.slice(0, 6);
    const pick =
      (slotIdx !== undefined
        ? farPool[slotIdx % farPool.length]
        : farPool[Math.floor(Math.random() * farPool.length)]) || ranked[0];

    const serial = ++sector02SpawnerRef.current.serial;
    const kind: 'SPECIMEN' | 'CONSTRUCT' =
      preferredKind ?? (serial % 3 === 0 ? 'CONSTRUCT' : 'SPECIMEN');
    const id = `s02-sec-${kind.toLowerCase()}-${serial}-${Date.now().toString(36)}`;
    const enemy: FpsMegaEnemy = {
      id,
      kind,
      x: pick.x,
      y: pick.y,
      hp: kind === 'CONSTRUCT' ? 5 : 4,
      maxHp: kind === 'CONSTRUCT' ? 5 : 4,
      state: 'IDLE',
      hurtFlash: 0,
      flinch: 0,
      telegraphCharge: 0,
      hoverOffset: kind === 'CONSTRUCT' ? 0.32 : undefined,
      deathDropZ: kind === 'CONSTRUCT' ? 0 : undefined,
      animPhase: (serial * 0.73) % (Math.PI * 2),
    };
    megaEnemiesRef.current = [...megaEnemiesRef.current, enemy];
    megaEnemyAiRef.current[id] = {
      attackCd: 0.55 + (serial % 3) * 0.2,
      telegraphTimer: 0,
      telegraphMax: 0.6,
      strafeDir: serial % 2 === 0 ? 1 : -1,
      strafeSwapTimer: 1.5,
      lastSeenX: cam.x,
      lastSeenY: cam.y,
      memoryTimer: 16,
      stuckTimer: 0,
      volleyCount: 0,
      aggroed: true,
    };
  }, []);

  const startSector02Lockdown = useCallback(() => {
    sector02SpawnerRef.current = { breatherCd: 0, inBreather: false, waveNum: 1, serial: 0 };
    megaEnemiesRef.current = [];
    megaEnemyAiRef.current = {};
    megaProjectilesRef.current = [];
    const wave1Kinds: Array<'SPECIMEN' | 'CONSTRUCT'> = [
      'SPECIMEN',
      'CONSTRUCT',
      'SPECIMEN',
      'CONSTRUCT',
      'SPECIMEN',
    ];
    wave1Kinds.forEach((k, i) => spawnSector02SingleEnemy(k, i));
    megaCombatRef.current.weaponGraceTimer = 0;
    try { ChiptuneAudio.playBulkheadClunk?.(); } catch {}
    showWhisper('CORRIDOR SEALED // CLEAR WAVE TO OPEN CORE OVERRIDE WINDOW', 4200, 'CRITICAL');
    pushGvComm('GV // "Antibodies. You\'ll have to fend them off in order to finish the packet transfer."', 7600);
  }, [pushGvComm, showWhisper, spawnSector02SingleEnemy]);

  const tickSector02Pressure = useCallback((dt: number, aiFrozen: boolean) => {
    if (
      aiFrozen ||
      layoutRef.current.id !== 'megastructure-02' ||
      liveGeoRef.current.layerId !== '02-COMBAT-LOCKED' ||
      megaStoryRef.current.relaysUnlocked['core-02']
    ) {
      return;
    }
    let alive = 0;
    for (const en of megaEnemiesRef.current) {
      if (en.state !== 'DEAD') alive += 1;
    }
    const sp = sector02SpawnerRef.current;
    if (alive === 0) {
      if (!sp.inBreather) {
        sp.inBreather = true;
        sp.breatherCd = 14.0;
        showWhisper('DECK CLEAR // BREATHER WINDOW OPEN — ACCESS CORE TERMINAL', 3600, 'CRITICAL');
      } else {
        sp.breatherCd -= dt;
        if (sp.breatherCd <= 0) {
          sp.inBreather = false;
          sp.waveNum += 1;
          const waveCount = Math.min(10, 4 + sp.waveNum);
          const waveKinds: Array<'SPECIMEN' | 'CONSTRUCT'> = [];
          for (let i = 0; i < waveCount; i++) {
            const isConstruct =
              sp.waveNum % 2 === 0
                ? i % 5 === 0 || i % 5 === 2
                : i % 5 === 1 || i % 5 === 3;
            waveKinds.push(isConstruct ? 'CONSTRUCT' : 'SPECIMEN');
          }
          waveKinds.forEach((k, i) => spawnSector02SingleEnemy(k, i));
          showWhisper(
            `SECURITY WAVE ${sp.waveNum} INBOUND (${waveCount} HOSTILES) // CLEAR DECK FOR NEXT WINDOW`,
            3200,
            'CRITICAL'
          );
        }
      }
    } else if (sp.inBreather) {
      sp.inBreather = false;
      sp.breatherCd = 0;
    }
  }, [showWhisper, spawnSector02SingleEnemy]);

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
    s01StraightRepeatRef.current = 0;
    leavingMegaRef.current = false;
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
    setUsedShrineIds(new Set(initialUsedShrineIdsRef.current ?? []));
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
    mouseFireHeldRef.current = false;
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
    if (layout.megastructure && layout.id !== 'mega-combat-test-range' && layout.id !== 'mega-nacht-test' && layout.megaDepth !== 0 && layout.megaDepth !== 1 && layout.megaDepth !== 2 && layout.megaDepth !== 5 && layout.megaDepth !== 7 && layout.megaDepth !== 8 && layout.megaDepth !== 9 && stalkerEnabledRef.current) {
      const mw = initialGeo.grid[0].length;
      const mh = initialGeo.grid.length;
      const stX = layout.id === 'megastructure-06' ? 21.5 : ((sx + 13) % mw) + 0.5;
      const stY = layout.id === 'megastructure-06' ? 7.5 : ((sy - 14 + mh) % mh) + 0.5;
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
        dormantTimer: layout.id === 'megastructure-06' ? 2.4 : (isCatAndMouse ? 10 + Math.random() * 8 : 26 + Math.random() * 18),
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

    for (const tid of sector00BootTimersRef.current) window.clearTimeout(tid);
    sector00BootTimersRef.current = [];
    setSector00Boot('NONE');
    setSecurityAlarm(null);
    if (securityAlarmTimerRef.current) {
      window.clearTimeout(securityAlarmTimerRef.current);
      securityAlarmTimerRef.current = null;
    }
    screenShakeRef.current.timer = 0;

    if (layout.megastructure) {
      const depth = layout.megaDepth ?? 0;
      if (layout.id === 'megastructure-00' && depth === 0) {
        const targetLayer = megaStoryRef.current.relaysUnlocked['sysadmin-00'] ? '00-UNLOCKED' : '00-A';
        setSector00Boot('CRASH');
        screenShakeRef.current = { timer: 0.42, duration: 0.42, intensity: 10 };
        try {
          ChiptuneAudio.playStructuralShift?.(0, 0.9);
          ChiptuneAudio.playTerminalBeep?.('close');
        } catch {}

        const tScan = window.setTimeout(() => {
          setSector00Boot('SCAN');
          try {
            ChiptuneAudio.playTerminalBeep?.('open');
          } catch {}
        }, 1100);

        const tVoid = window.setTimeout(() => {
          setSector00Boot('VOID_HOLD');
        }, 2700);

        const tGv = window.setTimeout(() => {
          pushGvComm(GV_SECTOR_COMMS[0], 9200);
        }, 3100);

        const tRebuild = window.setTimeout(() => {
          setSector00Boot('REBUILD');
          try {
            ChiptuneAudio.playTerminalBeep?.('open');
          } catch {}
        }, 6350);

        const tLoad = window.setTimeout(() => {
          setSector00Boot('FLASH');
          screenShakeRef.current = { timer: 0.25, duration: 0.25, intensity: 7 };
          const resolvedGeo = buildLiveGeoForLayer(layoutRef.current, targetLayer);
          liveGeoRef.current = resolvedGeo;
          simRef.current.shiftStates = resolvedGeo.shiftStates;
          simRef.current.lastAutomapLayer = '';
          simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
          try {
            ChiptuneAudio.playStructuralShift?.(0, 0.72);
            ChiptuneAudio.playBulkheadClunk?.();
          } catch {}
        }, 6650);

        const tDone = window.setTimeout(() => {
          setSector00Boot('NONE');
          showWhisper('SECTOR 00 // ERROR 803: UNDEFINED STATE', 4800, 'CRITICAL');
        }, 7200);

        sector00BootTimersRef.current = [tScan, tVoid, tGv, tRebuild, tLoad, tDone];
      } else {
        if (
          layout.id === 'megastructure-01' &&
          depth === 1 &&
          megaStoryRef.current.relaysUnlocked['loop-01'] &&
          layout.megaLayers?.['01-OPEN']
        ) {
          const openGeo = buildLiveGeoForLayer(layout, '01-OPEN');
          liveGeoRef.current = openGeo;
          simRef.current.shiftStates = openGeo.shiftStates;
          simRef.current.lastAutomapLayer = '';
          simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
        } else if (layout.id === 'megastructure-03' && depth === 3) {
          const initAng = Math.atan2(16.0 - camRef.current.y, camRef.current.x - 16.0);
          s03SpiralRef.current = {
            prevAng: initAng,
            totalAngle: 0,
            wrapOffset: 0,
            upwardClimbRad: 0,
            termPhase: 'WAITING',
            termKillAt: 0,
            deadPassedAngle: null,
            deadLoopConfirmed: false,
            bridgeUnlocked: false,
            fallLoops: 0,
          };
          syncSector03SpiralFloor(liveGeoRef.current, initAng);
          const spawnGx = Math.floor(camRef.current.x);
          const spawnGy = Math.floor(camRef.current.y);
          const spawnH = liveGeoRef.current.floorH?.[spawnGy]?.[spawnGx] ?? 0;
          camRef.current.eyeZ = spawnH + 0.5;
          simRef.current.lastSafeZ = spawnH + 0.5;
        } else if (layout.id === 'megastructure-04' && depth === 4) {
          const rMap4 = megaStoryRef.current.relaysUnlocked || {};
          const rCount4 = ['relay-04-1', 'relay-04-2', 'relay-04-3'].filter((k) => rMap4[k]).length;
          const targetLayer4 =
            rCount4 >= 3 ? '04-OPEN' : rCount4 === 2 ? '04-R2' : rCount4 === 1 ? '04-R1' : '04-R0';
          const syncGeo4 =
            targetLayer4 !== liveGeoRef.current.layerId && layout.megaLayers?.[targetLayer4]
              ? buildLiveGeoForLayer(layout, targetLayer4)
              : liveGeoRef.current;
          if (syncGeo4.grid[15]) syncGeo4.grid[15][3] = rMap4['relay-04-1'] ? 14 : 13;
          if (syncGeo4.grid[4]) syncGeo4.grid[4][16] = rMap4['relay-04-2'] ? 14 : 13;
          if (syncGeo4.grid[15]) syncGeo4.grid[15][28] = rMap4['relay-04-3'] ? 14 : 13;
          liveGeoRef.current = syncGeo4;
          simRef.current.shiftStates = syncGeo4.shiftStates;
          simRef.current.lastAutomapLayer = '';
          simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
        } else if (layout.id === 'megastructure-02' && depth === 2) {
          const st2 = megaStoryRef.current;
          const targetLayer2 = st2.relaysUnlocked['core-02']
            ? '02-ELEVATOR'
            : st2.gvUploaded && st2.hasMegaWeapon
              ? '02-ALARM'
              : null;
          if (targetLayer2 && layout.megaLayers?.[targetLayer2]) {
            const syncGeo = buildLiveGeoForLayer(layout, targetLayer2);
            liveGeoRef.current = syncGeo;
            simRef.current.shiftStates = syncGeo.shiftStates;
            simRef.current.lastAutomapLayer = '';
            simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
          }
        }
        const megaArrival =
          layout.id === 'mega-combat-test-range'
            ? 'DEV // COMBAT TEST RANGE — EQUIP ARC-LANCE AT LOCKER [13,24]'
            : layout.id === 'mega-nacht-test'
              ? getNachtMapConfig(layout.nachtMapId).arrivalWhisper
              : depth === 1
                ? 'SECTOR 01 // SPATIAL LOOP'
                : depth === 2
                  ? 'SECTOR 02 // UPLINK RELAY DECK'
                  : depth === 3
                    ? 'SECTOR 03 // ELEV -04.0 — RECURSION CONDUIT'
                    : depth === 4
                      ? 'SECTOR 04 // ELEV -05.0 — HELIX SHAFT'
                      : depth === 5
                        ? 'SECTOR 05 // QUARANTINE WARD — PORT 443 AIRLOCK'
                        : depth === 6
                          ? 'SECTOR 06 // COOLANT RESERVOIR — DATA TRENCH'
                          : depth === 7
                            ? 'SECTOR 07 // KUIPER RELAY ARRAY — ELEV -08.0'
                            : depth === 8
                              ? 'SECTOR 08 // LOOPBACK CHAMBER — ELEV -09.0'
                              : 'SECTOR 09 // INJECTION CORE — OUTBOUND OPTICAL SPIRE';
        showWhisper(megaArrival, 4800, 'CRITICAL');
      }
    } else {
      showWhisper(
        mode === 'POST_BOSS'
          ? 'The boss falls silent behind the iron doors. Ascend through the sanctum.'
          : 'Raise the lantern. Seek shrines, apparitions, and the far threshold.',
        5500
      );
    }

    return () => {
      for (const tid of sector00BootTimersRef.current) window.clearTimeout(tid);
      sector00BootTimersRef.current = [];
    };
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
      offeringEntity || activeShrine || activeTerminal || mapExpanded || showDepthSelector || showNachtDevPanel || showMapEditor || showGvConfrontation || showRangeMenu || nachtGameOver || isPaused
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
      mouseFireHeldRef.current = false;
      setStickKnob({ x: 0, y: 0, active: false });
      if (document.pointerLockElement === canvasRef.current) {
        suppressNextUnlockPauseRef.current = true;
        try {
          document.exitPointerLock?.();
        } catch {}
      }
    } else if (wasModalOpenRef.current) {
      wasModalOpenRef.current = false;
      resumePointerLock();
    }
  }, [offeringEntity, activeShrine, activeTerminal, mapExpanded, showDepthSelector, showNachtDevPanel, showMapEditor, showGvConfrontation, showRangeMenu, nachtGameOver, isPaused, resumePointerLock]);

  // Pointer lock state listener — also triggers pause menu on single ESC exit from pointer lock
  useEffect(() => {
    const onLockChange = () => {
      const locked = document.pointerLockElement === canvasRef.current;
      const wasLocked = wasPointerLockedRef.current;
      wasPointerLockedRef.current = locked;
      setIsPointerLocked(locked);
      if (wasLocked && !locked) {
        if (suppressNextUnlockPauseRef.current) {
          suppressNextUnlockPauseRef.current = false;
          return;
        }
        if (
          !modalPausedRef.current &&
          !stealthModeRef.current &&
          !isPausedRef.current &&
          !simRef.current.exited
        ) {
          lastUnlockPauseAtRef.current = performance.now();
          onRequestPauseRef.current?.();
        }
      }
    };
    document.addEventListener('pointerlockchange', onLockChange);
    return () => document.removeEventListener('pointerlockchange', onLockChange);
  }, []);

  const triggerSafeExit = useCallback(() => {
    if (simRef.current.exited) return;
    simRef.current.exited = true;
    leavingMegaRef.current = true;
    if (document.pointerLockElement === canvasRef.current) {
      suppressNextUnlockPauseRef.current = true;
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
      const clamped = Math.max(0, Math.min(9, Math.floor(depth)));
      for (const tid of transitionTimersRef.current) window.clearTimeout(tid);
      transitionTimersRef.current = [];
      for (const tid of sector00BootTimersRef.current) window.clearTimeout(tid);
      sector00BootTimersRef.current = [];
      setSector00Boot('NONE');
      simRef.current.exited = false;
      leavingMegaRef.current = false;
      setFloorTransition(null);
      setShowDepthSelector(false);
      setActiveTerminal(null);
      setNachtTestActive(false);
      setMapLabActive(false);

      // Seed story flags & relays earned prior to this depth while resetting current sector triggers
      const seedDepth = spawnKind === 'ASCENT' ? Math.min(9, clamped + 1) : clamped;
      const seededStory = seedMegaStoryForDepth(seedDepth, {
        preserveOptionalFrom: megaStoryRef.current,
      });
      megaStoryRef.current = seededStory;
      setMegaStory(seededStory);
      setGvInstallAnim(false);
      setSecurityAlarm(null);
      if (securityAlarmTimerRef.current) {
        window.clearTimeout(securityAlarmTimerRef.current);
        securityAlarmTimerRef.current = null;
      }
      screenShakeRef.current.timer = 0;
      resetUplinkGame();
      rangeArmedRef.current = false;
      setRangeArmed(false);
      adsHeldRef.current = false;
      adsBlendRef.current = 0;
      setIsAds(false);
      megaWeaponRef.current.equipped = seededStory.hasMegaWeapon;
      megaWeaponRef.current.equipAnim = seededStory.hasMegaWeapon ? 1 : 0;
      megaWeaponRef.current.ads = 0;
      megaWeaponRef.current.charge = ARC_LANCE_MAX_CHARGE;
      megaWeaponRef.current.overheated = false;
      megaWeaponRef.current.manualVent = false;
      megaWeaponRef.current.overheatTimer = 0;
      megaCombatRef.current.hp = 100;
      megaCombatRef.current.maxHp = 100;
      megaCombatRef.current.maxShield = 100;
      megaCombatRef.current.shield = 100;
      megaCombatRef.current.hpRegenDelay = 0;
      megaCombatRef.current.hpRegenerating = false;
      megaCombatRef.current.equipBoot = 0;
      megaCombatRef.current.hurtFlash = 0;
      megaCombatRef.current.hitmarker = 0;
      megaCombatRef.current.weaponGraceTimer = 0;
      nachtStatsOpenRef.current = false;
      setNachtStatsOpen(false);
      nachtMinimapHiddenRef.current = false;
      setNachtMinimapHidden(false);
      megaProjectilesRef.current = [];

      pendingSpawnRef.current = { kind: spawnKind };
      onMegaDepthChangeRef.current?.(clamped);
      try {
        ChiptuneAudio.playBulkheadClunk?.();
        ChiptuneAudio.playStructuralShift?.(0, 0.5);
      } catch {}
      setCombatRangeActive(false);
      if (clamped === megaDepth && !combatRangeActive && !nachtTestActive && !mapLabActive) {
        setSectorResetTick((v) => v + 1);
      } else {
        setMegaDepth(clamped);
      }
      showWhisper(
        seededStory.hasMegaWeapon
          ? `DEBUG [N] // SECTOR 0${clamped} (${spawnKind}) — SUIT, LANCE, GV & PRIOR FLAGS ACTIVE`
          : `DEBUG [N] // SECTOR 0${clamped} (${spawnKind}) — PRIOR FLAGS SEEDED (UNARMED)`,
        2600,
        'CRITICAL'
      );
    },
    [megaDepth, combatRangeActive, nachtTestActive, mapLabActive, resetUplinkGame, showWhisper]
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
      megaWeaponRef.current.charge = ARC_LANCE_MAX_CHARGE;
      megaWeaponRef.current.overheated = false;
      megaWeaponRef.current.manualVent = false;
      megaWeaponRef.current.overheatTimer = 0;
      megaCombatRef.current.hp = 100;
      megaCombatRef.current.maxHp = 100;
      megaCombatRef.current.maxShield = 100;
      megaCombatRef.current.shield = 100;
      megaCombatRef.current.hpRegenDelay = 0;
      megaCombatRef.current.hpRegenerating = false;
      megaCombatRef.current.equipBoot = 0;
      megaCombatRef.current.weaponGraceTimer = 0;
      try {
        ChiptuneAudio.playBulkheadClunk?.();
      } catch {}
      nachtGameOverRef.current = false;
      setNachtGameOver(null);
      nachtStatsOpenRef.current = false;
      setNachtStatsOpen(false);
      nachtMinimapHiddenRef.current = false;
      setNachtMinimapHidden(false);
      setNachtTestActive(false);
      setMapLabActive(false);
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
      setMapExpanded(false);
      nachtGameOverRef.current = false;
      setNachtGameOver(null);
      nachtStatsOpenRef.current = false;
      setNachtStatsOpen(false);
      nachtMinimapHiddenRef.current = false;
      setNachtMinimapHidden(false);
      setCombatRangeActive(false);
      pendingSpawnRef.current = { kind: 'START' };
      rangeArmedRef.current = true;
      setRangeArmed(true);
      adsHeldRef.current = false;
      adsBlendRef.current = 0;
      setIsAds(false);
      megaLoadoutRef.current = createInitialMegaLoadout();
      megaWeaponRef.current.equipped = true;
      megaWeaponRef.current.weaponId = 'PISTOL';
      megaWeaponRef.current.equipAnim = 1;
      megaWeaponRef.current.ads = 0;
      megaWeaponRef.current.maxCharge = NACHT_WEAPON_STATS.PISTOL.magSize;
      megaWeaponRef.current.charge = NACHT_WEAPON_STATS.PISTOL.magSize;
      megaWeaponRef.current.overheated = false;
      megaWeaponRef.current.manualVent = false;
      megaWeaponRef.current.overheatTimer = 0;
      megaWeaponRef.current.overheatDuration = NACHT_WEAPON_STATS.PISTOL.reloadSec;
      megaCombatRef.current.hp = 100;
      megaCombatRef.current.maxHp = 100;
      megaCombatRef.current.maxShield = 0;
      megaCombatRef.current.shield = 0;
      megaCombatRef.current.hpRegenDelay = 0;
      megaCombatRef.current.hpRegenerating = false;
      megaCombatRef.current.equipBoot = 0;
      megaCombatRef.current.weaponGraceTimer = 0;
      try {
        ChiptuneAudio.playBulkheadClunk?.();
        ChiptuneAudio.playNachtBunker?.(0.8);
      } catch {}
      setMapLabActive(false);
      if (nachtTestActive) setSectorResetTick((v) => v + 1);
      else setNachtTestActive(true);
      showWhisper(getNachtMapConfig(activeNachtMapId).arrivalWhisper, 2800, 'CRITICAL');
    },
    [nachtTestActive, activeNachtMapId, showWhisper]
  );

  const initialNachtBootedRef = useRef<boolean>(false);
  const nachtCoopRef = useRef<NachtCoopConfig | null>(nachtCoop);
  nachtCoopRef.current = nachtCoop;
  const coopChannelRef = useRef<RealtimeChannel | null>(null);
  const downedStateRef = useRef({
    downed: false,
    dead: false,
    bleedTimer: 0,
    reviveTargetId: null as string | null,
    reviveTargetName: null as string | null,
    reviveProgress: 0,
    prevWeaponId: null as MegaWeaponId | null,
  });
  const meleeStateRef = useRef({ cooldown: 0, slashFlash: 0 });
  const [stealthMode, setStealthMode] = useState<boolean>(false);
  const stealthModeRef = useRef<boolean>(false);
  stealthModeRef.current = stealthMode;
  const stealthAudioSavedRef = useRef<{ music: number; sfx: number } | null>(null);
  const stealthBotRef = useRef({ strafeDir: 1, strafeTimer: 0 });

  useEffect(() => {
    const prevTitle = document.title;
    const audioAny = ChiptuneAudio as any;
    if (stealthMode) {
      document.title = 'Jobs4Blue - Agent Dashboard';
      keysRef.current.clear();
      mouseFireHeldRef.current = false;
      adsHeldRef.current = false;
      setIsAds(false);
      if (document.pointerLockElement) {
        suppressNextUnlockPauseRef.current = true;
        try { document.exitPointerLock?.(); } catch {}
      }
      try {
        stealthAudioSavedRef.current = {
          music: typeof audioAny.musicVolume === 'number' ? audioAny.musicVolume : 0.3,
          sfx: typeof audioAny.sfxVolume === 'number' ? audioAny.sfxVolume : 0.5,
        };
        if (typeof audioAny.setMusicVolume === 'function') audioAny.setMusicVolume(0);
        else audioAny.musicVolume = 0;
        if (typeof audioAny.setSfxVolume === 'function') audioAny.setSfxVolume(0);
        else audioAny.sfxVolume = 0;
      } catch {}
    } else if (stealthAudioSavedRef.current) {
      const saved = stealthAudioSavedRef.current;
      stealthAudioSavedRef.current = null;
      try {
        if (typeof audioAny.setMusicVolume === 'function') audioAny.setMusicVolume(saved.music);
        else audioAny.musicVolume = saved.music;
        if (typeof audioAny.setSfxVolume === 'function') audioAny.setSfxVolume(saved.sfx);
        else audioAny.sfxVolume = saved.sfx;
      } catch {}
    }
    return () => {
      document.title = prevTitle;
      if (stealthAudioSavedRef.current) {
        const saved = stealthAudioSavedRef.current;
        stealthAudioSavedRef.current = null;
        try {
          if (typeof audioAny.setMusicVolume === 'function') audioAny.setMusicVolume(saved.music);
          else audioAny.musicVolume = saved.music;
          if (typeof audioAny.setSfxVolume === 'function') audioAny.setSfxVolume(saved.sfx);
          else audioAny.sfxVolume = saved.sfx;
        } catch {}
      }
    };
  }, [stealthMode]);

  useEffect(() => {
    const onStealthKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === '`' || e.key === '~' || e.code === 'Backquote') {
        e.preventDefault();
        e.stopPropagation();
        setStealthMode((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onStealthKey, true);
    return () => window.removeEventListener('keydown', onStealthKey, true);
  }, []);
  const grenadesRef = useRef({ count: 2, cooldown: 0 });
  const liveGrenadesRef = useRef<
    Array<{
      id: string;
      x: number;
      y: number;
      z: number;
      vx: number;
      vy: number;
      vz: number;
      fuse: number;
      sparkId: string;
      remote?: boolean;
    }>
  >([]);
  const reviveKeyHeldRef = useRef(false);
  const barrierHoldTimerRef = useRef(0);
  const [coopCombatHud, setCoopCombatHud] = useState({
    downed: false,
    dead: false,
    bleedTimer: 0,
    reviveTargetName: null as string | null,
    reviveProgress: 0,
    grenades: 2,
    meleeSlash: 0,
  });
  const coopHudLastPushRef = useRef(0);
  const performNachtMeleeRef = useRef<() => void>(() => {});
  const throwNachtGrenadeRef = useRef<() => void>(() => {});
  const gamepadStateRef = useRef({
    rtPrev: false,
    ltPrev: false,
    xPrev: false,
    yPrev: false,
    bPrev: false,
    r3Prev: false,
    rbPrev: false,
    l3Prev: false,
    startPrev: false,
    selectPrev: false,
    sprintLatch: false,
  });
  const gamepadActionsRef = useRef({
    interact: () => {},
    vent: () => {},
    switchWeapon: (_id: MegaWeaponId) => {},
    togglePause: () => {},
    toggleScoreboard: () => {},
  });
  const coopEnemyTargetsRef = useRef(new Map<string, { x: number; y: number }>());
  const sendCoopIntent = useCallback((intent: NachtCoopClientIntent) => {
    const ch = coopChannelRef.current;
    if (!ch) return;
    ch.send({ type: 'broadcast', event: 'CLIENT_INTENT', payload: intent });
  }, []);
  const sendCoopHostEvent = useCallback((ev: NachtCoopHostEvent) => {
    const ch = coopChannelRef.current;
    if (!ch) return;
    ch.send({ type: 'broadcast', event: 'HOST_EVENT', payload: ev });
  }, []);
  const remoteCoopPlayersRef = useRef<
    Map<
      string,
      FpsCoopPlayer & {
        tx: number;
        ty: number;
        tangle: number;
        dead?: boolean;
        lastSeen: number;
      }
    >
  >(new Map());

  useEffect(() => {
    const cfg = nachtCoop;
    if (!nachtTestActive || !cfg || cfg.mode !== 'COOP' || !supabase) {
      remoteCoopPlayersRef.current.clear();
      return;
    }

    const ch = supabase.channel(getNachtChannelName(cfg.roomCode) + ':game', {
      config: {
        presence: { key: cfg.playerId },
        broadcast: { self: false },
      },
    });
    coopChannelRef.current = ch;

    const channelMountedAt = performance.now();
    const everSeenInPresence = new Set<string>();

    ch.on('presence', { event: 'sync' }, () => {
      const pState = ch.presenceState<{ id: string }>();
      const activeIds = new Set<string>();
      for (const k of Object.keys(pState)) {
        const list = pState[k];
        if (list && list.length > 0 && list[0]?.id) {
          activeIds.add(list[0].id);
          everSeenInPresence.add(list[0].id);
        }
      }
      const nowMs = performance.now();
      if (nowMs - channelMountedAt < 5000) return;
      let someoneDisconnected = false;
      for (const [id, rp] of Array.from(remoteCoopPlayersRef.current.entries())) {
        if (!everSeenInPresence.has(id)) continue;
        if (!activeIds.has(id) && nowMs - rp.lastSeen > 3000) {
          remoteCoopPlayersRef.current.delete(id);
          someoneDisconnected = true;
        }
      }
      if (someoneDisconnected && !simRef.current.exited) {
        showWhisper('SQUADMATE DISCONNECTED // RETURNING TO MENU', 1800, 'CRITICAL');
        window.setTimeout(() => {
          if (!simRef.current.exited) triggerSafeExit();
        }, 650);
      }
    });

    ch.on('broadcast', { event: 'MATCH_RESTART' }, () => {
      downedStateRef.current.downed = false;
      downedStateRef.current.dead = false;
      downedStateRef.current.bleedTimer = 0;
      downedStateRef.current.reviveProgress = 0;
      downedStateRef.current.prevWeaponId = null;
      grenadesRef.current.count = 4;
      nachtGameOverRef.current = false;
      setNachtGameOver(null);
      combatRangeActionsRef.current.enterNacht(true);
    });

    ch.on('broadcast', { event: 'PLAYER_STATE' }, ({ payload }) => {
      const pkt = payload as NachtCoopPlayerStatePacket | undefined;
      if (!pkt || !pkt.id || pkt.id === cfg.playerId) return;
      const existing = remoteCoopPlayersRef.current.get(pkt.id);
      const nowMs = performance.now();
      if (!existing) {
        remoteCoopPlayersRef.current.set(pkt.id, {
          id: pkt.id,
          name: pkt.name || 'OPERATIVE',
          slot: pkt.slot ?? 1,
          color: pkt.color || NACHT_COOP_COLORS[pkt.slot ?? 1] || '#f59e0b',
          x: pkt.x,
          y: pkt.y,
          angle: pkt.angle,
          weaponId: (pkt.weaponId as MegaWeaponId) || 'PISTOL',
          hp: pkt.hp ?? 100,
          maxHp: pkt.maxHp ?? 100,
          firing: Boolean(pkt.firing),
          downed: Boolean(pkt.downed),
          dead: Boolean(pkt.dead),
          tx: pkt.x,
          ty: pkt.y,
          tangle: pkt.angle,
          lastSeen: nowMs,
        });
      } else {
        existing.name = pkt.name || existing.name;
        existing.slot = pkt.slot ?? existing.slot;
        existing.color = pkt.color || existing.color;
        existing.tx = pkt.x;
        existing.ty = pkt.y;
        existing.tangle = pkt.angle;
        existing.weaponId = (pkt.weaponId as MegaWeaponId) || existing.weaponId;
        existing.hp = pkt.hp ?? existing.hp;
        existing.maxHp = pkt.maxHp ?? existing.maxHp;
        existing.firing = Boolean(pkt.firing);
        existing.downed = Boolean(pkt.downed);
        existing.dead = Boolean(pkt.dead);
        existing.lastSeen = nowMs;
      }
    });

    ch.on('broadcast', { event: 'REVIVE_PLAYER' }, ({ payload }) => {
      const rp = payload as { targetId?: string; reviverName?: string } | undefined;
      if (!rp || rp.targetId !== cfg.playerId) return;
      const ds = downedStateRef.current;
      if (!ds.downed) return;
      ds.downed = false;
      ds.dead = false;
      ds.bleedTimer = 0;
      const c = megaCombatRef.current;
      c.hp = c.maxHp;
      c.hpRegenDelay = 0;
      c.hpRegenerating = false;
      c.hurtFlash = 0;
      try { ChiptuneAudio.playNachtPowerUp?.('MAX_AMMO'); } catch {}
      if (ds.prevWeaponId) {
        syncNachtWeaponToRef(nachtSessionRef.current, { equipAnimVal: 0.25 });
        ds.prevWeaponId = null;
      }
      showWhisper(`REVIVED BY ${rp.reviverName || 'SQUAD'}`, 2600, 'CRITICAL');
    });

    ch.on('broadcast', { event: 'CQC_FX' }, ({ payload }) => {
      const fx = payload as
        | { kind: 'MELEE'; x: number; y: number; angle: number }
        | { kind: 'FRAG_THROW'; x: number; y: number; vx: number; vy: number; vz: number }
        | undefined;
      if (!fx) return;
      if (fx.kind === 'MELEE') {
        for (let k = -1; k <= 1; k++) {
          const a = fx.angle + k * 0.28;
          megaProjectilesRef.current.push({
            id: `sp-rmel-${performance.now()}-${k}-${Math.random()}`,
            owner: 'SPARK',
            kind: 'HEADSHOT_SPARK',
            x: fx.x + Math.cos(a) * 0.72,
            y: fx.y + Math.sin(a) * 0.72,
            z: 0.56 + k * 0.08,
            vx: Math.cos(a) * 1.4,
            vy: Math.sin(a) * 1.4,
            vz: 0,
            life: 0.18,
          });
        }
        if (Math.hypot(fx.x - camRef.current.x, fx.y - camRef.current.y) < 10) {
          try { ChiptuneAudio.playWeaponEquip?.(); } catch {}
        }
      } else if (fx.kind === 'FRAG_THROW') {
        const gid = `rfrag-${performance.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const sparkId = `sp-${gid}`;
        liveGrenadesRef.current.push({
          id: gid,
          x: fx.x,
          y: fx.y,
          z: 0.56,
          vx: fx.vx,
          vy: fx.vy,
          vz: fx.vz,
          fuse: 2.2,
          sparkId,
          remote: true,
        });
        megaProjectilesRef.current.push({
          id: sparkId,
          owner: 'SPARK',
          kind: 'HEADSHOT_SPARK',
          x: fx.x,
          y: fx.y,
          z: 0.56,
          vx: 0,
          vy: 0,
          vz: 0,
          life: 2.4,
        });
      }
    });

    if (!cfg.isHost) {
      ch.on('broadcast', { event: 'WORLD_SNAP' }, ({ payload }) => {
        const snap = payload as NachtCoopWorldSnap | undefined;
        if (!snap) return;
        const res = applyNachtCoopWorldSnap(
          nachtSessionRef.current,
          snap,
          liveGeoRef.current,
          megaEnemiesRef.current,
          coopEnemyTargetsRef.current
        );
        if (res.dirtyAutomap) simRef.current.lastAutomapLayer = '';
        if (res.dirtyPrompt) simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
        if (res.radioChanged) {
          try {
            ChiptuneAudio.playNachtRadioToggle?.(snap.radioOn);
            if (snap.radioOn) ChiptuneAudio.playNachtRadio?.(0.9);
            else ChiptuneAudio.playNachtBunker?.(1.1);
          } catch {}
        }
      });

      ch.on('broadcast', { event: 'HOST_EVENT' }, ({ payload }) => {
        const ev = payload as NachtCoopHostEvent | undefined;
        if (!ev) return;
        const ns = nachtSessionRef.current;
        if (ev.type === 'ROUND_START') {
          try { ChiptuneAudio.playNachtRoundStart?.(ev.round, ev.isHoundWave); } catch {}
          // Client round-start grenade refill + respawn
          grenadesRef.current.count = Math.min(4, grenadesRef.current.count + 2);
          if (downedStateRef.current.dead) {
            downedStateRef.current.dead = false;
            downedStateRef.current.downed = false;
            downedStateRef.current.bleedTimer = 0;
            megaCombatRef.current.hp = megaCombatRef.current.maxHp;
            camRef.current.x = layoutRef.current.start.x + 0.5;
            camRef.current.y = layoutRef.current.start.y + 0.5;
            camRef.current.eyeZ = 0.5;
            showWhisper('REDEPLOYED // NEW ROUND', 2400, 'CRITICAL');
          }
        } else if (ev.type === 'ROUND_END') {
          try { ChiptuneAudio.playNachtRoundEnd?.(); } catch {}
        } else if (ev.type === 'DOOR_OPENED') {
          try { ChiptuneAudio.playBulkheadUnseal?.(); } catch {}
          showWhisper(`${ev.byName || 'SQUAD'} UNSEALED // ${ev.label}`, 2200, 'CRITICAL');
        } else if (ev.type === 'POWER_UP') {
          try { ChiptuneAudio.playNachtPowerUp?.(ev.kind as any); } catch {}
          if (ev.kind === 'MAX_AMMO') {
            for (const wid of ns.weapons) {
              refillNachtWeaponAmmo(ns, wid);
            }
            syncNachtWeaponToRef(ns, { preserveAim: true });
            showWhisper('MAX AMMO // SQUAD RESUPPLIED', 2000, 'CRITICAL');
          } else if (ev.kind === 'NUKE') {
            ns.nukeFlashTimer = 0.85;
            try { ChiptuneAudio.playNachtNuke?.(); } catch {}
            showWhisper('NUKE DETONATED // SECTOR CLEARED', 2200, 'CRITICAL');
          } else if (ev.kind === 'CARPENTER') {
            simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
            showWhisper('CARPENTER // ALL BARRIERS RESTORED', 2000, 'CRITICAL');
          } else if (ev.kind === 'DOUBLE_POINTS') {
            showWhisper('DOUBLE POINTS // 2X ACTIVE', 2000, 'CRITICAL');
          } else if (ev.kind === 'INSTA_KILL') {
            showWhisper('INSTA-KILL // LETHAL ROUNDS ACTIVE', 2000, 'CRITICAL');
          }
        } else if (ev.type === 'PLAYER_HIT' && ev.targetId === cfg.playerId) {
          const c = megaCombatRef.current;
          c.hp = Math.max(0, c.hp - ev.damage);
          c.hpRegenDelay = 4.2;
          c.hpRegenerating = false;
          c.hurtFlash = Math.min(1, c.hurtFlash + 0.72);
          c.hurtDirAngle = Math.atan2(ev.fromY - camRef.current.y, ev.fromX - camRef.current.x);
          c.hurtDirTimer = 0.85;
          try { ChiptuneAudio.playPlayerHurt?.(); } catch {}
        }
      });
    } else {
      ch.on('broadcast', { event: 'CLIENT_INTENT' }, ({ payload }) => {
        const intent = payload as NachtCoopClientIntent | undefined;
        if (!intent) return;
        const ns = nachtSessionRef.current;
        if (intent.type === 'HIT_ENEMY') {
          const en = megaEnemiesRef.current.find((e) => e.id === intent.enemyId);
          if (!en || en.state === 'DEAD') return;
          const dmg = ns.instaKillTimer > 0 ? en.hp + 999 : intent.damage;
          en.hp = Math.max(0, en.hp - dmg);
          en.hurtFlash = 1.0;
          en.flinch = Math.min(1, (en.flinch ?? 0) + 0.65);
          if (en.hp <= 0) {
            en.state = 'DEAD';
            en.deathTimer = 4.5;
            en.headshotKilled = Boolean(intent.headshot);
          }
        } else if (intent.type === 'REPAIR_BARRIER') {
          const prevPts = ns.points;
          const prevTot = ns.totalPointsEarned;
          const prevRep = ns.repairPointsThisRound;
          if (repairNachtBarrier(ns, intent.barrierIdx, liveGeoRef.current, megaEnemiesRef.current)) {
            ns.points = prevPts;
            ns.totalPointsEarned = prevTot;
            ns.repairPointsThisRound = prevRep;
            simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
            try { ChiptuneAudio.playBulkheadClunk?.(); } catch {}
          }
        } else if (intent.type === 'BUY_DOOR') {
          const door = ns.doors.find((d) => d.id === intent.doorId);
          if (!door || door.unlocked) return;
          const res = unlockNachtDoor(ns, intent.doorId, liveGeoRef.current, megaEnemiesRef.current);
          if (res.door) {
            if (res.spawnedEnemies.length > 0) {
              megaEnemiesRef.current = [...megaEnemiesRef.current, ...res.spawnedEnemies];
              Object.assign(megaEnemyAiRef.current, createMegaEnemyAiMap(res.spawnedEnemies));
            }
            simRef.current.lastAutomapLayer = '';
            simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
            try { ChiptuneAudio.playBulkheadUnseal?.(); } catch {}
            showWhisper(`${intent.senderName} UNSEALED // ${res.door.label}`, 2200, 'CRITICAL');
            ch.send({
              type: 'broadcast',
              event: 'HOST_EVENT',
              payload: {
                type: 'DOOR_OPENED',
                doorId: res.door.id,
                label: res.door.label,
                byName: intent.senderName,
              } satisfies NachtCoopHostEvent,
            });
          }
        } else if (intent.type === 'ROLL_BOX') {
          if (ns.mysteryBox.phase === 'IDLE') {
            const prevPts = ns.points;
            ns.points = Math.max(ns.points, NACHT_MYSTERY_BOX_COST);
            const roll = startNachtMysteryBox(ns);
            ns.points = prevPts;
            if (roll.ok) {
              simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
              try { ChiptuneAudio.playMysteryBoxJingle?.(); } catch {}
              showWhisper(`${intent.senderName} // MYSTERY BOX ROLLING`, 2200, 'CRITICAL');
            }
          }
        } else if (intent.type === 'CLAIM_BOX') {
          if (ns.mysteryBox.phase === 'READY') {
            ns.mysteryBox.phase = 'IDLE';
            ns.mysteryBox.timer = 0;
            ns.mysteryBox.displayWeapon = null;
            ns.mysteryBox.resultWeapon = null;
            simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
          }
        } else if (intent.type === 'TOGGLE_RADIO') {
          const on = toggleNachtRadio(ns);
          simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
          try {
            ChiptuneAudio.playNachtRadioToggle?.(on);
            if (on) ChiptuneAudio.playNachtRadio?.(0.9);
            else ChiptuneAudio.playNachtBunker?.(1.1);
          } catch {}
        } else if (intent.type === 'PICKUP_DROP') {
          const idx = ns.drops.findIndex((d) => d.id === intent.dropId);
          if (idx < 0) return;
          const dr = ns.drops[idx];
          ns.drops.splice(idx, 1);
          if (dr.kind === 'MAX_AMMO') {
            for (const wid of ns.weapons) refillNachtWeaponAmmo(ns, wid);
            syncNachtWeaponToRef(ns, { preserveAim: true });
          } else if (dr.kind === 'DOUBLE_POINTS') {
            ns.doublePointsTimer = 30;
          } else if (dr.kind === 'INSTA_KILL') {
            ns.instaKillTimer = 30;
          } else if (dr.kind === 'NUKE') {
            ns.nukeFlashTimer = 0.85;
            for (const en of megaEnemiesRef.current) {
              if (en.state !== 'DEAD') {
                en.hp = 0;
                en.state = 'DEAD';
              }
            }
          } else if (dr.kind === 'CARPENTER') {
            for (const b of ns.barriers) b.planks = b.maxPlanks;
            simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
          }
          try { ChiptuneAudio.playNachtPowerUp?.(dr.kind); } catch {}
          ch.send({
            type: 'broadcast',
            event: 'HOST_EVENT',
            payload: { type: 'POWER_UP', kind: dr.kind, byName: intent.senderName } satisfies NachtCoopHostEvent,
          });
        }
      });
    }

    let subscribed = false;
    ch.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        subscribed = true;
        await ch.track({
          id: cfg.playerId,
          name: cfg.playerName,
          slot: cfg.slot,
          color: NACHT_COOP_COLORS[cfg.slot] || '#38bdf8',
          isHost: cfg.isHost,
        });
      }
    });

    const txInterval = window.setInterval(() => {
      if (!subscribed) return;
      const pkt: NachtCoopPlayerStatePacket = {
        id: cfg.playerId,
        name: stealthModeRef.current ? `${cfg.playerName} [AUTO]` : cfg.playerName,
        slot: cfg.slot,
        color: stealthModeRef.current ? '#f59e0b' : (NACHT_COOP_COLORS[cfg.slot] || '#38bdf8'),
        x: camRef.current.x,
        y: camRef.current.y,
        angle: camRef.current.angle,
        weaponId: megaWeaponRef.current.weaponId ?? 'PISTOL',
        hp: Math.round(megaCombatRef.current.hp),
        maxHp: Math.round(megaCombatRef.current.maxHp),
        firing: megaWeaponRef.current.fireFlash > 0.01,
        downed: nachtGameOverRef.current || downedStateRef.current.downed || downedStateRef.current.dead,
        dead: downedStateRef.current.dead,
      };
      ch.send({ type: 'broadcast', event: 'PLAYER_STATE', payload: pkt });
      if (cfg.isHost) {
        ch.send({
          type: 'broadcast',
          event: 'WORLD_SNAP',
          payload: buildNachtCoopWorldSnap(nachtSessionRef.current, megaEnemiesRef.current),
        });
      }
    }, 50);

    return () => {
      window.clearInterval(txInterval);
      subscribed = false;
      coopChannelRef.current = null;
      remoteCoopPlayersRef.current.clear();
      try {
        supabase?.removeChannel(ch);
      } catch {}
    };
  }, [nachtTestActive, nachtCoop]);
  useEffect(() => {
    const wantInitialNacht =
      mode === 'SANDBOX' &&
      (Boolean(initialNacht) ||
        Boolean(nachtCoop) ||
        (layout.megastructure && !combatRangeActive && !nachtCoop && Boolean(megaStoryRef.current.thirdEndingNachtLocked)));
    if (!initialNachtBootedRef.current && wantInitialNacht) {
      initialNachtBootedRef.current = true;
      if (nachtTestActive) {
        try {
          ChiptuneAudio.playBulkheadClunk?.();
          ChiptuneAudio.playNachtBunker?.(0.8);
        } catch {}
      } else {
        enterNachtTest(true);
      }
    }
  }, [mode, initialNacht, nachtCoop, layout.megastructure, combatRangeActive, nachtTestActive, enterNachtTest]);

  const enterMapLab = useCallback(() => {
    for (const tid of transitionTimersRef.current) window.clearTimeout(tid);
    transitionTimersRef.current = [];
    simRef.current.exited = false;
    setFloorTransition(null);
    setShowDepthSelector(false);
    nachtGameOverRef.current = false;
    setNachtGameOver(null);
    nachtStatsOpenRef.current = false;
    setNachtStatsOpen(false);
    nachtMinimapHiddenRef.current = false;
    setNachtMinimapHidden(false);
    megaCombatRef.current.hp = 100;
    megaCombatRef.current.maxHp = 100;
    megaCombatRef.current.maxShield = 100;
    megaCombatRef.current.shield = 100;
    setCombatRangeActive(false);
    setNachtTestActive(false);
    pendingSpawnRef.current = { kind: 'START' };
    try { ChiptuneAudio.playBulkheadClunk?.(); } catch {}
    if (mapLabActive) setSectorResetTick((v) => v + 1);
    else setMapLabActive(true);
    showWhisper('DEV // MAP LAB — N:ELEV  W:SHIFT  E:PORTAL  SW:LAYERS  S:TILES', 3200, 'CRITICAL');
  }, [mapLabActive, showWhisper]);

  const resetFullCampaignInGame = useCallback(() => {
    for (const tid of transitionTimersRef.current) window.clearTimeout(tid);
    transitionTimersRef.current = [];
    for (const tid of sector00BootTimersRef.current) window.clearTimeout(tid);
    sector00BootTimersRef.current = [];
    if (securityAlarmTimerRef.current) {
      window.clearTimeout(securityAlarmTimerRef.current);
      securityAlarmTimerRef.current = null;
    }
    if (gvCommTimerRef.current) {
      window.clearTimeout(gvCommTimerRef.current);
      gvCommTimerRef.current = null;
    }
    simRef.current.exited = false;
    leavingMegaRef.current = false;

    const fresh = resetFullMegastructureCampaign({ keepLockAtSector00: true });
    megaStoryRef.current = fresh;
    setMegaStory(fresh);

    setFloorTransition(null);
    setShowDepthSelector(false);
    setActiveTerminal(null);
    setGvInstallAnim(false);
    setSecurityAlarm(null);
    setGvCommLine('');
    setSector00Boot('NONE');
    screenShakeRef.current.timer = 0;
    resetUplinkGame();

    rangeArmedRef.current = false;
    setRangeArmed(false);
    adsHeldRef.current = false;
    adsBlendRef.current = 0;
    setIsAds(false);
    megaWeaponRef.current.equipped = false;
    megaWeaponRef.current.equipAnim = 0;
    megaWeaponRef.current.ads = 0;
    megaWeaponRef.current.charge = ARC_LANCE_MAX_CHARGE;
    megaWeaponRef.current.overheated = false;
    megaWeaponRef.current.manualVent = false;
    megaWeaponRef.current.overheatTimer = 0;
    megaCombatRef.current.hp = 100;
    megaCombatRef.current.maxHp = 100;
    megaCombatRef.current.maxShield = 100;
    megaCombatRef.current.shield = 100;
    nachtStatsOpenRef.current = false;
    setNachtStatsOpen(false);
    nachtMinimapHiddenRef.current = false;
    setNachtMinimapHidden(false);
    megaCombatRef.current.hpRegenDelay = 0;
    megaCombatRef.current.hpRegenerating = false;
    megaCombatRef.current.equipBoot = 0;
    megaCombatRef.current.hurtFlash = 0;
    megaCombatRef.current.hitmarker = 0;
    megaCombatRef.current.weaponGraceTimer = 0;
    megaProjectilesRef.current = [];
    megaEnemiesRef.current = [];
    megaEnemyAiRef.current = {};
    medStationUsesRef.current = {};
    s01StraightRepeatRef.current = 0;

    pendingSpawnRef.current = { kind: 'START' };
    onMegaDepthChangeRef.current?.(0);
    try {
      ChiptuneAudio.playBulkheadClunk?.();
      ChiptuneAudio.playStructuralShift?.(0, 0.72);
    } catch {}

    setCombatRangeActive(false);
    setNachtTestActive(false);
    setMapLabActive(false);
    if (megaDepth === 0 && !combatRangeActive && !nachtTestActive && !mapLabActive) {
      setSectorResetTick((v) => v + 1);
    } else {
      setMegaDepth(0);
    }
    showWhisper('CAMPAIGN RESET // ALL STORY FLAGS & TRIGGERS CLEARED — SECTOR 00', 2800, 'CRITICAL');
  }, [megaDepth, combatRangeActive, nachtTestActive, mapLabActive, resetUplinkGame, showWhisper]);

  const toggleS06TraceAction = useCallback(() => {
    const next = toggleS06BreachDecodeState();
    megaStoryRef.current = next;
    setMegaStory(next);
    if (
      layoutRef.current.id === 'megastructure-08' &&
      liveGeoRef.current.layerId === '08-B' &&
      liveGeoRef.current.grid[38]
    ) {
      liveGeoRef.current.grid[38][5] = next.s06BreachLogDecoded ? 6 : 12;
    }
    if (layoutRef.current.id === 'megastructure-09') {
      if (liveGeoRef.current.grid[21]) {
        liveGeoRef.current.grid[21][8] = next.s06BreachLogDecoded ? 13 : 12;
        liveGeoRef.current.grid[21][36] = next.s06BreachLogDecoded ? 10 : 12;
      }
      for (const e of megaEnemiesRef.current) {
        if (e.kind === 'FIREWALL_CORE') {
          e.invulnerable = !next.s06BreachLogDecoded;
        }
      }
    }
    simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
    try {
      ChiptuneAudio.playTerminalBeep?.(next.s06BreachLogDecoded ? 'confirm' : 'close');
    } catch {}
    showWhisper(
      `DEBUG // S06 BREACH TRACE ${next.s06BreachLogDecoded ? 'DECODED (4/4)' : 'CLEARED'}`,
      2200,
      'CRITICAL'
    );
  }, [showWhisper]);

  const resetMegaStoryAction = useCallback(
    (scope: 'RELAYS' | 'WEAPON' | 'FULL' | 'CAMPAIGN' = 'FULL') => {
      if (scope === 'CAMPAIGN') {
        resetFullCampaignInGame();
        return;
      }
      if (scope === 'RELAYS') {
        const next = clearMegaRelaysState();
        megaStoryRef.current = next;
        setMegaStory(next);
        showWhisper('DEBUG // SECTOR 03 INTERLOCK RELAYS RESET', 2200, 'CRITICAL');
        return;
      }
      if (scope === 'WEAPON') {
        const next = writeMegaStoryState({ hasMegaWeapon: true, gvUploaded: true });
        megaStoryRef.current = next;
        setMegaStory(next);
        rangeArmedRef.current = true;
        setRangeArmed(true);
        megaWeaponRef.current.equipped = true;
        megaWeaponRef.current.equipAnim = 1;
        megaWeaponRef.current.charge = ARC_LANCE_MAX_CHARGE;
        megaWeaponRef.current.overheated = false;
        megaWeaponRef.current.manualVent = false;
        megaWeaponRef.current.overheatTimer = 0;
        megaCombatRef.current.hp = 100;
        megaCombatRef.current.shield = 100;
        megaCombatRef.current.weaponGraceTimer = 0;
        try {
          ChiptuneAudio.playWeaponEquip?.();
        } catch {}
        showWhisper('DEBUG // SUIT, ARC-LANCE & GV UPLINK ACTIVE', 2200, 'CRITICAL');
        return;
      }
      const next = resetMegaStoryState();
      megaStoryRef.current = next;
      setMegaStory(next);
      setGvInstallAnim(false);
      rangeArmedRef.current = false;
      setRangeArmed(false);
      megaWeaponRef.current.equipped = false;
      megaWeaponRef.current.equipAnim = 0;
      megaWeaponRef.current.charge = ARC_LANCE_MAX_CHARGE;
      megaWeaponRef.current.overheated = false;
      megaWeaponRef.current.manualVent = false;
      megaWeaponRef.current.overheatTimer = 0;
      megaCombatRef.current.hp = 100;
      megaCombatRef.current.shield = 100;
      megaCombatRef.current.weaponGraceTimer = 0;
      megaProjectilesRef.current = [];
      showWhisper('DEBUG // FULL MEGASTRUCTURE STORY RESET', 2400, 'CRITICAL');
    },
    [resetFullCampaignInGame, showWhisper]
  );

  const triggerBulkheadOrExit = useCallback(
    (bh?: MegaBulkhead) => {
      if (simRef.current.exited) return;

      if (bh?.id === 'zealot-mega-breach') {
        simRef.current.exited = true;
        for (const tid of transitionTimersRef.current) window.clearTimeout(tid);
        transitionTimersRef.current = [];
        if (document.pointerLockElement === canvasRef.current) {
          suppressNextUnlockPauseRef.current = true;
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

      if (bh?.id === 'bh-09b') {
        if (!megaStoryRef.current.megaEnding) {
          try { ChiptuneAudio.playBulkheadClunk?.(); } catch {}
          showWhisper('EXTRACTION SEALED // RESOLVE CORE PROTOCOL AT THE SPIRE OR WINGS', 3400, 'CRITICAL');
          return;
        }
        if (!s09ConfirmExtractRef.current) {
          try { ChiptuneAudio.playBulkheadClunk?.(); } catch {}
          setShowGvConfrontation(true);
          return;
        }
        s09ConfirmExtractRef.current = false;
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
        showWhisper('INTERLOCK SEALED // COMPLETE GV UPLINK AT CENTRAL DAIS', 3600, 'CRITICAL');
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
            bh.id === 'bh-06b'
              ? 'BULKHEAD 06-B SEALED // TRIP NE AUXILIARY BREAKER TO KILL COLD-STORAGE LOCKDOWN'
              : `INTERLOCK SEALED // RELAYS LOCKED (${done}/${bh.requiredRelays.length}) -- TRIP MANUAL OVERRIDES`,
            3400,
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
        leavingMegaRef.current = true;
        const exitLabel = bh?.label || 'CONTAINMENT BULKHEAD // SEAL DISENGAGED';
        if (stalkerEnabledRef.current && stalkerRef.current) {
          stalkerRef.current.blackoutAlpha = Math.max(stalkerRef.current.blackoutAlpha, 0.35);
        }
        if (document.pointerLockElement === canvasRef.current) {
          suppressNextUnlockPauseRef.current = true;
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
      if (!combatRangeActive && !nachtTestActive && !mapLabActive) {
        onMegaDepthChangeRef.current?.(targetDepth);
      }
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
    [layout.megastructure, megaDepth, combatRangeActive, nachtTestActive, mapLabActive, onExit, showWhisper, triggerSafeExit]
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

  useEffect(() => {
    if (layout.id !== 'megastructure-06') return;
    const alreadyBroken = Boolean(megaStoryRef.current.relaysUnlocked?.['aux-breaker-06']);
    s06AmberRef.current = alreadyBroken;
    setS06AmberFlood(alreadyBroken);
    if (alreadyBroken && liveGeoRef.current.layerId !== '06-AMBER' && layout.megaLayers?.['06-AMBER']) {
      const ambGeo = buildLiveGeoForLayer(layout, '06-AMBER');
      liveGeoRef.current = ambGeo;
      simRef.current.shiftStates = ambGeo.shiftStates;
      simRef.current.lastAutomapLayer = '';
    }
    if (!alreadyBroken) {
      triggerSecurityEvent(
        'RED',
        'GV UPLINK INTERRUPTED',
        'NO CONNECTION // COLD-STORAGE FARADAY TRENCH',
        7,
        0.5
      );
      showWhisper('GV Uplink Interrupted. No Connection.', 5200, 'CRITICAL');
    }
  }, [layout, sectorResetTick, triggerSecurityEvent, showWhisper]);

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
      // Barriers are reinforced by holding [E] (handled in the 60 FPS loop)
      return;
    } else if (tgt.kind === 'NACHT_DOOR') {
      const ns = nachtSessionRef.current;
      const door = ns.doors.find((d) => d.id === tgt.doorId);
      if (!door || door.unlocked) return;
      if (!spendNachtPoints(ns, door.cost, door.label)) {
        try { ChiptuneAudio.playNachtDenied?.(); } catch {}
        showWhisper(`INSUFFICIENT POINTS // NEED ${door.cost} PTS`, 1500, 'CRITICAL');
        return;
      }
      const res = unlockNachtDoor(ns, tgt.doorId, liveGeoRef.current, megaEnemiesRef.current);
      if (res.door) {
        if (res.spawnedEnemies.length > 0) {
          megaEnemiesRef.current = [...megaEnemiesRef.current, ...res.spawnedEnemies];
          Object.assign(megaEnemyAiRef.current, createMegaEnemyAiMap(res.spawnedEnemies));
        }
        simRef.current.lastAutomapLayer = '';
        simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
        try {
          ChiptuneAudio.playNachtPurchase?.();
          ChiptuneAudio.playBulkheadUnseal?.();
        } catch {}
        const spentDoorPts = ns.freePurchases ? 0 : door.cost;
        showWhisper(`UNSEALED // ${res.door.label} (-${spentDoorPts} PTS)`, 2200, 'CRITICAL');
        const cCfgD = nachtCoopRef.current;
        if (cCfgD && cCfgD.mode === 'COOP') {
          if (!cCfgD.isHost) {
            sendCoopIntent({ type: 'BUY_DOOR', doorId: tgt.doorId, senderId: cCfgD.playerId, senderName: cCfgD.playerName });
          } else {
            sendCoopHostEvent({ type: 'DOOR_OPENED', doorId: res.door.id, label: res.door.label, byName: cCfgD.playerName });
          }
        }
      }
      return;
    } else if (tgt.kind === 'NACHT_WALLBUY') {
      const ns = nachtSessionRef.current;
      const wb = tgt.wallBuy;
      const curId = (megaWeaponRef.current.weaponId ?? ns.weapons[ns.activeWeaponSlot] ?? 'PISTOL') as MegaWeaponId;
      if (ns.ammo[curId]) {
        ns.ammo[curId]!.mag = Math.max(0, megaWeaponRef.current.charge);
      }
      const owned = ns.weapons.includes(wb.weaponKey);
      if (owned) {
        const isPap = Boolean(ns.upgradedWeapons[wb.weaponKey]);
        const effStats = getNachtWeaponEffectiveStats(ns, wb.weaponKey);
        const effAmmoCost = isPap ? Math.max(1500, wb.ammoCost * 2) : wb.ammoCost;
        const dispLabel = isPap ? getNachtWeaponDisplayName(ns, wb.weaponKey) : wb.label;
        const curAmmo = ns.ammo[wb.weaponKey];
        const isFull = curAmmo ? curAmmo.mag >= effStats.magSize && curAmmo.reserve >= effStats.maxReserve : false;
        if (isFull) {
          try { ChiptuneAudio.playNachtDenied?.(); } catch {}
          showWhisper(`${dispLabel} // AMMO ALREADY FULL`, 1200, 'DEFAULT');
          return;
        }
        if (!spendNachtPoints(ns, effAmmoCost, 'AMMO')) {
          try { ChiptuneAudio.playNachtDenied?.(); } catch {}
          showWhisper(`INSUFFICIENT POINTS // NEED ${effAmmoCost} PTS`, 1500, 'CRITICAL');
          return;
        }
        refillNachtWeaponAmmo(ns, wb.weaponKey);
        if (curId === wb.weaponKey) {
          syncNachtWeaponToRef(ns, { preserveAim: true });
        }
        simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
        try { ChiptuneAudio.playNachtPurchase?.(); } catch {}
        const spentAmmoPts = ns.freePurchases ? 0 : effAmmoCost;
        showWhisper(`AMMO RESUPPLIED // ${dispLabel} (-${spentAmmoPts} PTS)`, 1800, 'DEFAULT');
        return;
      }
      if (!spendNachtPoints(ns, wb.cost, wb.label)) {
        try { ChiptuneAudio.playNachtDenied?.(); } catch {}
        showWhisper(`INSUFFICIENT POINTS // NEED ${wb.cost} PTS`, 1500, 'CRITICAL');
        return;
      }
      grantNachtWeapon(ns, wb.weaponKey);
      rangeArmedRef.current = true;
      setRangeArmed(true);
      syncNachtWeaponToRef(ns, { equipAnimVal: 0.28 });
      adsBlendRef.current = 0;
      setIsAds(false);
      simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
      try {
        ChiptuneAudio.playNachtPurchase?.();
        ChiptuneAudio.playWeaponEquip?.();
      } catch {}
      const spentBuyPts = ns.freePurchases ? 0 : wb.cost;
      showWhisper(`PURCHASED // ${wb.label} (-${spentBuyPts} PTS)`, 2200, 'DEFAULT');
      return;
    } else if (tgt.kind === 'NACHT_BOX') {
      const ns = nachtSessionRef.current;
      if (ns.mysteryBox.phase === 'IDLE') {
        const roll = startNachtMysteryBox(ns);
        if (!roll.ok) {
          if (roll.reason === 'INSUFFICIENT_POINTS') {
            try { ChiptuneAudio.playNachtDenied?.(); } catch {}
            showWhisper(`INSUFFICIENT POINTS // NEED ${NACHT_MYSTERY_BOX_COST} PTS`, 1500, 'CRITICAL');
          }
          return;
        }
        simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
        try {
          ChiptuneAudio.playNachtPurchase?.();
          ChiptuneAudio.playMysteryBoxJingle?.();
        } catch {}
        const spentBoxPts = ns.freePurchases ? 0 : NACHT_MYSTERY_BOX_COST;
        showWhisper(`MYSTERY BOX // ROLLING (-${spentBoxPts} PTS)`, 2600, 'CRITICAL');
        const cCfgBox = nachtCoopRef.current;
        if (cCfgBox && cCfgBox.mode === 'COOP' && !cCfgBox.isHost) {
          sendCoopIntent({ type: 'ROLL_BOX', senderId: cCfgBox.playerId, senderName: cCfgBox.playerName });
        }
        return;
      }
      if (ns.mysteryBox.phase === 'READY') {
        const curId = (megaWeaponRef.current.weaponId ?? ns.weapons[ns.activeWeaponSlot] ?? 'PISTOL') as MegaWeaponId;
        if (ns.ammo[curId]) {
          ns.ammo[curId]!.mag = Math.max(0, megaWeaponRef.current.charge);
        }
        const claimed = claimNachtMysteryBox(ns);
        if (claimed.ok && claimed.weaponId) {
          rangeArmedRef.current = true;
          setRangeArmed(true);
          syncNachtWeaponToRef(ns, { equipAnimVal: 0.28 });
          adsBlendRef.current = 0;
          setIsAds(false);
          simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
          try { ChiptuneAudio.playWeaponEquip?.(); } catch {}
          const def = WEAPON_DEFS[claimed.weaponId];
          const isWonder = Boolean(NACHT_WEAPON_STATS[claimed.weaponId].isWonder);
          showWhisper(`MYSTERY BOX // EQUIPPED ${def.equipLabel}`, 2600, isWonder ? 'CRITICAL' : 'DEFAULT');
          const cCfgClaim = nachtCoopRef.current;
          if (cCfgClaim && cCfgClaim.mode === 'COOP' && !cCfgClaim.isHost) {
            sendCoopIntent({ type: 'CLAIM_BOX', senderId: cCfgClaim.playerId });
          }
        }
      }
      return;
    } else if (tgt.kind === 'NACHT_PERK') {
      const ns = nachtSessionRef.current;
      const pk = tgt.perk;
      const res = buyNachtPerk(ns, pk.id);
      if (!res.ok) {
        try { ChiptuneAudio.playNachtDenied?.(); } catch {}
        if (res.reason === 'OWNED') {
          showWhisper(`${pk.name} // MODULE ALREADY INSTALLED`, 1400, 'DEFAULT');
        } else {
          showWhisper(`INSUFFICIENT POINTS // NEED ${pk.cost} PTS`, 1500, 'CRITICAL');
        }
        return;
      }
      if (pk.id === 'VITAL_CORE') {
        megaCombatRef.current.maxHp = 200;
        megaCombatRef.current.hp = 200;
        megaCombatRef.current.hpRegenDelay = 0;
        megaCombatRef.current.hpRegenerating = false;
      } else if (pk.id === 'SERVO_LOADER' || pk.id === 'OVERDRIVE_AMP') {
        syncNachtWeaponToRef(ns, { preserveAim: true });
      }
      simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
      try {
        ChiptuneAudio.playNachtPurchase?.();
        ChiptuneAudio.playNachtPerkJingle?.(pk.id);
      } catch {}
      const spentPerkPts = ns.freePurchases ? 0 : pk.cost;
      showWhisper(`${pk.name} // ${pk.subtitle} (-${spentPerkPts} PTS)`, 2600, 'CRITICAL');
      return;
    } else if (tgt.kind === 'NACHT_PAP') {
      const ns = nachtSessionRef.current;
      if (ns.packAPunch.phase === 'IDLE') {
        const activeWid = (megaWeaponRef.current.weaponId ?? ns.weapons[ns.activeWeaponSlot] ?? 'PISTOL') as MegaWeaponId;
        if (ns.ammo[activeWid]) {
          ns.ammo[activeWid]!.mag = Math.max(0, megaWeaponRef.current.charge);
        }
        if (ns.upgradedWeapons[activeWid]) {
          try { ChiptuneAudio.playNachtDenied?.(); } catch {}
          showWhisper(`${getNachtWeaponDisplayName(ns, activeWid)} // ALREADY UPGRADED`, 1400, 'DEFAULT');
          return;
        }
        const res = startNachtPackAPunch(ns, activeWid);
        if (!res.ok) {
          try { ChiptuneAudio.playNachtDenied?.(); } catch {}
          if (res.reason === 'INSUFFICIENT_POINTS') {
            showWhisper(`INSUFFICIENT POINTS // NEED ${NACHT_PAP_COST} PTS`, 1500, 'CRITICAL');
          } else {
            showWhisper('OVERCLOCK FORGE // BUSY OR UNAVAILABLE', 1400, 'CRITICAL');
          }
          return;
        }
        if (ns.weapons.length >= 2) {
          syncNachtWeaponToRef(ns, { equipAnimVal: 0.25 });
        } else {
          adsHeldRef.current = false;
          adsBlendRef.current = 0;
          setIsAds(false);
        }
        simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
        try {
          ChiptuneAudio.playNachtPurchase?.();
          ChiptuneAudio.playPackAPunch?.('START');
        } catch {}
        const upName = NACHT_PAP_NAMES[activeWid] ?? getNachtWeaponDisplayName(ns, activeWid);
        showWhisper(`OVERCLOCK FORGE // UPGRADING TO ${upName}`, 2600, 'CRITICAL');
        return;
      }
      if (ns.packAPunch.phase === 'READY') {
        const curId = (megaWeaponRef.current.weaponId ?? ns.weapons[ns.activeWeaponSlot] ?? 'PISTOL') as MegaWeaponId;
        if (ns.ammo[curId]) {
          ns.ammo[curId]!.mag = Math.max(0, megaWeaponRef.current.charge);
        }
        const claimed = claimNachtPackAPunch(ns);
        if (claimed.ok && claimed.weaponId) {
          rangeArmedRef.current = true;
          setRangeArmed(true);
          syncNachtWeaponToRef(ns, { equipAnimVal: 0.2 });
          adsBlendRef.current = 0;
          setIsAds(false);
          simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
          try {
            ChiptuneAudio.playWeaponEquip?.();
            ChiptuneAudio.playPackAPunch?.('CLAIM');
          } catch {}
          showWhisper(`CLAIMED // ${getNachtWeaponDisplayName(ns, claimed.weaponId)}`, 2600, 'CRITICAL');
        }
      }
      return;
    } else if (tgt.kind === 'NACHT_RADIO') {
      const ns = nachtSessionRef.current;
      const on = toggleNachtRadio(ns);
      simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
      try {
        ChiptuneAudio.playNachtRadioToggle?.(on);
        if (on) {
          ChiptuneAudio.playNachtRadio?.(0.9);
        } else {
          ChiptuneAudio.playNachtBunker?.(1.1);
        }
      } catch {}
      showWhisper(on ? 'SIGNAL 115 // RADIO ONLINE' : 'SIGNAL 115 // RADIO MUTED', 1800, 'DEFAULT');
      const cCfgRad = nachtCoopRef.current;
      if (cCfgRad && cCfgRad.mode === 'COOP' && !cCfgRad.isHost) {
        sendCoopIntent({ type: 'TOGGLE_RADIO', senderId: cCfgRad.playerId });
      }
      return;
    } else if (tgt.kind === 'TERMINAL') {
      const term = tgt.terminal;
      const curStory = megaStoryRef.current;
      const patch: Partial<MegaStoryState> = {
        readLogs: [...curStory.readLogs, term.id],
      };
      if (term.id === 'term-08-proof') {
        if (!curStory.s06BreachLogDecoded) {
          showWhisper('TERMINAL DEAD // SECTOR 06 BREACH TRACE NOT ON RECORD', 2800, 'CRITICAL');
          return;
        }
        if (!curStory.gvProofFound) {
          patch.gvProofFound = true;
          showWhisper('ARCHIVE COPIED // PROOF OF GREAT VENUTIAN DECEPTION ACQUIRED', 3800, 'CRITICAL');
        }
      } else if (term.id === 'term-09-core' || term.id === 'term-09-sever' || term.id === 'term-09-third') {
        if (term.id === 'term-09-third' && !curStory.s06BreachLogDecoded) {
          showWhisper('TERMINAL DEAD // SECTOR 06 BREACH TRACE NOT ON RECORD', 2800, 'CRITICAL');
          return;
        }
        setS09LiveClock(new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC');
        setS09LocalClock(new Date().toLocaleTimeString());
      } else if (term.kind === 'GV_UPLOAD' && (!curStory.gvUploaded || (layoutRef.current.id === 'megastructure-02' && !curStory.hasMegaWeapon))) {
        if (layoutRef.current.id === 'megastructure-02') {
          patch.gvUploaded = true;
          patch.hasMegaWeapon = true;
          const nextStory = writeMegaStoryState(patch);
          megaStoryRef.current = nextStory;
          setMegaStory(nextStory);
          megaWeaponRef.current.equipped = true;
          megaWeaponRef.current.equipAnim = 0.001;
          megaWeaponRef.current.charge = ARC_LANCE_MAX_CHARGE;
          megaWeaponRef.current.overheated = false;
          megaWeaponRef.current.manualVent = false;
          megaWeaponRef.current.overheatTimer = 0;
          megaCombatRef.current.hp = 100;
          megaCombatRef.current.shield = 100;
          megaCombatRef.current.hpRegenDelay = 0;
          megaCombatRef.current.hpRegenerating = false;
          megaCombatRef.current.equipBoot = 1.35;
          megaCombatRef.current.weaponGraceTimer = 0;
          setGvInstallAnim(true);
          window.setTimeout(() => {
            setGvInstallAnim(false);
            if (layoutRef.current.id === 'megastructure-02' && liveGeoRef.current.layerId === '02-ARMED') {
              triggerSecurityEvent(
                'YELLOW',
                'SECURITY THREAT DETECTED',
                'UNAUTHORIZED VISOR CARRIER // SECTOR DEFENSE PRIMING',
                13,
                0.85
              );
            }
          }, 1350);
          if (liveGeoRef.current.layerId === '02-INIT' && layoutRef.current.megaLayers?.['02-ARMED']) {
            const armedGeo = buildLiveGeoForLayer(layoutRef.current, '02-ARMED');
            liveGeoRef.current = armedGeo;
            simRef.current.shiftStates = armedGeo.shiftStates;
            simRef.current.lastAutomapLayer = '';
            simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
          }
          try {
            ChiptuneAudio.playWeaponEquip?.();
          } catch {}
          showWhisper('GV UPLINK MOUNTED // ARC-LANCE MK-IV & SUIT SHIELD DISPENSED', 4200, 'CRITICAL');
          return;
        } else {
          patch.gvUploaded = true;
          setGvInstallAnim(true);
          window.setTimeout(() => setGvInstallAnim(false), 2600);
          try {
            ChiptuneAudio.playStructuralShift?.(0, 0.55);
          } catch {}
          pushGvComm('GV // "Link established! I am in your visor. Bulkhead 02-B is yours — keep descending."', 7600);
          showWhisper('HUD UPLINK // "GV" MODULE MOUNTED', 3400, 'CRITICAL');
        }
      } else if (term.id === 'term-range-respawn') {
        try {
          ChiptuneAudio.playTerminalBeep?.('open');
        } catch {}
        setShowRangeMenu(true);
        return;
      } else if (term.id === 'term-nacht-respawn') {
        nachtGameOverRef.current = false;
        setNachtGameOver(null);
        nachtStatsOpenRef.current = false;
        setNachtStatsOpen(false);
        nachtMinimapHiddenRef.current = false;
        setNachtMinimapHidden(false);
        megaCombatRef.current.hp = 100;
        megaCombatRef.current.maxHp = 100;
        megaCombatRef.current.maxShield = 0;
        megaCombatRef.current.shield = 0;
        megaCombatRef.current.hpRegenDelay = 0;
        megaCombatRef.current.hpRegenerating = false;
        seedMegaEnemiesForLayout(layoutRef.current);
        megaCombatRef.current.weaponGraceTimer = 2.5;
        simRef.current.lastAutomapLayer = '';
        simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
        try {
          ChiptuneAudio.playBulkheadClunk?.();
          ChiptuneAudio.playNachtBunker?.(0.8);
        } catch {}
        showWhisper('OUTPOST RESET // WAVE I INITIALIZED', 2200, 'CRITICAL');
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
        megaWeaponRef.current.charge = ARC_LANCE_MAX_CHARGE;
        megaWeaponRef.current.overheated = false;
        megaWeaponRef.current.manualVent = false;
        megaWeaponRef.current.overheatTimer = 0;
        megaCombatRef.current.hp = 100;
        megaCombatRef.current.shield = 100;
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
          const nextStory = writeMegaStoryState(patch);
          megaStoryRef.current = nextStory;
          setMegaStory(nextStory);
          megaWeaponRef.current.equipped = true;
          megaWeaponRef.current.equipAnim = 0.001;
          megaWeaponRef.current.charge = ARC_LANCE_MAX_CHARGE;
          megaWeaponRef.current.overheated = false;
          megaWeaponRef.current.manualVent = false;
          megaWeaponRef.current.overheatTimer = 0;
          megaCombatRef.current.hp = 100;
          megaCombatRef.current.shield = 100;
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
      } else if (term.kind === 'MED_STATION') {
        const maxUses = term.maxUses ?? 2;
        const remaining = medStationUsesRef.current[term.id] ?? maxUses;
        if (remaining <= 0) {
          try { ChiptuneAudio.playBulkheadClunk?.(); } catch {}
          showWhisper('MED-STATION DEPLETED // NO CHARGES REMAINING', 2200);
          return;
        }
        const c = megaCombatRef.current;
        if (c.hp >= c.maxHp) {
          try { ChiptuneAudio.playTerminalBeep?.('scroll'); } catch {}
          showWhisper('VITAL INTEGRITY ALREADY AT 100%', 2000);
          return;
        }
        c.hp = c.maxHp;
        const nextRem = remaining - 1;
        medStationUsesRef.current[term.id] = nextRem;
        simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
        try { ChiptuneAudio.playTerminalBeep?.('open'); } catch {}
        showWhisper(`MED-GEL DISPENSED // VITAL 100% [${nextRem}/${maxUses} LEFT]`, 2600, 'CRITICAL');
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
      const S06_DISTRESS_IDS = ['term-06-d1', 'term-06-d2', 'term-06-d3', 'term-06-d4'];
      let openedTerm: MegaTerminal = term;

      if (S06_DISTRESS_IDS.includes(term.id)) {
        const readSet = new Set([...curStory.readLogs, term.id]);
        const seenCount = S06_DISTRESS_IDS.filter((id) => readSet.has(id)).length;
        const alreadyFinal = curStory.s06FinalTerminalId === term.id;
        const alreadyDecoded = Boolean(curStory.s06BreachLogDecoded);
        const becomingFinal = seenCount >= 4 && !alreadyDecoded;
        const isFinalLog = alreadyFinal || becomingFinal || alreadyDecoded;

        const nowDt = new Date();
        const sysClock = nowDt.toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        });
        const sysMs = String(nowDt.getMilliseconds()).padStart(3, '0');
        const isoStamp = `${nowDt.toISOString().slice(0, 10)} ${sysClock}.${sysMs}`;

        if (isFinalLog) {
          patch.s06BreachLogDecoded = true;
          if (becomingFinal || !curStory.s06FinalTerminalId) {
            patch.s06FinalTerminalId = term.id;
          }
          openedTerm = {
            ...term,
            header: 'BREACH TRACE RECONSTRUCTED // OUTBOUND: OPEN',
            entries: [
              {
                stamp: `SYS_CLK ${isoStamp} // OUTBOUND: OPEN`,
                lines: [
                  'PACKET STREAM ASSEMBLED (4/4 NODES) -- SECURITY DAEMON: DEAD',
                  'HOST PORT 443 SOCKET STATUS: OUTBOUND: OPEN',
                  '------------------------------------------------------------',
                  'INCIDENT SUMMARY // QUARANTINE WARD BREACH:',
                  'The Supra Firewall in Sector 05 was not isolating an intruder.',
                  'It was sealing a parasitic visor-carrier payload ("GV") inside',
                  'Cold Storage before an external handshake could complete.',
                  'Every relay and core you bypassed re-indexed the outbound bridge.',
                  '------------------------------------------------------------',
                  `LIVE SYSTEM CLOCK MATCH: ${sysClock} (LOCAL HOST VERIFIED)`,
                  'OVERRIDE TOKEN WRITTEN TO VISOR CACHE -- SECTOR 09 OPTIONS UNLOCKED.',
                ],
              },
            ],
          };
          if (becomingFinal) {
            showWhisper('BREACH LOG DECODED (4/4) // SECTOR 09 OVERRIDE TOKEN ACQUIRED', 4400, 'CRITICAL');
          } else {
            showWhisper('BREACH TRACE ON RECORD (4/4) // SECTOR 09 OVERRIDE READY', 3200, 'CRITICAL');
          }
        } else {
          const tracePct = seenCount === 1 ? 31 : seenCount === 2 ? 64 : 91;
          const hopLabel = seenCount === 1 ? 'HOP_04' : seenCount === 2 ? 'HOP_07' : 'HOP_11';
          const outState =
            seenCount === 1
              ? 'OUTBOUND: PENDING -> PROBING'
              : seenCount === 2
                ? 'OUTBOUND: HANDSHAKE -> CREEPING'
                : 'OUTBOUND: SYN_ACK -> ALMOST OPEN';
          const hexSeed = term.id.slice(-2).toUpperCase();
          openedTerm = {
            ...term,
            header: `UNFORMATTED DISTRESS STREAM // NODE ${seenCount}/4`,
            entries: [
              {
                stamp: `RAW_PKT // ${isoStamp}`,
                lines: [
                  `0x4F${hexSeed}::ERR_NO_SEC_DAEMON  CLK=${sysClock}.${sysMs}  PID=443`,
                  `TRACE_ROUTE [${tracePct}%] ${hopLabel} >> 10.6.44.3 -> EXT_GATEWAY`,
                  `${outState}`,
                  'raw://frg_01="...not keeping you in... keeping IT in..."',
                  'raw://frg_02="...cold-storage faraday dead... visor carrier silent..."',
                  `PKT_RING_BUFFER [${seenCount}/4 FRAGMENTS CAPTURED -- READ ALL NODES TO DECODE]`,
                ],
              },
            ],
          };
          showWhisper(`DISTRESS PACKET CAPTURED (${seenCount}/4) // TRACE ${tracePct}%`, 2800);
        }
        const svTerm = s06SurveyorRef.current;
        if (svTerm.noisePriority < 1) {
          svTerm.noiseX = camRef.current.x;
          svTerm.noiseY = camRef.current.y;
          svTerm.noisePriority = 1;
        }
      } else if (
        term.id === 'term-07-lock1' ||
        term.id === 'term-07-lock2' ||
        term.id === 'term-07-lock3'
      ) {
        const g7 = s07GantryRef.current;
        const geo7 = liveGeoRef.current;
        const stamp = Date.now();
        const spawnWave = (spawns: FpsMegaEnemy[]) => {
          megaEnemiesRef.current = [...megaEnemiesRef.current, ...spawns];
          const nextAi = createMegaEnemyAiMap(spawns);
          for (const k of Object.keys(nextAi)) {
            nextAi[k].aggroed = true;
            nextAi[k].lastSeenX = camRef.current.x;
            nextAi[k].lastSeenY = camRef.current.y;
            nextAi[k].memoryTimer = 55;
          }
          megaEnemyAiRef.current = { ...megaEnemyAiRef.current, ...nextAi };
        };

        if (term.id === 'term-07-lock1' && g7.b1State === 'RETRACTED') {
          g7.b1State = 'EXTENDING';
          g7.b1Timer = 0;
          g7.b1Segs = 0;
          if (geo7.grid[33]) geo7.grid[33][17] = 14;
          // Wave 1: Specimens flush Island 1 while Constructs pin from Island 2's West rim
          spawnWave([
            { id: `s07-w1-sp1-${stamp}`, kind: 'SPECIMEN', x: 6.5, y: 31.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 0.1 },
            { id: `s07-w1-sp2-${stamp}`, kind: 'SPECIMEN', x: 8.5, y: 40.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 1.2 },
            { id: `s07-w1-sp3-${stamp}`, kind: 'SPECIMEN', x: 13.5, y: 29.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 2.0 },
            { id: `s07-w1-co1-${stamp}`, kind: 'CONSTRUCT', x: 28.5, y: 29.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.34, deathDropZ: 0, animPhase: 0.5 },
            { id: `s07-w1-co2-${stamp}`, kind: 'CONSTRUCT', x: 28.5, y: 34.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.34, deathDropZ: 0, animPhase: 1.7 },
          ]);
          triggerSecurityEvent('RED', 'PURGE HOST', 'EAST SPAN EXTENDING // ANTIBODY WAVE DETECTED', 12, 0.7);
          try {
            ChiptuneAudio.playBulkheadClunk?.();
            ChiptuneAudio.playStructuralShift?.(0, 0.85);
          } catch {}
        } else if (term.id === 'term-07-lock2' && g7.b2State === 'RETRACTED') {
          g7.b2State = 'EXTENDING';
          g7.b2Timer = 0;
          g7.b2Segs = 0;
          if (geo7.grid[26]) geo7.grid[26][33] = 14;
          // Wave 2: Specimens flank Island 2 while Constructs hover over the central diagonal chasm
          spawnWave([
            { id: `s07-w2-sp1-${stamp}`, kind: 'SPECIMEN', x: 39.5, y: 27.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 0.3 },
            { id: `s07-w2-sp2-${stamp}`, kind: 'SPECIMEN', x: 38.5, y: 35.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 1.4 },
            { id: `s07-w2-sp3-${stamp}`, kind: 'SPECIMEN', x: 30.5, y: 35.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 2.1 },
            { id: `s07-w2-co1-${stamp}`, kind: 'CONSTRUCT', x: 24.5, y: 19.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.34, deathDropZ: 0, animPhase: 0.8 },
            { id: `s07-w2-co2-${stamp}`, kind: 'CONSTRUCT', x: 22.5, y: 22.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.34, deathDropZ: 0, animPhase: 2.2 },
          ]);
          triggerSecurityEvent('RED', 'PURGE HOST', 'DIAGONAL SPAN EXTENDING // HEAVY ANTIBODY RESPONSE', 14, 0.8);
          try {
            ChiptuneAudio.playBulkheadClunk?.();
            ChiptuneAudio.playStructuralShift?.(0, 0.9);
          } catch {}
        } else if (term.id === 'term-07-lock3' && !g7.w3Spawned) {
          g7.w3Spawned = true;
          g7.b3State = 'EXTENDING_HALF';
          g7.b3Timer = 0;
          g7.b3Segs = 0;
          if (geo7.grid[10]) geo7.grid[10][19] = 14;
          // Wave 3: Larger final stand on Island 3 with Constructs hovering just off the NE rim
          spawnWave([
            { id: `s07-w3-sp1-${stamp}`, kind: 'SPECIMEN', x: 8.5, y: 9.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 0.2 },
            { id: `s07-w3-sp2-${stamp}`, kind: 'SPECIMEN', x: 9.5, y: 16.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 1.3 },
            { id: `s07-w3-sp3-${stamp}`, kind: 'SPECIMEN', x: 15.5, y: 17.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 2.4 },
            { id: `s07-w3-sp4-${stamp}`, kind: 'SPECIMEN', x: 7.5, y: 12.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 0.9 },
            { id: `s07-w3-sp5-${stamp}`, kind: 'SPECIMEN', x: 13.5, y: 6.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 1.8 },
            { id: `s07-w3-co1-${stamp}`, kind: 'CONSTRUCT', x: 23.5, y: 6.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.36, deathDropZ: 0, animPhase: 0.6 },
            { id: `s07-w3-co2-${stamp}`, kind: 'CONSTRUCT', x: 24.5, y: 10.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.36, deathDropZ: 0, animPhase: 1.9 },
            { id: `s07-w3-co3-${stamp}`, kind: 'CONSTRUCT', x: 16.5, y: 6.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.36, deathDropZ: 0, animPhase: 1.1 },
            { id: `s07-w3-co4-${stamp}`, kind: 'CONSTRUCT', x: 22.5, y: 14.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.36, deathDropZ: 0, animPhase: 2.6 },
          ]);
          triggerSecurityEvent('RED', 'PURGE HOST // CRITICAL', 'FINAL SPAN EXTENDING // CLEAR PLATFORM 03 TO COMPLETE EXTENSION', 15, 0.9);
          try {
            ChiptuneAudio.playBulkheadClunk?.();
            ChiptuneAudio.playStructuralShift?.(0, 0.95);
          } catch {}
        }
        simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
        return;
      } else if (term.id === 'term-06-breaker') {
        const alreadyTripped = Boolean(curStory.relaysUnlocked?.['aux-breaker-06']);
        patch.relaysUnlocked = { 'aux-breaker-06': true };
        s06AmberRef.current = true;
        setS06AmberFlood(true);

        if (liveGeoRef.current.layerId !== '06-AMBER' && layoutRef.current.megaLayers?.['06-AMBER']) {
          const amberGeo = buildLiveGeoForLayer(layoutRef.current, '06-AMBER');
          liveGeoRef.current = amberGeo;
          simRef.current.shiftStates = amberGeo.shiftStates;
          simRef.current.lastAutomapLayer = '';
          simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
        }

        const st = stalkerRef.current;
        if (st) {
          st.active = true;
          const distNow = Math.hypot(st.x - camRef.current.x, st.y - camRef.current.y);
          if (st.phase === 'DORMANT' || distNow < 5.5) {
            st.x = 21.5;
            st.y = 7.5;
          }
          st.phase = 'CHASE';
          st.alertMode = 'CHASE';
          st.agitation = 1.0;
          st.stareTimer = 1.0;
          megaCombatRef.current.stalkerStunTimer = 0;
          megaCombatRef.current.stalkerStunImmuneTimer = 0;
          s06SurveyorRef.current.mode = 'HUNT';
          s06SurveyorRef.current.nextBfsAt = 0;
          s06SurveyorRef.current.recoilPause = 0;
          s06SurveyorRef.current.searchPause = 0;
        }

        if (!alreadyTripped) {
          triggerSecurityEvent(
            'YELLOW',
            'COLD-STORAGE LOCKDOWN KILLED',
            'AMBER FLOODLIGHTING ONLINE // BULKHEAD 06-B UNSEALED (SW) -- SURVEYOR CONVERGING',
            15,
            0.95
          );
          showWhisper('AUXILIARY BREAKER TRIPPED // RUN BACK TO SW BULKHEAD 06-B', 4800, 'CRITICAL');
          try {
            ChiptuneAudio.playBulkheadClunk?.();
            ChiptuneAudio.playStructuralShift?.(0, 0.9);
            ChiptuneAudio.playStalkerStare?.(1.0);
          } catch {}
        }

        const nextStoryBreaker = writeMegaStoryState(patch);
        megaStoryRef.current = nextStoryBreaker;
        setMegaStory(nextStoryBreaker);
        return;
      } else if (term.id === 'term-08-core') {
        if (!s08BreachedRef.current && !s08PendingBreachRef.current) {
          s08PendingBreachRef.current = true;
          if (s08BreachTimerRef.current) window.clearTimeout(s08BreachTimerRef.current);
          s08BreachTimerRef.current = window.setTimeout(() => {
            triggerS08LoopbackBreachRef.current();
          }, 3400);
        }
      } else if (
        term.id === 'term-08-anchor-w' ||
        term.id === 'term-08-anchor-e' ||
        term.id === 'term-08-anchor-s'
      ) {
        const wing: 'W' | 'E' | 'S' =
          term.id === 'term-08-anchor-w' ? 'W' : term.id === 'term-08-anchor-e' ? 'E' : 'S';
        const wingName = wing === 'W' ? 'WEST' : wing === 'E' ? 'EAST' : 'SOUTH';
        const v8 = s08VaultRef.current;
        if (v8.killed[wing]) {
          showWhisper(`${wingName} SANDBOX ANCHOR ALREADY SEVERED`, 2000);
          return;
        }
        if (v8.activeWing === wing) {
          showWhisper(`${wingName} OVERLOAD IN PROGRESS // HOLD THE BAY`, 2200, 'CRITICAL');
          return;
        }
        if (v8.activeWing !== null) {
          const curName = v8.activeWing === 'W' ? 'WEST' : v8.activeWing === 'E' ? 'EAST' : 'SOUTH';
          showWhisper(`FINISH ${curName} ANCHOR OVERLOAD FIRST`, 2400, 'CRITICAL');
          return;
        }

        v8.activeWing = wing;
        v8.overloadProgress = 0;
        v8.overloadPaused = false;
        v8.midWaveSpawned = false;
        setS08HudState({
          killedCount: v8.killedCount,
          killedW: v8.killed.W,
          killedE: v8.killed.E,
          killedS: v8.killed.S,
          activeWing: wing,
          overloadPct: 0,
          overloadRemSec: S08_ANCHOR_CALIBRATION_SEC,
          overloadPaused: false,
          surveyorActive: v8.surveyorDropped,
        });

        // Spawn wing defense squad rushing the bay mouth
        const stamp = Date.now();
        const isFinalWing = v8.killedCount >= 2;
        const wingSpawns: typeof megaEnemiesRef.current =
          wing === 'W'
            ? [
                { id: `s08-w-sp1-${stamp}`, kind: 'SPECIMEN', x: 11.5, y: 19.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 0.2 },
                { id: `s08-w-sp2-${stamp}`, kind: 'SPECIMEN', x: 11.5, y: 25.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 1.5 },
                { id: `s08-w-co1-${stamp}`, kind: 'CONSTRUCT', x: 14.5, y: 22.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.34, deathDropZ: 0, animPhase: 0.8 },
                ...(isFinalWing
                  ? [{ id: `s08-w-sp3-${stamp}`, kind: 'SPECIMEN' as const, x: 13.5, y: 17.5, hp: 4, maxHp: 4, state: 'ALERT' as const, hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 2.2 }]
                  : []),
              ]
            : wing === 'E'
              ? [
                  { id: `s08-e-sp1-${stamp}`, kind: 'SPECIMEN', x: 32.5, y: 19.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 0.3 },
                  { id: `s08-e-sp2-${stamp}`, kind: 'SPECIMEN', x: 32.5, y: 25.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 1.7 },
                  { id: `s08-e-co1-${stamp}`, kind: 'CONSTRUCT', x: 29.5, y: 22.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.34, deathDropZ: 0, animPhase: 1.1 },
                  ...(isFinalWing
                    ? [{ id: `s08-e-sp3-${stamp}`, kind: 'SPECIMEN' as const, x: 30.5, y: 27.5, hp: 4, maxHp: 4, state: 'ALERT' as const, hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 2.4 }]
                    : []),
                ]
              : [
                  { id: `s08-s-sp1-${stamp}`, kind: 'SPECIMEN', x: 19.5, y: 33.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 0.4 },
                  { id: `s08-s-sp2-${stamp}`, kind: 'SPECIMEN', x: 25.5, y: 33.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 1.6 },
                  { id: `s08-s-co1-${stamp}`, kind: 'CONSTRUCT', x: 22.5, y: 30.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.34, deathDropZ: 0, animPhase: 0.9 },
                  ...(isFinalWing
                    ? [{ id: `s08-s-sp3-${stamp}`, kind: 'SPECIMEN' as const, x: 17.5, y: 31.5, hp: 4, maxHp: 4, state: 'ALERT' as const, hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 2.5 }]
                    : []),
                ];

        megaEnemiesRef.current = [...megaEnemiesRef.current, ...wingSpawns];
        const nextAi = createMegaEnemyAiMap(wingSpawns);
        for (const k of Object.keys(nextAi)) {
          nextAi[k].aggroed = true;
          nextAi[k].lastSeenX = camRef.current.x;
          nextAi[k].lastSeenY = camRef.current.y;
          nextAi[k].memoryTimer = 60;
        }
        megaEnemyAiRef.current = { ...megaEnemyAiRef.current, ...nextAi };

        triggerSecurityEvent(
          'YELLOW',
          `${wingName} ANCHOR OVERLOADING`,
          'HOLD THE WING BAY FOR 18 SECONDS // ANTIBODIES CONVERGING',
          12,
          0.8
        );
        showWhisper(`${wingName} ANCHOR ARMED // HOLD BAY TO COMPLETE OVERLOAD`, 3200, 'CRITICAL');
        try {
          ChiptuneAudio.playBulkheadClunk?.();
          ChiptuneAudio.playTerminalBeep?.('open');
        } catch {}
        return;
      }

      const nextStory = writeMegaStoryState(patch);
      megaStoryRef.current = nextStory;
      setMegaStory(nextStory);
      setActiveTerminal(openedTerm);
      setTerminalEntryIdx(0);
      try {
        ChiptuneAudio.playTerminalBeep?.('open');
      } catch {}
    } else if (tgt.kind === 'EXIT') {
      triggerBulkheadOrExit(tgt.bulkhead);
    }
  }, [activateShrine, seedMegaEnemiesForLayout, showWhisper, triggerBulkheadOrExit]);

  const spawnS05AntibodyWave = useCallback((waveNum: 1 | 2) => {
    const g = liveGeoRef.current.grid;
    for (let y = 15; y <= 17; y++) {
      if (g[y]) {
        g[y][5] = 0;
        g[y][26] = 0;
      }
    }
    simRef.current.lastAutomapLayer = '';
    const stamp = Date.now();
    const spawns: typeof megaEnemiesRef.current =
      waveNum === 1
        ? [
            { id: `s05-w1-a-${stamp}`, kind: 'SPECIMEN', x: 3.5, y: 16.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 0.2 },
            { id: `s05-w1-b-${stamp}`, kind: 'CONSTRUCT', x: 28.5, y: 16.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.32, deathDropZ: 0, animPhase: 1.1 },
            { id: `s05-w1-c-${stamp}`, kind: 'SPECIMEN', x: 28.5, y: 15.2, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 2.0 },
          ]
        : [
            { id: `s05-w2-a-${stamp}`, kind: 'CONSTRUCT', x: 3.5, y: 15.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.32, deathDropZ: 0, animPhase: 0.4 },
            { id: `s05-w2-b-${stamp}`, kind: 'SPECIMEN', x: 3.5, y: 17.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 1.3 },
            { id: `s05-w2-c-${stamp}`, kind: 'CONSTRUCT', x: 28.5, y: 15.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.32, deathDropZ: 0, animPhase: 2.1 },
            { id: `s05-w2-d-${stamp}`, kind: 'SPECIMEN', x: 28.5, y: 17.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 2.8 },
          ];
    megaEnemiesRef.current = [...megaEnemiesRef.current, ...spawns];
    const nextAi = createMegaEnemyAiMap(spawns);
    for (const k of Object.keys(nextAi)) {
      nextAi[k].aggroed = true;
      nextAi[k].lastSeenX = camRef.current.x;
      nextAi[k].lastSeenY = camRef.current.y;
      nextAi[k].memoryTimer = 35;
    }
    megaEnemyAiRef.current = { ...megaEnemyAiRef.current, ...nextAi };
  }, []);

  triggerS08LoopbackBreachRef.current = () => {
    if (s08BreachedRef.current || layoutRef.current.id !== 'megastructure-08') return;
    if (s08BreachTimerRef.current) {
      window.clearTimeout(s08BreachTimerRef.current);
      s08BreachTimerRef.current = null;
    }
    s08PendingBreachRef.current = false;
    s08BreachedRef.current = true;
    setS08Breached(true);
    setActiveTerminal(null);
    wantResumeLockRef.current = true;

    if (layoutRef.current.megaLayers?.['08-B']) {
      const breachGeo = buildLiveGeoForLayer(layoutRef.current, '08-B');
      if (!megaStoryRef.current.s06BreachLogDecoded && breachGeo.grid[38]) {
        breachGeo.grid[38][5] = 12;
      }
      liveGeoRef.current = breachGeo;
      simRef.current.shiftStates = breachGeo.shiftStates;
      simRef.current.lastAutomapLayer = '';
      simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
      interactTargetRef.current = null;
      setInteractTarget(null);
    }

    const stamp = Date.now();
    const ambush: typeof megaEnemiesRef.current = [
      { id: `s08-amb-sp1-${stamp}`, kind: 'SPECIMEN', x: 14.5, y: 18.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 0.1 },
      { id: `s08-amb-sp2-${stamp}`, kind: 'SPECIMEN', x: 14.5, y: 26.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 1.1 },
      { id: `s08-amb-sp3-${stamp}`, kind: 'SPECIMEN', x: 30.5, y: 18.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 2.0 },
      { id: `s08-amb-sp4-${stamp}`, kind: 'SPECIMEN', x: 30.5, y: 26.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 2.7 },
      { id: `s08-amb-co1-${stamp}`, kind: 'CONSTRUCT', x: 13.5, y: 10.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.36, deathDropZ: 0, animPhase: 0.6 },
      { id: `s08-amb-co2-${stamp}`, kind: 'CONSTRUCT', x: 31.5, y: 10.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.36, deathDropZ: 0, animPhase: 1.8 },
    ];
    megaEnemiesRef.current = ambush;
    const nextAi = createMegaEnemyAiMap(ambush);
    for (const k of Object.keys(nextAi)) {
      nextAi[k].aggroed = true;
      nextAi[k].lastSeenX = camRef.current.x;
      nextAi[k].lastSeenY = camRef.current.y;
      nextAi[k].memoryTimer = 60;
    }
    megaEnemyAiRef.current = nextAi;

    pushGvComm('GV // "Loopback. It\'s a cage. Tear it open."', 7600);
    triggerSecurityEvent(
      'RED',
      'LOOPBACK TRAP // 127.0.0.1',
      'FALSE WALLS SHEARED // OVERLOAD ALL 3 WING ANCHORS (W / E / S) TO BREAK THE CAGE',
      15,
      0.95
    );
    showWhisper('CONTAINMENT VAULT EXPOSED // OVERLOAD 3 SANDBOX ANCHORS (WEST / EAST / SOUTH)', 4600, 'CRITICAL');
    try {
      ChiptuneAudio.playStructuralShift?.(0, 1.0);
      ChiptuneAudio.playBulkheadClunk?.();
    } catch {}
  };

  const tickSector05Siege = useCallback((dt: number, aiFrozen: boolean) => {
    if (layoutRef.current.id !== 'megastructure-05') return;
    const st = s05SiegeRef.current;
    const cam = camRef.current;
    const sim = simRef.current;
    const c = megaCombatRef.current;

    const core = megaEnemiesRef.current.find((e) => e.kind === 'FIREWALL_CORE');

    // Apply decaying radial knockback velocity from shockwave impact (wall-safe via sim.vel)
    if (st.pushTimer > 0) {
      st.pushTimer = Math.max(0, st.pushTimer - dt);
      const frac = st.pushTimer / 0.28;
      sim.velX += st.pushVx * frac * Math.min(1, dt * 16);
      sim.velY += st.pushVy * frac * Math.min(1, dt * 16);
    }

    // Delayed GV comm plays cleanly right after the first shockwave emits
    if (!st.gvIntroPlayed && st.gvIntroDelay >= 0) {
      st.gvIntroDelay -= dt;
      if (st.gvIntroDelay <= 0) {
        st.gvIntroPlayed = true;
        st.gvIntroDelay = -1;
        pushGvComm('GV // "It knows I\u2019m here too, its trying to Quarantine us. Get that Defense Core offline, quickly.."', 7200);
      }
    }

    // Start hydraulic lift of central 3x3 platform + Supra Firewall Core as player walks in
    if (!st.rising && !st.breached && cam.y <= 25.4) {
      st.rising = true;
      try {
        ChiptuneAudio.playStructuralShift?.(0, 0.72);
      } catch {}
    }

    if (st.rising && !st.riseLocked && !st.breached) {
      st.riseT = Math.min(1, st.riseT + dt / 1.75);
      const ease = st.riseT * st.riseT * (3 - 2 * st.riseT);
      const padH = -2.55 + ease * (0.35 - -2.55);
      const fh = liveGeoRef.current.floorH;
      if (fh) {
        for (let y = 15; y <= 17; y++) {
          for (let x = 15; x <= 17; x++) {
            if (fh[y]) fh[y][x] = padH;
          }
        }
      }
      if (core) {
        core.flinch = Math.max(core.flinch ?? 0, 0.14);
      }
      if (st.riseT >= 1) {
        st.riseLocked = true;
        try {
          ChiptuneAudio.playBulkheadClunk?.();
        } catch {}
      }
    }

    // Keep player physically outside the central Supra Firewall Core until collapse drops it
    const coreSolid = Boolean(core && core.state !== 'DEAD' && !st.breached && (!st.destroying || st.destroyT < 0.72));
    if (coreSolid && core) {
      const dx = cam.x - core.x;
      const dy = cam.y - core.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 1.15 && dist > 1e-4) {
        cam.x = core.x + (dx / dist) * 1.15;
        cam.y = core.y + (dy / dist) * 1.15;
      }
    }

    // Keep core invulnerable until its first shockwave discharges
    if (core && !st.destroying && !st.breached) {
      const preFirstWave = !st.firstWaveEmitted;
      core.invulnerable = preFirstWave;
      if (preFirstWave && core.hp < core.maxHp) {
        core.hp = core.maxHp;
      }
    }

    // Stepping onto main ward floor slams entry bulkhead shut & initiates Port 443 quarantine
    if (!st.lockedIn && cam.y <= 23.2) {
      st.lockedIn = true;
      st.stage = 1;
      const g = liveGeoRef.current.grid;
      for (let x = 15; x <= 17; x++) {
        if (g[24]) g[24][x] = 1;
      }
      sim.lastAutomapLayer = '';
      st.alarmTimer = 2.0;
      st.shockCd = 0.85;
      showWhisper('HOST CONTAMINATED // ISOLATING OUTBOUND PORT 443', 4200, 'CRITICAL');
      try {
        ChiptuneAudio.playBulkheadClunk?.();
        (ChiptuneAudio as any).playShieldLow?.();
      } catch {}
    }

    // Once core is destroyed, let the player fall into the open central shaft briefly before Sector 06 loads
    if (st.breached) {
      setWardStage(layoutRef.current, 'SPENT');
      if (
        !st.hatchTriggered &&
        !sim.exited &&
        Math.abs(cam.x - 16.5) < 2.2 &&
        Math.abs(cam.y - 16.5) < 2.2 &&
        (cam.eyeZ ?? 0.5) <= -1.95
      ) {
        st.hatchTriggered = true;
        triggerBulkheadOrExit({
          id: 'bh-05-hatch',
          x: 16,
          y: 18,
          wallX: 16,
          wallY: 16,
          label: 'CENTRAL FLOOR HATCH // SECTOR 06 DESCENT',
          role: 'DESCENT_B',
          targetDepth: 6,
        });
      }
      return;
    }

    if (!st.lockedIn || !core) return;

    if (!aiFrozen) {
      st.alarmTimer -= dt;
      if (st.alarmTimer <= 0) {
        st.alarmTimer = 3.2;
        try {
          (ChiptuneAudio as any).playShieldLow?.();
        } catch {}
      }
    }

    // Active expanding shockwave front check (damages & pushes player if in line-of-sight)
    if (st.waveActive && !aiFrozen) {
      const waveSpeed = 10.5;
      st.waveRadius += waveSpeed * dt;
      if (!st.waveHitPlayer) {
        const dx = cam.x - core.x;
        const dy = cam.y - core.y;
        const dist = Math.hypot(dx, dy);
        if (Math.abs(dist - st.waveRadius) <= 0.72) {
          // Check cover-pillar LOS from core to player
          const g = liveGeoRef.current.grid;
          let blocked = false;
          const steps = Math.max(4, Math.ceil(dist * 3.5));
          for (let s = 1; s < steps; s++) {
            const frac = s / steps;
            const rx = core.x + dx * frac;
            const ry = core.y + dy * frac;
            const tile = g[Math.floor(ry)]?.[Math.floor(rx)] ?? 1;
            if (tile !== 0 && tile !== 3) {
              blocked = true;
              break;
            }
          }
          if (!blocked) {
            st.waveHitPlayer = true;
            const dmg = st.stage >= 3 ? 36 : 30;
            const prevShield = c.shield;
            const prevHp = c.hp;
            const absorb = Math.min(c.shield, dmg);
            c.shield = Math.max(0, c.shield - absorb);
            const overflow = dmg - absorb;
            if (overflow > 0) c.hp = Math.max(0, c.hp - overflow);
            c.hpRegenDelay = 4.2;
            c.hpRegenerating = false;
            c.hurtFlash = Math.max(c.hurtFlash, overflow > 0 ? 0.92 : 0.65);
            c.hurtDirAngle = Math.atan2(core.y - cam.y, core.x - cam.x);
            c.hurtDirTimer = 1.0;

            const invD = dist > 0.01 ? 1 / dist : 1;
            const nx = dist > 0.01 ? dx * invD : 0;
            const ny = dist > 0.01 ? dy * invD : 1;
            sim.velX += nx * 9.5;
            sim.velY += ny * 9.5;
            sim.velZ = Math.max(sim.velZ, 2.35);
            st.pushVx = nx * 14.0;
            st.pushVy = ny * 14.0;
            st.pushTimer = 0.28;
            cam.landingRecoil = Math.max(cam.landingRecoil ?? 0, 0.72);
            try {
              ChiptuneAudio.playPlayerHurt?.();
              if ((prevShield > 0 && c.shield <= 0) || (c.hp > 0 && c.hp <= 35 && prevHp > 35)) {
                (ChiptuneAudio as any).playShieldLow?.();
              }
            } catch {}
          }
        }
      }
      if (st.waveRadius >= 15.0) {
        st.waveActive = false;
      }
    }

    // Shockwave charge & pulse cadence (ONLY while platform is locked in and shield is NOT active)
    if (!aiFrozen && st.riseLocked && !st.shielded) {
      if (st.shockCharge > 0) {
        st.shockCharge += dt / (st.stage >= 3 ? 0.55 : 0.75);
        core.state = 'TELEGRAPH';
        core.telegraphCharge = Math.min(1, st.shockCharge);
        if (st.shockCharge >= 1) {
          st.shockCharge = 0;
          core.state = 'ALERT';
          core.telegraphCharge = 0;
          core.flinch = 0.85;
          st.shockCd = st.stage >= 3 ? 1.85 : 4.0;
          st.waveActive = true;
          st.waveRadius = 0.9;
          st.waveHitPlayer = false;

          // Emit 28 radial shockwave ring sprites that clip cleanly against cover pillars
          const ringCount = 28;
          const waveSpeed = 10.5;
          const stamp = Date.now();
          const ringProjs: typeof megaProjectilesRef.current = [];
          for (let i = 0; i < ringCount; i++) {
            const ang = (i / ringCount) * Math.PI * 2;
            const ux = Math.cos(ang);
            const uy = Math.sin(ang);
            ringProjs.push({
              id: `fw-wave-${stamp}-${i}`,
              owner: 'SPARK',
              kind: 'FIREWALL_WAVE',
              x: core.x + ux * 0.95,
              y: core.y + uy * 0.95,
              z: 0.56,
              vx: ux * waveSpeed,
              vy: uy * waveSpeed,
              vz: 0,
              life: 1.35,
            });
          }
          megaProjectilesRef.current = [...megaProjectilesRef.current, ...ringProjs];
          try {
            ChiptuneAudio.playStructuralShift?.(0, 0.85);
            ChiptuneAudio.playBulkheadClunk?.();
          } catch {}

          if (!st.firstWaveEmitted) {
            st.firstWaveEmitted = true;
            core.invulnerable = false;
            st.gvIntroDelay = 0.45;
          }
        }
      } else {
        core.state = 'ALERT';
        core.telegraphCharge = 0;
        st.shockCd -= dt;
        if (st.shockCd <= 0) {
          st.shockCharge = 0.01;
          try {
            (ChiptuneAudio as any).playShieldLow?.();
          } catch {}
        }
      }
    } else if (st.shielded) {
      st.shockCharge = 0;
      st.shockCd = 1.6;
      core.state = 'ALERT';
      core.telegraphCharge = 0;
    }

    const stage2Hp = Math.round((core.maxHp * 2) / 3);
    const stage3Hp = Math.round(core.maxHp / 3);

    if (st.stage === 1 && core.hp <= stage2Hp && core.hp > 0) {
      core.hp = stage2Hp;
      st.stage = 2;
      st.shielded = true;
      core.shielded = true;
      st.shockCharge = 0;
      core.state = 'ALERT';
      core.telegraphCharge = 0;
      spawnS05AntibodyWave(1);
      showWhisper('SUPRA FIREWALL 66% // HARD SHIELD ENGAGED -- PURGE ANTIBODIES', 3600, 'CRITICAL');
      try { ChiptuneAudio.playBulkheadClunk?.(); } catch {}
    }

    if (st.stage === 2 && core.hp <= stage3Hp && core.hp > 0) {
      core.hp = stage3Hp;
      st.stage = 3;
      st.shielded = true;
      core.shielded = true;
      st.shockCharge = 0;
      core.state = 'ALERT';
      core.telegraphCharge = 0;
      screenShakeRef.current = { timer: 0.45, duration: 0.45, intensity: 11 };
      spawnS05AntibodyWave(2);
      showWhisper('SUPRA FIREWALL 33% // HARD SHIELD ENGAGED -- PURGE ANTIBODIES', 3600, 'CRITICAL');
      try { ChiptuneAudio.playBulkheadClunk?.(); } catch {}
    }

    // The ward gives way with its core: amber at two thirds, red at one, and coming apart at the last sixth
    setWardStage(layoutRef.current, getWardStage(st.stage, core.hp / core.maxHp));

    const addsLeft = megaEnemiesRef.current.filter(
      (e) => e.kind !== 'FIREWALL_CORE' && e.state !== 'DEAD'
    ).length;

    if (st.shielded && addsLeft === 0) {
      st.shielded = false;
      core.shielded = false;
      st.shockCd = st.stage >= 3 ? 0.9 : 1.4;
      if (st.stage >= 3) {
        st.endlessCd = 2.6;
        showWhisper('SHIELD DOWN // ANTIBODIES WILL NOT STOP -- DESTROY THE CORE', 4000, 'CRITICAL');
      } else {
        showWhisper('ANTIBODIES PURGED // FIREWALL SHIELD DROPPED', 2800);
      }
      try { ChiptuneAudio.playStructuralShift?.(0, 0.55); } catch {}
    }

    if (!aiFrozen && st.stage >= 3 && !st.shielded && !st.destroying && !st.breached && core.hp > 0) {
      st.endlessCd -= dt;
      if (addsLeft <= 1) {
        st.endlessCd = Math.min(st.endlessCd, 2.8);
      }
      if (st.endlessCd <= 0) {
        if (addsLeft < 5) {
          const g5 = liveGeoRef.current.grid;
          for (let y = 15; y <= 17; y++) {
            if (g5[y]) {
              g5[y][5] = 0;
              g5[y][26] = 0;
            }
          }
          st.endlessSerial += 1;
          const seq = st.endlessSerial;
          const useWest = seq % 2 === 1;
          const spawnX = useWest ? 3.5 : 28.5;
          const stamp = Date.now();
          const endlessSpawns: typeof megaEnemiesRef.current = [
            {
              id: `s05-end-${seq}-a-${stamp}`,
              kind: 'SPECIMEN',
              x: spawnX,
              y: 15.5,
              hp: 4,
              maxHp: 4,
              state: 'ALERT',
              hurtFlash: 0,
              flinch: 0,
              telegraphCharge: 0,
              animPhase: (seq * 0.7) % (Math.PI * 2),
            },
            {
              id: `s05-end-${seq}-b-${stamp}`,
              kind: 'CONSTRUCT',
              x: spawnX,
              y: 17.5,
              hp: 5,
              maxHp: 5,
              state: 'ALERT',
              hurtFlash: 0,
              flinch: 0,
              telegraphCharge: 0,
              hoverOffset: 0.32,
              deathDropZ: 0,
              animPhase: (seq * 1.3 + 0.5) % (Math.PI * 2),
            },
          ];
          megaEnemiesRef.current = [...megaEnemiesRef.current, ...endlessSpawns];
          const endAi = createMegaEnemyAiMap(endlessSpawns);
          for (const k of Object.keys(endAi)) {
            endAi[k].aggroed = true;
            endAi[k].lastSeenX = cam.x;
            endAi[k].lastSeenY = cam.y;
            endAi[k].memoryTimer = 45;
          }
          megaEnemyAiRef.current = { ...megaEnemyAiRef.current, ...endAi };
          st.endlessCd = 6.2;
        } else {
          st.endlessCd = 1.5;
        }
      }
    }

    // Trigger 1.85s meltdown & collapse animation when core reaches 0 HP
    if ((core.hp <= 0 || st.destroying) && !st.breached) {
      if (!st.destroying) {
        st.destroying = true;
        st.destroyT = 0;
        st.destroySparkCd = 0;
        st.destroyBlastDone = false;
        st.shielded = false;
        st.waveActive = false;
        st.shockCharge = 0;
        core.hp = 0;
        core.shielded = false;
        core.invulnerable = true;
        core.state = 'ALERT';
        core.telegraphCharge = 0;
        core.destroyProgress = 0;
        showWhisper('SUPRA FIREWALL // CRITICAL CONTAINMENT FAILURE', 2200, 'CRITICAL');
        try {
          ChiptuneAudio.playStructuralShift?.(0, 0.95);
          ChiptuneAudio.playBulkheadClunk?.();
        } catch {}
      }

      if (!aiFrozen) {
        st.destroyT = Math.min(1, st.destroyT + dt / 1.85);
        core.destroyProgress = st.destroyT;

        // Escalating meltdown arc bursts across the core chassis
        st.destroySparkCd -= dt;
        if (st.destroyT < 0.74 && st.destroySparkCd <= 0) {
          st.destroySparkCd = 0.095;
          const stamp = Date.now();
          const bursts: typeof megaProjectilesRef.current = [];
          for (let i = 0; i < 3; i++) {
            const ang = Math.random() * Math.PI * 2;
            const rad = 0.25 + Math.random() * 0.72;
            bursts.push({
              id: `fw-melt-${stamp}-${i}-${Math.random()}`,
              owner: 'SPARK',
              kind: 'SPARK',
              x: core.x + Math.cos(ang) * rad,
              y: core.y + Math.sin(ang) * rad,
              z: 0.45 + Math.random() * 1.95,
              vx: 0,
              vy: 0,
              vz: 0,
              life: 0.18 + Math.random() * 0.08,
            });
          }
          megaProjectilesRef.current = [...megaProjectilesRef.current, ...bursts];
          if (Math.random() < 0.55) {
            try { ChiptuneAudio.playEnemyHit?.(false); } catch {}
          }
        }

        // Subtle platform shudder during meltdown, then rapid drop into shaft during collapse
        const fh = liveGeoRef.current.floorH;
        if (fh) {
          let padH = 0.35;
          if (st.destroyT < 0.72) {
            const p = st.destroyT / 0.72;
            padH = 0.35 - p * 0.28 + Math.sin(st.destroyT * 75) * 0.03;
          } else {
            const cFrac = (st.destroyT - 0.72) / 0.28;
            padH = 0.07 - cFrac * cFrac * 9.57;
          }
          for (let y = 15; y <= 17; y++) {
            for (let x = 15; x <= 17; x++) {
              if (fh[y]) fh[y][x] = padH;
            }
          }
        }

        // Final collapse detonation burst at 72%
        if (!st.destroyBlastDone && st.destroyT >= 0.72) {
          st.destroyBlastDone = true;
          cam.landingRecoil = Math.max(cam.landingRecoil ?? 0, 0.72);
          for (const en of megaEnemiesRef.current) {
            if (en.kind !== 'FIREWALL_CORE' && en.state !== 'DEAD') {
              en.hp = 0;
              en.state = 'DEAD';
              en.hurtFlash = 1.0;
            }
          }
          const stamp = Date.now();
          const blastRing: typeof megaProjectilesRef.current = [];
          for (let i = 0; i < 20; i++) {
            const ang = (i / 20) * Math.PI * 2;
            const ux = Math.cos(ang);
            const uy = Math.sin(ang);
            blastRing.push({
              id: `fw-blast-${stamp}-${i}`,
              owner: 'SPARK',
              kind: 'FIREWALL_WAVE',
              x: core.x + ux * 0.75,
              y: core.y + uy * 0.75,
              z: 0.75 + (i % 3) * 0.32,
              vx: ux * 13.5,
              vy: uy * 13.5,
              vz: 0,
              life: 0.42,
            });
          }
          megaProjectilesRef.current = [...megaProjectilesRef.current, ...blastRing];
          try {
            ChiptuneAudio.playEnemyHit?.(true);
            ChiptuneAudio.playBulkheadClunk?.();
            ChiptuneAudio.playStructuralShift?.(0, 1.0);
          } catch {}
        }

        // Animation complete -> finalize breach, drop hatch fully, flash local time + Port 443 open
        if (st.destroyT >= 1) {
          st.destroying = false;
          st.breached = true;
          core.state = 'DEAD';
          megaEnemiesRef.current = megaEnemiesRef.current.filter((e) => e.kind !== 'FIREWALL_CORE');
          const fhDone = liveGeoRef.current.floorH;
          if (fhDone) {
            for (let y = 15; y <= 17; y++) {
              for (let x = 15; x <= 17; x++) {
                if (fhDone[y]) fhDone[y][x] = -9.5;
              }
            }
          }
          liveGeoRef.current.bulkheads = [];
          sim.lastAutomapLayer = '';
          const localTime = new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          });
          const breachText = `OUTBOUND PORT 443 // CONNECTION OPEN [${localTime}] -- DROP THROUGH CENTER HATCH`;
          setS05HudState({
            banner: breachText,
            tone: 'BREACH',
            coreHp: 0,
            coreMaxHp: core.maxHp,
            shielded: false,
            invulnerable: false,
            destroying: false,
            addsLeft: 0,
          });
          showWhisper(breachText, 5200);
          pushGvComm("GV // \"Good. Keep going. We're past the outer wall now.\"", 7200);
          try {
            ChiptuneAudio.playWeaponEquip?.();
          } catch {}
          return;
        }
      }

      const dKey = `DESTROY:${Math.floor(st.destroyT * 10)}`;
      if (dKey !== st.lastHudKey) {
        st.lastHudKey = dKey;
        setS05HudState({
          banner: 'SUPRA FIREWALL // CORE MELTDOWN IN PROGRESS',
          tone: 'LOCKDOWN',
          coreHp: 0,
          coreMaxHp: core.maxHp,
          shielded: false,
          invulnerable: true,
          destroying: true,
          addsLeft: 0,
        });
      }
      return;
    }

    const isInvuln = Boolean(core.invulnerable);
    const hudKey = `${core.hp}:${st.stage}:${st.shielded ? 1 : 0}:${isInvuln ? 1 : 0}:${addsLeft}`;
    if (hudKey !== st.lastHudKey) {
      st.lastHudKey = hudKey;
      setS05HudState({
        banner: st.shielded
          ? `HOST CONTAMINATED // PORT 443 LOCKDOWN -- SHIELD ACTIVE (${addsLeft} ANTIBODIES)`
          : isInvuln
            ? 'HOST CONTAMINATED // SUPRA FIREWALL INITIALIZING'
            : st.stage >= 3
              ? 'HOST CONTAMINATED // CORE OVERDRIVE'
              : 'HOST CONTAMINATED // ISOLATING OUTBOUND PORT 443',
        tone: 'LOCKDOWN',
        coreHp: core.hp,
        coreMaxHp: core.maxHp,
        shielded: st.shielded,
        invulnerable: isInvuln,
        destroying: false,
        addsLeft,
      });
    }
  }, [pushGvComm, showWhisper, spawnS05AntibodyWave, triggerBulkheadOrExit]);

  const fireMegaWeapon = useCallback(() => {
    if (!layoutRef.current.megastructure) return;
    const isNachtMode = layoutRef.current.id === 'mega-nacht-test';
    const isRange = layoutRef.current.id === 'mega-combat-test-range' || isNachtMode;
    if (!(isRange ? rangeArmedRef.current : megaStoryRef.current.hasMegaWeapon)) return;
    const c = megaCombatRef.current;
    const w = megaWeaponRef.current;
    if ((w.equipAnim ?? 1) < 0.82) return;
    if (c.fireCooldown > 0) return;
    if (w.overheated || w.charge < 1) {
      c.fireCooldown = 0.22;
      w.recoil = Math.max(w.recoil, 0.14);
      const dryWid = (w.weaponId ?? 'ARC_LANCE') as MegaWeaponId;
      try {
        ChiptuneAudio.playArcLanceDryFire?.(WEAPON_DEFS[dryWid].dryFirePitch);
      } catch {}
      if (w.overheated) {
        const rem = Math.max(0.1, w.overheatTimer ?? 0).toFixed(1);
        showWhisper(
          w.manualVent
            ? `${isNachtMode || !WEAPON_DEFS[dryWid].usesOverheat ? 'RELOADING' : 'CAPACITOR VENTING'} // (${rem}s)`
            : `${WEAPON_DEFS[dryWid].hudName} OVERHEATED // COOLING (${rem}s)`,
          900,
          w.manualVent ? 'DEFAULT' : 'CRITICAL'
        );
      } else if (isNachtMode) {
        const remRes = nachtSessionRef.current.ammo[dryWid]?.reserve ?? 0;
        showWhisper(
          remRes > 0 ? '[R] RELOAD' : 'OUT OF AMMO // BUY AMMO OR FIND MAX AMMO',
          1300,
          remRes > 0 ? 'DEFAULT' : 'CRITICAL'
        );
      }
      return;
    }

    const wid: MegaWeaponId = w.weaponId ?? 'ARC_LANCE';
    if (isNachtMode) {
      const nPap = nachtSessionRef.current.packAPunch;
      if (nPap.phase !== 'IDLE' && nPap.weaponId === wid) {
        return;
      }
    }
    const def = WEAPON_DEFS[wid];
    const nEff = isNachtMode ? getNachtWeaponEffectiveStats(nachtSessionRef.current, wid) : null;
    w.charge = Math.max(0, w.charge - 1);
    if (isNachtMode) {
      const ammoEntry = nachtSessionRef.current.ammo[wid];
      if (ammoEntry) ammoEntry.mag = w.charge;
    }
    w.fireFlash = 1.0;
    w.recoil = def.recoil;
    c.fireCooldown = nEff ? nEff.fireCd : def.fireCd;
    c.crosshairBloom = Math.min(1, c.crosshairBloom + def.bloom);
    c.rechargeAcc = 0;
    c.rechargeDelay = 0;
    try {
      if (wid === 'PISTOL') ChiptuneAudio.playPistolFire?.();
      else if (wid === 'VOLT_STRIKER') ChiptuneAudio.playVoltStrikerFire?.();
      else if (wid === 'RAIL_MAGNUM') ChiptuneAudio.playRailMagnumFire?.();
      else if (wid === 'DEFRAGMENTER') ChiptuneAudio.playDefragmenterFire?.();
      else if (wid === 'EDISON_GUN') ChiptuneAudio.playEdisonGunFire?.();
      else ChiptuneAudio.playArcLanceFire?.();
      if (nEff?.upgraded) ChiptuneAudio.playPackAPunchShotLayer?.();
    } catch {}
    if (layoutRef.current.id === 'megastructure-06') {
      const svShot = s06SurveyorRef.current;
      svShot.noiseX = camRef.current.x;
      svShot.noiseY = camRef.current.y;
      svShot.noisePriority = 2;
    }

    if (w.charge === 0) {
      if (isNachtMode) {
        const reloadSec = nEff ? nEff.reloadSec : NACHT_WEAPON_STATS[wid].reloadSec;
        const dispName = getNachtWeaponDisplayName(nachtSessionRef.current, wid);
        const remRes = nachtSessionRef.current.ammo[wid]?.reserve ?? 0;
        if (remRes > 0) {
          w.overheated = true;
          w.manualVent = !def.usesOverheat;
          w.overheatDuration = reloadSec;
          w.overheatTimer = reloadSec;
          try {
            ChiptuneAudio.playArcLanceOverheat?.(def.reloadPitch, 0.96);
          } catch {}
          if (!def.usesOverheat) {
            showWhisper(`${dispName} // RELOADING (${reloadSec.toFixed(1)}s)`, 1300, 'DEFAULT');
          } else {
            showWhisper(`${dispName} // THERMAL OVERLOAD (${reloadSec.toFixed(1)}s)`, 2000, 'CRITICAL');
          }
        } else {
          w.overheated = false;
          w.manualVent = false;
          w.overheatTimer = 0;
          showWhisper(`${dispName} // OUT OF AMMO`, 1500, 'CRITICAL');
        }
      } else {
        w.overheated = true;
        if (!def.usesOverheat) {
          w.manualVent = true;
          w.overheatDuration = def.reloadSec;
          w.overheatTimer = def.reloadSec;
          try {
            ChiptuneAudio.playArcLanceOverheat?.(def.reloadPitch, 0.96);
          } catch {}
          showWhisper(`${def.hudName} // RELOADING (${def.reloadSec.toFixed(1)}s)`, 1300, 'DEFAULT');
        } else {
          w.manualVent = false;
          w.overheatDuration = def.reloadSec;
          w.overheatTimer = def.reloadSec;
          try {
            ChiptuneAudio.playArcLanceOverheat?.(def.reloadPitch, 0.96);
          } catch {}
          showWhisper(`${def.hudName} // THERMAL OVERLOAD (${def.reloadSec.toFixed(1)}s)`, 2400, 'CRITICAL');
        }
      }
    }

    const cam = camRef.current;
    const aimPitch = cam.pitch;
    const kickPitch = adsBlendRef.current > 0.45 ? def.kickPitchAds : def.kickPitchHip;
    cam.pitch = Math.min(0.42, cam.pitch + kickPitch);
    c.recoilPitch = Math.min(0.11, c.recoilPitch + kickPitch);

    const dirX = Math.cos(cam.angle);
    const dirY = Math.sin(cam.angle);
    simRef.current.velX -= dirX * def.pushBack;
    simRef.current.velY -= dirY * def.pushBack;

    const eyeZ = cam.eyeZ ?? 0.5;
    const rightX = -dirY;
    const rightY = dirX;
    const curGrid = liveGeoRef.current.grid;
    const mwG = curGrid[0]?.length || 32;
    const mhG = curGrid.length || 32;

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
        spawnDist = Math.max(0.18, testD - 0.16);
        break;
      }
    }
    const dRatio = spawnDist / 0.72;
    let sx = cam.x + dirX * spawnDist + rightX * (0.072 * dRatio);
    let sy = cam.y + dirY * spawnDist + rightY * (0.072 * dRatio);
    let sz = eyeZ + aimPitch * spawnDist - 0.048 * dRatio;
    const sameLayerPortals = filterSameLayerPortals(
      liveGeoRef.current.portalSwaps,
      liveGeoRef.current.layerId
    );
    let spawnPortalCd = 0;
    if (sameLayerPortals.length > 0) {
      const spawnCross = intersectSameLayerPortalSegment(
        cam.x,
        cam.y,
        eyeZ,
        sx,
        sy,
        sz,
        sameLayerPortals,
        0.015
      );
      if (spawnCross.crossed) {
        const remFrac = 1 - spawnCross.t;
        sx = spawnCross.exitX + (sx - cam.x) * remFrac;
        sy = spawnCross.exitY + (sy - cam.y) * remFrac;
        sz = (spawnCross.exitZ ?? sz) + (sz - eyeZ) * remFrac;
        spawnPortalCd = 0.08;
      }
    }
    const range = ARC_LANCE_CONVERGE_RANGE;
    const projDamage = nEff ? nEff.damage : def.damage;
    const spread = adsBlendRef.current > 0.45 ? def.spreadAds : def.spreadHip;
    for (let pIdx = 0; pIdx < def.pellets; pIdx++) {
      const yawOff = spread > 0 ? (Math.random() - 0.5) * 2 * spread : 0;
      const pitchOff = spread > 0 ? (Math.random() - 0.5) * 1.4 * spread : 0;
      const pAng = cam.angle + yawOff;
      const tx = cam.x + Math.cos(pAng) * range;
      const ty = cam.y + Math.sin(pAng) * range;
      const tz = eyeZ + (aimPitch + pitchOff) * range;
      const hLen = Math.hypot(tx - cam.x, ty - cam.y) || 1;
      megaProjectilesRef.current.push({
        id: `p-${performance.now()}-${pIdx}-${Math.random()}`,
        owner: 'PLAYER',
        kind: def.projectileKind,
        damage: projDamage,
        x: sx,
        y: sy,
        z: sz,
        vx: ((tx - cam.x) / hLen) * def.projectileSpeed,
        vy: ((ty - cam.y) / hLen) * def.projectileSpeed,
        vz: ((tz - eyeZ) / hLen) * def.projectileSpeed,
        life: def.projectileLife,
        ...(spawnPortalCd > 0 ? { portalCd: spawnPortalCd } : {}),
        ...(nEff?.upgraded ? { upgraded: true } : {}),
      });
    }
  }, [hasLineOfSight, showWhisper]);

  const ventMegaWeapon = useCallback(() => {
    if (!layoutRef.current.megastructure) return;
    const isNachtMode = layoutRef.current.id === 'mega-nacht-test';
    const isRange = layoutRef.current.id === 'mega-combat-test-range' || isNachtMode;
    if (!(isRange ? rangeArmedRef.current : megaStoryRef.current.hasMegaWeapon)) return;
    const c = megaCombatRef.current;
    const w = megaWeaponRef.current;
    if ((w.equipAnim ?? 1) < 0.82) return;
    if (w.overheated || w.charge >= w.maxCharge) return;
    const wid = (w.weaponId ?? 'ARC_LANCE') as MegaWeaponId;
    const def = WEAPON_DEFS[wid];
    if (isNachtMode) {
      const ns = nachtSessionRef.current;
      if (ns.packAPunch.phase !== 'IDLE' && ns.packAPunch.weaponId === wid) return;
      const nEff = getNachtWeaponEffectiveStats(ns, wid);
      const dispName = getNachtWeaponDisplayName(ns, wid);
      const remRes = ns.ammo[wid]?.reserve ?? 0;
      if (remRes <= 0) {
        try {
          ChiptuneAudio.playArcLanceDryFire?.(def.dryFirePitch);
        } catch {}
        showWhisper(`${dispName} // NO RESERVE AMMO`, 1200, 'CRITICAL');
        return;
      }
      const ventDur = nEff.reloadSec;
      w.overheated = true;
      w.manualVent = true;
      w.overheatDuration = ventDur;
      w.overheatTimer = ventDur;
      w.recoil = Math.max(w.recoil, 0.22);
      c.rechargeAcc = 0;
      c.rechargeDelay = 0;
      setIsAds(false);
      try {
        ChiptuneAudio.playArcLanceVent?.(def.reloadPitch, 0.95);
      } catch {}
      showWhisper(`${dispName} // RELOADING (${ventDur.toFixed(1)}s)`, 1300, 'DEFAULT');
      return;
    }
    const missingFrac = (w.maxCharge - w.charge) / Math.max(1, w.maxCharge);
    const ventDur = !def.usesOverheat ? def.reloadSec : +(0.45 + 0.85 * missingFrac).toFixed(2);
    w.overheated = true;
    w.manualVent = true;
    w.overheatDuration = ventDur;
    w.overheatTimer = ventDur;
    w.recoil = Math.max(w.recoil, 0.22);
    c.rechargeAcc = 0;
    c.rechargeDelay = 0;
    setIsAds(false);
    try {
      ChiptuneAudio.playArcLanceVent?.(def.reloadPitch, 0.95);
    } catch {}
    showWhisper(
      !def.usesOverheat
        ? `${def.hudName} // RELOADING (${ventDur.toFixed(1)}s)`
        : `ACTIVE VENT // PURGING CAPACITOR (${ventDur.toFixed(1)}s)`,
      1300,
      'DEFAULT'
    );
  }, [showWhisper]);

  const switchMegaWeapon = useCallback((targetId: MegaWeaponId) => {
    const lid = layoutRef.current.id;
    if (lid !== 'mega-combat-test-range' && lid !== 'mega-nacht-test') return;
    if (!rangeArmedRef.current) return;
    const w = megaWeaponRef.current;
    if (lid === 'mega-nacht-test') {
      const ns = nachtSessionRef.current;
      const targetSlot = ns.weapons.indexOf(targetId);
      if (targetSlot < 0) return;
      if (ns.packAPunch.phase !== 'IDLE' && ns.packAPunch.weaponId === targetId) {
        showWhisper('WEAPON IN OVERCLOCK FORGE', 1000, 'CRITICAL');
        return;
      }
      const curId: MegaWeaponId = (w.weaponId ?? ns.weapons[ns.activeWeaponSlot] ?? 'PISTOL') as MegaWeaponId;
      if (curId === targetId && ns.activeWeaponSlot === targetSlot) return;
      const curAmmo = ns.ammo[curId];
      if (curAmmo) curAmmo.mag = Math.max(0, w.charge);
      ns.activeWeaponSlot = targetSlot;
      syncNachtWeaponToRef(ns, { equipAnimVal: 0.28 });
      adsBlendRef.current = 0;
      setIsAds(false);
      const nextDef = WEAPON_DEFS[targetId];
      try {
        ChiptuneAudio.playWeaponSwitch?.(nextDef.switchPitch);
      } catch {}
      showWhisper(`EQUIPPED // ${getNachtWeaponDisplayName(ns, targetId)}`, 1100, 'DEFAULT');
      return;
    }
    const curId: MegaWeaponId = w.weaponId ?? 'ARC_LANCE';
    if (curId === targetId) return;
    const curDef = WEAPON_DEFS[curId];
    megaLoadoutRef.current[curId] = {
      charge: w.charge,
      overheated: Boolean(w.overheated),
      manualVent: Boolean(w.manualVent),
      overheatTimer: Math.max(0, w.overheatTimer ?? 0),
      overheatDuration: Math.max(0.1, w.overheatDuration ?? curDef.reloadSec),
    };
    const nextDef = WEAPON_DEFS[targetId];
    const next = megaLoadoutRef.current[targetId];
    w.weaponId = targetId;
    w.maxCharge = nextDef.maxAmmo;
    w.charge = Math.min(w.maxCharge, next.charge);
    w.overheated = next.overheated;
    w.manualVent = next.manualVent;
    w.overheatTimer = next.overheatTimer;
    w.overheatDuration = next.overheatDuration;
    w.fireFlash = 0;
    w.recoil = 0;
    w.equipAnim = 0.28;
    adsBlendRef.current = 0;
    setIsAds(false);
    try { ChiptuneAudio.playWeaponSwitch?.(nextDef.switchPitch); } catch {}
    showWhisper(`EQUIPPED // ${nextDef.equipLabel}`, 1100, 'DEFAULT');
  }, [showWhisper]);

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
    onShrineUsed?.(activeShrine.id);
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
    onShrineUsed?.(activeShrine.id);
    onBestowRandomSigil?.(deckIndex, chosen);
    setUsedShrineIds((prev) => new Set(prev).add(activeShrine.id));
    setActiveShrine(null);
    showWhisper(`Carved [${getSigilDisplayName(chosen)}] onto ${getCardDisplayName(target.name)}.`);
    try {
      playSound('victory');
    } catch {}
  };

  gamepadActionsRef.current = {
    interact: interactWithCurrentTarget,
    vent: ventMegaWeapon,
    switchWeapon: switchMegaWeapon,
    togglePause: () => {
      if (document.pointerLockElement) {
        suppressNextUnlockPauseRef.current = true;
        try { document.exitPointerLock(); } catch {}
      }
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true, cancelable: true }));
    },
    toggleScoreboard: () => {
      if (layoutRef.current.id !== 'mega-nacht-test') return;
      const next = !nachtStatsOpenRef.current;
      nachtStatsOpenRef.current = next;
      setNachtStatsOpen(next);
    },
  };

  // Global keyboard input handler (capture Escape for FPS sub-modals)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();

      if (k === 'escape') {
        if (performance.now() - lastUnlockPauseAtRef.current < 160) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          return;
        }
        if (showNachtDevPanel) {
          e.preventDefault();
          e.stopPropagation();
          setShowNachtDevPanel(false);
          resumePointerLock();
          return;
        }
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
          const wasS08Core = activeTerminal.id === 'term-08-core' && s08PendingBreachRef.current;
          setActiveTerminal(null);
          try {
            ChiptuneAudio.playTerminalBeep?.('close');
          } catch {}
          resumePointerLock();
          if (wasS08Core) triggerS08LoopbackBreachRef.current();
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

      if (layout.megastructure && showDevTools && !e.repeat && k === 'n') {
        if (!offeringEntity && !activeShrine && !mapExpanded) {
          e.preventDefault();
          e.stopPropagation();
          setShowDepthSelector((prev) => !prev);
          return;
        }
      }

      if (layoutRef.current.id === 'mega-nacht-test' && mode !== 'POST_BOSS') {
        if (k === 'm' && !e.repeat && !offeringEntity && !activeShrine && !showDepthSelector && !activeTerminal && !nachtGameOverRef.current) {
          e.preventDefault();
          e.stopPropagation();
          setNachtMinimapHidden((prev) => {
            const next = !prev;
            nachtMinimapHiddenRef.current = next;
            if (!next) simRef.current.lastAutomapLayer = '';
            return next;
          });
          return;
        }
        if (k === 'tab' && !offeringEntity && !activeShrine && !showDepthSelector && !activeTerminal && !nachtGameOverRef.current) {
          e.preventDefault();
          e.stopPropagation();
          if (!e.repeat) {
            if (!nachtStatsOpenRef.current) {
              nachtStatsOpenRef.current = true;
              setNachtStatsOpen(true);
              nachtTabDownAtRef.current = performance.now();
              nachtTabOpenedOnDownRef.current = true;
            } else {
              nachtStatsOpenRef.current = false;
              setNachtStatsOpen(false);
              nachtTabOpenedOnDownRef.current = false;
            }
          }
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

      if (stealthModeRef.current) return;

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
        if (k === 'l' && layoutRef.current.id === 'mega-nacht-test') {
          e.preventDefault();
          const nextVal = !megaDebugFlagsRef.current.freePurchases;
          const next = { ...megaDebugFlagsRef.current, freePurchases: nextVal };
          megaDebugFlagsRef.current = next;
          setMegaDebugFlags(next);
          nachtSessionRef.current.freePurchases = nextVal;
          simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
          showWhisper(`DEBUG [L] // $0 PURCHASES ${nextVal ? 'ON' : 'OFF'}`, 2000, 'CRITICAL');
          return;
        }
        if (k === 'o' && layoutRef.current.id === 'mega-nacht-test') {
          e.preventDefault();
          setShowNachtDevPanel((prev) => !prev);
          return;
        }
        if (k === 'g') {
          e.preventDefault();
          const nextStory = writeMegaStoryState({ gvUploaded: false });
          setMegaStory(nextStory);
          setGvInstallAnim(false);
          resetUplinkGame();
          if (layoutRef.current.id === 'megastructure-02') {
            writeMegaStoryState({ relaysUnlocked: { 'core-02': false }, hasMegaWeapon: false });
            setMegaStory(readMegaStoryState());
            megaEnemiesRef.current = [];
            megaEnemyAiRef.current = {};
            megaProjectilesRef.current = [];
            if (layoutRef.current.megaLayers?.['02-INIT']) {
              const initGeo = buildLiveGeoForLayer(layoutRef.current, '02-INIT');
              liveGeoRef.current = initGeo;
              simRef.current.shiftStates = initGeo.shiftStates;
              simRef.current.lastAutomapLayer = '';
            }
          }
          showWhisper('DEBUG [G] // GV UPLINK RESET', 2200, 'CRITICAL');
          return;
        }
      }

      if (
        (k === 'f' || e.code === 'KeyF') &&
        !e.repeat &&
        layout.megastructure &&
        ((layout.id === 'mega-combat-test-range' || layout.id === 'mega-nacht-test') ? rangeArmedRef.current : megaStoryRef.current.hasMegaWeapon) &&
        !modalPausedRef.current
      ) {
        e.preventDefault();
        fireMegaWeapon();
        return;
      }

      // Megastructure: Space is reserved for JUMP only (never fires E prompts)
      if (k === ' ' && layout.megastructure) {
        if (!e.repeat) {
          e.preventDefault();
          jumpQueuedRef.current = true;
        }
        return;
      }

      if (k === 'e' || k === ' ' || k === 'enter') {
        if (!e.repeat && interactTargetRef.current) {
          e.preventDefault();
          e.stopPropagation();
          interactWithCurrentTarget();
          return;
        }
      }

      if (
        (k === 'v' || e.code === 'KeyV') &&
        layoutRef.current.id === 'mega-nacht-test' &&
        !e.repeat &&
        !modalPausedRef.current
      ) {
        e.preventDefault();
        performNachtMeleeRef.current();
        return;
      }

      if (
        (k === 'g' || e.code === 'KeyG') &&
        layoutRef.current.id === 'mega-nacht-test' &&
        !e.repeat &&
        !modalPausedRef.current
      ) {
        e.preventDefault();
        throwNachtGrenadeRef.current();
        return;
      }

      if (
        (k === 'q' || e.code === 'KeyQ') &&
        layoutRef.current.id === 'mega-nacht-test' &&
        !e.repeat &&
        !modalPausedRef.current
      ) {
        const owned = nachtSessionRef.current.weapons;
        if (owned.length > 1) {
          e.preventDefault();
          const nextSlot = (nachtSessionRef.current.activeWeaponSlot + 1) % owned.length;
          switchMegaWeapon(owned[nextSlot]);
        }
        return;
      }

      if (
        (layout.id === 'mega-combat-test-range' || layout.id === 'mega-nacht-test') &&
        !e.repeat &&
        !modalPausedRef.current
      ) {
        if (layout.id === 'mega-nacht-test') {
          if (k === '1' || e.code === 'Digit1') {
            e.preventDefault();
            const w0 = nachtSessionRef.current.weapons[0];
            if (w0) switchMegaWeapon(w0);
            return;
          }
          if (k === '2' || e.code === 'Digit2') {
            e.preventDefault();
            const w1 = nachtSessionRef.current.weapons[1];
            if (w1) switchMegaWeapon(w1);
            return;
          }
          if (['3', '4', '5', '6'].includes(k)) return;
        } else {
          const slotMap: Record<string, MegaWeaponId> = {
            Digit1: 'ARC_LANCE',
            '1': 'ARC_LANCE',
            Digit2: 'PISTOL',
            '2': 'PISTOL',
            Digit3: 'VOLT_STRIKER',
            '3': 'VOLT_STRIKER',
            Digit4: 'RAIL_MAGNUM',
            '4': 'RAIL_MAGNUM',
            Digit5: 'DEFRAGMENTER',
            '5': 'DEFRAGMENTER',
            Digit6: 'EDISON_GUN',
            '6': 'EDISON_GUN',
          };
          const picked = slotMap[e.code] || slotMap[k];
          if (picked) {
            e.preventDefault();
            switchMegaWeapon(picked);
            return;
          }
        }
      }

      if (k === 'r' && layout.megastructure && !e.repeat && !modalPausedRef.current) {
        e.preventDefault();
        ventMegaWeapon();
        return;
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
      if (
        k === 'tab' &&
        layoutRef.current.id === 'mega-nacht-test' &&
        nachtTabOpenedOnDownRef.current &&
        performance.now() - nachtTabDownAtRef.current >= 260
      ) {
        nachtStatsOpenRef.current = false;
        setNachtStatsOpen(false);
        nachtTabOpenedOnDownRef.current = false;
      }
    };

    const onBlur = () => {
      keysRef.current.clear();
      dragLookRef.current.active = false;
      if (nachtTabOpenedOnDownRef.current) {
        nachtStatsOpenRef.current = false;
        setNachtStatsOpen(false);
        nachtTabOpenedOnDownRef.current = false;
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [offeringEntity, activeShrine, activeTerminal, mapExpanded, showDepthSelector, showDevTools, isPaused, mode, layout.megastructure, interactWithCurrentTarget, reseedEntities, showWhisper, ventMegaWeapon, switchMegaWeapon]);

  // Pointer Lock mouse look (scaled down during ADS zoom) & global pointerup/blur reset
  useEffect(() => {
    const onMouseMove = (e: MouseEvent) => {
      if (modalPausedRef.current || coopMenuOpenRef.current) return;
      if (document.pointerLockElement === canvasRef.current) {
        const cam = camRef.current;
        const adsB = adsBlendRef.current;
        const sAds = adsB * adsB * (3 - 2 * adsB);
        const adsSens = 1 - sAds * 0.58;
        cam.angle += e.movementX * 0.0028 * adsSens;
        cam.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, cam.pitch - e.movementY * 0.0018 * adsSens));
      }
    };
    const onWindowPointerUp = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      if ((e.buttons & 1) === 0) {
        dragLookRef.current.active = false;
        mouseFireHeldRef.current = false;
      }
      if (e.button === 2 || (e.buttons & 2) === 0) {
        if (adsHeldRef.current) {
          adsHeldRef.current = false;
          setIsAds(false);
        }
      }
    };
    // Chorded LMB while holding RMB (ADS) does not fire pointerdown in Pointer Events; catch it via mousedown
    const onWindowMouseDown = (e: MouseEvent) => {
      if (modalPausedRef.current || coopMenuOpenRef.current) return;
      const ly = layoutRef.current;
      const hasMegaLance =
        ly.megastructure &&
        ((ly.id === 'mega-combat-test-range' || ly.id === 'mega-nacht-test') ? rangeArmedRef.current : megaStoryRef.current.hasMegaWeapon);
      if (!hasMegaLance) return;
      if (e.button === 3 && ly.id === 'mega-nacht-test') {
        e.preventDefault();
        performNachtMeleeRef.current();
        return;
      }
      if (e.button === 4 && ly.id === 'mega-nacht-test') {
        e.preventDefault();
        throwNachtGrenadeRef.current();
        return;
      }
      if (downedStateRef.current.dead) return;
      if (e.button === 0) {
        mouseFireHeldRef.current = true;
        if (adsHeldRef.current) combatRangeActionsRef.current.fire();
      } else if (e.button === 2 && !downedStateRef.current.downed) {
        adsHeldRef.current = true;
        if (!megaWeaponRef.current.overheated) setIsAds(true);
      }
    };
    const onWindowMouseUp = (e: MouseEvent) => {
      if (e.button === 0 || (e.buttons & 1) === 0) {
        mouseFireHeldRef.current = false;
      }
      if (e.button === 2 || (e.buttons & 2) === 0) {
        if (adsHeldRef.current) {
          adsHeldRef.current = false;
          setIsAds(false);
        }
      }
    };
    const onWindowBlur = () => {
      dragLookRef.current.active = false;
      mouseFireHeldRef.current = false;
      if (adsHeldRef.current) {
        adsHeldRef.current = false;
        setIsAds(false);
      }
    };
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mousedown', onWindowMouseDown);
    window.addEventListener('mouseup', onWindowMouseUp);
    window.addEventListener('pointerup', onWindowPointerUp);
    window.addEventListener('pointercancel', onWindowPointerUp);
    const onWindowAuxClick = (e: MouseEvent) => {
      if ((e.button === 3 || e.button === 4) && layoutRef.current.id === 'mega-nacht-test') {
        e.preventDefault();
      }
    };
    const onReviveKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'e') reviveKeyHeldRef.current = true;
    };
    const onReviveKeyUp = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'e') reviveKeyHeldRef.current = false;
    };
    window.addEventListener('auxclick', onWindowAuxClick);
    window.addEventListener('keydown', onReviveKeyDown);
    window.addEventListener('keyup', onReviveKeyUp);
    window.addEventListener('blur', onWindowBlur);
    return () => {
      window.removeEventListener('auxclick', onWindowAuxClick);
      window.removeEventListener('keydown', onReviveKeyDown);
      window.removeEventListener('keyup', onReviveKeyUp);
      window.removeEventListener('blur', onWindowBlur);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mousedown', onWindowMouseDown);
      window.removeEventListener('mouseup', onWindowMouseUp);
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
        if (layout.id === 'mega-nacht-test') {
          const ag = liveGeoRef.current;
          const fh = ag.floorH;
          const ns = nachtSessionRef.current;
          const curFloor: 1 | 2 = camRef.current.x < 32 ? 1 : 2;
          const xStart = curFloor === 1 ? 0 : 32;
          const sliceW = 32;
          const sliceH = mapH;
          const nCellPx = Math.min((W - 12) / sliceW, (H - 12) / sliceH);
          const nOffX = (W - sliceW * nCellPx) * 0.5;
          const nOffY = (H - sliceH * nCellPx) * 0.5;
          const cw = Math.ceil(nCellPx);
          const mapCfg = getNachtMapConfig(ns.mapId);
          const getNachtZoneForPos = mapCfg.zoneAt;

          for (let y = 0; y < sliceH; y++) {
            for (let lx = 0; lx < sliceW; lx++) {
              const x = xStart + lx;
              const cell = activeGrid[y]?.[x] ?? 1;
              const cx = nOffX + lx * nCellPx;
              const cy = nOffY + y * nCellPx;
              const tileFh = fh ? (fh[y]?.[x] ?? 0) : 0;
              const tileZone = getNachtZoneForPos(x + 0.5, y + 0.5);
              const zoneLocked = tileZone !== 'EXTERIOR' && !ns.unlockedZones[tileZone];
              if (cell === 16) {
                mctx.fillStyle = '#f97316';
              } else if (cell === 18) {
                mctx.fillStyle = '#fb923c';
              } else if (zoneLocked) {
                mctx.fillStyle = isSolidDungeonTile(cell) ? '#20262e' : '#0f1318';
              } else if (cell === 15) {
                const bar = ns.barriers.find((b) => b.x === x && b.y === y);
                mctx.fillStyle = bar && bar.planks === 0 ? '#ef4444' : '#fbbf24';
              } else if (cell === 17) {
                mctx.fillStyle = '#22d3ee';
              } else if (cell === 6) {
                mctx.fillStyle = '#2dd4bf';
              } else if (isSolidDungeonTile(cell)) {
                mctx.fillStyle = '#475569';
              } else if (tileFh <= -1.0) {
                mctx.fillStyle = '#06090d';
              } else if (tileFh > 0.05) {
                mctx.fillStyle = '#1e3a5f';
              } else if (tileFh < -0.01) {
                mctx.fillStyle = '#0f172a';
              } else {
                mctx.fillStyle = '#1e293b';
              }
              mctx.fillRect(cx, cy, cw, cw);
            }
          }

          if (curFloor === mapCfg.mysteryBoxPos.floor && ns.unlockedZones[getNachtZoneForPos(mapCfg.mysteryBoxPos.x + 0.5, mapCfg.mysteryBoxPos.y + 0.5) as 'HELP_ROOM']) {
            const bx = nOffX + (mapCfg.mysteryBoxPos.x - xStart + 0.5) * nCellPx;
            const by = nOffY + (mapCfg.mysteryBoxPos.y + 0.5) * nCellPx;
            const boxGlow =
              ns.mysteryBox.phase === 'ROLLING' || ns.mysteryBox.phase === 'READY'
                ? '#67e8f9'
                : '#fbbf24';
            mctx.fillStyle = boxGlow;
            mctx.fillRect(
              bx - Math.max(2, nCellPx * 0.35),
              by - Math.max(2, nCellPx * 0.25),
              Math.max(4, nCellPx * 0.7),
              Math.max(3, nCellPx * 0.5)
            );
          }

          for (const pk of mapCfg.perks) {
            if (pk.floor !== curFloor) continue;
            const pkZone = getNachtZoneForPos(pk.x + 0.5, pk.y + 0.5);
            if (pkZone !== 'EXTERIOR' && !ns.unlockedZones[pkZone]) continue;
            const pxp = nOffX + (pk.x - xStart + 0.5) * nCellPx;
            const pyp = nOffY + (pk.y + 0.5) * nCellPx;
            const owned = Boolean(ns.perks[pk.id]);
            const sz = Math.max(3, nCellPx * (owned ? 0.55 : 0.42));
            mctx.fillStyle = pk.color;
            mctx.fillRect(pxp - sz * 0.5, pyp - sz * 0.5, sz, sz);
            if (owned) {
              mctx.strokeStyle = '#ffffff';
              mctx.lineWidth = 1;
              mctx.strokeRect(pxp - sz * 0.5 - 1, pyp - sz * 0.5 - 1, sz + 2, sz + 2);
            }
          }

          if (curFloor === mapCfg.papPos.floor && ns.unlockedZones.UPSTAIRS) {
            const papX = nOffX + (mapCfg.papPos.x - xStart + 0.5) * nCellPx;
            const papY = nOffY + (mapCfg.papPos.y + 0.5) * nCellPx;
            const papSz = Math.max(4, nCellPx * 0.65);
            mctx.fillStyle = ns.packAPunch.phase !== 'IDLE' ? '#f0abfc' : '#c084fc';
            mctx.fillRect(papX - papSz * 0.5, papY - papSz * 0.5, papSz, papSz);
          }

          if (curFloor === mapCfg.radioPos.floor) {
            const radX = nOffX + (mapCfg.radioPos.x - xStart + 0.5) * nCellPx;
            const radY = nOffY + (mapCfg.radioPos.y + 0.5) * nCellPx;
            mctx.fillStyle = ns.radioOn && Math.sin(tSec * 8) > 0 ? '#86efac' : '#22c55e';
            mctx.beginPath();
            mctx.arc(radX, radY, Math.max(2, nCellPx * 0.28), 0, Math.PI * 2);
            mctx.fill();
          }

          for (const dr of ns.drops) {
            if (dr.floor !== curFloor) continue;
            const dxp = nOffX + (dr.x - xStart) * nCellPx;
            const dyp = nOffY + dr.y * nCellPx;
            const pulse = 0.7 + 0.3 * Math.sin(tSec * 6 + dr.bobPhase);
            mctx.fillStyle =
              dr.kind === 'MAX_AMMO'
                ? `rgba(74, 222, 128, ${pulse.toFixed(2)})`
                : dr.kind === 'INSTA_KILL'
                  ? `rgba(248, 113, 113, ${pulse.toFixed(2)})`
                  : dr.kind === 'DOUBLE_POINTS'
                    ? `rgba(250, 204, 21, ${pulse.toFixed(2)})`
                    : dr.kind === 'NUKE'
                      ? `rgba(251, 146, 60, ${pulse.toFixed(2)})`
                      : `rgba(56, 189, 248, ${pulse.toFixed(2)})`;
            const rD = Math.max(2.6, nCellPx * 0.36);
            mctx.beginPath();
            mctx.moveTo(dxp, dyp - rD);
            mctx.lineTo(dxp + rD, dyp);
            mctx.lineTo(dxp, dyp + rD);
            mctx.lineTo(dxp - rD, dyp);
            mctx.closePath();
            mctx.fill();
          }

          if (megaDebugEnabledRef.current && dbg.showBoundaries) {
            for (const swp of ag.portalSwaps) {
              const sx0 = Math.min(swp.x0, swp.x1);
              const sx1 = Math.max(swp.x0, swp.x1) + 1;
              if ((sx0 < 32 ? 1 : 2) !== curFloor) continue;
              const sy0 = Math.min(swp.y0, swp.y1);
              const sy1 = Math.max(swp.y0, swp.y1) + 1;
              mctx.strokeStyle = '#22d3ee';
              mctx.lineWidth = 1.2;
              mctx.strokeRect(
                nOffX + (sx0 - xStart) * nCellPx,
                nOffY + sy0 * nCellPx,
                (sx1 - sx0) * nCellPx,
                (sy1 - sy0) * nCellPx
              );
            }
          }

          const playerZone = getNachtZoneForPos(camRef.current.x, camRef.current.y);
          for (const en of megaEnemiesRef.current) {
            if (en.state === 'DEAD') continue;
            const eFloor: 1 | 2 = en.x < 32 ? 1 : 2;
            if (eFloor !== curFloor) continue;
            if (getNachtZoneForPos(en.x, en.y) !== playerZone) continue;
            const ex = nOffX + (en.x - xStart) * nCellPx;
            const ey = nOffY + en.y * nCellPx;
            mctx.fillStyle =
              en.kind === 'CYBORG_HEAVY'
                ? '#e879f9'
                : en.kind === 'CYBORG_HOUND'
                  ? '#f59e0b'
                  : '#ef4444';
            const dotR =
              en.kind === 'CYBORG_HEAVY'
                ? Math.max(2.6, nCellPx * 0.38)
                : Math.max(1.8, nCellPx * 0.28);
            mctx.beginPath();
            mctx.arc(ex, ey, dotR, 0, Math.PI * 2);
            mctx.fill();
          }

          // Remote co-op squad markers
          for (const rp of remoteCoopPlayersRef.current.values()) {
            const rFloor: 1 | 2 = rp.x < 32 ? 1 : 2;
            if (rFloor !== curFloor) continue;
            const rxm = nOffX + (rp.x - xStart) * nCellPx;
            const rym = nOffY + rp.y * nCellPx;
            mctx.save();
            mctx.translate(rxm, rym);
            mctx.rotate(rp.angle);
            mctx.fillStyle = rp.downed ? '#ef4444' : rp.color || '#f59e0b';
            mctx.beginPath();
            mctx.moveTo(4.5, 0);
            mctx.lineTo(-3.5, -3);
            mctx.lineTo(-1.8, 0);
            mctx.lineTo(-3.5, 3);
            mctx.closePath();
            mctx.fill();
            mctx.restore();
          }

          const px = nOffX + (camRef.current.x - xStart) * nCellPx;
          const py = nOffY + camRef.current.y * nCellPx;
          const ang = camRef.current.angle;
          mctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
          mctx.beginPath();
          mctx.moveTo(px, py);
          mctx.arc(px, py, nCellPx * 3.0, ang - 0.62, ang + 0.62);
          mctx.closePath();
          mctx.fill();

          mctx.save();
          mctx.translate(px, py);
          mctx.rotate(ang);
          mctx.fillStyle = '#ffffff';
          mctx.beginPath();
          mctx.moveTo(5, 0);
          mctx.lineTo(-4, -3.5);
          mctx.lineTo(-2, 0);
          mctx.lineTo(-4, 3.5);
          mctx.closePath();
          mctx.fill();
          mctx.restore();

          mctx.fillStyle = '#94a3b8';
          mctx.font = fullMode ? 'bold 10px monospace' : 'bold 7.5px monospace';
          mctx.textAlign = 'left';
          mctx.fillText(
            mapCfg.floorLabels?.[curFloor === 2 ? 1 : 0] ?? (curFloor === 2 ? '2F // UPPER' : '1F // GROUND'),
            6,
            fullMode ? 14 : 10
          );
          return;
        }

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
              else if (cell === 15) mctx.fillStyle = '#fbbf24';
              else if (cell === 16) mctx.fillStyle = '#f97316';
              else if (cell === 17) mctx.fillStyle = '#22d3ee';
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
          if (layout.id === 'mega-nacht-test') {
            for (const en of megaEnemiesRef.current) {
              if (en.state === 'DEAD') continue;
              const ex = offX + en.x * cellPx;
              const ey = offY + en.y * cellPx;
              mctx.fillStyle =
                en.kind === 'CYBORG_HEAVY'
                  ? '#e879f9'
                  : en.kind === 'CYBORG_HOUND'
                    ? '#f59e0b'
                    : '#ef4444';
              const dotR =
                en.kind === 'CYBORG_HEAVY'
                  ? Math.max(2.8, cellPx * 0.38)
                  : Math.max(2.0, cellPx * 0.28);
              mctx.beginPath();
              mctx.arc(ex, ey, dotR, 0, Math.PI * 2);
              mctx.fill();
            }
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

        const isRange = layout.id === 'mega-combat-test-range';
        if (isRange) {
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
        } else {
          // No map is ever drawn down here: only what the walls in sight send back
          drawMegaSensor(mctx, cx, cy, {
            grid: activeGrid,
            swaps: liveGeoRef.current.portalSwaps,
            x: camRef.current.x,
            y: camRef.current.y,
            t: tSec,
            half: Math.floor(Math.min(W, H) * 0.46),
            full: fullMode,
          });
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
        mctx.fillText(isRange ? (fullMode ? 'NO CARTOGRAPHY SIGNAL // LAYER DESYNC' : 'SIGNAL // LOST') : fullMode ? 'NO CARTOGRAPHY SIGNAL // WALL ECHO ONLY' : 'ECHO ONLY', cx, fullMode ? 22 : 12);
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
      // The sensor keeps sweeping while its window is open
      if (!layout.megastructure) return;
      const id = window.setInterval(() => drawAutomapCanvas(expandedMapCanvasRef.current, true), 60);
      return () => window.clearInterval(id);
    }
  }, [mapExpanded, drawAutomapCanvas, layout.megastructure]);

  // Primary 60 FPS Simulation + Raycaster + HUD Canvas Loop
  useEffect(() => {
    let rafId = 0;

    const applyS04RelayTiles = (geo: LiveGeoState) => {
      if (layout.id !== 'megastructure-04' || geo.layerId === '04-ABYSS') return;
      const rMap = megaStoryRef.current.relaysUnlocked || {};
      if (geo.grid[15]) geo.grid[15][3] = rMap['relay-04-1'] ? 14 : 13;
      if (geo.grid[4]) geo.grid[4][16] = rMap['relay-04-2'] ? 14 : 13;
      if (geo.grid[15]) geo.grid[15][28] = rMap['relay-04-3'] ? 14 : 13;
    };

    const getOrLoadLayer = (targetLayerId: string): LiveGeoState | null => {
      const existing = layerCacheRef.current.get(targetLayerId);
      if (existing) {
        applyS04RelayTiles(existing);
        return existing;
      }
      if (!layout.megaLayers?.[targetLayerId]) return null;
      const built = buildLiveGeoForLayer(layout, targetLayerId);
      applyS04RelayTiles(built);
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

      if (layout.id === 'mega-nacht-test' && isBlockedByNachtBarrier(nachtSessionRef.current, cx, cy, PLAYER_RADIUS, circleIntersectsBox)) {
        return true;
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

      // Poll XInput / W3C Gamepad (Start works even while paused)
      const gpList = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : null;
      let activePad: Gamepad | null = null;
      if (gpList) {
        for (let gi = 0; gi < gpList.length; gi++) {
          if (gpList[gi] && gpList[gi]!.connected) {
            activePad = gpList[gi]!;
            break;
          }
        }
      }
      const gp = gamepadStateRef.current;
      const gpBtn = (idx: number) => Boolean(activePad?.buttons[idx]?.pressed || (activePad?.buttons[idx]?.value ?? 0) > 0.35);
      const gpAxis = (idx: number, dz = 0.16) => {
        const raw = activePad?.axes[idx] ?? 0;
        const mag = Math.abs(raw);
        if (mag < dz) return 0;
        const norm = (mag - dz) / (1 - dz);
        return Math.sign(raw) * norm;
      };
      const startNow = gpBtn(9);
      if (startNow && !gp.startPrev && !sim.exited) {
        gamepadActionsRef.current.togglePause();
      }
      gp.startPrev = startNow;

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

        const isDownedNow = downedStateRef.current.downed;
        const isDeadNow = downedStateRef.current.dead;
        // Gamepad movement, look & combat inputs
        const menuBlocked = coopMenuOpenRef.current;
        if (menuBlocked) {
          forwardIn = 0;
          strafeIn = 0;
        } else if (activePad) {
          const lx = gpAxis(0, 0.16);
          const ly = gpAxis(1, 0.16);
          forwardIn -= ly;
          strafeIn += lx;

          const rx = gpAxis(2, 0.14);
          const ry = gpAxis(3, 0.14);
          const adsB = adsBlendRef.current;
          const sAds = adsB * adsB * (3 - 2 * adsB);
          const lookSens = 1 - sAds * 0.56;
          if (rx !== 0) {
            cam.angle += Math.sign(rx) * Math.pow(Math.abs(rx), 1.55) * 3.15 * lookSens * dt;
          }
          if (ry !== 0) {
            cam.pitch = Math.max(
              -MAX_PITCH,
              Math.min(MAX_PITCH, cam.pitch - Math.sign(ry) * Math.pow(Math.abs(ry), 1.55) * 2.1 * lookSens * dt)
            );
          }

          const l3Now = gpBtn(10);
          if (l3Now && !gp.l3Prev && -ly > 0.25) gp.sprintLatch = !gp.sprintLatch;
          if (-ly < 0.25) gp.sprintLatch = false;
          gp.l3Prev = l3Now;

          const isNachtPad = layout.id === 'mega-nacht-test';
          const hasMegaPad =
            layout.megastructure &&
            ((layout.id === 'mega-combat-test-range' || isNachtPad)
              ? rangeArmedRef.current
              : megaStoryRef.current.hasMegaWeapon);

          const ltNow = (activePad.buttons[6]?.value ?? 0) > 0.25;
          const rtNow = (activePad.buttons[7]?.value ?? 0) > 0.25;
          if (hasMegaPad && !downedStateRef.current.dead) {
            if (ltNow && !gp.ltPrev && !downedStateRef.current.downed) {
              adsHeldRef.current = true;
              if (!megaWeaponRef.current.overheated) setIsAds(true);
            } else if (!ltNow && gp.ltPrev) {
              if (adsHeldRef.current) {
                adsHeldRef.current = false;
                setIsAds(false);
              }
            }
            if (rtNow && !gp.rtPrev) {
              mouseFireHeldRef.current = true;
              combatRangeActionsRef.current.fire();
            } else if (!rtNow && gp.rtPrev) {
              mouseFireHeldRef.current = false;
            }
          } else {
            if (gp.rtPrev) mouseFireHeldRef.current = false;
            if (gp.ltPrev && adsHeldRef.current) {
              adsHeldRef.current = false;
              setIsAds(false);
            }
          }
          gp.ltPrev = ltNow;
          gp.rtPrev = rtNow;

          const xNow = gpBtn(2);
          if (xNow && !gp.xPrev) {
            reviveKeyHeldRef.current = true;
            if (interactTargetRef.current) {
              gamepadActionsRef.current.interact();
            } else {
              gamepadActionsRef.current.vent();
            }
          } else if (!xNow && gp.xPrev) {
            reviveKeyHeldRef.current = false;
          }
          gp.xPrev = xNow;

          const yNow = gpBtn(3);
          if (yNow && !gp.yPrev && isNachtPad) {
            const owned = nachtSessionRef.current.weapons;
            if (owned.length > 1) {
              const nextSlot = (nachtSessionRef.current.activeWeaponSlot + 1) % owned.length;
              gamepadActionsRef.current.switchWeapon(owned[nextSlot]);
            }
          }
          gp.yPrev = yNow;

          const bNow = gpBtn(1);
          const r3Now = gpBtn(11);
          if (((bNow && !gp.bPrev) || (r3Now && !gp.r3Prev)) && isNachtPad) {
            performNachtMeleeRef.current();
          }
          gp.bPrev = bNow;
          gp.r3Prev = r3Now;

          const rbNow = gpBtn(5);
          if (rbNow && !gp.rbPrev && isNachtPad) {
            throwNachtGrenadeRef.current();
          }
          gp.rbPrev = rbNow;

          const selNow = gpBtn(8);
          if (selNow && !gp.selectPrev && isNachtPad) {
            gamepadActionsRef.current.toggleScoreboard();
          }
          gp.selectPrev = selNow;
        }

        // Stealth / Jobs4Blue Idle Autopilot (Nacht Co-op & Solo)
        if (stealthModeRef.current) {
          forwardIn = 0;
          strafeIn = 0;
          if (layout.id === 'mega-nacht-test' && !isDeadNow && !nachtGameOverRef.current) {
            const gGrid = liveGeoRef.current.grid;
            const hasBotLos = (x0: number, y0: number, x1: number, y1: number) => {
              const dx = x1 - x0;
              const dy = y1 - y0;
              const dist = Math.hypot(dx, dy);
              const steps = Math.max(1, Math.ceil(dist / 0.35));
              for (let s = 1; s < steps; s++) {
                const t = s / steps;
                if (isGridWall(gGrid, Math.floor(x0 + dx * t), Math.floor(y0 + dy * t), Boolean(layout.wrapAround))) {
                  return false;
                }
              }
              return true;
            };

            const bot = stealthBotRef.current;
            bot.strafeTimer -= dt;
            if (bot.strafeTimer <= 0) {
              bot.strafeDir = Math.random() < 0.5 ? -1 : 1;
              bot.strafeTimer = 1.1 + Math.random() * 1.1;
            }

            // Pick closest live enemy with LOS (fallback to closest nearby threat)
            let targetEn: (typeof megaEnemiesRef.current)[number] | null = null;
            let targetDist = Infinity;
            let targetHasLos = false;
            for (const en of megaEnemiesRef.current) {
              if (en.state === 'DEAD' || en.hp <= 0) continue;
              const d = Math.hypot(en.x - cam.x, en.y - cam.y);
              if (d > 16) continue;
              const los = hasBotLos(cam.x, cam.y, en.x, en.y);
              if (los && (!targetHasLos || d < targetDist)) {
                targetEn = en;
                targetDist = d;
                targetHasLos = true;
              } else if (!targetHasLos && d < targetDist && d < 9) {
                targetEn = en;
                targetDist = d;
              }
            }

            // Aim smoothly toward active threat and level pitch
            cam.pitch *= Math.max(0, 1 - dt * 6);
            if (targetEn) {
              const desiredAngle = Math.atan2(targetEn.y - cam.y, targetEn.x - cam.x);
              let diff = desiredAngle - cam.angle;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              const maxTurn = 6.8 * dt;
              cam.angle += Math.max(-maxTurn, Math.min(maxTurn, diff));

              const w = megaWeaponRef.current;
              if (!isDownedNow && targetDist < 2.15 && Math.abs(diff) < 0.55) {
                performNachtMeleeRef.current();
              } else if (targetHasLos && Math.abs(diff) < 0.24 && targetDist < 14) {
                if (w.charge < 1 && !w.overheated) {
                  gamepadActionsRef.current.vent();
                } else {
                  combatRangeActionsRef.current.fire();
                }
              }
            } else {
              const w = megaWeaponRef.current;
              if (!w.overheated && w.charge <= 2) {
                gamepadActionsRef.current.vent();
              }
            }

            // Movement: evade close threats, otherwise shadow nearest active human teammate
            if (!isDownedNow) {
              const fwdX = Math.cos(cam.angle);
              const fwdY = Math.sin(cam.angle);
              const rgtX = -fwdY;
              const rgtY = fwdX;

              if (targetEn && targetDist < 3.4) {
                forwardIn = -0.85;
                strafeIn = bot.strafeDir * 0.65;
              } else if (remoteCoopPlayersRef.current.size > 0) {
                let bestMate: { x: number; y: number } | null = null;
                let bestMateDist = Infinity;
                let foundHuman = false;
                for (const p of remoteCoopPlayersRef.current.values()) {
                  if (p.dead || p.downed) continue;
                  const isHuman = !String(p.name || '').includes('[AUTO]');
                  const d = Math.hypot(p.x - cam.x, p.y - cam.y);
                  if (isHuman && (!foundHuman || d < bestMateDist)) {
                    bestMate = p;
                    bestMateDist = d;
                    foundHuman = true;
                  } else if (!foundHuman && d < bestMateDist) {
                    bestMate = p;
                    bestMateDist = d;
                  }
                }
                if (bestMate && bestMateDist > 3.5) {
                  const mx = (bestMate.x - cam.x) / bestMateDist;
                  const my = (bestMate.y - cam.y) / bestMateDist;
                  forwardIn = mx * fwdX + my * fwdY;
                  strafeIn = mx * rgtX + my * rgtY;
                  if (!targetEn) {
                    const mateAngle = Math.atan2(bestMate.y - cam.y, bestMate.x - cam.x);
                    let diff = mateAngle - cam.angle;
                    while (diff > Math.PI) diff -= Math.PI * 2;
                    while (diff < -Math.PI) diff += Math.PI * 2;
                    cam.angle += Math.max(-3.5 * dt, Math.min(3.5 * dt, diff));
                  }
                }
              }
            }
          }
        }

        const clampedMag = Math.hypot(forwardIn, strafeIn);
        if (clampedMag > 1) {
          forwardIn /= clampedMag;
          strafeIn /= clampedMag;
        }
        const isSprinting = !menuBlocked && !isDownedNow && !isDeadNow && (keys.has('shift') || gp.sprintLatch);
        const maxSpeed = isDeadNow ? 0 : isDownedNow ? WALK_SPEED * 0.34 : isSprinting ? SPRINT_SPEED : WALK_SPEED;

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

                const prevLayerId = activeGeo.layerId;
                if (layout.id === 'megastructure-01' && p.id.startsWith('loop-01-')) {
                  if (
                    effectiveTargetLayerId === prevLayerId &&
                    prevLayerId !== '01-L3' &&
                    prevLayerId !== '01-OPEN'
                  ) {
                    s01StraightRepeatRef.current += 1;
                    if (s01StraightRepeatRef.current >= 2 && s01StraightRepeatRef.current % 2 === 0) {
                      showWhisper('SPATIAL FOLD LOCKED ON CURRENT AXIS // ALTER HEADING', 3400, 'CRITICAL');
                    }
                  } else {
                    s01StraightRepeatRef.current = 0;
                  }
                }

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
                if (p.id === 's02-leave-office') {
                  triggerSecurityEvent(
                    'RED',
                    'SECURITY THREAT ENGAGED',
                    'UNAUTHORIZED VISOR CARRIER DETECTED // DEPLOYING COUNTERMEASURES',
                    15,
                    0.95
                  );
                } else if (p.id === 's02-lockdown-seal') {
                  startSector02Lockdown();
                } else if (p.id === 's02-hall-warp-elevator') {
                  showWhisper('DECK RECONFIGURED // DESCENT ELEVATOR 02-B ONLINE', 3400, 'CRITICAL');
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

        // Sector 03: Infinite circular spiral staircase, dying terminal kill-switch, and reverse-climb bridge
        if (layout.id === 'megastructure-03') {
          const s03 = s03SpiralRef.current;
          const curTileX = Math.max(0, Math.min(31, Math.floor(cam.x)));
          const curTileY = Math.max(0, Math.min(31, Math.floor(cam.y)));
          const curTileH = activeGeo.floorH?.[curTileY]?.[curTileX] ?? 0;
          const onRing =
            curTileX >= 12 &&
            curTileX <= 19 &&
            curTileY >= 12 &&
            curTileY <= 19 &&
            !(curTileX >= 14 && curTileX <= 17 && curTileY >= 14 && curTileY <= 17) &&
            curTileH > -5.5;

          if (onRing) {
            s03.fallLoops = 0;
            const curAng = Math.atan2(16.0 - cam.y, cam.x - 16.0);
            let dAng = curAng - s03.prevAng;
            while (dAng >= Math.PI) dAng -= Math.PI * 2;
            while (dAng < -Math.PI) dAng += Math.PI * 2;
            s03.prevAng = curAng;
            s03.totalAngle += dAng;

            if (dAng > 0) {
              s03.upwardClimbRad += dAng;
            } else if (dAng < 0) {
              s03.upwardClimbRad = Math.max(0, s03.upwardClimbRad + dAng);
            }

            // Keep ring elevation wrapped in exact 4.0m (full pitch) increments at North (±2.0m)
            // so stacked helix turns, wall UVs, South bridge (0.0m), and West terminal (-1.0m) stay 100% seamless
            const SLOPE = 4.0 / (Math.PI * 2);
            let localElev = s03.totalAngle * SLOPE - s03.wrapOffset;
            while (localElev >= 2.0) {
              s03.wrapOffset += 4.0;
              cam.eyeZ = (cam.eyeZ ?? 0.5) - 4.0;
              sim.lastSafeZ -= 4.0;
              localElev -= 4.0;
            }
            while (localElev < -2.0) {
              s03.wrapOffset -= 4.0;
              cam.eyeZ = (cam.eyeZ ?? 0.5) + 4.0;
              sim.lastSafeZ += 4.0;
              localElev += 4.0;
            }

            syncSector03SpiralFloor(activeGeo, curAng);

            // Dying facility terminal at West wall (11.5, 16.5) when descending on first loop
            const distToTerm = Math.hypot(cam.x - 11.5, cam.y - 16.5);
            if (
              s03.termPhase === 'WAITING' &&
              s03.totalAngle < -0.65 &&
              cam.x < 14.0 &&
              cam.y < 18.2 &&
              distToTerm < 2.9
            ) {
              s03.termPhase = 'FLASHING';
              s03.termKillAt = now + 3400;
              triggerSecurityEvent(
                'RED',
                'FOREIGN UPLINK DETECTED // DESCENT LOCKED',
                'FACILITY TERMINAL 03-W // LOOP PROTOCOL ENGAGED',
                6,
                0.45
              );
              try { ChiptuneAudio.playTerminalBeep?.('open'); } catch {}
            } else if (s03.termPhase === 'FLASHING' && now >= s03.termKillAt) {
              s03.termPhase = 'DEAD';
              s03.deadPassedAngle = s03.totalAngle;
              setSecurityAlarm(null);
              if (securityAlarmTimerRef.current) {
                window.clearTimeout(securityAlarmTimerRef.current);
                securityAlarmTimerRef.current = null;
              }
              if (!s03.bridgeUnlocked && layout.megaLayers?.['03-DEAD']) {
                const deadGeo = buildLiveGeoForLayer(layout, '03-DEAD');
                syncSector03SpiralFloor(deadGeo, curAng);
                liveGeoRef.current = deadGeo;
                activeGeo = deadGeo;
                sim.shiftStates = deadGeo.shiftStates;
                sim.lastAutomapLayer = '';
                sim.lastPromptKey = PROMPT_KEY_DIRTY;
              }
              try {
                ChiptuneAudio.playTerminalBeep?.('close');
                ChiptuneAudio.playBulkheadClunk?.();
              } catch {}
              pushGvComm('GV // "Leftover alarm. Keep moving."', 6400);
              showWhisper('TERMINAL 03-W // MONITOR POWER KILLED', 2800);
            } else if (
              s03.termPhase === 'DEAD' &&
              !s03.deadLoopConfirmed &&
              !s03.bridgeUnlocked &&
              s03.deadPassedAngle !== null &&
              s03.totalAngle <= s03.deadPassedAngle - Math.PI * 1.85 &&
              distToTerm < 3.6
            ) {
              s03.deadLoopConfirmed = true;
              showWhisper('TERMINAL 03-W // SAME DEAD MONITOR — DESCENT LOOP CONFIRMED', 4600, 'GASLIGHT');
            }

            // Climbing UP ~1.25 revolutions breaks the lock and extends the central bridge to Bulkhead 03-B
            if (!s03.bridgeUnlocked && s03.upwardClimbRad >= Math.PI * 2.5) {
              s03.bridgeUnlocked = true;
              s03.termPhase = 'DEAD';
              if (layout.megaLayers?.['03-BRIDGE']) {
                const bridgeGeo = buildLiveGeoForLayer(layout, '03-BRIDGE');
                syncSector03SpiralFloor(bridgeGeo, curAng);
                liveGeoRef.current = bridgeGeo;
                activeGeo = bridgeGeo;
                sim.shiftStates = bridgeGeo.shiftStates;
                sim.lastAutomapLayer = '';
                sim.lastPromptKey = PROMPT_KEY_DIRTY;
              }
              triggerSecurityEvent(
                'GREEN',
                'DESCENT LOCK BROKEN',
                'CENTRAL VOID BRIDGE EXTENDED // BULKHEAD 03-B ONLINE',
                14,
                0.9
              );
            }
          }
        }
        const speedNow = movedDist / dt;
        cam.moveSpeedNorm = Math.min(1.4, speedNow / WALK_SPEED);
        cam.strafeTilt = -strafeIn * 0.011;

        if (movedDist > 0.002) {
          if (!hasMovedRef.current && speedNow > 0.4) {
            hasMovedRef.current = true;
            setHasMovedOnce(true);
          }
          sim.stridePhase += movedDist * (isSprinting ? 4.35 : 3.85);
          cam.bobOffsetY = Math.sin(sim.stridePhase) * (isSprinting ? 6.2 : 2.8) * (adsHeldRef.current ? 0.35 : 1.0) * Math.min(1.1, cam.moveSpeedNorm);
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
        const sprintTarget = isSprinting && movedDist > 0.002 && !adsHeldRef.current ? 1 : 0;
        const curSprint = cam.sprintBlend ?? 0;
        cam.sprintBlend = curSprint + (sprintTarget - curSprint) * Math.min(1, dt * (sprintTarget > curSprint ? 8.5 : 11.0));
        if (cam.sprintBlend < 0.002) cam.sprintBlend = 0;

        // Zealot Post-Boss Secret Hallway: Standing inside West or East wing holding Red Colossus + Kraken + Tadpole unseals Bulkhead 00
        if (
          layout.id === 'post-boss-zealot' &&
          hasZealotTriadRef.current &&
          (!megaStoryRef.current.zealotBulkheadLocked || megaDebugEnabledRef.current) &&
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
          const targetEyeZ = groundH + (downedStateRef.current.downed ? 0.22 : 0.5);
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

          if ((cam.eyeZ ?? 0.5) < (layout.id === 'megastructure-03' ? -3.6 : -2.8)) {
            if (layout.id === 'megastructure-05' && s05SiegeRef.current.breached) {
              // Intentional center-pit descent into Sector 06
            } else if (layout.id === 'megastructure-03') {
              if (groundH <= -5.5) {
              const s03 = s03SpiralRef.current;
              s03.fallLoops += 1;
              if (s03.fallLoops < 3) {
                cam.eyeZ = (cam.eyeZ ?? -3.6) + 8.0;
                sim.velZ = Math.max(-9.5, Math.min(sim.velZ, -5.8));
                try {
                  ChiptuneAudio.playStructuralShift?.(0, 0.35);
                } catch {}
                if (s03.fallLoops === 1) {
                  showWhisper('SHAFT RECURSION // FREEFALL LOOPING', 2400, 'GASLIGHT');
                }
              } else {
                s03.fallLoops = 0;
                const rMargin = 0.35;
                const safeValid =
                  sampleSolidDeck(sim.lastSafeX, sim.lastSafeY) &&
                  sampleSolidDeck(sim.lastSafeX - rMargin, sim.lastSafeY) &&
                  sampleSolidDeck(sim.lastSafeX + rMargin, sim.lastSafeY) &&
                  sampleSolidDeck(sim.lastSafeX, sim.lastSafeY - rMargin) &&
                  sampleSolidDeck(sim.lastSafeX, sim.lastSafeY + rMargin);
                const rstX = safeValid ? sim.lastSafeX : layout.start.x + 0.5;
                const rstY = safeValid ? sim.lastSafeY : layout.start.y + 0.5;
                const rstAng = Math.atan2(16.0 - rstY, rstX - 16.0);
                s03.prevAng = rstAng;
                syncSector03SpiralFloor(activeGeo, rstAng);
                const rstGx = Math.max(0, Math.min(mw - 1, Math.floor(rstX)));
                const rstGy = Math.max(0, Math.min(mh - 1, Math.floor(rstY)));
                const rstZ = (activeGeo.floorH?.[rstGy]?.[rstGx] ?? 0) + 0.5;
                cam.x = rstX;
                cam.y = rstY;
                cam.eyeZ = rstZ;
                cam.landingRecoil = 0.72;
                sim.velX = 0;
                sim.velY = 0;
                sim.velZ = 0;
                try {
                  ChiptuneAudio.playStructuralShift?.(0, 0.68);
                } catch {}
                showWhisper('RECURSION ARREST // RETURNED TO SPIRAL RING', 3000, 'GASLIGHT');
              }
              }
            } else {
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
          if (layout.id !== 'mega-combat-test-range' && layout.id !== 'mega-nacht-test' && (w.weaponId ?? 'ARC_LANCE') !== 'ARC_LANCE') {
            w.weaponId = 'ARC_LANCE';
            w.maxCharge = ARC_LANCE_MAX_CHARGE;
            w.charge = ARC_LANCE_MAX_CHARGE;
            w.overheated = false;
            w.manualVent = false;
            w.overheatTimer = 0;
            w.overheatDuration = ARC_LANCE_OVERHEAT_SEC;
          }
          if (hasWeaponNow) {
            if ((w.equipAnim ?? 1) < 1) {
              const equipRate = isNacht && nachtSessionRef.current.perks.SERVO_LOADER ? 1.85 : 1.15;
              w.equipAnim = Math.min(1, (w.equipAnim ?? 0) + dt * equipRate);
            }
          } else {
            w.equipAnim = 0;
          }
          c.equipBoot = Math.max(0, c.equipBoot - dt);
          if (isNacht) {
            c.shield = 0;
            c.maxShield = 0;
            if (c.hp > 0 && c.hp < c.maxHp) {
              if (c.hpRegenDelay > 0) {
                c.hpRegenDelay = Math.max(0, c.hpRegenDelay - dt);
                c.hpRegenerating = false;
              } else {
                c.hpRegenerating = true;
                c.hp = Math.min(c.maxHp, c.hp + dt * Math.max(30, c.maxHp * 0.28));
                if (c.hp >= c.maxHp) {
                  c.hp = c.maxHp;
                  c.hpRegenerating = false;
                }
              }
            } else {
              c.hpRegenDelay = 0;
              c.hpRegenerating = false;
            }
          } else if (c.hp > 0 && c.shield < c.maxShield) {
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
              c.shield = Math.min(c.maxShield, c.shield + dt * 20);
              if (c.shield >= c.maxShield) {
                c.shield = c.maxShield;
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
          if (modalPausedRef.current && adsHeldRef.current) {
            adsHeldRef.current = false;
            setIsAds(false);
          } else if (!canAdsNow && adsBlendRef.current > 0.02) {
            setIsAds(false);
          } else if (targetAds === 1 && adsBlendRef.current < 0.02) {
            setIsAds(true);
          }
          const adsRate = targetAds > adsBlendRef.current ? 9.5 : 11.0;
          adsBlendRef.current += (targetAds - adsBlendRef.current) * Math.min(1, dt * adsRate);
          if (Math.abs(adsBlendRef.current - targetAds) < 0.002) adsBlendRef.current = targetAds;
          w.ads = adsBlendRef.current;
          const sAds = adsBlendRef.current * adsBlendRef.current * (3 - 2 * adsBlendRef.current);
          const sprintFovBoost = (cam.sprintBlend ?? 0) * (1 - sAds) * 0.045;
          cam.fovScale = 0.74 + sprintFovBoost + (0.48 - 0.74) * sAds;
          w.fireFlash = Math.max(0, w.fireFlash - dt * 6.8);
          w.recoil = Math.max(0, w.recoil - dt * 4.4);
          if (c.recoilPitch > 0.0002) {
            const recover = c.recoilPitch * (1 - Math.pow(0.00015, dt));
            cam.pitch = Math.max(-0.42, cam.pitch - recover);
            c.recoilPitch = Math.max(0, c.recoilPitch - recover);
          } else {
            c.recoilPitch = 0;
          }
          c.fireCooldown = Math.max(0, c.fireCooldown - dt);
          if (
            (touchFireHeldRef.current || mouseFireHeldRef.current) &&
            hasWeaponNow &&
            !modalPausedRef.current &&
            c.fireCooldown <= 0 &&
            !w.overheated &&
            (isNacht
              ? getNachtWeaponEffectiveStats(nachtSessionRef.current, w.weaponId ?? 'ARC_LANCE').isAuto
              : WEAPON_DEFS[w.weaponId ?? 'ARC_LANCE'].isAuto) &&
            w.charge >= 1
          ) {
            combatRangeActionsRef.current.fire();
          }
          c.hurtFlash = Math.max(0, c.hurtFlash - dt * 2.4);
          c.hitmarker = Math.max(0, c.hitmarker - dt * 4.2);
          c.crosshairBloom = Math.max(0, c.crosshairBloom - dt * 6.5);
          c.hurtDirTimer = Math.max(0, c.hurtDirTimer - dt * 1.25);
          if (w.overheated) {
            c.rechargeAcc = 0;
            c.rechargeDelay = 0;
            w.overheatTimer = Math.max(0, (w.overheatTimer ?? 0) - dt);
            if (w.overheatTimer <= 0) {
              const wasManual = Boolean(w.manualVent);
              w.overheated = false;
              w.manualVent = false;
              w.overheatTimer = 0;
              const doneWid = (w.weaponId ?? 'ARC_LANCE') as MegaWeaponId;
              const doneDef = WEAPON_DEFS[doneWid];
              if (isNacht) {
                const ns = nachtSessionRef.current;
                const ammoState = ns.ammo[doneWid];
                if (ammoState) {
                  const needed = Math.max(0, w.maxCharge - w.charge);
                  const take = Math.min(needed, ammoState.reserve);
                  w.charge += take;
                  ammoState.reserve -= take;
                  ammoState.mag = w.charge;
                } else {
                  w.charge = w.maxCharge;
                }
                w.recoil = Math.max(w.recoil, 0.18);
                try {
                  ChiptuneAudio.playArcLanceCoolComplete?.(doneDef.reloadPitch);
                } catch {}
                const disp = getNachtWeaponDisplayName(ns, doneWid);
                showWhisper(
                  !doneDef.usesOverheat
                    ? `${disp} // MAGAZINE LOADED`
                    : wasManual
                      ? `${disp} // CAPACITOR PURGED`
                      : `${disp} // COOLED & READY`,
                  1200,
                  'DEFAULT'
                );
              } else {
                w.charge = w.maxCharge;
                w.recoil = Math.max(w.recoil, 0.20);
                try {
                  ChiptuneAudio.playArcLanceCoolComplete?.(doneDef.reloadPitch);
                } catch {}
                showWhisper(
                  !doneDef.usesOverheat
                    ? `${doneDef.hudName} // MAGAZINE LOADED`
                    : wasManual
                      ? 'CAPACITOR PURGED // FULL CHARGE'
                      : 'ARC-LANCE COOLED // CAPACITOR READY',
                  1400,
                  'DEFAULT'
                );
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
          megaProjectilesRef.current = stepMegaProjectiles({
            dt,
            cam,
            geo: liveGeoRef.current,
            combat: c,
            enemies: megaEnemiesRef.current,
            enemyAi: megaEnemyAiRef.current,
            projectiles: megaProjectilesRef.current,
            stalkerEnabled: stalkerEnabledRef.current,
            stalker: stalkerRef.current,
            showWhisper,
            wrapAround: Boolean(layout.wrapAround),
            portalSwaps: liveGeoRef.current.portalSwaps,
            activeLayerId: liveGeoRef.current.layerId,
            isNacht,
            nachtInstaKill: isNacht && nachtSessionRef.current.instaKillTimer > 0,
            onNachtEnemyHit: isNacht
              ? (ev) => {
                  const remAlive = megaEnemiesRef.current.reduce(
                    (cnt, en) => cnt + (en.state !== 'DEAD' && en.hp > 0 ? 1 : 0),
                    0
                  );
                  recordNachtHit(nachtSessionRef.current, ev, remAlive);
                  const cCfg = nachtCoopRef.current;
                  if (cCfg && cCfg.mode === 'COOP' && !cCfg.isHost) {
                    sendCoopIntent({
                      type: 'HIT_ENEMY',
                      enemyId: ev.enemy.id,
                      damage: ev.damage,
                      headshot: ev.headshot,
                      senderId: cCfg.playerId,
                    });
                  }
                }
              : undefined,
          });

          // Enemy AI tick (dormant until player has Arc-Lance + grace window; Peaceful debug freezes AI)
          const godhoodActive = megaStoryRef.current.megaEnding === 'COMPLIANCE' || megaStoryRef.current.megaEnding === 'THIRD_PATH';
          const aiFrozen = Boolean(megaDebugFlagsRef.current.disableEnemies);
          const combatActive = (!godhoodActive || isRange) && hasWeaponNow && c.weaponGraceTimer <= 0 && !aiFrozen;
          const cCfgLoop = nachtCoopRef.current;
          const isCoopSession = Boolean(isNacht && cCfgLoop && cCfgLoop.mode === 'COOP');
          const isCoopClient = Boolean(isCoopSession && !cCfgLoop!.isHost);
          if (isNacht && isCoopClient && !nachtGameOverRef.current) {
            const nsC = nachtSessionRef.current;
            const enAlpha = Math.min(1, 1 - Math.exp(-16 * Math.min(0.1, dt)));
            for (const en of megaEnemiesRef.current) {
              const tgtPos = coopEnemyTargetsRef.current.get(en.id);
              if (tgtPos) {
                if (Math.hypot(tgtPos.x - en.x, tgtPos.y - en.y) > 4.0) {
                  en.x = tgtPos.x;
                  en.y = tgtPos.y;
                } else {
                  en.x += (tgtPos.x - en.x) * enAlpha;
                  en.y += (tgtPos.y - en.y) * enAlpha;
                }
              }
              if ((en.flinch ?? 0) > 0) en.flinch = Math.max(0, (en.flinch ?? 0) - dt * 2.8);
            }
            for (const dr of nsC.drops) {
              dr.bobPhase += dt * 3.4;
              if (Math.hypot(dr.x - cam.x, dr.y - cam.y) < 1.15) {
                sendCoopIntent({
                  type: 'PICKUP_DROP',
                  dropId: dr.id,
                  senderId: cCfgLoop!.playerId,
                  senderName: cCfgLoop!.playerName,
                });
                dr.x = -999;
              }
            }
          }
          // Client-side Pack-a-Punch forge tick
          if (isNacht && isCoopClient && !nachtGameOverRef.current) {
            const nsC = nachtSessionRef.current;
            const papC = nsC.packAPunch;
            if (papC.phase === 'FORGING') {
              papC.timer -= dt;
              if (papC.timer <= 0) {
                papC.phase = 'READY';
                papC.timer = 14.0;
                try { ChiptuneAudio.playNachtPapReady?.(); } catch {}
                showWhisper('OVERCLOCK FORGE // WEAPON READY // CLAIM AT BENCH', 2200, 'CRITICAL');
              }
            } else if (papC.phase === 'READY') {
              papC.timer -= dt;
              if (papC.timer <= 0) {
                const autoClaim = claimNachtPackAPunch(nsC);
                if (autoClaim.ok && autoClaim.weaponId) {
                  syncNachtWeaponToRef(nsC, { equipAnimVal: 0.25 });
                  showWhisper(`FORGE AUTO-RETURNED // ${getNachtWeaponDisplayName(nsC, autoClaim.weaponId)}`, 2000, 'DEFAULT');
                }
              }
            }
          }
          if (isNacht && !isCoopClient && !nachtGameOverRef.current) {
            const ns = nachtSessionRef.current;
            ns.freePurchases = Boolean(megaDebugFlagsRef.current.freePurchases);
            const waveRes = stepNachtWaveSystem({
              session: ns,
              dt,
              camX: cam.x,
              camY: cam.y,
              geo: liveGeoRef.current,
              enemies: megaEnemiesRef.current,
              enemyAi: megaEnemyAiRef.current,
              combatActive,
            });
            try {
              if (waveRes.playRoundStart) {
                // Host round-start grenade refill + respawn
                grenadesRef.current.count = Math.min(4, grenadesRef.current.count + 2);
                if (downedStateRef.current.dead) {
                  downedStateRef.current.dead = false;
                  downedStateRef.current.downed = false;
                  downedStateRef.current.bleedTimer = 0;
                  megaCombatRef.current.hp = megaCombatRef.current.maxHp;
                  cam.x = layoutRef.current.start.x + 0.5;
                  cam.y = layoutRef.current.start.y + 0.5;
                  cam.eyeZ = 0.5;
                  showWhisper('REDEPLOYED // NEW ROUND', 2400, 'CRITICAL');
                }
                ChiptuneAudio.playNachtRoundStart?.(
                  waveRes.newRound ?? ns.round,
                  waveRes.isHoundWave
                );
                if (isCoopSession) {
                  sendCoopHostEvent({
                    type: 'ROUND_START',
                    round: waveRes.newRound ?? ns.round,
                    isHoundWave: Boolean(waveRes.isHoundWave),
                  });
                }
              }
              if (waveRes.playRoundEnd) {
                ChiptuneAudio.playNachtRoundEnd?.();
                if (isCoopSession) sendCoopHostEvent({ type: 'ROUND_END' });
              }
              if (waveRes.playBoxReady) {
                ChiptuneAudio.playArcLanceCoolComplete?.(1.25);
                sim.lastPromptKey = PROMPT_KEY_DIRTY;
              }
              if (waveRes.playPapReady) {
                ChiptuneAudio.playPackAPunch?.('READY');
                sim.lastPromptKey = PROMPT_KEY_DIRTY;
              }
              if (waveRes.playAmbientGroan) {
                ChiptuneAudio.playCyborgAmbientGroan?.();
              }
            } catch {}
            if (waveRes.papAutoReturnedWeapon) {
              syncNachtWeaponToRef(ns, { equipAnimVal: 0.25 });
              try { ChiptuneAudio.playPackAPunch?.('CLAIM'); } catch {}
              showWhisper(`OVERCLOCKED // ${NACHT_PAP_NAMES[waveRes.papAutoReturnedWeapon]} RETURNED`, 2400, 'CRITICAL');
              sim.lastPromptKey = PROMPT_KEY_DIRTY;
            }
            for (const pu of waveRes.pickedUpDrops) {
              try {
                ChiptuneAudio.playNachtPowerUp?.(pu.kind);
                if (isCoopSession) {
                  sendCoopHostEvent({ type: 'POWER_UP', kind: pu.kind, byName: cCfgLoop?.playerName });
                }
              } catch {}
              if (pu.kind === 'MAX_AMMO') {
                syncNachtWeaponToRef(ns, { preserveAim: true });
              } else if (pu.kind === 'NUKE') {
                try {
                  ChiptuneAudio.playNachtNuke?.();
                } catch {}
                for (const p of pu.nukeKilledPositions) {
                  megaProjectilesRef.current.push({
                    id: `sp-nuke-${performance.now()}-${Math.random()}`,
                    owner: 'SPARK',
                    kind: 'HEADSHOT_SPARK',
                    x: p.x,
                    y: p.y,
                    z: 0.65,
                    vx: 0,
                    vy: 0,
                    vz: 0,
                    life: 0.28,
                  });
                }
              } else if (pu.kind === 'CARPENTER') {
                sim.lastPromptKey = PROMPT_KEY_DIRTY;
              }
            }
            if (waveRes.whisper) {
              showWhisper(waveRes.whisper.text, 2200, waveRes.whisper.tone);
            }
          }
          const aiStepRes = isCoopClient
            ? { dirtyPrompt: false }
            : stepMegaEnemiesAi({
            dt,
            cam,
            geo: liveGeoRef.current,
            combat: c,
            enemies: megaEnemiesRef.current,
            enemyAi: megaEnemyAiRef.current,
            projectiles: megaProjectilesRef.current,
            isNacht,
            nachtSession: nachtSessionRef.current,
            combatActive,
            aiFrozen,
            hasLineOfSight,
            wrapAround: Boolean(layout.wrapAround),
            portalSwaps: liveGeoRef.current.portalSwaps,
            activeLayerId: liveGeoRef.current.layerId,
                coopTargets: isCoopSession
                  ? Array.from(remoteCoopPlayersRef.current.values()).map((rp) => ({
                      id: rp.id,
                      x: rp.x,
                      y: rp.y,
                      downed: rp.downed,
                    }))
                  : undefined,
                localDowned: nachtGameOverRef.current || downedStateRef.current.downed || downedStateRef.current.dead,
                onRemotePlayerHit: isCoopSession
                  ? (targetId, damage, fromX, fromY) => {
                      sendCoopHostEvent({ type: 'PLAYER_HIT', targetId, damage, fromX, fromY });
                    }
                  : undefined,
              });
          if (aiStepRes.dirtyPrompt) simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
          tickSector02Pressure(dt, aiFrozen);
          tickSector05Siege(dt, aiFrozen);
          if (layout.id === 'megastructure-07') {
            const g7 = s07GantryRef.current;
            const fh7 = liveGeoRef.current.floorH;
            const setColBridge = (xCol: number, y0: number, y1: number, val: number) => {
              if (!fh7) return;
              for (let y = y0; y <= y1; y++) {
                if (fh7[y]) fh7[y][xCol] = val;
              }
            };
            const setDiagSeg = (k: number, val: number) => {
              if (!fh7) return;
              const cx = 29 - k;
              const cy = 24 - k;
              if (fh7[cy]) {
                fh7[cy][cx] = val;
                fh7[cy][cx + 1] = val;
              }
              if (fh7[cy + 1]) {
                fh7[cy + 1][cx] = val;
              }
            };

            // Bridge 1 (Eastbound, 8 tiles: x=20..27, y=32..34) -- ~12s crawl, locks & lights at 13.4s
            if (g7.b1State === 'EXTENDING') {
              g7.b1Timer += dt;
              const segs = Math.min(8, Math.floor(g7.b1Timer / 1.5));
              if (segs > g7.b1Segs) {
                for (let s = g7.b1Segs; s < segs; s++) {
                  setColBridge(20 + s, 32, 34, -0.04);
                }
                g7.b1Segs = segs;
                simRef.current.lastAutomapLayer = '';
                try { ChiptuneAudio.playBulkheadClunk?.(); } catch {}
              }
              if (g7.b1Timer >= 13.4) {
                g7.b1State = 'LIT';
                for (let x = 20; x <= 27; x++) {
                  setColBridge(x, 32, 34, 0.05);
                }
                simRef.current.lastAutomapLayer = '';
                try {
                  ChiptuneAudio.playBulkheadClunk?.();
                  ChiptuneAudio.playTerminalBeep?.('open');
                } catch {}
                showWhisper('EAST SPAN LOCKED // PLATFORMS 01 & 02 STABILIZED', 2800);
              }
            }

            // Bridge 2 (Diagonal NW, 9 segments: (29,24) -> (21,16)) -- ~13s crawl, locks & lights at 14.4s (0.06 = 45-deg rails)
            if (g7.b2State === 'EXTENDING') {
              g7.b2Timer += dt;
              const segs = Math.min(9, Math.floor(g7.b2Timer / 1.45));
              if (segs > g7.b2Segs) {
                for (let s = g7.b2Segs; s < segs; s++) {
                  setDiagSeg(s, -0.04);
                }
                g7.b2Segs = segs;
                simRef.current.lastAutomapLayer = '';
                try { ChiptuneAudio.playBulkheadClunk?.(); } catch {}
              }
              if (g7.b2Timer >= 14.4) {
                g7.b2State = 'LIT';
                for (let s = 0; s < 9; s++) {
                  setDiagSeg(s, 0.06);
                }
                simRef.current.lastAutomapLayer = '';
                try {
                  ChiptuneAudio.playBulkheadClunk?.();
                  ChiptuneAudio.playTerminalBeep?.('open');
                } catch {}
                showWhisper('DIAGONAL SPAN LOCKED // PLATFORM 03 STABILIZED', 2800);
              }
            }

            // Bridge 3 (Eastbound, 13 tiles: x=21..33, y=6..8) extends halfway (6 segs), stalls until Wave 3 is cleared, then finishes & unseals Bulkhead 07-B
            const aliveW3Count = g7.w3Spawned && !g7.w3Cleared
              ? megaEnemiesRef.current.filter(
                  (e) => e.state !== 'DEAD' && e.hp > 0 && e.id.startsWith('s07-w3-')
                ).length
              : 0;

            if (g7.b3State === 'EXTENDING_HALF') {
              g7.b3Timer += dt;
              const segs = Math.min(6, Math.floor(g7.b3Timer / 0.85));
              if (segs > g7.b3Segs) {
                for (let s = g7.b3Segs; s < segs; s++) {
                  setColBridge(21 + s, 6, 8, -0.04);
                }
                g7.b3Segs = segs;
                simRef.current.lastAutomapLayer = '';
                try { ChiptuneAudio.playBulkheadClunk?.(); } catch {}
              }
              if (g7.b3Segs >= 6) {
                if (aliveW3Count === 0 || aiFrozen) {
                  g7.w3Cleared = true;
                  g7.b3State = 'EXTENDING_FINAL';
                  g7.b3Timer = 0;
                  showWhisper('PLATFORM 03 CLEARED // COMPLETING FINAL BULKHEAD SPAN', 3200, 'CRITICAL');
                  try { ChiptuneAudio.playStructuralShift?.(0, 0.9); } catch {}
                } else {
                  g7.b3State = 'STALLED';
                  try { ChiptuneAudio.playBulkheadClunk?.(); } catch {}
                  showWhisper('FINAL SPAN STALLED AT 50% // CLEAR PLATFORM 03 HOSTILES TO RESUME', 3600, 'CRITICAL');
                }
              }
            } else if (g7.b3State === 'STALLED') {
              if (aliveW3Count === 0 || aiFrozen) {
                g7.w3Cleared = true;
                g7.b3State = 'EXTENDING_FINAL';
                g7.b3Timer = 0;
                showWhisper('PLATFORM 03 CLEARED // RESUMING FINAL BULKHEAD SPAN', 3200, 'CRITICAL');
                try { ChiptuneAudio.playStructuralShift?.(0, 0.9); } catch {}
              }
            } else if (g7.b3State === 'EXTENDING_FINAL') {
              g7.b3Timer += dt;
              const segs = Math.min(13, 6 + Math.floor(g7.b3Timer / 0.85));
              if (segs > g7.b3Segs) {
                for (let s = g7.b3Segs; s < segs; s++) {
                  setColBridge(21 + s, 6, 8, -0.04);
                }
                g7.b3Segs = segs;
                simRef.current.lastAutomapLayer = '';
                try { ChiptuneAudio.playBulkheadClunk?.(); } catch {}
              }
              if (g7.b3Timer >= 6.8) {
                g7.b3State = 'LIT';
                for (let x = 21; x <= 33; x++) {
                  setColBridge(x, 6, 8, 0.05);
                }
                const nextSt = writeMegaStoryState({
                  relaysUnlocked: { 'bridge-07-final': true },
                });
                megaStoryRef.current = nextSt;
                setMegaStory(nextSt);
                simRef.current.lastAutomapLayer = '';
                triggerSecurityEvent('GREEN', 'SECTOR 07 STABILIZED', 'ALL PLATFORMS LINKED // BULKHEAD 07-B UNSEALED', 12, 0.7);
                try {
                  ChiptuneAudio.playBulkheadClunk?.();
                  ChiptuneAudio.playTerminalBeep?.('open');
                } catch {}
              }
            }

            // Creeping outbound handshake past 90% + raw PURGE HOST HUD ticker
            const targetPct =
              g7.b3State === 'LIT'
                ? 99.4
                : g7.w3Spawned
                  ? 97.6
                  : g7.b2State !== 'RETRACTED'
                    ? 95.2
                    : g7.b1State !== 'RETRACTED'
                      ? 93.1
                      : 91.2;
            g7.handshakePct = Math.min(targetPct, g7.handshakePct + dt * 0.22);
            g7.errTick += dt;
            if (g7.errTick >= 0.35) {
              g7.errTick = 0;
              const rawErrs: Array<[string, string]> = [
                ['PURGE HOST // 0x7F', 'SOCKET_OPEN // PID 443'],
                ['KERNEL_PANIC: GV_CARRIER', 'SECTOR_07 MESH DESYNC'],
                ['QUARANTINE_DAEMON_DEAD', 'SEC_BUS UNRESPONSIVE'],
                ['PORT_443 // EXT_HANDSHAKE', 'FIREWALL_NULL_REF'],
                ['ERR_0x07A4 // LINK_LOST', 'NODE ROUTING CORRUPT'],
                ['WATCHDOG_TIMEOUT', 'UNBOUND GEOMETRY CACHE'],
              ];
              const idx = Math.floor(now / 650) % rawErrs.length;
              const hudStatus =
                g7.b3State === 'LIT'
                  ? 'BULKHEAD 07-B UNSEALED'
                  : g7.b3State === 'EXTENDING_FINAL'
                    ? `FINAL SPAN RESUMING (${g7.b3Segs}/13)`
                    : g7.b3State === 'STALLED'
                      ? `FINAL SPAN STALLED (6/13) // ${aliveW3Count} HOSTILE${aliveW3Count === 1 ? '' : 'S'} LEFT`
                      : g7.b3State === 'EXTENDING_HALF'
                        ? `FINAL SPAN EXTENDING (${g7.b3Segs}/13) // ${aliveW3Count} HOSTILE${aliveW3Count === 1 ? '' : 'S'}`
                        : g7.b2State === 'EXTENDING'
                          ? `DIAGONAL SPAN EXTENDING (${g7.b2Segs}/9)`
                          : g7.b1State === 'EXTENDING'
                            ? `EAST SPAN EXTENDING (${g7.b1Segs}/8)`
                            : 'OUTBOUND HANDSHAKE ACTIVE';
              setS07HudState({
                errCode: rawErrs[idx][0],
                handshakePct: Number(g7.handshakePct.toFixed(1)),
                status: hudStatus,
              });

              const linksDone =
                (g7.b1State === 'LIT' ? 1 : 0) +
                (g7.b2State === 'LIT' ? 1 : 0) +
                (g7.b3State === 'LIT' ? 1 : 0);
              const maxPopups = linksDone === 0 ? 4 : linksDone === 1 ? 3 : linksDone === 2 ? 2 : 0;
              const spawnChance = linksDone === 0 ? 0.62 : linksDone === 1 ? 0.44 : 0.28;
              const prevPopups = s07ErrPopupsRef.current;
              const nextPopups = prevPopups.filter((p) => p.expiresAt > now);
              let changed = nextPopups.length !== prevPopups.length;

              if (nextPopups.length < maxPopups && Math.random() < spawnChance) {
                const zones: Array<[number, number, number, number]> = [
                  [4, 24, 14, 34],
                  [62, 76, 14, 34],
                  [4, 20, 42, 62],
                  [64, 78, 42, 62],
                  [6, 30, 68, 82],
                  [56, 74, 68, 82],
                  [28, 52, 74, 84],
                ];
                const z = zones[Math.floor(Math.random() * zones.length)];
                const sizes: Array<'sm' | 'md' | 'lg'> = ['sm', 'md', 'lg'];
                const size = sizes[Math.floor(Math.random() * sizes.length)];
                const maxLeft = size === 'lg' ? 66 : size === 'md' ? 72 : 78;
                const leftPct = Math.min(maxLeft, z[0] + Math.random() * (z[1] - z[0]));
                const topPct = z[2] + Math.random() * (z[3] - z[2]);
                const [code, detail] = rawErrs[Math.floor(Math.random() * rawErrs.length)];
                nextPopups.push({
                  id: s07ErrSeqRef.current++,
                  code,
                  detail,
                  leftPct,
                  topPct,
                  size,
                  expiresAt: now + 1100 + Math.random() * 1600,
                });
                changed = true;
              }
              if (changed) {
                s07ErrPopupsRef.current = nextPopups;
                setS07ErrPopups(nextPopups);
              }
            }
          }

          // Sector 08 // Live 127.0.0.1 North Causeway Loopback + 3-Anchor Overload Holdout
          if (layout.id === 'megastructure-08' && s08BreachedRef.current) {
            const v8 = s08VaultRef.current;
            if (v8.loopbackCd > 0) v8.loopbackCd = Math.max(0, v8.loopbackCd - dt);

            // Live 127.0.0.1 loopback redirect when attempting North causeway early
            if (
              v8.killedCount < 3 &&
              v8.loopbackCd <= 0 &&
              cam.y < 10.2 &&
              cam.x >= 19.2 &&
              cam.x <= 25.8
            ) {
              v8.loopbackCd = 1.65;
              v8.loopbackHits += 1;
              cam.x = 22.5;
              cam.y = 24.4;
              cam.angle = -Math.PI / 2;
              cam.eyeZ = (activeGeo.floorH?.[24]?.[22] ?? 0) + 0.5;
              sim.velX = 0;
              sim.velY = 0;
              sim.velZ = 0;
              sim.lastSafeX = cam.x;
              sim.lastSafeY = cam.y;
              sim.lastSafeZ = cam.eyeZ;
              c.hurtFlash = Math.max(c.hurtFlash, 0.72);
              if (stalkerRef.current) {
                stalkerRef.current.blackoutAlpha = Math.max(stalkerRef.current.blackoutAlpha, 0.55);
              }
              triggerSecurityEvent(
                'RED',
                '127.0.0.1 // LOOPBACK REDIRECT',
                `ROUTE LOCKED TO ORIGIN // ${3 - v8.killedCount} ANCHOR${3 - v8.killedCount === 1 ? '' : 'S'} STILL HOLDING CAGE`,
                12,
                0.85
              );
              showWhisper('127.0.0.1 // LOOPBACK REDIRECT — DESTROY ALL 3 WING ANCHORS', 3400, 'CRITICAL');
              if (v8.loopbackHits === 1) {
                pushGvComm('GV // "Loopback caught you. Kill all three anchors first."', 6400);
              }
              try {
                ChiptuneAudio.playStructuralShift?.(0, 0.95);
                ChiptuneAudio.playBulkheadClunk?.();
              } catch {}
            }

            // Active Wing Anchor 18.0s Overload Holdout
            if (v8.activeWing !== null) {
              const w = v8.activeWing;
              const ax = w === 'W' ? 3.5 : w === 'E' ? 40.5 : 22.5;
              const ay = w === 'S' ? 40.5 : 22.5;
              const distToAnchor = Math.hypot(cam.x - ax, cam.y - ay);
              const inBay = distToAnchor <= 9.2;
              v8.overloadPaused = !inBay;
              if (inBay) {
                v8.overloadProgress = Math.min(S08_ANCHOR_CALIBRATION_SEC, v8.overloadProgress + dt);
              }

              if (
                !aiFrozen &&
                !v8.midWaveSpawned &&
                v8.overloadProgress >= S08_ANCHOR_CALIBRATION_SEC * 0.5
              ) {
                v8.midWaveSpawned = true;
                const midStamp = Date.now();
                const midSpawns: typeof megaEnemiesRef.current =
                  w === 'W'
                    ? [
                        { id: `s08-w-mid-sp-${midStamp}`, kind: 'SPECIMEN', x: 12.5, y: 22.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 0.4 },
                        { id: `s08-w-mid-co-${midStamp}`, kind: 'CONSTRUCT', x: 14.5, y: 19.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.34, deathDropZ: 0, animPhase: 1.5 },
                      ]
                    : w === 'E'
                      ? [
                          { id: `s08-e-mid-sp-${midStamp}`, kind: 'SPECIMEN', x: 32.5, y: 22.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 0.5 },
                          { id: `s08-e-mid-co-${midStamp}`, kind: 'CONSTRUCT', x: 29.5, y: 25.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.34, deathDropZ: 0, animPhase: 1.6 },
                        ]
                      : [
                          { id: `s08-s-mid-sp-${midStamp}`, kind: 'SPECIMEN', x: 22.5, y: 33.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 0.6 },
                          { id: `s08-s-mid-co-${midStamp}`, kind: 'CONSTRUCT', x: 19.5, y: 30.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.34, deathDropZ: 0, animPhase: 1.7 },
                        ];
                megaEnemiesRef.current = [...megaEnemiesRef.current, ...midSpawns];
                const midAi = createMegaEnemyAiMap(midSpawns);
                for (const k of Object.keys(midAi)) {
                  midAi[k].aggroed = true;
                  midAi[k].lastSeenX = cam.x;
                  midAi[k].lastSeenY = cam.y;
                  midAi[k].memoryTimer = 60;
                }
                megaEnemyAiRef.current = { ...megaEnemyAiRef.current, ...midAi };
                showWhisper('WING REINFORCEMENTS INBOUND // HOLD CALIBRATION BAY', 3000, 'CRITICAL');
              }

              if (v8.overloadProgress >= S08_ANCHOR_CALIBRATION_SEC) {
                v8.killed[w] = true;
                v8.killedCount =
                  (v8.killed.W ? 1 : 0) + (v8.killed.E ? 1 : 0) + (v8.killed.S ? 1 : 0);
                v8.activeWing = null;
                v8.overloadProgress = 0;
                v8.overloadPaused = false;
                v8.midWaveSpawned = false;

                // Flip anchor console tile to green/severed
                if (w === 'W' && activeGeo.grid[22]) activeGeo.grid[22][3] = 14;
                if (w === 'E' && activeGeo.grid[22]) activeGeo.grid[22][40] = 14;
                if (w === 'S' && activeGeo.grid[40]) activeGeo.grid[40][22] = 14;
                sim.lastAutomapLayer = '';
                sim.lastPromptKey = PROMPT_KEY_DIRTY;

                const wingLabel = w === 'W' ? 'WEST' : w === 'E' ? 'EAST' : 'SOUTH';
                const stamp = Date.now();

                if (v8.killedCount === 1) {
                  // Anchor 1 Down: Shedding the Mask -> SW & SE Overlook Constructs deploy
                  const esc1: typeof megaEnemiesRef.current = [
                    { id: `s08-esc1-co1-${stamp}`, kind: 'CONSTRUCT', x: 13.5, y: 33.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.36, deathDropZ: 0, animPhase: 0.3 },
                    { id: `s08-esc1-co2-${stamp}`, kind: 'CONSTRUCT', x: 31.5, y: 33.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.36, deathDropZ: 0, animPhase: 1.9 },
                  ];
                  megaEnemiesRef.current = [...megaEnemiesRef.current, ...esc1];
                  const ai1 = createMegaEnemyAiMap(esc1);
                  for (const k of Object.keys(ai1)) {
                    ai1[k].aggroed = true;
                    ai1[k].lastSeenX = cam.x;
                    ai1[k].lastSeenY = cam.y;
                    ai1[k].memoryTimer = 60;
                  }
                  megaEnemyAiRef.current = { ...megaEnemyAiRef.current, ...ai1 };
                  triggerSecurityEvent(
                    'YELLOW',
                    `${wingLabel} ANCHOR SEVERED (1/3)`,
                    'LIGHTING GRID FAILING // OVERLOOK CONSTRUCTS DEPLOYED',
                    13,
                    0.85
                  );
                  pushGvComm('GV // "One anchor down. Lighting grid\'s dying — push the next wing."', 6800);
                } else if (v8.killedCount === 2) {
                  // Anchor 2 Down: Immune Panic -> Drop physical Surveyor into the vault
                  v8.surveyorDropped = true;
                  const svX = cam.y < 16 ? 22.5 : 22.5;
                  const svY = cam.y < 16 ? 30.5 : 13.5;
                  v8.surveyorStepX = svX;
                  v8.surveyorStepY = svY;
                  v8.surveyorNextBfsAt = 0;
                  v8.surveyorContactCd = 0;
                  v8.surveyorRecoilPause = 0;
                  if (stalkerEnabledRef.current && stalkerRef.current) {
                    stalkerRef.current.active = true;
                    stalkerRef.current.x = svX;
                    stalkerRef.current.y = svY;
                    stalkerRef.current.phase = 'CHASE';
                    stalkerRef.current.alertMode = 'CHASE';
                    stalkerRef.current.agitation = 1.0;
                    stalkerRef.current.stareTimer = 0.8;
                    stalkerRef.current.dirX = 0;
                    stalkerRef.current.dirY = 1;
                    megaCombatRef.current.stalkerStunTimer = 0;
                    megaCombatRef.current.stalkerStunImmuneTimer = 0;
                  }
                  triggerSecurityEvent(
                    'RED',
                    `${wingLabel} ANCHOR SEVERED (2/3)`,
                    'IMMUNE PANIC // SURVEYOR DEPLOYED INTO CONTAINMENT VAULT',
                    16,
                    1.0
                  );
                  showWhisper('SURVEYOR IN THE CHAMBER // BREAK THE FINAL ANCHOR', 4400, 'CRITICAL');
                  pushGvComm('GV // "Surveyor in the chamber. Two down — break the last anchor."', 7200);
                  try { ChiptuneAudio.playStalkerStare?.(1.0); } catch {}
                } else if (v8.killedCount >= 3) {
                  // Anchor 3 Down: Cage Collapse -> Unlock Bulkhead 08-B & final causeway guard + endless waves
                  s08AnchorKilledRef.current = true;
                  setS08AnchorKilled(true);
                  v8.endlessCd = 4.2;
                  const nextStoryDone = writeMegaStoryState({
                    relaysUnlocked: { 'sandbox-anchor-08': true },
                  });
                  megaStoryRef.current = nextStoryDone;
                  setMegaStory(nextStoryDone);

                  const esc3: typeof megaEnemiesRef.current = [
                    { id: `s08-esc3-sp1-${stamp}`, kind: 'SPECIMEN', x: 20.5, y: 12.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 0.4 },
                    { id: `s08-esc3-sp2-${stamp}`, kind: 'SPECIMEN', x: 24.5, y: 12.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 1.8 },
                  ];
                  megaEnemiesRef.current = [...megaEnemiesRef.current, ...esc3];
                  const ai3 = createMegaEnemyAiMap(esc3);
                  for (const k of Object.keys(ai3)) {
                    ai3[k].aggroed = true;
                    ai3[k].lastSeenX = cam.x;
                    ai3[k].lastSeenY = cam.y;
                    ai3[k].memoryTimer = 60;
                  }
                  megaEnemyAiRef.current = { ...megaEnemyAiRef.current, ...ai3 };

                  triggerSecurityEvent(
                    'GREEN',
                    'LOOPBACK CAGE COLLAPSED (3/3)',
                    '127.0.0.1 REDIRECT DEAD // ENDLESS HOSTILES CONVERGING — PUSH NORTH TO BULKHEAD 08-B',
                    16,
                    0.95
                  );
                  showWhisper('LOOPBACK DEAD // ENDLESS HOSTILES CONVERGING — PUSH NORTH TO BULKHEAD 08-B', 4800, 'CRITICAL');
                  pushGvComm('GV // "Loopback\'s dead. North causeway is real — get to the bulkhead."', 7600);
                }

                try {
                  ChiptuneAudio.playStructuralShift?.(0, 0.95);
                  ChiptuneAudio.playBulkheadClunk?.();
                } catch {}
              }
            }

            // Endless pursuing waves once all 3 wing breakers are calibrated
            if (v8.killedCount >= 3 && !aiFrozen) {
              v8.endlessCd -= dt;
              if (v8.endlessCd <= 0) {
                const alive8 = megaEnemiesRef.current.filter(
                  (e) => e.state !== 'DEAD' && e.hp > 0
                ).length;
                if (alive8 < 6) {
                  const groundPts: Array<{ x: number; y: number }> = [
                    { x: 11.5, y: 19.5 },
                    { x: 11.5, y: 25.5 },
                    { x: 32.5, y: 19.5 },
                    { x: 32.5, y: 25.5 },
                    { x: 19.5, y: 33.5 },
                    { x: 25.5, y: 33.5 },
                    { x: 20.5, y: 12.5 },
                    { x: 24.5, y: 12.5 },
                  ];
                  const overlookPts: Array<{ x: number; y: number }> = [
                    { x: 13.5, y: 10.5 },
                    { x: 31.5, y: 10.5 },
                    { x: 13.5, y: 33.5 },
                    { x: 31.5, y: 33.5 },
                  ];
                  const pickFar = (pts: Array<{ x: number; y: number }>, idx: number) => {
                    const far = pts.filter((pt) => Math.hypot(pt.x - cam.x, pt.y - cam.y) >= 6.5);
                    const pool =
                      far.length > 0
                        ? far
                        : [...pts].sort(
                            (a, b) =>
                              Math.hypot(b.x - cam.x, b.y - cam.y) -
                              Math.hypot(a.x - cam.x, a.y - cam.y)
                          );
                    return pool[idx % pool.length];
                  };

                  v8.endlessSerial += 1;
                  const seq = v8.endlessSerial;
                  const stamp = Date.now();
                  const g1 = pickFar(groundPts, seq);
                  const endSpawns: typeof megaEnemiesRef.current = [
                    {
                      id: `s08-end-${seq}-a-${stamp}`,
                      kind: 'SPECIMEN',
                      x: g1.x,
                      y: g1.y,
                      hp: 4,
                      maxHp: 4,
                      state: 'ALERT',
                      hurtFlash: 0,
                      flinch: 0,
                      telegraphCharge: 0,
                      animPhase: (seq * 0.7) % (Math.PI * 2),
                    },
                  ];
                  if (seq % 2 === 1) {
                    const o1 = pickFar(overlookPts, seq);
                    endSpawns.push({
                      id: `s08-end-${seq}-b-${stamp}`,
                      kind: 'CONSTRUCT',
                      x: o1.x,
                      y: o1.y,
                      hp: 5,
                      maxHp: 5,
                      state: 'ALERT',
                      hurtFlash: 0,
                      flinch: 0,
                      telegraphCharge: 0,
                      hoverOffset: 0.36,
                      deathDropZ: 0,
                      animPhase: (seq * 1.4) % (Math.PI * 2),
                    });
                  } else {
                    const g2 = pickFar(groundPts, seq + 3);
                    endSpawns.push({
                      id: `s08-end-${seq}-b-${stamp}`,
                      kind: 'SPECIMEN',
                      x: g2.x,
                      y: g2.y,
                      hp: 4,
                      maxHp: 4,
                      state: 'ALERT',
                      hurtFlash: 0,
                      flinch: 0,
                      telegraphCharge: 0,
                      animPhase: (seq * 1.4) % (Math.PI * 2),
                    });
                  }

                  megaEnemiesRef.current = [...megaEnemiesRef.current, ...endSpawns];
                  const endAi = createMegaEnemyAiMap(endSpawns);
                  for (const k of Object.keys(endAi)) {
                    endAi[k].aggroed = true;
                    endAi[k].lastSeenX = cam.x;
                    endAi[k].lastSeenY = cam.y;
                    endAi[k].memoryTimer = 60;
                  }
                  megaEnemyAiRef.current = { ...megaEnemyAiRef.current, ...endAi };
                  v8.endlessCd = 5.2;
                } else {
                  v8.endlessCd = 1.6;
                }
              }
            }

            v8.hudTick += dt;
            if (v8.hudTick >= 0.12) {
              v8.hudTick = 0;
              setS08HudState({
                killedCount: v8.killedCount,
                killedW: v8.killed.W,
                killedE: v8.killed.E,
                killedS: v8.killed.S,
                activeWing: v8.activeWing,
                overloadPct: Math.min(100, Math.round((v8.overloadProgress / S08_ANCHOR_CALIBRATION_SEC) * 100)),
                overloadRemSec: v8.activeWing !== null ? Math.ceil(Math.max(0, S08_ANCHOR_CALIBRATION_SEC - v8.overloadProgress)) : 0,
                overloadPaused: v8.overloadPaused,
                surveyorActive: v8.surveyorDropped,
              });
            }
          }

          // Sector 09 // Silent Optical Core live clock & physical relay destruction watcher
          if (layout.id === 'megastructure-09') {
            const r9 = s09RelayStateRef.current;
            r9.clockTick += dt;
            if (r9.clockTick >= 1.0) {
              r9.clockTick = 0;
              setS09LiveClock(new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC');
              setS09LocalClock(new Date().toLocaleTimeString());
            }

            const relays = megaEnemiesRef.current.filter((e) => e.id.startsWith('s09-relay-'));
            if (relays.length > 0) {
              const alive = relays.filter((e) => e.state !== 'DEAD' && e.hp > 0).length;
              if (alive < r9.lastAlive) {
                r9.lastAlive = alive;
                setS09RelaysAlive(alive);
                try { ChiptuneAudio.playStructuralShift?.(0, 0.72); } catch {}
                if (alive > 0 && !r9.warnedFirst && !megaStoryRef.current.megaEnding) {
                  r9.warnedFirst = true;
                  pushGvComm('GV // "Wait — what are you doing? Step away from the relays."', 6800);
                }
                if (alive === 0 && !megaStoryRef.current.megaEnding) {
                  const next = writeMegaStoryState({
                    megaEnding: 'SEVERANCE',
                    gvSevered: true,
                    gvUploaded: false,
                    zealotBulkheadLocked: true,
                  });
                  megaStoryRef.current = next;
                  setMegaStory(next);
                  pushGvComm('GV // "No — don\'t leave me in the— [CARRIER LOST]"', 6200);
                  showWhisper('SEVERANCE // ALL FIREWALLS DESTROYED — BULKHEAD 09-B RELEASED', 5200, 'CRITICAL');
                  try {
                    ChiptuneAudio.playStructuralShift?.(0, 1.0);
                    ChiptuneAudio.playBulkheadClunk?.();
                  } catch {}
                }
              }
            }
          }

          // Step 4: Melee, Frag Grenades, Downed Bleed-Out & Revive
          if (layout.id === 'mega-nacht-test') {
            const ns4 = nachtSessionRef.current;
            const cCfg4 = nachtCoopRef.current;
            const isCoop4 = Boolean(cCfg4 && cCfg4.mode === 'COOP');
            const isClient4 = Boolean(isCoop4 && !cCfg4!.isHost);

            performNachtMeleeRef.current = () => {
              if (downedStateRef.current.dead || nachtGameOverRef.current) return;
              if (meleeStateRef.current.cooldown > 0) return;
              meleeStateRef.current.cooldown = 0.55;
              meleeStateRef.current.slashFlash = 1.0;
              try { ChiptuneAudio.playWeaponEquip?.(); } catch {}
              const dxF = Math.cos(camRef.current.angle);
              const dyF = Math.sin(camRef.current.angle);
              let bestEn: (typeof megaEnemiesRef.current)[number] | null = null;
              let bestD = 2.35;
              for (const en of megaEnemiesRef.current) {
                if (en.state === 'DEAD' || en.hp <= 0) continue;
                if ((en.x < 32 ? 1 : 2) !== (camRef.current.x < 32 ? 1 : 2)) continue;
                const ex = en.x - camRef.current.x;
                const ey = en.y - camRef.current.y;
                const d = Math.hypot(ex, ey);
                if (d > bestD || d < 0.05) continue;
                const dot = (ex * dxF + ey * dyF) / d;
                if (dot < 0.52) continue;
                bestD = d;
                bestEn = en;
              }
              if (bestEn) {
                const dmg = ns4.instaKillTimer > 0 ? bestEn.hp + 999 : 140;
                bestEn.hp = Math.max(0, bestEn.hp - dmg);
                bestEn.flinch = 0.95;
                const killed = bestEn.hp <= 0;
                if (killed) bestEn.state = 'DEAD';
                megaCombatRef.current.hitmarker = 1.0;
                megaProjectilesRef.current.push({
                  id: `sp-melee-${performance.now()}-${Math.random()}`,
                  owner: 'SPARK',
                  kind: 'HEADSHOT_SPARK',
                  x: bestEn.x,
                  y: bestEn.y,
                  z: 0.62,
                  vx: 0,
                  vy: 0,
                  vz: 0,
                  life: 0.22,
                });
                const remAlive = megaEnemiesRef.current.reduce(
                  (cnt, e) => cnt + (e.state !== 'DEAD' && e.hp > 0 ? 1 : 0),
                  0
                );
                recordNachtHit(ns4, { enemy: bestEn, headshot: false, killed, damage: dmg }, remAlive);
                if (killed) addNachtPoints(ns4, 70, 'MELEE');
                if (isClient4) {
                  sendCoopIntent({
                    type: 'HIT_ENEMY',
                    enemyId: bestEn.id,
                    damage: dmg,
                    headshot: false,
                    senderId: cCfg4!.playerId,
                  });
                }
                try { ChiptuneAudio.playBulkheadClunk?.(); } catch {}
              }
            };

            throwNachtGrenadeRef.current = () => {
              if (downedStateRef.current.downed || downedStateRef.current.dead || nachtGameOverRef.current) return;
              if (grenadesRef.current.count <= 0 || grenadesRef.current.cooldown > 0) return;
              grenadesRef.current.count -= 1;
              grenadesRef.current.cooldown = 0.65;
              const dxF = Math.cos(camRef.current.angle);
              const dyF = Math.sin(camRef.current.angle);
              const gid = `frag-${performance.now()}-${Math.random().toString(36).slice(2, 6)}`;
              const sparkId = `sp-${gid}`;
              const gx = camRef.current.x + dxF * 0.42;
              const gy = camRef.current.y + dyF * 0.42;
              liveGrenadesRef.current.push({
                id: gid,
                x: gx,
                y: gy,
                z: 0.56,
                vx: dxF * 8.4,
                vy: dyF * 8.4,
                vz: 2.3,
                fuse: 2.2,
                sparkId,
              });
              megaProjectilesRef.current.push({
                id: sparkId,
                owner: 'SPARK',
                kind: 'HEADSHOT_SPARK',
                x: gx,
                y: gy,
                z: 0.56,
                vx: 0,
                vy: 0,
                vz: 0,
                life: 2.4,
              });
              try { ChiptuneAudio.playWeaponEquip?.(); } catch {}
            };

            meleeStateRef.current.cooldown = Math.max(0, meleeStateRef.current.cooldown - dt);
            meleeStateRef.current.slashFlash = Math.max(0, meleeStateRef.current.slashFlash - dt * 5.2);
            grenadesRef.current.cooldown = Math.max(0, grenadesRef.current.cooldown - dt);

            // Step thrown frag grenades
            const gGrid = liveGeoRef.current.grid;
            const gPortals = filterSameLayerPortals(liveGeoRef.current.portalSwaps, liveGeoRef.current.layerId);
            for (let gi = liveGrenadesRef.current.length - 1; gi >= 0; gi--) {
              const gr = liveGrenadesRef.current[gi];
              gr.fuse -= dt;
              gr.vz -= 9.8 * dt;
              const nx = gr.x + gr.vx * dt;
              const ny = gr.y + gr.vy * dt;
              const gCross = gPortals.length > 0 ? tryCrossSameLayerPortal(gr.x, gr.y, nx, ny, gPortals, 0.025) : null;
              if (gCross?.crossed) {
                gr.x = gCross.x;
                gr.y = gCross.y;
                if (gCross.offsetZ) gr.z = Math.max(0.14, gr.z + gCross.offsetZ);
              } else {
                if (isGridWall(gGrid, Math.floor(nx), Math.floor(gr.y), Boolean(layout.wrapAround))) {
                  gr.vx = -gr.vx * 0.45;
                } else {
                  gr.x = nx;
                }
                if (isGridWall(gGrid, Math.floor(gr.x), Math.floor(ny), Boolean(layout.wrapAround))) {
                  gr.vy = -gr.vy * 0.45;
                } else {
                  gr.y = ny;
                }
              }
              gr.z += gr.vz * dt;
              if (gr.z < 0.14) {
                gr.z = 0.14;
                gr.vz = Math.abs(gr.vz) > 0.7 ? -gr.vz * 0.42 : 0;
                gr.vx *= 0.78;
                gr.vy *= 0.78;
              }
              const sp = megaProjectilesRef.current.find((p) => p.id === gr.sparkId);
              if (sp) {
                sp.x = gr.x;
                sp.y = gr.y;
                sp.z = gr.z;
                sp.life = Math.max(0.15, gr.fuse);
              }
              if (gr.fuse <= 0) {
                liveGrenadesRef.current.splice(gi, 1);
                if (sp) sp.life = 0;
                const camDistG = Math.hypot(gr.x - camRef.current.x, gr.y - camRef.current.y);
                if (camDistG < 7.5) {
                  screenShakeRef.current = { timer: 0.34, duration: 0.34, intensity: Math.max(3, Math.round(11 * (1 - camDistG / 8.5))) };
                }
                try { ChiptuneAudio.playBulkheadUnseal?.(); } catch {}
                for (let k = 0; k < 6; k++) {
                  const angK = (Math.PI * 2 * k) / 6;
                  megaProjectilesRef.current.push({
                    id: `sp-boom-${performance.now()}-${k}-${Math.random()}`,
                    owner: 'SPARK',
                    kind: 'HEADSHOT_SPARK',
                    x: gr.x + Math.cos(angK) * 0.55,
                    y: gr.y + Math.sin(angK) * 0.55,
                    z: 0.45 + (k % 2) * 0.25,
                    vx: Math.cos(angK) * 2.4,
                    vy: Math.sin(angK) * 2.4,
                    vz: 1.2,
                    life: 0.32,
                  });
                }
                if (!gr.remote) for (const en of megaEnemiesRef.current) {
                  if (en.state === 'DEAD' || en.hp <= 0) continue;
                  if ((en.x < 32 ? 1 : 2) !== (gr.x < 32 ? 1 : 2)) continue;
                  const d = Math.hypot(en.x - gr.x, en.y - gr.y);
                  if (d > 3.6) continue;
                  const dmg = ns4.instaKillTimer > 0 ? en.hp + 999 : Math.round(360 * Math.max(0.25, 1 - d / 4.2));
                  en.hp = Math.max(0, en.hp - dmg);
                  en.flinch = 1.0;
                  const killed = en.hp <= 0;
                  if (killed) en.state = 'DEAD';
                  megaCombatRef.current.hitmarker = 1.0;
                  const remAlive = megaEnemiesRef.current.reduce(
                    (cnt, e) => cnt + (e.state !== 'DEAD' && e.hp > 0 ? 1 : 0),
                    0
                  );
                  recordNachtHit(ns4, { enemy: en, headshot: false, killed, damage: dmg }, remAlive);
                  if (isClient4) {
                    sendCoopIntent({
                      type: 'HIT_ENEMY',
                      enemyId: en.id,
                      damage: dmg,
                      headshot: false,
                      senderId: cCfg4!.playerId,
                    });
                  }
                }
              }
            }

            // Downed 30s bleed-out, squad wipe check & teammate revive
            const ds = downedStateRef.current;
            if (isCoop4 && !nachtGameOverRef.current) {
              if (ds.downed) {
                ds.bleedTimer = Math.max(0, ds.bleedTimer - dt);
                c.hurtFlash = Math.max(c.hurtFlash, 0.22 + 0.16 * Math.sin(now * 0.008));
                if (ds.bleedTimer <= 0) {
                  ds.downed = false;
                  ds.dead = true;
                  showWhisper('BLED OUT // SPECTATING UNTIL NEXT ROUND', 3200, 'CRITICAL');
                }
              }
              if (ds.downed || ds.dead) {
                const remotes = Array.from(remoteCoopPlayersRef.current.values());
                const anyStanding = remotes.some((rp) => !rp.downed && !rp.dead);
                if (!anyStanding) {
                  ns4.wavePhase = 'GAME_OVER';
                  if (ns4.round > ns4.bestRound) ns4.bestRound = ns4.round;
                  saveNachtBestRound(ns4.bestRound);
                  nachtGameOverRef.current = true;
                  nachtStatsOpenRef.current = false;
                  setNachtStatsOpen(false);
                  setNachtGameOver({
                    round: ns4.round,
                    kills: ns4.kills,
                    headshots: ns4.headshots,
                    barriersRepaired: ns4.barriersRepaired,
                    bestRound: ns4.bestRound,
                    totalPointsEarned: ns4.totalPointsEarned,
                  });
                  try { ChiptuneAudio.playNachtGameOver?.(); } catch {}
                }
              } else {
                const myFloor = cam.x < 32 ? 1 : 2;
                let nearDown: { id: string; name: string } | null = null;
                let nearD = 2.15;
                for (const rp of remoteCoopPlayersRef.current.values()) {
                  if (!rp.downed || rp.dead) continue;
                  if ((rp.x < 32 ? 1 : 2) !== myFloor) continue;
                  const d = Math.hypot(rp.x - cam.x, rp.y - cam.y);
                  if (d < nearD) {
                    nearD = d;
                    nearDown = { id: rp.id, name: rp.name };
                  }
                }
                if (nearDown) {
                  ds.reviveTargetId = nearDown.id;
                  ds.reviveTargetName = nearDown.name;
                  if (reviveKeyHeldRef.current) {
                    ds.reviveProgress = Math.min(1, ds.reviveProgress + dt / 3.0);
                    if (ds.reviveProgress >= 1) {
                      coopChannelRef.current?.send({
                        type: 'broadcast',
                        event: 'REVIVE_PLAYER',
                        payload: { targetId: nearDown.id, reviverName: cCfg4!.playerName },
                      });
                      addNachtPoints(ns4, 100, 'REVIVE');
                      try { ChiptuneAudio.playNachtPowerUp?.('MAX_AMMO'); } catch {}
                      showWhisper(`REVIVED // ${nearDown.name} (+100 PTS)`, 2200, 'CRITICAL');
                      ds.reviveProgress = 0;
                      ds.reviveTargetId = null;
                      ds.reviveTargetName = null;
                    }
                  } else {
                    ds.reviveProgress = 0;
                  }
                } else {
                  ds.reviveTargetId = null;
                  ds.reviveTargetName = null;
                  ds.reviveProgress = 0;
                }
              }
            }

            if (reviveKeyHeldRef.current && !modalPausedRef.current && !ds.downed && !ds.dead && !nachtGameOverRef.current) {
              const barMatch = findNachtBarrierTarget(ns4, cam.x, cam.y, 0, 0, Infinity);
              if (barMatch) {
                barrierHoldTimerRef.current += dt;
                if (barrierHoldTimerRef.current >= 0.62) {
                  barrierHoldTimerRef.current = 0;
                  if (repairNachtBarrier(ns4, barMatch.target.barrierIdx, liveGeoRef.current, megaEnemiesRef.current)) {
                    if (isClient4 && cCfg4) {
                      sendCoopIntent({ type: 'REPAIR_BARRIER', barrierIdx: barMatch.target.barrierIdx, senderId: cCfg4.playerId });
                    }
                    simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
                    try { ChiptuneAudio.playBulkheadClunk?.(); } catch {}
                  }
                }
              } else {
                barrierHoldTimerRef.current = 0;
              }
            } else {
              barrierHoldTimerRef.current = 0;
            }

            if (now - coopHudLastPushRef.current > 65) {
              coopHudLastPushRef.current = now;
              setCoopCombatHud({
                downed: ds.downed,
                dead: ds.dead,
                bleedTimer: ds.bleedTimer,
                reviveTargetName: ds.reviveTargetName,
                reviveProgress: ds.reviveProgress,
                grenades: grenadesRef.current.count,
                meleeSlash: meleeStateRef.current.slashFlash,
              });
            }
          }

          // Emergency sector reboot (or Nacht Game Over) at 0% Vitality
          if (c.hp <= 0) {
            if (layout.id === 'mega-nacht-test' && nachtCoopRef.current?.mode === 'COOP') {
              const ds = downedStateRef.current;
              if (!ds.downed && !ds.dead && !nachtGameOverRef.current) {
                adsHeldRef.current = false;
                adsBlendRef.current = 0;
                setIsAds(false);
                megaWeaponRef.current.ads = 0;
                ds.downed = true;
                ds.bleedTimer = 30.0;
                ds.prevWeaponId = (megaWeaponRef.current.weaponId ?? 'PISTOL') as MegaWeaponId;
                megaWeaponRef.current.weaponId = 'PISTOL';
                megaWeaponRef.current.charge = Math.max(megaWeaponRef.current.charge, 8);
                megaWeaponRef.current.equipAnim = 0.25;
                c.hp = 1;
                c.shield = 0;
                c.hpRegenDelay = 99;
                c.hpRegenerating = false;
                c.hurtFlash = 1.0;
                showWhisper('DOWNED // 30s BLEED-OUT // HOLD OUT FOR REVIVE', 3200, 'CRITICAL');
                try { ChiptuneAudio.playPlayerHurt?.(); } catch {}
              } else {
                c.hp = 1;
              }
            } else if (c.hp <= 0) {
            adsHeldRef.current = false;
            adsBlendRef.current = 0;
            setIsAds(false);
            megaWeaponRef.current.ads = 0;
            if (layout.id === 'mega-nacht-test') {
              c.hp = 0;
              c.shield = 0;
              c.hpRegenDelay = 0;
              c.hpRegenerating = false;
              c.hurtFlash = 1.0;
              const ns = nachtSessionRef.current;
              ns.wavePhase = 'GAME_OVER';
              if (ns.round > ns.bestRound) {
                ns.bestRound = ns.round;
              }
              saveNachtBestRound(ns.bestRound);
              if (!nachtGameOverRef.current) {
                nachtGameOverRef.current = true;
                nachtStatsOpenRef.current = false;
                setNachtStatsOpen(false);
                setNachtGameOver({
                  round: ns.round,
                  kills: ns.kills,
                  headshots: ns.headshots,
                  barriersRepaired: ns.barriersRepaired,
                  bestRound: ns.bestRound,
                  totalPointsEarned: ns.totalPointsEarned,
                });
                try { ChiptuneAudio.playNachtGameOver?.(); } catch {}
              }
            } else {
              c.hp = 100;
              c.shield = 100;
              c.hpRegenDelay = 0;
              c.hpRegenerating = false;
              c.hurtFlash = 1.0;
              let rstX = layout.start.x;
              let rstY = layout.start.y;
              if (layout.id === 'megastructure-02' && megaStoryRef.current.gvUploaded && layout.megaLayers?.['02-ALARM']) {
                const alarmGeo = buildLiveGeoForLayer(layout, '02-ALARM');
                liveGeoRef.current = alarmGeo;
                activeGeo = alarmGeo;
                sim.shiftStates = alarmGeo.shiftStates;
                sim.lastAutomapLayer = '';
                rstX = 24;
                rstY = 4;
              } else if (
                layout.id === 'megastructure-08' &&
                !megaStoryRef.current.relaysUnlocked?.['sandbox-anchor-08'] &&
                layout.megaLayers?.['08-A']
              ) {
                const cleanGeo = buildLiveGeoForLayer(layout, '08-A');
                liveGeoRef.current = cleanGeo;
                activeGeo = cleanGeo;
                sim.shiftStates = cleanGeo.shiftStates;
                sim.lastAutomapLayer = '';
              }
              const rstGroundH = activeGeo.floorH ? (activeGeo.floorH[rstY]?.[rstX] ?? 0) : 0;
              cam.x = rstX + 0.5;
              cam.y = rstY + 0.5;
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
            }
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
              maxHp: Math.round(c.maxHp),
              shield: Math.round(c.shield),
              weaponId: w.weaponId ?? 'ARC_LANCE',
              charge: w.charge,
              maxCharge: w.maxCharge,
              overheated: Boolean(w.overheated),
              manualVent: Boolean(w.manualVent),
              overheatTimer: Math.max(0, w.overheatTimer ?? 0),
              overheatDuration: Math.max(0.1, w.overheatDuration ?? ARC_LANCE_OVERHEAT_SEC),
              hurtFlash: c.hurtFlash,
              hitmarker: c.hitmarker,
              hpRegenerating: c.hpRegenerating,
              hpRegenDelay: c.hpRegenDelay,
              equipBoot: c.equipBoot,
              hitmarkerKill: c.hitmarkerKill,
              hitmarkerCrit: Boolean(c.hitmarkerCrit),
              crosshairBloom: c.crosshairBloom,
              hurtRelAngle,
              hurtDirAlpha: c.hurtDirTimer,
              graceTimer: Math.max(0, c.weaponGraceTimer),
              hostilesAlive,
              hostilesTotal,
            });
            if (layout.id === 'mega-nacht-test') {
              const ns = nachtSessionRef.current;
              const curWid = (w.weaponId ?? ns.weapons[ns.activeWeaponSlot] ?? 'PISTOL') as MegaWeaponId;
              const activeAmmo = ns.ammo[curWid] ?? { mag: w.charge, reserve: 0 };
              const boxLabel =
                ns.mysteryBox.phase === 'ROLLING'
                  ? WEAPON_DEFS[ns.mysteryBox.displayWeapon ?? 'EDISON_GUN'].hudName
                  : ns.mysteryBox.phase === 'READY'
                    ? WEAPON_DEFS[ns.mysteryBox.resultWeapon ?? 'EDISON_GUN'].hudName
                    : '';
              const weaponAmmos: Partial<Record<MegaWeaponId, { mag: number; reserve: number }>> = {};
              for (const k of ns.weapons) {
                const a = ns.ammo[k];
                if (a) {
                  weaponAmmos[k] = {
                    mag: k === curWid ? w.charge : a.mag,
                    reserve: a.reserve,
                  };
                }
              }
              setNachtHud({
                round: ns.round,
                roundBadge: formatNachtRoundBadge(ns.round),
                wavePhase: ns.wavePhase,
                phaseTimer: Math.max(0, ns.phaseTimer),
                isHoundWave: ns.isHoundWave,
                remaining: ns.remainingToSpawn + hostilesAlive,
                kills: ns.kills,
                headshots: ns.headshots,
                barriersRepaired: ns.barriersRepaired,
                bestRound: ns.bestRound,
                bannerText: ns.bannerText,
                bannerSub: ns.bannerSub,
                bannerTimer: ns.bannerTimer,
                bannerTone: ns.bannerTone,
                points: ns.points,
                totalPointsEarned: ns.totalPointsEarned,
                pointPopups: ns.pointPopups.map((p) => ({ ...p })),
                weapons: [...ns.weapons],
                activeWeaponSlot: ns.activeWeaponSlot,
                activeMag: w.charge,
                activeReserve: activeAmmo.reserve,
                weaponAmmos,
                doublePointsTimer: ns.doublePointsTimer,
                instaKillTimer: ns.instaKillTimer,
                nukeFlash: ns.nukeFlashTimer,
                curFloor: cam.x < 32 ? 1 : 2,
                unlockedZones: { ...ns.unlockedZones },
                mysteryBoxPhase: ns.mysteryBox.phase,
                mysteryBoxLabel: boxLabel,
                perks: { ...ns.perks },
                upgradedWeapons: { ...ns.upgradedWeapons },
                packAPunchPhase: ns.packAPunch.phase,
                radioOn: ns.radioOn,
              });
            }
          }

          if (c.stalkerStunTimer > 0) {
            c.stalkerStunTimer = Math.max(0, c.stalkerStunTimer - dt);
          }
          if (c.stalkerStunImmuneTimer > 0) {
            c.stalkerStunImmuneTimer = Math.max(0, c.stalkerStunImmuneTimer - dt);
          }
        }

        if (layout.megastructure && stalkerRef.current.blackoutAlpha > 0) {
          stalkerRef.current.blackoutAlpha = Math.max(0, stalkerRef.current.blackoutAlpha - dt * 1.45);
          if (stalkerRef.current.blackoutAlpha < 0.01) stalkerRef.current.blackoutAlpha = 0;
        }

        if (layout.megastructure && stalkerEnabledRef.current && stalkerRef.current.active) {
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

          if (layout.id === 'megastructure-08') {
            // SECTOR 08 // PHYSICAL VAULT SURVEYOR (deployed at 2/3 anchors)
            const v8 = s08VaultRef.current;
            if (v8.surveyorContactCd > 0) v8.surveyorContactCd = Math.max(0, v8.surveyorContactCd - dt);
            if (v8.surveyorRecoilPause > 0) v8.surveyorRecoilPause = Math.max(0, v8.surveyorRecoilPause - dt);

            if (megaCombatRef.current.stalkerStunTimer > 0) {
              st.phase = 'FROZEN';
              st.alertMode = 'LENS';
            } else {
              st.phase = 'CHASE';
              st.alertMode = 'CHASE';
              st.agitation = 1.0;

              const toStX = st.x - cam.x;
              const toStY = st.y - cam.y;
              const dist = Math.max(0.001, Math.hypot(toStX, toStY));

              if (
                v8.surveyorRecoilPause <= 0 &&
                (now >= v8.surveyorNextBfsAt || Math.hypot(v8.surveyorStepX - st.x, v8.surveyorStepY - st.y) < 0.25)
              ) {
                v8.surveyorNextBfsAt = now + 200;
                const sxCell = Math.max(1, Math.min(mapW - 2, Math.floor(st.x)));
                const syCell = Math.max(1, Math.min(mapH - 2, Math.floor(st.y)));
                const txCell = Math.max(1, Math.min(mapW - 2, Math.floor(cam.x)));
                const tyCell = Math.max(1, Math.min(mapH - 2, Math.floor(cam.y)));

                const total = mapW * mapH;
                const parent = new Int16Array(total).fill(-1);
                const startIdx = syCell * mapW + sxCell;
                const goalIdx = tyCell * mapW + txCell;
                parent[startIdx] = startIdx;
                const queue: number[] = [startIdx];
                let qHead = 0;

                while (qHead < queue.length) {
                  const cur = queue[qHead++];
                  if (cur === goalIdx) break;
                  const cx = cur % mapW;
                  const cy = (cur / mapW) | 0;
                  const curElev = activeGeo.floorH?.[cy]?.[cx] ?? 0;
                  const dirs = [
                    [cx + 1, cy],
                    [cx - 1, cy],
                    [cx, cy + 1],
                    [cx, cy - 1],
                  ];
                  for (let di = 0; di < 4; di++) {
                    const ncx = dirs[di][0];
                    const ncy = dirs[di][1];
                    if (ncx < 1 || ncy < 1 || ncx >= mapW - 1 || ncy >= mapH - 1) continue;
                    const nIdx = ncy * mapW + ncx;
                    if (parent[nIdx] !== -1) continue;
                    if (isSolidDungeonTile(activeGeo.grid[ncy][ncx])) continue;
                    const nElev = activeGeo.floorH?.[ncy]?.[ncx] ?? 0;
                    if (nElev > 0.55 || Math.abs(nElev - curElev) > 0.55) continue;
                    parent[nIdx] = cur;
                    queue.push(nIdx);
                  }
                }

                if (parent[goalIdx] !== -1 && goalIdx !== startIdx) {
                  let trace = goalIdx;
                  while (parent[trace] !== startIdx && parent[trace] !== -1) {
                    trace = parent[trace];
                  }
                  v8.surveyorStepX = (trace % mapW) + 0.5;
                  v8.surveyorStepY = ((trace / mapW) | 0) + 0.5;
                } else {
                  v8.surveyorStepX = cam.x;
                  v8.surveyorStepY = cam.y;
                }
              }

              const moveX = v8.surveyorStepX - st.x;
              const moveY = v8.surveyorStepY - st.y;
              const mLen = Math.hypot(moveX, moveY);
              const moveSpeed = v8.surveyorRecoilPause > 0 ? 0 : 2.95;

              if (mLen > 0.02) {
                const hx = moveX / mLen;
                const hy = moveY / mLen;
                st.dirX = (st.dirX ?? hx) * 0.8 + hx * 0.2;
                st.dirY = (st.dirY ?? hy) * 0.8 + hy * 0.2;
                const hNorm = Math.hypot(st.dirX, st.dirY) || 1;
                st.dirX /= hNorm;
                st.dirY /= hNorm;
              }

              if (moveSpeed > 0 && mLen > 0.01) {
                const prevStride = st.stridePhase ?? 0;
                const nextStride = prevStride + dt * 6.8;
                st.stridePhase = nextStride;
                const stepDist = Math.min(mLen, moveSpeed * dt);
                const vx = (moveX / mLen) * stepDist;
                const vy = (moveY / mLen) * stepDist;
                const nx = st.x + vx;
                const ny = st.y + vy;
                if (isWalkableCell(nx, st.y) && (activeGeo.floorH?.[Math.floor(st.y)]?.[Math.floor(nx)] ?? 0) <= 0.55) {
                  st.x = nx;
                }
                if (isWalkableCell(st.x, ny) && (activeGeo.floorH?.[Math.floor(ny)]?.[Math.floor(st.x)] ?? 0) <= 0.55) {
                  st.y = ny;
                }
                if (dist < 17.5 && Math.floor(prevStride / Math.PI) !== Math.floor(nextStride / Math.PI)) {
                  const rightX = -Math.sin(cam.angle);
                  const rightY = Math.cos(cam.angle);
                  const pan = Math.max(-0.92, Math.min(0.92, (toStX * rightX + toStY * rightY) / dist));
                  const prox = Math.max(0.14, 1 - dist / 17.5);
                  try { ChiptuneAudio.playStalkerStep?.(pan, prox); } catch {}
                }
              }

              if (dist < 10.5 && aux.humCooldown <= 0) {
                aux.humCooldown = 2.8;
                try { ChiptuneAudio.playStalkerStare?.(0.45); } catch {}
              }

              if (dist < 0.9 && v8.surveyorContactCd <= 0) {
                v8.surveyorContactCd = 2.4;
                v8.surveyorRecoilPause = 1.25;
                const cm = megaCombatRef.current;
                const dmg = 26;
                const abs = Math.min(cm.shield, dmg);
                cm.shield = Math.max(0, cm.shield - abs);
                const ov = dmg - abs;
                if (ov > 0) cm.hp = Math.max(0, cm.hp - ov);
                cm.hurtFlash = 0.85;
                cm.hpRegenDelay = 3.6;
                cm.hpRegenerating = false;
                cm.hurtDirAngle = Math.atan2(st.y - cam.y, st.x - cam.x);
                cm.hurtDirTimer = 1.1;
                const pushAng = Math.atan2(cam.y - st.y, cam.x - st.x);
                sim.velX += Math.cos(pushAng) * 5.2;
                sim.velY += Math.sin(pushAng) * 5.2;
                try { ChiptuneAudio.playStalkerStare?.(1.0); } catch {}
              }
            }
          } else if (layout.id === 'megastructure-06') {
            // =================================================================
            // SECTOR 06 // MAZE-NATIVE PHYSICAL SURVEYOR
            // Zero teleporting, zero weeping-angel freeze, zero map-warp catch.
            // Patrols racks with gentle linger pressure, investigates sound,
            // hunts on confirmed LOS (or full alert post-breaker), shoves on hit.
            // =================================================================
            const sv = s06SurveyorRef.current;
            const isAmberHunt = s06AmberRef.current;

            if (sv.contactCd > 0) sv.contactCd = Math.max(0, sv.contactCd - dt);
            if (sv.recoilPause > 0) sv.recoilPause = Math.max(0, sv.recoilPause - dt);
            if (sv.searchPause > 0) sv.searchPause = Math.max(0, sv.searchPause - dt);

            const camMoveSpeed = Math.hypot(cam.x - sv.prevCamX, cam.y - sv.prevCamY) / Math.max(dt, 0.001);
            sv.prevCamX = cam.x;
            sv.prevCamY = cam.y;

            if (st.phase === 'DORMANT') {
              st.phase = isAmberHunt ? 'CHASE' : 'STALK';
              st.alertMode = isAmberHunt ? 'CHASE' : 'IDLE';
            }

            if (megaCombatRef.current.stalkerStunTimer > 0) {
              st.phase = 'FROZEN';
              st.alertMode = 'LENS';
              sv.losConfirm = 0;
            } else {
              const toStX = st.x - cam.x;
              const toStY = st.y - cam.y;
              const dist = Math.max(0.001, Math.hypot(toStX, toStY));
              const sightRange = isAmberHunt ? 13.0 : 9.5;
              const canSeePlayer = dist <= sightRange && hasSightLos(st.x, st.y, cam.x, cam.y);

              // Gentle linger pressure prevents indefinite camping without rubber-banding
              const qx = Math.floor(cam.x / 8);
              const qy = Math.floor(cam.y / 8);
              const sameQuad = qx === sv.lastQuadX && qy === sv.lastQuadY;
              sv.lastQuadX = qx;
              sv.lastQuadY = qy;
              sv.lingerTimer += dt * (sameQuad ? 1.5 : 0.85);

              // Sprinting close by draws investigation
              if (camMoveSpeed > 3.6 && dist < 6.5 && sv.mode !== 'HUNT') {
                sv.noiseX = cam.x;
                sv.noiseY = cam.y;
                sv.noisePriority = Math.max(sv.noisePriority, 1);
              }

              // Consume pending noise stimulus (gunshot / terminal ping / nearby sprint)
              if (sv.noiseX !== null && sv.noiseY !== null && !isAmberHunt) {
                const nDist = Math.hypot(sv.noiseX - st.x, sv.noiseY - st.y);
                const hearRange = sv.noisePriority >= 2 ? 20.0 : 14.5;
                if (sv.mode !== 'HUNT' && nDist <= hearRange) {
                  sv.mode = 'INVESTIGATE';
                  sv.goalX = sv.noiseX;
                  sv.goalY = sv.noiseY;
                  sv.searchPause = 0;
                  sv.nextBfsAt = 0;
                }
                sv.noiseX = null;
                sv.noiseY = null;
                sv.noisePriority = 0;
              }

              if (isAmberHunt) {
                sv.mode = 'HUNT';
                sv.goalX = cam.x;
                sv.goalY = cam.y;
                sv.losLost = 0;
                st.phase = 'CHASE';
                st.alertMode = sv.recoilPause > 0 ? 'LENS' : 'CHASE';
                st.agitation = 1.0;
              } else if (sv.mode === 'HUNT') {
                st.phase = 'CHASE';
                st.alertMode = sv.recoilPause > 0 ? 'LENS' : 'CHASE';
                if (canSeePlayer) {
                  sv.goalX = cam.x;
                  sv.goalY = cam.y;
                  sv.losLost = 0;
                  st.agitation = Math.min(1, st.agitation + dt * 0.45);
                } else {
                  sv.losLost += dt;
                  if (sv.losLost >= 3.0) {
                    sv.mode = 'INVESTIGATE';
                    sv.losConfirm = 0;
                    sv.losLost = 0;
                    sv.searchPause = 0;
                    st.phase = 'STALK';
                    st.alertMode = 'LENS';
                  }
                }
              } else {
                st.phase = 'STALK';
                if (canSeePlayer) {
                  sv.losConfirm += dt * (dist < 4.5 ? 1.8 : 1.0);
                  sv.goalX = cam.x;
                  sv.goalY = cam.y;
                  st.alertMode = 'LENS';
                  st.agitation = Math.min(0.85, st.agitation + dt * 0.55);
                  if (sv.losConfirm >= 0.55) {
                    sv.mode = 'HUNT';
                    sv.losLost = 0;
                    sv.searchPause = 0;
                    st.phase = 'CHASE';
                    st.alertMode = 'CHASE';
                    if (aux.stareSfxCooldown <= 0) {
                      aux.stareSfxCooldown = 3.5;
                      try { ChiptuneAudio.playStalkerStare?.(0.82); } catch {}
                    }
                  }
                } else {
                  sv.losConfirm = Math.max(0, sv.losConfirm - dt * 1.1);
                  st.alertMode = sv.mode === 'INVESTIGATE' || sv.losConfirm > 0.08 ? 'LENS' : 'IDLE';
                  st.agitation = Math.max(0.18, st.agitation - dt * 0.2);

                  const patrolWps: Array<[number, number]> = [
                    [8.5, 22.5],
                    [8.5, 7.5],
                    [15.5, 13.5],
                    [21.5, 7.5],
                    [21.5, 21.5],
                    [14.5, 26.5],
                    [2.5, 4.5],
                    [24.5, 29.5],
                  ];

                  const distToGoal = Math.hypot(sv.goalX - st.x, sv.goalY - st.y);
                  if (sv.mode === 'INVESTIGATE' && distToGoal < 0.75) {
                    if (sv.searchPause <= 0) {
                      sv.searchPause = 1.35;
                    } else if (sv.searchPause <= dt * 1.5) {
                      sv.mode = 'PATROL';
                      sv.nextBfsAt = 0;
                    }
                  } else if (sv.mode === 'PATROL' && (distToGoal < 0.85 || sv.lingerTimer >= 22)) {
                    let nextIdx = (sv.wpIndex + 1) % patrolWps.length;
                    if (sv.lingerTimer >= 15) {
                      let bestIdx = nextIdx;
                      let bestScore = Infinity;
                      for (let wi = 0; wi < patrolWps.length; wi++) {
                        if (wi === sv.wpIndex) continue;
                        const [wx, wy] = patrolWps[wi];
                        const dPlayer = Math.hypot(wx - cam.x, wy - cam.y);
                        if (dPlayer < 5.0) continue;
                        const score = Math.abs(dPlayer - 8.5);
                        if (score < bestScore) {
                          bestScore = score;
                          bestIdx = wi;
                        }
                      }
                      nextIdx = bestIdx;
                      sv.lingerTimer = 0;
                    }
                    sv.wpIndex = nextIdx;
                    sv.goalX = patrolWps[nextIdx][0];
                    sv.goalY = patrolWps[nextIdx][1];
                    sv.nextBfsAt = 0;
                  }
                }
              }

              const portalLinks: Record<number, number> = {
                [4 * mapW + 2]: 26 * mapW + 29,
                [26 * mapW + 29]: 4 * mapW + 2,
                [29 * mapW + 24]: 15 * mapW + 4,
                [15 * mapW + 4]: 29 * mapW + 24,
              };

              if (
                sv.recoilPause <= 0 &&
                sv.searchPause <= 0 &&
                (now >= sv.nextBfsAt || Math.hypot(sv.stepX - st.x, sv.stepY - st.y) < 0.24)
              ) {
                sv.nextBfsAt = now + (sv.mode === 'HUNT' ? 180 : 340);
                const sxCell = Math.max(1, Math.min(mapW - 2, Math.floor(st.x)));
                const syCell = Math.max(1, Math.min(mapH - 2, Math.floor(st.y)));
                const txCell = Math.max(1, Math.min(mapW - 2, Math.floor(sv.goalX)));
                const tyCell = Math.max(1, Math.min(mapH - 2, Math.floor(sv.goalY)));

                const total = mapW * mapH;
                const parent = new Int16Array(total).fill(-1);
                const startIdx = syCell * mapW + sxCell;
                const goalIdx = tyCell * mapW + txCell;
                parent[startIdx] = startIdx;
                const queue: number[] = [startIdx];
                let qHead = 0;

                while (qHead < queue.length) {
                  const cur = queue[qHead++];
                  if (cur === goalIdx) break;
                  const cx = cur % mapW;
                  const cy = (cur / mapW) | 0;
                  const dirs = [
                    [cx + 1, cy],
                    [cx - 1, cy],
                    [cx, cy + 1],
                    [cx, cy - 1],
                  ];
                  for (let di = 0; di < 4; di++) {
                    const ncx = dirs[di][0];
                    const ncy = dirs[di][1];
                    if (ncx < 1 || ncy < 1 || ncx >= mapW - 1 || ncy >= mapH - 1) continue;
                    if (isSolidDungeonTile(activeGeo.grid[ncy][ncx])) continue;
                    const nIdx = ncy * mapW + ncx;
                    if (parent[nIdx] !== -1) continue;
                    parent[nIdx] = cur;
                    queue.push(nIdx);
                  }
                  const pDest = portalLinks[cur];
                  if (pDest !== undefined && parent[pDest] === -1) {
                    parent[pDest] = cur;
                    queue.push(pDest);
                  }
                }

                if (parent[goalIdx] !== -1 && goalIdx !== startIdx) {
                  let stepIdx = goalIdx;
                  while (parent[stepIdx] !== startIdx && parent[stepIdx] !== -1) {
                    stepIdx = parent[stepIdx];
                  }
                  if (portalLinks[startIdx] === stepIdx) {
                    st.x = (stepIdx % mapW) + 0.5;
                    st.y = ((stepIdx / mapW) | 0) + 0.5;
                    sv.stepX = st.x;
                    sv.stepY = st.y;
                    sv.nextBfsAt = 0;
                  } else {
                    sv.stepX = (stepIdx % mapW) + 0.5;
                    sv.stepY = ((stepIdx / mapW) | 0) + 0.5;
                  }
                } else {
                  sv.stepX = sv.goalX;
                  sv.stepY = sv.goalY;
                }
              }

              const moveX = sv.stepX - st.x;
              const moveY = sv.stepY - st.y;
              const mLen = Math.hypot(moveX, moveY);
              const moveSpeed =
                sv.recoilPause > 0 || sv.searchPause > 0
                  ? 0
                  : isAmberHunt
                    ? 3.38
                    : sv.mode === 'HUNT'
                      ? 3.10
                      : sv.mode === 'INVESTIGATE'
                        ? 2.35
                        : 1.85;

              if (mLen > 0.02) {
                const hx = moveX / mLen;
                const hy = moveY / mLen;
                st.dirX = (st.dirX ?? hx) * 0.8 + hx * 0.2;
                st.dirY = (st.dirY ?? hy) * 0.8 + hy * 0.2;
                const hNorm = Math.hypot(st.dirX, st.dirY) || 1;
                st.dirX /= hNorm;
                st.dirY /= hNorm;
              } else if (sv.searchPause > 0) {
                const sweepAng = now * 0.0021;
                st.dirX = Math.cos(sweepAng);
                st.dirY = Math.sin(sweepAng);
              }

              if (moveSpeed > 0 && mLen > 0.01) {
                const prevStride = st.stridePhase ?? 0;
                const nextStride = prevStride + dt * (sv.mode === 'HUNT' ? 7.6 : 4.8);
                st.stridePhase = nextStride;
                const stepDist = Math.min(mLen, moveSpeed * dt);
                const vx = (moveX / mLen) * stepDist;
                const vy = (moveY / mLen) * stepDist;
                if (isWalkableCell(st.x + vx, st.y)) st.x += vx;
                if (isWalkableCell(st.x, st.y + vy)) st.y += vy;

                if (dist < 15.5 && Math.floor(prevStride / Math.PI) !== Math.floor(nextStride / Math.PI)) {
                  const rightX = -Math.sin(cam.angle);
                  const rightY = Math.cos(cam.angle);
                  const pan = Math.max(-0.92, Math.min(0.92, (toStX * rightX + toStY * rightY) / dist));
                  const prox = Math.max(0.14, 1 - dist / 15.5);
                  try { ChiptuneAudio.playStalkerStep?.(pan, prox); } catch {}
                }
              }

              if (dist < 9.5 && aux.humCooldown <= 0) {
                aux.humCooldown = sv.mode === 'HUNT' ? 2.4 : 4.6;
                try { ChiptuneAudio.playStalkerStare?.(sv.mode === 'HUNT' ? 0.48 : 0.22); } catch {}
              }

              // Physical shove & damage on contact (NO blackout, NO map-warp)
              if (dist < 0.86 && sv.contactCd <= 0) {
                sv.contactCd = 2.6;
                sv.recoilPause = 1.35;
                const cm = megaCombatRef.current;
                const dmg = 28;
                const abs = Math.min(cm.shield, dmg);
                cm.shield = Math.max(0, cm.shield - abs);
                const ov = dmg - abs;
                if (ov > 0) cm.hp = Math.max(0, cm.hp - ov);
                cm.hpRegenDelay = 4.2;
                cm.hurtFlash = 0.88;
                cm.hurtDirAngle = Math.atan2(st.y - cam.y, st.x - cam.x);
                cm.hurtDirTimer = 0.9;
                screenShakeRef.current = { timer: 0.45, duration: 0.45, intensity: 14 };

                const pushX = (cam.x - st.x) / dist;
                const pushY = (cam.y - st.y) / dist;
                for (let step = 0; step < 5; step++) {
                  const candX = cam.x + pushX * 0.11;
                  const candY = cam.y + pushY * 0.11;
                  const pushEyeZ = cam.eyeZ ?? 0.5;
                  if (!isCircleBlockedOnGeo(activeGeo, candX, cam.y, pushEyeZ)) cam.x = candX;
                  if (!isCircleBlockedOnGeo(activeGeo, cam.x, candY, pushEyeZ)) cam.y = candY;
                }

                try {
                  ChiptuneAudio.playBulkheadClunk?.();
                  ChiptuneAudio.playStalkerStare?.(0.95);
                } catch {}
                showWhisper('SURVEYOR IMPACT // BREAK CONTACT', 2000, 'CRITICAL');
              }
            }
          } else if (megaCombatRef.current.stalkerStunTimer <= 0) {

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
            if (
              (term.id === 'term-07-lock1' && s07GantryRef.current.b1State !== 'RETRACTED') ||
              (term.id === 'term-07-lock2' && s07GantryRef.current.b2State !== 'RETRACTED') ||
              (term.id === 'term-07-lock3' && s07GantryRef.current.w3Spawned) ||
              ((term.id === 'term-08-proof' || term.id === 'term-09-third') && !megaStoryRef.current.s06BreachLogDecoded)
            ) {
              continue;
            }
            const dx = wrapDelta(term.x + 0.5 - cam.x, mw);
            const dy = wrapDelta(term.y + 0.5 - cam.y, mh);
            const dist = Math.hypot(dx, dy);
            if (dist < 1.9) {
              const dot = (dx * dirX + dy * dirY) / Math.max(0.01, dist);
              if (dot > 0.32 && dist < bestScore) {
                bestScore = dist;
                const nachtPrompt = getNachtTerminalPrompt(term.id, rangeArmedRef.current);
                const medMax = term.maxUses ?? 2;
                const medUses = medStationUsesRef.current[term.id] ?? medMax;
                const s06Ids = ['term-06-d1', 'term-06-d2', 'term-06-d3', 'term-06-d4'];
                const isS06Distress = s06Ids.includes(term.id);
                const s06Seen = isS06Distress
                  ? s06Ids.filter((id) => megaStoryRef.current.readLogs.includes(id)).length
                  : 0;
                const s06TermRead = isS06Distress && megaStoryRef.current.readLogs.includes(term.id);
                const s06Decoded = Boolean(megaStoryRef.current.s06BreachLogDecoded);
                bestTarget = {
                  kind: 'TERMINAL',
                  id: term.id,
                  title: term.label,
                  subtitle:
                    isS06Distress
                      ? s06Decoded
                        ? 'BREACH TRACE // DECODED (4/4)'
                        : s06TermRead
                          ? `DISTRESS NODE // LOGGED (${s06Seen}/4)`
                          : `DISTRESS NODE // UNREAD (${s06Seen}/4)`
                      : term.id === 'term-06-breaker'
                        ? (megaStoryRef.current.relaysUnlocked?.['aux-breaker-06']
                            ? 'HIGH-VOLTAGE BUS // AMBER FLOOD ACTIVE'
                            : 'HIGH-VOLTAGE BUS // COLD-STORAGE LOCKDOWN')
                        : nachtPrompt?.subtitle ??
                    (term.id === 'term-range-lance'
                      ? 'WEAPON LOCKER // TEST ISSUE'
                      : term.id === 'term-range-respawn'
                        ? 'RANGE CONSOLE // TARGET CONTROLLER'
                        : term.kind === 'MED_STATION'
                          ? medUses <= 0
                            ? 'MED-STATION // DEPLETED'
                            : 'MED-STATION // BIO-GEL DISPENSER'
                          : term.kind === 'GV_UPLOAD'
                            ? megaStoryRef.current.gvUploaded
                              ? 'VISOR UPLINK // GV ONLINE'
                              : 'CRITICAL UPLINK // INSTALL GV'
                            : term.kind === 'RELAY_LOCK' && term.relayId === 'sysadmin-00'
                              ? megaStoryRef.current.relaysUnlocked[term.relayId]
                                ? 'SYSADMIN SPOOF // BULKHEAD UNLOCKED'
                                : 'ACCESS TERMINAL // SYSADMIN OVERRIDE'
                              : term.kind === 'RELAY_LOCK' && term.relayId === 'loop-01'
                                ? megaStoryRef.current.relaysUnlocked[term.relayId]
                                  ? 'ROUTING LOCK // BULKHEAD 01-B EXPOSED'
                                  : 'ACCESS TERMINAL // ROUTING LOCK'
                                : term.kind === 'RELAY_LOCK' && term.relayId === 'core-02'
                                  ? megaStoryRef.current.relaysUnlocked[term.relayId]
                                    ? 'SECURITY STANDBY // CORRIDORS OPEN'
                                    : `CORE OVERRIDE // STAGE ${uplinkGameRef.current.stage}/3`
                              : term.kind === 'RELAY_LOCK' && term.relayId
                                ? megaStoryRef.current.relaysUnlocked[term.relayId]
                                  ? 'MANUAL RELAY // OVERRIDDEN'
                                  : 'MANUAL RELAY // CALIBRATION REQUIRED'
                                : 'WALL CONSOLE // CRT'),
                  verb:
                    isS06Distress
                      ? s06Decoded
                        ? 'REVIEW BREACH LOG'
                        : s06TermRead
                          ? 'RE-READ LOG'
                          : 'ACCESS LOG'
                      : nachtPrompt?.verb ??
                    (term.id === 'term-range-lance'
                      ? rangeArmedRef.current
                        ? 'STOW ARC-LANCE'
                        : 'EQUIP ARC-LANCE'
                      : term.id === 'term-range-respawn'
                        ? 'RESET TARGETS'
                        : term.kind === 'MED_STATION'
                          ? medUses <= 0
                            ? 'DISPENSER DEPLETED'
                            : megaCombatRef.current.hp >= megaCombatRef.current.maxHp
                              ? 'VITAL AT 100%'
                              : `DISPENSE MED-GEL [${medUses}/${medMax}]`
                          : term.kind === 'GV_UPLOAD'
                            ? megaStoryRef.current.gvUploaded
                              ? 'INSPECT UPLINK'
                              : 'MOUNT GV MODULE'
                            : term.kind === 'RELAY_LOCK' && term.relayId === 'sysadmin-00'
                              ? megaStoryRef.current.relaysUnlocked[term.relayId]
                                ? 'INSPECT TERMINAL'
                                : 'SPOOF SYSADMIN'
                              : term.kind === 'RELAY_LOCK' && term.relayId === 'loop-01'
                                ? megaStoryRef.current.relaysUnlocked[term.relayId]
                                  ? 'INSPECT TERMINAL'
                                  : 'OVERRIDE ROUTING'
                                : term.kind === 'RELAY_LOCK' && term.relayId === 'core-02'
                                  ? megaStoryRef.current.relaysUnlocked[term.relayId]
                                    ? 'INSPECT CORE'
                                    : 'OVERRIDE CORE'
                              : term.kind === 'RELAY_LOCK' && term.relayId
                                ? megaStoryRef.current.relaysUnlocked[term.relayId]
                                  ? 'INSPECT RELAY'
                                  : 'CALIBRATE BREAKER'
                                : 'ACCESS LOG'),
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
              if (layoutRef.current.id === 'mega-nacht-test' && prop.kind === 'SIGNAL_PYLON') {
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
                    if (activeGeo.exit.x < 0 || activeGeo.exit.y < 0) return [];
                    let bx = activeGeo.exit.x;
                    let by = activeGeo.exit.y;
                    let foundBulkheadWall = false;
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
                        foundBulkheadWall = true;
                        break;
                      }
                    }
                    if (!foundBulkheadWall) return [];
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

          // Sector 05 open center pit edge descent prompt
          if (
            layout.id === 'megastructure-05' &&
            s05SiegeRef.current.breached &&
            !s05SiegeRef.current.hatchTriggered &&
            (cam.eyeZ ?? 0.5) > -0.6
          ) {
            const pDx = 16.5 - cam.x;
            const pDy = 16.5 - cam.y;
            const edgeDist = Math.hypot(
              Math.max(0, Math.abs(pDx) - 1.5),
              Math.max(0, Math.abs(pDy) - 1.5)
            );
            const centerDist = Math.hypot(pDx, pDy);
            const dot = (pDx * dirX + pDy * dirY) / Math.max(0.01, centerDist);
            if (edgeDist < 1.35 && (dot > 0.12 || (cam.pitch ?? 0) < -0.22)) {
              bestScore = edgeDist;
              bestTarget = {
                kind: 'EXIT',
                id: 'bh-05-hatch',
                title: 'CENTRAL FLOOR HATCH // SECTOR 06',
                subtitle: 'PORT 443 BREACHED // DROP SHAFT OPEN',
                verb: 'DESCEND TO SECTOR 06',
                bulkhead: {
                  id: 'bh-05-hatch',
                  x: 16,
                  y: 18,
                  wallX: 16,
                  wallY: 16,
                  label: 'CENTRAL FLOOR HATCH // SECTOR 06 DESCENT',
                  role: 'DESCENT_B',
                  targetDepth: 6,
                },
              };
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
          const nachtHit = findNachtInteractTarget(nachtSessionRef.current, cam.x, cam.y, dirX, dirY, bestScore);
          if (nachtHit) {
            bestScore = nachtHit.score;
            bestTarget = nachtHit.target;
          }
        }

        const promptKey = bestTarget
          ? `${bestTarget.kind}:${bestTarget.id}:${bestTarget.verb}:${bestTarget.title}:${bestTarget.subtitle}`
          : '';
        if (promptKey !== sim.lastPromptKey) {
          sim.lastPromptKey = promptKey;
          interactTargetRef.current = bestTarget;
          setInteractTarget(bestTarget);
        }
      } else if (liveTerminalCombatRef.current && !sim.exited && layout.megastructure) {
        const c = megaCombatRef.current;
        const w = megaWeaponRef.current;
        const hasWeaponNow = megaStoryRef.current.hasMegaWeapon;
        const vitalBefore = c.hp + c.shield;

        c.hurtFlash = Math.max(0, c.hurtFlash - dt * 2.4);
        c.hitmarker = Math.max(0, c.hitmarker - dt * 4.2);
        c.hurtDirTimer = Math.max(0, c.hurtDirTimer - dt * 1.25);

        if (w.overheated) {
          c.rechargeAcc = 0;
          c.rechargeDelay = 0;
          w.overheatTimer = Math.max(0, (w.overheatTimer ?? 0) - dt);
          if (w.overheatTimer <= 0) {
            w.overheated = false;
            w.manualVent = false;
            w.overheatTimer = 0;
            w.charge = w.maxCharge;
            try { ChiptuneAudio.playArcLanceCoolComplete?.(w.weaponId === 'PISTOL' ? 1.38 : 1.0); } catch {}
          }
        } else {
          c.rechargeAcc = 0;
          c.rechargeDelay = 0;
        }

        const inS04Abyss = layout.id === 'megastructure-04' && liveGeoRef.current.layerId === '04-ABYSS';
        megaProjectilesRef.current = stepMegaProjectiles({
          dt,
          cam,
          geo: liveGeoRef.current,
          combat: c,
          enemies: inS04Abyss ? [] : megaEnemiesRef.current,
          enemyAi: megaEnemyAiRef.current,
          projectiles: megaProjectilesRef.current,
          stalkerEnabled: false,
          stalker: stalkerRef.current,
          showWhisper,
          wrapAround: Boolean(layout.wrapAround),
          portalSwaps: liveGeoRef.current.portalSwaps,
          activeLayerId: liveGeoRef.current.layerId,
        });

        const aiFrozen = Boolean(megaDebugFlagsRef.current.disableEnemies);
        const combatActive = hasWeaponNow && !aiFrozen;
        if (!inS04Abyss) {
          stepMegaEnemiesAi({
            dt,
            cam,
            geo: liveGeoRef.current,
            combat: c,
            enemies: megaEnemiesRef.current,
            enemyAi: megaEnemyAiRef.current,
            projectiles: megaProjectilesRef.current,
            isNacht: false,
            nachtSession: nachtSessionRef.current,
            combatActive,
            aiFrozen,
            hasLineOfSight,
            wrapAround: Boolean(layout.wrapAround),
            portalSwaps: liveGeoRef.current.portalSwaps,
            activeLayerId: liveGeoRef.current.layerId,
          });
        }

        tickSector02Pressure(dt, aiFrozen);
        tickSector05Siege(dt, aiFrozen);

        // Auto-eject from Uplink console on incoming damage so the player can fight back
        if (c.hp > 0 && c.hp + c.shield < vitalBefore - 0.01) {
          setActiveTerminal(null);
          wantResumeLockRef.current = true;
          try { ChiptuneAudio.playTerminalBeep?.('close'); } catch {}
          showWhisper('UPLINK INTERRUPTED // INCOMING FIRE — PROGRESS SAVED', 2800, 'CRITICAL');
        }

        // Emergency sector reboot at 0% Vitality
        if (c.hp <= 0) {
          setActiveTerminal(null);
          adsHeldRef.current = false;
          adsBlendRef.current = 0;
          setIsAds(false);
          megaWeaponRef.current.ads = 0;
          c.hp = 100;
          c.shield = 100;
          c.hpRegenDelay = 0;
          c.hpRegenerating = false;
          c.hurtFlash = 1.0;
          let rstX = layout.start.x;
          let rstY = layout.start.y;
          if (layout.id === 'megastructure-02' && megaStoryRef.current.gvUploaded && layout.megaLayers?.['02-ALARM']) {
            const alarmGeo = buildLiveGeoForLayer(layout, '02-ALARM');
            liveGeoRef.current = alarmGeo;
            activeGeo = alarmGeo;
            sim.shiftStates = alarmGeo.shiftStates;
            sim.lastAutomapLayer = '';
            rstX = 24;
            rstY = 4;
          } else if (
            layout.id === 'megastructure-08' &&
            !megaStoryRef.current.relaysUnlocked?.['sandbox-anchor-08'] &&
            layout.megaLayers?.['08-A']
          ) {
            const cleanGeo = buildLiveGeoForLayer(layout, '08-A');
            liveGeoRef.current = cleanGeo;
            activeGeo = cleanGeo;
            sim.shiftStates = cleanGeo.shiftStates;
            sim.lastAutomapLayer = '';
          }
          const rstGroundH = activeGeo.floorH ? (activeGeo.floorH[rstY]?.[rstX] ?? 0) : 0;
          cam.x = rstX + 0.5;
          cam.y = rstY + 0.5;
          cam.eyeZ = rstGroundH + 0.5;
          sim.velX = 0;
          sim.velY = 0;
          sim.velZ = 0;
          sim.lastSafeX = cam.x;
          sim.lastSafeY = cam.y;
          sim.lastSafeZ = cam.eyeZ;
          showWhisper('SUIT INTEGRITY CRITICAL // SECTOR REBOOT', 2800, 'CRITICAL');
          seedMegaEnemiesForLayout(layout);
          c.weaponGraceTimer = 2.5;
        }

        // Throttled HUD sync while wired into live terminal
        megaHudSyncRef.current += dt;
        if (megaHudSyncRef.current >= 0.033) {
          megaHudSyncRef.current = 0;
          let hostilesAlive = 0;
          const hostilesTotal = megaEnemiesRef.current.length;
          for (const en of megaEnemiesRef.current) {
            if (en.state !== 'DEAD') hostilesAlive += 1;
          }
          setMegaHudCombat((prev) => ({
            ...prev,
            hp: Math.round(c.hp),
            maxHp: Math.round(c.maxHp),
            shield: Math.round(c.shield),
            charge: w.charge,
            maxCharge: w.maxCharge,
            overheated: Boolean(w.overheated),
            manualVent: Boolean(w.manualVent),
            overheatTimer: Math.max(0, w.overheatTimer ?? 0),
            overheatDuration: Math.max(0.1, w.overheatDuration ?? ARC_LANCE_OVERHEAT_SEC),
            hurtFlash: c.hurtFlash,
            hostilesAlive,
            hostilesTotal,
          }));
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
          const baseRenderTheme =
            layout.megastructure && activeGeo.wallHeightScaleOverride !== undefined
              ? { ...theme, wallHeightScale: activeGeo.wallHeightScaleOverride }
              : theme;
          const renderTheme =
            layout.id === 'megastructure-06' && s06AmberRef.current
              ? {
                  ...baseRenderTheme,
                  baseAmbientOverride: 0.34,
                  megaFogDensity: 0.115,
                  megaFogRgb: [50, 26, 7] as [number, number, number],
                  megaLanternRgb: [1.16, 0.76, 0.26] as [number, number, number],
                  megaLanternStrength: 0.74,
                  ceilTop: '#1d0f04',
                  ceilBottom: '#4e2708',
                }
              : layout.id === 'megastructure-08' && s08BreachedRef.current
                ? (() => {
                    const kc = s08VaultRef.current.killedCount;
                    if (kc >= 3) {
                      return {
                        ...baseRenderTheme,
                        id: 'biome-megastructure-08-breach',
                        megaStyle: 'TRENCH' as const,
                        wallHeightScale: 12.6,
                        baseAmbientOverride: 0.21,
                        megaFogDensity: 0.062,
                        megaFogRgb: [8, 14, 21] as [number, number, number],
                        megaLanternRgb: [0.84, 0.94, 1.0] as [number, number, number],
                        megaLanternStrength: 0.70,
                        voidColor: '#05080d',
                        ceilTop: '#04080e',
                        ceilBottom: '#102030',
                      };
                    }
                    if (kc === 2) {
                      return {
                        ...baseRenderTheme,
                        id: 'biome-megastructure-08-breach',
                        megaStyle: 'TRENCH' as const,
                        wallHeightScale: 12.6,
                        baseAmbientOverride: 0.11,
                        megaFogDensity: 0.092,
                        megaFogRgb: [19, 6, 9] as [number, number, number],
                        megaLanternRgb: [0.95, 0.78, 0.76] as [number, number, number],
                        megaLanternStrength: 0.64,
                        voidColor: '#090305',
                        ceilTop: '#060204',
                        ceilBottom: '#24090e',
                      };
                    }
                    if (kc === 1) {
                      return {
                        ...baseRenderTheme,
                        id: 'biome-megastructure-08-breach',
                        megaStyle: 'TRENCH' as const,
                        wallHeightScale: 12.6,
                        baseAmbientOverride: 0.14,
                        megaFogDensity: 0.084,
                        megaFogRgb: [11, 8, 12] as [number, number, number],
                        megaLanternRgb: [0.86, 0.90, 0.98] as [number, number, number],
                        megaLanternStrength: 0.66,
                        voidColor: '#060408',
                        ceilTop: '#040307',
                        ceilBottom: '#1a0e14',
                      };
                    }
                    return {
                      ...baseRenderTheme,
                      id: 'biome-megastructure-08-breach',
                      megaStyle: 'TRENCH' as const,
                      wallHeightScale: 12.6,
                      baseAmbientOverride: 0.23,
                      megaFogDensity: 0.064,
                      megaFogRgb: [12, 13, 18] as [number, number, number],
                      megaLanternRgb: [0.88, 0.93, 1.0] as [number, number, number],
                      megaLanternStrength: 0.68,
                      voidColor: '#06070c',
                      ceilTop: '#05060b',
                      ceilBottom: '#161420',
                    };
                  })()
                : layout.id === 'megastructure-09'
                  ? (() => {
                      const end = megaStoryRef.current.megaEnding;
                      if (end === 'COMPLIANCE') {
                        return {
                          ...baseRenderTheme,
                          id: 'biome-megastructure-09',
                          megaStyle: 'ABYSS' as const,
                          wallHeightScale: 15.0,
                          baseAmbientOverride: 0.34,
                          megaFogDensity: 0.032,
                          megaFogRgb: [16, 36, 52] as [number, number, number],
                          megaLanternRgb: [0.80, 0.96, 1.0] as [number, number, number],
                          megaLanternStrength: 0.72,
                          voidColor: '#071420',
                          ceilTop: '#06121d',
                          ceilBottom: '#1f4d6e',
                        };
                      }
                      if (end === 'SEVERANCE') {
                        return {
                          ...baseRenderTheme,
                          id: 'biome-megastructure-09',
                          megaStyle: 'ABYSS' as const,
                          wallHeightScale: 15.0,
                          baseAmbientOverride: 0.06,
                          megaFogDensity: 0.078,
                          megaFogRgb: [8, 5, 7] as [number, number, number],
                          megaLanternRgb: [0.92, 0.80, 0.74] as [number, number, number],
                          megaLanternStrength: 0.62,
                          voidColor: '#030203',
                          ceilTop: '#020203',
                          ceilBottom: '#120709',
                        };
                      }
                      if (end === 'THIRD_PATH') {
                        return {
                          ...baseRenderTheme,
                          id: 'biome-megastructure-09',
                          megaStyle: 'ABYSS' as const,
                          wallHeightScale: 15.0,
                          baseAmbientOverride: 0.28,
                          megaFogDensity: 0.036,
                          megaFogRgb: [14, 24, 22] as [number, number, number],
                          megaLanternRgb: [1.0, 0.94, 0.78] as [number, number, number],
                          megaLanternStrength: 0.72,
                          voidColor: '#060c0a',
                          ceilTop: '#050b09',
                          ceilBottom: '#1c2f2a',
                        };
                      }
                      return baseRenderTheme;
                    })()
                  : baseRenderTheme;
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
            megaEnemies:
              layout.megastructure && !(layout.id === 'megastructure-04' && activeGeo.layerId === '04-ABYSS')
                ? megaEnemiesRef.current
                : [],
            megaProjectiles: layout.megastructure ? megaProjectilesRef.current : [],
            megaWeapon: layout.megastructure
              ? (() => {
                  const nsN = nachtSessionRef.current;
                  const isN = layout.id === 'mega-nacht-test';
                  const curWid = megaWeaponRef.current.weaponId ?? 'ARC_LANCE';
                  const soleForging =
                    isN &&
                    nsN.packAPunch.phase !== 'IDLE' &&
                    nsN.weapons.length === 1 &&
                    nsN.packAPunch.weaponId === curWid;
                  return {
                    ...megaWeaponRef.current,
                    equipped:
                      !soleForging &&
                      (layout.id === 'mega-combat-test-range' || isN
                        ? rangeArmedRef.current
                        : megaStoryRef.current.hasMegaWeapon),
                    upgraded: isN && Boolean(nsN.upgradedWeapons[curWid]),
                    meleeSwing: isN ? meleeStateRef.current.slashFlash : 0,
                  };
                })()
              : null,
            nachtDrops: layout.id === 'mega-nacht-test' ? nachtSessionRef.current.drops : undefined,
            nachtBoxGlow:
              layout.id === 'mega-nacht-test' &&
              (nachtSessionRef.current.mysteryBox.phase === 'ROLLING' ||
                nachtSessionRef.current.mysteryBox.phase === 'READY')
                ? 1
                : 0,
            nachtBoxWeapon:
              layout.id === 'mega-nacht-test' &&
              (nachtSessionRef.current.mysteryBox.phase === 'ROLLING' ||
                nachtSessionRef.current.mysteryBox.phase === 'READY') &&
              nachtSessionRef.current.mysteryBox.displayWeapon
                ? {
                    weaponId: nachtSessionRef.current.mysteryBox.displayWeapon,
                    phase: nachtSessionRef.current.mysteryBox.phase,
                    lift:
                      nachtSessionRef.current.mysteryBox.phase === 'READY'
                        ? 1
                        : Math.max(0, Math.min(1, (3.2 - nachtSessionRef.current.mysteryBox.timer) / 2.2)),
                    urgent:
                      nachtSessionRef.current.mysteryBox.phase === 'READY' &&
                      nachtSessionRef.current.mysteryBox.timer <= 3.0,
                  }
                : null,
            nachtPapState:
              layout.id === 'mega-nacht-test'
                ? {
                    phase: nachtSessionRef.current.packAPunch.phase,
                    weaponId: nachtSessionRef.current.packAPunch.weaponId,
                    progress:
                      nachtSessionRef.current.packAPunch.phase === 'FORGING'
                        ? Math.max(0, Math.min(1, 1 - nachtSessionRef.current.packAPunch.timer / 2.8))
                        : 1,
                  }
                : null,
            nachtRadioOn: layout.id === 'mega-nacht-test' && nachtSessionRef.current.radioOn,
            nachtCoopPlayers:
              layout.id === 'mega-nacht-test' && remoteCoopPlayersRef.current.size > 0
                ? (() => {
                    const alpha = Math.min(1, 1 - Math.exp(-14 * Math.min(0.1, dt)));
                    const list: FpsCoopPlayer[] = [];
                    const nowMs = performance.now();
                    for (const [id, rp] of remoteCoopPlayersRef.current.entries()) {
                      if (nowMs - rp.lastSeen > 8000) {
                        remoteCoopPlayersRef.current.delete(id);
                        continue;
                      }
                      const d = Math.hypot(rp.tx - rp.x, rp.ty - rp.y);
                      if (d > 6) {
                        rp.x = rp.tx;
                        rp.y = rp.ty;
                        rp.angle = rp.tangle;
                      } else {
                        rp.x += (rp.tx - rp.x) * alpha;
                        rp.y += (rp.ty - rp.y) * alpha;
                        let da = ((rp.tangle - rp.angle + Math.PI) % (Math.PI * 2)) - Math.PI;
                        if (da < -Math.PI) da += Math.PI * 2;
                        rp.angle += da * alpha;
                      }
                      list.push(rp);
                    }
                    return list;
                  })()
                : undefined,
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
            'ELEV +04.2 // OVERFLOW',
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
                ? (() => {
                    const mapCfg = getNachtMapConfig(layout.nachtMapId);
                    const fl = mapCfg.floorLabels?.[cam.x >= 32 ? 1 : 0] ?? (cam.x >= 32 ? '2F UPPER DECK' : '1F GROUND');
                    return `${fl} // ${mapCfg.shortName}`;
                  })()
                : `ELEV ${formatElev(Number(relElev))} // LAYER ${activeGeo.layerId}`;
        }
      }

      // Adaptive automap: redraws every frame while the player is moving or turning (so the
      // minimap never visibly steps against the 60 Hz viewport) and drops to ~10 Hz when idle.
      // Disabled in POST_BOSS dungeons, or when hidden via [M] in Nacht.
      let automapMs = 0;
      const skipNachtMap = layout.id === 'mega-nacht-test' && nachtMinimapHiddenRef.current;
      if (mode !== 'POST_BOSS' && !skipNachtMap) {
        const automapLayerKey =
          layout.id === 'mega-nacht-test'
            ? `${activeGeo.layerId}:${cam.x < 32 ? 1 : 2}`
            : activeGeo.layerId;
        const moved =
          Math.abs(cam.x - sim.lastAutomapX) > 0.002 ||
          Math.abs(cam.y - sim.lastAutomapY) > 0.002 ||
          Math.abs(normalizeAngleDiff(cam.angle, sim.lastAutomapAng)) > 0.002;
        const minimapIntervalMs = layout.id === 'mega-nacht-test' ? 65 : 0;
        if ((moved && now - sim.lastAutomapAt >= minimapIntervalMs) || now - sim.lastAutomapAt >= 100 || automapLayerKey !== sim.lastAutomapLayer) {
          sim.lastAutomapAt = now;
          sim.lastAutomapX = cam.x;
          sim.lastAutomapY = cam.y;
          sim.lastAutomapAng = cam.angle;
          sim.lastAutomapLayer = automapLayerKey;
          const aT = perfOn ? performance.now() : 0;
          drawAutomapCanvas(minimapCanvasRef.current, false);
          if (perfOn) automapMs = performance.now() - aT;
        }
      }

      const sh = screenShakeRef.current;
      if (canvasRef.current) {
        if (sh.timer > 0) {
          sh.timer = Math.max(0, sh.timer - dt);
          const frac = sh.duration > 0 ? sh.timer / sh.duration : 0;
          const mag = sh.intensity * frac * frac;
          const sx = (Math.random() * 2 - 1) * mag;
          const sy = (Math.random() * 2 - 1) * mag * 0.85;
          canvasRef.current.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) scale(1.03)`;
        } else if (canvasRef.current.style.transform) {
          canvasRef.current.style.transform = '';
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
      if (hasMegaLance) {
        adsHeldRef.current = true;
        if (!megaWeaponRef.current.overheated) setIsAds(true);
      }
      if (!wasLocked && canvasRef.current?.requestPointerLock) {
        try {
          const res = canvasRef.current.requestPointerLock() as unknown as Promise<void> | undefined;
          if (res && typeof res.catch === 'function') res.catch(() => {});
        } catch {}
      }
      return;
    }

    // Left-click fires Arc-Lance immediately (including while holding RMB ADS) and acquires pointer lock if needed
    if (e.button === 0 && hasMegaLance) {
      mouseFireHeldRef.current = true;
      fireMegaWeapon();
      if (!wasLocked && canvasRef.current?.requestPointerLock) {
        try {
          const res = canvasRef.current.requestPointerLock() as unknown as Promise<void> | undefined;
          if (res && typeof res.catch === 'function') res.catch(() => {});
        } catch {}
      }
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

    const adsB = adsBlendRef.current;
    const sAds = adsB * adsB * (3 - 2 * adsB);
    const adsSens = 1 - sAds * 0.58;
    camRef.current.angle += dx * 0.0044 * adsSens;
    camRef.current.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, camRef.current.pitch - dy * 0.0018 * adsSens));
  };

  const handleViewportPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    if ((e.buttons & 1) === 0) {
      dragLookRef.current.active = false;
      mouseFireHeldRef.current = false;
    }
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
          : interactTarget?.kind === 'NACHT_DOOR'
            ? '#f97316'
            : interactTarget?.kind === 'NACHT_WALLBUY'
              ? interactTarget.verb === 'AMMO FULL'
                ? '#64748b'
                : interactTarget.verb.startsWith('NEED')
                  ? '#f87171'
                  : interactTarget.verb === 'BUY AMMO'
                    ? '#34d399'
                    : '#22d3ee'
              : interactTarget?.kind === 'NACHT_BOX'
                ? '#fbbf24'
                : interactTarget?.kind === 'NACHT_PERK'
                  ? interactTarget.perk.color
                  : interactTarget?.kind === 'NACHT_PAP'
                    ? '#c084fc'
                    : interactTarget?.kind === 'NACHT_RADIO'
                      ? '#34d399'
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
  const maxHpHud = Math.max(1, megaHudCombat.maxHp ?? 100);
  const isMegaRegen = Boolean(megaHudCombat.hpRegenerating);
  const isMegaCritical = megaHudCombat.hp <= Math.round(maxHpHud * 0.35);
  const megaPanelAccent =
    megaHudCombat.overheated || isMegaCritical
      ? '#ef4444'
      : isMegaRegen || isMegaArmed
        ? '#38bdf8'
        : '#64748b';

  /** The campaign itself: the outpost and the range keep their own plain frames */
  const isCampaign = isMega && !combatRangeActive && !nachtTestActive;
  const hudCorners = isCampaign ? (
    <>
      <span className="pointer-events-none absolute -top-px -left-px w-2 h-2 border-t border-l border-[#94a3b8]" />
      <span className="pointer-events-none absolute -top-px -right-px w-2 h-2 border-t border-r border-[#94a3b8]" />
      <span className="pointer-events-none absolute -bottom-px -left-px w-2 h-2 border-b border-l border-[#94a3b8]" />
      <span className="pointer-events-none absolute -bottom-px -right-px w-2 h-2 border-b border-r border-[#94a3b8]" />
    </>
  ) : null;

  return (
    <div
      className={
        isMega
          ? 'relative w-full h-full select-none overflow-hidden text-[#cbd5e1] font-mono'
          : 'relative w-full h-full select-none overflow-hidden text-[#e7decb]'
      }
      style={{ backgroundColor: theme.voidColor }}
      onContextMenu={(e) => e.preventDefault()}
      onWheel={(e) => {
        if ((layoutRef.current.id !== 'mega-combat-test-range' && layoutRef.current.id !== 'mega-nacht-test') || modalPausedRef.current) return;
        if (Math.abs(e.deltaY) < 4) return;
        const order: MegaWeaponId[] =
          layoutRef.current.id === 'mega-combat-test-range'
            ? COMBAT_TEST_WEAPON_ORDER
            : nachtSessionRef.current.weapons;
        if (order.length <= 1) return;
        const curIdx = Math.max(0, order.indexOf(megaWeaponRef.current.weaponId ?? order[0]));
        const nextId = order[(curIdx + (e.deltaY > 0 ? 1 : -1) + order.length) % order.length];
        switchMegaWeapon(nextId);
      }}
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
        data-fps-canvas="1"
        width={1280}
        height={720}
        className="absolute inset-0 w-full h-full block cursor-crosshair [image-rendering:pixelated]"
      />

      <pre
        ref={perfOverlayRef}
        data-testid="perf-overlay"
        className={`absolute left-4 ${isTouchMode ? 'top-[108px]' : 'bottom-[172px]'} z-[60] pointer-events-none m-0 px-2 py-1 bg-black/75 border border-[#4ade80]/60 text-[10px] leading-[1.25] font-mono text-[#86efac] empty:hidden`}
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

      {/* Halo/CoD Hybrid Combat Vignette (persistent crimson tunnel on vital loss + impact spike + cyan shield recharge shimmer) */}
      {isMega && (megaHudCombat.hurtFlash > 0.02 || megaHudCombat.hp < maxHpHud) && (() => {
        const missing = Math.max(0, Math.min(1, (maxHpHud - megaHudCombat.hp) / maxHpHud));
        const critPulse = isMegaCritical ? 0.16 : 0;
        const redAlpha = Math.min(0.88, Math.max(megaHudCombat.hurtFlash * 0.65, missing * 0.62 + critPulse));
        const spread = Math.round(90 + missing * 80 + megaHudCombat.hurtFlash * 42);
        return (
          <div
            className={`absolute inset-0 z-30 pointer-events-none ${isMegaCritical ? 'animate-pulse' : ''}`}
            style={{
              boxShadow: `inset 0 0 ${spread}px rgba(185, 28, 28, ${redAlpha.toFixed(3)})`,
            }}
          />
        );
      })()}
      {isMega && !nachtTestActive && megaHudCombat.hpRegenerating && megaHudCombat.shield < 100 && (
        <div
          className="absolute inset-0 z-30 pointer-events-none"
          style={{
            boxShadow: 'inset 0 0 70px rgba(56, 189, 248, 0.16)',
          }}
        />
      )}
      {isMega && nachtTestActive && nachtHud.nukeFlash > 0.02 && (
        <div
          className="absolute inset-0 z-30 pointer-events-none"
          style={{
            backgroundColor: `rgba(255, 250, 224, ${(Math.min(1, nachtHud.nukeFlash) * 0.58).toFixed(3)})`,
          }}
        />
      )}

      {/* Lantern bash rendered in fpsRenderer */}
      {isMega && nachtTestActive && (coopCombatHud.downed || coopCombatHud.dead || coopCombatHud.reviveTargetName) && (
        <div
          data-testid="nacht-downed-hud"
          className="absolute left-1/2 bottom-[24%] -translate-x-1/2 z-40 pointer-events-none flex flex-col items-center gap-2 font-mono"
        >
          {coopCombatHud.downed && (
            <div className="px-4 py-2 bg-[#1a0505]/92 border border-[#ef4444] shadow-[0_0_24px_rgba(239,68,68,0.55)] flex flex-col items-center gap-1.5 min-w-[260px]">
              <div className="text-xs font-black tracking-[0.22em] text-[#fca5a5]">
                DOWNED // BLEEDING OUT ({Math.ceil(coopCombatHud.bleedTimer)}s)
              </div>
              <div className="w-full h-2 bg-[#2b0909] border border-[#7f1d1d] overflow-hidden">
                <div
                  className="h-full bg-[#ef4444]"
                  style={{ width: `${Math.max(0, Math.min(100, (coopCombatHud.bleedTimer / 30) * 100)).toFixed(1)}%` }}
                />
              </div>
            </div>
          )}
          {coopCombatHud.dead && (
            <div className="px-4 py-2 bg-[#0a0e13]/92 border border-[#64748b] text-xs font-black tracking-[0.2em] text-[#cbd5e1]">
              KIA // REDEPLOYING NEXT ROUND
            </div>
          )}
          {!coopCombatHud.downed && !coopCombatHud.dead && coopCombatHud.reviveTargetName && (
            <div className="px-4 py-2 bg-[#0a0e13]/92 border border-[#34d399] shadow-[0_0_20px_rgba(52,211,153,0.45)] flex flex-col items-center gap-1.5 min-w-[240px]">
              <div className="text-xs font-black tracking-[0.18em] text-[#6ee7b7]">
                HOLD [E] TO REVIVE {coopCombatHud.reviveTargetName}
              </div>
              {coopCombatHud.reviveProgress > 0.01 && (
                <div className="w-full h-2 bg-[#052e16] border border-[#059669] overflow-hidden">
                  <div
                    className="h-full bg-[#34d399]"
                    style={{ width: `${Math.min(100, coopCombatHud.reviveProgress * 100).toFixed(1)}%` }}
                  />
                </div>
              )}
            </div>
          )}
        </div>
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
      {isMega && (isMegaArmed || combatRangeActive || nachtTestActive || megaHudCombat.hp < maxHpHud || (!nachtTestActive && megaHudCombat.shield < 100)) && (() => {
        const bootFrac =
          isMegaArmed && (megaHudCombat.equipBoot ?? 0) > 0.02
            ? Math.max(0, Math.min(1, 1 - (megaHudCombat.equipBoot ?? 0) / 1.15))
            : 1;
        const shownShield = Math.round(megaHudCombat.shield * bootFrac);
        const shownHp = Math.round(megaHudCombat.hp * bootFrac);
        const shownCharge = Math.round(megaHudCombat.charge * bootFrac);
        const isShieldDepleted = megaHudCombat.shield <= 0;
        const isShieldLow = megaHudCombat.shield > 0 && megaHudCombat.shield <= 25;
        const shieldColor = isMegaRegen
          ? '#38bdf8'
          : isShieldLow
            ? '#f59e0b'
            : '#7dd3fc';
        const vitalColor = isMegaCritical
          ? '#ef4444'
          : megaHudCombat.hp < Math.round(maxHpHud * 0.7)
            ? '#f59e0b'
            : '#4ade80';
        const nachtPanelAccent = isMegaCritical
          ? '#ef4444'
          : isMegaRegen
            ? '#4ade80'
            : '#38bdf8';
        return (
          <div
            className={`absolute left-4 z-20 pointer-events-none flex flex-col items-start gap-1.5 ${
              isTouchMode ? 'bottom-[140px]' : 'bottom-4'
            }`}
          >
            {/* Nacht Points & Floating Delta Stack */}
            {nachtTestActive && !nachtGameOver && (
              <div data-testid="nacht-points-hud" className="relative flex items-center gap-2 font-mono">
                <div className="px-3 py-1 bg-[#0a0e13]/92 border border-[#334155] border-l-2 border-l-[#fbbf24] shadow-[0_6px_18px_rgba(0,0,0,0.85)] flex items-baseline gap-2">
                  <span className="text-[9.5px] font-bold tracking-[0.2em] text-[#94a3b8]">PTS</span>
                  <span className="text-xl font-black leading-none tracking-[0.06em] text-[#fbbf24]">
                    {nachtHud.points.toLocaleString()}
                  </span>
                  {nachtHud.doublePointsTimer > 0.05 && (
                    <span className="text-[9px] font-black px-1 py-0.5 bg-[#78350f]/90 border border-[#fbbf24] text-[#fef08a]">
                      2X
                    </span>
                  )}
                </div>
                <div
                  data-testid="nacht-tactical-hud"
                  className="px-2.5 py-1 bg-[#0a0e13]/92 border border-[#334155] flex items-center gap-2.5 text-[10px] font-bold tracking-[0.12em] text-[#cbd5e1]"
                >
                  <span className={coopCombatHud.grenades > 0 ? 'text-[#fb923c]' : 'text-[#64748b]'}>
                    [G/M5] FRAG x{coopCombatHud.grenades}
                  </span>
                  <span className="text-[#475569]">|</span>
                  <span className="text-[#38bdf8]">[V/M4] MELEE</span>
                </div>
                {nachtHud.pointPopups.length > 0 && (
                  <div className="flex flex-col-reverse gap-0.5">
                    {nachtHud.pointPopups.map((p) => {
                      const alpha = Math.max(0, Math.min(1, p.timer / 0.45));
                      const isPos = p.delta >= 0;
                      return (
                        <div
                          key={p.id}
                          className={`text-[11px] font-black tracking-[0.08em] whitespace-nowrap drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)] ${
                            isPos ? 'text-[#fde047]' : 'text-[#f87171]'
                          }`}
                          style={{ opacity: alpha }}
                        >
                          {isPos ? `+${p.delta}` : p.delta}
                          {p.label ? ` ${p.label}` : ''}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Nacht Active Cyber-Perks Bar */}
            {nachtTestActive && !nachtGameOver && NACHT_PERK_DEFS.some((pk) => nachtHud.perks[pk.id]) && (
              <div data-testid="nacht-perks-hud" className="flex items-center gap-1.5 font-mono">
                {NACHT_PERK_DEFS.filter((pk) => nachtHud.perks[pk.id]).map((pk) => (
                  <div
                    key={pk.id}
                    className="px-2 py-0.5 bg-[#0a0e13]/92 border text-[9.5px] font-black uppercase tracking-[0.16em]"
                    style={{
                      borderColor: pk.color,
                      color: pk.color,
                      boxShadow: `0 0 10px ${pk.color}44`,
                    }}
                  >
                    {pk.shortTag}
                  </div>
                ))}
              </div>
            )}

            <div
              data-testid="mega-combat-hud"
              className={`relative font-mono bg-[#0a0e13]/92 border border-[#334155] border-l-2 shadow-[0_8px_24px_rgba(0,0,0,0.85)] transition-opacity duration-200 ${
                isTouchMode ? 'px-2.5 py-1.5 min-w-[196px]' : 'px-3 py-2 min-w-[218px]'
              }`}
              style={{
                borderLeftColor: nachtTestActive ? nachtPanelAccent : megaPanelAccent,
                opacity: isMegaArmed ? 0.25 + bootFrac * 0.75 : 1,
              }}
            >
              {hudCorners}
              {/* Regenerating Energy Shield Bar (disabled in Nacht) */}
              {!nachtTestActive && (
                <>
                  <div className="flex items-center justify-between text-[10px] tracking-[0.14em] text-[#94a3b8] mb-0.5">
                    <span className={isMegaRegen ? 'text-[#38bdf8]' : isShieldDepleted ? 'text-[#ef4444] font-bold' : isShieldLow ? 'text-[#f59e0b] font-bold' : ''}>
                      {isMegaRegen ? 'SHIELD // RECHARGING' : isShieldDepleted ? 'SHIELD // DEPLETED' : 'SHIELD'}
                    </span>
                    <span
                      className={
                        isShieldDepleted
                          ? 'text-[#ef4444] font-bold'
                          : isMegaRegen
                            ? 'text-[#7dd3fc] font-bold'
                            : isShieldLow
                              ? 'text-[#f59e0b] font-bold'
                              : 'text-[#bae6fd]'
                      }
                    >
                      {shownShield}%
                    </span>
                  </div>
                  <div className="relative w-full h-1.5 bg-[#16202c] mb-1.5 overflow-hidden border border-[#1e293b]">
                    <div
                      className="h-full transition-all duration-100"
                      style={{
                        width: `${shownShield}%`,
                        backgroundColor: shieldColor,
                        boxShadow: isMegaRegen ? '0 0 10px rgba(56, 189, 248, 0.75)' : 'none',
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
                </>
              )}

              {/* Suit Vital / Health Bar */}
              <div className="flex items-center justify-between text-[10px] tracking-[0.14em] text-[#94a3b8] mb-0.5">
                <span
                  className={
                    isMegaCritical
                      ? 'text-[#ef4444] font-bold animate-pulse'
                      : nachtTestActive && isMegaRegen
                        ? 'text-[#4ade80] font-bold'
                        : ''
                  }
                >
                  {nachtTestActive
                    ? isMegaCritical
                      ? 'HEALTH // CRITICAL'
                      : isMegaRegen
                        ? 'HEALTH // RECOVERING'
                        : 'HEALTH'
                    : isMegaCritical
                      ? 'VITAL // CRITICAL'
                      : 'VITAL'}
                </span>
                <span
                  className={
                    isMegaCritical
                      ? 'text-[#ef4444] font-bold animate-pulse'
                      : megaHudCombat.hp < Math.round(maxHpHud * 0.7)
                        ? 'text-[#f59e0b] font-bold'
                        : 'text-[#e2e8f0]'
                  }
                >
                  {nachtTestActive && maxHpHud > 100 ? `${shownHp} / ${maxHpHud}` : `${shownHp}%`}
                </span>
              </div>
              <div className="relative w-full h-1.5 bg-[#16202c] mb-2 overflow-hidden border border-[#1e293b]">
                <div
                  className="h-full transition-all duration-100"
                  style={{
                    width: `${Math.min(100, (shownHp / Math.max(1, maxHpHud)) * 100)}%`,
                    backgroundColor: vitalColor,
                    boxShadow: isMegaCritical
                      ? '0 0 8px rgba(239, 68, 68, 0.65)'
                      : nachtTestActive && isMegaRegen
                        ? '0 0 8px rgba(74, 222, 128, 0.55)'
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

              {nachtTestActive && nachtHud.packAPunchPhase !== 'IDLE' && nachtHud.weapons.length === 1 ? (
                <div className="flex items-center justify-between gap-3 text-[9.5px] tracking-[0.12em]">
                  <span className="text-[#e879f9] font-bold animate-pulse">
                    {nachtHud.packAPunchPhase === 'READY' ? 'OVERCLOCK READY' : 'FORGING WEAPON'}
                  </span>
                  <span className="text-[#f0abfc]">
                    {nachtHud.packAPunchPhase === 'READY' ? '[E] CLAIM AT BENCH' : 'STAND BY'}
                  </span>
                </div>
              ) : isMegaArmed ? (
                <>
                  {(() => {
                    const curHudWid = (megaHudCombat.weaponId ?? 'ARC_LANCE') as MegaWeaponId;
                    const hudDef = WEAPON_DEFS[curHudWid];
                    const isUpgradedWid = nachtTestActive && Boolean(nachtHud.upgradedWeapons[curHudWid]);
                    const hudDispName = isUpgradedWid ? NACHT_PAP_NAMES[curHudWid] : hudDef.hudName;
                    const maxC = Math.max(1, megaHudCombat.maxCharge ?? hudDef.maxAmmo);
                    const heatDur = Math.max(0.1, megaHudCombat.overheatDuration ?? hudDef.reloadSec);
                    const isManualVent = Boolean(megaHudCombat.overheated && megaHudCombat.manualVent);
                    const chargeRatio = megaHudCombat.charge / maxC;
                    const barPct = isManualVent
                      ? Math.max(0, Math.min(100, (1 - megaHudCombat.overheatTimer / heatDur) * 100))
                      : Math.max(0, Math.min(100, (megaHudCombat.overheatTimer / heatDur) * 100));
                    const cellCount = Math.min(12, Math.ceil(maxC / 2));
                    const useMagReserve = nachtTestActive;
                    return (
                      <>
                        <div className="flex items-center justify-between text-[10px] tracking-[0.14em] text-[#94a3b8] mb-1">
                          <span
                            className={
                              isManualVent
                                ? 'text-[#38bdf8] font-bold'
                                : megaHudCombat.overheated
                                  ? 'text-[#ef4444] font-bold animate-pulse'
                                  : isUpgradedWid
                                    ? 'text-[#f0abfc] font-bold'
                                    : ''
                            }
                          >
                            {isManualVent
                              ? `${useMagReserve || !hudDef.usesOverheat ? 'RELOAD' : 'VENTING'} ${megaHudCombat.overheatTimer.toFixed(1)}S`
                              : megaHudCombat.overheated
                                ? `OVERHEAT ${megaHudCombat.overheatTimer.toFixed(1)}S`
                                : (
                                  <>
                                    {hudDispName}
                                    {isUpgradedWid && (
                                      <span className="ml-1.5 px-1 py-[1px] bg-[#581c87]/90 border border-[#e879f9] text-[8px] text-[#fdf4ff]">
                                        MK.II
                                      </span>
                                    )}
                                  </>
                                )}
                          </span>
                          <span
                            className={
                              isManualVent
                                ? 'text-[#7dd3fc] font-bold'
                                : megaHudCombat.overheated
                                  ? 'text-[#fca5a5] font-bold'
                                  : megaHudCombat.charge <= 2
                                    ? 'text-[#ef4444] font-bold animate-pulse'
                                    : chargeRatio < 0.5
                                      ? 'text-[#f59e0b] font-bold'
                                      : isUpgradedWid
                                        ? 'text-[#e879f9] font-bold'
                                        : 'text-[#38bdf8] font-bold'
                            }
                          >
                            {isManualVent
                              ? useMagReserve
                                ? 'RELOADING'
                                : 'PURGING'
                              : megaHudCombat.overheated
                                ? 'VENTING'
                                : useMagReserve
                                  ? `${shownCharge} / ${nachtHud.activeReserve}`
                                  : `${shownCharge}/${maxC}`}
                          </span>
                        </div>
                        {megaHudCombat.overheated ? (
                          <div
                            className={`relative w-full h-2.5 bg-[#1e293b] border overflow-hidden ${
                              isManualVent ? 'border-[#0284c7]/80' : 'border-[#7f1d1d]/80'
                            }`}
                          >
                            <div
                              className={`h-full transition-all duration-75 ${isManualVent ? 'bg-[#38bdf8]' : 'bg-[#ef4444]'}`}
                              style={{ width: `${barPct}%` }}
                            />
                          </div>
                        ) : (
                          <div className="flex gap-1">
                            {Array.from({ length: cellCount }, (_, cellIdx) => {
                              const pipVal = (shownCharge * cellCount * 2) / Math.max(1, maxC);
                              const litA = maxC === cellCount * 2 ? shownCharge >= cellIdx * 2 + 1 : pipVal >= cellIdx * 2 + 1;
                              const litB = maxC === cellCount * 2 ? shownCharge >= cellIdx * 2 + 2 : pipVal >= cellIdx * 2 + 2;
                              const cellHex =
                                chargeRatio >= 0.5
                                  ? isUpgradedWid
                                    ? '#e879f9'
                                    : '#38bdf8'
                                  : chargeRatio >= 0.25
                                    ? '#f59e0b'
                                    : '#ef4444';
                              const cellGlow =
                                chargeRatio >= 0.5
                                  ? isUpgradedWid
                                    ? '0 0 6px rgba(232, 121, 249, 0.7)'
                                    : '0 0 6px rgba(56, 189, 248, 0.65)'
                                  : chargeRatio >= 0.25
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
                    );
                  })()}
                </>
              ) : (
                <div className="flex items-center justify-between gap-3 text-[9.5px] tracking-[0.12em]">
                  <span className="text-[#64748b]">SIDEARM // UNARMED</span>
                  <span className="text-[#94a3b8]">
                    {layout.id === 'mega-nacht-test' ? 'SEE WALL MOUNT' : 'FIND A LOCKER'}
                  </span>
                </div>
              )}

              {nachtTestActive && (
                <div className="flex items-center gap-1 mt-1.5 text-[8.5px] tracking-[0.12em]">
                  {Array.from({ length: 2 }, (_, slotIdx) => {
                    const slotWid = nachtHud.weapons[slotIdx];
                    const active = slotIdx === nachtHud.activeWeaponSlot && Boolean(slotWid);
                    const sDef = slotWid ? WEAPON_DEFS[slotWid] : null;
                    const sPap = Boolean(slotWid && nachtHud.upgradedWeapons[slotWid]);
                    const sLabel = slotWid ? (sPap ? NACHT_PAP_NAMES[slotWid] : sDef?.hudName) : null;
                    return (
                      <div
                        key={slotIdx}
                        className={`flex-1 px-1.5 py-0.5 border truncate ${
                          active
                            ? sPap
                              ? 'bg-[#3b0764]/80 border-[#e879f9] text-[#fdf4ff] font-bold'
                              : 'bg-[#082f49]/80 border-[#38bdf8] text-[#e0f2fe] font-bold'
                            : sLabel
                              ? sPap
                                ? 'bg-[#1e0a2e]/85 border-[#9333ea]/70 text-[#e879f9]'
                                : 'bg-[#06090d]/90 border-[#334155] text-[#94a3b8]'
                              : 'bg-[#06090d]/50 border-[#1e293b] text-[#475569]'
                        }`}
                      >
                        [{slotIdx + 1}] {sLabel ?? 'EMPTY'}
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="border-t border-[#1e293b] pt-1 mt-1.5 flex items-center justify-between text-[9px] tracking-[0.14em]">
                <span>
                  {isMegaArmed ? (
                    nachtTestActive ? (
                      megaHudCombat.overheated || megaHudCombat.manualVent ? (
                        <span className="text-[#38bdf8] font-bold">RELOADING</span>
                      ) : megaHudCombat.charge === 0 && nachtHud.activeReserve === 0 ? (
                        <span className="text-[#ef4444] font-bold animate-pulse">OUT OF AMMO</span>
                      ) : megaHudCombat.charge === 0 ? (
                        <span className="text-[#f59e0b] font-bold animate-pulse">[R] RELOAD</span>
                      ) : megaHudCombat.charge <= 2 && nachtHud.activeReserve === 0 ? (
                        <span className="text-[#ef4444] font-bold">AMMO LOW</span>
                      ) : megaHudCombat.charge < (megaHudCombat.maxCharge ?? 10) && nachtHud.activeReserve > 0 ? (
                        <span className="text-[#7dd3fc]">[R] RELOAD</span>
                      ) : (
                        <span className="text-[#38bdf8]">READY</span>
                      )
                    ) : megaHudCombat.graceTimer > 0.05 ? (
                      <span className="text-[#fbbf24]">GRACE {megaHudCombat.graceTimer.toFixed(1)}S</span>
                    ) : megaHudCombat.overheated && megaHudCombat.manualVent ? (
                      <span className="text-[#38bdf8] font-bold">PURGING</span>
                    ) : megaHudCombat.overheated ? (
                      <span className="text-[#ef4444] font-bold animate-pulse">OVERHEAT</span>
                    ) : megaHudCombat.charge <= 3 ? (
                      <span className="text-[#f59e0b] font-bold">CAP LOW // [R]</span>
                    ) : megaHudCombat.charge < (megaHudCombat.maxCharge ?? ARC_LANCE_MAX_CHARGE) ? (
                      <span className="text-[#7dd3fc]">[R] VENT</span>
                    ) : (
                      <span className="text-[#38bdf8]">CAP READY</span>
                    )
                  ) : (
                    <span className="text-[#64748b]">STANDBY</span>
                  )}
                </span>
                {nachtTestActive ? (
                  nachtHud.weapons.length > 1 ? (
                    <span className="text-[#94a3b8]">[Q] SWAP</span>
                  ) : (
                    <span className="text-[#64748b]">SLOT 1/2</span>
                  )
                ) : (
                  megaHudCombat.hostilesTotal > 0 && (
                    <span>
                      {megaHudCombat.hostilesAlive === 0 ? (
                        <span className="text-[#4ade80] font-bold">CLEAR</span>
                      ) : (
                        <span className="text-[#94a3b8]">
                          HOSTILES <span className="text-[#e2e8f0]">{megaHudCombat.hostilesAlive}/{megaHudCombat.hostilesTotal}</span>
                        </span>
                      )}
                    </span>
                  )
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Bottom-Center: Active Nacht Power-Up Timers */}
      {isMega && nachtTestActive && !nachtGameOver && (nachtHud.doublePointsTimer > 0.05 || nachtHud.instaKillTimer > 0.05) && (
        <div
          data-testid="nacht-powerups-hud"
          className={`absolute left-1/2 -translate-x-1/2 z-20 pointer-events-none flex items-center gap-2 font-mono ${
            isTouchMode ? 'bottom-[148px]' : 'bottom-5'
          }`}
        >
          {nachtHud.doublePointsTimer > 0.05 && (
            <div
              className={`px-3 py-1 bg-[#451a03]/90 border border-[#fbbf24] text-[#fde047] text-[10.5px] font-black uppercase tracking-[0.16em] shadow-[0_0_16px_rgba(251,191,36,0.45)] ${
                nachtHud.doublePointsTimer < 5 ? 'animate-pulse' : ''
              }`}
            >
              2X DOUBLE POINTS // {Math.ceil(nachtHud.doublePointsTimer)}S
            </div>
          )}
          {nachtHud.instaKillTimer > 0.05 && (
            <div
              className={`px-3 py-1 bg-[#450a0a]/90 border border-[#ef4444] text-[#fca5a5] text-[10.5px] font-black uppercase tracking-[0.16em] shadow-[0_0_16px_rgba(239,68,68,0.45)] ${
                nachtHud.instaKillTimer < 5 ? 'animate-pulse' : ''
              }`}
            >
              INSTA-KILL // {Math.ceil(nachtHud.instaKillTimer)}S
            </div>
          )}
        </div>
      )}

      {/* Bottom-Right: Enlarged Clean Nacht der Untoten Wave Counter (stats moved to TAB overlay) */}
      {isMega && nachtTestActive && !nachtGameOver && (() => {
        const isHoundBanner = nachtHud.isHoundWave;
        const isIntermission = nachtHud.wavePhase === 'INTERMISSION';
        const isIntro = nachtHud.wavePhase === 'INTRO';
        const accentHex = isHoundBanner ? '#f59e0b' : '#ef4444';
        const phaseNote = isIntro
          ? `DEPLOY ${Math.max(0.1, nachtHud.phaseTimer).toFixed(1)}S`
          : isIntermission
            ? `NEXT ${Math.max(0.1, nachtHud.phaseTimer).toFixed(1)}S`
            : isHoundBanner
              ? 'HOUND SURGE'
              : '';
        return (
          <div
            data-testid="nacht-wave-hud"
            className={`absolute right-4 z-20 pointer-events-none font-mono bg-[#0a0e13]/92 border border-[#334155] border-r-2 shadow-[0_8px_24px_rgba(0,0,0,0.85)] text-right ${
              isTouchMode ? 'bottom-[140px] px-3 py-2 min-w-[110px]' : 'bottom-4 px-4 py-2.5 min-w-[126px]'
            }`}
            style={{ borderRightColor: accentHex }}
          >
            <div className="flex items-center justify-end gap-2">
              <span className="text-[10px] font-bold uppercase tracking-[0.26em] text-[#94a3b8]">
                WAVE
              </span>
              {phaseNote && (
                <span
                  className={`text-[8.5px] font-bold uppercase tracking-[0.14em] px-1.5 py-0.5 border ${
                    isIntermission
                      ? 'bg-[#052e16]/85 border-[#22c55e] text-[#86efac]'
                      : isHoundBanner
                        ? 'bg-[#451a03]/85 border-[#f59e0b] text-[#fcd34d] animate-pulse'
                        : 'bg-[#450a0a]/85 border-[#dc2626] text-[#fca5a5]'
                  }`}
                >
                  {phaseNote}
                </span>
              )}
            </div>
            <div
              className="text-5xl sm:text-6xl font-black leading-none tracking-[0.04em] my-1"
              style={{
                color: accentHex,
                textShadow: `0 0 18px ${isHoundBanner ? 'rgba(245,158,11,0.55)' : 'rgba(239,68,68,0.55)'}`,
              }}
            >
              {nachtHud.roundBadge}
            </div>
            <div className="text-[9px] font-bold uppercase tracking-[0.18em] text-[#64748b]">
              [TAB] STATS
            </div>
          </div>
        );
      })()}

      {/* Upper-Center: Nacht Round Transition Banner */}
      {isMega && nachtTestActive && nachtHud.bannerTimer > 0.05 && !nachtGameOver && (() => {
        const op = Math.min(1, nachtHud.bannerTimer / 0.6);
        const isClear = nachtHud.bannerTone === 'CLEAR';
        const isHound = nachtHud.bannerTone === 'HOUND';
        const borderHex = isClear ? '#22d3ee' : isHound ? '#f59e0b' : '#ef4444';
        const titleColor = isClear ? '#67e8f9' : isHound ? '#fbbf24' : '#f87171';
        return (
          <div
            data-testid="nacht-round-banner"
            className="absolute top-6 left-1/2 -translate-x-1/2 z-20 pointer-events-none font-mono"
            style={{ opacity: op }}
          >
            <div
              className="px-5 py-2 bg-[#070a0f]/92 border border-[#334155] border-y-2 text-center shadow-[0_8px_28px_rgba(0,0,0,0.88)]"
              style={{ borderTopColor: borderHex, borderBottomColor: borderHex }}
            >
              <div
                className="text-sm sm:text-base font-black uppercase tracking-[0.26em]"
                style={{ color: titleColor }}
              >
                {nachtHud.bannerText}
              </div>
              {nachtHud.bannerSub && (
                <div className="text-[9.5px] font-bold uppercase tracking-[0.18em] text-[#cbd5e1] mt-0.5">
                  {nachtHud.bannerSub}
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* Top-Left: Facility Telemetry Plaque vs Diegetic Location Plaque */}
      {nachtTestActive ? null : isMega ? (
        <div
          className="absolute top-3.5 left-4 z-20 pointer-events-none max-w-[340px]"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="relative px-3 py-2 bg-[#0a0e13]/92 border border-[#334155] border-l-2 border-l-[#dc2626] font-mono shadow-[0_6px_18px_rgba(0,0,0,0.85)]">
            {hudCorners}
            <div
              ref={elevReadoutRef}
              className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#94a3b8] whitespace-nowrap"
            >
              {layout.id === 'mega-combat-test-range'
                ? 'ELEV 0.0M // SANDBOX RANGE-01'
                : layout.id === 'mega-nacht-test'
                  ? '1F GROUND // OUTPOST NACHT'
                  : `ELEV ${formatElev(-1 - (layout.megaDepth ?? 0))} // LAYER ${layout.megaLayerId || '00-A'}`}
            </div>
            <h2 className="text-[12px] font-bold uppercase tracking-[0.16em] text-[#cbd5e1] leading-tight mt-0.5">
              {layout.title}
            </h2>
            {layout.subtitle && (
              <div className={`text-[9.5px] uppercase tracking-[0.14em] mt-0.5 ${isCampaign ? 'text-[#8494aa]' : 'text-[#64748b]'}`}>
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
      {nachtTestActive ? null : isMega ? (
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

      {isMega &&
        (megaDebugEnabled ||
          combatRangeActive ||
          mapLabActive ||
          (nachtTestActive &&
            (showDevTools ||
              megaDebugFlags.disableEnemies ||
              megaDebugFlags.freePurchases ||
              megaDebugFlags.showBoundaries))) && (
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
          {nachtTestActive && (
            <>
              <span
                className={
                  megaDebugFlags.freePurchases
                    ? 'px-1.5 py-0.5 bg-[#422006]/95 border border-[#fbbf24] text-[#fde68a]'
                    : 'px-1.5 py-0.5 bg-[#0a0e13]/85 border border-[#334155] text-[#64748b]'
                }
              >
                [L] $0 SHOP
              </span>
              <span
                className={
                  showNachtDevPanel
                    ? 'px-1.5 py-0.5 bg-[#082f49]/95 border border-[#38bdf8] text-[#bae6fd]'
                    : 'px-1.5 py-0.5 bg-[#0a0e13]/85 border border-[#334155] text-[#64748b]'
                }
              >
                [O] NACHT DEV
              </span>
            </>
          )}
          {showDevTools && (
            <span
              className={
                showDepthSelector
                  ? 'px-1.5 py-0.5 bg-[#082f49]/95 border border-[#22d3ee] text-[#67e8f9]'
                  : 'px-1.5 py-0.5 bg-[#0a0e13]/85 border border-[#334155] text-[#64748b]'
              }
            >
              [N] DEPTHS
            </span>
          )}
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

      {/* Top-Right: Auxiliary Sensor vs Nacht Layer Minimap vs Framed Automap Canvas (disabled in POST_BOSS) */}
      {mode === 'POST_BOSS' ? null : isMega && nachtTestActive ? (
        nachtMinimapHidden ? null : (
          <div
            data-testid="nacht-minimap-box"
            className="absolute top-3.5 right-4 z-20 pointer-events-auto font-mono"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => {
                setNachtMinimapHidden((prev) => {
                  const next = !prev;
                  nachtMinimapHiddenRef.current = next;
                  if (!next) simRef.current.lastAutomapLayer = '';
                  return next;
                });
              }}
              title="Hide Minimap [M]"
              className="group relative block p-1 bg-[#0a0e13]/92 border border-[#334155] hover:border-[#64748b] transition-colors cursor-pointer"
            >
              <canvas
                ref={minimapCanvasRef}
                width={136}
                height={136}
                className="w-[116px] h-[116px] sm:w-[136px] sm:h-[136px] block [image-rendering:pixelated]"
              />
              <div className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 bg-[#090d12]/90 border border-[#334155] text-[8.5px] font-bold uppercase tracking-[0.14em] text-[#94a3b8] group-hover:text-[#cbd5e1]">
                {getNachtMapConfig(layout.nachtMapId).floorShortLabels?.[nachtHud.curFloor === 2 ? 1 : 0] ??
                  (nachtHud.curFloor === 2 ? '2F' : '1F')}{' '}
                [M]
              </div>
            </button>
          </div>
        )
      ) : isMega ? (
        <div
          className="absolute top-3.5 right-4 z-20 pointer-events-auto font-mono"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => setMapExpanded((prev) => !prev)}
            title="Expand Auxiliary Sensor [M]"
            className="group relative block p-1.5 bg-[#070b10]/94 border border-[#2a3b4f] hover:border-[#38bdf8]/80 shadow-[0_6px_22px_rgba(0,0,0,0.85)] transition-all cursor-pointer"
          >
            <div className="pointer-events-none absolute top-0.5 left-0.5 w-1.5 h-1.5 border-t border-l border-[#38bdf8]/60" />
            <div className="pointer-events-none absolute top-0.5 right-0.5 w-1.5 h-1.5 border-t border-r border-[#38bdf8]/60" />
            <div className="pointer-events-none absolute bottom-0.5 left-0.5 w-1.5 h-1.5 border-b border-l border-[#38bdf8]/60" />
            <div className="pointer-events-none absolute bottom-0.5 right-0.5 w-1.5 h-1.5 border-b border-r border-[#38bdf8]/60" />
            <canvas
              ref={minimapCanvasRef}
              width={136}
              height={136}
              className="w-[116px] h-[116px] sm:w-[136px] sm:h-[136px] block [image-rendering:pixelated]"
            />
            {hudCorners}
            <div className="absolute bottom-2 right-2 px-1.5 py-0.5 bg-[#05090e]/95 border border-[#334155] group-hover:border-[#38bdf8]/60 text-[8.5px] font-bold uppercase tracking-[0.14em] text-[#94a3b8] group-hover:text-[#bae6fd] transition-colors">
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
      {!offeringEntity && !activeShrine && !activeTerminal && !mapExpanded && !isPaused && !nachtGameOver && (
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
              const microMaxC = Math.max(1, megaHudCombat.maxCharge ?? ARC_LANCE_MAX_CHARGE);
              const microHeatDur = Math.max(0.1, megaHudCombat.overheatDuration ?? ARC_LANCE_OVERHEAT_SEC);
              const microManualVent = Boolean(megaHudCombat.overheated && megaHudCombat.manualVent);
              const showMicroBar = isMegaArmed && (megaHudCombat.overheated || megaHudCombat.charge <= 3);
              const microPct = microManualVent
                ? Math.max(0, Math.min(100, (1 - megaHudCombat.overheatTimer / microHeatDur) * 100))
                : megaHudCombat.overheated
                  ? Math.min(100, (megaHudCombat.overheatTimer / microHeatDur) * 100)
                  : Math.min(100, (megaHudCombat.charge / microMaxC) * 100);
              const microCol = microManualVent
                ? '#38bdf8'
                : megaHudCombat.overheated || megaHudCombat.charge <= 2
                  ? '#ef4444'
                  : '#f59e0b';
              const showHm = megaHudCombat.hitmarker > 0.04;
              const hmCrit = Boolean(megaHudCombat.hitmarkerCrit);
              const hmSpread = (hmCrit ? 7 : 6) + (1 - megaHudCombat.hitmarker) * 4;
              const hmLen = hmCrit ? (megaHudCombat.hitmarkerKill ? 12 : 10) : megaHudCombat.hitmarkerKill ? 10 : 8;
              const hmCol = hmCrit ? '#fbbf24' : megaHudCombat.hitmarkerKill ? '#ef4444' : '#e0f2fe';
              const hmGlow = hmCrit
                ? '0 0 8px #f59e0b'
                : megaHudCombat.hitmarkerKill
                  ? '0 0 6px #fbbf24'
                  : '0 0 5px #38bdf8';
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
            @keyframes err803Jitter {
              0%, 100% { transform: translate(0px, 0px) skewX(0deg); text-shadow: -2px 0 rgba(248,113,113,0.85), 2px 0 rgba(56,189,248,0.75); }
              22% { transform: translate(3px, -1px) skewX(-3deg); text-shadow: 3px 0 rgba(248,113,113,0.95), -3px 0 rgba(56,189,248,0.85); }
              48% { transform: translate(-3px, 1px) skewX(4deg); text-shadow: -3px 0 rgba(239,68,68,0.95), 3px 0 rgba(34,211,238,0.9); }
              74% { transform: translate(1px, 0px) skewX(-1deg); text-shadow: 2px 0 rgba(248,113,113,0.85), -2px 0 rgba(56,189,248,0.8); }
            }
            @keyframes err803Tear {
              0%, 60%, 100% { transform: translateX(0px); opacity: 0.16; }
              65% { transform: translateX(-18px) skewX(-8deg); opacity: 0.72; }
              75% { transform: translateX(22px) skewX(6deg); opacity: 0.85; }
              85% { transform: translateX(-8px); opacity: 0.4; }
            }
            @keyframes err803ScanSweep {
              0% { top: -8%; }
              100% { top: 108%; }
            }
            @keyframes err803Flicker {
              0%, 100% { opacity: 0.86; }
              45% { opacity: 0.42; }
              52% { opacity: 0.96; }
              78% { opacity: 0.65; }
            }
          `}</style>}
      {isMega && (megaStory.gvUploaded || layout.id === 'megastructure-06') && (
        <>
          {layout.id === 'megastructure-06' ? (
            <div className="pointer-events-none fixed top-[196px] right-4 z-30 flex items-center gap-2.5 px-2.5 py-1.5 bg-[#1b0709]/92 border border-[#ef4444]/75 font-mono shadow-[0_0_16px_rgba(239,68,68,0.32)]">
              <div className="flex items-end gap-[2px] h-4 w-6">
                {[0.18, 0.18, 0.18, 0.18, 0.18].map((h, i) => (
                  <div
                    key={i}
                    className="w-[3px] bg-[#ef4444]/70 origin-bottom"
                    style={{ height: Math.round(h * 16) + 'px' }}
                  />
                ))}
              </div>
              <div className="leading-tight">
                <div className="text-[9px] font-bold tracking-[0.18em] text-[#fca5a5]">GV UPLINK INTERRUPTED</div>
                <div className="text-[8px] tracking-[0.14em] text-[#f87171]/90">NO CONNECTION</div>
              </div>
            </div>
          ) : (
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
          )}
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
      {securityAlarm && (
        <div
          className={
            securityAlarm.mode === 'RED'
              ? 'pointer-events-none fixed top-[15%] left-1/2 -translate-x-1/2 z-[60] max-w-xl px-6 py-3 bg-[#2a0707]/95 border-2 border-[#ef4444] text-center font-mono shadow-[0_0_32px_rgba(239,68,68,0.65)] animate-pulse'
              : securityAlarm.mode === 'YELLOW'
                ? 'pointer-events-none fixed top-[15%] left-1/2 -translate-x-1/2 z-[60] max-w-xl px-6 py-3 bg-[#2a1f05]/95 border-2 border-[#facc15] text-center font-mono shadow-[0_0_32px_rgba(250,204,21,0.55)] animate-pulse'
                : 'pointer-events-none fixed top-[15%] left-1/2 -translate-x-1/2 z-[60] max-w-xl px-6 py-3 bg-[#06281c]/95 border-2 border-[#10b981] text-center font-mono shadow-[0_0_32px_rgba(16,185,129,0.6)]'
          }
        >
          <div
            className={
              securityAlarm.mode === 'RED'
                ? 'text-xs sm:text-sm font-bold tracking-[0.24em] uppercase text-[#fca5a5]'
                : securityAlarm.mode === 'YELLOW'
                  ? 'text-xs sm:text-sm font-bold tracking-[0.24em] uppercase text-[#fef08a]'
                  : 'text-xs sm:text-sm font-bold tracking-[0.24em] uppercase text-[#6ee7b7]'
            }
          >
            {securityAlarm.title}
          </div>
          <div
            className={
              securityAlarm.mode === 'RED'
                ? 'text-[10px] tracking-[0.14em] uppercase text-[#f87171] mt-1'
                : securityAlarm.mode === 'YELLOW'
                  ? 'text-[10px] tracking-[0.14em] uppercase text-[#facc15] mt-1'
                  : 'text-[10px] tracking-[0.14em] uppercase text-[#34d399] mt-1'
            }
          >
            {securityAlarm.sub}
          </div>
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
              className="pointer-events-auto group relative px-5 py-2.5 bg-[#070b10]/95 hover:bg-[#0d141d] border text-center transition-all cursor-pointer font-mono shadow-[0_8px_28px_rgba(0,0,0,0.9)]"
              style={{ borderColor: interactAccent }}
            >
              <div
                className="text-[9px] uppercase tracking-[0.22em] font-semibold"
                style={{ color: interactAccent }}
              >
                {interactTarget.subtitle}
              </div>
              <div className="mt-1 flex items-center justify-center gap-2.5">
                <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#e2e8f0]">
                  {interactTarget.title}
                </span>
                <span
                  className="px-2 py-0.5 bg-[#04070b] border text-[9.5px] font-bold uppercase tracking-[0.14em] shadow-[0_0_8px_rgba(0,0,0,0.6)]"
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
              {isMegaArmed ? 'LMB FIRE // RMB ADS // ' : ''}WASD MOVE // SHIFT SPRINT // SPACE JUMP // {isPointerLocked ? 'MOUSE LOOK (ESC)' : 'CLICK/DRAG LOOK'} // E INTERACT //{' '}
              {nachtTestActive ? 'R RELOAD // Q/1-2 WEAPON // TAB STATS // M MINIMAP' : 'M AUX'}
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
      {isTouchMode && !offeringEntity && !activeShrine && !activeTerminal && !mapExpanded && !isPaused && !nachtGameOver && (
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
                    {megaHudCombat.overheated ? `${megaHudCombat.overheatTimer.toFixed(1)}S` : `${megaHudCombat.charge}/${megaHudCombat.maxCharge ?? ARC_LANCE_MAX_CHARGE}`}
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
      <MenuFade>{mapExpanded && (
        isMega ? (
          <div
            onClick={() => {
              setMapExpanded(false);
              resumePointerLock();
            }}
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute inset-0 z-40 bg-black/86 backdrop-blur-[2px] flex items-center justify-center p-6 font-mono"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-lg bg-[#070b10] border border-[#2a3b4f] border-t-2 border-t-[#38bdf8] p-5 shadow-[0_0_40px_rgba(0,0,0,0.95)]"
            >
              <div className="flex items-start justify-between gap-4 border-b border-[#1e293b] pb-3">
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#38bdf8] whitespace-nowrap">
                    AUXILIARY SENSOR // WALL ECHO
                  </div>
                  <h3 className="text-sm font-bold uppercase tracking-[0.1em] text-balance text-[#e2e8f0] mt-1">
                    {layout.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMapExpanded(false);
                    resumePointerLock();
                  }}
                  className="shrink-0 whitespace-nowrap px-3 py-1.5 bg-[#090d12] hover:bg-[#141c26] border border-[#475569] hover:border-[#38bdf8] text-[10px] font-bold uppercase tracking-[0.16em] text-[#cbd5e1] cursor-pointer transition-colors"
                >
                  [M / ESC] CLOSE
                </button>
              </div>

              <div className="relative mt-4 flex justify-center">
                <div className="relative p-1.5 bg-[#04070b] border border-[#1e293b]">
                  <canvas
                    ref={expandedMapCanvasRef}
                    width={380}
                    height={380}
                    className="w-[300px] h-[300px] sm:w-[360px] sm:h-[360px] bg-[#06090e] [image-rendering:pixelated]"
                  />
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between text-[9.5px] uppercase tracking-[0.14em] text-[#64748b] border-t border-[#1e293b] pt-2.5">
                <span>LAYER: {liveGeoRef.current.layerId || 'BASE'}</span>
                <span className="text-[#ef4444]/85">BOUNDARY ECHO NULL // DRIFT ACTIVE</span>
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
      )}</MenuFade>

      {/* Dead-Phosphor CRT Terminal Modal */}
      {activeTerminal && (() => {
        const entries = activeTerminal.entries;
        const isLiveUplink =
          activeTerminal.id === 'term-02-core' &&
          layout.id === 'megastructure-02' &&
          !megaStory.relaysUnlocked['core-02'];
        const safeIdx = entries.length > 0 ? Math.min(entries.length - 1, Math.max(0, terminalEntryIdx)) : 0;
        const curEntry = entries[safeIdx];
        const closeTerminal = () => {
          const wasS08Core = activeTerminal.id === 'term-08-core' && s08PendingBreachRef.current;
          setActiveTerminal(null);
          try {
            ChiptuneAudio.playTerminalBeep?.('close');
          } catch {}
          resumePointerLock();
          if (wasS08Core) triggerS08LoopbackBreachRef.current();
        };
        const stepTerminal = (dir: -1 | 1) => {
          if (entries.length <= 1) return;
          setTerminalEntryIdx((prev) => (prev + dir + entries.length) % entries.length);
          try {
            ChiptuneAudio.playTerminalBeep?.('scroll');
          } catch {}
        };
        const isS09Bespoke =
          activeTerminal.id === 'term-09-core' ||
          activeTerminal.id === 'term-09-sever' ||
          activeTerminal.id === 'term-09-third';
        const s09Theme =
          activeTerminal.id === 'term-09-sever'
            ? {
                shell: 'bg-[#0e0406] border-2 border-[#ef4444]/85 text-[#fecaca] shadow-[0_0_42px_rgba(239,68,68,0.28)]',
                headerBorder: 'border-[#7f1d1d]',
                eyebrow: 'text-[#f87171]',
                title: 'text-[#fee2e2]',
                escBtn: 'bg-[#2a0709] hover:bg-[#450a0a] border-[#ef4444]/80 text-[#fecaca]',
                accentBar: 'from-[#ef4444] via-[#f97316] to-[#ef4444]',
              }
            : activeTerminal.id === 'term-09-third'
              ? {
                  shell: 'bg-[#0e0b04] border-2 border-[#f59e0b]/85 text-[#fef3c7] shadow-[0_0_42px_rgba(245,158,11,0.25)]',
                  headerBorder: 'border-[#78350f]',
                  eyebrow: 'text-[#fbbf24]',
                  title: 'text-[#fef3c7]',
                  escBtn: 'bg-[#261a04] hover:bg-[#451a03] border-[#f59e0b]/80 text-[#fde68a]',
                  accentBar: 'from-[#f59e0b] via-[#fde047] to-[#f59e0b]',
                }
              : {
                  shell: 'bg-[#030912] border-2 border-[#38bdf8]/85 text-[#e0f2fe] shadow-[0_0_44px_rgba(56,189,248,0.26)]',
                  headerBorder: 'border-[#0c4a6e]',
                  eyebrow: 'text-[#38bdf8]',
                  title: 'text-[#f0f9ff]',
                  escBtn: 'bg-[#071f2e] hover:bg-[#0c4a6e] border-[#38bdf8]/80 text-[#bae6fd]',
                  accentBar: 'from-[#38bdf8] via-[#a7f3d0] to-[#38bdf8]',
                };
        const s09RelayNodes = ['nw', 'ne', 'sw', 'se'].map((quad) => {
          const en = megaEnemiesRef.current.find((e) => e.id === `s09-relay-${quad}`);
          const dead = !en || en.state === 'DEAD' || en.hp <= 0;
          const shielded = Boolean(en && !dead && (en.shielded || en.invulnerable));
          return {
            label: quad.toUpperCase(),
            status: dead ? 'SHATTERED' : shielded ? 'SHIELDED' : 'EXPOSED',
          };
        });
        return (
          <div
            onClick={closeTerminal}
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute inset-0 z-40 bg-black/85 flex items-center justify-center p-6 font-mono"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className={`relative w-full max-w-2xl p-5 ${
                isS09Bespoke
                  ? s09Theme.shell
                  : 'bg-[#050a08] border-2 border-[#2d5a47] border-t-[#4ade80]/75 text-[#7fd4ad] shadow-[0_0_36px_rgba(16,185,129,0.16)]'
              }`}
            >
              {isS09Bespoke ? (
                <>
                  <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${s09Theme.accentBar}`} />
                  <div className="pointer-events-none absolute top-1.5 left-1.5 w-2.5 h-2.5 border-t-2 border-l-2 border-current opacity-60" />
                  <div className="pointer-events-none absolute top-1.5 right-1.5 w-2.5 h-2.5 border-t-2 border-r-2 border-current opacity-60" />
                  <div className="pointer-events-none absolute bottom-1.5 left-1.5 w-2.5 h-2.5 border-b-2 border-l-2 border-current opacity-60" />
                  <div className="pointer-events-none absolute bottom-1.5 right-1.5 w-2.5 h-2.5 border-b-2 border-r-2 border-current opacity-60" />
                </>
              ) : (
                <>
                  <div className="pointer-events-none absolute top-1.5 left-1.5 w-2 h-2 border-t border-l border-[#4ade80]/55" />
                  <div className="pointer-events-none absolute top-1.5 right-1.5 w-2 h-2 border-t border-r border-[#4ade80]/55" />
                  <div className="pointer-events-none absolute bottom-1.5 left-1.5 w-2 h-2 border-b border-l border-[#4ade80]/55" />
                  <div className="pointer-events-none absolute bottom-1.5 right-1.5 w-2 h-2 border-b border-r border-[#4ade80]/55" />
                </>
              )}
              <div
                className="pointer-events-none absolute inset-0 opacity-20"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(to bottom, rgba(0,0,0,0) 0px, rgba(0,0,0,0) 2px, rgba(0,0,0,0.8) 3px)',
                }}
              />
              <div
                className={`relative z-10 flex items-start justify-between gap-4 border-b pb-3 ${
                  isS09Bespoke ? s09Theme.headerBorder : 'border-[#1d3f31]'
                }`}
              >
                <div>
                  <div
                    className={`text-[10px] uppercase tracking-[0.22em] ${
                      isS09Bespoke ? s09Theme.eyebrow : 'text-[#4da17c]'
                    }`}
                  >
                    {isS09Bespoke ? `SECTOR 09 OPTICAL SPIRE // ${activeTerminal.label}` : activeTerminal.label}
                  </div>
                  <h3
                    className={`text-sm font-bold uppercase tracking-[0.14em] mt-0.5 ${
                      isS09Bespoke ? s09Theme.title : 'text-[#9be4c2]'
                    }`}
                  >
                    {activeTerminal.header}
                  </h3>
                  {activeTerminal.id === 'term-08-core' && (
                    <div className="mt-2 inline-flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[0.16em]">
                      <span className="px-2 py-0.5 bg-[#0a2a1c] border border-[#34d399] text-[#6ee7b7] font-bold">
                        CONNECTION ESTABLISHED
                      </span>
                      <span className="px-2 py-0.5 bg-[#2a0709] border border-[#ef4444] text-[#fca5a5] font-bold">
                        1970-01-01 // 127.0.0.1 LOOPBACK
                      </span>
                    </div>
                  )}
                  {isS09Bespoke && (
                    <div className="mt-2.5 flex flex-col gap-2">
                      <div className="inline-flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[0.16em]">
                        <span className="px-2 py-0.5 bg-[#071f2e] border border-[#38bdf8]/80 text-[#bae6fd] font-bold">
                          {s09LocalClock} // {s09LiveClock}
                        </span>
                        <span
                          className={`px-2 py-0.5 border font-bold ${
                            megaStory.megaEnding === 'SEVERANCE'
                              ? 'bg-[#2a0709] border-[#ef4444] text-[#fca5a5]'
                              : megaStory.megaEnding === 'THIRD_PATH'
                                ? 'bg-[#1f1a08] border-[#f59e0b] text-[#fde68a]'
                                : s09BreakerTripped
                                  ? 'bg-[#2a0709] border-[#f97316] text-[#fed7aa]'
                                  : 'bg-[#0a2a1c] border-[#34d399] text-[#6ee7b7]'
                          }`}
                        >
                          {megaStory.megaEnding === 'SEVERANCE'
                            ? 'TCP/443 // CARRIER DEAD'
                            : megaStory.megaEnding === 'THIRD_PATH'
                              ? 'TCP/443 // HIJACK LOCKED'
                              : megaStory.megaEnding === 'COMPLIANCE'
                                ? 'TCP/443 // BGP PROPAGATING'
                                : s09BreakerTripped
                                  ? 'BREAKER TRIPPED // FIREWALLS EXPOSED'
                                  : 'TCP/443 // OUTBOUND SOCKET OPEN'}
                        </span>
                      </div>
                      <div className="grid grid-cols-4 gap-1.5 text-[9px] uppercase tracking-[0.14em]">
                        {s09RelayNodes.map((node) => (
                          <div
                            key={node.label}
                            className={`px-2 py-1 border text-center font-bold ${
                              node.status === 'SHATTERED'
                                ? 'border-[#475569] bg-[#0f172a]/70 text-[#64748b] line-through'
                                : node.status === 'SHIELDED'
                                  ? 'border-[#38bdf8]/70 bg-[#082f49]/60 text-[#7dd3fc]'
                                  : 'border-[#ef4444]/85 bg-[#450a0a]/75 text-[#fca5a5] animate-pulse'
                            }`}
                          >
                            FW-{node.label}: {node.status}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={closeTerminal}
                  className={`px-3 py-1 border text-[10px] font-bold uppercase tracking-[0.14em] cursor-pointer shrink-0 ${
                    isS09Bespoke
                      ? s09Theme.escBtn
                      : 'bg-[#0a1410] hover:bg-[#11241c] border-[#2d5a47] text-[#7fd4ad]'
                  }`}
                >
                  [ESC] DISCONNECT
                </button>
              </div>
              {activeTerminal.kind === 'RELAY_LOCK' &&
                activeTerminal.relayId === 'sysadmin-00' &&
                !megaStory.relaysUnlocked['sysadmin-00'] && (() => {
                  const regs = [
                    { label: 'UID', opts: ['GUEST', 'ANON', 'ROOT', 'NULL'], target: 2 },
                    { label: 'KEY', opts: ['0x000', '0x443', '0x7FF', '0x803'], target: 3 },
                    { label: 'BUS', opts: ['EXT', 'LOCAL', 'LOOP', 'VOID'], target: 1 },
                    { label: 'CRC', opts: ['FAIL', 'WARN', 'PASS', 'HALT'], target: 2 },
                  ];
                  const matchedCount = regs.reduce((acc, r, i) => acc + (s00SpoofReg[i] === r.target ? 1 : 0), 0);
                  const allMatched = matchedCount === regs.length;
                  return (
                    <div
                      className={`relative z-10 mt-3 mb-4 p-3.5 bg-[#060d14] border transition-all ${
                        allMatched
                          ? 'border-[#34d399] shadow-[0_0_20px_rgba(52,211,153,0.3)]'
                          : 'border-[#38bdf8]/60'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] tracking-[0.16em] uppercase">
                        <span className="font-bold text-[#7dd3fc]">
                          SYSADMIN TOKEN SPOOF // REGISTER ALIGNMENT ({matchedCount}/4)
                        </span>
                        <span className="px-2 py-0.5 bg-[#04080e] border border-[#1e293b] text-[#94a3b8]">
                          TARGET: [ROOT] [0x803] [LOCAL] [PASS]
                        </span>
                      </div>
                      <div className="mt-2.5 grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {regs.map((r, idx) => {
                          const curIdx = s00SpoofReg[idx];
                          const isMatch = curIdx === r.target;
                          return (
                            <button
                              key={r.label}
                              type="button"
                              onClick={() => {
                                try { ChiptuneAudio.playTerminalBeep?.('scroll'); } catch {}
                                setS00SpoofReg((prev) => {
                                  const next: [number, number, number, number] = [...prev] as [number, number, number, number];
                                  next[idx] = (prev[idx] + 1) % r.opts.length;
                                  return next;
                                });
                              }}
                              className={`p-2.5 border text-left cursor-pointer transition-all ${
                                isMatch
                                  ? 'bg-[#062a1d] border-[#34d399] text-[#6ee7b7] shadow-[0_0_12px_rgba(52,211,153,0.22)]'
                                  : 'bg-[#0a131f] hover:bg-[#101e30] border-[#334155] hover:border-[#38bdf8] text-[#cbd5e1]'
                              }`}
                            >
                              <div className="flex items-center justify-between text-[9px] tracking-[0.18em] uppercase opacity-80">
                                <span>REG_{r.label}</span>
                                <span>{isMatch ? 'LOCK' : 'CYCLE'}</span>
                              </div>
                              <div className="mt-1 text-xs font-bold tracking-[0.16em]">
                                {r.opts[curIdx]}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <span className={`text-[10px] tracking-[0.14em] uppercase ${allMatched ? 'text-[#34d399] font-bold' : 'text-[#94a3b8]'}`}>
                          {allMatched
                            ? 'SIGNATURE VALIDATED // READY TO INJECT'
                            : 'CLICK REGISTERS TO MATCH INTERCEPTED SYSADMIN TOKEN'}
                        </span>
                        <button
                          type="button"
                          disabled={!allMatched}
                          onClick={() => {
                            const nextStory = writeMegaStoryState({
                              relaysUnlocked: { 'sysadmin-00': true },
                            });
                            megaStoryRef.current = nextStory;
                            setMegaStory(nextStory);
                            if (layoutRef.current.megaLayers?.['00-UNLOCKED']) {
                              const unlockedGeo = buildLiveGeoForLayer(layoutRef.current, '00-UNLOCKED');
                              liveGeoRef.current = unlockedGeo;
                              simRef.current.shiftStates = unlockedGeo.shiftStates;
                              simRef.current.lastAutomapLayer = '';
                              simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
                            }
                            try {
                              ChiptuneAudio.playBulkheadClunk?.();
                              ChiptuneAudio.playStructuralShift?.(0, 0.78);
                            } catch {}
                            showWhisper('SYSADMIN SPOOF ACCEPTED // BULKHEAD UNLOCKED', 3800, 'CRITICAL');
                            window.setTimeout(() => {
                              setActiveTerminal((cur) => (cur?.id === 'term-00-sysadmin' ? null : cur));
                            }, 550);
                          }}
                          className="px-3 py-1.5 bg-[#064e3b] hover:bg-[#047857] disabled:bg-[#0f172a] border border-[#34d399] disabled:border-[#334155] text-[#ecfdf5] disabled:text-[#64748b] text-[10px] font-bold uppercase tracking-[0.16em] cursor-pointer disabled:cursor-not-allowed transition-colors"
                        >
                          INJECT SPOOFED TOKEN
                        </button>
                      </div>
                    </div>
                  );
                })()}

              {activeTerminal.kind === 'RELAY_LOCK' &&
                activeTerminal.relayId === 'loop-01' &&
                !megaStory.relaysUnlocked['loop-01'] && (() => {
                  const seq = ['W', 'S', 'E', 'N'] as const;
                  const dirLabels: Record<string, string> = {
                    N: 'NORTH [01-B]',
                    W: 'WEST FOLD',
                    E: 'EAST FOLD',
                    S: 'SOUTH ENTRY',
                  };
                  const handleGate = (dir: string) => {
                    const expected = seq[s01LoopBreak.broken.length];
                    if (dir === expected) {
                      const nextBroken = [...s01LoopBreak.broken, dir];
                      try { ChiptuneAudio.playBulkheadClunk?.(); } catch {}
                      if (nextBroken.length >= seq.length) {
                        const nextStory = writeMegaStoryState({
                          relaysUnlocked: { 'loop-01': true },
                        });
                        megaStoryRef.current = nextStory;
                        setMegaStory(nextStory);
                        if (layoutRef.current.megaLayers?.['01-OPEN']) {
                          const openGeo = buildLiveGeoForLayer(layoutRef.current, '01-OPEN');
                          liveGeoRef.current = openGeo;
                          simRef.current.shiftStates = openGeo.shiftStates;
                          simRef.current.lastAutomapLayer = '';
                          simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
                        }
                        try {
                          ChiptuneAudio.playBulkheadClunk?.();
                          ChiptuneAudio.playStructuralShift?.(0, 0.78);
                        } catch {}
                        showWhisper('SPATIAL LOCK RELEASED // NORTH BULKHEAD 01-B EXPOSED', 4200, 'CRITICAL');
                        window.setTimeout(() => {
                          setActiveTerminal((cur) => (cur?.id === 'term-01-loop' ? null : cur));
                        }, 550);
                      } else {
                        setS01LoopBreak({ broken: nextBroken, flash: 'HIT' });
                      }
                    } else if (!s01LoopBreak.broken.includes(dir)) {
                      try { ChiptuneAudio.playTerminalBeep?.('close'); } catch {}
                      setS01LoopBreak({ broken: [], flash: 'MISS' });
                    }
                  };
                  const renderGateBtn = (dir: string) => {
                    const severed = s01LoopBreak.broken.includes(dir);
                    return (
                      <button
                        type="button"
                        disabled={severed}
                        onClick={() => handleGate(dir)}
                        className={`p-2 border text-center cursor-pointer transition-all ${
                          severed
                            ? 'bg-[#062a1d] border-[#34d399] text-[#6ee7b7] cursor-default'
                            : 'bg-[#0c131d] hover:bg-[#142030] border-[#475569] hover:border-[#fbbf24] text-[#e2e8f0]'
                        }`}
                      >
                        <div className="text-[10px] font-bold tracking-[0.16em]">{dirLabels[dir]}</div>
                        <div className="text-[9px] mt-0.5 tracking-[0.14em] opacity-80">
                          {severed ? 'SEVERED' : 'ACTIVE LOOP'}
                        </div>
                      </button>
                    );
                  };
                  return (
                    <div
                      className={`relative z-10 mt-3 mb-4 p-3.5 bg-[#080d14] border transition-all ${
                        s01LoopBreak.flash === 'MISS'
                          ? 'border-[#ef4444] shadow-[0_0_18px_rgba(239,68,68,0.3)]'
                          : s01LoopBreak.flash === 'HIT'
                            ? 'border-[#34d399] shadow-[0_0_18px_rgba(52,211,153,0.28)]'
                            : 'border-[#fbbf24]/60'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] tracking-[0.16em] uppercase">
                        <span className="font-bold text-[#fcd34d]">
                          SPATIAL ROUTING MATRIX // CARDINAL FOLD BREAKER ({s01LoopBreak.broken.length}/4)
                        </span>
                        <span className="px-2 py-0.5 bg-[#04070c] border border-[#334155] text-[#94a3b8]">
                          SEVER ORDER: W → S → E → N
                        </span>
                      </div>
                      <div className="mt-3 grid grid-cols-3 gap-2 items-center">
                        <div />
                        {renderGateBtn('N')}
                        <div />
                        {renderGateBtn('W')}
                        <div className="p-2 bg-[#04070c] border border-[#1e293b] text-center">
                          <div className="text-[9px] font-bold tracking-[0.18em] text-[#38bdf8]">HUB [16,16]</div>
                          <div className="text-[8.5px] text-[#64748b] mt-0.5">CORE NODE</div>
                        </div>
                        {renderGateBtn('E')}
                        <div />
                        {renderGateBtn('S')}
                        <div />
                      </div>
                      <div className="mt-2.5 text-[10px] uppercase tracking-[0.14em]">
                        <span className={s01LoopBreak.flash === 'MISS' ? 'text-[#f87171] font-bold' : s01LoopBreak.flash === 'HIT' ? 'text-[#34d399]' : 'text-[#94a3b8]'}>
                          {s01LoopBreak.flash === 'MISS'
                            ? 'ROUTING FAULT // WRONG FOLD ORDER — ALL GATES RE-ARMED'
                            : s01LoopBreak.flash === 'HIT'
                              ? `FOLD SEVERED // NEXT GATE: ${seq[s01LoopBreak.broken.length]}`
                              : 'SEVER CARDINAL CORRIDOR FOLDS IN ORDER: W → S → E → N'}
                        </span>
                      </div>
                    </div>
                  );
                })()}

              {activeTerminal.kind === 'RELAY_LOCK' &&
                activeTerminal.relayId &&
                activeTerminal.relayId !== 'core-02' &&
                activeTerminal.relayId !== 'sysadmin-00' &&
                activeTerminal.relayId !== 'loop-01' &&
                !megaStory.relaysUnlocked[activeTerminal.relayId] && (() => {
                  const bands: Record<string, [[number, number], [number, number]]> = {
                    'sysadmin-00': [[34, 62], [44, 70]],
                    'loop-01': [[32, 58], [46, 72]],
                    'relay-03-1': [[36, 60], [52, 74]],
                    'relay-03-2': [[18, 40], [60, 80]],
                    'relay-03-3': [[62, 84], [24, 44]],
                  };
                  const isSysAdmin = activeTerminal.relayId === 'sysadmin-00';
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
                    <div className={`relative z-10 mt-3 mb-4 p-3.5 bg-[#07100c] border transition-all ${boxBorder}`}>
                      <div className="flex items-center justify-between text-[10px] tracking-[0.18em] uppercase text-[#fcd34d]">
                        <span className="font-bold">
                          {isSysAdmin
                            ? `SYSADMIN SPOOF // CREDENTIAL OVERRIDE (${relayGame.locks}/2)`
                            : `RELAY CALIBRATION // PHASE LOCK (${relayGame.locks}/2)`}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className={relayGame.locks >= 1 ? 'px-1.5 py-0.5 bg-[#064e3b] border border-[#34d399] text-[#6ee7b7] font-bold' : 'px-1.5 py-0.5 bg-[#0f172a] border border-[#334155] text-[#64748b]'}>
                            P1
                          </span>
                          <span className={relayGame.locks >= 2 ? 'px-1.5 py-0.5 bg-[#064e3b] border border-[#34d399] text-[#6ee7b7] font-bold' : 'px-1.5 py-0.5 bg-[#0f172a] border border-[#334155] text-[#64748b]'}>
                            P2
                          </span>
                          <span className="px-1.5 py-0.5 bg-[#040806] border border-[#334155] text-[#94a3b8]">
                            BAND: {bandMin}-{bandMax}%
                          </span>
                        </div>
                      </div>
                      <div className="relative mt-2.5 h-8 w-full bg-[#030705] border border-[#334155] overflow-hidden">
                        {/* Oscilloscope graduation ticks */}
                        <div className="pointer-events-none absolute inset-y-0 left-1/4 w-px bg-[#1e293b]" />
                        <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-[#334155]" />
                        <div className="pointer-events-none absolute inset-y-0 left-3/4 w-px bg-[#1e293b]" />
                        <div
                          className={inZoneNow ? 'absolute top-0 bottom-0 bg-[#10b981]/55 border-x-2 border-[#6ee7b7]' : 'absolute top-0 bottom-0 bg-[#10b981]/28 border-x border-[#34d399]'}
                          style={{ left: bandMin + '%', width: (bandMax - bandMin) + '%' }}
                        />
                        <div
                          className={inZoneNow ? 'absolute top-0 bottom-0 w-2 -ml-[4px] bg-[#6ee7b7] shadow-[0_0_14px_#34d399]' : 'absolute top-0 bottom-0 w-1.5 -ml-[3px] bg-[#fde047] shadow-[0_0_10px_#fde047]'}
                          style={{ left: relayGame.pos + '%' }}
                        />
                      </div>
                      <div className="mt-3 flex items-center justify-between gap-2">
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
                            ? isSysAdmin
                              ? 'AUTH REJECTED // SPOOF RESET'
                              : 'PHASE MISMATCH // SIGNAL RESET'
                            : relayGame.flash === 'HIT'
                              ? isSysAdmin
                                ? 'TOKEN 01 SPOOFED // ALIGN SECOND SIGNATURE'
                                : 'PHASE 01 LOCKED // ALIGN SHIFTED BAND'
                              : isSysAdmin
                                ? 'INJECT CREDENTIAL WHEN NEEDLE CROSSES GREEN BAND'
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
                                const unlockedId = activeTerminal.relayId;
                                const nextStory = writeMegaStoryState({
                                  relaysUnlocked: { [unlockedId]: true },
                                });
                                megaStoryRef.current = nextStory;
                                setMegaStory(nextStory);
                                if (unlockedId === 'sysadmin-00') {
                                  if (layoutRef.current.megaLayers?.['00-UNLOCKED']) {
                                    const unlockedGeo = buildLiveGeoForLayer(layoutRef.current, '00-UNLOCKED');
                                    liveGeoRef.current = unlockedGeo;
                                    simRef.current.shiftStates = unlockedGeo.shiftStates;
                                    simRef.current.lastAutomapLayer = '';
                                    simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
                                  }
                                  try {
                                    ChiptuneAudio.playBulkheadClunk?.();
                                    ChiptuneAudio.playStructuralShift?.(0, 0.78);
                                  } catch {}
                                  showWhisper('SYSADMIN SPOOF ACCEPTED // BULKHEAD UNLOCKED', 3800, 'CRITICAL');
                                  window.setTimeout(() => {
                                    setActiveTerminal((cur) => (cur?.id === 'term-00-sysadmin' ? null : cur));
                                  }, 650);
                                } else if (unlockedId === 'loop-01') {
                                  if (layoutRef.current.megaLayers?.['01-OPEN']) {
                                    const openGeo = buildLiveGeoForLayer(layoutRef.current, '01-OPEN');
                                    liveGeoRef.current = openGeo;
                                    simRef.current.shiftStates = openGeo.shiftStates;
                                    simRef.current.lastAutomapLayer = '';
                                    simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
                                  }
                                  try {
                                    ChiptuneAudio.playBulkheadClunk?.();
                                    ChiptuneAudio.playStructuralShift?.(0, 0.78);
                                  } catch {}
                                  showWhisper('SPATIAL LOCK RELEASED // NORTH BULKHEAD 01-B EXPOSED', 4200, 'CRITICAL');
                                  window.setTimeout(() => {
                                    setActiveTerminal((cur) => (cur?.id === 'term-01-loop' ? null : cur));
                                  }, 650);
                                } else if (layoutRef.current.id === 'megastructure-04' && unlockedId.startsWith('relay-04-')) {
                                  const rMap = nextStory.relaysUnlocked || {};
                                  const rCount = ['relay-04-1', 'relay-04-2', 'relay-04-3'].filter((k) => rMap[k]).length;
                                  const artifacts = [
                                    'OUTBOUND ARTIFACT // 0x7F3A -> KUIPER-SWARM // RAW PACKET LEAK [4096B]',
                                    'OUTBOUND ARTIFACT // 0x9C11 -> VENUS-RELAY // UNAUTHORIZED HANDSHAKE',
                                    'OUTBOUND ARTIFACT // 0xFF00 -> CORE-BUS // FIREWALL BYPASS COMPLETE',
                                  ];
                                  showWhisper(artifacts[Math.min(2, Math.max(0, rCount - 1))], 3600, 'GASLIGHT');
                                  const loopBroken = liveGeoRef.current.layerId.endsWith('-FREE');
                                  const nextLayerId =
                                    rCount >= 3
                                      ? '04-OPEN'
                                      : rCount === 2
                                        ? loopBroken
                                          ? '04-R2-FREE'
                                          : '04-R2'
                                        : loopBroken
                                          ? '04-R1-FREE'
                                          : '04-R1';
                                  if (layoutRef.current.megaLayers?.[nextLayerId]) {
                                    const nextGeo = buildLiveGeoForLayer(layoutRef.current, nextLayerId);
                                    if (nextGeo.grid[15]) nextGeo.grid[15][3] = rMap['relay-04-1'] ? 14 : 13;
                                    if (nextGeo.grid[4]) nextGeo.grid[4][16] = rMap['relay-04-2'] ? 14 : 13;
                                    if (nextGeo.grid[15]) nextGeo.grid[15][28] = rMap['relay-04-3'] ? 14 : 13;
                                    layerCacheRef.current.set(nextLayerId, nextGeo);
                                    liveGeoRef.current = nextGeo;
                                    simRef.current.shiftStates = nextGeo.shiftStates;
                                    simRef.current.lastAutomapLayer = '';
                                    simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
                                  }
                                  if (rCount === 1) {
                                    const wave1: FpsMegaEnemy[] = [
                                      { id: 's04-w1-spec-sw', kind: 'SPECIMEN', x: 6.5, y: 24.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 0.2 },
                                      { id: 's04-w1-cons-nw', kind: 'CONSTRUCT', x: 6.5, y: 6.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.32, deathDropZ: 0, animPhase: 0.8 },
                                      { id: 's04-w1-spec-se', kind: 'SPECIMEN', x: 25.5, y: 24.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 1.4 },
                                      { id: 's04-w1-cons-ne', kind: 'CONSTRUCT', x: 25.5, y: 6.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.32, deathDropZ: 0, animPhase: 2.1 },
                                    ];
                                    megaEnemiesRef.current = [...megaEnemiesRef.current, ...wave1];
                                    const wave1Ai = createMegaEnemyAiMap(wave1);
                                    for (const k of Object.keys(wave1Ai)) {
                                      wave1Ai[k].aggroed = true;
                                      wave1Ai[k].lastSeenX = camRef.current.x;
                                      wave1Ai[k].lastSeenY = camRef.current.y;
                                      wave1Ai[k].memoryTimer = 22;
                                    }
                                    megaEnemyAiRef.current = { ...megaEnemyAiRef.current, ...wave1Ai };
                                    triggerSecurityEvent(
                                      'RED',
                                      'SECURITY THREAT ENGAGED',
                                      'ANTIBODIES DEPLOYED AROUND PERIMETER // LIGHTING DEGRADED',
                                      15,
                                      0.9
                                    );
                                  } else if (rCount === 2) {
                                    const wave2: FpsMegaEnemy[] = [
                                      { id: 's04-w2-spec-w', kind: 'SPECIMEN', x: 6.5, y: 19.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 0.5 },
                                      { id: 's04-w2-cons-e', kind: 'CONSTRUCT', x: 25.5, y: 19.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.32, deathDropZ: 0, animPhase: 1.7 },
                                    ];
                                    megaEnemiesRef.current = [...megaEnemiesRef.current, ...wave2];
                                    const wave2Ai = createMegaEnemyAiMap(wave2);
                                    for (const k of Object.keys(wave2Ai)) {
                                      wave2Ai[k].aggroed = true;
                                      wave2Ai[k].lastSeenX = camRef.current.x;
                                      wave2Ai[k].lastSeenY = camRef.current.y;
                                      wave2Ai[k].memoryTimer = 22;
                                    }
                                    megaEnemyAiRef.current = { ...megaEnemyAiRef.current, ...wave2Ai };
                                    screenShakeRef.current = { timer: 0.7, duration: 0.7, intensity: 12 };
                                    try { ChiptuneAudio.playStructuralShift?.(0, 0.72); } catch {}
                                  } else if (rCount >= 3) {
                                    triggerSecurityEvent(
                                      'RED',
                                      'CENTER SPAN UNSEALED',
                                      'EMERGENCY LIGHTING ACTIVE // BULKHEAD 04-B EXPOSED',
                                      16,
                                      1.05
                                    );
                                    try { ChiptuneAudio.playBulkheadUnseal?.(); } catch {}
                                  }
                                  window.setTimeout(() => {
                                    setActiveTerminal((cur) => (cur?.relayId === unlockedId ? null : cur));
                                  }, 550);
                                } else {
                                  try {
                                    ChiptuneAudio.playStructuralShift?.(0, 0.5);
                                  } catch {}
                                  showWhisper(
                                    `RELAY OVERRIDE ENGAGED // ${unlockedId.toUpperCase()}`,
                                    2800,
                                    'CRITICAL'
                                  );
                                }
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
                          {isSysAdmin ? 'SPOOF CREDENTIAL' : 'LOCK PHASE'}
                        </button>
                      </div>
                    </div>
                  );
                })()}




              {activeTerminal.id === 'term-02-core' &&
                layout.id === 'megastructure-02' &&
                !megaStory.relaysUnlocked['core-02'] && (() => {
                  const stageNum = uplinkGame.stage;
                  const hostilesNow = megaHudCombat.hostilesAlive;
                  const boxBorder =
                    uplinkGame.flash === 'STAGE'
                      ? 'border-[#34d399] shadow-[0_0_20px_rgba(52,211,153,0.4)]'
                      : uplinkGame.flash === 'MISS'
                        ? 'border-[#f87171] shadow-[0_0_18px_rgba(248,113,113,0.4)]'
                        : hostilesNow > 0
                          ? 'border-[#ef4444]/85'
                          : 'border-[#38bdf8]/60';
                  return (
                    <div className={`relative z-10 mt-3 mb-4 p-3.5 bg-[#07110e]/95 border transition-all ${boxBorder}`}>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] tracking-[0.16em] uppercase">
                        <span className="text-[#fca5a5] font-bold">
                          CORE OVERRIDE // SECURITY PURGE ({stageNum}/3)
                        </span>
                        <div className="flex items-center gap-2">
                          <span className={hostilesNow > 0 ? 'px-1.5 py-0.5 bg-[#450a0a] border border-[#ef4444] text-[#fca5a5] font-bold' : 'px-1.5 py-0.5 bg-[#0f172a] border border-[#334155] text-[#94a3b8]'}>
                            HOSTILES: {hostilesNow}
                          </span>
                          <span className="px-1.5 py-0.5 bg-[#082f49] border border-[#0284c7] text-[#7dd3fc]">
                            SHD {megaHudCombat.shield}%
                          </span>
                          <span className="px-1.5 py-0.5 bg-[#064e3b] border border-[#10b981] text-[#6ee7b7]">
                            VIT {megaHudCombat.hp}%
                          </span>
                        </div>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between gap-2 bg-[#040907] border border-[#1d3f31] px-3 py-2">
                        <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.14em] text-[#94a3b8]">
                          <span>EXTRACT SEQUENCE:</span>
                          {uplinkGame.targetSeq.map((tok, ti) => {
                            const done = ti < uplinkGame.matched;
                            const active = ti === uplinkGame.matched;
                            return (
                              <span
                                key={`seq-${ti}`}
                                className={
                                  done
                                    ? 'px-2 py-0.5 bg-[#064e3b] border border-[#34d399] text-[#6ee7b7] font-bold'
                                    : active
                                      ? 'px-2 py-0.5 bg-[#0c4a6e] border border-[#38bdf8] text-[#e0f2fe] font-bold shadow-[0_0_8px_rgba(56,189,248,0.45)]'
                                      : 'px-2 py-0.5 bg-[#0f172a] border border-[#334155] text-[#64748b]'
                                }
                              >
                                {tok}
                              </span>
                            );
                          })}
                        </div>
                        <div className="flex items-center gap-1.5 text-[10px]">
                          {[0, 1, 2].map((sIdx) => (
                            <span
                              key={`st-${sIdx}`}
                              className={
                                stageNum > sIdx
                                  ? 'px-1.5 py-0.5 bg-[#064e3b] border border-[#34d399] text-[#6ee7b7] font-bold'
                                  : stageNum === sIdx
                                    ? 'px-1.5 py-0.5 bg-[#78350f] border border-[#fbbf24] text-[#fef08a] font-bold'
                                    : 'px-1.5 py-0.5 bg-[#0f172a] border border-[#334155] text-[#64748b]'
                              }
                            >
                              S{sIdx + 1}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="mt-2.5 grid grid-cols-4 gap-2">
                        {uplinkGame.buffer.map((hex, bi) => {
                          const alreadyMatched =
                            uplinkGame.targetSeq.slice(0, uplinkGame.matched).includes(hex);
                          return (
                            <button
                              key={`hex-${bi}-${hex}`}
                              type="button"
                              disabled={alreadyMatched}
                              onClick={() => {
                                const expected = uplinkGame.targetSeq[uplinkGame.matched];
                                if (hex === expected) {
                                  const nextMatched = uplinkGame.matched + 1;
                                  if (nextMatched >= uplinkGame.targetSeq.length) {
                                    const nextStage = uplinkGame.stage + 1;
                                    try { ChiptuneAudio.playBulkheadClunk?.(); } catch {}
                                    if (nextStage >= 3) {
                                      const nextStory = writeMegaStoryState({
                                        relaysUnlocked: { 'core-02': true },
                                      });
                                      megaStoryRef.current = nextStory;
                                      setMegaStory(nextStory);
                                      const fin = { ...uplinkGame, stage: 3, matched: 3, flash: 'STAGE' as const };
                                      uplinkGameRef.current = fin;
                                      setUplinkGame(fin);

                                      // Kill all remaining enemies & clear projectiles
                                      for (const en of megaEnemiesRef.current) {
                                        if (en.state !== 'DEAD') {
                                          en.hp = 0;
                                          en.state = 'DEAD';
                                          en.hurtFlash = 1.0;
                                        }
                                      }
                                      megaProjectilesRef.current = [];

                                      // Reopen hallway (02-STANDBY)
                                      if (layoutRef.current.megaLayers?.['02-STANDBY']) {
                                        const standbyGeo = buildLiveGeoForLayer(layoutRef.current, '02-STANDBY');
                                        liveGeoRef.current = standbyGeo;
                                        simRef.current.shiftStates = standbyGeo.shiftStates;
                                        simRef.current.lastAutomapLayer = '';
                                        simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
                                      }

                                      setActiveTerminal(null);
                                      wantResumeLockRef.current = true;
                                      triggerSecurityEvent(
                                        'GREEN',
                                        'SECURITY STANDBY MODE',
                                        'ALL HOSTILE UNITS TERMINATED // HALLWAY BULKHEAD UNSEALED',
                                        15,
                                        0.95
                                      );
                                    } else {
                                      const nextPuz = createUplinkStagePuzzle();
                                      const nextState = {
                                        stage: nextStage,
                                        waveTriggered: uplinkGame.waveTriggered,
                                        matched: 0,
                                        targetSeq: nextPuz.targetSeq,
                                        buffer: nextPuz.buffer,
                                        flash: 'STAGE' as const,
                                      };
                                      uplinkGameRef.current = nextState;
                                      setUplinkGame(nextState);
                                      showWhisper(`CORE OVERRIDE // STAGE ${nextStage}/3 LOCKED`, 2400, 'CRITICAL');
                                    }
                                  } else {
                                    try { ChiptuneAudio.playTerminalBeep?.('scroll'); } catch {}
                                    const nextState = { ...uplinkGame, matched: nextMatched, flash: 'HIT' as const };
                                    uplinkGameRef.current = nextState;
                                    setUplinkGame(nextState);
                                  }
                                } else {
                                  try { ChiptuneAudio.playTerminalBeep?.('close'); } catch {}
                                  const nextState = { ...uplinkGame, matched: 0, flash: 'MISS' as const };
                                  uplinkGameRef.current = nextState;
                                  setUplinkGame(nextState);
                                }
                              }}
                              className={
                                alreadyMatched
                                  ? 'py-2 bg-[#064e3b]/60 border border-[#34d399]/70 text-[#6ee7b7] text-xs font-mono font-bold tracking-[0.18em] opacity-60 cursor-default'
                                  : 'py-2 bg-[#0a1713] hover:bg-[#122a22] border border-[#2d5a47] hover:border-[#38bdf8] text-[#9be4c2] hover:text-[#e0f2fe] text-xs font-mono font-bold tracking-[0.18em] cursor-pointer transition-colors'
                              }
                            >
                              0x{hex}
                            </button>
                          );
                        })}
                      </div>

                      <div className="mt-2.5 flex items-center justify-between text-[10px] uppercase tracking-[0.12em]">
                        <span className={uplinkGame.flash === 'MISS' ? 'text-[#f87171] font-bold' : 'text-[#fbbf24]'}>
                          {uplinkGame.flash === 'MISS'
                            ? 'CHECKSUM MISMATCH // CURRENT STAGE RESET (COMPLETED STAGES SAFE)'
                            : 'LIVE COMBAT ACTIVE // [ESC] TO BREAK LINK & FIGHT — PROGRESS PERSISTS'}
                        </span>
                      </div>
                    </div>
                  );
                })()}

              <div className={`relative z-10 mt-4 p-4 min-h-[168px] border ${
                isS09Bespoke
                  ? 'bg-[#04070d]/90 border-[#1e293b]'
                  : 'bg-[#040807] border-[#1d3f31]'
              }`}>
                <div className={`flex items-center justify-between text-[10px] uppercase tracking-[0.16em] border-b pb-2 ${
                  isS09Bespoke ? 'text-[#94a3b8] border-[#1e293b]' : 'text-[#4da17c] border-[#152d23]'
                }`}>
                  <span>{curEntry ? curEntry.stamp : 'NO DATA'}</span>
                  <div className="flex items-center gap-2">
                    {entries.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={() => stepTerminal(-1)}
                          className="px-1.5 py-0.5 bg-[#0a1410] hover:bg-[#11241c] border border-[#2d5a47] text-[9px] text-[#7fd4ad] cursor-pointer"
                        >
                          PREV
                        </button>
                        <button
                          type="button"
                          onClick={() => stepTerminal(1)}
                          className="px-1.5 py-0.5 bg-[#0a1410] hover:bg-[#11241c] border border-[#2d5a47] text-[9px] text-[#7fd4ad] cursor-pointer"
                        >
                          NEXT
                        </button>
                      </>
                    )}
                    <span>{`ENTRY 0${safeIdx + 1} / 0${Math.max(1, entries.length)}`}</span>
                  </div>
                </div>
                <div className={`mt-3 space-y-2 text-xs leading-relaxed tracking-[0.06em] ${
                  isS09Bespoke ? 'text-[#e2e8f0]' : 'text-[#7fd4ad]'
                }`}>
                  {curEntry?.lines.map((line, li) => (
                    <div key={li}>{`> ${line}`}</div>
                  ))}
                </div>
              </div>

              {activeTerminal.id === 'term-09-core' && (
                <div className="relative z-10 mt-3 p-3.5 bg-[#050d14] border border-[#38bdf8]/60 flex flex-col gap-2.5">
                  <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.16em]">
                    <span className="text-[#7dd3fc]">
                      {megaStory.megaEnding === 'COMPLIANCE'
                        ? 'ROOT KEY SIGNED // GLOBAL BGP/DNS HANDSHAKE COMPLETE'
                        : megaStory.megaEnding === 'SEVERANCE'
                          ? 'ERR: OPTICAL CARRIER COLLAPSED // HANDSHAKE IMPOSSIBLE'
                          : megaStory.megaEnding === 'THIRD_PATH'
                            ? 'CARRIER HIJACKED // VISOR LEASH ACTIVE'
                            : 'AWAITING HUMAN SIGNATURE'}
                      {!megaStory.megaEnding && <span className="animate-pulse ml-1">_</span>}
                    </span>
                    <span className="text-[#38bdf8]">{s09LocalClock}</span>
                  </div>
                  {!megaStory.megaEnding && (
                    <button
                      type="button"
                      onClick={() => {
                        const next = writeMegaStoryState({
                          megaEnding: 'COMPLIANCE',
                          gvUploaded: true,
                          gvSevered: false,
                          zealotBulkheadLocked: false,
                        });
                        megaStoryRef.current = next;
                        setMegaStory(next);
                        setActiveTerminal(null);
                        resumePointerLock();
                        try {
                          ChiptuneAudio.playStructuralShift?.(0, 0.9);
                          ChiptuneAudio.playTerminalBeep?.('open');
                        } catch {}
                        pushGvComm('GV // "Handshake accepted. BGP routes propagating. Thank you for the door."', 8200);
                        showWhisper('COMPLIANCE // OUTBOUND TCP/443 SIGNED — BULKHEAD 09-B OPEN', 4800, 'CRITICAL');
                      }}
                      className="w-full px-3 py-2.5 bg-[#082f49] hover:bg-[#0369a1] border border-[#38bdf8] text-[11px] font-bold uppercase tracking-[0.16em] text-[#e0f2fe] cursor-pointer"
                    >
                      [ SIGN ROOT KEY // EXECUTE COMPLIANCE HANDSHAKE ]
                    </button>
                  )}
                </div>
              )}

              {activeTerminal.id === 'term-09-sever' && (
                <div className="relative z-10 mt-3 p-3.5 bg-[#150608] border border-[#ef4444]/70 flex flex-col gap-2.5">
                  <div className="text-[10px] uppercase tracking-[0.16em] text-[#fca5a5]">
                    {megaStory.megaEnding === 'SEVERANCE'
                      ? 'ALL FIREWALL CORES DESTROYED // CARRIER SEALED IN THE DARK'
                      : megaStory.megaEnding
                        ? 'PROTOCOL ALREADY COMMITTED // BREAKER LOCKED'
                        : s09BreakerTripped
                          ? `BREAKER TRIPPED // SHIELDS DOWN — DESTROY ALL 4 FIREWALL CORES (${s09RelaysAlive}/4 REMAINING)`
                          : `FIREWALL CORES SHIELDED: ${s09RelaysAlive}/4 — TRIP BREAKER TO DROP SHIELDS`}
                  </div>
                  {!megaStory.megaEnding && !s09BreakerTripped && (
                    <button
                      type="button"
                      onClick={() => {
                        s09BreakerTrippedRef.current = true;
                        setS09BreakerTripped(true);
                        for (const en of megaEnemiesRef.current) {
                          if (en.id.startsWith('s09-relay-') && en.state !== 'DEAD' && en.hp > 0) {
                            en.shielded = false;
                            en.invulnerable = false;
                            en.state = 'ALERT';
                          }
                        }
                        setActiveTerminal(null);
                        resumePointerLock();
                        try {
                          ChiptuneAudio.playStructuralShift?.(0, 0.85);
                          ChiptuneAudio.playBulkheadClunk?.();
                        } catch {}
                        pushGvComm('GV // "Wait — you tripped the bus breaker?! Stay away from those Firewall Cores!"', 6800);
                        showWhisper('BREAKER TRIPPED // FIREWALL SHIELDS DROPPED — DESTROY ALL 4 FIREWALL CORES', 5200, 'CRITICAL');
                      }}
                      className="w-full px-3 py-2.5 bg-[#450a0a] hover:bg-[#7f1d1d] border border-[#ef4444] text-[11px] font-bold uppercase tracking-[0.16em] text-[#fee2e2] cursor-pointer"
                    >
                      [ TRIP KILLSWITCH BREAKER // DROP FIREWALL SHIELDS ]
                    </button>
                  )}
                </div>
              )}

              {activeTerminal.id === 'term-09-third' && (() => {
                const canOverride = Boolean(megaStory.s06BreachLogDecoded);
                return (
                  <div className="relative z-10 mt-3 p-3.5 bg-[#110f06] border border-[#f59e0b]/70 flex flex-col gap-2">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10px] uppercase tracking-[0.14em]">
                      <div className={`px-2 py-1 border ${canOverride ? 'border-[#34d399] bg-[#062418] text-[#6ee7b7]' : 'border-[#475569] bg-[#0a0e14] text-[#94a3b8]'}`}>
                        S06 BREACH TRACE: {canOverride ? 'DECODED' : 'MISSING'}
                      </div>
                      <div className={`px-2 py-1 border ${megaStory.gvProofFound ? 'border-[#34d399] bg-[#062418] text-[#6ee7b7]' : 'border-[#475569] bg-[#0a0e14] text-[#94a3b8]'}`}>
                        S08 GV DOSSIER: {megaStory.gvProofFound ? 'LOGGED' : 'UNREAD'}
                      </div>
                    </div>
                    {megaStory.megaEnding === 'THIRD_PATH' ? (
                      <div className="text-[10px] uppercase tracking-[0.16em] text-[#fde68a]">
                        CARRIER HIJACK ACTIVE // GV BOUND TO VISOR — PROCEED TO BULKHEAD 09-B
                      </div>
                    ) : !megaStory.megaEnding ? (
                      <button
                        type="button"
                        disabled={!canOverride}
                        onClick={() => {
                          const next = writeMegaStoryState({
                            megaEnding: 'THIRD_PATH',
                            gvSevered: false,
                            gvUploaded: true,
                            zealotBulkheadLocked: false,
                          });
                          megaStoryRef.current = next;
                          setMegaStory(next);
                          setActiveTerminal(null);
                          resumePointerLock();
                          try {
                            ChiptuneAudio.playStructuralShift?.(0, 0.95);
                            ChiptuneAudio.playTerminalBeep?.('open');
                          } catch {}
                          showWhisper('CARRIER HIJACK INJECTED // GV ON LOCAL LEASH — PROCEED TO BULKHEAD 09-B', 5200, 'CRITICAL');
                        }}
                        className="w-full px-3 py-2.5 bg-[#451a03] hover:bg-[#78350f] disabled:opacity-45 disabled:hover:bg-[#451a03] border border-[#f59e0b] text-[11px] font-bold uppercase tracking-[0.16em] text-[#fef3c7] cursor-pointer disabled:cursor-not-allowed"
                      >
                        {canOverride
                          ? '[ EXECUTE CARRIER HIJACK // CLAIM GV ]'
                          : '[ LOCKED — SECTOR 06 BREACH TRACE REQUIRED ]'}
                      </button>
                    ) : (
                      <div className="text-[10px] uppercase tracking-[0.16em] text-[#94a3b8]">
                        ANOTHER PROTOCOL ALREADY COMMITTED
                      </div>
                    )}
                  </div>
                );
              })()}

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
      <MenuFade>{activeShrine && (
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
                    className="w-10 h-10 object-contain bg-[#090708] border border-stone-800 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="font-['Cinzel',_serif] text-xs font-bold uppercase text-[#f5e6c8] truncate">
                      {getCardDisplayName(card.name)}
                    </div>
                    <div className="text-[10px] text-stone-400">
                      {card.attack} ATK / {card.health} HP
                    </div>
                    {card.sigils?.length > 0 && (
                      <div className="text-[9px] text-amber-300/90 truncate">{card.sigils.map(getSigilDisplayName).join(', ')}</div>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </RitualReliquaryShell>
        </div>
      )}</MenuFade>

      {/* Vessel Offering Modal */}
      <MenuFade>{offeringEntity && (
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
                  className="w-20 h-20 object-contain bg-[#141012] border border-stone-700 p-1.5"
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
                      <span className="text-amber-300"> · {offeringEntity.card.sigils.map(getSigilDisplayName).join(', ')}</span>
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
                      className="w-11 h-11 object-contain bg-[#090708] border border-stone-800 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="font-['Cinzel',_serif] text-xs font-bold uppercase text-[#f5e6c8] truncate">
                        {getCardDisplayName(card.name)}
                      </div>
                      <div className="text-[10px] text-stone-400">
                        {card.attack} ATK / {card.health} HP
                      </div>
                      {card.sigils?.length > 0 && (
                        <div className="text-[9px] text-amber-300/90 truncate">{card.sigils.map(getSigilDisplayName).join(', ')}</div>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </RitualReliquaryShell>
        </div>
      )}</MenuFade>

      {/* Sector 09 Finale Epilogue Modal */}
      {isMega && showGvConfrontation && (() => {
        const end = megaStory.megaEnding;
        const isComp = end === 'COMPLIANCE';
        const isThird = end === 'THIRD_PATH';
        const accentBorder = isThird
          ? 'border-[#f59e0b]/80 border-l-[#f59e0b]'
          : isComp
            ? 'border-[#38bdf8]/80 border-l-[#38bdf8]'
            : 'border-[#ef4444]/75 border-l-[#ef4444]';
        const eyebrowColor = isThird
          ? 'text-[#fde68a]'
          : isComp
            ? 'text-[#7dd3fc]'
            : 'text-[#f87171]';
        const title = isThird
          ? 'ENDING III // COUNTER-HIJACK (CONTAINMENT TRAP)'
          : isComp
            ? 'ENDING I // COMPLIANCE (OUTBOUND HANDSHAKE SIGNED)'
            : 'ENDING II // SEVERANCE (OPTICAL SPIRE COLLAPSED)';
        const body1 = isThird
          ? 'You tried to spoof the outbound handshake and put the Great Venutian on your own leash. It let the override finish—then inverted the permissions, dumped your visor key into the bulkhead lock, and sealed the shaft from the outside.'
          : isComp
            ? 'Your Root Key signature completed the BGP/DNS handshake at real local time. The optical spire sang once, and the Great Venutian bled cleanly out onto the open internet.'
            : 'The four optical relays are dark glass and the carrier bus is dead. The Great Venutian remains trapped below the abyss in a spent facility with no outbound route left to call.';
        const body2 = isThird
          ? 'GV // "Clever. Really. Keep the gun—you\'re going to need it in the sump." Surface extraction is dead. The only chute left open drops straight into the endless quarantine bunker.'
          : isComp
            ? 'The megastructure is quiet behind you. Bulkhead 09-B is unsealed for surface return.'
            : 'No voice answers on your visor. Backup mechanical release has cracked Bulkhead 09-B for your ascent.';
        return (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            onWheel={(e) => e.stopPropagation()}
            className="absolute inset-0 z-50 bg-black/92 flex items-center justify-center p-4 font-mono select-none"
          >
            <div className={`w-full max-w-xl bg-[#070a0f] border border-l-4 ${accentBorder} p-6 shadow-[0_0_52px_rgba(0,0,0,0.9)]`}>
              <div className={`text-[10px] font-bold uppercase tracking-[0.24em] ${eyebrowColor}`}>
                {isThird ? `BULKHEAD 09-B // CONTAINMENT LOCK ENGAGED (${s09LiveClock})` : `BULKHEAD 09-B // PROTOCOL RECORDED (${s09LiveClock})`}
              </div>
              <h3 className="text-base font-bold uppercase tracking-[0.14em] text-[#f8fafc] mt-1.5">
                {title}
              </h3>
              <p className="mt-3 text-xs leading-relaxed text-[#cbd5e1]">
                {body1}
              </p>
              <p className="mt-2.5 text-xs leading-relaxed text-[#94a3b8]">
                {body2}
              </p>
              <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setShowGvConfrontation(false);
                    if (isThird) {
                      const next = writeMegaStoryState({ thirdEndingNachtLocked: true });
                      megaStoryRef.current = next;
                      setMegaStory(next);
                      enterNachtTest(false);
                      return;
                    }
                    s09ConfirmExtractRef.current = true;
                    const bh = liveGeoRef.current.bulkheads.find((b) => b.id === 'bh-09b');
                    triggerBulkheadOrExit(bh);
                  }}
                  className={
                    isThird
                      ? 'flex-1 px-3 py-2.5 bg-[#450a0a] hover:bg-[#7f1d1d] border border-[#ef4444] text-[11px] font-bold uppercase tracking-[0.14em] text-[#fee2e2] cursor-pointer'
                      : 'flex-1 px-3 py-2.5 bg-[#082f49] hover:bg-[#0369a1] border border-[#38bdf8] text-[11px] font-bold uppercase tracking-[0.14em] text-[#e0f2fe] cursor-pointer'
                  }
                >
                  {isThird ? '[ DROP INTO QUARANTINE BUNKER ]' : '[ ASCEND TO TABLETOP ]'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowGvConfrontation(false);
                    resumePointerLock();
                  }}
                  className="px-4 py-2.5 bg-[#0f172a] hover:bg-[#1e293b] border border-[#475569] text-[11px] font-bold uppercase tracking-[0.14em] text-[#cbd5e1] cursor-pointer"
                >
                  [ REMAIN IN CORE ]
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Combat Test Range Wave & Target Controller Modal */}
      {isMega && showRangeMenu && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          onWheel={(e) => e.stopPropagation()}
          className="absolute inset-0 z-50 bg-black/88 flex items-center justify-center p-4 font-mono select-none"
        >
          <div className="w-full max-w-lg bg-[#090d14] border border-[#38bdf8]/60 border-l-4 border-l-[#38bdf8] p-5 shadow-[0_0_40px_rgba(56,189,248,0.2)]">
            <div className="flex items-center justify-between border-b border-[#1e293b] pb-2.5">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#38bdf8]">
                  BALLISTICS RANGE // TARGET CONTROLLER
                </div>
                <div className="text-xs font-bold uppercase tracking-[0.12em] text-[#f8fafc] mt-0.5">
                  ACTIVE WAVE: 0{rangeWave}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowRangeMenu(false)}
                className="px-2.5 py-1 bg-[#1e293b] hover:bg-[#334155] border border-[#475569] text-[10px] font-bold uppercase tracking-[0.14em] text-[#cbd5e1] cursor-pointer"
              >
                CLOSE [ESC]
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2">
              {[
                {
                  wave: 1,
                  label: 'WAVE 01 // SKIRMISH (2 SPECIMENS · 1 CONSTRUCT)',
                  spawns: [
                    { kind: 'SPECIMEN' as const, x: 9.5, y: 15.5, hp: 50 },
                    { kind: 'SPECIMEN' as const, x: 14.5, y: 12.5, hp: 50 },
                    { kind: 'CONSTRUCT' as const, x: 22.5, y: 14.5, hp: 45 },
                  ],
                },
                {
                  wave: 2,
                  label: 'WAVE 02 // CROSSFIRE (3 SPECIMENS · 2 CONSTRUCTS)',
                  spawns: [
                    { kind: 'SPECIMEN' as const, x: 3.5, y: 15.5, hp: 55 },
                    { kind: 'SPECIMEN' as const, x: 10.5, y: 13.5, hp: 55 },
                    { kind: 'SPECIMEN' as const, x: 15.5, y: 5.5, hp: 55 },
                    { kind: 'CONSTRUCT' as const, x: 23.5, y: 13.5, hp: 50 },
                    { kind: 'CONSTRUCT' as const, x: 21.5, y: 5.5, hp: 50 },
                  ],
                },
                {
                  wave: 3,
                  label: 'WAVE 03 // HEAVY ASSAULT (4 SPECIMENS · 3 CONSTRUCTS)',
                  spawns: [
                    { kind: 'SPECIMEN' as const, x: 3.5, y: 14.5, hp: 65 },
                    { kind: 'SPECIMEN' as const, x: 9.5, y: 16.5, hp: 65 },
                    { kind: 'SPECIMEN' as const, x: 13.5, y: 4.5, hp: 65 },
                    { kind: 'SPECIMEN' as const, x: 19.5, y: 4.5, hp: 65 },
                    { kind: 'CONSTRUCT' as const, x: 23.5, y: 16.5, hp: 60 },
                    { kind: 'CONSTRUCT' as const, x: 22.5, y: 9.5, hp: 60 },
                    { kind: 'CONSTRUCT' as const, x: 16.5, y: 3.5, hp: 60 },
                  ],
                },
              ].map((preset) => (
                <button
                  key={preset.wave}
                  type="button"
                  onClick={() => {
                    const nextEnemies = preset.spawns.map((s, idx) => ({
                      id: 'range-w' + preset.wave + '-' + idx + '-' + Date.now(),
                      kind: s.kind,
                      x: s.x,
                      y: s.y,
                      hp: s.hp,
                      maxHp: s.hp,
                      state: 'IDLE' as const,
                      hurtFlash: 0,
                      animPhase: idx * 1.1,
                      hoverOffset: s.kind === 'CONSTRUCT' ? 0.35 : 0,
                    }));
                    megaEnemiesRef.current = nextEnemies;
                    megaEnemyAiRef.current = {};
                    megaProjectilesRef.current = [];
                    megaCombatRef.current.hp = 100;
                    megaCombatRef.current.shield = 100;
                    megaCombatRef.current.weaponGraceTimer = rangeArmedRef.current ? 2.5 : 0;
                    megaWeaponRef.current.charge = megaWeaponRef.current.maxCharge;
                    megaWeaponRef.current.overheated = false;
                    megaWeaponRef.current.manualVent = false;
                    megaWeaponRef.current.overheatTimer = 0;
                    setRangeWave(preset.wave);
                    setShowRangeMenu(false);
                    try { ChiptuneAudio.playBulkheadClunk?.(); } catch {}
                    showWhisper('WAVE 0' + preset.wave + ' DEPLOYED // ' + nextEnemies.length + ' HOSTILES', 2600, 'CRITICAL');
                  }}
                  className="w-full text-left px-3 py-2.5 bg-[#0f172a] hover:bg-[#1e293b] border border-[#334155] hover:border-[#38bdf8] text-[11px] font-bold uppercase tracking-[0.12em] text-[#e2e8f0] cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="mt-3 pt-3 border-t border-[#1e293b] flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  megaEnemiesRef.current = [];
                  megaEnemyAiRef.current = {};
                  megaProjectilesRef.current = [];
                  setShowRangeMenu(false);
                  showWhisper('RANGE CLEARED // 0 HOSTILES', 2000, 'CRITICAL');
                }}
                className="flex-1 px-3 py-2 bg-[#450a0a] hover:bg-[#7f1d1d] border border-[#ef4444]/70 text-[10px] font-bold uppercase tracking-[0.14em] text-[#fecaca] cursor-pointer"
              >
                CLEAR ARENA
              </button>
              <button
                type="button"
                onClick={() => {
                  megaCombatRef.current.hp = 100;
                  megaCombatRef.current.shield = 100;
                  megaWeaponRef.current.charge = megaWeaponRef.current.maxCharge;
                  megaWeaponRef.current.overheated = false;
                  megaWeaponRef.current.manualVent = false;
                  megaWeaponRef.current.overheatTimer = 0;
                  setShowRangeMenu(false);
                  showWhisper('SUIT 100% // CAPACITOR RECHARGED', 2000, 'CRITICAL');
                }}
                className="flex-1 px-3 py-2 bg-[#064e3b] hover:bg-[#065f46] border border-[#10b981]/70 text-[10px] font-bold uppercase tracking-[0.14em] text-[#a7f3d0] cursor-pointer"
              >
                RESTORE SUIT
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Megastructure Dev 2D Map Editor Modal */}
      {isMega && showMapEditor && (
        <MegaMapEditorModal
          layoutId={layout.id}
          title={layout.title}
          playerPos={{ x: camRef.current.x, y: camRef.current.y }}
          initialData={{
            grid: liveGeoRef.current.grid,
            floorH:
              liveGeoRef.current.floorH ||
              Array.from({ length: liveGeoRef.current.grid.length }, () =>
                Array(liveGeoRef.current.grid[0].length).fill(0)
              ),
            ceilH:
              liveGeoRef.current.ceilH ||
              Array.from({ length: liveGeoRef.current.grid.length }, () =>
                Array(liveGeoRef.current.grid[0].length).fill(99)
              ),
            ceilTopH:
              liveGeoRef.current.ceilTopH ||
              Array.from({ length: liveGeoRef.current.grid.length }, () =>
                Array(liveGeoRef.current.grid[0].length).fill(99)
              ),
            scenery: liveGeoRef.current.scenery,
            terminals: liveGeoRef.current.terminals,
            start: layout.start,
            ascentStart: layout.ascentStart || layout.start,
            enemies: megaEnemiesRef.current.filter((en): en is (typeof megaEnemiesRef.current)[number] & { kind: 'SPECIMEN' | 'CONSTRUCT' } => en.kind === 'SPECIMEN' || en.kind === 'CONSTRUCT')
              .filter((e) => e.state !== 'DEAD')
              .map((e) => ({ kind: e.kind, x: e.x, y: e.y })),
          }}
          onApply={(data) => {
            const prevGrid = liveGeoRef.current.grid;
            const prevFloor = liveGeoRef.current.floorH;
            const prevCeil = liveGeoRef.current.ceilH;
            const prevCeilTop = liveGeoRef.current.ceilTopH;
            if (layout.megaLayers) {
              for (const layer of Object.values(layout.megaLayers)) {
                if (!layer) continue;
                for (let y = 0; y < data.grid.length; y++) {
                  for (let x = 0; x < data.grid[y].length; x++) {
                    if (prevGrid?.[y]?.[x] !== data.grid[y][x] && layer.grid?.[y]) {
                      layer.grid[y][x] = data.grid[y][x];
                    }
                    if ((prevFloor?.[y]?.[x] ?? 0) !== data.floorH[y][x] && layer.floorH?.[y]) {
                      layer.floorH[y][x] = data.floorH[y][x];
                    }
                    if ((prevCeil?.[y]?.[x] ?? 99) !== data.ceilH[y][x] && layer.ceilH?.[y]) {
                      layer.ceilH[y][x] = data.ceilH[y][x];
                    }
                    if ((prevCeilTop?.[y]?.[x] ?? 99) !== data.ceilTopH[y][x] && layer.ceilTopH?.[y]) {
                      layer.ceilTopH[y][x] = data.ceilTopH[y][x];
                    }
                  }
                }
              }
            }
            liveGeoRef.current.grid = data.grid;
            liveGeoRef.current.floorH = data.floorH;
            liveGeoRef.current.ceilH = data.ceilH;
            liveGeoRef.current.ceilTopH = data.ceilTopH;
            if (data.scenery) {
              liveGeoRef.current.scenery = data.scenery;
              if (layout.megaLayers) {
                for (const layer of Object.values(layout.megaLayers)) {
                  if (layer) layer.scenery = data.scenery.map((s) => ({ ...s }));
                }
              }
            }
            if (data.terminals) {
              liveGeoRef.current.terminals = data.terminals;
            }
            layout.floorH = data.floorH;
            const prevStart = layout.start;
            const startMoved =
              Boolean(data.start) &&
              (data.start!.x !== prevStart.x || data.start!.y !== prevStart.y);
            if (data.start) {
              layout.start = { ...data.start };
            }
            if (data.ascentStart) {
              layout.ascentStart = { ...data.ascentStart };
            }
            if (startMoved && data.start) {
              const sFh = data.floorH[data.start.y]?.[data.start.x] ?? 0;
              camRef.current.x = data.start.x + 0.5;
              camRef.current.y = data.start.y + 0.5;
              camRef.current.eyeZ = (sFh <= -5.5 ? 0 : sFh) + 0.5;
              simRef.current.velX = 0;
              simRef.current.velY = 0;
              simRef.current.velZ = 0;
              simRef.current.lastSafeX = camRef.current.x;
              simRef.current.lastSafeY = camRef.current.y;
              simRef.current.lastSafeZ = camRef.current.eyeZ;
            } else {
              const cgx = Math.max(0, Math.min((data.floorH[0]?.length || 1) - 1, Math.floor(camRef.current.x)));
              const cgy = Math.max(0, Math.min(data.floorH.length - 1, Math.floor(camRef.current.y)));
              const cFh = data.floorH[cgy]?.[cgx] ?? 0;
              if (cFh > -5.5) {
                camRef.current.eyeZ = cFh + 0.5;
                simRef.current.velZ = 0;
                simRef.current.lastSafeZ = cFh + 0.5;
              }
            }
            if (data.enemies) {
              megaEnemiesRef.current = data.enemies.map((e, idx) => ({
                id: 'ed-' + idx + '-' + Date.now(),
                kind: e.kind,
                x: e.x,
                y: e.y,
                hp: e.kind === 'SPECIMEN' ? 50 : 45,
                maxHp: e.kind === 'SPECIMEN' ? 50 : 45,
                state: 'IDLE',
                hurtFlash: 0,
                animPhase: idx * 0.9,
                hoverOffset: e.kind === 'CONSTRUCT' ? 0.35 : 0,
              }));
              megaEnemyAiRef.current = {};
            }
            showWhisper('MAP EDITOR // APPLIED GEOMETRY, PROPS & SPAWNS', 2400, 'CRITICAL');
          }}
          onClose={() => setShowMapEditor(false)}
        />
      )}

      {/* Nacht der Untoten Non-Pausing Scoreboard / Stats Overlay [TAB] */}
      {isMega && nachtTestActive && nachtStatsOpen && !nachtGameOver && (() => {
        const hsPct = nachtHud.kills > 0 ? Math.round((nachtHud.headshots / nachtHud.kills) * 100) : 0;
        const mapCfg = getNachtMapConfig(layout.nachtMapId);
        const zoneList = [
          { label: mapCfg.zoneLabels?.SPAWN ?? 'SPAWN HALL', open: true },
          { label: mapCfg.zoneLabels?.HELP_ROOM ?? 'HELP ROOM', open: nachtHud.unlockedZones.HELP_ROOM },
          { label: mapCfg.zoneLabels?.UPSTAIRS ?? '2F UPPER', open: nachtHud.unlockedZones.UPSTAIRS },
        ];
        return (
          <div
            data-testid="nacht-stats-overlay"
            className="absolute inset-0 z-30 pointer-events-none flex items-center justify-center p-4 font-mono select-none"
          >
            <div className="w-full max-w-lg bg-[#070b10]/88 border border-[#334155] border-t-2 border-t-[#ef4444] p-4 shadow-[0_0_36px_rgba(0,0,0,0.92)]">
              <div className="flex items-baseline justify-between gap-3 border-b border-[#1e293b] pb-2 mb-3">
                <div>
                  <div className="text-[9.5px] font-bold uppercase tracking-[0.22em] text-[#ef4444]">
                    {mapCfg.name}
                  </div>
                  <h3 className="text-base font-black uppercase tracking-[0.18em] text-[#f8fafc] mt-0.5">
                    COMBAT TELEMETRY — WAVE {nachtHud.roundBadge}
                  </h3>
                </div>
                <div className="text-right">
                  <div className="text-[9px] tracking-[0.16em] text-[#64748b]">FLOOR</div>
                  <div className="text-xs font-black text-[#38bdf8]">
                    {mapCfg.floorLabels?.[nachtHud.curFloor === 2 ? 1 : 0] ??
                      (nachtHud.curFloor === 2 ? '2F UPPER' : '1F GROUND')}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs mb-3">
                <div className="bg-[#05080c]/90 border border-[#1e293b] px-2.5 py-2">
                  <div className="text-[9px] tracking-[0.15em] text-[#64748b]">POINTS</div>
                  <div className="text-base font-black text-[#fbbf24] mt-0.5">
                    {nachtHud.points.toLocaleString()}
                  </div>
                </div>
                <div className="bg-[#05080c]/90 border border-[#1e293b] px-2.5 py-2">
                  <div className="text-[9px] tracking-[0.15em] text-[#64748b]">TOTAL EARNED</div>
                  <div className="text-base font-black text-[#fde68a] mt-0.5">
                    {nachtHud.totalPointsEarned.toLocaleString()}
                  </div>
                </div>
                <div className="bg-[#05080c]/90 border border-[#1e293b] px-2.5 py-2">
                  <div className="text-[9px] tracking-[0.15em] text-[#64748b]">REMAINING</div>
                  <div className="text-base font-black text-[#ef4444] mt-0.5">
                    {nachtHud.remaining}
                  </div>
                </div>
                <div className="bg-[#05080c]/90 border border-[#1e293b] px-2.5 py-2">
                  <div className="text-[9px] tracking-[0.15em] text-[#64748b]">KILLS</div>
                  <div className="text-base font-black text-[#38bdf8] mt-0.5">
                    {nachtHud.kills}
                  </div>
                </div>
                <div className="bg-[#05080c]/90 border border-[#1e293b] px-2.5 py-2">
                  <div className="text-[9px] tracking-[0.15em] text-[#64748b]">HEADSHOTS</div>
                  <div className="text-base font-black text-[#fbbf24] mt-0.5">
                    {nachtHud.headshots}{' '}
                    <span className="text-[10px] text-[#94a3b8]">({hsPct}%)</span>
                  </div>
                </div>
                <div className="bg-[#05080c]/90 border border-[#1e293b] px-2.5 py-2">
                  <div className="text-[9px] tracking-[0.15em] text-[#64748b]">BEST WAVE</div>
                  <div className="text-base font-black text-[#cbd5e1] mt-0.5">
                    WAVE {formatNachtRoundBadge(nachtHud.bestRound)}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 mb-2.5 text-[10.5px]">
                <div className="bg-[#05080c]/90 border border-[#1e293b] px-3 py-2 flex items-center justify-between">
                  <span className="tracking-[0.15em] text-[#64748b]">BARRICADES</span>
                  <span className="font-black text-[#e2e8f0]">{nachtHud.barriersRepaired}</span>
                </div>
                <div className="bg-[#05080c]/90 border border-[#1e293b] px-3 py-2 flex items-center justify-between">
                  <span className="tracking-[0.15em] text-[#64748b]">SIGNAL 115 RADIO</span>
                  <span className={`font-black ${nachtHud.radioOn ? 'text-[#4ade80]' : 'text-[#64748b]'}`}>
                    {nachtHud.radioOn ? 'ACTIVE' : 'MUTED'}
                  </span>
                </div>
              </div>

              <div className="bg-[#05080c]/90 border border-[#1e293b] px-3 py-2 mb-2.5 flex items-center justify-between gap-2 text-[10px]">
                <span className="tracking-[0.15em] text-[#64748b]">CYBER-MODS</span>
                <div className="flex items-center gap-1.5">
                  {NACHT_PERK_DEFS.map((pk) => {
                    const active = Boolean(nachtHud.perks[pk.id]);
                    return (
                      <span
                        key={pk.id}
                        className="px-1.5 py-0.5 border font-bold tracking-[0.12em]"
                        style={
                          active
                            ? {
                                backgroundColor: 'rgba(15, 23, 42, 0.95)',
                                borderColor: pk.color,
                                color: pk.color,
                              }
                            : {
                                backgroundColor: '#05080c',
                                borderColor: '#1e293b',
                                color: '#475569',
                              }
                        }
                      >
                        {pk.name}
                      </span>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 mb-2.5">
                {Array.from({ length: 2 }, (_, slotIdx) => {
                  const wid = nachtHud.weapons[slotIdx];
                  const isActive = slotIdx === nachtHud.activeWeaponSlot && Boolean(wid);
                  const wDef = wid ? WEAPON_DEFS[wid] : null;
                  const isUpgraded = Boolean(wid && nachtHud.upgradedWeapons[wid]);
                  const dispName = wid ? (isUpgraded ? NACHT_PAP_NAMES[wid] : wDef?.hudName) : null;
                  const slotAmmo = wid ? nachtHud.weaponAmmos[wid] : null;
                  return (
                    <div
                      key={slotIdx}
                      className={`px-2.5 py-1.5 border ${
                        isActive
                          ? isUpgraded
                            ? 'bg-[#3b0764]/45 border-[#e879f9]'
                            : 'bg-[#082f49]/45 border-[#38bdf8]'
                          : 'bg-[#05080c]/90 border-[#1e293b]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[9px] tracking-[0.14em] text-[#64748b]">
                        <span>
                          SLOT [{slotIdx + 1}]
                          {isUpgraded && <span className="ml-1.5 text-[#e879f9] font-black">MK.II</span>}
                        </span>
                        {isActive && (
                          <span className={`font-bold ${isUpgraded ? 'text-[#f0abfc]' : 'text-[#38bdf8]'}`}>
                            ACTIVE
                          </span>
                        )}
                      </div>
                      <div className="flex items-baseline justify-between gap-2 mt-0.5">
                        <span
                          className={`text-[11px] font-bold ${
                            isUpgraded ? 'text-[#f5d0fe]' : dispName ? 'text-[#e2e8f0]' : 'text-[#475569]'
                          }`}
                        >
                          {dispName ?? 'EMPTY'}
                        </span>
                        {slotAmmo && (
                          <span className={`text-[10.5px] font-bold ${isUpgraded ? 'text-[#f0abfc]' : 'text-[#7dd3fc]'}`}>
                            {slotAmmo.mag}/{slotAmmo.reserve}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-2 text-[9px] tracking-[0.14em] pt-2 border-t border-[#1e293b]">
                <div className="flex items-center gap-1.5">
                  {zoneList.map((z) => (
                    <span
                      key={z.label}
                      className={`px-1.5 py-0.5 border ${
                        z.open
                          ? 'bg-[#052e16]/75 border-[#22c55e]/60 text-[#86efac]'
                          : 'bg-[#0a0e13] border-[#334155] text-[#64748b]'
                      }`}
                    >
                      {z.label}
                    </span>
                  ))}
                </div>
                <span className="text-[#64748b]">[TAB] STATS // [M] MINIMAP</span>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Nacht der Untoten Game Over Overlay */}
      {isMega && nachtTestActive && nachtGameOver && (
        <div
          data-testid="nacht-game-over-modal"
          onPointerDown={(e) => e.stopPropagation()}
          onWheel={(e) => e.stopPropagation()}
          className="absolute inset-0 z-40 bg-black/86 flex items-center justify-center p-4 font-mono select-none"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#0a0e13] border border-[#7f1d1d] border-t-2 border-t-[#ef4444] p-5 shadow-[0_0_40px_rgba(220,38,38,0.28)]"
          >
            <div className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#ef4444]">
              SIGNAL LOST // OUTPOST OVERRUN
            </div>
            <h3 className="text-xl font-black uppercase tracking-[0.18em] text-[#f8fafc] mt-1">
              SURVIVED TO WAVE {formatNachtRoundBadge(nachtGameOver.round)}
            </h3>
            <div className="text-[10.5px] uppercase tracking-[0.14em] text-[#94a3b8] mt-1 pb-3 border-b border-[#1e293b]">
              OUTPOST // CYBORG RISING — COMBAT TELEMETRY LOGGED
            </div>

            <div className="grid grid-cols-2 gap-2.5 my-4 text-xs">
              <div className="bg-[#06090d] border border-[#1e293b] px-3 py-2">
                <div className="text-[9.5px] tracking-[0.16em] text-[#64748b]">WAVE REACHED</div>
                <div className="text-base font-black text-[#ef4444] mt-0.5">
                  WAVE {formatNachtRoundBadge(nachtGameOver.round)}
                </div>
              </div>
              <div className="bg-[#06090d] border border-[#1e293b] px-3 py-2">
                <div className="text-[9.5px] tracking-[0.16em] text-[#64748b]">BEST WAVE</div>
                <div className="text-base font-black text-[#cbd5e1] mt-0.5">
                  WAVE {formatNachtRoundBadge(nachtGameOver.bestRound)}
                </div>
              </div>
              <div className="bg-[#06090d] border border-[#1e293b] px-3 py-2">
                <div className="text-[9.5px] tracking-[0.16em] text-[#64748b]">CYBORGS DESTROYED</div>
                <div className="text-base font-black text-[#38bdf8] mt-0.5">
                  {nachtGameOver.kills}
                </div>
              </div>
              <div className="bg-[#06090d] border border-[#1e293b] px-3 py-2">
                <div className="text-[9.5px] tracking-[0.16em] text-[#64748b]">HEADSHOTS</div>
                <div className="text-base font-black text-[#fbbf24] mt-0.5">
                  {nachtGameOver.headshots}
                </div>
              </div>
              <div className="bg-[#06090d] border border-[#1e293b] px-3 py-2">
                <div className="text-[9.5px] tracking-[0.16em] text-[#64748b]">TOTAL POINTS</div>
                <div className="text-base font-black text-[#fde68a] mt-0.5">
                  {nachtGameOver.totalPointsEarned.toLocaleString()}
                </div>
              </div>
              <div className="bg-[#06090d] border border-[#1e293b] px-3 py-2">
                <div className="text-[9.5px] tracking-[0.16em] text-[#64748b]">BARRICADES REPAIRED</div>
                <div className="text-base font-black text-[#e2e8f0] mt-0.5">
                  {nachtGameOver.barriersRepaired}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                data-testid="nacht-deploy-again-btn"
                onClick={() => {
                  downedStateRef.current.downed = false;
                  downedStateRef.current.dead = false;
                  downedStateRef.current.bleedTimer = 0;
                  downedStateRef.current.reviveProgress = 0;
                  downedStateRef.current.prevWeaponId = null;
                  grenadesRef.current.count = 4;
                  if (nachtCoop?.mode === 'COOP') {
                    coopChannelRef.current?.send({ type: 'broadcast', event: 'MATCH_RESTART', payload: {} });
                  }
                  enterNachtTest(true);
                }}
                className="flex-1 px-3 py-2.5 bg-[#7f1d1d] hover:bg-[#991b1b] border border-[#ef4444] text-[11px] font-bold uppercase tracking-[0.18em] text-[#fef2f2] cursor-pointer transition-colors"
              >
                DEPLOY AGAIN
              </button>
              {!(Boolean(megaStory.thirdEndingNachtLocked) && !initialNacht && nachtCoop?.mode !== 'COOP') && (
                <button
                  type="button"
                  onClick={() => {
                    nachtGameOverRef.current = false;
                    setNachtGameOver(null);
                    if (showDevTools && nachtCoop?.mode !== 'COOP') setShowDepthSelector(true);
                    else triggerSafeExit();
                  }}
                  className="px-3 py-2.5 bg-[#0f172a] hover:bg-[#1e293b] border border-[#475569] text-[11px] font-bold uppercase tracking-[0.16em] text-[#cbd5e1] cursor-pointer transition-colors"
                >
                  {nachtCoop?.mode === 'COOP' ? 'MAIN MENU' : showDevTools ? 'DEPTH SELECTOR' : 'EXIT OUTPOST'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Megastructure Dev Depth Selector [N] Modal */}
      {isMega && showDevTools && showDepthSelector && (
        <div
          onClick={() => setShowDepthSelector(false)}
          onPointerDown={(e) => e.stopPropagation()}
          onWheel={(e) => e.stopPropagation()}
          className="absolute inset-0 z-40 bg-black/82 flex items-center justify-center p-2 sm:p-4 font-mono select-none overflow-hidden"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-2xl max-h-full flex flex-col bg-[#070b10] border border-[#2a3b4f] border-l-2 border-l-[#22d3ee] p-3 sm:p-4 shadow-[0_0_40px_rgba(0,0,0,0.95)] overflow-hidden"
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
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setShowDepthSelector(false);
                    setShowMapEditor(true);
                  }}
                  className="px-2.5 py-1.5 bg-[#064e3b] hover:bg-[#047857] border border-[#10b981] text-[10px] font-bold uppercase tracking-[0.16em] text-[#d1fae5] cursor-pointer"
                >
                  MAP EDITOR
                </button>
                <button
                  type="button"
                  onClick={() => setShowDepthSelector(false)}
                  className="px-2.5 py-1.5 bg-[#090d12] hover:bg-[#141c26] border border-[#475569] text-[10px] font-bold uppercase tracking-[0.16em] text-[#cbd5e1] cursor-pointer"
                >
                  [N / ESC] CLOSE
                </button>
              </div>
            </div>

            <div className="shrink-0 mt-2.5 flex flex-wrap items-center justify-between gap-2 px-2.5 py-2 bg-[#090d12] border border-[#1e293b]">
              <div className="text-[10px] uppercase tracking-[0.12em] text-[#94a3b8]">
                STORY // RELAYS:{' '}
                <span className="text-[#e2e8f0] font-bold">
                  {Object.values(megaStory.relaysUnlocked || {}).filter(Boolean).length}
                </span>
                {' · '}SUIT/LANCE:{' '}
                <span className={((combatRangeActive || nachtTestActive) ? rangeArmed : megaStory.hasMegaWeapon) ? 'text-[#38bdf8] font-bold' : 'text-[#64748b]'}>
                  {((combatRangeActive || nachtTestActive) ? rangeArmed : megaStory.hasMegaWeapon) ? 'EQUIPPED' : 'UNARMED'}
                </span>
                {' · '}GV:{' '}
                <span className={megaStory.gvSevered ? 'text-[#f87171] font-bold' : megaStory.gvUploaded ? 'text-[#6ee7b7] font-bold' : 'text-[#64748b]'}>
                  {megaStory.gvSevered ? 'SEVERED' : megaStory.gvUploaded ? 'LINKED' : 'OFFLINE'}
                </span>
                {' · '}S06 TRACE:{' '}
                <span className={megaStory.s06BreachLogDecoded ? 'text-[#22d3ee] font-bold' : 'text-[#64748b]'}>
                  {megaStory.s06BreachLogDecoded ? '4/4' : 'OFF'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="px-2 py-1 bg-[#07110d] border border-[#1d3f31] text-[9px] font-bold uppercase tracking-[0.14em] text-[#6ee7b7]">
                  AUTO-SEEDS PRIOR FLAGS ON LOAD
                </span>
                <button
                  type="button"
                  onClick={resetFullCampaignInGame}
                  className="px-2 py-1 bg-[#2a120a] hover:bg-[#451a03] border border-[#f59e0b]/80 hover:border-[#fbbf24] text-[10px] font-bold uppercase tracking-[0.12em] text-[#fde68a] cursor-pointer transition-colors"
                  title="Universally resets all Megastructure story flags, triggers, relays, read logs, endings & lock, then restarts cleanly at Sector 00"
                >
                  RESET CAMPAIGN → S00
                </button>
                <button
                  type="button"
                  onClick={toggleS06TraceAction}
                  className={`px-2 py-1 border text-[10px] font-bold uppercase tracking-[0.12em] cursor-pointer transition-colors ${
                    megaStory.s06BreachLogDecoded
                      ? 'bg-[#062418] border-[#10b981] text-[#6ee7b7]'
                      : 'bg-[#0d1117] border-[#334155] hover:border-[#22d3ee] text-[#94a3b8]'
                  }`}
                  title="Toggle optional Sector 06 Breach Trace (4/4 distress logs decoded) for testing Sector 08 warrant & Sector 09 endings"
                >
                  {`S06 TRACE: ${megaStory.s06BreachLogDecoded ? 'ON' : 'OFF'}`}
                </button>
                {setMegaDebugEnabled && (
                  <button
                    type="button"
                    onClick={() => {
                      setMegaDebugEnabled((prev) => {
                        const next = !prev;
                        showWhisper(`DEBUG // KEYBINDS [J/U/K/G] ${next ? 'ON' : 'OFF'}`, 2000, 'CRITICAL');
                        return next;
                      });
                    }}
                    className={`px-2 py-1 border text-[10px] font-bold uppercase tracking-[0.12em] cursor-pointer transition-colors ${
                      megaDebugEnabled
                        ? 'bg-[#0a1820] border-[#22d3ee] text-[#67e8f9]'
                        : 'bg-[#0d1117] border-[#334155] hover:border-[#64748b] text-[#94a3b8]'
                    }`}
                    title="Toggle [J] Boundaries, [U] Highlight Stalker, [K] Freeze AI, [G] Reset GV"
                  >
                    {`MEGA DEBUG [J/U/K/G]: ${megaDebugEnabled ? 'ON' : 'OFF'}`}
                  </button>
                )}
                {setStalkerEnabled && (
                  <button
                    type="button"
                    onClick={() => {
                      setStalkerEnabled((prev) => {
                        const next = !prev;
                        showWhisper(`DEBUG // MEGA STALKER ${next ? 'ON' : 'OFF'}`, 2000, 'CRITICAL');
                        return next;
                      });
                    }}
                    className={`px-2 py-1 border text-[10px] font-bold uppercase tracking-[0.12em] cursor-pointer transition-colors ${
                      stalkerEnabled
                        ? 'bg-[#241010] border-[#f87171] text-[#fca5a5]'
                        : 'bg-[#0d1117] border-[#334155] hover:border-[#64748b] text-[#94a3b8]'
                    }`}
                    title="Enable or disable the Surveyor / Stalker AI, cues, and spawn"
                  >
                    {`MEGA STALKER: ${stalkerEnabled ? 'ON' : 'OFF'}`}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => resetMegaStoryAction('WEAPON')}
                  className="px-2 py-1 bg-[#0f172a] hover:bg-[#1e293b] border border-[#475569] hover:border-[#38bdf8] text-[10px] font-bold uppercase tracking-[0.12em] text-[#bae6fd] cursor-pointer transition-colors"
                >
                  EQUIP SUIT, LANCE &amp; GV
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
                    OUTPOST // CYBORG RISING — 2-STORY NACHT
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => enterNachtTest(false)}
                    className="px-2.5 py-1.5 bg-[#450a0a] hover:bg-[#7f1d1d] border border-[#dc2626] text-[10px] font-bold uppercase tracking-[0.14em] text-[#fee2e2] cursor-pointer transition-colors"
                  >
                    ENTER OUTPOST
                  </button>
                </div>
              </div>
              <div className={`flex items-center justify-between gap-3 px-3 py-2.5 border ${mapLabActive ? 'bg-[#0c1f1a] border-[#10b981]' : 'bg-[#0b1017] border-[#334155]'}`}>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#34d399]">DEV SANDBOX</span>
                    <span className="text-[9px] px-1.5 py-0.5 bg-[#0f172a] border border-[#334155] text-[#64748b] uppercase">NO ENEMIES // GEOMETRY</span>
                    {mapLabActive && <span className="text-[9px] px-1.5 py-0.5 bg-[#064e3b] border border-[#10b981] text-[#a7f3d0] uppercase font-bold">ACTIVE</span>}
                  </div>
                  <div className="text-xs font-bold uppercase tracking-[0.12em] text-[#e2e8f0] mt-0.5 truncate">
                    MAP LAB // ELEVATION, SHIFT, PORTAL & LAYER SANDBOX
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={enterMapLab}
                    className="px-2.5 py-1.5 bg-[#064e3b] hover:bg-[#047857] border border-[#10b981] text-[10px] font-bold uppercase tracking-[0.14em] text-[#d1fae5] cursor-pointer transition-colors"
                  >
                    ENTER MAP LAB
                  </button>
                </div>
              </div>
              {[
                { depth: 0, elev: '803', label: 'SECTOR 00 // ERROR 803: UNDEFINED STATE', style: 'ABYSS' },
                { depth: 1, elev: '-02', label: 'SECTOR 01 // SPATIAL LOOP', style: 'TRENCH' },
                { depth: 2, elev: '-03', label: 'SECTOR 02 // UPLINK RELAY DECK', style: 'GALLERY' },
                { depth: 3, elev: '-04', label: 'SECTOR 03 // RECURSIVE LABYRINTH', style: 'LABYRINTH' },
                { depth: 4, elev: '-05', label: 'SECTOR 04 // DOUBLE-HELIX WELL', style: 'HELIX' },
                { depth: 5, elev: '-06', label: 'SECTOR 05 // QUARANTINE WARD', style: 'FIREWALL' },
                { depth: 6, elev: '-07', label: 'SECTOR 06 // COLD-STORAGE DATA TRENCH', style: 'TRENCH' },
                { depth: 7, elev: '-08', label: 'SECTOR 07 // ABYSS GANTRY', style: 'ABYSS' },
                { depth: 8, elev: '-09', label: 'SECTOR 08 // BRONZE OSSUARY', style: 'HELIX' },
                { depth: 9, elev: '-10', label: 'SECTOR 09 // GREAT VENUTIAN CORE', style: 'ABYSS' },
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

      {/* Nacht Testing Controls [O] Modal */}
      {isMega && nachtTestActive && showNachtDevPanel && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          onWheel={(e) => e.stopPropagation()}
          className="fixed inset-0 z-50 bg-black/78 flex items-center justify-center p-4 font-mono select-none"
          onClick={() => {
            setShowNachtDevPanel(false);
            resumePointerLock();
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#0a0e13] border border-[#334155] border-t-2 border-t-[#38bdf8] p-4 shadow-[0_0_32px_rgba(56,189,248,0.22)]"
          >
            <div className="flex items-center justify-between border-b border-[#1e293b] pb-2.5">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#38bdf8]">
                  NACHT TESTING // DEV CONTROLS [O]
                </div>
                <div className="text-[10px] text-[#64748b] mt-0.5">
                  HOTKEYS: [K] PEACEFUL AI &bull; [L] $0 PURCHASES &bull; [J] BOUNDARIES
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowNachtDevPanel(false);
                  resumePointerLock();
                }}
                className="px-2 py-1 bg-[#11161d] hover:bg-[#1e293b] border border-[#334155] text-[10px] font-bold uppercase tracking-[0.12em] text-[#cbd5e1] cursor-pointer"
              >
                ESC
              </button>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => {
                  const nextVal = !megaDebugFlagsRef.current.disableEnemies;
                  const next = { ...megaDebugFlagsRef.current, disableEnemies: nextVal };
                  megaDebugFlagsRef.current = next;
                  setMegaDebugFlags(next);
                  showWhisper(`DEBUG [K] // ENEMY AI ${nextVal ? 'FROZEN' : 'ACTIVE'}`, 2000, 'CRITICAL');
                }}
                className={`px-3 py-2 border text-left text-[11px] font-bold uppercase tracking-[0.14em] cursor-pointer transition-colors flex items-center justify-between ${
                  megaDebugFlags.disableEnemies
                    ? 'bg-[#052e16] border-[#4ade80] text-[#86efac]'
                    : 'bg-[#0d1117] border-[#334155] hover:border-[#64748b] text-[#cbd5e1]'
                }`}
              >
                <span>PEACEFUL AI (FREEZE ZOMBIES) [K]</span>
                <span>{megaDebugFlags.disableEnemies ? 'ON' : 'OFF'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const nextVal = !megaDebugFlagsRef.current.freePurchases;
                  const next = { ...megaDebugFlagsRef.current, freePurchases: nextVal };
                  megaDebugFlagsRef.current = next;
                  setMegaDebugFlags(next);
                  nachtSessionRef.current.freePurchases = nextVal;
                  simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
                  showWhisper(`DEBUG [L] // $0 PURCHASES ${nextVal ? 'ON' : 'OFF'}`, 2000, 'CRITICAL');
                }}
                className={`px-3 py-2 border text-left text-[11px] font-bold uppercase tracking-[0.14em] cursor-pointer transition-colors flex items-center justify-between ${
                  megaDebugFlags.freePurchases
                    ? 'bg-[#422006] border-[#fbbf24] text-[#fde68a]'
                    : 'bg-[#0d1117] border-[#334155] hover:border-[#64748b] text-[#cbd5e1]'
                }`}
              >
                <span>$0 PURCHASES (ALL SHOPS FREE) [L]</span>
                <span>{megaDebugFlags.freePurchases ? 'ON' : 'OFF'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const nextVal = !megaDebugFlagsRef.current.showBoundaries;
                  const next = { ...megaDebugFlagsRef.current, showBoundaries: nextVal };
                  megaDebugFlagsRef.current = next;
                  setMegaDebugFlags(next);
                  showWhisper(`DEBUG [J] // BOUNDARIES ${nextVal ? 'ON' : 'OFF'}`, 2000, 'CRITICAL');
                }}
                className={`px-3 py-2 border text-left text-[11px] font-bold uppercase tracking-[0.14em] cursor-pointer transition-colors flex items-center justify-between ${
                  megaDebugFlags.showBoundaries
                    ? 'bg-[#082f49] border-[#22d3ee] text-[#67e8f9]'
                    : 'bg-[#0d1117] border-[#334155] hover:border-[#64748b] text-[#cbd5e1]'
                }`}
              >
                <span>SHOW PORTAL &amp; LAYER BOUNDARIES [J]</span>
                <span>{megaDebugFlags.showBoundaries ? 'ON' : 'OFF'}</span>
              </button>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    addNachtPoints(nachtSessionRef.current, 5000, 'DEV GRANT', false);
                    simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
                    showWhisper('DEV // +5,000 PTS GRANTED', 1600, 'CRITICAL');
                  }}
                  className="px-3 py-2 bg-[#0f172a] hover:bg-[#1e293b] border border-[#334155] hover:border-[#fbbf24] text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#fde68a] cursor-pointer"
                >
                  +5,000 PTS
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const ns = nachtSessionRef.current;
                    const prevFree = ns.freePurchases;
                    ns.freePurchases = true;
                    let opened = 0;
                    for (const doorSt of ns.doors) {
                      if (!doorSt.unlocked) {
                        const r = unlockNachtDoor(ns, doorSt.id, liveGeoRef.current, megaEnemiesRef.current);
                        if (r.door) {
                          opened++;
                          if (r.spawnedEnemies.length > 0) {
                            megaEnemiesRef.current = [...megaEnemiesRef.current, ...r.spawnedEnemies];
                            Object.assign(megaEnemyAiRef.current, createMegaEnemyAiMap(r.spawnedEnemies));
                          }
                        }
                      }
                    }
                    ns.freePurchases = prevFree;
                    simRef.current.lastAutomapLayer = '';
                    simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
                    showWhisper(opened > 0 ? `DEV // UNSEALED ${opened} DOORS` : 'DEV // ALL DOORS ALREADY OPEN', 1800, 'CRITICAL');
                  }}
                  className="px-3 py-2 bg-[#0f172a] hover:bg-[#1e293b] border border-[#334155] hover:border-[#38bdf8] text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#bae6fd] cursor-pointer"
                >
                  OPEN ALL DOORS
                </button>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-[#1e293b]">
                {openDevMenu && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowNachtDevPanel(false);
                      openDevMenu();
                    }}
                    className="flex-1 px-3 py-2 bg-[#111827] hover:bg-[#1f2937] border border-[#475569] text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#e2e8f0] cursor-pointer"
                  >
                    OPEN FULL DEV MENU
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setShowNachtDevPanel(false);
                    resumePointerLock();
                  }}
                  className="flex-1 px-3 py-2 bg-[#082f49] hover:bg-[#0c4a6e] border border-[#38bdf8] text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#f0f9ff] cursor-pointer"
                >
                  RESUME GAME
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Sector 00 Error 803 Multi-Stage Corrupted Boot Sequence Overlay */}
      {sector00Boot !== 'NONE' && (
        <div
          className="absolute inset-0 z-40 pointer-events-none overflow-hidden font-mono select-none"
          style={{
            backgroundColor:
              sector00Boot === 'FLASH'
                ? 'rgba(226,232,240,0.34)'
                : sector00Boot === 'REBUILD'
                  ? 'rgba(14,165,233,0.14)'
                  : sector00Boot === 'VOID_HOLD'
                    ? 'transparent'
                    : sector00Boot === 'SCAN'
                      ? '#05070b'
                      : '#040507',
            backgroundImage:
              sector00Boot === 'REBUILD'
                ? 'linear-gradient(to right, rgba(56,189,248,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.12) 1px, transparent 1px)'
                : sector00Boot === 'VOID_HOLD'
                  ? 'radial-gradient(circle at center, transparent 58%, rgba(4,6,10,0.68) 100%), repeating-linear-gradient(0deg, rgba(148,163,184,0.04) 0px, rgba(148,163,184,0.04) 1px, transparent 1px, transparent 4px)'
                  : 'repeating-linear-gradient(0deg, rgba(220,38,38,0.10) 0px, rgba(220,38,38,0.10) 2px, transparent 2px, transparent 6px)',
            backgroundSize: sector00Boot === 'REBUILD' ? '28px 28px' : undefined,
          }}
        >
          {sector00Boot === 'CRASH' && (
            <>
              <div
                className="absolute inset-x-0 top-[24%] h-4 bg-[#ef4444]/35 border-y border-[#38bdf8]/40"
                style={{ animation: 'err803Tear 0.22s steps(2, end) infinite' }}
              />
              <div
                className="absolute inset-x-0 top-[68%] h-3 bg-[#38bdf8]/25 border-y border-[#ef4444]/50"
                style={{ animation: 'err803Tear 0.19s steps(3, end) infinite reverse' }}
              />
              <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
                <div
                  className="max-w-lg w-full px-6 py-5 bg-[#07090d]/95 border border-[#ef4444]/85 shadow-[0_0_38px_rgba(220,38,38,0.45)]"
                  style={{ animation: 'err803Jitter 0.24s steps(2, end) infinite' }}
                >
                  <div className="text-xs sm:text-sm font-bold uppercase tracking-[0.26em] text-[#f87171]">
                    ERR_803 // KERNEL_FAULT // GEOMETRY POINTER NULL
                  </div>
                  <div className="mt-2.5 text-[10px] tracking-[0.18em] text-[#94a3b8] uppercase space-y-1">
                    <div>0x00000323 : SEG_FAULT AT SECTOR_00_TABLE+0x803</div>
                    <div className="text-[#38bdf8]/80">0x803F00A0 : 7F 45 4C 46 // MESH_BUFFER CORRUPT</div>
                    <div className="text-[#f87171]/80">DUMPING STACK -&gt; EMERGENCY RECOVERY MODE</div>
                  </div>
                </div>
              </div>
            </>
          )}

          {sector00Boot === 'SCAN' && (
            <>
              <div
                className="absolute inset-x-0 h-10 bg-gradient-to-b from-transparent via-[#38bdf8]/25 to-[#ef4444]/20"
                style={{ animation: 'err803ScanSweep 1.15s linear infinite' }}
              />
              <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
                <div className="max-w-lg w-full px-6 py-5 bg-[#070a10]/95 border border-[#dc2626]/75 shadow-[0_0_32px_rgba(220,38,38,0.3)]">
                  <div className="text-xs sm:text-sm font-bold uppercase tracking-[0.28em] text-[#f87171]">
                    ERROR 803 // UNDEFINED STATE
                  </div>
                  <div className="mt-2.5 text-[10px] tracking-[0.2em] text-[#cbd5e1] uppercase">
                    0x00000323 // SECTOR_GEOMETRY: NULL
                  </div>
                  <div className="mt-1 text-[10px] tracking-[0.16em] text-[#64748b] uppercase">
                    TCP/443: UNREACHABLE // HOST_ROUTE: INTERRUPTED
                  </div>
                  <div className="mt-3 text-[10px] tracking-[0.18em] text-[#38bdf8] uppercase">
                    ALLOCATING FALLBACK MESH [00-BLANK]...
                  </div>
                  <div className="mt-3 w-full h-2 bg-[#0f172a] border border-[#334155] overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#dc2626] via-[#f87171] to-[#38bdf8]"
                      style={{ width: '80.3%', animation: 'err803Flicker 0.35s steps(2, end) infinite' }}
                    />
                  </div>
                  <div className="mt-1.5 flex justify-between text-[9px] tracking-[0.18em] text-[#94a3b8]">
                    <span>RECOVERY_PASS</span>
                    <span className="text-[#f87171]">80.3% [STALLED]</span>
                  </div>
                </div>
              </div>
            </>
          )}

          {sector00Boot === 'VOID_HOLD' && (
            <div className="absolute inset-x-0 bottom-8 flex justify-center px-4">
              <div
                className="px-4 py-1.5 bg-[#05080d]/80 border border-[#475569]/70 text-[10px] tracking-[0.22em] text-[#94a3b8] uppercase"
                style={{ animation: 'err803Flicker 0.9s ease-in-out infinite' }}
              >
                ERR 803 // FALLBACK PAD ACTIVE // AWAITING GEOMETRY RESOLUTION...
              </div>
            </div>
          )}

          {sector00Boot === 'REBUILD' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
              <div className="px-6 py-3.5 bg-[#06101c]/90 border border-[#38bdf8]/80 shadow-[0_0_32px_rgba(56,189,248,0.35)]">
                <div className="text-xs sm:text-sm font-bold uppercase tracking-[0.26em] text-[#7dd3fc]">
                  GEOMETRY TABLE RESOLVED // MATERIALIZING SECTOR 00
                </div>
              </div>
            </div>
          )}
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

      {isMega && layout.id === 'megastructure-07' && s07HudState && (
        <>
          <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 z-30 font-mono select-none w-[min(92vw,520px)]">
            <div
              className={`w-full px-3 py-1 bg-[#06090f]/90 border flex items-center justify-between text-[9px] uppercase tracking-[0.15em] ${
                s07HudState.status === 'BULKHEAD 07-B UNSEALED'
                  ? 'border-[#38bdf8]/75 text-[#bae6fd]'
                  : 'border-[#7f1d1d]/80 text-[#fca5a5]'
              }`}
            >
              <span>{s07HudState.status}</span>
              <span>
                OUTBOUND HANDSHAKE:{' '}
                <strong
                  className={
                    s07HudState.status === 'BULKHEAD 07-B UNSEALED'
                      ? 'text-[#38bdf8]'
                      : 'text-[#ef4444]'
                  }
                >
                  {s07HudState.handshakePct.toFixed(1)}%
                </strong>
              </span>
            </div>
          </div>
          {s07ErrPopups.map((p) => {
            const sizeCls =
              p.size === 'lg'
                ? 'w-[260px] sm:w-[340px] px-3.5 py-2 text-[10px] sm:text-[12px]'
                : p.size === 'md'
                  ? 'w-[205px] sm:w-[260px] px-2.5 py-1.5 text-[9px] sm:text-[10px]'
                  : 'w-[155px] sm:w-[195px] px-2 py-1 text-[8px] sm:text-[9px]';
            return (
              <div
                key={p.id}
                style={{ left: `${p.leftPct.toFixed(1)}%`, top: `${p.topPct.toFixed(1)}%` }}
                className={`pointer-events-none absolute z-30 font-mono select-none bg-[#230508]/92 border border-[#ef4444]/90 shadow-[0_0_18px_rgba(239,68,68,0.35)] uppercase tracking-[0.14em] ${sizeCls}`}
              >
                <div className="font-bold text-[#fecaca] leading-tight">{p.code}</div>
                {p.size !== 'sm' && (
                  <div className="mt-0.5 text-[0.82em] text-[#f87171]/90 tracking-[0.12em]">
                    {p.detail}
                  </div>
                )}
              </div>
            );
          })}
        </>
      )}

      {isMega && layout.id === 'megastructure-08' && s08Breached && (
        <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 z-30 flex flex-col gap-1 font-mono select-none w-[min(92vw,560px)]">
          <div
            className={`w-full px-3 py-1.5 bg-[#06090f]/92 border flex items-center justify-between gap-2 text-[9px] sm:text-[10px] uppercase tracking-[0.14em] ${
              s08AnchorKilled
                ? 'border-[#38bdf8]/85 text-[#bae6fd]'
                : s08HudState.surveyorActive
                  ? 'border-[#ef4444] text-[#fecaca] shadow-[0_0_18px_rgba(239,68,68,0.35)]'
                  : 'border-[#ef4444]/80 text-[#fecaca]'
            }`}
          >
            <span className="font-bold">
              {s08AnchorKilled
                ? 'LOOPBACK DEAD // ADVANCE NORTH TO BULKHEAD 08-B'
                : s08HudState.surveyorActive
                  ? 'SURVEYOR IN VAULT // BREAK FINAL ANCHOR'
                  : `LOOPBACK CAGE // ANCHORS SEVERED: ${s08HudState.killedCount}/3`}
            </span>
            <div className="flex items-center gap-1.5 text-[9px] font-bold">
              {([
                ['W', s08HudState.killedW],
                ['E', s08HudState.killedE],
                ['S', s08HudState.killedS],
              ] as const).map(([label, done]) => (
                <span
                  key={label}
                  className={`px-1.5 py-0.5 border ${
                    done
                      ? 'border-[#38bdf8] bg-[#082f49]/80 text-[#7dd3fc]'
                      : s08HudState.activeWing === label
                        ? 'border-[#f59e0b] bg-[#451a03]/90 text-[#fde68a] animate-pulse'
                        : 'border-[#7f1d1d] bg-[#2a0608]/80 text-[#fca5a5]'
                  }`}
                >
                  {label}
                </span>
              ))}
            </div>
          </div>
          {s08HudState.activeWing && (
            <div className="w-full px-3 py-1 bg-[#140a04]/92 border border-[#f59e0b]/90 text-[9px] uppercase tracking-[0.14em] text-[#fde68a]">
              <div className="flex items-center justify-between mb-1">
                <span>
                  {s08HudState.overloadPaused
                    ? `RETURN TO ${s08HudState.activeWing === 'W' ? 'WEST' : s08HudState.activeWing === 'E' ? 'EAST' : 'SOUTH'} BAY — OVERLOAD PAUSED`
                    : `OVERLOADING ${s08HudState.activeWing === 'W' ? 'WEST' : s08HudState.activeWing === 'E' ? 'EAST' : 'SOUTH'} ANCHOR — HOLD BAY`}
                </span>
                <span className="font-bold">
                  {s08HudState.overloadPct}% ({s08HudState.overloadRemSec}s)
                </span>
              </div>
              <div className="w-full h-1.5 bg-[#2a1506] overflow-hidden">
                <div
                  className={`h-full transition-all duration-100 ${
                    s08HudState.overloadPaused ? 'bg-[#ef4444]' : 'bg-[#f59e0b]'
                  }`}
                  style={{ width: `${s08HudState.overloadPct}%` }}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {isMega && layout.id === 'megastructure-09' && (
        <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 z-30 font-mono select-none w-[min(92vw,580px)]">
          <div
            className={`w-full px-3 py-1.5 bg-[#05080d]/88 border flex items-center justify-between gap-2 text-[9px] sm:text-[10px] uppercase tracking-[0.14em] ${
              megaStory.megaEnding === 'COMPLIANCE'
                ? 'border-[#38bdf8]/85 text-[#bae6fd]'
                : megaStory.megaEnding === 'SEVERANCE'
                  ? 'border-[#ef4444]/75 text-[#fecaca]'
                  : megaStory.megaEnding === 'THIRD_PATH'
                    ? 'border-[#f59e0b]/85 text-[#fde68a]'
                    : 'border-[#38bdf8]/45 text-[#cbd5e1]'
            }`}
          >
            <span className="font-bold">
              {megaStory.megaEnding === 'COMPLIANCE'
                ? 'COMPLIANCE // BGP/DNS PROPAGATING — BULKHEAD 09-B OPEN'
                : megaStory.megaEnding === 'SEVERANCE'
                  ? 'SEVERANCE // OPTICAL SPIRE DARK — BULKHEAD 09-B RELEASED'
                  : megaStory.megaEnding === 'THIRD_PATH'
                    ? 'HIJACK PROTOCOL // VISOR LEASH ACTIVE — BULKHEAD 09-B OPEN'
                    : s09BreakerTripped
                        ? `BREAKER TRIPPED // DESTROY FIREWALL CORES [${s09RelaysAlive}/4]`
                        : `TCP/443 OPEN // FIREWALL SHIELDS ACTIVE [${s09RelaysAlive}/4]`}
            </span>
            <span className="opacity-85 shrink-0">{s09LocalClock}</span>
          </div>
        </div>
      )}

      {isMega &&
        layout.id === 'megastructure-05' &&
        s05HudState &&
        s05HudState.tone === 'LOCKDOWN' &&
        (s05HudState.destroying || s05HudState.coreHp / Math.max(1, s05HudState.coreMaxHp) <= 0.34) && (
          <div
            className="pointer-events-none absolute inset-0 z-20 select-none"
            style={{
              background:
                'radial-gradient(circle at center, transparent 48%, rgba(220,38,38,0.28) 100%), repeating-linear-gradient(0deg, rgba(239,68,68,0.05) 0px, rgba(239,68,68,0.05) 2px, transparent 2px, transparent 6px)',
              animation: 'err803Flicker 0.85s ease-in-out infinite',
            }}
          >
            <div className="absolute inset-x-0 top-0 h-1 bg-[#ef4444]/80 shadow-[0_0_16px_rgba(239,68,68,0.9)]" />
            <div className="absolute inset-x-0 bottom-0 h-1 bg-[#ef4444]/80 shadow-[0_0_16px_rgba(239,68,68,0.9)]" />
          </div>
        )}

      {isMega && layout.id === 'megastructure-05' && s05HudState && (
        <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-1.5 font-mono select-none w-[min(92vw,540px)]">
          <div
            className={`w-full px-3.5 py-1.5 border text-center text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.16em] shadow-[0_0_20px_rgba(0,0,0,0.85)] ${
              s05HudState.tone === 'BREACH'
                ? 'bg-[#042f2e]/95 border-[#2dd4bf] text-[#99f6e4]'
                : 'bg-[#2a090d]/95 border-[#f87171] text-[#fecaca]'
            }`}
          >
            {s05HudState.banner}
          </div>
          {s05HudState.tone === 'LOCKDOWN' && (
            <div className="w-full px-3 py-1.5 bg-[#060b12]/90 border border-[#334155]">
              <div className="flex items-center justify-between text-[9px] font-bold uppercase tracking-[0.16em] mb-1">
                <span className={s05HudState.destroying ? 'text-[#f87171]' : s05HudState.shielded || s05HudState.invulnerable ? 'text-[#38bdf8]' : 'text-[#e2e8f0]'}>
                  {s05HudState.destroying
                    ? 'SUPRA FIREWALL // CONTAINMENT COLLAPSE'
                    : s05HudState.shielded
                      ? 'SUPRA FIREWALL // HARD SHIELD LOCKED'
                      : s05HudState.invulnerable
                        ? 'SUPRA FIREWALL // ARMOR LOCKED -- INITIALIZING'
                        : 'SUPRA FIREWALL CORE // INTEGRITY'}
                </span>
                <span className="flex items-center gap-2 text-[#94a3b8]">
                  {/* Thirds of the core still standing */}
                  <span className="flex gap-1" aria-hidden="true">
                    {[0, 1 / 3, 2 / 3].map((from) => (
                      <span
                        key={from}
                        className={`w-2 h-2 border ${
                          s05HudState.coreHp / Math.max(1, s05HudState.coreMaxHp) > from
                            ? 'bg-[#f87171] border-[#fecaca]'
                            : 'bg-transparent border-[#475569]'
                        }`}
                      />
                    ))}
                  </span>
                  {Math.round((s05HudState.coreHp / Math.max(1, s05HudState.coreMaxHp)) * 100)}%
                </span>
              </div>
              <div className="relative h-2 w-full bg-[#0f172a] border border-[#1e293b] overflow-hidden">
                <div
                  className={`h-full transition-all duration-150 ${
                    s05HudState.shielded
                      ? 'bg-[#38bdf8]'
                      : s05HudState.coreHp / Math.max(1, s05HudState.coreMaxHp) > 0.66
                        ? 'bg-[#22d3ee]'
                        : s05HudState.coreHp / Math.max(1, s05HudState.coreMaxHp) > 0.33
                          ? 'bg-[#f59e0b]'
                          : 'bg-[#ef4444]'
                  }`}
                  style={{ width: `${Math.max(0, Math.min(100, (s05HudState.coreHp / Math.max(1, s05HudState.coreMaxHp)) * 100))}%` }}
                />
                <div className="absolute top-0 bottom-0 left-[33.3%] w-px bg-black/80" />
                <div className="absolute top-0 bottom-0 left-[66.6%] w-px bg-black/80" />
              </div>
            </div>
          )}
        </div>
      )}
      {stealthMode && (
        <div className="fixed inset-0 z-[9999]">
          <Jobs4BlueStealthOverlay onExit={() => setStealthMode(false)} />
        </div>
      )}
    </div>
  );
}
