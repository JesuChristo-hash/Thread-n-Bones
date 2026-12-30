import { ChiptuneAudio } from '../../../audio/ChiptuneAudio';
import { isSolidDungeonTile } from '../../../data/dungeonLayouts';
import type { FpsCameraState } from '../../../utils/fpsRenderer';
import type { FpsGame, FpsSim } from '../fpsGame';
import type { LiveGeoState } from '../fpsGeo';
import { huntRacks } from './surveyorRacks';
import { huntVault } from './surveyorVault';

/** Puts the surveyor in the sector, or takes it out when it is switched off. */
export function wakeOrRestStalker(game: FpsGame) {
  const { camRef, layout, liveGeoRef, stalkerAuxRef, stalkerEnabled, stalkerRef } = game;

  if (!stalkerEnabled || !layout.megastructure) {
    stalkerRef.current = {
      active: false,
      x: 16.5,
      y: 12.5,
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
      orbitDir: 1,
      catchCount: 0,
      dormantTimer: layout.id === 'megastructure-06' ? 2.4 : (9999),
      perchTimer: 0,
      encounters: 0,
      corneredTimer: 0,
      retreatElapsed: 0,
    };
  } else {
    const ag = liveGeoRef.current;
    const mw = ag.grid[0]?.length || 32;
    const mh = ag.grid.length || 32;
    const cam = camRef.current;
    const stX = layout.id === 'megastructure-06' ? 21.5 : ((Math.floor(cam.x) + 13) % mw) + 0.5;
    const stY = layout.id === 'megastructure-06' ? 7.5 : ((Math.floor(cam.y) - 14 + mh) % mh) + 0.5;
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
  }
}

interface TickSurveyorFrame {
  activeGeo: LiveGeoState;
  cam: FpsCameraState;
  dirX: number;
  dirY: number;
  dt: number;
  isCircleBlockedOnGeo: (geo: LiveGeoState, cx: number, cy: number, eyeZVal: number) => boolean;
  now: number;
  rightX: number;
  rightY: number;
  sim: FpsSim;
  wrapCoord: (v: number, size: number) => number;
  wrapDelta: (d: number, size: number) => number;
}

/** Whichever surveyor walks this sector, one step. */
export function tickSurveyor(game: FpsGame, frame: TickSurveyorFrame) {
  const { layout, megaCombatRef, showWhisper, stalkerAuxRef, stalkerEnabledRef, stalkerRef } = game;
  const {
    activeGeo, cam, dirX, dirY, dt, isCircleBlockedOnGeo, now, rightX, rightY, sim, wrapCoord, wrapDelta,
  } = frame;

  if (layout.megastructure && stalkerEnabledRef.current && stalkerRef.current.active) {
    const st = stalkerRef.current;
    const aux = stalkerAuxRef.current;
    const mapW = activeGeo.grid[0].length;
    const mapH = activeGeo.grid.length;
    const depth = layout.megaDepth ?? 0;
    const isCatAndMouse = layout.stalkerProfile === 'CAT_AND_MOUSE';

    if (aux.stareSfxCooldown > 0) {
      aux.stareSfxCooldown = Math.max(0, aux.stareSfxCooldown - dt);
    }
    if (aux.humCooldown > 0) {
      aux.humCooldown = Math.max(0, aux.humCooldown - dt);
    }

    const isWalkableCell = (wx: number, wy: number) => {
      const cGx = Math.floor(wrapCoord(wx, mapW));
      const cGy = Math.floor(wrapCoord(wy, mapH));
      return (
        !isSolidDungeonTile(activeGeo.grid[cGy][cGx]) &&
        (!activeGeo.floorH || activeGeo.floorH[cGy][cGx] > -5.5)
      );
    };
    const isSightOpenCell = (wx: number, wy: number) => {
      const cGx = Math.floor(wrapCoord(wx, mapW));
      const cGy = Math.floor(wrapCoord(wy, mapH));
      return !isSolidDungeonTile(activeGeo.grid[cGy][cGx]);
    };
    const hasSightLos = (x0: number, y0: number, x1: number, y1: number) => {
      const dx = wrapDelta(x1 - x0, mapW);
      const dy = wrapDelta(y1 - y0, mapH);
      const dist = Math.hypot(dx, dy);
      const steps = Math.max(1, Math.ceil(dist * 3.5));
      for (let i = 1; i < steps; i++) {
        const f = i / steps;
        if (!isSightOpenCell(x0 + dx * f, y0 + dy * f)) return false;
      }
      return true;
    };

    if (layout.id === 'megastructure-08') {
      // SECTOR 08 // PHYSICAL VAULT SURVEYOR (deployed at 2/3 anchors)
      huntVault(game, { activeGeo, aux, cam, dt, isWalkableCell, mapH, mapW, now, sim, st });
    } else if (layout.id === 'megastructure-06') {
      // =================================================================
      // SECTOR 06 // MAZE-NATIVE PHYSICAL SURVEYOR
      // Zero teleporting, zero weeping-angel freeze, zero map-warp catch.
      // Patrols racks with gentle linger pressure, investigates sound,
      // hunts on confirmed LOS (or full alert post-breaker), shoves on hit.
      // =================================================================
      huntRacks(game, {
        activeGeo, aux, cam, dt, hasSightLos, isCircleBlockedOnGeo, isWalkableCell, mapH, mapW, now, st,
      });
    } else if (megaCombatRef.current.stalkerStunTimer <= 0) {

    if (st.phase === 'DORMANT') {
      st.alertMode = 'IDLE';
      st.agitation = Math.max(0, st.agitation - dt * 0.08);
      st.stareTimer = 0;
      aux.corneredTimer = 0;
      aux.retreatElapsed = 0;
      aux.dormantTimer -= dt;

      if (aux.dormantTimer <= 0) {
        const elevatedCandidates: Array<[number, number]> = [];
        const openCandidates: Array<[number, number]> = [];

        for (let tries = 0; tries < 40; tries++) {
          const cx = Math.floor(Math.random() * mapW) + 0.5;
          const cy = Math.floor(Math.random() * mapH) + 0.5;
          if (!isWalkableCell(cx, cy)) continue;
          const dx = wrapDelta(cx - cam.x, mapW);
          const dy = wrapDelta(cy - cam.y, mapH);
          const d = Math.hypot(dx, dy);
          if (d < (isCatAndMouse ? 10 : 13) || d > 20) continue;
          const dotBehind = (dx * dirX + dy * dirY) / Math.max(0.01, d);
          if (dotBehind > -0.15) continue;

          const cGx = Math.floor(cx);
          const cGy = Math.floor(cy);
          const fH = activeGeo.floorH ? activeGeo.floorH[cGy]?.[cGx] ?? 0 : 0;
          if (fH > 0.3) elevatedCandidates.push([cx, cy]);
          else openCandidates.push([cx, cy]);
        }

        let picked: [number, number] | null = null;
        let wantPerch = false;
        if (elevatedCandidates.length > 0 && Math.random() < 0.45) {
          picked = elevatedCandidates[Math.floor(Math.random() * elevatedCandidates.length)];
          wantPerch = true;
        } else if (openCandidates.length > 0) {
          picked = openCandidates[Math.floor(Math.random() * openCandidates.length)];
        } else if (elevatedCandidates.length > 0) {
          picked = elevatedCandidates[Math.floor(Math.random() * elevatedCandidates.length)];
          wantPerch = true;
        }

        if (picked) {
          st.x = picked[0];
          st.y = picked[1];
          st.phase = wantPerch && !isCatAndMouse ? 'PERCH' : 'STALK';
          st.agitation = 0;
          st.stareTimer = 0;
          aux.corneredTimer = 0;
          aux.retreatElapsed = 0;
          aux.hiddenTimer = 0;
          aux.perchTimer = 14 + Math.random() * 14;
          aux.encounters += 1;
        } else {
          aux.dormantTimer = 3.5;
        }
      }
    } else {
      const toStX = wrapDelta(st.x - cam.x, mapW);
      const toStY = wrapDelta(st.y - cam.y, mapH);
      const dist = Math.max(0.05, Math.hypot(toStX, toStY));
      const dot = (toStX * dirX + toStY * dirY) / dist;
      const inFov = dot > 0.72 && dist < 19.5 && hasSightLos(cam.x, cam.y, st.x, st.y);

      if (st.phase === 'PERCH') {
        st.alertMode = 'IDLE';
        aux.perchTimer -= dt;
        if (inFov) {
          st.phase = 'FROZEN';
          st.alertMode = 'LENS';
          st.stareTimer = 0;
          st.agitation = Math.min(1, st.agitation + 0.12);
          if (aux.stareSfxCooldown <= 0 && dist < 14) {
            aux.stareSfxCooldown = 5.5;
            try {
              ChiptuneAudio.playStalkerStare?.(0.38 + (1 - dist / 14) * 0.35);
            } catch {}
          }
        } else if (aux.perchTimer <= 0) {
          if (Math.random() < 0.5) {
            st.phase = 'STALK';
            aux.hiddenTimer = 0;
          } else {
            st.phase = 'DORMANT';
            aux.dormantTimer = isCatAndMouse ? 14 + Math.random() * 10 : 28 + Math.random() * 16;
          }
        }
      } else if (st.phase === 'STALK') {
        st.alertMode = 'IDLE';
        st.agitation = Math.max(0, st.agitation - dt * 0.05);
        if (inFov) {
          st.phase = 'FROZEN';
          st.alertMode = 'LENS';
          st.stareTimer = 0;
          aux.hiddenTimer = 0;
          st.agitation = Math.min(1, st.agitation + 0.14);
          if (aux.stareSfxCooldown <= 0 && dist < 15) {
            aux.stareSfxCooldown = 5.5;
            try {
              ChiptuneAudio.playStalkerStare?.(0.4 + (1 - dist / 15) * 0.35);
            } catch {}
          }
        } else {
          aux.hiddenTimer += dt;
          if (aux.humCooldown <= 0 && dist < 17) {
            aux.humCooldown = 9 + Math.random() * 5;
            const pan = Math.max(-0.88, Math.min(0.88, (toStX * rightX + toStY * rightY) / dist));
            const prox = Math.max(0.1, 1 - dist / 18);
            try {
              ChiptuneAudio.playSurveyorHum?.(pan, prox * 0.6);
            } catch {}
          }
          if (aux.hiddenTimer > (isCatAndMouse ? 24 : 35)) {
            st.phase = 'DORMANT';
            aux.dormantTimer = isCatAndMouse ? 12 + Math.random() * 10 : 32 + Math.random() * 18;
          }
        }
      } else if (st.phase === 'FROZEN') {
        if (inFov) {
          st.stareTimer += dt;
          if (!isCatAndMouse) {
            // Passive floors: brief cold lens stare, then deliberately withdraw and vanish cleanly
            st.alertMode = 'LENS';
            if (st.stareTimer >= 0.65 || dist < 5.0) {
              st.phase = 'RETREAT';
              aux.hiddenTimer = 0;
              aux.corneredTimer = 0;
              aux.retreatElapsed = 0;
            }
          } else {
            // Cat-and-mouse lower floors: escalate cleanly to active CHASE on scrutiny or proximity
            st.agitation = Math.min(1, st.agitation + dt * (dist < 8.5 ? 0.68 : 0.36));
            if ((dist < 8.5 && st.stareTimer >= 0.35) || st.stareTimer >= 0.7 || st.agitation >= 0.72) {
              st.phase = 'CHASE';
              st.alertMode = 'CHASE';
              aux.hiddenTimer = 0;
              try {
                ChiptuneAudio.playStalkerStare?.(0.95);
              } catch {}
            } else {
              st.alertMode = 'LENS';
            }
          }
        } else {
          if (!isCatAndMouse) {
            st.phase = 'RETREAT';
            aux.hiddenTimer = 0;
            aux.corneredTimer = 0;
            aux.retreatElapsed = 0;
          } else {
            st.phase = 'STALK';
            st.alertMode = 'IDLE';
            aux.hiddenTimer = 0;
          }
        }
      } else if (st.phase === 'RETREAT') {
        st.alertMode = 'LENS';
        aux.retreatElapsed += dt;
        if (!inFov) {
          aux.hiddenTimer += dt;
          aux.corneredTimer = Math.max(0, aux.corneredTimer - dt);
          if (aux.hiddenTimer > 1.2 || dist > 18.0) {
            st.phase = 'DORMANT';
            st.alertMode = 'IDLE';
            aux.retreatElapsed = 0;
            aux.dormantTimer = 45 + Math.random() * 25;
            aux.orbitDir = Math.random() < 0.5 ? -1 : 1;
          }
        } else {
          aux.hiddenTimer = 0;
          if (!isCatAndMouse && (aux.retreatElapsed > 3.2 || dist < 4.2)) {
            // Terminate passive pursuit via static vanish rather than kiting ahead of sprinting player
            st.blackoutAlpha = Math.max(st.blackoutAlpha, 0.42);
            st.phase = 'DORMANT';
            st.alertMode = 'IDLE';
            st.agitation = 0;
            st.stareTimer = 0;
            aux.retreatElapsed = 0;
            aux.dormantTimer = 45 + Math.random() * 25;
            aux.orbitDir = Math.random() < 0.5 ? -1 : 1;
            try {
              ChiptuneAudio.playStructuralShift?.(0, 0.35);
            } catch {}
          }
        }
      } else if (st.phase === 'CHASE') {
        st.alertMode = 'CHASE';
        if (!inFov) {
          aux.hiddenTimer += dt;
          if (aux.hiddenTimer > 3.0 || dist > 14.0) {
            st.phase = 'DORMANT';
            st.alertMode = 'IDLE';
            st.agitation = 0.2;
            aux.dormantTimer = 14 + Math.random() * 12;
          }
        } else {
          aux.hiddenTimer = 0;
        }
      }

      // Movement steering & heavy lumbering stride kinematics
      let moveX = 0;
      let moveY = 0;
      let baseSpeed = 0;
      const nx = toStX / dist;
      const ny = toStY / dist;
      const tangX = -ny * aux.orbitDir;
      const tangY = nx * aux.orbitDir;

      if (st.phase === 'PERCH') {
        moveX = tangX;
        moveY = tangY;
        baseSpeed = 0.24;
      } else if (st.phase === 'STALK') {
        const desiredDist = isCatAndMouse ? 11.5 : 16.0 - Math.min(1.5, depth * 0.45);
        const radial = dist > desiredDist + 1.5 ? -0.68 : dist < desiredDist - 1.5 ? 0.52 : 0;
        moveX = nx * radial + tangX;
        moveY = ny * radial + tangY;
        baseSpeed = isCatAndMouse ? 1.45 : 0.95;
      } else if (st.phase === 'RETREAT') {
        moveX = nx * 0.78 + tangX * 0.72;
        moveY = ny * 0.78 + tangY * 0.72;
        baseSpeed = 2.65;
      } else if (st.phase === 'CHASE') {
        moveX = -nx;
        moveY = -ny;
        baseSpeed = 3.65;
      }

      const prevStride = st.stridePhase ?? 0;
      let effectiveSpeed = baseSpeed;
      if (baseSpeed > 0.35) {
        const strideRate = st.phase === 'CHASE' ? 4.4 : 2.8;
        const nextStride = prevStride + dt * strideRate;
        st.stridePhase = nextStride;
        const stridePulse = 0.48 + 0.85 * Math.pow(Math.abs(Math.sin(nextStride)), 1.6);
        effectiveSpeed = baseSpeed * stridePulse;
      }

      const mLen = Math.hypot(moveX, moveY);
      if (effectiveSpeed > 0 && mLen > 0.01) {
        const vx = (moveX / mLen) * effectiveSpeed * dt;
        const vy = (moveY / mLen) * effectiveSpeed * dt;
        let movedSt = 0;
        if (isWalkableCell(st.x + vx, st.y)) {
          st.x = wrapCoord(st.x + vx, mapW);
          movedSt += Math.abs(vx);
        }
        if (isWalkableCell(st.x, st.y + vy)) {
          st.y = wrapCoord(st.y + vy, mapH);
          movedSt += Math.abs(vy);
        }

        if (movedSt < effectiveSpeed * dt * 0.15) {
          aux.orbitDir *= -1;
        } else if (
          dist < 16.5 &&
          st.phase !== 'PERCH' &&
          Math.floor(prevStride / Math.PI) !== Math.floor((st.stridePhase ?? 0) / Math.PI)
        ) {
          const pan = Math.max(-0.92, Math.min(0.92, (toStX * rightX + toStY * rightY) / dist));
          const prox = Math.max(0.14, 1 - dist / 16.5);
          try {
            ChiptuneAudio.playStalkerStep?.(pan, prox);
          } catch {}
        }
      }

      // Catch -> Non-lethal blackout & safe-tile relocation (long cooldown prevents chain-catches)
      if (st.phase !== 'DORMANT' && dist < 0.92 && st.blackoutAlpha < 0.1) {
        st.blackoutAlpha = 1.0;
        st.phase = 'DORMANT';
        st.agitation = 0;
        st.stareTimer = 0;
        aux.dormantTimer = 75 + Math.random() * 25;
        aux.corneredTimer = 0;
        aux.catchCount += 1;

        let destX = sim.lastSafeX;
        let destY = sim.lastSafeY;
        for (let tries = 0; tries < 40; tries++) {
          const cx = Math.floor(Math.random() * mapW) + 0.5;
          const cy = Math.floor(Math.random() * mapH) + 0.5;
          const cd = Math.hypot(wrapDelta(cx - cam.x, mapW), wrapDelta(cy - cam.y, mapH));
          if (cd <= 8) continue;
          const cGx = Math.floor(cx);
          const cGy = Math.floor(cy);
          const fH = activeGeo.floorH ? activeGeo.floorH[cGy]?.[cGx] ?? 0 : 0;
          if (fH <= -5.5) continue;
          if (isCircleBlockedOnGeo(activeGeo, cx, cy, fH + 0.5)) continue;
          destX = cx;
          destY = cy;
          break;
        }

        const dGx = ((Math.floor(destX) % mapW) + mapW) % mapW;
        const dGy = ((Math.floor(destY) % mapH) + mapH) % mapH;
        const destH = activeGeo.floorH ? activeGeo.floorH[dGy]?.[dGx] ?? 0 : 0;

        cam.x = destX;
        cam.y = destY;
        cam.eyeZ = destH + 0.5;
        cam.angle += Math.PI * (0.75 + Math.random() * 0.5);
        sim.velZ = 0;
        sim.lastSafeX = destX;
        sim.lastSafeY = destY;
        sim.lastSafeZ = destH + 0.5;
        sim.portalLatchBox = null;

        try {
          ChiptuneAudio.playStalkerStare?.(1.1);
          ChiptuneAudio.playStructuralShift?.(0, 1.0);
        } catch {}

        const catchLines = [
          'OPTICAL INTERFERENCE // POSITION RE-INDEXED',
          'SIGNAL DROPOUT // ORIENTATION FAULT',
          'SURVEYOR CONTACT // TELEMETRY RESET',
        ];
        showWhisper(catchLines[(aux.catchCount - 1) % catchLines.length], 4800, 'CRITICAL');
      }
    }
    }
  }
}
