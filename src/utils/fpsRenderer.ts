import type { CardDef } from '../data/gameData';
import { getCardArtUrl } from '../data/gameData';
import type {
  DungeonBiome,
  DungeonLayout,
  DungeonShrine,
} from '../data/dungeonLayouts';

export interface FpsBiomeTheme {
  id: string;
  label: string;
  biome: DungeonBiome;
  isBossSanctum: boolean;
  wallHeightScale: number;
  openSky: boolean;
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
  stepBob: number;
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

const BUF_W = 480;
const BUF_H = 270;
const TEX_SIZE = 64;
const TEX_MASK = 63;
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

  const checkAllReachable = (blocked: Set<string>): boolean => {
    const visited = new Uint8Array(w * h);
    const qx = new Int16Array(w * h);
    const qy = new Int16Array(w * h);
    let head = 0;
    let tail = 0;
    const sx = layout.start.x;
    const sy = layout.start.y;
    if (sx < 0 || sy < 0 || sx >= w || sy >= h) return true;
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
        if (grid[ny][nx] === 1) continue;
        if (blocked.has(`${nx},${ny}`)) continue;
        visited[idx] = 1;
        qx[tail] = nx;
        qy[tail] = ny;
        tail++;
      }
    }

    for (let i = 0; i < requiredTargets.length; i++) {
      const [tx, ty] = requiredTargets[i];
      if (tx < 0 || ty < 0 || tx >= w || ty >= h) continue;
      if (grid[ty][tx] === 1) continue;
      if (!visited[ty * w + tx]) return false;
    }
    return true;
  };

  for (const sc of layout.scenery) {
    const key = `${sc.x},${sc.y}`;
    if (protectedTiles.has(key)) continue;
    if (sc.y < 0 || sc.y >= h || sc.x < 0 || sc.x >= w) continue;
    if (grid[sc.y][sc.x] === 1) continue;
    solid.add(key);
    if (!checkAllReachable(solid)) {
      solid.delete(key);
    }
  }

  return solid;
}

// ============================================================================
// PROCEDURAL 64x64 PIXEL-ART TEXTURE ATLAS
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

function buildCryptTextures(): BiomeTextureSet {
  const wallA = createEmptyTexture();
  const wallB = createEmptyTexture();
  const wallC = createEmptyTexture();
  const floor = createEmptyTexture();
  const ceil = createEmptyTexture();

  // Helper: Ashlar limestone base
  const paintAshlarBase = (tex: ProceduralTexture, seed: number) => {
    for (let y = 0; y < 64; y++) {
      const row = y >> 4; // 4 courses of 16px
      const rowY = y & 15;
      const xOff = (row & 1) * 16;
      for (let x = 0; x < 64; x++) {
        const bx = (x + xOff) & 31;
        const blockId = ((x + xOff) >> 5) + row * 7;
        const blockTone = 0.88 + hash2d(blockId, row, seed) * 0.22;
        const grit = (hash2d(x, y, seed + 11) - 0.5) * 18;

        const isHJoint = rowY === 0 || rowY === 15;
        const isVJoint = bx === 0 || bx === 31;
        let shade = 148 * blockTone + grit;

        // Top-left chiseled bevel highlight / bottom-right bevel shadow
        if (rowY === 1 || bx === 1) shade += 22;
        if (rowY === 14 || bx === 30) shade -= 26;
        if (isHJoint || isVJoint) shade = 34 + grit * 0.3;

        // Vertical dampness streaks near top & floor
        const dripMask = Math.sin(x * 0.42 + seed) * 0.5 + 0.5;
        const dampTop = y < 12 + dripMask * 10 ? 0.78 : 1.0;
        const dampBot = y > 52 - dripMask * 6 ? 0.72 : 1.0;
        shade *= dampTop * dampBot;

        // Subtle stone crack
        if (Math.abs((x + row * 9) % 29 - (y % 17)) === 0 && hash2d(x, y, 91) > 0.45) {
          shade *= 0.55;
        }

        // Cool-warm aged limestone (slight bone tint in highlights, slate in recesses)
        const r = shade * 1.02;
        const g = shade * 0.99;
        const b = shade * 0.96 + (1 - dampBot) * 10;
        setTexPx(tex, x, y, r, g, b, 0, y > 54 ? 50 : 0);
      }
    }
  };

  paintAshlarBase(wallA, 1);
  paintAshlarBase(wallB, 2);
  paintAshlarBase(wallC, 3);

  // Wall B: Recessed Ossuary Catacomb Skull Niche with iron grating
  for (let y = 14; y < 50; y++) {
    for (let x = 14; x < 50; x++) {
      const dx = x - 32;
      const inArch = y >= 24 || dx * dx + (y - 24) * (y - 24) <= 18 * 18;
      if (!inArch) continue;

      const distRim = y < 24
        ? 18 - Math.sqrt(dx * dx + (y - 24) * (y - 24))
        : Math.min(x - 14, 49 - x, 49 - y);

      if (distRim < 2.2) {
        // Carved arch stone frame
        setTexPx(wallB, x, y, 165, 160, 152, 0, 0);
        continue;
      }

      // Deep shadowed recess
      let r = 18;
      let g = 18;
      let b = 22;

      // Stacked pale skulls inside the ossuary niche
      if (y >= 26 && y <= 46 && x >= 18 && x <= 46) {
        const sx = ((x - 18) % 9) - 4;
        const sy = ((y - 26) % 10) - 4;
        const skullDist = sx * sx * 1.1 + sy * sy;
        if (skullDist < 13) {
          const bone = 158 - skullDist * 6 + (hash2d(x, y, 77) - 0.5) * 16;
          r = bone * 1.04;
          g = bone * 0.99;
          b = bone * 0.90;
          // Eye sockets
          if (sy === 0 && (sx === -2 || sx === 2)) {
            r = 16;
            g = 14;
            b = 18;
          }
          // Jaw teeth lines
          if (sy === 3 && (sx === -1 || sx === 1)) {
            r = 38;
            g = 34;
            b = 34;
          }
        }
      }

      // Rusted vertical iron cage bars over the niche
      if (x === 22 || x === 32 || x === 42) {
        r = 46;
        g = 42;
        b = 44;
      }
      if (y === 35) {
        r = 40;
        g = 36;
        b = 38;
      }

      setTexPx(wallB, x, y, r, g, b, 0, 0);
    }
  }

  // Wall C: Wrought-Iron Wall Torch Sconce with soot trail & glowing flame cup
  for (let y = 4; y < 44; y++) {
    for (let x = 22; x < 42; x++) {
      const dx = Math.abs(x - 32);
      // Rising soot stain on stone above flame
      if (y < 24 && dx < 6 + (24 - y) * 0.18) {
        const idx = y * 64 + x;
        const soot = 0.45 + (dx / 10) * 0.45;
        wallC.r[idx] = (wallC.r[idx] * soot) | 0;
        wallC.g[idx] = (wallC.g[idx] * soot) | 0;
        wallC.b[idx] = (wallC.b[idx] * soot) | 0;
      }
    }
  }
  // Iron bracket + sconce cup
  for (let y = 26; y < 44; y++) {
    for (let x = 27; x <= 37; x++) {
      const dx = Math.abs(x - 32);
      const isCup = y >= 26 && y <= 31 && dx <= 4 - ((y - 26) >> 1);
      const isStem = y > 31 && y <= 41 && dx <= 1;
      const isPlate = y >= 37 && y <= 43 && dx <= 3;
      if (isCup || isStem || isPlate) {
        const hi = x === 31 ? 24 : 0;
        setTexPx(wallC, x, y, 42 + hi, 38 + hi, 40 + hi, 0, 0);
      }
    }
  }
  // Emissive flame core above sconce cup
  for (let y = 16; y <= 26; y++) {
    for (let x = 28; x <= 36; x++) {
      const dx = (x - 32) / 3.4;
      const dy = (y - 23.5) / 6.2;
      const d = dx * dx + dy * dy;
      if (d < 1.0 && y <= 26) {
        if (d < 0.34) {
          setTexPx(wallC, x, y, 255, 246, 198, 255, 0);
        } else if (d < 0.68) {
          setTexPx(wallC, x, y, 252, 184, 72, 235, 0);
        } else {
          setTexPx(wallC, x, y, 214, 96, 36, 185, 0);
        }
      }
    }
  }

  // Crypt Floor: Cracked flagstones + scattered bone dust + glossy damp puddles
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 64; x++) {
      const sx = x & 31;
      const sy = y & 31;
      const tileId = (x >> 5) + (y >> 5) * 3;
      const isGrout = sx === 0 || sy === 0 || sx === 31 || sy === 31;
      const grit = (hash2d(x, y, 33) - 0.5) * 16;
      let shade = (84 + hash2d(tileId, 1, 19) * 24) + grit;
      if (sx === 1 || sy === 1) shade += 12;
      if (sx === 30 || sy === 30) shade -= 14;
      if (isGrout) shade = 20 + grit * 0.2;

      // Organic damp puddle in one quadrant of the tile
      const pdx = (x - 42) / 14;
      const pdy = (y - 24) / 11;
      const pDist = pdx * pdx + pdy * pdy + Math.sin(x * 0.3) * 0.14;
      const isPuddle = !isGrout && pDist < 0.85;
      let spec = 0;
      if (isPuddle) {
        shade *= 0.68;
        spec = 190;
      }

      // Tiny pale bone fleck
      if (!isGrout && hash2d(x, y, 404) > 0.992) {
        shade = 175;
      }

      setTexPx(floor, x, y, shade * 0.96, shade * 0.98, shade * 1.05 + (isPuddle ? 14 : 0), 0, spec);
    }
  }

  // Crypt Ceiling: Heavy ribbed stone vaulting
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 64; x++) {
      const isRib = x < 6 || x > 57 || y < 6 || y > 57 || (Math.abs(x - 32) < 3);
      const grit = (hash2d(x, y, 55) - 0.5) * 14;
      let shade = isRib ? 98 + grit : 48 + grit;
      if (x === 6 || x === 57 || y === 6 || y === 57) shade = 24;
      setTexPx(ceil, x, y, shade * 0.94, shade * 0.96, shade * 1.02, 0, 0);
    }
  }

  return { wallA, wallB, wallC, floor, ceil };
}

function buildForestTextures(): BiomeTextureSet {
  const wallA = createEmptyTexture();
  const wallB = createEmptyTexture();
  const wallC = createEmptyTexture();
  const floor = createEmptyTexture();
  const ceil = createEmptyTexture();

  const paintBark = (tex: ProceduralTexture, seed: number, withFungi: boolean) => {
    for (let y = 0; y < 64; y++) {
      for (let x = 0; x < 64; x++) {
        const trunkWave = Math.sin((x / 64) * Math.PI * 4 + seed);
        const isGap = trunkWave < -0.58;
        const barkRidge = Math.sin(x * 0.85 + Math.sin(y * 0.16 + seed) * 2.2);
        const grain = (hash2d(x, y, seed * 17) - 0.5) * 20;

        let r = 46 + barkRidge * 18 + grain;
        let g = 66 + barkRidge * 22 + grain;
        let b = 52 + barkRidge * 14 + grain;

        if (isGap) {
          r = 10 + grain * 0.2;
          g = 22 + grain * 0.2;
          b = 16 + grain * 0.2;
        }

        // Mossy roots at base
        const mossH = 56 - Math.sin(x * 0.3 + seed) * 3.5;
        if (y > mossH && !isGap) {
          r = 26 + grain * 0.4;
          g = 74 + barkRidge * 15 + grain * 0.5;
          b = 46 + grain * 0.4;
        }

        // Overhanging dark boughs at top
        const canopyY = 8 + Math.sin(x * 0.28 + seed * 2) * 3 + Math.cos(x * 0.7) * 1.5;
        if (y < canopyY) {
          r = 9;
          g = 25 + (y > canopyY - 2 ? 24 : 0);
          b = 16 + (y > canopyY - 2 ? 14 : 0);
        }

        // Subtle organic woodland bracket-fungi clusters on wallB
        let emissive = 0;
        if (withFungi && !isGap) {
          const d1 = ((x - 22) * (x - 22)) / 14 + ((y - 38) * (y - 38)) / 3.2;
          const d2 = ((x - 26) * (x - 26)) / 9 + ((y - 40) * (y - 40)) / 2.4;
          const d3 = ((x - 42) * (x - 42)) / 11 + ((y - 44) * (y - 44)) / 2.8;
          if (d1 < 1 || d2 < 1 || d3 < 1) {
            const rim = d1 > 0.55 && d2 > 0.55 && d3 > 0.55;
            r = rim ? 58 : 88;
            g = rim ? 116 : 162;
            b = rim ? 92 : 128;
            emissive = rim ? 30 : 65;
          }
        }

        setTexPx(tex, x, y, r, g, b, emissive, 0);
      }
    }
  };

  paintBark(wallA, 1.1, false);
  paintBark(wallB, 2.7, true);
  paintBark(wallC, 4.3, false);

  // Forest Floor: mossy soil, root tendrils, fallen leaves
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 64; x++) {
      const n = hash2d(x, y, 201);
      const moss = Math.sin(x * 0.18 + y * 0.14) * Math.cos(x * 0.11 - y * 0.19);
      const isRoot = Math.abs(Math.sin(x * 0.14 + Math.sin(y * 0.12) * 2.5)) < 0.08;
      let r = 24 + n * 16;
      let g = 46 + n * 24 + (moss > 0.2 ? 24 : 0);
      let b = 30 + n * 14;
      if (isRoot) {
        r = 46;
        g = 38;
        b = 28;
      }
      setTexPx(floor, x, y, r, g, b, 0, moss < -0.35 ? 110 : 0);
    }
  }

  // Forest Ceiling: interlacing dark canopy with misty moon-dappled gaps
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 64; x++) {
      const canopy = Math.sin(x * 0.22) * Math.sin(y * 0.22) + (hash2d(x, y, 209) - 0.5) * 0.5;
      if (canopy > 0.65) {
        setTexPx(ceil, x, y, 48, 86, 72, 40, 0);
      } else {
        setTexPx(ceil, x, y, 10, 22, 16, 0, 0);
      }
    }
  }

  return { wallA, wallB, wallC, floor, ceil };
}

function buildCemeteryTextures(): BiomeTextureSet {
  const wallA = createEmptyTexture();
  const wallB = createEmptyTexture();
  const wallC = createEmptyTexture();
  const floor = createEmptyTexture();
  const ceil = createEmptyTexture();

  const paintStoneWall = (tex: ProceduralTexture, seed: number) => {
    for (let y = 0; y < 64; y++) {
      const isCoping = y < 8;
      const row = (y - 8) >> 4;
      const rowY = (y - 8) & 15;
      const xOff = (row & 1) * 16;
      for (let x = 0; x < 64; x++) {
        const isPost = x < 6 || x > 57;
        const bx = (x + xOff) & 31;
        const grit = (hash2d(x, y, seed + 30) - 0.5) * 18;
        let shade = 128 + grit;
        if (isCoping) {
          shade = 168 - y * 4 + grit * 0.6;
        } else if (isPost) {
          shade = 104 + grit * 0.8;
          if (x === 5 || x === 58) shade = 48;
        } else {
          if (rowY === 0 || bx === 0) shade = 36;
          else if (rowY === 1 || bx === 1) shade += 18;
          else if (rowY === 15 || bx === 31) shade -= 22;
        }
        // Wet rain-darkened bottom
        if (y > 50) shade *= 0.78;
        setTexPx(tex, x, y, shade * 0.90, shade * 0.96, shade * 1.12, 0, y > 52 ? 90 : 0);
      }
    }
  };

  paintStoneWall(wallA, 1);
  paintStoneWall(wallB, 2);
  paintStoneWall(wallC, 3);

  // Cemetery Floor: Rain-slicked churchyard cobblestones & wet earth puddles
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 64; x++) {
      const cx = (x + ((y >> 3) & 1) * 6) % 12;
      const cy = y % 8;
      const isGap = cx === 0 || cy === 0;
      const grit = (hash2d(x, y, 311) - 0.5) * 18;
      let shade = isGap ? 22 : 76 + hash2d(x >> 3, y >> 3, 312) * 28 + grit;
      const puddle = Math.sin(x * 0.16) * Math.cos(y * 0.14) > 0.35;
      setTexPx(
        floor,
        x,
        y,
        shade * 0.84,
        shade * 0.92,
        shade * 1.12 + (puddle ? 16 : 0),
        0,
        puddle ? 210 : 40
      );
    }
  }

  return { wallA, wallB, wallC, floor, ceil };
}

function buildFleshTextures(): BiomeTextureSet {
  const wallA = createEmptyTexture();
  const wallB = createEmptyTexture();
  const wallC = createEmptyTexture();
  const floor = createEmptyTexture();
  const ceil = createEmptyTexture();

  const paintFlesh = (tex: ProceduralTexture, seed: number) => {
    for (let y = 0; y < 64; y++) {
      for (let x = 0; x < 64; x++) {
        const fiber = Math.sin(x * 0.38 + Math.sin(y * 0.18 + seed) * 2.4);
        const rib = Math.sin(x * 0.196 + seed);
        const vein = Math.abs(Math.sin(x * 0.3 + y * 0.22 + seed)) < 0.08;
        const grit = (hash2d(x, y, seed * 41) - 0.5) * 18;

        let r = 132 + fiber * 28 + grit;
        let g = 42 + fiber * 12 + grit * 0.4;
        let b = 50 + fiber * 14 + grit * 0.4;

        // Pale cartilage rib ridge
        if (Math.abs(rib) > 0.86) {
          r += 42;
          g += 34;
          b += 30;
        }
        // Dark throbbing arterial veins
        if (vein) {
          r *= 0.48;
          g *= 0.35;
          b *= 0.45;
        }
        // Wet specular sheen
        const wet = fiber > 0.72 ? 150 : 40;
        setTexPx(tex, x, y, r, g, b, 0, wet);
      }
    }
  };

  paintFlesh(wallA, 1);
  paintFlesh(wallB, 2);
  paintFlesh(wallC, 3);

  // Flesh Floor: wet visceral sinew & bone marrow lattices
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 64; x++) {
      const wave = Math.sin(x * 0.22 + Math.cos(y * 0.22) * 2);
      const grit = (hash2d(x, y, 419) - 0.5) * 14;
      const r = 82 + wave * 24 + grit;
      const g = 22 + wave * 8 + grit * 0.3;
      const b = 28 + wave * 10 + grit * 0.3;
      setTexPx(floor, x, y, r, g, b, 0, wave > 0.35 ? 185 : 50);
    }
  }

  // Flesh Ceiling: ribbed thoracic vault
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 64; x++) {
      const rib = Math.sin(x * 0.295);
      const r = 68 + rib * 24;
      const g = 22 + rib * 10;
      const b = 28 + rib * 10;
      setTexPx(ceil, x, y, r, g, b, 0, 40);
    }
  }

  return { wallA, wallB, wallC, floor, ceil };
}

function buildSanctumTextures(theme: FpsBiomeTheme): BiomeTextureSet {
  const wallA = createEmptyTexture();
  const wallB = createEmptyTexture();
  const wallC = createEmptyTexture();
  const floor = createEmptyTexture();
  const ceil = createEmptyTexture();

  const [tr, tg, tb] = parseHexRgb(theme.trimHex);
  const [wr, wg, wb] = theme.wallRgb;

  const paintSanctumWall = (tex: ProceduralTexture, seed: number, withSigilNiche: boolean) => {
    for (let y = 0; y < 64; y++) {
      for (let x = 0; x < 64; x++) {
        const isPilaster = x < 9 || x > 54;
        const isFlute = isPilaster && (x === 3 || x === 6 || x === 57 || x === 60);
        const isFrieze = (y >= 7 && y <= 10) || (y >= 54 && y <= 57);
        const isSeam = y === 0 || y === 63 || y === 22 || y === 44;
        const grit = (hash2d(x, y, seed * 53) - 0.5) * 14;

        let mult = 0.76;
        if (isPilaster) mult = isFlute ? 0.58 : 0.96;
        if (isSeam && !isPilaster) mult = 0.36;

        let r = wr * mult + grit;
        let g = wg * mult + grit;
        let b = wb * mult + grit;
        let emissive = 0;

        if (isFrieze) {
          const zig = ((x + y) & 3) === 0 ? 1.1 : 0.72;
          r = tr * zig;
          g = tg * zig;
          b = tb * zig;
          emissive = 45;
        }

        // Recessed reliquary panel with glowing boss diamond crest
        if (withSigilNiche && x >= 16 && x <= 47 && y >= 16 && y <= 48) {
          if (x === 16 || x === 47 || y === 16 || y === 48) {
            r = tr * 0.85;
            g = tg * 0.85;
            b = tb * 0.85;
          } else {
            r *= 0.42;
            g *= 0.42;
            b *= 0.42;
            const md = Math.abs(x - 32) + Math.abs(y - 32);
            if (md === 10 || md === 9 || md <= 2) {
              r = tr;
              g = tg;
              b = tb;
              emissive = 210;
            }
          }
        }

        setTexPx(tex, x, y, r, g, b, emissive, 0);
      }
    }
  };

  paintSanctumWall(wallA, 1, false);
  paintSanctumWall(wallB, 2, true);
  paintSanctumWall(wallC, 3, true);

  // Sanctum Floor: inlaid marble/basalt nave mosaic
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 64; x++) {
      const border = x < 4 || x > 59 || y < 4 || y > 59;
      const trim = x === 5 || x === 58 || y === 5 || y === 58;
      const checker = ((x >> 4) + (y >> 4)) & 1;
      const grit = (hash2d(x, y, 509) - 0.5) * 10;
      if (trim) {
        setTexPx(floor, x, y, tr * 0.7, tg * 0.7, tb * 0.7, 35, 110);
      } else {
        const m = border ? 0.24 : checker ? 0.34 : 0.44;
        setTexPx(floor, x, y, wr * m + grit, wg * m + grit, wb * m + grit, 0, 85);
      }
    }
  }

  // Sanctum Ceiling: coffered stone vault
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 64; x++) {
      const rib = x < 5 || x > 58 || y < 5 || y > 58;
      const m = rib ? 0.42 : 0.22;
      setTexPx(ceil, x, y, wr * m, wg * m, wb * m, 0, 0);
    }
  }

  return { wallA, wallB, wallC, floor, ceil };
}

const TEXTURE_CACHE = new Map<string, BiomeTextureSet>();

function getTextureSet(theme: FpsBiomeTheme): BiomeTextureSet {
  const existing = TEXTURE_CACHE.get(theme.id);
  if (existing) return existing;
  let built: BiomeTextureSet;
  if (theme.isBossSanctum || theme.biome === 'SANCTUM') {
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
  const isCrypt = theme.biome === 'CRYPT';
  const isSanctum = theme.isBossSanctum || theme.biome === 'SANCTUM';
  if (!isCrypt && !isSanctum) return lights;

  const [fr, fg, fb] = parseCsvRgb(theme.flameRgb, [248, 194, 112]);

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      if (grid[y][x] !== 1) continue;
      // Matches wallC sconce placement rule
      if (((x * 3 + y * 5) & 7) !== 2) continue;

      // Project light slightly into the adjacent open corridor cell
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
            radius: isSanctum ? 4.4 : 3.7,
            invRadiusSq: 1 / ((isSanctum ? 4.4 : 3.7) ** 2),
            intensity: isSanctum ? 0.68 : 0.74,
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
}: RenderDungeonFrameParams): void {
  const targetW = liteMode ? 320 : 480;
  const targetH = liteMode ? 180 : 270;
  if (state.bufW !== targetW || state.bufH !== targetH) {
    state.bufW = targetW;
    state.bufH = targetH;
    state.offCanvas.width = targetW;
    state.offCanvas.height = targetH;
    state.imgData = state.offCtx.createImageData(targetW, targetH);
    state.u32 = new Uint32Array(state.imgData.data.buffer);
    state.zBuffer = new Float32Array(targetW);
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

  // Rebuild static sconce lights when dungeon layout or theme changes
  const layoutKey = `${layout.id}|${theme.id}`;
  if (state.cachedLayoutKey !== layoutKey) {
    state.cachedLayoutKey = layoutKey;
    state.staticLights = buildStaticWallLights(layout, theme);
    state.prevAngle = cam.angle;
  }

  // Smooth camera motion + turn banking roll
  const targetX = pos.x + 0.5;
  const targetY = pos.y + 0.5;
  const angleDiff = normalizeAngleDiff(dirAngle, cam.angle);

  const posLerp =
    Math.abs(angleDiff) > 0.12
      ? 1 - Math.pow(0.000001, dt)
      : 1 - Math.pow(0.00006, dt);
  const rotLerp = 1 - Math.pow(0.00003, dt);

  const prevX = cam.x;
  const prevY = cam.y;
  cam.x += (targetX - cam.x) * posLerp;
  cam.y += (targetY - cam.y) * posLerp;
  cam.angle += angleDiff * rotLerp;

  // Pad camera cleanly against walls AND solid scenery monuments
  const pad = 0.36;
  const cellX = pos.x;
  const cellY = pos.y;
  const isBlocked = (gx: number, gy: number) =>
    grid[gy]?.[gx] === 1 || solidScenery.has(`${gx},${gy}`);

  if (isBlocked(cellX - 1, cellY) && cam.x < cellX + pad) cam.x = cellX + pad;
  if (isBlocked(cellX + 1, cellY) && cam.x > cellX + 1 - pad) cam.x = cellX + 1 - pad;
  if (isBlocked(cellX, cellY - 1) && cam.y < cellY + pad) cam.y = cellY + pad;
  if (isBlocked(cellX, cellY + 1) && cam.y > cellY + 1 - pad) cam.y = cellY + 1 - pad;

  cam.stepBob *= Math.pow(0.0004, dt);
  if (cam.stepBob < 0.004) cam.stepBob = 0;

  cam.bumpOffset *= Math.pow(0.0008, dt);
  if (cam.bumpOffset < 0.004) cam.bumpOffset = 0;

  // Weighted camera bank & lantern inertia
  const moveDelta = Math.hypot(cam.x - prevX, cam.y - prevY);
  state.swayPhase += moveDelta * 6.5 + dt * 1.1;

  const angleDelta = normalizeAngleDiff(cam.angle, state.prevAngle);
  state.prevAngle = cam.angle;
  const angleVel = angleDelta / dt;
  const targetRoll = Math.max(-0.024, Math.min(0.024, -angleVel * 0.0075));
  state.roll += (targetRoll - state.roll) * (1 - Math.pow(0.0002, dt));

  const targetLagX = Math.max(-28, Math.min(28, -angleVel * 7.5));
  const targetLagY = Math.sin(cam.stepBob * Math.PI) * 14;
  state.lanternLagX += (targetLagX - state.lanternLagX) * (1 - Math.pow(0.0008, dt));
  state.lanternLagY += (targetLagY - state.lanternLagY) * (1 - Math.pow(0.0005, dt));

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

  const bobYFull = Math.sin(cam.stepBob * Math.PI) * 9.5 + Math.sin(state.swayPhase * 0.9) * 1.1;
  const bobYBuf = (bobYFull / 720) * BUF_H;
  const bumpImpulse = Math.sin(cam.bumpOffset * Math.PI) * 0.14 * cam.bumpOffset;
  const camX = cam.x + cam.bumpDirX * bumpImpulse;
  const camY = cam.y + cam.bumpDirY * bumpImpulse;
  const camAngle = cam.angle;

  const dirX = Math.cos(camAngle);
  const dirY = Math.sin(camAngle);
  const planeX = -dirY * FOV_SCALE;
  const planeY = dirX * FOV_SCALE;

  const halfHBuf = BUF_H * 0.5 + bobYBuf;
  const horizonRow = Math.max(0, Math.min(BUF_H, Math.floor(halfHBuf)));
  const posZ = 0.5 * BUF_H;

  const texSet = getTextureSet(theme);
  const u32 = state.u32;
  const zBuffer = state.zBuffer;
  const mapH = grid.length;
  const mapW = grid[0].length;

  // Assemble active nearby point lights (capped to closest 9 for blistering speed)
  const flicker = 1 + Math.sin(t * 7.3) * 0.045 + Math.sin(t * 17.7) * 0.025;
  const allLights: DynamicLight[] = [];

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

  // Exit portal beacon light
  {
    const [pr, pg, pb] = parseCsvRgb(theme.portalGlowRgb, [220, 210, 195]);
    const ex = layout.exit.x + 0.5;
    const ey = layout.exit.y + 0.5;
    if ((ex - camX) ** 2 + (ey - camY) ** 2 < 110) {
      allLights.push({
        x: ex,
        y: ey,
        r: pr / 255,
        g: pg / 255,
        b: pb / 255,
        radius: 4.8,
        invRadiusSq: 1 / (4.8 * 4.8),
        intensity: 0.92 * (0.94 + 0.06 * Math.sin(t * 4.2)),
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

  // Keep closest 8 lights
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
  const lanStrength = 1.05 * flicker;

  // ==========================================================================
  // PASS 1A: SKYBOX (OPEN SKY) OR PERSPECTIVE CEILINGCASTING + FLOORCASTING
  // ==========================================================================
  const rayDirX0 = dirX - planeX;
  const rayDirY0 = dirY - planeY;
  const rayDirX1 = dirX + planeX;
  const rayDirY1 = dirY + planeY;
  const invBufW = 1 / BUF_W;

  if (theme.openSky) {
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
    for (let x = 0; x < BUF_W; x++) {
      const az = camAngle + (x * invBufW - 0.5) * 1.35;
      const a1 = az * 4.5 + tCloudA;
      const a2 = az * 9.0 + tCloudB;
      skySinA[x] = Math.sin(a1);
      skyCosA[x] = Math.cos(a1);
      skySinB[x] = Math.sin(a2);
      skyCosB[x] = Math.cos(a2);
      skyRidge[x] =
        (8 +
          Math.sin(az * 14) * 4 +
          Math.sin(az * 37) * 3 +
          (Math.sin(az * 7) > 0.82 ? 12 : 0)) |
        0;
    }

    for (let y = 0; y < horizonRow; y++) {
      const gradT = horizonRow > 0 ? y / horizonRow : 0;
      const baseR = ctR + (cbR - ctR) * gradT + flashBoost * (1 - gradT * 0.4);
      const baseG = ctG + (cbG - ctG) * gradT + flashBoost * (1 - gradT * 0.35);
      const baseB = ctB + (cbB - ctB) * gradT + flashBoost * 1.15;
      const rowOff = y * BUF_W;
      const bayerRow = (y & 3) * 4;
      const allowCloud = y > 12 && y < horizonRow - 12;
      const sinY1 = Math.sin(y * 0.045);
      const cosY1 = Math.cos(y * 0.045);
      const sinY2 = Math.sin(y * 0.09);
      const cosY2 = Math.cos(y * 0.09);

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

    // Fast projected starfield (68 stars instead of per-pixel hashing)
    for (let s = 0; s < skyStars.length; s++) {
      const st = skyStars[s];
      const diff = normalizeAngleDiff(st.az, camAngle);
      if (Math.abs(diff) > 0.68) continue;
      const sx = Math.floor((diff / 1.35 + 0.5) * BUF_W);
      const sy = Math.floor(st.yNorm * horizonRow);
      if (sx >= 0 && sx < BUF_W && sy >= 0 && sy < horizonRow - skyRidge[sx]) {
        u32[sy * BUF_W + sx] = packRgba(st.bright - 10, st.bright, Math.min(255, st.bright + 18));
      }
    }

    // Pixel-dithered directional pale moon with craters & halo
    const moonWorldAngle = -Math.PI * 0.38;
    const moonDiff = normalizeAngleDiff(moonWorldAngle, camAngle);
    const halfFovRad = Math.atan(FOV_SCALE);
    if (Math.abs(moonDiff) < halfFovRad * 1.45) {
      const moonCx = BUF_W * 0.5 + (Math.tan(moonDiff) / FOV_SCALE) * (BUF_W * 0.5);
      const moonCy = halfHBuf * 0.31;
      const haloR = 54;
      const moonR = 11;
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
    // Perspective Ceilingcasting for enclosed biomes (dynamically matches wallHeightScale)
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
        const tidx = (ty << 6) | tx;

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

  // Perspective Floorcasting with Dynamic Lights & Glossy Wet Puddle Shimmer
  const floorTex = texSet.floor;
  const isFlesh = theme.biome === 'FLESH';
  for (let y = horizonRow; y < BUF_H; y++) {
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
      const tidx = (ty << 6) | tx;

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
  // PASS 1B: 480-COLUMN TEXTURED DDA RAYCASTER WITH LIGHTING, AO & DETAILS
  // ==========================================================================
  const maxHits = theme.openSky ? 3 : 1;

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

    const hits: Array<{ perpDist: number; side: number; mapX: number; mapY: number }> = [];
    let guard = 0;

    while (hits.length < maxHits && guard < 42) {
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

    const primaryHit = hits[0] || { perpDist: 16, side: 0, mapX, mapY };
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

      // Select wall texture variant deterministically per tile
      const tileCode = (hitX * 3 + hitY * 5) & 7;
      let wallTex = texSet.wallA;
      let isWatcherWall = false;
      let isCryptOssuary = false;
      if (theme.biome === 'CRYPT') {
        if (tileCode === 2) wallTex = texSet.wallC; // Torch sconce wall
        else if ((hitX + hitY) % 2 === 0) {
          wallTex = texSet.wallB; // Ossuary skull niche
          isCryptOssuary = true;
        }
      } else if (theme.biome === 'FOREST') {
        wallTex = (hitX + hitY) % 3 === 0 ? texSet.wallB : texSet.wallA;
      } else if (theme.biome === 'FLESH') {
        isWatcherWall = (hitX + hitY) % 2 === 1;
        wallTex = isWatcherWall ? texSet.wallB : texSet.wallA;
      } else if (theme.isBossSanctum) {
        wallTex = (hitX + hitY) % 2 === 0 ? texSet.wallB : texSet.wallA;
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
          ? (baseTexX + Math.round(fastSin(t * 2.5 + vClamped * 9 + hitX) * 1.6)) & TEX_MASK
          : baseTexX;
        const texY = ((vClamped * TEX_SIZE) | 0) & TEX_MASK;
        const tidx = (texY << 6) | texX;

        // Floor/ceiling crevice AO for grounded architectural weight
        let vertAo = 1.0;
        if (vClamped > 0.90) vertAo = 1 - ((vClamped - 0.90) / 0.10) * 0.32;
        else if (!theme.openSky && vClamped < 0.08) vertAo = 0.74 + (vClamped / 0.08) * 0.26;

        let pr = wallTex.r[tidx];
        let pg = wallTex.g[tidx];
        let pb = wallTex.b[tidx];
        let em = wallTex.emissive[tidx] * (1 / 255);

        // Animate Crypt torch flame flicker
        if (em > 0.5 && theme.biome === 'CRYPT') {
          const fWave = 0.86 + 0.14 * fastSin(t * 14 + hitX * 2 + y * 0.4);
          pr = Math.min(255, pr * fWave);
          pg = Math.min(255, pg * fWave);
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
  const halfH = H * 0.5 + bobYFull;
  const stripW = W / BUF_W;

  ctx.save();
  ctx.fillStyle = theme.voidColor;
  ctx.fillRect(0, 0, W, H);

  // Apply subtle camera turn roll with overscan so frame edges stay full
  ctx.translate(W * 0.5, H * 0.5);
  ctx.rotate(state.roll);
  ctx.scale(1.032, 1.032);
  ctx.translate(-W * 0.5, -H * 0.5);

  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(state.offCanvas, 0, 0, BUF_W, BUF_H, 0, 0, W, H);

  // Gather & depth-sort all world billboards
  interface RenderBillboard {
    x: number;
    y: number;
    distSq: number;
    kind: 'LORE' | 'SHRINE' | 'SCENERY' | 'EXIT' | 'ENTITY';
    entity?: FpsEntity;
    shrine?: DungeonShrine;
    sceneryKind?: string;
    isSolidScenery?: boolean;
  }

  const billboards: RenderBillboard[] = [];

  for (const ins of layout.inscriptions) {
    const bx = ins.x + 0.5;
    const by = ins.y + 0.5;
    billboards.push({ x: bx, y: by, distSq: (bx - camX) ** 2 + (by - camY) ** 2, kind: 'LORE' });
  }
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
    billboards.push({
      x: bx,
      y: by,
      distSq: (bx - camX) ** 2 + (by - camY) ** 2,
      kind: 'SCENERY',
      sceneryKind: sc.kind,
      isSolidScenery: solidScenery.has(`${sc.x},${sc.y}`),
    });
  }
  {
    const bx = layout.exit.x + 0.5;
    const by = layout.exit.y + 0.5;
    billboards.push({ x: bx, y: by, distSq: (bx - camX) ** 2 + (by - camY) ** 2, kind: 'EXIT' });
  }
  for (const ent of entities) {
    const bx = ent.x + 0.5;
    const by = ent.y + 0.5;
    billboards.push({
      x: bx,
      y: by,
      distSq: (bx - camX) ** 2 + (by - camY) ** 2,
      kind: 'ENTITY',
      entity: ent,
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
    for (let s = 0; s < spans.length; s++) {
      const [r0, r1] = spans[s];
      ctx.rect(r0 * stripW, 0, (r1 - r0 + 1) * stripW + 0.5, H);
    }
    ctx.clip();

    const floorY = halfH + spriteSize * 0.5;
    const distFade = Math.max(
      0.22,
      Math.min(1, (1.22 / (1 + transformY * 0.21)) + state.lightningAlpha * 0.32)
    );

    if (item.kind === 'LORE') {
      // Flush etched bronze-and-slate floor inscription seal (walkable & diegetic — no upright grey slab!)
      const rw = spriteSize * 0.44;
      const rh = spriteSize * 0.12;
      ctx.save();
      ctx.globalAlpha = 0.85 * distFade;

      // Outer stone seal shadow
      ctx.fillStyle = 'rgba(0,0,0,0.65)';
      ctx.beginPath();
      ctx.ellipse(screenX, floorY - rh * 0.25, rw * 0.54, rh * 0.58, 0, 0, Math.PI * 2);
      ctx.fill();

      // Engraved bronze-slate floor plaque
      ctx.fillStyle = '#1b1817';
      ctx.strokeStyle = theme.trimHex;
      ctx.lineWidth = Math.max(1, 2 / transformY);
      ctx.beginPath();
      ctx.ellipse(screenX, floorY - rh * 0.35, rw * 0.46, rh * 0.46, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Inner glowing occult diamond rune
      ctx.strokeStyle = theme.accentHex;
      ctx.globalAlpha = (0.52 + 0.24 * Math.sin(t * 2.8 + item.x)) * distFade;
      ctx.beginPath();
      ctx.moveTo(screenX, floorY - rh * 0.68);
      ctx.lineTo(screenX + rw * 0.22, floorY - rh * 0.35);
      ctx.lineTo(screenX, floorY - rh * 0.02);
      ctx.lineTo(screenX - rw * 0.22, floorY - rh * 0.35);
      ctx.closePath();
      ctx.stroke();

      // Rising faint sigil dust motes
      ctx.fillStyle = theme.trimHex;
      for (let m = 0; m < 3; m++) {
        const mp = ((t * 0.42 + m * 0.33 + item.x) % 1);
        const mx = screenX + Math.sin(t * 2 + m * 2.4) * rw * 0.22;
        const my = floorY - rh * 0.5 - mp * spriteSize * 0.28;
        ctx.globalAlpha = (1 - mp) * 0.6 * distFade;
        const ms = Math.max(1.5, spriteSize * 0.014);
        ctx.fillRect(mx - ms * 0.5, my - ms * 0.5, ms, ms);
      }
      ctx.restore();
    } else if (item.kind === 'SCENERY') {
      ctx.save();
      ctx.globalAlpha = distFade;

      if (!item.isSolidScenery) {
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
          ctx.strokeStyle = 'rgba(28, 25, 23, 0.65)';
          ctx.lineWidth = Math.max(1, 1.8 / transformY);
          for (let k = 1; k <= 4; k++) {
            const ry = floorY - bh * (k * 0.17);
            const rw = bw * (0.45 - k * 0.07);
            ctx.beginPath();
            ctx.moveTo(screenX - rw, ry);
            ctx.lineTo(screenX + rw, ry);
            ctx.stroke();
          }
        } else {
          // Carved Fluted Stone Pillar with plinth, vertical flutes & capital
          const pw = spriteSize * 0.28;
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

          // Capital & Base Plinth
          ctx.fillStyle = '#47433f';
          ctx.fillRect(px - pw * 0.06, py, pw * 1.12, ph * 0.1);
          ctx.fillRect(px - pw * 0.08, floorY - ph * 0.1, pw * 1.16, ph * 0.1);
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
        ctx.ellipse(screenX, floorY, sw * 0.66, Math.max(2, sw * 0.16), 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Stepped stone altar pedestal & basin
      const pedGrad = ctx.createLinearGradient(sx, sy, sx + sw, sy);
      pedGrad.addColorStop(0, '#44403c');
      pedGrad.addColorStop(0.45, '#1f1b1a');
      pedGrad.addColorStop(1, '#0c0a0a');
      ctx.fillStyle = pedGrad;
      ctx.fillRect(sx + sw * 0.1, floorY - sh * 0.14, sw * 0.8, sh * 0.14);
      ctx.fillRect(sx + sw * 0.22, sy + sh * 0.36, sw * 0.56, sh * 0.5);
      ctx.fillRect(sx + sw * 0.08, sy + sh * 0.26, sw * 0.84, sh * 0.12);

      ctx.strokeStyle = isSpent
        ? '#57534e'
        : isWayfinder
          ? '#38bdf8'
          : '#fbbf24';
      ctx.lineWidth = Math.max(1.2, 2.2 / transformY);
      ctx.strokeRect(sx + sw * 0.22, sy + sh * 0.36, sw * 0.56, sh * 0.5);

      if (!isSpent) {
        // Layered animated ritual flame + radial halo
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
      }
      ctx.restore();
    } else if (item.kind === 'EXIT') {
      const archW = spriteSize * 0.68;
      const archH = spriteSize * 0.90;
      const ax = screenX - archW * 0.5;
      const ay = floorY - archH;

      ctx.save();
      // Floor light spill ahead of portal
      const spill = ctx.createRadialGradient(screenX, floorY, 2, screenX, floorY, archW * 0.85);
      spill.addColorStop(0, `rgba(${theme.portalGlowRgb}, ${(0.42 * distFade).toFixed(2)})`);
      spill.addColorStop(1, `rgba(${theme.portalGlowRgb}, 0)`);
      ctx.fillStyle = spill;
      ctx.beginPath();
      ctx.ellipse(screenX, floorY, archW * 0.85, Math.max(4, archW * 0.18), 0, 0, Math.PI * 2);
      ctx.fill();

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
      ctx.lineWidth = Math.max(1.8, 3.4 / transformY);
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
      vortex.addColorStop(0.75, `rgba(${theme.portalGlowRgb}, 0.26)`);
      vortex.addColorStop(1, 'rgba(6, 5, 8, 0.92)');

      ctx.fillStyle = vortex;
      ctx.beginPath();
      ctx.moveTo(ix, floorY);
      ctx.lineTo(ix, iy + innerH * 0.34);
      ctx.quadraticCurveTo(screenX, iy - innerH * 0.06, ix + innerW, iy + innerH * 0.34);
      ctx.lineTo(ix + innerW, floorY);
      ctx.closePath();
      ctx.fill();

      // Pulsing geometric keystone diamond at arch crown
      const ks = Math.max(3, archW * 0.085);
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
      for (let k = 0; k < 5; k++) {
        const ang = t * 2.2 + k * 1.25;
        const sx2 = screenX + Math.cos(ang) * innerW * 0.28;
        const sy2 = iy + innerH * 0.52 + Math.sin(ang * 1.4) * innerH * 0.26;
        const sz = Math.max(1.5, spriteSize * 0.014);
        ctx.globalAlpha = 0.78 * distFade;
        ctx.fillRect(sx2 - sz * 0.5, sy2 - sz * 0.5, sz, sz);
      }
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
        theme.biome === 'FOREST'
          ? `rgba(110, 231, 183, ${(p.alpha * pulse * 0.72).toFixed(2)})`
          : theme.biome === 'FLESH'
            ? `rgba(251, 113, 133, ${(p.alpha * pulse * 0.65).toFixed(2)})`
            : `rgba(${theme.flameRgb}, ${(p.alpha * pulse * 0.55).toFixed(2)})`;
      ctx.fillRect(p.x, p.y, p.size, p.size);
    }
  }
  ctx.restore();

  // Close camera roll transform before vignette & diegetic handheld lantern
  ctx.restore();

  // ==========================================================================
  // PASS 4B: DIEGETIC FOREGROUND WROUGHT-IRON LANTERN (Clear of Lore & D-Pad)
  // ==========================================================================
  {
    // Positioned at lower right-center (x ≈ 915 on 1280x720) — safely between lore panel and D-pad
    const baseX = 918 + state.lanternLagX + Math.sin(state.swayPhase * 0.85) * 4.5;
    const baseY = 674 + state.lanternLagY + Math.abs(Math.cos(state.swayPhase * 0.85)) * 5.5;
    const swingAngle = (state.lanternLagX * 0.0045) + Math.sin(state.swayPhase * 0.85) * 0.025;

    ctx.save();
    ctx.translate(baseX, baseY);
    ctx.rotate(swingAngle);

    // Subtle warm lantern atmospheric bloom
    const glowR = 148 * flicker;
    const bloom = ctx.createRadialGradient(0, -24, 6, 0, -24, glowR);
    bloom.addColorStop(0, `rgba(${theme.flameRgb}, 0.24)`);
    bloom.addColorStop(0.45, `rgba(${theme.flameRgb}, 0.08)`);
    bloom.addColorStop(1, `rgba(${theme.flameRgb}, 0)`);
    ctx.fillStyle = bloom;
    ctx.beginPath();
    ctx.arc(0, -24, glowR, 0, Math.PI * 2);
    ctx.fill();

    // Wrought-iron top handle & dome cap
    ctx.strokeStyle = '#181514';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, -76, 14, Math.PI, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#1c1817';
    ctx.beginPath();
    ctx.moveTo(-26, -54);
    ctx.lineTo(-14, -70);
    ctx.lineTo(14, -70);
    ctx.lineTo(26, -54);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#3f3834';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Warm glass chamber
    const glassGrad = ctx.createRadialGradient(0, -24, 3, 0, -24, 34);
    glassGrad.addColorStop(0, 'rgba(255, 250, 224, 0.94)');
    glassGrad.addColorStop(0.42, `rgba(${theme.flameRgb}, 0.68)`);
    glassGrad.addColorStop(1, 'rgba(28, 16, 12, 0.85)');
    ctx.fillStyle = glassGrad;
    ctx.beginPath();
    ctx.moveTo(-21, -52);
    ctx.lineTo(21, -52);
    ctx.lineTo(17, 10);
    ctx.lineTo(-17, 10);
    ctx.closePath();
    ctx.fill();

    // Inner flickering candle flame
    const fH = 18 * flicker;
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.moveTo(-5, -10);
    ctx.quadraticCurveTo(Math.sin(t * 15) * 2.5, -12 - fH, 5, -10);
    ctx.quadraticCurveTo(0, -4, -5, -10);
    ctx.fill();

    // Iron vertical cage bars & bottom base
    ctx.strokeStyle = '#171413';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-21, -52);
    ctx.lineTo(-17, 10);
    ctx.moveTo(21, -52);
    ctx.lineTo(17, 10);
    ctx.moveTo(0, -52);
    ctx.lineTo(0, 10);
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
  const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, H * 0.30, W * 0.5, H * 0.5, W * 0.68);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(0.75, 'rgba(0,0,0,0.24)');
  vig.addColorStop(1, 'rgba(0,0,0,0.72)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);

  if (state.lightningAlpha > 0.04) {
    ctx.fillStyle = `rgba(214, 232, 255, ${(state.lightningAlpha * 0.16).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
  }
}
