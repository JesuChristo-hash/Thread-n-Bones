/**
 * Phase 13.4: overworld cartography — pure canvas art for the 40x25 Salt Wastes map.
 *
 * Nothing here reads or writes simulation state or RNG. Every bit of visual variety comes from integer
 * coordinate hashing, so a tile looks identical on every render. Motifs are authored in a 24x24 unit
 * box per tile and drawn through a per-tile transform; tile rects are snapped to whole device pixels.
 */
import type { LandmarkId, OverworldBiome, OverworldTile } from '../tobEngine';
import type { SettlementId } from './tobVillages';

type Ctx = CanvasRenderingContext2D;
type Pt = readonly [number, number];

/** Author-space size of one tile. */
export const ART_UNITS = 24;

export const DIR_N = 1;
export const DIR_E = 2;
export const DIR_S = 4;
export const DIR_W = 8;

export const DIAG_NE = 1;
export const DIAG_SE = 2;
export const DIAG_SW = 4;
export const DIAG_NW = 8;

// ---------------------------------------------------------------------------
// Deterministic hashing & autotiling
// ---------------------------------------------------------------------------
/** Deterministic unsigned 32-bit hash of an integer coordinate. */
export function hashTile(x: number, y: number, seed = 0): number {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = Math.imul(h ^ (h >>> 16), 2246822519);
  return (h ^ (h >>> 13)) >>> 0;
}

/** hashTile mapped to [0, 1). */
export function hashUnit(x: number, y: number, seed = 0): number {
  return hashTile(x, y, seed) / 4294967296;
}

/** Folds the world's string seed into an art seed. */
export function artSeedFromString(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return h | 0;
}

/** 4-bit cardinal connectivity (N=1, E=2, S=4, W=8). `same` is never called out of bounds. */
export function cardinalMask(
  x: number,
  y: number,
  cols: number,
  rows: number,
  same: (x: number, y: number) => boolean
): number {
  let m = 0;
  if (y > 0 && same(x, y - 1)) m |= DIR_N;
  if (x < cols - 1 && same(x + 1, y)) m |= DIR_E;
  if (y < rows - 1 && same(x, y + 1)) m |= DIR_S;
  if (x > 0 && same(x - 1, y)) m |= DIR_W;
  return m;
}

/** 4-bit diagonal occupancy (NE=1, SE=2, SW=4, NW=8). `same` is never called out of bounds. */
export function diagonalMask(
  x: number,
  y: number,
  cols: number,
  rows: number,
  same: (x: number, y: number) => boolean
): number {
  let m = 0;
  if (y > 0 && x < cols - 1 && same(x + 1, y - 1)) m |= DIAG_NE;
  if (y < rows - 1 && x < cols - 1 && same(x + 1, y + 1)) m |= DIAG_SE;
  if (y < rows - 1 && x > 0 && same(x - 1, y + 1)) m |= DIAG_SW;
  if (y > 0 && x > 0 && same(x - 1, y - 1)) m |= DIAG_NW;
  return m;
}

/** Corner table: [diagonal bit, the two cardinals that share it, corner x, corner y]. */
const CORNERS: ReadonlyArray<readonly [number, number, number, number]> = [
  [DIAG_NE, DIR_N | DIR_E, 24, 0],
  [DIAG_SE, DIR_S | DIR_E, 24, 24],
  [DIAG_SW, DIR_S | DIR_W, 0, 24],
  [DIAG_NW, DIR_N | DIR_W, 0, 0],
];

/**
 * Diagonals that need their own link: same-kind corner neighbours with no cardinal path between the two
 * tiles. The river generator steps sideways as it descends, so many of its tiles meet only at corners.
 */
export function cornerLinks(cardinals: number, diagonals: number): number {
  let m = 0;
  for (const [bit, pair] of CORNERS) if (diagonals & bit && (cardinals & pair) === 0) m |= bit;
  return m;
}

/** Corners whose two cardinals and diagonal all match, i.e. solid open water in that quadrant. */
export function filledCorners(cardinals: number, diagonals: number): number {
  let m = 0;
  for (const [bit, pair] of CORNERS) if (diagonals & bit && (cardinals & pair) === pair) m |= bit;
  return m;
}

// ---------------------------------------------------------------------------
// Small drawing kit (unit space)
// ---------------------------------------------------------------------------
function poly(ctx: Ctx, color: string, pts: readonly Pt[]): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fill();
}

function line(ctx: Ctx, color: string, width: number, pts: readonly Pt[]): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.stroke();
}

function curve(ctx: Ctx, color: string, width: number, a: Pt, c: Pt, b: Pt): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]);
  ctx.quadraticCurveTo(c[0], c[1], b[0], b[1]);
  ctx.stroke();
}

function blob(ctx: Ctx, color: string, x: number, y: number, rx: number, ry: number): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function ring(ctx: Ctx, color: string, width: number, x: number, y: number, rx: number, ry: number): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();
}

/** Upper half-ellipse, flat side down. */
function dome(ctx: Ctx, color: string, x: number, y: number, rx: number, ry: number): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fill();
}

function box(ctx: Ctx, color: string, x: number, y: number, w: number, h: number): void {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

// ---------------------------------------------------------------------------
// Biome motifs
// ---------------------------------------------------------------------------
/** Per-tile inputs for a motif. `r(n)` is the tile's nth deterministic roll in [0, 1). */
interface MotifInput {
  x: number;
  y: number;
  seed: number;
  /** 4-bit same-biome cardinal mask. */
  mask: number;
  r: (n: number) => number;
}

type Motif = (ctx: Ctx, m: MotifInput) => void;

/** Unified Qud-style deep slate-teal canvas; shared negative space stitches every biome together. */
const QUD_MAP_GROUND = '#0f2428';

export const BIOME_GROUND: Record<OverworldBiome, string> = {
  salt_dunes: QUD_MAP_GROUND,
  salt_canyons: QUD_MAP_GROUND,
  glass_steppe: QUD_MAP_GROUND,
  brine_reef: QUD_MAP_GROUND,
  bone_jungle: QUD_MAP_GROUND,
  banana_grove: QUD_MAP_GROUND,
  fungal_marshes: QUD_MAP_GROUND,
  kiln_ruins: QUD_MAP_GROUND,
  mountains: QUD_MAP_GROUND,
  river: QUD_MAP_GROUND,
  settlement: QUD_MAP_GROUND,
};

function drawDunes(ctx: Ctx, { r }: MotifInput): void {
  // Endless wind-rippled salt waves staggered across the full cell so adjacent tiles weave seamlessly
  const wave = (x: number, y: number, w: number, amp: number, bright: boolean) => {
    ctx.strokeStyle = bright ? '#dce3d6' : '#8d9b8f';
    ctx.lineWidth = bright ? 1.5 : 1.1;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.5, y);
    ctx.quadraticCurveTo(x - w * 0.25, y - amp, x, y);
    ctx.quadraticCurveTo(x + w * 0.25, y + amp, x + w * 0.5, y);
    ctx.stroke();
  };
  const jx = (r(0) - 0.5) * 3.2;
  const jy = (r(1) - 0.5) * 1.8;
  wave(6.5 + jx, 5.2 + jy, 9.2, 2.2, true);
  wave(18.0 - jx * 0.6, 8.6 - jy * 0.5, 8.4, 2.0, false);
  wave(11.5 - jx * 0.5, 14.0 + jy * 0.6, 10.4, 2.4, true);
  wave(5.4 - jx * 0.4, 19.8 - jy * 0.5, 8.0, 1.9, false);
  wave(18.2 + jx * 0.5, 20.6 + jy * 0.4, 8.8, 2.1, true);
  for (let i = 0; i < 3; i++) {
    box(ctx, '#b9c9be', 2 + r(10 + i) * 20, 2 + r(20 + i) * 20, 1.0, 1.0);
  }
}

function drawCanyons(ctx: Ctx, { r }: MotifInput): void {
  // Staggered Qud-style flat-topped mesa brackets (_/‾\_) floating directly on the slate ground
  const mesa = (cx: number, y: number, w: number, h: number, lit: boolean) => {
    const top = w * 0.46;
    line(ctx, lit ? '#d98a56' : '#a86238', 1.4, [
      [cx - w * 0.5, y],
      [cx - top * 0.5, y - h],
      [cx + top * 0.5, y - h],
      [cx + w * 0.5, y],
    ]);
    line(ctx, lit ? '#f5c08e' : '#c97b4e', 0.9, [
      [cx - top * 0.48, y - h],
      [cx + top * 0.48, y - h],
    ]);
    line(ctx, '#5c2d19', 1.0, [
      [cx - top * 0.35, y - h * 0.35],
      [cx + top * 0.4, y - h * 0.35],
    ]);
  };
  const s = (r(0) - 0.5) * 3.0;
  mesa(6.6 + s * 0.6, 7.6 + r(1) * 1.4, 9.6, 3.6, true);
  mesa(17.8 - s * 0.5, 10.4 + r(2) * 1.4, 8.8, 3.4, false);
  mesa(11.6 - s * 0.4, 16.4 + r(3) * 1.4, 10.6, 4.0, true);
  mesa(5.6 - s * 0.4, 22.0, 8.4, 3.2, false);
  mesa(18.4 + s * 0.5, 22.4, 8.8, 3.3, true);
}

function drawGlass(ctx: Ctx, { r }: MotifInput): void {
  // Directional crystalline prism streaks sweeping diagonally across tile borders
  const slash = (x: number, y: number, len: number, color: string, core: string) => {
    line(ctx, color, 2.0, [
      [x - len * 0.5, y + len * 0.45],
      [x + len * 0.5, y - len * 0.45],
    ]);
    line(ctx, core, 0.9, [
      [x - len * 0.32, y + len * 0.28],
      [x + len * 0.48, y - len * 0.43],
    ]);
  };
  const s = (r(0) - 0.5) * 2.6;
  slash(6.2 + s, 6.8 + r(1) * 2, 7.2, '#2d9da8', '#a5f3fc');
  slash(17.4 - s * 0.6, 7.2 + r(2) * 2, 6.8, '#d99b38', '#fef08a');
  slash(11.8 + s * 0.4, 14.2 + r(3) * 1.6, 8.8, '#38bdf8', '#f0fdfa');
  slash(5.4 - s * 0.5, 19.6 + r(4) * 1.4, 6.4, '#c4832b', '#fde68a');
  slash(18.6 + s * 0.5, 19.2 + r(5) * 1.4, 7.0, '#2d9da8', '#cffafe');
  // Star glint
  const gx = 4 + r(6) * 16;
  const gy = 3 + r(7) * 16;
  const tint = r(8) < 0.5 ? '#a5f3fc' : '#fde68a';
  line(ctx, tint, 0.8, [[gx - 2.0, gy], [gx + 2.0, gy]]);
  line(ctx, tint, 0.8, [[gx, gy - 2.0], [gx, gy + 2.0]]);
}

function drawReef(ctx: Ctx, { r }: MotifInput): void {
  // Distributed tide ripples and branching coral polyps spanning the whole cell
  const ripple = (cx: number, cy: number, rx: number, ry: number) => {
    ring(ctx, '#2dd4bf', 1.1, cx, cy, rx, ry);
    ring(ctx, '#99f6e4', 0.7, cx - 0.3, cy - 0.1, rx * 0.52, ry * 0.5);
  };
  const polyp = (x: number, y: number, h: number, flip: number) => {
    line(ctx, '#e07a68', 1.5, [[x, y], [x + flip * 0.6, y - h]]);
    line(ctx, '#e07a68', 1.2, [[x + flip * 0.2, y - h * 0.4], [x + flip * 2.8, y - h * 0.78]]);
    line(ctx, '#b8544b', 1.1, [[x + flip * 0.1, y - h * 0.5], [x - flip * 2.4, y - h * 0.82]]);
    box(ctx, '#ffd2c4', x + flip * 0.6 - 0.7, y - h - 0.7, 1.4, 1.3);
    box(ctx, '#ffd2c4', x + flip * 2.8 - 0.6, y - h * 0.78 - 0.6, 1.2, 1.2);
  };
  const s = (r(0) - 0.5) * 3.0;
  const flip = r(1) < 0.5 ? 1 : -1;
  ripple(7.0 + s * 0.5, 18.2, 5.4, 2.5);
  ripple(17.8 - s * 0.5, 9.2 + r(2) * 1.6, 4.6, 2.2);
  polyp(6.6 - s * 0.4, 10.6 + r(3) * 1.5, 6.6, flip);
  polyp(17.2 + s * 0.4, 21.4, 6.2, -flip);
  box(ctx, '#99f6e4', 11.4 + s * 0.5, 13.4, 1.3, 1.1);
  box(ctx, '#5eead4', 3.2 + r(4) * 3, 13.6, 1.2, 1.0);
}

function drawBoneJungle(ctx: Ctx, { r }: MotifInput): void {
  // Dense interlocking Qud-style jungle canopy clusters pierced by ivory bone-boughs
  const canopy = (cx: number, cy: number, k: number, bright: boolean) => {
    blob(ctx, '#12542b', cx, cy + 1.0 * k, 4.8 * k, 3.0 * k);
    blob(ctx, bright ? '#2aa34c' : '#1e823b', cx - 1.2 * k, cy - 0.4 * k, 3.4 * k, 2.4 * k);
    blob(ctx, bright ? '#2aa34c' : '#1e823b', cx + 1.6 * k, cy - 0.1 * k, 3.0 * k, 2.1 * k);
    curve(ctx, bright ? '#6ee787' : '#40bf65', 1.0, [cx - 3.0 * k, cy - 1.2 * k], [cx, cy - 3.2 * k], [cx + 3.0 * k, cy - 0.8 * k]);
  };
  const rib = (x: number, y: number, k: number, flip: number) => {
    curve(ctx, '#e2e8d5', 1.4 * k, [x, y], [x - flip * 1.4 * k, y - 3.4 * k], [x + flip * 0.8 * k, y - 6.2 * k]);
    curve(ctx, '#c4ccb6', 1.0 * k, [x - flip * 0.4 * k, y - 3.2 * k], [x + flip * 2.2 * k, y - 4.4 * k], [x + flip * 3.4 * k, y - 6.8 * k]);
  };
  const s = (r(0) - 0.5) * 2.8;
  const flip = r(1) < 0.5 ? 1 : -1;
  canopy(5.6 + s * 0.5, 5.6 + r(2) * 1.4, 0.92, true);
  canopy(17.8 - s * 0.5, 6.8 + r(3) * 1.4, 0.86, false);
  canopy(12.2 + s * 0.4, 13.4 + r(4) * 1.4, 1.02, true);
  canopy(5.4 - s * 0.4, 19.6, 0.86, false);
  canopy(18.4 + s * 0.4, 20.0, 0.9, true);
  rib(11.8 + s * 0.4, 17.0, 0.95, flip);
  if (r(5) < 0.65) rib(18.0 - s * 0.4, 11.4, 0.72, -flip);
}

function drawBananas(ctx: Ctx, { r }: MotifInput): void {
  // Overlapping sunlit palm-frond crowns with bright golden fruit clusters across tile edges
  const crown = (cx: number, cy: number, k: number, flip: number) => {
    curve(ctx, '#735a28', 1.3 * k, [cx - flip * 1.0 * k, cy + 5.2 * k], [cx - flip * 0.4 * k, cy + 2.4 * k], [cx, cy]);
    const fronds: ReadonlyArray<readonly [number, number, string]> = [
      [-6.2, 1.8, '#58941e'],
      [6.2, 1.8, '#467a17'],
      [-5.0, -3.0, '#92cc2b'],
      [5.0, -3.0, '#6aa822'],
      [0.4 * flip, -4.4, '#bef264'],
    ];
    for (const [dx, dy, col] of fronds) {
      curve(ctx, col, 1.6 * k, [cx, cy], [cx + dx * 0.55 * k, cy + (dy - 2.6) * k], [cx + dx * k, cy + dy * k]);
    }
    box(ctx, '#fde047', cx - 1.0 * k, cy + 0.6 * k, 1.4 * k, 2.2 * k);
    box(ctx, '#eab308', cx + 0.5 * k, cy + 0.9 * k, 1.1 * k, 1.8 * k);
  };
  const s = (r(0) - 0.5) * 2.6;
  const flip = r(1) < 0.5 ? 1 : -1;
  crown(6.4 + s * 0.5, 6.2 + r(2) * 1.4, 0.84, flip);
  crown(18.0 - s * 0.5, 8.6 + r(3) * 1.4, 0.8, -flip);
  crown(11.4 + s * 0.4, 16.8 + r(4) * 1.2, 0.94, flip);
}

function drawMarsh(ctx: Ctx, { r }: MotifInput): void {
  // Staggered luminous fungal caps on bare slate ground (no dark puddle ovals)
  const cap = (cx: number, base: number, k: number, hue: 'violet' | 'magenta' | 'teal') => {
    const body = hue === 'violet' ? '#8b5cf6' : hue === 'magenta' ? '#d946ef' : '#2dd4bf';
    const hi = hue === 'violet' ? '#c4b5fd' : hue === 'magenta' ? '#f5d0fe' : '#99f6e4';
    box(ctx, '#b8aec7', cx - 0.8 * k, base - 3.8 * k, 1.6 * k, 3.8 * k);
    dome(ctx, body, cx, base - 3.3 * k, 4.2 * k, 3.8 * k);
    dome(ctx, hi, cx - 0.8 * k, base - 4.0 * k, 2.3 * k, 2.1 * k);
    box(ctx, '#faf5ff', cx + 1.2 * k, base - 5.1 * k, 1.0 * k, 1.0 * k);
  };
  const s = (r(0) - 0.5) * 2.6;
  cap(6.2 + s * 0.5, 8.8 + r(1) * 1.6, 0.82, 'violet');
  cap(17.8 - s * 0.5, 10.2 + r(2) * 1.6, 0.78, 'magenta');
  cap(11.6 + s * 0.4, 17.8 + r(3) * 1.2, 0.96, r(4) < 0.7 ? 'violet' : 'magenta');
  cap(19.0 + s * 0.3, 21.8, 0.66, r(5) < 0.4 ? 'teal' : 'violet');
  box(ctx, '#e879f9', 3.4 + r(6) * 3, 18.8, 1.2, 1.2);
}

function drawKilns(ctx: Ctx, { r }: MotifInput): void {
  // Sprawling shattered masonry stubs, broken arches, and live cinder sparks across the tile
  const pillar = (x: number, base: number, h: number) => {
    box(ctx, '#9e533e', x, base - h, 2.6, h);
    box(ctx, '#df9374', x, base - h, 0.9, h);
    box(ctx, '#471d16', x, base - h * 0.5, 2.6, 0.7);
  };
  const kiln = (cx: number, base: number, k: number) => {
    dome(ctx, '#9e533e', cx, base, 4.4 * k, 6.2 * k);
    dome(ctx, '#df9374', cx - 1.0 * k, base, 2.0 * k, 4.8 * k);
    dome(ctx, '#0f2428', cx + 0.2 * k, base, 1.6 * k, 2.8 * k);
    dome(ctx, '#fb923c', cx + 0.2 * k, base, 0.9 * k, 1.5 * k);
  };
  const s = (r(0) - 0.5) * 2.4;
  if (r(1) < 0.5) {
    kiln(7.4 + s * 0.5, 10.4 + r(2) * 1.4, 0.95);
    pillar(16.2 - s * 0.4, 10.6, 6.6);
    pillar(19.8 - s * 0.4, 10.6, 4.4);
    pillar(4.2 + s * 0.3, 21.4, 6.8);
    line(ctx, '#c97458', 1.6, [[4.2 + s * 0.3, 15.2], [10.4 + s * 0.3, 15.2]]);
    kiln(17.2 + s * 0.4, 22.0, 0.84);
  } else {
    pillar(4.6 + s * 0.4, 10.2, 7.2);
    pillar(8.6 + s * 0.4, 10.2, 4.8);
    kiln(17.4 - s * 0.5, 11.2, 0.9);
    kiln(7.2 - s * 0.4, 21.8, 0.95);
    pillar(16.0 + s * 0.4, 21.6, 6.0);
    line(ctx, '#df9374', 1.3, [[14.6 + s * 0.4, 21.4], [21.6, 21.4]]);
  }
  box(ctx, '#fde047', 11.8 + r(3) * 4, 13.0 + r(4) * 4, 1.1, 1.1);
}

function drawMountains(ctx: Ctx, { mask, r }: MotifInput): void {
  // Qud-style interlocking stark snow-capped chevron peaks directly on the shared slate ground
  const mN = (mask & DIR_N) !== 0;
  const mE = (mask & DIR_E) !== 0;
  const mS = (mask & DIR_S) !== 0;
  const mW = (mask & DIR_W) !== 0;

  const peak = (cx: number, base: number, half: number, h: number, high: boolean) => {
    const top = base - h;
    // Subtle dark slate interior flank fading smoothly into the shared canvas
    poly(ctx, '#1b343b', [
      [cx - half, base],
      [cx, top],
      [cx + half, base],
    ]);
    poly(ctx, '#47626e', [
      [cx - half, base],
      [cx, top],
      [cx - half * 0.08, base],
    ]);
    // Stark crisp snow chevron (bright white on high range peaks, cool pale grey on foothills)
    const capH = h * (high ? 0.58 : 0.42);
    const capW = half * (high ? 0.58 : 0.46);
    poly(ctx, high ? '#f1f5f9' : '#b8cad4', [
      [cx, top],
      [cx - capW, top + capH],
      [cx - capW * 0.35, top + capH * 0.72],
      [cx + capW * 0.08, top + capH * 1.12],
      [cx + capW * 0.62, top + capH * 0.72],
      [cx + capW, top + capH],
    ]);
    line(ctx, high ? '#ffffff' : '#d5e3eb', high ? 1.1 : 0.9, [
      [cx - half, base],
      [cx, top],
      [cx + half, base],
    ]);
  };

  const s = (r(0) - 0.5) * 2.2;
  const inner = (mN || mS) && (mE || mW);
  // Top row peaks (crowd the northern edge when continuing north)
  peak(6.4 + s * 0.5, mN ? 9.8 : 11.4, 6.2, mN ? 8.2 : 6.6, mN || mW);
  peak(17.8 - s * 0.5, mN ? 10.2 : 11.8, 6.2, mN ? 8.4 : 6.4, mN || mE);
  // Mid-center interlocking peak
  peak(12.0 + s * 0.4, 16.4, 7.0, inner ? 9.6 : 8.4, true);
  // Lower shoulder peaks (crowd southern edge when continuing south, taper to foothills at range edge)
  peak(5.8 - s * 0.4, mS ? 23.4 : 21.8, 5.8, mS ? 7.8 : 5.4, mS || mW);
  peak(18.2 + s * 0.4, mS ? 23.4 : 21.6, 5.8, mS ? 7.6 : 5.4, mS || mE);
}

function drawRiverbank(ctx: Ctx, { r }: MotifInput): void {
  // Subtle reed strokes along open banks (waterways draw over the shared canvas in pass 2)
  for (let i = 0; i < 4; i++) {
    const rx = r(i) < 0.5 ? 1.2 + r(10 + i) * 3 : 19.6 + r(10 + i) * 3;
    const ry = 3 + r(20 + i) * 18;
    line(ctx, '#387d56', 0.9, [
      [rx, ry + 2.2],
      [rx + (r(30 + i) - 0.5) * 1.4, ry - 0.8],
    ]);
  }
}

function drawSettlementGround(ctx: Ctx, { r }: MotifInput): void {
  for (let i = 0; i < 4; i++) {
    box(ctx, '#5c6b61', 2 + r(i) * 20, 19.5 + r(10 + i) * 3, 1.4, 0.8);
  }
}

export const BIOME_MOTIFS: Record<OverworldBiome, Motif> = {
  salt_dunes: drawDunes,
  salt_canyons: drawCanyons,
  glass_steppe: drawGlass,
  brine_reef: drawReef,
  bone_jungle: drawBoneJungle,
  banana_grove: drawBananas,
  fungal_marshes: drawMarsh,
  kiln_ruins: drawKilns,
  mountains: drawMountains,
  river: drawRiverbank,
  settlement: drawSettlementGround,
};

// ---------------------------------------------------------------------------
// Settlement silhouettes, landmark emblems, historic sites
// ---------------------------------------------------------------------------
type Emblem = { accent: string; draw: (ctx: Ctx) => void };

export const SETTLEMENT_EMBLEMS: Record<SettlementId, Emblem> = {
  // Domed cistern behind a garden wall
  oakhaven: {
    accent: '#5cc8ee',
    draw: (ctx) => {
      dome(ctx, '#2a6f8c', 12, 16.5, 8, 11);
      dome(ctx, '#58b4d4', 9.8, 16.5, 4.2, 9.4);
      dome(ctx, '#2a6f8c', 11.2, 16.5, 3.6, 8.6);
      box(ctx, '#d8f4ff', 11.4, 2.6, 1.2, 3.2);
      dome(ctx, '#071a22', 12, 16.5, 2.4, 4.6);
      box(ctx, '#ffe08a', 11.3, 13.6, 1.4, 2.9);
      box(ctx, '#b39d74', 2, 16.5, 20, 3.6);
      for (let i = 0; i < 5; i++) box(ctx, '#d9c493', 2 + i * 4.4, 15.3, 2.4, 1.6);
      for (let i = 0; i < 4; i++) blob(ctx, '#6bb04a', 4.2 + i * 5.2, 20.8, 1.9, 1.3);
    },
  },
  // Fortified well-tower
  salt_well: {
    accent: '#f1dda0',
    draw: (ctx) => {
      box(ctx, '#8a774d', 2.5, 14, 19, 7);
      for (let i = 0; i < 5; i++) box(ctx, '#8a774d', 2.5 + i * 4.1, 12.4, 2.3, 1.8);
      box(ctx, '#d8c48c', 8, 4.5, 8, 16.5);
      box(ctx, '#8f7b50', 13, 4.5, 3, 16.5);
      for (let i = 0; i < 3; i++) box(ctx, '#f1e2b4', 7.2 + i * 3.5, 2.4, 2.5, 2.6);
      box(ctx, '#17110a', 10.8, 7.6, 1.6, 3);
      dome(ctx, '#17110a', 12, 21, 2.6, 5);
      blob(ctx, '#4cc3ee', 12, 20.3, 1.9, 1);
    },
  },
  // Stepped market canopies
  spindle_bazaar: {
    accent: '#f2a65a',
    draw: (ctx) => {
      const tier = (y: number, half: number, h: number) => {
        poly(ctx, '#c8503c', [
          [12 - half * 0.45, y],
          [12 + half * 0.45, y],
          [12 + half, y + h],
          [12 - half, y + h],
        ]);
        poly(ctx, '#f0d08a', [
          [12 - half * 0.14, y],
          [12 + half * 0.14, y],
          [12 + half * 0.32, y + h],
          [12 - half * 0.32, y + h],
        ]);
        box(ctx, '#7e2b22', 12 - half, y + h - 0.5, half * 2, 1);
      };
      box(ctx, '#3a241a', 5, 12, 14, 9);
      box(ctx, '#ffd98a', 7, 17.4, 2.6, 3.6);
      box(ctx, '#ffd98a', 14.4, 17.4, 2.6, 3.6);
      box(ctx, '#b08a5a', 2.8, 16.5, 1.1, 5);
      box(ctx, '#b08a5a', 20.1, 16.5, 1.1, 5);
      tier(12.5, 10.2, 4.2);
      tier(7.8, 7, 4);
      tier(3.6, 4, 3.6);
      line(ctx, '#f6e7bd', 0.8, [
        [12, 3.6],
        [12, 1],
      ]);
      poly(ctx, '#5cc8ee', [
        [12, 1],
        [15, 1.9],
        [12, 2.8],
      ]);
    },
  },
  // Frontier palisade and huts
  frontier_village: {
    accent: '#cfd98a',
    draw: (ctx) => {
      const hut = (x: number, y: number, k: number) => {
        box(ctx, '#7c5c36', x - 3.4 * k, y, 6.8 * k, 5 * k);
        poly(ctx, '#c9a35a', [
          [x - 5 * k, y + 0.6],
          [x, y - 5.4 * k],
          [x + 5 * k, y + 0.6],
        ]);
        poly(ctx, '#8d6c36', [
          [x, y - 5.4 * k],
          [x + 5 * k, y + 0.6],
          [x + 1 * k, y + 0.6],
        ]);
        box(ctx, '#ffcf6b', x - 0.9 * k, y + 1.8 * k, 1.8 * k, 2.6 * k);
      };
      curve(ctx, '#8b95986b', 1, [8, 5], [10.4, 3.6], [8.8, 1]);
      hut(8, 11.5, 1);
      hut(16.4, 13, 0.9);
      for (let i = 0; i < 8; i++) {
        const x = 1.8 + i * 2.65;
        poly(ctx, i % 2 ? '#9a7443' : '#b98f57', [
          [x, 22],
          [x, 16.6],
          [x + 1.05, 15],
          [x + 2.1, 16.6],
          [x + 2.1, 22],
        ]);
      }
      box(ctx, '#5f4526', 1.8, 18.4, 20.8, 0.9);
    },
  },
};

export const LANDMARK_EMBLEMS: Record<LandmarkId, Emblem> = {
  // Sunken iron shaft fed by rust pipes
  rust_wells: {
    accent: '#ff9a4d',
    draw: (ctx) => {
      line(ctx, '#b4521f', 3, [
        [1.5, 6],
        [7, 6],
        [7, 12],
      ]);
      line(ctx, '#b4521f', 3, [
        [22.5, 4.5],
        [17, 4.5],
        [17, 12],
      ]);
      line(ctx, '#f2934f', 0.9, [
        [1.5, 5.2],
        [7.6, 5.2],
      ]);
      line(ctx, '#f2934f', 0.9, [
        [22.5, 3.7],
        [16.4, 3.7],
      ]);
      box(ctx, '#e0712f', 5, 8.4, 4, 1.4);
      box(ctx, '#e0712f', 15, 7.6, 4, 1.4);
      blob(ctx, '#7c3514', 12, 16, 9.6, 5.8);
      ring(ctx, '#ff9a4d', 1.5, 12, 15.4, 9, 5);
      blob(ctx, '#080302', 12, 15.9, 6.8, 3.6);
      ring(ctx, '#8d431c', 0.8, 12, 17, 4.6, 2);
    },
  },
  // Chasm maw ringed in bioluminescence
  golgotha_pit: {
    accent: '#b6f03c',
    draw: (ctx) => {
      blob(ctx, '#2c4a0c', 12, 12.4, 10.6, 9.6);
      ring(ctx, '#b6f03c', 1.3, 12, 12.4, 10, 9);
      ring(ctx, '#6f9c22', 1.1, 12, 12.8, 7.6, 6.6);
      blob(ctx, '#020400', 12, 13.2, 6, 5);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.2;
        const c = Math.cos(a);
        const s = Math.sin(a);
        poly(ctx, '#eaf5c4', [
          [12 + c * 6.6 - s * 1.1, 13.2 + s * 5.6 + c * 1.1],
          [12 + c * 6.6 + s * 1.1, 13.2 + s * 5.6 - c * 1.1],
          [12 + c * 3.4, 13.2 + s * 2.8],
        ]);
      }
    },
  },
  // Needle spire breaking the cloud deck
  spindle_spire: {
    accent: '#7fd4ff',
    draw: (ctx) => {
      poly(ctx, '#2b4a5e', [
        [2, 23],
        [8, 16.5],
        [16, 16.5],
        [22, 23],
      ]);
      box(ctx, '#88b4ca', 1.5, 17.6, 7, 1.5);
      box(ctx, '#88b4ca', 15, 15.4, 7.5, 1.5);
      box(ctx, '#4f7a91', 3, 19.1, 5, 1);
      box(ctx, '#4f7a91', 16, 16.9, 5, 1);
      poly(ctx, '#eaf8ff', [
        [12, 0.4],
        [12, 23],
        [6.8, 23],
        [9.6, 9],
      ]);
      poly(ctx, '#4d8db2', [
        [12, 0.4],
        [14.4, 9],
        [17.2, 23],
        [12, 23],
      ]);
      box(ctx, '#123244', 9.2, 11.6, 5.6, 0.9);
      box(ctx, '#123244', 8.2, 17, 7.6, 0.9);
      box(ctx, '#7ff6ff', 11.1, 6, 1.8, 2.6);
    },
  },
  // Act III: a drowned intake, a ring of sluice teeth round dark water sinking out of sight
  deep_sump: {
    accent: '#4fd1c5',
    draw: (ctx) => {
      blob(ctx, '#123c3f', 12, 13, 10.4, 8.6);
      ring(ctx, '#2f7c7a', 1.4, 12, 13, 9.6, 7.8);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const c = Math.cos(a);
        const s = Math.sin(a);
        box(ctx, i % 2 ? '#6b7f80' : '#9fb4b5', 12 + c * 8.2 - 0.7, 13 + s * 6.6 - 0.7, 1.4, 1.4);
      }
      blob(ctx, '#0b2a2c', 12, 13.6, 6.6, 5.2);
      ring(ctx, '#4fd1c5', 0.9, 12, 13.6, 5.2, 4);
      ring(ctx, '#2a8f88', 0.7, 12, 14.1, 3.2, 2.4);
      blob(ctx, '#020809', 12, 14.4, 2.2, 1.6);
      line(ctx, '#9fb4b5', 1.1, [
        [3, 3],
        [8, 6.4],
      ]);
      line(ctx, '#9fb4b5', 1.1, [
        [21, 3],
        [16, 6.4],
      ]);
    },
  },
};

/** Gilded Ω sigil on an obelisk plinth, for charted Sultan Historic Sites. */
export const HISTORIC_SITE_EMBLEM: Emblem = {
  accent: '#ffd84a',
  draw: (ctx) => {
    poly(ctx, '#4d3a10', [
      [12, 0.8],
      [17.5, 5],
      [19, 20],
      [5, 20],
      [6.5, 5],
    ]);
    poly(ctx, '#2c2008', [
      [12, 0.8],
      [17.5, 5],
      [19, 20],
      [12, 20],
    ]);
    ctx.strokeStyle = '#ffe682';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(12, 10.6, 4.6, Math.PI * 0.68, Math.PI * 2.32);
    ctx.stroke();
    line(ctx, '#ffe682', 2, [
      [6.2, 16.6],
      [9.9, 16.6],
      [9.4, 14.2],
    ]);
    line(ctx, '#ffe682', 2, [
      [17.8, 16.6],
      [14.1, 16.6],
      [14.6, 14.2],
    ]);
    box(ctx, '#c9982a', 3, 20, 18, 1.5);
    box(ctx, '#8a6516', 1.8, 21.5, 20.4, 1.5);
  },
};

// ---------------------------------------------------------------------------
// Caravan tracks (purely visual)
// ---------------------------------------------------------------------------
const TRACK_COST: Partial<Record<OverworldBiome, number>> = { mountains: 9, river: 7, salt_canyons: 4, brine_reef: 4 };

/** Cheapest walk between two cells over terrain cost plus hashed jitter. Returns tile indices, ends included. */
export function findCaravanTrack(
  tiles: readonly OverworldTile[],
  cols: number,
  rows: number,
  from: number,
  to: number,
  seed: number
): number[] {
  const n = cols * rows;
  const dist = new Float64Array(n).fill(Infinity);
  const prev = new Int32Array(n).fill(-1);
  const done = new Uint8Array(n);
  dist[from] = 0;
  for (;;) {
    let cur = -1;
    for (let i = 0; i < n; i++) if (!done[i] && dist[i] < Infinity && (cur < 0 || dist[i] < dist[cur])) cur = i;
    if (cur < 0 || cur === to) break;
    done[cur] = 1;
    const cx = cur % cols;
    const cy = (cur / cols) | 0;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = cx + dx;
        const ny = cy + dy;
        if ((!dx && !dy) || nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
        const ni = ny * cols + nx;
        if (done[ni]) continue;
        const step = ((TRACK_COST[tiles[ni].biome] ?? 2) + hashUnit(nx, ny, seed ^ 0x7ac) * 1.5) * (dx && dy ? 1.35 : 1);
        if (dist[cur] + step < dist[ni]) {
          dist[ni] = dist[cur] + step;
          prev[ni] = cur;
        }
      }
    }
  }
  if (from !== to && prev[to] < 0) return [];
  const path: number[] = [];
  for (let c = to; c >= 0; c = prev[c]) path.push(c);
  return path.reverse();
}

/** Roads from the cistern town to every other settlement. */
export function getCaravanTracks(tiles: readonly OverworldTile[], cols: number, rows: number, seed: number): number[][] {
  const towns = tiles.filter((t) => t.biome === 'settlement');
  const hub = towns.find((t) => t.settlementId === 'oakhaven') ?? towns[0];
  if (!hub) return [];
  return towns
    .filter((t) => t !== hub)
    .map((t) => findCaravanTrack(tiles, cols, rows, hub.y * cols + hub.x, t.y * cols + t.x, seed))
    .filter((p) => p.length > 1);
}

// ---------------------------------------------------------------------------
// Map composition
// ---------------------------------------------------------------------------
export interface OverworldArtView {
  tiles: readonly OverworldTile[];
  cols: number;
  rows: number;
  /** Backing-store size in device pixels. */
  width: number;
  height: number;
  seed: number;
}

/** Shade laid over overworld tiles the pilgrim has not walked. Terrain shows through; nothing secret is drawn. */
export const UNWALKED_WASH = 'rgba(7, 17, 21, 0.18)';

/** True once a Sultan site has been charted or walked; until then it must not show on the map. */
export function isSiteCharted(t: OverworldTile): boolean {
  return typeof t.historicSiteSultanIdx === 'number' && Boolean(t.historicSiteRevealed || t.visited);
}

/** Everything that changes the terrain layer, so callers can cache it between hovers and turns. */
export function getOverworldArtKey(v: OverworldArtView): string {
  let bits = '';
  // Landmarks count too: the Deep Sump is charted mid-run (Act III).
  for (const t of v.tiles) bits += (t.visited ? 1 : 0) + (isSiteCharted(t) ? 2 : 0) + (t.landmarkId ? 4 : 0);
  return `${v.width}x${v.height}:${v.seed}:${bits}`;
}

/** Whole-pixel tile rect, so neighbouring cells always share an exact edge. */
export function tilePixelRect(
  v: Pick<OverworldArtView, 'cols' | 'rows' | 'width' | 'height'>,
  x: number,
  y: number
): [number, number, number, number] {
  const x0 = Math.round((x * v.width) / v.cols);
  const y0 = Math.round((y * v.height) / v.rows);
  return [x0, y0, Math.round(((x + 1) * v.width) / v.cols) - x0, Math.round(((y + 1) * v.height) / v.rows) - y0];
}

function enterTile(ctx: Ctx, v: OverworldArtView, x: number, y: number): void {
  const [px, py, w, h] = tilePixelRect(v, x, y);
  ctx.setTransform(w / ART_UNITS, 0, 0, h / ART_UNITS, px, py);
}

function drawCornerTicks(ctx: Ctx, color: string, width: number, len: number): void {
  const a = 0.6;
  const b = ART_UNITS - 0.6;
  for (const [cx, cy, sx, sy] of [
    [a, a, 1, 1],
    [b, a, -1, 1],
    [b, b, -1, -1],
    [a, b, 1, -1],
  ] as const) {
    line(ctx, color, width, [
      [cx + sx * len, cy],
      [cx, cy],
      [cx, cy + sy * len],
    ]);
  }
}

function drawEmblem(ctx: Ctx, emblem: Emblem, charted: boolean): void {
  // Soft inset halo matching the shared slate canvas instead of a harsh black square cutout
  blob(ctx, 'rgba(7, 18, 22, 0.86)', 12, 12.2, 10.6, 10.6);
  ctx.globalAlpha = charted ? 1 : 0.84;
  emblem.draw(ctx);
  drawCornerTicks(ctx, emblem.accent, 1.2, 4.2);
  ctx.globalAlpha = 1;
}

/** Where a channel crosses a shared edge. Keyed on the edge, so both tiles agree. */
function channelPort(x: number, y: number, dir: number, seed: number): Pt {
  const off = (ex: number, ey: number, salt: number) => 12 + (hashUnit(ex, ey, seed ^ salt) - 0.5) * 6;
  if (dir === DIR_N) return [off(x, y, 0x11), 0];
  if (dir === DIR_S) return [off(x, y + 1, 0x11), 24];
  if (dir === DIR_W) return [0, off(x, y, 0x22)];
  return [24, off(x + 1, y, 0x22)];
}

/**
 * Connectivity test for water. Counts a town the river runs through (Oakhaven straddles it in some worlds),
 * so the channel flows in one side and out the other instead of breaking.
 */
export function makeChannelTest(
  tiles: readonly OverworldTile[],
  cols: number,
  rows: number
): (x: number, y: number) => boolean {
  const river = (x: number, y: number) => x >= 0 && y >= 0 && x < cols && y < rows && tiles[y * cols + x].biome === 'river';
  const riverNear = (x: number, y: number) => river(x - 1, y) || river(x, y) || river(x + 1, y);
  return (x, y) =>
    river(x, y) || (tiles[y * cols + x].biome === 'settlement' && riverNear(x, y - 1) && riverNear(x, y + 1));
}

function drawWaterways(ctx: Ctx, v: OverworldArtView): void {
  const isWater = makeChannelTest(v.tiles, v.cols, v.rows);
  const cells = v.tiles
    .filter((t) => t.biome === 'river')
    .map((t) => {
      const card = cardinalMask(t.x, t.y, v.cols, v.rows, isWater);
      const diag = diagonalMask(t.x, t.y, v.cols, v.rows, isWater);
      const ports: Pt[] = [];
      for (const d of [DIR_N, DIR_E, DIR_S, DIR_W]) if (card & d) ports.push(channelPort(t.x, t.y, d, v.seed));
      const links = cornerLinks(card, diag);
      for (const [bit, , cx, cy] of CORNERS) if (links & bit) ports.push([cx, cy]);
      if (t.y === 0) ports.push([12, 0]);
      if (t.y === v.rows - 1) ports.push([12, 24]);
      const hub: Pt = [
        12 + (hashUnit(t.x, t.y, v.seed ^ 0x33) - 0.5) * 5,
        12 + (hashUnit(t.x, t.y, v.seed ^ 0x44) - 0.5) * 5,
      ];
      return { t, ports, hub, solid: filledCorners(card, diag) };
    });

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // Qud-grade cobalt-cerulean waterways that cut vibrantly across the slate canvas
  for (const [color, width] of [
    ['#0d4278', 15],
    ['#1564b8', 11.2],
    ['#2185e6', 6.4],
  ] as const) {
    for (const c of cells) {
      enterTile(ctx, v, c.t.x, c.t.y);
      for (const [bit, , cx, cy] of CORNERS) {
        if (c.solid & bit) box(ctx, color, Math.min(cx, 12), Math.min(cy, 12), 12, 12);
      }
      if (c.ports.length === 2) curve(ctx, color, width, c.ports[0], c.hub, c.ports[1]);
      else if (c.ports.length === 0) blob(ctx, color, c.hub[0], c.hub[1], width * 0.75, width * 0.6);
      else for (const p of c.ports) line(ctx, color, width, [p, c.hub]);
    }
  }
  ctx.lineCap = 'butt';
  for (const c of cells) {
    enterTile(ctx, v, c.t.x, c.t.y);
    const r = (n: number) => hashUnit(c.t.x * 31 + n, c.t.y * 17 + n, v.seed ^ 0x55);
    const open = c.solid === 15;
    for (let i = 0; i < (open ? 3 : 2); i++) {
      const wx = open ? 4 + r(i) * 14 : c.hub[0] - 1.5 + (r(i) - 0.5) * 2.4;
      const wy = open ? 4 + i * 7 + r(10 + i) * 3 : c.hub[1] - 1.5 + i * 3.2;
      curve(ctx, i === 0 ? '#bae6fd' : '#60b6f7', 0.9, [wx - 2.4, wy], [wx, wy - 1.8], [wx + 2.4, wy]);
    }
  }
}

function drawCaravanTracks(ctx: Ctx, v: OverworldArtView): void {
  const walkable = (t: OverworldTile) => t.biome !== 'river' && t.biome !== 'mountains';
  for (const track of getCaravanTracks(v.tiles, v.cols, v.rows, v.seed)) {
    for (let i = 0; i + 1 < track.length; i++) {
      const a = v.tiles[track[i]];
      const b = v.tiles[track[i + 1]];
      for (let s = 0; s < 5; s++) {
        const f = s / 5;
        if (!walkable(f < 0.5 ? a : b)) continue;
        enterTile(ctx, v, a.x, a.y);
        box(ctx, '#e0c780', 11.1 + (b.x - a.x) * 24 * f, 11.1 + (b.y - a.y) * 24 * f, 1.8, 1.8);
      }
    }
  }
}

/** The terrain layer: one pass per stage, each tile painted once per stage. Leaves the transform reset. */
export function drawOverworldTerrain(ctx: Ctx, v: OverworldArtView): void {
  ctx.save();
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'miter';
  const at = (x: number, y: number) => v.tiles[y * v.cols + x];

  // Unified slate-teal backing fills the entire map so zero rectangular biome seams ever appear
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = QUD_MAP_GROUND;
  ctx.fillRect(0, 0, v.width, v.height);

  for (const t of v.tiles) {
    enterTile(ctx, v, t.x, t.y);
    BIOME_MOTIFS[t.biome](ctx, {
      x: t.x,
      y: t.y,
      seed: v.seed,
      mask: cardinalMask(t.x, t.y, v.cols, v.rows, (x, y) => at(x, y).biome === t.biome),
      r: (n) => hashUnit(t.x * 41 + n * 7, t.y * 23 + n * 3, v.seed),
    });
  }

  drawWaterways(ctx, v);
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'miter';
  drawCaravanTracks(ctx, v);

  // Subtle wash over unwalked ground so the full continent remains legible while walked space pops
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = UNWALKED_WASH;
  for (const t of v.tiles) {
    if (t.visited) continue;
    const [px, py, w, h] = tilePixelRect(v, t.x, t.y);
    ctx.fillRect(px, py, w, h);
  }

  for (const t of v.tiles) {
    const emblem = isSiteCharted(t)
      ? HISTORIC_SITE_EMBLEM
      : t.landmarkId
        ? LANDMARK_EMBLEMS[t.landmarkId]
        : t.biome === 'settlement'
          ? SETTLEMENT_EMBLEMS[t.settlementId ?? 'frontier_village']
          : null;
    if (!emblem) continue;
    enterTile(ctx, v, t.x, t.y);
    drawEmblem(ctx, emblem, t.visited);
  }

  // Crisp survey frontier line wherever walked ground meets unwalked ground
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const lw = Math.max(1, Math.round(v.width / v.cols / 22));
  ctx.fillStyle = '#588994';
  for (const t of v.tiles) {
    if (!t.visited) continue;
    const [px, py, w, h] = tilePixelRect(v, t.x, t.y);
    if (t.y > 0 && !at(t.x, t.y - 1).visited) ctx.fillRect(px, py, w, lw);
    if (t.y < v.rows - 1 && !at(t.x, t.y + 1).visited) ctx.fillRect(px, py + h - lw, w, lw);
    if (t.x > 0 && !at(t.x - 1, t.y).visited) ctx.fillRect(px, py, lw, h);
    if (t.x < v.cols - 1 && !at(t.x + 1, t.y).visited) ctx.fillRect(px + w - lw, py, lw, h);
  }
  ctx.restore();
}

/** Hover bracket and the pilgrim's own tile, drawn over the cached terrain layer. */
export function drawOverworldMarkers(
  ctx: Ctx,
  v: OverworldArtView,
  here: { x: number; y: number },
  hover: { x: number; y: number } | null,
  quests: ReadonlyArray<{ x: number; y: number; isMain: boolean; ready: boolean }> = []
): void {
  ctx.save();
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'miter';
  // Phase 20: a pennant per marked quest tile. Gold is the main quest, teal is other work, and a
  // green tag means going there finishes it. Main quest last, so it wins a shared tile.
  for (const m of [...quests].sort((a, b) => Number(a.isMain) - Number(b.isMain))) {
    if (m.x === here.x && m.y === here.y) continue;
    enterTile(ctx, v, m.x, m.y);
    const cloth = m.isMain ? '#fde047' : '#5eead4';
    ctx.strokeStyle = cloth;
    ctx.lineWidth = 1.4;
    ctx.strokeRect(0.7, 0.7, ART_UNITS - 1.4, ART_UNITS - 1.4);
    box(ctx, '#05080c', 14, 0, 10, 13);
    box(ctx, '#e7dcc0', 15.2, 1.4, 1.4, 11);
    ctx.fillStyle = cloth;
    ctx.beginPath();
    ctx.moveTo(16.6, 2);
    ctx.lineTo(23, 4.8);
    ctx.lineTo(16.6, 7.6);
    ctx.closePath();
    ctx.fill();
    if (m.ready) box(ctx, '#4ade80', 18.4, 8.8, 3.4, 3.4);
  }
  if (hover && (hover.x !== here.x || hover.y !== here.y)) {
    enterTile(ctx, v, hover.x, hover.y);
    box(ctx, 'rgba(94, 234, 212, 0.12)', 0, 0, ART_UNITS, ART_UNITS);
    drawCornerTicks(ctx, '#5eead4', 1.8, 7);
  }
  enterTile(ctx, v, here.x, here.y);
  box(ctx, 'rgba(6, 8, 8, 0.78)', 0, 0, ART_UNITS, ART_UNITS);
  box(ctx, 'rgba(253, 224, 71, 0.14)', 0, 0, ART_UNITS, ART_UNITS);
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, ART_UNITS - 2, ART_UNITS - 2);
  // Vector pilgrim crest: compass ticks + hooded silhouette + bright lantern core
  line(ctx, '#ca8a04', 1.2, [[12, 2.2], [12, 4.8]]);
  line(ctx, '#ca8a04', 1.2, [[12, 19.2], [12, 21.8]]);
  line(ctx, '#ca8a04', 1.2, [[2.2, 12], [4.8, 12]]);
  line(ctx, '#ca8a04', 1.2, [[19.2, 12], [21.8, 12]]);
  poly(ctx, '#fde047', [
    [12, 4.4],
    [15.4, 8.6],
    [14.2, 11.4],
    [17.8, 19.2],
    [13.4, 17.4],
    [12, 19.4],
    [10.6, 17.4],
    [6.2, 19.2],
    [9.8, 11.4],
    [8.6, 8.6],
  ]);
  poly(ctx, '#070c10', [
    [12, 6.8],
    [13.7, 9.2],
    [12, 11.2],
    [10.3, 9.2],
  ]);
  poly(ctx, '#fefce8', [
    [12, 7.7],
    [13.0, 9.2],
    [12, 10.4],
    [11.0, 9.2],
  ]);
  ctx.restore();
}
