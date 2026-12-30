import type { DungeonBiome, MegaStyle } from '../data/dungeonLayouts';
import type { FpsBiomeTheme } from './fpsRenderer';

export const TEX_SIZE = 128;
export const TEX_MASK = 127;

export interface ProceduralTexture {
  r: Uint8Array;
  g: Uint8Array;
  b: Uint8Array;
  emissive: Uint8Array; // 0..255 self-illumination
  spec: Uint8Array;     // 0..255 wetness / puddle reflectivity
}

export interface BiomeTextureSet {
  wallA: ProceduralTexture;
  wallB: ProceduralTexture;
  wallC: ProceduralTexture;
  wallD: ProceduralTexture;
  bulkhead?: ProceduralTexture;
  bulkheadB?: ProceduralTexture;
  obsWindow?: ProceduralTexture;
  terminal?: ProceduralTexture;
  terminalDead?: ProceduralTexture;
  breakerOff?: ProceduralTexture;
  breakerOn?: ProceduralTexture;
  weaponLocker?: ProceduralTexture;
  medStation?: ProceduralTexture;
  nachtDoorDebris?: ProceduralTexture;
  nachtStairDebris?: ProceduralTexture;
  nachtWallBuy?: ProceduralTexture;
  nachtWallBuyVolt?: ProceduralTexture;
  nachtWallBuyDefrag?: ProceduralTexture;
  nachtWallBuyArc?: ProceduralTexture;
  nachtWallBuyRail?: ProceduralTexture;
  relic?: ProceduralTexture;
  stencil?: ProceduralTexture;
  soffit?: ProceduralTexture;
  floor: ProceduralTexture;
  ceil: ProceduralTexture;
}

export interface FpsTextureThemeLike {
  id: string;
  biome: DungeonBiome;
  isBossSanctum: boolean;
  megastructure?: boolean;
  megaStyle?: MegaStyle;
  fogColor: string;
  wallLight: string;
  wallDark: string;
  wallAccent: string;
  floorLight: string;
  floorDark: string;
  ceilLight: string;
  ceilDark: string;
  accentHex: string;
}

export function hash2d(x: number, y: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

export function tileValueNoise(x: number, y: number, period: number, seed: number): number {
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

export function fbmTileNoise(x: number, y: number, baseScale: number, seed: number): number {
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

const HEX_CACHE = new Map<string, [number, number, number]>();

/** Drawing asks for the same few theme colours all the time, so each is read once. Never write to the result. */
export function parseHexRgb(hex: string): [number, number, number] {
  let rgb = HEX_CACHE.get(hex);
  if (!rgb) HEX_CACHE.set(hex, (rgb = readHexRgb(hex)));
  return rgb;
}

function readHexRgb(hex: string): [number, number, number] {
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

export function parseCsvRgb(csv: string, fallback: [number, number, number]): [number, number, number] {
  const parts = csv.split(',').map((s) => Number(s.trim()));
  if (parts.length >= 3 && parts.every((n) => Number.isFinite(n))) {
    return [parts[0], parts[1], parts[2]];
  }
  return fallback;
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

// ============================================================================
// PER-ROOM SANCTUM TEXTURES: each post-boss room gets its own wall/floor/ceiling set.
// All colours come from the room theme; the structure of the art is what makes each room unique.
//   Weaver   -> loom hall: timber frames, woven cloth, spools and a spider-web tapestry
//   Zealot   -> penitential nave: ashlar vaulting, lancet windows, chains, blood-washed stone
//   Begotten -> flooded cloister: rubble masonry, rising damp, roots, an egg-and-spiral relief
// Wall C always keeps the sconce flame in the same spot (the wall lights are placed on wall-C tiles).
// ============================================================================
type RmRgb = [number, number, number];
const rmMix = (a: RmRgb, b: RmRgb, k: number): RmRgb => [
  a[0] + (b[0] - a[0]) * k,
  a[1] + (b[1] - a[1]) * k,
  a[2] + (b[2] - a[2]) * k,
];
const rmMul = (a: RmRgb, k: number): RmRgb => [a[0] * k, a[1] * k, a[2] * k];
const rmPut = (tex: ProceduralTexture, x: number, y: number, c: RmRgb, em = 0, spec = 0): void =>
  setTexPx(tex, x, y, c[0], c[1], c[2], em, spec);
const rmSmooth = (a: number, b: number, v: number): number => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// Tile-seamless jittered-cell lookup: d1/d2 = distance to the nearest / second nearest cell centre
function rmCells(x: number, y: number, n: number, seed: number): { d1: number; d2: number; id: number } {
  const cs = TEX_SIZE / n;
  const cx = Math.floor(x / cs);
  const cy = Math.floor(y / cs);
  let d1 = 1e9;
  let d2 = 1e9;
  let id = 0;
  for (let oy = -1; oy <= 1; oy++) {
    for (let ox = -1; ox <= 1; ox++) {
      const gx = cx + ox;
      const gy = cy + oy;
      const wx = ((gx % n) + n) % n;
      const wy = ((gy % n) + n) % n;
      const px = (gx + 0.15 + hash2d(wx, wy, seed) * 0.7) * cs;
      const py = (gy + 0.15 + hash2d(wx, wy, seed + 91) * 0.7) * cs;
      const d = Math.hypot(x - px, y - py);
      if (d < d1) {
        d2 = d1;
        d1 = d;
        id = wy * n + wx;
      } else if (d < d2) d2 = d;
    }
  }
  return { d1, d2, id };
}

// Sconce flame blob shared by all rooms (kept at the original position so wall lights still line up)
function rmSconceFlame(tex: ProceduralTexture, flame: RmRgb): void {
  addTexLightBounce(tex, 64, 54, 48, flame[0] * 0.55, flame[1] * 0.55, flame[2] * 0.55, 0.82);
}
function rmSconceFire(tex: ProceduralTexture, flame: RmRgb): void {
  for (let y = 30; y <= 55; y++) {
    for (let x = 54; x <= 74; x++) {
      const dx = (x - 64) / 7;
      const dy = (y - 46) / 14;
      const d = dx * dx + dy * dy;
      if (d < 1.0) {
        const core = d < 0.35;
        const mid = d < 0.62;
        const c: RmRgb = core ? [255, 250, 235] : mid ? rmMix(flame, [255, 255, 255], 0.45) : flame;
        setTexPx(tex, x, y, c[0], c[1], c[2], core ? 255 : 225, 0);
      }
    }
  }
}

// ---------------------------------------------------------------------------
// THE WEAVER: loom hall
// ---------------------------------------------------------------------------
function buildWeaverTextures(theme: FpsBiomeTheme): BiomeTextureSet {
  const cloth: RmRgb = [theme.wallRgb[0], theme.wallRgb[1], theme.wallRgb[2]];
  const trim = parseHexRgb(theme.trimHex) as RmRgb;
  const flame = parseCsvRgb(theme.flameRgb, trim) as RmRgb;
  const wood: RmRgb = [cloth[0] * 0.27, cloth[1] * 0.19, cloth[2] * 0.12];

  const base = (tex: ProceduralTexture, seed: number, hangers: boolean): void => {
    for (let y = 0; y < TEX_SIZE; y++) {
      for (let x = 0; x < TEX_SIZE; x++) {
        const beam = y < 10 || y >= 118;
        const post = x < 8 || x >= 120;
        if (beam || post) {
          const grain = (hash2d(post && !beam ? x : 0, post && !beam ? 0 : y, seed) - 0.5) * 24 +
            (fbmTileNoise(x, y, 6, seed + 5) - 0.5) * 14;
          let c = rmMul(wood, 1) as RmRgb;
          c = [c[0] + grain, c[1] + grain * 0.8, c[2] + grain * 0.6];
          if (y === 9 || y === 118 || x === 7 || x === 120) c = rmMul(c, 1.6) as RmRgb;
          if (y === 0 || y === 127) c = rmMul(c, 0.6) as RmRgb;
          const stud = ((y < 10 && (y >= 3 && y <= 5) && x % 16 >= 7 && x % 16 <= 9) ||
            (y >= 118 && (y >= 122 && y <= 124) && x % 16 >= 7 && x % 16 <= 9) ||
            (post && y % 24 >= 11 && y % 24 <= 13 && (x % 120) >= 2 && (x % 120) <= 4 && y >= 10 && y < 118));
          if (stud) rmPut(tex, x, y, rmMul(trim, 0.85) as RmRgb, 70, 150);
          else rmPut(tex, x, y, c, 0, 20);
          continue;
        }
        // woven cloth: 2px threads, over/under checker
        const over = ((x >> 1) + (y >> 1)) & 1;
        const sub = over ? (y & 1) : (x & 1);
        let k = (over ? 0.72 : 0.58) * (sub ? 1.0 : 0.84);
        k *= 0.92 + fbmTileNoise(x, y, 8, seed) * 0.16;
        if (y < 18) k *= 0.82 + (y - 10) * 0.02; // shade under the top beam
        if (y > 108) k *= 0.82 + (118 - y) * 0.02;
        let c = rmMul(cloth, k) as RmRgb;
        if (x >= 62 && x <= 65) c = rmMix(c, rmMul(trim, 0.7) as RmRgb, 0.55); // woven gold stripe
        rmPut(tex, x, y, c, 0, 0);
      }
    }
    if (hangers) {
      for (const hx of [26, 54, 90, 108]) {
        const len = 34 + Math.floor(hash2d(hx, 3, seed) * 40);
        for (let y = 10; y < 10 + len; y++) rmPut(tex, hx, y, rmMul(trim, 0.8) as RmRgb, 22, 60);
        rmPut(tex, hx, 10 + len, trim, 90, 120);
        rmPut(tex, hx, 11 + len, trim, 90, 120);
      }
    }
  };

  const wallA = createEmptyTexture();
  const wallB = createEmptyTexture();
  const wallC = createEmptyTexture();
  const wallD = createEmptyTexture();
  const floor = createEmptyTexture();
  const ceil = createEmptyTexture();
  base(wallA, 1, true);
  base(wallB, 2, false);
  base(wallC, 3, false);
  base(wallD, 4, false);

  // B: warp-weighted loom: half-woven diamond band, warp threads converging on stone weights, a shuttle
  const backing = rmMul(cloth, 0.16) as RmRgb;
  for (let y = 14; y <= 112; y++) {
    for (let x = 27; x <= 100; x++) {
      const topBeam = y <= 22;
      const post = x <= 31 || x >= 96;
      if (topBeam || post) {
        const grain = (hash2d(topBeam ? x >> 1 : x, topBeam ? y : y >> 1, 17) - 0.5) * 22;
        let c: RmRgb = [wood[0] * 1.8 + grain, wood[1] * 1.8 + grain * 0.8, wood[2] * 1.8 + grain * 0.6];
        if (y === 14 || y === 22 || x === 27 || x === 100 || (!topBeam && (x === 31 || x === 96))) c = rmMul(c, 1.45) as RmRgb;
        const cap = topBeam && (x <= 30 || x >= 97);
        if (cap) rmPut(wallB, x, y, rmMul(trim, 0.85) as RmRgb, 55, 130);
        else rmPut(wallB, x, y, c, 0, 25);
      } else if (y >= 23 && y <= 98) {
        rmPut(wallB, x, y, backing, 0, 0);
      }
    }
  }
  // warp threads above the cloth, with a heddle rod and loops
  for (let x = 33; x <= 94; x++) {
    const thread = (x - 33) % 3 === 0;
    for (let y = 23; y <= 43; y++) {
      if (thread) rmPut(wallB, x, y, rmMul(trim, (x & 1) ? 0.6 : 0.5) as RmRgb, 14, 50);
    }
  }
  for (let x = 33; x <= 94; x++) {
    for (let y = 32; y <= 33; y++) rmPut(wallB, x, y, rmMul(wood, y === 32 ? 2.6 : 1.5) as RmRgb, 0, 40);
    if ((x - 33) % 6 === 0) { rmPut(wallB, x, 34, trim, 40, 90); rmPut(wallB, x, 35, trim, 40, 90); }
  }
  // the woven band: nested diamonds, finished top edge, ragged bottom edge (still being woven)
  for (let x = 33; x <= 94; x++) {
    const bottom = 75 + Math.floor(hash2d(x, 2, 19) * 3);
    for (let y = 44; y <= bottom; y++) {
      const edge = y <= 46 || y >= bottom - 1;
      const d = Math.abs(x - 63.5) / 4 + Math.abs(y - 60) / 3.2;
      const ring = Math.floor(d) & 1;
      const weft = y & 1 ? 1.0 : 0.88;
      let c: RmRgb;
      let em = 0;
      if (edge) { c = rmMul(trim, 0.7 * weft) as RmRgb; em = 24; }
      else if (ring) { c = rmMul(trim, 0.88 * weft) as RmRgb; em = 36; }
      else { c = rmMul(cloth, 0.3 * weft) as RmRgb; }
      rmPut(wallB, x, y, c, em, 20);
    }
  }
  // hanging warp: each thread converges on the nearest stone weight
  const weightX = [37, 45, 53, 61, 69, 77, 85, 93];
  for (let x0 = 33; x0 <= 94; x0 += 3) {
    let cx = weightX[0];
    for (const wx of weightX) if (Math.abs(wx - x0) < Math.abs(cx - x0)) cx = wx;
    for (let y = 77; y <= 96; y++) {
      const t = rmSmooth(0, 1, (y - 77) / 19);
      rmPut(wallB, Math.round(x0 + (cx - x0) * t), y, rmMul(trim, 0.55) as RmRgb, 14, 50);
    }
  }
  for (const wx of weightX) {
    for (let y = 96; y <= 108; y++) {
      for (let x = wx - 3; x <= wx + 3; x++) {
        const e = Math.hypot((x - wx) / 3.1, (y - 102) / 5.6);
        if (e <= 1) {
          const shade = 0.5 + 0.5 * (1 - (x - (wx - 3.1)) / 6.2);
          let c = rmMul(cloth, 0.42 * (0.7 + shade * 0.6)) as RmRgb;
          if (x === wx && y === 98) c = [8, 6, 6]; // string hole
          rmPut(wallB, x, y, c, 0, 70);
        }
      }
    }
  }
  // shuttle left lying across the loose warp
  for (let x = 66; x <= 92; x++) {
    const hw = 2.8 * (1 - Math.pow((x - 79) / 13, 2));
    for (let y = 86; y <= 91; y++) {
      if (Math.abs(y - 88.5) <= hw) {
        const tip = x <= 68 || x >= 90;
        rmPut(wallB, x, y, tip ? rmMul(trim, 0.9) as RmRgb : rmMul(wood, 2.8 - Math.abs(y - 88.5) * 0.5) as RmRgb, tip ? 60 : 8, 90);
      }
    }
  }
  for (let x = 69; x <= 76; x++) rmPut(wallB, x, 88, rmMul(trim, 0.95) as RmRgb, 50, 110); // thread wound on it

  // C: spindle-whorl sconce
  rmSconceFlame(wallC, flame);
  for (let y = 52; y < 94; y++) {
    for (let x = 48; x <= 80; x++) {
      const dx = Math.abs(x - 64);
      const bowl = y >= 54 && y <= 65 && dx <= 11 - Math.floor((y - 54) * 0.4);
      const stem = y > 65 && y <= 92 && dx <= 2;
      const whorl = (y >= 70 && y <= 72 && dx <= 9) || (y >= 80 && y <= 82 && dx <= 7) || (y >= 88 && y <= 89 && dx <= 5);
      if (bowl || stem || whorl) rmPut(wallC, x, y, rmMul(trim, whorl ? 0.78 : 0.62) as RmRgb, 25, 100);
    }
  }
  rmSconceFire(wallC, flame);

  // D: spider-web tapestry
  const cxw = 64;
  const cyw = 50;
  for (let y = 14; y <= 118; y++) {
    for (let x = 26; x <= 101; x++) {
      const inside = x >= 31 && x <= 96 && y >= 19 && y <= 104;
      const border = x >= 26 && x <= 101 && y >= 14 && y <= 108;
      if (y > 108) {
        // fringe threads
        if (x % 3 === 0 && y <= 108 + 4 + Math.floor(hash2d(x, 9, 11) * 8)) rmPut(wallD, x, y, rmMul(trim, 0.75) as RmRgb, 25, 60);
        continue;
      }
      if (!border) continue;
      if (!inside) {
        const tick = (x + y) % 6 < 2;
        rmPut(wallD, x, y, rmMul(trim, tick ? 0.95 : 0.7) as RmRgb, tick ? 60 : 25, 90);
        continue;
      }
      const weave = ((x + y) & 3) === 0 ? 1.0 : 0.82;
      let c = rmMul(cloth, 0.12 * weave) as RmRgb;
      let em = 0;
      const dx = x - cxw;
      const dy = y - cyw;
      const r = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx);
      const aa = ((ang + Math.PI) / (Math.PI * 2)) * 12;
      const frac = aa - Math.floor(aa);
      const spokeD = Math.min(frac, 1 - frac) * r * ((Math.PI * 2) / 12);
      const rEff = r * (1 + 0.1 * Math.sin(frac * Math.PI));
      const ringHit = [8, 15, 22, 30, 38].some((R) => Math.abs(rEff - R) < 0.75);
      if ((spokeD < 0.75 && r < 44) || (ringHit && r < 44)) {
        c = rmMul(trim, 0.9) as RmRgb;
        em = 70;
      }
      rmPut(wallD, x, y, c, em, em ? 80 : 0);
    }
  }
  // dragline + spider
  for (let y = cyw; y <= 72; y++) rmPut(wallD, cxw, y, trim, 90, 100);
  const spider: Array<[number, number]> = [];
  for (let yy = -4; yy <= 4; yy++) for (let xx = -3; xx <= 3; xx++) if ((xx * xx) / 9 + (yy * yy) / 16 <= 1) spider.push([xx, yy + 79]);
  for (let yy = -2; yy <= 2; yy++) for (let xx = -2; xx <= 2; xx++) if (xx * xx + yy * yy <= 4) spider.push([xx, yy + 72]);
  for (const [sx, sy] of spider) rmPut(wallD, cxw + sx, sy, trim, 140, 150);
  const legs: Array<Array<[number, number]>> = [
    [[3, 76], [8, 72], [12, 74]], [[3, 78], [10, 76], [15, 80]], [[3, 80], [10, 82], [14, 88]], [[3, 82], [8, 87], [10, 93]],
  ];
  for (const leg of legs) {
    for (const sgn of [-1, 1]) {
      for (let i = 0; i < leg.length - 1; i++) {
        const [x0, y0] = leg[i];
        const [x1, y1] = leg[i + 1];
        const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2;
        for (let s = 0; s <= steps; s++) {
          const t = s / steps;
          rmPut(wallD, cxw + sgn * Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t), trim, 130, 140);
        }
      }
    }
  }

  // floor: basket-weave rug with a gold lozenge
  for (let y = 0; y < TEX_SIZE; y++) {
    for (let x = 0; x < TEX_SIZE; x++) {
      const border = x < 7 || x >= 121 || y < 7 || y >= 121;
      const pin = x === 9 || x === 118 || y === 9 || y === 118;
      if (pin) { rmPut(floor, x, y, rmMul(trim, 0.7) as RmRgb, 40, 130); continue; }
      if (border) {
        const stripe = ((x + y) & 7) < 4;
        rmPut(floor, x, y, rmMul(cloth, stripe ? 0.2 : 0.3) as RmRgb, 0, 40);
        continue;
      }
      const bx = x >> 4;
      const by = y >> 4;
      const horiz = (bx + by) & 1;
      const t = horiz ? y & 3 : x & 3;
      let k = (horiz ? 0.40 : 0.30) * (t < 2 ? 1.0 : 0.8);
      k *= 0.9 + fbmTileNoise(x, y, 8, 601) * 0.2;
      let c = rmMul(cloth, k) as RmRgb;
      let em = 0;
      const md = Math.abs(x - 64) + Math.abs(y - 64);
      if (md === 22 || md === 21 || md <= 3) { c = rmMul(trim, 0.85) as RmRgb; em = 45; }
      rmPut(floor, x, y, c, em, 60);
    }
  }
  // ceiling: timber beams over fine warp threads, spool boss
  for (let y = 0; y < TEX_SIZE; y++) {
    for (let x = 0; x < TEX_SIZE; x++) {
      const beam = x < 12 || x >= 116 || y < 12 || y >= 116 || Math.abs(x - 64) < 5 || Math.abs(y - 64) < 5;
      const boss = Math.hypot(x - 64, y - 64) < 10;
      if (boss) {
        const ring = Math.hypot(x - 64, y - 64) > 7;
        rmPut(ceil, x, y, rmMul(trim, ring ? 0.8 : 0.55) as RmRgb, ring ? 55 : 25, 90);
      } else if (beam) {
        const g = (hash2d(x >> 2, y, 13) - 0.5) * 18;
        rmPut(ceil, x, y, [wood[0] * 1.5 + g, wood[1] * 1.5 + g * 0.8, wood[2] * 1.5 + g * 0.6], 0, 20);
      } else {
        const thread = x % 3 === 0;
        rmPut(ceil, x, y, rmMul(thread ? trim : cloth, thread ? 0.3 : 0.1) as RmRgb, thread ? 18 : 0, 0);
      }
    }
  }
  return { wallA, wallB, wallC, wallD, floor, ceil };
}

// ---------------------------------------------------------------------------
// THE ZEALOT: penitential nave
// ---------------------------------------------------------------------------
function buildZealotTextures(theme: FpsBiomeTheme): BiomeTextureSet {
  const stone: RmRgb = [theme.wallRgb[0], theme.wallRgb[1], theme.wallRgb[2]];
  const trim = parseHexRgb(theme.trimHex) as RmRgb;
  const flame = parseCsvRgb(theme.flameRgb, trim) as RmRgb;
  const blood = parseHexRgb(theme.accentSoft) as RmRgb;
  const iron: RmRgb = [38, 34, 38];

  const wallA = createEmptyTexture();
  const wallB = createEmptyTexture();
  const wallC = createEmptyTexture();
  const wallD = createEmptyTexture();
  const floor = createEmptyTexture();
  const ceil = createEmptyTexture();

  const base = (tex: ProceduralTexture, seed: number, drips: boolean): void => {
    for (let y = 0; y < TEX_SIZE; y++) {
      for (let x = 0; x < TEX_SIZE; x++) {
        let c: RmRgb;
        let spec = 0;
        let em = 0;
        if (y < 8) {
          // dentil cornice
          const dent = x % 8 < 4;
          c = rmMul(stone, dent ? 0.74 : 0.46) as RmRgb;
          if (y === 7) c = rmMul(c, 0.55) as RmRgb;
        } else if (y >= 120) {
          c = rmMul(stone, y === 120 ? 0.78 : 0.5) as RmRgb;
        } else if (x >= 112) {
          // engaged column with capital and base rings
          const cyl = Math.sin((Math.PI * (x - 112 + 0.5)) / 16);
          let k = 0.38 + 0.62 * cyl;
          if ((y >= 8 && y <= 15) || (y >= 112 && y <= 119)) k *= (y % 4 < 2 ? 1.18 : 0.8);
          c = rmMul(stone, k) as RmRgb;
          spec = 30;
        } else {
          const course = Math.floor((y - 8) / 28);
          const row = (y - 8) % 28;
          const off = course & 1 ? 32 : 0;
          const bx = (x + off) % 64;
          const block = Math.floor((x + off) / 64);
          const mortar = row === 0 || bx === 0;
          if (mortar) {
            c = rmMul(stone, 0.26) as RmRgb;
          } else {
            let k = 0.62 + (hash2d(block, course, seed) - 0.5) * 0.16 +
              (hash2d(x >> 1, y >> 1, seed + 9) - 0.5) * 0.07 + (fbmTileNoise(x, y, 7, seed + 2) - 0.5) * 0.1;
            if (row === 1 || bx === 1) k *= 1.14;
            if (row === 27 || bx === 63) k *= 0.82;
            c = rmMul(stone, k) as RmRgb;
          }
          if (drips && x < 108) {
            const col = x >> 2;
            const top = 34 + hash2d(col, 0, seed) * 34;
            const len = 16 + hash2d(col, 1, seed) * 66;
            if (hash2d(col, 2, seed) > 0.42 && y > top && y < top + len) {
              const f = 1 - ((y - top) / len) * 0.55;
              c = rmMix(c, rmMul(blood, 0.7) as RmRgb, 0.62 * f);
              spec = 150;
            }
          }
          if (y > 104) c = rmMix(c, rmMul(blood, 0.5) as RmRgb, 0.22);
        }
        rmPut(tex, x, y, c, em, spec);
      }
    }
  };
  base(wallA, 1, true);
  base(wallB, 2, false);
  base(wallC, 3, false);
  base(wallD, 4, false);

  // B: pointed lancet window with lead lattice and a glowing cross
  for (let y = 18; y <= 114; y++) {
    for (let x = 36; x <= 91; x++) {
      const dx = Math.abs(x - 63.5);
      let hw = 22;
      if (y < 50) hw = 22 * (1 - Math.pow((50 - y) / 32, 1.7));
      const inGlass = y >= 18 && y <= 110 && dx <= hw && hw > 0;
      const inSurround = y >= 14 && y <= 114 && dx <= hw + 4 && (y < 50 ? hw + 4 > 0 : true);
      if (inGlass) {
        const t = Math.max(0, Math.min(1, (y - 18) / 92));
        const lead = (x + y) % 14 === 0 || (x - y + 224) % 14 === 0 || dx > hw - 1.2;
        if (lead) { rmPut(wallB, x, y, [22, 16, 18], 0, 80); continue; }
        const glass = rmMix(rmMul(blood, 0.55) as RmRgb, flame, Math.pow(t, 1.4) * 0.9);
        const cross = (x >= 62 && x <= 65 && y >= 26 && y <= 100) || (y >= 54 && y <= 57 && x >= 50 && x <= 77);
        rmPut(wallB, x, y, cross ? rmMix(flame, [255, 255, 255], 0.45) as RmRgb : glass, cross ? 230 : 55 + t * 110, 160);
      } else if (inSurround) {
        const k = y < 50 ? 0.82 : 0.7;
        rmPut(wallB, x, y, rmMul(trim, k * (0.85 + hash2d(x, y, 5) * 0.15)) as RmRgb, 12, 60);
      }
    }
  }

  // C: iron brazier on a hanging chain
  rmSconceFlame(wallC, flame);
  for (let y = 52; y < 100; y++) {
    for (let x = 48; x <= 80; x++) {
      const dx = Math.abs(x - 64);
      const bowl = y >= 54 && y <= 65 && dx <= 11 - Math.floor((y - 54) * 0.4);
      if (bowl) {
        const rim = y === 54 || y === 55;
        rmPut(wallC, x, y, rim ? rmMul(trim, 0.7) as RmRgb : rmMul(iron, 1.0 + (x < 64 ? 0.35 : 0)) as RmRgb, rim ? 80 : 10, 140);
      }
    }
  }
  for (let k = 0; k < 8; k++) {
    const y0 = 66 + k * 4;
    for (let i = 0; i < 4; i++) {
      if (k % 2 === 0) { rmPut(wallC, 63, y0 + i, rmMul(iron, 1.7) as RmRgb, 0, 160); rmPut(wallC, 64, y0 + i, rmMul(iron, 0.9) as RmRgb, 0, 160); }
      else if (i < 2) { for (let xx = 61; xx <= 66; xx++) rmPut(wallC, xx, y0 + i, rmMul(iron, i === 0 ? 1.9 : 1.0) as RmRgb, 0, 160); }
    }
  }
  for (let y = 96; y <= 101; y++) rmPut(wallC, 64, y, rmMul(iron, 1.5) as RmRgb, 0, 140);
  rmSconceFire(wallC, flame);

  // D: swallowtail banner with a lash-scored cross
  for (let y = 14; y <= 110; y++) {
    for (let x = 32; x <= 95; x++) {
      const dx = Math.abs(x - 63.5);
      if (y > 98 && dx < (y - 98) * 1.5) continue; // swallowtail notch
      if (y > 108) continue;
      const rod = y >= 14 && y <= 19;
      if (rod) {
        const end = x <= 36 || x >= 91;
        rmPut(wallD, x, y, end ? rmMul(trim, 0.95) as RmRgb : rmMul(iron, 1.25) as RmRgb, end ? 80 : 0, 120);
        continue;
      }
      const edge = x <= 36 || x >= 91 || y >= 106;
      const pleat = 0.82 + Math.sin(x * 0.9) * 0.12;
      let c = rmMul(blood, 1.05 * pleat) as RmRgb;
      let em = 0;
      if (edge) { c = rmMul(trim, 0.78) as RmRgb; em = 45; }
      else {
        // three lash strokes
        for (let i = 0; i < 3; i++) {
          const ly = 30 + (x - 40) * 0.95 + i * 8 + Math.sin(x * 0.28) * 1.5;
          if (Math.abs(y - ly) < 0.7 && x >= 40 && x <= 86) { c = rmMix(c, rmMul(flame, 0.85) as RmRgb, 0.8); em = 40; }
        }
        const cross = (x >= 61 && x <= 66 && y >= 28 && y <= 94) || (y >= 44 && y <= 49 && x >= 48 && x <= 79);
        const crossEdge = cross && (x === 61 || x === 66 || y === 28 || y === 94 || (y >= 44 && y <= 49 && (y === 44 || y === 49)) || x === 48 || x === 79);
        if (cross) { c = rmMul(trim, crossEdge ? 0.7 : 1.0) as RmRgb; em = crossEdge ? 60 : 110; }
      }
      rmPut(wallD, x, y, c, em, 20);
    }
  }

  // floor: dark marble with an inlaid cruciform
  for (let y = 0; y < TEX_SIZE; y++) {
    for (let x = 0; x < TEX_SIZE; x++) {
      const border = x < 7 || x >= 121 || y < 7 || y >= 121;
      const pin = x === 9 || x === 118 || y === 9 || y === 118;
      const arm = (Math.abs(x - 63.5) < 3 && Math.abs(y - 63.5) < 38) || (Math.abs(y - 63.5) < 3 && Math.abs(x - 63.5) < 38) ||
        (Math.abs(x - 63.5) < 3 && Math.abs(y - 63.5) < 38);
      if (pin || arm) { rmPut(floor, x, y, rmMul(trim, arm ? 0.82 : 0.65) as RmRgb, arm ? 50 : 38, 150); continue; }
      const checker = ((x >> 6) + (y >> 6)) & 1;
      const fbm = fbmTileNoise(x, y, 6, 709);
      const vein = Math.abs(fbm - 0.5) < 0.028 ? 26 : 0;
      const k = border ? 0.2 : checker ? 0.3 : 0.4;
      const diamond = Math.abs(Math.abs(x - 64) + Math.abs(y - 64) - 22) < 1.2;
      const g = (fbm - 0.5) * 16 + vein;
      if (diamond) rmPut(floor, x, y, rmMul(trim, 0.6) as RmRgb, 28, 140);
      else rmPut(floor, x, y, [stone[0] * k + g, stone[1] * k * 0.92 + g, stone[2] * k * 0.92 + g], 0, 120);
    }
  }
  // ceiling: groin vault with a cross boss
  for (let y = 0; y < TEX_SIZE; y++) {
    for (let x = 0; x < TEX_SIZE; x++) {
      const rib = x < 8 || x >= 120 || y < 8 || y >= 120 || Math.abs(x - y) < 4 || Math.abs(x + y - 127) < 4;
      const boss = Math.hypot(x - 63.5, y - 63.5) < 11;
      if (boss) {
        const cross = (Math.abs(x - 63.5) < 2 && Math.abs(y - 63.5) < 8) || (Math.abs(y - 63.5) < 2 && Math.abs(x - 63.5) < 8);
        rmPut(ceil, x, y, rmMul(trim, cross ? 0.95 : 0.55) as RmRgb, cross ? 70 : 20, 90);
      } else {
        const fbm = fbmTileNoise(x, y, 8, 711);
        const k = rib ? 0.4 : 0.17;
        const stain = !rib && fbm > 0.66 ? 0.5 : 1;
        rmPut(ceil, x, y, [
          stone[0] * k * stain + (fbm - 0.5) * 12 + (stain < 1 ? blood[0] * 0.1 : 0),
          stone[1] * k * stain + (fbm - 0.5) * 12,
          stone[2] * k * stain + (fbm - 0.5) * 12,
        ], 0, 0);
      }
    }
  }
  return { wallA, wallB, wallC, wallD, floor, ceil };
}

// ---------------------------------------------------------------------------
// THE BEGOTTEN: flooded cloister
// ---------------------------------------------------------------------------
function buildBegottenTextures(theme: FpsBiomeTheme): BiomeTextureSet {
  const stone: RmRgb = [theme.wallRgb[0], theme.wallRgb[1], theme.wallRgb[2]];
  const trim = parseHexRgb(theme.trimHex) as RmRgb;
  const flame = parseCsvRgb(theme.flameRgb, trim) as RmRgb;
  const growth = parseHexRgb(theme.accentSoft) as RmRgb;

  const wallA = createEmptyTexture();
  const wallB = createEmptyTexture();
  const wallC = createEmptyTexture();
  const wallD = createEmptyTexture();
  const floor = createEmptyTexture();
  const ceil = createEmptyTexture();

  const base = (tex: ProceduralTexture, seed: number, roots: boolean): void => {
    for (let y = 0; y < TEX_SIZE; y++) {
      for (let x = 0; x < TEX_SIZE; x++) {
        const cell = rmCells(x, y, 6, seed * 7 + 3);
        const mortar = cell.d2 - cell.d1 < 1.4;
        const tone = 0.56 + (hash2d(cell.id, 5, seed) - 0.5) * 0.2 + (fbmTileNoise(x, y, 8, seed + 4) - 0.5) * 0.12;
        let c: RmRgb = mortar ? rmMul(stone, 0.3) as RmRgb : rmMul(stone, tone * (cell.d1 < 3 ? 0.92 : 1)) as RmRgb;
        let spec = mortar ? 0 : 20;
        // rising damp: darker, glossier, tinted toward the growth colour near the waterline
        const damp = rmSmooth(48, 100, y);
        c = rmMix(c, rmMul(growth, 0.55) as RmRgb, damp * 0.3 * (mortar ? 1.4 : 1));
        c = rmMul(c, 1 - damp * 0.32) as RmRgb;
        spec += damp * 150;
        // lichen patches
        const patch = fbmTileNoise(x, y, 7, seed + 21);
        if (patch > 0.64 && y > 30) c = rmMix(c, growth, Math.min(0.5, (patch - 0.64) * 5));
        // waterline
        if (y >= 98 && y <= 99) c = rmMul(c, 0.55) as RmRgb;
        // root veins creeping up from below
        if (roots) {
          const v = Math.abs(fbmTileNoise(x, y, 5, seed + 33) - 0.5);
          if (v < 0.014 && y > 56) { c = rmMix(c, rmMul(growth, 1.1) as RmRgb, 0.85); spec = 90; }
        }
        rmPut(tex, x, y, c, 0, spec);
      }
    }
  };
  base(wallA, 1, true);
  base(wallB, 2, false);
  base(wallC, 3, false);
  base(wallD, 4, false);

  // B: round-arched arcade niche with colonnettes and a keystone
  for (let y = 16; y <= 114; y++) {
    for (let x = 26; x <= 101; x++) {
      const dxc = x - 63.5;
      const archCy = 54;
      const inOuter = y >= archCy ? Math.abs(dxc) <= 33 : Math.hypot(dxc, y - archCy) <= 33;
      const inInner = y >= archCy ? Math.abs(dxc) <= 25 : Math.hypot(dxc, y - archCy) <= 25;
      if (!inOuter || y > 112) continue;
      if (!inInner) {
        const ring = y < archCy ? Math.atan2(y - archCy, dxc) : 0;
        const joint = y < archCy && (((ring + Math.PI) / (Math.PI / 8)) % 1) < 0.07;
        const keystone = y < archCy && Math.abs(dxc) < 4 && Math.hypot(dxc, y - archCy) > 25;
        let c = rmMul(trim, keystone ? 0.85 : 0.62) as RmRgb;
        c = rmMul(c, 0.9 + hash2d(x, y, 5) * 0.18) as RmRgb;
        if (joint) c = rmMul(c, 0.6) as RmRgb;
        rmPut(wallB, x, y, c, keystone ? 40 : 10, 60);
      } else {
        // recess: deep shadow, lighter toward the floor with a damp sheen
        const t = rmSmooth(20, 112, y);
        const c = rmMix(rmMul(stone, 0.08) as RmRgb, rmMul(growth, 0.55) as RmRgb, t * 0.5);
        rmPut(wallB, x, y, c, 0, 120 * t);
        // colonnettes at the sides
        if ((Math.abs(dxc) >= 20 && Math.abs(dxc) <= 25) && y > archCy) {
          const cyl = Math.sin(Math.PI * ((Math.abs(dxc) - 20) / 5.5));
          rmPut(wallB, x, y, rmMul(trim, 0.35 + 0.55 * cyl) as RmRgb, 0, 50);
        }
      }
    }
  }
  for (let x = 40; x <= 87; x++) for (let y = 104; y <= 109; y++) rmPut(wallB, x, y, rmMul(trim, y === 104 ? 0.8 : 0.5) as RmRgb, 0, 40);

  // C: scallop-shell sconce on a root tendril
  rmSconceFlame(wallC, flame);
  for (let y = 52; y < 96; y++) {
    for (let x = 46; x <= 82; x++) {
      const dx = x - 64;
      const dy = y - 66;
      const shell = dy <= 0 && dy >= -13 && Math.hypot(dx / 1.7, dy) <= 12;
      if (shell) {
        const a = Math.atan2(dy, dx);
        const rib = Math.abs(((a / (Math.PI / 9)) % 1)) < 0.18;
        rmPut(wallC, x, y, rmMul(trim, rib ? 0.45 : 0.78) as RmRgb, rib ? 10 : 30, 110);
      }
      const tx = 64 + 3 * Math.sin((y - 66) * 0.28);
      if (y > 66 && y <= 94 && Math.abs(x - tx) < 1.5) rmPut(wallC, x, y, rmMul(growth, 1.2) as RmRgb, 6, 90);
    }
  }
  rmSconceFire(wallC, flame);

  // D: egg-and-spiral relief with roots reaching down
  const ex = 64;
  const ey = 52;
  for (let y = 12; y <= 118; y++) {
    for (let x = 30; x <= 97; x++) {
      const e = Math.hypot((x - ex) / 24, (y - ey) / 32);
      const frame = x >= 30 && x <= 97 && y >= 14 && y <= 106;
      if (!frame) continue;
      const edge = x <= 32 || x >= 95 || y <= 16 || y >= 104;
      let c = rmMul(stone, 0.18) as RmRgb;
      let em = 0;
      if (edge) { c = rmMul(trim, 0.6) as RmRgb; em = 20; }
      else if (e <= 1.0) {
        c = rmMul(trim, e > 0.9 ? 0.85 : 0.3 + (1 - e) * 0.2) as RmRgb;
        em = e > 0.9 ? 70 : 0;
        // spiral inside the egg
        const dx = x - ex;
        const dy = y - (ey + 4);
        const r = Math.hypot(dx, dy);
        const th = Math.atan2(dy, dx);
        const turns = (r / 3.1) - th / (Math.PI * 2);
        if (Math.abs(turns - Math.round(turns)) * 3.1 < 0.8 && r < 20) { c = rmMul(trim, 0.95) as RmRgb; em = 90; }
      }
      rmPut(wallD, x, y, c, em, e <= 1 ? 90 : 20);
    }
  }
  for (let k = 0; k < 7; k++) {
    const startX = 50 + k * 4.5;
    for (let y = 84; y <= 124; y++) {
      const t = (y - 84) / 40;
      const px = Math.round(startX + (k - 3) * 6.5 * t + Math.sin(y * 0.3 + k) * 2);
      rmPut(wallD, px, y, rmMul(growth, 1.25) as RmRgb, 8, 100);
    }
  }

  // floor: irregular flagstones, mossy joints and shallow puddles
  for (let y = 0; y < TEX_SIZE; y++) {
    for (let x = 0; x < TEX_SIZE; x++) {
      const cell = rmCells(x, y, 4, 801);
      const joint = cell.d2 - cell.d1 < 2.4;
      const puddle = hash2d(cell.id, 3, 803) < 0.3 && cell.d2 - cell.d1 > 5;
      const fbm = fbmTileNoise(x, y, 6, 805);
      if (joint) { rmPut(floor, x, y, rmMix(rmMul(stone, 0.14) as RmRgb, growth, 0.45 + fbm * 0.4) as RmRgb, 0, 60); continue; }
      if (puddle) {
        const ripple = (Math.floor(cell.d1 / 6) & 1) === 0 ? 1 : 0.88;
        rmPut(floor, x, y, rmMix(rmMul(stone, 0.12 * ripple) as RmRgb, rmMul(trim, 0.2) as RmRgb, 0.35) as RmRgb, 6, 235);
        continue;
      }
      const k = 0.3 + (hash2d(cell.id, 9, 807) - 0.5) * 0.12 + (fbm - 0.5) * 0.1;
      const mossy = fbm > 0.62 ? rmMix(rmMul(stone, k) as RmRgb, growth, 0.45) as RmRgb : rmMul(stone, k) as RmRgb;
      rmPut(floor, x, y, mossy, 0, 90);
    }
  }
  // ceiling: pointed rib vault stained by damp, a few dangling roots
  for (let y = 0; y < TEX_SIZE; y++) {
    for (let x = 0; x < TEX_SIZE; x++) {
      const rib = x < 9 || x >= 119 || y < 9 || y >= 119 ||
        Math.abs(Math.hypot(x, y) - 100) < 3.4 || Math.abs(Math.hypot(127 - x, 127 - y) - 100) < 3.4;
      const fbm = fbmTileNoise(x, y, 8, 811);
      const k = rib ? 0.38 : 0.16;
      let c = rmMul(stone, k) as RmRgb;
      if (!rib && fbm > 0.6) c = rmMix(c, growth, 0.35) as RmRgb;
      const dangle = hash2d(x >> 2, 4, 813) > 0.82 && y < 20 + hash2d(x >> 2, 6, 813) * 50 && !rib && (x % 4 === 1);
      if (dangle) c = rmMul(growth, 1.1) as RmRgb;
      rmPut(ceil, x, y, c, 0, rib ? 50 : 20);
    }
  }
  return { wallA, wallB, wallC, wallD, floor, ceil };
}

function buildSanctumTextures(theme: FpsBiomeTheme): BiomeTextureSet {
  const roomKey = `${theme.id} ${theme.label}`.toUpperCase();
  if (roomKey.includes('WEAVER')) return buildWeaverTextures(theme);
  if (roomKey.includes('ZEALOT')) return buildZealotTextures(theme);
  if (roomKey.includes('BEGOTTEN')) return buildBegottenTextures(theme);
  return buildGenericSanctumTextures(theme);
}

function buildGenericSanctumTextures(theme: FpsBiomeTheme): BiomeTextureSet {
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

export function buildMegastructureTextures(
  style: MegaStyle = 'SUMP',
  corrupted = false,
  /** The number stencilled on the walls, where a style is shared by several sectors. */
  stencilCode?: string
): BiomeTextureSet {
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

  const styleSeed =
    style === 'SUMP'
      ? 0
      : style === 'TRENCH'
        ? 101
        : style === 'GALLERY'
          ? 211
          : style === 'LABYRINTH'
            ? 257
            : style === 'HELIX'
              ? 283
              : style === 'FIREWALL'
                ? 331
                : style === 'FOUNDRY_YARD'
                  ? 409
                  : 307;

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
        } else if (style === 'LABYRINTH') {
          // Antichamber-meets-industrial sterile acoustic monolith panels (32x64) w/ crisp datum hatch grooves
          const px32 = x & 31;
          const py64 = y & 63;
          const blkTone = (hash2d(x >> 5, y >> 6, 647) - 0.5) * 7;
          v = 104 + blkTone + coarse * 0.25 + fine * 0.30;
          if (px32 === 0 || py64 === 0) v -= 30;
          else if (px32 === 1 || py64 === 1) v += 14;
          if (py64 === 32 && px32 >= 6 && px32 <= 25) v -= 18;
          if ((px32 === 6 || px32 === 25) && py64 >= 26 && py64 <= 38) v -= 12;
          rMul = 0.94; gMul = 0.98; bMul = 1.04;
        } else if (style === 'HELIX') {
          // Brushed anodized structural steel plates with diagonal torsion/helix ribs
          const diag = (x + y * 2) & 31;
          const plateY = y & 31;
          v = 76 + (diag < 3 ? -20 : diag < 6 ? 12 : 0) + coarse * 0.45 + fine * 0.5;
          if (plateY === 0 || x === 0 || x === 64) v -= 24;
          if ((y & 63) === 31 && (x & 7) < 4) v += 16;
          rMul = 0.89; gMul = 0.96; bMul = 1.07;
        } else if (style === 'NACHT') {
          // CoD Online Cyborg-Quarantine bunker: weathered olive-charcoal concrete + armored lower wainscoting
          const px64 = x & 63;
          const py64 = y & 63;
          const cracks = valNoise(x * 1.4, y * 0.7, 7, 811);
          if (y >= 84) {
            // Lower armored gunmetal wainscoting with rivets & damp grime
            v = 56 + coarse * 0.45 + fine * 0.45;
            if ((x & 31) === 0) v -= 16;
            if ((x & 31) === 1) v += 8;
            if ((x & 15) === 8 && (y === 89 || y === 121)) v += 24;
            if (y > 112) v -= ((y - 112) / 16) * 18 * (0.5 + damp * 0.6);
            rMul = 0.88; gMul = 0.94; bMul = 0.98;
          } else if (y >= 79 && y <= 83) {
            // Muted oxidized-amber/charcoal quarantine dado stripe
            const stripe = (((x + y) >> 3) & 1) === 0;
            v = stripe ? 92 : 28;
            rMul = stripe ? 1.18 : 0.88; gMul = stripe ? 0.86 : 0.90; bMul = stripe ? 0.42 : 0.92;
          } else {
            // Upper weathered poured concrete with form lines & hairline cracks
            v = 86 + plankTone * 0.65 + coarse * 0.85 + fine * 0.7;
            if (plankEdge) v -= 10;
            if (px64 === 0 || py64 === 0) v -= 12;
            if (cracks > 0.77) v -= (cracks - 0.77) * 85;
            rMul = 0.92; gMul = 0.96; bMul = 0.88;
          }
        } else if (style === 'FOUNDRY_YARD') {
          // Proving Grounds: weathered burnt-rust & dark forged-iron blast plating + amber/black caution chevron dado
          const px64 = x & 63;
          const py64 = y & 63;
          const cracks = valNoise(x * 1.3, y * 0.8, 7, 907);
          if (y >= 86) {
            // Lower riveted forged-iron blast skirt
            v = 52 + coarse * 0.45 + fine * 0.45;
            if ((x & 31) === 0) v -= 16;
            if ((x & 31) === 1) v += 8;
            if ((x & 15) === 8 && (y === 91 || y === 121)) v += 24;
            if (y > 112) v -= ((y - 112) / 16) * 16 * (0.5 + damp * 0.5);
            rMul = 0.92; gMul = 0.88; bMul = 0.86;
          } else if (y >= 78 && y <= 85) {
            // Bold industrial amber/black caution chevron dado stripe
            const stripe = (((x + y) >> 3) & 1) === 0;
            v = stripe ? 104 : 26;
            rMul = stripe ? 1.28 : 0.92; gMul = stripe ? 0.90 : 0.88; bMul = stripe ? 0.34 : 0.86;
          } else {
            // Upper warm terracotta/oxide industrial concrete panels
            v = 92 + plankTone * 0.6 + coarse * 0.8 + fine * 0.65;
            if (plankEdge) v -= 11;
            if (px64 === 0 || py64 === 0) v -= 14;
            if (cracks > 0.78) v -= (cracks - 0.78) * 80;
            rMul = 1.08; gMul = 0.88; bMul = 0.80;
          }
        } else if (style === 'FIREWALL') {
          // Clinical quarantine titanium bulkhead panels with recessed louvers & cyan Port-443 bus strip
          const px32 = x & 31;
          const py32 = y & 31;
          const panelTone = (hash2d(x >> 5, y >> 5, 733) - 0.5) * 7;
          v = 128 + panelTone + coarse * 0.22 + fine * 0.24;
          if (px32 === 0 || py32 === 0) v = 38;
          else if (px32 === 1 || py32 === 1) v += 14;
          else if ((px32 === 4 || px32 === 27) && (py32 === 4 || py32 === 27)) v = 54;
          if (y >= 92 && y <= 116 && (y & 3) === 0 && px32 >= 4 && px32 <= 27) v -= 34;
          if (y >= 61 && y <= 65) {
            v = y === 63 ? 215 : 155;
            rMul = 0.48; gMul = 0.98; bMul = 1.15;
          } else {
            rMul = 0.87; gMul = 0.98; bMul = 1.09;
          }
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
        if (corrupted) {
          const blkH = hash2d(x >> 3, y >> 3, 701);
          const bandH = hash2d(y >> 2, 13, 709);
          const px64 = x & 63;
          const py64 = y & 63;
          // Sheared plate seam leaking raw crimson/cyan carrier bus
          if ((px64 === 0 || py64 === 0) && bandH > 0.52) {
            const isCyan = hash2d(x >> 4, y >> 4, 719) > 0.66;
            if (isCyan) { r = 42; g = 188; b = 220; em = 175; }
            else { r = 212; g = 34; b = 44; em = 190; }
          } else if (blkH > 0.915) {
            // Corrupted 8x8 spatial-cache bit-rot pocket (missing sector tiling)
            const chk = ((x >> 1) ^ (y >> 1)) & 1;
            if (chk === 0) { r = 10; g = 8; b = 14; em = 0; }
            else { r = 165; g = 24; b = 52; em = 145; }
          } else if (bandH > 0.84 && ((x + (y >> 2) * 11) % 32) < 9) {
            // Horizontal data-tear scorch band
            r = r * 0.45 + 58;
            g = g * 0.35 + 14;
            b = b * 0.48 + 20;
            if ((y & 3) === 0) em = 95;
          } else if (damp > 0.74) {
            // Charred conduit discharge blister
            r *= 0.62; g *= 0.56; b *= 0.60;
          }
        }
        setTexPx(wallA, x, y, r, g, b, em, damp > 0.62 ? 22 : 0);
      }

      // --- WALL B: Fluted brutalist concrete / heavy cross-braced girder ---
      {
        if (style === 'NACHT') {
          const ribPhase = x % 16;
          const ribShade = ribPhase < 2 ? -20 : ribPhase < 5 ? 8 : ribPhase < 12 ? 0 : -10;
          let v = 78 + ribShade + coarse * 0.75 + fine * 0.6;
          if (y >= 80 && y <= 85) v = 42 + fine * 0.3;
          const streak = valNoise(x, y * 0.25, 8, 457 + styleSeed);
          if (streak > 0.62) v -= (streak - 0.62) * 56;
          setTexPx(wallB, x, y, v * 0.91, v * 0.95, v * 0.87, 0, 0);
        } else if (style === 'FOUNDRY_YARD') {
          // Heavy corrugated dark-crimson/rust-iron hangar ribbing + horizontal steel tie-band
          const ribPhase = x % 16;
          const ribShade = ribPhase < 2 ? -22 : ribPhase < 5 ? 10 : ribPhase < 12 ? 2 : -12;
          let v = 80 + ribShade + coarse * 0.7 + fine * 0.55;
          if (y >= 56 && y <= 64) v = 40 + fine * 0.3;
          const streak = valNoise(x, y * 0.25, 8, 457 + styleSeed);
          if (streak > 0.64) v -= (streak - 0.64) * 50;
          setTexPx(wallB, x, y, v * 1.04, v * 0.82, v * 0.76, 0, 0);
        } else {
          const ribPhase = x % 16;
          const ribShade = ribPhase < 2 ? -24 : ribPhase < 5 ? 10 : ribPhase < 12 ? 2 : -14;
          let v = (style === 'GALLERY' || style === 'LABYRINTH' ? 94 : 84) + ribShade + coarse * 0.75 + fine * 0.55;
          const isTieBand = (y >= 58 && y <= 68) || y <= 3 || y >= 124;
          if (isTieBand) {
            v = 58 + fine * 0.5;
            if (y === 58 || y === 68) v -= 18;
          }
          const streak = valNoise(x, y * 0.25, 8, 457 + styleSeed);
          if (streak > 0.64) v -= (streak - 0.64) * 52;
          if (corrupted) {
            const bH = hash2d(x >> 3, y >> 4, 727);
            let br = v * 0.88;
            let bg = v * 0.86;
            let bb = v * 0.94;
            let bem = 0;
            if (y === 63 && ((x >> 2) & 1) === 0) {
              br = 215; bg = 36; bb = 44; bem = 185;
            } else if (bH > 0.89) {
              const tear = (x ^ y) & 2;
              br = tear ? 18 : 148; bg = tear ? 14 : 28; bb = tear ? 24 : 54; bem = tear ? 0 : 120;
            } else if (ribPhase < 2 && bH > 0.68) {
              br = 38; bg = 178; bb = 210; bem = 130;
            }
            setTexPx(wallB, x, y, br, bg, bb, bem, 0);
          } else {
            setTexPx(wallB, x, y, v * 0.92, v * 0.97, v * 1.04, 0, 0);
          }
        }
      }

      // --- WALL C: Recessed steel ventilation louver bank + faint crimson status slit ---
      {
        const inHousing = x >= 14 && x <= 113 && y >= 16 && y <= 111;
        const onFrame = inHousing && (x <= 18 || x >= 109 || y <= 20 || y >= 107);
        let r = 80 + coarse * 0.65 + fine * 0.55;
        let g = style === 'NACHT' ? r * 1.01 : style === 'FOUNDRY_YARD' ? r * 0.88 : r * 1.03;
        let b = style === 'NACHT' ? r * 0.92 : style === 'FOUNDRY_YARD' ? r * 0.82 : r * 1.09;
        let em = 0;

        if (onFrame) {
          r = 44 + fine * 0.4;
          g = style === 'FOUNDRY_YARD' ? 40 + fine * 0.4 : 48 + fine * 0.4;
          b = style === 'NACHT' ? 44 + fine * 0.4 : style === 'FOUNDRY_YARD' ? 38 + fine * 0.4 : 56 + fine * 0.4;
        } else if (inHousing) {
          const slat = y % 9;
          const v = slat < 3 ? 20 : slat < 6 ? 44 : 30;
          r = v + fine * 0.3;
          g = v + (style === 'FOUNDRY_YARD' ? 1 : 3) + fine * 0.3;
          b = v + (style === 'NACHT' ? 1 : style === 'FOUNDRY_YARD' ? 0 : 7) + fine * 0.3;
          if (x >= 62 && x <= 65) { r = 40; g = 44; b = 46; }
        }
        if (y >= 8 && y <= 10 && x >= 56 && x <= 71) {
          if (style === 'NACHT') {
            r = 44; g = 178; b = 165; em = 135;
          } else if (style === 'FOUNDRY_YARD') {
            r = 225; g = 135; b = 36; em = 165;
          } else {
            r = 185; g = 34; b = 38; em = 155;
          }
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
        if (corrupted) {
          let dr = v * 0.88;
          let dg = v * 0.88;
          let db = v * 0.96;
          let dem = 0;
          const dBlk = hash2d(x >> 3, y >> 3, 739);
          if (y >= 84 && y <= 88 && x >= 10 && x <= 117) {
            if ((((x + y) >> 3) & 1) === 0 && dBlk > 0.25) {
              dr = 198; dg = 38; db = 34; dem = 160;
            } else {
              dr = 16; dg = 14; db = 18;
            }
          } else if (dBlk > 0.92) {
            dr = 14; dg = 18; db = 26;
            if ((y & 1) === 0) { dr = 44; dg = 195; db = 225; dem = 140; }
          }
          setTexPx(wallD, x, y, dr, dg, db, dem, damp > 0.58 ? 35 : 10);
        } else if (style === 'FOUNDRY_YARD') {
          setTexPx(wallD, x, y, v * 1.02, v * 0.86, v * 0.80, 0, damp > 0.58 ? 30 : 8);
        } else {
          setTexPx(wallD, x, y, v * 0.90, v * 0.96, v * 1.05, 0, damp > 0.58 ? 35 : 10);
        }
      }

      // --- FLOOR: Stratum-specific deck surface ---
      {
        let r = 70;
        let g = 75;
        let b = 82;
        let floorEm = 0;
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
        } else if (style === 'LABYRINTH') {
          // Precision gridded slate datum plates with thin crosshair seams
          const gx = x & 31;
          const gy = y & 31;
          let v = 90 + (hash2d(x >> 5, y >> 5, 653) - 0.5) * 6 + coarse * 0.2 + fine * 0.25;
          if (gx === 0 || gy === 0) v = 28;
          else if (gx === 1 || gy === 1) v = 104;
          else if ((gx === 16 || gy === 16) && ((x + y) & 3) === 0) v -= 18;
          r = v * 0.93; g = v * 0.97; b = v * 1.04;
        } else if (style === 'HELIX') {
          // Helical steel stair-tread diamond floor plating
          const sx = x & 31;
          const sy = y & 31;
          const tread = ((x + y) & 15) < 2;
          let v = 64 + coarse * 0.4 + fine * 0.4;
          if (sx === 0 || sy === 0) v = 24;
          else if (tread) v += 16;
          if ((sx === 4 || sx === 27) && (sy === 4 || sy === 27)) v = 108;
          r = v * 0.89; g = v * 0.96; b = v * 1.06;
        } else if (style === 'FIREWALL') {
          // Sterile cleanroom quarantine floor tiles with subtle calibration crosshairs
          const gx = x & 31;
          const gy = y & 31;
          let v = 108 + (hash2d(x >> 5, y >> 5, 751) - 0.5) * 6 + coarse * 0.18 + fine * 0.2;
          if (gx === 0 || gy === 0) v = 34;
          else if ((gx === 16 && Math.abs(gy - 16) <= 2) || (gy === 16 && Math.abs(gx - 16) <= 2)) v = 148;
          r = v * 0.86; g = v * 0.98; b = v * 1.09;
        } else if (corrupted) {
          // Sector 07 (Destabilized): warped catwalk grating, charred hazard edges & muted sub-deck fault traces
          const cellH = hash2d(x >> 4, y >> 4, 743);
          const bitH = hash2d(x >> 3, y >> 3, 751);
          const shear = cellH > 0.76 ? 2 : 0;
          const border = x < 6 || x >= 122 || y < 6 || y >= 122;
          const barX = ((x + shear) % 8) < 2;
          const barY = (y % 8) < 2;
          const ruptured = cellH > 0.85 && ((x + y) & 15) > 6;

          if (bitH > 0.945) {
            // Muted corrupted cache pocket (low-contrast to prevent walking moire/eye strain)
            const stripeY = (y & 3) === 0;
            r = stripeY ? 72 : 24;
            g = stripeY ? 20 : 16;
            b = stripeY ? 30 : 24;
            floorEm = stripeY ? 42 : 0;
          } else if (border) {
            const stripe = (((x + y) >> 3) & 1) === 0;
            const scorched = bitH > 0.68;
            if (stripe && !scorched) {
              r = 112 + fine * 0.25; g = 38 + fine * 0.15; b = 34;
              floorEm = 28;
            } else {
              const v = (scorched ? 38 : 58) + fine * 0.4;
              r = v * 0.92; g = v * 0.94; b = v * 1.02;
            }
          } else if (!ruptured && (barX || barY)) {
            const scorch = damp > 0.64 ? 0.74 : 1.0;
            const v = (barX && barY ? 68 : 48) + fine * 0.4;
            r = v * 0.94 * scorch + (damp > 0.68 ? 12 : 0);
            g = v * 0.90 * scorch;
            b = v * 0.98 * scorch;
          } else {
            // Exposed sub-deck void + subdued crimson/cyan carrier lines underneath
            const redBus = (y >= 61 && y <= 63) || (x >= 61 && x <= 63);
            const cyanBus = (y === 30 || x === 96) && ((x + y) % 16) < 10;
            if (redBus && cellH > 0.28) {
              r = 128; g = 28; b = 36; floorEm = 82;
            } else if (cyanBus && cellH > 0.40) {
              r = 40; g = 136; b = 158; floorEm = 68;
            } else {
              r = 12; g = 13; b = 18;
            }
          }
        } else if (style === 'NACHT') {
          // Cracked warm-charcoal concrete bunker slabs with flush-baked conduit/drainage channels
          const slabX = x & 63;
          const slabY = y & 63;
          const slabTone = (hash2d(x >> 6, y >> 6, 823) - 0.5) * 10;
          let v = 68 + slabTone + coarse * 0.8 + fine * 0.65;
          const isJoint = slabX === 0 || slabY === 0 || slabX === 63 || slabY === 63;
          if (isJoint) v -= 28;
          else if (slabX === 1 || slabY === 1) v += 6;
          // Flush-baked steel floor conduit / grate trench (x=114..123)
          if (x >= 115 && x <= 122) {
            v = (y & 7) < 2 ? 44 + fine * 0.3 : 18;
            if (x === 118 && (y & 15) === 8) {
              r = 40; g = 110; b = 122; floorEm = 28;
            }
          } else if (x === 114 || x === 123) {
            v = 40;
          }
          const puddle = valNoise(x, y, 18, 521);
          if (puddle > 0.68 && !isJoint && x < 114) {
            v *= 0.78; spec = 38;
          }
          if (floorEm === 0) {
            r = v * 0.94; g = v * 0.96; b = v * 0.89;
          }
        } else if (style === 'FOUNDRY_YARD') {
          // Sun-baked outdoor asphalt/concrete courtyard tarmac with 64x64 slab joints, amber bay stripe & recessed storm grate
          const slabX = x & 63;
          const slabY = y & 63;
          const slabTone = (hash2d(x >> 6, y >> 6, 919) - 0.5) * 9;
          let v = 64 + slabTone + coarse * 0.65 + fine * 0.85;
          const isJoint = slabX === 0 || slabY === 0 || slabX === 63 || slabY === 63;
          if (isJoint) v -= 24;
          else if (slabX === 1 || slabY === 1) v += 5;
          if (x >= 116 && x <= 122) {
            // Muted amber airfield / bay striping
            const stripe = ((y >> 4) & 1) === 0;
            if (stripe) {
              r = 128 + fine * 0.35; g = 86 + fine * 0.25; b = 34 + fine * 0.2;
            } else {
              r = v * 0.96; g = v * 0.88; b = v * 0.84;
            }
          } else if (x >= 102 && x <= 110 && (y & 7) < 3) {
            // Flush recessed iron storm grate
            r = 26; g = 24; b = 24;
          } else {
            r = v * 0.98; g = v * 0.90; b = v * 0.85;
          }
        } else {
          // Clean ABYSS (Sector 00, etc.): Perforated steel catwalk grating with bolted edge stringers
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
        setTexPx(floor, x, y, r, g, b, floorEm, spec);
      }

      // --- SOFFIT: Coffered brutalist concrete ceiling / viaduct underside slab ---
      {
        const cx = x & 63;
        const cy = y & 63;
        const isRib = cx < 6 || cx >= 58 || cy < 6 || cy >= 58;
        let v = (isRib ? 66 : 44) + coarse * 0.55 + fine * 0.45;
        if (cx === 6 || cx === 57 || cy === 6 || cy === 57) v -= 14;
        if ((cx === 3 || cx === 60) && (cy === 3 || cy === 60)) v += 22;
        if (style === 'NACHT') {
          setTexPx(soffit, x, y, v * 0.92, v * 0.94, v * 0.86, 0, 0);
        } else if (style === 'FOUNDRY_YARD') {
          setTexPx(soffit, x, y, v * 0.96, v * 0.86, v * 0.82, 0, 0);
        } else {
          setTexPx(soffit, x, y, v * 0.90, v * 0.96, v * 1.05, 0, 0);
        }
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

  // 1A. BULKHEAD A (tile === 4): well-lit twin-leaf ascent blast door, bright clinical lintel & seam, 'A' stencil
  const bulkhead = cloneWallABase();
  const FONT_LETTER_AB: Record<'A' | 'B', string[]> = {
    A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
    B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  };
  for (let y = 0; y < TEX_SIZE; y++) {
    for (let x = 0; x < TEX_SIZE; x++) {
      const idx = (y << 7) | x;
      const grit = (hash2d(x, y, 761) - 0.5) * 12;
      let r = bulkhead.r[idx];
      let g = bulkhead.g[idx];
      let b = bulkhead.b[idx];
      let em = 0;

      // Bright wide overhead floodlight housing
      if (y >= 10 && y <= 20 && x >= 24 && x <= 103) {
        if (y >= 12 && y <= 18 && x >= 27 && x <= 100) {
          r = 236; g = 246; b = 255; em = 250;
        } else {
          r = 22; g = 26; b = 32;
        }
      }
      // Clinical status indicator LED on right lintel
      if (y >= 12 && y <= 19 && x >= 107 && x <= 114) {
        if (y >= 13 && y <= 18 && x >= 108 && x <= 113) {
          r = 216; g = 248; b = 236; em = 230;
        } else {
          r = 18; g = 20; b = 24;
        }
      }
      if (x >= 18 && x <= 109 && y >= 24) {
        const isFrame = x < 23 || x > 104 || y < 29;
        if (isFrame) {
          r = 34 + grit * 0.4; g = 40 + grit * 0.4; b = 48 + grit * 0.4;
          if (x === 18 || y === 24) { r += 28; g += 30; b += 34; }
        } else {
          const isSeam = x >= 62 && x <= 65;
          if (isSeam) {
            r = 232; g = 244; b = 255; em = 245;
          } else {
            const lx = x < 62 ? x - 23 : x - 66;
            const leafW = 39;
            r = 58 + grit * 0.7; g = 66 + grit * 0.7; b = 76 + grit * 0.7;
            const inUpper = lx >= 5 && lx <= leafW - 6 && y >= 38 && y <= 76;
            const inLower = lx >= 5 && lx <= leafW - 6 && y >= 84 && y <= 118;
            if (inUpper || inLower) {
              const onBorder = lx === 5 || lx === leafW - 6 || y === 38 || y === 76 || y === 84 || y === 118;
              if (onBorder) { r -= 20; g -= 22; b -= 24; }
              else { r -= 8; g -= 8; b -= 7; }
            }
            if (x === 61 || x === 66) { r = 160; g = 192; b = 224; em = 145; }
            if ((lx === 2 || lx === leafW - 3) && (y === 33 || y === 123)) { r = 118; g = 128; b = 140; }
            // 'A' Stencil mark inside right leaf upper panel (x=76..90, y=45..65)
            const agx = Math.floor((x - 76) / 3);
            const agy = Math.floor((y - 45) / 3);
            if (agx >= 0 && agx < 5 && agy >= 0 && agy < 7 && FONT_LETTER_AB.A[agy][agx] === '1') {
              r = 205; g = 226; b = 246; em = 115;
            }
          }
        }
      }
      setTexPx(bulkhead, x, y, r, g, b, em, 0);
    }
  }

  // 1B. BULKHEAD B (tile === 9): recessed dark oxidized blast door, dim crimson interlock, 'B' stencil
  const bulkheadB = cloneWallABase();
  for (let y = 0; y < TEX_SIZE; y++) {
    for (let x = 0; x < TEX_SIZE; x++) {
      const idx = (y << 7) | x;
      const grit = (hash2d(x, y, 773) - 0.5) * 14;
      let r = bulkheadB.r[idx] * 0.92;
      let g = bulkheadB.g[idx] * 0.92;
      let b = bulkheadB.b[idx] * 0.94;
      let em = 0;

      // Dim recessed crimson interlock slit above frame
      if (y >= 13 && y <= 18 && x >= 38 && x <= 89) {
        if (y >= 15 && y <= 16 && x >= 41 && x <= 86) {
          r = 212; g = 38; b = 42; em = 200;
        } else {
          r = 16; g = 18; b = 22;
        }
      }
      // Red hazard strobe dots at frame corners
      if ((y >= 13 && y <= 18) && ((x >= 100 && x <= 105) || (x >= 22 && x <= 27))) {
        if (y >= 14 && y <= 17 && ((x >= 101 && x <= 104) || (x >= 23 && x <= 26))) {
          r = 228; g = 42; b = 44; em = 215;
        } else {
          r = 14; g = 16; b = 20;
        }
      }
      if (x >= 20 && x <= 107 && y >= 25) {
        const isFrame = x < 26 || x > 101 || y < 31;
        if (isFrame) {
          r = 22 + grit * 0.4; g = 25 + grit * 0.4; b = 30 + grit * 0.4;
          if (x === 20 || y === 25) { r += 16; g += 18; b += 20; }
        } else {
          const isSeam = x >= 62 && x <= 65;
          if (isSeam) {
            r = 188; g = 34; b = 38; em = 195;
          } else {
            const lx = x < 62 ? x - 26 : x - 66;
            const leafW = 36;
            r = 34 + grit * 0.8; g = 37 + grit * 0.8; b = 44 + grit * 0.8;
            const inUpper = lx >= 4 && lx <= leafW - 5 && y >= 39 && y <= 77;
            const inLower = lx >= 4 && lx <= leafW - 5 && y >= 85 && y <= 118;
            if (inUpper || inLower) {
              const onBorder = lx === 4 || lx === leafW - 5 || y === 39 || y === 77 || y === 85 || y === 118;
              if (onBorder) { r -= 14; g -= 16; b -= 18; }
              else { r -= 6; g -= 6; b -= 5; }
            }
            if (x === 61 || x === 66) { r = 104; g = 30; b = 34; em = 90; }
            if ((lx === 2 || lx === leafW - 3) && (y === 34 || y === 123)) { r = 82; g = 88; b = 96; }
            // 'B' Stencil mark inside right leaf upper panel (x=76..90, y=46..66)
            const bgx = Math.floor((x - 76) / 3);
            const bgy = Math.floor((y - 46) / 3);
            if (bgx >= 0 && bgx < 5 && bgy >= 0 && bgy < 7 && FONT_LETTER_AB.B[bgy][bgx] === '1') {
              r = 198; g = 54; b = 58; em = 140;
            }
          }
        }
      }
      setTexPx(bulkheadB, x, y, r, g, b, em, 0);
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

  // 3A. DEAD TERMINAL (tile === 12): identical console housing with powered-off dark CRT & unlit LED
  const terminalDead = cloneWallABase();
  for (let y = 26; y <= 127; y++) {
    for (let x = 22; x <= 105; x++) {
      const grit = (hash2d(x, y, 787) - 0.5) * 8;
      if (y >= 98) {
        const pipe = (x >= 36 && x <= 42) || (x >= 84 && x <= 90);
        if (pipe) {
          const ridge = x === 38 || x === 86 ? 82 : x === 36 || x === 84 ? 24 : 48;
          setTexPx(terminalDead, x, y, ridge, ridge + 5, ridge + 11, 0, 0);
        }
        continue;
      }
      const inAlcove = x >= 26 && x <= 101 && y >= 30 && y <= 96;
      if (!inAlcove) {
        const frameV = x === 22 || y === 26 ? 86 : 22;
        setTexPx(terminalDead, x, y, frameV, frameV + 4, frameV + 8, 0, 0);
        continue;
      }
      let r = 38 + grit;
      let g = 43 + grit;
      let b = 50 + grit;
      if (x >= 32 && x <= 95 && y >= 35 && y <= 75) {
        const inGlass = x >= 36 && x <= 91 && y >= 39 && y <= 71;
        if (!inGlass) {
          r = 16; g = 19; b = 23;
        } else {
          // Dark unlit glass with subtle diagonal glass reflection and dead phosphor smudge
          const diag = Math.abs((x - 38) - (y - 38) * 1.45);
          const glint = diag < 2.2 ? 10 : diag < 5.0 ? 4 : 0;
          const burn = y >= 47 && y <= 50 && x >= 44 && x <= 82 && ((x & 3) !== 0) ? 4 : 0;
          r = 11 + glint + grit * 0.25;
          g = 14 + glint + burn + grit * 0.25;
          b = 16 + glint + grit * 0.25;
        }
      } else if (x >= 34 && x <= 93 && y >= 81 && y <= 92) {
        const keyTick = ((x - 36) % 5 < 3) && ((y - 83) % 4 < 2) && x >= 36 && x <= 80;
        r = keyTick ? 64 : 24;
        g = keyTick ? 69 : 27;
        b = keyTick ? 76 : 33;
      }
      // Unlit dead power LED
      if (x >= 87 && x <= 89 && y >= 85 && y <= 87) {
        r = 38; g = 14; b = 15;
      }
      setTexPx(terminalDead, x, y, r, g, b, 0, 0);
    }
  }

  // 3A2. AUXILIARY BREAKER PANELS (tile === 13 locked / 14 tripped)
  const buildBreakerTex = (tripped: boolean) => {
    const tex = cloneWallABase();
    for (let y = 14; y <= 127; y++) {
      for (let x = 18; x <= 109; x++) {
        const grit = (hash2d(x, y, 919) - 0.5) * 9;
        // Heavy copper/steel busbars feeding down into floor (y=102..127)
        if (y >= 102) {
          const bus = (x >= 32 && x <= 42) || (x >= 59 && x <= 69) || (x >= 86 && x <= 96);
          if (bus) {
            const center = x === 37 || x === 64 || x === 91;
            const br = tripped ? (center ? 245 : 178) : (center ? 96 : 56);
            const bg = tripped ? (center ? 168 : 98) : (center ? 82 : 48);
            const bb = tripped ? (center ? 46 : 24) : (center ? 76 : 44);
            setTexPx(tex, x, y, br, bg, bb, tripped && center ? 185 : 0, 0);
          }
          continue;
        }
        // Yellow/black diagonal hazard border (4px outer frame)
        const onHazard = x < 24 || x > 103 || y < 20 || y > 96;
        if (onHazard) {
          const stripe = ((x + y) >> 3) & 1;
          if (stripe) {
            setTexPx(tex, x, y, tripped ? 235 : 196, tripped ? 165 : 124, 24, tripped ? 95 : 28, 0);
          } else {
            setTexPx(tex, x, y, 22 + grit * 0.4, 24 + grit * 0.4, 28 + grit * 0.4, 0, 0);
          }
          continue;
        }
        // Recessed steel cabinet interior
        let r = 34 + grit;
        let g = 39 + grit;
        let b = 46 + grit;
        let em = 0;

        // Top status annunciator bar (y=24..34, x=30..97)
        if (y >= 24 && y <= 34 && x >= 30 && x <= 97) {
          const inLens = y >= 26 && y <= 32 && x >= 33 && x <= 94;
          if (!inLens) {
            r = 16; g = 18; b = 22;
          } else if (tripped) {
            const split = x < 64;
            r = split ? 255 : 72;
            g = split ? 188 : 244;
            b = split ? 48 : 148;
            em = 240;
          } else {
            r = 238; g = 42; b = 42; em = 232;
          }
        }
        // Lever track slot (x=54..73, y=42..86)
        else if (x >= 54 && x <= 73 && y >= 42 && y <= 86) {
          r = 12; g = 14; b = 18;
          if (x >= 61 && x <= 66) {
            r = 26; g = 30; b = 36;
          }
        }
        // Left & right fuse coils (x=32..46 and x=81..95, y=46..84)
        else if (((x >= 32 && x <= 46) || (x >= 81 && x <= 95)) && y >= 46 && y <= 84) {
          const coilBand = (y % 6) < 3;
          if (tripped && coilBand) {
            r = 245; g = 158; b = 36; em = 195;
          } else {
            r = coilBand ? 78 : 42;
            g = coilBand ? 66 : 46;
            b = coilBand ? 58 : 54;
          }
        }

        // Heavy T-bar throw handle (UP when locked y=44..54, SLAMMED DOWN when tripped y=74..84)
        const handleY0 = tripped ? 74 : 44;
        const handleY1 = tripped ? 84 : 54;
        if (y >= handleY0 && y <= handleY1 && x >= 44 && x <= 83) {
          const topEdge = y <= handleY0 + 2;
          if (tripped) {
            r = topEdge ? 252 : 216;
            g = topEdge ? 212 : 142;
            b = topEdge ? 82 : 34;
            em = 175;
          } else {
            r = topEdge ? 248 : 196;
            g = topEdge ? 72 : 34;
            b = topEdge ? 58 : 34;
            em = 160;
          }
        }

        setTexPx(tex, x, y, r, g, b, em, 0);
      }
    }
    return tex;
  };
  const breakerOff = buildBreakerTex(false);
  const breakerOn = buildBreakerTex(true);

  // 3B. WEAPON LOCKER (tile === 10): cyan-lit recessed industrial tooling cabinet with hazard stripes
  const weaponLocker = cloneWallABase();
  for (let y = 18; y <= 116; y++) {
    for (let x = 20; x <= 107; x++) {
      const inFrame = x <= 26 || x >= 101 || y <= 24 || y >= 110;
      const isHazard = (y >= 20 && y <= 24) || (y >= 110 && y <= 114);
      let r = 24;
      let g = 34;
      let b = 46;
      let em = 0;
      if (isHazard) {
        const stripe = ((x + y) >> 3) & 1;
        r = stripe ? 215 : 22;
        g = stripe ? 160 : 24;
        b = stripe ? 28 : 28;
        em = stripe ? 45 : 0;
      } else if (inFrame) {
        r = 58; g = 72; b = 88;
      } else {
        // Interior recessed bay with cyan backlight
        r = 16; g = 42; b = 58; em = 35;
        // Glowing cyan vertical light strips
        if (x <= 30 || x >= 97) {
          r = 56; g = 189; b = 248; em = 210;
        }
        // Arc-Lance silhouette mounted diagonally in center
        const dx = x - 64;
        const dy = y - 66;
        if (Math.abs(dx - dy * 0.45) < 7 && y >= 40 && y <= 92) {
          r = 148; g = 163; b = 184; em = 30;
          if (y >= 42 && y <= 56) {
            r = 201; g = 118; b = 61; em = 40; // copper coil
          }
          if (y >= 38 && y <= 43) {
            r = 224; g = 242; b = 254; em = 230; // prong tip glow
          }
        }
      }
      setTexPx(weaponLocker, x, y, r, g, b, em, 0);
    }
  }

  // 3C. MED-STATION (tile === 11): clinical white/slate housing with emerald bio-gel bay & cross
  const medStation = cloneWallABase();
  for (let y = 18; y <= 116; y++) {
    for (let x = 22; x <= 105; x++) {
      const inOuterRim = x <= 27 || x >= 100 || y <= 23 || y >= 111;
      const inBay = x >= 31 && x <= 96 && y >= 27 && y <= 104;
      let r = 168;
      let g = 182;
      let b = 188;
      let em = 0;
      if (inOuterRim) {
        const rivet = (x === 25 || x === 102) && (y === 21 || y === 113);
        r = rivet ? 46 : 78;
        g = rivet ? 54 : 92;
        b = rivet ? 60 : 98;
      } else if (inBay) {
        // Dark clinical glass backing
        r = 14;
        g = 38;
        b = 34;
        em = 30;
        // Emerald/cyan vertical edge strips
        if (x <= 34 || x >= 93) {
          r = 36;
          g = 224;
          b = 168;
          em = 215;
        }
        // Crisp medical cross centered at (64, 58)
        const inCrossH = x >= 49 && x <= 79 && y >= 53 && y <= 63;
        const inCrossV = x >= 59 && x <= 69 && y >= 43 && y <= 73;
        if (inCrossH || inCrossV) {
          r = 228;
          g = 252;
          b = 244;
          em = 205;
        }
        // Lower bio-gel reservoir bar
        if (x >= 40 && x <= 87 && y >= 84 && y <= 95) {
          const inReservoirBorder = x <= 42 || x >= 85 || y <= 86 || y >= 93;
          if (inReservoirBorder) {
            r = 58;
            g = 82;
            b = 86;
            em = 0;
          } else {
            r = 28;
            g = 232;
            b = 162;
            em = 225;
          }
        }
      }
      setTexPx(medStation, x, y, r, g, b, em, 0);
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
    '4': ['10010', '10010', '10010', '11111', '00010', '00010', '00010'],
    '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
    '6': ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
    '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
    '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
    '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  };
  const codeStr =
    stencilCode ? stencilCode : style === 'SUMP'
      ? '00'
      : style === 'TRENCH'
        ? '01'
        : style === 'GALLERY'
          ? '02'
          : style === 'LABYRINTH'
            ? '03'
            : style === 'HELIX'
              ? '04'
              : '05';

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

  // 6. NACHT BLAST DOOR (tile === 16): heavy twin-leaf armored quarantine bulkhead door
  const nachtDoorDebris = cloneWallABase();
  for (let y = 8; y < 126; y++) {
    for (let x = 8; x < 120; x++) {
      const inFrame = x <= 14 || x >= 113 || y <= 14 || y >= 120;
      const dx = x - 64;
      const seam = Math.abs(dx) <= 1 && y >= 15 && y <= 119;
      const inStripe = ((y >= 16 && y <= 23) || (y >= 110 && y <= 118)) && x >= 15 && x <= 112;
      const inPanel = ((x >= 22 && x <= 56) || (x >= 72 && x <= 105)) && ((y >= 28 && y <= 58) || (y >= 72 && y <= 104));
      const inLock = Math.abs(dx) <= 7 && y >= 58 && y <= 72;
      let r = 42;
      let g = 48;
      let b = 46;
      let em = 0;
      if (inFrame) {
        const rivet = (x === 11 || x === 116) && (y % 18 === 4 || y % 18 === 5);
        r = rivet ? 112 : 30;
        g = rivet ? 116 : 34;
        b = rivet ? 110 : 34;
      } else if (seam) {
        r = 14; g = 16; b = 18;
      } else if (inLock) {
        const core = Math.abs(dx) <= 3 && y >= 62 && y <= 68;
        r = core ? 235 : 22;
        g = core ? 96 : 26;
        b = core ? 32 : 28;
        em = core ? 175 : 0;
      } else if (inStripe) {
        const stripe = ((x + y) >> 3) & 1;
        r = stripe ? 176 : 24;
        g = stripe ? 116 : 26;
        b = stripe ? 26 : 26;
        em = stripe ? 38 : 0;
      } else if (inPanel) {
        const grit = (hash2d(x, y, 919) - 0.5) * 10;
        r = 52 + grit; g = 58 + grit; b = 56 + grit;
      } else {
        const grit = (hash2d(x, y, 919) - 0.5) * 12;
        r = 38 + grit; g = 43 + grit; b = 42 + grit;
      }
      setTexPx(nachtDoorDebris, x, y, r, g, b, em, 0);
    }
  }

  // 6B. NACHT STAIRCASE DEBRIS (tile === 18): jagged concrete rubble, rusted girders, crates & hazard tape
  const nachtStairDebris = createEmptyTexture();
  for (let y = 0; y < TEX_SIZE; y++) {
    for (let x = 0; x < TEX_SIZE; x++) {
      const dx = x - 64;
      const dy = y - 64;
      const beam1 = Math.abs((x - 16) - (127 - y) * 0.78) <= 6;
      const beam2 = Math.abs((x - 110) + (127 - y) * 0.72) <= 5;
      const crate = x >= 22 && x <= 56 && y >= 66 && y <= 112;
      const crateSlats = crate && (y % 12 < 2 || x === 22 || x === 56);
      const rubbleH = hash2d(x >> 2, y >> 2, 947);
      const inRubble = y >= 54 + Math.sin(x * 0.11) * 12 + (rubbleH - 0.5) * 14;
      const onTape = y >= 52 && y <= 58 && x >= 14 && x <= 114 && hash2d(x >> 3, 2, 953) > 0.25;
      let r = 24;
      let g = 27;
      let b = 26;
      let em = 0;
      if (onTape) {
        const stripe = ((x + y) >> 3) & 1;
        r = stripe ? 168 : 26;
        g = stripe ? 112 : 26;
        b = stripe ? 24 : 26;
      } else if (beam1 || beam2) {
        const rust = hash2d(x, y, 911) > 0.55;
        r = rust ? 104 : 66;
        g = rust ? 62 : 70;
        b = rust ? 38 : 72;
      } else if (crate) {
        const wood = (hash2d(x, y, 961) - 0.5) * 14;
        r = (crateSlats ? 54 : 88) + wood;
        g = (crateSlats ? 40 : 66) + wood * 0.8;
        b = (crateSlats ? 28 : 44) + wood * 0.6;
      } else if (inRubble) {
        const chunk = (rubbleH - 0.3) * 48;
        r = 58 + chunk;
        g = 62 + chunk;
        b = 56 + chunk;
      } else {
        // Dark tangled cable / shadow gap
        r = 16; g = 18; b = 18;
      }
      setTexPx(nachtStairDebris, x, y, r, g, b, em, 0);
    }
  }

  // 7. NACHT WALL BUYS (tile === 17): weathered concrete mounting bays with distinct glowing chalk/neon weapon outlines
  const buildWallBuyTex = (
    bRgb: [number, number, number],
    sRgb: [number, number, number],
    cRgb: [number, number, number],
    drawSil: (x: number, y: number) => 'CORE' | 'SIL' | null
  ): ProceduralTexture => {
    const tex = cloneWallABase();
    const isShape = (x: number, y: number) => drawSil(x, y) !== null;
    for (let y = 22; y <= 106; y++) {
      for (let x = 12; x <= 115; x++) {
        const inRim = x <= 16 || x >= 111 || y <= 26 || y >= 102;
        const inBracket =
          (((x >= 18 && x <= 32) || (x >= 95 && x <= 109)) && (y <= 32 || y >= 96)) ||
          (((y >= 28 && y <= 42) || (y >= 86 && y <= 100)) && (x <= 22 || x >= 105));
        const inBottomBar = y >= 90 && y <= 93 && x >= 32 && x <= 95;
        const scan = (y & 3) === 0 ? 0.84 : 1.0;
        let r = 14;
        let g = 22;
        let b = 32;
        let em = 18;
        if (inRim) {
          r = 30; g = 38; b = 48; em = 0;
        } else if (inBracket || inBottomBar) {
          r = bRgb[0]; g = bRgb[1]; b = bRgb[2]; em = 200;
        } else {
          const hit = drawSil(x, y);
          if (hit === 'CORE') {
            r = cRgb[0]; g = cRgb[1]; b = cRgb[2]; em = 248;
          } else if (hit === 'SIL') {
            const onEdge =
              !isShape(x - 1, y) || !isShape(x + 1, y) || !isShape(x, y - 1) || !isShape(x, y + 1);
            if (onEdge) {
              r = Math.min(255, sRgb[0] + 45);
              g = Math.min(255, sRgb[1] + 45);
              b = Math.min(255, sRgb[2] + 45);
              em = 240;
            } else {
              r = sRgb[0] * 0.42 * scan;
              g = sRgb[1] * 0.42 * scan;
              b = sRgb[2] * 0.42 * scan;
              em = 135;
            }
          } else {
            // Subtle dark chalk-board smudge behind weapon
            r = 12; g = 20; b = 28; em = 14;
          }
        }
        setTexPx(tex, x, y, r, g, b, em, 0);
      }
    }
    return tex;
  };

  const nachtWallBuyVolt = buildWallBuyTex([34, 211, 238], [103, 232, 249], [250, 204, 21], (x, y) => {
    if (x >= 52 && x <= 68 && y >= 55 && y <= 59) return 'CORE';
    const inStock = x >= 22 && x <= 37 && y >= 53 && y <= 63 && !(x <= 32 && y >= 57);
    const inRecv = x >= 37 && x <= 80 && y >= 51 && y <= 62;
    const inShroud = x >= 80 && x <= 102 && y >= 53 && y <= 59;
    const inGrip = x >= 41 && x <= 49 && y >= 62 && y <= 78;
    const inMag = x >= 60 && x <= 67 && y >= 62 && y <= 86 && Math.abs(x - 63 - (y - 62) * 0.14) < 3.6;
    const inOptic = x >= 50 && x <= 64 && y >= 45 && y <= 51;
    return inStock || inRecv || inShroud || inGrip || inMag || inOptic ? 'SIL' : null;
  });

  const nachtWallBuyDefrag = buildWallBuyTex([249, 115, 22], [253, 186, 116], [254, 240, 138], (x, y) => {
    if (x >= 48 && x <= 64 && y >= 56 && y <= 61) return 'CORE';
    const inStock = x >= 20 && x <= 40 && y >= 57 && y <= 73 && y - 57 >= (40 - x) * 0.28;
    const inRecv = x >= 40 && x <= 74 && y >= 52 && y <= 65;
    const inTopBbl = x >= 74 && x <= 105 && y >= 52 && y <= 57;
    const inTube = x >= 74 && x <= 98 && y >= 58 && y <= 62;
    const inPump = x >= 64 && x <= 88 && y >= 59 && y <= 68;
    const inGrip = x >= 38 && x <= 47 && y >= 65 && y <= 80;
    return inStock || inRecv || inTopBbl || inTube || inPump || inGrip ? 'SIL' : null;
  });

  const nachtWallBuyArc = buildWallBuyTex([59, 130, 246], [125, 211, 252], [240, 249, 255], (x, y) => {
    if (x >= 70 && x <= 94 && y >= 55 && y <= 61) return 'CORE';
    const inChassis = x >= 24 && x <= 66 && y >= 51 && y <= 67;
    const inProngTop = x >= 64 && x <= 104 && y >= 47 && y <= 53;
    const inProngBot = x >= 64 && x <= 104 && y >= 63 && y <= 69;
    const inGrip = x >= 37 && x <= 48 && y >= 67 && y <= 82;
    const inCell = x >= 46 && x <= 62 && y >= 44 && y <= 51;
    return inChassis || inProngTop || inProngBot || inGrip || inCell ? 'SIL' : null;
  });

  const nachtWallBuyRail = buildWallBuyTex([250, 204, 21], [253, 224, 71], [255, 255, 255], (x, y) => {
    if (x >= 44 && x <= 62 && y >= 52 && y <= 62) return 'CORE';
    const inBbl = x >= 42 && x <= 102 && y >= 47 && y <= 55;
    const inUnder = x >= 58 && x <= 94 && y >= 55 && y <= 60;
    const inCyl = x >= 38 && x <= 60 && y >= 52 && y <= 65;
    const inGrip = x >= 27 && x <= 42 && y >= 62 && y <= 83 && Math.abs(x - 36 + (y - 62) * 0.28) < 6;
    return inBbl || inUnder || inCyl || inGrip ? 'SIL' : null;
  });

  const nachtWallBuy = nachtWallBuyVolt;

  return {
    wallA,
    wallB,
    wallC,
    wallD,
    bulkhead,
    bulkheadB,
    obsWindow,
    terminal,
    terminalDead,
    breakerOff,
    breakerOn,
    weaponLocker,
    medStation,
    nachtDoorDebris,
    nachtStairDebris,
    nachtWallBuy,
    nachtWallBuyVolt,
    nachtWallBuyDefrag,
    nachtWallBuyArc,
    nachtWallBuyRail,
    relic,
    stencil,
    soffit,
    floor,
    ceil,
  };
}

const TEXTURE_CACHE = new Map<string, BiomeTextureSet>();
let SECRET_BULKHEAD_B_CACHE: ProceduralTexture | null = null;

export function getSecretBulkheadTexture(): ProceduralTexture {
  if (SECRET_BULKHEAD_B_CACHE) return SECRET_BULKHEAD_B_CACHE;
  const sump = TEXTURE_CACHE.get('megastructure-sump') || buildMegastructureTextures('SUMP');
  const tex = sump.bulkheadB || sump.bulkhead || sump.wallA;
  SECRET_BULKHEAD_B_CACHE = tex;
  return tex;
}

export function getTextureSet(theme: FpsBiomeTheme): BiomeTextureSet {
  const existing = TEXTURE_CACHE.get(theme.id);
  if (existing) return existing;
  let built: BiomeTextureSet;
  if (theme.megastructure) {
    built = buildMegastructureTextures(
      theme.megaStyle ?? 'SUMP',
      theme.id === 'biome-megastructure-07',
      /^biome-megastructure-(0\d)/.exec(theme.id)?.[1]
    );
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

export function getCleanAbyssTextureSet(): BiomeTextureSet {
  const key = '__clean-abyss__';
  const existing = TEXTURE_CACHE.get(key);
  if (existing) return existing;
  const built = buildMegastructureTextures('ABYSS', false);
  TEXTURE_CACHE.set(key, built);
  return built;
}

export function getCorruptedTrenchTextureSet(): BiomeTextureSet {
  const key = '__corrupt-trench__';
  const existing = TEXTURE_CACHE.get(key);
  if (existing) return existing;
  const built = buildMegastructureTextures('TRENCH', true);
  TEXTURE_CACHE.set(key, built);
  return built;
}
