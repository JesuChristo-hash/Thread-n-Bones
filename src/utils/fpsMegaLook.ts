/**
 * MEGASTRUCTURE LOOK: the dressed renderer path for campaign sectors.
 *
 * A layer that carries a `look` (src/data/megaLooks.ts) is drawn by the spans in this file: light baked from
 * the layer's own lamps with real shadows, glowing wall trims and ceiling panels, painted bands, planar
 * reflections and corruption veins. A layer without one never comes here, so Nacht, the combat range, the map
 * lab and the undressed sectors keep drawing exactly as they did.
 *
 * Nothing here touches collision, enemies or portals: it only reads the grid.
 */
import {
  isSolidDungeonTile,
  type MegaLight,
  type MegaLook,
  type MegaPattern,
  type MegaTrim,
  type MegaPanel,
} from '../data/dungeonLayouts';

const TEX = 128;
const TEX_M = 127;
/** Lightmap texels per tile side. */
const LM = 4;
const PAT = 64;

const LITTLE = new Uint8Array(new Uint32Array([0x01020304]).buffer)[0] === 0x04;
const DITHER = Float32Array.from([-8, 0, -6, 2, 4, -4, 6, -2, -5, 3, -7, 1, 7, -1, 5, -3], (v) => v * 0.7);

interface LookTex {
  r: Uint8Array | Uint8ClampedArray;
  g: Uint8Array | Uint8ClampedArray;
  b: Uint8Array | Uint8ClampedArray;
  emissive: Uint8Array | Uint8ClampedArray;
}

interface PointLight {
  x: number;
  y: number;
  r: number;
  g: number;
  b: number;
  radius: number;
  invRadiusSq: number;
  intensity: number;
}

/** The part of the renderer's frame context the look spans read. */
export interface LookFrame {
  u32: Uint32Array;
  BUF_W: number;
  BUF_H: number;
  halfHBuf: number;
  projH: number;
  t: number;
  mapW: number;
  mapH: number;
  lanR: number;
  lanG: number;
  lanB: number;
  lanStrength: number;
  fogR: number;
  fogG: number;
  fogB: number;
  megaStripR: number;
  megaStripG: number;
  megaStripB: number;
  megaStripEm: number;
  megaStripPulse: number;
  state: { depthBuf: Float32Array; acuityFogLut: Float32Array; acuityFlatLut: Float32Array };
}

interface PanelRt {
  mask: Uint8Array;
  r: number;
  g: number;
  b: number;
  em: number;
  gain: number;
  mode: MegaPanel['mode'];
}

/** One layer's look, compiled: lightmap, panel index grids and height tables. */
export interface LookRuntime {
  look: MegaLook;
  w: number;
  h: number;
  grid: number[][];
  ceilH: number[][] | null;
  lmW: number;
  lmH: number;
  steady: Float32Array<ArrayBuffer>;
  pulse: Float32Array<ArrayBuffer> | null;
  flick: Float32Array<ArrayBuffer> | null;
  /** This frame's light: steady + pulsing + flickering, three floats a texel. */
  lm: Float32Array<ArrayBuffer>;
  frameT: number;
  ceilPanel: Uint8Array;
  floorPanel: Uint8Array;
  panels: PanelRt[];
  hasCeilPanels: boolean;
  hasFloorPanels: boolean;
  pulseNow: number;
  flickNow: number;
}

function pack(r: number, g: number, b: number): number {
  const ri = r <= 0 ? 0 : r >= 255 ? 255 : r | 0;
  const gi = g <= 0 ? 0 : g >= 255 ? 255 : g | 0;
  const bi = b <= 0 ? 0 : b >= 255 ? 255 : b | 0;
  return LITTLE ? 0xff000000 | (bi << 16) | (gi << 8) | ri : (ri << 24) | (gi << 16) | (bi << 8) | 0xff;
}

function hashCell(x: number, y: number, s: number): number {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// ---------------------------------------------------------------------------
// Pattern masks: how strongly a band or panel covers the texture, 64x64 a tile
// ---------------------------------------------------------------------------
const PATTERNS = new Map<MegaPattern, Uint8Array>();

function patternAt(p: MegaPattern, x: number, y: number): number {
  switch (p) {
    case 'SOLID':
      return 255;
    case 'TUBE_X':
      return y >= 27 && y <= 36 && x >= 5 && x <= 58 ? 255 : y >= 23 && y <= 40 && x >= 2 && x <= 61 ? 1 : 0;
    case 'TUBE_Y':
      return x >= 27 && x <= 36 && y >= 5 && y <= 58 ? 255 : x >= 23 && x <= 40 && y >= 2 && y <= 61 ? 1 : 0;
    case 'LINE_X':
      return y >= 29 && y <= 34 ? 255 : y >= 26 && y <= 37 ? 1 : 0;
    case 'LINE_Y':
      return x >= 29 && x <= 34 ? 255 : x >= 26 && x <= 37 ? 1 : 0;
    case 'GRID': {
      const gx = x % 16;
      const gy = y % 16;
      if (x < 6 || x > 57 || y < 6 || y > 57) return x < 3 || x > 60 || y < 3 || y > 60 ? 0 : 1;
      return gx < 2 || gy < 2 ? 1 : 215;
    }
    case 'DISC': {
      const d = Math.hypot(x - 31.5, y - 31.5);
      return d < 17 ? 255 : d < 21 ? 1 : d < 23 ? 120 : d < 26 ? 1 : 0;
    }
    case 'RING': {
      const d = Math.hypot(x - 31.5, y - 31.5);
      return d > 22 && d < 27 ? 255 : d > 13 && d < 15 ? 150 : 0;
    }
    case 'HAZARD':
      return ((x + y) >> 3) & 1 ? 215 : 1;
    case 'TILE': {
      const row = y >> 4;
      const ox = (x + (row & 1) * 8) & 15;
      return ox < 1 || (y & 15) < 1 ? 60 : 190 + ((hashCell((x + (row & 1) * 8) >> 4, row, 5) * 30) | 0);
    }
    case 'GRATE':
      return x % 8 < 2 || y % 16 < 2 ? 1 : 150;
    case 'RIB':
      return x % 16 < 3 ? 255 : x % 16 < 5 ? 1 : 0;
    case 'CHEVRON': {
      const d = (y + Math.abs(x - 32)) & 31;
      return d < 9 ? 235 : 0;
    }
    case 'CROSS': {
      const a = Math.abs(x - 31.5);
      const b = Math.abs(y - 31.5);
      return (a < 5 && b < 20) || (b < 5 && a < 20) ? 255 : a > 27 || b > 27 ? 90 : 0;
    }
    case 'SIGIL': {
      const dx = x - 31.5;
      const dy = y - 31.5;
      const d = Math.hypot(dx, dy);
      if (d > 27 && d < 30) return 255;
      if (d > 20 && d < 21.6) return 150;
      const a = Math.atan2(dy, dx);
      const spoke = Math.abs((((a / (Math.PI / 4)) % 1) + 1.5) % 1 - 0.5) * d;
      if (d > 8 && d < 20 && spoke < 1.1) return 215;
      return d < 5 ? 255 : 0;
    }
    default:
      return 255;
  }
}

function getPattern(p: MegaPattern): Uint8Array {
  let m = PATTERNS.get(p);
  if (!m) {
    m = new Uint8Array(PAT * PAT);
    for (let y = 0; y < PAT; y++) for (let x = 0; x < PAT; x++) m[y * PAT + x] = patternAt(p, x, y);
    PATTERNS.set(p, m);
  }
  return m;
}

// ---------------------------------------------------------------------------
// Corruption veins: one tileable field, higher = nearer the middle of a vein
// ---------------------------------------------------------------------------
let VEINS: Uint8Array | null = null;
function getVeins(): Uint8Array {
  if (VEINS) return VEINS;
  const out = new Uint8Array(TEX * TEX);
  const noise = (x: number, y: number, cells: number, seed: number): number => {
    const fx = (x / TEX) * cells;
    const fy = (y / TEX) * cells;
    const ix = Math.floor(fx);
    const iy = Math.floor(fy);
    const sx = (fx - ix) * (fx - ix) * (3 - 2 * (fx - ix));
    const sy = (fy - iy) * (fy - iy) * (3 - 2 * (fy - iy));
    const c = (a: number, b: number) => hashCell(((a % cells) + cells) % cells, ((b % cells) + cells) % cells, seed);
    const top = c(ix, iy) + (c(ix + 1, iy) - c(ix, iy)) * sx;
    const bot = c(ix, iy + 1) + (c(ix + 1, iy + 1) - c(ix, iy + 1)) * sx;
    return top + (bot - top) * sy;
  };
  for (let y = 0; y < TEX; y++) {
    for (let x = 0; x < TEX; x++) {
      const wx = x + (noise(x, y, 8, 71) - 0.5) * 22;
      const wy = y + (noise(x, y, 8, 72) - 0.5) * 22;
      const a = 1 - Math.min(1, Math.abs(noise(wx + TEX, wy + TEX, 4, 11) - 0.5) * 9);
      const b = 1 - Math.min(1, Math.abs(noise(wx + TEX, wy + TEX, 8, 12) - 0.5) * 8);
      const blot = Math.max(0, noise(x, y, 4, 13) - 0.52) * 1.5;
      out[y * TEX + x] = Math.min(255, Math.max(a, b * 0.72, blot) * 255) | 0;
    }
  }
  VEINS = out;
  return out;
}

// ---------------------------------------------------------------------------
// Baking
// ---------------------------------------------------------------------------
function buildPanels(look: MegaLook, w: number, h: number, grid: number[][]) {
  const ceil = new Uint8Array(w * h);
  const floor = new Uint8Array(w * h);
  const panels: PanelRt[] = [];
  const lamps: MegaLight[] = [];
  for (const p of look.panels ?? []) {
    panels.push({
      mask: getPattern(p.pattern),
      r: p.rgb[0],
      g: p.rgb[1],
      b: p.rgb[2],
      em: p.em,
      gain: 1,
      mode: p.mode,
    });
    const id = panels.length;
    const dst = p.on === 'FLOOR' ? floor : ceil;
    const ex = p.every?.[0] ?? 1;
    const ey = p.every?.[1] ?? 1;
    for (let y = p.y0; y <= p.y1; y++) {
      for (let x = p.x0; x <= p.x1; x++) {
        if (x < 0 || y < 0 || x >= w || y >= h) continue;
        if ((x - p.x0) % ex !== 0 || (y - p.y0) % ey !== 0) continue;
        if (isSolidDungeonTile(grid[y][x])) continue;
        dst[y * w + x] = id;
        if (p.glow) {
          lamps.push({
            x: x + 0.5,
            y: y + 0.5,
            r: p.rgb[0] / 255,
            g: p.rgb[1] / 255,
            b: p.rgb[2] / 255,
            radius: p.glow[0],
            intensity: p.glow[1],
            mode: p.mode,
          });
        }
      }
    }
  }
  return { ceil, floor, panels, lamps };
}

/** Adds one lamp to a light buffer, shadowed by everything taller than a waist-high console. */
function splat(
  out: Float32Array,
  lmW: number,
  lmH: number,
  w: number,
  h: number,
  blocks: Uint8Array,
  L: { x: number; y: number; r: number; g: number; b: number; radius: number; intensity: number }
): void {
  const x0 = Math.max(0, Math.floor((L.x - L.radius) * LM));
  const x1 = Math.min(lmW - 1, Math.ceil((L.x + L.radius) * LM));
  const y0 = Math.max(0, Math.floor((L.y - L.radius) * LM));
  const y1 = Math.min(lmH - 1, Math.ceil((L.y + L.radius) * LM));
  const inv = 1 / (L.radius * L.radius);
  const ox = Math.floor(L.x);
  const oy = Math.floor(L.y);
  for (let ty = y0; ty <= y1; ty++) {
    const wy = (ty + 0.5) / LM;
    const cy = ty >> 2;
    for (let tx = x0; tx <= x1; tx++) {
      const cx = tx >> 2;
      if (blocks[cy * w + cx]) continue;
      const wx = (tx + 0.5) / LM;
      const dx = wx - L.x;
      const dy = wy - L.y;
      const f = (dx * dx + dy * dy) * inv;
      if (f >= 1) continue;
      let seen = true;
      const steps = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) * 3);
      for (let s = 1; s < steps; s++) {
        const k = s / steps;
        const gx = Math.floor(L.x + dx * k);
        const gy = Math.floor(L.y + dy * k);
        if ((gx === ox && gy === oy) || gx < 0 || gy < 0 || gx >= w || gy >= h) continue;
        if (blocks[gy * w + gx]) {
          seen = false;
          break;
        }
      }
      if (!seen) continue;
      const a = (1 - f) * (1 - f * 0.35) * L.intensity;
      const i = (ty * lmW + tx) * 3;
      out[i] += L.r * a;
      out[i + 1] += L.g * a;
      out[i + 2] += L.b * a;
    }
  }
}

/** Softens shadow edges among open texels, then bleeds light one texel into the walls so sampling never reads black. */
function soften(
  src: Float32Array<ArrayBuffer>,
  lmW: number,
  lmH: number,
  w: number,
  blocks: Uint8Array
): Float32Array<ArrayBuffer> {
  let cur = src;
  for (let pass = 0; pass < 3; pass++) {
    const fill = pass === 2;
    const out = new Float32Array(cur.length);
    for (let y = 0; y < lmH; y++) {
      for (let x = 0; x < lmW; x++) {
        const solid = blocks[(y >> 2) * w + (x >> 2)] === 1;
        const i = (y * lmW + x) * 3;
        if (fill !== solid) {
          out[i] = cur[i];
          out[i + 1] = cur[i + 1];
          out[i + 2] = cur[i + 2];
          continue;
        }
        let r = 0;
        let g = 0;
        let b = 0;
        let n = 0;
        for (let dy = -1; dy <= 1; dy++) {
          const ny = y + dy;
          if (ny < 0 || ny >= lmH) continue;
          for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx;
            if (nx < 0 || nx >= lmW || blocks[(ny >> 2) * w + (nx >> 2)]) continue;
            const j = (ny * lmW + nx) * 3;
            r += cur[j];
            g += cur[j + 1];
            b += cur[j + 2];
            n++;
          }
        }
        if (n > 0) {
          out[i] = r / n;
          out[i + 1] = g / n;
          out[i + 2] = b / n;
        }
      }
    }
    cur = out;
  }
  return cur;
}

export interface LookSource {
  grid: number[][];
  ceilH: number[][] | null;
  wallH: number[][] | null;
  look: MegaLook;
  /** Bulkheads, consoles and other fittings that shine by themselves. */
  fittings: () => MegaLight[];
  customLights?: MegaLight[];
}

/** Every look and band given the same fields in the same order: the spans read them millions of times a second. */
function evenOut(l: MegaLook): MegaLook {
  return {
    ambient: l.ambient,
    fog: l.fog,
    fogDensity: l.fogDensity,
    view: l.view,
    lantern: l.lantern,
    haze: l.haze ?? [3.6, 8.2, 0.84],
    shaft: l.shaft ?? 0,
    pitHaze: l.pitHaze ?? 6.5,
    lampReach: l.lampReach ?? [2.6, 5, 0.35],
    flat: l.flat ?? 1,
    wallTint: l.wallTint ?? [1, 1, 1],
    floorTint: l.floorTint ?? [1, 1, 1],
    ceilTint: l.ceilTint ?? [1, 1, 1],
    trims: (l.trims ?? []).map((t) => ({
      z0: t.z0,
      z1: t.z1,
      from: t.from,
      rgb: t.rgb,
      em: t.em,
      pattern: t.pattern ?? 'SOLID',
      mix: t.mix ?? 1,
      u0: t.u0 ?? 0,
      u1: t.u1 ?? 1,
      every: t.every ?? 1,
      phase: t.phase ?? 0,
      halo: t.halo ?? 0,
      haloGain: t.haloGain ?? 0.8,
      windows: t.windows,
      cells: t.cells,
      box: t.box,
      facing: t.facing,
      skipFeatures: t.skipFeatures ?? false,
      overFeatures: t.overFeatures ?? false,
      mode: t.mode,
    })),
    panels: l.panels,
    sheen: l.sheen ?? 0,
    stepLight: l.stepLight,
    beamGlow: l.beamGlow,
    pulseHz: l.pulseHz ?? 0.8,
    pulseMin: l.pulseMin ?? 0.3,
    veins: l.veins ?? 0,
    beacons: l.beacons,
    strip: l.strip,
    sky: l.sky,
    skyWindows: l.skyWindows ?? 1,
    pit: l.pit,
  };
}

function compile(src: LookSource): LookRuntime {
  const { grid } = src;
  const look = evenOut(src.look);
  const h = grid.length;
  const w = grid[0].length;
  const lmW = w * LM;
  const lmH = h * LM;
  const blocks = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const wh = src.wallH?.[y]?.[x] ?? 0;
      blocks[y * w + x] = isSolidDungeonTile(grid[y][x]) && !(wh > 0 && wh < 1.4) ? 1 : 0;
    }
  }
  const { ceil, floor, panels, lamps } = buildPanels(look, w, h, grid);
  const n = lmW * lmH * 3;
  const steady = new Float32Array(n);
  let pulse: Float32Array<ArrayBuffer> | null = null;
  let flick: Float32Array<ArrayBuffer> | null = null;
  const all: MegaLight[] = [...src.fittings(), ...(src.customLights ?? []), ...lamps];
  for (const L of all) {
    let dst = steady;
    if (L.mode === 'PULSE') dst = pulse ??= new Float32Array(n);
    else if (L.mode === 'FLICKER') dst = flick ??= new Float32Array(n);
    splat(dst, lmW, lmH, w, h, blocks, L);
  }
  const soft = soften(steady, lmW, lmH, w, blocks);
  return {
    look,
    w,
    h,
    grid,
    ceilH: src.ceilH,
    lmW,
    lmH,
    steady: soft,
    pulse: pulse ? soften(pulse, lmW, lmH, w, blocks) : null,
    flick: flick ? soften(flick, lmW, lmH, w, blocks) : null,
    lm: new Float32Array(n),
    frameT: -1,
    ceilPanel: ceil,
    floorPanel: floor,
    panels,
    hasCeilPanels: ceil.some((v) => v > 0),
    hasFloorPanels: floor.some((v) => v > 0),
    pulseNow: 1,
    flickNow: 1,
  };
}

const RUNTIMES = new Map<string, LookRuntime>();
const RUNTIME_CAP = 20;
let refSeq = 0;
const REF_IDS = new WeakMap<object, number>();
function refId(o: object | undefined): number {
  if (!o) return 0;
  let id = REF_IDS.get(o);
  if (id === undefined) {
    id = ++refSeq;
    REF_IDS.set(o, id);
  }
  return id;
}

/**
 * The compiled look of a layer. Keyed by what the light depends on (the walls, the look, the lamps), so layers
 * that share a map share a bake, and a door that opens or a stage that swaps its lamps bakes afresh.
 */
export function getLookRuntime(src: LookSource, t: number): LookRuntime {
  let hash = 2166136261;
  for (const row of src.grid) for (let x = 0; x < row.length; x++) hash = Math.imul(hash ^ (row[x] + 1), 16777619);
  if (src.wallH) {
    for (const row of src.wallH) {
      for (let x = 0; x < row.length; x++) if (row[x] > 0 && row[x] < 1.4) hash = Math.imul(hash ^ (x + 77), 16777619);
    }
  }
  const key = `${hash >>> 0}|${refId(src.look)}|${refId(src.customLights)}`;
  let rt = RUNTIMES.get(key);
  if (!rt) {
    if (RUNTIMES.size >= RUNTIME_CAP) RUNTIMES.delete(RUNTIMES.keys().next().value as string);
    rt = compile(src);
    RUNTIMES.set(key, rt);
  }
  rt.ceilH = src.ceilH;
  if (rt.frameT !== t) {
    rt.frameT = t;
    const lk = rt.look;
    const min = lk.pulseMin ?? 0.3;
    rt.pulseNow = min + (1 - min) * (0.5 + 0.5 * Math.sin(t * (lk.pulseHz ?? 0.8) * Math.PI * 2));
    const slot = Math.floor(t * 14);
    const drop = hashCell(slot, 3, 401);
    rt.flickNow = hashCell(Math.floor(t * 0.7), 9, 402) > 0.55 && drop > 0.5 ? 0.25 + drop * 0.4 : 1;
    const { lm, steady, pulse, flick, pulseNow, flickNow } = rt;
    if (!pulse && !flick) {
      if (rt.lm !== steady) rt.lm = steady;
    } else {
      for (let i = 0; i < lm.length; i++) {
        lm[i] = steady[i] + (pulse ? pulse[i] * pulseNow : 0) + (flick ? flick[i] * flickNow : 0);
      }
    }
    for (const p of rt.panels) p.gain = p.mode === 'PULSE' ? pulseNow : p.mode === 'FLICKER' ? flickNow : 1;
  }
  return rt;
}

/** Light sampled at a point: read back from SAMPLE after the call. */
export const SAMPLE = new Float32Array(3);
export function sampleLook(rt: LookRuntime, x: number, y: number): void {
  const fx = Math.max(0, Math.min(rt.lmW - 1.001, x * LM - 0.5));
  const fy = Math.max(0, Math.min(rt.lmH - 1.001, y * LM - 0.5));
  const ix = fx | 0;
  const iy = fy | 0;
  const ax = fx - ix;
  const ay = fy - iy;
  const { lm } = rt;
  const i = (iy * rt.lmW + ix) * 3;
  const j = i + rt.lmW * 3;
  const w00 = (1 - ax) * (1 - ay);
  const w10 = ax * (1 - ay);
  const w01 = (1 - ax) * ay;
  const w11 = ax * ay;
  SAMPLE[0] = lm[i] * w00 + lm[i + 3] * w10 + lm[j] * w01 + lm[j + 3] * w11;
  SAMPLE[1] = lm[i + 1] * w00 + lm[i + 4] * w10 + lm[j + 1] * w01 + lm[j + 4] * w11;
  SAMPLE[2] = lm[i + 2] * w00 + lm[i + 5] * w10 + lm[j + 2] * w01 + lm[j + 5] * w11;
}

/** Soft shoulder: light past 0.9 gives less and less, so a tile between four lamps is bright, not blank. */
function ease(v: number): number {
  return v <= 0.9 ? v : 0.9 + (v - 0.9) / (1 + (v - 0.9) * 1.5);
}

/** Ambient, lantern, baked light and any moving lights at one point, into SAMPLE. */
function lightAt(
  fc: LookFrame,
  rt: LookRuntime,
  x: number,
  y: number,
  lanX: number,
  lanY: number,
  lights: PointLight[],
  lmGain: number
): void {
  sampleLook(rt, x, y);
  const dx = x - lanX;
  const dy = y - lanY;
  const lan = fc.lanStrength / (1 + (dx * dx + dy * dy) * 0.17);
  const amb = rt.look.ambient;
  let r = amb[0] + lan * fc.lanR + SAMPLE[0] * lmGain;
  let g = amb[1] + lan * fc.lanG + SAMPLE[1] * lmGain;
  let b = amb[2] + lan * fc.lanB + SAMPLE[2] * lmGain;
  for (let l = 0; l < lights.length; l++) {
    const lt = lights[l];
    const ldx = x - lt.x;
    const ldy = y - lt.y;
    const f = (ldx * ldx + ldy * ldy) * lt.invRadiusSq;
    if (f < 1) {
      const a = (1 - f) * lt.intensity * lmGain;
      r += lt.r * a;
      g += lt.g * a;
      b += lt.b * a;
    }
  }
  // One factor for all three channels, so easing never washes a colour out
  const top = r > g ? (r > b ? r : b) : g > b ? g : b;
  const k = top > 0.9 ? ease(top) / top : 1;
  SAMPLE[0] = r * k;
  SAMPLE[1] = g * k;
  SAMPLE[2] = b * k;
}

// Light on a floor or ceiling is worked out for four columns at once: the row is as far away in all of them
const sharedCol = new Int32Array(256).fill(-9);
const sharedZ = new Float32Array(256);
const sharedRt: Array<LookRuntime | null> = new Array(256).fill(null);
const sharedLight = new Float32Array(256 * 3);
let sharedT = -1;

/** `lightAt` for a row of a flat span, shared between neighbouring columns. Result in SAMPLE. */
function lightRow(
  fc: LookFrame,
  rt: LookRuntime,
  i: number,
  y: number,
  z: number,
  x: number,
  wy: number,
  lanX: number,
  lanY: number,
  lights: PointLight[],
  gain: number
): void {
  if (sharedT !== fc.t) {
    sharedT = fc.t;
    sharedCol.fill(-9);
  }
  const q = (y >> 2) & 255;
  if ((i & 3) !== 0 && sharedCol[q] === (i & ~3) && sharedZ[q] === Math.fround(z) && sharedRt[q] === rt) {
    SAMPLE[0] = sharedLight[q * 3];
    SAMPLE[1] = sharedLight[q * 3 + 1];
    SAMPLE[2] = sharedLight[q * 3 + 2];
    return;
  }
  lightAt(fc, rt, x, wy, lanX, lanY, lights, gain);
  sharedCol[q] = i & ~3;
  sharedZ[q] = z;
  sharedRt[q] = rt;
  sharedLight[q * 3] = SAMPLE[0];
  sharedLight[q * 3 + 1] = SAMPLE[1];
  sharedLight[q * 3 + 2] = SAMPLE[2];
}

/** Light on a prop standing at x, y. */
export function lightProp(
  fc: LookFrame,
  rt: LookRuntime,
  x: number,
  y: number,
  lanX: number,
  lanY: number,
  lights: PointLight[]
): void {
  lightAt(fc, rt, x, y, lanX, lanY, lights, 1);
}

const vertFogOf = (look: MegaLook, z: number, eyeZ = 0): number => {
  if (look.shaft) {
    const d = Math.abs(z - eyeZ) - 1.7;
    return d > 0 ? Math.min(1, d / 1.65) : 0;
  }
  const from = look.haze?.[0] ?? 3.6;
  if (z > from) return Math.min(look.haze?.[2] ?? 0.84, (z - from) / (look.haze?.[1] ?? 8.2));
  if (z < -2) return Math.min(0.94, (-2 - z) / (look.pitHaze ?? 6.5));
  return 0;
};

/** How thick the air is at a height, for props that stand in a dressed layer. */
export function lookVertFog(rt: LookRuntime, z: number, eyeZ: number): number {
  return vertFogOf(rt.look, z, eyeZ);
}

// ---------------------------------------------------------------------------
// Walls
// ---------------------------------------------------------------------------
const ACT_MAX = 8;
const act: Array<MegaTrim | null> = new Array(ACT_MAX).fill(null);
const actZ0 = new Float32Array(ACT_MAX);
const actZ1 = new Float32Array(ACT_MAX);
const actU = new Float32Array(ACT_MAX);
const actGain = new Float32Array(ACT_MAX);
const actMask: Array<Uint8Array> = new Array(ACT_MAX);
const paint = new Uint8Array(ACT_MAX);

function gatherTrims(
  rt: LookRuntime,
  wx: number,
  wy: number,
  cell: number,
  side: number,
  wallX: number,
  floorZ: number,
  ceilZ: number,
  hasFeature: boolean
): number {
  const trims = rt.look.trims;
  if (!trims) return 0;
  let n = 0;
  const along = side === 0 ? wy : wx;
  for (let i = 0; i < trims.length && n < ACT_MAX; i++) {
    const tr = trims[i];
    if (tr.cells ? !tr.cells.includes(cell) : hasFeature && tr.skipFeatures) continue;
    if (tr.every && (along + (tr.phase ?? 0)) % tr.every !== 0) continue;
    if (tr.box && (wx < tr.box[0] || wy < tr.box[1] || wx > tr.box[2] || wy > tr.box[3])) continue;
    if (tr.facing && tr.facing !== (side === 0 ? 'X' : 'Y')) continue;
    const u0 = tr.u0 ?? 0;
    const u1 = tr.u1 ?? 1;
    const halo = tr.halo ?? 0;
    const du = wallX < u0 ? u0 - wallX : wallX > u1 ? wallX - u1 : 0;
    if (du > 0 && du >= halo) continue;
    const base = tr.from === 'CEIL' ? ceilZ : tr.from === 'FLOOR' ? floorZ : 0;
    if (tr.from === 'CEIL' && ceilZ > 60) continue;
    act[n] = tr;
    actZ0[n] = base + tr.z0;
    actZ1[n] = base + tr.z1;
    actU[n] = du;
    actGain[n] = tr.mode === 'PULSE' ? rt.pulseNow : tr.mode === 'FLICKER' ? rt.flickNow : 1;
    actMask[n] = getPattern(tr.pattern ?? 'SOLID');
    n++;
  }
  return n;
}

export function drawLookWall(
  fc: LookFrame,
  rt: LookRuntime,
  wallTex: LookTex,
  featTex: LookTex | null,
  i: number,
  wx: number,
  wy: number,
  cell: number,
  side: number,
  dist: number,
  yTop: number,
  yBot: number,
  wallTopZ: number,
  baseH: number,
  eyeZ: number,
  camX: number,
  camY: number,
  rdx: number,
  rdy: number,
  lanX: number,
  lanY: number,
  lights: PointLight[],
  featH: number,
  featBaseH: number,
  alertPulse: number
): void {
  const { u32, BUF_W, halfHBuf, fogR, fogG, fogB, t } = fc;
  const { depthBuf, acuityFogLut, acuityFlatLut } = fc.state;
  const { look } = rt;
  const hx = camX + rdx * dist;
  const hy = camY + rdy * dist;
  let wallX = side === 0 ? hy : hx;
  wallX -= Math.floor(wallX);
  let texX = Math.min(TEX_M, Math.max(0, (wallX * TEX) | 0));
  if (side === 0 ? rdx < 0 : rdy > 0) texX = TEX_M - texX;

  const fogI = dist <= 0 ? 0 : dist >= 47.9375 ? 767 : (dist * 16) | 0;
  const hFog = acuityFogLut[fogI];
  const flat = acuityFlatLut[fogI] * (look.flat ?? 1);
  const shade = (side === 1 ? 0.8 : 1) * (wallX < 0.06 ? 0.72 + wallX * 4.67 : wallX > 0.94 ? 0.72 + (1 - wallX) * 4.67 : 1);

  const fx = hx - rdx * 0.05;
  const fy = hy - rdy * 0.05;
  sampleLook(rt, fx, fy);
  let mr = SAMPLE[0];
  let mg = SAMPLE[1];
  let mb = SAMPLE[2];
  for (let l = 0; l < lights.length; l++) {
    const lt = lights[l];
    const f = ((hx - lt.x) * (hx - lt.x) + (hy - lt.y) * (hy - lt.y)) * lt.invRadiusSq;
    if (f < 1) {
      const a = (1 - f) * lt.intensity;
      mr += lt.r * a;
      mg += lt.g * a;
      mb += lt.b * a;
    }
  }
  const ldx = hx - lanX;
  const ldy = hy - lanY;
  const lan = fc.lanStrength / (1 + (ldx * ldx + ldy * ldy) * 0.17);
  const ar = (look.ambient[0] + lan * fc.lanR) * shade;
  const ag = (look.ambient[1] + lan * fc.lanG) * shade;
  const ab = (look.ambient[2] + lan * fc.lanB) * shade;
  const top = Math.max(ar + mr * shade, ag + mg * shade, ab + mb * shade);
  const soft = shade * (top > 0.9 ? ease(top) / top : 1);
  mr *= soft;
  mg *= soft;
  mb *= soft;

  const gx = Math.floor(fx);
  const gy = Math.floor(fy);
  const chRaw = rt.ceilH?.[gy]?.[gx] ?? 99;
  const ceilZ = chRaw < 50 ? Math.min(chRaw, wallTopZ) : wallTopZ;
  const nAct = gatherTrims(rt, wx, wy, cell, side, wallX, baseH, chRaw < 50 ? chRaw : 99, featTex !== null);
  const flatR = 40 + fogR * 0.7;
  const flatG = 44 + fogG * 0.7;
  const flatB = 48 + fogB * 0.7;
  const tint = look.wallTint;
  const tR = tint ? tint[0] : 1;
  const tG = tint ? tint[1] : 1;
  const tB = tint ? tint[2] : 1;
  const lampTop = look.lampReach?.[0] ?? 2.6;
  const lampSpan = look.lampReach?.[1] ?? 5;
  const lampMin = look.lampReach?.[2] ?? 0.35;
  const veins = look.veins ?? 0;
  const veinTex = veins > 0 ? getVeins() : null;
  const veinCut = 255 * (1 - veins * 0.62);
  const veinOff = ((wx * 37 + wy * 91) & 127) | 0;

  // Light, haze and halos change slowly up a wall: work them out once for a few rows (never more than 7 cm)
  const zStep = dist / fc.projH;
  const rows = Math.max(1, Math.min(4, (0.07 / zStep) | 0));
  const bc = i & 3;
  const { shaft } = look;
  const { emissive } = wallTex;
  const wR8 = wallTex.r;
  const wG8 = wallTex.g;
  const wB8 = wallTex.b;
  for (let y0 = yTop; y0 <= yBot; y0 += rows) {
    const y1 = Math.min(yBot, y0 + rows - 1);
    let zw = eyeZ - (y0 - halfHBuf) * zStep;
    const zMid = zw - zStep * (y1 - y0) * 0.5;
    const zm = shaft ? baseH + ((((zMid - baseH) % shaft) + shaft) % shaft) : zMid;

    // Lamps hang at head height or just above: their light thins out further up a tall wall
    const reach = shaft || zm <= lampTop ? 1 : Math.max(lampMin, 1 - ((zm - lampTop) / lampSpan) * (1 - lampMin));
    let lr = ar + mr * reach;
    let lg = ag + mg * reach;
    let lb = ab + mb * reach;
    const foot = zm - baseH;
    let k0 = 1;
    if (foot < 0.45 && foot > -0.5) k0 = 0.58 + Math.max(0, foot) * 0.933;
    const head = ceilZ - zm;
    if (head < 0.5) k0 *= 0.62 + Math.max(0, head) * 0.76;
    if (zm < -1.5 && !shaft) k0 *= Math.max(0.24, 1 + (zm + 1.5) * 0.16);
    lr *= k0;
    lg *= k0;
    lb *= k0;

    // Which bands paint these rows, and which only throw their light on them
    let nPaint = 0;
    const lo = zm - zStep * rows;
    const hi = zm + zStep * rows;
    for (let a = 0; a < nAct; a++) {
      const tr = act[a]!;
      const z0 = actZ0[a];
      const z1 = actZ1[a];
      if (actU[a] === 0 && hi >= z0 && lo <= z1) paint[nPaint++] = a;
      const halo = tr.halo ?? 0;
      if (halo === 0 || zm > z1 + halo || zm < z0 - halo) continue;
      const dz = zm > z1 ? zm - z1 : zm < z0 ? z0 - zm : 0;
      const d = dz > actU[a] ? dz + actU[a] * 0.4 : actU[a] + dz * 0.4;
      if (d === 0 || d >= halo) continue;
      const k = (1 - d / halo) * (1 - d / halo) * (tr.haloGain ?? 0.8) * actGain[a];
      lr += (tr.rgb[0] / 255) * k;
      lg += (tr.rgb[1] / 255) * k;
      lb += (tr.rgb[2] / 255) * k;
    }
    const vf = vertFogOf(look, zMid, eyeZ);
    const fogHere = vf === 0 ? hFog : 1 - (1 - hFog) * (1 - vf);
    const veinBoost = Math.max(0, 1.6 - foot) * 34 * veins;

    let pix = y0 * BUF_W + i;
    // Bare wall, which most of it is: texture, light and haze come down to one multiply and one add
    const plain = nPaint === 0 && veinTex === null && (featTex === null || lo > featBaseH + featH || hi < featBaseH);
    const clear = 1 - fogHere;
    const kr = tR * (1 - flat) * lr * clear;
    const kg = tG * (1 - flat) * lg * clear;
    const kb = tB * (1 - flat) * lb * clear;
    const cr0 = flatR * flat * lr * clear + fogR * fogHere;
    const cg0 = flatG * flat * lg * clear + fogG * fogHere;
    const cb0 = flatB * flat * lb * clear + fogB * fogHere;
    for (let y = y0; y <= y1; y++, zw -= zStep, pix += BUF_W) {
      if (plain) {
        const ti = ((((64 - zw) * 64) & TEX_M) << 7) | texX;
        if (emissive[ti] === 0) {
          const dith = DITHER[(y & 3) * 4 + bc];
          depthBuf[pix] = dist;
          u32[pix] = pack(wR8[ti] * kr + cr0 + dith, wG8[ti] * kg + cg0 + dith, wB8[ti] * kb + cb0 + dith);
          continue;
        }
      }
      const z = shaft ? baseH + ((((zw - baseH) % shaft) + shaft) % shaft) : zw;
      let r: number;
      let g: number;
      let b: number;
      let em: number;
      const inFeat = featTex !== null && z >= featBaseH && z <= featBaseH + featH;
      if (inFeat) {
        const ti = (Math.min(TEX_M, Math.max(0, ((1 - (z - featBaseH) / featH) * TEX) | 0)) << 7) | texX;
        r = featTex.r[ti];
        g = featTex.g[ti];
        b = featTex.b[ti];
        em = featTex.emissive[ti] * (1 / 255);
      } else {
        const ti = ((((64 - zw) * 64) & TEX_M) << 7) | texX;
        r = wR8[ti];
        g = wG8[ti];
        b = wB8[ti];
        em = emissive[ti] * (1 / 255);
      }
      if (em < 0.1) {
        r *= tR;
        g *= tG;
        b *= tB;
      }
      if (inFeat && alertPulse > 0) {
        if (em > 0.15) {
          const bright = em > 0.6;
          r = 255;
          g = bright ? 84 + 70 * alertPulse : 44 + 42 * alertPulse;
          b = bright ? 34 : 18;
          em = Math.min(1.85, (bright ? 1.35 : 0.95) * (0.82 + 0.38 * alertPulse));
        } else {
          r = Math.min(255, r + 38 * alertPulse);
          g = Math.min(255, g + 8 * alertPulse);
        }
      }

      for (let q = 0; q < nPaint; q++) {
        const a = paint[q];
        const z0 = actZ0[a];
        if (z > actZ1[a] || z < z0) continue;
        const tr = act[a]!;
        if (inFeat && !tr.overFeatures) continue;
        const { rgb } = tr;
        if (tr.windows) {
          // Rows of lit slits: which are lit is a hash of the wall, so a tower always looks the same
          const cu = wallX * tr.windows[0];
          const cz = z * tr.windows[1];
          const iu = Math.floor(cu);
          const iz = Math.floor(cz);
          const fu = cu - iu;
          const fz = cz - iz;
          if (fu < 0.22 || fu > 0.78 || fz < 0.3 || fz > 0.72) continue;
          const lit = hashCell(wx * 7 + iu + (side ? 311 : 0), wy * 13 + iz * 5, 77);
          if (lit > tr.windows[2]) {
            r *= 0.45;
            g *= 0.48;
            b *= 0.55;
            continue;
          }
          const warm = hashCell(iu + wx, iz + wy, 78) > 0.72;
          r = warm ? 255 : rgb[0];
          g = warm ? 178 : rgb[1];
          b = warm ? 92 : rgb[2];
          em = tr.em * (0.55 + (lit / Math.max(0.05, tr.windows[2])) * 0.45) * actGain[a];
          continue;
        }
        const zn = tr.from ? z - z0 : z;
        const m = actMask[a][((63 - ((zn * PAT) | 0)) & 63) * PAT + (((wallX * PAT) | 0) & 63)];
        if (m === 0) continue;
        if (m === 1) {
          r = r * 0.22 + 6;
          g = g * 0.22 + 7;
          b = b * 0.22 + 9;
          em = 0;
          continue;
        }
        const k = (m / 255) * (tr.mix ?? 1);
        const grain = tr.em > 0 ? 1 : 0.6 + (r + g + b) * 0.0026;
        r += (rgb[0] * grain - r) * k;
        g += (rgb[1] * grain - g) * k;
        b += (rgb[2] * grain - b) * k;
        em = tr.em > 0 ? tr.em * k * actGain[a] : em * (1 - k);
      }

      if (veinTex !== null && !(inFeat && em > 0.3)) {
        const v = veinTex[((((64 - z) * 64) & TEX_M) << 7) + ((texX + veinOff) & TEX_M)] + veinBoost;
        if (v > veinCut) {
          const k = Math.min(1, (v - veinCut) / 34);
          const beat = 0.6 + 0.4 * Math.sin(t * 4.2 - z * 1.7 + wx + wy);
          r += (150 - r) * k * 0.86;
          g += (14 - g) * k * 0.92;
          b += (20 - b) * k * 0.92;
          em = Math.max(em * (1 - k), k * k * beat * 0.95 * veins);
        }
      }

      if (flat > 0 && em < 0.25) {
        r += (flatR - r) * flat;
        g += (flatG - g) * flat;
        b += (flatB - b) * flat;
      }
      const lit = em < 0.3 ? 1 : em < 1 ? 1 - em : 0;
      const cr = r * (lr * lit + em);
      const cg = g * (lg * lit + em);
      const cb = b * (lb * lit + em);
      const fog = em > 0.35 ? fogHere * 0.34 : fogHere;
      const dith = DITHER[(y & 3) * 4 + bc];
      depthBuf[pix] = dist;
      u32[pix] = pack(cr + (fogR - cr) * fog + dith, cg + (fogG - cg) * fog + dith, cb + (fogB - cb) * fog + dith);
    }
  }
}

// ---------------------------------------------------------------------------
// Floors
// ---------------------------------------------------------------------------
const isStrip = (v: number | undefined): boolean => v !== undefined && v < -0.02 && v > -0.15;

const MIRROR = new Float32Array(3);

/** The lamps overhead, seen in a floor: follow the ray down, off the floor and up to the ceiling. Result in MIRROR. */
function mirror(
  rt: LookRuntime,
  fx: number,
  fy: number,
  floorZ: number,
  hDiff: number,
  dist: number,
  rdx: number,
  rdy: number
): boolean {
  const { w, h } = rt;
  const cH = rt.ceilH![fy | 0]?.[fx | 0] ?? 99;
  if (cH >= 50) return false;
  const up = dist * ((cH - floorZ) / hDiff);
  const ux = fx + rdx * up;
  const uy = fy + rdy * up;
  if (ux < 0 || uy < 0 || ux >= w || uy >= h) return false;
  const id = rt.ceilPanel[(uy | 0) * w + (ux | 0)];
  if (id === 0) return false;
  const pn = rt.panels[id - 1];
  const m = pn.mask[(((uy * PAT) | 0) & 63) * PAT + (((ux * PAT) | 0) & 63)];
  if (m <= 1) return false;
  const k = (m / 255) * pn.em * pn.gain * Math.min(1, 0.25 + (dist / (hDiff + 0.01)) * 0.09);
  MIRROR[0] = pn.r * k;
  MIRROR[1] = pn.g * k;
  MIRROR[2] = pn.b * k;
  return true;
}

export function drawLookFloor(
  fc: LookFrame,
  rt: LookRuntime,
  tex: LookTex,
  i: number,
  yTop: number,
  yBot: number,
  floorZ: number,
  eyeZ: number,
  camX: number,
  camY: number,
  rdx: number,
  rdy: number,
  lanX: number,
  lanY: number,
  lights: PointLight[],
  floorH: number[][] | null
): void {
  const { u32, BUF_W, halfHBuf, fogR, fogG, fogB, t } = fc;
  const { depthBuf, acuityFogLut, acuityFlatLut } = fc.state;
  const { look, w, h, hasFloorPanels, floorPanel } = rt;
  const hDiff = eyeZ - floorZ;
  const hProj = hDiff * fc.projH;
  const elev = floorZ < -0.5 ? 0.88 : floorZ > 0.5 ? 1.06 : 1;
  const strip = isStrip(floorZ) && floorH !== null;
  const tint = look.floorTint;
  const tR = tint ? tint[0] : 1;
  const tG = tint ? tint[1] : 1;
  const tB = tint ? tint[2] : 1;
  const flatR = 38 + fogR * 0.7;
  const flatG = 42 + fogG * 0.7;
  const flatB = 46 + fogB * 0.7;
  const veins = look.veins ?? 0;
  const veinTex = veins > 0 ? getVeins() : null;
  const veinCut = 255 * (1 - veins * 0.5);
  const sheen = rt.hasCeilPanels && rt.ceilH ? look.sheen ?? 0 : 0;
  const flatK = Math.min(1, (look.flat ?? 1) * 1.9);
  const bare = !strip && veinTex === null;
  const bc = i & 3;
  const tR8 = tex.r;
  const tG8 = tex.g;
  const tB8 = tex.b;
  const tE8 = tex.emissive;
  let lr = 0;
  let lg = 0;
  let lb = 0;
  let sr = 0;
  let sg = 0;
  let sb = 0;
  let pix = yBot * BUF_W + i;
  for (let y = yBot; y >= yTop; y--, pix -= BUF_W) {
    const p = y - halfHBuf;
    const dist = p > 0.5 ? hProj / p : 48;
    const fx = camX + rdx * dist;
    const fy = camY + rdy * dist;
    const tx = ((fx * TEX) | 0) & TEX_M;
    const ty = ((fy * TEX) | 0) & TEX_M;
    const ti = (ty << 7) | tx;
    const fogI = dist <= 0 ? 0 : dist >= 47.9375 ? 767 : (dist * 16) | 0;
    const fog = acuityFogLut[fogI];
    if ((y & 3) === 0 || y === yBot) {
      lightRow(fc, rt, i, y, floorZ, fx, fy, lanX, lanY, lights, 1);
      lr = SAMPLE[0] * elev;
      lg = SAMPLE[1] * elev;
      lb = SAMPLE[2] * elev;
    }
    if (sheen > 0 && ((y & 1) === 0 || y === yBot)) {
      sr = 0;
      sg = 0;
      sb = 0;
      if (dist < 22 && mirror(rt, fx, fy, floorZ, hDiff, dist, rdx, rdy)) {
        sr = MIRROR[0] * sheen;
        sg = MIRROR[1] * sheen;
        sb = MIRROR[2] * sheen;
      }
    }
    const gx = Math.floor(fx);
    const gy = Math.floor(fy);
    const inside = gx >= 0 && gy >= 0 && gx < w && gy < h;
    const cell = gy * w + gx;
    if (bare && tE8[ti] === 0 && (!hasFloorPanels || !inside || floorPanel[cell] === 0)) {
      const flat = acuityFlatLut[fogI] * flatK;
      const keep = (1 - flat) * (1 - fog);
      const wash = flat * (1 - fog);
      const wet = (0.6 + tG8[ti] * 0.004) * (1 - fog);
      const dith = DITHER[(y & 3) * 4 + bc];
      depthBuf[pix] = dist;
      u32[pix] = pack(
        (tR8[ti] * tR * keep + flatR * wash) * lr + sr * wet + fogR * fog + dith,
        (tG8[ti] * tG * keep + flatG * wash) * lg + sg * wet + fogG * fog + dith,
        (tB8[ti] * tB * keep + flatB * wash) * lb + sb * wet + fogB * fog + dith
      );
      continue;
    }
    let r = tR8[ti];
    let g = tG8[ti];
    let b = tB8[ti];
    let em = tE8[ti] * (1 / 255);
    if (em < 0.1) {
      r *= tR;
      g *= tG;
      b *= tB;
    }
    let onStrip = false;
    if (strip && floorH) {
      const E = isStrip(floorH[gy]?.[gx + 1]);
      const W = isStrip(floorH[gy]?.[gx - 1]);
      const S = isStrip(floorH[gy + 1]?.[gx]);
      const N = isStrip(floorH[gy - 1]?.[gx]);
      const inH = ty >= 54 && ty <= 73 && ((W && tx <= 73) || (E && tx >= 54) || (!N && !S));
      const inV = tx >= 54 && tx <= 73 && ((N && ty <= 73) || (S && ty >= 54));
      if (inH || inV) {
        if ((inH && ty >= 60 && ty <= 67) || (inV && tx >= 60 && tx <= 67)) {
          onStrip = true;
          // Light runs along the strip toward the way on
          const run = 0.62 + 0.38 * Math.max(0, Math.sin((fx + fy) * 2.2 - t * 3.1));
          const k = fc.megaStripPulse * run;
          r = fc.megaStripR;
          g = fc.megaStripG;
          b = fc.megaStripB;
          em = fc.megaStripEm * k;
        } else {
          r = 20;
          g = 24;
          b = 30;
          em = 0;
        }
      } else {
        r *= 0.66;
        g *= 0.68;
        b *= 0.72;
      }
    }
    if (hasFloorPanels && !onStrip && inside) {
      const id = floorPanel[cell];
      if (id > 0) {
        const pn = rt.panels[id - 1];
        const m = pn.mask[(ty >> 1) * PAT + (tx >> 1)];
        if (m === 1) {
          r = r * 0.3 + 4;
          g = g * 0.3 + 5;
          b = b * 0.3 + 6;
          em = 0;
        } else if (m > 0) {
          const k = m / 255;
          const grain = pn.em > 0 ? 1 : 0.55 + (r + g + b) * 0.003;
          r += (pn.r * grain - r) * k;
          g += (pn.g * grain - g) * k;
          b += (pn.b * grain - b) * k;
          em = pn.em * k * pn.gain;
        }
      }
    }
    if (veinTex) {
      const v = veinTex[((((fy * 64) | 0) & TEX_M) << 7) | (((fx * 64) | 0) & TEX_M)];
      if (v > veinCut) {
        const k = Math.min(1, (v - veinCut) / 34);
        const beat = 0.6 + 0.4 * Math.sin(t * 4.2 - (fx + fy) * 1.3);
        r += (140 - r) * k * 0.86;
        g += (12 - g) * k * 0.92;
        b += (18 - b) * k * 0.92;
        em = Math.max(em * (1 - k), k * k * beat * 0.85 * veins);
      }
    }
    const flat = acuityFlatLut[fogI] * flatK;
    if (flat > 0 && em < 0.2) {
      r += (flatR - r) * flat;
      g += (flatG - g) * flat;
      b += (flatB - b) * flat;
    }
    const lit = em < 0.3 ? 1 : em < 1 ? 1 - em : 0;
    let cr = r * (lr * lit + em);
    let cg = g * (lg * lit + em);
    let cb = b * (lb * lit + em);
    if (sheen > 0) {
      const wet = 0.6 + tG8[ti] * 0.004;
      cr += sr * wet;
      cg += sg * wet;
      cb += sb * wet;
    }
    const eff = em > 0.35 ? fog * 0.45 : fog;
    const dith = DITHER[(y & 3) * 4 + bc];
    depthBuf[pix] = dist;
    u32[pix] = pack(cr + (fogR - cr) * eff + dith, cg + (fogG - cg) * eff + dith, cb + (fogB - cb) * eff + dith);
  }
}

// ---------------------------------------------------------------------------
// Ceilings
// ---------------------------------------------------------------------------
export function drawLookCeil(
  fc: LookFrame,
  rt: LookRuntime,
  tex: LookTex,
  i: number,
  yTop: number,
  yBot: number,
  ceilZ: number,
  eyeZ: number,
  camX: number,
  camY: number,
  rdx: number,
  rdy: number,
  lanX: number,
  lanY: number,
  lights: PointLight[]
): void {
  const { u32, BUF_W, halfHBuf, fogR, fogG, fogB } = fc;
  const { depthBuf, acuityFogLut, acuityFlatLut } = fc.state;
  const { look, w, h } = rt;
  const cProj = (ceilZ - eyeZ) * fc.projH;
  const top = look.lampReach?.[0] ?? 2.6;
  const reach = ceilZ <= top ? 0.8 : Math.max(0.3, 0.8 - ((ceilZ - top) / (look.lampReach?.[1] ?? 5)) * 0.5);
  const tint = look.ceilTint;
  const tR = tint ? tint[0] : 1;
  const tG = tint ? tint[1] : 1;
  const tB = tint ? tint[2] : 1;
  const vf = vertFogOf(look, ceilZ, eyeZ);
  const bc = i & 3;
  const tR8 = tex.r;
  const tG8 = tex.g;
  const tB8 = tex.b;
  let lr = 0;
  let lg = 0;
  let lb = 0;
  let pix = yTop * BUF_W + i;
  for (let y = yTop; y <= yBot; y++, pix += BUF_W) {
    const p = halfHBuf - y;
    const dist = p > 0.5 ? cProj / p : 48;
    const cx = camX + rdx * dist;
    const cy = camY + rdy * dist;
    const tx = ((cx * TEX) | 0) & TEX_M;
    const ty = ((cy * TEX) | 0) & TEX_M;
    const ti = (ty << 7) | tx;
    const fogI = dist <= 0 ? 0 : dist >= 47.9375 ? 767 : (dist * 16) | 0;
    const hFog = acuityFogLut[fogI];
    if ((y & 3) === 0 || y === yTop) {
      lightRow(fc, rt, i, y, ceilZ, cx, cy, lanX, lanY, lights, reach);
      lr = SAMPLE[0] * 0.86;
      lg = SAMPLE[1] * 0.86;
      lb = SAMPLE[2] * 0.86;
    }
    let r = tR8[ti] * tR;
    let g = tG8[ti] * tG;
    let b = tB8[ti] * tB;
    let em = 0;
    if (rt.hasCeilPanels) {
      const gx = Math.floor(cx);
      const gy = Math.floor(cy);
      if (gx >= 0 && gy >= 0 && gx < w && gy < h) {
        const id = rt.ceilPanel[gy * w + gx];
        if (id > 0) {
          const pn = rt.panels[id - 1];
          const m = pn.mask[(ty >> 1) * PAT + (tx >> 1)];
          if (m === 1) {
            r = r * 0.35 + 5;
            g = g * 0.35 + 6;
            b = b * 0.35 + 8;
          } else if (m > 0) {
            const k = m / 255;
            r += (pn.r - r) * k;
            g += (pn.g - g) * k;
            b += (pn.b - b) * k;
            em = pn.em * k * pn.gain;
          }
        }
      }
    }
    const flat = acuityFlatLut[fogI] * (look.flat ?? 1);
    if (flat > 0 && em < 0.2) {
      r += (32 + fogR * 0.6 - r) * flat;
      g += (36 + fogG * 0.6 - g) * flat;
      b += (40 + fogB * 0.6 - b) * flat;
    }
    const lit = em < 0.3 ? 1 : em < 1 ? 1 - em : 0;
    const cr = r * (lr * lit + em);
    const cg = g * (lg * lit + em);
    const cb = b * (lb * lit + em);
    let fog = vf === 0 ? hFog : 1 - (1 - hFog) * (1 - vf);
    if (em > 0.35) fog *= 0.4;
    const dith = DITHER[(y & 3) * 4 + bc];
    depthBuf[pix] = dist;
    u32[pix] = pack(cr + (fogR - cr) * fog + dith, cg + (fogG - cg) * fog + dith, cb + (fogB - cb) * fog + dith);
  }
}

// ---------------------------------------------------------------------------
// Upright faces between two heights: stair risers, ledges, dropped ceilings
// ---------------------------------------------------------------------------
export function drawLookFace(
  fc: LookFrame,
  rt: LookRuntime,
  tex: LookTex,
  i: number,
  side: number,
  dist: number,
  yTop: number,
  yBot: number,
  /** Height of the walkable edge for a riser; null for a ceiling drop. */
  lipZ: number | null,
  eyeZ: number,
  camX: number,
  camY: number,
  rdx: number,
  rdy: number,
  lanX: number,
  lanY: number,
  lights: PointLight[]
): void {
  const { u32, BUF_W, halfHBuf, fogR, fogG, fogB } = fc;
  const { depthBuf, acuityFogLut, acuityFlatLut } = fc.state;
  const { look } = rt;
  const hx = camX + rdx * dist;
  const hy = camY + rdy * dist;
  let u = side === 0 ? hy : hx;
  u -= Math.floor(u);
  let texX = Math.min(TEX_M, Math.max(0, (u * TEX) | 0));
  if (side === 0 ? rdx < 0 : rdy > 0) texX = TEX_M - texX;
  const fogI = dist <= 0 ? 0 : dist >= 47.9375 ? 767 : (dist * 16) | 0;
  const hFog = acuityFogLut[fogI];
  const flat = acuityFlatLut[fogI] * (look.flat ?? 1);
  lightAt(fc, rt, hx - rdx * 0.05, hy - rdy * 0.05, lanX, lanY, lights, lipZ === null ? 0.7 : 1);
  const shade = side === 1 ? 0.76 : 0.94;
  const lr = SAMPLE[0] * shade;
  const lg = SAMPLE[1] * shade;
  const lb = SAMPLE[2] * shade;
  const edge = lipZ !== null ? look.stepLight : undefined;
  let faceFog = hFog;
  const zStep = dist / fc.projH;
  let z = eyeZ - (yTop - halfHBuf) * zStep;
  let pix = yTop * BUF_W + i;
  const bc = i & 3;
  for (let y = yTop; y <= yBot; y++, z -= zStep, pix += BUF_W) {
    const v = lipZ !== null ? (lipZ - z) * TEX : (64 - z) * 0.5 * TEX;
    const ti = (((v | 0) & TEX_M) << 7) | texX;
    let r = tex.r[ti];
    let g = tex.g[ti];
    let b = tex.b[ti];
    let em = 0;
    let boost = 1;
    if (lipZ !== null) {
      const down = lipZ - z;
      if (edge && down > 0.025 && down < 0.06 && u > 0.06 && u < 0.94) {
        r = edge[0];
        g = edge[1];
        b = edge[2];
        em = edge[3];
      } else if (down <= 0.03) boost = 1.5;
      else if (edge && down < 0.3) boost = 1 + (0.3 - down) * 2.2 * edge[3];
    }
    if (flat > 0 && em === 0) {
      r += (38 + fogR * 0.7 - r) * flat;
      g += (42 + fogG * 0.7 - g) * flat;
      b += (46 + fogB * 0.7 - b) * flat;
    }
    const pit = (z < -1.5 ? Math.max(0.24, 1 + (z + 1.5) * 0.18) : 1) * boost;
    const lit = em > 0 ? 0 : pit;
    const cr = r * (lr * lit + em);
    const cg = g * (lg * lit + em);
    const cb = b * (lb * lit + em);
    if ((y & 3) === 0 || y === yTop) {
      const vf = vertFogOf(look, z, eyeZ);
      faceFog = vf === 0 ? hFog : 1 - (1 - hFog) * (1 - vf);
    }
    const fog = em > 0 ? faceFog * 0.4 : faceFog;
    const dith = DITHER[(y & 3) * 4 + bc];
    depthBuf[pix] = dist;
    u32[pix] = pack(cr + (fogR - cr) * fog + dith, cg + (fogG - cg) * fog + dith, cb + (fogB - cb) * fog + dith);
  }
}

// ---------------------------------------------------------------------------
// Overhead beams and arches: their underside and the face toward the viewer
// ---------------------------------------------------------------------------
export function drawLookBeam(
  fc: LookFrame,
  rt: LookRuntime,
  soffit: LookTex,
  fascia: LookTex,
  i: number,
  clipTop: number,
  clipBot: number,
  dEnt: number,
  dExt: number,
  botZ: number,
  topZ: number,
  inside: boolean,
  eyeZ: number,
  camX: number,
  camY: number,
  rdx: number,
  rdy: number,
  lights: PointLight[]
): void {
  const { u32, BUF_W, halfHBuf, fogR, fogG, fogB } = fc;
  const { depthBuf, acuityFogLut } = fc.state;
  const { look } = rt;
  const yTopE = Math.floor(halfHBuf + ((eyeZ - topZ) * fc.projH) / dEnt);
  const yBotE = Math.floor(halfHBuf + ((eyeZ - botZ) * fc.projH) / dEnt);
  const glow = look.beamGlow;
  const vf = vertFogOf(look, botZ, eyeZ);
  if (eyeZ < botZ - 0.02) {
    const yFar = Math.ceil(halfHBuf + ((eyeZ - botZ) * fc.projH) / dExt);
    const y0 = Math.max(clipTop, inside ? 0 : yBotE + 1);
    const y1 = Math.min(clipBot, Math.floor(halfHBuf) - 1, yFar);
    const cp = (botZ - eyeZ) * fc.projH;
    let lit = false;
    for (let y = y0; y <= y1; y++) {
      const p = halfHBuf - y;
      const dist = p > 0.5 ? cp / p : 48;
      const pix = y * BUF_W + i;
      if (dist >= depthBuf[pix]) continue;
      const cx = camX + rdx * dist;
      const cy = camY + rdy * dist;
      const ti = ((((cy * TEX) | 0) & TEX_M) << 7) | (((cx * TEX) | 0) & TEX_M);
      if (!lit || (y & 7) === 0) {
        lit = true;
        lightAt(fc, rt, cx, cy, camX, camY, lights, 0.6);
      }
      const hFog = acuityFogLut[dist >= 47.9375 ? 767 : (dist * 16) | 0];
      const fog = 1 - (1 - hFog) * (1 - vf);
      const cr = soffit.r[ti] * SAMPLE[0] * 0.8;
      const cg = soffit.g[ti] * SAMPLE[1] * 0.8;
      const cb = soffit.b[ti] * SAMPLE[2] * 0.8;
      const dith = DITHER[(y & 3) * 4 + (i & 3)];
      depthBuf[pix] = dist;
      u32[pix] = pack(cr + (fogR - cr) * fog + dith, cg + (fogG - cg) * fog + dith, cb + (fogB - cb) * fog + dith);
    }
  }
  if (inside || topZ <= botZ) return;
  const f0 = Math.max(clipTop, yTopE);
  const f1 = Math.min(clipBot, yBotE);
  if (f0 > f1) return;
  const hx = camX + rdx * dEnt;
  const hy = camY + rdy * dEnt;
  const texX = (((hx + hy) * TEX) | 0) & TEX_M;
  lightAt(fc, rt, hx, hy, camX, camY, lights, 0.75);
  const lr = SAMPLE[0];
  const lg = SAMPLE[1];
  const lb = SAMPLE[2];
  const hFog = acuityFogLut[dEnt >= 47.9375 ? 767 : (dEnt * 16) | 0];
  const faceFog = 1 - (1 - hFog) * (1 - vertFogOf(look, (botZ + topZ) * 0.5, eyeZ));
  for (let y = f0; y <= f1; y++) {
    const pix = y * BUF_W + i;
    if (dEnt >= depthBuf[pix]) continue;
    const z = eyeZ - ((y - halfHBuf) * dEnt) / fc.projH;
    const ti = ((((64 - z) * 0.5 * TEX) & TEX_M) << 7) | texX;
    const down = topZ - z;
    const up = z - botZ;
    let r = fascia.r[ti];
    let g = fascia.g[ti];
    let b = fascia.b[ti];
    let em = 0;
    let k = down < 0.07 ? 1.35 : up < 0.05 ? 0.55 : 1;
    if (glow && up > 0.07 && up < 0.14) {
      r = glow[0];
      g = glow[1];
      b = glow[2];
      em = glow[3];
      k = 1;
    }
    if (em > 0) k = 0;
    const cr = r * (lr * k + em);
    const cg = g * (lg * k + em);
    const cb = b * (lb * k + em);
    let fog = faceFog;
    if (em > 0) fog *= 0.4;
    const dith = DITHER[(y & 3) * 4 + (i & 3)];
    depthBuf[pix] = dEnt;
    u32[pix] = pack(cr + (fogR - cr) * fog + dith, cg + (fogG - cg) * fog + dith, cb + (fogB - cb) * fog + dith);
  }
}

// ---------------------------------------------------------------------------
// The drop: what lies under an open deck, a long way down
// ---------------------------------------------------------------------------
export function drawLookPit(
  fc: LookFrame,
  rt: LookRuntime,
  i: number,
  yTop: number,
  yBot: number,
  eyeZ: number,
  camX: number,
  camY: number,
  rdx: number,
  rdy: number
): void {
  const pit = rt.look.pit!;
  const { u32, BUF_W, BUF_H, halfHBuf, fogR, fogG, fogB, t } = fc;
  const deep = pit.depth;
  for (let y = yBot; y >= yTop; y--) {
    const p = y - halfHBuf;
    const dist = ((eyeZ + deep) * fc.projH) / Math.max(0.5, p);
    const down = Math.min(1, p / Math.max(1, BUF_H - halfHBuf));
    let r = fogR + (pit.rgb[0] - fogR) * down;
    let g = fogG + (pit.rgb[1] - fogG) * down;
    let b = fogB + (pit.rgb[2] - fogB) * down;
    const clear = 1 - dist / 170;
    if (clear > 0) {
      const wx = camX + rdx * dist;
      const wy = camY + rdy * dist;
      const cx = Math.floor(wx * 0.25);
      const cy = Math.floor(wy * 0.25);
      // Roofs of whatever stands down there, seams between them, and here and there a lamp left on
      const roof = hashCell(cx >> 1, cy >> 1, 611);
      const k = (roof - 0.5) * 9 * clear;
      r += k;
      g += k * 1.1;
      b += k * 1.3;
      const fx = wx * 0.25 - cx;
      const fy = wy * 0.25 - cy;
      const h = hashCell(cx, cy, 612);
      if (h > 0.8 && fx > 0.36 && fx < 0.64 && fy > 0.3 && fy < 0.7) {
        const blink = h > 0.97 ? 0.4 + 0.6 * Math.max(0, Math.sin(t * 1.7 + h * 90)) : 1;
        const q = clear * clear * blink * pit.lamps;
        const warm = h > 0.93;
        r += (warm ? 210 : pit.lampRgb[0]) * q;
        g += (warm ? 120 : pit.lampRgb[1]) * q;
        b += (warm ? 60 : pit.lampRgb[2]) * q;
      }
    }
    const dith = DITHER[(y & 3) * 4 + (i & 3)];
    u32[y * BUF_W + i] = pack(r + dith, g + dith, b + dith);
  }
}
