import type { CardDef } from '../data/gameData';
import { getCardArtUrl } from '../data/gameData';
import {
  isSolidDungeonTile,
  type DungeonBiome,
  type DungeonLayout,
  type DungeonShrine,
  type MegaStyle,
} from '../data/dungeonLayouts';

export interface FpsBiomeTheme {
  id: string;
  label: string;
  biome: DungeonBiome;
  isBossSanctum: boolean;
  wallHeightScale: number;
  openSky: boolean;
  wrapAround?: boolean;
  megastructure?: boolean;
  megaStyle?: MegaStyle;
  megaFogDensity?: number;
  voidColor: string;
  wallRgb: [number, number, number];
  sideRgb: [number, number, number];
  trimHex: string;
  floorTop: string;
  floorBottom: string;
  ceilTop: string;
  ceilBottom: string;
  accentHex: string;
  accentSoft: string;
  portalCore: string;
  portalStroke: string;
  portalGlowRgb: string;
  flameRgb: string;
}

export interface FpsEntity {
  id: string;
  x: number;
  y: number;
  card: CardDef;
  featured?: boolean;
}

export interface FpsCameraState {
  x: number;
  y: number;
  angle: number;
  pitch: number;
  eyeZ?: number;
  stepBob: number;
  bobOffsetY?: number;
  strafeTilt?: number;
  moveSpeedNorm?: number;
  isTouch?: boolean;
  bumpOffset: number;
  bumpDirX: number;
  bumpDirY: number;
  lastTick: number;
}

interface DynamicLight {
  x: number;
  y: number;
  r: number;
  g: number;
  b: number;
  radius: number;
  invRadiusSq: number;
  intensity: number;
}

interface DustParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  alpha: number;
}

interface ProceduralTexture {
  r: Uint8Array;
  g: Uint8Array;
  b: Uint8Array;
  emissive: Uint8Array; // 0..255 self-illumination
  spec: Uint8Array;     // 0..255 wetness / puddle reflectivity
}

interface BiomeTextureSet {
  wallA: ProceduralTexture;
  wallB: ProceduralTexture;
  wallC: ProceduralTexture;
  wallD: ProceduralTexture;
  bulkhead?: ProceduralTexture;
  obsWindow?: ProceduralTexture;
  terminal?: ProceduralTexture;
  relic?: ProceduralTexture;
  stencil?: ProceduralTexture;
  soffit?: ProceduralTexture;
  floor: ProceduralTexture;
  ceil: ProceduralTexture;
}

export interface FpsRendererState {
  bufW: number;
  bufH: number;
  offCanvas: HTMLCanvasElement;
  offCtx: CanvasRenderingContext2D;
  imgData: ImageData;
  u32: Uint32Array;
  zBuffer: Float32Array;
  zBufferLowDist: Float32Array;
  zBufferLowY: Float32Array;
  prevAngle: number;
  roll: number;
  swayPhase: number;
  lanternLagX: number;
  lanternLagY: number;
  lightningAlpha: number;
  nextLightningAt: number;
  particles: DustParticle[];
  cachedLayoutKey: string;
  staticLights: DynamicLight[];
  skySinA: Float32Array;
  skyCosA: Float32Array;
  skySinB: Float32Array;
  skyCosB: Float32Array;
  skyRidge: Int16Array;
  skyStars: Array<{ az: number; yNorm: number; bright: number }>;
}

const BUF_W = 640;
const BUF_H = 360;
const TEX_SIZE = 128;
const TEX_MASK = 127;
const FOV_SCALE = 0.74;

const IS_LITTLE_ENDIAN =
  new Uint8Array(new Uint32Array([0x01020304]).buffer)[0] === 0x04;

const SIN_LUT = new Float32Array(256);
for (let i = 0; i < 256; i++) SIN_LUT[i] = Math.sin((i / 256) * Math.PI * 2);
const fastSin = (rad: number) => SIN_LUT[((rad * 40.74366543152521) | 0) & 255];

// 4x4 Ordered Bayer matrix centered around 0 (-7.5..+7.5)
const BAYER_4X4 = new Int8Array([
  -8,  0, -6,  2,
   4, -4,  6, -2,
  -5,  3, -7,  1,
   7, -1,  5, -3,
]);

const packRgba: (r: number, g: number, b: number) => number = IS_LITTLE_ENDIAN
  ? (r, g, b) =>
      0xff000000 |
      ((b < 0 ? 0 : b > 255 ? 255 : b | 0) << 16) |
      ((g < 0 ? 0 : g > 255 ? 255 : g | 0) << 8) |
      (r < 0 ? 0 : r > 255 ? 255 : r | 0)
  : (r, g, b) =>
      ((r < 0 ? 0 : r > 255 ? 255 : r | 0) << 24) |
      ((g < 0 ? 0 : g > 255 ? 255 : g | 0) << 16) |
      ((b < 0 ? 0 : b > 255 ? 255 : b | 0) << 8) |
      0xff;

function hash2d(x: number, y: number, seed = 0): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function tileValueNoise(x: number, y: number, period: number, seed: number): number {
  const gx = Math.floor(x);
  const gy = Math.floor(y);
  const fx = x - gx;
  const fy = y - gy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const wrap = (v: number) => ((v % period) + period) % period;
  const x0 = wrap(gx);
  const x1 = wrap(gx + 1);
  const y0 = wrap(gy);
  const y1 = wrap(gy + 1);
  const n00 = hash2d(x0, y0, seed);
  const n10 = hash2d(x1, y0, seed);
  const n01 = hash2d(x0, y1, seed);
  const n11 = hash2d(x1, y1, seed);
  const nx0 = n00 + (n10 - n00) * ux;
  const nx1 = n01 + (n11 - n01) * ux;
  return nx0 + (nx1 - nx0) * uy;
}

function fbmTileNoise(x: number, y: number, baseScale: number, seed: number): number {
  const f1 = tileValueNoise((x / TEX_SIZE) * baseScale, (y / TEX_SIZE) * baseScale, baseScale, seed);
  const f2 = tileValueNoise(
    (x / TEX_SIZE) * baseScale * 2,
    (y / TEX_SIZE) * baseScale * 2,
    baseScale * 2,
    seed + 37
  );
  const f3 = tileValueNoise(
    (x / TEX_SIZE) * baseScale * 4,
    (y / TEX_SIZE) * baseScale * 4,
    baseScale * 4,
    seed + 91
  );
  return f1 * 0.56 + f2 * 0.29 + f3 * 0.15;
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16) || 180,
      parseInt(clean[1] + clean[1], 16) || 180,
      parseInt(clean[2] + clean[2], 16) || 180,
    ];
  }
  return [
    parseInt(clean.slice(0, 2), 16) || 180,
    parseInt(clean.slice(2, 4), 16) || 180,
    parseInt(clean.slice(4, 6), 16) || 180,
  ];
}

function parseCsvRgb(csv: string, fallback: [number, number, number]): [number, number, number] {
  const parts = csv.split(',').map((s) => Number(s.trim()));
  if (parts.length >= 3 && parts.every((n) => Number.isFinite(n))) {
    return [parts[0], parts[1], parts[2]];
  }
  return fallback;
}

function normalizeAngleDiff(target: number, current: number): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

// ============================================================================
// SAFE SOLID SCENERY COLLISION (BFS-GUARDED AGAINST SOFTLOCKS)
// ============================================================================
export function computeSolidScenerySet(layout: DungeonLayout): Set<string> {
  const grid = layout.grid;
  const h = grid.length;
  const w = grid[0]?.length || 0;
  const solid = new Set<string>();
  if (!layout.scenery || layout.scenery.length === 0) return solid;

  // Never block start, exit, inscriptions, shrines, or entity slots
  const protectedTiles = new Set<string>();
  protectedTiles.add(`${layout.start.x},${layout.start.y}`);
  protectedTiles.add(`${layout.exit.x},${layout.exit.y}`);
  for (const ins of layout.inscriptions || []) protectedTiles.add(`${ins.x},${ins.y}`);
  for (const sh of layout.shrines || []) protectedTiles.add(`${sh.x},${sh.y}`);
  for (const ent of layout.entitySlots || []) protectedTiles.add(`${ent.x},${ent.y}`);

  const requiredTargets: Array<[number, number]> = [[layout.exit.x, layout.exit.y]];
  for (const sh of layout.shrines || []) requiredTargets.push([sh.x, sh.y]);
  for (const ent of layout.entitySlots || []) requiredTargets.push([ent.x, ent.y]);
  for (const ins of layout.inscriptions || []) requiredTargets.push([ins.x, ins.y]);

  const computeVisited = (blocked: Set<string>): Uint8Array => {
    const visited = new Uint8Array(w * h);
    const qx = new Int16Array(w * h);
    const qy = new Int16Array(w * h);
    let head = 0;
    let tail = 0;
    const sx = layout.start.x;
    const sy = layout.start.y;
    if (sx < 0 || sy < 0 || sx >= w || sy >= h) return visited;
    visited[sy * w + sx] = 1;
    qx[tail] = sx;
    qy[tail] = sy;
    tail++;

    while (head < tail) {
      const cx = qx[head];
      const cy = qy[head];
      head++;
      const dirs: Array<[number, number]> = [
        [0, -1],
        [1, 0],
        [0, 1],
        [-1, 0],
      ];
      for (let d = 0; d < 4; d++) {
        const nx = cx + dirs[d][0];
        const ny = cy + dirs[d][1];
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const idx = ny * w + nx;
        if (visited[idx]) continue;
        if (isSolidDungeonTile(grid[ny][nx])) continue;
        if (layout.megastructure && layout.floorH && layout.floorH[ny]?.[nx] <= -5.5) continue;
        if (blocked.has(`${nx},${ny}`)) continue;
        visited[idx] = 1;
        qx[tail] = nx;
        qy[tail] = ny;
        tail++;
      }
    }
    return visited;
  };

  const baselineVisited = computeVisited(solid);
  const activeRequiredTargets = requiredTargets.filter(([tx, ty]) => {
    if (tx < 0 || ty < 0 || tx >= w || ty >= h) return false;
    if (isSolidDungeonTile(grid[ty][tx])) return false;
    return baselineVisited[ty * w + tx] === 1;
  });

  const checkAllReachable = (blocked: Set<string>): boolean => {
    if (layout.start.x < 0 || layout.start.y < 0 || layout.start.x >= w || layout.start.y >= h) return true;
    const visited = computeVisited(blocked);
    for (let i = 0; i < activeRequiredTargets.length; i++) {
      const [tx, ty] = activeRequiredTargets[i];
      if (!visited[ty * w + tx]) return false;
    }
    return true;
  };

  for (const sc of layout.scenery) {
    const key = `${sc.x},${sc.y}`;
    if (protectedTiles.has(key)) continue;
    if (sc.y < 0 || sc.y >= h || sc.x < 0 || sc.x >= w) continue;
    if (isSolidDungeonTile(grid[sc.y][sc.x])) continue;
    if (layout.megastructure && sc.kind === 'MEGA_CHAIN' && layout.floorH && layout.floorH[sc.y]?.[sc.x] <= -5.5) {
      continue;
    }
    solid.add(key);
    if (!checkAllReachable(solid)) {
      solid.delete(key);
    }
  }

  return solid;
}

// ============================================================================
// PROCEDURAL 128x128 DARK-FANTASY PAINTERLY TEXTURE ATLAS
// ============================================================================
function createEmptyTexture(): ProceduralTexture {
  const n = TEX_SIZE * TEX_SIZE;
  return {
    r: new Uint8Array(n),
    g: new Uint8Array(n),
    b: new Uint8Array(n),
    emissive: new Uint8Array(n),
    spec: new Uint8Array(n),
  };
}

function setTexPx(
  tex: ProceduralTexture,
  x: number,
  y: number,
  r: number,
  g: number,
  b: number,
  emissive = 0,
  spec = 0
) {
  const idx = (y & TEX_MASK) * TEX_SIZE + (x & TEX_MASK);
  tex.r[idx] = r < 0 ? 0 : r > 255 ? 255 : r | 0;
  tex.g[idx] = g < 0 ? 0 : g > 255 ? 255 : g | 0;
  tex.b[idx] = b < 0 ? 0 : b > 255 ? 255 : b | 0;
  tex.emissive[idx] = emissive < 0 ? 0 : emissive > 255 ? 255 : emissive | 0;
  tex.spec[idx] = spec < 0 ? 0 : spec > 255 ? 255 : spec | 0;
}

function addTexLightBounce(
  tex: ProceduralTexture,
  cx: number,
  cy: number,
  radius: number,
  lr: number,
  lg: number,
  lb: number,
  strength: number
) {
  const minX = Math.max(0, Math.floor(cx - radius));
  const maxX = Math.min(TEX_MASK, Math.ceil(cx + radius));
  const minY = Math.max(0, Math.floor(cy - radius));
  const maxY = Math.min(TEX_MASK, Math.ceil(cy + radius));
  const invR = 1 / Math.max(1, radius);
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const d = Math.hypot(x - cx, y - cy) * invR;
      if (d >= 1) continue;
      const fall = (1 - d) * (1 - d) * strength;
      const idx = y * TEX_SIZE + x;
      tex.r[idx] = Math.min(255, tex.r[idx] + lr * fall);
      tex.g[idx] = Math.min(255, tex.g[idx] + lg * fall);
      tex.b[idx] = Math.min(255, tex.b[idx] + lb * fall);
      tex.emissive[idx] = Math.min(255, Math.max(tex.emissive[idx], (fall * 130) | 0));
    }
  }
}

function buildCryptTextures(): BiomeTextureSet {
  const wallA = createEmptyTexture();
  const wallB = createEmptyTexture();
  const wallC = createEmptyTexture();
  const wallD = createEmptyTexture();
  const floor = createEmptyTexture();
  const ceil = createEmptyTexture();

  // Ashlar limestone base (128x128, 6 irregular courses with smooth FBM patina)
  const paintAshlarBase = (tex: ProceduralTexture, seed: number) => {
    const courseStarts = [0, 22, 42, 66, 86, 108, 128];
    for (let y = 0; y < TEX_SIZE; y++) {
      let row = 0;
      while (row < courseStarts.length - 1 && y >= courseStarts[row + 1]) row++;
      const rowTop = courseStarts[row];
      const rowBot = courseStarts[row + 1];
      const rowY = y - rowTop;
      const rowH = rowBot - rowTop;
      const blockW = row % 2 === 0 ? 42 : 32;
      const xOff = (row * 19) & 127;

      for (let x = 0; x < TEX_SIZE; x++) {
        const sx = (x + xOff) & 127;
        const bx = sx % blockW;
        const blockId = Math.floor(sx / blockW) + row * 11;
        const blockTone = 0.86 + hash2d(blockId, row, seed) * 0.24;
        const fbm = fbmTileNoise(x, y, 8, seed * 17);
        const micro = (hash2d(x, y, seed + 29) - 0.5) * 9;

        const isHJoint = rowY === 0 || rowY === rowH - 1;
        const isVJoint = bx === 0 || bx === blockW - 1;
        let shade = (128 + (fbm - 0.5) * 44) * blockTone + micro;

        if (rowY === 1 || rowY === 2 || bx === 1) shade += 16;
        if (rowY === rowH - 2 || bx === blockW - 2) shade -= 18;
        if (isHJoint || isVJoint) shade = 26 + fbm * 14;

        // Vertical damp soot & moisture stains at ceiling cornice & plinth
        const dripWave = fbmTileNoise(x * 2, 0, 12, seed + 55);
        const dampTop = y < 22 + dripWave * 20 ? 0.72 : 1.0;
        const dampBot = y > 100 - dripWave * 14 ? 0.70 : 1.0;
        shade *= dampTop * dampBot;

        // Hairline stone fractures
        const crackNoise = Math.abs(fbmTileNoise(x, y, 10, seed + 88) - 0.5);
        if (crackNoise < 0.014 && !isHJoint && !isVJoint) {
          shade *= 0.45;
        }

        const mossHint = y > 106 ? Math.max(0, fbm - 0.52) * 35 : 0;
        setTexPx(
          tex,
          x,
          y,
          shade * 1.02 - mossHint * 0.3,
          shade * 0.99 + mossHint * 0.35,
          shade * 0.95 + (1 - dampBot) * 12,
          0,
          y > 108 ? 55 : 0
        );
      }
    }
  };

  paintAshlarBase(wallA, 1);
  paintAshlarBase(wallB, 2);
  paintAshlarBase(wallC, 3);
  paintAshlarBase(wallD, 4);

  // Wall B: Gothic Pointed-Arch Ossuary Skull & Bone Niche with Iron Grating
  for (let y = 20; y < 106; y++) {
    for (let x = 26; x < 102; x++) {
      const dx = Math.abs(x - 64);
      const archLimit = y < 48 ? 38 - Math.pow((48 - y) / 28, 1.35) * 36 : 38;
      if (dx > archLimit) continue;

      const distRim = Math.min(archLimit - dx, 105 - y);
      if (distRim < 4.5) {
        const bevel = 148 - distRim * 11 + (fbmTileNoise(x, y, 8, 67) - 0.5) * 18;
        setTexPx(wallB, x, y, bevel * 1.02, bevel * 0.99, bevel * 0.93, 0, 0);
        continue;
      }

      // Deep tomb alcove interior
      let r = 14;
      let g = 14;
      let b = 18;

      // Crossed femurs behind lower skull rows
      if (y > 54 && y < 100 && x > 32 && x < 96) {
        const ribBar = Math.abs(((y - 54) % 14) - 7);
        if (ribBar < 2.2) {
          r = 68;
          g = 62;
          b = 56;
        }
      }

      // 3x2 Rows of pale sculpted skulls inside niche
      if (y >= 48 && y <= 98 && x >= 32 && x <= 96) {
        const cellX = (x - 32) % 16;
        const cellY = (y - 48) % 18;
        const sx = cellX - 8;
        const sy = cellY - 8;
        const skullD2 = sx * sx * 1.15 + sy * sy * 0.9;
        if (skullD2 < 42) {
          const ao = Math.sqrt(skullD2) / 6.5;
          const cranium = (178 - ao * 76) + (fbmTileNoise(x, y, 16, 77) - 0.5) * 14;
          r = cranium * 1.05;
          g = cranium * 0.98;
          b = cranium * 0.87;
          // Eye sockets & nasal cavity
          if ((sy === -1 || sy === 0) && (Math.abs(sx) === 3 || Math.abs(sx) === 4)) {
            r = 12;
            g = 11;
            b = 15;
          } else if (sy === 2 && Math.abs(sx) <= 1) {
            r = 22;
            g = 19;
            b = 20;
          } else if (sy >= 4 && sy <= 6 && (sx & 1) === 0 && Math.abs(sx) <= 4) {
            r = 36;
            g = 32;
            b = 30;
          }
        }
      }

      // Rusted wrought-iron cage bars across niche
      if (x === 44 || x === 45 || x === 63 || x === 64 || x === 83 || x === 84 || y === 70 || y === 71) {
        const rust = (fbmTileNoise(x, y, 16, 99) - 0.5) * 18;
        r = 52 + rust;
        g = 42 + rust * 0.6;
        b = 40 + rust * 0.4;
      }

      setTexPx(wallB, x, y, r, g, b, 0, 0);
    }
  }

  // Wall C: Wrought-Iron Wall Torch Sconce with Soot Plume & Warm Light Bounce
  for (let y = 10; y < 86; y++) {
    for (let x = 44; x < 84; x++) {
      const dx = Math.abs(x - 64);
      if (y < 48 && dx < 10 + (48 - y) * 0.28) {
        const idx = y * TEX_SIZE + x;
        const plume = fbmTileNoise(x, y, 12, 111);
        const soot = 0.36 + (dx / 18) * 0.52 + plume * 0.14;
        wallC.r[idx] = Math.min(255, (wallC.r[idx] * soot) | 0);
        wallC.g[idx] = Math.min(255, (wallC.g[idx] * soot) | 0);
        wallC.b[idx] = Math.min(255, (wallC.b[idx] * soot) | 0);
      }
    }
  }
  addTexLightBounce(wallC, 64, 46, 44, 110, 56, 18, 0.72);
  // Iron bracket & sconce basket
  for (let y = 52; y < 90; y++) {
    for (let x = 52; x <= 76; x++) {
      const dx = Math.abs(x - 64);
      const isBowl = y >= 52 && y <= 63 && dx <= 9 - Math.floor((y - 52) * 0.45);
      const isStem = y > 63 && y <= 84 && dx <= 2;
      const isBackplate = y >= 72 && y <= 88 && dx <= 6;
      if (isBowl || isStem || isBackplate) {
        const hi = x <= 62 ? 22 : 0;
        setTexPx(wallC, x, y, 36 + hi, 33 + hi, 35 + hi, 0, 60);
      }
    }
  }
  // Glowing layered flame core
  for (let y = 29; y <= 52; y++) {
    for (let x = 54; x <= 74; x++) {
      const taper = 1 - Math.max(0, (52 - y) / 24) * 0.55;
      const dx = (x - (64 + Math.sin(y * 0.32) * 1.4)) / (7.2 * taper);
      const dy = (y - 45) / 13.5;
      const d = dx * dx + dy * dy;
      if (d < 1.0 && y <= 52) {
        if (d < 0.28) setTexPx(wallC, x, y, 255, 250, 214, 255, 0);
        else if (d < 0.62) setTexPx(wallC, x, y, 254, 188, 72, 235, 0);
        else setTexPx(wallC, x, y, 218, 92, 32, 185, 0);
      }
    }
  }

  // Wall D: Fluted Pilasters, Recessed Rune Stele & Hanging Iron Chains
  for (let y = 0; y < TEX_SIZE; y++) {
    for (let x = 0; x < TEX_SIZE; x++) {
      const isPilaster = x < 16 || x >= 112;
      const isFlute = isPilaster && (x === 5 || x === 10 || x === 117 || x === 122);
      const isPanel = x >= 28 && x <= 99 && y >= 22 && y <= 104;
      const isChain =
        (Math.abs(x - 22) <= 2 || Math.abs(x - 105) <= 2) && y > 16 && y < 114 && ((y >> 2) & 1) === 0;
      if (isPilaster) {
        const n = (fbmTileNoise(x, y, 10, 404) - 0.5) * 18;
        const m = isFlute ? 62 : 122;
        setTexPx(wallD, x, y, m + n, m * 0.97 + n, m * 0.94 + n, 0, 0);
      } else if (isChain) {
        const link = ((y >> 1) & 1) === 0 ? 74 : 38;
        setTexPx(wallD, x, y, link, link - 4, link - 2, 0, 50);
      } else if (isPanel) {
        const border = x <= 31 || x >= 96 || y <= 25 || y >= 101;
        const md = Math.abs(x - 64) + Math.abs(y - 63);
        const isCarving =
          (md >= 16 && md <= 19) ||
          (Math.abs(x - 64) <= 2 && Math.abs(y - 63) <= 24) ||
          (Math.abs(y - 63) <= 2 && Math.abs(x - 64) <= 18);
        if (border) {
          setTexPx(wallD, x, y, 142, 134, 122, 0, 0);
        } else if (isCarving) {
          setTexPx(wallD, x, y, 42, 40, 42, 0, 0);
        } else {
          const idx = y * TEX_SIZE + x;
          setTexPx(wallD, x, y, wallD.r[idx] * 0.72, wallD.g[idx] * 0.72, wallD.b[idx] * 0.75, 0, 0);
        }
      }
    }
  }

  // Crypt Floor: 64x64 offset limestone flagstones, cracks, bone shards & damp puddles
  for (let y = 0; y < TEX_SIZE; y++) {
    for (let x = 0; x < TEX_SIZE; x++) {
      const sy = y & 63;
      const sx = (x + ((y >> 6) & 1) * 32) & 63;
      const tileId = ((x + ((y >> 6) & 1) * 32) >> 6) + (y >> 6) * 5;
      const isGrout = sx <= 1 || sy <= 1 || sx === 63 || sy === 63;
      const fbm = fbmTileNoise(x, y, 8, 33);
      let shade = (78 + hash2d(tileId, 1, 19) * 26) + (fbm - 0.5) * 26;
      if (sx === 2 || sy === 2) shade += 14;
      if (sx === 62 || sy === 62) shade -= 16;
      if (isGrout) shade = 18 + fbm * 10;

      // Wet reflective puddle
      const pField = fbmTileNoise(x, y, 4, 91) + (Math.sin(x * 0.08) * Math.cos(y * 0.08)) * 0.12;
      const isPuddle = !isGrout && pField > 0.63;
      let spec = 20;
      if (isPuddle) {
        shade *= 0.66;
        spec = 205;
      }

      if (!isGrout && hash2d(x, y, 404) > 0.996) shade = 172;
      setTexPx(floor, x, y, shade * 0.96, shade * 0.98, shade * 1.05 + (isPuddle ? 16 : 0), 0, spec);
    }
  }

  // Crypt Ceiling: Heavy diagonal ribbed Gothic vaulting with soot centers
  for (let y = 0; y < TEX_SIZE; y++) {
    for (let x = 0; x < TEX_SIZE; x++) {
      const fbm = fbmTileNoise(x, y, 8, 55);
      const borderRib = x < 10 || x > 117 || y < 10 || y > 117;
      const diagRib = Math.abs(Math.abs(x - 64) - Math.abs(y - 64)) < 5;
      const crossRib = Math.abs(x - 64) < 5 || Math.abs(y - 64) < 5;
      const isBoss = Math.hypot(x - 64, y - 64) < 10;
      let shade = 44 + (fbm - 0.5) * 20;
      if (borderRib || diagRib || crossRib) shade = 88 + (fbm - 0.5) * 22;
      if (isBoss) shade = 112 + (fbm - 0.5) * 16;
      setTexPx(ceil, x, y, shade * 0.95, shade * 0.96, shade * 1.03, 0, 0);
    }
  }

  return { wallA, wallB, wallC, wallD, floor, ceil };
}

function buildForestTextures(): BiomeTextureSet {
  const wallA = createEmptyTexture();
  const wallB = createEmptyTexture();
  const wallC = createEmptyTexture();
  const wallD = createEmptyTexture();
  const floor = createEmptyTexture();
  const ceil = createEmptyTexture();

  const paintBark = (tex: ProceduralTexture, seed: number) => {
    for (let y = 0; y < TEX_SIZE; y++) {
      for (let x = 0; x < TEX_SIZE; x++) {
        const trunkWave = Math.sin((x / TEX_SIZE) * Math.PI * 6 + seed);
        const isGap = trunkWave < -0.66;
        const barkGrain = fbmTileNoise(x * 2, y * 0.5, 12, seed * 19);
        const ridge = Math.sin(x * 0.42 + (barkGrain - 0.5) * 5.2);

        let r = 42 + ridge * 16 + (barkGrain - 0.5) * 24;
        let g = 60 + ridge * 20 + (barkGrain - 0.5) * 28;
        let b = 46 + ridge * 14 + (barkGrain - 0.5) * 20;

        if (isGap) {
          r = 9 + barkGrain * 8;
          g = 19 + barkGrain * 10;
          b = 14 + barkGrain * 8;
        }

        // Mossy root flare at base
        const mossH = 110 - Math.sin(x * 0.16 + seed) * 8 - barkGrain * 10;
        if (y > mossH && !isGap) {
          r = 22 + barkGrain * 14;
          g = 68 + ridge * 16 + barkGrain * 22;
          b = 42 + barkGrain * 14;
        }

        // Overhanging dark thorn boughs at crown
        const canopyY = 14 + Math.sin(x * 0.14 + seed * 2) * 5 + barkGrain * 8;
        if (y < canopyY) {
          r = 8;
          g = 22 + (y > canopyY - 4 ? 18 : 0);
          b = 14 + (y > canopyY - 4 ? 10 : 0);
        }

        setTexPx(tex, x, y, r, g, b, 0, y > 116 ? 40 : 0);
      }
    }
  };

  paintBark(wallA, 1.1);
  paintBark(wallB, 2.7);
  paintBark(wallC, 4.3);
  paintBark(wallD, 5.9);

  // Wall B: Carved Spirit-Bark Hollow with Glowing Pale Jade Sap Veins & Bone Fetish
  for (let y = 26; y < 108; y++) {
    for (let x = 42; x < 86; x++) {
      const dx = (x - 64) / 14;
      const dy = (y - 68) / 28;
      const hol = dx * dx + dy * dy;
      if (hol < 1.0) {
        setTexPx(wallB, x, y, 8, 16, 12, 0, 0);
      }
      // Carved pale bone talisman hanging inside dark hollow
      const td = Math.hypot((x - 64) * 1.2, y - 58);
      if (td < 7 && hol < 0.72) {
        const shade = 165 - td * 8;
        setTexPx(wallB, x, y, shade, shade * 0.96, shade * 0.88, 25, 0);
      }
    }
  }
  for (let y = 18; y < 120; y++) {
    const vx = 64 + Math.sin(y * 0.14) * 18;
    for (let dx = -2; dx <= 2; dx++) {
      const x = Math.round(vx + dx);
      if (x >= 0 && x < TEX_SIZE && Math.abs(dx) <= 1) {
        setTexPx(wallB, x, y, 86, 210, 174, 85, 0);
      }
    }
  }

  // Wall C: Bioluminescent Ghost-Mushroom Clusters & Spore Glow Spill
  addTexLightBounce(wallC, 64, 78, 42, 32, 130, 96, 0.75);
  const caps: Array<[number, number, number, number]> = [
    [52, 74, 15, 7],
    [76, 84, 17, 8],
    [60, 94, 12, 6],
    [34, 86, 11, 5],
  ];
  for (const [cx, cy, rx, ry] of caps) {
    for (let y = cy - ry; y <= cy + ry + 6; y++) {
      for (let x = cx - rx; x <= cx + rx; x++) {
        if (x < 0 || x >= TEX_SIZE || y < 0 || y >= TEX_SIZE) continue;
        const d = ((x - cx) * (x - cx)) / (rx * rx) + ((y - cy) * (y - cy)) / (ry * ry);
        if (d < 1.0) {
          const rim = d > 0.62;
          setTexPx(
            wallC,
            x,
            y,
            rim ? 72 : 138,
            rim ? 176 : 244,
            rim ? 142 : 210,
            rim ? 140 : 225,
            0
          );
        } else if (y > cy && y <= cy + 6 && Math.abs(x - cx) <= 2) {
          setTexPx(wallC, x, y, 78, 122, 102, 70, 0);
        }
      }
    }
  }

  // Wall D: Interlocking Briar & Thorn Vine Lattice over Ancient Bark
  for (let y = 16; y < 122; y++) {
    for (let x = 0; x < TEX_SIZE; x++) {
      const vineA = Math.abs((y % 32) - (16 + Math.sin(x * 0.11) * 11));
      const vineB = Math.abs(((y + 16) % 32) - (16 - Math.cos(x * 0.09) * 11));
      if (vineA < 2.2 || vineB < 2.2) {
        setTexPx(wallD, x, y, 24, 52, 32, 0, 0);
      }
    }
  }

  // Forest Floor: mossy forest loam, gnarled roots & wet marsh puddles
  for (let y = 0; y < TEX_SIZE; y++) {
    for (let x = 0; x < TEX_SIZE; x++) {
      const fbm = fbmTileNoise(x, y, 8, 201);
      const moss = Math.sin(x * 0.09 + y * 0.07) * Math.cos(x * 0.06 - y * 0.1);
      const isRoot = Math.abs(Math.sin(x * 0.07 + Math.sin(y * 0.06) * 2.5)) < 0.065;
      let r = 20 + fbm * 18;
      let g = 42 + fbm * 28 + (moss > 0.15 ? 24 : 0);
      let b = 26 + fbm * 16;
      if (isRoot) {
        r = 48 + fbm * 12;
        g = 36 + fbm * 10;
        b = 26 + fbm * 8;
      }
      setTexPx(floor, x, y, r, g, b, 0, !isRoot && moss < -0.34 ? 145 : 0);
    }
  }

  // Forest Ceiling: interlocking canopy boughs with twilight gaps
  for (let y = 0; y < TEX_SIZE; y++) {
    for (let x = 0; x < TEX_SIZE; x++) {
      const fbm = fbmTileNoise(x, y, 8, 209);
      const canopy = Math.sin(x * 0.11) * Math.sin(y * 0.11) + (fbm - 0.5) * 0.9;
      if (canopy > 0.62) {
        setTexPx(ceil, x, y, 42, 82, 72, 42, 0);
      } else {
        setTexPx(ceil, x, y, 9 + fbm * 8, 20 + fbm * 14, 15 + fbm * 10, 0, 0);
      }
    }
  }

  return { wallA, wallB, wallC, wallD, floor, ceil };
}

function buildCemeteryTextures(): BiomeTextureSet {
  const wallA = createEmptyTexture();
  const wallB = createEmptyTexture();
  const wallC = createEmptyTexture();
  const wallD = createEmptyTexture();
  const floor = createEmptyTexture();
  const ceil = createEmptyTexture();

  const paintStoneWall = (tex: ProceduralTexture, seed: number) => {
    for (let y = 0; y < TEX_SIZE; y++) {
      const isCoping = y < 14;
      const row = (y - 14) >> 5;
      const rowY = (y - 14) & 31;
      const xOff = (row & 1) * 32;
      for (let x = 0; x < TEX_SIZE; x++) {
        const isPost = x < 12 || x >= 116;
        const bx = (x + xOff) & 63;
        const fbm = fbmTileNoise(x, y, 8, seed * 31);
        let shade = 112 + (fbm - 0.5) * 36;
        if (isCoping) {
          shade = 166 - y * 3.2 + (fbm - 0.5) * 18;
        } else if (isPost) {
          shade = 96 + (fbm - 0.5) * 26;
          if (x === 11 || x === 116) shade = 38;
        } else {
          if (rowY <= 1 || bx <= 1) shade = 28 + fbm * 10;
          else if (rowY === 2 || bx === 2) shade += 16;
          else if (rowY === 30 || bx === 62) shade -= 18;
        }
        // Verdigris lichen blotches & rainwater streaks
        const lichen = fbm > 0.68 ? 16 : 0;
        if (y > 98) shade *= 0.78;
        setTexPx(
          tex,
          x,
          y,
          shade * 0.88 - lichen * 0.4,
          shade * 0.96 + lichen * 0.6,
          shade * 1.12 + lichen * 0.2,
          0,
          y > 102 ? 105 : 15
        );
      }
    }
  };

  paintStoneWall(wallA, 1);
  paintStoneWall(wallB, 2);
  paintStoneWall(wallC, 3);
  paintStoneWall(wallD, 4);

  // Wall B: Carved Marble Winged-Skull Mausoleum Crest
  for (let y = 32; y < 104; y++) {
    for (let x = 26; x < 102; x++) {
      const border = x <= 29 || x >= 98 || y <= 35 || y >= 100;
      if (border) {
        setTexPx(wallB, x, y, 146, 154, 172, 0, 20);
        continue;
      }
      setTexPx(wallB, x, y, 42, 48, 58, 0, 0);
      const sdx = x - 64;
      const sdy = y - 62;
      const sd = Math.hypot(sdx * 1.05, sdy);
      const isWing =
        Math.abs(sdx) >= 10 &&
        Math.abs(sdx) <= 30 &&
        Math.abs(sdy + Math.abs(sdx) * 0.16) < 9 - Math.abs(sdx) * 0.14;
      if (sd < 12) {
        const bone = 188 - sd * 5;
        setTexPx(wallB, x, y, bone * 0.96, bone, bone * 1.06, 0, 0);
        if ((sdy === -2 || sdy === -1) && (Math.abs(sdx) === 4 || Math.abs(sdx) === 5)) {
          setTexPx(wallB, x, y, 16, 18, 24, 0, 0);
        }
      } else if (isWing && ((y + Math.abs(sdx)) & 3) !== 0) {
        setTexPx(wallB, x, y, 134, 142, 158, 0, 0);
      } else if (y === 82 || y === 88 || y === 94) {
        if (Math.abs(sdx) < 24 && (x & 3) !== 0) {
          setTexPx(wallB, x, y, 118, 126, 142, 0, 0);
        }
      }
    }
  }

  // Wall C: Gatehouse Iron Storm-Lantern hung on Bracket with Golden Moonlight Spill
  addTexLightBounce(wallC, 64, 58, 42, 115, 92, 46, 0.72);
  for (let y = 26; y < 84; y++) {
    for (let x = 48; x < 80; x++) {
      const dx = Math.abs(x - 64);
      const isBracket = y >= 26 && y <= 31 && dx <= 10;
      const isCap = y >= 32 && y <= 40 && dx <= 4 + (y - 32);
      const isBase = y >= 72 && y <= 80 && dx <= 10;
      const isGlass = y > 40 && y < 72 && dx <= 9;
      if (isBracket || isCap || isBase) {
        setTexPx(wallC, x, y, 28, 32, 40, 0, 70);
      } else if (isGlass) {
        if (dx >= 7 || dx === 0) {
          setTexPx(wallC, x, y, 22, 26, 34, 0, 60);
        } else {
          const glow = 1 - Math.hypot(dx, (y - 56) * 0.5) / 14;
          setTexPx(
            wallC,
            x,
            y,
            255,
            218 + glow * 32,
            135 + glow * 85,
            Math.max(170, (glow * 255) | 0),
            0
          );
        }
      }
    }
  }

  // Wall D: Recessed Columbarium Bronze Plaque Plates with Oxidized Verdigris
  for (let y = 28; y < 104; y++) {
    for (let x = 22; x < 106; x++) {
      const px = (x - 22) % 42;
      const py = (y - 28) % 38;
      if (px >= 3 && px <= 37 && py >= 3 && py <= 33) {
        const isRim = px <= 5 || px >= 35 || py <= 5 || py >= 31;
        const n = (fbmTileNoise(x, y, 16, 420) - 0.5) * 20;
        if (isRim) {
          setTexPx(wallD, x, y, 86 + n, 118 + n, 108 + n, 0, 50);
        } else {
          setTexPx(wallD, x, y, 52 + n, 76 + n, 70 + n, 0, 30);
        }
      }
    }
  }

  // Cemetery Floor: Wet moonlit churchyard cobblestones & large rain puddles
  for (let y = 0; y < TEX_SIZE; y++) {
    for (let x = 0; x < TEX_SIZE; x++) {
      const cx = (x + ((y >> 4) & 1) * 12) % 24;
      const cy = y % 16;
      const isGap = cx <= 1 || cy <= 1;
      const fbm = fbmTileNoise(x, y, 8, 311);
      let shade = isGap ? 18 : 74 + hash2d(x >> 4, y >> 4, 312) * 28 + (fbm - 0.5) * 24;
      const puddleField = fbmTileNoise(x, y, 4, 319) + Math.sin(x * 0.08) * Math.cos(y * 0.07) * 0.14;
      const puddle = puddleField > 0.59;
      if (puddle && !isGap) shade *= 0.85;
      setTexPx(
        floor,
        x,
        y,
        shade * 0.84,
        shade * 0.92,
        shade * 1.12 + (puddle ? 20 : 0),
        0,
        puddle ? 225 : 45
      );
    }
  }

  return { wallA, wallB, wallC, wallD, floor, ceil };
}

function buildFleshTextures(): BiomeTextureSet {
  const wallA = createEmptyTexture();
  const wallB = createEmptyTexture();
  const wallC = createEmptyTexture();
  const wallD = createEmptyTexture();
  const floor = createEmptyTexture();
  const ceil = createEmptyTexture();

  const paintFlesh = (tex: ProceduralTexture, seed: number) => {
    for (let y = 0; y < TEX_SIZE; y++) {
      for (let x = 0; x < TEX_SIZE; x++) {
        const fbm = fbmTileNoise(x, y, 8, seed * 41);
        const fiber = Math.sin(x * 0.22 + (fbm - 0.5) * 5.2 + Math.sin(y * 0.09 + seed) * 2.2);
        const rib = Math.sin(x * 0.098 + seed);
        const vein = Math.abs(Math.sin(x * 0.16 + y * 0.12 + fbm * 3.1 + seed)) < 0.06;

        let r = 128 + fiber * 28 + (fbm - 0.5) * 32;
        let g = 38 + fiber * 11 + (fbm - 0.5) * 14;
        let b = 46 + fiber * 13 + (fbm - 0.5) * 16;

        if (Math.abs(rib) > 0.88) {
          r += 46;
          g += 38;
          b += 34;
        }
        if (vein) {
          r *= 0.45;
          g *= 0.34;
          b *= 0.44;
        }
        const wet = fiber > 0.68 ? 165 : 55;
        setTexPx(tex, x, y, r, g, b, 0, wet);
      }
    }
  };

  paintFlesh(wallA, 1);
  paintFlesh(wallB, 2);
  paintFlesh(wallC, 3);
  paintFlesh(wallD, 4);

  // Wall B: Curved Pale Chitin Ribcage Frame bracketing the Watcher niche
  for (let y = 20; y < 112; y++) {
    for (let x = 14; x < 114; x++) {
      const dx = Math.abs(x - 64);
      const dy = y - 64;
      const archDist = Math.abs(Math.hypot(dx * 0.78, dy * 0.92) - 36);
      if (archDist < 5.5 && Math.abs(dx) > 16) {
        const bone = 192 - archDist * 14;
        setTexPx(wallB, x, y, bone, bone * 0.88, bone * 0.82, 0, 80);
      }
    }
  }

  // Wall C: Bioluminescent Amber-Crimson Ichor Pustule Cluster
  addTexLightBounce(wallC, 64, 62, 46, 130, 62, 42, 0.78);
  const sacs: Array<[number, number, number]> = [
    [64, 62, 16],
    [45, 76, 10],
    [82, 72, 11],
    [54, 44, 9],
  ];
  for (const [cx, cy, rad] of sacs) {
    for (let y = cy - rad; y <= cy + rad; y++) {
      for (let x = cx - rad; x <= cx + rad; x++) {
        if (x < 0 || x >= TEX_SIZE || y < 0 || y >= TEX_SIZE) continue;
        const d = Math.hypot(x - cx, y - cy) / rad;
        if (d < 1.0) {
          const rim = d > 0.72;
          setTexPx(
            wallC,
            x,
            y,
            rim ? 168 : 252,
            rim ? 46 : 162 - d * 55,
            rim ? 42 : 76 - d * 24,
            rim ? 95 : Math.round((1 - d) * 245),
            190
          );
        }
      }
    }
  }

  // Wall D: Calcified Central Vertebrae Spine Column & Tendon Webs
  for (let y = 4; y < 124; y++) {
    const vertMod = (y % 18) - 9;
    const width = 12 - Math.abs(vertMod) * 0.45 + (Math.abs(vertMod) < 3 ? 8 : 0);
    for (let x = Math.round(64 - width); x <= Math.round(64 + width); x++) {
      const dx = Math.abs(x - 64) / width;
      const bone = 182 - dx * 52 - Math.abs(vertMod) * 3;
      setTexPx(wallD, x, y, bone, bone * 0.88, bone * 0.80, 0, 95);
    }
  }

  // Flesh Floor: wet visceral sinew & cartilage veins
  for (let y = 0; y < TEX_SIZE; y++) {
    for (let x = 0; x < TEX_SIZE; x++) {
      const fbm = fbmTileNoise(x, y, 8, 419);
      const wave = Math.sin(x * 0.12 + Math.cos(y * 0.12) * 2.2 + fbm * 2.4);
      const r = 78 + wave * 24 + (fbm - 0.5) * 20;
      const g = 21 + wave * 8 + (fbm - 0.5) * 8;
      const b = 27 + wave * 9 + (fbm - 0.5) * 9;
      setTexPx(floor, x, y, r, g, b, 0, wave > 0.32 ? 205 : 65);
    }
  }

  // Flesh Ceiling: ribbed thoracic vault
  for (let y = 0; y < TEX_SIZE; y++) {
    for (let x = 0; x < TEX_SIZE; x++) {
      const fbm = fbmTileNoise(x, y, 8, 421);
      const rib = Math.sin(x * 0.15 + (fbm - 0.5) * 1.4);
      const r = 64 + rib * 24 + (fbm - 0.5) * 14;
      const g = 20 + rib * 10;
      const b = 26 + rib * 10;
      setTexPx(ceil, x, y, r, g, b, 0, 50);
    }
  }

  return { wallA, wallB, wallC, wallD, floor, ceil };
}

function buildSanctumTextures(theme: FpsBiomeTheme): BiomeTextureSet {
  const wallA = createEmptyTexture();
  const wallB = createEmptyTexture();
  const wallC = createEmptyTexture();
  const wallD = createEmptyTexture();
  const floor = createEmptyTexture();
  const ceil = createEmptyTexture();

  const [tr, tg, tb] = parseHexRgb(theme.trimHex);
  const [wr, wg, wb] = theme.wallRgb;
  const [fr, fg, fb] = parseCsvRgb(theme.flameRgb, [tr, tg, tb]);

  const paintSanctumWall = (tex: ProceduralTexture, seed: number, variant: 'A' | 'B' | 'C' | 'D') => {
    for (let y = 0; y < TEX_SIZE; y++) {
      for (let x = 0; x < TEX_SIZE; x++) {
        const isPilaster = x < 16 || x >= 112;
        const isFlute = isPilaster && (x === 5 || x === 11 || x === 116 || x === 122);
        const isFrieze = (y >= 13 && y <= 19) || (y >= 108 && y <= 114);
        const isSeam = y === 0 || y === 127 || y === 44 || y === 86;
        const fbm = fbmTileNoise(x, y, 8, seed * 53);
        const grit = (fbm - 0.5) * 20;

        let mult = 0.76;
        if (isPilaster) mult = isFlute ? 0.56 : 0.96;
        if (isSeam && !isPilaster) mult = 0.34;

        let r = wr * mult + grit;
        let g = wg * mult + grit;
        let b = wb * mult + grit;
        let emissive = 0;

        if (isFrieze) {
          const zig = (((x >> 1) + (y >> 1)) & 3) === 0 ? 1.1 : 0.74;
          r = tr * zig;
          g = tg * zig;
          b = tb * zig;
          emissive = 48;
        }

        if (variant === 'B' && x >= 30 && x <= 97 && y >= 28 && y <= 98) {
          if (x <= 32 || x >= 95 || y <= 30 || y >= 96) {
            r = tr * 0.88;
            g = tg * 0.88;
            b = tb * 0.88;
          } else {
            r *= 0.38;
            g *= 0.38;
            b *= 0.38;
            const md = Math.abs(x - 64) + Math.abs(y - 63);
            if (md === 20 || md === 19 || md === 10 || md <= 4) {
              r = tr;
              g = tg;
              b = tb;
              emissive = 215;
            }
          }
        } else if (variant === 'D' && !isFrieze && x >= 36 && x <= 91 && y >= 20 && y <= 106) {
          // Woven sacred tapestry banner with metallic border
          if (x <= 39 || x >= 88) {
            r = tr * 0.85;
            g = tg * 0.85;
            b = tb * 0.85;
          } else {
            const weave = (((x + y) & 3) === 0 || ((x - y) & 3) === 0) ? 1.0 : 0.65;
            r = tr * 0.42 * weave;
            g = tg * 0.36 * weave;
            b = tb * 0.42 * weave;
            if (Math.abs(Math.abs(x - 64) - ((y - 20) % 24) * 0.6) < 2.2) {
              r = tr * 0.92;
              g = tg * 0.92;
              b = tb * 0.92;
              emissive = 55;
            }
          }
        }

        setTexPx(tex, x, y, r, g, b, emissive, y > 116 ? 45 : 0);
      }
    }
  };

  paintSanctumWall(wallA, 1, 'A');
  paintSanctumWall(wallB, 2, 'B');
  paintSanctumWall(wallC, 3, 'C');
  paintSanctumWall(wallD, 4, 'D');

  // Wall C: Eternal Sanctum Censer Sconce casting boss chromatic light
  addTexLightBounce(wallC, 64, 54, 48, fr * 0.55, fg * 0.55, fb * 0.55, 0.82);
  for (let y = 52; y < 94; y++) {
    for (let x = 50; x <= 78; x++) {
      const dx = Math.abs(x - 64);
      const isBowl = y >= 54 && y <= 65 && dx <= 11 - Math.floor((y - 54) * 0.4);
      const isStem = y > 65 && y <= 90 && dx <= 3;
      if (isBowl || isStem) {
        setTexPx(wallC, x, y, tr * 0.65, tg * 0.65, tb * 0.65, 25, 90);
      }
    }
  }
  for (let y = 30; y <= 55; y++) {
    for (let x = 54; x <= 74; x++) {
      const dx = (x - 64) / 7;
      const dy = (y - 46) / 14;
      const d = dx * dx + dy * dy;
      if (d < 1.0 && y <= 55) {
        setTexPx(
          wallC,
          x,
          y,
          d < 0.35 ? 255 : fr,
          d < 0.35 ? 250 : fg,
          d < 0.35 ? 235 : fb,
          d < 0.35 ? 255 : 220,
          0
        );
      }
    }
  }

  // Sanctum Floor: inlaid marble/basalt nave mosaic
  for (let y = 0; y < TEX_SIZE; y++) {
    for (let x = 0; x < TEX_SIZE; x++) {
      const border = x < 8 || x >= 120 || y < 8 || y >= 120;
      const trim = x === 9 || x === 118 || y === 9 || y === 118;
      const checker = ((x >> 5) + (y >> 5)) & 1;
      const fbm = fbmTileNoise(x, y, 6, 509);
      const vein = Math.abs(fbm - 0.5) < 0.03 ? 28 : 0;
      if (trim) {
        setTexPx(floor, x, y, tr * 0.72, tg * 0.72, tb * 0.72, 42, 135);
      } else {
        const m = border ? 0.24 : checker ? 0.33 : 0.44;
        const grit = (fbm - 0.5) * 18;
        setTexPx(floor, x, y, wr * m + grit + vein, wg * m + grit + vein, wb * m + grit + vein, 0, 120);
      }
    }
  }

  // Sanctum Ceiling: coffered cathedral vaulting with chromatic corner bosses
  for (let y = 0; y < TEX_SIZE; y++) {
    for (let x = 0; x < TEX_SIZE; x++) {
      const rib = x < 10 || x >= 118 || y < 10 || y >= 118 || Math.abs(x - 64) < 4 || Math.abs(y - 64) < 4;
      const boss = Math.hypot(x - 64, y - 64) < 9;
      if (boss) {
        setTexPx(ceil, x, y, tr * 0.75, tg * 0.75, tb * 0.75, 45, 0);
      } else {
        const fbm = fbmTileNoise(x, y, 8, 511);
        const m = rib ? 0.42 : 0.21;
        setTexPx(ceil, x, y, wr * m + (fbm - 0.5) * 12, wg * m + (fbm - 0.5) * 12, wb * m + (fbm - 0.5) * 12, 0, 0);
      }
    }
  }

  return { wallA, wallB, wallC, wallD, floor, ceil };
}

function buildMegastructureTextures(style: MegaStyle = 'SUMP'): BiomeTextureSet {
  const wallA = createEmptyTexture();
  const wallB = createEmptyTexture();
  const wallC = createEmptyTexture();
  const wallD = createEmptyTexture();
  const floor = createEmptyTexture();
  const ceil = createEmptyTexture();
  const soffit = createEmptyTexture();

  const valNoise = (x: number, y: number, scale: number, seed: number) => {
    const gx = Math.floor(x / scale);
    const gy = Math.floor(y / scale);
    const fx = (x / scale) - gx;
    const fy = (y / scale) - gy;
    const n00 = hash2d(gx, gy, seed);
    const n10 = hash2d(gx + 1, gy, seed);
    const n01 = hash2d(gx, gy + 1, seed);
    const n11 = hash2d(gx + 1, gy + 1, seed);
    const nx0 = n00 + (n10 - n00) * fx;
    const nx1 = n01 + (n11 - n01) * fx;
    return nx0 + (nx1 - nx0) * fy;
  };

  const styleSeed = style === 'SUMP' ? 0 : style === 'TRENCH' ? 101 : style === 'GALLERY' ? 211 : 307;

  for (let y = 0; y < TEX_SIZE; y++) {
    const plankBand = Math.floor(y / 16);
    const plankEdge = (y % 16) === 0 || (y % 16) === 15;
    const plankTone = (hash2d(plankBand, 3, 401 + styleSeed) - 0.5) * 14;

    for (let x = 0; x < TEX_SIZE; x++) {
      const fine = (hash2d(x, y, 409 + styleSeed) - 0.5) * 11;
      const coarse = (valNoise(x, y, 12, 419 + styleSeed) - 0.5) * 20;
      const damp = valNoise(x, y, 24, 431 + styleSeed);
      const grain = (valNoise(x * 0.5, y * 2.2, 6, 443 + styleSeed) - 0.5) * 9;

      // --- WALL A: Distinct concrete/steel primary wall per stratum ---
      {
        let v = 90 + plankTone + coarse + grain + fine * 0.65;
        let em = 0;
        let rMul = 0.94;
        let gMul = 0.98;
        let bMul = 1.04;

        if (style === 'SUMP') {
          if (plankEdge) v -= 16;
          if (x === 0 || x === 64 || x === 127) v -= 14;
          if (y > 100) v -= ((y - 100) / 28) * 26 * (0.6 + damp * 0.6);
        } else if (style === 'TRENCH') {
          const rib = x % 16;
          v = 84 + (rib < 2 ? -22 : rib < 5 ? 12 : rib < 12 ? 0 : -12) + coarse * 0.75 + fine * 0.6;
          if ((y >= 56 && y <= 66) || y <= 3 || y >= 124) v = 54 + fine * 0.4;
          rMul = 0.91; gMul = 0.96; bMul = 1.05;
        } else if (style === 'GALLERY') {
          // Clean precast concrete architectural panels (64x64) with crisp calibration hairlines
          const px64 = x & 63;
          const py64 = y & 63;
          const panelTone = (hash2d(x >> 6, y >> 6, 613) - 0.5) * 8;
          v = 98 + panelTone + coarse * 0.42 + fine * 0.42;
          if (px64 === 0 || py64 === 0) v -= 24;
          else if (px64 === 1 || py64 === 1) v += 10;
          if (y === 32 && (x % 8) < 4) v += 14;
          rMul = 0.95; gMul = 0.98; bMul = 1.03;
        } else {
          // ABYSS: oxidized heavy steel ballast plates with pitting & vertical cable scars
          const px64 = x & 63;
          const py64 = y & 63;
          v = 68 + coarse * 0.8 + fine * 0.7;
          if (px64 === 0 || py64 === 0) v -= 26;
          if (damp > 0.68) {
            rMul = 1.05; gMul = 0.86; bMul = 0.80; // Subtle oxidized iron patina
          } else {
            rMul = 0.88; gMul = 0.94; bMul = 1.04;
          }
        }

        let r = v * rMul;
        let g = v * gMul;
        let b = v * bMul;

        // 2x2 formwork tie-rod recesses & rust streaks (SUMP & GALLERY)
        if (style === 'SUMP' || style === 'GALLERY') {
          const tx = ((x + 32) & 63) - 32;
          const ty = ((y + 32) & 63) - 32;
          const d2 = tx * tx + ty * ty;
          if (d2 <= 10) {
            const rim = d2 >= 6 ? 1.15 : 0.34;
            r *= rim; g *= rim; b *= rim;
          } else if (style === 'SUMP' && Math.abs(tx) <= 2 && ty > 3 && ty < 22) {
            const drip = (1 - (ty - 3) / 19) * (1 - Math.abs(tx) / 3) * 0.28;
            r *= 1 - drip * 0.55; g *= 1 - drip * 0.85; b *= 1 - drip;
          }
        }
        setTexPx(wallA, x, y, r, g, b, em, damp > 0.62 ? 22 : 0);
      }

      // --- WALL B: Fluted brutalist concrete / heavy cross-braced girder ---
      {
        const ribPhase = x % 16;
        const ribShade = ribPhase < 2 ? -24 : ribPhase < 5 ? 10 : ribPhase < 12 ? 2 : -14;
        let v = (style === 'GALLERY' ? 94 : 84) + ribShade + coarse * 0.75 + fine * 0.55;
        const isTieBand = (y >= 58 && y <= 68) || y <= 3 || y >= 124;
        if (isTieBand) {
          v = 58 + fine * 0.5;
          if (y === 58 || y === 68) v -= 18;
        }
        const streak = valNoise(x, y * 0.25, 8, 457 + styleSeed);
        if (streak > 0.64) v -= (streak - 0.64) * 52;
        setTexPx(wallB, x, y, v * 0.92, v * 0.97, v * 1.04, 0, 0);
      }

      // --- WALL C: Recessed steel ventilation louver bank + faint crimson status slit ---
      {
        const inHousing = x >= 14 && x <= 113 && y >= 16 && y <= 111;
        const onFrame = inHousing && (x <= 18 || x >= 109 || y <= 20 || y >= 107);
        let r = 80 + coarse * 0.65 + fine * 0.55;
        let g = r * 1.03;
        let b = r * 1.09;
        let em = 0;

        if (onFrame) {
          r = 44 + fine * 0.4; g = 49 + fine * 0.4; b = 56 + fine * 0.4;
        } else if (inHousing) {
          const slat = y % 9;
          const v = slat < 3 ? 20 : slat < 6 ? 44 : 30;
          r = v + fine * 0.3; g = v + 3 + fine * 0.3; b = v + 7 + fine * 0.3;
          if (x >= 62 && x <= 65) { r = 40; g = 44; b = 50; }
        }
        if (y >= 8 && y <= 10 && x >= 56 && x <= 71) {
          r = 185; g = 34; b = 38; em = 155;
        }
        setTexPx(wallC, x, y, r, g, b, em, 0);
      }

      // --- WALL D: Heavy bolted steel bulkhead plating ---
      {
        const plateX = x & 63;
        const plateY = y & 63;
        const plateShade = (hash2d(x >> 6, y >> 6, 479 + styleSeed) - 0.5) * 14;
        let v = (style === 'ABYSS' ? 66 : 78) + plateShade + coarse * 0.65 + fine * 0.55;
        if (plateX === 0 || plateY === 0) v -= 28;
        else if (plateX === 1 || plateY === 1) v += 10;
        else if (plateX === 63 || plateY === 63) v -= 14;

        const nearX = plateX === 6 || plateX === 57;
        const nearY = plateY === 6 || plateY === 57;
        const midX = plateX === 32;
        const midY = plateY === 32;
        if ((nearX && (nearY || midY)) || (midX && nearY)) v += 24;
        else if (((plateX === 7 || plateX === 58) && (nearY || midY)) || (plateX === 33 && nearY)) v -= 18;

        if (y >= 84 && y <= 88 && x >= 10 && x <= 117 && ((x >> 3) & 1) === 0) v *= 0.72;
        setTexPx(wallD, x, y, v * 0.90, v * 0.96, v * 1.05, 0, damp > 0.58 ? 35 : 10);
      }

      // --- FLOOR: Stratum-specific deck surface ---
      {
        let r = 70;
        let g = 75;
        let b = 82;
        let spec = 0;

        if (style === 'SUMP') {
          const slabX = x & 63;
          const slabY = y & 63;
          const slabTone = (hash2d(x >> 6, y >> 6, 503) - 0.5) * 10;
          let v = 74 + slabTone + coarse * 0.75 + fine * 0.55;
          const isJoint = slabX === 0 || slabY === 0 || slabX === 63 || slabY === 63;
          if (isJoint) v -= 30;
          else if (slabX === 1 || slabY === 1) v += 7;
          if (x >= 116 && x <= 124) {
            v = (y % 6) < 2 ? 54 + fine * 0.3 : 20;
          } else if (x === 115 || x === 125) {
            v = 44;
          }
          const puddle = valNoise(x, y, 18, 521);
          if (puddle > 0.66 && !isJoint && x < 115) {
            v *= 0.78; spec = 42;
          }
          r = v * 0.90; g = v * 0.96; b = v * 1.05;
        } else if (style === 'TRENCH') {
          // Dark riveted industrial steel trench plating
          const sx = x & 63;
          const sy = y & 63;
          let v = 60 + coarse * 0.55 + fine * 0.5;
          if (sx === 0 || sy === 0) v = 26;
          else if (sx === 1 || sy === 1) v = 78;
          else if (((x + y) & 15) === 0 || ((x - y + 128) & 15) === 0) v += 10;
          if ((sx === 5 || sx === 58) && (sy === 5 || sy === 58)) v = 96;
          r = v * 0.90; g = v * 0.95; b = v * 1.04;
        } else if (style === 'GALLERY') {
          // Clean slate terrazzo calibration slabs with crisp grid & datum corner marks
          const gx = x & 31;
          const gy = y & 31;
          let v = 86 + (hash2d(x >> 5, y >> 5, 631) - 0.5) * 8 + coarse * 0.35 + fine * 0.35;
          if (gx === 0 || gy === 0) v = 38;
          else if (gx === 1 || gy === 1) v += 8;
          if ((gx === 6 && gy >= 3 && gy <= 8) || (gy === 6 && gx >= 3 && gx <= 8)) v = 114;
          r = v * 0.93; g = v * 0.97; b = v * 1.04;
        } else {
          // ABYSS: Perforated steel catwalk grating with bolted edge stringers
          const border = x < 6 || x >= 122 || y < 6 || y >= 122;
          const barX = (x % 8) < 2;
          const barY = (y % 8) < 2;
          if (border) {
            const v = 64 + fine * 0.4;
            r = v * 0.92; g = v * 0.97; b = v * 1.05;
          } else if (barX || barY) {
            const rust = damp > 0.65 ? 12 : 0;
            const v = (barX && barY ? 72 : 52) + fine * 0.4;
            r = v * 0.92 + rust; g = v * 0.96; b = v * 1.03 - rust * 0.4;
          } else {
            // Perforated dark abyss void beneath steel grating
            r = 16; g = 20; b = 26;
          }
        }
        setTexPx(floor, x, y, r, g, b, 0, spec);
      }

      // --- SOFFIT: Coffered brutalist concrete ceiling / viaduct underside slab ---
      {
        const cx = x & 63;
        const cy = y & 63;
        const isRib = cx < 6 || cx >= 58 || cy < 6 || cy >= 58;
        let v = (isRib ? 66 : 44) + coarse * 0.55 + fine * 0.45;
        if (cx === 6 || cx === 57 || cy === 6 || cy === 57) v -= 14;
        if ((cx === 3 || cx === 60) && (cy === 3 || cy === 60)) v += 22;
        setTexPx(soffit, x, y, v * 0.90, v * 0.96, v * 1.05, 0, 0);
      }

      // --- CEIL: Dead industrial slate void ---
      setTexPx(ceil, x, y, 16, 19, 24, 0, 0);
    }
  }

  // Helper to seed an embedded feature texture from wallA concrete background
  const cloneWallABase = (): ProceduralTexture => {
    const t = createEmptyTexture();
    t.r.set(wallA.r);
    t.g.set(wallA.g);
    t.b.set(wallA.b);
    return t;
  };

  // 1. BULKHEAD (tile === 4): armored twin-leaf blast door, clinical white lintel, red LED
  const bulkhead = cloneWallABase();
  for (let y = 0; y < TEX_SIZE; y++) {
    for (let x = 0; x < TEX_SIZE; x++) {
      const idx = (y << 7) | x;
      const grit = (hash2d(x, y, 761) - 0.5) * 12;
      let r = bulkhead.r[idx];
      let g = bulkhead.g[idx];
      let b = bulkhead.b[idx];
      let em = 0;

      if (y >= 12 && y <= 19 && x >= 32 && x <= 95) {
        if (y >= 14 && y <= 17 && x >= 35 && x <= 92) {
          r = 226; g = 240; b = 252; em = 235;
        } else {
          r = 22; g = 26; b = 32;
        }
      }
      if (y >= 13 && y <= 18 && x >= 102 && x <= 109) {
        if (y >= 14 && y <= 17 && x >= 103 && x <= 108) {
          r = 232; g = 46; b = 48; em = 225;
        } else {
          r = 18; g = 20; b = 24;
        }
      }
      if (x >= 18 && x <= 109 && y >= 24) {
        const isFrame = x < 23 || x > 104 || y < 29;
        if (isFrame) {
          r = 28 + grit * 0.4; g = 33 + grit * 0.4; b = 40 + grit * 0.4;
          if (x === 18 || y === 24) { r += 26; g += 28; b += 32; }
        } else {
          const isSeam = x >= 62 && x <= 65;
          if (isSeam) {
            r = 216; g = 236; b = 252; em = 235;
          } else {
            const lx = x < 62 ? x - 23 : x - 66;
            const leafW = 39;
            r = 48 + grit * 0.7; g = 55 + grit * 0.7; b = 64 + grit * 0.7;
            const inUpper = lx >= 5 && lx <= leafW - 6 && y >= 38 && y <= 76;
            const inLower = lx >= 5 && lx <= leafW - 6 && y >= 84 && y <= 118;
            if (inUpper || inLower) {
              const onBorder = lx === 5 || lx === leafW - 6 || y === 38 || y === 76 || y === 84 || y === 118;
              if (onBorder) { r -= 20; g -= 22; b -= 24; }
              else { r -= 9; g -= 9; b -= 8; }
            }
            if (x === 61 || x === 66) { r = 128; g = 152; b = 178; em = 110; }
            if ((lx === 2 || lx === leafW - 3) && (y === 33 || y === 123)) { r = 108; g = 118; b = 130; }
          }
        }
      }
      setTexPx(bulkhead, x, y, r, g, b, em, 0);
    }
  }

  // 2. OBS_WINDOW (tile === 5): recessed dark tinted observation glass w/ mullions & CRT sill reflection
  const obsWindow = cloneWallABase();
  for (let y = 22; y <= 94; y++) {
    for (let x = 10; x <= 117; x++) {
      const inGlass = x >= 14 && x <= 113 && y >= 26 && y <= 88;
      const onBevel = !inGlass;
      if (onBevel) {
        const edge = y === 22 || x === 10 ? 94 : y === 94 || x === 117 ? 24 : 38;
        setTexPx(obsWindow, x, y, edge * 0.92, edge * 0.96, edge * 1.04, 0, 0);
        continue;
      }
      // Three vertical heavy steel window mullions
      if ((x >= 38 && x <= 41) || (x >= 62 && x <= 65) || (x >= 87 && x <= 90)) {
        const hilite = x === 38 || x === 62 || x === 87 ? 14 : 0;
        setTexPx(obsWindow, x, y, 30 + hilite, 35 + hilite, 42 + hilite, 0, 0);
        continue;
      }
      // Dark observation interior & diagonal reflection glare
      const glare = ((x + y) % 14 === 0) ? 14 : 0;
      let r = 11 + glare;
      let g = 15 + glare;
      let b = 20 + glare;
      let em = 0;

      // Dim silhouette of empty workstation desk inside dark booth
      if (y >= 68 && x >= 22 && x <= 84) {
        r = 18; g = 22; b = 28;
      }
      // Faint dead-phosphor green telemetry reflection along lower sill
      if (y >= 76 && y <= 82 && x >= 44 && x <= 60) {
        r = 28; g = 88; b = 70; em = 125;
        if (y >= 78 && y <= 80 && x >= 46 && x <= 58 && (x % 3 !== 0)) {
          r = 78; g = 166; b = 132; em = 175;
        }
      }
      // Single-pixel crimson recording status LED top-right
      if (x >= 107 && x <= 109 && y >= 30 && y <= 32) {
        r = 228; g = 38; b = 42; em = 215;
      }
      setTexPx(obsWindow, x, y, r, g, b, em, 25);
    }
  }

  // 3. TERMINAL (tile === 6): flush recessed CRT maintenance console with dead phosphor green raster
  const terminal = cloneWallABase();
  for (let y = 26; y <= 127; y++) {
    for (let x = 22; x <= 105; x++) {
      const grit = (hash2d(x, y, 787) - 0.5) * 8;
      // Twin conduit pipes feeding down into floor
      if (y >= 98) {
        const pipe = (x >= 36 && x <= 42) || (x >= 84 && x <= 90);
        if (pipe) {
          const ridge = x === 38 || x === 86 ? 88 : x === 36 || x === 84 ? 26 : 52;
          setTexPx(terminal, x, y, ridge, ridge + 5, ridge + 12, 0, 0);
        }
        continue;
      }
      const inAlcove = x >= 26 && x <= 101 && y >= 30 && y <= 96;
      if (!inAlcove) {
        const frameV = x === 22 || y === 26 ? 92 : 24;
        setTexPx(terminal, x, y, frameV, frameV + 4, frameV + 9, 0, 0);
        continue;
      }
      // Brushed steel console housing
      let r = 42 + grit;
      let g = 48 + grit;
      let b = 56 + grit;
      let em = 0;

      // CRT Screen Bezel (x=32..95, y=35..75)
      if (x >= 32 && x <= 95 && y >= 35 && y <= 75) {
        const inGlass = x >= 36 && x <= 91 && y >= 39 && y <= 71;
        if (!inGlass) {
          r = 18; g = 22; b = 26;
        } else {
          // Dead CRT phosphor green raster lines
          const scan = (y & 1) === 0 ? 1.0 : 0.65;
          r = 14 * scan;
          g = 42 * scan;
          b = 34 * scan;
          em = 85;
          // Raster log bars & cursor
          const row = y - 42;
          if (row >= 0 && row < 26 && (row % 5) <= 1) {
            const barHash = hash2d(row, x >> 2, 797);
            if (x >= 40 && x <= 84 && barHash > 0.34) {
              r = 76; g = 176; b = 136; em = 205;
            }
          }
          if (y >= 64 && y <= 67 && x >= 40 && x <= 44) {
            r = 132; g = 214; b = 176; em = 230;
          }
        }
      } else if (x >= 34 && x <= 93 && y >= 81 && y <= 92) {
        // Angled steel keypad tray
        const keyTick = ((x - 36) % 5 < 3) && ((y - 83) % 4 < 2) && x >= 36 && x <= 80;
        r = keyTick ? 72 : 26;
        g = keyTick ? 78 : 30;
        b = keyTick ? 86 : 36;
      }
      // Single crimson power LED
      if (x >= 87 && x <= 89 && y >= 85 && y <= 87) {
        r = 226; g = 42; b = 44; em = 210;
      }
      setTexPx(terminal, x, y, r, g, b, em, 0);
    }
  }

  // 4. RELIC (tile === 7): oversized rusted structural steel card-frame relief bolted into concrete bay
  const relic = cloneWallABase();
  for (let y = 10; y <= 117; y++) {
    for (let x = 18; x <= 109; x++) {
      const inBay = x >= 22 && x <= 105 && y >= 14 && y <= 113;
      if (!inBay) {
        const rim = x === 18 || y === 10 ? 30 : 88;
        setTexPx(relic, x, y, rim * 0.92, rim * 0.96, rim * 1.04, 0, 0);
        continue;
      }
      // Deep recessed concrete backing bay
      const grit = (hash2d(x, y, 809) - 0.5) * 12;
      let r = 42 + grit;
      let g = 46 + grit;
      let b = 52 + grit;
      let em = 0;

      // Cast-in steel card-frame perimeter (x=28..99, y=18..109) with oxidized rust seams
      const inFrame = x >= 28 && x <= 99 && y >= 18 && y <= 109;
      const inHole = x >= 38 && x <= 89 && y >= 28 && y <= 99;
      const isCrossBeam = y >= 68 && y <= 75 && x >= 34 && x <= 93;
      const isScaleBeam = x >= 61 && x <= 66 && y >= 28 && y <= 68;
      if ((inFrame && !inHole) || isCrossBeam || isScaleBeam) {
        const rust = valNoise(x, y, 8, 821);
        const steel = 62 + grit;
        if (rust > 0.62) {
          r = steel * 1.32; g = steel * 0.84; b = steel * 0.68;
        } else {
          r = steel * 0.90; g = steel * 0.96; b = steel * 1.04;
        }
        if (x === 28 || y === 18 || y === 68) { r += 26; g += 26; b += 26; }
        if (x === 99 || y === 109 || y === 75) { r -= 20; g -= 20; b -= 20; }
      }
      // Corner anchor rivets + top-right socket ring with 1px dim crimson trace
      const rivet =
        ((x === 32 || x === 95) && (y === 22 || y === 105)) ||
        ((x === 32 || x === 95) && y === 71);
      if (rivet) { r = 114; g = 122; b = 132; }
      const sockD = Math.hypot(x - 82, y - 35);
      if (sockD >= 3 && sockD <= 5.5) {
        r = 78; g = 84; b = 92;
      } else if (sockD < 1.8) {
        r = 165; g = 34; b = 36; em = 140;
      }
      setTexPx(relic, x, y, r, g, b, em, 0);
    }
  }

  // 5. STENCIL (tile === 8): bay stencil digits + clinical fluorescent white floodlight slit
  const stencil = cloneWallABase();
  const FONT_5X7: Record<string, string[]> = {
    '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
    '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
    '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
    '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  };
  const codeStr = style === 'SUMP' ? '00' : style === 'TRENCH' ? '01' : style === 'GALLERY' ? '02' : '03';

  for (let y = 0; y < TEX_SIZE; y++) {
    for (let x = 0; x < TEX_SIZE; x++) {
      const idx = (y << 7) | x;
      let r = stencil.r[idx];
      let g = stencil.g[idx];
      let b = stencil.b[idx];
      let em = 0;

      // Clinical fluorescent white floodlight slit (x=22..105, y=9..15)
      if (x >= 22 && x <= 105 && y >= 9 && y <= 15) {
        if (x >= 26 && x <= 101 && y >= 11 && y <= 13) {
          r = 228; g = 240; b = 252; em = 235;
        } else {
          r = 22; g = 26; b = 32;
        }
      }
      // Pale weathered stencil stripe band (y=44..78, x=24..103)
      if (x >= 24 && x <= 103 && y >= 44 && y <= 78) {
        const wear = hash2d(x, y, 853) > 0.84 ? 0.82 : 1.0;
        r = 126 * wear; g = 132 * wear; b = 138 * wear;
        if (y === 44 || y === 78) { r = 46; g = 50; b = 56; }
      }
      // Draw 2 crisp 5x7 pixel digits scaled 3x inside stripe (x=44..60 and x=66..82, y=50..71)
      const drawGlyph = (ch: string, ox: number, oy: number) => {
        const gx = Math.floor((x - ox) / 3);
        const gy = Math.floor((y - oy) / 3);
        if (gx >= 0 && gx < 5 && gy >= 0 && gy < 7) {
          if (FONT_5X7[ch]?.[gy]?.[gx] === '1') {
            r = 20; g = 24; b = 30;
          }
        }
      };
      drawGlyph(codeStr[0], 44, 50);
      drawGlyph(codeStr[1], 66, 50);

      // Metric depth ticks on right margin
      if (x >= 108 && x <= 116 && (y % 8 === 0) && y >= 32 && y <= 104) {
        r = 34; g = 38; b = 44;
      }
      setTexPx(stencil, x, y, r, g, b, em, 0);
    }
  }

  return {
    wallA,
    wallB,
    wallC,
    wallD,
    bulkhead,
    obsWindow,
    terminal,
    relic,
    stencil,
    soffit,
    floor,
    ceil,
  };
}

const TEXTURE_CACHE = new Map<string, BiomeTextureSet>();

function getTextureSet(theme: FpsBiomeTheme): BiomeTextureSet {
  const existing = TEXTURE_CACHE.get(theme.id);
  if (existing) return existing;
  let built: BiomeTextureSet;
  if (theme.megastructure) {
    built = buildMegastructureTextures(theme.megaStyle ?? 'SUMP');
  } else if (theme.isBossSanctum || theme.biome === 'SANCTUM') {
    built = buildSanctumTextures(theme);
  } else if (theme.biome === 'FOREST') {
    built = buildForestTextures();
  } else if (theme.biome === 'CEMETERY') {
    built = buildCemeteryTextures();
  } else if (theme.biome === 'FLESH') {
    built = buildFleshTextures();
  } else {
    built = buildCryptTextures();
  }
  TEXTURE_CACHE.set(theme.id, built);
  return built;
}

interface MegaPixelSpriteBank {
  chainBase: HTMLCanvasElement[];
  chainLink: HTMLCanvasElement[];
  conduitBase: HTMLCanvasElement[];
  conduitSeg: HTMLCanvasElement[];
  pylonOff: HTMLCanvasElement[];
  pylonOn: HTMLCanvasElement[];
  bulkheadA: HTMLCanvasElement[];
  bulkheadB: HTMLCanvasElement[];
  workLampOn: HTMLCanvasElement;
  workLampDim: HTMLCanvasElement;
  cardMonument: HTMLCanvasElement[];
  obsBooth: HTMLCanvasElement[];
  stalkerIdle: HTMLCanvasElement[];
  stalkerAlert: HTMLCanvasElement[];
}

let MEGA_PIXEL_SPRITES: MegaPixelSpriteBank | null = null;

function getMegaPixelSprites(): MegaPixelSpriteBank {
  if (MEGA_PIXEL_SPRITES) return MEGA_PIXEL_SPRITES;

  const FOG_TIERS = [0, 0.34, 0.62, 0.84];
  const FOG_R = 23;
  const FOG_G = 28;
  const FOG_B = 34;

  const makeCanvas = (w: number, h: number) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  };

  const bakeFogTiers = (
    w: number,
    h: number,
    draw: (px: (x: number, y: number, r: number, g: number, b: number, a?: number, emissive?: boolean) => void) => void
  ): HTMLCanvasElement[] => {
    const rgba = new Uint8ClampedArray(w * h * 4);
    const emis = new Uint8Array(w * h);
    const setPx = (x: number, y: number, r: number, g: number, b: number, a = 255, emissive = false) => {
      const ix = x | 0;
      const iy = y | 0;
      if (ix < 0 || ix >= w || iy < 0 || iy >= h) return;
      const idx = iy * w + ix;
      const off = idx * 4;
      rgba[off] = Math.max(0, Math.min(255, r | 0));
      rgba[off + 1] = Math.max(0, Math.min(255, g | 0));
      rgba[off + 2] = Math.max(0, Math.min(255, b | 0));
      rgba[off + 3] = Math.max(0, Math.min(255, a | 0));
      emis[idx] = emissive ? 1 : 0;
    };
    draw(setPx);

    return FOG_TIERS.map((tier) => {
      const c = makeCanvas(w, h);
      const cctx = c.getContext('2d')!;
      const img = cctx.createImageData(w, h);
      const d = img.data;
      for (let i = 0; i < w * h; i++) {
        const off = i * 4;
        const a = rgba[off + 3];
        if (a === 0) continue;
        const mix = emis[i] ? tier * 0.28 : tier;
        d[off] = (rgba[off] + (FOG_R - rgba[off]) * mix) | 0;
        d[off + 1] = (rgba[off + 1] + (FOG_G - rgba[off + 1]) * mix) | 0;
        d[off + 2] = (rgba[off + 2] + (FOG_B - rgba[off + 2]) * mix) | 0;
        d[off + 3] = a;
      }
      cctx.putImageData(img, 0, 0);
      return c;
    });
  };

  const rect = (
    px: (x: number, y: number, r: number, g: number, b: number, a?: number, em?: boolean) => void,
    x0: number,
    y0: number,
    rw: number,
    rh: number,
    r: number,
    g: number,
    b: number,
    em = false
  ) => {
    for (let y = y0; y < y0 + rh; y++) {
      for (let x = x0; x < x0 + rw; x++) px(x, y, r, g, b, 255, em);
    }
  };

  // 1. MEGA_CHAIN floor anchor plate (24x12)
  const chainBase = bakeFogTiers(24, 12, (px) => {
    // Ground contact shadow + heavy bolted flange plate
    rect(px, 2, 8, 20, 4, 14, 17, 21);
    rect(px, 4, 6, 16, 4, 34, 40, 48);
    rect(px, 5, 6, 14, 1, 74, 84, 96);
    // Corner anchor bolts
    px(6, 7, 108, 118, 130);
    px(17, 7, 108, 118, 130);
    px(6, 9, 20, 24, 30);
    px(17, 9, 20, 24, 30);
    // Center shackle yoke
    rect(px, 8, 1, 8, 6, 26, 32, 39);
    rect(px, 9, 2, 6, 4, 52, 60, 70);
    rect(px, 9, 1, 6, 1, 96, 106, 118);
    rect(px, 11, 3, 2, 2, 14, 17, 21);
  });

  // 2. MEGA_CHAIN repeating iron link segment (14x24: one oval link + one edge-on link)
  const chainLink = bakeFogTiers(14, 24, (px) => {
    // Upper face-on heavy oval link (y=0..13)
    const oval = [
      '....XXXXXX....',
      '...XXHHHHXX...',
      '..XXH....HXX..',
      '..XH......HX..',
      '..XH......HX..',
      '..XH......HX..',
      '..XH......HX..',
      '..XH......HX..',
      '..XH......HX..',
      '..XX......XX..',
      '...XX....XX...',
      '....XXXXXX....',
    ];
    for (let y = 0; y < oval.length; y++) {
      for (let x = 0; x < 14; x++) {
        const ch = oval[y][x];
        if (ch === '.') continue;
        const grit = ((x * 7 + y * 13) & 3) === 0 ? -10 : 0;
        if (ch === 'H') px(x, y, 106 + grit, 116 + grit, 128 + grit);
        else px(x, y, 42 + grit, 48 + grit, 56 + grit);
      }
    }
    // Lower edge-on interlocking bar (y=10..23)
    for (let y = 10; y < 24; y++) {
      const grit = (y % 5 === 0) ? -12 : 0;
      px(5, y, 22, 26, 32);
      px(6, y, 96 + grit, 106 + grit, 118 + grit);
      px(7, y, 56 + grit, 64 + grit, 74 + grit);
      px(8, y, 24, 28, 34);
    }
    // Weld seam notch
    px(6, 16, 26, 30, 36);
    px(7, 16, 26, 30, 36);
  });

  // 3. CONDUIT_STACK floor junction housing (28x24)
  const conduitBase = bakeFogTiers(28, 24, (px) => {
    rect(px, 1, 2, 26, 22, 22, 27, 33);
    rect(px, 2, 3, 24, 20, 44, 51, 60);
    // Bevel top & left edge
    rect(px, 2, 2, 24, 1, 88, 98, 110);
    rect(px, 2, 3, 1, 19, 68, 77, 88);
    // Recessed inspection panel & louvers
    rect(px, 5, 6, 18, 13, 26, 31, 38);
    for (let y = 11; y <= 17; y += 2) {
      rect(px, 7, y, 14, 1, 14, 18, 23);
    }
    // Corner bolts
    px(3, 4, 102, 112, 124);
    px(24, 4, 102, 112, 124);
    px(3, 21, 102, 112, 124);
    px(24, 21, 102, 112, 124);
    // Recessed red diagnostic LED slit
    rect(px, 11, 8, 6, 2, 206, 44, 46, true);
    rect(px, 12, 8, 4, 1, 248, 124, 118, true);
    // Floor skirt
    rect(px, 0, 22, 28, 2, 16, 20, 25);
  });

  // 4. CONDUIT_STACK repeating 3-pipe steel manifold segment (28x28)
  const conduitSeg = bakeFogTiers(28, 28, (px) => {
    const pipes = [4, 11, 18];
    for (const p0 of pipes) {
      for (let y = 0; y < 28; y++) {
        const rust = ((p0 * 3 + y * 5) & 7) === 0 ? -9 : 0;
        px(p0, y, 20, 24, 30);
        px(p0 + 1, y, 48 + rust, 56 + rust, 66 + rust);
        px(p0 + 2, y, 94 + rust, 104 + rust, 116 + rust);
        px(p0 + 3, y, 66 + rust, 74 + rust, 84 + rust);
        px(p0 + 4, y, 34 + rust, 40 + rust, 48 + rust);
        px(p0 + 5, y, 16, 20, 25);
      }
    }
    // Bolted horizontal clamp collar across y=11..15
    rect(px, 2, 11, 24, 5, 22, 27, 33);
    rect(px, 3, 12, 22, 3, 56, 64, 74);
    rect(px, 3, 11, 22, 1, 92, 102, 114);
    px(4, 13, 122, 132, 144);
    px(23, 13, 122, 132, 144);
    px(13, 13, 122, 132, 144);
  });

  // 5. SIGNAL_PYLON (24x64) — off & pulsing red pixel beacon
  const buildPylon = (lit: boolean) =>
    bakeFogTiers(24, 64, (px) => {
      // Stepped concrete plinth (y=53..63)
      rect(px, 3, 58, 18, 6, 34, 40, 48);
      rect(px, 4, 58, 16, 1, 76, 86, 98);
      rect(px, 5, 53, 14, 5, 44, 51, 60);
      rect(px, 6, 53, 12, 1, 88, 98, 110);
      // Tapered steel lattice mast (y=10..52)
      for (let y = 10; y <= 52; y++) {
        const tNorm = (y - 10) / 42;
        const halfW = Math.round(1.5 + tNorm * 3.0);
        const lx = 11 - halfW;
        const rx = 12 + halfW;
        px(lx, y, 22, 27, 34);
        px(lx + 1, y, 82, 92, 104);
        px(rx - 1, y, 52, 60, 70);
        px(rx, y, 18, 22, 28);
        // Pixel X-bracing & horizontal rungs every 6px
        const step = (y - 10) % 6;
        if (step === 0) {
          for (let x = lx + 1; x <= rx - 1; x++) px(x, y, 42, 49, 58);
        } else {
          const diag = Math.round((step / 6) * (rx - lx - 2));
          px(lx + 1 + diag, y, 54, 62, 72);
          px(rx - 1 - diag, y, 36, 42, 50);
        }
      }
      // Sensor cross-arm bar at y=18..19
      rect(px, 4, 18, 16, 2, 34, 40, 48);
      rect(px, 5, 18, 14, 1, 86, 96, 108);
      px(5, 17, 74, 84, 96);
      px(18, 17, 74, 84, 96);

      // Beacon housing cage (y=6..10)
      rect(px, 9, 8, 6, 3, 28, 33, 40);
      rect(px, 10, 5, 4, 4, lit ? 196 : 74, lit ? 34 : 24, lit ? 38 : 26, lit);
      if (lit) {
        // Hard-pixel stepped beacon core & dithered crimson cross flare
        rect(px, 11, 6, 2, 2, 255, 206, 198, true);
        const flare: Array<[number, number, number, number, number]> = [
          [11, 3, 186, 32, 36], [12, 3, 186, 32, 36],
          [11, 4, 228, 52, 52], [12, 4, 228, 52, 52],
          [8, 6, 178, 30, 34], [9, 6, 224, 48, 50],
          [14, 6, 224, 48, 50], [15, 6, 178, 30, 34],
          [9, 7, 210, 44, 46], [14, 7, 210, 44, 46],
          [7, 6, 112, 22, 26], [16, 6, 112, 22, 26],
          [11, 2, 112, 22, 26], [12, 2, 112, 22, 26],
        ];
        for (const [fx, fy, fr, fg, fb] of flare) px(fx, fy, fr, fg, fb, 255, true);
      }
    });

  const pylonOff = buildPylon(false);
  const pylonOn = buildPylon(true);

  // 6. SERVICE BULKHEAD (48x60) — brutalist pixel blast door replacing occult arch
  const buildBulkhead = (ledOn: boolean) =>
    bakeFogTiers(48, 60, (px) => {
      // Poured concrete outer housing
      for (let y = 2; y < 58; y++) {
        for (let x = 2; x < 46; x++) {
          const noise = ((hash2d(x, y, 811) - 0.5) * 14) | 0;
          const seam = y % 12 === 0 ? -12 : 0;
          const v = 56 + noise + seam;
          px(x, y, v * 0.92, v * 0.98, v * 1.06);
        }
      }
      // Concrete frame bevels & dark outer trim
      rect(px, 2, 2, 44, 1, 98, 108, 120);
      rect(px, 2, 2, 1, 56, 82, 92, 104);
      rect(px, 45, 2, 1, 56, 22, 26, 32);
      rect(px, 1, 57, 46, 3, 28, 34, 41); // Steel sill threshold
      rect(px, 2, 57, 44, 1, 86, 96, 108);

      // Overhead fluorescent lintel fixture
      rect(px, 13, 5, 22, 3, 22, 27, 33);
      rect(px, 14, 6, 20, 1, 218, 236, 252, true);
      // Red interlock LED on right lintel
      rect(px, 39, 5, 3, 3, 18, 20, 24);
      rect(px, 40, 6, 2, 2, ledOn ? 236 : 74, ledOn ? 46 : 16, ledOn ? 48 : 18, ledOn);

      // Deep blast door recess
      rect(px, 8, 11, 32, 46, 11, 14, 18);

      // Twin armored steel blast-door leaves (left x=9..22, right x=25..38)
      const drawLeaf = (lx: number) => {
        for (let y = 12; y < 57; y++) {
          for (let x = lx; x < lx + 14; x++) {
            const g = ((hash2d(x, y, 823) - 0.5) * 10) | 0;
            const v = 46 + g;
            px(x, y, v * 0.9, v * 0.97, v * 1.06);
          }
        }
        // Highlight inner bevel & shadow outer edge
        rect(px, lx, 12, 14, 1, 82, 92, 104);
        rect(px, lx, 12, 1, 45, 74, 84, 96);
        rect(px, lx + 13, 12, 1, 45, 22, 26, 32);
        // Upper & lower recessed armor panels
        rect(px, lx + 2, 16, 10, 16, 28, 34, 42);
        rect(px, lx + 3, 17, 8, 14, 38, 45, 54);
        rect(px, lx + 2, 36, 10, 17, 28, 34, 42);
        rect(px, lx + 3, 37, 8, 15, 38, 45, 54);
        // Corner rivets
        px(lx + 1, 14, 104, 114, 126);
        px(lx + 12, 14, 104, 114, 126);
        px(lx + 1, 55, 104, 114, 126);
        px(lx + 12, 55, 104, 114, 126);
      };
      drawLeaf(9);
      drawLeaf(25);

      // Parted 2px central seam bleeding cold crisp pixel light from beyond
      for (let y = 12; y < 57; y++) {
        const edgeGlow = (y & 1) === 0;
        px(23, y, 212, 232, 248, 255, true);
        px(24, y, 232, 244, 255, 255, true);
        if (edgeGlow) {
          px(22, y, 122, 146, 172, 255, true);
          px(25, y, 122, 146, 172, 255, true);
        }
      }
    });

  const bulkheadA = buildBulkhead(true);
  const bulkheadB = buildBulkhead(false);

  // 7. Foreground Pixel-Art Industrial Cage Work-Lamp (28x44)
  const buildLamp = (ledOn: boolean) => {
    const w = 28;
    const h = 44;
    const c = makeCanvas(w, h);
    const cctx = c.getContext('2d')!;
    const img = cctx.createImageData(w, h);
    const d = img.data;
    const px = (x: number, y: number, r: number, g: number, b: number, a = 255) => {
      const ix = x | 0;
      const iy = y | 0;
      if (ix < 0 || ix >= w || iy < 0 || iy >= h) return;
      const off = (iy * w + ix) * 4;
      d[off] = r;
      d[off + 1] = g;
      d[off + 2] = b;
      d[off + 3] = a;
    };
    const fill = (x0: number, y0: number, rw: number, rh: number, r: number, g: number, b: number, a = 255) => {
      for (let y = y0; y < y0 + rh; y++) {
        for (let x = x0; x < x0 + rw; x++) px(x, y, r, g, b, a);
      }
    };

    // Subtle checker-dithered cold pixel aura around bulb
    for (let y = 6; y < 30; y++) {
      for (let x = 0; x < w; x++) {
        const dist = Math.hypot(x - 13.5, y - 17.5);
        if (dist < 13.5 && ((x + y) & 1) === 0) {
          const a = dist < 9.5 ? 78 : 34;
          px(x, y, 152, 184, 218, a);
        }
      }
    }

    // Top wire carry bail
    fill(10, 2, 8, 1, 76, 88, 102);
    fill(9, 3, 1, 4, 58, 68, 80);
    fill(18, 3, 1, 4, 58, 68, 80);

    // Cast aluminum top cap
    fill(6, 6, 16, 4, 28, 34, 42);
    fill(7, 6, 14, 1, 88, 98, 112);
    fill(7, 7, 14, 2, 46, 54, 64);

    // Frosted industrial pixel bulb chamber (x=8..19, y=10..26)
    fill(8, 10, 12, 17, 124, 156, 188);
    fill(9, 11, 10, 15, 176, 206, 232);
    fill(11, 13, 6, 11, 226, 240, 252);
    fill(12, 15, 4, 6, 248, 252, 255);
    // Dithered bulb edge shading
    for (let y = 10; y < 27; y++) {
      if (y & 1) {
        px(8, y, 74, 96, 122);
        px(19, y, 74, 96, 122);
      }
    }

    // Protective wire guard cage (crisp 1px dark iron bars)
    fill(7, 10, 1, 17, 20, 24, 30);
    fill(20, 10, 1, 17, 20, 24, 30);
    fill(11, 10, 1, 17, 24, 30, 38);
    fill(16, 10, 1, 17, 24, 30, 38);
    fill(7, 15, 14, 1, 20, 24, 30);
    fill(7, 21, 14, 1, 20, 24, 30);

    // Base collar housing + blinking red power LED
    fill(6, 27, 16, 6, 26, 32, 40);
    fill(7, 27, 14, 1, 92, 104, 118);
    fill(7, 28, 14, 4, 44, 52, 62);
    fill(17, 29, 2, 2, ledOn ? 236 : 86, ledOn ? 46 : 18, ledOn ? 48 : 20);

    // Rubberized grip handle
    fill(9, 33, 10, 11, 18, 22, 28);
    fill(10, 33, 8, 11, 30, 36, 44);
    fill(10, 35, 8, 1, 18, 22, 28);
    fill(10, 38, 8, 1, 18, 22, 28);
    fill(10, 41, 8, 1, 18, 22, 28);

    cctx.putImageData(img, 0, 0);
    return c;
  };

  // 8. CARD_MONUMENT (40x56) — colossal rusted steel card-border frame jutting out of the fog
  const cardMonument = bakeFogTiers(40, 56, (px) => {
    // Heavy poured concrete plinth base (y=50..55)
    rect(px, 2, 50, 36, 6, 30, 35, 42);
    rect(px, 3, 50, 34, 1, 72, 82, 94);
    rect(px, 5, 47, 30, 3, 42, 49, 58);

    // Outer steel card-border frame (hollow center so the fog shows straight through)
    for (let y = 3; y < 48; y++) {
      for (let x = 5; x < 35; x++) {
        const onOuter = x < 9 || x >= 31 || y < 7 || y >= 44;
        const onInnerLip = !onOuter && (x === 9 || x === 30 || y === 7 || y === 43);
        // Beveled card corners
        const corner =
          (x < 7 && y < 5) ||
          (x >= 33 && y < 5) ||
          (x < 7 && y >= 46) ||
          (x >= 33 && y >= 46);
        if (corner) continue;
        if (onOuter) {
          const rust = hash2d(x, y, 919);
          const grit = ((rust - 0.5) * 16) | 0;
          if (rust > 0.78) {
            px(x, y, 88 + grit, 54 + grit, 44 + grit);
          } else {
            const v = 54 + grit;
            px(x, y, v * 0.92, v * 0.98, v * 1.06);
          }
          if (x === 5 || y === 3) px(x, y, 96, 106, 118);
          if (x === 34 || y === 47) px(x, y, 22, 26, 32);
        } else if (onInnerLip) {
          px(x, y, 24, 28, 34);
        }
      }
    }
    // Exposed steel cross-bar dividing card art window from text box (y=28..30)
    rect(px, 9, 28, 22, 3, 38, 44, 52);
    rect(px, 9, 28, 22, 1, 82, 92, 104);
    // Faint rusted corner rivets & top-right cost socket ring
    px(7, 5, 112, 122, 134);
    px(32, 5, 112, 122, 134);
    px(7, 45, 112, 122, 134);
    px(32, 45, 112, 122, 134);
    rect(px, 27, 9, 3, 3, 28, 33, 40);
    px(28, 10, 142, 42, 44, 255, true);
  });

  // 9. OBS_BOOTH (44x40) — dark concrete observation booth with tinted glass & faint interior console
  const obsBooth = bakeFogTiers(44, 40, (px) => {
    // Lower concrete skirt (y=23..39)
    for (let y = 23; y < 40; y++) {
      for (let x = 2; x < 42; x++) {
        const g = ((hash2d(x, y, 937) - 0.5) * 14) | 0;
        const seam = y === 31 ? -14 : 0;
        const v = 52 + g + seam;
        px(x, y, v * 0.92, v * 0.98, v * 1.06);
      }
    }
    rect(px, 2, 23, 40, 1, 96, 106, 118);
    rect(px, 1, 38, 42, 2, 22, 26, 32);

    // Heavy overhanging concrete roof slab (y=3..9)
    rect(px, 0, 3, 44, 7, 44, 50, 58);
    rect(px, 0, 3, 44, 1, 92, 102, 114);
    rect(px, 1, 9, 42, 1, 18, 22, 28);

    // Side pillars & window mullions (y=10..22)
    rect(px, 2, 10, 4, 13, 38, 44, 52);
    rect(px, 38, 10, 4, 13, 38, 44, 52);
    rect(px, 15, 10, 2, 13, 28, 33, 40);
    rect(px, 27, 10, 2, 13, 28, 33, 40);

    // Dark tinted observation glass interior (x=6..37, y=10..22)
    for (let y = 10; y < 23; y++) {
      for (let x = 6; x < 38; x++) {
        if ((x >= 15 && x <= 16) || (x >= 27 && x <= 28)) continue;
        // Subtle diagonal glass glare
        const glare = ((x + y) % 11 === 0) ? 12 : 0;
        px(x, y, 14 + glare, 20 + glare, 26 + glare);
      }
    }

    // Faint pale-green CRT telemetry strip along bottom of center pane
    rect(px, 18, 19, 8, 3, 24, 58, 52, true);
    rect(px, 19, 20, 6, 1, 74, 148, 128, true);
    // Single red recording indicator dot on right pane
    px(34, 12, 206, 44, 46, 255, true);

    // Barely perceptible shadowed head/shoulders silhouette standing behind center glass
    rect(px, 20, 12, 4, 4, 8, 10, 14);
    rect(px, 19, 16, 6, 3, 8, 10, 14);
  });

  // 10. SURVEYOR RIG (32x72) — tall concrete-and-cable counterweight rig draped in tarping
  const buildStalker = (alert: boolean) =>
    bakeFogTiers(32, 72, (px) => {
      const dark = (x: number, y: number, shade = 0) => {
        const grit = ((hash2d(x, y, 977) - 0.5) * 8) | 0;
        const v = Math.max(8, 22 + shade + grit);
        px(x, y, v * 0.90, v * 0.96, v * 1.06);
      };

      // Tall articulated rangefinder / survey head box (y=4..16, x=11..20)
      for (let y = 4; y <= 16; y++) {
        for (let x = 11; x <= 20; x++) {
          const isRim = x === 11 || y === 4;
          const isLensWell = x >= 13 && x <= 18 && y >= 8 && y <= 12;
          if (isLensWell) {
            px(x, y, 9, 12, 16);
          } else {
            dark(x, y, isRim ? 16 : x === 20 ? -6 : 2);
          }
        }
      }
      // Side optical bracket antenna & yoke (y=17..20)
      px(10, 7, 46, 54, 64);
      px(10, 8, 32, 38, 46);
      for (let y = 17; y <= 20; y++) {
        dark(14, y, 10);
        dark(15, y, 2);
        dark(16, y, 0);
        dark(17, y, -4);
      }

      // Boxy concrete counterweight chassis draped in dark matte tarping (y=21..49)
      for (let y = 21; y <= 49; y++) {
        const hw = y < 25 ? 7 : y < 38 ? 8 : 7;
        for (let x = 16 - hw; x <= 15 + hw; x++) {
          const edge = x === 16 - hw || x === 15 + hw;
          // Dithered ragged tarping lower hem
          if (y > 45 && ((x + y) & 1) === 1) continue;
          if (edge && y > 36 && ((x + y) & 1) === 0) continue;
          const fold = ((x + Math.floor(y * 0.35)) % 5 === 0) ? -6 : ((x % 6 === 0) ? 8 : 0);
          const strap = Math.abs((x - 9) - Math.floor((y - 21) * 0.52)) <= 1;
          dark(x, y, strap ? 14 : (x === 16 - hw ? 10 : fold));
        }
      }

      // Hanging slack steel tension cable + plumb bob along right flank (y=23..65)
      for (let y = 23; y <= 62; y++) {
        const cx = y < 40 ? 25 : 24;
        px(cx, y, 42, 49, 58);
        if ((y & 3) === 0) px(cx, y, 74, 84, 96);
      }
      rect(px, 23, 61, 3, 5, 36, 42, 50);
      px(23, 61, 82, 92, 104);

      // Twin narrow oxidized-iron guide-rail stilts (y=48..71) + cross-brace at y=58
      for (let y = 48; y <= 71; y++) {
        dark(10, y, 10);
        dark(11, y, 2);
        dark(12, y, -4);
        dark(19, y, 8);
        dark(20, y, 0);
        dark(21, y, -6);
      }
      for (let x = 11; x <= 20; x++) {
        px(x, 58, 38, 44, 52);
      }

      // When locked in FOV: single dim cold optical rangefinder reflection — zero paired eyes
      if (alert) {
        px(15, 9, 178, 210, 234, 255, true);
        px(16, 9, 178, 210, 234, 255, true);
        px(15, 10, 146, 184, 212, 255, true);
        px(16, 10, 146, 184, 212, 255, true);
        px(14, 10, 82, 108, 134, 255, true);
        px(17, 10, 82, 108, 134, 255, true);
      }
    });

  const stalkerIdle = buildStalker(false);
  const stalkerAlert = buildStalker(true);

  MEGA_PIXEL_SPRITES = {
    chainBase,
    chainLink,
    conduitBase,
    conduitSeg,
    pylonOff,
    pylonOn,
    bulkheadA,
    bulkheadB,
    workLampOn: buildLamp(true),
    workLampDim: buildLamp(false),
    cardMonument,
    obsBooth,
    stalkerIdle,
    stalkerAlert,
  };
  return MEGA_PIXEL_SPRITES;
}

// ============================================================================
// RENDERER STATE FACTORY
// ============================================================================
export function createFpsRendererState(): FpsRendererState {
  const offCanvas = document.createElement('canvas');
  offCanvas.width = BUF_W;
  offCanvas.height = BUF_H;
  const offCtx = offCanvas.getContext('2d');
  if (!offCtx) {
    throw new Error('Failed to acquire offscreen 2D context for FPS renderer');
  }
  const imgData = offCtx.createImageData(BUF_W, BUF_H);
  const u32 = new Uint32Array(imgData.data.buffer);

  const particles: DustParticle[] = [];
  for (let i = 0; i < 38; i++) {
    particles.push({
      x: hash2d(i, 1, 7) * 1280,
      y: hash2d(i, 2, 7) * 720,
      vx: (hash2d(i, 3, 7) - 0.5) * 18,
      vy: -6 - hash2d(i, 4, 7) * 16,
      size: 1.5 + hash2d(i, 5, 7) * 2.4,
      phase: hash2d(i, 6, 7) * Math.PI * 2,
      alpha: 0.2 + hash2d(i, 7, 7) * 0.45,
    });
  }

  return {
    bufW: BUF_W,
    bufH: BUF_H,
    offCanvas,
    offCtx,
    imgData,
    u32,
    zBuffer: new Float32Array(BUF_W),
    zBufferLowDist: new Float32Array(BUF_W).fill(999),
    zBufferLowY: new Float32Array(BUF_W).fill(BUF_H),
    prevAngle: 0,
    roll: 0,
    swayPhase: 0,
    lanternLagX: 0,
    lanternLagY: 0,
    lightningAlpha: 0,
    nextLightningAt: 4.5,
    particles,
    cachedLayoutKey: '',
    staticLights: [],
    skySinA: new Float32Array(BUF_W),
    skyCosA: new Float32Array(BUF_W),
    skySinB: new Float32Array(BUF_W),
    skyCosB: new Float32Array(BUF_W),
    skyRidge: new Int16Array(BUF_W),
    skyStars: Array.from({ length: 68 }, (_, i) => ({
      az: (hash2d(i, 1, 88) * 2 - 1) * Math.PI,
      yNorm: 0.04 + hash2d(i, 2, 88) * 0.5,
      bright: 175 + Math.floor(hash2d(i, 3, 88) * 70),
    })),
  };
}

function buildStaticWallLights(layout: DungeonLayout, theme: FpsBiomeTheme): DynamicLight[] {
  const lights: DynamicLight[] = [];
  const grid = layout.grid;
  const h = grid.length;
  const w = grid[0]?.length || 0;

  if (theme.megastructure) {
    const dirs: Array<[number, number]> = [
      [0, 1],
      [0, -1],
      [1, 0],
      [-1, 0],
    ];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const cell = grid[y][x];
        if (cell !== 4 && cell !== 6 && cell !== 8) continue;
        for (let d = 0; d < 4; d++) {
          const nx = ((x + dirs[d][0]) % w + w) % w;
          const ny = ((y + dirs[d][1]) % h + h) % h;
          if (grid[ny]?.[nx] === 0) {
            if (cell === 4) {
              lights.push({
                x: x + 0.5 + dirs[d][0] * 0.62,
                y: y + 0.5 + dirs[d][1] * 0.62,
                r: 0.72,
                g: 0.84,
                b: 0.96,
                radius: 5.2,
                invRadiusSq: 1 / (5.2 * 5.2),
                intensity: 0.68,
              });
            } else if (cell === 6) {
              lights.push({
                x: x + 0.5 + dirs[d][0] * 0.62,
                y: y + 0.5 + dirs[d][1] * 0.62,
                r: 0.24,
                g: 0.72,
                b: 0.54,
                radius: 3.4,
                invRadiusSq: 1 / (3.4 * 3.4),
                intensity: 0.55,
              });
            } else {
              lights.push({
                x: x + 0.5 + dirs[d][0] * 0.62,
                y: y + 0.5 + dirs[d][1] * 0.62,
                r: 0.86,
                g: 0.92,
                b: 0.98,
                radius: 4.2,
                invRadiusSq: 1 / (4.2 * 4.2),
                intensity: 0.52,
              });
            }
            break;
          }
        }
      }
    }
    return lights;
  }

  const isSanctum = theme.isBossSanctum || theme.biome === 'SANCTUM';

  let [fr, fg, fb] = parseCsvRgb(theme.flameRgb, [248, 194, 112]);
  let radius = 3.8;
  let intensity = 0.72;
  if (isSanctum) {
    radius = 4.5;
    intensity = 0.68;
  } else if (theme.biome === 'FOREST') {
    [fr, fg, fb] = [78, 224, 165];
    radius = 3.4;
    intensity = 0.54;
  } else if (theme.biome === 'CEMETERY') {
    [fr, fg, fb] = [244, 210, 145];
    radius = 3.6;
    intensity = 0.58;
  } else if (theme.biome === 'FLESH') {
    [fr, fg, fb] = [232, 118, 92];
    radius = 3.5;
    intensity = 0.56;
  }

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      if (grid[y][x] !== 1) continue;
      // Matches wallC luminous fixture placement rule
      if (((x * 3 + y * 5) & 7) !== 2) continue;

      const dirs: Array<[number, number]> = [
        [0, 1],
        [0, -1],
        [1, 0],
        [-1, 0],
      ];
      for (let d = 0; d < 4; d++) {
        const nx = x + dirs[d][0];
        const ny = y + dirs[d][1];
        if (grid[ny]?.[nx] === 0) {
          lights.push({
            x: x + 0.5 + dirs[d][0] * 0.62,
            y: y + 0.5 + dirs[d][1] * 0.62,
            r: fr / 255,
            g: fg / 255,
            b: fb / 255,
            radius,
            invRadiusSq: 1 / (radius * radius),
            intensity,
          });
          break;
        }
      }
    }
  }
  return lights;
}

// ============================================================================
// MAIN SOFTWARE + 2D COMPOSITE FRAME RENDERER
// ============================================================================
export interface FpsStalkerState {
  active: boolean;
  x: number;
  y: number;
  phase: 'DORMANT' | 'PERCH' | 'STALK' | 'FROZEN' | 'RETREAT' | 'CHASE';
  agitation: number;
  stareTimer: number;
  blackoutAlpha: number;
}

export interface RenderDungeonFrameParams {
  ctx: CanvasRenderingContext2D;
  state: FpsRendererState;
  now: number;
  cam: FpsCameraState;
  pos: { x: number; y: number };
  dirAngle: number;
  grid: number[][];
  layout: DungeonLayout;
  theme: FpsBiomeTheme;
  entities: FpsEntity[];
  usedShrineIds: Set<string>;
  solidScenery: Set<string>;
  spriteCache: Map<string, HTMLImageElement>;
  liteMode?: boolean;
  stalker?: FpsStalkerState | null;
}

export function renderDungeonFrame({
  ctx,
  state,
  now,
  cam,
  pos,
  dirAngle,
  grid,
  layout,
  theme,
  entities,
  usedShrineIds,
  solidScenery,
  spriteCache,
  liteMode = false,
  stalker = null,
}: RenderDungeonFrameParams): void {
  const targetW = liteMode ? 320 : 640;
  const targetH = liteMode ? 180 : 360;
  if (state.bufW !== targetW || state.bufH !== targetH) {
    state.bufW = targetW;
    state.bufH = targetH;
    state.offCanvas.width = targetW;
    state.offCanvas.height = targetH;
    state.imgData = state.offCtx.createImageData(targetW, targetH);
    state.u32 = new Uint32Array(state.imgData.data.buffer);
    state.zBuffer = new Float32Array(targetW);
    state.zBufferLowDist = new Float32Array(targetW).fill(999);
    state.zBufferLowY = new Float32Array(targetW).fill(targetH);
    state.skySinA = new Float32Array(targetW);
    state.skyCosA = new Float32Array(targetW);
    state.skySinB = new Float32Array(targetW);
    state.skyCosB = new Float32Array(targetW);
    state.skyRidge = new Int16Array(targetW);
  }
  const BUF_W = state.bufW;
  const BUF_H = state.bufH;
  const dt = Math.min(0.05, Math.max(0.001, (now - cam.lastTick) / 1000));
  cam.lastTick = now;
  const t = now * 0.001;

  // Rebuild static sconce / terminal / bulkhead lights when layout, layer, or theme changes
  const layoutKey = `${layout.id}|${layout.megaLayerId || ''}|${theme.id}`;
  if (state.cachedLayoutKey !== layoutKey) {
    state.cachedLayoutKey = layoutKey;
    state.staticLights = buildStaticWallLights(layout, theme);
    state.prevAngle = cam.angle;
  }

  // Ensure continuous camera state is finite (fallback only if uninitialized)
  if (!Number.isFinite(cam.x) || !Number.isFinite(cam.y)) {
    cam.x = pos.x + 0.5;
    cam.y = pos.y + 0.5;
  }
  if (!Number.isFinite(cam.angle)) {
    cam.angle = dirAngle;
  }
  const pitch = Math.max(-0.36, Math.min(0.36, Number.isFinite(cam.pitch) ? cam.pitch : 0));

  cam.stepBob *= Math.pow(0.0004, dt);
  if (cam.stepBob < 0.004) cam.stepBob = 0;

  cam.bumpOffset *= Math.pow(0.0008, dt);
  if (cam.bumpOffset < 0.004) cam.bumpOffset = 0;

  // Weighted camera bank & lantern inertia driven by true 60 FPS continuous velocity
  const speedNorm = cam.moveSpeedNorm ?? 0;
  state.swayPhase += speedNorm * dt * 6.2 + dt * 0.95;

  const angleDelta = normalizeAngleDiff(cam.angle, state.prevAngle);
  state.prevAngle = cam.angle;
  const angleVel = angleDelta / dt;
  const strafeTilt = cam.strafeTilt ?? 0;
  const targetRoll = Math.max(-0.026, Math.min(0.026, -angleVel * 0.0055 + strafeTilt));
  state.roll += (targetRoll - state.roll) * (1 - Math.pow(0.00015, dt));

  const targetLagX = Math.max(-32, Math.min(32, -angleVel * 7.2 - strafeTilt * 420));
  const targetLagY =
    (cam.bobOffsetY !== undefined ? cam.bobOffsetY * 1.15 : Math.sin(cam.stepBob * Math.PI) * 14) +
    pitch * 26;
  state.lanternLagX += (targetLagX - state.lanternLagX) * (1 - Math.pow(0.0006, dt));
  state.lanternLagY += (targetLagY - state.lanternLagY) * (1 - Math.pow(0.0004, dt));

  // Cemetery periodic sheet lightning
  if (theme.biome === 'CEMETERY') {
    if (t >= state.nextLightningAt) {
      state.lightningAlpha = 0.85;
      state.nextLightningAt = t + 7.5 + hash2d(Math.floor(t), 9, 13) * 9.5;
    } else {
      state.lightningAlpha *= Math.pow(0.015, dt);
      if (state.lightningAlpha < 0.01) state.lightningAlpha = 0;
    }
  } else {
    state.lightningAlpha = 0;
  }

  const bobYFull =
    (cam.bobOffsetY !== undefined ? cam.bobOffsetY : Math.sin(cam.stepBob * Math.PI) * 9.5) +
    Math.sin(state.swayPhase * 0.9) * 1.1;
  const bobYBuf = (bobYFull / 720) * BUF_H;
  const pitchBuf = pitch * BUF_H;
  const pitchFull = pitch * 720;
  const bumpImpulse = Math.sin(cam.bumpOffset * Math.PI) * 0.14 * cam.bumpOffset;
  const camX = cam.x + cam.bumpDirX * bumpImpulse;
  const camY = cam.y + cam.bumpDirY * bumpImpulse;
  const camAngle = cam.angle;

  const dirX = Math.cos(camAngle);
  const dirY = Math.sin(camAngle);
  const planeX = -dirY * FOV_SCALE;
  const planeY = dirX * FOV_SCALE;

  const halfHBuf = BUF_H * 0.5 + bobYBuf + pitchBuf;
  const horizonRow = Math.max(0, Math.min(BUF_H, Math.floor(halfHBuf)));
  const posZ = 0.5 * BUF_H;

  const texSet = getTextureSet(theme);
  const u32 = state.u32;
  const zBuffer = state.zBuffer;
  const mapH = grid.length;
  const mapW = grid[0].length;

  // Assemble active nearby point lights
  const flicker = 1 + Math.sin(t * 7.3) * 0.045 + Math.sin(t * 17.7) * 0.025;
  const allLights: DynamicLight[] = [];

  const wrapRel = (d: number, size: number) => {
    if (!theme.wrapAround) return d;
    let r = d % size;
    if (r > size * 0.5) r -= size;
    else if (r < -size * 0.5) r += size;
    return r;
  };

  if (!theme.megastructure) {
    for (let i = 0; i < state.staticLights.length; i++) {
      const sl = state.staticLights[i];
      const d2 = (sl.x - camX) ** 2 + (sl.y - camY) ** 2;
      if (d2 < 85) {
        allLights.push({
          ...sl,
          intensity: sl.intensity * (0.92 + 0.08 * Math.sin(t * 8.1 + sl.x * 2.3 + sl.y * 1.7)),
        });
      }
    }
  } else {
    // Embedded bulkhead, CRT terminal, and floodlight slit point lights
    for (let i = 0; i < state.staticLights.length; i++) {
      const sl = state.staticLights[i];
      const dx = wrapRel(sl.x - camX, mapW);
      const dy = wrapRel(sl.y - camY, mapH);
      if (dx * dx + dy * dy < 140) {
        allLights.push({
          ...sl,
          x: camX + dx,
          y: camY + dy,
        });
      }
    }
    // Faint crimson survey pylon beacons in the Megastructure
    for (const sc of layout.scenery || []) {
      if (sc.kind !== 'SIGNAL_PYLON') continue;
      const dx = wrapRel(sc.x + 0.5 - camX, mapW);
      const dy = wrapRel(sc.y + 0.5 - camY, mapH);
      if (dx * dx + dy * dy < 160) {
        const pulse = 0.45 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(t * 1.9 + sc.x * 1.3 + sc.y * 0.7), 2);
        allLights.push({
          x: camX + dx,
          y: camY + dy,
          r: 0.92,
          g: 0.16,
          b: 0.18,
          radius: 4.6,
          invRadiusSq: 1 / (4.6 * 4.6),
          intensity: 0.58 * pulse,
        });
      }
    }
  }

  // Exit portal / bulkhead beacon light
  if (layout.exit.x >= 0 && layout.exit.y >= 0) {
    const [pr, pg, pb] = parseCsvRgb(theme.portalGlowRgb, [220, 210, 195]);
    const edx = wrapRel(layout.exit.x + 0.5 - camX, mapW);
    const edy = wrapRel(layout.exit.y + 0.5 - camY, mapH);
    if (edx * edx + edy * edy < (theme.megastructure ? 180 : 110)) {
      allLights.push({
        x: camX + edx,
        y: camY + edy,
        r: pr / 255,
        g: pg / 255,
        b: pb / 255,
        radius: theme.megastructure ? 5.6 : 4.8,
        invRadiusSq: 1 / ((theme.megastructure ? 5.6 : 4.8) ** 2),
        intensity: (theme.megastructure ? 0.72 : 0.92) * (0.94 + 0.06 * Math.sin(t * 4.2)),
      });
    }
  }

  // Active shrines
  for (const sh of layout.shrines || []) {
    if (usedShrineIds.has(sh.id)) continue;
    const sx = sh.x + 0.5;
    const sy = sh.y + 0.5;
    if ((sx - camX) ** 2 + (sy - camY) ** 2 > 90) continue;
    const isWayfinder = sh.kind === 'WAYFINDER_BRAZIER';
    allLights.push({
      x: sx,
      y: sy,
      r: isWayfinder ? 0.32 : 1.0,
      g: isWayfinder ? 0.78 : 0.76,
      b: isWayfinder ? 1.0 : 0.28,
      radius: 4.0,
      invRadiusSq: 1 / 16,
      intensity: 0.88 * flicker,
    });
  }

  // Keep closest 8 lights (4 in liteMode)
  allLights.sort(
    (a, b) =>
      (a.x - camX) ** 2 + (a.y - camY) ** 2 - ((b.x - camX) ** 2 + (b.y - camY) ** 2)
  );
  const activeLights = allLights.slice(0, liteMode ? 4 : 8);
  const numLights = activeLights.length;

  // Lantern tint per biome
  let lanR = 1.08;
  let lanG = 0.93;
  let lanB = 0.75;
  let fogR = 9;
  let fogG = 9;
  let fogB = 11;
  let baseAmbient = 0.14;
  let fogDensity = 0.24;

  if (theme.biome === 'FOREST') {
    lanR = 0.86;
    lanG = 1.06;
    lanB = 0.88;
    fogR = 4;
    fogG = 11;
    fogB = 8;
    baseAmbient = 0.15;
    fogDensity = 0.26;
  } else if (theme.biome === 'CEMETERY') {
    lanR = 0.86;
    lanG = 0.94;
    lanB = 1.12;
    fogR = 9;
    fogG = 13;
    fogB = 22;
    baseAmbient = 0.20 + state.lightningAlpha * 0.36;
    fogDensity = 0.18;
  } else if (theme.biome === 'FLESH') {
    lanR = 1.12;
    lanG = 0.78;
    lanB = 0.78;
    fogR = 14;
    fogG = 4;
    fogB = 6;
    baseAmbient = 0.16;
    fogDensity = 0.24;
  } else if (theme.megastructure) {
    lanR = 0.74;
    lanG = 0.83;
    lanB = 0.94;
    fogR = 23;
    fogG = 28;
    fogB = 34;
    baseAmbient = 0.21;
    fogDensity = theme.megaFogDensity ?? 0.105;
  } else if (theme.isBossSanctum) {
    const [tr, tg, tb] = parseHexRgb(theme.trimHex);
    lanR = 0.82 + (tr / 255) * 0.32;
    lanG = 0.80 + (tg / 255) * 0.28;
    lanB = 0.76 + (tb / 255) * 0.26;
    const [vr, vg, vb] = parseHexRgb(theme.voidColor);
    fogR = vr;
    fogG = vg;
    fogB = vb;
    baseAmbient = 0.22;
    fogDensity = 0.19;
  }

  const lanX = camX + dirX * 0.18;
  const lanY = camY + dirY * 0.18;
  const stalkerDim =
    theme.megastructure && stalker?.active && stalker.phase === 'CHASE'
      ? 1 - Math.min(0.42, stalker.agitation * 0.38)
      : 1;
  const lanStrength = theme.megastructure
    ? 0.68 * stalkerDim * (0.98 + 0.02 * Math.sin(t * 27.3))
    : 1.05 * flicker;

  // ==========================================================================
  // PASS 1A: SKYBOX (OPEN SKY) OR PERSPECTIVE CEILINGCASTING + FLOORCASTING
  // ==========================================================================
  const rayDirX0 = dirX - planeX;
  const rayDirY0 = dirY - planeY;
  const rayDirX1 = dirX + planeX;
  const rayDirY1 = dirY + planeY;
  const invBufW = 1 / BUF_W;
  if (theme.megastructure) {
    fogDensity = theme.megaFogDensity ?? 0.105;
  }

  if (theme.openSky && theme.megastructure) {
    const [ctR, ctG, ctB] = parseHexRgb(theme.ceilTop);
    const [cbR, cbG, cbB] = parseHexRgb(theme.ceilBottom);
    const twoPi = Math.PI * 2;
    const mStyle = theme.megaStyle ?? 'SUMP';
    const farTop = new Int16Array(BUF_W);
    const midPier = new Uint8Array(BUF_W);
    const trussCut = new Uint8Array(BUF_W);
    const cableCol = new Uint8Array(BUF_W);
    const beaconCol = new Uint8Array(BUF_W);

    const pierFreq = mStyle === 'TRENCH' ? 14 : mStyle === 'GALLERY' ? 8 : mStyle === 'ABYSS' ? 12 : 10;
    const pierW = mStyle === 'TRENCH' ? 0.23 : mStyle === 'GALLERY' ? 0.20 : mStyle === 'ABYSS' ? 0.11 : 0.17;
    const styleSeed = mStyle === 'SUMP' ? 911 : mStyle === 'TRENCH' ? 937 : mStyle === 'GALLERY' ? 967 : 991;

    for (let x = 0; x < BUF_W; x++) {
      let az = (camAngle + (x * invBufW - 0.5) * 1.35) % twoPi;
      if (az < 0) az += twoPi;
      const u = az / twoPi;

      const farSec = Math.floor(u * 48);
      const farH = hash2d(farSec, 17, styleSeed);
      const farBlock =
        mStyle === 'GALLERY'
          ? (farH > 0.45 ? 0.30 + farH * 0.44 : 0.16 + farH * 0.14)
          : farH > 0.38
            ? 0.24 + farH * 0.52
            : 0.08 + farH * 0.18;
      farTop[x] = Math.max(0, Math.floor(horizonRow - farBlock * BUF_H * 0.62));

      const pierPhase = (u * pierFreq) % 1;
      midPier[x] = pierPhase < pierW ? (pierPhase < 0.03 || pierPhase > pierW - 0.03 ? 2 : 1) : 0;

      const trussPhase = (u * 72) % 1;
      trussCut[x] = trussPhase > 0.28 && trussPhase < 0.72 ? 1 : 0;

      cableCol[x] = mStyle === 'ABYSS' && ((u * 36) % 1) < 0.028 ? 1 : 0;

      const bSec = Math.floor(u * 24);
      const bFrac = (u * 24) - bSec;
      beaconCol[x] = bSec % 3 === 0 && bFrac > 0.48 && bFrac < 0.52 ? 1 : 0;
    }

    const b1Top = Math.floor(horizonRow - BUF_H * (mStyle === 'TRENCH' ? 0.48 : mStyle === 'GALLERY' ? 0.42 : 0.44));
    const b1Bot = Math.floor(horizonRow - BUF_H * (mStyle === 'TRENCH' ? 0.39 : mStyle === 'GALLERY' ? 0.37 : 0.36));
    const b2Top = Math.floor(horizonRow - BUF_H * (mStyle === 'TRENCH' ? 0.26 : 0.22));
    const b2Bot = Math.floor(horizonRow - BUF_H * (mStyle === 'TRENCH' ? 0.20 : 0.185));
    const beaconRow = b1Bot - 1;
    const beaconPulse = 0.55 + 0.45 * Math.sin(t * 1.6);

    for (let y = 0; y < horizonRow; y++) {
      const skyElev = (horizonRow - y) / Math.max(1, BUF_H * 0.56);
      const gradT = Math.max(0, Math.min(1, 1 - skyElev));
      const baseR = ctR + (cbR - ctR) * gradT;
      const baseG = ctG + (cbG - ctG) * gradT;
      const baseB = ctB + (cbB - ctB) * gradT;
      const mistFade = Math.pow(gradT, 2.2);
      const inB1 = y >= b1Top && y <= b1Bot;
      const inB1Hole = y > b1Top + 3 && y < b1Bot - 3;
      const inB2 = y >= b2Top && y <= b2Bot;
      const isBeaconY = y === beaconRow;
      const rowOff = y * BUF_W;
      const bayerRow = (y & 3) * 4;

      for (let x = 0; x < BUF_W; x++) {
        let r = baseR;
        let g = baseG;
        let b = baseB;

        if (y >= farTop[x]) {
          const s = 0.76 + mistFade * 0.18;
          r *= s;
          g *= s;
          b *= s;
        }
        if (inB2) {
          r *= 0.68;
          g *= 0.69;
          b *= 0.71;
        }
        if (cableCol[x]) {
          const ck = 0.44 + mistFade * 0.42;
          r *= ck;
          g *= ck;
          b *= ck;
        }
        const mp = midPier[x];
        if (mp > 0) {
          const ps = mp === 2 ? 0.50 : 0.60;
          const k = ps + mistFade * (1 - ps) * 0.58;
          r *= k;
          g *= k;
          b *= k;
        }
        if (inB1 && !(inB1Hole && trussCut[x])) {
          r = 10 + mistFade * 14;
          g = 12 + mistFade * 16;
          b = 15 + mistFade * 19;
        }
        if (isBeaconY && beaconCol[x]) {
          if (mStyle === 'GALLERY') {
            r = 196 * beaconPulse;
            g = 212 * beaconPulse;
            b = 228 * beaconPulse;
          } else {
            r = 148 * beaconPulse;
            g = 28 * beaconPulse;
            b = 30 * beaconPulse;
          }
        }

        const dither = BAYER_4X4[bayerRow + (x & 3)] * 0.55;
        u32[rowOff + x] = packRgba(r + dither, g + dither, b + dither);
      }
    }
  } else if (theme.openSky) {
    const [ctR, ctG, ctB] = parseHexRgb(theme.ceilTop);
    const [cbR, cbG, cbB] = parseHexRgb(theme.ceilBottom);
    const flashBoost = state.lightningAlpha * 145;
    const ridgeColor = packRgba(
      8 + state.lightningAlpha * 18,
      11 + state.lightningAlpha * 24,
      18 + state.lightningAlpha * 34
    );

    const { skySinA, skyCosA, skySinB, skyCosB, skyRidge, skyStars } = state;
    const tCloudA = t * 0.08;
    const tCloudB = -t * 0.05;
    const ridgeScale = BUF_H / 270;
    for (let x = 0; x < BUF_W; x++) {
      const az = camAngle + (x * invBufW - 0.5) * 1.35;
      const a1 = az * 4.5 + tCloudA;
      const a2 = az * 9.0 + tCloudB;
      skySinA[x] = Math.sin(a1);
      skyCosA[x] = Math.cos(a1);
      skySinB[x] = Math.sin(a2);
      skyCosB[x] = Math.cos(a2);
      skyRidge[x] =
        ((8 +
          Math.sin(az * 14) * 4 +
          Math.sin(az * 37) * 3 +
          (Math.sin(az * 7) > 0.82 ? 12 : 0)) *
          ridgeScale) |
        0;
    }

    for (let y = 0; y < horizonRow; y++) {
      const skyElev = (horizonRow - y) / Math.max(1, BUF_H * 0.54);
      const gradT = Math.max(0, Math.min(1, 1 - skyElev));
      const baseR = ctR + (cbR - ctR) * gradT + flashBoost * (1 - gradT * 0.4);
      const baseG = ctG + (cbG - ctG) * gradT + flashBoost * (1 - gradT * 0.35);
      const baseB = ctB + (cbB - ctB) * gradT + flashBoost * 1.15;
      const rowOff = y * BUF_W;
      const bayerRow = (y & 3) * 4;
      const allowCloud = y < horizonRow - 14;
      const wy = y - halfHBuf;
      const sinY1 = Math.sin(wy * 0.036);
      const cosY1 = Math.cos(wy * 0.036);
      const sinY2 = Math.sin(wy * 0.072);
      const cosY2 = Math.cos(wy * 0.072);

      for (let x = 0; x < BUF_W; x++) {
        if (y >= horizonRow - skyRidge[x]) {
          u32[rowOff + x] = ridgeColor;
          continue;
        }
        let cloudShade = 0;
        if (allowCloud) {
          const cloud =
            (skySinA[x] * cosY1 + skyCosA[x] * sinY1) * 0.5 +
            (skyCosB[x] * cosY2 - skySinB[x] * sinY2) * 0.35;
          if (cloud > 0.22) cloudShade = -12;
        }
        const dither = BAYER_4X4[bayerRow + (x & 3)] * 0.6;
        u32[rowOff + x] = packRgba(
          baseR + cloudShade + dither,
          baseG + cloudShade + dither,
          baseB + cloudShade + dither
        );
      }
    }

    // Fast projected starfield anchored to pitch-shifted world horizon
    for (let s = 0; s < skyStars.length; s++) {
      const st = skyStars[s];
      const diff = normalizeAngleDiff(st.az, camAngle);
      if (Math.abs(diff) > 0.68) continue;
      const sx = Math.floor((diff / 1.35 + 0.5) * BUF_W);
      const sy = Math.floor(halfHBuf - (0.08 + st.yNorm * 1.25) * (BUF_H * 0.5));
      if (sx >= 0 && sx < BUF_W && sy >= 0 && sy < horizonRow - skyRidge[sx]) {
        u32[sy * BUF_W + sx] = packRgba(st.bright - 10, st.bright, Math.min(255, st.bright + 18));
      }
    }

    // Directional pale moon with craters & halo (scales cleanly with buffer & pitch)
    const moonWorldAngle = -Math.PI * 0.38;
    const moonDiff = normalizeAngleDiff(moonWorldAngle, camAngle);
    const halfFovRad = Math.atan(FOV_SCALE);
    if (Math.abs(moonDiff) < halfFovRad * 1.45) {
      const moonCx = BUF_W * 0.5 + (Math.tan(moonDiff) / FOV_SCALE) * (BUF_W * 0.5);
      const moonCy = halfHBuf - BUF_H * 0.34;
      const haloR = (54 * BUF_H) / 270;
      const moonR = (11 * BUF_H) / 270;
      const minX = Math.max(0, Math.floor(moonCx - haloR));
      const maxX = Math.min(BUF_W - 1, Math.ceil(moonCx + haloR));
      const minY = Math.max(0, Math.floor(moonCy - haloR));
      const maxY = Math.min(horizonRow - 1, Math.ceil(moonCy + haloR));

      for (let y = minY; y <= maxY; y++) {
        const dy = y - moonCy;
        const rowOff = y * BUF_W;
        const bayerRow = (y & 3) * 4;
        for (let x = minX; x <= maxX; x++) {
          const dx = x - moonCx;
          const dist = Math.hypot(dx, dy);
          if (dist > haloR) continue;
          const idx = rowOff + x;
          if (dist <= moonR) {
            const crater = hash2d((dx + 15) | 0, (dy + 15) | 0, 701) > 0.78 ? -24 : 0;
            const limb = 1 - (dist / moonR) * 0.18;
            u32[idx] = packRgba(
              236 * limb + crater,
              242 * limb + crater,
              250 * limb + crater
            );
          } else {
            const falloff = Math.pow(1 - (dist - moonR) / (haloR - moonR), 2.3) * 0.45;
            const cur = u32[idx];
            const cr = cur & 0xff;
            const cg = (cur >> 8) & 0xff;
            const cb = (cur >> 16) & 0xff;
            const dither = BAYER_4X4[bayerRow + (x & 3)] * 0.5;
            u32[idx] = packRgba(
              cr + (210 - cr) * falloff + dither,
              cg + (222 - cg) * falloff + dither,
              cb + (242 - cb) * falloff + dither
            );
          }
        }
      }
    }
  } else {
    // Perspective Ceilingcasting for enclosed biomes (dynamically matches wallHeightScale & pitch)
    const ceilTex = texSet.ceil;
    const ceilHeightAboveEye = Math.max(0.25, theme.wallHeightScale - 0.5);
    const ceilPosZ = ceilHeightAboveEye * BUF_H;
    const ceilFogScale = theme.wallHeightScale > 1.2 ? 0.72 : 1.15;
    for (let y = 0; y < horizonRow; y++) {
      const p = halfHBuf - y;
      const rowDist = p > 0.5 ? ceilPosZ / p : 20;
      const stepX = (rowDist * (rayDirX1 - rayDirX0)) * invBufW;
      const stepY = (rowDist * (rayDirY1 - rayDirY0)) * invBufW;
      let cx = camX + rowDist * rayDirX0;
      let cy = camY + rowDist * rayDirY0;

      const fogMix = Math.min(1, 1 - 1 / (1 + rowDist * fogDensity * ceilFogScale));
      const lanFalloff = lanStrength / (1 + rowDist * rowDist * 0.19);
      const rowOff = y * BUF_W;
      const bayerRow = (y & 3) * 4;

      const baseLr = baseAmbient + lanFalloff * lanR * 0.72;
      const baseLg = baseAmbient + lanFalloff * lanG * 0.72;
      const baseLb = baseAmbient + lanFalloff * lanB * 0.72;
      const doLights = numLights > 0 && fogMix < 0.92;
      let lr = baseLr;
      let lg = baseLg;
      let lb = baseLb;

      for (let x = 0; x < BUF_W; x++) {
        const tx = ((cx * TEX_SIZE) | 0) & TEX_MASK;
        const ty = ((cy * TEX_SIZE) | 0) & TEX_MASK;
        const tidx = (ty << 7) | tx;

        if ((x & 3) === 0) {
          lr = baseLr;
          lg = baseLg;
          lb = baseLb;
          if (doLights) {
            for (let l = 0; l < numLights; l++) {
              const lt = activeLights[l];
              const dx = cx - lt.x;
              const dy = cy - lt.y;
              const d2 = dx * dx + dy * dy;
              if (d2 * lt.invRadiusSq < 1) {
                const att = (1 - d2 * lt.invRadiusSq) * lt.intensity * 0.75;
                lr += lt.r * att;
                lg += lt.g * att;
                lb += lt.b * att;
              }
            }
          }
        }

        const em = ceilTex.emissive[tidx] * (1 / 255);
        const cr = ceilTex.r[tidx] * (lr + em);
        const cg = ceilTex.g[tidx] * (lg + em);
        const cb = ceilTex.b[tidx] * (lb + em);
        const dither = BAYER_4X4[bayerRow + (x & 3)] * 0.7;

        u32[rowOff + x] = packRgba(
          cr + (fogR - cr) * fogMix + dither,
          cg + (fogG - cg) * fogMix + dither,
          cb + (fogB - cb) * fogMix + dither
        );

        cx += stepX;
        cy += stepY;
      }
    }
  }

  // Perspective Floorcasting (skipped when Megastructure 2.5D heightmap DDA handles floor/steps/pits)
  const floorTex = texSet.floor;
  const isFlesh = theme.biome === 'FLESH';
  const floorHGrid = theme.megastructure && layout.floorH ? layout.floorH : null;
  const eyeZ = cam.eyeZ ?? 0.5;
  if (!floorHGrid) for (let y = horizonRow; y < BUF_H; y++) {
    const p = y - halfHBuf;
    const rowDist = p > 0.5 ? posZ / p : 16;
    const stepX = (rowDist * (rayDirX1 - rayDirX0)) * invBufW;
    const stepY = (rowDist * (rayDirY1 - rayDirY0)) * invBufW;
    let fx = camX + rowDist * rayDirX0;
    let fy = camY + rowDist * rayDirY0;

    const fogMix = Math.min(1, 1 - 1 / (1 + rowDist * fogDensity));
    const lanFalloff = lanStrength / (1 + rowDist * rowDist * 0.16);
    const rowOff = y * BUF_W;
    const bayerRow = (y & 3) * 4;

    const baseLr = baseAmbient + lanFalloff * lanR;
    const baseLg = baseAmbient + lanFalloff * lanG;
    const baseLb = baseAmbient + lanFalloff * lanB;
    const doLights = numLights > 0 && fogMix < 0.92;
    let lr = baseLr;
    let lg = baseLg;
    let lb = baseLb;

    for (let x = 0; x < BUF_W; x++) {
      const ripple = isFlesh ? fastSin(t * 2.2 + fx * 3.1 + fy * 2.7) * 0.025 : 0;
      const tx = (((fx + ripple) * TEX_SIZE) | 0) & TEX_MASK;
      const ty = (((fy - ripple) * TEX_SIZE) | 0) & TEX_MASK;
      const tidx = (ty << 7) | tx;

      if ((x & 3) === 0) {
        lr = baseLr;
        lg = baseLg;
        lb = baseLb;
        if (doLights) {
          for (let l = 0; l < numLights; l++) {
            const lt = activeLights[l];
            const dx = fx - lt.x;
            const dy = fy - lt.y;
            const d2 = dx * dx + dy * dy;
            if (d2 * lt.invRadiusSq < 1) {
              const att = (1 - d2 * lt.invRadiusSq) * lt.intensity;
              lr += lt.r * att;
              lg += lt.g * att;
              lb += lt.b * att;
            }
          }
        }
      }

      // Wet puddle reflection shimmer (reflects lantern/moonlight/point lights)
      const spec = floorTex.spec[tidx];
      let specBoost = 0;
      if (spec > 100 && rowDist < 7.5) {
        const shimmer = 0.65 + 0.35 * fastSin(t * 3.2 + fx * 9 + fy * 7);
        specBoost = (spec / 255) * shimmer * (theme.openSky ? 0.55 + state.lightningAlpha * 0.9 : 0.42);
      }

      const em = floorTex.emissive[tidx] * (1 / 255);
      const fr = floorTex.r[tidx] * (lr + em + specBoost * lanR);
      const fg = floorTex.g[tidx] * (lg + em + specBoost * lanG);
      const fb = floorTex.b[tidx] * (lb + em + specBoost * lanB);
      const dither = BAYER_4X4[bayerRow + (x & 3)] * 0.7;

      u32[rowOff + x] = packRgba(
        fr + (fogR - fr) * fogMix + dither,
        fg + (fogG - fg) * fogMix + dither,
        fb + (fogB - fb) * fogMix + dither
      );

      fx += stepX;
      fy += stepY;
    }
  }

  // ==========================================================================
  // PASS 1B: TEXTURED DDA RAYCASTER (WITH 2.5D HEIGHTMAP VERTICALITY FOR MEGASTRUCTURE)
  // ==========================================================================
  const maxHits = theme.openSky && !theme.megastructure ? 3 : 1;
  const maxDdaSteps = theme.megastructure ? 48 : 42;

  if (floorHGrid) {
    const ceilHGrid = layout.ceilH || null;
    const ceilTopGrid = layout.ceilTopH || null;
    const wallHGrid = layout.wallH || null;
    const soffitTex = texSet.soffit || texSet.wallA;

    const getFloorHAt = (gx: number, gy: number) => {
      const wx = ((gx % mapW) + mapW) % mapW;
      const wy = ((gy % mapH) + mapH) % mapH;
      return floorHGrid[wy][wx];
    };
    const getCeilHAt = (gx: number, gy: number) => {
      if (!ceilHGrid) return 99;
      const wx = ((gx % mapW) + mapW) % mapW;
      const wy = ((gy % mapH) + mapH) % mapH;
      return ceilHGrid[wy][wx];
    };
    const getCeilTopAt = (gx: number, gy: number) => {
      if (!ceilTopGrid) return 99;
      const wx = ((gx % mapW) + mapW) % mapW;
      const wy = ((gy % mapH) + mapH) % mapH;
      return ceilTopGrid[wy][wx];
    };

    const pitFogR = (fogR * 0.52) | 0;
    const pitFogG = (fogG * 0.55) | 0;
    const pitFogB = (fogB * 0.62) | 0;
    const zBufferLowDist = state.zBufferLowDist;
    const zBufferLowY = state.zBufferLowY;

    // Three-zone visual acuity curve: razor-crisp foreground, flat mid-ground silhouettes, slate far haze
    const evalAcuity = (d: number) => {
      if (d <= 4.5) return { horizFog: (d / 4.5) * 0.14, flatMix: 0 };
      if (d <= 13.5) {
        const mt = (d - 4.5) * (1 / 9.0);
        return { horizFog: 0.14 + mt * 0.54, flatMix: mt * 0.68 };
      }
      return {
        horizFog: Math.min(1, 0.68 + (1 - Math.exp(-(d - 13.5) * fogDensity * 1.4)) * 0.32),
        flatMix: 0.68,
      };
    };

    const beamEnter = new Float32Array(4);
    const beamExit = new Float32Array(4);
    const beamCeilH = new Float32Array(4);
    const beamTopH = new Float32Array(4);
    const beamClipTop = new Int16Array(4);
    const beamClipBot = new Int16Array(4);
    const beamInside = new Uint8Array(4);

    for (let i = 0; i < BUF_W; i++) {
      const cameraX = (2 * i) * invBufW - 1;
      const rayDirX = dirX + planeX * cameraX;
      const rayDirY = dirY + planeY * cameraX;

      let mapX = Math.floor(camX);
      let mapY = Math.floor(camY);

      const deltaDistX = Math.abs(rayDirX) < 1e-6 ? 1e6 : Math.abs(1 / rayDirX);
      const deltaDistY = Math.abs(rayDirY) < 1e-6 ? 1e6 : Math.abs(1 / rayDirY);

      let stepX = 0;
      let sideDistX = 0;
      if (rayDirX < 0) {
        stepX = -1;
        sideDistX = (camX - mapX) * deltaDistX;
      } else {
        stepX = 1;
        sideDistX = (mapX + 1.0 - camX) * deltaDistX;
      }

      let stepY = 0;
      let sideDistY = 0;
      if (rayDirY < 0) {
        stepY = -1;
        sideDistY = (camY - mapY) * deltaDistY;
      } else {
        stepY = 1;
        sideDistY = (mapY + 1.0 - camY) * deltaDistY;
      }

      let yClipTop = 0;
      let yClipBottom = BUF_H - 1;
      let curH = getFloorHAt(mapX, mapY);
      let curCeilH = getCeilHAt(mapX, mapY);
      let curCeilTop = getCeilTopAt(mapX, mapY);
      let hitWallDist = 48;
      zBufferLowDist[i] = 999;
      zBufferLowY[i] = BUF_H;

      let beamCount = 0;
      let openBeamIdx = -1;
      if (curCeilH < 50 && curCeilTop < 50) {
        beamEnter[0] = 0.08;
        beamExit[0] = 48;
        beamCeilH[0] = curCeilH;
        beamTopH[0] = curCeilTop;
        beamClipTop[0] = 0;
        beamClipBot[0] = BUF_H - 1;
        beamInside[0] = 1;
        beamCount = 1;
        openBeamIdx = 0;
      }

      for (let guard = 0; guard < maxDdaSteps && yClipTop <= yClipBottom; guard++) {
        let side = 0;
        let nextDist = 0;
        if (sideDistX < sideDistY) {
          nextDist = Math.max(0.08, sideDistX);
          sideDistX += deltaDistX;
          mapX += stepX;
          side = 0;
        } else {
          nextDist = Math.max(0.08, sideDistY);
          sideDistY += deltaDistY;
          mapY += stepY;
          side = 1;
        }

        // 1. Draw walkable floor span of the cell we are exiting (curH)
        if (curH > -5.5 && eyeZ > curH + 0.01) {
          const yFar = Math.floor(halfHBuf + ((eyeZ - curH) * BUF_H) / nextDist);
          const yTop = Math.max(yClipTop, Math.ceil(halfHBuf) + 1, yFar);
          if (yTop <= yClipBottom) {
            const hDiff = eyeZ - curH;
            const elevShade = curH < -0.5 ? 0.84 : curH > 0.5 ? 1.08 : 1.0;
            let lr = 0;
            let lg = 0;
            let lb = 0;
            for (let y = yClipBottom; y >= yTop; y--) {
              const p = y - halfHBuf;
              const rowDist = p > 0.5 ? (hDiff * BUF_H) / p : 48;
              const fx = camX + rayDirX * rowDist;
              const fy = camY + rayDirY * rowDist;
              const tx = ((fx * TEX_SIZE) | 0) & TEX_MASK;
              const ty = ((fy * TEX_SIZE) | 0) & TEX_MASK;
              const tidx = (ty << 7) | tx;

              const { horizFog, flatMix } = evalAcuity(rowDist);
              if (((y & 3) === 0) || y === yClipBottom) {
                const lanFalloff = lanStrength / (1 + rowDist * rowDist * 0.16);
                lr = (baseAmbient + lanFalloff * lanR) * elevShade;
                lg = (baseAmbient + lanFalloff * lanG) * elevShade;
                lb = (baseAmbient + lanFalloff * lanB) * elevShade;
                if (numLights > 0 && horizFog < 0.90) {
                  for (let l = 0; l < numLights; l++) {
                    const lt = activeLights[l];
                    const ldx = fx - lt.x;
                    const ldy = fy - lt.y;
                    const d2 = ldx * ldx + ldy * ldy;
                    if (d2 * lt.invRadiusSq < 1) {
                      const att = (1 - d2 * lt.invRadiusSq) * lt.intensity;
                      lr += lt.r * att;
                      lg += lt.g * att;
                      lb += lt.b * att;
                    }
                  }
                }
              }

              const em = floorTex.emissive[tidx] * (1 / 255);
              let tr = floorTex.r[tidx];
              let tg = floorTex.g[tidx];
              let tb = floorTex.b[tidx];
              if (flatMix > 0 && em < 0.2) {
                tr += (74 - tr) * flatMix;
                tg += (79 - tg) * flatMix;
                tb += (86 - tb) * flatMix;
              }
              const fr = tr * (lr + em);
              const fg = tg * (lg + em);
              const fb = tb * (lb + em);
              const dither = BAYER_4X4[(y & 3) * 4 + (i & 3)] * 0.7;

              u32[y * BUF_W + i] = packRgba(
                fr + (fogR - fr) * horizFog + dither,
                fg + (fogG - fg) * horizFog + dither,
                fb + (fogB - fb) * horizFog + dither
              );
            }
            yClipBottom = yTop - 1;
          }
        }

        // 2. Draw enclosed ceiling soffit of cell we are exiting (when ceilTopH >= 50)
        if (curCeilH < 50 && curCeilTop >= 50 && curCeilH > eyeZ + 0.01 && yClipTop <= yClipBottom) {
          const yCeilFar = Math.ceil(halfHBuf + ((eyeZ - curCeilH) * BUF_H) / nextDist);
          const yCeilBot = Math.min(yClipBottom, Math.floor(halfHBuf) - 1, yCeilFar);
          if (yClipTop <= yCeilBot) {
            const cDiff = curCeilH - eyeZ;
            let lr = 0;
            let lg = 0;
            let lb = 0;
            for (let y = yClipTop; y <= yCeilBot; y++) {
              const p = halfHBuf - y;
              const rowDist = p > 0.5 ? (cDiff * BUF_H) / p : 48;
              const cx = camX + rayDirX * rowDist;
              const cy = camY + rayDirY * rowDist;
              const tx = ((cx * TEX_SIZE) | 0) & TEX_MASK;
              const ty = ((cy * TEX_SIZE) | 0) & TEX_MASK;
              const tidx = (ty << 7) | tx;

              const { horizFog, flatMix } = evalAcuity(rowDist);
              if (((y & 3) === 0) || y === yClipTop) {
                const lanFalloff = lanStrength / (1 + rowDist * rowDist * 0.18);
                lr = (baseAmbient * 0.85 + lanFalloff * lanR * 0.72);
                lg = (baseAmbient * 0.85 + lanFalloff * lanG * 0.72);
                lb = (baseAmbient * 0.85 + lanFalloff * lanB * 0.72);
                if (numLights > 0 && horizFog < 0.90) {
                  for (let l = 0; l < numLights; l++) {
                    const lt = activeLights[l];
                    const ldx = cx - lt.x;
                    const ldy = cy - lt.y;
                    const d2 = ldx * ldx + ldy * ldy;
                    if (d2 * lt.invRadiusSq < 1) {
                      const att = (1 - d2 * lt.invRadiusSq) * lt.intensity * 0.72;
                      lr += lt.r * att;
                      lg += lt.g * att;
                      lb += lt.b * att;
                    }
                  }
                }
              }

              let tr = soffitTex.r[tidx];
              let tg = soffitTex.g[tidx];
              let tb = soffitTex.b[tidx];
              if (flatMix > 0) {
                tr += (62 - tr) * flatMix;
                tg += (67 - tg) * flatMix;
                tb += (74 - tb) * flatMix;
              }
              const cr = tr * lr;
              const cg = tg * lg;
              const cb = tb * lb;
              const dither = BAYER_4X4[(y & 3) * 4 + (i & 3)] * 0.7;

              u32[y * BUF_W + i] = packRgba(
                cr + (fogR - cr) * horizFog + dither,
                cg + (fogG - cg) * horizFog + dither,
                cb + (fogB - cb) * horizFog + dither
              );
            }
            yClipTop = yCeilBot + 1;
          }
        }

        const wx = ((mapX % mapW) + mapW) % mapW;
        const wy = ((mapY % mapH) + mapH) % mapH;
        const cell = grid[wy][wx];

        // 3. Solid wall (1=monolith, 4=bulkhead, 5=obsWindow, 6=terminal, 7=relic, 8=stencil)
        if (isSolidDungeonTile(cell)) {
          if (openBeamIdx !== -1) {
            beamExit[openBeamIdx] = nextDist;
            openBeamIdx = -1;
          }
          const tileWallH = wallHGrid && wallHGrid[wy][wx] > 0 ? wallHGrid[wy][wx] : theme.wallHeightScale;
          const isLowWall = tileWallH < theme.wallHeightScale - 0.05;

          if (isLowWall && tileWallH <= curH + 0.01) {
            curH = tileWallH;
            continue;
          }

          const drawStartF = halfHBuf + ((eyeZ - tileWallH) * BUF_H) / nextDist;
          const drawStart = Math.max(yClipTop, Math.floor(drawStartF));
          const drawEnd = Math.min(BUF_H - 1, yClipBottom);

          if (drawStart <= drawEnd) {
            let wallX = side === 0 ? camY + nextDist * rayDirY : camX + nextDist * rayDirX;
            wallX -= Math.floor(wallX);
            const texX = Math.min(TEX_MASK, Math.max(0, (wallX * TEX_SIZE) | 0));

            const varHash = (((wx * 73856093) ^ (wy * 19349663)) >>> 8) & 7;
            let wallTex = texSet.wallA;
            if (varHash === 7) wallTex = texSet.wallC;
            else if (varHash === 5 || varHash === 6) wallTex = texSet.wallD;
            else if (varHash === 3 || varHash === 4) wallTex = texSet.wallB;

            let featTex: ProceduralTexture | null = null;
            if (cell === 4) featTex = texSet.bulkhead || null;
            else if (cell === 5) featTex = texSet.obsWindow || null;
            else if (cell === 6) featTex = texSet.terminal || null;
            else if (cell === 7) featTex = texSet.relic || null;
            else if (cell === 8) featTex = texSet.stencil || null;

            const sideShade = side === 1 ? 0.78 : 1.0;
            const cornerAo =
              wallX < 0.075
                ? 0.76 + (wallX / 0.075) * 0.24
                : wallX > 0.925
                  ? 0.76 + ((1 - wallX) / 0.075) * 0.24
                  : 1.0;
            const worldHitX = camX + rayDirX * nextDist;
            const worldHitY = camY + rayDirY * nextDist;
            const lanDx = worldHitX - lanX;
            const lanDy = worldHitY - lanY;
            const lanAtt = lanStrength / (1 + (lanDx * lanDx + lanDy * lanDy) * 0.17);
            let lr = (baseAmbient + lanAtt * lanR) * sideShade * cornerAo;
            let lg = (baseAmbient + lanAtt * lanG) * sideShade * cornerAo;
            let lb = (baseAmbient + lanAtt * lanB) * sideShade * cornerAo;

            const { horizFog, flatMix } = evalAcuity(nextDist);
            if (numLights > 0 && horizFog < 0.92) {
              for (let l = 0; l < numLights; l++) {
                const lt = activeLights[l];
                const ldx = worldHitX - lt.x;
                const ldy = worldHitY - lt.y;
                const d2 = ldx * ldx + ldy * ldy;
                if (d2 < lt.radius * lt.radius) {
                  const att = (1 - d2 * lt.invRadiusSq) * lt.intensity * sideShade;
                  lr += lt.r * att;
                  lg += lt.g * att;
                  lb += lt.b * att;
                }
              }
            }

            const doorBaseH = curH > -5.5 ? curH : 0.0;
            const rawFeatH = cell === 4 ? 1.42 : cell === 7 ? 1.85 : 1.38;
            const featH = Math.min(rawFeatH, Math.max(0.5, tileWallH - doorBaseH));

            for (let y = drawStart; y <= drawEnd; y++) {
              const worldZ = eyeZ - ((y - halfHBuf) * nextDist) / BUF_H;
              let tex = wallTex;
              let texY = 0;
              if (featTex && worldZ >= doorBaseH && worldZ <= doorBaseH + featH) {
                tex = featTex;
                const vNorm = 1 - (worldZ - doorBaseH) / featH;
                texY = Math.min(TEX_MASK, Math.max(0, (vNorm * TEX_SIZE) | 0));
              } else {
                const vTile = ((tileWallH - worldZ) * 0.5) * TEX_SIZE;
                texY = ((vTile | 0) & TEX_MASK);
              }
              const tidx = (texY << 7) | texX;
              const em = tex.emissive[tidx] * (1 / 255);
              let tr = tex.r[tidx];
              let tg = tex.g[tidx];
              let tb = tex.b[tidx];
              if (flatMix > 0 && em < 0.25) {
                tr += (76 - tr) * flatMix;
                tg += (81 - tg) * flatMix;
                tb += (88 - tb) * flatMix;
              }
              const pitShade = worldZ < -1.5 ? Math.max(0.28, 1 + (worldZ + 1.5) * 0.16) : 1.0;
              const wr = tr * (lr * pitShade + em);
              const wg = tg * (lg * pitShade + em);
              const wb = tb * (lb * pitShade + em);
              const dither = BAYER_4X4[(y & 3) * 4 + (i & 3)] * 0.7;

              const vertFog =
                worldZ > 3.6
                  ? Math.min(0.84, (worldZ - 3.6) / 8.2)
                  : worldZ < -2.0
                    ? Math.min(0.92, (-2.0 - worldZ) / 6.5)
                    : 0;
              const rawFog = 1 - (1 - horizFog) * (1 - vertFog);
              const effFog = em > 0.5 ? rawFog * 0.35 : rawFog;

              u32[y * BUF_W + i] = packRgba(
                wr + (fogR - wr) * effFog + dither,
                wg + (fogG - wg) * effFog + dither,
                wb + (fogB - wb) * effFog + dither
              );
            }
          }

          if (isLowWall) {
            if (nextDist < zBufferLowDist[i]) {
              zBufferLowDist[i] = nextDist;
              zBufferLowY[i] = Math.max(0, Math.floor(drawStartF));
            }
            yClipBottom = Math.min(yClipBottom, Math.floor(drawStartF) - 1);
            curH = tileWallH;
            curCeilH = 99;
            curCeilTop = 99;
            continue;
          }

          hitWallDist = nextDist;
          yClipBottom = -1;
          break;
        }

        // 4. Open cell — check overhead ceiling transitions & floating viaduct beams
        const nextCeilH = getCeilHAt(wx, wy);
        const nextCeilTop = getCeilTopAt(wx, wy);

        if (openBeamIdx !== -1 && (nextCeilH >= 50 || Math.abs(nextCeilH - beamCeilH[openBeamIdx]) > 0.05 || Math.abs(nextCeilTop - beamTopH[openBeamIdx]) > 0.05)) {
          beamExit[openBeamIdx] = nextDist;
          openBeamIdx = -1;
        }

        if (nextCeilH < 50 && nextCeilTop >= 50 && nextCeilH < curCeilH - 0.01) {
          const topRefH = curCeilH < 50 ? curCeilH : theme.wallHeightScale;
          const yDropTop = Math.max(yClipTop, Math.floor(halfHBuf + ((eyeZ - topRefH) * BUF_H) / nextDist));
          const yDropBot = Math.min(yClipBottom, Math.floor(halfHBuf + ((eyeZ - nextCeilH) * BUF_H) / nextDist));
          if (yDropTop <= yDropBot) {
            let wallX = side === 0 ? camY + nextDist * rayDirY : camX + nextDist * rayDirX;
            wallX -= Math.floor(wallX);
            const texX = Math.min(TEX_MASK, Math.max(0, (wallX * TEX_SIZE) | 0));
            const sideShade = side === 1 ? 0.76 : 0.96;
            const lanAtt = lanStrength / (1 + nextDist * nextDist * 0.17);
            const lr = (baseAmbient + lanAtt * lanR) * sideShade;
            const lg = (baseAmbient + lanAtt * lanG) * sideShade;
            const lb = (baseAmbient + lanAtt * lanB) * sideShade;
            const { horizFog, flatMix } = evalAcuity(nextDist);
            const hdrTex = texSet.wallA;

            for (let y = yDropTop; y <= yDropBot; y++) {
              const worldZ = eyeZ - ((y - halfHBuf) * nextDist) / BUF_H;
              const texY = (((topRefH - worldZ) * 0.5 * TEX_SIZE) | 0) & TEX_MASK;
              const tidx = (texY << 7) | texX;
              let tr = hdrTex.r[tidx];
              let tg = hdrTex.g[tidx];
              let tb = hdrTex.b[tidx];
              if (flatMix > 0) {
                tr += (74 - tr) * flatMix;
                tg += (79 - tg) * flatMix;
                tb += (86 - tb) * flatMix;
              }
              const wr = tr * lr;
              const wg = tg * lg;
              const wb = tb * lb;
              const dither = BAYER_4X4[(y & 3) * 4 + (i & 3)] * 0.7;
              u32[y * BUF_W + i] = packRgba(
                wr + (fogR - wr) * horizFog + dither,
                wg + (fogG - wg) * horizFog + dither,
                wb + (fogB - wb) * horizFog + dither
              );
            }
            yClipTop = Math.min(yClipBottom + 1, yDropBot + 1);
          }
        } else if (nextCeilH < 50 && nextCeilTop < 50 && openBeamIdx === -1 && beamCount < 4) {
          beamEnter[beamCount] = nextDist;
          beamExit[beamCount] = 48;
          beamCeilH[beamCount] = nextCeilH;
          beamTopH[beamCount] = nextCeilTop;
          beamClipTop[beamCount] = yClipTop;
          beamClipBot[beamCount] = yClipBottom;
          beamInside[beamCount] = 0;
          openBeamIdx = beamCount;
          beamCount++;
        }

        // 5. Open cell — vertical floor step riser (nextH > curH)
        const nextH = floorHGrid[wy][wx];
        if (nextH > curH + 0.01 && nextH > -5.5) {
          const yRiserTop = Math.floor(halfHBuf + ((eyeZ - nextH) * BUF_H) / nextDist);
          const drawStart = Math.max(yClipTop, yRiserTop);
          const drawEnd = Math.min(BUF_H - 1, yClipBottom);
          if (drawStart <= drawEnd) {
            let wallX = side === 0 ? camY + nextDist * rayDirY : camX + nextDist * rayDirX;
            wallX -= Math.floor(wallX);
            const texX = Math.min(TEX_MASK, Math.max(0, (wallX * TEX_SIZE) | 0));
            const riserTex = texSet.wallA;
            const sideShade = side === 1 ? 0.72 : 0.92;
            const lanAtt = lanStrength / (1 + nextDist * nextDist * 0.17);
            const lr = (baseAmbient + lanAtt * lanR) * sideShade;
            const lg = (baseAmbient + lanAtt * lanG) * sideShade;
            const lb = (baseAmbient + lanAtt * lanB) * sideShade;
            const { horizFog, flatMix } = evalAcuity(nextDist);

            for (let y = drawStart; y <= drawEnd; y++) {
              const worldZ = eyeZ - ((y - halfHBuf) * nextDist) / BUF_H;
              const isLip = y === drawStart && y === yRiserTop;
              const texY = (((nextH - worldZ) * TEX_SIZE) | 0) & TEX_MASK;
              const tidx = (texY << 7) | texX;
              let tr = riserTex.r[tidx];
              let tg = riserTex.g[tidx];
              let tb = riserTex.b[tidx];
              if (flatMix > 0) {
                tr += (74 - tr) * flatMix;
                tg += (79 - tg) * flatMix;
                tb += (86 - tb) * flatMix;
              }
              const lipBoost = isLip ? 1.38 : 1.0;
              const pitShade = worldZ < -1.5 ? Math.max(0.24, 1 + (worldZ + 1.5) * 0.18) : 1.0;
              const wr = tr * lr * lipBoost * pitShade;
              const wg = tg * lg * lipBoost * pitShade;
              const wb = tb * lb * lipBoost * pitShade;
              const dither = BAYER_4X4[(y & 3) * 4 + (i & 3)] * 0.7;

              u32[y * BUF_W + i] = packRgba(
                wr + (fogR - wr) * horizFog + dither,
                wg + (fogG - wg) * horizFog + dither,
                wb + (fogB - wb) * horizFog + dither
              );
            }
            if (nextH > eyeZ - 0.12 && nextDist < zBufferLowDist[i]) {
              zBufferLowDist[i] = nextDist;
              zBufferLowY[i] = Math.max(0, yRiserTop);
            }
            yClipBottom = drawStart - 1;
          }
        }
        curH = nextH;
        curCeilH = nextCeilH;
        curCeilTop = nextCeilTop;
      }

      // Abyssal pit void below horizon
      const abyssStart = Math.max(yClipTop, Math.ceil(halfHBuf) + 1, 0);
      for (let y = yClipBottom; y >= abyssStart; y--) {
        const depthT = Math.min(1, (y - halfHBuf) / Math.max(1, BUF_H - halfHBuf));
        const dither = BAYER_4X4[(y & 3) * 4 + (i & 3)] * 0.6;
        u32[y * BUF_W + i] = packRgba(
          fogR + (pitFogR - fogR) * depthT + dither,
          fogG + (pitFogG - fogG) * depthT + dither,
          fogB + (pitFogB - fogB) * depthT + dither
        );
      }

      // 6. Composite floating overhead viaduct beams & booth lintels (back to front)
      for (let b = beamCount - 1; b >= 0; b--) {
        const bTop = beamClipTop[b];
        const bBot = beamClipBot[b];
        if (bTop > bBot) continue;

        const dEnt = beamEnter[b];
        const dExt = beamExit[b];
        const cH = beamCeilH[b];
        const tH = beamTopH[b];
        const inside = beamInside[b] === 1;

        const yEntTop = Math.floor(halfHBuf + ((eyeZ - tH) * BUF_H) / dEnt);
        const yEntBot = Math.floor(halfHBuf + ((eyeZ - cH) * BUF_H) / dEnt);

        // Draw underside soffit first when camera eye is below beam soffit
        if (eyeZ < cH - 0.02) {
          const yFarCeil = Math.ceil(halfHBuf + ((eyeZ - cH) * BUF_H) / dExt);
          const sStart = Math.max(bTop, inside ? 0 : yEntBot + 1);
          const sEnd = Math.min(bBot, Math.floor(halfHBuf) - 1, yFarCeil);
          const cDiff = cH - eyeZ;
          for (let y = sStart; y <= sEnd; y++) {
            const p = halfHBuf - y;
            const rowDist = p > 0.5 ? (cDiff * BUF_H) / p : 48;
            const cx = camX + rayDirX * rowDist;
            const cy = camY + rayDirY * rowDist;
            const tx = ((cx * TEX_SIZE) | 0) & TEX_MASK;
            const ty = ((cy * TEX_SIZE) | 0) & TEX_MASK;
            const tidx = (ty << 7) | tx;
            const { horizFog, flatMix } = evalAcuity(rowDist);
            const lanFalloff = lanStrength / (1 + rowDist * rowDist * 0.18);
            const lr = baseAmbient * 0.8 + lanFalloff * lanR * 0.65;
            const lg = baseAmbient * 0.8 + lanFalloff * lanG * 0.65;
            const lb = baseAmbient * 0.8 + lanFalloff * lanB * 0.65;
            let tr = soffitTex.r[tidx];
            let tg = soffitTex.g[tidx];
            let tb = soffitTex.b[tidx];
            if (flatMix > 0) {
              tr += (60 - tr) * flatMix;
              tg += (65 - tg) * flatMix;
              tb += (72 - tb) * flatMix;
            }
            const cr = tr * lr;
            const cg = tg * lg;
            const cb = tb * lb;
            const dither = BAYER_4X4[(y & 3) * 4 + (i & 3)] * 0.7;
            u32[y * BUF_W + i] = packRgba(
              cr + (fogR - cr) * horizFog + dither,
              cg + (fogG - cg) * horizFog + dither,
              cb + (fogB - cb) * horizFog + dither
            );
          }
        }

        // Draw front vertical fascia when beam is in front of camera
        if (!inside && tH > cH) {
          const fStart = Math.max(bTop, yEntTop);
          const fEnd = Math.min(bBot, yEntBot);
          if (fStart <= fEnd) {
            const hx = camX + rayDirX * dEnt;
            const hy = camY + rayDirY * dEnt;
            const texX = (((hx + hy) * TEX_SIZE) | 0) & TEX_MASK;
            const lanAtt = lanStrength / (1 + dEnt * dEnt * 0.17);
            const lr = (baseAmbient + lanAtt * lanR) * 0.92;
            const lg = (baseAmbient + lanAtt * lanG) * 0.92;
            const lb = (baseAmbient + lanAtt * lanB) * 0.92;
            const { horizFog, flatMix } = evalAcuity(dEnt);
            const fasciaTex = texSet.wallB;
            for (let y = fStart; y <= fEnd; y++) {
              const worldZ = eyeZ - ((y - halfHBuf) * dEnt) / BUF_H;
              const texY = (((tH - worldZ) * 0.5 * TEX_SIZE) | 0) & TEX_MASK;
              const tidx = (texY << 7) | texX;
              const isEdge = y === fStart || y === fEnd;
              let tr = fasciaTex.r[tidx];
              let tg = fasciaTex.g[tidx];
              let tb = fasciaTex.b[tidx];
              if (flatMix > 0) {
                tr += (72 - tr) * flatMix;
                tg += (77 - tg) * flatMix;
                tb += (84 - tb) * flatMix;
              }
              const edgeMod = isEdge ? 0.74 : 1.0;
              const wr = tr * lr * edgeMod;
              const wg = tg * lg * edgeMod;
              const wb = tb * lb * edgeMod;
              const dither = BAYER_4X4[(y & 3) * 4 + (i & 3)] * 0.7;
              u32[y * BUF_W + i] = packRgba(
                wr + (fogR - wr) * horizFog + dither,
                wg + (fogG - wg) * horizFog + dither,
                wb + (fogB - wb) * horizFog + dither
              );
            }
          }
        }
      }

      zBuffer[i] = hitWallDist;
    }
  } else for (let i = 0; i < BUF_W; i++) {
    const cameraX = (2 * i) * invBufW - 1;
    const rayDirX = dirX + planeX * cameraX;
    const rayDirY = dirY + planeY * cameraX;

    let mapX = Math.floor(camX);
    let mapY = Math.floor(camY);

    const deltaDistX = Math.abs(rayDirX) < 1e-6 ? 1e6 : Math.abs(1 / rayDirX);
    const deltaDistY = Math.abs(rayDirY) < 1e-6 ? 1e6 : Math.abs(1 / rayDirY);

    let stepX = 0;
    let sideDistX = 0;
    if (rayDirX < 0) {
      stepX = -1;
      sideDistX = (camX - mapX) * deltaDistX;
    } else {
      stepX = 1;
      sideDistX = (mapX + 1.0 - camX) * deltaDistX;
    }

    let stepY = 0;
    let sideDistY = 0;
    if (rayDirY < 0) {
      stepY = -1;
      sideDistY = (camY - mapY) * deltaDistY;
    } else {
      stepY = 1;
      sideDistY = (mapY + 1.0 - camY) * deltaDistY;
    }

    const hits: Array<{ perpDist: number; side: number; mapX: number; mapY: number }> = [];
    let guard = 0;

    while (hits.length < maxHits && guard < maxDdaSteps) {
      guard++;
      let side = 0;
      if (sideDistX < sideDistY) {
        sideDistX += deltaDistX;
        mapX += stepX;
        side = 0;
      } else {
        sideDistY += deltaDistY;
        mapY += stepY;
        side = 1;
      }
      if (theme.wrapAround) {
        const wx = ((mapX % mapW) + mapW) % mapW;
        const wy = ((mapY % mapH) + mapH) % mapH;
        if (grid[wy][wx] === 1) {
          const perpDist = Math.max(
            0.12,
            side === 0 ? sideDistX - deltaDistX : sideDistY - deltaDistY
          );
          hits.push({ perpDist, side, mapX: wx, mapY: wy });
        }
      } else {
        if (mapY < 0 || mapY >= mapH || mapX < 0 || mapX >= mapW) {
          const perpDist = Math.max(
            0.12,
            side === 0 ? sideDistX - deltaDistX : sideDistY - deltaDistY
          );
          hits.push({ perpDist, side, mapX, mapY });
          break;
        }
        if (grid[mapY][mapX] === 1) {
          const perpDist = Math.max(
            0.12,
            side === 0 ? sideDistX - deltaDistX : sideDistY - deltaDistY
          );
          hits.push({ perpDist, side, mapX, mapY });
        }
      }
    }

    const primaryHit = hits[0] || { perpDist: theme.megastructure ? 48 : 16, side: 0, mapX, mapY };
    zBuffer[i] = primaryHit.perpDist;

    for (let hIdx = hits.length - 1; hIdx >= 0; hIdx--) {
      const hit = hits[hIdx];
      const perpWallDist = hit.perpDist;
      const side = hit.side;
      const hitX = hit.mapX;
      const hitY = hit.mapY;

      const fullLineHeight = BUF_H / perpWallDist;
      const floorLineY = halfHBuf + fullLineHeight * 0.5;

      // Living visceral walls breathe & undulate in Act IV Flesh
      const fleshPulse = isFlesh
        ? 1 +
          Math.sin(t * 2.6 + (hitX * 1.1 + hitY * 0.9)) * 0.048 +
          Math.cos(t * 1.4 + i * 0.028) * 0.014
        : 1;
      const wallH = fullLineHeight * theme.wallHeightScale * fleshPulse;
      const drawStartF = floorLineY - wallH;
      const drawStart = Math.max(0, Math.floor(drawStartF));
      let drawEnd = Math.min(BUF_H - 1, Math.ceil(floorLineY));
      if (hIdx > 0) {
        const closerFullH = BUF_H / hits[hIdx - 1].perpDist;
        const closerTopF = halfHBuf + closerFullH * (0.5 - theme.wallHeightScale);
        drawEnd = Math.min(drawEnd, Math.ceil(closerTopF));
      }

      let wallX =
        side === 0 ? camY + perpWallDist * rayDirY : camX + perpWallDist * rayDirX;
      wallX -= Math.floor(wallX);

      // Hit world coordinate for dynamic point light evaluation
      const worldHitX = camX + rayDirX * perpWallDist;
      const worldHitY = camY + rayDirY * perpWallDist;

      // Select wall texture variant deterministically per tile (wallC locked to tileCode===2 lights)
      const tileCode = (hitX * 3 + hitY * 5) & 7;
      const varHash = (((hitX * 73856093) ^ (hitY * 19349663)) >>> 8) & 7;
      let wallTex = texSet.wallA;
      let isWatcherWall = false;
      let isCryptOssuary = false;
      if (theme.megastructure) {
        if (varHash === 7) wallTex = texSet.wallC;
        else if (varHash === 5 || varHash === 6) wallTex = texSet.wallD;
        else if (varHash === 3 || varHash === 4) wallTex = texSet.wallB;
        else wallTex = texSet.wallA;
      } else if (tileCode === 2) {
        wallTex = texSet.wallC;
      } else if (varHash <= 2) {
        wallTex = texSet.wallB;
        isCryptOssuary = theme.biome === 'CRYPT';
        isWatcherWall = theme.biome === 'FLESH';
      } else if (varHash === 3 || varHash === 4) {
        wallTex = texSet.wallD;
      } else {
        wallTex = texSet.wallA;
      }

      // Evaluate column lighting (directional side shade + corner AO + lantern + point lights)
      const sideShade = side === 1 ? 0.78 : 1.0;
      const cornerAo =
        wallX < 0.075
          ? 0.76 + (wallX / 0.075) * 0.24
          : wallX > 0.925
            ? 0.76 + ((1 - wallX) / 0.075) * 0.24
            : 1.0;
      const layerDim = hIdx === 0 ? 1.0 : Math.max(0.45, 0.86 - hIdx * 0.14);

      const lanDx = worldHitX - lanX;
      const lanDy = worldHitY - lanY;
      const lanD2 = lanDx * lanDx + lanDy * lanDy;
      const lanAtt = lanStrength / (1 + lanD2 * 0.17);

      let lr = (baseAmbient + lanAtt * lanR) * sideShade * cornerAo * layerDim;
      let lg = (baseAmbient + lanAtt * lanG) * sideShade * cornerAo * layerDim;
      let lb = (baseAmbient + lanAtt * lanB) * sideShade * cornerAo * layerDim;

      for (let l = 0; l < numLights; l++) {
        const lt = activeLights[l];
        const dx = worldHitX - lt.x;
        const dy = worldHitY - lt.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < lt.radius * lt.radius) {
          const att = (1 - d2 * lt.invRadiusSq) * lt.intensity * layerDim;
          lr += lt.r * att;
          lg += lt.g * att;
          lb += lt.b * att;
        }
      }

      const fogMix = Math.min(1, 1 - 1 / (1 + perpWallDist * fogDensity));

      // Subtle atmospheric Crypt secret: rare distant glimmering eyes in an ossuary niche that vanish on approach
      const hasSecretGlimmer =
        isCryptOssuary &&
        ((hitX * 7 + hitY * 13) % 11 === 0) &&
        perpWallDist > 2.6 &&
        perpWallDist < 7.2;

      // Flesh biome blinking / world-space player-tracking wall eye parameters
      let eyeBlinkOpen = 1;
      let eyePupilU = 0.5;
      if (isWatcherWall && perpWallDist < 8.5) {
        const blinkCycle = (t * 0.55 + (hitX * 0.7 + hitY * 1.3)) % 4.6;
        if (blinkCycle > 4.28) {
          const bp = (blinkCycle - 4.28) / 0.32;
          eyeBlinkOpen = Math.abs(bp * 2 - 1);
        }
        let faceCx = hitX + 0.5;
        let faceCy = hitY + 0.5;
        let alongWall = 0;
        let outFromWall = 0.05;
        if (side === 0) {
          if (rayDirX > 0) {
            faceCx = hitX;
            alongWall = camY - faceCy;
            outFromWall = faceCx - camX;
          } else {
            faceCx = hitX + 1;
            alongWall = camY - faceCy;
            outFromWall = camX - faceCx;
          }
        } else if (rayDirY > 0) {
          faceCy = hitY;
          alongWall = camX - faceCx;
          outFromWall = faceCy - camY;
        } else {
          faceCy = hitY + 1;
          alongWall = camX - faceCx;
          outFromWall = camY - faceCy;
        }
        const gazeRatio = alongWall / Math.hypot(alongWall, Math.max(0.05, outFromWall));
        eyePupilU = 0.5 + gazeRatio * 0.068;
      }

      const baseTexX = ((wallX * TEX_SIZE) | 0) & TEX_MASK;
      const invWallH = wallH > 0.001 ? 1 / wallH : 1;

      for (let y = drawStart; y <= drawEnd; y++) {
        const vNorm = (y - drawStartF) * invWallH;
        const vClamped = vNorm < 0 ? 0 : vNorm > 0.999 ? 0.999 : vNorm;

        // Organic sinew UV ripple on Flesh walls
        const texX = isFlesh
          ? (baseTexX + Math.round(fastSin(t * 2.5 + vClamped * 9 + hitX) * 2.4)) & TEX_MASK
          : baseTexX;
        let texY: number;
        let vertAo = 1.0;
        if (theme.megastructure) {
          const worldZ = (1 - vClamped) * theme.wallHeightScale;
          const fracZ = worldZ - Math.floor(worldZ);
          texY = (((1 - fracZ) * TEX_SIZE) | 0) & TEX_MASK;
          // Heavy ground contact shadow, concrete pour-seams every story, and cavernous upper falloff
          if (worldZ < 0.18) vertAo = 0.62 + (worldZ / 0.18) * 0.38;
          else if (worldZ > 1.4) vertAo = Math.max(0.16, 1 - (worldZ - 1.4) / 7.2);
          if (fracZ < 0.045) vertAo *= 0.58;
        } else {
          texY = ((vClamped * TEX_SIZE) | 0) & TEX_MASK;
          // Floor/ceiling crevice AO for grounded architectural weight
          if (vClamped > 0.90) vertAo = 1 - ((vClamped - 0.90) / 0.10) * 0.32;
          else if (!theme.openSky && vClamped < 0.08) vertAo = 0.74 + (vClamped / 0.08) * 0.26;
        }
        const tidx = (texY << 7) | texX;

        let pr = wallTex.r[tidx];
        let pg = wallTex.g[tidx];
        let pb = wallTex.b[tidx];
        let em = wallTex.emissive[tidx] * (1 / 255);

        // Animate emissive fixture flicker across sconces, lamps, mushrooms & censers
        if (em > 0.45) {
          const fWave = 0.86 + 0.14 * fastSin(t * 11 + hitX * 2.1 + hitY * 1.7 + vClamped * 6);
          pr = Math.min(255, pr * fWave);
          pg = Math.min(255, pg * fWave);
          pb = Math.min(255, pb * (theme.biome === 'FOREST' || theme.biome === 'SANCTUM' ? fWave : 1));
        }

        // Subtle secret ossuary eye glimmer (vanishes when close)
        if (hasSecretGlimmer && vClamped > 0.44 && vClamped < 0.48) {
          if (Math.abs(wallX - 0.44) < 0.018 || Math.abs(wallX - 0.56) < 0.018) {
            pr = 248;
            pg = 212;
            pb = 148;
            em = 0.95;
          }
        }

        // Act IV Flesh Watcher Eye (tracks player & blinks!)
        if (isWatcherWall && perpWallDist < 8.5 && Math.abs(wallX - 0.5) < 0.16) {
          const ex = (wallX - 0.5) / 0.16;
          const halfEyeH = 0.085 * Math.max(0.06, eyeBlinkOpen);
          const ey = (vClamped - 0.48) / halfEyeH;
          const shape = ex * ex + ey * ey;
          if (shape < 1.0) {
            if (eyeBlinkOpen < 0.12) {
              pr = 68;
              pg = 16;
              pb = 22;
            } else if (shape > 0.82) {
              // Bloodshot eyelid rim
              pr = 128;
              pg = 26;
              pb = 36;
            } else {
              // Glowing pale-amber sclera & tracking vertical slit pupil
              const pdx = Math.abs(wallX - eyePupilU);
              if (pdx < 0.026 && Math.abs(ey) < 0.82) {
                pr = 10;
                pg = 3;
                pb = 5;
                em = 0;
              } else if (pdx < 0.068 && Math.abs(ey) < 0.72) {
                pr = 224;
                pg = 148;
                pb = 44;
                em = 0.85;
              } else {
                pr = 250;
                pg = 236;
                pb = 164;
                em = 0.65;
              }
            }
          }
        }

        const outR = pr * (lr * vertAo + em);
        const outG = pg * (lg * vertAo + em);
        const outB = pb * (lb * vertAo + em);
        const dither = BAYER_4X4[(y & 3) * 4 + (i & 3)] * 0.7;

        u32[y * BUF_W + i] = packRgba(
          outR + (fogR - outR) * fogMix + dither,
          outG + (fogG - outG) * fogMix + dither,
          outB + (fogB - outB) * fogMix + dither
        );
      }

      // Cemetery wrought-iron spearhead fence rising above the low stone wall (nearest 2 layers)
      if (theme.biome === 'CEMETERY' && hIdx <= 1) {
        const fenceH = wallH * 0.44;
        const fenceTop = Math.max(0, Math.floor(drawStartF - fenceH));
        const fenceBot = Math.min(BUF_H - 1, Math.floor(drawStartF));
        const barPhase = (wallX * 6) % 1;
        const isPost = wallX < 0.085 || wallX > 0.915;
        const isBar = barPhase < 0.14;
        const ironR = (20 + state.lightningAlpha * 38) * layerDim;
        const ironG = (26 + state.lightningAlpha * 46) * layerDim;
        const ironB = (36 + state.lightningAlpha * 60) * layerDim;

        for (let y = fenceTop; y < fenceBot; y++) {
          const fv = (y - (drawStartF - fenceH)) / Math.max(1, fenceH);
          const isRail = (fv > 0.22 && fv < 0.30) || (fv > 0.84 && fv < 0.92);
          const isSpearTip = fv <= 0.22 && Math.abs(barPhase - 0.07) < (fv / 0.22) * 0.09;
          if (isPost || isRail || (isBar && fv >= 0.16) || isSpearTip) {
            u32[y * BUF_W + i] = packRgba(
              ironR + (fogR - ironR) * fogMix,
              ironG + (fogG - ironG) * fogMix,
              ironB + (fogB - ironB) * fogMix
            );
          }
        }
      }
    }
  }

  // Push pixel buffer to offscreen canvas
  state.offCtx.putImageData(state.imgData, 0, 0);

  // ==========================================================================
  // PASS 2 & 3: CRISP UPSCALE + SPLIT-SPAN Z-BUFFERED ARCHITECTURAL BILLBOARDS
  // ==========================================================================
  const W = 1280;
  const H = 720;
  const halfH = H * 0.5 + bobYFull + pitchFull;
  const stripW = W / BUF_W;

  ctx.save();
  ctx.fillStyle = theme.voidColor;
  ctx.fillRect(0, 0, W, H);

  // Apply subtle camera turn/strafe roll with overscan so frame edges stay full
  ctx.translate(W * 0.5, H * 0.5);
  ctx.rotate(state.roll);
  ctx.scale(1.055, 1.055);
  ctx.translate(-W * 0.5, -H * 0.5);

  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(state.offCanvas, 0, 0, BUF_W, BUF_H, 0, 0, W, H);

  // Gather & depth-sort all world billboards
  interface RenderBillboard {
    x: number;
    y: number;
    distSq: number;
    kind: 'SHRINE' | 'SCENERY' | 'EXIT' | 'ENTITY' | 'STALKER';
    entity?: FpsEntity;
    shrine?: DungeonShrine;
    sceneryKind?: string;
    isSolidScenery?: boolean;
  }

  const billboards: RenderBillboard[] = [];

  for (const sh of layout.shrines || []) {
    const bx = sh.x + 0.5;
    const by = sh.y + 0.5;
    billboards.push({
      x: bx,
      y: by,
      distSq: (bx - camX) ** 2 + (by - camY) ** 2,
      kind: 'SHRINE',
      shrine: sh,
    });
  }
  for (const sc of layout.scenery || []) {
    const bx = sc.x + 0.5;
    const by = sc.y + 0.5;
    const rx = wrapRel(bx - camX, mapW);
    const ry = wrapRel(by - camY, mapH);
    billboards.push({
      x: camX + rx,
      y: camY + ry,
      distSq: rx * rx + ry * ry,
      kind: 'SCENERY',
      sceneryKind: sc.kind,
      isSolidScenery: solidScenery.has(`${sc.x},${sc.y}`),
    });
  }
  if (!theme.megastructure) {
    const bx = layout.exit.x + 0.5;
    const by = layout.exit.y + 0.5;
    const rx = wrapRel(bx - camX, mapW);
    const ry = wrapRel(by - camY, mapH);
    billboards.push({ x: camX + rx, y: camY + ry, distSq: rx * rx + ry * ry, kind: 'EXIT' });
  }
  for (const ent of entities) {
    const bx = ent.x + 0.5;
    const by = ent.y + 0.5;
    const rx = wrapRel(bx - camX, mapW);
    const ry = wrapRel(by - camY, mapH);
    billboards.push({
      x: camX + rx,
      y: camY + ry,
      distSq: rx * rx + ry * ry,
      kind: 'ENTITY',
      entity: ent,
    });
  }

  if (theme.megastructure && stalker && stalker.active && stalker.phase !== 'DORMANT') {
    const rx = wrapRel(stalker.x - camX, mapW);
    const ry = wrapRel(stalker.y - camY, mapH);
    billboards.push({
      x: camX + rx,
      y: camY + ry,
      distSq: rx * rx + ry * ry,
      kind: 'STALKER',
    });
  }

  billboards.sort((a, b) => b.distSq - a.distSq);
  const invDet = 1.0 / (planeX * dirY - dirX * planeY);

  for (const item of billboards) {
    const relX = item.x - camX;
    const relY = item.y - camY;
    const transformX = invDet * (dirY * relX - dirX * relY);
    const transformY = invDet * (-planeY * relX + planeX * relY);
    if (transformY <= 0.16) continue;

    const screenX = (W * 0.5) * (1 + transformX / transformY);
    const spriteSize = Math.abs(H / transformY);
    const halfWidthPx = item.kind === 'ENTITY' ? spriteSize * 0.62 : spriteSize * 0.54;
    const startRay = Math.max(0, Math.floor((screenX - halfWidthPx) / stripW));
    const endRay = Math.min(BUF_W - 1, Math.ceil((screenX + halfWidthPx) / stripW));
    if (startRay > endRay) continue;

    // Build exact contiguous visible spans (handles split occlusion around corners & pillars)
    const spans: Array<[number, number]> = [];
    let spanStart = -1;
    const zTol = item.kind === 'EXIT' ? 0.18 : 0.08;
    for (let r = startRay; r <= endRay; r++) {
      if (transformY < zBuffer[r] + zTol) {
        if (spanStart === -1) spanStart = r;
      } else if (spanStart !== -1) {
        spans.push([spanStart, r - 1]);
        spanStart = -1;
      }
    }
    if (spanStart !== -1) spans.push([spanStart, endRay]);
    if (spans.length === 0) continue;

    ctx.save();
    ctx.beginPath();
    if (theme.megastructure) {
      for (let s = 0; s < spans.length; s++) {
        const [r0, r1] = spans[s];
        for (let r = r0; r <= r1; r++) {
          const maxY =
            transformY > state.zBufferLowDist[r]
              ? (state.zBufferLowY[r] / BUF_H) * H
              : H;
          if (maxY > 0) ctx.rect(r * stripW, 0, stripW + 0.5, maxY);
        }
      }
    } else {
      for (let s = 0; s < spans.length; s++) {
        const [r0, r1] = spans[s];
        ctx.rect(r0 * stripW, 0, (r1 - r0 + 1) * stripW + 0.5, H);
      }
    }
    ctx.clip();

    let itemFloorH = 0;
    if (floorHGrid) {
      const bgx = ((Math.floor(item.x) % mapW) + mapW) % mapW;
      const bgy = ((Math.floor(item.y) % mapH) + mapH) % mapH;
      itemFloorH = floorHGrid[bgy][bgx];
    }
    const clampedItemH = itemFloorH < -5.5 ? 0 : itemFloorH;
    const floorY = halfH + (eyeZ - clampedItemH) * spriteSize;
    const distFade = Math.max(
      0.22,
      Math.min(1, (1.22 / (1 + transformY * 0.21)) + state.lightningAlpha * 0.32)
    );

    if (item.kind === 'SCENERY') {
      ctx.save();
      ctx.globalAlpha = distFade;

      if (
        item.sceneryKind === 'MEGA_CHAIN' ||
        item.sceneryKind === 'CONDUIT_STACK' ||
        item.sceneryKind === 'SIGNAL_PYLON'
      ) {
        const bank = getMegaPixelSprites();
        const snap = (v: number) => Math.round(v / stripW) * stripW;
        const fogT = Math.min(1, 1 - 1 / (1 + transformY * (theme.megaFogDensity ?? 0.105)));
        const baseTier = fogT < 0.25 ? 0 : fogT < 0.52 ? 1 : fogT < 0.76 ? 2 : 3;

        ctx.globalAlpha = 1;
        ctx.imageSmoothingEnabled = false;

        if (item.sceneryKind === 'MEGA_CHAIN') {
          const linkW = Math.max(stripW * 2, snap(spriteSize * 0.20));
          const linkH = Math.max(stripW * 3, snap(linkW * (24 / 14)));
          const linkX = snap(screenX - linkW * 0.5);

          if (itemFloorH < -5.5) {
            const startY = snap(floorY);
            let stepUp = 0;
            for (let ly = startY - linkH; ly > -linkH; ly -= linkH) {
              const tier = Math.min(3, baseTier + (stepUp > 4 ? 2 : stepUp > 2 ? 1 : 0));
              ctx.drawImage(bank.chainLink[tier], linkX, snap(ly), linkW, linkH);
              stepUp++;
            }
            let stepDn = 0;
            for (let ly = startY; ly < H + linkH; ly += linkH) {
              const tier = Math.min(3, baseTier + (stepDn > 3 ? 2 : stepDn > 1 ? 1 : 0));
              ctx.drawImage(bank.chainLink[tier], linkX, snap(ly), linkW, linkH);
              stepDn++;
            }
          } else {
            const baseW = Math.max(stripW * 3, snap(spriteSize * 0.44));
            const baseH = Math.max(stripW * 2, snap(baseW * 0.5));
            const baseX = snap(screenX - baseW * 0.5);
            const baseY = snap(floorY - baseH * 0.85);
            ctx.drawImage(bank.chainBase[baseTier], baseX, baseY, baseW, baseH);

            let stepIdx = 0;
            for (let ly = baseY - linkH + stripW; ly > -linkH; ly -= linkH) {
              const elevBump = stepIdx > 4 ? 2 : stepIdx > 2 ? 1 : 0;
              const tier = Math.min(3, baseTier + elevBump);
              ctx.drawImage(bank.chainLink[tier], linkX, snap(ly), linkW, linkH);
              stepIdx++;
            }
          }
        } else if (item.sceneryKind === 'CONDUIT_STACK') {
          const colW = Math.max(stripW * 4, snap(spriteSize * 0.50));
          const boxH = Math.max(stripW * 3, snap(colW * (24 / 28)));
          const segH = Math.max(stripW * 4, snap(colW));
          const colX = snap(screenX - colW * 0.5);
          const boxY = snap(floorY - boxH);
          const maxTopY = Math.max(-segH, snap(floorY - spriteSize * 4.5));

          let segIdx = 0;
          for (let sy = boxY - segH; sy > maxTopY; sy -= segH) {
            const tier = Math.min(3, baseTier + (segIdx > 3 ? 2 : segIdx > 1 ? 1 : 0));
            ctx.drawImage(bank.conduitSeg[tier], colX, snap(sy), colW, segH);
            segIdx++;
          }
          ctx.drawImage(bank.conduitBase[baseTier], colX, boxY, colW, boxH);
        } else {
          const lit = Math.sin(t * 2.1 + item.x * 1.3 + item.y * 0.7) > -0.15;
          const spr = lit ? bank.pylonOn[baseTier] : bank.pylonOff[baseTier];
          const pyH = Math.max(stripW * 8, snap(spriteSize * 2.45));
          const pyW = Math.max(stripW * 3, snap(pyH * (24 / 64)));
          ctx.drawImage(spr, snap(screenX - pyW * 0.5), snap(floorY - pyH), pyW, pyH);
        }
      } else if (!item.isSolidScenery) {
        // Fallback for any prop sitting in a 1-wide choke point: low walkable scattered rubble stones
        const rw = spriteSize * 0.38;
        const rh = spriteSize * 0.09;
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.beginPath();
        ctx.ellipse(screenX, floorY - rh * 0.15, rw * 0.52, rh * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#3f3d3c';
        ctx.fillRect(screenX - rw * 0.32, floorY - rh * 0.7, rw * 0.24, rh * 0.55);
        ctx.fillStyle = '#57534e';
        ctx.fillRect(screenX + rw * 0.06, floorY - rh * 0.55, rw * 0.22, rh * 0.45);
      } else {
        // Grounded floor contact shadow under every solid monument
        ctx.fillStyle = 'rgba(0,0,0,0.68)';
        ctx.beginPath();
        ctx.ellipse(
          screenX,
          floorY,
          spriteSize * 0.28,
          Math.max(2, spriteSize * 0.055),
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();

        if (item.sceneryKind === 'HEADSTONE') {
          const hw = spriteSize * 0.34;
          const hh = spriteSize * 0.58;
          const hx = screenX - hw * 0.5;
          const hy = floorY - hh;

          // Beveled stone body
          const grad = ctx.createLinearGradient(hx, hy, hx + hw, hy);
          grad.addColorStop(0, '#475569');
          grad.addColorStop(0.25, '#2b3444');
          grad.addColorStop(0.85, '#19202c');
          grad.addColorStop(1, '#0f141d');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(hx, floorY);
          ctx.lineTo(hx, hy + hh * 0.24);
          ctx.quadraticCurveTo(screenX, hy - hh * 0.04, hx + hw, hy + hh * 0.24);
          ctx.lineTo(hx + hw, floorY);
          ctx.closePath();
          ctx.fill();

          // Plinth step & carved cross/epitaph grooves
          ctx.fillStyle = '#141923';
          ctx.fillRect(hx - hw * 0.08, floorY - hh * 0.12, hw * 1.16, hh * 0.12);
          ctx.strokeStyle = 'rgba(203, 213, 225, 0.42)';
          ctx.lineWidth = Math.max(1, 2 / transformY);
          ctx.stroke();

          ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
          ctx.fillRect(screenX - hw * 0.04, hy + hh * 0.2, hw * 0.08, hh * 0.24);
          ctx.fillRect(screenX - hw * 0.16, hy + hh * 0.28, hw * 0.32, hh * 0.06);
          ctx.fillRect(screenX - hw * 0.24, hy + hh * 0.54, hw * 0.48, Math.max(1, hh * 0.03));
          ctx.fillRect(screenX - hw * 0.18, hy + hh * 0.64, hw * 0.36, Math.max(1, hh * 0.03));
        } else if (item.sceneryKind === 'DEAD_TREE') {
          const tw = spriteSize * 0.17;
          const th = spriteSize * 0.96;
          // Gnarled root flare & trunk
          const grad = ctx.createLinearGradient(screenX - tw, floorY, screenX + tw, floorY);
          grad.addColorStop(0, '#334155');
          grad.addColorStop(0.4, '#141a22');
          grad.addColorStop(1, '#090c10');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(screenX - tw * 0.9, floorY);
          ctx.quadraticCurveTo(screenX - tw * 0.45, floorY - th * 0.18, screenX - tw * 0.42, floorY - th * 0.72);
          ctx.lineTo(screenX + tw * 0.36, floorY - th * 0.78);
          ctx.quadraticCurveTo(screenX + tw * 0.48, floorY - th * 0.18, screenX + tw * 0.95, floorY);
          ctx.closePath();
          ctx.fill();

          // Twisted bifurcating limbs
          ctx.strokeStyle = '#1e293b';
          ctx.lineWidth = Math.max(1.5, (tw * 0.32));
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(screenX - tw * 0.1, floorY - th * 0.58);
          ctx.lineTo(screenX - tw * 1.9, floorY - th * 0.80);
          ctx.lineTo(screenX - tw * 2.5, floorY - th * 0.95);
          ctx.moveTo(screenX - tw * 1.2, floorY - th * 0.72);
          ctx.lineTo(screenX - tw * 1.5, floorY - th * 0.94);
          ctx.moveTo(screenX + tw * 0.1, floorY - th * 0.52);
          ctx.lineTo(screenX + tw * 2.1, floorY - th * 0.76);
          ctx.lineTo(screenX + tw * 2.7, floorY - th * 0.92);
          ctx.moveTo(screenX + tw * 1.3, floorY - th * 0.67);
          ctx.lineTo(screenX + tw * 1.7, floorY - th * 0.88);
          ctx.stroke();

          // Pale moonlight rim along left branch edge
          ctx.strokeStyle = 'rgba(203, 213, 225, 0.32)';
          ctx.lineWidth = Math.max(1, 1.5 / transformY);
          ctx.beginPath();
          ctx.moveTo(screenX - tw * 0.42, floorY - th * 0.18);
          ctx.lineTo(screenX - tw * 0.42, floorY - th * 0.72);
          ctx.stroke();
        } else if (item.sceneryKind === 'SARCOPHAGUS') {
          const sw = spriteSize * 0.54;
          const sh = spriteSize * 0.34;
          const sx = screenX - sw * 0.5;
          const sy = floorY - sh;

          // Stepped basalt plinth
          ctx.fillStyle = '#141212';
          ctx.fillRect(sx - sw * 0.06, floorY - sh * 0.22, sw * 1.12, sh * 0.22);

          // Main carved tomb chest
          const bodyGrad = ctx.createLinearGradient(sx, sy, sx + sw, sy);
          bodyGrad.addColorStop(0, '#57534e');
          bodyGrad.addColorStop(0.25, '#2e2b29');
          bodyGrad.addColorStop(0.8, '#1c1917');
          bodyGrad.addColorStop(1, '#100e0d');
          ctx.fillStyle = bodyGrad;
          ctx.fillRect(sx, sy + sh * 0.16, sw, sh * 0.66);

          // Beveled peaked stone lid
          ctx.fillStyle = '#44403c';
          ctx.beginPath();
          ctx.moveTo(sx - sw * 0.04, sy + sh * 0.22);
          ctx.lineTo(sx + sw * 0.08, sy);
          ctx.lineTo(sx + sw * 0.92, sy);
          ctx.lineTo(sx + sw * 1.04, sy + sh * 0.22);
          ctx.closePath();
          ctx.fill();

          // Carved stone ribs & occult accent clasps
          ctx.strokeStyle = theme.trimHex;
          ctx.lineWidth = Math.max(1, 1.8 / transformY);
          ctx.strokeRect(sx + sw * 0.08, sy + sh * 0.28, sw * 0.84, sh * 0.42);
          ctx.fillStyle = theme.accentSoft;
          ctx.fillRect(screenX - sw * 0.04, sy + sh * 0.28, sw * 0.08, sh * 0.42);
        } else if (item.sceneryKind === 'BONE_SPIRE') {
          const bw = spriteSize * 0.28;
          const bh = spriteSize * 0.78;
          // Fused pale bone obelisk
          const grad = ctx.createLinearGradient(screenX - bw * 0.5, floorY, screenX + bw * 0.5, floorY);
          grad.addColorStop(0, '#f5f5f4');
          grad.addColorStop(0.45, '#d6d3d1');
          grad.addColorStop(0.85, '#78716c');
          grad.addColorStop(1, '#44403c');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(screenX - bw * 0.5, floorY);
          ctx.lineTo(screenX - bw * 0.28, floorY - bh * 0.55);
          ctx.lineTo(screenX, floorY - bh);
          ctx.lineTo(screenX + bw * 0.26, floorY - bh * 0.5);
          ctx.lineTo(screenX + bw * 0.5, floorY);
          ctx.closePath();
          ctx.fill();

          // Ribcage serrations along the bone spire
          ctx.strokeStyle = 'rgba(28, 25, 23, 0.72)';
          ctx.lineWidth = Math.max(1, 1.8 / transformY);
          for (let k = 1; k <= 4; k++) {
            const ry = floorY - bh * (k * 0.17);
            const rw = bw * (0.45 - k * 0.07);
            ctx.beginPath();
            ctx.moveTo(screenX - rw, ry);
            ctx.lineTo(screenX + rw, ry);
            ctx.stroke();
          }

          // Crown skull sentinel atop spire
          const skR = bw * 0.2;
          const skY = floorY - bh * 0.68;
          ctx.fillStyle = '#e7e5e4';
          ctx.beginPath();
          ctx.arc(screenX, skY, skR, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#1c1917';
          ctx.beginPath();
          ctx.arc(screenX - skR * 0.36, skY - skR * 0.1, skR * 0.22, 0, Math.PI * 2);
          ctx.arc(screenX + skR * 0.36, skY - skR * 0.1, skR * 0.22, 0, Math.PI * 2);
          ctx.fill();
        } else if (item.sceneryKind === 'MEGA_CHAIN') {
          const bank = getMegaPixelSprites();
          const snap = (v: number) => Math.round(v / stripW) * stripW;
          const fogT = Math.min(1, 1 - 1 / (1 + transformY * (theme.megaFogDensity ?? 0.105)));
          const baseTier = fogT < 0.25 ? 0 : fogT < 0.52 ? 1 : fogT < 0.76 ? 2 : 3;

          ctx.globalAlpha = 1;
          ctx.imageSmoothingEnabled = false;

          const linkW = Math.max(stripW * 2, snap(spriteSize * 0.20));
          const linkH = Math.max(stripW * 3, snap(linkW * (24 / 14)));
          const linkX = snap(screenX - linkW * 0.5);

          if (itemFloorH < -5.5) {
            const startY = snap(floorY);
            let stepUp = 0;
            for (let ly = startY - linkH; ly > -linkH; ly -= linkH) {
              const tier = Math.min(3, baseTier + (stepUp > 4 ? 2 : stepUp > 2 ? 1 : 0));
              ctx.drawImage(bank.chainLink[tier], linkX, snap(ly), linkW, linkH);
              stepUp++;
            }
            let stepDn = 0;
            for (let ly = startY; ly < H + linkH; ly += linkH) {
              const tier = Math.min(3, baseTier + (stepDn > 3 ? 2 : stepDn > 1 ? 1 : 0));
              ctx.drawImage(bank.chainLink[tier], linkX, snap(ly), linkW, linkH);
              stepDn++;
            }
          } else {
            const baseW = Math.max(stripW * 3, snap(spriteSize * 0.44));
            const baseH = Math.max(stripW * 2, snap(baseW * 0.5));
            const baseX = snap(screenX - baseW * 0.5);
            const baseY = snap(floorY - baseH * 0.85);
            ctx.drawImage(bank.chainBase[baseTier], baseX, baseY, baseW, baseH);

            let stepIdx = 0;
            for (let ly = baseY - linkH + stripW; ly > -linkH; ly -= linkH) {
              const elevBump = stepIdx > 4 ? 2 : stepIdx > 2 ? 1 : 0;
              const tier = Math.min(3, baseTier + elevBump);
              ctx.drawImage(bank.chainLink[tier], linkX, snap(ly), linkW, linkH);
              stepIdx++;
            }
          }
        } else if (item.sceneryKind === 'CONDUIT_STACK') {
          const bank = getMegaPixelSprites();
          const snap = (v: number) => Math.round(v / stripW) * stripW;
          const fogT = Math.min(1, 1 - 1 / (1 + transformY * (theme.megaFogDensity ?? 0.105)));
          const baseTier = fogT < 0.25 ? 0 : fogT < 0.52 ? 1 : fogT < 0.76 ? 2 : 3;

          ctx.globalAlpha = 1;
          ctx.imageSmoothingEnabled = false;

          const colW = Math.max(stripW * 4, snap(spriteSize * 0.50));
          const boxH = Math.max(stripW * 3, snap(colW * (24 / 28)));
          const segH = Math.max(stripW * 4, snap(colW));
          const colX = snap(screenX - colW * 0.5);
          const boxY = snap(floorY - boxH);
          const maxTopY = Math.max(-segH, snap(floorY - spriteSize * 4.5));

          // Repeating multi-story pixel conduit pipe segments
          let segIdx = 0;
          for (let sy = boxY - segH; sy > maxTopY; sy -= segH) {
            const tier = Math.min(3, baseTier + (segIdx > 3 ? 2 : segIdx > 1 ? 1 : 0));
            ctx.drawImage(bank.conduitSeg[tier], colX, snap(sy), colW, segH);
            segIdx++;
          }
          // Floor junction manifold box
          ctx.drawImage(bank.conduitBase[baseTier], colX, boxY, colW, boxH);
        } else if (item.sceneryKind === 'SIGNAL_PYLON') {
          const bank = getMegaPixelSprites();
          const snap = (v: number) => Math.round(v / stripW) * stripW;
          const fogT = Math.min(1, 1 - 1 / (1 + transformY * (theme.megaFogDensity ?? 0.105)));
          const tier = fogT < 0.25 ? 0 : fogT < 0.52 ? 1 : fogT < 0.76 ? 2 : 3;
          const lit = Math.sin(t * 2.1 + item.x * 1.3 + item.y * 0.7) > -0.15;
          const spr = lit ? bank.pylonOn[tier] : bank.pylonOff[tier];

          ctx.globalAlpha = 1;
          ctx.imageSmoothingEnabled = false;

          const pyH = Math.max(stripW * 8, snap(spriteSize * 2.45));
          const pyW = Math.max(stripW * 3, snap(pyH * (24 / 64)));
          ctx.drawImage(spr, snap(screenX - pyW * 0.5), snap(floorY - pyH), pyW, pyH);
        } else if (item.sceneryKind === 'CARD_MONUMENT') {
          const bank = getMegaPixelSprites();
          const snap = (v: number) => Math.round(v / stripW) * stripW;
          const fogT = Math.min(1, 1 - 1 / (1 + transformY * (theme.megaFogDensity ?? 0.105)));
          const tier = fogT < 0.25 ? 0 : fogT < 0.52 ? 1 : fogT < 0.76 ? 2 : 3;

          ctx.globalAlpha = 1;
          ctx.imageSmoothingEnabled = false;

          const monH = Math.max(stripW * 10, snap(spriteSize * 2.9));
          const monW = Math.max(stripW * 7, snap(monH * (40 / 56)));
          ctx.drawImage(bank.cardMonument[tier], snap(screenX - monW * 0.5), snap(floorY - monH), monW, monH);
        } else if (item.sceneryKind === 'OBS_BOOTH') {
          const bank = getMegaPixelSprites();
          const snap = (v: number) => Math.round(v / stripW) * stripW;
          const fogT = Math.min(1, 1 - 1 / (1 + transformY * (theme.megaFogDensity ?? 0.105)));
          const tier = fogT < 0.25 ? 0 : fogT < 0.52 ? 1 : fogT < 0.76 ? 2 : 3;

          ctx.globalAlpha = 1;
          ctx.imageSmoothingEnabled = false;

          const boothH = Math.max(stripW * 8, snap(spriteSize * 1.48));
          const boothW = Math.max(stripW * 9, snap(boothH * (44 / 40)));
          ctx.drawImage(bank.obsBooth[tier], snap(screenX - boothW * 0.5), snap(floorY - boothH), boothW, boothH);
        } else {
          // Carved Fluted Stone Pillar with stepped plinth, metallic binding ring & Gothic capital
          const pw = spriteSize * 0.30;
          const ph = spriteSize * 0.98;
          const px = screenX - pw * 0.5;
          const py = floorY - ph;

          const shaftGrad = ctx.createLinearGradient(px, py, px + pw, py);
          shaftGrad.addColorStop(0, '#6b6761');
          shaftGrad.addColorStop(0.22, '#3a3836');
          shaftGrad.addColorStop(0.65, '#1f1d1c');
          shaftGrad.addColorStop(1, '#0e0d0c');
          ctx.fillStyle = shaftGrad;
          ctx.fillRect(px + pw * 0.1, py + ph * 0.1, pw * 0.8, ph * 0.8);

          // Recessed vertical flutes
          ctx.fillStyle = 'rgba(0,0,0,0.45)';
          ctx.fillRect(px + pw * 0.28, py + ph * 0.14, pw * 0.08, ph * 0.72);
          ctx.fillRect(px + pw * 0.46, py + ph * 0.14, pw * 0.08, ph * 0.72);
          ctx.fillRect(px + pw * 0.64, py + ph * 0.14, pw * 0.08, ph * 0.72);

          // Mid-shaft bronze binding band
          ctx.fillStyle = '#292320';
          ctx.fillRect(px + pw * 0.06, py + ph * 0.46, pw * 0.88, ph * 0.05);
          ctx.strokeStyle = theme.trimHex;
          ctx.lineWidth = Math.max(1, 1.3 / transformY);
          ctx.strokeRect(px + pw * 0.06, py + ph * 0.46, pw * 0.88, ph * 0.05);

          // Capital & Stepped Base Plinth
          ctx.fillStyle = '#47433f';
          ctx.fillRect(px - pw * 0.06, py, pw * 1.12, ph * 0.1);
          ctx.fillRect(px - pw * 0.08, floorY - ph * 0.1, pw * 1.16, ph * 0.1);
          ctx.fillStyle = '#24211f';
          ctx.fillRect(px - pw * 0.14, floorY - ph * 0.045, pw * 1.28, ph * 0.045);
          ctx.strokeStyle = theme.accentSoft;
          ctx.lineWidth = Math.max(1, 1.6 / transformY);
          ctx.strokeRect(px - pw * 0.06, py, pw * 1.12, ph * 0.1);
          ctx.strokeRect(px - pw * 0.08, floorY - ph * 0.1, pw * 1.16, ph * 0.1);
        }
      }
      ctx.restore();
    } else if (item.kind === 'SHRINE' && item.shrine) {
      const isSpent = usedShrineIds.has(item.shrine.id);
      const isWayfinder = item.shrine.kind === 'WAYFINDER_BRAZIER';
      const sw = spriteSize * 0.38;
      const sh = spriteSize * 0.52;
      const sx = screenX - sw * 0.5;
      const sy = floorY - sh;

      ctx.save();
      ctx.globalAlpha = distFade;

      // Grounded shadow + occult floor sigil ring
      ctx.fillStyle = 'rgba(0,0,0,0.72)';
      ctx.beginPath();
      ctx.ellipse(screenX, floorY, sw * 0.62, Math.max(2, sw * 0.14), 0, 0, Math.PI * 2);
      ctx.fill();

      if (!isSpent) {
        ctx.strokeStyle = isWayfinder ? 'rgba(56, 189, 248, 0.55)' : 'rgba(251, 191, 36, 0.55)';
        ctx.lineWidth = Math.max(1, 2 / transformY);
        ctx.beginPath();
        ctx.ellipse(screenX, floorY, sw * 0.68, Math.max(2, sw * 0.16), 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Stepped stone altar pedestal & brazier basin with iron handles
      const pedGrad = ctx.createLinearGradient(sx, sy, sx + sw, sy);
      pedGrad.addColorStop(0, '#44403c');
      pedGrad.addColorStop(0.45, '#1f1b1a');
      pedGrad.addColorStop(1, '#0c0a0a');
      ctx.fillStyle = pedGrad;
      ctx.fillRect(sx + sw * 0.1, floorY - sh * 0.14, sw * 0.8, sh * 0.14);
      ctx.fillRect(sx + sw * 0.22, sy + sh * 0.36, sw * 0.56, sh * 0.5);
      ctx.fillRect(sx + sw * 0.06, sy + sh * 0.26, sw * 0.88, sh * 0.12);

      // Etched sigil groove on pedestal center
      ctx.strokeStyle = isSpent
        ? '#57534e'
        : isWayfinder
          ? '#38bdf8'
          : '#fbbf24';
      ctx.lineWidth = Math.max(1.2, 2.2 / transformY);
      ctx.strokeRect(sx + sw * 0.22, sy + sh * 0.36, sw * 0.56, sh * 0.5);
      ctx.beginPath();
      ctx.moveTo(screenX, sy + sh * 0.44);
      ctx.lineTo(screenX + sw * 0.14, sy + sh * 0.61);
      ctx.lineTo(screenX, sy + sh * 0.78);
      ctx.lineTo(screenX - sw * 0.14, sy + sh * 0.61);
      ctx.closePath();
      ctx.stroke();

      if (!isSpent) {
        // Layered animated ritual flame + radial halo + rising embers
        const flameFlicker = 0.88 + 0.16 * Math.sin(t * 11 + item.x * 3);
        const flameR = sw * 0.42 * flameFlicker;
        const fx = screenX;
        const fy = sy + sh * 0.2;
        const glow = ctx.createRadialGradient(fx, fy, flameR * 0.1, fx, fy, flameR * 1.9);
        if (isWayfinder) {
          glow.addColorStop(0, 'rgba(224, 242, 254, 0.96)');
          glow.addColorStop(0.35, 'rgba(56, 189, 248, 0.72)');
          glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
        } else {
          glow.addColorStop(0, 'rgba(254, 249, 195, 0.96)');
          glow.addColorStop(0.35, 'rgba(245, 158, 11, 0.76)');
          glow.addColorStop(1, 'rgba(220, 38, 38, 0)');
        }
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(fx, fy, flameR * 1.9, 0, Math.PI * 2);
        ctx.fill();

        // Sharp flickering flame tongue
        ctx.fillStyle = isWayfinder ? '#e0f2fe' : '#fef08a';
        ctx.beginPath();
        ctx.moveTo(fx - sw * 0.14, sy + sh * 0.26);
        ctx.quadraticCurveTo(
          fx + Math.sin(t * 14) * sw * 0.08,
          sy - sh * 0.12 * flameFlicker,
          fx + sw * 0.14,
          sy + sh * 0.26
        );
        ctx.closePath();
        ctx.fill();

        // Rising altar embers
        ctx.fillStyle = isWayfinder ? '#bae6fd' : '#fde047';
        for (let emIdx = 0; emIdx < 4; emIdx++) {
          const ep = (t * 0.75 + emIdx * 0.25 + item.x) % 1;
          const ex = fx + Math.sin(t * 4 + emIdx * 2.1) * sw * 0.22;
          const ey = fy - ep * sh * 0.42;
          const esz = Math.max(1.5, spriteSize * 0.015);
          ctx.globalAlpha = (1 - ep) * 0.85 * distFade;
          ctx.fillRect(ex - esz * 0.5, ey - esz * 0.5, esz, esz);
        }
      }
      ctx.restore();
    } else if (item.kind === 'EXIT' && theme.megastructure) {
      const bank = getMegaPixelSprites();
      const snap = (v: number) => Math.round(v / stripW) * stripW;
      const fogT = Math.min(1, 1 - 1 / (1 + transformY * (theme.megaFogDensity ?? 0.105)));
      const tier = fogT < 0.25 ? 0 : fogT < 0.52 ? 1 : fogT < 0.76 ? 2 : 3;
      const ledOn = Math.sin(t * 3.1) > -0.15;
      const spr = ledOn ? bank.bulkheadA[tier] : bank.bulkheadB[tier];

      const doorH = Math.max(stripW * 8, snap(spriteSize * 1.24));
      const doorW = Math.max(stripW * 6, snap(doorH * (48 / 60)));
      const dx = snap(screenX - doorW * 0.5);
      const dy = snap(floorY - doorH);

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      // Crisp stepped pixel light spill on concrete deck ahead of parted blast seam
      const spillW = snap(doorW * 0.52);
      const spillH = Math.max(stripW, snap(doorH * 0.08));
      ctx.fillStyle = `rgba(164, 192, 222, ${(0.18 * (1 - fogT * 0.7)).toFixed(2)})`;
      ctx.fillRect(snap(screenX - spillW * 0.5), snap(floorY - spillH * 0.3), spillW, spillH);
      ctx.fillStyle = `rgba(206, 226, 246, ${(0.28 * (1 - fogT * 0.7)).toFixed(2)})`;
      ctx.fillRect(snap(screenX - spillW * 0.22), snap(floorY - spillH * 0.2), snap(spillW * 0.44), Math.max(stripW, snap(spillH * 0.55)));

      ctx.drawImage(spr, dx, dy, doorW, doorH);
      ctx.restore();
    } else if (item.kind === 'EXIT') {
      const archW = spriteSize * 0.70;
      const archH = spriteSize * 0.92;
      const ax = screenX - archW * 0.5;
      const ay = floorY - archH;

      ctx.save();
      // Floor light spill ahead of portal
      const spill = ctx.createRadialGradient(screenX, floorY, 2, screenX, floorY, archW * 0.92);
      spill.addColorStop(0, `rgba(${theme.portalGlowRgb}, ${(0.48 * distFade).toFixed(2)})`);
      spill.addColorStop(1, `rgba(${theme.portalGlowRgb}, 0)`);
      ctx.fillStyle = spill;
      ctx.beginPath();
      ctx.ellipse(screenX, floorY, archW * 0.92, Math.max(4, archW * 0.2), 0, 0, Math.PI * 2);
      ctx.fill();

      // Stepped threshold stone dais
      ctx.fillStyle = '#1b181c';
      ctx.fillRect(ax - archW * 0.09, floorY - archH * 0.05, archW * 1.18, archH * 0.05);
      ctx.strokeStyle = theme.trimHex;
      ctx.lineWidth = Math.max(1, 1.5 / transformY);
      ctx.strokeRect(ax - archW * 0.09, floorY - archH * 0.05, archW * 1.18, archH * 0.05);

      // Monumental carved stone archway frame
      ctx.fillStyle = '#141215';
      ctx.beginPath();
      ctx.moveTo(ax, floorY);
      ctx.lineTo(ax, ay + archH * 0.34);
      ctx.quadraticCurveTo(screenX, ay - archH * 0.08, ax + archW, ay + archH * 0.34);
      ctx.lineTo(ax + archW, floorY);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = theme.portalStroke;
      ctx.lineWidth = Math.max(1.8, 3.6 / transformY);
      ctx.stroke();

      // Swirling occult portal vortex core
      const innerW = archW * 0.68;
      const innerH = archH * 0.78;
      const ix = screenX - innerW * 0.5;
      const iy = floorY - innerH;

      const vortex = ctx.createRadialGradient(
        screenX,
        iy + innerH * 0.45,
        innerW * 0.05,
        screenX,
        iy + innerH * 0.45,
        innerH * 0.65
      );
      vortex.addColorStop(0, '#ffffff');
      vortex.addColorStop(0.32, theme.portalCore);
      vortex.addColorStop(0.75, `rgba(${theme.portalGlowRgb}, 0.28)`);
      vortex.addColorStop(1, 'rgba(6, 5, 8, 0.94)');

      ctx.fillStyle = vortex;
      ctx.beginPath();
      ctx.moveTo(ix, floorY);
      ctx.lineTo(ix, iy + innerH * 0.34);
      ctx.quadraticCurveTo(screenX, iy - innerH * 0.06, ix + innerW, iy + innerH * 0.34);
      ctx.lineTo(ix + innerW, floorY);
      ctx.closePath();
      ctx.fill();

      // Rotating segmented rune halo inside portal core
      ctx.strokeStyle = `rgba(255, 250, 235, ${(0.42 * distFade).toFixed(2)})`;
      ctx.lineWidth = Math.max(1, 2 / transformY);
      ctx.setLineDash([innerW * 0.16, innerW * 0.1]);
      ctx.lineDashOffset = -t * 24;
      ctx.beginPath();
      ctx.ellipse(screenX, iy + innerH * 0.46, innerW * 0.28, innerH * 0.22, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Pulsing geometric keystone diamond at arch crown
      const ks = Math.max(3, archW * 0.088);
      ctx.fillStyle = theme.trimHex;
      ctx.beginPath();
      ctx.moveTo(screenX, ay + archH * 0.02 - ks);
      ctx.lineTo(screenX + ks, ay + archH * 0.02);
      ctx.lineTo(screenX, ay + archH * 0.02 + ks);
      ctx.lineTo(screenX - ks, ay + archH * 0.02);
      ctx.closePath();
      ctx.fill();

      // Orbiting sparks inside the doorway
      ctx.fillStyle = '#ffffff';
      for (let k = 0; k < 6; k++) {
        const ang = t * 2.2 + k * 1.05;
        const sx2 = screenX + Math.cos(ang) * innerW * 0.3;
        const sy2 = iy + innerH * 0.52 + Math.sin(ang * 1.4) * innerH * 0.26;
        const sz = Math.max(1.5, spriteSize * 0.015);
        ctx.globalAlpha = 0.8 * distFade;
        ctx.fillRect(sx2 - sz * 0.5, sy2 - sz * 0.5, sz, sz);
      }
      ctx.restore();
    } else if (item.kind === 'STALKER' && stalker) {
      const bank = getMegaPixelSprites();
      const snap = (v: number) => Math.round(v / stripW) * stripW;
      const fogT = Math.min(1, 1 - 1 / (1 + transformY * (theme.megaFogDensity ?? 0.105)));
      const tier = fogT < 0.22 ? 0 : fogT < 0.48 ? 1 : fogT < 0.74 ? 2 : 3;
      const isAlert = stalker.phase === 'FROZEN' || stalker.phase === 'CHASE';
      const spr = isAlert ? bank.stalkerAlert[tier] : bank.stalkerIdle[tier];

      const stH = Math.max(stripW * 9, snap(spriteSize * 1.92));
      const stW = Math.max(stripW * 4, snap(stH * (32 / 72)));

      ctx.save();
      ctx.globalAlpha = 1;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(spr, snap(screenX - stW * 0.5), snap(floorY - stH), stW, stH);
      ctx.restore();
    } else if (item.kind === 'ENTITY' && item.entity) {
      const url = getCardArtUrl(item.entity.card);
      const img = url ? spriteCache.get(url) : undefined;
      const bob = Math.sin(t * 2.8 + item.x * 1.7 + item.y) * (spriteSize * 0.026);
      const pedH = spriteSize * 0.13;
      const pedW = spriteSize * 0.48;
      const maxH = spriteSize * 0.72;
      const maxW = spriteSize * 0.96;
      let spriteW = maxH;
      let spriteH = maxH;
      if (img && img.complete && img.naturalWidth > 0 && img.naturalHeight > 0) {
        const aspect = img.naturalWidth / img.naturalHeight;
        if (aspect >= 1) {
          spriteW = Math.min(maxW, maxH * aspect);
          spriteH = spriteW / aspect;
        } else {
          spriteH = maxH;
          spriteW = maxH * aspect;
        }
      }
      const drawX = screenX - spriteW * 0.5;
      const drawY = floorY - pedH - spriteH + bob;

      ctx.save();
      ctx.globalAlpha = distFade;

      // Grounded shadow & carved obsidian reliquary plinth
      ctx.fillStyle = 'rgba(0,0,0,0.72)';
      ctx.beginPath();
      ctx.ellipse(screenX, floorY, pedW * 0.62, Math.max(2, pedH * 0.4), 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#181516';
      ctx.fillRect(screenX - pedW * 0.5, floorY - pedH, pedW, pedH);
      ctx.strokeStyle = item.entity.featured ? '#fbbf24' : theme.accentSoft;
      ctx.lineWidth = Math.max(1, 2 / transformY);
      ctx.strokeRect(screenX - pedW * 0.5, floorY - pedH, pedW, pedH);

      // Soft occult aura behind creature sprite
      const aura = ctx.createRadialGradient(
        screenX,
        drawY + spriteH * 0.52,
        spriteW * 0.05,
        screenX,
        drawY + spriteH * 0.52,
        spriteW * 0.56
      );
      aura.addColorStop(
        0,
        item.entity.featured
          ? 'rgba(251, 191, 36, 0.34)'
          : `rgba(${theme.portalGlowRgb}, 0.24)`
      );
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(screenX, drawY + spriteH * 0.52, spriteW * 0.56, 0, Math.PI * 2);
      ctx.fill();

      if (img && img.complete && img.naturalWidth > 0) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(img, drawX, drawY, spriteW, spriteH);
      } else {
        ctx.fillStyle = '#303030';
        ctx.fillRect(drawX + spriteW * 0.25, drawY + spriteH * 0.15, spriteW * 0.5, spriteH * 0.75);
      }
      ctx.restore();
    }

    ctx.restore();
  }

  // ==========================================================================
  // PASS 4A: AMBIENT ATMOSPHERIC PARTICLES (Motes / Spores / Storm Rain / Ash)
  // ==========================================================================
  ctx.save();
  const particleStep = liteMode ? 2 : 1;
  for (let i = 0; i < state.particles.length; i += particleStep) {
    const p = state.particles[i];
    if (theme.biome === 'CEMETERY') {
      // Slanted nocturnal storm rain streaks
      p.x -= dt * 110 + angleDelta * 460;
      p.y += dt * 440;
      if (p.y > H + 20) {
        p.y = -20;
        p.x = hash2d(i, Math.floor(t * 10), 99) * (W + 180);
      }
      if (p.x < -40) p.x += W + 80;
      if (p.x > W + 40) p.x -= W + 80;

      ctx.strokeStyle = `rgba(186, 210, 240, ${(p.alpha * 0.42).toFixed(2)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - 5, p.y + 18);
      ctx.stroke();
    } else {
      // Drifting dust motes, glowing spores, or embers
      p.x += (p.vx + Math.sin(t + p.phase) * 10) * dt - angleDelta * 520;
      p.y += p.vy * dt;
      if (p.y < -12) p.y = H + 12;
      if (p.y > H + 12) p.y = -12;
      if (p.x < -12) p.x += W + 24;
      if (p.x > W + 12) p.x -= W + 24;

      const pulse = 0.55 + 0.45 * Math.sin(t * 2.4 + p.phase);
      ctx.fillStyle =
        theme.megastructure
          ? `rgba(164, 178, 196, ${(p.alpha * pulse * 0.38).toFixed(2)})`
          : theme.biome === 'FOREST'
            ? `rgba(110, 231, 183, ${(p.alpha * pulse * 0.72).toFixed(2)})`
            : theme.biome === 'FLESH'
              ? `rgba(251, 113, 133, ${(p.alpha * pulse * 0.65).toFixed(2)})`
              : `rgba(${theme.flameRgb}, ${(p.alpha * pulse * 0.55).toFixed(2)})`;
      if (theme.megastructure) {
        const pxX = Math.round(p.x / stripW) * stripW;
        const pxY = Math.round(p.y / stripW) * stripW;
        const pxSz = Math.max(stripW, Math.round(p.size / stripW) * stripW);
        ctx.fillRect(pxX, pxY, pxSz, pxSz);
      } else {
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }
    }
  }
  ctx.restore();

  // Close camera roll transform before vignette & diegetic handheld lantern
  ctx.restore();

  // ==========================================================================
  // PASS 4B: DIEGETIC FOREGROUND LANTERN / INDUSTRIAL CAGE WORK-LAMP
  // ==========================================================================
  if (theme.megastructure) {
    const bank = getMegaPixelSprites();
    const ledOn = Math.sin(t * 2.2) > -0.6;
    const spr = ledOn ? bank.workLampOn : bank.workLampDim;
    const pxScale = 4; // Crisp 4x integer pixel scale matching 480x270 software grid
    const sw = spr.width * pxScale;
    const sh = spr.height * pxScale;
    const rawX =
      (cam.isTouch ? 948 : 1092) +
      state.lanternLagX * 0.75 +
      Math.sin(state.swayPhase * 0.85) * 3.2;
    const rawY = 708 + state.lanternLagY * 0.75 + Math.abs(Math.cos(state.swayPhase * 0.85)) * 4.2;
    const snapX = Math.round((rawX - sw * 0.5) / pxScale) * pxScale;
    const snapY = Math.round((rawY - sh) / pxScale) * pxScale;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(spr, snapX, snapY, sw, sh);
    ctx.restore();
  } else {
    const baseX =
      (cam.isTouch ? 945 : 1090) +
      state.lanternLagX +
      Math.sin(state.swayPhase * 0.85) * 4.5;
    const baseY = 674 + state.lanternLagY + Math.abs(Math.cos(state.swayPhase * 0.85)) * 5.5;
    const swingAngle = state.lanternLagX * 0.0045 + Math.sin(state.swayPhase * 0.85) * 0.025;

    ctx.save();
    ctx.translate(baseX, baseY);
    ctx.rotate(swingAngle);

    // Warm atmospheric bloom
    const glowR = 160 * flicker;
    const bloom = ctx.createRadialGradient(0, -24, 6, 0, -24, glowR);
    bloom.addColorStop(0, `rgba(${theme.flameRgb}, 0.26)`);
    bloom.addColorStop(0.45, `rgba(${theme.flameRgb}, 0.09)`);
    bloom.addColorStop(1, `rgba(${theme.flameRgb}, 0)`);
    ctx.fillStyle = bloom;
    ctx.beginPath();
    ctx.arc(0, -24, glowR, 0, Math.PI * 2);
    ctx.fill();

    // Heavy iron suspension ring & finial spire
    ctx.strokeStyle = '#181514';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, -82, 13, Math.PI * 0.85, Math.PI * 2.15);
    ctx.stroke();

    ctx.fillStyle = '#191514';
    ctx.beginPath();
    ctx.moveTo(-27, -54);
    ctx.lineTo(-15, -71);
    ctx.lineTo(0, -79);
    ctx.lineTo(15, -71);
    ctx.lineTo(27, -54);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#473e38';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Warm etched glass chamber
    const glassGrad = ctx.createRadialGradient(0, -24, 3, 0, -24, 36);
    glassGrad.addColorStop(0, 'rgba(255, 251, 232, 0.96)');
    glassGrad.addColorStop(0.42, `rgba(${theme.flameRgb}, 0.70)`);
    glassGrad.addColorStop(1, 'rgba(24, 14, 12, 0.88)');
    ctx.fillStyle = glassGrad;
    ctx.beginPath();
    ctx.moveTo(-21, -52);
    ctx.lineTo(21, -52);
    ctx.lineTo(17, 10);
    ctx.lineTo(-17, 10);
    ctx.closePath();
    ctx.fill();

    // Subtle diagonal glass reflection highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.beginPath();
    ctx.moveTo(-15, -48);
    ctx.lineTo(-8, -48);
    ctx.lineTo(-10, 6);
    ctx.lineTo(-14, 6);
    ctx.closePath();
    ctx.fill();

    // Inner flickering tallow candle flame
    const fH = 19 * flicker;
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.moveTo(-5, -10);
    ctx.quadraticCurveTo(Math.sin(t * 15) * 2.6, -12 - fH, 5, -10);
    ctx.quadraticCurveTo(0, -4, -5, -10);
    ctx.fill();

    // Iron vertical cage bars, transom ring & base pedestal
    ctx.strokeStyle = '#171413';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-21, -52);
    ctx.lineTo(-17, 10);
    ctx.moveTo(21, -52);
    ctx.lineTo(17, 10);
    ctx.moveTo(0, -52);
    ctx.lineTo(0, 10);
    ctx.moveTo(-19, -22);
    ctx.lineTo(19, -22);
    ctx.stroke();

    ctx.fillStyle = '#141110';
    ctx.fillRect(-25, 8, 50, 16);
    ctx.strokeStyle = '#473e38';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-25, 8, 50, 16);

    ctx.restore();
  }

  // ==========================================================================
  // PASS 4C: OCCULT VIGNETTE & LIGHTNING SCREEN FLASH
  // ==========================================================================
  if (!theme.megastructure) {
    const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, H * 0.30, W * 0.5, H * 0.5, W * 0.68);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(0.75, 'rgba(0,0,0,0.24)');
    vig.addColorStop(1, 'rgba(0,0,0,0.72)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
  }

  if (state.lightningAlpha > 0.04) {
    ctx.fillStyle = `rgba(214, 232, 255, ${(state.lightningAlpha * 0.16).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
  }

  if (theme.megastructure && stalker && stalker.blackoutAlpha > 0.01) {
    const ba = Math.max(0, Math.min(1, stalker.blackoutAlpha));
    ctx.save();
    ctx.fillStyle = `rgba(5, 7, 10, ${Math.min(0.98, ba * 1.15).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
    // Horizontal pixel static tears during blackout recovery
    ctx.fillStyle = `rgba(164, 178, 196, ${(ba * 0.22).toFixed(3)})`;
    const bandCount = Math.floor(14 * ba);
    for (let i = 0; i < bandCount; i++) {
      const sy = Math.floor(hash2d(i, Math.floor(t * 24), 733) * H);
      const sh = 2 + (i % 3) * 2;
      ctx.fillRect(0, sy, W, sh);
    }
    ctx.restore();
  }
}
