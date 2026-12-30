import { ChiptuneAudio } from '../../../audio/ChiptuneAudio';
import { isSolidDungeonTile, type MegaShiftZone } from '../../../data/dungeonLayouts';
import type { FpsCameraState } from '../../../utils/fpsRenderer';
import {
  applyPortalX,
  applyPortalY,
  computePortalTransform,
  resolveExitPlane,
  rotateVecX,
  rotateVecY,
  testSegmentPlaneCrossing,
} from '../../../utils/portalMath';
import type { FpsGame, FpsSim } from '../fpsGame';
import { normalizeAngleDiff, type LiveGeoState } from '../fpsGeo';

interface FollowLoopsFrame {
  activeGeo: LiveGeoState;
  cam: FpsCameraState;
  dirX: number;
  dirY: number;
  dt: number;
  getOrLoadLayer: (targetLayerId: string) => LiveGeoState | null;
  isCircleBlockedOnGeo: (geo: LiveGeoState, cx: number, cy: number, eyeZVal: number) => boolean;
  rightX: number;
  rightY: number;
  sim: FpsSim;
  wrapDelta: (d: number, size: number) => number;
}

/** Corridors that lead somewhere else depending on the way they are walked. */
export function followLoops(game: FpsGame, frame: FollowLoopsFrame) {
  const { layout, liveGeoRef, loopWindingRef } = game;
  const { cam, dirX, dirY, dt, getOrLoadLayer, isCircleBlockedOnGeo, rightX, rightY, sim, wrapDelta } = frame;
  let { activeGeo } = frame;

  if (layout.megastructure && activeGeo.directionalLoops.length > 0) {
    const curMw = activeGeo.grid[0].length;
    const curMh = activeGeo.grid.length;
    const isPointInUnoccludedFov = (geo: LiveGeoState, px: number, py: number): boolean => {
      const gw = geo.grid[0].length;
      const gh = geo.grid.length;
      const dx = wrapDelta(px - cam.x, gw);
      const dy = wrapDelta(py - cam.y, gh);
      const d = Math.hypot(dx, dy);
      if (d > 14.5) return false;
      if (d < 0.05) return true;
      const dot = (dx * dirX + dy * dirY) / d;
      if (dot < 0.38) return false;
      const steps = Math.max(1, Math.ceil(d / 0.3));
      const camEye = cam.eyeZ ?? 0.5;
      for (let i = 1; i < steps; i++) {
        const f = i / steps;
        const sx = ((Math.floor(cam.x + dx * f) % gw) + gw) % gw;
        const sy = ((Math.floor(cam.y + dy * f) % gh) + gh) % gh;
        if (isSolidDungeonTile(geo.grid[sy][sx])) return false;
        if (geo.floorH && geo.floorH[sy][sx] > camEye + 0.35) return false;
      }
      return true;
    };

    for (const loop of activeGeo.directionalLoops) {
      let entry = loopWindingRef.current.get(loop.id);
      if (!entry) {
        entry = { lastAngle: Number.NaN, accum: 0, triggered: false };
        loopWindingRef.current.set(loop.id, entry);
      }
      if (entry.triggered) continue;

      const ldx = wrapDelta(cam.x - loop.centerX, curMw);
      const ldy = wrapDelta(cam.y - loop.centerY, curMh);
      const distCenter = Math.hypot(ldx, ldy);
      if (distCenter >= loop.minRadius && distCenter <= loop.maxRadius) {
        const ang = Math.atan2(ldy, ldx);
        if (!Number.isNaN(entry.lastAngle)) {
          const dAng = normalizeAngleDiff(ang, entry.lastAngle);
          if (Math.sign(dAng) === loop.triggerSign) {
            entry.accum = Math.min(Math.PI * 1.6, entry.accum + Math.abs(dAng));
          } else if (Math.abs(dAng) > 0.001) {
            entry.accum = Math.max(0, entry.accum - Math.abs(dAng) * 0.85);
          }
        }
        entry.lastAngle = ang;
      } else {
        entry.lastAngle = Number.NaN;
        entry.accum = Math.max(0, entry.accum - dt * 0.15);
      }

      if (entry.accum >= loop.requiredAngle) {
        const nextGeo = getOrLoadLayer(loop.targetLayerId);
        if (!nextGeo) continue;
        if (isCircleBlockedOnGeo(nextGeo, cam.x, cam.y, cam.eyeZ ?? 0.5)) continue;

        const curGx = ((Math.floor(cam.x) % curMw) + curMw) % curMw;
        const curGy = ((Math.floor(cam.y) % curMh) + curMh) % curMh;
        const curTileH = activeGeo.floorH ? activeGeo.floorH[curGy]?.[curGx] ?? 0 : 0;
        const nextTileH = nextGeo.floorH ? nextGeo.floorH[curGy]?.[curGx] ?? 0 : 0;
        if (Math.abs(nextTileH - curTileH) > 0.3) continue;

        if (isPointInUnoccludedFov(activeGeo, loop.mutX, loop.mutY)) continue;

        entry.triggered = true;
        liveGeoRef.current = nextGeo;
        activeGeo = nextGeo;
        sim.shiftStates = nextGeo.shiftStates;
        const mDx = wrapDelta(loop.mutX - cam.x, curMw);
        const mDy = wrapDelta(loop.mutY - cam.y, curMh);
        const mDist = Math.max(0.1, Math.hypot(mDx, mDy));
        const pan = Math.max(-0.85, Math.min(0.85, (mDx * rightX + mDy * rightY) / mDist));
        try {
          ChiptuneAudio.playStructuralShift?.(pan, 0.36);
        } catch {}
        break;
      }
    }
  }

  return { activeGeo };
}

interface WatchTurnBacksFrame {
  activeGeo: LiveGeoState;
  cam: FpsCameraState;
  getOrLoadLayer: (targetLayerId: string) => LiveGeoState | null;
  isCircleBlockedOnGeo: (geo: LiveGeoState, cx: number, cy: number, eyeZVal: number) => boolean;
  movedDist: number;
  sim: FpsSim;
  wrapDelta: (d: number, size: number) => number;
}

/** Places that change behind whoever turns round. */
export function watchTurnBacks(game: FpsGame, frame: WatchTurnBacksFrame) {
  const { layout, liveGeoRef, showWhisper, turnBackStateRef } = game;
  const { cam, getOrLoadLayer, isCircleBlockedOnGeo, movedDist, sim, wrapDelta } = frame;
  let { activeGeo } = frame;

  if (layout.megastructure && activeGeo.turnBackZones.length > 0) {
    const curMw = activeGeo.grid[0].length;
    const curMh = activeGeo.grid.length;
    for (const tb of activeGeo.turnBackZones) {
      let entry = turnBackStateRef.current.get(tb.id);
      if (!entry) {
        entry = { anchorAngle: cam.angle, walkDist: 0, reversals: 0, triggered: false };
        turnBackStateRef.current.set(tb.id, entry);
      }
      if (entry.triggered) continue;

      const tdx = wrapDelta(cam.x - tb.centerX, curMw);
      const tdy = wrapDelta(cam.y - tb.centerY, curMh);
      const distCenter = Math.hypot(tdx, tdy);
      if (distCenter < tb.minRadius || distCenter > tb.maxRadius) continue;
      if (
        tb.x0 !== undefined &&
        tb.x1 !== undefined &&
        tb.y0 !== undefined &&
        tb.y1 !== undefined &&
        (cam.x < tb.x0 || cam.x > tb.x1 || cam.y < tb.y0 || cam.y > tb.y1)
      ) {
        entry.walkDist = 0;
        continue;
      }

      entry.walkDist += movedDist;
      if (entry.walkDist >= 1.2 && Math.abs(normalizeAngleDiff(cam.angle, entry.anchorAngle)) >= Math.PI * 0.72) {
        entry.reversals += 1;
        entry.anchorAngle = cam.angle;
        entry.walkDist = 0;
        try {
          ChiptuneAudio.playBulkheadClunk?.();
        } catch {}
      }

      if (entry.reversals >= tb.requiredReversals) {
        const nextGeo = getOrLoadLayer(tb.targetLayerId);
        if (!nextGeo) continue;
        if (isCircleBlockedOnGeo(nextGeo, cam.x, cam.y, cam.eyeZ ?? 0.5)) continue;
        entry.triggered = true;
        liveGeoRef.current = nextGeo;
        activeGeo = nextGeo;
        sim.shiftStates = nextGeo.shiftStates;
        try {
          ChiptuneAudio.playStructuralShift?.(0, 0.55);
        } catch {}
        if (tb.hintText) {
          showWhisper(tb.hintText, 4800, 'CRITICAL');
        }
        break;
      }
    }
  }

  return { activeGeo };
}

interface ShiftWallsFrame {
  activeGeo: LiveGeoState;
  cam: FpsCameraState;
  dirX: number;
  dirY: number;
  movedDist: number;
  now: number;
  rightX: number;
  rightY: number;
  sim: FpsSim;
  wrapDelta: (d: number, size: number) => number;
}

/** Far-off groans, and walls that move once nobody is looking. */
export function shiftWalls(game: FpsGame, frame: ShiftWallsFrame) {
  const { layout, stalkerRef } = game;
  const { activeGeo, cam, dirX, dirY, movedDist, now, rightX, rightY, sim, wrapDelta } = frame;

  if (layout.megastructure) {
    const mapW = activeGeo.grid[0].length;
    const mapH = activeGeo.grid.length;

    // Periodic distant structural hull groan even while standing still
    if (now >= sim.nextGroanTime) {
      sim.nextGroanTime = now + 18000 + Math.random() * 14000;
      try {
        ChiptuneAudio.playStructuralShift?.((Math.random() - 0.5) * 1.5, 0.45);
      } catch {}
    }

    // Fading unilateral right-ear directive carrier across Sectors 00-02 (silent by Sector 03)
    const carrierDepth = layout.megaDepth ?? 0;
    if (carrierDepth < 3 && now >= sim.nextCarrierTime) {
      sim.nextCarrierTime =
        now +
        (carrierDepth === 0 ? 15000 : carrierDepth === 1 ? 20000 : 28000) +
        Math.random() * 14000;
      try {
        ChiptuneAudio.playDirectiveCarrier?.(carrierDepth);
      } catch {}
    }

    const zones = activeGeo.shiftZones;
    if (zones.length >= 2 && movedDist > 0.002) {
      sim.shiftWalkAccum += movedDist;
      const depth = layout.megaDepth ?? 0;
      const shiftDistThreshold = depth === 0 ? 7.5 : depth === 1 ? 5.2 : 4.2;

      if (sim.shiftWalkAccum >= shiftDistThreshold && now - sim.lastShiftTime > 5500) {
        const isZoneHiddenBehindPlayer = (z: MegaShiftZone) => {
          const samples: Array<[number, number]> = [
            [z.x + 0.5, z.y + 0.5],
            [z.x + z.w - 0.5, z.y + 0.5],
            [z.x + 0.5, z.y + z.h - 0.5],
            [z.x + z.w - 0.5, z.y + z.h - 0.5],
            [z.x + z.w * 0.5, z.y + z.h * 0.5],
          ];
          for (const [sx, sy] of samples) {
            const dx = wrapDelta(sx - cam.x, mapW);
            const dy = wrapDelta(sy - cam.y, mapH);
            const d2 = dx * dx + dy * dy;
            if (d2 < 4.8 * 4.8) return false;
            const dot = (dx * dirX + dy * dirY) / Math.sqrt(d2);
            if (dot > -0.18) return false;
          }
          return true;
        };

        const isSurveyorInsideZone = (z: MegaShiftZone) => {
          const st = stalkerRef.current;
          if (!st.active || st.phase === 'DORMANT') return false;
          const sGx = ((Math.floor(st.x) % mapW) + mapW) % mapW;
          const sGy = ((Math.floor(st.y) % mapH) + mapH) % mapH;
          for (let dy = 0; dy < z.h; dy++) {
            for (let dx = 0; dx < z.w; dx++) {
              if (((z.x + dx) % mapW + mapW) % mapW === sGx && ((z.y + dy) % mapH + mapH) % mapH === sGy) {
                return true;
              }
            }
          }
          return false;
        };

        const hiddenActive: number[] = [];
        const hiddenInactive: number[] = [];
        for (let zi = 0; zi < zones.length; zi++) {
          if (!isZoneHiddenBehindPlayer(zones[zi])) continue;
          if (activeGeo.shiftStates[zi]) {
            if (
              activeGeo.layerId === '00-A' &&
              zones[zi].x === 18 &&
              zones[zi].y === 13 &&
              !isZoneHiddenBehindPlayer({ x: 11, y: 11, w: 5, h: 4, active: false, kind: 'WALL' })
            ) {
              continue;
            }
            hiddenActive.push(zi);
          }
          else if (zones[zi].kind === 'FLOOR_DROP' || !isSurveyorInsideZone(zones[zi])) {
            hiddenInactive.push(zi);
          }
        }

        if (hiddenActive.length > 0 && hiddenInactive.length > 0) {
          const offIdx = hiddenActive[Math.floor(Math.random() * hiddenActive.length)];
          const onIdx = hiddenInactive[Math.floor(Math.random() * hiddenInactive.length)];
          const zOff = zones[offIdx];
          const zOn = zones[onIdx];

          const applyShiftZone = (z: MegaShiftZone, enable: boolean) => {
            if (z.kind === 'FLOOR_DROP') {
              if (!activeGeo.floorH) return;
              for (let dy = 0; dy < z.h; dy++) {
                for (let dx = 0; dx < z.w; dx++) {
                  const gx = (((z.x + dx) % mapW) + mapW) % mapW;
                  const gy = (((z.y + dy) % mapH) + mapH) % mapH;
                  if (enable) {
                    const val = z.elevMatrix?.[dy]?.[dx] ?? z.shiftedElev ?? -0.42;
                    activeGeo.floorH[gy][gx] = val;
                  } else {
                    activeGeo.floorH[gy][gx] = z.baseElev ?? 0.0;
                  }
                }
              }
            } else {
              const tileVal = enable ? 1 : 0;
              for (let dy = 0; dy < z.h; dy++) {
                for (let dx = 0; dx < z.w; dx++) {
                  const gx = (((z.x + dx) % mapW) + mapW) % mapW;
                  const gy = (((z.y + dy) % mapH) + mapH) % mapH;
                  activeGeo.grid[gy][gx] = tileVal;
                }
              }
            }
          };

          applyShiftZone(zOff, false);
          applyShiftZone(zOn, true);
          activeGeo.shiftStates[offIdx] = false;
          activeGeo.shiftStates[onIdx] = true;

          sim.shiftStates = activeGeo.shiftStates;
          sim.shiftWalkAccum = 0;
          sim.lastShiftTime = now;

          const onDx = wrapDelta(zOn.x + zOn.w * 0.5 - cam.x, mapW);
          const onDy = wrapDelta(zOn.y + zOn.h * 0.5 - cam.y, mapH);
          const onDist = Math.max(0.1, Math.hypot(onDx, onDy));
          const stereoPan = Math.max(-0.85, Math.min(0.85, (onDx * rightX + onDy * rightY) / onDist));
          try {
            ChiptuneAudio.playStructuralShift?.(stereoPan, 0.85 + depth * 0.14);
          } catch {}
        }
      }
    }
  }
}

interface CrossPortalsFrame {
  activeGeo: LiveGeoState;
  cam: FpsCameraState;
  curSubDx: number;
  curSubDy: number;
  dirX: number;
  dirY: number;
  getOrLoadLayer: (targetLayerId: string) => LiveGeoState | null;
  isCircleBlockedOnGeo: (geo: LiveGeoState, cx: number, cy: number, eyeZVal: number) => boolean;
  now: number;
  rightX: number;
  rightY: number;
  sim: FpsSim;
  stepPrevX: number;
  stepPrevY: number;
  wrapCoord: (v: number, size: number) => number;
}

/** Steps through a portal if this stretch of the walk crossed one. */
export function crossPortals(game: FpsGame, frame: CrossPortalsFrame) {
  const {
    helixPassCountRef, layout, liveGeoRef, rendererStateRef, s01StraightRepeatRef, showWhisper,
    startSector02Lockdown, triggerSecurityEvent,
  } = game;
  const { cam, getOrLoadLayer, isCircleBlockedOnGeo, now, sim, stepPrevX, stepPrevY, wrapCoord } = frame;
  let { activeGeo, curSubDx, curSubDy, dirX, dirY, rightX, rightY } = frame;

  if ((layout.megastructure || activeGeo.portalSwaps.length > 0) && activeGeo.portalSwaps.length > 0) {
    if (sim.portalLatchBox) {
      const b = sim.portalLatchBox;
      if (cam.x < b.x0 || cam.x > b.x1 || cam.y < b.y0 || cam.y > b.y1) {
        sim.portalLatchBox = null;
      }
    }
    for (const p of activeGeo.portalSwaps) {
      if (p.visualPlane) {
        const hit = testSegmentPlaneCrossing(stepPrevX, stepPrevY, cam.x, cam.y, p.visualPlane, 0.12);
        if (!hit.crossed) continue;

        let effectiveTargetLayerId = p.targetLayerId;
        let effectiveOffsetZ = p.offsetZ ?? 0;
        if (p.id === 'penrose-spiral-wrap') {
          helixPassCountRef.current += 1;
          if (helixPassCountRef.current >= 3) {
            helixPassCountRef.current = 0;
            effectiveTargetLayerId = '04-DESC';
            effectiveOffsetZ = 0;
            try {
              ChiptuneAudio.playBulkheadClunk?.();
              ChiptuneAudio.playStructuralShift?.(0, 0.55);
            } catch {}
            showWhisper('HELIX INVERSION // SPIRAL REVERSED — KEEP DESCENDING', 3800, 'CRITICAL');
          }
        } else if (p.id === 'penrose-spiral-wrap-desc') {
          helixPassCountRef.current += 1;
          if (helixPassCountRef.current >= 2) {
            helixPassCountRef.current = 0;
            effectiveTargetLayerId = '04-OPEN';
            effectiveOffsetZ = 0;
            try {
              ChiptuneAudio.playBulkheadClunk?.();
              ChiptuneAudio.playStructuralShift?.(0, 0.65);
            } catch {}
            showWhisper('APEX CROWN UNSEALED // NORTH STAIRWELL ACTIVE', 4000, 'CRITICAL');
          }
        }

        const nextGeo =
          effectiveTargetLayerId === 'zealot-base' || !layout.megaLayers?.[effectiveTargetLayerId]
            ? activeGeo
            : getOrLoadLayer(effectiveTargetLayerId);
        if (!nextGeo) continue;

        const dst = resolveExitPlane(p.visualPlane, p.exitPlane, p.offsetX ?? 0, p.offsetY ?? 0);
        const tr = computePortalTransform(p.visualPlane, dst, effectiveOffsetZ);
        let nx = applyPortalX(tr, cam.x, cam.y);
        let ny = applyPortalY(tr, cam.x, cam.y);

        // Push slightly past destination threshold along dst.dir so float rounding never straddles exit plane
        if (dst.axis === 'X') {
          if ((dst.coord - nx) * dst.dir > -0.006) nx = dst.coord + 0.008 * dst.dir;
          if (dst.maxSpan - dst.minSpan >= 0.56) {
            ny = Math.max(dst.minSpan + 0.26, Math.min(dst.maxSpan - 0.26, ny));
          }
        } else {
          if ((dst.coord - ny) * dst.dir > -0.006) ny = dst.coord + 0.008 * dst.dir;
          if (dst.maxSpan - dst.minSpan >= 0.56) {
            nx = Math.max(dst.minSpan + 0.26, Math.min(dst.maxSpan - 0.26, nx));
          }
        }

        const nMw = nextGeo.grid[0].length;
        const nMh = nextGeo.grid.length;
        if (layout.wrapAround) {
          nx = wrapCoord(nx, nMw);
          ny = wrapCoord(ny, nMh);
        }
        const nextEyeZ = (cam.eyeZ ?? 0.5) + effectiveOffsetZ;
        if (isCircleBlockedOnGeo(nextGeo, nx, ny, nextEyeZ)) {
          const midSpan = (dst.minSpan + dst.maxSpan) * 0.5;
          const fbX = dst.axis === 'X' ? dst.coord + 0.28 * dst.dir : midSpan;
          const fbY = dst.axis === 'Y' ? dst.coord + 0.28 * dst.dir : midSpan;
          if (!isCircleBlockedOnGeo(nextGeo, fbX, fbY, nextEyeZ)) {
            nx = fbX;
            ny = fbY;
          } else {
            continue;
          }
        }

        const nGx = Math.max(0, Math.min(nMw - 1, Math.floor(nx)));
        const nGy = Math.max(0, Math.min(nMh - 1, Math.floor(ny)));
        const targetGroundH = nextGeo.floorH ? nextGeo.floorH[nGy]?.[nGx] ?? 0 : 0;
        if (targetGroundH <= -5.5) continue;

        const prevLayerId = activeGeo.layerId;
        if (layout.id === 'megastructure-01' && p.id.startsWith('loop-01-')) {
          if (
            effectiveTargetLayerId === prevLayerId &&
            prevLayerId !== '01-L3' &&
            prevLayerId !== '01-OPEN'
          ) {
            s01StraightRepeatRef.current += 1;
            if (s01StraightRepeatRef.current >= 2 && s01StraightRepeatRef.current % 2 === 0) {
              showWhisper('SPATIAL FOLD LOCKED ON CURRENT AXIS // ALTER HEADING', 3400, 'CRITICAL');
            }
          } else {
            s01StraightRepeatRef.current = 0;
          }
        }

        liveGeoRef.current = nextGeo;
        activeGeo = nextGeo;
        sim.shiftStates = nextGeo.shiftStates;
        cam.x = nx;
        cam.y = ny;
        cam.eyeZ = nextEyeZ;
        sim.velZ = 0;
        sim.lastSafeX = nx;
        sim.lastSafeY = ny;
        sim.lastSafeZ = targetGroundH + 0.5;
        if (tr.rotSteps !== 0) {
          const dAngle = tr.rotSteps * (Math.PI * 0.5);
          cam.angle += dAngle;
          if (rendererStateRef.current) {
            rendererStateRef.current.prevAngle += dAngle;
          }
          const rvx = rotateVecX(sim.velX, sim.velY, tr.rotSteps);
          const rvy = rotateVecY(sim.velX, sim.velY, tr.rotSteps);
          sim.velX = rvx;
          sim.velY = rvy;
          const rdx = rotateVecX(curSubDx, curSubDy, tr.rotSteps);
          const rdy = rotateVecY(curSubDx, curSubDy, tr.rotSteps);
          curSubDx = rdx;
          curSubDy = rdy;
          dirX = Math.cos(cam.angle);
          dirY = Math.sin(cam.angle);
          rightX = -dirY;
          rightY = dirX;
        }
        if (!p.silent) {
          try {
            ChiptuneAudio.playStructuralShift?.(0, 0.35);
          } catch {}
        }
        if (p.telemetryElevOverride) {
          sim.elevOverrideText = p.telemetryElevOverride;
          sim.elevOverrideUntil = now + 7000;
        }
        if (p.telemetryText) {
          showWhisper(p.telemetryText, 4800, 'CRITICAL');
        }
        break;
      } else {
        // Non-visual blind-corner box portals (Sector 02 scale corridors) — works any walk/look angle
        if (sim.portalLatchBox) continue;
        if (cam.x < p.x0 || cam.x > p.x1 || cam.y < p.y0 || cam.y > p.y1) continue;

        const nextGeo =
          p.targetLayerId === 'zealot-base' || !layout.megaLayers?.[p.targetLayerId]
            ? activeGeo
            : getOrLoadLayer(p.targetLayerId);
        if (!nextGeo) continue;
        const nMw = nextGeo.grid[0].length;
        const nMh = nextGeo.grid.length;
        const nx = layout.wrapAround
          ? wrapCoord(cam.x + (p.offsetX ?? 0), nMw)
          : cam.x + (p.offsetX ?? 0);
        const ny = layout.wrapAround
          ? wrapCoord(cam.y + (p.offsetY ?? 0), nMh)
          : cam.y + (p.offsetY ?? 0);
        const nGx = Math.max(0, Math.min(nMw - 1, Math.floor(nx)));
        const nGy = Math.max(0, Math.min(nMh - 1, Math.floor(ny)));
        const targetGroundH = nextGeo.floorH ? nextGeo.floorH[nGy]?.[nGx] ?? 0 : 0;
        if (targetGroundH <= -5.5) continue;
        const nextEyeZ = (cam.eyeZ ?? 0.5) + (p.offsetZ ?? 0);
        if (isCircleBlockedOnGeo(nextGeo, nx, ny, nextEyeZ)) continue;

        liveGeoRef.current = nextGeo;
        activeGeo = nextGeo;
        sim.shiftStates = nextGeo.shiftStates;
        cam.x = nx;
        cam.y = ny;
        cam.eyeZ = nextEyeZ;
        sim.velZ = 0;
        sim.lastSafeX = nx;
        sim.lastSafeY = ny;
        sim.lastSafeZ = targetGroundH + 0.5;
        const hasCoordShift = (p.offsetX ?? 0) !== 0 || (p.offsetY ?? 0) !== 0;
        sim.portalLatchBox = hasCoordShift
          ? { x0: nx - 0.35, y0: ny - 0.35, x1: nx + 0.35, y1: ny + 0.35 }
          : { x0: p.x0 - 0.06, y0: p.y0 - 0.06, x1: p.x1 + 0.06, y1: p.y1 + 0.06 };
        if (!p.silent) {
          try {
            ChiptuneAudio.playStructuralShift?.(0, 0.35);
          } catch {}
        }
        if (p.telemetryElevOverride) {
          sim.elevOverrideText = p.telemetryElevOverride;
          sim.elevOverrideUntil = now + 7000;
        }
        if (p.telemetryText) {
          showWhisper(p.telemetryText, 4800, 'CRITICAL');
        }
        if (p.id === 's02-leave-office') {
          triggerSecurityEvent(
            'RED',
            'SECURITY THREAT ENGAGED',
            'UNAUTHORIZED VISOR CARRIER DETECTED // DEPLOYING COUNTERMEASURES',
            15,
            0.95
          );
        } else if (p.id === 's02-lockdown-seal') {
          startSector02Lockdown();
        } else if (p.id === 's02-hall-warp-elevator') {
          showWhisper('DECK RECONFIGURED // DESCENT ELEVATOR 02-B ONLINE', 3400, 'CRITICAL');
        }
        break;
      }
    }
  }

  return { activeGeo, curSubDx, curSubDy, dirX, dirY, rightX, rightY };
}
