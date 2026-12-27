/**
 * Howdah: low-res pixel framebuffer helpers (640x213 -> 2x crisp nearest-neighbor to 1280x426).
 * Handles Bayer 4x4 ordered dithering into matte mineral sub-palettes, deterministic hide/bone
 * noise, automatic soot-ink outlining, directional eclipse rim-lighting, and sprite compilation.
 */

export const PX_W = 640;
export const PX_H = 213;
export const PX_SCALE = 2;
export const PX_CELL = 35;

export type RGB = readonly [number, number, number];

/** Master Illuminated Pixel Bestiary mineral swatches shared across sky, beasts, organs, and crew. */
export const MINERAL = {
  ink: '#151210',
  void: '#0c0908',
  duskDeep: '#1c1014',
  duskMid: '#361a19',
  emberDark: '#592418',
  emberMid: '#8a3e22',
  emberBright: '#c97236',
  horizonGold: '#ebb166',

  umberDeep: '#261813',
  umberMid: '#452b20',
  umberLight: '#6e4733',
  tallowRim: '#ba824f',

  slateVoid: '#181e22',
  slateDark: '#2a3339',
  slateMid: '#46545e',
  slateLight: '#768996',

  hareDark: '#363028',
  hareMid: '#594f42',
  hareLight: '#8c7e6a',

  caulkDark: '#2e2018',
  caulkMid: '#523828',
  caulkLight: '#876246',

  hiveDark: '#2e1726',
  hiveMid: '#542a44',
  hiveLight: '#8a4c70',

  sumpDark: '#1f2917',
  sumpMid: '#3a4a2a',
  sumpLight: '#677d4a',

  sovDark: '#3b3630',
  sovMid: '#665e53',
  sovLight: '#9e9280',

  boneDark: '#786952',
  boneMid: '#b8a888',
  boneLight: '#e3d5b5',
  boneSpec: '#faf2dc',

  bloodDeep: '#3d1010',
  bloodDark: '#6e1c1a',
  bloodMid: '#ad2b24',
  bloodBright: '#e3493b',
  bloodFlare: '#ff8a7a',

  brassDark: '#6e4a1f',
  brassMid: '#ba8332',
  goldBright: '#ebc25b',
  goldSpec: '#fff2b8',

  lungDeep: '#172b33',
  lungDark: '#284d5c',
  lungMid: '#498296',
  lungBright: '#8ed2e8',

  rotDeep: '#24360d',
  rotDark: '#4c6e19',
  rotMid: '#8cc42d',
  rotBright: '#d6ff66',

  tickDeep: '#3d102c',
  tickDark: '#7a2257',
  tickMid: '#cc3b90',
  tickBright: '#ff9cd6',

  cropDeep: '#162b19',
  cropDark: '#29522e',
  cropMid: '#4e9154',
  cropBright: '#9be894',
} as const;

export function hexToRgb(hex: string): RGB {
  const clean = hex.charCodeAt(0) === 35 ? hex.slice(1) : hex;
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const toRgbList = (hexes: readonly string[]): RGB[] => hexes.map(hexToRgb);

/** Curated sub-palettes keep dithering artifact-free (brown hide never snaps to green rot). */
export const PALETTES = {
  sky: toRgbList([
    MINERAL.void, MINERAL.ink, MINERAL.duskDeep, MINERAL.duskMid,
    MINERAL.emberDark, MINERAL.emberMid, MINERAL.emberBright, MINERAL.horizonGold,
    MINERAL.boneMid, MINERAL.boneLight, MINERAL.boneSpec, MINERAL.umberDeep, MINERAL.umberMid,
  ]),
  tallow: toRgbList([
    MINERAL.ink, MINERAL.umberDeep, MINERAL.umberMid, MINERAL.umberLight, MINERAL.tallowRim,
    MINERAL.boneDark, MINERAL.boneMid, MINERAL.boneLight, MINERAL.boneSpec,
    MINERAL.bloodDark, MINERAL.bloodMid, MINERAL.brassDark, MINERAL.brassMid, MINERAL.goldBright, MINERAL.goldSpec,
  ]),
  gaunt: toRgbList([
    MINERAL.ink, MINERAL.slateVoid, MINERAL.slateDark, MINERAL.slateMid, MINERAL.slateLight,
    MINERAL.boneDark, MINERAL.boneMid, MINERAL.boneLight, MINERAL.boneSpec,
    MINERAL.tallowRim, MINERAL.bloodMid, MINERAL.bloodBright,
  ]),
  hare: toRgbList([
    MINERAL.ink, MINERAL.umberDeep, MINERAL.hareDark, MINERAL.hareMid, MINERAL.hareLight,
    MINERAL.boneDark, MINERAL.boneMid, MINERAL.boneLight, MINERAL.boneSpec,
    MINERAL.brassMid, MINERAL.goldBright, MINERAL.bloodDark,
  ]),
  caulk: toRgbList([
    MINERAL.ink, MINERAL.caulkDark, MINERAL.caulkMid, MINERAL.caulkLight, MINERAL.tallowRim,
    MINERAL.boneDark, MINERAL.boneMid, MINERAL.boneLight, MINERAL.brassDark, MINERAL.brassMid, MINERAL.goldBright,
  ]),
  hive: toRgbList([
    MINERAL.ink, MINERAL.hiveDark, MINERAL.hiveMid, MINERAL.hiveLight,
    MINERAL.tickDeep, MINERAL.tickDark, MINERAL.tickMid, MINERAL.tickBright,
    MINERAL.boneDark, MINERAL.boneMid, MINERAL.boneLight,
  ]),
  sump: toRgbList([
    MINERAL.ink, MINERAL.sumpDark, MINERAL.sumpMid, MINERAL.sumpLight,
    MINERAL.rotDeep, MINERAL.rotDark, MINERAL.rotMid, MINERAL.rotBright,
    MINERAL.boneDark, MINERAL.boneMid, MINERAL.boneLight,
  ]),
  sovereign: toRgbList([
    MINERAL.ink, MINERAL.sovDark, MINERAL.sovMid, MINERAL.sovLight,
    MINERAL.boneDark, MINERAL.boneMid, MINERAL.boneLight, MINERAL.boneSpec,
    MINERAL.bloodDeep, MINERAL.bloodDark, MINERAL.bloodMid,
    MINERAL.brassDark, MINERAL.brassMid, MINERAL.goldBright, MINERAL.goldSpec,
  ]),
  bone: toRgbList([
    MINERAL.ink, MINERAL.umberDeep, MINERAL.boneDark, MINERAL.boneMid, MINERAL.boneLight, MINERAL.boneSpec,
    MINERAL.brassMid, MINERAL.goldBright,
  ]),
} as const;

export type PaletteKey = keyof typeof PALETTES;

const BAYER_4X4 = [
   0,  8,  2, 10,
  12,  4, 14,  6,
   3, 11,  1,  9,
  15,  7, 13,  5,
] as const;

/** Normalized Bayer 4x4 threshold in [-0.5, 0.5). */
export const bayer4 = (x: number, y: number): number =>
  BAYER_4X4[((y & 3) << 2) | (x & 3)] / 16 - 0.5;

/** Fast deterministic integer hash in [0, 1). */
export function hash2(x: number, y: number, seed = 1): number {
  let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1442695041);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

/** Smooth 2D value noise in [0, 1]. */
export function valueNoise2D(x: number, y: number, seed = 1): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi, seed);
  const b = hash2(xi + 1, yi, seed);
  const c = hash2(xi, yi + 1, seed);
  const d = hash2(xi + 1, yi + 1, seed);
  return (a + (b - a) * u) + ((c + (d - c) * u) - (a + (b - a) * u)) * v;
}

/** Multi-octave fractal noise for hide mottling, ash clouds, and stone ridges. */
export function fbm2D(x: number, y: number, seed = 1, octaves = 3): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += valueNoise2D(x * freq, y * freq, seed + i * 97) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / norm;
}

/** Worley / cellular distance noise in [0, 1] for calcified bone pores and scaled hide. */
export function cellular2D(x: number, y: number, seed = 1): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  let best = 4;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const cx = xi + dx;
      const cy = yi + dy;
      const px = cx + hash2(cx, cy, seed);
      const py = cy + hash2(cx, cy, seed + 571);
      const d = (px - x) * (px - x) + (py - y) * (py - y);
      if (d < best) best = d;
    }
  }
  return Math.min(1, Math.sqrt(best));
}

export function makePixelCanvas(w: number, h: number): { cv: HTMLCanvasElement; g: CanvasRenderingContext2D } {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const g = cv.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  return { cv, g };
}

function nearestColor(r: number, g: number, b: number, palette: readonly RGB[]): RGB {
  let best = palette[0];
  let bestDist = Infinity;
  for (let i = 0; i < palette.length; i++) {
    const p = palette[i];
    const dr = r - p[0];
    const dg = g - p[1];
    const db = b - p[2];
    // Perceptual weighting preserves warm reds/ochres and cool slates cleanly
    const dist = dr * dr * 2 + dg * dg * 4 + db * db * 3;
    if (dist < bestDist) {
      bestDist = dist;
      best = p;
    }
  }
  return best;
}

export interface QuantizeOptions {
  /** Bayer 4x4 dither spread in RGB units (0 disables dithering). */
  dither?: number;
  /** Alpha cutoff for hard pixel silhouettes; set 0 for opaque backdrops. */
  alphaCutoff?: number;
  /** Organic cellular/fbm hide grain modulation amplitude in RGB units. */
  grain?: number;
  /** Spatial frequency of grain modulation. */
  grainScale?: number;
  seed?: number;
}

/**
 * Quantizes a low-res canvas into a strict mineral sub-palette using Bayer 4x4 ordered dithering
 * and optional cellular/fbm grain, snapping anti-aliased edges to crisp opaque/transparent pixels.
 */
export function quantizeCanvas(cv: HTMLCanvasElement, palette: readonly RGB[], opts: QuantizeOptions = {}): HTMLCanvasElement {
  const g = cv.getContext('2d')!;
  const w = cv.width;
  const h = cv.height;
  const img = g.getImageData(0, 0, w, h);
  const d = img.data;
  const dither = opts.dither ?? 26;
  const cutoff = opts.alphaCutoff ?? 110;
  const grain = opts.grain ?? 0;
  const gScale = opts.grainScale ?? 0.16;
  const seed = opts.seed ?? 1;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      const a = d[o + 3];
      if (a < cutoff) {
        d[o + 3] = 0;
        continue;
      }
      let mod = bayer4(x, y) * dither;
      if (grain > 0) {
        const n = fbm2D(x * gScale, y * gScale, seed, 2) * 0.65 + cellular2D(x * gScale * 1.4, y * gScale * 1.4, seed + 19) * 0.35;
        mod += (n - 0.52) * grain;
      }
      const p = nearestColor(
        Math.max(0, Math.min(255, d[o] + mod)),
        Math.max(0, Math.min(255, d[o + 1] + mod)),
        Math.max(0, Math.min(255, d[o + 2] + mod)),
        palette,
      );
      d[o] = p[0];
      d[o + 1] = p[1];
      d[o + 2] = p[2];
      d[o + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return cv;
}

export interface InkRimOptions {
  /** Soot-ink outline hex (default #151210). */
  ink?: string;
  /** Optional rim-light direction: 1 highlights right-facing edges, -1 highlights left-facing edges. */
  rimDir?: -1 | 0 | 1;
  /** Rim-light mineral hex. */
  rimHex?: string;
  /** Optional bottom-edge shadow color for grounded volume. */
  underHex?: string;
  /** Use 8-neighbor outlining instead of crisp 4-neighbor pixel outlining. */
  corners?: boolean;
}

/**
 * Post-pass for baked pixel sprites/beasts: stamps a 1px soot-ink outline around every silhouette
 * boundary and catches directional rim light on edges facing the eclipse.
 */
export function inkAndRimCanvas(cv: HTMLCanvasElement, opts: InkRimOptions = {}): HTMLCanvasElement {
  const g = cv.getContext('2d')!;
  const w = cv.width;
  const h = cv.height;
  const img = g.getImageData(0, 0, w, h);
  const src = img.data;
  const out = new Uint8ClampedArray(src);

  const ink = hexToRgb(opts.ink ?? MINERAL.ink);
  const rim = opts.rimDir && opts.rimHex ? hexToRgb(opts.rimHex) : null;
  const under = opts.underHex ? hexToRgb(opts.underHex) : null;
  const rimDir = opts.rimDir ?? 0;
  const corners = Boolean(opts.corners);

  const isSolid = (x: number, y: number): boolean =>
    x >= 0 && x < w && y >= 0 && y < h && src[(y * w + x) * 4 + 3] >= 128;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      const solid = src[o + 3] >= 128;

      if (!solid) {
        let touch = isSolid(x - 1, y) || isSolid(x + 1, y) || isSolid(x, y - 1) || isSolid(x, y + 1);
        if (!touch && corners) {
          touch = isSolid(x - 1, y - 1) || isSolid(x + 1, y - 1) || isSolid(x - 1, y + 1) || isSolid(x + 1, y + 1);
        }
        if (touch) {
          out[o] = ink[0];
          out[o + 1] = ink[1];
          out[o + 2] = ink[2];
          out[o + 3] = 255;
        }
        continue;
      }

      // Catch directional rim highlight along the silhouette edge facing the eclipse
      if (rim && !isSolid(x + rimDir, y) && isSolid(x - rimDir, y)) {
        out[o] = rim[0];
        out[o + 1] = rim[1];
        out[o + 2] = rim[2];
      } else if (under && !isSolid(x, y + 1) && isSolid(x, y - 1)) {
        out[o] = under[0];
        out[o + 1] = under[1];
        out[o + 2] = under[2];
      }
    }
  }

  img.data.set(out);
  g.putImageData(img, 0, 0);
  return cv;
}

export interface CompileSpriteOptions {
  flipX?: boolean;
  /** Optional 1px soot-ink auto-outline around transparent neighbors (adds 1px margin on all sides). */
  autoInk?: boolean;
}

/** Compiles an ASCII pixel-art matrix + hex legend into an offscreen pixel canvas. */
export function compileSprite(
  rows: readonly string[],
  legend: Readonly<Record<string, string>>,
  opts: CompileSpriteOptions = {},
): HTMLCanvasElement {
  const srcH = rows.length;
  const srcW = rows[0]?.length ?? 0;
  const pad = opts.autoInk ? 1 : 0;
  const w = srcW + pad * 2;
  const h = srcH + pad * 2;
  const { cv, g } = makePixelCanvas(w, h);
  const img = g.createImageData(w, h);
  const d = img.data;

  const rgbCache: Record<string, RGB> = {};
  for (const [k, hex] of Object.entries(legend)) rgbCache[k] = hexToRgb(hex);

  for (let y = 0; y < srcH; y++) {
    const row = rows[y];
    for (let x = 0; x < srcW; x++) {
      const ch = row[x];
      if (!ch || ch === '.' || ch === ' ') continue;
      const rgb = rgbCache[ch];
      if (!rgb) continue;
      const tx = (opts.flipX ? srcW - 1 - x : x) + pad;
      const ty = y + pad;
      const o = (ty * w + tx) * 4;
      d[o] = rgb[0];
      d[o + 1] = rgb[1];
      d[o + 2] = rgb[2];
      d[o + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  if (opts.autoInk) inkAndRimCanvas(cv);
  return cv;
}
