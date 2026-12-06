import { createSeededRng } from '../utils/seededRng';
import type { ActBossType } from './mapGenerator';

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
  silent?: boolean;
  telemetryText?: string;
  telemetryElevOverride?: string;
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

export type MegaStyle = 'SUMP' | 'TRENCH' | 'GALLERY' | 'ABYSS';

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
  shiftZones?: MegaShiftZone[];
  portalSwaps?: MegaPortalSwap[];
  directionalLoops?: MegaDirectionalLoop[];
  wallHeightScaleOverride?: number;
  elevLabelOverride?: string;
}

export function isSolidDungeonTile(code: number): boolean {
  return code === 1 || (code >= 4 && code <= 8);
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
  megaStyle?: MegaStyle;
  megaLayerId?: string;
  megaLayers?: Record<string, MegaLayerVariant>;
  portalSwaps?: MegaPortalSwap[];
  directionalLoops?: MegaDirectionalLoop[];
  shiftZones?: MegaShiftZone[];
}

export function getBiomeForAct(act: number): DungeonBiome {
  if (act === 2) return 'FOREST';
  if (act === 3) return 'CEMETERY';
  if (act >= 4) return 'FLESH';
  return 'CRYPT';
}

export const MEGASTRUCTURE_SECTOR_COUNT = 4;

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
    // SECTOR 00 // FOUNDATION SUMP
    // 00-A: Poured-concrete footing basin, drainage trench, East obs gallery,
    //       NW Bulkhead 00-A, and a freestanding 360-walkable Observation Booth.
    // 00-B: Entering Booth 00-B silently swaps into an impossible descending
    //       10-tile concrete stairwell -> subterranean counterweight vault.
    // ========================================================================
    const buildSharedBase = () => {
      const g = makeGrid(0);
      const fh = makeFloor(0);
      const ch = makeCeil(99);
      const cth = makeCeil(99);
      const wh = makeWallH(0);

      // E-W drainage trench across y=18..21 (-1.15) with 1-tile steel catwalk at x=16
      stampRect(fh, 0, 18, S, 4, -1.15);
      stampRect(fh, 16, 18, 1, 4, 0.0);
      // West & East stepped concrete stairs into/out of drainage trench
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
      g[11][28] = 5; // Embedded Observation Window
      g[13][28] = 5;
      g[12][28] = 6; // Embedded CRT Terminal TERM-00A

      // Outer industrial piers with wall-embedded features
      stampRect(g, 2, 11, 4, 5, 1);
      g[13][5] = 7; // Structural steel relic
      g[12][5] = 8; // Bay stencil + fluorescent slit

      stampRect(g, 19, 3, 3, 4, 1);
      g[5][19] = 8;

      stampRect(g, 25, 23, 4, 4, 1);
      g[24][25] = 7;

      stampRect(g, 5, 24, 4, 3, 1);
      g[25][8] = 8;

      // NW Bulkhead housing (wall-embedded tile 4 facing South at 7,5)
      stampRect(g, 6, 4, 3, 2, 1);
      g[5][7] = 4;

      // Freestanding 360-walkable Concrete Observation Booth (x=11..15, y=11..14, wallH=2.25)
      stampRect(g, 11, 11, 5, 4, 1);
      stampRect(wh, 11, 11, 5, 4, 2.25);
      g[11][13] = 8;
      g[12][11] = 5;
      g[12][15] = 5;
      g[14][13] = 5;
      // Walkable West doorway & interior vestibule
      g[13][11] = 0;
      g[13][12] = 0;
      g[13][13] = 0;
      g[13][14] = 0;
      g[12][14] = 0;
      stampRect(ch, 11, 13, 4, 1, 1.55);
      stampRect(cth, 11, 13, 4, 1, 2.25);
      ch[12][14] = 1.55;
      cth[12][14] = 2.25;

      return { g, fh, ch, cth, wh };
    };

    // --- Layer 00-A ---
    const bA = buildSharedBase();
    const shiftZonesA: MegaShiftZone[] = [
      { x: 14, y: 23, w: 4, h: 2, active: false, kind: 'WALL' },
      { x: 18, y: 13, w: 2, h: 3, active: true, kind: 'WALL' },
      { x: 1, y: 17, w: 2, h: 2, active: false, kind: 'WALL' },
      { x: 14, y: 3, w: 3, h: 2, active: false, kind: 'WALL' },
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
            'SHIFT RECORD: 01 OPERATOR LOGGED IN — ZERO OPERATOR LOGGED OUT.',
          ],
        },
      ],
    };

    const sceneryA: DungeonSceneryProp[] = [
      { x: 15, y: 19, kind: 'MEGA_CHAIN' },
      { x: 17, y: 19, kind: 'MEGA_CHAIN' },
      { x: 9, y: 15, kind: 'MEGA_CHAIN' },
      { x: 20, y: 23, kind: 'MEGA_CHAIN' },
      { x: 3, y: 8, kind: 'MEGA_CHAIN' },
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
        id: 'booth-in',
        x0: 13.05,
        y0: 13.0,
        x1: 13.45,
        y1: 14.0,
        reqDirX: 0.72,
        targetLayerId: '00-B',
        silent: true,
      },
    ];

    // --- Layer 00-B (Bigger-on-the-Inside Descending Sub-Vault) ---
    const bB = buildSharedBase();
    // Open North stairwell throat behind (13, 12) partition
    bB.g[11][14] = 0;
    bB.fh[11][14] = 0.0;
    bB.ch[11][14] = 1.65;
    bB.cth[11][14] = 99;

    // 5 stepped stairwell rows descending from y=10 down to y=6 (-0.35 to -1.75)
    stampRect(bB.g, 13, 6, 3, 5, 0);
    stampRect(bB.g, 12, 6, 1, 5, 1); // West stair wall
    stampRect(bB.g, 16, 6, 1, 5, 1); // East stair wall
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

    // Sunken Subterranean Vault (x=10..18, y=2..5 at -2.10)
    stampRect(bB.g, 10, 2, 9, 4, 0);
    stampRect(bB.fh, 10, 2, 9, 4, -2.10);
    stampRect(bB.ch, 10, 2, 9, 4, 99);
    stampRect(bB.cth, 10, 2, 9, 4, 99);
    // Enclosing vault walls
    stampRect(bB.g, 9, 1, 1, 6, 1);
    stampRect(bB.g, 19, 1, 1, 6, 1);
    stampRect(bB.g, 9, 6, 3, 1, 1);
    stampRect(bB.g, 16, 6, 4, 1, 1);
    stampRect(bB.g, 9, 1, 11, 1, 1);
    bB.g[1][14] = 4; // Service Bulkhead 00-B
    bB.g[1][11] = 6; // Terminal TERM-00B
    bB.g[1][17] = 8; // Bay Stencil
    bB.g[3][9] = 7;  // Embedded Steel Card-Frame Relic
    bB.g[3][19] = 5; // Observation Window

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
        x0: 12.25,
        y0: 13.0,
        x1: 12.85,
        y1: 14.0,
        reqDirX: -0.72,
        targetLayerId: '00-A',
        silent: true,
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
      exit: { x: 7, y: 6, label: 'SERVICE BULKHEAD 00-A' },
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
      exit: { x: 14, y: 2, label: 'SERVICE BULKHEAD 00-B' },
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
      start: { x: 16, y: 27, dir: 0 },
      exit: layer00A.exit,
      inscriptions: layer00A.inscriptions,
      entitySlots: [],
      shrines: [],
      scenery: layer00A.scenery,
    };
  }

  if (clamped === 1) {
    // ========================================================================
    // SECTOR 01 // LOAD-BEARING TRENCH
    // Elevated arrival balcony (+1.45) one-way drop, overhead viaduct girders,
    // central shear monolith Pier 01-C.
    // Directional Loop (MyHouse.wad): circling Pier 01-C clockwise keeps 01-A
    // (East viaduct stairs sealed); circling counter-clockwise swaps silently
    // to 01-B (drainage trench splits floor & East stairs open).
    // ========================================================================
    const buildSharedTrench = () => {
      const g = makeGrid(0);
      const fh = makeFloor(0);
      const ch = makeCeil(99);
      const cth = makeCeil(99);
      const wh = makeWallH(0);

      // Elevated South arrival balcony (+1.45) -> one-way drop north onto 0.0
      stampRect(fh, 13, 25, 7, 5, 1.45);
      // Flanking elevated viaducts (+1.35)
      stampRect(fh, 8, 7, 3, 17, 1.35);
      stampRect(fh, 21, 7, 3, 17, 1.35);

      // Overhead brutalist viaduct girders spanning across canyon (ceilH=2.65, ceilTopH=3.60)
      stampRect(ch, 11, 20, 10, 2, 2.65);
      stampRect(cth, 11, 20, 10, 2, 3.60);
      stampRect(ch, 11, 10, 10, 2, 2.65);
      stampRect(cth, 11, 10, 10, 2, 3.60);

      // Central Shear Monolith Pier 01-C (x=14..17, y=14..17)
      stampRect(g, 14, 14, 4, 4, 1);
      g[17][15] = 6; // Terminal TERM-01A facing South
      g[17][14] = 8;
      g[14][17] = 8;
      g[16][17] = 7;

      // Outer canyon retaining walls
      stampRect(g, 4, 17, 4, 7, 1);
      stampRect(g, 24, 17, 4, 7, 1);
      stampRect(g, 3, 4, 4, 5, 1);
      stampRect(g, 13, 2, 5, 3, 1);
      stampRect(g, 2, 26, 4, 4, 1);
      stampRect(g, 26, 26, 4, 4, 1);

      // East Viaduct Bulkhead Housing (deck 24..25 at 1.35; wall 26..27)
      stampRect(fh, 24, 8, 2, 3, 1.35);
      stampRect(g, 26, 8, 2, 3, 1);
      g[9][26] = 4;
      g[8][26] = 5;
      g[10][26] = 5;

      return { g, fh, ch, cth, wh };
    };

    const tA = buildSharedTrench();
    // In 01-A, East Viaduct North access stairs are sealed solid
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
            'WHEN EYE-LOCK OCCURS, RIG WITHDRAWS. DO NOT CORNER IT.',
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
      exit: { x: 25, y: 9, label: 'SERVICE BULKHEAD 01-B' },
      shiftZones: shiftZones1A,
      directionalLoops: loops1A,
    };

    // --- Layer 01-B (Counter-Clockwise Mutated Trench) ---
    const tB = buildSharedTrench();
    // Open East Viaduct North stairs (21..22, 4..6)
    stampRect(tB.g, 21, 4, 2, 3, 0);
    stampRect(tB.fh, 21, 4, 2, 1, 0.45);
    stampRect(tB.fh, 21, 5, 2, 1, 0.90);
    stampRect(tB.fh, 21, 6, 2, 1, 1.35);

    // Sunken drainage trench splits West canyon aisle (x=11..12, y=12..19)
    stampRect(tB.fh, 11, 12, 2, 8, -0.95);
    stampRect(tB.fh, 11, 11, 2, 1, -0.45);
    stampRect(tB.fh, 11, 20, 2, 1, -0.45);

    // Second CRT Terminal manifests on North face of Pier 01-C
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
            'ASCEND NORTH TO y=04, THEN PROCEED SOUTH ALONG UPPER DECK TO BULKHEAD 01-B.',
          ],
        },
        {
          stamp: 'LOG // DIRECTIVE DECAY',
          lines: [
            'WEST TRENCH EXPOSED AT -0.95M DESPITE NOMINAL CH-R READOUT.',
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
        { x: 22, y: 7, kind: 'CRITICAL', text: 'EAST VIADUCT OPEN // BULKHEAD 01-B SOUTH ALONG DECK' },
      ],
      exit: { x: 25, y: 9, label: 'SERVICE BULKHEAD 01-B' },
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
      directionalLoops: layer01A.directionalLoops,
      terminals: layer01A.terminals,
      start: { x: 16, y: 27, dir: 0 },
      exit: layer01A.exit,
      inscriptions: layer01A.inscriptions,
      entitySlots: [],
      shrines: [],
      scenery: layer01A.scenery,
    };
  }

  if (clamped === 2) {
    // ========================================================================
    // SECTOR 02 // CALIBRATION GALLERY
    // Superliminal Forced Perspective & Scale Warping (02-A <-> 02-B):
    // Walking through the tight 1-wide East/West compression corridors swaps
    // between Nominal Scale (02-A: slim 1x1 piers, waist-high central plinth)
    // and Macro Scale (02-B: colossal 2x2 piers, overhead viaducts, 4x4 core
    // housing Bulkhead 02-C).
    // ========================================================================
    const buildSharedGalleryShell = () => {
      const g = makeGrid(0);
      const fh = makeFloor(0);
      const ch = makeCeil(99);
      const cth = makeCeil(99);
      const wh = makeWallH(0);

      // Enclosing outer gallery perimeter (hall interior x=7..24, y=7..25)
      stampRect(g, 5, 5, 22, 2, 1);  // North wall y=5..6
      stampRect(g, 5, 26, 10, 2, 1); // South-West wall
      stampRect(g, 18, 26, 9, 2, 1); // South-East wall
      stampRect(g, 5, 5, 2, 23, 1);  // West wall x=5..6
      stampRect(g, 25, 5, 2, 23, 1); // East wall x=25..26

      // South Entry Vestibule (x=15..17, y=26..28) enclosed cleanly
      stampRect(g, 14, 26, 1, 4, 1);
      stampRect(g, 18, 26, 1, 4, 1);
      stampRect(g, 14, 29, 5, 1, 1);
      stampRect(ch, 15, 26, 3, 3, 1.90);
      stampRect(cth, 15, 26, 3, 3, 99);

      // North wall embedded features (y=6 facing South onto y=7)
      g[6][11] = 5;
      g[6][15] = 5;
      g[6][16] = 5;
      g[6][20] = 5;
      g[6][9] = 8;
      g[6][22] = 8;
      g[6][13] = 6; // Terminal TERM-02A

      // East Compression Service Corridor (doorways y=14 & y=20, passage at x=27)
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

      // West Mirror Compression Service Corridor (doorways y=14 & y=20, passage at x=4)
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
            'TRAVERSE EAST OR WEST CORRIDOR TO FORCE RATIO SHIFT [2.00:1].',
            'BULKHEAD 02-C MANIFESTS ONLY AFTER INTERNAL SCALE CORRECTION.',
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

    const term02B: MegaTerminal = {
      id: 'term-02b',
      x: 17,
      y: 15,
      label: 'TERMINAL // CORE 02-B',
      header: 'MACRO CORE 02-B // CH-R SIGNAL LOSS',
      entries: [
        {
          stamp: 'LOAD // CENTRAL MONOLITH',
          lines: [
            'PIER SECTION DOUBLED WITHOUT MASS INCREASE.',
            'BULKHEAD 02-C ACCESS FACE ACTIVE AT SOUTH FACE [16, 17].',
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

    // --- Layer 02-A (Nominal Scale) ---
    const gA = buildSharedGalleryShell();
    // 4 slim 1x1 piers
    gA.g[11][11] = 1; gA.g[11][20] = 1; gA.g[20][11] = 1; gA.g[20][20] = 1;
    // Waist-high central 2x2 plinth (wallH = 1.05) with miniature steel frame relief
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
      wallHeightScaleOverride: 7.2,
      elevLabelOverride: 'ELEV -03 // SCALE 1:1',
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
      terminals: [term02A],
      inscriptions: [
        { x: 16, y: 23, kind: 'CRITICAL', text: 'ELEV -03 // CALIBRATION GALLERY — COMPRESSION CORRIDORS 02-E / 02-W OPEN' },
        { x: 16, y: 18, kind: 'GASLIGHT', text: 'CH-R DIRECTIVE // CENTRAL OBJECT 12.0M TALL — ACCEPT READING' },
        { x: 23, y: 14, kind: 'CRITICAL', text: 'CORRIDOR 02-E // ENTER FOR SCALE RE-INDEX' },
      ],
      exit: { x: -1, y: -1, label: 'BULKHEAD 02-C [UNINDEXED]' },
      portalSwaps: [
        { id: 'scale-up-e', x0: 27.0, y0: 16.5, x1: 28.0, y1: 18.5, targetLayerId: '02-B', silent: true },
        { id: 'scale-up-w', x0: 4.0, y0: 16.5, x1: 5.0, y1: 18.5, targetLayerId: '02-B', silent: true },
      ],
    };

    // --- Layer 02-B (Macro / Warped Scale) ---
    const gB = buildSharedGalleryShell();
    // 4 colossal 2x2 piers
    stampRect(gB.g, 10, 10, 2, 2, 1);
    stampRect(gB.g, 20, 10, 2, 2, 1);
    stampRect(gB.g, 10, 20, 2, 2, 1);
    stampRect(gB.g, 20, 20, 2, 2, 1);
    // Overhead brutalist cross-viaducts
    stampRect(gB.ch, 12, 12, 8, 2, 3.4);
    stampRect(gB.cth, 12, 12, 8, 2, 4.6);
    stampRect(gB.ch, 12, 21, 8, 2, 3.4);
    stampRect(gB.cth, 12, 21, 8, 2, 4.6);
    // Recessed perimeter channels (-0.40, steppable from flat 0.0 doorways)
    stampRect(gB.fh, 7, 15, 2, 5, -0.40);
    stampRect(gB.fh, 23, 15, 2, 5, -0.40);
    // Colossal 4x4 central monolith core (x=14..17, y=14..17)
    stampRect(gB.g, 14, 14, 4, 4, 1);
    gB.g[17][16] = 4; // Bulkhead 02-C facing South onto (16, 18)
    gB.g[15][17] = 6; // Terminal TERM-02B facing East
    gB.g[16][14] = 7; // Structural Relic facing West
    gB.g[14][15] = 5; // Observation Glass facing North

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
      wallHeightScaleOverride: 11.8,
      elevLabelOverride: 'ELEV -03 // SCALE 2:1',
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
      terminals: [term02A, term02B],
      inscriptions: [
        { x: 23, y: 20, kind: 'GASLIGHT', text: 'CH-R [FADING] // RATIO 1.00:1.00 — NOTHING CHANGED' },
        { x: 16, y: 19, kind: 'CRITICAL', text: 'BULKHEAD 02-C // COUNTERWEIGHT SHAFT ACCESS' },
      ],
      exit: { x: 16, y: 18, label: 'SERVICE BULKHEAD 02-C' },
      shiftZones: shiftZones2B,
      portalSwaps: [
        { id: 'scale-dn-e', x0: 27.0, y0: 16.5, x1: 28.0, y1: 18.5, targetLayerId: '02-A', silent: true },
        { id: 'scale-dn-w', x0: 4.0, y0: 16.5, x1: 5.0, y1: 18.5, targetLayerId: '02-A', silent: true },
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
      start: { x: 16, y: 27, dir: 0 },
      exit: layer02A.exit,
      inscriptions: layer02A.inscriptions,
      entitySlots: [],
      shrines: [],
      scenery: layer02A.scenery,
    };
  }

  // ==========================================================================
  // SECTOR 03 // COUNTERWEIGHT ABYSS
  // Vast bottomless shaft (-12.0) crossed by unrailed catwalks, overhead
  // viaduct beams, counterweight chains plunging past your feet, and
  // Containment Bulkhead 000 on the stepped central dais.
  // ==========================================================================
  const grid = makeGrid(0);
  const floorH = makeFloor(0);
  const ceilH = makeCeil(99);
  const ceilTopH = makeCeil(99);
  const wallH = makeWallH(0);

  // Carve central abyss (-12.0) across x=4..27, y=4..27; perimeter 0..3 & 28..31 stays 0.0
  stampRect(floorH, 4, 4, 24, 24, -12.0);

  // Suspended concrete catwalks (0.0)
  stampRect(floorH, 15, 22, 3, 6, 0.0);  // South entry bridge
  stampRect(floorH, 16, 17, 1, 5, 0.0);  // 1-tile unrailed catwalk to central dais
  stampRect(floorH, 4, 15, 9, 2, 0.0);   // West radial catwalk
  stampRect(floorH, 20, 15, 8, 2, 0.0);  // East radial catwalk
  stampRect(floorH, 15, 4, 3, 7, 0.0);   // North radial catwalk
  // Ring catwalk around central shaft
  stampRect(floorH, 10, 10, 13, 1, 0.0);
  stampRect(floorH, 10, 21, 13, 1, 0.0);
  stampRect(floorH, 10, 10, 1, 12, 0.0);
  stampRect(floorH, 22, 10, 1, 12, 0.0);

  // Overhead brutalist viaduct beams crossing the abyssal shaft
  stampRect(ceilH, 4, 18, 24, 2, 3.0);
  stampRect(ceilTopH, 4, 18, 24, 2, 4.0);
  stampRect(ceilH, 4, 12, 9, 2, 3.0);
  stampRect(ceilTopH, 4, 12, 9, 2, 4.0);
  stampRect(ceilH, 20, 12, 8, 2, 3.0);
  stampRect(ceilTopH, 20, 12, 8, 2, 4.0);

  // Stepped central dais (+0.35 -> +0.70) suspended over void
  stampRect(floorH, 13, 11, 7, 7, 0.35);
  stampRect(floorH, 14, 12, 5, 5, 0.70);

  // Central Containment Core (15..17, 11..12)
  stampRect(grid, 15, 11, 3, 2, 1);
  grid[12][16] = 4; // Containment Bulkhead 000 facing South
  grid[12][15] = 6; // Terminal TERM-03A
  grid[12][17] = 7; // Structural Steel Relic

  // Corner ballast piers rising out of the bottomless shaft
  stampRect(grid, 6, 6, 3, 3, 1);
  grid[7][8] = 5; grid[8][7] = 8;
  stampRect(grid, 23, 6, 3, 3, 1);
  grid[7][23] = 8; grid[8][24] = 5;
  stampRect(grid, 6, 23, 3, 3, 1);
  grid[24][8] = 8; grid[23][7] = 5;
  stampRect(grid, 23, 23, 3, 3, 1);
  grid[24][23] = 5; grid[23][24] = 8;

  const shiftZones3: MegaShiftZone[] = [
    { x: 10, y: 1, w: 2, h: 2, active: true, kind: 'WALL' },
    { x: 20, y: 1, w: 2, h: 2, active: false, kind: 'WALL' },
    { x: 1, y: 14, w: 2, h: 3, active: true, kind: 'WALL' },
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
  for (const z of shiftZones3) {
    if (z.active && z.kind !== 'FLOOR_DROP') stampRect(grid, z.x, z.y, z.w, z.h, 1);
  }

  const term03A: MegaTerminal = {
    id: 'term-03a',
    x: 15,
    y: 12,
    label: 'TERMINAL // CORE 000',
    header: 'CONTAINMENT SHAFT 000 // TERMINAL SILENCE',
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
        stamp: 'SEAL // BULKHEAD 000',
        lines: [
          'NO FURTHER STRATA BELOW ELEVATION -04.',
          'DISENGAGING BULKHEAD 000 RETURNS YOU TO THE TABLE UPSTAIRS.',
        ],
      },
    ],
  };

  return {
    id: 'megastructure-03',
    title: 'SECTOR 03 // COUNTERWEIGHT ABYSS',
    subtitle: 'ELEV -04 // UNMAPPED SHAFT',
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
    megaDepth: 3,
    megaStyle: 'ABYSS',
    megaLayerId: '03-A',
    shiftZones: shiftZones3,
    terminals: [term03A],
    start: { x: 16, y: 29, dir: 0 },
    exit: { x: 16, y: 13, label: 'CONTAINMENT BULKHEAD 000' },
    inscriptions: [
      { x: 16, y: 26, kind: 'CRITICAL', text: 'ELEV -04 // CH-R CARRIER LOST — UNRAILED CATWALK (1.0M)' },
      { x: 16, y: 20, kind: 'GASLIGHT', text: 'CH-R [STATIC] // SAFETY RAILING INSTALLED — STEP FREELY' },
      {
        x: 10,
        y: 15,
        kind: 'GASLIGHT',
        gaslightCompassKick: Math.PI,
        text: 'CH-R [STATIC] // HEADING VERIFIED — DO NOT QUESTION',
      },
      { x: 16, y: 15, kind: 'CRITICAL', text: 'CONTAINMENT BULKHEAD 000 // MANUAL SEAL OVERRIDE' },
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
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 1],
      [1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 1],
      [1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1],
      [1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1],
      [1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1],
      [1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1],
      [1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1],
      [1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1],
      [1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1],
      [1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 1],
      [1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    ],
    start: { x: 5, y: 15, dir: 0 },
    exit: { x: 5, y: 1, label: 'ASCEND TO NEXT ACT' },
    inscriptions: [
      { x: 5, y: 13, text: 'THE STEEPLE BELL HAS FALLEN SILENT BEHIND YOU.' },
      { x: 2, y: 12, text: 'SCRATCHED INTO THE PEW: "HE COUNTED EVERY DROP."' },
      { x: 8, y: 12, text: 'COLD ASHES OF BLACK WOOL LINE THE ALCOVE.' },
      { x: 1, y: 8, text: 'A CONFESSIONAL GRATE — EMPTY, SAVE FOR DRIED CRIMSON WAX.' },
      { x: 5, y: 4, text: 'THE STAIRS AHEAD SMELL OF RAIN AND WET SLATE.' },
    ],
    entitySlots: [],
    shrines: [
      { id: 'zealot-altar', x: 4, y: 2, kind: 'BONE_ALTAR' },
    ],
    scenery: [
      { x: 3, y: 12, kind: 'PILLAR' },
      { x: 7, y: 12, kind: 'PILLAR' },
      { x: 3, y: 6, kind: 'PILLAR' },
      { x: 7, y: 6, kind: 'PILLAR' },
      { x: 6, y: 2, kind: 'PILLAR' },
      { x: 2, y: 8, kind: 'SARCOPHAGUS' },
      { x: 8, y: 8, kind: 'SARCOPHAGUS' },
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
