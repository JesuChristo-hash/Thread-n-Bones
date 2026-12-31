import type { DungeonBiome, DungeonLayout, MegaLayerVariant, MegaPortalSwap, MegaStyle } from '../../data/dungeonLayouts';
import type { CardDef } from '../../data/gameData';
import type { MegaPlayerProjectileKind, MegaWeaponId } from '../../data/megaWeapons';
import type { LookRuntime } from '../fpsMegaLook';
import type { BiomeTextureSet } from '../fpsTextures';
import type { PortalPlaneSpec, PortalTransform } from '../portalMath';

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

export interface DynamicLight {
  x: number;
  y: number;
  r: number;
  g: number;
  b: number;
  radius: number;
  invRadiusSq: number;
  intensity: number;
}

export interface DustParticle {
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

export interface DdaBranch {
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

export interface FlatDdaHit {
  perpDist: number;
  side: number;
  mapX: number;
  mapY: number;
  hitCamX: number;
  hitCamY: number;
  hitRayDirX: number;
  hitRayDirY: number;
}

export interface FramePassContext {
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
