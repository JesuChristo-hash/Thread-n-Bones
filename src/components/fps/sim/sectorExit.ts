import { ChiptuneAudio } from '../../../audio/ChiptuneAudio';
import type { MegaBulkhead } from '../../../data/dungeonLayouts';
import type { FpsCameraState } from '../../../utils/fpsRenderer';
import type { FpsGame } from '../fpsGame';
import type { LiveGeoState } from '../fpsGeo';

/** Through a bulkhead or out of the labyrinth: the shutter, the sounds and what comes next. */
export function passBulkhead(game: FpsGame, bh?: MegaBulkhead) {
  const {
    canvasRef, combatRangeActive, layout, leavingMegaRef, mapLabActive, megaDepth, megaStoryRef,
    nachtTestActive, onExit, onMegaDepthChangeRef, pendingSpawnRef, s09ConfirmExtractRef,
    setFloorTransition, setMegaDepth, setSectorResetTick, setShowGvConfrontation, showWhisper, simRef,
    stalkerEnabledRef, stalkerRef, suppressNextUnlockPauseRef, transitionTimersRef, triggerSafeExit,
  } = game;

  if (simRef.current.exited) return;

  if (bh?.id === 'zealot-mega-breach') {
    simRef.current.exited = true;
    for (const tid of transitionTimersRef.current) window.clearTimeout(tid);
    transitionTimersRef.current = [];
    if (document.pointerLockElement === canvasRef.current) {
      suppressNextUnlockPauseRef.current = true;
      try {
        document.exitPointerLock?.();
      } catch {}
    }
    try {
      ChiptuneAudio.playBulkheadClunk?.();
      ChiptuneAudio.playStructuralShift?.(0, 1.15);
    } catch {}
    setFloorTransition({
      phase: 'ARMING',
      label: bh.label,
      direction: 'DESCEND',
    });
    showWhisper('BREACH UNSEALED // DESCENDING TO SECTOR 00', 2400, 'CRITICAL');
    const tClose = window.setTimeout(() => {
      setFloorTransition((cur) => (cur ? { ...cur, phase: 'CLOSING' } : null));
    }, 20);
    const tHold = window.setTimeout(() => {
      setFloorTransition({
        phase: 'HOLD',
        label: 'SECTOR 00 // SEATING SEALS',
        direction: 'DESCEND',
      });
      onExit('ENTER_MEGASTRUCTURE');
    }, 480);
    const tOpen = window.setTimeout(() => {
      setFloorTransition((cur) => (cur ? { ...cur, phase: 'OPENING' } : null));
    }, 720);
    const tDone = window.setTimeout(() => {
      setFloorTransition(null);
    }, 1180);
    transitionTimersRef.current.push(tClose, tHold, tOpen, tDone);
    return;
  }

  if (!layout.megastructure) {
    triggerSafeExit();
    return;
  }

  if (bh?.id === 'bh-09b') {
    if (!megaStoryRef.current.megaEnding) {
      try { ChiptuneAudio.playBulkheadClunk?.(); } catch {}
      showWhisper('EXTRACTION SEALED // RESOLVE CORE PROTOCOL AT THE SPIRE OR WINGS', 3400, 'CRITICAL');
      return;
    }
    if (!s09ConfirmExtractRef.current) {
      try { ChiptuneAudio.playBulkheadClunk?.(); } catch {}
      setShowGvConfrontation(true);
      return;
    }
    s09ConfirmExtractRef.current = false;
  }

  if (bh?.isCoreEnd) {
    try {
      ChiptuneAudio.playBulkheadClunk?.();
    } catch {}
    showWhisper('UPLINK CORE SEALED // DEEPEST STRATUM REACHED', 3200, 'CRITICAL');
    return;
  }

  if (bh?.requiresGvUpload && !megaStoryRef.current.gvUploaded) {
    try {
      ChiptuneAudio.playBulkheadClunk?.();
    } catch {}
    showWhisper('INTERLOCK SEALED // COMPLETE GV UPLINK AT CENTRAL DAIS', 3600, 'CRITICAL');
    return;
  }

  if (bh?.requiredRelays && bh.requiredRelays.length > 0) {
    const unlocked = megaStoryRef.current.relaysUnlocked;
    const done = bh.requiredRelays.filter((r) => Boolean(unlocked[r])).length;
    if (done < bh.requiredRelays.length) {
      try {
        ChiptuneAudio.playBulkheadClunk?.();
      } catch {}
      showWhisper(
        bh.id === 'bh-06b'
          ? 'BULKHEAD 06-B SEALED // TRIP NE AUXILIARY BREAKER TO KILL COLD-STORAGE LOCKDOWN'
          : `INTERLOCK SEALED // RELAYS LOCKED (${done}/${bh.requiredRelays.length}) -- TRIP MANUAL OVERRIDES`,
        3400,
        'CRITICAL'
      );
      return;
    }
  }

  simRef.current.exited = true;
  for (const tid of transitionTimersRef.current) window.clearTimeout(tid);
  transitionTimersRef.current = [];

  try {
    ChiptuneAudio.playBulkheadClunk?.();
  } catch {}

  if (!bh || bh.advancesAct || bh.targetDepth === undefined) {
    leavingMegaRef.current = true;
    const exitLabel = bh?.label || 'CONTAINMENT BULKHEAD // SEAL DISENGAGED';
    if (stalkerEnabledRef.current && stalkerRef.current) {
      stalkerRef.current.blackoutAlpha = Math.max(stalkerRef.current.blackoutAlpha, 0.35);
    }
    if (document.pointerLockElement === canvasRef.current) {
      suppressNextUnlockPauseRef.current = true;
      try {
        document.exitPointerLock?.();
      } catch {}
    }
    try {
      ChiptuneAudio.playStructuralShift?.(0, 1.15);
    } catch {}
    setFloorTransition({
      phase: 'ARMING',
      label: exitLabel,
      direction: 'SURFACE',
    });
    showWhisper(`${exitLabel} — SIGNAL RETURNING`, 2400, 'CRITICAL');
    const tClose = window.setTimeout(() => {
      setFloorTransition((cur) => (cur ? { ...cur, phase: 'CLOSING' } : null));
    }, 20);
    const tEnd = window.setTimeout(() => {
      onExit(bh?.advancesAct ? 'NEXT_ACT' : 'RETURN');
    }, 720);
    transitionTimersRef.current.push(tClose, tEnd);
    return;
  }

  const targetDepth = bh.targetDepth;
  if (!combatRangeActive && !nachtTestActive && !mapLabActive) {
    onMegaDepthChangeRef.current?.(targetDepth);
  }
  const dir: 'ASCEND' | 'DESCEND' = bh.role === 'SURFACE_A' ? 'ASCEND' : 'DESCEND';
  pendingSpawnRef.current = bh.targetSpawn
    ? { kind: 'CUSTOM', custom: bh.targetSpawn }
    : bh.role === 'SURFACE_A'
      ? { kind: 'ASCENT' }
      : { kind: 'START' };

  setFloorTransition({
    phase: 'ARMING',
    label: bh.label,
    direction: dir,
  });
  showWhisper(
    dir === 'ASCEND'
      ? `LIFT LOCKED // ASCENDING TO SECTOR 0${targetDepth}`
      : `INTERLOCK CYCLED // DESCENDING TO SECTOR 0${targetDepth}`,
    2200,
    'CRITICAL'
  );

  const tClose = window.setTimeout(() => {
    setFloorTransition((cur) => (cur ? { ...cur, phase: 'CLOSING' } : null));
  }, 20);

  const tHold = window.setTimeout(() => {
    setFloorTransition({
      phase: 'HOLD',
      label: `SECTOR 0${targetDepth} // SEATING SEALS`,
      direction: dir,
    });
    try {
      ChiptuneAudio.playStructuralShift?.(0, 0.72);
    } catch {}
    if (targetDepth === megaDepth) {
      setSectorResetTick((v) => v + 1);
    } else {
      setMegaDepth(targetDepth);
    }
  }, 480);

  const tOpen = window.setTimeout(() => {
    setFloorTransition((cur) => (cur ? { ...cur, phase: 'OPENING' } : null));
  }, 720);

  const tDone = window.setTimeout(() => {
    setFloorTransition(null);
  }, 1180);

  transitionTimersRef.current.push(tClose, tHold, tOpen, tDone);
}

interface CheckZealotDoorFrame {
  activeGeo: LiveGeoState;
  cam: FpsCameraState;
}

/** The way into the Megastructure, hidden in the Zealot's room. */
export function checkZealotDoor(game: FpsGame, frame: CheckZealotDoorFrame) {
  const { hasZealotTriadRef, layout, megaDebugEnabledRef, megaStoryRef, showWhisper, zealotDoorRef } = game;
  const { activeGeo, cam } = frame;

  if (
    layout.id === 'post-boss-zealot' &&
    hasZealotTriadRef.current &&
    (!megaStoryRef.current.zealotBulkheadLocked || megaDebugEnabledRef.current) &&
    !zealotDoorRef.current &&
    (cam.x <= 7.5 || cam.x >= 17.5) &&
    cam.y >= 7.8 &&
    cam.y <= 9.2
  ) {
    const doorX = cam.x < 12 ? 6 : 18;
    zealotDoorRef.current = { x: doorX, y: 7 };
    activeGeo.grid[7][doorX] = 9;
    activeGeo.bulkheads = [
      {
        id: 'zealot-mega-breach',
        x: doorX,
        y: 8,
        wallX: doorX,
        wallY: 7,
        label: 'BULKHEAD 00 // UNMAPPED DESCENDANT SHAFT',
        role: 'DESCENT_B',
        targetDepth: 0,
      },
    ];
    try {
      ChiptuneAudio.playBulkheadClunk?.();
      ChiptuneAudio.playStructuralShift?.(0, 0.55);
    } catch {}
    showWhisper(
      'VESSEL RESONANCE DETECTED [RED COLOSSUS · KRAKEN · TADPOLE] — BULKHEAD UNSEALED ON NORTH WALL',
      6000,
      'CRITICAL'
    );
  }
}
