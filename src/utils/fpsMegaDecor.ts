/**
 * Dressing for the campaign sectors: light shafts, floating slabs, cables, tanks, statues.
 *
 * Every picture is drawn once in code, a pixel at a time, and kept per kind, tint and frame. Decor is never
 * solid and never answers to a key: layers place it with `src/data/megaLooks.ts`, the renderer draws it.
 */
import type { MegaDecorKind } from '../data/dungeonLayouts';
import type { MegaRawSprite } from './fpsMegaSprites';

type Tint = [number, number, number];
type Px = (x: number, y: number, r: number, g: number, b: number, a?: number, em?: number) => void;

interface DecorDef {
  /** Pixels, and metres at scale 1. */
  px: [number, number];
  size: [number, number];
  hang?: boolean;
  /** Stretches from its foot to the ceiling (or this many metres under open sky). */
  toCeil?: number;
  energy?: boolean;
  frames?: number;
  fps?: number;
  /** Rises and sinks by this many metres. */
  bob?: number;
  tint: Tint;
  /** Picks one of several shapes from where it stands. */
  shapes?: number;
  draw: (px: Px, w: number, h: number, frame: number, tint: Tint, shape: number) => void;
}

const h1 = (x: number, y: number, s: number): number => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 974634533);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/** Lit from the upper left, darker toward the right and the foot, with a little grain. */
function block(px: Px, x0: number, y0: number, w: number, h: number, base: Tint, grain = 10): void {
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) {
      let k = 1.12 - ((x - x0) / Math.max(1, w - 1)) * 0.42;
      if (y === y0) k += 0.24;
      if (y === y0 + h - 1) k -= 0.26;
      const n = (h1(x, y, 7) - 0.5) * grain;
      px(x, y, base[0] * k + n, base[1] * k + n, base[2] * k + n);
    }
  }
}

function glow(px: Px, x0: number, y0: number, w: number, h: number, t: Tint, em = 235): void {
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) px(x, y, 60 + t[0] * 195, 60 + t[1] * 195, 60 + t[2] * 195, 255, em);
  }
}

function tube(px: Px, x0: number, y0: number, w: number, h: number, base: Tint): void {
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) {
      const u = (x - x0 + 0.5) / w;
      const k = 0.5 + Math.sin(u * Math.PI) * 0.62 - u * 0.2;
      px(x, y, base[0] * k, base[1] * k, base[2] * k);
    }
  }
}

const STEEL: Tint = [96, 106, 118];
const DARK: Tint = [44, 50, 59];
const CONCRETE: Tint = [104, 106, 108];

const DECOR: Record<MegaDecorKind, DecorDef> = {
  LIGHT_SHAFT: {
    px: [48, 96],
    size: [2.1, 4],
    toCeil: 9,
    energy: true,
    tint: [0.7, 0.88, 1],
    draw: (px, w, h) => {
      for (let y = 0; y < h; y++) {
        const v = y / (h - 1);
        const half = w * (0.17 + v * 0.33);
        for (let x = 0; x < w; x++) {
          const d = Math.abs(x - (w - 1) / 2) / half;
          if (d >= 1) continue;
          const edge = 1 - d * d;
          const streak = 0.78 + 0.22 * Math.sin((x - w / 2) / half * 9);
          const a = edge * streak * (138 * (1 - v) * (1 - v * 0.35) + 16);
          px(x, y, 235, 238, 245, a, 150);
        }
      }
    },
  },
  VOID_SHARD: {
    px: [72, 52],
    size: [3.4, 2.45],
    bob: 0.16,
    shapes: 3,
    tint: [0.35, 0.85, 1],
    draw: (px, w, h, _f, t, shape) => {
      // A piece of deck torn out whole: flat tread on top, broken concrete and rebar beneath
      const top = 9;
      const left = 4 + shape * 3;
      const right = w - 5 - ((shape * 5) % 9);
      for (let x = left; x <= right; x++) {
        const u = (x - left) / (right - left);
        const hang = Math.sin(u * Math.PI) * (h - 20) * (0.72 + 0.28 * h1(x >> 2, shape, 3)) + h1(x, shape, 4) * 4;
        for (let y = top; y < top + 5 + hang && y < h - 1; y++) {
          const v = (y - top) / Math.max(1, 5 + hang);
          const chip = h1(x >> 1, y >> 1, 11 + shape);
          const k = (y < top + 2 ? 1.5 : y < top + 5 ? 0.92 : 0.8 - v * 0.42) + (chip - 0.5) * 0.24 - u * 0.2;
          px(x, y, CONCRETE[0] * k, CONCRETE[1] * k, (CONCRETE[2] + 6) * k);
        }
      }
      for (let i = 0; i < 7; i++) {
        const x = left + 6 + Math.floor(h1(i, shape, 21) * (right - left - 12));
        const y0 = top + 12 + Math.floor(h1(i, shape, 22) * 12);
        const len = 6 + Math.floor(h1(i, shape, 23) * 11);
        const lean = h1(i, shape, 24) - 0.5;
        for (let k = 0; k < len; k++) px(x + lean * k * 0.6, y0 + k, 122, 78, 52);
      }
      for (let x = left + 3; x < right - 3; x += 11) glow(px, x, top + 3, 4, 1, t, 190);
      // One stub of railing still standing
      const rx = left + 8 + shape * 12;
      for (let k = 0; k < 3; k++) tube(px, rx + k * 7, 2, 1, top - 2, STEEL);
      for (let x = rx; x < rx + 15; x++) px(x, 2, 132, 142, 154);
    },
  },
  CABLE_DROP: {
    px: [40, 72],
    size: [1, 1.8],
    hang: true,
    frames: 2,
    fps: 5,
    shapes: 3,
    tint: [1, 0.72, 0.3],
    draw: (px, w, h, f, t, shape) => {
      block(px, 10, 0, 20, 5, DARK);
      block(px, 14, 5, 12, 3, STEEL);
      const n = 4 + shape;
      for (let c = 0; c < n; c++) {
        const x0 = 13 + c * 3;
        const end = x0 + (h1(c, shape, 31) - 0.5) * 22;
        const len = 26 + h1(c, shape, 32) * (h - 38);
        const loop = c === 1;
        const col: Tint = c % 3 === 0 ? [36, 40, 47] : c % 3 === 1 ? [74, 44, 38] : [46, 56, 68];
        for (let k = 0; k < len; k++) {
          const v = k / len;
          const x = loop
            ? x0 - Math.sin(v * Math.PI) * 9
            : x0 + (end - x0) * v * v + Math.sin(v * 5 + c) * 1.2;
          const y = loop ? 8 + Math.sin(v * Math.PI) * len * 0.8 : 8 + k;
          px(x, y, col[0] * 1.35, col[1] * 1.35, col[2] * 1.35);
          px(x + 1, y, col[0] * 0.8, col[1] * 0.8, col[2] * 0.8);
          if (!loop && k > len - 3) px(x, y, 172, 116, 62);
        }
        if (c === 2 && f === 1 && !loop) glow(px, end, 8 + len, 2, 2, t, 255);
      }
    },
  },
  HANG_LAMP: {
    px: [36, 52],
    size: [0.72, 1.04],
    hang: true,
    tint: [1, 0.86, 0.62],
    draw: (px, w, _h, _f, t) => {
      const c = w / 2;
      for (let y = 0; y < 26; y++) {
        px(c - 1, y, 70, 78, 88);
        px(c, y, 40, 45, 52);
      }
      block(px, c - 4, 24, 8, 5, STEEL);
      for (let y = 0; y < 11; y++) {
        const half = 5 + y * 1.1;
        for (let x = Math.ceil(c - half); x < c + half; x++) {
          const u = (x - c + half) / (half * 2);
          const k = 1.25 - u * 0.85;
          px(x, 29 + y, 62 * k, 74 * k, 76 * k);
        }
      }
      glow(px, c - 13, 40, 26, 2, t, 250);
      glow(px, c - 8, 42, 16, 3, t, 255);
      glow(px, c - 4, 45, 8, 1, t, 200);
    },
  },
  DECK_LAMP: {
    px: [16, 40],
    size: [0.34, 0.85],
    tint: [0.4, 0.85, 1],
    draw: (px, _w, h, _f, t) => {
      block(px, 3, h - 5, 10, 4, DARK);
      tube(px, 5, 11, 6, h - 16, STEEL);
      for (let y = 20; y < 30; y++) if ((y >> 1) & 1) for (let x = 5; x < 11; x++) px(x, y, 176, 128, 38);
      block(px, 3, 2, 10, 3, DARK);
      glow(px, 4, 5, 8, 5, t, 250);
      px(4, 7, 30, 34, 40);
      px(11, 7, 30, 34, 40);
      block(px, 4, 10, 8, 2, DARK);
    },
  },
  STEAM_PLUME: {
    px: [40, 72],
    size: [1.35, 2.4],
    energy: true,
    frames: 6,
    fps: 7,
    tint: [0.72, 0.78, 0.84],
    draw: (px, w, h, f) => {
      const buf = new Float32Array(w * h);
      for (let i = 0; i < 9; i++) {
        const v = ((i + f / 6) % 9) / 9;
        const cy = h - 4 - v * (h - 12);
        const cx = w / 2 + Math.sin(i * 2.4 + v * 4) * (2 + v * 7);
        const rad = 3 + v * 10;
        const a = Math.sin(Math.min(1, v * 1.25) * Math.PI) * 62;
        for (let y = Math.max(0, Math.floor(cy - rad)); y < Math.min(h, cy + rad); y++) {
          for (let x = Math.max(0, Math.floor(cx - rad)); x < Math.min(w, cx + rad); x++) {
            const d = Math.hypot(x - cx, y - cy) / rad;
            if (d < 1) buf[y * w + x] += (1 - d * d) * a;
          }
        }
      }
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const a = Math.min(120, buf[y * w + x]);
          if (a > 5) px(x, y, 214, 222, 230, a, 90);
        }
      }
    },
  },
  DATA_RACK: {
    px: [44, 80],
    size: [1.05, 1.91],
    frames: 3,
    fps: 2.5,
    shapes: 2,
    tint: [0.3, 0.9, 0.85],
    draw: (px, w, h, f, t, shape) => {
      block(px, 3, 3, w - 6, h - 4, [58, 65, 75]);
      block(px, 6, 7, w - 12, h - 15, [22, 26, 32], 4);
      for (let u = 0; u < 7; u++) {
        const y = 9 + u * 9;
        const open = h1(u, shape, 41) > 0.78;
        block(px, 7, y, w - 14, 7, open ? [12, 14, 18] : [48, 55, 64], 6);
        if (open) {
          for (let k = 0; k < 5; k++) px(10 + k * 5, y + 3 + (k & 1), 150, 96, 48);
          continue;
        }
        for (let k = 0; k < 6; k++) px(9 + k * 2, y + 4, 18, 21, 26);
        for (let k = 0; k < 5; k++) {
          const on = h1(u * 9 + k, f + shape * 3, 42);
          if (on > 0.42) glow(px, w - 20 + k * 2, y + 2, 1, 1, on > 0.93 ? [1, 0.3, 0.2] : t, 240);
        }
        if (u % 3 === 1) glow(px, w - 20, y + 4, 9, 1, t, 170);
      }
      tube(px, 3, 3, 2, h - 5, STEEL);
      tube(px, w - 5, 3, 2, h - 5, STEEL);
      block(px, 1, h - 5, w - 2, 4, DARK);
    },
  },
  CARGO_STACK: {
    px: [64, 58],
    size: [1.6, 1.45],
    shapes: 3,
    tint: [1, 0.6, 0.2],
    draw: (px, _w, h, _f, t, shape) => {
      const crate = (x: number, y: number, cw: number, ch: number, base: Tint) => {
        block(px, x, y, cw, ch, base, 14);
        for (let k = 0; k < cw; k++) {
          px(x + k, y + 4, base[0] * 0.5, base[1] * 0.5, base[2] * 0.5);
          px(x + k, y + ch - 5, base[0] * 0.5, base[1] * 0.5, base[2] * 0.5);
        }
        for (const rx of [x + 2, x + cw - 4]) block(px, rx, y + 1, 2, ch - 2, [base[0] * 0.72, base[1] * 0.72, base[2] * 0.72]);
        for (let k = 0; k < 9; k++) px(x + cw / 2 - 5 + k, y + ch / 2, 196, 190, 172);
        for (let k = 0; k < 6; k++) px(x + cw / 2 - 5 + k, y + ch / 2 + 2, 150, 146, 134);
        glow(px, x + cw - 8, y + 7, 2, 1, t, 220);
      };
      const rust: Tint = [112, 74, 54];
      const grey: Tint = [82, 92, 102];
      const olive: Tint = [84, 88, 66];
      crate(3, h - 27, 30, 26, shape === 1 ? rust : grey);
      crate(35, h - 23, 26, 22, shape === 2 ? olive : rust);
      if (shape !== 2) crate(12, h - 51, 27, 23, shape === 1 ? grey : olive);
      else for (let k = 0; k < 16; k++) for (let y = 0; y < 5; y++) px(8 + k, h - 32 + y, 66 - y * 5, 70 - y * 5, 74 - y * 5);
    },
  },
  BIO_TANK: {
    px: [56, 104],
    size: [1.25, 2.32],
    frames: 4,
    fps: 4,
    shapes: 3,
    tint: [0.3, 1, 0.72],
    draw: (px, w, h, f, t, shape) => {
      const L = 8;
      const R = w - 9;
      const T = 14;
      const B = h - 19;
      for (let y = T; y <= B; y++) {
        for (let x = L; x <= R; x++) {
          const u = (x - L) / (R - L);
          const v = (y - T) / (B - T);
          const body = Math.sin(u * Math.PI);
          const k = 0.16 + body * 0.34 + v * 0.22;
          px(x, y, 12 + t[0] * 175 * k, 16 + t[1] * 175 * k, 20 + t[2] * 175 * k, 255, 60 + body * 70);
        }
      }
      if (shape < 2) {
        // Whoever was admitted here: curled, hanging from the drip
        const cx = w / 2 + (f === 1 ? 1 : 0);
        const cy = 52 + (f === 2 ? 1 : 0);
        const dark = (x: number, y: number) => px(x, y, 8 + t[0] * 18, 14 + t[1] * 22, 16 + t[2] * 22, 255, 20);
        const disc = (dx: number, dy: number, rx: number, ry: number) => {
          for (let y = -ry; y <= ry; y++)
            for (let x = -rx; x <= rx; x++) if ((x * x) / (rx * rx) + (y * y) / (ry * ry) <= 1) dark(cx + dx + x, cy + dy + y);
        };
        disc(-3, -18, 6, 7);
        disc(0, -3, 8, 11);
        disc(5, 9, 8, 6);
        disc(-3, 17, 4, 9);
        disc(3, 21, 4, 8);
        disc(-8, 1, 3, 10);
        for (let y = T; y < cy - 20; y++) dark(cx - 3 + Math.sin(y * 0.3) * 1.4, y);
        if (shape === 1) glow(px, cx - 6, cy - 19, 2, 1, [1, 0.25, 0.2], 255);
      } else {
        // Broken from the inside
        for (let i = 0; i < 9; i++) {
          let x = w / 2;
          let y = 46;
          const a = (i / 9) * Math.PI * 2 + 0.3;
          for (let k = 0; k < 24; k++) {
            x += Math.cos(a) + (h1(i, k, 51) - 0.5);
            y += Math.sin(a) + (h1(i, k, 52) - 0.5);
            if (x > L && x < R && y > T && y < B) px(x, y, 196, 226, 226, 255, 40);
          }
        }
        for (let y = 38; y < 56; y++) for (let x = 20; x < 36; x++) if (Math.hypot(x - 28, y - 47) < 8 - h1(x, y, 53) * 3) px(x, y, 5, 8, 9);
      }
      for (let i = 0; i < 6; i++) {
        const y = B - (((i * 17 + f * 7) % (B - T - 4)) + 2);
        px(L + 5 + ((i * 7) % (R - L - 9)), y, 200, 244, 232, 255, 180);
      }
      for (let y = T + 3; y < B - 3; y++) {
        px(L + 3, y, 150 + t[0] * 90, 170 + t[1] * 80, 175 + t[2] * 70, 255, 110);
        if (y % 3) px(R - 3, y, 60 + t[0] * 60, 80 + t[1] * 60, 84 + t[2] * 60, 255, 60);
      }
      block(px, 4, 3, w - 8, 11, [104, 116, 128]);
      glow(px, 10, 8, w - 20, 1, t, 230);
      for (const x of [10, 20, 32, 42]) tube(px, x, 0, 3, 4, STEEL);
      block(px, 3, h - 18, w - 6, 17, [92, 103, 114]);
      block(px, 8, h - 14, 16, 8, [18, 24, 28], 3);
      glow(px, 10, h - 12, 4 + ((f * 3) % 9), 1, t, 240);
      glow(px, 10, h - 10, 9, 1, t, 170);
      glow(px, w - 16, h - 12, 3, 3, shape === 2 ? [1, 0.2, 0.15] : t, f % 2 ? 250 : 120);
    },
  },
  GURNEY: {
    px: [80, 48],
    size: [1.9, 1.14],
    shapes: 2,
    tint: [1, 0.3, 0.25],
    draw: (px, w, h, _f, t, shape) => {
      for (const x of [14, w - 17]) {
        tube(px, x, 27, 3, h - 33, STEEL);
        for (let y = -3; y <= 3; y++) for (let k = -3; k <= 3; k++) if (k * k + y * y <= 10) px(x + 1 + k, h - 5 + y, 26, 29, 34);
      }
      for (let k = 0; k < w - 34; k++) px(17 + k, 34, 72, 80, 90);
      block(px, 5, 24, w - 10, 4, [128, 138, 148]);
      block(px, 6, 17, w - 12, 7, [176, 188, 190], 8);
      block(px, 8, 13, 15, 5, [204, 212, 212], 6);
      if (shape === 0) {
        // Somebody under a sheet
        for (let x = 10; x < w - 10; x++) {
          const u = (x - 10) / (w - 20);
          const up = 4 + Math.exp(-((u - 0.12) ** 2) * 160) * 8 + Math.exp(-((u - 0.42) ** 2) * 20) * 6 + Math.exp(-((u - 0.94) ** 2) * 300) * 6;
          for (let y = 0; y < up; y++) {
            const fold = Math.sin(x * 0.7 + y * 0.4) * 9;
            px(x, 18 - y, 178 + fold - y, 190 + fold - y, 192 + fold - y);
          }
        }
        for (let x = 26; x < 40; x++) for (let y = 11; y < 19; y++) if (h1(x >> 1, y >> 1, 61) > 0.55) px(x, y, 112, 30, 32);
      } else {
        for (const x of [24, 40, 56]) {
          for (let k = 0; k < 9; k++) px(x + Math.sin(k) * 1.4, 17 + k, 92, 66, 44);
        }
      }
      for (let y = 4; y < 25; y++) px(w - 9, y, 120, 130, 140);
      block(px, w - 14, 2, 10, 8, [150, 176, 170], 4);
      glow(px, w - 12, 5, 5, 2, t, 200);
    },
  },
  WARD_CURTAIN: {
    px: [56, 80],
    size: [1.6, 2.3],
    hang: true,
    tint: [0.7, 0.95, 1],
    shapes: 2,
    draw: (px, w, h, _f, t, shape) => {
      tube(px, 0, 0, w, 3, STEEL);
      for (let s = 0; s < 9; s++) {
        const x0 = 1 + s * 6;
        const cut = h - 2 - Math.floor(h1(s, shape, 71) * 16);
        if (h1(s, shape, 72) > 0.86) continue;
        for (let y = 3; y < cut; y++) {
          for (let x = x0; x < x0 + 6; x++) {
                        if (x === x0 + 5) continue;
            const u = (x - x0) / 5;
            const k = 0.6 + Math.sin(u * Math.PI) * 0.42;
            const stain = h1(x >> 1, y >> 2, 73 + shape) > 0.9 && y > 30 ? 0.62 : 1;
            px(x, y, (120 + t[0] * 60) * k, (120 + t[1] * 60) * k * stain, (120 + t[2] * 60) * k * stain, 255, 12);
          }
        }
      }
    },
  },
  COLOSSUS: {
    px: [96, 208],
    size: [4.2, 9.1],
    tint: [0.45, 0.88, 1],
    shapes: 2,
    draw: (px, w, h, _f, t, shape) => {
      const c = w / 2;
      const robe = (y: number): number => {
        if (y < 14) return 0;
        if (y < 46) return 8 + Math.sqrt(Math.max(0, 1 - ((y - 32) / 18) ** 2)) * 7;
        if (y < 66) return 15 + (y - 46) * 1.02;
        if (y < 90) return 35 - (y - 66) * 0.18;
        return 31 + (y - 90) * 0.085;
      };
      for (let y = 14; y < h - 14; y++) {
        const half = robe(y);
        for (let x = Math.ceil(c - half); x <= c + half; x++) {
          const u = (x - c) / half;
          const fold = y > 60 ? Math.sin(u * 13 + Math.sin(y * 0.03) * 1.3) * 0.16 : 0;
          const k = 0.92 - u * 0.36 + fold - Math.abs(u) ** 6 * 0.3 + (h1(x >> 1, y >> 2, 81) - 0.5) * 0.12;
          const stone: Tint = shape ? [78, 86, 98] : [92, 98, 106];
          px(x, y, stone[0] * k, stone[1] * k, stone[2] * k);
        }
      }
      // The hood is empty but for one lit slit
      for (let y = 22; y < 44; y++) {
        const half = Math.sqrt(Math.max(0, 1 - ((y - 33) / 12) ** 2)) * 9;
        for (let x = Math.ceil(c - half); x <= c + half; x++) px(x, y, 9, 11, 15);
      }
      glow(px, c - 6, 32, 12, 2, t, 255);
      glow(px, c - 1, 29, 2, 9, t, 190);
      // Halo of cable ports behind the head
      for (let a = 0; a < 26; a++) {
        const th = -Math.PI + (a / 25) * Math.PI;
        const x = c + Math.cos(th) * 25;
        const y = 34 + Math.sin(th) * 25;
        px(x, y, 122, 132, 144);
        px(x + 1, y, 72, 80, 92);
        if (a % 5 === 0) glow(px, x, y, 2, 2, t, 220);
      }
      // Two hands closed on a rod that stands to the floor
      for (let y = 74; y < h - 14; y++) {
        px(c - 2, y, 128, 138, 150);
        px(c - 1, y, 178, 188, 198);
        px(c, y, 118, 128, 140);
        px(c + 1, y, 58, 65, 75);
        if (y % 9 < 2) glow(px, c - 1, y, 2, 1, t, 200);
      }
      block(px, c - 9, 82, 18, 9, [118, 126, 136]);
      block(px, c - 8, 94, 16, 8, [108, 116, 126]);
      for (let k = 0; k < 4; k++) for (const y of [84, 96]) for (let j = 0; j < 5; j++) px(c - 7 + k * 4, y + j, 58, 64, 74);
      for (const s of [-1, 1]) for (let y = 66; y < 92; y++) for (let k = 0; k < 9; k++) px(c + s * (27 - (y - 66) * 0.62) + k - 4, y, 84 - k * 5, 91 - k * 5, 101 - k * 5);
      for (let y = 112; y < h - 22; y += 24) for (const s of [-1, 1]) glow(px, c + s * 16 - 2, y, 4, 1, t, 130);
      block(px, 4, h - 15, w - 8, 14, [72, 78, 88]);
      glow(px, 12, h - 9, w - 24, 1, t, 200);
    },
  },
  VOTIVE_RACK: {
    px: [52, 48],
    size: [1.15, 1.06],
    frames: 4,
    fps: 6,
    shapes: 2,
    tint: [1, 0.66, 0.3],
    draw: (px, w, h, f, t, shape) => {
      for (const x of [4, w - 7]) tube(px, x, 16, 3, h - 18, DARK);
      for (let r = 0; r < 3; r++) {
        const y = 18 + r * 9;
        const x0 = 8 - r * 2;
        block(px, x0, y, w - x0 * 2, 3, [82, 74, 66]);
        for (let k = 0; k < 8 + r; k++) {
          const x = x0 + 2 + k * 4;
          if (x > w - x0 - 3) break;
          const lit = h1(k, r, 91 + shape);
          block(px, x, y - 4, 2, 4, [66, 78, 86], 4);
          if (lit > 0.24) {
            const flick = h1(k + r * 9, f, 93);
            glow(px, x, y - 5 - (flick > 0.5 ? 1 : 0), 2, 2, t, 190 + flick * 65);
          }
        }
      }
      block(px, 2, h - 4, w - 4, 3, DARK);
    },
  },
  SIGIL_BANNER: {
    px: [44, 144],
    size: [1.5, 4.9],
    hang: true,
    shapes: 2,
    tint: [0.45, 0.88, 1],
    draw: (px, w, h, _f, t, shape) => {
      tube(px, 0, 0, w, 4, [120, 104, 74]);
      for (let y = 4; y < h - 2; y++) {
        const tail = y > h - 22 ? Math.abs(Math.sin((y - h + 22) * 0.1)) * 0 + (y - h + 22) : 0;
        for (let x = 3; x < w - 3; x++) {
          const fromMid = Math.abs(x - w / 2 + 0.5);
          if (tail > 0 && fromMid < tail * 0.75 && tail > 3) continue;
          const wave = Math.sin(x * 0.42 + y * 0.045) * 0.14;
          const wear = h1(x >> 1, y >> 2, 101 + shape) > 0.94 ? 0.7 : 1;
          const k = (0.9 + wave - (x / w) * 0.24) * wear;
          px(x, y, 34 * k, 42 * k, 58 * k);
          if (x === 5 || x === w - 6) px(x, y, 126 * k, 108 * k, 72 * k);
        }
      }
      const cy = 52;
      const cx = w / 2;
      for (let y = -15; y <= 15; y++) {
        for (let x = -15; x <= 15; x++) {
          const d = Math.hypot(x, y);
          const ring = d > 12 && d < 14.4;
          const eye = shape ? Math.abs(x) + Math.abs(y) * 1.8 < 9 && Math.abs(x) + Math.abs(y) * 1.8 > 6 : Math.abs(x) < 1.2 || Math.abs(y) < 1.2;
          if (ring || (d < 11 && eye) || d < 2.4) glow(px, cx + x, cy + y, 1, 1, t, 150);
        }
      }
      for (let r = 0; r < 5; r++) for (let k = 0; k < 5; k++) if (h1(k, r, 103 + shape) > 0.35) glow(px, 11 + k * 5, 84 + r * 6, 3, 1, t, 90);
    },
  },
};

export function isMegaDecor(kind: string): kind is MegaDecorKind {
  return Object.prototype.hasOwnProperty.call(DECOR, kind);
}

function half(src: MegaRawSprite, soft: boolean): MegaRawSprite {
  const w = Math.max(1, src.w >> 1);
  const h = Math.max(1, src.h >> 1);
  const out: MegaRawSprite = {
    w,
    h,
    r: new Uint8Array(w * h),
    g: new Uint8Array(w * h),
    b: new Uint8Array(w * h),
    a: new Uint8Array(w * h),
    em: new Uint8Array(w * h),
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      let em = 0;
      let n = 0;
      for (let k = 0; k < 4; k++) {
        const i = (y * 2 + (k >> 1)) * src.w + x * 2 + (k & 1);
        a += src.a[i];
        if (src.a[i] < (soft ? 1 : 128)) continue;
        r += src.r[i];
        g += src.g[i];
        b += src.b[i];
        em = Math.max(em, src.em[i]);
        n++;
      }
      const o = y * w + x;
      if (n < (soft ? 1 : 2)) continue;
      out.r[o] = r / n;
      out.g[o] = g / n;
      out.b[o] = b / n;
      out.a[o] = soft ? a / 4 : 255;
      out.em[o] = em;
    }
  }
  return out;
}

function bake(def: DecorDef, tint: Tint, frame: number, shape: number): MegaRawSprite {
  const [w, h] = def.px;
  const n = w * h;
  const spr: MegaRawSprite = {
    w,
    h,
    r: new Uint8Array(n),
    g: new Uint8Array(n),
    b: new Uint8Array(n),
    a: new Uint8Array(n),
    em: new Uint8Array(n),
  };
  const put = (v: number) => (v <= 0 ? 0 : v >= 255 ? 255 : v | 0);
  def.draw(
    (x, y, r, g, b, a = 255, em = 0) => {
      const ix = Math.round(x);
      const iy = Math.round(y);
      if (ix < 0 || iy < 0 || ix >= w || iy >= h) return;
      const i = iy * w + ix;
      spr.r[i] = put(r);
      spr.g[i] = put(g);
      spr.b[i] = put(b);
      spr.a[i] = put(a);
      spr.em[i] = put(em);
    },
    w,
    h,
    frame,
    tint,
    shape
  );
  if (!def.energy) {
    // One dark pixel round everything, as the painted props have
    const solid = spr.a.slice();
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (solid[i]) continue;
        const near = (x > 0 && solid[i - 1]) || (x < w - 1 && solid[i + 1]) || (y > 0 && solid[i - w]) || (y < h - 1 && solid[i + w]);
        if (!near) continue;
        spr.r[i] = 10;
        spr.g[i] = 13;
        spr.b[i] = 17;
        spr.a[i] = 255;
      }
    }
  }
  const m1 = half(spr, !!def.energy);
  spr.mips = [m1, half(m1, !!def.energy)];
  return spr;
}

const SPRITES = new Map<string, MegaRawSprite>();

export interface MegaDecorDraw {
  spr: MegaRawSprite;
  zBot: number;
  w: number;
  h: number;
  energy: boolean;
  tint: Tint;
}

/** What to draw for a piece of decor right now, and how large and how high it stands. */
export function getMegaDecor(
  sc: { x: number; y: number; kind: MegaDecorKind; z?: number; scale?: number; tint?: Tint },
  floorZ: number,
  ceilZ: number,
  t: number
): MegaDecorDraw {
  const def = DECOR[sc.kind];
  const tint = sc.tint ?? def.tint;
  const shape = def.shapes ? Math.floor(h1(sc.x, sc.y, 131) * def.shapes) : 0;
  const frame = def.frames ? Math.floor(t * (def.fps ?? 4) + h1(sc.x, sc.y, 132) * 9) % def.frames : 0;
  const key = `${sc.kind}|${def.energy ? '' : tint.join()}|${frame}|${shape}`;
  let spr = SPRITES.get(key);
  if (!spr) {
    spr = bake(def, tint, frame, shape);
    SPRITES.set(key, spr);
  }
  const k = sc.scale ?? 1;
  let w = def.size[0] * k;
  let h = def.size[1] * k;
  const foot = floorZ < -5.5 ? 0 : floorZ;
  const roof = ceilZ < 50 ? ceilZ : foot + 9;
  let zBot = sc.z ?? foot;
  if (def.hang) zBot = (sc.z ?? roof) - h;
  else if (def.toCeil) {
    h = (sc.z ?? (ceilZ < 50 ? ceilZ : foot + def.toCeil)) - foot;
    zBot = foot;
    w = Math.min(w * 1.6, w * Math.max(1, h / 4));
  }
  if (def.bob) zBot += Math.sin(t * 0.5 + sc.x * 1.7 + sc.y) * def.bob;
  return { spr, zBot, w, h, energy: !!def.energy, tint };
}
