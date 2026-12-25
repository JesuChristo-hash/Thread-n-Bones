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
  /** Horizontal scale that keeps upright things their true shape on a tile wider than it is tall. */
  squash: number;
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
  // Loose, wind-drifted salt ripples with wide independent jitter and occasional gaps so rows dissolve
  const wave = (x: number, y: number, w: number, amp: number, bright: boolean) => {
    ctx.strokeStyle = bright ? '#dce3d6' : '#8d9b8f';
    ctx.lineWidth = bright ? 1.5 : 1.1;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.5, y);
    ctx.quadraticCurveTo(x - w * 0.25, y - amp, x, y);
    ctx.quadraticCurveTo(x + w * 0.25, y + amp, x + w * 0.5, y);
    ctx.stroke();
  };

  const slots: ReadonlyArray<readonly [number, number, number]> = [
    [6.5, 5.2, 0.85],
    [17.5, 7.2, 0.78],
    [11.8, 12.6, 0.88],
    [6.2, 18.8, 0.8],
    [17.8, 19.6, 0.76],
  ];
  let drawn = 0;
  for (let i = 0; i < slots.length; i++) {
    const [bx, by, chance] = slots[i];
    if (r(i) > chance && !(i >= 3 && drawn < 3)) continue;
    const cx = Math.max(2.6, Math.min(21.4, bx + (r(5 + i) - 0.5) * 8.2));
    const cy = Math.max(3.2, Math.min(21.2, by + (r(10 + i) - 0.5) * 6.4));
    const w = 6.6 + r(15 + i) * 5.6;
    const amp = 1.5 + r(20 + i) * 1.2;
    wave(cx, cy, w, amp, r(25 + i) < 0.56);
    drawn++;
  }
  const flecks = 2 + (r(30) < 0.5 ? 1 : 0);
  for (let i = 0; i < flecks; i++) {
    box(ctx, '#b9c9be', 1.8 + r(31 + i) * 20.4, 1.8 + r(35 + i) * 20.4, 1.0, 1.0);
  }
}

function drawCanyons(ctx: Ctx, { r }: MotifInput): void {
  // Staggered flat-topped mesa brackets with wide independent shifts and varied scale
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

  const slots: ReadonlyArray<readonly [number, number, number]> = [
    [6.8, 7.6, 0.84],
    [17.4, 9.4, 0.78],
    [11.6, 15.6, 0.86],
    [6.4, 21.6, 0.76],
    [17.8, 21.8, 0.74],
  ];
  let drawn = 0;
  for (let i = 0; i < slots.length; i++) {
    const [bx, by, chance] = slots[i];
    if (r(i) > chance && !(i >= 3 && drawn < 3)) continue;
    const w = 7.4 + r(5 + i) * 4.4;
    const h = 2.6 + r(10 + i) * 1.8;
    const cx = Math.max(w * 0.42, Math.min(24 - w * 0.42, bx + (r(15 + i) - 0.5) * 7.6));
    const cy = Math.max(h + 1.8, Math.min(22.8, by + (r(20 + i) - 0.5) * 6.0));
    mesa(cx, cy, w, h, r(25 + i) < 0.55);
    drawn++;
  }
}

function drawGlass(ctx: Ctx, { r }: MotifInput): void {
  // Wind-swept crystalline prism streaks scattered freely across the tile without row alignment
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

  const palettes: ReadonlyArray<readonly [string, string]> = [
    ['#2d9da8', '#a5f3fc'],
    ['#38bdf8', '#f0fdfa'],
    ['#d99b38', '#fef08a'],
    ['#c4832b', '#fde68a'],
  ];
  const slots: ReadonlyArray<readonly [number, number, number]> = [
    [6.2, 6.4, 0.84],
    [17.6, 7.0, 0.8],
    [11.8, 13.6, 0.88],
    [5.8, 19.2, 0.78],
    [18.2, 18.8, 0.78],
  ];
  let drawn = 0;
  for (let i = 0; i < slots.length; i++) {
    const [bx, by, chance] = slots[i];
    if (r(i) > chance && !(i >= 3 && drawn < 3)) continue;
    const cx = Math.max(3.0, Math.min(21.0, bx + (r(5 + i) - 0.5) * 7.8));
    const cy = Math.max(3.2, Math.min(20.8, by + (r(10 + i) - 0.5) * 6.8));
    const len = 5.2 + r(15 + i) * 4.8;
    const [col, core] = palettes[Math.floor(r(20 + i) * palettes.length)];
    slash(cx, cy, len, col, core);
    drawn++;
  }
  if (r(26) < 0.78) {
    const gx = 3.2 + r(27) * 17.6;
    const gy = 3.2 + r(28) * 17.6;
    const tint = r(29) < 0.5 ? '#a5f3fc' : '#fde68a';
    line(ctx, tint, 0.8, [[gx - 2.0, gy], [gx + 2.0, gy]]);
    line(ctx, tint, 0.8, [[gx, gy - 2.0], [gx, gy + 2.0]]);
  }
}

function drawReef(ctx: Ctx, { r }: MotifInput): void {
  // Varied tide ripples and asynchronous coral polyps so coastal shelves don't line up in rows
  const ripple = (cx: number, cy: number, rx: number, ry: number) => {
    ring(ctx, '#2dd4bf', 1.1, cx, cy, rx, ry);
    ring(ctx, '#99f6e4', 0.7, cx - 0.3, cy - 0.1, rx * 0.52, ry * 0.48);
  };
  const polyp = (x: number, y: number, h: number, flip: number) => {
    line(ctx, '#e07a68', 1.5, [[x, y], [x + flip * 0.6, y - h]]);
    line(ctx, '#e07a68', 1.2, [[x + flip * 0.2, y - h * 0.4], [x + flip * 2.8, y - h * 0.78]]);
    line(ctx, '#b8544b', 1.1, [[x + flip * 0.1, y - h * 0.5], [x - flip * 2.4, y - h * 0.82]]);
    box(ctx, '#ffd2c4', x + flip * 0.6 - 0.7, y - h - 0.7, 1.4, 1.3);
    box(ctx, '#ffd2c4', x + flip * 2.8 - 0.6, y - h * 0.78 - 0.6, 1.2, 1.2);
  };
  const flip = r(0) < 0.5 ? 1 : -1;
  const rx1 = 5.0 + r(1) * 14.0;
  const ry1 = 13.5 + r(2) * 7.5;
  ripple(rx1, ry1, 4.6 + r(3) * 2.2, 2.0 + r(4) * 1.0);
  if (r(5) < 0.68) {
    const rx2 = rx1 > 12 ? 4.5 + r(6) * 6.5 : 13.0 + r(6) * 6.5;
    ripple(rx2, 4.5 + r(7) * 6.0, 3.6 + r(8) * 1.6, 1.7 + r(9) * 0.7);
  }
  const px1 = rx1 > 12 ? 4.5 + r(10) * 6.0 : 13.5 + r(10) * 6.0;
  polyp(px1, 9.5 + r(11) * 5.0, 5.8 + r(12) * 2.0, flip);
  if (r(13) < 0.6) {
    polyp(4.5 + r(14) * 15.0, 17.5 + r(15) * 4.5, 4.8 + r(16) * 1.8, -flip);
  }
  box(ctx, '#99f6e4', 3 + r(17) * 18, 3 + r(18) * 18, 1.2, 1.1);
}

/** Draws something upright about its own centre line, so a wide tile spaces things out without fattening them. */
function upright(ctx: Ctx, squash: number, cx: number, draw: () => void): void {
  ctx.save();
  ctx.translate(cx, 0);
  ctx.scale(squash, 1);
  ctx.translate(-cx, 0);
  draw();
  ctx.restore();
}

/**
 * One bone tree, painted from the ground up so it reads as a single thing: shaded undersides, then an ivory
 * trunk forking into limbs, then a leaf crown seated over the end of every limb. No limb is painted after
 * the leaves, so nothing ever floats behind or beside its own branches.
 */
function boneTree(ctx: Ctx, squash: number, x: number, base: number, h: number, lean: number, bright: boolean): void {
  ctx.save();
  ctx.translate(x, base);
  ctx.scale(squash, 1);
  const forkX = lean * h * 0.08;
  const forkY = -h * 0.4;
  // Limb ends, and the leaf mass each one carries: left, right, then the crown over both
  const crowns: ReadonlyArray<readonly [number, number, number, number]> = [
    [forkX - h * 0.36, -h * 0.6, h * 0.33, h * 0.2],
    [forkX + h * 0.37, -h * 0.64, h * 0.31, h * 0.2],
    [forkX + lean * h * 0.06, -h * 0.84, h * 0.4, h * 0.25],
  ];
  blob(ctx, '#0a1a1c', 0, 0.2, h * 0.3, h * 0.07);
  for (const [cx, cy, rx, ry] of crowns) blob(ctx, '#0d4724', cx, cy + ry * 0.4, rx, ry);
  curve(ctx, '#cfd6c1', h * 0.15, [0, 0], [-lean * h * 0.07, forkY * 0.55], [forkX, forkY]);
  for (const [cx, cy] of crowns) curve(ctx, '#e8ecda', h * 0.1, [forkX, forkY + h * 0.05], [(forkX + cx) / 2, cy + h * 0.17], [cx, cy]);
  line(ctx, '#f5f7ec', h * 0.06, [[-h * 0.04, -0.4], [forkX - h * 0.04, forkY]]);
  const leaf = bright ? '#2a9a49' : '#1c7a3a';
  const lit = bright ? '#5fd97c' : '#38ab5a';
  for (const [cx, cy, rx, ry] of crowns) {
    blob(ctx, leaf, cx, cy - ry * 0.12, rx * 0.95, ry * 0.86);
    blob(ctx, lit, cx - rx * 0.2, cy - ry * 0.45, rx * 0.5, ry * 0.32);
  }
  ctx.restore();
}

function drawBoneJungle(ctx: Ctx, { r, squash }: MotifInput): void {
  // Two or three trees a tile, back to front, so nearer crowns overlap the trunks behind them
  const side = r(0) < 0.5 ? 1 : -1;
  const tree = (x: number, base: number, h: number, n: number) =>
    boneTree(ctx, squash, x, base, h, r(n) < 0.5 ? 1 : -1, r(n + 1) < 0.6);
  tree(12 - side * 5.6 + (r(1) - 0.5) * 3, 12.6 + r(2) * 1.6, 11.6 + r(3) * 1.8, 4);
  if (squash < 0.85 || r(6) < 0.6) tree(12 + side * 6.4 + (r(7) - 0.5) * 2.4, 14.6 + r(8) * 2, 10 + r(9) * 1.6, 10);
  tree(12 + side * 2 + (r(12) - 0.5) * 5, 22 + r(13) * 1.4, 13 + r(14) * 2, 15);
}

function drawBananas(ctx: Ctx, { r, squash }: MotifInput): void {
  // Varied 2-3 palm crowns with enforced minimum center spacing so fronds never blur into one bush
  const crown = (cx: number, cy: number, k: number, flip: number) => upright(ctx, squash, cx, () => {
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
  });

  const MIN_GAP = 9.0;
  const placed: Array<readonly [number, number]> = [];
  const fits = (cx: number, cy: number) =>
    placed.every(([px, py]) => Math.hypot(cx - px, cy - py) >= MIN_GAP);

  const flip = r(0) < 0.5 ? 1 : -1;
  const diag = r(1) < 0.5;
  const c1x = (diag ? 6.2 : 17.2) + (r(2) - 0.5) * 3.6;
  const c1y = 6.6 + (r(3) - 0.5) * 3.0;
  placed.push([c1x, c1y]);
  crown(c1x, c1y, 0.78 + r(4) * 0.22, flip);

  const c2x = (diag ? 17.0 : 6.6) + (r(5) - 0.5) * 3.6;
  const c2y = 16.4 + (r(6) - 0.5) * 3.0;
  if (fits(c2x, c2y)) {
    placed.push([c2x, c2y]);
    crown(c2x, c2y, 0.8 + r(7) * 0.22, -flip);
  }

  // Optional 3rd palm tries the two open quadrants and only lands if it clears MIN_GAP
  if (r(8) < 0.62) {
    const altCorners: ReadonlyArray<readonly [number, number]> = diag
      ? [[17.6, 6.2], [6.2, 16.8]]
      : [[6.2, 6.4], [17.4, 16.8]];
    const start = r(9) < 0.5 ? 0 : 1;
    for (let t = 0; t < 2; t++) {
      const [bx, by] = altCorners[(start + t) & 1];
      const cx = Math.max(4.4, Math.min(19.6, bx + (r(10 + t) - 0.5) * 3.4));
      const cy = Math.max(4.6, Math.min(18.0, by + (r(12 + t) - 0.5) * 3.2));
      if (fits(cx, cy)) {
        placed.push([cx, cy]);
        crown(cx, cy, 0.68 + r(14) * 0.16, t === 0 ? flip : -flip);
        break;
      }
    }
  }
}

function drawMarsh(ctx: Ctx, { r, squash }: MotifInput): void {
  // Organic clusters of 2-4 fungal caps with wide jitter and occasional open clearings
  const cap = (cx: number, base: number, k: number, hue: 'violet' | 'magenta' | 'teal') => upright(ctx, squash, cx, () => {
    const body = hue === 'violet' ? '#8b5cf6' : hue === 'magenta' ? '#d946ef' : '#2dd4bf';
    const hi = hue === 'violet' ? '#c4b5fd' : hue === 'magenta' ? '#f5d0fe' : '#99f6e4';
    box(ctx, '#b8aec7', cx - 0.8 * k, base - 3.8 * k, 1.6 * k, 3.8 * k);
    dome(ctx, body, cx, base - 3.3 * k, 4.2 * k, 3.8 * k);
    dome(ctx, hi, cx - 0.8 * k, base - 4.0 * k, 2.3 * k, 2.1 * k);
    box(ctx, '#faf5ff', cx + 1.2 * k, base - 5.1 * k, 1.0 * k, 1.0 * k);
  });
  const pickHue = (roll: number): 'violet' | 'magenta' | 'teal' =>
    roll < 0.54 ? 'violet' : roll < 0.88 ? 'magenta' : 'teal';

  // Four loose quadrants; drop 1-2 per tile so caps never align into horizontal stripes
  const slots: ReadonlyArray<readonly [number, number, number]> = [
    [6.4, 8.6, 0.8],
    [17.4, 9.6, 0.74],
    [8.2, 18.8, 0.86],
    [17.6, 19.8, 0.7],
  ];
  let drawn = 0;
  for (let i = 0; i < slots.length; i++) {
    const [bx, by, chance] = slots[i];
    if (r(i) > chance && !(i === 3 && drawn < 2)) continue;
    const cx = Math.max(3.6, Math.min(20.4, bx + (r(4 + i) - 0.5) * 6.8));
    const cy = Math.max(6.8, Math.min(22.6, by + (r(8 + i) - 0.5) * 6.0));
    const k = 0.64 + r(12 + i) * 0.52;
    cap(cx, cy, k, pickHue(r(16 + i)));
    drawn++;
  }
  if (r(20) < 0.7) {
    box(ctx, '#e879f9', 3 + r(21) * 18, 3 + r(22) * 18, 1.2, 1.2);
  }
}

function drawKilns(ctx: Ctx, { r }: MotifInput): void {
  // Heavier brick-kiln silhouettes, stepped walls, and broken arches with loose asymmetric placement
  const pillar = (x: number, base: number, h: number, w = 3.2) => {
    box(ctx, '#9e533e', x, base - h, w, h);
    box(ctx, '#df9374', x, base - h, 1.1, h);
    box(ctx, '#471d16', x, base - h * 0.48, w, 0.8);
    if (h > 6.5) box(ctx, '#471d16', x, base - h * 0.78, w, 0.7);
  };
  const kiln = (cx: number, base: number, k: number) => {
    dome(ctx, '#9e533e', cx, base, 5.4 * k, 7.6 * k);
    dome(ctx, '#df9374', cx - 1.2 * k, base, 2.5 * k, 6.0 * k);
    line(ctx, '#471d16', 0.8, [[cx - 4.2 * k, base - 3.6 * k], [cx + 4.2 * k, base - 3.6 * k]]);
    dome(ctx, '#0f2428', cx + 0.2 * k, base, 2.0 * k, 3.4 * k);
    dome(ctx, '#fb923c', cx + 0.2 * k, base, 1.2 * k, 1.9 * k);
  };
  const arch = (x: number, base: number, span: number, h: number) => {
    pillar(x, base, h, 3.1);
    pillar(x + span, base, h * (0.68 + r(14) * 0.28), 3.0);
    box(ctx, '#9e533e', x, base - h, span + 1.8, 2.1);
    box(ctx, '#df9374', x, base - h, span + 1.4, 0.8);
  };
  const wallStub = (x: number, base: number, w: number, h: number) => {
    box(ctx, '#7d3d2c', x, base - h, w, h);
    box(ctx, '#c97458', x, base - h, w * 0.7, 1.1);
    box(ctx, '#471d16', x + w * 0.45, base - h, 0.8, h);
  };

  const layout = r(0);
  const jx = (r(1) - 0.5) * 5.0;
  const jy = (r(2) - 0.5) * 4.4;

  if (layout < 0.28) {
    // Broad beehive kiln + flanking stepped wall and broken chimney
    const kx = Math.max(6.2, Math.min(17.8, 10.4 + jx));
    const ky = Math.max(12.0, Math.min(20.6, 15.8 + jy));
    kiln(kx, ky, 1.05 + r(3) * 0.2);
    const px = kx > 12 ? 2.8 + r(4) * 3.8 : 16.6 + r(4) * 3.6;
    pillar(px, 11.2 + r(5) * 9.5, 6.4 + r(6) * 3.4);
    wallStub(kx > 12 ? 3.2 + r(7) * 4.5 : 13.8 + r(7) * 4.2, ky > 15 ? 8.8 + r(8) * 2.5 : 22.0, 5.8, 2.8);
  } else if (layout < 0.56) {
    // Wide lintel archway + companion kiln dome
    const ax = 3.2 + r(3) * 6.4;
    const ay = 11.8 + r(4) * 9.4;
    arch(ax, ay, 6.4 + r(5) * 2.4, 7.6 + r(6) * 2.8);
    const kx = ax > 7 ? 6.2 + r(7) * 3.0 : 17.0 + r(7) * 2.8;
    kiln(kx, ay > 15 ? 9.6 + r(8) * 3.0 : 21.8 - r(8) * 2.6, 0.88 + r(9) * 0.18);
  } else if (layout < 0.8) {
    // Clustered kiln chimneys over a ruined masonry plinth
    const baseY = 16.0 + jy * 0.8;
    const x0 = 3.0 + r(3) * 4.4;
    wallStub(x0 - 0.6, baseY + 3.4, 13.4, 3.0);
    pillar(x0, baseY + (r(4) - 0.5) * 3.6, 7.4 + r(5) * 4.2, 3.2);
    pillar(x0 + 4.8 + r(6) * 1.8, baseY + (r(7) - 0.5) * 3.6, 8.6 + r(8) * 4.2, 3.4);
    pillar(Math.min(19.4, x0 + 9.8 + r(9) * 2.0), baseY + (r(10) - 0.5) * 3.6, 5.8 + r(11) * 3.6, 3.0);
  } else {
    // Twin substantial kilns + cinder-lit rubble wall
    kiln(7.4 + (r(3) - 0.5) * 3.6, 11.6 + (r(4) - 0.5) * 3.2, 0.94 + r(5) * 0.18);
    kiln(16.6 + (r(6) - 0.5) * 3.6, 20.6 + (r(7) - 0.5) * 2.6, 0.92 + r(8) * 0.18);
    wallStub(3.4 + r(9) * 4.0, 21.6, 6.4, 3.2);
  }
  if (r(15) < 0.72) {
    box(ctx, '#fde047', 4 + r(16) * 16, 5 + r(17) * 15, 1.2, 1.2);
  }
}

function drawMountains(ctx: Ctx, { mask, r }: MotifInput): void {
  // Shaded slate mass carries the range; crisp snow caps sit only on the upper peaks so landmarks pop
  const mN = (mask & DIR_N) !== 0;
  const mE = (mask & DIR_E) !== 0;
  const mS = (mask & DIR_S) !== 0;
  const mW = (mask & DIR_W) !== 0;

  const peak = (cx: number, base: number, half: number, h: number, capped: boolean, prominent: boolean) => {
    const top = base - h;
    // Shaded eastern slope and weathered blue-grey lit western flank
    poly(ctx, '#16282e', [
      [cx - half, base],
      [cx, top],
      [cx + half, base],
    ]);
    poly(ctx, prominent ? '#425d6b' : '#314954', [
      [cx - half, base],
      [cx, top],
      [cx - half * 0.06, base],
    ]);
    // Mid-slope ridge shadow bevel
    line(ctx, '#20353e', 0.9, [[cx, top + h * 0.34], [cx - half * 0.06, base]]);
    // Restrained slate outline along lower slopes (never blinding white edge-to-edge)
    line(ctx, prominent ? '#688494' : '#4e6875', 0.95, [
      [cx - half, base],
      [cx, top],
      [cx + half, base],
    ]);
    if (capped) {
      const capH = h * (prominent ? 0.38 : 0.3);
      const capW = half * (prominent ? 0.38 : 0.3);
      poly(ctx, prominent ? '#d8e4ec' : '#a8bcc9', [
        [cx, top],
        [cx - capW, top + capH],
        [cx - capW * 0.3, top + capH * 0.72],
        [cx + capW * 0.06, top + capH * 1.08],
        [cx + capW * 0.52, top + capH * 0.74],
        [cx + capW, top + capH],
      ]);
      // Shadowed east facet of the snow cap so one-sided lighting never breaks
      poly(ctx, '#7f99a8', [
        [cx, top],
        [cx + capW * 0.06, top + capH * 1.08],
        [cx + capW * 0.52, top + capH * 0.74],
        [cx + capW, top + capH],
      ]);
      // Crisp lit snow edge on the west crest only
      line(ctx, prominent ? '#eef5fa' : '#c8d8e3', 0.9, [
        [cx - capW, top + capH],
        [cx, top],
      ]);
    }
  };

  const inner = (mN || mS) && (mE || mW);
  const shift = (r(0) - 0.5) * 4.4;

  // Back ridge shoulder (varied placement; omitted occasionally on outer fringes)
  if (mN || r(1) < 0.78) {
    const bx = (shift > 0 ? 7.2 : 16.8) + (r(2) - 0.5) * 4.2;
    peak(bx, 11.4 + (r(3) - 0.5) * 2.6, 6.2 + r(4) * 1.8, 7.2 + r(5) * 2.8, inner && r(6) < 0.55, false);
  }
  if (mN && r(7) < 0.65) {
    const bx2 = (shift > 0 ? 17.6 : 6.4) + (r(8) - 0.5) * 3.6;
    peak(bx2, 10.6 + (r(9) - 0.5) * 2.2, 5.6 + r(10) * 1.4, 6.8 + r(11) * 2.2, false, false);
  }

  // Primary peak — carries the snow cap and strong west-lit / east-shaded relief
  const px = 12.0 + shift;
  const pBase = (mS ? 21.8 : 19.6) + (r(12) - 0.5) * 2.6;
  const pH = (inner ? 10.8 : 9.0) + r(13) * 3.4;
  peak(px, pBase, 7.2 + r(14) * 2.2, pH, inner || r(15) < 0.72, true);

  // Foreground foothill spur — darker un-capped slate to break any repeating row rhythm
  if (mS || r(16) < 0.75) {
    const fx = (px > 12 ? 6.2 : 17.8) + (r(17) - 0.5) * 4.2;
    peak(fx, (mS ? 23.6 : 22.0) + (r(18) - 0.5) * 1.4, 5.4 + r(19) * 1.8, 5.6 + r(20) * 2.6, false, false);
  }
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

/** Tile height over tile width: 1 on square tiles, less on the wide tiles of a full-width map. */
function getTileSquash(v: OverworldArtView): number {
  return (v.height / v.rows) / (v.width / v.cols);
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

function drawEmblem(ctx: Ctx, emblem: Emblem, charted: boolean, squash: number): void {
  // Soft inset halo matching the shared slate canvas instead of a harsh black square cutout
  blob(ctx, 'rgba(7, 18, 22, 0.86)', 12, 12.2, 10.6, 10.6);
  ctx.globalAlpha = charted ? 1 : 0.84;
  upright(ctx, squash, 12, () => emblem.draw(ctx));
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
        const px = 11.0 + (b.x - a.x) * 24 * f;
        const py = 11.0 + (b.y - a.y) * 24 * f;
        // Dark casing keeps the dotted road legible across emerald jungle and terracotta kilns
        box(ctx, '#061114', px - 0.9, py - 0.9, 3.8, 3.8);
        box(ctx, '#ebd48c', px, py, 2.0, 2.0);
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

  const squash = getTileSquash(v);
  for (const t of v.tiles) {
    enterTile(ctx, v, t.x, t.y);
    BIOME_MOTIFS[t.biome](ctx, {
      squash,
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
    drawEmblem(ctx, emblem, t.visited, squash);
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
  ctx.translate(12, 0);
  ctx.scale(getTileSquash(v), 1);
  ctx.translate(-12, 0);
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
