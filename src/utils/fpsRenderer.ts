import { WEAPON_DEFS, type MegaPlayerProjectileKind, type MegaWeaponId } from '../data/megaWeapons';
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
  terminalDead?: ProceduralTexture;
  breakerOff?: ProceduralTexture;
  breakerOn?: ProceduralTexture;
  weaponLocker?: ProceduralTexture;
  medStation?: ProceduralTexture;
  nachtDoorDebris?: ProceduralTexture;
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
  nachtBoxWeapon?: { weaponId: MegaWeaponId; phase: 'ROLLING' | 'READY'; lift: number } | null;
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
  slatDist: Float32Array;
  slatWallX: Float32Array;
  slatPlanks: Uint8Array;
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
      if (sc.kind === 'MYSTERY_BOX') {
        const dx = isBase ? wrapRel(sc.x + 0.5 - refX, mapW, theme.wrapAround) : sc.x + 0.5 - refX;
        const dy = isBase ? wrapRel(sc.y + 0.5 - refY, mapH, theme.wrapAround) : sc.y + 0.5 - refY;
        if (dx * dx + dy * dy < 160) {
          const pulse = 0.72 + 0.28 * Math.sin(t * 2.6 + sc.x * 1.1 + sc.y * 0.9);
          list.push({
            x: isBase ? refX + dx : sc.x + 0.5,
            y: isBase ? refY + dy : sc.y + 0.5,
            r: 0.28,
            g: 0.78,
            b: 1.0,
            radius: 4.8,
            invRadiusSq: 1 / (4.8 * 4.8),
            intensity: 0.72 * pulse,
          });
        }
        continue;
      }
      if (sc.kind === 'PERK_VITAL' || sc.kind === 'PERK_RELOAD' || sc.kind === 'PERK_OVERDRIVE') {
        const dx = isBase ? wrapRel(sc.x + 0.5 - refX, mapW, theme.wrapAround) : sc.x + 0.5 - refX;
        const dy = isBase ? wrapRel(sc.y + 0.5 - refY, mapH, theme.wrapAround) : sc.y + 0.5 - refY;
        if (dx * dx + dy * dy < 160) {
          const [lr, lg, lb] =
            sc.kind === 'PERK_VITAL'
              ? [0.95, 0.22, 0.24]
              : sc.kind === 'PERK_RELOAD'
                ? [0.20, 0.92, 0.42]
                : [0.98, 0.68, 0.18];
          list.push({
            x: isBase ? refX + dx : sc.x + 0.5,
            y: isBase ? refY + dy : sc.y + 0.5,
            r: lr,
            g: lg,
            b: lb,
            radius: 4.2,
            invRadiusSq: 1 / (4.2 * 4.2),
            intensity: 0.66,
          });
        }
        continue;
      }
      if (sc.kind === 'PAP_MACHINE') {
        const dx = isBase ? wrapRel(sc.x + 0.5 - refX, mapW, theme.wrapAround) : sc.x + 0.5 - refX;
        const dy = isBase ? wrapRel(sc.y + 0.5 - refY, mapH, theme.wrapAround) : sc.y + 0.5 - refY;
        if (dx * dx + dy * dy < 160) {
          list.push({
            x: isBase ? refX + dx : sc.x + 0.5,
            y: isBase ? refY + dy : sc.y + 0.5,
            r: 0.76,
            g: 0.28,
            b: 1.0,
            radius: 5.2,
            invRadiusSq: 1 / (5.2 * 5.2),
            intensity: 0.82,
          });
        }
        continue;
      }
      if (sc.kind === 'NACHT_RADIO') {
        const dx = isBase ? wrapRel(sc.x + 0.5 - refX, mapW, theme.wrapAround) : sc.x + 0.5 - refX;
        const dy = isBase ? wrapRel(sc.y + 0.5 - refY, mapH, theme.wrapAround) : sc.y + 0.5 - refY;
        if (dx * dx + dy * dy < 160) {
          list.push({
            x: isBase ? refX + dx : sc.x + 0.5,
            y: isBase ? refY + dy : sc.y + 0.5,
            r: 0.25,
            g: 0.92,
            b: 0.55,
            radius: 3.2,
            invRadiusSq: 1 / (3.2 * 3.2),
            intensity: 0.48,
          });
        }
        continue;
      }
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
    if (sc.kind === 'FLOOR_CONDUIT') continue;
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

function buildMegastructureTextures(style: MegaStyle = 'SUMP', corrupted = false): BiomeTextureSet {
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

  // 6. NACHT DOOR / DEBRIS (tile === 16): quarantine hazard blast door with X-braces & glowing lock core
  const nachtDoorDebris = cloneWallABase();
  for (let y = 8; y < 124; y++) {
    for (let x = 10; x < 118; x++) {
      const inFrame = x <= 18 || x >= 109 || y <= 14 || y >= 117;
      const topHazard = y >= 14 && y <= 23 && x >= 19 && x <= 108;
      const botHazard = y >= 108 && y <= 116 && x >= 19 && x <= 108;
      const dx = x - 64;
      const dy = y - 66;
      const onBrace = Math.abs(dx - dy * 0.85) <= 5 || Math.abs(dx + dy * 0.85) <= 5;
      const inCore = x >= 44 && x <= 83 && y >= 54 && y <= 78;
      const inGlow = x >= 48 && x <= 79 && y >= 59 && y <= 73;
      const seam = Math.abs(dx) <= 1 && y >= 24 && y <= 107;
      let r = 34;
      let g = 39;
      let b = 47;
      let em = 0;
      if (inFrame) {
        const rivet = (x === 14 || x === 113) && (y % 18 === 4 || y % 18 === 5);
        r = rivet ? 132 : 52;
        g = rivet ? 142 : 60;
        b = rivet ? 154 : 70;
      } else if (topHazard || botHazard) {
        const stripe = ((x + y) >> 3) & 1;
        r = stripe ? 228 : 20;
        g = stripe ? 156 : 22;
        b = stripe ? 26 : 26;
        em = stripe ? 85 : 0;
      } else if (inCore) {
        if (inGlow) {
          const pulse = Math.abs(dx) < 6 && Math.abs(dy) < 3;
          r = pulse ? 255 : 238;
          g = pulse ? 190 : 72;
          b = pulse ? 105 : 32;
          em = pulse ? 245 : 205;
        } else {
          r = 22; g = 26; b = 33;
        }
      } else if (seam) {
        r = 16; g = 18; b = 22;
      } else if (onBrace) {
        const rust = hash2d(x, y, 911) > 0.78;
        r = rust ? 108 : 74;
        g = rust ? 68 : 82;
        b = rust ? 46 : 92;
      } else {
        const grit = (hash2d(x, y, 919) - 0.5) * 14;
        r = 38 + grit;
        g = 43 + grit;
        b = 50 + grit;
        if (Math.abs(y - 40) <= 1 || Math.abs(y - 92) <= 1) {
          r = 56; g = 189; b = 248; em = 140;
        }
      }
      setTexPx(nachtDoorDebris, x, y, r, g, b, em, 0);
    }
  }

  // 7. NACHT WALL BUYS (tile === 17): weathered concrete mounting bays with distinct glowing weapon silhouettes
  const buildWallBuyTex = (
    bRgb: [number, number, number],
    sRgb: [number, number, number],
    cRgb: [number, number, number],
    drawSil: (x: number, y: number) => 'CORE' | 'SIL' | null
  ): ProceduralTexture => {
    const tex = cloneWallABase();
    for (let y = 24; y <= 104; y++) {
      for (let x = 14; x <= 113; x++) {
        const inRim = x <= 18 || x >= 109 || y <= 28 || y >= 100;
        const inBracket =
          ((x >= 20 && x <= 32) || (x >= 95 && x <= 107)) && (y <= 34 || y >= 94) ||
          ((y >= 30 && y <= 42) || (y >= 86 && y <= 98)) && (x <= 24 || x >= 103);
        const scan = (y & 3) === 0 ? 0.80 : 1.0;
        let r = 18;
        let g = 30;
        let b = 42;
        let em = 24;
        if (inRim) {
          r = 34; g = 42; b = 52; em = 0;
        } else if (inBracket) {
          r = bRgb[0]; g = bRgb[1]; b = bRgb[2]; em = 190;
        } else {
          const hit = drawSil(x, y);
          if (hit === 'CORE') {
            r = cRgb[0]; g = cRgb[1]; b = cRgb[2]; em = 240;
          } else if (hit === 'SIL') {
            r = sRgb[0] * scan; g = sRgb[1] * scan; b = sRgb[2] * scan; em = 215;
          } else {
            r = 16; g = 28; b = 40; em = 28;
          }
        }
        setTexPx(tex, x, y, r, g, b, em, 0);
      }
    }
    return tex;
  };

  const nachtWallBuyVolt = buildWallBuyTex([34, 211, 238], [103, 232, 249], [250, 204, 21], (x, y) => {
    if (x >= 52 && x <= 68 && y >= 56 && y <= 60) return 'CORE';
    const inStock = x >= 24 && x <= 38 && y >= 54 && y <= 63;
    const inRecv = x >= 38 && x <= 82 && y >= 52 && y <= 62;
    const inBarrel = x >= 82 && x <= 101 && y >= 54 && y <= 59;
    const inGrip = x >= 41 && x <= 50 && y >= 62 && y <= 78;
    const inMag = x >= 60 && x <= 68 && y >= 62 && y <= 84;
    const inOptic = x >= 50 && x <= 64 && y >= 46 && y <= 52;
    return inStock || inRecv || inBarrel || inGrip || inMag || inOptic ? 'SIL' : null;
  });

  const nachtWallBuyDefrag = buildWallBuyTex([249, 115, 22], [253, 186, 116], [254, 240, 138], (x, y) => {
    if (x >= 48 && x <= 64 && y >= 57 && y <= 62) return 'CORE';
    const inStock = x >= 22 && x <= 42 && y >= 58 && y <= 72;
    const inRecv = x >= 40 && x <= 74 && y >= 53 && y <= 65;
    const inTopBbl = x >= 74 && x <= 104 && y >= 52 && y <= 58;
    const inPump = x >= 62 && x <= 90 && y >= 60 && y <= 67;
    const inGrip = x >= 38 && x <= 48 && y >= 65 && y <= 80;
    return inStock || inRecv || inTopBbl || inPump || inGrip ? 'SIL' : null;
  });

  const nachtWallBuyArc = buildWallBuyTex([59, 130, 246], [125, 211, 252], [240, 249, 255], (x, y) => {
    if (x >= 68 && x <= 90 && y >= 56 && y <= 62) return 'CORE';
    const inChassis = x >= 26 && x <= 66 && y >= 52 && y <= 67;
    const inProngTop = x >= 64 && x <= 102 && y >= 48 && y <= 54;
    const inProngBot = x >= 64 && x <= 102 && y >= 63 && y <= 69;
    const inGrip = x >= 38 && x <= 49 && y >= 67 && y <= 82;
    const inCell = x >= 48 && x <= 62 && y >= 45 && y <= 52;
    return inChassis || inProngTop || inProngBot || inGrip || inCell ? 'SIL' : null;
  });

  const nachtWallBuyRail = buildWallBuyTex([250, 204, 21], [253, 224, 71], [255, 255, 255], (x, y) => {
    if (x >= 44 && x <= 62 && y >= 52 && y <= 62) return 'CORE';
    const inBbl = x >= 42 && x <= 100 && y >= 48 && y <= 56;
    const inUnder = x >= 58 && x <= 94 && y >= 56 && y <= 60;
    const inCyl = x >= 38 && x <= 60 && y >= 52 && y <= 65;
    const inGrip = x >= 28 && x <= 42 && y >= 62 && y <= 82 && Math.abs(x - 36 + (y - 62) * 0.28) < 6;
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
    built = buildMegastructureTextures(theme.megaStyle ?? 'SUMP', theme.id === 'biome-megastructure-07');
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

function getCleanAbyssTextureSet(): BiomeTextureSet {
  const key = '__clean-abyss__';
  const existing = TEXTURE_CACHE.get(key);
  if (existing) return existing;
  const built = buildMegastructureTextures('ABYSS', false);
  TEXTURE_CACHE.set(key, built);
  return built;
}

function getCorruptedTrenchTextureSet(): BiomeTextureSet {
  const key = '__corrupt-trench__';
  const existing = TEXTURE_CACHE.get(key);
  if (existing) return existing;
  const built = buildMegastructureTextures('TRENCH', true);
  TEXTURE_CACHE.set(key, built);
  return built;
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
  workLampMeta: {
    bulb: [number, number];
    led: [number, number];
  };
  arcLanceIdle: HTMLCanvasElement;
  arcLanceFire: HTMLCanvasElement;
  arcLanceRearSight: HTMLCanvasElement;
  arcLanceAdsIdle: HTMLCanvasElement;
  arcLanceAdsFire: HTMLCanvasElement;
  pistolIdle: HTMLCanvasElement;
  pistolFire: HTMLCanvasElement;
  pistolRearSight: HTMLCanvasElement;
  pistolAdsIdle: HTMLCanvasElement;
  pistolAdsFire: HTMLCanvasElement;
  pistolAdsRearSight: HTMLCanvasElement;
  extraWeapons?: Partial<Record<MegaWeaponId, { hipIdle: HTMLCanvasElement; hipFire: HTMLCanvasElement; adsIdle: HTMLCanvasElement; adsFire: HTMLCanvasElement; vent?: HTMLCanvasElement; overheat?: HTMLCanvasElement }>>;
  pistolMeta: {
    muzzle: [number, number];
    compPortL: [number, number];
    compPortR: [number, number];
    ejectionPort: [number, number];
    ledQuads: {
      bezel: [number, number][];
      full: [number, number][];
      half: [number, number][];
      coreFull: [number, number][];
      coreHalf: [number, number][];
      center: [number, number];
    }[];
    ledQuadsFire: {
      bezel: [number, number][];
      full: [number, number][];
      half: [number, number][];
      coreFull: [number, number][];
      coreHalf: [number, number][];
      center: [number, number];
    }[];
  };
  pistolAdsMeta: {
    muzzle: [number, number];
    compPortL: [number, number];
    compPortR: [number, number];
    ejectionPort: [number, number];
    ledQuads: {
      bezel: [number, number][];
      full: [number, number][];
      half: [number, number][];
      coreFull: [number, number][];
      coreHalf: [number, number][];
      center: [number, number];
    }[];
    ledQuadsFire: {
      bezel: [number, number][];
      full: [number, number][];
      half: [number, number][];
      coreFull: [number, number][];
      coreHalf: [number, number][];
      center: [number, number];
    }[];
  };
  arcLanceAdsRearSight: HTMLCanvasElement;
  arcLanceAdsMeta: {
    muzzle: [number, number];
    prongL: [number, number];
    prongR: [number, number];
    ledQuads: {
      bezel: [number, number][];
      full: [number, number][];
      half: [number, number][];
      coreFull: [number, number][];
      coreHalf: [number, number][];
      center: [number, number];
    }[];
    cartridgeQuads: {
      full: [number, number][];
      half: [number, number][];
      coreFull: [number, number][];
      coreHalf: [number, number][];
    }[];
    conduitQuads: {
      outer: [number, number][];
      core: [number, number][];
    }[];
    ventQuads: [number, number][][];
    vents: [number, number][];
    ventGlowHot?: HTMLCanvasElement;
    ventGlowWarn?: HTMLCanvasElement;
  };
  arcLanceMeta: {
    muzzle: [number, number];
    prongL: [number, number];
    prongR: [number, number];
    ledQuads: {
      bezel: [number, number][];
      full: [number, number][];
      half: [number, number][];
      coreFull: [number, number][];
      coreHalf: [number, number][];
      center: [number, number];
    }[];
    cartridgeQuads: {
      full: [number, number][];
      half: [number, number][];
      coreFull: [number, number][];
      coreHalf: [number, number][];
    }[];
    conduitQuads: {
      outer: [number, number][];
      core: [number, number][];
    }[];
    ventQuads: [number, number][][];
    vents: [number, number][];
    ventGlowHot?: HTMLCanvasElement;
    ventGlowWarn?: HTMLCanvasElement;
  };
  specimenIdleRaw: MegaRawSprite;
  specimenAlertRaw: MegaRawSprite;
  specimenAlert2Raw: MegaRawSprite;
  specimenTelegraphRaw: MegaRawSprite;
  specimenDeadRaw: MegaRawSprite;
  constructIdleRaw: MegaRawSprite;
  constructAlertRaw: MegaRawSprite;
  constructAlert2Raw: MegaRawSprite;
  constructTelegraphRaw: MegaRawSprite;
  constructDeadRaw: MegaRawSprite;
  cyborgWalkerIdleRaw: MegaRawSprite;
  cyborgWalkerAlertRaw: MegaRawSprite;
  cyborgWalkerAlert2Raw: MegaRawSprite;
  cyborgWalkerTelegraphRaw: MegaRawSprite;
  cyborgWalkerDeadRaw: MegaRawSprite;
  cyborgHoundIdleRaw: MegaRawSprite;
  cyborgHoundAlertRaw: MegaRawSprite;
  cyborgHoundAlert2Raw: MegaRawSprite;
  cyborgHoundTelegraphRaw: MegaRawSprite;
  cyborgHoundDeadRaw: MegaRawSprite;
  cyborgHeavyIdleRaw: MegaRawSprite;
  cyborgHeavyAlertRaw: MegaRawSprite;
  cyborgHeavyAlert2Raw: MegaRawSprite;
  cyborgHeavyTelegraphRaw: MegaRawSprite;
  cyborgHeavyDeadRaw: MegaRawSprite;
  firewallStage1Raw: MegaRawSprite;
  firewallStage2Raw: MegaRawSprite;
  firewallStage3Raw: MegaRawSprite;
  firewallShieldRaw: MegaRawSprite[];
  firewallWaveRaw: MegaRawSprite;
  arcBoltRaw: MegaRawSprite;
  pistolSlugRaw: MegaRawSprite;
  voltSlugRaw: MegaRawSprite;
  railSlugRaw: MegaRawSprite;
  defragPelletRaw: MegaRawSprite;
  edisonEmpRaw: MegaRawSprite;
  arcSparkRaw: MegaRawSprite;
  enemyPulseRaw: MegaRawSprite;
  specimenBileRaw: MegaRawSprite;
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
  floorConduitRaw: MegaRawSprite;
  megaVentRaw: MegaRawSprite;
  cardMonumentRaw: MegaRawSprite;
  obsBoothRaw: MegaRawSprite;
  mysteryBoxRaw: MegaRawSprite;
  dropMaxAmmoRaw: MegaRawSprite;
  dropInstaKillRaw: MegaRawSprite;
  dropDoublePointsRaw: MegaRawSprite;
  dropNukeRaw: MegaRawSprite;
  dropCarpenterRaw: MegaRawSprite;
  perkVitalRaw: MegaRawSprite;
  perkReloadRaw: MegaRawSprite;
  perkOverdriveRaw: MegaRawSprite;
  papMachineRaw: MegaRawSprite;
  nachtRadioRaw: MegaRawSprite;
  coopOperativeRaw: MegaRawSprite;
  coopOperativeDownRaw: MegaRawSprite;
  wepIconRaw: Record<MegaWeaponId, MegaRawSprite>;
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
  if (!PAP_SHEEN_CANVAS) {
    PAP_SHEEN_CANVAS = document.createElement('canvas');
    PAP_SHEEN_CTX = PAP_SHEEN_CANVAS.getContext('2d');
  }
  const sCanvas = PAP_SHEEN_CANVAS;
  const sctx = PAP_SHEEN_CTX;
  if (!sctx) return;
  if (sCanvas.width !== spr.width || sCanvas.height !== spr.height) {
    sCanvas.width = spr.width;
    sCanvas.height = spr.height;
  }
  const w = sCanvas.width;
  const h = sCanvas.height;
  sctx.globalCompositeOperation = 'copy';
  sctx.imageSmoothingEnabled = false;
  sctx.drawImage(spr, 0, 0, w, h);
  sctx.globalCompositeOperation = 'source-in';
  const shift = ((t * 0.55) % 1) * w;
  const grad = sctx.createLinearGradient(shift - w * 0.5, 0, shift + w * 0.7, h);
  grad.addColorStop(0.0, '#6b21a8');
  grad.addColorStop(0.32, '#d946ef');
  grad.addColorStop(0.50, '#38bdf8');
  grad.addColorStop(0.68, '#e879f9');
  grad.addColorStop(1.0, '#581c87');
  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = 0.24 + 0.08 * Math.sin(t * 4.6);
  ctx.drawImage(sCanvas, dx, dy, dw, dh);
  ctx.restore();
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

  const addRawOutline = (
    spr: MegaRawSprite,
    or = 10,
    og = 13,
    ob = 17,
    skipVertEdges = false
  ): MegaRawSprite => {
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

  type RawPxFn = (x: number, y: number, r: number, g: number, b: number, a?: number, em?: number) => void;

  const discRaw = (
    px: RawPxFn,
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    r: number,
    g: number,
    b: number,
    em = 0
  ) => {
    const xMin = Math.floor(cx - rx);
    const xMax = Math.ceil(cx + rx);
    const yMin = Math.floor(cy - ry);
    const yMax = Math.ceil(cy + ry);
    const irx = 1 / Math.max(0.25, rx);
    const iry = 1 / Math.max(0.25, ry);
    for (let y = yMin; y <= yMax; y++) {
      const dy = (y - cy) * iry;
      for (let x = xMin; x <= xMax; x++) {
        const dx = (x - cx) * irx;
        if (dx * dx + dy * dy <= 1.0) px(x, y, r, g, b, 255, em);
      }
    }
  };

  const segRaw = (
    px: RawPxFn,
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    rad0: number,
    rad1: number,
    colorFn: (tx: number, ty: number, ox: number, oy: number, rad: number, u: number) => void
  ) => {
    const steps = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 3));
    for (let s = 0; s <= steps; s++) {
      const u = s / steps;
      const cx = x0 + (x1 - x0) * u;
      const cy = y0 + (y1 - y0) * u;
      const rad = rad0 + (rad1 - rad0) * u;
      const ir = Math.ceil(rad + 0.5);
      for (let oy = -ir; oy <= ir; oy++) {
        for (let ox = -ir; ox <= ir; ox++) {
          if (ox * ox + oy * oy <= rad * rad + 0.28) {
            colorFn(Math.round(cx + ox), Math.round(cy + oy), ox, oy, rad, u);
          }
        }
      }
    }
  };

  const hazardRaw = (px: RawPxFn, x0: number, y0: number, rw: number, rh: number) => {
    for (let y = y0; y < y0 + rh; y++) {
      for (let x = x0; x < x0 + rw; x++) {
        const stripe = (((x + y) >> 2) & 1) === 0;
        const wear = hash2d(x, y, 271) > 0.84;
        if (wear) {
          px(x, y, 42, 46, 52);
        } else if (stripe) {
          px(x, y, 186, 134, 34);
        } else {
          px(x, y, 22, 24, 29);
        }
      }
    }
  };

  // --- High-detail Per-Pixel Lit MegaRawSprites ---
  // 1A. chainBaseRaw (64x32): heavy bolted winch anchor plinth, hazard bumper, gussets, twin clevis & shackle pin
  const chainBaseRaw = addRawOutline(
    bakeRawSprite(64, 32, (px) => {
      // Heavy cast-iron base skirt + hazard bumper lip (y=24..30)
      rectRaw(px, 3, 25, 58, 6, 24, 28, 34);
      rectRaw(px, 4, 24, 56, 2, 72, 80, 92);
      hazardRaw(px, 6, 26, 52, 3);
      rectRaw(px, 4, 29, 56, 2, 16, 19, 24);
      // Chamfered steel flange deck (x=7..56, y=16..24)
      rectRaw(px, 7, 17, 50, 7, 52, 59, 69);
      rectRaw(px, 8, 16, 48, 2, 114, 124, 138);
      rectRaw(px, 54, 17, 3, 7, 30, 35, 43);
      for (let y = 17; y < 24; y++) {
        for (let x = 8; x < 56; x++) {
          const h = hash2d(x, y, 109);
          if (h > 0.81) px(x, y, 92, 54, 40);
          else if (h < 0.14) px(x, y, 36, 42, 50);
        }
      }
      // Six raised hex anchor bolts
      for (const bx of [10, 17, 24, 38, 45, 52]) {
        rectRaw(px, bx - 1, 18, 4, 4, 24, 28, 34);
        rectRaw(px, bx - 1, 18, 3, 3, 94, 104, 118);
        rectRaw(px, bx - 1, 18, 2, 2, 146, 156, 168);
      }
      // Twin riveted diagonal gusset ribs with lightening recesses (y=7..17)
      for (let y = 7; y <= 17; y++) {
        const span = Math.round(((y - 7) / 10) * 14);
        rectRaw(px, 21 - span, y, 5, 1, 86, 95, 108);
        rectRaw(px, 22 - span, y, 2, 1, 128, 138, 150);
        rectRaw(px, 38 + span, y, 5, 1, 46, 53, 63);
        rectRaw(px, 38 + span, y, 2, 1, 74, 82, 94);
      }
      // Heavy forged clevis yoke & pin (x=22..41, y=2..17)
      rectRaw(px, 22, 2, 20, 15, 38, 44, 53);
      rectRaw(px, 23, 3, 18, 13, 72, 81, 92);
      rectRaw(px, 23, 2, 18, 2, 132, 142, 154);
      rectRaw(px, 27, 5, 10, 8, 18, 22, 28);
      // Heavy clevis pin & retaining collet
      rectRaw(px, 19, 7, 26, 4, 118, 128, 140);
      rectRaw(px, 19, 7, 26, 1, 158, 168, 180);
      rectRaw(px, 19, 10, 26, 1, 30, 35, 42);
      rectRaw(px, 29, 3, 6, 4, 88, 98, 110);
    })
  );

  // 1B. chainLinkRaw (32x52, skipVertEdges=true): forged stud-link anchor chain
  const chainLinkRaw = addRawOutline(
    bakeRawSprite(32, 52, (px) => {
      // Upper face-on heavy oval stud link (y=0..30)
      for (let y = 0; y < 30; y++) {
        const dy = (y - 14.5) / 14.5;
        for (let x = 3; x < 29; x++) {
          const dx = (x - 15.5) / 11.5;
          const rOuter = dx * dx + dy * dy;
          const rInner = ((x - 15.5) / 5.4) ** 2 + ((y - 14.5) / 8.8) ** 2;
          if (rOuter <= 1.0 && rInner >= 1.0) {
            const hi = x < 11 || (y < 6 && dx < 0.25);
            const sh = x > 22 || y > 24;
            const pit = hash2d(x, y, 137);
            let r = hi ? 132 : sh ? 40 : 78;
            let g = hi ? 142 : sh ? 46 : 86;
            let b = hi ? 154 : sh ? 54 : 98;
            if (pit > 0.80) { r = Math.min(182, r + 32); g -= 8; b -= 16; }
            else if (pit < 0.14) { r -= 14; g -= 14; b -= 14; }
            px(x, y, r, g, b);
          }
        }
      }
      // Forged center stud cross-bar bracing the oval link (y=13..16)
      rectRaw(px, 9, 13, 14, 4, 54, 62, 72);
      rectRaw(px, 10, 13, 12, 1, 124, 134, 146);
      rectRaw(px, 10, 16, 12, 1, 28, 33, 40);
      // Lower edge-on cylindrical forged bar (y=22..51)
      for (let y = 22; y < 52; y++) {
        const grit = (y % 7) === 0 ? -12 : 0;
        const rust = hash2d(16, y, 149) > 0.78;
        px(11, y, 26, 31, 38);
        px(12, y, (rust ? 116 : 92) + grit, (rust ? 78 : 102) + grit, (rust ? 58 : 114) + grit);
        px(13, y, 136 + grit, 146 + grit, 158 + grit);
        px(14, y, 148 + grit, 158 + grit, 170 + grit);
        px(15, y, 102 + grit, 112 + grit, 124 + grit);
        px(16, y, 74 + grit, 82 + grit, 92 + grit);
        px(17, y, 52 + grit, 58 + grit, 66 + grit);
        px(18, y, 34, 39, 46);
        px(19, y, 22, 26, 32);
      }
      // Center forged weld collar ring
      rectRaw(px, 10, 34, 11, 5, 42, 48, 56);
      rectRaw(px, 11, 35, 9, 2, 118, 128, 140);
    }),
    10,
    13,
    17,
    true
  );

  // 2A. conduitBaseRaw (64x56): heavy coolant manifold cabinet with brass valve wheel, sight glass, dial & louvers
  const conduitBaseRaw = addRawOutline(
    bakeRawSprite(64, 56, (px) => {
      // Stepped hazard base plinth (y=49..54)
      rectRaw(px, 2, 49, 60, 6, 20, 24, 30);
      hazardRaw(px, 4, 51, 56, 3);
      rectRaw(px, 3, 48, 58, 2, 90, 100, 112);
      // Main chamfered gunmetal cabinet (x=4..59, y=5..48)
      rectRaw(px, 4, 6, 56, 42, 34, 40, 48);
      rectRaw(px, 5, 7, 52, 40, 66, 75, 87);
      rectRaw(px, 5, 6, 54, 2, 126, 136, 148);
      rectRaw(px, 5, 7, 2, 39, 102, 112, 124);
      rectRaw(px, 57, 7, 2, 40, 30, 35, 43);
      // Upper pipe collar sockets matching overhead conduitSegRaw pipes + flex cable
      for (const [sx, sw] of [
        [7, 13],
        [22, 11],
        [36, 9],
        [48, 7],
      ]) {
        rectRaw(px, sx, 2, sw, 5, 46, 54, 64);
        rectRaw(px, sx + 1, 2, sw - 2, 2, 128, 138, 150);
      }
      // Subtle weathering & plate seams
      rectRaw(px, 40, 8, 1, 38, 32, 38, 46);
      for (let y = 8; y < 46; y++) {
        for (let x = 6; x < 56; x++) {
          if (hash2d(x, y, 223) > 0.88) px(x, y, 86, 52, 38);
        }
      }
      // Left recessed louver bay (x=9..37, y=22..44)
      rectRaw(px, 9, 22, 28, 22, 24, 29, 36);
      rectRaw(px, 10, 23, 26, 20, 16, 20, 26);
      for (let ly = 25; ly <= 41; ly += 3) {
        rectRaw(px, 11, ly, 24, 2, 54, 62, 74);
        rectRaw(px, 11, ly, 24, 1, 88, 98, 110);
      }
      // Emissive diagnostic LED bar + power readouts above louvers
      rectRaw(px, 10, 11, 26, 8, 22, 27, 33);
      rectRaw(px, 12, 13, 14, 3, 224, 42, 44, 245);
      rectRaw(px, 14, 14, 10, 1, 255, 164, 148, 255);
      rectRaw(px, 29, 13, 4, 3, 56, 212, 236, 230);
      // Right coolant sight-glass column (x=42..46, y=24..43)
      rectRaw(px, 42, 24, 5, 19, 18, 22, 28);
      rectRaw(px, 43, 27, 3, 14, 38, 178, 210, 215);
      rectRaw(px, 44, 29, 1, 10, 168, 244, 255, 250);
      // Glass pressure dial gauge + brass valve handwheel
      discRaw(px, 52, 16, 4.5, 4.5, 22, 26, 32);
      discRaw(px, 52, 16, 3.2, 3.2, 164, 178, 190);
      px(52, 16, 24, 28, 34);
      px(53, 14, 212, 42, 44, 255, 210);
      // Tarnished brass valve handwheel (center (52, 34))
      for (let dy = -5; dy <= 5; dy++) {
        for (let dx = -5; dx <= 5; dx++) {
          const d = Math.hypot(dx, dy);
          if ((d >= 3.2 && d <= 5.2) || (Math.abs(dx) <= 1 && d <= 4.5) || (Math.abs(dy) <= 1 && d <= 4.5)) {
            const hi = dx < 0 || dy < 0;
            px(52 + dx, 34 + dy, hi ? 186 : 122, hi ? 140 : 86, hi ? 62 : 34);
          }
        }
      }
      discRaw(px, 52, 34, 1.4, 1.4, 220, 182, 96);
      // Corner rivets
      for (const bx of [7, 55]) {
        rectRaw(px, bx, 9, 2, 2, 138, 148, 160);
        rectRaw(px, bx, 44, 2, 2, 138, 148, 160);
      }
    })
  );

  // 2B. conduitSegRaw (64x64, skipVertEdges=true): asymmetric steel/copper/return pipes + ribbed flex cable + bolted flange
  const conduitSegRaw = addRawOutline(
    bakeRawSprite(64, 64, (px) => {
      // Pipe 1 (left thick insulated trunk x=8..19)
      for (let y = 0; y < 64; y++) {
        const rust = hash2d(9, y, 163) > 0.84 ? -16 : 0;
        const seam = y % 28 === 0 ? -24 : 0;
        px(8, y, 24, 29, 36);
        px(9, y, 56 + rust + seam, 64 + rust + seam, 76 + rust + seam);
        px(10, y, 102 + rust + seam, 112 + rust + seam, 124 + rust + seam);
        px(11, y, 140 + seam, 150 + seam, 164 + seam);
        px(12, y, 154 + seam, 164 + seam, 178 + seam);
        px(13, y, 114 + seam, 124 + seam, 136 + seam);
        px(14, y, 88 + rust + seam, 96 + rust + seam, 108 + rust + seam);
        px(15, y, 66 + rust + seam, 74 + rust + seam, 84 + rust + seam);
        px(16, y, 48 + rust + seam, 54 + rust + seam, 62 + rust + seam);
        px(17, y, 32, 37, 44);
        px(18, y, 22, 26, 32);
      }
      // Pipe 2 (center oxidized copper/bronze refrigerant line x=23..32)
      for (let y = 0; y < 64; y++) {
        const patina = hash2d(24, y, 179) > 0.82;
        px(23, y, 36, 28, 22);
        px(24, y, patina ? 74 : 112, patina ? 116 : 74, patina ? 102 : 48);
        px(25, y, 164, 112, 68);
        px(26, y, 194, 138, 86);
        px(27, y, 148, 98, 60);
        px(28, y, 112, 74, 46);
        px(29, y, patina ? 66 : 82, patina ? 102 : 52, patina ? 92 : 34);
        px(30, y, 48, 34, 24);
        px(31, y, 28, 20, 16);
      }
      // Pipe 3 (right dark steel return pipe x=37..45)
      for (let y = 0; y < 64; y++) {
        const grit = hash2d(38, y, 191) > 0.80 ? -10 : 0;
        px(37, y, 22, 26, 32);
        px(38, y, 68 + grit, 76 + grit, 88 + grit);
        px(39, y, 118 + grit, 128 + grit, 142 + grit);
        px(40, y, 94 + grit, 104 + grit, 116 + grit);
        px(41, y, 68 + grit, 76 + grit, 86 + grit);
        px(42, y, 46 + grit, 52 + grit, 60 + grit);
        px(43, y, 28, 32, 38);
      }
      // Ribbed black power flex conduit (x=49..54)
      for (let y = 0; y < 64; y++) {
        const rib = y % 4 < 2;
        px(49, y, 16, 19, 24);
        px(50, y, rib ? 44 : 28, rib ? 50 : 32, rib ? 58 : 38);
        px(51, y, rib ? 68 : 42, rib ? 76 : 48, rib ? 86 : 54);
        px(52, y, rib ? 52 : 34, rib ? 58 : 38, rib ? 66 : 44);
        px(53, y, 20, 24, 30);
      }
      // Heavy bolted steel cross-clamp collar across y=24..34
      rectRaw(px, 5, 24, 52, 10, 22, 27, 34);
      rectRaw(px, 6, 25, 50, 8, 68, 78, 90);
      rectRaw(px, 6, 24, 50, 1, 134, 144, 158);
      rectRaw(px, 6, 33, 50, 1, 24, 28, 34);
      for (const bx of [8, 20, 34, 46, 53]) {
        rectRaw(px, bx, 27, 3, 4, 28, 33, 40);
        rectRaw(px, bx, 27, 2, 3, 148, 158, 170);
      }
      // Micro flow-status LED on collar
      rectRaw(px, 26, 28, 4, 2, 214, 46, 44, 235);
    }),
    10,
    13,
    17,
    true
  );

  // 3. pylonOffRaw & pylonOnRaw (60x128): armored plinth, X-braced lattice mast, microwave dish, insulator arms & crimson Fresnel cage
  const buildRawPylon = (lit: boolean): MegaRawSprite =>
    addRawOutline(
      bakeRawSprite(60, 128, (px) => {
        // Heavy stepped concrete & steel base plinth (y=106..126)
        rectRaw(px, 6, 118, 48, 9, 44, 50, 58);
        rectRaw(px, 7, 118, 46, 1, 98, 108, 120);
        hazardRaw(px, 9, 120, 42, 4);
        rectRaw(px, 12, 106, 36, 12, 60, 68, 78);
        rectRaw(px, 13, 106, 34, 2, 118, 128, 142);
        rectRaw(px, 45, 107, 3, 11, 32, 37, 44);
        // Junction box on plinth + pilot LED
        rectRaw(px, 21, 109, 18, 8, 32, 38, 46);
        rectRaw(px, 23, 111, 3, 2, lit ? 228 : 90, lit ? 44 : 26, lit ? 44 : 26, lit ? 240 : 40);
        rectRaw(px, 31, 111, 5, 4, 54, 62, 72);

        // Central coaxial trunk & ladder spine (y=22..106)
        for (let y = 22; y <= 106; y++) {
          px(28, y, 30, 36, 44);
          px(29, y, 76, 86, 98);
          px(30, y, 96, 106, 118);
          px(31, y, 54, 62, 72);
        }

        // Tapered riveted steel X-brace lattice tower (y=22..106)
        for (let y = 22; y <= 106; y++) {
          const tNorm = (y - 22) / 84;
          const halfW = Math.round(4.0 + tNorm * 7.5);
          const lx = 29 - halfW;
          const rx = 30 + halfW;
          rectRaw(px, lx, y, 3, 1, 44, 52, 62);
          px(lx + 1, y, 122, 132, 144);
          rectRaw(px, rx - 2, y, 3, 1, 72, 80, 92);
          px(rx, y, 28, 33, 40);
          const step = (y - 22) % 10;
          if (step === 0) {
            rectRaw(px, lx + 1, y, rx - lx - 1, 2, 68, 78, 90);
            rectRaw(px, lx + 1, y, rx - lx - 1, 1, 114, 124, 136);
          } else {
            const span = Math.max(1, rx - lx - 4);
            const diag = Math.round((step / 10) * span);
            px(lx + 2 + diag, y, 88, 98, 110);
            px(lx + 3 + diag, y, 64, 72, 84);
            px(rx - 2 - diag, y, 52, 60, 70);
            px(rx - 3 - diag, y, 38, 44, 54);
          }
        }

        // Mid-mast directional sensor dish & cable clamp (y=58..66)
        rectRaw(px, 16, 60, 28, 3, 48, 56, 66);
        rectRaw(px, 17, 60, 26, 1, 112, 122, 136);
        discRaw(px, 14, 61, 4.5, 6.0, 58, 66, 78);
        discRaw(px, 13, 61, 3.0, 4.2, 24, 30, 38);
        px(13, 61, lit ? 210 : 72, lit ? 52 : 28, lit ? 52 : 28, 255, lit ? 190 : 0);

        // Dual upper insulator cross-arms + vertical dipole spikes (y=34..38)
        rectRaw(px, 9, 35, 42, 4, 44, 52, 62);
        rectRaw(px, 10, 35, 40, 1, 118, 128, 140);
        for (const ix of [10, 14, 45, 49]) {
          rectRaw(px, ix, 30, 2, 6, 86, 98, 112);
          px(ix, 31, 142, 152, 166);
        }
        // Cross-arm warning wing-tip LEDs
        px(10, 29, lit ? 242 : 76, lit ? 48 : 26, lit ? 48 : 26, 255, lit ? 240 : 0);
        px(49, 29, lit ? 242 : 76, lit ? 48 : 26, lit ? 48 : 26, 255, lit ? 240 : 0);

        // Beacon cradle, dual lightning prongs & armored glass Fresnel lens (y=5..22)
        rectRaw(px, 21, 19, 18, 4, 36, 42, 50);
        rectRaw(px, 22, 19, 16, 1, 118, 128, 140);
        // Side lightning prongs
        for (let y = 3; y <= 19; y++) {
          px(21, y, 88, 98, 110);
          px(38, y, 64, 74, 86);
        }
        // Fresnel glass cylinder & protective top cap
        rectRaw(px, 23, 6, 14, 3, 46, 54, 64);
        rectRaw(px, 24, 6, 12, 1, 126, 136, 148);
        rectRaw(px, 24, 9, 12, 10, lit ? 204 : 68, lit ? 34 : 22, lit ? 36 : 24, lit ? 235 : 42);
        // Fresnel cage ribs
        rectRaw(px, 23, 12, 14, 1, 40, 46, 54);
        rectRaw(px, 23, 16, 14, 1, 40, 46, 54);
        if (lit) {
          rectRaw(px, 26, 10, 8, 7, 244, 72, 62, 255);
          rectRaw(px, 28, 11, 4, 4, 255, 224, 212, 255);
          // Optical cross flare rays & halo pixels around beacon
          for (let dy = -6; dy <= 6; dy++) {
            for (let dx = -9; dx <= 9; dx++) {
              const dist = Math.hypot(dx, dy * 1.15);
              if (dist > 4.2 && dist <= 8.5 && (((dx + dy) & 1) === 0 || Math.abs(dy) <= 1)) {
                px(30 + dx, 13 + dy, 228, 48, 48, 255, 225);
              }
            }
          }
        } else {
          // Subtle glass glint & dark residual ember when off
          rectRaw(px, 26, 10, 2, 5, 132, 62, 64, 35);
          rectRaw(px, 29, 13, 2, 2, 116, 26, 26, 55);
        }
      })
    );
  const pylonOffRaw = buildRawPylon(false);
  const pylonOnRaw = buildRawPylon(true);

  // 3B. floorConduitRaw (56x32): sloped armored cable bridge, bolted arch clamps & grated optical strip
  const floorConduitRaw = addRawOutline(
    bakeRawSprite(56, 32, (px) => {
      // Contact shadow & outer sloped steel apron
      rectRaw(px, 2, 23, 52, 8, 22, 26, 32);
      rectRaw(px, 4, 18, 48, 8, 44, 51, 61);
      rectRaw(px, 5, 18, 46, 1, 102, 112, 126);
      hazardRaw(px, 6, 25, 44, 3);
      // Four heavy bolted retaining arches over recessed power trunk
      for (const rx of [8, 19, 30, 41]) {
        rectRaw(px, rx, 13, 6, 14, 58, 66, 78);
        rectRaw(px, rx + 1, 13, 4, 2, 126, 138, 152);
        rectRaw(px, rx + 5, 14, 1, 12, 28, 33, 40);
        rectRaw(px, rx + 2, 15, 2, 2, 152, 162, 174);
        rectRaw(px, rx + 2, 23, 2, 2, 152, 162, 174);
      }
      // Glowing recessed optical power channel with grated ribs
      rectRaw(px, 6, 19, 44, 5, 228, 54, 38, 245);
      rectRaw(px, 9, 20, 38, 2, 255, 196, 134, 255);
      for (let gx = 10; gx < 46; gx += 4) {
        rectRaw(px, gx, 19, 1, 5, 36, 40, 48, 0);
      }
    })
  );

  // 3C. megaVentRaw (64x112): cryogenic cold-storage exhaust chiller stack with fan blades, frosted copper coils & cryo-mist
  const megaVentRaw = addRawOutline(
    bakeRawSprite(64, 112, (px) => {
      // Frosted bolted base plinth (y=98..110)
      rectRaw(px, 4, 98, 56, 12, 34, 40, 50);
      rectRaw(px, 5, 98, 54, 2, 98, 110, 124);
      rectRaw(px, 6, 108, 52, 2, 18, 22, 28);
      // Main tall armored chiller stack chassis (x=8..55, y=6..98)
      rectRaw(px, 8, 6, 48, 92, 48, 56, 68);
      rectRaw(px, 8, 6, 4, 92, 86, 98, 114);
      rectRaw(px, 52, 6, 4, 92, 24, 29, 36);
      rectRaw(px, 8, 6, 48, 4, 108, 122, 138);
      // Exterior vertical cooling fins on left flank (x=5..8, y=18..90)
      for (let fy = 18; fy <= 88; fy += 4) {
        rectRaw(px, 5, fy, 4, 2, 68, 78, 92);
        rectRaw(px, 5, fy, 2, 1, 124, 138, 152);
      }
      // Exterior frosted copper refrigerant loop coil on right flank (x=54..58, y=24..86)
      for (let y = 24; y <= 86; y++) {
        const frost = hash2d(57, y, 251) > 0.62;
        px(56, y, frost ? 168 : 138, frost ? 204 : 88, frost ? 220 : 54);
        px(57, y, frost ? 196 : 164, frost ? 228 : 108, frost ? 242 : 68);
      }
      for (const cy of [28, 52, 78]) {
        rectRaw(px, 53, cy, 6, 3, 66, 74, 86);
      }
      // Top telemetry bezel + backlit cyan LED strip & amber thermal dot
      rectRaw(px, 16, 12, 32, 6, 20, 25, 31);
      rectRaw(px, 19, 14, 18, 2, 56, 212, 238, 240);
      rectRaw(px, 41, 14, 3, 2, 244, 156, 44, 225);

      // Upper circular recessed intake fan drum (center (32, 38), r=14)
      discRaw(px, 32, 38, 15, 15, 28, 34, 42);
      discRaw(px, 32, 38, 13, 13, 12, 16, 22);
      // Faint icy-blue cryo backlight inside rotor cavity
      discRaw(px, 32, 38, 10, 10, 26, 62, 82, 85);
      // Angled fan blades
      for (let k = 0; k < 5; k++) {
        const ang = (k / 5) * Math.PI * 2 + 0.35;
        const bx = 32 + Math.cos(ang) * 11;
        const by = 38 + Math.sin(ang) * 11;
        segRaw(px, 32, 38, bx, by, 2.2, 1.3, (tx, ty) => {
          px(tx, ty, 78, 92, 108);
        });
      }
      discRaw(px, 32, 38, 3.6, 3.6, 84, 96, 110);
      discRaw(px, 32, 38, 2.0, 2.0, 128, 140, 154);
      // Wire safety grille over fan
      for (let gx = 20; gx <= 44; gx += 6) {
        rectRaw(px, gx, 26, 1, 24, 52, 60, 72);
      }
      rectRaw(px, 19, 38, 26, 1, 52, 60, 72);

      // Lower deep louvered cryogenic exhaust bay (x=13..50, y=58..94)
      rectRaw(px, 13, 58, 38, 36, 12, 16, 22);
      for (let ly = 61; ly <= 89; ly += 5) {
        rectRaw(px, 15, ly, 34, 2, 74, 88, 104);
        rectRaw(px, 15, ly + 2, 34, 1, 28, 36, 48);
        // Frost rime buildup on louver lips
        for (let fx = 15; fx < 49; fx++) {
          if (hash2d(fx, ly, 263) > 0.56) {
            px(fx, ly, 168, 208, 228, 255, 85);
          }
        }
      }
      // Rime frost crust & cold vapor drift along bottom spill
      rectRaw(px, 13, 91, 38, 4, 154, 198, 220, 115);
      for (let fx = 14; fx < 50; fx += 2) {
        if (hash2d(fx, 95, 269) > 0.45) {
          px(fx, 96 + (fx % 3), 132, 182, 206, 255, 95);
        }
      }
    })
  );

  // 3D. cardMonumentRaw (64x96): towering oxidized steel & bronze Vessel Relic Stele (per-pixel depth-tested)
  const cardMonumentRaw = addRawOutline(
    bakeRawSprite(64, 96, (px) => {
      // Stepped basalt & tarnished-bronze altar plinth (y=80..94)
      rectRaw(px, 4, 87, 56, 8, 30, 34, 42);
      rectRaw(px, 5, 87, 54, 1, 92, 100, 114);
      rectRaw(px, 8, 80, 48, 7, 46, 52, 62);
      rectRaw(px, 9, 80, 46, 1, 116, 126, 140);
      // Optical power cables feeding into plinth conduits
      rectRaw(px, 13, 83, 6, 3, 44, 196, 232, 195);
      rectRaw(px, 45, 83, 6, 3, 44, 196, 232, 195);

      // Stepped crown apex crest (y=3..9)
      rectRaw(px, 15, 6, 34, 4, 54, 60, 70);
      rectRaw(px, 21, 3, 22, 3, 72, 78, 90);
      rectRaw(px, 22, 3, 20, 1, 132, 140, 154);

      // Outer oxidized steel monolith slab (x=10..53, y=9..80)
      rectRaw(px, 10, 9, 44, 71, 56, 62, 72);
      rectRaw(px, 10, 9, 44, 2, 104, 112, 126);
      rectRaw(px, 10, 9, 2, 71, 94, 102, 114);
      rectRaw(px, 51, 9, 3, 71, 30, 34, 42);
      // Rust oxidation streaks & panel seams
      for (let y = 12; y < 78; y++) {
        for (let x = 12; x < 52; x++) {
          if (hash2d(x, y, 281) > 0.87) px(x, y, 98, 56, 40);
        }
      }
      // Tarnished-bronze corner clamps & rivets
      for (const cy of [10, 72]) {
        rectRaw(px, 10, cy, 8, 6, 128, 92, 52);
        rectRaw(px, 46, cy, 8, 6, 98, 68, 38);
        rectRaw(px, 12, cy + 2, 2, 2, 192, 152, 88);
        rectRaw(px, 50, cy + 2, 2, 2, 168, 126, 68);
      }

      // Deep dark-glass recessed Card-Vessel bay (x=16..47, y=15..68)
      rectRaw(px, 16, 15, 32, 53, 12, 16, 22);
      rectRaw(px, 17, 16, 30, 1, 38, 46, 58);
      rectRaw(px, 17, 16, 1, 51, 34, 42, 52);
      // Vessel header & cross-beam divider
      rectRaw(px, 16, 42, 32, 4, 50, 56, 66);
      rectRaw(px, 16, 42, 32, 1, 96, 106, 120);
      rectRaw(px, 31, 16, 2, 26, 48, 54, 64);

      // Glowing Scale & Thread cyan-gold sigil inside upper card window
      rectRaw(px, 21, 23, 3, 10, 56, 218, 246, 245);
      rectRaw(px, 40, 23, 3, 10, 56, 218, 246, 245);
      rectRaw(px, 21, 31, 22, 3, 56, 218, 246, 245);
      rectRaw(px, 30, 20, 4, 4, 244, 206, 118, 250);
      // Lower illuminated inscription telemetry glyphs
      rectRaw(px, 20, 51, 24, 3, 46, 188, 224, 235);
      rectRaw(px, 23, 57, 18, 2, 36, 154, 192, 210);
      rectRaw(px, 26, 62, 12, 2, 244, 202, 112, 220);
    })
  );

  // 3E. obsBoothRaw (64x58): armored brutalist observation booth with glass mullions, glowing phosphor CRTs & roof beacon
  const obsBoothRaw = addRawOutline(
    bakeRawSprite(64, 58, (px) => {
      // Roof sensor antenna & floodlight mounts (y=2..9)
      rectRaw(px, 12, 3, 2, 6, 88, 98, 112);
      rectRaw(px, 48, 4, 5, 5, 42, 48, 56);
      rectRaw(px, 49, 5, 3, 2, 224, 48, 44, 215);
      // Heavy cantilevered ribbed steel roof canopy (x=2..61, y=8..14)
      rectRaw(px, 2, 8, 60, 6, 62, 68, 78);
      rectRaw(px, 3, 8, 58, 2, 118, 126, 138);
      rectRaw(px, 3, 13, 58, 2, 22, 26, 32);
      for (let gx = 8; gx < 56; gx += 8) {
        rectRaw(px, gx, 9, 2, 4, 42, 48, 56);
      }
      // Concrete foundation curb + hazard bumper (y=50..56)
      rectRaw(px, 2, 50, 60, 7, 30, 34, 40);
      hazardRaw(px, 5, 52, 54, 3);
      // Main concrete & steel bunker shell (x=5..58, y=14..50)
      rectRaw(px, 5, 14, 54, 36, 48, 54, 62);
      rectRaw(px, 5, 14, 2, 36, 78, 86, 98);
      rectRaw(px, 56, 14, 3, 36, 26, 30, 38);
      // Recessed armored observation bay window (x=9..54, y=18..36)
      rectRaw(px, 9, 18, 46, 18, 10, 14, 20);
      rectRaw(px, 9, 17, 46, 1, 86, 94, 108);
      // Dual glowing emerald phosphor CRT workstations & trace inside bay
      rectRaw(px, 13, 27, 10, 7, 22, 48, 44);
      rectRaw(px, 14, 28, 8, 5, 42, 198, 146, 225);
      rectRaw(px, 15, 29, 6, 1, 142, 250, 204, 255);
      rectRaw(px, 30, 28, 9, 6, 22, 48, 44);
      rectRaw(px, 31, 29, 7, 4, 34, 168, 126, 210);
      rectRaw(px, 43, 30, 7, 4, 26, 34, 42);
      px(45, 31, 228, 146, 44, 255, 215);
      // Diagonal specular glass reflection glints + triple vertical steel mullions
      for (let i = 0; i < 6; i++) {
        px(12 + i, 24 - i, 44, 60, 76);
        px(28 + i, 24 - i, 44, 60, 76);
        px(46 + i, 24 - i, 44, 60, 76);
      }
      rectRaw(px, 24, 18, 3, 18, 54, 60, 70);
      rectRaw(px, 40, 18, 3, 18, 54, 60, 70);
      // Crimson REC tally LED at upper right window corner
      rectRaw(px, 53, 15, 3, 2, 236, 44, 48, 255);
      // Lower louvered HVAC intake & riveted service hatch
      rectRaw(px, 10, 40, 18, 8, 26, 31, 38);
      for (let ly = 41; ly <= 46; ly += 2) {
        rectRaw(px, 11, ly, 16, 1, 56, 64, 74);
      }
      rectRaw(px, 34, 39, 19, 10, 38, 43, 51);
      rectRaw(px, 35, 40, 17, 1, 78, 86, 98);
      rectRaw(px, 37, 43, 3, 2, 118, 128, 142);
    })
  );

  // 3F. mysteryBoxRaw (48x36): heavy quarantine mystery chest with bronze straps, glowing cyan lid seam & amber '?' glyph
  const mysteryBoxRaw = addRawOutline(
    bakeRawSprite(48, 36, (px) => {
      // Base shadow plinth (y=30..34)
      rectRaw(px, 2, 30, 44, 5, 22, 26, 32);
      rectRaw(px, 3, 29, 42, 2, 74, 82, 94);
      // Main industrial gunmetal olive chest body (x=4..43, y=13..30)
      rectRaw(px, 4, 13, 40, 17, 42, 50, 44);
      rectRaw(px, 5, 14, 38, 15, 58, 68, 58);
      rectRaw(px, 41, 14, 3, 15, 28, 34, 32);
      // Heavy bronze corner brackets & vertical brace straps
      for (const bx of [5, 39]) {
        rectRaw(px, bx, 8, 4, 22, 134, 96, 48);
        rectRaw(px, bx + 1, 9, 2, 20, 178, 136, 72);
        rectRaw(px, bx + 1, 10, 1, 2, 232, 196, 124);
        rectRaw(px, bx + 1, 26, 1, 2, 232, 196, 124);
      }
      // Upper beveled chest lid (x=3..44, y=6..12)
      rectRaw(px, 3, 7, 42, 6, 48, 56, 52);
      rectRaw(px, 4, 6, 40, 2, 102, 114, 108);
      // Glowing electric-cyan lid seal seam (y=12..13, x=6..41)
      rectRaw(px, 6, 12, 36, 2, 42, 196, 244, 230);
      rectRaw(px, 10, 12, 28, 1, 176, 244, 255, 255);
      // Twin reinforced steel clasp latches
      for (const lx of [13, 32]) {
        rectRaw(px, lx, 10, 3, 7, 32, 38, 46);
        rectRaw(px, lx + 1, 11, 1, 5, 144, 156, 168);
      }
      // Crisp glowing golden-amber '?' glyph on front panel (centered x=21..26, y=16..27)
      rectRaw(px, 21, 16, 6, 2, 250, 194, 62, 245);
      rectRaw(px, 25, 18, 2, 3, 250, 194, 62, 245);
      rectRaw(px, 23, 20, 3, 2, 255, 218, 102, 250);
      rectRaw(px, 22, 22, 2, 2, 250, 194, 62, 245);
      rectRaw(px, 22, 26, 2, 2, 255, 224, 116, 255);
    })
  );

  // 3G. NACHT POWER-UP DROPS (32x32 glowing floating icons)
  const dropMaxAmmoRaw = addRawOutline(
    bakeRawSprite(32, 32, (px) => {
      // Tactical emerald/gold ammo crate + upright brass rounds
      rectRaw(px, 5, 11, 22, 16, 20, 83, 45, 220);
      rectRaw(px, 6, 12, 20, 14, 34, 197, 94, 240);
      rectRaw(px, 8, 15, 16, 8, 16, 60, 34, 210);
      for (const bx of [10, 15, 20]) {
        rectRaw(px, bx, 6, 2, 5, 250, 204, 21, 250);
        rectRaw(px, bx, 4, 2, 2, 254, 240, 138, 255);
        rectRaw(px, bx, 16, 2, 6, 250, 204, 21, 250);
      }
      rectRaw(px, 6, 12, 20, 2, 134, 239, 172, 255);
      rectRaw(px, 6, 24, 20, 2, 134, 239, 172, 255);
    })
  );

  const dropInstaKillRaw = addRawOutline(
    bakeRawSprite(32, 32, (px) => {
      // Crimson/bone cyber skull
      rectRaw(px, 8, 5, 16, 13, 241, 245, 249, 235);
      rectRaw(px, 6, 8, 20, 8, 226, 232, 240, 235);
      rectRaw(px, 10, 18, 12, 8, 203, 213, 225, 230);
      rectRaw(px, 9, 10, 5, 4, 15, 23, 42, 240);
      rectRaw(px, 18, 10, 5, 4, 15, 23, 42, 240);
      rectRaw(px, 10, 11, 3, 2, 239, 68, 68, 255);
      rectRaw(px, 19, 11, 3, 2, 239, 68, 68, 255);
      rectRaw(px, 15, 15, 2, 3, 30, 41, 59, 230);
      for (const tx of [11, 15, 19]) {
        rectRaw(px, tx, 21, 2, 4, 254, 226, 226, 250);
      }
      rectRaw(px, 8, 4, 16, 1, 248, 113, 113, 250);
    })
  );

  const dropDoublePointsRaw = addRawOutline(
    bakeRawSprite(32, 32, (px) => {
      // Radiant golden 2X emblem
      rectRaw(px, 4, 6, 24, 20, 180, 83, 9, 235);
      rectRaw(px, 6, 8, 20, 16, 30, 22, 10, 210);
      rectRaw(px, 4, 6, 24, 2, 250, 204, 21, 255);
      rectRaw(px, 4, 24, 24, 2, 250, 204, 21, 255);
      rectRaw(px, 4, 8, 2, 16, 250, 204, 21, 255);
      rectRaw(px, 26, 8, 2, 16, 250, 204, 21, 255);
      // '2' glyph
      rectRaw(px, 8, 11, 6, 2, 254, 240, 138, 255);
      rectRaw(px, 12, 13, 2, 2, 254, 240, 138, 255);
      rectRaw(px, 8, 15, 6, 2, 254, 240, 138, 255);
      rectRaw(px, 8, 17, 2, 2, 254, 240, 138, 255);
      rectRaw(px, 8, 19, 6, 2, 254, 240, 138, 255);
      // 'X' glyph
      rectRaw(px, 17, 11, 2, 2, 254, 249, 195, 255);
      rectRaw(px, 22, 11, 2, 2, 254, 249, 195, 255);
      rectRaw(px, 19, 13, 3, 2, 254, 249, 195, 255);
      rectRaw(px, 19, 15, 3, 2, 254, 249, 195, 255);
      rectRaw(px, 19, 17, 3, 2, 254, 249, 195, 255);
      rectRaw(px, 17, 19, 2, 2, 254, 249, 195, 255);
      rectRaw(px, 22, 19, 2, 2, 254, 249, 195, 255);
    })
  );

  const dropNukeRaw = addRawOutline(
    bakeRawSprite(32, 32, (px) => {
      // Bright amber/white thermonuclear warhead core
      rectRaw(px, 11, 4, 10, 4, 255, 251, 235, 255);
      rectRaw(px, 9, 8, 14, 12, 245, 158, 11, 250);
      rectRaw(px, 11, 10, 10, 8, 254, 240, 138, 255);
      rectRaw(px, 13, 12, 6, 4, 255, 255, 255, 255);
      rectRaw(px, 10, 20, 12, 4, 180, 83, 9, 235);
      rectRaw(px, 7, 23, 5, 5, 251, 191, 36, 245);
      rectRaw(px, 20, 23, 5, 5, 251, 191, 36, 245);
      rectRaw(px, 14, 24, 4, 5, 251, 191, 36, 245);
    })
  );

  const dropCarpenterRaw = addRawOutline(
    bakeRawSprite(32, 32, (px) => {
      // Cyan/gold crossed hammer & wrench emblem
      rectRaw(px, 6, 7, 12, 5, 250, 204, 21, 250);
      rectRaw(px, 11, 12, 3, 15, 217, 119, 6, 235);
      rectRaw(px, 15, 19, 12, 3, 56, 189, 248, 245);
      rectRaw(px, 21, 9, 4, 16, 56, 189, 248, 245);
      rectRaw(px, 19, 6, 8, 4, 186, 230, 253, 255);
      rectRaw(px, 21, 7, 4, 2, 12, 74, 110, 240);
      rectRaw(px, 8, 8, 8, 2, 254, 249, 195, 255);
    })
  );

  // 3H. NACHT CYBER-PERK KIOSKS (36x60), OVERCLOCK FORGE / PACK-A-PUNCH (52x56), BUNKER RADIO (32x26)
  const buildPerkKiosk = (
    topR: number,
    topG: number,
    topB: number,
    hiR: number,
    hiG: number,
    hiB: number,
    iconDraw: (px: (x: number, y: number, r: number, g: number, b: number, a?: number, em?: number) => void) => void
  ): MegaRawSprite =>
    addRawOutline(
      bakeRawSprite(36, 60, (px) => {
        // Dark steel chassis & base plinth
        rectRaw(px, 5, 4, 26, 53, 30, 38, 48, 0);
        rectRaw(px, 7, 6, 22, 49, 48, 58, 70, 0);
        rectRaw(px, 4, 54, 28, 4, 20, 26, 34, 0);
        // Illuminated marquee sign at top
        rectRaw(px, 7, 7, 22, 8, topR, topG, topB, 210);
        rectRaw(px, 9, 9, 18, 4, hiR, hiG, hiB, 245);
        // Glass emblem chamber
        rectRaw(px, 8, 18, 20, 20, 12, 18, 26, 40);
        rectRaw(px, 8, 17, 20, 1, hiR, hiG, hiB, 175);
        rectRaw(px, 8, 38, 20, 1, topR, topG, topB, 155);
        iconDraw(px);
        // Cybernetic dispenser bay & power conduits
        rectRaw(px, 10, 42, 16, 8, 14, 18, 24, 0);
        rectRaw(px, 12, 44, 12, 3, hiR, hiG, hiB, 215);
        rectRaw(px, 6, 18, 1, 32, topR, topG, topB, 190);
        rectRaw(px, 29, 18, 1, 32, topR, topG, topB, 190);
      })
    );

  const perkVitalRaw = buildPerkKiosk(220, 38, 38, 254, 154, 154, (px) => {
    rectRaw(px, 16, 21, 4, 14, 248, 113, 113, 250);
    rectRaw(px, 11, 26, 14, 4, 248, 113, 113, 250);
    rectRaw(px, 17, 22, 2, 12, 255, 240, 240, 255);
    rectRaw(px, 12, 27, 12, 2, 255, 240, 240, 255);
  });

  const perkReloadRaw = buildPerkKiosk(22, 163, 74, 134, 239, 172, (px) => {
    // Fast-forward >> chevrons
    for (const bx of [10, 18]) {
      rectRaw(px, bx, 22, 2, 12, 74, 222, 128, 250);
      rectRaw(px, bx + 2, 24, 2, 8, 134, 239, 172, 255);
      rectRaw(px, bx + 4, 26, 2, 4, 240, 253, 244, 255);
    }
  });

  const perkOverdriveRaw = buildPerkKiosk(217, 119, 6, 253, 224, 71, (px) => {
    // Electric lightning bolt core
    rectRaw(px, 18, 20, 5, 4, 254, 240, 138, 255);
    rectRaw(px, 14, 24, 7, 4, 251, 191, 36, 250);
    rectRaw(px, 13, 28, 10, 3, 255, 251, 235, 255);
    rectRaw(px, 16, 31, 6, 4, 251, 191, 36, 250);
    rectRaw(px, 14, 34, 4, 3, 245, 158, 11, 245);
  });

  const papMachineRaw = addRawOutline(
    bakeRawSprite(52, 56, (px) => {
      // Heavy industrial base + angled side buttresses
      rectRaw(px, 6, 24, 40, 29, 26, 24, 38, 0);
      rectRaw(px, 9, 26, 34, 25, 42, 38, 62, 0);
      rectRaw(px, 4, 49, 44, 5, 18, 16, 26, 0);
      // Twin violet Tesla coils rising left and right
      for (const cx of [10, 36]) {
        rectRaw(px, cx, 8, 6, 18, 76, 29, 149, 120);
        rectRaw(px, cx + 1, 10, 4, 14, 192, 132, 252, 230);
        rectRaw(px, cx - 1, 6, 8, 3, 245, 208, 254, 255);
        rectRaw(px, cx + 1, 13, 4, 2, 56, 189, 248, 245);
      }
      // Forge aperture & glowing weapon cradle
      rectRaw(px, 16, 20, 20, 16, 12, 10, 22, 60);
      rectRaw(px, 18, 22, 16, 12, 126, 34, 206, 200);
      rectRaw(px, 20, 25, 12, 6, 232, 121, 249, 255);
      rectRaw(px, 22, 27, 8, 2, 255, 255, 255, 255);
      // Front power conduit strip
      rectRaw(px, 14, 40, 24, 4, 56, 189, 248, 230);
      rectRaw(px, 16, 41, 20, 2, 240, 171, 252, 255);
    })
  );

  // Upgraded tactical operative sprite v2
  const coopOperativeRaw = addRawOutline(
    bakeRawSprite(44, 66, (px) => {
      // Combat boots & reinforced greaves
      rectRaw(px, 11, 58, 9, 5, 16, 20, 26, 0);
      rectRaw(px, 24, 58, 9, 5, 16, 20, 26, 0);
      rectRaw(px, 12, 44, 7, 14, 30, 38, 50, 0);
      rectRaw(px, 25, 44, 7, 14, 30, 38, 50, 0);
      rectRaw(px, 13, 49, 5, 4, 58, 70, 88, 0); // left kneepad
      rectRaw(px, 26, 49, 5, 4, 58, 70, 88, 0); // right kneepad
      // Tactical trench & armored plate carrier
      rectRaw(px, 10, 21, 24, 24, 34, 42, 56, 0);
      rectRaw(px, 12, 22, 20, 17, 54, 66, 84, 0);
      rectRaw(px, 15, 24, 14, 7, 78, 94, 118, 25); // chest plate
      rectRaw(px, 13, 33, 5, 5, 38, 46, 60, 0); // mag pouch L
      rectRaw(px, 20, 33, 5, 5, 38, 46, 60, 0); // mag pouch M
      rectRaw(px, 27, 33, 4, 5, 38, 46, 60, 0); // mag pouch R
      rectRaw(px, 19, 26, 6, 3, 210, 238, 255, 220); // IFF chest core
      // Shoulder pauldrons & sleeves
      rectRaw(px, 6, 21, 5, 15, 42, 52, 68, 0);
      rectRaw(px, 33, 21, 5, 15, 42, 52, 68, 0);
      rectRaw(px, 7, 22, 3, 5, 92, 110, 134, 40);
      rectRaw(px, 34, 22, 3, 5, 92, 110, 134, 40);
      // Carbine held at ready across torso
      rectRaw(px, 15, 31, 22, 4, 20, 24, 32, 0);
      rectRaw(px, 22, 30, 11, 2, 72, 86, 104, 0);
      rectRaw(px, 35, 32, 7, 2, 165, 218, 255, 190); // barrel / sight glow
      rectRaw(px, 24, 35, 3, 5, 28, 34, 44, 0); // rifle mag
      // Tactical helmet, ear comms & illuminated visor
      rectRaw(px, 14, 5, 16, 15, 36, 44, 58, 0);
      rectRaw(px, 16, 4, 12, 3, 68, 82, 104, 0);
      rectRaw(px, 12, 10, 2, 6, 56, 68, 86, 0); // comms L
      rectRaw(px, 30, 10, 2, 6, 56, 68, 86, 0); // comms R
      rectRaw(px, 15, 10, 14, 4, 225, 246, 255, 255); // visor
      rectRaw(px, 17, 11, 10, 2, 255, 255, 255, 255); // visor core
    })
  );

  const coopOperativeDownRaw = addRawOutline(
    bakeRawSprite(46, 32, (px) => {
      // Crouched / downed operative with last-stand sidearm & distress beacon
      rectRaw(px, 5, 18, 34, 10, 30, 36, 48, 0);
      rectRaw(px, 10, 13, 21, 11, 52, 64, 82, 0);
      rectRaw(px, 29, 15, 11, 3, 22, 26, 34, 0); // last-stand pistol
      rectRaw(px, 37, 15, 4, 2, 235, 245, 255, 180);
      rectRaw(px, 15, 6, 13, 10, 40, 48, 62, 0);
      rectRaw(px, 17, 9, 9, 3, 255, 96, 96, 255);
      rectRaw(px, 20, 1, 5, 5, 255, 64, 64, 255); // pulsing beacon
    })
  );

  const nachtRadioRaw = addRawOutline(
    bakeRawSprite(32, 26, (px) => {
      // Tactical olive-slate transceiver box + whip antenna
      rectRaw(px, 25, 1, 2, 12, 148, 163, 184, 40);
      rectRaw(px, 25, 1, 2, 2, 248, 113, 113, 245);
      rectRaw(px, 4, 10, 24, 14, 40, 52, 46, 0);
      rectRaw(px, 6, 12, 20, 10, 54, 68, 60, 0);
      // Speaker grille (left)
      for (const gy of [13, 16, 19]) {
        rectRaw(px, 8, gy, 7, 2, 15, 23, 20, 0);
      }
      // Glowing frequency dial & indicator LED (right)
      rectRaw(px, 17, 13, 7, 4, 16, 185, 129, 240);
      rectRaw(px, 19, 14, 2, 2, 240, 253, 244, 255);
      rectRaw(px, 18, 19, 3, 2, 56, 189, 248, 220);
      rectRaw(px, 22, 19, 2, 2, 239, 68, 68, 250);
    })
  );

  // Glowing holographic weapon silhouettes for Mystery Box & Pack-a-Punch
  const bakeWepIcon = (
    draw: (px: (x: number, y: number, r: number, g: number, b: number, a?: number, em?: number) => void) => void
  ): MegaRawSprite => addRawOutline(bakeRawSprite(48, 24, draw));

  const wepIconRaw: Record<MegaWeaponId, MegaRawSprite> = {
    PISTOL: bakeWepIcon((px) => {
      rectRaw(px, 13, 7, 22, 5, 226, 232, 240, 245);
      rectRaw(px, 15, 8, 16, 2, 248, 250, 252, 255);
      rectRaw(px, 14, 12, 7, 8, 100, 116, 139, 230);
      rectRaw(px, 21, 12, 5, 3, 148, 163, 184, 220);
    }),
    VOLT_STRIKER: bakeWepIcon((px) => {
      rectRaw(px, 6, 9, 8, 5, 34, 211, 238, 230); // stock
      rectRaw(px, 14, 8, 22, 5, 165, 243, 252, 245); // receiver
      rectRaw(px, 36, 9, 8, 3, 56, 189, 248, 250); // barrel
      rectRaw(px, 15, 13, 4, 7, 56, 189, 248, 235); // grip
      rectRaw(px, 24, 13, 4, 8, 34, 211, 238, 250); // stick mag
      rectRaw(px, 20, 6, 8, 2, 207, 250, 254, 255); // sight
    }),
    DEFRAGMENTER: bakeWepIcon((px) => {
      rectRaw(px, 4, 10, 10, 6, 249, 115, 22, 235); // heavy stock
      rectRaw(px, 14, 8, 20, 6, 253, 186, 116, 245); // shotgun receiver
      rectRaw(px, 34, 8, 11, 3, 254, 215, 170, 250); // top barrel
      rectRaw(px, 26, 12, 13, 3, 249, 115, 22, 240); // pump tube
      rectRaw(px, 15, 14, 5, 6, 234, 88, 12, 230); // grip
    }),
    RAIL_MAGNUM: bakeWepIcon((px) => {
      rectRaw(px, 11, 7, 30, 4, 253, 224, 71, 250); // long rail barrel
      rectRaw(px, 15, 11, 9, 5, 245, 158, 11, 245); // heavy cylinder
      rectRaw(px, 9, 13, 6, 8, 217, 119, 6, 235); // revolver grip
      rectRaw(px, 25, 11, 13, 2, 254, 249, 195, 255); // under-rail coil
    }),
    ARC_LANCE: bakeWepIcon((px) => {
      rectRaw(px, 7, 9, 18, 7, 56, 189, 248, 240); // chassis
      rectRaw(px, 25, 7, 18, 3, 125, 211, 252, 255); // upper prong
      rectRaw(px, 25, 13, 18, 3, 125, 211, 252, 255); // lower prong
      rectRaw(px, 28, 10, 11, 2, 255, 255, 255, 255); // arc gap
      rectRaw(px, 13, 16, 5, 6, 14, 165, 233, 230); // grip
    }),
    EDISON_GUN: bakeWepIcon((px) => {
      rectRaw(px, 8, 9, 24, 6, 34, 211, 238, 245); // raygun body
      rectRaw(px, 12, 6, 12, 3, 192, 132, 252, 250); // tesla rings
      rectRaw(px, 32, 10, 11, 4, 232, 121, 249, 255); // emitter nose
      rectRaw(px, 41, 8, 4, 8, 255, 255, 255, 255); // arc tip
      rectRaw(px, 11, 15, 5, 7, 14, 165, 233, 235); // grip
    }),
  };

  // 4. Labyrinth Minotaur Stalker (88x112, hulking beast hunch, inward-hooking gore horns, bovine skull, blood-furnace ribcage, cleaver & cloven hooves)
  const buildRawStalker = (mode: 'IDLE' | 'LENS' | 'CHASE', strideDir: -1 | 0 | 1): MegaRawSprite =>
    addRawOutline(
      bakeRawSprite(88, 112, (px) => {
        const isChase = mode === 'CHASE';
        const isLens = mode === 'LENS';
        const cx = 44 + strideDir * 2;
        const bodyDrop = (strideDir === 0 ? 0 : 2) + (isChase ? 3 : 0);
        const headDrop = bodyDrop + (isChase ? 5 : isLens ? 2 : 1);

        const paintTone = (
          x: number,
          y: number,
          shade: number,
          tone: 'HIDE' | 'FLESH' | 'IRON' | 'BONE' | 'BLOOD' | 'BRASS',
          em = 0
        ) => {
          const grit = ((hash2d(x, y, 977) - 0.5) * 10) | 0;
          if (tone === 'BONE') {
            const v = Math.max(42, Math.min(238, 182 + shade + grit));
            px(x, y, v + 5, v - 3, v - 20, 255, em);
            return;
          }
          if (tone === 'BLOOD') {
            const v = Math.max(28, Math.min(215, 118 + shade + grit));
            px(x, y, v + 22, Math.max(10, v * 0.20), Math.max(10, v * 0.22), 255, em);
            return;
          }
          if (tone === 'BRASS') {
            const v = Math.max(32, Math.min(220, 138 + shade + grit));
            px(x, y, v + 12, v * 0.78, v * 0.36, 255, em);
            return;
          }
          if (tone === 'FLESH') {
            const v = Math.max(24, Math.min(176, 72 + shade + grit));
            px(x, y, v * 1.18, v * 0.36, v * 0.40, 255, em);
            return;
          }
          if (tone === 'IRON') {
            const rust = hash2d(x, y, 911) > 0.78;
            const v = Math.max(18, Math.min(182, 56 + shade + grit));
            px(x, y, v + (rust ? 26 : 0), v + (rust ? 2 : 3), v + (rust ? -10 : 12), 255, em);
            return;
          }
          const v = Math.max(14, Math.min(134, 42 + shade + grit));
          px(x, y, isChase ? v * 1.08 : v * 0.94, v * 0.86, v * 0.88, 255, em);
        };

        // 1. Colossal Hunched Bull Trapezius Mass & Jagged Dorsal Spine Spikes towering above skull (y=12..44 + bodyDrop)
        const humpCy = 30 + bodyDrop;
        for (let y = 13 + bodyDrop; y <= 44 + bodyDrop; y++) {
          const dy = (y - humpCy) / 17;
          const hw = Math.round(Math.sqrt(Math.max(0, 1 - dy * dy)) * 22);
          for (let x = cx - hw; x <= cx + hw; x++) {
            const nx = (x - cx) / Math.max(1, hw);
            const shade = nx < -0.25 ? 20 : nx > 0.45 ? -18 : y < 22 + bodyDrop ? 10 : 0;
            paintTone(x, y, shade, Math.abs(nx) < 0.25 && (y % 4 === 1) ? 'FLESH' : 'HIDE');
          }
        }
        // Wicked iron-bone spine spikes jutting along upper hump ridge
        for (const [sxOff, hLen] of [
          [-9, 7],
          [-3, 10],
          [3, 10],
          [9, 7],
        ]) {
          segRaw(px, cx + sxOff, 18 + bodyDrop, cx + sxOff * 1.15, 18 + bodyDrop - hLen, 2.4, 0.6, (tx, ty, ox) => {
            paintTone(tx, ty, ox < 0 ? 26 : -18, 'IRON');
          });
        }

        // 2. Massive Sweeping Inward-Hooking Gore Bull Horns (sweep wide, dip forward, hook sharply INWARD to spear tips!)
        const drawHorn = (side: -1 | 1) => {
          const baseX = cx + side * 9;
          const baseY = 23 + headDrop;
          const mid1X = cx + side * 24;
          const mid1Y = 23 + headDrop + (isChase ? 2 : 0);
          const mid2X = cx + side * 36;
          const mid2Y = 15 + headDrop + (isChase ? 3 : 0);
          const tipX = cx + side * 30;
          const tipY = (isChase ? 7 : 4) + headDrop;

          const drawArc = (x0: number, y0: number, x1: number, y1: number, r0: number, r1: number, uOff: number, uSpan: number) => {
            segRaw(px, x0, y0, x1, y1, r0, r1, (tx, ty, ox, oy, _rad, u) => {
              const gU = uOff + u * uSpan;
              const hi = oy < 0 || (side < 0 ? ox < 0 : ox > 0);
              const ridge = Math.floor(gU * 16) % 2 === 0 ? -14 : 8;
              const isBand = (gU > 0.08 && gU < 0.18) || (gU > 0.42 && gU < 0.47);
              if (isBand) {
                paintTone(tx, ty, hi ? 24 : -18, 'IRON');
              } else if (gU > 0.72 && (isChase || isLens || hash2d(tx, ty, 331) > 0.45)) {
                paintTone(tx, ty, hi ? 24 : -12, 'BLOOD', isChase ? 85 : 30);
              } else {
                paintTone(tx, ty, (hi ? 24 : -26) + ridge, 'BONE');
              }
            });
          };

          drawArc(baseX, baseY, mid1X, mid1Y, 4.9, 4.0, 0.0, 0.34);
          drawArc(mid1X, mid1Y, mid2X, mid2Y, 4.0, 2.7, 0.34, 0.34);
          drawArc(mid2X, mid2Y, tipX, tipY, 2.7, 0.9, 0.68, 0.32);
        };
        drawHorn(-1);
        drawHorn(1);

        // 3. Heavy Wide-Stance Digitigrade Hooved Bull Legs
        const leftKneeX = cx - (strideDir === 1 ? 18 : strideDir === -1 ? 12 : 15);
        const rightKneeX = cx + (strideDir === 1 ? 12 : strideDir === -1 ? 18 : 15);
        const leftHockX = cx - (strideDir === 1 ? 21 : strideDir === -1 ? 14 : 18);
        const rightHockX = cx + (strideDir === 1 ? 14 : strideDir === -1 ? 21 : 18);
        const leftFootX = cx - (strideDir === 1 ? 16 : strideDir === -1 ? 11 : 14);
        const rightFootX = cx + (strideDir === 1 ? 11 : strideDir === -1 ? 16 : 14);
        const leftFootY = strideDir === -1 ? 102 : 109;
        const rightFootY = strideDir === 1 ? 102 : 109;

        const drawBullLeg = (hipX: number, kneeX: number, hockX: number, footX: number, hipY: number, footY: number) => {
          const kneeY = Math.round(hipY + (footY - hipY) * 0.35);
          const hockY = Math.round(hipY + (footY - hipY) * 0.66);
          segRaw(px, hipX, hipY, kneeX, kneeY, 6.2, 4.8, (tx, ty, ox) => {
            paintTone(tx, ty, ox < 0 ? 18 : -16, Math.abs(ox) < 2 ? 'FLESH' : 'HIDE');
          });
          segRaw(px, kneeX, kneeY, hockX, hockY, 4.5, 3.4, (tx, ty, ox) => {
            paintTone(tx, ty, ox < 0 ? 16 : -16, 'HIDE');
          });
          segRaw(px, hockX, hockY, footX, footY - 4, 3.6, 2.9, (tx, ty, ox, _oy, _r, u) => {
            const band = Math.abs(u - 0.35) < 0.12 || Math.abs(u - 0.72) < 0.12;
            paintTone(tx, ty, ox < 0 ? 22 : -18, band ? 'IRON' : 'HIDE');
          });
          // Bolted spiked shin plate
          rectRaw(px, hockX - 3, hockY, 7, Math.max(4, footY - 6 - hockY), 46, 52, 62);
          rectRaw(px, hockX - 2, hockY + 1, 2, Math.max(3, footY - 8 - hockY), 98, 108, 120);
          // Heavy cloven iron-shod hoof
          rectRaw(px, footX - 5, footY - 5, 10, 5, 34, 38, 46);
          rectRaw(px, footX - 5, footY - 5, 10, 1, 112, 122, 134);
          rectRaw(px, footX - 5, footY - 2, 4, 3, 148, 138, 120);
          rectRaw(px, footX + 1, footY - 2, 4, 3, 118, 110, 94);
          rectRaw(px, footX, footY - 2, 1, 3, 12, 14, 18);
        };
        drawBullLeg(cx - 12, leftKneeX, leftHockX, leftFootX, 66 + bodyDrop, leftFootY);
        drawBullLeg(cx + 12, rightKneeX, rightHockX, rightFootX, 66 + bodyDrop, rightFootY);

        // 4. Broad Hulking Muscular Torso & Infernal Blood-Furnace Ribcage (y=29..69 + bodyDrop)
        for (let y = 29 + bodyDrop; y <= 69 + bodyDrop; y++) {
          const tTorso = (y - (29 + bodyDrop)) / 40;
          const halfW = Math.round(
            tTorso < 0.34 ? 17 + tTorso * 14 : 21 - (tTorso - 0.34) * 12
          );
          for (let x = cx - halfW; x <= cx + halfW; x++) {
            const nx = (x - cx) / Math.max(1, halfW);
            const absLine = Math.abs(nx) > 0.2 && y > 48 + bodyDrop && y % 5 === 0;
            const sinew = Math.abs(nx) < 0.62 && Math.abs(x - cx) % 4 === 1 && y > 34 + bodyDrop;
            const shade = nx < -0.35 ? 20 : nx > 0.45 ? -20 : absLine ? -22 : 0;
            paintTone(x, y, shade, sinew ? 'FLESH' : 'HIDE');
          }
        }

        // Exposed Blood-Coal Furnace Chest Cavern (deep smoldering arterial crimson & dark cinder cracks)
        for (let y = 39 + bodyDrop; y <= 58 + bodyDrop; y++) {
          const fy = (y - (48 + bodyDrop)) / 10;
          const fhw = Math.round(Math.sqrt(Math.max(0, 1 - fy * fy)) * 9);
          for (let x = cx - fhw; x <= cx + fhw; x++) {
            const dx = Math.abs(x - cx) / Math.max(1, fhw);
            const heat = 1 - Math.hypot(dx * 0.85, fy * 0.85);
            if (isChase) {
              if (heat > 0.62) px(x, y, 255, 118, 68, 255, 255);
              else if (heat > 0.30) px(x, y, 212, 26, 22, 255, 235);
              else px(x, y, 96, 14, 14, 255, 140);
            } else if (isLens) {
              if (heat > 0.56) px(x, y, 242, 92, 34, 255, 220);
              else px(x, y, 154, 24, 18, 255, 165);
            } else {
              if (heat > 0.50) px(x, y, 138, 22, 18, 255, 125);
              else px(x, y, 56, 12, 12, 255, 65);
            }
          }
        }
        // Angled Diagonal Broken Bone & Iron Cage Ribs framing chest cavern
        for (const ribIdx of [0, 1, 2, 3]) {
          const baseRY = 40 + ribIdx * 5 + bodyDrop;
          const span = ribIdx < 2 ? 12 : 10;
          for (let dx = -span; dx <= span; dx++) {
            const slopeY = Math.round(Math.abs(dx) * 0.28);
            if (Math.abs(dx) <= 2 && ribIdx === 1) continue;
            if (Math.abs(dx) <= 1 && ribIdx === 2) continue;
            paintTone(cx + dx, baseRY - slopeY, dx < 0 ? 22 : -14, 'BONE', isChase ? 38 : 0);
            paintTone(cx + dx, baseRY - slopeY + 1, -22, 'IRON');
          }
        }
        // Heavy Iron Chest Shackles & Spiked Pauldrons
        segRaw(px, cx - 17, 31 + bodyDrop, cx + 12, 63 + bodyDrop, 2.0, 1.6, (tx, ty, ox) => {
          paintTone(tx, ty, ox < 0 ? 26 : -16, 'IRON');
        });
        const drawPauldron = (px0: number, py0: number, dir: -1 | 1) => {
          for (let dy = -7; dy <= 7; dy++) {
            const pw = 9 - Math.floor(Math.abs(dy) * 0.55);
            for (let dx = -pw; dx <= pw; dx++) {
              const rim = dy <= -5 || (dir < 0 ? dx <= -pw + 1 : dx >= pw - 1);
              paintTone(px0 + dx, py0 + dy, rim ? 32 : dx > 2 ? -20 : 8, 'IRON');
            }
          }
          segRaw(px, px0 + dir * 2, py0 - 5, px0 + dir * 8, py0 - 12, 2.2, 0.5, (tx, ty, ox) => {
            paintTone(tx, ty, ox < 0 ? 28 : -18, 'IRON');
          });
          segRaw(px, px0 + dir * 7, py0 - 1, px0 + dir * 13, py0 - 4, 2.0, 0.5, (tx, ty, ox) => {
            paintTone(tx, ty, ox < 0 ? 24 : -18, 'IRON');
          });
          px(px0, py0 + 1, 152, 162, 174);
        };
        drawPauldron(cx - 19, 32 + bodyDrop, -1);
        drawPauldron(cx + 19, 32 + bodyDrop, 1);

        // Heavy Iron Belt Waistplate + Tattered Gore-Soaked Loin Shreds
        rectRaw(px, cx - 14, 65 + bodyDrop, 28, 5, 36, 42, 50);
        rectRaw(px, cx - 14, 65 + bodyDrop, 28, 1, 126, 136, 150);
        rectRaw(px, cx - 4, 64 + bodyDrop, 8, 7, 96, 106, 120);
        for (const strip of [-9, -3, 3, 9]) {
          const len = strip === -3 || strip === 3 ? 19 : 13;
          for (let sy = 0; sy < len; sy++) {
            const sway = Math.round((sy / len) * strideDir * 2);
            rectRaw(px, cx + strip + sway - 1, 70 + bodyDrop + sy, 3, 1, 28, 24, 28);
            if (sy > len - 5) px(cx + strip + sway, 70 + bodyDrop + sy, isChase ? 148 : 96, 20, 22);
          }
        }

        // 5. Brutal Asymmetric Arms: Left Slaughter Butcher Axe + Right Manacled Blood-Talon Claw & Swaying Chain
        const lSwing = strideDir * 3;
        const lShX = cx - 21;
        const lShY = 36 + bodyDrop;
        const lElbX = cx - 27 + (isChase ? -3 : 0);
        const lElbY = 51 + bodyDrop - (isChase ? 7 : 0);
        const lHandX = cx - 27 + (isChase ? -4 : lSwing);
        const lHandY = isChase ? 36 + bodyDrop : 68 + bodyDrop;
        segRaw(px, lShX, lShY, lElbX, lElbY, 4.8, 3.9, (tx, ty, ox) => paintTone(tx, ty, ox < 0 ? 18 : -16, 'HIDE'));
        segRaw(px, lElbX, lElbY, lHandX, lHandY, 3.9, 3.1, (tx, ty, ox, _oy, _r, u) =>
          paintTone(tx, ty, ox < 0 ? 20 : -16, u > 0.35 ? 'IRON' : 'HIDE')
        );

        // Enormous Jagged Butcher Cleaver / Executioner Axe
        if (isChase) {
          segRaw(px, lHandX, lHandY + 5, lHandX - 1, lHandY - 24, 1.5, 1.4, (tx, ty) => paintTone(tx, ty, 12, 'IRON'));
          for (let by = lHandY - 27; by <= lHandY - 4; by++) {
            const flare = by < lHandY - 21 ? 8 : by > lHandY - 8 ? 8 : 11;
            for (let bx = lHandX - flare - 1; bx <= lHandX - 1; bx++) {
              if (by === lHandY - 15 && bx <= lHandX - flare) continue;
              if (by === lHandY - 21 && bx <= lHandX - flare) continue;
              const isEdge = bx <= lHandX - flare + 1;
              if (isEdge) paintTone(bx, by, 30, 'BLOOD', 55);
              else paintTone(bx, by, bx === lHandX - 2 ? 26 : -2, 'IRON');
            }
          }
        } else {
          segRaw(px, lHandX, lHandY - 4, lHandX - 4, lHandY + 30, 1.5, 1.4, (tx, ty) => paintTone(tx, ty, 10, 'IRON'));
          for (let by = lHandY + 6; by <= lHandY + 31; by++) {
            const taper = by > lHandY + 26 ? (by - (lHandY + 26)) : 0;
            const bw = Math.max(4, 10 - taper);
            for (let bx = lHandX - bw; bx <= lHandX - 1; bx++) {
              if (by === lHandY + 18 && bx <= lHandX - bw + 1) continue;
              const isEdge = bx <= lHandX - bw + 1;
              if (isEdge) paintTone(bx, by, isLens ? 18 : 2, 'BLOOD');
              else paintTone(bx, by, bx === lHandX - 2 ? 24 : -4, 'IRON');
            }
          }
        }

        // Right Claw Arm + Broken Shackle Chain
        const rSwing = -strideDir * 3;
        const rShX = cx + 21;
        const rShY = 36 + bodyDrop;
        const rElbX = cx + 27 + (isChase ? 2 : 0);
        const rElbY = 51 + bodyDrop - (isChase ? 5 : 0);
        const rHandX = cx + 28 + (isChase ? 2 : rSwing);
        const rHandY = isChase ? 57 + bodyDrop : 69 + bodyDrop;
        segRaw(px, rShX, rShY, rElbX, rElbY, 4.7, 3.8, (tx, ty, ox) => paintTone(tx, ty, ox < 0 ? 18 : -16, 'HIDE'));
        segRaw(px, rElbX, rElbY, rHandX, rHandY, 3.8, 3.0, (tx, ty, ox, _oy, _r, u) =>
          paintTone(tx, ty, ox < 0 ? 20 : -16, u > 0.40 ? 'IRON' : 'HIDE')
        );
        rectRaw(px, rHandX - 3, rHandY - 3, 7, 5, 44, 50, 60);
        rectRaw(px, rHandX - 3, rHandY - 3, 7, 1, 134, 144, 158);
        const chainSway = strideDir * 4;
        for (let cy = 0; cy <= 24; cy++) {
          const cxL = Math.round(rHandX + 2 + (cy / 24) * chainSway);
          const pyC = rHandY + cy;
          const link = cy % 4 < 2;
          px(cxL, pyC, link ? 116 : 44, link ? 126 : 50, link ? 138 : 58);
          px(cxL + 1, pyC, 68, 76, 86);
        }
        for (const tOff of [-3, 0, 3]) {
          segRaw(px, rHandX + tOff, rHandY + 2, rHandX + tOff * 1.4, rHandY + 13, 1.4, 0.4, (tx, ty, _ox, _oy, _r, u) => {
            paintTone(tx, ty, u > 0.55 ? 24 : 6, u > 0.55 ? 'BLOOD' : 'BONE', isChase && u > 0.60 ? 60 : 0);
          });
        }

        // 6. True Bovine Skull-Helm: Heavy Scowling Armored Brow, Flared Snout, Brass Bull Ring & Burning Crimson Eyes
        const skTop = 18 + headDrop;
        const jawOpen = isChase ? 5 : isLens ? 2 : 0;
        for (let y = skTop; y <= skTop + 18; y++) {
          const relY = y - skTop;
          // Flared brow (y=4..7), pinched bridge (y=9..12), flared broad bull muzzle (y=13..18)
          const hw =
            relY < 4
              ? 6 + relY * 1.2
              : relY < 9
                ? 10.5 - (relY - 4) * 0.4
                : relY < 13
                  ? 8.5 - (relY - 9) * 0.4
                  : 7.0 + (relY - 13) * 0.35;
          for (let x = cx - Math.round(hw); x <= cx + Math.round(hw); x++) {
            const dx = x - cx;
            const nx = dx / Math.max(1, hw);
            const browDip = Math.floor(Math.abs(dx) * 0.25);
            const isBrowArmor = relY >= 2 && relY <= 5 - browDip + 2 && Math.abs(dx) <= 9;
            const isNostril = relY >= 14 && relY <= 16 && (Math.abs(dx - 3) <= 1 || Math.abs(dx + 3) <= 1);
            if (isNostril) {
              px(x, y, 12, 8, 10);
            } else if (isBrowArmor) {
              paintTone(x, y, relY === 2 ? 28 : Math.abs(dx) <= 1 ? 18 : -10, 'IRON');
            } else {
              paintTone(x, y, nx < -0.2 ? 22 : nx > 0.35 ? -20 : 4, 'BONE');
            }
          }
        }
        // Brow iron rivets & fierce down-angled brow ridge shadows
        px(cx - 5, skTop + 3, 168, 178, 190);
        px(cx + 5, skTop + 3, 168, 178, 190);

        // Sunken Obsidian Predator Eye Caverns & Burning Red Eyes (always unmistakable in dark aisles!)
        const eyeY = skTop + 7;
        for (const side of [-1, 1]) {
          const ex = cx + side * 4;
          rectRaw(px, ex - 2, eyeY - 1, 5, 4, 8, 6, 8);
          px(ex - side * 1, eyeY - 1, 34, 40, 48); // angry inward-sloping brow overhang
          if (isChase) {
            rectRaw(px, ex - 3, eyeY, 7, 2, 232, 20, 20, 255);
            rectRaw(px, ex - 1, eyeY, 3, 2, 255, 118, 96, 255);
            px(ex, eyeY, 255, 240, 230, 255, 255);
          } else if (isLens) {
            rectRaw(px, ex - 2, eyeY, 5, 2, 242, 64, 22, 255);
            px(ex, eyeY, 255, 186, 128, 255, 255);
          } else {
            rectRaw(px, ex - 1, eyeY, 3, 2, 204, 24, 20, 215);
            px(ex, eyeY, 255, 86, 72, 255, 245);
          }
        }

        // Open Snarling Maw / Deep Furnace Gullet & Jagged Lower Jaw
        const upperToothY = skTop + 18;
        const lowerJawY = upperToothY + jawOpen;
        if (jawOpen > 0) {
          for (let y = upperToothY; y < lowerJawY; y++) {
            for (let x = cx - 5; x <= cx + 5; x++) {
              if (Math.abs(x - cx) <= 2) {
                px(x, y, isChase ? 236 : 186, isChase ? 56 : 36, isChase ? 28 : 20, 255, isChase ? 235 : 175);
              } else {
                px(x, y, 20, 6, 8);
              }
            }
          }
        }
        for (const fx of [-5, -3, -1, 1, 3, 5]) {
          px(cx + fx, upperToothY, 238, 230, 210);
          if (jawOpen > 1) px(cx + fx, lowerJawY - 1, 226, 216, 194);
        }
        rectRaw(px, cx - 6, lowerJawY, 12, 4, 152, 142, 122);
        rectRaw(px, cx - 4, lowerJawY + 1, 8, 2, 40, 46, 56);

        // Bold Tarnished Brass Bull Nose Ring slung between nostrils (horizontal/oval silhouette, not a beard!)
        const nrY = skTop + 15;
        for (let dy = 0; dy <= 5; dy++) {
          for (let dx = -6; dx <= 6; dx++) {
            const d = Math.hypot(dx * 0.72, dy - 2.2);
            if (d >= 2.2 && d <= 3.6 && (dy >= 2 || Math.abs(dx) >= 3)) {
              paintTone(cx + dx, nrY + dy, dx < 0 || dy > 3 ? 28 : -16, 'BRASS');
            }
          }
        }
      }),
      7,
      9,
      12,
      false
    );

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

  // 5B. SUPRA FIREWALL CORE (88x112 monolith across 3 damage stages) + HARD-LIGHT SHIELD (104x124 x 3 frames) + SHOCKWAVE (64x48)
  const buildFirewallCore = (stage: 1 | 2 | 3): MegaRawSprite =>
    addRawOutline(
      bakeRawSprite(88, 112, (px) => {
        const cx = 44;
        const isS2 = stage >= 2;
        const isS3 = stage >= 3;

        const paintArmor = (x: number, y: number, bias = 0) => {
          const dir = x < cx ? 14 : -14;
          const micro = (hash2d(x, y, 719 + stage) - 0.5) * 12;
          const scorchNoise = hash2d(x >> 1, y >> 1, 739);
          let lum = (isS3 ? 72 : isS2 ? 102 : 128) + dir + micro + bias;
          if (isS2 && scorchNoise > 0.72) lum -= 22;
          if (isS3 && scorchNoise > 0.55) lum -= 24;
          const base = Math.max(18, Math.min(228, lum));
          const r = isS3 ? base * 0.94 + 8 : isS2 ? base * 0.94 : base * 0.90;
          const g = isS3 ? base * 0.88 : isS2 ? base * 0.95 : base * 0.97;
          const b = isS3 ? base * 0.86 : isS2 ? base * 0.98 : base * 1.07;
          px(x, y, r, g, b);
        };

        const paintMetalDark = (x: number, y: number, bias = 0) => {
          const micro = (hash2d(x, y, 751) - 0.5) * 9;
          const base = Math.max(14, Math.min(130, (isS3 ? 34 : 46) + micro + bias));
          px(x, y, base * 0.92, base * 0.96, base * 1.06);
        };

        const coreGlow = (tFrac: number): [number, number, number, number] => {
          const tf = Math.max(0, Math.min(1, tFrac));
          if (stage === 1) {
            if (tf > 0.84) return [242, 250, 255, 255];
            if (tf > 0.58) return [104, 232, 250, 240];
            if (tf > 0.28) return [16, 168, 236, 215];
            return [8, 74, 118, 165];
          }
          if (stage === 2) {
            if (tf > 0.84) return [255, 246, 178, 255];
            if (tf > 0.56) return [250, 176, 36, 245];
            if (tf > 0.26) return [230, 86, 18, 218];
            return [96, 32, 12, 175];
          }
          if (tf > 0.84) return [255, 250, 204, 255];
          if (tf > 0.60) return [254, 158, 152, 250];
          if (tf > 0.30) return [236, 52, 46, 232];
          return [102, 14, 16, 192];
        };

        // Flared anchored quarantine plinth pedestal (y = 94..109)
        for (let y = 94; y <= 109; y++) {
          const flare = y >= 100 ? Math.min(6, (y - 99) * 1) : 0;
          const x0 = 12 - flare;
          const x1 = 75 + flare;
          for (let x = x0; x <= x1; x++) {
            const topBevel = y === 94 || y === 100 ? 22 : 0;
            const botShadow = y >= 108 ? -24 : 0;
            const rim = x === x0 ? 16 : x === x1 ? -18 : 0;
            paintMetalDark(x, y, topBevel + botShadow + rim);
          }
        }
        hazardRaw(px, 11, 104, 66, 3);
        for (const hx of [10, 74]) {
          for (let y = 89; y <= 103; y++) {
            for (let x = hx; x < hx + 5; x++) {
              paintArmor(x, y, x === hx ? 16 : x === hx + 4 ? -16 : -6);
            }
          }
          px(hx + 2, 92, 200, 215, 228);
          px(hx + 2, 99, 200, 215, 228);
        }
        // Umbilical pedestal feed sockets
        for (const ux of [19, 63]) {
          rectRaw(px, ux, 95, 6, 7, 24, 30, 38);
          rectRaw(px, ux + 1, 96, 4, 5, 48, 56, 68);
          const [cr, cg, cb] = coreGlow(isS3 ? 0.8 : 0.45);
          px(ux + 2, 97, cr, cg, cb, 255, 195);
          px(ux + 3, 97, cr, cg, cb, 255, 195);
        }

        // Exterior stepped cryo-radiator heat-sink fins (x = 4..10 and 77..83)
        for (let y = 24; y <= 88; y++) {
          const isBlade = (y - 24) % 5 < 3;
          const s2GapL = isS2 && y >= 31 && y <= 41;
          const s2GapR = isS2 && y >= 59 && y <= 71;
          const s3GapL = isS3 && ((y >= 26 && y <= 51) || (y >= 67 && y <= 77));
          const s3GapR = isS3 && ((y >= 34 && y <= 65) || (y >= 78 && y <= 84));

          if (!s2GapL && !s3GapL) {
            const lx0 = isS3 && (y & 2) ? 6 : 4;
            for (let x = lx0; x <= 10; x++) {
              if (isBlade) {
                paintArmor(x, y, x === lx0 ? 12 : -14);
              } else {
                const [cr, cg, cb] = coreGlow(0.32);
                if (x >= 9) px(x, y, cr * 0.6, cg * 0.6, cb * 0.6, 255, 120);
                else px(x, y, 14, 18, 24);
              }
            }
          }
          if (!s2GapR && !s3GapR) {
            const rx1 = isS3 && (y & 2) ? 81 : 83;
            for (let x = 77; x <= rx1; x++) {
              if (isBlade) {
                paintArmor(x, y, x === rx1 ? -22 : -10);
              } else {
                const [cr, cg, cb] = coreGlow(0.32);
                if (x <= 78) px(x, y, cr * 0.6, cg * 0.6, cb * 0.6, 255, 120);
                else px(x, y, 14, 18, 24);
              }
            }
          }
        }

        // Sculpted flanking armored titanium buttress pylons (left x=10..25, right x=62..77)
        for (let y = 14; y <= 94; y++) {
          const shoulderT = y < 24 ? (24 - y) * 0.55 : 0;
          const lOut = Math.round(10 + shoulderT);
          const rOut = Math.round(77 - shoulderT);
          for (let x = lOut; x <= 25; x++) {
            const edge = x === lOut ? 22 : x === 25 ? -20 : 0;
            const seam = y % 16 === 0 || x === 18 ? -18 : y % 16 === 1 ? 10 : 0;
            paintArmor(x, y, edge + seam);
          }
          for (let x = 62; x <= rOut; x++) {
            const edge = x === 62 ? 14 : x === rOut ? -22 : 0;
            const seam = y % 16 === 0 || x === 69 ? -18 : y % 16 === 1 ? 10 : 0;
            paintArmor(x, y, edge + seam);
          }
          // Vertical diagnostic bus veins embedded in flank pylons
          if (y >= 24 && y <= 88 && y % 4 !== 0) {
            const [vr, vg, vb, vem] = coreGlow(isS3 ? 0.72 : 0.48);
            px(15, y, vr * 0.75, vg * 0.75, vb * 0.75, 255, vem * 0.7);
            px(72, y, vr * 0.75, vg * 0.75, vb * 0.75, 255, vem * 0.7);
          }
        }
        // Corner armor bolts on flank buttresses
        for (const by of [21, 37, 53, 69, 85]) {
          for (const bx of [13, 22, 65, 74]) {
            px(bx, by, 210, 220, 232);
            px(bx + 1, by + 1, 24, 30, 38);
          }
        }

        // Stepped armored crown cap (y = 10..21) & Port-443 telemetry crest (y = 6..15)
        for (let y = 11; y <= 21; y++) {
          const shrink = Math.max(0, 17 - y);
          const x0 = 15 + shrink;
          const x1 = 72 - shrink;
          for (let x = x0; x <= x1; x++) {
            const bev = y === 11 ? 26 : y === 21 ? -22 : 0;
            paintArmor(x, y, bev);
          }
        }
        for (let y = 6; y <= 15; y++) {
          for (let x = 33; x <= 54; x++) {
            paintMetalDark(x, y, y === 6 ? 20 : -8);
          }
        }
        // Crest status visor & pips
        rectRaw(px, 36, 9, 16, 4, 12, 18, 26);
        for (let i = 0; i < 4; i++) {
          const [pr, pg, pb, pem] = coreGlow(isS3 && i % 2 === 1 ? 0.95 : 0.65);
          rectRaw(px, 37 + i * 4, 10, 2, 2, pr, pg, pb, pem);
        }

        // Twin angled hard-light emitter horns rising from crown (left undamaged S1/S2, sheared S2, both shattered S3)
        if (!isS3) {
          segRaw(px, 24, 13, 17, 4, 2.6, 1.3, (tx, ty, ox) => {
            if (tx >= 1 && tx < 87 && ty >= 1 && ty < 111) paintArmor(tx, ty, ox < 0 ? 18 : -16);
          });
          const [hr, hg, hb, hem] = coreGlow(0.88);
          discRaw(px, 16, 4, 2.1, 2.1, hr, hg, hb, hem);
          px(16, 4, 248, 252, 255, 255, 255);
        } else {
          segRaw(px, 24, 13, 21, 9, 2.5, 1.6, (tx, ty) => {
            if (tx >= 1 && tx < 87 && ty >= 1 && ty < 111) paintMetalDark(tx, ty, -8);
          });
          px(21, 8, 255, 120, 64, 255, 230);
        }
        if (stage === 1) {
          segRaw(px, 63, 13, 70, 4, 2.6, 1.3, (tx, ty, ox) => {
            if (tx >= 1 && tx < 87 && ty >= 1 && ty < 111) paintArmor(tx, ty, ox < 0 ? 14 : -18);
          });
          const [hr, hg, hb, hem] = coreGlow(0.88);
          discRaw(px, 71, 4, 2.1, 2.1, hr, hg, hb, hem);
          px(71, 4, 248, 252, 255, 255, 255);
        } else {
          // Sheared right horn stump w/ hot spark
          segRaw(px, 63, 13, 66, 9, 2.5, 1.5, (tx, ty) => {
            paintMetalDark(tx, ty, -8);
          });
          px(66, 9, 255, 196, 86, 255, 245);
          px(67, 8, 255, 248, 190, 255, 255);
        }

        // Deep recessed optical reactor chamber (x = 26..61, y = 22..93)
        for (let y = 22; y <= 93; y++) {
          for (let x = 26; x <= 61; x++) {
            const isBevel = x <= 27 || x >= 60 || y <= 23 || y >= 92;
            if (isBevel) {
              px(x, y, 16, 22, 30);
              continue;
            }
            const dx = Math.abs(x - cx);
            const scanRipple = Math.sin(y * 0.55 + stage * 1.3) * 0.08;
            const colWidth = isS3 ? 15.5 : isS2 ? 13.5 : 12.0;
            const edgeFade = Math.max(0, 1 - dx / colWidth);
            if (edgeFade > 0.02) {
              const tFrac = Math.min(1, edgeFade * 1.12 + scanRipple * edgeFade);
              const [cr, cg, cb, cem] = coreGlow(tFrac);
              px(x, y, cr, cg, cb, 255, cem);
            } else {
              // Dark optical cavity behind plasma bus
              if (stage === 1) px(x, y, 5, 18, 32);
              else if (stage === 2) px(x, y, 28, 12, 8);
              else px(x, y, 36, 8, 10);
            }
          }
        }

        // Central scanning optical aperture "Eye" (cx = 44, cy = 54)
        const eyeY = 54;
        for (let dy = -11; dy <= 11; dy++) {
          for (let dx = -11; dx <= 11; dx++) {
            const octDist = Math.max(Math.abs(dx), Math.abs(dy), (Math.abs(dx) + Math.abs(dy)) * 0.7071);
            const tx = cx + dx;
            const ty = eyeY + dy;
            if (octDist <= 11.2 && octDist >= 7.6) {
              if (isS3 && dx > 3 && dy < -2) continue; // Fractured missing iris chunk
              paintMetalDark(tx, ty, dx < 0 || dy < 0 ? 22 : -14);
            } else if (octDist < 7.6 && octDist >= 4.4) {
              px(tx, ty, 6, 10, 16);
              if (dx === -4 && dy === -3) px(tx, ty, 200, 235, 250, 255, 180);
            } else if (octDist < 4.4) {
              const pf = Math.max(0, 1 - octDist / 4.4);
              const [er, eg, eb, eem] = coreGlow(0.35 + pf * 0.65);
              px(tx, ty, er, eg, eb, 255, Math.max(210, eem));
            }
          }
        }

        // Containment Louver Clamps across reactor chamber (y = 28, 40, 68, 81)
        const louverRows = [28, 40, 68, 81];
        for (let li = 0; li < louverRows.length; li++) {
          const ly = louverRows[li];
          const brokenS2 = isS2 && (li === 1 || li === 2);
          const brokenS3 = isS3;
          if (brokenS3) {
            // Only jagged severed louver stubs remain clinging to the walls
            rectRaw(px, 25, ly, 6 + (li & 1) * 3, 3, 52, 60, 72);
            rectRaw(px, 56 - ((li + 1) & 1) * 3, ly + 1, 7, 3, 44, 52, 64);
            continue;
          }
          if (brokenS2) {
            // Split louver leaving molten core gap exposed in the middle
            for (let y = ly; y <= ly + 3; y++) {
              for (let x = 25; x <= 37; x++) paintMetalDark(x, y, y === ly ? 18 : -10);
              for (let x = 51; x <= 62; x++) paintMetalDark(x, y + 1, y === ly ? 18 : -10);
            }
            const [lr, lg, lb] = coreGlow(0.75);
            px(35, ly + 1, lr, lg, lb, 255, 230);
            px(52, ly + 2, lr, lg, lb, 255, 230);
            continue;
          }
          for (let y = ly; y <= ly + 3; y++) {
            for (let x = 25; x <= 62; x++) {
              const arch = Math.abs(x - cx) < 10 && y === ly ? -1 : 0;
              paintMetalDark(x, y + arch, y === ly ? 22 : y === ly + 3 ? -14 : 4);
            }
          }
          const [lr, lg, lb, lem] = coreGlow(0.68);
          rectRaw(px, 28, ly + 1, 4, 1, lr, lg, lb, lem);
          rectRaw(px, 56, ly + 1, 4, 1, lr, lg, lb, lem);
          rectRaw(px, 41, ly, 6, 3, 94, 108, 124);
        }

        const drawBoltPoly = (
          pts: Array<[number, number]>,
          outerRgb: [number, number, number],
          coreRgb?: [number, number, number],
          emVal = 240
        ) => {
          for (let i = 0; i + 1 < pts.length; i++) {
            const [x0, y0] = pts[i];
            const [x1, y1] = pts[i + 1];
            const steps = Math.max(1, Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)));
            for (let s = 0; s <= steps; s++) {
              const u = s / steps;
              const ix = Math.round(x0 + (x1 - x0) * u);
              const iy = Math.round(y0 + (y1 - y0) * u);
              if (ix < 2 || ix > 85 || iy < 2 || iy > 109) continue;
              if (coreRgb) {
                px(ix - 1, iy, outerRgb[0], outerRgb[1], outerRgb[2], 255, emVal - 25);
                px(ix + 1, iy, outerRgb[0], outerRgb[1], outerRgb[2], 255, emVal - 25);
                px(ix, iy - 1, outerRgb[0], outerRgb[1], outerRgb[2], 255, emVal - 25);
                px(ix, iy + 1, outerRgb[0], outerRgb[1], outerRgb[2], 255, emVal - 25);
                px(ix, iy, coreRgb[0], coreRgb[1], coreRgb[2], 255, 255);
              } else {
                px(ix + 1, iy + 1, 20, 14, 12);
                px(ix, iy, outerRgb[0], outerRgb[1], outerRgb[2], 255, emVal);
              }
            }
          }
        };

        // Stage 2 Blast Craters & Jagged Armor Fractures
        if (stage === 2) {
          const craters = [
            { x0: 10, y0: 29, x1: 24, y1: 42 },
            { x0: 62, y0: 58, x1: 77, y1: 73 },
          ];
          for (const c of craters) {
            for (let y = c.y0; y <= c.y1; y++) {
              for (let x = c.x0; x <= c.x1; x++) {
                const n = hash2d(x, y, 761);
                const d = Math.hypot((x - (c.x0 + c.x1) * 0.5) * 0.85, y - (c.y0 + c.y1) * 0.5);
                if (d < 4.8 + n * 1.4) {
                  px(x, y, 12, 14, 18);
                  if (x % 3 === 0 && d < 3.6) px(x, y, 154, 86, 42);
                  if (d < 2.2 && n > 0.4) px(x, y, 248, 152, 34, 255, 220);
                } else if (d < 7.2) {
                  px(x, y, 28, 30, 34);
                }
              }
            }
          }
          // Jagged branching fracture cracks
          drawBoltPoly([[13, 21], [17, 25], [15, 28], [22, 31]], [250, 168, 46], undefined, 225);
          drawBoltPoly([[16, 45], [20, 49], [19, 53], [24, 57]], [245, 148, 36], undefined, 220);
          drawBoltPoly([[73, 24], [69, 28], [71, 32], [65, 36]], [250, 168, 46], undefined, 225);
          drawBoltPoly([[68, 47], [65, 52], [67, 56], [63, 60]], [245, 148, 36], undefined, 220);
          drawBoltPoly([[18, 76], [21, 81], [20, 86], [24, 90]], [250, 168, 46], undefined, 225);
        }

        if (isS3) {
          // Massive Stage 3 torn flank cavities revealing blackened structural skeleton & core magma bleed
          const breaches = [
            { cxB: 17, cyB: 39, rx: 8.5, ry: 15 },
            { cxB: 70, cyB: 53, rx: 8.5, ry: 18 },
            { cxB: 20, cyB: 74, rx: 6.5, ry: 8 },
          ];
          for (const br of breaches) {
            for (let y = Math.floor(br.cyB - br.ry - 2); y <= Math.ceil(br.cyB + br.ry + 2); y++) {
              for (let x = Math.floor(br.cxB - br.rx - 2); x <= Math.ceil(br.cxB + br.rx + 2); x++) {
                if (x < 9 || x > 78 || y < 16 || y > 94) continue;
                const d = Math.hypot((x - br.cxB) / br.rx, (y - br.cyB) / br.ry);
                const jag = (hash2d(x, y, 773) - 0.5) * 0.25;
                if (d + jag < 0.78) {
                  if (y % 5 === 0) px(x, y, 42, 46, 52);
                  else if (Math.abs(x - cx) < 28 && hash2d(x, y, 787) > 0.35) {
                    px(x, y, 226, 48, 36, 255, 225);
                  } else {
                    px(x, y, 10, 8, 12);
                  }
                } else if (d + jag < 1.05) {
                  px(x, y, 24, 24, 28);
                }
              }
            }
          }
          // Glowing jagged pedestal fissures
          drawBoltPoly([[27, 94], [30, 99], [29, 103], [33, 108]], [255, 92, 48], undefined, 238);
          drawBoltPoly([[57, 95], [54, 100], [56, 104], [52, 108]], [255, 92, 48], undefined, 238);
          // Violent multi-kink breach lightning tendrils across the chassis
          drawBoltPoly([[36, 24], [28, 19], [25, 23], [17, 16], [12, 22]], [242, 62, 56], [255, 248, 190], 245);
          drawBoltPoly([[52, 31], [59, 25], [63, 29], [71, 21], [75, 28]], [242, 62, 56], [255, 248, 190], 245);
          drawBoltPoly([[35, 58], [26, 62], [23, 59], [14, 66]], [242, 62, 56], [255, 248, 190], 245);
          drawBoltPoly([[53, 62], [62, 67], [65, 63], [74, 71]], [242, 62, 56], [255, 248, 190], 245);
          drawBoltPoly([[39, 84], [32, 89], [28, 86], [22, 92]], [242, 62, 56], [255, 248, 190], 245);
        }
      }),
      10,
      13,
      17,
      false
    );

  const buildFirewallShield = (frame: 0 | 1 | 2): MegaRawSprite =>
    bakeRawSprite(104, 124, (px) => {
      const cx = 51.5;
      const hexR = 8.4;
      const sqrt3 = 1.7320508;
      const inR = hexR * 0.8660254;
      const wStep = hexR * sqrt3;
      const hStep = 3 * hexR;
      const scanY = 26 + frame * 32;
      const yShift = frame * 2.5;

      const domeHalfWidth = (y: number): number => {
        if (y < 6 || y > 118) return -1;
        if (y <= 28) return 22 + ((y - 6) / 22) * 24;
        if (y <= 110) return 46;
        return 46 - ((y - 110) / 8) * 6;
      };

      const hexEdgeDistance = (pxCoord: number, pyCoord: number): { edgeDist: number; vertexDist: number } => {
        const yOff = pyCoord + yShift;
        const cA_x = Math.round(pxCoord / wStep) * wStep;
        const cA_y = Math.round(yOff / hStep) * hStep;
        const cB_x = Math.round((pxCoord - wStep * 0.5) / wStep) * wStep + wStep * 0.5;
        const cB_y = Math.round((yOff - hStep * 0.5) / hStep) * hStep + hStep * 0.5;

        const dA2 = (pxCoord - cA_x) ** 2 + (yOff - cA_y) ** 2;
        const dB2 = (pxCoord - cB_x) ** 2 + (yOff - cB_y) ** 2;
        const dx = dA2 <= dB2 ? pxCoord - cA_x : pxCoord - cB_x;
        const dy = dA2 <= dB2 ? yOff - cA_y : yOff - cB_y;

        const adx = Math.abs(dx);
        const ady = Math.abs(dy);
        const hexMetric = Math.max(adx, adx * 0.5 + ady * 0.8660254);
        const edgeDist = inR - hexMetric;
        // Pointy-top hex vertices sit at (0, +-hexR) and (+-inR, +-hexR*0.5)
        const vDist = Math.min(
          Math.hypot(adx, ady - hexR),
          Math.hypot(adx - inR, ady - hexR * 0.5)
        );
        return { edgeDist, vertexDist: vDist };
      };

      for (let y = 6; y <= 118; y++) {
        const hw = domeHalfWidth(y);
        if (hw <= 0) continue;
        const isDiagonal = y <= 28 || y >= 110;
        const xStart = Math.ceil(cx - hw);
        const xEnd = Math.floor(cx + hw);

        for (let x = xStart; x <= xEnd; x++) {
          const dx = Math.abs(x - cx);
          const sideEdge = isDiagonal ? (hw - dx) * 0.72 : hw - dx;
          const vertEdge = Math.min(y - 6, 118 - y);
          const edgeDist = Math.min(sideEdge, vertEdge);
          if (edgeDist < 0) continue;

          const { edgeDist: hexEdge, vertexDist } = hexEdgeDistance(x, y);
          const fresnel = Math.pow(Math.max(0, 1 - edgeDist / 17), 2.1);
          const scanDist = Math.abs(y - scanY);
          const scanMask = scanDist < 9 ? Math.pow(1 - scanDist / 9, 1.5) : 0;

          let r = 24 + fresnel * 62 + scanMask * 75;
          let g = 166 + fresnel * 58 + scanMask * 60;
          let b = 232 + fresnel * 23 + scanMask * 23;
          let a = 20 + fresnel * 92 + scanMask * 34;
          let em = 135 + fresnel * 68 + scanMask * 65;

          // Crisp 1px hexagonal honeycomb lattice
          if (hexEdge <= 0.92) {
            const hexInt = Math.max(0.25, 1 - hexEdge / 0.92);
            const hexA = 78 + fresnel * 82 + scanMask * 88;
            a = Math.max(a, hexInt * hexA);
            r = Math.max(r, 78 + fresnel * 85 + scanMask * 95);
            g = Math.max(g, 218 + scanMask * 34);
            b = 255;
            em = Math.max(em, 200 + fresnel * 40 + scanMask * 55);
          }

          // Energized hex vertices in the active scan wave
          if (vertexDist < 1.35 && scanMask > 0.25) {
            a = Math.max(a, 185 * scanMask);
            r = Math.max(r, 200);
            g = Math.max(g, 245);
            b = 255;
            em = 255;
          }

          // Horizontal hard-light projector belts (y = 22..23, 63..64, 109..110)
          if (y === 22 || y === 23 || y === 63 || y === 64 || y === 109 || y === 110) {
            const sideFlare = Math.max(0.35, 1 - Math.max(0, sideEdge) / 14);
            a = Math.max(a, 64 + sideFlare * 150);
            r = Math.max(r, 120 + sideFlare * 105);
            g = Math.max(g, 228 + sideFlare * 24);
            b = 255;
            em = Math.max(em, 215 + sideFlare * 40);
          }

          // Crisp 2px outer faceted hard-light rim
          if (edgeDist < 2.2) {
            const rimF = 1 - edgeDist / 2.2;
            r = 148 + rimF * 92;
            g = 236 + rimF * 18;
            b = 255;
            a = Math.max(a, 168 + rimF * 72);
            em = 255;
          }

          // Subtle animated perimeter electric arc flickers near shoulder/flank nodes
          const arcNoise = hash2d(x >> 1, (y >> 1) + frame * 17, 811);
          if (edgeDist >= 1.5 && edgeDist < 6.5 && arcNoise > 0.945) {
            r = 225;
            g = 252;
            b = 255;
            a = Math.max(a, 205);
            em = 255;
          }

          px(x, y, r, g, b, a, em);
        }
      }

      // Luminous side projector lock brackets protruding cleanly past rim at y=22, y=63, y=109
      for (const [by, bxHw] of [
        [22, domeHalfWidth(22)],
        [63, domeHalfWidth(63)],
        [109, domeHalfWidth(109)],
      ] as const) {
        const lx = Math.round(cx - bxHw);
        const rx = Math.round(cx + bxHw);
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            const bright = Math.abs(dy) <= 1 && Math.abs(dx) <= 1;
            const cr = bright ? 226 : 92;
            const cg = bright ? 252 : 224;
            const ca = bright ? 240 : 170;
            px(lx + dx, by + dy, cr, cg, 255, ca, 255);
            px(rx + dx, by + dy, cr, cg, 255, ca, 255);
          }
        }
      }
    });

  const buildFirewallWave = (): MegaRawSprite =>
    bakeRawSprite(64, 48, (px) => {
      for (let x = 2; x <= 61; x++) {
        const u = (x - 31.5) / 30;
        const env = Math.max(0, Math.min(1, 1 - Math.pow(Math.abs(u), 2.4)));
        if (env <= 0.02) continue;
        // Bowed forward horizontal energy crescent with swept-back wing tips
        const crestY = 26 - (1 - u * u) * 5.2;
        for (let y = 8; y <= 40; y++) {
          const dy = y - crestY;
          const ady = Math.abs(dy);
          const coreHalf = 1.65 * env + 0.35;
          const midHalf = 4.2 * env + 0.5;
          const outerHalf = 8.4 * env + 0.6;
          if (ady <= coreHalf) {
            px(x, y, 238, 252, 255, Math.round(245 * env), 255);
          } else if (ady <= midHalf) {
            const f = 1 - (ady - coreHalf) / (midHalf - coreHalf);
            px(x, y, 48 + f * 95, 185 + f * 52, 252, Math.round((165 + f * 65) * env), 240);
          } else if (ady <= outerHalf) {
            const f = 1 - (ady - midHalf) / (outerHalf - midHalf);
            const isShear = ady > outerHalf - 1.9 && hash2d(x, y, 829) > 0.32;
            if (isShear) {
              px(x, y, 248, 108, 108, Math.round((85 + f * 75) * env), 210);
            } else {
              px(x, y, 16, 152 + f * 48, 234, Math.round((36 + f * 96) * env), 175);
            }
          }
        }
      }
      // Detached electric plasma sparks above/below crescent
      for (let i = 0; i < 18; i++) {
        const sx = 6 + Math.floor(hash2d(i, 1, 839) * 52);
        const side = i % 2 === 0 ? -1 : 1;
        const sy = Math.round(23 + side * (7 + hash2d(i, 2, 839) * 8));
        const hotRed = i % 3 === 0;
        px(sx, sy, hotRed ? 252 : 165, hotRed ? 120 : 242, hotRed ? 96 : 255, 195, 240);
      }
    });

  const firewallStage1Raw = buildFirewallCore(1);
  const firewallStage2Raw = buildFirewallCore(2);
  const firewallStage3Raw = buildFirewallCore(3);
  const firewallShieldRaw: MegaRawSprite[] = [
    buildFirewallShield(0),
    buildFirewallShield(1),
    buildFirewallShield(2),
  ];
  const firewallWaveRaw = buildFirewallWave();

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

  // 7. Perspective-Projected Industrial Cage Work-Lamp & Gloved Right Fist (180x156 -> 540x468 @ 3x)
  // Camera-aligned wire cage (no stacked side struts), terminated pommel handle & solid Arc-Lance-matched glove
  const WL_W = 180;
  const WL_H = 156;
  const WL_VPX = -62;
  const WL_VPY = -4;
  const WL_FOCAL = 220;
  const projWL = (x: number, y: number, z: number): [number, number] => [
    WL_VPX + (x / z) * WL_FOCAL,
    WL_VPY - (y / z) * WL_FOCAL,
  ];
  const WL_LX = 0.56;
  const WL_LZ = 1.04;
  const workLampMeta = {
    bulb: projWL(WL_LX, -0.236, WL_LZ) as [number, number],
    led: projWL(WL_LX - 0.022, -0.348, WL_LZ - 0.062) as [number, number],
  };

  const buildLamp = (ledOn: boolean): HTMLCanvasElement => {
    const c = makeCanvas(WL_W, WL_H);
    const g = c.getContext('2d')!;
    g.imageSmoothingEnabled = false;
    const img = g.createImageData(WL_W, WL_H);
    const buf = img.data;

    const hexRgb = (hex: string): [number, number, number] => {
      const v = parseInt(hex.slice(1), 16);
      return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
    };
    let activeMask: Uint8Array | null = null;
    const setPx = (x: number, y: number, rgb: [number, number, number]) => {
      const ix = x | 0;
      const iy = y | 0;
      if (ix < 0 || ix >= WL_W || iy < 0 || iy >= WL_H) return;
      const idx = iy * WL_W + ix;
      const o = idx << 2;
      buf[o] = rgb[0];
      buf[o + 1] = rgb[1];
      buf[o + 2] = rgb[2];
      buf[o + 3] = 255;
      if (activeMask) activeMask[idx] = 1;
    };
    const outlineMask = (mask: Uint8Array, hex = '#0d1117') => {
      const prev = activeMask;
      activeMask = null;
      const rgb = hexRgb(hex);
      for (let y = 1; y < WL_H - 1; y++) {
        for (let x = 1; x < WL_W - 1; x++) {
          const idx = y * WL_W + x;
          if (mask[idx] !== 0) continue;
          if (mask[idx - 1] || mask[idx + 1] || mask[idx - WL_W] || mask[idx + WL_W]) {
            setPx(x, y, rgb);
          }
        }
      }
      activeMask = prev;
    };
    const drawLinePx = (x0: number, y0: number, x1: number, y1: number, hex: string) => {
      const rgb = hexRgb(hex);
      let ix0 = Math.round(x0);
      let iy0 = Math.round(y0);
      const ix1 = Math.round(x1);
      const iy1 = Math.round(y1);
      const dx = Math.abs(ix1 - ix0);
      const dy = Math.abs(iy1 - iy0);
      const sx = ix0 < ix1 ? 1 : -1;
      const sy = iy0 < iy1 ? 1 : -1;
      let err = dx - dy;
      for (let guard = 0; guard < 500; guard++) {
        setPx(ix0, iy0, rgb);
        if (ix0 === ix1 && iy0 === iy1) break;
        const e2 = err * 2;
        if (e2 > -dy) {
          err -= dy;
          ix0 += sx;
        }
        if (e2 < dx) {
          err += dx;
          iy0 += sy;
        }
      }
    };
    const fillPoly = (pts: [number, number][], hex: string, ditherHex?: string, outlineHex?: string) => {
      if (pts.length < 3) return;
      const rgb = hexRgb(hex);
      const dRgb = ditherHex ? hexRgb(ditherHex) : null;
      let minY = WL_H;
      let maxY = 0;
      for (const [, py] of pts) {
        if (py < minY) minY = py;
        if (py > maxY) maxY = py;
      }
      const yStart = Math.max(0, Math.floor(minY));
      const yEnd = Math.min(WL_H - 1, Math.ceil(maxY));
      const xs: number[] = [];
      for (let y = yStart; y <= yEnd; y++) {
        xs.length = 0;
        const sy = y + 0.5;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          const [x1, y1] = pts[i];
          const [x2, y2] = pts[j];
          if ((y1 <= sy && y2 > sy) || (y2 <= sy && y1 > sy)) {
            xs.push(x1 + ((sy - y1) * (x2 - x1)) / (y2 - y1));
          }
        }
        xs.sort((a, b) => a - b);
        for (let k = 0; k + 1 < xs.length; k += 2) {
          const xStart = Math.max(0, Math.ceil(xs[k] - 0.5));
          const xEnd = Math.min(WL_W - 1, Math.floor(xs[k + 1] - 0.5));
          for (let x = xStart; x <= xEnd; x++) {
            const useD = dRgb && ((x & 1) ^ (y & 1)) === 0;
            setPx(x, y, useD ? dRgb! : rgb);
          }
        }
      }
      if (outlineHex) {
        for (let i = 0; i < pts.length; i++) {
          const a = pts[i];
          const b = pts[(i + 1) % pts.length];
          drawLinePx(a[0], a[1], b[0], b[1], outlineHex);
        }
      }
    };

    const drawVertCyl = (
      cx: number,
      cz: number,
      yBot: number,
      yTop: number,
      rxBot: number,
      rxTop: number,
      ramp: string[],
      segs = 24,
      topCap?: { hex: string; dither?: string }
    ) => {
      const lx = -0.45;
      const lz = -0.65;
      const faces: { pts: [number, number][]; depth: number; lum: number }[] = [];
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * Math.PI * 2;
        const a1 = ((i + 1) / segs) * Math.PI * 2;
        const am = (a0 + a1) * 0.5;
        const nx = Math.cos(am);
        const nz = Math.sin(am);
        const rMid = (rxBot + rxTop) * 0.5;
        const mx = cx + nx * rMid;
        const mz = cz + nz * rMid;
        if (nx * -mx + nz * -mz < -0.06) continue;

        const p0 = projWL(cx + Math.cos(a0) * rxBot, yBot, cz + Math.sin(a0) * rxBot);
        const p1 = projWL(cx + Math.cos(a1) * rxBot, yBot, cz + Math.sin(a1) * rxBot);
        const p2 = projWL(cx + Math.cos(a1) * rxTop, yTop, cz + Math.sin(a1) * rxTop);
        const p3 = projWL(cx + Math.cos(a0) * rxTop, yTop, cz + Math.sin(a0) * rxTop);
        const lum = Math.max(0, Math.min(1, (nx * lx + nz * lz) * 0.52 + 0.52));
        faces.push({ pts: [p0, p1, p2, p3], depth: mx * mx + mz * mz, lum });
      }
      faces.sort((u, v) => v.depth - u.depth);
      const maxI = ramp.length - 1;
      for (const f of faces) {
        const scaled = f.lum * maxI;
        const i0 = Math.min(maxI, Math.floor(scaled));
        const i1 = Math.min(maxI, i0 + 1);
        const frac = scaled - i0;
        fillPoly(f.pts, ramp[i0], frac > 0.32 && frac < 0.72 ? ramp[i1] : undefined);
      }
      if (topCap) {
        const capPts: [number, number][] = [];
        for (let i = 0; i < segs; i++) {
          const a = (i / segs) * Math.PI * 2;
          capPts.push(projWL(cx + Math.cos(a) * rxTop, yTop, cz + Math.sin(a) * rxTop));
        }
        fillPoly(capPts, topCap.hex, topCap.dither);
      }
    };

    const drawArmTube = (
      a: { cx: number; cy: number; rx: number; ry: number; z: number },
      b: { cx: number; cy: number; rx: number; ry: number; z: number },
      ramp: string[],
      segs = 12
    ) => {
      const lx = -0.36;
      const ly = 0.86;
      const faces: { pts: [number, number][]; depth: number; lum: number }[] = [];
      for (let i = 0; i < segs; i++) {
        const t0 = (i / segs) * Math.PI * 2;
        const t1 = ((i + 1) / segs) * Math.PI * 2;
        const tm = (t0 + t1) * 0.5;
        const nx = Math.cos(tm);
        const ny = Math.sin(tm);
        const mx = (a.cx + b.cx) * 0.5 + nx * (a.rx + b.rx) * 0.5;
        const my = (a.cy + b.cy) * 0.5 + ny * (a.ry + b.ry) * 0.5;
        const mz = (a.z + b.z) * 0.5;
        if (nx * -mx + ny * -my < -0.06) continue;
        const p0 = projWL(a.cx + Math.cos(t0) * a.rx, a.cy + Math.sin(t0) * a.ry, a.z);
        const p1 = projWL(a.cx + Math.cos(t1) * a.rx, a.cy + Math.sin(t1) * a.ry, a.z);
        const p2 = projWL(b.cx + Math.cos(t1) * b.rx, b.cy + Math.sin(t1) * b.ry, b.z);
        const p3 = projWL(b.cx + Math.cos(t0) * b.rx, b.cy + Math.sin(t0) * b.ry, b.z);
        const lum = Math.max(0, Math.min(1, (nx * lx + ny * ly) * 0.52 + 0.52));
        faces.push({ pts: [p0, p1, p2, p3], depth: mx * mx + my * my + mz * mz, lum });
      }
      faces.sort((u, v) => v.depth - u.depth);
      const maxI = ramp.length - 1;
      for (const f of faces) {
        const scaled = f.lum * maxI;
        const i0 = Math.min(maxI, Math.floor(scaled));
        const i1 = Math.min(maxI, i0 + 1);
        const frac = scaled - i0;
        fillPoly(f.pts, ramp[i0], frac > 0.32 && frac < 0.72 ? ramp[i1] : undefined);
      }
    };

    const drawCageRingArc = (
      cx: number,
      cz: number,
      y: number,
      r: number,
      thickY: number,
      aStart: number,
      aEnd: number,
      steps: number,
      hex: string,
      hiHex?: string
    ) => {
      for (let i = 0; i < steps; i++) {
        const a0 = aStart + ((aEnd - aStart) * i) / steps;
        const a1 = aStart + ((aEnd - aStart) * (i + 1)) / steps;
        const p0 = projWL(cx + Math.cos(a0) * r, y - thickY, cz + Math.sin(a0) * r);
        const p1 = projWL(cx + Math.cos(a1) * r, y - thickY, cz + Math.sin(a1) * r);
        const p2 = projWL(cx + Math.cos(a1) * r, y + thickY, cz + Math.sin(a1) * r);
        const p3 = projWL(cx + Math.cos(a0) * r, y + thickY, cz + Math.sin(a0) * r);
        fillPoly([p0, p1, p2, p3], hex, hiHex);
      }
    };

    const drawCageStrut = (
      cx: number,
      cz: number,
      yBot: number,
      yTop: number,
      r: number,
      angle: number,
      halfArc: number,
      hex: string,
      hiHex?: string
    ) => {
      const a0 = angle - halfArc;
      const a1 = angle + halfArc;
      const p0 = projWL(cx + Math.cos(a0) * r, yBot, cz + Math.sin(a0) * r);
      const p1 = projWL(cx + Math.cos(a1) * r, yBot, cz + Math.sin(a1) * r);
      const p2 = projWL(cx + Math.cos(a1) * r, yTop, cz + Math.sin(a1) * r);
      const p3 = projWL(cx + Math.cos(a0) * r, yTop, cz + Math.sin(a0) * r);
      fillPoly([p0, p1, p2, p3], hex, hiHex);
    };

    const STEEL_RAMP = ['#141a22', '#202936', '#313e4f', '#46566a', '#64768c', '#8fa2b8'];
    const DARK_STEEL = ['#10151c', '#1a222d', '#283342', '#394759', '#526378'];
    const COPPER_RAMP = ['#471d0b', '#6d2f12', '#94431a', '#bc5f29', '#dc8243', '#f2b179'];
    const GLOVE_RAMP = ['#141418', '#1f1e24', '#2c2b33', '#3d3b46', '#514e5c'];
    const CUFF_RAMP = ['#24201a', '#3d3428', '#5c4b36', '#7d6444', '#a18258'];
    const BULB_RAMP = ['#5b82ab', '#7da8d4', '#a8cef0', '#d6ecff', '#f2f9ff'];

    const LX = WL_LX;
    const LZ = WL_LZ;
    // Exact azimuth from lantern center toward camera at origin so front/rear cage halves split cleanly
    const camAng = Math.atan2(-LZ, -LX);
    const CAGE_R = 0.062;

    // 1. MACHINED STEEL HANDLE & POMMEL END-CAP (leaves exposed steel neck below lip + pommel below spread fingers)
    const HANDLE_STEEL = ['#222c3a', '#324154', '#485c73', '#677e96', '#94a9bf'];
    drawVertCyl(LX, LZ, -0.604, -0.580, 0.034, 0.037, HANDLE_STEEL, 12);
    drawVertCyl(LX, LZ, -0.582, -0.376, 0.026, 0.028, HANDLE_STEEL, 12);
    // Crisp collar rings at battery neck & pommel junction
    drawVertCyl(LX, LZ, -0.391, -0.382, 0.029, 0.030, DARK_STEEL, 12);
    drawVertCyl(LX, LZ, -0.583, -0.576, 0.031, 0.031, DARK_STEEL, 12);

    // 2. REAR WIRE CAGE HALF (strictly behind the frosted bulb relative to camAng)
    drawCageRingArc(LX, LZ, -0.205, CAGE_R, 0.0045, camAng + Math.PI * 0.5, camAng + Math.PI * 1.5, 8, '#1b2430');
    drawCageRingArc(LX, LZ, -0.266, CAGE_R, 0.0045, camAng + Math.PI * 0.5, camAng + Math.PI * 1.5, 8, '#1b2430');

    // 3. BATTERY BASE HOUSING, COPPER HEATSINK COLLAR & BLINKING STATUS LED
    // Ambient-occlusion lip shadow band on the steel handle neck right beneath the overhanging battery housing
    drawVertCyl(LX, LZ, -0.397, -0.382, 0.029, 0.030, ['#0d1117', '#141a22', '#1c2430'], 12);
    drawVertCyl(LX, LZ, -0.384, -0.324, 0.066, 0.068, STEEL_RAMP, 24, { hex: '#46566a', dither: '#313e4f' });
    // Crisp #0d1117 bottom-lip outline arc matched strictly to the visible front hemisphere of the housing
    for (let li = 0; li < 16; li++) {
      const a0 = camAng - Math.PI * 0.48 + (li / 16) * Math.PI * 0.96;
      const a1 = camAng - Math.PI * 0.48 + ((li + 1) / 16) * Math.PI * 0.96;
      const p0 = projWL(LX + Math.cos(a0) * 0.066, -0.384, LZ + Math.sin(a0) * 0.066);
      const p1 = projWL(LX + Math.cos(a1) * 0.066, -0.384, LZ + Math.sin(a1) * 0.066);
      drawLinePx(p0[0], p0[1], p1[0], p1[1], '#0d1117');
      drawLinePx(p0[0], p0[1] + 1, p1[0], p1[1] + 1, '#0d1117');
    }
    drawVertCyl(LX, LZ, -0.326, -0.308, 0.070, 0.068, COPPER_RAMP, 24, { hex: '#bc5f29', dither: '#94431a' });
    const [lu, lv] = workLampMeta.led;
    const ixL = Math.round(lu);
    const iyL = Math.round(lv);
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) setPx(ixL + dx, iyL + dy, hexRgb('#0c1016'));
    }
    const ledCol = hexRgb(ledOn ? '#ef4444' : '#521518');
    const ledHi = hexRgb(ledOn ? '#fecaca' : '#7f1d1d');
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) setPx(ixL + dx, iyL + dy, ledCol);
    }
    setPx(ixL, iyL, ledHi);

    // 4. FROSTED INDUSTRIAL PHOSPHOR GLASS BULB & INNER ARC FILAMENT
    drawVertCyl(LX, LZ, -0.310, -0.162, 0.054, 0.054, BULB_RAMP, 24);
    const fx = Math.cos(camAng);
    const fz = Math.sin(camAng);
    const rx = -fz;
    const rz = fx;
    fillPoly(
      [
        projWL(LX + fx * 0.044 - rx * 0.020, -0.292, LZ + fz * 0.044 - rz * 0.020),
        projWL(LX + fx * 0.044 + rx * 0.020, -0.292, LZ + fz * 0.044 + rz * 0.020),
        projWL(LX + fx * 0.044 + rx * 0.020, -0.180, LZ + fz * 0.044 + rz * 0.020),
        projWL(LX + fx * 0.044 - rx * 0.020, -0.180, LZ + fz * 0.044 - rz * 0.020),
      ],
      '#e6f4ff',
      '#ffffff'
    );
    fillPoly(
      [
        projWL(LX + fx * 0.048 - rx * 0.010, -0.280, LZ + fz * 0.048 - rz * 0.010),
        projWL(LX + fx * 0.048 + rx * 0.010, -0.280, LZ + fz * 0.048 + rz * 0.010),
        projWL(LX + fx * 0.048 + rx * 0.010, -0.194, LZ + fz * 0.048 + rz * 0.010),
        projWL(LX + fx * 0.048 - rx * 0.010, -0.194, LZ + fz * 0.048 - rz * 0.010),
      ],
      '#ffffff'
    );

    // 5. FRONT WIRE GUARD CAGE (symmetrical around camAng — zero stacked black bar on the left!)
    drawCageRingArc(LX, LZ, -0.205, CAGE_R, 0.0052, camAng - Math.PI * 0.49, camAng + Math.PI * 0.49, 10, '#222c38', '#364556');
    drawCageRingArc(LX, LZ, -0.266, CAGE_R, 0.0052, camAng - Math.PI * 0.49, camAng + Math.PI * 0.49, 10, '#222c38', '#364556');
    // Left-edge, two front-framing, and right-edge guard struts hugging the glass cleanly
    drawCageStrut(LX, LZ, -0.314, -0.158, CAGE_R, camAng - 1.32, 0.065, '#1e2733', '#313e4f');
    drawCageStrut(LX, LZ, -0.314, -0.158, CAGE_R, camAng - 0.42, 0.070, '#222c38', '#394759');
    drawCageStrut(LX, LZ, -0.314, -0.158, CAGE_R, camAng + 0.42, 0.070, '#1e2733', '#313e4f');
    drawCageStrut(LX, LZ, -0.314, -0.158, CAGE_R, camAng + 1.32, 0.065, '#1a222d', '#2b3748');

    // 6. CAST-STEEL RIBBED TOP REFLECTOR CAP & 3D CARRY BAIL
    drawVertCyl(LX, LZ, -0.166, -0.154, 0.072, 0.070, DARK_STEEL, 24);
    for (let li = 0; li < 16; li++) {
      const a0 = camAng - Math.PI * 0.48 + (li / 16) * Math.PI * 0.96;
      const a1 = camAng - Math.PI * 0.48 + ((li + 1) / 16) * Math.PI * 0.96;
      const p0 = projWL(LX + Math.cos(a0) * 0.072, -0.166, LZ + Math.sin(a0) * 0.072);
      const p1 = projWL(LX + Math.cos(a1) * 0.072, -0.166, LZ + Math.sin(a1) * 0.072);
      drawLinePx(p0[0], p0[1], p1[0], p1[1], '#0d1117');
    }
    drawVertCyl(LX, LZ, -0.156, -0.122, 0.069, 0.062, STEEL_RAMP, 24, { hex: '#64768c', dither: '#4f6175' });
    drawVertCyl(LX, LZ, -0.122, -0.111, 0.044, 0.040, DARK_STEEL, 12, { hex: '#526378', dither: '#394759' });
    const bailPts: [number, number][] = [];
    for (let i = 0; i <= 8; i++) {
      const a = Math.PI - (i / 8) * Math.PI;
      bailPts.push(projWL(LX + Math.cos(a) * 0.039, -0.116 + Math.sin(a) * 0.042, LZ));
    }
    for (let i = 0; i < bailPts.length - 1; i++) {
      const [x0, y0] = bailPts[i];
      const [x1, y1] = bailPts[i + 1];
      drawLinePx(x0, y0, x1, y1, '#64768c');
      drawLinePx(x0, y0 + 1, x1, y1 + 1, '#313e4f');
      drawLinePx(x0, y0 - 1, x1, y1 - 1, '#8fa2b8');
    }

    // 7. BEEFY FOREARM, COMPACT CUFF, PINCHED WRIST, FLARED PALM & KNUCKLE-SCULPTED FIST
    const HAND_RAMP = ['#141218', '#221f28', '#332f3b', '#464150', '#5e586b'];

    const outlineMaskExcluding = (mask: Uint8Array, exclude: Uint8Array | null, hex = '#0d1117') => {
      const prev = activeMask;
      activeMask = null;
      const rgb = hexRgb(hex);
      for (let y = 1; y < WL_H - 1; y++) {
        for (let x = 1; x < WL_W - 1; x++) {
          const idx = y * WL_W + x;
          if (mask[idx] !== 0) continue;
          if (exclude && exclude[idx] !== 0) continue;
          if (mask[idx - 1] || mask[idx + 1] || mask[idx - WL_W] || mask[idx + WL_W]) {
            setPx(x, y, rgb);
          }
        }
      }
      activeMask = prev;
    };

    // Cylindrical finger arc with raised PIP & DIP knuckle bulges, specular knuckle pads & joint creases
    const drawWrappedFinger = (
      yStart: number,
      ySlope: number,
      rWrap: number,
      rRad: number,
      rY: number,
      aStart: number,
      aEnd: number
    ) => {
      const arcSteps = 12;
      const ringSegs = 8;
      const ldx = -0.38;
      const ldy = 0.74;
      const ldz = -0.56;
      const faces: { pts: [number, number][]; depth: number; lum: number }[] = [];

      const knuckleProfile = (t: number) => {
        const pip = Math.exp(-Math.pow((t - 0.36) / 0.13, 2));
        const dip = Math.exp(-Math.pow((t - 0.76) / 0.12, 2));
        return {
          radScale: 1 + pip * 0.28 + dip * 0.15,
          yScale: 1 + pip * 0.14 + dip * 0.08,
          pip,
          dip,
        };
      };

      const ptOnFinger = (t: number, phi: number): [number, number, number] => {
        const a = aStart + (aEnd - aStart) * t;
        const yc = yStart + ySlope * t;
        const kp = knuckleProfile(t);
        const radial = rWrap + Math.cos(phi) * (rRad * kp.radScale);
        return [LX + Math.cos(a) * radial, yc + Math.sin(phi) * (rY * kp.yScale), LZ + Math.sin(a) * radial];
      };

      for (let si = 0; si < arcSteps; si++) {
        const t0 = si / arcSteps;
        const t1 = (si + 1) / arcSteps;
        const tm = (t0 + t1) * 0.5;
        const am = aStart + (aEnd - aStart) * tm;
        const kp = knuckleProfile(tm);
        for (let ri = 0; ri < ringSegs; ri++) {
          const phi0 = -Math.PI * 0.62 + (ri / ringSegs) * Math.PI * 1.24;
          const phi1 = -Math.PI * 0.62 + ((ri + 1) / ringSegs) * Math.PI * 1.24;
          const phim = (phi0 + phi1) * 0.5;

          const nx = Math.cos(am) * Math.cos(phim);
          const ny = Math.sin(phim);
          const nz = Math.sin(am) * Math.cos(phim);
          const m = ptOnFinger(tm, phim);
          if (nx * -m[0] + ny * -m[1] + nz * -m[2] < -0.04) continue;

          const p0 = ptOnFinger(t0, phi0);
          const p1 = ptOnFinger(t1, phi0);
          const p2 = ptOnFinger(t1, phi1);
          const p3 = ptOnFinger(t0, phi1);
          const bumpLight = (kp.pip * 0.22 + kp.dip * 0.12) * Math.max(0, ny * 0.6 + 0.5);
          const lum = Math.max(0, Math.min(1, (nx * ldx + ny * ldy + nz * ldz) * 0.46 + 0.46 + bumpLight));
          faces.push({
            pts: [
              projWL(p0[0], p0[1], p0[2]),
              projWL(p1[0], p1[1], p1[2]),
              projWL(p2[0], p2[1], p2[2]),
              projWL(p3[0], p3[1], p3[2]),
            ],
            depth: m[0] * m[0] + m[1] * m[1] + m[2] * m[2],
            lum,
          });
        }
      }

      faces.sort((u, v) => v.depth - v.depth);
      const maxI = HAND_RAMP.length - 1;
      for (const f of faces) {
        const scaled = f.lum * maxI;
        const i0 = Math.min(maxI, Math.floor(scaled));
        const i1 = Math.min(maxI, i0 + 1);
        const frac = scaled - i0;
        fillPoly(f.pts, HAND_RAMP[i0], frac > 0.34 && frac < 0.70 ? HAND_RAMP[i1] : undefined);
      }

      // Rounded fingertip pad tucking into the palm crease
      const tipCenter = ptOnFinger(1, 0);
      const tipPts: [number, number][] = [];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        tipPts.push(projWL(tipCenter[0] + Math.cos(a) * rRad * 0.62, tipCenter[1] + Math.sin(a) * rY * 0.90, tipCenter[2]));
      }
      fillPoly(tipPts, HAND_RAMP[2], HAND_RAMP[1]);

      // Sculpted PIP knuckle highlight cap & crisp vertical joint crease right behind the knuckle
      const kHi0 = ptOnFinger(0.32, 0.35);
      const kHi1 = ptOnFinger(0.41, 0.30);
      const pHi0 = projWL(kHi0[0], kHi0[1], kHi0[2]);
      const pHi1 = projWL(kHi1[0], kHi1[1], kHi1[2]);
      drawLinePx(pHi0[0], pHi0[1], pHi1[0], pHi1[1], '#736c82');

      const cTop = ptOnFinger(0.48, 0.36);
      const cBot = ptOnFinger(0.48, -0.36);
      const pcTop = projWL(cTop[0], cTop[1], cTop[2]);
      const pcBot = projWL(cBot[0], cBot[1], cBot[2]);
      drawLinePx(pcTop[0], pcTop[1], pcBot[0], pcBot[1], '#1b1822');

      // Secondary DIP knuckle accent before the fingertip
      const dHi = ptOnFinger(0.76, 0.28);
      const pdHi = projWL(dHi[0], dHi[1], dHi[2]);
      setPx(Math.round(pdHi[0]), Math.round(pdHi[1]), hexRgb('#686175'));
    };

    // Smooth 3D curve tube with an optional mid-curve knuckle swell for the articulated thumb
    const drawCurveTube = (
      p0: [number, number, number],
      p1: [number, number, number],
      p2: [number, number, number],
      r0: number,
      r2: number,
      steps: number,
      ramp: string[],
      tipMaskOut?: Uint8Array,
      tipMaskStartT = 0.22,
      knuckleT = 0.50,
      baseMaskOut?: Uint8Array
    ) => {
      const samplePos = (t: number): [number, number, number] => {
        const u = 1 - t;
        return [
          u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0],
          u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1],
          u * u * p0[2] + 2 * u * t * p1[2] + t * t * p2[2],
        ];
      };
      const sampleTan = (t: number): [number, number, number] => {
        const tx = 2 * (1 - t) * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0]);
        const ty = 2 * (1 - t) * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]);
        const tz = 2 * (1 - t) * (p1[2] - p0[2]) + 2 * t * (p2[2] - p1[2]);
        const len = Math.hypot(tx, ty, tz) || 1;
        return [tx / len, ty / len, tz / len];
      };
      const ringSegs = 10;
      const faces: { pts: [number, number][]; depth: number; lum: number; isTip: boolean }[] = [];

      const frameAt = (t: number) => {
        const c = samplePos(t);
        const tan = sampleTan(t);
        let ux = 0, uy = 1, uz = 0;
        if (Math.abs(tan[1]) > 0.92) {
          ux = 0; uy = 0; uz = 1;
        }
        let bx = tan[1] * uz - tan[2] * uy;
        let by = tan[2] * ux - tan[0] * uz;
        let bz = tan[0] * uy - tan[1] * ux;
        const bLen = Math.hypot(bx, by, bz) || 1;
        bx /= bLen; by /= bLen; bz /= bLen;
        const nx = by * tan[2] - bz * tan[1];
        const ny = bz * tan[0] - bx * tan[2];
        const nz = bx * tan[1] - by * tan[0];
        const kSwell = Math.exp(-Math.pow((t - knuckleT) / 0.16, 2)) * 0.0036;
        const r = r0 + (r2 - r0) * t + kSwell;
        return { c, b: [bx, by, bz] as [number, number, number], n: [nx, ny, nz] as [number, number, number], r };
      };

      const rings = Array.from({ length: steps + 1 }, (_, i) => frameAt(i / steps));
      const ldx = -0.38;
      const ldy = 0.78;
      const ldz = -0.50;

      for (let si = 0; si < steps; si++) {
        const f0 = rings[si];
        const f1 = rings[si + 1];
        const tm = (si + 0.5) / steps;
        const kGlow = Math.exp(-Math.pow((tm - knuckleT) / 0.15, 2)) * 0.16;
        for (let ri = 0; ri < ringSegs; ri++) {
          const a0 = (ri / ringSegs) * Math.PI * 2;
          const a1 = ((ri + 1) / ringSegs) * Math.PI * 2;
          const am = (a0 + a1) * 0.5;
          const ca0 = Math.cos(a0), sa0 = Math.sin(a0);
          const ca1 = Math.cos(a1), sa1 = Math.sin(a1);
          const cam = Math.cos(am), sam = Math.sin(am);

          const nrmX = f0.b[0] * cam + f0.n[0] * sam;
          const nrmY = f0.b[1] * cam + f0.n[1] * sam;
          const nrmZ = f0.b[2] * cam + f0.n[2] * sam;
          const mx = (f0.c[0] + f1.c[0]) * 0.5 + nrmX * (f0.r + f1.r) * 0.5;
          const my = (f0.c[1] + f1.c[1]) * 0.5 + nrmY * (f0.r + f1.r) * 0.5;
          const mz = (f0.c[2] + f1.c[2]) * 0.5 + nrmZ * (f0.r + f1.r) * 0.5;
          if (nrmX * -mx + nrmY * -my + nrmZ * -mz < -0.05) continue;

          const mk = (f: typeof f0, ca: number, sa: number) =>
            projWL(
              f.c[0] + (f.b[0] * ca + f.n[0] * sa) * f.r,
              f.c[1] + (f.b[1] * ca + f.n[1] * sa) * f.r,
              f.c[2] + (f.b[2] * ca + f.n[2] * sa) * f.r
            );
          const lum = Math.max(0, Math.min(1, (nrmX * ldx + nrmY * ldy + nrmZ * ldz) * 0.48 + 0.46 + kGlow));
          faces.push({
            pts: [mk(f0, ca0, sa0), mk(f1, ca0, sa0), mk(f1, ca1, sa1), mk(f0, ca1, sa1)],
            depth: mx * mx + my * my + mz * mz,
            lum,
            isTip: tm >= tipMaskStartT,
          });
        }
      }

      faces.sort((u, v) => v.depth - u.depth);
      const maxI = ramp.length - 1;
      for (const f of faces) {
        activeMask = f.isTip ? (tipMaskOut ?? null) : (baseMaskOut ?? null);
        const scaled = f.lum * maxI;
        const i0 = Math.min(maxI, Math.floor(scaled));
        const i1 = Math.min(maxI, i0 + 1);
        const frac = scaled - i0;
        fillPoly(f.pts, ramp[i0], frac > 0.34 && frac < 0.70 ? ramp[i1] : undefined);
      }

      // Rounded thumb tip pad
      activeMask = tipMaskOut ?? null;
      const tipPts: [number, number][] = [];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        tipPts.push(projWL(p2[0] + Math.cos(a) * r2 * 0.85, p2[1] + Math.sin(a) * r2 * 0.88, p2[2] - r2 * 0.25));
      }
      fillPoly(tipPts, ramp[3], ramp[2]);

      // Defined thumb IP knuckle highlight + subtle dark bend crease
      const kPos = samplePos(knuckleT);
      const kA = projWL(kPos[0] - 0.005, kPos[1] + 0.009, kPos[2] - 0.014);
      const kB = projWL(kPos[0] + 0.006, kPos[1] + 0.005, kPos[2] - 0.014);
      drawLinePx(kA[0], kA[1], kB[0], kB[1], '#736c82');
      const crA = projWL(kPos[0] + 0.004, kPos[1] + 0.002, kPos[2] - 0.015);
      const crB = projWL(kPos[0] + 0.009, kPos[1] - 0.008, kPos[2] - 0.015);
      drawLinePx(crA[0], crA[1], crB[0], crB[1], '#100e14');
      activeMask = null;
    };

    // 7A. BEEFY MATTE-CHARCOAL FOREARM & COMPACT ARMORED BRONZE CUFF (clearly visible in lower-right)
    const forearmCuffMask = new Uint8Array(WL_W * WL_H);
    activeMask = forearmCuffMask;

    // Thick suit forearm sweeping boldly into frame from bottom-right
    drawArmTube(
      { cx: 0.585, cy: -0.402, rx: 0.098, ry: 0.088, z: 0.50 },
      { cx: 0.628, cy: -0.456, rx: 0.078, ry: 0.068, z: 0.75 },
      HAND_RAMP,
      16
    );
    // Compact bronze-olive armored cuff ring (z=0.75..0.84) with stepped overhang over the pinched wrist
    drawArmTube(
      { cx: 0.628, cy: -0.456, rx: 0.079, ry: 0.070, z: 0.748 },
      { cx: 0.638, cy: -0.478, rx: 0.065, ry: 0.058, z: 0.842 },
      CUFF_RAMP,
      14
    );
    // Dark seam between charcoal forearm and bronze cuff + two cuff rib lines
    for (const f of [0.04, 0.42, 0.76]) {
      const cz = 0.75 + f * 0.09;
      const cxC = 0.628 + f * 0.010;
      const cyC = -0.456 - f * 0.022;
      const a = projWL(cxC - 0.044, cyC + 0.024, cz - 0.018);
      const b = projWL(cxC + 0.040, cyC - 0.030, cz - 0.018);
      drawLinePx(a[0], a[1], b[0], b[1], f < 0.1 ? '#0e0d12' : '#211b13');
    }
    outlineMask(forearmCuffMask, '#0d1117');

    // 7B. DISTINCT PINCHED WRIST JOINT + FLARED GLOVED HAND / PALM MASS (breaks the continuous tube!)
    const wristHandMask = new Uint8Array(WL_W * WL_H);
    activeMask = wristHandMask;

    // Narrowed wrist emerging from inside the bronze cuff
    drawArmTube(
      { cx: 0.638, cy: -0.479, rx: 0.048, ry: 0.043, z: 0.840 },
      { cx: 0.633, cy: -0.486, rx: 0.041, ry: 0.037, z: 0.902 },
      HAND_RAMP,
      12
    );
    // Dark articulated wrist-cinch strap right at the narrowest point of the wrist
    drawArmTube(
      { cx: 0.636, cy: -0.482, rx: 0.047, ry: 0.042, z: 0.858 },
      { cx: 0.634, cy: -0.485, rx: 0.044, ry: 0.039, z: 0.884 },
      ['#0b0b0f', '#141319', '#1e1c25'],
      12
    );
    // Two-stage gloved hand / metacarpal palm raised cleanly to pinky level (no sagging below grip)
    drawArmTube(
      { cx: 0.633, cy: -0.482, rx: 0.044, ry: 0.042, z: 0.898 },
      { cx: 0.619, cy: -0.478, rx: 0.062, ry: 0.063, z: 0.946 },
      HAND_RAMP,
      14
    );
    drawArmTube(
      { cx: 0.619, cy: -0.478, rx: 0.062, ry: 0.063, z: 0.945 },
      { cx: LX + 0.046, cy: -0.476, rx: 0.048, ry: 0.059, z: 1.004 },
      HAND_RAMP,
      14
    );
    // Crisp dark wrist-flexion crease separating the pinched wrist from the hand
    const wfA = projWL(0.618, -0.448, 0.896);
    const wfB = projWL(0.644, -0.510, 0.896);
    drawLinePx(wfA[0], wfA[1], wfB[0], wfB[1], '#0e0d12');
    // Armored dorsal metacarpal highlight along the upper back of the glove
    const dpA = projWL(0.606, -0.436, 0.958);
    const dpB = projWL(0.624, -0.452, 0.922);
    drawLinePx(dpA[0], dpA[1], dpB[0], dpB[1], '#665f75');

    outlineMaskExcluding(wristHandMask, forearmCuffMask, '#0d1117');

    // 7B-2. Re-layer lower steel handle & pommel IN FRONT of the palm/heel (and behind the wrapped fingers)
    const lowerHandleMask = new Uint8Array(WL_W * WL_H);
    activeMask = lowerHandleMask;
    drawVertCyl(LX, LZ, -0.604, -0.580, 0.034, 0.037, HANDLE_STEEL, 16);
    drawVertCyl(LX, LZ, -0.582, -0.445, 0.026, 0.028, HANDLE_STEEL, 16);
    drawVertCyl(LX, LZ, -0.583, -0.576, 0.031, 0.031, DARK_STEEL, 16);
    outlineMask(lowerHandleMask, '#0d1117');

    // 7C. FOUR THICKER WRAPPED FINGERS — raised start (+0.013) & gentler slope (+0.006) so they tilt slightly
    //     downward in perspective while aligning cleanly with the right side of the thicker hand
    const fingerSpecs = [
      { yStart: -0.522, ySlope: 0.006, rWrap: 0.0312, rRad: 0.0132, rY: 0.0130, aStart: camAng - 1.64, aEnd: camAng + 0.45 }, // pinky
      { yStart: -0.493, ySlope: 0.006, rWrap: 0.0326, rRad: 0.0138, rY: 0.0138, aStart: camAng - 1.70, aEnd: camAng + 0.47 }, // ring
      { yStart: -0.464, ySlope: 0.006, rWrap: 0.0334, rRad: 0.0144, rY: 0.0144, aStart: camAng - 1.74, aEnd: camAng + 0.48 }, // middle
      { yStart: -0.435, ySlope: 0.006, rWrap: 0.0326, rRad: 0.0140, rY: 0.0138, aStart: camAng - 1.70, aEnd: camAng + 0.46 }, // index
    ];
    for (const fs of fingerSpecs) {
      const fMask = new Uint8Array(WL_W * WL_H);
      activeMask = fMask;
      drawWrappedFinger(fs.yStart, fs.ySlope, fs.rWrap, fs.rRad, fs.rY, fs.aStart, fs.aEnd);
      outlineMask(fMask, '#0d1117');
    }

    // 7D. FULL-LENGTH ARTICULATED GLOVED THUMB — originates high on the upper radial side of the thicker hand
    //     and crosses horizontally across the index/middle junction without slicing down into the lower palm
    const thumbTipMask = new Uint8Array(WL_W * WL_H);
    const thumbBaseMask = new Uint8Array(WL_W * WL_H);
    drawCurveTube(
      [0.624, -0.448, 0.938],
      [0.588, -0.422, 0.966],
      [LX - 0.036, -0.432, LZ - 0.052],
      0.022,
      0.0132,
      12,
      HAND_RAMP,
      thumbTipMask,
      0.30,
      0.50,
      thumbBaseMask
    );
    outlineMaskExcluding(thumbTipMask, thumbBaseMask, '#0d1117');
    // Subtle upper thumb-web crease seated high on the hand
    const webA = projWL(0.606, -0.444, 0.954);
    const webB = projWL(0.618, -0.462, 0.942);
    drawLinePx(webA[0], webA[1], webB[0], webB[1], '#0e0d12');
    activeMask = null;

    // 8. CRISP 1PX #0d1117 OUTER SILHOUETTE PASS
    const alphaCopy = new Uint8Array(WL_W * WL_H);
    for (let i = 0; i < WL_W * WL_H; i++) alphaCopy[i] = buf[(i << 2) + 3];
    const outRgb = hexRgb('#0d1117');
    for (let y = 1; y < WL_H - 1; y++) {
      for (let x = 1; x < WL_W - 1; x++) {
        const idx = y * WL_W + x;
        if (alphaCopy[idx] !== 0) continue;
        if (
          alphaCopy[idx - 1] ||
          alphaCopy[idx + 1] ||
          alphaCopy[idx - WL_W] ||
          alphaCopy[idx + WL_W]
        ) {
          setPx(x, y, outRgb);
        }
      }
    }

    g.putImageData(img, 0, 0);
    if (typeof window !== 'undefined') {
      const w = window as unknown as Record<string, unknown>;
      const list = (w.__lanternCanvases as HTMLCanvasElement[] | undefined) ?? [];
      list.push(c);
      w.__lanternCanvases = list;
      w.__exportLanternPngs = () => {
        const canvases = (w.__lanternCanvases as HTMLCanvasElement[] | undefined) ?? [];
        canvases.forEach((canvas, idx) => {
          const a = document.createElement('a');
          a.download = `lantern_${idx}.png`;
          a.href = canvas.toDataURL('image/png');
          a.click();
        });
      };
    }
    return c;
  };

  const cardMonument = bakeFogTiers(40, 56, (px) => {
    // Heavy stepped concrete plinth base
    rect(px, 2, 49, 36, 7, 36, 40, 46);
    rect(px, 4, 46, 32, 3, 48, 53, 60);
    // Outer oxidized steel monolith slab (x=6..33, y=3..46)
    rect(px, 6, 3, 28, 43, 56, 62, 70);
    // Bevel highlight & shadow edges
    rect(px, 6, 3, 28, 1, 86, 94, 104);
    rect(px, 6, 3, 1, 43, 78, 86, 96);
    rect(px, 33, 3, 1, 43, 30, 34, 40);
    // Oxidized rust streaks along frame plates
    rect(px, 7, 10, 3, 9, 96, 56, 42);
    rect(px, 30, 24, 3, 11, 92, 52, 38);
    rect(px, 8, 37, 10, 2, 88, 50, 38);
    // Deep recessed dark card aperture (x=10..29, y=8..40)
    rect(px, 10, 8, 20, 32, 14, 18, 24);
    // Inner card border bevel
    rect(px, 11, 9, 18, 1, 34, 42, 52);
    rect(px, 11, 9, 1, 30, 30, 38, 46);
    // Cross-beam & upper scale divider (matching x24 relic card architecture)
    rect(px, 10, 25, 20, 3, 52, 58, 66);
    rect(px, 10, 25, 20, 1, 76, 84, 94);
    rect(px, 19, 9, 2, 16, 48, 54, 62);
    // Corner anchor bolts
    rect(px, 7, 5, 2, 2, 98, 106, 116);
    rect(px, 31, 5, 2, 2, 98, 106, 116);
    rect(px, 7, 42, 2, 2, 98, 106, 116);
    rect(px, 31, 42, 2, 2, 98, 106, 116);
    // Emissive cyan scale-index sigil & telemetry bar inside recess
    rect(px, 14, 14, 2, 6, 56, 210, 242, true);
    rect(px, 24, 14, 2, 6, 56, 210, 242, true);
    rect(px, 16, 19, 8, 2, 56, 210, 242, true);
    rect(px, 13, 32, 14, 2, 42, 178, 214, true);
    rect(px, 16, 36, 8, 1, 28, 130, 164, true);
  });
  const obsBooth = bakeFogTiers(44, 40, (px) => {
    // Concrete curb foundation
    rect(px, 1, 36, 42, 4, 34, 38, 44);
    // Main concrete & steel enclosure body (x=3..40, y=10..36)
    rect(px, 3, 10, 38, 26, 46, 51, 58);
    // Overhanging ribbed steel roof canopy (x=1..42, y=6..10)
    rect(px, 1, 6, 42, 4, 64, 70, 78);
    rect(px, 1, 6, 42, 1, 92, 100, 110);
    rect(px, 2, 9, 40, 1, 24, 28, 34);
    // Recessed observation window bay (x=6..37, y=13..26)
    rect(px, 6, 13, 32, 13, 10, 14, 20);
    // Diagonal glass reflection highlights
    rect(px, 9, 15, 2, 4, 32, 46, 58);
    rect(px, 22, 15, 2, 4, 32, 46, 58);
    rect(px, 33, 15, 2, 4, 32, 46, 58);
    // Heavy vertical steel window mullions
    rect(px, 16, 13, 2, 13, 52, 58, 66);
    rect(px, 28, 13, 2, 13, 52, 58, 66);
    // Glowing green phosphor workstation monitor silhouette inside glass
    rect(px, 9, 21, 6, 3, 34, 158, 122, true);
    rect(px, 20, 22, 6, 2, 26, 126, 98, true);
    // Crimson recording status LED upper-right of window frame
    rect(px, 38, 11, 2, 2, 232, 44, 48, true);
    // Lower armored louver vents & access hatch seam
    rect(px, 7, 29, 12, 5, 32, 36, 42);
    rect(px, 8, 30, 10, 1, 20, 24, 28);
    rect(px, 8, 32, 10, 1, 20, 24, 28);
    rect(px, 23, 28, 14, 8, 40, 45, 52);
    rect(px, 25, 31, 2, 2, 84, 92, 102);
  });
  const stalkerIdle = bakeFogTiers(36, 72, (px) => {
    // Legacy horned minotaur fallback
    rect(px, 4, 6, 3, 9, 178, 168, 146);
    rect(px, 29, 6, 3, 9, 178, 168, 146);
    rect(px, 6, 12, 7, 3, 152, 142, 122);
    rect(px, 23, 12, 7, 3, 152, 142, 122);
    rect(px, 12, 11, 12, 12, 142, 134, 116);
    rect(px, 14, 15, 2, 2, 196, 34, 30, true);
    rect(px, 20, 15, 2, 2, 196, 34, 30, true);
    rect(px, 8, 22, 20, 26, 34, 30, 36);
    rect(px, 15, 29, 6, 8, 112, 28, 22, true);
    rect(px, 10, 48, 6, 22, 28, 26, 32);
    rect(px, 20, 48, 6, 22, 28, 26, 32);
  });
  const stalkerAlert = bakeFogTiers(36, 72, (px) => {
    rect(px, 4, 8, 3, 9, 186, 174, 152);
    rect(px, 29, 8, 3, 9, 186, 174, 152);
    rect(px, 6, 14, 7, 3, 152, 142, 122);
    rect(px, 23, 14, 7, 3, 152, 142, 122);
    rect(px, 12, 13, 12, 12, 142, 134, 116);
    rect(px, 13, 17, 3, 2, 244, 32, 32, true);
    rect(px, 20, 17, 3, 2, 244, 32, 32, true);
    rect(px, 8, 24, 20, 24, 38, 28, 32);
    rect(px, 14, 30, 8, 9, 238, 62, 28, true);
    rect(px, 10, 48, 6, 22, 28, 26, 32);
    rect(px, 20, 48, 6, 22, 28, 26, 32);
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
    workLampMeta,
    ...(() => {
      // True 1-point perspective pixel-art Arc-Lance (264x160 -> 792x480 at 3x scale)
      // Cylindrical & chamfered rifle silhouette (HL1/MP40 posture: left support arm only, sleek stock off bottom-right)
      const AL_W = 264;
      const AL_H = 160;
      const AL_VPX = 24;
      const AL_VPY = 8;
      const AL_FOCAL = 228;
      const projAL = (x: number, y: number, z: number): [number, number] => [
        AL_VPX + (x / z) * AL_FOCAL,
        AL_VPY - (y / z) * AL_FOCAL,
      ];

      // Bilinear helper for points lying flush on the slanted left face of the underside magazine
      const cartPt = (s: number, t: number): [number, number] => {
        const y = (-0.316 * (1 - s) + -0.310 * s) * (1 - t) + (-0.242 * (1 - s) + -0.236 * s) * t;
        const z = (0.805 * (1 - s) + 0.885 * s) * (1 - t) + (0.795 * (1 - s) + 0.875 * s) * t;
        return projAL(0.1815, y, z);
      };

      // Helper for tapered perspective quads along the flank power conduit between steel clamps
      const makeConduitQuad = (z0: number, z1: number, rScale: number): [number, number][] => {
        const sample = (z: number) => {
          const f = (z - 0.60) / (1.07 - 0.60);
          return {
            cx: 0.152 + f * 0.002,
            cy: -0.168 + f * 0.002,
            r: (0.009 - f * 0.001) * rScale,
          };
        };
        const a = sample(z0);
        const b = sample(z1);
        const k = 0.68;
        return [
          projAL(a.cx - a.r * k, a.cy - a.r * k, z0),
          projAL(b.cx - b.r * k, b.cy - b.r * k, z1),
          projAL(b.cx + b.r * k, b.cy + b.r * k, z1),
          projAL(a.cx + a.r * k, a.cy + a.r * k, z0),
        ];
      };

      // 4 top bridge LED cells seated cleanly forward of the U-shaped rear iron sights (z=0.668..0.974)
      const ledSpans: [number, number][] = [
        [0.910, 0.974],
        [0.830, 0.894],
        [0.750, 0.814],
        [0.668, 0.732],
      ];
      const topQuad = (x0: number, x1: number, z0: number, z1: number, y = -0.0725): [number, number][] => [
        projAL(x0, y, z0),
        projAL(x0, y, z1),
        projAL(x1, y, z1),
        projAL(x1, y, z0),
      ];

      const arcLanceMeta = {
        muzzle: [projAL(0.22, -0.152, 1.86)[0] + 22, projAL(0.22, -0.152, 1.86)[1] - 4] as [number, number],
        prongL: [projAL(0.168, -0.152, 1.84)[0] + 22, projAL(0.168, -0.152, 1.84)[1] - 3] as [number, number],
        prongR: [projAL(0.272, -0.152, 1.84)[0] + 22, projAL(0.272, -0.152, 1.84)[1] - 5] as [number, number],
        ledQuads: [] as { bezel: [number, number][]; full: [number, number][]; half: [number, number][]; coreFull: [number, number][]; coreHalf: [number, number][]; center: [number, number] }[],
        cartridgeQuads: [] as { full: [number, number][]; half: [number, number][]; coreFull: [number, number][]; coreHalf: [number, number][] }[],
        conduitQuads: [] as { outer: [number, number][]; core: [number, number][] }[],
        ventQuads: [] as [number, number][][],
        vents: [] as [number, number][],
        ventGlowHot: undefined as HTMLCanvasElement | undefined,
        ventGlowWarn: undefined as HTMLCanvasElement | undefined,
      };

      const buildArcLance = (firing: boolean): HTMLCanvasElement => {
        const c = document.createElement('canvas');
        c.width = AL_W;
        c.height = AL_H;
        const g = c.getContext('2d')!;
        g.imageSmoothingEnabled = false;
        const img = g.createImageData(AL_W, AL_H);
        const buf = img.data;

        const hexRgb = (hex: string): [number, number, number] => {
          const v = parseInt(hex.slice(1), 16);
          return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
        };

        const setPx = (x: number, y: number, rgb: [number, number, number]) => {
          const ix = x | 0;
          const iy = y | 0;
          if (ix < 0 || ix >= AL_W || iy < 0 || iy >= AL_H) return;
          const o = (iy * AL_W + ix) << 2;
          buf[o] = rgb[0];
          buf[o + 1] = rgb[1];
          buf[o + 2] = rgb[2];
          buf[o + 3] = 255;
        };

        const fillRectPx = (x: number, y: number, w: number, h: number, hex: string) => {
          const rgb = hexRgb(hex);
          const x0 = Math.max(0, Math.round(x));
          const y0 = Math.max(0, Math.round(y));
          const x1 = Math.min(AL_W, Math.round(x + w));
          const y1 = Math.min(AL_H, Math.round(y + h));
          for (let yy = y0; yy < y1; yy++) {
            for (let xx = x0; xx < x1; xx++) setPx(xx, yy, rgb);
          }
        };

        const drawLinePx = (x0: number, y0: number, x1: number, y1: number, hex: string) => {
          const rgb = hexRgb(hex);
          let ix0 = Math.round(x0);
          let iy0 = Math.round(y0);
          const ix1 = Math.round(x1);
          const iy1 = Math.round(y1);
          const dx = Math.abs(ix1 - ix0);
          const dy = Math.abs(iy1 - iy0);
          const sx = ix0 < ix1 ? 1 : -1;
          const sy = iy0 < iy1 ? 1 : -1;
          let err = dx - dy;
          for (let guard = 0; guard < 600; guard++) {
            setPx(ix0, iy0, rgb);
            if (ix0 === ix1 && iy0 === iy1) break;
            const e2 = err * 2;
            if (e2 > -dy) {
              err -= dy;
              ix0 += sx;
            }
            if (e2 < dx) {
              err += dx;
              iy0 += sy;
            }
          }
        };

        const fillPoly = (
          pts: [number, number][],
          hex: string,
          ditherHex?: string,
          outlineHex?: string
        ) => {
          if (pts.length < 3) return;
          const rgb = hexRgb(hex);
          const dRgb = ditherHex ? hexRgb(ditherHex) : null;
          let minY = AL_H;
          let maxY = 0;
          for (const [, py] of pts) {
            if (py < minY) minY = py;
            if (py > maxY) maxY = py;
          }
          const yStart = Math.max(0, Math.floor(minY));
          const yEnd = Math.min(AL_H - 1, Math.ceil(maxY));
          const xs: number[] = [];
          for (let y = yStart; y <= yEnd; y++) {
            xs.length = 0;
            const sy = y + 0.5;
            for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
              const [x1, y1] = pts[i];
              const [x2, y2] = pts[j];
              if ((y1 <= sy && y2 > sy) || (y2 <= sy && y1 > sy)) {
                xs.push(x1 + ((sy - y1) * (x2 - x1)) / (y2 - y1));
              }
            }
            xs.sort((a, b) => a - b);
            for (let k = 0; k + 1 < xs.length; k += 2) {
              const xStart = Math.max(0, Math.ceil(xs[k] - 0.5));
              const xEnd = Math.min(AL_W - 1, Math.floor(xs[k + 1] - 0.5));
              for (let x = xStart; x <= xEnd; x++) {
                const useD = dRgb && ((x & 1) ^ (y & 1)) === 0;
                setPx(x, y, useD ? dRgb! : rgb);
              }
            }
          }
          if (outlineHex) {
            for (let i = 0; i < pts.length; i++) {
              const a = pts[i];
              const b = pts[(i + 1) % pts.length];
              drawLinePx(a[0], a[1], b[0], b[1], outlineHex);
            }
          }
        };

        // Smooth cylindrical/elliptical 3D tube with soft directional shading (eliminates boxy edges)
        const drawTube3D = (
          a: { cx: number; cy: number; rx: number; ry: number; z: number },
          b: { cx: number; cy: number; rx: number; ry: number; z: number },
          ramp: string[],
          segs = 12,
          capNear?: string
        ) => {
          const lx = -0.32;
          const ly = 0.88;
          const lz = -0.35;
          const faces: { pts: [number, number][]; depth: number; lum: number }[] = [];
          for (let i = 0; i < segs; i++) {
            const t0 = (i / segs) * Math.PI * 2;
            const t1 = ((i + 1) / segs) * Math.PI * 2;
            const tm = (t0 + t1) * 0.5;
            const nx = Math.cos(tm);
            const ny = Math.sin(tm);
            // Backface cull approximate against camera at origin
            const mx = (a.cx + b.cx) * 0.5 + nx * (a.rx + b.rx) * 0.5;
            const my = (a.cy + b.cy) * 0.5 + ny * (a.ry + b.ry) * 0.5;
            const mz = (a.z + b.z) * 0.5;
            if (nx * -mx + ny * -my < -0.05) continue;

            const p0 = projAL(a.cx + Math.cos(t0) * a.rx, a.cy + Math.sin(t0) * a.ry, a.z);
            const p1 = projAL(a.cx + Math.cos(t1) * a.rx, a.cy + Math.sin(t1) * a.ry, a.z);
            const p2 = projAL(b.cx + Math.cos(t1) * b.rx, b.cy + Math.sin(t1) * b.ry, b.z);
            const p3 = projAL(b.cx + Math.cos(t0) * b.rx, b.cy + Math.sin(t0) * b.ry, b.z);
            const lum = Math.max(0, Math.min(1, (nx * lx + ny * ly - 0.1 * lz) * 0.5 + 0.52));
            faces.push({ pts: [p0, p1, p2, p3], depth: mx * mx + my * my + mz * mz, lum });
          }
          faces.sort((u, v) => v.depth - u.depth);
          const maxI = ramp.length - 1;
          for (const f of faces) {
            const scaled = f.lum * maxI;
            const i0 = Math.min(maxI, Math.floor(scaled));
            const i1 = Math.min(maxI, i0 + 1);
            const frac = scaled - i0;
            fillPoly(f.pts, ramp[i0], frac > 0.32 && frac < 0.72 ? ramp[i1] : undefined);
          }
          if (capNear) {
            const capPts: [number, number][] = [];
            for (let i = 0; i < segs; i++) {
              const t0 = (i / segs) * Math.PI * 2;
              capPts.push(projAL(a.cx + Math.cos(t0) * a.rx, a.cy + Math.sin(t0) * a.ry, a.z));
            }
            fillPoly(capPts, capNear);
          }
        };

        // Soft-edged 3D beveled box (internal edges stay clean metallic tones, never heavy cartoon borders)
        const drawBox3D = (
          x0: number,
          x1: number,
          y0: number,
          y1: number,
          zNear: number,
          zFar: number,
          cols: { top: string; left: string; rear?: string; right?: string; edge?: string; topDither?: string }
        ) => {
          const e = cols.edge;
          const nBL = projAL(x0, y0, zNear);
          const nBR = projAL(x1, y0, zNear);
          const nTL = projAL(x0, y1, zNear);
          const nTR = projAL(x1, y1, zNear);
          const fBL = projAL(x0, y0, zFar);
          const fBR = projAL(x1, y0, zFar);
          const fTL = projAL(x0, y1, zFar);
          const fTR = projAL(x1, y1, zFar);

          if (cols.right) fillPoly([nBR, fBR, fTR, nTR], cols.right, undefined, e);
          fillPoly([nBL, fBL, fTL, nTL], cols.left, undefined, e);
          fillPoly([nTL, fTL, fTR, nTR], cols.top, cols.topDither, e);
          if (cols.rear) fillPoly([nBL, nBR, nTR, nTL], cols.rear, undefined, e);
        };

        const drawSeam3D = (
          x0: number,
          y0: number,
          z0: number,
          x1: number,
          y1: number,
          z1: number,
          dark = '#141c26',
          hi?: string
        ) => {
          const a = projAL(x0, y0, z0);
          const b = projAL(x1, y1, z1);
          drawLinePx(a[0], a[1], b[0], b[1], dark);
          if (hi) drawLinePx(a[0], a[1] + 1, b[0], b[1] + 1, hi);
        };

        const drawRivet3D = (x: number, y: number, z: number) => {
          const [rx, ry] = projAL(x, y, z);
          const ix = Math.round(rx);
          const iy = Math.round(ry);
          setPx(ix, iy, hexRgb('#94a3b8'));
          setPx(ix + 1, iy, hexRgb('#64748b'));
          setPx(ix, iy + 1, hexRgb('#1e293b'));
        };

        const STEEL_RAMP = ['#141a22', '#202936', '#313e4f', '#46566a', '#64768c', '#8fa2b8'];
        const DARK_STEEL = ['#10151c', '#1a222d', '#283342', '#394759', '#526378'];
        const COPPER_RAMP = firing
          ? ['#6b2908', '#9a3c0c', '#c75916', '#ea8424', '#fbbf24', '#fef08a']
          : ['#471d0b', '#6d2f12', '#94431a', '#bc5f29', '#dc8243', '#f2b179'];
        const GLOVE_RAMP = ['#101013', '#19181c', '#252429', '#343239', '#46434c'];
        const CUFF_RAMP = ['#24201a', '#3d3428', '#5c4b36', '#7d6444', '#a18258'];

        // Tapered 3D prism helper for angled underside magazine & mechanical housings
        const drawPrism3D = (
          a: { x0: number; x1: number; y0: number; y1: number; z: number },
          b: { x0: number; x1: number; y0: number; y1: number; z: number },
          cols: { top: string; left: string; rear?: string; right?: string; edge?: string; leftDither?: string }
        ) => {
          const e = cols.edge;
          const aBL = projAL(a.x0, a.y0, a.z);
          const aBR = projAL(a.x1, a.y0, a.z);
          const aTL = projAL(a.x0, a.y1, a.z);
          const aTR = projAL(a.x1, a.y1, a.z);
          const bBL = projAL(b.x0, b.y0, b.z);
          const bBR = projAL(b.x1, b.y0, b.z);
          const bTL = projAL(b.x0, b.y1, b.z);
          const bTR = projAL(b.x1, b.y1, b.z);
          if (cols.right) fillPoly([aBR, bBR, bTR, aTR], cols.right, undefined, e);
          fillPoly([aBL, bBL, bTL, aTL], cols.left, cols.leftDither, e);
          fillPoly([aTL, bTL, bTR, aTR], cols.top, undefined, e);
          if (cols.rear) fillPoly([aBL, aBR, aTR, aTL], cols.rear, undefined, e);
        };

        // ====================================================================
        // 1. FORWARD STREAMLINED RAIL PRONGS (OPEN FORK GAP z=1.60..1.88)
        // ====================================================================
        // Far (right) tapered tungsten rail prong extending cleanly past the bore
        drawTube3D(
          { cx: 0.274, cy: -0.152, rx: 0.015, ry: 0.017, z: 1.38 },
          { cx: 0.274, cy: -0.152, rx: 0.011, ry: 0.012, z: 1.88 },
          STEEL_RAMP,
          8
        );
        // Inner cyan electrode rail facing the open fork gap on the right prong
        fillPoly(
          [
            projAL(0.260, -0.158, 1.44),
            projAL(0.260, -0.158, 1.86),
            projAL(0.260, -0.145, 1.86),
            projAL(0.260, -0.145, 1.44),
          ],
          firing ? '#ffffff' : '#38bdf8'
        );

        // Cylindrical inner plasma bore stops at z=1.60, leaving a true open fork gap ahead of it
        drawTube3D(
          { cx: 0.22, cy: -0.156, rx: 0.026, ry: 0.024, z: 1.38 },
          { cx: 0.22, cy: -0.156, rx: 0.021, ry: 0.019, z: 1.60 },
          firing ? ['#0369a1', '#0ea5e9', '#38bdf8', '#bae6fd', '#ffffff'] : DARK_STEEL,
          10
        );
        fillPoly(
          [
            projAL(0.205, -0.140, 1.38),
            projAL(0.205, -0.140, 1.60),
            projAL(0.235, -0.140, 1.60),
            projAL(0.235, -0.140, 1.38),
          ],
          firing ? '#ffffff' : '#0284c7',
          firing ? '#bae6fd' : '#38bdf8'
        );

        // Near (left) tapered tungsten rail prong (naturally occludes behind-sprite spark & flash)
        drawTube3D(
          { cx: 0.166, cy: -0.152, rx: 0.015, ry: 0.017, z: 1.38 },
          { cx: 0.166, cy: -0.152, rx: 0.011, ry: 0.012, z: 1.88 },
          STEEL_RAMP,
          8
        );

        // Tall tapered front sight post seated behind the fork gap on the forward collar (z=1.42..1.49)
        fillPoly(
          [
            projAL(0.212, -0.128, 1.42),
            projAL(0.228, -0.128, 1.42),
            projAL(0.224, -0.088, 1.45),
            projAL(0.216, -0.088, 1.45),
          ],
          '#55667a',
          '#3d4c5e',
          '#111822'
        );
        fillPoly(
          [
            projAL(0.212, -0.128, 1.42),
            projAL(0.216, -0.088, 1.45),
            projAL(0.216, -0.088, 1.50),
            projAL(0.212, -0.128, 1.50),
          ],
          '#273342'
        );

        // ====================================================================
        // 2. CYLINDRICAL RIBBED HANDGUARD & THREE ROUND COPPER INDUCTION COILS
        // ====================================================================
        // Lower cylindrical ribbed handguard shroud (where left hand cradles underneath)
        drawTube3D(
          { cx: 0.22, cy: -0.184, rx: 0.056, ry: 0.044, z: 0.98 },
          { cx: 0.22, cy: -0.174, rx: 0.046, ry: 0.036, z: 1.46 },
          DARK_STEEL,
          12
        );
        // Upper cylindrical barrel jacket underneath the copper coils
        drawTube3D(
          { cx: 0.22, cy: -0.154, rx: 0.052, ry: 0.044, z: 0.98 },
          { cx: 0.22, cy: -0.154, rx: 0.044, ry: 0.038, z: 1.44 },
          STEEL_RAMP,
          12
        );

        // Three genuine ROUND bulging copper induction coils (far to near)
        const coilRings: [number, number][] = [
          [1.32, 1.40],
          [1.19, 1.27],
          [1.06, 1.14],
        ];
        for (const [zn, zf] of coilRings) {
          // Dark machined cooling collar
          drawTube3D(
            { cx: 0.22, cy: -0.154, rx: 0.056, ry: 0.047, z: zn - 0.015 },
            { cx: 0.22, cy: -0.154, rx: 0.056, ry: 0.047, z: zf + 0.015 },
            DARK_STEEL,
            12
          );
          // Wound cylindrical copper induction ring
          drawTube3D(
            { cx: 0.22, cy: -0.154, rx: 0.068, ry: 0.056, z: zn },
            { cx: 0.22, cy: -0.154, rx: 0.066, ry: 0.055, z: zf },
            COPPER_RAMP,
            14
          );
          // Slim top steel tension strap across the crown of each copper ring
          drawBox3D(0.206, 0.234, -0.100, -0.094, zn, zf, {
            top: '#64748b',
            left: '#334155',
          });
        }

        // ====================================================================
        // 3. LEFT SUPPORT ARM & GLOVED HAND (diagonally cradling under handguard
        //    from bottom-center-left — directly matching HL1 M16 / MP40 posture)
        // ====================================================================
        // Gloved fingers cupping the far-lower curve of the handguard
        drawTube3D(
          { cx: 0.195, cy: -0.228, rx: 0.052, ry: 0.024, z: 1.00 },
          { cx: 0.205, cy: -0.216, rx: 0.048, ry: 0.022, z: 1.24 },
          GLOVE_RAMP,
          10
        );
        // Sculpted curved left thumb wrapping naturally up the left side of the handguard
        drawTube3D(
          { cx: 0.154, cy: -0.205, rx: 0.018, ry: 0.016, z: 0.99 },
          { cx: 0.152, cy: -0.172, rx: 0.014, ry: 0.013, z: 1.19 },
          GLOVE_RAMP,
          8
        );
        // Gloved palm heel bridging wrist into the underside of the foregrip
        drawTube3D(
          { cx: 0.148, cy: -0.244, rx: 0.044, ry: 0.032, z: 0.93 },
          { cx: 0.172, cy: -0.222, rx: 0.046, ry: 0.028, z: 1.06 },
          GLOVE_RAMP,
          10
        );
        // Ridged bronze-olive industrial wrist cuff (clean contrast separating limb from weapon)
        drawTube3D(
          { cx: 0.118, cy: -0.266, rx: 0.052, ry: 0.042, z: 0.80 },
          { cx: 0.146, cy: -0.244, rx: 0.047, ry: 0.036, z: 0.94 },
          CUFF_RAMP,
          12
        );
        // Dark ribbed vent slits along the armored wrist cuff (nod to classic suit cuff detail)
        for (let ci = 0; ci < 3; ci++) {
          const cz = 0.83 + ci * 0.034;
          drawSeam3D(0.088 + ci * 0.008, -0.254 + ci * 0.006, cz, 0.132 + ci * 0.008, -0.228 + ci * 0.006, cz, '#181410');
        }
        // Tapered heavy suit forearm sweeping smoothly from bottom-center-left up into the cuff
        drawTube3D(
          { cx: -0.025, cy: -0.370, rx: 0.072, ry: 0.058, z: 0.34 },
          { cx: 0.118, cy: -0.266, rx: 0.050, ry: 0.040, z: 0.81 },
          GLOVE_RAMP,
          12
        );
        // Cuff contour shaded naturally by drawTube3D without protruding edge line

        // ====================================================================
        // 4A. UNDERSIDE HIGH-VOLTAGE AMMO CARTRIDGE / CAPACITOR MAGAZINE
        //     Canted forward beneath the receiver behind the left wrist cuff
        // ====================================================================
        // Heavy copper/bronze bottom contact baseplate of the cartridge
        drawPrism3D(
          { x0: 0.180, x1: 0.260, y0: -0.362, y1: -0.336, z: 0.77 },
          { x0: 0.180, x1: 0.260, y0: -0.354, y1: -0.328, z: 0.97 },
          {
            top: '#a85525',
            left: '#7c3a18',
            leftDither: '#96471d',
            rear: '#8f4820',
          }
        );
        // Main canted gunmetal capacitor cartridge body dropping out of the mag well
        drawPrism3D(
          { x0: 0.184, x1: 0.256, y0: -0.338, y1: -0.214, z: 0.75 },
          { x0: 0.184, x1: 0.256, y0: -0.330, y1: -0.210, z: 0.94 },
          {
            top: '#384657',
            left: '#25303f',
            leftDither: '#1d2734',
            rear: '#2e3b4d',
          }
        );
        // Horizontal structural ribs across the cartridge flank
        for (let mr = 0; mr < 3; mr++) {
          const my = -0.244 - mr * 0.032;
          drawSeam3D(0.183, my, 0.76, 0.183, my + 0.006, 0.94, '#111822', '#44556b');
        }
        // Recessed glowing cyan charge-cell window along left face of the cartridge
        fillPoly(
          [
            projAL(0.183, -0.316, 0.805),
            projAL(0.183, -0.310, 0.885),
            projAL(0.183, -0.236, 0.875),
            projAL(0.183, -0.242, 0.795),
          ],
          '#0c131c'
        );
        fillPoly(
          [
            projAL(0.182, -0.308, 0.818),
            projAL(0.182, -0.303, 0.872),
            projAL(0.182, -0.244, 0.864),
            projAL(0.182, -0.249, 0.810),
          ],
          '#0d1520',
          '#131f2e'
        );
        // Horizontal cell divider bars across the glowing cartridge window
        for (let cb = 0; cb < 3; cb++) {
          const cy = -0.258 - cb * 0.017;
          drawSeam3D(0.181, cy, 0.812, 0.181, cy + 0.004, 0.868, '#0c131c');
        }
        // Flared magazine well locking housing bolted under the receiver
        drawBox3D(0.172, 0.268, -0.238, -0.194, 0.71, 0.96, {
          top: '#3b4a5c',
          left: '#1e2733',
          rear: '#283444',
        });
        // Brass mag-release latch tab on the left flank of the mag well
        drawBox3D(0.165, 0.175, -0.224, -0.204, 0.75, 0.80, {
          top: '#d97706',
          left: '#92400e',
          rear: '#b45309',
        });
        // Carved trigger guard & lower grip housing behind the cartridge (z=0.56..0.72)
        drawBox3D(0.194, 0.246, -0.278, -0.264, 0.56, 0.72, {
          top: '#2b3644',
          left: '#161e28',
          rear: '#1f2834',
        });
        drawBox3D(0.194, 0.246, -0.268, -0.214, 0.69, 0.72, {
          top: '#2b3644',
          left: '#161e28',
        });
        // Rear pistol grip neck descending cleanly below the trigger guard
        drawPrism3D(
          { x0: 0.186, x1: 0.254, y0: -0.345, y1: -0.210, z: 0.45 },
          { x0: 0.188, x1: 0.252, y0: -0.335, y1: -0.210, z: 0.57 },
          { top: '#1e2733', left: '#141a22', rear: '#1b232e' }
        );

        // ====================================================================
        // 4B. SCULPTED RECEIVER CHASSIS & TALL HOLLOW CARRY/CAPACITOR BRIDGE
        // ====================================================================
        // Heavy contoured lower receiver body (wider industrial housing above the mag well)
        drawBox3D(0.160, 0.280, -0.214, -0.172, 0.55, 1.00, {
          top: '#313e4f',
          left: '#1b2430',
          rear: '#25303f',
        });
        // Main rounded-octagonal upper receiver hull
        drawTube3D(
          { cx: 0.22, cy: -0.156, rx: 0.068, ry: 0.050, z: 0.54 },
          { cx: 0.22, cy: -0.154, rx: 0.064, ry: 0.048, z: 1.02 },
          STEEL_RAMP,
          12
        );

        // Armored dark-glass power conduit channel along left flank (live emissive core painted in Pass 4B)
        drawTube3D(
          { cx: 0.152, cy: -0.168, rx: 0.009, ry: 0.009, z: 0.60 },
          { cx: 0.154, cy: -0.166, rx: 0.008, ry: 0.008, z: 1.07 },
          DARK_STEEL,
          8
        );
        for (const cz of [0.71, 0.90]) {
          drawTube3D(
            { cx: 0.153, cy: -0.167, rx: 0.013, ry: 0.013, z: cz },
            { cx: 0.153, cy: -0.167, rx: 0.013, ry: 0.013, z: cz + 0.025 },
            STEEL_RAMP,
            8
          );
        }

        // Recessed cooling slots along upper-left receiver chamfer
        for (let vi = 0; vi < 4; vi++) {
          const vz0 = 0.63 + vi * 0.082;
          const vz1 = vz0 + 0.044;
          fillPoly(
            [
              projAL(0.162, -0.144, vz0),
              projAL(0.162, -0.144, vz1),
              projAL(0.174, -0.124, vz1),
              projAL(0.174, -0.124, vz0),
            ],
            firing ? '#38bdf8' : '#0f1620',
            firing ? '#e0f2fe' : undefined
          );
        }

        // Tall M16-inspired carry/capacitor bridge with genuine open sight gap underneath!
        // Front sloped bridge strut
        drawPrism3D(
          { x0: 0.194, x1: 0.246, y0: -0.114, y1: -0.078, z: 0.94 },
          { x0: 0.196, x1: 0.244, y0: -0.114, y1: -0.082, z: 1.01 },
          { top: '#64768c', left: '#2b3748', rear: '#3b4a5e' }
        );
        // Rear thicker aperture-sight bridge strut
        drawPrism3D(
          { x0: 0.190, x1: 0.250, y0: -0.116, y1: -0.072, z: 0.54 },
          { x0: 0.194, x1: 0.246, y0: -0.116, y1: -0.076, z: 0.62 },
          { top: '#64768c', left: '#2b3748', rear: '#3b4a5e' }
        );
        // Elevated top capacitor bridge bar spanning front-to-rear pillars
        drawBox3D(0.192, 0.248, -0.087, -0.074, 0.55, 1.00, {
          top: '#718399',
          topDither: '#5b6c82',
          left: '#2f3d4f',
          rear: '#445468',
        });
        // Pronounced U-shaped rear iron sights flanking the bridge back (also rendered on foreground overlay)
        drawBox3D(0.188, 0.202, -0.076, -0.060, 0.54, 0.60, {
          top: '#8fa2b8',
          left: '#334155',
          rear: '#475569',
        });
        drawBox3D(0.238, 0.252, -0.076, -0.060, 0.54, 0.60, {
          top: '#8fa2b8',
          left: '#2b3748',
          rear: '#475569',
        });
        drawBox3D(0.200, 0.240, -0.076, -0.071, 0.54, 0.59, {
          top: '#64768c',
          left: '#2b3748',
          rear: '#3b4a5e',
        });
        // Recessed dark bezel channel seated cleanly ahead of the U-sight ears (z=0.64..0.985)
        fillPoly(
          [
            projAL(0.197, -0.073, 0.64),
            projAL(0.197, -0.073, 0.985),
            projAL(0.243, -0.073, 0.985),
            projAL(0.243, -0.073, 0.64),
          ],
          '#090d12'
        );

        // Subtle panel seam & rivets on receiver
        drawSeam3D(0.162, -0.145, 0.78, 0.168, -0.185, 0.78, '#141c26', '#4b5c70');
        drawRivet3D(0.182, -0.112, 0.66);
        drawRivet3D(0.258, -0.112, 0.66);
        drawRivet3D(0.182, -0.112, 0.92);

        // ====================================================================
        // 5. SLEEK TUBULAR BUFFER NECK & SHOULDER STOCK (NO RIGHT ARM!)
        //    Sweeps cleanly off the bottom-right corner like the HL1/MP40 refs
        // ====================================================================
        // Machined locking ring collar behind the receiver
        drawTube3D(
          { cx: 0.22, cy: -0.158, rx: 0.062, ry: 0.048, z: 0.48 },
          { cx: 0.22, cy: -0.156, rx: 0.068, ry: 0.050, z: 0.55 },
          DARK_STEEL,
          12
        );
        // Smooth cylindrical rear stock / buffer tube tapering continuously off bottom-right
        drawTube3D(
          { cx: 0.22, cy: -0.166, rx: 0.072, ry: 0.058, z: 0.16 },
          { cx: 0.22, cy: -0.158, rx: 0.056, ry: 0.044, z: 0.49 },
          STEEL_RAMP,
          14
        );
        // Slim top cheek-rib running along the rear stock tube
        drawBox3D(0.204, 0.236, -0.116, -0.106, 0.18, 0.49, {
          top: '#64768c',
          topDither: '#4f6075',
          left: '#2b3644',
        });
        // Subtle lower stock swell running cleanly into the bottom-right corner
        drawTube3D(
          { cx: 0.22, cy: -0.215, rx: 0.054, ry: 0.048, z: 0.16 },
          { cx: 0.22, cy: -0.184, rx: 0.044, ry: 0.036, z: 0.46 },
          DARK_STEEL,
          10
        );

        // ====================================================================
        // 7. CRISP 1PX #0d1117 SILHOUETTE OUTLINE PASS (matches work-lamp craft)
        // ====================================================================
        const alphaCopy = new Uint8Array(AL_W * AL_H);
        for (let i = 0; i < AL_W * AL_H; i++) {
          alphaCopy[i] = buf[(i << 2) + 3];
        }
        const outRgb = hexRgb('#0d1117');
        for (let y = 1; y < AL_H - 1; y++) {
          for (let x = 1; x < AL_W - 1; x++) {
            const idx = y * AL_W + x;
            if (alphaCopy[idx] !== 0) continue;
            if (
              alphaCopy[idx - 1] ||
              alphaCopy[idx + 1] ||
              alphaCopy[idx - AL_W] ||
              alphaCopy[idx + AL_W]
            ) {
              setPx(x, y, outRgb);
            }
          }
        }

        // Firing muzzle flash is rendered strictly BEHIND the gun silhouette in Pass 4B
        // so the tungsten prongs and front sight cleanly frame the blast without occluding the barrel

        g.putImageData(img, 0, 0);
        return c;
      };

      // Transparent foreground U-sight overlay so rear iron-sight ears always occlude the LED cells & glow
      const buildArcLanceRearSight = (): HTMLCanvasElement => {
        const c = document.createElement('canvas');
        c.width = AL_W;
        c.height = AL_H;
        const g = c.getContext('2d')!;
        g.imageSmoothingEnabled = false;
        const img = g.createImageData(AL_W, AL_H);
        const buf = img.data;

        const hexRgb = (hex: string): [number, number, number] => {
          const v = parseInt(hex.slice(1), 16);
          return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
        };
        const setPx = (x: number, y: number, rgb: [number, number, number]) => {
          const ix = x | 0;
          const iy = y | 0;
          if (ix < 0 || ix >= AL_W || iy < 0 || iy >= AL_H) return;
          const o = (iy * AL_W + ix) << 2;
          buf[o] = rgb[0];
          buf[o + 1] = rgb[1];
          buf[o + 2] = rgb[2];
          buf[o + 3] = 255;
        };
        const fillPoly = (pts: [number, number][], hex: string) => {
          const rgb = hexRgb(hex);
          let minY = AL_H;
          let maxY = 0;
          for (const [, py] of pts) {
            if (py < minY) minY = py;
            if (py > maxY) maxY = py;
          }
          const yStart = Math.max(0, Math.floor(minY));
          const yEnd = Math.min(AL_H - 1, Math.ceil(maxY));
          const xs: number[] = [];
          for (let y = yStart; y <= yEnd; y++) {
            xs.length = 0;
            const sy = y + 0.5;
            for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
              const [x1, y1] = pts[i];
              const [x2, y2] = pts[j];
              if ((y1 <= sy && y2 > sy) || (y2 <= sy && y1 > sy)) {
                xs.push(x1 + ((sy - y1) * (x2 - x1)) / (y2 - y1));
              }
            }
            xs.sort((a, b) => a - b);
            for (let k = 0; k + 1 < xs.length; k += 2) {
              const xStart = Math.max(0, Math.ceil(xs[k] - 0.5));
              const xEnd = Math.min(AL_W - 1, Math.floor(xs[k + 1] - 0.5));
              for (let x = xStart; x <= xEnd; x++) setPx(x, y, rgb);
            }
          }
        };
        const drawSightBox = (
          x0: number,
          x1: number,
          y0: number,
          y1: number,
          zNear: number,
          zFar: number,
          cols: { top: string; left: string; rear: string }
        ) => {
          const nBL = projAL(x0, y0, zNear);
          const nBR = projAL(x1, y0, zNear);
          const nTL = projAL(x0, y1, zNear);
          const nTR = projAL(x1, y1, zNear);
          const fBL = projAL(x0, y0, zFar);
          const fTL = projAL(x0, y1, zFar);
          const fTR = projAL(x1, y1, zFar);
          fillPoly([nBL, fBL, fTL, nTL], cols.left);
          fillPoly([nTL, fTL, fTR, nTR], cols.top);
          fillPoly([nBL, nBR, nTR, nTL], cols.rear);
        };

        // Far (right) ear, lower U-notch saddle, then near (left) ear
        drawSightBox(0.238, 0.252, -0.076, -0.060, 0.54, 0.60, {
          top: '#8fa2b8',
          left: '#2b3748',
          rear: '#475569',
        });
        drawSightBox(0.200, 0.240, -0.076, -0.071, 0.54, 0.59, {
          top: '#64768c',
          left: '#2b3748',
          rear: '#3b4a5e',
        });
        drawSightBox(0.188, 0.202, -0.076, -0.060, 0.54, 0.60, {
          top: '#8fa2b8',
          left: '#334155',
          rear: '#475569',
        });

        // Crisp 1px #0d1117 outline along top/left/right silhouette of the U-sight ears
        const alphaCopy = new Uint8Array(AL_W * AL_H);
        for (let i = 0; i < AL_W * AL_H; i++) alphaCopy[i] = buf[(i << 2) + 3];
        const outRgb = hexRgb('#0d1117');
        for (let y = 1; y < AL_H - 1; y++) {
          for (let x = 1; x < AL_W - 1; x++) {
            const idx = y * AL_W + x;
            if (alphaCopy[idx] !== 0) continue;
            if (
              alphaCopy[idx - 1] ||
              alphaCopy[idx + 1] ||
              alphaCopy[idx + AL_W]
            ) {
              setPx(x, y, outRgb);
            }
          }
        }

        g.putImageData(img, 0, 0);
        return c;
      };

      const makeRaw = (
        w: number,
        h: number,
        drawFn: (g: CanvasRenderingContext2D) => void,
        addOutline = false
      ): MegaRawSprite => {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const g = c.getContext('2d')!;
        g.imageSmoothingEnabled = false;
        drawFn(g);
        const img = g.getImageData(0, 0, w, h);
        const d = img.data;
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
          if (av > 127) {
            if (
              (rv > 235 && gv > 235 && bv > 235) ||
              (rv > 225 && gv > 215 && bv > 130) ||
              (rv > 210 && gv < 95 && bv < 95) ||
              (bv > 205 && gv > 175 && rv < 155)
            ) {
              em[i] = 255;
            } else if (
              (rv > 215 && gv > 140 && bv < 95) ||
              (gv > 180 && rv > 110 && bv < 90)
            ) {
              em[i] = 228;
            } else if (
              (bv > 160 && gv > 90 && rv < 80) ||
              (rv > 165 && gv < 110 && bv < 65) ||
              (gv > 115 && bv > 110 && rv < 55)
            ) {
              em[i] = 160;
            }
          }
        }
        if (addOutline) {
          const origA = new Uint8Array(a);
          for (let y = 1; y < h - 1; y++) {
            for (let x = 1; x < w - 1; x++) {
              const idx = y * w + x;
              if (origA[idx] !== 0) continue;
              if (
                origA[idx - 1] ||
                origA[idx + 1] ||
                origA[idx - w] ||
                origA[idx + w]
              ) {
                r[idx] = 10;
                gr[idx] = 13;
                b[idx] = 17;
                a[idx] = 255;
                em[idx] = 0;
              }
            }
          }
        }
        return { w, h, r, g: gr, b, a, em };
      };

      type EnemyPose = 'IDLE' | 'ALERT' | 'ALERT2' | 'TELEGRAPH' | 'DEAD';

      // Venusian Vat-Specimen (48x64): Asymmetric sulfuric vat-flesh, crimson sinew, bolted containment collar,
      // fractured brass pressure-visor with glowing ocelli cluster, bone/chitin scythe & shackled claw
      const drawSpecimen = (g: CanvasRenderingContext2D, mode: EnemyPose) => {
        if (mode === 'DEAD') {
          // Ruptured bio-husk collapsed in crimson-ochre Venusian ichor
          g.fillStyle = '#4c0f16';
          g.fillRect(5, 53, 37, 8);
          g.fillStyle = '#7f1d1d';
          g.fillRect(9, 55, 29, 5);
          g.fillStyle = '#4a4036';
          g.fillRect(10, 46, 26, 10);
          g.fillStyle = '#746858';
          g.fillRect(13, 47, 19, 6);
          // Exposed broken rib ridges & shattered brass collar
          g.fillStyle = '#bfb49c';
          g.fillRect(16, 48, 2, 5);
          g.fillRect(20, 48, 2, 5);
          g.fillRect(24, 49, 2, 4);
          g.fillStyle = '#334155';
          g.fillRect(29, 47, 7, 7);
          g.fillStyle = '#92400e';
          g.fillRect(30, 48, 5, 2);
          // Fallen bone scythe blade
          g.fillStyle = '#8a7b69';
          g.fillRect(4, 50, 8, 3);
          g.fillStyle = '#cfc3ab';
          g.fillRect(3, 52, 6, 2);
          // Dim residual sulfur-sac ember
          g.fillStyle = '#92400e';
          g.fillRect(11, 44, 5, 4);
          g.fillStyle = '#b45309';
          g.fillRect(12, 45, 3, 2);
          return;
        }

        const isAlert = mode === 'ALERT' || mode === 'ALERT2';
        const isTele = mode === 'TELEGRAPH';
        const stride = mode === 'ALERT2' ? 2 : isAlert ? -1 : 0;
        const hunch = isTele ? -2 : isAlert ? 1 : 0;

        // Dorsal bulging sulfuric spore-sacs behind left shoulder
        g.fillStyle = '#78350f';
        g.fillRect(25, 11 + hunch, 10, 11);
        g.fillStyle = isTele ? '#f59e0b' : '#b45309';
        g.fillRect(27, 12 + hunch, 7, 8);
        g.fillStyle = isTele ? '#fef08a' : isAlert ? '#fbbf24' : '#d97706';
        g.fillRect(29, 13 + hunch, 4, 5);
        g.fillRect(31, 10 + hunch, 3, 3);

        // Digitigrade splayed-talon legs
        const lKneeX = 16 + (stride > 0 ? -1 : 0);
        const rKneeX = 27 + (stride < 0 ? 1 : 0);
        const lFootY = mode === 'ALERT2' ? 56 : 59;
        const rFootY = mode === 'ALERT' ? 56 : 59;
        // Thighs
        g.fillStyle = '#4a4036';
        g.fillRect(16, 38 + hunch, 6, 10);
        g.fillRect(25, 38 + hunch, 6, 10);
        g.fillStyle = '#746858';
        g.fillRect(17, 39 + hunch, 4, 7);
        g.fillRect(26, 39 + hunch, 4, 7);
        // Crimson tendons behind knees
        g.fillStyle = '#7f1d1d';
        g.fillRect(lKneeX + 3, 45, 2, 7);
        g.fillRect(rKneeX, 45, 2, 7);
        // Shins
        g.fillStyle = '#5c5246';
        g.fillRect(lKneeX, 47, 5, lFootY - 47);
        g.fillRect(rKneeX, 47, 5, rFootY - 47);
        // Splayed bony talons
        g.fillStyle = '#9a8f7a';
        g.fillRect(lKneeX - 2, lFootY, 7, 3);
        g.fillRect(rKneeX - 1, rFootY, 7, 3);
        g.fillStyle = '#cfc3ab';
        g.fillRect(lKneeX - 2, lFootY + 1, 2, 2);
        g.fillRect(lKneeX + 3, lFootY + 1, 2, 2);
        g.fillRect(rKneeX, rFootY + 1, 2, 2);
        g.fillRect(rKneeX + 4, rFootY + 1, 2, 2);

        // Hunched asymmetrical torso (pale bruised sulfuric vat-flesh + exposed ribs + crimson veins)
        g.fillStyle = '#4a4036';
        g.fillRect(15, 19 + hunch, 17, 21);
        g.fillStyle = '#746858';
        g.fillRect(16, 20 + hunch, 14, 18);
        g.fillStyle = '#9a8f7a';
        g.fillRect(17, 21 + hunch, 10, 13);
        // Exposed thoracic rib ridges & dark crimson chest fissure
        g.fillStyle = '#6b1d24';
        g.fillRect(21, 21 + hunch, 4, 15);
        g.fillStyle = '#991b1b';
        g.fillRect(22, 23 + hunch, 2, 11);
        g.fillStyle = '#cfc3ab';
        for (const ry of [22, 26, 30]) {
          g.fillRect(17, ry + hunch, 5, 2);
          g.fillRect(24, ry + hunch + 1, 5, 2);
        }
        // Embedded surgical bio-tube running from collar into abdomen
        g.fillStyle = '#1e293b';
        g.fillRect(26, 19 + hunch, 3, 14);
        g.fillStyle = isTele ? '#a3e635' : '#d97706';
        g.fillRect(27, 21 + hunch, 1, 10);

        // Bolted tarnished-bronze & gunmetal containment collar / shoulder harness
        g.fillStyle = '#334155';
        g.fillRect(14, 15 + hunch, 19, 6);
        g.fillStyle = '#475569';
        g.fillRect(15, 16 + hunch, 17, 3);
        g.fillStyle = '#92400e';
        g.fillRect(13, 16 + hunch, 5, 5);
        g.fillRect(29, 16 + hunch, 5, 5);
        g.fillStyle = '#b45309';
        g.fillRect(14, 17 + hunch, 3, 2);
        g.fillRect(30, 17 + hunch, 3, 2);
        g.fillStyle = '#cbd5e1';
        g.fillRect(16, 17 + hunch, 1, 1);
        g.fillRect(23, 17 + hunch, 1, 1);
        g.fillRect(29, 17 + hunch, 1, 1);

        // Elongated split cranium & fractured brass-slate pressure mask
        const hx = 17;
        const hy = 5 + hunch;
        g.fillStyle = '#6b5e50';
        g.fillRect(hx, hy, 14, 12);
        g.fillStyle = '#9a8f7a';
        g.fillRect(hx + 1, hy + 1, 10, 6);
        // Asymmetric bolted brass half-mask on right temple
        g.fillStyle = '#334155';
        g.fillRect(hx + 7, hy + 1, 7, 10);
        g.fillStyle = '#92400e';
        g.fillRect(hx + 8, hy + 2, 5, 7);
        g.fillStyle = '#b45309';
        g.fillRect(hx + 9, hy + 3, 3, 3);
        // Compound glowing ocelli cluster (5 asymmetric eyes)
        const eyeCol = isTele ? '#fef08a' : isAlert ? '#ef4444' : '#f59e0b';
        const eyeCore = isTele ? '#ffffff' : isAlert ? '#fca5a5' : '#fef08a';
        g.fillStyle = '#1a090d';
        g.fillRect(hx + 1, hy + 4, 8, 5);
        g.fillStyle = eyeCol;
        g.fillRect(hx + 1, hy + 4, 3, 2);
        g.fillRect(hx + 5, hy + 4, 2, 2);
        g.fillRect(hx + 3, hy + 6, 3, 2);
        g.fillRect(hx + 7, hy + 5, 2, 2);
        g.fillStyle = eyeCore;
        g.fillRect(hx + 2, hy + 4, 1, 1);
        g.fillRect(hx + 4, hy + 6, 1, 1);
        // Venting split maw (glows sulfur-green / crimson in TELEGRAPH)
        g.fillStyle = '#24080c';
        g.fillRect(hx + 2, hy + 9, 6, 3);
        if (isTele) {
          g.fillStyle = '#a3e635';
          g.fillRect(hx + 3, hy + 10, 4, 2);
          g.fillStyle = '#fef08a';
          g.fillRect(hx + 4, hy + 10, 2, 1);
        } else {
          g.fillStyle = '#cfc3ab';
          g.fillRect(hx + 2, hy + 9, 1, 2);
          g.fillRect(hx + 5, hy + 9, 1, 2);
          g.fillRect(hx + 7, hy + 9, 1, 2);
        }

        // Right Arm: Mutated Chitin/Bone Scythe-Blade (raises high on TELEGRAPH!)
        if (isTele) {
          // Reared high overhead ready to cleave / spit
          g.fillStyle = '#746858';
          g.fillRect(8, 12, 7, 8);
          g.fillStyle = '#991b1b';
          g.fillRect(9, 14, 3, 5);
          // Upward-curving bloodied bone scythe blade
          g.fillStyle = '#8a7b69';
          g.fillRect(6, 3, 5, 11);
          g.fillRect(10, 2, 5, 4);
          g.fillStyle = '#cfc3ab';
          g.fillRect(5, 4, 2, 9);
          g.fillRect(9, 2, 4, 2);
          g.fillStyle = '#dc2626';
          g.fillRect(4, 5, 2, 7);
          // Glowing bile drip at blade tip
          g.fillStyle = '#a3e635';
          g.fillRect(13, 4, 2, 3);
        } else if (mode === 'ALERT2') {
          // Mid-lunge forward slash
          g.fillStyle = '#746858';
          g.fillRect(8, 17, 7, 8);
          g.fillStyle = '#6b1d24';
          g.fillRect(9, 19, 3, 5);
          g.fillStyle = '#8a7b69';
          g.fillRect(3, 21, 7, 13);
          g.fillStyle = '#cfc3ab';
          g.fillRect(2, 23, 3, 12);
          g.fillStyle = '#991b1b';
          g.fillRect(2, 29, 2, 7);
        } else if (mode === 'ALERT') {
          // Raised menacing scythe stance
          g.fillStyle = '#746858';
          g.fillRect(9, 17, 6, 9);
          g.fillStyle = '#6b1d24';
          g.fillRect(10, 19, 3, 5);
          g.fillStyle = '#8a7b69';
          g.fillRect(5, 22, 6, 15);
          g.fillStyle = '#cfc3ab';
          g.fillRect(4, 24, 2, 13);
          g.fillStyle = '#991b1b';
          g.fillRect(4, 31, 2, 6);
        } else {
          // Heavy idle hang
          g.fillStyle = '#5c5246';
          g.fillRect(10, 19, 5, 11);
          g.fillStyle = '#8a7b69';
          g.fillRect(7, 29, 5, 16);
          g.fillStyle = '#cfc3ab';
          g.fillRect(6, 32, 2, 14);
          g.fillStyle = '#7f1d1d';
          g.fillRect(6, 40, 2, 6);
        }

        // Left Arm: Shackled clawed limb + dangling broken containment chain
        const armY = isTele ? 18 : isAlert ? 20 : 21;
        g.fillStyle = '#5c5246';
        g.fillRect(32, armY, 5, 13);
        g.fillStyle = '#746858';
        g.fillRect(33, armY + 1, 3, 10);
        // Iron wrist manacle & swaying broken chain links
        g.fillStyle = '#475569';
        g.fillRect(32, armY + 10, 6, 4);
        g.fillStyle = '#94a3b8';
        g.fillRect(33, armY + 11, 4, 1);
        const chainShift = mode === 'ALERT2' ? 2 : isAlert ? -1 : 0;
        g.fillStyle = '#64748b';
        g.fillRect(36 + chainShift, armY + 14, 2, 3);
        g.fillRect(37 + chainShift, armY + 18, 2, 3);
        g.fillRect(36 + chainShift, armY + 22, 2, 3);
        // Hooked triple talons
        g.fillStyle = '#cfc3ab';
        g.fillRect(31, armY + 14, 2, 5);
        g.fillRect(34, armY + 14, 2, 6);
        g.fillRect(37, armY + 14, 2, 4);
        g.fillStyle = '#991b1b';
        g.fillRect(34, armY + 18, 2, 2);
      };

      // Venusian Reliquary Construct (48x56): Hovering bronze/gunmetal containment censer with
      // pressurized glass bell-jar, floating veined eldritch eye-nucleus, wing-vanes & writhing tendrils
      const drawConstruct = (g: CanvasRenderingContext2D, mode: EnemyPose) => {
        if (mode === 'DEAD') {
          // Shattered bronze containment dome & spilled bio-fluid
          g.fillStyle = '#0f3d3e';
          g.fillRect(7, 42, 33, 6);
          g.fillStyle = '#2dd4bf';
          g.fillRect(11, 43, 10, 2);
          g.fillStyle = '#7f1d1d';
          g.fillRect(23, 44, 11, 3);
          g.fillStyle = '#26303d';
          g.fillRect(10, 34, 27, 10);
          g.fillStyle = '#92400e';
          g.fillRect(13, 35, 19, 6);
          g.fillStyle = '#334155';
          g.fillRect(15, 29, 4, 6);
          g.fillStyle = '#475569';
          g.fillRect(30, 32, 6, 4);
          return;
        }

        const isAlert = mode === 'ALERT' || mode === 'ALERT2';
        const isTele = mode === 'TELEGRAPH';
        const tendrilPhase = mode === 'ALERT2' ? 1 : -1;
        const wingFlare = isTele ? 2 : isAlert ? 1 : 0;

        // Upper asymmetrical sensor horns & stabilizer crest
        g.fillStyle = '#26303d';
        g.fillRect(15, 4, 4, 7);
        g.fillRect(29, 3, 4, 8);
        g.fillStyle = '#475569';
        g.fillRect(16, 5, 2, 5);
        g.fillRect(30, 4, 2, 6);
        g.fillStyle = '#b45309';
        g.fillRect(20, 6, 8, 4);
        g.fillStyle = isTele ? '#fef08a' : isAlert ? '#ef4444' : '#38bdf8';
        g.fillRect(23, 4, 2, 2);

        // Articulated left & right magnetic emitter wing-vanes
        const lx = 5 - wingFlare;
        const rx = 36 + wingFlare;
        g.fillStyle = '#26303d';
        g.fillRect(lx, 12, 8, 18);
        g.fillRect(rx, 12, 8, 18);
        g.fillStyle = '#3f4d60';
        g.fillRect(lx + 1, 13, 6, 15);
        g.fillRect(rx + 1, 13, 6, 15);
        // Copper induction bands + glowing prong tips
        g.fillStyle = '#b45309';
        g.fillRect(lx + 1, 16, 6, 3);
        g.fillRect(rx + 1, 16, 6, 3);
        g.fillRect(lx + 1, 23, 6, 3);
        g.fillRect(rx + 1, 23, 6, 3);
        g.fillStyle = isTele ? '#fef08a' : isAlert ? '#f97316' : '#38bdf8';
        g.fillRect(lx + 1, 11, 2, 3);
        g.fillRect(rx + 5, 11, 2, 3);
        // Strut arms connecting wing-vanes to central bell-jar frame
        g.fillStyle = '#475569';
        g.fillRect(lx + 7, 19, 7, 3);
        g.fillRect(34, 19, wingFlare + 3, 3);

        // Tarnished-bronze & gunmetal octagonal containment housing
        g.fillStyle = '#26303d';
        g.fillRect(13, 9, 22, 26);
        g.fillStyle = '#3f4d60';
        g.fillRect(14, 10, 20, 24);
        g.fillStyle = '#7c3a14';
        g.fillRect(14, 11, 20, 4);
        g.fillRect(14, 29, 20, 4);
        g.fillStyle = '#b45309';
        g.fillRect(15, 12, 18, 2);
        g.fillRect(15, 30, 18, 2);
        // Heavy bolted side clamps
        g.fillStyle = '#64748b';
        g.fillRect(13, 15, 3, 14);
        g.fillRect(32, 15, 3, 14);
        g.fillStyle = '#cbd5e1';
        g.fillRect(14, 16, 1, 1);
        g.fillRect(14, 27, 1, 1);
        g.fillRect(33, 16, 1, 1);
        g.fillRect(33, 27, 1, 1);

        // Pressurized Glass Bell-Jar & Bioluminescent Nutrient Fluid
        g.fillStyle = '#091118';
        g.fillRect(16, 14, 16, 16);
        const fluidOuter = isTele ? '#d97706' : isAlert ? '#7f1d1d' : '#0f3d3e';
        const fluidInner = isTele ? '#f59e0b' : isAlert ? '#b91c1c' : '#0d9488';
        g.fillStyle = fluidOuter;
        g.fillRect(17, 15, 14, 14);
        g.fillStyle = fluidInner;
        g.fillRect(18, 16, 12, 12);

        // Veined Floating Eldritch Eye-Nucleus inside the jar
        g.fillStyle = isTele ? '#fef08a' : isAlert ? '#f97316' : '#2dd4bf';
        g.fillRect(20, 18, 8, 8);
        g.fillStyle = isTele ? '#ffffff' : isAlert ? '#ef4444' : '#38bdf8';
        g.fillRect(21, 19, 6, 6);
        // Slit pupil / star-core
        g.fillStyle = isTele ? '#ffffff' : '#090d12';
        g.fillRect(23, 20, 2, 4);
        g.fillStyle = isTele ? '#ffffff' : isAlert ? '#fef08a' : '#bae6fd';
        g.fillRect(23, 21, 2, 2);
        // Organic vascular filaments anchoring nucleus to jar top/bottom
        g.fillStyle = isTele ? '#fef08a' : '#7f1d1d';
        g.fillRect(23, 15, 2, 3);
        g.fillRect(22, 26, 2, 3);
        g.fillRect(25, 26, 1, 3);
        // Curved specular glass highlight streak
        g.fillStyle = '#e0f2fe';
        g.fillRect(18, 16, 1, 9);
        g.fillRect(19, 16, 1, 2);

        // TELEGRAPH crackling plasma discharge arcs bridging wing-vanes to core
        if (isTele) {
          g.fillStyle = '#fef08a';
          g.fillRect(8, 13, 6, 2);
          g.fillRect(34, 13, 6, 2);
          g.fillStyle = '#ffffff';
          g.fillRect(11, 15, 4, 2);
          g.fillRect(33, 15, 4, 2);
          g.fillRect(20, 21, 8, 2);
          g.fillRect(23, 17, 2, 10);
        }

        // Lower brass siphon manifold + thruster wisps
        g.fillStyle = '#334155';
        g.fillRect(16, 34, 16, 5);
        g.fillStyle = '#92400e';
        g.fillRect(18, 35, 3, 5);
        g.fillRect(27, 35, 3, 5);
        g.fillStyle = isTele ? '#fef08a' : isAlert ? '#fb923c' : '#38bdf8';
        g.fillRect(19, 40, 1, 3);
        g.fillRect(28, 40, 1, 3);

        // Writhing organic neural tendrils hanging beneath the censer
        g.fillStyle = '#4c0f16';
        g.fillRect(17, 39, 2, 7);
        g.fillRect(22, 39, 3, 9);
        g.fillRect(26, 39, 2, 8);
        g.fillRect(30, 39, 2, 6);
        g.fillStyle = '#7f1d1d';
        g.fillRect(17 + tendrilPhase, 45, 2, 5);
        g.fillRect(22 - tendrilPhase, 47, 2, 6);
        g.fillRect(26 + tendrilPhase, 46, 2, 5);
        g.fillRect(30 - tendrilPhase, 44, 2, 5);
      };

      // CoD:Online Cyborg Walker (48x64): Necrotic soldier fused with bolted gunmetal chassis, glowing cyan optic visor/core,
      // exposed crimson synth-muscle, and hydraulic triple-claw prosthetic right arm. Feet y=60..62, head y=4..17.
      const drawCyborgWalker = (g: CanvasRenderingContext2D, mode: EnemyPose) => {
        if (mode === 'DEAD') {
          g.fillStyle = '#271216';
          g.fillRect(6, 52, 35, 9);
          g.fillStyle = '#7f1d1d';
          g.fillRect(10, 54, 24, 5);
          g.fillStyle = '#1e293b';
          g.fillRect(11, 45, 25, 10);
          g.fillStyle = '#334155';
          g.fillRect(13, 46, 18, 6);
          g.fillStyle = '#475569';
          g.fillRect(16, 47, 10, 3);
          // Severed visor spark & fading chest core ember
          g.fillStyle = '#0ea5e9';
          g.fillRect(29, 48, 5, 3);
          g.fillStyle = '#38bdf8';
          g.fillRect(20, 48, 3, 2);
          g.fillStyle = '#94a3b8';
          g.fillRect(6, 48, 6, 4);
          return;
        }

        const isAlert = mode === 'ALERT' || mode === 'ALERT2';
        const isTele = mode === 'TELEGRAPH';
        const stride = mode === 'ALERT2' ? 2 : isAlert ? -1 : 0;
        const lean = isTele ? -1 : isAlert ? 1 : 0;
        const glowOuter = isTele ? '#ef4444' : '#0ea5e9';
        const glowMid = isTele ? '#f97316' : '#38bdf8';
        const glowCore = isTele ? '#fef08a' : '#e0f2fe';

        // Piston-braced legs (boots planted at y=60..62)
        const lKneeX = 16 + (stride > 0 ? -1 : 0);
        const rKneeX = 27 + (stride < 0 ? 1 : 0);
        const lFootY = mode === 'ALERT2' ? 58 : 60;
        const rFootY = mode === 'ALERT' ? 58 : 60;
        // Thighs (necrotic flesh + gunmetal armor plates)
        g.fillStyle = '#5c4b47';
        g.fillRect(16, 39 + lean, 6, 10);
        g.fillStyle = '#334155';
        g.fillRect(25, 39 + lean, 6, 10);
        g.fillStyle = '#7f1d1d';
        g.fillRect(18, 41 + lean, 2, 6);
        g.fillStyle = '#94a3b8';
        g.fillRect(26, 40 + lean, 2, 6);
        // Hydraulic shins & heavy boots
        g.fillStyle = '#1e293b';
        g.fillRect(lKneeX, 48, 5, lFootY - 48);
        g.fillRect(rKneeX, 48, 5, rFootY - 48);
        g.fillStyle = '#475569';
        g.fillRect(lKneeX + 1, 49, 2, lFootY - 49);
        g.fillRect(rKneeX + 1, 49, 2, rFootY - 49);
        g.fillStyle = '#94a3b8';
        g.fillRect(lKneeX, 51, 1, 5);
        g.fillRect(rKneeX + 3, 51, 1, 5);
        g.fillStyle = '#334155';
        g.fillRect(lKneeX - 1, lFootY, 7, 3);
        g.fillRect(rKneeX - 1, rFootY, 7, 3);
        g.fillStyle = '#cbd5e1';
        g.fillRect(lKneeX, lFootY, 4, 1);
        g.fillRect(rKneeX, rFootY, 4, 1);

        // Pelvis & armored spine belt
        g.fillStyle = '#1e293b';
        g.fillRect(16, 35 + lean, 16, 5);
        g.fillStyle = '#475569';
        g.fillRect(18, 36 + lean, 12, 2);

        // Torso: necrotic side + steel ribcage over glowing cyber core
        g.fillStyle = '#5c4b47';
        g.fillRect(15, 19 + lean, 17, 17);
        g.fillStyle = '#7c6760';
        g.fillRect(16, 20 + lean, 7, 13);
        // Crimson synth-muscle weave
        g.fillStyle = '#7f1d1d';
        g.fillRect(21, 21 + lean, 6, 13);
        g.fillStyle = '#b91c1c';
        g.fillRect(22, 22 + lean, 4, 9);
        // Steel chest armor & rib struts
        g.fillStyle = '#1e293b';
        g.fillRect(24, 19 + lean, 9, 16);
        g.fillStyle = '#334155';
        g.fillRect(25, 20 + lean, 7, 13);
        g.fillStyle = '#94a3b8';
        for (const ry of [21, 25, 29]) {
          g.fillRect(16, ry + lean, 6, 2);
          g.fillRect(25, ry + lean, 6, 2);
        }
        // Central glowing reactor core
        g.fillStyle = glowOuter;
        g.fillRect(21, 23 + lean, 6, 6);
        g.fillStyle = glowMid;
        g.fillRect(22, 24 + lean, 4, 4);
        g.fillStyle = glowCore;
        g.fillRect(23, 25 + lean, 2, 2);

        // Bolted shoulder harness
        g.fillStyle = '#1e293b';
        g.fillRect(13, 17 + lean, 22, 4);
        g.fillStyle = '#475569';
        g.fillRect(14, 17 + lean, 20, 2);
        g.fillStyle = '#cbd5e1';
        g.fillRect(15, 18 + lean, 2, 1);
        g.fillRect(31, 18 + lean, 2, 1);

        // Cranium (y=4..17 -> aligned cleanly inside top 30% headshot band)
        const hx = 17;
        const hy = 4 + lean;
        g.fillStyle = '#5c4b47';
        g.fillRect(hx, hy + 2, 14, 11);
        // Bolted gunmetal cranium dome on upper/right half
        g.fillStyle = '#1e293b';
        g.fillRect(hx + 1, hy, 12, 7);
        g.fillStyle = '#475569';
        g.fillRect(hx + 2, hy + 1, 10, 4);
        g.fillStyle = '#cbd5e1';
        g.fillRect(hx + 3, hy + 1, 2, 1);
        g.fillRect(hx + 9, hy + 1, 2, 1);
        // Glowing horizontal cyber optic visor
        g.fillStyle = '#090d12';
        g.fillRect(hx + 1, hy + 6, 12, 4);
        g.fillStyle = glowOuter;
        g.fillRect(hx + 2, hy + 7, 10, 2);
        g.fillStyle = glowCore;
        g.fillRect(hx + 3, hy + 7, 4, 2);
        g.fillRect(hx + 9, hy + 7, 2, 2);
        // Exposed necrotic jaw & metallic teeth
        g.fillStyle = '#7c6760';
        g.fillRect(hx + 2, hy + 10, 10, 3);
        g.fillStyle = '#090d12';
        g.fillRect(hx + 3, hy + 11, 8, 2);
        g.fillStyle = '#cbd5e1';
        g.fillRect(hx + 4, hy + 11, 1, 2);
        g.fillRect(hx + 6, hy + 11, 1, 2);
        g.fillRect(hx + 8, hy + 11, 1, 2);
        g.fillRect(hx + 10, hy + 11, 1, 2);

        // Right arm: prosthetic hydraulic assembly + triple steel claw (reared high on TELEGRAPH)
        if (isTele) {
          g.fillStyle = '#334155';
          g.fillRect(8, 12, 6, 8);
          g.fillStyle = '#475569';
          g.fillRect(6, 5, 5, 9);
          g.fillStyle = '#94a3b8';
          g.fillRect(7, 2, 2, 5);
          g.fillRect(10, 2, 2, 5);
          g.fillRect(13, 3, 2, 4);
          g.fillStyle = '#ef4444';
          g.fillRect(8, 8, 2, 3);
        } else if (mode === 'ALERT2') {
          g.fillStyle = '#334155';
          g.fillRect(7, 18, 7, 8);
          g.fillStyle = '#475569';
          g.fillRect(3, 22, 6, 12);
          g.fillStyle = '#cbd5e1';
          g.fillRect(2, 32, 2, 5);
          g.fillRect(5, 33, 2, 5);
          g.fillRect(8, 32, 2, 4);
        } else {
          g.fillStyle = '#334155';
          g.fillRect(9, 19 + lean, 5, 11);
          g.fillStyle = '#475569';
          g.fillRect(7, 29 + lean, 5, 10);
          g.fillStyle = '#cbd5e1';
          g.fillRect(6, 38 + lean, 2, 5);
          g.fillRect(9, 39 + lean, 2, 5);
          g.fillRect(11, 38 + lean, 2, 4);
        }

        // Left arm: necrotic forearm + steel gauntlet
        const armY = isTele ? 18 : isAlert ? 19 : 21;
        g.fillStyle = '#5c4b47';
        g.fillRect(33, armY, 5, 10);
        g.fillStyle = '#b91c1c';
        g.fillRect(34, armY + 2, 2, 6);
        g.fillStyle = '#334155';
        g.fillRect(33, armY + 9, 6, 6);
        g.fillStyle = '#94a3b8';
        g.fillRect(34, armY + 15, 2, 4);
        g.fillRect(37, armY + 14, 2, 4);
      };

      // CoD:Online Cyber-Hound (48x40): Low-profile predatory mechanical dog with crimson visor eyes,
      // chrome fangs, and shoulder/spine Tesla arc-coils. Head y=6..18, paws y=35..38.
      const drawCyborgHound = (g: CanvasRenderingContext2D, mode: EnemyPose) => {
        if (mode === 'DEAD') {
          g.fillStyle = '#1e293b';
          g.fillRect(8, 28, 30, 8);
          g.fillStyle = '#334155';
          g.fillRect(11, 29, 22, 5);
          g.fillStyle = '#b45309';
          g.fillRect(21, 26, 7, 3);
          g.fillStyle = '#991b1b';
          g.fillRect(12, 31, 4, 2);
          g.fillStyle = '#38bdf8';
          g.fillRect(16, 29, 3, 2);
          return;
        }

        const isAlert = mode === 'ALERT' || mode === 'ALERT2';
        const isTele = mode === 'TELEGRAPH';
        const pounceY = isTele ? -2 : mode === 'ALERT2' ? -1 : 0;

        // Articulated hind & fore legs (paws at y=35..38)
        const legOff = mode === 'ALERT2' ? 3 : isAlert ? -2 : 0;
        // Back legs
        g.fillStyle = '#1e293b';
        g.fillRect(31 + legOff, 22, 5, 9);
        g.fillRect(33 - legOff, 23, 4, 8);
        g.fillStyle = '#475569';
        g.fillRect(32 + legOff, 30, 4, 6);
        g.fillRect(34 - legOff, 30, 4, 6);
        g.fillStyle = '#94a3b8';
        g.fillRect(31 + legOff, 35, 5, 3);
        g.fillRect(34 - legOff, 35, 4, 3);

        // Hunched dark-steel spine & synth-rib chassis
        g.fillStyle = '#1e293b';
        g.fillRect(14, 15 + pounceY, 22, 12);
        g.fillStyle = '#334155';
        g.fillRect(16, 16 + pounceY, 18, 9);
        g.fillStyle = '#7f1d1d';
        g.fillRect(19, 19 + pounceY, 11, 5);
        g.fillStyle = '#475569';
        g.fillRect(20, 17 + pounceY, 2, 7);
        g.fillRect(24, 17 + pounceY, 2, 7);
        g.fillRect(28, 17 + pounceY, 2, 7);

        // Spine-mounted Copper/Cyan Tesla Arc-Coils
        g.fillStyle = '#92400e';
        g.fillRect(20, 11 + pounceY, 4, 5);
        g.fillRect(27, 12 + pounceY, 4, 4);
        g.fillStyle = '#d97706';
        g.fillRect(21, 10 + pounceY, 2, 3);
        g.fillRect(28, 11 + pounceY, 2, 3);
        // Crackling electric coil arcs
        const sparkCol = isTele ? '#ffffff' : '#38bdf8';
        g.fillStyle = '#0ea5e9';
        g.fillRect(20, 8 + pounceY, 10, 3);
        g.fillStyle = sparkCol;
        g.fillRect(22, 7 + pounceY, 2, 3);
        g.fillRect(27, 8 + pounceY, 2, 3);
        if (isTele) {
          g.fillStyle = '#e0f2fe';
          g.fillRect(16, 6, 16, 2);
          g.fillRect(24, 5, 3, 5);
        }

        // Front legs planted forward
        g.fillStyle = '#1e293b';
        g.fillRect(13 - legOff, 23, 5, 8);
        g.fillRect(21 + legOff, 24, 4, 7);
        g.fillStyle = '#475569';
        g.fillRect(12 - legOff, 30, 4, 6);
        g.fillRect(21 + legOff, 30, 4, 6);
        g.fillStyle = '#cbd5e1';
        g.fillRect(11 - legOff, 35, 5, 3);
        g.fillRect(20 + legOff, 35, 5, 3);

        // Armored cyber-canine head & snout (y=6..18 front-center)
        const hx = 9;
        const hy = 7 + pounceY;
        g.fillStyle = '#1e293b';
        g.fillRect(hx, hy, 14, 11);
        g.fillStyle = '#334155';
        g.fillRect(hx + 2, hy + 1, 11, 8);
        // Angular metallic ears
        g.fillStyle = '#475569';
        g.fillRect(hx + 7, hy - 3, 3, 4);
        g.fillRect(hx + 11, hy - 2, 3, 3);
        // Crimson optic eyes
        g.fillStyle = '#991b1b';
        g.fillRect(hx + 2, hy + 3, 8, 3);
        g.fillStyle = isTele ? '#fef08a' : '#ef4444';
        g.fillRect(hx + 2, hy + 3, 3, 2);
        g.fillRect(hx + 7, hy + 3, 3, 2);
        g.fillStyle = '#ffffff';
        g.fillRect(hx + 3, hy + 3, 1, 1);
        g.fillRect(hx + 8, hy + 3, 1, 1);
        // Snarling chrome jaw & jagged fangs
        g.fillStyle = '#090d12';
        g.fillRect(hx - 1, hy + 7, 10, 4);
        g.fillStyle = '#475569';
        g.fillRect(hx, hy + 10, 9, 2);
        g.fillStyle = '#e2e8f0';
        g.fillRect(hx, hy + 7, 2, 3);
        g.fillRect(hx + 3, hy + 7, 2, 2);
        g.fillRect(hx + 6, hy + 7, 2, 3);

        // Short segmented whip tail
        g.fillStyle = '#475569';
        g.fillRect(36, 15 + pounceY, 5, 3);
        g.fillRect(40, 12 + pounceY, 3, 4);
      };

      // CoD:Online Cyborg Heavy / Riot Juggernaut (56x72): Towering armored brute with yellow/black hazard chevrons,
      // glowing furnace core, heavy hydraulic crusher gauntlet & bolted blast-helmet. Boots y=67..70, head y=4..18.
      const drawCyborgHeavy = (g: CanvasRenderingContext2D, mode: EnemyPose) => {
        if (mode === 'DEAD') {
          g.fillStyle = '#111827';
          g.fillRect(6, 56, 44, 12);
          g.fillStyle = '#334155';
          g.fillRect(9, 52, 38, 12);
          g.fillStyle = '#eab308';
          g.fillRect(11, 53, 6, 4);
          g.fillRect(38, 53, 6, 4);
          g.fillStyle = '#9a3412';
          g.fillRect(24, 55, 8, 5);
          g.fillStyle = '#f97316';
          g.fillRect(26, 56, 4, 3);
          return;
        }

        const isAlert = mode === 'ALERT' || mode === 'ALERT2';
        const isTele = mode === 'TELEGRAPH';
        const stride = mode === 'ALERT2' ? 2 : isAlert ? -1 : 0;
        const stomp = isTele ? -1 : 0;

        // Heavy Armored Riot Greaves & Boots (y=67..70)
        const lBootY = mode === 'ALERT2' ? 65 : 67;
        const rBootY = mode === 'ALERT' ? 65 : 67;
        const lx = 15 + (stride > 0 ? -1 : 0);
        const rx = 32 + (stride < 0 ? 1 : 0);
        g.fillStyle = '#1e293b';
        g.fillRect(lx, 44, 9, lBootY - 44);
        g.fillRect(rx, 44, 9, rBootY - 44);
        g.fillStyle = '#334155';
        g.fillRect(lx + 1, 45, 7, lBootY - 46);
        g.fillRect(rx + 1, 45, 7, rBootY - 46);
        g.fillStyle = '#64748b';
        g.fillRect(lx + 2, 48, 5, 4);
        g.fillRect(rx + 2, 48, 5, 4);
        g.fillStyle = '#0f172a';
        g.fillRect(lx - 1, lBootY, 11, 4);
        g.fillRect(rx - 1, rBootY, 11, 4);
        g.fillStyle = '#94a3b8';
        g.fillRect(lx, lBootY, 9, 1);
        g.fillRect(rx, rBootY, 9, 1);

        // Broad armored torso & hazard-striped pelvis
        g.fillStyle = '#111827';
        g.fillRect(13, 18 + stomp, 30, 27);
        g.fillStyle = '#1e293b';
        g.fillRect(14, 19 + stomp, 28, 25);
        g.fillStyle = '#334155';
        g.fillRect(16, 20 + stomp, 24, 16);
        // Chest armor plates + exposed glowing furnace reactor
        g.fillStyle = '#475569';
        g.fillRect(16, 20 + stomp, 10, 12);
        g.fillRect(30, 20 + stomp, 10, 12);
        g.fillStyle = '#7f1d1d';
        g.fillRect(23, 21 + stomp, 10, 11);
        g.fillStyle = '#ea580c';
        g.fillRect(24, 22 + stomp, 8, 9);
        g.fillStyle = isTele ? '#ffffff' : '#f97316';
        g.fillRect(25, 23 + stomp, 6, 7);
        g.fillStyle = '#fef08a';
        g.fillRect(26, 24 + stomp, 4, 4);
        // Waist hazard belt
        g.fillStyle = '#111827';
        g.fillRect(15, 38 + stomp, 26, 6);
        g.fillStyle = '#eab308';
        for (let bx = 17; bx <= 36; bx += 6) {
          g.fillRect(bx, 39 + stomp, 3, 4);
        }

        // Massive shoulder pauldrons with yellow/black hazard chevrons
        for (const sx of [6, 39]) {
          g.fillStyle = '#1e293b';
          g.fillRect(sx, 14 + stomp, 11, 13);
          g.fillStyle = '#334155';
          g.fillRect(sx + 1, 15 + stomp, 9, 10);
          g.fillStyle = '#eab308';
          g.fillRect(sx + 1, 16 + stomp, 9, 4);
          g.fillStyle = '#111827';
          g.fillRect(sx + 3, 16 + stomp, 2, 4);
          g.fillRect(sx + 7, 16 + stomp, 2, 4);
        }

        // Bolted Blast-Helmet (y=4..18 -> strictly inside top 30% headshot zone)
        const hx = 19;
        const hy = 4 + stomp;
        g.fillStyle = '#1e293b';
        g.fillRect(hx, hy, 18, 14);
        g.fillStyle = '#334155';
        g.fillRect(hx + 1, hy + 1, 16, 12);
        g.fillStyle = '#64748b';
        g.fillRect(hx + 2, hy + 1, 14, 3);
        g.fillStyle = '#cbd5e1';
        g.fillRect(hx + 3, hy + 2, 2, 1);
        g.fillRect(hx + 13, hy + 2, 2, 1);
        // Blazing orange-red slit visor
        g.fillStyle = '#090d12';
        g.fillRect(hx + 2, hy + 6, 14, 4);
        g.fillStyle = isTele ? '#fef08a' : '#f97316';
        g.fillRect(hx + 3, hy + 7, 12, 2);
        g.fillStyle = isTele ? '#ffffff' : '#fef08a';
        g.fillRect(hx + 5, hy + 7, 8, 1);
        // Respirator grille
        g.fillStyle = '#0f172a';
        g.fillRect(hx + 4, hy + 11, 10, 3);
        g.fillStyle = '#64748b';
        g.fillRect(hx + 5, hy + 11, 2, 3);
        g.fillRect(hx + 8, hy + 11, 2, 3);
        g.fillRect(hx + 11, hy + 11, 2, 3);

        // Right arm: Oversized Hydraulic Crusher Gauntlet (reared overhead on TELEGRAPH, swinging forward on ALERT2)
        if (isTele) {
          g.fillStyle = '#334155';
          g.fillRect(3, 12, 7, 10);
          g.fillStyle = '#1e293b';
          g.fillRect(1, 2, 10, 12);
          g.fillStyle = '#f97316';
          g.fillRect(3, 4, 6, 3);
          g.fillStyle = '#94a3b8';
          g.fillRect(2, 1, 8, 2);
        } else if (mode === 'ALERT2') {
          g.fillStyle = '#334155';
          g.fillRect(2, 22, 8, 12);
          g.fillStyle = '#1e293b';
          g.fillRect(0, 31, 11, 14);
          g.fillStyle = '#eab308';
          g.fillRect(1, 32, 9, 3);
          g.fillStyle = '#cbd5e1';
          g.fillRect(1, 43, 9, 2);
        } else {
          g.fillStyle = '#334155';
          g.fillRect(5, 25 + stomp, 7, 11);
          g.fillStyle = '#1e293b';
          g.fillRect(3, 34 + stomp, 10, 13);
          g.fillStyle = '#eab308';
          g.fillRect(4, 35 + stomp, 8, 3);
          g.fillStyle = '#94a3b8';
          g.fillRect(4, 45 + stomp, 8, 2);
        }

        // Left arm: Heavy armored riot brace
        g.fillStyle = '#334155';
        g.fillRect(44, 25 + stomp, 7, 13);
        g.fillStyle = '#1e293b';
        g.fillRect(43, 36 + stomp, 8, 10);
        g.fillStyle = '#64748b';
        g.fillRect(44, 37 + stomp, 6, 3);
      };

      // Centered 1-point perspective ADS Arc-Lance (220x168 -> 660x504 @ 3x)
      // Sightline axis (x=0, y=0) projects to (110.33, 28) -> exact screen crosshair (640, 360) at snap=(309, 276)
      const ADS_W = 220;
      const ADS_H = 168;
      const ADS_VPX = 110.33;
      const ADS_VPY = 28;
      const ADS_FOCAL = 236;
      const projADS = (x: number, y: number, z: number): [number, number] => [
        ADS_VPX + (x / z) * ADS_FOCAL,
        ADS_VPY - (y / z) * ADS_FOCAL,
      ];

      const adsTopQuad = (x0: number, x1: number, z0: number, z1: number, y = -0.043): [number, number][] => [
        projADS(x0, y, z0),
        projADS(x0, y, z1),
        projADS(x1, y, z1),
        projADS(x1, y, z0),
      ];
      const makeAdsConduitQuad = (side: -1 | 1, z0: number, z1: number, rScale: number): [number, number][] => {
        const cx = side * 0.095;
        const cy = -0.094;
        const r = 0.0085 * rScale;
        return [
          projADS(cx - side * r * 0.4, cy - r, z0),
          projADS(cx - side * r * 0.4, cy - r, z1),
          projADS(cx + side * r * 0.6, cy + r, z1),
          projADS(cx + side * r * 0.6, cy + r, z0),
        ];
      };

      const arcLanceAdsMeta = {
        muzzle: projADS(0, -0.018, 1.84) as [number, number],
        prongL: projADS(-0.052, -0.012, 1.80) as [number, number],
        prongR: projADS(0.052, -0.012, 1.80) as [number, number],
        ledQuads: [] as { bezel: [number, number][]; full: [number, number][]; half: [number, number][]; coreFull: [number, number][]; coreHalf: [number, number][]; center: [number, number] }[],
        cartridgeQuads: [] as { full: [number, number][]; half: [number, number][]; coreFull: [number, number][]; coreHalf: [number, number][] }[],
        conduitQuads: [] as { outer: [number, number][]; core: [number, number][] }[],
        ventQuads: [] as [number, number][][],
        vents: ([-1, 1] as (-1 | 1)[]).flatMap((side) =>
          [0, 1, 2, 3].map((vi) => projADS(side * 0.078, -0.064, 0.66 + vi * 0.082) as [number, number])
        ),
        ventGlowHot: undefined as HTMLCanvasElement | undefined,
        ventGlowWarn: undefined as HTMLCanvasElement | undefined,
      };

      const makeAdsRaster = () => {
        const c = document.createElement('canvas');
        c.width = ADS_W;
        c.height = ADS_H;
        const g = c.getContext('2d')!;
        g.imageSmoothingEnabled = false;
        const img = g.createImageData(ADS_W, ADS_H);
        const buf = img.data;
        const hexRgb = (hex: string): [number, number, number] => {
          const v = parseInt(hex.slice(1), 16);
          return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
        };
        const setPx = (x: number, y: number, rgb: [number, number, number]) => {
          const ix = x | 0;
          const iy = y | 0;
          if (ix < 0 || ix >= ADS_W || iy < 0 || iy >= ADS_H) return;
          const o = (iy * ADS_W + ix) << 2;
          buf[o] = rgb[0];
          buf[o + 1] = rgb[1];
          buf[o + 2] = rgb[2];
          buf[o + 3] = 255;
        };
        const drawLinePx = (x0: number, y0: number, x1: number, y1: number, hex: string) => {
          const rgb = hexRgb(hex);
          let ix0 = Math.round(x0);
          let iy0 = Math.round(y0);
          const ix1 = Math.round(x1);
          const iy1 = Math.round(y1);
          const dx = Math.abs(ix1 - ix0);
          const dy = Math.abs(iy1 - iy0);
          const sx = ix0 < ix1 ? 1 : -1;
          const sy = iy0 < iy1 ? 1 : -1;
          let err = dx - dy;
          for (let guard = 0; guard < 600; guard++) {
            setPx(ix0, iy0, rgb);
            if (ix0 === ix1 && iy0 === iy1) break;
            const e2 = err * 2;
            if (e2 > -dy) {
              err -= dy;
              ix0 += sx;
            }
            if (e2 < dx) {
              err += dx;
              iy0 += sy;
            }
          }
        };
        const fillPoly = (pts: [number, number][], hex: string, ditherHex?: string, outlineHex?: string) => {
          if (pts.length < 3) return;
          const rgb = hexRgb(hex);
          const dRgb = ditherHex ? hexRgb(ditherHex) : null;
          let minY = ADS_H;
          let maxY = 0;
          for (const [, py] of pts) {
            if (py < minY) minY = py;
            if (py > maxY) maxY = py;
          }
          const yStart = Math.max(0, Math.floor(minY));
          const yEnd = Math.min(ADS_H - 1, Math.ceil(maxY));
          const xs: number[] = [];
          for (let y = yStart; y <= yEnd; y++) {
            xs.length = 0;
            const sy = y + 0.5;
            for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
              const [x1, y1] = pts[i];
              const [x2, y2] = pts[j];
              if ((y1 <= sy && y2 > sy) || (y2 <= sy && y1 > sy)) {
                xs.push(x1 + ((sy - y1) * (x2 - x1)) / (y2 - y1));
              }
            }
            xs.sort((a, b) => a - b);
            for (let k = 0; k + 1 < xs.length; k += 2) {
              const xStart = Math.max(0, Math.ceil(xs[k] - 0.5));
              const xEnd = Math.min(ADS_W - 1, Math.floor(xs[k + 1] - 0.5));
              for (let x = xStart; x <= xEnd; x++) {
                const useD = dRgb && ((x & 1) ^ (y & 1)) === 0;
                setPx(x, y, useD ? dRgb! : rgb);
              }
            }
          }
          if (outlineHex) {
            for (let i = 0; i < pts.length; i++) {
              const a = pts[i];
              const b = pts[(i + 1) % pts.length];
              drawLinePx(a[0], a[1], b[0], b[1], outlineHex);
            }
          }
        };
        const drawBox = (
          x0: number,
          x1: number,
          y0: number,
          y1: number,
          zNear: number,
          zFar: number,
          cols: { top?: [string, string?]; left?: [string, string?]; right?: [string, string?]; front?: [string, string?]; bottom?: [string, string?] }
        ) => {
          const nBL = projADS(x0, y0, zNear);
          const nBR = projADS(x1, y0, zNear);
          const nTR = projADS(x1, y1, zNear);
          const nTL = projADS(x0, y1, zNear);
          const fBL = projADS(x0, y0, zFar);
          const fBR = projADS(x1, y0, zFar);
          const fTR = projADS(x1, y1, zFar);
          const fTL = projADS(x0, y1, zFar);
          if (cols.bottom) fillPoly([nBL, nBR, fBR, fBL], cols.bottom[0], cols.bottom[1]);
          if (cols.left && x0 > 0) fillPoly([nBL, fBL, fTL, nTL], cols.left[0], cols.left[1]);
          if (cols.right && x1 < 0) fillPoly([nBR, fBR, fTR, nTR], cols.right[0], cols.right[1]);
          if (cols.left && x0 <= 0 && x1 <= 0) fillPoly([nBL, fBL, fTL, nTL], cols.left[0], cols.left[1]);
          if (cols.right && x0 >= 0 && x1 >= 0) fillPoly([nBR, fBR, fTR, nTR], cols.right[0], cols.right[1]);
          if (cols.top) fillPoly([nTL, nTR, fTR, fTL], cols.top[0], cols.top[1]);
          if (cols.front) fillPoly([nBL, nBR, nTR, nTL], cols.front[0], cols.front[1]);
        };
        const drawTubeZ = (
          cx: number,
          cy: number,
          rxNear: number,
          ryNear: number,
          zNear: number,
          rxFar: number,
          ryFar: number,
          zFar: number,
          ramp: string[],
          segs = 18
        ) => {
          const faces: { pts: [number, number][]; depth: number; lum: number }[] = [];
          for (let i = 0; i < segs; i++) {
            const a0 = (i / segs) * Math.PI * 2;
            const a1 = ((i + 1) / segs) * Math.PI * 2;
            const am = (a0 + a1) * 0.5;
            const nx = Math.cos(am);
            const ny = Math.sin(am);
            const mx = cx + nx * (rxNear + rxFar) * 0.5;
            const my = cy + ny * (ryNear + ryFar) * 0.5;
            const mz = (zNear + zFar) * 0.5;
            if (nx * -mx + ny * -my < -0.15) continue;
            const p0 = projADS(cx + Math.cos(a0) * rxNear, cy + Math.sin(a0) * ryNear, zNear);
            const p1 = projADS(cx + Math.cos(a1) * rxNear, cy + Math.sin(a1) * ryNear, zNear);
            const p2 = projADS(cx + Math.cos(a1) * rxFar, cy + Math.sin(a1) * ryFar, zFar);
            const p3 = projADS(cx + Math.cos(a0) * rxFar, cy + Math.sin(a0) * ryFar, zFar);
            const lum = Math.max(0, Math.min(1, ny * 0.56 - nx * 0.14 + 0.52));
            faces.push({ pts: [p0, p1, p2, p3], depth: mx * mx + my * my + mz * mz, lum });
          }
          faces.sort((u, v) => v.depth - u.depth);
          const maxI = ramp.length - 1;
          for (const f of faces) {
            const scaled = f.lum * maxI;
            const i0 = Math.min(maxI, Math.floor(scaled));
            const i1 = Math.min(maxI, i0 + 1);
            const frac = scaled - i0;
            fillPoly(f.pts, ramp[i0], frac > 0.34 && frac < 0.7 ? ramp[i1] : undefined);
          }
        };
        const applyOutline = (hex = '#0d1117') => {
          const alphaCopy = new Uint8Array(ADS_W * ADS_H);
          for (let i = 0; i < ADS_W * ADS_H; i++) alphaCopy[i] = buf[(i << 2) + 3];
          const outRgb = hexRgb(hex);
          for (let y = 1; y < ADS_H - 1; y++) {
            for (let x = 1; x < ADS_W - 1; x++) {
              const idx = y * ADS_W + x;
              if (alphaCopy[idx] !== 0) continue;
              if (
                alphaCopy[idx - 1] ||
                alphaCopy[idx + 1] ||
                alphaCopy[idx - ADS_W] ||
                alphaCopy[idx + ADS_W]
              ) {
                setPx(x, y, outRgb);
              }
            }
          }
        };
        const finish = () => {
          g.putImageData(img, 0, 0);
          return c;
        };
        return { fillPoly, drawLinePx, drawBox, drawTubeZ, applyOutline, finish };
      };

      const buildArcLanceAds = (firing: boolean): HTMLCanvasElement => {
        const r = makeAdsRaster();
        const STEEL_RAMP = ['#141a22', '#202936', '#313e4f', '#46566a', '#64768c', '#8fa2b8'];
        const DARK_STEEL = ['#0d1218', '#17202b', '#253140', '#364557', '#4e6075'];
        const COPPER_RAMP = ['#471d0b', '#6d2f12', '#94431a', '#bc5f29', '#dc8243', '#f2b179'];
        const GLOVE_RAMP = ['#141218', '#221f28', '#332f3b', '#464150', '#5e586b'];
        const CUFF_RAMP = ['#24201a', '#3d3428', '#5c4b36', '#7d6444', '#a18258'];

        // 1. FORWARD TWIN TUNGSTEN PRONGS FRAMING THE SIGHTLINE (z = 1.24..1.84)
        const railGlow = firing ? '#e0f2fe' : '#38bdf8';
        const railGlowDim = firing ? '#bae6fd' : '#0284c7';
        // Lower muzzle collar tucked cleanly below the rear sight crossbar
        r.drawBox(-0.068, 0.068, -0.116, -0.078, 1.24, 1.48, {
          top: ['#202936', '#141a22'],
          front: ['#313e4f', '#202936'],
        });
        for (const side of [-1, 1] as (-1 | 1)[]) {
          // Widened past the rear U-sight cone (x/z > 0.046) so the center aperture stays completely open
          const xIn = side * 0.086;
          const xOut = side * 0.114;
          const x0 = Math.min(xIn, xOut);
          const x1 = Math.max(xIn, xOut);
          // Main tungsten prong body
          r.drawBox(x0, x1, -0.072, -0.010, 1.24, 1.82, {
            top: ['#64768c', '#46566a'],
            left: side === 1 ? [railGlow, railGlowDim] : ['#202936', '#141a22'],
            right: side === -1 ? [railGlow, railGlowDim] : ['#202936', '#141a22'],
            front: ['#313e4f', '#202936'],
          });
          // Raised front sight blade tips framing outside the U-sight ears
          r.drawBox(x0, x1, -0.014, 0.002, 1.66, 1.82, {
            top: ['#8fa2b8', '#64768c'],
            left: side === 1 ? ['#bae6fd', '#38bdf8'] : ['#202936'],
            right: side === -1 ? ['#bae6fd', '#38bdf8'] : ['#202936'],
            front: ['#46566a', '#313e4f'],
          });
        }

        // 2. CYLINDRICAL BARREL CORE & 4 RIBBED COPPER ACCELERATOR COILS (z = 0.98..1.28)
        // Tucked below the -0.054 muzzle collar so the copper coils never poke into the open U-sight notch
        r.drawTubeZ(0, -0.108, 0.040, 0.034, 0.96, 0.038, 0.032, 1.30, DARK_STEEL, 16);
        for (const cz of [1.22, 1.14, 1.06, 0.99]) {
          r.drawTubeZ(0, -0.108, 0.056, 0.044, cz - 0.022, 0.056, 0.044, cz + 0.022, COPPER_RAMP, 18);
        }

        // 3. LEFT SUPPORT HAND & BRONZE CUFF CRADLING LOWER-LEFT FOREND (z = 0.72..0.98)
        r.drawTubeZ(-0.118, -0.176, 0.056, 0.048, 0.56, 0.044, 0.040, 0.76, CUFF_RAMP, 12);
        r.drawTubeZ(-0.098, -0.156, 0.046, 0.042, 0.74, 0.042, 0.038, 0.96, GLOVE_RAMP, 12);

        // 4. CHAMFERED SYMMETRICAL MAIN RECEIVER & BEVELED CHEEKS (z = 0.44..1.02)
        // Lower chassis block
        r.drawBox(-0.094, 0.094, -0.172, -0.072, 0.44, 1.00, {
          top: ['#313e4f', '#202936'],
          front: ['#202936', '#141a22'],
        });
        // Left & right angled upper receiver cheeks
        for (const side of [-1, 1] as (-1 | 1)[]) {
          const topX = side * 0.050;
          const midX = side * 0.094;
          const pN0 = projADS(topX, -0.044, 0.44);
          const pN1 = projADS(midX, -0.074, 0.44);
          const pF1 = projADS(midX, -0.074, 1.00);
          const pF0 = projADS(topX, -0.044, 1.00);
          r.fillPoly(
            [pN0, pN1, pF1, pF0],
            side === -1 ? '#46566a' : '#313e4f',
            side === -1 ? '#64768c' : '#202936'
          );
          // Lower vertical flank skirt
          const sN0 = projADS(midX, -0.074, 0.44);
          const sN1 = projADS(side * 0.088, -0.172, 0.44);
          const sF1 = projADS(side * 0.088, -0.172, 1.00);
          const sF0 = projADS(midX, -0.074, 1.00);
          r.fillPoly([sN0, sN1, sF1, sF0], '#202936', '#141a22');
          // Recessed dark cooling louver slots along both cheeks
          for (let vi = 0; vi < 4; vi++) {
            const vz0 = 0.64 + vi * 0.082;
            const vz1 = vz0 + 0.042;
            r.fillPoly(
              [
                projADS(side * 0.068, -0.056, vz0),
                projADS(side * 0.068, -0.056, vz1),
                projADS(side * 0.086, -0.072, vz1),
                projADS(side * 0.086, -0.072, vz0),
              ],
              '#0b0f15'
            );
          }
          // Steel conduit clamp rings along both flanks
          for (const cz of [0.74, 0.92]) {
            r.fillPoly(
              [
                projADS(side * 0.088, -0.080, cz - 0.015),
                projADS(side * 0.088, -0.080, cz + 0.015),
                projADS(side * 0.102, -0.106, cz + 0.015),
                projADS(side * 0.102, -0.106, cz - 0.015),
              ],
              '#46566a',
              '#313e4f'
            );
          }
        }
        // Flat top receiver bridge spine & recessed dark capacitor channel
        r.fillPoly(
          [
            projADS(-0.050, -0.044, 0.44),
            projADS(0.050, -0.044, 0.44),
            projADS(0.050, -0.044, 1.00),
            projADS(-0.050, -0.044, 1.00),
          ],
          '#64768c',
          '#46566a'
        );
        r.fillPoly(
          [
            projADS(-0.024, -0.0435, 0.64),
            projADS(0.024, -0.0435, 0.64),
            projADS(0.024, -0.0435, 0.99),
            projADS(-0.024, -0.0435, 0.99),
          ],
          '#0c1118'
        );
        // Subtle machined bevel highlight lines along top edges of the bridge
        for (const side of [-1, 1] as (-1 | 1)[]) {
          const a = projADS(side * 0.050, -0.044, 0.45);
          const b = projADS(side * 0.050, -0.044, 1.00);
          r.drawLinePx(a[0], a[1], b[0], b[1], '#8fa2b8');
        }

        // 5. REAR RECEIVER BREECH COLLAR & SOLID TUBULAR CHEEK-REST STOCK (sweeps past bottom edge v > 168)
        // Solid lower receiver/stock backing so no gap ever leaks behind the tapered breech
        r.fillPoly(
          [
            projADS(-0.090, -0.110, 0.42),
            projADS(0.090, -0.110, 0.42),
            [ADS_W - 4, ADS_H],
            [4, ADS_H],
          ],
          '#17202b',
          '#141a22'
        );
        r.drawTubeZ(0, -0.118, 0.086, 0.072, 0.40, 0.092, 0.078, 0.46, DARK_STEEL, 18);
        r.drawTubeZ(0, -0.128, 0.098, 0.084, 0.21, 0.080, 0.068, 0.41, STEEL_RAMP, 20);
        // Solid rear buttstock end-cap sealing the open near face of the z=0.21 tube
        const stockCapOuter: [number, number][] = [];
        const stockCapPad: [number, number][] = [];
        for (let ci = 0; ci < 24; ci++) {
          const ang = (ci / 24) * Math.PI * 2;
          stockCapOuter.push(projADS(Math.cos(ang) * 0.098, -0.128 + Math.sin(ang) * 0.084, 0.21));
          stockCapPad.push(projADS(Math.cos(ang) * 0.076, -0.132 + Math.sin(ang) * 0.064, 0.21));
        }
        r.fillPoly(stockCapOuter, '#253140', '#313e4f');
        r.fillPoly(stockCapPad, '#141a22', '#17202b');
        // Subtle machined bevel highlight & horizontal buttpad grip ribs across the solid stock cap
        for (let ci = 2; ci < 10; ci++) {
          const a = stockCapOuter[ci];
          const b = stockCapOuter[ci + 1];
          r.drawLinePx(a[0], a[1], b[0], b[1], '#64768c');
        }
        for (const ry of [-0.086, -0.098, -0.110]) {
          const pL = projADS(-0.052, ry, 0.21);
          const pR = projADS(0.052, ry, 0.21);
          r.drawLinePx(pL[0], pL[1], pR[0], pR[1], '#202936');
        }
        // Full-width bottom stock anchor so recoil or sway never exposes a bottom edge
        r.fillPoly(
          [
            projADS(-0.094, -0.118, 0.21),
            projADS(0.094, -0.118, 0.21),
            [ADS_W - 2, ADS_H],
            [2, ADS_H],
          ],
          '#17202b',
          '#202936'
        );
        // Firing muzzle bounce highlight along top bridge
        if (firing) {
          r.fillPoly(
            [
              projADS(-0.046, -0.044, 0.86),
              projADS(0.046, -0.044, 0.86),
              projADS(0.046, -0.044, 1.00),
              projADS(-0.046, -0.044, 1.00),
            ],
            '#bae6fd',
            '#7dd3fc'
          );
        }

        r.applyOutline('#0d1117');
        return r.finish();
      };

      const buildArcLanceAdsRearSight = (): HTMLCanvasElement => {
        const r = makeAdsRaster();
        // Low rear crossbar connecting the two sight ears below the open center sight notch
        r.drawBox(-0.028, 0.028, -0.046, -0.036, 0.54, 0.61, {
          top: ['#313e4f', '#202936'],
          front: ['#202936', '#141a22'],
        });
        // Symmetrical left & right armored U-sight ears flanking the crosshair (u=100..121 open!)
        for (const side of [-1, 1] as (-1 | 1)[]) {
          const xIn = side * 0.025;
          const xOut = side * 0.056;
          const x0 = Math.min(xIn, xOut);
          const x1 = Math.max(xIn, xOut);
          r.drawBox(x0, x1, -0.045, 0.015, 0.54, 0.61, {
            top: ['#64768c', '#46566a'],
            left: side === 1 ? ['#253140', '#17202b'] : ['#313e4f', '#202936'],
            right: side === -1 ? ['#253140', '#17202b'] : ['#313e4f', '#202936'],
            front: ['#253140', '#17202b'],
          });
          // Subtle pale phosphor alignment dash near top of each rear sight ear
          const p0 = projADS(side * 0.031, 0.005, 0.538);
          const p1 = projADS(side * 0.047, 0.005, 0.538);
          r.drawLinePx(p0[0], p0[1], p1[0], p1[1], '#cbd5e1');
        }
        r.applyOutline('#0d1117');
        return r.finish();
      };

      const arcLanceBundle = {
        arcLanceIdle: buildArcLance(false),
        arcLanceFire: buildArcLance(true),
        arcLanceRearSight: buildArcLanceRearSight(),
        arcLanceAdsIdle: buildArcLanceAds(false),
        arcLanceAdsFire: buildArcLanceAds(true),
        arcLanceAdsRearSight: buildArcLanceAdsRearSight(),
        arcLanceAdsMeta,
        arcLanceMeta,
        ...(() => {
          const STEEL_RAMP = ['#141a22', '#202936', '#313e4f', '#46566a', '#64768c', '#8fa2b8'];
          const DARK_STEEL = ['#0d1218', '#17202b', '#253140', '#364557', '#4e6075'];
          const CHROME_STEEL = ['#2b3748', '#46566a', '#64768c', '#8fa2b8', '#b8cce0', '#e2e8f0'];
          const HAND_RAMP = ['#141218', '#221f28', '#332f3b', '#464150', '#5e586b'];
          const CINCH_RAMP = ['#0b0b0f', '#141319', '#1e1c25'];
          const CUFF_RAMP = ['#24201a', '#3d3428', '#5c4b36', '#7d6444', '#a18258'];

          const make3DPistolRaster = (W: number, H: number, VPX: number, VPY: number, FOCAL: number) => {
            const c = document.createElement('canvas');
            c.width = W;
            c.height = H;
            const g = c.getContext('2d')!;
            g.imageSmoothingEnabled = false;
            const img = g.createImageData(W, H);
            const buf = img.data;
            const bayer2 = [0, 2, 3, 1];
            let activeMask: Uint8Array | null = null;

            const hexRgb = (hex: string): [number, number, number] => {
              const v = parseInt(hex.slice(1), 16);
              return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
            };

            const newMask = () => new Uint8Array(W * H);
            const setActiveMask = (m: Uint8Array | null) => {
              activeMask = m;
            };

            const setPx = (x: number, y: number, rgb: [number, number, number]) => {
              const ix = x | 0;
              const iy = y | 0;
              if (ix < 0 || ix >= W || iy < 0 || iy >= H) return;
              const idx = iy * W + ix;
              const o = idx << 2;
              buf[o] = rgb[0];
              buf[o + 1] = rgb[1];
              buf[o + 2] = rgb[2];
              buf[o + 3] = 255;
              if (activeMask) activeMask[idx] = 1;
            };

            const outlineMask = (mask: Uint8Array, hex = '#0d1117') => {
              const prev = activeMask;
              activeMask = null;
              const rgb = hexRgb(hex);
              for (let y = 1; y < H - 1; y++) {
                for (let x = 1; x < W - 1; x++) {
                  const idx = y * W + x;
                  if (mask[idx] !== 0) continue;
                  if (mask[idx - 1] || mask[idx + 1] || mask[idx - W] || mask[idx + W]) {
                    setPx(x, y, rgb);
                  }
                }
              }
              activeMask = prev;
            };

            const outlineMaskExcluding = (mask: Uint8Array, exclude: Uint8Array | null, hex = '#0d1117') => {
              const prev = activeMask;
              activeMask = null;
              const rgb = hexRgb(hex);
              for (let y = 1; y < H - 1; y++) {
                for (let x = 1; x < W - 1; x++) {
                  const idx = y * W + x;
                  if (mask[idx] !== 0) continue;
                  if (exclude && exclude[idx] !== 0) continue;
                  if (mask[idx - 1] || mask[idx + 1] || mask[idx - W] || mask[idx + W]) {
                    setPx(x, y, rgb);
                  }
                }
              }
              activeMask = prev;
            };

            const proj = (x: number, y: number, z: number): [number, number] => [
              VPX + (x / z) * FOCAL,
              VPY - (y / z) * FOCAL,
            ];

            const drawLinePx = (x0: number, y0: number, x1: number, y1: number, hex: string) => {
              const rgb = hexRgb(hex);
              let ix0 = Math.round(x0);
              let iy0 = Math.round(y0);
              const ix1 = Math.round(x1);
              const iy1 = Math.round(y1);
              const dx = Math.abs(ix1 - ix0);
              const dy = Math.abs(iy1 - iy0);
              const sx = ix0 < ix1 ? 1 : -1;
              const sy = iy0 < iy1 ? 1 : -1;
              let err = dx - dy;
              for (let guard = 0; guard < 600; guard++) {
                setPx(ix0, iy0, rgb);
                if (ix0 === ix1 && iy0 === iy1) break;
                const e2 = err * 2;
                if (e2 > -dy) {
                  err -= dy;
                  ix0 += sx;
                }
                if (e2 < dx) {
                  err += dx;
                  iy0 += sy;
                }
              }
            };

            const line3D = (
              x0: number, y0: number, z0: number,
              x1: number, y1: number, z1: number,
              hex: string
            ) => {
              const [px0, py0] = proj(x0, y0, z0);
              const [px1, py1] = proj(x1, y1, z1);
              drawLinePx(px0, py0, px1, py1, hex);
            };

            const dot3D = (x: number, y: number, z: number, hex: string) => {
              const [px, py] = proj(x, y, z);
              setPx(Math.round(px), Math.round(py), hexRgb(hex));
            };

            const fillPolyFlat = (pts: [number, number][], hex: string, ditherHex?: string, outlineHex?: string) => {
              if (pts.length < 3) return;
              const rgb = hexRgb(hex);
              const dRgb = ditherHex ? hexRgb(ditherHex) : null;
              let minY = H;
              let maxY = 0;
              for (const [, py] of pts) {
                if (py < minY) minY = py;
                if (py > maxY) maxY = py;
              }
              const yStart = Math.max(0, Math.floor(minY));
              const yEnd = Math.min(H - 1, Math.ceil(maxY));
              const xs: number[] = [];
              for (let y = yStart; y <= yEnd; y++) {
                xs.length = 0;
                const sy = y + 0.5;
                for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
                  const [x1, y1] = pts[i];
                  const [x2, y2] = pts[j];
                  if ((y1 <= sy && y2 > sy) || (y2 <= sy && y1 > sy)) {
                    xs.push(x1 + ((sy - y1) * (x2 - x1)) / (y2 - y1));
                  }
                }
                xs.sort((a, b) => a - b);
                for (let k = 0; k + 1 < xs.length; k += 2) {
                  const xStart = Math.max(0, Math.ceil(xs[k] - 0.5));
                  const xEnd = Math.min(W - 1, Math.floor(xs[k + 1] - 0.5));
                  for (let x = xStart; x <= xEnd; x++) {
                    const useD = dRgb && ((x & 1) ^ (y & 1)) === 0;
                    setPx(x, y, useD ? dRgb! : rgb);
                  }
                }
              }
              if (outlineHex) {
                for (let i = 0; i < pts.length; i++) {
                  const a = pts[i];
                  const b = pts[(i + 1) % pts.length];
                  drawLinePx(a[0], a[1], b[0], b[1], outlineHex);
                }
              }
            };

            const fillPoly = (pts: [number, number][], ramp: string[], axis: 'y' | 'x' = 'y') => {
              if (pts.length < 3) return;
              const rgbs = ramp.map(hexRgb);
              let minY = H, maxY = 0, minX = W, maxX = 0;
              for (const [px, py] of pts) {
                if (py < minY) minY = py;
                if (py > maxY) maxY = py;
                if (px < minX) minX = px;
                if (px > maxX) maxX = px;
              }
              const y0 = Math.max(0, Math.floor(minY));
              const y1 = Math.min(H - 1, Math.ceil(maxY));
              const spanY = Math.max(1, maxY - minY);
              const spanX = Math.max(1, maxX - minX);
              for (let yy = y0; yy <= y1; yy++) {
                const sy = yy + 0.5;
                const xs: number[] = [];
                for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
                  const [xi, yi] = pts[i];
                  const [xj, yj] = pts[j];
                  if ((yi > sy) !== (yj > sy)) {
                    xs.push(xi + ((sy - yi) * (xj - xi)) / (yj - yi));
                  }
                }
                xs.sort((a, b) => a - b);
                for (let k = 0; k + 1 < xs.length; k += 2) {
                  const sx0 = Math.max(0, Math.ceil(xs[k] - 0.5));
                  const sx1 = Math.min(W - 1, Math.floor(xs[k + 1] - 0.5));
                  for (let xx = sx0; xx <= sx1; xx++) {
                    const t = axis === 'y' ? (yy - minY) / spanY : (xx - minX) / spanX;
                    const scaled = Math.max(0, Math.min(0.999, t)) * (rgbs.length - 1);
                    const base = Math.floor(scaled);
                    const frac = scaled - base;
                    const thresh = (bayer2[((yy & 1) << 1) | (xx & 1)] + 0.5) / 4;
                    const idx = Math.min(rgbs.length - 1, base + (frac > thresh ? 1 : 0));
                    setPx(xx, yy, rgbs[idx]);
                  }
                }
              }
            };

            const quad3D = (
              p0: [number, number, number],
              p1: [number, number, number],
              p2: [number, number, number],
              p3: [number, number, number],
              ramp: string[],
              axis: 'y' | 'x' = 'y'
            ) => {
              fillPoly([proj(...p0), proj(...p1), proj(...p2), proj(...p3)], ramp, axis);
            };

            const quad3DFlat = (
              p0: [number, number, number],
              p1: [number, number, number],
              p2: [number, number, number],
              p3: [number, number, number],
              hex: string,
              ditherHex?: string
            ) => {
              fillPolyFlat([proj(...p0), proj(...p1), proj(...p2), proj(...p3)], hex, ditherHex);
            };

            const drawBox = (
              x0: number, x1: number,
              y0: number, y1: number,
              z0: number, z1: number,
              faces: { top?: string[]; bottom?: string[]; left?: string[]; right?: string[]; front?: string[]; back?: string[] }
            ) => {
              if (faces.back) fillPoly([proj(x0, y1, z1), proj(x1, y1, z1), proj(x1, y0, z1), proj(x0, y0, z1)], faces.back, 'y');
              if (faces.left) fillPoly([proj(x0, y1, z1), proj(x0, y1, z0), proj(x0, y0, z0), proj(x0, y0, z1)], faces.left, 'y');
              if (faces.right) fillPoly([proj(x1, y1, z0), proj(x1, y1, z1), proj(x1, y0, z1), proj(x1, y0, z0)], faces.right, 'y');
              if (faces.bottom) fillPoly([proj(x0, y0, z1), proj(x1, y0, z1), proj(x1, y0, z0), proj(x0, y0, z0)], faces.bottom, 'x');
              if (faces.top) fillPoly([proj(x0, y1, z1), proj(x1, y1, z1), proj(x1, y1, z0), proj(x0, y1, z0)], faces.top, 'y');
              if (faces.front) fillPoly([proj(x0, y1, z0), proj(x1, y1, z0), proj(x1, y0, z0), proj(x0, y0, z0)], faces.front, 'y');
            };

            const drawChamferedPrism = (
              cx: number, hw: number,
              y0: number, y1: number,
              bvX: number, bvY: number,
              z0: number, z1: number,
              pal: {
                top: string[];
                bevL?: string[];
                bevR?: string[];
                left?: string[];
                right?: string[];
                lowL?: string[];
                lowR?: string[];
                front?: string[];
                edgeHi?: string;
                edgeLo?: string;
              }
            ) => {
              const xL = cx - hw;
              const xR = cx + hw;
              const xLi = xL + bvX;
              const xRi = xR - bvX;
              const yTi = y1 - bvY;
              const yBi = y0 + bvY * 0.7;

              if (pal.lowL) quad3D([xL, yBi, z1], [xL, yBi, z0], [xLi, y0, z0], [xLi, y0, z1], pal.lowL, 'y');
              if (pal.lowR) quad3D([xR, yBi, z0], [xR, yBi, z1], [xRi, y0, z1], [xRi, y0, z0], pal.lowR, 'y');
              if (pal.left) quad3D([xL, yTi, z1], [xL, yTi, z0], [xL, yBi, z0], [xL, yBi, z1], pal.left, 'y');
              if (pal.right) quad3D([xR, yTi, z0], [xR, yTi, z1], [xR, yBi, z1], [xR, yBi, z0], pal.right, 'y');
              if (pal.bevL) quad3D([xLi, y1, z1], [xLi, y1, z0], [xL, yTi, z0], [xL, yTi, z1], pal.bevL, 'y');
              if (pal.bevR) quad3D([xRi, y1, z0], [xRi, y1, z1], [xR, yTi, z1], [xR, yTi, z0], pal.bevR, 'y');
              quad3D([xLi, y1, z1], [xRi, y1, z1], [xRi, y1, z0], [xLi, y1, z0], pal.top, 'y');

              if (pal.front) {
                fillPoly(
                  [
                    proj(xLi, y1, z0),
                    proj(xRi, y1, z0),
                    proj(xR, yTi, z0),
                    proj(xR, yBi, z0),
                    proj(xRi, y0, z0),
                    proj(xLi, y0, z0),
                    proj(xL, yBi, z0),
                    proj(xL, yTi, z0),
                  ],
                  pal.front,
                  'y'
                );
              }

              if (pal.edgeHi) {
                line3D(xLi, y1, z0, xLi, y1, z1, pal.edgeHi);
                line3D(xLi, y1, z0, xRi, y1, z0, pal.edgeHi);
                if (pal.left) line3D(xL, yTi, z0, xL, yTi, z1, pal.edgeHi);
              }
              if (pal.edgeLo) {
                line3D(xRi, y1, z0, xRi, y1, z1, pal.edgeLo);
                if (pal.left) line3D(xL, yBi, z0, xL, yBi, z1, pal.edgeLo);
              }
            };

            const drawTube3D = (
              a: { cx: number; cy: number; rx: number; ry: number; z: number },
              b: { cx: number; cy: number; rx: number; ry: number; z: number },
              ramp: string[],
              segs = 14,
              capNear?: string,
              lightDir: [number, number, number] = [-0.36, 0.86, -0.35]
            ) => {
              const [lx, ly, lz] = lightDir;
              const faces: { pts: [number, number][]; depth: number; lum: number }[] = [];
              for (let i = 0; i < segs; i++) {
                const t0 = (i / segs) * Math.PI * 2;
                const t1 = ((i + 1) / segs) * Math.PI * 2;
                const tm = (t0 + t1) * 0.5;
                const nx = Math.cos(tm);
                const ny = Math.sin(tm);
                const mx = (a.cx + b.cx) * 0.5 + nx * (a.rx + b.rx) * 0.5;
                const my = (a.cy + b.cy) * 0.5 + ny * (a.ry + b.ry) * 0.5;
                const mz = (a.z + b.z) * 0.5;
                if (nx * -mx + ny * -my < -0.08) continue;

                const p0 = proj(a.cx + Math.cos(t0) * a.rx, a.cy + Math.sin(t0) * a.ry, a.z);
                const p1 = proj(a.cx + Math.cos(t1) * a.rx, a.cy + Math.sin(t1) * a.ry, a.z);
                const p2 = proj(b.cx + Math.cos(t1) * b.rx, b.cy + Math.sin(t1) * b.ry, b.z);
                const p3 = proj(b.cx + Math.cos(t0) * b.rx, b.cy + Math.sin(t0) * b.ry, b.z);
                const lum = Math.max(0, Math.min(1, (nx * lx + ny * ly - 0.1 * lz) * 0.52 + 0.50));
                faces.push({ pts: [p0, p1, p2, p3], depth: mx * mx + my * my + mz * mz, lum });
              }
              faces.sort((u, v) => v.depth - u.depth);
              const maxI = ramp.length - 1;
              for (const f of faces) {
                const scaled = f.lum * maxI;
                const i0 = Math.min(maxI, Math.floor(scaled));
                const i1 = Math.min(maxI, i0 + 1);
                const frac = scaled - i0;
                fillPolyFlat(f.pts, ramp[i0], frac > 0.32 && frac < 0.72 ? ramp[i1] : undefined);
              }
              if (capNear) {
                const capPts: [number, number][] = [];
                for (let i = 0; i < segs; i++) {
                  const t0 = (i / segs) * Math.PI * 2;
                  capPts.push(proj(a.cx + Math.cos(t0) * a.rx, a.cy + Math.sin(t0) * a.ry, a.z));
                }
                fillPolyFlat(capPts, capNear);
              }
            };

            const drawCurveTube = (
              p0: [number, number, number],
              p1: [number, number, number],
              p2: [number, number, number],
              r0: number,
              r2: number,
              steps: number,
              ramp: string[],
              opts?: {
                tipMaskOut?: Uint8Array;
                baseMaskOut?: Uint8Array;
                tipMaskStartT?: number;
                knuckleT?: number;
                knuckleSwell?: number;
                dipT?: number;
                dipSwell?: number;
                lightDir?: [number, number, number];
                addCrease?: boolean;
              }
            ) => {
              const tipMaskOut = opts?.tipMaskOut;
              const baseMaskOut = opts?.baseMaskOut;
              const tipMaskStartT = opts?.tipMaskStartT ?? 0.24;
              const knuckleT = opts?.knuckleT ?? 0.46;
              const knuckleSwell = opts?.knuckleSwell ?? 0.0036;
              const dipT = opts?.dipT ?? 0.78;
              const dipSwell = opts?.dipSwell ?? 0;
              const [ldx, ldy, ldz] = opts?.lightDir ?? [-0.38, 0.78, -0.50];

              const samplePos = (t: number): [number, number, number] => {
                const u = 1 - t;
                return [
                  u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0],
                  u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1],
                  u * u * p0[2] + 2 * u * t * p1[2] + t * t * p2[2],
                ];
              };
              const sampleTan = (t: number): [number, number, number] => {
                const tx = 2 * (1 - t) * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0]);
                const ty = 2 * (1 - t) * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]);
                const tz = 2 * (1 - t) * (p1[2] - p0[2]) + 2 * t * (p2[2] - p1[2]);
                const len = Math.hypot(tx, ty, tz) || 1;
                return [tx / len, ty / len, tz / len];
              };

              const ringSegs = 10;
              const faces: { pts: [number, number][]; depth: number; lum: number; isTip: boolean }[] = [];

              const frameAt = (t: number) => {
                const cPos = samplePos(t);
                const tan = sampleTan(t);
                let ux = 0, uy = 1, uz = 0;
                if (Math.abs(tan[1]) > 0.92) {
                  ux = 0; uy = 0; uz = 1;
                }
                let bx = tan[1] * uz - tan[2] * uy;
                let by = tan[2] * ux - tan[0] * uz;
                let bz = tan[0] * uy - tan[1] * ux;
                const bLen = Math.hypot(bx, by, bz) || 1;
                bx /= bLen; by /= bLen; bz /= bLen;
                const nx = by * tan[2] - bz * tan[1];
                const ny = bz * tan[0] - bx * tan[2];
                const nz = bx * tan[1] - by * tan[0];
                const kSwell = Math.exp(-Math.pow((t - knuckleT) / 0.16, 2)) * knuckleSwell;
                const dSwell = dipSwell > 0 ? Math.exp(-Math.pow((t - dipT) / 0.14, 2)) * dipSwell : 0;
                const r = r0 + (r2 - r0) * t + kSwell + dSwell;
                return { c: cPos, b: [bx, by, bz] as [number, number, number], n: [nx, ny, nz] as [number, number, number], r };
              };

              const rings = Array.from({ length: steps + 1 }, (_, i) => frameAt(i / steps));

              for (let si = 0; si < steps; si++) {
                const f0 = rings[si];
                const f1 = rings[si + 1];
                const tm = (si + 0.5) / steps;
                const kGlow =
                  Math.exp(-Math.pow((tm - knuckleT) / 0.15, 2)) * 0.18 +
                  (dipSwell > 0 ? Math.exp(-Math.pow((tm - dipT) / 0.13, 2)) * 0.10 : 0);
                for (let ri = 0; ri < ringSegs; ri++) {
                  const a0 = (ri / ringSegs) * Math.PI * 2;
                  const a1 = ((ri + 1) / ringSegs) * Math.PI * 2;
                  const am = (a0 + a1) * 0.5;
                  const ca0 = Math.cos(a0), sa0 = Math.sin(a0);
                  const ca1 = Math.cos(a1), sa1 = Math.sin(a1);
                  const cam = Math.cos(am), sam = Math.sin(am);

                  const nrmX = f0.b[0] * cam + f0.n[0] * sam;
                  const nrmY = f0.b[1] * cam + f0.n[1] * sam;
                  const nrmZ = f0.b[2] * cam + f0.n[2] * sam;
                  const mx = (f0.c[0] + f1.c[0]) * 0.5 + nrmX * (f0.r + f1.r) * 0.5;
                  const my = (f0.c[1] + f1.c[1]) * 0.5 + nrmY * (f0.r + f1.r) * 0.5;
                  const mz = (f0.c[2] + f1.c[2]) * 0.5 + nrmZ * (f0.r + f1.r) * 0.5;
                  if (nrmX * -mx + nrmY * -my + nrmZ * -mz < -0.06) continue;

                  const mk = (f: typeof f0, ca: number, sa: number) =>
                    proj(
                      f.c[0] + (f.b[0] * ca + f.n[0] * sa) * f.r,
                      f.c[1] + (f.b[1] * ca + f.n[1] * sa) * f.r,
                      f.c[2] + (f.b[2] * ca + f.n[2] * sa) * f.r
                    );
                  const lum = Math.max(0, Math.min(1, (nrmX * ldx + nrmY * ldy + nrmZ * ldz) * 0.48 + 0.46 + kGlow));
                  faces.push({
                    pts: [mk(f0, ca0, sa0), mk(f1, ca0, sa0), mk(f1, ca1, sa1), mk(f0, ca1, sa1)],
                    depth: mx * mx + my * my + mz * mz,
                    lum,
                    isTip: tm >= tipMaskStartT,
                  });
                }
              }

              faces.sort((u, v) => v.depth - u.depth);
              const maxI = ramp.length - 1;
              const prevMask = activeMask;
              for (const f of faces) {
                if (tipMaskOut || baseMaskOut) {
                  activeMask = f.isTip ? (tipMaskOut ?? null) : (baseMaskOut ?? null);
                }
                const scaled = f.lum * maxI;
                const i0 = Math.min(maxI, Math.floor(scaled));
                const i1 = Math.min(maxI, i0 + 1);
                const frac = scaled - i0;
                fillPolyFlat(f.pts, ramp[i0], frac > 0.34 && frac < 0.70 ? ramp[i1] : undefined);
              }

              if (tipMaskOut) activeMask = tipMaskOut;
              const tipPts: [number, number][] = [];
              for (let i = 0; i < 8; i++) {
                const a = (i / 8) * Math.PI * 2;
                tipPts.push(proj(p2[0] + Math.cos(a) * r2 * 0.85, p2[1] + Math.sin(a) * r2 * 0.88, p2[2] - r2 * 0.25));
              }
              fillPolyFlat(tipPts, ramp[Math.min(maxI, 3)], ramp[Math.min(maxI, 2)]);

              if (opts?.addCrease !== false) {
                const kPos = samplePos(knuckleT);
                const kA = proj(kPos[0] - 0.004, kPos[1] + 0.008, kPos[2] - 0.011);
                const kB = proj(kPos[0] + 0.005, kPos[1] + 0.005, kPos[2] - 0.011);
                drawLinePx(kA[0], kA[1], kB[0], kB[1], '#736c82');
                const crA = proj(kPos[0] + 0.003, kPos[1] + 0.001, kPos[2] - 0.012);
                const crB = proj(kPos[0] + 0.007, kPos[1] - 0.007, kPos[2] - 0.012);
                drawLinePx(crA[0], crA[1], crB[0], crB[1], '#14111a');
                if (dipSwell > 0) {
                  const dPos = samplePos(dipT);
                  const dp = proj(dPos[0], dPos[1] + 0.006, dPos[2] - 0.010);
                  setPx(Math.round(dp[0]), Math.round(dp[1]), hexRgb('#686175'));
                }
              }
              activeMask = prevMask;
            };

            const drawSeam3D = (
              x0: number, y0: number, z0: number,
              x1: number, y1: number, z1: number,
              dark = '#141c26',
              hi?: string
            ) => {
              const a = proj(x0, y0, z0);
              const b = proj(x1, y1, z1);
              drawLinePx(a[0], a[1], b[0], b[1], dark);
              if (hi) drawLinePx(a[0], a[1] + 1, b[0], b[1] + 1, hi);
            };

            const drawRivet3D = (x: number, y: number, z: number) => {
              const [rx, ry] = proj(x, y, z);
              const ix = Math.round(rx);
              const iy = Math.round(ry);
              setPx(ix, iy, hexRgb('#94a3b8'));
              setPx(ix + 1, iy, hexRgb('#64748b'));
              setPx(ix, iy + 1, hexRgb('#1e293b'));
            };

            const finish = () => {
              const prevMask = activeMask;
              activeMask = null;
              const ink = hexRgb('#0d1117');
              const mask = new Uint8Array(W * H);
              for (let i = 0; i < W * H; i++) mask[i] = buf[(i << 2) + 3] > 0 ? 1 : 0;
              for (let y = 1; y < H - 1; y++) {
                for (let x = 1; x < W - 1; x++) {
                  const i = y * W + x;
                  if (mask[i]) continue;
                  if (mask[i - 1] || mask[i + 1] || mask[i - W] || mask[i + W]) {
                    setPx(x, y, ink);
                  }
                }
              }
              activeMask = prevMask;
              g.putImageData(img, 0, 0);
              return c;
            };

            return {
              proj,
              newMask,
              setActiveMask,
              outlineMask,
              outlineMaskExcluding,
              drawLinePx,
              line3D,
              dot3D,
              fillPolyFlat,
              fillPoly,
              quad3D,
              quad3DFlat,
              drawBox,
              drawChamferedPrism,
              drawTube3D,
              drawCurveTube,
              drawSeam3D,
              drawRivet3D,
              finish,
            };
          };

          // Shared Hipfire Camera (264x160 -> 792x480 @ 3x)
          const P_CX = 0.255;
          const P_HAND_RAMP = ['#141218', '#221f28', '#332f3b', '#464150', '#5e586b'];
          const P_CUFF_RAMP = ['#24201a', '#3d3428', '#5c4b36', '#7d6444', '#a18258'];
          const P_STRAP_RAMP = ['#0b0b0f', '#141319', '#1e1c25'];

          const projHip = (x: number, y: number, z: number): [number, number] => [
            AL_VPX + (x / z) * AL_FOCAL,
            AL_VPY - (y / z) * AL_FOCAL,
          ];
          const makeMiniHipLeds = (slideBack: number) =>
            [0, 1, 2, 3, 4].map((pi) => {
              // 5 compact pips along the top-rear slide spine between rear sights and ejection port
              const z1 = 0.925 - pi * 0.028 + slideBack;
              const z0 = z1 - 0.019;
              const zMid = (z0 + z1) * 0.5;
              const q = (x0: number, x1: number, za: number, zb: number, y: number): [number, number][] => [
                projHip(x0, y, za),
                projHip(x0, y, zb),
                projHip(x1, y, zb),
                projHip(x1, y, za),
              ];
              return {
                bezel: q(P_CX - 0.016, P_CX + 0.016, z0 - 0.003, z1 + 0.003, -0.1468),
                full: q(P_CX - 0.012, P_CX + 0.012, z0, z1, -0.1464),
                half: q(P_CX - 0.012, P_CX + 0.012, zMid, z1, -0.1464),
                coreFull: q(P_CX - 0.007, P_CX + 0.007, z0 + 0.004, z1 - 0.004, -0.1462),
                coreHalf: q(P_CX - 0.007, P_CX + 0.007, zMid + 0.002, z1 - 0.003, -0.1462),
                center: projHip(P_CX, -0.1464, zMid) as [number, number],
              };
            });
          const emptyLedQuads: ReturnType<typeof makeMiniHipLeds> = [];

          const pistolMeta = {
            muzzle: projHip(P_CX, -0.186, 1.50) as [number, number],
            compPortL: projHip(P_CX - 0.044, -0.168, 1.42) as [number, number],
            compPortR: projHip(P_CX + 0.044, -0.168, 1.42) as [number, number],
            ejectionPort: projHip(P_CX + 0.022, -0.148, 1.02) as [number, number],
            ledQuads: makeMiniHipLeds(0),
            ledQuadsFire: makeMiniHipLeds(-0.11),
          };

          const buildPistolHip = (firing: boolean): HTMLCanvasElement => {
            const r = make3DPistolRaster(AL_W, AL_H, AL_VPX, AL_VPY, AL_FOCAL);
            const slideBack = firing ? -0.11 : 0;
            const cx = P_CX;

            // 1. Dark polymer pistol grip (mostly obscured by the combined 2-hand grip)
            r.quad3D(
              [cx - 0.042, -0.260, 0.74],
              [cx - 0.042, -0.260, 0.89],
              [cx - 0.038, -0.520, 0.71],
              [cx - 0.038, -0.520, 0.56],
              ['#253140', '#17202b', '#0d1218'],
              'y'
            );
            r.quad3D(
              [cx - 0.042, -0.260, 0.74],
              [cx + 0.042, -0.260, 0.74],
              [cx + 0.038, -0.520, 0.56],
              [cx - 0.038, -0.520, 0.56],
              ['#1c2531', '#111821', '#090d12'],
              'y'
            );

            // 2. Trigger guard & trigger
            r.drawBox(cx - 0.026, cx + 0.026, -0.312, -0.292, 0.86, 1.04, {
              top: ['#313e4f', '#202936'],
              left: ['#253140', '#141a22'],
            });
            r.drawBox(cx - 0.022, cx + 0.022, -0.296, -0.242, 1.00, 1.04, {
              left: ['#313e4f', '#17202b'],
            });
            r.line3D(cx - 0.012, -0.248, 0.94, cx - 0.012, -0.290, 0.91, '#94a3b8');

            // 3. Chunky lower receiver frame & under-barrel Picatinny rail
            r.drawChamferedPrism(cx, 0.052, -0.262, -0.214, 0.011, 0.010, 0.72, 1.44, {
              top: ['#313e4f', '#202936'],
              bevL: ['#3b4a5c', '#253140'],
              left: ['#253140', '#17202b', '#0d1218'],
              lowL: ['#141a22', '#0d1218'],
              front: ['#1b2430', '#0d1218'],
              edgeLo: '#090d12',
            });
            r.line3D(cx - 0.052, -0.264, 0.70, cx + 0.052, -0.264, 0.70, '#090d12');
            for (let z = 1.08; z <= 1.36; z += 0.085) {
              r.drawBox(cx - 0.044, cx + 0.044, -0.274, -0.258, z, z + 0.042, {
                left: ['#364557', '#17202b'],
                front: ['#202936', '#0d1218'],
              });
            }
            r.line3D(cx - 0.053, -0.228, 0.88, cx - 0.053, -0.228, 1.03, '#64768c');
            r.dot3D(cx - 0.053, -0.240, 1.12, '#8fa2b8');

            // 4. Copper-bronze industrial compensator collar at muzzle
            r.drawChamferedPrism(cx, 0.055, -0.224, -0.156, 0.013, 0.013, 1.36, 1.48, {
              top: firing ? ['#fef3c7', '#f2b179', '#bc5f29'] : ['#dc8243', '#bc5f29', '#94431a'],
              bevL: firing ? ['#ffffff', '#f2b179'] : ['#f2b179', '#bc5f29'],
              left: ['#94431a', '#6d2f12', '#471d0b'],
              lowL: ['#471d0b', '#2b1207'],
              edgeHi: '#f2b179',
              edgeLo: '#471d0b',
            });
            // Exposed stainless match barrel when slide blows back
            r.drawChamferedPrism(cx, 0.030, -0.214, -0.160, 0.008, 0.008, 1.02, 1.50, {
              top: firing ? ['#ffffff', '#fef3c7', '#cbd5e1'] : ['#8fa2b8', '#64768c'],
              bevL: firing ? ['#fef3c7', '#fbbf24'] : ['#b8cce0', '#64768c'],
              left: firing ? ['#f59e0b', '#64768c'] : ['#46566a', '#253140'],
              edgeHi: '#e2e8f0',
            });

            // 5. Heavy chamfered 8-facet upper slide (translates back on Z on fire)
            const sz0 = 0.72 + slideBack;
            const sz1 = 1.38 + slideBack;
            r.drawChamferedPrism(cx, 0.056, -0.218, -0.148, 0.015, 0.016, sz0, sz1, {
              top: firing ? ['#fef3c7', '#b0c4d8', '#64768c'] : ['#8fa2b8', '#64768c', '#46566a'],
              bevL: firing ? ['#ffffff', '#e2e8f0', '#94a3b8'] : ['#b8cce0', '#8fa2b8', '#64768c'],
              bevR: ['#364557', '#253140'],
              left: firing ? ['#64768c', '#46566a', '#253140'] : ['#4e6075', '#313e4f', '#1c2531'],
              lowL: ['#202936', '#141a22'],
              front: ['#313e4f', '#202936', '#141a22'],
              edgeHi: firing ? '#ffffff' : '#c8d8e8',
              edgeLo: '#090d12',
            });

            r.line3D(cx - 0.056, -0.218, sz0, cx - 0.056, -0.218, sz1, '#090d12');
            for (let i = 0; i < 6; i++) {
              const gz = sz0 + 0.055 + i * 0.036;
              r.line3D(cx - 0.057, -0.210, gz, cx - 0.057, -0.166, gz + 0.014, '#0d1218');
              r.line3D(cx - 0.057, -0.210, gz + 0.011, cx - 0.057, -0.166, gz + 0.025, '#7a8ea3');
            }
            for (let i = 0; i < 3; i++) {
              const gz = sz1 - 0.140 + i * 0.034;
              r.line3D(cx - 0.057, -0.208, gz, cx - 0.057, -0.168, gz + 0.012, '#0d1218');
              r.line3D(cx - 0.057, -0.208, gz + 0.010, cx - 0.057, -0.168, gz + 0.022, '#7a8ea3');
            }

            // Ejection port + brass extractor
            r.quad3D(
              [cx - 0.010, -0.147, sz0 + 0.36],
              [cx + 0.042, -0.147, sz0 + 0.36],
              [cx + 0.042, -0.147, sz0 + 0.21],
              [cx - 0.010, -0.147, sz0 + 0.21],
              firing ? ['#ffffff', '#fef3c7', '#f59e0b'] : ['#141a22', '#090d12'],
              'y'
            );
            r.line3D(cx + 0.040, -0.147, sz0 + 0.20, cx + 0.040, -0.147, sz0 + 0.37, '#dc8243');

            // Top-rear micro status pip
            r.quad3D(
              [cx - 0.016, -0.147, sz0 + 0.135],
              [cx + 0.016, -0.147, sz0 + 0.135],
              [cx + 0.016, -0.147, sz0 + 0.095],
              [cx - 0.016, -0.147, sz0 + 0.095],
              firing ? ['#fef3c7', '#f59e0b'] : ['#38bdf8', '#0284c7'],
              'y'
            );

            // 6. Rear U-Notch Iron Sights & Front Tritium Blade
            r.drawBox(cx - 0.038, cx - 0.016, -0.150, -0.131, sz0 + 0.012, sz0 + 0.062, {
              top: ['#64768c', '#46566a'],
              left: ['#313e4f', '#202936'],
              front: ['#253140', '#141a22'],
            });
            r.drawBox(cx + 0.016, cx + 0.038, -0.150, -0.131, sz0 + 0.012, sz0 + 0.062, {
              top: ['#64768c', '#46566a'],
              front: ['#253140', '#141a22'],
            });
            r.dot3D(cx - 0.027, -0.140, sz0 + 0.011, '#fef3c7');
            r.dot3D(cx + 0.027, -0.140, sz0 + 0.011, '#fef3c7');

            r.drawBox(cx - 0.010, cx + 0.010, -0.150, -0.129, sz1 - 0.052, sz1 - 0.014, {
              top: ['#e0f2fe', '#38bdf8'],
              left: ['#46566a', '#253140'],
              front: ['#bae6fd', '#0284c7'],
            });

            // 7. RETRO FPS FRAMING: clean right forearm, bronze cuff, and high gloved backstrap grip
            const rightArmMask = r.newMask();
            r.setActiveMask(rightArmMask);
            r.drawTube3D(
              { cx: cx + 0.255, cy: -0.525, rx: 0.090, ry: 0.080, z: 0.34 },
              { cx: cx + 0.132, cy: -0.402, rx: 0.068, ry: 0.060, z: 0.52 },
              P_HAND_RAMP,
              16
            );
            r.drawTube3D(
              { cx: cx + 0.132, cy: -0.402, rx: 0.069, ry: 0.061, z: 0.518 },
              { cx: cx + 0.104, cy: -0.376, rx: 0.056, ry: 0.050, z: 0.595 },
              P_CUFF_RAMP,
              14
            );
            r.outlineMask(rightArmMask, '#0d1117');

            const rightHandMask = r.newMask();
            r.setActiveMask(rightHandMask);
            r.drawTube3D(
              { cx: cx + 0.104, cy: -0.376, rx: 0.044, ry: 0.040, z: 0.592 },
              { cx: cx + 0.080, cy: -0.354, rx: 0.044, ry: 0.042, z: 0.635 },
              P_HAND_RAMP,
              12
            );
            r.drawTube3D(
              { cx: cx + 0.096, cy: -0.368, rx: 0.044, ry: 0.040, z: 0.604 },
              { cx: cx + 0.088, cy: -0.362, rx: 0.042, ry: 0.039, z: 0.624 },
              P_STRAP_RAMP,
              12
            );
            r.drawTube3D(
              { cx: cx + 0.080, cy: -0.354, rx: 0.046, ry: 0.044, z: 0.633 },
              { cx: cx + 0.032, cy: -0.322, rx: 0.058, ry: 0.056, z: 0.685 },
              P_HAND_RAMP,
              14
            );
            r.drawTube3D(
              { cx: cx + 0.032, cy: -0.322, rx: 0.058, ry: 0.056, z: 0.683 },
              { cx: cx - 0.018, cy: -0.304, rx: 0.052, ry: 0.056, z: 0.728 },
              P_HAND_RAMP,
              14
            );
            r.outlineMaskExcluding(rightHandMask, rightArmMask, '#0d1117');

            // Single clean thumb tucked along the left frame shelf
            const thumbTip = r.newMask();
            const thumbBase = r.newMask();
            r.drawCurveTube(
              [cx - 0.014, -0.292, 0.715],
              [cx - 0.052, -0.270, 0.785],
              [cx - 0.058, -0.264, 0.875],
              0.020,
              0.0135,
              10,
              P_HAND_RAMP,
              { tipMaskOut: thumbTip, baseMaskOut: thumbBase, tipMaskStartT: 0.28, knuckleT: 0.50, knuckleSwell: 0.0030 }
            );
            r.outlineMaskExcluding(thumbTip, thumbBase, '#0d1117');
            r.setActiveMask(null);

            return r.finish();
          };

          const buildPistolAds = (firing: boolean): HTMLCanvasElement => {
            // VPY = 24 aligns y = 0 directly with screen center Y = 360 when adsRestTop = 288 (288 + 24*3 = 360)
            const r = make3DPistolRaster(240, 150, 120, 24, 250);
            const slideBack = firing ? -0.11 : 0;

            // 1. Dark polymer pistol grip (will be wrapped/obscured by the right hand & cupped left hand)
            r.quad3D(
              [-0.052, -0.150, 0.70],
              [0.052, -0.150, 0.70],
              [0.056, -0.365, 0.60],
              [-0.056, -0.365, 0.60],
              ['#253140', '#18212c', '#0e141c'],
              'y'
            );

            // 2. Curved beavertail & lower frame shelf
            r.drawChamferedPrism(0, 0.074, -0.156, -0.106, 0.015, 0.014, 0.70, 1.38, {
              top: ['#364557', '#253140', '#17202b'],
              bevL: ['#46566a', '#253140'],
              bevR: ['#364557', '#1c2531'],
              left: ['#253140', '#141a22'],
              right: ['#202936', '#141a22'],
              front: ['#2b3847', '#1b2430', '#10161e'],
              edgeHi: '#64768c',
              edgeLo: '#090d12',
            });

            // 3. Copper compensator collar framing the far muzzle
            r.drawChamferedPrism(0, 0.082, -0.110, -0.026, 0.020, 0.018, 1.34, 1.46, {
              top: firing ? ['#fef3c7', '#f2b179'] : ['#dc8243', '#94431a'],
              bevL: ['#f2b179', '#bc5f29'],
              bevR: ['#bc5f29', '#6d2f12'],
              left: ['#94431a', '#471d0b'],
              right: ['#6d2f12', '#471d0b'],
              edgeHi: '#f2b179',
            });

            // 4. Chunky 8-facet chamfered slide receding down the center sightline
            const sz0 = 0.72 + slideBack;
            const sz1 = 1.38 + slideBack;
            r.drawChamferedPrism(0, 0.086, -0.112, -0.024, 0.022, 0.020, sz0, sz1, {
              top: firing ? ['#fef3c7', '#b0c4d8', '#64768c'] : ['#8fa2b8', '#64768c', '#3b4a5c'],
              bevL: firing ? ['#ffffff', '#cbd5e1', '#64768c'] : ['#b0c4d8', '#7a8ea3', '#46566a'],
              bevR: firing ? ['#e2e8f0', '#94a3b8', '#46566a'] : ['#64768c', '#46566a', '#253140'],
              left: ['#364557', '#202936', '#141a22'],
              right: ['#2b3847', '#1a232e', '#10161e'],
              front: ['#364557', '#253140', '#18212c'],
              edgeHi: firing ? '#ffffff' : '#c8d8e8',
              edgeLo: '#090d12',
            });

            // Clean recessed striker backplate with subtle vertical serrations
            r.drawBox(-0.034, 0.034, -0.092, -0.040, sz0 - 0.003, sz0 + 0.018, {
              front: ['#1b2430', '#10161e'],
            });
            r.line3D(-0.034, -0.040, sz0 - 0.003, 0.034, -0.040, sz0 - 0.003, '#64768c');
            r.line3D(-0.034, -0.092, sz0 - 0.003, 0.034, -0.092, sz0 - 0.003, '#090d12');
            for (let gx = -0.022; gx <= 0.022; gx += 0.011) {
              r.line3D(gx, -0.086, sz0 - 0.003, gx, -0.046, sz0 - 0.003, '#0d1218');
            }

            // Brass extractor glint on right top-bevel
            r.line3D(0.060, -0.025, sz0 + 0.18, 0.060, -0.025, sz0 + 0.40, '#dc8243');

            // 5. Front sight post dead-center on screen crosshair (y = 0 -> screen Y = 360)
            r.drawBox(-0.012, 0.012, -0.026, 0.006, sz1 - 0.075, sz1 - 0.015, {
              top: ['#b8cce0', '#64768c'],
              front: ['#364557', '#1b2430'],
            });
            r.drawBox(-0.006, 0.006, -0.005, 0.003, sz1 - 0.078, sz1 - 0.068, {
              front: ['#ffffff', '#38bdf8'],
            });

            // 6. Crisp Rear U-Notch sight ears with tight profile & amber tritium dots
            for (const side of [-1, 1] as (-1 | 1)[]) {
              const x0 = side < 0 ? -0.064 : 0.026;
              const x1 = side < 0 ? -0.026 : 0.064;
              r.drawBox(x0, x1, -0.026, 0.002, sz0 + 0.006, sz0 + 0.062, {
                top: ['#64768c', '#46566a'],
                left: side > 0 ? ['#46566a', '#253140'] : ['#313e4f', '#17202b'],
                right: side < 0 ? ['#46566a', '#253140'] : ['#313e4f', '#17202b'],
                front: ['#2b3847', '#1a232e', '#10161e'],
              });
              r.line3D(x0, 0.002, sz0 + 0.006, x1, 0.002, sz0 + 0.006, '#94a3b8');
              const dx = side < 0 ? -0.045 : 0.045;
              r.drawBox(dx - 0.006, dx + 0.006, -0.013, -0.005, sz0 + 0.004, sz0 + 0.010, {
                front: ['#fef3c7', '#f59e0b'],
              });
            }

            // 7. RETRO ADS FRAMING: clean cupped palms & cuffs cropped by bottom edge
            const leftArmMask = r.newMask();
            r.setActiveMask(leftArmMask);
            r.drawTube3D(
              { cx: -0.340, cy: -0.540, rx: 0.090, ry: 0.080, z: 0.36 },
              { cx: -0.168, cy: -0.335, rx: 0.066, ry: 0.058, z: 0.54 },
              P_HAND_RAMP,
              14
            );
            r.drawTube3D(
              { cx: -0.168, cy: -0.335, rx: 0.067, ry: 0.059, z: 0.538 },
              { cx: -0.132, cy: -0.288, rx: 0.056, ry: 0.050, z: 0.605 },
              P_CUFF_RAMP,
              14
            );
            r.outlineMask(leftArmMask, '#0d1117');

            const rightArmMask = r.newMask();
            r.setActiveMask(rightArmMask);
            r.drawTube3D(
              { cx: 0.340, cy: -0.540, rx: 0.090, ry: 0.080, z: 0.36 },
              { cx: 0.168, cy: -0.335, rx: 0.066, ry: 0.058, z: 0.54 },
              P_HAND_RAMP,
              14
            );
            r.drawTube3D(
              { cx: 0.168, cy: -0.335, rx: 0.067, ry: 0.059, z: 0.538 },
              { cx: 0.132, cy: -0.288, rx: 0.056, ry: 0.050, z: 0.605 },
              P_CUFF_RAMP,
              14
            );
            r.outlineMask(rightArmMask, '#0d1117');

            // Right hand wrapping cleanly across the backstrap
            const rightHandMask = r.newMask();
            r.setActiveMask(rightHandMask);
            r.drawTube3D(
              { cx: 0.132, cy: -0.288, rx: 0.046, ry: 0.042, z: 0.602 },
              { cx: 0.052, cy: -0.236, rx: 0.060, ry: 0.060, z: 0.650 },
              P_HAND_RAMP,
              14
            );
            r.drawTube3D(
              { cx: 0.052, cy: -0.236, rx: 0.060, ry: 0.060, z: 0.648 },
              { cx: -0.022, cy: -0.228, rx: 0.058, ry: 0.062, z: 0.668 },
              P_HAND_RAMP,
              14
            );
            r.outlineMaskExcluding(rightHandMask, rightArmMask, '#0d1117');

            // Left support hand cupping cleanly along the left side of the grip
            const leftHandMask = r.newMask();
            r.setActiveMask(leftHandMask);
            r.drawTube3D(
              { cx: -0.132, cy: -0.288, rx: 0.046, ry: 0.042, z: 0.602 },
              { cx: -0.078, cy: -0.244, rx: 0.058, ry: 0.058, z: 0.648 },
              P_HAND_RAMP,
              14
            );
            r.drawTube3D(
              { cx: -0.078, cy: -0.244, rx: 0.058, ry: 0.058, z: 0.646 },
              { cx: -0.036, cy: -0.268, rx: 0.054, ry: 0.054, z: 0.654 },
              P_HAND_RAMP,
              14
            );
            r.outlineMaskExcluding(leftHandMask, leftArmMask, '#0d1117');
            r.setActiveMask(null);

            return r.finish();
          };

          const buildPistolRearSight = (): HTMLCanvasElement => {
            const c = document.createElement('canvas');
            c.width = AL_W;
            c.height = AL_H;
            return c;
          };

          const buildPistolAdsRearSight = (): HTMLCanvasElement => {
            const c = document.createElement('canvas');
            c.width = 240;
            c.height = 150;
            return c;
          };

          const projAdsMeta = (x: number, y: number, z: number): [number, number] => [
            120 + (x / z) * 250,
            24 - (y / z) * 250,
          ];

          const pistolAdsMeta = {
            muzzle: projAdsMeta(0, -0.024, 1.46) as [number, number],
            compPortL: projAdsMeta(-0.056, -0.026, 1.40) as [number, number],
            compPortR: projAdsMeta(0.056, -0.026, 1.40) as [number, number],
            ejectionPort: projAdsMeta(0.048, -0.024, 1.02) as [number, number],
            ledQuads: emptyLedQuads,
            ledQuadsFire: emptyLedQuads,
          };

          const loadPistolPngInto = (
            target: HTMLCanvasElement,
            url: string,
            mode: 'hip' | 'ads',
            rearSightTarget?: HTMLCanvasElement
          ) => {
            if (typeof Image === 'undefined') return;
            const img = new Image();
            img.onload = () => {
              if (mode === 'ads') {
                if (target.width !== 384) target.width = 384;
                if (target.height !== 240) target.height = 240;
              }
              const tw = target.width;
              const th = target.height;
              const ctx = target.getContext('2d');
              if (!ctx) return;
              ctx.imageSmoothingEnabled = false;
              ctx.clearRect(0, 0, tw, th);
              ctx.drawImage(img, 0, 0, tw, th);

              // Strip exterior white background via corner flood-fill (preserves white muzzle-flash core)
              const id = ctx.getImageData(0, 0, tw, th);
              const d = id.data;
              const isWhiteBg = (idx: number) => {
                const o = idx << 2;
                return d[o + 3] > 0 && d[o] >= 246 && d[o + 1] >= 246 && d[o + 2] >= 246;
              };
              const visited = new Uint8Array(tw * th);
              const queue: number[] = [];
              const seed = (x: number, y: number) => {
                if (x < 0 || x >= tw || y < 0 || y >= th) return;
                const idx = y * tw + x;
                if (!visited[idx] && isWhiteBg(idx)) {
                  visited[idx] = 1;
                  queue.push(idx);
                }
              };
              for (let x = 0; x < tw; x++) {
                seed(x, 0);
                seed(x, th - 1);
              }
              for (let y = 0; y < th; y++) {
                seed(0, y);
                seed(tw - 1, y);
              }
              for (let head = 0; head < queue.length; head++) {
                const idx = queue[head];
                d[(idx << 2) + 3] = 0;
                const x = idx % tw;
                const y = (idx - x) / tw;
                if (x > 0) seed(x - 1, y);
                if (x + 1 < tw) seed(x + 1, y);
                if (y > 0) seed(x, y - 1);
                if (y + 1 < th) seed(x, y + 1);
              }

              ctx.putImageData(id, 0, 0);

              if (mode === 'hip' && url.includes('hip_idle')) {
                pistolMeta.muzzle = [56, 34.5];
                pistolMeta.compPortL = [57, 32];
                pistolMeta.compPortR = [62, 31];
                pistolMeta.ejectionPort = [86, 41];

                // 5 perspective-aligned ammo pips seated dead-center along the slide's 1-pt sightline
                const pipCount = 5;
                const yStart = 44.2;
                const yEnd = 51.4;
                const persp = (t: number) => t * (0.88 + 0.12 * t);
                const yAt = (t: number) => yStart + (yEnd - yStart) * persp(t);
                const xCenterAt = (y: number) => 88.5 + (y - 44.0) * 1.868;
                const hwAt = (y: number) => 2.45 * ((y - 8) / 36);
                const slideQuad = (ya: number, yb: number, wScale: number): [number, number][] => {
                  const ca = xCenterAt(ya);
                  const cb = xCenterAt(yb);
                  const wa = hwAt(ya) * wScale;
                  const wb = hwAt(yb) * wScale;
                  return [
                    [ca - wa, ya],
                    [cb - wb, yb],
                    [cb + wb, yb],
                    [ca + wa, ya],
                  ];
                };
                pistolMeta.ledQuads = Array.from({ length: pipCount }, (_, i) => {
                  const t0 = i / pipCount;
                  const t1 = (i + 0.72) / pipCount;
                  const tMid = (t0 + t1) * 0.5;
                  const y0 = yAt(t0);
                  const y1 = yAt(t1);
                  const yM = yAt(tMid);
                  return {
                    bezel: slideQuad(y0 - 0.18, y1 + 0.18, 1.14),
                    full: slideQuad(y0, y1, 1.0),
                    // Keep FRONT half (y0..yM) lit so the bar drains monotonically rear-to-front
                    half: slideQuad(y0, yM, 1.0),
                    coreFull: slideQuad(y0 + (y1 - y0) * 0.22, y1 - (y1 - y0) * 0.22, 0.56),
                    coreHalf: slideQuad(y0 + (yM - y0) * 0.16, yM - (yM - y0) * 0.16, 0.56),
                    center: [xCenterAt(yM), yM] as [number, number],
                  };
                });
                pistolMeta.ledQuadsFire = pistolMeta.ledQuads;

                // Extract left & right rear iron sight ears so raised sight posts cleanly occlude LED edges
                if (rearSightTarget) {
                  const rCtx = rearSightTarget.getContext('2d');
                  if (rCtx) {
                    rCtx.clearRect(0, 0, rearSightTarget.width, rearSightTarget.height);
                    const rImg = rCtx.createImageData(tw, th);
                    const rd = rImg.data;
                    const copySightEar = (xMin: number, xMax: number, yMin: number, yMax: number, isLeftEar: boolean) => {
                      for (let y = yMin; y <= yMax; y++) {
                        for (let x = xMin; x <= xMax; x++) {
                          if (isLeftEar && x <= 89 && y >= 52) continue;
                          const o = (y * tw + x) << 2;
                          const a = d[o + 3];
                          if (a <= 128) continue;
                          const rr = d[o];
                          const gg = d[o + 1];
                          const bb = d[o + 2];
                          const lum = 0.299 * rr + 0.587 * gg + 0.114 * bb;
                          const isTritium = rr > 170 && gg > 165 && (rr - bb) > 20;
                          if (lum < 90 || isTritium) {
                            rd[o] = rr;
                            rd[o + 1] = gg;
                            rd[o + 2] = bb;
                            rd[o + 3] = a;
                          }
                        }
                      }
                    };
                    copySightEar(87, 97, 47, 54, true);
                    copySightEar(104, 115, 45, 54, false);
                    rCtx.putImageData(rImg, 0, 0);
                  }
                }
              } else if (mode === 'ads' && url.includes('ads_idle')) {
                pistolAdsMeta.muzzle = [192.0, 63.5];
                pistolAdsMeta.compPortL = [182.0, 64.5];
                pistolAdsMeta.compPortR = [202.0, 64.5];
                pistolAdsMeta.ejectionPort = [206.0, 66.0];
              }
            };
            img.src = url;
          };

                    const extraWeapons: Partial<Record<MegaWeaponId, { hipIdle: HTMLCanvasElement; hipFire: HTMLCanvasElement; adsIdle: HTMLCanvasElement; adsFire: HTMLCanvasElement; vent?: HTMLCanvasElement; overheat?: HTMLCanvasElement }>> = {};
          const loadExtraWeaponFrame = (url: string): HTMLCanvasElement => {
            const cv = document.createElement('canvas');
            cv.width = 480;
            cv.height = 320;
            if (typeof Image !== 'undefined') {
              const im = new Image();
              im.onload = () => {
                const c2 = cv.getContext('2d');
                if (!c2) return;
                c2.imageSmoothingEnabled = false;
                c2.clearRect(0, 0, cv.width, cv.height);
                c2.drawImage(im, 0, 0, cv.width, cv.height);
                cv.dataset.loaded = '1';
              };
              im.src = url;
            }
            return cv;
          };
          (Object.keys(WEAPON_DEFS) as MegaWeaponId[]).forEach((wid) => {
            const sp = WEAPON_DEFS[wid].sprites;
            if (!sp) return;
            extraWeapons[wid] = {
              hipIdle: loadExtraWeaponFrame(sp.hipIdle),
              hipFire: loadExtraWeaponFrame(sp.hipFire),
              adsIdle: loadExtraWeaponFrame(sp.adsIdle),
              adsFire: loadExtraWeaponFrame(sp.adsFire),
              vent: sp.vent ? loadExtraWeaponFrame(sp.vent) : undefined,
              overheat: sp.overheat ? loadExtraWeaponFrame(sp.overheat) : undefined,
            };
          });
          const pistolBundle = {
            pistolIdle: buildPistolHip(false),
            pistolFire: buildPistolHip(true),
            pistolRearSight: buildPistolRearSight(),
            pistolAdsIdle: buildPistolAds(false),
            pistolAdsFire: buildPistolAds(true),
            pistolAdsRearSight: buildPistolAdsRearSight(),
            pistolMeta,
            pistolAdsMeta,
            extraWeapons,
          };
          loadPistolPngInto(pistolBundle.pistolIdle, '/assets/weapons/pistol_hip_idle_px.png', 'hip', pistolBundle.pistolRearSight);
          loadPistolPngInto(pistolBundle.pistolFire, '/assets/weapons/pistol_hip_fire_px.png', 'hip');
          loadPistolPngInto(pistolBundle.pistolAdsIdle, '/assets/weapons/pistol_ads_idle_px.png', 'ads');
          loadPistolPngInto(pistolBundle.pistolAdsFire, '/assets/weapons/pistol_ads_fire_px.png', 'ads');
          if (typeof window !== 'undefined') {
            (window as unknown as Record<string, unknown>).__exportPistolPngs = () => {
              const items: [string, HTMLCanvasElement][] = [
                ['pistol_hip_idle.png', pistolBundle.pistolIdle],
                ['pistol_hip_fire.png', pistolBundle.pistolFire],
                ['pistol_ads_idle.png', pistolBundle.pistolAdsIdle],
                ['pistol_ads_fire.png', pistolBundle.pistolAdsFire],
              ];
              for (const [name, canvas] of items) {
                const a = document.createElement('a');
                a.download = name;
                a.href = canvas.toDataURL('image/png');
                a.click();
              }
            };
          }
          return pistolBundle;
        })(),
        specimenIdleRaw: makeRaw(48, 64, (g) => drawSpecimen(g, 'IDLE'), true),
        specimenAlertRaw: makeRaw(48, 64, (g) => drawSpecimen(g, 'ALERT'), true),
        specimenAlert2Raw: makeRaw(48, 64, (g) => drawSpecimen(g, 'ALERT2'), true),
        specimenTelegraphRaw: makeRaw(48, 64, (g) => drawSpecimen(g, 'TELEGRAPH'), true),
        specimenDeadRaw: makeRaw(48, 64, (g) => drawSpecimen(g, 'DEAD'), true),
        constructIdleRaw: makeRaw(48, 56, (g) => drawConstruct(g, 'IDLE'), true),
        constructAlertRaw: makeRaw(48, 56, (g) => drawConstruct(g, 'ALERT'), true),
        constructAlert2Raw: makeRaw(48, 56, (g) => drawConstruct(g, 'ALERT2'), true),
        constructTelegraphRaw: makeRaw(48, 56, (g) => drawConstruct(g, 'TELEGRAPH'), true),
        constructDeadRaw: makeRaw(48, 56, (g) => drawConstruct(g, 'DEAD'), true),
        cyborgWalkerIdleRaw: makeRaw(48, 64, (g) => drawCyborgWalker(g, 'IDLE'), true),
        cyborgWalkerAlertRaw: makeRaw(48, 64, (g) => drawCyborgWalker(g, 'ALERT'), true),
        cyborgWalkerAlert2Raw: makeRaw(48, 64, (g) => drawCyborgWalker(g, 'ALERT2'), true),
        cyborgWalkerTelegraphRaw: makeRaw(48, 64, (g) => drawCyborgWalker(g, 'TELEGRAPH'), true),
        cyborgWalkerDeadRaw: makeRaw(48, 64, (g) => drawCyborgWalker(g, 'DEAD'), true),
        cyborgHoundIdleRaw: makeRaw(48, 40, (g) => drawCyborgHound(g, 'IDLE'), true),
        cyborgHoundAlertRaw: makeRaw(48, 40, (g) => drawCyborgHound(g, 'ALERT'), true),
        cyborgHoundAlert2Raw: makeRaw(48, 40, (g) => drawCyborgHound(g, 'ALERT2'), true),
        cyborgHoundTelegraphRaw: makeRaw(48, 40, (g) => drawCyborgHound(g, 'TELEGRAPH'), true),
        cyborgHoundDeadRaw: makeRaw(48, 40, (g) => drawCyborgHound(g, 'DEAD'), true),
        cyborgHeavyIdleRaw: makeRaw(56, 72, (g) => drawCyborgHeavy(g, 'IDLE'), true),
        cyborgHeavyAlertRaw: makeRaw(56, 72, (g) => drawCyborgHeavy(g, 'ALERT'), true),
        cyborgHeavyAlert2Raw: makeRaw(56, 72, (g) => drawCyborgHeavy(g, 'ALERT2'), true),
        cyborgHeavyTelegraphRaw: makeRaw(56, 72, (g) => drawCyborgHeavy(g, 'TELEGRAPH'), true),
        cyborgHeavyDeadRaw: makeRaw(56, 72, (g) => drawCyborgHeavy(g, 'DEAD'), true),
        firewallStage1Raw,
        firewallStage2Raw,
        firewallStage3Raw,
        firewallShieldRaw,
        firewallWaveRaw,
        pistolSlugRaw: makeRaw(24, 24, (g) => {
          // Crisp faceted hot-amber/white ballistic tracer core with ionized spark wings
          g.fillStyle = '#b45309';
          g.fillRect(2, 11, 20, 2);
          g.fillRect(11, 2, 2, 20);
          g.fillStyle = '#f59e0b';
          g.fillRect(5, 9, 14, 6);
          g.fillRect(9, 5, 6, 14);
          g.fillRect(6, 7, 12, 10);
          g.fillStyle = '#fde68a';
          g.fillRect(8, 8, 8, 8);
          g.fillRect(7, 10, 10, 4);
          g.fillRect(10, 7, 4, 10);
          g.fillStyle = '#ffffff';
          g.fillRect(10, 10, 4, 4);
          g.fillRect(9, 11, 6, 2);
          g.fillRect(11, 9, 2, 6);
        }, false),
        voltSlugRaw: makeRaw(24, 24, (g) => {
          g.fillStyle = '#0891b2'; g.fillRect(3, 10, 18, 4); g.fillRect(10, 3, 4, 18);
          g.fillStyle = '#22d3ee'; g.fillRect(6, 8, 12, 8); g.fillRect(8, 6, 8, 12);
          g.fillStyle = '#cffafe'; g.fillRect(8, 9, 8, 6); g.fillRect(9, 8, 6, 8);
          g.fillStyle = '#ffffff'; g.fillRect(10, 10, 4, 4);
        }, false),
        railSlugRaw: makeRaw(28, 28, (g) => {
          g.fillStyle = '#b45309'; g.fillRect(2, 12, 24, 4); g.fillRect(12, 2, 4, 24);
          g.fillStyle = '#f59e0b'; g.fillRect(5, 9, 18, 10); g.fillRect(9, 5, 10, 18);
          g.fillStyle = '#fde68a'; g.fillRect(8, 8, 12, 12);
          g.fillStyle = '#ffffff'; g.fillRect(11, 11, 6, 6);
        }, false),
        defragPelletRaw: makeRaw(20, 20, (g) => {
          g.fillStyle = '#c2410c'; g.fillRect(4, 7, 12, 6); g.fillRect(7, 4, 6, 12);
          g.fillStyle = '#f97316'; g.fillRect(5, 6, 10, 8); g.fillRect(6, 5, 8, 10);
          g.fillStyle = '#fed7aa'; g.fillRect(7, 7, 6, 6);
          g.fillStyle = '#ffffff'; g.fillRect(8, 8, 4, 4);
        }, false),
                edisonEmpRaw: makeRaw(28, 28, (g) => {
          g.fillStyle = '#7f1d1d'; g.fillRect(2, 10, 24, 8); g.fillRect(10, 2, 8, 24); g.fillRect(5, 5, 18, 18);
          g.fillStyle = '#dc2626'; g.fillRect(5, 8, 18, 12); g.fillRect(8, 5, 12, 18);
          g.fillStyle = '#ef4444'; g.fillRect(8, 8, 12, 12);
          g.fillStyle = '#fecaca'; g.fillRect(10, 10, 8, 8);
          g.fillStyle = '#ffffff'; g.fillRect(12, 12, 4, 4);
        }, false),
        arcBoltRaw: makeRaw(32, 32, (g) => {
          // Wide ionized plasma field & jagged electric corona tendrils
          g.fillStyle = '#0369a1';
          g.fillRect(2, 14, 28, 4);
          g.fillRect(14, 2, 4, 28);
          g.fillRect(5, 8, 22, 16);
          g.fillRect(8, 5, 16, 22);
          // Crackling diagonal discharge spurs
          g.fillStyle = '#0284c7';
          g.fillRect(4, 4, 4, 3);
          g.fillRect(24, 5, 4, 3);
          g.fillRect(5, 24, 3, 4);
          g.fillRect(23, 24, 4, 3);
          g.fillRect(7, 7, 18, 18);
          // Superheated cyan plasma body
          g.fillStyle = '#38bdf8';
          g.fillRect(8, 10, 16, 12);
          g.fillRect(10, 8, 12, 16);
          g.fillRect(3, 15, 26, 2);
          g.fillRect(15, 3, 2, 26);
          // Blinding inner plasma halo
          g.fillStyle = '#bae6fd';
          g.fillRect(10, 11, 12, 10);
          g.fillRect(11, 10, 10, 12);
          // Incandescent white-hot core
          g.fillStyle = '#ffffff';
          g.fillRect(12, 12, 8, 8);
          g.fillRect(11, 14, 10, 4);
          g.fillRect(14, 11, 4, 10);
        }),
        arcSparkRaw: makeRaw(32, 32, (g) => {
          // Violent plasma detonation ring & forked electrical arcs
          g.fillStyle = '#0284c7';
          g.fillRect(0, 14, 32, 4);
          g.fillRect(14, 0, 4, 32);
          g.fillRect(4, 4, 5, 5);
          g.fillRect(23, 4, 5, 5);
          g.fillRect(4, 23, 5, 5);
          g.fillRect(23, 23, 5, 5);
          g.fillStyle = '#38bdf8';
          g.fillRect(6, 9, 20, 14);
          g.fillRect(9, 6, 14, 20);
          g.fillRect(2, 15, 28, 2);
          g.fillRect(15, 2, 2, 28);
          g.fillStyle = '#e0f2fe';
          g.fillRect(9, 10, 14, 12);
          g.fillRect(10, 9, 12, 14);
          g.fillStyle = '#ffffff';
          g.fillRect(12, 12, 8, 8);
        }),
        enemyPulseRaw: makeRaw(24, 24, (g) => {
          // Construct crackling crimson-orange/gold bio-plasma shock orb
          g.fillStyle = '#991b1b';
          g.fillRect(2, 11, 20, 2);
          g.fillRect(11, 2, 2, 20);
          g.fillRect(4, 4, 3, 3);
          g.fillRect(17, 4, 3, 3);
          g.fillRect(4, 17, 3, 3);
          g.fillRect(17, 17, 3, 3);
          g.fillStyle = '#ef4444';
          g.fillRect(6, 6, 12, 12);
          g.fillStyle = '#f59e0b';
          g.fillRect(7, 8, 10, 8);
          g.fillRect(8, 7, 8, 10);
          g.fillStyle = '#fef08a';
          g.fillRect(9, 9, 6, 6);
          g.fillStyle = '#ffffff';
          g.fillRect(10, 11, 4, 2);
          g.fillRect(11, 10, 2, 4);
        }),
        specimenBileRaw: makeRaw(20, 20, (g) => {
          // Specimen pressurized Venusian sulfur-acid spore glob
          g.fillStyle = '#3f6212';
          g.fillRect(2, 8, 3, 3);
          g.fillRect(15, 9, 3, 3);
          g.fillRect(8, 2, 3, 3);
          g.fillRect(5, 5, 10, 10);
          g.fillStyle = '#65a30d';
          g.fillRect(6, 6, 8, 8);
          g.fillStyle = '#eab308';
          g.fillRect(7, 7, 6, 6);
          g.fillStyle = '#fef08a';
          g.fillRect(8, 8, 4, 4);
        }),
      };
      if (typeof window !== 'undefined') {
        (window as unknown as Record<string, unknown>).__exportArcLancePngs = () => {
          const items: [string, HTMLCanvasElement][] = [
            ['arclance_hip_idle.png', arcLanceBundle.arcLanceIdle],
            ['arclance_hip_fire.png', arcLanceBundle.arcLanceFire],
            ['arclance_ads_idle.png', arcLanceBundle.arcLanceAdsIdle],
            ['arclance_ads_fire.png', arcLanceBundle.arcLanceAdsFire],
            ['arclance_ads_rear_sight.png', arcLanceBundle.arcLanceAdsRearSight],
          ];
          for (const [name, canvas] of items) {
            const a = document.createElement('a');
            a.download = name;
            a.href = canvas.toDataURL('image/png');
            a.click();
          }
        };
      }
      const clearCanvas = (c: HTMLCanvasElement) => {
        const ctx = c.getContext('2d');
        if (ctx) ctx.clearRect(0, 0, c.width, c.height);
      };
      const loadArcPngInto = (target: HTMLCanvasElement, url: string, mode: 'hip' | 'ads') => {
        if (typeof Image === 'undefined') return;
        const img = new Image();
        img.onload = () => {
          const sw = img.naturalWidth || img.width;
          const sh = img.naturalHeight || img.height;
          const baseW = (target as HTMLCanvasElement & { __baseW?: number }).__baseW || target.width;
          const baseH = (target as HTMLCanvasElement & { __baseH?: number }).__baseH || target.height;
          (target as HTMLCanvasElement & { __baseW?: number }).__baseW = baseW;
          (target as HTMLCanvasElement & { __baseH?: number }).__baseH = baseH;
          if (mode === 'ads') {
            target.width = sw;
            target.height = sh;
            (target as HTMLCanvasElement & { __nativeAds?: boolean }).__nativeAds = true;
          } else if (sh > baseH * 1.1 && target.width === baseW) {
            target.width = baseW * 2;
            target.height = baseH * 2;
          }
          const tw = target.width;
          const th = target.height;

          // Work on source dimensions so we only resample ONCE into target (no warped double-nearest pixels)
          const srcCanvas = document.createElement('canvas');
          srcCanvas.width = sw;
          srcCanvas.height = sh;
          const sctx = srcCanvas.getContext('2d');
          if (!sctx) return;
          sctx.drawImage(img, 0, 0);

          const id = sctx.getImageData(0, 0, sw, sh);
          const d = id.data;
          const isWhiteBg = (idx: number) => {
            const o = idx << 2;
            return d[o + 3] > 0 && d[o] >= 246 && d[o + 1] >= 246 && d[o + 2] >= 246;
          };
          const visited = new Uint8Array(sw * sh);
          const queue: number[] = [];
          const seed = (x: number, y: number) => {
            const idx = y * sw + x;
            if (!visited[idx] && isWhiteBg(idx)) {
              visited[idx] = 1;
              queue.push(idx);
            }
          };
          for (let x = 0; x < sw; x++) {
            seed(x, 0);
            seed(x, sh - 1);
          }
          for (let y = 0; y < sh; y++) {
            seed(0, y);
            seed(sw - 1, y);
          }
          for (let head = 0; head < queue.length; head++) {
            const idx = queue[head];
            d[(idx << 2) + 3] = 0;
            const x = idx % sw;
            const y = (idx - x) / sw;
            if (x > 0) seed(x - 1, y);
            if (x + 1 < sw) seed(x + 1, y);
            if (y > 0) seed(x, y - 1);
            if (y + 1 < sh) seed(x, y + 1);
          }

          // Edge-preserving cool-steel checkerboard de-dither on ADS so sight/receiver metal matches Hip clarity
          if (mode === 'ads') {
            const lumAtBuf = (buf: Uint8ClampedArray, o: number) =>
              0.299 * buf[o] + 0.587 * buf[o + 1] + 0.114 * buf[o + 2];
            const isCoolSteel = (buf: Uint8ClampedArray, o: number) => {
              if (buf[o + 3] < 240) return false;
              const r = buf[o];
              const g = buf[o + 1];
              const b = buf[o + 2];
              const sat = Math.max(r, g, b) - Math.min(r, g, b);
              return b >= r + 4 && sat <= 52;
            };
            const gaussW = [1, 2, 1, 2, 4, 2, 1, 2, 1];
            for (let pass = 0; pass < 2; pass++) {
              const src = new Uint8ClampedArray(d);
              for (let y = 2; y < sh - 2; y++) {
                for (let x = 2; x < sw - 2; x++) {
                  const o = (y * sw + x) << 2;
                  if (!isCoolSteel(src, o)) continue;
                  const lc = lumAtBuf(src, o);
                  if (lc < 8 || lc > 118) continue;

                  let ok = true;
                  let lMin = 999;
                  let lMax = -1;
                  let sr = 0;
                  let sg = 0;
                  let sb = 0;
                  let wi = 0;
                  for (let dy = -1; dy <= 1; dy++) {
                    for (let dx = -1; dx <= 1; dx++) {
                      const no = ((y + dy) * sw + (x + dx)) << 2;
                      const na = src[no + 3];
                      const nr = src[no];
                      const ng = src[no + 1];
                      const nb = src[no + 2];
                      const nSat = Math.max(nr, ng, nb) - Math.min(nr, ng, nb);
                      const nl = lumAtBuf(src, no);
                      if (na < 240 || nSat > 64 || nl > 135 || nb < nr) {
                        ok = false;
                        break;
                      }
                      if (nl < lMin) lMin = nl;
                      if (nl > lMax) lMax = nl;
                      const w = gaussW[wi++];
                      sr += nr * w;
                      sg += ng * w;
                      sb += nb * w;
                    }
                    if (!ok) break;
                  }
                  if (!ok || lMax - lMin < 6 || lMax - lMin > 55) continue;

                  const lL = lumAtBuf(src, (y * sw + (x - 2)) << 2);
                  const lR = lumAtBuf(src, (y * sw + (x + 2)) << 2);
                  const lU = lumAtBuf(src, ((y - 2) * sw + x) << 2);
                  const lD = lumAtBuf(src, ((y + 2) * sw + x) << 2);
                  if (Math.abs(lL - lR) > 24 || Math.abs(lU - lD) > 24) continue;

                  d[o] = Math.round(sr / 16);
                  d[o + 1] = Math.round(sg / 16);
                  d[o + 2] = Math.round(sb / 16);
                }
              }
            }
          }
          sctx.putImageData(id, 0, 0);

          let minX = sw, minY = sh, maxX = 0, maxY = 0;
          for (let y = 0; y < sh; y++) {
            for (let x = 0; x < sw; x++) {
              if (d[((y * sw + x) << 2) + 3] > 16) {
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
              }
            }
          }

          const ctx = target.getContext('2d');
          if (!ctx) return;
          ctx.imageSmoothingEnabled = false;
          ctx.clearRect(0, 0, tw, th);
          if (maxX <= minX || maxY <= minY) {
            ctx.drawImage(srcCanvas, 0, 0, tw, th);
            return;
          }

          const isNative1to1 = sw === tw && sh === th;
          let scale = 1;
          let dx = 0;
          let dy = 0;
          let bw = sw;
          let bh = sh;
          let dw = tw;
          let dh = th;
          if (isNative1to1) {
            minX = 0;
            minY = 0;
            ctx.drawImage(srcCanvas, 0, 0);
          } else {
            bw = maxX - minX + 1;
            bh = maxY - minY + 1;
            scale =
              mode === 'hip'
                ? Math.min((tw * 0.96) / bw, (th * 0.96) / bh)
                : Math.min((tw * 0.98) / bw, (th * 1.06) / bh);
            dw = Math.round(bw * scale);
            dh = Math.round(bh * scale);

            dx = tw - dw;
            if (mode === 'ads') {
              const topBandEnd = Math.min(maxY, minY + Math.max(8, Math.round(bh * 0.18)));
              let sMinX = sw, sMaxX = 0;
              for (let y = minY; y <= topBandEnd; y++) {
                for (let x = minX; x <= maxX; x++) {
                  if (d[((y * sw + x) << 2) + 3] > 16) {
                    if (x < sMinX) sMinX = x;
                    if (x > sMaxX) sMaxX = x;
                  }
                }
              }
              const sightLocalCx = sMaxX > sMinX ? ((sMinX + sMaxX) * 0.5 - minX) * scale : dw * 0.5;
              dx = Math.round(tw * 0.5 - sightLocalCx);
            }
            dy = th - dh;
            ctx.drawImage(srcCanvas, minX, minY, bw, bh, dx, dy, dw, dh);
          }

          // Pixel-lock Arc-Lance overlays directly to the cropped PNG
          const mapPt = (nx: number, ny: number): [number, number] => [
            (nx * sw - minX) * scale + dx,
            (ny * sh - minY) * scale + dy,
          ];
          if (mode === 'hip' && url.includes('hip_idle')) {
            arcLanceMeta.prongL = mapPt(0.382, 0.312);
            arcLanceMeta.prongR = mapPt(0.425, 0.298);
            arcLanceMeta.muzzle = mapPt(0.404, 0.305);

            // 6 pixel-locked ammo pips seated dead-center on Picatinny rail teeth T0..T5 (528x320 ref).
            // Each tooth's flat top in arclance_hip_idle.png is an exact 2px-tall horizontal plate;
            // explicit per-tooth [xL, xR, y0, y1] bounds eliminate linear-slope drift, shear, and bottom-row gaps,
            // leaving the bright left corner bevel untouched and staying strictly clear of the rear sight (x=326).
            const pxPt = (px: number, py: number): [number, number] => mapPt(px / 528, py / 320);
            const rectQuad = (x0: number, x1: number, y0: number, y1: number): [number, number][] => [
              pxPt(x0, y0),
              pxPt(x0, y1),
              pxPt(x1, y1),
              pxPt(x1, y0),
            ];
            const toothBounds: [number, number, number, number][] = [
              [268.6, 283.4, 108.0, 110.0], // T0: flat [268..284] x [108..110)
              [275.8, 291.0, 112.0, 114.0], // T1: flat [275..292) x [112..114)
              [283.0, 300.0, 116.0, 118.0], // T2: flat [282..301) x [116..118)
              [290.8, 309.0, 120.0, 122.0], // T3: flat [290..310) x [120..122)
              [299.0, 317.2, 124.0, 126.0], // T4: flat [298..318) x [124..126)
              [307.2, 324.2, 129.0, 131.0], // T5: flat [306..325) x [129..131), clear of rear sight at x=326
            ];
            arcLanceMeta.ledQuads = toothBounds.map(([x0, x1, y0, y1]) => {
              const yMid = (y0 + y1) * 0.5;
              const h = y1 - y0;
              const w = x1 - x0;
              return {
                bezel: rectQuad(x0 - 0.5, x1 + 0.5, y0, y1),
                full: rectQuad(x0, x1, y0 + 0.1, y1 - 0.1),
                // Keep the FRONT half (y0..yMid) lit when half-drained so the bar shrinks monotonically rear-to-front
                half: rectQuad(x0, x1, y0 + 0.1, yMid),
                coreFull: rectQuad(x0 + w * 0.14, x1 - w * 0.14, y0 + h * 0.25, y1 - h * 0.25),
                coreHalf: rectQuad(x0 + w * 0.18, x1 - w * 0.18, y0 + h * 0.12, yMid - h * 0.10),
                center: pxPt((x0 + x1) * 0.5, yMid),
              };
            });

            // 5 upper-receiver side heat vents extracted pixel-exactly from the dark slot cutouts
            const ventSeeds: [number, number][] = [
              [0.498, 0.420],
              [0.524, 0.449],
              [0.552, 0.480],
              [0.580, 0.510],
              [0.608, 0.543],
            ];
            const lumAt = (x: number, y: number): number => {
              if (x < 0 || x >= sw || y < 0 || y >= sh) return 999;
              const o = (y * sw + x) << 2;
              if (d[o + 3] <= 128) return 999;
              return 0.299 * d[o] + 0.587 * d[o + 1] + 0.114 * d[o + 2];
            };
            const coreMask = new Uint8Array(sw * sh);
            const edgeMask = new Uint8Array(sw * sh);
            const ventCenters: [number, number][] = [];
            for (const [nx, ny] of ventSeeds) {
              const sx = Math.round(nx * sw);
              const sy = Math.round(ny * sh);
              if (lumAt(sx, sy) >= 72) {
                ventCenters.push(mapPt(nx, ny));
                continue;
              }
              const queueV: [number, number][] = [[sx, sy]];
              const cells: [number, number][] = [];
              coreMask[sy * sw + sx] = 1;
              let sumX = 0;
              let sumY = 0;
              for (let headV = 0; headV < queueV.length; headV++) {
                const [cx, cy] = queueV[headV];
                cells.push([cx, cy]);
                sumX += cx;
                sumY += cy;
                for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as [number, number][]) {
                  const x2 = cx + ox;
                  const y2 = cy + oy;
                  if (Math.abs(x2 - sx) <= 10 && Math.abs(y2 - sy) <= 9) {
                    const idx2 = y2 * sw + x2;
                    if (x2 >= 0 && x2 < sw && y2 >= 0 && y2 < sh && !coreMask[idx2] && lumAt(x2, y2) < 72) {
                      coreMask[idx2] = 1;
                      queueV.push([x2, y2]);
                    }
                  }
                }
              }
              for (const [cx, cy] of cells) {
                for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as [number, number][]) {
                  const nx2 = cx + ox;
                  const ny2 = cy + oy;
                  if (nx2 >= 0 && nx2 < sw && ny2 >= 0 && ny2 < sh && Math.abs(nx2 - sx) <= 11 && Math.abs(ny2 - sy) <= 10) {
                    const nIdx = ny2 * sw + nx2;
                    if (!coreMask[nIdx]) {
                      const lum = lumAt(nx2, ny2);
                      if (lum < 88) {
                        const alpha = Math.max(40, Math.min(220, Math.round(((88 - lum) / 16) * 210)));
                        if (alpha > edgeMask[nIdx]) edgeMask[nIdx] = alpha;
                      }
                    }
                  }
                }
              }
              ventCenters.push(
                cells.length > 0 ? mapPt(sumX / cells.length / sw, sumY / cells.length / sh) : mapPt(nx, ny)
              );
            }
            const innerMask = new Uint8Array(sw * sh);
            for (let y = 1; y < sh - 1; y++) {
              for (let x = 1; x < sw - 1; x++) {
                const idx = y * sw + x;
                if (coreMask[idx] && coreMask[idx - 1] && coreMask[idx + 1] && coreMask[idx - sw] && coreMask[idx + sw]) {
                  innerMask[idx] = 1;
                }
              }
            }
            const deepMask = new Uint8Array(sw * sh);
            for (let y = 1; y < sh - 1; y++) {
              for (let x = 1; x < sw - 1; x++) {
                const idx = y * sw + x;
                if (innerMask[idx] && innerMask[idx - 1] && innerMask[idx + 1] && innerMask[idx - sw] && innerMask[idx + sw]) {
                  deepMask[idx] = 1;
                }
              }
            }
            const bakeVentCanvas = (
              deepRgb: [number, number, number],
              innerRgb: [number, number, number],
              rimRgb: [number, number, number]
            ): HTMLCanvasElement => {
              const sc = document.createElement('canvas');
              sc.width = sw;
              sc.height = sh;
              const scCtx = sc.getContext('2d');
              const out = document.createElement('canvas');
              out.width = tw;
              out.height = th;
              const oCtx = out.getContext('2d');
              if (!scCtx || !oCtx) return out;
              const vImg = scCtx.createImageData(sw, sh);
              const vd = vImg.data;
              for (let idx = 0; idx < sw * sh; idx++) {
                const o = idx << 2;
                if (deepMask[idx]) {
                  vd[o] = deepRgb[0];
                  vd[o + 1] = deepRgb[1];
                  vd[o + 2] = deepRgb[2];
                  vd[o + 3] = 255;
                } else if (innerMask[idx]) {
                  vd[o] = innerRgb[0];
                  vd[o + 1] = innerRgb[1];
                  vd[o + 2] = innerRgb[2];
                  vd[o + 3] = 255;
                } else if (coreMask[idx]) {
                  vd[o] = rimRgb[0];
                  vd[o + 1] = rimRgb[1];
                  vd[o + 2] = rimRgb[2];
                  vd[o + 3] = 255;
                } else if (edgeMask[idx] > 0) {
                  vd[o] = rimRgb[0];
                  vd[o + 1] = rimRgb[1];
                  vd[o + 2] = rimRgb[2];
                  vd[o + 3] = edgeMask[idx];
                }
              }
              scCtx.putImageData(vImg, 0, 0);
              oCtx.imageSmoothingEnabled = false;
              if (isNative1to1) {
                oCtx.drawImage(sc, 0, 0);
              } else {
                oCtx.drawImage(sc, minX, minY, bw, bh, dx, dy, dw, dh);
              }
              return out;
            };
            arcLanceMeta.ventGlowHot = bakeVentCanvas([254, 240, 138], [251, 146, 60], [234, 88, 12]);
            arcLanceMeta.ventGlowWarn = bakeVentCanvas([254, 202, 202], [248, 113, 113], [220, 38, 38]);
            arcLanceMeta.ventQuads = [];
            arcLanceMeta.vents = ventCenters;
          } else if (mode === 'ads' && url.includes('ads_idle')) {
            arcLanceAdsMeta.prongL = mapPt(0.483, 0.486);
            arcLanceAdsMeta.prongR = mapPt(0.517, 0.486);
            arcLanceAdsMeta.muzzle = mapPt(0.499, 0.490);

            // 6 receding ammo LEDs seated inside the ADS U-notch rail channel
            const pipCount = 6;
            const yFront = 0.544;
            const yRear = 0.594;
            const persp = (t: number) => t * (0.82 + 0.18 * t);
            const yAt = (t: number) => yFront + (yRear - yFront) * persp(t);
            const hwAt = (t: number) => 0.012 + persp(t) * 0.0085;
            arcLanceAdsMeta.ledQuads = Array.from({ length: pipCount }, (_, i) => {
              const t0 = i / pipCount;
              const t1 = (i + 0.72) / pipCount;
              const tMid = (t0 + t1) * 0.5;
              const q = (a: number, b: number, wScale: number): [number, number][] => {
                const ya = yAt(a);
                const yb = yAt(b);
                const wa = hwAt(a) * wScale;
                const wb = hwAt(b) * wScale;
                return [
                  mapPt(0.5 - wa, ya),
                  mapPt(0.5 - wb, yb),
                  mapPt(0.5 + wb, yb),
                  mapPt(0.5 + wa, ya),
                ];
              };
              return {
                bezel: q(t0 - 0.012, t1 + 0.012, 1.16),
                full: q(t0, t1, 1.0),
                // Keep the FRONT/top half (t0..tMid) lit when half-drained so the bar shrinks monotonically
                half: q(t0, tMid, 1.0),
                coreFull: q(t0 + 0.012, t1 - 0.012, 0.58),
                coreHalf: q(t0 + 0.006, tMid - 0.006, 0.58),
                center: mapPt(0.5, yAt(tMid)),
              };
            });
          }
        };
        img.src = url;
      };
            loadArcPngInto(arcLanceBundle.arcLanceIdle, '/assets/weapons/arclance_hip_idle.png', 'hip');
      loadArcPngInto(arcLanceBundle.arcLanceFire, '/assets/weapons/arclance_hip_fire.png', 'hip');
      loadArcPngInto(arcLanceBundle.arcLanceAdsIdle, '/assets/weapons/arclance_ads_idle.png', 'ads');
      loadArcPngInto(arcLanceBundle.arcLanceAdsFire, '/assets/weapons/arclance_ads_fire.png', 'ads');
      clearCanvas(arcLanceBundle.arcLanceRearSight);
      clearCanvas(arcLanceBundle.arcLanceAdsRearSight);
      return arcLanceBundle;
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
    floorConduitRaw,
    megaVentRaw,
    cardMonumentRaw,
    obsBoothRaw,
    mysteryBoxRaw,
    dropMaxAmmoRaw,
    dropInstaKillRaw,
    dropDoublePointsRaw,
    dropNukeRaw,
    dropCarpenterRaw,
    perkVitalRaw,
    perkReloadRaw,
    perkOverdriveRaw,
    papMachineRaw,
    nachtRadioRaw,
    coopOperativeRaw,
    coopOperativeDownRaw,
    wepIconRaw,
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
    slatDist: new Float32Array(4),
    slatWallX: new Float32Array(4),
    slatPlanks: new Uint8Array(4),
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
  return buildStaticWallLightsFromParts(layout.grid, layout.scenery, layout.bulkheads, theme);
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
  attackMode?: 'MELEE' | 'SPIT';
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
  nachtBoxWeapon?: { weaponId: MegaWeaponId; phase: 'ROLLING' | 'READY'; lift: number } | null;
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
  const megaLanBase = theme.megaLanternStrength ?? 0.68;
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
    fogDensity = theme.megaFogDensity ?? 0.105;
  }
  const maxHits = theme.openSky && !theme.megastructure ? 3 : 1;
  const maxDdaSteps = layout.id === 'megastructure-07' || layout.id === 'megastructure-08' || layout.id === 'megastructure-09' ? 76 : theme.megastructure ? 52 : 42;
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
  };
  fc.activeLights = getLayerLightsForFrameModule(fc, activeBaseKey, camX, camY);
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
    }
  }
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

      for (let x = 0; x < BUF_W; x++) {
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
            const wGlow = (1 - mistFade * 0.75) * 0.55;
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
  const isS06FloorStrip =
    fc.layout.id === 'megastructure-06' && curH < -0.02 && curH > -0.15;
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
  const isS06Amber = isS06FloorStrip && fc.layout.megaLayerId === '06-AMBER';
  const s06StripPulse = isS06FloorStrip
    ? 0.78 + 0.22 * Math.sin(fc.t * (isS06Amber ? 5.2 : 2.6))
    : 1;
  const s06FhGrid = isS06FloorStrip ? fc.layout.floorH || null : null;
  const hDiff = curEyeZ - curH;
  const elevShade = curH < -0.5 ? 0.84 : curH > 0.5 ? 1.08 : 1.0;
  const curNumLights = curLights.length;
  let lr = 0;
  let lg = 0;
  let lb = 0;
  for (let y = yClipBottom; y >= yTop; y--) {
    const p = y - halfHBuf;
    const rowDist = p > 0.5 ? (hDiff * fc.projH) / p : 48;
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
    } else if (isS06FloorStrip && s06FhGrid) {
      const gx = Math.floor(fx);
      const gy = Math.floor(fy);
      const hasE = (s06FhGrid[gy]?.[gx + 1] ?? 0) < -0.02;
      const hasW = (s06FhGrid[gy]?.[gx - 1] ?? 0) < -0.02;
      const hasS = (s06FhGrid[gy + 1]?.[gx] ?? 0) < -0.02;
      const hasN = (s06FhGrid[gy - 1]?.[gx] ?? 0) < -0.02;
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
          // Emissive emergency strip core flush in the floor trench
          const dash = (((tx + ty) >> 3) & 3) !== 0 ? 1.0 : 0.72;
          tr = (isS06Amber ? 255 : 238) * s06StripPulse * dash;
          tg = (isS06Amber ? 172 : 66) * s06StripPulse * dash;
          tb = (isS06Amber ? 42 : 28) * s06StripPulse * dash;
          em = (isS06Amber ? 1.25 : 1.05) * s06StripPulse;
        } else {
          // Dark steel armored channel rail flanking the glowing strip
          tr = 24;
          tg = 28;
          tb = 34;
          em = 0;
        }
      } else {
        // Darkened recessed floor channel bed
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
    const rowDist = p > 0.5 ? (cDiff * fc.projH) / p : 48;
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
  else if (cell === 17) {
    if (fc.layout.id === 'mega-nacht-test') {
      if (wx === 25 && wy === 19) featTex = activeTexSet.nachtWallBuyVolt || activeTexSet.nachtWallBuy || null;
      else if (wx === 12 && wy === 16) featTex = activeTexSet.nachtWallBuyDefrag || activeTexSet.nachtWallBuy || null;
      else if (wx === 58 && wy === 19) featTex = activeTexSet.nachtWallBuyArc || activeTexSet.nachtWallBuy || null;
      else if (wx === 44 && wy === 19) featTex = activeTexSet.nachtWallBuyRail || activeTexSet.nachtWallBuy || null;
      else featTex = activeTexSet.nachtWallBuy || null;
    } else {
      featTex = activeTexSet.nachtWallBuy || null;
    }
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

  for (let y = drawStart; y <= drawEnd; y++) {
    const worldZ = curEyeZ - ((y - halfHBuf) * nextDist) / fc.projH;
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
    const dither = BAYER_4X4[(y & 3) * 4 + (i & 3)] * 0.7;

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
    const worldZ = curEyeZ - ((y - halfHBuf) * nextDist) / fc.projH;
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

  for (let y = drawStart; y <= drawEnd; y++) {
    const worldZ = curEyeZ - ((y - halfHBuf) * nextDist) / fc.projH;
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

    // Horizontal reinforced planks with see-through sightline gaps
    const grain = Math.sin(wX * 36) * 8;
    const isClamp = wX < 0.17 || wX > 0.83;
    const isLedCol = Math.abs(wX - 0.12) < 0.025 || Math.abs(wX - 0.88) < 0.025;
    for (let p = 0; p < planks; p++) {
      const band = NACHT_PLANK_BANDS[p];
      if (!band) break;
      const yTopF = halfHBuf + ((sEyeZ - band[1]) * fc.projH) / sDist;
      const yBotF = halfHBuf + ((sEyeZ - band[0]) * fc.projH) / sDist;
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
        let em = 0;
        if (isClamp) {
          if (isLedCol && vNorm > 0.34 && vNorm < 0.66) {
            br = 58;
            bg = 212;
            bb = 250;
            em = 0.85;
          } else {
            const cShade = vNorm < 0.18 ? 1.2 : vNorm > 0.82 ? 0.62 : 1.0;
            br = 68 * cShade;
            bg = 78 * cShade;
            bb = 90 * cShade;
          }
        } else {
          const woodGrain = grain + Math.sin(vNorm * 14 + p * 1.9 + wX * 9) * 7;
          const bevel = vNorm < 0.18 ? 1.24 : vNorm > 0.82 ? 0.56 : 1.0;
          br = Math.max(24, Math.min(220, (128 + woodGrain) * bevel));
          bg = Math.max(18, Math.min(180, (92 + woodGrain * 0.72) * bevel));
          bb = Math.max(12, Math.min(130, (56 + woodGrain * 0.45) * bevel));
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
  curLights: DynamicLight[]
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
  const curNumLights = curLights.length;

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
            const wr = tr * lr * edgeShade;
            const wg = tg * lg * edgeShade;
            const wb = tb * lb * edgeShade;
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
            const lr = baseAmbient * 0.72 + lanFalloff * lanR * 0.56;
            const lg = baseAmbient * 0.72 + lanFalloff * lanG * 0.56;
            const lb = baseAmbient * 0.72 + lanFalloff * lanB * 0.56;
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

          // 1. Draw walkable floor span of the cell we are exiting (curH, pre-portal transform!)
          if (curH > -5.5 && curEyeZ > curH + 0.01) {
            const yFar = Math.floor(halfHBuf + ((curEyeZ - curH) * fc.projH) / nextDist);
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
            const yCeilFar = Math.ceil(halfHBuf + ((curEyeZ - curCeilH) * fc.projH) / nextDist);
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
                            curRayDirY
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
                    curLights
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
                    curRayDirY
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
                  for (let l = 0; l < curLights.length; l++) {
                    const lt = curLights[l];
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
          }
          curCeilH = nextCeilH;
          curCeilTop = nextCeilTop;
        }

        // Abyssal pit void below horizon for primary slice
        if (drawAbyss && yClipTop <= yClipBottom) {
          const abyssStart = Math.max(yClipTop, Math.ceil(halfHBuf) + 1, 0);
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
      | 'COOP_PLAYER';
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
      sc.kind !== 'NACHT_RADIO'
    ) continue;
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
        sc.kind !== 'NACHT_RADIO'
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
      const boxPulse =
        glowAmt > 0
          ? 1.05 + glowAmt * (0.45 + 0.35 * Math.sin(t * 12.0))
          : 0.88 + 0.14 * Math.sin(t * 2.6 + bp.wx);
      drawWorldPropSprite(
        fc,
        megaSprites.mysteryBoxRaw,
        screenXF,
        bp.floorZ,
        1.28,
        0.92,
        projScale,
        dist,
        lr * boxPulse + 0.08 + glowAmt * 0.45,
        lg * boxPulse + 0.14 + glowAmt * 0.72,
        lb * boxPulse + 0.18 + glowAmt * 0.88,
        horizFog,
        flatMix,
        true,
        bp.vEyeZ,
        bp.portalSlot
      );
      if (fc.nachtBoxWeapon) {
        const hw = megaSprites.wepIconRaw[fc.nachtBoxWeapon.weaponId];
        if (hw) {
          const isReady = fc.nachtBoxWeapon.phase === 'READY';
          const liftZ = bp.floorZ + 0.68 + fc.nachtBoxWeapon.lift * 0.42 + Math.sin(t * 5.2) * 0.05;
          const shimmer = isReady ? 1.45 + 0.35 * Math.sin(t * 8.0) : 1.15 + 0.25 * Math.sin(t * 16.0);
          drawWorldPropSprite(
            fc,
            hw,
            screenXF,
            liftZ,
            0.88,
            0.44,
            projScale,
            Math.max(0.08, dist - 0.14),
            (isReady ? 0.95 : 0.65) * shimmer,
            (isReady ? 1.45 : 1.25) * shimmer,
            (isReady ? 1.65 : 1.55) * shimmer,
            horizFog * 0.5,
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
      const fireBoost = cp.firing ? 1.45 : 1.0;
      const downPulse = cp.downed ? 0.75 + 0.35 * Math.sin(t * 9) : 1.0;
      const spr = cp.downed ? megaSprites.coopOperativeDownRaw : megaSprites.coopOperativeRaw;
      const sprW = cp.downed ? 0.72 : 0.62;
      const sprH = cp.downed ? 0.44 : 0.94;
      const baseZ = bp.floorZ;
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
              ? megaSprites.cyborgWalkerTelegraphRaw
              : isHound
                ? megaSprites.cyborgHoundTelegraphRaw
                : isHeavy
                  ? megaSprites.cyborgHeavyTelegraphRaw
                  : isConstruct
                    ? megaSprites.constructTelegraphRaw
                    : megaSprites.specimenTelegraphRaw
            : en.state === 'ALERT'
              ? isWalker
                ? altFrame
                  ? megaSprites.cyborgWalkerAlertRaw
                  : megaSprites.cyborgWalkerAlert2Raw
                : isHound
                  ? altFrame
                    ? megaSprites.cyborgHoundAlertRaw
                    : megaSprites.cyborgHoundAlert2Raw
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
              ? Math.abs(Math.sin(en.animPhase * 6.0)) * 0.045
              : isHeavy
                ? Math.abs(Math.sin(en.animPhase * 2.2)) * 0.018
                : isWalker
                  ? Math.abs(Math.sin(en.animPhase * 3.4)) * 0.025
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
      const baseW = isWalker
        ? 0.76
        : isHound
          ? 0.78
          : isHeavy
            ? 0.96
            : isConstruct
              ? 0.70
              : 0.72;
      const baseH = isWalker
        ? 1.12
        : isHound
          ? 0.62
          : isHeavy
            ? 1.34
            : isConstruct
              ? 0.78
              : 1.04;
      const drawW = flinch > 0 ? baseW * (1 + flinch * 0.06) : baseW;
      const drawH = flinch > 0 ? baseH * (1 - flinch * 0.08) : baseH;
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
  blendMode: 'OPAQUE' | 'ENERGY' = 'OPAQUE'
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
        sc.kind === 'NACHT_RADIO')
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
        (isReloading ? Math.sin(t * 46) * (isManualVent ? 1.5 : 2.6) * heatFrac : 0) +
        Math.sin(t * 82) * 5.2 * lockedDryRattle;
      const ventJitterY =
        (isReloading ? Math.cos(t * 39) * (isManualVent ? 1.2 : 2.1) * heatFrac : 0) +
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
        const pulse = 0.65 + 0.35 * Math.sin(t * (isManualVent ? 12 : 18));
        const glowR = sw * (0.34 + 0.08 * pulse);
        const glow = ctx.createRadialGradient(vx, vy, 6, vx, vy, glowR);
        if (isManualVent) {
          glow.addColorStop(0, 'rgba(125, 211, 252, ' + (0.34 * heatFrac * pulse).toFixed(3) + ')');
          glow.addColorStop(0.55, 'rgba(56, 189, 248, ' + (0.14 * heatFrac).toFixed(3) + ')');
        } else {
          glow.addColorStop(0, 'rgba(251, 146, 60, ' + (0.42 * heatFrac * pulse).toFixed(3) + ')');
          glow.addColorStop(0.55, 'rgba(239, 68, 68, ' + (0.18 * heatFrac).toFixed(3) + ')');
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
      if (isReloading && heatFrac > 0.03) {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        const px = Math.max(3, Math.round(3 * (vmScale / 1.45)));
        const wispCount = 7;
        for (let i = 0; i < wispCount; i++) {
          const cycle = (t * (isManualVent ? 1.6 : 2.05) + i * (1 / wispCount)) % 1;
          const fade = Math.sin(cycle * Math.PI) * heatFrac;
          if (fade <= 0.03) continue;
          const rawX = drawX + sw * (0.34 + i * 0.045) + Math.sin(t * 6.5 + i * 2.3) * 10 * cycle;
          const rawY = drawY + sh * 0.40 - cycle * (sh * 0.36);
          const gx = Math.round(rawX / px) * px;
          const gy = Math.round(rawY / px) * px;
          const stage = cycle < 0.28 ? 1 : cycle < 0.68 ? 2 : 3;
          const outerAlpha = ((isManualVent ? 0.26 : 0.28) * fade).toFixed(3);
          const coreAlpha = ((isManualVent ? 0.38 : 0.40) * fade).toFixed(3);
          ctx.fillStyle = isManualVent
            ? 'rgba(125, 211, 252, ' + outerAlpha + ')'
            : 'rgba(251, 146, 60, ' + outerAlpha + ')';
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
            ? 'rgba(224, 242, 254, ' + coreAlpha + ')'
            : 'rgba(254, 240, 138, ' + coreAlpha + ')';
          ctx.fillRect(gx - (stage > 1 ? px : 0), gy - (stage > 1 ? px : 0), px * (stage > 1 ? 2 : 1), px * (stage > 1 ? 2 : 1));
        }
        ctx.restore();
      }
      if (mw?.upgraded) {
        drawPapSheenOverSprite(ctx, spr, Math.round(drawX), Math.round(drawY), sw, sh, t);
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
        (isOverheated ? Math.sin(t * 43) * 2.0 * heatFrac : 0) +
        Math.sin(t * 78) * 5.0 * lockedDryRattle;
      const ventJitterY =
        (isOverheated ? Math.cos(t * 37) * 1.6 * heatFrac : 0) +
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

      // 4F. Rising Pixel Steam Wisps from Vents & Copper Coils During 4s Overheat Cooldown
      if (isOverheated && heatFrac > 0.04) {
        ctx.save();
        for (let si = 0; si < 7; si += vmLite ? 2 : 1) {
          const phase = (t * 1.45 + si * 0.173) % 1;
          if (!meta.vents.length) break;
          const vAnchor = meta.vents[si % meta.vents.length];
          const sx =
            snapX +
            Math.round(vAnchor[0] - 4 + Math.sin(t * 3.2 + si * 2.1) * 7 - phase * 10) * arcPxScale;
          const sy = snapY + Math.round(vAnchor[1] - 4 - phase * 42) * arcPxScale;
          const pSize = (3 + Math.floor(phase * 4)) * arcPxScale;
          const alpha = (1 - phase) * Math.min(1, heatFrac * 1.6) * 0.42;
          ctx.globalAlpha = alpha;
          ctx.fillStyle = phase < 0.25 ? '#fed7aa' : '#cbd5e1';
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
