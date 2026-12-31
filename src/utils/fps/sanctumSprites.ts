import type { MegaRawSprite } from '../fpsMegaSprites';
import { parseCsvRgb, parseHexRgb } from '../fpsTextures';
import type { FpsBiomeTheme } from './types';

// ============================================================================
// PIXEL-ART SANCTUM PROPS: altar brazier, exit arch, handheld lantern
// Baked once per theme as raw colour arrays, then drawn through drawLitPixelSprite
// (scene light + fog + ordered dither + nearest-neighbour scale), exactly like the pillars.
// ============================================================================
export type SpritePx = (x: number, y: number, r: number, g: number, b: number, a?: number, em?: number) => void;

export type Rgb3 = [number, number, number];

export function bakeSanctumSprite(w: number, h: number, draw: (px: SpritePx) => void): MegaRawSprite {
  const r = new Uint8Array(w * h);
  const g = new Uint8Array(w * h);
  const b = new Uint8Array(w * h);
  const a = new Uint8Array(w * h);
  const em = new Uint8Array(w * h);
  const setPx: SpritePx = (x, y, rv, gv, bv, av = 255, emv = 0) => {
    const ix = x | 0;
    const iy = y | 0;
    if (ix < 0 || ix >= w || iy < 0 || iy >= h) return;
    const idx = iy * w + ix;
    // drawLitPixelSprite outputs albedo * (light + emissive). For glowing pixels, treat the authored colour as the
    // target lit colour and divide by a typical (light + emissive) so pale flames and portals do not clip to white.
    const k = emv > 0 ? 1 / (0.9 + emv / 255) : 1;
    r[idx] = Math.max(0, Math.min(255, (rv * k) | 0));
    g[idx] = Math.max(0, Math.min(255, (gv * k) | 0));
    b[idx] = Math.max(0, Math.min(255, (bv * k) | 0));
    a[idx] = Math.max(0, Math.min(255, av | 0));
    em[idx] = Math.max(0, Math.min(255, emv | 0));
  };
  draw(setPx);
  return { w, h, r, g, b, a, em };
}

export const sprHash = (x: number, y: number): number =>
  ((((x * 374761393 + y * 668265263) ^ (x * 1274126177)) >>> 0) % 29) - 14;

export const SPR_WHITE: Rgb3 = [255, 255, 255];

export const sprMix = (c: Rgb3, d: Rgb3, k: number): Rgb3 => [
  c[0] + (d[0] - c[0]) * k,
  c[1] + (d[1] - c[1]) * k,
  c[2] + (d[2] - c[2]) * k,
];

// Shaded stone block: left edge lit, right edge in shadow, bevelled top and bottom rows, light grain
export function sprBlock(px: SpritePx, x0: number, x1: number, y0: number, y1: number, base: number): void {
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const rel = (x - x0) / Math.max(1, x1 - x0);
      let v = base * (1.14 - rel * 0.46);
      if (y === y0) v += 30;
      else if (y === y1) v -= 30;
      if (x === x0) v += 16;
      else if (x === x1) v -= 22;
      v += sprHash(x, y) * 0.55;
      px(x, y, v, v - 5, v - 9);
    }
  }
}

// Altar brazier 24x40. frame 0..2 = flame animation, spent = cold ash bowl
export function bakeAltarSprite(flame: Rgb3, frame: number, spent: boolean): MegaRawSprite {
  const W = 24;
  const H = 40;
  return bakeSanctumSprite(W, H, (px) => {
    const lit = (k: number): Rgb3 => sprMix(flame, SPR_WHITE, k);
    sprBlock(px, 1, 22, 35, 39, 92); // plinth
    sprBlock(px, 3, 20, 31, 34, 104); // step

    // fluted column with cylinder shading
    for (let y = 20; y <= 30; y++) {
      for (let x = 6; x <= 17; x++) {
        const cyl = Math.sin(((x - 6) / 11) * Math.PI);
        const v = 62 + cyl * 58 + (y === 20 ? 14 : y === 30 ? -14 : 0) + sprHash(x, y) * 0.55;
        px(x, y, v, v - 5, v - 9);
      }
    }

    // etched diamond sigil
    const sigil: Array<[number, number[]]> = [
      [21, [11, 12]],
      [22, [10, 13]],
      [23, [9, 14]],
      [24, [8, 15]],
      [25, [7, 16]],
      [26, [8, 15]],
      [27, [9, 14]],
      [28, [10, 13]],
      [29, [11, 12]],
    ];
    const sg: Rgb3 = spent ? [92, 88, 88] : flame;
    for (const [sy, xs] of sigil) for (const sx of xs) px(sx, sy, sg[0], sg[1], sg[2], 255, spent ? 0 : 150);
    if (!spent) {
      const c = lit(0.6);
      for (const [sx, sy] of [[11, 24], [12, 24], [11, 25], [12, 25], [11, 26], [12, 26]] as Array<[number, number]>) {
        px(sx, sy, c[0], c[1], c[2], 255, 255);
      }
    }

    sprBlock(px, 3, 20, 17, 19, 112); // slab

    // iron bowl, flared
    const hw = [8, 7.2, 6.4, 5.6, 4.8, 4];
    for (let i = 0; i < hw.length; i++) {
      const y = 11 + i;
      const x0 = Math.round(11.5 - hw[i]);
      const x1 = Math.round(11.5 + hw[i] - 1);
      for (let x = x0; x <= x1; x++) {
        const rel = (x - x0) / Math.max(1, x1 - x0);
        let v = 46 + (1 - rel) * 28 + sprHash(x, y) * 0.4;
        if (i === 3) v -= 14;
        if (i === 0) {
          const rim = spent ? ([84, 80, 82] as Rgb3) : sprMix(flame, [90, 80, 80], 0.45);
          px(x, y, rim[0], rim[1], rim[2], 255, spent ? 0 : 110);
        } else {
          px(x, y, v, v - 3, v - 2);
        }
      }
    }

    // coals
    for (let x = 7; x <= 16; x++) {
      if (spent) px(x, 10, 62, 58, 58);
      else {
        const c = (x + frame) % 2 === 0 ? sprMix(flame, [20, 10, 8], 0.2) : lit(0.3);
        px(x, 10, c[0], c[1], c[2], 255, 230);
      }
    }

    if (spent) return;

    // layered flame tongue
    const fh = [9, 10, 8][frame % 3];
    const sway = [0, 1, -1][frame % 3];
    for (let dy = 0; dy < fh; dy++) {
      const y = 9 - dy;
      const t = dy / fh;
      const halfW = 4.4 * Math.pow(1 - t, 0.75) + (t < 0.2 ? 0.4 : 0);
      const cxs = 11.5 + sway * t * 1.6;
      for (let x = Math.floor(cxs - halfW); x <= Math.ceil(cxs + halfW - 1); x++) {
        const xr = Math.abs(x + 0.5 - cxs) / Math.max(0.5, halfW);
        if (xr > 1) continue;
        const c = xr < 0.35 && t < 0.62 ? lit(0.88) : xr < 0.72 && t < 0.85 ? lit(0.5) : flame;
        px(x, y, c[0], c[1], c[2], 255, 255);
      }
    }
    // flicking side tongue + rising embers
    const side: Array<[number, number]> = frame === 1 ? [[7, 7], [7, 6], [6, 6]] : frame === 2 ? [[16, 7], [16, 6], [17, 6]] : [];
    for (const [sx, sy] of side) px(sx, sy, flame[0], flame[1], flame[2], 255, 255);
    const embers: Array<Array<[number, number]>> = [
      [[6, 3], [17, 1]],
      [[8, 1], [16, 4]],
      [[7, 5], [15, 2]],
    ];
    const ec = lit(0.3);
    for (const [ex, ey] of embers[frame % 3]) px(ex, ey, ec[0], ec[1], ec[2], 255, 255);
  });
}

// Exit arch 44x58. frame 0..3 = swirling portal animation
export function bakeExitSprite(stroke: Rgb3, glow: Rgb3, trim: Rgb3, accent: Rgb3, frame: number): MegaRawSprite {
  const W = 44;
  const H = 58;
  const cx = 22;
  const cyArch = 24;
  const R_OUT = 18;
  const R_IN = 12;
  const FLOOR_Y = 53;
  return bakeSanctumSprite(W, H, (px) => {
    const inShape = (dx: number, dy: number, R: number): boolean =>
      dy >= 0 ? Math.abs(dx) <= R : dx * dx + dy * dy <= R * R;

    // dais steps
    for (let y = 53; y < 58; y++) {
      const x0 = y < 55 ? 3 : 1;
      const x1 = y < 55 ? 40 : 42;
      for (let x = x0; x <= x1; x++) {
        let v = (y < 55 ? 66 : 54) + sprHash(x, y) * 0.5;
        if (y === 53 || y === 55) v += 26;
        if (y === 57) v -= 18;
        if (x === x0) v += 12;
        if (x === x1) v -= 14;
        px(x, y, v, v - 4, v - 2);
        if (y === 55) px(x, y, trim[0], trim[1], trim[2], 255, 40);
      }
    }

    for (let y = 0; y < FLOOR_Y; y++) {
      for (let x = 0; x < W; x++) {
        const dx = x + 0.5 - cx;
        const dy = y + 0.5 - cyArch;
        const outer = inShape(dx, dy, R_OUT);
        const inner = inShape(dx, dy, R_IN);
        if (!outer) continue;
        const rho = Math.sqrt(dx * dx + dy * dy);
        if (!inner) {
          // carved stone frame
          let v = 62 + sprHash(x, y) * 0.5 - (dx > 0 ? 8 : 0);
          if (dy >= 0) {
            if (y % 7 === 0) v -= 16; // mortar courses
            const joint = (Math.floor(y / 7) % 2 === 0 ? 0 : 3) + (dx < 0 ? 5 : 33);
            if (x === joint) v -= 14;
          } else {
            const ang = Math.atan2(dy, dx);
            const step = Math.PI / 9;
            const f = (ang / step) - Math.floor(ang / step);
            if (f < 0.1 && rho > R_IN + 1) v -= 16; // voussoir joints
          }
          const rim = dy >= 0 ? Math.abs(dx) > R_OUT - 1.1 : rho > R_OUT - 1.1;
          const lip = dy >= 0 ? Math.abs(dx) < R_IN + 1.1 : rho < R_IN + 1.1;
          if (rim) px(x, y, stroke[0], stroke[1], stroke[2], 255, 90);
          else if (lip) px(x, y, 24, 21, 26);
          else px(x, y, v, v - 4, v - 1);
        } else {
          // portal interior: stepped radial bands + two spiral arms
          const u = dx / 12;
          const vv = (y + 0.5 - 32) / 20;
          const prho = Math.sqrt(u * u + vv * vv);
          const ang = Math.atan2(vv, u);
          let c: Rgb3;
          if (prho < 0.18) c = SPR_WHITE;
          else if (prho < 0.38) c = sprMix(glow, SPR_WHITE, 0.7);
          else if (prho < 0.62) c = sprMix(glow, SPR_WHITE, 0.35);
          else if (prho < 0.85) c = glow;
          else c = sprMix(glow, [0, 0, 0], 0.5);
          const s = Math.sin(2 * (ang + prho * 3.2) + (frame * Math.PI) / 2);
          if (s > 0.55 && prho > 0.2) c = sprMix(c, SPR_WHITE, 0.28);
          if (((x * 7 + y * 13 + frame * 5) % 41) === 0 && prho > 0.25) c = SPR_WHITE;
          if (y >= 49) c = sprMix(c, SPR_WHITE, 0.18);
          px(x, y, c[0], c[1], c[2], 255, prho < 0.62 ? 210 : 175);
        }
      }
    }

    // keystone diamond above the arch + carved runes on the piers
    for (let y = 0; y < 6; y++) {
      for (let x = 0; x < W; x++) {
        if (Math.abs(x + 0.5 - cx) + Math.abs(y + 0.5 - 3) <= 3) px(x, y, accent[0], accent[1], accent[2], 255, 120);
      }
    }
    for (const xc of [6, 37]) {
      for (let k = 0; k < 3; k++) {
        const y = 30 + k * 8;
        px(xc, y, accent[0], accent[1], accent[2], 255, 100);
        px(xc, y + 1, accent[0], accent[1], accent[2], 255, 100);
        px(xc, y + 2, accent[0], accent[1], accent[2], 255, 100);
        if (k !== 1) px(xc - 1, y + 1, accent[0], accent[1], accent[2], 255, 100);
        else px(xc + 1, y + 1, accent[0], accent[1], accent[2], 255, 100);
      }
    }
  });
}

// Handheld lantern 26x40 as a pre-lit canvas (it is the light source, so no scene light is applied)
export function bakeLanternRaw(flame: Rgb3, frame: number): MegaRawSprite {
  const W = 26;
  const H = 40;
  return bakeSanctumSprite(W, H, (px) => {
    const lit = (k: number): Rgb3 => sprMix(flame, SPR_WHITE, k);
    const iron = (x: number, y: number, base = 34) => {
      const v = base + sprHash(x, y) * 0.35;
      return [v, v - 2, v - 3] as Rgb3;
    };
    // suspension ring
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < W; x++) {
        const dx = x + 0.5 - 13;
        const dy = y + 0.5 - 7;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d <= 6 && d >= 4.2 && dy <= 0.5) {
          const c = iron(x, y, dx < 0 ? 62 : 30);
          px(x, y, c[0], c[1], c[2]);
        }
      }
    }
    // cap
    for (let y = 8; y <= 11; y++) {
      const hw = 4 + (y - 8) * 2.4;
      for (let x = Math.round(13 - hw); x <= Math.round(13 + hw - 1); x++) {
        const c = iron(x, y, x < 13 ? 54 : 28);
        px(x, y, y === 8 ? c[0] + 18 : c[0], y === 8 ? c[1] + 16 : c[1], y === 8 ? c[2] + 14 : c[2]);
      }
    }
    for (let x = 2; x <= 23; x++) {
      const c = iron(x, 12, 30);
      px(x, 12, c[0], c[1], c[2]);
      px(x, 13, 22, 20, 20);
    }
    // glass chamber
    for (let y = 14; y <= 32; y++) {
      const hw = 10.5 - ((y - 14) / 18) * 2.4;
      const x0 = Math.round(13 - hw);
      const x1 = Math.round(13 + hw - 1);
      for (let x = x0; x <= x1; x++) {
        const dx = (x + 0.5 - 13) / hw;
        const dy = (y - 23) / 10;
        const rho = Math.sqrt(dx * dx + dy * dy);
        let c: Rgb3;
        if (rho < 0.28) c = lit(0.8);
        else if (rho < 0.52) c = lit(0.38);
        else if (rho < 0.82) c = sprMix(flame, [40, 12, 10], 0.18);
        else c = sprMix(flame, [20, 8, 8], 0.7);
        px(x, y, c[0], c[1], c[2]);
      }
    }
    // flame tongue
    const top = [19, 18, 20][frame % 3];
    const sway = [0, 1, -1][frame % 3];
    for (let y = top; y <= 29; y++) {
      const t = (y - top) / (29 - top);
      const half = 0.8 + t * 2.6;
      const cxs = 13 + sway * (1 - t) * 1.2;
      for (let x = Math.floor(cxs - half); x <= Math.ceil(cxs + half - 1); x++) {
        const c = Math.abs(x + 0.5 - cxs) < half * 0.5 ? lit(0.95) : lit(0.7);
        px(x, y, c[0], c[1], c[2]);
      }
    }
    px(13, 30, 40, 28, 24);
    px(12, 30, 40, 28, 24);
    // cage bars + transom
    for (let y = 14; y <= 32; y++) {
      const hw = 10.5 - ((y - 14) / 18) * 2.4;
      const xl = Math.round(13 - hw);
      const xr = Math.round(13 + hw - 1);
      for (const [bx, hl] of [[xl, 1], [xl + 1, 0], [xr, 0], [13, 0]] as Array<[number, number]>) {
        const c = iron(bx, y, hl ? 74 : 26);
        px(bx, y, c[0], c[1], c[2]);
      }
    }
    for (let x = 5; x <= 21; x++) px(x, 23, 26, 24, 24);
    // base
    for (let y = 33; y <= 38; y++) {
      const x0 = y < 35 ? 3 : 1;
      const x1 = y < 35 ? 22 : 24;
      for (let x = x0; x <= x1; x++) {
        let v = 30 + sprHash(x, y) * 0.35;
        if (y === 33) v += 40;
        if (y === 38) v -= 12;
        if (x === x0) v += 14;
        px(x, y, v, v - 2, v - 3);
      }
    }
  });
}

export interface ShrineSpriteBank {
  frames: MegaRawSprite[];
  spent: MegaRawSprite;
}

export const SHRINE_SPRITE_CACHE = new Map<string, ShrineSpriteBank>();

export function getShrineSprites(theme: FpsBiomeTheme, wayfinder: boolean): ShrineSpriteBank {
  const key = `${theme.id}|${wayfinder ? 'w' : theme.isBossSanctum ? 'b' : 'a'}`;
  const hit = SHRINE_SPRITE_CACHE.get(key);
  if (hit) return hit;
  const flame: Rgb3 = wayfinder
    ? [56, 189, 248]
    : theme.isBossSanctum
      ? parseCsvRgb(theme.flameRgb, [251, 191, 36])
      : [251, 191, 36];
  const bank: ShrineSpriteBank = {
    frames: [0, 1, 2].map((f) => bakeAltarSprite(flame, f, false)),
    spent: bakeAltarSprite(flame, 0, true),
  };
  SHRINE_SPRITE_CACHE.set(key, bank);
  return bank;
}

export const EXIT_SPRITE_CACHE = new Map<string, MegaRawSprite[]>();

export function getExitSprites(theme: FpsBiomeTheme): MegaRawSprite[] {
  const hit = EXIT_SPRITE_CACHE.get(theme.id);
  if (hit) return hit;
  const stroke = parseHexRgb(theme.portalStroke);
  const glow = parseCsvRgb(theme.portalGlowRgb, [200, 200, 210]);
  const trim = parseHexRgb(theme.trimHex);
  const accent = parseHexRgb(theme.accentHex);
  const frames = [0, 1, 2, 3].map((f) => bakeExitSprite(stroke, glow, trim, accent, f));
  EXIT_SPRITE_CACHE.set(theme.id, frames);
  return frames;
}

export const LANTERN_CANVAS_CACHE = new Map<string, HTMLCanvasElement[]>();

export function getLanternCanvases(theme: FpsBiomeTheme): HTMLCanvasElement[] {
  const hit = LANTERN_CANVAS_CACHE.get(theme.id);
  if (hit) return hit;
  if (typeof document === 'undefined') return [];
  const flame = parseCsvRgb(theme.flameRgb, [255, 194, 71]);
  const frames: HTMLCanvasElement[] = [];
  for (let f = 0; f < 3; f++) {
    const spr = bakeLanternRaw(flame, f);
    const c = document.createElement('canvas');
    c.width = spr.w;
    c.height = spr.h;
    const cctx = c.getContext('2d');
    if (cctx && typeof cctx.createImageData === 'function') {
      const img = cctx.createImageData(spr.w, spr.h);
      for (let i = 0; i < spr.w * spr.h; i++) {
        img.data[i * 4] = spr.r[i];
        img.data[i * 4 + 1] = spr.g[i];
        img.data[i * 4 + 2] = spr.b[i];
        img.data[i * 4 + 3] = spr.a[i] >= 128 ? 255 : 0;
      }
      cctx.putImageData(img, 0, 0);
    }
    frames.push(c);
  }
  LANTERN_CANVAS_CACHE.set(theme.id, frames);
  return frames;
}
