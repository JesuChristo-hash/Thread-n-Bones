import { ChiptuneAudio } from '../../../audio/ChiptuneAudio';
import { isSolidDungeonTile } from '../../../data/dungeonLayouts';
import type { FpsCameraState, FpsStalkerState } from '../../../utils/fpsRenderer';
import type { FpsGame, FpsSim, StalkerAux } from '../fpsGame';
import type { LiveGeoState } from '../fpsGeo';

interface HuntVaultFrame {
  activeGeo: LiveGeoState;
  aux: StalkerAux;
  cam: FpsCameraState;
  dt: number;
  isWalkableCell: (wx: number, wy: number) => boolean;
  mapH: number;
  mapW: number;
  now: number;
  sim: FpsSim;
  st: FpsStalkerState;
}

/** The surveyor of Sector 08: a body in the vault that walks to the pilgrim. */
export function huntVault(game: FpsGame, frame: HuntVaultFrame) {
  const { megaCombatRef, s08VaultRef } = game;
  const { activeGeo, aux, cam, dt, isWalkableCell, mapH, mapW, now, sim, st } = frame;

  const v8 = s08VaultRef.current;
  if (v8.surveyorContactCd > 0) v8.surveyorContactCd = Math.max(0, v8.surveyorContactCd - dt);
  if (v8.surveyorRecoilPause > 0) v8.surveyorRecoilPause = Math.max(0, v8.surveyorRecoilPause - dt);

  if (megaCombatRef.current.stalkerStunTimer > 0) {
    st.phase = 'FROZEN';
    st.alertMode = 'LENS';
  } else {
    st.phase = 'CHASE';
    st.alertMode = 'CHASE';
    st.agitation = 1.0;

    const toStX = st.x - cam.x;
    const toStY = st.y - cam.y;
    const dist = Math.max(0.001, Math.hypot(toStX, toStY));

    if (
      v8.surveyorRecoilPause <= 0 &&
      (now >= v8.surveyorNextBfsAt || Math.hypot(v8.surveyorStepX - st.x, v8.surveyorStepY - st.y) < 0.25)
    ) {
      v8.surveyorNextBfsAt = now + 200;
      const sxCell = Math.max(1, Math.min(mapW - 2, Math.floor(st.x)));
      const syCell = Math.max(1, Math.min(mapH - 2, Math.floor(st.y)));
      const txCell = Math.max(1, Math.min(mapW - 2, Math.floor(cam.x)));
      const tyCell = Math.max(1, Math.min(mapH - 2, Math.floor(cam.y)));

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
        const curElev = activeGeo.floorH?.[cy]?.[cx] ?? 0;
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
          const nIdx = ncy * mapW + ncx;
          if (parent[nIdx] !== -1) continue;
          if (isSolidDungeonTile(activeGeo.grid[ncy][ncx])) continue;
          const nElev = activeGeo.floorH?.[ncy]?.[ncx] ?? 0;
          if (nElev > 0.55 || Math.abs(nElev - curElev) > 0.55) continue;
          parent[nIdx] = cur;
          queue.push(nIdx);
        }
      }

      if (parent[goalIdx] !== -1 && goalIdx !== startIdx) {
        let trace = goalIdx;
        while (parent[trace] !== startIdx && parent[trace] !== -1) {
          trace = parent[trace];
        }
        v8.surveyorStepX = (trace % mapW) + 0.5;
        v8.surveyorStepY = ((trace / mapW) | 0) + 0.5;
      } else {
        v8.surveyorStepX = cam.x;
        v8.surveyorStepY = cam.y;
      }
    }

    const moveX = v8.surveyorStepX - st.x;
    const moveY = v8.surveyorStepY - st.y;
    const mLen = Math.hypot(moveX, moveY);
    const moveSpeed = v8.surveyorRecoilPause > 0 ? 0 : 2.95;

    if (mLen > 0.02) {
      const hx = moveX / mLen;
      const hy = moveY / mLen;
      st.dirX = (st.dirX ?? hx) * 0.8 + hx * 0.2;
      st.dirY = (st.dirY ?? hy) * 0.8 + hy * 0.2;
      const hNorm = Math.hypot(st.dirX, st.dirY) || 1;
      st.dirX /= hNorm;
      st.dirY /= hNorm;
    }

    if (moveSpeed > 0 && mLen > 0.01) {
      const prevStride = st.stridePhase ?? 0;
      const nextStride = prevStride + dt * 6.8;
      st.stridePhase = nextStride;
      const stepDist = Math.min(mLen, moveSpeed * dt);
      const vx = (moveX / mLen) * stepDist;
      const vy = (moveY / mLen) * stepDist;
      const nx = st.x + vx;
      const ny = st.y + vy;
      if (isWalkableCell(nx, st.y) && (activeGeo.floorH?.[Math.floor(st.y)]?.[Math.floor(nx)] ?? 0) <= 0.55) {
        st.x = nx;
      }
      if (isWalkableCell(st.x, ny) && (activeGeo.floorH?.[Math.floor(ny)]?.[Math.floor(st.x)] ?? 0) <= 0.55) {
        st.y = ny;
      }
      if (dist < 17.5 && Math.floor(prevStride / Math.PI) !== Math.floor(nextStride / Math.PI)) {
        const rightX = -Math.sin(cam.angle);
        const rightY = Math.cos(cam.angle);
        const pan = Math.max(-0.92, Math.min(0.92, (toStX * rightX + toStY * rightY) / dist));
        const prox = Math.max(0.14, 1 - dist / 17.5);
        try { ChiptuneAudio.playStalkerStep?.(pan, prox); } catch {}
      }
    }

    if (dist < 10.5 && aux.humCooldown <= 0) {
      aux.humCooldown = 2.8;
      try { ChiptuneAudio.playStalkerStare?.(0.45); } catch {}
    }

    if (dist < 0.9 && v8.surveyorContactCd <= 0) {
      v8.surveyorContactCd = 2.4;
      v8.surveyorRecoilPause = 1.25;
      const cm = megaCombatRef.current;
      const dmg = 26;
      const abs = Math.min(cm.shield, dmg);
      cm.shield = Math.max(0, cm.shield - abs);
      const ov = dmg - abs;
      if (ov > 0) cm.hp = Math.max(0, cm.hp - ov);
      cm.hurtFlash = 0.85;
      cm.hpRegenDelay = 3.6;
      cm.hpRegenerating = false;
      cm.hurtDirAngle = Math.atan2(st.y - cam.y, st.x - cam.x);
      cm.hurtDirTimer = 1.1;
      const pushAng = Math.atan2(cam.y - st.y, cam.x - st.x);
      sim.velX += Math.cos(pushAng) * 5.2;
      sim.velY += Math.sin(pushAng) * 5.2;
      try { ChiptuneAudio.playStalkerStare?.(1.0); } catch {}
    }
  }
}
