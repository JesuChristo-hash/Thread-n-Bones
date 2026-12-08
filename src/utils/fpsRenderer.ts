import type { CardDef } from '../data/gameData';
import { getCardArtUrl } from '../data/gameData';
import {
  isSolidDungeonTile,
  type DungeonBiome,
  type DungeonLayout,
  type DungeonShrine,
  type MegaLayerVariant,
  type MegaPortalSwap,
  type MegaStyle,
} from '../data/dungeonLayouts';
import {
  applyPortalX,
  applyPortalY,
  computePortalTransform,
  resolveExitPlane,
  rotateVecX,
  rotateVecY,
  signedDistToPlane,
  type PortalPlaneSpec,
  type PortalTransform,
} from './portalMath';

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
  landingRecoil?: number;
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
  bulkheadB?: ProceduralTexture;
  obsWindow?: ProceduralTexture;
  terminal?: ProceduralTexture;
  weaponLocker?: ProceduralTexture;
  relic?: ProceduralTexture;
  stencil?: ProceduralTexture;
  soffit?: ProceduralTexture;
  floor: ProceduralTexture;
  ceil: ProceduralTexture;
}

export interface CompiledVisualPortal {
  swap: MegaPortalSwap;
  src: PortalPlaneSpec;
  dst: PortalPlaneSpec;
  tr: PortalTransform;
  targetLayerId: string;
}

export interface CachedLayerData {
  layerId: string;
  staticLights: DynamicLight[];
  compiledPortals: CompiledVisualPortal[];
  layer: MegaLayerVariant | null;
}

export interface PortalViewSlot {
  active: boolean;
  targetLayerId: string;
  vCamX: number;
  vCamY: number;
  vDirX: number;
  vDirY: number;
  vPlaneX: number;
  vPlaneY: number;
  vEyeZ: number;
  exitPlane: PortalPlaneSpec;
  minCol: number;
  maxCol: number;
  colEnterDist: Float32Array;
  colClipTop: Int16Array;
  colClipBot: Int16Array;
}

interface DdaBranch {
  mapX: number;
  mapY: number;
  stepX: number;
  stepY: number;
  deltaDistX: number;
  deltaDistY: number;
  sideDistX: number;
  sideDistY: number;
  curLayerId: string;
  curGrid: number[][];
  curFloorHGrid: number[][];
  curCeilHGrid: number[][] | null;
  curCeilTopGrid: number[][] | null;
  curWallHGrid: number[][] | null;
  curPortals: CompiledVisualPortal[];
  curLights: DynamicLight[];
  curCamX: number;
  curCamY: number;
  curRayDirX: number;
  curRayDirY: number;
  curLanX: number;
  curLanY: number;
  curEyeZ: number;
  curH: number;
  curCeilH: number;
  curCeilTop: number;
  yClipTop: number;
  yClipBottom: number;
  portalBounces: number;
  guard: number;
  vCamX: number;
  vCamY: number;
  vDirX: number;
  vDirY: number;
  vPlaneX: number;
  vPlaneY: number;
  vEyeZ: number;
  viewKey: string;
  drawAbyss: boolean;
}

interface FlatDdaHit {
  perpDist: number;
  side: number;
  mapX: number;
  mapY: number;
  hitCamX: number;
  hitCamY: number;
  hitRayDirX: number;
  hitRayDirY: number;
}

interface FramePassContext {
  ctx: CanvasRenderingContext2D;
  state: FpsRendererState;
  layout: DungeonLayout;
  theme: FpsBiomeTheme;
  grid: number[][];
  entities: FpsEntity[];
  usedShrineIds: Set<string>;
  solidScenery: Set<string>;
  spriteCache: Map<string, HTMLImageElement>;
  cam: FpsCameraState;
  stalker: FpsStalkerState | null;
  megaEnemies: FpsMegaEnemy[];
  megaProjectiles: FpsMegaProjectile[];
  megaWeapon: FpsMegaWeaponState | null;
  debugOverlay?: {
    showBoundaries: boolean;
    highlightStalker: boolean;
  };
  liteMode: boolean;
  t: number;
  dt: number;
  angleDelta: number;
  BUF_W: number;
  BUF_H: number;
  invBufW: number;
  mapW: number;
  mapH: number;
  W: number;
  H: number;
  halfH: number;
  camX: number;
  camY: number;
  camAngle: number;
  dirX: number;
  dirY: number;
  planeX: number;
  planeY: number;
  invDet: number;
  eyeZ: number;
  halfHBuf: number;
  horizonRow: number;
  posZ: number;
  rayDirX0: number;
  rayDirY0: number;
  rayDirX1: number;
  rayDirY1: number;
  texSet: BiomeTextureSet;
  u32: Uint32Array;
  zBuffer: Float32Array;
  floorHGrid: number[][] | null;
  activeBaseKey: string;
  baseCompiledPortals: CompiledVisualPortal[];
  activeLights: DynamicLight[];
  numLights: number;
  flicker: number;
  maxLights: number;
  maxHits: number;
  maxDdaSteps: number;
  lanX: number;
  lanY: number;
  lanR: number;
  lanG: number;
  lanB: number;
  lanStrength: number;
  baseAmbient: number;
  fogR: number;
  fogG: number;
  fogB: number;
  fogDensity: number;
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
  depthBuf: Float32Array;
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
  cachedLayerMap: Map<string, CachedLayerData>;
  portalViews: PortalViewSlot[];
  colDirectMaxDist: Float32Array;
  colDirectPortalTop: Int16Array;
  colDirectPortalBot: Int16Array;
  skySinA: Float32Array;
  skyCosA: Float32Array;
  skySinB: Float32Array;
  skyCosB: Float32Array;
  skyRidge: Int16Array;
  skyStars: Array<{ az: number; yNorm: number; bright: number }>;
  acuityFogLut: Float32Array;
  acuityFlatLut: Float32Array;
  acuityLutFogDensity: number;
  vignetteCanvas: HTMLCanvasElement | null;
  framePortalKeyToSlot: Map<string, PortalViewSlot>;
  layerLightsCache: Map<string, DynamicLight[]>;
  megaFarTop: Int16Array;
  megaMidPier: Uint8Array;
  megaTrussCut: Uint8Array;
  megaCableCol: Uint8Array;
  megaBeaconCol: Uint8Array;
  beamEnter: Float32Array;
  beamExit: Float32Array;
  beamCeilH: Float32Array;
  beamTopH: Float32Array;
  beamClipTop: Int16Array;
  beamClipBot: Int16Array;
  beamInside: Uint8Array;
  beamEyeZ: Float32Array;
  beamCamX: Float32Array;
  beamCamY: Float32Array;
  beamDirX: Float32Array;
  beamDirY: Float32Array;
  flatHitPool: FlatDdaHit[];
  branchStack: DdaBranch[];
}

const BUF_W = 640;
const BUF_H = 360;
const TEX_SIZE = 128;
const TEX_MASK = 127;
const FOV_SCALE = 0.74;

// Wall u-coordinate. wallX is the world-space fraction along the wall face, which runs
// mirrored on screen for two of the four face orientations (side 0 with rayDirX < 0,
// side 1 with rayDirY > 0). Flip those so asymmetric art (text, glyphs) reads the same on every face.
function wallTexU(wallX: number, side: number, rayDirX: number, rayDirY: number): number {
  const u = Math.min(TEX_MASK, Math.max(0, (wallX * TEX_SIZE) | 0));
  return (side === 0 ? rayDirX < 0 : rayDirY > 0) ? TEX_MASK - u : u;
}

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

function packRgba(r: number, g: number, b: number): number {
  const ri = r <= 0 ? 0 : r >= 255 ? 255 : r | 0;
  const gi = g <= 0 ? 0 : g >= 255 ? 255 : g | 0;
  const bi = b <= 0 ? 0 : b >= 255 ? 255 : b | 0;
  return IS_LITTLE_ENDIAN
    ? 0xff000000 | (bi << 16) | (gi << 8) | ri
    : (ri << 24) | (gi << 16) | (bi << 8) | 0xff;
}

function wrapRel(d: number, size: number, wrapAround?: boolean): number {
  if (!wrapAround) return d;
  let r = d % size;
  if (r > size * 0.5) r -= size;
  else if (r < -size * 0.5) r += size;
  return r;
}

function compilePortalList(swaps?: MegaPortalSwap[]): CompiledVisualPortal[] {
  const out: CompiledVisualPortal[] = [];
  if (!swaps) return out;
  for (let pi = 0; pi < swaps.length; pi++) {
    const swap = swaps[pi];
    if (!swap.visualPlane) continue;
    const src = swap.visualPlane;
    const dst = resolveExitPlane(src, swap.exitPlane, swap.offsetX ?? 0, swap.offsetY ?? 0);
    const tr = computePortalTransform(src, dst, swap.offsetZ ?? 0);
    out.push({ swap, src, dst, tr, targetLayerId: swap.targetLayerId });
  }
  return out;
}

function getCachedLayer(
  state: FpsRendererState,
  activeBaseKey: string,
  lid: string
): CachedLayerData | undefined {
  if (!lid || lid === activeBaseKey || lid === 'zealot-base') {
    const direct = state.cachedLayerMap.get(lid);
    if (direct && lid === activeBaseKey) return direct;
    return state.cachedLayerMap.get('__base');
  }
  return state.cachedLayerMap.get(lid) || state.cachedLayerMap.get('__base');
}

function registerPortalViewColumn(
  state: FpsRendererState,
  bufW: number,
  bufH: number,
  viewKey: string,
  targetLayerId: string,
  vCamX: number,
  vCamY: number,
  vDirX: number,
  vDirY: number,
  vPlaneX: number,
  vPlaneY: number,
  vEyeZ: number,
  exitPlane: PortalPlaneSpec,
  col: number,
  enterDist: number,
  clipTop: number,
  clipBot: number
): void {
  let slot = state.framePortalKeyToSlot.get(viewKey);
  if (!slot) {
    for (let k = 0; k < state.portalViews.length; k++) {
      if (!state.portalViews[k].active) {
        slot = state.portalViews[k];
        break;
      }
    }
    if (!slot) return;
    slot.active = true;
    slot.targetLayerId = targetLayerId;
    slot.vCamX = vCamX;
    slot.vCamY = vCamY;
    slot.vDirX = vDirX;
    slot.vDirY = vDirY;
    slot.vPlaneX = vPlaneX;
    slot.vPlaneY = vPlaneY;
    slot.vEyeZ = vEyeZ;
    slot.exitPlane = exitPlane;
    slot.minCol = bufW;
    slot.maxCol = -1;
    slot.colEnterDist.fill(999);
    slot.colClipTop.fill(0);
    slot.colClipBot.fill(bufH - 1);
    state.framePortalKeyToSlot.set(viewKey, slot);
  }
  if (col < slot.minCol) slot.minCol = col;
  if (col > slot.maxCol) slot.maxCol = col;
  if (enterDist < slot.colEnterDist[col]) {
    slot.colEnterDist[col] = enterDist;
  }
  slot.colClipTop[col] = clipTop;
  slot.colClipBot[col] = clipBot;
}

function getLayerLightsForFrameModule(
  fc: FramePassContext,
  lid: string,
  refX: number,
  refY: number
): DynamicLight[] {
  const { state, activeBaseKey, layout, theme, usedShrineIds, mapW, mapH, t, flicker, maxLights } = fc;
  const cacheKey = `${lid}|${Math.round(refX * 2)},${Math.round(refY * 2)}`;
  const cached = state.layerLightsCache.get(cacheKey);
  if (cached) return cached;

  const entry = getCachedLayer(state, activeBaseKey, lid);
  const sLights = entry ? entry.staticLights : state.staticLights;
  const isBase = !lid || lid === activeBaseKey || lid === '__base' || lid === 'zealot-base';
  const targetLayer = isBase ? null : entry?.layer;
  const scList = targetLayer ? targetLayer.scenery : layout.scenery || [];
  const exitObj = targetLayer ? targetLayer.exit : layout.exit;
  const list: DynamicLight[] = [];

  if (!theme.megastructure) {
    const rangeSq = layout.id === 'post-boss-zealot' ? 160 : 85;
    for (let i = 0; i < sLights.length; i++) {
      const sl = sLights[i];
      const d2 = (sl.x - refX) ** 2 + (sl.y - refY) ** 2;
      if (d2 < rangeSq) {
        list.push({
          ...sl,
          intensity: sl.intensity * (0.92 + 0.08 * Math.sin(t * 8.1 + sl.x * 2.3 + sl.y * 1.7)),
        });
      }
    }
  } else {
    for (let i = 0; i < sLights.length; i++) {
      const sl = sLights[i];
      const dx = isBase ? wrapRel(sl.x - refX, mapW, theme.wrapAround) : sl.x - refX;
      const dy = isBase ? wrapRel(sl.y - refY, mapH, theme.wrapAround) : sl.y - refY;
      if (dx * dx + dy * dy < 160) {
        list.push({
          ...sl,
          x: isBase ? refX + dx : sl.x,
          y: isBase ? refY + dy : sl.y,
        });
      }
    }
    for (const sc of scList) {
      if (sc.kind !== 'SIGNAL_PYLON') continue;
      const dx = isBase ? wrapRel(sc.x + 0.5 - refX, mapW, theme.wrapAround) : sc.x + 0.5 - refX;
      const dy = isBase ? wrapRel(sc.y + 0.5 - refY, mapH, theme.wrapAround) : sc.y + 0.5 - refY;
      if (dx * dx + dy * dy < 160) {
        const pulse = 0.45 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(t * 1.9 + sc.x * 1.3 + sc.y * 0.7), 2);
        list.push({
          x: isBase ? refX + dx : sc.x + 0.5,
          y: isBase ? refY + dy : sc.y + 0.5,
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

  if (exitObj && exitObj.x >= 0 && exitObj.y >= 0) {
    const [pr, pg, pb] = parseCsvRgb(theme.portalGlowRgb, [220, 210, 195]);
    const edx = isBase ? wrapRel(exitObj.x + 0.5 - refX, mapW, theme.wrapAround) : exitObj.x + 0.5 - refX;
    const edy = isBase ? wrapRel(exitObj.y + 0.5 - refY, mapH, theme.wrapAround) : exitObj.y + 0.5 - refY;
    if (edx * edx + edy * edy < (theme.megastructure ? 180 : 110)) {
      list.push({
        x: isBase ? refX + edx : exitObj.x + 0.5,
        y: isBase ? refY + edy : exitObj.y + 0.5,
        r: pr / 255,
        g: pg / 255,
        b: pb / 255,
        radius: theme.megastructure ? 5.6 : 4.8,
        invRadiusSq: 1 / ((theme.megastructure ? 5.6 : 4.8) ** 2),
        intensity: (theme.megastructure ? 0.72 : 0.92) * (0.94 + 0.06 * Math.sin(t * 4.2)),
      });
    }
  }

  if (isBase) {
    for (const sh of layout.shrines || []) {
      if (usedShrineIds.has(sh.id)) continue;
      const sx = sh.x + 0.5;
      const sy = sh.y + 0.5;
      if ((sx - refX) ** 2 + (sy - refY) ** 2 > 90) continue;
      const isWayfinder = sh.kind === 'WAYFINDER_BRAZIER';
      list.push({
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
  }

  list.sort(
    (a, b) =>
      (a.x - refX) ** 2 + (a.y - refY) ** 2 - ((b.x - refX) ** 2 + (b.y - refY) ** 2)
  );
  const trimmed = list.slice(0, maxLights);
  state.layerLightsCache.set(cacheKey, trimmed);
  return trimmed;
}

function ensureAcuityLuts(state: FpsRendererState, fogDensity: number): void {
  if (state.acuityLutFogDensity === fogDensity) return;
  state.acuityLutFogDensity = fogDensity;
  const fogLut = state.acuityFogLut;
  const flatLut = state.acuityFlatLut;
  for (let i = 0; i < 768; i++) {
    const d = i * 0.0625;
    if (d <= 4.5) {
      fogLut[i] = (d / 4.5) * 0.14;
      flatLut[i] = 0;
    } else if (d <= 13.5) {
      const mt = (d - 4.5) * (1 / 9.0);
      fogLut[i] = 0.14 + mt * 0.54;
      flatLut[i] = mt * 0.68;
    } else {
      fogLut[i] = Math.min(1, 0.68 + (1 - Math.exp(-(d - 13.5) * fogDensity * 1.4)) * 0.32);
      flatLut[i] = 0.68;
    }
  }
}

function getCellFloorH(fhG: number[][], gx: number, gy: number, mapW: number, mapH: number): number {
  const wx = gx >= 0 && gx < mapW ? gx : ((gx % mapW) + mapW) % mapW;
  const wy = gy >= 0 && gy < mapH ? gy : ((gy % mapH) + mapH) % mapH;
  return fhG[wy][wx];
}

function getCellCeilH(chG: number[][] | null, gx: number, gy: number, mapW: number, mapH: number): number {
  if (!chG) return 99;
  const wx = gx >= 0 && gx < mapW ? gx : ((gx % mapW) + mapW) % mapW;
  const wy = gy >= 0 && gy < mapH ? gy : ((gy % mapH) + mapH) % mapH;
  return chG[wy][wx];
}

function getCellCeilTop(cthG: number[][] | null, gx: number, gy: number, mapW: number, mapH: number): number {
  if (!cthG) return 99;
  const wx = gx >= 0 && gx < mapW ? gx : ((gx % mapW) + mapW) % mapW;
  const wy = gy >= 0 && gy < mapH ? gy : ((gy % mapH) + mapH) % mapH;
  return cthG[wy][wx];
}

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
    if (layout.megastructure) {
      const baseH = layout.floorH ? layout.floorH[sc.y]?.[sc.x] ?? 0 : 0;
      let nearObstacle = false;
      for (let dy = -1; dy <= 1 && !nearObstacle; dy++) {
        for (let dx = -1; dx <= 1 && !nearObstacle; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = sc.x + dx;
          const ny = sc.y + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) {
            nearObstacle = true;
          } else if (isSolidDungeonTile(grid[ny][nx])) {
            nearObstacle = true;
          } else if (layout.floorH && Math.abs((layout.floorH[ny]?.[nx] ?? 0) - baseH) > 0.45) {
            nearObstacle = true;
          }
        }
      }
      if (nearObstacle) continue;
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
        let v = (style === 'GALLERY' || style === 'LABYRINTH' ? 94 : 84) + ribShade + coarse * 0.75 + fine * 0.55;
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
  };
  const codeStr =
    style === 'SUMP'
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

  return {
    wallA,
    wallB,
    wallC,
    wallD,
    bulkhead,
    bulkheadB,
    obsWindow,
    terminal,
    weaponLocker,
    relic,
    stencil,
    soffit,
    floor,
    ceil,
  };
}

const TEXTURE_CACHE = new Map<string, BiomeTextureSet>();
let SECRET_BULKHEAD_B_CACHE: ProceduralTexture | null = null;

function getSecretBulkheadTexture(): ProceduralTexture {
  if (SECRET_BULKHEAD_B_CACHE) return SECRET_BULKHEAD_B_CACHE;
  const sump = TEXTURE_CACHE.get('megastructure-sump') || buildMegastructureTextures('SUMP');
  const tex = sump.bulkheadB || sump.bulkhead || sump.wallA;
  SECRET_BULKHEAD_B_CACHE = tex;
  return tex;
}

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

interface MegaRawSprite {
  w: number;
  h: number;
  r: Uint8Array;
  g: Uint8Array;
  b: Uint8Array;
  a: Uint8Array;
  em: Uint8Array;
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
  arcLanceIdle: HTMLCanvasElement;
  arcLanceFire: HTMLCanvasElement;
  specimenIdleRaw: MegaRawSprite;
  specimenAlertRaw: MegaRawSprite;
  specimenDeadRaw: MegaRawSprite;
  constructIdleRaw: MegaRawSprite;
  constructAlertRaw: MegaRawSprite;
  constructDeadRaw: MegaRawSprite;
  arcBoltRaw: MegaRawSprite;
  enemyPulseRaw: MegaRawSprite;
  cardMonument: HTMLCanvasElement[];
  obsBooth: HTMLCanvasElement[];
  stalkerIdle: HTMLCanvasElement[];
  stalkerAlert: HTMLCanvasElement[];
  chainBaseRaw: MegaRawSprite;
  chainLinkRaw: MegaRawSprite;
  conduitBaseRaw: MegaRawSprite;
  conduitSegRaw: MegaRawSprite;
  pylonOffRaw: MegaRawSprite;
  pylonOnRaw: MegaRawSprite;
  stalkerIdleRaw: MegaRawSprite[];
  stalkerLensRaw: MegaRawSprite[];
  stalkerChaseRaw: MegaRawSprite[];
}

let MEGA_PIXEL_SPRITES: MegaPixelSpriteBank | null = null;

interface DungeonPropSpriteBank {
  pillarBase: MegaRawSprite;
  pillarShaft: MegaRawSprite;
  pillarCap: MegaRawSprite;
  headstone: MegaRawSprite;
  deadTree: MegaRawSprite;
  sarcophagus: MegaRawSprite;
  boneSpire: MegaRawSprite;
  rubble: MegaRawSprite;
}

let DUNGEON_PROP_SPRITES: DungeonPropSpriteBank | null = null;
let PROP_SCRATCH_CANVAS: HTMLCanvasElement | null = null;
let PROP_SCRATCH_CTX: CanvasRenderingContext2D | null = null;
let PROP_SCRATCH_IMG: ImageData | null = null;
let PROP_SCRATCH_U32: Uint32Array | null = null;

function getDungeonPropSprites(): DungeonPropSpriteBank {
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

  // Modular Gothic Stone Pillar: Cap (24x12), Shaft (24x32), Base (24x12)
  const pillarCap = bake(24, 12, (px) => {
    for (let y = 0; y < 12; y++) {
      const pad = y < 4 ? 0 : y < 8 ? 2 : 4;
      for (let x = pad; x < 24 - pad; x++) {
        const bevel = x === pad ? 34 : x === 23 - pad ? -36 : 0;
        const shade = (1 - (x / 23) * 0.45) * 165 + bevel + (y === 0 || y === 4 || y === 8 ? 22 : y === 3 || y === 7 ? -26 : 0);
        const n = hash(x, y) * 0.6;
        px(x, y, shade + n, shade - 4 + n, shade - 10 + n);
      }
    }
  });

  const pillarShaft = bake(24, 32, (px) => {
    for (let y = 0; y < 32; y++) {
      const isBand = y >= 14 && y <= 17;
      const pad = isBand ? 3 : 4;
      for (let x = pad; x < 24 - pad; x++) {
        const rel = (x - 4) / 15;
        const cyl = Math.sin(Math.max(0, Math.min(1, rel)) * Math.PI);
        const flute = !isBand && (x === 7 || x === 11 || x === 12 || x === 16) ? -34 : 0;
        const seam = y % 8 === 0 ? -24 : 0;
        const base = isBand ? 118 + (y === 14 ? 26 : y === 17 ? -24 : 0) : 92 + cyl * 72 + flute + seam;
        const n = hash(x, y) * 0.65;
        px(x, y, base + n, base - (isBand ? 12 : 4) + n, base - (isBand ? 22 : 10) + n);
      }
    }
  });

  const pillarBase = bake(24, 12, (px) => {
    for (let y = 0; y < 12; y++) {
      const pad = y < 4 ? 4 : y < 8 ? 2 : 0;
      for (let x = pad; x < 24 - pad; x++) {
        const bevel = x === pad ? 30 : x === 23 - pad ? -34 : 0;
        const shade = (1 - (x / 23) * 0.45) * 150 + bevel + (y === 0 || y === 4 || y === 8 ? 20 : y === 11 ? -30 : 0);
        const n = hash(x, y) * 0.6;
        px(x, y, shade + n, shade - 5 + n, shade - 11 + n);
      }
    }
  });

  // Weathered Headstone (24x34)
  const headstone = bake(24, 34, (px) => {
    for (let y = 0; y < 34; y++) {
      for (let x = 0; x < 24; x++) {
        if (y >= 29) {
          // Stepped plinth
          if (x >= 1 && x <= 22) {
            const v = 115 - x * 2 + (y === 29 ? 20 : 0) + hash(x, y) * 0.5;
            px(x, y, v, v, v + 6);
          }
          continue;
        }
        const dx = (x - 11.5) / 8.5;
        const archY = y < 9 ? (9 - y) / 9 : 0;
        if (x < 3 || x > 20 || (y < 9 && dx * dx + archY * archY > 1.05)) continue;
        // Chipped top-right corner
        if (x >= 17 && y <= 6 && x - y > 13) continue;
        const edge = x === 3 ? 28 : x === 20 ? -32 : 0;
        let v = 148 - (x - 3) * 3.1 + edge + hash(x, y) * 0.7;
        // Carved cross & epitaph lines
        const isCross = (x >= 11 && x <= 12 && y >= 8 && y <= 17) || (x >= 8 && x <= 15 && y >= 11 && y <= 12);
        const isText = (y === 21 || y === 24) && x >= 6 && x <= 17 && (x % 2 === 0);
        if (isCross || isText) v -= 48;
        px(x, y, v, v + 2, v + 8);
      }
    }
  });

  // Gnarled Dead Tree (48x56)
  const deadTree = bake(48, 56, (px) => {
    const drawSeg = (x0: number, y0: number, x1: number, y1: number, r0: number, r1: number) => {
      const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2;
      for (let s = 0; s <= steps; s++) {
        const u = steps === 0 ? 0 : s / steps;
        const cx = x0 + (x1 - x0) * u;
        const cy = y0 + (y1 - y0) * u;
        const rad = r0 + (r1 - r0) * u;
        const ir = Math.ceil(rad);
        for (let oy = -ir; oy <= ir; oy++) {
          for (let ox = -ir; ox <= ir; ox++) {
            if (ox * ox + oy * oy <= rad * rad + 0.2) {
              const tx = Math.round(cx + ox);
              const ty = Math.round(cy + oy);
              const shade = ox < 0 ? 118 : ox === 0 ? 84 : 52;
              const n = hash(tx, ty) * 0.7;
              px(tx, ty, shade + n, shade - 6 + n, shade - 10 + n);
            }
          }
        }
      }
    };
    // Roots & main trunk
    drawSeg(17, 55, 22, 46, 2.2, 3.0);
    drawSeg(31, 55, 26, 46, 2.2, 3.0);
    drawSeg(24, 55, 23, 24, 4.2, 2.6);
    drawSeg(23, 24, 25, 14, 2.4, 1.3);
    // Twisted branches
    drawSeg(23, 30, 11, 18, 2.0, 1.0);
    drawSeg(11, 18, 4, 8, 1.0, 0.5);
    drawSeg(14, 21, 12, 9, 1.0, 0.5);
    drawSeg(24, 27, 36, 16, 2.0, 1.0);
    drawSeg(36, 16, 44, 7, 1.0, 0.5);
    drawSeg(32, 20, 35, 8, 1.0, 0.5);
    drawSeg(24, 17, 19, 5, 1.1, 0.5);
  });

  // Carved Stone Sarcophagus (36x22)
  const sarcophagus = bake(36, 22, (px) => {
    for (let y = 0; y < 22; y++) {
      for (let x = 0; x < 36; x++) {
        if (y >= 18) {
          const v = 104 - x * 1.1 + (y === 18 ? 18 : 0) + hash(x, y) * 0.5;
          px(x, y, v, v - 4, v - 8);
          continue;
        }
        if (y < 5) {
          const pad = 5 - y;
          if (x < pad || x >= 36 - pad) continue;
          const v = 162 - x * 1.4 + (y === 0 ? 22 : 0) + hash(x, y) * 0.5;
          px(x, y, v, v - 5, v - 10);
          continue;
        }
        if (x < 2 || x > 33) continue;
        let v = 136 - x * 1.5 + (x === 2 ? 24 : x === 33 ? -26 : 0) + hash(x, y) * 0.6;
        const isFrame = (y === 7 || y === 15) && x >= 5 && x <= 30;
        const isRib = (x === 5 || x === 30 || x === 17 || x === 18) && y >= 7 && y <= 15;
        if (isFrame || isRib) v -= 34;
        px(x, y, v, v - 4, v - 9);
      }
    }
  });

  // Fused Bone Spire (22x44)
  const boneSpire = bake(22, 44, (px) => {
    for (let y = 2; y < 44; y++) {
      const tNorm = (y - 2) / 42;
      const halfW = 1.2 + tNorm * 8.5;
      for (let x = 0; x < 22; x++) {
        const dx = x - 10.5;
        if (Math.abs(dx) > halfW) continue;
        let v = 212 - (dx + halfW) * 5.2 + hash(x, y) * 0.6;
        // Rib serrations
        if (y > 18 && y % 6 === 0 && Math.abs(dx) > 2) v -= 46;
        // Embedded skull sentinel around y=12..18
        if (y >= 11 && y <= 17 && Math.abs(dx) <= 3.2) {
          v = 228 - Math.abs(dx) * 12;
          if ((y === 14 || y === 15) && (Math.abs(dx - 1.5) < 0.9 || Math.abs(dx + 1.5) < 0.9)) {
            v = 24;
          }
        }
        px(x, y, v, v - 4, v - 12);
      }
    }
  });

  // Walkable Scattered Rubble (24x10)
  const rubble = bake(24, 10, (px) => {
    const stones = [
      [3, 4, 8, 9, 130],
      [9, 6, 15, 9, 108],
      [14, 3, 21, 9, 144],
      [6, 2, 11, 6, 120],
    ];
    for (const [x0, y0, x1, y1, base] of stones) {
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          if ((x === x0 || x === x1) && y === y0) continue;
          const v = base - (x - x0) * 6 + (y === y0 ? 22 : 0) + hash(x, y) * 0.7;
          px(x, y, v, v - 4, v - 8);
        }
      }
    }
  });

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

function drawLitPixelSprite(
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
    PROP_SCRATCH_CANVAS.width = 64;
    PROP_SCRATCH_CANVAS.height = 64;
    PROP_SCRATCH_CTX = PROP_SCRATCH_CANVAS.getContext('2d');
    if (PROP_SCRATCH_CTX) {
      PROP_SCRATCH_IMG = PROP_SCRATCH_CTX.createImageData(64, 64);
      PROP_SCRATCH_U32 = new Uint32Array(PROP_SCRATCH_IMG.data.buffer);
    }
  }
  if (!PROP_SCRATCH_CTX || !PROP_SCRATCH_IMG || !PROP_SCRATCH_U32) return;

  const w = spr.w;
  const h = spr.h;
  const u32 = PROP_SCRATCH_U32;
  for (let y = 0; y < h; y++) {
    const srcOff = y * w;
    const dstOff = y * 64;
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

  const bakeRawSprite = (
    w: number,
    h: number,
    draw: (px: (x: number, y: number, r: number, g: number, b: number, a?: number, emissive?: number) => void) => void
  ): MegaRawSprite => {
    const rArr = new Uint8Array(w * h);
    const gArr = new Uint8Array(w * h);
    const bArr = new Uint8Array(w * h);
    const aArr = new Uint8Array(w * h);
    const emArr = new Uint8Array(w * h);
    const setPx = (x: number, y: number, r: number, g: number, b: number, a = 255, emissive = 0) => {
      const ix = x | 0;
      const iy = y | 0;
      if (ix < 0 || ix >= w || iy < 0 || iy >= h) return;
      const idx = iy * w + ix;
      rArr[idx] = Math.max(0, Math.min(255, r | 0));
      gArr[idx] = Math.max(0, Math.min(255, g | 0));
      bArr[idx] = Math.max(0, Math.min(255, b | 0));
      aArr[idx] = Math.max(0, Math.min(255, a | 0));
      emArr[idx] = Math.max(0, Math.min(255, emissive | 0));
    };
    draw(setPx);
    return { w, h, r: rArr, g: gArr, b: bArr, a: aArr, em: emArr };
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

  const rectRaw = (
    px: (x: number, y: number, r: number, g: number, b: number, a?: number, em?: number) => void,
    x0: number,
    y0: number,
    rw: number,
    rh: number,
    r: number,
    g: number,
    b: number,
    em = 0
  ) => {
    for (let y = y0; y < y0 + rh; y++) {
      for (let x = x0; x < x0 + rw; x++) px(x, y, r, g, b, 255, em);
    }
  };

  // --- High-detail Per-Pixel Lit MegaRawSprites ---
  // 1A. chainBaseRaw (48x24): heavy cast-iron anchor flange, gussets, clevis yoke & bolts
  const chainBaseRaw = bakeRawSprite(48, 24, (px) => {
    // Contact shadow plate & heavy skirt (y=19..23)
    rectRaw(px, 2, 20, 44, 4, 24, 28, 34);
    rectRaw(px, 5, 14, 38, 6, 56, 63, 72);
    rectRaw(px, 6, 13, 36, 1, 108, 118, 130);
    // Rust pitting on steel flange
    for (let y = 14; y < 20; y++) {
      for (let x = 6; x < 42; x++) {
        const h = hash2d(x, y, 109);
        if (h > 0.78) px(x, y, 86, 54, 42);
        else if (h < 0.16) px(x, y, 36, 42, 50);
      }
    }
    // Corner anchor bolts (4x2 hex heads + dark shadow)
    for (const bx of [8, 14, 32, 38]) {
      rectRaw(px, bx, 15, 3, 3, 28, 32, 38);
      rectRaw(px, bx, 15, 2, 2, 128, 138, 150);
    }
    // Twin sloped gusset plates (y=6..14)
    for (let y = 6; y <= 14; y++) {
      const span = Math.round(((y - 6) / 8) * 10);
      rectRaw(px, 16 - span, y, 3, 1, 78, 86, 98);
      rectRaw(px, 29 + span, y, 3, 1, 48, 55, 65);
    }
    // Center shackle yoke & pin
    rectRaw(px, 17, 2, 14, 12, 42, 49, 58);
    rectRaw(px, 18, 3, 12, 10, 74, 83, 94);
    rectRaw(px, 18, 2, 12, 1, 124, 134, 148);
    rectRaw(px, 21, 5, 6, 5, 20, 24, 30);
    // Shackle pin cap
    rectRaw(px, 15, 6, 18, 3, 116, 126, 138);
    rectRaw(px, 15, 8, 18, 1, 32, 38, 46);
  });

  // 1B. chainLinkRaw (24x40): thick beveled forged iron link + edge-on bar
  const chainLinkRaw = bakeRawSprite(24, 40, (px) => {
    // Upper face-on oval link (y=0..23)
    for (let y = 0; y < 24; y++) {
      const dy = (y - 11.5) / 11.5;
      for (let x = 2; x < 22; x++) {
        const dx = (x - 11.5) / 8.5;
        const rOuter = dx * dx + dy * dy;
        const rInner = ((x - 11.5) / 4.2) ** 2 + ((y - 11.5) / 6.8) ** 2;
        if (rOuter <= 1.0 && rInner >= 1.0) {
          const isHilite = x < 9 || (y < 5 && dx < 0.2);
          const isShadow = x > 16 || y > 19;
          const rust = hash2d(x, y, 137);
          let r = isHilite ? 128 : isShadow ? 44 : 76;
          let g = isHilite ? 138 : isShadow ? 50 : 84;
          let b = isHilite ? 150 : isShadow ? 58 : 96;
          if (rust > 0.80) { r = Math.min(180, r + 28); g -= 10; b -= 18; }
          px(x, y, r, g, b);
        }
      }
    }
    // Lower edge-on forged interlocking bar (y=17..39)
    for (let y = 17; y < 40; y++) {
      const grit = ((y % 6) === 0) ? -14 : 0;
      const rust = hash2d(12, y, 149) > 0.78;
      px(8, y, 30, 35, 42);
      px(9, y, (rust ? 116 : 94) + grit, (rust ? 78 : 104) + grit, (rust ? 60 : 116) + grit);
      px(10, y, 134 + grit, 144 + grit, 156 + grit);
      px(11, y, 92 + grit, 102 + grit, 114 + grit);
      px(12, y, 64 + grit, 72 + grit, 82 + grit);
      px(13, y, 42 + grit, 48 + grit, 56 + grit);
      px(14, y, 26, 30, 36);
      px(15, y, 20, 24, 29);
    }
    // Forged center weld collar band
    rectRaw(px, 8, 26, 8, 4, 46, 52, 60);
    rectRaw(px, 9, 27, 6, 2, 112, 122, 134);
  });

  // 2A. conduitBaseRaw (48x42): heavy industrial manifold cabinet + dial + crimson slit + louvers
  const conduitBaseRaw = bakeRawSprite(48, 42, (px) => {
    rectRaw(px, 2, 3, 44, 38, 34, 40, 48);
    rectRaw(px, 3, 4, 42, 36, 68, 76, 88);
    // Specular bevel & shadow side
    rectRaw(px, 3, 3, 42, 2, 118, 128, 140);
    rectRaw(px, 3, 4, 2, 34, 96, 106, 118);
    rectRaw(px, 43, 5, 2, 35, 34, 40, 48);
    // Steel recessed louver bay
    rectRaw(px, 7, 10, 26, 23, 36, 42, 50);
    for (let y = 18; y <= 30; y += 3) {
      rectRaw(px, 9, y, 22, 2, 18, 22, 28);
      rectRaw(px, 9, y, 22, 1, 52, 60, 70);
    }
    // Pressure dial gauge (right panel)
    rectRaw(px, 35, 11, 7, 7, 22, 27, 33);
    rectRaw(px, 36, 12, 5, 5, 148, 162, 174);
    px(38, 14, 24, 28, 34);
    px(39, 13, 196, 40, 42, 255, 180);
    // Emissive crimson status strip
    rectRaw(px, 10, 13, 14, 3, 210, 42, 44, 240);
    rectRaw(px, 12, 14, 10, 1, 255, 154, 142, 255);
    // Heavy anchor bolts + skirt
    for (const bx of [5, 41]) {
      rectRaw(px, bx, 6, 2, 2, 132, 142, 154);
      rectRaw(px, bx, 36, 2, 2, 132, 142, 154);
    }
    rectRaw(px, 0, 38, 48, 4, 22, 26, 32);
    rectRaw(px, 1, 38, 46, 1, 86, 96, 108);
  });

  // 2B. conduitSegRaw (48x48): 3 flanged pressurized pipes + clamp collar + flex cable
  const conduitSegRaw = bakeRawSprite(48, 48, (px) => {
    const pipes = [5, 16, 28];
    for (const p0 of pipes) {
      for (let y = 0; y < 48; y++) {
        const rust = hash2d(p0, y, 163) > 0.82 ? -14 : 0;
        px(p0, y, 28, 33, 40);
        px(p0 + 1, y, 64 + rust, 73 + rust, 84 + rust);
        px(p0 + 2, y, 116 + rust, 126 + rust, 138 + rust);
        px(p0 + 3, y, 138 + rust, 148 + rust, 160 + rust);
        px(p0 + 4, y, 102 + rust, 112 + rust, 124 + rust);
        px(p0 + 5, y, 76 + rust, 84 + rust, 94 + rust);
        px(p0 + 6, y, 48 + rust, 54 + rust, 62 + rust);
        px(p0 + 7, y, 26, 30, 36);
      }
    }
    // Ribbed black power cable alongside right pipe (x=39..42)
    for (let y = 0; y < 48; y++) {
      const band = (y % 4) < 2;
      px(39, y, 18, 22, 27);
      px(40, y, band ? 46 : 32, band ? 52 : 36, band ? 60 : 42);
      px(41, y, band ? 62 : 42, band ? 68 : 48, band ? 76 : 54);
      px(42, y, 18, 22, 27);
    }
    // Heavy bolted steel cross-clamp collar across y=18..25
    rectRaw(px, 2, 18, 43, 8, 26, 31, 38);
    rectRaw(px, 3, 19, 41, 6, 72, 82, 94);
    rectRaw(px, 3, 18, 41, 1, 128, 138, 150);
    for (const bx of [5, 14, 26, 37, 42]) {
      rectRaw(px, bx, 20, 2, 3, 146, 156, 168);
      px(bx, 23, 28, 32, 38);
    }
  });

  // 3. pylonOffRaw & pylonOnRaw (44x96): stepped plinth, lattice mast, dual arms & crimson optical beacon
  const buildRawPylon = (lit: boolean): MegaRawSprite =>
    bakeRawSprite(44, 96, (px) => {
      // Heavy stepped concrete plinth (y=80..95)
      rectRaw(px, 5, 89, 34, 7, 56, 63, 72);
      rectRaw(px, 6, 89, 32, 1, 108, 118, 130);
      rectRaw(px, 9, 81, 26, 8, 70, 78, 88);
      rectRaw(px, 10, 81, 24, 1, 122, 132, 144);
      rectRaw(px, 7, 94, 30, 2, 28, 33, 40);
      // Tapered riveted steel lattice tower (y=16..80)
      for (let y = 16; y <= 80; y++) {
        const tNorm = (y - 16) / 64;
        const halfW = Math.round(2.5 + tNorm * 5.0);
        const lx = 21 - halfW;
        const rx = 22 + halfW;
        rectRaw(px, lx, y, 2, 1, 44, 52, 62);
        px(lx + 1, y, 116, 126, 138);
        rectRaw(px, rx - 1, y, 2, 1, 74, 82, 92);
        px(rx, y, 28, 33, 40);
        const step = (y - 16) % 8;
        if (step === 0) {
          rectRaw(px, lx + 1, y, rx - lx - 1, 1, 68, 76, 86);
        } else {
          const span = Math.max(1, rx - lx - 3);
          const diag = Math.round((step / 8) * span);
          px(lx + 2 + diag, y, 82, 92, 104);
          px(rx - 2 - diag, y, 52, 60, 70);
        }
      }
      // Upper sensor arms (y=26..29, y=42..44)
      rectRaw(px, 7, 26, 30, 3, 46, 54, 64);
      rectRaw(px, 8, 26, 28, 1, 112, 122, 134);
      rectRaw(px, 8, 23, 2, 3, 96, 106, 118);
      rectRaw(px, 34, 23, 2, 3, 96, 106, 118);
      rectRaw(px, 11, 42, 22, 2, 54, 62, 72);
      // Beacon housing & lens cage (y=6..15)
      rectRaw(px, 17, 13, 10, 4, 38, 44, 52);
      rectRaw(px, 18, 6, 8, 7, lit ? 216 : 82, lit ? 38 : 26, lit ? 40 : 28, lit ? 225 : 0);
      if (lit) {
        rectRaw(px, 20, 8, 4, 3, 255, 220, 212, 255);
        for (let dy = -3; dy <= 3; dy++) {
          for (let dx = -5; dx <= 5; dx++) {
            const d = Math.hypot(dx, dy * 1.3);
            if (d > 2.2 && d <= 5.2 && ((dx + dy) & 1) === 0) {
              px(21 + dx, 9 + dy, 224, 48, 52, 255, 215);
            }
          }
        }
      }
    });
  const pylonOffRaw = buildRawPylon(false);
  const pylonOnRaw = buildRawPylon(true);

  // 4. Lumbering Heavy Counterweight Surveyor Rig (48x104, ~2.85m tall, 3 stride frames)
  const buildRawStalker = (mode: 'IDLE' | 'LENS' | 'CHASE', strideDir: -1 | 0 | 1): MegaRawSprite =>
    bakeRawSprite(48, 104, (px) => {
      const dark = (x: number, y: number, shade = 0, em = 0) => {
        const grit = ((hash2d(x, y, 977) - 0.5) * 10) | 0;
        const v = Math.max(12, 38 + shade + grit);
        const r = mode === 'CHASE' ? v * 1.05 : v * 0.90;
        const g = v * 0.96;
        const b = v * 1.05;
        px(x, y, r, g, b, 255, em);
      };

      const leanX = strideDir * 2;
      const bodyDrop = strideDir === 0 ? 0 : 2;
      const hx0 = 16 + leanX;
      const hx1 = 31 + leanX;

      // Rangefinder Optical Head Turret (y=5..22 + bodyDrop)
      for (let y = 5 + bodyDrop; y <= 22 + bodyDrop; y++) {
        for (let x = hx0; x <= hx1; x++) {
          const isRim = x === hx0 || y === 5 + bodyDrop;
          const isBack = x === hx1;
          const inWell = x >= hx0 + 3 && x <= hx1 - 3 && y >= 11 + bodyDrop && y <= 17 + bodyDrop;
          if (inWell) {
            px(x, y, 10, 14, 18);
          } else {
            dark(x, y, isRim ? 28 : isBack ? -10 : 6);
          }
        }
      }
      // Side sensor ears & tall telemetry aerial rod
      rectRaw(px, hx0 - 2, 9 + bodyDrop, 2, 6, 84, 94, 106);
      rectRaw(px, hx1 + 1, 9 + bodyDrop, 2, 7, 46, 52, 60);
      for (let y = 1; y < 8 + bodyDrop; y++) px(hx1 - 2, y, 118, 128, 140);
      if (mode === 'CHASE') px(hx1 - 2, 1, 240, 52, 54, 255, 255);

      // Articulated steel neck piston yoke
      for (let y = 23 + bodyDrop; y <= 28 + bodyDrop; y++) {
        for (let x = hx0 + 4; x <= hx1 - 4; x++) dark(x, y, x === hx0 + 4 ? 22 : -4);
      }

      // Massive draped concrete-and-tarpaulin torso chassis (y=28..66 + bodyDrop)
      for (let y = 28 + bodyDrop; y <= 66 + bodyDrop; y++) {
        const hw = y < 34 + bodyDrop ? 11 : y < 52 + bodyDrop ? 13 : 11;
        const cx = 24 + Math.round(leanX * 0.6);
        for (let x = cx - hw; x <= cx + hw; x++) {
          // Tattered hem cutout at bottom
          if (y > 60 + bodyDrop && ((x + y) & 1) === 1) continue;
          const isLeft = x === cx - hw || x === cx - hw + 1;
          const isRight = x === cx + hw;
          const fold = ((x + Math.floor(y * 0.4)) % 6 === 0) ? -10 : ((x % 5 === 0) ? 12 : 0);
          const harness = Math.abs((x - (cx - 10)) - Math.floor((y - (28 + bodyDrop)) * 0.55)) <= 1;
          dark(x, y, harness ? 26 : isLeft ? 22 : isRight ? -12 : fold);
        }
      }
      // Chest diagnostic stencil bar & chase warning emitters
      if (mode === 'CHASE') {
        rectRaw(px, 21 + Math.round(leanX * 0.6), 37 + bodyDrop, 6, 2, 224, 42, 46, 230);
        rectRaw(px, 22 + Math.round(leanX * 0.6), 44 + bodyDrop, 4, 2, 185, 36, 40, 190);
      } else {
        rectRaw(px, 20 + Math.round(leanX * 0.6), 37 + bodyDrop, 8, 2, 94, 106, 118);
      }

      // Heavy swinging counterweight tension cable + iron plumb weight
      const swayX = strideDir * 3;
      for (let y = 32 + bodyDrop; y <= 84; y++) {
        const frac = (y - 32) / 52;
        const cx = Math.round(37 + swayX * frac);
        px(cx, y, 76, 86, 98);
        if ((y & 3) === 0) px(cx, y, 128, 138, 150);
      }
      rectRaw(px, 35 + swayX, 82, 5, 7, 54, 62, 72);
      rectRaw(px, 36 + swayX, 82, 3, 2, 118, 128, 140);

      // Articulated Telescoping Steel Stilt Legs across 3 stride poses
      const leftKneeX = strideDir === 1 ? 15 : strideDir === -1 ? 18 : 16;
      const rightKneeX = strideDir === 1 ? 32 : strideDir === -1 ? 28 : 30;
      const leftFootX = strideDir === 1 ? 10 : strideDir === -1 ? 19 : 15;
      const rightFootX = strideDir === 1 ? 29 : strideDir === -1 ? 37 : 31;
      const leftFootY = strideDir === -1 ? 97 : 103;
      const rightFootY = strideDir === 1 ? 97 : 103;

      const drawLeg = (hipX: number, kneeX: number, footX: number, hipY: number, footY: number) => {
        const kneeY = Math.round((hipY + footY) * 0.5);
        const seg = (x0: number, y0: number, x1: number, y1: number) => {
          const steps = Math.max(1, Math.abs(y1 - y0));
          for (let s = 0; s <= steps; s++) {
            const tNorm = s / steps;
            const lx = Math.round(x0 + (x1 - x0) * tNorm);
            const ly = Math.round(y0 + (y1 - y0) * tNorm);
            dark(lx - 1, ly, 24);
            dark(lx, ly, 8);
            dark(lx + 1, ly, -8);
            dark(lx + 2, ly, -16);
          }
        };
        seg(hipX, hipY, kneeX, kneeY);
        seg(kneeX, kneeY, footX, footY);
        // Hydraulic piston knee joint + magnetic footpad
        rectRaw(px, kneeX - 2, kneeY - 2, 6, 4, 88, 98, 110);
        rectRaw(px, footX - 2, footY - 3, 7, 4, 48, 56, 66);
        rectRaw(px, footX - 1, footY - 3, 5, 1, 112, 122, 134);
      };

      drawLeg(17, leftKneeX, leftFootX, 64 + bodyDrop, leftFootY);
      drawLeg(30, rightKneeX, rightFootX, 64 + bodyDrop, rightFootY);

      // Optical eye/aperture glow
      const eyeY = 13 + bodyDrop;
      const eyeX = hx0 + 7;
      if (mode === 'CHASE') {
        rectRaw(px, eyeX - 2, eyeY, 6, 3, 232, 42, 46, 255);
        rectRaw(px, eyeX, eyeY + 1, 2, 1, 255, 224, 218, 255);
      } else if (mode === 'LENS') {
        rectRaw(px, eyeX - 1, eyeY, 4, 3, 166, 216, 242, 255);
        rectRaw(px, eyeX, eyeY + 1, 2, 1, 238, 250, 255, 255);
      } else {
        rectRaw(px, eyeX, eyeY + 1, 2, 1, 92, 116, 134, 140);
      }
    });

  const stalkerIdleRaw = [
    buildRawStalker('IDLE', 0),
    buildRawStalker('IDLE', 1),
    buildRawStalker('IDLE', -1),
  ];
  const stalkerLensRaw = [
    buildRawStalker('LENS', 0),
    buildRawStalker('LENS', 1),
    buildRawStalker('LENS', -1),
  ];
  const stalkerChaseRaw = [
    buildRawStalker('CHASE', 0),
    buildRawStalker('CHASE', 1),
    buildRawStalker('CHASE', -1),
  ];

  // Legacy canvas arrays (preserved for compatibility on non-heightmap paths)
  const chainBase = bakeFogTiers(24, 12, (px) => {
    rect(px, 4, 6, 16, 4, 34, 40, 48);
    rect(px, 8, 1, 8, 6, 26, 32, 39);
  });
  const chainLink = bakeFogTiers(14, 24, (px) => {
    rect(px, 4, 2, 6, 20, 62, 70, 80);
  });
  const conduitBase = bakeFogTiers(28, 24, (px) => {
    rect(px, 2, 3, 24, 20, 44, 51, 60);
  });
  const conduitSeg = bakeFogTiers(28, 28, (px) => {
    rect(px, 4, 0, 20, 28, 56, 64, 74);
  });
  const pylonOff = bakeFogTiers(24, 64, (px) => {
    rect(px, 10, 10, 4, 50, 48, 56, 66);
  });
  const pylonOn = bakeFogTiers(24, 64, (px) => {
    rect(px, 10, 10, 4, 50, 48, 56, 66);
    rect(px, 11, 6, 2, 3, 240, 50, 52, true);
  });

  // 6. SERVICE BULKHEADS (48x60)
  const buildBulkhead = (ledOn: boolean) =>
    bakeFogTiers(48, 60, (px) => {
      rect(px, 2, 2, 44, 56, 56, 60, 66);
      rect(px, 8, 11, 32, 46, 18, 22, 28);
      rect(px, 14, 6, 20, 1, 226, 240, 252, true);
      rect(px, 40, 6, 2, 2, ledOn ? 236 : 86, ledOn ? 46 : 20, ledOn ? 48 : 22, ledOn);
    });

  const bulkheadA = buildBulkhead(true);
  const bulkheadB = buildBulkhead(false);

  // 7. Foreground Anchored Gloved Hand & Industrial Cage Work-Lamp (88x96)
  // White-Knuckle-inspired dark gloved left/right utility grip + forearm sleeve cuff entering bottom-right edge
  const buildLamp = (ledOn: boolean) => {
    const w = 88;
    const h = 96;
    const c = makeCanvas(w, h);
    const cctx = c.getContext('2d')!;
    const img = cctx.createImageData(w, h);
    const d = img.data;
    const px = (x: number, y: number, r: number, g: number, b: number, a = 255) => {
      const ix = x | 0;
      const iy = y | 0;
      if (ix < 0 || ix >= w || iy < 0 || iy >= h) return;
      const off = (iy * w + ix) * 4;
      d[off] = Math.max(0, Math.min(255, r | 0));
      d[off + 1] = Math.max(0, Math.min(255, g | 0));
      d[off + 2] = Math.max(0, Math.min(255, b | 0));
      d[off + 3] = Math.max(0, Math.min(255, a | 0));
    };
    const fill = (x0: number, y0: number, rw: number, rh: number, r: number, g: number, b: number, a = 255) => {
      for (let y = y0; y < y0 + rh; y++) {
        for (let x = x0; x < x0 + rw; x++) px(x, y, r, g, b, a);
      }
    };

    // Subtle checker-dithered cold phosphor pixel glow around frosted cage bulb
    for (let y = 4; y < 56; y++) {
      for (let x = 8; x < 62; x++) {
        const dist = Math.hypot(x - 35, y - 31);
        if (dist < 25 && ((x + y) & 1) === 0) {
          const alpha = dist < 17 ? 88 : 38;
          px(x, y, 162, 198, 232, alpha);
        }
      }
    }

    // Steel top bail hook & carry ring (y=3..11)
    fill(29, 3, 12, 2, 92, 104, 118);
    fill(27, 5, 2, 7, 68, 78, 92);
    fill(41, 5, 2, 7, 54, 62, 74);

    // Cast aluminum ribbed top reflector cap (x=21..48, y=11..18)
    fill(21, 11, 28, 7, 26, 31, 38);
    fill(22, 11, 26, 2, 114, 126, 140);
    fill(22, 13, 26, 4, 52, 60, 72);
    fill(20, 17, 30, 2, 20, 24, 30);

    // Frosted industrial glass bulb core (x=25..44, y=19..44)
    fill(25, 19, 20, 25, 128, 164, 198);
    fill(27, 20, 16, 23, 182, 212, 238);
    fill(30, 22, 10, 18, 228, 244, 255);
    fill(32, 25, 6, 11, 248, 252, 255);
    // Dithered lateral shading inside bulb glass
    for (let y = 19; y < 44; y++) {
      if (y & 1) {
        px(25, y, 82, 108, 136);
        px(44, y, 76, 100, 126);
      }
    }

    // Heavy iron wire guard cage around glass (crisp 2px dark iron bars)
    fill(22, 19, 2, 25, 18, 22, 28);
    fill(46, 19, 2, 25, 18, 22, 28);
    fill(29, 19, 2, 25, 22, 27, 34);
    fill(39, 19, 2, 25, 22, 27, 34);
    fill(22, 27, 26, 2, 20, 24, 30);
    fill(22, 36, 26, 2, 20, 24, 30);

    // Lower die-cast housing collar + blinking red power LED (x=21..48, y=44..54)
    fill(21, 44, 28, 10, 24, 29, 36);
    fill(22, 44, 26, 2, 104, 116, 130);
    fill(22, 46, 26, 7, 46, 54, 64);
    fill(42, 48, 3, 3, ledOn ? 236 : 86, ledOn ? 46 : 20, ledOn ? 48 : 22);
    if (ledOn) px(43, 49, 255, 196, 188);

    // Lower rubberized lamp handle grip protruding beneath fist (x=28..41, y=54..80)
    fill(28, 54, 14, 26, 18, 22, 28);
    fill(30, 54, 10, 25, 34, 40, 48);
    fill(31, 76, 8, 4, 24, 28, 34);

    // Heavy Industrial Sleeve & Cuff entering bottom-right edge (x=48..87, y=70..95)
    for (let y = 70; y < 96; y++) {
      const startX = Math.max(46, Math.round(52 - (y - 70) * 0.25));
      for (let x = startX; x < 88; x++) {
        const edge = x <= startX + 2 || y <= 71;
        const seam = ((x + y) % 9 === 0) ? -8 : 0;
        const v = edge ? 58 : 34 + seam;
        px(x, y, v * 0.92, v * 0.96, v * 1.04);
      }
    }
    // Stitched canvas cuff band (x=42..64, y=68..86)
    fill(42, 68, 22, 18, 26, 30, 36);
    fill(43, 69, 20, 2, 68, 76, 86);
    for (let x = 45; x <= 60; x += 4) px(x, 73, 86, 94, 104);

    // Gloved Dark Leather Utility Hand gripping handle (x=25..56, y=52..76)
    // Back of hand / wrist bridge
    fill(40, 57, 16, 18, 24, 27, 32);
    fill(41, 58, 13, 14, 42, 46, 52);
    fill(42, 58, 11, 2, 66, 72, 80); // Top rim catchlight from bulb
    // Thumb curling around top of switch collar (x=36..49, y=50..58)
    fill(35, 51, 14, 7, 22, 25, 30);
    fill(36, 52, 11, 5, 48, 54, 62);
    fill(36, 52, 9, 1, 82, 92, 104);
    // 4 Wrapped Gloved Fingers wrapping front left of grip (x=25..39, y=55..74)
    for (let f = 0; f < 4; f++) {
      const fy = 55 + f * 5;
      fill(25, fy, 15, 4, 20, 23, 28);
      fill(26, fy + 1, 12, 2, 50, 56, 64);
      fill(26, fy, 8, 1, 84, 94, 106); // Knuckle highlight from lamp above
      // Glove seam highlight & finger knuckle crease
      px(36, fy + 1, 24, 27, 32);
      px(36, fy + 2, 24, 27, 32);
    }

    cctx.putImageData(img, 0, 0);
    return c;
  };

  const cardMonument = bakeFogTiers(40, 56, (px) => {
    rect(px, 5, 3, 30, 45, 54, 58, 64);
  });
  const obsBooth = bakeFogTiers(44, 40, (px) => {
    rect(px, 2, 10, 40, 29, 38, 44, 52);
  });
  const stalkerIdle = bakeFogTiers(32, 72, (px) => {
    rect(px, 11, 4, 10, 68, 24, 28, 34);
  });
  const stalkerAlert = bakeFogTiers(32, 72, (px) => {
    rect(px, 11, 4, 10, 68, 24, 28, 34);
    rect(px, 15, 9, 2, 2, 200, 48, 48, true);
  });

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
    ...(() => {
      const buildArcLance = (firing: boolean): HTMLCanvasElement => {
        const c = document.createElement('canvas');
        c.width = 88;
        c.height = 96;
        const g = c.getContext('2d')!;
        g.imageSmoothingEnabled = false;
        g.fillStyle = '#1b2028';
        g.fillRect(46, 62, 26, 34);
        g.fillStyle = '#29323d';
        g.fillRect(48, 64, 18, 30);
        g.fillStyle = '#14181f';
        g.fillRect(42, 54, 24, 14);
        g.fillStyle = '#333d4a';
        g.fillRect(28, 34, 34, 28);
        g.fillStyle = '#4b5869';
        g.fillRect(30, 36, 28, 8);
        g.fillStyle = '#1e252e';
        g.fillRect(32, 46, 24, 12);
        g.fillStyle = '#8c4b27';
        g.fillRect(14, 20, 22, 16);
        g.fillStyle = '#c9763d';
        g.fillRect(16, 22, 4, 12);
        g.fillRect(23, 22, 4, 12);
        g.fillRect(30, 22, 4, 12);
        g.fillStyle = '#64748b';
        g.fillRect(6, 14, 12, 5);
        g.fillRect(6, 27, 12, 5);
        g.fillStyle = '#cbd5e1';
        g.fillRect(4, 15, 6, 2);
        g.fillRect(4, 28, 6, 2);
        g.fillStyle = firing ? '#fef08a' : '#38bdf8';
        g.fillRect(35, 39, 4, 3);
        g.fillRect(41, 39, 4, 3);
        g.fillRect(47, 39, 4, 3);
        if (firing) {
          g.fillStyle = 'rgba(56, 189, 248, 0.55)';
          g.fillRect(0, 6, 24, 32);
          g.fillStyle = '#e0f2fe';
          g.fillRect(2, 16, 14, 12);
          g.fillStyle = '#ffffff';
          g.fillRect(4, 19, 8, 6);
        } else {
          g.fillStyle = '#38bdf8';
          g.fillRect(8, 21, 4, 4);
          g.fillStyle = '#e0f2fe';
          g.fillRect(9, 22, 2, 2);
        }
        return c;
      };

      const makeRaw = (w: number, h: number, drawFn: (g: CanvasRenderingContext2D) => void): MegaRawSprite => {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const g = c.getContext('2d')!;
        g.imageSmoothingEnabled = false;
        drawFn(g);
        const d = g.getImageData(0, 0, w, h).data;
        const n = w * h;
        const r = new Uint8Array(n);
        const gr = new Uint8Array(n);
        const b = new Uint8Array(n);
        const a = new Uint8Array(n);
        const em = new Uint8Array(n);
        for (let i = 0; i < n; i++) {
          const rv = d[i * 4];
          const gv = d[i * 4 + 1];
          const bv = d[i * 4 + 2];
          const av = d[i * 4 + 3];
          r[i] = rv;
          gr[i] = gv;
          b[i] = bv;
          a[i] = av > 127 ? 255 : 0;
          // Bright optic/lens colors glow through Megastructure fog
          if (av > 127 && ((rv > 210 && gv < 100) || (rv > 220 && gv > 140) || (bv > 210 && gv > 160))) {
            em[i] = 1;
          }
        }
        return { w, h, r, g: gr, b, a, em };
      };

      const drawSpecimen = (g: CanvasRenderingContext2D, mode: 'IDLE' | 'ALERT' | 'DEAD') => {
        if (mode === 'DEAD') {
          g.fillStyle = '#2b2626';
          g.fillRect(4, 52, 24, 10);
          g.fillStyle = '#4a3d3d';
          g.fillRect(8, 54, 16, 6);
          g.fillStyle = '#7f1d1d';
          g.fillRect(12, 56, 8, 4);
          return;
        }
        g.fillStyle = '#2c292b';
        g.fillRect(10, 40, 4, 22);
        g.fillRect(18, 40, 4, 22);
        g.fillStyle = '#473f3d';
        g.fillRect(9, 18, 14, 22);
        g.fillStyle = '#6b5e59';
        g.fillRect(11, 21, 10, 3);
        g.fillRect(11, 26, 10, 3);
        g.fillRect(11, 31, 10, 3);
        g.fillStyle = '#334155';
        g.fillRect(10, 4, 12, 13);
        g.fillStyle = '#94a3b8';
        g.fillRect(8, 8, 16, 2);
        g.fillStyle = mode === 'ALERT' ? '#ef4444' : '#f59e0b';
        g.fillRect(12, 9, 8, 3);
        g.fillStyle = '#3b3432';
        if (mode === 'ALERT') {
          g.fillRect(3, 14, 6, 18);
          g.fillRect(23, 14, 6, 18);
        } else {
          g.fillRect(5, 20, 4, 24);
          g.fillRect(23, 20, 4, 24);
        }
      };

      const drawConstruct = (g: CanvasRenderingContext2D, mode: 'IDLE' | 'ALERT' | 'DEAD') => {
        if (mode === 'DEAD') {
          g.fillStyle = '#1e293b';
          g.fillRect(6, 38, 20, 8);
          g.fillStyle = '#78350f';
          g.fillRect(10, 40, 12, 4);
          return;
        }
        g.fillStyle = '#334155';
        g.fillRect(8, 8, 16, 22);
        g.fillStyle = '#92400e';
        g.fillRect(6, 12, 20, 14);
        g.fillStyle = '#b45309';
        g.fillRect(10, 10, 12, 18);
        g.fillStyle = '#0f172a';
        g.fillRect(12, 14, 8, 8);
        g.fillStyle = mode === 'ALERT' ? '#ef4444' : '#38bdf8';
        g.fillRect(14, 16, 4, 4);
        g.fillStyle = '#475569';
        g.fillRect(10, 30, 3, 10);
        g.fillRect(19, 30, 3, 10);
        if (mode === 'ALERT') {
          g.fillStyle = '#fde047';
          g.fillRect(15, 17, 2, 2);
        }
      };

      return {
        arcLanceIdle: buildArcLance(false),
        arcLanceFire: buildArcLance(true),
        specimenIdleRaw: makeRaw(32, 64, (g) => drawSpecimen(g, 'IDLE')),
        specimenAlertRaw: makeRaw(32, 64, (g) => drawSpecimen(g, 'ALERT')),
        specimenDeadRaw: makeRaw(32, 64, (g) => drawSpecimen(g, 'DEAD')),
        constructIdleRaw: makeRaw(32, 48, (g) => drawConstruct(g, 'IDLE')),
        constructAlertRaw: makeRaw(32, 48, (g) => drawConstruct(g, 'ALERT')),
        constructDeadRaw: makeRaw(32, 48, (g) => drawConstruct(g, 'DEAD')),
        arcBoltRaw: makeRaw(16, 16, (g) => {
          g.fillStyle = '#0284c7';
          g.fillRect(3, 3, 10, 10);
          g.fillStyle = '#38bdf8';
          g.fillRect(4, 4, 8, 8);
          g.fillStyle = '#e0f2fe';
          g.fillRect(6, 6, 4, 4);
        }),
        enemyPulseRaw: makeRaw(16, 16, (g) => {
          g.fillStyle = '#b91c1c';
          g.fillRect(3, 3, 10, 10);
          g.fillStyle = '#f59e0b';
          g.fillRect(4, 4, 8, 8);
          g.fillStyle = '#fef08a';
          g.fillRect(6, 6, 4, 4);
        }),
      };
    })(),
    cardMonument,
    obsBooth,
    stalkerIdle,
    stalkerAlert,
    chainBaseRaw,
    chainLinkRaw,
    conduitBaseRaw,
    conduitSegRaw,
    pylonOffRaw,
    pylonOnRaw,
    stalkerIdleRaw,
    stalkerLensRaw,
    stalkerChaseRaw,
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
    depthBuf: new Float32Array(BUF_W * BUF_H).fill(999),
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
    cachedLayerMap: new Map(),
    portalViews: Array.from({ length: 8 }, () => ({
      active: false,
      targetLayerId: '',
      vCamX: 0,
      vCamY: 0,
      vDirX: 1,
      vDirY: 0,
      vPlaneX: 0,
      vPlaneY: FOV_SCALE,
      vEyeZ: 0.5,
      exitPlane: { axis: 'X', coord: 0, minSpan: 0, maxSpan: 0, dir: 1 },
      minCol: 0,
      maxCol: -1,
      colEnterDist: new Float32Array(BUF_W).fill(999),
      colClipTop: new Int16Array(BUF_W),
      colClipBot: new Int16Array(BUF_W).fill(BUF_H - 1),
    })),
    colDirectMaxDist: new Float32Array(BUF_W).fill(999),
    colDirectPortalTop: new Int16Array(BUF_W),
    colDirectPortalBot: new Int16Array(BUF_W).fill(BUF_H - 1),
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
    acuityFogLut: new Float32Array(768),
    acuityFlatLut: new Float32Array(768),
    acuityLutFogDensity: -1,
    vignetteCanvas: null,
    framePortalKeyToSlot: new Map(),
    layerLightsCache: new Map(),
    megaFarTop: new Int16Array(BUF_W),
    megaMidPier: new Uint8Array(BUF_W),
    megaTrussCut: new Uint8Array(BUF_W),
    megaCableCol: new Uint8Array(BUF_W),
    megaBeaconCol: new Uint8Array(BUF_W),
    beamEnter: new Float32Array(4),
    beamExit: new Float32Array(4),
    beamCeilH: new Float32Array(4),
    beamTopH: new Float32Array(4),
    beamClipTop: new Int16Array(4),
    beamClipBot: new Int16Array(4),
    beamInside: new Uint8Array(4),
    beamEyeZ: new Float32Array(4),
    beamCamX: new Float32Array(4),
    beamCamY: new Float32Array(4),
    beamDirX: new Float32Array(4),
    beamDirY: new Float32Array(4),
    flatHitPool: Array.from({ length: 4 }, () => ({
      perpDist: 0,
      side: 0,
      mapX: 0,
      mapY: 0,
      hitCamX: 0,
      hitCamY: 0,
      hitRayDirX: 0,
      hitRayDirY: 0,
    })),
    branchStack: [],
  };
}

function buildStaticWallLightsFromParts(
  grid: number[][],
  scenery: DungeonLayout['scenery'] | undefined,
  bulkheads: DungeonLayout['bulkheads'] | undefined,
  theme: FpsBiomeTheme
): DynamicLight[] {
  const lights: DynamicLight[] = [];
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
        if (cell !== 4 && cell !== 6 && cell !== 8 && cell !== 9) continue;
        for (let d = 0; d < 4; d++) {
          const nx = ((x + dirs[d][0]) % w + w) % w;
          const ny = ((y + dirs[d][1]) % h + h) % h;
          if (grid[ny]?.[nx] === 0) {
            if (cell === 4) {
              // 0xA Surface/Ascent bulkhead: bright clinical floodlight
              lights.push({
                x: x + 0.5 + dirs[d][0] * 0.62,
                y: y + 0.5 + dirs[d][1] * 0.62,
                r: 0.86,
                g: 0.94,
                b: 1.0,
                radius: 6.8,
                invRadiusSq: 1 / (6.8 * 6.8),
                intensity: 0.95,
              });
            } else if (cell === 9) {
              // 0xB Descent bulkhead: dim security crimson interlock
              lights.push({
                x: x + 0.5 + dirs[d][0] * 0.62,
                y: y + 0.5 + dirs[d][1] * 0.62,
                r: 0.88,
                g: 0.20,
                b: 0.22,
                radius: 4.0,
                invRadiusSq: 1 / (4.0 * 4.0),
                intensity: 0.56,
              });
            } else if (cell === 6) {
              lights.push({
                x: x + 0.5 + dirs[d][0] * 0.62,
                y: y + 0.5 + dirs[d][1] * 0.62,
                r: 0.24,
                g: 0.72,
                b: 0.54,
                radius: 3.6,
                invRadiusSq: 1 / (3.6 * 3.6),
                intensity: 0.58,
              });
            } else {
              lights.push({
                x: x + 0.5 + dirs[d][0] * 0.62,
                y: y + 0.5 + dirs[d][1] * 0.62,
                r: 0.86,
                g: 0.92,
                b: 0.98,
                radius: 4.4,
                invRadiusSq: 1 / (4.4 * 4.4),
                intensity: 0.54,
              });
            }
            break;
          }
        }
      }
    }
    if (scenery) {
      for (const sc of scenery) {
        if (sc.kind === 'SIGNAL_PYLON') {
          lights.push({
            x: sc.x + 0.5,
            y: sc.y + 0.5,
            r: 0.85,
            g: 0.20,
            b: 0.24,
            radius: 3.0,
            invRadiusSq: 1 / (3.0 * 3.0),
            intensity: 0.44,
          });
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
  if (bulkheads) {
    for (const bh of bulkheads) {
      lights.push({
        x: bh.x + 0.5 + (bh.wallX - bh.x) * 0.28,
        y: bh.y + 0.5 + (bh.wallY - bh.y) * 0.28,
        r: 0.92,
        g: 0.16,
        b: 0.18,
        radius: 3.4,
        invRadiusSq: 1 / (3.4 * 3.4),
        intensity: 0.72,
      });
    }
  }
  return lights;
}

// Add a light unless one already sits at the same spot (the +/-16 wrap copies can land on existing lights)
function pushUniqueLight(list: DynamicLight[], nl: DynamicLight): void {
  for (let i = 0; i < list.length; i++) {
    if (Math.abs(list[i].x - nl.x) < 0.01 && Math.abs(list[i].y - nl.y) < 0.01) return;
  }
  list.push(nl);
}

function buildStaticWallLights(layout: DungeonLayout, theme: FpsBiomeTheme): DynamicLight[] {
  return buildStaticWallLightsFromParts(layout.grid, layout.scenery, layout.bulkheads, theme);
}

// ============================================================================
// MAIN SOFTWARE + 2D COMPOSITE FRAME RENDERER
// ============================================================================
export interface FpsMegaEnemy {
  id: string;
  kind: 'SPECIMEN' | 'CONSTRUCT';
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  state: 'IDLE' | 'ALERT' | 'TELEGRAPH' | 'DEAD';
  hurtFlash: number;
  animPhase: number;
}

export interface FpsMegaProjectile {
  id: string;
  owner: 'PLAYER' | 'ENEMY';
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}

export interface FpsMegaWeaponState {
  equipped: boolean;
  fireFlash: number;
  recoil: number;
  charge: number;
  maxCharge: number;
}

export interface FpsStalkerState {
  active: boolean;
  x: number;
  y: number;
  phase: 'DORMANT' | 'PERCH' | 'STALK' | 'FROZEN' | 'RETREAT' | 'CHASE';
  agitation: number;
  stareTimer: number;
  blackoutAlpha: number;
  stridePhase?: number;
  alertMode?: 'IDLE' | 'LENS' | 'CHASE';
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
  megaEnemies?: FpsMegaEnemy[];
  megaProjectiles?: FpsMegaProjectile[];
  megaWeapon?: FpsMegaWeaponState | null;
  debugOverlay?: {
    showBoundaries: boolean;
    highlightStalker: boolean;
  };
}

/**
 * Opt-in timing probe (perf overlay). Zero cost when `enabled` is false.
 * rayMs = software raycast + props into the pixel buffer; putMs = putImageData upload;
 * drawMs = scaled blit of the offscreen canvas; overlayMs = billboards + HUD canvas ops.
 */
export const fpsPerfProbe = { enabled: false, rayMs: 0, putMs: 0, drawMs: 0, overlayMs: 0 };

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
  megaEnemies = [],
  megaProjectiles = [],
  megaWeapon = null,
  debugOverlay,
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
    state.depthBuf = new Float32Array(targetW * targetH).fill(999);
    state.skySinA = new Float32Array(targetW);
    state.skyCosA = new Float32Array(targetW);
    state.skySinB = new Float32Array(targetW);
    state.skyCosB = new Float32Array(targetW);
    state.skyRidge = new Int16Array(targetW);
    state.megaFarTop = new Int16Array(targetW);
    state.megaMidPier = new Uint8Array(targetW);
    state.megaTrussCut = new Uint8Array(targetW);
    state.megaCableCol = new Uint8Array(targetW);
    state.megaBeaconCol = new Uint8Array(targetW);
    state.colDirectMaxDist = new Float32Array(targetW).fill(999);
    state.colDirectPortalTop = new Int16Array(targetW);
    state.colDirectPortalBot = new Int16Array(targetW);
    for (let pv = 0; pv < state.portalViews.length; pv++) {
      state.portalViews[pv].colEnterDist = new Float32Array(targetW).fill(999);
      state.portalViews[pv].colClipTop = new Int16Array(targetW);
      state.portalViews[pv].colClipBot = new Int16Array(targetW);
    }
  }
  const BUF_W = state.bufW;
  const BUF_H = state.bufH;
  const dt = Math.min(0.05, Math.max(0.001, (now - cam.lastTick) / 1000));
  cam.lastTick = now;
  const t = now * 0.001;

  // Ensure continuous camera state is finite (fallback only if uninitialized)
  if (!Number.isFinite(cam.x) || !Number.isFinite(cam.y)) {
    cam.x = pos.x + 0.5;
    cam.y = pos.y + 0.5;
  }
  if (!Number.isFinite(cam.angle)) {
    cam.angle = dirAngle;
  }
  const pitch = Math.max(-0.75, Math.min(0.75, Number.isFinite(cam.pitch) ? cam.pitch : 0));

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

  // Compile & cache per-layer static lights + rigid portal transforms
  const layoutKey = `${layout.id}|${theme.id}|${layout.bulkheads?.length || 0}|${layout.portalSwaps?.length || 0}`;
  const activeBaseKey = layout.megaLayerId || '__base';

  if (state.cachedLayoutKey !== layoutKey) {
    state.cachedLayoutKey = layoutKey;
    state.cachedLayerMap.clear();
    const baseLights = buildStaticWallLights(layout, theme);
    state.staticLights = baseLights;
    state.cachedLayerMap.set('__base', {
      layerId: '__base',
      staticLights: baseLights,
      compiledPortals: compilePortalList(layout.portalSwaps),
      layer: null,
    });
    if (layout.megaLayers) {
      for (const [lid, lv] of Object.entries(layout.megaLayers)) {
        const lLights = buildStaticWallLightsFromParts(
          lv.grid,
          lv.scenery,
          lv.bulkheads || layout.bulkheads,
          theme
        );
        state.cachedLayerMap.set(lid, {
          layerId: lid,
          staticLights: lLights,
          compiledPortals: compilePortalList(lv.portalSwaps),
          layer: lv,
        });
      }
    }
    state.prevAngle = cam.angle;
  }

  // Reset per-frame PortalView slots, direct portal occlusion mask & lookup caches
  for (let pv = 0; pv < state.portalViews.length; pv++) {
    state.portalViews[pv].active = false;
  }
  state.colDirectMaxDist.fill(999);
  state.framePortalKeyToSlot.clear();
  state.layerLightsCache.clear();

  // Assemble active nearby point lights
  const flicker = 1 + Math.sin(t * 7.3) * 0.045 + Math.sin(t * 17.7) * 0.025;
  const maxLights = liteMode ? 4 : 8;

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
  const invDet = 1.0 / (planeX * dirY - dirX * planeY);
  const stalkerDim =
    theme.megastructure && stalker?.active && stalker.phase === 'CHASE'
      ? 1 - Math.min(0.42, stalker.agitation * 0.38)
      : 1;
  const lanStrength = theme.megastructure
    ? 0.68 * stalkerDim * (0.98 + 0.02 * Math.sin(t * 27.3))
    : 1.05 * flicker;

  // ==========================================================================
  // PASS DISPATCH: SKY / FLAT CASTING / HEIGHTMAP DDA / BILLBOARDS / OVERLAYS
  // ==========================================================================
  const floorHGrid = theme.megastructure && layout.floorH ? layout.floorH : null;
  const eyeZ = cam.eyeZ ?? 0.5;
  const rayDirX0 = dirX - planeX;
  const rayDirY0 = dirY - planeY;
  const rayDirX1 = dirX + planeX;
  const rayDirY1 = dirY + planeY;
  const invBufW = 1 / BUF_W;
  if (theme.megastructure) {
    fogDensity = theme.megaFogDensity ?? 0.105;
  }
  const maxHits = theme.openSky && !theme.megastructure ? 3 : 1;
  const maxDdaSteps = theme.megastructure ? 52 : 42;
  const baseLayerEntry = getCachedLayer(state, activeBaseKey, activeBaseKey);
  const baseCompiledPortals = baseLayerEntry ? baseLayerEntry.compiledPortals : [];
  const W = 1280;
  const H = 720;
  const halfH = H * 0.5 + bobYFull + pitchFull;

  const fc: FramePassContext = {
    ctx,
    state,
    layout,
    theme,
    grid,
    entities,
    usedShrineIds,
    solidScenery,
    spriteCache,
    cam,
    stalker,
    megaEnemies,
    megaProjectiles,
    megaWeapon,
    debugOverlay,
    liteMode,
    t,
    dt,
    angleDelta,
    BUF_W,
    BUF_H,
    invBufW,
    mapW,
    mapH,
    W,
    H,
    halfH,
    camX,
    camY,
    camAngle,
    dirX,
    dirY,
    planeX,
    planeY,
    invDet,
    eyeZ,
    halfHBuf,
    horizonRow,
    posZ,
    rayDirX0,
    rayDirY0,
    rayDirX1,
    rayDirY1,
    texSet,
    u32,
    zBuffer,
    floorHGrid,
    activeBaseKey,
    baseCompiledPortals,
    activeLights: [],
    numLights: 0,
    flicker,
    maxLights,
    maxHits,
    maxDdaSteps,
    lanX,
    lanY,
    lanR,
    lanG,
    lanB,
    lanStrength,
    baseAmbient,
    fogR,
    fogG,
    fogB,
    fogDensity,
  };
  fc.activeLights = getLayerLightsForFrameModule(fc, activeBaseKey, camX, camY);
  fc.numLights = fc.activeLights.length;

  if (theme.openSky) {
    renderSkyBackdrop(fc);
  }
  const probeOn = fpsPerfProbe.enabled;
  const pT0 = probeOn ? performance.now() : 0;
  if (!theme.openSky || !floorHGrid) {
    renderFlatCeilingAndFloor(fc);
  }
  if (floorHGrid) {
    ensureAcuityLuts(state, fogDensity);
    renderHeightmapDda(fc);
    renderMegastructureBufProps(fc);
  } else {
    renderFlatWallDda(fc);
  }
  const pT1 = probeOn ? performance.now() : 0;
  state.offCtx.putImageData(state.imgData, 0, 0);
  const pT2 = probeOn ? performance.now() : 0;
  fpsPerfProbe.drawMs = 0;
  renderWorldBillboards(fc);
  renderForegroundAndDebug(fc);
  if (probeOn) {
    const pT3 = performance.now();
    fpsPerfProbe.rayMs = pT1 - pT0;
    fpsPerfProbe.putMs = pT2 - pT1;
    fpsPerfProbe.overlayMs = Math.max(0, pT3 - pT2 - fpsPerfProbe.drawMs);
  }
}

function renderSkyBackdrop(fc: FramePassContext): void {
  const {
    state,
    theme,
    u32,
    BUF_W,
    BUF_H,
    invBufW,
    camAngle,
    halfHBuf,
    horizonRow,
    t,
  } = fc;

  if (theme.openSky && theme.megastructure) {
    const [ctR, ctG, ctB] = parseHexRgb(theme.ceilTop);
    const [cbR, cbG, cbB] = parseHexRgb(theme.ceilBottom);
    const twoPi = Math.PI * 2;
    const mStyle = theme.megaStyle ?? 'SUMP';
    const farTop = state.megaFarTop;
    const midPier = state.megaMidPier;
    const trussCut = state.megaTrussCut;
    const cableCol = state.megaCableCol;
    const beaconCol = state.megaBeaconCol;

    const pierFreq =
      mStyle === 'TRENCH'
        ? 14
        : mStyle === 'GALLERY'
          ? 8
          : mStyle === 'LABYRINTH'
            ? 16
            : mStyle === 'HELIX'
              ? 6
              : mStyle === 'ABYSS'
                ? 12
                : 10;
    const pierW =
      mStyle === 'TRENCH'
        ? 0.23
        : mStyle === 'GALLERY'
          ? 0.20
          : mStyle === 'LABYRINTH'
            ? 0.25
            : mStyle === 'HELIX'
              ? 0.14
              : mStyle === 'ABYSS'
                ? 0.11
                : 0.17;
    const styleSeed =
      mStyle === 'SUMP'
        ? 911
        : mStyle === 'TRENCH'
          ? 937
          : mStyle === 'GALLERY'
            ? 967
            : mStyle === 'LABYRINTH'
              ? 977
              : mStyle === 'HELIX'
                ? 983
                : 991;

    const spireTop = new Int16Array(BUF_W);
    const winMask = new Uint8Array(BUF_W);
    const gantryRib = new Uint8Array(BUF_W);

    for (let x = 0; x < BUF_W; x++) {
      let az = (camAngle + (x * invBufW - 0.5) * 1.35) % twoPi;
      if (az < 0) az += twoPi;
      const u = az / twoPi;

      // Primary mid-far megastructure blocks
      const farSec = Math.floor(u * 48);
      const farH = hash2d(farSec, 17, styleSeed);
      const farBlock =
        mStyle === 'GALLERY'
          ? (farH > 0.45 ? 0.30 + farH * 0.44 : 0.16 + farH * 0.14)
          : farH > 0.38
            ? 0.24 + farH * 0.52
            : 0.08 + farH * 0.18;
      farTop[x] = Math.max(0, Math.floor(horizonRow - farBlock * BUF_H * 0.62));

      // Deeper, taller monolithic spires behind primary blocks
      const spireSec = Math.floor(u * 28);
      const spireH = hash2d(spireSec, 53, styleSeed);
      const spireFrac = spireH > 0.52 ? 0.42 + spireH * 0.48 : 0.12 + spireH * 0.16;
      spireTop[x] = Math.max(0, Math.floor(horizonRow - spireFrac * BUF_H * 0.85));

      // Sparse distant lit window slits on primary monolith faces
      const winSub = (u * 48) - farSec;
      winMask[x] = farH > 0.46 && winSub > 0.18 && winSub < 0.82 && ((Math.floor(winSub * 12) & 1) === 0) ? 1 : 0;

      // High overhead superstructure gantry ribs (visible when looking up)
      const ribPhase = (u * 18) % 1;
      gantryRib[x] = ribPhase < 0.08 ? 1 : 0;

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
    const upperGantryY = Math.floor(horizonRow - BUF_H * 0.74);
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
      const inUpperGantry = y < upperGantryY;
      const isWinRow = ((horizonRow - y) % 9) === 2;
      const isBeaconY = y === beaconRow;
      const rowOff = y * BUF_W;
      const bayerRow = (y & 3) * 4;

      for (let x = 0; x < BUF_W; x++) {
        let r = baseR;
        let g = baseG;
        let b = baseB;

        // Deep background monolith spires
        if (y >= spireTop[x]) {
          const s2 = 0.84 + mistFade * 0.12;
          r *= s2;
          g *= s2;
          b *= s2;
        }
        // Overhead superstructure ribs when pitching upward
        if (inUpperGantry && gantryRib[x]) {
          r *= 0.62;
          g *= 0.65;
          b *= 0.70;
        }
        // Primary far megastructure blocks
        if (y >= farTop[x]) {
          const s = 0.70 + mistFade * 0.20;
          r *= s;
          g *= s;
          b *= s;
          if (isWinRow && winMask[x] && y > farTop[x] + 4) {
            const wGlow = (1 - mistFade * 0.75) * 0.55;
            if (mStyle === 'GALLERY') {
              r += 42 * wGlow;
              g += 54 * wGlow;
              b += 68 * wGlow;
            } else {
              r += 58 * wGlow;
              g += 46 * wGlow;
              b += 30 * wGlow;
            }
          }
        }
        if (inB2) {
          r *= 0.64;
          g *= 0.66;
          b *= 0.69;
        }
        if (cableCol[x]) {
          const ck = 0.44 + mistFade * 0.42;
          r *= ck;
          g *= ck;
          b *= ck;
        }
        const mp = midPier[x];
        if (mp > 0) {
          const ps = mp === 2 ? 0.46 : 0.58;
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
  }
}

function renderFlatCeilingAndFloor(fc: FramePassContext): void {
  const {
    state,
    theme,
    texSet,
    u32,
    BUF_W,
    BUF_H,
    invBufW,
    camX,
    camY,
    rayDirX0,
    rayDirY0,
    rayDirX1,
    rayDirY1,
    halfHBuf,
    horizonRow,
    posZ,
    floorHGrid,
    fogDensity,
    baseAmbient,
    lanR,
    lanG,
    lanB,
    lanStrength,
    fogR,
    fogG,
    fogB,
    activeLights,
    numLights,
    t,
  } = fc;

  if (!theme.openSky) {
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
}

function drawHeightmapFloorSpan(
  fc: FramePassContext,
  floorTex: ProceduralTexture,
  i: number,
  yTop: number,
  yClipBottom: number,
  curH: number,
  curEyeZ: number,
  curCamX: number,
  curCamY: number,
  curRayDirX: number,
  curRayDirY: number,
  curLanX: number,
  curLanY: number,
  curLights: DynamicLight[]
): void {
  const {
    state,
    u32,
    BUF_W,
    BUF_H,
    halfHBuf,
    lanR,
    lanG,
    lanB,
    lanStrength,
    baseAmbient,
    fogR,
    fogG,
    fogB,
  } = fc;
  const { depthBuf, acuityFogLut, acuityFlatLut } = state;
  const hDiff = curEyeZ - curH;
  const elevShade = curH < -0.5 ? 0.84 : curH > 0.5 ? 1.08 : 1.0;
  const curNumLights = curLights.length;
  let lr = 0;
  let lg = 0;
  let lb = 0;
  for (let y = yClipBottom; y >= yTop; y--) {
    const p = y - halfHBuf;
    const rowDist = p > 0.5 ? (hDiff * BUF_H) / p : 48;
    const fx = curCamX + curRayDirX * rowDist;
    const fy = curCamY + curRayDirY * rowDist;
    const tx = ((fx * TEX_SIZE) | 0) & TEX_MASK;
    const ty = ((fy * TEX_SIZE) | 0) & TEX_MASK;
    const tidx = (ty << 7) | tx;

    const aIdxFloor = rowDist <= 0 ? 0 : rowDist >= 47.9375 ? 767 : (rowDist * 16) | 0;
    const horizFog = acuityFogLut[aIdxFloor];
    const flatMix = acuityFlatLut[aIdxFloor];
    if ((y & 3) === 0 || y === yClipBottom) {
      const ldx0 = fx - curLanX;
      const ldy0 = fy - curLanY;
      const lanFalloff = lanStrength / (1 + (ldx0 * ldx0 + ldy0 * ldy0) * 0.16);
      lr = (baseAmbient + lanFalloff * lanR) * elevShade;
      lg = (baseAmbient + lanFalloff * lanG) * elevShade;
      lb = (baseAmbient + lanFalloff * lanB) * elevShade;
      if (curNumLights > 0 && horizFog < 0.90) {
        for (let l = 0; l < curNumLights; l++) {
          const lt = curLights[l];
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
    const pixIdx = y * BUF_W + i;
    depthBuf[pixIdx] = rowDist;
    u32[pixIdx] = packRgba(
      fr + (fogR - fr) * horizFog + dither,
      fg + (fogG - fg) * horizFog + dither,
      fb + (fogB - fb) * horizFog + dither
    );
  }
}

function drawHeightmapCeilSpan(
  fc: FramePassContext,
  soffitTex: ProceduralTexture,
  i: number,
  yClipTop: number,
  yCeilBot: number,
  curCeilH: number,
  curEyeZ: number,
  curCamX: number,
  curCamY: number,
  curRayDirX: number,
  curRayDirY: number,
  curLanX: number,
  curLanY: number,
  curLights: DynamicLight[]
): void {
  const {
    state,
    u32,
    BUF_W,
    BUF_H,
    halfHBuf,
    lanR,
    lanG,
    lanB,
    lanStrength,
    baseAmbient,
    fogR,
    fogG,
    fogB,
  } = fc;
  const { depthBuf, acuityFogLut, acuityFlatLut } = state;
  const cDiff = curCeilH - curEyeZ;
  const curNumLights = curLights.length;
  let lr = 0;
  let lg = 0;
  let lb = 0;
  for (let y = yClipTop; y <= yCeilBot; y++) {
    const p = halfHBuf - y;
    const rowDist = p > 0.5 ? (cDiff * BUF_H) / p : 48;
    const cx = curCamX + curRayDirX * rowDist;
    const cy = curCamY + curRayDirY * rowDist;
    const tx = ((cx * TEX_SIZE) | 0) & TEX_MASK;
    const ty = ((cy * TEX_SIZE) | 0) & TEX_MASK;
    const tidx = (ty << 7) | tx;

    const aIdxCeil = rowDist <= 0 ? 0 : rowDist >= 47.9375 ? 767 : (rowDist * 16) | 0;
    const horizFog = acuityFogLut[aIdxCeil];
    const flatMix = acuityFlatLut[aIdxCeil];
    if ((y & 3) === 0 || y === yClipTop) {
      const ldx0 = cx - curLanX;
      const ldy0 = cy - curLanY;
      const lanFalloff = lanStrength / (1 + (ldx0 * ldx0 + ldy0 * ldy0) * 0.18);
      lr = baseAmbient * 0.85 + lanFalloff * lanR * 0.72;
      lg = baseAmbient * 0.85 + lanFalloff * lanG * 0.72;
      lb = baseAmbient * 0.85 + lanFalloff * lanB * 0.72;
      if (curNumLights > 0 && horizFog < 0.90) {
        for (let l = 0; l < curNumLights; l++) {
          const lt = curLights[l];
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
    const pixIdx = y * BUF_W + i;
    depthBuf[pixIdx] = rowDist;
    u32[pixIdx] = packRgba(
      cr + (fogR - cr) * horizFog + dither,
      cg + (fogG - cg) * horizFog + dither,
      cb + (fogB - cb) * horizFog + dither
    );
  }
}

function drawHeightmapWallSpan(
  fc: FramePassContext,
  i: number,
  wx: number,
  wy: number,
  cell: number,
  side: number,
  nextDist: number,
  drawStart: number,
  drawEnd: number,
  tileWallH: number,
  curH: number,
  curEyeZ: number,
  curCamX: number,
  curCamY: number,
  curRayDirX: number,
  curRayDirY: number,
  curLanX: number,
  curLanY: number,
  curLights: DynamicLight[]
): void {
  const {
    state,
    texSet,
    u32,
    BUF_W,
    BUF_H,
    halfHBuf,
    lanR,
    lanG,
    lanB,
    lanStrength,
    baseAmbient,
    fogR,
    fogG,
    fogB,
  } = fc;
  const { depthBuf, acuityFogLut, acuityFlatLut } = state;

  let wallX = side === 0 ? curCamY + nextDist * curRayDirY : curCamX + nextDist * curRayDirX;
  wallX -= Math.floor(wallX);
  const texX = wallTexU(wallX, side, curRayDirX, curRayDirY);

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
  else if (cell === 9) featTex = texSet.bulkheadB || null;
  else if (cell === 10) featTex = texSet.weaponLocker || null;

  const sideShade = side === 1 ? 0.78 : 1.0;
  const cornerAo =
    wallX < 0.075
      ? 0.76 + (wallX / 0.075) * 0.24
      : wallX > 0.925
        ? 0.76 + ((1 - wallX) / 0.075) * 0.24
        : 1.0;
  const worldHitX = curCamX + curRayDirX * nextDist;
  const worldHitY = curCamY + curRayDirY * nextDist;
  const lanDx = worldHitX - curLanX;
  const lanDy = worldHitY - curLanY;
  const lanAtt = lanStrength / (1 + (lanDx * lanDx + lanDy * lanDy) * 0.17);
  let lr = (baseAmbient + lanAtt * lanR) * sideShade * cornerAo;
  let lg = (baseAmbient + lanAtt * lanG) * sideShade * cornerAo;
  let lb = (baseAmbient + lanAtt * lanB) * sideShade * cornerAo;

  const aIdxWall = nextDist <= 0 ? 0 : nextDist >= 47.9375 ? 767 : (nextDist * 16) | 0;
  const horizFog = acuityFogLut[aIdxWall];
  const flatMix = acuityFlatLut[aIdxWall];
  const curNumLights = curLights.length;
  if (curNumLights > 0 && horizFog < 0.92) {
    for (let l = 0; l < curNumLights; l++) {
      const lt = curLights[l];
      const ldx = worldHitX - lt.x;
      const ldy = worldHitY - lt.y;
      const d2 = ldx * ldx + ldy * ldy;
      if (d2 * lt.invRadiusSq < 1) {
        const att = (1 - d2 * lt.invRadiusSq) * lt.intensity * sideShade;
        lr += lt.r * att;
        lg += lt.g * att;
        lb += lt.b * att;
      }
    }
  }

  const doorBaseH = curH > -5.5 ? curH : 0.0;
  const rawFeatH = cell === 4 || cell === 9 ? 1.42 : cell === 7 ? 1.85 : 1.38;
  const featH = Math.min(rawFeatH, Math.max(0.5, tileWallH - doorBaseH));

  for (let y = drawStart; y <= drawEnd; y++) {
    const worldZ = curEyeZ - ((y - halfHBuf) * nextDist) / BUF_H;
    let tex = wallTex;
    let texY = 0;
    if (featTex && worldZ >= doorBaseH && worldZ <= doorBaseH + featH) {
      tex = featTex;
      const vNorm = 1 - (worldZ - doorBaseH) / featH;
      texY = Math.min(TEX_MASK, Math.max(0, (vNorm * TEX_SIZE) | 0));
    } else {
      const vTile = ((64.0 - worldZ) * 0.5) * TEX_SIZE;
      texY = (vTile | 0) & TEX_MASK;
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

    const pixIdx = y * BUF_W + i;
    depthBuf[pixIdx] = nextDist;
    u32[pixIdx] = packRgba(
      wr + (fogR - wr) * effFog + dither,
      wg + (fogG - wg) * effFog + dither,
      wb + (fogB - wb) * effFog + dither
    );
  }
}

function drawHeightmapCeilDropSpan(
  fc: FramePassContext,
  i: number,
  side: number,
  nextDist: number,
  yDropTop: number,
  yDropBot: number,
  curEyeZ: number,
  curCamX: number,
  curCamY: number,
  curRayDirX: number,
  curRayDirY: number
): void {
  const {
    state,
    texSet,
    u32,
    BUF_W,
    BUF_H,
    halfHBuf,
    lanR,
    lanG,
    lanB,
    lanStrength,
    baseAmbient,
    fogR,
    fogG,
    fogB,
  } = fc;
  const { depthBuf, acuityFogLut, acuityFlatLut } = state;

  let wallX = side === 0 ? curCamY + nextDist * curRayDirY : curCamX + nextDist * curRayDirX;
  wallX -= Math.floor(wallX);
  const texX = wallTexU(wallX, side, curRayDirX, curRayDirY);
  const sideShade = side === 1 ? 0.76 : 0.96;
  const lanAtt = lanStrength / (1 + nextDist * nextDist * 0.17);
  const lr = (baseAmbient + lanAtt * lanR) * sideShade;
  const lg = (baseAmbient + lanAtt * lanG) * sideShade;
  const lb = (baseAmbient + lanAtt * lanB) * sideShade;
  const aIdxDrop = nextDist <= 0 ? 0 : nextDist >= 47.9375 ? 767 : (nextDist * 16) | 0;
  const horizFog = acuityFogLut[aIdxDrop];
  const flatMix = acuityFlatLut[aIdxDrop];
  const hdrTex = texSet.wallA;

  for (let y = yDropTop; y <= yDropBot; y++) {
    const worldZ = curEyeZ - ((y - halfHBuf) * nextDist) / BUF_H;
    const texY = (((64.0 - worldZ) * 0.5 * TEX_SIZE) | 0) & TEX_MASK;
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
    const pixIdx = y * BUF_W + i;
    depthBuf[pixIdx] = nextDist;
    u32[pixIdx] = packRgba(
      wr + (fogR - wr) * horizFog + dither,
      wg + (fogG - wg) * horizFog + dither,
      wb + (fogB - wb) * horizFog + dither
    );
  }
}

function drawHeightmapRiserSpan(
  fc: FramePassContext,
  i: number,
  side: number,
  nextDist: number,
  drawStart: number,
  drawEnd: number,
  yRiserTop: number,
  nextH: number,
  curEyeZ: number,
  curCamX: number,
  curCamY: number,
  curRayDirX: number,
  curRayDirY: number
): void {
  const {
    state,
    texSet,
    u32,
    BUF_W,
    BUF_H,
    halfHBuf,
    lanR,
    lanG,
    lanB,
    lanStrength,
    baseAmbient,
    fogR,
    fogG,
    fogB,
  } = fc;
  const { depthBuf, acuityFogLut, acuityFlatLut } = state;

  let wallX = side === 0 ? curCamY + nextDist * curRayDirY : curCamX + nextDist * curRayDirX;
  wallX -= Math.floor(wallX);
  const texX = wallTexU(wallX, side, curRayDirX, curRayDirY);
  const riserTex = texSet.wallA;
  const sideShade = side === 1 ? 0.72 : 0.92;
  const lanAtt = lanStrength / (1 + nextDist * nextDist * 0.17);
  const lr = (baseAmbient + lanAtt * lanR) * sideShade;
  const lg = (baseAmbient + lanAtt * lanG) * sideShade;
  const lb = (baseAmbient + lanAtt * lanB) * sideShade;
  const aIdxRiser = nextDist <= 0 ? 0 : nextDist >= 47.9375 ? 767 : (nextDist * 16) | 0;
  const horizFog = acuityFogLut[aIdxRiser];
  const flatMix = acuityFlatLut[aIdxRiser];

  for (let y = drawStart; y <= drawEnd; y++) {
    const worldZ = curEyeZ - ((y - halfHBuf) * nextDist) / BUF_H;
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
    const pixIdx = y * BUF_W + i;
    depthBuf[pixIdx] = nextDist;
    u32[pixIdx] = packRgba(
      wr + (fogR - wr) * horizFog + dither,
      wg + (fogG - wg) * horizFog + dither,
      wb + (fogB - wb) * horizFog + dither
    );
  }
}

function compositeHeightmapBeams(
  fc: FramePassContext,
  soffitTex: ProceduralTexture,
  i: number,
  beamCount: number
): void {
  const {
    state,
    texSet,
    u32,
    BUF_W,
    BUF_H,
    halfHBuf,
    lanR,
    lanG,
    lanB,
    lanStrength,
    baseAmbient,
    fogR,
    fogG,
    fogB,
  } = fc;
  const {
    depthBuf,
    acuityFogLut,
    acuityFlatLut,
    beamEnter,
    beamExit,
    beamCeilH,
    beamTopH,
    beamClipTop,
    beamClipBot,
    beamInside,
    beamEyeZ,
    beamCamX,
    beamCamY,
    beamDirX,
    beamDirY,
  } = state;
  const fasciaTex = texSet.wallB;

  for (let b = beamCount - 1; b >= 0; b--) {
    const bTop = beamClipTop[b];
    const bBot = beamClipBot[b];
    if (bTop > bBot) continue;

    const dEnt = beamEnter[b];
    const dExt = beamExit[b];
    const cH = beamCeilH[b];
    const tH = beamTopH[b];
    const inside = beamInside[b] === 1;
    const bEyeZ = beamEyeZ[b];
    const bCamX = beamCamX[b];
    const bCamY = beamCamY[b];
    const bDirX = beamDirX[b];
    const bDirY = beamDirY[b];

    const yEntTop = Math.floor(halfHBuf + ((bEyeZ - tH) * BUF_H) / dEnt);
    const yEntBot = Math.floor(halfHBuf + ((bEyeZ - cH) * BUF_H) / dEnt);

    if (bEyeZ < cH - 0.02) {
      const yFarCeil = Math.ceil(halfHBuf + ((bEyeZ - cH) * BUF_H) / dExt);
      const sStart = Math.max(bTop, inside ? 0 : yEntBot + 1);
      const sEnd = Math.min(bBot, Math.floor(halfHBuf) - 1, yFarCeil);
      const cDiff = cH - bEyeZ;
      for (let y = sStart; y <= sEnd; y++) {
        const p = halfHBuf - y;
        const rowDist = p > 0.5 ? (cDiff * BUF_H) / p : 48;
        const pixIdx = y * BUF_W + i;
        if (rowDist >= depthBuf[pixIdx]) continue;
        const cx = bCamX + bDirX * rowDist;
        const cy = bCamY + bDirY * rowDist;
        const tx = ((cx * TEX_SIZE) | 0) & TEX_MASK;
        const ty = ((cy * TEX_SIZE) | 0) & TEX_MASK;
        const tidx = (ty << 7) | tx;
        const aIdx = rowDist <= 0 ? 0 : rowDist >= 47.9375 ? 767 : (rowDist * 16) | 0;
        const horizFog = acuityFogLut[aIdx];
        const flatMix = acuityFlatLut[aIdx];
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
        depthBuf[pixIdx] = rowDist;
        u32[pixIdx] = packRgba(
          cr + (fogR - cr) * horizFog + dither,
          cg + (fogG - cg) * horizFog + dither,
          cb + (fogB - cb) * horizFog + dither
        );
      }
    }

    if (!inside && tH > cH) {
      const fStart = Math.max(bTop, yEntTop);
      const fEnd = Math.min(bBot, yEntBot);
      if (fStart <= fEnd) {
        const hx = bCamX + bDirX * dEnt;
        const hy = bCamY + bDirY * dEnt;
        const texX = (((hx + hy) * TEX_SIZE) | 0) & TEX_MASK;
        const lanAtt = lanStrength / (1 + dEnt * dEnt * 0.17);
        const lr = (baseAmbient + lanAtt * lanR) * 0.92;
        const lg = (baseAmbient + lanAtt * lanG) * 0.92;
        const lb = (baseAmbient + lanAtt * lanB) * 0.92;
        const aIdxEnt = dEnt <= 0 ? 0 : dEnt >= 47.9375 ? 767 : (dEnt * 16) | 0;
        const horizFog = acuityFogLut[aIdxEnt];
        const flatMix = acuityFlatLut[aIdxEnt];
        for (let y = fStart; y <= fEnd; y++) {
          const pixIdx = y * BUF_W + i;
          if (dEnt >= depthBuf[pixIdx]) continue;
          const worldZ = bEyeZ - ((y - halfHBuf) * dEnt) / BUF_H;
          const texY = (((64.0 - worldZ) * 0.5 * TEX_SIZE) | 0) & TEX_MASK;
          const tidx = (texY << 7) | texX;
          const isEdge = y === fStart || y === fEnd;
          let tr = fasciaTex.r[tidx];
          let tg = fasciaTex.g[tidx];
          let tb = fasciaTex.b[tidx];
          if (flatMix > 0) {
            tr += (66 - tr) * flatMix;
            tg += (71 - tg) * flatMix;
            tb += (78 - tb) * flatMix;
          }
          const edgeMod = isEdge ? 0.74 : 1.0;
          const wr = tr * lr * edgeMod;
          const wg = tg * lg * edgeMod;
          const wb = tb * lb * edgeMod;
          const dither = BAYER_4X4[(y & 3) * 4 + (i & 3)] * 0.7;
          depthBuf[pixIdx] = dEnt;
          u32[pixIdx] = packRgba(
            wr + (fogR - wr) * horizFog + dither,
            wg + (fogG - wg) * horizFog + dither,
            wb + (fogB - wb) * horizFog + dither
          );
        }
      }
    }
  }
}

function renderHeightmapDda(fc: FramePassContext): void {
  const {
    state,
    grid,
    layout,
    theme,
    texSet,
    u32,
    zBuffer,
    BUF_W,
    BUF_H,
    invBufW,
    halfHBuf,
    mapW,
    mapH,
    camX,
    camY,
    dirX,
    dirY,
    planeX,
    planeY,
    eyeZ,
    lanX,
    lanY,
    fogR,
    fogG,
    fogB,
    activeBaseKey,
    baseCompiledPortals,
    activeLights,
    maxDdaSteps,
    floorHGrid,
  } = fc;
  if (!floorHGrid) return;

  const floorTex = texSet.floor;
  const ceilHGrid = layout.ceilH || null;
  const ceilTopGrid = layout.ceilTopH || null;
  const wallHGrid = layout.wallH || null;
  const soffitTex = texSet.soffit || texSet.wallA;
  const baseLayerKey = activeBaseKey;
  const baseActiveLights = activeLights;

  const pitFogR = (fogR * 0.52) | 0;
  const pitFogG = (fogG * 0.55) | 0;
  const pitFogB = (fogB * 0.62) | 0;
  const {
    zBufferLowDist,
    zBufferLowY,
    depthBuf,
    colDirectMaxDist,
    colDirectPortalTop,
    colDirectPortalBot,
    beamEnter,
    beamExit,
    beamCeilH,
    beamTopH,
    beamClipTop,
    beamClipBot,
    beamInside,
    beamEyeZ,
    beamCamX,
    beamCamY,
    beamDirX,
    beamDirY,
    branchStack,
  } = state;
  depthBuf.fill(999);

  for (let i = 0; i < BUF_W; i++) {
    const cameraX = (2 * i) * invBufW - 1;
    const initRayDirX = dirX + planeX * cameraX;
    const initRayDirY = dirY + planeY * cameraX;

    let mapX = Math.floor(camX);
    let mapY = Math.floor(camY);
    let curLayerId = baseLayerKey;
    let curGrid = grid;
    let curFloorHGrid = floorHGrid;
    let curCeilHGrid = ceilHGrid;
    let curCeilTopGrid = ceilTopGrid;
    let curWallHGrid = wallHGrid;
    let curPortals = baseCompiledPortals;
    let curLights = baseActiveLights;
    let curCamX = camX;
    let curCamY = camY;
    let curRayDirX = initRayDirX;
    let curRayDirY = initRayDirY;
    let curLanX = lanX;
    let curLanY = lanY;
    let curEyeZ = eyeZ;
    let portalBounces = 0;

    let vCamX = camX;
    let vCamY = camY;
    let vDirX = dirX;
    let vDirY = dirY;
    let vPlaneX = planeX;
    let vPlaneY = planeY;
    let vEyeZ = eyeZ;
    let viewKey = '';

    let deltaDistX = Math.abs(curRayDirX) < 1e-6 ? 1e6 : Math.abs(1 / curRayDirX);
    let deltaDistY = Math.abs(curRayDirY) < 1e-6 ? 1e6 : Math.abs(1 / curRayDirY);

    let stepX = 0;
    let sideDistX = 0;
    if (curRayDirX < 0) {
      stepX = -1;
      sideDistX = (curCamX - mapX) * deltaDistX;
    } else {
      stepX = 1;
      sideDistX = (mapX + 1.0 - curCamX) * deltaDistX;
    }

    let stepY = 0;
    let sideDistY = 0;
    if (curRayDirY < 0) {
      stepY = -1;
      sideDistY = (curCamY - mapY) * deltaDistY;
    } else {
      stepY = 1;
      sideDistY = (mapY + 1.0 - curCamY) * deltaDistY;
    }

    let yClipTop = 0;
    let yClipBottom = BUF_H - 1;
    let curH = getCellFloorH(curFloorHGrid, mapX, mapY, mapW, mapH);
    let curCeilH = getCellCeilH(curCeilHGrid, mapX, mapY, mapW, mapH);
    let curCeilTop = getCellCeilTop(curCeilTopGrid, mapX, mapY, mapW, mapH);
      let hitWallDist = 48;
      let isPrimaryBranch = true;
      let drawAbyss = true;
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
        beamEyeZ[0] = curEyeZ;
        beamCamX[0] = curCamX;
        beamCamY[0] = curCamY;
        beamDirX[0] = curRayDirX;
        beamDirY[0] = curRayDirY;
        beamCount = 1;
        openBeamIdx = 0;
      }

      branchStack.length = 0;
      let guard = 0;

      while (true) {
        while (guard < maxDdaSteps && yClipTop <= yClipBottom) {
          guard++;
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

          // 1. Draw walkable floor span of the cell we are exiting (curH, pre-portal transform!)
          if (curH > -5.5 && curEyeZ > curH + 0.01) {
            const yFar = Math.floor(halfHBuf + ((curEyeZ - curH) * BUF_H) / nextDist);
            const yTop = Math.max(yClipTop, Math.ceil(halfHBuf) + 1, yFar);
            if (yTop <= yClipBottom) {
              drawHeightmapFloorSpan(
                fc,
                floorTex,
                i,
                yTop,
                yClipBottom,
                curH,
                curEyeZ,
                curCamX,
                curCamY,
                curRayDirX,
                curRayDirY,
                curLanX,
                curLanY,
                curLights
              );
              yClipBottom = yTop - 1;
            }
          }

          // 2. Draw enclosed ceiling soffit of cell we are exiting (when ceilTopH >= 50)
          if (curCeilH < 50 && curCeilTop >= 50 && curCeilH > curEyeZ + 0.01 && yClipTop <= yClipBottom) {
            const yCeilFar = Math.ceil(halfHBuf + ((curEyeZ - curCeilH) * BUF_H) / nextDist);
            const yCeilBot = Math.min(yClipBottom, Math.floor(halfHBuf) - 1, yCeilFar);
            if (yClipTop <= yCeilBot) {
              drawHeightmapCeilSpan(
                fc,
                soffitTex,
                i,
                yClipTop,
                yCeilBot,
                curCeilH,
                curEyeZ,
                curCamX,
                curCamY,
                curRayDirX,
                curRayDirY,
                curLanX,
                curLanY,
                curLights
              );
              yClipTop = yCeilBot + 1;
            }
          }

          if (yClipTop > yClipBottom) break;

          // 3. Visual non-Euclidean rigid portal intercept
          let portalWarped = false;
          if (curPortals.length > 0 && portalBounces < 4) {
            const checkAxis = side === 0 ? 'X' : 'Y';
            const checkDir = side === 0 ? stepX : stepY;
            const planeCoord = side === 0 ? (stepX > 0 ? mapX : mapX + 1) : (stepY > 0 ? mapY : mapY + 1);
            const hitX = curCamX + curRayDirX * nextDist;
            const hitY = curCamY + curRayDirY * nextDist;
            const hitSpan = side === 0 ? hitY : hitX;
            for (let pi = 0; pi < curPortals.length; pi++) {
              const vp = curPortals[pi];
              const pl = vp.src;
              if (
                pl.axis === checkAxis &&
                pl.dir === checkDir &&
                planeCoord === pl.coord &&
                hitSpan >= pl.minSpan - 1e-4 &&
                hitSpan <= pl.maxSpan + 1e-4
              ) {
                let wTop = yClipTop;
                let wBot = yClipBottom;
                if (pl.apertureMaxZ !== undefined) {
                  const yApTop = Math.floor(halfHBuf + ((curEyeZ - pl.apertureMaxZ) * BUF_H) / nextDist);
                  if (yApTop > wTop) wTop = yApTop;
                }
                if (pl.apertureMinZ !== undefined) {
                  const yApBot = Math.floor(halfHBuf + ((curEyeZ - pl.apertureMinZ) * BUF_H) / nextDist);
                  if (yApBot < wBot) wBot = yApBot;
                }
                if (wTop > wBot) break;

                // Preserve un-portaled vertical rays (over roof or under elevated doorway) in source world
                if (branchStack.length < 2) {
                  const ux = ((mapX % mapW) + mapW) % mapW;
                  const uy = ((mapY % mapH) + mapH) % mapH;
                  const uCell = curGrid[uy][ux];
                  if (!isSolidDungeonTile(uCell)) {
                    const uH = getCellFloorH(curFloorHGrid, ux, uy, mapW, mapH);
                    const uCh = getCellCeilH(curCeilHGrid, ux, uy, mapW, mapH);
                    const uCth = getCellCeilTop(curCeilTopGrid, ux, uy, mapW, mapH);
                    if (yClipTop < wTop) {
                      branchStack.push({
                        mapX,
                        mapY,
                        stepX,
                        stepY,
                        deltaDistX,
                        deltaDistY,
                        sideDistX,
                        sideDistY,
                        curLayerId,
                        curGrid,
                        curFloorHGrid,
                        curCeilHGrid,
                        curCeilTopGrid,
                        curWallHGrid,
                        curPortals,
                        curLights,
                        curCamX,
                        curCamY,
                        curRayDirX,
                        curRayDirY,
                        curLanX,
                        curLanY,
                        curEyeZ,
                        curH: uH,
                        curCeilH: uCh,
                        curCeilTop: uCth,
                        yClipTop,
                        yClipBottom: wTop - 1,
                        portalBounces,
                        guard,
                        vCamX,
                        vCamY,
                        vDirX,
                        vDirY,
                        vPlaneX,
                        vPlaneY,
                        vEyeZ,
                        viewKey,
                        drawAbyss: false,
                      });
                    }
                    if (yClipBottom > wBot && branchStack.length < 2) {
                      branchStack.push({
                        mapX,
                        mapY,
                        stepX,
                        stepY,
                        deltaDistX,
                        deltaDistY,
                        sideDistX,
                        sideDistY,
                        curLayerId,
                        curGrid,
                        curFloorHGrid,
                        curCeilHGrid,
                        curCeilTopGrid,
                        curWallHGrid,
                        curPortals,
                        curLights,
                        curCamX,
                        curCamY,
                        curRayDirX,
                        curRayDirY,
                        curLanX,
                        curLanY,
                        curEyeZ,
                        curH: uH,
                        curCeilH: uCh,
                        curCeilTop: uCth,
                        yClipTop: wBot + 1,
                        yClipBottom,
                        portalBounces,
                        guard,
                        vCamX,
                        vCamY,
                        vDirX,
                        vDirY,
                        vPlaneX,
                        vPlaneY,
                        vEyeZ,
                        viewKey,
                        drawAbyss: false,
                      });
                    }
                  }
                }

                if (openBeamIdx !== -1) {
                  beamExit[openBeamIdx] = nextDist;
                  openBeamIdx = -1;
                }
                if (portalBounces === 0 && nextDist < colDirectMaxDist[i]) {
                  colDirectMaxDist[i] = nextDist;
                  colDirectPortalTop[i] = wTop;
                  colDirectPortalBot[i] = wBot;
                }
                yClipTop = wTop;
                yClipBottom = wBot;

                const tr = vp.tr;
                const nCamX = applyPortalX(tr, curCamX, curCamY);
                const nCamY = applyPortalY(tr, curCamX, curCamY);
                const nRayDirX = rotateVecX(curRayDirX, curRayDirY, tr.rotSteps);
                const nRayDirY = rotateVecY(curRayDirX, curRayDirY, tr.rotSteps);
                const dstHitX = applyPortalX(tr, hitX, hitY);
                const dstHitY = applyPortalY(tr, hitX, hitY);

                curCamX = nCamX;
                curCamY = nCamY;
                curRayDirX = nRayDirX;
                curRayDirY = nRayDirY;
                curLanX = curCamX;
                curLanY = curCamY;
                curEyeZ += tr.offsetZ;
                curH += tr.offsetZ;
                if (curCeilH < 50) curCeilH += tr.offsetZ;
                if (curCeilTop < 50) curCeilTop += tr.offsetZ;

                mapX = Math.floor(dstHitX + curRayDirX * 1e-5);
                mapY = Math.floor(dstHitY + curRayDirY * 1e-5);
                deltaDistX = Math.abs(curRayDirX) < 1e-6 ? 1e6 : Math.abs(1 / curRayDirX);
                deltaDistY = Math.abs(curRayDirY) < 1e-6 ? 1e6 : Math.abs(1 / curRayDirY);
                if (curRayDirX < 0) {
                  stepX = -1;
                  sideDistX = (curCamX - mapX) * deltaDistX;
                } else {
                  stepX = 1;
                  sideDistX = (mapX + 1.0 - curCamX) * deltaDistX;
                }
                if (curRayDirY < 0) {
                  stepY = -1;
                  sideDistY = (curCamY - mapY) * deltaDistY;
                } else {
                  stepY = 1;
                  sideDistY = (mapY + 1.0 - curCamY) * deltaDistY;
                }
                if (sideDistX < nextDist + 1e-5) sideDistX = nextDist + 1e-5;
                if (sideDistY < nextDist + 1e-5) sideDistY = nextDist + 1e-5;
                side = vp.dst.axis === 'X' ? 0 : 1;

                const tEntry = getCachedLayer(state, activeBaseKey, vp.targetLayerId);
                if (tEntry) {
                  curLayerId = tEntry.layerId;
                  if (tEntry.layerId === activeBaseKey || tEntry.layerId === '__base') {
                    curGrid = grid;
                    curFloorHGrid = floorHGrid;
                    curCeilHGrid = ceilHGrid;
                    curCeilTopGrid = ceilTopGrid;
                    curWallHGrid = wallHGrid;
                  } else if (tEntry.layer) {
                    curGrid = tEntry.layer.grid;
                    curFloorHGrid = tEntry.layer.floorH || curFloorHGrid;
                    curCeilHGrid = tEntry.layer.ceilH || null;
                    curCeilTopGrid = tEntry.layer.ceilTopH || null;
                    curWallHGrid = tEntry.layer.wallH || null;
                  }
                  curPortals = tEntry.compiledPortals;
                  curLights = getLayerLightsForFrameModule(fc, tEntry.layerId, curCamX, curCamY);
                }

                const nvCamX = applyPortalX(tr, vCamX, vCamY);
                const nvCamY = applyPortalY(tr, vCamX, vCamY);
                const nvDirX = rotateVecX(vDirX, vDirY, tr.rotSteps);
                const nvDirY = rotateVecY(vDirX, vDirY, tr.rotSteps);
                const nvPlaneX = rotateVecX(vPlaneX, vPlaneY, tr.rotSteps);
                const nvPlaneY = rotateVecY(vPlaneX, vPlaneY, tr.rotSteps);
                vCamX = nvCamX;
                vCamY = nvCamY;
                vDirX = nvDirX;
                vDirY = nvDirY;
                vPlaneX = nvPlaneX;
                vPlaneY = nvPlaneY;
                vEyeZ += tr.offsetZ;
                viewKey = viewKey ? `${viewKey}>${vp.swap.id}@${curLayerId}` : `${vp.swap.id}@${curLayerId}`;
                registerPortalViewColumn(
                  state,
                  BUF_W,
                  BUF_H,
                  viewKey,
                  curLayerId,
                  vCamX,
                  vCamY,
                  vDirX,
                  vDirY,
                  vPlaneX,
                  vPlaneY,
                  vEyeZ,
                  vp.dst,
                  i,
                  nextDist,
                  wTop,
                  wBot
                );
                portalBounces++;
                portalWarped = true;
                break;
              }
            }
          }

          const wx = ((mapX % mapW) + mapW) % mapW;
          const wy = ((mapY % mapH) + mapH) % mapH;
          const cell = curGrid[wy][wx];

          // 4. Solid wall (1=monolith, 4=bulkhead, 5=obsWindow, 6=terminal, 7=relic, 8=stencil, 9=descent)
          if (isSolidDungeonTile(cell)) {
            if (openBeamIdx !== -1) {
              beamExit[openBeamIdx] = nextDist;
              openBeamIdx = -1;
            }
            const tileWallH = curWallHGrid && curWallHGrid[wy][wx] > 0 ? curWallHGrid[wy][wx] : theme.wallHeightScale;
            const isLowWall = tileWallH < theme.wallHeightScale - 0.05;

            if (isLowWall && tileWallH <= curH + 0.01) {
              curH = tileWallH;
              continue;
            }

            const drawStartF = halfHBuf + ((curEyeZ - tileWallH) * BUF_H) / nextDist;
            const drawStart = Math.max(yClipTop, Math.floor(drawStartF));
            const drawEnd = Math.min(BUF_H - 1, yClipBottom);

            if (drawStart <= drawEnd) {
              drawHeightmapWallSpan(
                fc,
                i,
                wx,
                wy,
                cell,
                side,
                nextDist,
                drawStart,
                drawEnd,
                tileWallH,
                curH,
                curEyeZ,
                curCamX,
                curCamY,
                curRayDirX,
                curRayDirY,
                curLanX,
                curLanY,
                curLights
              );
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

            if (isPrimaryBranch) hitWallDist = nextDist;
            yClipBottom = -1;
            break;
          }

          // 5. Open cell — check overhead ceiling transitions & floating viaduct beams
          const nextCeilH = getCellCeilH(curCeilHGrid, wx, wy, mapW, mapH);
          const nextCeilTop = getCellCeilTop(curCeilTopGrid, wx, wy, mapW, mapH);

          if (openBeamIdx !== -1 && (nextCeilH >= 50 || Math.abs(nextCeilH - beamCeilH[openBeamIdx]) > 0.05 || Math.abs(nextCeilTop - beamTopH[openBeamIdx]) > 0.05)) {
            beamExit[openBeamIdx] = nextDist;
            openBeamIdx = -1;
          }

          if (!portalWarped && nextCeilH < 50 && nextCeilTop >= 50 && nextCeilH < curCeilH - 0.01) {
            const topRefH = curCeilH < 50 ? curCeilH : theme.wallHeightScale;
            const yDropTop = Math.max(yClipTop, Math.floor(halfHBuf + ((curEyeZ - topRefH) * BUF_H) / nextDist));
            const yDropBot = Math.min(yClipBottom, Math.floor(halfHBuf + ((curEyeZ - nextCeilH) * BUF_H) / nextDist));
            if (yDropTop <= yDropBot) {
              drawHeightmapCeilDropSpan(
                fc,
                i,
                side,
                nextDist,
                yDropTop,
                yDropBot,
                curEyeZ,
                curCamX,
                curCamY,
                curRayDirX,
                curRayDirY
              );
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
            beamEyeZ[beamCount] = curEyeZ;
            beamCamX[beamCount] = curCamX;
            beamCamY[beamCount] = curCamY;
            beamDirX[beamCount] = curRayDirX;
            beamDirY[beamCount] = curRayDirY;
            openBeamIdx = beamCount;
            beamCount++;
          }

          // 6. Open cell — vertical floor step riser (nextH > curH)
          const nextH = getCellFloorH(curFloorHGrid, wx, wy, mapW, mapH);
          if (nextH > curH + 0.01 && nextH > -5.5) {
            const yRiserTop = Math.floor(halfHBuf + ((curEyeZ - nextH) * BUF_H) / nextDist);
            const drawStart = Math.max(yClipTop, yRiserTop);
            const drawEnd = Math.min(BUF_H - 1, yClipBottom);
            if (drawStart <= drawEnd) {
              drawHeightmapRiserSpan(
                fc,
                i,
                side,
                nextDist,
                drawStart,
                drawEnd,
                yRiserTop,
                nextH,
                curEyeZ,
                curCamX,
                curCamY,
                curRayDirX,
                curRayDirY
              );
              if (nextDist < zBufferLowDist[i]) {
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

        // Abyssal pit void below horizon for primary slice
        if (drawAbyss && yClipTop <= yClipBottom) {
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
        }

        if (branchStack.length === 0) break;
        const br = branchStack.pop()!;
        mapX = br.mapX;
        mapY = br.mapY;
        stepX = br.stepX;
        stepY = br.stepY;
        deltaDistX = br.deltaDistX;
        deltaDistY = br.deltaDistY;
        sideDistX = br.sideDistX;
        sideDistY = br.sideDistY;
        curLayerId = br.curLayerId;
        curGrid = br.curGrid;
        curFloorHGrid = br.curFloorHGrid;
        curCeilHGrid = br.curCeilHGrid;
        curCeilTopGrid = br.curCeilTopGrid;
        curWallHGrid = br.curWallHGrid;
        curPortals = br.curPortals;
        curLights = br.curLights;
        curCamX = br.curCamX;
        curCamY = br.curCamY;
        curRayDirX = br.curRayDirX;
        curRayDirY = br.curRayDirY;
        curLanX = br.curLanX;
        curLanY = br.curLanY;
        curEyeZ = br.curEyeZ;
        curH = br.curH;
        curCeilH = br.curCeilH;
        curCeilTop = br.curCeilTop;
        yClipTop = br.yClipTop;
        yClipBottom = br.yClipBottom;
        portalBounces = br.portalBounces;
        guard = br.guard;
        vCamX = br.vCamX;
        vCamY = br.vCamY;
        vDirX = br.vDirX;
        vDirY = br.vDirY;
        vPlaneX = br.vPlaneX;
        vPlaneY = br.vPlaneY;
        vEyeZ = br.vEyeZ;
        viewKey = br.viewKey;
        isPrimaryBranch = false;
        drawAbyss = br.drawAbyss;
        openBeamIdx = -1;
      }

      // 6. Composite floating overhead viaduct beams & booth lintels (back to front) using their own beam frame
      compositeHeightmapBeams(fc, soffitTex, i, beamCount);

      zBuffer[i] = hitWallDist;
    }
}

function renderMegastructureBufProps(fc: FramePassContext): void {
  const {
    state,
    layout,
    theme,
    stalker,
    megaEnemies,
    megaProjectiles,
    BUF_W,
    BUF_H,
    mapW,
    mapH,
    camX,
    camY,
    dirX,
    dirY,
    planeX,
    planeY,
    eyeZ,
    halfHBuf,
    lanX,
    lanY,
    lanR,
    lanG,
    lanB,
    lanStrength,
    baseAmbient,
    activeLights,
    t,
    floorHGrid,
    activeBaseKey,
  } = fc;
  if (!floorHGrid) return;

  const ceilHGrid = layout.ceilH || null;
  const ceilTopGrid = layout.ceilTopH || null;

  // In-buffer per-pixel depthBuf-tested lit architectural props & Stalker (direct + portal-projected)
  const megaSprites = getMegaPixelSprites();
  const invDetBuf = 1.0 / (planeX * dirY - dirX * planeY);
  const activeBaseLayerId = layout.megaLayerId || '__base';
  interface BufPropItem {
    kind: 'MEGA_CHAIN' | 'CONDUIT_STACK' | 'SIGNAL_PYLON' | 'STALKER' | 'MEGA_ENEMY' | 'MEGA_PROJ';
    megaEnemy?: FpsMegaEnemy;
    megaProj?: FpsMegaProjectile;
    wx: number;
    wy: number;
    rx: number;
    ry: number;
    tx: number;
    ty: number;
    floorZ: number;
    ceilZ: number;
    underCeil: boolean;
    vEyeZ: number;
    vLanX: number;
    vLanY: number;
    lights: DynamicLight[];
    portalSlot: PortalViewSlot | null;
  }
  const bufProps: BufPropItem[] = [];

  for (const sc of layout.scenery || []) {
    if (sc.kind !== 'MEGA_CHAIN' && sc.kind !== 'CONDUIT_STACK' && sc.kind !== 'SIGNAL_PYLON') continue;
    const rx = wrapRel(sc.x + 0.5 - camX, mapW, theme.wrapAround);
    const ry = wrapRel(sc.y + 0.5 - camY, mapH, theme.wrapAround);
    const ty = invDetBuf * (-planeY * rx + planeX * ry);
    if (ty <= 0.18 || ty > 44) continue;
    const tx = invDetBuf * (dirY * rx - dirX * ry);
    if (Math.abs(tx) > ty * 1.15 + 1.5) continue;
    const fh = getCellFloorH(floorHGrid, sc.x, sc.y, mapW, mapH);
    const ch = getCellCeilH(ceilHGrid, sc.x, sc.y, mapW, mapH);
    const cth = getCellCeilTop(ceilTopGrid, sc.x, sc.y, mapW, mapH);
    bufProps.push({
      kind: sc.kind,
      wx: camX + rx,
      wy: camY + ry,
      rx,
      ry,
      tx,
      ty,
      floorZ: fh,
      ceilZ: ch,
      underCeil: ch < 50 && cth >= 50,
      vEyeZ: eyeZ,
      vLanX: lanX,
      vLanY: lanY,
      lights: activeLights,
      portalSlot: null,
    });
  }

  for (const en of megaEnemies) {
    const rx = wrapRel(en.x - camX, mapW, theme.wrapAround);
    const ry = wrapRel(en.y - camY, mapH, theme.wrapAround);
    const ty = invDetBuf * (-planeY * rx + planeX * ry);
    if (ty > 0.25 && ty < 48.0) {
      const tx = invDetBuf * (dirY * rx - dirX * ry);
      if (Math.abs(tx) <= ty * 1.15 + 1.5) {
        const egx = Math.floor(en.x);
        const egy = Math.floor(en.y);
        const fh = getCellFloorH(floorHGrid, egx, egy, mapW, mapH);
        const ch = getCellCeilH(ceilHGrid, egx, egy, mapW, mapH);
        const cth = getCellCeilTop(ceilTopGrid, egx, egy, mapW, mapH);
        bufProps.push({
          kind: 'MEGA_ENEMY',
          megaEnemy: en,
          wx: camX + rx,
          wy: camY + ry,
          rx,
          ry,
          tx,
          ty,
          floorZ: fh < -5.5 ? 0 : fh,
          ceilZ: ch,
          underCeil: ch < 50 && cth >= 50,
          vEyeZ: eyeZ,
          vLanX: lanX,
          vLanY: lanY,
          lights: activeLights,
          portalSlot: null,
        });
      }
    }
  }

  for (const pr of megaProjectiles) {
    const rx = wrapRel(pr.x - camX, mapW, theme.wrapAround);
    const ry = wrapRel(pr.y - camY, mapH, theme.wrapAround);
    const ty = invDetBuf * (-planeY * rx + planeX * ry);
    if (ty > 0.18 && ty < 48.0) {
      const tx = invDetBuf * (dirY * rx - dirX * ry);
      if (Math.abs(tx) <= ty * 1.15 + 1.2) {
        const pgx = Math.floor(pr.x);
        const pgy = Math.floor(pr.y);
        const fh = getCellFloorH(floorHGrid, pgx, pgy, mapW, mapH);
        const ch = getCellCeilH(ceilHGrid, pgx, pgy, mapW, mapH);
        const cth = getCellCeilTop(ceilTopGrid, pgx, pgy, mapW, mapH);
        bufProps.push({
          kind: 'MEGA_PROJ',
          megaProj: pr,
          wx: camX + rx,
          wy: camY + ry,
          rx,
          ry,
          tx,
          ty,
          floorZ: fh < -5.5 ? 0 : fh,
          ceilZ: ch,
          underCeil: ch < 50 && cth >= 50,
          vEyeZ: eyeZ,
          vLanX: lanX,
          vLanY: lanY,
          lights: activeLights,
          portalSlot: null,
        });
      }
    }
  }

  if (stalker && stalker.active && stalker.phase !== 'DORMANT') {
    const rx = wrapRel(stalker.x - camX, mapW, theme.wrapAround);
    const ry = wrapRel(stalker.y - camY, mapH, theme.wrapAround);
    const ty = invDetBuf * (-planeY * rx + planeX * ry);
    if (ty > 0.18 && ty <= 44) {
      const tx = invDetBuf * (dirY * rx - dirX * ry);
      if (Math.abs(tx) <= ty * 1.15 + 1.5) {
        const sgx = Math.floor(stalker.x);
        const sgy = Math.floor(stalker.y);
        const fh = getCellFloorH(floorHGrid, sgx, sgy, mapW, mapH);
        const ch = getCellCeilH(ceilHGrid, sgx, sgy, mapW, mapH);
        const cth = getCellCeilTop(ceilTopGrid, sgx, sgy, mapW, mapH);
        bufProps.push({
          kind: 'STALKER',
          wx: camX + rx,
          wy: camY + ry,
          rx,
          ry,
          tx,
          ty,
          floorZ: fh < -5.5 ? 0 : fh,
          ceilZ: ch,
          underCeil: ch < 50 && cth >= 50,
          vEyeZ: eyeZ,
          vLanX: lanX,
          vLanY: lanY,
          lights: activeLights,
          portalSlot: null,
        });
      }
    }
  }

  // Portal-projected architectural props & Stalker across visual portals
  for (let pvIdx = 0; pvIdx < state.portalViews.length; pvIdx++) {
    const slot = state.portalViews[pvIdx];
    if (!slot.active || slot.minCol > slot.maxCol) continue;
    const tEntry = getCachedLayer(state, activeBaseKey, slot.targetLayerId);
    const isLiveBase = slot.targetLayerId === activeBaseLayerId || slot.targetLayerId === '__base';
    const tLayer = isLiveBase ? null : tEntry?.layer;
    const tScenery = tLayer ? tLayer.scenery : layout.scenery || [];
    const tFhGrid = tLayer?.floorH || floorHGrid;
    const tChGrid = tLayer ? tLayer.ceilH || null : ceilHGrid;
    const tCthGrid = tLayer ? tLayer.ceilTopH || null : ceilTopGrid;
    const tLights = getLayerLightsForFrameModule(fc, slot.targetLayerId, slot.vCamX, slot.vCamY);
    const sInvDet = 1.0 / (slot.vPlaneX * slot.vDirY - slot.vDirX * slot.vPlaneY);

    for (const sc of tScenery) {
      if (sc.kind !== 'MEGA_CHAIN' && sc.kind !== 'CONDUIT_STACK' && sc.kind !== 'SIGNAL_PYLON') continue;
      const px = sc.x + 0.5;
      const py = sc.y + 0.5;
      if (signedDistToPlane(px, py, slot.exitPlane) > 0.15) continue;
      const rx = px - slot.vCamX;
      const ry = py - slot.vCamY;
      const ty = sInvDet * (-slot.vPlaneY * rx + slot.vPlaneX * ry);
      if (ty <= 0.18 || ty > 44) continue;
      const tx = sInvDet * (slot.vDirY * rx - slot.vDirX * ry);
      if (Math.abs(tx) > ty * 1.15 + 1.5) continue;
      const wx = ((sc.x % mapW) + mapW) % mapW;
      const wy = ((sc.y % mapH) + mapH) % mapH;
      const fh = tFhGrid[wy][wx];
      const ch = tChGrid ? tChGrid[wy][wx] : 99;
      const cth = tCthGrid ? tCthGrid[wy][wx] : 99;
      bufProps.push({
        kind: sc.kind,
        wx: px,
        wy: py,
        rx,
        ry,
        tx,
        ty,
        floorZ: fh,
        ceilZ: ch,
        underCeil: ch < 50 && cth >= 50,
        vEyeZ: slot.vEyeZ,
        vLanX: slot.vCamX,
        vLanY: slot.vCamY,
        lights: tLights,
        portalSlot: slot,
      });
    }

    if (
      stalker &&
      stalker.active &&
      stalker.phase !== 'DORMANT' &&
      (slot.targetLayerId === activeBaseLayerId || slot.targetLayerId === '__base')
    ) {
      const px = stalker.x;
      const py = stalker.y;
      if (signedDistToPlane(px, py, slot.exitPlane) <= 0.15) {
        const rx = px - slot.vCamX;
        const ry = py - slot.vCamY;
        const ty = sInvDet * (-slot.vPlaneY * rx + slot.vPlaneX * ry);
        if (ty > 0.18 && ty <= 44) {
          const tx = sInvDet * (slot.vDirY * rx - slot.vDirX * ry);
          if (Math.abs(tx) <= ty * 1.15 + 1.5) {
            const sgx = ((Math.floor(px) % mapW) + mapW) % mapW;
            const sgy = ((Math.floor(py) % mapH) + mapH) % mapH;
            const fh = tFhGrid[sgy][sgx];
            const ch = tChGrid ? tChGrid[sgy][sgx] : 99;
            const cth = tCthGrid ? tCthGrid[sgy][sgx] : 99;
            bufProps.push({
              kind: 'STALKER',
              wx: px,
              wy: py,
              rx,
              ry,
              tx,
              ty,
              floorZ: fh < -5.5 ? 0 : fh,
              ceilZ: ch,
              underCeil: ch < 50 && cth >= 50,
              vEyeZ: slot.vEyeZ,
              vLanX: slot.vCamX,
              vLanY: slot.vCamY,
              lights: tLights,
              portalSlot: slot,
            });
          }
        }
      }
    }
  }

  bufProps.sort((a, b) => b.ty - a.ty);

  const acuityFogLut = state.acuityFogLut;
  const acuityFlatLut = state.acuityFlatLut;

  for (let bIdx = 0; bIdx < bufProps.length; bIdx++) {
    const bp = bufProps[bIdx];
    const dist = bp.ty;
    const projScale = BUF_H / dist;
    const screenXF = BUF_W * 0.5 * (1 + bp.tx / dist);
    const aIdx = dist <= 0 ? 0 : dist >= 47.9375 ? 767 : (dist * 16) | 0;
    const horizFog = acuityFogLut[aIdx];
    const flatMix = acuityFlatLut[aIdx];

    const lanDx = bp.wx - bp.vLanX;
    const lanDy = bp.wy - bp.vLanY;
    const lanAtt = lanStrength / (1 + (lanDx * lanDx + lanDy * lanDy) * 0.17);
    const ceilDim = bp.underCeil ? 0.68 : 1.0;
    let lr = baseAmbient * ceilDim + lanAtt * lanR;
    let lg = baseAmbient * ceilDim + lanAtt * lanG;
    let lb = baseAmbient * ceilDim + lanAtt * lanB;
    const bpLights = bp.lights;
    const bpNumLights = bpLights.length;
    if (bpNumLights > 0 && horizFog < 0.92) {
      for (let l = 0; l < bpNumLights; l++) {
        const lt = bpLights[l];
        const ldx = bp.wx - lt.x;
        const ldy = bp.wy - lt.y;
        const d2 = ldx * ldx + ldy * ldy;
        if (d2 * lt.invRadiusSq < 1) {
          const att = (1 - d2 * lt.invRadiusSq) * lt.intensity;
          lr += lt.r * att;
          lg += lt.g * att;
          lb += lt.b * att;
        }
      }
    }

    if (bp.kind === 'MEGA_CHAIN') {
      const linkW = 0.56;
      const baseW = 1.05;
      const maxHalfPx = (bp.floorZ < -5.5 ? linkW : baseW) * 0.5 * projScale;
      const visMinCol = bp.portalSlot ? bp.portalSlot.minCol : 0;
      const visMaxCol = bp.portalSlot ? bp.portalSlot.maxCol : BUF_W - 1;
      if (screenXF + maxHalfPx < visMinCol || screenXF - maxHalfPx > visMaxCol) continue;

      const linkH = linkW * (megaSprites.chainLinkRaw.h / megaSprites.chainLinkRaw.w);
      const maxTopZ = bp.ceilZ < 50 ? bp.ceilZ : bp.floorZ < -5.5 ? 26.0 : bp.floorZ + 26.0;
      if (bp.floorZ < -5.5) {
        for (let z0 = -14.0; z0 < maxTopZ; z0 += linkH) {
          const y1F = halfHBuf + (bp.vEyeZ - z0) * projScale;
          if (y1F < 0) break;
          if (y1F - linkH * projScale >= BUF_H) continue;
          drawWorldPropSprite(
            fc,
            megaSprites.chainLinkRaw,
            screenXF,
            z0,
            linkW,
            linkH,
            projScale,
            dist,
            lr,
            lg,
            lb,
            horizFog,
            flatMix,
            false,
            bp.vEyeZ,
            bp.portalSlot
          );
        }
      } else {
        const baseH = baseW * (megaSprites.chainBaseRaw.h / megaSprites.chainBaseRaw.w);
        drawWorldPropSprite(
          fc,
          megaSprites.chainBaseRaw,
          screenXF,
          bp.floorZ,
          baseW,
          baseH,
          projScale,
          dist,
          lr,
          lg,
          lb,
          horizFog,
          flatMix,
          true,
          bp.vEyeZ,
          bp.portalSlot
        );
        for (let z0 = bp.floorZ + baseH * 0.82; z0 < maxTopZ; z0 += linkH) {
          const y1F = halfHBuf + (bp.vEyeZ - z0) * projScale;
          if (y1F < 0) break;
          if (y1F - linkH * projScale >= BUF_H) continue;
          drawWorldPropSprite(
            fc,
            megaSprites.chainLinkRaw,
            screenXF,
            z0,
            linkW,
            linkH,
            projScale,
            dist,
            lr,
            lg,
            lb,
            horizFog,
            flatMix,
            false,
            bp.vEyeZ,
            bp.portalSlot
          );
        }
      }
    } else if (bp.kind === 'CONDUIT_STACK') {
      const colW = 0.88;
      const halfPxW = colW * 0.5 * projScale;
      const visMinCol = bp.portalSlot ? bp.portalSlot.minCol : 0;
      const visMaxCol = bp.portalSlot ? bp.portalSlot.maxCol : BUF_W - 1;
      if (screenXF + halfPxW < visMinCol || screenXF - halfPxW > visMaxCol) continue;

      const baseH = colW * (megaSprites.conduitBaseRaw.h / megaSprites.conduitBaseRaw.w);
      const segH = colW * (megaSprites.conduitSegRaw.h / megaSprites.conduitSegRaw.w);
      const maxTopZ = bp.ceilZ < 50 ? bp.ceilZ : bp.floorZ + 9.0;
      drawWorldPropSprite(
        fc,
        megaSprites.conduitBaseRaw,
        screenXF,
        bp.floorZ,
        colW,
        baseH,
        projScale,
        dist,
        lr,
        lg,
        lb,
        horizFog,
        flatMix,
        true,
        bp.vEyeZ,
        bp.portalSlot
      );
      for (let z0 = bp.floorZ + baseH; z0 < maxTopZ; z0 += segH) {
        const y1F = halfHBuf + (bp.vEyeZ - z0) * projScale;
        if (y1F < 0) break;
        if (y1F - segH * projScale >= BUF_H) continue;
        drawWorldPropSprite(
          fc,
          megaSprites.conduitSegRaw,
          screenXF,
          z0,
          colW,
          segH,
          projScale,
          dist,
          lr,
          lg,
          lb,
          horizFog,
          flatMix,
          false,
          bp.vEyeZ,
          bp.portalSlot
        );
      }
    } else if (bp.kind === 'SIGNAL_PYLON') {
      const lit = Math.sin(t * 2.1 + bp.wx * 1.3 + bp.wy * 0.7) > -0.15;
      const pySpr = lit ? megaSprites.pylonOnRaw : megaSprites.pylonOffRaw;
      drawWorldPropSprite(
        fc,
        pySpr,
        screenXF,
        bp.floorZ,
        0.96,
        2.55,
        projScale,
        dist,
        lr,
        lg,
        lb,
        horizFog,
        flatMix,
        true,
        bp.vEyeZ,
        bp.portalSlot
      );
    } else if (bp.kind === 'MEGA_ENEMY' && bp.megaEnemy) {
      const en = bp.megaEnemy;
      const isConstruct = en.kind === 'CONSTRUCT';
      const spr =
        en.state === 'DEAD'
          ? isConstruct
            ? megaSprites.constructDeadRaw
            : megaSprites.specimenDeadRaw
          : en.state === 'TELEGRAPH' || en.state === 'ALERT'
            ? isConstruct
              ? megaSprites.constructAlertRaw
              : megaSprites.specimenAlertRaw
            : isConstruct
              ? megaSprites.constructIdleRaw
              : megaSprites.specimenIdleRaw;
      const hoverZ =
        en.state === 'DEAD'
          ? 0
          : isConstruct
            ? 0.55 + Math.sin(en.animPhase * 2.4) * 0.14
            : Math.abs(Math.sin(en.animPhase * 3.1)) * 0.04;
      const flashBoost = en.hurtFlash > 0 ? 1 + en.hurtFlash * 1.8 : 1;
      drawWorldPropSprite(
        fc,
        spr,
        screenXF,
        bp.floorZ + hoverZ,
        isConstruct ? 1.05 : 1.12,
        isConstruct ? 1.65 : 2.25,
        projScale,
        dist,
        lr * flashBoost,
        lg * (en.hurtFlash > 0 ? 0.55 : 1),
        lb * (en.hurtFlash > 0 ? 0.55 : 1),
        horizFog,
        flatMix,
        en.state !== 'DEAD',
        bp.vEyeZ,
        bp.portalSlot
      );
    } else if (bp.kind === 'MEGA_PROJ' && bp.megaProj) {
      const pr = bp.megaProj;
      const spr = pr.owner === 'PLAYER' ? megaSprites.arcBoltRaw : megaSprites.enemyPulseRaw;
      drawWorldPropSprite(
        fc,
        spr,
        screenXF,
        bp.floorZ + 1.15,
        0.42,
        0.42,
        projScale,
        dist,
        1.6,
        1.6,
        1.6,
        horizFog,
        0,
        false,
        bp.vEyeZ,
        bp.portalSlot
      );
    } else if (bp.kind === 'STALKER' && stalker) {
      const sSin = Math.sin(stalker.stridePhase ?? 0);
      const frameIdx = sSin > 0.35 ? 1 : sSin < -0.35 ? 2 : 0;
      const bobZ = Math.abs(Math.cos(stalker.stridePhase ?? 0)) * 0.055;
      const isChase = stalker.alertMode === 'CHASE' || stalker.phase === 'CHASE';
      const isLens = stalker.alertMode === 'LENS' || stalker.phase === 'FROZEN';
      const stSpr = isChase
        ? megaSprites.stalkerChaseRaw[frameIdx]
        : isLens
          ? megaSprites.stalkerLensRaw[frameIdx]
          : megaSprites.stalkerIdleRaw[frameIdx];
      drawWorldPropSprite(
        fc,
        stSpr,
        screenXF,
        bp.floorZ + bobZ,
        1.26,
        2.85,
        projScale,
        dist,
        lr,
        lg,
        lb,
        horizFog,
        flatMix,
        true,
        bp.vEyeZ,
        bp.portalSlot
      );
    }
  }
}

function drawWorldPropSprite(
  fc: FramePassContext,
  spr: MegaRawSprite,
  screenXF: number,
  zBot: number,
  worldW: number,
  worldH: number,
  projScale: number,
  dist: number,
  lrIn: number,
  lgIn: number,
  lbIn: number,
  horizFog: number,
  flatMix: number,
  contactAO: boolean,
  propEyeZ: number,
  portalSlot: PortalViewSlot | null
): void {
  const { state, halfHBuf, BUF_W, BUF_H, fogR, fogG, fogB, u32 } = fc;
  const { colDirectMaxDist, colDirectPortalTop, colDirectPortalBot, depthBuf } = state;

  const spanW = worldW * projScale;
  const spanH = worldH * projScale;
  const x0F = screenXF - spanW * 0.5;
  const x1F = screenXF + spanW * 0.5;
  const y1F = halfHBuf + (propEyeZ - zBot) * projScale;
  const y0F = y1F - spanH;

  const x0 = Math.max(portalSlot ? portalSlot.minCol : 0, Math.ceil(x0F - 0.5));
  const x1 = Math.min(portalSlot ? portalSlot.maxCol : BUF_W - 1, Math.floor(x1F - 0.5));
  const y0 = Math.max(0, Math.ceil(y0F - 0.5));
  const y1 = Math.min(BUF_H - 1, Math.floor(y1F - 0.5));
  if (x0 > x1 || y0 > y1) return;

  const sw = spr.w;
  const sh = spr.h;
  const invSpanW = 1 / Math.max(1e-4, spanW);
  const invSpanH = 1 / Math.max(1e-4, spanH);
  const sprR = spr.r;
  const sprG = spr.g;
  const sprB = spr.b;
  const sprA = spr.a;
  const sprEm = spr.em;

  if (portalSlot) {
    const colEnterDist = portalSlot.colEnterDist;
    const colClipTop = portalSlot.colClipTop;
    const colClipBot = portalSlot.colClipBot;
    for (let y = y0; y <= y1; y++) {
      const vNorm = ((y + 0.5) - y0F) * invSpanH;
      const sy = Math.min(sh - 1, Math.max(0, (vNorm * sh) | 0));
      const worldZ = zBot + (1 - vNorm) * worldH;
      const pitShade = worldZ < -1.5 ? Math.max(0.28, 1 + (worldZ + 1.5) * 0.16) : 1.0;
      const aoFoot = contactAO && vNorm > 0.86 ? 0.72 + ((1 - vNorm) / 0.14) * 0.28 : 1.0;
      const vertFog =
        worldZ > 3.6
          ? Math.min(0.84, (worldZ - 3.6) / 8.2)
          : worldZ < -2.0
            ? Math.min(0.92, (-2.0 - worldZ) / 6.5)
            : 0;
      const rawFog = 1 - (1 - horizFog) * (1 - vertFog);
      const rowOff = y * BUF_W;
      const sprRowOff = sy * sw;
      const bayerRow = (y & 3) * 4;

      for (let x = x0; x <= x1; x++) {
        if (dist < colEnterDist[x] - 0.06 || y < colClipTop[x] || y > colClipBot[x]) {
          continue;
        }
        const pixIdx = rowOff + x;
        if (dist >= depthBuf[pixIdx]) continue;

        const uNorm = ((x + 0.5) - x0F) * invSpanW;
        const sx = Math.min(sw - 1, Math.max(0, (uNorm * sw) | 0));
        const sidx = sprRowOff + sx;
        if (sprA[sidx] < 128) continue;

        const em = sprEm[sidx] * (1 / 255);
        let tr = sprR[sidx];
        let tg = sprG[sidx];
        let tb = sprB[sidx];
        if (flatMix > 0 && em < 0.25) {
          tr += (72 - tr) * flatMix;
          tg += (78 - tg) * flatMix;
          tb += (86 - tb) * flatMix;
        }
        const edgeCyl = em > 0.35 ? 1.0 : 0.86 + (1 - Math.abs(uNorm * 2 - 1)) * 0.18;
        const shadeMod = pitShade * aoFoot * edgeCyl;
        const wr = tr * (lrIn * shadeMod + em * 1.15);
        const wg = tg * (lgIn * shadeMod + em * 1.15);
        const wb = tb * (lbIn * shadeMod + em * 1.15);
        const effFog = em > 0.5 ? rawFog * 0.28 : rawFog;
        const dither = BAYER_4X4[bayerRow + (x & 3)] * 0.65;

        depthBuf[pixIdx] = dist;
        u32[pixIdx] = packRgba(
          wr + (fogR - wr) * effFog + dither,
          wg + (fogG - wg) * effFog + dither,
          wb + (fogB - wb) * effFog + dither
        );
      }
    }
  } else {
    for (let y = y0; y <= y1; y++) {
      const vNorm = ((y + 0.5) - y0F) * invSpanH;
      const sy = Math.min(sh - 1, Math.max(0, (vNorm * sh) | 0));
      const worldZ = zBot + (1 - vNorm) * worldH;
      const pitShade = worldZ < -1.5 ? Math.max(0.28, 1 + (worldZ + 1.5) * 0.16) : 1.0;
      const aoFoot = contactAO && vNorm > 0.86 ? 0.72 + ((1 - vNorm) / 0.14) * 0.28 : 1.0;
      const vertFog =
        worldZ > 3.6
          ? Math.min(0.84, (worldZ - 3.6) / 8.2)
          : worldZ < -2.0
            ? Math.min(0.92, (-2.0 - worldZ) / 6.5)
            : 0;
      const rawFog = 1 - (1 - horizFog) * (1 - vertFog);
      const rowOff = y * BUF_W;
      const sprRowOff = sy * sw;
      const bayerRow = (y & 3) * 4;

      for (let x = x0; x <= x1; x++) {
        if (
          colDirectMaxDist[x] < dist &&
          y >= colDirectPortalTop[x] &&
          y <= colDirectPortalBot[x]
        ) {
          continue;
        }
        const pixIdx = rowOff + x;
        if (dist >= depthBuf[pixIdx]) continue;

        const uNorm = ((x + 0.5) - x0F) * invSpanW;
        const sx = Math.min(sw - 1, Math.max(0, (uNorm * sw) | 0));
        const sidx = sprRowOff + sx;
        if (sprA[sidx] < 128) continue;

        const em = sprEm[sidx] * (1 / 255);
        let tr = sprR[sidx];
        let tg = sprG[sidx];
        let tb = sprB[sidx];
        if (flatMix > 0 && em < 0.25) {
          tr += (72 - tr) * flatMix;
          tg += (78 - tg) * flatMix;
          tb += (86 - tb) * flatMix;
        }
        const edgeCyl = em > 0.35 ? 1.0 : 0.86 + (1 - Math.abs(uNorm * 2 - 1)) * 0.18;
        const shadeMod = pitShade * aoFoot * edgeCyl;
        const wr = tr * (lrIn * shadeMod + em * 1.15);
        const wg = tg * (lgIn * shadeMod + em * 1.15);
        const wb = tb * (lbIn * shadeMod + em * 1.15);
        const effFog = em > 0.5 ? rawFog * 0.28 : rawFog;
        const dither = BAYER_4X4[bayerRow + (x & 3)] * 0.65;

        depthBuf[pixIdx] = dist;
        u32[pixIdx] = packRgba(
          wr + (fogR - wr) * effFog + dither,
          wg + (fogG - wg) * effFog + dither,
          wb + (fogB - wb) * effFog + dither
        );
      }
    }
  }
}

function renderFlatWallDda(fc: FramePassContext): void {
  const {
    state,
    grid,
    theme,
    texSet,
    u32,
    zBuffer,
    BUF_W,
    BUF_H,
    invBufW,
    halfHBuf,
    mapW,
    mapH,
    camX,
    camY,
    dirX,
    dirY,
    planeX,
    planeY,
    eyeZ,
    t,
    lanX,
    lanY,
    lanR,
    lanG,
    lanB,
    lanStrength,
    baseAmbient,
    fogR,
    fogG,
    fogB,
    fogDensity,
    activeLights,
    numLights,
    maxHits,
    maxDdaSteps,
    baseCompiledPortals,
  } = fc;
  const { colDirectMaxDist, colDirectPortalTop, colDirectPortalBot, flatHitPool } = state;
  const isFlesh = theme.biome === 'FLESH';
  const fallbackHit: FlatDdaHit = {
    perpDist: theme.megastructure ? 48 : 16,
    side: 0,
    mapX: 0,
    mapY: 0,
    hitCamX: camX,
    hitCamY: camY,
    hitRayDirX: dirX,
    hitRayDirY: dirY,
  };

  // Per-frame cache of the light list selected around a portal's virtual camera
  let pRefX = NaN;
  let pRefY = NaN;
  let pLights: DynamicLight[] = activeLights;

  for (let i = 0; i < BUF_W; i++) {
    const cameraX = (2 * i) * invBufW - 1;
    let curCamX = camX;
    let curCamY = camY;
    let curRayDirX = dirX + planeX * cameraX;
    let curRayDirY = dirY + planeY * cameraX;

    let vCamX = camX;
    let vCamY = camY;
    let vDirX = dirX;
    let vDirY = dirY;
    let vPlaneX = planeX;
    let vPlaneY = planeY;
    let vEyeZ = eyeZ;
    let viewKey = '';

    let mapX = Math.floor(curCamX);
    let mapY = Math.floor(curCamY);
    let portalBounces = 0;

    let deltaDistX = Math.abs(curRayDirX) < 1e-6 ? 1e6 : Math.abs(1 / curRayDirX);
    let deltaDistY = Math.abs(curRayDirY) < 1e-6 ? 1e6 : Math.abs(1 / curRayDirY);

    let stepX = 0;
    let sideDistX = 0;
    if (curRayDirX < 0) {
      stepX = -1;
      sideDistX = (curCamX - mapX) * deltaDistX;
    } else {
      stepX = 1;
      sideDistX = (mapX + 1.0 - curCamX) * deltaDistX;
    }

    let stepY = 0;
    let sideDistY = 0;
    if (curRayDirY < 0) {
      stepY = -1;
      sideDistY = (curCamY - mapY) * deltaDistY;
    } else {
      stepY = 1;
      sideDistY = (mapY + 1.0 - curCamY) * deltaDistY;
    }

    let hitCount = 0;
    let guard = 0;

    while (hitCount < maxHits && guard < maxDdaSteps) {
      guard++;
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
      if (baseCompiledPortals.length > 0 && portalBounces < 4) {
        const checkAxis = side === 0 ? 'X' : 'Y';
        const checkDir = side === 0 ? stepX : stepY;
        const planeCoord = side === 0 ? (stepX > 0 ? mapX : mapX + 1) : (stepY > 0 ? mapY : mapY + 1);
        const hitX = curCamX + curRayDirX * nextDist;
        const hitY = curCamY + curRayDirY * nextDist;
        const hitSpan = side === 0 ? hitY : hitX;
        for (let pi = 0; pi < baseCompiledPortals.length; pi++) {
          const vp = baseCompiledPortals[pi];
          const pl = vp.src;
          if (
            pl.axis === checkAxis &&
            pl.dir === checkDir &&
            planeCoord === pl.coord &&
            hitSpan >= pl.minSpan - 1e-4 &&
            hitSpan <= pl.maxSpan + 1e-4
          ) {
            if (portalBounces === 0 && nextDist < colDirectMaxDist[i]) {
              colDirectMaxDist[i] = nextDist;
              colDirectPortalTop[i] = 0;
              colDirectPortalBot[i] = BUF_H - 1;
            }
            const tr = vp.tr;
            const nCamX = applyPortalX(tr, curCamX, curCamY);
            const nCamY = applyPortalY(tr, curCamX, curCamY);
            const nRayDirX = rotateVecX(curRayDirX, curRayDirY, tr.rotSteps);
            const nRayDirY = rotateVecY(curRayDirX, curRayDirY, tr.rotSteps);
            const dstHitX = applyPortalX(tr, hitX, hitY);
            const dstHitY = applyPortalY(tr, hitX, hitY);

            curCamX = nCamX;
            curCamY = nCamY;
            curRayDirX = nRayDirX;
            curRayDirY = nRayDirY;

            mapX = Math.floor(dstHitX + curRayDirX * 1e-5);
            mapY = Math.floor(dstHitY + curRayDirY * 1e-5);
            deltaDistX = Math.abs(curRayDirX) < 1e-6 ? 1e6 : Math.abs(1 / curRayDirX);
            deltaDistY = Math.abs(curRayDirY) < 1e-6 ? 1e6 : Math.abs(1 / curRayDirY);
            if (curRayDirX < 0) {
              stepX = -1;
              sideDistX = (curCamX - mapX) * deltaDistX;
            } else {
              stepX = 1;
              sideDistX = (mapX + 1.0 - curCamX) * deltaDistX;
            }
            if (curRayDirY < 0) {
              stepY = -1;
              sideDistY = (curCamY - mapY) * deltaDistY;
            } else {
              stepY = 1;
              sideDistY = (mapY + 1.0 - curCamY) * deltaDistY;
            }
            if (sideDistX < nextDist + 1e-5) sideDistX = nextDist + 1e-5;
            if (sideDistY < nextDist + 1e-5) sideDistY = nextDist + 1e-5;
            side = vp.dst.axis === 'X' ? 0 : 1;

            const nvCamX = applyPortalX(tr, vCamX, vCamY);
            const nvCamY = applyPortalY(tr, vCamX, vCamY);
            const nvDirX = rotateVecX(vDirX, vDirY, tr.rotSteps);
            const nvDirY = rotateVecY(vDirX, vDirY, tr.rotSteps);
            const nvPlaneX = rotateVecX(vPlaneX, vPlaneY, tr.rotSteps);
            const nvPlaneY = rotateVecY(vPlaneX, vPlaneY, tr.rotSteps);
            vCamX = nvCamX;
            vCamY = nvCamY;
            vDirX = nvDirX;
            vDirY = nvDirY;
            vPlaneX = nvPlaneX;
            vPlaneY = nvPlaneY;
            vEyeZ += tr.offsetZ;
            viewKey = viewKey ? `${viewKey}>${vp.swap.id}` : vp.swap.id;
            registerPortalViewColumn(
              state,
              BUF_W,
              BUF_H,
              viewKey,
              vp.targetLayerId,
              vCamX,
              vCamY,
              vDirX,
              vDirY,
              vPlaneX,
              vPlaneY,
              vEyeZ,
              vp.dst,
              i,
              nextDist,
              0,
              BUF_H - 1
            );
            portalBounces++;
            break;
          }
        }
      }
      if (theme.wrapAround) {
        const wx = ((mapX % mapW) + mapW) % mapW;
        const wy = ((mapY % mapH) + mapH) % mapH;
        if (isSolidDungeonTile(grid[wy][wx])) {
          const slotHit = flatHitPool[hitCount++];
          slotHit.perpDist = Math.max(0.12, nextDist);
          slotHit.side = side;
          slotHit.mapX = wx;
          slotHit.mapY = wy;
          slotHit.hitCamX = curCamX;
          slotHit.hitCamY = curCamY;
          slotHit.hitRayDirX = curRayDirX;
          slotHit.hitRayDirY = curRayDirY;
        }
      } else {
        if (mapY < 0 || mapY >= mapH || mapX < 0 || mapX >= mapW) {
          const slotHit = flatHitPool[hitCount++];
          slotHit.perpDist = Math.max(0.12, nextDist);
          slotHit.side = side;
          slotHit.mapX = mapX;
          slotHit.mapY = mapY;
          slotHit.hitCamX = curCamX;
          slotHit.hitCamY = curCamY;
          slotHit.hitRayDirX = curRayDirX;
          slotHit.hitRayDirY = curRayDirY;
          break;
        }
        if (isSolidDungeonTile(grid[mapY][mapX])) {
          const slotHit = flatHitPool[hitCount++];
          slotHit.perpDist = Math.max(0.12, nextDist);
          slotHit.side = side;
          slotHit.mapX = mapX;
          slotHit.mapY = mapY;
          slotHit.hitCamX = curCamX;
          slotHit.hitCamY = curCamY;
          slotHit.hitRayDirX = curRayDirX;
          slotHit.hitRayDirY = curRayDirY;
        }
      }
    }

    let primaryHit: FlatDdaHit;
    if (hitCount > 0) {
      primaryHit = flatHitPool[0];
    } else {
      fallbackHit.perpDist = theme.megastructure ? 48 : 16;
      fallbackHit.side = 0;
      fallbackHit.mapX = mapX;
      fallbackHit.mapY = mapY;
      fallbackHit.hitCamX = curCamX;
      fallbackHit.hitCamY = curCamY;
      fallbackHit.hitRayDirX = curRayDirX;
      fallbackHit.hitRayDirY = curRayDirY;
      primaryHit = fallbackHit;
    }
    zBuffer[i] = primaryHit.perpDist;

    for (let hIdx = hitCount - 1; hIdx >= 0; hIdx--) {
      const hit = flatHitPool[hIdx];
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
        const closerFullH = BUF_H / flatHitPool[hIdx - 1].perpDist;
        const closerTopF = halfHBuf + closerFullH * (0.5 - theme.wallHeightScale);
        drawEnd = Math.min(drawEnd, Math.ceil(closerTopF));
      }

      let wallX =
        side === 0
          ? hit.hitCamY + perpWallDist * hit.hitRayDirY
          : hit.hitCamX + perpWallDist * hit.hitRayDirX;
      wallX -= Math.floor(wallX);

      // Hit world coordinate for dynamic point light evaluation
      const worldHitX = hit.hitCamX + hit.hitRayDirX * perpWallDist;
      const worldHitY = hit.hitCamY + hit.hitRayDirY * perpWallDist;

      // Select wall texture variant deterministically per tile
      const texHitX = hitX;
      const tileCode = (texHitX * 3 + hitY * 5) & 7;
      const varHash = (((texHitX * 73856093) ^ (hitY * 19349663)) >>> 8) & 7;
      const hitCell = grid[hitY]?.[hitX] ?? 1;
      let wallTex = texSet.wallA;
      let isWatcherWall = false;
      let isCryptOssuary = false;
      if (!theme.megastructure && (hitCell === 9 || hitCell === 4)) {
        wallTex = getSecretBulkheadTexture();
      } else if (theme.megastructure) {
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

      // Hits seen through a portal live in the destination frame, so they need that frame's lantern and lights.
      // Without this the lantern sits ~16 units away and wall light cuts off at the portal plane.
      const viaPortal = hit.hitCamX !== camX || hit.hitCamY !== camY;
      let hitLights = activeLights;
      let hitNumLights = numLights;
      if (viaPortal) {
        if (hit.hitCamX !== pRefX || hit.hitCamY !== pRefY) {
          pRefX = hit.hitCamX;
          pRefY = hit.hitCamY;
          pLights = getLayerLightsForFrameModule(fc, fc.activeBaseKey, pRefX, pRefY);
        }
        hitLights = pLights;
        hitNumLights = pLights.length;
      }
      const lanDx = worldHitX - (viaPortal ? hit.hitCamX : lanX);
      const lanDy = worldHitY - (viaPortal ? hit.hitCamY : lanY);
      const lanD2 = lanDx * lanDx + lanDy * lanDy;
      const lanAtt = lanStrength / (1 + lanD2 * 0.17);

      let lr = (baseAmbient + lanAtt * lanR) * sideShade * cornerAo * layerDim;
      let lg = (baseAmbient + lanAtt * lanG) * sideShade * cornerAo * layerDim;
      let lb = (baseAmbient + lanAtt * lanB) * sideShade * cornerAo * layerDim;

      for (let l = 0; l < hitNumLights; l++) {
        const lt = hitLights[l];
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

      // Compress over-bright light (lantern plus stacked sconces) so near walls keep detail instead of clipping flat
      const lMax = lr > lg ? (lr > lb ? lr : lb) : (lg > lb ? lg : lb);
      if (lMax > 0.9) {
        const k = (0.9 + 0.35 * (1 - 1 / (1 + (lMax - 0.9) * 2.2))) / lMax;
        lr *= k;
        lg *= k;
        lb *= k;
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
        const wCamX = hit.hitCamX;
        const wCamY = hit.hitCamY;
        if (side === 0) {
          if (hit.hitRayDirX > 0) {
            faceCx = hitX;
            alongWall = wCamY - faceCy;
            outFromWall = faceCx - wCamX;
          } else {
            faceCx = hitX + 1;
            alongWall = wCamY - faceCy;
            outFromWall = wCamX - faceCx;
          }
        } else if (hit.hitRayDirY > 0) {
          faceCy = hitY;
          alongWall = wCamX - faceCx;
          outFromWall = faceCy - wCamY;
        } else {
          faceCy = hitY + 1;
          alongWall = wCamX - faceCx;
          outFromWall = wCamY - faceCy;
        }
        const gazeRatio = alongWall / Math.hypot(alongWall, Math.max(0.05, outFromWall));
        eyePupilU = 0.5 + gazeRatio * 0.068;
      }

      const baseTexX = wallTexU(wallX, side, hit.hitRayDirX, hit.hitRayDirY);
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
}

function renderWorldBillboards(fc: FramePassContext): void {
  const {
    ctx,
    state,
    layout,
    theme,
    entities,
    usedShrineIds,
    solidScenery,
    spriteCache,
    stalker,
    liteMode,
    t,
    dt,
    angleDelta,
    BUF_W,
    BUF_H,
    mapW,
    mapH,
    camX,
    camY,
    dirX,
    dirY,
    planeX,
    planeY,
    eyeZ,
    zBuffer,
    floorHGrid,
    W,
    H,
    halfH,
    fogDensity,
    lanStrength,
    baseAmbient,
    lanR,
    lanG,
    lanB,
    numLights,
    activeLights,
    fogR,
    fogG,
    fogB,
  } = fc;

  // ==========================================================================
  // PASS 2 & 3: CRISP UPSCALE + SPLIT-SPAN Z-BUFFERED ARCHITECTURAL BILLBOARDS
  // ==========================================================================
  const stripW = W / BUF_W;

  ctx.save();
  ctx.fillStyle = theme.voidColor;
  ctx.fillRect(0, 0, W, H);

  // Apply subtle camera turn/strafe roll with overscan so frame edges stay full
  ctx.translate(W * 0.5, H * 0.5);
  if (Math.abs(state.roll) >= 1e-4) {
    ctx.rotate(state.roll);
  }
  ctx.scale(1.055, 1.055);
  ctx.translate(-W * 0.5, -H * 0.5);

  ctx.imageSmoothingEnabled = false;
  if (fpsPerfProbe.enabled) {
    const d0 = performance.now();
    ctx.drawImage(state.offCanvas, 0, 0, BUF_W, BUF_H, 0, 0, W, H);
    fpsPerfProbe.drawMs = performance.now() - d0;
  } else {
    ctx.drawImage(state.offCanvas, 0, 0, BUF_W, BUF_H, 0, 0, W, H);
  }

  // Gather & depth-sort all world billboards (direct + portal-projected)
  interface RenderBillboard {
    x: number;
    y: number;
    distSq: number;
    kind: 'SHRINE' | 'SCENERY' | 'EXIT' | 'ENTITY' | 'STALKER';
    entity?: FpsEntity;
    shrine?: DungeonShrine;
    sceneryKind?: string;
    isSolidScenery?: boolean;
    vCamX: number;
    vCamY: number;
    vDirX: number;
    vDirY: number;
    vPlaneX: number;
    vPlaneY: number;
    vEyeZ: number;
    portalSlot?: PortalViewSlot | null;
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
      vCamX: camX,
      vCamY: camY,
      vDirX: dirX,
      vDirY: dirY,
      vPlaneX: planeX,
      vPlaneY: planeY,
      vEyeZ: eyeZ,
      portalSlot: null,
    });
  }
  const useBufMegaSprites = Boolean(theme.megastructure && floorHGrid);
  for (const sc of layout.scenery || []) {
    if (
      useBufMegaSprites &&
      (sc.kind === 'MEGA_CHAIN' || sc.kind === 'CONDUIT_STACK' || sc.kind === 'SIGNAL_PYLON')
    ) {
      continue;
    }
    const bx = sc.x + 0.5;
    const by = sc.y + 0.5;
    const rx = wrapRel(bx - camX, mapW, theme.wrapAround);
    const ry = wrapRel(by - camY, mapH, theme.wrapAround);
    billboards.push({
      x: camX + rx,
      y: camY + ry,
      distSq: rx * rx + ry * ry,
      kind: 'SCENERY',
      sceneryKind: sc.kind,
      isSolidScenery: solidScenery.has(`${sc.x},${sc.y}`),
      vCamX: camX,
      vCamY: camY,
      vDirX: dirX,
      vDirY: dirY,
      vPlaneX: planeX,
      vPlaneY: planeY,
      vEyeZ: eyeZ,
      portalSlot: null,
    });
  }
  if (!theme.megastructure) {
    const bx = layout.exit.x + 0.5;
    const by = layout.exit.y + 0.5;
    const rx = wrapRel(bx - camX, mapW, theme.wrapAround);
    const ry = wrapRel(by - camY, mapH, theme.wrapAround);
    billboards.push({
      x: camX + rx,
      y: camY + ry,
      distSq: rx * rx + ry * ry,
      kind: 'EXIT',
      vCamX: camX,
      vCamY: camY,
      vDirX: dirX,
      vDirY: dirY,
      vPlaneX: planeX,
      vPlaneY: planeY,
      vEyeZ: eyeZ,
      portalSlot: null,
    });
  }
  for (const ent of entities) {
    const bx = ent.x + 0.5;
    const by = ent.y + 0.5;
    const rx = wrapRel(bx - camX, mapW, theme.wrapAround);
    const ry = wrapRel(by - camY, mapH, theme.wrapAround);
    billboards.push({
      x: camX + rx,
      y: camY + ry,
      distSq: rx * rx + ry * ry,
      kind: 'ENTITY',
      entity: ent,
      vCamX: camX,
      vCamY: camY,
      vDirX: dirX,
      vDirY: dirY,
      vPlaneX: planeX,
      vPlaneY: planeY,
      vEyeZ: eyeZ,
      portalSlot: null,
    });
  }
  if (theme.megastructure && !useBufMegaSprites && stalker && stalker.active && stalker.phase !== 'DORMANT') {
    const rx = wrapRel(stalker.x - camX, mapW, theme.wrapAround);
    const ry = wrapRel(stalker.y - camY, mapH, theme.wrapAround);
    billboards.push({
      x: camX + rx,
      y: camY + ry,
      distSq: rx * rx + ry * ry,
      kind: 'STALKER',
      vCamX: camX,
      vCamY: camY,
      vDirX: dirX,
      vDirY: dirY,
      vPlaneX: planeX,
      vPlaneY: planeY,
      vEyeZ: eyeZ,
      portalSlot: null,
    });
  }

  // Portal-projected billboards (for flat DDA modes like Zealot Grand Nave)
  if (!useBufMegaSprites) {
    for (let pvIdx = 0; pvIdx < state.portalViews.length; pvIdx++) {
      const slot = state.portalViews[pvIdx];
      if (!slot.active || slot.minCol > slot.maxCol) continue;
      const vcx = slot.vCamX;
      const vcy = slot.vCamY;

      for (const sh of layout.shrines || []) {
        const bx = sh.x + 0.5;
        const by = sh.y + 0.5;
        if (signedDistToPlane(bx, by, slot.exitPlane) > 0.15) continue;
        billboards.push({
          x: bx,
          y: by,
          distSq: (bx - vcx) ** 2 + (by - vcy) ** 2,
          kind: 'SHRINE',
          shrine: sh,
          vCamX: vcx,
          vCamY: vcy,
          vDirX: slot.vDirX,
          vDirY: slot.vDirY,
          vPlaneX: slot.vPlaneX,
          vPlaneY: slot.vPlaneY,
          vEyeZ: slot.vEyeZ,
          portalSlot: slot,
        });
      }
      for (const sc of layout.scenery || []) {
        const bx = sc.x + 0.5;
        const by = sc.y + 0.5;
        if (signedDistToPlane(bx, by, slot.exitPlane) > 0.15) continue;
        billboards.push({
          x: bx,
          y: by,
          distSq: (bx - vcx) ** 2 + (by - vcy) ** 2,
          kind: 'SCENERY',
          sceneryKind: sc.kind,
          isSolidScenery: solidScenery.has(`${sc.x},${sc.y}`),
          vCamX: vcx,
          vCamY: vcy,
          vDirX: slot.vDirX,
          vDirY: slot.vDirY,
          vPlaneX: slot.vPlaneX,
          vPlaneY: slot.vPlaneY,
          vEyeZ: slot.vEyeZ,
          portalSlot: slot,
        });
      }
      if (!theme.megastructure) {
        const bx = layout.exit.x + 0.5;
        const by = layout.exit.y + 0.5;
        if (signedDistToPlane(bx, by, slot.exitPlane) <= 0.15) {
          billboards.push({
            x: bx,
            y: by,
            distSq: (bx - vcx) ** 2 + (by - vcy) ** 2,
            kind: 'EXIT',
            vCamX: vcx,
            vCamY: vcy,
            vDirX: slot.vDirX,
            vDirY: slot.vDirY,
            vPlaneX: slot.vPlaneX,
            vPlaneY: slot.vPlaneY,
            vEyeZ: slot.vEyeZ,
            portalSlot: slot,
          });
        }
      }
      for (const ent of entities) {
        const bx = ent.x + 0.5;
        const by = ent.y + 0.5;
        if (signedDistToPlane(bx, by, slot.exitPlane) > 0.15) continue;
        billboards.push({
          x: bx,
          y: by,
          distSq: (bx - vcx) ** 2 + (by - vcy) ** 2,
          kind: 'ENTITY',
          entity: ent,
          vCamX: vcx,
          vCamY: vcy,
          vDirX: slot.vDirX,
          vDirY: slot.vDirY,
          vPlaneX: slot.vPlaneX,
          vPlaneY: slot.vPlaneY,
          vEyeZ: slot.vEyeZ,
          portalSlot: slot,
        });
      }
    }
  }

  billboards.sort((a, b) => b.distSq - a.distSq);

  for (const item of billboards) {
    const slot = item.portalSlot;
    const iInvDet = 1.0 / (item.vPlaneX * item.vDirY - item.vDirX * item.vPlaneY);
    const relX = item.x - item.vCamX;
    const relY = item.y - item.vCamY;
    const transformX = iInvDet * (item.vDirY * relX - item.vDirX * relY);
    const transformY = iInvDet * (-item.vPlaneY * relX + item.vPlaneX * relY);
    if (transformY <= 0.16 || transformY > 44) continue;

    const screenX = (W * 0.5) * (1 + transformX / transformY);
    const spriteSize = Math.abs(H / transformY);
    const halfWidthPx = item.kind === 'ENTITY' ? spriteSize * 0.62 : spriteSize * 0.54;
    if (screenX + halfWidthPx < 0 || screenX - halfWidthPx > W) continue;
    let startRay = Math.max(0, Math.floor((screenX - halfWidthPx) / stripW));
    let endRay = Math.min(BUF_W - 1, Math.ceil((screenX + halfWidthPx) / stripW));
    if (slot) {
      if (slot.minCol > startRay) startRay = slot.minCol;
      if (slot.maxCol < endRay) endRay = slot.maxCol;
    }
    if (startRay > endRay) continue;

    // Build exact contiguous visible spans (handles split occlusion around corners & portals)
    const spans: Array<[number, number]> = [];
    let spanStart = -1;
    const zTol = item.kind === 'EXIT' ? 0.18 : 0.08;
    const colDirectMax = state.colDirectMaxDist;
    for (let r = startRay; r <= endRay; r++) {
      const visible = slot
        ? slot.colEnterDist[r] < 900 &&
          transformY >= slot.colEnterDist[r] - 0.06 &&
          transformY < zBuffer[r] + zTol
        : transformY < zBuffer[r] + zTol && transformY <= colDirectMax[r] + 0.06;
      if (visible) {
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
    } else if (slot) {
      for (let s = 0; s < spans.length; s++) {
        const [r0, r1] = spans[s];
        for (let r = r0; r <= r1; r++) {
          const cy0 = (slot.colClipTop[r] / BUF_H) * H;
          const cy1 = ((slot.colClipBot[r] + 1) / BUF_H) * H;
          if (cy1 > cy0) ctx.rect(r * stripW, cy0, stripW + 0.5, cy1 - cy0);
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
    const floorY = halfH + (item.vEyeZ - clampedItemH) * spriteSize;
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
        const snap = (v: number) => Math.round(v);
        const fogT = Math.min(1, 1 - 1 / (1 + transformY * (theme.megaFogDensity ?? 0.105)));
        const baseTier = fogT < 0.25 ? 0 : fogT < 0.52 ? 1 : fogT < 0.76 ? 2 : 3;

        ctx.globalAlpha = 1;
        ctx.imageSmoothingEnabled = false;

        if (item.sceneryKind === 'MEGA_CHAIN') {
          const linkW = Math.max(4, spriteSize * 0.20);
          const linkH = Math.max(6, linkW * (24 / 14));
          const linkX = snap(screenX - linkW * 0.5);

          if (itemFloorH < -5.5) {
            const startY = snap(floorY);
            let stepUp = 0;
            for (let ly = startY - linkH; ly > -linkH; ly -= linkH) {
              if (ly <= H) {
                const tier = Math.min(3, baseTier + (stepUp > 4 ? 2 : stepUp > 2 ? 1 : 0));
                ctx.drawImage(bank.chainLink[tier], linkX, snap(ly), snap(linkW), snap(linkH));
              }
              stepUp++;
            }
            let stepDn = 0;
            for (let ly = startY; ly < H + linkH; ly += linkH) {
              if (ly + linkH >= 0) {
                const tier = Math.min(3, baseTier + (stepDn > 3 ? 2 : stepDn > 1 ? 1 : 0));
                ctx.drawImage(bank.chainLink[tier], linkX, snap(ly), snap(linkW), snap(linkH));
              }
              stepDn++;
            }
          } else {
            const baseW = Math.max(6, spriteSize * 0.44);
            const baseH = Math.max(4, baseW * 0.5);
            const baseX = snap(screenX - baseW * 0.5);
            const baseY = snap(floorY - baseH * 0.85);
            if (baseY < H && baseY + baseH > 0) {
              ctx.drawImage(bank.chainBase[baseTier], baseX, baseY, snap(baseW), snap(baseH));
            }

            let stepIdx = 0;
            for (let ly = baseY - linkH + 1; ly > -linkH; ly -= linkH) {
              if (ly <= H) {
                const elevBump = stepIdx > 4 ? 2 : stepIdx > 2 ? 1 : 0;
                const tier = Math.min(3, baseTier + elevBump);
                ctx.drawImage(bank.chainLink[tier], linkX, snap(ly), snap(linkW), snap(linkH));
              }
              stepIdx++;
            }
          }
        } else if (item.sceneryKind === 'CONDUIT_STACK') {
          const colW = Math.max(8, spriteSize * 0.50);
          const boxH = Math.max(6, colW * (24 / 28));
          const segH = Math.max(8, colW);
          const colX = snap(screenX - colW * 0.5);
          const boxY = snap(floorY - boxH);
          const maxTopY = Math.max(-segH, snap(floorY - spriteSize * 4.5));

          let segIdx = 0;
          for (let sy = boxY - segH; sy > maxTopY; sy -= segH) {
            if (sy <= H && sy + segH >= 0) {
              const tier = Math.min(3, baseTier + (segIdx > 3 ? 2 : segIdx > 1 ? 1 : 0));
              ctx.drawImage(bank.conduitSeg[tier], colX, snap(sy), snap(colW), snap(segH));
            }
            segIdx++;
          }
          if (boxY < H && boxY + boxH > 0) {
            ctx.drawImage(bank.conduitBase[baseTier], colX, boxY, snap(colW), snap(boxH));
          }
        } else {
          const lit = Math.sin(t * 2.1 + item.x * 1.3 + item.y * 0.7) > -0.15;
          const spr = lit ? bank.pylonOn[baseTier] : bank.pylonOff[baseTier];
          const pyH = Math.max(16, spriteSize * 2.45);
          const pyW = Math.max(6, pyH * (24 / 64));
          ctx.drawImage(spr, snap(screenX - pyW * 0.5), snap(floorY - pyH), snap(pyW), snap(pyH));
        }
      } else {
        // Regular & Post-Boss dungeon props: procedural pixel-art sprites lit by exact dungeon ambient, lantern, point lights & fog
        const props = getDungeonPropSprites();
        const snap = (v: number) => Math.round(v / stripW) * stripW;
        const propFogMix = Math.min(1, 1 - 1 / (1 + transformY * fogDensity));
        const propLanFalloff = lanStrength / (1 + transformY * transformY * 0.16);
        let pLr = baseAmbient + propLanFalloff * lanR + state.lightningAlpha * 0.45;
        let pLg = baseAmbient + propLanFalloff * lanG + state.lightningAlpha * 0.48;
        let pLb = baseAmbient + propLanFalloff * lanB + state.lightningAlpha * 0.55;
        for (let l = 0; l < numLights; l++) {
          const lt = activeLights[l];
          const ldx = item.x - lt.x;
          const ldy = item.y - lt.y;
          const d2 = ldx * ldx + ldy * ldy;
          if (d2 * lt.invRadiusSq < 1) {
            const att = (1 - d2 * lt.invRadiusSq) * lt.intensity;
            pLr += lt.r * att;
            pLg += lt.g * att;
            pLb += lt.b * att;
          }
        }

        ctx.globalAlpha = 1;
        ctx.imageSmoothingEnabled = false;

        if (!item.isSolidScenery) {
          const rw = Math.max(stripW * 3, snap(spriteSize * 0.42));
          const rh = Math.max(stripW * 2, snap(rw * (10 / 24)));
          drawLitPixelSprite(
            ctx, props.rubble,
            snap(screenX - rw * 0.5), snap(floorY - rh), rw, rh,
            pLr, pLg, pLb, propFogMix, fogR, fogG, fogB
          );
        } else if (item.sceneryKind === 'CARD_MONUMENT' || item.sceneryKind === 'OBS_BOOTH') {
          const bank = getMegaPixelSprites();
          const fogT = Math.min(1, 1 - 1 / (1 + transformY * (theme.megaFogDensity ?? 0.105)));
          const tier = fogT < 0.25 ? 0 : fogT < 0.52 ? 1 : fogT < 0.76 ? 2 : 3;
          if (item.sceneryKind === 'CARD_MONUMENT') {
            const monH = Math.max(stripW * 10, snap(spriteSize * 2.9));
            const monW = Math.max(stripW * 7, snap(monH * (40 / 56)));
            ctx.drawImage(bank.cardMonument[tier], snap(screenX - monW * 0.5), snap(floorY - monH), monW, monH);
          } else {
            const boothH = Math.max(stripW * 8, snap(spriteSize * 1.48));
            const boothW = Math.max(stripW * 9, snap(boothH * (44 / 40)));
            ctx.drawImage(bank.obsBooth[tier], snap(screenX - boothW * 0.5), snap(floorY - boothH), boothW, boothH);
          }
        } else if (item.sceneryKind === 'HEADSTONE') {
          const hh = Math.max(stripW * 6, snap(spriteSize * 0.62));
          const hw = Math.max(stripW * 4, snap(hh * (24 / 34)));
          drawLitPixelSprite(
            ctx, props.headstone,
            snap(screenX - hw * 0.5), snap(floorY - hh), hw, hh,
            pLr, pLg, pLb, propFogMix, fogR, fogG, fogB
          );
        } else if (item.sceneryKind === 'DEAD_TREE') {
          const th = Math.max(stripW * 10, snap(spriteSize * 1.28));
          const tw = Math.max(stripW * 8, snap(th * (48 / 56)));
          drawLitPixelSprite(
            ctx, props.deadTree,
            snap(screenX - tw * 0.5), snap(floorY - th), tw, th,
            pLr, pLg, pLb, propFogMix, fogR, fogG, fogB
          );
        } else if (item.sceneryKind === 'SARCOPHAGUS') {
          const sh = Math.max(stripW * 4, snap(spriteSize * 0.36));
          const sw = Math.max(stripW * 6, snap(sh * (36 / 22)));
          drawLitPixelSprite(
            ctx, props.sarcophagus,
            snap(screenX - sw * 0.5), snap(floorY - sh), sw, sh,
            pLr, pLg, pLb, propFogMix, fogR, fogG, fogB
          );
        } else if (item.sceneryKind === 'BONE_SPIRE') {
          const bh = Math.max(stripW * 8, snap(spriteSize * 0.86));
          const bw = Math.max(stripW * 4, snap(bh * (22 / 44)));
          drawLitPixelSprite(
            ctx, props.boneSpire,
            snap(screenX - bw * 0.5), snap(floorY - bh), bw, bh,
            pLr, pLg, pLb, propFogMix, fogR, fogG, fogB
          );
        } else {
          // Modular Fluted Stone Pillar: scales cleanly from floorY all the way up to the dungeon ceiling
          const ceilScale = theme.openSky ? 1.18 : (theme.wallHeightScale ?? 1.0);
          const totalH = Math.max(stripW * 8, snap(spriteSize * ceilScale) + stripW);
          const pw = Math.max(stripW * 4, snap(spriteSize * 0.34));
          const px = snap(screenX - pw * 0.5);
          const topY = snap(floorY - totalH);
          const capH = Math.max(stripW * 2, snap(pw * 0.45));
          const baseH = capH;
          const shaftTop = topY + capH;
          const shaftH = Math.max(stripW, snap(floorY - baseH - shaftTop) + stripW);

          drawLitPixelSprite(
            ctx, props.pillarShaft,
            px, shaftTop, pw, shaftH,
            pLr, pLg, pLb, propFogMix, fogR, fogG, fogB
          );
          drawLitPixelSprite(
            ctx, props.pillarCap,
            px, topY, pw, capH,
            pLr, pLg, pLb, propFogMix, fogR, fogG, fogB
          );
          drawLitPixelSprite(
            ctx, props.pillarBase,
            px, snap(floorY - baseH), pw, baseH,
            pLr, pLg, pLb, propFogMix, fogR, fogG, fogB
          );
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
      const snap = (v: number) => Math.round(v);
      const fogT = Math.min(1, 1 - 1 / (1 + transformY * (theme.megaFogDensity ?? 0.105)));
      const tier = fogT < 0.22 ? 0 : fogT < 0.48 ? 1 : fogT < 0.74 ? 2 : 3;
      const isAlert = stalker.phase === 'FROZEN' || stalker.phase === 'CHASE';
      const spr = isAlert ? bank.stalkerAlert[tier] : bank.stalkerIdle[tier];

      const stH = Math.max(18, spriteSize * 1.92);
      const stW = Math.max(8, stH * (32 / 72));

      ctx.save();
      ctx.globalAlpha = 1;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(spr, snap(screenX - stW * 0.5), snap(floorY - stH), snap(stW), snap(stH));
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
  if (theme.biome === 'CEMETERY') {
    ctx.strokeStyle = '#bad2f0';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < state.particles.length; i += particleStep) {
      const p = state.particles[i];
      p.x -= dt * 110 + angleDelta * 460;
      p.y += dt * 440;
      if (p.y > H + 20) {
        p.y = -20;
        p.x = hash2d(i, Math.floor(t * 10), 99) * (W + 180);
      }
      if (p.x < -40) p.x += W + 80;
      if (p.x > W + 40) p.x -= W + 80;

      ctx.globalAlpha = p.alpha * 0.42;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - 5, p.y + 18);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = theme.megastructure
      ? '#a4b2c4'
      : theme.biome === 'FOREST'
        ? '#6ee7b7'
        : theme.biome === 'FLESH'
          ? '#fb7185'
          : `rgb(${theme.flameRgb})`;
    const alphaScale = theme.megastructure
      ? 0.38
      : theme.biome === 'FOREST'
        ? 0.72
        : theme.biome === 'FLESH'
          ? 0.65
          : 0.55;
    for (let i = 0; i < state.particles.length; i += particleStep) {
      const p = state.particles[i];
      p.x += (p.vx + Math.sin(t + p.phase) * 10) * dt - angleDelta * 520;
      p.y += p.vy * dt;
      if (p.y < -12) p.y = H + 12;
      if (p.y > H + 12) p.y = -12;
      if (p.x < -12) p.x += W + 24;
      if (p.x > W + 12) p.x -= W + 24;

      const pulse = 0.55 + 0.45 * Math.sin(t * 2.4 + p.phase);
      ctx.globalAlpha = p.alpha * pulse * alphaScale;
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
}

function renderForegroundAndDebug(fc: FramePassContext): void {
  const {
    ctx,
    state,
    cam,
    layout,
    theme,
    stalker,
    debugOverlay,
    t,
    flicker,
    invDet,
    camX,
    camY,
    dirX,
    dirY,
    planeX,
    planeY,
    halfH,
    eyeZ,
    mapW,
    mapH,
    W,
    H,
  } = fc;

  // ==========================================================================
  // PASS 4B: DIEGETIC FOREGROUND LANTERN / GLOVED HAND CAGE WORK-LAMP
  // ==========================================================================
  if (theme.megastructure) {
    const bank = getMegaPixelSprites();
    const mw = fc.megaWeapon;
    const hasLance = Boolean(mw?.equipped);
    const ledOn = Math.sin(t * 2.2) > -0.6;
    const spr = hasLance
      ? (mw!.fireFlash > 0.15 ? bank.arcLanceFire : bank.arcLanceIdle)
      : (ledOn ? bank.workLampOn : bank.workLampDim);
    const pxScale = 3;
    const sw = spr.width * pxScale;
    const sh = spr.height * pxScale;
    const recoilKick = hasLance ? (mw!.recoil ?? 0) * 34 : 0;
    const recoilY = (cam.landingRecoil ?? 0) * 22 + recoilKick;
    const rawX =
      (cam.isTouch ? 928 : 1072) +
      state.lanternLagX * 0.85 +
      Math.sin(state.swayPhase * 0.85) * 4.2 +
      (hasLance ? recoilKick * 0.35 : 0);
    const rawY =
      746 +
      state.lanternLagY * 0.85 +
      Math.abs(Math.cos(state.swayPhase * 0.85)) * 4.8 +
      recoilY;
    const snapX = Math.round((rawX - sw * 0.5) / pxScale) * pxScale;
    const snapY = Math.round((rawY - sh) / pxScale) * pxScale;

    ctx.save();
    if (hasLance && mw!.fireFlash > 0.05) {
      const fx = snapX + 26;
      const fy = snapY + 62;
      const grad = ctx.createRadialGradient(fx, fy, 4, fx, fy, 110 * mw!.fireFlash);
      grad.addColorStop(0, 'rgba(224, 242, 254, 0.85)');
      grad.addColorStop(0.4, 'rgba(56, 189, 248, 0.35)');
      grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(fx - 120, fy - 120, 240, 240);
    }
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
    if (!state.vignetteCanvas && typeof document !== 'undefined') {
      const vc = document.createElement('canvas');
      vc.width = W;
      vc.height = H;
      const vctx = vc.getContext('2d');
      if (vctx) {
        const vig = vctx.createRadialGradient(W * 0.5, H * 0.5, H * 0.30, W * 0.5, H * 0.5, W * 0.68);
        vig.addColorStop(0, 'rgba(0,0,0,0)');
        vig.addColorStop(0.75, 'rgba(0,0,0,0.24)');
        vig.addColorStop(1, 'rgba(0,0,0,0.72)');
        vctx.fillStyle = vig;
        vctx.fillRect(0, 0, W, H);
      }
      state.vignetteCanvas = vc;
    }
    if (state.vignetteCanvas) {
      ctx.drawImage(state.vignetteCanvas, 0, 0);
    }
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

  // ==========================================================================
  // PASS 4D: MEGASTRUCTURE DEV DEBUG OVERLAYS (BOUNDARIES [J] + STALKER [U])
  // ==========================================================================
  if (theme.megastructure && debugOverlay && (debugOverlay.showBoundaries || debugOverlay.highlightStalker)) {
    const projectPoint = (wx: number, wy: number, wz: number): { sx: number; sy: number; dist: number } | null => {
      const rx = wrapRel(wx - camX, mapW, theme.wrapAround);
      const ry = wrapRel(wy - camY, mapH, theme.wrapAround);
      const tx = invDet * (dirY * rx - dirX * ry);
      const ty = invDet * (-planeY * rx + planeX * ry);
      if (ty <= 0.15) return null;
      return {
        sx: W * 0.5 * (1 + tx / ty),
        sy: halfH + ((eyeZ - wz) * H) / ty,
        dist: ty,
      };
    };

    const drawWorldBox3D = (
      x0: number,
      y0: number,
      x1: number,
      y1: number,
      z0: number,
      z1: number,
      stroke: string,
      label?: string
    ) => {
      const corners: Array<[number, number, number]> = [
        [x0, y0, z0],
        [x1, y0, z0],
        [x1, y1, z0],
        [x0, y1, z0],
        [x0, y0, z1],
        [x1, y0, z1],
        [x1, y1, z1],
        [x0, y1, z1],
      ];
      const proj = corners.map(([px, py, pz]) => projectPoint(px, py, pz));
      const edges: Array<[number, number]> = [
        [0, 1], [1, 2], [2, 3], [3, 0],
        [4, 5], [5, 6], [6, 7], [7, 4],
        [0, 4], [1, 5], [2, 6], [3, 7],
      ];
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (const [a, b] of edges) {
        const pa = proj[a];
        const pb = proj[b];
        if (!pa || !pb) continue;
        ctx.moveTo(pa.sx, pa.sy);
        ctx.lineTo(pb.sx, pb.sy);
      }
      ctx.stroke();
      if (label) {
        const mid = projectPoint((x0 + x1) * 0.5, (y0 + y1) * 0.5, z1 + 0.15);
        if (mid && mid.dist < 28) {
          ctx.fillStyle = stroke;
          ctx.font = 'bold 12px monospace';
          ctx.fillText(label, mid.sx - 28, Math.max(18, Math.min(H - 12, mid.sy)));
        }
      }
    };

    ctx.save();
    if (debugOverlay.showBoundaries) {
      const swaps = layout.portalSwaps;
      const loops = layout.directionalLoops;
      const turnBacks = layout.turnBackZones;
      const shifts = layout.shiftZones;
      const fh = layout.floorH;

      const sampleZ = (cx: number, cy: number) => {
        if (!fh) return 0;
        const ix = Math.max(0, Math.min(mapW - 1, Math.floor(cx)));
        const iy = Math.max(0, Math.min(mapH - 1, Math.floor(cy)));
        const z = fh[iy]?.[ix] ?? 0;
        return z < -5.5 ? 0 : z;
      };

      for (const swp of swaps || []) {
        const x0 = Math.min(swp.x0, swp.x1);
        const x1 = Math.max(swp.x0, swp.x1) + 1;
        const y0 = Math.min(swp.y0, swp.y1);
        const y1 = Math.max(swp.y0, swp.y1) + 1;
        const bz = sampleZ((x0 + x1) * 0.5, (y0 + y1) * 0.5);
        drawWorldBox3D(x0, y0, x1, y1, bz, bz + 2.2, 'rgba(34, 211, 238, 0.85)', `PORTAL→${swp.targetLayerId}`);
      }
      for (const lp of loops || []) {
        const bz = sampleZ(lp.centerX, lp.centerY);
        drawWorldBox3D(
          lp.centerX - lp.maxRadius,
          lp.centerY - lp.maxRadius,
          lp.centerX + lp.maxRadius,
          lp.centerY + lp.maxRadius,
          bz,
          bz + 1.8,
          'rgba(244, 114, 182, 0.85)',
          `LOOP(${lp.triggerSign > 0 ? 'CW' : 'CCW'})`
        );
      }
      for (const tb of turnBacks || []) {
        const bz = sampleZ(tb.centerX, tb.centerY);
        drawWorldBox3D(
          tb.centerX - tb.maxRadius,
          tb.centerY - tb.maxRadius,
          tb.centerX + tb.maxRadius,
          tb.centerY + tb.maxRadius,
          bz,
          bz + 1.9,
          'rgba(167, 139, 250, 0.85)',
          `TURN×${tb.requiredReversals}→${tb.targetLayerId}`
        );
      }
      for (const shz of shifts || []) {
        const bz = sampleZ(shz.x + shz.w * 0.5, shz.y + shz.h * 0.5);
        drawWorldBox3D(
          shz.x,
          shz.y,
          shz.x + shz.w,
          shz.y + shz.h,
          bz,
          bz + 1.6,
          'rgba(251, 191, 36, 0.8)',
          `SHIFT:${shz.kind ?? 'WALL'}`
        );
      }
      // Map perimeter bounds in crimson
      drawWorldBox3D(0.5, 0.5, mapW - 0.5, mapH - 0.5, 0, 2.5, 'rgba(248, 113, 113, 0.55)');
    }

    if (debugOverlay.highlightStalker && stalker && stalker.active) {
      const fh = layout.floorH;
      const sxIdx = Math.max(0, Math.min(mapW - 1, Math.floor(stalker.x)));
      const syIdx = Math.max(0, Math.min(mapH - 1, Math.floor(stalker.y)));
      const szRaw = fh?.[syIdx]?.[sxIdx] ?? 0;
      const sz = szRaw < -5.5 ? 0 : szRaw;
      const dist = Math.hypot(
        wrapRel(stalker.x - camX, mapW, theme.wrapAround),
        wrapRel(stalker.y - camY, mapH, theme.wrapAround)
      );
      drawWorldBox3D(
        stalker.x - 0.55,
        stalker.y - 0.55,
        stalker.x + 0.55,
        stalker.y + 0.55,
        sz,
        sz + 2.85,
        stalker.phase === 'DORMANT' ? 'rgba(148, 163, 184, 0.85)' : 'rgba(248, 113, 113, 0.95)',
        `STALKER [${stalker.phase}] ${dist.toFixed(1)}m`
      );
    }
    ctx.restore();
  }
}
