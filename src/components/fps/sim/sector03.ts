import { ChiptuneAudio } from '../../../audio/ChiptuneAudio';
import type { FpsCameraState } from '../../../utils/fpsRenderer';
import type { FpsGame, FpsSim } from '../fpsGame';
import { PROMPT_KEY_DIRTY, buildLiveGeoForLayer, type LiveGeoState } from '../fpsGeo';

/** Sets the stair's heights from how far round the pilgrim has gone. */
export function layHelixFloor(game: FpsGame, geo: LiveGeoState, _curAng: number) {
  const { s03SpiralRef } = game;

  const fh = geo.floorH;
  if (!fh) return;
  const s03 = s03SpiralRef.current;
  const PITCH = 4.0;
  const SLOPE = PITCH / (Math.PI * 2);
  const localElev = s03.totalAngle * SLOPE - s03.wrapOffset;

  for (let y = 12; y <= 19; y++) {
    const row = fh[y];
    if (!row) continue;
    for (let x = 12; x <= 19; x++) {
      if (x >= 14 && x <= 17 && y >= 14 && y <= 17) continue;
      let h0: number;
      if (y >= 18) {
        h0 = x <= 13 ? 3.5 : x === 14 ? 3.75 : x <= 16 ? 0.0 : x === 17 ? 0.25 : 0.5;
      } else if (y <= 13) {
        h0 = x >= 18 ? 1.5 : x === 17 ? 1.75 : x >= 15 ? 2.0 : x === 14 ? 2.25 : 2.5;
      } else if (x >= 18) {
        h0 = y === 17 ? 0.75 : y >= 15 ? 1.0 : 1.25;
      } else {
        h0 = y === 14 ? 2.75 : y <= 16 ? 3.0 : 3.25;
      }
      const k = Math.round((localElev - h0) / PITCH);
      row[x] = h0 + k * PITCH;
    }
  }

  if (geo.layerId === '03-BRIDGE') {
    for (let y = 16; y <= 17; y++) {
      for (let x = 15; x <= 16; x++) fh[y][x] = 0.0;
    }
  }
}

interface ClimbHelixFrame {
  activeGeo: LiveGeoState;
  cam: FpsCameraState;
  now: number;
  sim: FpsSim;
}

/** The endless stair: how far round, how far up, and when it gives in. */
export function climbHelix(game: FpsGame, frame: ClimbHelixFrame) {
  const {
    layout, liveGeoRef, pushGvComm, s03SpiralRef, securityAlarmTimerRef, setSecurityAlarm, showWhisper,
    syncSector03SpiralFloor, triggerSecurityEvent,
  } = game;
  const { cam, now, sim } = frame;
  let { activeGeo } = frame;

  if (layout.id === 'megastructure-03') {
    const s03 = s03SpiralRef.current;
    const curTileX = Math.max(0, Math.min(31, Math.floor(cam.x)));
    const curTileY = Math.max(0, Math.min(31, Math.floor(cam.y)));
    const curTileH = activeGeo.floorH?.[curTileY]?.[curTileX] ?? 0;
    const onRing =
      curTileX >= 12 &&
      curTileX <= 19 &&
      curTileY >= 12 &&
      curTileY <= 19 &&
      !(curTileX >= 14 && curTileX <= 17 && curTileY >= 14 && curTileY <= 17) &&
      curTileH > -5.5;

    if (onRing) {
      s03.fallLoops = 0;
      const curAng = Math.atan2(16.0 - cam.y, cam.x - 16.0);
      let dAng = curAng - s03.prevAng;
      while (dAng >= Math.PI) dAng -= Math.PI * 2;
      while (dAng < -Math.PI) dAng += Math.PI * 2;
      s03.prevAng = curAng;
      s03.totalAngle += dAng;

      if (dAng > 0) {
        s03.upwardClimbRad += dAng;
      } else if (dAng < 0) {
        s03.upwardClimbRad = Math.max(0, s03.upwardClimbRad + dAng);
      }

      // Keep ring elevation wrapped in exact 4.0m (full pitch) increments at North (±2.0m)
      // so stacked helix turns, wall UVs, South bridge (0.0m), and West terminal (-1.0m) stay 100% seamless
      const SLOPE = 4.0 / (Math.PI * 2);
      let localElev = s03.totalAngle * SLOPE - s03.wrapOffset;
      while (localElev >= 2.0) {
        s03.wrapOffset += 4.0;
        cam.eyeZ = (cam.eyeZ ?? 0.5) - 4.0;
        sim.lastSafeZ -= 4.0;
        localElev -= 4.0;
      }
      while (localElev < -2.0) {
        s03.wrapOffset -= 4.0;
        cam.eyeZ = (cam.eyeZ ?? 0.5) + 4.0;
        sim.lastSafeZ += 4.0;
        localElev += 4.0;
      }

      syncSector03SpiralFloor(activeGeo, curAng);

      // Dying facility terminal at West wall (11.5, 16.5) when descending on first loop
      const distToTerm = Math.hypot(cam.x - 11.5, cam.y - 16.5);
      if (
        s03.termPhase === 'WAITING' &&
        s03.totalAngle < -0.65 &&
        cam.x < 14.0 &&
        cam.y < 18.2 &&
        distToTerm < 2.9
      ) {
        s03.termPhase = 'FLASHING';
        s03.termKillAt = now + 3400;
        triggerSecurityEvent(
          'RED',
          'FOREIGN UPLINK DETECTED // DESCENT LOCKED',
          'FACILITY TERMINAL 03-W // LOOP PROTOCOL ENGAGED',
          6,
          0.45
        );
        try { ChiptuneAudio.playTerminalBeep?.('open'); } catch {}
      } else if (s03.termPhase === 'FLASHING' && now >= s03.termKillAt) {
        s03.termPhase = 'DEAD';
        s03.deadPassedAngle = s03.totalAngle;
        setSecurityAlarm(null);
        if (securityAlarmTimerRef.current) {
          window.clearTimeout(securityAlarmTimerRef.current);
          securityAlarmTimerRef.current = null;
        }
        if (!s03.bridgeUnlocked && layout.megaLayers?.['03-DEAD']) {
          const deadGeo = buildLiveGeoForLayer(layout, '03-DEAD');
          syncSector03SpiralFloor(deadGeo, curAng);
          liveGeoRef.current = deadGeo;
          activeGeo = deadGeo;
          sim.shiftStates = deadGeo.shiftStates;
          sim.lastAutomapLayer = '';
          sim.lastPromptKey = PROMPT_KEY_DIRTY;
        }
        try {
          ChiptuneAudio.playTerminalBeep?.('close');
          ChiptuneAudio.playBulkheadClunk?.();
        } catch {}
        pushGvComm('GV // "Leftover alarm. Keep moving."', 6400);
        showWhisper('TERMINAL 03-W // MONITOR POWER KILLED', 2800);
      } else if (
        s03.termPhase === 'DEAD' &&
        !s03.deadLoopConfirmed &&
        !s03.bridgeUnlocked &&
        s03.deadPassedAngle !== null &&
        s03.totalAngle <= s03.deadPassedAngle - Math.PI * 1.85 &&
        distToTerm < 3.6
      ) {
        s03.deadLoopConfirmed = true;
        showWhisper('TERMINAL 03-W // SAME DEAD MONITOR — DESCENT LOOP CONFIRMED', 4600, 'GASLIGHT');
      }

      // Climbing UP ~1.25 revolutions breaks the lock and extends the central bridge to Bulkhead 03-B
      if (!s03.bridgeUnlocked && s03.upwardClimbRad >= Math.PI * 2.5) {
        s03.bridgeUnlocked = true;
        s03.termPhase = 'DEAD';
        if (layout.megaLayers?.['03-BRIDGE']) {
          const bridgeGeo = buildLiveGeoForLayer(layout, '03-BRIDGE');
          syncSector03SpiralFloor(bridgeGeo, curAng);
          liveGeoRef.current = bridgeGeo;
          activeGeo = bridgeGeo;
          sim.shiftStates = bridgeGeo.shiftStates;
          sim.lastAutomapLayer = '';
          sim.lastPromptKey = PROMPT_KEY_DIRTY;
        }
        triggerSecurityEvent(
          'GREEN',
          'DESCENT LOCK BROKEN',
          'CENTRAL VOID BRIDGE EXTENDED // BULKHEAD 03-B ONLINE',
          14,
          0.9
        );
      }
    }
  }

  return { activeGeo };
}
