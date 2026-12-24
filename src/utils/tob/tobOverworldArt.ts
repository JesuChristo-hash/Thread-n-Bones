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

/** Dark negative-space ground per biome; motifs carry the colour. */
export const BIOME_GROUND: Record<OverworldBiome, string> = {
  salt_dunes: '#15120b',
  salt_canyons: '#180d08',
  glass_steppe: '#0f110f',
  brine_reef: '#061719',
  bone_jungle: '#08130d',
  banana_grove: '#0d1507',
  fungal_marshes: '#100a18',
  kiln_ruins: '#160c0a',
  mountains: '#0b0f12',
  river: '#0a1418',
  settlement: '#12100a',
};

function drawDunes(ctx: Ctx, { r }: MotifInput): void {
  const dune = (cx: number, base: number, half: number, h: number) => {
    ctx.fillStyle = '#6f6040';
    ctx.beginPath();
    ctx.moveTo(cx - half, base);
    ctx.quadraticCurveTo(cx - half * 0.2, base - h * 1.5, cx + half * 0.25, base - h);
    ctx.quadraticCurveTo(cx + half * 0.6, base - h * 0.35, cx + half, base);
    ctx.closePath();
    ctx.fill();
    poly(ctx, '#3b3322', [
      [cx + half * 0.25, base - h],
      [cx + half, base],
      [cx + half * 0.1, base],
    ]);
    curve(ctx, '#d3c294', 1.1, [cx - half, base], [cx - half * 0.2, base - h * 1.5], [cx + half * 0.25, base - h]);
  };
  const s = r(0) * 4 - 2;
  if (r(1) < 0.55) {
    dune(15 + s, 11, 7, 4);
    dune(9 - s * 0.6, 20, 8, 6);
  } else {
    dune(7 + s * 0.5, 9.5, 5.5, 3);
    dune(16 - s * 0.5, 15, 6.5, 4);
    dune(9 + s * 0.5, 21.5, 7.5, 4.5);
  }
  for (let i = 0; i < 3; i++) box(ctx, '#efe6c8', 2 + r(10 + i) * 19, 3 + r(20 + i) * 18, 1, 1);
}

function drawCanyons(ctx: Ctx, { r }: MotifInput): void {
  const mesa = (l: number, rt: number, top: number, base: number) => {
    const at = (t: number): [number, number, number] => [l - t * 2.2, rt + t * 2.2, top + (base - top) * t];
    const band = (color: string, a: number, b: number) => {
      const [l0, r0, y0] = at(a);
      const [l1, r1, y1] = at(b);
      poly(ctx, color, [
        [l0, y0],
        [r0, y0],
        [r1, y1],
        [l1, y1],
      ]);
    };
    band('#c97b4e', 0, 0.2);
    band('#8f4529', 0.2, 0.5);
    band('#a9593a', 0.5, 0.66);
    band('#5a2717', 0.66, 1);
    poly(ctx, 'rgba(20, 7, 3, 0.5)', [
      [rt - (rt - l) * 0.28, top + 1.4],
      [rt, top + 1.4],
      [rt + 2.2, base],
      [rt - (rt - l) * 0.2, base],
    ]);
  };
  const s = r(0) * 3;
  if (r(1) < 0.5) {
    mesa(4, 11 + s, 5 + s * 0.5, 17);
    mesa(17, 20.5, 11, 21);
    line(ctx, '#0a0402', 1.8, [
      [13.5 + s * 0.4, 8],
      [12.5 + s * 0.5, 14],
      [14.5, 18],
      [13, 23],
    ]);
  } else {
    mesa(12 - s, 19, 4, 14);
    mesa(4, 9 + s, 12, 21);
    line(ctx, '#0a0402', 1.8, [
      [2, 10],
      [7, 10.5],
      [13 + s * 0.3, 17],
      [22, 19.5],
    ]);
  }
}

function drawGlass(ctx: Ctx, { r }: MotifInput): void {
  const shard = (x: number, base: number, w: number, h: number, lean: number) => {
    poly(ctx, '#2c5f66', [
      [x - w, base],
      [x + lean, base - h],
      [x + lean * 0.3, base],
    ]);
    poly(ctx, '#b07a2c', [
      [x + lean, base - h],
      [x + w, base - h * 0.18],
      [x + w * 0.7, base],
      [x + lean * 0.3, base],
    ]);
    line(ctx, '#dff3ee', 0.7, [
      [x + lean, base - h],
      [x + lean * 0.3, base - 0.6],
    ]);
  };
  const s = r(0) * 3 - 1.5;
  shard(6.5 + s * 0.6, 19 - r(2) * 2, 2.8, 8 + r(3) * 3, -1.5);
  shard(17.5 + s * 0.5, 18 + r(4) * 2, 2.6, 9 + r(5) * 3, 1.8);
  shard(12 + s, 21, 3.4, 13 + r(1) * 4, r(6) < 0.5 ? -1.2 : 1.6);
  line(ctx, '#3a3421', 0.8, [
    [2, 22],
    [22, 22],
  ]);
  if (r(7) < 0.6) {
    const gx = 4 + r(8) * 15;
    const gy = 3 + r(9) * 4;
    const tint = r(10) < 0.5 ? '#8eecf5' : '#f8d27a';
    line(ctx, tint, 0.7, [
      [gx - 1.8, gy],
      [gx + 1.8, gy],
    ]);
    line(ctx, tint, 0.7, [
      [gx, gy - 1.8],
      [gx, gy + 1.8],
    ]);
  }
}

function drawReef(ctx: Ctx, { r }: MotifInput): void {
  const px = 8.5 + r(0) * 7;
  const py = 17.5 + (r(1) - 0.5) * 1.8;

  // Irregular rocky reef mounds with organic coral heads (no flat horizontal dome cut)
  const coralCluster = (cx: number, base: number, k: number) => {
    poly(ctx, '#16353a', [
      [cx - 5.4 * k, base + 0.8 * k],
      [cx - 3.6 * k, base - 2.6 * k],
      [cx + 0.4 * k, base - 3.2 * k],
      [cx + 4.4 * k, base - 1.8 * k],
      [cx + 5.2 * k, base + 1.0 * k],
      [cx + 1.2 * k, base + 1.8 * k],
      [cx - 2.8 * k, base + 1.5 * k],
    ]);
    blob(ctx, '#7d3a3a', cx, base - 1.6 * k, 4.4 * k, 2.8 * k);
    blob(ctx, '#c46b5e', cx - 1.8 * k, base - 2.4 * k, 2.4 * k, 2.1 * k);
    blob(ctx, '#c46b5e', cx + 1.9 * k, base - 2.0 * k, 2.2 * k, 1.8 * k);
    blob(ctx, '#f2b8a2', cx - 2.0 * k, base - 3.1 * k, 1.3 * k, 1.0 * k);
    blob(ctx, '#f2b8a2', cx + 1.7 * k, base - 2.6 * k, 1.1 * k, 0.9 * k);
    poly(ctx, '#c8faf2', [
      [cx - 3.8 * k, base - 0.2 * k],
      [cx - 4.8 * k, base - 5.0 * k],
      [cx - 2.4 * k, base - 0.6 * k],
    ]);
    poly(ctx, '#7ce8da', [
      [cx + 3.0 * k, base - 0.2 * k],
      [cx + 4.4 * k, base - 4.2 * k],
      [cx + 1.8 * k, base - 0.6 * k],
    ]);
  };

  const flip = px > 12 ? 1 : -1;
  coralCluster(flip > 0 ? 7.5 : 16.5, 11.8 + r(2) * 1.6, 1.0);
  if (r(3) < 0.65) {
    coralCluster(flip > 0 ? 17.2 : 6.8, 9.2 + r(4) * 1.8, 0.7);
  }

  // Terraced brine basin seated in front of the coral shelf
  blob(ctx, '#092e36', px, py, 8.2, 4.1);
  ring(ctx, '#4fd6c4', 1.0, px, py, 8.0, 3.9);
  blob(ctx, '#114d56', px - 0.5, py + 0.2, 5.4, 2.3);
  ring(ctx, '#8ef5e8', 0.65, px - 0.7, py - 0.2, 3.1, 1.2);
  box(ctx, '#dffcf7', px - 5.0, py - 2.0, 1.2, 1.0);
  box(ctx, '#dffcf7', px + 4.2, py + 1.3, 1.1, 1.0);
}

function drawBoneJungle(ctx: Ctx, { r }: MotifInput): void {
  const s = r(0) * 4 - 2;
  const flip = r(1) < 0.5 ? 1 : -1;

  // Layered sunlit foliage canopy (high enough value to separate cleanly from dark ground)
  blob(ctx, '#123b26', 12 + s * 0.6, 9.5, 9.6, 5.8);
  blob(ctx, '#1f5e3b', 7.5 + s * 0.5, 8.2, 5.6, 4.0);
  blob(ctx, '#1f5e3b', 16.5 + s * 0.4, 9.4, 5.2, 3.8);
  blob(ctx, '#2f7f51', 12 + s * 0.5, 6.4, 5.8, 3.0);
  curve(ctx, '#68c788', 1.0, [5.5 + s * 0.4, 7.2], [11.5 + s * 0.5, 3.2], [17.5 + s * 0.4, 6.8]);
  curve(ctx, '#68c788', 0.8, [4 + s * 0.3, 10.6], [7.5 + s * 0.4, 8.4], [11 + s * 0.4, 9.6]);

  // Curved ossuary rib-arches and ivory boughs rising through the canopy
  const ribTree = (cx: number, base: number, k: number, dir: number) => {
    const ivory = '#d6dac4';
    const bright = '#f3f4e6';
    curve(ctx, ivory, 2.0 * k, [cx, base], [cx - dir * 2.2 * k, base - 5.5 * k], [cx + dir * 0.8 * k, base - 10.5 * k]);
    curve(ctx, bright, 1.1 * k, [cx - dir * 0.4 * k, base - 1.5 * k], [cx - dir * 1.9 * k, base - 5.8 * k], [cx + dir * 0.6 * k, base - 10.2 * k]);
    // Rib-arch spurs piercing the crown
    curve(ctx, ivory, 1.3 * k, [cx - dir * 0.8 * k, base - 6.2 * k], [cx + dir * 3.8 * k, base - 7.8 * k], [cx + dir * 5.2 * k, base - 12.2 * k]);
    curve(ctx, bright, 1.1 * k, [cx + dir * 0.4 * k, base - 8.8 * k], [cx - dir * 3.4 * k, base - 10.4 * k], [cx - dir * 4.8 * k, base - 13.6 * k]);
    curve(ctx, bright, 0.9 * k, [cx + dir * 0.8 * k, base - 10.5 * k], [cx + dir * 1.6 * k, base - 13.2 * k], [cx - dir * 0.4 * k, base - 15.2 * k]);
  };

  if (r(2) < 0.55) {
    ribTree(12 + s * 0.7, 22, 1.08, flip);
  } else {
    ribTree(8 + s * 0.5, 21.5, 0.86, flip);
    ribTree(16.8 + s * 0.4, 22.5, 0.76, -flip);
  }

  // Undergrowth fern chevrons at the base
  line(ctx, '#3b9661', 0.9, [[3, 21.5], [5.2, 19.6], [7.2, 21.5]]);
  line(ctx, '#3b9661', 0.9, [[16.8, 21.8], [19, 19.8], [21.2, 21.8]]);
}

function drawBananas(ctx: Ctx, { r }: MotifInput): void {
  const palm = (x: number, base: number, k: number, flip: number) => {
    const tx = x + flip * 2 * k;
    const ty = base - 11 * k;
    curve(ctx, '#6b5426', 1.7 * k, [x, base], [x - flip * 0.8 * k, base - 6 * k], [tx, ty]);
    const fronds: Array<[number, number, string]> = [
      [-8, 2.5, '#4f7a22'],
      [8, 2.5, '#3f651c'],
      [-6.5, -3.5, '#79a832'],
      [6.5, -3.5, '#4f7a22'],
      [0.5, -5.5, '#79a832'],
    ];
    for (const [dx, dy, color] of fronds) {
      curve(ctx, color, 2 * k, [tx, ty], [tx + dx * 0.55 * k, ty + (dy - 4) * k], [tx + dx * k, ty + dy * k]);
    }
    box(ctx, '#f3cf3a', tx - 1.2 * k, ty + 0.8 * k, 1.4 * k, 2.6 * k);
    box(ctx, '#c79a1c', tx + 0.4 * k, ty + 1 * k, 1.1 * k, 2 * k);
  };
  const s = r(0) * 3 - 1.5;
  const flip = r(1) < 0.5 ? 1 : -1;
  if (r(2) < 0.45) palm(11.5 + s, 22.5, 1.1, flip);
  else {
    palm(16.5 + s * 0.4, 17, 0.72, -flip);
    palm(8 + s * 0.6, 22.5, 0.82, flip);
  }
}

function drawMarsh(ctx: Ctx, { r }: MotifInput): void {
  const px = 8 + r(0) * 8;
  blob(ctx, '#05040a', px, 19.5, 7, 2.8);
  curve(ctx, '#3b2a55', 0.8, [px - 6.6, 19.2], [px, 15.4], [px + 6.6, 19.2]);
  const cap = (x: number, base: number, k: number) => {
    box(ctx, '#8d7fa0', x - 0.9 * k, base - 5 * k, 1.8 * k, 5 * k);
    dome(ctx, '#70449b', x, base - 4.4 * k, 5 * k, 5 * k);
    dome(ctx, '#9a68c8', x - 1 * k, base - 5.2 * k, 3.2 * k, 3.3 * k);
    box(ctx, '#42265f', x - 5 * k, base - 4.8 * k, 10 * k, 0.9 * k);
    box(ctx, '#e3c9f7', x - 2.4 * k, base - 7 * k, 1.1 * k, 1.1 * k);
    box(ctx, '#e3c9f7', x + 1.3 * k, base - 6.3 * k, 0.9 * k, 0.9 * k);
  };
  const s = r(1) * 3;
  cap(17.5 - s * 0.6, 14.5, 0.72);
  cap(8 + s, 19, 1.08);
  if (r(2) < 0.55) cap(18.5, 21.5, 0.56);
}

function drawKilns(ctx: Ctx, { r }: MotifInput): void {
  const brick = '#8a4a3c';
  const lit = '#c07a62';
  const dark = '#4a2019';
  const v = r(0);
  if (v < 0.34) {
    // Broken arch
    box(ctx, brick, 4, 8, 3.6, 13);
    box(ctx, brick, 15.5, 11, 3.6, 10);
    box(ctx, lit, 4, 8, 1.1, 13);
    box(ctx, lit, 15.5, 11, 1.1, 10);
    ctx.strokeStyle = brick;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(11.6, 10, 5.9, Math.PI, Math.PI * 1.62);
    ctx.stroke();
    box(ctx, dark, 4, 13, 3.6, 0.8);
    box(ctx, dark, 15.5, 15.5, 3.6, 0.8);
  } else if (v < 0.68) {
    // Fractured pillars
    const tops = [6 + r(1) * 4, 11 + r(2) * 4, 8 + r(3) * 5];
    for (let i = 0; i < 3; i++) {
      const x = 3.5 + i * 6.4;
      box(ctx, brick, x, tops[i], 3.4, 21 - tops[i]);
      box(ctx, lit, x, tops[i], 1, 21 - tops[i]);
      poly(ctx, lit, [
        [x, tops[i]],
        [x + 3.4, tops[i]],
        [x + 1.2, tops[i] - 2],
      ]);
      for (let b = tops[i] + 3; b < 20; b += 3.4) box(ctx, dark, x, b, 3.4, 0.7);
    }
  } else {
    // Beehive kiln with a live ember throat
    dome(ctx, brick, 11.5, 20.5, 7.5, 12);
    dome(ctx, lit, 9.5, 20.5, 4, 9.5);
    dome(ctx, brick, 11, 20.5, 4, 8.5);
    line(ctx, dark, 0.7, [
      [5.5, 14],
      [17.5, 14],
    ]);
    dome(ctx, '#140605', 12, 20.5, 2.8, 4.6);
    dome(ctx, '#d9622b', 12, 20.5, 1.5, 2.2);
  }
  // Slag heap
  const sx = 14 + r(4) * 5;
  poly(ctx, '#3a2723', [
    [sx - 4, 22.5],
    [sx - 1, 19.5],
    [sx + 1.6, 20.6],
    [sx + 4, 22.5],
  ]);
  box(ctx, '#e07a3c', sx - 1 + r(5) * 2, 21, 0.9, 0.9);
}

/**
 * Ridge height where two mountain tiles meet. Keyed on the shared vertical edge, so the tile on either
 * side computes the same number and the ridgeline never breaks.
 */
export function ridgeEdgeHeight(edgeX: number, y: number, seed: number): number {
  return 11 + hashUnit(edgeX, y, seed ^ 0x51d6) * 5;
}

const MOUNTAIN_SLOPE = '#141b21';

function drawMountains(ctx: Ctx, { x, y, seed, mask, r }: MotifInput): void {
  const mN = (mask & DIR_N) !== 0;
  const mE = (mask & DIR_E) !== 0;
  const mS = (mask & DIR_S) !== 0;
  const mW = (mask & DIR_W) !== 0;

  if (mN) {
    box(ctx, MOUNTAIN_SLOPE, 0, 0, 24, 24);
    // Distant secondary range shoulders peeking behind the main ridge
    const b1x = 4 + r(3) * 5;
    const b2x = 15 + r(4) * 5;
    poly(ctx, '#26323b', [[0, 12], [b1x, 2 + r(5) * 2.5], [b1x + 7, 13], [0, 13]]);
    poly(ctx, '#1b242c', [[b1x, 2 + r(5) * 2.5], [b1x + 7, 13], [b1x + 1, 13]]);
    poly(ctx, '#26323b', [[b2x - 7, 13], [b2x, 2.5 + r(6) * 2.5], [24, 12], [24, 13]]);
    poly(ctx, '#1b242c', [[b2x, 2.5 + r(6) * 2.5], [24, 12], [b2x + 0.5, 13]]);
  }

  const base = mS ? 24 : 21.5;
  const eW = mW ? ridgeEdgeHeight(x, y, seed) : base;
  const eE = mE ? ridgeEdgeHeight(x + 1, y, seed) : base;
  const px = 8.5 + r(0) * 7;
  const py = (mS ? 2.2 : 3.2) + r(1) * 4.2;
  const lw: Pt = [px * 0.48, (eW + py) * 0.5 + 1.2];
  const re: Pt = [px + (24 - px) * 0.48, (eE + py) * 0.5 + 0.9];
  const spine: Pt = [px - 0.5, (py + base) * 0.52];
  const foot: Pt = [px + 1.6, base];

  // Main faceted peak (lit west face / dark east face)
  poly(ctx, '#4f606e', [[0, eW], lw, [px, py], spine, foot, [0, base]]);
  poly(ctx, '#202a33', [[px, py], re, [24, eE], [24, base], foot, spine]);
  // Angular facet shadow on the lit flank
  poly(ctx, '#323f4a', [
    [px * 0.28, base],
    [px * 0.58, (py + base) * 0.5 + 1.8],
    [px * 0.86, base],
  ]);

  // Stark Qud-style jagged snow crown
  const cap = 2.8 + r(2) * 1.9;
  poly(ctx, '#e2ebf0', [
    [px, py],
    [px - cap * 0.85, py + cap],
    [px - cap * 0.25, py + cap * 0.72],
    [px + cap * 0.08, py + cap * 1.3],
    [px + cap * 0.65, py + cap * 0.82],
  ]);
  poly(ctx, '#9bb0bf', [
    [px, py],
    [px + cap * 0.65, py + cap * 0.82],
    [px + cap * 0.08, py + cap * 1.3],
  ]);

  // Continuous shared-edge ridgeline
  line(ctx, '#a4b5c2', 0.9, [[0, eW], lw, [px, py], re, [24, eE]]);

  if (mS) {
    // Foreground foothill spur overlapping the lower edge into the southern tile
    const sx = px > 12 ? 4.5 + r(7) * 4.5 : 15 + r(7) * 4.5;
    const sy = 14.5 + r(8) * 2.5;
    poly(ctx, '#384652', [[sx - 6, 24], [sx, sy], [sx + 1, 24]]);
    poly(ctx, MOUNTAIN_SLOPE, [[sx, sy], [sx + 6.5, 24], [sx + 0.6, 24]]);
    line(ctx, '#738594', 0.7, [[sx - 6, 24], [sx, sy], [sx + 6.5, 24]]);
  } else {
    for (let i = 0; i < 4; i++) {
      box(ctx, '#3f4d59', 2 + i * 5.4 + r(5 + i) * 2.4, 22 + r(9 + i) * 1.0, 1.8, 0.9);
    }
  }
}

function drawRiverbank(ctx: Ctx, { r }: MotifInput): void {
  // The channel is a separate pass (see drawWaterways); a tile on its own only contributes reeds.
  for (let i = 0; i < 4; i++) {
    const rx = r(i) < 0.5 ? 1.2 + r(10 + i) * 3 : 19.5 + r(10 + i) * 3;
    const ry = 4 + r(20 + i) * 17;
    line(ctx, '#3c5238', 0.7, [
      [rx, ry + 2],
      [rx + (r(30 + i) - 0.5), ry - 0.8],
    ]);
  }
}

function drawSettlementGround(ctx: Ctx, { r }: MotifInput): void {
  for (let i = 0; i < 5; i++) box(ctx, '#3a3322', 1.5 + r(i) * 20, 19.5 + r(10 + i) * 3, 1.6, 0.8);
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
export const UNWALKED_WASH = 'rgba(4, 7, 9, 0.26)';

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
  box(ctx, '#05090b', 0, 0, ART_UNITS, ART_UNITS);
  ctx.globalAlpha = charted ? 1 : 0.78;
  emblem.draw(ctx);
  drawCornerTicks(ctx, emblem.accent, 1.1, 4);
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
      // Run off the chart at its top and bottom rather than stubbing out.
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
  // Whole passes over every cell, so a bank never paints across a neighbour's water.
  for (const [color, width] of [
    ['#14343d', 14],
    ['#17536e', 10.5],
    ['#1d6787', 6],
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
      const wx = open ? 4 + r(i) * 13 : c.hub[0] - 2 + (r(i) - 0.5) * 2;
      const wy = open ? 4 + i * 7 + r(10 + i) * 3 : c.hub[1] - 1.5 + i * 3;
      curve(ctx, i === 0 ? '#8fd6ee' : '#4a9fbe', 0.8, [wx - 2.2, wy], [wx, wy - 1.8], [wx + 2.2, wy]);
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
        box(ctx, '#a8935f', 11.2 + (b.x - a.x) * 24 * f, 11.2 + (b.y - a.y) * 24 * f, 1.6, 1.6);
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

  // Phase 22: the lie of the land is known from the start; only where you have walked is drawn at full value.
  for (const t of v.tiles) {
    enterTile(ctx, v, t.x, t.y);
    let ground = BIOME_GROUND[t.biome];
    if (t.biome === 'river') {
      // Banks take the colour of whatever the water runs through.
      const shore = [
        [t.x - 1, t.y],
        [t.x + 1, t.y],
        [t.x, t.y - 1],
        [t.x, t.y + 1],
      ].find(([x, y]) => x >= 0 && y >= 0 && x < v.cols && y < v.rows && at(x, y).biome !== 'river');
      if (shore) {
        const bank = at(shore[0], shore[1]).biome;
        ground = bank === 'mountains' ? MOUNTAIN_SLOPE : BIOME_GROUND[bank];
      }
    }
    box(ctx, ground, 0, 0, ART_UNITS, ART_UNITS);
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
  // Knock terrain back one value step so roads, towns, landmarks and sites read first.
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = 'rgba(4, 7, 9, 0.22)';
  ctx.fillRect(0, 0, v.width, v.height);
  drawCaravanTracks(ctx, v);

  // Ground not yet walked sits a further step back. Sultan sites stay off the map until charted (isSiteCharted).
  ctx.setTransform(1, 0, 0, 1, 0, 0); // the tracks leave the canvas moved to their last tile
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

  // Survey line wherever walked ground meets ground not yet walked.
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const lw = Math.max(1, Math.round(v.width / v.cols / 22));
  ctx.fillStyle = '#3f5c63';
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
