import { ChiptuneAudio } from '../../../audio/ChiptuneAudio';
import type { FpsCameraState } from '../../../utils/fpsRenderer';
import type { FpsGame, FpsSim } from '../fpsGame';
import type { LiveGeoState } from '../fpsGeo';
import { crossPortals } from './portals';

interface WalkFrame {
  activeGeo: LiveGeoState;
  cam: FpsCameraState;
  curSubDx: number;
  curSubDy: number;
  dirX: number;
  dirY: number;
  getOrLoadLayer: (targetLayerId: string) => LiveGeoState | null;
  isCircleBlocked: (cx: number, cy: number) => boolean;
  isCircleBlockedOnGeo: (geo: LiveGeoState, cx: number, cy: number, eyeZVal: number) => boolean;
  movedDist: number;
  now: number;
  rightX: number;
  rightY: number;
  sim: FpsSim;
  subSteps: number;
  wrapCoord: (v: number, size: number) => number;
}

/** Moves in short stretches, sliding along what is in the way. */
export function walk(game: FpsGame, frame: WalkFrame) {
  const { cam, getOrLoadLayer, isCircleBlocked, isCircleBlockedOnGeo, now, sim, subSteps, wrapCoord } = frame;
  let { curSubDx, curSubDy, movedDist, activeGeo, dirX, dirY, rightX, rightY } = frame;

  for (let s = 0; s < subSteps; s++) {
    const stepPrevX = cam.x;
    const stepPrevY = cam.y;
    if (Math.abs(curSubDx) > 1e-6) {
      if (!isCircleBlocked(cam.x + curSubDx, cam.y)) {
        cam.x += curSubDx;
      } else {
        sim.velX = 0;
      }
    }
    if (Math.abs(curSubDy) > 1e-6) {
      if (!isCircleBlocked(cam.x, cam.y + curSubDy)) {
        cam.y += curSubDy;
      } else {
        sim.velY = 0;
      }
    }
    movedDist += Math.hypot(cam.x - stepPrevX, cam.y - stepPrevY);

    ({ activeGeo, curSubDx, curSubDy, dirX, dirY, rightX, rightY } = crossPortals(game, {
      activeGeo, cam, curSubDx, curSubDy, dirX, dirY, getOrLoadLayer, isCircleBlockedOnGeo, now, rightX,
      rightY, sim, stepPrevX, stepPrevY, wrapCoord,
    }));
  }

  return { curSubDx, curSubDy, movedDist, activeGeo, dirX, dirY, rightX, rightY };
}

interface StandOnFloorFrame {
  activeGeo: LiveGeoState;
  cam: FpsCameraState;
  dt: number;
  sim: FpsSim;
}

/** Steps, jumps, falls and the way back from the void. */
export function standOnFloor(game: FpsGame, frame: StandOnFloorFrame) {
  const {
    downedStateRef, jumpQueuedRef, layout, megaCombatRef, s03SpiralRef, s05SiegeRef, showWhisper,
    stalkerRef, syncSector03SpiralFloor,
  } = game;
  const { activeGeo, cam, dt, sim } = frame;

  if (activeGeo.floorH) {
    const mw = activeGeo.grid[0].length;
    const mh = activeGeo.grid.length;
    const curGx = ((Math.floor(cam.x) % mw) + mw) % mw;
    const curGy = ((Math.floor(cam.y) % mh) + mh) % mh;
    const groundH = activeGeo.floorH[curGy][curGx];
    const targetEyeZ = groundH + (downedStateRef.current.downed ? 0.22 : 0.5);
    const curEyeZ = cam.eyeZ ?? 0.5;

    const sampleSolidDeck = (sx: number, sy: number) => {
      const gxS = ((Math.floor(sx) % mw) + mw) % mw;
      const gyS = ((Math.floor(sy) % mh) + mh) % mh;
      const tileS = activeGeo.grid[gyS]?.[gxS] ?? 1;
      const fhS = activeGeo.floorH?.[gyS]?.[gxS] ?? -12;
      return (tileS === 0 || tileS === 3) && fhS > -5.5;
    };

    if (groundH > -5.5 && Math.abs(curEyeZ - targetEyeZ) < 0.25) {
      // Only record safe deck respawn when an 8-point +/-0.42 margin around the player is solid ground
      // so fall-arrest never drops the player back onto a corner or razor lip over the pit
      const margin = 0.42;
      if (
        sampleSolidDeck(cam.x - margin, cam.y) &&
        sampleSolidDeck(cam.x + margin, cam.y) &&
        sampleSolidDeck(cam.x, cam.y - margin) &&
        sampleSolidDeck(cam.x, cam.y + margin) &&
        sampleSolidDeck(cam.x - margin, cam.y - margin) &&
        sampleSolidDeck(cam.x + margin, cam.y - margin) &&
        sampleSolidDeck(cam.x - margin, cam.y + margin) &&
        sampleSolidDeck(cam.x + margin, cam.y + margin)
      ) {
        sim.lastSafeX = cam.x;
        sim.lastSafeY = cam.y;
        sim.lastSafeZ = targetEyeZ;
      }
    }

    if (
      layout.megastructure &&
      jumpQueuedRef.current &&
      groundH > -5.5 &&
      Math.abs(curEyeZ - targetEyeZ) <= 0.06 &&
      sim.velZ <= 0.1
    ) {
      jumpQueuedRef.current = false;
      sim.velZ = 4.15;
      cam.eyeZ = targetEyeZ + 0.035;
      try {
        ChiptuneAudio.playConcreteStep?.(1.18);
      } catch {}
    } else {
      jumpQueuedRef.current = false;
    }

    const jumpEyeZ = cam.eyeZ ?? 0.5;
    if (jumpEyeZ < targetEyeZ && sim.velZ <= 0) {
      cam.eyeZ = jumpEyeZ + (targetEyeZ - jumpEyeZ) * Math.min(1, dt * 15);
      sim.velZ = 0;
    } else if (jumpEyeZ > targetEyeZ + 0.005 || sim.velZ > 0) {
      sim.velZ -= 14.5 * dt;
      let nextEyeZ = jumpEyeZ + sim.velZ * dt;
      const cellCeilH = activeGeo.ceilH ? activeGeo.ceilH[curGy]?.[curGx] ?? 99 : 99;
      if (cellCeilH < 90 && nextEyeZ > cellCeilH - 0.22) {
        nextEyeZ = cellCeilH - 0.22;
        if (sim.velZ > 0) sim.velZ = 0;
      }
      if (nextEyeZ <= targetEyeZ && groundH > -5.5 && sim.velZ <= 0) {
        cam.eyeZ = targetEyeZ;
        if (sim.velZ < -2.4) {
          cam.landingRecoil = Math.min(1.0, Math.abs(sim.velZ) / 6.5);
          try {
            ChiptuneAudio.playConcreteStep?.(0.74);
          } catch {}
        }
        sim.velZ = 0;
      } else {
        cam.eyeZ = nextEyeZ;
      }
    } else {
      cam.eyeZ = targetEyeZ;
      sim.velZ = 0;
    }

    if ((cam.eyeZ ?? 0.5) < (layout.id === 'megastructure-03' ? -3.6 : -2.8)) {
      if (layout.id === 'megastructure-05' && s05SiegeRef.current.breached) {
        // Intentional center-pit descent into Sector 06
      } else if (layout.id === 'megastructure-03') {
        if (groundH <= -5.5) {
        const s03 = s03SpiralRef.current;
        s03.fallLoops += 1;
        if (s03.fallLoops < 3) {
          cam.eyeZ = (cam.eyeZ ?? -3.6) + 8.0;
          sim.velZ = Math.max(-9.5, Math.min(sim.velZ, -5.8));
          try {
            ChiptuneAudio.playStructuralShift?.(0, 0.35);
          } catch {}
          if (s03.fallLoops === 1) {
            showWhisper('SHAFT RECURSION // FREEFALL LOOPING', 2400, 'GASLIGHT');
          }
        } else {
          s03.fallLoops = 0;
          const rMargin = 0.35;
          const safeValid =
            sampleSolidDeck(sim.lastSafeX, sim.lastSafeY) &&
            sampleSolidDeck(sim.lastSafeX - rMargin, sim.lastSafeY) &&
            sampleSolidDeck(sim.lastSafeX + rMargin, sim.lastSafeY) &&
            sampleSolidDeck(sim.lastSafeX, sim.lastSafeY - rMargin) &&
            sampleSolidDeck(sim.lastSafeX, sim.lastSafeY + rMargin);
          const rstX = safeValid ? sim.lastSafeX : layout.start.x + 0.5;
          const rstY = safeValid ? sim.lastSafeY : layout.start.y + 0.5;
          const rstAng = Math.atan2(16.0 - rstY, rstX - 16.0);
          s03.prevAng = rstAng;
          syncSector03SpiralFloor(activeGeo, rstAng);
          const rstGx = Math.max(0, Math.min(mw - 1, Math.floor(rstX)));
          const rstGy = Math.max(0, Math.min(mh - 1, Math.floor(rstY)));
          const rstZ = (activeGeo.floorH?.[rstGy]?.[rstGx] ?? 0) + 0.5;
          cam.x = rstX;
          cam.y = rstY;
          cam.eyeZ = rstZ;
          cam.landingRecoil = 0.72;
          sim.velX = 0;
          sim.velY = 0;
          sim.velZ = 0;
          try {
            ChiptuneAudio.playStructuralShift?.(0, 0.68);
          } catch {}
          showWhisper('RECURSION ARREST // RETURNED TO SPIRAL RING', 3000, 'GASLIGHT');
        }
        }
      } else {
      // Verify lastSafe is still solid deck with a +/-0.35 margin; otherwise fall back to sector start bay
      const rMargin = 0.35;
      const safeValid =
        sampleSolidDeck(sim.lastSafeX, sim.lastSafeY) &&
        sampleSolidDeck(sim.lastSafeX - rMargin, sim.lastSafeY) &&
        sampleSolidDeck(sim.lastSafeX + rMargin, sim.lastSafeY) &&
        sampleSolidDeck(sim.lastSafeX, sim.lastSafeY - rMargin) &&
        sampleSolidDeck(sim.lastSafeX, sim.lastSafeY + rMargin);

      const rstX = safeValid ? sim.lastSafeX : layout.start.x + 0.5;
      const rstY = safeValid ? sim.lastSafeY : layout.start.y + 0.5;
      const rstGx = ((Math.floor(rstX) % mw) + mw) % mw;
      const rstGy = ((Math.floor(rstY) % mh) + mh) % mh;
      const rstZ = safeValid
        ? sim.lastSafeZ
        : (activeGeo.floorH?.[rstGy]?.[rstGx] ?? 0) + 0.5;

      cam.x = rstX;
      cam.y = rstY;
      cam.eyeZ = rstZ;
      cam.landingRecoil = 0.85;
      sim.velX = 0;
      sim.velY = 0;
      sim.velZ = 0;
      megaCombatRef.current.hurtFlash = Math.max(megaCombatRef.current.hurtFlash, 0.55);
      if (stalkerRef.current) {
        stalkerRef.current.blackoutAlpha = 0.65;
      }
      try {
        ChiptuneAudio.playStructuralShift?.(0, 1.05);
      } catch {}
      showWhisper('FALL ARREST // TELEMETRY RESET TO LAST DECK', 3600, 'CRITICAL');
      }
    }
  }
}
