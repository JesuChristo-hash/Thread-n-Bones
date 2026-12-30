import type { RealtimeChannel } from '@supabase/supabase-js';
import type { Dispatch, RefObject, SetStateAction } from 'react';
import type {
  DungeonLayout,
  DungeonMode,
  DungeonShrine,
  MegaBulkhead,
  MegaTerminal,
  NachtMapId,
  NachtPerkId,
} from '../../data/dungeonLayouts';
import type { CardDef } from '../../data/gameData';
import type { MegaWeaponId, MegaWeaponRuntimeState } from '../../data/megaWeapons';
import {
  FpsMegaEnemy,
  FpsMegaProjectile,
  FpsMegaWeaponState,
  type FpsCameraState,
  type FpsCoopPlayer,
  type FpsRendererState,
  type FpsStalkerState,
} from '../../utils/fpsRenderer';
import type { MegaEnemyAiState } from '../../utils/megaCombat';
import type { MegaStoryState } from '../../utils/megastructureLock';
import type { NachtCoopClientIntent, NachtCoopConfig, NachtCoopHostEvent } from '../../utils/nachtCoop';
import type { NachtPointPopup, NachtSessionState, NachtWavePhase } from '../../utils/nachtMode';
import type { BiomeVisualConfig } from './fpsBiomes';
import type { DungeonEntity, InteractTarget, LiveGeoState } from './fpsGeo';

export interface S05Siege {
  lockedIn: boolean;
  rising: boolean;
  riseT: number;
  riseLocked: boolean;
  stage: 0 | 1 | 2 | 3;
  shielded: boolean;
  destroying: boolean;
  destroyT: number;
  destroySparkCd: number;
  destroyBlastDone: boolean;
  breached: boolean;
  hatchTriggered: boolean;
  alarmTimer: number;
  shockCd: number;
  shockCharge: number;
  waveActive: boolean;
  waveRadius: number;
  waveHitPlayer: boolean;
  firstWaveEmitted: boolean;
  gvIntroPlayed: boolean;
  gvIntroDelay: number;
  pushVx: number;
  pushVy: number;
  pushTimer: number;
  endlessCd: number;
  endlessSerial: number;
  lastHudKey: string;
}

export interface S05Hud {
  banner: string;
  tone: 'LOCKDOWN' | 'BREACH';
  coreHp: number;
  coreMaxHp: number;
  shielded: boolean;
  invulnerable: boolean;
  destroying: boolean;
  addsLeft: number;
}

export interface S07Gantry {
  b1State: 'RETRACTED' | 'EXTENDING' | 'LIT';
  b2State: 'RETRACTED' | 'EXTENDING' | 'LIT';
  b3State: 'RETRACTED' | 'EXTENDING_HALF' | 'STALLED' | 'EXTENDING_FINAL' | 'LIT';
  b1Timer: number;
  b2Timer: number;
  b3Timer: number;
  b1Segs: number;
  b2Segs: number;
  b3Segs: number;
  w3Spawned: boolean;
  w3Cleared: boolean;
  handshakePct: number;
  errTick: number;
}

export interface S07Hud {
  errCode: string;
  handshakePct: number;
  status: string;
}

export interface S07ErrPopup {
  id: number;
  code: string;
  detail: string;
  leftPct: number;
  topPct: number;
  size: 'sm' | 'md' | 'lg';
  expiresAt: number;
}

export interface S08Vault {
  killed: { W: boolean; E: boolean; S: boolean };
  killedCount: number;
  activeWing: 'W' | 'E' | 'S' | null;
  overloadProgress: number;
  overloadPaused: boolean;
  midWaveSpawned: boolean;
  loopbackCd: number;
  loopbackHits: number;
  surveyorDropped: boolean;
  surveyorNextBfsAt: number;
  surveyorStepX: number;
  surveyorStepY: number;
  surveyorContactCd: number;
  surveyorRecoilPause: number;
  endlessCd: number;
  endlessSerial: number;
  hudTick: number;
}

export interface S08Hud {
  killedCount: number;
  killedW: boolean;
  killedE: boolean;
  killedS: boolean;
  activeWing: 'W' | 'E' | 'S' | null;
  overloadPct: number;
  overloadRemSec: number;
  overloadPaused: boolean;
  surveyorActive: boolean;
}

export interface S09Relays {
  lastAlive: number;
  warnedFirst: boolean;
  clockTick: number;
}

export interface S06Surveyor {
  mode: 'PATROL' | 'INVESTIGATE' | 'HUNT';
  wpIndex: number;
  goalX: number;
  goalY: number;
  nextBfsAt: number;
  stepX: number;
  stepY: number;
  losConfirm: number;
  losLost: number;
  searchPause: number;
  contactCd: number;
  recoilPause: number;
  lingerTimer: number;
  lastQuadX: number;
  lastQuadY: number;
  prevCamX: number;
  prevCamY: number;
  noiseX: number | null;
  noiseY: number | null;
  noisePriority: number;
}

export interface FloorTransition {
  phase: 'ARMING' | 'CLOSING' | 'HOLD' | 'OPENING';
  label: string;
  direction: 'ASCEND' | 'DESCEND' | 'SURFACE';
}

export interface MegaDebugFlags {
  showBoundaries: boolean;
  highlightStalker: boolean;
  disableEnemies: boolean;
  freePurchases: boolean;
}

export interface TurnBackState { anchorAngle: number; walkDist: number; reversals: number; triggered: boolean }

export interface PendingSpawn {
  kind: 'START' | 'ASCENT' | 'CUSTOM';
  custom?: { x: number; y: number; dir: number };
}

export interface PerfAccum {
  lastRaf: number;
  lastPaint: number;
  frameMs: number[];
  jsMs: number[];
  rayMs: number[];
  putMs: number[];
  drawMs: number[];
  overlayMs: number[];
  automapMs: number[];
}

export interface S03Spiral {
  prevAng: number;
  totalAngle: number;
  wrapOffset: number;
  upwardClimbRad: number;
  termPhase: 'WAITING' | 'FLASHING' | 'DEAD';
  termKillAt: number;
  deadPassedAngle: number | null;
  deadLoopConfirmed: boolean;
  bridgeUnlocked: boolean;
  fallLoops: number;
}

export interface RelayGame {
  pos: number;
  dir: number;
  locks: number;
  flash: 'NONE' | 'HIT' | 'MISS';
}

export interface S01LoopBreak {
  broken: string[];
  flash: 'NONE' | 'HIT' | 'MISS';
}

export interface StickKnob { x: number; y: number; active: boolean }

export interface FpsSim {
  velX: number;
  velY: number;
  stridePhase: number;
  stepIndex: number;
  exited: boolean;
  lastPromptKey: string;
  lastFloorLoreKey: string;
  shiftWalkAccum: number;
  lastShiftTime: number;
  nextGroanTime: number;
  nextCarrierTime: number;
  velZ: number;
  lastSafeX: number;
  lastSafeY: number;
  lastSafeZ: number;
  shiftStates: boolean[];
  compassBias: number;
  elevOverrideText: string;
  elevOverrideUntil: number;
  nextGlitchAt: number;
  portalLatchBox: { x0: number; y0: number; x1: number; y1: number; } | null;
  lastHudUpdate: number;
  lastAutomapAt: number;
  lastAutomapX: number;
  lastAutomapY: number;
  lastAutomapAng: number;
  lastAutomapLayer: string;
}

export interface JoyVec {
  x: number;
  y: number;
  touchId: number | null;
  originX: number;
  originY: number;
}

export interface TouchLook {
  touchId: number | null;
  lastX: number;
  lastY: number;
}

export interface DragLook {
  active: boolean;
  lastX: number;
  lastY: number;
  totalDist: number;
  wasLocked: boolean;
}

export interface CombatRangeActions {
  enter: (armed?: boolean) => void;
  enterNacht: (armed?: boolean) => void;
  respawn: () => void;
  fire: () => void;
  interact: () => void;
  resetStory: (scope?: 'RELAYS' | 'WEAPON' | 'FULL' | 'CAMPAIGN') => void;
}

export interface MegaCombat {
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  hpRegenDelay: number;
  hpRegenerating: boolean;
  equipBoot: number;
  hurtFlash: number;
  hitmarker: number;
  hitmarkerKill: boolean;
  hitmarkerCrit: boolean;
  crosshairBloom: number;
  hurtDirAngle: number | null;
  hurtDirTimer: number;
  fireCooldown: number;
  rechargeAcc: number;
  rechargeDelay: number;
  stalkerStunTimer: number;
  stalkerStunImmuneTimer: number;
  weaponGraceTimer: number;
  recoilPitch: number;
  enemyTimers: Record<string, number>;
}

export interface MegaHudCombat {
  hp: number;
  maxHp?: number;
  shield: number;
  weaponId?: MegaWeaponId;
  charge: number;
  maxCharge?: number;
  overheated: boolean;
  manualVent?: boolean;
  overheatTimer: number;
  overheatDuration?: number;
  hurtFlash: number;
  hitmarker: number;
  hpRegenerating: boolean;
  hpRegenDelay: number;
  equipBoot: number;
  hitmarkerKill: boolean;
  hitmarkerCrit?: boolean;
  crosshairBloom: number;
  hurtRelAngle: number;
  hurtDirAlpha: number;
  graceTimer: number;
  hostilesAlive: number;
  hostilesTotal: number;
}

export interface NachtGameOver {
  round: number;
  kills: number;
  headshots: number;
  barriersRepaired: number;
  bestRound: number;
  totalPointsEarned: number;
}

export interface NachtHud {
  round: number;
  roundBadge: string;
  wavePhase: NachtWavePhase;
  phaseTimer: number;
  isHoundWave: boolean;
  remaining: number;
  kills: number;
  headshots: number;
  barriersRepaired: number;
  bestRound: number;
  bannerText: string;
  bannerSub: string;
  bannerTimer: number;
  bannerTone: 'NORMAL' | 'HOUND' | 'CLEAR';
  points: number;
  totalPointsEarned: number;
  pointPopups: NachtPointPopup[];
  weapons: MegaWeaponId[];
  activeWeaponSlot: number;
  activeMag: number;
  activeReserve: number;
  weaponAmmos: Partial<Record<MegaWeaponId, { mag: number; reserve: number }>>;
  doublePointsTimer: number;
  instaKillTimer: number;
  nukeFlash: number;
  curFloor: 1 | 2;
  unlockedZones: Record<'SPAWN' | 'HELP_ROOM' | 'UPSTAIRS', boolean>;
  mysteryBoxPhase: 'IDLE' | 'ROLLING' | 'READY' | 'COOLDOWN';
  mysteryBoxLabel: string;
  perks: Record<NachtPerkId, boolean>;
  upgradedWeapons: Partial<Record<MegaWeaponId, boolean>>;
  packAPunchPhase: 'IDLE' | 'FORGING' | 'READY';
  radioOn: boolean;
}

export interface UplinkGame {
  stage: number;
  waveTriggered: number;
  matched: number;
  targetSeq: string[];
  buffer: string[];
  flash: 'NONE' | 'HIT' | 'MISS' | 'STAGE';
}

export interface StalkerAux {
  stepAccum: number;
  hiddenTimer: number;
  stareSfxCooldown: number;
  humCooldown: number;
  orbitDir: number;
  catchCount: number;
  dormantTimer: number;
  perchTimer: number;
  encounters: number;
  corneredTimer: number;
  retreatElapsed: number;
}

export interface ScreenShake { timer: number; duration: number; intensity: number }

export interface SecurityAlarm {
  mode: 'YELLOW' | 'RED' | 'GREEN';
  title: string;
  sub: string;
}

export interface S02Spawner {
  breatherCd: number;
  inBreather: boolean;
  waveNum: number;
  serial: number;
}

export interface DownedState {
  downed: boolean;
  dead: boolean;
  bleedTimer: number;
  reviveTargetId: string | null;
  reviveTargetName: string | null;
  reviveProgress: number;
  prevWeaponId: MegaWeaponId | null;
}

export interface MeleeState {
  cooldown: number;
  slashFlash: number;
}

export interface StealthBot {
  strafeDir: number;
  strafeTimer: number;
}

export interface GrenadeBelt {
  count: number;
  cooldown: number;
}

export interface LiveGrenade {
  id: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  fuse: number;
  sparkId: string;
  remote?: boolean;
}

export interface CoopCombatHud {
  downed: boolean;
  dead: boolean;
  bleedTimer: number;
  reviveTargetName: string | null;
  reviveProgress: number;
  grenades: number;
  meleeSlash: number;
}

export interface GamepadState {
  rtPrev: boolean;
  ltPrev: boolean;
  xPrev: boolean;
  yPrev: boolean;
  bPrev: boolean;
  r3Prev: boolean;
  rbPrev: boolean;
  l3Prev: boolean;
  startPrev: boolean;
  selectPrev: boolean;
  sprintLatch: boolean;
}

export interface GamepadActions {
  interact: () => void;
  vent: () => void;
  switchWeapon: (_id: MegaWeaponId) => void;
  togglePause: () => void;
  toggleScoreboard: () => void;
}

export interface RemoteCoopPlayer {
    tx: number;
    ty: number;
    tangle: number;
    dead?: boolean;
    lastSeen: number;
  }

/** Everything the screen's pieces share. The screen builds one on every redraw, so a piece sees that redraw's state and the same refs as ever. */
export interface FpsGame {
  // Settings and what the App passes in
  onExit: (outcome?: "RETURN" | "NEXT_ACT" | "ENTER_MEGASTRUCTURE" | undefined) => void;
  mode: DungeonMode;
  act: number;
  masterDeck: CardDef[];
  liteMode: boolean;
  isPaused: boolean;
  showDevTools: boolean;
  openDevMenu: (() => void) | undefined;
  megaDebugEnabled: boolean;
  setMegaDebugEnabled: Dispatch<SetStateAction<boolean>> | undefined;
  stalkerEnabled: boolean;
  setStalkerEnabled: Dispatch<SetStateAction<boolean>> | undefined;
  initialNacht: boolean;
  nachtCoop: NachtCoopConfig | null;
  onMegaDepthChangeRef: RefObject<((depth: number) => void) | undefined>;
  initialUsedShrineIdsRef: RefObject<string[] | undefined>;

  // Refs: what the loop reads and writes without a redraw
  canvasRef: RefObject<HTMLCanvasElement | null>;
  minimapCanvasRef: RefObject<HTMLCanvasElement | null>;
  expandedMapCanvasRef: RefObject<HTMLCanvasElement | null>;
  compassTrackRef: RefObject<HTMLDivElement | null>;
  compassBeaconRef: RefObject<HTMLDivElement | null>;
  elevReadoutRef: RefObject<HTMLDivElement | null>;
  spriteCacheRef: RefObject<Map<string, HTMLImageElement>>;
  s05SiegeRef: RefObject<S05Siege>;
  s07GantryRef: RefObject<S07Gantry>;
  s07ErrPopupsRef: RefObject<S07ErrPopup[]>;
  s07ErrSeqRef: RefObject<number>;
  s06AmberRef: RefObject<boolean>;
  s08BreachedRef: RefObject<boolean>;
  s08AnchorKilledRef: RefObject<boolean>;
  s08PendingBreachRef: RefObject<boolean>;
  s08BreachTimerRef: RefObject<number | null>;
  triggerS08LoopbackBreachRef: RefObject<() => void>;
  s08VaultRef: RefObject<S08Vault>;
  s09ConfirmExtractRef: RefObject<boolean>;
  s09RelayStateRef: RefObject<S09Relays>;
  s09BreakerTrippedRef: RefObject<boolean>;
  s06SurveyorRef: RefObject<S06Surveyor>;
  rangeArmedRef: RefObject<boolean>;
  helixPassesRef: RefObject<{ asc: number; desc: number; }>;
  leavingMegaRef: RefObject<boolean>;
  rendererStateRef: RefObject<FpsRendererState | null>;
  layerCacheRef: RefObject<Map<string, LiveGeoState>>;
  liveGeoRef: RefObject<LiveGeoState>;
  loopWindingRef: RefObject<Map<string, { lastAngle: number; accum: number; triggered: boolean; }>>;
  s01StraightRepeatRef: RefObject<number>;
  turnBackStateRef: RefObject<Map<string, TurnBackState>>;
  pendingSpawnRef: RefObject<PendingSpawn | null>;
  jumpQueuedRef: RefObject<boolean>;
  touchFireHeldRef: RefObject<boolean>;
  mouseFireHeldRef: RefObject<boolean>;
  zealotDoorRef: RefObject<{ x: number; y: number; } | null>;
  hasZealotTriadRef: RefObject<boolean>;
  transitionTimersRef: RefObject<number[]>;
  perfOverlayRef: RefObject<HTMLPreElement | null>;
  perfAccumRef: RefObject<PerfAccum>;
  stalkerEnabledRef: RefObject<boolean>;
  megaDebugEnabledRef: RefObject<boolean>;
  megaDebugFlagsRef: RefObject<MegaDebugFlags>;
  layoutRef: RefObject<DungeonLayout>;
  floorTransitionPhaseRef: RefObject<string | null>;
  megaStoryRef: RefObject<MegaStoryState>;
  gvCommTimerRef: RefObject<number | null>;
  helixPassCountRef: RefObject<number>;
  s03SpiralRef: RefObject<S03Spiral>;
  sector00BootTimersRef: RefObject<number[]>;
  camRef: RefObject<FpsCameraState>;
  simRef: RefObject<FpsSim>;
  keysRef: RefObject<Set<string>>;
  joyVecRef: RefObject<JoyVec>;
  dragLookRef: RefObject<DragLook>;
  visitedRef: RefObject<Set<string>>;
  triggeredLoreRef: RefObject<Set<string>>;
  combatRangeActionsRef: RefObject<CombatRangeActions>;
  megaEnemiesRef: RefObject<FpsMegaEnemy[]>;
  megaProjectilesRef: RefObject<FpsMegaProjectile[]>;
  megaLoadoutRef: RefObject<Record<MegaWeaponId, MegaWeaponRuntimeState>>;
  megaWeaponRef: RefObject<FpsMegaWeaponState>;
  adsHeldRef: RefObject<boolean>;
  adsBlendRef: RefObject<number>;
  wantResumeLockRef: RefObject<boolean>;
  megaCombatRef: RefObject<MegaCombat>;
  megaEnemyAiRef: RefObject<Record<string, MegaEnemyAiState>>;
  megaHudSyncRef: RefObject<number>;
  nachtSessionRef: RefObject<NachtSessionState>;
  nachtGameOverRef: RefObject<boolean>;
  nachtMinimapHiddenRef: RefObject<boolean>;
  nachtStatsOpenRef: RefObject<boolean>;
  nachtTabDownAtRef: RefObject<number>;
  nachtTabOpenedOnDownRef: RefObject<boolean>;
  syncNachtWeaponToRef: (ns: NachtSessionState, opts?: { equipAnimVal?: number | undefined; preserveAim?: boolean | undefined; } | undefined) => void;
  medStationUsesRef: RefObject<Record<string, number>>;
  uplinkGameRef: RefObject<UplinkGame>;
  stalkerRef: RefObject<FpsStalkerState>;
  stalkerAuxRef: RefObject<StalkerAux>;
  hasMovedRef: RefObject<boolean>;
  entitiesRef: RefObject<DungeonEntity[]>;
  usedShrinesRef: RefObject<Set<string>>;
  wayfinderRef: RefObject<boolean>;
  suppressNextUnlockPauseRef: RefObject<boolean>;
  lastUnlockPauseAtRef: RefObject<number>;
  coopMenuOpenRef: RefObject<boolean>;
  modalPausedRef: RefObject<boolean>;
  liveTerminalCombatRef: RefObject<boolean>;
  interactTargetRef: RefObject<InteractTarget | null>;
  screenShakeRef: RefObject<ScreenShake>;
  securityAlarmTimerRef: RefObject<number | null>;
  sector02SpawnerRef: RefObject<S02Spawner>;
  nachtCoopRef: RefObject<NachtCoopConfig | null>;
  coopChannelRef: RefObject<RealtimeChannel | null>;
  downedStateRef: RefObject<DownedState>;
  meleeStateRef: RefObject<MeleeState>;
  stealthModeRef: RefObject<boolean>;
  stealthAudioSavedRef: RefObject<{ music: number; sfx: number; } | null>;
  stealthBotRef: RefObject<StealthBot>;
  grenadesRef: RefObject<GrenadeBelt>;
  liveGrenadesRef: RefObject<LiveGrenade[]>;
  reviveKeyHeldRef: RefObject<boolean>;
  barrierHoldTimerRef: RefObject<number>;
  coopHudLastPushRef: RefObject<number>;
  performNachtMeleeRef: RefObject<() => void>;
  throwNachtGrenadeRef: RefObject<() => void>;
  gamepadStateRef: RefObject<GamepadState>;
  gamepadActionsRef: RefObject<GamepadActions>;
  coopEnemyTargetsRef: RefObject<Map<string, { x: number; y: number; }>>;
  remoteCoopPlayersRef: RefObject<Map<string, FpsCoopPlayer & RemoteCoopPlayer>>;

  // State: what the page shows
  megaDepth: number;
  setMegaDepth: Dispatch<SetStateAction<number>>;
  setSectorResetTick: Dispatch<SetStateAction<number>>;
  s05HudState: S05Hud | null;
  setS05HudState: Dispatch<SetStateAction<S05Hud | null>>;
  s07HudState: S07Hud | null;
  setS07HudState: Dispatch<SetStateAction<S07Hud | null>>;
  s07ErrPopups: S07ErrPopup[];
  setS07ErrPopups: Dispatch<SetStateAction<S07ErrPopup[]>>;
  setS06AmberFlood: Dispatch<SetStateAction<boolean>>;
  s08Breached: boolean;
  setS08Breached: Dispatch<SetStateAction<boolean>>;
  s08AnchorKilled: boolean;
  setS08AnchorKilled: Dispatch<SetStateAction<boolean>>;
  S08_ANCHOR_CALIBRATION_SEC: 18;
  s08HudState: S08Hud;
  setS08HudState: Dispatch<SetStateAction<S08Hud>>;
  s09RelaysAlive: number;
  setS09RelaysAlive: Dispatch<SetStateAction<number>>;
  s09BreakerTripped: boolean;
  setS09BreakerTripped: Dispatch<SetStateAction<boolean>>;
  s09LiveClock: string;
  setS09LiveClock: Dispatch<SetStateAction<string>>;
  s09LocalClock: string;
  setS09LocalClock: Dispatch<SetStateAction<string>>;
  showDepthSelector: boolean;
  setShowDepthSelector: Dispatch<SetStateAction<boolean>>;
  combatRangeActive: boolean;
  setCombatRangeActive: Dispatch<SetStateAction<boolean>>;
  nachtTestActive: boolean;
  setNachtTestActive: Dispatch<SetStateAction<boolean>>;
  mapLabActive: boolean;
  setMapLabActive: Dispatch<SetStateAction<boolean>>;
  showMapEditor: boolean;
  setShowMapEditor: Dispatch<SetStateAction<boolean>>;
  showGvConfrontation: boolean;
  setShowGvConfrontation: Dispatch<SetStateAction<boolean>>;
  showRangeMenu: boolean;
  setShowRangeMenu: Dispatch<SetStateAction<boolean>>;
  rangeWave: number;
  setRangeWave: Dispatch<SetStateAction<number>>;
  rangeArmed: boolean;
  setRangeArmed: Dispatch<SetStateAction<boolean>>;
  floorTransition: FloorTransition | null;
  setFloorTransition: Dispatch<SetStateAction<FloorTransition | null>>;
  showNachtDevPanel: boolean;
  setShowNachtDevPanel: Dispatch<SetStateAction<boolean>>;
  megaDebugFlags: MegaDebugFlags;
  setMegaDebugFlags: Dispatch<SetStateAction<MegaDebugFlags>>;
  activeNachtMapId: NachtMapId;
  layout: DungeonLayout;
  theme: BiomeVisualConfig;
  solidScenery: Set<string>;
  entities: DungeonEntity[];
  setEntities: Dispatch<SetStateAction<DungeonEntity[]>>;
  setUsedShrineIds: Dispatch<SetStateAction<Set<string>>>;
  offeringEntity: DungeonEntity | null;
  setOfferingEntity: Dispatch<SetStateAction<DungeonEntity | null>>;
  activeShrine: DungeonShrine | null;
  setActiveShrine: Dispatch<SetStateAction<DungeonShrine | null>>;
  activeTerminal: MegaTerminal | null;
  setActiveTerminal: Dispatch<SetStateAction<MegaTerminal | null>>;
  megaStory: MegaStoryState;
  setMegaStory: Dispatch<SetStateAction<MegaStoryState>>;
  gvCommLine: string;
  setGvCommLine: Dispatch<SetStateAction<string>>;
  gvInstallAnim: boolean;
  setGvInstallAnim: Dispatch<SetStateAction<boolean>>;
  sector00Boot: "NONE" | "CRASH" | "SCAN" | "VOID_HOLD" | "REBUILD" | "FLASH";
  setSector00Boot: Dispatch<SetStateAction<"NONE" | "CRASH" | "SCAN" | "VOID_HOLD" | "REBUILD" | "FLASH">>;
  relayGame: RelayGame;
  setRelayGame: Dispatch<SetStateAction<RelayGame>>;
  s00SpoofReg: [number, number, number, number];
  setS00SpoofReg: Dispatch<SetStateAction<[number, number, number, number]>>;
  s01LoopBreak: S01LoopBreak;
  setS01LoopBreak: Dispatch<SetStateAction<S01LoopBreak>>;
  terminalEntryIdx: number;
  setTerminalEntryIdx: Dispatch<SetStateAction<number>>;
  mapExpanded: boolean;
  setMapExpanded: Dispatch<SetStateAction<boolean>>;
  setWayfinderLit: Dispatch<SetStateAction<boolean>>;
  interactTarget: InteractTarget | null;
  setInteractTarget: Dispatch<SetStateAction<InteractTarget | null>>;
  whisperText: string;
  whisperKind: "DEFAULT" | "CRITICAL" | "GASLIGHT";
  hasMovedOnce: boolean;
  setHasMovedOnce: Dispatch<SetStateAction<boolean>>;
  isTouchMode: boolean;
  isPointerLocked: boolean;
  stickKnob: StickKnob;
  ARC_LANCE_MAX_CHARGE: 12;
  ARC_LANCE_OVERHEAT_SEC: 3.1;
  ARC_LANCE_CONVERGE_RANGE: 26;
  isAds: boolean;
  setIsAds: Dispatch<SetStateAction<boolean>>;
  megaHudCombat: MegaHudCombat;
  setMegaHudCombat: Dispatch<SetStateAction<MegaHudCombat>>;
  nachtMinimapHidden: boolean;
  setNachtMinimapHidden: Dispatch<SetStateAction<boolean>>;
  nachtStatsOpen: boolean;
  setNachtStatsOpen: Dispatch<SetStateAction<boolean>>;
  nachtGameOver: NachtGameOver | null;
  setNachtGameOver: Dispatch<SetStateAction<NachtGameOver | null>>;
  nachtHud: NachtHud;
  setNachtHud: Dispatch<SetStateAction<NachtHud>>;
  uplinkGame: UplinkGame;
  setUplinkGame: Dispatch<SetStateAction<UplinkGame>>;
  securityAlarm: SecurityAlarm | null;
  setSecurityAlarm: Dispatch<SetStateAction<SecurityAlarm | null>>;
  stealthMode: boolean;
  coopCombatHud: CoopCombatHud;
  setCoopCombatHud: Dispatch<SetStateAction<CoopCombatHud>>;
  interactAccent: string;
  isMega: boolean;
  isMegaArmed: boolean;
  maxHpHud: number;
  isMegaRegen: boolean;
  isMegaCritical: boolean;
  megaPanelAccent: "#38bdf8" | "#64748b" | "#ef4444";
  isCampaign: boolean;
  hudCorners: React.JSX.Element | null;

  // Verbs
  syncSector03SpiralFloor: (geo: LiveGeoState, _curAng: number) => any;
  pushGvComm: (line: string, durationMs?: number) => void;
  resumePointerLock: () => void;
  createUplinkStagePuzzle: () => { buffer: string[]; targetSeq: string[]; };
  resetUplinkGame: () => void;
  seedMegaEnemiesForLayout: (ly: DungeonLayout) => any;
  hasLineOfSight: (x0: number, y0: number, x1: number, y1: number, grid: number[][]) => any;
  showWhisper: (text: string, durationMs?: number, kind?: "DEFAULT" | "CRITICAL" | "GASLIGHT") => void;
  triggerSecurityEvent: (mode: "YELLOW" | "RED" | "GREEN", title: string, sub: string, shakeIntensity?: number, shakeDuration?: number) => void;
  spawnSector02SingleEnemy: (preferredKind?: "SPECIMEN" | "CONSTRUCT" | undefined, slotIdx?: number | undefined) => any;
  startSector02Lockdown: () => any;
  tickSector02Pressure: (dt: number, aiFrozen: boolean) => any;
  triggerSafeExit: () => any;
  jumpToMegaSector: (depth: number, spawnKind?: "START" | "ASCENT") => any;
  enterCombatTestRange: (_armed?: boolean) => any;
  enterNachtTest: (_armed?: boolean) => any;
  sendCoopIntent: (intent: NachtCoopClientIntent) => void;
  sendCoopHostEvent: (ev: NachtCoopHostEvent) => void;
  enterMapLab: () => any;
  resetFullCampaignInGame: () => any;
  toggleS06TraceAction: () => any;
  resetMegaStoryAction: (scope?: "RELAYS" | "WEAPON" | "FULL" | "CAMPAIGN") => any;
  triggerBulkheadOrExit: (bh?: MegaBulkhead | undefined) => any;
  activateShrine: (shrine: DungeonShrine) => void;
  interactWithCurrentTarget: () => any;
  spawnS05AntibodyWave: (waveNum: 1 | 2) => any;
  tickSector05Siege: (dt: number, aiFrozen: boolean) => any;
  fireMegaWeapon: () => any;
  ventMegaWeapon: () => any;
  switchMegaWeapon: (targetId: MegaWeaponId) => any;
  reseedEntities: () => void;
  handleConfirmSwap: (deckIndex: number) => void;
  handleGrantBones: () => void;
  handleBestowSigilOnCard: (deckIndex: number) => void;
  drawAutomapCanvas: (targetCanvas: HTMLCanvasElement | null, fullMode: boolean) => any;
  handleStickTouchStart: (e: React.TouchEvent<HTMLDivElement>) => void;
  handleStickTouchMove: (e: React.TouchEvent<HTMLDivElement>) => void;
  handleStickTouchEnd: (e: React.TouchEvent<HTMLDivElement>) => void;
}
