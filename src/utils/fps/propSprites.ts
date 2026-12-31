import type { MegaRawSprite } from '../fpsMegaSprites';
import { BAYER_4X4, packRgba } from './buffer';

export interface DungeonPropSpriteBank {
  pillarBase: MegaRawSprite;
  pillarShaft: MegaRawSprite;
  pillarCap: MegaRawSprite;
  headstone: MegaRawSprite;
  deadTree: MegaRawSprite;
  sarcophagus: MegaRawSprite;
  boneSpire: MegaRawSprite;
  rubble: MegaRawSprite;
}

export let DUNGEON_PROP_SPRITES: DungeonPropSpriteBank | null = null;

export let PROP_SCRATCH_CANVAS: HTMLCanvasElement | null = null;

export let PROP_SCRATCH_CTX: CanvasRenderingContext2D | null = null;

export let PROP_SCRATCH_IMG: ImageData | null = null;

export let PROP_SCRATCH_U32: Uint32Array | null = null;

export function getDungeonPropSprites(): DungeonPropSpriteBank {
  if (DUNGEON_PROP_SPRITES) return DUNGEON_PROP_SPRITES;

  const bake = (
    w: number,
    h: number,
    draw: (px: (x: number, y: number, r: number, g: number, b: number, a?: number, em?: number) => void) => void
  ): MegaRawSprite => {
    const r = new Uint8Array(w * h);
    const g = new Uint8Array(w * h);
    const b = new Uint8Array(w * h);
    const a = new Uint8Array(w * h);
    const em = new Uint8Array(w * h);
    const setPx = (x: number, y: number, rv: number, gv: number, bv: number, av = 255, emv = 0) => {
      const ix = x | 0;
      const iy = y | 0;
      if (ix < 0 || ix >= w || iy < 0 || iy >= h) return;
      const idx = iy * w + ix;
      r[idx] = Math.max(0, Math.min(255, rv | 0));
      g[idx] = Math.max(0, Math.min(255, gv | 0));
      b[idx] = Math.max(0, Math.min(255, bv | 0));
      a[idx] = Math.max(0, Math.min(255, av | 0));
      em[idx] = Math.max(0, Math.min(255, emv | 0));
    };
    draw(setPx);
    return { w, h, r, g, b, a, em };
  };

  const hash = (x: number, y: number) => (((x * 374761393 + y * 668265263) ^ (x * 1274126177)) >>> 0) % 29 - 14;
  const noise01 = (x: number, y: number, seed = 17) => {
    let h = Math.imul(x + 37, 374761393) ^ Math.imul(y + 91, 668265263) ^ Math.imul(seed, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  const outlineSprite = (spr: MegaRawSprite, or = 10, og = 11, ob = 14, skipVertEdges = false): MegaRawSprite => {
    const orig = new Uint8Array(spr.a);
    const { w, h, r, g, b, a, em } = spr;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = y * w + x;
        if (orig[idx] >= 128) continue;
        const left = x > 0 && orig[idx - 1] >= 128;
        const right = x + 1 < w && orig[idx + 1] >= 128;
        const up = !skipVertEdges && y > 0 && orig[idx - w] >= 128;
        const down = !skipVertEdges && y + 1 < h && orig[idx + w] >= 128;
        if (left || right || up || down) {
          r[idx] = or;
          g[idx] = og;
          b[idx] = ob;
          a[idx] = 255;
          em[idx] = 0;
        }
      }
    }
    return spr;
  };

  // Modular Gothic Stone Pillar: Cap (36x18), Shaft (36x48), Base (36x18)
  const pillarCap = outlineSprite(
    bake(36, 18, (px) => {
      for (let y = 0; y < 18; y++) {
        const pad = y < 5 ? 1 : y < 10 ? 3 : y < 14 ? 5 : 7;
        for (let x = pad; x < 36 - pad; x++) {
          const isLeft = x === pad || x === pad + 1;
          const isRight = x >= 34 - pad;
          const dentil = y >= 5 && y <= 9 && (x % 4 === 0 || x % 4 === 1);
          const bevel = isLeft ? 32 : isRight ? -38 : 0;
          const tierEdge =
            y === 0 || y === 5 || y === 10 || y === 14
              ? 24
              : y === 4 || y === 9 || y === 13 || y === 17
                ? -28
                : 0;
          const lit = (1 - (x / 35) * 0.44) * 168 + bevel + tierEdge - (dentil ? 22 : 0);
          const n = hash(x, y) * 0.55;
          const crack = Math.abs(x - (11 + Math.floor(y * 0.3))) < 1 && y >= 2 && y <= 11;
          const v = lit + n - (crack ? 44 : 0);
          px(x, y, v, v - 4, v - 10);
        }
      }
    }),
    10,
    11,
    14,
    true
  );

  const pillarShaft = outlineSprite(
    bake(36, 48, (px) => {
      for (let y = 0; y < 48; y++) {
        const isIronBand = y >= 20 && y <= 26;
        const pad = isIronBand ? 6 : 7;
        for (let x = pad; x < 36 - pad; x++) {
          const rel = (x - 7) / 21;
          const cyl = Math.sin(Math.max(0, Math.min(1, rel)) * Math.PI);
          if (isIronBand) {
            const topRim = y === 20 ? 30 : y === 26 ? -26 : 0;
            const rivet = y === 23 && (x === 9 || x === 15 || x === 20 || x === 26);
            const rust = noise01(x, y, 31) > 0.78;
            const iron = 68 + cyl * 48 + topRim + (rivet ? 54 : 0) + hash(x, y) * 0.4;
            px(x, y, iron + (rust ? 26 : 0), iron - (rust ? 2 : 4), iron - (rust ? 14 : 8));
            continue;
          }
          const fluteDist = Math.min(
            Math.abs(x - 10),
            Math.abs(x - 15),
            Math.abs(x - 20),
            Math.abs(x - 25)
          );
          const flute = fluteDist === 0 ? -40 : fluteDist === 1 ? -18 : 0;
          const ridge = x === 12 || x === 17 || x === 22 ? 16 : 0;
          const blockSeam = y % 12 === 0 ? -28 : y % 12 === 1 ? 14 : 0;
          const diagCrack = Math.abs(x - (23 - Math.floor(y * 0.28))) === 0 && y >= 5 && y <= 19;
          const moss = y >= 39 && noise01(x, y, 47) > 0.62;
          const base = 90 + cyl * 76 + flute + ridge + blockSeam - (diagCrack ? 48 : 0) + hash(x, y) * 0.6;
          if (moss) {
            px(x, y, base * 0.68, base * 0.88, base * 0.62);
          } else {
            px(x, y, base, base - 4, base - 10);
          }
        }
      }
    }),
    10,
    11,
    14,
    true
  );

  const pillarBase = outlineSprite(
    bake(36, 18, (px) => {
      for (let y = 0; y < 18; y++) {
        const pad = y < 4 ? 7 : y < 9 ? 4 : y < 14 ? 2 : 1;
        for (let x = pad; x < 36 - pad; x++) {
          const isLeft = x === pad || x === pad + 1;
          const isRight = x >= 34 - pad;
          const bevel = isLeft ? 28 : isRight ? -34 : 0;
          const stepHi = y === 0 || y === 4 || y === 9 || y === 14 ? 22 : y === 17 ? -34 : 0;
          const moss = y >= 11 && noise01(x, y, 59) > 0.72;
          const v = (1 - (x / 35) * 0.44) * 148 + bevel + stepHi + hash(x, y) * 0.55;
          if (moss) {
            px(x, y, v * 0.66, v * 0.86, v * 0.60);
          } else {
            px(x, y, v, v - 5, v - 11);
          }
        }
      }
    }),
    10,
    11,
    14,
    true
  );

  // Weathered Gothic Headstone (36x50)
  const headstone = outlineSprite(
    bake(36, 50, (px) => {
      for (let y = 1; y < 49; y++) {
        for (let x = 1; x < 35; x++) {
          // Double stepped plinth (y=41..48)
          if (y >= 41) {
            const pPad = y < 44 ? 4 : 2;
            if (x < pPad || x > 35 - pPad) continue;
            const moss = noise01(x, y, 81) > 0.68;
            const base =
              116 -
              (x - pPad) * 1.45 +
              (y === 41 || y === 44 ? 22 : y === 48 ? -32 : 0) +
              hash(x, y) * 0.55;
            px(x, y, base * (moss ? 0.68 : 1), base * (moss ? 0.90 : 0.99), base * (moss ? 0.62 : 1.03));
            continue;
          }
          // Gothic pointed-arch body
          const archLimitY = 14;
          if (y < archLimitY) {
            const tY = (archLimitY - y) / archLimitY;
            const halfW = 12.5 * Math.sqrt(Math.max(0, 1 - tY * 0.92)) - tY * 1.6;
            if (Math.abs(x - 17.5) > halfW) continue;
          } else if (x < 5 || x > 30) {
            continue;
          }
          // Chipped notch along upper-right bevel & side nick
          if (x >= 25 && y <= 10 && x - y > 19) continue;
          if (x <= 6 && y >= 24 && y <= 27) continue;

          const edge = x === 5 ? 30 : x === 30 ? -34 : 0;
          const borderFrame =
            ((x === 7 || x === 28) && y >= 15 && y <= 38) ||
            (y === 38 && x >= 7 && x <= 28);
          // Carved gothic cross & epitaph bands
          const isCross =
            (x >= 17 && x <= 18 && y >= 10 && y <= 24) ||
            (x >= 12 && x <= 23 && y >= 14 && y <= 16);
          const isEpitaph =
            (y === 28 || y === 31 || y === 34) &&
            x >= 10 &&
            x <= 25 &&
            (x % 3 !== 0);
          const crack = Math.abs(x - (13 + Math.floor((y - 22) * 0.4))) === 0 && y >= 21 && y <= 37;
          const lichen = y >= 33 && noise01(x, y, 89) > 0.72;

          let v = 152 - (x - 5) * 2.5 + edge + hash(x, y) * 0.65;
          if (borderFrame) v -= 24;
          if (isCross) v -= 56;
          if (isEpitaph) v -= 42;
          if (crack) v -= 52;
          if (lichen) {
            px(x, y, v * 0.72, v * 0.94, v * 0.68);
          } else {
            px(x, y, v, v + 2, v + 8);
          }
        }
      }
    }),
    9,
    10,
    14
  );

  // Gnarled Crypt Dead Tree (64x76)
  const deadTree = outlineSprite(
    bake(64, 76, (px) => {
      const drawBarkSeg = (
        x0: number,
        y0: number,
        x1: number,
        y1: number,
        r0: number,
        r1: number,
        seed: number
      ) => {
        const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 3;
        for (let s = 0; s <= steps; s++) {
          const u = steps === 0 ? 0 : s / steps;
          const wobble = Math.sin(u * Math.PI * 2.5 + seed) * Math.min(1.6, r0 * 0.28);
          const cx = x0 + (x1 - x0) * u + wobble;
          const cy = y0 + (y1 - y0) * u;
          const rad = r0 + (r1 - r0) * u;
          const ir = Math.ceil(rad);
          for (let oy = -ir; oy <= ir; oy++) {
            for (let ox = -ir; ox <= ir; ox++) {
              if (ox * ox + oy * oy <= rad * rad + 0.25) {
                const tx = Math.round(cx + ox);
                const ty = Math.round(cy + oy);
                if (tx < 1 || tx >= 63 || ty < 1 || ty >= 75) continue;
                const nx = rad > 0.1 ? ox / rad : 0;
                const furrow = ((tx + Math.floor(ty * 0.25)) % 3 === 0) ? -14 : 6;
                const shade =
                  nx < -0.35 ? 124 : nx < 0.15 ? 88 : nx < 0.55 ? 60 : 40;
                const lichen = nx < -0.25 && noise01(tx, ty, seed + 11) > 0.86;
                const v = shade + furrow + hash(tx, ty) * 0.6;
                if (lichen) {
                  px(tx, ty, v * 0.82, v * 0.96, v * 0.72);
                } else {
                  px(tx, ty, v + 4, v - 4, v - 10);
                }
              }
            }
          }
        }
      };

      // Heavy buttress root flares
      drawBarkSeg(14, 74, 27, 63, 2.0, 4.2, 1);
      drawBarkSeg(26, 74, 30, 62, 1.8, 3.8, 2);
      drawBarkSeg(38, 74, 34, 62, 1.8, 3.8, 3);
      drawBarkSeg(49, 74, 37, 63, 2.0, 4.2, 4);
      // Twisted main trunk
      drawBarkSeg(32, 74, 30, 40, 6.2, 4.1, 5);
      drawBarkSeg(30, 40, 33, 22, 4.0, 2.1, 6);
      // Sweeping left skeletal limbs & jagged twigs
      drawBarkSeg(29, 39, 15, 25, 2.7, 1.3, 7);
      drawBarkSeg(15, 25, 4, 12, 1.3, 0.5, 8);
      drawBarkSeg(17, 27, 13, 11, 1.1, 0.5, 9);
      drawBarkSeg(10, 19, 3, 21, 0.8, 0.4, 10);
      drawBarkSeg(22, 32, 8, 30, 1.2, 0.5, 11);
      // Crown apex branches
      drawBarkSeg(32, 24, 24, 9, 1.7, 0.6, 12);
      drawBarkSeg(24, 9, 19, 2, 0.7, 0.4, 13);
      drawBarkSeg(33, 22, 38, 6, 1.4, 0.5, 14);
      // Right twisted limbs & fine deadwood forks
      drawBarkSeg(31, 35, 48, 22, 2.6, 1.2, 15);
      drawBarkSeg(48, 22, 59, 9, 1.2, 0.5, 16);
      drawBarkSeg(44, 25, 49, 10, 1.1, 0.5, 17);
      drawBarkSeg(52, 17, 60, 18, 0.8, 0.4, 18);
      drawBarkSeg(39, 30, 56, 30, 1.2, 0.5, 19);

      // Dark hollow rot cavity in trunk
      for (let dy = -4; dy <= 4; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          if ((dx * dx) / 4.2 + (dy * dy) / 16 <= 1) {
            px(30 + dx, 50 + dy, 16, 13, 14);
          }
        }
      }
      px(28, 49, 122, 112, 98);
      px(28, 51, 118, 108, 94);
    }),
    8,
    8,
    10
  );

  // Carved Stone Sarcophagus (52x32)
  const sarcophagus = outlineSprite(
    bake(52, 32, (px) => {
      for (let y = 1; y < 31; y++) {
        for (let x = 1; x < 51; x++) {
          // Stepped base bier (y=25..30)
          if (y >= 25) {
            const pad = y < 28 ? 2 : 1;
            if (x < pad || x >= 52 - pad) continue;
            const v =
              104 -
              (x - pad) * 0.9 +
              (y === 25 || y === 28 ? 20 : y === 30 ? -32 : 0) +
              hash(x, y) * 0.5;
            px(x, y, v, v - 4, v - 9);
            continue;
          }
          // Chamfered heavy lid (y=2..9)
          if (y < 10) {
            const pad = Math.max(2, 10 - y);
            if (x < pad || x >= 52 - pad) continue;
            const lidCarve = y === 4 && x >= 11 && x <= 40;
            const v =
              164 -
              x * 1.05 +
              (y === 2 ? 26 : y === 9 ? -22 : 0) -
              (lidCarve ? 26 : 0) +
              hash(x, y) * 0.55;
            px(x, y, v, v - 5, v - 11);
            continue;
          }
          // Sarcophagus body (x=3..48, y=10..24)
          if (x < 3 || x > 48) continue;
          const edge = x <= 4 ? 26 : x >= 47 ? -30 : 0;
          // Recessed blind-arcade gothic arches along face
          let inNiche = false;
          for (const nc of [12, 21, 30, 39]) {
            const dx = Math.abs(x - nc);
            if (dx <= 2 && y >= 13 && y <= 21 && (y >= 15 || dx <= 1)) {
              inNiche = true;
            }
          }
          const topSeam = y === 10 ? -24 : y === 11 ? 14 : 0;
          const botTrim = y === 23 ? 16 : y === 24 ? -18 : 0;
          const brassClamp =
            ((x >= 5 && x <= 8) || (x >= 43 && x <= 46)) &&
            (y === 12 || y === 13 || y === 21 || y === 22);
          if (brassClamp) {
            const bLight = x < 26 ? 1 : 0.72;
            px(x, y, 168 * bLight, 126 * bLight, 68 * bLight);
            continue;
          }
          const fracture = Math.abs(x - (34 - Math.floor((y - 10) * 0.45))) === 0 && y >= 11 && y <= 22;
          const v =
            140 -
            x * 1.15 +
            edge +
            topSeam +
            botTrim -
            (inNiche ? 44 : 0) -
            (fracture ? 40 : 0) +
            hash(x, y) * 0.6;
          px(x, y, v, v - 4, v - 10);
        }
      }
    }),
    10,
    10,
    12
  );

  // Fused Ossuary Bone Spire (36x64)
  const boneSpire = outlineSprite(
    bake(36, 64, (px) => {
      // Tapered ossuary femur-and-vertebrae core spire
      for (let y = 3; y < 63; y++) {
        const tNorm = (y - 3) / 60;
        const baseW = 1.6 + tNorm * 10.6;
        for (let x = 2; x < 34; x++) {
          const dx = x - 17.5;
          if (Math.abs(dx) > baseW) continue;
          const vertGap = y > 26 && y % 6 === 0 ? -36 : 0;
          const shade = 214 - ((dx + baseW) / Math.max(1, baseW * 2)) * 96 + vertGap;
          const splat =
            y >= 31 &&
            ((noise01(x, y, 131) > 0.72 && y >= 44) ||
              (Math.abs(dx + 3 - Math.sin(y * 0.4) * 1.4) < 1.3 && y >= 32 && y <= 50));
          const v = shade + hash(x, y) * 0.65;
          if (splat) {
            px(x, y, Math.min(205, v * 0.62 + 34), v * 0.24, v * 0.24);
          } else {
            px(x, y, v, v - 5, v - 14);
          }
        }
      }
      // Asymmetric curved protruding rib spurs & bone fangs jutting off flanks
      const ribAnchors: Array<[number, number, number]> = [
        [33, -1, 7],
        [37, 1, 8],
        [42, -1, 10],
        [46, 1, 10],
        [51, -1, 12],
        [55, 1, 12],
      ];
      for (const [ry, dir, reach] of ribAnchors) {
        for (let s = 0; s <= reach; s++) {
          const u = s / reach;
          const rx = Math.round(17.5 + dir * (4 + s * 0.95));
          const cy = ry + Math.round(u * u * 3.5 - u * 1.8);
          const thick = s < reach - 2 ? 2 : 1;
          for (let dy = 0; dy < thick; dy++) {
            const v = 224 - u * 54 - (dir > 0 ? 22 : 0) - dy * 28;
            px(rx, cy + dy, v, v - 4, v - 13);
          }
        }
      }
      // Embedded Crowned Skull Sentinel (y=14..29)
      for (let y = 14; y <= 29; y++) {
        const halfS = y < 18 ? 3.5 + (y - 14) * 0.7 : y <= 24 ? 6.0 : 4.2 - (y - 24) * 0.25;
        for (let x = 11; x <= 24; x++) {
          const dx = x - 17.5;
          if (Math.abs(dx) > halfS) continue;
          const v = 232 - (dx + halfS) * 7.5 + (y === 14 ? 14 : 0) + hash(x, y) * 0.45;
          const inLeftEye = y >= 19 && y <= 22 && dx >= -4.2 && dx <= -1.2;
          const inRightEye = y >= 19 && y <= 22 && dx >= 1.2 && dx <= 4.2;
          const inNose = y >= 23 && y <= 25 && Math.abs(dx) <= 1.1;
          const isTooth = y >= 27 && y <= 28 && Math.abs(dx) <= 3.3 && (x & 1) === 1;
          const isJawGap = y >= 27 && y <= 28 && Math.abs(dx) <= 3.3 && (x & 1) === 0;
          if (inLeftEye || inRightEye || inNose || isJawGap) {
            px(x, y, 18, 12, 14);
          } else if (isTooth) {
            px(x, y, 238, 232, 214);
          } else {
            px(x, y, v, v - 4, v - 12);
          }
        }
      }
      px(15, 21, 182, 34, 36, 255, 165);
      px(20, 21, 182, 34, 36, 255, 165);
    }),
    12,
    10,
    12
  );

  // Scattered Crypt Rubble (36x16)
  const rubble = outlineSprite(
    bake(36, 16, (px) => {
      // Soft ground contact slab
      for (let x = 3; x <= 32; x++) {
        px(x, 14, 34, 34, 38);
      }
      const chunks: Array<[number, number, number, number, number, boolean]> = [
        [3, 7, 13, 13, 142, true],
        [10, 4, 21, 13, 156, false],
        [19, 8, 28, 13, 128, true],
        [24, 5, 33, 13, 148, false],
        [13, 2, 19, 6, 164, false],
      ];
      for (const [x0, y0, x1, y1, base, chipped] of chunks) {
        for (let y = y0; y <= y1; y++) {
          for (let x = x0; x <= x1; x++) {
            if ((x === x0 || x === x1) && y === y0) continue;
            if (chipped && x === x1 && y <= y0 + 1) continue;
            const seam = y === y0 ? 24 : x === x0 ? 16 : x === x1 ? -26 : 0;
            const v = base - (x - x0) * 4.2 + seam + hash(x, y) * 0.65;
            px(x, y, v, v - 4, v - 9);
          }
        }
      }
      // Fallen femur bone fragment tucked against stone (x=6..15, y=12..13)
      for (let x = 6; x <= 14; x++) {
        px(x, 12, 216, 208, 192);
        px(x, 13, 178, 168, 152);
      }
      px(6, 11, 224, 216, 200);
      px(14, 11, 224, 216, 200);
    }),
    10,
    11,
    14
  );

  DUNGEON_PROP_SPRITES = {
    pillarBase,
    pillarShaft,
    pillarCap,
    headstone,
    deadTree,
    sarcophagus,
    boneSpire,
    rubble,
  };
  return DUNGEON_PROP_SPRITES;
}

export const PROP_SCRATCH_SIZE = 96;

export function drawLitPixelSprite(
  ctx: CanvasRenderingContext2D,
  spr: MegaRawSprite,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  lr: number,
  lg: number,
  lb: number,
  fogMix: number,
  fogR: number,
  fogG: number,
  fogB: number
): void {
  if (dw < 1 || dh < 1) return;
  if (!PROP_SCRATCH_CANVAS) {
    PROP_SCRATCH_CANVAS = document.createElement('canvas');
    PROP_SCRATCH_CANVAS.width = PROP_SCRATCH_SIZE;
    PROP_SCRATCH_CANVAS.height = PROP_SCRATCH_SIZE;
    PROP_SCRATCH_CTX = PROP_SCRATCH_CANVAS.getContext('2d');
    if (PROP_SCRATCH_CTX) {
      PROP_SCRATCH_IMG = PROP_SCRATCH_CTX.createImageData(PROP_SCRATCH_SIZE, PROP_SCRATCH_SIZE);
      PROP_SCRATCH_U32 = new Uint32Array(PROP_SCRATCH_IMG.data.buffer);
    }
  }
  if (!PROP_SCRATCH_CTX || !PROP_SCRATCH_IMG || !PROP_SCRATCH_U32) return;

  const w = spr.w;
  const h = spr.h;
  const u32 = PROP_SCRATCH_U32;
  for (let y = 0; y < h; y++) {
    const srcOff = y * w;
    const dstOff = y * PROP_SCRATCH_SIZE;
    const bRow = (y & 3) * 4;
    for (let x = 0; x < w; x++) {
      const si = srcOff + x;
      const alpha = spr.a[si];
      if (alpha < 128) {
        u32[dstOff + x] = 0;
        continue;
      }
      const em = spr.em[si] * (1 / 255);
      const outR = spr.r[si] * (lr + em);
      const outG = spr.g[si] * (lg + em);
      const outB = spr.b[si] * (lb + em);
      const dither = BAYER_4X4[bRow + (x & 3)] * 0.7;
      u32[dstOff + x] = packRgba(
        outR + (fogR - outR) * fogMix + dither,
        outG + (fogG - outG) * fogMix + dither,
        outB + (fogB - outB) * fogMix + dither
      );
    }
  }
  PROP_SCRATCH_CTX.putImageData(PROP_SCRATCH_IMG, 0, 0, 0, 0, w, h);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(PROP_SCRATCH_CANVAS, 0, 0, w, h, Math.round(dx), Math.round(dy), Math.round(dw), Math.round(dh));
}
