import { ChiptuneAudio } from '../../../audio/ChiptuneAudio';
import { fpsPerfProbe } from '../../../utils/fpsRenderer';
import { findNachtInteractTarget, isBlockedByNachtBarrier } from '../../../utils/nachtMode';
import { isPerfOverlayEnabled } from '../../../utils/perfOverlay';
import type { FpsGame } from '../fpsGame';
import {
  KEY_TURN_SPEED,
  PLAYER_RADIUS,
  SPRINT_SPEED,
  WALK_SPEED,
  buildLiveGeoForLayer,
  circleIntersectsBox,
  isGridWall,
  normalizeAngleDiff,
  type InteractTarget,
  type LiveGeoState,
} from '../fpsGeo';
import { COMPASS_CYCLE_PX, COMPASS_PX_PER_RAD } from '../fpsWords';
import { steerAlone } from './autopilot';
import { surviveTerminal, tickCombat } from './combat';
import { drawFrame, showElevation, showPerf } from './drawFrame';
import { readPad } from './fpsInput';
import { findMegaTarget, readInscriptions } from './fpsPromptTargets';
import { followLoops, shiftWalls, watchTurnBacks } from './portals';
import { climbHelix } from './sector03';
import { checkZealotDoor } from './sectorExit';
import { tickSurveyor } from './surveyor';
import { standOnFloor, walk } from './walking';

/** The loop: one step for each picture the browser shows, until the place changes. */
export function runMainLoop(game: FpsGame) {
  const {
    adsHeldRef, camRef, canvasRef, compassBeaconRef, compassTrackRef, coopMenuOpenRef, downedStateRef,
    drawAutomapCanvas, entitiesRef, gamepadActionsRef, gamepadStateRef, hasMovedRef, interactTargetRef,
    joyVecRef, keysRef, layerCacheRef, layout, liveGeoRef, megaStoryRef, minimapCanvasRef,
    modalPausedRef, mode, nachtMinimapHiddenRef, nachtSessionRef, screenShakeRef, setHasMovedOnce,
    setInteractTarget, simRef, stalkerRef, triggerBulkheadOrExit, usedShrinesRef, visitedRef,
    wayfinderRef,
  } = game;

  let rafId = 0;

  const applyS04RelayTiles = (geo: LiveGeoState) => {
    if (layout.id !== 'megastructure-04' || geo.layerId === '04-ABYSS') return;
    const rMap = megaStoryRef.current.relaysUnlocked || {};
    if (geo.grid[15]) geo.grid[15][3] = rMap['relay-04-1'] ? 14 : 13;
    if (geo.grid[4]) geo.grid[4][16] = rMap['relay-04-2'] ? 14 : 13;
    if (geo.grid[15]) geo.grid[15][28] = rMap['relay-04-3'] ? 14 : 13;
  };

  const getOrLoadLayer = (targetLayerId: string): LiveGeoState | null => {
    const existing = layerCacheRef.current.get(targetLayerId);
    if (existing) {
      applyS04RelayTiles(existing);
      return existing;
    }
    if (!layout.megaLayers?.[targetLayerId]) return null;
    const built = buildLiveGeoForLayer(layout, targetLayerId);
    applyS04RelayTiles(built);
    layerCacheRef.current.set(targetLayerId, built);
    return built;
  };

  const isCircleBlockedOnGeo = (
    geo: LiveGeoState,
    cx: number,
    cy: number,
    eyeZVal: number
  ): boolean => {
    const g = geo.grid;
    const mw = g[0].length;
    const mh = g.length;
    const gx0 = Math.floor(cx - PLAYER_RADIUS);
    const gx1 = Math.floor(cx + PLAYER_RADIUS);
    const gy0 = Math.floor(cy - PLAYER_RADIUS);
    const gy1 = Math.floor(cy + PLAYER_RADIUS);

    for (let gy = gy0; gy <= gy1; gy++) {
      for (let gx = gx0; gx <= gx1; gx++) {
        if (isGridWall(g, gx, gy, layout.wrapAround)) {
          if (circleIntersectsBox(cx, cy, PLAYER_RADIUS, gx, gy, gx + 1, gy + 1)) {
            return true;
          }
        } else if (geo.floorH) {
          const wx = ((gx % mw) + mw) % mw;
          const wy = ((gy % mh) + mh) % mh;
          const tileH = geo.floorH[wy][wx];
          const footZ = eyeZVal - 0.5;
          if (tileH - footZ > 0.48) {
            if (circleIntersectsBox(cx, cy, PLAYER_RADIUS, gx, gy, gx + 1, gy + 1)) {
              const curX = camRef.current.x;
              const curY = camRef.current.y;
              if (circleIntersectsBox(curX, curY, PLAYER_RADIUS, gx, gy, gx + 1, gy + 1)) {
                const boxCx = gx + 0.5;
                const boxCy = gy + 0.5;
                const curDistSq = (curX - boxCx) ** 2 + (curY - boxCy) ** 2;
                const nextDistSq = (cx - boxCx) ** 2 + (cy - boxCy) ** 2;
                if (nextDistSq >= curDistSq) {
                  continue;
                }
              }
              return true;
            }
          }
        }
        const scKey = layout.wrapAround
          ? `${((gx % mw) + mw) % mw},${((gy % mh) + mh) % mh}`
          : `${gx},${gy}`;
        if (geo.solidScenery.has(scKey)) {
          const dx = cx - (gx + 0.5);
          const dy = cy - (gy + 0.5);
          const minSep = PLAYER_RADIUS + 0.25;
          if (dx * dx + dy * dy < minSep * minSep) return true;
        }
      }
    }

    for (const sh of layout.shrines || []) {
      if (usedShrinesRef.current.has(sh.id)) continue;
      const dx = cx - (sh.x + 0.5);
      const dy = cy - (sh.y + 0.5);
      const minSep = PLAYER_RADIUS + 0.24;
      if (dx * dx + dy * dy < minSep * minSep) return true;
    }

    if (layout.id === 'mega-nacht-test' && isBlockedByNachtBarrier(nachtSessionRef.current, cx, cy, PLAYER_RADIUS, circleIntersectsBox)) {
      return true;
    }

    for (const ent of entitiesRef.current) {
      const dx = cx - (ent.x + 0.5);
      const dy = cy - (ent.y + 0.5);
      const minSep = PLAYER_RADIUS + 0.27;
      if (dx * dx + dy * dy < minSep * minSep) return true;
    }

    return false;
  };

  const isCircleBlocked = (cx: number, cy: number): boolean =>
    isCircleBlockedOnGeo(liveGeoRef.current, cx, cy, camRef.current.eyeZ ?? 0.5);

  const step = (now: number) => {
    const perfOn = isPerfOverlayEnabled();
    fpsPerfProbe.enabled = perfOn;
    const perfT0 = perfOn ? performance.now() : 0;
    const cam = camRef.current;
    const sim = simRef.current;
    let activeGeo = liveGeoRef.current;
    const dt = Math.min(0.05, Math.max(0.001, (now - cam.lastTick) / 1000));

    const wrapCoord = (v: number, size: number) => ((v % size) + size) % size;
    const wrapDelta = (d: number, size: number) => {
      let r = d % size;
      if (r > size * 0.5) r -= size;
      else if (r < -size * 0.5) r += size;
      return r;
    };

    // Poll XInput / W3C Gamepad (Start works even while paused)
    const gpList = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : null;
    let activePad: Gamepad | null = null;
    if (gpList) {
      for (let gi = 0; gi < gpList.length; gi++) {
        if (gpList[gi] && gpList[gi]!.connected) {
          activePad = gpList[gi]!;
          break;
        }
      }
    }
    const gp = gamepadStateRef.current;
    const gpBtn = (idx: number) => Boolean(activePad?.buttons[idx]?.pressed || (activePad?.buttons[idx]?.value ?? 0) > 0.35);
    const gpAxis = (idx: number, dz = 0.16) => {
      const raw = activePad?.axes[idx] ?? 0;
      const mag = Math.abs(raw);
      if (mag < dz) return 0;
      const norm = (mag - dz) / (1 - dz);
      return Math.sign(raw) * norm;
    };
    const startNow = gpBtn(9);
    if (startNow && !gp.startPrev && !sim.exited) {
      gamepadActionsRef.current.togglePause();
    }
    gp.startPrev = startNow;

    if (!modalPausedRef.current && !sim.exited) {
      const keys = keysRef.current;
      const joy = joyVecRef.current;

      const turnLeft = keys.has('ArrowLeft');
      const turnRight = keys.has('ArrowRight');
      if (turnLeft) cam.angle -= KEY_TURN_SPEED * dt;
      if (turnRight) cam.angle += KEY_TURN_SPEED * dt;

      let forwardIn = (keys.has('w') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('s') || keys.has('ArrowDown') ? 1 : 0);
      let strafeIn = (keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0);

      if (Math.abs(joy.x) > 0.08 || Math.abs(joy.y) > 0.08) {
        forwardIn -= joy.y;
        strafeIn += joy.x;
      }

      const inMag = Math.hypot(forwardIn, strafeIn);
      if (inMag > 1) {
        forwardIn /= inMag;
        strafeIn /= inMag;
      }

      const isDownedNow = downedStateRef.current.downed;
      const isDeadNow = downedStateRef.current.dead;
      // Gamepad movement, look & combat inputs
      const menuBlocked = coopMenuOpenRef.current;
      ({ forwardIn, strafeIn } = readPad(game, { activePad, cam, dt, forwardIn, gp, gpAxis, gpBtn, menuBlocked, strafeIn }));

      // Stealth / Jobs4Blue Idle Autopilot (Nacht Co-op & Solo)
      ({ forwardIn, strafeIn } = steerAlone(game, { cam, dt, forwardIn, isDeadNow, isDownedNow, strafeIn }));

      const clampedMag = Math.hypot(forwardIn, strafeIn);
      if (clampedMag > 1) {
        forwardIn /= clampedMag;
        strafeIn /= clampedMag;
      }
      const isSprinting = !menuBlocked && !isDownedNow && !isDeadNow && (keys.has('shift') || gp.sprintLatch);
      const maxSpeed = isDeadNow ? 0 : isDownedNow ? WALK_SPEED * 0.34 : isSprinting ? SPRINT_SPEED : WALK_SPEED;

      let dirX = Math.cos(cam.angle);
      let dirY = Math.sin(cam.angle);
      let rightX = -dirY;
      let rightY = dirX;

      const desiredVx = (dirX * forwardIn + rightX * strafeIn) * maxSpeed;
      const desiredVy = (dirY * forwardIn + rightY * strafeIn) * maxSpeed;

      const accelLerp = inMag > 0.05 ? 1 - Math.exp(-18 * dt) : 1 - Math.exp(-14 * dt);
      sim.velX += (desiredVx - sim.velX) * accelLerp;
      sim.velY += (desiredVy - sim.velY) * accelLerp;

      // Sub-step continuous collision, wall sliding & signed-distance portal crossing
      const totalDx = sim.velX * dt;
      const totalDy = sim.velY * dt;
      const subSteps = Math.max(1, Math.ceil(Math.hypot(totalDx, totalDy) / 0.06));
      let curSubDx = totalDx / subSteps;
      let curSubDy = totalDy / subSteps;
      let movedDist = 0;

      ({ curSubDx, curSubDy, movedDist, activeGeo, dirX, dirY, rightX, rightY } = walk(game, {
        activeGeo, cam, curSubDx, curSubDy, dirX, dirY, getOrLoadLayer, isCircleBlocked,
        isCircleBlockedOnGeo, movedDist, now, rightX, rightY, sim, subSteps, wrapCoord,
      }));

      if (layout.wrapAround) {
        const mapW = activeGeo.grid[0].length;
        const mapH = activeGeo.grid.length;
        if (cam.x < 0) cam.x += mapW;
        else if (cam.x >= mapW) cam.x -= mapW;
        if (cam.y < 0) cam.y += mapH;
        else if (cam.y >= mapH) cam.y -= mapH;
      }

      // Sector 03: Infinite circular spiral staircase, dying terminal kill-switch, and reverse-climb bridge
      ({ activeGeo } = climbHelix(game, { activeGeo, cam, now, sim }));
      const speedNow = movedDist / dt;
      cam.moveSpeedNorm = Math.min(1.4, speedNow / WALK_SPEED);
      cam.strafeTilt = -strafeIn * 0.011;

      if (movedDist > 0.002) {
        if (!hasMovedRef.current && speedNow > 0.4) {
          hasMovedRef.current = true;
          setHasMovedOnce(true);
        }
        sim.stridePhase += movedDist * (isSprinting ? 4.35 : 3.85);
        cam.bobOffsetY = Math.sin(sim.stridePhase) * (isSprinting ? 6.2 : 2.8) * (adsHeldRef.current ? 0.35 : 1.0) * Math.min(1.1, cam.moveSpeedNorm);
        const nextStepIdx = Math.floor(sim.stridePhase / Math.PI);
        if (nextStepIdx !== sim.stepIndex) {
          sim.stepIndex = nextStepIdx;
          try {
            if (layout.megastructure) {
              ChiptuneAudio.playConcreteStep?.(0.86 + Math.random() * 0.24);
            } else {
              ChiptuneAudio.playWoodTick(0.84 + Math.random() * 0.14);
            }
          } catch {}
        }
      } else {
        cam.bobOffsetY = (cam.bobOffsetY || 0) * Math.exp(-10 * dt);
        cam.moveSpeedNorm = 0;
      }
      const sprintTarget = isSprinting && movedDist > 0.002 && !adsHeldRef.current ? 1 : 0;
      const curSprint = cam.sprintBlend ?? 0;
      cam.sprintBlend = curSprint + (sprintTarget - curSprint) * Math.min(1, dt * (sprintTarget > curSprint ? 8.5 : 11.0));
      if (cam.sprintBlend < 0.002) cam.sprintBlend = 0;

      // Zealot Post-Boss Secret Hallway: Standing inside West or East wing holding Red Colossus + Kraken + Tadpole unseals Bulkhead 00
      checkZealotDoor(game, { activeGeo, cam });

      // MyHouse-style Directional Winding Loop (Sector 01 CCW Pier Swap)
      ({ activeGeo } = followLoops(game, {
        activeGeo, cam, dirX, dirY, dt, getOrLoadLayer, isCircleBlockedOnGeo, rightX, rightY, sim, wrapDelta,
      }));

      // Antichamber-style Recursion Turn-Back Puzzle (turn around > 130deg repeatedly to break infinite loop)
      ({ activeGeo } = watchTurnBacks(game, { activeGeo, cam, getOrLoadLayer, isCircleBlockedOnGeo, movedDist, sim, wrapDelta }));

      // 2.5D Verticality physics (smooth stair climb, ledge gravity drop, landing recoil, pit recovery)
      cam.landingRecoil = Math.max(0, (cam.landingRecoil ?? 0) - dt * 4.5);
      standOnFloor(game, { activeGeo, cam, dt, sim });

      // Fog of war discovery around continuous position
      const gx = Math.floor(cam.x);
      const gy = Math.floor(cam.y);
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          if (dx * dx + dy * dy <= 5) {
            visitedRef.current.add(`${gx + dx},${gy + dy}`);
          }
        }
      }

      // Non-Euclidean blind-spot architecture mutation & distant structural groans
      shiftWalls(game, { activeGeo, cam, dirX, dirY, movedDist, now, rightX, rightY, sim, wrapDelta });

      ({ activeGeo } = tickCombat(game, { activeGeo, cam, dt, now, sim }));

      if (layout.megastructure && stalkerRef.current.blackoutAlpha > 0) {
        stalkerRef.current.blackoutAlpha = Math.max(0, stalkerRef.current.blackoutAlpha - dt * 1.45);
        if (stalkerRef.current.blackoutAlpha < 0.01) stalkerRef.current.blackoutAlpha = 0;
      }

      // Restrained Diegetic Surveyor AI inside the Megastructure (PASSIVE vs CAT_AND_MOUSE)
      tickSurveyor(game, {
        activeGeo, cam, dirX, dirY, dt, isCircleBlockedOnGeo, now, rightX, rightY, sim, wrapCoord, wrapDelta,
      });

      // Check stepping onto Exit threshold portal / service bulkhead
      const hasValidExit = activeGeo.exit.x >= 0 && activeGeo.exit.y >= 0;
      let exDist = Infinity;
      if (hasValidExit) {
        let exDx = cam.x - (activeGeo.exit.x + 0.5);
        let exDy = cam.y - (activeGeo.exit.y + 0.5);
        if (layout.wrapAround) {
          const mw = activeGeo.grid[0].length;
          const mh = activeGeo.grid.length;
          exDx = wrapDelta(exDx, mw);
          exDy = wrapDelta(exDy, mh);
        }
        exDist = Math.hypot(exDx, exDy);
        if (!layout.megastructure && exDist < 0.55) {
          triggerBulkheadOrExit();
        }
      }

      // Invisible one-shot floor message triggers (fire once per layer coordinate, then deactivate)
      readInscriptions(game, { activeGeo, cam, now, sim, wrapDelta });

      // Compute best nearby interactable target
      let bestTarget: InteractTarget | null = null;
      let bestScore = Infinity;

      ({ bestScore, bestTarget } = findMegaTarget(game, { activeGeo, bestScore, bestTarget, cam, dirX, dirY, exDist, hasValidExit, wrapDelta }));

      if (layout.id === 'mega-nacht-test') {
        const nachtHit = findNachtInteractTarget(nachtSessionRef.current, cam.x, cam.y, dirX, dirY, bestScore);
        if (nachtHit) {
          bestScore = nachtHit.score;
          bestTarget = nachtHit.target;
        }
      }

      const promptKey = bestTarget
        ? `${bestTarget.kind}:${bestTarget.id}:${bestTarget.verb}:${bestTarget.title}:${bestTarget.subtitle}`
        : '';
      if (promptKey !== sim.lastPromptKey) {
        sim.lastPromptKey = promptKey;
        interactTargetRef.current = bestTarget;
        setInteractTarget(bestTarget);
      }
    } else {
      ({ activeGeo } = surviveTerminal(game, { activeGeo, cam, dt, sim }));
    }

    // Render 3D scene
    const canvas = canvasRef.current;
    drawFrame(game, { activeGeo, cam, canvas, dt, now });

    // Update 60 FPS Sliding Compass DOM directly (zero React re-render)
    if (compassTrackRef.current) {
      // North = -PI/2 -> deg 0 (drifts erratically in the unmapped Megastructure)
      const drift = layout.megastructure
        ? Math.sin(now * 0.00042) * 1.15 + Math.sin(now * 0.0019) * 0.16 + sim.compassBias
        : 0;
      const degAngle = ((cam.angle + Math.PI * 0.5 + drift) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      const shiftPx = degAngle * COMPASS_PX_PER_RAD;
      compassTrackRef.current.style.transform = `translate3d(${-(shiftPx + COMPASS_CYCLE_PX)}px, 0, 0)`;
    }
    if (compassBeaconRef.current) {
      const dx = layout.exit.x + 0.5 - cam.x;
      const dy = layout.exit.y + 0.5 - cam.y;
      const dist = Math.hypot(dx, dy);
      const showBeacon = !layout.megastructure && (wayfinderRef.current || mode === 'POST_BOSS' || dist < 6.0);
      if (showBeacon) {
        const targetAng = Math.atan2(dy, dx);
        const diff = normalizeAngleDiff(targetAng, cam.angle);
        const clampedOffset = Math.max(-124, Math.min(124, diff * COMPASS_PX_PER_RAD));
        compassBeaconRef.current.style.opacity = '1';
        compassBeaconRef.current.style.transform = `translate3d(${clampedOffset}px, 0, 0)`;
      } else {
        compassBeaconRef.current.style.opacity = '0';
      }
    }

    // Throttled direct-DOM facility elevation telemetry update
    showElevation(game, { activeGeo, cam, now, sim });

    // Adaptive automap: redraws every frame while the player is moving or turning (so the
    // minimap never visibly steps against the 60 Hz viewport) and drops to ~10 Hz when idle.
    // Disabled in POST_BOSS dungeons, or when hidden via [M] in Nacht.
    let automapMs = 0;
    const skipNachtMap = layout.id === 'mega-nacht-test' && nachtMinimapHiddenRef.current;
    if (mode !== 'POST_BOSS' && !skipNachtMap) {
      const automapLayerKey =
        layout.id === 'mega-nacht-test'
          ? `${activeGeo.layerId}:${cam.x < 32 ? 1 : 2}`
          : activeGeo.layerId;
      const moved =
        Math.abs(cam.x - sim.lastAutomapX) > 0.002 ||
        Math.abs(cam.y - sim.lastAutomapY) > 0.002 ||
        Math.abs(normalizeAngleDiff(cam.angle, sim.lastAutomapAng)) > 0.002;
      const minimapIntervalMs = layout.id === 'mega-nacht-test' ? 65 : 0;
      if ((moved && now - sim.lastAutomapAt >= minimapIntervalMs) || now - sim.lastAutomapAt >= 100 || automapLayerKey !== sim.lastAutomapLayer) {
        sim.lastAutomapAt = now;
        sim.lastAutomapX = cam.x;
        sim.lastAutomapY = cam.y;
        sim.lastAutomapAng = cam.angle;
        sim.lastAutomapLayer = automapLayerKey;
        const aT = perfOn ? performance.now() : 0;
        drawAutomapCanvas(minimapCanvasRef.current, false);
        if (perfOn) automapMs = performance.now() - aT;
      }
    }

    const sh = screenShakeRef.current;
    if (canvasRef.current) {
      if (sh.timer > 0) {
        sh.timer = Math.max(0, sh.timer - dt);
        const frac = sh.duration > 0 ? sh.timer / sh.duration : 0;
        const mag = sh.intensity * frac * frac;
        const sx = (Math.random() * 2 - 1) * mag;
        const sy = (Math.random() * 2 - 1) * mag * 0.85;
        canvasRef.current.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) scale(1.03)`;
      } else if (canvasRef.current.style.transform) {
        canvasRef.current.style.transform = '';
      }
    }

    showPerf(game, { automapMs, perfOn, perfT0 });

    rafId = requestAnimationFrame(step);
  };

  rafId = requestAnimationFrame(step);
  return () => cancelAnimationFrame(rafId);
}
