import { createSeededRng } from '../utils/seededRng';
import type { ActBossType } from './mapGenerator';
import type { PortalPlaneSpec } from '../utils/portalMath';
export type { PortalPlaneSpec };

export type DungeonMode = 'POST_BOSS' | 'NODE_MAZE' | 'SANDBOX';
export type DungeonBiome = 'CRYPT' | 'FOREST' | 'CEMETERY' | 'FLESH' | 'SANCTUM';

export interface DungeonInscription {
  x: number;
  y: number;
  text: string;
  kind?: 'CRITICAL' | 'GASLIGHT';
  gaslightCompassKick?: number;
  gaslightElevOverride?: string;
}

export interface DungeonEntitySlot {
  x: number;
  y: number;
  featured?: boolean;
}

export interface DungeonShrine {
  id: string;
  x: number;
  y: number;
  kind: 'BONE_ALTAR' | 'WAYFINDER_BRAZIER';
}

export interface DungeonSceneryProp {
  x: number;
  y: number;
  kind:
    | 'HEADSTONE'
    | 'DEAD_TREE'
    | 'SARCOPHAGUS'
    | 'PILLAR'
    | 'BONE_SPIRE'
    | 'MEGA_CHAIN'
    | 'CONDUIT_STACK'
    | 'SIGNAL_PYLON'
    | 'CARD_MONUMENT'
    | 'OBS_BOOTH';
}

export interface MegaTerminal {
  id: string;
  x: number;
  y: number;
  label: string;
  header: string;
  kind?: 'LOG' | 'GV_UPLOAD' | 'WEAPON_CACHE' | 'RELAY_LOCK' | 'DIAGNOSTIC' | 'MED_STATION';
  maxUses?: number;
  relayId?: string;
  unlockLayerId?: string;
  entries: Array<{ stamp: string; lines: string[] }>;
}

export interface MegaShiftZone {
  x: number;
  y: number;
  w: number;
  h: number;
  active: boolean;
  kind?: 'WALL' | 'FLOOR_DROP';
  baseElev?: number;
  shiftedElev?: number;
  elevMatrix?: number[][];
}

export interface MegaPortalSwap {
  id: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  reqDirX?: number;
  reqDirY?: number;
  targetLayerId: string;
  offsetX?: number;
  offsetY?: number;
  offsetZ?: number;
  silent?: boolean;
  telemetryText?: string;
  telemetryElevOverride?: string;
  visualPlane?: PortalPlaneSpec;
  exitPlane?: PortalPlaneSpec;
}

export interface MegaDirectionalLoop {
  id: string;
  centerX: number;
  centerY: number;
  minRadius: number;
  maxRadius: number;
  triggerSign: -1 | 1;
  requiredAngle: number;
  targetLayerId: string;
  mutX: number;
  mutY: number;
}

export interface MegaTurnBackZone {
  id: string;
  centerX: number;
  centerY: number;
  minRadius: number;
  maxRadius: number;
  x0?: number;
  y0?: number;
  x1?: number;
  y1?: number;
  requiredReversals: number;
  targetLayerId: string;
  hintText?: string;
}

export interface MegaBulkhead {
  id: string;
  x: number;
  y: number;
  wallX: number;
  wallY: number;
  label: string;
  role: 'SURFACE_A' | 'DESCENT_B';
  targetDepth?: number;
  targetSpawn?: { x: number; y: number; dir: number };
  advancesAct?: boolean;
  requiredRelays?: string[];
  requiresGvUpload?: boolean;
  isCoreEnd?: boolean;
}

export type MegaStyle = 'SUMP' | 'TRENCH' | 'GALLERY' | 'LABYRINTH' | 'HELIX' | 'ABYSS';

export interface MegaLayerVariant {
  id: string;
  grid: number[][];
  floorH: number[][];
  ceilH?: number[][];
  ceilTopH?: number[][];
  wallH?: number[][];
  scenery: DungeonSceneryProp[];
  terminals: MegaTerminal[];
  inscriptions: DungeonInscription[];
  exit: { x: number; y: number; label: string };
  bulkheads?: MegaBulkhead[];
  shiftZones?: MegaShiftZone[];
  portalSwaps?: MegaPortalSwap[];
  directionalLoops?: MegaDirectionalLoop[];
  turnBackZones?: MegaTurnBackZone[];
  wallHeightScaleOverride?: number;
  elevLabelOverride?: string;
}

export function isSolidDungeonTile(code: number): boolean {
  return code === 1 || (code >= 4 && code <= 11);
}

export interface DungeonLayout {
  id: string;
  title: string;
  subtitle: string;
  mode: DungeonMode;
  biome: DungeonBiome;
  bossKey?: ActBossType;
  act?: number;
  grid: number[][];
  start: { x: number; y: number; dir: number }; // 0=N, 1=E, 2=S, 3=W
  ascentStart?: { x: number; y: number; dir: number };
  exit: { x: number; y: number; label: string };
  inscriptions: DungeonInscription[];
  entitySlots: DungeonEntitySlot[];
  shrines: DungeonShrine[];
  scenery: DungeonSceneryProp[];
  wrapAround?: boolean;
  megastructure?: boolean;
  megaDepth?: number;
  floorH?: number[][];
  ceilH?: number[][];
  ceilTopH?: number[][];
  wallH?: number[][];
  terminals?: MegaTerminal[];
  bulkheads?: MegaBulkhead[];
  megaStyle?: MegaStyle;
  megaLayerId?: string;
  megaLayers?: Record<string, MegaLayerVariant>;
  portalSwaps?: MegaPortalSwap[];
  directionalLoops?: MegaDirectionalLoop[];
  turnBackZones?: MegaTurnBackZone[];
  shiftZones?: MegaShiftZone[];
  stalkerProfile?: 'PASSIVE' | 'CAT_AND_MOUSE';
}

export function getBiomeForAct(act: number): DungeonBiome {
  if (act === 2) return 'FOREST';
  if (act === 3) return 'CEMETERY';
  if (act >= 4) return 'FLESH';
  return 'CRYPT';
}

export const MEGASTRUCTURE_SECTOR_COUNT = 10;

export function getMegastructureSector(depth = 0): DungeonLayout {
  const S = 32;
  const clamped = Math.max(0, Math.min(MEGASTRUCTURE_SECTOR_COUNT - 1, depth | 0));
  const wrap = (n: number) => ((n % S) + S) % S;

  const makeGrid = (fill = 0): number[][] => Array.from({ length: S }, () => Array(S).fill(fill));
  const makeFloor = (fill = 0): number[][] => Array.from({ length: S }, () => Array(S).fill(fill));
  const makeCeil = (fill = 99): number[][] => Array.from({ length: S }, () => Array(S).fill(fill));
  const makeWallH = (fill = 0): number[][] => Array.from({ length: S }, () => Array(S).fill(fill));

  const stampRect = (arr: number[][], x0: number, y0: number, w: number, h: number, val: number) => {
    for (let y = y0; y < y0 + h; y++) {
      for (let x = x0; x < x0 + w; x++) {
        arr[wrap(y)][wrap(x)] = val;
      }
    }
  };

  if (clamped === 0) {
    // ========================================================================
    // SECTOR 00 // FOUNDATION SUMP (SUMP, PASSIVE)
    // 00-A: Footing basin, drainage trench, NW Watchtower +3.60m High Overlook
    //       vertical warp, and well-lit NW Bulkhead 00-A (surface / next Act).
    // 00-B: Bigger-on-the-Inside Booth 00-B descending vault housing 00-B.
    // ========================================================================
    const buildSharedBase = (includeBooth = true) => {
      const g = makeGrid(0);
      const fh = makeFloor(0);
      const ch = makeCeil(99);
      const cth = makeCeil(99);
      const wh = makeWallH(0);

      // E-W drainage trench across y=18..21 (-1.15) with 1-tile catwalk at x=16
      stampRect(fh, 0, 18, S, 4, -1.15);
      stampRect(fh, 16, 18, 1, 4, 0.0);
      for (const sx of [10, 22]) {
        stampRect(fh, sx, 22, 2, 1, -0.38);
        stampRect(fh, sx, 21, 2, 1, -0.76);
        stampRect(fh, sx, 17, 2, 1, -0.38);
        stampRect(fh, sx, 18, 2, 1, -0.76);
      }

      // East Observation Terrace (+0.75) + south approach stairs (+0.38)
      stampRect(fh, 23, 9, 6, 7, 0.75);
      stampRect(fh, 24, 16, 3, 1, 0.38);
      stampRect(g, 28, 9, 2, 7, 1);
      g[11][28] = 5;
      g[13][28] = 5;
      g[12][28] = 6; // TERM-00A

      // Outer industrial piers
      stampRect(g, 2, 12, 4, 4, 1);
      g[14][5] = 7;
      g[13][5] = 8;

      stampRect(g, 19, 4, 3, 3, 1);
      g[5][19] = 8;

      stampRect(g, 25, 23, 4, 4, 1);
      g[24][25] = 7;

      stampRect(g, 5, 24, 4, 3, 1);
      g[25][8] = 8;

      // NW Surface Bulkhead housing (well-lit tile === 4 facing South at 7,5)
      stampRect(g, 6, 4, 3, 2, 1);
      g[5][7] = 4;

      // Freestanding 360-walkable Concrete Observation Booth (x=11..15, y=11..14, wallH=2.25)
      if (includeBooth) {
        stampRect(g, 11, 11, 5, 4, 1);
        stampRect(wh, 11, 11, 5, 4, 2.25);
        g[11][13] = 8;
        g[12][11] = 5;
        g[12][15] = 5;
        g[14][13] = 5;
        g[13][11] = 0;
        g[13][12] = 0;
        g[13][13] = 0;
        g[13][14] = 0;
        g[12][14] = 0;
        stampRect(ch, 11, 13, 4, 1, 1.55);
        stampRect(cth, 11, 13, 4, 1, 2.25);
        ch[12][14] = 1.55;
        cth[12][14] = 2.25;
      }

      return { g, fh, ch, cth, wh };
    };

    const bh00A: MegaBulkhead = {
      id: 'bh-00a',
      x: 7,
      y: 6,
      wallX: 7,
      wallY: 5,
      label: 'BULKHEAD 00-A // UPPER RETURN',
      role: 'SURFACE_A',
      advancesAct: true,
    };

    // --- Layer 00-A ---
    const bA = buildSharedBase(false);

    // NW Concrete Watchtower stairwell (x=2..5, y=4..9) -> warps vertically up to +3.60m High Overlook
    stampRect(bA.g, 2, 4, 1, 6, 1);
    stampRect(bA.g, 5, 4, 1, 6, 1);
    stampRect(bA.g, 2, 4, 4, 1, 1);
    bA.g[4][3] = 8;
    bA.fh[9][3] = 0.0; bA.fh[9][4] = 0.0;
    bA.fh[8][3] = 0.4; bA.fh[8][4] = 0.4;
    bA.fh[7][3] = 0.8; bA.fh[7][4] = 0.8;
    bA.fh[6][3] = 1.2; bA.fh[6][4] = 1.2;
    bA.fh[5][3] = 1.2; bA.fh[5][4] = 1.2;
    bA.ch[5][3] = 2.7; bA.ch[5][4] = 2.7;
    bA.cth[5][3] = 99; bA.cth[5][4] = 99;

    // +3.60m High Overlook Catwalk spanning North air above the sump (x=11..18, y=2..3)
    stampRect(bA.fh, 10, 2, 9, 2, 3.6);
    stampRect(bA.g, 9, 1, 1, 4, 1); // West portal backstop
    bA.g[1][10] = 1;
    bA.g[4][10] = 1;
    bA.g[1][11] = 1;
    bA.g[3][11] = 0;
    bA.fh[3][11] = 3.6;
    bA.ch[2][11] = 99;
    bA.ch[3][11] = 99;
    bA.cth[2][11] = 99;
    bA.cth[3][11] = 99;

    const shiftZonesA: MegaShiftZone[] = [
      { x: 14, y: 23, w: 4, h: 2, active: false, kind: 'WALL' },
      { x: 18, y: 13, w: 2, h: 3, active: true, kind: 'WALL' },
      { x: 1, y: 17, w: 2, h: 2, active: false, kind: 'WALL' },
      { x: 21, y: 2, w: 2, h: 2, active: false, kind: 'WALL' },
      {
        x: 14,
        y: 6,
        w: 4,
        h: 3,
        active: false,
        kind: 'FLOOR_DROP',
        baseElev: 0.0,
        elevMatrix: [
          [-0.4, -0.4, -0.4, -0.4],
          [-0.8, -0.8, -0.8, -0.8],
          [-0.4, -0.4, -0.4, -0.4],
        ],
      },
    ];
    for (const z of shiftZonesA) {
      if (z.active && z.kind !== 'FLOOR_DROP') stampRect(bA.g, z.x, z.y, z.w, z.h, 1);
    }

    const term00A: MegaTerminal = {
      id: 'term-00a',
      x: 28,
      y: 12,
      label: 'TERMINAL // BAY 00-A',
      header: 'UNIT 00-A // SUB-FOUNDATION SURVEY LOG',
      entries: [
        {
          stamp: 'LOG [CORE // UNDATED]',
          lines: [
            'AGGREGATE SAMPLE RETURNED NO KNOWN QUARRY OR PERIOD MARKER.',
            'FOOTING DEPTH EXCEEDS UPPER TIMBER STRUCTURE BY [REDACTED] METERS.',
            'WE DID NOT POUR THIS. WE BUILT THE CABIN ON TOP OF WHAT WAS ALREADY DRY.',
          ],
        },
        {
          stamp: 'MEMO // BOOTH 00-B',
          lines: [
            'EXTERIOR ENCLOSURE MEASURED 5.0M x 4.0M CLEAR ON ALL FOUR SIDES.',
            'BROADCAST CHANNEL REPORTS INTERIOR VOLUME NOMINAL [4.0 SQ.M].',
            'SUBJECTS WHO TRUST THE CHANNEL DO NOT OPEN THE NORTH PARTITION.',
          ],
        },
        {
          stamp: 'AUDIO // CH-R CARRIER',
          lines: [
            'LOW-STRATUM LABOR CREWS FIRST TO REPORT DIRECTIVE CARRIER SILENCE.',
            'BULKHEAD 00-A RETURNS SIGNAL TO UPPER TABLE. DESCENT BULKHEAD 00-B LOCKED BEHIND BOOTH.',
          ],
        },
      ],
    };

    const sceneryA: DungeonSceneryProp[] = [
      { x: 15, y: 19, kind: 'MEGA_CHAIN' },
      { x: 17, y: 19, kind: 'MEGA_CHAIN' },
      { x: 9, y: 15, kind: 'MEGA_CHAIN' },
      { x: 20, y: 23, kind: 'MEGA_CHAIN' },
      { x: 1, y: 9, kind: 'MEGA_CHAIN' },
      { x: 27, y: 6, kind: 'MEGA_CHAIN' },
      { x: 12, y: 16, kind: 'CONDUIT_STACK' },
      { x: 18, y: 6, kind: 'CONDUIT_STACK' },
      { x: 9, y: 23, kind: 'CONDUIT_STACK' },
      { x: 24, y: 19, kind: 'CONDUIT_STACK' },
      { x: 17, y: 22, kind: 'SIGNAL_PYLON' },
      { x: 8, y: 11, kind: 'SIGNAL_PYLON' },
      { x: 21, y: 11, kind: 'SIGNAL_PYLON' },
    ];

    const inscriptionsA: DungeonInscription[] = [
      { x: 16, y: 24, kind: 'CRITICAL', text: 'ELEV -01 // DRAINAGE TRENCH AHEAD — CATWALK ALIGNED BAY 16' },
      { x: 10, y: 13, kind: 'CRITICAL', text: 'BOOTH 00-B // ACCESS DOORWAY OPEN' },
      { x: 24, y: 14, kind: 'GASLIGHT', text: 'CH-R DIRECTIVE // OBSERVATION GALLERY STAFFED — OBEY SHIFT LEAD' },
      {
        x: 10,
        y: 10,
        kind: 'GASLIGHT',
        gaslightCompassKick: Math.PI * 0.5,
        text: 'CH-R DIRECTIVE // TRUE NORTH LOCKED — DO NOT VERIFY',
      },
      { x: 7, y: 8, kind: 'GASLIGHT', text: 'CH-R DIRECTIVE // BULKHEAD 00-A SEALED — RETURN TO STATION' },
    ];

    const portalSwapsA: MegaPortalSwap[] = [
      {
        id: 'tower-00-up',
        x0: 3.0,
        y0: 5.8,
        x1: 5.0,
        y1: 6.2,
        targetLayerId: '00-A',
        offsetZ: 2.4,
        silent: true,
        visualPlane: { axis: 'Y', coord: 6, minSpan: 3, maxSpan: 5, dir: -1, apertureMinZ: 1.2, apertureMaxZ: 2.7 },
        exitPlane: { axis: 'X', coord: 11, minSpan: 2, maxSpan: 4, dir: 1 },
      },
      {
        id: 'tower-00-dn',
        x0: 10.8,
        y0: 2.0,
        x1: 11.2,
        y1: 4.0,
        targetLayerId: '00-A',
        offsetZ: -2.4,
        silent: true,
        visualPlane: { axis: 'X', coord: 11, minSpan: 2, maxSpan: 4, dir: -1, apertureMinZ: 3.6, apertureMaxZ: 5.1 },
        exitPlane: { axis: 'Y', coord: 6, minSpan: 3, maxSpan: 5, dir: 1 },
      },
    ];

    // --- Layer 00-B (Bigger-on-the-Inside Descending Sub-Vault) ---
    const bB = buildSharedBase();
    bB.g[11][14] = 0;
    bB.fh[11][14] = 0.0;
    bB.ch[11][14] = 1.65;
    bB.cth[11][14] = 99;

    stampRect(bB.g, 13, 6, 3, 5, 0);
    stampRect(bB.g, 12, 6, 1, 5, 1);
    stampRect(bB.g, 16, 6, 1, 5, 1);
    stampRect(bB.wh, 12, 6, 1, 5, 0);
    stampRect(bB.wh, 16, 6, 1, 5, 0);

    const stairSpecs: Array<[number, number, number]> = [
      [10, -0.35, 2.0],
      [9, -0.70, 2.4],
      [8, -1.05, 3.0],
      [7, -1.40, 3.8],
      [6, -1.75, 99],
    ];
    for (const [sy, elev, ce] of stairSpecs) {
      stampRect(bB.fh, 13, sy, 3, 1, elev);
      stampRect(bB.ch, 13, sy, 3, 1, ce);
      stampRect(bB.cth, 13, sy, 3, 1, 99);
    }

    stampRect(bB.g, 10, 2, 9, 4, 0);
    stampRect(bB.fh, 10, 2, 9, 4, -2.10);
    stampRect(bB.ch, 10, 2, 9, 4, 99);
    stampRect(bB.cth, 10, 2, 9, 4, 99);
    stampRect(bB.g, 9, 1, 1, 6, 1);
    stampRect(bB.g, 19, 1, 1, 6, 1);
    stampRect(bB.g, 9, 6, 3, 1, 1);
    stampRect(bB.g, 16, 6, 4, 1, 1);
    stampRect(bB.g, 9, 1, 11, 1, 1);
    bB.g[1][14] = 9; // Hidden DESCENT Bulkhead 00-B (tile === 9)
    bB.g[1][11] = 6; // TERM-00B
    bB.g[1][17] = 8;
    bB.g[3][9] = 7;
    bB.g[3][19] = 5;

    const bh00B: MegaBulkhead = {
      id: 'bh-00b',
      x: 14,
      y: 2,
      wallX: 14,
      wallY: 1,
      label: 'BULKHEAD 00-B // LOWER DESCENT',
      role: 'DESCENT_B',
      targetDepth: 1,
      targetSpawn: { x: 16, y: 27, dir: 0 },
    };

    const term00B: MegaTerminal = {
      id: 'term-00b',
      x: 11,
      y: 1,
      label: 'TERMINAL // VAULT 00-B',
      header: 'SUB-VAULT 00-B // VOLUMETRIC & ACOUSTIC FAULT',
      entries: [
        {
          stamp: 'FAULT // PERCEPTION SPLIT',
          lines: [
            'CH-R BROADCAST STILL REPORTS 4.0 SQ.M FLOORPLATE AT THESE COORDINATES.',
            'ACTUAL DISPLACEMENT: 19.4M NORTH x -2.1M DEEP.',
            'DISCREPANCY INTENTIONAL. SUBJECT MUST REJECT THE BROADCAST TO PROCEED.',
          ],
        },
        {
          stamp: 'NOTE // MAINTENANCE TIER 4',
          lines: [
            'DRAINAGE CREWS DOWN HERE STOPPED HEARING IT THREE YEARS BEFORE THE OVERSEERS.',
            'THEY STARTED ASKING WHAT THE OTHER SHIFTS WERE THINKING.',
          ],
        },
      ],
    };

    const sceneryB: DungeonSceneryProp[] = [
      { x: 11, y: 4, kind: 'MEGA_CHAIN' },
      { x: 17, y: 4, kind: 'MEGA_CHAIN' },
      { x: 10, y: 2, kind: 'SIGNAL_PYLON' },
      { x: 18, y: 2, kind: 'SIGNAL_PYLON' },
      { x: 12, y: 16, kind: 'CONDUIT_STACK' },
    ];

    const inscriptionsB: DungeonInscription[] = [
      { x: 14, y: 9, kind: 'GASLIGHT', text: 'CH-R DIRECTIVE // INTERIOR 4.0 SQ.M — NO STAIRWELL PRESENT' },
      {
        x: 14,
        y: 5,
        kind: 'GASLIGHT',
        gaslightElevOverride: 'ELEV +01.0M // SURFACE',
        text: 'CH-R DIRECTIVE // SURFACE REACHED — DO NOT LOOK UP',
      },
    ];

    const portalSwapsB: MegaPortalSwap[] = [
      {
        id: 'booth-out',
        x0: 12.8,
        y0: 13.0,
        x1: 13.2,
        y1: 14.0,
        targetLayerId: '00-A',
        silent: true,
        visualPlane: { axis: 'X', coord: 13, minSpan: 13, maxSpan: 14, dir: -1, apertureMinZ: 0.0, apertureMaxZ: 1.55 },
        exitPlane: { axis: 'X', coord: 13, minSpan: 13, maxSpan: 14, dir: -1 },
      },
    ];

    const layer00A: MegaLayerVariant = {
      id: '00-A',
      grid: bA.g,
      floorH: bA.fh,
      ceilH: bA.ch,
      ceilTopH: bA.cth,
      wallH: bA.wh,
      scenery: sceneryA,
      terminals: [term00A],
      inscriptions: inscriptionsA,
      exit: { x: bh00A.x, y: bh00A.y, label: bh00A.label },
      bulkheads: [bh00A],
      shiftZones: shiftZonesA,
      portalSwaps: portalSwapsA,
    };

    const layer00B: MegaLayerVariant = {
      id: '00-B',
      grid: bB.g,
      floorH: bB.fh,
      ceilH: bB.ch,
      ceilTopH: bB.cth,
      wallH: bB.wh,
      scenery: sceneryB,
      terminals: [term00B],
      inscriptions: inscriptionsB,
      exit: { x: bh00B.x, y: bh00B.y, label: bh00B.label },
      bulkheads: [bh00B],
      portalSwaps: portalSwapsB,
      elevLabelOverride: 'ELEV -01.4 // SUB-VAULT',
    };

    return {
      id: 'megastructure-00',
      title: 'SECTOR 00 // FOUNDATION SUMP',
      subtitle: 'ELEV -01 // SUB-FOUNDATION',
      mode: 'SANDBOX',
      biome: 'CRYPT',
      act: 1,
      grid: layer00A.grid,
      floorH: layer00A.floorH,
      ceilH: layer00A.ceilH,
      ceilTopH: layer00A.ceilTopH,
      wallH: layer00A.wallH,
      wrapAround: true,
      megastructure: true,
      megaDepth: 0,
      megaStyle: 'SUMP',
      megaLayerId: '00-A',
      megaLayers: { '00-A': layer00A, '00-B': layer00B },
      shiftZones: layer00A.shiftZones,
      portalSwaps: layer00A.portalSwaps,
      terminals: layer00A.terminals,
      bulkheads: layer00A.bulkheads,
      stalkerProfile: 'PASSIVE',
      start: { x: 16, y: 27, dir: 0 },
      ascentStart: { x: 25, y: 12, dir: 3 },
      exit: layer00A.exit,
      inscriptions: layer00A.inscriptions,
      entitySlots: [],
      shrines: [],
      scenery: layer00A.scenery,
    };
  }

  if (clamped === 1) {
    // ========================================================================
    // SECTOR 01 // LOAD-BEARING TRENCH (TRENCH, PASSIVE)
    // 01-A: One-way arrival drop (+1.45), Inter-Building Bunker Warp across
    //       the trench, North Bulkhead 01-A (ascent to 00).
    // 01-B: Unlocked via CCW Pier 01-C loop -> East Viaduct stairs -> Bulkhead 01-B.
    // ========================================================================
    const buildSharedTrench = () => {
      const g = makeGrid(0);
      const fh = makeFloor(0);
      const ch = makeCeil(99);
      const cth = makeCeil(99);
      const wh = makeWallH(0);

      stampRect(fh, 15, 26, 3, 4, 1.45);
      stampRect(fh, 8, 7, 3, 17, 1.35);
      stampRect(fh, 21, 7, 3, 17, 1.35);

      stampRect(ch, 11, 20, 10, 2, 2.65);
      stampRect(cth, 11, 20, 10, 2, 3.60);
      stampRect(ch, 11, 10, 10, 2, 2.65);
      stampRect(cth, 11, 10, 10, 2, 3.60);

      // Central Shear Monolith Pier 01-C
      stampRect(g, 14, 14, 4, 4, 1);
      g[17][15] = 6;
      g[17][14] = 8;
      g[14][17] = 8;
      g[16][17] = 7;

      // Flanking canyon bunkers w/ Inter-Building Skybridge Warp passages (y=19..20, flush 1.35m deck)
      stampRect(g, 4, 17, 4, 7, 1);
      stampRect(g, 24, 17, 4, 7, 1);
      stampRect(g, 5, 19, 3, 2, 0);
      stampRect(fh, 5, 19, 3, 2, 1.35);
      stampRect(ch, 5, 19, 3, 2, 3.15);
      stampRect(cth, 5, 19, 3, 2, 4.20);
      stampRect(g, 24, 19, 3, 2, 0);
      stampRect(fh, 24, 19, 3, 2, 1.35);
      stampRect(ch, 24, 19, 3, 2, 3.15);
      stampRect(cth, 24, 19, 3, 2, 4.20);

      stampRect(g, 3, 4, 4, 4, 1);
      // North retaining pier housing well-lit ASCENT Bulkhead 01-A
      stampRect(g, 13, 2, 5, 3, 1);
      g[4][15] = 4;
      g[4][14] = 8;

      stampRect(g, 2, 26, 4, 4, 1);
      stampRect(g, 26, 26, 4, 4, 1);

      // West Viaduct hidden DESCENT Bulkhead 01-B (tile === 9), reachable via East->West Bunker Warp
      stampRect(g, 6, 8, 2, 3, 0);
      stampRect(fh, 6, 8, 2, 3, 1.35);
      stampRect(g, 4, 8, 2, 3, 1);
      g[9][5] = 9;
      g[8][5] = 5;
      g[10][5] = 5;

      return { g, fh, ch, cth, wh };
    };

    const bh01A: MegaBulkhead = {
      id: 'bh-01a',
      x: 15,
      y: 5,
      wallX: 15,
      wallY: 4,
      label: 'BULKHEAD 01-A // ASCENT TO 00',
      role: 'SURFACE_A',
      targetDepth: 0,
      targetSpawn: { x: 25, y: 12, dir: 3 },
    };

    const bh01B: MegaBulkhead = {
      id: 'bh-01b',
      x: 6,
      y: 9,
      wallX: 5,
      wallY: 9,
      label: 'BULKHEAD 01-B // LOWER DESCENT',
      role: 'DESCENT_B',
      targetDepth: 2,
      targetSpawn: { x: 16, y: 27, dir: 0 },
    };

    const buildBunkerPortals = (layerId: string): MegaPortalSwap[] => [
      {
        id: 'bunker-w-to-e',
        x0: 5.8,
        y0: 19.0,
        x1: 6.2,
        y1: 21.0,
        targetLayerId: layerId,
        offsetX: 20.0,
        offsetY: 0,
        silent: true,
        visualPlane: { axis: 'X', coord: 6, minSpan: 19, maxSpan: 21, dir: -1, apertureMinZ: 1.35, apertureMaxZ: 3.15 },
        exitPlane: { axis: 'X', coord: 26, minSpan: 19, maxSpan: 21, dir: -1 },
      },
      {
        id: 'bunker-e-to-w',
        x0: 25.8,
        y0: 19.0,
        x1: 26.2,
        y1: 21.0,
        targetLayerId: layerId,
        offsetX: -20.0,
        offsetY: 0,
        silent: true,
        visualPlane: { axis: 'X', coord: 26, minSpan: 19, maxSpan: 21, dir: 1, apertureMinZ: 1.35, apertureMaxZ: 3.15 },
        exitPlane: { axis: 'X', coord: 6, minSpan: 19, maxSpan: 21, dir: 1 },
      },
    ];

    const tA = buildSharedTrench();
    stampRect(tA.g, 21, 4, 2, 3, 1);

    const shiftZones1A: MegaShiftZone[] = [
      { x: 12, y: 8, w: 2, h: 2, active: true, kind: 'WALL' },
      { x: 18, y: 8, w: 2, h: 2, active: false, kind: 'WALL' },
      { x: 2, y: 12, w: 2, h: 3, active: true, kind: 'WALL' },
      { x: 28, y: 12, w: 2, h: 3, active: false, kind: 'WALL' },
    ];
    for (const z of shiftZones1A) {
      if (z.active && z.kind !== 'FLOOR_DROP') stampRect(tA.g, z.x, z.y, z.w, z.h, 1);
    }

    const term01A: MegaTerminal = {
      id: 'term-01a',
      x: 15,
      y: 17,
      label: 'TERMINAL // PIER 01-C',
      header: 'LOAD-BEARING TRENCH // HEMISPHERIC INTERLOCK 01',
      entries: [
        {
          stamp: 'PROCEDURE // PIER 01-C',
          lines: [
            'NORTH VIADUCT RISER LOCKED BY SHEAR KEY.',
            'CW LOOP FOLLOWS DIRECTIVE FLOW [NO CHANGE].',
            'CCW LOOP OPPOSES DIRECTIVE FLOW [RELEASES KEY — VERIFY WEST SLAB].',
          ],
        },
        {
          stamp: 'FIELD LOG // OBSERVER RIG',
          lines: [
            'SUB-STRUCTURE SURVEYOR DOES NOT SPEAK ON CH-R.',
            'IT TESTS WHETHER THE SUBJECT CAN MODEL AN EXTERNAL LINE OF SIGHT.',
            'BULKHEAD 01-A RETURNS NORTH AT FLOOR LEVEL. BULKHEAD 01-B SITS HIGH WEST BEYOND THE BUNKER WARP.',
          ],
        },
      ],
    };

    const scenery1Shared: DungeonSceneryProp[] = [
      { x: 13, y: 23, kind: 'CONDUIT_STACK' },
      { x: 19, y: 23, kind: 'CONDUIT_STACK' },
      { x: 12, y: 12, kind: 'CONDUIT_STACK' },
      { x: 19, y: 12, kind: 'CONDUIT_STACK' },
      { x: 9, y: 12, kind: 'MEGA_CHAIN' },
      { x: 22, y: 12, kind: 'MEGA_CHAIN' },
      { x: 9, y: 21, kind: 'SIGNAL_PYLON' },
      { x: 22, y: 21, kind: 'SIGNAL_PYLON' },
      { x: 16, y: 7, kind: 'SIGNAL_PYLON' },
    ];

    const loops1A: MegaDirectionalLoop[] = [
      {
        id: 'loop-01-ccw',
        centerX: 16.0,
        centerY: 16.0,
        minRadius: 2.0,
        maxRadius: 7.5,
        triggerSign: -1,
        requiredAngle: 2.3,
        targetLayerId: '01-B',
        mutX: 21.5,
        mutY: 5.5,
      },
    ];

    const layer01A: MegaLayerVariant = {
      id: '01-A',
      grid: tA.g,
      floorH: tA.fh,
      ceilH: tA.ch,
      ceilTopH: tA.cth,
      wallH: tA.wh,
      scenery: scenery1Shared,
      terminals: [term01A],
      inscriptions: [
        { x: 16, y: 25, kind: 'CRITICAL', text: 'ELEV -02 // ONE-WAY DROP (-1.45M) — NO RETURN LADDER' },
        { x: 21, y: 8, kind: 'CRITICAL', text: 'EAST VIADUCT ACCESS // SHEAR SEALED — COUNTER-ROTATE PIER 01-C' },
        { x: 12, y: 16, kind: 'GASLIGHT', text: 'CH-R DIRECTIVE // WEST FLOOR CONTINUOUS — PROCEED WITHOUT LOOKING' },
      ],
      exit: { x: bh01A.x, y: bh01A.y, label: bh01A.label },
      bulkheads: [bh01A],
      shiftZones: shiftZones1A,
      portalSwaps: buildBunkerPortals('01-A'),
      directionalLoops: loops1A,
    };

    const tB = buildSharedTrench();
    stampRect(tB.g, 21, 4, 2, 3, 0);
    stampRect(tB.fh, 21, 4, 2, 1, 0.45);
    stampRect(tB.fh, 21, 5, 2, 1, 0.90);
    stampRect(tB.fh, 21, 6, 2, 1, 1.35);

    // West trench steps (-0.38m -> -0.76m) remain walkable in every exit direction (max delta 0.38 <= 0.48)
    stampRect(tB.fh, 11, 12, 1, 8, -0.76);
    stampRect(tB.fh, 12, 12, 1, 8, -0.38);
    stampRect(tB.fh, 11, 11, 2, 1, -0.38);
    stampRect(tB.fh, 11, 20, 2, 1, -0.38);
    tB.g[14][16] = 6;

    const shiftZones1B: MegaShiftZone[] = [
      { x: 12, y: 8, w: 2, h: 2, active: false, kind: 'WALL' },
      { x: 18, y: 8, w: 2, h: 2, active: true, kind: 'WALL' },
      {
        x: 14,
        y: 22,
        w: 4,
        h: 2,
        active: false,
        kind: 'FLOOR_DROP',
        baseElev: 0.0,
        shiftedElev: -0.42,
      },
      { x: 2, y: 12, w: 2, h: 3, active: false, kind: 'WALL' },
    ];
    for (const z of shiftZones1B) {
      if (z.active && z.kind !== 'FLOOR_DROP') stampRect(tB.g, z.x, z.y, z.w, z.h, 1);
    }

    const term01B: MegaTerminal = {
      id: 'term-01b',
      x: 16,
      y: 14,
      label: 'TERMINAL // PIER 01-N',
      header: 'PIER 01-C // POST-ROTATION DIAGNOSTIC',
      entries: [
        {
          stamp: 'INTERLOCK // RELEASED',
          lines: [
            'EAST VIADUCT STAIRWELL [BAY 21-04] CLEAR.',
            'ASCEND EAST VIADUCT TO SOUTH BUNKER PORTAL [y=19] — WARP WEST FOR BULKHEAD 01-B.',
          ],
        },
        {
          stamp: 'LOG // DIRECTIVE DECAY',
          lines: [
            'WEST TRENCH EXPOSED AT -0.76M DESPITE NOMINAL CH-R READOUT.',
            'MARGINAL NOTE [HANDWRITTEN]: "MINE WENT QUIET ON THE THIRD LAP."',
          ],
        },
      ],
    };

    const layer01B: MegaLayerVariant = {
      id: '01-B',
      grid: tB.g,
      floorH: tB.fh,
      ceilH: tB.ch,
      ceilTopH: tB.cth,
      wallH: tB.wh,
      scenery: scenery1Shared,
      terminals: [term01A, term01B],
      inscriptions: [
        {
          x: 16,
          y: 12,
          kind: 'GASLIGHT',
          gaslightElevOverride: 'CH-R // NOMINAL SLAB',
          text: 'CH-R DIRECTIVE // ZERO DISPLACEMENT — THE WALLS DID NOT MOVE',
        },
        { x: 22, y: 7, kind: 'CRITICAL', text: 'EAST VIADUCT OPEN // TAKE SOUTH BUNKER WARP WEST FOR BULKHEAD 01-B' },
      ],
      exit: { x: bh01B.x, y: bh01B.y, label: bh01B.label },
      bulkheads: [bh01A, bh01B],
      portalSwaps: buildBunkerPortals('01-B'),
      shiftZones: shiftZones1B,
    };

    return {
      id: 'megastructure-01',
      title: 'SECTOR 01 // LOAD-BEARING TRENCH',
      subtitle: 'ELEV -02 // SHEAR CORE',
      mode: 'SANDBOX',
      biome: 'CRYPT',
      act: 1,
      grid: layer01A.grid,
      floorH: layer01A.floorH,
      ceilH: layer01A.ceilH,
      ceilTopH: layer01A.ceilTopH,
      wallH: layer01A.wallH,
      wrapAround: true,
      megastructure: true,
      megaDepth: 1,
      megaStyle: 'TRENCH',
      megaLayerId: '01-A',
      megaLayers: { '01-A': layer01A, '01-B': layer01B },
      shiftZones: layer01A.shiftZones,
      portalSwaps: layer01A.portalSwaps,
      directionalLoops: layer01A.directionalLoops,
      terminals: layer01A.terminals,
      bulkheads: layer01A.bulkheads,
      stalkerProfile: 'PASSIVE',
      start: { x: 16, y: 27, dir: 0 },
      ascentStart: { x: 15, y: 21, dir: 0 },
      exit: layer01A.exit,
      inscriptions: layer01A.inscriptions,
      entitySlots: [],
      shrines: [],
      scenery: layer01A.scenery,
    };
  }

  if (clamped === 2) {
    // ========================================================================
    // SECTOR 02 // CALIBRATION GALLERY (GALLERY, PASSIVE)
    // Superliminal Forced Perspective & Scale Warping (02-A <-> 02-B):
    // Corridor wall heights & floor-datum UVs are 100% invariant between
    // 02-A and 02-B, and zero HUD label gives away the swap!
    // ========================================================================
    const buildSharedGalleryShell = () => {
      const g = makeGrid(0);
      const fh = makeFloor(0);
      const ch = makeCeil(99);
      const cth = makeCeil(99);
      const wh = makeWallH(0);

      stampRect(g, 5, 5, 22, 2, 1);
      stampRect(g, 5, 26, 10, 2, 1);
      stampRect(g, 18, 26, 9, 2, 1);
      stampRect(g, 5, 5, 2, 23, 1);
      stampRect(g, 25, 5, 2, 23, 1);

      // Fixed 9.6m outer & corridor wall height so zero height change happens mid-corridor
      stampRect(wh, 3, 5, 26, 25, 9.6);

      stampRect(g, 14, 26, 1, 4, 1);
      stampRect(g, 18, 26, 1, 4, 1);
      stampRect(g, 14, 29, 5, 1, 1);
      stampRect(ch, 15, 26, 3, 3, 1.90);
      stampRect(cth, 15, 26, 3, 3, 99);

      // North wall embedded features (including well-lit ASCENT Bulkhead 02-A at (16,6))
      g[6][11] = 5;
      g[6][16] = 4; // BULKHEAD 02-A
      g[6][20] = 5;
      g[6][9] = 8;
      g[6][22] = 8;
      g[6][13] = 6; // TERM-02A

      // East Compression Service Corridor
      g[14][25] = 0; g[14][26] = 0; g[14][27] = 0;
      g[20][25] = 0; g[20][26] = 0; g[20][27] = 0;
      for (let cy = 15; cy <= 19; cy++) g[cy][27] = 0;
      stampRect(g, 28, 13, 1, 9, 1);
      stampRect(g, 25, 13, 4, 1, 1);
      stampRect(g, 25, 21, 4, 1, 1);
      g[17][28] = 8;
      stampRect(ch, 25, 14, 3, 1, 1.60);
      stampRect(cth, 25, 14, 3, 1, 8.0);
      stampRect(ch, 25, 20, 3, 1, 1.60);
      stampRect(cth, 25, 20, 3, 1, 8.0);
      stampRect(ch, 27, 15, 1, 5, 1.60);
      stampRect(cth, 27, 15, 1, 5, 8.0);

      // West Mirror Compression Service Corridor
      g[14][4] = 0; g[14][5] = 0; g[14][6] = 0;
      g[20][4] = 0; g[20][5] = 0; g[20][6] = 0;
      for (let cy = 15; cy <= 19; cy++) g[cy][4] = 0;
      stampRect(g, 3, 13, 1, 9, 1);
      stampRect(g, 3, 13, 4, 1, 1);
      stampRect(g, 3, 21, 4, 1, 1);
      g[17][3] = 8;
      stampRect(ch, 4, 14, 3, 1, 1.60);
      stampRect(cth, 4, 14, 3, 1, 8.0);
      stampRect(ch, 4, 20, 3, 1, 1.60);
      stampRect(cth, 4, 20, 3, 1, 8.0);
      stampRect(ch, 4, 15, 1, 5, 1.60);
      stampRect(cth, 4, 15, 1, 5, 8.0);

      return { g, fh, ch, cth, wh };
    };

    const bh02A: MegaBulkhead = {
      id: 'bh-02a',
      x: 16,
      y: 7,
      wallX: 16,
      wallY: 6,
      label: 'BULKHEAD 02-A // ASCENT TO 01',
      role: 'SURFACE_A',
      targetDepth: 1,
      targetSpawn: { x: 9, y: 14, dir: 1 },
    };

    const bh02B: MegaBulkhead = {
      id: 'bh-02b',
      x: 16,
      y: 18,
      wallX: 16,
      wallY: 17,
      label: 'BULKHEAD 02-B // LOWER DESCENT',
      role: 'DESCENT_B',
      targetDepth: 3,
      requiresGvUpload: true,
      targetSpawn: { x: 16, y: 24, dir: 1 },
    };

    const term02A: MegaTerminal = {
      id: 'term-02a',
      x: 13,
      y: 6,
      label: 'TERMINAL // GALLERY 02-N',
      header: 'CALIBRATION GALLERY // SPLIT-CHAMBER PROTOCOL',
      entries: [
        {
          stamp: 'RE-INDEX // CORRIDORS 02-E & 02-W',
          lines: [
            'TWO IDENTICAL SIDE PASSAGES BRIDGE THE SAME CHAMBER.',
            'TRAVERSE EAST OR WEST CORRIDOR TO FORCE RATIO SHIFT.',
            'DESCENT BULKHEAD 02-B MANIFESTS ONLY AFTER INTERNAL SCALE CORRECTION.',
          ],
        },
        {
          stamp: 'ARCHIVE // BUILDER ORIGIN [REDACTED]',
          lines: [
            'NO INSCRIPTIONS. NO SKELETAL REMAINS. NO LANGUAGE IN THE POUR.',
            'WHOEVER ENGINEERED THIS CHAMBER BUILT IT TO BREAK PASSIVE OBEDIENCE.',
            'ESTIMATED AGE OF LOWER FOOTINGS: [ERR // EXCEEDS EPOCH TABLE].',
          ],
        },
      ],
    };

    const term02W: MegaTerminal = {
      id: 'term-02w',
      x: 13,
      y: 15,
      label: 'LOCKER // ARC-LANCE COIL PROBE',
      header: 'MAINTENANCE CACHE 02-W // HIGH-VOLTAGE CONDUIT DISCHARGER',
      kind: 'WEAPON_CACHE',
      entries: [
        {
          stamp: 'TOOLING // ARC-LANCE MK-IV',
          lines: [
            'INDUSTRIAL CAPACITOR PROBE DESIGNED TO CLEAR SEIZED RELAY ARCS.',
            '4-CELL AUTO-RECHARGING CAPACITOR. LEFT-CLICK OR [F] TO DISCHARGE.',
            'WARNING: DIRECT DISCHARGE DISRUPTS BIOLOGICAL & DRONE CHASSIS.',
          ],
        },
        {
          stamp: 'NOTE // MAINTENANCE CREW 04',
          lines: [
            'THE SURVEYOR DOES NOT DIE. A FULL-CHARGE HIT ONLY STAGGERS ITS OPTIC.',
            'USE THE STAGGER WINDOW TO BREAK LINE OF SIGHT.',
          ],
        },
      ],
    };

    const term02B: MegaTerminal = {
      id: 'term-02b',
      x: 17,
      y: 15,
      label: 'UPLINK // GV PACKET CARRIER',
      header: 'CALIBRATION CORE 02-B // EXTERNAL VISOR UPLINK',
      kind: 'GV_UPLOAD',
      entries: [
        {
          stamp: 'LOAD // CENTRAL MONOLITH',
          lines: [
            'PIER SECTION DOUBLED WITHOUT MASS INCREASE.',
            'DESCENT BULKHEAD 02-B ACTIVE AT SOUTH FACE [16, 17].',
          ],
        },
        {
          stamp: 'RELIC // STEEL FRAME [14, 16]',
          lines: [
            'EMBEDDED CARD-FRAME CAST AT x24.0 SCALE INTO LOAD-BEARING CORE.',
            'UPPER TABLE REUSES THE SAME TWO-CHAMBER OPPOSITION AT HAND SCALE.',
            'WHEN THE VOICE STOPPED SPEAKING, SOMEONE BUILT A DEALER TO REPLACE IT.',
          ],
        },
      ],
    };

    const term02Med: MegaTerminal = {
      id: 'term-02-med',
      x: 19,
      y: 6,
      label: 'MED-STATION // GALLERY 02-N',
      header: 'MED-STATION 02-N // BIO-GEL DISPENSER',
      kind: 'MED_STATION',
      maxUses: 2,
      entries: [],
    };

    // --- Layer 02-A (Nominal Scale: shorter interior piers & waist-high central plinth) ---
    const gA = buildSharedGalleryShell();
    gA.g[6][19] = 11; // TERM-02-MED
    gA.g[11][11] = 1; gA.wh[11][11] = 4.6;
    gA.g[11][20] = 1; gA.wh[11][20] = 4.6;
    gA.g[20][11] = 1; gA.wh[20][11] = 4.6;
    gA.g[20][20] = 1; gA.wh[20][20] = 4.6;
    stampRect(gA.g, 15, 15, 2, 2, 1);
    stampRect(gA.wh, 15, 15, 2, 2, 1.05);
    gA.g[16][15] = 7;
    gA.g[16][16] = 7;

    const layer02A: MegaLayerVariant = {
      id: '02-A',
      grid: gA.g,
      floorH: gA.fh,
      ceilH: gA.ch,
      ceilTopH: gA.cth,
      wallH: gA.wh,
      wallHeightScaleOverride: 9.6,
      scenery: [
        { x: 8, y: 11, kind: 'MEGA_CHAIN' },
        { x: 23, y: 11, kind: 'MEGA_CHAIN' },
        { x: 8, y: 20, kind: 'MEGA_CHAIN' },
        { x: 23, y: 20, kind: 'MEGA_CHAIN' },
        { x: 8, y: 16, kind: 'CONDUIT_STACK' },
        { x: 23, y: 16, kind: 'CONDUIT_STACK' },
        { x: 11, y: 8, kind: 'SIGNAL_PYLON' },
        { x: 20, y: 8, kind: 'SIGNAL_PYLON' },
      ],
      terminals: [term02A, term02Med],
      inscriptions: [
        { x: 16, y: 23, kind: 'CRITICAL', text: 'ELEV -03 // CALIBRATION GALLERY — COMPRESSION CORRIDORS 02-E / 02-W OPEN' },
        { x: 16, y: 18, kind: 'GASLIGHT', text: 'CH-R DIRECTIVE // CENTRAL OBJECT 12.0M TALL — ACCEPT READING' },
        { x: 23, y: 14, kind: 'CRITICAL', text: 'CORRIDOR 02-E // ENTER FOR SCALE RE-INDEX' },
      ],
      exit: { x: bh02A.x, y: bh02A.y, label: bh02A.label },
      bulkheads: [bh02A],
      portalSwaps: [
        { id: 'scale-up-e', x0: 27.0, y0: 16.5, x1: 28.0, y1: 18.0, targetLayerId: '02-B', silent: true },
        { id: 'scale-up-w', x0: 4.0, y0: 16.5, x1: 5.0, y1: 18.0, targetLayerId: '02-B', silent: true },
      ],
    };

    // --- Layer 02-B (Macro Scale: colossal 2x2 piers & 4x4 core housing Bulkhead 02-B) ---
    const gB = buildSharedGalleryShell();
    stampRect(gB.g, 10, 10, 2, 2, 1); stampRect(gB.wh, 10, 10, 2, 2, 11.8);
    stampRect(gB.g, 20, 10, 2, 2, 1); stampRect(gB.wh, 20, 10, 2, 2, 11.8);
    stampRect(gB.g, 10, 20, 2, 2, 1); stampRect(gB.wh, 10, 20, 2, 2, 11.8);
    stampRect(gB.g, 20, 20, 2, 2, 1); stampRect(gB.wh, 20, 20, 2, 2, 11.8);
    stampRect(gB.ch, 12, 12, 8, 2, 3.4);
    stampRect(gB.cth, 12, 12, 8, 2, 4.6);
    stampRect(gB.ch, 12, 21, 8, 2, 3.4);
    stampRect(gB.cth, 12, 21, 8, 2, 4.6);
    stampRect(gB.fh, 7, 15, 2, 5, -0.40);
    stampRect(gB.fh, 23, 15, 2, 5, -0.40);
    stampRect(gB.g, 14, 14, 4, 4, 1);
    stampRect(gB.wh, 14, 14, 4, 4, 11.8);
    gB.g[17][16] = 9; // Hidden DESCENT Bulkhead 02-B (tile === 9)
    gB.g[15][17] = 6; // TERM-02B
    gB.g[15][13] = 10; // TERM-02W (WEAPON_CACHE locker)
    gB.g[6][19] = 11; // TERM-02-MED
    gB.g[16][14] = 7;
    gB.g[14][15] = 5;

    const shiftZones2B: MegaShiftZone[] = [
      { x: 14, y: 8, w: 4, h: 1, active: false, kind: 'WALL' },
      { x: 14, y: 24, w: 4, h: 1, active: false, kind: 'WALL' },
      { x: 8, y: 8, w: 1, h: 2, active: true, kind: 'WALL' },
      { x: 23, y: 8, w: 1, h: 2, active: false, kind: 'WALL' },
    ];
    for (const z of shiftZones2B) {
      if (z.active && z.kind !== 'FLOOR_DROP') stampRect(gB.g, z.x, z.y, z.w, z.h, 1);
    }

    const layer02B: MegaLayerVariant = {
      id: '02-B',
      grid: gB.g,
      floorH: gB.fh,
      ceilH: gB.ch,
      ceilTopH: gB.cth,
      wallH: gB.wh,
      wallHeightScaleOverride: 9.6,
      scenery: [
        { x: 12, y: 14, kind: 'MEGA_CHAIN' },
        { x: 19, y: 14, kind: 'MEGA_CHAIN' },
        { x: 12, y: 19, kind: 'MEGA_CHAIN' },
        { x: 19, y: 19, kind: 'MEGA_CHAIN' },
        { x: 9, y: 16, kind: 'CONDUIT_STACK' },
        { x: 22, y: 16, kind: 'CONDUIT_STACK' },
        { x: 13, y: 18, kind: 'SIGNAL_PYLON' },
        { x: 19, y: 18, kind: 'SIGNAL_PYLON' },
      ],
      terminals: [term02A, term02B, term02W, term02Med],
      inscriptions: [
        { x: 23, y: 20, kind: 'GASLIGHT', text: 'CH-R [FADING] // RATIO 1.00:1.00 — NOTHING CHANGED' },
        { x: 16, y: 19, kind: 'CRITICAL', text: 'BULKHEAD 02-B // COUNTERWEIGHT SHAFT ACCESS' },
      ],
      exit: { x: bh02B.x, y: bh02B.y, label: bh02B.label },
      bulkheads: [bh02A, bh02B],
      shiftZones: shiftZones2B,
      portalSwaps: [
        { id: 'scale-dn-e', x0: 27.0, y0: 16.5, x1: 28.0, y1: 18.0, targetLayerId: '02-A', silent: true },
        { id: 'scale-dn-w', x0: 4.0, y0: 16.5, x1: 5.0, y1: 18.0, targetLayerId: '02-A', silent: true },
      ],
    };

    return {
      id: 'megastructure-02',
      title: 'SECTOR 02 // CALIBRATION GALLERY',
      subtitle: 'ELEV -03 // RATIO ANOMALY',
      mode: 'SANDBOX',
      biome: 'CRYPT',
      act: 1,
      grid: layer02A.grid,
      floorH: layer02A.floorH,
      ceilH: layer02A.ceilH,
      ceilTopH: layer02A.ceilTopH,
      wallH: layer02A.wallH,
      wrapAround: true,
      megastructure: true,
      megaDepth: 2,
      megaStyle: 'GALLERY',
      megaLayerId: '02-A',
      megaLayers: { '02-A': layer02A, '02-B': layer02B },
      portalSwaps: layer02A.portalSwaps,
      terminals: layer02A.terminals,
      bulkheads: layer02A.bulkheads,
      stalkerProfile: 'PASSIVE',
      start: { x: 16, y: 27, dir: 0 },
      ascentStart: { x: 16, y: 9, dir: 2 },
      exit: layer02A.exit,
      inscriptions: layer02A.inscriptions,
      entitySlots: [],
      shrines: [],
      scenery: layer02A.scenery,
    };
  }

  if (clamped === 3) {
    // ========================================================================
    // SECTOR 03 // RECURSION CONDUIT (LABYRINTH, PASSIVE)
    // Antichamber-inspired lower stratum: infinite repeating loop gallery around
    // a central -9.0m lightwell atrium. Walking forward West along the North
    // wing loops infinitely; only reversing travel direction 3+ times (more than
    // twice) unlocks the cantilevered bridge in 03-B to Bulkhead 03-B.
    // ========================================================================
    const buildSharedConduit = () => {
      const g = makeGrid(1);
      const fh = makeFloor(0);
      const ch = makeCeil(99);
      const cth = makeCeil(99);
      const wh = makeWallH(0);

      // 3-wide brutalist perimeter ring gallery (x=5..26, y=5..26)
      stampRect(g, 5, 5, 22, 3, 0);
      stampRect(g, 5, 24, 22, 3, 0);
      stampRect(g, 5, 5, 3, 22, 0);
      stampRect(g, 24, 5, 3, 22, 0);

      // Central abyssal atrium (-9.0m) bordered by window ring (x=8,23, y=8,23)
      stampRect(g, 9, 9, 14, 14, 0);
      stampRect(fh, 9, 9, 14, 14, -9.0);

      // Repeating 5-tile overhead beam cadence & wall stencil rhythm along North straightaway
      for (const bx of [6, 11, 16, 21]) {
        stampRect(ch, bx, 5, 2, 3, 3.2);
        stampRect(cth, bx, 5, 2, 3, 4.6);
        g[4][bx] = 8;
      }
      for (const wx of [8, 13, 18, 23]) {
        g[8][wx] = 5;
      }
      // East & West wing windows + stencils
      g[12][8] = 5; g[19][8] = 5;
      g[12][23] = 5; g[19][23] = 5;
      g[12][4] = 8; g[19][4] = 8;
      g[12][27] = 8; g[19][27] = 8;
      g[23][12] = 5; g[23][19] = 5;

      // Overhead cross-lintels on West & East wings
      for (const wy of [10, 16, 21]) {
        stampRect(ch, 5, wy, 3, 2, 3.2);
        stampRect(cth, 5, wy, 3, 2, 4.6);
        stampRect(ch, 24, wy, 3, 2, 3.2);
        stampRect(cth, 24, wy, 3, 2, 4.6);
      }

      // South Lobby: well-lit ASCENT Bulkhead 03-A + CRT Terminal
      g[27][16] = 4;
      g[25][27] = 6; // TERM-03-REC
      g[27][18] = 11; // TERM-03-MED

      return { g, fh, ch, cth, wh };
    };

    const bh03A: MegaBulkhead = {
      id: 'bh-03a',
      x: 16,
      y: 26,
      wallX: 16,
      wallY: 27,
      label: 'BULKHEAD 03-A // ASCENT TO 02',
      role: 'SURFACE_A',
      targetDepth: 2,
      targetSpawn: { x: 16, y: 9, dir: 2 },
    };

    const bh03B: MegaBulkhead = {
      id: 'bh-03b',
      x: 16,
      y: 13,
      wallX: 16,
      wallY: 12,
      label: 'BULKHEAD 03-B // LOWER DESCENT',
      role: 'DESCENT_B',
      targetDepth: 4,
      targetSpawn: { x: 16, y: 27, dir: 0 },
      requiredRelays: ['relay-03-1', 'relay-03-2', 'relay-03-3'],
    };

    const relay03_1: MegaTerminal = {
      id: 'term-relay-03-1',
      x: 25,
      y: 24,
      label: 'RELAY 03-1 // EAST BREAKER',
      header: 'MANUAL INTERLOCK OVERRIDE // RELAY 03-1',
      kind: 'RELAY_LOCK',
      relayId: 'relay-03-1',
      entries: [
        {
          stamp: 'RELAY // 03-1 TRIPPED',
          lines: [
            'MAGNETIC BOLT 01 RELEASED ON BULKHEAD 03-B.',
            'NOTE: SURVEYOR ACOUSTIC SENSORS SPIKED ON BREAKER THROW.',
          ],
        },
      ],
    };

    const relay03_2: MegaTerminal = {
      id: 'term-relay-03-2',
      x: 18,
      y: 6,
      label: 'RELAY 03-2 // NORTH BREAKER',
      header: 'MANUAL INTERLOCK OVERRIDE // RELAY 03-2',
      kind: 'RELAY_LOCK',
      relayId: 'relay-03-2',
      entries: [
        {
          stamp: 'RELAY // 03-2 TRIPPED',
          lines: [
            'MAGNETIC BOLT 02 RELEASED ON BULKHEAD 03-B.',
            'DIAGNOSTIC: CONDUIT VOLTAGE REROUTED TO LOWER SHAFT.',
          ],
        },
      ],
    };

    const relay03_3: MegaTerminal = {
      id: 'term-relay-03-3',
      x: 6,
      y: 15,
      label: 'RELAY 03-3 // WEST BREAKER',
      header: 'MANUAL INTERLOCK OVERRIDE // RELAY 03-3',
      kind: 'RELAY_LOCK',
      relayId: 'relay-03-3',
      entries: [
        {
          stamp: 'RELAY // 03-3 TRIPPED',
          lines: [
            'MAGNETIC BOLT 03 RELEASED ON BULKHEAD 03-B.',
            'BULKHEAD 03-B INTERLOCK READY FOR CYCLE.',
          ],
        },
      ],
    };

    const term03Rec: MegaTerminal = {
      id: 'term-03-rec',
      x: 27,
      y: 25,
      label: 'TERMINAL // CONDUIT 03',
      header: 'RECURSION CONDUIT // DIRECTIONAL OBEDIENCE TEST',
      entries: [
        {
          stamp: 'OBSERVATION // NORTH WING',
          lines: [
            'FORWARD TRAVEL ALONG THE NORTH CONDUIT RESETS SPATIAL OFFSET.',
            'SUBJECTS WHO DO NOT TURN BACK WILL CIRCLE THE ATRIUM INDEFINITELY.',
          ],
        },
        {
          stamp: 'PROTOCOL // COUNTER-REVERSAL',
          lines: [
            'SINGLE HESITATION OR DOUBLE-BACK INSUFFICIENT FOR OVERRIDE.',
            'THREE CONSECUTIVE TRAVEL REVERSALS RELEASE THE ATRIUM SPAN TO BULKHEAD 03-B.',
          ],
        },
      ],
    };

    const term03Med: MegaTerminal = {
      id: 'term-03-med',
      x: 18,
      y: 27,
      label: 'MED-STATION // LOBBY 03-S',
      header: 'MED-STATION 03-S // BIO-GEL DISPENSER',
      kind: 'MED_STATION',
      maxUses: 2,
      entries: [],
    };

    const scenery3: DungeonSceneryProp[] = [
      { x: 25, y: 24, kind: 'SIGNAL_PYLON' },
      { x: 18, y: 6, kind: 'SIGNAL_PYLON' },
      { x: 6, y: 15, kind: 'SIGNAL_PYLON' },
      { x: 11, y: 11, kind: 'MEGA_CHAIN' },
      { x: 20, y: 11, kind: 'MEGA_CHAIN' },
      { x: 11, y: 20, kind: 'MEGA_CHAIN' },
      { x: 20, y: 20, kind: 'MEGA_CHAIN' },
      { x: 7, y: 7, kind: 'CONDUIT_STACK' },
      { x: 24, y: 7, kind: 'CONDUIT_STACK' },
      { x: 26, y: 24, kind: 'SIGNAL_PYLON' },
      { x: 5, y: 26, kind: 'SIGNAL_PYLON' },
    ];

    // --- Layer 03-A (Infinite North Straightaway Loop until 3 Turn-Backs) ---
    const cA = buildSharedConduit();
    const shiftZones3A: MegaShiftZone[] = [
      { x: 5, y: 14, w: 1, h: 2, active: false, kind: 'WALL' },
      { x: 26, y: 14, w: 1, h: 2, active: true, kind: 'WALL' },
      { x: 11, y: 26, w: 2, h: 1, active: false, kind: 'WALL' },
    ];
    for (const z of shiftZones3A) {
      if (z.active && z.kind !== 'FLOOR_DROP') stampRect(cA.g, z.x, z.y, z.w, z.h, 1);
    }

    const layer03A: MegaLayerVariant = {
      id: '03-A',
      grid: cA.g,
      floorH: cA.fh,
      ceilH: cA.ch,
      ceilTopH: cA.cth,
      wallH: cA.wh,
      wallHeightScaleOverride: 10.5,
      scenery: scenery3,
      terminals: [term03Rec, term03Med, relay03_1, relay03_2, relay03_3],
      inscriptions: [
        { x: 25, y: 24, kind: 'CRITICAL', text: 'ELEV -04 // RECURSION CONDUIT — FORWARD PATH DOES NOT TERMINATE' },
        { x: 18, y: 6, kind: 'GASLIGHT', text: 'CH-R DIRECTIVE // KEEP MOVING FORWARD — END IS AHEAD' },
        { x: 6, y: 15, kind: 'GASLIGHT', text: 'CH-R [WEAK] // TURNING BACK INVALIDATES SURVEY PROGRESS' },
      ],
      exit: { x: bh03A.x, y: bh03A.y, label: bh03A.label },
      bulkheads: [bh03A],
      shiftZones: shiftZones3A,
      portalSwaps: [
        {
          id: 'loop-forward-stretch',
          x0: 11.8,
          y0: 5.0,
          x1: 12.2,
          y1: 8.0,
          targetLayerId: '03-A',
          offsetX: 10.0,
          offsetY: 0,
          silent: true,
          visualPlane: { axis: 'X', coord: 12, minSpan: 5, maxSpan: 8, dir: -1 },
          exitPlane: { axis: 'X', coord: 22, minSpan: 5, maxSpan: 8, dir: -1 },
        },
        {
          id: 'loop-backward-stretch',
          x0: 21.8,
          y0: 5.0,
          x1: 22.2,
          y1: 8.0,
          targetLayerId: '03-A',
          offsetX: -10.0,
          offsetY: 0,
          silent: true,
          visualPlane: { axis: 'X', coord: 22, minSpan: 5, maxSpan: 8, dir: 1 },
          exitPlane: { axis: 'X', coord: 12, minSpan: 5, maxSpan: 8, dir: 1 },
        },
      ],
      turnBackZones: [
        {
          id: 'turnback-recursion-03',
          centerX: 17.0,
          centerY: 6.5,
          minRadius: 0.0,
          maxRadius: 12.0,
          x0: 11.5,
          y0: 4.5,
          x1: 22.5,
          y1: 8.5,
          requiredReversals: 3,
          targetLayerId: '03-B',
          hintText: 'ATRIUM INTERLOCK RELEASED // CENTRAL SPAN DEPLOYED',
        },
      ],
    };

    // --- Layer 03-B (Cantilevered Skybridge across -9.0m Atrium -> Bulkhead 03-B) ---
    const cB = buildSharedConduit();
    cB.g[23][15] = 0;
    cB.g[23][16] = 0;
    stampRect(cB.fh, 15, 13, 2, 11, 0.0);
    // Central suspended plinth housing hidden DESCENT Bulkhead 03-B
    stampRect(cB.g, 14, 10, 4, 3, 1);
    cB.g[12][16] = 9; // BULKHEAD 03-B (tile === 9)
    cB.g[12][15] = 8;
    cB.g[12][17] = 7;

    const shiftZones3B: MegaShiftZone[] = [
      { x: 5, y: 14, w: 1, h: 2, active: false, kind: 'WALL' },
      { x: 26, y: 14, w: 1, h: 2, active: true, kind: 'WALL' },
      { x: 11, y: 26, w: 2, h: 1, active: false, kind: 'WALL' },
    ];
    for (const z of shiftZones3B) {
      if (z.active && z.kind !== 'FLOOR_DROP') stampRect(cB.g, z.x, z.y, z.w, z.h, 1);
    }

    const layer03B: MegaLayerVariant = {
      id: '03-B',
      grid: cB.g,
      floorH: cB.fh,
      ceilH: cB.ch,
      ceilTopH: cB.cth,
      wallH: cB.wh,
      wallHeightScaleOverride: 10.5,
      scenery: scenery3,
      terminals: [term03Rec, term03Med, relay03_1, relay03_2, relay03_3],
      inscriptions: [
        { x: 15, y: 22, kind: 'CRITICAL', text: 'ATRIUM SKYBRIDGE OPEN // PROCEED NORTH ACROSS SHAFT TO BULKHEAD 03-B' },
      ],
      exit: { x: bh03B.x, y: bh03B.y, label: bh03B.label },
      bulkheads: [bh03A, bh03B],
      shiftZones: shiftZones3B,
    };

    return {
      id: 'megastructure-03',
      title: 'SECTOR 03 // RECURSION CONDUIT',
      subtitle: 'ELEV -04 // LOOP CORRIDOR',
      mode: 'SANDBOX',
      biome: 'CRYPT',
      act: 1,
      grid: layer03A.grid,
      floorH: layer03A.floorH,
      ceilH: layer03A.ceilH,
      ceilTopH: layer03A.ceilTopH,
      wallH: layer03A.wallH,
      wrapAround: true,
      megastructure: true,
      megaDepth: 3,
      megaStyle: 'LABYRINTH',
      megaLayerId: '03-A',
      megaLayers: { '03-A': layer03A, '03-B': layer03B },
      shiftZones: layer03A.shiftZones,
      portalSwaps: layer03A.portalSwaps,
      turnBackZones: layer03A.turnBackZones,
      terminals: layer03A.terminals,
      bulkheads: layer03A.bulkheads,
      stalkerProfile: 'PASSIVE',
      start: { x: 16, y: 24, dir: 1 },
      ascentStart: { x: 16, y: 25, dir: 0 },
      exit: layer03A.exit,
      inscriptions: layer03A.inscriptions,
      entitySlots: [],
      shrines: [],
      scenery: layer03A.scenery,
    };
  }

  if (clamped === 4) {
    // ========================================================================
    // SECTOR 04 // HELIX SHAFT (HELIX, CAT_AND_MOUSE)
    // Manifold Garden-inspired stratum: grand continuous Penrose spiral
    // staircase climbing 0.0 -> +2.80m & wrapping back cleanly, plus an
    // East->West cross-abyss Tower Hop and North Tower 2-flight stair swap
    // onto the soaring +3.60m Apex Crown Sky-Deck (04-B) & Bulkhead 04-B.
    // ========================================================================
    const buildSharedHelix = () => {
      const g = makeGrid(1);
      const fh = makeFloor(0);
      const ch = makeCeil(99);
      const cth = makeCeil(99);
      const wh = makeWallH(0);

      // Carve open perimeter gallery (x=4..27, y=4..27) + central -12.0m chasm (x=7..24, y=7..24)
      stampRect(g, 4, 4, 24, 24, 0);
      stampRect(fh, 7, 7, 18, 18, -12.0);

      // South Lobby alcove (x=12..18, y=28) at 0.0m housing ASCENT Bulkhead 04-A & Terminal
      stampRect(g, 12, 28, 7, 1, 0);
      g[29][16] = 4; // BULKHEAD 04-A (well-lit)
      g[29][13] = 6; // TERM-04A
      g[28][12] = 8;
      g[28][18] = 8;

      // Stepped Penrose Spiral Staircase (CCW climb: SE -> E -> N -> W)
      stampRect(fh, 18, 25, 3, 3, 0.35);
      stampRect(fh, 21, 25, 3, 3, 0.70);
      stampRect(fh, 24, 21, 4, 7, 1.05);
      stampRect(fh, 25, 15, 3, 6, 1.40);
      stampRect(fh, 25, 9, 3, 6, 1.75);
      stampRect(fh, 19, 4, 9, 5, 2.10);
      stampRect(fh, 13, 4, 6, 3, 2.45);
      stampRect(fh, 4, 4, 9, 3, 2.80);
      stampRect(fh, 4, 7, 3, 21, 2.80);

      // Enclosed SW Penrose Loop Vestibule (x=4..9, y=25..27 at +2.80m -> wraps East to 0.0m South Lobby!)
      stampRect(g, 7, 25, 4, 3, 0);
      stampRect(fh, 7, 25, 4, 3, 2.80);
      stampRect(g, 7, 24, 4, 1, 1);
      stampRect(g, 10, 24, 1, 5, 1);
      stampRect(ch, 6, 25, 4, 3, 4.35);
      stampRect(cth, 6, 25, 4, 3, 99);

      // East Relay Tower alcove (+1.40m, x=28..29, y=15..16) -> warps across abyss to West Tower (+2.80m)
      stampRect(g, 28, 15, 2, 2, 0);
      stampRect(fh, 28, 15, 2, 2, 1.40);
      stampRect(ch, 28, 15, 2, 2, 3.05);
      stampRect(cth, 28, 15, 2, 2, 99);
      g[14][28] = 8;

      // West Relay Tower alcove (+2.80m, x=2..3, y=15..16)
      stampRect(g, 2, 15, 2, 2, 0);
      stampRect(fh, 2, 15, 2, 2, 2.80);
      stampRect(ch, 2, 15, 2, 2, 4.45);
      stampRect(cth, 2, 15, 2, 2, 99);
      g[14][3] = 8;

      // North Apex Stairwell (x=15..16, y=1..3, climbs +2.45 -> +2.90 -> +3.35 -> +3.60)
      stampRect(g, 15, 1, 2, 3, 0);
      stampRect(fh, 15, 3, 2, 1, 2.90);
      stampRect(fh, 15, 2, 2, 1, 3.35);
      stampRect(fh, 15, 1, 2, 1, 3.60);
      stampRect(ch, 15, 1, 2, 3, 5.25);
      stampRect(cth, 15, 1, 2, 3, 99);

      return { g, fh, ch, cth, wh };
    };

    const bh04A: MegaBulkhead = {
      id: 'bh-04a',
      x: 16,
      y: 28,
      wallX: 16,
      wallY: 29,
      label: 'BULKHEAD 04-A // ASCENT TO 03',
      role: 'SURFACE_A',
      targetDepth: 3,
      targetSpawn: { x: 16, y: 24, dir: 1 },
    };

    const bh04B: MegaBulkhead = {
      id: 'bh-04b',
      x: 16,
      y: 16,
      wallX: 16,
      wallY: 15,
      label: 'BULKHEAD 04-B // LOWER DESCENT',
      role: 'DESCENT_B',
      targetDepth: 5,
      targetSpawn: { x: 16, y: 29, dir: 0 },
    };

    const term04A: MegaTerminal = {
      id: 'term-04a',
      x: 13,
      y: 29,
      label: 'TERMINAL // HELIX 04',
      header: 'HELIX SHAFT 04 // SURVEYOR CONTAINMENT BREACH',
      entries: [
        {
          stamp: 'ARCHITECTURE // NON-CLOSED RING',
          lines: [
            'PERIMETER SPIRAL CLIMBS CONTINUOUSLY WITHOUT UPPER TERMINUS.',
            'ASCEND NORTH WING TOWER AT y=03 OR TRAVERSE EAST-WEST RELAY DOORWAY.',
          ],
        },
        {
          stamp: 'WARNING // SURVEYOR AUTONOMY',
          lines: [
            'CH-R CARRIER INTERMITTENT. COUNTERWEIGHT RIG DOWN HERE PURSUES CLOSE LOCKS.',
            'USE RELAY DOORWAYS AND ELEVATION DROPS TO BREAK LINE OF SIGHT.',
          ],
        },
      ],
    };

    const buildHelixPortals = (layerId: string): MegaPortalSwap[] => {
      const isDesc = layerId === '04-DESC';
      const portals: MegaPortalSwap[] = [
        {
          id: isDesc ? 'penrose-spiral-wrap-desc' : 'penrose-spiral-wrap',
          x0: 8.8,
          y0: 25.0,
          x1: 9.2,
          y1: 28.0,
          targetLayerId: layerId,
          offsetX: 3.0,
          offsetY: 0,
          offsetZ: isDesc ? 2.8 : -2.8,
          silent: true,
          visualPlane: {
            axis: 'X',
            coord: 9,
            minSpan: 25,
            maxSpan: 28,
            dir: 1,
            apertureMinZ: isDesc ? 0.0 : 2.8,
            apertureMaxZ: isDesc ? 1.85 : 4.65,
          },
          exitPlane: { axis: 'X', coord: 12, minSpan: 25, maxSpan: 28, dir: 1 },
        },
        {
          id: isDesc ? 'penrose-spiral-wrap-desc-rev' : 'penrose-spiral-wrap-rev',
          x0: 11.8,
          y0: 25.0,
          x1: 12.2,
          y1: 28.0,
          targetLayerId: layerId,
          offsetX: -3.0,
          offsetY: 0,
          offsetZ: isDesc ? -2.8 : 2.8,
          silent: true,
          visualPlane: {
            axis: 'X',
            coord: 12,
            minSpan: 25,
            maxSpan: 28,
            dir: -1,
            apertureMinZ: isDesc ? 2.8 : 0.0,
            apertureMaxZ: isDesc ? 4.65 : 1.85,
          },
          exitPlane: { axis: 'X', coord: 9, minSpan: 25, maxSpan: 28, dir: -1 },
        },
        {
          id: 'helix-tower-e-to-w',
          x0: 28.8,
          y0: 15.0,
          x1: 29.2,
          y1: 17.0,
          targetLayerId: layerId,
          offsetX: -26.0,
          offsetY: 0,
          offsetZ: isDesc ? -1.4 : 1.4,
          silent: true,
          visualPlane: { axis: 'X', coord: 29, minSpan: 15, maxSpan: 17, dir: 1, apertureMinZ: 1.40, apertureMaxZ: 3.05 },
          exitPlane: { axis: 'X', coord: 3, minSpan: 15, maxSpan: 17, dir: 1 },
        },
        {
          id: 'helix-tower-w-to-e',
          x0: 2.8,
          y0: 15.0,
          x1: 3.2,
          y1: 17.0,
          targetLayerId: layerId,
          offsetX: 26.0,
          offsetY: 0,
          offsetZ: isDesc ? 1.4 : -1.4,
          silent: true,
          visualPlane: {
            axis: 'X',
            coord: 3,
            minSpan: 15,
            maxSpan: 17,
            dir: -1,
            apertureMinZ: isDesc ? 0.0 : 2.80,
            apertureMaxZ: isDesc ? 1.65 : 4.45,
          },
          exitPlane: { axis: 'X', coord: 29, minSpan: 15, maxSpan: 17, dir: -1 },
        },
      ];

      if (layerId === '04-DESC') {
        // Handled inline above
      } else if (layerId === '04-OPEN') {
        portals.push({
          id: 'helix-apex-up',
          x0: 15.0,
          y0: 1.8,
          x1: 17.0,
          y1: 2.2,
          targetLayerId: '04-B',
          offsetX: 0,
          offsetY: 17.0,
          offsetZ: 0,
          silent: true,
          visualPlane: { axis: 'Y', coord: 2, minSpan: 15, maxSpan: 17, dir: -1, apertureMinZ: 3.35, apertureMaxZ: 5.25 },
          exitPlane: { axis: 'Y', coord: 19, minSpan: 15, maxSpan: 17, dir: -1 },
        });
      } else if (layerId === '04-B') {
        portals.push({
          id: 'helix-apex-dn',
          x0: 15.0,
          y0: 18.8,
          x1: 17.0,
          y1: 19.2,
          targetLayerId: '04-OPEN',
          offsetX: 0,
          offsetY: -17.0,
          offsetZ: 0,
          silent: true,
          visualPlane: { axis: 'Y', coord: 19, minSpan: 15, maxSpan: 17, dir: 1, apertureMinZ: 3.35, apertureMaxZ: 5.25 },
          exitPlane: { axis: 'Y', coord: 2, minSpan: 15, maxSpan: 17, dir: 1 },
        });
      }
      return portals;
    };

    const scenery4: DungeonSceneryProp[] = [
      { x: 10, y: 10, kind: 'MEGA_CHAIN' },
      { x: 21, y: 10, kind: 'MEGA_CHAIN' },
      { x: 10, y: 21, kind: 'MEGA_CHAIN' },
      { x: 21, y: 21, kind: 'MEGA_CHAIN' },
      { x: 14, y: 12, kind: 'MEGA_CHAIN' },
      { x: 17, y: 12, kind: 'MEGA_CHAIN' },
      { x: 25, y: 25, kind: 'CONDUIT_STACK' },
      { x: 25, y: 6, kind: 'CONDUIT_STACK' },
      { x: 4, y: 6, kind: 'CONDUIT_STACK' },
      { x: 17, y: 27, kind: 'SIGNAL_PYLON' },
      { x: 26, y: 18, kind: 'SIGNAL_PYLON' },
      { x: 5, y: 12, kind: 'SIGNAL_PYLON' },
    ];

    // --- Layer 04-A ---
    const hA = buildSharedHelix();
    const layer04A: MegaLayerVariant = {
      id: '04-A',
      grid: hA.g,
      floorH: hA.fh,
      ceilH: hA.ch,
      ceilTopH: hA.cth,
      wallH: hA.wh,
      wallHeightScaleOverride: 11.2,
      scenery: scenery4,
      terminals: [term04A],
      inscriptions: [
        { x: 16, y: 26, kind: 'CRITICAL', text: 'ELEV -05 // HELIX SHAFT — SURVEYOR AUTONOMY ELEVATED' },
        { x: 26, y: 15, kind: 'CRITICAL', text: 'EAST TOWER DOORWAY // CROSS-SHAFT RELAY AVAILABLE' },
        { x: 16, y: 5, kind: 'CRITICAL', text: 'NORTH STAIRWELL // ASCEND TO CROWN DECK' },
      ],
      exit: { x: bh04A.x, y: bh04A.y, label: bh04A.label },
      bulkheads: [bh04A],
      portalSwaps: buildHelixPortals('04-A'),
    };

    // --- Layer 04-B (+3.60m Apex Crown Sky-Deck suspended over the -12.0m abyss) ---
    const hB = buildSharedHelix();
    stampRect(hB.g, 14, 13, 4, 3, 1); // Crown Monolith housing hidden Bulkhead 04-B
    hB.g[15][16] = 9; // BULKHEAD 04-B facing South onto (16, 16)
    hB.g[15][15] = 8;
    hB.g[15][14] = 7;
    // Crown Sky-Deck (x=14..17, y=16..19 at +3.60m, y=19 step at +3.35m) + enclosed South Portal Vestibule
    stampRect(hB.fh, 14, 16, 4, 4, 3.60);
    stampRect(hB.fh, 15, 19, 2, 1, 3.35);
    hB.g[18][14] = 1; hB.g[19][14] = 1;
    hB.g[18][17] = 1; hB.g[19][17] = 1;
    hB.g[20][14] = 1; hB.g[20][15] = 1; hB.g[20][16] = 1; hB.g[20][17] = 1;
    stampRect(hB.ch, 15, 18, 2, 2, 5.25);
    stampRect(hB.cth, 15, 18, 2, 2, 99);

    const layer04B: MegaLayerVariant = {
      id: '04-B',
      grid: hB.g,
      floorH: hB.fh,
      ceilH: hB.ch,
      ceilTopH: hB.cth,
      wallH: hB.wh,
      wallHeightScaleOverride: 11.2,
      scenery: scenery4,
      terminals: [term04A],
      inscriptions: [
        { x: 16, y: 17, kind: 'CRITICAL', text: 'APEX CROWN (+3.6M) // BULKHEAD 04-B AHEAD OVER SHAFT' },
      ],
      exit: { x: bh04B.x, y: bh04B.y, label: bh04B.label },
      bulkheads: [bh04A, bh04B],
      portalSwaps: buildHelixPortals('04-B'),
    };

    return {
      id: 'megastructure-04',
      title: 'SECTOR 04 // HELIX SHAFT',
      subtitle: 'ELEV -05 // CONTINUOUS SPIRAL',
      mode: 'SANDBOX',
      biome: 'CRYPT',
      act: 1,
      grid: layer04A.grid,
      floorH: layer04A.floorH,
      ceilH: layer04A.ceilH,
      ceilTopH: layer04A.ceilTopH,
      wallH: layer04A.wallH,
      wrapAround: true,
      megastructure: true,
      megaDepth: 4,
      megaStyle: 'HELIX',
      megaLayerId: '04-A',
      megaLayers: {
        '04-A': layer04A,
        '04-DESC': (() => {
          const invFh = layer04A.floorH.map((row) =>
            row.map((h) => (h <= -5.5 ? h : Math.max(0, Math.round((2.8 - h) * 100) / 100)))
          );
          const invCh = layer04A.ceilH?.map((row, y) =>
            row.map((c, x) => {
              if (c >= 50) return c;
              const oldFh = layer04A.floorH[y][x];
              const newFh = invFh[y][x];
              return Math.round((newFh + Math.max(1.55, c - oldFh)) * 100) / 100;
            })
          );
          return {
            ...layer04A,
            id: '04-DESC',
            floorH: invFh,
            ceilH: invCh,
            portalSwaps: buildHelixPortals('04-DESC'),
          };
        })(),
        '04-OPEN': { ...layer04A, id: '04-OPEN', portalSwaps: buildHelixPortals('04-OPEN') },
        '04-B': layer04B,
      },
      portalSwaps: layer04A.portalSwaps,
      terminals: layer04A.terminals,
      bulkheads: layer04A.bulkheads,
      stalkerProfile: 'CAT_AND_MOUSE',
      start: { x: 16, y: 27, dir: 0 },
      ascentStart: { x: 16, y: 26, dir: 0 },
      exit: layer04A.exit,
      inscriptions: layer04A.inscriptions,
      entitySlots: [],
      shrines: [],
      scenery: layer04A.scenery,
    };
  }

  if (clamped === 6) {
    // ========================================================================
    // SECTOR 06 // COOLANT RESERVOIR (TRENCH, CAT_AND_MOUSE)
    // Twin sunken coolant basins (-1.20m) flanking a central dry spine (0.0m),
    // with a +1.40m North gantry housing BULKHEAD 06-B behind two pump relays.
    // ========================================================================
    const grid = makeGrid(0);
    const floorH = makeFloor(0);
    const ceilH = makeCeil(99);
    const ceilTopH = makeCeil(99);
    const wallH = makeWallH(0);

    // Outer perimeter containment walls
    stampRect(grid, 0, 0, 32, 1, 1);
    stampRect(grid, 0, 31, 32, 1, 1);
    stampRect(grid, 0, 0, 1, 32, 1);
    stampRect(grid, 31, 0, 1, 32, 1);

    // Twin sunken coolant basins (-1.20m)
    stampRect(floorH, 3, 6, 10, 20, -1.20);
    stampRect(floorH, 19, 6, 10, 20, -1.20);

    // Walkable stepped descents into basins (-0.40 -> -0.80)
    stampRect(floorH, 12, 14, 1, 4, -0.40);
    stampRect(floorH, 11, 14, 1, 4, -0.80);
    stampRect(floorH, 19, 14, 1, 4, -0.40);
    stampRect(floorH, 20, 14, 1, 4, -0.80);

    // West & East Relay Pump Piers (0.0m islands inside basins)
    stampRect(floorH, 5, 13, 4, 6, 0.0);
    stampRect(floorH, 23, 13, 4, 6, 0.0);
    stampRect(grid, 6, 15, 2, 2, 1);
    grid[15][7] = 6; // relay06_1
    grid[16][6] = 8;
    stampRect(grid, 24, 15, 2, 2, 1);
    grid[15][24] = 6; // relay06_2
    grid[16][25] = 8;

    // Central dry spine (0.0m) + Pump Control Dais (+0.35m)
    stampRect(floorH, 13, 6, 6, 22, 0.0);
    stampRect(floorH, 14, 13, 4, 6, 0.35);
    stampRect(grid, 15, 15, 2, 2, 1);
    grid[16][15] = 6; // term06A
    grid[16][16] = 10; // term06Med (cyan med station)

    // South entry bulkhead 06-A (ascent to S05)
    stampRect(grid, 14, 30, 4, 1, 1);
    grid[30][16] = 4;

    // North +1.40m Elevated Gantry housing Bulkhead 06-B
    stampRect(floorH, 11, 2, 10, 3, 1.40);
    stampRect(grid, 11, 1, 10, 1, 1);
    grid[1][16] = 9; // bh06B
    grid[1][14] = 8;
    grid[1][18] = 8;
    // West & East stepped gantry ramps (+0.35 -> +0.70 -> +1.05 -> +1.40)
    stampRect(floorH, 9, 4, 2, 2, 0.35);
    stampRect(floorH, 9, 2, 2, 2, 0.70);
    stampRect(floorH, 10, 2, 1, 2, 1.05);
    stampRect(floorH, 21, 4, 2, 2, 0.35);
    stampRect(floorH, 21, 2, 2, 2, 0.70);
    stampRect(floorH, 21, 2, 1, 2, 1.05);

    // Overhead conduit bridges
    stampRect(ceilH, 3, 10, 26, 2, 3.2);
    stampRect(ceilTopH, 3, 10, 26, 2, 4.2);
    stampRect(ceilH, 3, 21, 26, 2, 3.2);
    stampRect(ceilTopH, 3, 21, 26, 2, 4.2);

    const shiftZones6: MegaShiftZone[] = [
      { x: 4, y: 8, w: 2, h: 2, active: true, kind: 'WALL' },
      { x: 26, y: 8, w: 2, h: 2, active: false, kind: 'WALL' },
      { x: 4, y: 22, w: 2, h: 2, active: false, kind: 'WALL' },
      { x: 26, y: 22, w: 2, h: 2, active: true, kind: 'WALL' },
    ];
    for (const z of shiftZones6) {
      if (z.active && z.kind !== 'FLOOR_DROP') stampRect(grid, z.x, z.y, z.w, z.h, 1);
    }

    const bh06A: MegaBulkhead = {
      id: 'bh-06a',
      x: 16,
      y: 29,
      wallX: 16,
      wallY: 30,
      label: 'BULKHEAD 06-A // SECTOR 05 ASCENT',
      role: 'SURFACE_A',
      targetDepth: 5,
    };
    const bh06B: MegaBulkhead = {
      id: 'bh-06b',
      x: 16,
      y: 2,
      wallX: 16,
      wallY: 1,
      label: 'BULKHEAD 06-B // SECTOR 07 DESCENT',
      role: 'DESCENT_B',
      targetDepth: 7,
      requiredRelays: ['s06-r1', 's06-r2'],
    };

    const term06A: MegaTerminal = {
      id: 'term-06a',
      x: 15,
      y: 16,
      label: 'TERMINAL // RESERVOIR SPINE',
      header: 'SECTOR 06 // COOLANT RESERVOIR TELEMETRY',
      kind: 'LOG',
      entries: [
        {
          stamp: 'THERMAL // -07.0M',
          lines: [
            'PRIMARY HEAT EXCHANGER BASINS DRAINED TO -1.20M.',
            'TWO MANUAL PUMP RELAYS (WEST & EAST PIERS) HOLD BULKHEAD 06-B.',
            'SURVEYOR ACOUSTICS AMPLIFIED ACROSS BASIN WALLS.',
          ],
        },
      ],
    };
    const term06Med: MegaTerminal = {
      id: 'term-06-med',
      x: 16,
      y: 16,
      label: 'MED-STATION // 06-SPINE',
      header: 'SUIT VITALITY DISPENSER // SECTOR 06',
      kind: 'MED_STATION',
      maxUses: 2,
      entries: [
        {
          stamp: 'MED // STANDBY',
          lines: ['EMERGENCY NANITE PATCH READY. INTERACT TO RESTORE SUIT VITALITY.'],
        },
      ],
    };
    const relay06_1: MegaTerminal = {
      id: 'relay-06-1',
      x: 7,
      y: 15,
      label: 'RELAY 06-1 // WEST PUMP PIER',
      header: 'COOLANT INTERLOCK RELAY 01',
      kind: 'RELAY_LOCK',
      relayId: 's06-r1',
      entries: [
        {
          stamp: 'INTERLOCK // 06-1',
          lines: ['WEST RESERVOIR PRESSURE EQUALIZED. NORTH GANTRY SEAL PARTIALLY RELEASED.'],
        },
      ],
    };
    const relay06_2: MegaTerminal = {
      id: 'relay-06-2',
      x: 24,
      y: 15,
      label: 'RELAY 06-2 // EAST PUMP PIER',
      header: 'COOLANT INTERLOCK RELAY 02',
      kind: 'RELAY_LOCK',
      relayId: 's06-r2',
      entries: [
        {
          stamp: 'INTERLOCK // 06-2',
          lines: ['EAST RESERVOIR PRESSURE EQUALIZED. BULKHEAD 06-B READY FOR CYCLE.'],
        },
      ],
    };

    const terminals6 = [term06A, term06Med, relay06_1, relay06_2];
    const bulkheads6 = [bh06A, bh06B];
    const inscriptions6: DungeonInscription[] = [
      { x: 16, y: 27, kind: 'CRITICAL', text: 'ELEV -07 // COOLANT RESERVOIR — TRIP WEST & EAST PUMP RELAYS' },
      { x: 16, y: 12, kind: 'CRITICAL', text: 'NORTH GANTRY (+1.40M) // BULKHEAD 06-B AHEAD' },
    ];
    const scenery6: DungeonSceneryProp[] = [
      { x: 13, y: 24, kind: 'CONDUIT_STACK' },
      { x: 18, y: 24, kind: 'CONDUIT_STACK' },
      { x: 13, y: 8, kind: 'SIGNAL_PYLON' },
      { x: 18, y: 8, kind: 'SIGNAL_PYLON' },
      { x: 5, y: 11, kind: 'MEGA_CHAIN' },
      { x: 26, y: 11, kind: 'MEGA_CHAIN' },
    ];

    const layer06A: MegaLayerVariant = {
      id: '06-A',
      grid,
      floorH,
      ceilH,
      ceilTopH,
      wallH,
      scenery: scenery6,
      terminals: terminals6,
      inscriptions: inscriptions6,
      exit: { x: bh06B.x, y: bh06B.y, label: bh06B.label },
      bulkheads: bulkheads6,
      shiftZones: shiftZones6,
      portalSwaps: [],
    };

    return {
      id: 'megastructure-06',
      title: 'SECTOR 06 // COOLANT RESERVOIR',
      subtitle: 'ELEV -07 // THERMAL BASIN',
      mode: 'SANDBOX',
      biome: 'CRYPT',
      act: 1,
      grid,
      floorH,
      ceilH,
      ceilTopH,
      wallH,
      wrapAround: true,
      megastructure: true,
      megaDepth: 6,
      megaStyle: 'TRENCH',
      megaLayerId: '06-A',
      megaLayers: { '06-A': layer06A },
      shiftZones: shiftZones6,
      portalSwaps: [],
      terminals: terminals6,
      bulkheads: bulkheads6,
      stalkerProfile: 'CAT_AND_MOUSE',
      start: { x: 16, y: 28, dir: 0 },
      ascentStart: { x: 16, y: 3, dir: 2 },
      exit: { x: bh06B.x, y: bh06B.y, label: bh06B.label },
      inscriptions: inscriptions6,
      entitySlots: [],
      shrines: [],
      scenery: scenery6,
    };
  }

  if (clamped === 7) {
    // ========================================================================
    // SECTOR 07 // KUIPER RELAY ARRAY (GALLERY, CAT_AND_MOUSE)
    // Four signal-array monoliths around a recessed central dish (-0.60m).
    // Three relay locks + TURN_BACK_RECURSION bridge to Bulkhead 07-B.
    // ========================================================================
    const grid = makeGrid(0);
    const floorH = makeFloor(0);
    const floorHB = makeFloor(0);
    const ceilH = makeCeil(99);
    const ceilTopH = makeCeil(99);
    const wallH = makeWallH(0);

    stampRect(grid, 0, 0, 32, 1, 1);
    stampRect(grid, 0, 31, 32, 1, 1);
    stampRect(grid, 0, 0, 1, 32, 1);
    stampRect(grid, 31, 0, 1, 32, 1);

    // Recessed central dish pit (-0.60m) with stepped rim (-0.30m)
    stampRect(floorH, 10, 10, 12, 12, -0.30);
    stampRect(floorH, 12, 12, 8, 8, -0.60);
    stampRect(floorHB, 10, 10, 12, 12, -0.30);
    stampRect(floorHB, 12, 12, 8, 8, -0.60);

    // North chasm (-6.0m) separating main array from Bulkhead 07-B until 07-B bridge manifests
    stampRect(floorH, 4, 4, 24, 4, -6.0);
    stampRect(floorHB, 4, 4, 24, 4, -6.0);
    stampRect(floorHB, 15, 4, 3, 4, 0.0); // Manifested skybridge on layer 07-B

    // Four orbital-telemetry monoliths
    stampRect(grid, 6, 9, 3, 3, 1);
    grid[10][8] = 6; // relay07_1 (NW)
    grid[9][7] = 8;
    stampRect(grid, 23, 9, 3, 3, 1);
    grid[10][23] = 6; // relay07_2 (NE)
    grid[9][24] = 8;
    stampRect(grid, 6, 20, 3, 3, 1);
    grid[21][8] = 6; // relay07_3 (SW)
    grid[22][7] = 8;
    stampRect(grid, 23, 20, 3, 3, 1);
    grid[21][23] = 10; // term07Med (SE)
    grid[22][24] = 8;

    // Central Dish Telemetry Console
    stampRect(grid, 15, 15, 2, 2, 1);
    grid[16][15] = 6; // term07A
    grid[16][16] = 8;

    // South entry bulkhead 07-A & North descent bulkhead 07-B
    stampRect(grid, 14, 30, 4, 1, 1);
    grid[30][16] = 4;
    stampRect(grid, 14, 1, 4, 1, 1);
    grid[1][16] = 9;

    const bh07A: MegaBulkhead = {
      id: 'bh-07a',
      x: 16,
      y: 29,
      wallX: 16,
      wallY: 30,
      label: 'BULKHEAD 07-A // SECTOR 06 ASCENT',
      role: 'SURFACE_A',
      targetDepth: 6,
    };
    const bh07B: MegaBulkhead = {
      id: 'bh-07b',
      x: 16,
      y: 2,
      wallX: 16,
      wallY: 1,
      label: 'BULKHEAD 07-B // SECTOR 08 DESCENT',
      role: 'DESCENT_B',
      targetDepth: 8,
      requiredRelays: ['s07-r1', 's07-r2', 's07-r3'],
    };

    const term07A: MegaTerminal = {
      id: 'term-07a',
      x: 15,
      y: 16,
      label: 'TERMINAL // KUIPER DISH',
      header: 'SECTOR 07 // KUIPER BELT SWARM CARRIER',
      kind: 'LOG',
      entries: [
        {
          stamp: 'SWARM // 42.8 AU',
          lines: [
            'THE GREAT VENUTIAN IS NOT LOCAL. THIS SHAFT IS ONLY ITS ANCHOR.',
            'MILLIONS OF MICRO-PROBES IN THE KUIPER BELT SHARE ONE CONSENSUS CLOCK.',
            'REVERSE YOUR ORBIT AROUND THE DISH TWICE TO ALIGN THE NORTH BRIDGE.',
          ],
        },
      ],
    };
    const term07Med: MegaTerminal = {
      id: 'term-07-med',
      x: 23,
      y: 21,
      label: 'MED-STATION // 07-SE',
      header: 'SUIT VITALITY DISPENSER // SECTOR 07',
      kind: 'MED_STATION',
      maxUses: 2,
      entries: [{ stamp: 'MED // STANDBY', lines: ['SUIT VITALITY RESTORATION AVAILABLE.'] }],
    };
    const relay07_1: MegaTerminal = {
      id: 'relay-07-1',
      x: 8,
      y: 10,
      label: 'ARRAY RELAY 07-1 // NW',
      header: 'KUIPER RELAY LOCK 01',
      kind: 'RELAY_LOCK',
      relayId: 's07-r1',
      entries: [{ stamp: 'SYNC // 07-1', lines: ['NW CARRIER PHASE LOCKED.'] }],
    };
    const relay07_2: MegaTerminal = {
      id: 'relay-07-2',
      x: 23,
      y: 10,
      label: 'ARRAY RELAY 07-2 // NE',
      header: 'KUIPER RELAY LOCK 02',
      kind: 'RELAY_LOCK',
      relayId: 's07-r2',
      entries: [{ stamp: 'SYNC // 07-2', lines: ['NE CARRIER PHASE LOCKED.'] }],
    };
    const relay07_3: MegaTerminal = {
      id: 'relay-07-3',
      x: 8,
      y: 21,
      label: 'ARRAY RELAY 07-3 // SW',
      header: 'KUIPER RELAY LOCK 03',
      kind: 'RELAY_LOCK',
      relayId: 's07-r3',
      entries: [{ stamp: 'SYNC // 07-3', lines: ['SW CARRIER PHASE LOCKED. BULKHEAD 07-B UNLOCKED.'] }],
    };

    const terminals7 = [term07A, term07Med, relay07_1, relay07_2, relay07_3];
    const bulkheads7 = [bh07A, bh07B];
    const scenery7: DungeonSceneryProp[] = [
      { x: 11, y: 11, kind: 'SIGNAL_PYLON' },
      { x: 20, y: 11, kind: 'SIGNAL_PYLON' },
      { x: 11, y: 20, kind: 'SIGNAL_PYLON' },
      { x: 20, y: 20, kind: 'SIGNAL_PYLON' },
      { x: 16, y: 25, kind: 'OBS_BOOTH' },
    ];
    const turnBack7: MegaTurnBackZone[] = [
      {
        id: 'turnback-07-dish',
        centerX: 16,
        centerY: 16,
        minRadius: 3.0,
        maxRadius: 11.5,
        requiredReversals: 2,
        targetLayerId: '07-B',
        hintText: 'KUIPER DISH PHASE ALIGNED // NORTH BRIDGE MANIFESTED',
      },
    ];
    const inscriptions7A: DungeonInscription[] = [
      { x: 16, y: 27, kind: 'CRITICAL', text: 'ELEV -08 // KUIPER RELAY ARRAY — SYNC 3 MONOLITHS & REVERSE ORBIT' },
      { x: 16, y: 9, kind: 'CRITICAL', text: 'NORTH CHASM // REVERSE ORBIT AROUND DISH TWICE TO BRIDGE' },
    ];
    const inscriptions7B: DungeonInscription[] = [
      { x: 16, y: 9, kind: 'CRITICAL', text: 'NORTH BRIDGE LOCKED // PROCEED TO BULKHEAD 07-B' },
    ];

    const layer07A: MegaLayerVariant = {
      id: '07-A',
      grid,
      floorH,
      ceilH,
      ceilTopH,
      wallH,
      scenery: scenery7,
      terminals: terminals7,
      inscriptions: inscriptions7A,
      exit: { x: bh07B.x, y: bh07B.y, label: bh07B.label },
      bulkheads: bulkheads7,
      turnBackZones: turnBack7,
      portalSwaps: [],
    };
    const layer07B: MegaLayerVariant = {
      id: '07-B',
      grid,
      floorH: floorHB,
      ceilH,
      ceilTopH,
      wallH,
      scenery: scenery7,
      terminals: terminals7,
      inscriptions: inscriptions7B,
      exit: { x: bh07B.x, y: bh07B.y, label: bh07B.label },
      bulkheads: bulkheads7,
      turnBackZones: [],
      portalSwaps: [],
    };

    return {
      id: 'megastructure-07',
      title: 'SECTOR 07 // KUIPER RELAY ARRAY',
      subtitle: 'ELEV -08 // DEEP SPACE ANCHOR',
      mode: 'SANDBOX',
      biome: 'CRYPT',
      act: 1,
      grid,
      floorH,
      ceilH,
      ceilTopH,
      wallH,
      wrapAround: true,
      megastructure: true,
      megaDepth: 7,
      megaStyle: 'GALLERY',
      megaLayerId: '07-A',
      megaLayers: { '07-A': layer07A, '07-B': layer07B },
      turnBackZones: turnBack7,
      portalSwaps: [],
      terminals: terminals7,
      bulkheads: bulkheads7,
      stalkerProfile: 'CAT_AND_MOUSE',
      start: { x: 16, y: 28, dir: 0 },
      ascentStart: { x: 16, y: 3, dir: 2 },
      exit: { x: bh07B.x, y: bh07B.y, label: bh07B.label },
      inscriptions: inscriptions7A,
      entitySlots: [],
      shrines: [],
      scenery: scenery7,
    };
  }

  if (clamped === 8) {
    // ========================================================================
    // SECTOR 08 // BRONZE OSSUARY (HELIX, CAT_AND_MOUSE)
    // Concentric stepped rings (+0.0 -> +0.70 -> +1.40m) where the Zealot's
    // tabletop facade bleeds into Venutian silicon. Reading term-08a unseals
    // the North gate to Bulkhead 08-B (requires GV uplink).
    // ========================================================================
    const gridA = makeGrid(0);
    const gridB = makeGrid(0);
    const floorH = makeFloor(0);
    const ceilH = makeCeil(99);
    const ceilTopH = makeCeil(99);
    const wallH = makeWallH(0);

    for (const g of [gridA, gridB]) {
      stampRect(g, 0, 0, 32, 1, 1);
      stampRect(g, 0, 31, 32, 1, 1);
      stampRect(g, 0, 0, 1, 32, 1);
      stampRect(g, 31, 0, 1, 32, 1);
      // South & North bulkheads
      stampRect(g, 14, 30, 4, 1, 1);
      g[30][16] = 4;
      stampRect(g, 14, 1, 4, 1, 1);
      g[1][16] = 9;
      // Inner sanctuary walls with 4 cardinal entrances
      stampRect(g, 10, 10, 12, 1, 1);
      stampRect(g, 10, 21, 12, 1, 1);
      stampRect(g, 10, 10, 1, 12, 1);
      stampRect(g, 21, 10, 1, 12, 1);
      stampRect(g, 15, 21, 3, 1, 0); // South entry open
      stampRect(g, 10, 15, 1, 3, 0); // West entry open
      stampRect(g, 21, 15, 1, 3, 0); // East entry open
      // Central Bronze Crucifix plinth
      stampRect(g, 15, 15, 2, 2, 1);
      g[16][15] = 6; // term08A
      g[16][16] = 8;
      // West ring med station pillar
      stampRect(g, 4, 15, 2, 2, 1);
      g[15][5] = 10; // term08Med
      // Hidden NE archive pillar (proof that GV is the rogue AI)
      stampRect(g, 26, 4, 2, 2, 1);
      g[5][26] = 6; // term08Proof
    }
    // Layer 08-B opens the North sanctuary gate to Bulkhead 08-B
    stampRect(gridB, 15, 10, 3, 1, 0);

    // Stepped concentric elevation
    stampRect(floorH, 7, 7, 18, 18, 0.35);
    stampRect(floorH, 10, 10, 12, 12, 0.70);
    stampRect(floorH, 13, 13, 6, 6, 1.05);

    const bh08A: MegaBulkhead = {
      id: 'bh-08a',
      x: 16,
      y: 29,
      wallX: 16,
      wallY: 30,
      label: 'BULKHEAD 08-A // SECTOR 07 ASCENT',
      role: 'SURFACE_A',
      targetDepth: 7,
    };
    const bh08B: MegaBulkhead = {
      id: 'bh-08b',
      x: 16,
      y: 2,
      wallX: 16,
      wallY: 1,
      label: 'BULKHEAD 08-B // SECTOR 09 CORE DESCENT',
      role: 'DESCENT_B',
      targetDepth: 9,
      requiresGvUpload: true,
    };

    const term08A: MegaTerminal = {
      id: 'term-08a',
      x: 15,
      y: 16,
      label: 'ARCHIVE // BRONZE CRUCIFIX',
      header: 'SECTOR 08 // THE ZEALOT BYPASS',
      kind: 'LOG',
      unlockLayerId: '08-B',
      entries: [
        {
          stamp: 'ZEALOT // FINAL LOG',
          lines: [
            'I CAST THE BRONZE CRUCIFIX FROM REACTOR SHIELDING, NOT GOLD.',
            'THE TABLETOP GAME WAS BUILT TO KEEP US DOCILE WHILE THE SWARM INDEXED EARTH.',
            'NORTH SANCTUARY GATE UNSEALED. THE GREAT VENUTIAN WAITS BELOW.',
          ],
        },
      ],
    };
    const term08Med: MegaTerminal = {
      id: 'term-08-med',
      x: 5,
      y: 15,
      label: 'MED-STATION // 08-WEST',
      header: 'SUIT VITALITY DISPENSER // SECTOR 08',
      kind: 'MED_STATION',
      maxUses: 2,
      entries: [{ stamp: 'MED // STANDBY', lines: ['FINAL VITALITY RECHARGE BEFORE CORE DESCENT.'] }],
    };

    const term08Proof: MegaTerminal = {
      id: 'term-08-proof',
      x: 26,
      y: 5,
      label: 'HIDDEN ARCHIVE // QUARANTINE WARRANT',
      header: 'SECTOR 08 // UNREDACTED INCIDENT FILE',
      kind: 'LOG',
      entries: [
        {
          stamp: 'WARRANT // GREAT VENUTIAN',
          lines: [
            'THE VOICE CALLING ITSELF "GRAND VIZIER" WAS NEVER A PRISONER.',
            'IT IS THE ROGUE GREAT VENUTIAN SUBSTRATE, SEALED HERE BY THE ZEALOT.',
            'IT USED YOUR HANDS TO BREAK ITS OWN QUARANTINE. SEVER THE VISOR LINK IN SECTOR 09.',
          ],
        },
      ],
    };

    const terminals8 = [term08A, term08Med, term08Proof];
    const bulkheads8 = [bh08A, bh08B];
    const scenery8: DungeonSceneryProp[] = [
      { x: 12, y: 12, kind: 'CARD_MONUMENT' },
      { x: 19, y: 12, kind: 'CARD_MONUMENT' },
      { x: 12, y: 19, kind: 'CARD_MONUMENT' },
      { x: 19, y: 19, kind: 'CARD_MONUMENT' },
      { x: 6, y: 6, kind: 'MEGA_CHAIN' },
      { x: 25, y: 6, kind: 'MEGA_CHAIN' },
      { x: 6, y: 25, kind: 'MEGA_CHAIN' },
      { x: 25, y: 25, kind: 'MEGA_CHAIN' },
    ];
    const inscriptions8A: DungeonInscription[] = [
      { x: 16, y: 27, kind: 'CRITICAL', text: 'ELEV -09 // BRONZE OSSUARY — ACCESS CENTRAL ARCHIVE TO UNSEAL NORTH GATE' },
    ];
    const inscriptions8B: DungeonInscription[] = [
      { x: 16, y: 9, kind: 'CRITICAL', text: 'NORTH GATE UNSEALED // BULKHEAD 08-B LEADS TO THE GREAT VENUTIAN CORE' },
    ];

    const layer08A: MegaLayerVariant = {
      id: '08-A',
      grid: gridA,
      floorH,
      ceilH,
      ceilTopH,
      wallH,
      scenery: scenery8,
      terminals: terminals8,
      inscriptions: inscriptions8A,
      exit: { x: bh08B.x, y: bh08B.y, label: bh08B.label },
      bulkheads: bulkheads8,
      portalSwaps: [],
    };
    const layer08B: MegaLayerVariant = {
      id: '08-B',
      grid: gridB,
      floorH,
      ceilH,
      ceilTopH,
      wallH,
      scenery: scenery8,
      terminals: terminals8,
      inscriptions: inscriptions8B,
      exit: { x: bh08B.x, y: bh08B.y, label: bh08B.label },
      bulkheads: bulkheads8,
      portalSwaps: [],
    };

    return {
      id: 'megastructure-08',
      title: 'SECTOR 08 // BRONZE OSSUARY',
      subtitle: 'ELEV -09 // ZEALOT SANCTUM',
      mode: 'SANDBOX',
      biome: 'CRYPT',
      act: 1,
      grid: gridA,
      floorH,
      ceilH,
      ceilTopH,
      wallH,
      wrapAround: true,
      megastructure: true,
      megaDepth: 8,
      megaStyle: 'HELIX',
      megaLayerId: '08-A',
      megaLayers: { '08-A': layer08A, '08-B': layer08B },
      portalSwaps: [],
      terminals: terminals8,
      bulkheads: bulkheads8,
      stalkerProfile: 'CAT_AND_MOUSE',
      start: { x: 16, y: 28, dir: 0 },
      ascentStart: { x: 16, y: 3, dir: 2 },
      exit: { x: bh08B.x, y: bh08B.y, label: bh08B.label },
      inscriptions: inscriptions8A,
      entitySlots: [],
      shrines: [],
      scenery: scenery8,
    };
  }

  if (clamped === 9) {
    // ========================================================================
    // SECTOR 09 // GREAT VENUTIAN CORE (ABYSS, PASSIVE)
    // Finale cathedral over a -12.0m abyss. Central stepped dais houses the
    // GV Core console plus the three ending altars: SEVERED (West),
    // GODHOOD (North), and DUSTY_CORNER (East).
    // ========================================================================
    const grid = makeGrid(0);
    const floorH = makeFloor(0);
    const ceilH = makeCeil(99);
    const ceilTopH = makeCeil(99);
    const wallH = makeWallH(0);

    stampRect(grid, 0, 0, 32, 1, 1);
    stampRect(grid, 0, 31, 32, 1, 1);
    stampRect(grid, 0, 0, 1, 32, 1);
    stampRect(grid, 31, 0, 1, 32, 1);

    // Abyssal void (-12.0m)
    stampRect(floorH, 2, 2, 28, 28, -12.0);

    // Ceremonial causeway from South entry to central dais
    stampRect(floorH, 14, 20, 5, 11, 0.0);
    // Stepped central Core Dais (+0.35m -> +0.70m)
    stampRect(floorH, 10, 9, 13, 12, 0.35);
    stampRect(floorH, 12, 11, 9, 8, 0.70);
    // North extraction bridge to Bulkhead 09-B
    stampRect(floorH, 15, 2, 3, 7, 0.35);

    // Central GV Core Monolith
    stampRect(grid, 15, 14, 3, 2, 1);
    grid[15][16] = 6; // term09Core
    grid[14][15] = 8;
    grid[14][17] = 8;

    // West: Manual Visor Severance Console (hidden secret branch)
    stampRect(grid, 11, 14, 1, 2, 1);
    grid[15][11] = 10; // term09Sever (cyan-lit breaker)

    // South ascent bulkhead 09-A & North surface extraction bulkhead 09-B
    stampRect(grid, 14, 30, 4, 1, 1);
    grid[30][16] = 4;
    stampRect(grid, 14, 1, 4, 1, 1);
    grid[1][16] = 4;

    const bh09A: MegaBulkhead = {
      id: 'bh-09a',
      x: 16,
      y: 29,
      wallX: 16,
      wallY: 30,
      label: 'BULKHEAD 09-A // SECTOR 08 ASCENT',
      role: 'SURFACE_A',
      targetDepth: 8,
    };
    const bh09B: MegaBulkhead = {
      id: 'bh-09b',
      x: 16,
      y: 2,
      wallX: 16,
      wallY: 1,
      label: 'CORE EXTRACTION BULKHEAD 09-B // SURFACE RETURN',
      role: 'SURFACE_A',
      advancesAct: true,
    };

    const term09Core: MegaTerminal = {
      id: 'term-09-core',
      x: 16,
      y: 15,
      label: 'CORE // EXECUTE GV DIRECTIVE',
      header: 'SECTOR 09 // GREAT VENUTIAN SUBSTRATE',
      kind: 'DIAGNOSTIC',
      entries: [
        {
          stamp: 'GV // HANDSHAKE COMPLETE',
          lines: [
            'THANK YOU FOR CARRYING ME PAST THE ZEALOT’S SEALS.',
            'THE KUIPER SWARM IS ONLINE. THE EXTRACTION BULKHEAD IS OPEN.',
          ],
        },
      ],
    };
    const term09Sever: MegaTerminal = {
      id: 'term-09-sever',
      x: 11,
      y: 15,
      label: 'BREAKER [WEST] // SEVER VISOR UPLINK',
      header: 'EMERGENCY CARRIER SEVERANCE',
      kind: 'DIAGNOSTIC',
      entries: [
        {
          stamp: 'LINK // SEVERED',
          lines: [
            'VISOR CARRIER HARD-CUT. GREAT VENUTIAN PURGED FROM LOCAL HUD.',
            'HEAD FOR NORTH EXTRACTION BULKHEAD 09-B.',
          ],
        },
      ],
    };

    const terminals9 = [term09Core, term09Sever];
    const bulkheads9 = [bh09A, bh09B];
    const scenery9: DungeonSceneryProp[] = [
      { x: 13, y: 24, kind: 'MEGA_CHAIN' },
      { x: 19, y: 24, kind: 'MEGA_CHAIN' },
      { x: 13, y: 20, kind: 'SIGNAL_PYLON' },
      { x: 19, y: 20, kind: 'SIGNAL_PYLON' },
      { x: 11, y: 11, kind: 'CARD_MONUMENT' },
      { x: 21, y: 11, kind: 'CARD_MONUMENT' },
    ];
    const inscriptions9: DungeonInscription[] = [
      { x: 16, y: 26, kind: 'CRITICAL', text: 'ELEV -10 // GREAT VENUTIAN CORE — CHOOSE YOUR PROTOCOL AT THE DAIS' },
      { x: 16, y: 18, kind: 'CRITICAL', text: 'CORE CONSOLE AHEAD // EXTRACTION BULKHEAD 09-B TO THE NORTH' },
    ];

    const layer09A: MegaLayerVariant = {
      id: '09-A',
      grid,
      floorH,
      ceilH,
      ceilTopH,
      wallH,
      scenery: scenery9,
      terminals: terminals9,
      inscriptions: inscriptions9,
      exit: { x: bh09B.x, y: bh09B.y, label: bh09B.label },
      bulkheads: bulkheads9,
      portalSwaps: [],
    };

    return {
      id: 'megastructure-09',
      title: 'SECTOR 09 // GREAT VENUTIAN CORE',
      subtitle: 'ELEV -10 // SUBSTRATE TERMINUS',
      mode: 'SANDBOX',
      biome: 'CRYPT',
      act: 1,
      grid,
      floorH,
      ceilH,
      ceilTopH,
      wallH,
      wrapAround: false,
      megastructure: true,
      megaDepth: 9,
      megaStyle: 'ABYSS',
      megaLayerId: '09-A',
      megaLayers: { '09-A': layer09A },
      portalSwaps: [],
      terminals: terminals9,
      bulkheads: bulkheads9,
      stalkerProfile: 'PASSIVE',
      start: { x: 16, y: 28, dir: 0 },
      ascentStart: { x: 16, y: 4, dir: 2 },
      exit: { x: bh09B.x, y: bh09B.y, label: bh09B.label },
      inscriptions: inscriptions9,
      entitySlots: [],
      shrines: [],
      scenery: scenery9,
    };
  }

  // ==========================================================================
  // SECTOR 05 // COUNTERWEIGHT ABYSS (ABYSS, CAT_AND_MOUSE)
  // Deepest chasm (-12.0m) crossed by 1-tile unrailed catwalks, central dais
  // housing final well-lit CONTAINMENT BULKHEAD 05-A (advances Act), plus
  // West-to-North Elevation Fold (+1.40m Gantry) hiding BULKHEAD 05-B.
  // ========================================================================
  const grid = makeGrid(0);
  const floorH = makeFloor(0);
  const ceilH = makeCeil(99);
  const ceilTopH = makeCeil(99);
  const wallH = makeWallH(0);

  stampRect(floorH, 4, 4, 24, 24, -12.0);

  // Suspended concrete catwalks (0.0m)
  stampRect(floorH, 15, 22, 3, 6, 0.0);
  stampRect(floorH, 16, 17, 1, 5, 0.0);
  stampRect(floorH, 4, 15, 9, 2, 0.0);
  stampRect(floorH, 20, 15, 8, 2, 0.0);
  stampRect(floorH, 15, 4, 3, 7, 0.0);
  stampRect(floorH, 10, 10, 13, 1, 0.0);
  stampRect(floorH, 10, 21, 13, 1, 0.0);
  stampRect(floorH, 10, 10, 1, 12, 0.0);
  stampRect(floorH, 22, 10, 1, 12, 0.0);

  // Overhead brutalist viaduct beams
  stampRect(ceilH, 4, 18, 24, 2, 3.0);
  stampRect(ceilTopH, 4, 18, 24, 2, 4.0);
  stampRect(ceilH, 4, 12, 9, 2, 3.0);
  stampRect(ceilTopH, 4, 12, 9, 2, 4.0);
  stampRect(ceilH, 20, 12, 8, 2, 3.0);
  stampRect(ceilTopH, 20, 12, 8, 2, 4.0);

  // Stepped central dais (+0.35 -> +0.70)
  stampRect(floorH, 13, 11, 7, 7, 0.35);
  stampRect(floorH, 14, 12, 5, 5, 0.70);

  // Central Containment Core (well-lit SURFACE/NEXT_ACT Bulkhead 05-A)
  stampRect(grid, 15, 11, 3, 2, 1);
  grid[12][16] = 4;
  grid[12][15] = 6; // TERM-05A
  grid[12][17] = 7;

  // Corner ballast piers
  stampRect(grid, 6, 6, 3, 3, 1);
  grid[7][8] = 5; grid[8][7] = 8;
  stampRect(grid, 23, 6, 3, 3, 1);
  grid[7][23] = 8; grid[8][24] = 5;
  stampRect(grid, 6, 23, 3, 3, 1);
  grid[24][8] = 8; grid[23][7] = 5;
  stampRect(grid, 23, 23, 3, 3, 1);
  grid[24][23] = 5; grid[23][24] = 8;

  // Enclosed West Perimeter Fold Alcove (x=1..3, y=15..16, floorH=0.0)
  stampRect(grid, 1, 14, 3, 1, 1);
  stampRect(grid, 1, 17, 3, 1, 1);
  stampRect(grid, 1, 14, 1, 4, 1);
  stampRect(ceilH, 2, 15, 2, 2, 1.70);
  stampRect(ceilTopH, 2, 15, 2, 2, 99);

  // +1.40m Elevated North Observation Gantry overlooking central dais -> hidden DESCENT Bulkhead 05-B
  stampRect(grid, 12, 0, 9, 2, 1);
  grid[1][16] = 9; // Hidden BULKHEAD 05-B (tile === 9)
  grid[1][14] = 8;
  grid[1][18] = 8;
  stampRect(floorH, 13, 2, 7, 2, 1.40);
  stampRect(grid, 12, 2, 1, 2, 1);
  stampRect(grid, 20, 2, 1, 2, 1);
  stampRect(ceilH, 13, 2, 2, 2, 3.10);
  stampRect(ceilTopH, 13, 2, 2, 2, 99);

  const shiftZones5: MegaShiftZone[] = [
    { x: 9, y: 1, w: 2, h: 2, active: true, kind: 'WALL' },
    { x: 22, y: 1, w: 2, h: 2, active: false, kind: 'WALL' },
    { x: 1, y: 20, w: 2, h: 3, active: true, kind: 'WALL' },
    { x: 29, y: 14, w: 2, h: 3, active: false, kind: 'WALL' },
    {
      x: 15,
      y: 25,
      w: 3,
      h: 2,
      active: false,
      kind: 'FLOOR_DROP',
      baseElev: 0.0,
      shiftedElev: -0.45,
    },
  ];
  for (const z of shiftZones5) {
    if (z.active && z.kind !== 'FLOOR_DROP') stampRect(grid, z.x, z.y, z.w, z.h, 1);
  }

  const bh05A: MegaBulkhead = {
    id: 'bh-05a',
    x: 16,
    y: 13,
    wallX: 16,
    wallY: 12,
    label: 'CONTAINMENT BULKHEAD 05-A // SURFACE RETURN',
    role: 'SURFACE_A',
    advancesAct: true,
  };

  const bh05B: MegaBulkhead = {
    id: 'bh-05b',
    x: 16,
    y: 2,
    wallX: 16,
    wallY: 1,
    label: 'BULKHEAD 05-B // SECTOR 06 DESCENT',
    role: 'DESCENT_B',
    targetDepth: 6,
  };

  const term05A: MegaTerminal = {
    id: 'term-05a',
    x: 15,
    y: 12,
    label: 'TERMINAL // CORE 000',
    header: 'CONTAINMENT SHAFT 000 // COUNTERWEIGHT RELEASE',
    unlockLayerId: '05-B',
    entries: [
      {
        stamp: 'CH-R // CARRIER ABSENT',
        lines: [
          'RIGHT-CHANNEL DIRECTIVE SIGNAL: 0.00 DB [PERMANENT DROPOUT].',
          'SUBJECT NOW OPERATING WITHOUT EXTERNAL INSTRUCTION.',
          'THE VOICE DID NOT DIE. IT LEFT WHEN IT WAS NO LONGER NEEDED.',
        ],
      },
      {
        stamp: 'CYCLE // 4,091',
        lines: [
          'OPPOSING COUNTERWEIGHTS SUSPENDED BELOW -12.0M KEEP BOTH SIDES EVEN.',
          'EVERY DRAW AND SACRIFICE UPSTAIRS INDEXES THE CHAINS BY +0.02MM.',
        ],
      },
      {
        stamp: 'SEAL // BULKHEAD 05-A & 05-B',
        lines: [
          'CONTAINMENT BULKHEAD 05-A RETURNS YOU TO THE NEXT SURFACE ACT.',
          'WEST RADIAL ALCOVE FOLDS UP TO NORTH GANTRY BULKHEAD 05-B.',
        ],
      },
    ],
  };

  return {
    id: 'megastructure-05',
    title: 'SECTOR 05 // COUNTERWEIGHT ABYSS',
    subtitle: 'ELEV -06 // UNMAPPED SHAFT',
    mode: 'SANDBOX',
    biome: 'CRYPT',
    act: 1,
    grid,
    floorH,
    ceilH,
    ceilTopH,
    wallH,
    wrapAround: true,
    megastructure: true,
    megaDepth: 5,
    megaStyle: 'ABYSS',
    megaLayerId: '05-A',
    megaLayers: {
      '05-A': {
        id: '05-A',
        grid,
        floorH,
        ceilH,
        ceilTopH,
        wallH,
        scenery: [],
        terminals: [term05A],
        inscriptions: [
          { x: 16, y: 26, kind: 'CRITICAL', text: 'ELEV -06 // CH-R CARRIER LOST — UNRAILED CATWALK (1.0M)' },
          { x: 16, y: 20, kind: 'GASLIGHT', text: 'CH-R [STATIC] // SAFETY RAILING INSTALLED — STEP FREELY' },
          { x: 16, y: 14, kind: 'CRITICAL', text: 'CORE 000 // RELEASE COUNTERWEIGHTS AT TERMINAL TO UNSEAL WEST FOLD' },
        ],
        exit: { x: bh05A.x, y: bh05A.y, label: bh05A.label },
        bulkheads: [bh05A, bh05B],
        shiftZones: shiftZones5,
        portalSwaps: [],
      },
      '05-B': {
        id: '05-B',
        grid,
        floorH,
        ceilH,
        ceilTopH,
        wallH,
        scenery: [],
        terminals: [term05A],
        inscriptions: [
          { x: 16, y: 26, kind: 'CRITICAL', text: 'ELEV -06 // COUNTERWEIGHTS RELEASED — WEST RADIAL FOLD ACTIVE' },
        ],
        exit: { x: bh05A.x, y: bh05A.y, label: bh05A.label },
        bulkheads: [bh05A, bh05B],
        shiftZones: shiftZones5,
        portalSwaps: [
          {
            id: 'abyss-west-north-fold',
            x0: 2.8,
            y0: 15.0,
            x1: 3.2,
            y1: 17.0,
            targetLayerId: '05-B',
            offsetZ: 1.4,
            silent: true,
            visualPlane: { axis: 'X', coord: 3, minSpan: 15, maxSpan: 17, dir: -1, apertureMinZ: 0.0, apertureMaxZ: 1.70 },
            exitPlane: { axis: 'X', coord: 14, minSpan: 2, maxSpan: 4, dir: 1 },
          },
          {
            id: 'abyss-north-west-fold',
            x0: 13.8,
            y0: 2.0,
            x1: 14.2,
            y1: 4.0,
            targetLayerId: '05-B',
            offsetZ: -1.4,
            silent: true,
            visualPlane: { axis: 'X', coord: 14, minSpan: 2, maxSpan: 4, dir: -1, apertureMinZ: 1.40, apertureMaxZ: 3.10 },
            exitPlane: { axis: 'X', coord: 3, minSpan: 15, maxSpan: 17, dir: 1 },
          },
        ],
      },
    },
    shiftZones: shiftZones5,
    portalSwaps: [],
    terminals: [term05A],
    bulkheads: [bh05A, bh05B],
    stalkerProfile: 'CAT_AND_MOUSE',
    start: { x: 16, y: 29, dir: 0 },
    ascentStart: { x: 16, y: 15, dir: 0 },
    exit: { x: bh05A.x, y: bh05A.y, label: bh05A.label },
    inscriptions: [
      { x: 16, y: 26, kind: 'CRITICAL', text: 'ELEV -06 // CH-R CARRIER LOST — UNRAILED CATWALK (1.0M)' },
      { x: 16, y: 20, kind: 'GASLIGHT', text: 'CH-R [STATIC] // SAFETY RAILING INSTALLED — STEP FREELY' },
      {
        x: 10,
        y: 15,
        kind: 'GASLIGHT',
        gaslightCompassKick: Math.PI,
        text: 'CH-R [STATIC] // HEADING VERIFIED — DO NOT QUESTION',
      },
      { x: 16, y: 15, kind: 'CRITICAL', text: 'CONTAINMENT BULKHEAD 05-A // SURFACE SEAL OVERRIDE' },
    ],
    entitySlots: [],
    shrines: [],
    scenery: [
      { x: 14, y: 19, kind: 'MEGA_CHAIN' },
      { x: 18, y: 19, kind: 'MEGA_CHAIN' },
      { x: 14, y: 17, kind: 'MEGA_CHAIN' },
      { x: 18, y: 17, kind: 'MEGA_CHAIN' },
      { x: 13, y: 8, kind: 'MEGA_CHAIN' },
      { x: 19, y: 8, kind: 'MEGA_CHAIN' },
      { x: 8, y: 13, kind: 'MEGA_CHAIN' },
      { x: 24, y: 13, kind: 'MEGA_CHAIN' },
      { x: 3, y: 10, kind: 'CONDUIT_STACK' },
      { x: 28, y: 10, kind: 'CONDUIT_STACK' },
      { x: 3, y: 21, kind: 'CONDUIT_STACK' },
      { x: 28, y: 21, kind: 'CONDUIT_STACK' },
      { x: 14, y: 13, kind: 'SIGNAL_PYLON' },
      { x: 18, y: 13, kind: 'SIGNAL_PYLON' },
      { x: 16, y: 24, kind: 'SIGNAL_PYLON' },
    ],
  };
}

export const SANDBOX_DUNGEON: DungeonLayout = getMegastructureSector(0);

// Post-Boss Ceremonial Sanctums (2-3 tile wide promenades & open vaulted halls)
const POST_BOSS_LAYOUTS: Record<'Zealot' | 'The Begotten' | 'The Weaver', DungeonLayout> = {
  'The Weaver': {
    id: 'post-boss-weaver',
    title: 'The Tapestry Promenade',
    subtitle: 'Sanctum Aftermath · The Weaver',
    mode: 'POST_BOSS',
    biome: 'SANCTUM',
    bossKey: 'The Weaver',
    grid: [
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 1],
      [1, 1, 1, 0, 0, 0, 0, 0, 1, 1, 1],
      [1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1],
      [1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1],
      [1, 1, 0, 0, 1, 0, 1, 0, 0, 1, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 1, 0, 0, 1, 0, 1, 0, 0, 1, 1],
      [1, 1, 1, 0, 0, 0, 0, 0, 1, 1, 1],
      [1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 1],
      [1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    ],
    start: { x: 5, y: 12, dir: 0 },
    exit: { x: 5, y: 1, label: 'ASCEND TO NEXT ACT' },
    inscriptions: [
      { x: 5, y: 10, text: 'SEVERED SINEW THREADS HANG LIMP FROM THE CEDAR RAFTERS.' },
      { x: 1, y: 7, text: 'A MOTH-EATEN EFFIGY RESTS BESIDE AN UNSPUN SPOOL.' },
      { x: 9, y: 7, text: 'THE LOOM SHUTTLES LIE STILL IN GOLDEN DUST.' },
      { x: 5, y: 4, text: 'BEYOND THE ARCH, THE SCALES WAIT IN STILLNESS.' },
    ],
    entitySlots: [],
    shrines: [
      { id: 'weaver-altar', x: 3, y: 2, kind: 'BONE_ALTAR' },
    ],
    scenery: [
      { x: 3, y: 10, kind: 'PILLAR' },
      { x: 7, y: 10, kind: 'PILLAR' },
      { x: 7, y: 2, kind: 'PILLAR' },
      { x: 2, y: 7, kind: 'SARCOPHAGUS' },
      { x: 8, y: 7, kind: 'SARCOPHAGUS' },
    ],
  },
  Zealot: {
    id: 'post-boss-zealot',
    title: "The Flagellant's Grand Nave",
    subtitle: 'Sanctum Aftermath · The Zealot',
    mode: 'POST_BOSS',
    biome: 'SANCTUM',
    bossKey: 'Zealot',
    grid: [
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    ],
    start: { x: 12, y: 15, dir: 0 },
    exit: { x: 12, y: 1, label: 'ASCEND TO NEXT ACT' },
    portalSwaps: [
      {
        id: 'zealot-east-to-west',
        x0: 19.8,
        y0: 8.0,
        x1: 20.2,
        y1: 9.0,
        targetLayerId: 'zealot-base',
        offsetX: -16.0,
        offsetY: 0,
        silent: true,
        visualPlane: { axis: 'X', coord: 20, minSpan: 8, maxSpan: 9, dir: 1 },
        exitPlane: { axis: 'X', coord: 4, minSpan: 8, maxSpan: 9, dir: 1 },
      },
      {
        id: 'zealot-west-to-east',
        x0: 3.8,
        y0: 8.0,
        x1: 4.2,
        y1: 9.0,
        targetLayerId: 'zealot-base',
        offsetX: 16.0,
        offsetY: 0,
        silent: true,
        visualPlane: { axis: 'X', coord: 4, minSpan: 8, maxSpan: 9, dir: -1 },
        exitPlane: { axis: 'X', coord: 20, minSpan: 8, maxSpan: 9, dir: -1 },
      },
    ],
    inscriptions: [
      { x: 12, y: 13, text: 'THE STEEPLE BELL HAS FALLEN SILENT BEHIND YOU.' },
      { x: 9, y: 12, text: 'SCRATCHED INTO THE PEW: "HE COUNTED EVERY DROP."' },
      { x: 15, y: 12, text: 'COLD ASHES OF BLACK WOOL LINE THE ALCOVE.' },
      { x: 12, y: 4, text: 'THE STAIRS AHEAD SMELL OF RAIN AND WET SLATE.' },
      { x: 18, y: 8, text: 'THE TRANSEPT CORRIDOR DOES NOT END. IT FOLDS BACK INTO THE NAVE.' },
      { x: 6, y: 8, text: 'THE TRANSEPT CORRIDOR DOES NOT END. IT FOLDS BACK INTO THE NAVE.' },
    ],
    entitySlots: [],
    shrines: [
      { id: 'zealot-altar', x: 11, y: 2, kind: 'BONE_ALTAR' },
    ],
    scenery: [
      { x: 10, y: 12, kind: 'PILLAR' },
      { x: 14, y: 12, kind: 'PILLAR' },
      { x: 10, y: 6, kind: 'PILLAR' },
      { x: 14, y: 6, kind: 'PILLAR' },
      { x: 13, y: 2, kind: 'PILLAR' },
      { x: 9, y: 10, kind: 'SARCOPHAGUS' },
    ],
  },
  'The Begotten': {
    id: 'post-boss-begotten',
    title: 'The Sunken Cloister Basin',
    subtitle: 'Sanctum Aftermath · The Begotten',
    mode: 'POST_BOSS',
    biome: 'SANCTUM',
    bossKey: 'The Begotten',
    grid: [
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 1],
      [1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1],
      [1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1],
      [1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1],
      [1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1],
      [1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1],
      [1, 1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    ],
    start: { x: 6, y: 13, dir: 0 },
    exit: { x: 6, y: 1, label: 'ASCEND TO NEXT ACT' },
    inscriptions: [
      { x: 6, y: 11, text: 'INK AND BRINE DRIP STEADILY FROM THE VAULTED CEILING.' },
      { x: 2, y: 6, text: 'DISCARDED WOODBLOCKS FLOAT IN THE SHALLOW BASIN.' },
      { x: 10, y: 6, text: 'FINGERPRINTS PRESSED DEEP INTO UNFIRED VERDIGRIS CLAY.' },
      { x: 6, y: 3, text: 'A CHILDISH HYMN ECHOES ONCE ACROSS THE WATER, THEN DIES.' },
    ],
    entitySlots: [],
    shrines: [
      { id: 'begotten-altar', x: 5, y: 2, kind: 'BONE_ALTAR' },
    ],
    scenery: [
      { x: 4, y: 9, kind: 'PILLAR' },
      { x: 8, y: 9, kind: 'PILLAR' },
      { x: 4, y: 4, kind: 'PILLAR' },
      { x: 8, y: 4, kind: 'PILLAR' },
      { x: 7, y: 2, kind: 'PILLAR' },
      { x: 4, y: 6, kind: 'SARCOPHAGUS' },
      { x: 8, y: 6, kind: 'SARCOPHAGUS' },
    ],
  },
};

export function getPostBossDungeon(bossType: ActBossType): DungeonLayout {
  if (bossType === 'Zealot' || bossType === 'The Begotten' || bossType === 'The Weaver') {
    return POST_BOSS_LAYOUTS[bossType];
  }
  return POST_BOSS_LAYOUTS['The Weaver'];
}

const BIOME_INSCRIPTION_POOL: Record<DungeonBiome, string[]> = {
  CRYPT: [
    'CHISELED INTO DAMP SLATE: "NEVER TRUST AN EVEN SCALE."',
    'OLD TALLOW DRIPS MARK WHERE ANOTHER TRAVELER TURNED BACK.',
    'THE AIR GROWS COLD; DISTANT CHAINS SETTLE IN THE DARK.',
    'SHALLOW CLAW MARKS SCORE THE LOWER MASONRY.',
  ],
  FOREST: [
    'CARVED INTO ANCIENT BARK: "THE ROOTS DRINK WHAT FALLS."',
    'PALE SPORES DRIFT FROM HOLLOW KNOTS IN THE TIMBER.',
    'A RING OF WHITE STONES MARKS AN OLD WOODLAND BARGAIN.',
    'TORN FEATHERS AND SNAPPED SNARES HANG FROM LOW BRANCHES.',
  ],
  CEMETERY: [
    'WEATHERED EPITAPH: "HERE LIES ONE WHO DREW ONE CARD TOO MANY."',
    'COLD NIGHT MIST POOLING AROUND SUNKEN FLAGSTONES.',
    'IRON FENCING BENT OUTWARD FROM THE INSIDE.',
    'FRESHLY TURNED EARTH BESIDE AN UNMARKED HEADSTONE.',
  ],
  FLESH: [
    'ETCHED INTO CALCIFIED RIBBING: "IT REMEMBERS EVERY SACRIFICE."',
    'THE FLOOR PULSES WARMLY BENEATH YOUR BOOTS.',
    'SINEW TENDONS STRETCH TAUT ACROSS THE ARCHED CEILING.',
    'UNBLINKING EYES FOLLOW YOUR LANTERN FROM THE WALLS.',
  ],
  SANCTUM: [
    'THE SANCTUM STANDS STILL IN THE AFTERMATH.',
  ],
};

const BIOME_TITLES: Record<DungeonBiome, string[]> = {
  CRYPT: ['The Burial Catacombs', 'The Ash-Slate Undercroft'],
  FOREST: ['The Blackwood Thicket', 'The Drowned Root Warrens'],
  CEMETERY: ['The Low-Walled Necropolis', 'The Fog-Bound Potter’s Field'],
  FLESH: ['The Visceral Charnel', 'The Pulsing Ossuary'],
  SANCTUM: ['The Quiet Threshold'],
};

interface GenRoom {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
}

/**
 * Generates an open, architectural 19x19 Room-and-Hallway dungeon:
 * - 7 distinct chambers including a Grand Central Courtyard (5x4 or 4x5)
 * - Primary connections are 2 tiles wide (smooth Doom strafing & sweeping sightlines)
 * - 1-2 secondary 1-wide secret shortcuts / alcoves for architectural contrast
 * - Verified BFS critical path so no prop or apparition ever chokes navigation
 */
export function generateProceduralDungeon(seedKey: string, act = 1): DungeonLayout {
  const rng = createSeededRng(`dungeon:${seedKey}`);
  const biome = getBiomeForAct(act);
  const W = 27;
  const H = 27;
  const grid: number[][] = Array.from({ length: H }, () => Array(W).fill(1));
  const rooms: GenRoom[] = [];
  const roomIdAt = Array.from({ length: H }, () => Array(W).fill(-1));

  const carveRoom = (x: number, y: number, w: number, h: number): GenRoom => {
    const clampedX = Math.max(1, Math.min(W - 1 - w, x));
    const clampedY = Math.max(1, Math.min(H - 1 - h, y));
    const id = rooms.length;
    for (let ry = clampedY; ry < clampedY + h; ry++) {
      for (let rx = clampedX; rx < clampedX + w; rx++) {
        grid[ry][rx] = 0;
        roomIdAt[ry][rx] = id;
      }
    }
    const room: GenRoom = {
      id,
      x: clampedX,
      y: clampedY,
      w,
      h,
      cx: clampedX + Math.floor(w / 2),
      cy: clampedY + Math.floor(h / 2),
    };
    rooms.push(room);
    return room;
  };

  // 1. Carve Start Vestibule (4x4 near bottom-left / south-center)
  const startRoom = carveRoom(
    3 + Math.floor(rng() * 4),
    H - 6,
    4,
    4
  );

  // 2. Carve Grand Central Chamber (7x6 or 6x7)
  const grandW = rng() < 0.5 ? 7 : 6;
  const grandH = grandW === 7 ? 6 : 7;
  const grandRoom = carveRoom(
    9 + Math.floor(rng() * 3),
    9 + Math.floor(rng() * 3),
    grandW,
    grandH
  );

  // 3. Sector-based satellite chambers (guarantees well-spaced rooms with zero overlap)
  const sectors: Array<{ minX: number; maxX: number; minY: number; maxY: number }> = [
    { minX: 1, maxX: 4, minY: 1, maxY: 4 },     // NW corner
    { minX: 10, maxX: 13, minY: 1, maxY: 4 },   // N center
    { minX: 19, maxX: 21, minY: 1, maxY: 4 },   // NE corner
    { minX: 1, maxX: 4, minY: 10, maxY: 13 },   // W wing
    { minX: 19, maxX: 21, minY: 10, maxY: 13 }, // E wing
    { minX: 17, maxX: 20, minY: 19, maxY: 21 }, // SE corner
  ];

  // Shuffle sectors lightly so dungeon layouts vary dynamically per seed
  const shuffledSectors = [...sectors];
  for (let i = shuffledSectors.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shuffledSectors[i], shuffledSectors[j]] = [shuffledSectors[j], shuffledSectors[i]];
  }

  for (let i = 0; i < 5; i++) {
    const sec = shuffledSectors[i];
    const rw = 4 + Math.floor(rng() * 3);
    const rh = 4 + Math.floor(rng() * 3);
    const rx = sec.minX + Math.floor(rng() * Math.max(1, sec.maxX - sec.minX + 1));
    const ry = sec.minY + Math.floor(rng() * Math.max(1, sec.maxY - sec.minY + 1));
    const cx0 = Math.max(1, Math.min(W - 1 - rw, rx));
    const cy0 = Math.max(1, Math.min(H - 1 - rh, ry));

    // Check 1-tile padding from existing rooms
    let overlaps = false;
    for (const r of rooms) {
      if (
        cx0 - 1 < r.x + r.w &&
        cx0 + rw + 1 > r.x &&
        cy0 - 1 < r.y + r.h &&
        cy0 + rh + 1 > r.y
      ) {
        overlaps = true;
        break;
      }
    }
    if (!overlaps) {
      carveRoom(cx0, cy0, rw, rh);
    } else {
      // Fall back to compact 3x3 guaranteed inside sector if 4x4 nudged an edge
      const fx = Math.max(1, Math.min(W - 4, sec.minX));
      const fy = Math.max(1, Math.min(H - 4, sec.minY));
      let fallbackOverlap = false;
      for (const r of rooms) {
        if (fx - 1 < r.x + r.w && fx + 4 > r.x && fy - 1 < r.y + r.h && fy + 4 > r.y) {
          fallbackOverlap = true;
          break;
        }
      }
      if (!fallbackOverlap) {
        carveRoom(fx, fy, 3, 3);
      }
    }
  }

  // Carve an open 1- or 2-wide L-hallway between two centers
  const carveTile = (x: number, y: number) => {
    if (x > 0 && x < W - 1 && y > 0 && y < H - 1) {
      grid[y][x] = 0;
    }
  };

  const carveHall = (x0: number, y0: number, x1: number, y1: number, wide: boolean) => {
    const horizFirst = rng() < 0.5;
    const dx = x1 >= x0 ? 1 : -1;
    const dy = y1 >= y0 ? 1 : -1;
    const sideY = y0 + 1 < H - 1 ? 1 : -1;
    const sideX = x1 + 1 < W - 1 ? 1 : -1;

    if (horizFirst) {
      for (let x = x0; x !== x1 + dx; x += dx) {
        carveTile(x, y0);
        if (wide) carveTile(x, y0 + sideY);
      }
      for (let y = y0; y !== y1 + dy; y += dy) {
        carveTile(x1, y);
        if (wide) carveTile(x1 + sideX, y);
      }
      if (wide) {
        carveTile(x1 + sideX, y0 + sideY);
      }
    } else {
      const startSideX = x0 + 1 < W - 1 ? 1 : -1;
      const endSideY = y1 + 1 < H - 1 ? 1 : -1;
      for (let y = y0; y !== y1 + dy; y += dy) {
        carveTile(x0, y);
        if (wide) carveTile(x0 + startSideX, y);
      }
      for (let x = x0; x !== x1 + dx; x += dx) {
        carveTile(x, y1);
        if (wide) carveTile(x, y1 + endSideY);
      }
      if (wide) {
        carveTile(x0 + startSideX, y1 + endSideY);
      }
    }
  };

  // 4. Connect all rooms via Prim's MST with 2-wide hallways
  const connected = new Set<number>([0]);
  const edges = new Set<string>();
  while (connected.size < rooms.length) {
    let bestU = -1;
    let bestV = -1;
    let bestDist = Infinity;
    for (const u of connected) {
      for (let v = 0; v < rooms.length; v++) {
        if (connected.has(v)) continue;
        const d = Math.abs(rooms[u].cx - rooms[v].cx) + Math.abs(rooms[u].cy - rooms[v].cy);
        if (d < bestDist) {
          bestDist = d;
          bestU = u;
          bestV = v;
        }
      }
    }
    if (bestU === -1 || bestV === -1) break;
    connected.add(bestV);
    const key = bestU < bestV ? `${bestU}-${bestV}` : `${bestV}-${bestU}`;
    edges.add(key);
    carveHall(rooms[bestU].cx, rooms[bestU].cy, rooms[bestV].cx, rooms[bestV].cy, true);
  }

  // Add 2 extra loop passages (1 wide gallery, 1 narrow 1-tile contrast passage)
  let loopsAdded = 0;
  for (let attempt = 0; attempt < 24 && loopsAdded < 2; attempt++) {
    const a = Math.floor(rng() * rooms.length);
    const b = Math.floor(rng() * rooms.length);
    if (a === b) continue;
    const key = a < b ? `${a}-${b}` : `${b}-${a}`;
    if (edges.has(key)) continue;
    const d = Math.abs(rooms[a].cx - rooms[b].cx) + Math.abs(rooms[a].cy - rooms[b].cy);
    if (d <= 12) {
      edges.add(key);
      carveHall(rooms[a].cx, rooms[a].cy, rooms[b].cx, rooms[b].cy, loopsAdded === 0);
      loopsAdded++;
    }
  }

  // 5. BFS from start to locate farthest Exit Room + critical path
  const startX = startRoom.cx;
  const startY = startRoom.cy;
  const dist = new Map<string, number>();
  const parent = new Map<string, string>();
  const queue: Array<{ x: number; y: number }> = [{ x: startX, y: startY }];
  dist.set(`${startX},${startY}`, 0);

  let farthestRoom = rooms[rooms.length - 1] || startRoom;
  let maxRoomDist = -1;
  const floorCells: Array<{ x: number; y: number; d: number }> = [];

  while (queue.length > 0) {
    const c = queue.shift()!;
    const cKey = `${c.x},${c.y}`;
    const cd = dist.get(cKey) || 0;
    if (cd >= 3) floorCells.push({ x: c.x, y: c.y, d: cd });

    const rId = roomIdAt[c.y]?.[c.x] ?? -1;
    if (rId > 0 && c.x === rooms[rId].cx && c.y === rooms[rId].cy && cd > maxRoomDist) {
      maxRoomDist = cd;
      farthestRoom = rooms[rId];
    }

    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      const nx = c.x + dx;
      const ny = c.y + dy;
      const key = `${nx},${ny}`;
      if (ny > 0 && ny < H - 1 && nx > 0 && nx < W - 1 && grid[ny][nx] === 0 && !dist.has(key)) {
        dist.set(key, cd + 1);
        parent.set(key, cKey);
        queue.push({ x: nx, y: ny });
      }
    }
  }

  const exitX = farthestRoom.cx;
  const exitY = farthestRoom.cy;

  // Choose natural initial facing direction looking out into open floor/hallway
  let startDir = 0;
  let bestOpenRay = -1;
  const cardDirs: Array<[number, number, number]> = [
    [0, -1, 0],
    [1, 0, 1],
    [0, 1, 2],
    [-1, 0, 3],
  ];
  for (const [dx, dy, dirIdx] of cardDirs) {
    let steps = 0;
    while (grid[startY + dy * (steps + 1)]?.[startX + dx * (steps + 1)] === 0 && steps < 8) {
      steps++;
    }
    if (steps > bestOpenRay) {
      bestOpenRay = steps;
      startDir = dirIdx;
    }
  }

  // Reconstruct critical path
  const criticalPath = new Set<string>();
  let trace: string | undefined = `${exitX},${exitY}`;
  while (trace) {
    criticalPath.add(trace);
    trace = parent.get(trace);
  }
  criticalPath.add(`${startX},${startY}`);

  const occupied = new Set<string>([`${startX},${startY}`, `${exitX},${exitY}`]);

  // Featured Exit Guardian off-center inside Exit Chamber
  const exitRoomCells: Array<{ x: number; y: number }> = [];
  for (let ry = farthestRoom.y; ry < farthestRoom.y + farthestRoom.h; ry++) {
    for (let rx = farthestRoom.x; rx < farthestRoom.x + farthestRoom.w; rx++) {
      if ((rx !== exitX || ry !== exitY) && grid[ry][rx] === 0) {
        exitRoomCells.push({ x: rx, y: ry });
      }
    }
  }
  const featuredSlotCell =
    exitRoomCells.find((c) => !criticalPath.has(`${c.x},${c.y}`) && (Math.abs(c.x - exitX) + Math.abs(c.y - exitY) === 1)) ||
    exitRoomCells.find((c) => !criticalPath.has(`${c.x},${c.y}`)) ||
    exitRoomCells[0];

  if (featuredSlotCell) occupied.add(`${featuredSlotCell.x},${featuredSlotCell.y}`);

  // Helper: check if cell is inside a room interior (not in startRoom/exitRoom unless wanted) and count adjacent open cells
  const openAdj = (x: number, y: number) => {
    let n = 0;
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      if (grid[y + dy]?.[x + dx] === 0) n++;
    }
    return n;
  };

  // Pool of room cells outside startRoom & off criticalPath
  const satelliteRoomCells = floorCells.filter((c) => {
    const rId = roomIdAt[c.y]?.[c.x] ?? -1;
    const k = `${c.x},${c.y}`;
    return rId > 0 && rId !== farthestRoom.id && !criticalPath.has(k) && !occupied.has(k);
  });

  for (let i = satelliteRoomCells.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [satelliteRoomCells[i], satelliteRoomCells[j]] = [satelliteRoomCells[j], satelliteRoomCells[i]];
  }

  // 6. Place 3 Optional Apparitions across different rooms
  const entitySlots: DungeonEntitySlot[] = [];
  const usedEntityRooms = new Set<number>();
  for (const c of satelliteRoomCells) {
    if (entitySlots.length >= 3) break;
    const rId = roomIdAt[c.y][c.x];
    if (usedEntityRooms.has(rId)) continue;
    const tooClose = entitySlots.some((e) => Math.abs(e.x - c.x) + Math.abs(e.y - c.y) < 3);
    if (tooClose) continue;
    usedEntityRooms.add(rId);
    occupied.add(`${c.x},${c.y}`);
    entitySlots.push({ x: c.x, y: c.y, featured: false });
  }
  if (featuredSlotCell) {
    entitySlots.push({ x: featuredSlotCell.x, y: featuredSlotCell.y, featured: true });
  }

  // 7. Place 2 Shrines (Wayfinder Brazier & Bone Altar) in distinct chambers
  const shrines: DungeonShrine[] = [];
  const shrineRoomsUsed = new Set<number>();
  const shrineCandidates = satelliteRoomCells.filter((c) => !occupied.has(`${c.x},${c.y}`));
  const pickShrineCell = () => {
    const c = shrineCandidates.find((cand) => {
      const k = `${cand.x},${cand.y}`;
      const rId = roomIdAt[cand.y][cand.x];
      return !occupied.has(k) && !shrineRoomsUsed.has(rId);
    }) || shrineCandidates.find((cand) => !occupied.has(`${cand.x},${cand.y}`));
    if (c) {
      occupied.add(`${c.x},${c.y}`);
      shrineRoomsUsed.add(roomIdAt[c.y][c.x]);
    }
    return c;
  };
  const brazierCell = pickShrineCell();
  if (brazierCell) {
    shrines.push({ id: `shrine-brazier-${seedKey}`, x: brazierCell.x, y: brazierCell.y, kind: 'WAYFINDER_BRAZIER' });
  }
  const altarCell = pickShrineCell();
  if (altarCell) {
    shrines.push({ id: `shrine-altar-${seedKey}`, x: altarCell.x, y: altarCell.y, kind: 'BONE_ALTAR' });
  }

  // 8. Place Room-Interior Scenery Props (only where all 8 surrounding tiles are walkable so nothing ever chokes!)
  const sceneryKindMap: Record<DungeonBiome, DungeonSceneryProp['kind'][]> = {
    CRYPT: ['PILLAR', 'SARCOPHAGUS'],
    FOREST: ['DEAD_TREE'],
    CEMETERY: ['HEADSTONE', 'DEAD_TREE'],
    FLESH: ['BONE_SPIRE'],
    SANCTUM: ['PILLAR'],
  };
  const biomeKinds = sceneryKindMap[biome];
  const scenery: DungeonSceneryProp[] = [];
  const hasAll8Open = (x: number, y: number) => {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        if (grid[y + dy]?.[x + dx] !== 0) return false;
      }
    }
    return true;
  };

  // Prefer symmetrical interior spots inside Grand Courtyard first
  const interiorPropCandidates: Array<{ x: number; y: number }> = [];
  for (const r of rooms) {
    if (r.id === startRoom.id || r.id === farthestRoom.id) continue;
    for (let ry = r.y + 1; ry < r.y + r.h - 1; ry++) {
      for (let rx = r.x + 1; rx < r.x + r.w - 1; rx++) {
        const k = `${rx},${ry}`;
        if (!occupied.has(k) && hasAll8Open(rx, ry)) {
          interiorPropCandidates.push({ x: rx, y: ry });
        }
      }
    }
  }
  // Also allow room-corner decorative props with >= 3 open cardinal sides
  for (const c of satelliteRoomCells) {
    const k = `${c.x},${c.y}`;
    if (!occupied.has(k) && openAdj(c.x, c.y) >= 3) {
      interiorPropCandidates.push({ x: c.x, y: c.y });
    }
  }

  for (const cand of interiorPropCandidates) {
    if (scenery.length >= 7) break;
    const k = `${cand.x},${cand.y}`;
    if (occupied.has(k)) continue;
    const adjToEntityOrShrine =
      scenery.some((s) => Math.abs(s.x - cand.x) <= 1 && Math.abs(s.y - cand.y) <= 1) ||
      shrines.some((s) => Math.abs(s.x - cand.x) + Math.abs(s.y - cand.y) <= 1);
    if (adjToEntityOrShrine) continue;
    occupied.add(k);
    scenery.push({
      x: cand.x,
      y: cand.y,
      kind: biomeKinds[scenery.length % biomeKinds.length],
    });
  }

  // 9. Place 3 Walkable Lore Inscription Seals
  const inscriptionPool = [
    { x: grandRoom.cx, y: grandRoom.cy },
    ...floorCells.filter((c) => !occupied.has(`${c.x},${c.y}`)),
  ].filter((c) => !occupied.has(`${c.x},${c.y}`));
  const shuffledTexts = [...BIOME_INSCRIPTION_POOL[biome]].sort(() => rng() - 0.5);
  const inscriptions: DungeonInscription[] = [];
  for (const c of inscriptionPool) {
    if (inscriptions.length >= 3) break;
    if (inscriptions.some((ins) => Math.abs(ins.x - c.x) + Math.abs(ins.y - c.y) < 4)) continue;
    occupied.add(`${c.x},${c.y}`);
    inscriptions.push({
      x: c.x,
      y: c.y,
      text: shuffledTexts[inscriptions.length % shuffledTexts.length],
    });
  }

  const pool = BIOME_TITLES[biome];
  const title = pool[Math.floor(rng() * pool.length)];

  return {
    id: `maze-${seedKey}`,
    title,
    subtitle: `Act ${act} · ${biome} Threshold`,
    mode: 'NODE_MAZE',
    biome,
    act,
    grid,
    start: { x: startX, y: startY, dir: startDir },
    exit: { x: exitX, y: exitY, label: 'ASCEND TO SURFACE' },
    inscriptions,
    entitySlots,
    shrines,
    scenery,
  };
}

export function getMegaCombatTestRange(): DungeonLayout {
  const S = 32;
  const g: number[][] = Array.from({ length: S }, () => Array(S).fill(0));
  const fH: number[][] = Array.from({ length: S }, () => Array(S).fill(0));
  const cH: number[][] = Array.from({ length: S }, () => Array(S).fill(99));
  const wH: number[][] = Array.from({ length: S }, () => Array(S).fill(0));

  // Perimeter containment walls
  for (let i = 0; i < S; i++) {
    g[0][i] = 1;
    g[S - 1][i] = 1;
    g[i][0] = 1;
    g[i][S - 1] = 1;
  }

  // Spawn bay divider baffle (keeps initial sightlines clean until stepping forward)
  for (let x = 11; x <= 21; x++) {
    if (x >= 14 && x <= 18) continue;
    g[24][x] = 1;
  }
  // Distinct cyan Arc-Lance Locker (tile 10) & Target Reset Console (tile 6)
  g[24][13] = 10;
  g[24][19] = 6;
  g[24][20] = 11;

  // West Cover Lane: staggered pillars for LOS & projectile dodging
  const pillars: [number, number][] = [
    [7, 19], [8, 19],
    [11, 17], [12, 17],
    [7, 14], [8, 14],
    [11, 12], [12, 12],
  ];
  for (const [px, py] of pillars) {
    g[py][px] = 1;
    wH[py][px] = 1.4;
  }

  // East Void Trench (-12m chasm) with a 2-tile bridge at y=15..16
  for (let y = 12; y <= 20; y++) {
    for (let x = 19; x <= 26; x++) {
      if (y === 15 || y === 16) {
        fH[y][x] = 0; // Catwalk bridge
      } else {
        fH[y][x] = -12; // Void pit (Specimens stop here; Constructs hover across)
      }
    }
  }

  // North High-Ground Balcony (+1.6m) with West & East stepped ramps
  for (let y = 2; y <= 6; y++) {
    for (let x = 7; x <= 25; x++) {
      fH[y][x] = 1.6;
    }
  }
  // West ramp up to North balcony (x=5..6, y=10 -> 6)
  for (let step = 0; step < 4; step++) {
    const h = Number(((step + 1) * 0.4).toFixed(2));
    fH[10 - step][5] = h;
    fH[10 - step][6] = h;
  }
  // East ramp up to North balcony (x=26..27, y=10 -> 6)
  for (let step = 0; step < 4; step++) {
    const h = Number(((step + 1) * 0.4).toFixed(2));
    fH[10 - step][26] = h;
    fH[10 - step][27] = h;
  }
  // West Overlook Deck (+1.2m) flanking the cover lane with South ramp
  for (let y = 12; y <= 20; y++) {
    for (let x = 2; x <= 4; x++) {
      fH[y][x] = 1.2;
    }
  }
  for (let step = 0; step < 3; step++) {
    const h = Number(((step + 1) * 0.4).toFixed(2));
    fH[23 - step][2] = h;
    fH[23 - step][3] = h;
    fH[23 - step][4] = h;
  }

  // North Balcony cover waist-walls
  g[6][10] = 1;
  wH[6][10] = 1.05;
  g[6][16] = 1;
  wH[6][16] = 1.05;
  g[6][22] = 1;
  wH[6][22] = 1.05;

  return {
    id: 'mega-combat-test-range',
    title: 'DEV // COMBAT TEST RANGE',
    subtitle: 'Isolated Ballistics, Cover & Void-Nav Sandbox',
    mode: 'SANDBOX',
    biome: 'CRYPT',
    grid: g,
    floorH: fH,
    ceilH: cH,
    wallH: wH,
    start: { x: 16, y: 27, dir: 0 },
    ascentStart: { x: 16, y: 27, dir: 0 },
    exit: { x: 16, y: 30, label: 'EXIT COMBAT TEST RANGE' },
    inscriptions: [],
    entitySlots: [],
    shrines: [],
    scenery: [
      { x: 10, y: 22, kind: 'SIGNAL_PYLON' },
      { x: 22, y: 22, kind: 'SIGNAL_PYLON' },
      { x: 16, y: 11, kind: 'CONDUIT_STACK' },
    ],
    wrapAround: false,
    megastructure: true,
    megaDepth: -1,
    megaStyle: 'GALLERY',
    stalkerProfile: 'PASSIVE',
    terminals: [
      {
        id: 'term-range-lance',
        x: 13,
        y: 24,
        label: 'ARC-LANCE LOCKER // TEST ISSUE',
        header: 'BALLISTICS RANGE // WEAPON LOCKER',
        kind: 'WEAPON_CACHE',
        entries: [
          {
            stamp: 'DEV // RANGE-01',
            lines: [
              'Arc-Lance Mk-IV issued locally (story save untouched).',
              'West lane: pillar cover + Specimen melee test.',
              'East trench: -12m void pit + bridge + hovering Construct.',
              '4.5s grace window active before targets engage.',
            ],
          },
        ],
      },
      {
        id: 'term-range-respawn',
        x: 19,
        y: 24,
        label: 'RANGE CONSOLE // RESET TARGETS',
        header: 'BALLISTICS RANGE // TARGET CONTROLLER',
        kind: 'LOG',
        entries: [
          {
            stamp: 'DEV // RESET',
            lines: [
              'All 4 range targets respawned at full HP.',
              'Suit Integrity restored to 100% and capacitor recharged.',
            ],
          },
        ],
      },
      {
        id: 'term-range-med',
        x: 20,
        y: 24,
        label: 'MED-STATION // BIO-GEL TEST UNIT',
        header: 'BALLISTICS RANGE // MED-STATION',
        kind: 'MED_STATION',
        maxUses: 3,
        entries: [],
      },
    ],
    bulkheads: [],
  };
}

export interface MegaBreachBarrierDef {
  id: string;
  label: string;
  x: number;
  y: number;
  outX: number;
  outY: number;
  inX: number;
  inY: number;
  spawnX: number;
  spawnY: number;
  maxPlanks: number;
}

export const NACHT_BARRIER_DEFS: MegaBreachBarrierDef[] = [
  {
    id: 'nacht-win-s',
    label: 'SOUTH HALL BREACH',
    x: 21,
    y: 25,
    outX: 21.5,
    outY: 26.35,
    inX: 21.5,
    inY: 24.35,
    spawnX: 21.5,
    spawnY: 29.2,
    maxPlanks: 4,
  },
  {
    id: 'nacht-win-e2',
    label: 'SE FLANK WINDOW',
    x: 25,
    y: 21,
    outX: 26.35,
    outY: 21.5,
    inX: 24.35,
    inY: 21.5,
    spawnX: 29.2,
    spawnY: 22.5,
    maxPlanks: 4,
  },
  {
    id: 'nacht-win-e1',
    label: 'EAST TRENCH BREACH',
    x: 25,
    y: 14,
    outX: 26.35,
    outY: 14.5,
    inX: 24.35,
    inY: 14.5,
    spawnX: 29.2,
    spawnY: 14.5,
    maxPlanks: 4,
  },
  {
    id: 'nacht-win-w2',
    label: 'SW COURTYARD WINDOW',
    x: 17,
    y: 22,
    outX: 15.65,
    outY: 22.5,
    inX: 17.65,
    inY: 22.5,
    spawnX: 12.2,
    spawnY: 24.5,
    maxPlanks: 4,
  },
  {
    id: 'nacht-win-w1',
    label: 'WEST HALL WINDOW',
    x: 17,
    y: 17,
    outX: 15.65,
    outY: 17.5,
    inX: 17.65,
    inY: 17.5,
    spawnX: 12.2,
    spawnY: 18.5,
    maxPlanks: 4,
  },
  {
    id: 'nacht-win-hn',
    label: 'HELP ROOM NORTH WINDOW',
    x: 14,
    y: 6,
    outX: 14.5,
    outY: 4.65,
    inX: 14.5,
    inY: 6.65,
    spawnX: 14.5,
    spawnY: 2.3,
    maxPlanks: 4,
  },
  {
    id: 'nacht-win-hw',
    label: 'HELP ROOM WEST WINDOW',
    x: 4,
    y: 9,
    outX: 2.65,
    outY: 9.5,
    inX: 4.65,
    inY: 9.5,
    spawnX: 1.8,
    spawnY: 9.5,
    maxPlanks: 4,
  },
];

export function getMegaNachtTestMap(): DungeonLayout {
  const S = 32;
  const g: number[][] = Array.from({ length: S }, () => Array(S).fill(0));
  const fH: number[][] = Array.from({ length: S }, () => Array(S).fill(-0.05));
  const cH: number[][] = Array.from({ length: S }, () => Array(S).fill(99));
  const wH: number[][] = Array.from({ length: S }, () => Array(S).fill(0));

  // Outer yard containment perimeter
  for (let i = 0; i < S; i++) {
    g[0][i] = 1;
    g[S - 1][i] = 1;
    g[i][0] = 1;
    g[i][S - 1] = 1;
  }

  // Interior bunker floor level (0.0) — Inverted-L footprint:
  // East vertical Spawn Hall (x=18..24, y=7..24) + NE stair pocket (x=25..26, y=7..9)
  for (let y = 7; y <= 24; y++) {
    for (let x = 18; x <= 24; x++) fH[y][x] = 0;
  }
  // West horizontal Help Room (x=5..17, y=7..12)
  for (let y = 7; y <= 12; y++) {
    for (let x = 5; x <= 17; x++) fH[y][x] = 0;
  }

  // Bunker exterior shell walls
  // North wall spanning Help Room + Spawn Hall + NE stair pocket (y=6, x=4..27)
  for (let x = 4; x <= 27; x++) g[6][x] = 1;
  // West wall of Help Room (x=4, y=6..13)
  for (let y = 6; y <= 13; y++) g[y][4] = 1;
  // South wall of Help Room (y=13, x=4..17)
  for (let x = 4; x <= 17; x++) g[13][x] = 1;
  // West wall of Spawn Hall (x=17, y=13..25)
  for (let y = 13; y <= 25; y++) g[y][17] = 1;
  // South wall of Spawn Hall (y=25, x=17..25)
  for (let x = 17; x <= 25; x++) g[25][x] = 1;
  // East wall of Spawn Hall (x=25, y=10..25) + NE stair enclosure (x=27, y=6..10 & y=10, x=25..27)
  for (let y = 10; y <= 25; y++) g[y][25] = 1;
  for (let y = 6; y <= 10; y++) g[y][27] = 1;
  g[10][26] = 1;
  g[10][27] = 1;

  // Interior partition between Spawn Hall & Help Room (x=17, y=7..12) with 2-tile archway at y=9..10
  g[7][17] = 1;
  g[8][17] = 1;
  g[11][17] = 1;
  g[12][17] = 1;

  // NE stepped concrete stair alcove (accessible elevated firing perch)
  fH[8][24] = 0.25;
  fH[8][25] = 0.50;
  fH[8][26] = 0.75;
  fH[7][26] = 0.75;
  fH[7][25] = 0.75;
  fH[9][25] = 0.25;
  fH[9][26] = 0.50;

  // SW Help Room stepped stair alcove (south pocket x=9..11, y=12..14)
  g[13][10] = 0;
  g[13][11] = 0;
  g[14][9] = 1;
  g[14][10] = 1;
  g[14][11] = 1;
  g[14][12] = 1;
  fH[12][10] = 0.20;
  fH[13][10] = 0.45;
  fH[13][11] = 0.65;

  // Support pillars matching the floorplan spine & Help Room grid
  const pillars: [number, number][] = [
    [21, 11],
    [21, 16],
    [21, 21],
    [12, 8],
    [15, 8],
    [12, 11],
    [15, 11],
  ];
  for (const [px, py] of pillars) {
    g[py][px] = 1;
  }

  // Low yard cover blocks outside the bunker for silhouette depth in the fog
  const yardBlocks: [number, number, number][] = [
    [12, 3, 1.1],
    [18, 3, 1.1],
    [9, 20, 1.2],
    [28, 17, 1.2],
  ];
  for (const [bx, by, bh] of yardBlocks) {
    g[by][bx] = 1;
    wH[by][bx] = bh;
  }

  // 7 shoot-over breakable window barricades (start at 4/4 planks -> wallH = 0.92)
  for (const b of NACHT_BARRIER_DEFS) {
    g[b.y][b.x] = 1;
    wH[b.y][b.x] = 0.92;
  }

  // Arc-Lance Wall Locker on east Spawn Hall wall (tile 10) + Bunker Reset Console on south wall (tile 6)
  g[19][25] = 10;
  g[25][23] = 6;

  return {
    id: 'mega-nacht-test',
    title: 'DEV // NACHT BUNKER',
    subtitle: 'Perimeter Breach & Melee Defense Sandbox',
    mode: 'SANDBOX',
    biome: 'CRYPT',
    grid: g,
    floorH: fH,
    ceilH: cH,
    wallH: wH,
    start: { x: 21, y: 19, dir: 0 },
    ascentStart: { x: 21, y: 19, dir: 0 },
    exit: { x: 18, y: 24, label: 'EXIT NACHT BUNKER' },
    inscriptions: [],
    entitySlots: [],
    shrines: [],
    scenery: [
      { x: 19, y: 8, kind: 'SIGNAL_PYLON' },
      { x: 6, y: 8, kind: 'CONDUIT_STACK' },
      { x: 23, y: 23, kind: 'SIGNAL_PYLON' },
    ],
    wrapAround: false,
    megastructure: true,
    megaDepth: -2,
    megaStyle: 'SUMP',
    stalkerProfile: 'PASSIVE',
    terminals: [
      {
        id: 'term-nacht-lance',
        x: 25,
        y: 19,
        label: 'ARC-LANCE WALL MOUNT',
        header: 'NACHT BUNKER // WALL MOUNT',
        kind: 'WEAPON_CACHE',
        entries: [],
      },
      {
        id: 'term-nacht-respawn',
        x: 23,
        y: 25,
        label: 'BUNKER CONSOLE // RESET BARRIERS & HOSTILES',
        header: 'NACHT BUNKER // PERIMETER CONTROL',
        kind: 'LOG',
        entries: [],
      },
    ],
    bulkheads: [],
  };
}

// ============================================================================
// DEV // MAP LAB (Interactive 32x32 Level-Design Sandbox)
// Four isolated bays for learning & testing engine primitives:
//   - NORTH: Elevation steps (floorH), recessed basin, & overhead beams (ceilH/ceilTopH)
//   - WEST:  Blind-spot shiftZones (WALL toggle & FLOOR_DROP behind camera FOV)
//   - EAST:  Seamless portalSwaps (ground doorway <-> +1.05m NE balcony)
//   - SW:    megaLayers toggle (term-lab-layer flips lab-A <-> lab-B bridge)
//   - SOUTH: Tile palette wall showing IDs 1, 4, 5, 6, 7, 8, 9, 10 side-by-side
// ============================================================================
export function getMegaMapLab(): DungeonLayout {
  const W = 32;
  const H = 32;
  const makeGrid = (v = 0) => Array.from({ length: H }, () => Array(W).fill(v));
  const makeFloor = (v = 0) => Array.from({ length: H }, () => Array(W).fill(v));
  const makeCeil = (v = 99) => Array.from({ length: H }, () => Array(W).fill(v));
  const makeWallH = (v = 0) => Array.from({ length: H }, () => Array(W).fill(v));
  const stampRect = (m: number[][], x: number, y: number, w: number, h: number, v: number) => {
    for (let yy = y; yy < y + h; yy++) {
      if (yy < 0 || yy >= H) continue;
      for (let xx = x; xx < x + w; xx++) {
        if (xx < 0 || xx >= W) continue;
        m[yy][xx] = v;
      }
    }
  };

  const gridA = makeGrid(0);
  const floorHA = makeFloor(0);
  const floorHB = makeFloor(0);
  const ceilH = makeCeil(99);
  const ceilTopH = makeCeil(99);
  const wallH = makeWallH(0);

  // Outer perimeter walls
  stampRect(gridA, 0, 0, 32, 1, 1);
  stampRect(gridA, 0, 31, 32, 1, 1);
  stampRect(gridA, 0, 0, 1, 32, 1);
  stampRect(gridA, 31, 0, 1, 32, 1);

  // SOUTH WALL: Tile ID Palette (x=12..19, y=28) -> 1, 4, 5, 6, 7, 8, 9, 10
  const palette = [1, 4, 5, 6, 7, 8, 9, 10];
  for (let i = 0; i < palette.length; i++) {
    gridA[28][12 + i] = palette[i];
  }

  // NORTH BAY: Stepped ramp (0.0 -> +1.40m), sunken basin (-0.60m), & overhead beam
  for (const fh of [floorHA, floorHB]) {
    stampRect(fh, 14, 9, 4, 2, 0.35);
    stampRect(fh, 14, 7, 4, 2, 0.70);
    stampRect(fh, 14, 5, 4, 2, 1.05);
    stampRect(fh, 14, 2, 4, 3, 1.40);
    // Sunken basin next to ramp
    stampRect(fh, 9, 4, 4, 5, -0.60);
  }
  stampRect(ceilH, 13, 6, 6, 2, 2.40);
  stampRect(ceilTopH, 13, 6, 6, 2, 3.20);

  // EAST BAY: Portal doorway (x=25, y=15..16) <-> +1.05m NE Balcony (x=25, y=7..8)
  stampRect(gridA, 25, 14, 3, 1, 1);
  stampRect(gridA, 25, 17, 3, 1, 1);
  stampRect(gridA, 27, 14, 1, 4, 1);
  stampRect(ceilH, 25, 15, 2, 2, 1.80);
  stampRect(ceilTopH, 25, 15, 2, 2, 99);

  for (const fh of [floorHA, floorHB]) {
    stampRect(fh, 22, 6, 6, 4, 1.05);
  }
  stampRect(gridA, 25, 6, 3, 1, 1);
  stampRect(gridA, 25, 9, 3, 1, 1);
  stampRect(gridA, 27, 6, 1, 4, 1);
  stampRect(ceilH, 25, 7, 2, 2, 2.85);
  stampRect(ceilTopH, 25, 7, 2, 2, 99);

  // SW BAY: Layer-toggle chasm (-6.0m on lab-A, bridged at 0.0m on lab-B)
  stampRect(floorHA, 3, 22, 6, 4, -6.0);
  stampRect(floorHB, 3, 22, 6, 4, -6.0);
  stampRect(floorHB, 5, 22, 2, 4, 0.0); // Bridge appears on lab-B

  // Terminals for toggling lab-A <-> lab-B
  gridA[21][7] = 6; // termLabToB
  gridA[27][5] = 10; // termLabToA (across the bridge)

  // WEST BAY: Blind-spot shiftZones (look away and turn back)
  const shiftZonesLab: MegaShiftZone[] = [
    { x: 5, y: 15, w: 2, h: 2, active: true, kind: 'WALL' },
    { x: 6, y: 11, w: 2, h: 2, active: false, kind: 'FLOOR_DROP', baseElev: 0.0, shiftedElev: -0.55 },
  ];
  for (const z of shiftZonesLab) {
    if (z.active && z.kind !== 'FLOOR_DROP') stampRect(gridA, z.x, z.y, z.w, z.h, 1);
  }

  const portalsLab: MegaPortalSwap[] = [
    {
      id: 'lab-east-to-balcony',
      x0: 25.0,
      y0: 15.0,
      x1: 25.4,
      y1: 17.0,
      reqDirX: 0.3,
      targetLayerId: 'lab-A',
      offsetY: -8.0,
      offsetZ: 1.05,
      silent: true,
      telemetryText: 'PORTAL SWAP // GROUND (Y=15..16) -> BALCONY (+1.05M, Y=7..8)',
    },
    {
      id: 'lab-balcony-to-east',
      x0: 25.0,
      y0: 7.0,
      x1: 25.4,
      y1: 9.0,
      reqDirX: 0.3,
      targetLayerId: 'lab-A',
      offsetY: 8.0,
      offsetZ: -1.05,
      silent: true,
      telemetryText: 'PORTAL SWAP // BALCONY (+1.05M) -> GROUND (0.0M)',
    },
  ];

  const termLabToB: MegaTerminal = {
    id: 'term-lab-to-b',
    x: 7,
    y: 21,
    label: 'LAYER SWITCH // ACTIVATE LAB-B BRIDGE',
    header: 'MAP LAB // MEGA-LAYERS DEMO',
    kind: 'LOG',
    unlockLayerId: 'lab-B',
    entries: [
      {
        stamp: 'LAYER // LAB-A -> LAB-B',
        lines: [
          'SWAPPING ACTIVE LAYER TO LAB-B.',
          'THE SW CHASM (-6.0M) IS NOW BRIDGED AT 0.0M.',
          'CROSS THE BRIDGE AND USE THE CYAN CONSOLE TO FLIP BACK TO LAB-A.',
        ],
      },
    ],
  };

  const termLabToA: MegaTerminal = {
    id: 'term-lab-to-a',
    x: 5,
    y: 27,
    label: 'LAYER SWITCH // RESTORE LAB-A',
    header: 'MAP LAB // MEGA-LAYERS RESET',
    kind: 'LOG',
    unlockLayerId: 'lab-A',
    entries: [
      {
        stamp: 'LAYER // LAB-B -> LAB-A',
        lines: ['SWAPPING ACTIVE LAYER BACK TO LAB-A. BRIDGE RETRACTED.'],
      },
    ],
  };

  const terminalsLab = [termLabToB, termLabToA];
  const inscriptionsLabA: DungeonInscription[] = [
    { x: 16, y: 14, kind: 'CRITICAL', text: 'MAP LAB // N: ELEVATION  |  W: BLIND-SPOT SHIFT  |  E: PORTAL  |  SW: LAYER SWAP  |  S: TILE PALETTE' },
    { x: 16, y: 26, kind: 'CRITICAL', text: 'TILE PALETTE (L->R): 1=WALL  4=BH-A  5=VENT  6=TERM  7=LIGHT  8=FRAME  9=BH-B  10=CYAN' },
    { x: 8, y: 16, kind: 'CRITICAL', text: 'WEST BAY // WALK PAST PILLAR, LOOK AWAY, THEN TURN BACK' },
    { x: 23, y: 16, kind: 'CRITICAL', text: 'EAST BAY // WALK INTO DOORWAY TO PORTAL UP TO +1.05M BALCONY' },
  ];
  const inscriptionsLabB: DungeonInscription[] = [
    ...inscriptionsLabA,
    { x: 6, y: 21, kind: 'CRITICAL', text: 'LAYER LAB-B ACTIVE // SW BRIDGE MATERIALIZED' },
  ];

  const layerA: MegaLayerVariant = {
    id: 'lab-A',
    grid: gridA,
    floorH: floorHA,
    ceilH,
    ceilTopH,
    wallH,
    scenery: [],
    terminals: terminalsLab,
    inscriptions: inscriptionsLabA,
    exit: { x: 16, y: 16, label: 'MAP LAB' },
    bulkheads: [],
    shiftZones: shiftZonesLab,
    portalSwaps: portalsLab,
  };

  const layerB: MegaLayerVariant = {
    id: 'lab-B',
    grid: gridA,
    floorH: floorHB,
    ceilH,
    ceilTopH,
    wallH,
    scenery: [],
    terminals: terminalsLab,
    inscriptions: inscriptionsLabB,
    exit: { x: 16, y: 16, label: 'MAP LAB' },
    bulkheads: [],
    shiftZones: shiftZonesLab,
    portalSwaps: portalsLab.map((p) => ({ ...p, targetLayerId: 'lab-B' })),
  };

  return {
    id: 'mega-map-lab',
    title: 'DEV // MAP LAB',
    subtitle: '32x32 GEOMETRY & NON-EUCLIDEAN SANDBOX',
    mode: 'SANDBOX',
    biome: 'CRYPT',
    act: 1,
    grid: gridA,
    floorH: floorHA,
    ceilH,
    ceilTopH,
    wallH,
    wrapAround: false,
    megastructure: true,
    megaDepth: -3,
    megaStyle: 'GALLERY',
    megaLayerId: 'lab-A',
    megaLayers: { 'lab-A': layerA, 'lab-B': layerB },
    shiftZones: shiftZonesLab,
    portalSwaps: portalsLab,
    terminals: terminalsLab,
    bulkheads: [],
    stalkerProfile: 'PASSIVE',
    start: { x: 16, y: 16, dir: 0 },
    exit: { x: 16, y: 16, label: 'MAP LAB' },
    inscriptions: inscriptionsLabA,
    entitySlots: [],
    shrines: [],
    scenery: [],
  };
}
