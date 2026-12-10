import { ChiptuneAudio } from '../audio/ChiptuneAudio';
import type { DungeonLayout, MegaPortalSwap } from '../data/dungeonLayouts';
import type {
  FpsCameraState,
  FpsMegaEnemy,
  FpsMegaProjectile,
  FpsStalkerState,
} from './fpsRenderer';
import { stepNachtEnemyAi, type NachtSessionState } from './nachtMode';

export interface MegaEnemyAiState {
  attackCd: number;
  telegraphTimer: number;
  telegraphMax: number;
  strafeDir: number;
  strafeSwapTimer: number;
  lastSeenX: number;
  lastSeenY: number;
  memoryTimer: number;
  stuckTimer: number;
  volleyCount: number;
  aggroed: boolean;
}

export interface MegaCombatMutable {
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  hpRegenDelay: number;
  hpRegenerating: boolean;
  hurtFlash: number;
  hitmarker: number;
  hitmarkerKill: boolean;
  hurtDirAngle: number | null;
  hurtDirTimer: number;
  stalkerStunTimer: number;
  enemyTimers: Record<string, number>;
}

function wrapRel(d: number, size: number, wrap?: boolean): number {
  if (!wrap) return d;
  if (d > size * 0.5) return d - size;
  if (d < -size * 0.5) return d + size;
  return d;
}

export interface MegaCombatGeoLike {
  grid: number[][];
  floorH?: number[][];
  wallH?: number[][];
}

export type MegaWhisperFn = (
  text: string,
  durationMs?: number,
  tone?: 'DEFAULT' | 'CRITICAL'
) => void;

export type MegaLosFn = (
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  grid: number[][]
) => boolean;

export function buildMegaSectorEnemies(ly: DungeonLayout): FpsMegaEnemy[] {
  const depth = ly.megaDepth ?? 0;
  const list: FpsMegaEnemy[] = [];
  if (ly.id === 'mega-combat-test-range') {
    list.push(
      { id: 'rng-spec-cover', kind: 'SPECIMEN', x: 9.5, y: 15.5, hp: 4, maxHp: 4, state: 'IDLE', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 0.1 },
      { id: 'rng-spec-void', kind: 'SPECIMEN', x: 27.5, y: 15.5, hp: 4, maxHp: 4, state: 'IDLE', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 1.2 },
      { id: 'rng-cons-void', kind: 'CONSTRUCT', x: 22.5, y: 13.5, hp: 5, maxHp: 5, state: 'IDLE', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.32, deathDropZ: 0, animPhase: 0.7 },
      { id: 'rng-cons-lane', kind: 'CONSTRUCT', x: 16.5, y: 7.5, hp: 5, maxHp: 5, state: 'IDLE', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.32, deathDropZ: 0, animPhase: 2.0 }
    );
  } else if (depth === 2) {
    list.push(
      { id: 's02-spec-1', kind: 'SPECIMEN', x: 9.5, y: 12.5, hp: 4, maxHp: 4, state: 'IDLE', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 0 },
      { id: 's02-cons-1', kind: 'CONSTRUCT', x: 22.5, y: 18.5, hp: 5, maxHp: 5, state: 'IDLE', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.32, deathDropZ: 0, animPhase: 1.4 }
    );
  } else if (depth === 3) {
    list.push(
      { id: 's03-spec-1', kind: 'SPECIMEN', x: 10.5, y: 10.5, hp: 4, maxHp: 4, state: 'IDLE', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 0.2 },
      { id: 's03-spec-2', kind: 'SPECIMEN', x: 21.5, y: 21.5, hp: 4, maxHp: 4, state: 'IDLE', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 1.7 },
      { id: 's03-cons-1', kind: 'CONSTRUCT', x: 21.5, y: 10.5, hp: 5, maxHp: 5, state: 'IDLE', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.32, deathDropZ: 0, animPhase: 0.9 },
      { id: 's03-cons-2', kind: 'CONSTRUCT', x: 10.5, y: 21.5, hp: 5, maxHp: 5, state: 'IDLE', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.32, deathDropZ: 0, animPhase: 2.3 }
    );
  }
  return list;
}

export function createMegaEnemyAiMap(list: FpsMegaEnemy[]): Record<string, MegaEnemyAiState> {
  const aiMap: Record<string, MegaEnemyAiState> = {};
  list.forEach((en, idx) => {
    aiMap[en.id] = {
      attackCd: 0.35 + idx * 0.22,
      telegraphTimer: 0,
      telegraphMax: 0.6,
      strafeDir: idx % 2 === 0 ? 1 : -1,
      strafeSwapTimer: 1.4 + idx * 0.35,
      lastSeenX: en.x,
      lastSeenY: en.y,
      memoryTimer: 0,
      stuckTimer: 0,
      volleyCount: 0,
      aggroed: false,
    };
  });
  return aiMap;
}

function applyPlayerDamage(
  c: MegaCombatMutable,
  dmg: number,
  srcX: number,
  srcY: number,
  camX: number,
  camY: number,
  overflowFlash: number,
  shieldFlash: number
): void {
  const prevShield = c.shield;
  const prevHp = c.hp;
  const absorb = Math.min(c.shield, dmg);
  c.shield = Math.max(0, c.shield - absorb);
  const overflow = dmg - absorb;
  if (overflow > 0) c.hp = Math.max(0, c.hp - overflow);
  c.hpRegenDelay = 4.2;
  c.hpRegenerating = false;
  c.hurtFlash = overflow > 0 ? overflowFlash : shieldFlash;
  c.hurtDirAngle = Math.atan2(srcY - camY, srcX - camX);
  c.hurtDirTimer = 1.0;
  try {
    ChiptuneAudio.playPlayerHurt?.();
    if ((prevShield > 0 && c.shield <= 0) || (c.hp > 0 && c.hp <= 35 && prevHp > 35)) {
      ChiptuneAudio.playShieldLow?.();
    }
  } catch {}
}

function makeNavHelpers(geo: MegaCombatGeoLike, enemies: FpsMegaEnemy[]) {
  const curGrid = geo.grid;
  const curFloorH = geo.floorH;
  const mw = curGrid[0]?.length || 32;
  const mh = curGrid.length || 32;

  const isSpecimenStepSafe = (nx: number, ny: number, selfId: string, curX: number, curY: number): boolean => {
    const m = 0.28;
    const pts = [
      [nx, ny],
      [nx - m, ny - m],
      [nx + m, ny - m],
      [nx - m, ny + m],
      [nx + m, ny + m],
    ];
    for (const [px, py] of pts) {
      const gx = Math.floor(px);
      const gy = Math.floor(py);
      if (gx <= 0 || gy <= 0 || gx >= mw - 1 || gy >= mh - 1) return false;
      if (curGrid[gy]?.[gx] !== 0) return false;
      if (curFloorH && (curFloorH[gy]?.[gx] ?? 0) <= -5.0) return false;
    }
    for (const other of enemies) {
      if (other.id === selfId || other.state === 'DEAD') continue;
      const nd = Math.hypot(nx - other.x, ny - other.y);
      if (nd < 0.80 && nd < Math.hypot(curX - other.x, curY - other.y)) return false;
    }
    return true;
  };

  const isConstructStepSafe = (nx: number, ny: number, selfId: string, curX: number, curY: number): boolean => {
    const m = 0.28;
    const pts = [
      [nx, ny],
      [nx - m, ny - m],
      [nx + m, ny - m],
      [nx - m, ny + m],
      [nx + m, ny + m],
    ];
    for (const [px, py] of pts) {
      const gx = Math.floor(px);
      const gy = Math.floor(py);
      if (gx <= 0 || gy <= 0 || gx >= mw - 1 || gy >= mh - 1) return false;
      if (curGrid[gy]?.[gx] !== 0) return false;
    }
    for (const other of enemies) {
      if (other.id === selfId || other.state === 'DEAD') continue;
      const nd = Math.hypot(nx - other.x, ny - other.y);
      if (nd < 0.90 && nd < Math.hypot(curX - other.x, curY - other.y)) return false;
    }
    return true;
  };

  const isDirectSegmentClearForSpecimen = (x0: number, y0: number, x1: number, y1: number): boolean => {
    const dxS = x1 - x0;
    const dyS = y1 - y0;
    const distS = Math.hypot(dxS, dyS);
    if (distS < 0.25) return true;
    const ux = dxS / distS;
    const uy = dyS / distS;
    const px = -uy * 0.26;
    const py = ux * 0.26;
    const steps = Math.ceil(distS * 4);
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const cx = x0 + dxS * t;
      const cy = y0 + dyS * t;
      for (const sign of [0, -1, 1]) {
        const sx = Math.floor(cx + px * sign);
        const sy = Math.floor(cy + py * sign);
        if (sx <= 0 || sy <= 0 || sx >= mw - 1 || sy >= mh - 1) return false;
        if (curGrid[sy]?.[sx] !== 0) return false;
        if (curFloorH && (curFloorH[sy]?.[sx] ?? 0) <= -5.0) return false;
      }
    }
    return true;
  };

  const findSpecimenNextWaypoint = (sx: number, sy: number, tx: number, ty: number): { x: number; y: number } => {
    const startGx = Math.max(1, Math.min(mw - 2, Math.floor(sx)));
    const startGy = Math.max(1, Math.min(mh - 2, Math.floor(sy)));
    const goalGx = Math.max(1, Math.min(mw - 2, Math.floor(tx)));
    const goalGy = Math.max(1, Math.min(mh - 2, Math.floor(ty)));
    if (startGx === goalGx && startGy === goalGy) return { x: tx, y: ty };

    const cellSafe = (gx: number, gy: number) =>
      gx > 0 &&
      gy > 0 &&
      gx < mw - 1 &&
      gy < mh - 1 &&
      curGrid[gy]?.[gx] === 0 &&
      (!curFloorH || (curFloorH[gy]?.[gx] ?? 0) > -5.0);

    const total = mw * mh;
    const parent = new Int32Array(total).fill(-1);
    const startIdx = startGy * mw + startGx;
    const goalIdx = goalGy * mw + goalGx;
    parent[startIdx] = startIdx;
    const q: number[] = [startIdx];
    let head = 0;
    let bestIdx = startIdx;
    let bestDist = Math.hypot(startGx - goalGx, startGy - goalGy);

    const cardDirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    const diagDirs = [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ];

    while (head < q.length) {
      const cur = q[head++];
      if (cur === goalIdx) {
        bestIdx = cur;
        break;
      }
      const cx = cur % mw;
      const cy = Math.floor(cur / mw);
      const dToGoal = Math.hypot(cx - goalGx, cy - goalGy);
      if (dToGoal < bestDist) {
        bestDist = dToGoal;
        bestIdx = cur;
      }
      for (let i = 0; i < 4; i++) {
        const nx = cx + cardDirs[i][0];
        const ny = cy + cardDirs[i][1];
        if (!cellSafe(nx, ny)) continue;
        const nIdx = ny * mw + nx;
        if (parent[nIdx] !== -1) continue;
        parent[nIdx] = cur;
        q.push(nIdx);
      }
      for (let i = 0; i < 4; i++) {
        const dxStep = diagDirs[i][0];
        const dyStep = diagDirs[i][1];
        const nx = cx + dxStep;
        const ny = cy + dyStep;
        if (!cellSafe(nx, ny)) continue;
        if (!cellSafe(cx + dxStep, cy) || !cellSafe(cx, cy + dyStep)) continue;
        const nIdx = ny * mw + nx;
        if (parent[nIdx] !== -1) continue;
        parent[nIdx] = cur;
        q.push(nIdx);
      }
    }

    if (bestIdx === startIdx) return { x: tx, y: ty };
    let step = bestIdx;
    while (parent[step] !== startIdx && parent[step] !== step && parent[step] !== -1) {
      step = parent[step];
    }
    const wx = (step % mw) + 0.5;
    const wy = Math.floor(step / mw) + 0.5;
    if (Math.hypot(wx - sx, wy - sy) < 0.25 && bestIdx !== step) {
      let next2 = bestIdx;
      while (parent[next2] !== step && parent[next2] !== next2 && parent[next2] !== -1) {
        next2 = parent[next2];
      }
      return { x: (next2 % mw) + 0.5, y: Math.floor(next2 / mw) + 0.5 };
    }
    return { x: wx, y: wy };
  };

  const steerEnemy = (
    en: FpsMegaEnemy,
    dirX: number,
    dirY: number,
    stepDist: number,
    safeFn: (nx: number, ny: number, id: string, cx: number, cy: number) => boolean,
    biasSign = 1
  ): boolean => {
    const len = Math.hypot(dirX, dirY);
    if (len < 0.0001 || stepDist <= 0) return false;
    const baseAng = Math.atan2(dirY, dirX);
    const s = biasSign >= 0 ? 1 : -1;
    const offsets = [0, 0.34 * s, -0.34 * s, 0.72 * s, -0.72 * s, 1.12 * s, -1.12 * s, 1.50 * s, -1.50 * s];
    for (const mult of [1, 0.5]) {
      const d = stepDist * mult;
      for (const off of offsets) {
        const a = baseAng + off;
        const nx = en.x + Math.cos(a) * d;
        const ny = en.y + Math.sin(a) * d;
        if (safeFn(nx, ny, en.id, en.x, en.y)) {
          en.x = nx;
          en.y = ny;
          return true;
        }
      }
    }
    return false;
  };

  return {
    curGrid,
    curFloorH,
    mw,
    mh,
    isSpecimenStepSafe,
    isConstructStepSafe,
    isDirectSegmentClearForSpecimen,
    findSpecimenNextWaypoint,
    steerEnemy,
  };
}

export function stepMegaProjectiles(params: {
  dt: number;
  cam: FpsCameraState;
  geo: MegaCombatGeoLike;
  combat: MegaCombatMutable;
  enemies: FpsMegaEnemy[];
  enemyAi: Record<string, MegaEnemyAiState>;
  projectiles: FpsMegaProjectile[];
  stalkerEnabled: boolean;
  stalker: FpsStalkerState;
  showWhisper: MegaWhisperFn;
  wrapAround?: boolean;
  portalSwaps?: MegaPortalSwap[];
  activeLayerId?: string;
}): FpsMegaProjectile[] {
  const { dt, cam, geo, combat: c, enemies, enemyAi, projectiles, stalkerEnabled, stalker, showWhisper, wrapAround, portalSwaps, activeLayerId } = params;
  const { curGrid, curFloorH, mw, mh, isSpecimenStepSafe, isConstructStepSafe } = makeNavHelpers(geo, enemies);
  const nextProjs: FpsMegaProjectile[] = [];

  const spawnSpark = (sx: number, sy: number, sz?: number) => {
    nextProjs.push({
      id: `sp-${performance.now()}-${Math.random()}`,
      owner: 'SPARK',
      x: sx,
      y: sy,
      z: sz,
      vx: 0,
      vy: 0,
      vz: 0,
      life: 0.16,
    });
  };

  for (const pr of projectiles) {
    pr.life -= dt;
    if (pr.life <= 0) continue;
    if (pr.owner === 'SPARK') {
      nextProjs.push(pr);
      continue;
    }
    const prevX = pr.x;
    const prevY = pr.y;
    const prevZ = pr.z;
    if (pr.portalCd && pr.portalCd > 0) pr.portalCd = Math.max(0, pr.portalCd - dt);
    pr.x += pr.vx * dt;
    pr.y += pr.vy * dt;
    if (pr.z !== undefined || pr.vz !== undefined) {
      pr.z = (pr.z ?? 0.45) + (pr.vz ?? 0) * dt;
    }
    if (portalSwaps && portalSwaps.length > 0 && (!pr.portalCd || pr.portalCd <= 0)) {
      for (const ps of portalSwaps) {
        if (ps.targetLayerId && activeLayerId && ps.targetLayerId !== activeLayerId) continue;
        const minX = Math.min(ps.x0, ps.x1);
        const maxX = Math.max(ps.x0, ps.x1);
        const minY = Math.min(ps.y0, ps.y1);
        const maxY = Math.max(ps.y0, ps.y1);
        if (pr.x >= minX && pr.x <= maxX && pr.y >= minY && pr.y <= maxY) {
          if (ps.offsetX) pr.x += ps.offsetX;
          if (ps.offsetY) pr.y += ps.offsetY;
          if (ps.offsetZ && pr.z !== undefined) pr.z += ps.offsetZ;
          pr.portalCd = 0.14;
          break;
        }
      }
    }
    const gx = Math.floor(pr.x);
    const gy = Math.floor(pr.y);
    if (gx < 0 || gy < 0 || gx >= mw || gy >= mh) continue;
    const tile = curGrid[gy]?.[gx] ?? 1;
    const curWallH = geo.wallH;
    const tileLowH = tile === 1 && curWallH ? (curWallH[gy]?.[gx] ?? 0) : 0;
    const clearsLowBarrier = tileLowH > 0 && tileLowH < 1.15 && (pr.z ?? 0.5) > tileLowH - 0.22;
    if (tile !== 0 && tile !== 3 && !clearsLowBarrier) {
      spawnSpark(prevX, prevY, prevZ);
      continue;
    }
    if (pr.owner === 'PLAYER' && pr.z !== undefined) {
      const tileFh = curFloorH ? (curFloorH[gy]?.[gx] ?? 0) : 0;
      if (tileFh > -5.5 && pr.z <= tileFh + 0.03) {
        spawnSpark(pr.x, pr.y, tileFh + 0.08);
        continue;
      }
    }

    let hit = false;
    if (pr.owner === 'PLAYER') {
      const segDx = pr.x - prevX;
      const segDy = pr.y - prevY;
      const segLenSq = segDx * segDx + segDy * segDy;

      // Check Surveyor stagger
      if (stalkerEnabled && stalker.active && stalker.phase !== 'DORMANT') {
        const st = stalker;
        const tSt =
          segLenSq > 1e-6
            ? Math.max(0, Math.min(1, ((st.x - prevX) * segDx + (st.y - prevY) * segDy) / segLenSq))
            : 1;
        const stCx = prevX + segDx * tSt;
        const stCy = prevY + segDy * tSt;
        const stCz =
          pr.z !== undefined ? (prevZ ?? pr.z) + (pr.z - (prevZ ?? pr.z)) * tSt : undefined;
        const stFloorZ = curFloorH ? (curFloorH[Math.floor(st.y)]?.[Math.floor(st.x)] ?? 0) : 0;
        if (
          Math.hypot(st.x - stCx, st.y - stCy) < 0.44 &&
          (stCz === undefined || (stCz >= stFloorZ && stCz <= stFloorZ + 2.85))
        ) {
          c.stalkerStunTimer = 2.5;
          st.phase = 'FROZEN';
          st.alertMode = 'LENS';
          st.agitation = Math.min(1, st.agitation + 0.18);
          c.hitmarker = 1.0;
          c.hitmarkerKill = false;
          spawnSpark(stCx, stCy, stCz);
          try { ChiptuneAudio.playEnemyHit?.(false); } catch {}
          showWhisper('SURVEYOR OPTIC STAGGERED // BREAK LINE OF SIGHT', 1800, 'CRITICAL');
          hit = true;
        }
      }

      if (!hit) {
        for (const en of enemies) {
          if (en.state === 'DEAD') continue;
          const tEn =
            segLenSq > 1e-6
              ? Math.max(0, Math.min(1, ((en.x - prevX) * segDx + (en.y - prevY) * segDy) / segLenSq))
              : 1;
          const closestX = prevX + segDx * tEn;
          const closestY = prevY + segDy * tEn;
          const closestZ =
            pr.z !== undefined ? (prevZ ?? pr.z) + (pr.z - (prevZ ?? pr.z)) * tEn : undefined;
          const enFh = curFloorH ? (curFloorH[Math.floor(en.y)]?.[Math.floor(en.x)] ?? 0) : 0;
          const enFloorZ = enFh < -5.5 ? 0 : enFh;
          const hitRadius = en.kind === 'CONSTRUCT' ? 0.32 : 0.28;
          const hoverZ =
            en.kind === 'CONSTRUCT'
              ? (en.hoverOffset ?? 0.28) + Math.sin(en.animPhase * 2.4) * 0.06
              : 0;
          const minHitZ = enFloorZ + hoverZ;
          const maxHitZ = minHitZ + (en.kind === 'CONSTRUCT' ? 0.78 : 1.02);
          if (
            Math.hypot(en.x - closestX, en.y - closestY) < hitRadius &&
            (closestZ === undefined || (closestZ >= minHitZ && closestZ <= maxHitZ))
          ) {
            en.hp = Math.max(0, en.hp - 1);
            en.hurtFlash = 1.0;
            en.flinch = 1.0;
            c.hitmarker = 1.0;
            c.hitmarkerKill = en.hp <= 0;
            spawnSpark(closestX, closestY, closestZ);
            // Pit-safe knockback along bolt vector
            const bLen = Math.hypot(pr.vx, pr.vy) || 1;
            const kx = en.x + (pr.vx / bLen) * 0.36;
            const ky = en.y + (pr.vy / bLen) * 0.36;
            const kSafe =
              en.kind === 'CONSTRUCT'
                ? isConstructStepSafe(kx, ky, en.id, en.x, en.y)
                : isSpecimenStepSafe(kx, ky, en.id, en.x, en.y);
            if (kSafe) {
              en.x = kx;
              en.y = ky;
            }
            let ai = enemyAi[en.id];
            if (!ai) {
              ai = {
                attackCd: 0.4,
                telegraphTimer: 0,
                telegraphMax: 0.6,
                strafeDir: 1,
                strafeSwapTimer: 1.6,
                lastSeenX: cam.x,
                lastSeenY: cam.y,
                memoryTimer: 5.0,
                stuckTimer: 0,
                volleyCount: 0,
                aggroed: true,
              };
              enemyAi[en.id] = ai;
            }
            ai.aggroed = true;
            ai.lastSeenX = cam.x;
            ai.lastSeenY = cam.y;
            ai.memoryTimer = 5.0;
            if (en.state === 'TELEGRAPH') {
              en.state = 'ALERT';
              en.telegraphCharge = 0;
              en.attackMode = undefined;
              ai.telegraphTimer = 0;
              ai.attackCd = Math.max(ai.attackCd, 0.55);
            } else {
              ai.attackCd = Math.max(ai.attackCd, 0.25);
            }
            c.enemyTimers[en.id] = ai.attackCd;
            if (en.hp <= 0) {
              en.state = 'DEAD';
              en.telegraphCharge = 0;
              en.attackMode = undefined;
              try { ChiptuneAudio.playEnemyHit?.(true); } catch {}
              showWhisper(
                en.kind === 'CONSTRUCT' ? 'CONSTRUCT CHASSIS DISCHARGED' : 'SPECIMEN NEUTRALIZED',
                1400,
                'DEFAULT'
              );
            } else {
              en.state = 'ALERT';
              try { ChiptuneAudio.playEnemyHit?.(false); } catch {}
            }
            hit = true;
            break;
          }
        }
      }
    } else {
      // ENEMY bile / shock orb vs player
      if (
        Math.hypot(wrapRel(cam.x - pr.x, mw, wrapAround), wrapRel(cam.y - pr.y, mh, wrapAround)) < 0.56 &&
        (pr.z === undefined || Math.abs(pr.z - (cam.eyeZ ?? 0.5)) < 1.25)
      ) {
        applyPlayerDamage(c, pr.damage ?? 14, pr.x, pr.y, cam.x, cam.y, 0.95, 0.62);
        spawnSpark(pr.x, pr.y, pr.z ?? cam.eyeZ);
        hit = true;
      }
    }
    if (!hit) nextProjs.push(pr);
  }

  return nextProjs;
}

export function stepMegaEnemiesAi(params: {
  dt: number;
  cam: FpsCameraState;
  geo: MegaCombatGeoLike;
  combat: MegaCombatMutable;
  enemies: FpsMegaEnemy[];
  enemyAi: Record<string, MegaEnemyAiState>;
  projectiles: FpsMegaProjectile[];
  wrapAround?: boolean;
  isNacht: boolean;
  nachtSession: NachtSessionState;
  combatActive: boolean;
  aiFrozen: boolean;
  hasLineOfSight: MegaLosFn;
}): { dirtyPrompt: boolean } {
  const {
    dt,
    cam,
    geo,
    combat: c,
    enemies,
    enemyAi,
    projectiles,
    isNacht,
    nachtSession,
    combatActive,
    aiFrozen,
    hasLineOfSight,
  } = params;

  const {
    curGrid,
    curFloorH,
    mw,
    mh,
    isSpecimenStepSafe,
    isConstructStepSafe,
    isDirectSegmentClearForSpecimen,
    findSpecimenNextWaypoint,
    steerEnemy,
  } = makeNavHelpers(geo, enemies);

  let dirtyPrompt = false;

  for (const en of enemies) {
    en.animPhase += dt * (en.state === 'ALERT' || en.state === 'TELEGRAPH' ? 2.6 : 1.0);
    en.hurtFlash = Math.max(0, en.hurtFlash - dt * 4.5);
    en.flinch = Math.max(0, (en.flinch ?? 0) - dt * 5.0);

    if (en.state === 'DEAD') {
      en.telegraphCharge = 0;
      en.attackMode = undefined;
      if (en.kind === 'CONSTRUCT' && curFloorH) {
        const fh = curFloorH[Math.floor(en.y)]?.[Math.floor(en.x)] ?? 0;
        if (fh <= -5.5 && (en.deathDropZ ?? 0) < 12) {
          en.deathDropZ = Math.min(12, (en.deathDropZ ?? 0) + dt * 9.5);
        }
      }
      continue;
    }

    let ai = enemyAi[en.id];
    if (!ai) {
      ai = {
        attackCd: 0.4,
        telegraphTimer: 0,
        telegraphMax: 0.6,
        strafeDir: 1,
        strafeSwapTimer: 1.6,
        lastSeenX: en.x,
        lastSeenY: en.y,
        memoryTimer: 0,
        stuckTimer: 0,
        volleyCount: 0,
        aggroed: false,
      };
      enemyAi[en.id] = ai;
    }

    if (!combatActive) {
      if (aiFrozen && en.state === 'TELEGRAPH') {
        en.state = 'ALERT';
        en.telegraphCharge = 0;
        en.attackMode = undefined;
        ai.telegraphTimer = 0;
      }
      continue;
    }

    const dx = wrapRel(cam.x - en.x, mw, params.wrapAround);
    const dy = wrapRel(cam.y - en.y, mh, params.wrapAround);
    const dist = Math.hypot(dx, dy);
    const sightRange = en.kind === 'CONSTRUCT' ? 18.5 : 16.0;
    const canSee = dist < sightRange && hasLineOfSight(en.x, en.y, cam.x, cam.y, curGrid);

    ai.attackCd = Math.max(0, ai.attackCd - dt);
    ai.strafeSwapTimer -= dt;
    if (ai.strafeSwapTimer <= 0) {
      ai.strafeDir *= -1;
      ai.strafeSwapTimer = 1.6 + Math.random() * 1.2;
    }

    const timer = (c.enemyTimers[en.id] ?? 0) - dt;
    if (isNacht) {
      const stepRes = stepNachtEnemyAi({
        session: nachtSession,
        enemy: en,
        dt,
        timer,
        dist,
        camX: cam.x,
        camY: cam.y,
        curGrid,
        mw,
        mh,
        geo,
        combat: c,
      });
      if (stepRes.dirtyPrompt) dirtyPrompt = true;
      try {
        if (stepRes.playClunk) ChiptuneAudio.playBulkheadClunk?.();
        if (stepRes.playHurt) ChiptuneAudio.playPlayerHurt?.();
        if (stepRes.playShieldLow) ChiptuneAudio.playShieldLow?.();
      } catch {}
      continue;
    }

    if (canSee) {
      ai.aggroed = true;
      ai.lastSeenX = cam.x;
      ai.lastSeenY = cam.y;
      ai.memoryTimer = en.kind === 'CONSTRUCT' ? 4.5 : 5.0;
      if (en.state === 'IDLE') en.state = 'ALERT';
    } else {
      ai.memoryTimer = Math.max(0, ai.memoryTimer - dt);
    }

    const enFh = curFloorH ? (curFloorH[Math.floor(en.y)]?.[Math.floor(en.x)] ?? 0) : 0;
    const enBaseZ = enFh < -5.5 ? 0 : enFh;

    if (en.kind === 'SPECIMEN') {
      if (en.state === 'TELEGRAPH') {
        ai.telegraphTimer -= dt;
        en.telegraphCharge = Math.min(1, Math.max(0, 1 - ai.telegraphTimer / Math.max(0.1, ai.telegraphMax)));
        if (en.attackMode === 'MELEE' && dist > 1.05) {
          steerEnemy(en, dx, dy, 0.7 * dt, isSpecimenStepSafe, ai.strafeDir);
        }
        if (ai.telegraphTimer <= 0) {
          if (en.attackMode === 'MELEE') {
            const lungeDist = Math.min(0.45, Math.max(0, dist - 0.85));
            if (lungeDist > 0.05) {
              steerEnemy(en, dx, dy, lungeDist, isSpecimenStepSafe, ai.strafeDir);
            }
            const postDist = Math.hypot(cam.x - en.x, cam.y - en.y);
            if (postDist <= 2.15 && hasLineOfSight(en.x, en.y, cam.x, cam.y, curGrid)) {
              applyPlayerDamage(c, 20, en.x, en.y, cam.x, cam.y, 1.0, 0.72);
            } else {
              try { ChiptuneAudio.playEnemyFire?.('SPECIMEN'); } catch {}
            }
            ai.attackCd = 1.35;
          } else {
            if (dist > 0.35) {
              const spdBile = 9.6;
              const flightT = Math.max(0.12, dist / spdBile);
              const sz = enBaseZ + 0.58;
              const vz = (((cam.eyeZ ?? 0.5) - 0.05) - sz) / flightT;
              projectiles.push({
                id: `eb-${performance.now()}-${Math.random()}`,
                owner: 'ENEMY',
                kind: 'SPECIMEN_BILE',
                damage: 12,
                x: en.x + (dx / dist) * 0.42,
                y: en.y + (dy / dist) * 0.42,
                z: sz,
                vx: (dx / dist) * spdBile,
                vy: (dy / dist) * spdBile,
                vz,
                life: 1.9,
              });
            }
            try { ChiptuneAudio.playEnemyFire?.('SPECIMEN'); } catch {}
            ai.attackCd = 2.6;
          }
          en.state = 'ALERT';
          en.telegraphCharge = 0;
          en.attackMode = undefined;
        }
      } else if (ai.aggroed && (canSee || ai.memoryTimer > 0)) {
        const tx = canSee ? cam.x : ai.lastSeenX;
        const ty = canSee ? cam.y : ai.lastSeenY;
        const tdx = tx - en.x;
        const tdy = ty - en.y;
        const tDist = Math.hypot(tdx, tdy);

        if (!canSee || dist > 1.35) {
          let moveDx = tdx;
          let moveDy = tdy;
          if (tDist > 0.4) {
            const directClear = isDirectSegmentClearForSpecimen(en.x, en.y, tx, ty);
            if (directClear) {
              if (canSee && dist > 4.2) {
                const baseAng = Math.atan2(tdy, tdx) + ai.strafeDir * 0.22;
                moveDx = Math.cos(baseAng);
                moveDy = Math.sin(baseAng);
              }
            } else {
              const wp = findSpecimenNextWaypoint(en.x, en.y, tx, ty);
              moveDx = wp.x - en.x;
              moveDy = wp.y - en.y;
            }
            const moved = steerEnemy(en, moveDx, moveDy, 2.35 * dt, isSpecimenStepSafe, ai.strafeDir);
            if (!moved) {
              ai.stuckTimer += dt;
              if (ai.stuckTimer > 0.35) {
                ai.strafeDir *= -1;
                ai.stuckTimer = 0;
              }
            } else {
              ai.stuckTimer = 0;
            }
          }
        }

        if (canSee && ai.attackCd <= 0) {
          if (dist <= 1.75) {
            en.state = 'TELEGRAPH';
            en.attackMode = 'MELEE';
            ai.telegraphMax = 0.42;
            ai.telegraphTimer = 0.42;
            en.telegraphCharge = 0;
            try { ChiptuneAudio.playEnemyTelegraph?.('SPECIMEN'); } catch {}
          } else if (dist >= 3.2 && dist <= 10.5) {
            en.state = 'TELEGRAPH';
            en.attackMode = 'SPIT';
            ai.telegraphMax = 0.55;
            ai.telegraphTimer = 0.55;
            en.telegraphCharge = 0;
            try { ChiptuneAudio.playEnemyTelegraph?.('SPECIMEN'); } catch {}
          }
        }
      }
    } else {
      // CONSTRUCT: chasm hovering, lateral strafing in 5.2..10.5u band, peek re-acquisition, single/twin orb volleys
      const enOverPit = enFh <= -5.5;
      const targetHover = enOverPit ? 0.62 : en.state === 'TELEGRAPH' ? 0.46 : 0.30;
      const curHover = en.hoverOffset ?? 0.32;
      en.hoverOffset = curHover + (targetHover - curHover) * Math.min(1, dt * 4.5);

      if (canSee && dist > 0.25) {
        const ux = dx / dist;
        const uy = dy / dist;
        const px = -uy * ai.strafeDir;
        const py = ux * ai.strafeDir;
        let radWeight = 0;
        if (dist > 10.5) radWeight = 1.0;
        else if (dist < 5.2) radWeight = -0.85;
        else radWeight = dist > 8.2 ? 0.14 : dist < 6.8 ? -0.14 : 0;
        const strafeWeight = en.state === 'TELEGRAPH' ? 0.45 : dist > 10.5 ? 0.45 : 0.95;
        const spd = (en.state === 'TELEGRAPH' ? 0.75 : 1.55) * dt;
        const moved = steerEnemy(
          en,
          ux * radWeight + px * strafeWeight,
          uy * radWeight + py * strafeWeight,
          spd,
          isConstructStepSafe,
          ai.strafeDir
        );
        if (!moved) ai.strafeDir *= -1;
      } else if (ai.aggroed && ai.memoryTimer > 0) {
        const ldx = ai.lastSeenX - en.x;
        const ldy = ai.lastSeenY - en.y;
        if (Math.hypot(ldx, ldy) > 0.6) {
          steerEnemy(en, ldx, ldy, 1.65 * dt, isConstructStepSafe, ai.strafeDir);
        }
      }

      if (en.state === 'TELEGRAPH') {
        ai.telegraphTimer -= dt;
        en.telegraphCharge = Math.min(1, Math.max(0, 1 - ai.telegraphTimer / Math.max(0.1, ai.telegraphMax)));
        if (ai.telegraphTimer <= 0) {
          en.state = 'ALERT';
          en.telegraphCharge = 0;
          en.attackMode = undefined;
          ai.attackCd = 1.85;
          ai.volleyCount += 1;
          if (dist > 0.3) {
            const orbSpd = 10.5;
            const baseAimAng = Math.atan2(dy, dx);
            const twinSpread = ai.volleyCount % 2 === 0 || en.hp <= 2;
            const angles = twinSpread ? [baseAimAng - 0.13, baseAimAng + 0.13] : [baseAimAng];
            const sz = enBaseZ + 0.55 + (en.hoverOffset ?? 0.32);
            const flightT = Math.max(0.14, dist / orbSpd);
            const vz = (((cam.eyeZ ?? 0.5) - 0.05) - sz) / flightT;
            for (const fireAng of angles) {
              const fx = Math.cos(fireAng);
              const fy = Math.sin(fireAng);
              projectiles.push({
                id: `eo-${performance.now()}-${Math.random()}`,
                owner: 'ENEMY',
                kind: 'CONSTRUCT_ORB',
                damage: 14,
                x: en.x + fx * 0.45,
                y: en.y + fy * 0.45,
                z: sz,
                vx: fx * orbSpd,
                vy: fy * orbSpd,
                vz,
                life: 2.3,
              });
            }
            try { ChiptuneAudio.playEnemyFire?.('CONSTRUCT'); } catch {}
          }
        }
      } else if (canSee && dist < 17.5 && ai.attackCd <= 0) {
        en.state = 'TELEGRAPH';
        en.attackMode = undefined;
        ai.telegraphMax = 0.65;
        ai.telegraphTimer = 0.65;
        en.telegraphCharge = 0;
        try { ChiptuneAudio.playEnemyTelegraph?.('CONSTRUCT'); } catch {}
      }
    }
    c.enemyTimers[en.id] = ai.attackCd;
  }

  return { dirtyPrompt };
}
