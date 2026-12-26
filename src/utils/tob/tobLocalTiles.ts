// ============================================================================
// Caverns of Tob — Phase 14.2 Qud-Grade Local Playfield Tileset (22x26 native)
// Pure LF module, zero runtime imports from tobEngine.ts, strictly deterministic.
// ============================================================================
import type {
  OverworldBiome,
  TileCell,
  TileFeature,
  TileKind,
  WallMaterial,
} from '../tobEngine';
import type { LiquidKind } from './tobLiquids';

export const LOCAL_TILE_W = 22;
export const LOCAL_TILE_H = 26;
export const LOCAL_HALO_COLOR = '#05080c';
export const LOCAL_INK_COLOR = '#070c10';

export const DIR_N = 1;
export const DIR_E = 2;
export const DIR_S = 4;
export const DIR_W = 8;

export const DIAG_NE = 1;
export const DIAG_SE = 2;
export const DIAG_SW = 4;
export const DIAG_NW = 8;

export const ALL_BIOMES_ART: readonly OverworldBiome[] = [
  'salt_dunes',
  'salt_canyons',
  'glass_steppe',
  'brine_reef',
  'bone_jungle',
  'banana_grove',
  'fungal_marshes',
  'kiln_ruins',
  'mountains',
  'river',
  'settlement',
];

export const ALL_TILE_KINDS: readonly TileKind[] = [
  'wall',
  'floor',
  'rubble',
  'pillar',
  'door',
  'vault_door',
  'stairs_down',
  'stairs_up',
  'shrine',
  'furniture',
];

export const ALL_TILE_FEATURES: readonly TileFeature[] = [
  'hedge',
  'hut_wall',
  'hut_floor',
  'hut_door',
  'fence',
  'path',
  'crop',
  'furrow',
  'bed',
  'table',
  'shelf',
  'hearth',
  'workbench',
  'stall',
  'torch',
  'standing_stone',
  'conduit',
  'witchwood_tree',
  'glowcap_patch',
  'brine_crust',
  'old_cistern',
  'chest',
  'locker',
  'scav_pack',
  'urn',
  'flotsam',
  'bio_plug',
  'lease_stone',
  'pressure_gate',
  'heat_vent',
  'rust_vent',
  'manifold_governor',
  'verdict_console',
];

export const ALL_WALL_MATERIALS: readonly WallMaterial[] = ['salt', 'stone', 'chrome'];

export const ALL_LIQUID_KINDS_ART: readonly LiquidKind[] = [
  'water',
  'brackish_water',
  'blood',
  'oil',
  'acid',
  'cloning_draught',
  'neutron_flux',
  'lava',
  'warm_static',
];

export type LocalTileLike = Pick<
  TileCell,
  | 'kind'
  | 'material'
  | 'feature'
  | 'liquid'
  | 'glyphVariant'
  | 'civicWater'
  | 'container'
  | 'openDoor'
  | 'shrineInspected'
  | 'isBecomingNook'
  | 'isAscensionPylon'
  | 'fireTurns'
  | 'steamTurns'
  | 'mistTurns'
  | 'iceTurns'
  | 'scorched'
>;

export interface LocalGroundItemInput {
  kind: string;
  color: string;
  unidentified?: boolean;
  recoilerKind?: string;
  reprogrammable?: boolean;
  cyberneticId?: string;
  ingredientKind?: string;
  grenadeKind?: string;
  isRanged?: boolean;
  questId?: string;
}

export interface LocalBiomeArtPalette {
  ground: string;
  speckA: string;
  speckB: string;
  floorMotif:
    | 'sand'
    | 'canyon'
    | 'glass'
    | 'reef'
    | 'jungle'
    | 'grove'
    | 'marsh'
    | 'kiln'
    | 'mountain'
    | 'river'
    | 'town'
    | 'strata';
  wallCore: string;
  wallSeam: string;
  wallHi: string;
  wallMid: string;
  wallLow: string;
  rubbleDark: string;
  rubbleMid: string;
  rubbleHi: string;
  pillarDark: string;
  pillarMid: string;
  pillarHi: string;
}

export interface WallArtPalette {
  core: string;
  seam: string;
  hi: string;
  mid: string;
  low: string;
  style: 'stone' | 'salt' | 'chrome' | 'sanctum' | 'hut';
}

export interface LiquidArtPalette {
  deep: string;
  mid: string;
  rim: string;
  glint: string;
}

// ---------------------------------------------------------------------------
// Deterministic integer hashing & fog color toning (zero runtime RNG)
// ---------------------------------------------------------------------------
export function hashLocalTile(x: number, y: number, seed = 0): number {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = Math.imul(h ^ (h >>> 16), 2246822519);
  return (h ^ (h >>> 13)) >>> 0;
}

export function localArtSeedFromString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  }
  return h | 0;
}

const fogHexCache = new Map<string, string>();

/** Desaturates and dims a hex color onto the cool obsidian fog ground without turning muddy. */
export function dimHexForFog(hex: string): string {
  const cached = fogHexCache.get(hex);
  if (cached) return cached;
  if (!hex.startsWith('#') || (hex.length !== 7 && hex.length !== 4)) return hex;
  const full =
    hex.length === 4
      ? '#' + hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]
      : hex;
  const r = parseInt(full.slice(1, 3), 16);
  const g = parseInt(full.slice(3, 5), 16);
  const b = parseInt(full.slice(5, 7), 16);
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  const dr = Math.round((r * 0.46 + lum * 0.54) * 0.52 + 8);
  const dg = Math.round((g * 0.46 + lum * 0.54) * 0.55 + 11);
  const db = Math.round((b * 0.46 + lum * 0.54) * 0.6 + 15);
  const clamp = (n: number) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, '0');
  const out = '#' + clamp(dr) + clamp(dg) + clamp(db);
  fogHexCache.set(hex, out);
  return out;
}

// ---------------------------------------------------------------------------
// Exhaustive Biome, Wall Material & Liquid Palettes (Qud dark-ground contrast)
// ---------------------------------------------------------------------------
export const LOCAL_BIOME_PALETTES: Record<OverworldBiome, LocalBiomeArtPalette> = {
  salt_dunes: {
    ground: '#0c0a07',
    speckA: '#2c2416',
    speckB: '#4a3d26',
    floorMotif: 'sand',
    wallCore: '#17120a',
    wallSeam: '#2e2415',
    wallHi: '#dfd0a6',
    wallMid: '#8a734a',
    wallLow: '#473a22',
    rubbleDark: '#382e1d',
    rubbleMid: '#7d6947',
    rubbleHi: '#cfc096',
    pillarDark: '#332919',
    pillarMid: '#8c764e',
    pillarHi: '#e6d7ad',
  },
  salt_canyons: {
    ground: '#0e0806',
    speckA: '#3b1d12',
    speckB: '#66311d',
    floorMotif: 'canyon',
    wallCore: '#1c0d08',
    wallSeam: '#3b1b10',
    wallHi: '#e38754',
    wallMid: '#994320',
    wallLow: '#54220f',
    rubbleDark: '#421d0f',
    rubbleMid: '#8c4221',
    rubbleHi: '#e8a272',
    pillarDark: '#3d190c',
    pillarMid: '#964622',
    pillarHi: '#f0b284',
  },
  glass_steppe: {
    ground: '#090908',
    speckA: '#2c2212',
    speckB: '#543e1b',
    floorMotif: 'glass',
    wallCore: '#13100a',
    wallSeam: '#291f10',
    wallHi: '#e6b24c',
    wallMid: '#875c1d',
    wallLow: '#422d0e',
    rubbleDark: '#2e220f',
    rubbleMid: '#73501c',
    rubbleHi: '#e0b860',
    pillarDark: '#2b1e0d',
    pillarMid: '#7d561c',
    pillarHi: '#f2cb6e',
  },
  brine_reef: {
    ground: '#050c0e',
    speckA: '#12383e',
    speckB: '#215d66',
    floorMotif: 'reef',
    wallCore: '#07171a',
    wallSeam: '#10343a',
    wallHi: '#4fd6c4',
    wallMid: '#1e7a78',
    wallLow: '#0e4245',
    rubbleDark: '#123b40',
    rubbleMid: '#26787a',
    rubbleHi: '#7ee8da',
    pillarDark: '#0f3338',
    pillarMid: '#267578',
    pillarHi: '#99f0e4',
  },
  bone_jungle: {
    ground: '#060b08',
    speckA: '#173827',
    speckB: '#2d5c42',
    floorMotif: 'jungle',
    wallCore: '#08150e',
    wallSeam: '#133021',
    wallHi: '#7ad49b',
    wallMid: '#2e6e4a',
    wallLow: '#163d28',
    rubbleDark: '#24382c',
    rubbleMid: '#5d7365',
    rubbleHi: '#cfc9b4',
    pillarDark: '#1c2e24',
    pillarMid: '#587061',
    pillarHi: '#d6d2be',
  },
  banana_grove: {
    ground: '#080c05',
    speckA: '#243612',
    speckB: '#3e5c1f',
    floorMotif: 'grove',
    wallCore: '#0e1708',
    wallSeam: '#1f3311',
    wallHi: '#aedb63',
    wallMid: '#4f7524',
    wallLow: '#273d11',
    rubbleDark: '#293613',
    rubbleMid: '#63752b',
    rubbleHi: '#d8e37b',
    pillarDark: '#222e10',
    pillarMid: '#5d732a',
    pillarHi: '#d3eb8f',
  },
  fungal_marshes: {
    ground: '#08060e',
    speckA: '#2a1c42',
    speckB: '#48306e',
    floorMotif: 'marsh',
    wallCore: '#110b1c',
    wallSeam: '#25183d',
    wallHi: '#ba84eb',
    wallMid: '#613c8a',
    wallLow: '#311d4a',
    rubbleDark: '#271b3b',
    rubbleMid: '#5a3f80',
    rubbleHi: '#c49ef0',
    pillarDark: '#231836',
    pillarMid: '#5e4385',
    pillarHi: '#d3b2f5',
  },
  kiln_ruins: {
    ground: '#0c0706',
    speckA: '#361c19',
    speckB: '#592c27',
    floorMotif: 'kiln',
    wallCore: '#170c0b',
    wallSeam: '#361a18',
    wallHi: '#e08d82',
    wallMid: '#853c35',
    wallLow: '#471f1c',
    rubbleDark: '#3b1e1b',
    rubbleMid: '#7d413b',
    rubbleHi: '#d99a8e',
    pillarDark: '#361a17',
    pillarMid: '#803e37',
    pillarHi: '#ebb4a4',
  },
  mountains: {
    ground: '#070a0d',
    speckA: '#1f2e3b',
    speckB: '#364b5e',
    floorMotif: 'mountain',
    wallCore: '#0c131a',
    wallSeam: '#1e2c38',
    wallHi: '#b6c7d9',
    wallMid: '#546b80',
    wallLow: '#293845',
    rubbleDark: '#263340',
    rubbleMid: '#5a6e82',
    rubbleHi: '#b8c7d6',
    pillarDark: '#222e3b',
    pillarMid: '#5a6f82',
    pillarHi: '#d1dee8',
  },
  river: {
    ground: '#060b0f',
    speckA: '#153647',
    speckB: '#255670',
    floorMotif: 'river',
    wallCore: '#09151f',
    wallSeam: '#143245',
    wallHi: '#7cc7eb',
    wallMid: '#2f6d8f',
    wallLow: '#163b52',
    rubbleDark: '#1b3847',
    rubbleMid: '#3d6f87',
    rubbleHi: '#93c8e0',
    pillarDark: '#173140',
    pillarMid: '#3b6d85',
    pillarHi: '#b0dcf0',
  },
  settlement: {
    ground: '#0a0907',
    speckA: '#292319',
    speckB: '#403626',
    floorMotif: 'town',
    wallCore: '#16120c',
    wallSeam: '#2e2519',
    wallHi: '#cfba8e',
    wallMid: '#7a6443',
    wallLow: '#3d311f',
    rubbleDark: '#33291d',
    rubbleMid: '#6e5c42',
    rubbleHi: '#baa682',
    pillarDark: '#2e2418',
    pillarMid: '#786344',
    pillarHi: '#decba2',
  },
};

export function getStrataPalette(depth: number, biomeTint?: string): LocalBiomeArtPalette {
  const deep = depth >= 3;
  const hi = biomeTint && biomeTint.startsWith('#') ? biomeTint : deep ? '#7ca3b8' : '#7ea8a8';
  return {
    ground: deep ? '#05080d' : '#050a0c',
    speckA: deep ? '#172736' : '#182e36',
    speckB: deep ? '#273f54' : '#284a54',
    floorMotif: 'strata',
    wallCore: deep ? '#081018' : '#091418',
    wallSeam: deep ? '#162838' : '#163038',
    wallHi: hi,
    wallMid: deep ? '#355166' : '#335963',
    wallLow: deep ? '#1a2c3b' : '#19323b',
    rubbleDark: '#1d3038',
    rubbleMid: '#486670',
    rubbleHi: '#8faeb8',
    pillarDark: '#1c2a36',
    pillarMid: '#51697a',
    pillarHi: '#b9cad6',
  };
}

export const WALL_MATERIAL_PALETTES: Record<WallMaterial, WallArtPalette> = {
  salt: {
    core: '#17140d',
    seam: '#332c1d',
    hi: '#e8dfc2',
    mid: '#948663',
    low: '#4d4430',
    style: 'salt',
  },
  stone: {
    core: '#0c1317',
    seam: '#1e2c33',
    hi: '#9eb5bf',
    mid: '#4b636e',
    low: '#23333b',
    style: 'stone',
  },
  chrome: {
    core: '#0d1521',
    seam: '#24344a',
    hi: '#cbd5e1',
    mid: '#64748b',
    low: '#2d3d52',
    style: 'chrome',
  },
};

export const SANCTUM_WALL_PALETTE: WallArtPalette = {
  core: '#140f05',
  seam: '#38270a',
  hi: '#facc15',
  mid: '#9c6b12',
  low: '#4a3208',
  style: 'sanctum',
};

export const HUT_WALL_PALETTE: WallArtPalette = {
  core: '#24190f',
  seam: '#473320',
  hi: '#c49d68',
  mid: '#87653c',
  low: '#4d371f',
  style: 'hut',
};

export const LIQUID_ART_PALETTES: Record<LiquidKind, LiquidArtPalette> = {
  water: { deep: '#092436', mid: '#134b6b', rim: '#38bdf8', glint: '#bae6fd' },
  // Murky teal-olive: reads as water at a glance, never as the clear blue of a cistern.
  brackish_water: { deep: '#0c1f1c', mid: '#28463a', rim: '#6b8f71', glint: '#b5c99a' },
  blood: { deep: '#2b090d', mid: '#63131b', rim: '#dc2626', glint: '#fca5a5' },
  oil: { deep: '#121110', mid: '#262321', rim: '#57534e', glint: '#a8a29e' },
  acid: { deep: '#172908', mid: '#345c10', rim: '#84cc16', glint: '#d9f99d' },
  cloning_draught: { deep: '#300d24', mid: '#6e1d51', rim: '#f472b6', glint: '#fbcfe8' },
  neutron_flux: { deep: '#260b33', mid: '#5b1a7a', rim: '#e879f9', glint: '#f5d0fe' },
  lava: { deep: '#3b1205', mid: '#9a2f0a', rim: '#f97316', glint: '#fde047' },
  warm_static: { deep: '#082624', mid: '#135954', rim: '#2dd4bf', glint: '#ccfbf1' },
};

// ---------------------------------------------------------------------------
// Autotile Connectivity Rules (4-bit cardinal + 4-bit diagonal)
// ---------------------------------------------------------------------------
export function isWallConnected(tile: LocalTileLike | undefined): boolean {
  if (!tile) return false;
  return (
    tile.kind === 'wall' &&
    tile.feature !== 'hedge' &&
    tile.feature !== 'fence' &&
    tile.feature !== 'hut_wall'
  );
}

export function isHutWallConnected(tile: LocalTileLike | undefined): boolean {
  if (!tile) return false;
  return (
    tile.feature === 'hut_wall' ||
    tile.feature === 'hut_door' ||
    tile.kind === 'door' ||
    Boolean(tile.openDoor)
  );
}

export function isFenceConnected(tile: LocalTileLike | undefined): boolean {
  if (!tile) return false;
  return tile.feature === 'fence' || tile.feature === 'hut_wall';
}

export function isHedgeConnected(tile: LocalTileLike | undefined): boolean {
  if (!tile) return false;
  return tile.feature === 'hedge';
}

export function isLiquidConnected(
  tile: LocalTileLike | undefined,
  kind: LiquidKind,
  civicWater = false
): boolean {
  if (!tile || !tile.liquid) return false;
  if (civicWater || tile.civicWater) {
    return Boolean(tile.civicWater) === civicWater && tile.liquid.kind === kind;
  }
  // Natural/dungeon channels (e.g. Golgotha Pit acid/oil moat) bridge seamlessly across liquid kinds.
  return true;
}

export function isStructuralWallForDoor(tile: LocalTileLike | undefined): boolean {
  if (!tile) return false;
  return tile.kind === 'wall' || tile.kind === 'vault_door';
}

export function computeCardinalMask(
  tiles: readonly LocalTileLike[],
  x: number,
  y: number,
  cols: number,
  rows: number,
  pred: (t: LocalTileLike | undefined) => boolean
): number {
  const at = (cx: number, cy: number) =>
    cx >= 0 && cy >= 0 && cx < cols && cy < rows ? tiles[cy * cols + cx] : undefined;
  let m = 0;
  if (pred(at(x, y - 1))) m |= DIR_N;
  if (pred(at(x + 1, y))) m |= DIR_E;
  if (pred(at(x, y + 1))) m |= DIR_S;
  if (pred(at(x - 1, y))) m |= DIR_W;
  return m;
}

export function computeDiagonalMask(
  tiles: readonly LocalTileLike[],
  x: number,
  y: number,
  cols: number,
  rows: number,
  pred: (t: LocalTileLike | undefined) => boolean
): number {
  const at = (cx: number, cy: number) =>
    cx >= 0 && cy >= 0 && cx < cols && cy < rows ? tiles[cy * cols + cx] : undefined;
  let m = 0;
  if (pred(at(x + 1, y - 1))) m |= DIAG_NE;
  if (pred(at(x + 1, y + 1))) m |= DIAG_SE;
  if (pred(at(x - 1, y + 1))) m |= DIAG_SW;
  if (pred(at(x - 1, y - 1))) m |= DIAG_NW;
  return m;
}

// ---------------------------------------------------------------------------
// Crisp 1:1 Pixel-Art Stamp Matrices (centered into 22x26 with dark halo)
// ---------------------------------------------------------------------------
interface StampSpec {
  grid: readonly string[];
  palette: Record<string, string>;
  halo?: boolean;
  offsetY?: number;
}

const CROP_VARIANTS: readonly (readonly string[])[] = [
  [
    '....3.....3.....',
    '...32....32.....',
    '...21...321..3..',
    '....1...21..32..',
    '..3.12..1...21..',
    '.32.01..12..1...',
    '..1..1..01..12..',
    '..1..1...1..01..',
    '..12.1...1...1..',
    '...1.1...1...1..',
    '...0.0...0...0..',
    '..00000.000.000.',
  ],
  [
    '................',
    '......22........',
    '....223322......',
    '...21122112..22.',
    '..2101111012232.',
    '..1..1221..011..',
    '....210012..1...',
    '...232..212.....',
    '...212..101.....',
    '....0....0......',
    '..0000..000.....',
    '................',
  ],
  [
    '.......4........',
    '..4...323.......',
    '.323...1....4...',
    '..1..2.1.2.323..',
    '..1.2101012.1...',
    '..12110101121...',
    '...011111110....',
    '....1011101.....',
    '....0.111.0.....',
    '......000.......',
    '................',
    '................',
  ],
  [
    '.....4....4.....',
    '....32...32.....',
    '..4..1....1..4..',
    '.32..1..2.1.32..',
    '..1..1.21.1..1..',
    '..12.1.10.12.1..',
    '...1.1.1...1.1..',
    '...1.1.1...1.1..',
    '...1.121...1.1..',
    '...0.010...0.0..',
    '.....000........',
    '................',
  ],
];

// Act III: the vents of the Sump's lower strata, grilled into the floor.
const HEAT_VENT_STAMP: StampSpec = {
  halo: false,
  palette: { 1: '#1f1410', 2: '#5c3a26', 3: '#b45309', 4: '#fb923c', 5: '#fde68a' },
  grid: [
    '................',
    '...2222222222...',
    '..211111111112..',
    '..214343434312..',
    '..211111111112..',
    '..213434345312..',
    '..211111111112..',
    '..214343434312..',
    '..211111111112..',
    '...2222222222...',
  ],
};
const RUST_VENT_STAMP: StampSpec = {
  halo: false,
  palette: { 1: '#1c1310', 2: '#6b3a1f', 3: '#a5532b', 4: '#d97745', 5: '#fdba74' },
  grid: [
    '.....4....5.....',
    '...2222222222...',
    '..211111111112..',
    '..213131313112..',
    '..211111111112..',
    '..213134313112..',
    '..211111111112..',
    '..213131313112..',
    '..211111111112..',
    '...2222222222...',
  ],
};

const HARVEST_SPRITES: Record<'witchwood_tree' | 'glowcap_patch' | 'brine_crust' | 'flotsam' | 'heat_vent' | 'rust_vent', readonly StampSpec[]> = {
  heat_vent: [HEAT_VENT_STAMP, HEAT_VENT_STAMP],
  rust_vent: [RUST_VENT_STAMP, RUST_VENT_STAMP],
  // Act III: dry flood-wrack heaped against the Sump's collar (it burns).
  flotsam: [
    {
      halo: true,
      palette: { 1: '#5b4a33', 2: '#8a7352', 3: '#c2a878', 4: '#3b3128' },
      grid: [
        '................',
        '.......3........',
        '..3....32...3...',
        '...3..322..32...',
        '.2232.2212.21...',
        '.122213221122...',
        '41112211211112..',
        '4411411111114...',
        '.44444444444....',
        '................',
      ],
    },
    {
      halo: true,
      palette: { 1: '#5b4a33', 2: '#8a7352', 3: '#c2a878', 4: '#3b3128' },
      grid: [
        '................',
        '....3......3....',
        '....23....32....',
        '.3..223..322.3..',
        '.23.2112.212.2..',
        '.2211112211122..',
        '4111211112111...',
        '44114111111144..',
        '..444444444444..',
        '................',
      ],
    },
  ],
  witchwood_tree: [
    {
      halo: true,
      palette: { 1: '#5c3c24', 2: '#8a623c', 3: '#22c55e', 4: '#86efac', 5: '#14532d' },
      grid: [
        '.....343........',
        '...5334435......',
        '..5343533435....',
        '..5351215343....',
        '...5.1201535....',
        '....21012.5.....',
        '....12012.......',
        '.....1021.......',
        '.....1201.......',
        '.....1012.......',
        '....210112......',
        '...21012012.....',
        '..120.11.021....',
        '......12........',
      ],
    },
    {
      halo: true,
      palette: { 1: '#5c3c24', 2: '#8a623c', 3: '#22c55e', 4: '#86efac', 5: '#14532d' },
      grid: [
        '.......343......',
        '.....5344335....',
        '...5343353435...',
        '...3435121535...',
        '...5351021.5....',
        '....5.21012.....',
        '......21021.....',
        '.....12011......',
        '.....1021.......',
        '.....2101.......',
        '....211012......',
        '...21021012.....',
        '..120.11.021....',
        '.......12.......',
      ],
    },
  ],
  glowcap_patch: [
    {
      halo: true,
      palette: { 1: '#7e22ce', 2: '#c084fc', 3: '#f5d0fe', 4: '#67e8f9', 5: '#d8ccb8' },
      grid: [
        '....4.......4...',
        '......232.......',
        '....1233321.....',
        '...112222211....',
        '...044444440....',
        '..232.0550......',
        '.12221.55..232..',
        '.04440.55.12221.',
        '..050..55.04440.',
        '..55...55..050..',
        '..55..5555..55..',
        '................',
      ],
    },
    {
      halo: true,
      palette: { 1: '#7e22ce', 2: '#c084fc', 3: '#f5d0fe', 4: '#67e8f9', 5: '#d8ccb8' },
      grid: [
        '..4........4....',
        '........232.....',
        '......1233321...',
        '..232.1122211...',
        '.122210444440...',
        '.04440.0550.....',
        '..050...55..23..',
        '..55....55.1221.',
        '..55....55.0440.',
        '..55...555..55..',
        '.5555..555..55..',
        '................',
      ],
    },
  ],
  brine_crust: [
    {
      halo: true,
      palette: { 1: '#38bdf8', 2: '#94d9eb', 3: '#f0f9ff', 4: '#0e7490' },
      grid: [
        '.......3........',
        '......33........',
        '.....3231...3...',
        '..3..3221..33...',
        '.33..2211..231..',
        '.321.2114.2211..',
        '.2210214402114..',
        '42110114401144..',
        '4114114411444...',
        '.44444444444....',
        '................',
      ],
    },
    {
      halo: true,
      palette: { 1: '#38bdf8', 2: '#94d9eb', 3: '#f0f9ff', 4: '#0e7490' },
      grid: [
        '....3...........',
        '...33.......3...',
        '...321.....33...',
        '..3221..3..321..',
        '..2211.33..221..',
        '.4211403210214..',
        '.4114402110144..',
        '44144111441444..',
        '.444444444444...',
        '................',
      ],
    },
  ],
};

export const HARVEST_SPRITE_IDS = Object.keys(HARVEST_SPRITES) as Array<keyof typeof HARVEST_SPRITES>;

const CONTAINER_SPRITES: Record<'chest' | 'locker' | 'scav_pack' | 'urn' | 'shelf', { closed: StampSpec; opened: StampSpec }> = {
  chest: {
    closed: {
      halo: true,
      palette: { 1: '#78350f', 2: '#b45309', 3: '#94a3b8', 4: '#fde047' },
      grid: [
        '..333333333333..',
        '.32222333322223.',
        '.32222333322223.',
        '.30000344300003.',
        '.31111344311113.',
        '.31111333311113.',
        '.31111333311113.',
        '.32111333311123.',
        '.33333333333333.',
        '..00........00..',
      ],
    },
    opened: {
      halo: true,
      palette: { 1: '#52290e', 2: '#7a441a', 3: '#64748b', 4: '#94803b' },
      grid: [
        '..333333333333..',
        '.32222333322223.',
        '.30000000000003.',
        '.30000000000003.',
        '.33333344333333.',
        '.31111333311113.',
        '.31111333311113.',
        '.31111333311113.',
        '.33333333333333.',
        '..00........00..',
      ],
    },
  },
  locker: {
    closed: {
      halo: true,
      palette: { 1: '#334155', 2: '#64748b', 3: '#cbd5e1', 4: '#f59e0b' },
      grid: [
        '...3333333333...',
        '..322222222223..',
        '..320000000023..',
        '..322222222223..',
        '..320000000023..',
        '..322222222223..',
        '..311111111123..',
        '..311111111423..',
        '..311111111423..',
        '..311111111123..',
        '..311111111123..',
        '..322222222223..',
        '..30........03..',
      ],
    },
    opened: {
      halo: true,
      palette: { 1: '#263140', 2: '#475569', 3: '#94a3b8', 4: '#926214' },
      grid: [
        '...3333333333...',
        '..300000002223..',
        '..300000002023..',
        '..300000002223..',
        '..300000002023..',
        '..300000002223..',
        '..300000001123..',
        '..300000001423..',
        '..300000001123..',
        '..300000001123..',
        '..300000001123..',
        '..322222222223..',
        '..30........03..',
      ],
    },
  },
  scav_pack: {
    closed: {
      halo: true,
      palette: { 1: '#6b4c2a', 2: '#a67c46', 3: '#d6c39e', 4: '#eab308' },
      grid: [
        '....33333333....',
        '...3222222223...',
        '...0111111110...',
        '..222202202222..',
        '..221202202122..',
        '..211141141112..',
        '..211101101112..',
        '..212211112212..',
        '..212111111212..',
        '...1111111111...',
        '....00000000....',
      ],
    },
    opened: {
      halo: true,
      palette: { 1: '#4a351e', 2: '#735632', 3: '#94876e', 4: '#947824' },
      grid: [
        '................',
        '....22000022....',
        '...2000000002...',
        '..210000000012..',
        '..211222222112..',
        '..211141141112..',
        '..211111111112..',
        '...1111111111...',
        '....00000000....',
      ],
    },
  },
  urn: {
    closed: {
      halo: true,
      palette: { 1: '#9a3412', 2: '#d97706', 3: '#fed7aa', 4: '#ef4444' },
      grid: [
        '.....444444.....',
        '....23444422....',
        '.....022220.....',
        '....23222212....',
        '...2322111112...',
        '...2211111112...',
        '...2211221112...',
        '...1211111111...',
        '....11111111....',
        '.....111111.....',
        '....22222222....',
      ],
    },
    opened: {
      halo: true,
      palette: { 1: '#6e2810', 2: '#945314', 3: '#b89474', 4: '#7f1d1d' },
      grid: [
        '.....000000.....',
        '....20000022....',
        '.....010010.....',
        '....22111112....',
        '...2211111112...',
        '...1211111111...',
        '...1111111111...',
        '....11111111....',
        '.....111111.....',
        '....22222222....',
      ],
    },
  },
  shelf: {
    closed: {
      halo: true,
      palette: { 1: '#694322', 2: '#9e6b3b', 3: '#38bdf8', 4: '#facc15', 5: '#a3e635' },
      grid: [
        '.22222222222222.',
        '.20330444055002.',
        '.20330444055002.',
        '.22222222222222.',
        '.20440033004402.',
        '.20440033004402.',
        '.22222222222222.',
        '.20550004403302.',
        '.20550004403302.',
        '.11111111111111.',
        '.10..........01.',
      ],
    },
    opened: {
      halo: true,
      palette: { 1: '#4d3119', 2: '#75502c', 3: '#26617a', 4: '#856e18', 5: '#4f6e20' },
      grid: [
        '.22222222222222.',
        '.20000000000002.',
        '.20000000000002.',
        '.22222222222222.',
        '.20000000000002.',
        '.20000000000002.',
        '.22222222222222.',
        '.20000000000002.',
        '.20000000000002.',
        '.11111111111111.',
        '.10..........01.',
      ],
    },
  },
};

export const CONTAINER_SPRITE_IDS = Object.keys(CONTAINER_SPRITES) as Array<keyof typeof CONTAINER_SPRITES>;

const FURNITURE_SPRITES: Record<
  | 'bed'
  | 'table'
  | 'hearth'
  | 'workbench'
  | 'stall'
  | 'torch'
  | 'standing_stone'
  | 'conduit'
  | 'bio_plug'
  | 'lease_stone'
  | 'pressure_gate'
  | 'manifold_governor'
  | 'verdict_console',
  StampSpec
> = {
  // Act III: the Governor that heats the vents, and the console on the sanctum's rim.
  manifold_governor: {
    halo: true,
    palette: { 1: '#334155', 2: '#64748b', 3: '#cbd5e1', 4: '#fb923c', 5: '#fde68a', 6: '#0f172a' },
    grid: [
      '....33....33....',
      '....22....22....',
      '..222222222222..',
      '.23333333333332.',
      '.23664366436632.',
      '.23645366453632.',
      '.23664366436632.',
      '.23333333333332.',
      '.22222222222222.',
      '.21212121212121.',
      '.22222222222222.',
      '..66........66..',
    ],
  },
  verdict_console: {
    halo: true,
    palette: { 1: '#164e63', 2: '#0e7490', 3: '#67e8f9', 4: '#cffafe', 5: '#94a3b8', 6: '#334155' },
    grid: [
      '..555555555555..',
      '..511111111115..',
      '..513343343315..',
      '..514434434415..',
      '..513343343315..',
      '..511111111115..',
      '..555555555555..',
      '......6556......',
      '......6556......',
      '.....665566.....',
      '....66666666....',
    ],
  },
  // Act III: the Deep Sump's three seals.
  bio_plug: {
    halo: true,
    palette: { 1: '#3f2a4a', 2: '#7c4f8a', 3: '#c084fc', 4: '#e9d5ff', 5: '#86efac' },
    grid: [
      '....5.....5.....',
      '...525...525....',
      '..22122222122...',
      '.2113312213312..',
      '.2134431134312..',
      '.2133312213312..',
      '.2211122221122..',
      '.2133122213312..',
      '.2134312134431..',
      '.2133312213312..',
      '..22111211122...',
      '...222222222....',
    ],
  },
  lease_stone: {
    halo: true,
    palette: { 1: '#3f4648', 2: '#6b7577', 3: '#a3adaf', 4: '#fde047', 5: '#1f2526' },
    grid: [
      '....22222222....',
      '...2333333332...',
      '...2355335532...',
      '...2344335532...',
      '...2344335532...',
      '...2355335532...',
      '...2333333332...',
      '...2333333332...',
      '..222222222222..',
      '..211111111112..',
      '..255555555552..',
    ],
  },
  pressure_gate: {
    halo: true,
    palette: { 1: '#334155', 2: '#64748b', 3: '#cbd5e1', 4: '#f1f5f9', 5: '#0f172a' },
    grid: [
      '2222222222222222',
      '2333333333333332',
      '2311111111111132',
      '2312222442222132',
      '2312224554222132',
      '2312245335422132',
      '2312245335422132',
      '2312224554222132',
      '2312222442222132',
      '2311111111111132',
      '2333333333333332',
      '2222222222222222',
    ],
  },
  conduit: {
    halo: true,
    palette: { 1: '#334155', 2: '#94a3b8', 3: '#e2e8f0', 4: '#fde047', 5: '#f59e0b' },
    grid: [
      '....22222222....',
      '...2133333312...',
      '...2134444312...',
      '...2145555412...',
      '...2134444312...',
      '...2133333312...',
      '...2134444312...',
      '...2145555412...',
      '...2134444312...',
      '...2133333312...',
      '..221111111122..',
      '..222222222222..',
    ],
  },
  bed: {
    halo: true,
    palette: { 1: '#6e421e', 2: '#a16735', 3: '#e7e2d3', 4: '#1d6b78', 5: '#2d9cb0' },
    grid: [
      '..222222222222..',
      '..211111111112..',
      '..203333333302..',
      '..203333333302..',
      '..205555555502..',
      '..204455554402..',
      '..204444444402..',
      '..204444444402..',
      '..204444444402..',
      '..204444444402..',
      '..211111111112..',
      '..20........02..',
    ],
  },
  table: {
    halo: true,
    palette: { 1: '#5e3819', 2: '#9c6332', 3: '#c78c52', 4: '#cbd5e1' },
    grid: [
      '.33333333333333.',
      '.32222222442222.',
      '.32222222442222.',
      '.22222222222222.',
      '.11111111111111.',
      '..10........01..',
      '..10........01..',
      '..10........01..',
      '..10........01..',
    ],
  },
  hearth: {
    halo: true,
    palette: { 1: '#475569', 2: '#94a3b8', 3: '#ef4444', 4: '#f97316', 5: '#fde047' },
    grid: [
      '....22222222....',
      '..221110011122..',
      '.21100455400112.',
      '.21034555543012.',
      '.21033455433012.',
      '.21003344330012.',
      '.11100333300111.',
      '..111100001111..',
      '....11111111....',
    ],
  },
  workbench: {
    halo: true,
    palette: { 1: '#5c371a', 2: '#966134', 3: '#cbd5e1', 4: '#38bdf8' },
    grid: [
      '..33......4444..',
      '.33222222244442.',
      '.22222222222222.',
      '.22333222222222.',
      '.11111111111111.',
      '..10..1111..01..',
      '..10..1111..01..',
      '..10........01..',
      '..10........01..',
    ],
  },
  stall: {
    halo: true,
    palette: { 1: '#7c2d12', 2: '#ea580c', 3: '#fef3c7', 4: '#92400e', 5: '#38bdf8' },
    grid: [
      '2233223322332233',
      '2233223322332233',
      '1122112211221122',
      '.40..........04.',
      '.40.55.33.22.04.',
      '.40.55.33.22.04.',
      '.44444444444444.',
      '.41111111111114.',
      '.41111111111114.',
      '.40..........04.',
    ],
  },
  torch: {
    halo: true,
    palette: { 1: '#475569', 2: '#94a3b8', 3: '#ef4444', 4: '#f97316', 5: '#fde047' },
    grid: [
      '.......5........',
      '......454.......',
      '.....34543......',
      '.....34443......',
      '....2211122.....',
      '.....21112......',
      '......121.......',
      '......121.......',
      '......111.......',
      '......111.......',
      '.....21112......',
      '....1111111.....',
    ],
  },
  standing_stone: {
    halo: true,
    palette: { 1: '#475569', 2: '#94a3b8', 3: '#e2e8f0', 4: '#5eead4' },
    grid: [
      '......333.......',
      '.....32221......',
      '....3221111.....',
      '....3244411.....',
      '....2214111.....',
      '....2211111.....',
      '....2244411.....',
      '....2114111.....',
      '....2114111.....',
      '...211111111....',
      '...111111111....',
      '..11111111111...',
    ],
  },
};

export const FURNITURE_SPRITE_IDS = Object.keys(FURNITURE_SPRITES) as Array<keyof typeof FURNITURE_SPRITES>;

const LANDMARK_SPRITES: Record<'shrine' | 'shrine_done' | 'nook' | 'pylon' | 'old_cistern' | 'stairs_down' | 'stairs_up', StampSpec> = {
  shrine: {
    halo: true,
    palette: { 1: '#6b21a8', 2: '#c084fc', 3: '#fde047', 4: '#fef9c3' },
    grid: [
      '.......4........',
      '......343.......',
      '.....32423......',
      '......242.......',
      '.....21312......',
      '.....21312......',
      '.....21112......',
      '....2213122.....',
      '...211111112....',
      '..33333333333...',
      '.1111111111111..',
    ],
  },
  shrine_done: {
    halo: true,
    palette: { 1: '#155e75', 2: '#2dd4bf', 3: '#5eead4', 4: '#ccfbf1' },
    grid: [
      '.......4........',
      '......343.......',
      '.....32423......',
      '......242.......',
      '.....21312......',
      '.....21312......',
      '.....21112......',
      '....2213122.....',
      '...211111112....',
      '..22222222222...',
      '.1111111111111..',
    ],
  },
  nook: {
    halo: true,
    palette: { 1: '#334155', 2: '#94a3b8', 3: '#e2e8f0', 4: '#22d3ee', 5: '#e0f2fe' },
    grid: [
      '...3333333333...',
      '..322244442223..',
      '.32004555540023.',
      '.32040055004023.',
      '.32040044004023.',
      '.32040444404023.',
      '.32040044004023.',
      '.32004444440023.',
      '.31000044000013.',
      '.31111111111113.',
      '..322222222223..',
    ],
  },
  pylon: {
    halo: true,
    palette: { 1: '#854d0e', 2: '#eab308', 3: '#fde047', 4: '#fefce8' },
    grid: [
      '.......4........',
      '......343.......',
      '.....34443......',
      '.....23432......',
      '....2234322.....',
      '....2134312.....',
      '...211232112....',
      '...211232112....',
      '..21112221112...',
      '..33333333333...',
      '.1111111111111..',
    ],
  },
  old_cistern: {
    halo: true,
    palette: { 1: '#475569', 2: '#94a3b8', 3: '#cbd5e1', 4: '#083344', 5: '#22d3ee' },
    grid: [
      '....33333333....',
      '..332222222233..',
      '.32204444440223.',
      '.32044344344023.',
      '.22044333344022.',
      '.21044344344012.',
      '.21045333354012.',
      '.21045355354012.',
      '.11105555550111.',
      '..111222222111..',
      '....11111111....',
    ],
  },
  stairs_down: {
    halo: true,
    palette: { 1: '#0e3a4a', 2: '#155e75', 3: '#22d3ee', 4: '#a5f3fc' },
    grid: [
      '.44444444444444.',
      '.40000044000004.',
      '.40333344333304.',
      '.40222444422204.',
      '.40000044000004.',
      '.40002222222204.',
      '.40000033333304.',
      '.40000022222204.',
      '.40000000333304.',
      '.40000000111104.',
      '.33333333333333.',
    ],
  },
  stairs_up: {
    halo: true,
    palette: { 1: '#5c3208', 2: '#a16207', 3: '#facc15', 4: '#fef9c3' },
    grid: [
      '.444........444.',
      '.400...44...004.',
      '.400..4444..004.',
      '.400.440044.004.',
      '.40000033333304.',
      '.40003333333304.',
      '.40002222222204.',
      '.40333333333304.',
      '.40222222222204.',
      '.40111111111104.',
      '.33333333333333.',
    ],
  },
};

/** Quirk batch 5: a cloud of steam, pale and thick enough to hide what lies behind it. */
const MIST_PALETTE = { 1: '#7c2d12', 2: '#c2410c', 3: '#ea580c', 4: '#fdba74' };
// Defined after STEAM_STAMPS below (hoisted through the getter).
let mistStamps: StampSpec[] | null = null;
const MIST_STAMPS_PROXY = (): StampSpec[] => (mistStamps ??= STEAM_STAMPS.map((st) => ({ ...st, palette: MIST_PALETTE })));

const STEAM_STAMPS: StampSpec[] = [
  {
    halo: false,
    palette: { 1: '#64748b', 2: '#94a3b8', 3: '#cbd5e1', 4: '#f1f5f9' },
    grid: [
      '.....1221.......',
      '...12333221.....',
      '..1234443321....',
      '.123344443321...',
      '.1233344433221..',
      '..12233333321...',
      '...1223332221...',
      '....12222211....',
      '.....111111.....',
    ],
  },
  {
    halo: false,
    palette: { 1: '#64748b', 2: '#94a3b8', 3: '#cbd5e1', 4: '#f1f5f9' },
    grid: [
      '.......1221.....',
      '.....1233321....',
      '...12334443321..',
      '..123444443321..',
      '..12333444332...',
      '.1223333333221..',
      '..122233322211..',
      '...1122222111...',
      '.....11111......',
    ],
  },
];

const FIRE_STAMP: StampSpec = {
  halo: false,
  palette: { 1: '#dc2626', 2: '#f97316', 3: '#fde047', 4: '#fef9c3' },
  grid: [
    '.......3........',
    '......23........',
    '....2.232.......',
    '...1223432..2...',
    '...1234432.12...',
    '..12234432212...',
    '..12334433221...',
    '..11233332211...',
    '...112222211....',
    '....1111111.....',
  ],
};

// Ground Item 1:1 Pixel Art (centered in 22x26 with dark halo)
export const GROUND_ITEM_SPRITES: Record<string, readonly string[]> = {
  weapon: [
    '...........33.',
    '..........323.',
    '.........32.3.',
    '........32.2..',
    '.......32.2...',
    '......32.2....',
    '..4..32.2.....',
    '...432.2......',
    '....422.......',
    '...2.44.......',
    '..22..4.......',
    '.43...........',
  ],
  ranged: [
    '..............',
    '.........4....',
    '...3333333333.',
    '..22220022243.',
    '.222.22222....',
    '.22....2.2....',
    '.22....22.....',
    '.2............',
  ],
  armor: [
    '..322....223..',
    '.32222..22223.',
    '.22.233332.22.',
    '..2.22..22.2..',
    '...22.44.22...',
    '...22.00.22...',
    '...22222222...',
    '...22.22.22...',
    '...322..223...',
    '....222222....',
  ],
  consumable: [
    '....4444....',
    '.....33.....',
    '.....22.....',
    '....3..2....',
    '...3.00.2...',
    '...322222...',
    '..32322222..',
    '..32222222..',
    '..22222222..',
    '...222222...',
    '....3333....',
  ],
  waterskin: [
    '....33333.....',
    '...3.....3.44.',
    '..3.....224...',
    '..3...2222....',
    '..3..23..22...',
    '..3.23.22.22..',
    '...22..22..2..',
    '...222....22..',
    '....2222222...',
    '.....22222....',
  ],
  grenade: [
    '....33334...',
    '...3..3.44..',
    '...3.222....',
    '...322222...',
    '...023.22...',
    '....24442...',
    '....22022...',
    '....22222...',
    '....24442...',
    '.....222....',
  ],
  relic: [
    '......44......',
    '.....4..4.....',
    '....333333....',
    '..332....233..',
    '.432..44..234.',
    '.42..4334..24.',
    '.432..44..234.',
    '..332....233..',
    '....333333....',
    '.....2..2.....',
    '....444444....',
  ],
  unidentified: [
    '..4.........',
    '...333333...',
    '..322..223..',
    '..22....23..',
    '.......23...',
    '......23....',
    '.....23.....',
    '.....22.....',
    '............',
    '.....44.....',
    '.....44.....',
  ],
  ammo: [
    '..3...3...3.',
    '.33..33..33.',
    '.44..44..44.',
    '.23..23..23.',
    '.22..22..22.',
    '.22..22..22.',
    '.22..22..22.',
    '.44..44..44.',
    '............',
  ],
  ingredient: [
    '.........33...',
    '...33...3223..',
    '..3223..223...',
    '...222.22.....',
    '.....222..33..',
    '.....22..3223.',
    '....4444.22...',
    '....22222.....',
    '...2.22.......',
    '..2..2........',
  ],
  recoiler: [
    '........4...',
    '.......3....',
    '.......3....',
    '..33333333..',
    '.3220000223.',
    '.32.4..4.23.',
    '.3220000223.',
    '.3224224223.',
    '.3222222223.',
    '..33333333..',
  ],
  implant: [
    '...4......4...',
    '....333333....',
    '.4.322..223.4.',
    '..32.4334.23..',
    '..32.3443.23..',
    '..32.4334.23..',
    '.4.322..223.4.',
    '....333333....',
    '...4......4...',
  ],
  limb: [
    '..33..........',
    '.3233.........',
    '..3222........',
    '....2.22......',
    '.....2.22.....',
    '......2.22....',
    '.......2223...',
    '........3323..',
    '.........33...',
  ],
};

// ---------------------------------------------------------------------------
// Pixel-exact drawing helpers on 22x26 offscreen canvas
// ---------------------------------------------------------------------------
type Ctx = CanvasRenderingContext2D;

function c(hex: string, vis: boolean): string {
  return vis ? hex : dimHexForFog(hex);
}

function pxRect(ctx: Ctx, color: string, x: number, y: number, w: number, h: number): void {
  if (w <= 0 || h <= 0) return;
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function drawStamp(ctx: Ctx, stamp: StampSpec, vis: boolean): void {
  const rows = stamp.grid;
  const h = rows.length;
  const w = rows[0]?.length ?? 0;
  const ox = Math.floor((LOCAL_TILE_W - w) / 2);
  const oy = Math.floor((LOCAL_TILE_H - h) / 2) + (stamp.offsetY ?? 0);

  const isOpaque = (r: number, col: number) =>
    r >= 0 && r < h && col >= 0 && col < w && rows[r][col] !== '.';

  if (stamp.halo) {
    ctx.fillStyle = LOCAL_HALO_COLOR;
    for (let r = -1; r <= h; r++) {
      for (let col = -1; col <= w; col++) {
        if (isOpaque(r, col)) continue;
        if (
          isOpaque(r - 1, col) ||
          isOpaque(r + 1, col) ||
          isOpaque(r, col - 1) ||
          isOpaque(r, col + 1)
        ) {
          const dx = ox + col;
          const dy = oy + r;
          if (dx >= 0 && dx < LOCAL_TILE_W && dy >= 0 && dy < LOCAL_TILE_H) {
            ctx.fillRect(dx, dy, 1, 1);
          }
        }
      }
    }
  }

  for (let r = 0; r < h; r++) {
    const line = rows[r];
    for (let col = 0; col < w; col++) {
      const ch = line[col];
      if (ch === '.') continue;
      const dx = ox + col;
      const dy = oy + r;
      if (dx < 0 || dx >= LOCAL_TILE_W || dy < 0 || dy >= LOCAL_TILE_H) continue;
      const rawColor = ch === '0' ? LOCAL_INK_COLOR : (stamp.palette[ch] ?? '#ffffff');
      ctx.fillStyle = ch === '0' ? LOCAL_INK_COLOR : c(rawColor, vis);
      ctx.fillRect(dx, dy, 1, 1);
    }
  }
}

// ---------------------------------------------------------------------------
// Base Ground & Deterministic Micro-Variation (Sparse Dark Negative Space)
// ---------------------------------------------------------------------------
function drawGroundBase(
  ctx: Ctx,
  bp: LocalBiomeArtPalette,
  variant: number,
  vis: boolean
): void {
  pxRect(ctx, c(bp.ground, vis), 0, 0, LOCAL_TILE_W, LOCAL_TILE_H);

  // ~35% of tiles stay pure dark negative space so the playfield breathes
  const bucket = variant & 15;
  if (bucket < 5) return;

  const sA = c(bp.speckA, vis);
  const sB = c(bp.speckB, vis);
  const sub = variant & 3;

  switch (bp.floorMotif) {
    case 'sand': {
      if (sub === 0) {
        pxRect(ctx, sA, 4, 12, 6, 1);
        pxRect(ctx, sB, 9, 11, 3, 1);
      } else if (sub === 1) {
        pxRect(ctx, sA, 11, 17, 5, 1);
        pxRect(ctx, sB, 6, 8, 1, 1);
      } else if (sub === 2) {
        pxRect(ctx, sA, 5, 19, 4, 1);
        pxRect(ctx, sA, 14, 7, 3, 1);
      } else {
        pxRect(ctx, sB, 10, 13, 2, 1);
        pxRect(ctx, sA, 12, 14, 3, 1);
      }
      break;
    }
    case 'canyon': {
      if (sub === 0) {
        pxRect(ctx, sA, 5, 9, 4, 1);
        pxRect(ctx, sA, 8, 10, 1, 3);
        pxRect(ctx, sB, 9, 13, 3, 1);
      } else if (sub === 1) {
        pxRect(ctx, sA, 13, 6, 1, 4);
        pxRect(ctx, sB, 11, 10, 3, 1);
      } else if (sub === 2) {
        pxRect(ctx, sA, 6, 18, 5, 1);
        pxRect(ctx, sB, 15, 14, 2, 1);
      } else {
        pxRect(ctx, sA, 9, 11, 2, 1);
        pxRect(ctx, sB, 10, 12, 1, 2);
      }
      break;
    }
    case 'glass': {
      if (sub === 0) {
        pxRect(ctx, sA, 6, 11, 2, 1);
        pxRect(ctx, sB, 7, 10, 1, 1);
      } else if (sub === 1) {
        pxRect(ctx, sA, 14, 16, 3, 1);
        pxRect(ctx, sB, 15, 15, 1, 1);
      } else if (sub === 2) {
        pxRect(ctx, sB, 9, 8, 1, 1);
        pxRect(ctx, sA, 8, 9, 2, 1);
        pxRect(ctx, sA, 13, 20, 2, 1);
      } else {
        pxRect(ctx, sA, 5, 17, 1, 2);
        pxRect(ctx, sB, 6, 17, 1, 1);
      }
      break;
    }
    case 'reef': {
      if (sub === 0) {
        pxRect(ctx, sA, 7, 11, 3, 1);
        pxRect(ctx, sA, 7, 14, 3, 1);
        pxRect(ctx, sB, 6, 12, 1, 2);
        pxRect(ctx, sB, 10, 12, 1, 2);
      } else if (sub === 1) {
        pxRect(ctx, sB, 13, 9, 2, 1);
        pxRect(ctx, sA, 5, 18, 2, 1);
      } else {
        pxRect(ctx, sA, 10, 15, 4, 1);
        pxRect(ctx, sB, 11, 14, 1, 1);
      }
      break;
    }
    case 'jungle':
    case 'grove': {
      if (sub === 0) {
        pxRect(ctx, sA, 6, 13, 1, 2);
        pxRect(ctx, sB, 8, 12, 1, 3);
        pxRect(ctx, sA, 10, 14, 1, 1);
      } else if (sub === 1) {
        pxRect(ctx, sA, 13, 9, 3, 1);
        pxRect(ctx, sB, 14, 8, 1, 1);
      } else if (sub === 2) {
        pxRect(ctx, sA, 5, 19, 2, 1);
        pxRect(ctx, sB, 15, 16, 1, 2);
      } else {
        pxRect(ctx, sA, 10, 10, 2, 1);
        pxRect(ctx, sA, 11, 11, 2, 1);
      }
      break;
    }
    case 'marsh': {
      if (sub === 0) {
        pxRect(ctx, sB, 7, 10, 1, 1);
        pxRect(ctx, sA, 8, 11, 3, 1);
        pxRect(ctx, sB, 14, 17, 1, 1);
      } else if (sub === 1) {
        pxRect(ctx, sA, 5, 15, 2, 1);
        pxRect(ctx, sB, 12, 8, 1, 1);
      } else {
        pxRect(ctx, sA, 10, 14, 1, 2);
        pxRect(ctx, sA, 11, 16, 2, 1);
      }
      break;
    }
    case 'kiln': {
      if (sub === 0) {
        pxRect(ctx, sA, 6, 12, 3, 1);
        pxRect(ctx, sB, 7, 11, 2, 1);
      } else if (sub === 1) {
        pxRect(ctx, sA, 13, 17, 2, 2);
        pxRect(ctx, sB, 13, 17, 1, 1);
      } else {
        pxRect(ctx, sA, 9, 8, 2, 1);
        pxRect(ctx, sB, 15, 13, 1, 1);
      }
      break;
    }
    case 'mountain':
    case 'river': {
      if (sub === 0) {
        pxRect(ctx, sA, 6, 14, 3, 2);
        pxRect(ctx, sB, 7, 14, 1, 1);
      } else if (sub === 1) {
        pxRect(ctx, sA, 14, 10, 2, 1);
        pxRect(ctx, sB, 8, 19, 2, 1);
      } else {
        pxRect(ctx, sA, 10, 12, 3, 1);
      }
      break;
    }
    case 'town': {
      if (sub === 0) {
        pxRect(ctx, sA, 7, 13, 2, 1);
        pxRect(ctx, sB, 14, 18, 1, 1);
      } else if (sub === 1) {
        pxRect(ctx, sA, 13, 9, 2, 1);
      } else {
        pxRect(ctx, sA, 5, 18, 1, 1);
        pxRect(ctx, sA, 11, 14, 2, 1);
      }
      break;
    }
    case 'strata': {
      if (sub === 0) {
        pxRect(ctx, sA, 3, 5, 4, 1);
        pxRect(ctx, sA, 3, 5, 1, 3);
      } else if (sub === 1) {
        pxRect(ctx, sA, 14, 18, 4, 1);
        pxRect(ctx, sB, 17, 16, 1, 2);
      } else if (sub === 2) {
        pxRect(ctx, sA, 9, 12, 2, 1);
        pxRect(ctx, sB, 10, 12, 1, 1);
      } else {
        pxRect(ctx, sA, 6, 20, 3, 1);
      }
      break;
    }
  }
}

function drawPathTile(ctx: Ctx, bp: LocalBiomeArtPalette, variant: number, vis: boolean): void {
  pxRect(ctx, c(bp.ground, vis), 0, 0, LOCAL_TILE_W, LOCAL_TILE_H);
  const stone = c('#241e16', vis);
  const edge = c('#3d3325', vis);
  const speck = c('#574934', vis);
  const v = variant & 3;
  if (v === 0) {
    pxRect(ctx, stone, 3, 4, 7, 5);
    pxRect(ctx, edge, 3, 4, 7, 1);
    pxRect(ctx, stone, 12, 11, 7, 6);
    pxRect(ctx, edge, 12, 11, 7, 1);
    pxRect(ctx, stone, 4, 18, 6, 4);
    pxRect(ctx, speck, 5, 18, 2, 1);
  } else if (v === 1) {
    pxRect(ctx, stone, 11, 3, 7, 5);
    pxRect(ctx, edge, 11, 3, 7, 1);
    pxRect(ctx, stone, 3, 10, 6, 6);
    pxRect(ctx, edge, 3, 10, 6, 1);
    pxRect(ctx, stone, 11, 19, 7, 4);
    pxRect(ctx, speck, 12, 19, 3, 1);
  } else if (v === 2) {
    pxRect(ctx, stone, 4, 6, 6, 5);
    pxRect(ctx, edge, 4, 6, 6, 1);
    pxRect(ctx, stone, 12, 5, 6, 4);
    pxRect(ctx, stone, 7, 14, 8, 5);
    pxRect(ctx, edge, 7, 14, 8, 1);
    pxRect(ctx, speck, 8, 14, 2, 1);
  } else {
    pxRect(ctx, stone, 6, 3, 8, 5);
    pxRect(ctx, edge, 6, 3, 8, 1);
    pxRect(ctx, stone, 3, 12, 6, 5);
    pxRect(ctx, stone, 12, 14, 7, 6);
    pxRect(ctx, edge, 12, 14, 7, 1);
    pxRect(ctx, speck, 13, 14, 2, 1);
  }
}

function drawHutFloorTile(ctx: Ctx, variant: number, vis: boolean): void {
  pxRect(ctx, c('#0b0806', vis), 0, 0, LOCAL_TILE_W, LOCAL_TILE_H);
  const seam = c('#1c140d', vis);
  const grain = c('#291e14', vis);
  const nail = c('#3b2c1d', vis);
  for (const py of [5, 11, 17, 23]) {
    pxRect(ctx, seam, 0, py, LOCAL_TILE_W, 1);
  }
  const j1 = 4 + ((variant * 5) % 13);
  const j2 = 3 + ((variant * 9 + 7) % 14);
  pxRect(ctx, seam, j1, 0, 1, 5);
  pxRect(ctx, seam, j2, 12, 1, 5);
  pxRect(ctx, nail, j1 + 2, 2, 1, 1);
  pxRect(ctx, nail, j2 + 2, 14, 1, 1);
  if ((variant & 1) === 0) {
    pxRect(ctx, grain, 3, 8, 6, 1);
    pxRect(ctx, grain, 12, 20, 5, 1);
  } else {
    pxRect(ctx, grain, 11, 8, 7, 1);
    pxRect(ctx, grain, 4, 20, 6, 1);
  }
}

function drawFurrowTile(ctx: Ctx, variant: number, vis: boolean): void {
  pxRect(ctx, c('#0a0806', vis), 0, 0, LOCAL_TILE_W, LOCAL_TILE_H);
  const ridge = c('#261b10', vis);
  const hi = c('#3d2c1b', vis);
  for (const py of [4, 10, 16, 22]) {
    pxRect(ctx, ridge, 2, py, LOCAL_TILE_W - 4, 2);
    pxRect(ctx, hi, 3 + ((variant + py) & 3), py, 6, 1);
  }
}

function drawCropTile(ctx: Ctx, variant: number, vis: boolean): void {
  drawFurrowTile(ctx, variant, vis);
  const leafColors = ['#65a30d', '#ca8a04', '#22c55e', '#a3e635'];
  const midColors = ['#3f6212', '#854d0e', '#15803d', '#4d7c0f'];
  const hiColors = ['#bef264', '#fde047', '#86efac', '#ecfccb'];
  const idx = variant & 3;
  const grid = CROP_VARIANTS[(variant >>> 2) & 3];
  drawStamp(
    ctx,
    {
      grid,
      halo: true,
      offsetY: -1,
      palette: {
        1: midColors[idx],
        2: leafColors[idx],
        3: hiColors[idx],
        4: '#fde047',
      },
    },
    vis
  );
}

// ---------------------------------------------------------------------------
// 4-Bit Autotiled Liquids (Connected Pools + Cistern Masonry Borders)
// ---------------------------------------------------------------------------
function drawLiquidTile(
  ctx: Ctx,
  bp: LocalBiomeArtPalette,
  kind: LiquidKind,
  mask: number,
  diag: number,
  civicWater: boolean,
  variant: number,
  vis: boolean
): void {
  const lp = LIQUID_ART_PALETTES[kind];
  const deep = c(lp.deep, vis);
  const mid = c(lp.mid, vis);
  const rim = c(lp.rim, vis);
  const glint = c(lp.glint, vis);

  pxRect(ctx, c(bp.ground, vis), 0, 0, LOCAL_TILE_W, LOCAL_TILE_H);

  if (mask === 0 && !civicWater) {
    // Organic rounded spill with hash-varied outline & stray droplets (corners stay clear).
    const v = variant & 3;
    const spans: ReadonlyArray<readonly [number, number]> =
      v === 0
        ? [[7, 15], [5, 17], [4, 18], [3, 19], [3, 19], [3, 19], [3, 19], [4, 19], [4, 18], [5, 18], [5, 17], [6, 16], [8, 14]]
        : v === 1
          ? [[8, 15], [6, 17], [4, 18], [4, 19], [3, 19], [3, 19], [3, 18], [3, 18], [4, 18], [5, 17], [6, 16], [7, 15], [9, 13]]
          : v === 2
            ? [[6, 14], [5, 16], [4, 18], [3, 18], [3, 19], [3, 19], [4, 19], [4, 19], [4, 18], [5, 17], [6, 17], [7, 15], [8, 14]]
            : [[7, 15], [5, 16], [4, 18], [4, 19], [3, 19], [3, 19], [3, 19], [4, 18], [4, 18], [5, 17], [6, 16], [7, 15], [8, 14]];
    const topY = 6;
    for (let i = 0; i < spans.length; i++) {
      const [sx, ex] = spans[i];
      const y = topY + i;
      pxRect(ctx, rim, sx, y, ex - sx, 1);
      if (i > 0 && i < spans.length - 1 && ex - sx > 2) {
        pxRect(ctx, deep, sx + 1, y, ex - sx - 2, 1);
      }
      if (i > 1 && i < spans.length - 2 && ex - sx > 4) {
        pxRect(ctx, mid, sx + 2, y, ex - sx - 4, 1);
      }
    }
    // Subtle interior ripple & highlight pip
    pxRect(ctx, deep, 7 + (v & 1), 11 + (v >> 1), 5, 1);
    pxRect(ctx, glint, 8 + (v & 1), 10 + (v >> 1), 2, 1);
    // 1-2 stray droplet pixels outside the main puddle (never on tile corners)
    if (v === 0) { pxRect(ctx, rim, 17, 6, 1, 1); pxRect(ctx, mid, 4, 20, 2, 1); }
    else if (v === 1) { pxRect(ctx, rim, 4, 6, 1, 1); pxRect(ctx, mid, 16, 19, 2, 1); }
    else if (v === 2) { pxRect(ctx, rim, 17, 19, 1, 1); pxRect(ctx, mid, 5, 5, 1, 1); }
    else { pxRect(ctx, rim, 16, 5, 2, 1); pxRect(ctx, mid, 4, 19, 1, 1); }
    if (kind === 'brackish_water') drawBrackishScum(ctx, glint, rim, v, 6, 9, 16, 16);
    return;
  }

  const mN = (mask & DIR_N) !== 0;
  const mE = (mask & DIR_E) !== 0;
  const mS = (mask & DIR_S) !== 0;
  const mW = (mask & DIR_W) !== 0;

  const pad = civicWater ? 3 : 2;
  const x0 = mW ? 0 : pad;
  const y0 = mN ? 0 : pad;
  const x1 = mE ? LOCAL_TILE_W : LOCAL_TILE_W - pad;
  const y1 = mS ? LOCAL_TILE_H : LOCAL_TILE_H - pad;

  if (civicWater) {
    const curbOuter = c('#2b3338', vis);
    const curbTop = c('#76858f', vis);
    const curbSide = c('#4c5961', vis);
    if (!mN) {
      pxRect(ctx, curbOuter, Math.max(0, x0 - 2), 0, x1 - x0 + (mW ? 0 : 2) + (mE ? 0 : 2), 3);
      pxRect(ctx, curbTop, Math.max(0, x0 - 1), 1, x1 - x0 + (mW ? 0 : 1) + (mE ? 0 : 1), 1);
    }
    if (!mS) {
      pxRect(ctx, curbOuter, Math.max(0, x0 - 2), LOCAL_TILE_H - 3, x1 - x0 + (mW ? 0 : 2) + (mE ? 0 : 2), 3);
      pxRect(ctx, curbSide, Math.max(0, x0 - 1), LOCAL_TILE_H - 2, x1 - x0 + (mW ? 0 : 1) + (mE ? 0 : 1), 1);
    }
    if (!mW) {
      pxRect(ctx, curbOuter, 0, Math.max(0, y0 - 2), 3, y1 - y0 + (mN ? 0 : 2) + (mS ? 0 : 2));
      pxRect(ctx, curbTop, 1, Math.max(0, y0 - 1), 1, y1 - y0 + (mN ? 0 : 1) + (mS ? 0 : 1));
    }
    if (!mE) {
      pxRect(ctx, curbOuter, LOCAL_TILE_W - 3, Math.max(0, y0 - 2), 3, y1 - y0 + (mN ? 0 : 2) + (mS ? 0 : 2));
      pxRect(ctx, curbSide, LOCAL_TILE_W - 2, Math.max(0, y0 - 1), 1, y1 - y0 + (mN ? 0 : 1) + (mS ? 0 : 1));
    }
  }

  pxRect(ctx, deep, x0, y0, x1 - x0, y1 - y0);

  const ix0 = mW ? 0 : x0 + 1;
  const iy0 = mN ? 0 : y0 + 1;
  const ix1 = mE ? LOCAL_TILE_W : x1 - 1;
  const iy1 = mS ? LOCAL_TILE_H : y1 - 1;
  pxRect(ctx, mid, ix0, iy0, ix1 - ix0, iy1 - iy0);

  if (!mN) pxRect(ctx, rim, x0 + (mW ? 0 : 1), y0, x1 - x0 - (mW ? 0 : 1) - (mE ? 0 : 1), 1);
  if (!mS) pxRect(ctx, rim, x0 + (mW ? 0 : 1), y1 - 1, x1 - x0 - (mW ? 0 : 1) - (mE ? 0 : 1), 1);
  if (!mW) pxRect(ctx, rim, x0, y0 + (mN ? 0 : 1), 1, y1 - y0 - (mN ? 0 : 1) - (mS ? 0 : 1));
  if (!mE) pxRect(ctx, rim, x1 - 1, y0 + (mN ? 0 : 1), 1, y1 - y0 - (mN ? 0 : 1) - (mS ? 0 : 1));

  const notchCol = civicWater ? c('#5d6c75', vis) : c(bp.ground, vis);
  const notchRim = rim;
  if (mN && mW && !(diag & DIAG_NW)) {
    pxRect(ctx, notchCol, 0, 0, pad, pad);
    pxRect(ctx, notchRim, pad, 0, 1, pad + 1);
    pxRect(ctx, notchRim, 0, pad, pad, 1);
  }
  if (mN && mE && !(diag & DIAG_NE)) {
    pxRect(ctx, notchCol, LOCAL_TILE_W - pad, 0, pad, pad);
    pxRect(ctx, notchRim, LOCAL_TILE_W - pad - 1, 0, 1, pad + 1);
    pxRect(ctx, notchRim, LOCAL_TILE_W - pad, pad, pad, 1);
  }
  if (mS && mW && !(diag & DIAG_SW)) {
    pxRect(ctx, notchCol, 0, LOCAL_TILE_H - pad, pad, pad);
    pxRect(ctx, notchRim, pad, LOCAL_TILE_H - pad - 1, 1, pad + 1);
    pxRect(ctx, notchRim, 0, LOCAL_TILE_H - pad - 1, pad, 1);
  }
  if (mS && mE && !(diag & DIAG_SE)) {
    pxRect(ctx, notchCol, LOCAL_TILE_W - pad, LOCAL_TILE_H - pad, pad, pad);
    pxRect(ctx, notchRim, LOCAL_TILE_W - pad - 1, LOCAL_TILE_H - pad - 1, 1, pad + 1);
    pxRect(ctx, notchRim, LOCAL_TILE_W - pad, LOCAL_TILE_H - pad - 1, pad, 1);
  }

  const v = variant & 7;
  const wy1 = 6 + (v % 4) * 2;
  const wx1 = 4 + ((v * 3) % 8);
  pxRect(ctx, deep, Math.max(ix0 + 1, wx1), Math.max(iy0 + 1, wy1), 5, 1);
  if ((v & 1) === 0) {
    pxRect(ctx, rim, Math.max(ix0 + 1, wx1 + 1), Math.max(iy0 + 1, wy1 - 1), 3, 1);
  }
  const wy2 = 16 + ((v >>> 1) % 3) * 2;
  const wx2 = 10 - (v % 5);
  if (wy2 < iy1 - 2) {
    pxRect(ctx, deep, Math.max(ix0 + 1, wx2), wy2, 4, 1);
    if (v === 0 || v === 3 || v === 6) {
      pxRect(ctx, glint, Math.max(ix0 + 1, wx2 + 1), wy2 - 1, 2, 1);
    }
  }
  if (kind === 'brackish_water') drawBrackishScum(ctx, glint, rim, v, ix0 + 2, iy0 + 2, ix1 - 3, iy1 - 3);
}

/** Salt scum and silt flecks floating on brackish water, so it never reads as a clean pool. */
function drawBrackishScum(
  ctx: Ctx,
  scum: string,
  silt: string,
  variant: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number
): void {
  if (x1 - x0 < 3 || y1 - y0 < 3) return;
  const w = x1 - x0;
  const h = y1 - y0;
  for (let i = 0; i < 3; i++) {
    const fx = x0 + ((variant * 5 + i * 7) % w);
    const fy = y0 + ((variant * 3 + i * 5) % h);
    pxRect(ctx, i === 0 ? scum : silt, fx, fy, i === 2 ? 1 : 2, 1);
  }
}

// ---------------------------------------------------------------------------
// 4-Bit Autotiled Walls, Hut Walls, Fences & Hedges (all 16 masks 0-15)
// ---------------------------------------------------------------------------
function drawAutotiledWall(
  ctx: Ctx,
  bp: LocalBiomeArtPalette,
  wp: WallArtPalette,
  mask: number,
  diag: number,
  variant: number,
  vis: boolean
): void {
  const mN = (mask & DIR_N) !== 0;
  const mE = (mask & DIR_E) !== 0;
  const mS = (mask & DIR_S) !== 0;
  const mW = (mask & DIR_W) !== 0;

  pxRect(ctx, c(bp.ground, vis), 0, 0, LOCAL_TILE_W, LOCAL_TILE_H);

  const ink = LOCAL_INK_COLOR;
  const core = c(wp.core, vis);
  const seam = c(wp.seam, vis);
  const hi = c(wp.hi, vis);
  const mid = c(wp.mid, vis);
  const low = c(wp.low, vis);

  const x0 = mW ? 0 : 1;
  const x1 = mE ? LOCAL_TILE_W : LOCAL_TILE_W - 1;
  const y0 = mN ? 0 : 1;
  const capY1 = mS ? LOCAL_TILE_H : 19;

  // 1. Top cap — 1px checkerboard dither (phase-locked across even 22x26 tile edges)
  pxRect(ctx, core, x0, y0, x1 - x0, capY1 - y0);
  if (wp.style === 'chrome') {
    for (let py = y0; py < capY1; py++) {
      for (let px = x0; px < x1; px++) {
        if (((px + py) & 1) === 0) {
          pxRect(ctx, (py % 4 === 0 || px % 6 === 0) ? seam : mid, px, py, 1, 1);
        }
      }
    }
    if ((variant & 1) === 0) {
      pxRect(ctx, hi, 6, 7, 2, 1);
      pxRect(ctx, hi, 14, 13, 2, 1);
    }
  } else {
    ctx.fillStyle = mid;
    for (let py = y0; py < capY1; py++) {
      for (let px = x0; px < x1; px++) {
        if (((px + py) & 1) === 0) ctx.fillRect(px, py, 1, 1);
      }
    }
    if (wp.style === 'salt') {
      const off = (variant & 3) * 2;
      pxRect(ctx, hi, 4 + off, 7, 3, 1);
      pxRect(ctx, hi, 13 - (off >> 1), 13, 2, 1);
    } else if (wp.style === 'sanctum') {
      pxRect(ctx, core, 8, 7, 6, 6);
      pxRect(ctx, hi, 10, 8, 2, 4);
      pxRect(ctx, hi, 9, 9, 4, 2);
    } else if ((variant & 3) === 2) {
      pxRect(ctx, seam, 6, 9, 4, 1);
      pxRect(ctx, seam, 12, 14, 3, 1);
    }
  }

  // 2. South-facing vertical facade whenever southern tile is open (!mS)
  if (!mS) {
    pxRect(ctx, low, x0, 19, x1 - x0, 6);
    pxRect(ctx, mid, x0, 19, x1 - x0, 1);
    pxRect(ctx, ink, x0, LOCAL_TILE_H - 1, x1 - x0, 1);

    if (wp.style === 'chrome') {
      pxRect(ctx, core, x0, 20, x1 - x0, 4);
      pxRect(ctx, seam, x0, 22, x1 - x0, 1);
      // Diagonal glass/chrome sheen slashes
      for (let bx = 3; bx < 18; bx += 7) {
        if (bx + 2 < x1) {
          pxRect(ctx, hi, bx + 2, 20, 1, 1);
          pxRect(ctx, hi, bx + 1, 21, 1, 1);
          pxRect(ctx, mid, bx, 22, 1, 1);
          pxRect(ctx, mid, bx + 3, 23, 1, 1);
        }
      }
    } else if (wp.style === 'salt') {
      pxRect(ctx, mid, x0, 21, x1 - x0, 1);
      pxRect(ctx, seam, x0, 22, x1 - x0, 1);
      pxRect(ctx, mid, x0, 23, x1 - x0, 1);
      pxRect(ctx, hi, 4 + (variant & 3) * 3, 20, 4, 1);
      pxRect(ctx, hi, 13 - (variant & 1) * 3, 23, 3, 1);
    } else if (wp.style === 'sanctum') {
      pxRect(ctx, seam, x0, 20, x1 - x0, 4);
      for (let bx = 4; bx < 19; bx += 4) {
        pxRect(ctx, mid, bx, 20, 2, 4);
        pxRect(ctx, hi, bx, 20, 1, 3);
      }
    } else {
      // Ashlar stone courses with crisp mortar breaks
      const off = (variant & 1) * 4;
      pxRect(ctx, mid, x0, 20, x1 - x0, 2);
      pxRect(ctx, seam, x0, 22, x1 - x0, 1);
      pxRect(ctx, seam, 6 + off, 20, 1, 2);
      pxRect(ctx, seam, 15 - off, 20, 1, 2);
      pxRect(ctx, seam, 10 + (off >> 1), 23, 1, 2);
      pxRect(ctx, hi, 3 + (off >> 1), 20, 2, 1);
      pxRect(ctx, hi, 12, 20, 2, 1);
    }

    if (!mW) {
      pxRect(ctx, ink, 0, 19, 1, LOCAL_TILE_H - 19);
      pxRect(ctx, hi, 1, 19, 1, 6);
      pxRect(ctx, ink, 2, 19, 1, 6);
    }
    if (!mE) {
      pxRect(ctx, ink, LOCAL_TILE_W - 1, 19, 1, LOCAL_TILE_H - 19);
      pxRect(ctx, mid, LOCAL_TILE_W - 2, 19, 1, 6);
      pxRect(ctx, ink, LOCAL_TILE_W - 3, 19, 1, 6);
    }
  }

  // 3. Crisp double-bordered Qud outer cap rims (inner ink -> bright rim -> outer ink)
  if (!mN) pxRect(ctx, ink, x0, 2, x1 - x0, 1);
  if (!mS) pxRect(ctx, ink, x0, 17, x1 - x0, 1);
  if (!mW) pxRect(ctx, ink, 2, y0, 1, capY1 - y0);
  if (!mE) pxRect(ctx, ink, LOCAL_TILE_W - 3, y0, 1, capY1 - y0);

  if (!mN) pxRect(ctx, hi, x0, 1, x1 - x0, 1);
  if (!mS) pxRect(ctx, hi, x0, 18, x1 - x0, 1);
  if (!mW) pxRect(ctx, hi, 1, y0, 1, capY1 - y0);
  if (!mE) pxRect(ctx, hi, LOCAL_TILE_W - 2, y0, 1, capY1 - y0);

  if (!mN) pxRect(ctx, ink, 0, 0, LOCAL_TILE_W, 1);
  if (!mW) pxRect(ctx, ink, 0, mN ? 0 : 1, 1, capY1 - (mN ? 0 : 1));
  if (!mE) pxRect(ctx, ink, LOCAL_TILE_W - 1, mN ? 0 : 1, 1, capY1 - (mN ? 0 : 1));

  // 4. Inner diagonal corner turns (edge-locked to neighboring caps & south facades)
  if (mN && mW && !(diag & DIAG_NW)) {
    pxRect(ctx, ink, 0, 0, 3, 3);
    pxRect(ctx, hi, 0, 1, 2, 1);
    pxRect(ctx, hi, 1, 0, 1, 2);
  }
  if (mN && mE && !(diag & DIAG_NE)) {
    pxRect(ctx, ink, LOCAL_TILE_W - 3, 0, 3, 3);
    pxRect(ctx, hi, LOCAL_TILE_W - 2, 1, 2, 1);
    pxRect(ctx, hi, LOCAL_TILE_W - 2, 0, 1, 2);
  }
  if (mS && mW && !(diag & DIAG_SW)) {
    pxRect(ctx, ink, 0, 17, 3, LOCAL_TILE_H - 17);
    pxRect(ctx, hi, 0, 18, 2, 1);
    pxRect(ctx, hi, 1, 18, 1, LOCAL_TILE_H - 18);
  }
  if (mS && mE && !(diag & DIAG_SE)) {
    pxRect(ctx, ink, LOCAL_TILE_W - 3, 17, 3, LOCAL_TILE_H - 17);
    pxRect(ctx, hi, LOCAL_TILE_W - 2, 18, 2, 1);
    pxRect(ctx, hi, LOCAL_TILE_W - 2, 18, 1, LOCAL_TILE_H - 18);
  }
}

function drawAutotiledHutWall(
  ctx: Ctx,
  bp: LocalBiomeArtPalette,
  mask: number,
  variant: number,
  vis: boolean
): void {
  pxRect(ctx, c(bp.ground, vis), 0, 0, LOCAL_TILE_W, LOCAL_TILE_H);
  const wp = HUT_WALL_PALETTE;
  const ink = LOCAL_INK_COLOR;
  const core = c(wp.core, vis);
  const hi = c(wp.hi, vis);
  const mid = c(wp.mid, vis);
  const low = c(wp.low, vis);

  const mN = (mask & DIR_N) !== 0;
  const mE = (mask & DIR_E) !== 0;
  const mS = (mask & DIR_S) !== 0;
  const mW = (mask & DIR_W) !== 0;

  const cx0 = 6;
  const cx1 = 16;
  const cy0 = 7;
  const cy1 = 19;

  pxRect(ctx, ink, cx0 - 1, cy0 - 1, cx1 - cx0 + 2, cy1 - cy0 + 2);
  if (mN) pxRect(ctx, ink, cx0 - 1, 0, cx1 - cx0 + 2, cy0);
  if (mS) pxRect(ctx, ink, cx0 - 1, cy1, cx1 - cx0 + 2, LOCAL_TILE_H - cy1);
  if (mW) pxRect(ctx, ink, 0, cy0 - 1, cx0, cy1 - cy0 + 2);
  if (mE) pxRect(ctx, ink, cx1, cy0 - 1, LOCAL_TILE_W - cx1, cy1 - cy0 + 2);

  const fillRun = (rx: number, ry: number, rw: number, rh: number) => {
    pxRect(ctx, core, rx, ry, rw, rh);
    pxRect(ctx, mid, rx + 1, ry + 1, Math.max(0, rw - 2), Math.max(0, rh - 2));
  };
  fillRun(cx0, cy0, cx1 - cx0, cy1 - cy0);
  if (mN) fillRun(cx0, 0, cx1 - cx0, cy0 + 2);
  if (mS) fillRun(cx0, cy1 - 2, cx1 - cx0, LOCAL_TILE_H - cy1 + 2);
  if (mW) fillRun(0, cy0, cx0 + 2, cy1 - cy0);
  if (mE) fillRun(cx1 - 2, cy0, LOCAL_TILE_W - cx1 + 2, cy1 - cy0);

  if (mW) {
    pxRect(ctx, hi, 0, cy0, cx0 + 2, 2);
    pxRect(ctx, low, 0, cy1 - 2, cx0 + 2, 2);
  }
  if (mE) {
    pxRect(ctx, hi, cx1 - 2, cy0, LOCAL_TILE_W - cx1 + 2, 2);
    pxRect(ctx, low, cx1 - 2, cy1 - 2, LOCAL_TILE_W - cx1 + 2, 2);
  }
  if (mN) {
    pxRect(ctx, hi, cx0, 0, 2, cy0 + 2);
    pxRect(ctx, low, cx1 - 2, 0, 2, cy0 + 2);
  }
  if (mS) {
    pxRect(ctx, hi, cx0, cy1 - 2, 2, LOCAL_TILE_H - cy1 + 2);
    pxRect(ctx, low, cx1 - 2, cy1 - 2, 2, LOCAL_TILE_H - cy1 + 2);
  }

  const isCornerOrEnd = mask === 0 || (mN !== mS) || (mE !== mW) || ((mN || mS) && (mE || mW));
  if (isCornerOrEnd) {
    pxRect(ctx, core, cx0 + 1, cy0 + 1, 8, 10);
    pxRect(ctx, hi, cx0 + 2, cy0 + 2, 6, 2);
    pxRect(ctx, mid, cx0 + 2, cy0 + 4, 6, 4);
    pxRect(ctx, low, cx0 + 2, cy0 + 8, 6, 2);
  } else if (mE && mW) {
    pxRect(ctx, hi, 0, cy0, LOCAL_TILE_W, 2);
    pxRect(ctx, low, 0, cy1 - 2, LOCAL_TILE_W, 2);
    pxRect(ctx, core, 6 + (variant & 3) * 2, cy0 + 2, 1, cy1 - cy0 - 4);
    pxRect(ctx, core, 15 - (variant & 3), cy0 + 2, 1, cy1 - cy0 - 4);
  } else if (mN && mS) {
    pxRect(ctx, hi, cx0, 0, 2, LOCAL_TILE_H);
    pxRect(ctx, low, cx1 - 2, 0, 2, LOCAL_TILE_H);
    pxRect(ctx, core, cx0 + 2, 7 + (variant & 3), cx1 - cx0 - 4, 1);
    pxRect(ctx, core, cx0 + 2, 17 - (variant & 3), cx1 - cx0 - 4, 1);
  }
}

function drawAutotiledFence(
  ctx: Ctx,
  bp: LocalBiomeArtPalette,
  mask: number,
  vis: boolean
): void {
  pxRect(ctx, c(bp.ground, vis), 0, 0, LOCAL_TILE_W, LOCAL_TILE_H);
  const ink = LOCAL_INK_COLOR;
  const dark = c('#4a2810', vis);
  const rail = c('#9c6b3b', vis);
  const hi = c('#dfd3b8', vis);

  const mN = (mask & DIR_N) !== 0;
  const mE = (mask & DIR_E) !== 0;
  const mS = (mask & DIR_S) !== 0;
  const mW = (mask & DIR_W) !== 0;

  if (mW) {
    pxRect(ctx, rail, 0, 8, 10, 1);
    pxRect(ctx, rail, 0, 17, 10, 1);
    for (const px of [2, 5, 8]) {
      pxRect(ctx, hi, px, 6, 1, 13);
      pxRect(ctx, dark, px + 1, 9, 1, 8);
    }
    pxRect(ctx, hi, 3, 12, 2, 1);
    pxRect(ctx, hi, 6, 13, 2, 1);
  }
  if (mE) {
    pxRect(ctx, rail, 12, 8, LOCAL_TILE_W - 12, 1);
    pxRect(ctx, rail, 12, 17, LOCAL_TILE_W - 12, 1);
    for (const px of [14, 17, 20]) {
      pxRect(ctx, hi, px, 6, 1, 13);
      pxRect(ctx, dark, px - 1, 9, 1, 8);
    }
    pxRect(ctx, hi, 15, 13, 2, 1);
    pxRect(ctx, hi, 18, 12, 2, 1);
  }
  if (mN) {
    pxRect(ctx, hi, 9, 0, 1, 8);
    pxRect(ctx, rail, 12, 0, 1, 8);
    pxRect(ctx, dark, 10, 2, 2, 1);
    pxRect(ctx, hi, 10, 5, 2, 1);
  }
  if (mS) {
    pxRect(ctx, hi, 9, 19, 1, LOCAL_TILE_H - 19);
    pxRect(ctx, rail, 12, 19, 1, LOCAL_TILE_H - 19);
    pxRect(ctx, hi, 10, 21, 2, 1);
    pxRect(ctx, dark, 10, 24, 2, 1);
  }

  // Anchoring center post
  pxRect(ctx, ink, 9, 4, 4, 17);
  pxRect(ctx, hi, 10, 5, 1, 15);
  pxRect(ctx, rail, 11, 5, 1, 15);
  pxRect(ctx, hi, 10, 5, 2, 1);
}

function drawAutotiledHedge(
  ctx: Ctx,
  bp: LocalBiomeArtPalette,
  mask: number,
  variant: number,
  vis: boolean
): void {
  pxRect(ctx, c(bp.ground, vis), 0, 0, LOCAL_TILE_W, LOCAL_TILE_H);
  const ink = LOCAL_INK_COLOR;
  const deep = c('#112e19', vis);
  const mid = c('#24592c', vis);
  const hi = c('#4c8f3b', vis);
  const thorn = c('#d6d0b8', vis);

  const mN = (mask & DIR_N) !== 0;
  const mE = (mask & DIR_E) !== 0;
  const mS = (mask & DIR_S) !== 0;
  const mW = (mask & DIR_W) !== 0;

  const x0 = mW ? 0 : 2;
  const y0 = mN ? 0 : 2;
  const x1 = mE ? LOCAL_TILE_W : LOCAL_TILE_W - 2;
  const y1 = mS ? LOCAL_TILE_H : LOCAL_TILE_H - 2;

  pxRect(ctx, ink, x0, y0, x1 - x0, y1 - y0);
  pxRect(ctx, deep, x0 + (mW ? 0 : 1), y0 + (mN ? 0 : 1), x1 - x0 - (mW ? 0 : 1) - (mE ? 0 : 1), y1 - y0 - (mN ? 0 : 1) - (mS ? 0 : 1));

  if (!mN && !mW) pxRect(ctx, c(bp.ground, vis), x0, y0, 2, 2);
  if (!mN && !mE) pxRect(ctx, c(bp.ground, vis), x1 - 2, y0, 2, 2);
  if (!mS && !mW) pxRect(ctx, c(bp.ground, vis), x0, y1 - 2, 2, 2);
  if (!mS && !mE) pxRect(ctx, c(bp.ground, vis), x1 - 2, y1 - 2, 2, 2);

  const v = variant & 3;
  const clusters: ReadonlyArray<readonly [number, number, number, number]> =
    v === 0
      ? [[4, 4, 6, 5], [12, 6, 6, 5], [5, 13, 7, 6], [13, 15, 5, 5]]
      : v === 1
        ? [[3, 6, 7, 5], [11, 4, 7, 6], [6, 15, 6, 5], [13, 13, 5, 6]]
        : v === 2
          ? [[5, 3, 6, 6], [12, 8, 6, 5], [4, 12, 6, 6], [11, 16, 7, 5]]
          : [[4, 5, 7, 5], [13, 5, 5, 6], [7, 11, 7, 6], [4, 17, 6, 4]];

  for (const [cx, cy, cw, ch] of clusters) {
    const rx = Math.max(x0 + 1, cx);
    const ry = Math.max(y0 + 1, cy);
    const rw = Math.min(x1 - 1, cx + cw) - rx;
    const rh = Math.min(y1 - 1, cy + ch) - ry;
    if (rw > 1 && rh > 1) {
      pxRect(ctx, mid, rx, ry, rw, rh);
      pxRect(ctx, hi, rx + 1, ry, Math.max(1, rw - 2), 2);
    }
  }
  pxRect(ctx, thorn, 6 + (v * 3) % 9, 7 + (v * 2) % 5, 1, 1);
  pxRect(ctx, thorn, 14 - (v * 2) % 7, 16 + (v & 1) * 2, 1, 1);
}

// ---------------------------------------------------------------------------
// Doors, Vault Doors, Pillars, Rubble & Landmarks
// ---------------------------------------------------------------------------
function drawClosedDoorTile(
  ctx: Ctx,
  bp: LocalBiomeArtPalette,
  wallMask: number,
  isVault: boolean,
  isHut: boolean,
  vis: boolean
): void {
  pxRect(ctx, c(isHut ? '#0b0806' : bp.ground, vis), 0, 0, LOCAL_TILE_W, LOCAL_TILE_H);
  const vertical = (wallMask & (DIR_N | DIR_S)) !== 0 && (wallMask & (DIR_E | DIR_W)) === 0;

  if (isVault) {
    const steel = c('#475569', vis);
    const rim = c('#cbd5e1', vis);
    const dark = c('#1e293b', vis);
    const glow = c('#38bdf8', vis);
    const wheel = c('#facc15', vis);
    pxRect(ctx, LOCAL_INK_COLOR, 1, 1, LOCAL_TILE_W - 2, LOCAL_TILE_H - 2);
    pxRect(ctx, rim, 2, 2, LOCAL_TILE_W - 4, LOCAL_TILE_H - 4);
    pxRect(ctx, dark, 4, 4, LOCAL_TILE_W - 8, LOCAL_TILE_H - 8);
    pxRect(ctx, steel, 5, 5, LOCAL_TILE_W - 10, LOCAL_TILE_H - 10);
    pxRect(ctx, wheel, 9, 10, 4, 6);
    pxRect(ctx, dark, 10, 11, 2, 4);
    pxRect(ctx, wheel, 7, 12, 8, 2);
    pxRect(ctx, glow, 5, 5, 2, 2);
    pxRect(ctx, glow, LOCAL_TILE_W - 7, 5, 2, 2);
    return;
  }

  const jamb = c('#4a2d15', vis);
  const woodDark = c('#593112', vis);
  const woodMid = c('#9a5822', vis);
  const woodHi = c('#cf8a46', vis);
  const iron = c('#94a3b8', vis);
  const handle = c('#fde047', vis);

  if (vertical) {
    pxRect(ctx, jamb, 7, 0, 8, 3);
    pxRect(ctx, jamb, 7, LOCAL_TILE_H - 3, 8, 3);
    pxRect(ctx, LOCAL_INK_COLOR, 7, 3, 8, LOCAL_TILE_H - 6);
    pxRect(ctx, woodDark, 8, 3, 6, LOCAL_TILE_H - 6);
    pxRect(ctx, woodMid, 9, 4, 4, LOCAL_TILE_H - 8);
    pxRect(ctx, woodHi, 9, 4, 1, LOCAL_TILE_H - 8);
    pxRect(ctx, iron, 8, 7, 6, 1);
    pxRect(ctx, iron, 8, 18, 6, 1);
    pxRect(ctx, handle, 12, 12, 2, 2);
  } else {
    pxRect(ctx, jamb, 0, 5, 3, 16);
    pxRect(ctx, jamb, LOCAL_TILE_W - 3, 5, 3, 16);
    pxRect(ctx, LOCAL_INK_COLOR, 3, 4, LOCAL_TILE_W - 6, 18);
    pxRect(ctx, woodDark, 4, 5, LOCAL_TILE_W - 8, 16);
    pxRect(ctx, woodMid, 5, 6, LOCAL_TILE_W - 10, 14);
    pxRect(ctx, woodHi, 5, 6, LOCAL_TILE_W - 10, 2);
    pxRect(ctx, woodDark, 9, 6, 1, 14);
    pxRect(ctx, woodDark, 13, 6, 1, 14);
    pxRect(ctx, iron, 4, 9, 4, 2);
    pxRect(ctx, iron, 4, 16, 4, 2);
    pxRect(ctx, handle, 14, 12, 2, 2);
  }
}

function drawPillarTile(ctx: Ctx, bp: LocalBiomeArtPalette, variant: number, vis: boolean): void {
  drawGroundBase(ctx, bp, variant, vis);
  drawStamp(
    ctx,
    {
      halo: true,
      palette: {
        1: bp.pillarDark,
        2: bp.pillarMid,
        3: bp.pillarHi,
      },
      grid: [
        '..3333333333..',
        '.332222222233.',
        '..1223223221..',
        '...23222321...',
        '...23212321...',
        '...23212321...',
        '...23212321...',
        '...23212321...',
        '...23212321...',
        '...23212321...',
        '...23212321...',
        '..2222222222..',
        '.322222222221.',
        '.111111111111.',
      ],
    },
    vis
  );
}

function drawRubbleTile(ctx: Ctx, bp: LocalBiomeArtPalette, variant: number, vis: boolean): void {
  drawGroundBase(ctx, bp, variant, vis);
  const v = variant % 3;
  const grids: readonly (readonly string[])[] = [
    [
      '....33........',
      '...3221.......',
      '...2211...32..',
      '....11...3221.',
      '..32.....2111.',
      '.3221..332....',
      '.2111.32221...',
      '..11..22111...',
    ],
    [
      '.......332....',
      '......32211...',
      '..33..2111....',
      '.3221......32.',
      '.2111..32.321.',
      '......322111..',
      '...32.2111....',
      '..321.........',
    ],
    [
      '...332........',
      '..32221..32...',
      '..21111.321...',
      '........21....',
      '.....332......',
      '..3232221..32.',
      '.32121111.321.',
      '..11.......1..',
    ],
  ];
  drawStamp(
    ctx,
    {
      halo: true,
      palette: { 1: bp.rubbleDark, 2: bp.rubbleMid, 3: bp.rubbleHi },
      grid: grids[v],
    },
    vis
  );
}

// ---------------------------------------------------------------------------
// Offscreen Canvas Cache & Public Render API
// ---------------------------------------------------------------------------
const MAX_TILE_CACHE = 2048;
const tileCanvasCache = new Map<string, HTMLCanvasElement>();
const itemCanvasCache = new Map<string, HTMLCanvasElement>();

export function clearLocalTileCache(): void {
  tileCanvasCache.clear();
  itemCanvasCache.clear();
}

export interface DrawLocalTileParams {
  tiles: readonly LocalTileLike[];
  x: number;
  y: number;
  cols: number;
  rows: number;
  px: number;
  py: number;
  tileW: number;
  tileH: number;
  biome: OverworldBiome;
  depth: number;
  biomeTint?: string;
  isVisible: boolean;
  artSeed: number;
  isBossSanctumWall?: boolean;
}

export interface ResolvedLocalTileDescriptor {
  cacheKey: string;
  category: string;
  mask: number;
  diag: number;
  variant: number;
}

export function resolveLocalTileDescriptor(
  params: Omit<DrawLocalTileParams, 'px' | 'py' | 'tileW' | 'tileH'>
): ResolvedLocalTileDescriptor {
  const { tiles, x, y, cols, rows, biome, depth, biomeTint, isVisible, artSeed, isBossSanctumWall } = params;
  const tile = tiles[y * cols + x];
  const h = hashLocalTile(x, y, artSeed ^ (tile.glyphVariant * 31));
  const variant = h & 15;
  const visBit = isVisible ? 'v' : 'f';
  const strataKey = depth === 0 ? biome : `d${depth >= 3 ? 3 : 1}:${biomeTint ?? ''}`;

  if (tile.kind === 'wall') {
    if (tile.feature === 'hedge') {
      const mask = computeCardinalMask(tiles, x, y, cols, rows, isHedgeConnected);
      return { cacheKey: `hedge|${strataKey}|${mask}|${variant & 3}|${visBit}`, category: 'hedge', mask, diag: 0, variant: variant & 3 };
    }
    if (tile.feature === 'fence') {
      const mask = computeCardinalMask(tiles, x, y, cols, rows, isFenceConnected);
      return { cacheKey: `fence|${strataKey}|${mask}|${visBit}`, category: 'fence', mask, diag: 0, variant: 0 };
    }
    if (tile.feature === 'hut_wall') {
      const mask = computeCardinalMask(tiles, x, y, cols, rows, isHutWallConnected);
      return { cacheKey: `hut_wall|${strataKey}|${mask}|${variant & 3}|${visBit}`, category: 'hut_wall', mask, diag: 0, variant: variant & 3 };
    }
    const mask = computeCardinalMask(tiles, x, y, cols, rows, isWallConnected);
    const diag = computeDiagonalMask(tiles, x, y, cols, rows, isWallConnected);
    const mat = isBossSanctumWall ? 'sanctum' : (tile.material ?? 'biome');
    return {
      cacheKey: `wall|${strataKey}|${mat}|${mask}|${diag}|${variant & 3}|${visBit}`,
      category: 'wall',
      mask,
      diag,
      variant: variant & 3,
    };
  }

  if (tile.kind === 'door' || tile.kind === 'vault_door') {
    const wallMask = computeCardinalMask(tiles, x, y, cols, rows, isStructuralWallForDoor);
    const vert = (wallMask & (DIR_N | DIR_S)) !== 0 && (wallMask & (DIR_E | DIR_W)) === 0 ? 1 : 0;
    const isHut = tile.feature === 'hut_door' ? 1 : 0;
    return {
      cacheKey: `${tile.kind}|${strataKey}|${vert}|${isHut}|${visBit}`,
      category: tile.kind,
      mask: wallMask,
      diag: 0,
      variant: vert,
    };
  }

  if (tile.kind === 'furniture') {
    const feat = tile.feature ?? 'table';
    const spent = tile.container?.opened ? 1 : 0;
    const indoors =
      feat === 'bed' || feat === 'table' || feat === 'shelf' || feat === 'hearth' || feat === 'workbench'
        ? 1
        : 0;
    return {
      cacheKey: `furn|${strataKey}|${feat}|${indoors}|${spent}|${variant & 1}|${visBit}`,
      category: `furniture:${feat}`,
      mask: 0,
      diag: 0,
      variant: variant & 1,
    };
  }

  if (tile.kind === 'pillar') {
    return { cacheKey: `pillar|${strataKey}|${variant & 3}|${visBit}`, category: 'pillar', mask: 0, diag: 0, variant: variant & 3 };
  }

  if ((tile.steamTurns ?? 0) > 0) {
    return { cacheKey: `steam|${strataKey}|${variant & 1}|${visBit}`, category: 'steam', mask: 0, diag: 0, variant: variant & 1 };
  }
  if ((tile.mistTurns ?? 0) > 0) {
    return { cacheKey: `mist|${strataKey}|${variant & 1}|${visBit}`, category: 'mist', mask: 0, diag: 0, variant: variant & 1 };
  }
  if ((tile.fireTurns ?? 0) > 0) {
    return { cacheKey: `fire|${strataKey}|${variant & 3}|${visBit}`, category: 'fire', mask: 0, diag: 0, variant: variant & 3 };
  }
  if (tile.liquid) {
    const lKind = tile.liquid.kind;
    const isCivic = Boolean(tile.civicWater);
    const mask = computeCardinalMask(tiles, x, y, cols, rows, (t) => isLiquidConnected(t, lKind, isCivic));
    const diag = computeDiagonalMask(tiles, x, y, cols, rows, (t) => isLiquidConnected(t, lKind, isCivic));
    const civic = isCivic ? 1 : 0;
    return {
      cacheKey: `liq|${strataKey}|${lKind}|${civic}|${mask}|${diag}|${variant & 7}|${visBit}`,
      category: `liquid:${lKind}`,
      mask,
      diag,
      variant: variant & 7,
    };
  }
  if (tile.isAscensionPylon) {
    return { cacheKey: `pylon|${strataKey}|${visBit}`, category: 'pylon', mask: 0, diag: 0, variant: 0 };
  }
  if (tile.isBecomingNook) {
    return { cacheKey: `nook|${strataKey}|${visBit}`, category: 'nook', mask: 0, diag: 0, variant: 0 };
  }
  if (tile.kind === 'shrine') {
    const done = tile.shrineInspected ? 1 : 0;
    return { cacheKey: `shrine|${strataKey}|${done}|${visBit}`, category: 'shrine', mask: 0, diag: 0, variant: done };
  }
  if (tile.kind === 'stairs_down') {
    const cis = tile.feature === 'old_cistern' ? 1 : 0;
    return { cacheKey: `sdown|${strataKey}|${cis}|${visBit}`, category: cis ? 'old_cistern' : 'stairs_down', mask: 0, diag: 0, variant: cis };
  }
  if (tile.kind === 'stairs_up') {
    return { cacheKey: `sup|${strataKey}|${visBit}`, category: 'stairs_up', mask: 0, diag: 0, variant: 0 };
  }
  if (tile.kind === 'rubble') {
    return { cacheKey: `rubble|${strataKey}|${variant % 3}|${visBit}`, category: 'rubble', mask: 0, diag: 0, variant: variant % 3 };
  }
  if (tile.feature === 'path') {
    return { cacheKey: `path|${strataKey}|${variant & 3}|${visBit}`, category: 'path', mask: 0, diag: 0, variant: variant & 3 };
  }
  if (tile.feature === 'hut_floor' || tile.feature === 'hut_door') {
    return { cacheKey: `hfloor|${variant & 3}|${visBit}`, category: 'hut_floor', mask: 0, diag: 0, variant: variant & 3 };
  }
  if (
    tile.feature === 'witchwood_tree' ||
    tile.feature === 'glowcap_patch' ||
    tile.feature === 'brine_crust' ||
    tile.feature === 'flotsam' ||
    tile.feature === 'heat_vent' ||
    tile.feature === 'rust_vent'
  ) {
    return {
      cacheKey: `harv|${strataKey}|${tile.feature}|${variant & 1}|${visBit}`,
      category: `harvest:${tile.feature}`,
      mask: 0,
      diag: 0,
      variant: variant & 1,
    };
  }
  if (tile.feature === 'crop') {
    return { cacheKey: `crop|${variant}|${visBit}`, category: 'crop', mask: 0, diag: 0, variant };
  }
  if (tile.feature === 'furrow') {
    return { cacheKey: `furrow|${variant & 3}|${visBit}`, category: 'furrow', mask: 0, diag: 0, variant: variant & 3 };
  }
  const ice = (tile.iceTurns ?? 0) > 0 ? 1 : 0;
  const ash = tile.scorched ? 1 : 0;
  return { cacheKey: `floor|${strataKey}|${variant}|${ice}|${ash}|${visBit}`, category: 'floor', mask: 0, diag: 0, variant };
}

function rasterizeTileCanvas(
  params: Omit<DrawLocalTileParams, 'px' | 'py' | 'tileW' | 'tileH'>,
  desc: ResolvedLocalTileDescriptor
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const off = document.createElement('canvas');
  off.width = LOCAL_TILE_W;
  off.height = LOCAL_TILE_H;
  const ctx = off.getContext('2d');
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = false;

  const { tiles, x, y, cols, biome, depth, biomeTint, isVisible, isBossSanctumWall } = params;
  const tile = tiles[y * cols + x];
  const bp = depth === 0 ? LOCAL_BIOME_PALETTES[biome] : getStrataPalette(depth, biomeTint);

  if (tile.kind === 'wall') {
    if (tile.feature === 'hedge') {
      drawAutotiledHedge(ctx, bp, desc.mask, desc.variant, isVisible);
    } else if (tile.feature === 'fence') {
      drawAutotiledFence(ctx, bp, desc.mask, isVisible);
    } else if (tile.feature === 'hut_wall') {
      drawAutotiledHutWall(ctx, bp, desc.mask, desc.variant, isVisible);
    } else {
      const wp: WallArtPalette = isBossSanctumWall
        ? SANCTUM_WALL_PALETTE
        : tile.material === 'chrome'
          ? WALL_MATERIAL_PALETTES.chrome
          : tile.material === 'salt' && depth > 0
            ? WALL_MATERIAL_PALETTES.salt
            : {
                core: bp.wallCore,
                seam: bp.wallSeam,
                hi: bp.wallHi,
                mid: bp.wallMid,
                low: bp.wallLow,
                style: tile.material === 'salt' ? 'salt' : 'stone',
              };
      drawAutotiledWall(ctx, bp, wp, desc.mask, desc.diag, desc.variant, isVisible);
    }
    return off;
  }

  if (tile.kind === 'door' || tile.kind === 'vault_door') {
    drawClosedDoorTile(
      ctx,
      bp,
      desc.mask,
      tile.kind === 'vault_door',
      tile.feature === 'hut_door',
      isVisible
    );
    return off;
  }

  if (tile.kind === 'furniture') {
    const feat = tile.feature ?? 'table';
    const indoors =
      feat === 'bed' || feat === 'table' || feat === 'shelf' || feat === 'hearth' || feat === 'workbench';
    if (indoors) drawHutFloorTile(ctx, desc.variant, isVisible);
    else drawGroundBase(ctx, bp, desc.variant, isVisible);

    if (feat === 'torch' && isVisible) {
      pxRect(ctx, '#291709', 5, 16, 12, 6);
      pxRect(ctx, '#42220b', 7, 17, 8, 4);
    }

    if (
      feat === 'chest' ||
      feat === 'locker' ||
      feat === 'scav_pack' ||
      feat === 'urn' ||
      feat === 'shelf'
    ) {
      const spec = tile.container?.opened
        ? CONTAINER_SPRITES[feat].opened
        : CONTAINER_SPRITES[feat].closed;
      drawStamp(ctx, spec, isVisible);
    } else if (
      feat === 'bed' ||
      feat === 'table' ||
      feat === 'hearth' ||
      feat === 'workbench' ||
      feat === 'stall' ||
      feat === 'torch' ||
      feat === 'standing_stone' ||
      feat === 'conduit' ||
      feat === 'bio_plug' ||
      feat === 'lease_stone' ||
      feat === 'pressure_gate' ||
      feat === 'manifold_governor' ||
      feat === 'verdict_console'
    ) {
      drawStamp(ctx, FURNITURE_SPRITES[feat], isVisible);
    } else {
      drawStamp(ctx, FURNITURE_SPRITES.table, isVisible);
    }
    return off;
  }

  if (tile.kind === 'pillar') {
    drawPillarTile(ctx, bp, desc.variant, isVisible);
    return off;
  }

  if ((tile.steamTurns ?? 0) > 0) {
    pxRect(ctx, c('#1b2228', isVisible), 0, 0, LOCAL_TILE_W, LOCAL_TILE_H);
    drawStamp(ctx, STEAM_STAMPS[desc.variant & 1], isVisible);
    return off;
  }
  if ((tile.mistTurns ?? 0) > 0) {
    // Act III: rust mist. It hides nothing, so the ground shows through, washed orange.
    drawGroundBase(ctx, bp, desc.variant, isVisible);
    drawStamp(ctx, MIST_STAMPS_PROXY()[desc.variant & 1], isVisible);
    return off;
  }

  if ((tile.fireTurns ?? 0) > 0) {
    pxRect(ctx, c('#1c0b07', isVisible), 0, 0, LOCAL_TILE_W, LOCAL_TILE_H);
    drawStamp(ctx, FIRE_STAMP, isVisible);
    return off;
  }

  if (tile.liquid) {
    drawLiquidTile(
      ctx,
      bp,
      tile.liquid.kind,
      desc.mask,
      desc.diag,
      Boolean(tile.civicWater),
      desc.variant,
      isVisible
    );
    return off;
  }

  if (tile.isAscensionPylon) {
    drawGroundBase(ctx, bp, 0, isVisible);
    drawStamp(ctx, LANDMARK_SPRITES.pylon, isVisible);
    return off;
  }

  if (tile.isBecomingNook) {
    drawGroundBase(ctx, bp, 0, isVisible);
    drawStamp(ctx, LANDMARK_SPRITES.nook, isVisible);
    return off;
  }

  if (tile.kind === 'shrine') {
    drawGroundBase(ctx, bp, 0, isVisible);
    drawStamp(ctx, tile.shrineInspected ? LANDMARK_SPRITES.shrine_done : LANDMARK_SPRITES.shrine, isVisible);
    return off;
  }

  if (tile.kind === 'stairs_down') {
    drawGroundBase(ctx, bp, 0, isVisible);
    drawStamp(
      ctx,
      tile.feature === 'old_cistern' ? LANDMARK_SPRITES.old_cistern : LANDMARK_SPRITES.stairs_down,
      isVisible
    );
    return off;
  }

  if (tile.kind === 'stairs_up') {
    drawGroundBase(ctx, bp, 0, isVisible);
    drawStamp(ctx, LANDMARK_SPRITES.stairs_up, isVisible);
    return off;
  }

  if (tile.kind === 'rubble') {
    drawRubbleTile(ctx, bp, desc.variant, isVisible);
    return off;
  }

  if (tile.feature === 'path') {
    drawPathTile(ctx, bp, desc.variant, isVisible);
    return off;
  }

  if (tile.feature === 'hut_floor' || tile.feature === 'hut_door') {
    drawHutFloorTile(ctx, desc.variant, isVisible);
    return off;
  }

  if (
    tile.feature === 'witchwood_tree' ||
    tile.feature === 'glowcap_patch' ||
    tile.feature === 'brine_crust' ||
    tile.feature === 'flotsam' ||
    tile.feature === 'heat_vent' ||
    tile.feature === 'rust_vent'
  ) {
    drawGroundBase(ctx, bp, desc.variant, isVisible);
    const variants = HARVEST_SPRITES[tile.feature];
    drawStamp(ctx, variants[desc.variant % variants.length], isVisible);
    return off;
  }

  if (tile.feature === 'crop') {
    drawCropTile(ctx, desc.variant, isVisible);
    return off;
  }

  if (tile.feature === 'furrow') {
    drawFurrowTile(ctx, desc.variant, isVisible);
    return off;
  }

  if (tile.scorched) pxRect(ctx, c('#0e0c0a', isVisible), 0, 0, LOCAL_TILE_W, LOCAL_TILE_H);
  else drawGroundBase(ctx, bp, desc.variant, isVisible);
  if (tile.scorched) {
    // Burned out: blackened ground, grey ash and a few charred stubs.
    const ash = c('#4a4744', isVisible);
    const char = c('#121110', isVisible);
    const v = desc.variant;
    pxRect(ctx, ash, 3 + (v % 5), 5, 3, 1);
    pxRect(ctx, ash, 11 - (v % 4), 13, 4, 1);
    pxRect(ctx, ash, 6 + (v % 3), 20, 3, 1);
    pxRect(ctx, char, 15 - (v % 3), 7, 1, 3);
    pxRect(ctx, char, 4 + (v % 4), 16, 1, 2);
  }
  if ((tile.iceTurns ?? 0) > 0) {
    const frost = c('#67e8f9', isVisible);
    const frostDark = c('#0e7490', isVisible);
    pxRect(ctx, frostDark, 2, 2, 4, 1);
    pxRect(ctx, frost, 2, 2, 1, 3);
    pxRect(ctx, frostDark, LOCAL_TILE_W - 6, LOCAL_TILE_H - 3, 4, 1);
    pxRect(ctx, frost, LOCAL_TILE_W - 3, LOCAL_TILE_H - 5, 1, 3);
  }
  return off;
}

export function drawLocalTileOnCanvas(ctx: Ctx, params: DrawLocalTileParams): void {
  const desc = resolveLocalTileDescriptor(params);
  let off = tileCanvasCache.get(desc.cacheKey);
  if (!off) {
    if (tileCanvasCache.size >= MAX_TILE_CACHE) {
      tileCanvasCache.clear();
    }
    const created = rasterizeTileCanvas(params, desc);
    if (!created) return;
    tileCanvasCache.set(desc.cacheKey, created);
    off = created;
  }
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(off, params.px, params.py, params.tileW, params.tileH);
}

/** Crisp timber jambs & swung-open leaf nub for open doorways. */
export function drawOpenDoorwayOnCanvas(
  ctx: Ctx,
  tiles: readonly LocalTileLike[],
  x: number,
  y: number,
  cols: number,
  rows: number,
  px: number,
  py: number,
  tileW: number,
  tileH: number,
  isVisible: boolean
): void {
  const wallMask = computeCardinalMask(tiles, x, y, cols, rows, isStructuralWallForDoor);
  const vertical = (wallMask & (DIR_N | DIR_S)) !== 0 && (wallMask & (DIR_E | DIR_W)) === 0;
  const sx = tileW / LOCAL_TILE_W;
  const sy = tileH / LOCAL_TILE_H;
  const rect = (color: string, rx: number, ry: number, rw: number, rh: number) => {
    ctx.fillStyle = color;
    ctx.fillRect(
      Math.round(px + rx * sx),
      Math.round(py + ry * sy),
      Math.max(1, Math.round(rw * sx)),
      Math.max(1, Math.round(rh * sy))
    );
  };

  const ink = LOCAL_INK_COLOR;
  const jamb = c('#7c4519', isVisible);
  const hi = c('#dfd3b8', isVisible);

  if (vertical) {
    rect(ink, 6, 0, 10, 3);
    rect(jamb, 7, 0, 8, 2);
    rect(ink, 6, LOCAL_TILE_H - 3, 10, 3);
    rect(jamb, 7, LOCAL_TILE_H - 2, 8, 2);
    rect(ink, 6, 2, 5, 6);
    rect(jamb, 7, 2, 3, 5);
    rect(hi, 7, 2, 1, 5);
  } else {
    rect(ink, 0, 4, 3, LOCAL_TILE_H - 8);
    rect(jamb, 0, 5, 2, LOCAL_TILE_H - 10);
    rect(ink, LOCAL_TILE_W - 3, 4, 3, LOCAL_TILE_H - 8);
    rect(jamb, LOCAL_TILE_W - 2, 5, 2, LOCAL_TILE_H - 10);
    rect(ink, 2, 4, 6, 4);
    rect(jamb, 2, 5, 5, 2);
    rect(hi, 2, 5, 5, 1);
  }
}

export function resolveGroundItemSpriteKey(item: LocalGroundItemInput): string {
  if (item.unidentified) return 'unidentified';
  if (item.recoilerKind || item.reprogrammable) return 'recoiler';
  if (item.cyberneticId) return 'implant';
  if (item.ingredientKind) return 'ingredient';
  if (item.grenadeKind) return 'grenade';
  if (item.isRanged) return 'ranged';
  if (item.kind === 'waterskin') return 'waterskin';
  return GROUND_ITEM_SPRITES[item.kind] ? item.kind : 'relic';
}

export function drawLocalGroundItemOnCanvas(
  ctx: Ctx,
  item: LocalGroundItemInput,
  px: number,
  py: number,
  tileW: number,
  tileH: number
): void {
  const key = resolveGroundItemSpriteKey(item);
  const mainColor = item.unidentified ? '#e879f9' : item.color;
  const questBit = item.questId ? 'q' : '';
  const cacheKey = `${key}|${mainColor}|${questBit}`;

  let off = itemCanvasCache.get(cacheKey);
  if (!off) {
    if (typeof document === 'undefined') return;
    if (itemCanvasCache.size >= 512) itemCanvasCache.clear();
    const created = document.createElement('canvas');
    created.width = LOCAL_TILE_W;
    created.height = LOCAL_TILE_H;
    const octx = created.getContext('2d');
    if (!octx) return;
    octx.imageSmoothingEnabled = false;
    drawStamp(
      octx,
      {
        grid: GROUND_ITEM_SPRITES[key] ?? GROUND_ITEM_SPRITES.relic,
        halo: true,
        palette: {
          2: mainColor,
          3: '#f8fafc',
          4: '#fde047',
        },
      },
      true
    );
    if (item.questId) {
      octx.fillStyle = LOCAL_HALO_COLOR;
      octx.fillRect(LOCAL_TILE_W - 6, 1, 5, 5);
      octx.fillStyle = '#fde047';
      octx.fillRect(LOCAL_TILE_W - 4, 2, 1, 3);
      octx.fillRect(LOCAL_TILE_W - 5, 3, 3, 1);
    }
    itemCanvasCache.set(cacheKey, created);
    off = created;
  }
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(off, px, py, tileW, tileH);
}
