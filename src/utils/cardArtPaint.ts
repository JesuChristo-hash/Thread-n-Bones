/**
 * What cloning, a crest or the needle does to a creature's picture, painted pixel by pixel on the picture's own grid.
 * No DOM and no chance in here: the same picture always comes out the same. cardArtLooks.ts loads, keeps and hands out
 * the results.
 */
export type ArtLook = 'clone' | 'crest' | 'sewn';
export type Pixels = { w: number; h: number; data: Uint8ClampedArray };
type RGB = readonly [number, number, number];

const hash = (x: number, y: number, salt: number): number => {
  let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(salt, 2147483647 - 58);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
const saltOf = (text: string): number => [...text].reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) | 0, 7);

/** Smooth blotches `size` pixels across, 0 to 1. */
const blotch = (x: number, y: number, size: number, salt: number): number => {
  const [gx, gy] = [x / size, y / size];
  const [ix, iy] = [Math.floor(gx), Math.floor(gy)];
  const ease = (t: number) => t * t * (3 - 2 * t);
  const [fx, fy] = [ease(gx - ix), ease(gy - iy)];
  const row = (j: number) => hash(ix, iy + j, salt) * (1 - fx) + hash(ix + 1, iy + j, salt) * fx;
  return row(0) * (1 - fy) + row(1) * fy;
};
const stain = (x: number, y: number, size: number, salt: number): number =>
  blotch(x, y, size, salt) * 0.68 + blotch(x, y, size / 2.6, salt + 1) * 0.32;

const blank = (w: number, h: number): Pixels => ({ w, h, data: new Uint8ClampedArray(w * h * 4) });
const at = (p: Pixels, x: number, y: number): number => (x < 0 || y < 0 || x >= p.w || y >= p.h ? -1 : (y * p.w + x) * 4);
const light = (d: Uint8ClampedArray, i: number): number => (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255;

/** Tints a pixel towards `to` by `share`, at `level` times its brightness. */
const tint = (d: Uint8ClampedArray, i: number, to: RGB, share: number, level: number): void => {
  const l = light(d, i) * 255;
  for (let c = 0; c < 3; c++) d[i + c] = (d[i + c] * (1 - share) + ((l * to[c]) / 160) * share) * level;
};
const blend = (d: Uint8ClampedArray, i: number, to: RGB, share: number): void => {
  for (let c = 0; c < 3; c++) d[i + c] = d[i + c] * (1 - share) + to[c] * share;
};

// ---- Cloned: a bad print of the first one ----
const INK: RGB = [58, 30, 44];
const WASH: RGB = [206, 170, 146];

/** A stain that has dried: pale within, darkest along its edge, crumbling where it stops. */
const blot = (d: Uint8ClampedArray, i: number, wet: number, from: number, to: RGB, share: number): void => {
  if (wet > from) blend(d, i, to, wet < from + 0.022 ? Math.min(1, share * 1.5) : share * Math.min(1, 0.62 + (wet - from) * 2.4));
};

const paintClone = (src: Pixels, salt: number): Pixels => {
  const out = blank(src.w, src.h);
  for (let y = 0; y < src.h; y++) {
    for (let x = 0; x < src.w; x++) {
      const i = at(src, x, y);
      const a = src.data[i + 3];
      if (!a) continue;
      // The stains are the wall's: over the creature itself only a few faint ones, or it is lost among them.
      // The red plate was laid down a pixel off
      const r = at(src, x - 1, y);
      out.data[i] = r >= 0 && src.data[r + 3] ? src.data[r] : src.data[i];
      for (let c = 1; c < 4; c++) out.data[i + c] = src.data[i + c];
      if (light(src.data, i) < 0.06) continue;
      tint(out.data, i, [176, 150, 150], 0.14, 1);
      blot(out.data, i, stain(x, y, 15, salt) + (hash(x, y, salt) - 0.5) * 0.035, 0.7, INK, 0.26);
      blot(out.data, i, stain(x + 90, y + 40, 13, salt + 9) + (hash(y, x, salt) - 0.5) * 0.035, 0.76, WASH, 0.2);
    }
  }
  return out;
};

// ---- Crested: something looks out of it ----
const GLOW: RGB = [38, 214, 158];
const CORE: RGB = [226, 255, 240];

/** The gold of a rare's halo, disc and rays. The creature's own edge is its dark outline, never this. */
const isHaloGold = (d: Uint8ClampedArray, i: number): boolean => d[i] > 100 && d[i] - d[i + 2] > 60 && d[i + 1] > d[i] * 0.42;

const paintCrest = (src: Pixels, eyes: number[][]): Pixels => {
  const out: Pixels = { ...src, data: new Uint8ClampedArray(src.data) };
  const d = out.data;
  for (let y = 0; y < src.h; y++) {
    for (let x = 0; x < src.w; x++) {
      const i = at(src, x, y);
      if (!src.data[i + 3]) continue;
      // Barely touched: its own colours are what it is known by
      tint(d, i, [120, 166, 156], 0.14, 0.92);
      // Lit from behind: the outline catches the glow. A halo has its own light, and its rays would turn solid green
      const above = at(src, x, y - 1);
      const rim = above < 0 || src.data[above + 3] < 40;
      if (rim && src.data[i + 3] > 200 && !isHaloGold(src.data, i)) blend(d, i, GLOW, 0.62);
    }
  }
  // A swarm of eyes shares one glow between them, or the whole creature would turn to light
  const reach = eyes.length > 6 ? 3.6 : 6.6;
  const lit: Array<[number, RGB, number]> = [];
  for (const [ex, ey] of eyes) {
    for (let dy = -7; dy <= 7; dy++) {
      for (let dx = -7; dx <= 7; dx++) {
        const i = at(out, ex + dx, ey + dy);
        if (i < 0 || !d[i + 3]) continue;
        const far = Math.hypot(dx, dy * 1.15);
        if (far <= 0.5) lit.push([i, CORE, 1]);
        else if (far < 1.3) lit.push([i, [128, 255, 204], 0.95]);
        else if (far < 2.3) blend(d, i, GLOW, eyes.length > 6 ? 0.45 : 0.72);
        else if (far < reach) blend(d, i, GLOW, 0.4 * (1 - (far - 2.3) / (reach - 2.3)));
      }
    }
  }
  // The eyes themselves go on last, so a neighbour's glow never dulls them
  for (const [i, colour, share] of lit) blend(d, i, colour, share);
  for (const [ex, ey] of eyes) blend(d, at(out, ex, ey), CORE, 1);
  return out;
};

// ---- Sewn: opened down the middle and closed again ----
const THREAD: RGB = [164, 34, 34];
const HOLE: RGB = [24, 10, 8];

const paintSewn = (src: Pixels): Pixels => {
  const out: Pixels = { ...src, data: new Uint8ClampedArray(src.data) };
  for (let i = 0; i < out.data.length; i += 4) if (out.data[i + 3]) tint(out.data, i, [168, 118, 92], 0.24, 0.8);
  sew(out, out.w * 0.54, out.w * 0.49, 7, 3, THREAD);
  return out;
};

/** A seam pulled shut with thread: a dark line two pixels wide, and slanted stitches across it, `gap` apart and `reach` long. */
const sew = (p: Pixels, x0: number, x1: number, gap: number, reach: number, thread: RGB): void => {
  const mark = (x: number, y: number, to: RGB, share: number) => {
    const i = at(p, x, y);
    if (i >= 0 && p.data[i + 3] > 40) blend(p.data, i, to, share);
  };
  const seam = (y: number) => Math.round(x0 + ((x1 - x0) * y) / p.h + Math.sin(y / 11) * 2);
  for (let y = 0; y < p.h; y++) for (const k of [0, 1]) mark(seam(y) + k, y, HOLE, 0.8);
  for (let y = 2; y < p.h; y += gap) {
    for (let k = -reach; k <= reach + 1; k++) {
      const [x, up] = [seam(y) + k, y - Math.round(k * 0.45)];
      mark(x, up + 1, HOLE, 0.6);
      mark(x, up, k === -reach || k === reach + 1 ? HOLE : thread, 0.95);
    }
  }
};

export const paintCreature = (src: Pixels, look: ArtLook, slug: string, eyes: number[][]): Pixels => {
  if (look === 'clone') return paintClone(src, saltOf(slug));
  if (look === 'crest') return paintCrest(src, eyes);
  return paintSewn(src);
};

/** The painted recess behind it, to match. */
export const paintBackdrop = (src: Pixels, look: ArtLook): Pixels => {
  const out: Pixels = { ...src, data: new Uint8ClampedArray(src.data) };
  const d = out.data;
  const { w, h } = src;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = at(src, x, y);
      if (!d[i + 3]) continue;
      if (look === 'clone') {
        tint(d, i, [150, 122, 112], 0.6, 0.86);
        blot(d, i, stain(x, y, 30, 311) + (hash(x, y, 5) - 0.5) * 0.03, 0.57, [74, 38, 48], 0.42);
        blot(d, i, stain(x + 70, y, 17, 97) + (hash(x, y, 6) - 0.5) * 0.03, 0.66, [92, 52, 50], 0.4);
      } else if (look === 'crest') {
        // Cold mist with next to no colour in it: pale enough behind the shoulders for a black goat, dark enough round it
        // for a swan. The frame is green already, and the eyes must stay the brightest thing here
        const far = Math.hypot((x / w - 0.5) * 1.35, y / h - 0.52);
        tint(d, i, [124, 143, 137], 0.88, 0.28 + Math.max(0, 0.6 - far) * 0.98);
      } else tint(d, i, [150, 96, 66], 0.7, 0.5);
    }
  }
  // The seam of the card itself, carried on up the wall
  if (look === 'sewn') sew(out, w * 0.56, w * 0.44, 13, 6, [92, 52, 34]);
  return out;
};
