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
  customLights?: Array<{
    x: number;
    y: number;
    r: number;
    g: number;
    b: number;
    radius: number;
    intensity: number;
  }>;
}

export function isSolidDungeonTile(code: number): boolean {
  return code === 1 || (code >= 4 && code <= 12);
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
    // SECTOR 00 // ERROR 803: UNDEFINED STATE (ABYSS, PASSIVE)
    // 00-BLANK:    Isolated spawn pad over open abyss during Error 803 boot.
    // 00-A:        Loaded abyss platform -> bridge -> main deck -> stairs -> Access Terminal.
    // 00-UNLOCKED: Post-SysAdmin spoof; freestanding concrete building materializes
    //              behind the player on the main platform with North doorway portal.
    // 00-B:        Bigger-on-the-inside descending stairwell dropping to -2.10m
    //              sub-vault housing Descent Bulkhead 00-B (to Sector 01).
    // ========================================================================
    const buildVoidBase = () => {
      const g = makeGrid(0);
      const fh = makeFloor(-12.0);
      const ch = makeCeil(99);
      const cth = makeCeil(99);
      const wh = makeWallH(0);
      // Spawn pad (5x5 concrete slab over abyss, shared across all exterior layers)
      stampRect(fh, 14, 24, 5, 5, 0.0);
      return { g, fh, ch, cth, wh };
    };

    const buildLoadedExterior = (includeBuilding: boolean) => {
      const base = buildVoidBase();
      const { g, fh, ch, cth, wh } = base;

      // Narrow 3-tile bridge stretching North across the abyss (x=15..17, y=19..23)
      stampRect(fh, 15, 19, 3, 5, 0.0);

      // Wide central concrete platform over abyss (x=11..21, y=10..18)
      stampRect(fh, 11, 10, 11, 9, 0.0);

      // North stairs climbing up from main platform to Access Terminal dais
      stampRect(fh, 15, 9, 3, 1, 0.35);
      stampRect(fh, 15, 8, 3, 1, 0.70);
      stampRect(fh, 15, 7, 3, 1, 1.05);

      // Raised Access Terminal dais (x=13..19, y=4..6, +1.25m)
      stampRect(fh, 13, 4, 7, 3, 1.25);

      // Terminal console housing on North rim of dais (x=15..17, y=3)
      stampRect(fh, 15, 3, 3, 1, 1.25);
      g[3][15] = 5;
      g[3][16] = 6; // TERM-00-SYSADMIN (faces South toward player)
      g[3][17] = 5;
      wh[3][15] = 2.65;
      wh[3][16] = 2.65;
      wh[3][17] = 2.65;

      // Freestanding 360-walkable concrete building on main platform (x=14..18, y=13..16)
      if (includeBuilding) {
        stampRect(g, 14, 13, 5, 4, 1);
        stampRect(wh, 14, 13, 5, 4, 2.45);
        // Architectural accents on exterior facades
        g[13][15] = 5;
        g[13][17] = 5;
        g[14][14] = 5;
        g[15][14] = 8;
        g[14][18] = 5;
        g[15][18] = 8;
        g[16][16] = 5;
        // Open North doorway + tight vestibule recess (x=16, y=13..15)
        g[13][16] = 0;
        g[14][16] = 0;
        g[15][16] = 0;
        ch[13][16] = 1.75;
        cth[13][16] = 2.45;
        ch[14][16] = 1.75;
        cth[14][16] = 2.45;
        ch[15][16] = 1.75;
        cth[15][16] = 2.45;
      }

      return base;
    };

    const term00SysAdmin: MegaTerminal = {
      id: 'term-00-sysadmin',
      x: 16,
      y: 3,
      label: 'ACCESS TERMINAL // SYSADMIN',
      header: 'SECTOR 00 // ACCESS TERMINAL [ERROR 803]',
      kind: 'RELAY_LOCK',
      relayId: 'sysadmin-00',
      entries: [
        {
          stamp: 'FAULT // ERROR 803',
          lines: [
            'SECTOR GEOMETRY TABLE: UNDEFINED STATE [RECOVERY FALLBACK LOADED].',
            'DESCENT BULKHEAD INTERLOCK: LOCKED [SYSADMIN CREDENTIAL REQUIRED].',
            'SPOOF LOCAL SYSADMIN TOKEN TO RELEASE LOWER SECTOR ACCESS.',
          ],
        },
        {
          stamp: 'TRACE // SOCKET 00',
          lines: [
            'LOCAL UPLINK HANDSHAKE: INCOMPLETE.',
            'BULKHEAD 00-B ROUTE: PENDING GEOMETRY RESOLUTION.',
          ],
        },
      ],
    };

    const sceneryLoaded: DungeonSceneryProp[] = [
      // Chains hanging in the void flanking the abyss bridge
      { x: 13, y: 21, kind: 'MEGA_CHAIN' },
      { x: 19, y: 21, kind: 'MEGA_CHAIN' },
      { x: 10, y: 14, kind: 'MEGA_CHAIN' },
      { x: 22, y: 14, kind: 'MEGA_CHAIN' },
    ];

    // --- Layer 00-BLANK (Initial spawn during Error 803 glitch cutscene) ---
    const bBlank = buildVoidBase();
    const layer00Blank: MegaLayerVariant = {
      id: '00-BLANK',
      grid: bBlank.g,
      floorH: bBlank.fh,
      ceilH: bBlank.ch,
      ceilTopH: bBlank.cth,
      wallH: bBlank.wh,
      scenery: [],
      terminals: [],
      inscriptions: [],
      exit: { x: -1, y: -1, label: '' },
      bulkheads: [],
      shiftZones: [],
      portalSwaps: [],
      elevLabelOverride: 'ERR 803 // UNDEFINED',
    };

    // --- Layer 00-A (Loaded bridge, main platform, stairs, Access Terminal) ---
    const bA = buildLoadedExterior(false);
    const layer00A: MegaLayerVariant = {
      id: '00-A',
      grid: bA.g,
      floorH: bA.fh,
      ceilH: bA.ch,
      ceilTopH: bA.cth,
      wallH: bA.wh,
      scenery: sceneryLoaded,
      terminals: [term00SysAdmin],
      inscriptions: [],
      exit: { x: -1, y: -1, label: '' },
      bulkheads: [],
      shiftZones: [],
      portalSwaps: [],
      elevLabelOverride: 'ERR 803 // SECTOR 00',
    };

    // --- Layer 00-UNLOCKED (Building materialized behind player on main platform) ---
    const bUnlocked = buildLoadedExterior(true);
    const portalSwapsUnlocked: MegaPortalSwap[] = [
      {
        id: 'booth-00-in',
        x0: 16.0,
        y0: 13.8,
        x1: 17.0,
        y1: 14.2,
        targetLayerId: '00-B',
        silent: true,
        visualPlane: {
          axis: 'Y',
          coord: 14,
          minSpan: 16,
          maxSpan: 17,
          dir: 1,
          apertureMinZ: 0.0,
          apertureMaxZ: 1.75,
        },
        exitPlane: {
          axis: 'Y',
          coord: 14,
          minSpan: 16,
          maxSpan: 17,
          dir: 1,
        },
      },
    ];

    const layer00Unlocked: MegaLayerVariant = {
      id: '00-UNLOCKED',
      grid: bUnlocked.g,
      floorH: bUnlocked.fh,
      ceilH: bUnlocked.ch,
      ceilTopH: bUnlocked.cth,
      wallH: bUnlocked.wh,
      scenery: sceneryLoaded,
      terminals: [term00SysAdmin],
      inscriptions: [],
      exit: { x: -1, y: -1, label: '' },
      bulkheads: [],
      shiftZones: [],
      portalSwaps: portalSwapsUnlocked,
      elevLabelOverride: 'ERR 803 // BULKHEAD OPEN',
    };

    // --- Layer 00-B (Bigger-on-the-Inside Non-Euclidean Stairwell & Bulkhead Vault) ---
    const bB = buildLoadedExterior(true);

    // Threshold + entry vestibule (x=16, y=13..14) framed by walls at x=15,17
    bB.g[13][16] = 0;
    bB.fh[13][16] = 0.0;
    bB.ch[13][16] = 1.75;
    bB.cth[13][16] = 2.45;

    bB.g[14][16] = 0;
    bB.fh[14][16] = 0.0;
    bB.ch[14][16] = 1.75;
    bB.cth[14][16] = 99;
    bB.g[14][15] = 1;
    bB.g[14][17] = 1;
    bB.wh[14][15] = 0;
    bB.wh[14][17] = 0;

    // 3-tile-wide impossible descending stairwell stretching South (x=15..17, y=15..20)
    stampRect(bB.g, 14, 15, 5, 6, 0);
    stampRect(bB.g, 14, 15, 1, 6, 1);
    stampRect(bB.g, 18, 15, 1, 6, 1);
    stampRect(bB.wh, 14, 15, 1, 6, 0);
    stampRect(bB.wh, 18, 15, 1, 6, 0);
    stampRect(bB.fh, 14, 15, 1, 6, -2.10);
    stampRect(bB.fh, 18, 15, 1, 6, -2.10);

    const stairSpecs: Array<[number, number, number]> = [
      [15, -0.35, 2.00],
      [16, -0.70, 2.35],
      [17, -1.05, 2.80],
      [18, -1.40, 3.40],
      [19, -1.75, 4.20],
      [20, -2.10, 99],
    ];
    for (const [sy, elev, ce] of stairSpecs) {
      stampRect(bB.fh, 15, sy, 3, 1, elev);
      stampRect(bB.ch, 15, sy, 3, 1, ce);
      stampRect(bB.cth, 15, sy, 3, 1, 99);
    }

    // Subterranean bulkhead vault at bottom of stairs (x=13..19, y=21..25, floorH=-2.10)
    stampRect(bB.g, 12, 20, 9, 7, 1);
    stampRect(bB.wh, 12, 20, 9, 7, 0);
    stampRect(bB.fh, 12, 20, 9, 7, -2.10);
    stampRect(bB.g, 15, 20, 3, 1, 0); // stair exit opening into vault
    stampRect(bB.g, 13, 21, 7, 5, 0);
    stampRect(bB.ch, 13, 21, 7, 5, 99);
    stampRect(bB.cth, 13, 21, 7, 5, 99);

    // Vault accents + Descent Bulkhead 00-B on South wall (16, 26)
    bB.g[26][15] = 5;
    bB.g[26][16] = 9; // DESCENT BULKHEAD 00-B
    bB.g[26][17] = 5;
    bB.g[23][12] = 7;
    bB.g[23][20] = 8;

    const bh00B: MegaBulkhead = {
      id: 'bh-00b',
      x: 16,
      y: 25,
      wallX: 16,
      wallY: 26,
      label: 'BULKHEAD 00-B // SECTOR 01 DESCENT',
      role: 'DESCENT_B',
      targetDepth: 1,
      targetSpawn: { x: 16, y: 27, dir: 0 },
    };

    const sceneryB: DungeonSceneryProp[] = [
      { x: 14, y: 23, kind: 'MEGA_CHAIN' },
      { x: 18, y: 23, kind: 'MEGA_CHAIN' },
    ];

    const portalSwapsB: MegaPortalSwap[] = [
      {
        id: 'booth-00-out',
        x0: 16.0,
        y0: 13.8,
        x1: 17.0,
        y1: 14.2,
        targetLayerId: '00-UNLOCKED',
        silent: true,
        visualPlane: {
          axis: 'Y',
          coord: 14,
          minSpan: 16,
          maxSpan: 17,
          dir: -1,
          apertureMinZ: 0.0,
          apertureMaxZ: 1.75,
        },
        exitPlane: {
          axis: 'Y',
          coord: 14,
          minSpan: 16,
          maxSpan: 17,
          dir: -1,
        },
      },
    ];

    const layer00B: MegaLayerVariant = {
      id: '00-B',
      grid: bB.g,
      floorH: bB.fh,
      ceilH: bB.ch,
      ceilTopH: bB.cth,
      wallH: bB.wh,
      scenery: sceneryB,
      terminals: [],
      inscriptions: [],
      exit: { x: bh00B.x, y: bh00B.y, label: bh00B.label },
      bulkheads: [bh00B],
      shiftZones: [],
      portalSwaps: portalSwapsB,
      elevLabelOverride: 'ELEV -02.1 // DESCENT SHAFT',
    };

    return {
      id: 'megastructure-00',
      title: 'SECTOR 00 // ERROR 803: UNDEFINED STATE',
      subtitle: 'ERR 803 // UNDEFINED STATE',
      mode: 'SANDBOX',
      biome: 'CRYPT',
      act: 1,
      grid: layer00Blank.grid,
      floorH: layer00Blank.floorH,
      ceilH: layer00Blank.ceilH,
      ceilTopH: layer00Blank.ceilTopH,
      wallH: layer00Blank.wallH,
      wrapAround: false,
      megastructure: true,
      megaDepth: 0,
      megaStyle: 'ABYSS',
      megaLayerId: '00-BLANK',
      megaLayers: {
        '00-BLANK': layer00Blank,
        '00-A': layer00A,
        '00-UNLOCKED': layer00Unlocked,
        '00-B': layer00B,
      },
      shiftZones: [],
      portalSwaps: [],
      terminals: [],
      bulkheads: [],
      stalkerProfile: 'PASSIVE',
      start: { x: 16, y: 26, dir: 0 },
      ascentStart: { x: 16, y: 26, dir: 0 },
      exit: layer00Blank.exit,
      inscriptions: [],
      entitySlots: [],
      shrines: [],
      scenery: [],
    };
  }

  if (clamped === 1) {
    // ========================================================================
    // SECTOR 01 // SPATIAL LOOP (TRENCH, PASSIVE)
    // 01-ENTRY: Spawn in South arrival hall; entering central hub arms 01-L0.
    // 01-L0:    All 4 tight 1-tile corridors (N/S/E/W) loop back into the hub.
    // 01-L1:    After Loop 1 (silent).
    // 01-L2:    After Loop 2 (silent). Next loop renders 01-L3 terminal ahead.
    // 01-L3:    After Loop 3. Central Access Terminal materializes at (16, 16).
    // 01-OPEN:  Post-override. North corridor wrap breaks, exposing Bulkhead 01-B.
    // ========================================================================
    const buildSpatialLoopBase = (includeTerminal: boolean, includeBulkhead: boolean) => {
      const g = makeGrid(1);
      const fh = makeFloor(0.0);
      const ch = makeCeil(99);
      const cth = makeCeil(99);
      const wh = makeWallH(0);

      // Central vaulted hub (7x7: x=13..19, y=13..19, ceilH=4.20)
      stampRect(g, 13, 13, 7, 7, 0);
      stampRect(ch, 13, 13, 7, 7, 4.20);
      stampRect(cth, 13, 13, 7, 7, 99);

      // South arrival / loop corridor (1-tile wide: x=16, y=20..28, ceilH=2.35)
      stampRect(g, 16, 20, 1, 9, 0);
      stampRect(ch, 16, 20, 1, 9, 2.35);
      stampRect(cth, 16, 20, 1, 9, 99);

      // North corridor (1-tile wide: x=16, y=5..12, ceilH=2.35)
      stampRect(g, 16, 5, 1, 8, 0);
      stampRect(ch, 16, 5, 1, 8, 2.35);
      stampRect(cth, 16, 5, 1, 8, 99);

      // East corridor (1-tile wide: x=20..27, y=16, ceilH=2.35)
      stampRect(g, 20, 16, 8, 1, 0);
      stampRect(ch, 20, 16, 8, 1, 2.35);
      stampRect(cth, 20, 16, 8, 1, 99);

      // West corridor (1-tile wide: x=5..12, y=16, ceilH=2.35)
      stampRect(g, 5, 16, 8, 1, 0);
      stampRect(ch, 5, 16, 8, 1, 2.35);
      stampRect(cth, 5, 16, 8, 1, 99);

      // Hub mouth framing & corner stencil landmarks
      g[12][15] = 5; g[12][17] = 5;
      g[20][15] = 5; g[20][17] = 5;
      g[15][12] = 5; g[17][12] = 5;
      g[15][20] = 5; g[17][20] = 5;
      g[12][13] = 8; g[12][19] = 8;
      g[20][13] = 8; g[20][19] = 8;

      // Sealed arrival bulkhead framing behind spawn (non-interactive)
      g[28][15] = 5;
      g[28][17] = 5;
      g[29][16] = 8;

      // Phase-aligned alternating corridor wall ribs (seamless across all 17-tile portal shifts)
      for (const rx of [21, 23, 25]) {
        g[15][rx] = 5;
        g[17][rx] = 5;
      }
      for (const rx of [6, 8, 10, 12]) {
        g[15][rx] = 5;
        g[17][rx] = 5;
      }
      for (const ry of [6, 8, 10, 12]) {
        g[ry][15] = 5;
        g[ry][17] = 5;
      }
      for (const ry of [21, 23, 25, 27]) {
        g[ry][15] = 5;
        g[ry][17] = 5;
      }

      // Freestanding central Access Terminal kiosk (appears in 01-L3 and 01-OPEN)
      if (includeTerminal) {
        g[16][16] = 6;
        wh[16][16] = 2.25;
      }

      // Descent Bulkhead 01-B at far North wall (appears in 01-OPEN)
      if (includeBulkhead) {
        g[5][15] = 5;
        g[5][17] = 5;
        g[4][16] = 9;
      }

      return { g, fh, ch, cth, wh };
    };

    const bh01B: MegaBulkhead = {
      id: 'bh-01b',
      x: 16,
      y: 5,
      wallX: 16,
      wallY: 4,
      label: 'BULKHEAD 01-B // SECTOR 02 DESCENT',
      role: 'DESCENT_B',
      targetDepth: 2,
      targetSpawn: { x: 15, y: 25, dir: 0 },
    };

    const term01Loop: MegaTerminal = {
      id: 'term-01-loop',
      x: 16,
      y: 16,
      label: 'ACCESS TERMINAL // ROUTING LOCK',
      header: 'SECTOR 01 // SPATIAL ROUTING CONTROLLER',
      kind: 'RELAY_LOCK',
      relayId: 'loop-01',
      entries: [
        {
          stamp: 'FAULT // LOOPBACK ACTIVE',
          lines: [
            'CORRIDOR ROUTING TABLE: RECURSIVE FOLD DETECTED [N / S / E / W].',
            'NORTH DESCENT BULKHEAD 01-B MASKED BEHIND ACTIVE LOOPBACK.',
            'OVERRIDE LOCAL ROUTING LOCK TO TERMINATE NORTH FOLD.',
          ],
        },
        {
          stamp: 'TRACE // SECTOR 01',
          lines: [
            'REENTRY COUNT: 03 [THRESHOLD SATISFIED].',
            'TERMINAL ACCESS NODE MOUNTED AT CENTRAL HUB [16,16].',
          ],
        },
      ],
    };

    const scenery01Hub: DungeonSceneryProp[] = [
      { x: 13, y: 13, kind: 'MEGA_CHAIN' },
      { x: 19, y: 13, kind: 'MEGA_CHAIN' },
      { x: 13, y: 19, kind: 'MEGA_CHAIN' },
      { x: 19, y: 19, kind: 'MEGA_CHAIN' },
    ];

    const buildLoopPortals = (
      targetLayerId: string,
      includeNorth: boolean,
      includeSouth: boolean,
      isRevealTransition = false
    ): MegaPortalSwap[] => {
      const revealText = isRevealTransition
        ? 'SPATIAL LOOP CONVERGED // ACCESS TERMINAL ONLINE'
        : undefined;
      const portals: MegaPortalSwap[] = [
        {
          id: 'loop-01-e',
          x0: 25.8,
          y0: 16.0,
          x1: 26.2,
          y1: 17.0,
          targetLayerId,
          silent: !isRevealTransition,
          telemetryText: revealText,
          visualPlane: {
            axis: 'X',
            coord: 26,
            minSpan: 16,
            maxSpan: 17,
            dir: 1,
            apertureMinZ: 0.0,
            apertureMaxZ: 2.35,
          },
          exitPlane: {
            axis: 'X',
            coord: 9,
            minSpan: 16,
            maxSpan: 17,
            dir: 1,
          },
        },
        {
          id: 'loop-01-w',
          x0: 6.8,
          y0: 16.0,
          x1: 7.2,
          y1: 17.0,
          targetLayerId,
          silent: !isRevealTransition,
          telemetryText: revealText,
          visualPlane: {
            axis: 'X',
            coord: 7,
            minSpan: 16,
            maxSpan: 17,
            dir: -1,
            apertureMinZ: 0.0,
            apertureMaxZ: 2.35,
          },
          exitPlane: {
            axis: 'X',
            coord: 24,
            minSpan: 16,
            maxSpan: 17,
            dir: -1,
          },
        },
      ];

      if (includeNorth) {
        portals.push({
          id: 'loop-01-n',
          x0: 16.0,
          y0: 6.8,
          x1: 17.0,
          y1: 7.2,
          targetLayerId,
          silent: !isRevealTransition,
          telemetryText: revealText,
          visualPlane: {
            axis: 'Y',
            coord: 7,
            minSpan: 16,
            maxSpan: 17,
            dir: -1,
            apertureMinZ: 0.0,
            apertureMaxZ: 2.35,
          },
          exitPlane: {
            axis: 'Y',
            coord: 24,
            minSpan: 16,
            maxSpan: 17,
            dir: -1,
          },
        });
      }

      if (includeSouth) {
        portals.push({
          id: 'loop-01-s',
          x0: 16.0,
          y0: 25.8,
          x1: 17.0,
          y1: 26.2,
          targetLayerId,
          silent: !isRevealTransition,
          telemetryText: revealText,
          visualPlane: {
            axis: 'Y',
            coord: 26,
            minSpan: 16,
            maxSpan: 17,
            dir: 1,
            apertureMinZ: 0.0,
            apertureMaxZ: 2.35,
          },
          exitPlane: {
            axis: 'Y',
            coord: 9,
            minSpan: 16,
            maxSpan: 17,
            dir: 1,
          },
        });
      }

      return portals;
    };

    const bEntry = buildSpatialLoopBase(false, false);
    const layer01Entry: MegaLayerVariant = {
      id: '01-ENTRY',
      grid: bEntry.g,
      floorH: bEntry.fh,
      ceilH: bEntry.ch,
      ceilTopH: bEntry.cth,
      wallH: bEntry.wh,
      scenery: scenery01Hub,
      terminals: [],
      inscriptions: [],
      exit: { x: -1, y: -1, label: '' },
      bulkheads: [],
      shiftZones: [],
      portalSwaps: [
        {
          id: 'entry-01-arm-south',
          x0: 13.0,
          y0: 13.0,
          x1: 20.0,
          y1: 19.6,
          targetLayerId: '01-L0',
          offsetX: 0,
          offsetY: 0,
          silent: true,
        },
        ...buildLoopPortals('01-L1', true, false, false),
      ],
      elevLabelOverride: 'ELEV -02.0 // SECTOR 01',
    };

    const bL0 = buildSpatialLoopBase(false, false);
    const layer01L0: MegaLayerVariant = {
      id: '01-L0',
      grid: bL0.g,
      floorH: bL0.fh,
      ceilH: bL0.ch,
      ceilTopH: bL0.cth,
      wallH: bL0.wh,
      scenery: scenery01Hub,
      terminals: [],
      inscriptions: [],
      exit: { x: -1, y: -1, label: '' },
      bulkheads: [],
      shiftZones: [],
      portalSwaps: buildLoopPortals('01-L1', true, true, false),
      elevLabelOverride: 'ELEV -02.0 // SECTOR 01',
    };

    const bL1 = buildSpatialLoopBase(false, false);
    const layer01L1: MegaLayerVariant = {
      id: '01-L1',
      grid: bL1.g,
      floorH: bL1.fh,
      ceilH: bL1.ch,
      ceilTopH: bL1.cth,
      wallH: bL1.wh,
      scenery: scenery01Hub,
      terminals: [],
      inscriptions: [],
      exit: { x: -1, y: -1, label: '' },
      bulkheads: [],
      shiftZones: [],
      portalSwaps: buildLoopPortals('01-L2', true, true, false),
      elevLabelOverride: 'ELEV -02.0 // ROUTE FAULT',
    };

    const bL2 = buildSpatialLoopBase(false, false);
    const layer01L2: MegaLayerVariant = {
      id: '01-L2',
      grid: bL2.g,
      floorH: bL2.fh,
      ceilH: bL2.ch,
      ceilTopH: bL2.cth,
      wallH: bL2.wh,
      scenery: scenery01Hub,
      terminals: [],
      inscriptions: [],
      exit: { x: -1, y: -1, label: '' },
      bulkheads: [],
      shiftZones: [],
      portalSwaps: buildLoopPortals('01-L3', true, true, true),
      elevLabelOverride: 'ELEV -02.0 // LOOPBACK',
    };

    const bL3 = buildSpatialLoopBase(true, false);
    const layer01L3: MegaLayerVariant = {
      id: '01-L3',
      grid: bL3.g,
      floorH: bL3.fh,
      ceilH: bL3.ch,
      ceilTopH: bL3.cth,
      wallH: bL3.wh,
      scenery: scenery01Hub,
      terminals: [term01Loop],
      inscriptions: [],
      exit: { x: -1, y: -1, label: '' },
      bulkheads: [],
      shiftZones: [],
      portalSwaps: buildLoopPortals('01-L3', true, true, false),
      elevLabelOverride: 'ELEV -02.0 // NODE ONLINE',
    };

    const bOpen = buildSpatialLoopBase(true, true);
    const layer01Open: MegaLayerVariant = {
      id: '01-OPEN',
      grid: bOpen.g,
      floorH: bOpen.fh,
      ceilH: bOpen.ch,
      ceilTopH: bOpen.cth,
      wallH: bOpen.wh,
      scenery: scenery01Hub,
      terminals: [term01Loop],
      inscriptions: [],
      exit: { x: bh01B.x, y: bh01B.y, label: bh01B.label },
      bulkheads: [bh01B],
      shiftZones: [],
      portalSwaps: buildLoopPortals('01-OPEN', false, true, false),
      elevLabelOverride: 'ELEV -02.0 // BULKHEAD 01-B',
    };

    return {
      id: 'megastructure-01',
      title: 'SECTOR 01 // SPATIAL LOOP',
      subtitle: 'ELEV -02 // LOOPBACK HUB',
      mode: 'SANDBOX',
      biome: 'CRYPT',
      act: 1,
      grid: layer01Entry.grid,
      floorH: layer01Entry.floorH,
      ceilH: layer01Entry.ceilH,
      ceilTopH: layer01Entry.ceilTopH,
      wallH: layer01Entry.wallH,
      wrapAround: false,
      megastructure: true,
      megaDepth: 1,
      megaStyle: 'TRENCH',
      megaLayerId: '01-ENTRY',
      megaLayers: {
        '01-ENTRY': layer01Entry,
        '01-L0': layer01L0,
        '01-L1': layer01L1,
        '01-L2': layer01L2,
        '01-L3': layer01L3,
        '01-OPEN': layer01Open,
      },
      shiftZones: [],
      portalSwaps: layer01Entry.portalSwaps,
      terminals: [],
      bulkheads: [],
      stalkerProfile: 'PASSIVE',
      start: { x: 16, y: 27, dir: 0 },
      ascentStart: { x: 16, y: 27, dir: 0 },
      exit: layer01Entry.exit,
      inscriptions: [],
      entitySlots: [],
      shrines: [],
      scenery: layer01Entry.scenery,
    };
  }

  if (clamped === 2) {
    // ========================================================================
    // SECTOR 02 // UPLINK RELAY DECK (GALLERY, COMBAT LOCKDOWN)
    // 02-INIT:          Walk around central Computer Core -> Z-bend hallway ->
    //                   Little Uplink Office (GV Uplink + Arc-Lance + Med-Station).
    // 02-ARMED:         Post-uplink; leaving office triggers Screen Shake + RED alarm.
    // 02-ALARM:         Hallway mid-leg warps Main Chamber into cover-bank arena.
    // 02-COMBAT-OPEN:   Main Chamber transformed; stepping inside seals hallway.
    // 02-COMBAT-LOCKED: Hallway sealed; rolling 2..5 enemies until Core override done.
    // 02-STANDBY:       Core cleared; enemies purged, GREEN standby shake, hall open.
    // 02-RETURN:        Entered office/Med-Station; return walk swaps Core -> Elevator.
    // 02-ELEVATOR:      Computer Core gone, replaced by Descent Bulkhead 02-B.
    // ========================================================================
    const buildSector02Shell = (opts: {
      hasCore: boolean;
      hasCoverBanks: boolean;
      hallwaySealed: boolean;
      hasElevator: boolean;
    }) => {
      const g = makeGrid(1);
      const fh = makeFloor(0.0);
      const ch = makeCeil(99);
      const cth = makeCeil(99);
      const wh = makeWallH(0);

      // Main vaulted core chamber (x=6..24, y=13..26, ceilH=5.20)
      stampRect(g, 6, 13, 19, 14, 0);
      stampRect(ch, 6, 13, 19, 14, 5.20);
      stampRect(cth, 6, 13, 19, 14, 99);

      // Sealed arrival bulkhead behind spawn (non-interactive)
      g[27][14] = 5;
      g[27][15] = 8;
      g[27][16] = 5;

      // Blind Z-bend service corridor (ceilH=2.55)
      // Leg 1: North out of Main Chamber (x=15..16, y=9..12)
      stampRect(g, 15, 9, 2, 4, 0);
      stampRect(ch, 15, 9, 2, 4, 2.55);
      stampRect(cth, 15, 9, 2, 4, 99);
      // Leg 2: Blind East-West middle passage (x=15..24, y=8..9)
      stampRect(g, 15, 8, 10, 2, 0);
      stampRect(ch, 15, 8, 10, 2, 2.55);
      stampRect(cth, 15, 8, 10, 2, 99);
      // Leg 3: North into Little Uplink Office (x=23..24, y=6..8)
      stampRect(g, 23, 6, 2, 3, 0);
      stampRect(ch, 23, 6, 2, 3, 2.55);
      stampRect(cth, 23, 6, 2, 3, 99);

      // Corridor doorway framing & wall ribs
      g[12][14] = 5; g[12][17] = 5;
      g[6][22] = 5; g[6][25] = 5;
      g[7][17] = 5; g[7][19] = 5; g[7][21] = 5;
      g[10][18] = 5; g[10][20] = 5; g[10][22] = 5;

      // Little Uplink & Med Office (x=21..26, y=2..5, ceilH=2.85)
      stampRect(g, 21, 2, 6, 4, 0);
      stampRect(ch, 21, 2, 6, 4, 2.85);
      stampRect(cth, 21, 2, 6, 4, 99);

      // Office wall fixtures: GV Uplink + Arc-Lance console (23,1) & Med-Station (27,3)
      g[1][22] = 10; // Arc-Lance rack trim
      g[1][23] = 6;  // Uplink & Armament Terminal
      g[1][24] = 5;
      g[3][27] = 11; // Med-Station (3 charges)
      g[2][27] = 5;
      g[4][27] = 5;

      // Lockdown blast shutter across hallway mouth (y=12) during active combat
      if (opts.hallwaySealed) {
        g[12][15] = 5;
        g[12][16] = 5;
      }

      // Central Computer Core monolith (3x3: x=14..16, y=18..20)
      if (opts.hasCore) {
        stampRect(g, 14, 18, 3, 3, 1);
        stampRect(wh, 14, 18, 3, 3, 4.80);
        g[18][14] = 5; g[18][15] = 6; g[18][16] = 5;
        g[20][14] = 5; g[20][15] = 8; g[20][16] = 5;
        g[19][14] = 8; g[19][16] = 8;
      }

      // Spread-out Computer Banks for combat cover (tall server stacks + waist-high consoles)
      if (opts.hasCoverBanks) {
        // Four flanking tall server banks (wh=2.65)
        g[15][9] = 5; wh[15][9] = 2.65;
        g[15][10] = 8; wh[15][10] = 2.65;
        g[15][20] = 8; wh[15][20] = 2.65;
        g[15][21] = 5; wh[15][21] = 2.65;

        g[23][9] = 5; wh[23][9] = 2.65;
        g[23][10] = 8; wh[23][10] = 2.65;
        g[23][20] = 8; wh[23][20] = 2.65;
        g[23][21] = 5; wh[23][21] = 2.65;

        // Waist-high server console baffles around core & flanks (wh=1.05)
        g[18][11] = 1; wh[18][11] = 1.05;
        g[20][11] = 1; wh[20][11] = 1.05;
        g[18][19] = 1; wh[18][19] = 1.05;
        g[20][19] = 1; wh[20][19] = 1.05;

        g[15][12] = 5; wh[15][12] = 1.05;
        g[15][18] = 5; wh[15][18] = 1.05;
        g[23][12] = 5; wh[23][12] = 1.05;
        g[23][18] = 5; wh[23][18] = 1.05;
      }

      // Post-combat return: Computer Core gone, replaced by Descent Bulkhead Elevator 02-B
      if (opts.hasElevator) {
        stampRect(g, 14, 19, 3, 2, 1);
        stampRect(wh, 14, 19, 3, 2, 5.20);
        g[19][14] = 5;
        g[19][15] = 9; // DESCENT BULKHEAD ELEVATOR 02-B
        g[19][16] = 5;
        g[20][14] = 5;
        g[20][15] = 8;
        g[20][16] = 5;
      }

      return { g, fh, ch, cth, wh };
    };

    const bh02B: MegaBulkhead = {
      id: 'bh-02b',
      x: 15,
      y: 18,
      wallX: 15,
      wallY: 19,
      label: 'BULKHEAD ELEVATOR 02-B // SECTOR 03 DESCENT',
      role: 'DESCENT_B',
      targetDepth: 3,
      requiresGvUpload: true,
      targetSpawn: { x: 16, y: 25, dir: 0 },
    };

    const term02Uplink: MegaTerminal = {
      id: 'term-02-uplink',
      x: 23,
      y: 1,
      label: 'UPLINK CONSOLE // GV & ARMORY',
      header: 'SECTOR 02 OFFICE // VISOR UPLINK & ARC-LANCE DISPENSER',
      kind: 'GV_UPLOAD',
      entries: [
        {
          stamp: 'UPLINK // GV CARRIER ACTIVE',
          lines: [
            'VISOR PACKET CARRIER MOUNTED. ARC-LANCE MK-IV & SUIT SHIELD DISPENSED.',
            'RETURN DOWN THE SERVICE CORRIDOR TO THE CENTRAL COMPUTER CORE.',
            'MED-STATION REMAINS ONLINE ON THE EAST WALL OF THIS OFFICE.',
          ],
        },
      ],
    };

    const term02MedOffice: MegaTerminal = {
      id: 'term-02-med-office',
      x: 27,
      y: 3,
      label: 'MED-STATION // UPLINK OFFICE',
      header: 'MED-STATION 02 // BIO-GEL DISPENSER',
      kind: 'MED_STATION',
      maxUses: 3,
      entries: [],
    };

    const term02CoreDormant: MegaTerminal = {
      id: 'term-02-core-dormant',
      x: 15,
      y: 18,
      label: 'COMPUTER CORE // STANDBY',
      header: 'SECTOR 02 // CENTRAL COMPUTER CORE',
      kind: 'LOG',
      entries: [
        {
          stamp: 'STATUS // EXTERNAL CARRIER REQUIRED',
          lines: [
            'LOCAL SECURITY ROUTINES BLOCK DIRECT CORE ACCESS.',
            'PROCEED THROUGH THE NORTH SERVICE CORRIDOR TO THE UPLINK OFFICE.',
          ],
        },
      ],
    };

    const term02CoreCombat: MegaTerminal = {
      id: 'term-02-core',
      x: 15,
      y: 18,
      label: 'COMPUTER CORE // SECURITY OVERRIDE',
      header: 'SECTOR 02 CORE // LIVE OVERRIDE TERMINAL',
      kind: 'RELAY_LOCK',
      relayId: 'core-02',
      entries: [
        {
          stamp: 'ALERT // SECURITY LOCKDOWN ACTIVE',
          lines: [
            'HOSTILE MAINTENANCE UNITS WILL DEPLOY CONTINUOUSLY UNTIL OVERRIDE COMPLETES.',
            'PROGRESS PERSISTS BETWEEN DISCONNECTS — PRESS [ESC] TO BREAK AND FIGHT.',
          ],
        },
      ],
    };

    const sceneryBase: DungeonSceneryProp[] = [
      { x: 7, y: 14, kind: 'CONDUIT_STACK' },
      { x: 23, y: 14, kind: 'CONDUIT_STACK' },
      { x: 7, y: 25, kind: 'CONDUIT_STACK' },
      { x: 23, y: 25, kind: 'CONDUIT_STACK' },
      { x: 11, y: 14, kind: 'MEGA_CHAIN' },
      { x: 19, y: 14, kind: 'MEGA_CHAIN' },
      { x: 11, y: 25, kind: 'MEGA_CHAIN' },
      { x: 19, y: 25, kind: 'MEGA_CHAIN' },
    ];

    const sceneryElevator: DungeonSceneryProp[] = [
      ...sceneryBase,
      { x: 13, y: 18, kind: 'SIGNAL_PYLON' },
      { x: 17, y: 18, kind: 'SIGNAL_PYLON' },
    ];

    const sInit = buildSector02Shell({ hasCore: true, hasCoverBanks: false, hallwaySealed: false, hasElevator: false });
    const layer02Init: MegaLayerVariant = {
      id: '02-INIT',
      grid: sInit.g,
      floorH: sInit.fh,
      ceilH: sInit.ch,
      ceilTopH: sInit.cth,
      wallH: sInit.wh,
      wallHeightScaleOverride: 5.2,
      scenery: sceneryBase,
      terminals: [term02Uplink, term02MedOffice, term02CoreDormant],
      inscriptions: [],
      exit: { x: -1, y: -1, label: '' },
      bulkheads: [],
      shiftZones: [],
      portalSwaps: [],
      elevLabelOverride: 'ELEV -03.0 // CORE DECK',
    };

    const sArmed = buildSector02Shell({ hasCore: true, hasCoverBanks: false, hallwaySealed: false, hasElevator: false });
    const layer02Armed: MegaLayerVariant = {
      id: '02-ARMED',
      grid: sArmed.g,
      floorH: sArmed.fh,
      ceilH: sArmed.ch,
      ceilTopH: sArmed.cth,
      wallH: sArmed.wh,
      wallHeightScaleOverride: 5.2,
      scenery: sceneryBase,
      terminals: [term02Uplink, term02MedOffice, term02CoreDormant],
      inscriptions: [],
      exit: { x: -1, y: -1, label: '' },
      bulkheads: [],
      shiftZones: [],
      portalSwaps: [
        {
          id: 's02-leave-office',
          x0: 22.8,
          y0: 6.3,
          x1: 25.2,
          y1: 7.7,
          targetLayerId: '02-ALARM',
          offsetX: 0,
          offsetY: 0,
          silent: true,
        },
      ],
      elevLabelOverride: 'ELEV -03.0 // UPLINK LIVE',
    };

    const sAlarm = buildSector02Shell({ hasCore: true, hasCoverBanks: false, hallwaySealed: false, hasElevator: false });
    const layer02Alarm: MegaLayerVariant = {
      id: '02-ALARM',
      grid: sAlarm.g,
      floorH: sAlarm.fh,
      ceilH: sAlarm.ch,
      ceilTopH: sAlarm.cth,
      wallH: sAlarm.wh,
      wallHeightScaleOverride: 5.2,
      scenery: sceneryBase,
      terminals: [term02Uplink, term02MedOffice, term02CoreCombat],
      inscriptions: [],
      exit: { x: -1, y: -1, label: '' },
      bulkheads: [],
      shiftZones: [],
      portalSwaps: [
        {
          id: 's02-hall-warp-combat',
          x0: 18.8,
          y0: 8.0,
          x1: 20.4,
          y1: 10.0,
          targetLayerId: '02-COMBAT-OPEN',
          offsetX: 0,
          offsetY: 0,
          silent: true,
        },
      ],
      elevLabelOverride: 'ELEV -03.0 // THREAT ALERT',
    };

    const sCombatOpen = buildSector02Shell({ hasCore: true, hasCoverBanks: true, hallwaySealed: false, hasElevator: false });
    const layer02CombatOpen: MegaLayerVariant = {
      id: '02-COMBAT-OPEN',
      grid: sCombatOpen.g,
      floorH: sCombatOpen.fh,
      ceilH: sCombatOpen.ch,
      ceilTopH: sCombatOpen.cth,
      wallH: sCombatOpen.wh,
      wallHeightScaleOverride: 5.2,
      scenery: sceneryBase,
      terminals: [term02Uplink, term02MedOffice, term02CoreCombat],
      inscriptions: [],
      exit: { x: -1, y: -1, label: '' },
      bulkheads: [],
      shiftZones: [],
      portalSwaps: [
        {
          id: 's02-lockdown-seal',
          x0: 14.2,
          y0: 13.4,
          x1: 17.8,
          y1: 15.2,
          targetLayerId: '02-COMBAT-LOCKED',
          offsetX: 0,
          offsetY: 0,
          silent: false,
        },
      ],
      elevLabelOverride: 'ELEV -03.0 // THREAT ALERT',
    };

    const sCombatLocked = buildSector02Shell({ hasCore: true, hasCoverBanks: true, hallwaySealed: true, hasElevator: false });
    const layer02CombatLocked: MegaLayerVariant = {
      id: '02-COMBAT-LOCKED',
      customLights: [
        { x: 16.0, y: 13.1, r: 1.0, g: 0.16, b: 0.16, radius: 5.4, intensity: 0.98 },
      ],
      grid: sCombatLocked.g,
      floorH: sCombatLocked.fh,
      ceilH: sCombatLocked.ch,
      ceilTopH: sCombatLocked.cth,
      wallH: sCombatLocked.wh,
      wallHeightScaleOverride: 5.2,
      scenery: sceneryBase,
      terminals: [term02Uplink, term02MedOffice, term02CoreCombat],
      inscriptions: [],
      exit: { x: -1, y: -1, label: '' },
      bulkheads: [],
      shiftZones: [],
      portalSwaps: [],
      elevLabelOverride: 'ELEV -03.0 // LOCKDOWN',
    };

    const sStandby = buildSector02Shell({ hasCore: true, hasCoverBanks: true, hallwaySealed: false, hasElevator: false });
    const layer02Standby: MegaLayerVariant = {
      id: '02-STANDBY',
      customLights: [
        { x: 16.0, y: 12.6, r: 0.12, g: 1.0, b: 0.42, radius: 7.0, intensity: 1.25 },
        { x: 16.0, y: 11.4, r: 0.14, g: 0.96, b: 0.46, radius: 5.2, intensity: 0.9 },
      ],
      grid: sStandby.g,
      floorH: sStandby.fh,
      ceilH: sStandby.ch,
      ceilTopH: sStandby.cth,
      wallH: sStandby.wh,
      wallHeightScaleOverride: 5.2,
      scenery: sceneryBase,
      terminals: [term02Uplink, term02MedOffice, term02CoreCombat],
      inscriptions: [],
      exit: { x: -1, y: -1, label: '' },
      bulkheads: [],
      shiftZones: [],
      portalSwaps: [
        {
          id: 's02-return-office',
          x0: 21.0,
          y0: 2.0,
          x1: 27.0,
          y1: 6.4,
          targetLayerId: '02-RETURN',
          offsetX: 0,
          offsetY: 0,
          silent: true,
        },
      ],
      elevLabelOverride: 'ELEV -03.0 // STANDBY',
    };

    const sReturn = buildSector02Shell({ hasCore: true, hasCoverBanks: true, hallwaySealed: false, hasElevator: false });
    const layer02Return: MegaLayerVariant = {
      id: '02-RETURN',
      customLights: [
        { x: 16.0, y: 12.6, r: 0.12, g: 1.0, b: 0.42, radius: 7.0, intensity: 1.25 },
        { x: 16.0, y: 11.4, r: 0.14, g: 0.96, b: 0.46, radius: 5.2, intensity: 0.9 },
      ],
      grid: sReturn.g,
      floorH: sReturn.fh,
      ceilH: sReturn.ch,
      ceilTopH: sReturn.cth,
      wallH: sReturn.wh,
      wallHeightScaleOverride: 5.2,
      scenery: sceneryBase,
      terminals: [term02Uplink, term02MedOffice],
      inscriptions: [],
      exit: { x: -1, y: -1, label: '' },
      bulkheads: [],
      shiftZones: [],
      portalSwaps: [
        {
          id: 's02-hall-warp-elevator',
          x0: 18.8,
          y0: 8.0,
          x1: 20.4,
          y1: 10.0,
          targetLayerId: '02-ELEVATOR',
          offsetX: 0,
          offsetY: 0,
          silent: true,
        },
      ],
      elevLabelOverride: 'ELEV -03.0 // STANDBY',
    };

    const sElevator = buildSector02Shell({ hasCore: false, hasCoverBanks: true, hallwaySealed: false, hasElevator: true });
    const layer02Elevator: MegaLayerVariant = {
      id: '02-ELEVATOR',
      customLights: [
        { x: 16.0, y: 12.6, r: 0.12, g: 1.0, b: 0.42, radius: 7.0, intensity: 1.25 },
        { x: 16.0, y: 11.4, r: 0.14, g: 0.96, b: 0.46, radius: 5.2, intensity: 0.9 },
      ],
      grid: sElevator.g,
      floorH: sElevator.fh,
      ceilH: sElevator.ch,
      ceilTopH: sElevator.cth,
      wallH: sElevator.wh,
      wallHeightScaleOverride: 5.2,
      scenery: sceneryElevator,
      terminals: [term02Uplink, term02MedOffice],
      inscriptions: [],
      exit: { x: bh02B.x, y: bh02B.y, label: bh02B.label },
      bulkheads: [bh02B],
      shiftZones: [],
      portalSwaps: [],
      elevLabelOverride: 'ELEV -03.0 // BULKHEAD 02-B',
    };

    return {
      id: 'megastructure-02',
      title: 'SECTOR 02 // UPLINK RELAY DECK',
      subtitle: 'ELEV -03 // COMPUTER CORE',
      mode: 'SANDBOX',
      biome: 'CRYPT',
      act: 1,
      grid: layer02Init.grid,
      floorH: layer02Init.floorH,
      ceilH: layer02Init.ceilH,
      ceilTopH: layer02Init.ceilTopH,
      wallH: layer02Init.wallH,
      wrapAround: false,
      megastructure: true,
      megaDepth: 2,
      megaStyle: 'GALLERY',
      megaLayerId: '02-INIT',
      megaLayers: {
        '02-INIT': layer02Init,
        '02-ARMED': layer02Armed,
        '02-ALARM': layer02Alarm,
        '02-COMBAT-OPEN': layer02CombatOpen,
        '02-COMBAT-LOCKED': layer02CombatLocked,
        '02-STANDBY': layer02Standby,
        '02-RETURN': layer02Return,
        '02-ELEVATOR': layer02Elevator,
      },
      shiftZones: [],
      portalSwaps: [],
      terminals: layer02Init.terminals,
      bulkheads: [],
      stalkerProfile: 'PASSIVE',
      start: { x: 15, y: 25, dir: 0 },
      ascentStart: { x: 15, y: 16, dir: 0 },
      exit: layer02Init.exit,
      inscriptions: [],
      entitySlots: [],
      shrines: [],
      scenery: layer02Init.scenery,
    };
  }

  if (clamped === 3) {
    // ========================================================================
    // SECTOR 03 // RECURSION CONDUIT (CIRCULAR INFINITE SPIRAL, NO ENEMIES)
    // Open circular shaft around a central -14.0m void. Spawn on South rim
    // facing the empty void: right (East/CCW) climbs UP, left (West/CW) goes DOWN.
    // 03-LIVE:   Dying facility terminal at West wall (4,16) flashes warning.
    // 03-DEAD:   GV kills monitor power; descending loops past same dead panel.
    // 03-BRIDGE: Climbing UP 1.25+ revolutions breaks lock, extending South
    //            bridge into the center void to Bulkhead 03-B.
    // ========================================================================
    const CX = 16.0;
    const CY = 16.0;
    const VOID_R = 6.3;
    const OUTER_R = 10.7;
    const RISE_PER_REV = 4.0;

    const buildSpiralShell = (opts: { termAlive: boolean; hasBridge: boolean }) => {
      const g = makeGrid(1);
      const fh = makeFloor(0);
      const ch = makeCeil(99);
      const cth = makeCeil(99);
      const wh = makeWallH(0);

      for (let y = 1; y < 31; y++) {
        for (let x = 1; x < 31; x++) {
          const dx = x + 0.5 - CX;
          const dy = y + 0.5 - CY;
          const r = Math.hypot(dx, dy);
          if (r < VOID_R) {
            g[y][x] = 0;
            fh[y][x] = -14.0;
          } else if (r <= OUTER_R) {
            g[y][x] = 0;
            // Initial spiral height relative to South spawn (-PI/2): right (CCW) UP, left (CW) DOWN
            const tileAng = Math.atan2(CY - (y + 0.5), x + 0.5 - CX);
            let rel = tileAng - (-Math.PI / 2);
            while (rel >= Math.PI) rel -= Math.PI * 2;
            while (rel < -Math.PI) rel += Math.PI * 2;
            fh[y][x] = Math.round(rel * (RISE_PER_REV / (Math.PI * 2)) * 8) / 8;
          } else if (r <= OUTER_R + 1.35) {
            // Cylindrical outer wall ribs & architectural landmarks every ~45 deg
            const deg = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
            const nearRib = Math.min(deg % 45, 45 - (deg % 45)) < 6.5;
            g[y][x] = nearRib ? 5 : 1;
          }
        }
      }

      // Outer West-side dying facility terminal alcove at (4,16) facing East into ring (5,16)
      g[15][4] = 5;
      g[17][4] = 5;
      g[16][4] = opts.termAlive ? 6 : 12;

      // Subtle architectural stencil markers on East/North/South rims so looping is unmistakable
      g[16][27] = 8;
      g[4][16] = 8;
      g[27][16] = 8;

      if (opts.hasBridge) {
        // Suspended central descent island (x=14..16, y=16..17) + South span inside void (x=15..16, y=17..21)
        stampRect(g, 14, 16, 3, 2, 0);
        stampRect(fh, 14, 16, 3, 2, 0.0);
        stampRect(g, 15, 17, 2, 5, 0);
        stampRect(fh, 15, 17, 2, 5, 0.0);

        // Bulkhead 03-B monolith pod on North half of island facing South
        g[14][14] = 1; g[14][15] = 1; g[14][16] = 1;
        g[15][14] = 5; g[15][15] = 9; g[15][16] = 5;
      }

      return { g, fh, ch, cth, wh };
    };

    const bh03B: MegaBulkhead = {
      id: 'bh-03b',
      x: 15,
      y: 16,
      wallX: 15,
      wallY: 15,
      label: 'BULKHEAD 03-B // SECTOR 04 DESCENT',
      role: 'DESCENT_B',
      targetDepth: 4,
      targetSpawn: { x: 16, y: 27, dir: 0 },
    };

    const term03Dying: MegaTerminal = {
      id: 'term-03-dying',
      x: 4,
      y: 16,
      label: 'TERMINAL 03-W // ALERT ACTIVE',
      header: 'FACILITY MONITOR 03-W // SECURITY CONTAINMENT',
      kind: 'LOG',
      entries: [
        {
          stamp: 'ALERT // FOREIGN UPLINK DETECTED',
          lines: [
            'FOREIGN UPLINK DETECTED // DESCENT LOCKED.',
            'RECURSION SPIRAL ENGAGED — VERTICAL DESCENT ROUTED TO CLOSED LOOP.',
          ],
        },
      ],
    };

    const term03Dead: MegaTerminal = {
      id: 'term-03-dead',
      x: 4,
      y: 16,
      label: 'TERMINAL 03-W // DEAD DISPLAY',
      header: 'FACILITY MONITOR 03-W // NO SIGNAL',
      kind: 'LOG',
      entries: [
        {
          stamp: 'STATUS // MONITOR POWER SEVERED',
          lines: [
            'SCREEN DARK. RESIDUAL PHOSPHOR BURN-IN READS: "DESCENT LOCKED".',
            'REMOTE KILL COMMAND ORIGINATED FROM LOCAL VISOR CARRIER.',
          ],
        },
      ],
    };

    const sceneryBase: DungeonSceneryProp[] = [
      { x: 12, y: 12, kind: 'MEGA_CHAIN' },
      { x: 19, y: 12, kind: 'MEGA_CHAIN' },
      { x: 12, y: 19, kind: 'MEGA_CHAIN' },
      { x: 19, y: 19, kind: 'MEGA_CHAIN' },
    ];

    const ringAmbientLights = [
      { x: 16.5, y: 25.2, r: 0.62, g: 0.76, b: 0.92, radius: 7.5, intensity: 0.65 },
      { x: 25.2, y: 16.5, r: 0.56, g: 0.70, b: 0.88, radius: 7.5, intensity: 0.55 },
      { x: 16.5, y: 6.8,  r: 0.56, g: 0.70, b: 0.88, radius: 7.5, intensity: 0.55 },
      { x: 6.8,  y: 16.5, r: 0.56, g: 0.70, b: 0.88, radius: 7.5, intensity: 0.52 },
    ];

    const sLive = buildSpiralShell({ termAlive: true, hasBridge: false });
    const layer03Live: MegaLayerVariant = {
      id: '03-LIVE',
      grid: sLive.g,
      floorH: sLive.fh,
      ceilH: sLive.ch,
      ceilTopH: sLive.cth,
      wallH: sLive.wh,
      scenery: sceneryBase,
      terminals: [term03Dying],
      inscriptions: [],
      exit: { x: -1, y: -1, label: '' },
      bulkheads: [],
      shiftZones: [],
      portalSwaps: [],
      elevLabelOverride: 'ELEV -04.0 // SPIRAL SHAFT',
      customLights: [
        ...ringAmbientLights,
        { x: 5.4, y: 16.5, r: 0.98, g: 0.36, b: 0.14, radius: 5.5, intensity: 1.05 },
      ],
    };

    const sDead = buildSpiralShell({ termAlive: false, hasBridge: false });
    const layer03Dead: MegaLayerVariant = {
      id: '03-DEAD',
      grid: sDead.g,
      floorH: sDead.fh,
      ceilH: sDead.ch,
      ceilTopH: sDead.cth,
      wallH: sDead.wh,
      scenery: sceneryBase,
      terminals: [term03Dead],
      inscriptions: [],
      exit: { x: -1, y: -1, label: '' },
      bulkheads: [],
      shiftZones: [],
      portalSwaps: [],
      elevLabelOverride: 'ELEV -04.0 // DESCENT LOOP',
      customLights: ringAmbientLights,
    };

    const sBridge = buildSpiralShell({ termAlive: false, hasBridge: true });
    const layer03Bridge: MegaLayerVariant = {
      id: '03-BRIDGE',
      grid: sBridge.g,
      floorH: sBridge.fh,
      ceilH: sBridge.ch,
      ceilTopH: sBridge.cth,
      wallH: sBridge.wh,
      scenery: sceneryBase,
      terminals: [term03Dead],
      inscriptions: [],
      exit: { x: bh03B.x, y: bh03B.y, label: bh03B.label },
      bulkheads: [bh03B],
      shiftZones: [],
      portalSwaps: [],
      elevLabelOverride: 'ELEV -04.0 // BRIDGE EXTENDED',
      customLights: [
        ...ringAmbientLights,
        { x: 16.0, y: 22.0, r: 0.14, g: 0.98, b: 0.46, radius: 6.5, intensity: 1.15 },
        { x: 16.0, y: 19.2, r: 0.14, g: 0.96, b: 0.48, radius: 6.0, intensity: 1.05 },
        { x: 15.5, y: 16.5, r: 0.16, g: 0.98, b: 0.50, radius: 6.5, intensity: 1.15 },
      ],
    };

    return {
      id: 'megastructure-03',
      title: 'SECTOR 03 // RECURSION CONDUIT',
      subtitle: 'ELEV -04 // INFINITE SPIRAL SHAFT',
      mode: 'SANDBOX',
      biome: 'CRYPT',
      act: 1,
      grid: layer03Live.grid,
      floorH: layer03Live.floorH,
      ceilH: layer03Live.ceilH,
      ceilTopH: layer03Live.ceilTopH,
      wallH: layer03Live.wallH,
      wrapAround: false,
      megastructure: true,
      megaDepth: 3,
      megaStyle: 'HELIX',
      megaLayerId: '03-LIVE',
      megaLayers: {
        '03-LIVE': layer03Live,
        '03-DEAD': layer03Dead,
        '03-BRIDGE': layer03Bridge,
      },
      shiftZones: [],
      portalSwaps: [],
      terminals: layer03Live.terminals,
      bulkheads: [],
      stalkerProfile: 'PASSIVE',
      start: { x: 16, y: 25, dir: 0 },
      ascentStart: { x: 16, y: 25, dir: 0 },
      exit: layer03Live.exit,
      inscriptions: [],
      entitySlots: [],
      shrines: [],
      scenery: layer03Live.scenery,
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
      targetSpawn: { x: 16, y: 25, dir: 0 },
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
