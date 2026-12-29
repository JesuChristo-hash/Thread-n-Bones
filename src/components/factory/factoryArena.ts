import type { TypeId } from '../../utils/factory/factoryTypes';

/**
 * Battle Factory: the rooms bouts are fought in, painted once to a canvas at the creatures' own pixel size
 * (640x360, shown at 1280x720). Everything comes from a hash, so a room always looks the same.
 * They take their mood from the main game's backgrounds (graveyards, woods, the drowned church) without copying any of them.
 * Keep something pale behind both SPOTs: many creatures are nearly black.
 */
export const ART_W = 640;
export const ART_H = 360;
/** Where each side stands, in art pixels: x of the middle, y of the feet */
export const SPOT = [{ x: 176, y: 250 }, { x: 462, y: 172 }] as const;
export const HORIZON = 128;

export type RoomId = 'pyre' | 'nave' | 'wood' | 'frost' | 'cavern' | 'ossuary' | 'storm' | 'road' | 'eye';
export const ROOM_NAME: Record<RoomId, string> = {
  pyre: 'The Burning Yard', nave: 'The Flooded Nave', wood: 'The Green Wood', frost: 'The Frozen Rows', cavern: 'The Boiler Cavern',
  ossuary: 'The Ossuary', storm: 'The Storm Yard', road: 'The Moonlit Road', eye: "The Foreman's Floor",
};
const ROOM_OF: Record<TypeId, RoomId> = {
  Fire: 'pyre', Water: 'nave', Psychic: 'nave', Grass: 'wood', Bug: 'wood', Ice: 'frost', Rock: 'cavern', Ground: 'cavern', Steel: 'cavern',
  Ghost: 'ossuary', Dark: 'ossuary', Poison: 'ossuary', Flying: 'storm', Dragon: 'storm', Electric: 'storm', Normal: 'road', Fighting: 'road',
};
export const getRoom = (type: TypeId, brain: boolean): RoomId => (brain ? 'eye' : ROOM_OF[type]);

// ---- Brushes ----------------------------------------------------------------------------------------------------
type Ctx = CanvasRenderingContext2D;
type Tones = readonly string[];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const bayer = (x: number, y: number) => (BAYER[((y & 3) << 2) + (x & 3)] + 0.5) / 16;
const hash = (x: number, y: number, s = 0): number => {
  let h = Math.imul(x + 374761, 668265263) ^ Math.imul(y + 98713, 2147483647) ^ Math.imul(s + 1, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const clamp = (n: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n));
/** Soft noise, 0 to 1 */
const soft = (x: number, y: number, s: number): number => {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
const cloud = (x: number, y: number, s: number): number => soft(x, y, s) * 0.55 + soft(x * 2.1, y * 2.1, s + 1) * 0.3 + soft(x * 4.3, y * 4.3, s + 2) * 0.15;

const box = (c: Ctx, x: number, y: number, w: number, h: number, fill: string) => { c.fillStyle = fill; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const rgb = (hex: string) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];

/** Paints a patch pixel by pixel: `at` gives 0 (first tone) to 1 (last), or below 0 to leave what is there. Tones break into each other by dots. */
const field = (c: Ctx, x0: number, y0: number, w: number, h: number, tones: Tones, at: (x: number, y: number) => number) => {
  const img = c.getImageData(x0, y0, w, h), pal = tones.map(rgb), n = tones.length;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = at(x + x0, y + y0);
    if (v < 0) continue;
    const [r, g, b] = pal[Math.max(0, Math.min(n - 1, Math.floor(v * (n - 1) + bayer(x + x0, y + y0))))];
    const i = (y * w + x) * 4;
    img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b; img.data[i + 3] = 255;
  }
  c.putImageData(img, x0, y0);
};
/** One tone laid over what is there, thinned out by dots: mist, light, soot */
const haze = (c: Ctx, x0: number, y0: number, w: number, h: number, tone: string, at: (x: number, y: number) => number) => field(c, x0, y0, w, h, [tone], (x, y) => (at(x, y) > bayer(x, y) ? 0 : -1));
const glow = (c: Ctx, cx: number, cy: number, r: number, tone: string, strength = 0.5) => {
  const x0 = Math.max(0, cx - r), y0 = Math.max(0, cy - r);
  haze(c, x0, y0, Math.min(ART_W, cx + r) - x0, Math.min(ART_H, cy + r) - y0, tone, (x, y) => (1 - Math.hypot(x - cx, y - cy) / r) * strength);
};
/** Mist lying along the foot of the wall */
const mist = (c: Ctx, top: number, tone: string, strength: number, s = 1) => haze(c, 0, top, ART_W, HORIZON + 6 - top, tone, (x, y) => strength * ((y - top) / (HORIZON - top)) * (0.45 + cloud(x / 46, y / 13, s)));

const ellipse = (c: Ctx, cx: number, cy: number, rx: number, ry: number, fill: string) => {
  c.fillStyle = fill;
  for (let y = -ry; y <= ry; y++) {
    const w = Math.round(rx * Math.sqrt(1 - (y / (ry + 0.5)) ** 2));
    c.fillRect(Math.round(cx) - w, Math.round(cy) + y, w * 2, 1);
  }
};
const poly = (c: Ctx, fill: string, ...pts: [number, number][]) => {
  c.fillStyle = fill;
  const ys = pts.map(p => p[1]);
  for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
    const xs: number[] = [];
    pts.forEach(([x1, y1], i) => {
      const [x2, y2] = pts[(i + 1) % pts.length];
      if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) xs.push(x1 + ((y - y1) / (y2 - y1)) * (x2 - x1));
    });
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) c.fillRect(Math.round(xs[i]), y, Math.max(1, Math.round(xs[i + 1] - xs[i])), 1);
  }
};
const line = (c: Ctx, x0: number, y0: number, x1: number, y1: number, w: number, fill: string) => {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  c.fillStyle = fill;
  for (let i = 0; i <= n; i++) c.fillRect(Math.round(x0 + ((x1 - x0) * i) / n - w / 2), Math.round(y0 + ((y1 - y0) * i) / n), Math.max(1, Math.round(w)), Math.max(1, Math.round(w * 0.7)));
};

// ---- Things that stand in them ------------------------------------------------------------------------------------
/** Dark, face, lit edge */
type Stone = readonly [string, string, string];
const headstone = (c: Ctx, x: number, base: number, w: number, h: number, kind: 'round' | 'spire' | 'cross' | 'slab', [dark, face, lit]: Stone, s: number) => {
  const half = w / 2;
  const row = (y: number, r: number) => { box(c, x - r, y, r * 2, 1, dark); box(c, x - r + 1, y, Math.max(1, r * 1.35), 1, face); box(c, x - r, y, 1, 1, lit); };
  if (kind === 'cross') {
    box(c, x - 2, base - h, 5, h, dark); box(c, x - 2, base - h, 3, h, face); box(c, x - 2, base - h, 1, h, lit);
    box(c, x - half, base - h * 0.74, w, 5, dark); box(c, x - half, base - h * 0.74, w, 3, face); box(c, x - half, base - h * 0.74, w, 1, lit);
  } else for (let i = 0; i < h; i++) {
    const r = kind === 'spire' ? (i < w * 0.7 ? (i / (w * 0.7)) * half * 0.72 : half * (0.72 + 0.28 * (i / h))) : kind === 'round' && i < half ? half * Math.sqrt(1 - (1 - i / half) ** 2) : half;
    row(base - h + i, Math.max(1, r));
  }
  if (kind !== 'cross') {
    for (let i = 0; i < Math.min(4, h / 9); i++) box(c, x - half * 0.45, base - h * 0.62 + i * 4, half * (0.5 + hash(i, s) * 0.5), 1, dark);
    for (let i = 0, cx = x + (hash(s, 1) - 0.3) * half, cy = base - h * 0.4; i < h * 0.3; i++) { box(c, cx, cy + i, 1, 1, dark); cx += Math.floor(hash(i, s, 2) * 3) - 1; }
  }
  box(c, x - half - 3, base - 4, w + 6, 4, dark); box(c, x - half - 3, base - 4, w + 5, 1, lit); box(c, x - half - 2, base - 3, w * 0.7, 2, face);
};

const bareTree = (c: Ctx, x: number, base: number, size: number, tone: string, s: number, lean = 0) => {
  const grow = (x0: number, y0: number, angle: number, len: number, w: number, k: number, id: number) => {
    const x1 = x0 + Math.cos(angle) * len, y1 = y0 + Math.sin(angle) * len;
    const mx = (x0 + x1) / 2 + (hash(id, s, 3) - 0.5) * len * 0.3, my = (y0 + y1) / 2;
    line(c, x0, y0, mx, my, w, tone); line(c, mx, my, x1, y1, w * 0.8, tone);
    if (k <= 0) return;
    grow(x1, y1, angle - 0.25 - hash(id, s, 4) * 0.6, len * (0.62 + hash(id, s, 5) * 0.2), w * 0.62, k - 1, id * 2 + 1);
    grow(x1, y1, angle + 0.25 + hash(id, s, 6) * 0.6, len * (0.62 + hash(id, s, 7) * 0.2), w * 0.62, k - 1, id * 2 + 2);
    if (k > 1) grow(mx, my, angle + (hash(id, s, 8) < 0.5 ? -0.9 : 0.9), len * 0.5, w * 0.45, k - 2, id * 2 + 40);
  };
  poly(c, tone, [x - size * 0.09, base], [x - size * 0.03, base - size * 0.2], [x + size * 0.03, base - size * 0.2], [x + size * 0.1, base]);
  grow(x, base - size * 0.1, -Math.PI / 2 + lean, size * 0.32, Math.max(1, size * 0.07), 5, 1);
};

/** A trunk running up out of the picture */
const trunk = (c: Ctx, x: number, w: number, base: number, [dark, face, lit]: Stone, s: number, fromLeft = true) => {
  for (let y = 0; y < base; y++) {
    const root = Math.max(0, y - base + 16) / 16;
    const r = w * (0.42 + 0.08 * (y / base)) + root * root * w * 0.5, cx = x + Math.sin(y / 40 + s) * w * 0.12;
    box(c, cx - r, y, r * 2, 1, dark);
    box(c, fromLeft ? cx - r : cx - r * 0.1, y, r * 1.1, 1, face);
    box(c, fromLeft ? cx - r : cx + r - Math.max(1, w * 0.12), y, Math.max(1, w * 0.12), 1, lit);
  }
  for (let i = 0; i < w * 1.6; i++) { const bx = x + (hash(i, s) - 0.5) * w * 0.8, by = hash(i, s, 1) * (base - 14); box(c, bx, by, 1, 5 + hash(i, s, 2) * 14, hash(i, s, 3) < 0.6 ? dark : face); }
};

/** A mass of leaves in small ragged tufts, lit from above */
const leaves = (c: Ctx, cx: number, cy: number, rx: number, ry: number, tones: Tones, s: number, n = rx * ry * 0.16) => {
  for (let k = 0; k < tones.length; k++) for (let i = 0; i < n / (1 + k * 0.7); i++) {
    const a = hash(i, k, s) * Math.PI * 2, d = Math.sqrt(hash(i, k, s + 1));
    const x = Math.round(cx + Math.cos(a) * d * rx * (1 - k * 0.09)), y = Math.round(cy + Math.sin(a) * d * ry * (1 - k * 0.1) - k * ry * 0.13);
    const r = 1 + Math.floor(hash(i, k, s + 2) * 3);
    c.fillStyle = tones[k];
    c.fillRect(x - r, y, r * 2, 1); c.fillRect(x - r + 1, y - 1, r + 1, 1); if (r > 1) c.fillRect(x - r + 2, y + 1, r, 1);
  }
};
const grass = (c: Ctx, y: number, tones: Tones, s: number, tall = 9) => {
  for (let i = 0; i < 420; i++) { const x = hash(i, s) * ART_W, h = 2 + hash(i, s, 1) * tall; line(c, x, y + 2, x + (hash(i, s, 2) - 0.5) * 5, y - h, 1, tones[Math.floor(hash(i, s, 3) * tones.length)]); }
};

const flame = (c: Ctx, x: number, base: number, w: number, h: number, tones: Tones, s: number) => tones.forEach((tone, k) => {
  const f = 1 - k * 0.27, top = h * f;
  c.fillStyle = tone;
  for (let i = 0; i < top; i++) {
    const t = i / top, r = w * 0.5 * f * Math.pow(1 - t, 0.75) * (0.7 + 0.55 * soft(i / 7, k, s));
    c.fillRect(Math.round(x + Math.sin(i / 9 + s) * t * w * 0.35 - r), Math.round(base - i), Math.max(1, Math.round(r * 2)), 1);
  }
  if (!k) for (let i = 0; i < 4; i++) box(c, x + (hash(i, s) - 0.5) * w * 1.6, base - h * (0.9 + hash(i, s, 1) * 0.6), 1 + (i & 1), 2, tones[1] ?? tone);
});

/** A pointed arch, filled; `r` is half its width, `spring` where the curve begins */
const pointed = (c: Ctx, x: number, base: number, r: number, spring: number, fill: string) => {
  const rise = r * 1.25;
  c.fillStyle = fill;
  for (let y = Math.round(spring - rise); y < base; y++) {
    const t = (spring - y) / rise, w = y >= spring ? r : r * Math.sqrt(Math.max(0, 1 - t ** 1.7));
    if (w > 0.4) c.fillRect(Math.round(x - w), y, Math.round(w * 2), 1);
  }
};
const candle = (c: Ctx, x: number, base: number, h: number) => { box(c, x, base - h, 3, h, '#c9b88a'); box(c, x, base - h, 1, h, '#efe2b4'); box(c, x + 1, base - h - 4, 1, 4, '#ffd76a'); box(c, x, base - h - 3, 3, 2, '#ff9d3a'); };
const SKULL = ['.####.', '######', '#o##o#', '######', '.#oo#.', '.####.'];
const skull = (c: Ctx, x: number, y: number, tone: string, dark: string) => SKULL.forEach((row, j) => [...row].forEach((p, i) => { if (p !== '.') box(c, x + i, y + j, 1, 1, p === 'o' ? dark : tone); }));
const bolt = (c: Ctx, x: number, y: number, to: number, s: number, tone: string, core: string, w = 2) => {
  for (let k = 0; y < to; k++) {
    const nx = x + (hash(k, s) - 0.5) * 22, ny = Math.min(to, y + 5 + hash(k, s, 1) * 9);
    line(c, x, y, nx, ny, w + 1, tone); line(c, x, y, nx, ny, Math.max(1, w - 1), core);
    if (w > 1 && hash(k, s, 2) < 0.4) bolt(c, nx, ny, Math.min(to, ny + 26), s + k + 7, tone, tone, 1);
    x = nx; y = ny;
  }
};

// ---- The ground ---------------------------------------------------------------------------------------------------
/** Where every road runs to */
const VANISH = 332;
interface Ground { road: Tones; side: Tones; joint: string; /** Half the road's width; 40 paves everything */ half: number; tile?: number; hot?: string }
const paintGround = (c: Ctx, { road, side, joint, half, tile = 2.6, hot }: Ground) => {
  const all = [...road, ...side, joint, hot ?? joint], pick = all.length - 1;
  field(c, 0, HORIZON, ART_W, ART_H - HORIZON, all, (x, y) => {
    const t = y - HORIZON + 12;
    const wx = ((x - VANISH) / t) * 10, wy = 1300 / t;
    const dots = bayer(x, y) - 0.5;
    const inRoad = Math.abs(wx) < half + (cloud(wy / 1.5, wx > 0 ? 3 : 9, 5) - 0.5) * 3.2;
    const near = clamp((y - HORIZON) / 120);
    if (!inRoad) return (road.length + Math.round(clamp(cloud(wx / 1.6, wy / 1.1, 21) * 1.5 - 0.3 + near * 0.12 + dots * 0.22) * (side.length - 1))) / pick;
    const r = Math.floor(wy / (tile * 0.62)), off = (r & 1) * 0.5 + hash(r, 3) * 0.3;
    const fx = wx / tile + off, k = Math.floor(fx), ex = fx - k, ey = wy / (tile * 0.62) - r;
    const thinX = 11 / (t * tile), thinY = (t * t) / 1300 * tile * 0.62;
    if (t > 34 && (ex < thinX || (thinY > 2.6 && ey < 1.1 / thinY))) return (hot && hash(k, r, 8) < 0.34 ? pick : pick - 1) / pick;
    const tone = hash(k, r, 4) * 0.45 + cloud(x / 26, y / 9, 31) * 0.5 + near * 0.08 + (ey > 0.8 ? 0.13 : 0) + dots * 0.22;
    return Math.round(clamp(tone) * (road.length - 1)) / pick;
  });
};

/** Tufts, clods and pebbles on the open ground, bigger the nearer they lie */
const litter = (c: Ctx, { side, half }: Ground, kind: 'tuft' | 'stone') => {
  const dark = side[0], mid = side[side.length - 2], lit = side[side.length - 1];
  const spots = Array.from({ length: 230 }, (_, i) => ({ i, x: hash(i, 71) * ART_W, y: HORIZON + 8 + hash(i, 72) ** 1.35 * 215 })).sort((a, b) => a.y - b.y);
  for (const { i, x, y } of spots) {
    const t = y - HORIZON + 12, z = 1 + (t / 60) * (0.5 + hash(i, 73) * 0.8);
    if (Math.abs((x - VANISH) / t) * 10 < half + 2.4) continue;
    if (kind === 'tuft') {
      ellipse(c, x + 1, y + 1, Math.round(z * 1.6), 1, dark);
      for (let k = -2; k <= 2; k++) line(c, x + k * z * 0.5, y, x + k * z * 1.1, y - z * (2.6 - Math.abs(k) * 0.6), 1, (k + i) % 3 === 0 ? lit : mid);
    } else {
      const w = Math.max(1, Math.round(z * 1.4)), h = Math.max(1, Math.round(z * 0.7));
      ellipse(c, x + 1, y + 1, w + 1, h, dark); ellipse(c, x, y, w, h, mid); box(c, x - w * 0.6, y - h, w, 1, lit);
    }
  }
};

interface Room { ground: Ground; disc: readonly [string, string, string]; rim: string; edge: string; shade: string; litter?: 'tuft' | 'stone'; wall: (c: Ctx) => void; after?: (c: Ctx) => void }
const ROOMS: Record<RoomId, Room> = {
  // Graves among burning trees under a red moon
  pyre: {
    ground: { road: ['#6a3226', '#7f3f2c', '#965036', '#ab6442'], side: ['#3a1512', '#4c1c16', '#60261b', '#7a3420'], joint: '#3d1712', half: 13, hot: '#f0792a' },
    disc: ['#b67a55', '#c58c63', '#d59f73'], rim: '#54241a', edge: '#eec08c', shade: '#34110e', litter: 'stone',
    wall(c) {
      field(c, 0, 0, ART_W, HORIZON, ['#23090b', '#3d0f10', '#641a15', '#93301a', '#c94f1f', '#f08a34'], (x, y) => clamp((y / HORIZON) ** 1.5 * 0.85 + cloud(x / 70, y / 26, 3) * 0.55 - 0.2));
      glow(c, 300, 30, 60, '#c94f1f', 0.55); ellipse(c, 300, 30, 17, 17, '#d8452a'); ellipse(c, 296, 27, 13, 13, '#ee6a3c'); for (const [x, y, r] of [[304, 36, 4], [292, 24, 3], [306, 24, 2]]) ellipse(c, x, y, r, r, '#c23a24');
      for (let i = 0; i < 44; i++) flame(c, i * 15 + hash(i, 1) * 9, HORIZON, 16 + hash(i, 2) * 12, 18 + hash(i, 3) * 44, ['#c2411a', '#ea7424', '#ffb347'], i);
      for (const [x, s, k] of [[40, 116, 2], [150, 96, 5], [238, 80, 8], [388, 84, 11], [556, 108, 14], [618, 122, 17]]) bareTree(c, x, HORIZON, s, '#2a0b0c', k, (hash(k, 2) - 0.5) * 0.3);
      for (let i = 0; i < 24; i++) flame(c, 10 + i * 27 + hash(i, 5) * 12, HORIZON + 2, 12 + hash(i, 6) * 10, 8 + hash(i, 7) * 20, ['#ea7424', '#ffb347', '#ffe48c'], i + 60);
      const s: Stone = ['#200a0b', '#3a1614', '#e07a35'];
      for (const [x, w, h, k] of [[84, 26, 52, 'round'], [196, 15, 60, 'spire'], [352, 18, 30, 'round'], [414, 12, 38, 'cross'], [520, 22, 40, 'slab'], [588, 30, 66, 'round']] as const) {
        headstone(c, x, HORIZON + 4, w, h, k, s, x);
        if (k !== 'cross') { box(c, x - 1, HORIZON - h * 0.62, 2, h * 0.4, '#ff8a3a'); box(c, x - w / 5, HORIZON - h * 0.5, w / 2.5, 2, '#ff8a3a'); }
      }
      for (let i = 0; i < 90; i++) box(c, hash(i, 31) * ART_W, hash(i, 32) * HORIZON, 1 + (i % 3 ? 0 : 1), 1, i % 2 ? '#ffb347' : '#f0792a');
    },
    after(c) { haze(c, 0, HORIZON, ART_W, 26, '#f08a34', (x, y) => 0.5 * (1 - (y - HORIZON) / 26) * (0.4 + cloud(x / 30, y / 8, 9))); },
  },

  // A church with the roof gone and water on the floor
  nave: {
    ground: { road: ['#1d4550', '#265561', '#336874', '#437d87'], side: ['#1d4550', '#265561'], joint: '#163742', half: 90, tile: 3.4 },
    disc: ['#8ba9a8', '#9ebab6', '#b3ccc5'], rim: '#36545a', edge: '#d9ebe2', shade: '#112d37',
    wall(c) {
      field(c, 0, 0, ART_W, HORIZON, ['#0d1f29', '#14303b', '#1f4550', '#33606a', '#548388', '#86b0ad'], (x, y) => clamp(0.95 - Math.hypot((x - 400) / 300, (y - 60) / 120) + cloud(x / 60, y / 30, 4) * 0.3));
      // Far apse, lit from the hole in the roof
      for (const dx of [-60, -20, 20, 60]) { pointed(c, 400 + dx, HORIZON, 15, 62, '#8fb8b3'); pointed(c, 400 + dx, HORIZON, 11, 64, '#c5dfd4'); box(c, 399 + dx, 46, 2, HORIZON - 46, '#6f9a99'); box(c, 389 + dx, 80, 22, 2, '#6f9a99'); }
      ellipse(c, 400, 22, 17, 17, '#6f9a99'); ellipse(c, 400, 22, 14, 14, '#e4f3e6'); for (let i = 0; i < 6; i++) line(c, 400, 22, 400 + Math.cos(i * 1.047) * 14, 22 + Math.sin(i * 1.047) * 14, 1, '#6f9a99'); ellipse(c, 400, 22, 4, 4, '#6f9a99');
      // Side bays, bigger the nearer they come
      for (const [x, r, top] of [[292, 25, 56], [508, 25, 56], [216, 34, 50], [584, 34, 50], [112, 46, 44], [688, 46, 44], [-10, 52, 40]]) {
        pointed(c, x, HORIZON, r + 7, top, '#10262f'); pointed(c, x, HORIZON, r + 5, top, '#2f5560'); pointed(c, x, HORIZON, r, top, '#152f3a');
        pointed(c, x, HORIZON, r * 0.5, top + 22, '#2d5963'); pointed(c, x, HORIZON, r * 0.4, top + 25, '#4b7a80'); box(c, x - 1, top + 12, 2, HORIZON - top, '#1d3f4a');
      }
      for (const [x, w] of [[258, 9], [542, 9], [164, 13], [634, 13], [48, 17]]) {
        box(c, x - w, 0, w * 2, HORIZON, '#17323c'); for (let k = 0; k < 3; k++) { box(c, x - w + 2 + k * w * 0.62, 0, w * 0.36, HORIZON, '#335a64'); box(c, x - w + 2 + k * w * 0.62, 0, 1, HORIZON, x < 400 ? '#4d7a82' : '#6d9b9f'); }
        for (const y of [38, HORIZON - 9]) { box(c, x - w - 3, y, w * 2 + 6, 6, '#4d7a82'); box(c, x - w - 3, y, w * 2 + 6, 1, '#8fb8b3'); box(c, x - w - 3, y + 5, w * 2 + 6, 1, '#10262f'); }
      }
      haze(c, 250, 0, 330, HORIZON, '#d3ebdf', (x, y) => { const d = Math.abs(x - 400 - (y - 22) * 0.35) / (20 + y * 0.55); return d < 1 && y > 20 ? 0.3 * (1 - d * 0.6) * (0.6 + 0.6 * soft(x / 9 - y / 22, 1, 6)) : 0; });
      for (const [x, y, l] of [[86, 0, 34], [196, 0, 22], [330, 0, 18], [470, 0, 24], [606, 0, 40]]) for (let i = 0; i < l; i += 2) { box(c, x + Math.sin(i / 5) * 2, y + i, 1, 2, '#1d3f3c'); if (i % 6 === 0) ellipse(c, x + 2 + Math.sin(i / 5) * 2, i, 2, 1, '#3d6a58'); }
      mist(c, 92, '#a9cdc6', 0.8, 5);
    },
    after(c) {
      field(c, 0, HORIZON, ART_W, ART_H - HORIZON, ['#1a404c', '#2a5b68', '#457f88', '#7fb1b0', '#c9e6da'], (x, y) => {
        const t = y - HORIZON + 6, wave = cloud(((x - VANISH) / t) * 5, 900 / t, 40);
        const shaft = clamp(1 - Math.abs(x - 420 + (y - HORIZON) * 0.15 + Math.sin(y * 1.3) * 9) / (46 + t * 0.25));
        const dry = y < 300 && cloud(((x - VANISH) / t) * 1.4, 260 / t, 44) > 0.6;
        const v = 0.12 + wave * 0.45 + shaft * 0.45 * (0.5 + wave) + (wave > 0.62 ? 0.16 : 0);
        return dry ? -1 : clamp(v);
      });
      for (let i = 0; i < 46; i++) { const y = HORIZON + 4 + hash(i, 1) ** 1.6 * 200, w = 6 + ((y - HORIZON) / 9) * hash(i, 3); box(c, hash(i, 2) * ART_W, y, w, 1, i % 3 ? '#7fb1b0' : '#d9f0e2'); }
    },
  },

  // Deep trees with a green clearing
  wood: {
    ground: { road: ['#4b8a62', '#5b9c6c', '#6eae78', '#86c088'], side: ['#174a40', '#1f5a48', '#2b6e52', '#3b835c'], joint: '#357252', half: 12, tile: 3 },
    disc: ['#9ab58c', '#abc498', '#bed3a8'], rim: '#33594a', edge: '#e0eec4', shade: '#123a35', litter: 'tuft',
    wall(c) {
      field(c, 0, 0, ART_W, HORIZON, ['#06222a', '#0b3338', '#134a47', '#226655', '#3f8a68', '#79ba86', '#b6dfa2'], (x, y) => clamp(1 - Math.hypot((x - 410) / 330, (y - 96) / 130) + (cloud(x / 40, y / 30, 2) - 0.5) * 0.45));
      for (let i = 0; i < 26; i++) { const x = hash(i, 1) * ART_W, near = Math.abs(x - 410) < 90; trunk(c, x, 3 + hash(i, 2) * 5, HORIZON, near ? ['#3f8a68', '#4f9a74', '#79ba86'] : ['#0f4042', '#17504c', '#23665a'], i); }
      for (let i = 0; i < 20; i++) leaves(c, i * 34, 6 + hash(i, 4) * 16, 26, 14, ['#0c3a3c', '#155049', '#23695a'], i + 70);
      mist(c, 70, '#8fcb94', 0.65, 7);
      for (const [x, w, h, k] of [[250, 15, 28, 'round'], [334, 11, 22, 'round'], [534, 14, 32, 'slab']] as const) headstone(c, x, HORIZON + 2, w, h, k, ['#1c4a44', '#3a7362', '#8fc79a'], x);
      for (const [x, w] of [[36, 30], [128, 20], [206, 13], [574, 17], [622, 32]]) trunk(c, x, w, HORIZON + 5, ['#06191f', '#103237', '#2f7a62'], x, x > 410);
      for (let i = 0; i < 24; i++) { const x = i * 28 + hash(i, 8) * 12, far = Math.abs(x - 410) / 300; leaves(c, x, HORIZON - 1 - far * 8, 20, 7 + far * 10, ['#0b3336', '#175248', '#2b7558', '#58a572'], i + 120); }
      for (const [x, y, rx, ry] of [[10, 10, 80, 32], [110, 0, 70, 24], [220, -4, 56, 18], [330, -8, 60, 15], [560, -2, 66, 24], [636, 14, 60, 38]]) leaves(c, x, y, rx, ry, ['#051a20', '#0b2e33', '#17504a', '#2e7a5e'], x + 200, rx * ry * 0.3);
      for (let i = 0; i < 26; i++) box(c, 230 + hash(i, 51) * 330, 40 + hash(i, 52) * 80, 1, 1, '#eaf7b8');
    },
    after(c) { grass(c, HORIZON + 5, ['#175248', '#2b7558', '#58a572', '#86c088'], 9); },
  },

  // Rows of graves under snow, in a lilac fog
  frost: {
    ground: { road: ['#a9bde0', '#b9cbe8', '#cbdaf0', '#dee9f7'], side: ['#c4d4ee', '#d6e2f4', '#e6eefa', '#f6faff'], joint: '#8ea4cf', half: 11, tile: 3 },
    disc: ['#dbe6f5', '#e8f0fa', '#f6faff'], rim: '#7f95c4', edge: '#ffffff', shade: '#93a7d2', litter: 'tuft',
    wall(c) {
      field(c, 0, 0, ART_W, HORIZON, ['#4a59a0', '#5f70b6', '#7a8cca', '#9bacdc', '#becbeb', '#e2e9f7'], (x, y) => clamp(1.05 - Math.hypot((x - 380) / 420, (y - 118) / 140) + (cloud(x / 60, y / 24, 6) - 0.5) * 0.5));
      // The town of the dead behind, two rows into the fog
      for (let i = 0; i < 17; i++) { const x = 20 + i * 38 + hash(i, 1) * 16, h = 22 + hash(i, 2) * 34; if (hash(i, 3) < 0.4) poly(c, '#a5b4df', [x - 7, HORIZON], [x - 5, HORIZON - h], [x, HORIZON - h - 26], [x + 5, HORIZON - h], [x + 7, HORIZON]); else box(c, x - 9, HORIZON - h, 18, h, '#aebce3'); }
      mist(c, 76, '#d5dff3', 0.8, 3);
      for (let i = 0; i < 18; i++) headstone(c, 16 + i * 36 + hash(i, 4) * 14, HORIZON, 8 + hash(i, 5) * 6, 16 + hash(i, 6) * 20, (['round', 'spire', 'slab', 'cross'] as const)[Math.floor(hash(i, 7) * 4)], ['#7387c2', '#8b9dd0', '#e8effb'], i);
      mist(c, 92, '#e2e9f7', 0.75, 8);
      const s: Stone = ['#3d4a86', '#5b6ba8', '#cfdbf3'];
      for (const [x, w, h, k] of [[70, 30, 62, 'round'], [170, 16, 74, 'spire'], [246, 24, 34, 'slab'], [534, 18, 60, 'spire'], [594, 32, 52, 'round']] as const) {
        headstone(c, x, HORIZON + 4, w, h, k, s, x);
        const r = k === 'round' ? w / 2 : k === 'slab' ? w / 2 : 3;
        for (let i = -r; i <= r; i++) { const lift = k === 'round' ? Math.sqrt(1 - (i / (r + 0.5)) ** 2) * (w / 2) - w / 2 : 0; box(c, x + i, HORIZON + 2 - h - lift, 1, 3 + hash(Math.round(i), x) * 4, '#f8fbff'); }
        ellipse(c, x, HORIZON + 4, w * 0.9, 4, '#f3f8ff');
      }
      bareTree(c, 14, HORIZON + 4, 150, '#36437c', 3, 0.16); bareTree(c, 628, HORIZON + 4, 144, '#36437c', 12, -0.2); bareTree(c, 312, HORIZON, 60, '#7f90c8', 21);
    },
    after(c) {
      for (let i = 0; i < 30; i++) ellipse(c, i * 23 + hash(i, 1) * 12, HORIZON + 1, 18 + hash(i, 2) * 14, 3 + Math.floor(hash(i, 3) * 3), i % 2 ? '#e6eefa' : '#f8fbff');
      for (let i = 0; i < 150; i++) box(c, hash(i, 41) * ART_W, hash(i, 42) * ART_H, i % 5 ? 1 : 2, i % 5 ? 1 : 2, '#ffffff');
    },
  },

  // Old machinery left running at the bottom of a cave
  cavern: {
    ground: { road: ['#7a6647', '#8b7552', '#9d865f', '#b0996e'], side: ['#473a2a', '#574834', '#685740', '#7b684c'], joint: '#4c3e2c', half: 15, tile: 3.4 },
    disc: ['#b8a27a', '#c7b189', '#d6c29a'], rim: '#57472f', edge: '#ecdcb2', shade: '#32291d', litter: 'stone',
    wall(c) {
      field(c, 0, 0, ART_W, HORIZON, ['#1c241f', '#2a3a33', '#3e5a4e', '#5b8170', '#86ab92', '#bcd3ae'], (x, y) => clamp(1.02 - Math.hypot((x - 420) / 210, (y - 78) / 105) + (cloud(x / 34, y / 40, 5) - 0.5) * 0.5));
      // Far pillars of rock in the haze
      for (const [x, w, h] of [[352, 20, 70], [398, 12, 46], [470, 24, 58], [516, 16, 86]]) for (let y = HORIZON - h; y < HORIZON; y++) { const r = w * (0.35 + 0.3 * ((y - HORIZON + h) / h)) + soft(y / 5, x, 3) * 5; box(c, x - r, y, r * 2, 1, '#5b8170'); box(c, x - r, y, 2, 1, '#86ab92'); }
      mist(c, 84, '#a8c6a4', 0.6, 4);
      // Rock closing in from both sides and above
      const rock = ['#1d1710', '#2f261a', '#463926', '#5f4e34', '#7d6845'];
      field(c, 0, 0, ART_W, HORIZON, rock, (x, y) => {
        const left = 246 - y * 0.55 + (cloud(1, y / 15, 8) - 0.5) * 70, right = 556 + y * 0.12 + (cloud(2, y / 13, 9) - 0.5) * 60, roof = 12 + (cloud(x / 24, 1, 10) - 0.4) * 34;
        if (x > left && x < right && y > roof) return -1;
        const rim = Math.min(Math.abs(x - left), Math.abs(x - right), Math.abs(y - roof) * 1.4);
        return clamp(cloud(x / 26, y / 11, 12) * 0.95 - 0.14 + (rim < 5 ? 0.3 : 0));
      });
      for (let i = 0; i < 26; i++) { const x = 180 + i * 16 + hash(i, 1) * 9, l = 10 + hash(i, 2) * 34; poly(c, '#2f261a', [x - 5, 8], [x + 5, 8], [x + 1, 14 + l]); line(c, x - 3, 10, x, 10 + l, 1, '#6d5a3c'); }
      // The boiler
      for (const [x0, y0, x1, y1] of [[0, 34, 96, 34], [160, 40, 214, 40], [214, 40, 214, HORIZON], [40, 34, 40, HORIZON], [128, 0, 128, 40]]) { line(c, x0, y0, x1, y1, 11, '#241b12'); line(c, x0, y0, x1, y1, 7, '#77583a'); line(c, x0 - 2, y0 - 1, x1 - 2, y1 - 1, 2, '#b98e5a'); }
      for (const [x, y] of [[40, 70], [214, 74], [70, 34], [128, 14]]) { box(c, x - 8, y, 16, 5, '#3b2b1b'); box(c, x - 8, y, 16, 1, '#b98e5a'); }
      ellipse(c, 128, 78, 47, 47, '#1d150e'); field(c, 80, 30, 97, 97, ['#33241a', '#553c28', '#7a5a39', '#a37b4c', '#cda267'], (x, y) => (Math.hypot(x - 128, y - 78) < 44 ? clamp(0.75 - Math.hypot(x - 112, y - 58) / 78 + (cloud(x / 9, y / 9, 3) - 0.5) * 0.35) : -1));
      for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; box(c, 127 + Math.cos(a) * 39, 77 + Math.sin(a) * 39, 2, 2, '#e3bf82'); }
      box(c, 84, 76, 88, 3, '#33241a'); for (let i = 0; i < 9; i++) box(c, 90 + i * 9, 72, 2, 2, '#e3bf82');
      ellipse(c, 128, 60, 13, 13, '#241810'); ellipse(c, 128, 60, 10, 10, '#e8862e'); ellipse(c, 126, 58, 6, 6, '#ffd27a'); line(c, 118, 60, 138, 60, 1, '#241810'); line(c, 128, 50, 128, 70, 1, '#241810');
      box(c, 108, 92, 40, 22, '#1b130c'); for (let i = 0; i < 6; i++) flame(c, 113 + i * 6, 113, 7, 12 + hash(i, 1) * 6, ['#c2511e', '#f29a3a', '#ffe08a'], i); for (let i = 0; i < 5; i++) box(c, 112 + i * 8, 92, 2, 22, '#4a3524');
      box(c, 96, 114, 64, HORIZON - 114, '#33261a'); box(c, 96, 114, 64, 2, '#8c6a42');
      // What is left of an arcade
      for (const x of [580, 628]) { pointed(c, x, HORIZON, 26, 72, '#2c2318'); pointed(c, x, HORIZON, 24, 73, '#8a7350'); pointed(c, x, HORIZON, 17, 76, '#1f1a13'); for (let y = 78; y < HORIZON; y += 9) { box(c, x - 24, y, 7, 1, '#4c3e2c'); box(c, x + 17, y, 7, 1, '#4c3e2c'); } }
      for (const [x, y] of [[262, 96], [602, 66], [20, 92]]) { box(c, x, y - 12, 1, 8, '#1c1610'); box(c, x - 3, y - 4, 7, 9, '#2a2016'); box(c, x - 1, y - 2, 3, 5, '#ffd27a'); glow(c, x, y, 26, '#f0a548', 0.55); }
    },
    after(c) { for (let i = 0; i < 26; i++) { const x = i * 26 + hash(i, 1) * 16, r = 3 + Math.floor(hash(i, 2) * 6); if (Math.abs(x - 420) > 90) { ellipse(c, x, HORIZON + 1, r + 3, r, '#2f261a'); ellipse(c, x - 1, HORIZON - 1, r, r - 1, '#6d5a3c'); ellipse(c, x - 2, HORIZON - 2, r - 2, Math.max(1, r - 3), '#937b54'); } } },
  },

  // Broken arches over heaped bone, by candlelight
  ossuary: {
    ground: { road: ['#4b5a66', '#586874', '#677883', '#788a93'], side: ['#2c3a40', '#374749', '#435550', '#516658'], joint: '#2b373f', half: 14, tile: 3 },
    disc: ['#a3aca6', '#b3bbb2', '#c4cbbf'], rim: '#3b4850', edge: '#e4e6d4', shade: '#1f2a31', litter: 'stone',
    wall(c) {
      field(c, 0, 0, ART_W, HORIZON, ['#0f1a21', '#192a33', '#284048', '#3f5d65', '#64858a', '#93b0ae'], (x, y) => clamp(0.98 - Math.hypot((x - 430) / 280, (y - 74) / 125) + (cloud(x / 50, y / 24, 7) - 0.5) * 0.45));
      for (const x of [366, 430, 494]) { pointed(c, x, HORIZON, 27, 64, '#557379'); pointed(c, x, HORIZON, 21, 67, '#82a19f'); pointed(c, x, HORIZON, 14, 74, '#9db8b2'); box(c, x - 1, 44, 2, HORIZON - 44, '#557379'); box(c, x - 21, 84, 42, 2, '#557379'); }
      mist(c, 78, '#9db8b2', 0.7, 6);
      // Three great arches; the middle one has come down
      const arch = (x: number, r: number, from: number, to: number) => {
        for (let a = from; a <= to; a += 0.011) for (let k = 0; k < 15; k++) { const y = 78 - Math.sin(a) * (r + k) * 0.98, px = x - Math.cos(a) * (r + k); box(c, px, y, 2, 2, k === 0 || k === 14 ? '#121b20' : Math.floor(a * 9) !== Math.floor((a - 0.02) * 9) ? '#1b272d' : k > 10 ? '#7b8f8f' : k > 4 ? '#51666b' : '#36484f'); }
      };
      arch(104, 74, 0, Math.PI); arch(318, 96, 0, 0.95); arch(318, 96, 2.42, Math.PI); arch(566, 78, 0, Math.PI);
      // A pillar under every foot of them, the fallen one's too
      for (const [x, w] of [[22, 13], [200, 23], [421, 13], [481, 13], [651, 13]]) { box(c, x - w, 76, w * 2, HORIZON - 76, '#141e24'); box(c, x - w + 2, 76, w * 1.3, HORIZON - 76, '#44585e'); box(c, x - w + 2, 76, 2, HORIZON - 76, '#7b8f8f'); for (let y = 84; y < HORIZON; y += 11) box(c, x - w + 2, y, w * 2 - 4, 1, '#26343b'); box(c, x - w - 3, 72, w * 2 + 6, 5, '#5d7276'); box(c, x - w - 3, 72, w * 2 + 6, 1, '#93a6a2'); }
      // Where it broke: ragged ends, and the stones it dropped
      for (const [x, y, w, h] of [[258, 0, 9, 5], [250, -2, 8, 4], [387, 12, 7, 6], [395, 4, 8, 5]]) { box(c, x, y, w, h, '#121b20'); box(c, x + 1, y, w - 2, h - 2, '#51666b'); }
      for (let i = 0; i < 34; i++) { const x = hash(i, 1) * ART_W, l = 6 + hash(i, 2) * 26; line(c, x, 0, x + (hash(i, 3) - 0.5) * 6, l, 1, i % 2 ? '#1a2a2a' : '#2f4a42'); }
      // The heap
      const heap = (cx: number, w: number, h: number, s: number) => { for (let i = 0; i < w * h * 0.09; i++) {
        const u = hash(i, s) * 2 - 1, v = hash(i, s, 1), x = cx + u * w, y = HORIZON + 3 - v * h * (1 - u * u);
        const t = ['#6f7467', '#8e917f', '#b0b198', '#d2d0b4'][Math.min(3, Math.floor(v * 3 + hash(i, s, 2) * 1.6))];
        if (hash(i, s, 3) < 0.3) { box(c, x - 1, y - 6, 8, 8, '#1d272b'); skull(c, x, y - 5, t, '#1d272b'); } else { const a = hash(i, s, 4) * 3, l = 4 + hash(i, s, 5) * 6; line(c, x + 1, y + 1, x + 1 + Math.cos(a) * l, y + 1 - Math.sin(a) * l * 0.5, 1, '#1d272b'); line(c, x, y, x + Math.cos(a) * l, y - Math.sin(a) * l * 0.5, 1, t); }
      } };
      heap(318, 88, 26, 5); heap(70, 90, 34, 6); heap(608, 66, 30, 7);
      for (const [x, y, w, h] of [[340, 118, 17, 12], [360, 121, 13, 9], [348, 110, 13, 9], [378, 122, 15, 8]]) { box(c, x, y, w, h, '#121b20'); box(c, x + 1, y + 1, w - 4, h - 3, '#51666b'); box(c, x + 1, y, w - 2, 1, '#93a6a2'); }
      for (const [x, h] of [[198, 12], [207, 7], [190, 8], [474, 11], [483, 7], [18, 13], [26, 8], [634, 12]]) { candle(c, x, 72, h); glow(c, x + 1, 68 - h, 22, '#f2a650', 0.45); }
    },
    after(c) {
      for (let i = 0; i < 22; i++) { const x = hash(i, 1) * ART_W, y = HORIZON + 8 + hash(i, 2) * 90; if (Math.abs(x - 462) < 130 && y > 150) continue; if (i % 3) line(c, x, y, x + 9, y + (hash(i, 3) - 0.5) * 5, 1, '#c4c5ac'); else skull(c, x, y, '#c4c5ac', '#1d272b'); }
      for (let i = 0; i < 24; i++) { const y = HORIZON + 4 + hash(i, 5) * 130; box(c, hash(i, 6) * ART_W, y, 6 + hash(i, 7) * 22, 1, '#a9bfbd'); }
    },
  },

  // A chapel on the hill with the weather right on top of it
  storm: {
    ground: { road: ['#565f75', '#667088', '#78839a', '#8f9aae'], side: ['#2e3946', '#394651', '#46555b', '#566765'], joint: '#363f52', half: 11 },
    disc: ['#a4abba', '#b5bbc8', '#c8cdd6'], rim: '#434b60', edge: '#e9edf3', shade: '#232a38', litter: 'tuft',
    wall(c) {
      field(c, 0, 0, ART_W, HORIZON, ['#1b2030', '#2a3145', '#3f4860', '#5b6580', '#838da6', '#b5bdce', '#e3e6ea'], (x, y) => clamp(0.82 - Math.hypot((x - 440) / 330, (y - 52) / 96) * 0.62 + (cloud(x / 62, y / 20, 14) - 0.5) * 1.15));
      for (const [x, h, k] of [[330, 40, 3], [372, 26, 5], [404, 34, 9], [520, 30, 4]]) { poly(c, '#4b5570', [x - 6, HORIZON], [x - 5, HORIZON - h], [x, HORIZON - h - 28], [x + 5, HORIZON - h], [x + 6, HORIZON]); box(c, x + 5, HORIZON - h * 0.6, 16 + k, h, '#4b5570'); }
      bolt(c, 250, 0, 112, 4, '#aeb8f0', '#ffffff', 3); glow(c, 250, 24, 70, '#cdd4f6', 0.4); bolt(c, 540, 0, 74, 9, '#aeb8f0', '#ffffff', 2);
      mist(c, 84, '#a8b1c4', 0.7, 2);
      // The chapel
      const d = '#171c28', m = '#323a4e', l = '#6e7892';
      box(c, 556, 58, 84, HORIZON - 58, d); box(c, 558, 60, 82, HORIZON - 60, m); poly(c, d, [548, 62], [600, 22], [652, 62]); poly(c, '#262d3f', [556, 60], [600, 27], [644, 60]); line(c, 549, 61, 600, 22, 2, l);
      box(c, 536, 36, 24, HORIZON - 36, d); box(c, 538, 38, 14, HORIZON - 38, m); box(c, 537, 38, 2, HORIZON - 38, l); poly(c, d, [533, 38], [548, -12], [563, 38]); line(c, 534, 37, 547, -6, 1, l);
      pointed(c, 548, 74, 5, 56, d); pointed(c, 548, 73, 3, 57, '#f3c56a'); pointed(c, 600, HORIZON, 17, 86, d); pointed(c, 600, HORIZON, 13, 88, '#0d1119'); ellipse(c, 600, 50, 7, 7, d); ellipse(c, 600, 50, 5, 5, '#f3c56a'); box(c, 595, 50, 11, 1, d); box(c, 600, 45, 1, 11, d);
      for (let y = 66; y < HORIZON; y += 8) for (let x = 560 + ((y / 8) & 1) * 7; x < 640; x += 14) if (hash(x, y) < 0.5 && Math.abs(x - 600) > 18) box(c, x, y, 8, 1, '#495470');
      bareTree(c, 52, HORIZON + 4, 150, '#141925', 7, 0.12); bareTree(c, 186, HORIZON, 74, '#2a3144', 15, -0.1);
      const s: Stone = ['#1a202d', '#465069', '#b2bbcf'];
      for (const [x, w, h, k] of [[108, 24, 46, 'round'], [152, 13, 34, 'cross'], [226, 26, 28, 'slab'], [286, 16, 40, 'round'], [348, 12, 24, 'round']] as const) headstone(c, x, HORIZON + 3, w, h, k, s, x);
      for (let x = 372; x < 534; x += 9) { box(c, x, 104, 2, HORIZON - 104, '#1a202d'); poly(c, '#1a202d', [x - 1, 104], [x + 1, 98], [x + 3, 104]); } box(c, 370, 109, 166, 2, '#1a202d'); box(c, 370, 121, 166, 2, '#1a202d');
    },
    after(c) {
      grass(c, HORIZON + 4, ['#232c37', '#394651', '#566765'], 5, 6);
      for (let i = 0; i < 40; i++) { const y = HORIZON + 5 + hash(i, 1) ** 1.4 * 190; box(c, 332 + (hash(i, 2) - 0.5) * (y - HORIZON) * 2, y, 5 + hash(i, 3) * 20, 1, '#c3cbdc'); }
      for (let i = 0; i < 230; i++) { const x = hash(i, 11) * ART_W, y = hash(i, 12) * ART_H, n = 4 + hash(i, 13) * 6; line(c, x, y, x - n * 0.35, y + n, 1, i % 3 ? '#7d88a2' : '#b5bdce'); }
    },
  },

  // A pale road through blue trees
  road: {
    ground: { road: ['#a98f78', '#bca188', '#cfb598', '#e0c9a8'], side: ['#26346a', '#31427d', '#40538f', '#5367a0'], joint: '#8a725f', half: 15, tile: 3.8 },
    disc: ['#d3bd9c', '#e0ccaa', '#ecdaba'], rim: '#6d5a5c', edge: '#fbeed0', shade: '#2a2c55', litter: 'tuft',
    wall(c) {
      field(c, 0, 0, ART_W, HORIZON, ['#141d48', '#1f2d63', '#30448a', '#4a62ab', '#7189c6', '#a2b4de', '#d2dcef'], (x, y) => clamp(1 - Math.hypot((x - 420) / 340, (y - 88) / 128) + (cloud(x / 48, y / 26, 11) - 0.5) * 0.4));
      ellipse(c, 372, 38, 15, 15, '#eef1f2'); ellipse(c, 369, 36, 11, 11, '#ffffff'); ellipse(c, 377, 42, 3, 2, '#cfd8ea'); glow(c, 372, 38, 54, '#d2dcef', 0.5);
      for (let i = 0; i < 20; i++) leaves(c, i * 34, 92 + hash(i, 3) * 14 - Math.abs(i * 34 - 420) / 9, 24, 22, ['#4a62ab', '#5c74b8'], i + 30);
      for (let i = 0; i < 16; i++) { const x = hash(i, 1) * ART_W; if (Math.abs(x - 430) > 60) trunk(c, x, 4 + hash(i, 2) * 5, HORIZON, ['#24356f', '#2f4382', '#4a62ab'], i); }
      mist(c, 78, '#a2b4de', 0.7, 3);
      for (const [x, w, warm] of [[26, 32, 0], [112, 22, 1], [208, 14, 0], [560, 24, 1], [618, 30, 0]]) trunk(c, x, w, HORIZON + 6, warm ? ['#241f3f', '#6a5560', '#c9a58c'] : ['#0d1433', '#19244f', '#3a509a'], x, x > 400);
      for (let i = 0; i < 26; i++) { const x = i * 26 + hash(i, 8) * 12, far = Math.abs(x - 420) / 300; leaves(c, x, HORIZON - far * 7, 19, 6 + far * 10, ['#131d4a', '#22326c', '#354a90', '#5f78bc'], i + 90); }
      for (const [x, y, rx, ry] of [[6, 8, 84, 34], [108, 0, 68, 26], [214, -4, 54, 18], [574, -2, 70, 26], [636, 16, 58, 36]]) leaves(c, x, y, rx, ry, ['#0b1130', '#141f4a', '#253674', '#4059a4'], x + 300, rx * ry * 0.3);
      // A stile, a lantern on its post, and something in flower
      for (const x of [262, 290, 318]) { box(c, x, 104, 4, 27, '#1c1c3a'); box(c, x, 104, 1, 27, '#8f7f86'); } for (const y of [109, 118]) { box(c, 258, y, 68, 3, '#3a3350'); box(c, 258, y, 68, 1, '#8f7f86'); }
      box(c, 166, 74, 3, 58, '#141a3a'); box(c, 158, 74, 11, 2, '#141a3a'); box(c, 156, 78, 8, 11, '#141a3a'); box(c, 158, 80, 4, 7, '#ffdf94'); glow(c, 160, 84, 34, '#f2c06a', 0.5);
      for (let i = 0; i < 110; i++) { const x = hash(i, 21) * ART_W; if (Math.abs(x - 400) > 110) box(c, x, HORIZON - 14 + hash(i, 22) * 16, 2, 2, ['#8a4fc0', '#b57be0', '#d9a8f0'][i % 3]); }
    },
    after(c) { grass(c, HORIZON + 5, ['#22326c', '#354a90', '#5f78bc', '#b59f8c'], 19); },
  },

  // The end of the building, where the wall should be
  eye: {
    ground: { road: ['#5a4442', '#6b524d', '#7d625a', '#917469'], side: ['#2f1c1e', '#402526', '#53302d', '#693d35'], joint: '#38211f', half: 13, hot: '#e2542c' },
    disc: ['#b3978a', '#c2a798', '#d2b9a8'], rim: '#4a2c2a', edge: '#efd9c6', shade: '#271416', litter: 'stone',
    wall(c) {
      field(c, 0, 0, ART_W, HORIZON, ['#120608', '#2c0d0e', '#571914', '#8f2d1b', '#cd4a26', '#f0814a', '#ffc58e'], (x, y) => {
        const dx = (x - 392) / 1.75, dy = y - 56, r = Math.hypot(dx, dy) + 0.01, a = Math.atan2(dy, dx) + Math.log(r) * 2.3;
        if (r < 13) return 0;
        const arms = cloud(Math.cos(a) * 2.6 + 9, Math.sin(a) * 2.6 + r / 60, 5) + 0.18 * Math.sin(a * 3);
        return clamp((r < 19 ? 0.95 : 1.05 - r / 190) * (0.35 + arms) - 0.06);
      });
      ellipse(c, 392, 56, 21, 12, '#070304');
      const ridge = (tone: string, lift: number, rough: number, s: number, lit: string) => { for (let x = 0; x < ART_W; x++) { const h = lift + cloud(x / rough, 1, s) * lift * 1.6; box(c, x, HORIZON - h, 1, h, tone); box(c, x, HORIZON - h, 1, 1, lit); } };
      ridge('#6b2a20', 17, 44, 3, '#b0492c'); mist(c, 88, '#c05a34', 0.45, 4); ridge('#3a1816', 9, 24, 8, '#7c3324');
      // Pieces of the floor going up into it
      for (let i = 0; i < 46; i++) { const a = hash(i, 1) * 6.28, r = 34 + hash(i, 2) * 90, x = 392 + Math.cos(a) * r * 1.75, y = 56 + Math.sin(a) * r * 0.8, z = 1 + hash(i, 3) * 4; if (y < 112) { poly(c, '#1c0a0b', [x - z, y], [x, y - z], [x + z * 1.4, y + 1], [x, y + z]); if (z > 3) line(c, x - z + 1, y, x, y - z + 1, 1, '#ffb27a'); } }
      // His filing cabinets, his clock and his lamp
      for (const [x, h] of [[18, 84], [54, 96], [90, 70], [566, 76], [602, 98], [636, 88]]) { box(c, x - 17, HORIZON - h, 34, h + 4, '#150a0c'); box(c, x - 15, HORIZON - h + 2, 30, h + 2, '#43302f'); box(c, x > 392 ? x - 15 : x + 13, HORIZON - h + 2, 2, h, '#c9683e'); for (let y = HORIZON - h + 6; y < HORIZON - 8; y += 15) { box(c, x - 12, y, 24, 12, '#2a1c1d'); box(c, x - 12, y, 24, 1, '#7a5a50'); box(c, x - 4, y + 4, 8, 4, '#cdb9a0'); } }
      box(c, 188, 34, 3, 98, '#150a0c'); box(c, 176, 128, 27, 4, '#150a0c'); ellipse(c, 189, 34, 17, 17, '#150a0c'); ellipse(c, 189, 34, 14, 14, '#e8dcc0'); line(c, 189, 34, 189, 24, 2, '#150a0c'); line(c, 189, 34, 196, 38, 2, '#150a0c'); ellipse(c, 189, 34, 1, 1, '#c2411a'); for (let i = 0; i < 12; i++) box(c, 188 + Math.cos(i * 0.5236) * 12, 33 + Math.sin(i * 0.5236) * 12, 1, 1, '#5a3a34');
      for (const [x, w, h, k] of [[262, 18, 30, 'round'], [520, 14, 34, 'cross']] as const) headstone(c, x, HORIZON + 3, w, h, k, ['#1c0c0d', '#4a2a28', '#e07a4a'], x);
      for (let i = 0; i < 60; i++) box(c, hash(i, 31) * ART_W, hash(i, 32) * HORIZON, 1, 1, i % 2 ? '#ffc58e' : '#f0814a');
    },
  },
};

const paintDisc = (c: Ctx, room: Room, side: 0 | 1) => {
  const { x, y } = SPOT[side];
  const rx = side ? 112 : 146, ry = side ? 19 : 26, thick = side ? 7 : 11;
  const cy = y - Math.round(ry * 0.34);
  ellipse(c, x + 4, cy + thick + 6, rx + 6, ry, room.shade);
  for (let i = thick; i > 0; i--) ellipse(c, x, cy + i, rx, ry, room.rim);
  // Blocks in the rim, as if cut from one ring of stone
  for (let i = 0; i < 15; i++) { const a = 0.25 + (i / 14) * (Math.PI - 0.5); box(c, x + Math.cos(a) * rx, cy + Math.sin(a) * ry + 1, 1, thick, room.shade); }
  ellipse(c, x, cy, rx, ry, room.edge);
  const top = (r: number, q: number) => field(c, x - rx, cy - ry, rx * 2, ry * 2 + 1, room.disc, (px, py) => (((px - x) / r) ** 2 + ((py - cy) / q) ** 2 < 1 ? clamp(cloud(px / 17, py / 5, side + 60) * 1.5 - 0.25) : -1));
  top(rx - 3, ry - 1);
  ellipse(c, x, cy, Math.round(rx * 0.74), Math.round(ry * 0.72), room.rim);
  top(Math.round(rx * 0.74) - 2, Math.round(ry * 0.72) - 1);
};

const cache = new Map<RoomId, HTMLCanvasElement>();
export const paintRoom = (id: RoomId): HTMLCanvasElement => {
  const done = cache.get(id);
  if (done) return done;
  const canvas = document.createElement('canvas');
  canvas.width = ART_W;
  canvas.height = ART_H;
  const c = canvas.getContext('2d', { willReadFrequently: true })!;
  const room = ROOMS[id];
  room.wall(c);
  paintGround(c, room.ground);
  if (room.litter) litter(c, room.ground, room.litter);
  room.after?.(c);
  paintDisc(c, room, 1);
  paintDisc(c, room, 0);
  cache.set(id, canvas);
  return canvas;
};
