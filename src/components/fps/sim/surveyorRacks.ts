import { ChiptuneAudio } from '../../../audio/ChiptuneAudio';
import { isSolidDungeonTile } from '../../../data/dungeonLayouts';
import type { FpsCameraState, FpsStalkerState } from '../../../utils/fpsRenderer';
import type { FpsGame, StalkerAux } from '../fpsGame';
import type { LiveGeoState } from '../fpsGeo';

interface HuntRacksFrame {
  activeGeo: LiveGeoState;
  aux: StalkerAux;
  cam: FpsCameraState;
  dt: number;
  hasSightLos: (x0: number, y0: number, x1: number, y1: number) => boolean;
  isCircleBlockedOnGeo: (geo: LiveGeoState, cx: number, cy: number, eyeZVal: number) => boolean;
  isWalkableCell: (wx: number, wy: number) => boolean;
  mapH: number;
  mapW: number;
  now: number;
  st: FpsStalkerState;
}

/** The surveyor of Sector 06 patrols the racks, looks into noises and hunts on sight. It never teleports. */
export function huntRacks(game: FpsGame, frame: HuntRacksFrame) {
  const { megaCombatRef, s06AmberRef, s06SurveyorRef, screenShakeRef, showWhisper } = game;
  const {
    activeGeo, aux, cam, dt, hasSightLos, isCircleBlockedOnGeo, isWalkableCell, mapH, mapW, now, st,
  } = frame;

  const sv = s06SurveyorRef.current;
  const isAmberHunt = s06AmberRef.current;

  if (sv.contactCd > 0) sv.contactCd = Math.max(0, sv.contactCd - dt);
  if (sv.recoilPause > 0) sv.recoilPause = Math.max(0, sv.recoilPause - dt);
  if (sv.searchPause > 0) sv.searchPause = Math.max(0, sv.searchPause - dt);

  const camMoveSpeed = Math.hypot(cam.x - sv.prevCamX, cam.y - sv.prevCamY) / Math.max(dt, 0.001);
  sv.prevCamX = cam.x;
  sv.prevCamY = cam.y;

  if (st.phase === 'DORMANT') {
    st.phase = isAmberHunt ? 'CHASE' : 'STALK';
    st.alertMode = isAmberHunt ? 'CHASE' : 'IDLE';
  }

  if (megaCombatRef.current.stalkerStunTimer > 0) {
    st.phase = 'FROZEN';
    st.alertMode = 'LENS';
    sv.losConfirm = 0;
  } else {
    const toStX = st.x - cam.x;
    const toStY = st.y - cam.y;
    const dist = Math.max(0.001, Math.hypot(toStX, toStY));
    const sightRange = isAmberHunt ? 13.0 : 9.5;
    const canSeePlayer = dist <= sightRange && hasSightLos(st.x, st.y, cam.x, cam.y);

    // Gentle linger pressure prevents indefinite camping without rubber-banding
    const qx = Math.floor(cam.x / 8);
    const qy = Math.floor(cam.y / 8);
    const sameQuad = qx === sv.lastQuadX && qy === sv.lastQuadY;
    sv.lastQuadX = qx;
    sv.lastQuadY = qy;
    sv.lingerTimer += dt * (sameQuad ? 1.5 : 0.85);

    // Sprinting close by draws investigation
    if (camMoveSpeed > 3.6 && dist < 6.5 && sv.mode !== 'HUNT') {
      sv.noiseX = cam.x;
      sv.noiseY = cam.y;
      sv.noisePriority = Math.max(sv.noisePriority, 1);
    }

    // Consume pending noise stimulus (gunshot / terminal ping / nearby sprint)
    if (sv.noiseX !== null && sv.noiseY !== null && !isAmberHunt) {
      const nDist = Math.hypot(sv.noiseX - st.x, sv.noiseY - st.y);
      const hearRange = sv.noisePriority >= 2 ? 20.0 : 14.5;
      if (sv.mode !== 'HUNT' && nDist <= hearRange) {
        sv.mode = 'INVESTIGATE';
        sv.goalX = sv.noiseX;
        sv.goalY = sv.noiseY;
        sv.searchPause = 0;
        sv.nextBfsAt = 0;
      }
      sv.noiseX = null;
      sv.noiseY = null;
      sv.noisePriority = 0;
    }

    if (isAmberHunt) {
      sv.mode = 'HUNT';
      sv.goalX = cam.x;
      sv.goalY = cam.y;
      sv.losLost = 0;
      st.phase = 'CHASE';
      st.alertMode = sv.recoilPause > 0 ? 'LENS' : 'CHASE';
      st.agitation = 1.0;
    } else if (sv.mode === 'HUNT') {
      st.phase = 'CHASE';
      st.alertMode = sv.recoilPause > 0 ? 'LENS' : 'CHASE';
      if (canSeePlayer) {
        sv.goalX = cam.x;
        sv.goalY = cam.y;
        sv.losLost = 0;
        st.agitation = Math.min(1, st.agitation + dt * 0.45);
      } else {
        sv.losLost += dt;
        if (sv.losLost >= 3.0) {
          sv.mode = 'INVESTIGATE';
          sv.losConfirm = 0;
          sv.losLost = 0;
          sv.searchPause = 0;
          st.phase = 'STALK';
          st.alertMode = 'LENS';
        }
      }
    } else {
      st.phase = 'STALK';
      if (canSeePlayer) {
        sv.losConfirm += dt * (dist < 4.5 ? 1.8 : 1.0);
        sv.goalX = cam.x;
        sv.goalY = cam.y;
        st.alertMode = 'LENS';
        st.agitation = Math.min(0.85, st.agitation + dt * 0.55);
        if (sv.losConfirm >= 0.55) {
          sv.mode = 'HUNT';
          sv.losLost = 0;
          sv.searchPause = 0;
          st.phase = 'CHASE';
          st.alertMode = 'CHASE';
          if (aux.stareSfxCooldown <= 0) {
            aux.stareSfxCooldown = 3.5;
            try { ChiptuneAudio.playStalkerStare?.(0.82); } catch {}
          }
        }
      } else {
        sv.losConfirm = Math.max(0, sv.losConfirm - dt * 1.1);
        st.alertMode = sv.mode === 'INVESTIGATE' || sv.losConfirm > 0.08 ? 'LENS' : 'IDLE';
        st.agitation = Math.max(0.18, st.agitation - dt * 0.2);

        const patrolWps: Array<[number, number]> = [
          [8.5, 22.5],
          [8.5, 7.5],
          [15.5, 13.5],
          [21.5, 7.5],
          [21.5, 21.5],
          [14.5, 26.5],
          [2.5, 4.5],
          [24.5, 29.5],
        ];

        const distToGoal = Math.hypot(sv.goalX - st.x, sv.goalY - st.y);
        if (sv.mode === 'INVESTIGATE' && distToGoal < 0.75) {
          if (sv.searchPause <= 0) {
            sv.searchPause = 1.35;
          } else if (sv.searchPause <= dt * 1.5) {
            sv.mode = 'PATROL';
            sv.nextBfsAt = 0;
          }
        } else if (sv.mode === 'PATROL' && (distToGoal < 0.85 || sv.lingerTimer >= 22)) {
          let nextIdx = (sv.wpIndex + 1) % patrolWps.length;
          if (sv.lingerTimer >= 15) {
            let bestIdx = nextIdx;
            let bestScore = Infinity;
            for (let wi = 0; wi < patrolWps.length; wi++) {
              if (wi === sv.wpIndex) continue;
              const [wx, wy] = patrolWps[wi];
              const dPlayer = Math.hypot(wx - cam.x, wy - cam.y);
              if (dPlayer < 5.0) continue;
              const score = Math.abs(dPlayer - 8.5);
              if (score < bestScore) {
                bestScore = score;
                bestIdx = wi;
              }
            }
            nextIdx = bestIdx;
            sv.lingerTimer = 0;
          }
          sv.wpIndex = nextIdx;
          sv.goalX = patrolWps[nextIdx][0];
          sv.goalY = patrolWps[nextIdx][1];
          sv.nextBfsAt = 0;
        }
      }
    }

    const portalLinks: Record<number, number> = {
      [4 * mapW + 2]: 26 * mapW + 29,
      [26 * mapW + 29]: 4 * mapW + 2,
      [29 * mapW + 24]: 15 * mapW + 4,
      [15 * mapW + 4]: 29 * mapW + 24,
    };

    if (
      sv.recoilPause <= 0 &&
      sv.searchPause <= 0 &&
      (now >= sv.nextBfsAt || Math.hypot(sv.stepX - st.x, sv.stepY - st.y) < 0.24)
    ) {
      sv.nextBfsAt = now + (sv.mode === 'HUNT' ? 180 : 340);
      const sxCell = Math.max(1, Math.min(mapW - 2, Math.floor(st.x)));
      const syCell = Math.max(1, Math.min(mapH - 2, Math.floor(st.y)));
      const txCell = Math.max(1, Math.min(mapW - 2, Math.floor(sv.goalX)));
      const tyCell = Math.max(1, Math.min(mapH - 2, Math.floor(sv.goalY)));

      const total = mapW * mapH;
      const parent = new Int16Array(total).fill(-1);
      const startIdx = syCell * mapW + sxCell;
      const goalIdx = tyCell * mapW + txCell;
      parent[startIdx] = startIdx;
      const queue: number[] = [startIdx];
      let qHead = 0;

      while (qHead < queue.length) {
        const cur = queue[qHead++];
        if (cur === goalIdx) break;
        const cx = cur % mapW;
        const cy = (cur / mapW) | 0;
        const dirs = [
          [cx + 1, cy],
          [cx - 1, cy],
          [cx, cy + 1],
          [cx, cy - 1],
        ];
        for (let di = 0; di < 4; di++) {
          const ncx = dirs[di][0];
          const ncy = dirs[di][1];
          if (ncx < 1 || ncy < 1 || ncx >= mapW - 1 || ncy >= mapH - 1) continue;
          if (isSolidDungeonTile(activeGeo.grid[ncy][ncx])) continue;
          const nIdx = ncy * mapW + ncx;
          if (parent[nIdx] !== -1) continue;
          parent[nIdx] = cur;
          queue.push(nIdx);
        }
        const pDest = portalLinks[cur];
        if (pDest !== undefined && parent[pDest] === -1) {
          parent[pDest] = cur;
          queue.push(pDest);
        }
      }

      if (parent[goalIdx] !== -1 && goalIdx !== startIdx) {
        let stepIdx = goalIdx;
        while (parent[stepIdx] !== startIdx && parent[stepIdx] !== -1) {
          stepIdx = parent[stepIdx];
        }
        if (portalLinks[startIdx] === stepIdx) {
          st.x = (stepIdx % mapW) + 0.5;
          st.y = ((stepIdx / mapW) | 0) + 0.5;
          sv.stepX = st.x;
          sv.stepY = st.y;
          sv.nextBfsAt = 0;
        } else {
          sv.stepX = (stepIdx % mapW) + 0.5;
          sv.stepY = ((stepIdx / mapW) | 0) + 0.5;
        }
      } else {
        sv.stepX = sv.goalX;
        sv.stepY = sv.goalY;
      }
    }

    const moveX = sv.stepX - st.x;
    const moveY = sv.stepY - st.y;
    const mLen = Math.hypot(moveX, moveY);
    const moveSpeed =
      sv.recoilPause > 0 || sv.searchPause > 0
        ? 0
        : isAmberHunt
          ? 3.38
          : sv.mode === 'HUNT'
            ? 3.10
            : sv.mode === 'INVESTIGATE'
              ? 2.35
              : 1.85;

    if (mLen > 0.02) {
      const hx = moveX / mLen;
      const hy = moveY / mLen;
      st.dirX = (st.dirX ?? hx) * 0.8 + hx * 0.2;
      st.dirY = (st.dirY ?? hy) * 0.8 + hy * 0.2;
      const hNorm = Math.hypot(st.dirX, st.dirY) || 1;
      st.dirX /= hNorm;
      st.dirY /= hNorm;
    } else if (sv.searchPause > 0) {
      const sweepAng = now * 0.0021;
      st.dirX = Math.cos(sweepAng);
      st.dirY = Math.sin(sweepAng);
    }

    if (moveSpeed > 0 && mLen > 0.01) {
      const prevStride = st.stridePhase ?? 0;
      const nextStride = prevStride + dt * (sv.mode === 'HUNT' ? 7.6 : 4.8);
      st.stridePhase = nextStride;
      const stepDist = Math.min(mLen, moveSpeed * dt);
      const vx = (moveX / mLen) * stepDist;
      const vy = (moveY / mLen) * stepDist;
      if (isWalkableCell(st.x + vx, st.y)) st.x += vx;
      if (isWalkableCell(st.x, st.y + vy)) st.y += vy;

      if (dist < 15.5 && Math.floor(prevStride / Math.PI) !== Math.floor(nextStride / Math.PI)) {
        const rightX = -Math.sin(cam.angle);
        const rightY = Math.cos(cam.angle);
        const pan = Math.max(-0.92, Math.min(0.92, (toStX * rightX + toStY * rightY) / dist));
        const prox = Math.max(0.14, 1 - dist / 15.5);
        try { ChiptuneAudio.playStalkerStep?.(pan, prox); } catch {}
      }
    }

    if (dist < 9.5 && aux.humCooldown <= 0) {
      aux.humCooldown = sv.mode === 'HUNT' ? 2.4 : 4.6;
      try { ChiptuneAudio.playStalkerStare?.(sv.mode === 'HUNT' ? 0.48 : 0.22); } catch {}
    }

    // Physical shove & damage on contact (NO blackout, NO map-warp)
    if (dist < 0.86 && sv.contactCd <= 0) {
      sv.contactCd = 2.6;
      sv.recoilPause = 1.35;
      const cm = megaCombatRef.current;
      const dmg = 28;
      const abs = Math.min(cm.shield, dmg);
      cm.shield = Math.max(0, cm.shield - abs);
      const ov = dmg - abs;
      if (ov > 0) cm.hp = Math.max(0, cm.hp - ov);
      cm.hpRegenDelay = 4.2;
      cm.hurtFlash = 0.88;
      cm.hurtDirAngle = Math.atan2(st.y - cam.y, st.x - cam.x);
      cm.hurtDirTimer = 0.9;
      screenShakeRef.current = { timer: 0.45, duration: 0.45, intensity: 14 };

      const pushX = (cam.x - st.x) / dist;
      const pushY = (cam.y - st.y) / dist;
      for (let step = 0; step < 5; step++) {
        const candX = cam.x + pushX * 0.11;
        const candY = cam.y + pushY * 0.11;
        const pushEyeZ = cam.eyeZ ?? 0.5;
        if (!isCircleBlockedOnGeo(activeGeo, candX, cam.y, pushEyeZ)) cam.x = candX;
        if (!isCircleBlockedOnGeo(activeGeo, cam.x, candY, pushEyeZ)) cam.y = candY;
      }

      try {
        ChiptuneAudio.playBulkheadClunk?.();
        ChiptuneAudio.playStalkerStare?.(0.95);
      } catch {}
      showWhisper('SURVEYOR IMPACT // BREAK CONTACT', 2000, 'CRITICAL');
    }
  }
}
