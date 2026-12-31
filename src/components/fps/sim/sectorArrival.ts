import { ChiptuneAudio } from '../../../audio/ChiptuneAudio';
import { getNachtMapConfig } from '../../../data/dungeonLayouts';
import type { FpsGame } from '../fpsGame';
import { DIR_VECTORS, PROMPT_KEY_DIRTY, buildEntitiesForLayout, buildLiveGeoForLayer } from '../fpsGeo';
import { GV_SECTOR_COMMS } from '../fpsWords';

/** A new place: everything is put back to its start, then the arrival is announced. */
export function enterLayout(game: FpsGame) {
  const {
    act, camRef, hasMovedRef, helixPassesRef, initialUsedShrineIdsRef, isTouchMode, jumpQueuedRef,
    layerCacheRef, layout, layoutRef, leavingMegaRef, liveGeoRef, loopWindingRef, megaStoryRef, mode,
    mouseFireHeldRef, pendingSpawnRef, pushGvComm, s01StraightRepeatRef, s03SpiralRef, screenShakeRef,
    sector00BootTimersRef, securityAlarmTimerRef, seedMegaEnemiesForLayout, setActiveShrine,
    setActiveTerminal, setEntities, setFloorTransition, setHasMovedOnce, setInteractTarget,
    setMapExpanded, setOfferingEntity, setSector00Boot, setSecurityAlarm, setShowDepthSelector,
    setTerminalEntryIdx, setUsedShrineIds, setWayfinderLit, showWhisper, simRef, stalkerAuxRef,
    stalkerEnabledRef, stalkerRef, syncSector03SpiralFloor, touchFireHeldRef, transitionTimersRef,
    triggeredLoreRef, turnBackStateRef, visitedRef, zealotDoorRef,
  } = game;

  if (transitionTimersRef.current.length === 0) {
    setFloorTransition((cur) => (cur && cur.phase !== 'OPENING' ? null : cur));
  }
  const initialGeo = buildLiveGeoForLayer(layout, layout.megaLayerId);
  layerCacheRef.current.clear();
  layerCacheRef.current.set(initialGeo.layerId, initialGeo);
  liveGeoRef.current = initialGeo;
  loopWindingRef.current.clear();
  s01StraightRepeatRef.current = 0;
  leavingMegaRef.current = false;
  turnBackStateRef.current.clear();
  helixPassesRef.current = { asc: 0, desc: 0 };

  let spawnPos = layout.start;
  const pending = pendingSpawnRef.current;
  if (pending) {
    if (pending.kind === 'CUSTOM' && pending.custom) {
      spawnPos = pending.custom;
    } else if (pending.kind === 'ASCENT') {
      spawnPos = layout.ascentStart || layout.start;
    }
    pendingSpawnRef.current = null;
  }

  const initialVisited = new Set<string>();
  const sx = spawnPos.x;
  const sy = spawnPos.y;
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      if (dx * dx + dy * dy <= 5) initialVisited.add(`${sx + dx},${sy + dy}`);
    }
  }
  visitedRef.current = initialVisited;

  const ents = buildEntitiesForLayout(layout, layout.act || act);
  setEntities(ents);
  setUsedShrineIds(new Set(initialUsedShrineIdsRef.current ?? []));
  setOfferingEntity(null);
  setActiveShrine(null);
  setActiveTerminal(null);
  setTerminalEntryIdx(0);
  setMapExpanded(false);
  setShowDepthSelector(false);
  setWayfinderLit(false);
  setInteractTarget(null);
  zealotDoorRef.current = null;
  jumpQueuedRef.current = false;
  touchFireHeldRef.current = false;
  mouseFireHeldRef.current = false;
  hasMovedRef.current = false;
  setHasMovedOnce(false);

  const startGroundH = initialGeo.floorH ? initialGeo.floorH[sy]?.[sx] ?? 0 : 0;
  const ang = DIR_VECTORS[spawnPos.dir]?.angle ?? -Math.PI / 2;
  camRef.current = {
    x: sx + 0.5,
    y: sy + 0.5,
    angle: ang,
    pitch: 0,
    eyeZ: startGroundH + 0.5,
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
  };
  simRef.current = {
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
    lastSafeX: sx + 0.5,
    lastSafeY: sy + 0.5,
    lastSafeZ: startGroundH + 0.5,
    shiftStates: initialGeo.shiftStates,
    compassBias: 0,
    elevOverrideText: '',
    elevOverrideUntil: 0,
    nextGlitchAt: performance.now() + 26000 + Math.random() * 20000,
    portalLatchBox: null,
    lastHudUpdate: 0,
    lastAutomapAt: 0,
    lastAutomapX: -999,
    lastAutomapY: -999,
    lastAutomapAng: -999,
    lastAutomapLayer: '',
  };
  triggeredLoreRef.current = new Set();
  seedMegaEnemiesForLayout(layout);
  if (layout.megastructure && layout.id !== 'mega-combat-test-range' && layout.id !== 'mega-nacht-test' && layout.megaDepth !== 0 && layout.megaDepth !== 1 && layout.megaDepth !== 2 && layout.megaDepth !== 5 && layout.megaDepth !== 7 && layout.megaDepth !== 8 && layout.megaDepth !== 9 && stalkerEnabledRef.current) {
    const mw = initialGeo.grid[0].length;
    const mh = initialGeo.grid.length;
    const stX = layout.id === 'megastructure-06' ? 21.5 : ((sx + 13) % mw) + 0.5;
    const stY = layout.id === 'megastructure-06' ? 7.5 : ((sy - 14 + mh) % mh) + 0.5;
    const isCatAndMouse = layout.stalkerProfile === 'CAT_AND_MOUSE';
    stalkerRef.current = {
      active: true,
      x: stX,
      y: stY,
      phase: 'DORMANT',
      agitation: 0,
      stareTimer: 0,
      blackoutAlpha: 0,
      stridePhase: 0,
      alertMode: 'IDLE',
    };
    stalkerAuxRef.current = {
      stepAccum: 0,
      hiddenTimer: 0,
      stareSfxCooldown: 0,
      humCooldown: 8,
      orbitDir: Math.random() < 0.5 ? -1 : 1,
      catchCount: 0,
      dormantTimer: layout.id === 'megastructure-06' ? 2.4 : (isCatAndMouse ? 10 + Math.random() * 8 : 26 + Math.random() * 18),
      perchTimer: 0,
      encounters: 0,
      corneredTimer: 0,
      retreatElapsed: 0,
    };
  } else {
    stalkerRef.current.active = false;
    stalkerRef.current.phase = 'DORMANT';
    stalkerRef.current.agitation = 0;
    stalkerRef.current.stareTimer = 0;
    stalkerRef.current.blackoutAlpha = 0;
    stalkerRef.current.alertMode = 'IDLE';
  }

  for (const tid of sector00BootTimersRef.current) window.clearTimeout(tid);
  sector00BootTimersRef.current = [];
  setSector00Boot('NONE');
  setSecurityAlarm(null);
  if (securityAlarmTimerRef.current) {
    window.clearTimeout(securityAlarmTimerRef.current);
    securityAlarmTimerRef.current = null;
  }
  screenShakeRef.current.timer = 0;

  if (layout.megastructure) {
    const depth = layout.megaDepth ?? 0;
    if (layout.id === 'megastructure-00' && depth === 0) {
      const targetLayer = megaStoryRef.current.relaysUnlocked['sysadmin-00'] ? '00-UNLOCKED' : '00-A';
      setSector00Boot('CRASH');
      screenShakeRef.current = { timer: 0.42, duration: 0.42, intensity: 10 };
      try {
        ChiptuneAudio.playStructuralShift?.(0, 0.9);
        ChiptuneAudio.playTerminalBeep?.('close');
      } catch {}

      const tScan = window.setTimeout(() => {
        setSector00Boot('SCAN');
        try {
          ChiptuneAudio.playTerminalBeep?.('open');
        } catch {}
      }, 1100);

      const tVoid = window.setTimeout(() => {
        setSector00Boot('VOID_HOLD');
      }, 2700);

      const tGv = window.setTimeout(() => {
        pushGvComm(GV_SECTOR_COMMS[0], 9200);
      }, 3100);

      const tRebuild = window.setTimeout(() => {
        setSector00Boot('REBUILD');
        try {
          ChiptuneAudio.playTerminalBeep?.('open');
        } catch {}
      }, 6350);

      const tLoad = window.setTimeout(() => {
        setSector00Boot('FLASH');
        screenShakeRef.current = { timer: 0.25, duration: 0.25, intensity: 7 };
        const resolvedGeo = buildLiveGeoForLayer(layoutRef.current, targetLayer);
        liveGeoRef.current = resolvedGeo;
        simRef.current.shiftStates = resolvedGeo.shiftStates;
        simRef.current.lastAutomapLayer = '';
        simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
        try {
          ChiptuneAudio.playStructuralShift?.(0, 0.72);
          ChiptuneAudio.playBulkheadClunk?.();
        } catch {}
      }, 6650);

      const tDone = window.setTimeout(() => {
        setSector00Boot('NONE');
        showWhisper('SECTOR 00 // ERROR 803: UNDEFINED STATE', 4800, 'CRITICAL');
      }, 7200);

      sector00BootTimersRef.current = [tScan, tVoid, tGv, tRebuild, tLoad, tDone];
    } else {
      if (
        layout.id === 'megastructure-01' &&
        depth === 1 &&
        megaStoryRef.current.relaysUnlocked['loop-01'] &&
        layout.megaLayers?.['01-OPEN']
      ) {
        const openGeo = buildLiveGeoForLayer(layout, '01-OPEN');
        liveGeoRef.current = openGeo;
        simRef.current.shiftStates = openGeo.shiftStates;
        simRef.current.lastAutomapLayer = '';
        simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
      } else if (layout.id === 'megastructure-03' && depth === 3) {
        const initAng = Math.atan2(16.0 - camRef.current.y, camRef.current.x - 16.0);
        s03SpiralRef.current = {
          prevAng: initAng,
          totalAngle: 0,
          wrapOffset: 0,
          upwardClimbRad: 0,
          termPhase: 'WAITING',
          termKillAt: 0,
          deadPassedAngle: null,
          deadLoopConfirmed: false,
          bridgeUnlocked: false,
          fallLoops: 0,
        };
        syncSector03SpiralFloor(liveGeoRef.current, initAng);
        const spawnGx = Math.floor(camRef.current.x);
        const spawnGy = Math.floor(camRef.current.y);
        const spawnH = liveGeoRef.current.floorH?.[spawnGy]?.[spawnGx] ?? 0;
        camRef.current.eyeZ = spawnH + 0.5;
        simRef.current.lastSafeZ = spawnH + 0.5;
      } else if (layout.id === 'megastructure-04' && depth === 4) {
        const rMap4 = megaStoryRef.current.relaysUnlocked || {};
        const rCount4 = ['relay-04-1', 'relay-04-2', 'relay-04-3'].filter((k) => rMap4[k]).length;
        const targetLayer4 =
          rCount4 >= 3 ? '04-OPEN' : rCount4 === 2 ? '04-R2' : rCount4 === 1 ? '04-R1' : '04-R0';
        const syncGeo4 =
          targetLayer4 !== liveGeoRef.current.layerId && layout.megaLayers?.[targetLayer4]
            ? buildLiveGeoForLayer(layout, targetLayer4)
            : liveGeoRef.current;
        if (syncGeo4.grid[15]) syncGeo4.grid[15][3] = rMap4['relay-04-1'] ? 14 : 13;
        if (syncGeo4.grid[4]) syncGeo4.grid[4][16] = rMap4['relay-04-2'] ? 14 : 13;
        if (syncGeo4.grid[15]) syncGeo4.grid[15][28] = rMap4['relay-04-3'] ? 14 : 13;
        liveGeoRef.current = syncGeo4;
        simRef.current.shiftStates = syncGeo4.shiftStates;
        simRef.current.lastAutomapLayer = '';
        simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
      } else if (layout.id === 'megastructure-02' && depth === 2) {
        const st2 = megaStoryRef.current;
        const targetLayer2 = st2.relaysUnlocked['core-02']
          ? '02-ELEVATOR'
          : st2.gvUploaded && st2.hasMegaWeapon
            ? '02-ALARM'
            : null;
        if (targetLayer2 && layout.megaLayers?.[targetLayer2]) {
          const syncGeo = buildLiveGeoForLayer(layout, targetLayer2);
          liveGeoRef.current = syncGeo;
          simRef.current.shiftStates = syncGeo.shiftStates;
          simRef.current.lastAutomapLayer = '';
          simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
        }
      }
      const megaArrival =
        layout.id === 'mega-combat-test-range'
          ? 'DEV // COMBAT TEST RANGE — EQUIP ARC-LANCE AT LOCKER [13,24]'
          : layout.id === 'mega-nacht-test'
            ? getNachtMapConfig(layout.nachtMapId).arrivalWhisper
            : depth === 1
              ? 'SECTOR 01 // SPATIAL LOOP'
              : depth === 2
                ? 'SECTOR 02 // UPLINK RELAY DECK'
                : depth === 3
                  ? 'SECTOR 03 // ELEV -04.0 — RECURSION CONDUIT'
                  : depth === 4
                    ? 'SECTOR 04 // ELEV -05.0 — HELIX SHAFT'
                    : depth === 5
                      ? 'SECTOR 05 // QUARANTINE WARD — PORT 443 AIRLOCK'
                      : depth === 6
                        ? 'SECTOR 06 // COOLANT RESERVOIR — DATA TRENCH'
                        : depth === 7
                          ? 'SECTOR 07 // KUIPER RELAY ARRAY — ELEV -08.0'
                          : depth === 8
                            ? 'SECTOR 08 // LOOPBACK CHAMBER — ELEV -09.0'
                            : 'SECTOR 09 // INJECTION CORE — OUTBOUND OPTICAL SPIRE';
      showWhisper(megaArrival, 4800, 'CRITICAL');
    }
  } else {
    showWhisper(
      mode === 'POST_BOSS'
        ? 'The boss falls silent behind the iron doors. Ascend through the sanctum.'
        : 'Raise the lantern. Seek shrines, apparitions, and the far threshold.',
      5500
    );
  }

  return () => {
    for (const tid of sector00BootTimersRef.current) window.clearTimeout(tid);
    sector00BootTimersRef.current = [];
  };
}
