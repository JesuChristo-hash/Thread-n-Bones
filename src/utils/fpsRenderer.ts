import { getMegaDecor, isMegaDecor } from './fpsMegaDecor';
import {
  SAMPLE as LOOK_LIGHT,
  drawLookBeam,
  drawLookCeil,
  drawLookFace,
  drawLookFloor,
  drawLookPit,
  drawLookWall,
  getLookRuntime,
  lightProp,
  type LookRuntime,
} from './fpsMegaLook';
import { WEAPON_DEFS, type MegaPlayerProjectileKind, type MegaWeaponId } from '../data/megaWeapons';
import type { CardDef } from '../data/gameData';
import { getCardArtUrl } from '../data/gameData';
import {
  TEX_SIZE,
  TEX_MASK,
  hash2d,
  fbmTileNoise,
  parseHexRgb,
  parseCsvRgb,
  getSecretBulkheadTexture,
  getTextureSet,
  getCleanAbyssTextureSet,
  getCorruptedTrenchTextureSet,
  type ProceduralTexture,
  type BiomeTextureSet,
} from './fpsTextures';
import {
  getMegaPixelSprites,
  type MegaRawSprite,
  type MegaPixelSpriteBank,
} from './fpsMegaSprites';
import {
  getNachtMapConfig,
  type NachtMapId,
  isSolidDungeonTile,
  type DungeonBiome,
  type DungeonLayout,
  type DungeonSceneryProp,
  type DungeonShrine,
  type MegaDecorKind,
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
  baseAmbientOverride?: number;
  megaFogRgb?: [number, number, number];
  megaLanternRgb?: [number, number, number];
  megaLanternStrength?: number;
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
  fovScale?: number;
  stepBob: number;
  bobOffsetY?: number;
  strafeTilt?: number;
  moveSpeedNorm?: number;
  sprintBlend?: number;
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
  nachtDrops?: FpsNachtDrop[];
  nachtBoxGlow?: number;
  nachtBoxWeapon?: { weaponId: MegaWeaponId; phase: 'ROLLING' | 'READY'; lift: number; urgent?: boolean } | null;
  nachtPapState?: { phase: 'IDLE' | 'FORGING' | 'READY'; weaponId: MegaWeaponId | null; progress: number } | null;
  nachtRadioOn?: boolean;
  nachtCoopPlayers?: FpsCoopPlayer[];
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
  projH: number;
  projScreenH: number;
  activeFov: number;
  zoomFactor: number;
  rayDirX0: number;
  rayDirY0: number;
  rayDirX1: number;
  rayDirY1: number;
  texSet: BiomeTextureSet;
  s07CleanTexSet: BiomeTextureSet | null;
  s07CleanMask: number;
  s08GlitchTexSet: BiomeTextureSet | null;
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
  staticLmW: number;
  staticLmH: number;
  staticLmR: Float32Array | null;
  staticLmG: Float32Array | null;
  staticLmB: Float32Array | null;
  dynOnlyLights: DynamicLight[];
  megaStripEnabled: boolean;
  megaStripR: number;
  megaStripG: number;
  megaStripB: number;
  megaStripEm: number;
  megaStripPulse: number;
  megaStripMask: Uint8Array | null;
  /** The dressed look of the layer the camera stands in; null draws the plain way. */
  look: LookRuntime | null;
  looks: Map<string, LookRuntime | null>;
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
  weaponLagX: number;
  weaponLagY: number;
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
  acuityLutView: number;
  vignetteCanvas: HTMLCanvasElement | null;
  framePortalKeyToSlot: Map<string, PortalViewSlot>;
  layerLightsCache: Map<string, DynamicLight[]>;
  megaFarTop: Int16Array;
  megaMidPier: Uint8Array;
  megaTrussCut: Uint8Array;
  megaCableCol: Uint8Array;
  megaBeaconCol: Uint8Array;
  megaSpireTop: Int16Array;
  megaWinMask: Uint8Array;
  megaGantryRib: Uint8Array;
  skyEnclosedCacheKey: string;
  skyEnclosedResult: boolean;
  staticLmKey: string;
  staticLmLightsRef: unknown;
  staticLmW: number;
  staticLmH: number;
  staticLmR: Float32Array;
  staticLmG: Float32Array;
  staticLmB: Float32Array;
  stripMaskGridRef: number[][] | null;
  stripMask: Uint8Array;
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
  slatDist: Float32Array;
  slatWallX: Float32Array;
  slatPlanks: Float32Array;
  slatEyeZ: Float32Array;
  slatClipTop: Int16Array;
  slatClipBot: Int16Array;
  slatR: Float32Array;
  slatG: Float32Array;
  slatB: Float32Array;
  slatFog: Float32Array;
  flatHitPool: FlatDdaHit[];
  branchStack: DdaBranch[];
}

const BUF_W = 640;
const BUF_H = 360;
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

/** The compiled look of a layer in view, or null when that layer has none. */
function getFrameLook(fc: FramePassContext, lid: string): LookRuntime | null {
  const isBase = !lid || lid === '__base' || lid === fc.activeBaseKey;
  const key = isBase ? fc.activeBaseKey : lid;
  const hit = fc.looks.get(key);
  if (hit !== undefined) return hit;
  const lv = fc.layout.megaLayers?.[key];
  let rt: LookRuntime | null = null;
  if (lv?.look) {
    const grid = isBase ? fc.grid : lv.grid;
    rt = getLookRuntime(
      {
        grid,
        ceilH: (isBase ? fc.layout.ceilH : lv.ceilH) ?? null,
        wallH: (isBase ? fc.layout.wallH : lv.wallH) ?? null,
        look: lv.look,
        fittings: () =>
          buildStaticWallLightsFromParts(grid, lv.scenery, lv.bulkheads || fc.layout.bulkheads, fc.theme),
        customLights: lv.customLights,
      },
      fc.t
    );
  }
  fc.looks.set(key, rt);
  return rt;
}

const NO_LIGHTS: DynamicLight[] = [];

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
        const s03AlertMul =
          layout.id === 'megastructure-03' && sl.r > 0.95 && sl.b < 0.2
            ? 0.64 + 0.36 * Math.sin(t * 9.5)
            : 1.0;
        list.push({
          ...sl,
          x: isBase ? refX + dx : sl.x,
          y: isBase ? refY + dy : sl.y,
          intensity: sl.intensity * s03AlertMul,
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
      const altarFlame = parseCsvRgb(theme.flameRgb, [255, 194, 71]);
      const themedAltarLight = !isWayfinder && theme.isBossSanctum;
      list.push({
        x: sx,
        y: sy,
        r: isWayfinder ? 0.32 : themedAltarLight ? altarFlame[0] / 255 : 1.0,
        g: isWayfinder ? 0.78 : themedAltarLight ? altarFlame[1] / 255 : 0.76,
        b: isWayfinder ? 1.0 : themedAltarLight ? altarFlame[2] / 255 : 0.28,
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

function ensureAcuityLuts(state: FpsRendererState, fogDensity: number, view = 1): void {
  if (state.acuityLutFogDensity === fogDensity && state.acuityLutView === view) return;
  state.acuityLutFogDensity = fogDensity;
  state.acuityLutView = view;
  const fogLut = state.acuityFogLut;
  const flatLut = state.acuityFlatLut;
  for (let i = 0; i < 768; i++) {
    const d = (i * 0.0625) / view;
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
    if (sc.kind === 'FLOOR_CONDUIT' || isMegaDecor(sc.kind)) continue;
    if (layout.megastructure && sc.kind === 'MEGA_CHAIN' && layout.floorH && layout.floorH[sc.y]?.[sc.x] <= -5.5) {
      continue;
    }
    const isNachtSolidProp =
      sc.kind === 'PERK_VITAL' ||
      sc.kind === 'PERK_RELOAD' ||
      sc.kind === 'PERK_OVERDRIVE' ||
      sc.kind === 'MYSTERY_BOX' ||
      sc.kind === 'PAP_MACHINE';
    if (layout.megastructure && !isNachtSolidProp) {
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


function isS08GlitchCell(wx: number, wy: number, tick: number, floorMode: boolean): boolean {
  const baseH = (((wx * 374761393) ^ (wy * 668265263)) >>> 16) & 63;
  // Sparse static glitch panels (~11% walls, ~8% floor)
  if (baseH < (floorMode ? 5 : 7)) return true;
  // Rare intermittent blink on a small subset of panels
  if (baseH >= 58) {
    const pulseH = (((wx * 1274126177) ^ (wy * 1597334677) ^ (tick * 2246822519)) >>> 16) & 15;
    return pulseH < (floorMode ? 2 : 4);
  }
  return false;
}

function isS07PointClean(x: number, y: number, mask: number): boolean {
  if (mask === 0) return false;
  if (mask === 7) return true;
  if ((mask & 1) !== 0) {
    // Island 1 (SW), Bridge 1 (East), Island 2 (SE)
    if (x <= 20.5 && y >= 25.0) return true;
    if (x >= 26.0 && y >= 21.5) return true;
    if (x >= 19.5 && x <= 28.5 && y >= 31.5 && y <= 35.5) return true;
  }
  if ((mask & 2) !== 0) {
    // Island 3 (NW) & Diagonal Bridge 2
    if (x <= 23.0 && y <= 21.5) return true;
    if (x >= 20.5 && x <= 30.5 && y >= 15.5 && y <= 25.5 && x - y >= 3.0 && x - y <= 7.0) return true;
  }
  if ((mask & 4) !== 0) {
    // Island 4 (NE Exit Pad) & Final Bridge 3
    if (x >= 32.0 && y <= 12.0) return true;
    if (x >= 20.5 && x <= 34.5 && y >= 5.5 && y <= 9.5) return true;
  }
  return false;
}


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

const PROP_SCRATCH_SIZE = 96;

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

// ============================================================================
// PIXEL-ART SANCTUM PROPS: altar brazier, exit arch, handheld lantern
// Baked once per theme as raw colour arrays, then drawn through drawLitPixelSprite
// (scene light + fog + ordered dither + nearest-neighbour scale), exactly like the pillars.
// ============================================================================
type SpritePx = (x: number, y: number, r: number, g: number, b: number, a?: number, em?: number) => void;
type Rgb3 = [number, number, number];

function bakeSanctumSprite(w: number, h: number, draw: (px: SpritePx) => void): MegaRawSprite {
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

const sprHash = (x: number, y: number): number =>
  ((((x * 374761393 + y * 668265263) ^ (x * 1274126177)) >>> 0) % 29) - 14;
const SPR_WHITE: Rgb3 = [255, 255, 255];
const sprMix = (c: Rgb3, d: Rgb3, k: number): Rgb3 => [
  c[0] + (d[0] - c[0]) * k,
  c[1] + (d[1] - c[1]) * k,
  c[2] + (d[2] - c[2]) * k,
];

// Shaded stone block: left edge lit, right edge in shadow, bevelled top and bottom rows, light grain
function sprBlock(px: SpritePx, x0: number, x1: number, y0: number, y1: number, base: number): void {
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
function bakeAltarSprite(flame: Rgb3, frame: number, spent: boolean): MegaRawSprite {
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
function bakeExitSprite(stroke: Rgb3, glow: Rgb3, trim: Rgb3, accent: Rgb3, frame: number): MegaRawSprite {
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
function bakeLanternRaw(flame: Rgb3, frame: number): MegaRawSprite {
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

interface ShrineSpriteBank {
  frames: MegaRawSprite[];
  spent: MegaRawSprite;
}
const SHRINE_SPRITE_CACHE = new Map<string, ShrineSpriteBank>();
function getShrineSprites(theme: FpsBiomeTheme, wayfinder: boolean): ShrineSpriteBank {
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

const EXIT_SPRITE_CACHE = new Map<string, MegaRawSprite[]>();
function getExitSprites(theme: FpsBiomeTheme): MegaRawSprite[] {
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

const LANTERN_CANVAS_CACHE = new Map<string, HTMLCanvasElement[]>();
function getLanternCanvases(theme: FpsBiomeTheme): HTMLCanvasElement[] {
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

// Low-res layer used by the megastructure view-model code: draws at the wall buffer's resolution,
// then scales up with nearest-neighbour so the result shares the walls' pixel grid.
const PIXEL_LAYERS = new WeakMap<object, { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D }>();

function beginPixelLayer(state: FpsRendererState, W: number, H: number): CanvasRenderingContext2D | null {
  if (typeof document === 'undefined') return null;
  const bw = state.offCanvas.width;
  const bh = state.offCanvas.height;
  let layer = PIXEL_LAYERS.get(state);
  if (!layer || layer.canvas.width !== bw || layer.canvas.height !== bh) {
    const canvas = document.createElement('canvas');
    canvas.width = bw;
    canvas.height = bh;
    const lctx = canvas.getContext('2d');
    if (!lctx) return null;
    layer = { canvas, ctx: lctx };
    PIXEL_LAYERS.set(state, layer);
  }
  const lctx = layer.ctx;
  lctx.setTransform(1, 0, 0, 1, 0, 0);
  lctx.clearRect(0, 0, bw, bh);
  lctx.setTransform(bw / W, 0, 0, bh / H, 0, 0);
  lctx.imageSmoothingEnabled = false;
  return lctx;
}

function endPixelLayer(target: CanvasRenderingContext2D, state: FpsRendererState, W: number, H: number): void {
  const layer = PIXEL_LAYERS.get(state);
  if (!layer) return;
  target.imageSmoothingEnabled = false;
  target.drawImage(layer.canvas, 0, 0, layer.canvas.width, layer.canvas.height, 0, 0, W, H);
}

let PAP_SHEEN_CANVAS: HTMLCanvasElement | null = null;
let PAP_SHEEN_CTX: CanvasRenderingContext2D | null = null;
const PAP_MASK_CACHE = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();

function getPapWeaponOnlyMask(spr: HTMLCanvasElement): HTMLCanvasElement | null {
  const mw = Math.min(240, spr.width);
  const mh = Math.min(160, spr.height);
  const cached = PAP_MASK_CACHE.get(spr);
  if (cached && cached.width === mw && cached.height === mh) return cached;
  const mc = document.createElement('canvas');
  mc.width = mw;
  mc.height = mh;
  const mctx = mc.getContext('2d');
  if (!mctx) return null;
  mctx.imageSmoothingEnabled = false;
  mctx.drawImage(spr, 0, 0, mw, mh);
  let hasPixels = false;
  try {
    const img = mctx.getImageData(0, 0, mw, mh);
    const d = img.data;
    for (let y = 0; y < mh; y++) {
      for (let x = 0; x < mw; x++) {
        const i = (y * mw + x) * 4;
        const a = d[i + 3];
        if (a === 0) continue;
        const r = d[i];
        const g = d[i + 1];
        const b = d[i + 2];
        // Keep only gun-metal & magenta plasma cores so PaP camo never tints gloves, sleeves, or molten overheat glow
        const maxC = r > g ? (r > b ? r : b) : (g > b ? g : b);
        const isGunMetal = maxC >= 36 && b > r + 4 && g >= r - 2 && b >= g - 2;
        const isPlasmaCore = r > 185 && b > 95 && r > g + 55;
        if (!isGunMetal && !isPlasmaCore) {
          d[i + 3] = 0;
        } else {
          hasPixels = true;
        }
      }
    }
    if (!hasPixels) return null;
    mctx.putImageData(img, 0, 0);
  } catch {
    return null;
  }
  PAP_MASK_CACHE.set(spr, mc);
  return mc;
}

function drawPapSheenOverSprite(
  ctx: CanvasRenderingContext2D,
  spr: HTMLCanvasElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  t: number
): void {
  if (typeof document === 'undefined' || spr.width <= 0 || spr.height <= 0) return;
  const mask = getPapWeaponOnlyMask(spr);
  if (!mask) return;
  const w = mask.width;
  const h = mask.height;
  if (!PAP_SHEEN_CANVAS) {
    PAP_SHEEN_CANVAS = document.createElement('canvas');
    PAP_SHEEN_CTX = PAP_SHEEN_CANVAS.getContext('2d');
  }
  const sCanvas = PAP_SHEEN_CANVAS;
  const sctx = PAP_SHEEN_CTX;
  if (!sctx) return;
  if (sCanvas.width !== w || sCanvas.height !== h) {
    sCanvas.width = w;
    sCanvas.height = h;
  }
  sctx.globalCompositeOperation = 'copy';
  sctx.imageSmoothingEnabled = false;
  sctx.drawImage(mask, 0, 0, w, h);
  sctx.globalCompositeOperation = 'source-in';
  const shift = ((t * 0.72) % 1) * w;
  const grad = sctx.createLinearGradient(shift - w * 0.55, 0, shift + w * 0.75, h);
  grad.addColorStop(0.0, '#581c87');
  grad.addColorStop(0.24, '#c026d3');
  grad.addColorStop(0.44, '#22d3ee');
  grad.addColorStop(0.56, '#f0abfc');
  grad.addColorStop(0.76, '#7e22ce');
  grad.addColorStop(1.0, '#38bdf8');
  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, w, h);
  // Crisp scrolling neon circuit lines drawn OVER the masked gradient (source-atop preserves mask)
  sctx.globalCompositeOperation = 'source-atop';
  sctx.fillStyle = 'rgba(240, 249, 255, 0.55)';
  const bandY = Math.floor((t * 28) % h);
  for (let k = -1; k <= 2; k++) {
    const yy = (bandY + k * 14 + h) % h;
    sctx.fillRect(0, yy, w, 1);
  }

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = 0.58 + 0.16 * Math.sin(t * 5.2);
  ctx.drawImage(sCanvas, dx, dy, dw, dh);
  ctx.restore();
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
    weaponLagX: 0,
    weaponLagY: 0,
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
    acuityLutView: 1,
    vignetteCanvas: null,
    framePortalKeyToSlot: new Map(),
    layerLightsCache: new Map(),
    megaFarTop: new Int16Array(BUF_W),
    megaMidPier: new Uint8Array(BUF_W),
    megaTrussCut: new Uint8Array(BUF_W),
    megaCableCol: new Uint8Array(BUF_W),
    megaBeaconCol: new Uint8Array(BUF_W),
    megaSpireTop: new Int16Array(BUF_W),
    megaWinMask: new Uint8Array(BUF_W),
    megaGantryRib: new Uint8Array(BUF_W),
    skyEnclosedCacheKey: '',
    skyEnclosedResult: false,
    staticLmKey: '',
    staticLmLightsRef: null,
    staticLmW: 0,
    staticLmH: 0,
    staticLmR: new Float32Array(0),
    staticLmG: new Float32Array(0),
    staticLmB: new Float32Array(0),
    stripMaskGridRef: null,
    stripMask: new Uint8Array(0),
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
    slatDist: new Float32Array(4),
    slatWallX: new Float32Array(4),
    slatPlanks: new Float32Array(4),
    slatEyeZ: new Float32Array(4),
    slatClipTop: new Int16Array(4),
    slatClipBot: new Int16Array(4),
    slatR: new Float32Array(4),
    slatG: new Float32Array(4),
    slatB: new Float32Array(4),
    slatFog: new Float32Array(4),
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
  theme: FpsBiomeTheme,
  customLights?: Array<{ x: number; y: number; r: number; g: number; b: number; radius: number; intensity: number }>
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
        if (cell !== 4 && cell !== 6 && cell !== 8 && cell !== 9 && cell !== 11 && cell !== 16 && cell !== 17) continue;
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
            } else if (cell === 11) {
              // Med-Station: clinical emerald/cyan corridor beacon
              lights.push({
                x: x + 0.5 + dirs[d][0] * 0.62,
                y: y + 0.5 + dirs[d][1] * 0.62,
                r: 0.16,
                g: 0.92,
                b: 0.68,
                radius: 4.2,
                invRadiusSq: 1 / (4.2 * 4.2),
                intensity: 0.68,
              });
            } else if (cell === 16) {
              // Buyable Door / Debris: warm amber hazard glow
              lights.push({
                x: x + 0.5 + dirs[d][0] * 0.62,
                y: y + 0.5 + dirs[d][1] * 0.62,
                r: 0.96,
                g: 0.44,
                b: 0.14,
                radius: 3.4,
                invRadiusSq: 1 / (3.4 * 3.4),
                intensity: 0.54,
              });
            } else if (cell === 17) {
              // Wall Buy station: crisp cyber-cyan beacon
              lights.push({
                x: x + 0.5 + dirs[d][0] * 0.62,
                y: y + 0.5 + dirs[d][1] * 0.62,
                r: 0.24,
                g: 0.82,
                b: 0.98,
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
        } else if (sc.kind === 'PERK_VITAL') {
          lights.push({
            x: sc.x + 0.5,
            y: sc.y + 0.5,
            r: 0.95,
            g: 0.22,
            b: 0.24,
            radius: 4.2,
            invRadiusSq: 1 / (4.2 * 4.2),
            intensity: 0.64,
          });
        } else if (sc.kind === 'PERK_RELOAD') {
          lights.push({
            x: sc.x + 0.5,
            y: sc.y + 0.5,
            r: 0.20,
            g: 0.92,
            b: 0.42,
            radius: 4.2,
            invRadiusSq: 1 / (4.2 * 4.2),
            intensity: 0.64,
          });
        } else if (sc.kind === 'PERK_OVERDRIVE') {
          lights.push({
            x: sc.x + 0.5,
            y: sc.y + 0.5,
            r: 0.98,
            g: 0.68,
            b: 0.18,
            radius: 4.2,
            invRadiusSq: 1 / (4.2 * 4.2),
            intensity: 0.64,
          });
        } else if (sc.kind === 'PAP_MACHINE') {
          lights.push({
            x: sc.x + 0.5,
            y: sc.y + 0.5,
            r: 0.76,
            g: 0.28,
            b: 1.0,
            radius: 5.2,
            invRadiusSq: 1 / (5.2 * 5.2),
            intensity: 0.78,
          });
        } else if (sc.kind === 'MYSTERY_BOX') {
          lights.push({
            x: sc.x + 0.5,
            y: sc.y + 0.5,
            r: 0.28,
            g: 0.82,
            b: 1.0,
            radius: 4.8,
            invRadiusSq: 1 / (4.8 * 4.8),
            intensity: 0.68,
          });
        } else if (sc.kind === 'NACHT_RADIO') {
          lights.push({
            x: sc.x + 0.5,
            y: sc.y + 0.5,
            r: 0.25,
            g: 0.92,
            b: 0.55,
            radius: 3.2,
            invRadiusSq: 1 / (3.2 * 3.2),
            intensity: 0.48,
          });
        } else if (sc.kind === 'CARD_MONUMENT') {
          lights.push({
            x: sc.x + 0.5,
            y: sc.y + 0.5,
            r: 0.24,
            g: 0.78,
            b: 0.94,
            radius: 3.6,
            invRadiusSq: 1 / (3.6 * 3.6),
            intensity: 0.52,
          });
        } else if (sc.kind === 'OBS_BOOTH') {
          lights.push({
            x: sc.x + 0.5,
            y: sc.y + 0.5,
            r: 0.22,
            g: 0.72,
            b: 0.54,
            radius: 2.8,
            invRadiusSq: 1 / (2.8 * 2.8),
            intensity: 0.34,
          });
        } else if (sc.kind === 'MEGA_VENT') {
          lights.push({
            x: sc.x + 0.5,
            y: sc.y + 0.5,
            r: 0.26,
            g: 0.68,
            b: 0.86,
            radius: 1.8,
            invRadiusSq: 1 / (1.8 * 1.8),
            intensity: 0.20,
          });
        }
      }
    }
    if (customLights && customLights.length > 0) {
    for (const cl of customLights) {
      lights.push({
        x: cl.x,
        y: cl.y,
        r: cl.r,
        g: cl.g,
        b: cl.b,
        radius: cl.radius,
        invRadiusSq: 1 / Math.max(0.25, cl.radius * cl.radius),
        intensity: cl.intensity,
      });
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
  if (theme.megastructure) {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const tile = grid[y][x];
        if (tile === 13 || tile === 14) {
          let ox = x + 0.5;
          let oy = y + 0.5;
          for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx >= 0 && ny >= 0 && nx < w && ny < h && !isSolidDungeonTile(grid[ny][nx])) {
              ox = x + 0.5 + dx * 0.72;
              oy = y + 0.5 + dy * 0.72;
              break;
            }
          }
          lights.push({
            x: ox,
            y: oy,
            r: tile === 14 ? 1.0 : 0.98,
            g: tile === 14 ? 0.66 : 0.24,
            b: tile === 14 ? 0.16 : 0.14,
            radius: tile === 14 ? 6.4 : 4.8,
            invRadiusSq: 1 / ((tile === 14 ? 6.4 : 4.8) * (tile === 14 ? 6.4 : 4.8)),
            intensity: tile === 14 ? 1.25 : 0.96,
          });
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
  return buildStaticWallLightsFromParts(layout.grid, layout.scenery, layout.bulkheads, theme, layout.customLights);
}

// ============================================================================
// MAIN SOFTWARE + 2D COMPOSITE FRAME RENDERER
// ============================================================================
export interface FpsMegaEnemy {
  id: string;
  kind: 'SPECIMEN' | 'CONSTRUCT' | 'FIREWALL_CORE' | 'CYBORG_WALKER' | 'CYBORG_HOUND' | 'CYBORG_HEAVY';
  shielded?: boolean;
  invulnerable?: boolean;
  destroyProgress?: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  state: 'IDLE' | 'ALERT' | 'TELEGRAPH' | 'DEAD';
  hurtFlash: number;
  animPhase: number;
  telegraphCharge?: number;
  flinch?: number;
  hoverOffset?: number;
  attackMode?: 'MELEE' | 'SPIT' | 'STRIKE';
  deathDropZ?: number;
  speedTier?: 'WALKER' | 'RUNNER' | 'SPRINTER';
  headshotKilled?: boolean;
  deathTimer?: number;
}

export interface FpsMegaProjectile {
  id: string;
  owner: 'PLAYER' | 'ENEMY' | 'SPARK';
  kind?: MegaPlayerProjectileKind | 'CONSTRUCT_ORB' | 'SPECIMEN_BILE' | 'SPARK' | 'HEADSHOT_SPARK' | 'FIREWALL_WAVE';
  damage?: number;
  upgraded?: boolean;
  x: number;
  y: number;
  z?: number;
  vx: number;
  vy: number;
  vz?: number;
  life: number;
  portalCd?: number;
}

export interface FpsMegaWeaponState {
  equipped: boolean;
  weaponId?: MegaWeaponId;
  upgraded?: boolean;
  fireFlash: number;
  recoil: number;
  charge: number;
  maxCharge: number;
  overheated?: boolean;
  manualVent?: boolean;
  overheatTimer?: number;
  overheatDuration?: number;
  ads?: number;
  equipAnim?: number;
  meleeSwing?: number;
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
  dirX?: number;
  dirY?: number;
}

export interface FpsNachtDrop {
  id: string;
  kind: 'MAX_AMMO' | 'INSTA_KILL' | 'DOUBLE_POINTS' | 'NUKE' | 'CARPENTER';
  x: number;
  y: number;
  life: number;
  bobPhase: number;
}

export interface FpsCoopPlayer {
  id: string;
  name: string;
  slot: number;
  color: string;
  x: number;
  y: number;
  angle: number;
  weaponId: MegaWeaponId;
  hp: number;
  maxHp: number;
  firing: boolean;
  downed: boolean;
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
  nachtDrops?: FpsNachtDrop[];
  nachtBoxGlow?: number;
  nachtBoxWeapon?: { weaponId: MegaWeaponId; phase: 'ROLLING' | 'READY'; lift: number; urgent?: boolean } | null;
  nachtPapState?: { phase: 'IDLE' | 'FORGING' | 'READY'; weaponId: MegaWeaponId | null; progress: number } | null;
  nachtRadioOn?: boolean;
  nachtCoopPlayers?: FpsCoopPlayer[];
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
  nachtDrops = [],
  nachtBoxGlow = 0,
  nachtBoxWeapon = null,
  nachtPapState = null,
  nachtRadioOn = false,
  nachtCoopPlayers = [],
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
    state.megaSpireTop = new Int16Array(targetW);
    state.megaWinMask = new Uint8Array(targetW);
    state.megaGantryRib = new Uint8Array(targetW);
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
  const sprintFactor = cam.sprintBlend ?? 0;
  state.swayPhase += speedNorm * dt * (6.2 + sprintFactor * 2.4) + dt * 0.95;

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

  const targetWeapLagX = Math.max(-52, Math.min(52, -angleVel * 13.5 - strafeTilt * 760));
  const targetWeapLagY =
    (cam.bobOffsetY !== undefined ? cam.bobOffsetY * 1.9 : Math.sin(cam.stepBob * Math.PI) * 20) +
    pitch * 46;
  state.weaponLagX += (targetWeapLagX - state.weaponLagX) * (1 - Math.pow(0.018, dt));
  state.weaponLagY += (targetWeapLagY - state.weaponLagY) * (1 - Math.pow(0.012, dt));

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
    (cam.bobOffsetY !== undefined ? cam.bobOffsetY : Math.sin(cam.stepBob * Math.PI) * 5.0) +
    Math.sin(state.swayPhase * 0.9) * 0.55;
  const activeFov = cam.fovScale ?? FOV_SCALE;
  const zoomFactor = FOV_SCALE / Math.max(0.15, activeFov);
  const projH = BUF_H * zoomFactor;
  const projScreenH = 720 * zoomFactor;

  const bobYBuf = (bobYFull / 720) * BUF_H;
  const pitchBuf = pitch * projH;
  const pitchFull = pitch * projScreenH;
  const bumpImpulse = Math.sin(cam.bumpOffset * Math.PI) * 0.14 * cam.bumpOffset;
  const camX = cam.x + cam.bumpDirX * bumpImpulse;
  const camY = cam.y + cam.bumpDirY * bumpImpulse;
  const camAngle = cam.angle;

  const dirX = Math.cos(camAngle);
  const dirY = Math.sin(camAngle);
  const planeX = -dirY * activeFov;
  const planeY = dirX * activeFov;

  const halfHBuf = BUF_H * 0.5 + bobYBuf + pitchBuf;
  const horizonRow = Math.max(0, Math.min(BUF_H, Math.floor(halfHBuf)));
  const posZ = 0.5 * projH;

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
          theme,
          lv.customLights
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
    const brightRange = (theme.baseAmbientOverride ?? 0) > 0.4;
    lanR = theme.megaLanternRgb ? theme.megaLanternRgb[0] : (brightRange ? 0.96 : 0.74);
    lanG = theme.megaLanternRgb ? theme.megaLanternRgb[1] : (brightRange ? 0.98 : 0.83);
    lanB = theme.megaLanternRgb ? theme.megaLanternRgb[2] : (brightRange ? 1.0 : 0.94);
    fogR = theme.megaFogRgb ? theme.megaFogRgb[0] : (brightRange ? 42 : 23);
    fogG = theme.megaFogRgb ? theme.megaFogRgb[1] : (brightRange ? 48 : 28);
    fogB = theme.megaFogRgb ? theme.megaFogRgb[2] : (brightRange ? 56 : 34);
    baseAmbient = theme.baseAmbientOverride ?? 0.21;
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

  const layerLook = theme.megastructure && layout.floorH ? layout.megaLayers?.[activeBaseKey]?.look : undefined;
  if (layerLook) {
    [fogR, fogG, fogB] = layerLook.fog;
    baseAmbient = (layerLook.ambient[0] + layerLook.ambient[1] + layerLook.ambient[2]) / 3;
    if (layerLook.lantern) [lanR, lanG, lanB] = layerLook.lantern;
  }

  const lanX = camX + dirX * 0.18;
  const lanY = camY + dirY * 0.18;
  const invDet = 1.0 / (planeX * dirY - dirX * planeY);
  const stalkerDim =
    theme.megastructure && layout.id !== 'megastructure-06' && stalker?.active && stalker.phase === 'CHASE'
      ? 1 - Math.min(0.42, stalker.agitation * 0.38)
      : 1;
  const lanceFlash =
    theme.megastructure && megaWeapon?.equipped && megaWeapon.fireFlash > 0.01
      ? megaWeapon.fireFlash * megaWeapon.fireFlash
      : 0;
  if (lanceFlash > 0) {
    if (megaWeapon?.weaponId === 'PISTOL') {
      lanR += lanceFlash * 1.75;
      lanG += lanceFlash * 1.15;
      lanB += lanceFlash * 0.45;
    } else {
      lanR += lanceFlash * 0.85;
      lanG += lanceFlash * 1.75;
      lanB += lanceFlash * 2.25;
    }
  }
  if (theme.megastructure && megaWeapon?.equipped && megaWeapon.overheated) {
    const heatRatio = Math.max(0, Math.min(1, (megaWeapon.overheatTimer ?? 0) / Math.max(0.1, megaWeapon.overheatDuration ?? 3.1)));
    const heatPulse = (0.55 + 0.45 * Math.sin(t * 11)) * heatRatio;
    if (megaWeapon.manualVent) {
      lanG += heatPulse * 0.22;
      lanB += heatPulse * 0.38;
    } else {
      lanR += heatPulse * 0.42;
      lanG += heatPulse * 0.10;
    }
  }
  const megaLanBase = layerLook?.lantern?.[3] ?? theme.megaLanternStrength ?? 0.68;
  const lanStrength = theme.megastructure
    ? (megaLanBase + lanceFlash * 1.55) * stalkerDim * (0.98 + 0.02 * Math.sin(t * 27.3))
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
    fogDensity = layerLook?.fogDensity ?? theme.megaFogDensity ?? 0.105;
  }
  const maxHits = theme.openSky && !theme.megastructure ? 3 : 1;
  const maxDdaSteps = layout.id === 'megastructure-07' || layout.id === 'megastructure-08' ? 76 : layout.id === 'megastructure-09' ? 56 : theme.megastructure ? 52 : 42;
  let s07CleanMask = 0;
  if (layout.id === 'megastructure-07' && floorHGrid) {
    if ((floorHGrid[33]?.[24] ?? -12) > 0.015) s07CleanMask |= 1;
    if ((floorHGrid[20]?.[25] ?? -12) > 0.015) s07CleanMask |= 2;
    if ((floorHGrid[7]?.[27] ?? -12) > 0.015) s07CleanMask |= 4;
  }
  const s07CleanTexSet = s07CleanMask > 0 ? getCleanAbyssTextureSet() : null;
  const s08GlitchTexSet =
    layout.id === 'megastructure-08' && theme.id === 'biome-megastructure-08-breach'
      ? getCorruptedTrenchTextureSet()
      : null;
  const baseLayerEntry = getCachedLayer(state, activeBaseKey, activeBaseKey);
  const baseCompiledPortals = baseLayerEntry ? baseLayerEntry.compiledPortals : [];
  const W = 1280;
  const H = 720;
  const halfH = H * 0.5 + bobYFull + pitchFull;

  const fc: FramePassContext = {
    ctx,
    state,
    layout,
    theme: layerLook?.sky ? { ...theme, ...layerLook.sky } : theme,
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
    nachtDrops,
    nachtBoxGlow,
    nachtBoxWeapon,
    nachtPapState,
    nachtRadioOn,
    nachtCoopPlayers,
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
    projH,
    projScreenH,
    activeFov,
    zoomFactor,
    rayDirX0,
    rayDirY0,
    rayDirX1,
    rayDirY1,
    texSet,
    s07CleanTexSet,
    s07CleanMask,
    s08GlitchTexSet,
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
    staticLmW: 0,
    staticLmH: 0,
    staticLmR: null,
    staticLmG: null,
    staticLmB: null,
    dynOnlyLights: [],
    megaStripEnabled: false,
    megaStripR: 238,
    megaStripG: 66,
    megaStripB: 28,
    megaStripEm: 1.05,
    megaStripPulse: 1,
    megaStripMask: null,
    look: null,
    looks: new Map(),
  };
  fc.activeLights = getLayerLightsForFrameModule(fc, activeBaseKey, camX, camY);
  const dynOnly: DynamicLight[] = [];
  if (
    theme.megastructure &&
    stalker &&
    stalker.active &&
    stalker.phase !== 'DORMANT'
  ) {
    const sdx = stalker.dirX ?? 0;
    const sdy = stalker.dirY ?? 1;
    const isHunt = stalker.alertMode === 'CHASE' || stalker.phase === 'CHASE';
    const isAlert = stalker.alertMode === 'LENS' || stalker.phase === 'FROZEN';
    const scanRadius = isHunt ? 5.8 : isAlert ? 4.6 : 3.2;
    const scanLight: DynamicLight = {
      x: stalker.x + sdx * 0.45,
      y: stalker.y + sdy * 0.45,
      r: isHunt ? 1.0 : isAlert ? 1.0 : 0.86,
      g: isHunt ? 0.10 : isAlert ? 0.42 : 0.16,
      b: isHunt ? 0.08 : isAlert ? 0.08 : 0.08,
      radius: scanRadius,
      invRadiusSq: 1 / (scanRadius * scanRadius),
      intensity: isHunt
        ? 1.18 + 0.22 * Math.sin(t * 14.0)
        : isAlert
          ? 0.86
          : 0.42 + 0.08 * Math.sin(t * 5.2),
    };
    fc.activeLights = [...fc.activeLights, scanLight];
    dynOnly.push(scanLight);
  }
  if (theme.megastructure && megaEnemies.length > 0) {
    const fwLights: DynamicLight[] = [];
    for (let i = 0; i < megaEnemies.length; i++) {
      const en = megaEnemies[i];
      if (en.kind !== 'FIREWALL_CORE') continue;
      const isDying = en.destroyProgress !== undefined;
      const dp = Math.max(0, Math.min(1, en.destroyProgress ?? 0));
      if (en.state === 'DEAD' && !isDying) continue;
      if (isDying && dp >= 1) continue;
      const isS09Relay = en.id.startsWith('s09-relay-');
      const hpRatio = en.maxHp > 0 ? en.hp / en.maxHp : 0;
      const tele = en.state === 'TELEGRAPH' ? Math.max(0, Math.min(1, en.telegraphCharge ?? 0)) : 0;
      const teleBoost = tele * 0.45;
      const scaleMult = isS09Relay ? 0.62 : 1.0;

      let r = 0.12;
      let g = 0.70;
      let b = 1.0;
      let radius = isS09Relay ? 4.2 : 6.4;
      let intensity = (0.76 + teleBoost) * scaleMult;

      if (isDying) {
        const strobe = Math.sin(t * 42.0) > 0 ? 1 : 0;
        r = 1.0;
        g = 0.35 + strobe * 0.55;
        b = 0.25 + strobe * 0.65;
        radius = isS09Relay ? 5.0 : 8.5;
        intensity = (1.25 + strobe * 0.85) * (isS09Relay ? 0.65 : 1.0);
      } else if (en.shielded || en.invulnerable) {
        r = 0.18;
        g = 0.78;
        b = 1.0;
        radius = isS09Relay ? 4.4 : 7.2;
        intensity = (0.95 + Math.sin(t * 9.5) * 0.14 + teleBoost) * scaleMult;
      } else if (hpRatio > 0.66) {
        r = 0.12;
        g = 0.70;
        b = 1.0;
        radius = isS09Relay ? 4.2 : 6.4;
        intensity = (0.76 + Math.sin(t * 3.8) * 0.08 + teleBoost) * scaleMult;
      } else if (hpRatio > 0.33) {
        r = 1.0;
        g = 0.56;
        b = 0.12;
        radius = isS09Relay ? 4.4 : 6.8;
        intensity = (0.86 + Math.sin(t * 7.2) * 0.12 + teleBoost) * scaleMult;
      } else {
        r = 1.0;
        g = 0.22;
        b = 0.14;
        radius = isS09Relay ? 4.8 : 7.6;
        intensity = (1.02 + Math.sin(t * 14.0) * 0.22 + teleBoost) * (isS09Relay ? 0.65 : 1.0);
      }

      fwLights.push({
        x: en.x,
        y: en.y,
        r,
        g,
        b,
        radius,
        invRadiusSq: 1 / (radius * radius),
        intensity,
      });
    }
    if (fwLights.length > 0) {
      fc.activeLights = [...fc.activeLights, ...fwLights];
      for (let fwi = 0; fwi < fwLights.length; fwi++) {
        const srcEn = megaEnemies.find((e) => e.kind === 'FIREWALL_CORE' && e.x === fwLights[fwi].x && e.y === fwLights[fwi].y);
        if (srcEn && srcEn.id.startsWith('s09-relay-') && srcEn.destroyProgress === undefined) continue;
        dynOnly.push(fwLights[fwi]);
      }
    }
  }
  if (layout.id === 'mega-nacht-test' && (fc.nachtBoxGlow ?? 0) > 0) {
    const boxSc = (layout.scenery || []).find((s) => s.kind === 'MYSTERY_BOX');
    if (boxSc) {
      const isReady = fc.nachtBoxWeapon?.phase === 'READY';
      const pulse = 0.92 + 0.25 * Math.sin(t * 7.5);
      const boxLight: DynamicLight = {
        x: boxSc.x + 0.5,
        y: boxSc.y + 0.5,
        r: isReady ? 0.96 : 0.28,
        g: isReady ? 0.78 : 0.82,
        b: isReady ? 0.28 : 1.0,
        radius: 6.4,
        invRadiusSq: 1 / (6.4 * 6.4),
        intensity: 0.68 * pulse,
      };
      fc.activeLights = [...fc.activeLights, boxLight];
      dynOnly.push(boxLight);
    }
  }
  if (layerLook?.beacons) {
    // Warning lamps sweeping round: a small bright patch that circles where the lamp stands
    for (const bc of layerLook.beacons) {
      const a = t * bc.hz * Math.PI * 2 + bc.x;
      dynOnly.push({
        x: bc.x + Math.cos(a) * bc.radius * 0.42,
        y: bc.y + Math.sin(a) * bc.radius * 0.42,
        r: bc.rgb[0],
        g: bc.rgb[1],
        b: bc.rgb[2],
        radius: bc.radius,
        invRadiusSq: 1 / (bc.radius * bc.radius),
        intensity: bc.intensity,
      });
    }
  }
  fc.numLights = fc.activeLights.length;
  fc.dynOnlyLights = dynOnly;
  if (layerLook) fc.look = getFrameLook(fc, activeBaseKey);

  // Bake 2x sub-tile static lightmap for Megastructure sectors (excl. S03 pulsing red)
  if (
    theme.megastructure &&
    floorHGrid &&
    !theme.wrapAround &&
    !layerLook &&
    layout.id !== 'megastructure-03'
  ) {
    const lmKey = `${layout.id}|${activeBaseKey}|${mapW}x${mapH}`;
    const customRef = (activeBaseKey && layout.megaLayers?.[activeBaseKey]?.customLights) ?? null;
    if (state.staticLmKey !== lmKey || state.staticLmLightsRef !== customRef) {
      state.staticLmKey = lmKey;
      state.staticLmLightsRef = customRef;
      const lmW = mapW * 2;
      const lmH = mapH * 2;
      const lmLen = lmW * lmH;
      if (state.staticLmR.length !== lmLen) {
        state.staticLmR = new Float32Array(lmLen);
        state.staticLmG = new Float32Array(lmLen);
        state.staticLmB = new Float32Array(lmLen);
      } else {
        state.staticLmR.fill(0);
        state.staticLmG.fill(0);
        state.staticLmB.fill(0);
      }
      state.staticLmW = lmW;
      state.staticLmH = lmH;
      // The layer in play keeps its own lamps; the layout itself has none once it is split into layers
      const sLights = state.cachedLayerMap.get(activeBaseKey)?.staticLights ?? state.staticLights;
      // Sector 08's lamps overlap in one white room and would burn it out at full strength
      const lampGain = layout.id === 'megastructure-08' ? 0.36 : 1;
      for (let li = 0; li < sLights.length; li++) {
        const sl = sLights[li];
        const minLx = Math.max(0, Math.floor((sl.x - sl.radius) * 2));
        const maxLx = Math.min(lmW - 1, Math.ceil((sl.x + sl.radius) * 2));
        const minLy = Math.max(0, Math.floor((sl.y - sl.radius) * 2));
        const maxLy = Math.min(lmH - 1, Math.ceil((sl.y + sl.radius) * 2));
        for (let ly = minLy; ly <= maxLy; ly++) {
          const wy = (ly + 0.5) * 0.5;
          const ldy = wy - sl.y;
          const rowOff = ly * lmW;
          for (let lx = minLx; lx <= maxLx; lx++) {
            const wx = (lx + 0.5) * 0.5;
            const ldx = wx - sl.x;
            const d2 = ldx * ldx + ldy * ldy;
            const frac = d2 * sl.invRadiusSq;
            if (frac < 1) {
              const att = (1 - frac) * sl.intensity * lampGain;
              const idx = rowOff + lx;
              state.staticLmR[idx] += sl.r * att;
              state.staticLmG[idx] += sl.g * att;
              state.staticLmB[idx] += sl.b * att;
            }
          }
        }
      }
    }
    fc.staticLmW = state.staticLmW;
    fc.staticLmH = state.staticLmH;
    fc.staticLmR = state.staticLmR;
    fc.staticLmG = state.staticLmG;
    fc.staticLmB = state.staticLmB;
  }

  // Hoist Megastructure baked floor-strip palette + neighbor bitmask outside per-pixel loop
  const lid = layout.id;
  if (
    floorHGrid &&
    (lid === 'megastructure-00' ||
      lid === 'megastructure-01' ||
      lid === 'megastructure-02' ||
      lid === 'megastructure-04' ||
      lid === 'megastructure-05' ||
      lid === 'megastructure-06' ||
      lid === 'megastructure-09')
  ) {
    fc.megaStripEnabled = true;
    const isS06 = lid === 'megastructure-06';
    const isS06Amber = isS06 && layout.megaLayerId === '06-AMBER';
    fc.megaStripPulse = 0.78 + 0.22 * Math.sin(t * (isS06Amber ? 5.2 : isS06 ? 2.6 : 2.2));
    if (isS06) {
      fc.megaStripR = isS06Amber ? 255 : 238;
      fc.megaStripG = isS06Amber ? 172 : 66;
      fc.megaStripB = isS06Amber ? 42 : 28;
      fc.megaStripEm = isS06Amber ? 1.25 : 1.05;
    } else if (lid === 'megastructure-00') {
      fc.megaStripR = 72; fc.megaStripG = 198; fc.megaStripB = 244; fc.megaStripEm = 0.92;
    } else if (lid === 'megastructure-01') {
      const s01Ready = layout.megaLayerId === '01-L3' || layout.megaLayerId === '01-OPEN';
      fc.megaStripR = s01Ready ? 48 : 235;
      fc.megaStripG = s01Ready ? 224 : 168;
      fc.megaStripB = s01Ready ? 152 : 56;
      fc.megaStripEm = s01Ready ? 1.05 : 0.88;
    } else if (lid === 'megastructure-02') {
      const mId = layout.megaLayerId;
      if (mId === '02-ALARM' || mId === '02-COMBAT-OPEN' || mId === '02-COMBAT-LOCKED') {
        fc.megaStripR = 238; fc.megaStripG = 60; fc.megaStripB = 52; fc.megaStripEm = 1.05;
      } else if (mId === '02-STANDBY' || mId === '02-RETURN' || mId === '02-ELEVATOR') {
        fc.megaStripR = 48; fc.megaStripG = 224; fc.megaStripB = 132; fc.megaStripEm = 0.98;
      } else {
        fc.megaStripR = 56; fc.megaStripG = 189; fc.megaStripB = 248; fc.megaStripEm = 0.90;
      }
    } else if (lid === 'megastructure-04') {
      const s04Red = layout.megaLayerId === '04-OPEN' || layout.megaLayerId === '04-ABYSS';
      fc.megaStripR = s04Red ? 238 : 235;
      fc.megaStripG = s04Red ? 54 : 164;
      fc.megaStripB = s04Red ? 48 : 48;
      fc.megaStripEm = s04Red ? 1.08 : 0.92;
    } else if (lid === 'megastructure-05') {
      fc.megaStripR = 52; fc.megaStripG = 212; fc.megaStripB = 240; fc.megaStripEm = 0.96;
    } else {
      fc.megaStripR = 82; fc.megaStripG = 218; fc.megaStripB = 255; fc.megaStripEm = 1.04;
    }

    if (layerLook?.strip) [fc.megaStripR, fc.megaStripG, fc.megaStripB, fc.megaStripEm] = layerLook.strip;

    if (state.stripMaskGridRef !== floorHGrid || state.stripMask.length !== mapW * mapH) {
      state.stripMaskGridRef = floorHGrid;
      if (state.stripMask.length !== mapW * mapH) {
        state.stripMask = new Uint8Array(mapW * mapH);
      } else {
        state.stripMask.fill(0);
      }
      const isStripTile = (v: number | undefined) => v !== undefined && v < -0.02 && v > -0.15;
      for (let gy = 0; gy < mapH; gy++) {
        const row = floorHGrid[gy];
        if (!row) continue;
        for (let gx = 0; gx < mapW; gx++) {
          if (!isStripTile(row[gx])) continue;
          let m = 0;
          if (isStripTile(row[gx + 1])) m |= 1;
          if (isStripTile(row[gx - 1])) m |= 2;
          if (isStripTile(floorHGrid[gy + 1]?.[gx])) m |= 4;
          if (isStripTile(floorHGrid[gy - 1]?.[gx])) m |= 8;
          state.stripMask[gy * mapW + gx] = m;
        }
      }
    }
    fc.megaStripMask = state.stripMask;
  }

  let skipSky = false;
  if (theme.openSky && floorHGrid && layout.ceilH) {
    const skyKey = `${layout.id}|${activeBaseKey}|${mapW}x${mapH}`;
    if (state.skyEnclosedCacheKey !== skyKey) {
      state.skyEnclosedCacheKey = skyKey;
      let enclosed = true;
      const cGrid = layout.ceilH;
      const ctGrid = layout.ceilTopH || null;
      for (let sy = 0; sy < mapH && enclosed; sy++) {
        const gRow = layout.grid[sy];
        const cRow = cGrid[sy];
        const ctRow = ctGrid?.[sy];
        if (!gRow || !cRow) continue;
        for (let sx = 0; sx < mapW; sx++) {
          if (!isSolidDungeonTile(gRow[sx])) {
            const chVal = cRow[sx] ?? 99;
            const cthVal = ctRow ? (ctRow[sx] ?? 99) : 99;
            if (chVal >= 50 || cthVal < 50) {
              enclosed = false;
              break;
            }
          }
        }
      }
      state.skyEnclosedResult = enclosed;
    }
    skipSky = baseCompiledPortals.length === 0 && state.skyEnclosedResult;
  }

  if (theme.openSky && !skipSky) {
    renderSkyBackdrop(fc);
  }
  const probeOn = fpsPerfProbe.enabled;
  const pT0 = probeOn ? performance.now() : 0;
  if (!theme.openSky || !floorHGrid) {
    renderFlatCeilingAndFloor(fc);
  }
  if (floorHGrid) {
    ensureAcuityLuts(state, fogDensity, layerLook?.view ?? 1);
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

    // Clean, fast twilight/night sky for Cyborg Zombies maps (no Megastructure girder bands)
    if (mStyle === 'FOUNDRY_YARD' || mStyle === 'NACHT') {
      const farTop = state.megaFarTop;
      const skySeed = mStyle === 'FOUNDRY_YARD' ? 1013 : 991;
      for (let x = 0; x < BUF_W; x++) {
        let az = (camAngle + (x * invBufW - 0.5) * 1.35) % twoPi;
        if (az < 0) az += twoPi;
        const u = az / twoPi;
        const sec = Math.floor(u * 36);
        const h = hash2d(sec, 23, skySeed);
        const frac = h > 0.55 ? 0.08 + h * 0.14 : 0.03 + h * 0.06;
        farTop[x] = Math.max(0, Math.floor(horizonRow - frac * fc.projH * 0.55));
      }
      const invSkyH = 1 / Math.max(1, BUF_H * 0.56);
      const isFoundry = mStyle === 'FOUNDRY_YARD';
      const silR = isFoundry ? 24 : 10;
      const silG = isFoundry ? 12 : 14;
      const silB = isFoundry ? 13 : 12;
      for (let y = 0; y < horizonRow; y++) {
        const skyElev = (horizonRow - y) * invSkyH;
        const gradT = skyElev <= 0 ? 1 : skyElev >= 1 ? 0 : 1 - skyElev;
        const baseR = ctR + (cbR - ctR) * gradT;
        const baseG = ctG + (cbG - ctG) * gradT;
        const baseB = ctB + (cbB - ctB) * gradT;
        const rowOff = y * BUF_W;
        const bayerRow = (y & 3) * 4;
        for (let x = 0; x < BUF_W; x += 2) {
          let r = baseR;
          let g = baseG;
          let b = baseB;
          if (y >= farTop[x]) {
            r = r * 0.42 + silR;
            g = g * 0.42 + silG;
            b = b * 0.42 + silB;
          }
          const dither = BAYER_4X4[bayerRow + (x & 3)] * 0.55;
          const skyCol = packRgba(r + dither, g + dither, b + dither);
          u32[rowOff + x] = skyCol;
          if (x + 1 < BUF_W) u32[rowOff + x + 1] = skyCol;
        }
      }
      return;
    }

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

    const winGain = fc.look?.look.skyWindows ?? 1;
    const spireTop = state.megaSpireTop;
    const winMask = state.megaWinMask;
    const gantryRib = state.megaGantryRib;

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
      farTop[x] = Math.max(0, Math.floor(horizonRow - farBlock * fc.projH * 0.62));

      // Deeper, taller monolithic spires behind primary blocks
      const spireSec = Math.floor(u * 28);
      const spireH = hash2d(spireSec, 53, styleSeed);
      const spireFrac = spireH > 0.52 ? 0.42 + spireH * 0.48 : 0.12 + spireH * 0.16;
      spireTop[x] = Math.max(0, Math.floor(horizonRow - spireFrac * fc.projH * 0.85));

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

    const b1Top = Math.floor(horizonRow - fc.projH * (mStyle === 'TRENCH' ? 0.48 : mStyle === 'GALLERY' ? 0.42 : 0.44));
    const b1Bot = Math.floor(horizonRow - fc.projH * (mStyle === 'TRENCH' ? 0.39 : mStyle === 'GALLERY' ? 0.37 : 0.36));
    const b2Top = Math.floor(horizonRow - fc.projH * (mStyle === 'TRENCH' ? 0.26 : 0.22));
    const b2Bot = Math.floor(horizonRow - fc.projH * (mStyle === 'TRENCH' ? 0.20 : 0.185));
    const upperGantryY = Math.floor(horizonRow - fc.projH * 0.74);
    const beaconRow = b1Bot - 1;
    const isS07Sky = fc.layout.id === 'megastructure-07' && fc.s07CleanMask !== 7;
    const s07SkySlice = Math.floor(t * 1.8);
    const s07SkyBurst = isS07Sky && hash2d(s07SkySlice, 31, 707) > 0.84;
    const beaconPulse = isS07Sky
      ? 0.52 + 0.48 * Math.sin(t * 1.9 + 0.6 * Math.sin(t * 0.65))
      : 0.55 + 0.45 * Math.sin(t * 1.6);

    for (let y = 0; y < horizonRow; y++) {
      const s07BandHash = s07SkyBurst ? hash2d(y >> 3, s07SkySlice, 919) : 0;
      const s07TearShift = s07BandHash > 0.72 ? Math.round((s07BandHash - 0.86) * 115) : 0;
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

      for (let x = 0; x < BUF_W; x += 2) {
        const sx = s07TearShift !== 0 ? Math.max(0, Math.min(BUF_W - 1, x + s07TearShift)) : x;
        let r = baseR;
        let g = baseG;
        let b = baseB;

        // Deep background monolith spires
        if (y >= spireTop[sx]) {
          const s2 = 0.84 + mistFade * 0.12;
          r *= s2;
          g *= s2;
          b *= s2;
        }
        // Overhead superstructure ribs when pitching upward
        if (inUpperGantry && gantryRib[sx]) {
          r *= 0.62;
          g *= 0.65;
          b *= 0.70;
        }
        // Primary far megastructure blocks
        if (y >= farTop[sx]) {
          const s = 0.70 + mistFade * 0.20;
          r *= s;
          g *= s;
          b *= s;
          if (isWinRow && winMask[sx] && y > farTop[sx] + 4) {
            const wGlow = (1 - mistFade * 0.75) * 0.55 * winGain;
            if (isS07Sky) {
              const faultBit = hash2d(sx >> 2, (y >> 3) + s07SkySlice, 773);
              if (faultBit > 0.42) {
                r += 118 * wGlow;
                g += 20 * wGlow;
                b += 26 * wGlow;
              } else if (faultBit < 0.14) {
                r += 24 * wGlow;
                g += 96 * wGlow;
                b += 126 * wGlow;
              }
            } else if (mStyle === 'GALLERY') {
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
        if (cableCol[sx]) {
          const ck = 0.44 + mistFade * 0.42;
          r *= ck;
          g *= ck;
          b *= ck;
        }
        const mp = midPier[sx];
        if (mp > 0) {
          const ps = mp === 2 ? 0.46 : 0.58;
          const k = ps + mistFade * (1 - ps) * 0.58;
          r *= k;
          g *= k;
          b *= k;
        }
        if (inB1 && !(inB1Hole && trussCut[sx])) {
          r = 10 + mistFade * 14;
          g = 12 + mistFade * 16;
          b = 15 + mistFade * 19;
        }
        if (isBeaconY && beaconCol[sx]) {
          if (isS07Sky) {
            const cyanFlip = hash2d(sx >> 3, s07SkySlice, 787) > 0.72;
            r = (cyanFlip ? 48 : 210) * beaconPulse;
            g = (cyanFlip ? 210 : 28) * beaconPulse;
            b = (cyanFlip ? 240 : 38) * beaconPulse;
          } else if (mStyle === 'GALLERY') {
            r = 196 * beaconPulse;
            g = 212 * beaconPulse;
            b = 228 * beaconPulse;
          } else {
            r = 148 * beaconPulse;
            g = 28 * beaconPulse;
            b = 30 * beaconPulse;
          }
        }
        if (s07TearShift !== 0) {
          r += 24;
          g += 6;
          b += 14;
        }

        const dither = BAYER_4X4[bayerRow + (x & 3)] * 0.55;
        const skyCol = packRgba(r + dither, g + dither, b + dither);
        u32[rowOff + x] = skyCol;
        if (x + 1 < BUF_W) u32[rowOff + x + 1] = skyCol;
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
      const sy = Math.floor(halfHBuf - (0.08 + st.yNorm * 1.25) * (fc.projH * 0.5));
      if (sx >= 0 && sx < BUF_W && sy >= 0 && sy < horizonRow - skyRidge[sx]) {
        u32[sy * BUF_W + sx] = packRgba(st.bright - 10, st.bright, Math.min(255, st.bright + 18));
      }
    }

    // Directional pale moon with craters & halo (scales cleanly with buffer & pitch)
    const moonWorldAngle = -Math.PI * 0.38;
    const moonDiff = normalizeAngleDiff(moonWorldAngle, camAngle);
    const halfFovRad = Math.atan(fc.activeFov);
    if (Math.abs(moonDiff) < halfFovRad * 1.45) {
      const moonCx = BUF_W * 0.5 + (Math.tan(moonDiff) / fc.activeFov) * (BUF_W * 0.5);
      const moonCy = halfHBuf - fc.projH * 0.34;
      const haloR = (54 * fc.projH) / 270;
      const moonR = (11 * fc.projH) / 270;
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
    const ceilPosZ = ceilHeightAboveEye * fc.projH;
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
  curLights: DynamicLight[],
  useLightmap = false,
  curFloorHGrid: number[][] | null = null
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
    staticLmW,
    staticLmH,
    staticLmR,
    staticLmG,
    staticLmB,
    megaStripEnabled,
    megaStripR,
    megaStripG,
    megaStripB,
    megaStripEm,
    megaStripPulse,
    megaStripMask,
    mapW,
    mapH,
  } = fc;
  const { depthBuf, acuityFogLut, acuityFlatLut } = state;
  const isMegaFloorStrip = megaStripEnabled && curH < -0.02 && curH > -0.15;
  const isS07Floor = fc.layout.id === 'megastructure-07';
  const isS07DarkBridge = isS07Floor && curH < -0.015 && curH > -0.08;
  const isS07LitBridgeNS = isS07Floor && curH > 0.015 && curH < 0.045;
  const isS07LitBridgeEW = isS07Floor && curH >= 0.045 && curH < 0.055;
  const isS07LitBridgeDiag = isS07Floor && curH >= 0.055 && curH < 0.08;
  const isS07LitBridge = isS07LitBridgeNS || isS07LitBridgeEW || isS07LitBridgeDiag;
  const s07Breath = isS07Floor ? 0.86 + 0.14 * Math.sin(fc.t * 1.45) : 1;
  const s07SagWave = isS07Floor ? Math.max(0, Math.sin(fc.t * 0.72) * Math.sin(fc.t * 1.13)) : 0;
  const s07CleanFloorTex = isS07Floor && fc.s07CleanTexSet ? fc.s07CleanTexSet.floor : null;
  const s07Mask = isS07Floor ? fc.s07CleanMask : 0;
  const s08GlitchFloorTex = fc.s08GlitchTexSet ? fc.s08GlitchTexSet.floor : null;
  const s08GlitchTick = s08GlitchFloorTex ? ((fc.t * 1.9) | 0) : 0;
  const s07BridgePulse = isS07LitBridge
    ? 0.84 + 0.16 * Math.sin(fc.t * 1.9) - s07SagWave * 0.16
    : 1;
  const hDiff = curEyeZ - curH;
  const hProj = hDiff * fc.projH;
  const elevShade = curH < -0.5 ? 0.84 : curH > 0.5 ? 1.08 : 1.0;
  const curNumLights = curLights.length;
  const bayerCol = i & 3;
  let lr = 0;
  let lg = 0;
  let lb = 0;
  let pixIdx = yClipBottom * BUF_W + i;

  if (!isS07Floor && !s08GlitchFloorTex && !isMegaFloorStrip) {
    const flR = floorTex.r;
    const flG = floorTex.g;
    const flB = floorTex.b;
    const flEm = floorTex.emissive;
    for (let y = yClipBottom; y >= yTop; y--, pixIdx -= BUF_W) {
      const p = y - halfHBuf;
      const rowDist = p > 0.5 ? hProj / p : 48;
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
        if (useLightmap && staticLmR && staticLmG && staticLmB && horizFog < 0.90) {
          const lx = Math.max(0, Math.min(staticLmW - 1, (fx * 2) | 0));
          const ly = Math.max(0, Math.min(staticLmH - 1, (fy * 2) | 0));
          const lIdx = ly * staticLmW + lx;
          lr += staticLmR[lIdx] * elevShade;
          lg += staticLmG[lIdx] * elevShade;
          lb += staticLmB[lIdx] * elevShade;
        }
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

      const emByte = flEm[tidx];
      let tr = flR[tidx];
      let tg = flG[tidx];
      let tb = flB[tidx];
      const em = emByte > 0 ? emByte * (1 / 255) : 0;
      if (flatMix > 0 && em < 0.2) {
        tr += (74 - tr) * flatMix;
        tg += (79 - tg) * flatMix;
        tb += (86 - tb) * flatMix;
      }
      const fr = tr * (lr + em);
      const fg = tg * (lg + em);
      const fb = tb * (lb + em);
      const dither = BAYER_4X4[(y & 3) * 4 + bayerCol] * 0.7;
      depthBuf[pixIdx] = rowDist;
      u32[pixIdx] = packRgba(
        fr + (fogR - fr) * horizFog + dither,
        fg + (fogG - fg) * horizFog + dither,
        fb + (fogB - fb) * horizFog + dither
      );
    }
    return;
  }

  for (let y = yClipBottom; y >= yTop; y--) {
    const p = y - halfHBuf;
    const rowDist = p > 0.5 ? hProj / p : 48;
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
      if (useLightmap && staticLmR && staticLmG && staticLmB && horizFog < 0.90) {
        const lx = Math.max(0, Math.min(staticLmW - 1, (fx * 2) | 0));
        const ly = Math.max(0, Math.min(staticLmH - 1, (fy * 2) | 0));
        const lIdx = ly * staticLmW + lx;
        lr += staticLmR[lIdx] * elevShade;
        lg += staticLmG[lIdx] * elevShade;
        lb += staticLmB[lIdx] * elevShade;
      }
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

    const s07PixelClean = s07CleanFloorTex !== null && isS07PointClean(fx, fy, s07Mask);
    const s08PixelGlitch =
      s08GlitchFloorTex !== null && isS08GlitchCell(Math.floor(fx), Math.floor(fy), s08GlitchTick, true);
    const activeFloorTex = s07PixelClean
      ? s07CleanFloorTex!
      : s08PixelGlitch
        ? s08GlitchFloorTex!
        : floorTex;
    let em = activeFloorTex.emissive[tidx] * (1 / 255);
    let tr = activeFloorTex.r[tidx];
    let tg = activeFloorTex.g[tidx];
    let tb = activeFloorTex.b[tidx];
    if (isS07DarkBridge) {
      // Unpowered extending steel span: charred iron with a steady dim crimson center seam
      const onSeam = (tx >= 62 && tx <= 65) || (ty >= 62 && ty <= 65);
      if (onSeam) {
        tr = 115 * s07Breath; tg = 26; tb = 30; em = 0.28 * s07Breath;
      } else {
        tr *= 0.34;
        tg *= 0.35;
        tb *= 0.40;
        em = 0;
      }
    } else if (isS07LitBridge) {
      // Manually overridden gantry span: steady breathing cyan rails matched to N-S, E-W, or 45-deg NW-SE axis
      const diagDiff = Math.abs(tx - ty);
      const onRail = isS07LitBridgeDiag
        ? (diagDiff >= 7 && diagDiff <= 17)
        : isS07LitBridgeEW
          ? (ty <= 10 || ty >= 117)
          : (tx <= 10 || tx >= 117);
      if (onRail) {
        const sagBlend = s07SagWave * 0.45;
        tr = (74 + 92 * sagBlend) * s07BridgePulse;
        tg = (218 - 72 * sagBlend) * s07BridgePulse;
        tb = (242 - 96 * sagBlend) * s07BridgePulse;
        em = 1.02 * s07BridgePulse;
      } else {
        tr = Math.min(255, tr * 1.06 + 8);
        tg = Math.min(255, tg * 1.10 + 10);
        tb = Math.min(255, tb * 1.14 + 14);
        em = Math.max(em * s07Breath, 0.14);
      }
    } else if (isS07Floor && !s07PixelClean) {
      // Unlinked island platforms & barricades: slow, calm breathing on exposed sub-deck fault traces
      if (em > 0.12) {
        tr = Math.min(255, tr * s07Breath);
        tg = Math.min(255, tg * s07Breath);
        tb = Math.min(255, tb * s07Breath);
        em = Math.min(0.65, em * s07Breath);
      }
    } else if (isMegaFloorStrip && (curFloorHGrid === fc.floorHGrid ? megaStripMask : curFloorHGrid)) {
      const gx = Math.floor(fx);
      const gy = Math.floor(fy);
      let hasE = false;
      let hasW = false;
      let hasS = false;
      let hasN = false;
      if (curFloorHGrid === fc.floorHGrid && megaStripMask) {
        const m = gx >= 0 && gx < mapW && gy >= 0 && gy < mapH ? megaStripMask[gy * mapW + gx] : 0;
        hasE = (m & 1) !== 0;
        hasW = (m & 2) !== 0;
        hasS = (m & 4) !== 0;
        hasN = (m & 8) !== 0;
      } else if (curFloorHGrid) {
        const isStripTile = (v: number | undefined) => v !== undefined && v < -0.02 && v > -0.15;
        hasE = isStripTile(curFloorHGrid[gy]?.[gx + 1]);
        hasW = isStripTile(curFloorHGrid[gy]?.[gx - 1]);
        hasS = isStripTile(curFloorHGrid[gy + 1]?.[gx]);
        hasN = isStripTile(curFloorHGrid[gy - 1]?.[gx]);
      }
      const inH =
        (ty >= 56 && ty <= 71) &&
        ((hasW && tx <= 71) || (hasE && tx >= 56) || (!hasN && !hasS));
      const inV =
        (tx >= 56 && tx <= 71) &&
        ((hasN && ty <= 71) || (hasS && ty >= 56));
      const inHub = tx >= 56 && tx <= 71 && ty >= 56 && ty <= 71;
      if (inH || inV || inHub) {
        const coreH = inH && ty >= 60 && ty <= 67;
        const coreV = inV && tx >= 60 && tx <= 67;
        const coreHub = tx >= 60 && tx <= 67 && ty >= 60 && ty <= 67;
        if (coreH || coreV || coreHub) {
          const dash = (((tx + ty) >> 3) & 3) !== 0 ? 1.0 : 0.72;
          const mul = megaStripPulse * dash;
          tr = megaStripR * mul;
          tg = megaStripG * mul;
          tb = megaStripB * mul;
          em = megaStripEm * megaStripPulse;
        } else {
          tr = 24;
          tg = 28;
          tb = 34;
          em = 0;
        }
      } else {
        tr *= 0.62;
        tg *= 0.64;
        tb *= 0.68;
      }
    }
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
  curLights: DynamicLight[],
  useLightmap = false,
  curFloorHGrid: number[][] | null = null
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
    staticLmW,
    staticLmH,
    staticLmR,
    staticLmG,
    staticLmB,
  } = fc;
  const { depthBuf, acuityFogLut, acuityFlatLut } = state;
  const cDiff = curCeilH - curEyeZ;
  const cProj = cDiff * fc.projH;
  const curNumLights = curLights.length;
  const sofR = soffitTex.r;
  const sofG = soffitTex.g;
  const sofB = soffitTex.b;
  const bayerCol = i & 3;
  let lr = 0;
  let lg = 0;
  let lb = 0;
  let pixIdx = yClipTop * BUF_W + i;
  for (let y = yClipTop; y <= yCeilBot; y++, pixIdx += BUF_W) {
    const p = halfHBuf - y;
    const rowDist = p > 0.5 ? cProj / p : 48;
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
      if (useLightmap && staticLmR && staticLmG && staticLmB && horizFog < 0.90) {
        const lx = Math.max(0, Math.min(staticLmW - 1, (cx * 2) | 0));
        const ly = Math.max(0, Math.min(staticLmH - 1, (cy * 2) | 0));
        const lIdx = ly * staticLmW + lx;
        lr += staticLmR[lIdx] * 0.72;
        lg += staticLmG[lIdx] * 0.72;
        lb += staticLmB[lIdx] * 0.72;
      }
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

    let tr = sofR[tidx];
    let tg = sofG[tidx];
    let tb = sofB[tidx];
    if (flatMix > 0) {
      tr += (62 - tr) * flatMix;
      tg += (67 - tg) * flatMix;
      tb += (74 - tb) * flatMix;
    }
    const cr = tr * lr;
    const cg = tg * lg;
    const cb = tb * lb;
    const dither = BAYER_4X4[(y & 3) * 4 + bayerCol] * 0.7;
    depthBuf[pixIdx] = rowDist;
    u32[pixIdx] = packRgba(
      cr + (fogR - cr) * horizFog + dither,
      cg + (fogG - cg) * horizFog + dither,
      cb + (fogB - cb) * horizFog + dither
    );
  }
}

const NACHT_WALLBUY_BY_MAP = new Map<NachtMapId, Map<number, MegaWeaponId>>();
function getNachtWallBuyMap(mapId?: NachtMapId): Map<number, MegaWeaponId> {
  const key: NachtMapId = mapId ?? 'OUTPOST_NACHT';
  let cached = NACHT_WALLBUY_BY_MAP.get(key);
  if (!cached) {
    cached = new Map(getNachtMapConfig(key).wallBuys.map((wb) => [(wb.y << 8) | wb.x, wb.weaponKey]));
    NACHT_WALLBUY_BY_MAP.set(key, cached);
  }
  return cached;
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
  curLights: DynamicLight[],
  useLightmap = false,
  look: LookRuntime | null = null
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

  const activeTexSet =
    fc.s07CleanTexSet && isS07PointClean(wx + 0.5, wy + 0.5, fc.s07CleanMask)
      ? fc.s07CleanTexSet
      : fc.s08GlitchTexSet && cell === 1 && isS08GlitchCell(wx, wy, (fc.t * 1.9) | 0, false)
        ? fc.s08GlitchTexSet
        : texSet;
  const varHash = (((wx * 73856093) ^ (wy * 19349663)) >>> 8) & 7;
  let wallTex = activeTexSet.wallA;
  if (varHash === 7) wallTex = activeTexSet.wallC;
  else if (varHash === 5 || varHash === 6) wallTex = activeTexSet.wallD;
  else if (varHash === 3 || varHash === 4) wallTex = activeTexSet.wallB;

  let featTex: ProceduralTexture | null = null;
  if (cell === 4) featTex = activeTexSet.bulkhead || null;
  else if (cell === 5) featTex = activeTexSet.obsWindow || null;
  else if (cell === 6) featTex = activeTexSet.terminal || null;
  else if (cell === 7) featTex = activeTexSet.relic || null;
  else if (cell === 8) featTex = activeTexSet.stencil || null;
  else if (cell === 9) featTex = activeTexSet.bulkheadB || null;
  else if (cell === 10) featTex = activeTexSet.weaponLocker || null;
  else if (cell === 11) featTex = activeTexSet.medStation || null;
  else if (cell === 12) featTex = activeTexSet.terminalDead || null;
  else if (cell === 13) featTex = activeTexSet.breakerOff || null;
  else if (cell === 14) featTex = activeTexSet.breakerOn || null;
  else if (cell === 16) featTex = activeTexSet.nachtDoorDebris || null;
  else if (cell === 18) featTex = activeTexSet.nachtStairDebris || activeTexSet.nachtDoorDebris || null;
  else if (cell === 17) {
    if (fc.layout.id === 'mega-nacht-test') {
      const wbKey = getNachtWallBuyMap(fc.layout.nachtMapId).get((wy << 8) | wx);
      if (wbKey === 'VOLT_STRIKER') featTex = activeTexSet.nachtWallBuyVolt || activeTexSet.nachtWallBuy || null;
      else if (wbKey === 'DEFRAGMENTER') featTex = activeTexSet.nachtWallBuyDefrag || activeTexSet.nachtWallBuy || null;
      else if (wbKey === 'ARC_LANCE') featTex = activeTexSet.nachtWallBuyArc || activeTexSet.nachtWallBuy || null;
      else if (wbKey === 'RAIL_MAGNUM') featTex = activeTexSet.nachtWallBuyRail || activeTexSet.nachtWallBuy || null;
      else featTex = activeTexSet.nachtWallBuy || null;
    } else {
      featTex = activeTexSet.nachtWallBuy || null;
    }
  }

  if (look) {
    const alert = fc.layout.id === 'megastructure-03' && cell === 6;
    const baseZ = curH > -5.5 ? curH : 0.0;
    const want = alert ? 1.68 : cell === 4 || cell === 9 ? 1.48 : cell === 13 || cell === 14 ? 1.58 : cell === 7 ? 1.85 : 1.38;
    drawLookWall(
      fc, look, wallTex, featTex, i, wx, wy, cell, side, nextDist, drawStart, drawEnd, tileWallH, curH, curEyeZ,
      curCamX, curCamY, curRayDirX, curRayDirY, curLanX, curLanY, curLights,
      Math.min(want, Math.max(0.5, tileWallH - baseZ)),
      baseZ,
      alert ? 0.68 + 0.32 * Math.sin(fc.t * 10.5) : 0
    );
    return;
  }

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
  if (useLightmap && fc.staticLmR && fc.staticLmG && fc.staticLmB && horizFog < 0.92) {
    const lx = Math.max(0, Math.min(fc.staticLmW - 1, ((worldHitX - curRayDirX * 0.05) * 2) | 0));
    const ly = Math.max(0, Math.min(fc.staticLmH - 1, ((worldHitY - curRayDirY * 0.05) * 2) | 0));
    const lIdx = ly * fc.staticLmW + lx;
    lr += fc.staticLmR[lIdx] * sideShade;
    lg += fc.staticLmG[lIdx] * sideShade;
    lb += fc.staticLmB[lIdx] * sideShade;
  }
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

  const isS03AlertTerm = fc.layout.id === 'megastructure-03' && cell === 6;
  const s03AlertPulse = isS03AlertTerm ? 0.68 + 0.32 * Math.sin(fc.t * 10.5) : 0;
  const doorBaseH = curH > -5.5 ? curH : 0.0;
  const rawFeatH =
    isS03AlertTerm
      ? 1.68
      : cell === 16
        ? 1.95
        : cell === 17
          ? 1.48
          : cell === 4 || cell === 9
            ? 1.48
            : cell === 13 || cell === 14
              ? 1.58
              : cell === 7
                ? 1.85
                : 1.38;
  const featH = Math.min(rawFeatH, Math.max(0.5, tileWallH - doorBaseH));
  const zStep = nextDist / fc.projH;
  let worldZ = curEyeZ - (drawStart - halfHBuf) * zStep;
  let pixIdx = drawStart * BUF_W + i;
  const bayerCol = i & 3;

  if (!featTex && !isS03AlertTerm) {
    const wR = wallTex.r;
    const wG = wallTex.g;
    const wB = wallTex.b;
    const wEm = wallTex.emissive;
    const invHorizFog = 1 - horizFog;
    const fogTermR = fogR * horizFog;
    const fogTermG = fogG * horizFog;
    const fogTermB = fogB * horizFog;
    const lrFog = lr * invHorizFog;
    const lgFog = lg * invHorizFog;
    const lbFog = lb * invHorizFog;
    for (let y = drawStart; y <= drawEnd; y++, worldZ -= zStep, pixIdx += BUF_W) {
      const texY = (((64.0 - worldZ) * 0.5 * TEX_SIZE) | 0) & TEX_MASK;
      const tidx = (texY << 7) | texX;
      const emByte = wEm[tidx];
      const dither = BAYER_4X4[(y & 3) * 4 + bayerCol] * 0.7;
      depthBuf[pixIdx] = nextDist;
      if (emByte === 0 && flatMix === 0 && worldZ >= -1.5 && worldZ <= 3.6) {
        u32[pixIdx] = packRgba(
          wR[tidx] * lrFog + fogTermR + dither,
          wG[tidx] * lgFog + fogTermG + dither,
          wB[tidx] * lbFog + fogTermB + dither
        );
        continue;
      }
      const em = emByte * (1 / 255);
      let tr = wR[tidx];
      let tg = wG[tidx];
      let tb = wB[tidx];
      if (flatMix > 0 && em < 0.25) {
        tr += (76 - tr) * flatMix;
        tg += (81 - tg) * flatMix;
        tb += (88 - tb) * flatMix;
      }
      const pitShade = worldZ < -1.5 ? Math.max(0.28, 1 + (worldZ + 1.5) * 0.16) : 1.0;
      const wr = tr * (lr * pitShade + em);
      const wg = tg * (lg * pitShade + em);
      const wb = tb * (lb * pitShade + em);
      const vertFog =
        worldZ > 3.6
          ? Math.min(0.84, (worldZ - 3.6) / 8.2)
          : worldZ < -2.0
            ? Math.min(0.92, (-2.0 - worldZ) / 6.5)
            : 0;
      const rawFog = vertFog === 0 ? horizFog : 1 - (1 - horizFog) * (1 - vertFog);
      const effFog = em > 0.5 ? rawFog * 0.35 : rawFog;
      u32[pixIdx] = packRgba(
        wr + (fogR - wr) * effFog + dither,
        wg + (fogG - wg) * effFog + dither,
        wb + (fogB - wb) * effFog + dither
      );
    }
    return;
  }

  for (let y = drawStart; y <= drawEnd; y++, worldZ -= zStep, pixIdx += BUF_W) {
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
    let em = tex.emissive[tidx] * (1 / 255);
    let tr = tex.r[tidx];
    let tg = tex.g[tidx];
    let tb = tex.b[tidx];
    if (isS03AlertTerm && tex === featTex) {
      if (em > 0.15) {
        const hi = em > 0.6;
        tr = 255;
        tg = hi ? 84 + 70 * s03AlertPulse : 44 + 42 * s03AlertPulse;
        tb = hi ? 34 : 18;
        em = Math.min(1.85, (hi ? 1.35 : 0.95) * (0.82 + 0.38 * s03AlertPulse));
      } else {
        tr = Math.min(255, tr + 38 * s03AlertPulse);
        tg = Math.min(255, tg + 8 * s03AlertPulse);
      }
    }
    if (flatMix > 0 && em < 0.25) {
      tr += (76 - tr) * flatMix;
      tg += (81 - tg) * flatMix;
      tb += (88 - tb) * flatMix;
    }
    const pitShade = worldZ < -1.5 ? Math.max(0.28, 1 + (worldZ + 1.5) * 0.16) : 1.0;
    const wr = tr * (lr * pitShade + em);
    const wg = tg * (lg * pitShade + em);
    const wb = tb * (lb * pitShade + em);
    const dither = BAYER_4X4[(y & 3) * 4 + bayerCol] * 0.7;

    const vertFog =
      worldZ > 3.6
        ? Math.min(0.84, (worldZ - 3.6) / 8.2)
        : worldZ < -2.0
          ? Math.min(0.92, (-2.0 - worldZ) / 6.5)
          : 0;
    const rawFog = 1 - (1 - horizFog) * (1 - vertFog);
    const effFog =
      isS03AlertTerm && tex === featTex && em > 0.4
        ? rawFog * 0.12
        : em > 0.5
          ? rawFog * 0.35
          : rawFog;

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
  curRayDirY: number,
  look: LookRuntime | null = null,
  curLanX = curCamX,
  curLanY = curCamY,
  curLights: DynamicLight[] = NO_LIGHTS
): void {
  if (look) {
    drawLookFace(
      fc, look, fc.texSet.wallA, i, side, nextDist, yDropTop, yDropBot, null, curEyeZ,
      curCamX, curCamY, curRayDirX, curRayDirY, curLanX, curLanY, curLights
    );
    return;
  }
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
  const hdrR = hdrTex.r;
  const hdrG = hdrTex.g;
  const hdrB = hdrTex.b;
  const zStep = nextDist / fc.projH;
  let worldZ = curEyeZ - (yDropTop - halfHBuf) * zStep;
  let pixIdx = yDropTop * BUF_W + i;
  const bayerCol = i & 3;

  for (let y = yDropTop; y <= yDropBot; y++, worldZ -= zStep, pixIdx += BUF_W) {
    const texY = (((64.0 - worldZ) * 0.5 * TEX_SIZE) | 0) & TEX_MASK;
    const tidx = (texY << 7) | texX;
    let tr = hdrR[tidx];
    let tg = hdrG[tidx];
    let tb = hdrB[tidx];
    if (flatMix > 0) {
      tr += (74 - tr) * flatMix;
      tg += (79 - tg) * flatMix;
      tb += (86 - tb) * flatMix;
    }
    const wr = tr * lr;
    const wg = tg * lg;
    const wb = tb * lb;
    const dither = BAYER_4X4[(y & 3) * 4 + bayerCol] * 0.7;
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
  curRayDirY: number,
  look: LookRuntime | null = null,
  curLanX = curCamX,
  curLanY = curCamY,
  curLights: DynamicLight[] = NO_LIGHTS
): void {
  if (look) {
    drawLookFace(
      fc, look, fc.texSet.wallA, i, side, nextDist, drawStart, drawEnd, nextH, curEyeZ,
      curCamX, curCamY, curRayDirX, curRayDirY, curLanX, curLanY, curLights
    );
    return;
  }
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
  const worldHitX = curCamX + curRayDirX * nextDist;
  const worldHitY = curCamY + curRayDirY * nextDist;
  const riserTex =
    fc.s07CleanTexSet && isS07PointClean(worldHitX, worldHitY, fc.s07CleanMask)
      ? fc.s07CleanTexSet.wallA
      : fc.s08GlitchTexSet && isS08GlitchCell(Math.floor(worldHitX), Math.floor(worldHitY), (fc.t * 1.9) | 0, false)
        ? fc.s08GlitchTexSet.wallA
        : texSet.wallA;
  const sideShade = side === 1 ? 0.72 : 0.92;
  const lanAtt = lanStrength / (1 + nextDist * nextDist * 0.17);
  const lr = (baseAmbient + lanAtt * lanR) * sideShade;
  const lg = (baseAmbient + lanAtt * lanG) * sideShade;
  const lb = (baseAmbient + lanAtt * lanB) * sideShade;
  const aIdxRiser = nextDist <= 0 ? 0 : nextDist >= 47.9375 ? 767 : (nextDist * 16) | 0;
  const horizFog = acuityFogLut[aIdxRiser];
  const flatMix = acuityFlatLut[aIdxRiser];

  const rR = riserTex.r;
  const rG = riserTex.g;
  const rB = riserTex.b;
  const zStep = nextDist / fc.projH;
  let worldZ = curEyeZ - (drawStart - halfHBuf) * zStep;
  let pixIdx = drawStart * BUF_W + i;
  const bayerCol = i & 3;

  for (let y = drawStart; y <= drawEnd; y++, worldZ -= zStep, pixIdx += BUF_W) {
    const isLip = y === drawStart && y === yRiserTop;
    const texY = (((nextH - worldZ) * TEX_SIZE) | 0) & TEX_MASK;
    const tidx = (texY << 7) | texX;
    let tr = rR[tidx];
    let tg = rG[tidx];
    let tb = rB[tidx];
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
    const dither = BAYER_4X4[(y & 3) * 4 + bayerCol] * 0.7;
    depthBuf[pixIdx] = nextDist;
    u32[pixIdx] = packRgba(
      wr + (fogR - wr) * horizFog + dither,
      wg + (fogG - wg) * horizFog + dither,
      wb + (fogB - wb) * horizFog + dither
    );
  }
}

const beamLooks: Array<LookRuntime | null> = [null, null, null, null];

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

    const bLook = beamLooks[b];
    if (bLook) {
      drawLookBeam(
        fc, bLook, soffitTex, fasciaTex, i, bTop, bBot, dEnt, dExt, cH, tH, inside, bEyeZ,
        bCamX, bCamY, bDirX, bDirY, bLook === fc.look ? fc.dynOnlyLights : NO_LIGHTS
      );
      continue;
    }

    const yEntTop = Math.floor(halfHBuf + ((bEyeZ - tH) * fc.projH) / dEnt);
    const yEntBot = Math.floor(halfHBuf + ((bEyeZ - cH) * fc.projH) / dEnt);

    if (bEyeZ < cH - 0.02) {
      const yFarCeil = Math.ceil(halfHBuf + ((bEyeZ - cH) * fc.projH) / dExt);
      const sStart = Math.max(bTop, inside ? 0 : yEntBot + 1);
      const sEnd = Math.min(bBot, Math.floor(halfHBuf) - 1, yFarCeil);
      const cDiff = cH - bEyeZ;
      for (let y = sStart; y <= sEnd; y++) {
        const p = halfHBuf - y;
        const rowDist = p > 0.5 ? (cDiff * fc.projH) / p : 48;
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
          const worldZ = bEyeZ - ((y - halfHBuf) * dEnt) / fc.projH;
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

const NACHT_PLANK_BANDS: ReadonlyArray<readonly [number, number]> = [
  [0.56, 0.72],
  [0.84, 1.00],
  [1.12, 1.28],
  [1.40, 1.56],
];

function compositeBarricadeSlats(
  fc: FramePassContext,
  i: number,
  slatCount: number
): void {
  const { state, u32, BUF_W, halfHBuf, fogR, fogG, fogB } = fc;
  const {
    depthBuf,
    slatDist,
    slatWallX,
    slatPlanks,
    slatEyeZ,
    slatClipTop,
    slatClipBot,
    slatR,
    slatG,
    slatB,
    slatFog,
  } = state;

  for (let s = slatCount - 1; s >= 0; s--) {
    const sDist = slatDist[s];
    const wX = slatWallX[s];
    const planks = slatPlanks[s];
    const sEyeZ = slatEyeZ[s];
    const cTop = slatClipTop[s];
    const cBot = slatClipBot[s];
    if (cTop > cBot) continue;

    const slr = slatR[s];
    const slg = slatG[s];
    const slb = slatB[s];
    const sFog = slatFog[s];

    // Steel window jamb framing (z = 0.44 .. 1.85) so breached windows remain readable
    if (wX < 0.085 || wX > 0.915) {
      const jTop = Math.max(cTop, Math.floor(halfHBuf + ((sEyeZ - 1.85) * fc.projH) / sDist));
      const jBot = Math.min(cBot, Math.ceil(halfHBuf + ((sEyeZ - 0.44) * fc.projH) / sDist));
      const isEdge = wX > 0.065 && wX < 0.935;
      for (let y = jTop; y <= jBot; y++) {
        const pixIdx = y * BUF_W + i;
        if (sDist >= depthBuf[pixIdx]) continue;
        const jr = (isEdge ? 72 : 44) * slr;
        const jg = (isEdge ? 82 : 52) * slg;
        const jb = (isEdge ? 94 : 62) * slb;
        const dither = BAYER_4X4[(y & 3) * 4 + (i & 3)] * 0.65;
        depthBuf[pixIdx] = sDist;
        u32[pixIdx] = packRgba(
          jr + (fogR - jr) * sFog + dither,
          jg + (fogG - jg) * sFog + dither,
          jb + (fogB - jb) * sFog + dither
        );
      }
    }

    // Weathered timber barricade planks with alternating tilt, iron nail plates & splintered grain
    const grain = Math.sin(wX * 36) * 11;
    const isClamp = wX < 0.16 || wX > 0.84;
    const isNailBolt = (Math.abs(wX - 0.11) < 0.022 || Math.abs(wX - 0.89) < 0.022);
    const fullPlanks = Math.floor(planks);
    const animFrac = planks - fullPlanks;
    const drawCount = Math.min(NACHT_PLANK_BANDS.length, animFrac > 0.02 ? fullPlanks + 1 : fullPlanks);
    for (let p = 0; p < drawCount; p++) {
      const band = NACHT_PLANK_BANDS[p];
      if (!band) break;
      const isAnimPlank = p === fullPlanks && animFrac > 0.02;
      const animDrop = isAnimPlank ? (1 - animFrac) * 0.34 : 0;
      const snapEm = isAnimPlank && animFrac > 0.80 ? 0.55 : 0;
      const tilt = (p % 2 === 0 ? 1 : -1) * (wX - 0.5) * 0.044;
      const clampRust = isClamp && Math.sin(wX * 40 + p * 3) > 0.3 ? 12 : 0;
      const knotMatch = !isClamp && Math.abs(wX - (0.34 + p * 0.11)) < 0.04;
      const plankTone = 0.86 + (p % 2) * 0.14;
      const yTopF = halfHBuf + ((sEyeZ - (band[1] - animDrop + tilt)) * fc.projH) / sDist;
      const yBotF = halfHBuf + ((sEyeZ - (band[0] - animDrop + tilt)) * fc.projH) / sDist;
      const invSpan = 1 / Math.max(1, yBotF - yTopF);
      const yTop = Math.max(cTop, Math.floor(yTopF));
      const yBot = Math.min(cBot, Math.ceil(yBotF));
      for (let y = yTop; y <= yBot; y++) {
        const pixIdx = y * BUF_W + i;
        if (sDist >= depthBuf[pixIdx]) continue;
        const vNorm = (y - yTopF) * invSpan;
        let br: number;
        let bg: number;
        let bb: number;
        let em = snapEm;
        if (isClamp) {
          if (isNailBolt && (Math.abs(vNorm - 0.28) < 0.14 || Math.abs(vNorm - 0.72) < 0.14)) {
            br = 128;
            bg = 132;
            bb = 138;
          } else {
            const cShade = vNorm < 0.16 ? 1.15 : vNorm > 0.84 ? 0.52 : 0.92;
            br = (48 + clampRust) * cShade;
            bg = 50 * cShade;
            bb = (54 - clampRust * 0.4) * cShade;
          }
        } else {
          const woodGrain = grain + (((((y + p * 3) ^ ((wX * 32) | 0)) & 7) - 3.5) * 2.5);
          const knot = knotMatch && Math.abs(vNorm - 0.5) < 0.22 ? -28 : 0;
          const bevel = vNorm < 0.16 ? 1.26 : vNorm > 0.80 ? 0.46 : 1.0;
          br = Math.max(20, Math.min(220, (118 + woodGrain + knot) * bevel * plankTone));
          bg = Math.max(15, Math.min(180, (82 + woodGrain * 0.7 + knot * 0.7) * bevel * plankTone));
          bb = Math.max(10, Math.min(130, (48 + woodGrain * 0.45 + knot * 0.5) * bevel * plankTone));
        }
        const wr = br * (slr + em);
        const wg = bg * (slg + em);
        const wb = bb * (slb + em);
        const effFog = em > 0.4 ? sFog * 0.35 : sFog;
        const dither = BAYER_4X4[(y & 3) * 4 + (i & 3)] * 0.65;
        depthBuf[pixIdx] = sDist;
        u32[pixIdx] = packRgba(
          wr + (fogR - wr) * effFog + dither,
          wg + (fogG - wg) * effFog + dither,
          wb + (fogB - wb) * effFog + dither
        );
      }
    }
  }
}

const S03_MAX_SEGS = 48;
const S03_PITCH = 4.0;
const S03_SLAB_T = 0.42;
const s03SegSide = new Int8Array(S03_MAX_SEGS);
const s03SegEnt = new Float32Array(S03_MAX_SEGS);
const s03SegExt = new Float32Array(S03_MAX_SEGS);
const s03SegH0 = new Float32Array(S03_MAX_SEGS);

function isSector03RingCell(wx: number, wy: number, floorHGrid: number[][] | null): boolean {
  if (!floorHGrid) return false;
  if (wx < 12 || wx > 19 || wy < 12 || wy > 19) return false;
  if (wx >= 14 && wx <= 17 && wy >= 14 && wy <= 17) return false;
  const h = floorHGrid[wy]?.[wx];
  return h !== undefined && h > -5.5;
}

function getSector03RingH0(wx: number, wy: number): number {
  if (wy >= 18) {
    if (wx <= 13) return 3.5;
    if (wx === 14) return 3.75;
    if (wx <= 16) return 0.0;
    if (wx === 17) return 0.25;
    return 0.5;
  }
  if (wy <= 13) {
    if (wx >= 18) return 1.5;
    if (wx === 17) return 1.75;
    if (wx >= 15) return 2.0;
    if (wx === 14) return 2.25;
    return 2.5;
  }
  if (wx >= 18) {
    if (wy === 17) return 0.75;
    if (wy >= 15) return 1.0;
    return 1.25;
  }
  if (wy === 14) return 2.75;
  if (wy <= 16) return 3.0;
  return 3.25;
}

function drawSector03HelixColumn(
  fc: FramePassContext,
  floorTex: ProceduralTexture,
  soffitTex: ProceduralTexture,
  i: number,
  segCount: number,
  curEyeZ: number,
  curCamX: number,
  curCamY: number,
  curRayDirX: number,
  curRayDirY: number,
  curLanX: number,
  curLanY: number,
  curLights: DynamicLight[],
  useLightmap = false
): void {
  if (segCount <= 0) return;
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
  const riserTex = texSet.wallA;
  const { look } = fc;
  const nose = look?.look.stepLight;
  const curNumLights = look ? 0 : curLights.length;

  for (let s = 0; s < segCount; s++) {
    const dEnt = s03SegEnt[s];
    if (dEnt > 12) break;
    const dExt = s03SegExt[s];
    if (dExt <= dEnt + 1e-4) continue;
    const h0 = s03SegH0[s];
    const side = s03SegSide[s];
    const kCenter = Math.round((curEyeZ - h0) / S03_PITCH);

    for (let k = kCenter - 1; k <= kCenter + 1; k++) {
      const topZ = h0 + k * S03_PITCH;
      const botZ = topZ - S03_SLAB_T;
      if (topZ < curEyeZ - 3.65 || botZ > curEyeZ + 3.65) continue;

      // 1. Entry vertical fascia / stair riser at dEnt
      if (side >= 0 && dEnt > 0.085) {
        const yTopF = halfHBuf + ((curEyeZ - topZ) * fc.projH) / dEnt;
        const yBotF = halfHBuf + ((curEyeZ - botZ) * fc.projH) / dEnt;
        const fStart = Math.max(0, Math.floor(yTopF));
        const fEnd = Math.min(BUF_H - 1, Math.ceil(yBotF));
        if (fStart <= fEnd) {
          let wallX = side === 0 ? curCamY + dEnt * curRayDirY : curCamX + dEnt * curRayDirX;
          wallX -= Math.floor(wallX);
          const texX = wallTexU(wallX, side, curRayDirX, curRayDirY);
          const sideShade = side === 1 ? 0.72 : 0.90;
          const hx = curCamX + curRayDirX * dEnt;
          const hy = curCamY + curRayDirY * dEnt;
          const ldx0 = hx - curLanX;
          const ldy0 = hy - curLanY;
          const lanAtt = lanStrength / (1 + (ldx0 * ldx0 + ldy0 * ldy0) * 0.17);
          let lr = (baseAmbient + lanAtt * lanR) * sideShade;
          let lg = (baseAmbient + lanAtt * lanG) * sideShade;
          let lb = (baseAmbient + lanAtt * lanB) * sideShade;
          const aIdx = dEnt <= 0 ? 0 : dEnt >= 47.9375 ? 767 : (dEnt * 16) | 0;
          const horizFog = acuityFogLut[aIdx];
          const flatMix = acuityFlatLut[aIdx];
          if (curNumLights > 0 && horizFog < 0.92) {
            for (let l = 0; l < curNumLights; l++) {
              const lt = curLights[l];
              const ldx = hx - lt.x;
              const ldy = hy - lt.y;
              const d2 = ldx * ldx + ldy * ldy;
              if (d2 * lt.invRadiusSq < 1) {
                const att = (1 - d2 * lt.invRadiusSq) * lt.intensity * sideShade;
                lr += lt.r * att;
                lg += lt.g * att;
                lb += lt.b * att;
              }
            }
          }
          if (look) {
            lightProp(fc, look, hx - curRayDirX * 0.05, hy - curRayDirY * 0.05, curLanX, curLanY, fc.dynOnlyLights);
            lr = LOOK_LIGHT[0] * sideShade;
            lg = LOOK_LIGHT[1] * sideShade;
            lb = LOOK_LIGHT[2] * sideShade;
          }
          const midZ = (topZ + botZ) * 0.5;
          const vertFog =
            midZ > curEyeZ + 1.7
              ? Math.min(1.0, (midZ - (curEyeZ + 1.7)) / 1.65)
              : midZ < curEyeZ - 1.7
                ? Math.min(1.0, (curEyeZ - 1.7 - midZ) / 1.65)
                : 0;
          const effFog = 1 - (1 - horizFog) * (1 - vertFog);

          for (let y = fStart; y <= fEnd; y++) {
            const pixIdx = y * BUF_W + i;
            if (dEnt >= depthBuf[pixIdx]) continue;
            const worldZ = curEyeZ - ((y - halfHBuf) * dEnt) / fc.projH;
            const texY = (((64.0 - worldZ) * 0.5 * TEX_SIZE) | 0) & TEX_MASK;
            const tidx = (texY << 7) | texX;
            let tr = riserTex.r[tidx];
            let tg = riserTex.g[tidx];
            let tb = riserTex.b[tidx];
            if (flatMix > 0) {
              tr += (72 - tr) * flatMix;
              tg += (77 - tg) * flatMix;
              tb += (84 - tb) * flatMix;
            }
            const edgeShade = y === fStart ? 1.12 : y === fEnd ? 0.68 : 1.0;
            let wr = tr * lr * edgeShade;
            let wg = tg * lg * edgeShade;
            let wb = tb * lb * edgeShade;
            const under = topZ - worldZ;
            if (nose && under > 0.025 && under < 0.06) {
              wr = nose[0] * nose[3];
              wg = nose[1] * nose[3];
              wb = nose[2] * nose[3];
            }
            const dither = BAYER_4X4[(y & 3) * 4 + (i & 3)] * 0.7;
            depthBuf[pixIdx] = dEnt;
            u32[pixIdx] = packRgba(
              wr + (fogR - wr) * effFog + dither,
              wg + (fogG - wg) * effFog + dither,
              wb + (fogB - wb) * effFog + dither
            );
          }
        }
      }

      // 2. Top walkable tread (visible when camera eye is above topZ)
      if (curEyeZ > topZ + 0.01) {
        const hDiff = curEyeZ - topZ;
        const yFar = Math.max(Math.ceil(halfHBuf) + 1, Math.floor(halfHBuf + (hDiff * fc.projH) / dExt));
        const yNear = Math.min(BUF_H - 1, Math.ceil(halfHBuf + (hDiff * fc.projH) / dEnt));
        if (yFar <= yNear) {
          const vertFog =
            topZ < curEyeZ - 1.7 ? Math.min(1.0, (curEyeZ - 1.7 - topZ) / 1.65) : 0;
          const elevShade = topZ < curEyeZ - 1.2 ? 0.84 : 1.02;
          let lr = baseAmbient * elevShade;
          let lg = baseAmbient * elevShade;
          let lb = baseAmbient * elevShade;
          let litInit = false;
          for (let y = yFar; y <= yNear; y++) {
            const p = y - halfHBuf;
            if (p <= 0.5) continue;
            let rowDist = (hDiff * fc.projH) / p;
            if (rowDist < dEnt) rowDist = dEnt;
            else if (rowDist > dExt) rowDist = dExt;
            const pixIdx = y * BUF_W + i;
            if (rowDist >= depthBuf[pixIdx]) continue;
            const fx = curCamX + curRayDirX * rowDist;
            const fy = curCamY + curRayDirY * rowDist;
            const tx = ((fx * TEX_SIZE) | 0) & TEX_MASK;
            const ty = ((fy * TEX_SIZE) | 0) & TEX_MASK;
            const tidx = (ty << 7) | tx;
            const aIdx = rowDist <= 0 ? 0 : rowDist >= 47.9375 ? 767 : (rowDist * 16) | 0;
            const horizFog = acuityFogLut[aIdx];
            const flatMix = acuityFlatLut[aIdx];
            const effFog = 1 - (1 - horizFog) * (1 - vertFog);
            if (!litInit || (y & 3) === 0) {
              litInit = true;
              const ldx0 = fx - curLanX;
              const ldy0 = fy - curLanY;
              const lanFalloff = lanStrength / (1 + (ldx0 * ldx0 + ldy0 * ldy0) * 0.16);
              lr = (baseAmbient + lanFalloff * lanR) * elevShade;
              lg = (baseAmbient + lanFalloff * lanG) * elevShade;
              lb = (baseAmbient + lanFalloff * lanB) * elevShade;
              if (look) {
                lightProp(fc, look, fx, fy, curLanX, curLanY, fc.dynOnlyLights);
                lr = LOOK_LIGHT[0] * elevShade;
                lg = LOOK_LIGHT[1] * elevShade;
                lb = LOOK_LIGHT[2] * elevShade;
              }
              if (curNumLights > 0 && effFog < 0.90) {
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
            let tr = floorTex.r[tidx];
            let tg = floorTex.g[tidx];
            let tb = floorTex.b[tidx];
            if (flatMix > 0) {
              tr += (68 - tr) * flatMix;
              tg += (73 - tg) * flatMix;
              tb += (80 - tb) * flatMix;
            }
            const cr = tr * lr;
            const cg = tg * lg;
            const cb = tb * lb;
            const dither = BAYER_4X4[(y & 3) * 4 + (i & 3)] * 0.7;
            depthBuf[pixIdx] = rowDist;
            u32[pixIdx] = packRgba(
              cr + (fogR - cr) * effFog + dither,
              cg + (fogG - cg) * effFog + dither,
              cb + (fogB - cb) * effFog + dither
            );
          }
        }
      }

      // 3. Underside soffit (visible when camera eye is below botZ)
      if (curEyeZ < botZ - 0.01) {
        const cDiff = botZ - curEyeZ;
        const yNear = Math.max(0, Math.floor(halfHBuf - (cDiff * fc.projH) / dEnt));
        const yFar = Math.min(Math.floor(halfHBuf) - 1, Math.ceil(halfHBuf - (cDiff * fc.projH) / dExt));
        if (yNear <= yFar) {
          const vertFog =
            botZ > curEyeZ + 1.7 ? Math.min(1.0, (botZ - (curEyeZ + 1.7)) / 1.65) : 0;
          for (let y = yNear; y <= yFar; y++) {
            const p = halfHBuf - y;
            if (p <= 0.5) continue;
            let rowDist = (cDiff * fc.projH) / p;
            if (rowDist < dEnt) rowDist = dEnt;
            else if (rowDist > dExt) rowDist = dExt;
            const pixIdx = y * BUF_W + i;
            if (rowDist >= depthBuf[pixIdx]) continue;
            const cx = curCamX + curRayDirX * rowDist;
            const cy = curCamY + curRayDirY * rowDist;
            const tx = ((cx * TEX_SIZE) | 0) & TEX_MASK;
            const ty = ((cy * TEX_SIZE) | 0) & TEX_MASK;
            const tidx = (ty << 7) | tx;
            const aIdx = rowDist <= 0 ? 0 : rowDist >= 47.9375 ? 767 : (rowDist * 16) | 0;
            const horizFog = acuityFogLut[aIdx];
            const flatMix = acuityFlatLut[aIdx];
            const effFog = 1 - (1 - horizFog) * (1 - vertFog);
            const lanFalloff = lanStrength / (1 + rowDist * rowDist * 0.18);
            let lr = baseAmbient * 0.72 + lanFalloff * lanR * 0.56;
            let lg = baseAmbient * 0.72 + lanFalloff * lanG * 0.56;
            let lb = baseAmbient * 0.72 + lanFalloff * lanB * 0.56;
            if (look) {
              if (y === yNear || (y & 3) === 0) lightProp(fc, look, cx, cy, curLanX, curLanY, NO_LIGHTS);
              lr = LOOK_LIGHT[0] * 0.7;
              lg = LOOK_LIGHT[1] * 0.7;
              lb = LOOK_LIGHT[2] * 0.7;
            }
            let tr = soffitTex.r[tidx];
            let tg = soffitTex.g[tidx];
            let tb = soffitTex.b[tidx];
            if (flatMix > 0) {
              tr += (58 - tr) * flatMix;
              tg += (63 - tg) * flatMix;
              tb += (70 - tb) * flatMix;
            }
            const cr = tr * lr;
            const cg = tg * lg;
            const cb = tb * lb;
            const dither = BAYER_4X4[(y & 3) * 4 + (i & 3)] * 0.7;
            depthBuf[pixIdx] = rowDist;
            u32[pixIdx] = packRgba(
              cr + (fogR - cr) * effFog + dither,
              cg + (fogG - cg) * effFog + dither,
              cb + (fogB - cb) * effFog + dither
            );
          }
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

  const isSector03Helix = layout.id === 'megastructure-03';
  const floorTex = texSet.floor;
  const ceilHGrid = layout.ceilH || null;
  const ceilTopGrid = layout.ceilTopH || null;
  const wallHGrid = layout.wallH || null;
  const soffitTex = texSet.soffit || texSet.wallA;
  const baseLayerKey = activeBaseKey;
  const baseActiveLights = activeLights;
  const baseLook = fc.look;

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
    let curLook = baseLook;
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
    let s03SegCount = 0;
    let s03OpenSeg = -1;
    let s03PrevRingH = -1.0;
    const startWx = ((mapX % mapW) + mapW) % mapW;
    const startWy = ((mapY % mapH) + mapH) % mapH;
    const startIsS03Ring = isSector03Helix && isSector03RingCell(startWx, startWy, curFloorHGrid);
    if (startIsS03Ring) {
      s03SegSide[0] = -1;
      s03SegEnt[0] = 0.08;
      s03SegExt[0] = 48;
      s03SegH0[0] = getSector03RingH0(startWx, startWy);
      s03PrevRingH = getCellFloorH(curFloorHGrid, startWx, startWy, mapW, mapH);
      s03SegCount = 1;
      s03OpenSeg = 0;
    }
    let curH = startIsS03Ring ? -14.0 : getCellFloorH(curFloorHGrid, mapX, mapY, mapW, mapH);
    let curCeilH = getCellCeilH(curCeilHGrid, mapX, mapY, mapW, mapH);
    let curCeilTop = getCellCeilTop(curCeilTopGrid, mapX, mapY, mapW, mapH);
      let hitWallDist = 48;
      let isPrimaryBranch = true;
      let drawAbyss = true;
      zBufferLowDist[i] = 999;
      zBufferLowY[i] = BUF_H;

      let beamCount = 0;
      let openBeamIdx = -1;
      let slatCount = 0;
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
        beamLooks[0] = curLook;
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

          if (s03OpenSeg !== -1) {
            s03SegExt[s03OpenSeg] = nextDist;
            s03OpenSeg = -1;
          }

          let mayCrossPortal = false;
          let checkAxis: 'X' | 'Y' = 'X';
          let checkDir = 0;
          let planeCoord = 0;
          if (curPortals.length > 0 && portalBounces < 4) {
            checkAxis = side === 0 ? 'X' : 'Y';
            checkDir = side === 0 ? stepX : stepY;
            planeCoord = side === 0 ? (stepX > 0 ? mapX : mapX + 1) : (stepY > 0 ? mapY : mapY + 1);
            for (let pi = 0; pi < curPortals.length; pi++) {
              const pl = curPortals[pi].src;
              if (pl.axis === checkAxis && pl.dir === checkDir && planeCoord === pl.coord) {
                mayCrossPortal = true;
                break;
              }
            }
          }

          let deferFloor = false;
          let deferCeil = false;
          if (
            !isSector03Helix &&
            !mayCrossPortal &&
            guard < maxDdaSteps &&
            (theme.wrapAround || (mapX >= 0 && mapX < mapW && mapY >= 0 && mapY < mapH))
          ) {
            const pwx = ((mapX % mapW) + mapW) % mapW;
            const pwy = ((mapY % mapH) + mapH) % mapH;
            if (!isSolidDungeonTile(curGrid[pwy][pwx])) {
              const pH = getCellFloorH(curFloorHGrid, pwx, pwy, mapW, mapH);
              const pCh = getCellCeilH(curCeilHGrid, pwx, pwy, mapW, mapH);
              const pCth = getCellCeilTop(curCeilTopGrid, pwx, pwy, mapW, mapH);
              deferFloor = Math.abs(pH - curH) < 0.001;
              deferCeil =
                Math.abs(pCh - curCeilH) < 0.001 &&
                (pCth >= 50) === (curCeilTop >= 50);
            }
          }

          if (deferFloor && deferCeil) {
            continue;
          }

          const useLm = curLayerId === baseLayerKey && fc.staticLmR !== null;
          const spanLights = curLook
            ? curLayerId === baseLayerKey
              ? fc.dynOnlyLights
              : NO_LIGHTS
            : useLm
              ? fc.dynOnlyLights
              : curLights;

          // 1. Draw walkable floor span of the cell we are exiting (curH, pre-portal transform!)
          if (!deferFloor && curH > -5.5 && curEyeZ > curH + 0.01) {
            const yFar = Math.floor(halfHBuf + ((curEyeZ - curH) * fc.projH) / nextDist);
            const yTop = Math.max(yClipTop, Math.ceil(halfHBuf) + 1, yFar);
            if (yTop <= yClipBottom) {
              if (curLook) {
                drawLookFloor(
                  fc,
                  curLook,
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
                  spanLights,
                  curFloorHGrid
                );
              } else {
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
                  spanLights,
                  useLm,
                  curFloorHGrid
                );
              }
              yClipBottom = yTop - 1;
            }
          }

          // 2. Draw enclosed ceiling soffit of cell we are exiting (when ceilTopH >= 50)
          if (!deferCeil && curCeilH < 50 && curCeilTop >= 50 && curCeilH > curEyeZ + 0.01 && yClipTop <= yClipBottom) {
            const yCeilFar = Math.ceil(halfHBuf + ((curEyeZ - curCeilH) * fc.projH) / nextDist);
            const yCeilBot = Math.min(yClipBottom, Math.floor(halfHBuf) - 1, yCeilFar);
            if (yClipTop <= yCeilBot) {
              if (curLook) {
                drawLookCeil(
                  fc,
                  curLook,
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
                  spanLights
                );
              } else {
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
                  spanLights,
                  useLm,
                  curFloorHGrid
                );
              }
              yClipTop = yCeilBot + 1;
            }
          }

          if (yClipTop > yClipBottom) break;

          // 3. Visual non-Euclidean rigid portal intercept
          let portalWarped = false;
          if (mayCrossPortal) {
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
                  const yApTop = Math.floor(halfHBuf + ((curEyeZ - pl.apertureMaxZ) * fc.projH) / nextDist);
                  if (yApTop > wTop) wTop = yApTop;
                }
                if (pl.apertureMinZ !== undefined) {
                  const yApBot = Math.floor(halfHBuf + ((curEyeZ - pl.apertureMinZ) * fc.projH) / nextDist);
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
                      let upperClipBot = wTop - 1;
                      if (uCh < 50 && uCth >= 50 && uCh < curCeilH - 0.01) {
                        const topRefH = curCeilH < 50 ? curCeilH : theme.wallHeightScale;
                        const yDropTop = Math.max(
                          yClipTop,
                          Math.floor(halfHBuf + ((curEyeZ - topRefH) * fc.projH) / nextDist)
                        );
                        const yDropBot = Math.min(
                          upperClipBot,
                          Math.floor(halfHBuf + ((curEyeZ - uCh) * fc.projH) / nextDist)
                        );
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
                            curRayDirY,
                            curLook,
                            curLanX,
                            curLanY,
                            spanLights
                          );
                          upperClipBot = yDropTop - 1;
                        }
                        // Enclosed ceiling (uCth >= 50) has no over-roof view; pixels above topRefH are open sky.
                        upperClipBot = yClipTop - 1;
                      }
                      if (yClipTop <= upperClipBot) {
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
                        yClipBottom: upperClipBot,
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
                  curLook = getFrameLook(fc, tEntry.layerId);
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

          if (!theme.wrapAround && (mapX < 0 || mapX >= mapW || mapY < 0 || mapY >= mapH)) {
            if (openBeamIdx !== -1) {
              beamExit[openBeamIdx] = nextDist;
              openBeamIdx = -1;
            }
            break;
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
            if (cell === 15) {
              const SILL_H = 0.44;
              const LINTEL_H = 1.85;
              const ySillTopF = halfHBuf + ((curEyeZ - SILL_H) * fc.projH) / nextDist;
              if (SILL_H > curH + 0.01) {
                const sillStart = Math.max(yClipTop, Math.floor(ySillTopF));
                const sillEnd = Math.min(BUF_H - 1, yClipBottom);
                if (sillStart <= sillEnd) {
                  drawHeightmapWallSpan(
                    fc,
                    i,
                    wx,
                    wy,
                    1,
                    side,
                    nextDist,
                    sillStart,
                    sillEnd,
                    SILL_H,
                    curH,
                    curEyeZ,
                    curCamX,
                    curCamY,
                    curRayDirX,
                    curRayDirY,
                    curLanX,
                    curLanY,
                    spanLights,
                    useLm,
                    curLook
                  );
                }
                if (nextDist < zBufferLowDist[i]) {
                  zBufferLowDist[i] = nextDist;
                  zBufferLowY[i] = Math.max(0, Math.floor(ySillTopF));
                }
                yClipBottom = Math.min(yClipBottom, Math.floor(ySillTopF) - 1);
              }
              const topRefH = curCeilH < 50 ? curCeilH : theme.wallHeightScale;
              if (topRefH > LINTEL_H + 0.01 && yClipTop <= yClipBottom) {
                const yDropTop = Math.max(
                  yClipTop,
                  Math.floor(halfHBuf + ((curEyeZ - topRefH) * fc.projH) / nextDist)
                );
                const yDropBot = Math.min(
                  yClipBottom,
                  Math.floor(halfHBuf + ((curEyeZ - LINTEL_H) * fc.projH) / nextDist)
                );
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
                    curRayDirY,
                    curLook,
                    curLanX,
                    curLanY,
                    spanLights
                  );
                  yClipTop = Math.min(yClipBottom + 1, yDropBot + 1);
                }
              }
              const planks = Math.max(
                0,
                Math.min(4, Math.round(curWallHGrid ? (curWallHGrid[wy]?.[wx] ?? 0) : 0))
              );
              if (slatCount < 4 && yClipTop <= yClipBottom) {
                let sWallX =
                  side === 0
                    ? curCamY + nextDist * curRayDirY
                    : curCamX + nextDist * curRayDirX;
                sWallX -= Math.floor(sWallX);
                const sideShade = side === 1 ? 0.78 : 1.0;
                const worldHitX = curCamX + curRayDirX * nextDist;
                const worldHitY = curCamY + curRayDirY * nextDist;
                const lanDx = worldHitX - curLanX;
                const lanDy = worldHitY - curLanY;
                const lanAtt = fc.lanStrength / (1 + (lanDx * lanDx + lanDy * lanDy) * 0.17);
                let slr = (fc.baseAmbient + lanAtt * fc.lanR) * sideShade;
                let slg = (fc.baseAmbient + lanAtt * fc.lanG) * sideShade;
                let slb = (fc.baseAmbient + lanAtt * fc.lanB) * sideShade;
                const aIdxW = nextDist <= 0 ? 0 : nextDist >= 47.9375 ? 767 : (nextDist * 16) | 0;
                const sFog = state.acuityFogLut[aIdxW];
                if (sFog < 0.92) {
                  if (useLm && fc.staticLmR && fc.staticLmG && fc.staticLmB) {
                    const lx = Math.max(0, Math.min(fc.staticLmW - 1, ((worldHitX - curRayDirX * 0.05) * 2) | 0));
                    const ly = Math.max(0, Math.min(fc.staticLmH - 1, ((worldHitY - curRayDirY * 0.05) * 2) | 0));
                    const lIdx = ly * fc.staticLmW + lx;
                    slr += fc.staticLmR[lIdx] * sideShade;
                    slg += fc.staticLmG[lIdx] * sideShade;
                    slb += fc.staticLmB[lIdx] * sideShade;
                  }
                  for (let l = 0; l < spanLights.length; l++) {
                    const lt = spanLights[l];
                    const ldx = worldHitX - lt.x;
                    const ldy = worldHitY - lt.y;
                    const d2 = ldx * ldx + ldy * ldy;
                    if (d2 * lt.invRadiusSq < 1) {
                      const att = (1 - d2 * lt.invRadiusSq) * lt.intensity * sideShade;
                      slr += lt.r * att;
                      slg += lt.g * att;
                      slb += lt.b * att;
                    }
                  }
                }
                state.slatDist[slatCount] = nextDist;
                state.slatWallX[slatCount] = sWallX;
                state.slatPlanks[slatCount] = planks;
                state.slatEyeZ[slatCount] = curEyeZ;
                state.slatClipTop[slatCount] = yClipTop;
                state.slatClipBot[slatCount] = yClipBottom;
                state.slatR[slatCount] = slr;
                state.slatG[slatCount] = slg;
                state.slatB[slatCount] = slb;
                state.slatFog[slatCount] = sFog;
                slatCount++;
              }
              curH = SILL_H;
              curCeilH = LINTEL_H;
              curCeilTop = 99;
              continue;
            }
            if (cell === 16 && curWallHGrid && curWallHGrid[wy][wx] > 0.005) {
              const doorCeil = curCeilH < 50 ? curCeilH : theme.wallHeightScale;
              const doorLift = curWallHGrid[wy][wx] * Math.max(1.2, doorCeil - curH);
              const doorBotH = curH + doorLift;
              if (doorBotH < doorCeil - 0.01 && yClipTop <= yClipBottom) {
                const dTop = Math.max(yClipTop, Math.floor(halfHBuf + ((curEyeZ - doorCeil) * fc.projH) / nextDist));
                const dBot = Math.min(yClipBottom, Math.floor(halfHBuf + ((curEyeZ - doorBotH) * fc.projH) / nextDist));
                if (dTop <= dBot) {
                  drawHeightmapWallSpan(
                    fc,
                    i,
                    wx,
                    wy,
                    16,
                    side,
                    nextDist,
                    dTop,
                    dBot,
                    doorCeil,
                    doorBotH,
                    curEyeZ,
                    curCamX,
                    curCamY,
                    curRayDirX,
                    curRayDirY,
                    curLanX,
                    curLanY,
                    spanLights,
                    useLm,
                    curLook
                  );
                }
                yClipTop = Math.max(yClipTop, dBot + 1);
              }
              continue;
            }
            const tileWallH = curWallHGrid && curWallHGrid[wy][wx] > 0 ? curWallHGrid[wy][wx] : theme.wallHeightScale;
            const isLowWall = tileWallH < theme.wallHeightScale - 0.05;

            if (isLowWall && tileWallH <= curH + 0.01) {
              curH = tileWallH;
              continue;
            }

            const drawStartF = halfHBuf + ((curEyeZ - tileWallH) * fc.projH) / nextDist;
            const drawStart = Math.max(yClipTop, Math.floor(drawStartF));
            const drawEnd = Math.min(BUF_H - 1, yClipBottom);

            if (drawStart <= drawEnd) {
              const wallBaseH =
                isSector03Helix
                  ? cell === 6 || cell === 12
                    ? -1.0
                    : curH > -5.5
                      ? curH
                      : s03PrevRingH
                  : curH;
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
                wallBaseH,
                curEyeZ,
                curCamX,
                curCamY,
                curRayDirX,
                curRayDirY,
                curLanX,
                curLanY,
                spanLights,
                useLm,
                curLook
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
            const yDropTop = Math.max(yClipTop, Math.floor(halfHBuf + ((curEyeZ - topRefH) * fc.projH) / nextDist));
            const yDropBot = Math.min(yClipBottom, Math.floor(halfHBuf + ((curEyeZ - nextCeilH) * fc.projH) / nextDist));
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
                curRayDirY,
                curLook,
                curLanX,
                curLanY,
                spanLights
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
            beamLooks[beamCount] = curLook;
            openBeamIdx = beamCount;
            beamCount++;
          }

          // 6. Open cell — vertical floor step riser (nextH > curH)
          const enteringS03Ring = isSector03Helix && isSector03RingCell(wx, wy, curFloorHGrid);
          if (enteringS03Ring) {
            s03PrevRingH = getCellFloorH(curFloorHGrid, wx, wy, mapW, mapH);
            const nextH0 = getSector03RingH0(wx, wy);
            if (
              s03SegCount > 0 &&
              s03SegExt[s03SegCount - 1] === nextDist &&
              s03SegH0[s03SegCount - 1] === nextH0
            ) {
              s03SegExt[s03SegCount - 1] = 48;
              s03OpenSeg = s03SegCount - 1;
            } else if (s03SegCount < S03_MAX_SEGS) {
              s03SegSide[s03SegCount] = side;
              s03SegEnt[s03SegCount] = nextDist;
              s03SegExt[s03SegCount] = 48;
              s03SegH0[s03SegCount] = nextH0;
              s03OpenSeg = s03SegCount;
              s03SegCount++;
            }
            curH = -14.0;
          } else {
            const nextH = getCellFloorH(curFloorHGrid, wx, wy, mapW, mapH);
            if (nextH > curH + 0.01 && nextH > -5.5) {
              const yRiserTop = Math.floor(halfHBuf + ((curEyeZ - nextH) * fc.projH) / nextDist);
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
                  curRayDirY,
                  curLook,
                  curLanX,
                  curLanY,
                  spanLights
                );
                if (nextDist < zBufferLowDist[i]) {
                  zBufferLowDist[i] = nextDist;
                  zBufferLowY[i] = Math.max(0, yRiserTop);
                }
                yClipBottom = drawStart - 1;
              }
            }
            curH = nextH;
          }
          curCeilH = nextCeilH;
          curCeilTop = nextCeilTop;
        }

        // Abyssal pit void below horizon for primary slice
        if (drawAbyss && yClipTop <= yClipBottom) {
          const abyssStart = Math.max(yClipTop, Math.ceil(halfHBuf) + 1, 0);
          if (curLook?.look.pit) {
            drawLookPit(fc, curLook, i, abyssStart, yClipBottom, curEyeZ, curCamX, curCamY, curRayDirX, curRayDirY);
            yClipBottom = abyssStart - 1;
          }
          const isS07Pit = fc.layout.id === 'megastructure-07' && fc.s07CleanMask !== 7;
          const pitSlice = isS07Pit ? Math.floor(fc.t * 9.0) : 0;
          for (let y = yClipBottom; y >= abyssStart; y--) {
            const depthT = Math.min(1, (y - halfHBuf) / Math.max(1, BUF_H - halfHBuf));
            const dither = BAYER_4X4[(y & 3) * 4 + (i & 3)] * 0.6;
            let pr = fogR + (pitFogR - fogR) * depthT + dither;
            let pg = fogG + (pitFogG - fogG) * depthT + dither;
            let pb = fogB + (pitFogB - fogB) * depthT + dither;
            if (isS07Pit && depthT > 0.16 && (y & 7) === (pitSlice & 7)) {
              const pNoise = hash2d(i >> 3, y + pitSlice * 13, 823);
              if (pNoise > 0.945) {
                pr += 58 * (1 - depthT * 0.45);
                pg += 8;
                pb += 14;
              } else if (pNoise < 0.025) {
                pr += 12;
                pg += 42 * (1 - depthT * 0.45);
                pb += 54 * (1 - depthT * 0.45);
              }
            }
            u32[y * BUF_W + i] = packRgba(pr, pg, pb);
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
        curLook = getFrameLook(fc, curLayerId);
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
      if (slatCount > 0) {
        compositeBarricadeSlats(fc, i, slatCount);
      }

      if (isSector03Helix && s03SegCount > 0) {
        drawSector03HelixColumn(
          fc,
          floorTex,
          soffitTex,
          i,
          s03SegCount,
          eyeZ,
          camX,
          camY,
          initRayDirX,
          initRayDirY,
          lanX,
          lanY,
          baseActiveLights
        );
      }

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
    kind:
      | 'MEGA_CHAIN'
      | 'CONDUIT_STACK'
      | 'SIGNAL_PYLON'
      | 'FLOOR_CONDUIT'
      | 'MEGA_VENT'
      | 'CARD_MONUMENT'
      | 'OBS_BOOTH'
      | 'MYSTERY_BOX'
      | 'PERK_VITAL'
      | 'PERK_RELOAD'
      | 'PERK_OVERDRIVE'
      | 'PAP_MACHINE'
      | 'NACHT_RADIO'
      | 'NACHT_DROP'
      | 'STALKER'
      | 'MEGA_ENEMY'
      | 'MEGA_PROJ'
      | 'COOP_PLAYER'
      | MegaDecorKind;
    decor?: DungeonSceneryProp;
    megaEnemy?: FpsMegaEnemy;
    megaProj?: FpsMegaProjectile;
    nachtDrop?: FpsNachtDrop;
    coopPlayer?: FpsCoopPlayer;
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
    if (
      sc.kind !== 'MEGA_CHAIN' &&
      sc.kind !== 'CONDUIT_STACK' &&
      sc.kind !== 'SIGNAL_PYLON' &&
      sc.kind !== 'FLOOR_CONDUIT' &&
      sc.kind !== 'MEGA_VENT' &&
      sc.kind !== 'CARD_MONUMENT' &&
      sc.kind !== 'OBS_BOOTH' &&
      sc.kind !== 'MYSTERY_BOX' &&
      sc.kind !== 'PERK_VITAL' &&
      sc.kind !== 'PERK_RELOAD' &&
      sc.kind !== 'PERK_OVERDRIVE' &&
      sc.kind !== 'PAP_MACHINE' &&
      sc.kind !== 'NACHT_RADIO' &&
      !isMegaDecor(sc.kind)
    ) continue;
    const rx = wrapRel(sc.x + 0.5 - camX, mapW, theme.wrapAround);
    const ry = wrapRel(sc.y + 0.5 - camY, mapH, theme.wrapAround);
    const ty = invDetBuf * (-planeY * rx + planeX * ry);
    if (ty <= 0.18 || ty > 44) continue;
    const tx = invDetBuf * (dirY * rx - dirX * ry);
    if (Math.abs(tx) > ty * 1.15 + 1.5) continue;
    const fh = getCellFloorH(floorHGrid, Math.floor(sc.x), Math.floor(sc.y), mapW, mapH);
    const ch = getCellCeilH(ceilHGrid, Math.floor(sc.x), Math.floor(sc.y), mapW, mapH);
    const cth = getCellCeilTop(ceilTopGrid, Math.floor(sc.x), Math.floor(sc.y), mapW, mapH);
    bufProps.push({
      kind: sc.kind,
      decor: sc,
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

  if (fc.nachtDrops && fc.nachtDrops.length > 0) {
    for (const dr of fc.nachtDrops) {
      const rx = wrapRel(dr.x - camX, mapW, theme.wrapAround);
      const ry = wrapRel(dr.y - camY, mapH, theme.wrapAround);
      const ty = invDetBuf * (-planeY * rx + planeX * ry);
      if (ty > 0.18 && ty < 44.0) {
        const tx = invDetBuf * (dirY * rx - dirX * ry);
        if (Math.abs(tx) <= ty * 1.15 + 1.2) {
          const dgx = Math.floor(dr.x);
          const dgy = Math.floor(dr.y);
          const fh = getCellFloorH(floorHGrid, dgx, dgy, mapW, mapH);
          const ch = getCellCeilH(ceilHGrid, dgx, dgy, mapW, mapH);
          const cth = getCellCeilTop(ceilTopGrid, dgx, dgy, mapW, mapH);
          bufProps.push({
            kind: 'NACHT_DROP',
            nachtDrop: dr,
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
  }

  if (fc.nachtCoopPlayers && fc.nachtCoopPlayers.length > 0) {
    const camFloor = camX < 32 ? 1 : 2;
    for (const cp of fc.nachtCoopPlayers) {
      if (layout.id === 'mega-nacht-test' && (cp.x < 32 ? 1 : 2) !== camFloor) continue;
      const rx = wrapRel(cp.x - camX, mapW, theme.wrapAround);
      const ry = wrapRel(cp.y - camY, mapH, theme.wrapAround);
      const ty = invDetBuf * (-planeY * rx + planeX * ry);
      if (ty > 0.22 && ty < 46.0) {
        const tx = invDetBuf * (dirY * rx - dirX * ry);
        if (Math.abs(tx) <= ty * 1.15 + 1.2) {
          const cgx = Math.floor(cp.x);
          const cgy = Math.floor(cp.y);
          const fh = getCellFloorH(floorHGrid, cgx, cgy, mapW, mapH);
          const ch = getCellCeilH(ceilHGrid, cgx, cgy, mapW, mapH);
          const cth = getCellCeilTop(ceilTopGrid, cgx, cgy, mapW, mapH);
          bufProps.push({
            kind: 'COOP_PLAYER',
            coopPlayer: cp,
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
      if (
        sc.kind !== 'MEGA_CHAIN' &&
        sc.kind !== 'CONDUIT_STACK' &&
        sc.kind !== 'SIGNAL_PYLON' &&
        sc.kind !== 'FLOOR_CONDUIT' &&
        sc.kind !== 'MEGA_VENT' &&
        sc.kind !== 'CARD_MONUMENT' &&
        sc.kind !== 'OBS_BOOTH' &&
        sc.kind !== 'MYSTERY_BOX' &&
        sc.kind !== 'PERK_VITAL' &&
        sc.kind !== 'PERK_RELOAD' &&
        sc.kind !== 'PERK_OVERDRIVE' &&
        sc.kind !== 'PAP_MACHINE' &&
        sc.kind !== 'NACHT_RADIO' &&
        !isMegaDecor(sc.kind)
      ) continue;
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
        decor: sc,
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

    if (slot.targetLayerId === activeBaseLayerId || slot.targetLayerId === '__base') {
      if (megaEnemies && megaEnemies.length > 0) {
        for (const en of megaEnemies) {
          if (en.state === 'DEAD') continue;
          const px = en.x;
          const py = en.y;
          if (signedDistToPlane(px, py, slot.exitPlane) > 0.15) continue;
          const rx = px - slot.vCamX;
          const ry = py - slot.vCamY;
          const ty = sInvDet * (-slot.vPlaneY * rx + slot.vPlaneX * ry);
          if (ty <= 0.18 || ty > 44) continue;
          const tx = sInvDet * (slot.vDirY * rx - slot.vDirX * ry);
          if (Math.abs(tx) > ty * 1.15 + 1.5) continue;
          const egx = ((Math.floor(px) % mapW) + mapW) % mapW;
          const egy = ((Math.floor(py) % mapH) + mapH) % mapH;
          const fh = tFhGrid[egy][egx];
          const ch = tChGrid ? tChGrid[egy][egx] : 99;
          const cth = tCthGrid ? tCthGrid[egy][egx] : 99;
          bufProps.push({
            kind: 'MEGA_ENEMY',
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
            megaEnemy: en,
          });
        }
      }
      if (megaProjectiles && megaProjectiles.length > 0) {
        for (const pr of megaProjectiles) {
          const px = pr.x;
          const py = pr.y;
          if (signedDistToPlane(px, py, slot.exitPlane) > 0.15) continue;
          const rx = px - slot.vCamX;
          const ry = py - slot.vCamY;
          const ty = sInvDet * (-slot.vPlaneY * rx + slot.vPlaneX * ry);
          if (ty <= 0.14 || ty > 44) continue;
          const tx = sInvDet * (slot.vDirY * rx - slot.vDirX * ry);
          if (Math.abs(tx) > ty * 1.15 + 1.2) continue;
          const pgx = ((Math.floor(px) % mapW) + mapW) % mapW;
          const pgy = ((Math.floor(py) % mapH) + mapH) % mapH;
          const fh = tFhGrid[pgy][pgx];
          bufProps.push({
            kind: 'MEGA_PROJ',
            wx: px,
            wy: py,
            rx,
            ry,
            tx,
            ty,
            floorZ: fh < -5.5 ? 0 : fh,
            ceilZ: 99,
            underCeil: false,
            vEyeZ: slot.vEyeZ,
            vLanX: slot.vCamX,
            vLanY: slot.vCamY,
            lights: tLights,
            portalSlot: slot,
            megaProj: pr,
          });
        }
      }
      if (fc.nachtDrops && fc.nachtDrops.length > 0) {
        for (const dr of fc.nachtDrops) {
          const px = dr.x;
          const py = dr.y;
          if (signedDistToPlane(px, py, slot.exitPlane) > 0.15) continue;
          const rx = px - slot.vCamX;
          const ry = py - slot.vCamY;
          const ty = sInvDet * (-slot.vPlaneY * rx + slot.vPlaneX * ry);
          if (ty <= 0.18 || ty > 44) continue;
          const tx = sInvDet * (slot.vDirY * rx - slot.vDirX * ry);
          if (Math.abs(tx) > ty * 1.15 + 1.2) continue;
          const dgx = ((Math.floor(px) % mapW) + mapW) % mapW;
          const dgy = ((Math.floor(py) % mapH) + mapH) % mapH;
          const fh = tFhGrid[dgy][dgx];
          bufProps.push({
            kind: 'NACHT_DROP',
            wx: px,
            wy: py,
            rx,
            ry,
            tx,
            ty,
            floorZ: fh < -5.5 ? 0 : fh,
            ceilZ: 99,
            underCeil: false,
            vEyeZ: slot.vEyeZ,
            vLanX: slot.vCamX,
            vLanY: slot.vCamY,
            lights: tLights,
            portalSlot: slot,
            nachtDrop: dr,
          });
        }
      }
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

  // Keep only the single closest visible projection per dynamic entity so
  // looping corridors don't mirror enemies, projectiles, or the Stalker infinitely.
  const bestDynIdx = new Map<string, number>();
  let writeIdx = 0;
  for (let i = 0; i < bufProps.length; i++) {
    const bp = bufProps[i];
    const dynKey =
      bp.kind === 'MEGA_ENEMY' && bp.megaEnemy
        ? `E:${bp.megaEnemy.id}`
        : bp.kind === 'MEGA_PROJ' && bp.megaProj
          ? `P:${bp.megaProj.id}`
          : bp.kind === 'STALKER'
            ? 'S:STALKER'
            : null;
    if (!dynKey) {
      bufProps[writeIdx++] = bp;
      continue;
    }
    if (bp.portalSlot) {
      const sxf = BUF_W * 0.5 * (1 + bp.tx / bp.ty);
      const halfPx = (0.75 * fc.projH) / bp.ty;
      if (sxf + halfPx < bp.portalSlot.minCol || sxf - halfPx > bp.portalSlot.maxCol) {
        continue;
      }
    }
    const prevIdx = bestDynIdx.get(dynKey);
    if (prevIdx === undefined) {
      bestDynIdx.set(dynKey, writeIdx);
      bufProps[writeIdx++] = bp;
    } else if (bp.ty < bufProps[prevIdx].ty) {
      bufProps[prevIdx] = bp;
    }
  }
  bufProps.length = writeIdx;

  bufProps.sort((a, b) => b.ty - a.ty);

  const acuityFogLut = state.acuityFogLut;
  const acuityFlatLut = state.acuityFlatLut;

  for (let bIdx = 0; bIdx < bufProps.length; bIdx++) {
    const bp = bufProps[bIdx];
    const dist = bp.ty;
    const projScale = fc.projH / dist;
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

    const bpLook = bp.portalSlot ? getFrameLook(fc, bp.portalSlot.targetLayerId) : fc.look;
    if (bpLook) {
      const near = !bp.portalSlot || bp.portalSlot.targetLayerId === activeBaseLayerId;
      lightProp(fc, bpLook, bp.wx, bp.wy, bp.vLanX, bp.vLanY, near ? fc.dynOnlyLights : NO_LIGHTS);
      lr = LOOK_LIGHT[0];
      lg = LOOK_LIGHT[1];
      lb = LOOK_LIGHT[2];
    }

    if (bp.decor && isMegaDecor(bp.kind)) {
      const d = getMegaDecor(bp.decor as DungeonSceneryProp & { kind: MegaDecorKind }, bp.floorZ, bp.ceilZ, t);
      const k = d.energy ? Math.min(1, Math.max(0, (dist - 0.7) / 1.6)) : 1;
      if (k <= 0) continue;
      drawWorldPropSprite(
        fc,
        d.spr,
        screenXF,
        d.zBot,
        d.w,
        d.h,
        projScale,
        dist,
        d.energy ? d.tint[0] * k : lr,
        d.energy ? d.tint[1] * k : lg,
        d.energy ? d.tint[2] * k : lb,
        horizFog,
        flatMix,
        !d.energy,
        bp.vEyeZ,
        bp.portalSlot,
        d.energy ? 'ENERGY' : 'OPAQUE',
        true
      );
      continue;
    }

    if (bp.kind === 'MEGA_CHAIN') {
      const linkW = 0.62;
      const baseW = 1.12;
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
      const colW = 0.94;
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
    } else if (bp.kind === 'FLOOR_CONDUIT') {
      const pulse = 0.78 + 0.28 * Math.sin(t * 2.8 + bp.wx * 0.7 + bp.wy * 0.5);
      drawWorldPropSprite(
        fc,
        megaSprites.floorConduitRaw,
        screenXF,
        bp.floorZ,
        0.96,
        0.55,
        projScale,
        dist,
        lr * pulse + 0.35 * pulse,
        lg * pulse + 0.14 * pulse,
        lb * pulse + 0.08 * pulse,
        horizFog * 0.72,
        flatMix,
        true,
        bp.vEyeZ,
        bp.portalSlot
      );
    } else if (bp.kind === 'MEGA_VENT') {
      drawWorldPropSprite(
        fc,
        megaSprites.megaVentRaw,
        screenXF,
        bp.floorZ,
        0.92,
        1.61,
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
    } else if (bp.kind === 'SIGNAL_PYLON') {
      const lit = Math.sin(t * 2.1 + bp.wx * 1.3 + bp.wy * 0.7) > -0.15;
      const pySpr = lit ? megaSprites.pylonOnRaw : megaSprites.pylonOffRaw;
      const headroom = bp.ceilZ < 50 ? Math.max(1.85, bp.ceilZ - bp.floorZ - 0.06) : 2.65;
      const pyH = Math.min(2.56, headroom);
      const pyW = pyH * (pySpr.w / pySpr.h);
      drawWorldPropSprite(
        fc,
        pySpr,
        screenXF,
        bp.floorZ,
        pyW,
        pyH,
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
    } else if (bp.kind === 'CARD_MONUMENT') {
      drawWorldPropSprite(
        fc,
        megaSprites.cardMonumentRaw,
        screenXF,
        bp.floorZ,
        1.70,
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
    } else if (bp.kind === 'OBS_BOOTH') {
      drawWorldPropSprite(
        fc,
        megaSprites.obsBoothRaw,
        screenXF,
        bp.floorZ,
        1.68,
        1.52,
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
    } else if (bp.kind === 'MYSTERY_BOX') {
      const glowAmt = fc.nachtBoxGlow ?? 0;
      const isOpen = glowAmt > 0;
      const isReady = fc.nachtBoxWeapon?.phase === 'READY';
      const isUrgent = Boolean(fc.nachtBoxWeapon?.urgent);
      const boxPulse = isOpen
        ? 1.05 + glowAmt * (0.45 + 0.35 * Math.sin(t * (isUrgent ? 18.0 : 10.0)))
        : 0.88 + 0.14 * Math.sin(t * 2.6 + bp.wx);
      drawWorldPropSprite(
        fc,
        isOpen ? megaSprites.mysteryBoxOpenRaw : megaSprites.mysteryBoxRaw,
        screenXF,
        bp.floorZ,
        1.28,
        isOpen ? 1.04 : 0.92,
        projScale,
        dist,
        lr * boxPulse + 0.08 + glowAmt * (isReady ? 0.65 : 0.42),
        lg * boxPulse + 0.14 + glowAmt * (isReady ? 0.78 : 0.72),
        lb * boxPulse + 0.18 + glowAmt * (isReady ? 0.52 : 0.92),
        horizFog,
        flatMix,
        true,
        bp.vEyeZ,
        bp.portalSlot
      );
      if (isOpen) {
        const beamPulse = isUrgent
          ? 0.75 + 0.55 * Math.sin(t * 20.0)
          : isReady
            ? 1.15 + 0.25 * Math.sin(t * 6.0)
            : 0.95 + 0.3 * Math.sin(t * 14.0);
        drawWorldPropSprite(
          fc,
          megaSprites.mysteryBoxBeamRaw,
          screenXF,
          bp.floorZ + 0.55,
          0.92,
          2.25,
          projScale,
          Math.max(0.08, dist - 0.08),
          (isReady ? 1.25 : 0.55) * beamPulse,
          (isReady ? 1.18 : 1.15) * beamPulse,
          (isReady ? 0.65 : 1.55) * beamPulse,
          horizFog * 0.35,
          0,
          false,
          bp.vEyeZ,
          bp.portalSlot
        );
      }
      if (fc.nachtBoxWeapon) {
        const hw = megaSprites.wepIconRaw[fc.nachtBoxWeapon.weaponId];
        if (hw) {
          const rawLift = Math.max(0, Math.min(1, fc.nachtBoxWeapon.lift));
          const easedLift = 1 - Math.pow(1 - rawLift, 3);
          const liftZ = bp.floorZ + 0.66 + easedLift * 0.48 + Math.sin(t * (isReady ? 4.4 : 8.5)) * (isReady ? 0.06 : 0.03);
          const shimmer = isUrgent
            ? 1.2 + 0.6 * Math.sin(t * 22.0)
            : isReady
              ? 1.5 + 0.3 * Math.sin(t * 7.5)
              : 1.15 + 0.28 * Math.sin(t * 16.0);
          const iconScale = isReady ? 1.0 + 0.07 * Math.sin(t * 6.0) : 0.94;
          drawWorldPropSprite(
            fc,
            hw,
            screenXF,
            liftZ,
            0.92 * iconScale,
            0.46 * iconScale,
            projScale,
            Math.max(0.08, dist - 0.14),
            (isReady ? 1.18 : 0.65) * shimmer,
            (isReady ? 1.52 : 1.25) * shimmer,
            (isReady ? 1.45 : 1.60) * shimmer,
            horizFog * 0.45,
            0,
            false,
            bp.vEyeZ,
            bp.portalSlot
          );
        }
      }
    } else if (bp.kind === 'PERK_VITAL' || bp.kind === 'PERK_RELOAD' || bp.kind === 'PERK_OVERDRIVE') {
      const pSpr =
        bp.kind === 'PERK_VITAL'
          ? megaSprites.perkVitalRaw
          : bp.kind === 'PERK_RELOAD'
            ? megaSprites.perkReloadRaw
            : megaSprites.perkOverdriveRaw;
      const pPulse = 0.92 + 0.14 * Math.sin(t * 3.1 + bp.wx);
      drawWorldPropSprite(
        fc,
        pSpr,
        screenXF,
        bp.floorZ,
        0.98,
        1.78,
        projScale,
        dist,
        lr * pPulse + (bp.kind === 'PERK_VITAL' ? 0.26 : bp.kind === 'PERK_OVERDRIVE' ? 0.24 : 0.06),
        lg * pPulse + (bp.kind === 'PERK_RELOAD' ? 0.28 : bp.kind === 'PERK_OVERDRIVE' ? 0.16 : 0.06),
        lb * pPulse + 0.08,
        horizFog,
        flatMix,
        true,
        bp.vEyeZ,
        bp.portalSlot
      );
    } else if (bp.kind === 'PAP_MACHINE') {
      const papSt = fc.nachtPapState;
      const papActive = Boolean(papSt && papSt.phase !== 'IDLE');
      const papPulse = papActive
        ? 1.15 + 0.35 * Math.sin(t * 10.5)
        : 0.92 + 0.14 * Math.sin(t * 2.8);
      drawWorldPropSprite(
        fc,
        megaSprites.papMachineRaw,
        screenXF,
        bp.floorZ,
        1.42,
        1.58,
        projScale,
        dist,
        lr * papPulse + (papActive ? 0.42 : 0.18),
        lg * papPulse + (papActive ? 0.16 : 0.08),
        lb * papPulse + (papActive ? 0.62 : 0.30),
        horizFog,
        flatMix,
        true,
        bp.vEyeZ,
        bp.portalSlot
      );
      if (papSt?.weaponId) {
        const hw = megaSprites.wepIconRaw[papSt.weaponId];
        if (hw) {
          const isReady = papSt.phase === 'READY';
          const liftZ = bp.floorZ + 1.05 + (isReady ? 0.12 : 0.04 * (papSt.progress ?? 0)) + Math.sin(t * 6.0) * 0.05;
          const shimmer = isReady ? 1.55 + 0.35 * Math.sin(t * 9.0) : 1.25 + 0.25 * Math.sin(t * 18.0);
          drawWorldPropSprite(
            fc,
            hw,
            screenXF,
            liftZ,
            0.92,
            0.46,
            projScale,
            Math.max(0.08, dist - 0.16),
            1.45 * shimmer,
            (isReady ? 0.85 : 0.55) * shimmer,
            1.65 * shimmer,
            horizFog * 0.45,
            0,
            false,
            bp.vEyeZ,
            bp.portalSlot
          );
        }
      }
    } else if (bp.kind === 'NACHT_RADIO') {
      const rOn = Boolean(fc.nachtRadioOn);
      const rPulse = rOn ? 1.1 + 0.32 * Math.sin(t * 7.5) : 0.92 + 0.08 * Math.sin(t * 2.2);
      drawWorldPropSprite(
        fc,
        megaSprites.nachtRadioRaw,
        screenXF,
        bp.floorZ,
        0.76,
        0.62,
        projScale,
        dist,
        lr * rPulse + 0.05,
        lg * rPulse + (rOn ? 0.36 : 0.10),
        lb * rPulse + (rOn ? 0.18 : 0.06),
        horizFog,
        flatMix,
        true,
        bp.vEyeZ,
        bp.portalSlot
      );
    } else if (bp.kind === 'NACHT_DROP' && bp.nachtDrop) {
      const dr = bp.nachtDrop;
      if (dr.life < 5.0 && Math.floor(t / 0.14) % 2 === 1) continue;
      const dSpr =
        dr.kind === 'MAX_AMMO'
          ? megaSprites.dropMaxAmmoRaw
          : dr.kind === 'INSTA_KILL'
            ? megaSprites.dropInstaKillRaw
            : dr.kind === 'DOUBLE_POINTS'
              ? megaSprites.dropDoublePointsRaw
              : dr.kind === 'NUKE'
                ? megaSprites.dropNukeRaw
                : megaSprites.dropCarpenterRaw;
      const bobZ = bp.floorZ + 0.34 + Math.sin(dr.bobPhase) * 0.09;
      const pulse = 1.05 + 0.18 * Math.sin(t * 5.2 + dr.bobPhase);
      const [drR, drG, drB] =
        dr.kind === 'MAX_AMMO'
          ? [0.75 * pulse, 1.55 * pulse, 0.85 * pulse]
          : dr.kind === 'INSTA_KILL'
            ? [1.55 * pulse, 0.65 * pulse, 0.65 * pulse]
            : dr.kind === 'DOUBLE_POINTS'
              ? [1.65 * pulse, 1.38 * pulse, 0.45 * pulse]
              : dr.kind === 'NUKE'
                ? [1.75 * pulse, 1.25 * pulse, 0.65 * pulse]
                : [0.70 * pulse, 1.45 * pulse, 1.70 * pulse];
      drawWorldPropSprite(
        fc,
        dSpr,
        screenXF,
        bobZ,
        0.58,
        0.58,
        projScale,
        dist,
        drR,
        drG,
        drB,
        horizFog,
        0,
        false,
        bp.vEyeZ,
        bp.portalSlot
      );
    } else if (bp.kind === 'COOP_PLAYER' && bp.coopPlayer) {
      const cp = bp.coopPlayer;
      const stAny = state as any;
      if (stAny._coopMarkerFrame !== t) {
        stAny._coopMarkerFrame = t;
        stAny._coopFootMarkers = [];
      }
      stAny._coopFootMarkers.push({
        wx: bp.wx,
        wy: bp.wy,
        angle: cp.angle,
        color: cp.downed ? '#ef4444' : (cp.color || '#38bdf8'),
        downed: cp.downed,
        floorZ: bp.floorZ,
        eyeZ: bp.vEyeZ,
        camX,
        camY,
        dirX,
        dirY,
        planeX,
        planeY,
        invDetBuf,
        dist,
      });
      const hex = (cp.color || '#38bdf8').replace('#', '');
      const cr = parseInt(hex.slice(0, 2), 16) / 255 || 0.4;
      const cg = parseInt(hex.slice(2, 4), 16) / 255 || 0.8;
      const cb = parseInt(hex.slice(4, 6), 16) / 255 || 1.0;
      const fireBoost = cp.firing ? 1.42 : 1.0;
      const downPulse = cp.downed ? 0.75 + 0.35 * Math.sin(t * 9) : 1.0;
      const fx = Math.cos(cp.angle);
      const fy = Math.sin(cp.angle);
      const toCamX = camX - bp.wx;
      const toCamY = camY - bp.wy;
      const toCamLen = Math.hypot(toCamX, toCamY) || 1;
      const dotCam = (fx * toCamX + fy * toCamY) / toCamLen;
      const camRightX = -dirY;
      const camRightY = dirX;
      const dotRight = fx * camRightX + fy * camRightY;
      const spr = cp.downed
        ? megaSprites.coopOperativeDownRaw
        : dotCam > 0.58
          ? megaSprites.coopOperativeRaw
          : dotCam < -0.58
            ? megaSprites.coopOperativeBackRaw
            : dotRight >= 0
              ? megaSprites.coopOperativeSideRightRaw
              : megaSprites.coopOperativeSideLeftRaw;
      const sprW = cp.downed ? 0.74 : 0.62;
      const sprH = cp.downed ? 0.45 : 0.94;
      const strideBob = cp.downed ? 0 : Math.abs(Math.sin(t * 6.8 + cp.slot * 1.7)) * 0.022;
      const baseZ = bp.floorZ + strideBob;
      drawWorldPropSprite(
        fc,
        spr,
        screenXF,
        baseZ,
        sprW,
        sprH,
        projScale,
        dist,
        (0.58 + cr * 0.65) * fireBoost * (cp.downed ? 1.35 * downPulse : 1),
        (0.58 + cg * 0.65) * fireBoost * (cp.downed ? 0.55 : 1),
        (0.58 + cb * 0.65) * fireBoost * (cp.downed ? 0.55 : 1),
        horizFog,
        0,
        false,
        bp.vEyeZ,
        bp.portalSlot
      );
      if (cp.firing && dotCam >= -0.62) {
        const flashSideOffset = dotCam > 0.58 ? 0.18 : dotRight >= 0 ? 0.25 : -0.25;
        const flashScreenX = screenXF + flashSideOffset * projScale;
        const flashZ = baseZ + (cp.downed ? 0.22 : 0.46);
        const [fr, fg, fb] =
          cp.weaponId === 'EDISON_GUN'
            ? [1.15, 0.95, 1.9]
            : cp.weaponId === 'DEFRAGMENTER'
              ? [1.9, 1.1, 0.45]
              : cp.weaponId === 'RAIL_MAGNUM'
                ? [1.9, 1.65, 0.55]
                : cp.weaponId === 'ARC_LANCE'
                  ? [0.65, 1.45, 2.0]
                  : cp.weaponId === 'VOLT_STRIKER'
                    ? [0.55, 1.75, 1.95]
                    : [1.85, 1.45, 0.75];
        drawWorldPropSprite(
          fc,
          megaSprites.coopMuzzleFlashRaw,
          flashScreenX,
          flashZ,
          0.28,
          0.28,
          projScale,
          Math.max(0.08, dist - 0.1),
          fr,
          fg,
          fb,
          horizFog * 0.4,
          0,
          false,
          bp.vEyeZ,
          bp.portalSlot
        );
      }
    } else if (bp.kind === 'MEGA_ENEMY' && bp.megaEnemy) {
      const en = bp.megaEnemy;
      if (en.kind === 'FIREWALL_CORE') {
        const isDying = en.destroyProgress !== undefined;
        const dp = Math.max(0, Math.min(1, en.destroyProgress ?? 0));
        if (en.state === 'DEAD' && !isDying) continue;
        if (isDying && dp >= 1) continue;
        const hpRatio = en.maxHp > 0 ? en.hp / en.maxHp : 0;
        const fwSpr = isDying
          ? megaSprites.firewallStage3Raw
          : hpRatio > 0.66
            ? megaSprites.firewallStage1Raw
            : hpRatio > 0.33
              ? megaSprites.firewallStage2Raw
              : megaSprites.firewallStage3Raw;
        const fwFl = Math.max(en.hurtFlash, en.flinch ?? 0);
        const fwTele = en.state === 'TELEGRAPH' ? Math.max(0, Math.min(1, en.telegraphCharge ?? 0)) : 0;
        const hum = 0.92 + Math.sin(en.animPhase * 2.2) * 0.1;

        let fwJitter =
          fwFl > 0
            ? Math.sin(fwFl * 32) * fwFl * 0.04 * projScale
            : fwTele > 0
              ? Math.sin(t * 62) * fwTele * 0.032 * projScale
              : 0;
        let fwR = lr * hum + fwFl * 0.85 + fwTele * 0.95 + (hpRatio <= 0.33 ? 0.22 : 0);
        let fwG = lg * hum + fwFl * 1.15 + fwTele * 1.35;
        let fwB = lb * hum + fwFl * 1.45 + fwTele * 1.65 + (hpRatio > 0.66 ? 0.18 : 0);
        const isS09Relay = en.id.startsWith('s09-relay-');
        const baseFwW = isS09Relay ? 1.10 : 1.88;
        const baseFwH = isS09Relay ? 1.96 : 2.62;
        let fwW = baseFwW;
        let fwH = baseFwH;
        let fwZ = bp.floorZ;

        if (isDying) {
          if (dp < 0.72) {
            const p = dp / 0.72;
            const strobe = Math.sin(t * (36 + p * 44)) > 0 ? 1 : 0;
            fwJitter = Math.sin(t * 92) * (0.045 + p * 0.095) * projScale;
            fwW = baseFwW * (1 + Math.sin(t * 54) * 0.05 * p);
            fwH = baseFwH * (1 - p * 0.14);
            fwR = 1.15 + strobe * (1.1 + p * 0.7);
            fwG = 0.35 + strobe * (0.95 + p * 0.85);
            fwB = 0.25 + strobe * (0.75 + p * 0.95);
          } else {
            const cFrac = (dp - 0.72) / 0.28;
            fwJitter = Math.sin(t * 110) * (1 - cFrac) * 0.08 * projScale;
            fwW = baseFwW * (1 + cFrac * 0.18);
            fwH = baseFwH * 0.86 * Math.max(0.18, 1 - cFrac * 0.78);
            fwZ = bp.floorZ - cFrac * 2.6;
            const flare = 1.9 * (1 - cFrac * 0.55);
            fwR = flare * 1.15;
            fwG = flare * 1.25;
            fwB = flare * 1.35;
          }
        }

        drawWorldPropSprite(
          fc,
          fwSpr,
          screenXF + fwJitter,
          fwZ,
          fwW,
          fwH,
          projScale,
          dist,
          fwR,
          fwG,
          fwB,
          horizFog,
          flatMix,
          true,
          bp.vEyeZ,
          bp.portalSlot
        );
        if (!isDying && (en.shielded || en.invulnerable)) {
          const isInitArmor = !en.shielded && Boolean(en.invulnerable);
          const shieldSpr =
            megaSprites.firewallShieldRaw[
              Math.floor(t * 6.5) % megaSprites.firewallShieldRaw.length
            ];
          const sp = isInitArmor
            ? 0.80 + Math.sin(t * 14.0) * 0.20
            : 0.88 + Math.sin(t * 9.5) * 0.16;
          drawWorldPropSprite(
            fc,
            shieldSpr,
            screenXF,
            fwZ - (isS09Relay ? 0.04 : 0.06),
            fwW * (isInitArmor ? 1.24 : 1.30),
            fwH * (isInitArmor ? 1.12 : 1.16),
            projScale,
            Math.max(0.08, dist - 0.14),
            (isInitArmor ? 0.78 : 0.48) * sp,
            (isInitArmor ? 1.14 : 1.16) * sp,
            (isInitArmor ? 1.42 : 1.52) * sp,
            horizFog * 0.45,
            flatMix,
            false,
            bp.vEyeZ,
            bp.portalSlot,
            'ENERGY'
          );
        }
        continue;
      }
      if (en.state === 'DEAD' && (en.deathDropZ ?? 0) > 10.5) continue;
      const isConstruct = en.kind === 'CONSTRUCT';
      const isWalker = en.kind === 'CYBORG_WALKER';
      const isHound = en.kind === 'CYBORG_HOUND';
      const isHeavy = en.kind === 'CYBORG_HEAVY';
      const altFrame = Math.sin(en.animPhase * 4.2) >= 0;
      const houndFrame = ((Math.floor(en.animPhase * 2.15) % 4) + 4) % 4;
      const isStrike = en.state === 'TELEGRAPH' && en.attackMode === 'STRIKE';
      const spr =
        en.state === 'DEAD'
          ? isWalker
            ? megaSprites.cyborgWalkerDeadRaw
            : isHound
              ? megaSprites.cyborgHoundDeadRaw
              : isHeavy
                ? megaSprites.cyborgHeavyDeadRaw
                : isConstruct
                  ? megaSprites.constructDeadRaw
                  : megaSprites.specimenDeadRaw
          : en.state === 'TELEGRAPH'
            ? isWalker
              ? isStrike
                ? megaSprites.cyborgWalkerStrikeRaw
                : megaSprites.cyborgWalkerTelegraphRaw
              : isHound
                ? isStrike
                  ? megaSprites.cyborgHoundStrikeRaw
                  : megaSprites.cyborgHoundTelegraphRaw
                : isHeavy
                  ? isStrike
                    ? megaSprites.cyborgHeavyStrikeRaw
                    : megaSprites.cyborgHeavyTelegraphRaw
                  : isConstruct
                    ? megaSprites.constructTelegraphRaw
                    : megaSprites.specimenTelegraphRaw
            : en.state === 'ALERT'
              ? isWalker
                ? altFrame
                  ? megaSprites.cyborgWalkerAlertRaw
                  : megaSprites.cyborgWalkerAlert2Raw
                : isHound
                  ? houndFrame === 0
                    ? megaSprites.cyborgHoundAlertRaw
                    : houndFrame === 1
                      ? megaSprites.cyborgHoundAlert2Raw
                      : houndFrame === 2
                        ? megaSprites.cyborgHoundAlert3Raw
                        : megaSprites.cyborgHoundAlert4Raw
                  : isHeavy
                    ? altFrame
                      ? megaSprites.cyborgHeavyAlertRaw
                      : megaSprites.cyborgHeavyAlert2Raw
                    : isConstruct
                      ? altFrame
                        ? megaSprites.constructAlertRaw
                        : megaSprites.constructAlert2Raw
                      : altFrame
                        ? megaSprites.specimenAlertRaw
                        : megaSprites.specimenAlert2Raw
              : isWalker
                ? megaSprites.cyborgWalkerIdleRaw
                : isHound
                  ? megaSprites.cyborgHoundIdleRaw
                  : isHeavy
                    ? megaSprites.cyborgHeavyIdleRaw
                    : isConstruct
                      ? megaSprites.constructIdleRaw
                      : megaSprites.specimenIdleRaw;
      const hoverZ =
        en.state === 'DEAD'
          ? -(en.deathDropZ ?? 0)
          : isConstruct
            ? (en.hoverOffset ?? 0.28) + Math.sin(en.animPhase * 2.4) * 0.06
            : isHound
              ? (en.hoverOffset ?? 0) + Math.max(0, Math.sin(en.animPhase * 2.15 * Math.PI * 0.5)) * 0.05
              : isHeavy
                ? (en.hoverOffset ?? 0) + Math.abs(Math.sin(en.animPhase * 2.2)) * 0.018
                : isWalker
                  ? (en.hoverOffset ?? 0) + Math.abs(Math.sin(en.animPhase * 3.4)) * 0.025
                  : Math.abs(Math.sin(en.animPhase * 3.1)) * 0.02;
      const flinch = Math.max(0, en.flinch ?? 0);
      const teleCharge =
        en.state === 'TELEGRAPH' ? Math.max(0, Math.min(1, en.telegraphCharge ?? 0.5)) : 0;
      const xJitter =
        flinch > 0
          ? Math.sin(flinch * 26) * flinch * 0.048 * projScale
          : teleCharge > 0
            ? Math.sin(t * 54) * teleCharge * 0.015 * projScale
            : 0;
      const isDeadCyborg = en.state === 'DEAD' && (isWalker || isHound || isHeavy);
      const baseW = isDeadCyborg
        ? isWalker
          ? 1.32
          : isHound
            ? 1.24
            : 1.56
        : isWalker
          ? 1.02
          : isHound
            ? 1.14
            : isHeavy
              ? 1.26
              : isConstruct
                ? 0.70
                : 0.72;
      const baseH = isDeadCyborg
        ? isWalker
          ? 0.66
          : isHound
            ? 0.62
            : 0.78
        : isWalker
          ? 1.15
          : isHound
            ? 0.96
            : isHeavy
              ? 1.38
              : isConstruct
                ? 0.78
                : 1.04;
      const lungeMul = isStrike ? 1 + 0.07 * teleCharge : 1;
      const drawW = (flinch > 0 ? baseW * (1 + flinch * 0.06) : baseW) * lungeMul;
      const drawH = (flinch > 0 ? baseH * (1 - flinch * 0.08) : baseH) * lungeMul;
      const hf = Math.max(en.hurtFlash, flinch);
      let tintR = lr;
      let tintG = lg;
      let tintB = lb;
      if (hf > 0.01) {
        tintR = lr * (1 + hf * 0.9) + hf * 0.85;
        tintG = lg * (1 + hf * 1.45) + hf * 1.35;
        tintB = lb * (1 + hf * 2.05) + hf * 1.85;
      } else if (en.state === 'TELEGRAPH') {
        const tf = 0.25 + teleCharge * 0.65;
        tintR = lr * (1 + tf * 0.75) + tf * 0.35;
        tintG = lg * (1 + tf * 0.35) + tf * 0.14;
        tintB = lb * (1 + tf * 0.05);
      }
      if (isWalker && en.speedTier === 'SPRINTER' && en.state !== 'DEAD') {
        tintR += 0.14;
      }
      if (en.state === 'DEAD' && en.headshotKilled && (en.deathTimer ?? 0) > 3.2) {
        const hsFlicker = (0.5 + 0.5 * Math.sin(t * 48)) * (((en.deathTimer ?? 0) - 3.2) / 1.3);
        tintR += hsFlicker * 0.75;
        tintG += hsFlicker * 0.95;
        tintB += hsFlicker * 0.85;
      }
      drawWorldPropSprite(
        fc,
        spr,
        screenXF + xJitter,
        bp.floorZ + hoverZ,
        drawW,
        drawH,
        projScale,
        dist,
        tintR,
        tintG,
        tintB,
        horizFog,
        flatMix,
        en.state !== 'DEAD',
        bp.vEyeZ,
        bp.portalSlot
      );
    } else if (bp.kind === 'MEGA_PROJ' && bp.megaProj) {
      const pr = bp.megaProj;
      const isSpark = pr.owner === 'SPARK';
      const isHeadshotSpark = pr.kind === 'HEADSHOT_SPARK';
      // Render big glowing plasma orb right out of the prong mouth (0.62u) with meaty impact bursts
      if (pr.owner === 'PLAYER' && dist < 0.62) continue;
      const isFwWave = pr.kind === 'FIREWALL_WAVE';
      const spr = isFwWave
        ? megaSprites.firewallWaveRaw
        : isSpark
          ? megaSprites.arcSparkRaw
          : pr.owner === 'PLAYER'
          ? pr.kind === 'PISTOL_SLUG'
            ? megaSprites.pistolSlugRaw
            : pr.kind === 'VOLT_SLUG'
              ? megaSprites.voltSlugRaw
              : pr.kind === 'RAIL_SLUG'
                ? megaSprites.railSlugRaw
                : pr.kind === 'DEFRAG_PELLET'
                  ? megaSprites.defragPelletRaw
                  : pr.kind === 'EDISON_EMP'
                    ? megaSprites.edisonEmpRaw
                    : megaSprites.arcBoltRaw
          : pr.kind === 'SPECIMEN_BILE'
            ? megaSprites.specimenBileRaw
            : megaSprites.enemyPulseRaw;
      const nearRamp = pr.owner === 'PLAYER' ? Math.min(1, (dist - 0.62) / 0.95) : 1;
      const sparkScale = isFwWave
        ? 0.96
        : isHeadshotSpark
          ? 0.42 + Math.min(1, pr.life / 0.22) * 0.46
          : isSpark
            ? 0.34 + Math.min(1, pr.life / 0.18) * 0.42
            : pr.owner === 'PLAYER'
              ? pr.kind === 'DEFRAG_PELLET'
                ? 0.09 + nearRamp * 0.10
                : pr.kind === 'PISTOL_SLUG' || pr.kind === 'VOLT_SLUG'
                  ? 0.11 + nearRamp * 0.13
                  : pr.kind === 'RAIL_SLUG' || pr.kind === 'EDISON_EMP'
                    ? 0.16 + nearRamp * 0.20
                    : 0.18 + nearRamp * 0.24
              : pr.kind === 'SPECIMEN_BILE'
                ? 0.23
                : 0.27;
      const projW = isFwWave ? 1.28 : sparkScale;
      const projH = isFwWave ? 0.86 : sparkScale;
      const zCenter = pr.z !== undefined ? pr.z : bp.floorZ + 0.46;
      const zBot = zCenter - projH * 0.5;
      const glow = isFwWave ? 1.25 : isSpark ? 2.1 : 1.75;
      const isPapProj = pr.owner === 'PLAYER' && Boolean(pr.upgraded);
      drawWorldPropSprite(
        fc,
        spr,
        screenXF,
        zBot,
        projW,
        projH,
        projScale,
        dist,
        isHeadshotSpark ? 2.4 : isPapProj ? 2.15 : glow,
        isHeadshotSpark ? 1.85 : isPapProj ? 0.72 : glow,
        isHeadshotSpark ? 0.55 : isPapProj ? 2.35 : glow,
        horizFog,
        0,
        false,
        bp.vEyeZ,
        bp.portalSlot,
        isFwWave ? 'ENERGY' : 'OPAQUE'
      );
    } else if (bp.kind === 'STALKER' && stalker) {
      const sSin = Math.sin(stalker.stridePhase ?? 0);
      const frameIdx = sSin > 0.35 ? 1 : sSin < -0.35 ? 2 : 0;
      const isChase = stalker.alertMode === 'CHASE' || stalker.phase === 'CHASE';
      const isLens = stalker.alertMode === 'LENS' || stalker.phase === 'FROZEN';
      const bobZ = Math.abs(Math.cos(stalker.stridePhase ?? 0)) * (isChase ? 0.085 : 0.055);
      const chaseJitter =
        isChase && dist < 9.0
          ? Math.sin(t * 44.0) * Math.min(2.2, (9.0 - dist) * 0.28)
          : 0;
      const stSpr = isChase
        ? megaSprites.stalkerChaseRaw[frameIdx]
        : isLens
          ? megaSprites.stalkerLensRaw[frameIdx]
          : megaSprites.stalkerIdleRaw[frameIdx];
      const isS06Stalker = layout.id === 'megastructure-06';
      drawWorldPropSprite(
        fc,
        stSpr,
        screenXF + chaseJitter,
        bp.floorZ + bobZ,
        isS06Stalker ? 1.68 : 2.12,
        isS06Stalker ? 2.22 : 2.86,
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
  portalSlot: PortalViewSlot | null,
  blendMode: 'OPAQUE' | 'ENERGY' = 'OPAQUE',
  /** Glowing pixels keep their own colour, whatever light falls on them. */
  keepHue = false
): void {
  const { state, halfHBuf, BUF_W, BUF_H, fogR, fogG, fogB, u32 } = fc;
  const { colDirectMaxDist, colDirectPortalTop, colDirectPortalBot, depthBuf } = state;

  const haze = fc.look?.look;
  const hzFrom = haze?.haze?.[0] ?? 3.6;
  const hzSpan = haze?.haze?.[1] ?? 8.2;
  const hzMax = haze?.haze?.[2] ?? 0.84;
  const hzPit = haze?.pitHaze ?? 6.5;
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

  let activeSpr = spr;
  if (spr.mips) {
    if (spanH < spr.h * 0.34 && spr.mips[1]) activeSpr = spr.mips[1];
    else if (spanH < spr.h * 0.68 && spr.mips[0]) activeSpr = spr.mips[0];
  }
  const sw = activeSpr.w;
  const sh = activeSpr.h;
  const invSpanW = 1 / Math.max(1e-4, spanW);
  const invSpanH = 1 / Math.max(1e-4, spanH);
  const sprR = activeSpr.r;
  const sprG = activeSpr.g;
  const sprB = activeSpr.b;
  const sprA = activeSpr.a;
  const sprEm = activeSpr.em;
  const isEnergy = blendMode === 'ENERGY';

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
        worldZ > hzFrom
          ? Math.min(hzMax, (worldZ - hzFrom) / hzSpan)
          : worldZ < -2.0
            ? Math.min(0.92, (-2.0 - worldZ) / hzPit)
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

        if (isEnergy) {
          if (sprA[sidx] <= 4) continue;
          const af = sprA[sidx] * (1 / 255);
          const em = sprEm[sidx] * (1 / 255);
          const emMul = 0.35 + em * 0.95;
          const sr = Math.min(280, sprR[sidx] * lrIn * emMul);
          const sg = Math.min(280, sprG[sidx] * lgIn * emMul);
          const sb = Math.min(280, sprB[sidx] * lbIn * emMul);
          const effFog = rawFog * 0.25;
          const fr = sr + (fogR - sr) * effFog;
          const fg = sg + (fogG - sg) * effFog;
          const fb = sb + (fogB - sb) * effFog;
          const dst = u32[pixIdx];
          const dstR = IS_LITTLE_ENDIAN ? dst & 0xff : (dst >>> 24) & 0xff;
          const dstG = IS_LITTLE_ENDIAN ? (dst >>> 8) & 0xff : (dst >>> 16) & 0xff;
          const dstB = IS_LITTLE_ENDIAN ? (dst >>> 16) & 0xff : (dst >>> 8) & 0xff;
          const atten = 1 - af * (em >= 0.65 ? 0.22 : 0.42);
          const dither = BAYER_4X4[bayerRow + (x & 3)] * 0.45;
          u32[pixIdx] = packRgba(
            dstR * atten + fr * af + dither,
            dstG * atten + fg * af + dither,
            dstB * atten + fb * af + dither
          );
          continue;
        }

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
        const shadeMod = pitShade * aoFoot * edgeCyl * (keepHue && em > 0.3 ? Math.max(0, 1 - em) : 1);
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
        worldZ > hzFrom
          ? Math.min(hzMax, (worldZ - hzFrom) / hzSpan)
          : worldZ < -2.0
            ? Math.min(0.92, (-2.0 - worldZ) / hzPit)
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

        if (isEnergy) {
          if (sprA[sidx] <= 4) continue;
          const af = sprA[sidx] * (1 / 255);
          const em = sprEm[sidx] * (1 / 255);
          const emMul = 0.35 + em * 0.95;
          const sr = Math.min(280, sprR[sidx] * lrIn * emMul);
          const sg = Math.min(280, sprG[sidx] * lgIn * emMul);
          const sb = Math.min(280, sprB[sidx] * lbIn * emMul);
          const effFog = rawFog * 0.25;
          const fr = sr + (fogR - sr) * effFog;
          const fg = sg + (fogG - sg) * effFog;
          const fb = sb + (fogB - sb) * effFog;
          const dst = u32[pixIdx];
          const dstR = IS_LITTLE_ENDIAN ? dst & 0xff : (dst >>> 24) & 0xff;
          const dstG = IS_LITTLE_ENDIAN ? (dst >>> 8) & 0xff : (dst >>> 16) & 0xff;
          const dstB = IS_LITTLE_ENDIAN ? (dst >>> 16) & 0xff : (dst >>> 8) & 0xff;
          const atten = 1 - af * (em >= 0.65 ? 0.22 : 0.42);
          const dither = BAYER_4X4[bayerRow + (x & 3)] * 0.45;
          u32[pixIdx] = packRgba(
            dstR * atten + fr * af + dither,
            dstG * atten + fg * af + dither,
            dstB * atten + fb * af + dither
          );
          continue;
        }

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
        const shadeMod = pitShade * aoFoot * edgeCyl * (keepHue && em > 0.3 ? Math.max(0, 1 - em) : 1);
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

      const fullLineHeight = fc.projH / perpWallDist;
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
        const closerFullH = fc.projH / flatHitPool[hIdx - 1].perpDist;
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
      (sc.kind === 'MEGA_CHAIN' ||
        sc.kind === 'CONDUIT_STACK' ||
        sc.kind === 'SIGNAL_PYLON' ||
        sc.kind === 'FLOOR_CONDUIT' ||
        sc.kind === 'MEGA_VENT' ||
        sc.kind === 'CARD_MONUMENT' ||
        sc.kind === 'OBS_BOOTH' ||
        sc.kind === 'MYSTERY_BOX' ||
        sc.kind === 'PERK_VITAL' ||
        sc.kind === 'PERK_RELOAD' ||
        sc.kind === 'PERK_OVERDRIVE' ||
        sc.kind === 'PAP_MACHINE' ||
        sc.kind === 'NACHT_RADIO' ||
        isMegaDecor(sc.kind))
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
    const spriteSize = Math.abs(fc.projScreenH / transformY);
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

        if (!item.isSolidScenery && item.sceneryKind !== 'CARD_MONUMENT' && item.sceneryKind !== 'OBS_BOOTH') {
          const rw = Math.max(stripW * 3, snap(spriteSize * 0.44));
          const rh = Math.max(stripW * 2, snap(rw * (16 / 36)));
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
          const hh = Math.max(stripW * 6, snap(spriteSize * 0.64));
          const hw = Math.max(stripW * 4, snap(hh * (36 / 50)));
          drawLitPixelSprite(
            ctx, props.headstone,
            snap(screenX - hw * 0.5), snap(floorY - hh), hw, hh,
            pLr, pLg, pLb, propFogMix, fogR, fogG, fogB
          );
        } else if (item.sceneryKind === 'DEAD_TREE') {
          const th = Math.max(stripW * 10, snap(spriteSize * 1.32));
          const tw = Math.max(stripW * 8, snap(th * (64 / 76)));
          drawLitPixelSprite(
            ctx, props.deadTree,
            snap(screenX - tw * 0.5), snap(floorY - th), tw, th,
            pLr, pLg, pLb, propFogMix, fogR, fogG, fogB
          );
        } else if (item.sceneryKind === 'SARCOPHAGUS') {
          const sh = Math.max(stripW * 4, snap(spriteSize * 0.38));
          const sw = Math.max(stripW * 6, snap(sh * (52 / 32)));
          drawLitPixelSprite(
            ctx, props.sarcophagus,
            snap(screenX - sw * 0.5), snap(floorY - sh), sw, sh,
            pLr, pLg, pLb, propFogMix, fogR, fogG, fogB
          );
        } else if (item.sceneryKind === 'BONE_SPIRE') {
          const bh = Math.max(stripW * 8, snap(spriteSize * 0.90));
          const bw = Math.max(stripW * 4, snap(bh * (36 / 64)));
          drawLitPixelSprite(
            ctx, props.boneSpire,
            snap(screenX - bw * 0.5), snap(floorY - bh), bw, bh,
            pLr, pLg, pLb, propFogMix, fogR, fogG, fogB
          );
        } else {
          // Modular Fluted Stone Pillar: scales cleanly from floorY all the way up to the dungeon ceiling
          const ceilScale = theme.openSky ? 1.18 : (theme.wallHeightScale ?? 1.0);
          const totalH = Math.max(stripW * 8, snap(spriteSize * ceilScale) + stripW);
          const pw = Math.max(stripW * 4, snap(spriteSize * 0.36));
          const px = snap(screenX - pw * 0.5);
          const topY = snap(floorY - totalH);
          const capH = Math.max(stripW * 2, snap(pw * 0.5));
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
      // Pixel-art altar brazier: baked sprite lit by the scene, same pipeline as the pillars
      const isSpent = usedShrineIds.has(item.shrine.id);
      const isWayfinder = item.shrine.kind === 'WAYFINDER_BRAZIER';
      const snap = (v: number) => Math.round(v / stripW) * stripW;
      const shrineBank = getShrineSprites(theme, isWayfinder);
      const shrineFrame = ((Math.floor(t * 7 + item.x * 3.1 + item.y * 1.7) % 3) + 3) % 3;
      const shrineSpr = isSpent ? shrineBank.spent : shrineBank.frames[shrineFrame];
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
      const ph = Math.max(stripW * 8, snap(spriteSize * 0.64));
      const pw = Math.max(stripW * 5, snap(ph * (24 / 40)));
      // blocky contact shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.fillRect(snap(screenX - pw * 0.6), snap(floorY - stripW), snap(pw * 1.2), stripW * 2);
      drawLitPixelSprite(
        ctx, shrineSpr,
        snap(screenX - pw * 0.5), snap(floorY - ph), pw, ph,
        pLr, pLg, pLb, propFogMix, fogR, fogG, fogB
      );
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
      // Pixel-art exit arch with an animated swirling portal, coloured from the room theme
      const snap = (v: number) => Math.round(v / stripW) * stripW;
      const exitFrames = getExitSprites(theme);
      const exitSpr = exitFrames[((Math.floor(t * 5) % 4) + 4) % 4];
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
      const ah = Math.max(stripW * 12, snap(spriteSize * 0.98));
      const aw = Math.max(stripW * 9, snap(ah * (44 / 58)));
      drawLitPixelSprite(
        ctx, exitSpr,
        snap(screenX - aw * 0.5), snap(floorY - ah), aw, ah,
        pLr, pLg, pLb, propFogMix, fogR, fogG, fogB
      );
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
        ctx.imageSmoothingEnabled = true; // fine-grained art: unsmoothed it shimmers when drawn small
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

  // Remote Co-op Operative Callsigns
  if (fc.nachtCoopPlayers && fc.nachtCoopPlayers.length > 0) {
    const Wpx = ctx.canvas.width;
    const Hpx = ctx.canvas.height;
    const camFloor = camX < 32 ? 1 : 2;
    const invDetLbl = 1.0 / (planeX * dirY - dirX * planeY);
    const horizPx = (((fc as any).horizonY as number | undefined) ?? BUF_H * 0.5) * (Hpx / BUF_H);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    for (const cp of fc.nachtCoopPlayers) {
      if (layout.id === 'mega-nacht-test' && (cp.x < 32 ? 1 : 2) !== camFloor) continue;
      const rx = wrapRel(cp.x - camX, mapW, theme.wrapAround);
      const ry = wrapRel(cp.y - camY, mapH, theme.wrapAround);
      const ty = invDetLbl * (-planeY * rx + planeX * ry);
      if (ty <= 0.3 || ty > 28) continue;
      const tx = invDetLbl * (dirY * rx - dirX * ry);
      const sx = Wpx * 0.5 * (1 + tx / ty);
      if (sx < -40 || sx > Wpx + 40) continue;
      const zCol = Math.max(0, Math.min(BUF_W - 1, Math.floor((sx / Wpx) * BUF_W)));
      if (ty > state.zBuffer[zCol] + 0.45) continue;
      const labelY = horizPx - (Hpx / ty) * (cp.downed ? 0.02 : 0.46);
      const hpFrac = cp.maxHp > 0 ? Math.max(0, Math.min(1, cp.hp / cp.maxHp)) : 0;
      const barW = Math.max(34, Math.min(72, 130 / ty));
      const barH = 4;
      ctx.font = 'bold 11px monospace';
      ctx.fillStyle = 'rgba(0,0,0,0.75)';
      ctx.fillText(cp.downed ? `${cp.name} [DOWN]` : cp.name, sx + 1, labelY - 6 + 1);
      ctx.fillStyle = cp.downed ? '#f87171' : cp.color || '#38bdf8';
      ctx.fillText(cp.downed ? `${cp.name} [DOWN]` : cp.name, sx, labelY - 6);
      ctx.fillStyle = 'rgba(0,0,0,0.75)';
      ctx.fillRect(sx - barW * 0.5 - 1, labelY - 4, barW + 2, barH + 2);
      ctx.fillStyle = cp.downed ? '#ef4444' : hpFrac > 0.4 ? '#34d399' : '#f59e0b';
      ctx.fillRect(sx - barW * 0.5, labelY - 3, barW * hpFrac, barH);
    }
    ctx.restore();
  }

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
  const vmLite = fc.liteMode;
  if (theme.megastructure) {
    const mainCtx = ctx;
    const megaVmLayerCtx = vmLite ? beginPixelLayer(state, W, H) : null;
    {
    const ctx = megaVmLayerCtx ?? mainCtx;
    const bank = getMegaPixelSprites();
    const mw = fc.megaWeapon;
    const hasLance = Boolean(mw?.equipped);
    const pxScale = 3;

    const extraSet = hasLance && mw!.weaponId ? bank.extraWeapons?.[mw!.weaponId] : undefined;
    if (hasLance && extraSet && mw!.weaponId) {
      const wDef = WEAPON_DEFS[mw!.weaponId];
      const r = mw!.recoil ?? 0;
      const isReloading = Boolean(mw!.overheated);
      const relDur = Math.max(0.1, mw!.overheatDuration ?? wDef.reloadSec);
      const relTimer = Math.max(0, mw!.overheatTimer ?? 0);
      const relElapsed = isReloading ? Math.max(0, relDur - relTimer) : 0;
      const smooth01 = (v: number) => {
        const cl = Math.max(0, Math.min(1, v));
        return cl * cl * (3 - 2 * cl);
      };
      const relPoseElapsed = Math.max(0, relElapsed - 0.10);
      const relIn = Math.min(0.22, relDur * 0.28);
      const relOut = Math.min(0.24, relDur * 0.30);
      const reloadPose = isReloading ? smooth01(relPoseElapsed / relIn) * smooth01(relTimer / relOut) : 0;
      const equipRaw = Math.max(0, Math.min(1, mw!.equipAnim ?? 1));
      const equipEase = 1 - Math.pow(1 - equipRaw, 3);
      const equipDropY = (1 - equipEase) * 240;
      const equipShiftX = (1 - equipEase) * 80;
      const rawAds = isReloading || equipRaw < 0.85 ? 0 : Math.max(0, Math.min(1, mw!.ads ?? 0));
      const eAds = smooth01(rawAds);
      const inAdsModel = eAds >= 0.48;
      const hipRaise = inAdsModel ? 1 : smooth01(eAds / 0.48);
      const adsSettle = inAdsModel ? smooth01((eAds - 0.48) / 0.52) : 0;
      const flashHot = mw!.fireFlash > 0.18;
      const isCanvasReady = (cv?: HTMLCanvasElement): cv is HTMLCanvasElement => Boolean(cv && cv.dataset.loaded === '1');
      let cooldownSpr: HTMLCanvasElement | undefined;
      if (isReloading) {
        if (mw!.manualVent) {
          cooldownSpr = isCanvasReady(extraSet.vent) ? extraSet.vent : undefined;
        } else {
          cooldownSpr = isCanvasReady(extraSet.overheat)
            ? extraSet.overheat
            : isCanvasReady(extraSet.vent)
              ? extraSet.vent
              : undefined;
        }
      }
      const hasCooldownArt = Boolean(cooldownSpr);
      const spr = cooldownSpr
        ? cooldownSpr
        : inAdsModel
          ? (flashHot ? extraSet.adsFire : extraSet.adsIdle)
          : (flashHot ? extraSet.hipFire : extraSet.hipIdle);
      const vmScale = inAdsModel ? 1.85 : (wDef.hipScale ?? 1.45);
      const sw = Math.round(spr.width * vmScale);
      const sh = Math.round(spr.height * vmScale);
      const rScale = wDef.recoil * (inAdsModel ? (wDef.adsRecoilMul ?? 1) : 1);
      const kickRaw = r > 0.62 ? 0.84 + ((r - 0.62) / 0.38) * 0.16 : Math.pow(Math.max(0, r) / 0.62, 1.35) * 0.84;
      const kick = r > 0 ? Math.max(0, Math.min(1, kickRaw)) : 0;
      const settle = r > 0 && r < 0.48 ? Math.sin((r / 0.48) * Math.PI) : 0;
      const blastPeak = r > 0.66 ? Math.min(1, (r - 0.66) / 0.24) : 0;
      const blastShakeX = blastPeak > 0 ? Math.sin(t * 178) * (inAdsModel ? 3.2 : 6.2) * blastPeak * rScale : 0;
      const blastShakeY = blastPeak > 0 ? Math.cos(t * 154) * (inAdsModel ? 3.4 : 5.4) * blastPeak * rScale : 0;
      const sprintPose = inAdsModel || isReloading ? 0 : Math.max(0, Math.min(1, (cam.sprintBlend ?? 0) * (1 - hipRaise) * (1 - Math.min(1, r * 1.6))));
      const swayDamp = inAdsModel ? 1 - adsSettle * 0.78 : 1 - hipRaise * 0.35;
      const strideBoost = 1 + sprintPose * 1.35;
      const strideX = Math.sin(state.swayPhase * 0.88) * 7.5 * swayDamp * strideBoost;
      const strideY = (Math.abs(Math.cos(state.swayPhase * 0.88)) * 7.5 * strideBoost + Math.sin(t * 1.85) * 1.6) * swayDamp;
      const landDip = (cam.landingRecoil ?? 0) * (inAdsModel ? 14 : 24);
      const isManualVent = isReloading && Boolean(mw!.manualVent);
      const heatFrac = isReloading ? Math.max(0, Math.min(1, relTimer / relDur)) : 0;
      const lockedDryRattle = isReloading && relElapsed > 0.28 ? r : 0;
      const activeKick = isReloading && relElapsed > 0.28 ? 0 : kick;
      const punchScale = 1 + activeKick * (inAdsModel ? 0.042 : 0.068) * rScale;
      const recoilRot = activeKick * (inAdsModel ? 0.028 : 0.085) * rScale;
      const cooldownShiftX = hasCooldownArt ? reloadPose * -18 : 0;
      const cooldownDropY = hasCooldownArt
        ? reloadPose * 38 + Math.sin(relElapsed * 8.5) * 3.5 * reloadPose
        : reloadPose * 140;
      const cooldownTilt = hasCooldownArt ? reloadPose * 0.11 : reloadPose * 0.26;
      const ventJitterX =
        (isReloading ? Math.sin(t * 54) * (isManualVent ? 3.2 : 5.2) * heatFrac : 0) +
        Math.sin(t * 82) * 5.2 * lockedDryRattle;
      const ventJitterY =
        (isReloading ? Math.cos(t * 46) * (isManualVent ? 2.4 : 4.0) * heatFrac : 0) +
        Math.cos(t * 68) * 3.4 * lockedDryRattle;
      let drawX: number;
      let drawY: number;
      if (inAdsModel) {
        const sight = wDef.adsSight ?? [spr.width * 0.5, spr.height * 0.34];
        const adsRestLeft = Math.round(W * 0.5 - sight[0] * vmScale) + (1 - adsSettle) * 28;
        const adsRestTop = Math.round(H * 0.5 - sight[1] * vmScale) + (1 - adsSettle) * 18;
        drawX = adsRestLeft + Math.max(-14, Math.min(14, state.weaponLagX * 0.24)) + strideX + blastShakeX;
        drawY = adsRestTop + Math.max(-12, Math.min(14, state.weaponLagY * 0.24)) + strideY + landDip + activeKick * 22 * rScale - settle * 6 * rScale + blastShakeY + equipDropY;
      } else {
        const restLeft = Math.round(W - sw + (cam.isTouch ? 18 : 42)) - hipRaise * 140;
        const restTop = Math.round(H - sh + 52) - hipRaise * 18;
        drawX = restLeft + Math.max(-32, Math.min(32, state.weaponLagX * 0.65 * swayDamp)) + strideX + activeKick * 40 * rScale - settle * 10 * rScale + blastShakeX + cooldownShiftX + ventJitterX - sprintPose * 22 + equipShiftX;
        drawY = restTop + Math.max(-20, Math.min(30, state.weaponLagY * 0.65 * swayDamp)) + strideY + landDip + activeKick * 30 * rScale - settle * 8 * rScale + blastShakeY + cooldownDropY + ventJitterY + sprintPose * 28 + equipDropY;
      }
      ctx.save();
      const pivX = drawX + sw * 0.55;
      const pivY = drawY + sh * 0.85;
      if (cooldownTilt !== 0 || sprintPose > 0.01 || activeKick > 0.005) {
        ctx.translate(pivX, pivY);
        ctx.rotate(cooldownTilt + sprintPose * -0.14 + recoilRot);
        ctx.scale(punchScale, punchScale);
        ctx.translate(-pivX, -pivY);
      }
      if (mw!.fireFlash > 0.04) {
        const fx = inAdsModel ? W * 0.5 : drawX + sw * 0.44;
        const fy = inAdsModel ? H * 0.44 : drawY + sh * 0.34;
        const br = 110 * Math.pow(mw!.fireFlash, 0.7);
        const grd = ctx.createRadialGradient(fx, fy, 4, fx, fy, br);
        grd.addColorStop(0, mw?.upgraded ? '#fdf4ff' : wDef.flashCore);
        grd.addColorStop(0.35, mw?.upgraded ? '#d946ef' : wDef.flashColor);
        grd.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.save();
        ctx.globalAlpha = mw!.fireFlash * 0.42;
        ctx.fillStyle = grd;
        ctx.fillRect(fx - br, fy - br, br * 2, br * 2);
        ctx.restore();
      }
      if (isReloading && heatFrac > 0.02) {
        const vx = drawX + sw * 0.48;
        const vy = drawY + sh * 0.42;
        const pulse = 0.65 + 0.35 * Math.sin(t * (isManualVent ? 14 : 20));
        const glowR = sw * (0.48 + 0.12 * pulse);
        const glow = ctx.createRadialGradient(vx, vy, 8, vx, vy, glowR);
        if (isManualVent) {
          glow.addColorStop(0, 'rgba(186, 230, 253, ' + (0.62 * heatFrac * pulse).toFixed(3) + ')');
          glow.addColorStop(0.5, 'rgba(56, 189, 248, ' + (0.30 * heatFrac).toFixed(3) + ')');
        } else {
          glow.addColorStop(0, 'rgba(254, 215, 170, ' + (0.68 * heatFrac * pulse).toFixed(3) + ')');
          glow.addColorStop(0.45, 'rgba(249, 115, 22, ' + (0.38 * heatFrac).toFixed(3) + ')');
          glow.addColorStop(0.75, 'rgba(220, 38, 38, ' + (0.18 * heatFrac).toFixed(3) + ')');
        }
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = glow;
        ctx.fillRect(vx - glowR, vy - glowR, glowR * 2, glowR * 2);
        ctx.restore();
      }
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(spr, Math.round(drawX), Math.round(drawY), sw, sh);
      if (mw?.upgraded) {
        drawPapSheenOverSprite(ctx, spr, Math.round(drawX), Math.round(drawY), sw, sh, t);
      }
      if (isReloading && heatFrac > 0.03) {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        const px = Math.max(3, Math.round(3 * (vmScale / 1.45)));
        const wispCount = 14;
        for (let i = 0; i < wispCount; i++) {
          const cycle = (t * (isManualVent ? 2.15 : 2.35) + i * (1 / wispCount)) % 1;
          const fade = Math.sin(cycle * Math.PI) * heatFrac;
          if (fade <= 0.03) continue;
          const sideDir = isManualVent ? (i % 2 === 0 ? -1 : 1) : 0;
          const rawX =
            drawX +
            sw * (0.30 + (i % 7) * 0.065) +
            sideDir * cycle * sw * 0.28 +
            Math.sin(t * 7.5 + i * 2.3) * 14 * cycle;
          const rawY = drawY + sh * 0.44 - cycle * (sh * (isManualVent ? 0.30 : 0.48));
          const gx = Math.round(rawX / px) * px;
          const gy = Math.round(rawY / px) * px;
          const stage = cycle < 0.28 ? 1 : cycle < 0.68 ? 2 : 3;
          const outerAlpha = ((isManualVent ? 0.52 : 0.56) * fade).toFixed(3);
          const coreAlpha = ((isManualVent ? 0.72 : 0.76) * fade).toFixed(3);
          ctx.fillStyle = isManualVent
            ? 'rgba(56, 189, 248, ' + outerAlpha + ')'
            : 'rgba(249, 115, 22, ' + outerAlpha + ')';
          if (stage === 1) {
            ctx.fillRect(gx - px, gy, px * 3, px);
            ctx.fillRect(gx, gy - px, px, px * 3);
          } else if (stage === 2) {
            ctx.fillRect(gx - px * 2, gy - px, px * 5, px * 2);
            ctx.fillRect(gx - px, gy - px * 2, px * 3, px * 4);
          } else {
            ctx.fillRect(gx - px * 3, gy - px, px * 6, px * 2);
            ctx.fillRect(gx - px * 2, gy - px * 2, px * 4, px * 4);
            ctx.fillRect(gx - px, gy - px * 3, px * 2, px);
          }
          ctx.fillStyle = isManualVent
            ? 'rgba(240, 249, 255, ' + coreAlpha + ')'
            : 'rgba(254, 240, 138, ' + coreAlpha + ')';
          ctx.fillRect(gx - (stage > 1 ? px : 0), gy - (stage > 1 ? px : 0), px * (stage > 1 ? 2 : 1), px * (stage > 1 ? 2 : 1));
        }
        ctx.restore();
      }
      ctx.restore();
    } else if (hasLance && mw!.weaponId === 'PISTOL') {
      const r = mw!.recoil ?? 0;
      const isReloading = Boolean(mw!.overheated);
      const relDur = Math.max(0.1, mw!.overheatDuration ?? 1.15);
      const relTimer = Math.max(0, mw!.overheatTimer ?? 0);
      const relElapsed = isReloading ? Math.max(0, relDur - relTimer) : 0;
      const relProgress = isReloading ? Math.max(0, Math.min(1, relElapsed / relDur)) : 0;
      const smooth01 = (v: number) => {
        const cl = Math.max(0, Math.min(1, v));
        return cl * cl * (3 - 2 * cl);
      };
      // Brief 0.12s delay after last-round shot so recoil & flash play cleanly before canting to reload
      const relPoseElapsed = Math.max(0, relElapsed - 0.12);
      const relIn = Math.min(0.20, relDur * 0.28);
      const relOut = Math.min(0.22, relDur * 0.30);
      const reloadPose = isReloading ? smooth01(relPoseElapsed / relIn) * smooth01(relTimer / relOut) : 0;
      const magInsertBump =
        isReloading && relProgress > 0.34 && relProgress < 0.64
          ? Math.sin(((relProgress - 0.34) / 0.30) * Math.PI) * 14
          : 0;
      const slideRackBump =
        isReloading && relProgress > 0.72 && relProgress < 0.94
          ? -Math.sin(((relProgress - 0.72) / 0.22) * Math.PI) * 11
          : 0;

      // Cubic draw/equip motion matching Arc-Lance craft
      const equipRaw = Math.max(0, Math.min(1, mw!.equipAnim ?? 1));
      const equipEase = 1 - Math.pow(1 - equipRaw, 3);
      const equipOvershoot =
        equipRaw > 0.65 && equipRaw < 1
          ? Math.sin(((equipRaw - 0.65) / 0.35) * Math.PI) * 12
          : 0;
      const equipDropY = (1 - equipEase) * 240 - equipOvershoot;
      const equipShiftX = (1 - equipEase) * 85;
      const equipCant = (1 - equipEase) * 0.24;

      const rawAds = isReloading || equipRaw < 0.85 ? 0 : Math.max(0, Math.min(1, mw!.ads ?? 0));
      const eAds = smooth01(rawAds);
      const inAdsModel = eAds >= 0.48;
      const hipRaise = inAdsModel ? 1 : smooth01(eAds / 0.48);
      const adsSettle = inAdsModel ? smooth01((eAds - 0.48) / 0.52) : 0;

      const flashHot = mw!.fireFlash > 0.18;
      const spr = inAdsModel
        ? (flashHot ? bank.pistolAdsFire : bank.pistolAdsIdle)
        : (flashHot ? bank.pistolFire : bank.pistolIdle);
      const rearSightSpr = inAdsModel ? bank.pistolAdsRearSight : bank.pistolRearSight;
      const meta = inAdsModel ? bank.pistolAdsMeta : bank.pistolMeta;
      const pistolPxScale = pxScale * 0.76;
      const sw = spr.width * pistolPxScale;
      const sh = spr.height * pistolPxScale;

      // 3-phase crisp ballistic recoil & settle
      const kickRaw = r > 0.60 ? 0.82 + ((r - 0.60) / 0.22) * 0.18 : Math.pow(Math.max(0, r) / 0.60, 1.3) * 0.82;
      const kick = r > 0 ? Math.max(0, Math.min(1, kickRaw)) : 0;
      const settle = r > 0 && r < 0.46 ? Math.sin((r / 0.46) * Math.PI) : 0;
      const blastPeak = r > 0.64 ? (r - 0.64) / 0.18 : 0;
      const blastShakeX = blastPeak > 0 ? Math.sin(t * 175) * (inAdsModel ? 2.4 : 4.5) * blastPeak : 0;
      const blastShakeY = blastPeak > 0 ? Math.cos(t * 150) * (inAdsModel ? 2.6 : 4.0) * blastPeak : 0;

      const sprintPose = inAdsModel || isReloading ? 0 : Math.max(0, Math.min(1, (cam.sprintBlend ?? 0) * (1 - hipRaise) * (1 - Math.min(1, r * 1.6))));
      const swayDamp = inAdsModel ? 1 - adsSettle * 0.78 : 1 - hipRaise * 0.35;
      const strideBoost = 1 + sprintPose * 1.35;
      const strideX = Math.sin(state.swayPhase * 0.88) * 7.5 * swayDamp * strideBoost;
      const strideY = (Math.abs(Math.cos(state.swayPhase * 0.88)) * 7.5 * strideBoost + Math.sin(t * 1.85) * 1.6) * swayDamp;
      const landDip = (cam.landingRecoil ?? 0) * (inAdsModel ? 14 : 24);

      let rawLeft: number;
      let rawTop: number;
      if (inAdsModel) {
        const adsRestLeft = Math.round(W * 0.5 - meta.muzzle[0] * pistolPxScale) + (1 - adsSettle) * 32;
        const adsRestTop = Math.round(H * 0.5 - meta.muzzle[1] * pistolPxScale) + (1 - adsSettle) * 20;
        rawLeft = adsRestLeft + Math.max(-14, Math.min(14, state.weaponLagX * 0.24)) + strideX + blastShakeX;
        rawTop = adsRestTop + Math.max(-12, Math.min(14, state.weaponLagY * 0.24)) + strideY + landDip - kick * 7 + settle * 4 + blastShakeY + equipDropY;
      } else {
        const restLeft = (cam.isTouch ? 645 : 690) - hipRaise * 240;
        const restTop = Math.round(H - sh + 46) - hipRaise * 16;
        rawLeft =
          restLeft +
          Math.max(-32, Math.min(32, state.weaponLagX * 0.65 * swayDamp)) +
          strideX +
          kick * 28 -
          settle * 8 +
          blastShakeX -
          sprintPose * 22 +
          equipShiftX;
        rawTop =
          restTop +
          Math.max(-20, Math.min(30, state.weaponLagY * 0.65 * swayDamp)) +
          strideY +
          landDip -
          kick * 11 +
          settle * 5 +
          blastShakeY +
          reloadPose * 124 +
          magInsertBump +
          slideRackBump +
          sprintPose * 28 +
          equipDropY;
      }
      const snapX = Math.round(rawLeft / pistolPxScale) * pistolPxScale;
      const snapY = Math.round(rawTop / pistolPxScale) * pistolPxScale;

      // Subtle warm muzzle flash screen bounce on opening shot frames
      if (mw!.fireFlash > 0.42 && !vmLite) {
        const washA = ((mw!.fireFlash - 0.42) / 0.58) * 0.10;
        ctx.save();
        ctx.fillStyle = `rgba(253, 224, 71, ${washA.toFixed(3)})`;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }

      ctx.save();
      if (equipCant > 0.002) {
        const ePivotX = snapX + sw * 0.72;
        const ePivotY = snapY + sh * 0.84;
        ctx.translate(ePivotX, ePivotY);
        ctx.rotate(equipCant);
        ctx.translate(-ePivotX, -ePivotY);
      }
      if (!inAdsModel && hipRaise > 0.002) {
        const aPivotX = snapX + sw * 0.52;
        const aPivotY = snapY + sh * 0.68;
        ctx.translate(aPivotX, aPivotY);
        ctx.rotate(-hipRaise * 0.065);
        ctx.translate(-aPivotX, -aPivotY);
      }
      if (!inAdsModel && reloadPose > 0.002) {
        const pX = snapX + sw * 0.56;
        const pY = snapY + sh * 0.82;
        ctx.translate(pX, pY);
        ctx.rotate(-reloadPose * 0.34);
        ctx.translate(-pX, -pY);
      }
      if (!inAdsModel && sprintPose > 0.002) {
        const sX = snapX + sw * 0.68;
        const sY = snapY + sh * 0.82;
        ctx.translate(sX, sY);
        ctx.rotate(-sprintPose * (0.15 + Math.sin(state.swayPhase * 0.88) * 0.04));
        ctx.translate(-sX, -sY);
      }
      if (kick > 0.002) {
        const vpX = snapX + (inAdsModel ? meta.muzzle[0] : 56) * pistolPxScale;
        const vpY = snapY + (inAdsModel ? meta.muzzle[1] : 34.5) * pistolPxScale;
        const sc = 1 + kick * (inAdsModel ? 0.18 : 0.22);
        ctx.translate(vpX, vpY);
        ctx.scale(sc, sc);
        ctx.translate(-vpX, -vpY);

        const kX = snapX + sw * 0.50;
        const kY = snapY + sh * 0.72;
        ctx.translate(kX, kY);
        ctx.rotate(kick * (inAdsModel ? 0.018 : 0.085));
        ctx.translate(-kX, -kY);
      }

      const isPapPistol = Boolean(mw?.upgraded);
      // 1. LAYERED BALLISTIC MUZZLE FLASH & COMPENSATOR PORT JETS (strictly behind sprite)
      if (mw!.fireFlash > 0.04) {
        const fx = snapX + Math.round(meta.muzzle[0]) * pistolPxScale;
        const fy = snapY + Math.round(meta.muzzle[1]) * pistolPxScale;
        const fa = mw!.fireFlash;
        const br = 128 * Math.pow(fa, 0.68);
        if (vmLite) {
          ctx.fillStyle = `rgba(${isPapPistol ? '217, 70, 239' : '245, 158, 11'}, ${(fa * 0.34).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(fx, fy, br * 0.68, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = `rgba(${isPapPistol ? '250, 232, 255' : '254, 243, 199'}, ${(fa * 0.72).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(fx, fy, br * 0.30, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const grd = ctx.createRadialGradient(fx, fy, 4, fx, fy, br);
          grd.addColorStop(0, 'rgba(255,255,255,0.98)');
          grd.addColorStop(0.24, isPapPistol ? 'rgba(250,232,255,0.88)' : 'rgba(254,243,199,0.88)');
          grd.addColorStop(0.54, isPapPistol ? 'rgba(217,70,239,0.44)' : 'rgba(245,158,11,0.42)');
          grd.addColorStop(1, isPapPistol ? 'rgba(217,70,239,0)' : 'rgba(245,158,11,0)');
          ctx.fillStyle = grd;
          ctx.fillRect(fx - br, fy - br, br * 2, br * 2);
        }

        // Expanding muzzle shock ring
        const expand = 1 - fa;
        const ringR = (10 + expand * 34) * pistolPxScale;
        ctx.save();
        ctx.strokeStyle = `rgba(${isPapPistol ? '245, 208, 254' : '254, 243, 199'}, ${Math.min(0.75, fa * 0.85)})`;
        ctx.lineWidth = Math.max(2, pistolPxScale * 1.6 * fa);
        ctx.beginPath();
        ctx.ellipse(fx, fy, ringR, ringR * 0.76, -0.20, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        if (flashHot) {
          const rCore = Math.round((8 + fa * 10) * pistolPxScale);
          ctx.fillStyle = isPapPistol ? '#a21caf' : '#d97706';
          ctx.fillRect(fx - rCore, fy - pistolPxScale * 1.5, rCore * 2, pistolPxScale * 3);
          ctx.fillRect(fx - pistolPxScale * 1.5, fy - rCore, pistolPxScale * 3, rCore * 2);
          ctx.fillStyle = isPapPistol ? '#e879f9' : '#fbbf24';
          const rSub = Math.round(rCore * 0.72);
          ctx.fillRect(fx - rSub, fy - pistolPxScale * 1.5, rSub * 2, pistolPxScale * 3);
          ctx.fillRect(fx - pistolPxScale * 1.5, fy - rSub, pistolPxScale * 3, rSub * 2);
          ctx.fillStyle = '#ffffff';
          const rHot = Math.round(rCore * 0.36);
          ctx.fillRect(fx - rHot, fy - rHot, rHot * 2, rHot * 2);

          // Twin angled compensator gas jets erupting off top-left and top-right ports
          for (const [port, ang] of [
            [meta.compPortL, inAdsModel ? -2.18 : -2.32],
            [meta.compPortR, inAdsModel ? -0.96 : -1.32],
          ] as [[number, number], number][]) {
            const px = snapX + Math.round(port[0]) * pistolPxScale;
            const py = snapY + Math.round(port[1]) * pistolPxScale;
            const jLen = (12 + fa * 16) * pistolPxScale;
            const jx = px + Math.cos(ang) * jLen;
            const jy = py + Math.sin(ang) * jLen;
            ctx.save();
            ctx.lineCap = 'square';
            ctx.strokeStyle = isPapPistol ? '#d946ef' : '#f59e0b';
            ctx.lineWidth = pistolPxScale * 3;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(jx, jy);
            ctx.stroke();
            ctx.strokeStyle = isPapPistol ? '#fae8ff' : '#fef3c7';
            ctx.lineWidth = pistolPxScale * 1.5;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(px + Math.cos(ang) * jLen * 0.68, py + Math.sin(ang) * jLen * 0.68);
            ctx.stroke();
            ctx.restore();
          }
        }

        if (fa > 0.52) {
          const stA = Math.min(1, (fa - 0.52) / 0.45);
          const tx = fx + (640 - fx) * 0.68;
          const ty = fy + (360 - fy) * 0.68;
          ctx.save();
          ctx.globalAlpha = stA * 0.80;
          ctx.strokeStyle = isPapPistol ? '#d946ef' : '#f59e0b';
          ctx.lineWidth = 10 * stA;
          ctx.beginPath();
          ctx.moveTo(fx, fy);
          ctx.lineTo(tx, ty);
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3 * stA;
          ctx.stroke();
          ctx.restore();
        }
      }

      // Compute diegetic 10-round telemetry strip stages (5 pips x 2 rounds each)
      const maxRounds = Math.max(1, Math.floor(mw!.maxCharge ?? 10));
      const curRounds = Math.max(0, Math.min(maxRounds, Math.floor(mw!.charge ?? 0)));
      const visualSteps = isReloading
        ? Math.max(1, Math.min(10, Math.ceil(relProgress * 10)))
        : curRounds <= 0
          ? 0
          : maxRounds === 10
            ? curRounds
            : Math.max(1, Math.min(10, Math.ceil((curRounds * 10) / maxRounds)));
      const roundRatio = curRounds / maxRounds;
      const lowBlink = Math.sin(t * 20) > -0.15;
      const ledMain = isReloading
        ? '#38bdf8'
        : flashHot
          ? '#fef08a'
          : roundRatio >= 0.5
            ? '#38bdf8'
            : roundRatio >= 0.3
              ? '#f59e0b'
              : (lowBlink ? '#ef4444' : '#f97316');
      const ledCore = isReloading
        ? '#e0f2fe'
        : flashHot
          ? '#ffffff'
          : roundRatio >= 0.5
            ? '#e0f2fe'
            : roundRatio >= 0.3
              ? '#fef3c7'
              : '#fde047';
      const ledGlowRgb = isReloading
        ? '56, 189, 248'
        : roundRatio >= 0.5
          ? '56, 189, 248'
          : roundRatio >= 0.3
            ? '245, 158, 11'
            : '239, 68, 68';
      const activeLedQuads = flashHot ? meta.ledQuadsFire : meta.ledQuads;

      // Ambient subtle LED halos behind sprite so sights & frame edges cleanly mask downward bleed
      if (!vmLite) {
        for (let i = 0; i < activeLedQuads.length; i++) {
          const cellFill = Math.max(0, Math.min(2, visualSteps - i * 2));
          if (cellFill <= 0) continue;
          const q = activeLedQuads[i];
          const cx = snapX + q.center[0] * pistolPxScale;
          const cy = snapY + (q.center[1] - 1.5) * pistolPxScale;
          const haloR = (8 + i * 1.0) * pistolPxScale;
          const haloAlpha = cellFill === 1 ? 0.22 : 0.34;
          const halo = ctx.createRadialGradient(cx, cy, pistolPxScale, cx, cy, haloR);
          halo.addColorStop(0, `rgba(${ledGlowRgb}, ${haloAlpha})`);
          halo.addColorStop(0.55, `rgba(${ledGlowRgb}, ${haloAlpha * 0.25})`);
          halo.addColorStop(1, `rgba(${ledGlowRgb}, 0)`);
          ctx.fillStyle = halo;
          ctx.fillRect(cx - haloR, cy - haloR, haloR * 2, haloR * 2);
        }
      }

      // 2. MAIN SCULPTED PISTOL & HANDS VIEWMODEL SPRITE
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(spr, snapX, snapY, sw, sh);
      if (mw?.upgraded) {
        drawPapSheenOverSprite(ctx, spr, snapX, snapY, sw, sh, t);
      }

      const fillPistolQuad = (pts: [number, number][], color: string) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(snapX + pts[0][0] * pistolPxScale, snapY + pts[0][1] * pistolPxScale);
        for (let k = 1; k < pts.length; k++) {
          ctx.lineTo(snapX + pts[k][0] * pistolPxScale, snapY + pts[k][1] * pistolPxScale);
        }
        ctx.closePath();
        ctx.fill();
      };

      // 3. LIVE 5-PIP TOP-SLIDE MAGAZINE TELEMETRY STRIP
      for (let i = 0; i < activeLedQuads.length; i++) {
        const q = activeLedQuads[i];
        const cellFill = Math.max(0, Math.min(2, visualSteps - i * 2));
        fillPistolQuad(q.bezel, '#070a0f');
        fillPistolQuad(q.full, '#141d29');
        if (cellFill > 0) {
          const isHalf = cellFill === 1;
          fillPistolQuad(isHalf ? q.half : q.full, ledMain);
          fillPistolQuad(isHalf ? q.coreHalf : q.coreFull, ledCore);
        }
      }

      // 4. FOREGROUND REAR U-NOTCH IRON SIGHT OVERLAY (cleanly occludes LEDs on both idle & fire)
      ctx.drawImage(rearSightSpr, snapX, snapY, sw, sh);

      // 5. EJECTED SPINNING BRASS SHELL CASING & RISING GUNSMOKE WISPS
      const shotActive = (!isReloading || relElapsed < 0.45) && r > 0.12 && (mw!.fireFlash > 0.01 || r > 0.24);
      if (shotActive) {
        const shellT = Math.max(0, Math.min(1, (0.82 - r) / 0.70));
        if (shellT > 0.02 && shellT < 0.98) {
          const ex0 = snapX + meta.ejectionPort[0] * pistolPxScale;
          const ey0 = snapY + meta.ejectionPort[1] * pistolPxScale;
          const ex = ex0 + shellT * (inAdsModel ? 132 : 112);
          const ey = ey0 - Math.sin(shellT * Math.PI) * 58 + shellT * shellT * 92;
          ctx.save();
          ctx.translate(ex, ey);
          ctx.rotate(shellT * 10.5);
          ctx.fillStyle = '#0d1117';
          ctx.fillRect(-pistolPxScale * 3, -pistolPxScale * 1.5, pistolPxScale * 6, pistolPxScale * 3);
          ctx.fillStyle = '#d97706';
          ctx.fillRect(-pistolPxScale * 2.5, -pistolPxScale, pistolPxScale * 5, pistolPxScale * 2);
          ctx.fillStyle = '#fef3c7';
          ctx.fillRect(-pistolPxScale * 2, -pistolPxScale, pistolPxScale * 3, pistolPxScale * 0.8);
          ctx.restore();
        }
      }

      if (r > 0.14 && !flashHot) {
        ctx.save();
        const smokeCount = vmLite ? 2 : 3;
        for (let si = 0; si < smokeCount; si++) {
          const phase = Math.max(0, Math.min(1, (0.72 - r) / 0.58 + si * 0.18));
          if (phase <= 0 || phase >= 1) continue;
          const anchor = si === 0 ? meta.muzzle : meta.compPortL;
          const sx = snapX + Math.round(anchor[0] + Math.sin(t * 5 + si * 2) * 4 - phase * 6) * pistolPxScale;
          const sy = snapY + Math.round(anchor[1] - 4 - phase * 22) * pistolPxScale;
          const sz = (2 + Math.floor(phase * 2.5)) * pistolPxScale;
          ctx.globalAlpha = (1 - phase) * 0.34;
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(sx, sy, sz, sz);
        }
        ctx.restore();
      }

      ctx.restore();
    } else if (hasLance) {
      const r = mw!.recoil ?? 0;
      const isOverheated = Boolean(mw!.overheated);
      const isManualVent = isOverheated && Boolean(mw!.manualVent);
      const heatDur = Math.max(0.1, mw!.overheatDuration ?? 3.1);
      const heatTimer = Math.max(0, mw!.overheatTimer ?? 0);
      const heatFrac = isOverheated ? Math.max(0, Math.min(1, heatTimer / heatDur)) : 0;
      const heatElapsed = isOverheated ? Math.max(0, heatDur - heatTimer) : 0;

      const smooth01 = (v: number) => {
        const cl = Math.max(0, Math.min(1, v));
        return cl * cl * (3 - 2 * cl);
      };
      // Smoothly drop & cant into venting hold, scaling entry/exit smoothly for fast active vents
      const ventIn = Math.min(0.24, heatDur * 0.36);
      const ventOut = Math.min(0.28, heatDur * 0.38);
      const ventPose = isOverheated
        ? smooth01(heatElapsed / ventIn) * smooth01(heatTimer / ventOut)
        : 0;

      // Diegetic dispenser rack-up animation (0 = below frame -> 1 = settled into firing posture)
      const equipRaw = Math.max(0, Math.min(1, mw!.equipAnim ?? 1));
      const equipEase = 1 - Math.pow(1 - equipRaw, 3);
      const equipOvershoot =
        equipRaw > 0.65 && equipRaw < 1
          ? Math.sin(((equipRaw - 0.65) / 0.35) * Math.PI) * 14
          : 0;
      const equipDropY = (1 - equipEase) * 285 - equipOvershoot;
      const equipShiftX = (1 - equipEase) * 110;
      const equipCant = (1 - equipEase) * 0.28;

      // Right-click ADS blend: hip-fire lifts inward over 0..0.48, then swaps to centered down-the-barrel sight model
      const rawAds = isOverheated || equipRaw < 0.85 ? 0 : Math.max(0, Math.min(1, mw!.ads ?? 0));
      const eAds = smooth01(rawAds);
      const inAdsModel = eAds >= 0.48;
      const hipRaise = inAdsModel ? 1 : smooth01(eAds / 0.48);
      const adsSettle = inAdsModel ? smooth01((eAds - 0.48) / 0.52) : 0;

      const spr = inAdsModel
        ? (mw!.fireFlash > 0.14 ? bank.arcLanceAdsFire : bank.arcLanceAdsIdle)
        : (mw!.fireFlash > 0.14 ? bank.arcLanceFire : bank.arcLanceIdle);
      const rearSightSpr = inAdsModel ? bank.arcLanceAdsRearSight : bank.arcLanceRearSight;
      const meta = inAdsModel ? bank.arcLanceAdsMeta : bank.arcLanceMeta;
      const arcPxScale =
        inAdsModel && (spr as HTMLCanvasElement & { __nativeAds?: boolean }).__nativeAds
          ? 2.5
          : pxScale * (((spr as HTMLCanvasElement & { __baseW?: number }).__baseW || spr.width) / spr.width) * (inAdsModel ? 1.08 : 1.07);
      const sw = spr.width * arcPxScale;
      const sh = spr.height * arcPxScale;

      // Once settled into the venting pose, dry-fire pulls rattle the locked breech instead of lifting the muzzle
      const lockedDryRattle = isOverheated && heatElapsed > 0.32 ? r : 0;
      const activeRecoil = isOverheated && heatElapsed > 0.32 ? 0 : r;

      // 3-phase heavy plasma-cannon recoil:
      // 1) Instant violent full-chassis slam straight back into the shoulder
      // 2) Brief hydraulic buffer dwell near peak compression
      // 3) Weighted forward return with a subtle settle dip back onto target
      const kickRaw = activeRecoil > 0.72
        ? 0.86 + ((activeRecoil - 0.72) / 0.28) * 0.14
        : Math.pow(activeRecoil / 0.72, 1.35) * 0.86;
      const kick = activeRecoil > 0 ? Math.max(0, Math.min(1, kickRaw)) : 0;
      const settle = activeRecoil > 0 && activeRecoil < 0.55
        ? Math.sin((activeRecoil / 0.55) * Math.PI)
        : 0;
      const blastPeak = activeRecoil > 0.76 ? (activeRecoil - 0.76) / 0.24 : 0;
      const blastShakeX = blastPeak > 0 ? Math.sin(t * 165) * (inAdsModel ? 3.2 : 6.5) * blastPeak : 0;
      const blastShakeY = blastPeak > 0 ? Math.cos(t * 142) * (inAdsModel ? 3.4 : 5.2) * blastPeak : 0;

      // Heavy two-handed carry sway & pronounced sprint pump (pulls out cleanly on ADS, fire, or overheat)
      const sprintPose = inAdsModel || isOverheated ? 0 : Math.max(0, Math.min(1, (cam.sprintBlend ?? 0) * (1 - hipRaise) * (1 - Math.min(1, r * 1.6))));
      const swayDamp = inAdsModel ? 1 - adsSettle * 0.72 : 1 - hipRaise * 0.35;
      const strideBoost = 1 + sprintPose * 1.35;
      const strideX = Math.sin(state.swayPhase * 0.88) * 9.0 * swayDamp * strideBoost;
      const strideY = (Math.abs(Math.cos(state.swayPhase * 0.88)) * 9.0 * strideBoost + Math.sin(t * 1.85) * 2.0) * swayDamp;
      const sprintShiftX = -sprintPose * 26;
      const sprintDropY = sprintPose * 30;
      const sprintCant = -sprintPose * (0.13 + Math.sin(state.swayPhase * 0.88) * 0.035);
      const landDip = (cam.landingRecoil ?? 0) * (inAdsModel ? 18 : 32);

      // Distinct low-ready venting cant + slow venting heave + steam tremor & locked dry-fire rattle
      const ventShiftX = ventPose * 12;
      const ventDropY = ventPose * 68 + Math.sin(t * 2.7) * 4.5 * ventPose;
      const ventJitterX =
        (isOverheated ? Math.sin(t * 50) * (isManualVent ? 3.0 : 4.8) * heatFrac : 0) +
        Math.sin(t * 78) * 5.0 * lockedDryRattle;
      const ventJitterY =
        (isOverheated ? Math.cos(t * 43) * (isManualVent ? 2.2 : 3.6) * heatFrac : 0) +
        Math.cos(t * 64) * 3.0 * lockedDryRattle;

      let rawLeft: number;
      let rawTop: number;
      if (inAdsModel) {
        // Lock ADS front sight notch (meta.muzzle) directly onto viewport center (W/2, H/2)
        const adsRestLeft = Math.round(W * 0.5 - meta.muzzle[0] * arcPxScale) + (1 - adsSettle) * 28;
        const adsRestTop = Math.round(H * 0.5 - meta.muzzle[1] * arcPxScale) + (1 - adsSettle) * 18;
        rawLeft =
          adsRestLeft +
          Math.max(-18, Math.min(18, state.weaponLagX * 0.28)) +
          strideX +
          blastShakeX;
        rawTop =
          adsRestTop +
          Math.max(-14, Math.min(18, state.weaponLagY * 0.28)) +
          strideY +
          landDip -
          kick * 6 +
          settle * 4 +
          blastShakeY;
      } else {
        // Hip-fire rest smoothly lifting inward during first half of ADS raise
        const restLeft = Math.round(W - sw + (cam.isTouch ? 18 : 42)) - hipRaise * 64;
        const restTop = Math.round(H - sh + 68) - hipRaise * 22;
        rawLeft =
          restLeft +
          Math.max(-38, Math.min(38, state.weaponLagX * (1 - ventPose * 0.28) * 0.72 * swayDamp)) +
          strideX +
          kick * 58 -
          settle * 14 +
          blastShakeX +
          ventShiftX +
          ventJitterX +
          sprintShiftX +
          equipShiftX;
        rawTop =
          restTop +
          Math.max(-22, Math.min(34, state.weaponLagY * 0.7 * swayDamp)) +
          strideY +
          landDip -
          kick * 12 +
          settle * 8 +
          blastShakeY +
          ventDropY +
          ventJitterY +
          sprintDropY +
          equipDropY;
      }
      const snapX = Math.round(rawLeft / arcPxScale) * arcPxScale;
      const snapY = Math.round(rawTop / arcPxScale) * arcPxScale;

      // Brief ambient cyan concussion wash on the opening blast frames
      if (mw!.fireFlash > 0.35) {
        const washA = ((mw!.fireFlash - 0.35) / 0.65) * 0.14;
        ctx.save();
        ctx.fillStyle = `rgba(125, 211, 252, ${washA.toFixed(3)})`;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }

      ctx.save();
      // Heavy mechanical tilt while heaving the Arc-Lance up from the dispenser
      if (equipCant > 0.002) {
        const ePivotX = snapX + sw * 0.78;
        const ePivotY = snapY + sh * 0.82;
        ctx.translate(ePivotX, ePivotY);
        ctx.rotate(equipCant);
        ctx.translate(-ePivotX, -ePivotY);
      }

      // Subtle inward shoulder roll during the hip-to-ADS raise transition
      if (!inAdsModel && hipRaise > 0.002) {
        const aPivotX = snapX + sw * 0.55;
        const aPivotY = snapY + sh * 0.65;
        ctx.translate(aPivotX, aPivotY);
        ctx.rotate(-hipRaise * 0.065);
        ctx.translate(-aPivotX, -aPivotY);
      }

      // Pronounced angled low-ready sprint carry cant
      if (!inAdsModel && Math.abs(sprintCant) > 0.002) {
        const sPivotX = snapX + sw * 0.72;
        const sPivotY = snapY + sh * 0.80;
        ctx.translate(sPivotX, sPivotY);
        ctx.rotate(sprintCant);
        ctx.translate(-sPivotX, -sPivotY);
      }

      // 1. Overheat venting hold pivoted off the rear stock
      if (ventPose > 0.002 || lockedDryRattle > 0.002) {
        const vPivotX = snapX + sw * 0.85;
        const vPivotY = snapY + sh * 0.78;
        ctx.translate(vPivotX, vPivotY);
        ctx.rotate(-ventPose * 0.23 + lockedDryRattle * 0.018);
        const vSc = 1 + ventPose * 0.07;
        ctx.scale(vSc, vSc);
        ctx.translate(-vPivotX, -vPivotY);
      }

      // 2. Heavy full-chassis Z-compression along the barrel's vanishing axis
      if (kick > 0.002) {
        if (inAdsModel) {
          // Pure straight-back bore compression into the cheek/shoulder while sighting down the barrel
          const vpX = snapX + meta.muzzle[0] * arcPxScale;
          const vpY = snapY + meta.muzzle[1] * arcPxScale;
          const zSc = 1 + kick * 0.28;
          ctx.translate(vpX, vpY);
          ctx.scale(zSc, zSc);
          ctx.translate(-vpX, -vpY);
        } else {
          const vpX = snapX + 24 * arcPxScale;
          const vpY = snapY + 42 * arcPxScale;
          const zSc = 1 + kick * 0.30;
          ctx.translate(vpX, vpY);
          ctx.scale(zSc, zSc);
          ctx.translate(-vpX, -vpY);

          const rPivotX = snapX + sw * 0.58;
          const rPivotY = snapY + sh * 0.66;
          ctx.translate(rPivotX, rPivotY);
          ctx.rotate(kick * 0.022);
          ctx.translate(-rPivotX, -rPivotY);
        }
      }

      const maxCharge = Math.max(1, Math.floor(mw!.maxCharge ?? 12));
      const rawChargeCount = Math.max(0, Math.min(maxCharge, Math.floor(mw!.charge ?? 0)));
      const chargeCount =
        equipRaw < 0.98
          ? Math.min(rawChargeCount, Math.floor(Math.max(0, (equipRaw - 0.25) / 0.65) * maxCharge))
          : rawChargeCount;

      // Subtle cyan rail ignition flash as the Arc-Lance locks into ready posture
      if (equipRaw > 0.62 && equipRaw < 0.96) {
        const ign = Math.sin(((equipRaw - 0.62) / 0.34) * Math.PI);
        const ix = snapX + Math.round(meta.muzzle[0]) * arcPxScale;
        const iy = snapY + Math.round(meta.muzzle[1]) * arcPxScale;
        const iR = (38 + ign * 52) * arcPxScale * 0.45;
        if (vmLite) {
          ctx.fillStyle = `rgba(125, 211, 252, ${(ign * 0.48).toFixed(3)})`;
          ctx.fillRect(ix - iR * 0.65, iy - iR * 0.65, iR * 1.3, iR * 1.3);
        } else {
          const ig = ctx.createRadialGradient(ix, iy, 2, ix, iy, iR);
          ig.addColorStop(0, `rgba(224, 242, 254, ${(ign * 0.75).toFixed(3)})`);
          ig.addColorStop(0.5, `rgba(56, 189, 248, ${(ign * 0.35).toFixed(3)})`);
          ig.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = ig;
          ctx.fillRect(ix - iR, iy - iR, iR * 2, iR * 2);
        }
      }
      const flashHot = mw!.fireFlash > 0.14;
      const isPapArc = Boolean(mw?.upgraded);

      // 1. HEAVY ARC-PLASMA MUZZLE BLAST, SHOCK RING & FORKED LIGHTNING — strictly BEHIND gun silhouette
      if (mw!.fireFlash > 0.04) {
        const fx = snapX + Math.round(meta.muzzle[0]) * arcPxScale;
        const fy = snapY + Math.round(meta.muzzle[1]) * arcPxScale;
        const fAlpha = mw!.fireFlash;
        const blastR = 235 * Math.pow(fAlpha, 0.65);
        if (vmLite) {
          ctx.fillStyle = `rgba(${isPapArc ? '217, 70, 239' : '56, 189, 248'}, ${(fAlpha * 0.35).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(fx, fy, blastR * 0.72, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = `rgba(${isPapArc ? '250, 232, 255' : '224, 242, 254'}, ${(fAlpha * 0.75).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(fx, fy, blastR * 0.32, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const grad = ctx.createRadialGradient(fx, fy, 6, fx, fy, blastR);
          grad.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
          grad.addColorStop(0.20, isPapArc ? 'rgba(250, 232, 255, 0.86)' : 'rgba(224, 242, 254, 0.84)');
          grad.addColorStop(0.48, isPapArc ? 'rgba(217, 70, 239, 0.44)' : 'rgba(56, 189, 248, 0.42)');
          grad.addColorStop(0.78, isPapArc ? 'rgba(147, 51, 234, 0.15)' : 'rgba(2, 132, 199, 0.14)');
          grad.addColorStop(1, isPapArc ? 'rgba(147, 51, 234, 0)' : 'rgba(2, 132, 199, 0)');
          ctx.fillStyle = grad;
          ctx.fillRect(fx - blastR, fy - blastR, blastR * 2, blastR * 2);
        }

        // Expanding ionized shockwave ring around muzzle on discharge
        const expand = 1 - fAlpha;
        const ringR = (16 + expand * 54) * arcPxScale;
        ctx.save();
        ctx.strokeStyle = `rgba(${isPapArc ? '245, 208, 254' : '186, 230, 253'}, ${Math.min(0.85, fAlpha * 0.95)})`;
        ctx.lineWidth = Math.max(2, arcPxScale * 2 * fAlpha);
        ctx.beginPath();
        ctx.ellipse(fx, fy, ringR, ringR * 0.72, -0.25, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Big pixel-crisp plasma flare + jagged branching discharge arcs
        if (flashHot) {
          const rCore = Math.round((11 + fAlpha * 14) * arcPxScale);
          ctx.fillStyle = isPapArc ? '#9333ea' : '#0284c7';
          ctx.fillRect(fx - rCore, fy - arcPxScale * 2, rCore * 2, arcPxScale * 4);
          ctx.fillRect(fx - arcPxScale * 2, fy - rCore, arcPxScale * 4, rCore * 2);
          ctx.fillStyle = isPapArc ? '#e879f9' : '#38bdf8';
          const rSub = Math.round(rCore * 0.75);
          ctx.fillRect(fx - rSub, fy - arcPxScale * 2, rSub * 2, arcPxScale * 4);
          ctx.fillRect(fx - arcPxScale * 2, fy - rSub, arcPxScale * 4, rSub * 2);
          ctx.fillStyle = '#ffffff';
          const rHot = Math.round(rCore * 0.42);
          ctx.fillRect(fx - rHot, fy - rHot, rHot * 2, rHot * 2);

          // 5 jagged plasma discharge tendrils lashing out from the prong gap
          const tick = Math.floor(t * 48);
          ctx.save();
          ctx.lineCap = 'square';
          const tendrilCount = vmLite ? 3 : 5;
          for (let ai = 0; ai < tendrilCount; ai++) {
            const ang = -2.6 + ai * 0.82 + (((tick * 17 + ai * 31) % 7) - 3) * 0.08;
            const len = (22 + ((tick * 13 + ai * 19) % 16)) * arcPxScale * fAlpha;
            const mx = fx + Math.cos(ang) * len * 0.52 + (((tick + ai * 7) % 5) - 2) * arcPxScale * 2;
            const my = fy + Math.sin(ang) * len * 0.52 + (((tick * 3 + ai) % 5) - 2) * arcPxScale * 2;
            const ex = fx + Math.cos(ang) * len;
            const ey = fy + Math.sin(ang) * len;
            ctx.strokeStyle = isPapArc ? '#e879f9' : '#38bdf8';
            ctx.lineWidth = arcPxScale * 2;
            ctx.beginPath();
            ctx.moveTo(fx, fy);
            ctx.lineTo(mx, my);
            ctx.lineTo(ex, ey);
            ctx.stroke();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = arcPxScale;
            ctx.stroke();
          }
          ctx.restore();
        }


      }

      // 2. IDLE PRONG ELECTRIC ARC — drawn BEHIND the gun sprite inside the open fork gap
      //    Off during overheat lockout; warns amber-red when on the final cell (charge === 1)
      if (!isOverheated && chargeCount > 0 && !flashHot) {
        const tick = Math.floor(t * 18);
        const j1 = ((tick * 13 + 5) % 3) - 1;
        const j2 = ((tick * 29 + 7) % 3) - 1;
        const xL = snapX + Math.round(meta.prongL[0]) * arcPxScale;
        const xR = snapX + Math.round(meta.prongR[0]) * arcPxScale;
        const yBase = snapY + Math.round((meta.prongL[1] + meta.prongR[1]) * 0.5) * arcPxScale;
        const midX = Math.round((xL + xR) * 0.5);
        const lowWarn = chargeCount <= 2;
        ctx.fillStyle = lowWarn ? '#f97316' : '#38bdf8';
        ctx.fillRect(xL, yBase + j1 * arcPxScale, Math.max(arcPxScale, midX - xL), arcPxScale);
        ctx.fillRect(midX, yBase + j2 * arcPxScale, Math.max(arcPxScale, xR - midX), arcPxScale);
        ctx.fillStyle = lowWarn ? '#fef08a' : '#e0f2fe';
        ctx.fillRect(midX - arcPxScale, yBase + j1 * arcPxScale, arcPxScale * 2, arcPxScale);
      }

      // Compute diegetic thermal stage colors BEFORE drawing weapon sprite so ambient LED halos
      // render strictly BEHIND the solid metal silhouette (zero glow bleed through the sight wall)
      const chargeRatio = chargeCount / maxCharge;
      const redBlink = Math.sin(t * (chargeCount <= 2 ? 22 : 14)) > -0.15;
      const pipCount = Math.max(1, meta.ledQuads.length);
      const totalSteps = pipCount * 2;
      const heatStepsLeft = isOverheated
        ? isManualVent
          ? Math.max(1, Math.min(totalSteps, Math.ceil((1 - heatFrac) * totalSteps)))
          : Math.max(1, Math.min(totalSteps, Math.ceil(heatFrac * totalSteps)))
        : 0;
      const visualChargeSteps =
        chargeCount <= 0
          ? 0
          : maxCharge === totalSteps
            ? chargeCount
            : Math.max(1, Math.min(totalSteps, Math.ceil((chargeCount * totalSteps) / maxCharge)));
      const isCoolBand = chargeRatio >= 0.5;
      const isWarmBand = chargeRatio >= 0.25 && chargeRatio < 0.5;
      const activePool = isOverheated ? heatStepsLeft : visualChargeSteps;

      const stageMain = isManualVent
        ? '#38bdf8'
        : isOverheated
          ? (redBlink ? '#ef4444' : '#b91c1c')
          : flashHot
            ? '#fef08a'
            : isCoolBand
              ? '#38bdf8'
              : isWarmBand
                ? '#f59e0b'
                : (redBlink ? '#ef4444' : '#f97316');
      const stageCore = isManualVent
        ? '#e0f2fe'
        : isOverheated
          ? (redBlink ? '#fecaca' : '#f87171')
          : flashHot
            ? '#ffffff'
            : isCoolBand
              ? '#e0f2fe'
              : isWarmBand
                ? '#fef3c7'
                : '#fde047';
      const stageGlowRgb = isManualVent
        ? '56, 189, 248'
        : isOverheated
          ? '239, 68, 68'
          : isCoolBand
            ? '56, 189, 248'
            : isWarmBand
              ? '245, 158, 11'
              : '239, 68, 68';

      // 2B. AMBIENT BRIDGE LED HALOS — drawn behind the rifle so the sight block & bridge cleanly mask them
      if (!vmLite) for (let i = 0; i < pipCount; i++) {
        const cellFill = Math.max(0, Math.min(2, activePool - i * 2));
        if (cellFill <= 0) continue;
        const q = meta.ledQuads[i];
        if (!q) continue;
        const isHalf = cellFill === 1;
        const cx = snapX + q.center[0] * arcPxScale;
        const cy = snapY + (q.center[1] - 2) * arcPxScale;
        const haloR = (9 + i * 1.1) * arcPxScale;
        const haloAlpha = isOverheated ? (isHalf ? 0.30 : 0.48) : (isHalf ? 0.24 : 0.40);
        const halo = ctx.createRadialGradient(cx, cy, arcPxScale, cx, cy, haloR);
        halo.addColorStop(0, `rgba(${stageGlowRgb}, ${haloAlpha})`);
        halo.addColorStop(0.55, `rgba(${stageGlowRgb}, ${haloAlpha * 0.28})`);
        halo.addColorStop(1, `rgba(${stageGlowRgb}, 0)`);
        ctx.fillStyle = halo;
        ctx.fillRect(cx - haloR, cy - haloR, haloR * 2, haloR * 2);
      }

      // 3. WEAPON VIEWMODEL SPRITE (cleanly occludes flash, idle arc & downward LED bloom behind solid metal)
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(spr, snapX, snapY, sw, sh);
      if (mw?.upgraded) {
        drawPapSheenOverSprite(ctx, spr, snapX, snapY, sw, sh, t);
      }

      const fillQuad = (pts: [number, number][], color: string) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(snapX + pts[0][0] * arcPxScale, snapY + pts[0][1] * arcPxScale);
        for (let k = 1; k < pts.length; k++) {
          ctx.lineTo(snapX + pts[k][0] * arcPxScale, snapY + pts[k][1] * arcPxScale);
        }
        ctx.closePath();
        ctx.fill();
      };

      // 4A. Perspective-Aligned 6-Cell Top Bridge Capacitor Strip (crisp recessed cells, zero side bleed)
      for (let i = 0; i < pipCount; i++) {
        const q = meta.ledQuads[i];
        if (!q) continue;
        const cellFill = Math.max(0, Math.min(2, activePool - i * 2));

        fillQuad(q.bezel, '#070a0f');
        fillQuad(q.full, '#141d29');

        if (cellFill > 0) {
          const isHalf = cellFill === 1;
          fillQuad(isHalf ? q.half : q.full, stageMain);
          fillQuad(isHalf ? q.coreHalf : q.coreFull, stageCore);
        }
      }

      // 4B. Perspective-Aligned Underside Ammo Cartridge Cells (flush inside slanted magazine window)
      for (let ci = 0; ci < meta.cartridgeQuads.length; ci++) {
        const cq = meta.cartridgeQuads[ci];
        if (!cq) continue;
        const cellFill = Math.max(0, Math.min(2, activePool - ci * 2));
        fillQuad(cq.full, '#0d1520');
        if (cellFill > 0) {
          const isHalf = cellFill === 1;
          fillQuad(isHalf ? cq.half : cq.full, stageMain);
          fillQuad(isHalf ? cq.coreHalf : cq.coreFull, stageCore);
        }
      }

      // 4C. Perspective-Aligned Flank Power Conduit (3 clean segments broken behind the steel clamps)
      for (const seg of meta.conduitQuads) {
        if (activePool > 0 || isOverheated) {
          fillQuad(seg.outer, stageMain);
          fillQuad(seg.core, stageCore);
        } else {
          fillQuad(seg.outer, '#121b26');
        }
      }

      // 4D. Pixel-Exact Cooling Louvers Glow on Redline / Overheat
      if (isOverheated || chargeCount <= 2) {
        const ventAlpha = isOverheated
          ? Math.min(1, 0.25 + heatFrac * 0.95)
          : (redBlink ? 0.92 : 0.42);
        ctx.save();
        ctx.globalAlpha = ventAlpha;
        const ventGlowSpr = isOverheated ? meta.ventGlowHot : meta.ventGlowWarn;
        if (ventGlowSpr) {
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(ventGlowSpr, snapX, snapY, sw, sh);
        } else {
          for (const vq of meta.ventQuads) {
            fillQuad(vq, isOverheated ? '#f97316' : '#ef4444');
          }
        }
        ctx.restore();
      }

      // 4E. Foreground U-Shaped Rear Iron Sight — always occludes top LED cells & glow halos
      ctx.drawImage(rearSightSpr, snapX, snapY, sw, sh);

      // 4F. Dramatic Steam/Coolant Jets from Vents & Coils During Overheat / Manual Vent
      if (isOverheated && heatFrac > 0.04) {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        for (let si = 0; si < 14; si += vmLite ? 2 : 1) {
          const phase = (t * (isManualVent ? 2.1 : 1.85) + si * 0.137) % 1;
          if (!meta.vents.length) break;
          const vAnchor = meta.vents[si % meta.vents.length];
          const sideBlast = isManualVent ? (si % 2 === 0 ? -1 : 1) * phase * 22 : 0;
          const sx =
            snapX +
            Math.round(vAnchor[0] - 4 + sideBlast + Math.sin(t * 4.2 + si * 2.1) * 9 - phase * 10) * arcPxScale;
          const sy = snapY + Math.round(vAnchor[1] - 4 - phase * (isManualVent ? 34 : 52)) * arcPxScale;
          const pSize = (3.5 + Math.floor(phase * 5)) * arcPxScale;
          const alpha = (1 - phase) * Math.min(1, heatFrac * 1.8) * 0.68;
          ctx.globalAlpha = alpha;
          ctx.fillStyle = isManualVent
            ? phase < 0.3 ? '#e0f2fe' : '#38bdf8'
            : phase < 0.25 ? '#fef08a' : phase < 0.6 ? '#fb923c' : '#cbd5e1';
          ctx.fillRect(sx, sy, pSize, pSize);
        }
        ctx.restore();
      }

      ctx.restore();
    } else {
      const ledOn = Math.sin(t * 2.2) > -0.6;
      const spr = ledOn ? bank.workLampOn : bank.workLampDim;
      const wMeta = bank.workLampMeta;
      const sw = spr.width * pxScale;
      const sh = spr.height * pxScale;
      const landDip = (cam.landingRecoil ?? 0) * 26;
      const strideX = Math.sin(state.swayPhase * 0.88) * 7.5;
      const strideY = Math.abs(Math.cos(state.swayPhase * 0.88)) * 8.0 + Math.sin(t * 1.9) * 1.8;
      // Grounded cleanly through bottom edge (y=316..784) so steep forearm never detaches on sway/jump
      const restLeft = cam.isTouch ? 768 : 836;
      const rawLeft =
        restLeft +
        Math.max(-34, Math.min(34, state.lanternLagX * 0.9)) +
        strideX;
      const rawTop =
        316 +
        Math.max(-22, Math.min(34, state.lanternLagY * 0.82)) +
        strideY +
        landDip;
      const snapX = Math.round(rawLeft / pxScale) * pxScale;
      const snapY = Math.round(rawTop / pxScale) * pxScale;

      ctx.save();
      // Subtle pendulum carry tilt on turns & footsteps pivoted off the wrist/forearm
      const lampTilt = Math.max(-0.045, Math.min(0.045, state.lanternLagX * 0.0012 + strideX * 0.0014));
      if (Math.abs(lampTilt) > 0.001) {
        const pivotX = snapX + sw * 0.78;
        const pivotY = snapY + sh * 0.88;
        ctx.translate(pivotX, pivotY);
        ctx.rotate(lampTilt);
        ctx.translate(-pivotX, -pivotY);
      }

      // Soft atmospheric cold-phosphor bloom strictly BEHIND the cage & steel housing
      const bx = snapX + Math.round(wMeta.bulb[0]) * pxScale;
      const by = snapY + Math.round(wMeta.bulb[1]) * pxScale;
      const lampPulse = Math.max(0.45, Math.min(1.08, fc.lanStrength / 0.68)) * (0.97 + 0.03 * Math.sin(t * 19.5));
      const glowR = 135 * lampPulse;
      if (vmLite) {
        ctx.fillStyle = `rgba(147, 197, 253, ${(0.16 * lampPulse).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(bx, by, glowR * 0.72, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(218, 238, 255, ${(0.30 * lampPulse).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(bx, by, glowR * 0.34, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const grad = ctx.createRadialGradient(bx, by, 14, bx, by, glowR);
        grad.addColorStop(0, `rgba(218, 238, 255, ${0.42 * lampPulse})`);
        grad.addColorStop(0.36, `rgba(147, 197, 253, ${0.22 * lampPulse})`);
        grad.addColorStop(0.72, `rgba(96, 165, 250, ${0.08 * lampPulse})`);
        grad.addColorStop(1, 'rgba(96, 165, 250, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(bx - glowR, by - glowR, glowR * 2, glowR * 2);
      }

      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(spr, snapX, snapY, sw, sh);
      ctx.restore();
    }
    }
    if (megaVmLayerCtx) endPixelLayer(mainCtx, state, W, H);
    // CO-OP FOOT RING + FACING ARROW
    const footMarkers = (state as any)._coopMarkerFrame === t ? ((state as any)._coopFootMarkers as any[]) : null;
    if (footMarkers && footMarkers.length > 0) {
      const horizScreenY = fc.horizonRow * (H / fc.BUF_H);
      const projPt = (m: any, wx: number, wy: number, wz: number) => {
        const rx = wx - m.camX;
        const ry = wy - m.camY;
        const ty = m.invDetBuf * (-m.planeY * rx + m.planeX * ry);
        if (ty <= 0.18) return null;
        const tx = m.invDetBuf * (m.dirY * rx - m.dirX * ry);
        return {
          x: W * 0.5 * (1 + tx / ty),
          y: horizScreenY + ((m.eyeZ - wz) * fc.projScreenH) / ty,
        };
      };
      mainCtx.save();
      for (const m of footMarkers) {
        const ringR = m.downed ? 0.52 : 0.42;
        const ringZ = m.floorZ + 0.03;
        const segs = 20;
        const alpha = Math.max(0.28, Math.min(0.88, 1.15 - m.dist * 0.045));
        mainCtx.strokeStyle = m.color;
        mainCtx.fillStyle = m.color;
        mainCtx.lineWidth = Math.max(1.5, Math.min(3.5, 9 / Math.max(1.5, m.dist)));
        mainCtx.globalAlpha = alpha * (m.downed ? 0.65 + 0.35 * Math.sin(t * 9) : 0.85);
        mainCtx.beginPath();
        let started = false;
        for (let s = 0; s <= segs; s++) {
          const a = (s / segs) * Math.PI * 2;
          const pt = projPt(m, m.wx + Math.cos(a) * ringR, m.wy + Math.sin(a) * ringR, ringZ);
          if (!pt) {
            started = false;
            continue;
          }
          if (!started) {
            mainCtx.moveTo(pt.x, pt.y);
            started = true;
          } else {
            mainCtx.lineTo(pt.x, pt.y);
          }
        }
        mainCtx.stroke();
        // Forward-facing chevron / caret
        const tip = projPt(m, m.wx + Math.cos(m.angle) * (ringR + 0.34), m.wy + Math.sin(m.angle) * (ringR + 0.34), ringZ);
        const wingL = projPt(m, m.wx + Math.cos(m.angle - 0.55) * (ringR + 0.04), m.wy + Math.sin(m.angle - 0.55) * (ringR + 0.04), ringZ);
        const wingR = projPt(m, m.wx + Math.cos(m.angle + 0.55) * (ringR + 0.04), m.wy + Math.sin(m.angle + 0.55) * (ringR + 0.04), ringZ);
        if (tip && wingL && wingR) {
          mainCtx.globalAlpha = Math.min(1, alpha * 1.15);
          mainCtx.beginPath();
          mainCtx.moveTo(tip.x, tip.y);
          mainCtx.lineTo(wingL.x, wingL.y);
          mainCtx.lineTo(wingR.x, wingR.y);
          mainCtx.closePath();
          mainCtx.fill();
        }
      }
      mainCtx.restore();
    }
    // OVERHEAD LANTERN BUTT-END MELEE BASH
    const mSwing = fc.megaWeapon?.meleeSwing ?? 0;
    if (mSwing > 0.01) {
      const lanternFrames = getLanternCanvases(theme);
      if (lanternFrames.length > 0) {
        const lImg = lanternFrames[Math.abs(Math.floor(flicker * 9)) % lanternFrames.length];
        const p = 1 - Math.max(0, Math.min(1, mSwing)); // 0 -> 1 through swing
        const strike = p < 0.38 ? p / 0.38 : 1 - (p - 0.38) / 0.62;
        const ease = strike * strike * (3 - 2 * strike);
        const pxScale = 3.8 + ease * 1.1;
        const lw = lImg.width * pxScale;
        const lh = lImg.height * pxScale;
        const cx = W * (0.72 - ease * 0.30);
        const cy = H * (0.14 + ease * 0.56);
        const rot = 2.35 + ease * 1.05; // inverted overhead bash with butt end leading
        mainCtx.save();
        mainCtx.imageSmoothingEnabled = false;
        mainCtx.globalAlpha = Math.min(1, mSwing * 2.2);
        // Subtle motion-trail ghost on the downswing
        if (p < 0.45) {
          mainCtx.save();
          mainCtx.globalAlpha = 0.28 * mSwing;
          mainCtx.translate(cx + 34, cy - 42);
          mainCtx.rotate(rot - 0.28);
          mainCtx.drawImage(lImg, -lw * 0.5, -lh * 0.5, lw, lh);
          mainCtx.restore();
        }
        mainCtx.translate(cx, cy);
        mainCtx.rotate(rot);
        mainCtx.drawImage(lImg, -lw * 0.5, -lh * 0.5, lw, lh);
        mainCtx.restore();
      }
    }
  } else {
    const baseX =
      (cam.isTouch ? 945 : 1090) +
      state.lanternLagX +
      Math.sin(state.swayPhase * 0.85) * 4.5;
    const baseY = 674 + state.lanternLagY + Math.abs(Math.cos(state.swayPhase * 0.85)) * 5.5;
    const swingAngle = state.lanternLagX * 0.0045 + Math.sin(state.swayPhase * 0.85) * 0.025;

    // Pixel-art handheld lantern (pre-baked, flame animation driven by the existing flicker)
    const lanternFrames = getLanternCanvases(theme);
    if (lanternFrames.length > 0) {
      const lanternImg = lanternFrames[Math.abs(Math.floor(flicker * 9)) % lanternFrames.length];
      const pxScale = 3;
      const lw = lanternImg.width * pxScale;
      const lh = lanternImg.height * pxScale;
      const swayPx = Math.round((swingAngle * 260) / pxScale) * pxScale;
      const lx = Math.round((baseX - lw * 0.5) / pxScale) * pxScale + swayPx;
      const ly = Math.round((baseY + 26 - lh) / pxScale) * pxScale;
      ctx.save();
      // stepped glow: flat translucent discs instead of a smooth gradient
      const gcx = lx + lw * 0.5;
      const gcy = ly + lh * 0.58;
      ctx.fillStyle = `rgba(${theme.flameRgb}, 0.05)`;
      ctx.beginPath();
      ctx.arc(gcx, gcy, 150 * flicker, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(${theme.flameRgb}, 0.05)`;
      ctx.beginPath();
      ctx.arc(gcx, gcy, 102 * flicker, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(${theme.flameRgb}, 0.07)`;
      ctx.beginPath();
      ctx.arc(gcx, gcy, 62 * flicker, 0, Math.PI * 2);
      ctx.fill();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(lanternImg, lx, ly, lw, lh);
      ctx.restore();
    }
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

  if (theme.megastructure && stalker && stalker.active && stalker.phase !== 'DORMANT') {
    const sdx = wrapRel(stalker.x - camX, mapW, theme.wrapAround);
    const sdy = wrapRel(stalker.y - camY, mapH, theme.wrapAround);
    const sDist = Math.hypot(sdx, sdy);
    if (sDist < 8.5) {
      const isChase = stalker.alertMode === 'CHASE' || stalker.phase === 'CHASE';
      const prox = Math.max(0, Math.min(1, (8.5 - sDist) / 7.2));
      const pulse = 0.72 + 0.28 * Math.sin(t * (isChase ? 11.5 : 4.2));
      const edgeAlpha = prox * (isChase ? 0.34 : 0.16) * pulse;
      if (edgeAlpha > 0.015) {
        ctx.save();
        const dreadGrad = ctx.createRadialGradient(
          W * 0.5,
          H * 0.5,
          H * (isChase ? 0.28 : 0.34),
          W * 0.5,
          H * 0.5,
          W * 0.66
        );
        dreadGrad.addColorStop(0, 'rgba(0,0,0,0)');
        dreadGrad.addColorStop(0.68, `rgba(92, 6, 8, ${(edgeAlpha * 0.42).toFixed(3)})`);
        dreadGrad.addColorStop(1, `rgba(148, 8, 12, ${edgeAlpha.toFixed(3)})`);
        ctx.fillStyle = dreadGrad;
        ctx.fillRect(0, 0, W, H);
        if (sDist < 3.5 && isChase) {
          const tearAlpha = Math.max(0, (3.5 - sDist) / 3.5) * 0.14;
          ctx.fillStyle = `rgba(220, 48, 48, ${tearAlpha.toFixed(3)})`;
          for (let i = 0; i < 3; i++) {
            if (hash2d(i, Math.floor(t * 20), 613) > 0.55) {
              const sy = Math.floor(hash2d(i + 9, Math.floor(t * 28), 619) * H);
              ctx.fillRect(0, sy, W, 2);
            }
          }
        }
        ctx.restore();
      }
    }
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
