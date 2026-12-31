import type { RealtimeChannel } from '@supabase/supabase-js';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChiptuneAudio, playSound } from '../audio/ChiptuneAudio';
import {
  generateProceduralDungeon,
  getMegaCombatTestRange,
  getMegaMapLab,
  getMegaNachtTestMap,
  getMegastructureSector,
  getPostBossDungeon,
  type DungeonLayout,
  type DungeonMode,
  type DungeonShrine,
  type MegaBulkhead,
  type MegaTerminal,
  type NachtMapId,
} from '../data/dungeonLayouts';
import { getCardArtUrl, getCardDisplayName, getSigilDisplayName, type CardDef } from '../data/gameData';
import type { ActBossType } from '../data/mapGenerator';
import {
  COMBAT_TEST_WEAPON_ORDER,
  createInitialMegaLoadout,
  type MegaWeaponId,
  type MegaWeaponRuntimeState,
} from '../data/megaWeapons';
import {
  FpsMegaEnemy,
  FpsMegaProjectile,
  FpsMegaWeaponState,
  computeSolidScenerySet,
  type FpsCameraState,
  type FpsCoopPlayer,
  type FpsRendererState,
  type FpsStalkerState,
} from '../utils/fpsRenderer';
import type { MegaEnemyAiState } from '../utils/megaCombat';
import {
  buildMegaStoryForDepth,
  readMegaStoryState,
  writeMegaStoryState,
  type MegaStoryState,
} from '../utils/megastructureLock';
import type { NachtCoopClientIntent, NachtCoopConfig, NachtCoopHostEvent } from '../utils/nachtCoop';
import {
  NACHT_WEAPON_STATS,
  createEmptyNachtSession,
  getNachtWeaponEffectiveStats,
  type NachtSessionState,
} from '../utils/nachtMode';
import { resolveBiomeConfig } from './fps/fpsBiomes';
import { HurtArc, ScreenTints, VitalsHud } from './fps/FpsCombatHud';
import { MapEditorWindow, RangeWindow } from './fps/FpsDevWindows';
import type {
  CombatRangeActions,
  CoopCombatHud,
  DownedState,
  DragLook,
  FloorTransition,
  FpsGame,
  FpsSim,
  GamepadActions,
  GamepadState,
  GrenadeBelt,
  JoyVec,
  LiveGrenade,
  MegaCombat,
  MegaDebugFlags,
  MegaHudCombat,
  MeleeState,
  NachtGameOver,
  NachtHud,
  PendingSpawn,
  PerfAccum,
  RelayGame,
  RemoteCoopPlayer,
  S01LoopBreak,
  S02Spawner,
  S03Spiral,
  S05Hud,
  S05Siege,
  S06Surveyor,
  S07ErrPopup,
  S07Gantry,
  S07Hud,
  S08Hud,
  S08Vault,
  S09Relays,
  ScreenShake,
  SecurityAlarm,
  StalkerAux,
  StealthBot,
  StickKnob,
  TouchLook,
  TurnBackState,
  UplinkGame,
} from './fps/fpsGame';
import {
  BESTOWABLE_SIGILS,
  DIR_VECTORS,
  MAX_PITCH,
  buildEntitiesForLayout,
  buildLiveGeoForLayer,
  hasZealotMegastructureTriad,
  type DungeonEntity,
  type InteractTarget,
  type LiveGeoState,
} from './fps/fpsGeo';
import { MapWindow } from './fps/FpsMapWindow';
import { Prompts } from './fps/FpsPrompts';
import { Reticle } from './fps/FpsReticle';
import { Compass, DevStrip, LocationPlaque, MinimapCorner } from './fps/FpsTopHud';
import { TouchControls } from './fps/FpsTouchControls';
import { GV_SECTOR_COMMS } from './fps/fpsWords';
import { GvEpilogue } from './fps/GvEpilogue';
import { OfferingWindow, ShrineWindow } from './fps/LabyrinthWindows';
import { DepthSelector } from './fps/MegaDepthSelector';
import { SectorObjectives } from './fps/MegaObjectives';
import { Error803Boot, SectorShutter } from './fps/MegaScenes';
import { TerminalWindow } from './fps/MegaTerminalWindow';
import { NachtBanner, NachtDowned, NachtPowerUps, NachtWaveCounter } from './fps/NachtHud';
import { NachtDevPanel, NachtGameOverWindow, NachtScoreboard } from './fps/NachtWindows';
import { drawAutomap } from './fps/sim/automap';
import { openCoopChannel } from './fps/sim/coopChannel';
import { installDebugHarness } from './fps/sim/debugHarness';
import { listenToKeys } from './fps/sim/fpsKeys';
import { goToCombatRange, goToMapLab, goToNacht, goToSector, hideAsJobPage, leaveForMenu } from './fps/sim/fpsModes';
import { listenToMouse } from './fps/sim/fpsMouse';
import { canSeeAcross } from './fps/sim/fpsSight';
import { interact } from './fps/sim/interact';
import { runMainLoop } from './fps/sim/mainLoop';
import { beginCoreLockdown, spawnCoreGuard, tickCoreLockdown } from './fps/sim/sector02';
import { layHelixFloor } from './fps/sim/sector03';
import { spawnAntibodies, tickFirewallSiege } from './fps/sim/sector05';
import { breachLoopback } from './fps/sim/sector08';
import { enterLayout } from './fps/sim/sectorArrival';
import { seedSectorEnemies } from './fps/sim/sectorEnemies';
import { passBulkhead } from './fps/sim/sectorExit';
import { resetStory, toggleS06Trace, wipeCampaign } from './fps/sim/storyReset';
import { wakeOrRestStalker } from './fps/sim/surveyor';
import { fireWeapon, switchWeapon, ventWeapon } from './fps/sim/weapons';
import { Jobs4BlueStealthOverlay } from './Jobs4BlueStealthOverlay';

export interface FirstPersonTestScreenProps {
  onExit: (outcome?: 'RETURN' | 'NEXT_ACT' | 'ENTER_MEGASTRUCTURE') => void;
  mode?: DungeonMode;
  bossKey?: ActBossType;
  seedKey?: string;
  act?: number;
  masterDeck?: CardDef[];
  onSwapDeckCard?: (deckIndex: number, offeredCard: CardDef) => void;
  onGrantStartingBones?: (amount: number) => void;
  onBestowRandomSigil?: (deckIndex: number, sigil: string) => void;
  /** Altars already spent on an earlier visit (a resumed post-boss room) */
  initialUsedShrineIds?: string[];
  onShrineUsed?: (shrineId: string) => void;
  liteMode?: boolean;
  isPaused?: boolean;
  onRequestPause?: () => void;
  showDevTools?: boolean;
  openDevMenu?: () => void;
  megaDebugEnabled?: boolean;
  setMegaDebugEnabled?: React.Dispatch<React.SetStateAction<boolean>>;
  stalkerEnabled?: boolean;
  setStalkerEnabled?: React.Dispatch<React.SetStateAction<boolean>>;
  initialMegaDepth?: number;
  initialCombatRange?: boolean;
  initialNacht?: boolean;
  nachtCoop?: NachtCoopConfig | null;
  onMegaDepthChange?: (depth: number) => void;
}

export default function FirstPersonTestScreen({
  onExit,
  mode = 'SANDBOX',
  bossKey,
  seedKey,
  act = 1,
  masterDeck = [],
  onSwapDeckCard,
  onGrantStartingBones,
  onBestowRandomSigil,
  initialUsedShrineIds,
  onShrineUsed,
  liteMode = false,
  isPaused = false,
  onRequestPause,
  showDevTools = false,
  openDevMenu,
  megaDebugEnabled = false,
  setMegaDebugEnabled,
  stalkerEnabled = true,
  setStalkerEnabled,
  initialMegaDepth,
  initialCombatRange = false,
  initialNacht = false,
  nachtCoop = null,
  onMegaDepthChange,
}: FirstPersonTestScreenProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Default into pointer-lock look mode on entry (with first-keydown fallback for browser gesture rules)
  useEffect(() => {
    let autoLockAttempted = false;
    const tryLock = () => {
      if (document.pointerLockElement) return;
      const el = canvasRef.current;
      if (!el?.requestPointerLock) return;
      try {
        const res = el.requestPointerLock() as unknown as Promise<void> | undefined;
        if (res && typeof res.catch === 'function') res.catch(() => {});
      } catch {}
    };
    const timer = window.setTimeout(() => {
      autoLockAttempted = true;
      tryLock();
    }, 60);
    const onFirstKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Tab') return;
      if (!document.pointerLockElement) tryLock();
      if (autoLockAttempted) window.removeEventListener('keydown', onFirstKey);
    };
    window.addEventListener('keydown', onFirstKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onFirstKey);
    };
  }, []);
  const minimapCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const expandedMapCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const compassTrackRef = useRef<HTMLDivElement | null>(null);
  const compassBeaconRef = useRef<HTMLDivElement | null>(null);
  const elevReadoutRef = useRef<HTMLDivElement | null>(null);
  const spriteCacheRef = useRef(new Map<string, HTMLImageElement>());

  const [megaDepth, setMegaDepth] = useState<number>(() =>
    Math.max(0, Math.min(9, Math.floor(initialMegaDepth ?? 0)))
  );
  const [sectorResetTick, setSectorResetTick] = useState<number>(0);
  const s05SiegeRef = useRef<S05Siege>({
    lockedIn: false,
    rising: false,
    riseT: 0,
    riseLocked: false,
    stage: 0,
    shielded: false,
    destroying: false,
    destroyT: 0,
    destroySparkCd: 0,
    destroyBlastDone: false,
    breached: false,
    hatchTriggered: false,
    alarmTimer: 0,
    shockCd: 0.75,
    shockCharge: 0,
    waveActive: false,
    waveRadius: 0,
    waveHitPlayer: false,
    firstWaveEmitted: false,
    gvIntroPlayed: false,
    gvIntroDelay: -1,
    pushVx: 0,
    pushVy: 0,
    pushTimer: 0,
    endlessCd: 4.0,
    endlessSerial: 0,
    lastHudKey: '',
  });
  const [s05HudState, setS05HudState] = useState<S05Hud | null>(null);
  const s07GantryRef = useRef<S07Gantry>({
    b1State: 'RETRACTED',
    b2State: 'RETRACTED',
    b3State: 'RETRACTED',
    b1Timer: 0,
    b2Timer: 0,
    b3Timer: 0,
    b1Segs: 0,
    b2Segs: 0,
    b3Segs: 0,
    w3Spawned: false,
    w3Cleared: false,
    handshakePct: 90.8,
    errTick: 0,
  });
  const [s07HudState, setS07HudState] = useState<S07Hud | null>(null);
  const s07ErrPopupsRef = useRef<Array<S07ErrPopup>>([]);
  const s07ErrSeqRef = useRef<number>(1);
  const [s07ErrPopups, setS07ErrPopups] = useState<Array<S07ErrPopup>>([]);
  const s06AmberRef = useRef<boolean>(false);
  const [s06AmberFlood, setS06AmberFlood] = useState<boolean>(false);
  const s08BreachedRef = useRef<boolean>(false);
  const [s08Breached, setS08Breached] = useState<boolean>(false);
  const s08AnchorKilledRef = useRef<boolean>(false);
  const [s08AnchorKilled, setS08AnchorKilled] = useState<boolean>(false);
  const s08PendingBreachRef = useRef<boolean>(false);
  const s08BreachTimerRef = useRef<number | null>(null);
  const triggerS08LoopbackBreachRef = useRef<() => void>(() => {});
  const S08_ANCHOR_CALIBRATION_SEC = 18.0;
  const s08VaultRef = useRef<S08Vault>({
    killed: { W: false, E: false, S: false },
    killedCount: 0,
    activeWing: null,
    overloadProgress: 0,
    overloadPaused: false,
    midWaveSpawned: false,
    loopbackCd: 0,
    loopbackHits: 0,
    surveyorDropped: false,
    surveyorNextBfsAt: 0,
    surveyorStepX: 22.5,
    surveyorStepY: 12.5,
    surveyorContactCd: 0,
    surveyorRecoilPause: 0,
    endlessCd: 4.5,
    endlessSerial: 0,
    hudTick: 0,
  });
  const [s08HudState, setS08HudState] = useState<S08Hud>({
    killedCount: 0,
    killedW: false,
    killedE: false,
    killedS: false,
    activeWing: null,
    overloadPct: 0,
    overloadRemSec: 0,
    overloadPaused: false,
    surveyorActive: false,
  });
  const s09ConfirmExtractRef = useRef<boolean>(false);
  const s09RelayStateRef = useRef<S09Relays>({ lastAlive: 4, warnedFirst: false, clockTick: 0 });
  const [s09RelaysAlive, setS09RelaysAlive] = useState<number>(4);
  const [s09BreakerTripped, setS09BreakerTripped] = useState<boolean>(false);
  const s09BreakerTrippedRef = useRef<boolean>(false);
  const [s09LiveClock, setS09LiveClock] = useState<string>(() => new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC');
  const [s09LocalClock, setS09LocalClock] = useState<string>(() => new Date().toLocaleTimeString());
  const s06SurveyorRef = useRef<S06Surveyor>({
    mode: 'PATROL',
    wpIndex: 0,
    goalX: 15.5,
    goalY: 13.5,
    nextBfsAt: 0,
    stepX: 21.5,
    stepY: 7.5,
    losConfirm: 0,
    losLost: 0,
    searchPause: 0,
    contactCd: 0,
    recoilPause: 0,
    lingerTimer: 0,
    lastQuadX: 0,
    lastQuadY: 3,
    prevCamX: 2.5,
    prevCamY: 28.5,
    noiseX: null,
    noiseY: null,
    noisePriority: 0,
  });
  const [showDepthSelector, setShowDepthSelector] = useState<boolean>(false);
  useEffect(() => {
    if (!showDevTools) setShowDepthSelector(false);
  }, [showDevTools]);
  const startInNacht = mode === 'SANDBOX' && (Boolean(initialNacht) || Boolean(nachtCoop));
  const [combatRangeActive, setCombatRangeActive] = useState<boolean>(() => Boolean(initialCombatRange) && !startInNacht);
  const [nachtTestActive, setNachtTestActive] = useState<boolean>(() => startInNacht);
  const [mapLabActive, setMapLabActive] = useState<boolean>(false);
  const [showMapEditor, setShowMapEditor] = useState<boolean>(false);
  const [showGvConfrontation, setShowGvConfrontation] = useState<boolean>(false);
  const [showRangeMenu, setShowRangeMenu] = useState<boolean>(false);
  const [rangeWave, setRangeWave] = useState<number>(1);
  const [rangeArmed, setRangeArmed] = useState<boolean>(() => Boolean(initialCombatRange) || startInNacht);
  const rangeArmedRef = useRef<boolean>(Boolean(initialCombatRange) || startInNacht);
  const [floorTransition, setFloorTransition] = useState<FloorTransition | null>(null);
  const [showNachtDevPanel, setShowNachtDevPanel] = useState<boolean>(false);
  const [megaDebugFlags, setMegaDebugFlags] = useState<MegaDebugFlags>({ showBoundaries: false, highlightStalker: false, disableEnemies: false, freePurchases: false });
  const helixPassesRef = useRef<{ asc: number; desc: number }>({ asc: 0, desc: 0 });

  useEffect(() => {
    setMegaDepth(mode === 'SANDBOX' ? Math.max(0, Math.min(9, Math.floor(initialMegaDepth ?? 0))) : 0);
    const useNacht = mode === 'SANDBOX' && (Boolean(initialNacht) || Boolean(nachtCoop));
    const useRange = mode === 'SANDBOX' && Boolean(initialCombatRange) && !useNacht;
    setCombatRangeActive(useRange);
    if (useNacht) {
      setNachtTestActive(true);
      rangeArmedRef.current = true;
      setRangeArmed(true);
    } else if (!megaStoryRef.current.thirdEndingNachtLocked) {
      setNachtTestActive(false);
    }
    if (useRange) {
      rangeArmedRef.current = false;
      setRangeArmed(false);
    }
  }, [mode, bossKey, seedKey, initialMegaDepth, initialCombatRange, initialNacht, nachtCoop]);

  const activeNachtMapId: NachtMapId = nachtCoop?.mapId ?? 'OUTPOST_NACHT';

  const layout = useMemo<DungeonLayout>(() => {
    if (mode === 'POST_BOSS') return getPostBossDungeon(bossKey || 'Zealot');
    if (mode === 'NODE_MAZE') return generateProceduralDungeon(seedKey || `act-${act}-maze`, act);
    if (mapLabActive) return getMegaMapLab();
    if (nachtTestActive) return getMegaNachtTestMap(activeNachtMapId);
    if (combatRangeActive) return getMegaCombatTestRange();
    return getMegastructureSector(megaDepth);
  }, [mode, bossKey, seedKey, act, megaDepth, combatRangeActive, nachtTestActive, mapLabActive, activeNachtMapId]);

  const leavingMegaRef = useRef<boolean>(false);
  const onMegaDepthChangeRef = useRef(onMegaDepthChange);
  onMegaDepthChangeRef.current = onMegaDepthChange;

  useEffect(() => {
    if (
      layout.megastructure &&
      !combatRangeActive &&
      !nachtTestActive &&
      !mapLabActive &&
      !leavingMegaRef.current
    ) {
      onMegaDepthChangeRef.current?.(megaDepth);
    }
  }, [layout.megastructure, combatRangeActive, nachtTestActive, mapLabActive, megaDepth]);

  const theme = useMemo(() => resolveBiomeConfig(layout, bossKey), [layout, bossKey]);
  const grid = layout.grid;
  const solidScenery = useMemo(() => computeSolidScenerySet(layout), [layout]);
  const rendererStateRef = useRef<FpsRendererState | null>(null);
  const layerCacheRef = useRef<Map<string, LiveGeoState>>(new Map());
  const liveGeoRef = useRef<LiveGeoState>(buildLiveGeoForLayer(layout, layout.megaLayerId));
  const loopWindingRef = useRef<Map<string, { lastAngle: number; accum: number; triggered: boolean }>>(new Map());
  const s01StraightRepeatRef = useRef<number>(0);
  const turnBackStateRef = useRef<
    Map<string, TurnBackState>
  >(new Map());
  const pendingSpawnRef = useRef<PendingSpawn | null>(null);
  const jumpQueuedRef = useRef<boolean>(false);
  const touchFireHeldRef = useRef<boolean>(false);
  const mouseFireHeldRef = useRef<boolean>(false);
  const zealotDoorRef = useRef<{ x: number; y: number } | null>(null);
  const hasZealotTriad = useMemo(() => hasZealotMegastructureTriad(masterDeck), [masterDeck]);
  const hasZealotTriadRef = useRef<boolean>(hasZealotTriad);
  hasZealotTriadRef.current = hasZealotTriad;
  const transitionTimersRef = useRef<number[]>([]);
  const perfOverlayRef = useRef<HTMLPreElement | null>(null);
  const perfAccumRef = useRef<PerfAccum>({
    lastRaf: 0,
    lastPaint: 0,
    frameMs: [] as number[],
    jsMs: [] as number[],
    rayMs: [] as number[],
    putMs: [] as number[],
    drawMs: [] as number[],
    overlayMs: [] as number[],
    automapMs: [] as number[],
  });
  const stalkerEnabledRef = useRef(stalkerEnabled);
  stalkerEnabledRef.current = stalkerEnabled;
  const megaDebugEnabledRef = useRef(megaDebugEnabled);
  megaDebugEnabledRef.current = megaDebugEnabled || combatRangeActive || nachtTestActive || mapLabActive;
  const megaDebugFlagsRef = useRef(megaDebugFlags);
  megaDebugFlagsRef.current = megaDebugFlags;
  const layoutRef = useRef(layout);
  layoutRef.current = layout;
  const floorTransitionPhaseRef = useRef<string | null>(null);
  floorTransitionPhaseRef.current = floorTransition?.phase ?? null;

  useEffect(() => {
    if (!megaDebugEnabled && !combatRangeActive && !nachtTestActive) {
      const reset = { showBoundaries: false, highlightStalker: false, disableEnemies: false, freePurchases: false };
      megaDebugFlagsRef.current = reset;
      setMegaDebugFlags(reset);
    }
  }, [megaDebugEnabled, combatRangeActive, nachtTestActive]);

  useEffect(() => installDebugHarness(game), [megaDebugEnabled, combatRangeActive, nachtTestActive, layout.id]);

  useEffect(() => {
    wakeOrRestStalker(game);
  }, [stalkerEnabled, layout.megastructure, layout.stalkerProfile]);

  const [entities, setEntities] = useState<DungeonEntity[]>(() => buildEntitiesForLayout(layout, layout.act || act));
  const [usedShrineIds, setUsedShrineIds] = useState<Set<string>>(() => new Set());
  const [offeringEntity, setOfferingEntity] = useState<DungeonEntity | null>(null);
  const [activeShrine, setActiveShrine] = useState<DungeonShrine | null>(null);
  const [activeTerminal, setActiveTerminal] = useState<MegaTerminal | null>(null);
  const [megaStory, setMegaStory] = useState<MegaStoryState>(() => {
    const saved = readMegaStoryState();
    const resumeDepth =
      mode === 'SANDBOX' ? Math.max(0, Math.min(9, Math.floor(initialMegaDepth ?? 0))) : 0;
    if (mode === 'SANDBOX' && !initialCombatRange && resumeDepth >= 3 && !saved.hasMegaWeapon) {
      const priorPreset = buildMegaStoryForDepth(resumeDepth);
      return writeMegaStoryState({
        hasMegaWeapon: true,
        gvUploaded: saved.gvSevered || Boolean(saved.megaEnding) ? saved.gvUploaded : true,
        relaysUnlocked: {
          ...priorPreset.relaysUnlocked,
          ...saved.relaysUnlocked,
        },
      });
    }
    return saved;
  });
  const megaStoryRef = useRef<MegaStoryState>(megaStory);
  megaStoryRef.current = megaStory;
  const [gvCommLine, setGvCommLine] = useState<string>('');
  const gvCommTimerRef = useRef<number | null>(null);
  const helixPassCountRef = useRef<number>(0);
  const s03SpiralRef = useRef<S03Spiral>({
    prevAng: -Math.PI / 2,
    totalAngle: 0,
    wrapOffset: 0,
    upwardClimbRad: 0,
    termPhase: 'WAITING',
    termKillAt: 0,
    deadPassedAngle: null,
    deadLoopConfirmed: false,
    bridgeUnlocked: false,
    fallLoops: 0,
  });

  const syncSector03SpiralFloor = useCallback((geo: LiveGeoState, _curAng: number) => layHelixFloor(game, geo, _curAng), []);
  const [gvInstallAnim, setGvInstallAnim] = useState<boolean>(false);
  const [sector00Boot, setSector00Boot] = useState<'NONE' | 'CRASH' | 'SCAN' | 'VOID_HOLD' | 'REBUILD' | 'FLASH'>('NONE');
  const sector00BootTimersRef = useRef<number[]>([]);
  const [relayGame, setRelayGame] = useState<RelayGame>({ pos: 15, dir: 1, locks: 0, flash: 'NONE' });
  const [s00SpoofReg, setS00SpoofReg] = useState<[number, number, number, number]>([0, 0, 0, 0]);
  const [s01LoopBreak, setS01LoopBreak] = useState<S01LoopBreak>({ broken: [], flash: 'NONE' });

  const pushGvComm = useCallback((line: string, durationMs = 6800) => {
    setGvCommLine(line);
    if (gvCommTimerRef.current) window.clearTimeout(gvCommTimerRef.current);
    if (line) {
      gvCommTimerRef.current = window.setTimeout(() => {
        setGvCommLine('');
      }, durationMs);
    }
  }, []);

  useEffect(() => {
    if (
      layout.megastructure &&
      layout.id !== 'mega-combat-test-range' &&
      layout.id !== 'mega-nacht-test' &&
      layout.id !== 'mega-map-lab'
    ) {
      const st = megaStoryRef.current;
      if (st.gvSevered || st.megaEnding === 'SEVERANCE' || st.megaEnding === 'THIRD_PATH') {
        return;
      }
      if (megaDepth === 6) {
        pushGvComm('', 0);
        return;
      }
      if (megaDepth === 7) {
        pushGvComm(
          'GV // "I can see you again, there must have been a power cycle. You’ll have to remake these connections yourself, don’t take too long."',
          8800
        );
        return;
      }
      if (megaDepth >= 4 && !st.gvUploaded) {
        pushGvComm('CH-R // [CARRIER STATIC — NO UPLINK MOUNTED]', 4800);
        return;
      }
      if (megaDepth === 0) return;
      const line = GV_SECTOR_COMMS[megaDepth];
      if (line) pushGvComm(line, 7200);
    }
  }, [layout.megastructure, layout.id, megaDepth, sectorResetTick, pushGvComm]);

  useEffect(() => {
    if (layout.id !== 'mega-nacht-test') return;
    try { ChiptuneAudio.playNachtBunker?.(1.2); } catch {}
    return () => {
      try { ChiptuneAudio.playDungeon?.(1.4); } catch {}
    };
  }, [layout.id]);

  useEffect(() => {
    if (
      !activeTerminal ||
      activeTerminal.kind !== 'RELAY_LOCK' ||
      !activeTerminal.relayId ||
      megaStory.relaysUnlocked[activeTerminal.relayId]
    ) {
      return;
    }
    if (activeTerminal.relayId === 'sysadmin-00') {
      setS00SpoofReg([0, 0, 0, 0]);
      return;
    }
    if (activeTerminal.relayId === 'loop-01') {
      setS01LoopBreak({ broken: [], flash: 'NONE' });
      return;
    }
    setRelayGame({ pos: 12, dir: 1, locks: 0, flash: 'NONE' });
    let rafId = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setRelayGame((prev) => {
        const speed = 78 + prev.locks * 26;
        let nextPos = prev.pos + prev.dir * speed * dt;
        let nextDir = prev.dir;
        if (nextPos >= 96) {
          nextPos = 96;
          nextDir = -1;
        } else if (nextPos <= 4) {
          nextPos = 4;
          nextDir = 1;
        }
        return { ...prev, pos: nextPos, dir: nextDir };
      });
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [activeTerminal, megaStory.relaysUnlocked]);
  const [terminalEntryIdx, setTerminalEntryIdx] = useState<number>(0);
  const [mapExpanded, setMapExpanded] = useState<boolean>(false);
  const [wayfinderLit, setWayfinderLit] = useState<boolean>(false);
  const [interactTarget, setInteractTarget] = useState<InteractTarget | null>(null);
  const [whisperText, setWhisperText] = useState<string>('');
  const [whisperKind, setWhisperKind] = useState<'DEFAULT' | 'CRITICAL' | 'GASLIGHT'>('DEFAULT');
  const [hasMovedOnce, setHasMovedOnce] = useState<boolean>(false);
  const [isTouchMode, setIsTouchMode] = useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(pointer: coarse)').matches
      : false
  );
  const [isPointerLocked, setIsPointerLocked] = useState<boolean>(false);
  const [stickKnob, setStickKnob] = useState<StickKnob>({
    x: 0,
    y: 0,
    active: false,
  });

  // 60 FPS continuous simulation state (no React re-render per frame!)
  const startAngle = DIR_VECTORS[layout.start.dir]?.angle ?? -Math.PI / 2;
  const camRef = useRef<FpsCameraState>({
    x: layout.start.x + 0.5,
    y: layout.start.y + 0.5,
    angle: startAngle,
    pitch: 0,
    eyeZ: (layout.floorH ? layout.floorH[layout.start.y]?.[layout.start.x] ?? 0 : 0) + 0.5,
    landingRecoil: 0,
    stepBob: 0,
    bobOffsetY: 0,
    strafeTilt: 0,
    moveSpeedNorm: 0,
    isTouch: isTouchMode,
    bumpOffset: 0,
    bumpDirX: 0,
    bumpDirY: 0,
    lastTick: performance.now(),
  });

  const simRef = useRef<FpsSim>({
    velX: 0,
    velY: 0,
    stridePhase: 0,
    stepIndex: 0,
    exited: false,
    lastPromptKey: '',
    lastFloorLoreKey: '',
    shiftWalkAccum: 0,
    lastShiftTime: performance.now(),
    nextGroanTime: performance.now() + 14000,
    nextCarrierTime: performance.now() + 9000 + Math.random() * 8000,
    velZ: 0,
    lastSafeX: layout.start.x + 0.5,
    lastSafeY: layout.start.y + 0.5,
    lastSafeZ: (layout.floorH ? layout.floorH[layout.start.y]?.[layout.start.x] ?? 0 : 0) + 0.5,
    shiftStates: (layout.shiftZones || []).map((z) => z.active),
    compassBias: 0,
    elevOverrideText: '',
    elevOverrideUntil: 0,
    nextGlitchAt: performance.now() + 26000 + Math.random() * 20000,
    portalLatchBox: null as { x0: number; y0: number; x1: number; y1: number } | null,
    lastHudUpdate: 0,
    lastAutomapAt: 0,
    lastAutomapX: -999,
    lastAutomapY: -999,
    lastAutomapAng: -999,
    lastAutomapLayer: '',
  });

  const keysRef = useRef(new Set<string>());
  const joyVecRef = useRef<JoyVec>({ x: 0, y: 0, touchId: null as number | null, originX: 0, originY: 0 });
  const touchLookRef = useRef<TouchLook>({ touchId: null as number | null, lastX: 0, lastY: 0 });
  const dragLookRef = useRef<DragLook>({ active: false, lastX: 0, lastY: 0, totalDist: 0, wasLocked: false });
  const visitedRef = useRef<Set<string>>(new Set());
  const triggeredLoreRef = useRef<Set<string>>(new Set());
  const combatRangeActionsRef = useRef<CombatRangeActions>({ enter: () => {}, enterNacht: () => {}, respawn: () => {}, fire: () => {}, interact: () => {}, resetStory: () => {} });
  const megaEnemiesRef = useRef<FpsMegaEnemy[]>([]);
  const megaProjectilesRef = useRef<FpsMegaProjectile[]>([]);
  const ARC_LANCE_MAX_CHARGE = 12;
  const ARC_LANCE_OVERHEAT_SEC = 3.1;
  const ARC_LANCE_FIRE_CD = 0.20;
  const ARC_LANCE_BOLT_SPEED = 48.0;
  const ARC_LANCE_BOLT_LIFE = 1.05;
  const ARC_LANCE_CONVERGE_RANGE = 26.0;
  const PISTOL_MAX_MAG = 10;
  const PISTOL_FIRE_CD = 0.15;
  const PISTOL_RELOAD_SEC = 1.15;
  const PISTOL_BOLT_SPEED = 65.0;
  const PISTOL_BOLT_LIFE = 0.85;
  const megaLoadoutRef = useRef<Record<MegaWeaponId, MegaWeaponRuntimeState>>(createInitialMegaLoadout());
  const megaWeaponRef = useRef<FpsMegaWeaponState>({
    equipped: startInNacht || Boolean(initialCombatRange) || megaStory.hasMegaWeapon,
    weaponId: startInNacht ? 'PISTOL' : 'ARC_LANCE',
    fireFlash: 0,
    recoil: 0,
    charge: startInNacht ? NACHT_WEAPON_STATS.PISTOL.magSize : ARC_LANCE_MAX_CHARGE,
    maxCharge: startInNacht ? NACHT_WEAPON_STATS.PISTOL.magSize : ARC_LANCE_MAX_CHARGE,
    overheated: false,
    manualVent: false,
    overheatTimer: 0,
    overheatDuration: startInNacht ? NACHT_WEAPON_STATS.PISTOL.reloadSec : ARC_LANCE_OVERHEAT_SEC,
    ads: 0,
    equipAnim: 1,
  });
  useEffect(() => {
    if (!combatRangeActive) return;
    rangeArmedRef.current = true;
    setRangeArmed(true);
    megaWeaponRef.current.equipped = true;
    megaWeaponRef.current.equipAnim = 1;
  }, [combatRangeActive]);
  const adsHeldRef = useRef<boolean>(false);
  const adsBlendRef = useRef<number>(0);
  const [isAds, setIsAds] = useState<boolean>(false);
  const wantResumeLockRef = useRef<boolean>(false);
  const wasModalOpenRef = useRef<boolean>(false);

  const resumePointerLock = useCallback(() => {
    if (isTouchMode) return;
    wantResumeLockRef.current = true;
    const el = canvasRef.current;
    if (!el?.requestPointerLock || document.pointerLockElement === el) {
      if (document.pointerLockElement === el) wantResumeLockRef.current = false;
      return;
    }
    try {
      const res = el.requestPointerLock() as unknown as Promise<void> | undefined;
      if (res && typeof res.then === 'function') {
        res.then(() => {
          wantResumeLockRef.current = false;
        }).catch(() => {});
      }
    } catch {}
  }, [isTouchMode]);
  const megaCombatRef = useRef<MegaCombat>({
    hp: 100,
    maxHp: 100,
    shield: startInNacht ? 0 : 100,
    maxShield: startInNacht ? 0 : 100,
    hpRegenDelay: 0,
    hpRegenerating: false,
    equipBoot: 0,
    hurtFlash: 0,
    hitmarker: 0,
    hitmarkerKill: false,
    hitmarkerCrit: false,
    crosshairBloom: 0,
    hurtDirAngle: null as number | null,
    hurtDirTimer: 0,
    fireCooldown: 0,
    rechargeAcc: 0,
    rechargeDelay: 0,
    stalkerStunTimer: 0,
    stalkerStunImmuneTimer: 0,
    weaponGraceTimer: 0,
    recoilPitch: 0,
    enemyTimers: {} as Record<string, number>,
  });
  const megaEnemyAiRef = useRef<Record<string, MegaEnemyAiState>>({});
  const [megaHudCombat, setMegaHudCombat] = useState<MegaHudCombat>({
    hp: 100,
    maxHp: 100,
    shield: startInNacht ? 0 : 100,
    weaponId: startInNacht ? 'PISTOL' : 'ARC_LANCE',
    charge: startInNacht ? NACHT_WEAPON_STATS.PISTOL.magSize : ARC_LANCE_MAX_CHARGE,
    maxCharge: startInNacht ? NACHT_WEAPON_STATS.PISTOL.magSize : ARC_LANCE_MAX_CHARGE,
    overheated: false,
    manualVent: false,
    overheatTimer: 0,
    overheatDuration: startInNacht ? NACHT_WEAPON_STATS.PISTOL.reloadSec : ARC_LANCE_OVERHEAT_SEC,
    hurtFlash: 0,
    hitmarker: 0,
    hpRegenerating: false,
    hpRegenDelay: 0,
    equipBoot: 0,
    hitmarkerKill: false,
    hitmarkerCrit: false,
    crosshairBloom: 0,
    hurtRelAngle: 0,
    hurtDirAlpha: 0,
    graceTimer: 0,
    hostilesAlive: 0,
    hostilesTotal: 0,
  });
  const megaHudSyncRef = useRef(0);

  const nachtSessionRef = useRef<NachtSessionState>(createEmptyNachtSession());
  const nachtGameOverRef = useRef<boolean>(false);
  const [nachtMinimapHidden, setNachtMinimapHidden] = useState<boolean>(false);
  const nachtMinimapHiddenRef = useRef<boolean>(false);
  const [nachtStatsOpen, setNachtStatsOpen] = useState<boolean>(false);
  const nachtStatsOpenRef = useRef<boolean>(false);
  const nachtTabDownAtRef = useRef<number>(0);
  const nachtTabOpenedOnDownRef = useRef<boolean>(false);
  const [nachtGameOver, setNachtGameOver] = useState<NachtGameOver | null>(null);
  const [nachtHud, setNachtHud] = useState<NachtHud>({
    round: 1,
    roundBadge: 'I',
    wavePhase: 'INTRO',
    phaseTimer: 2.0,
    isHoundWave: false,
    remaining: 6,
    kills: 0,
    headshots: 0,
    barriersRepaired: 0,
    bestRound: 1,
    bannerText: '',
    bannerSub: '',
    bannerTimer: 0,
    bannerTone: 'NORMAL',
    points: 500,
    totalPointsEarned: 500,
    pointPopups: [],
    weapons: ['PISTOL'],
    activeWeaponSlot: 0,
    activeMag: NACHT_WEAPON_STATS.PISTOL.magSize,
    activeReserve: 30,
    weaponAmmos: {
      PISTOL: {
        mag: NACHT_WEAPON_STATS.PISTOL.magSize,
        reserve: 30,
      },
    },
    doublePointsTimer: 0,
    instaKillTimer: 0,
    nukeFlash: 0,
    curFloor: 1,
    unlockedZones: { SPAWN: true, HELP_ROOM: false, UPSTAIRS: false },
    mysteryBoxPhase: 'IDLE',
    mysteryBoxLabel: '',
    perks: { VITAL_CORE: false, SERVO_LOADER: false, OVERDRIVE_AMP: false },
    upgradedWeapons: {},
    packAPunchPhase: 'IDLE',
    radioOn: false,
  });
  const syncNachtWeaponToRef = useCallback(
    (ns: NachtSessionState, opts?: { equipAnimVal?: number; preserveAim?: boolean }) => {
      const wid = (ns.weapons[ns.activeWeaponSlot] ?? ns.weapons[0] ?? 'PISTOL') as MegaWeaponId;
      const stats = getNachtWeaponEffectiveStats(ns, wid);
      const ammo = ns.ammo[wid] ?? { mag: stats.magSize, reserve: stats.maxReserve };
      const mw = megaWeaponRef.current;
      mw.equipped = true;
      mw.weaponId = wid;
      mw.maxCharge = stats.magSize;
      mw.charge = Math.max(0, Math.min(stats.magSize, ammo.mag));
      mw.overheated = false;
      mw.manualVent = false;
      mw.overheatTimer = 0;
      mw.overheatDuration = stats.reloadSec;
      mw.upgraded = stats.upgraded;
      if (!opts?.preserveAim) {
        mw.fireFlash = 0;
        mw.recoil = 0;
        mw.equipAnim = opts?.equipAnimVal ?? 1;
      }
    },
    [],
  );
  const medStationUsesRef = useRef<Record<string, number>>({});


  const createUplinkStagePuzzle = useCallback(() => {
    const pool = [
      '09', '1A', '2C', '3E', '4F', '5B', '61', '7D',
      '84', '92', 'A7', 'B3', 'C8', 'D5', 'E1', 'F4',
      '1F', '2E', '3A', '4C', '59', '6E', '73', '8B',
    ];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }
    const buffer = pool.slice(0, 12);
    const idxs = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
    for (let i = idxs.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = idxs[i];
      idxs[i] = idxs[j];
      idxs[j] = tmp;
    }
    const targetSeq = [buffer[idxs[0]], buffer[idxs[1]], buffer[idxs[2]]];
    return { buffer, targetSeq };
  }, []);

  const [uplinkGame, setUplinkGame] = useState<UplinkGame>(() => {
    const init = {
      buffer: ['4F', '1A', 'C8', '7D', '92', '09', 'B3', 'E1', '2C', '61', 'D5', '3E'],
      targetSeq: ['4F', '92', 'D5'],
    };
    return { stage: 0, waveTriggered: 0, matched: 0, targetSeq: init.targetSeq, buffer: init.buffer, flash: 'NONE' };
  });
  const uplinkGameRef = useRef(uplinkGame);
  uplinkGameRef.current = uplinkGame;

  const resetUplinkGame = useCallback(() => {
    const p = createUplinkStagePuzzle();
    const next = {
      stage: 0,
      waveTriggered: 0,
      matched: 0,
      targetSeq: p.targetSeq,
      buffer: p.buffer,
      flash: 'NONE' as const,
    };
    uplinkGameRef.current = next;
    setUplinkGame(next);
  }, [createUplinkStagePuzzle]);

  const seedMegaEnemiesForLayout = useCallback((ly: DungeonLayout) => seedSectorEnemies(game, ly), [resetUplinkGame]);

  const hasLineOfSight = useCallback((x0: number, y0: number, x1: number, y1: number, grid: number[][]) => canSeeAcross(game, x0, y0, x1, y1, grid), []);


  const stalkerRef = useRef<FpsStalkerState>({
    active: false,
    x: 16.5,
    y: 12.5,
    phase: 'DORMANT',
    agitation: 0,
    stareTimer: 0,
    blackoutAlpha: 0,
    stridePhase: 0,
    alertMode: 'IDLE',
  });
  const stalkerAuxRef = useRef<StalkerAux>({
    stepAccum: 0,
    hiddenTimer: 0,
    stareSfxCooldown: 0,
    humCooldown: 8,
    orbitDir: 1,
    catchCount: 0,
    dormantTimer: 32,
    perchTimer: 0,
    encounters: 0,
    corneredTimer: 0,
    retreatElapsed: 0,
  });
  const whisperTimerRef = useRef<number | null>(null);
  const hasMovedRef = useRef(false);

  // Latest state mirrors for the 60 FPS RAF loop
  const entitiesRef = useRef(entities);
  entitiesRef.current = entities;
  const initialUsedShrineIdsRef = useRef(initialUsedShrineIds);
  initialUsedShrineIdsRef.current = initialUsedShrineIds;
  const usedShrinesRef = useRef(usedShrineIds);
  usedShrinesRef.current = usedShrineIds;
  const wayfinderRef = useRef(wayfinderLit);
  wayfinderRef.current = wayfinderLit;
  const onRequestPauseRef = useRef(onRequestPause);
  onRequestPauseRef.current = onRequestPause;
  const isPausedRef = useRef(isPaused);
  isPausedRef.current = isPaused;
  const wasPointerLockedRef = useRef(false);
  const suppressNextUnlockPauseRef = useRef(false);
  const lastUnlockPauseAtRef = useRef(0);
  const coopMenuOpenRef = useRef(false);
  coopMenuOpenRef.current = Boolean(isPaused && nachtCoop?.mode === 'COOP');
  const modalPausedRef = useRef(false);
  modalPausedRef.current = Boolean(
    offeringEntity ||
      activeShrine ||
      activeTerminal ||
      mapExpanded ||
      showDepthSelector ||
      showNachtDevPanel ||
      nachtGameOver ||
      (isPaused && nachtCoop?.mode !== 'COOP') ||
      floorTransition?.phase === 'ARMING' ||
      floorTransition?.phase === 'CLOSING' ||
      floorTransition?.phase === 'HOLD'
  );
  const liveTerminalCombatRef = useRef(false);
  liveTerminalCombatRef.current = Boolean(
    activeTerminal &&
      activeTerminal.id === 'term-02-core' &&
      layout.id === 'megastructure-02' &&
      !megaStory.relaysUnlocked['core-02'] &&
      !offeringEntity &&
      !activeShrine &&
      !mapExpanded &&
      !showDepthSelector &&
      !isPaused
  );
  const interactTargetRef = useRef<InteractTarget | null>(interactTarget);
  interactTargetRef.current = interactTarget;

  const showWhisper = useCallback(
    (text: string, durationMs = 5200, kind: 'DEFAULT' | 'CRITICAL' | 'GASLIGHT' = 'DEFAULT') => {
      setWhisperText(text);
      setWhisperKind(kind);
      if (whisperTimerRef.current) {
        window.clearTimeout(whisperTimerRef.current);
      }
      if (text) {
        whisperTimerRef.current = window.setTimeout(() => {
          setWhisperText((cur) => (cur === text ? '' : cur));
        }, durationMs);
      }
    },
    []
  );

  const screenShakeRef = useRef<ScreenShake>({
    timer: 0,
    duration: 0.75,
    intensity: 0,
  });
  const [securityAlarm, setSecurityAlarm] = useState<SecurityAlarm | null>(null);
  const securityAlarmTimerRef = useRef<number | null>(null);

  const triggerSecurityEvent = useCallback(
    (mode: 'YELLOW' | 'RED' | 'GREEN', title: string, sub: string, shakeIntensity = 13, shakeDuration = 0.85) => {
      screenShakeRef.current = { timer: shakeDuration, duration: shakeDuration, intensity: shakeIntensity };
      setSecurityAlarm({ mode, title, sub });
      if (securityAlarmTimerRef.current) window.clearTimeout(securityAlarmTimerRef.current);
      securityAlarmTimerRef.current = window.setTimeout(() => setSecurityAlarm(null), 4600);
      try {
        ChiptuneAudio.playSecurityAlarm?.(mode);
        if (mode === 'GREEN') {
          ChiptuneAudio.playBulkheadUnseal?.();
          ChiptuneAudio.playStructuralShift?.(0, 0.88);
        } else if (mode === 'RED') {
          ChiptuneAudio.playStructuralShift?.(0, 0.96);
          ChiptuneAudio.playBulkheadClunk?.();
        } else {
          ChiptuneAudio.playStructuralShift?.(0, 0.72);
        }
      } catch {}
    },
    []
  );

  const sector02SpawnerRef = useRef<S02Spawner>({ breatherCd: 0, inBreather: false, waveNum: 0, serial: 0 });

  const spawnSector02SingleEnemy = useCallback((preferredKind?: 'SPECIMEN' | 'CONSTRUCT', slotIdx?: number) => spawnCoreGuard(game, preferredKind, slotIdx), []);

  const startSector02Lockdown = useCallback(() => beginCoreLockdown(game), [pushGvComm, showWhisper, spawnSector02SingleEnemy]);

  const tickSector02Pressure = useCallback((dt: number, aiFrozen: boolean) => tickCoreLockdown(game, dt, aiFrozen), [showWhisper, spawnSector02SingleEnemy]);

  useEffect(() => {
    return () => {
      if (whisperTimerRef.current) window.clearTimeout(whisperTimerRef.current);
      for (const tid of transitionTimersRef.current) window.clearTimeout(tid);
      transitionTimersRef.current = [];
      if (document.pointerLockElement === canvasRef.current) {
        try {
          document.exitPointerLock?.();
        } catch {}
      }
    };
  }, []);

  // Initialize / reset layout state when entering a new floor or seed
  useEffect(() => enterLayout(game), [layout, sectorResetTick, mode, act, showWhisper]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    camRef.current.isTouch = isTouchMode;
  }, [isTouchMode]);

  // Preload creature sprite textures
  useEffect(() => {
    for (const ent of entities) {
      const url = getCardArtUrl(ent.card);
      if (!url || spriteCacheRef.current.has(url)) continue;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = url;
      spriteCacheRef.current.set(url, img);
    }
  }, [entities]);

  // Exit pointer lock & clear stuck keys/ADS on modal open; auto-resume pointer lock on close
  useEffect(() => {
    const anyModal = Boolean(
      offeringEntity || activeShrine || activeTerminal || mapExpanded || showDepthSelector || showNachtDevPanel || showMapEditor || showGvConfrontation || showRangeMenu || nachtGameOver || isPaused
    );
    if (anyModal) {
      wasModalOpenRef.current = true;
      keysRef.current.clear();
      dragLookRef.current.active = false;
      adsHeldRef.current = false;
      setIsAds(false);
      joyVecRef.current.x = 0;
      joyVecRef.current.y = 0;
      joyVecRef.current.touchId = null;
      touchFireHeldRef.current = false;
      mouseFireHeldRef.current = false;
      setStickKnob({ x: 0, y: 0, active: false });
      if (document.pointerLockElement === canvasRef.current) {
        suppressNextUnlockPauseRef.current = true;
        try {
          document.exitPointerLock?.();
        } catch {}
      }
    } else if (wasModalOpenRef.current) {
      wasModalOpenRef.current = false;
      resumePointerLock();
    }
  }, [offeringEntity, activeShrine, activeTerminal, mapExpanded, showDepthSelector, showNachtDevPanel, showMapEditor, showGvConfrontation, showRangeMenu, nachtGameOver, isPaused, resumePointerLock]);

  // Pointer lock state listener — also triggers pause menu on single ESC exit from pointer lock
  useEffect(() => {
    const onLockChange = () => {
      const locked = document.pointerLockElement === canvasRef.current;
      const wasLocked = wasPointerLockedRef.current;
      wasPointerLockedRef.current = locked;
      setIsPointerLocked(locked);
      if (wasLocked && !locked) {
        if (suppressNextUnlockPauseRef.current) {
          suppressNextUnlockPauseRef.current = false;
          return;
        }
        if (
          !modalPausedRef.current &&
          !stealthModeRef.current &&
          !isPausedRef.current &&
          !simRef.current.exited
        ) {
          lastUnlockPauseAtRef.current = performance.now();
          onRequestPauseRef.current?.();
        }
      }
    };
    document.addEventListener('pointerlockchange', onLockChange);
    return () => document.removeEventListener('pointerlockchange', onLockChange);
  }, []);

  const triggerSafeExit = useCallback(() => leaveForMenu(game), [layout.exit.label, onExit, showWhisper]);

  const jumpToMegaSector = useCallback(
    (depth: number, spawnKind: 'START' | 'ASCENT' = 'START') => goToSector(game, depth, spawnKind),
    [megaDepth, combatRangeActive, nachtTestActive, mapLabActive, resetUplinkGame, showWhisper]
  );

  const enterCombatTestRange = useCallback(
    (_armed = false) => goToCombatRange(game, _armed),
    [combatRangeActive, showWhisper]
  );

  const enterNachtTest = useCallback(
    (_armed = false) => goToNacht(game, _armed),
    [nachtTestActive, activeNachtMapId, showWhisper]
  );

  const initialNachtBootedRef = useRef<boolean>(false);
  const nachtCoopRef = useRef<NachtCoopConfig | null>(nachtCoop);
  nachtCoopRef.current = nachtCoop;
  const coopChannelRef = useRef<RealtimeChannel | null>(null);
  const downedStateRef = useRef<DownedState>({
    downed: false,
    dead: false,
    bleedTimer: 0,
    reviveTargetId: null as string | null,
    reviveTargetName: null as string | null,
    reviveProgress: 0,
    prevWeaponId: null as MegaWeaponId | null,
  });
  const meleeStateRef = useRef<MeleeState>({ cooldown: 0, slashFlash: 0 });
  const [stealthMode, setStealthMode] = useState<boolean>(false);
  const stealthModeRef = useRef<boolean>(false);
  stealthModeRef.current = stealthMode;
  const stealthAudioSavedRef = useRef<{ music: number; sfx: number } | null>(null);
  const stealthBotRef = useRef<StealthBot>({ strafeDir: 1, strafeTimer: 0 });

  useEffect(() => hideAsJobPage(game), [stealthMode]);

  useEffect(() => {
    const onStealthKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === '`' || e.key === '~' || e.code === 'Backquote') {
        e.preventDefault();
        e.stopPropagation();
        setStealthMode((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onStealthKey, true);
    return () => window.removeEventListener('keydown', onStealthKey, true);
  }, []);
  const grenadesRef = useRef<GrenadeBelt>({ count: 2, cooldown: 0 });
  const liveGrenadesRef = useRef<
    Array<LiveGrenade>
  >([]);
  const reviveKeyHeldRef = useRef(false);
  const barrierHoldTimerRef = useRef(0);
  const [coopCombatHud, setCoopCombatHud] = useState<CoopCombatHud>({
    downed: false,
    dead: false,
    bleedTimer: 0,
    reviveTargetName: null as string | null,
    reviveProgress: 0,
    grenades: 2,
    meleeSlash: 0,
  });
  const coopHudLastPushRef = useRef(0);
  const performNachtMeleeRef = useRef<() => void>(() => {});
  const throwNachtGrenadeRef = useRef<() => void>(() => {});
  const gamepadStateRef = useRef<GamepadState>({
    rtPrev: false,
    ltPrev: false,
    xPrev: false,
    yPrev: false,
    bPrev: false,
    r3Prev: false,
    rbPrev: false,
    l3Prev: false,
    startPrev: false,
    selectPrev: false,
    sprintLatch: false,
  });
  const gamepadActionsRef = useRef<GamepadActions>({
    interact: () => {},
    vent: () => {},
    switchWeapon: (_id: MegaWeaponId) => {},
    togglePause: () => {},
    toggleScoreboard: () => {},
  });
  const coopEnemyTargetsRef = useRef(new Map<string, { x: number; y: number }>());
  const sendCoopIntent = useCallback((intent: NachtCoopClientIntent) => {
    const ch = coopChannelRef.current;
    if (!ch) return;
    ch.send({ type: 'broadcast', event: 'CLIENT_INTENT', payload: intent });
  }, []);
  const sendCoopHostEvent = useCallback((ev: NachtCoopHostEvent) => {
    const ch = coopChannelRef.current;
    if (!ch) return;
    ch.send({ type: 'broadcast', event: 'HOST_EVENT', payload: ev });
  }, []);
  const remoteCoopPlayersRef = useRef<
    Map<
      string,
      FpsCoopPlayer & RemoteCoopPlayer
    >
  >(new Map());

  useEffect(() => openCoopChannel(game), [nachtTestActive, nachtCoop]);
  useEffect(() => {
    const wantInitialNacht =
      mode === 'SANDBOX' &&
      (Boolean(initialNacht) ||
        Boolean(nachtCoop) ||
        (layout.megastructure && !combatRangeActive && !nachtCoop && Boolean(megaStoryRef.current.thirdEndingNachtLocked)));
    if (!initialNachtBootedRef.current && wantInitialNacht) {
      initialNachtBootedRef.current = true;
      if (nachtTestActive) {
        try {
          ChiptuneAudio.playBulkheadClunk?.();
          ChiptuneAudio.playNachtBunker?.(0.8);
        } catch {}
      } else {
        enterNachtTest(true);
      }
    }
  }, [mode, initialNacht, nachtCoop, layout.megastructure, combatRangeActive, nachtTestActive, enterNachtTest]);

  const enterMapLab = useCallback(() => goToMapLab(game), [mapLabActive, showWhisper]);

  const resetFullCampaignInGame = useCallback(() => wipeCampaign(game), [megaDepth, combatRangeActive, nachtTestActive, mapLabActive, resetUplinkGame, showWhisper]);

  const toggleS06TraceAction = useCallback(() => toggleS06Trace(game), [showWhisper]);

  const resetMegaStoryAction = useCallback(
    (scope: 'RELAYS' | 'WEAPON' | 'FULL' | 'CAMPAIGN' = 'FULL') => resetStory(game, scope),
    [resetFullCampaignInGame, showWhisper]
  );

  const triggerBulkheadOrExit = useCallback(
    (bh?: MegaBulkhead) => passBulkhead(game, bh),
    [layout.megastructure, megaDepth, combatRangeActive, nachtTestActive, mapLabActive, onExit, showWhisper, triggerSafeExit]
  );

  const activateShrine = useCallback(
    (shrine: DungeonShrine) => {
      if (usedShrinesRef.current.has(shrine.id)) {
        showWhisper('This shrine has already surrendered its blessing.');
        return;
      }
      if (shrine.kind === 'WAYFINDER_BRAZIER') {
        const allCells = new Set<string>();
        for (let y = 0; y < grid.length; y++) {
          for (let x = 0; x < grid[0].length; x++) {
            allCells.add(`${x},${y}`);
          }
        }
        visitedRef.current = allCells;
        setUsedShrineIds((prev) => new Set(prev).add(shrine.id));
        setWayfinderLit(true);
        showWhisper('Wayfinder Brazier ignited — all chambers revealed on your chart.');
        try {
          playSound('victory');
        } catch {}
      } else {
        setActiveShrine(shrine);
        try {
          playSound('draw');
        } catch {}
      }
    },
    [grid, showWhisper]
  );

  useEffect(() => {
    if (layout.id !== 'megastructure-06') return;
    const alreadyBroken = Boolean(megaStoryRef.current.relaysUnlocked?.['aux-breaker-06']);
    s06AmberRef.current = alreadyBroken;
    setS06AmberFlood(alreadyBroken);
    if (alreadyBroken && liveGeoRef.current.layerId !== '06-AMBER' && layout.megaLayers?.['06-AMBER']) {
      const ambGeo = buildLiveGeoForLayer(layout, '06-AMBER');
      liveGeoRef.current = ambGeo;
      simRef.current.shiftStates = ambGeo.shiftStates;
      simRef.current.lastAutomapLayer = '';
    }
    if (!alreadyBroken) {
      triggerSecurityEvent(
        'RED',
        'GV UPLINK INTERRUPTED',
        'NO CONNECTION // COLD-STORAGE FARADAY TRENCH',
        7,
        0.5
      );
      showWhisper('GV Uplink Interrupted. No Connection.', 5200, 'CRITICAL');
    }
  }, [layout, sectorResetTick, triggerSecurityEvent, showWhisper]);

  const interactWithCurrentTarget = useCallback(() => interact(game), [activateShrine, seedMegaEnemiesForLayout, showWhisper, triggerBulkheadOrExit]);

  const spawnS05AntibodyWave = useCallback((waveNum: 1 | 2) => spawnAntibodies(game, waveNum), []);

  triggerS08LoopbackBreachRef.current = () => breachLoopback(game);

  const tickSector05Siege = useCallback((dt: number, aiFrozen: boolean) => tickFirewallSiege(game, dt, aiFrozen), [pushGvComm, showWhisper, spawnS05AntibodyWave, triggerBulkheadOrExit]);

  const fireMegaWeapon = useCallback(() => fireWeapon(game), [hasLineOfSight, showWhisper]);

  const ventMegaWeapon = useCallback(() => ventWeapon(game), [showWhisper]);

  const switchMegaWeapon = useCallback((targetId: MegaWeaponId) => switchWeapon(game, targetId), [showWhisper]);

  useEffect(() => {
    combatRangeActionsRef.current = {
      enter: enterCombatTestRange,
      enterNacht: enterNachtTest,
      respawn: () => seedMegaEnemiesForLayout(layoutRef.current),
      fire: fireMegaWeapon,
      interact: interactWithCurrentTarget,
      resetStory: resetMegaStoryAction,
    };
  }, [enterCombatTestRange, enterNachtTest, seedMegaEnemiesForLayout, fireMegaWeapon, interactWithCurrentTarget, resetMegaStoryAction]);

  const reseedEntities = useCallback(() => {
    setEntities(buildEntitiesForLayout(layout, layout.act || act));
    showWhisper('New vessel apparitions slip through the stone.');
    try {
      playSound('draw');
    } catch {}
  }, [layout, act, showWhisper]);

  const handleConfirmSwap = (deckIndex: number) => {
    if (!offeringEntity) return;
    const offered = offeringEntity.card;
    const replaced = masterDeck[deckIndex];
    onSwapDeckCard?.(deckIndex, offered);
    setEntities((prev) => prev.filter((e) => e.id !== offeringEntity.id));
    setOfferingEntity(null);
    showWhisper(
      replaced
        ? `Bound ${getCardDisplayName(offered.name)} in place of ${getCardDisplayName(replaced.name)}.`
        : `Bound ${getCardDisplayName(offered.name)} to your deck.`
    );
    try {
      playSound('victory');
    } catch {}
  };

  const handleGrantBones = () => {
    if (!activeShrine) return;
    onShrineUsed?.(activeShrine.id);
    onGrantStartingBones?.(2);
    setUsedShrineIds((prev) => new Set(prev).add(activeShrine.id));
    setActiveShrine(null);
    showWhisper('Bone Altar appeased — +2 starting Bones for your next duel.');
    try {
      playSound('victory');
    } catch {}
  };

  const handleBestowSigilOnCard = (deckIndex: number) => {
    if (!activeShrine) return;
    const target = masterDeck[deckIndex];
    if (!target) return;
    const available = BESTOWABLE_SIGILS.filter((s) => !(target.sigils || []).includes(s));
    const chosen = available[Math.floor(Math.random() * available.length)] || 'Unkillable';
    onShrineUsed?.(activeShrine.id);
    onBestowRandomSigil?.(deckIndex, chosen);
    setUsedShrineIds((prev) => new Set(prev).add(activeShrine.id));
    setActiveShrine(null);
    showWhisper(`Carved [${getSigilDisplayName(chosen)}] onto ${getCardDisplayName(target.name)}.`);
    try {
      playSound('victory');
    } catch {}
  };

  gamepadActionsRef.current = {
    interact: interactWithCurrentTarget,
    vent: ventMegaWeapon,
    switchWeapon: switchMegaWeapon,
    togglePause: () => {
      if (document.pointerLockElement) {
        suppressNextUnlockPauseRef.current = true;
        try { document.exitPointerLock(); } catch {}
      }
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true, cancelable: true }));
    },
    toggleScoreboard: () => {
      if (layoutRef.current.id !== 'mega-nacht-test') return;
      const next = !nachtStatsOpenRef.current;
      nachtStatsOpenRef.current = next;
      setNachtStatsOpen(next);
    },
  };

  // Global keyboard input handler (capture Escape for FPS sub-modals)
  useEffect(() => listenToKeys(game), [offeringEntity, activeShrine, activeTerminal, mapExpanded, showDepthSelector, showDevTools, isPaused, mode, layout.megastructure, interactWithCurrentTarget, reseedEntities, showWhisper, ventMegaWeapon, switchMegaWeapon]);

  // Pointer Lock mouse look (scaled down during ADS zoom) & global pointerup/blur reset
  useEffect(() => listenToMouse(game), []);

  // Draw crisp automap onto a given canvas (reused for corner minimap and expanded modal chart)
  const drawAutomapCanvas = useCallback(
    (targetCanvas: HTMLCanvasElement | null, fullMode: boolean) => drawAutomap(game, targetCanvas, fullMode),
    [grid, layout, mode, solidScenery, theme.isBossSanctum, theme.portalStroke]
  );

  // Redraw expanded modal map cleanly when opened or discovered
  useEffect(() => {
    if (mapExpanded) {
      drawAutomapCanvas(expandedMapCanvasRef.current, true);
      // The sensor keeps sweeping while its window is open
      if (!layout.megastructure) return;
      const id = window.setInterval(() => drawAutomapCanvas(expandedMapCanvasRef.current, true), 60);
      return () => window.clearInterval(id);
    }
  }, [mapExpanded, drawAutomapCanvas, layout.megastructure]);

  // Primary 60 FPS Simulation + Raycaster + HUD Canvas Loop
  useEffect(() => runMainLoop(game), [grid, layout, theme, solidScenery, liteMode, mode, showWhisper, triggerBulkheadOrExit, drawAutomapCanvas]);

  // Pointer & Mouse drag fallback handlers for the main canvas viewport
  const handleViewportPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') {
      if (!isTouchMode) setIsTouchMode(true);
      return;
    }
    if (modalPausedRef.current) return;

    const wasLocked = document.pointerLockElement === canvasRef.current;
    dragLookRef.current = {
      active: true,
      lastX: e.clientX,
      lastY: e.clientY,
      totalDist: 0,
      wasLocked,
    };

    const hasMegaLance =
      layout.megastructure &&
      ((layout.id === 'mega-combat-test-range' || layout.id === 'mega-nacht-test') ? rangeArmedRef.current : megaStoryRef.current.hasMegaWeapon);

    // Right-click engages Arc-Lance down-the-barrel ADS zoom
    if (e.button === 2) {
      e.preventDefault();
      if (hasMegaLance) {
        adsHeldRef.current = true;
        if (!megaWeaponRef.current.overheated) setIsAds(true);
      }
      if (!wasLocked && canvasRef.current?.requestPointerLock) {
        try {
          const res = canvasRef.current.requestPointerLock() as unknown as Promise<void> | undefined;
          if (res && typeof res.catch === 'function') res.catch(() => {});
        } catch {}
      }
      return;
    }

    // Left-click fires Arc-Lance immediately (including while holding RMB ADS) and acquires pointer lock if needed
    if (e.button === 0 && hasMegaLance) {
      mouseFireHeldRef.current = true;
      fireMegaWeapon();
      if (!wasLocked && canvasRef.current?.requestPointerLock) {
        try {
          const res = canvasRef.current.requestPointerLock() as unknown as Promise<void> | undefined;
          if (res && typeof res.catch === 'function') res.catch(() => {});
        } catch {}
      }
      return;
    }

    if (!wasLocked && canvasRef.current?.requestPointerLock) {
      try {
        const res = canvasRef.current.requestPointerLock() as unknown as Promise<void> | undefined;
        if (res && typeof res.catch === 'function') {
          res.catch(() => {});
        }
      } catch {}
    }
  };

  const handleViewportPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    if (!dragLookRef.current.active || modalPausedRef.current) return;
    if (document.pointerLockElement === canvasRef.current) return; // Handled by mousemove movementX

    const dx = e.clientX - dragLookRef.current.lastX;
    const dy = e.clientY - dragLookRef.current.lastY;
    dragLookRef.current.lastX = e.clientX;
    dragLookRef.current.lastY = e.clientY;
    dragLookRef.current.totalDist += Math.hypot(dx, dy);

    const adsB = adsBlendRef.current;
    const sAds = adsB * adsB * (3 - 2 * adsB);
    const adsSens = 1 - sAds * 0.58;
    camRef.current.angle += dx * 0.0044 * adsSens;
    camRef.current.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, camRef.current.pitch - dy * 0.0018 * adsSens));
  };

  const handleViewportPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    if ((e.buttons & 1) === 0) {
      dragLookRef.current.active = false;
      mouseFireHeldRef.current = false;
    }
    if (e.button === 2) {
      adsHeldRef.current = false;
      setIsAds(false);
    }
  };

  // Touch handlers: Right-side camera drag look + Left analog thumbstick
  const handleViewportTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!isTouchMode) setIsTouchMode(true);
    if (modalPausedRef.current) return;

    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === joyVecRef.current.touchId) continue;
      if (touchLookRef.current.touchId === null) {
        touchLookRef.current = { touchId: t.identifier, lastX: t.clientX, lastY: t.clientY };
      }
    }
  };

  const handleViewportTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchLookRef.current.touchId === null || modalPausedRef.current) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === touchLookRef.current.touchId) {
        const dx = t.clientX - touchLookRef.current.lastX;
        const dy = t.clientY - touchLookRef.current.lastY;
        touchLookRef.current.lastX = t.clientX;
        touchLookRef.current.lastY = t.clientY;
        camRef.current.angle += dx * 0.0062;
        camRef.current.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, camRef.current.pitch - dy * 0.0022));
      }
    }
  };

  const handleViewportTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === touchLookRef.current.touchId) {
        touchLookRef.current.touchId = null;
      }
    }
  };

  // Virtual Analog Stick Handlers (mobile)
  const handleStickTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (!isTouchMode) setIsTouchMode(true);
    const t = e.changedTouches[0];
    if (!t) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ox = rect.left + rect.width * 0.5;
    const oy = rect.top + rect.height * 0.5;
    const dx = t.clientX - ox;
    const dy = t.clientY - oy;
    const maxR = 38;
    const mag = Math.hypot(dx, dy);
    const clampedR = Math.min(maxR, mag);
    const ang = Math.atan2(dy, dx);
    const nx = mag > 0.01 ? (Math.cos(ang) * clampedR) / maxR : 0;
    const ny = mag > 0.01 ? (Math.sin(ang) * clampedR) / maxR : 0;
    joyVecRef.current = { x: nx, y: ny, touchId: t.identifier, originX: ox, originY: oy };
    setStickKnob({ x: nx * maxR, y: ny * maxR, active: true });
  };

  const handleStickTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (joyVecRef.current.touchId === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === joyVecRef.current.touchId) {
        const dx = t.clientX - joyVecRef.current.originX;
        const dy = t.clientY - joyVecRef.current.originY;
        const maxR = 38;
        const mag = Math.hypot(dx, dy);
        const clampedR = Math.min(maxR, mag);
        const ang = Math.atan2(dy, dx);
        const nx = mag > 0.01 ? (Math.cos(ang) * clampedR) / maxR : 0;
        const ny = mag > 0.01 ? (Math.sin(ang) * clampedR) / maxR : 0;
        joyVecRef.current.x = nx;
        joyVecRef.current.y = ny;
        setStickKnob({ x: nx * maxR, y: ny * maxR, active: true });
      }
    }
  };

  const handleStickTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === joyVecRef.current.touchId) {
        joyVecRef.current = { x: 0, y: 0, touchId: null, originX: 0, originY: 0 };
        setStickKnob({ x: 0, y: 0, active: false });
      }
    }
  };

  const interactAccent =
    interactTarget?.kind === 'ENTITY'
      ? interactTarget.featured
        ? '#fbbf24'
        : theme.accentHex
      : interactTarget?.kind === 'SHRINE'
        ? interactTarget.shrine.kind === 'WAYFINDER_BRAZIER'
          ? '#38bdf8'
          : '#fbbf24'
        : interactTarget?.kind === 'BARRIER'
          ? '#fbbf24'
          : interactTarget?.kind === 'NACHT_DOOR'
            ? '#f97316'
            : interactTarget?.kind === 'NACHT_WALLBUY'
              ? interactTarget.verb === 'AMMO FULL'
                ? '#64748b'
                : interactTarget.verb.startsWith('NEED')
                  ? '#f87171'
                  : interactTarget.verb === 'BUY AMMO'
                    ? '#34d399'
                    : '#22d3ee'
              : interactTarget?.kind === 'NACHT_BOX'
                ? '#fbbf24'
                : interactTarget?.kind === 'NACHT_PERK'
                  ? interactTarget.perk.color
                  : interactTarget?.kind === 'NACHT_PAP'
                    ? '#c084fc'
                    : interactTarget?.kind === 'NACHT_RADIO'
                      ? '#34d399'
                      : interactTarget?.kind === 'TERMINAL'
          ? interactTarget.terminal.kind === 'GV_UPLOAD'
            ? '#34d399'
            : interactTarget.terminal.kind === 'RELAY_LOCK' && interactTarget.terminal.relayId
              ? megaStory.relaysUnlocked[interactTarget.terminal.relayId]
                ? '#4ade80'
                : '#fbbf24'
              : '#6cb896'
          : interactTarget?.kind === 'EXIT'
            ? layout.megastructure
              ? interactTarget.bulkhead?.role === 'DESCENT_B'
                ? '#f87171'
                : '#e2e8f0'
              : theme.portalStroke
            : theme.trimHex;

  const isMega = Boolean(layout.megastructure);
  const isMegaArmed = isMega && ((combatRangeActive || nachtTestActive) ? rangeArmed : megaStory.hasMegaWeapon);
  const maxHpHud = Math.max(1, megaHudCombat.maxHp ?? 100);
  const isMegaRegen = Boolean(megaHudCombat.hpRegenerating);
  const isMegaCritical = megaHudCombat.hp <= Math.round(maxHpHud * 0.35);
  const megaPanelAccent =
    megaHudCombat.overheated || isMegaCritical
      ? '#ef4444'
      : isMegaRegen || isMegaArmed
        ? '#38bdf8'
        : '#64748b';

  /** The campaign itself: the outpost and the range keep their own plain frames */
  const isCampaign = isMega && !combatRangeActive && !nachtTestActive;
  const hudCorners = isCampaign ? (
    <>
      <span className="pointer-events-none absolute -top-px -left-px w-2 h-2 border-t border-l border-[#94a3b8]" />
      <span className="pointer-events-none absolute -top-px -right-px w-2 h-2 border-t border-r border-[#94a3b8]" />
      <span className="pointer-events-none absolute -bottom-px -left-px w-2 h-2 border-b border-l border-[#94a3b8]" />
      <span className="pointer-events-none absolute -bottom-px -right-px w-2 h-2 border-b border-r border-[#94a3b8]" />
    </>
  ) : null;

  const game: FpsGame = {
    onExit,
    mode,
    act,
    masterDeck,
    liteMode,
    isPaused,
    showDevTools,
    openDevMenu,
    megaDebugEnabled,
    setMegaDebugEnabled,
    stalkerEnabled,
    setStalkerEnabled,
    initialNacht,
    nachtCoop,
    onMegaDepthChangeRef,
    initialUsedShrineIdsRef,
    canvasRef,
    minimapCanvasRef,
    expandedMapCanvasRef,
    compassTrackRef,
    compassBeaconRef,
    elevReadoutRef,
    spriteCacheRef,
    s05SiegeRef,
    s07GantryRef,
    s07ErrPopupsRef,
    s07ErrSeqRef,
    s06AmberRef,
    s08BreachedRef,
    s08AnchorKilledRef,
    s08PendingBreachRef,
    s08BreachTimerRef,
    triggerS08LoopbackBreachRef,
    s08VaultRef,
    s09ConfirmExtractRef,
    s09RelayStateRef,
    s09BreakerTrippedRef,
    s06SurveyorRef,
    rangeArmedRef,
    helixPassesRef,
    leavingMegaRef,
    rendererStateRef,
    layerCacheRef,
    liveGeoRef,
    loopWindingRef,
    s01StraightRepeatRef,
    turnBackStateRef,
    pendingSpawnRef,
    jumpQueuedRef,
    touchFireHeldRef,
    mouseFireHeldRef,
    zealotDoorRef,
    hasZealotTriadRef,
    transitionTimersRef,
    perfOverlayRef,
    perfAccumRef,
    stalkerEnabledRef,
    megaDebugEnabledRef,
    megaDebugFlagsRef,
    layoutRef,
    floorTransitionPhaseRef,
    megaStoryRef,
    gvCommTimerRef,
    helixPassCountRef,
    s03SpiralRef,
    sector00BootTimersRef,
    camRef,
    simRef,
    keysRef,
    joyVecRef,
    dragLookRef,
    visitedRef,
    triggeredLoreRef,
    combatRangeActionsRef,
    megaEnemiesRef,
    megaProjectilesRef,
    megaLoadoutRef,
    megaWeaponRef,
    adsHeldRef,
    adsBlendRef,
    wantResumeLockRef,
    megaCombatRef,
    megaEnemyAiRef,
    megaHudSyncRef,
    nachtSessionRef,
    nachtGameOverRef,
    nachtMinimapHiddenRef,
    nachtStatsOpenRef,
    nachtTabDownAtRef,
    nachtTabOpenedOnDownRef,
    syncNachtWeaponToRef,
    medStationUsesRef,
    uplinkGameRef,
    stalkerRef,
    stalkerAuxRef,
    hasMovedRef,
    entitiesRef,
    usedShrinesRef,
    wayfinderRef,
    suppressNextUnlockPauseRef,
    lastUnlockPauseAtRef,
    coopMenuOpenRef,
    modalPausedRef,
    liveTerminalCombatRef,
    interactTargetRef,
    screenShakeRef,
    securityAlarmTimerRef,
    sector02SpawnerRef,
    nachtCoopRef,
    coopChannelRef,
    downedStateRef,
    meleeStateRef,
    stealthModeRef,
    stealthAudioSavedRef,
    stealthBotRef,
    grenadesRef,
    liveGrenadesRef,
    reviveKeyHeldRef,
    barrierHoldTimerRef,
    coopHudLastPushRef,
    performNachtMeleeRef,
    throwNachtGrenadeRef,
    gamepadStateRef,
    gamepadActionsRef,
    coopEnemyTargetsRef,
    remoteCoopPlayersRef,
    megaDepth,
    setMegaDepth,
    setSectorResetTick,
    s05HudState,
    setS05HudState,
    s07HudState,
    setS07HudState,
    s07ErrPopups,
    setS07ErrPopups,
    setS06AmberFlood,
    s08Breached,
    setS08Breached,
    s08AnchorKilled,
    setS08AnchorKilled,
    S08_ANCHOR_CALIBRATION_SEC,
    s08HudState,
    setS08HudState,
    s09RelaysAlive,
    setS09RelaysAlive,
    s09BreakerTripped,
    setS09BreakerTripped,
    s09LiveClock,
    setS09LiveClock,
    s09LocalClock,
    setS09LocalClock,
    showDepthSelector,
    setShowDepthSelector,
    combatRangeActive,
    setCombatRangeActive,
    nachtTestActive,
    setNachtTestActive,
    mapLabActive,
    setMapLabActive,
    showMapEditor,
    setShowMapEditor,
    showGvConfrontation,
    setShowGvConfrontation,
    showRangeMenu,
    setShowRangeMenu,
    rangeWave,
    setRangeWave,
    rangeArmed,
    setRangeArmed,
    floorTransition,
    setFloorTransition,
    showNachtDevPanel,
    setShowNachtDevPanel,
    megaDebugFlags,
    setMegaDebugFlags,
    activeNachtMapId,
    layout,
    theme,
    solidScenery,
    entities,
    setEntities,
    setUsedShrineIds,
    offeringEntity,
    setOfferingEntity,
    activeShrine,
    setActiveShrine,
    activeTerminal,
    setActiveTerminal,
    megaStory,
    setMegaStory,
    gvCommLine,
    setGvCommLine,
    gvInstallAnim,
    setGvInstallAnim,
    sector00Boot,
    setSector00Boot,
    relayGame,
    setRelayGame,
    s00SpoofReg,
    setS00SpoofReg,
    s01LoopBreak,
    setS01LoopBreak,
    terminalEntryIdx,
    setTerminalEntryIdx,
    mapExpanded,
    setMapExpanded,
    setWayfinderLit,
    interactTarget,
    setInteractTarget,
    whisperText,
    whisperKind,
    hasMovedOnce,
    setHasMovedOnce,
    isTouchMode,
    isPointerLocked,
    stickKnob,
    ARC_LANCE_MAX_CHARGE,
    ARC_LANCE_OVERHEAT_SEC,
    ARC_LANCE_CONVERGE_RANGE,
    isAds,
    setIsAds,
    megaHudCombat,
    setMegaHudCombat,
    nachtMinimapHidden,
    setNachtMinimapHidden,
    nachtStatsOpen,
    setNachtStatsOpen,
    nachtGameOver,
    setNachtGameOver,
    nachtHud,
    setNachtHud,
    uplinkGame,
    setUplinkGame,
    securityAlarm,
    setSecurityAlarm,
    stealthMode,
    coopCombatHud,
    setCoopCombatHud,
    interactAccent,
    isMega,
    isMegaArmed,
    maxHpHud,
    isMegaRegen,
    isMegaCritical,
    megaPanelAccent,
    isCampaign,
    hudCorners,
    syncSector03SpiralFloor,
    pushGvComm,
    resumePointerLock,
    createUplinkStagePuzzle,
    resetUplinkGame,
    seedMegaEnemiesForLayout,
    hasLineOfSight,
    showWhisper,
    triggerSecurityEvent,
    spawnSector02SingleEnemy,
    startSector02Lockdown,
    tickSector02Pressure,
    triggerSafeExit,
    jumpToMegaSector,
    enterCombatTestRange,
    enterNachtTest,
    sendCoopIntent,
    sendCoopHostEvent,
    enterMapLab,
    resetFullCampaignInGame,
    toggleS06TraceAction,
    resetMegaStoryAction,
    triggerBulkheadOrExit,
    activateShrine,
    interactWithCurrentTarget,
    spawnS05AntibodyWave,
    tickSector05Siege,
    fireMegaWeapon,
    ventMegaWeapon,
    switchMegaWeapon,
    reseedEntities,
    handleConfirmSwap,
    handleGrantBones,
    handleBestowSigilOnCard,
    drawAutomapCanvas,
    handleStickTouchStart,
    handleStickTouchMove,
    handleStickTouchEnd,
  };

  return (
    <div
      className={
        isMega
          ? 'relative w-full h-full select-none overflow-hidden text-[#cbd5e1] font-mono'
          : 'relative w-full h-full select-none overflow-hidden text-[#e7decb]'
      }
      style={{ backgroundColor: theme.voidColor }}
      onContextMenu={(e) => e.preventDefault()}
      onWheel={(e) => {
        if ((layoutRef.current.id !== 'mega-combat-test-range' && layoutRef.current.id !== 'mega-nacht-test') || modalPausedRef.current) return;
        if (Math.abs(e.deltaY) < 4) return;
        const order: MegaWeaponId[] =
          layoutRef.current.id === 'mega-combat-test-range'
            ? COMBAT_TEST_WEAPON_ORDER
            : nachtSessionRef.current.weapons;
        if (order.length <= 1) return;
        const curIdx = Math.max(0, order.indexOf(megaWeaponRef.current.weaponId ?? order[0]));
        const nextId = order[(curIdx + (e.deltaY > 0 ? 1 : -1) + order.length) % order.length];
        switchMegaWeapon(nextId);
      }}
      onPointerDown={handleViewportPointerDown}
      onPointerMove={handleViewportPointerMove}
      onPointerUp={handleViewportPointerUp}
      onPointerCancel={() => {
        dragLookRef.current.active = false;
      }}
      onTouchStart={handleViewportTouchStart}
      onTouchMove={handleViewportTouchMove}
      onTouchEnd={handleViewportTouchEnd}
    >
      {/* Main 3D Raycasted Viewport */}
      <canvas
        ref={canvasRef}
        data-fps-canvas="1"
        width={1280}
        height={720}
        className="absolute inset-0 w-full h-full block cursor-crosshair [image-rendering:pixelated]"
      />

      <pre
        ref={perfOverlayRef}
        data-testid="perf-overlay"
        className={`absolute left-4 ${isTouchMode ? 'top-[108px]' : 'bottom-[172px]'} z-[60] pointer-events-none m-0 px-2 py-1 bg-black/75 border border-[#4ade80]/60 text-[10px] leading-[1.25] font-mono text-[#86efac] empty:hidden`}
      />

      {/* Diegetic Suit/Visor Boot Scanline Sweep (fires on dispenser equip) */}
      <ScreenTints game={game} />

      {/* Lantern bash rendered in fpsRenderer */}
      <NachtDowned game={game} />

      {/* Megastructure Directional Threat Arc & Unified Combat HUD */}
      <HurtArc game={game} />
      <VitalsHud game={game} />

      {/* Bottom-Center: Active Nacht Power-Up Timers */}
      <NachtPowerUps game={game} />

      {/* Bottom-Right: Enlarged Clean Nacht der Untoten Wave Counter (stats moved to TAB overlay) */}
      <NachtWaveCounter game={game} />

      {/* Upper-Center: Nacht Round Transition Banner */}
      <NachtBanner game={game} />

      {/* Top-Left: Facility Telemetry Plaque vs Diegetic Location Plaque */}
      <LocationPlaque game={game} />

      {/* Top-Center: Cold Steel Facility Heading Strip vs Brass Sliding Compass */}
      <Compass game={game} />

      <DevStrip game={game} />

      {/* Top-Right: Auxiliary Sensor vs Nacht Layer Minimap vs Framed Automap Canvas (disabled in POST_BOSS) */}
      <MinimapCorner game={game} />

      {/* Center Crosshair / Occult Reticle */}
      <Reticle game={game} />

      {/* Bottom-Center: Facility Telemetry / Floating Lore Whisper + Interaction Ribbon */}
      <Prompts game={game} />

      {/* Mobile Touch Controls */}
      <TouchControls game={game} />

      {/* Expanded Auxiliary Sensor / Cartography Modal */}
      <MapWindow game={game} />

      {/* Dead-Phosphor CRT Terminal Modal */}
      <TerminalWindow game={game} />

      {/* Bone Altar Shrine Modal */}
      <ShrineWindow game={game} />

      {/* Vessel Offering Modal */}
      <OfferingWindow game={game} />

      {/* Sector 09 Finale Epilogue Modal */}
      <GvEpilogue game={game} />

      {/* Combat Test Range Wave & Target Controller Modal */}
      <RangeWindow game={game} />

      {/* Megastructure Dev 2D Map Editor Modal */}
      <MapEditorWindow game={game} />

      {/* Nacht der Untoten Non-Pausing Scoreboard / Stats Overlay [TAB] */}
      <NachtScoreboard game={game} />

      {/* Nacht der Untoten Game Over Overlay */}
      <NachtGameOverWindow game={game} />

      {/* Megastructure Dev Depth Selector [N] Modal */}
      <DepthSelector game={game} />

      {/* Nacht Testing Controls [O] Modal */}
      <NachtDevPanel game={game} />

      {/* Sector 00 Error 803 Multi-Stage Corrupted Boot Sequence Overlay */}
      <Error803Boot game={game} />

      {/* Megastructure Animated Blast-Door Sector Transition Shutter */}
      <SectorShutter game={game} />

      <SectorObjectives game={game} />
      {stealthMode && (
        <div className="fixed inset-0 z-[9999]">
          <Jobs4BlueStealthOverlay onExit={() => setStealthMode(false)} />
        </div>
      )}
    </div>
  );
}
