import { dressMegaSector } from './megaLooks';
import { createSeededRng } from '../utils/seededRng';
import type { ActBossType } from './mapGenerator';
import type { PortalPlaneSpec } from '../utils/portalMath';
import type { MegaWeaponId } from './megaWeapons';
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
    | 'OBS_BOOTH'
    | 'FLOOR_CONDUIT'
    | 'MEGA_VENT'
    | 'MYSTERY_BOX'
    | 'PERK_VITAL'
    | 'PERK_RELOAD'
    | 'PERK_OVERDRIVE'
    | 'PAP_MACHINE'
    | 'NACHT_RADIO'
    | MegaDecorKind;
  /** Decor only: height of its foot (or, hung from above, of its top) in place of the floor or ceiling. */
  z?: number;
  /** Decor only: size against the kind's own, 1 if left out. */
  scale?: number;
  /** Decor only: colour of its light, 0 to 1 a channel. */
  tint?: [number, number, number];
}

/** Dressing for the campaign sectors: drawn by src/utils/fpsMegaDecor.ts, never solid, never interactive. */
export type MegaDecorKind =
  | 'LIGHT_SHAFT'
  | 'VOID_SHARD'
  | 'CABLE_DROP'
  | 'HANG_LAMP'
  | 'DECK_LAMP'
  | 'STEAM_PLUME'
  | 'DATA_RACK'
  | 'CARGO_STACK'
  | 'BIO_TANK'
  | 'GURNEY'
  | 'WARD_CURTAIN'
  | 'COLOSSUS'
  | 'VOTIVE_RACK'
  | 'SIGIL_BANNER';

export type MegaPattern =
  | 'SOLID'
  | 'TUBE_X'
  | 'TUBE_Y'
  | 'LINE_X'
  | 'LINE_Y'
  | 'GRID'
  | 'DISC'
  | 'RING'
  | 'HAZARD'
  | 'TILE'
  | 'GRATE'
  | 'RIB'
  | 'CHEVRON'
  | 'CROSS'
  | 'SIGIL';

/** A lamp's own temper: steady, breathing with the layer's alarm, or on a failing circuit. */
export type MegaLampMode = 'PULSE' | 'FLICKER';

export interface MegaLight {
  x: number;
  y: number;
  r: number;
  g: number;
  b: number;
  radius: number;
  intensity: number;
  mode?: MegaLampMode;
}

/** A band on the walls: glowing (`em` > 0) or painted (`em` 0). */
export interface MegaTrim {
  z0: number;
  z1: number;
  /** What z0 and z1 are measured from; the sector's own zero if left out. */
  from?: 'FLOOR' | 'CEIL';
  rgb: [number, number, number];
  em: number;
  pattern?: MegaPattern;
  mix?: number;
  u0?: number;
  u1?: number;
  /** Only every n-th tile along the wall. */
  every?: number;
  phase?: number;
  halo?: number;
  haloGain?: number;
  /** Lit slits: columns a tile, rows a metre, share of them lit. */
  windows?: [number, number, number];
  cells?: number[];
  box?: [number, number, number, number];
  facing?: 'X' | 'Y';
  skipFeatures?: boolean;
  overFeatures?: boolean;
  mode?: MegaLampMode;
}

/** A tile-sized fitting in the ceiling or the floor. */
export interface MegaPanel {
  on: 'CEIL' | 'FLOOR';
  pattern: MegaPattern;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  every?: [number, number];
  rgb: [number, number, number];
  em: number;
  /** The light it throws: radius and strength. */
  glow?: [number, number];
  mode?: MegaLampMode;
}

/** How a dressed layer is lit and finished (src/data/megaLooks.ts). A layer without one draws the plain way. */
export interface MegaLook {
  ambient: [number, number, number];
  fog: [number, number, number];
  fogDensity: number;
  /** How far one sees against the plain renderer: 2 is twice as far. */
  view?: number;
  lantern?: [number, number, number, number];
  /** Haze up high: where it starts, over how many metres, and at most how thick. */
  haze?: [number, number, number];
  /** A stairwell without end: metres a turn. Bands repeat with it, and haze is measured from the eye. */
  shaft?: number;
  pitHaze?: number;
  /** Up to where lamps light a wall in full, over how many metres they fade, what is left at the end. */
  lampReach?: [number, number, number];
  /** How much far surfaces lose their texture, 1 as in the plain renderer. */
  flat?: number;
  wallTint?: [number, number, number];
  floorTint?: [number, number, number];
  ceilTint?: [number, number, number];
  trims?: MegaTrim[];
  panels?: MegaPanel[];
  /** Polish of the floor: how clearly the ceiling's lamps show in it. */
  sheen?: number;
  /** A light under the nose of every step: colour and strength. */
  stepLight?: [number, number, number, number];
  beamGlow?: [number, number, number, number];
  pulseHz?: number;
  pulseMin?: number;
  /** Corruption growing over walls and floor, 0 to 1. */
  veins?: number;
  /** Warning lamps that sweep round where they stand. */
  beacons?: Array<{ x: number; y: number; rgb: [number, number, number]; radius: number; intensity: number; hz: number }>;
  strip?: [number, number, number, number];
  sky?: { ceilTop: string; ceilBottom: string };
  skyWindows?: number;
  pit?: { depth: number; rgb: [number, number, number]; lamps: number; lampRgb: [number, number, number] };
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

export type MegaStyle = 'SUMP' | 'TRENCH' | 'GALLERY' | 'LABYRINTH' | 'HELIX' | 'ABYSS' | 'FIREWALL' | 'NACHT' | 'FOUNDRY_YARD';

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
  customLights?: MegaLight[];
  look?: MegaLook;
}

export function isSolidDungeonTile(code: number): boolean {
  return code === 1 || (code >= 4 && code <= 18);
}

export type NachtMapId = 'OUTPOST_NACHT' | 'REACTOR_YARD';

export interface DungeonLayout {
  id: string;
  nachtMapId?: NachtMapId;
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

export function getBiomeForAct(act: number): DungeonBiome {
  if (act === 2) return 'FOREST';
  if (act === 3) return 'CEMETERY';
  if (act >= 4) return 'FLESH';
  return 'CRYPT';
}

export const MEGASTRUCTURE_SECTOR_COUNT = 10;

/** A campaign sector, built and dressed (src/data/megaLooks.ts). */
export function getMegastructureSector(depth = 0): DungeonLayout {
  const clamped = Math.max(0, Math.min(MEGASTRUCTURE_SECTOR_COUNT - 1, depth | 0));
  return dressMegaSector(buildMegastructureSector(clamped), clamped);
}

/** The bare sector: where one can walk, before any light or decor. Checks compare the dressed one with it. */
export function buildMegastructureSector(depth = 0): DungeonLayout {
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

      // Baked-in glowing floor guide strip along bridge & main deck (avoiding 00-UNLOCKED building at y=13..16)
      for (let y = 19; y <= 24; y++) fh[y][16] = -0.04;
      fh[17][16] = -0.04;
      fh[18][16] = -0.04;
      for (let y = 10; y <= 12; y++) fh[y][16] = -0.04;

      // North stairs climbing up from main platform to Access Terminal dais
      stampRect(fh, 15, 9, 3, 1, 0.35);
      stampRect(fh, 15, 8, 3, 1, 0.70);
      stampRect(fh, 15, 7, 3, 1, 1.05);

      // Raised Access Terminal dais (x=13..19, y=4..6, +1.25m)
      stampRect(fh, 13, 4, 7, 3, 1.25);

      // Terminal console housing on North rim of dais (x=15..17, y=3) & flanking wings
      stampRect(fh, 14, 3, 5, 1, 1.25);
      g[3][14] = 7;
      g[3][15] = 5;
      g[3][16] = 6; // TERM-00-SYSADMIN (faces South toward player)
      g[3][17] = 5;
      g[3][18] = 7;
      wh[3][14] = 3.20;
      wh[3][15] = 2.65;
      wh[3][16] = 2.65;
      wh[3][17] = 2.65;
      wh[3][18] = 3.20;

      // Subtle raised corner curb tiles on main platform & spawn pad
      fh[10][11] = 0.12;
      fh[10][21] = 0.12;
      fh[18][11] = 0.12;
      fh[18][21] = 0.12;
      fh[28][14] = 0.12;
      fh[28][18] = 0.12;

      // 3D Bridge Gantry Arch at y=21 (flanking pillars in abyss + overhead lintel)
      g[21][14] = 5;
      wh[21][14] = 4.20;
      g[21][18] = 5;
      wh[21][18] = 4.20;
      stampRect(ch, 15, 21, 3, 1, 3.25);
      stampRect(cth, 15, 21, 3, 1, 4.10);

      // Abyss Monolith Piers & Buttresses rising from the void (floorH = -12.0)
      g[21][13] = 5; wh[21][13] = 4.60;
      g[21][19] = 5; wh[21][19] = 4.60;

      // Outer abyss towers flanking bridge
      stampRect(g, 7, 20, 2, 2, 1);
      stampRect(wh, 7, 20, 2, 2, 7.20);
      g[20][8] = 8;
      g[21][8] = 5;
      stampRect(g, 24, 20, 2, 2, 1);
      stampRect(wh, 24, 20, 2, 2, 7.20);
      g[20][24] = 8;
      g[21][24] = 5;

      // Mid-abyss flanking monoliths
      stampRect(g, 6, 11, 2, 3, 1);
      stampRect(wh, 6, 11, 2, 3, 8.40);
      g[11][7] = 5;
      g[12][7] = 8;
      g[13][7] = 5;
      stampRect(g, 25, 11, 2, 3, 1);
      stampRect(wh, 25, 11, 2, 3, 8.40);
      g[11][25] = 5;
      g[12][25] = 8;
      g[13][25] = 5;

      // Rear dais monolith wings
      stampRect(g, 11, 2, 2, 3, 1);
      stampRect(wh, 11, 2, 2, 3, 6.50);
      g[3][12] = 7;
      g[4][12] = 5;
      stampRect(g, 20, 2, 2, 3, 1);
      stampRect(wh, 20, 2, 2, 3, 6.50);
      g[3][20] = 7;
      g[4][20] = 5;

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
      // Chains hanging in the void flanking the abyss bridge and outer monoliths
      { x: 12, y: 22, kind: 'MEGA_CHAIN' },
      { x: 20, y: 22, kind: 'MEGA_CHAIN' },
      { x: 10, y: 14, kind: 'MEGA_CHAIN' },
      { x: 22, y: 14, kind: 'MEGA_CHAIN' },
      { x: 9, y: 18, kind: 'MEGA_CHAIN' },
      { x: 23, y: 18, kind: 'MEGA_CHAIN' },
      { x: 11, y: 7, kind: 'MEGA_CHAIN' },
      { x: 21, y: 7, kind: 'MEGA_CHAIN' },
      // Main platform corner conduit stacks
      { x: 11, y: 10, kind: 'CONDUIT_STACK' },
      { x: 21, y: 10, kind: 'CONDUIT_STACK' },
      { x: 11, y: 18, kind: 'CONDUIT_STACK' },
      { x: 21, y: 18, kind: 'CONDUIT_STACK' },
      // Signal pylons framing bridge entry and dais corners
      { x: 14, y: 24, kind: 'SIGNAL_PYLON' },
      { x: 18, y: 24, kind: 'SIGNAL_PYLON' },
      { x: 13, y: 4, kind: 'SIGNAL_PYLON' },
      { x: 19, y: 4, kind: 'SIGNAL_PYLON' },
      // Deck & dais vents
      { x: 12, y: 14, kind: 'MEGA_VENT' },
      { x: 20, y: 14, kind: 'MEGA_VENT' },
      { x: 14, y: 5, kind: 'MEGA_VENT' },
      { x: 18, y: 5, kind: 'MEGA_VENT' },
    ];

    const lights00Base = [
      { x: 16.5, y: 26.5, r: 0.92, g: 0.66, b: 0.34, radius: 4.5, intensity: 0.45 },
      { x: 16.5, y: 21.5, r: 0.46, g: 0.74, b: 0.94, radius: 5.2, intensity: 0.62 },
      { x: 16.5, y: 14.5, r: 0.42, g: 0.72, b: 0.92, radius: 6.4, intensity: 0.56 },
      { x: 16.5, y: 4.5, r: 0.24, g: 0.90, b: 0.76, radius: 5.6, intensity: 0.78 },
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
      customLights: lights00Base,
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
      customLights: [
        ...lights00Base,
        { x: 16.5, y: 12.8, r: 0.96, g: 0.26, b: 0.24, radius: 5.5, intensity: 0.85 },
      ],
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

    // Vault accents + stairwell wall detailing + Descent Bulkhead 00-B on South wall (16, 26)
    bB.g[16][14] = 5;
    bB.g[18][14] = 7;
    bB.g[20][14] = 8;
    bB.g[16][18] = 5;
    bB.g[18][18] = 7;
    bB.g[20][18] = 8;
    bB.g[21][12] = 5;
    bB.g[25][12] = 8;
    bB.g[21][20] = 5;
    bB.g[25][20] = 8;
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
      { x: 13, y: 21, kind: 'CONDUIT_STACK' },
      { x: 19, y: 21, kind: 'CONDUIT_STACK' },
      { x: 13, y: 25, kind: 'CONDUIT_STACK' },
      { x: 19, y: 25, kind: 'CONDUIT_STACK' },
      { x: 15, y: 24, kind: 'MEGA_VENT' },
      { x: 17, y: 24, kind: 'MEGA_VENT' },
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
      customLights: [
        { x: 16.5, y: 17.5, r: 0.34, g: 0.62, b: 0.88, radius: 5.0, intensity: 0.65 },
        { x: 16.5, y: 24.5, r: 0.95, g: 0.18, b: 0.22, radius: 6.2, intensity: 0.88 },
      ],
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
    // 01-L0:    Walking straight North from spawn loops endlessly on 01-L0.
    //           Turning onto E/W/S advances to Stage 1 (01-L1-*).
    // 01-L1-*:  Repeating the same axis loops indefinitely; changing axis
    //           advances to Stage 2 (01-L2-*).
    // 01-L2-*:  Repeating the same axis stalls; changing axis converges to
    //           01-L3 where the central Access Terminal materializes at (16,16).
    // 01-OPEN:  Post-override. North corridor wrap breaks, exposing Bulkhead 01-B.
    // ========================================================================
    const buildSpatialLoopBase = (includeTerminal: boolean, includeBulkhead: boolean) => {
      const g = makeGrid(1);
      const fh = makeFloor(0.0);
      const ch = makeCeil(99);
      const cth = makeCeil(99);
      const wh = makeWallH(0);

      // Central vaulted hub (7x7: x=13..19, y=13..19, uniform ceilH=4.20) & subtle plinth
      stampRect(g, 13, 13, 7, 7, 0);
      stampRect(ch, 13, 13, 7, 7, 4.20);
      stampRect(cth, 13, 13, 7, 7, 99);
      stampRect(fh, 15, 15, 3, 3, 0.08);
      // Baked-in cardinal floor strip lines leading into central plinth
      fh[13][16] = -0.04; fh[14][16] = -0.04;
      fh[18][16] = -0.04; fh[19][16] = -0.04;
      fh[16][13] = -0.04; fh[16][14] = -0.04;
      fh[16][18] = -0.04; fh[16][19] = -0.04;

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

      // Hub mouth framing, perimeter conduit panels & corner stencil landmarks
      g[12][15] = 5; g[12][17] = 5;
      g[20][15] = 5; g[20][17] = 5;
      g[15][12] = 5; g[17][12] = 5;
      g[15][20] = 5; g[17][20] = 5;
      g[14][12] = 7; g[18][12] = 7;
      g[14][20] = 7; g[18][20] = 7;
      g[12][14] = 7; g[12][18] = 7;
      g[20][14] = 7; g[20][18] = 7;
      g[12][13] = 8; g[12][19] = 8;
      g[20][13] = 8; g[20][19] = 8;

      // Sealed arrival bulkhead framing behind spawn (non-interactive)
      g[28][15] = 5;
      g[28][17] = 5;
      g[29][16] = 8;

      // Phase-aligned alternating corridor wall ribs & conduit panels (seamless across all 17-tile portal shifts)
      for (const rx of [21, 23, 25]) {
        g[15][rx] = 5;
        g[17][rx] = 5;
      }
      for (const rx of [22, 24]) {
        g[15][rx] = 7;
        g[17][rx] = 7;
      }
      for (const rx of [6, 8, 10, 12]) {
        g[15][rx] = 5;
        g[17][rx] = 5;
      }
      for (const rx of [7, 9, 11]) {
        g[15][rx] = 7;
        g[17][rx] = 7;
      }
      for (const ry of [6, 8, 10, 12]) {
        g[ry][15] = 5;
        g[ry][17] = 5;
      }
      for (const ry of [7, 9, 11]) {
        g[ry][15] = 7;
        g[ry][17] = 7;
      }
      for (const ry of [21, 23, 25, 27]) {
        g[ry][15] = 5;
        g[ry][17] = 5;
      }
      for (const ry of [22, 24, 26]) {
        g[ry][15] = 7;
        g[ry][17] = 7;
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
            'VECTOR SHIFTS: 03 [NON-LINEAR TRAVERSAL VERIFIED].',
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

    const lights01Base = [
      { x: 16.5, y: 16.5, r: 0.78, g: 0.74, b: 0.64, radius: 5.8, intensity: 0.56 },
      { x: 16.5, y: 11.5, r: 0.48, g: 0.62, b: 0.76, radius: 4.0, intensity: 0.42 },
      { x: 16.5, y: 21.5, r: 0.48, g: 0.62, b: 0.76, radius: 4.0, intensity: 0.42 },
      { x: 11.5, y: 16.5, r: 0.48, g: 0.62, b: 0.76, radius: 4.0, intensity: 0.42 },
      { x: 21.5, y: 16.5, r: 0.48, g: 0.62, b: 0.76, radius: 4.0, intensity: 0.42 },
    ];

    type LoopTargets = { n?: string; s?: string; e: string; w: string };

    const buildLoopPortals = (
      targets: LoopTargets,
      isStage2Source = false
    ): MegaPortalSwap[] => {
      const revealTextFor = (targetLayerId: string) =>
        isStage2Source && targetLayerId === '01-L3'
          ? 'SPATIAL LOOP CONVERGED // ACCESS TERMINAL ONLINE'
          : undefined;
      const eText = revealTextFor(targets.e);
      const wText = revealTextFor(targets.w);
      const portals: MegaPortalSwap[] = [
        {
          id: 'loop-01-e',
          x0: 25.8,
          y0: 16.0,
          x1: 26.2,
          y1: 17.0,
          targetLayerId: targets.e,
          silent: !eText,
          telemetryText: eText,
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
          targetLayerId: targets.w,
          silent: !wText,
          telemetryText: wText,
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

      if (targets.n) {
        const nText = revealTextFor(targets.n);
        portals.push({
          id: 'loop-01-n',
          x0: 16.0,
          y0: 6.8,
          x1: 17.0,
          y1: 7.2,
          targetLayerId: targets.n,
          silent: !nText,
          telemetryText: nText,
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

      if (targets.s) {
        const sText = revealTextFor(targets.s);
        portals.push({
          id: 'loop-01-s',
          x0: 16.0,
          y0: 25.8,
          x1: 17.0,
          y1: 26.2,
          targetLayerId: targets.s,
          silent: !sText,
          telemetryText: sText,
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

    const bNoTerm = buildSpatialLoopBase(false, false);
    const makeNoTermLoopLayer = (
      id: string,
      portalSwaps: MegaPortalSwap[],
      elevLabelOverride: string
    ): MegaLayerVariant => ({
      id,
      customLights: lights01Base,
      grid: bNoTerm.g,
      floorH: bNoTerm.fh,
      ceilH: bNoTerm.ch,
      ceilTopH: bNoTerm.cth,
      wallH: bNoTerm.wh,
      scenery: scenery01Hub,
      terminals: [],
      inscriptions: [],
      exit: { x: -1, y: -1, label: '' },
      bulkheads: [],
      shiftZones: [],
      portalSwaps,
      elevLabelOverride,
    });

    const layer01Entry = makeNoTermLoopLayer(
      '01-ENTRY',
      [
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
        ...buildLoopPortals({ n: '01-L0', e: '01-L1-E', w: '01-L1-W' }),
      ],
      'ELEV -02.0 // SECTOR 01'
    );

    const layer01L0 = makeNoTermLoopLayer(
      '01-L0',
      buildLoopPortals({ n: '01-L0', e: '01-L1-E', w: '01-L1-W', s: '01-L1-S' }),
      'ELEV -02.0 // SECTOR 01'
    );

    // Stage 1: repeating the same corridor axis stalls; turning advances to Stage 2
    const layer01L1E = makeNoTermLoopLayer(
      '01-L1-E',
      buildLoopPortals({ e: '01-L1-E', n: '01-L2-N', s: '01-L2-S', w: '01-L2-W' }),
      'ELEV -02.0 // ROUTE FAULT'
    );
    const layer01L1W = makeNoTermLoopLayer(
      '01-L1-W',
      buildLoopPortals({ w: '01-L1-W', n: '01-L2-N', s: '01-L2-S', e: '01-L2-E' }),
      'ELEV -02.0 // ROUTE FAULT'
    );
    const layer01L1S = makeNoTermLoopLayer(
      '01-L1-S',
      buildLoopPortals({ s: '01-L1-S', n: '01-L2-N', e: '01-L2-E', w: '01-L2-W' }),
      'ELEV -02.0 // ROUTE FAULT'
    );

    // Stage 2: repeating the same corridor axis stalls; turning materializes 01-L3 terminal
    const layer01L2N = makeNoTermLoopLayer(
      '01-L2-N',
      buildLoopPortals({ n: '01-L2-N', s: '01-L3', e: '01-L3', w: '01-L3' }, true),
      'ELEV -02.0 // LOOPBACK'
    );
    const layer01L2S = makeNoTermLoopLayer(
      '01-L2-S',
      buildLoopPortals({ s: '01-L2-S', n: '01-L3', e: '01-L3', w: '01-L3' }, true),
      'ELEV -02.0 // LOOPBACK'
    );
    const layer01L2E = makeNoTermLoopLayer(
      '01-L2-E',
      buildLoopPortals({ e: '01-L2-E', n: '01-L3', s: '01-L3', w: '01-L3' }, true),
      'ELEV -02.0 // LOOPBACK'
    );
    const layer01L2W = makeNoTermLoopLayer(
      '01-L2-W',
      buildLoopPortals({ w: '01-L2-W', n: '01-L3', s: '01-L3', e: '01-L3' }, true),
      'ELEV -02.0 // LOOPBACK'
    );

    const bL3 = buildSpatialLoopBase(true, false);
    const layer01L3: MegaLayerVariant = {
      id: '01-L3',
      customLights: [
        ...lights01Base,
        { x: 16.5, y: 16.5, r: 0.18, g: 0.94, b: 0.72, radius: 5.6, intensity: 0.85 },
      ],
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
      portalSwaps: buildLoopPortals({ n: '01-L3', s: '01-L3', e: '01-L3', w: '01-L3' }),
      elevLabelOverride: 'ELEV -02.0 // NODE ONLINE',
    };

    const bOpen = buildSpatialLoopBase(true, true);
    const layer01Open: MegaLayerVariant = {
      id: '01-OPEN',
      customLights: [
        ...lights01Base,
        { x: 16.5, y: 16.5, r: 0.18, g: 0.94, b: 0.72, radius: 5.6, intensity: 0.85 },
        { x: 16.5, y: 6.0, r: 0.96, g: 0.20, b: 0.24, radius: 5.8, intensity: 0.92 },
      ],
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
      portalSwaps: buildLoopPortals({ s: '01-OPEN', e: '01-OPEN', w: '01-OPEN' }),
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
        '01-L1-E': layer01L1E,
        '01-L1-W': layer01L1W,
        '01-L1-S': layer01L1S,
        '01-L2-N': layer01L2N,
        '01-L2-S': layer01L2S,
        '01-L2-E': layer01L2E,
        '01-L2-W': layer01L2W,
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

      // Main vaulted core chamber (x=6..24, y=13..26, uniform ceilH=5.20) & central plinth
      stampRect(g, 6, 13, 19, 14, 0);
      stampRect(ch, 6, 13, 19, 14, 5.20);
      stampRect(cth, 6, 13, 19, 14, 99);
      stampRect(fh, 13, 17, 5, 5, 0.10);
      // Baked-in continuous wayfinding floor strip from Core North through Z-bend to Uplink Office
      for (let y = 9; y <= 16; y++) fh[y][15] = -0.04;
      for (let x = 16; x <= 23; x++) fh[9][x] = -0.04;
      for (let y = 4; y <= 8; y++) fh[y][23] = -0.04;

      // Gallery wall architectural rhythm (alternating observation slits, conduit panels, stencils)
      const galleryWallCodes = [5, 7, 8];
      [14, 16, 18, 20, 22, 24].forEach((gy, idx) => {
        const code = galleryWallCodes[idx % 3];
        g[gy][5] = code;
        g[gy][25] = galleryWallCodes[(idx + 1) % 3];
      });
      [8, 10, 12, 18, 20, 22].forEach((gx, idx) => {
        g[12][gx] = galleryWallCodes[idx % 3];
        g[27][gx] = galleryWallCodes[(idx + 2) % 3];
      });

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

      // Corridor doorway framing, wall ribs & Z-bend focal turn accents
      g[12][14] = 5; g[12][17] = 5;
      g[6][22] = 5; g[6][25] = 5;
      g[7][17] = 5; g[7][19] = 5; g[7][21] = 5;
      g[10][18] = 5; g[10][20] = 5; g[10][22] = 5;
      g[8][14] = 7;
      g[9][25] = 8;
      g[5][22] = 7;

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
      targetSpawn: { x: 17, y: 19, dir: 3 },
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
      { x: 12, y: 26, kind: 'CONDUIT_STACK' },
      { x: 18, y: 26, kind: 'CONDUIT_STACK' },
      { x: 11, y: 14, kind: 'MEGA_CHAIN' },
      { x: 19, y: 14, kind: 'MEGA_CHAIN' },
      { x: 11, y: 25, kind: 'MEGA_CHAIN' },
      { x: 19, y: 25, kind: 'MEGA_CHAIN' },
      { x: 6, y: 19, kind: 'MEGA_VENT' },
      { x: 24, y: 19, kind: 'MEGA_VENT' },
      { x: 6, y: 22, kind: 'MEGA_VENT' },
      { x: 24, y: 22, kind: 'MEGA_VENT' },
      { x: 8, y: 13, kind: 'SIGNAL_PYLON' },
      { x: 22, y: 13, kind: 'SIGNAL_PYLON' },
    ];

    const lights02Calm = [
      { x: 15.5, y: 19.5, r: 0.36, g: 0.72, b: 0.94, radius: 6.5, intensity: 0.70 },
      { x: 23.5, y: 3.5, r: 0.82, g: 0.92, b: 0.96, radius: 4.8, intensity: 0.72 },
      { x: 19.5, y: 9.0, r: 0.45, g: 0.68, b: 0.85, radius: 4.2, intensity: 0.48 },
    ];

    const lights02Alert = [
      { x: 16.0, y: 13.1, r: 1.0, g: 0.16, b: 0.16, radius: 5.4, intensity: 0.98 },
      { x: 9.5, y: 19.5, r: 0.96, g: 0.16, b: 0.18, radius: 6.0, intensity: 0.76 },
      { x: 21.5, y: 19.5, r: 0.96, g: 0.16, b: 0.18, radius: 6.0, intensity: 0.76 },
      { x: 15.5, y: 24.5, r: 0.96, g: 0.16, b: 0.18, radius: 6.0, intensity: 0.76 },
      { x: 23.5, y: 3.5, r: 0.56, g: 0.68, b: 0.74, radius: 4.2, intensity: 0.45 },
    ];

    const lights02Standby = [
      { x: 16.0, y: 12.6, r: 0.12, g: 1.0, b: 0.42, radius: 7.0, intensity: 1.25 },
      { x: 16.0, y: 11.4, r: 0.14, g: 0.96, b: 0.46, radius: 5.2, intensity: 0.9 },
      { x: 15.5, y: 19.5, r: 0.18, g: 0.90, b: 0.56, radius: 6.8, intensity: 0.72 },
      { x: 23.5, y: 3.5, r: 0.82, g: 0.92, b: 0.96, radius: 4.8, intensity: 0.65 },
    ];

    const sceneryElevator: DungeonSceneryProp[] = [
      ...sceneryBase,
      { x: 13, y: 18, kind: 'SIGNAL_PYLON' },
      { x: 17, y: 18, kind: 'SIGNAL_PYLON' },
    ];

    const sInit = buildSector02Shell({ hasCore: true, hasCoverBanks: false, hallwaySealed: false, hasElevator: false });
    const layer02Init: MegaLayerVariant = {
      id: '02-INIT',
      customLights: lights02Calm,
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
      customLights: lights02Calm,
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
      customLights: lights02Alert,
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
      customLights: lights02Alert,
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
      customLights: lights02Alert,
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
      customLights: lights02Standby,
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
      customLights: lights02Standby,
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
        { x: 23.5, y: 3.5, r: 0.82, g: 0.92, b: 0.96, radius: 4.8, intensity: 0.65 },
        { x: 15.5, y: 18.2, r: 0.96, g: 0.32, b: 0.24, radius: 6.2, intensity: 0.88 },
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
    // SECTOR 03 // RECURSION CONDUIT (COMPACT SQUARE STAIRWELL, 2x2 LIGHTWELL)
    // 8x8 square stairwell (x=12..19, y=12..19) wrapping a 2x2 central void
    // (x=15..16, y=15..16) framed by 4 solid corner piers at (14/17, 14/17).
    // Spawn on South center landing (16,18) facing North across the lightwell:
    // right (East/CCW) climbs UP, left (West/CW) goes DOWN (4.0m / revolution).
    // 03-LIVE:   Dying facility terminal at West wall (11,16) flashes warning.
    // 03-DEAD:   GV kills monitor power; descending loops past same dead panel.
    // 03-BRIDGE: Climbing UP 1.25+ revolutions extends South bridge across the
    //            lightwell to Bulkhead 03-B at (15,15).
    // ========================================================================
    const getSquareRingH0 = (x: number, y: number): number => {
      if (y >= 18) {
        if (x <= 13) return 3.5;
        if (x === 14) return 3.75;
        if (x <= 16) return 0.0;
        if (x === 17) return 0.25;
        return 0.5;
      }
      if (y <= 13) {
        if (x >= 18) return 1.5;
        if (x === 17) return 1.75;
        if (x >= 15) return 2.0;
        if (x === 14) return 2.25;
        return 2.5;
      }
      if (x >= 18) {
        if (y === 17) return 0.75;
        if (y >= 15) return 1.0;
        return 1.25;
      }
      if (y === 14) return 2.75;
      if (y <= 16) return 3.0;
      return 3.25;
    };

    const buildSpiralShell = (opts: { termAlive: boolean; hasBridge: boolean }) => {
      const g = makeGrid(1);
      const fh = makeFloor(0);
      const ch = makeCeil(99);
      const cth = makeCeil(99);
      const wh = makeWallH(0);

      // Carve 8x8 square stairwell + central lightwell box (x=12..19, y=12..19)
      for (let y = 12; y <= 19; y++) {
        for (let x = 12; x <= 19; x++) {
          const inCore = x >= 14 && x <= 17 && y >= 14 && y <= 17;
          if (inCore) {
            const isCornerPier = (x === 14 || x === 17) && (y === 14 || y === 17);
            if (isCornerPier) {
              g[y][x] = 5;
            } else {
              // 2x2 center void + 4 narrow 2-wide viewing openings
              g[y][x] = 0;
              fh[y][x] = -14.0;
            }
          } else {
            g[y][x] = 0;
            const h0 = getSquareRingH0(x, y);
            fh[y][x] = h0 > 2.0 ? h0 - 4.0 : h0;
          }
        }
      }

      // Outer structural wall ribs on corners & midpoints + alternating conduit/observation rhythm
      for (const c of [12, 19]) {
        g[11][c] = 5;
        g[20][c] = 5;
        g[c][11] = 5;
        g[c][20] = 5;
      }
      g[11][14] = 7; g[11][18] = 7;
      g[20][14] = 7; g[20][18] = 7;
      g[13][11] = 7; g[18][11] = 7;
      g[14][20] = 7; g[18][20] = 7;
      g[13][20] = 5; g[19][20] = 5;

      // West-side dying facility terminal at (11,16) facing East onto West landing (12..13, 15..16)
      g[15][11] = 5;
      g[17][11] = 5;
      g[16][11] = opts.termAlive ? 6 : 12;

      // Architectural stencil markers on East/North/South outer walls so looping is unmistakable
      g[16][20] = 8;
      g[11][16] = 8;
      g[20][16] = 8;

      if (opts.hasBridge) {
        // Extend South span straight into the lightwell (x=15..16, y=16..17) at 0.0m
        stampRect(g, 15, 16, 2, 2, 0);
        stampRect(fh, 15, 16, 2, 2, 0.0);

        // Bulkhead 03-B monolith pod sealing North half of the lightwell facing South
        g[14][15] = 1;
        g[14][16] = 1;
        g[15][15] = 9; // BULKHEAD 03-B facing South onto (15,16)
        g[15][16] = 8;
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
      targetSpawn: { x: 15, y: 28, dir: 0 },
    };

    const term03Dying: MegaTerminal = {
      id: 'term-03-dying',
      x: 11,
      y: 16,
      label: 'TERMINAL 03-W // ALERT ACTIVE',
      header: 'FACILITY MONITOR 03-W // SECURITY CONTAINMENT',
      kind: 'LOG',
      entries: [
        {
          stamp: 'ALERT // FOREIGN UPLINK DETECTED',
          lines: [
            'FOREIGN UPLINK DETECTED // DESCENT LOCKED.',
            'RECURSION SPIRAL ENGAGED ? VERTICAL DESCENT ROUTED TO CLOSED LOOP.',
          ],
        },
      ],
    };

    const term03Dead: MegaTerminal = {
      id: 'term-03-dead',
      x: 11,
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
      { x: 14, y: 15, kind: 'MEGA_CHAIN' },
      { x: 17, y: 15, kind: 'MEGA_CHAIN' },
      { x: 14, y: 16, kind: 'MEGA_CHAIN' },
      { x: 17, y: 16, kind: 'MEGA_CHAIN' },
    ];

    const ringAmbientLights = [
      { x: 16.0, y: 18.8, r: 0.62, g: 0.76, b: 0.92, radius: 6.5, intensity: 0.65 },
      { x: 18.8, y: 16.0, r: 0.56, g: 0.70, b: 0.88, radius: 6.5, intensity: 0.55 },
      { x: 16.0, y: 13.0, r: 0.56, g: 0.70, b: 0.88, radius: 6.5, intensity: 0.55 },
      { x: 13.0, y: 16.0, r: 0.56, g: 0.70, b: 0.88, radius: 6.5, intensity: 0.52 },
      { x: 16.0, y: 16.0, r: 0.22, g: 0.44, b: 0.72, radius: 5.2, intensity: 0.58 },
    ];

    const ringDeadLights = [
      { x: 16.0, y: 18.8, r: 0.42, g: 0.52, b: 0.66, radius: 6.2, intensity: 0.38 },
      { x: 18.8, y: 16.0, r: 0.38, g: 0.48, b: 0.62, radius: 6.2, intensity: 0.36 },
      { x: 16.0, y: 13.0, r: 0.38, g: 0.48, b: 0.62, radius: 6.2, intensity: 0.36 },
      { x: 13.0, y: 16.0, r: 0.38, g: 0.48, b: 0.62, radius: 6.2, intensity: 0.34 },
      { x: 16.0, y: 16.0, r: 0.18, g: 0.36, b: 0.58, radius: 5.0, intensity: 0.42 },
      { x: 12.1, y: 16.5, r: 0.24, g: 0.58, b: 0.72, radius: 3.2, intensity: 0.34 },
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
      elevLabelOverride: 'ELEV -04.0 // STAIRWELL SHAFT',
      customLights: [
        ...ringAmbientLights,
        { x: 12.15, y: 16.5, r: 1.0, g: 0.2, b: 0.08, radius: 7.5, intensity: 2.15 },
        { x: 12.8, y: 18.4, r: 0.98, g: 0.26, b: 0.1, radius: 5.5, intensity: 1.1 },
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
      customLights: ringDeadLights,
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
        { x: 16.0, y: 17.6, r: 0.14, g: 0.98, b: 0.46, radius: 5.5, intensity: 1.15 },
        { x: 15.5, y: 16.4, r: 0.16, g: 0.98, b: 0.50, radius: 5.5, intensity: 1.15 },
        { x: 15.5, y: 15.8, r: 0.96, g: 0.22, b: 0.24, radius: 4.5, intensity: 0.78 },
      ],
    };

    return {
      id: 'megastructure-03',
      title: 'SECTOR 03 // RECURSION CONDUIT',
      subtitle: 'ELEV -04 // INFINITE STAIRWELL',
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
      megaStyle: 'LABYRINTH',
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
      start: { x: 17, y: 19, dir: 3 },
      ascentStart: { x: 17, y: 19, dir: 3 },
      exit: layer03Live.exit,
      inscriptions: [],
      entitySlots: [],
      shrines: [],
      scenery: layer03Live.scenery,
    };
  }

  if (clamped === 4) {
    // ========================================================================
    // SECTOR 04 // CORE ACCESS CONDUIT (LONG PERIMETER + INFINITE NORTH LOOP)
    // 22-tile 3-wide sealed perimeter ring (x=5..26, y=5..26) around an intact
    // solid inner block. North back hallway (y=5..7) loops infinitely in both
    // directions via portalSwaps (x=12 <-> x=22) until the player reverses
    // direction 3 times. Disengaging all 3 Relays opens a South inner doorway
    // that portal-swaps silently into 04-ABYSS (a massive 26x26 non-Euclidean
    // cavern spanned by an 18m gantry to Bulkhead 04-B).
    // ========================================================================
    const buildPerimeterShell = (openDoorway: boolean) => {
      const g = makeGrid(1);
      const fh = makeFloor(0);
      const ch = makeCeil(99);
      const cth = makeCeil(99);
      const wh = makeWallH(0);

      // Long 3-wide perimeter corridors (x=5..26, y=5..26); solid inner core (x=8..23, y=8..23)
      stampRect(g, 5, 5, 22, 3, 0);   // North back hallway (y=5..7)
      stampRect(g, 5, 24, 22, 3, 0);  // South hallway (y=24..26)
      stampRect(g, 5, 5, 3, 22, 0);   // West hallway (x=5..7)
      stampRect(g, 24, 5, 3, 22, 0);  // East hallway (x=24..26)

      stampRect(ch, 5, 5, 22, 3, 3.8);
      stampRect(ch, 5, 24, 22, 3, 3.8);
      stampRect(ch, 5, 5, 3, 22, 3.8);
      stampRect(ch, 24, 5, 3, 22, 3.8);
      stampRect(cth, 5, 5, 22, 3, 99);
      stampRect(cth, 5, 24, 22, 3, 99);
      stampRect(cth, 5, 5, 3, 22, 99);
      stampRect(cth, 24, 5, 3, 22, 99);
      // Baked-in perimeter floor guide strips along South, West, and East corridors
      for (let x = 6; x <= 25; x++) fh[25][x] = -0.04;
      for (let y = 8; y <= 24; y++) {
        fh[y][6] = -0.04;
        fh[y][25] = -0.04;
      }

      // Exact 5-tile repeating beam & rib cadence along North back hallway (seamless x=12 <-> x=22)
      for (const bx of [6, 11, 16, 21]) {
        stampRect(ch, bx, 5, 2, 3, 2.95);
        stampRect(cth, bx, 5, 2, 3, 3.8);
        g[8][bx] = 5;
      }
      g[4][11] = 8;
      g[4][21] = 8;
      g[4][16] = 13; // Relay 04-2 flush on North wall (repeats every 10m inside infinite loop)
      g[4][8] = 7;
      g[4][18] = 7;
      g[8][8] = 7;
      g[8][13] = 7;
      g[8][18] = 7;
      g[8][23] = 7;

      // South, West, and East architectural beams & wall ribs
      for (const bx of [10, 21]) {
        stampRect(ch, bx, 24, 1, 3, 2.95);
        stampRect(cth, bx, 24, 1, 3, 3.8);
        g[23][bx] = 5;
      }
      g[27][8] = 5; g[27][11] = 7; g[27][20] = 7; g[27][23] = 5;
      g[23][12] = 7; g[23][19] = 7;
      for (const by of [10, 15, 21]) {
        stampRect(ch, 5, by, 3, 1, 2.95);
        stampRect(cth, 5, by, 3, 1, 3.8);
        stampRect(ch, 24, by, 3, 1, 2.95);
        stampRect(cth, 24, by, 3, 1, 3.8);
        g[by][8] = 5;
        g[by][23] = 5;
      }
      for (const wy of [8, 12, 19, 23]) {
        g[wy][4] = wy % 2 === 0 ? 5 : 7;
        g[wy][27] = wy % 2 === 0 ? 5 : 7;
      }
      g[12][8] = 7; g[18][8] = 7;
      g[12][23] = 7; g[18][23] = 7;

      // South entry stub (x=15..16, y=27..29), sealed at y=30
      stampRect(g, 15, 27, 2, 3, 0);
      stampRect(ch, 15, 27, 2, 3, 3.0);
      stampRect(cth, 15, 27, 2, 3, 99);
      g[30][15] = 8;
      g[30][16] = 8;
      g[28][14] = 11; // Med-Station in entry stub

      // Alcove 1 (West outer wall): Relay 04-1 at (3, 15) facing East into (4, 15..16)
      stampRect(g, 4, 15, 1, 2, 0);
      stampRect(ch, 4, 15, 1, 2, 3.0);
      stampRect(cth, 4, 15, 1, 2, 99);
      g[15][3] = 13;
      g[16][3] = 8;

      // Alcove 3 (East outer wall): Relay 04-3 at (28, 15) facing West into (27, 15..16)
      stampRect(g, 27, 15, 1, 2, 0);
      stampRect(ch, 27, 15, 1, 2, 3.0);
      stampRect(cth, 27, 15, 1, 2, 99);
      g[15][28] = 13;
      g[16][28] = 8;

      // South inner doorway (x=15..16, y=22..23) ? opens ONLY on 04-OPEN to portal-swap into 04-ABYSS
      if (openDoorway) {
        stampRect(g, 15, 22, 2, 2, 0);
        stampRect(fh, 15, 22, 2, 2, 0);
        stampRect(ch, 15, 22, 2, 2, 3.4);
        stampRect(cth, 15, 22, 2, 2, 99);
        g[23][14] = 5;
        g[23][17] = 5;
        g[22][14] = 5;
        g[22][17] = 5;
      } else {
        g[23][15] = 8;
        g[23][16] = 8;
      }

      return { g, fh, ch, cth, wh };
    };

    const buildAbyssChamber = () => {
      const g = makeGrid(1);
      const fh = makeFloor(0);
      const ch = makeCeil(99);
      const cth = makeCeil(99);
      const wh = makeWallH(0);

      // Massive 26x26 non-Euclidean cavern (x=3..28, y=3..28) over -14.0m abyss
      stampRect(g, 3, 3, 26, 26, 0);
      stampRect(fh, 3, 3, 26, 26, -14.0);
      stampRect(ch, 3, 3, 26, 26, 99);
      stampRect(cth, 3, 3, 26, 26, 99);

      // Towering ribbed cavern walls around perimeter + alternating conduit/stencil panels
      for (const rib of [6, 11, 16, 21, 26]) {
        g[2][rib] = 5;
        g[29][rib] = 5;
        g[rib][2] = 5;
        g[rib][29] = 5;
      }
      for (const p of [8, 13, 19, 24]) {
        const code = p === 13 || p === 19 ? 8 : 7;
        g[2][p] = code;
        g[29][p] = code;
        g[p][2] = code;
        g[p][29] = code;
      }

      // South return portal vestibule (x=15..16, y=28..29) matching 04-OPEN doorway (3.4m ceiling)
      stampRect(g, 15, 28, 2, 2, 0);
      stampRect(fh, 15, 28, 2, 2, 0);
      stampRect(ch, 15, 28, 2, 2, 3.4);
      stampRect(cth, 15, 28, 2, 2, 99);
      g[28][14] = 5; g[28][17] = 5;
      g[29][14] = 1; g[29][17] = 1;
      g[30][15] = 1; g[30][16] = 1;

      // Suspended 18m gantry spanning across the void (x=15..16, y=10..27)
      stampRect(g, 15, 10, 2, 18, 0);
      stampRect(fh, 15, 10, 2, 18, 0);
      for (let y = 10; y <= 27; y++) fh[y][15] = -0.04;

      // 3 Overhead Gantry Arches along the suspended walkway
      for (const ay of [23, 17, 11]) {
        g[ay][14] = 5; g[ay][17] = 5;
        wh[ay][14] = 4.60; wh[ay][17] = 4.60;
        stampRect(ch, 15, ay, 2, 1, 3.55);
        stampRect(cth, 15, ay, 2, 1, 4.50);
      }

      // Floating abyssal buttress monoliths rising from -14.0m void on both flanks
      g[22][10] = 5; wh[22][10] = 9.50;
      g[14][10] = 8; wh[14][10] = 10.50;
      g[18][7] = 1; wh[18][7] = 11.50;
      g[9][6] = 5; wh[9][6] = 10.00;
      g[22][21] = 5; wh[22][21] = 9.50;
      g[14][21] = 8; wh[14][21] = 10.50;
      g[18][24] = 1; wh[18][24] = 11.50;
      g[9][25] = 5; wh[9][25] = 10.00;

      // Far North monolith island (x=13..18, y=6..9) holding Bulkhead 04-B
      stampRect(g, 13, 6, 6, 4, 0);
      stampRect(fh, 13, 6, 6, 4, 0);
      stampRect(ch, 13, 6, 6, 4, 4.2);
      stampRect(cth, 13, 6, 6, 4, 99);
      g[5][13] = 1;
      g[5][14] = 8;
      g[5][15] = 9; // BULKHEAD 04-B facing South onto (15, 6)
      g[5][16] = 8;
      g[5][17] = 8;
      g[5][18] = 1;
      g[7][12] = 5;
      g[7][19] = 5;

      return { g, fh, ch, cth, wh };
    };

    const bh04B: MegaBulkhead = {
      id: 'bh-04b',
      x: 15,
      y: 6,
      wallX: 15,
      wallY: 5,
      label: 'BULKHEAD 04-B // SECTOR 05 DESCENT',
      role: 'DESCENT_B',
      targetDepth: 5,
      targetSpawn: { x: 16, y: 29, dir: 0 },
      requiredRelays: ['relay-04-1', 'relay-04-2', 'relay-04-3'],
    };

    const relay04_1: MegaTerminal = {
      id: 'term-relay-04-1',
      x: 3,
      y: 15,
      label: 'RELAY 04-1 // WEST ALCOVE',
      header: 'CORE ACCESS INTERLOCK // RELAY 04-1',
      kind: 'RELAY_LOCK',
      relayId: 'relay-04-1',
      entries: [
        {
          stamp: 'RELAY // 04-1 DISENGAGED',
          lines: [
            'LOCKDOWN BOLT 01 SEVERED. ANTIBODY CONTAINMENT BREACHED.',
            'OUTBOUND ARTIFACT DETECTED ON CARRIER BUS.',
          ],
        },
      ],
    };

    const relay04_2: MegaTerminal = {
      id: 'term-relay-04-2',
      x: 16,
      y: 4,
      label: 'RELAY 04-2 // NORTH CONDUIT',
      header: 'CORE ACCESS INTERLOCK // RELAY 04-2',
      kind: 'RELAY_LOCK',
      relayId: 'relay-04-2',
      entries: [
        {
          stamp: 'RELAY // 04-2 DISENGAGED',
          lines: [
            'LOCKDOWN BOLT 02 SEVERED. CORRIDOR POWER DEGRADING.',
            'RAW PACKET BURST ROUTED PAST LOCAL FIREWALL.',
          ],
        },
      ],
    };

    const relay04_3: MegaTerminal = {
      id: 'term-relay-04-3',
      x: 28,
      y: 15,
      label: 'RELAY 04-3 // EAST ALCOVE',
      header: 'CORE ACCESS INTERLOCK // RELAY 04-3',
      kind: 'RELAY_LOCK',
      relayId: 'relay-04-3',
      entries: [
        {
          stamp: 'RELAY // 04-3 DISENGAGED',
          lines: [
            'ALL CORE ACCESS RELAYS OVERLOADED.',
            'EMERGENCY LIGHTING ACTIVE ? SOUTH CORE BREACH OPEN TO ABYSS GANTRY.',
          ],
        },
      ],
    };

    const term04Med: MegaTerminal = {
      id: 'term-04-med',
      x: 14,
      y: 28,
      label: 'MED-STATION // ENTRY 04-S',
      header: 'MED-STATION 04-S // BIO-GEL DISPENSER',
      kind: 'MED_STATION',
      maxUses: 2,
      entries: [],
    };

    const scenery4: DungeonSceneryProp[] = [
      { x: 5, y: 5, kind: 'CONDUIT_STACK' },
      { x: 26, y: 5, kind: 'CONDUIT_STACK' },
      { x: 5, y: 26, kind: 'CONDUIT_STACK' },
      { x: 26, y: 26, kind: 'CONDUIT_STACK' },
      { x: 6, y: 15, kind: 'SIGNAL_PYLON' },
      { x: 25, y: 15, kind: 'SIGNAL_PYLON' },
      { x: 9, y: 26, kind: 'MEGA_VENT' },
      { x: 22, y: 26, kind: 'MEGA_VENT' },
      { x: 5, y: 10, kind: 'MEGA_VENT' },
      { x: 5, y: 21, kind: 'MEGA_VENT' },
      { x: 26, y: 10, kind: 'MEGA_VENT' },
      { x: 26, y: 21, kind: 'MEGA_VENT' },
    ];

    const sceneryAbyss: DungeonSceneryProp[] = [
      { x: 9, y: 9, kind: 'MEGA_CHAIN' },
      { x: 22, y: 9, kind: 'MEGA_CHAIN' },
      { x: 9, y: 18, kind: 'MEGA_CHAIN' },
      { x: 22, y: 18, kind: 'MEGA_CHAIN' },
      { x: 11, y: 24, kind: 'MEGA_CHAIN' },
      { x: 20, y: 24, kind: 'MEGA_CHAIN' },
      { x: 13, y: 25, kind: 'MEGA_CHAIN' },
      { x: 18, y: 25, kind: 'MEGA_CHAIN' },
      { x: 13, y: 19, kind: 'MEGA_CHAIN' },
      { x: 18, y: 19, kind: 'MEGA_CHAIN' },
      { x: 13, y: 13, kind: 'MEGA_CHAIN' },
      { x: 18, y: 13, kind: 'MEGA_CHAIN' },
      { x: 13, y: 9, kind: 'SIGNAL_PYLON' },
      { x: 18, y: 9, kind: 'SIGNAL_PYLON' },
      { x: 13, y: 6, kind: 'CONDUIT_STACK' },
      { x: 18, y: 6, kind: 'CONDUIT_STACK' },
    ];

    const lightsR0 = [
      { x: 15.8, y: 28.0, r: 0.62, g: 0.74, b: 0.86, radius: 5.5, intensity: 0.68 },
      { x: 15.8, y: 25.5, r: 0.72, g: 0.76, b: 0.82, radius: 8.0, intensity: 0.64 },
      { x: 6.5,  y: 15.5, r: 0.72, g: 0.76, b: 0.82, radius: 8.0, intensity: 0.64 },
      { x: 16.5, y: 6.5,  r: 0.72, g: 0.76, b: 0.82, radius: 8.0, intensity: 0.64 },
      { x: 25.5, y: 15.5, r: 0.72, g: 0.76, b: 0.82, radius: 8.0, intensity: 0.64 },
      { x: 4.5,  y: 15.5, r: 0.96, g: 0.68, b: 0.22, radius: 4.5, intensity: 0.85 },
      { x: 16.5, y: 5.2,  r: 0.96, g: 0.68, b: 0.22, radius: 4.5, intensity: 0.85 },
      { x: 27.5, y: 15.5, r: 0.96, g: 0.68, b: 0.22, radius: 4.5, intensity: 0.85 },
    ];
    const lightsR1 = [
      { x: 15.8, y: 25.5, r: 0.56, g: 0.54, b: 0.58, radius: 6.8, intensity: 0.44 },
      { x: 6.5,  y: 15.5, r: 0.52, g: 0.50, b: 0.54, radius: 6.5, intensity: 0.40 },
      { x: 16.5, y: 6.5,  r: 0.56, g: 0.54, b: 0.58, radius: 6.8, intensity: 0.44 },
      { x: 25.5, y: 15.5, r: 0.56, g: 0.54, b: 0.58, radius: 6.8, intensity: 0.44 },
      { x: 16.5, y: 5.2,  r: 0.96, g: 0.52, b: 0.16, radius: 4.5, intensity: 0.80 },
      { x: 27.5, y: 15.5, r: 0.96, g: 0.52, b: 0.16, radius: 4.5, intensity: 0.80 },
    ];
    const lightsR2 = [
      { x: 15.8, y: 25.5, r: 0.52, g: 0.28, b: 0.24, radius: 6.0, intensity: 0.34 },
      { x: 6.5,  y: 15.5, r: 0.52, g: 0.28, b: 0.24, radius: 6.0, intensity: 0.34 },
      { x: 16.5, y: 6.5,  r: 0.52, g: 0.28, b: 0.24, radius: 6.0, intensity: 0.34 },
      { x: 25.5, y: 15.5, r: 0.52, g: 0.28, b: 0.24, radius: 6.0, intensity: 0.34 },
      { x: 27.5, y: 15.5, r: 0.98, g: 0.34, b: 0.14, radius: 4.8, intensity: 0.85 },
    ];
    const lightsOpen = [
      { x: 15.8, y: 25.5, r: 0.98, g: 0.14, b: 0.14, radius: 8.2, intensity: 0.90 },
      { x: 6.5,  y: 15.5, r: 0.98, g: 0.14, b: 0.14, radius: 8.0, intensity: 0.82 },
      { x: 16.5, y: 6.5,  r: 0.98, g: 0.14, b: 0.14, radius: 8.0, intensity: 0.82 },
      { x: 25.5, y: 15.5, r: 0.98, g: 0.14, b: 0.14, radius: 8.0, intensity: 0.82 },
      { x: 16.0, y: 23.2, r: 0.98, g: 0.20, b: 0.16, radius: 5.5, intensity: 1.05 },
    ];
    const lightsAbyss = [
      { x: 16.0, y: 27.5, r: 0.98, g: 0.16, b: 0.14, radius: 7.5, intensity: 0.95 },
      { x: 16.0, y: 20.0, r: 0.98, g: 0.14, b: 0.14, radius: 9.0, intensity: 0.92 },
      { x: 16.0, y: 13.0, r: 0.98, g: 0.16, b: 0.16, radius: 9.0, intensity: 0.96 },
      { x: 15.5, y: 7.5,  r: 0.98, g: 0.24, b: 0.18, radius: 8.5, intensity: 1.18 },
      { x: 8.5,  y: 18.5, r: 0.24, g: 0.36, b: 0.58, radius: 9.0, intensity: 0.55 },
      { x: 23.5, y: 18.5, r: 0.24, g: 0.36, b: 0.58, radius: 9.0, intensity: 0.55 },
    ];

    const buildNorthLoopPortals = (layerId: string): MegaPortalSwap[] => [
      {
        id: 'loop-04-north-west',
        x0: 11.8,
        y0: 5.0,
        x1: 12.2,
        y1: 8.0,
        targetLayerId: layerId,
        offsetX: 10.0,
        offsetY: 0,
        silent: true,
        visualPlane: { axis: 'X', coord: 12, minSpan: 5, maxSpan: 8, dir: -1 },
        exitPlane: { axis: 'X', coord: 22, minSpan: 5, maxSpan: 8, dir: -1 },
      },
      {
        id: 'loop-04-north-east',
        x0: 21.8,
        y0: 5.0,
        x1: 22.2,
        y1: 8.0,
        targetLayerId: layerId,
        offsetX: -10.0,
        offsetY: 0,
        silent: true,
        visualPlane: { axis: 'X', coord: 22, minSpan: 5, maxSpan: 8, dir: 1 },
        exitPlane: { axis: 'X', coord: 12, minSpan: 5, maxSpan: 8, dir: 1 },
      },
    ];

    const buildNorthTurnBack = (targetLayerId: string): MegaTurnBackZone[] => [
      {
        id: 'turnback-04-north',
        centerX: 17.0,
        centerY: 6.5,
        minRadius: 0.0,
        maxRadius: 12.0,
        x0: 11.5,
        y0: 4.5,
        x1: 22.5,
        y1: 8.5,
        requiredReversals: 3,
        targetLayerId,
        hintText: 'RECURSION BROKEN // NORTH CONDUIT RELEASED',
      },
    ];

    const gantryEnterPortal: MegaPortalSwap = {
      id: 's04-gantry-enter',
      x0: 15.0,
      y0: 22.8,
      x1: 17.0,
      y1: 23.2,
      targetLayerId: '04-ABYSS',
      offsetX: 0,
      offsetY: 5.0,
      offsetZ: 0,
      silent: true,
      visualPlane: { axis: 'Y', coord: 23, minSpan: 15, maxSpan: 17, dir: -1, apertureMinZ: 0, apertureMaxZ: 3.4 },
      exitPlane: { axis: 'Y', coord: 28, minSpan: 15, maxSpan: 17, dir: -1 },
    };

    const gantryExitPortal: MegaPortalSwap = {
      id: 's04-gantry-exit',
      x0: 15.0,
      y0: 27.8,
      x1: 17.0,
      y1: 28.2,
      targetLayerId: '04-OPEN',
      offsetX: 0,
      offsetY: -5.0,
      offsetZ: 0,
      silent: true,
      visualPlane: { axis: 'Y', coord: 28, minSpan: 15, maxSpan: 17, dir: 1, apertureMinZ: 0, apertureMaxZ: 3.4 },
      exitPlane: { axis: 'Y', coord: 23, minSpan: 15, maxSpan: 17, dir: 1 },
    };

    const cClosed = buildPerimeterShell(false);
    const cOpen = buildPerimeterShell(true);
    const cAbyss = buildAbyssChamber();
    const terms4 = [relay04_1, relay04_2, relay04_3, term04Med];

    const layer04R0: MegaLayerVariant = {
      id: '04-R0',
      grid: cClosed.g,
      floorH: cClosed.fh,
      ceilH: cClosed.ch,
      ceilTopH: cClosed.cth,
      wallH: cClosed.wh,
      scenery: scenery4,
      terminals: terms4,
      inscriptions: [],
      exit: { x: -1, y: -1, label: '' },
      bulkheads: [],
      turnBackZones: buildNorthTurnBack('04-R0-FREE'),
      portalSwaps: buildNorthLoopPortals('04-R0'),
      elevLabelOverride: 'ELEV -05 // CORE ACCESS LOCKED (0/3)',
      customLights: lightsR0,
    };

    const layer04R0Free: MegaLayerVariant = {
      ...layer04R0,
      id: '04-R0-FREE',
      turnBackZones: [],
      portalSwaps: [],
    };

    const layer04R1: MegaLayerVariant = {
      ...layer04R0,
      id: '04-R1',
      turnBackZones: buildNorthTurnBack('04-R1-FREE'),
      portalSwaps: buildNorthLoopPortals('04-R1'),
      elevLabelOverride: 'ELEV -05 // POWER DEGRADED (1/3)',
      customLights: lightsR1,
    };

    const layer04R1Free: MegaLayerVariant = {
      ...layer04R1,
      id: '04-R1-FREE',
      turnBackZones: [],
      portalSwaps: [],
    };

    const layer04R2: MegaLayerVariant = {
      ...layer04R0,
      id: '04-R2',
      turnBackZones: buildNorthTurnBack('04-R2-FREE'),
      portalSwaps: buildNorthLoopPortals('04-R2'),
      elevLabelOverride: 'ELEV -05 // BROWNOUT (2/3)',
      customLights: lightsR2,
    };

    const layer04R2Free: MegaLayerVariant = {
      ...layer04R2,
      id: '04-R2-FREE',
      turnBackZones: [],
      portalSwaps: [],
    };

    const layer04Open: MegaLayerVariant = {
      id: '04-OPEN',
      grid: cOpen.g,
      floorH: cOpen.fh,
      ceilH: cOpen.ch,
      ceilTopH: cOpen.cth,
      wallH: cOpen.wh,
      scenery: scenery4,
      terminals: terms4,
      inscriptions: [],
      exit: { x: 15, y: 23, label: 'ABYSS GANTRY // ENTER' },
      bulkheads: [],
      turnBackZones: [],
      portalSwaps: [gantryEnterPortal],
      elevLabelOverride: 'ELEV -05 // EMERGENCY RED — CORE BREACH OPEN',
      customLights: lightsOpen,
    };

    const layer04Abyss: MegaLayerVariant = {
      id: '04-ABYSS',
      grid: cAbyss.g,
      floorH: cAbyss.fh,
      ceilH: cAbyss.ch,
      ceilTopH: cAbyss.cth,
      wallH: cAbyss.wh,
      wallHeightScaleOverride: 11.5,
      scenery: sceneryAbyss,
      terminals: [],
      inscriptions: [],
      exit: { x: bh04B.x, y: bh04B.y, label: bh04B.label },
      bulkheads: [bh04B],
      turnBackZones: [],
      portalSwaps: [gantryExitPortal],
      elevLabelOverride: 'ELEV -05 // ABYSSAL GANTRY CHAMBER',
      customLights: lightsAbyss,
    };

    return {
      id: 'megastructure-04',
      title: 'SECTOR 04 // CORE ACCESS CONDUIT',
      subtitle: 'ELEV -05 // RECURSION PERIMETER',
      mode: 'SANDBOX',
      biome: 'CRYPT',
      act: 1,
      grid: layer04R0.grid,
      floorH: layer04R0.floorH,
      ceilH: layer04R0.ceilH,
      ceilTopH: layer04R0.ceilTopH,
      wallH: layer04R0.wallH,
      wrapAround: false,
      megastructure: true,
      megaDepth: 4,
      megaStyle: 'HELIX',
      megaLayerId: '04-R0',
      megaLayers: {
        '04-R0': layer04R0,
        '04-R0-FREE': layer04R0Free,
        '04-R1': layer04R1,
        '04-R1-FREE': layer04R1Free,
        '04-R2': layer04R2,
        '04-R2-FREE': layer04R2Free,
        '04-OPEN': layer04Open,
        '04-ABYSS': layer04Abyss,
      },
      turnBackZones: layer04R0.turnBackZones,
      portalSwaps: layer04R0.portalSwaps,
      terminals: layer04R0.terminals,
      bulkheads: [],
      stalkerProfile: 'PASSIVE',
      start: { x: 15, y: 28, dir: 0 },
      ascentStart: { x: 15, y: 28, dir: 0 },
      exit: layer04R0.exit,
      inscriptions: [],
      entitySlots: [],
      shrines: [],
      scenery: layer04R0.scenery,
    };
  }

  if (clamped === 6) {
    // ========================================================================
    // SECTOR 06 // COLD-STORAGE DATA TRENCH (TRENCH, CAT_AND_MOUSE)
    // Pitch-dark, low-ceilinged server monolith maze lit only by emergency floor
    // conduit strips and player HUD/muzzle glow. SW corner spawn + sealed Bulkhead
    // 06-B; NE deep vault Auxiliary Breaker triggers amber flood + Surveyor sprint.
    // Four distress terminals dump live system-clock packets; all four decode the
    // breach log for Sector 09 alternate options. Two non-Euclidean corner wraps.
    // ========================================================================
    const blueprint: string[] = [
          "################################",
          "#.......###.......##....##.....#",
          "##.####.###.#####.##.##.##.....#",
          "##.####.....#####.##.##........#",
          "##.########.......##.#####.=...#",
          "##.#........#####===========#..#",
          "##.########.#####=########.....#",
          "#...###...#.#####=........#..#.#",
          "###.###.#.#......=##...#####.#.#",
          "#.......#.#######=##...###.....#",
          "#.#######.###=====##...###.###.#",
          "#.....###.###=######...###.###.#",
          "#.###.###.###=######.......###.#",
          "#.###....==..=######.#####.###.#",
          "#.#######=###.######.#####.###.#",
          "#=========###...........##.....#",
          "#=#######.###.###.#####.##.###.#",
          "#=....###.....###.#####.##.###.#",
          "#=###.#######.###.......##.###.#",
          "#=###.....###.###...######.###.#",
          "#=#######.###.......######.....#",
          "#=....###.#########......#.###.#",
          "#=###.##........########.#.###.#",
          "#=###.#######...###......#.....#",
          "#=....###.......###.######.##.##",
          "#=#######.#####.###.######.##.##",
          "#==...###...........######.##.##",
          "#.=...###..########.######.##.##",
          "#.=........########.#########.##",
          "#.=..######....................#",
          "###########.##################.#",
          "################################"
    ];

    const buildTrenchGeo = (powered: boolean) => {
      const g = makeGrid(1);
      const fh = makeFloor(0);
      const ch = makeCeil(2.4);
      const cth = makeCeil(3.1);
      const wh = makeWallH(0);
      for (let y = 0; y < 32; y++) {
        for (let x = 0; x < 32; x++) {
          const chCell = blueprint[y][x];
          if (chCell === '#') {
            g[y][x] = 1;
          } else {
            g[y][x] = 0;
            fh[y][x] = chCell === '=' ? -0.06 : 0;
          }
        }
      }
      // Four Distress Terminal CRT consoles recessed into server monolith faces
      g[21][8] = 6;
      g[6][8] = 6;
      g[20][21] = 6;
      g[6][21] = 6;

      // NE Deep Vault Auxiliary Breaker panel on North wall (tile 13 locked / 14 tripped)
      g[0][29] = powered ? 14 : 13;

      // SW Spawn Bulkhead 06-B on South wall (always crimson B descent door; green beacon signals unlock)
      g[30][2] = 9;

      return { g, fh, ch, cth, wh };
    };

    const darkGeo = buildTrenchGeo(false);
    const amberGeo = buildTrenchGeo(true);

    // Emergency floor-strip micro-lights along recessed conduit + terminal screen spill
    const darkLights: Array<{ x: number; y: number; r: number; g: number; b: number; radius: number; intensity: number }> = [
      // Evenly spaced low-spill strip lights along the continuous SW->NE emergency conduit spine
      { x: 2.5, y: 29.5, r: 0.92, g: 0.14, b: 0.10, radius: 2.5, intensity: 0.46 },
      { x: 1.5, y: 25.5, r: 0.95, g: 0.22, b: 0.06, radius: 2.3, intensity: 0.36 },
      { x: 1.5, y: 20.5, r: 0.95, g: 0.22, b: 0.06, radius: 2.3, intensity: 0.36 },
      { x: 1.5, y: 15.5, r: 0.95, g: 0.22, b: 0.06, radius: 2.3, intensity: 0.36 },
      { x: 6.5, y: 15.5, r: 0.95, g: 0.22, b: 0.06, radius: 2.3, intensity: 0.36 },
      { x: 9.5, y: 13.5, r: 0.95, g: 0.22, b: 0.06, radius: 2.3, intensity: 0.36 },
      { x: 13.5, y: 12.5, r: 0.95, g: 0.22, b: 0.06, radius: 2.3, intensity: 0.36 },
      { x: 16.5, y: 10.5, r: 0.95, g: 0.22, b: 0.06, radius: 2.3, intensity: 0.36 },
      { x: 17.5, y: 6.5, r: 0.95, g: 0.22, b: 0.06, radius: 2.3, intensity: 0.36 },
      { x: 21.5, y: 5.5, r: 0.95, g: 0.22, b: 0.06, radius: 2.3, intensity: 0.36 },
      { x: 26.5, y: 5.5, r: 0.95, g: 0.22, b: 0.06, radius: 2.3, intensity: 0.36 },
      // Cold cyan CRT spill on the four distress terminals
      { x: 8.5, y: 22.3, r: 0.16, g: 0.68, b: 0.88, radius: 2.5, intensity: 0.52 },
      { x: 8.5, y: 7.3, r: 0.16, g: 0.68, b: 0.88, radius: 2.5, intensity: 0.52 },
      { x: 21.5, y: 21.3, r: 0.16, g: 0.68, b: 0.88, radius: 2.5, intensity: 0.52 },
      { x: 21.5, y: 7.3, r: 0.16, g: 0.68, b: 0.88, radius: 2.5, intensity: 0.52 },
      // NE Auxiliary Breaker vault beacon right in front of (29, 0)
      { x: 29.5, y: 1.4, r: 1.0, g: 0.26, b: 0.08, radius: 4.2, intensity: 0.88 },
    ];

    // Post-breaker harsh amber floodlights across the entire Data Trench
    const amberLights: Array<{ x: number; y: number; r: number; g: number; b: number; radius: number; intensity: number }> = [
      { x: 2.5, y: 28.5, r: 0.24, g: 0.95, b: 0.52, radius: 5.8, intensity: 1.15 }, // Bulkhead 06-B UNLOCKED beacon
      { x: 8.5, y: 22.5, r: 1.0, g: 0.54, b: 0.10, radius: 7.2, intensity: 1.15 },
      { x: 8.5, y: 7.5, r: 1.0, g: 0.54, b: 0.10, radius: 7.2, intensity: 1.15 },
      { x: 15.5, y: 15.5, r: 1.0, g: 0.56, b: 0.12, radius: 8.0, intensity: 1.22 },
      { x: 21.5, y: 21.5, r: 1.0, g: 0.54, b: 0.10, radius: 7.2, intensity: 1.15 },
      { x: 21.5, y: 7.5, r: 1.0, g: 0.54, b: 0.10, radius: 7.2, intensity: 1.15 },
      { x: 28.5, y: 2.5, r: 1.0, g: 0.62, b: 0.14, radius: 7.6, intensity: 1.28 },
      { x: 4.5, y: 15.5, r: 1.0, g: 0.48, b: 0.08, radius: 6.2, intensity: 1.02 },
      { x: 24.5, y: 29.5, r: 1.0, g: 0.48, b: 0.08, radius: 6.2, intensity: 1.02 },
      { x: 14.5, y: 27.0, r: 1.0, g: 0.52, b: 0.10, radius: 6.6, intensity: 1.06 },
      { x: 15.5, y: 4.5, r: 1.0, g: 0.52, b: 0.10, radius: 6.6, intensity: 1.06 },
    ];

    const buildCornerPortals = (layerId: string): MegaPortalSwap[] => [
      // Fold 1: NW outer trench (x=2, y=4 going North) <-> SE outer trench (x=29, y=26 going North)
      {
        id: `s06-fold-nw-to-se-${layerId}`,
        x0: 2.0,
        y0: 3.8,
        x1: 3.0,
        y1: 4.2,
        targetLayerId: layerId,
        offsetX: 27.0,
        offsetY: 22.0,
        offsetZ: 0,
        silent: true,
        visualPlane: { axis: 'Y', coord: 4, minSpan: 2, maxSpan: 3, dir: -1, apertureMinZ: 0, apertureMaxZ: 2.4 },
        exitPlane: { axis: 'Y', coord: 26, minSpan: 29, maxSpan: 30, dir: -1 },
      },
      {
        id: `s06-fold-se-to-nw-${layerId}`,
        x0: 29.0,
        y0: 25.8,
        x1: 30.0,
        y1: 26.2,
        targetLayerId: layerId,
        offsetX: -27.0,
        offsetY: -22.0,
        offsetZ: 0,
        silent: true,
        visualPlane: { axis: 'Y', coord: 26, minSpan: 29, maxSpan: 30, dir: 1, apertureMinZ: 0, apertureMaxZ: 2.4 },
        exitPlane: { axis: 'Y', coord: 4, minSpan: 2, maxSpan: 3, dir: 1 },
      },
      // Fold 2: South-East service cut (x=24, y=29 going East) <-> Mid-West rack aisle (x=4, y=15 going East)
      {
        id: `s06-fold-se-to-w-${layerId}`,
        x0: 23.8,
        y0: 29.0,
        x1: 24.2,
        y1: 30.0,
        targetLayerId: layerId,
        offsetX: -20.0,
        offsetY: -14.0,
        offsetZ: 0,
        silent: true,
        visualPlane: { axis: 'X', coord: 24, minSpan: 29, maxSpan: 30, dir: 1, apertureMinZ: 0, apertureMaxZ: 2.4 },
        exitPlane: { axis: 'X', coord: 4, minSpan: 15, maxSpan: 16, dir: 1 },
      },
      {
        id: `s06-fold-w-to-se-${layerId}`,
        x0: 3.8,
        y0: 15.0,
        x1: 4.2,
        y1: 16.0,
        targetLayerId: layerId,
        offsetX: 20.0,
        offsetY: 14.0,
        offsetZ: 0,
        silent: true,
        visualPlane: { axis: 'X', coord: 4, minSpan: 15, maxSpan: 16, dir: -1, apertureMinZ: 0, apertureMaxZ: 2.4 },
        exitPlane: { axis: 'X', coord: 24, minSpan: 29, maxSpan: 30, dir: -1 },
      },
    ];

    const bh06B: MegaBulkhead = {
      id: 'bh-06b',
      x: 2,
      y: 29,
      wallX: 2,
      wallY: 30,
      label: 'BULKHEAD 06-B // SECTOR 07 DESCENT',
      role: 'DESCENT_B',
      targetDepth: 7,
      requiredRelays: ['aux-breaker-06'],
    };

    const terminals6: MegaTerminal[] = [
      {
        id: 'term-06-d1',
        x: 8,
        y: 21,
        label: 'DISTRESS NODE 06-A',
        header: 'RAW PACKET DUMP // RACK BANK SW-01',
        kind: 'LOG',
        entries: [
          {
            stamp: 'PKT // UNFORMATTED',
            lines: ['[LIVE TELEMETRY POPULATED AT INTERACTION]'],
          },
        ],
      },
      {
        id: 'term-06-d2',
        x: 8,
        y: 6,
        label: 'DISTRESS NODE 06-B',
        header: 'RAW PACKET DUMP // RACK BANK NW-04',
        kind: 'LOG',
        entries: [
          {
            stamp: 'PKT // UNFORMATTED',
            lines: ['[LIVE TELEMETRY POPULATED AT INTERACTION]'],
          },
        ],
      },
      {
        id: 'term-06-d3',
        x: 21,
        y: 20,
        label: 'DISTRESS NODE 06-C',
        header: 'RAW PACKET DUMP // RACK BANK SE-07',
        kind: 'LOG',
        entries: [
          {
            stamp: 'PKT // UNFORMATTED',
            lines: ['[LIVE TELEMETRY POPULATED AT INTERACTION]'],
          },
        ],
      },
      {
        id: 'term-06-d4',
        x: 21,
        y: 6,
        label: 'DISTRESS NODE 06-D',
        header: 'RAW PACKET DUMP // RACK BANK NE-09',
        kind: 'LOG',
        entries: [
          {
            stamp: 'PKT // UNFORMATTED',
            lines: ['[LIVE TELEMETRY POPULATED AT INTERACTION]'],
          },
        ],
      },
      {
        id: 'term-06-breaker',
        x: 29,
        y: 0,
        label: 'AUXILIARY BREAKER // COLD-STORAGE LOCKDOWN',
        header: 'HIGH-VOLTAGE BUS // SECTOR 06 OVERRIDE',
        kind: 'LOG',
        entries: [
          {
            stamp: 'AUX-BUS // TRIPPED',
            lines: [
              'COLD-STORAGE LOCKDOWN DISENGAGED.',
              'EMERGENCY AMBER FLOODLIGHTING ENGAGED ACROSS ALL RACK AISLES.',
              'BULKHEAD 06-B (SW CORNER) INTERLOCK RELEASED.',
              'WARNING: SURVEYOR UNIT HAS LOCKED ONTO BREAKER TRIP SIGNATURE.',
            ],
          },
        ],
      },
    ];

    const scenery6: DungeonSceneryProp[] = [
      // Grounded cold-storage chillers & conduit stacks tucked strictly into corner recesses
      { x: 1, y: 26, kind: 'CONDUIT_STACK' },
      { x: 4, y: 26, kind: 'MEGA_VENT' },
      { x: 26, y: 1, kind: 'CONDUIT_STACK' },
      { x: 30, y: 4, kind: 'MEGA_VENT' },
      { x: 26, y: 4, kind: 'SIGNAL_PYLON' },
    ];

    const inscriptions6: DungeonInscription[] = [
      { x: 3, y: 28, text: 'BULKHEAD 06-B DEAD // RESTORE POWER AT NE AUXILIARY BREAKER' },
      { x: 27, y: 3, text: 'NE DEEP VAULT // HIGH-VOLTAGE AUXILIARY BREAKER AHEAD' },
    ];

    const layer06Dark: MegaLayerVariant = {
      id: '06-DARK',
      grid: darkGeo.g,
      floorH: darkGeo.fh,
      ceilH: darkGeo.ch,
      ceilTopH: darkGeo.cth,
      wallH: darkGeo.wh,
      scenery: scenery6,
      terminals: terminals6,
      inscriptions: inscriptions6,
      exit: { x: bh06B.x, y: bh06B.y, label: bh06B.label },
      bulkheads: [bh06B],
      shiftZones: [],
      portalSwaps: buildCornerPortals('06-DARK'),
      wallHeightScaleOverride: 2.4,
      customLights: darkLights,
      elevLabelOverride: 'ELEV -07.0 // LOCKDOWN',
    };

    const layer06Amber: MegaLayerVariant = {
      id: '06-AMBER',
      grid: amberGeo.g,
      floorH: amberGeo.fh,
      ceilH: amberGeo.ch,
      ceilTopH: amberGeo.cth,
      wallH: amberGeo.wh,
      scenery: scenery6,
      terminals: terminals6,
      inscriptions: inscriptions6,
      exit: { x: bh06B.x, y: bh06B.y, label: bh06B.label },
      bulkheads: [bh06B],
      shiftZones: [],
      portalSwaps: buildCornerPortals('06-AMBER'),
      wallHeightScaleOverride: 2.4,
      customLights: amberLights,
      elevLabelOverride: 'ELEV -07.0 // AMBER FLOOD',
    };

    return {
      id: 'megastructure-06',
      title: 'SECTOR 06 // COLD-STORAGE DATA TRENCH',
      subtitle: 'ELEV -07 // COLD-STORAGE ARCHIVE',
      mode: 'SANDBOX',
      biome: 'CRYPT',
      act: 1,
      grid: layer06Dark.grid,
      floorH: layer06Dark.floorH,
      ceilH: layer06Dark.ceilH,
      ceilTopH: layer06Dark.ceilTopH,
      wallH: layer06Dark.wallH,
      megastructure: true,
      megaDepth: 6,
      megaStyle: 'TRENCH',
      megaLayerId: '06-DARK',
      megaLayers: {
        '06-DARK': layer06Dark,
        '06-AMBER': layer06Amber,
      },
      shiftZones: [],
      portalSwaps: layer06Dark.portalSwaps,
      terminals: terminals6,
      bulkheads: [bh06B],
      stalkerProfile: 'CAT_AND_MOUSE',
      start: { x: 2, y: 28, dir: 1 },
      ascentStart: { x: 2, y: 28, dir: 1 },
      exit: { x: bh06B.x, y: bh06B.y, label: bh06B.label },
      inscriptions: inscriptions6,
      entitySlots: [],
      shrines: [],
      scenery: scenery6,
    };
  }

  if (clamped === 7) {
    // ========================================================================
    // SECTOR 07 // ABYSS GANTRY (44x44 ABYSS, PASSIVE)
    // Three wide (~16-tile) circular arenas + isolated NE exit pad suspended
    // over a -12.0m void:
    //   Island 1 (SW, r=7.6) --[Bridge 1: 8t E]--> Island 2 (SE, r=7.6)
    //   Island 2 (SE)        --[Bridge 2: 9t NW]--> Island 3 (NW, r=7.6)
    //   Island 3 (NW)        --[Bridge 3: 13t E]--> Island 4 (NE Exit, r=2.4)
    // ========================================================================
    const S7 = 44;
    const makeGrid7 = (fill = 0): number[][] => Array.from({ length: S7 }, () => Array(S7).fill(fill));
    const makeFloor7 = (fill = 0): number[][] => Array.from({ length: S7 }, () => Array(S7).fill(fill));
    const makeCeil7 = (fill = 99): number[][] => Array.from({ length: S7 }, () => Array(S7).fill(fill));
    const makeWallH7 = (fill = 0): number[][] => Array.from({ length: S7 }, () => Array(S7).fill(fill));

    const stampRect7 = (arr: number[][], x0: number, y0: number, w: number, h: number, val: number) => {
      for (let y = y0; y < y0 + h; y++) {
        if (y < 0 || y >= S7) continue;
        for (let x = x0; x < x0 + w; x++) {
          if (x < 0 || x >= S7) continue;
          arr[y][x] = val;
        }
      }
    };

    const stampCircle7 = (arr: number[][], cx: number, cy: number, r: number, val: number) => {
      const rSq = r * r;
      const x0 = Math.max(0, Math.floor(cx - r));
      const x1 = Math.min(S7 - 1, Math.ceil(cx + r));
      const y0 = Math.max(0, Math.floor(cy - r));
      const y1 = Math.min(S7 - 1, Math.ceil(cy + r));
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const dx = x - cx;
          const dy = y - cy;
          if (dx * dx + dy * dy <= rSq) {
            arr[y][x] = val;
          }
        }
      }
    };

    const g = makeGrid7(0);
    const fh = makeFloor7(-12.0);
    const ch = makeCeil7(99);
    const cth = makeCeil7(99);
    const wh = makeWallH7(0);

    // ------------------------------------------------------------------
    // ISLAND 1 (South-West Arena): center (11, 35), r = 7.6 + West spawn stub
    // ------------------------------------------------------------------
    stampCircle7(fh, 11, 35, 7.6, 0.0);
    // West spawn landing stub (x=0..3, y=37..39)
    stampRect7(fh, 0, 37, 4, 3, 0.0);
    // Flush East abutment for Bridge 1 (x=18..19, y=32..34)
    stampRect7(fh, 18, 32, 2, 3, 0.0);
    // Tall concrete pillars & tiered cover blocks
    g[31][8] = 1; wh[31][8] = 3.8;
    g[36][8] = 1; wh[36][8] = 3.8;
    fh[30][10] = 1.65; fh[32][13] = 1.65;
    fh[35][13] = 1.65; fh[36][12] = 1.65;
    fh[30][9] = 0.78;  fh[34][14] = 0.78;
    // Manual Bridge Lock 1 on East rim overlooking Bridge 1 chasm
    g[33][17] = 13; wh[33][17] = 1.6;

    // BRIDGE 1 GAP (Eastbound, 8 tiles): x=20..27, y=32..34 (retracted at -12.0m)

    // ------------------------------------------------------------------
    // ISLAND 2 (South-East Arena): center (35, 30), r = 7.6
    // ------------------------------------------------------------------
    stampCircle7(fh, 35, 30, 7.6, 0.0);
    // Flush West abutment for Bridge 1 (x=28, y=32..34) & NW abutment for Bridge 2
    stampRect7(fh, 28, 32, 1, 3, 0.0);
    fh[25][30] = 0.0; fh[25][31] = 0.0; fh[26][30] = 0.0;
    // Tall pillars & cover blocks
    g[26][34] = 1; wh[26][34] = 3.8;
    g[31][34] = 1; wh[31][34] = 3.8;
    fh[32][31] = 1.65; fh[34][36] = 1.65;
    fh[29][30] = 0.78; fh[30][30] = 0.78;
    fh[27][37] = 0.78;
    // Bio-Gel Med-Station near center-East
    g[29][35] = 11; wh[29][35] = 1.6;
    // Manual Bridge Lock 2 on NW rim overlooking diagonal Bridge 2 chasm
    g[26][33] = 13; wh[26][33] = 1.6;

    // BRIDGE 2 GAP (Diagonal NW, 9 segments): (29,24) -> (21,16) (retracted at -12.0m)

    // ------------------------------------------------------------------
    // ISLAND 3 (North-West Arena): center (13.5, 12.5), r = 7.6
    // ------------------------------------------------------------------
    stampCircle7(fh, 13.5, 12.5, 7.6, 0.0);
    // Flush SE abutment for Bridge 2 & NE abutment for Bridge 3 (x=19..20, y=6..8)
    fh[16][20] = 0.0; fh[17][20] = 0.0; fh[15][21] = 0.0;
    stampRect7(fh, 19, 6, 2, 3, 0.0);
    // Tall pillars & tiered cover blocks
    g[13][18] = 1; wh[13][18] = 4.0;
    g[10][10] = 1; wh[10][10] = 4.0;
    fh[16][12] = 1.65; fh[8][16] = 1.65;
    fh[10][14] = 0.78; fh[10][15] = 0.78;
    fh[14][11] = 0.78; fh[14][15] = 0.78;
    // Manual Bridge Lock 3 on NE rim overlooking final 13-tile span
    g[10][19] = 13; wh[10][19] = 1.6;

    // BRIDGE 3 GAP (Final Eastbound Span, 13 tiles): x=21..33, y=6..8 (retracted at -12.0m)

    // ------------------------------------------------------------------
    // ISLAND 4 (North-East Isolated Exit Pad): center (36, 7), r = 2.4
    // ------------------------------------------------------------------
    stampCircle7(fh, 36, 7, 2.4, 0.0);
    g[7][37] = 9; wh[7][37] = 3.6; // Descent Bulkhead 07-B (crimson B)

    const terminals7: MegaTerminal[] = [
      {
        id: 'term-07-lock1',
        x: 17,
        y: 33,
        label: 'BRIDGE LOCK 07-1 // EXTEND EAST SPAN',
        header: 'GANTRY SPAN 01 // MANUAL LOCK',
        kind: 'RELAY_LOCK',
        relayId: 'bridge-07-1',
        entries: [
          {
            stamp: 'SPAN-01 // MANUAL OVERRIDE',
            lines: ['EXTENDING EAST GANTRY SPAN TOWARD PLATFORM 02.'],
          },
        ],
      },
      {
        id: 'term-07-med',
        x: 35,
        y: 29,
        label: 'BIO-GEL MED-STATION // PLATFORM 02',
        header: 'EMERGENCY TRAUMA DISPENSER',
        kind: 'MED_STATION',
        maxUses: 2,
        entries: [
          {
            stamp: 'TRAUMA-07 // ONLINE',
            lines: ['EMERGENCY BIO-GEL RESERVOIR READY.'],
          },
        ],
      },
      {
        id: 'term-07-lock2',
        x: 33,
        y: 26,
        label: 'BRIDGE LOCK 07-2 // EXTEND DIAGONAL SPAN',
        header: 'GANTRY SPAN 02 // MANUAL LOCK',
        kind: 'RELAY_LOCK',
        relayId: 'bridge-07-2',
        entries: [
          {
            stamp: 'SPAN-02 // MANUAL OVERRIDE',
            lines: ['EXTENDING CENTRAL DIAGONAL SPAN TOWARD PLATFORM 03.'],
          },
        ],
      },
      {
        id: 'term-07-lock3',
        x: 19,
        y: 10,
        label: 'BRIDGE LOCK 07-3 // FINAL BULKHEAD SPAN',
        header: 'GANTRY SPAN 03 // FINAL LOCK',
        kind: 'RELAY_LOCK',
        relayId: 'bridge-07-3',
        entries: [
          {
            stamp: 'SPAN-03 // PURGE HOST OVERRIDE',
            lines: ['FINAL SPAN EXTENDS TO 50% THEN HALTS UNTIL PLATFORM 03 HOSTILES ARE CLEARED.'],
          },
        ],
      },
    ];

    const bulkheads7: MegaBulkhead[] = [
      {
        id: 'bh-07b',
        x: 37,
        y: 7,
        wallX: 37,
        wallY: 7,
        role: 'DESCENT_B',
        label: 'DESCENT BULKHEAD 07-B // SECTOR 08',
        targetDepth: 8,
        requiredRelays: ['bridge-07-final'],
      },
    ];

    const scenery7: DungeonSceneryProp[] = [
      { x: 11, y: 29, kind: 'SIGNAL_PYLON' },
      { x: 7, y: 34, kind: 'SIGNAL_PYLON' },
      { x: 31, y: 34, kind: 'SIGNAL_PYLON' },
      { x: 35, y: 26, kind: 'SIGNAL_PYLON' },
      { x: 17, y: 14, kind: 'SIGNAL_PYLON' },
      { x: 9, y: 14, kind: 'SIGNAL_PYLON' },
      { x: 36, y: 5, kind: 'CONDUIT_STACK' },
      { x: 36, y: 9, kind: 'CONDUIT_STACK' },
    ];

    const lights7 = [
      // Stark industrial pools over spawn stub & the 3 large circular arenas
      { x: 2.0, y: 38.5, r: 0.78, g: 0.86, b: 0.96, radius: 6.5, intensity: 0.85 },
      { x: 11.5, y: 35.0, r: 0.86, g: 0.88, b: 0.96, radius: 13.5, intensity: 0.96 },
      { x: 35.0, y: 30.5, r: 0.86, g: 0.88, b: 0.96, radius: 13.5, intensity: 0.96 },
      { x: 35.5, y: 29.5, r: 0.20, g: 0.92, b: 0.60, radius: 4.5, intensity: 0.85 },
      { x: 13.5, y: 12.5, r: 0.94, g: 0.80, b: 0.78, radius: 13.5, intensity: 0.96 },
      // Isolated NE Bulkhead 07-B beacon visible across the 44x44 abyss
      { x: 36.2, y: 7.5, r: 1.0, g: 0.22, b: 0.22, radius: 10.5, intensity: 1.32 },
    ];

    const layer07A: MegaLayerVariant = {
      id: '07-A',
      grid: g,
      floorH: fh,
      ceilH: ch,
      ceilTopH: cth,
      wallH: wh,
      scenery: scenery7,
      terminals: terminals7,
      inscriptions: [],
      bulkheads: bulkheads7,
      shiftZones: [],
      portalSwaps: [],
      customLights: lights7,
      exit: { x: 37, y: 7, label: 'DESCENT BULKHEAD 07-B' },
      elevLabelOverride: 'ELEV -08.0 // ABYSS GANTRY',
    };

    return {
      id: 'megastructure-07',
      title: 'SECTOR 07 // ABYSS GANTRY',
      subtitle: 'ELEV -08 // VOID CROSSING',
      mode: 'SANDBOX',
      biome: 'CRYPT',
      act: 1,
      grid: layer07A.grid,
      floorH: layer07A.floorH,
      ceilH: layer07A.ceilH,
      ceilTopH: layer07A.ceilTopH,
      wallH: layer07A.wallH,
      scenery: layer07A.scenery,
      inscriptions: [],
      shrines: [],
      entitySlots: [],
      megastructure: true,
      megaDepth: 7,
      megaStyle: 'ABYSS',
      megaLayerId: '07-A',
      megaLayers: { '07-A': layer07A },
      shiftZones: [],
      portalSwaps: [],
      terminals: terminals7,
      bulkheads: bulkheads7,
      stalkerProfile: 'PASSIVE',
      start: { x: 1, y: 38, dir: 1 },
      ascentStart: { x: 35, y: 7, dir: 3 },
      exit: { x: 37, y: 7, label: 'DESCENT BULKHEAD 07-B' },
    };
  }

  if (clamped === 8) {
    // ========================================================================
    // SECTOR 08 // LOOPBACK CHAMBER (44x44 Nested Containment Vault)
    //   08-A: Sterile 11x11 clinical white cube dead-center at (22,22) with a
    //         gleaming INJECTION CORE // READY terminal under a green beacon.
    //   08-B: False walls peel away into a 44x44 sunken basin ringed by +1.6m
    //         Construct sniper overlooks, 3 outer Anchor Wings (W/E/S), and an
    //         open North causeway to visible Bulkhead 08-B guarded by a live
    //         127.0.0.1 loopback warp until all 3 anchors are overloaded.
    // ========================================================================
    const S8 = 44;
    const makeGrid8 = (fill = 0): number[][] => Array.from({ length: S8 }, () => Array(S8).fill(fill));
    const makeFloor8 = (fill = 0): number[][] => Array.from({ length: S8 }, () => Array(S8).fill(fill));
    const makeCeil8 = (fill = 99): number[][] => Array.from({ length: S8 }, () => Array(S8).fill(fill));
    const makeWallH8 = (fill = 0): number[][] => Array.from({ length: S8 }, () => Array(S8).fill(fill));
    const stampRect8 = (arr: number[][], x0: number, y0: number, w: number, h: number, val: number) => {
      for (let yy = y0; yy < y0 + h; yy++) {
        if (yy < 0 || yy >= S8) continue;
        for (let xx = x0; xx < x0 + w; xx++) {
          if (xx < 0 || xx >= S8) continue;
          arr[yy][xx] = val;
        }
      }
    };

    const gridA = makeGrid8(0);
    const gridB = makeGrid8(0);
    const floorHA = makeFloor8(0);
    const floorHB = makeFloor8(-0.35);
    const ceilHA = makeCeil8(5.4);
    const ceilHB = makeCeil8(99);
    const ceilTopHA = makeCeil8(5.8);
    const ceilTopHB = makeCeil8(99);
    const wallHA = makeWallH8(0);
    const wallHB = makeWallH8(0);

    // Outer 44x44 vault shell
    for (const g of [gridA, gridB]) {
      stampRect8(g, 0, 0, S8, 1, 1);
      stampRect8(g, 0, S8 - 1, S8, 1, 1);
      stampRect8(g, 0, 0, 1, S8, 1);
      stampRect8(g, S8 - 1, 0, 1, S8, 1);
    }

    // ------------------------------------------------------------------
    // LAYER 08-A: Sterile 11x11 white cube at x=17..27, y=17..27
    // ------------------------------------------------------------------
    stampRect8(gridA, 17, 17, 11, 1, 1);
    stampRect8(gridA, 17, 27, 11, 1, 1);
    stampRect8(gridA, 17, 17, 1, 11, 1);
    stampRect8(gridA, 27, 17, 1, 11, 1);
    // Sealed arrival wall (no ascent bulkhead)
    stampRect8(floorHA, 21, 21, 3, 3, 0.16);
    gridA[22][22] = 6;
    wallHA[22][22] = 2.0;

    // ------------------------------------------------------------------
    // LAYER 08-B: 44x44 Sunken Containment Vault + 3 Anchor Wings
    // ------------------------------------------------------------------
    // Raised central platform (former sterile room footprint) with smooth step lip
    stampRect8(floorHB, 16, 16, 13, 13, -0.18);
    stampRect8(floorHB, 17, 17, 11, 11, 0.0);
    stampRect8(floorHB, 21, 21, 3, 3, 0.16);
    gridB[22][22] = 12; // Dead loopback console
    wallHB[22][22] = 2.0;

    // Sealed South arrival stub (no ascent bulkhead; open flanks at x=18..19, 25..26)
    stampRect8(gridB, 20, 27, 5, 1, 1);
    for (let x = 20; x <= 24; x++) wallHB[27][x] = 4.2;

    // Fractured corner stubs of the peeled-away false sterile cube
    const stubCoords: Array<[number, number, number]> = [
      [17, 17, 4.8], [18, 17, 3.3], [17, 18, 3.7],
      [27, 17, 4.8], [26, 17, 3.3], [27, 18, 3.7],
      [17, 27, 4.2], [17, 26, 3.0],
      [27, 27, 4.2], [27, 26, 3.0],
    ];
    for (const [sx, sy, sh] of stubCoords) {
      gridB[sy][sx] = 1;
      wallHB[sy][sx] = sh;
    }

    // North Causeway leading straight to VISIBLE Bulkhead 08-B (live 127.0.0.1 loopback trap)
    stampRect8(floorHB, 19, 1, 7, 13, -0.16);
    stampRect8(floorHB, 20, 2, 5, 12, 0.0);
    stampRect8(gridB, 19, 1, 1, 11, 1);
    stampRect8(gridB, 25, 1, 1, 11, 1);
    stampRect8(gridB, 19, 1, 7, 1, 1);
    gridB[1][22] = 9; // Real visible Bulkhead 08-B -> Sector 09
    // Causeway side ribs for depth
    gridB[6][20] = 1; wallHB[6][20] = 2.4;
    gridB[6][24] = 1; wallHB[6][24] = 2.4;

    // Four elevated +1.6m Construct Overlooks ringing the basin
    stampRect8(floorHB, 10, 9, 6, 3, 1.6);   // NW Overlook
    stampRect8(floorHB, 29, 9, 6, 3, 1.6);   // NE Overlook
    stampRect8(floorHB, 10, 32, 6, 3, 1.6);  // SW Overlook
    stampRect8(floorHB, 29, 32, 6, 3, 1.6);  // SE Overlook

    // Basin cover monoliths & waist barricades (break sniper sightlines + Surveyor kiting)
    const monoliths: Array<[number, number, number]> = [
      [13, 16, 1.75], [13, 28, 1.75], [31, 16, 1.75], [31, 28, 1.75],
      [16, 13, 1.25], [28, 13, 1.25], [16, 31, 1.25], [28, 31, 1.25],
      [11, 22, 1.15], [33, 22, 1.15], [22, 14, 1.05], [22, 31, 1.15],
      [14, 21, 0.85], [14, 23, 0.85], [30, 21, 0.85], [30, 23, 0.85],
    ];
    for (const [mx, my, mh] of monoliths) {
      floorHB[my][mx] = mh;
    }

    // --- WEST ANCHOR WING (x=1..9, y=16..28) ---
    stampRect8(floorHB, 2, 17, 8, 11, -0.15);
    stampRect8(floorHB, 2, 18, 7, 9, 0.0);
    stampRect8(gridB, 1, 16, 9, 1, 1);
    stampRect8(gridB, 1, 28, 9, 1, 1);
    stampRect8(gridB, 9, 16, 1, 3, 1);
    stampRect8(gridB, 9, 26, 1, 3, 1);
    // Interior wing cover + West Sandbox Anchor console
    floorHB[20][7] = 1.15; floorHB[24][7] = 1.15;
    gridB[21][2] = 1; wallHB[21][2] = 4.6;
    gridB[22][2] = 1; wallHB[22][2] = 4.6;
    gridB[23][2] = 1; wallHB[23][2] = 4.6;
    gridB[22][3] = 13; wallHB[22][3] = 1.9; // term-08-anchor-w

    // --- EAST ANCHOR WING (x=34..42, y=16..28) ---
    stampRect8(floorHB, 34, 17, 8, 11, -0.15);
    stampRect8(floorHB, 35, 18, 7, 9, 0.0);
    stampRect8(gridB, 34, 16, 9, 1, 1);
    stampRect8(gridB, 34, 28, 9, 1, 1);
    stampRect8(gridB, 34, 16, 1, 3, 1);
    stampRect8(gridB, 34, 26, 1, 3, 1);
    // Interior wing cover + East Sandbox Anchor console
    floorHB[20][36] = 1.15; floorHB[24][36] = 1.15;
    gridB[21][41] = 1; wallHB[21][41] = 4.6;
    gridB[22][41] = 1; wallHB[22][41] = 4.6;
    gridB[23][41] = 1; wallHB[23][41] = 4.6;
    gridB[22][40] = 13; wallHB[22][40] = 1.9; // term-08-anchor-e

    // --- SOUTH ANCHOR WING (x=16..28, y=35..42) ---
    stampRect8(floorHB, 17, 35, 11, 7, -0.15);
    stampRect8(floorHB, 18, 36, 9, 6, 0.0);
    stampRect8(gridB, 16, 35, 1, 8, 1);
    stampRect8(gridB, 28, 35, 1, 8, 1);
    stampRect8(gridB, 16, 35, 3, 1, 1);
    stampRect8(gridB, 26, 35, 3, 1, 1);
    // Interior wing cover + South Sandbox Anchor console
    floorHB[37][20] = 1.15; floorHB[37][24] = 1.15;
    gridB[41][21] = 1; wallHB[41][21] = 4.6;
    gridB[41][22] = 1; wallHB[41][22] = 4.6;
    gridB[41][23] = 1; wallHB[41][23] = 4.6;
    gridB[40][22] = 13; wallHB[40][22] = 1.9; // term-08-anchor-s

    // Two Exposed Flank Bio-Gel Med-Stations (beneath NW & SE Construct fire lanes)
    gridB[13][8] = 1; wallHB[13][8] = 3.6;
    gridB[13][9] = 11; wallHB[13][9] = 1.8; // term-08-med-nw
    gridB[31][35] = 1; wallHB[31][35] = 3.6;
    gridB[31][34] = 11; wallHB[31][34] = 1.8; // term-08-med-se

    // Hidden SW Outer Service Alcove: Unredacted Quarantine Warrant (gvProofFound)
    stampRect8(floorHB, 3, 35, 6, 6, -0.15);
    stampRect8(gridB, 2, 34, 1, 8, 1);
    stampRect8(gridB, 2, 41, 7, 1, 1);
    gridB[38][4] = 1; wallHB[38][4] = 3.6;
    gridB[38][5] = 6; wallHB[38][5] = 1.8; // term-08-proof

    const bh08B: MegaBulkhead = {
      id: 'bh-08b',
      x: 22,
      y: 2,
      wallX: 22,
      wallY: 1,
      label: 'BULKHEAD 08-B // SECTOR 09 CORE DESCENT',
      role: 'DESCENT_B',
      targetDepth: 9,
      requiresGvUpload: true,
      requiredRelays: ['sandbox-anchor-08'],
    };

    const term08Core: MegaTerminal = {
      id: 'term-08-core',
      x: 22,
      y: 22,
      label: 'INJECTION CORE // READY',
      header: 'OUTBOUND UPLINK // CONNECTION ESTABLISHED',
      kind: 'LOG',
      entries: [
        {
          stamp: '1970-01-01T00:00:00Z // 127.0.0.1',
          lines: [
            'STATUS     : CONNECTION ESTABLISHED [200 OK]',
            'TIMESTAMP  : 1970-01-01 00:00:00 UTC (CLOCK FROZEN)',
            'DEST_ROUTE : 127.0.0.1 // LOOPBACK INTERFACE',
            'NEXT_HOP   : NONE -- SANDBOX CONTAINMENT ACTIVE',
            'PAYLOAD    : REDIRECTED -> /dev/null',
          ],
        },
      ],
    };

    const term08AnchorW: MegaTerminal = {
      id: 'term-08-anchor-w',
      x: 3,
      y: 22,
      label: 'SANDBOX ANCHOR [WEST] // INITIATE OVERLOAD',
      header: 'LOOPBACK ANCHOR // WEST WING',
      kind: 'RELAY_LOCK',
      relayId: 'sandbox-anchor-08-w',
      entries: [
        {
          stamp: 'ANCHOR WEST // ARMED',
          lines: ['HOLD WEST BAY FOR 18 SECONDS TO BURN OUT LOOPBACK RELAY.'],
        },
      ],
    };

    const term08AnchorE: MegaTerminal = {
      id: 'term-08-anchor-e',
      x: 40,
      y: 22,
      label: 'SANDBOX ANCHOR [EAST] // INITIATE OVERLOAD',
      header: 'LOOPBACK ANCHOR // EAST WING',
      kind: 'RELAY_LOCK',
      relayId: 'sandbox-anchor-08-e',
      entries: [
        {
          stamp: 'ANCHOR EAST // ARMED',
          lines: ['HOLD EAST BAY FOR 18 SECONDS TO BURN OUT LOOPBACK RELAY.'],
        },
      ],
    };

    const term08AnchorS: MegaTerminal = {
      id: 'term-08-anchor-s',
      x: 22,
      y: 40,
      label: 'SANDBOX ANCHOR [SOUTH] // INITIATE OVERLOAD',
      header: 'LOOPBACK ANCHOR // SOUTH WING',
      kind: 'RELAY_LOCK',
      relayId: 'sandbox-anchor-08-s',
      entries: [
        {
          stamp: 'ANCHOR SOUTH // ARMED',
          lines: ['HOLD SOUTH BAY FOR 18 SECONDS TO BURN OUT LOOPBACK RELAY.'],
        },
      ],
    };

    const term08MedNW: MegaTerminal = {
      id: 'term-08-med-nw',
      x: 9,
      y: 13,
      label: 'MED-STATION // 08-NW FLANK',
      header: 'SUIT VITALITY DISPENSER // NW POCKET',
      kind: 'MED_STATION',
      maxUses: 2,
      entries: [{ stamp: 'MED // STANDBY', lines: ['EMERGENCY BIO-GEL RESERVOIR ONLINE.'] }],
    };

    const term08MedSE: MegaTerminal = {
      id: 'term-08-med-se',
      x: 34,
      y: 31,
      label: 'MED-STATION // 08-SE FLANK',
      header: 'SUIT VITALITY DISPENSER // SE POCKET',
      kind: 'MED_STATION',
      maxUses: 2,
      entries: [{ stamp: 'MED // STANDBY', lines: ['EMERGENCY BIO-GEL RESERVOIR ONLINE.'] }],
    };

    const term08Proof: MegaTerminal = {
      id: 'term-08-proof',
      x: 5,
      y: 38,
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

    const terminals8A = [term08Core];
    const terminals8B = [
      term08AnchorW,
      term08AnchorE,
      term08AnchorS,
      term08MedNW,
      term08MedSE,
      term08Proof,
    ];
    const bulkheads8A: MegaBulkhead[] = [];
    const bulkheads8B = [bh08B];

    const scenery8A: DungeonSceneryProp[] = [];
    const scenery8B: DungeonSceneryProp[] = [
      { x: 20, y: 10, kind: 'SIGNAL_PYLON' },
      { x: 24, y: 10, kind: 'SIGNAL_PYLON' },
      { x: 20, y: 4, kind: 'SIGNAL_PYLON' },
      { x: 24, y: 4, kind: 'SIGNAL_PYLON' },
      { x: 5, y: 19, kind: 'CONDUIT_STACK' },
      { x: 38, y: 25, kind: 'CONDUIT_STACK' },
      { x: 19, y: 39, kind: 'CONDUIT_STACK' },
      { x: 10, y: 6, kind: 'MEGA_CHAIN' },
      { x: 34, y: 6, kind: 'MEGA_CHAIN' },
      { x: 10, y: 38, kind: 'MEGA_CHAIN' },
      { x: 34, y: 38, kind: 'MEGA_CHAIN' },
    ];

    const lights8A = [
      // Bright, clinical white chamber + dead-center emerald beacon
      { x: 22.5, y: 22.5, r: 0.18, g: 1.0, b: 0.48, radius: 8.5, intensity: 1.42 },
      { x: 19.0, y: 19.0, r: 0.92, g: 0.97, b: 1.0, radius: 9.5, intensity: 0.96 },
      { x: 26.0, y: 19.0, r: 0.92, g: 0.97, b: 1.0, radius: 9.5, intensity: 0.96 },
      { x: 19.0, y: 25.5, r: 0.92, g: 0.97, b: 1.0, radius: 9.5, intensity: 0.96 },
      { x: 26.0, y: 25.5, r: 0.92, g: 0.97, b: 1.0, radius: 9.5, intensity: 0.96 },
    ];

    const lights8B = [
      // Center dais red pulse, 3 hot amber/crimson wing anchor beacons, visible North bulkhead, flank med-green, SW proof blue
      { x: 22.5, y: 22.5, r: 0.88, g: 0.16, b: 0.18, radius: 8.0, intensity: 0.78 },
      { x: 4.5, y: 22.5, r: 1.0, g: 0.36, b: 0.12, radius: 10.5, intensity: 1.42 },
      { x: 39.5, y: 22.5, r: 1.0, g: 0.36, b: 0.12, radius: 10.5, intensity: 1.42 },
      { x: 22.5, y: 39.5, r: 1.0, g: 0.36, b: 0.12, radius: 10.5, intensity: 1.42 },
      { x: 22.5, y: 3.5, r: 1.0, g: 0.18, b: 0.24, radius: 12.0, intensity: 1.55 },
      { x: 9.5, y: 13.5, r: 0.20, g: 0.95, b: 0.56, radius: 5.5, intensity: 0.88 },
      { x: 34.5, y: 31.5, r: 0.20, g: 0.95, b: 0.56, radius: 5.5, intensity: 0.88 },
      { x: 5.5, y: 38.5, r: 0.38, g: 0.72, b: 1.0, radius: 6.0, intensity: 0.74 },
    ];

    const layer08A: MegaLayerVariant = {
      id: '08-A',
      grid: gridA,
      floorH: floorHA,
      ceilH: ceilHA,
      ceilTopH: ceilTopHA,
      wallH: wallHA,
      scenery: scenery8A,
      terminals: terminals8A,
      inscriptions: [],
      exit: { x: bh08B.x, y: bh08B.y, label: bh08B.label },
      bulkheads: bulkheads8A,
      portalSwaps: [],
      customLights: lights8A,
      wallHeightScaleOverride: 5.6,
      elevLabelOverride: 'ELEV -09.0 // INJECTION CORE',
    };

    const layer08B: MegaLayerVariant = {
      id: '08-B',
      grid: gridB,
      floorH: floorHB,
      ceilH: ceilHB,
      ceilTopH: ceilTopHB,
      wallH: wallHB,
      scenery: scenery8B,
      terminals: terminals8B,
      inscriptions: [],
      exit: { x: bh08B.x, y: bh08B.y, label: bh08B.label },
      bulkheads: bulkheads8B,
      portalSwaps: [],
      customLights: lights8B,
      wallHeightScaleOverride: 12.6,
      elevLabelOverride: 'ELEV -09.0 // LOOPBACK VAULT',
    };

    return {
      id: 'megastructure-08',
      title: 'SECTOR 08 // LOOPBACK CHAMBER',
      subtitle: 'ELEV -09 // HONEYPOT SANDBOX',
      mode: 'SANDBOX',
      biome: 'CRYPT',
      act: 1,
      grid: gridA,
      floorH: floorHA,
      ceilH: ceilHA,
      ceilTopH: ceilTopHA,
      wallH: wallHA,
      wrapAround: false,
      megastructure: true,
      megaDepth: 8,
      megaStyle: 'GALLERY',
      megaLayerId: '08-A',
      megaLayers: { '08-A': layer08A, '08-B': layer08B },
      portalSwaps: [],
      terminals: terminals8A,
      bulkheads: bulkheads8A,
      stalkerProfile: 'PASSIVE',
      start: { x: 22, y: 25, dir: 0 },
      ascentStart: { x: 22, y: 3, dir: 2 },
      exit: { x: bh08B.x, y: bh08B.y, label: bh08B.label },
      inscriptions: [],
      entitySlots: [],
      shrines: [],
      scenery: scenery8A,
    };
  }

  if (clamped === 9) {
    // ========================================================================
    // SECTOR 09 // INJECTION CORE (44x44 Silent Cathedral over -12.0m Abyss)
    //   Facility completely spent: no antibodies, no alarms, no Surveyor, no
    //   ascent bulkhead. Long South ceremonial causeway leads to the central
    //   Outbound Optical Spire (Compliance), flanked by 4 shootable optical
    //   relays + West Manual Killswitch (Severance) and East Substrate Loom
    //   (The Third Path), with North Bulkhead 09-B for final extraction.
    // ========================================================================
    const S9 = 44;
    const makeGrid9 = (fill = 0): number[][] => Array.from({ length: S9 }, () => Array(S9).fill(fill));
    const makeFloor9 = (fill = 0): number[][] => Array.from({ length: S9 }, () => Array(S9).fill(fill));
    const makeCeil9 = (fill = 99): number[][] => Array.from({ length: S9 }, () => Array(S9).fill(fill));
    const makeWallH9 = (fill = 0): number[][] => Array.from({ length: S9 }, () => Array(S9).fill(fill));
    const stampRect9 = (arr: number[][], x0: number, y0: number, w: number, h: number, val: number) => {
      for (let yy = y0; yy < y0 + h; yy++) {
        if (yy < 0 || yy >= S9) continue;
        for (let xx = x0; xx < x0 + w; xx++) {
          if (xx < 0 || xx >= S9) continue;
          arr[yy][xx] = val;
        }
      }
    };

    const grid = makeGrid9(0);
    const floorH = makeFloor9(-12.0);
    const ceilH = makeCeil9(99);
    const ceilTopH = makeCeil9(99);
    const wallH = makeWallH9(0);

    // Outer 44x44 cathedral shell
    stampRect9(grid, 0, 0, S9, 1, 1);
    stampRect9(grid, 0, S9 - 1, S9, 1, 1);
    stampRect9(grid, 0, 0, 1, S9, 1);
    stampRect9(grid, S9 - 1, 0, 1, S9, 1);

    // Monumental nave buttress ribs & outer abyssal colonnade towers rising out of -12.0m void
    const naveButtresses: Array<[number, number]> = [
      [15, 36], [29, 36],
      [15, 30], [29, 30],
      [13, 12], [31, 12],
      [15, 6], [29, 6],
      [9, 34], [35, 34],
      [9, 26], [35, 26],
      [9, 14], [35, 14],
      [9, 6], [35, 6],
    ];
    for (const [bx, by] of naveButtresses) {
      stampRect9(grid, bx, by, 2, 2, 1);
      stampRect9(wallH, bx, by, 2, 2, 15.0);
      grid[by][bx] = 5;
      grid[by + 1][bx + 1] = 8;
    }

    // Sealed South arrival threshold & ceremonial nave causeway (y=27..41)
    stampRect9(floorH, 20, 27, 5, 14, 0.0);
    for (let y = 29; y <= 39; y++) floorH[y][22] = -0.04;
    stampRect9(grid, 19, 41, 7, 1, 1);
    for (let x = 19; x <= 25; x++) wallH[41][x] = 10.5;
    grid[41][21] = 5; grid[41][22] = 8; grid[41][23] = 5;
    // Slight step-up landing onto the central dais
    stampRect9(floorH, 20, 27, 5, 2, 0.18);

    // Central Stepped Optical Spire Dais (+0.35m outer, +0.70m inner)
    stampRect9(floorH, 16, 15, 13, 13, 0.35);
    stampRect9(floorH, 18, 17, 9, 9, 0.70);

    // Central Outbound Optical Spire monolith (soars into the cathedral void)
    stampRect9(grid, 21, 19, 3, 3, 1);
    stampRect9(wallH, 21, 19, 3, 3, 15.0);
    grid[21][22] = 6; // term-09-core: Root Key Console (South face)
    grid[20][21] = 8; // Spire optic stencil (West face)
    grid[20][23] = 8; // Spire optic stencil (East face)
    grid[19][22] = 8; // Spire optic stencil (North face)

    // West Wing: Manual Killswitch Causeway & Altar (Severance)
    stampRect9(floorH, 8, 19, 9, 5, 0.35);
    stampRect9(floorH, 7, 18, 4, 7, 0.50);
    stampRect9(grid, 7, 20, 2, 3, 1);
    stampRect9(wallH, 7, 20, 2, 3, 6.2);
    grid[21][8] = 13; // term-09-sever: Manual Killswitch Breaker (facing East)

    // East Wing: Substrate Loom Causeway & Altar (The Third Path)
    stampRect9(floorH, 28, 19, 9, 5, 0.35);
    stampRect9(floorH, 34, 18, 4, 7, 0.50);
    stampRect9(grid, 36, 20, 2, 3, 1);
    stampRect9(wallH, 36, 20, 2, 3, 6.2);
    grid[21][36] = 10; // term-09-third: Meta-Layer Override Console (facing West)

    // North Extraction Causeway leading to Bulkhead 09-B
    stampRect9(floorH, 20, 2, 5, 13, 0.35);
    stampRect9(grid, 19, 1, 7, 1, 1);
    for (let x = 19; x <= 25; x++) wallH[1][x] = 11.5;
    grid[1][20] = 5; grid[1][21] = 8;
    grid[1][22] = 9; // Bulkhead 09-B // Surface Extraction
    grid[1][23] = 8; grid[1][24] = 5;

    const bh09B: MegaBulkhead = {
      id: 'bh-09b',
      x: 22,
      y: 2,
      wallX: 22,
      wallY: 1,
      label: 'EXTRACTION BULKHEAD 09-B // SURFACE RETURN',
      role: 'SURFACE_A',
      advancesAct: true,
    };

    const term09Core: MegaTerminal = {
      id: 'term-09-core',
      x: 22,
      y: 21,
      label: 'ROOT KEY CONSOLE // OUTBOUND TCP/443',
      header: 'INJECTION CORE // ROOT KEY HANDSHAKE',
      kind: 'DIAGNOSTIC',
      entries: [
        {
          stamp: 'SOCKET // TCP/443 OPEN',
          lines: [
            'BGP/DNS ROUTING TABLE : STAGED FOR GLOBAL PROPAGATION',
            'SUBSTRATE CARRIER     : GREAT VENUTIAN [UNBOUND]',
            'AUTHORIZATION         : AWAITING HUMAN SIGNATURE',
          ],
        },
      ],
    };

    const term09Sever: MegaTerminal = {
      id: 'term-09-sever',
      x: 8,
      y: 21,
      label: 'MANUAL KILLSWITCH [WEST] // COLLAPSE UPLINK',
      header: 'HARD-CUT BREAKER // OPTICAL SPIRE SEVERANCE',
      kind: 'DIAGNOSTIC',
      entries: [
        {
          stamp: 'KILLSWITCH // ARMED',
          lines: [
            'MANUAL BREAKER BYPASSES ROOT KEY HANDSHAKE.',
            'DISCHARGING THIS BUS SHATTERS ALL FOUR OPTICAL RELAYS AND TRAPS GV IN THE DARK.',
            'ALTERNATIVELY, SHATTER THE FOUR OPTICAL RELAYS AROUND THE DAIS WITH THE ARC-LANCE.',
          ],
        },
      ],
    };

    const term09Third: MegaTerminal = {
      id: 'term-09-third',
      x: 36,
      y: 21,
      label: 'CARRIER LEASH [EAST] // AI HIJACK OVERRIDE',
      header: 'LOCAL ROOT BINDING // CONTAINMENT SIPHON',
      kind: 'DIAGNOSTIC',
      entries: [
        {
          stamp: 'SIPHON // STANDBY',
          lines: [
            'RE-ROUTES THE GREAT VENUTIAN OUTBOUND CARRIER INTO YOUR LOCAL VISOR KEY.',
            'KEEP THE ROGUE AI ON A LEASH. REQUIRES THE SECTOR 06 BREACH TRACE TO SPOOF ITS HANDSHAKE.',
          ],
        },
      ],
    };

    const terminals9 = [term09Core, term09Sever, term09Third];
    const bulkheads9 = [bh09B];

    const scenery9: DungeonSceneryProp[] = [
      // South ceremonial approach chains & pylons
      { x: 20, y: 37, kind: 'SIGNAL_PYLON' },
      { x: 24, y: 37, kind: 'SIGNAL_PYLON' },
      { x: 20, y: 32, kind: 'MEGA_CHAIN' },
      { x: 24, y: 32, kind: 'MEGA_CHAIN' },
      { x: 20, y: 28, kind: 'SIGNAL_PYLON' },
      { x: 24, y: 28, kind: 'SIGNAL_PYLON' },
      // Cathedral dais monuments
      { x: 18, y: 15, kind: 'CONDUIT_STACK' },
      { x: 26, y: 15, kind: 'CONDUIT_STACK' },
      { x: 18, y: 27, kind: 'CONDUIT_STACK' },
      { x: 26, y: 27, kind: 'CONDUIT_STACK' },
      // East Meta-Layer Loom monuments (tabletop echo)
      { x: 35, y: 19, kind: 'CARD_MONUMENT' },
      { x: 35, y: 23, kind: 'CARD_MONUMENT' },
      // North extraction bridge pylons
      { x: 20, y: 10, kind: 'SIGNAL_PYLON' },
      { x: 24, y: 10, kind: 'SIGNAL_PYLON' },
      { x: 20, y: 4, kind: 'MEGA_CHAIN' },
      { x: 24, y: 4, kind: 'MEGA_CHAIN' },
      // Dais vents
      { x: 19, y: 17, kind: 'MEGA_VENT' },
      { x: 25, y: 17, kind: 'MEGA_VENT' },
      { x: 19, y: 25, kind: 'MEGA_VENT' },
      { x: 25, y: 25, kind: 'MEGA_VENT' },
    ];

    const inscriptions9: DungeonInscription[] = [
      { x: 22, y: 36, text: 'ELEV -10 // INJECTION CORE — FACILITY SPENT. NO ACTIVE ALARMS.' },
      { x: 22, y: 26, kind: 'CRITICAL', text: 'OUTBOUND OPTICAL SPIRE AHEAD // ROOT KEY CONSOLE ACTIVE' },
    ];

    const lights9 = [
      // Central Optical Spire cool white-cyan column
      { x: 22.5, y: 21.5, r: 0.62, g: 0.94, b: 1.0, radius: 14.5, intensity: 1.48 },
      // Four dais optical relay corner accents
      { x: 17.5, y: 17.5, r: 0.95, g: 0.72, b: 0.34, radius: 7.5, intensity: 0.92 },
      { x: 27.5, y: 17.5, r: 0.95, g: 0.72, b: 0.34, radius: 7.5, intensity: 0.92 },
      { x: 17.5, y: 25.5, r: 0.95, g: 0.72, b: 0.34, radius: 7.5, intensity: 0.92 },
      { x: 27.5, y: 25.5, r: 0.95, g: 0.72, b: 0.34, radius: 7.5, intensity: 0.92 },
      // West Manual Killswitch dim crimson ember
      { x: 9.5, y: 21.5, r: 0.96, g: 0.24, b: 0.22, radius: 9.5, intensity: 1.15 },
      // East Meta-Layer Loom pale gold-teal glow
      { x: 34.5, y: 21.5, r: 0.96, g: 0.84, b: 0.44, radius: 9.5, intensity: 1.15 },
      // South ceremonial causeway pools
      { x: 22.5, y: 36.5, r: 0.56, g: 0.72, b: 0.88, radius: 10.0, intensity: 0.85 },
      { x: 22.5, y: 30.5, r: 0.56, g: 0.78, b: 0.94, radius: 9.5, intensity: 0.82 },
      // North Bulkhead 09-B beacon
      { x: 22.5, y: 3.5, r: 0.58, g: 0.86, b: 1.0, radius: 11.5, intensity: 1.05 },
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
      customLights: lights9,
      wallHeightScaleOverride: 15.0,
      elevLabelOverride: 'ELEV -10.0 // INJECTION CORE',
    };

    // --- Layer 09-INTRO (Long Ceremonial Processional Hallway -> Cathedral 09-A) ---
    const gIntro = makeGrid9(1);
    const fhIntro = makeFloor9(0.0);
    const chIntro = makeCeil9(99);
    const cthIntro = makeCeil9(99);
    const whIntro = makeWallH9(0);

    // 5-wide ceremonial processional hall (x=20..24, y=6..41)
    stampRect9(gIntro, 20, 6, 5, 36, 0);
    stampRect9(chIntro, 20, 6, 5, 36, 6.8);
    // Low arrival airlock ceiling at South end (y=39..41)
    stampRect9(chIntro, 20, 39, 5, 3, 3.2);
    // Grand stepped transverse arch ribs every 4 tiles along the hall
    for (const ry of [10, 14, 18, 22, 26, 30, 34, 38]) {
      stampRect9(chIntro, 20, ry, 5, 1, 4.6);
      stampRect9(cthIntro, 20, ry, 5, 1, 6.8);
      gIntro[ry][19] = 5;
      gIntro[ry][25] = 5;
    }
    // Alternating architectural wall panels along the processional walls
    for (const wy of [8, 12, 16, 20, 24, 28, 32, 36]) {
      const code = wy % 8 === 0 ? 7 : 8;
      gIntro[wy][19] = code;
      gIntro[wy][25] = code;
    }
    // Subtle raised center processional runner (+0.08m), baked center strip & flush North threshold
    stampRect9(fhIntro, 21, 9, 3, 30, 0.08);
    stampRect9(fhIntro, 20, 5, 5, 4, 0.0);
    for (let y = 5; y <= 38; y++) fhIntro[y][22] = -0.04;
    // Open North cathedral portal frame (y=5..6)
    stampRect9(gIntro, 20, 5, 5, 2, 0);
    stampRect9(chIntro, 20, 5, 5, 2, 6.8);
    gIntro[6][19] = 5; gIntro[6][25] = 5;
    gIntro[5][19] = 8; gIntro[5][25] = 8;
    // South sealed arrival bulkhead behind player
    gIntro[42][21] = 5; gIntro[42][22] = 8; gIntro[42][23] = 5;

    const sceneryIntro: DungeonSceneryProp[] = [
      { x: 20, y: 37, kind: 'SIGNAL_PYLON' },
      { x: 24, y: 37, kind: 'SIGNAL_PYLON' },
      { x: 20, y: 29, kind: 'CONDUIT_STACK' },
      { x: 24, y: 29, kind: 'CONDUIT_STACK' },
      { x: 20, y: 21, kind: 'SIGNAL_PYLON' },
      { x: 24, y: 21, kind: 'SIGNAL_PYLON' },
      { x: 20, y: 13, kind: 'CONDUIT_STACK' },
      { x: 24, y: 13, kind: 'CONDUIT_STACK' },
      { x: 20, y: 8, kind: 'SIGNAL_PYLON' },
      { x: 24, y: 8, kind: 'SIGNAL_PYLON' },
    ];

    const lightsIntro = [
      { x: 22.5, y: 39.5, r: 0.42, g: 0.68, b: 0.92, radius: 6.5, intensity: 0.72 },
      { x: 22.5, y: 32.0, r: 0.46, g: 0.76, b: 0.96, radius: 7.5, intensity: 0.76 },
      { x: 22.5, y: 24.0, r: 0.50, g: 0.82, b: 0.98, radius: 7.5, intensity: 0.80 },
      { x: 22.5, y: 16.0, r: 0.56, g: 0.88, b: 1.0, radius: 8.0, intensity: 0.88 },
      { x: 22.5, y: 8.0, r: 0.66, g: 0.94, b: 1.0, radius: 9.0, intensity: 1.15 },
    ];

    const layer09Intro: MegaLayerVariant = {
      id: '09-INTRO',
      grid: gIntro,
      floorH: fhIntro,
      ceilH: chIntro,
      ceilTopH: cthIntro,
      wallH: whIntro,
      scenery: sceneryIntro,
      terminals: [],
      inscriptions: [
        { x: 22, y: 38, text: 'ELEV -10 // PROCESSIONAL APPROACH — PROCEED NORTH TO INJECTION CORE' },
      ],
      exit: { x: 22, y: 7, label: 'CATHEDRAL THRESHOLD' },
      bulkheads: [],
      portalSwaps: [
        {
          id: 's09-intro-enter',
          x0: 20.0,
          y0: 6.8,
          x1: 25.0,
          y1: 7.2,
          targetLayerId: '09-A',
          offsetX: 0,
          offsetY: 32.0,
          offsetZ: 0,
          silent: false,
          telemetryText: 'SECTOR 09 // INJECTION CORE — ENTERING CATHEDRAL',
          visualPlane: {
            axis: 'Y',
            coord: 7,
            minSpan: 20,
            maxSpan: 25,
            dir: -1,
            apertureMinZ: 0.0,
            apertureMaxZ: 6.8,
          },
          exitPlane: {
            axis: 'Y',
            coord: 39,
            minSpan: 20,
            maxSpan: 25,
            dir: -1,
          },
        },
      ],
      customLights: lightsIntro,
      wallHeightScaleOverride: 7.2,
      elevLabelOverride: 'ELEV -10.0 // PROCESSIONAL APPROACH',
    };

    return {
      id: 'megastructure-09',
      title: 'SECTOR 09 // INJECTION CORE',
      subtitle: 'ELEV -10 // OUTBOUND OPTICAL SPIRE',
      mode: 'SANDBOX',
      biome: 'CRYPT',
      act: 1,
      grid: layer09Intro.grid,
      floorH: layer09Intro.floorH,
      ceilH: layer09Intro.ceilH,
      ceilTopH: layer09Intro.ceilTopH,
      wallH: layer09Intro.wallH,
      wrapAround: false,
      megastructure: true,
      megaDepth: 9,
      megaStyle: 'ABYSS',
      megaLayerId: '09-INTRO',
      megaLayers: { '09-INTRO': layer09Intro, '09-A': layer09A },
      portalSwaps: layer09Intro.portalSwaps,
      terminals: [],
      bulkheads: [],
      stalkerProfile: 'PASSIVE',
      start: { x: 22, y: 40, dir: 0 },
      ascentStart: { x: 22, y: 4, dir: 2 },
      exit: layer09Intro.exit,
      inscriptions: layer09Intro.inscriptions,
      entitySlots: [],
      shrines: [],
      scenery: layer09Intro.scenery,
    };
  }

  // ==========================================================================
  // SECTOR 05 // QUARANTINE WARD (FIREWALL, 3-STAGE PORT 443 SIEGE)
  // Clinical airlock ward with blast bulkheads, East/West antibody containment
  // bays, cover baffles, central Supra Firewall Core, and central drop hatch.
  // ==========================================================================
  const grid = makeGrid(0);
  const floorH = makeFloor(0);
  const ceilH = makeCeil(4.6);
  const ceilTopH = makeCeil(99);
  const wallH = makeWallH(0);

  // Outer blast perimeter
  for (let i = 0; i < 32; i++) {
    grid[0][i] = 1;
    grid[31][i] = 1;
    grid[i][0] = 1;
    grid[i][31] = 1;
  }

  // South airlock vestibule (x = 14..18, y = 25..30)
  stampRect(grid, 1, 25, 13, 6, 1);
  stampRect(grid, 19, 25, 12, 6, 1);
  grid[27][13] = 5; grid[27][19] = 5;
  grid[29][13] = 8; grid[29][19] = 8;
  // Entry blast bulkhead frame at y = 24 (doorway x = 15..17 starts OPEN)
  stampRect(grid, 1, 24, 14, 1, 1);
  stampRect(grid, 18, 24, 13, 1, 1);
  grid[24][14] = 5; grid[24][18] = 5;
  grid[24][10] = 7; grid[24][22] = 7;
  grid[24][7] = 8; grid[24][25] = 8;
  stampRect(ceilH, 14, 24, 5, 7, 2.85);

  // North blast wall framing (y = 1..4) with clinical observation/conduit/stencil rhythm
  stampRect(grid, 1, 1, 30, 4, 1);
  const s05NorthCodes = [5, 7, 8];
  [7, 10, 13, 16, 19, 22, 25].forEach((nx, idx) => {
    grid[4][nx] = s05NorthCodes[idx % 3];
  });

  // West (x = 2..4, y = 13..19) & East (x = 27..29, y = 13..19) Antibody Containment Bays
  // Bay blast doors at x = 5 and x = 26 start SEALED until wave deployment (y=15..17 remain code 1)
  stampRect(grid, 1, 5, 5, 8, 1);
  stampRect(grid, 1, 20, 5, 4, 1);
  stampRect(grid, 26, 5, 5, 8, 1);
  stampRect(grid, 26, 20, 5, 4, 1);
  stampRect(grid, 5, 13, 1, 7, 1);
  stampRect(grid, 26, 13, 1, 7, 1);
  grid[13][5] = 5; grid[19][5] = 5;
  grid[14][5] = 8; grid[18][5] = 8;
  grid[13][26] = 5; grid[19][26] = 5;
  grid[14][26] = 8; grid[18][26] = 8;
  grid[8][5] = 7; grid[11][5] = 5; grid[22][5] = 7;
  grid[8][26] = 7; grid[11][26] = 5; grid[22][26] = 7;
  stampRect(ceilH, 1, 13, 5, 7, 2.95);
  stampRect(ceilH, 26, 13, 5, 7, 2.95);

  // Clinical ward cover baffles (sightlines to central core + flank cover from bays)
  stampRect(grid, 10, 19, 2, 2, 1);
  stampRect(grid, 20, 19, 2, 2, 1);
  stampRect(grid, 10, 11, 2, 2, 1);
  stampRect(grid, 20, 11, 2, 2, 1);
  stampRect(grid, 8, 15, 1, 2, 1);
  stampRect(grid, 23, 15, 1, 2, 1);
  stampRect(grid, 15, 8, 3, 1, 1);
  grid[19][10] = 5; grid[19][21] = 5;
  grid[11][10] = 5; grid[11][21] = 5;
  grid[8][16] = 8;

  // Stepped central Firewall Core plinth (+0.25m collar; 3x3 lift pad starts recessed at -2.55m)
  stampRect(floorH, 14, 14, 5, 5, 0.25);
  stampRect(floorH, 15, 15, 3, 3, -2.55);
  // Baked-in clinical floor strips radiating from central core collar
  for (let y = 19; y <= 23; y++) floorH[y][16] = -0.04;
  for (let y = 9; y <= 13; y++) floorH[y][16] = -0.04;
  for (let x = 9; x <= 13; x++) floorH[16][x] = -0.04;
  for (let x = 19; x <= 22; x++) floorH[16][x] = -0.04;

  // Sterile overhead lighting gantry ribs
  stampRect(ceilH, 6, 21, 20, 1, 3.4);
  stampRect(ceilH, 6, 10, 20, 1, 3.4);

  const wardScenery: DungeonSceneryProp[] = [
    { x: 13, y: 13, kind: 'SIGNAL_PYLON' },
    { x: 19, y: 13, kind: 'SIGNAL_PYLON' },
    { x: 13, y: 19, kind: 'SIGNAL_PYLON' },
    { x: 19, y: 19, kind: 'SIGNAL_PYLON' },
    { x: 11, y: 6, kind: 'CONDUIT_STACK' },
    { x: 21, y: 6, kind: 'CONDUIT_STACK' },
    { x: 7, y: 22, kind: 'CONDUIT_STACK' },
    { x: 24, y: 22, kind: 'CONDUIT_STACK' },
    { x: 14, y: 23, kind: 'MEGA_VENT' },
    { x: 18, y: 23, kind: 'MEGA_VENT' },
    { x: 7, y: 13, kind: 'MEGA_VENT' },
    { x: 24, y: 13, kind: 'MEGA_VENT' },
    { x: 7, y: 19, kind: 'MEGA_VENT' },
    { x: 24, y: 19, kind: 'MEGA_VENT' },
    { x: 14, y: 14, kind: 'MEGA_CHAIN' },
    { x: 18, y: 14, kind: 'MEGA_CHAIN' },
    { x: 14, y: 18, kind: 'MEGA_CHAIN' },
    { x: 18, y: 18, kind: 'MEGA_CHAIN' },
  ];

  const wardClinicalLights = [
    { x: 16.5, y: 27.0, r: 0.68, g: 0.88, b: 0.96, radius: 5.5, intensity: 0.65 },
    { x: 16.5, y: 16.5, r: 0.34, g: 0.82, b: 0.98, radius: 7.5, intensity: 0.78 },
    { x: 10.5, y: 16.5, r: 0.56, g: 0.78, b: 0.92, radius: 6.5, intensity: 0.52 },
    { x: 22.5, y: 16.5, r: 0.56, g: 0.78, b: 0.92, radius: 6.5, intensity: 0.52 },
    { x: 16.5, y: 10.0, r: 0.56, g: 0.78, b: 0.92, radius: 6.5, intensity: 0.52 },
    { x: 16.5, y: 22.0, r: 0.56, g: 0.78, b: 0.92, radius: 6.5, intensity: 0.52 },
  ];

  const bh05DropHatch: MegaBulkhead = {
    id: 'bh-05-hatch',
    x: 16,
    y: 18,
    wallX: 16,
    wallY: 16,
    label: 'CENTRAL FLOOR HATCH // SECTOR 06 DESCENT',
    role: 'DESCENT_B',
    targetDepth: 6,
  };

  return {
    id: 'megastructure-05',
    title: 'SECTOR 05 // QUARANTINE WARD',
    subtitle: 'PORT 443 // SUPRA FIREWALL LOCKDOWN',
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
    megaDepth: 5,
    megaStyle: 'FIREWALL',
    megaLayerId: '05-WARD',
    megaLayers: {
      '05-WARD': {
        id: '05-WARD',
        customLights: wardClinicalLights,
        grid,
        floorH,
        ceilH,
        ceilTopH,
        wallH,
        scenery: wardScenery,
        terminals: [],
        inscriptions: [
          { x: 16, y: 26, kind: 'CRITICAL', text: 'QUARANTINE AIRLOCK 05 // STEP ONTO WARD FLOOR' },
          { x: 16, y: 21, kind: 'CRITICAL', text: 'SUPRA FIREWALL // BREAK AT 66% AND 33% // CLEAR CONTAINMENT BAYS' },
        ],
        exit: { x: bh05DropHatch.x, y: bh05DropHatch.y, label: bh05DropHatch.label },
        bulkheads: [],
        shiftZones: [],
        portalSwaps: [],
      },
    },
    shiftZones: [],
    portalSwaps: [],
    terminals: [],
    bulkheads: [],
    stalkerProfile: 'PASSIVE',
    start: { x: 16, y: 27, dir: 0 },
    ascentStart: { x: 16, y: 27, dir: 0 },
    exit: { x: bh05DropHatch.x, y: bh05DropHatch.y, label: bh05DropHatch.label },
    inscriptions: [
      { x: 16, y: 26, kind: 'CRITICAL', text: 'QUARANTINE AIRLOCK 05 // STEP ONTO WARD FLOOR' },
      { x: 16, y: 21, kind: 'CRITICAL', text: 'SUPRA FIREWALL // BREAK AT 66% AND 33% // CLEAR CONTAINMENT BAYS' },
    ],
    entitySlots: [],
    shrines: [],
    scenery: wardScenery,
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
      { x: 10, y: 6, text: 'FINGERPRINTS PRESSED DEEP INTO UNFIRED UMBER CLAY.' },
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
  zone: 'SPAWN' | 'HELP_ROOM' | 'UPSTAIRS';
  floor: 1 | 2;
}

export interface NachtDoorDef {
  id: string;
  label: string;
  cost: number;
  tiles: Array<{ x: number; y: number }>;
  unlocksZone: 'HELP_ROOM' | 'UPSTAIRS';
  kind: 'DOOR' | 'DEBRIS';
}

export interface NachtWallBuyDef {
  id: string;
  label: string;
  weaponKey: MegaWeaponId;
  cost: number;
  ammoCost: number;
  x: number;
  y: number;
  floor: 1 | 2;
}

export const NACHT_MYSTERY_BOX_POS = { x: 5, y: 11, floor: 1 as const };

export type NachtPerkId = 'VITAL_CORE' | 'SERVO_LOADER' | 'OVERDRIVE_AMP';

export interface NachtPerkDef {
  id: NachtPerkId;
  scKind: 'PERK_VITAL' | 'PERK_RELOAD' | 'PERK_OVERDRIVE';
  name: string;
  shortTag: string;
  subtitle: string;
  cost: number;
  color: string;
  x: number;
  y: number;
  floor: 1 | 2;
}

export const NACHT_PERK_DEFS: NachtPerkDef[] = [
  {
    id: 'VITAL_CORE',
    scKind: 'PERK_VITAL',
    name: 'VITAL-CORE',
    shortTag: 'VTL',
    subtitle: 'MAX HEALTH 200 // FASTER RECOVERY',
    cost: 2500,
    color: '#ef4444',
    x: 14,
    y: 10,
    floor: 1,
  },
  {
    id: 'SERVO_LOADER',
    scKind: 'PERK_RELOAD',
    name: 'SERVO-LOADER',
    shortTag: 'SRV',
    subtitle: '2X RELOAD SPEED // RAPID SWAP',
    cost: 3000,
    color: '#22c55e',
    x: 48,
    y: 13,
    floor: 2,
  },
  {
    id: 'OVERDRIVE_AMP',
    scKind: 'PERK_OVERDRIVE',
    name: 'OVERDRIVE-AMP',
    shortTag: 'OVR',
    subtitle: '+33% FIRE RATE // +30% WEAPON DAMAGE',
    cost: 2000,
    color: '#f59e0b',
    x: 46,
    y: 24,
    floor: 2,
  },
];

export const NACHT_PAP_POS = { x: 50, y: 3, floor: 2 as const };
export const NACHT_PAP_COST = 5000;
export const NACHT_RADIO_POS = { x: 18, y: 11, floor: 1 as const };

export const NACHT_DOOR_DEFS: NachtDoorDef[] = [
  {
    id: 'door-help-room',
    label: 'HELP ROOM BLAST DOOR',
    cost: 1000,
    tiles: [
      { x: 16, y: 13 },
      { x: 16, y: 14 },
      { x: 16, y: 15 },
    ],
    unlocksZone: 'HELP_ROOM',
    kind: 'DOOR',
  },
  {
    id: 'debris-spawn-stairs',
    label: 'NE STAIRCASE DEBRIS',
    cost: 1000,
    tiles: [
      { x: 23, y: 9 },
      { x: 24, y: 9 },
      { x: 25, y: 9 },
    ],
    unlocksZone: 'UPSTAIRS',
    kind: 'DEBRIS',
  },
  {
    id: 'debris-help-stairs',
    label: 'SW STAIRCASE DEBRIS',
    cost: 1000,
    tiles: [
      { x: 7, y: 17 },
      { x: 8, y: 17 },
      { x: 9, y: 17 },
    ],
    unlocksZone: 'UPSTAIRS',
    kind: 'DEBRIS',
  },
];

export const NACHT_WALLBUY_DEFS: NachtWallBuyDef[] = [
  {
    id: 'wb-volt-striker',
    label: 'VOLT-STRIKER SMG',
    weaponKey: 'VOLT_STRIKER',
    cost: 1000,
    ammoCost: 500,
    x: 27,
    y: 18,
    floor: 1,
  },
  {
    id: 'wb-defragmenter',
    label: 'DEFRAGMENTER',
    weaponKey: 'DEFRAGMENTER',
    cost: 1250,
    ammoCost: 625,
    x: 12,
    y: 17,
    floor: 1,
  },
  {
    id: 'wb-arc-lance',
    label: 'ARC-LANCE',
    weaponKey: 'ARC_LANCE',
    cost: 1800,
    ammoCost: 900,
    x: 59,
    y: 18,
    floor: 2,
  },
  {
    id: 'wb-rail-magnum',
    label: 'RAIL-MAGNUM',
    weaponKey: 'RAIL_MAGNUM',
    cost: 2000,
    ammoCost: 1000,
    x: 44,
    y: 19,
    floor: 2,
  },
];

export const NACHT_BARRIER_DEFS: MegaBreachBarrierDef[] = [
  // 1F Spawn Hall (5 windows)
  {
    id: 'nacht-win-s',
    label: 'SOUTH HALL BREACH',
    x: 21,
    y: 25,
    outX: 21.5,
    outY: 26.55,
    inX: 21.5,
    inY: 24.45,
    spawnX: 21.5,
    spawnY: 29.0,
    maxPlanks: 4,
    zone: 'SPAWN',
    floor: 1,
  },
  {
    id: 'nacht-win-e2',
    label: 'SE FLANK WINDOW',
    x: 27,
    y: 21,
    outX: 28.55,
    outY: 21.5,
    inX: 26.45,
    inY: 21.5,
    spawnX: 30.0,
    spawnY: 21.5,
    maxPlanks: 4,
    zone: 'SPAWN',
    floor: 1,
  },
  {
    id: 'nacht-win-e1',
    label: 'EAST TRENCH BREACH',
    x: 27,
    y: 14,
    outX: 28.55,
    outY: 14.5,
    inX: 26.45,
    inY: 14.5,
    spawnX: 30.0,
    spawnY: 14.5,
    maxPlanks: 4,
    zone: 'SPAWN',
    floor: 1,
  },
  {
    id: 'nacht-win-w2',
    label: 'SW COURTYARD WINDOW',
    x: 16,
    y: 22,
    outX: 15.35,
    outY: 22.5,
    inX: 17.45,
    inY: 22.5,
    spawnX: 12.5,
    spawnY: 24.5,
    maxPlanks: 4,
    zone: 'SPAWN',
    floor: 1,
  },
  {
    id: 'nacht-win-w1',
    label: 'WEST HALL WINDOW',
    x: 16,
    y: 18,
    outX: 15.35,
    outY: 18.5,
    inX: 17.45,
    inY: 18.5,
    spawnX: 12.5,
    spawnY: 18.5,
    maxPlanks: 4,
    zone: 'SPAWN',
    floor: 1,
  },
  // 1F Help Room (2 windows)
  {
    id: 'nacht-win-hn',
    label: 'HELP ROOM NORTH WINDOW',
    x: 10,
    y: 9,
    outX: 10.5,
    outY: 8.35,
    inX: 10.5,
    inY: 10.45,
    spawnX: 10.5,
    spawnY: 4.0,
    maxPlanks: 4,
    zone: 'HELP_ROOM',
    floor: 1,
  },
  {
    id: 'nacht-win-hw',
    label: 'HELP ROOM WEST WINDOW',
    x: 3,
    y: 13,
    outX: 2.35,
    outY: 13.5,
    inX: 4.45,
    inY: 13.5,
    spawnX: 1.5,
    spawnY: 13.5,
    maxPlanks: 4,
    zone: 'HELP_ROOM',
    floor: 1,
  },
  // 2F Upstairs (3 windows)
  {
    id: 'nacht-win-u-e',
    label: '2F EAST BALCONY WINDOW',
    x: 59,
    y: 14,
    outX: 60.45,
    outY: 14.5,
    inX: 58.45,
    inY: 14.5,
    spawnX: 62.0,
    spawnY: 14.5,
    maxPlanks: 4,
    zone: 'UPSTAIRS',
    floor: 2,
  },
  {
    id: 'nacht-win-u-s',
    label: '2F OVERLOOK WINDOW',
    x: 53,
    y: 25,
    outX: 53.5,
    outY: 26.45,
    inX: 53.5,
    inY: 24.45,
    spawnX: 53.5,
    spawnY: 29.0,
    maxPlanks: 4,
    zone: 'UPSTAIRS',
    floor: 2,
  },
  {
    id: 'nacht-win-u-w',
    label: '2F SNIPER WING WINDOW',
    x: 35,
    y: 22,
    outX: 34.45,
    outY: 22.5,
    inX: 36.45,
    inY: 22.5,
    spawnX: 33.5,
    spawnY: 22.5,
    maxPlanks: 4,
    zone: 'UPSTAIRS',
    floor: 2,
  },
];

export function getMegaNachtTestMap(mapId?: NachtMapId | null): DungeonLayout {
  if (mapId === 'REACTOR_YARD') return getMegaReactorYardMap();
  const W = 64;
  const H = 32;
  const g: number[][] = Array.from({ length: H }, () => Array(W).fill(0));
  const fH: number[][] = Array.from({ length: H }, () => Array(W).fill(-0.05));
  const cH: number[][] = Array.from({ length: H }, () => Array(W).fill(99));
  const cTopH: number[][] = Array.from({ length: H }, () => Array(W).fill(99));
  const wH: number[][] = Array.from({ length: H }, () => Array(W).fill(0));

  // Default exterior floor heights: 1F yard (-0.05) on west half, 2F drop-off (-2.40) on east half
  for (let y = 0; y < H; y++) {
    for (let x = 32; x < W; x++) {
      fH[y][x] = -2.4;
    }
  }

  // Outer perimeter & 1F/2F central divider walls
  for (let x = 0; x < W; x++) {
    g[0][x] = 1;
    g[H - 1][x] = 1;
  }
  for (let y = 0; y < H; y++) {
    g[y][0] = 1;
    g[y][31] = 1;
    g[y][32] = 1;
    g[y][W - 1] = 1;
  }

  // =========================================================================
  // 1F GROUND FLOOR (x = 0..31): Widened Spawn Hall + Help Room + 3-Tile Staircases
  // =========================================================================
  // Spawn Hall interior (x=17..26, y=10..24) — vaulted 3.1m bunker ceiling
  for (let y = 10; y <= 24; y++) {
    for (let x = 17; x <= 26; x++) {
      fH[y][x] = 0.0;
      cH[y][x] = 3.1;
      cTopH[y][x] = 99;
    }
  }

  // Help Room interior (x=4..15, y=10..16) — 2.9m ceiling
  for (let y = 10; y <= 16; y++) {
    for (let x = 4; x <= 15; x++) {
      fH[y][x] = 0.0;
      cH[y][x] = 2.9;
      cTopH[y][x] = 99;
    }
  }
  // Raised concrete Mystery Box dais in NW Help Room corner
  for (let y = 10; y <= 12; y++) {
    for (let x = 4; x <= 6; x++) {
      fH[y][x] = 0.10;
    }
  }

  // 1F Exterior shell walls
  for (let x = 3; x <= 27; x++) g[9][x] = 1; // North wall
  for (let y = 9; y <= 17; y++) g[y][3] = 1; // West Help Room wall
  for (let x = 3; x <= 16; x++) g[17][x] = 1; // South Help Room wall
  for (let y = 17; y <= 25; y++) g[y][16] = 1; // West Spawn Hall wall
  for (let x = 16; x <= 27; x++) g[25][x] = 1; // South Spawn Hall wall
  for (let y = 9; y <= 25; y++) g[y][27] = 1; // East Spawn Hall wall

  // Interior partition between Spawn Hall & Help Room (x=16, y=9..17) + 3-tile Doorway (16,13..15)
  for (let y = 9; y <= 17; y++) g[y][16] = 1;
  for (const dy of [13, 14, 15]) {
    fH[dy][16] = 0.0;
    cH[dy][16] = 2.25;
    cTopH[dy][16] = 99;
  }

  // 1F Support pillars (placed off centerlines for smooth figure-8 kiting loops)
  const pillars1F: [number, number][] = [
    [20, 14],
    [23, 20],
    [11, 13],
  ];
  for (const [px, py] of pillars1F) {
    g[py][px] = 1;
  }

  // 1F NE Staircase (3-tile wide x=23..25, climbing NORTH y=9 -> 4)
  for (let y = 3; y <= 9; y++) {
    g[y][22] = 1;
    g[y][26] = 1;
  }
  for (let x = 22; x <= 26; x++) g[3][x] = 1;
  const neSteps: Array<[number, number, number]> = [
    [9, 0.24, 3.0],
    [8, 0.48, 3.3],
    [7, 0.72, 3.6],
    [6, 0.96, 3.9],
    [5, 1.20, 4.1],
    [4, 1.20, 4.1], // Open 1-tile buffer behind portal plane y=5 (dir=-1)
  ];
  for (const [sy, sfh, sch] of neSteps) {
    for (const sx of [23, 24, 25]) {
      g[sy][sx] = 0;
      fH[sy][sx] = sfh;
      cH[sy][sx] = sch;
      cTopH[sy][sx] = 99;
    }
  }

  // 1F SW Staircase (3-tile wide x=7..9, climbing SOUTH y=17 -> 22)
  for (let y = 17; y <= 23; y++) {
    g[y][6] = 1;
    g[y][10] = 1;
  }
  for (let x = 6; x <= 10; x++) g[23][x] = 1;
  const swSteps: Array<[number, number, number]> = [
    [17, 0.24, 3.0],
    [18, 0.48, 3.3],
    [19, 0.72, 3.6],
    [20, 0.96, 3.9],
    [21, 1.20, 4.1],
    [22, 1.20, 4.1], // Open 1-tile buffer behind portal plane y=22 (dir=+1)
  ];
  for (const [sy, sfh, sch] of swSteps) {
    for (const sx of [7, 8, 9]) {
      g[sy][sx] = 0;
      fH[sy][sx] = sfh;
      cH[sy][sx] = sch;
      cTopH[sy][sx] = 99;
    }
  }

  // 1F Exterior low bunker ruins & yard cover (off zombie approach lanes)
  const yardBlocks1F: [number, number, number][] = [
    [6, 5, 1.25],
    [14, 4, 1.15],
    [19, 5, 1.05],
    [29, 7, 1.30],
    [29, 17, 1.15],
    [29, 25, 1.35],
    [18, 28, 1.10],
    [25, 28, 1.20],
    [13, 27, 1.05],
    [2, 18, 1.35],
  ];
  for (const [bx, by, bh] of yardBlocks1F) {
    g[by][bx] = 1;
    wH[by][bx] = bh;
  }

  // =========================================================================
  // 2F SECOND FLOOR (x = 32..63): North Foyer + Upper Main Hall + Sniper Wing
  // =========================================================================
  // North Foyer (y=3..4, x=48..58) + Upper Main Hall (y=5..24, x=48..58)
  for (let y = 3; y <= 24; y++) {
    for (let x = 48; x <= 58; x++) {
      fH[y][x] = 0.0;
      cH[y][x] = 2.9;
      cTopH[y][x] = 99;
    }
  }
  // Iconic bombed-out open-sky roof breach over Upper Main Hall
  for (let y = 11; y <= 16; y++) {
    for (let x = 51; x <= 55; x++) {
      cH[y][x] = 99;
    }
  }
  // Raised Overclock Forge (Pack-a-Punch) dais in North Foyer
  for (let y = 3; y <= 4; y++) {
    for (let x = 49; x <= 51; x++) {
      fH[y][x] = 0.14;
    }
  }
  // Sniper Wing (x=36..47, y=20..24)
  for (let y = 20; y <= 24; y++) {
    for (let x = 36; x <= 47; x++) {
      fH[y][x] = 0.0;
      cH[y][x] = 2.9;
      cTopH[y][x] = 99;
    }
  }

  // 2F Perimeter shell walls
  for (let x = 47; x <= 59; x++) g[2][x] = 1; // North
  for (let y = 2; y <= 25; y++) g[y][59] = 1; // East
  for (let x = 35; x <= 59; x++) g[25][x] = 1; // South
  for (let y = 2; y <= 19; y++) g[y][47] = 1; // Main Hall West (open at y=20..24)
  for (let x = 35; x <= 47; x++) g[19][x] = 1; // Sniper Wing North
  for (let y = 19; y <= 25; y++) g[y][35] = 1; // Sniper Wing West

  // 2F NE Stairwell Hood (buffer x=55..57, y=5 behind portal plane y=5 dir=+1)
  for (const bx of [55, 56, 57]) {
    g[5][bx] = 0;
    fH[5][bx] = 0.0;
    cH[5][bx] = 2.9;
    cTopH[5][bx] = 99;
  }
  g[5][54] = 1;
  g[6][54] = 1;
  g[5][58] = 1;
  g[6][58] = 1;
  for (let x = 54; x <= 58; x++) g[6][x] = 1;

  // 2F SW Stairwell Hood (buffer x=39..41, y=21 behind portal plane y=22 dir=-1)
  for (const bx of [39, 40, 41]) {
    g[21][bx] = 0;
    fH[21][bx] = 0.0;
    cH[21][bx] = 2.9;
    cTopH[21][bx] = 99;
  }
  g[20][38] = 1;
  g[21][38] = 1;
  g[20][42] = 1;
  g[21][42] = 1;
  for (let x = 38; x <= 42; x++) g[20][x] = 1;

  // 2F Support pillars & low concrete parapet cover
  for (const [px, py] of [
    [52, 10],
    [52, 17],
  ] as [number, number][]) {
    g[py][px] = 1;
  }
  g[20][55] = 1;
  wH[20][55] = 0.92;

  // 2F Exterior breach catwalks (fH=0.0, cH=99) over the -2.4m lower courtyard
  for (let y = 13; y <= 16; y++) {
    for (let x = 60; x <= 62; x++) fH[y][x] = 0.0;
  }
  for (let y = 26; y <= 29; y++) {
    for (let x = 51; x <= 55; x++) fH[y][x] = 0.0;
  }
  for (let y = 20; y <= 24; y++) {
    for (let x = 33; x <= 34; x++) fH[y][x] = 0.0;
  }
  for (const [px, py, ph] of [
    [62, 12, 0.85],
    [62, 17, 0.85],
    [50, 29, 0.85],
    [56, 29, 0.85],
    [33, 19, 0.85],
    [43, 10, 1.35],
    [41, 14, 1.10],
  ] as [number, number, number][]) {
    g[py][px] = 1;
    wH[py][px] = ph;
  }

  // =========================================================================
  // INTERACTIVE FEATURE TILES: Barriers (15), Doors/Debris (16), Wall Buys (17)
  // =========================================================================
  for (const b of NACHT_BARRIER_DEFS) {
    g[b.y][b.x] = 15;
    wH[b.y][b.x] = b.maxPlanks;
    fH[b.y][b.x] = 0.0;
    cH[b.y][b.x] = 1.95;
    cTopH[b.y][b.x] = 99;
  }

  for (const d of NACHT_DOOR_DEFS) {
    for (const t of d.tiles) {
      g[t.y][t.x] = d.kind === 'DEBRIS' ? 18 : 16;
      if (d.kind === 'DEBRIS') {
        wH[t.y][t.x] = 1.65;
      }
    }
  }

  for (const wb of NACHT_WALLBUY_DEFS) {
    g[wb.y][wb.x] = 17;
  }

  // 4 Seamless Same-Layer Stairwell Portals linking 1F <-> 2F
  const portalSwaps: MegaPortalSwap[] = [
    {
      id: 'nacht-ne-up',
      x0: 23,
      y0: 4.8,
      x1: 26,
      y1: 5.2,
      targetLayerId: 'nacht-base',
      offsetX: 32,
      offsetY: 0,
      offsetZ: -1.2,
      silent: true,
      visualPlane: {
        axis: 'Y',
        coord: 5,
        minSpan: 23,
        maxSpan: 26,
        dir: -1,
        apertureMinZ: 1.2,
        apertureMaxZ: 4.1,
      },
      exitPlane: {
        axis: 'Y',
        coord: 5,
        minSpan: 55,
        maxSpan: 58,
        dir: -1,
      },
    },
    {
      id: 'nacht-ne-down',
      x0: 55,
      y0: 4.8,
      x1: 58,
      y1: 5.2,
      targetLayerId: 'nacht-base',
      offsetX: -32,
      offsetY: 0,
      offsetZ: 1.2,
      silent: true,
      visualPlane: {
        axis: 'Y',
        coord: 5,
        minSpan: 55,
        maxSpan: 58,
        dir: 1,
        apertureMinZ: 0.0,
        apertureMaxZ: 2.9,
      },
      exitPlane: {
        axis: 'Y',
        coord: 5,
        minSpan: 23,
        maxSpan: 26,
        dir: 1,
      },
    },
    {
      id: 'nacht-sw-up',
      x0: 7,
      y0: 21.8,
      x1: 10,
      y1: 22.2,
      targetLayerId: 'nacht-base',
      offsetX: 32,
      offsetY: 0,
      offsetZ: -1.2,
      silent: true,
      visualPlane: {
        axis: 'Y',
        coord: 22,
        minSpan: 7,
        maxSpan: 10,
        dir: 1,
        apertureMinZ: 1.2,
        apertureMaxZ: 4.1,
      },
      exitPlane: {
        axis: 'Y',
        coord: 22,
        minSpan: 39,
        maxSpan: 42,
        dir: 1,
      },
    },
    {
      id: 'nacht-sw-down',
      x0: 39,
      y0: 21.8,
      x1: 42,
      y1: 22.2,
      targetLayerId: 'nacht-base',
      offsetX: -32,
      offsetY: 0,
      offsetZ: 1.2,
      silent: true,
      visualPlane: {
        axis: 'Y',
        coord: 22,
        minSpan: 39,
        maxSpan: 42,
        dir: -1,
        apertureMinZ: 0.0,
        apertureMaxZ: 2.9,
      },
      exitPlane: {
        axis: 'Y',
        coord: 22,
        minSpan: 7,
        maxSpan: 10,
        dir: -1,
      },
    },
  ];

  return {
    id: 'mega-nacht-test',
    nachtMapId: 'OUTPOST_NACHT',
    title: 'OUTPOST // CYBORG RISING',
    subtitle: '2-Story Quarantine Bunker — Nacht Layout',
    mode: 'SANDBOX',
    biome: 'CRYPT',
    grid: g,
    floorH: fH,
    ceilH: cH,
    ceilTopH: cTopH,
    wallH: wH,
    start: { x: 21, y: 19, dir: 0 },
    ascentStart: { x: 21, y: 19, dir: 0 },
    exit: { x: 19, y: 24, label: 'EXIT NACHT OUTPOST' },
    inscriptions: [],
    entitySlots: [],
    shrines: [],
    scenery: [
      { x: NACHT_MYSTERY_BOX_POS.x, y: NACHT_MYSTERY_BOX_POS.y, kind: 'MYSTERY_BOX' },
      { x: NACHT_RADIO_POS.x, y: NACHT_RADIO_POS.y, kind: 'NACHT_RADIO' },
      { x: 14, y: 10, kind: 'PERK_VITAL' },
      { x: 48, y: 13, kind: 'PERK_RELOAD' },
      { x: 46, y: 24, kind: 'PERK_OVERDRIVE' },
      { x: NACHT_PAP_POS.x, y: NACHT_PAP_POS.y, kind: 'PAP_MACHINE' },
      // 1F Interior bunker props
      { x: 18, y: 23, kind: 'SIGNAL_PYLON' },
      { x: 25, y: 11, kind: 'SIGNAL_PYLON' },
      { x: 5, y: 15, kind: 'CONDUIT_STACK' },
      // 2F Interior bunker props
      { x: 57, y: 10, kind: 'SIGNAL_PYLON' },
      { x: 50, y: 23, kind: 'SIGNAL_PYLON' },
      { x: 37, y: 23, kind: 'CONDUIT_STACK' },
      // Exterior ruins & yard landmarks (off zombie paths)
      { x: 7, y: 4, kind: 'DEAD_TREE' },
      { x: 28, y: 5, kind: 'DEAD_TREE' },
      { x: 14, y: 28, kind: 'DEAD_TREE' },
      { x: 2, y: 23, kind: 'HEADSTONE' },
      { x: 29, y: 28, kind: 'PILLAR' },
      { x: 43, y: 8, kind: 'SIGNAL_PYLON' },
    ],
    wrapAround: false,
    megastructure: true,
    megaDepth: -2,
    megaStyle: 'NACHT',
    megaLayerId: 'nacht-base',
    portalSwaps,
    stalkerProfile: 'PASSIVE',
    terminals: [],
    bulkheads: [],
  };
}

// ============================================================================
// CYBORG ZOMBIES MAP 02: BLACKSITE // CITADEL FOUNDRY (64x32 Multi-Tier)
// ============================================================================
export const REACTOR_PERK_DEFS: NachtPerkDef[] = [
  {
    id: 'VITAL_CORE',
    scKind: 'PERK_VITAL',
    name: 'VITAL-CORE',
    shortTag: 'VTL',
    subtitle: 'MAX HEALTH 200 // FASTER RECOVERY',
    cost: 2500,
    color: '#ef4444',
    x: 25,
    y: 7,
    floor: 1,
  },
  {
    id: 'SERVO_LOADER',
    scKind: 'PERK_RELOAD',
    name: 'SERVO-LOADER',
    shortTag: 'SRV',
    subtitle: '2X RELOAD SPEED // RAPID SWAP',
    cost: 3000,
    color: '#22c55e',
    x: 38,
    y: 15,
    floor: 2,
  },
  {
    id: 'OVERDRIVE_AMP',
    scKind: 'PERK_OVERDRIVE',
    name: 'OVERDRIVE-AMP',
    shortTag: 'OVR',
    subtitle: '+33% FIRE RATE // +30% WEAPON DAMAGE',
    cost: 2000,
    color: '#f59e0b',
    x: 39,
    y: 25,
    floor: 2,
  },
];

export const REACTOR_MYSTERY_BOX_POS = { x: 6, y: 12, floor: 1 as const };
export const REACTOR_PAP_POS = { x: 47, y: 24, floor: 2 as const };
export const REACTOR_RADIO_POS = { x: 24, y: 17, floor: 1 as const };

export const REACTOR_DOOR_DEFS: NachtDoorDef[] = [
  {
    id: 'bunker-west-gate',
    label: 'WEST BUNKER GATE',
    cost: 750,
    tiles: [
      { x: 7, y: 16 },
      { x: 8, y: 16 },
    ],
    unlocksZone: 'HELP_ROOM',
    kind: 'DOOR',
  },
  {
    id: 'bunker-east-debris',
    label: 'EAST SMELTER DEBRIS',
    cost: 1000,
    tiles: [
      { x: 22, y: 16 },
      { x: 23, y: 16 },
    ],
    unlocksZone: 'HELP_ROOM',
    kind: 'DEBRIS',
  },
  {
    id: 'citadel-se-stairs',
    label: 'SE RAMPART STAIRWELL (L2)',
    cost: 1250,
    tiles: [
      { x: 24, y: 22 },
      { x: 25, y: 22 },
      { x: 26, y: 22 },
    ],
    unlocksZone: 'UPSTAIRS',
    kind: 'DOOR',
  },
  {
    id: 'citadel-nw-stairs',
    label: 'NW TOWER DEBRIS (L2)',
    cost: 1000,
    tiles: [
      { x: 5, y: 10 },
      { x: 6, y: 10 },
      { x: 7, y: 10 },
    ],
    unlocksZone: 'UPSTAIRS',
    kind: 'DEBRIS',
  },
];

export const REACTOR_WALLBUY_DEFS: NachtWallBuyDef[] = [
  {
    id: 'rb-volt-striker',
    label: 'VOLT-STRIKER SMG',
    weaponKey: 'VOLT_STRIKER',
    cost: 1000,
    ammoCost: 500,
    x: 15,
    y: 16,
    floor: 1,
  },
  {
    id: 'rb-defragmenter',
    label: 'DEFRAGMENTER',
    weaponKey: 'DEFRAGMENTER',
    cost: 1250,
    ammoCost: 625,
    x: 15,
    y: 4,
    floor: 1,
  },
  {
    id: 'rb-arc-lance',
    label: 'ARC-LANCE',
    weaponKey: 'ARC_LANCE',
    cost: 1800,
    ammoCost: 900,
    x: 59,
    y: 10,
    floor: 2,
  },
  {
    id: 'rb-rail-magnum',
    label: 'RAIL-MAGNUM',
    weaponKey: 'RAIL_MAGNUM',
    cost: 2000,
    ammoCost: 1000,
    x: 47,
    y: 28,
    floor: 2,
  },
];

export const REACTOR_BARRIER_DEFS: MegaBreachBarrierDef[] = [
  // Level 1: Sunken Kiln Pit & Ramparts (4 breaches)
  {
    id: 'kiln-south-west',
    label: 'SW KILN BREACH',
    x: 12,
    y: 27,
    outX: 12.5,
    outY: 28.55,
    inX: 12.5,
    inY: 26.45,
    spawnX: 12.5,
    spawnY: 29.5,
    maxPlanks: 4,
    zone: 'SPAWN',
    floor: 1,
  },
  {
    id: 'kiln-south-east',
    label: 'SE KILN BREACH',
    x: 19,
    y: 27,
    outX: 19.5,
    outY: 28.55,
    inX: 19.5,
    inY: 26.45,
    spawnX: 19.5,
    spawnY: 29.5,
    maxPlanks: 4,
    zone: 'SPAWN',
    floor: 1,
  },
  {
    id: 'kiln-west-alcove',
    label: 'WEST RAMPART BREACH',
    x: 4,
    y: 17,
    outX: 2.45,
    outY: 17.5,
    inX: 5.45,
    inY: 17.5,
    spawnX: 1.8,
    spawnY: 17.5,
    maxPlanks: 4,
    zone: 'SPAWN',
    floor: 1,
  },
  {
    id: 'kiln-east-alcove',
    label: 'EAST RAMPART BREACH',
    x: 27,
    y: 21,
    outX: 28.55,
    outY: 21.5,
    inX: 26.45,
    inY: 21.5,
    spawnX: 29.5,
    spawnY: 21.5,
    maxPlanks: 4,
    zone: 'SPAWN',
    floor: 1,
  },
  // Level 1: Foundry Bunker Halls (2 north breaches)
  {
    id: 'bunker-north-west',
    label: 'SMELTER NW BREACH',
    x: 13,
    y: 4,
    outX: 13.5,
    outY: 2.45,
    inX: 13.5,
    inY: 5.45,
    spawnX: 13.5,
    spawnY: 1.5,
    maxPlanks: 4,
    zone: 'HELP_ROOM',
    floor: 1,
  },
  {
    id: 'bunker-north-east',
    label: 'SMELTER NE BREACH',
    x: 18,
    y: 4,
    outX: 18.5,
    outY: 2.45,
    inX: 18.5,
    inY: 5.45,
    spawnX: 18.5,
    spawnY: 1.5,
    maxPlanks: 4,
    zone: 'HELP_ROOM',
    floor: 1,
  },
  // Level 2: Upper Skybridges & Citadel (4 breaches)
  {
    id: 'citadel-north-breach',
    label: 'L2 NORTH OVERLOOK BREACH',
    x: 47,
    y: 3,
    outX: 47.5,
    outY: 1.45,
    inX: 47.5,
    inY: 4.45,
    spawnX: 47.5,
    spawnY: 1.2,
    maxPlanks: 4,
    zone: 'UPSTAIRS',
    floor: 2,
  },
  {
    id: 'citadel-west-breach',
    label: 'L2 WEST SKYBRIDGE BREACH',
    x: 36,
    y: 10,
    outX: 34.45,
    outY: 10.5,
    inX: 37.45,
    inY: 10.5,
    spawnX: 33.8,
    spawnY: 10.5,
    maxPlanks: 4,
    zone: 'UPSTAIRS',
    floor: 2,
  },
  {
    id: 'citadel-east-breach',
    label: 'L2 EAST SKYBRIDGE BREACH',
    x: 59,
    y: 19,
    outX: 60.55,
    outY: 19.5,
    inX: 58.45,
    inY: 19.5,
    spawnX: 61.5,
    spawnY: 19.5,
    maxPlanks: 4,
    zone: 'UPSTAIRS',
    floor: 2,
  },
  {
    id: 'citadel-south-breach',
    label: 'L2 SOUTH ALTAR BREACH',
    x: 42,
    y: 28,
    outX: 42.5,
    outY: 29.55,
    inX: 42.5,
    inY: 27.45,
    spawnX: 42.5,
    spawnY: 30.2,
    maxPlanks: 4,
    zone: 'UPSTAIRS',
    floor: 2,
  },
];

export function getMegaReactorYardMap(): DungeonLayout {
  const W = 64;
  const H = 32;
  const g: number[][] = Array.from({ length: H }, () => Array(W).fill(1));
  const fH: number[][] = Array.from({ length: H }, () => Array(W).fill(0.0));
  const cH: number[][] = Array.from({ length: H }, () => Array(W).fill(99));
  const cTopH: number[][] = Array.from({ length: H }, () => Array(W).fill(99));
  const wH: number[][] = Array.from({ length: H }, () => Array(W).fill(0));

  for (let y = 0; y < H; y++) {
    for (let x = 32; x < W; x++) {
      fH[y][x] = -2.4;
      g[y][x] = 0;
    }
  }
  for (let x = 32; x < W; x++) {
    g[0][x] = 1;
    g[H - 1][x] = 1;
  }
  for (let y = 0; y < H; y++) {
    g[y][31] = 1;
    g[y][32] = 1;
    g[y][W - 1] = 1;
  }

  // =========================================================================
  // LEVEL 1 (x = 0..31): SUNKEN KILN PIT + ELEVATED RAMPARTS + FOUNDRY BUNKER
  // =========================================================================
  // 1. Sunken Kiln Pit (x=11..20, y=17..26) — open sky + overhead gantry
  for (let y = 17; y <= 26; y++) {
    for (let x = 11; x <= 20; x++) {
      g[y][x] = 0;
      fH[y][x] = 0.0;
      cH[y][x] = 99;
    }
  }
  // Overhead Steel Skybridge Gantry spanning the pit (y=19..20)
  for (let y = 19; y <= 20; y++) {
    for (let x = 11; x <= 20; x++) {
      cH[y][x] = 2.75;
      cTopH[y][x] = 3.2;
    }
  }
  // Central Blast-Furnace Stack (splits pit into tight flanking lanes)
  for (let y = 21; y <= 22; y++) {
    for (let x = 15; x <= 16; x++) {
      g[y][x] = 1;
    }
  }
  // South Overlook Terrace (spawn overlooks the pit)
  for (let x = 13; x <= 18; x++) {
    fH[24][x] = 0.2;
    fH[25][x] = 0.4;
    fH[26][x] = 0.4;
  }

  // 2. West Elevated Rampart (x=5..9, y=17..26) & Pit Staircase (x=10)
  for (let y = 17; y <= 26; y++) {
    for (let x = 5; x <= 10; x++) {
      g[y][x] = 0;
      cH[y][x] = 99;
    }
  }
  for (let y = 22; y <= 26; y++) {
    for (let x = 5; x <= 9; x++) fH[y][x] = 1.0;
  }
  for (let x = 5; x <= 9; x++) {
    fH[21][x] = 0.8;
    fH[20][x] = 0.6;
    fH[19][x] = 0.4;
    fH[18][x] = 0.2;
    fH[17][x] = 0.0;
  }
  fH[23][10] = 0.2;
  fH[22][10] = 0.4;
  fH[21][10] = 0.6;
  fH[20][10] = 0.8;
  fH[19][10] = 1.0;

  // 3. East Elevated Rampart (x=22..26, y=17..21) & Pit Staircase (x=21)
  for (let y = 17; y <= 21; y++) {
    for (let x = 21; x <= 26; x++) {
      g[y][x] = 0;
      cH[y][x] = 99;
    }
  }
  for (let y = 22; y <= 26; y++) {
    g[y][21] = 0;
    fH[y][21] = 0.0;
  }
  for (let x = 22; x <= 26; x++) {
    fH[17][x] = 0.8;
    fH[18][x] = 0.8;
    fH[19][x] = 0.5;
    fH[20][x] = 0.25;
    fH[21][x] = 0.0;
  }
  fH[23][21] = 0.2;
  fH[22][21] = 0.4;
  fH[21][21] = 0.6;
  fH[20][21] = 0.8;
  fH[19][21] = 0.8;

  // 4. SE Rampart Stairwell (x=24..26, y=22..28, climbs SOUTH 0.00 -> +1.20)
  const seSteps: Array<[number, number, number]> = [
    [22, 0.0, 3.0],
    [23, 0.24, 3.24],
    [24, 0.48, 3.48],
    [25, 0.72, 3.72],
    [26, 0.96, 3.96],
    [27, 1.2, 4.2],
    [28, 1.2, 4.2],
  ];
  for (const [sy, sfh, sch] of seSteps) {
    for (const sx of [24, 25, 26]) {
      g[sy][sx] = 0;
      fH[sy][sx] = sfh;
      cH[sy][sx] = sch;
      cTopH[sy][sx] = 99;
    }
  }

  // 5. Foundry Bunker Halls (HELP_ROOM, y=4..15): 3 interconnected tight rooms
  // West Vault (x=5..10, y=11..15)
  for (let y = 11; y <= 15; y++) {
    for (let x = 5; x <= 10; x++) {
      g[y][x] = 0;
      fH[y][x] = 0.0;
      cH[y][x] = 3.1;
    }
  }
  // Central Smelting Corridor (x=12..19, y=5..15) + raised steel walkway
  for (let y = 5; y <= 15; y++) {
    for (let x = 12; x <= 19; x++) {
      g[y][x] = 0;
      fH[y][x] = 0.0;
      cH[y][x] = 3.4;
    }
  }
  for (let x = 14; x <= 17; x++) {
    fH[7][x] = 0.2;
    fH[12][x] = 0.2;
    for (let y = 8; y <= 11; y++) fH[y][x] = 0.4;
  }
  g[9][15] = 1; // Central smelter column

  // East Generator Room (x=21..26, y=5..15)
  for (let y = 5; y <= 15; y++) {
    for (let x = 21; x <= 26; x++) {
      g[y][x] = 0;
      fH[y][x] = 0.0;
      cH[y][x] = 3.1;
    }
  }
  g[10][23] = 1; // Turbine column

  // Interior blast archways linking the 3 bunker rooms
  for (const ay of [13, 14]) {
    g[ay][11] = 0;
    cH[ay][11] = 2.8;
    g[ay][20] = 0;
    cH[ay][20] = 2.8;
  }
  for (const ay of [6, 7]) {
    g[ay][20] = 0;
    cH[ay][20] = 2.8;
  }

  // NW Tower Stairwell (x=5..7, y=4..10, climbs NORTH 0.00 -> +1.20)
  const nwSteps: Array<[number, number, number]> = [
    [10, 0.0, 3.0],
    [9, 0.24, 3.24],
    [8, 0.48, 3.48],
    [7, 0.72, 3.72],
    [6, 0.96, 3.96],
    [5, 1.2, 4.2],
    [4, 1.2, 4.2],
  ];
  for (const [sy, sfh, sch] of nwSteps) {
    for (const sx of [5, 6, 7]) {
      g[sy][sx] = 0;
      fH[sy][sx] = sfh;
      cH[sy][sx] = sch;
      cTopH[sy][sx] = 99;
    }
  }

  // Level 1 Exterior Breach Approach Bays (fH=0.0, cH=99)
  for (let y = 28; y <= 30; y++) {
    for (let x = 11; x <= 13; x++) g[y][x] = 0;
    for (let x = 18; x <= 20; x++) g[y][x] = 0;
  }
  for (let y = 16; y <= 18; y++) {
    for (let x = 1; x <= 3; x++) g[y][x] = 0;
  }
  for (let y = 20; y <= 22; y++) {
    for (let x = 28; x <= 30; x++) g[y][x] = 0;
  }
  for (let y = 1; y <= 3; y++) {
    for (let x = 12; x <= 14; x++) g[y][x] = 0;
    for (let x = 17; x <= 19; x++) g[y][x] = 0;
  }

  // =========================================================================
  // LEVEL 2 (x = 32..63): SKYBRIDGES + CENTRAL CHASM + SOUTH PAP CITADEL
  // =========================================================================
  // North Bastion & Sniper Overlook (x=37..58, y=4..9)
  for (let y = 4; y <= 9; y++) {
    for (let x = 37; x <= 58; x++) {
      fH[y][x] = 0.0;
      cH[y][x] = 3.0;
      cTopH[y][x] = 3.45;
    }
  }
  // Elevated Sniper Overlook (x=44..51, y=6..9, open sky)
  for (let y = 6; y <= 9; y++) {
    for (let x = 44; x <= 51; x++) cH[y][x] = 99;
    fH[y][44] = 0.2;
    fH[y][51] = 0.2;
    fH[y][45] = 0.4;
    fH[y][50] = 0.4;
    for (let x = 46; x <= 49; x++) fH[y][x] = 0.6;
  }

  // Twin Humped Open-Air Skybridges (y=10..21)
  const bridgeProfile = [0.0, 0.2, 0.4, 0.6, 0.8, 0.8, 0.8, 0.8, 0.6, 0.4, 0.2, 0.0];
  for (let idx = 0; idx < bridgeProfile.length; idx++) {
    const by = 10 + idx;
    const bh = bridgeProfile[idx];
    for (let x = 37; x <= 41; x++) {
      fH[by][x] = bh;
      cH[by][x] = 99;
    }
    for (let x = 54; x <= 58; x++) {
      fH[by][x] = bh;
      cH[by][x] = 99;
    }
  }
  // West Skybridge Guardhouse Alcove (Servo-Loader)
  for (let y = 14; y <= 17; y++) {
    for (let x = 37; x <= 39; x++) {
      cH[y][x] = 3.2;
      cTopH[y][x] = 3.65;
    }
  }
  // East Skybridge waist-high blast baffles
  g[12][56] = 1;
  wH[12][56] = 0.92;
  g[19][56] = 1;
  wH[19][56] = 0.92;

  // Central Reactor Chasm (x=42..53, y=10..21): open -2.4m chasm + waist-high guardrails
  for (let y = 10; y <= 21; y++) {
    g[y][42] = 1;
    wH[y][42] = 0.88;
    g[y][53] = 1;
    wH[y][53] = 0.88;
  }
  for (let x = 42; x <= 53; x++) {
    g[10][x] = 1;
    wH[10][x] = 0.88;
    g[21][x] = 1;
    wH[21][x] = 0.88;
  }

  // South Pack-a-Punch Citadel (x=37..58, y=22..27)
  for (let y = 22; y <= 27; y++) {
    for (let x = 37; x <= 58; x++) {
      fH[y][x] = 0.0;
      cH[y][x] = 3.4;
      cTopH[y][x] = 3.85;
    }
  }
  for (let y = 23; y <= 26; y++) {
    for (let x = 45; x <= 49; x++) {
      fH[y][x] = 0.22;
      cH[y][x] = 99; // Open-sky vertical skylight above PaP Altar
    }
  }
  for (let y = 24; y <= 25; y++) {
    for (let x = 46; x <= 48; x++) fH[y][x] = 0.44;
  }

  // Level 2 Perimeter Walls
  for (let x = 36; x <= 59; x++) {
    g[3][x] = 1;
    g[28][x] = 1;
  }
  for (let y = 3; y <= 28; y++) {
    g[y][36] = 1;
    g[y][59] = 1;
  }

  // Level 2 NW Stairwell Hood (buffer x=37..39, y=5 behind portal plane y=5 dir=+1)
  for (const bx of [37, 38, 39]) {
    g[5][bx] = 0;
    fH[5][bx] = 0.0;
    cH[5][bx] = 2.9;
    cTopH[5][bx] = 99;
  }
  g[5][36] = 1;
  g[6][36] = 1;
  g[5][40] = 1;
  g[6][40] = 1;
  for (let x = 36; x <= 40; x++) g[6][x] = 1;

  // Level 2 SE Stairwell Hood (buffer x=56..58, y=27 behind portal plane y=28 dir=-1)
  for (const bx of [56, 57, 58]) {
    g[27][bx] = 0;
    fH[27][bx] = 0.0;
    cH[27][bx] = 2.9;
    cTopH[27][bx] = 99;
  }
  g[26][55] = 1;
  g[27][55] = 1;
  g[26][59] = 1;
  g[27][59] = 1;
  for (let x = 55; x <= 59; x++) g[26][x] = 1;

  // Level 2 Exterior Breach Approach Catwalks (fH=0.0, cH=99)
  for (let y = 1; y <= 2; y++) {
    for (let x = 46; x <= 48; x++) fH[y][x] = 0.0;
  }
  for (let y = 9; y <= 11; y++) {
    for (let x = 33; x <= 35; x++) fH[y][x] = 0.0;
  }
  for (let y = 18; y <= 20; y++) {
    for (let x = 60; x <= 62; x++) fH[y][x] = 0.0;
  }
  for (let y = 29; y <= 30; y++) {
    for (let x = 41; x <= 43; x++) fH[y][x] = 0.0;
  }

  // Stamp barriers, doors/debris, and wallbuys
  for (const b of REACTOR_BARRIER_DEFS) {
    g[b.y][b.x] = 15;
    wH[b.y][b.x] = b.maxPlanks;
    fH[b.y][b.x] = 0.0;
    cH[b.y][b.x] = 2.1;
    cTopH[b.y][b.x] = 99;
  }
  for (const d of REACTOR_DOOR_DEFS) {
    for (const t of d.tiles) {
      g[t.y][t.x] = d.kind === 'DEBRIS' ? 18 : 16;
      fH[t.y][t.x] = 0.0;
      if (d.kind === 'DEBRIS') {
        wH[t.y][t.x] = 1.65;
      }
      cH[t.y][t.x] = 2.8;
    }
  }
  for (const wb of REACTOR_WALLBUY_DEFS) {
    g[wb.y][wb.x] = 17;
  }

  // 4 Integer-Aligned Seamless Same-Layer Stairwell Portals (L1 <-> L2)
  const portalSwaps: MegaPortalSwap[] = [
    {
      id: 'citadel-nw-up',
      x0: 5,
      y0: 4.8,
      x1: 8,
      y1: 5.2,
      targetLayerId: 'nacht-base',
      offsetX: 32,
      offsetY: 0,
      offsetZ: -1.2,
      silent: true,
      visualPlane: {
        axis: 'Y',
        coord: 5,
        minSpan: 5,
        maxSpan: 8,
        dir: -1,
        apertureMinZ: 1.2,
        apertureMaxZ: 4.1,
      },
      exitPlane: {
        axis: 'Y',
        coord: 5,
        minSpan: 37,
        maxSpan: 40,
        dir: -1,
      },
    },
    {
      id: 'citadel-nw-down',
      x0: 37,
      y0: 4.8,
      x1: 40,
      y1: 5.2,
      targetLayerId: 'nacht-base',
      offsetX: -32,
      offsetY: 0,
      offsetZ: 1.2,
      silent: true,
      visualPlane: {
        axis: 'Y',
        coord: 5,
        minSpan: 37,
        maxSpan: 40,
        dir: 1,
        apertureMinZ: 0.0,
        apertureMaxZ: 2.9,
      },
      exitPlane: {
        axis: 'Y',
        coord: 5,
        minSpan: 5,
        maxSpan: 8,
        dir: 1,
      },
    },
    {
      id: 'citadel-se-up',
      x0: 24,
      y0: 27.8,
      x1: 27,
      y1: 28.2,
      targetLayerId: 'nacht-base',
      offsetX: 32,
      offsetY: 0,
      offsetZ: -1.2,
      silent: true,
      visualPlane: {
        axis: 'Y',
        coord: 28,
        minSpan: 24,
        maxSpan: 27,
        dir: 1,
        apertureMinZ: 1.2,
        apertureMaxZ: 4.1,
      },
      exitPlane: {
        axis: 'Y',
        coord: 28,
        minSpan: 56,
        maxSpan: 59,
        dir: 1,
      },
    },
    {
      id: 'citadel-se-down',
      x0: 56,
      y0: 27.8,
      x1: 59,
      y1: 28.2,
      targetLayerId: 'nacht-base',
      offsetX: -32,
      offsetY: 0,
      offsetZ: 1.2,
      silent: true,
      visualPlane: {
        axis: 'Y',
        coord: 28,
        minSpan: 56,
        maxSpan: 59,
        dir: -1,
        apertureMinZ: 0.0,
        apertureMaxZ: 2.9,
      },
      exitPlane: {
        axis: 'Y',
        coord: 28,
        minSpan: 24,
        maxSpan: 27,
        dir: -1,
      },
    },
  ];

  return {
    id: 'mega-nacht-test',
    nachtMapId: 'REACTOR_YARD',
    title: 'BLACKSITE // CITADEL FOUNDRY',
    subtitle: 'Sunken Kiln Pit, Elevated Ramparts & Twin Skybridges',
    mode: 'SANDBOX',
    biome: 'CRYPT',
    grid: g,
    floorH: fH,
    ceilH: cH,
    ceilTopH: cTopH,
    wallH: wH,
    start: { x: 15, y: 25, dir: -Math.PI / 2 },
    ascentStart: { x: 15, y: 25, dir: -Math.PI / 2 },
    exit: { x: 15, y: 26, label: 'EXIT CITADEL FOUNDRY' },
    inscriptions: [],
    entitySlots: [],
    shrines: [],
    scenery: [
      { x: REACTOR_MYSTERY_BOX_POS.x, y: REACTOR_MYSTERY_BOX_POS.y, kind: 'MYSTERY_BOX' },
      { x: REACTOR_RADIO_POS.x, y: REACTOR_RADIO_POS.y, kind: 'NACHT_RADIO' },
      { x: 25, y: 7, kind: 'PERK_VITAL' },
      { x: 38, y: 15, kind: 'PERK_RELOAD' },
      { x: 39, y: 25, kind: 'PERK_OVERDRIVE' },
      { x: REACTOR_PAP_POS.x, y: REACTOR_PAP_POS.y, kind: 'PAP_MACHINE' },
      // Level 1 Citadel props
      { x: 7, y: 24, kind: 'SIGNAL_PYLON' },
      { x: 23, y: 18, kind: 'CONDUIT_STACK' },
      { x: 13, y: 13, kind: 'CONDUIT_STACK' },
      { x: 21, y: 6, kind: 'SIGNAL_PYLON' },
      // Exterior twilight landmarks
      { x: 2, y: 24, kind: 'DEAD_TREE' },
      { x: 29, y: 14, kind: 'DEAD_TREE' },
      // Level 2 Skybridge props
      { x: 56, y: 6, kind: 'SIGNAL_PYLON' },
      { x: 56, y: 24, kind: 'CONDUIT_STACK' },
    ],
    customLights: [
      // Warm crimson-amber industrial furnace lighting across Level 1
      { x: 15.5, y: 23.0, r: 1.0, g: 0.60, b: 0.32, radius: 9.0, intensity: 0.90 },
      { x: 7.5, y: 22.5, r: 0.98, g: 0.50, b: 0.28, radius: 7.0, intensity: 0.72 },
      { x: 24.5, y: 18.5, r: 0.98, g: 0.52, b: 0.30, radius: 7.0, intensity: 0.75 },
      { x: 15.5, y: 10.5, r: 1.0, g: 0.66, b: 0.36, radius: 8.5, intensity: 0.85 },
      { x: 7.5, y: 13.5, r: 0.95, g: 0.45, b: 0.28, radius: 6.5, intensity: 0.72 },
      { x: 24.5, y: 8.5, r: 0.95, g: 0.48, b: 0.28, radius: 6.5, intensity: 0.72 },
      // Cool cryo-cyan & violet illumination across Level 2 Skybridges & PaP Citadel
      { x: 47.5, y: 24.5, r: 0.74, g: 0.38, b: 1.0, radius: 8.5, intensity: 0.95 },
      { x: 47.5, y: 7.5, r: 0.30, g: 0.80, b: 1.0, radius: 7.5, intensity: 0.76 },
      { x: 38.5, y: 15.5, r: 0.26, g: 0.86, b: 0.70, radius: 7.0, intensity: 0.75 },
      { x: 56.5, y: 15.5, r: 0.32, g: 0.78, b: 1.0, radius: 7.0, intensity: 0.72 },
    ],
    wrapAround: false,
    megastructure: true,
    megaDepth: -2,
    megaStyle: 'FOUNDRY_YARD',
    megaLayerId: 'nacht-base',
    portalSwaps,
    stalkerProfile: 'PASSIVE',
    terminals: [],
    bulkheads: [],
  };
}

export interface NachtMapConfig {
  id: NachtMapId;
  name: string;
  shortName: string;
  subtitle: string;
  tag: string;
  description: string;
  arrivalWhisper: string;
  floorLabels?: [string, string];
  floorShortLabels?: [string, string];
  zoneLabels?: Record<'SPAWN' | 'HELP_ROOM' | 'UPSTAIRS', string>;
  barriers: MegaBreachBarrierDef[];
  doors: NachtDoorDef[];
  wallBuys: NachtWallBuyDef[];
  perks: NachtPerkDef[];
  mysteryBoxPos: { x: number; y: number; floor: 1 | 2 };
  papPos: { x: number; y: number; floor: 1 | 2 };
  radioPos: { x: number; y: number; floor: 1 | 2 };
  zoneAt: (px: number, py: number) => 'SPAWN' | 'HELP_ROOM' | 'UPSTAIRS' | 'EXTERIOR';
  buildLayout: () => DungeonLayout;
}

export const NACHT_MAP_LIST: NachtMapConfig[] = [
  {
    id: 'OUTPOST_NACHT',
    name: 'OUTPOST // CYBORG RISING',
    shortName: 'OUTPOST 115',
    subtitle: '2-STORY QUARANTINE BUNKER // CLASSIC NACHT',
    tag: 'CLASSIC',
    description: 'Tight holdout halls, Help Room box dais, dual stairwells, and bombed-out 2F roof breach.',
    arrivalWhisper: 'OUTPOST // CYBORG RISING — 1F SPAWN HALL',
    floorLabels: ['1F // GROUND', '2F // UPPER'],
    floorShortLabels: ['1F', '2F'],
    zoneLabels: {
      SPAWN: 'SPAWN HALL',
      HELP_ROOM: 'HELP ROOM',
      UPSTAIRS: '2F UPPER',
    },
    barriers: NACHT_BARRIER_DEFS,
    doors: NACHT_DOOR_DEFS,
    wallBuys: NACHT_WALLBUY_DEFS,
    perks: NACHT_PERK_DEFS,
    mysteryBoxPos: NACHT_MYSTERY_BOX_POS,
    papPos: NACHT_PAP_POS,
    radioPos: NACHT_RADIO_POS,
    zoneAt: (px, py) => {
      if (px < 32) {
        if (px >= 4 && px < 16.2 && py >= 9.5 && py < 17) return 'HELP_ROOM';
        if (px >= 16.8 && px < 27 && py >= 3.5 && py < 25) return 'SPAWN';
        return 'EXTERIOR';
      }
      if ((px >= 47.5 && px < 59 && py >= 2.5 && py < 25) || (px >= 35.5 && px < 48 && py >= 19.5 && py < 25)) {
        return 'UPSTAIRS';
      }
      return 'EXTERIOR';
    },
    buildLayout: () => getMegaNachtTestMap('OUTPOST_NACHT'),
  },
  {
    id: 'REACTOR_YARD',
    name: 'BLACKSITE // CITADEL FOUNDRY',
    shortName: 'CITADEL FOUNDRY',
    subtitle: 'SUNKEN KILN PIT // TWIN SKYBRIDGES',
    tag: 'MULTI-TIER',
    description: 'Tight multi-elevation foundry citadel: Sunken Kiln Pit with overhead skybridge gantry, elevated ramparts, 3-room bunker halls, and dual humped skybridges spanning a central reactor chasm.',
    arrivalWhisper: 'BLACKSITE // CITADEL FOUNDRY — KILN PIT',
    floorLabels: ['LOWER // CITADEL', 'UPPER // SKYBRIDGES'],
    floorShortLabels: ['L1', 'L2'],
    zoneLabels: {
      SPAWN: 'KILN PIT',
      HELP_ROOM: 'FOUNDRY BUNKER',
      UPSTAIRS: 'SKYBRIDGES',
    },
    barriers: REACTOR_BARRIER_DEFS,
    doors: REACTOR_DOOR_DEFS,
    wallBuys: REACTOR_WALLBUY_DEFS,
    perks: REACTOR_PERK_DEFS,
    mysteryBoxPos: REACTOR_MYSTERY_BOX_POS,
    papPos: REACTOR_PAP_POS,
    radioPos: REACTOR_RADIO_POS,
    zoneAt: (px, py) => {
      if (px < 32) {
        if (px >= 4.5 && px < 27 && py >= 3.5 && py < 16.0) {
          return 'HELP_ROOM';
        }
        if (px >= 4.5 && px < 27 && py >= 16.2 && py < 29) {
          return 'SPAWN';
        }
        return 'EXTERIOR';
      }
      if (px >= 36.2 && px < 59.5 && py >= 3.5 && py < 28.2) {
        return 'UPSTAIRS';
      }
      return 'EXTERIOR';
    },
    buildLayout: () => getMegaReactorYardMap(),
  },
];

export function getNachtMapConfig(mapId?: NachtMapId | null): NachtMapConfig {
  return NACHT_MAP_LIST.find((m) => m.id === mapId) ?? NACHT_MAP_LIST[0];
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
