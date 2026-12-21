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
  hitmarkerCrit?: boolean;
  hurtDirAngle: number | null;
  hurtDirTimer: number;
  stalkerStunTimer: number;
  stalkerStunImmuneTimer?: number;
  enemyTimers: Record<string, number>;
}

function wrapRel(d: number, size: number, wrap?: boolean): number {
  if (!wrap) return d;
  if (d > size * 0.5) return d - size;
  if (d < -size * 0.5) return d + size;
  return d;
}

export function filterSameLayerPortals(
  portalSwaps?: MegaPortalSwap[],
  activeLayerId?: string
): MegaPortalSwap[] {
  if (!portalSwaps || portalSwaps.length === 0) return [];
  return portalSwaps.filter(
    (p) =>
      !p.targetLayerId ||
      !activeLayerId ||
      p.targetLayerId === activeLayerId ||
      p.targetLayerId === 'zealot-base'
  );
}

export function intersectSameLayerPortalSegment(
  x0: number,
  y0: number,
  z0: number | undefined,
  x1: number,
  y1: number,
  z1: number | undefined,
  portals: MegaPortalSwap[],
  pushPast = 0.015
): {
  crossed: boolean;
  t: number;
  hitX: number;
  hitY: number;
  hitZ: number | undefined;
  exitX: number;
  exitY: number;
  exitZ: number | undefined;
  offsetX: number;
  offsetY: number;
  offsetZ: number;
} {
  const eps = 0.02;
  let bestT = 2;
  let bestRes: {
    crossed: boolean;
    t: number;
    hitX: number;
    hitY: number;
    hitZ: number | undefined;
    exitX: number;
    exitY: number;
    exitZ: number | undefined;
    offsetX: number;
    offsetY: number;
    offsetZ: number;
  } | null = null;

  for (const ps of portals) {
    const vp = ps.visualPlane;
    if (!vp) continue;
    const ep = ps.exitPlane;
    if (vp.axis === 'X') {
      const crossedDir =
        vp.dir < 0 ? x0 >= vp.coord - eps && x1 < vp.coord : x0 <= vp.coord + eps && x1 > vp.coord;
      if (!crossedDir) continue;
      const denom = x1 - x0;
      const t = Math.abs(denom) > 1e-6 ? Math.max(0, Math.min(1, (vp.coord - x0) / denom)) : 0.5;
      if (t >= bestT) continue;
      const hitY = y0 + (y1 - y0) * t;
      if (hitY < vp.minSpan || hitY > vp.maxSpan) continue;
      const hitZ = z0 !== undefined && z1 !== undefined ? z0 + (z1 - z0) * t : z0;
      if (
        hitZ !== undefined &&
        vp.apertureMinZ !== undefined &&
        vp.apertureMaxZ !== undefined &&
        (hitZ < vp.apertureMinZ - 0.28 || hitZ > vp.apertureMaxZ + 0.28)
      ) {
        continue;
      }
      const offX = ps.offsetX ?? (ep && ep.axis === 'X' ? ep.coord - vp.coord : 0);
      const offY = ps.offsetY ?? 0;
      const offZ = ps.offsetZ ?? 0;
      let exitX = vp.coord + offX;
      const exitY = hitY + offY;
      const exitZ = hitZ !== undefined ? hitZ + offZ : undefined;
      const dstCoord = ep && ep.axis === 'X' ? ep.coord : vp.coord + offX;
      const dstDir = ep ? ep.dir : vp.dir;
      if ((dstCoord - exitX) * dstDir > -pushPast) {
        exitX = dstCoord + pushPast * dstDir;
      }
      bestT = t;
      bestRes = {
        crossed: true,
        t,
        hitX: vp.coord,
        hitY,
        hitZ,
        exitX,
        exitY,
        exitZ,
        offsetX: offX,
        offsetY: offY,
        offsetZ: offZ,
      };
    } else {
      const crossedDir =
        vp.dir < 0 ? y0 >= vp.coord - eps && y1 < vp.coord : y0 <= vp.coord + eps && y1 > vp.coord;
      if (!crossedDir) continue;
      const denom = y1 - y0;
      const t = Math.abs(denom) > 1e-6 ? Math.max(0, Math.min(1, (vp.coord - y0) / denom)) : 0.5;
      if (t >= bestT) continue;
      const hitX = x0 + (x1 - x0) * t;
      if (hitX < vp.minSpan || hitX > vp.maxSpan) continue;
      const hitZ = z0 !== undefined && z1 !== undefined ? z0 + (z1 - z0) * t : z0;
      if (
        hitZ !== undefined &&
        vp.apertureMinZ !== undefined &&
        vp.apertureMaxZ !== undefined &&
        (hitZ < vp.apertureMinZ - 0.28 || hitZ > vp.apertureMaxZ + 0.28)
      ) {
        continue;
      }
      const offX = ps.offsetX ?? 0;
      const offY = ps.offsetY ?? (ep && ep.axis === 'Y' ? ep.coord - vp.coord : 0);
      const offZ = ps.offsetZ ?? 0;
      const exitX = hitX + offX;
      let exitY = vp.coord + offY;
      const exitZ = hitZ !== undefined ? hitZ + offZ : undefined;
      const dstCoord = ep && ep.axis === 'Y' ? ep.coord : vp.coord + offY;
      const dstDir = ep ? ep.dir : vp.dir;
      if ((dstCoord - exitY) * dstDir > -pushPast) {
        exitY = dstCoord + pushPast * dstDir;
      }
      bestT = t;
      bestRes = {
        crossed: true,
        t,
        hitX,
        hitY: vp.coord,
        hitZ,
        exitX,
        exitY,
        exitZ,
        offsetX: offX,
        offsetY: offY,
        offsetZ: offZ,
      };
    }
  }

  return (
    bestRes ?? {
      crossed: false,
      t: 1,
      hitX: x1,
      hitY: y1,
      hitZ: z1,
      exitX: x1,
      exitY: y1,
      exitZ: z1,
      offsetX: 0,
      offsetY: 0,
      offsetZ: 0,
    }
  );
}

export function tryCrossSameLayerPortal(
  prevX: number,
  prevY: number,
  nx: number,
  ny: number,
  portals: MegaPortalSwap[],
  pushPast = 0.025
): { x: number; y: number; crossed: boolean; offsetX: number; offsetY: number; offsetZ: number } {
  const eps = 0.02;
  for (const ps of portals) {
    const vp = ps.visualPlane;
    if (vp) {
      const ep = ps.exitPlane;
      if (vp.axis === 'X') {
        const crossedDir =
          vp.dir < 0 ? prevX >= vp.coord - eps && nx < vp.coord : prevX <= vp.coord + eps && nx > vp.coord;
        if (!crossedDir) continue;
        const denom = nx - prevX;
        const t = Math.abs(denom) > 1e-6 ? Math.max(0, Math.min(1, (vp.coord - prevX) / denom)) : 0.5;
        const hitY = prevY + (ny - prevY) * t;
        if (hitY < vp.minSpan || hitY > vp.maxSpan) continue;
        const offX = ps.offsetX ?? (ep && ep.axis === 'X' ? ep.coord - vp.coord : 0);
        const offY = ps.offsetY ?? 0;
        let wx = nx + offX;
        const wy = ny + offY;
        const dstCoord = ep && ep.axis === 'X' ? ep.coord : vp.coord + offX;
        const dstDir = ep ? ep.dir : vp.dir;
        if ((dstCoord - wx) * dstDir > -pushPast) {
          wx = dstCoord + pushPast * dstDir;
        }
        return { x: wx, y: wy, crossed: true, offsetX: offX, offsetY: offY, offsetZ: ps.offsetZ ?? 0 };
      } else {
        const crossedDir =
          vp.dir < 0 ? prevY >= vp.coord - eps && ny < vp.coord : prevY <= vp.coord + eps && ny > vp.coord;
        if (!crossedDir) continue;
        const denom = ny - prevY;
        const t = Math.abs(denom) > 1e-6 ? Math.max(0, Math.min(1, (vp.coord - prevY) / denom)) : 0.5;
        const hitX = prevX + (nx - prevX) * t;
        if (hitX < vp.minSpan || hitX > vp.maxSpan) continue;
        const offX = ps.offsetX ?? 0;
        const offY = ps.offsetY ?? (ep && ep.axis === 'Y' ? ep.coord - vp.coord : 0);
        const wx = nx + offX;
        let wy = ny + offY;
        const dstCoord = ep && ep.axis === 'Y' ? ep.coord : vp.coord + offY;
        const dstDir = ep ? ep.dir : vp.dir;
        if ((dstCoord - wy) * dstDir > -pushPast) {
          wy = dstCoord + pushPast * dstDir;
        }
        return { x: wx, y: wy, crossed: true, offsetX: offX, offsetY: offY, offsetZ: ps.offsetZ ?? 0 };
      }
    } else {
      const minX = Math.min(ps.x0, ps.x1);
      const maxX = Math.max(ps.x0, ps.x1);
      const minY = Math.min(ps.y0, ps.y1);
      const maxY = Math.max(ps.y0, ps.y1);
      if (nx >= minX && nx <= maxX && ny >= minY && ny <= maxY) {
        const offX = ps.offsetX ?? 0;
        const offY = ps.offsetY ?? 0;
        return { x: nx + offX, y: ny + offY, crossed: true, offsetX: offX, offsetY: offY, offsetZ: ps.offsetZ ?? 0 };
      }
    }
  }
  return { x: nx, y: ny, crossed: false, offsetX: 0, offsetY: 0, offsetZ: 0 };
}

function segmentHitsVisualPortalInDir(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  ps: MegaPortalSwap
): { hitX: number; hitY: number } | null {
  const vp = ps.visualPlane;
  if (!vp) return null;
  if (vp.axis === 'X') {
    const okDir = vp.dir < 0 ? x0 >= vp.coord && x1 < vp.coord : x0 <= vp.coord && x1 > vp.coord;
    if (!okDir) return null;
    const denom = x1 - x0;
    if (Math.abs(denom) < 1e-6) return null;
    const t = (vp.coord - x0) / denom;
    if (t < 0 || t > 1) return null;
    const hitY = y0 + (y1 - y0) * t;
    if (hitY < vp.minSpan || hitY > vp.maxSpan) return null;
    return { hitX: vp.coord, hitY };
  } else {
    const okDir = vp.dir < 0 ? y0 >= vp.coord && y1 < vp.coord : y0 <= vp.coord && y1 > vp.coord;
    if (!okDir) return null;
    const denom = y1 - y0;
    if (Math.abs(denom) < 1e-6) return null;
    const t = (vp.coord - y0) / denom;
    if (t < 0 || t > 1) return null;
    const hitX = x0 + (x1 - x0) * t;
    if (hitX < vp.minSpan || hitX > vp.maxSpan) return null;
    return { hitX, hitY: vp.coord };
  }
}

function resolvePortalTarget(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  curGrid: number[][],
  portals: MegaPortalSwap[],
  wrapAround: boolean | undefined,
  mw: number,
  mh: number,
  hasLineOfSight: MegaLosFn
): { dx: number; dy: number; dist: number; tx: number; ty: number; los: boolean; viaPortal: boolean } {
  const dirDx = wrapRel(toX - fromX, mw, wrapAround);
  const dirDy = wrapRel(toY - fromY, mh, wrapAround);
  const dirDist = Math.hypot(dirDx, dirDy);
  let directOccludedByPortal = false;
  for (const ps of portals) {
    if (segmentHitsVisualPortalInDir(fromX, fromY, fromX + dirDx, fromY + dirDy, ps)) {
      directOccludedByPortal = true;
      break;
    }
  }
  let best = {
    dx: dirDx,
    dy: dirDy,
    dist: dirDist,
    tx: fromX + dirDx,
    ty: fromY + dirDy,
    los: !directOccludedByPortal && hasLineOfSight(fromX, fromY, toX, toY, curGrid),
    viaPortal: false,
  };

  for (const ps of portals) {
    const vp = ps.visualPlane;
    if (!vp) continue;
    const ep = ps.exitPlane;
    const offX = ps.offsetX ?? (vp.axis === 'X' && ep && ep.axis === 'X' ? ep.coord - vp.coord : 0);
    const offY = ps.offsetY ?? (vp.axis === 'Y' && ep && ep.axis === 'Y' ? ep.coord - vp.coord : 0);
    const virtX = toX - offX;
    const virtY = toY - offY;
    const hit = segmentHitsVisualPortalInDir(fromX, fromY, virtX, virtY, ps);
    if (!hit) continue;
    const pDx = virtX - fromX;
    const pDy = virtY - fromY;
    const pDist = Math.hypot(pDx, pDy);
    const dstDir = ep ? ep.dir : vp.dir;
    const preX = vp.axis === 'X' ? hit.hitX - 0.02 * vp.dir : hit.hitX;
    const preY = vp.axis === 'Y' ? hit.hitY - 0.02 * vp.dir : hit.hitY;
    const postX = vp.axis === 'X' ? hit.hitX + offX + 0.02 * dstDir : hit.hitX + offX;
    const postY = vp.axis === 'Y' ? hit.hitY + offY + 0.02 * dstDir : hit.hitY + offY;
    const preClear = hasLineOfSight(fromX, fromY, preX, preY, curGrid);
    if (!preClear) continue;
    const pLos = hasLineOfSight(postX, postY, toX, toY, curGrid);
    if ((pLos && !best.los) || (pLos === best.los && pDist < best.dist)) {
      best = {
        dx: pDx,
        dy: pDy,
        dist: pDist,
        tx: virtX,
        ty: virtY,
        los: pLos,
        viaPortal: true,
      };
    }
  }

  return best;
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
  if (depth === 5 && ly.id === 'megastructure-05') {
    list.push({
      id: 's05-firewall-core',
      kind: 'FIREWALL_CORE',
      x: 16.5,
      y: 16.5,
      hp: 45,
      maxHp: 45,
      state: 'ALERT',
      hurtFlash: 0,
      flinch: 0,
      telegraphCharge: 0,
      animPhase: 0,
      shielded: false,
      invulnerable: true,
    });
    return list;
  }
  if (ly.id === 'mega-combat-test-range') {
    list.push(
      { id: 'rng-spec-cover', kind: 'SPECIMEN', x: 9.5, y: 15.5, hp: 4, maxHp: 4, state: 'IDLE', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 0.1 },
      { id: 'rng-spec-void', kind: 'SPECIMEN', x: 27.5, y: 15.5, hp: 4, maxHp: 4, state: 'IDLE', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 1.2 },
      { id: 'rng-cons-void', kind: 'CONSTRUCT', x: 22.5, y: 13.5, hp: 5, maxHp: 5, state: 'IDLE', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.32, deathDropZ: 0, animPhase: 0.7 },
      { id: 'rng-cons-lane', kind: 'CONSTRUCT', x: 16.5, y: 7.5, hp: 5, maxHp: 5, state: 'IDLE', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.32, deathDropZ: 0, animPhase: 2.0 }
    );
  } else if (depth === 2) {
    // Sector 02 spawns staged Specimen/Construct waves when the GV Uplink initiates.
  } else if (depth === 3) {
    // Sector 03 is an enemy-free breather spiral around the open void.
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

export function findPortalAwareNextWaypoint(
  sx: number,
  sy: number,
  tx: number,
  ty: number,
  curGrid: number[][],
  curFloorH: number[][] | undefined,
  sameLayerPortals: MegaPortalSwap[] = []
): { x: number; y: number } {
  const mw = curGrid[0]?.length || 32;
  const mh = curGrid.length || 32;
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

  const portalAdj = new Map<number, Array<{ dstIdx: number; wpX: number; wpY: number }>>();
  for (const ps of sameLayerPortals) {
    const vp = ps.visualPlane;
    if (!vp) continue;
    const ep = ps.exitPlane;
    const offX = ps.offsetX ?? (vp.axis === 'X' && ep && ep.axis === 'X' ? ep.coord - vp.coord : 0);
    const offY = ps.offsetY ?? (vp.axis === 'Y' && ep && ep.axis === 'Y' ? ep.coord - vp.coord : 0);
    const span0 = Math.floor(vp.minSpan);
    const span1 = Math.ceil(vp.maxSpan);
    for (let sp = span0; sp < span1; sp++) {
      let srcGx: number;
      let srcGy: number;
      let dstGx: number;
      let dstGy: number;
      let wpX: number;
      let wpY: number;
      if (vp.axis === 'X') {
        srcGx = vp.dir > 0 ? Math.round(vp.coord) - 1 : Math.round(vp.coord);
        srcGy = sp;
        dstGx = Math.round(srcGx + offX + vp.dir);
        dstGy = Math.round(srcGy + offY);
        wpX = vp.coord + 0.14 * vp.dir;
        wpY = sp + 0.5;
      } else {
        srcGx = sp;
        srcGy = vp.dir > 0 ? Math.round(vp.coord) - 1 : Math.round(vp.coord);
        dstGx = Math.round(srcGx + offX);
        dstGy = Math.round(srcGy + offY + vp.dir);
        wpX = sp + 0.5;
        wpY = vp.coord + 0.14 * vp.dir;
      }
      if (!cellSafe(srcGx, srcGy) || !cellSafe(dstGx, dstGy)) continue;
      const srcIdx = srcGy * mw + srcGx;
      const dstIdx = dstGy * mw + dstGx;
      let list = portalAdj.get(srcIdx);
      if (!list) {
        list = [];
        portalAdj.set(srcIdx, list);
      }
      list.push({ dstIdx, wpX, wpY });
    }
  }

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
    const pEdges = portalAdj.get(cur);
    if (pEdges) {
      for (const pe of pEdges) {
        if (parent[pe.dstIdx] !== -1) continue;
        parent[pe.dstIdx] = cur;
        q.push(pe.dstIdx);
      }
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
  const directPortal = portalAdj.get(startIdx)?.find((e) => e.dstIdx === step);
  if (directPortal) return { x: directPortal.wpX, y: directPortal.wpY };

  const wx = (step % mw) + 0.5;
  const wy = Math.floor(step / mw) + 0.5;
  if (Math.hypot(wx - sx, wy - sy) < 0.25 && bestIdx !== step) {
    let next2 = bestIdx;
    while (parent[next2] !== step && parent[next2] !== next2 && parent[next2] !== -1) {
      next2 = parent[next2];
    }
    const nextPortal = portalAdj.get(step)?.find((e) => e.dstIdx === next2);
    if (nextPortal) return { x: nextPortal.wpX, y: nextPortal.wpY };
    return { x: (next2 % mw) + 0.5, y: Math.floor(next2 / mw) + 0.5 };
  }
  return { x: wx, y: wy };
}

function makeNavHelpers(geo: MegaCombatGeoLike, enemies: FpsMegaEnemy[], sameLayerPortals: MegaPortalSwap[] = []) {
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
      const minSep = other.kind === 'FIREWALL_CORE' ? 1.28 : 0.80;
      const nd = Math.hypot(nx - other.x, ny - other.y);
      if (nd < minSep && nd < Math.hypot(curX - other.x, curY - other.y)) return false;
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
      const minSep = other.kind === 'FIREWALL_CORE' ? 1.38 : 0.90;
      const nd = Math.hypot(nx - other.x, ny - other.y);
      if (nd < minSep && nd < Math.hypot(curX - other.x, curY - other.y)) return false;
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

  const findSpecimenNextWaypoint = (sx: number, sy: number, tx: number, ty: number): { x: number; y: number } =>
    findPortalAwareNextWaypoint(sx, sy, tx, ty, curGrid, curFloorH, sameLayerPortals);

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
        const nxRaw = en.x + Math.cos(a) * d;
        const nyRaw = en.y + Math.sin(a) * d;
        const cross =
          sameLayerPortals.length > 0
            ? tryCrossSameLayerPortal(en.x, en.y, nxRaw, nyRaw, sameLayerPortals)
            : { x: nxRaw, y: nyRaw, crossed: false, offsetX: 0, offsetY: 0, offsetZ: 0 };
        const checkCurX = cross.crossed ? en.x + cross.offsetX : en.x;
        const checkCurY = cross.crossed ? en.y + cross.offsetY : en.y;
        if (safeFn(cross.x, cross.y, en.id, checkCurX, checkCurY)) {
          en.x = cross.x;
          en.y = cross.y;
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
  isNacht?: boolean;
  nachtInstaKill?: boolean;
  onNachtEnemyHit?: (ev: { enemy: FpsMegaEnemy; headshot: boolean; killed: boolean; damage: number }) => void;
}): FpsMegaProjectile[] {
  const { dt, cam, geo, combat: c, enemies, enemyAi, projectiles, stalkerEnabled, stalker, showWhisper, wrapAround, portalSwaps, activeLayerId, isNacht, nachtInstaKill, onNachtEnemyHit } = params;
  const sameLayerPortals = filterSameLayerPortals(portalSwaps, activeLayerId);
  const { curGrid, curFloorH, mw, mh, isSpecimenStepSafe, isConstructStepSafe } = makeNavHelpers(geo, enemies, sameLayerPortals);
  const nextProjs: FpsMegaProjectile[] = [];

  const spawnSpark = (sx: number, sy: number, sz?: number, headshot = false) => {
    nextProjs.push({
      id: `sp-${performance.now()}-${Math.random()}`,
      owner: 'SPARK',
      kind: headshot ? 'HEADSHOT_SPARK' : 'SPARK',
      x: sx,
      y: sy,
      z: sz,
      vx: 0,
      vy: 0,
      vz: 0,
      life: headshot ? 0.22 : 0.16,
    });
  };

  const detonateEdisonEmp = (bx: number, by: number, bz: number | undefined, baseDmg: number, excludeId?: string) => {
    const splashR = 2.4;
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + 0.4;
      spawnSpark(bx + Math.cos(a) * 0.45, by + Math.sin(a) * 0.45, bz);
    }
    let anyHit = false;
    let anyKill = false;
    for (const en of enemies) {
      if (en.id === excludeId || en.state === 'DEAD' || (en.kind === 'FIREWALL_CORE' && (en.hp <= 0 || en.shielded || en.invulnerable))) continue;
      const d = Math.hypot(en.x - bx, en.y - by);
      if (d > splashR) continue;
      const falloff = 0.45 + 0.45 * (1 - d / splashR);
      const isSplashCyborg =
        en.kind === 'CYBORG_WALKER' || en.kind === 'CYBORG_HOUND' || en.kind === 'CYBORG_HEAVY';
      const rawSplash = baseDmg * falloff;
      const splashDmg =
        isNacht && nachtInstaKill && isSplashCyborg ? Math.max(rawSplash, en.hp) : rawSplash;
      en.hp = Math.max(0, en.hp - splashDmg);
      en.hurtFlash = 1.0;
      en.flinch = en.kind === 'FIREWALL_CORE' ? 0.5 : 0.85;
      anyHit = true;
      let ai = enemyAi[en.id];
      if (ai) {
        ai.aggroed = true;
        ai.lastSeenX = cam.x;
        ai.lastSeenY = cam.y;
        ai.memoryTimer = 5.0;
      }
      if (en.hp <= 0) {
        if (en.kind !== 'FIREWALL_CORE' || en.id.startsWith('s09-relay-')) en.state = 'DEAD';
        if (isSplashCyborg) {
          en.deathTimer = 4.5;
          en.headshotKilled = false;
        }
        en.telegraphCharge = 0;
        en.attackMode = undefined;
        anyKill = true;
      } else {
        en.state = 'ALERT';
      }
      if (isNacht) {
        onNachtEnemyHit?.({
          enemy: en,
          headshot: false,
          killed: en.hp <= 0,
          damage: splashDmg,
        });
      }
    }
    if (anyHit) {
      c.hitmarker = 1.0;
      if (anyKill) c.hitmarkerKill = true;
      try { ChiptuneAudio.playEnemyHit?.(anyKill); } catch {}
    }
  };

  for (const pr of projectiles) {
    pr.life -= dt;
    if (pr.life <= 0) continue;
    if (pr.owner === 'SPARK') {
      if (pr.kind === 'FIREWALL_WAVE') {
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;
        const gx = Math.floor(pr.x);
        const gy = Math.floor(pr.y);
        if (gx < 0 || gy < 0 || gx >= mw || gy >= mh) continue;
        const tile = curGrid[gy]?.[gx] ?? 1;
        if (tile !== 0 && tile !== 3) {
          spawnSpark(pr.x - pr.vx * dt * 0.5, pr.y - pr.vy * dt * 0.5, pr.z);
          continue;
        }
      }
      nextProjs.push(pr);
      continue;
    }
    const prevX = pr.x;
    const prevY = pr.y;
    const prevZ = pr.z;
    if (pr.portalCd && pr.portalCd > 0) pr.portalCd = Math.max(0, pr.portalCd - dt);
    const fullX = prevX + pr.vx * dt;
    const fullY = prevY + pr.vy * dt;
    const fullZ =
      pr.z !== undefined || pr.vz !== undefined
        ? (prevZ ?? 0.45) + (pr.vz ?? 0) * dt
        : undefined;

    const portalCross =
      sameLayerPortals.length > 0 && (!pr.portalCd || pr.portalCd <= 0)
        ? intersectSameLayerPortalSegment(prevX, prevY, prevZ, fullX, fullY, fullZ, sameLayerPortals, 0.015)
        : null;

    const segments: Array<{
      x0: number;
      y0: number;
      z0: number | undefined;
      x1: number;
      y1: number;
      z1: number | undefined;
    }> = portalCross?.crossed
      ? [
          {
            x0: prevX,
            y0: prevY,
            z0: prevZ,
            x1: portalCross.hitX,
            y1: portalCross.hitY,
            z1: portalCross.hitZ,
          },
          {
            x0: portalCross.exitX,
            y0: portalCross.exitY,
            z0: portalCross.exitZ,
            x1: portalCross.exitX + (fullX - prevX) * (1 - portalCross.t),
            y1: portalCross.exitY + (fullY - prevY) * (1 - portalCross.t),
            z1:
              portalCross.exitZ !== undefined && fullZ !== undefined && prevZ !== undefined
                ? portalCross.exitZ + (fullZ - prevZ) * (1 - portalCross.t)
                : portalCross.exitZ,
          },
        ]
      : [{ x0: prevX, y0: prevY, z0: prevZ, x1: fullX, y1: fullY, z1: fullZ }];

    const curWallH = geo.wallH;
    let hit = false;
    let geoBlocked = false;
    let geoSilent = false;
    let geoSparkX = prevX;
    let geoSparkY = prevY;
    let geoSparkZ = prevZ;

    for (let segIdx = 0; segIdx < segments.length; segIdx++) {
      const seg = segments[segIdx];
      if (segIdx > 0) {
        pr.portalCd = 0.08;
      }
      const segOriginX = seg.x0;
      const segOriginY = seg.y0;
      const segOriginZ = seg.z0;
      let segEndX = seg.x1;
      let segEndY = seg.y1;
      let segEndZ = seg.z1;

      const stepDist = Math.hypot(seg.x1 - seg.x0, seg.y1 - seg.y0);
      const geoSteps = Math.max(1, Math.ceil(stepDist / 0.30));
      let lastSafeX = seg.x0;
      let lastSafeY = seg.y0;
      let lastSafeZ = seg.z0;

      for (let stIdx = 1; stIdx <= geoSteps; stIdx++) {
        const frac = stIdx / geoSteps;
        const sx = seg.x0 + (seg.x1 - seg.x0) * frac;
        const sy = seg.y0 + (seg.y1 - seg.y0) * frac;
        const sz =
          seg.z1 !== undefined ? (seg.z0 ?? seg.z1) + (seg.z1 - (seg.z0 ?? seg.z1)) * frac : undefined;
        const gx = Math.floor(sx);
        const gy = Math.floor(sy);
        if (gx < 0 || gy < 0 || gx >= mw || gy >= mh) {
          segEndX = sx;
          segEndY = sy;
          segEndZ = sz;
          geoBlocked = true;
          geoSilent = true;
          break;
        }
        const tile = curGrid[gy]?.[gx] ?? 1;
        const tileLowH = tile === 1 && curWallH ? (curWallH[gy]?.[gx] ?? 0) : 0;
        const clearsLowBarrier =
          (tile === 15 && (sz ?? 0.5) > 0.34) ||
          (tileLowH > 0 && tileLowH < 1.15 && (sz ?? 0.5) > tileLowH - 0.22);
        if (tile !== 0 && tile !== 3 && !clearsLowBarrier) {
          segEndX = sx;
          segEndY = sy;
          segEndZ = sz;
          geoBlocked = true;
          geoSparkX = lastSafeX;
          geoSparkY = lastSafeY;
          geoSparkZ = lastSafeZ;
          break;
        }
        if (sz !== undefined) {
          const tileFhCover = curFloorH ? (curFloorH[gy]?.[gx] ?? 0) : 0;
          if (pr.owner === 'PLAYER') {
            if (tileFhCover > -5.5 && sz <= tileFhCover + 0.03) {
              segEndX = sx;
              segEndY = sy;
              segEndZ = sz;
              geoBlocked = true;
              geoSparkX = sx;
              geoSparkY = sy;
              geoSparkZ = tileFhCover + 0.08;
              break;
            }
          } else if (tileFhCover > 0.45 && sz <= tileFhCover + 0.10) {
            segEndX = sx;
            segEndY = sy;
            segEndZ = sz;
            geoBlocked = true;
            geoSparkX = lastSafeX;
            geoSparkY = lastSafeY;
            geoSparkZ = sz;
            break;
          }
        }
        lastSafeX = sx;
        lastSafeY = sy;
        lastSafeZ = sz;
      }

      pr.x = segEndX;
      pr.y = segEndY;
      if (segEndZ !== undefined) pr.z = segEndZ;

      if (pr.owner === 'PLAYER') {
        const segDx = segEndX - segOriginX;
        const segDy = segEndY - segOriginY;
        const segLenSq = segDx * segDx + segDy * segDy;

        // Check Surveyor stagger
        if (stalkerEnabled && stalker.active && stalker.phase !== 'DORMANT') {
          const st = stalker;
          const tSt =
            segLenSq > 1e-6
              ? Math.max(0, Math.min(1, ((st.x - segOriginX) * segDx + (st.y - segOriginY) * segDy) / segLenSq))
              : 1;
          const stCx = segOriginX + segDx * tSt;
          const stCy = segOriginY + segDy * tSt;
          const stCz =
            segEndZ !== undefined ? (segOriginZ ?? segEndZ) + (segEndZ - (segOriginZ ?? segEndZ)) * tSt : undefined;
          const stFloorZ = curFloorH ? (curFloorH[Math.floor(st.y)]?.[Math.floor(st.x)] ?? 0) : 0;
          if (
            Math.hypot(st.x - stCx, st.y - stCy) < 0.52 &&
            (stCz === undefined || (stCz >= stFloorZ && stCz <= stFloorZ + 2.95))
          ) {
            if ((c.stalkerStunImmuneTimer ?? 0) > 0) {
              c.hitmarker = 1.0;
              c.hitmarkerKill = false;
              c.hitmarkerCrit = false;
              spawnSpark(stCx, stCy, stCz);
              try { ChiptuneAudio.playEnemyHit?.(false); } catch {}
              showWhisper('SURVEYOR OPTIC SHIELDED // KEEP MOVING', 1300);
            } else {
              c.stalkerStunTimer = 2.4;
              c.stalkerStunImmuneTimer = 4.8;
              st.phase = 'FROZEN';
              st.alertMode = 'LENS';
              st.agitation = Math.min(1, st.agitation + 0.18);
              c.hitmarker = 1.0;
              c.hitmarkerKill = false;
              c.hitmarkerCrit = false;
              spawnSpark(stCx, stCy, stCz);
              try { ChiptuneAudio.playEnemyHit?.(false); } catch {}
              showWhisper('SURVEYOR OPTIC STAGGERED // BREAK LINE OF SIGHT', 1800, 'CRITICAL');
            }
            hit = true;
          }
        }

        if (!hit) {
          for (const en of enemies) {
            if (en.state === 'DEAD' || (en.kind === 'FIREWALL_CORE' && en.hp <= 0)) continue;
            const tEn =
              segLenSq > 1e-6
                ? Math.max(0, Math.min(1, ((en.x - segOriginX) * segDx + (en.y - segOriginY) * segDy) / segLenSq))
                : 1;
            const closestX = segOriginX + segDx * tEn;
            const closestY = segOriginY + segDy * tEn;
            const closestZ =
              segEndZ !== undefined ? (segOriginZ ?? segEndZ) + (segEndZ - (segOriginZ ?? segEndZ)) * tEn : undefined;
            const enFh = curFloorH ? (curFloorH[Math.floor(en.y)]?.[Math.floor(en.x)] ?? 0) : 0;
            const enFloorZ = enFh < -5.5 ? 0 : enFh;
            const hitRadius =
              en.kind === 'FIREWALL_CORE'
                ? 0.88
                : en.kind === 'CONSTRUCT'
                  ? 0.42
                  : en.kind === 'CYBORG_HEAVY'
                    ? 0.46
                    : en.kind === 'CYBORG_HOUND'
                      ? 0.50
                      : en.kind === 'CYBORG_WALKER'
                        ? 0.38
                        : 0.36;
            const hoverZ =
              en.kind === 'CONSTRUCT'
                ? (en.hoverOffset ?? 0.28) + Math.sin(en.animPhase * 2.4) * 0.06
                : en.kind === 'CYBORG_WALKER' || en.kind === 'CYBORG_HOUND' || en.kind === 'CYBORG_HEAVY'
                  ? en.hoverOffset ?? 0
                  : 0;
            const bodyH =
              en.kind === 'FIREWALL_CORE'
                ? 2.45
                : en.kind === 'CONSTRUCT'
                  ? 0.90
                  : en.kind === 'CYBORG_HEAVY'
                    ? 1.38
                    : en.kind === 'CYBORG_HOUND'
                      ? 0.96
                      : en.kind === 'CYBORG_WALKER'
                        ? 1.14
                        : 1.04;
            const minHitZ = enFloorZ + hoverZ - (en.kind === 'CONSTRUCT' ? 0.06 : 0);
            const maxHitZ = minHitZ + bodyH;
            if (
              Math.hypot(en.x - closestX, en.y - closestY) < hitRadius &&
              (closestZ === undefined || (closestZ >= minHitZ && closestZ <= maxHitZ))
            ) {
              const isFwCore = en.kind === 'FIREWALL_CORE';
              const isCyborg =
                en.kind === 'CYBORG_WALKER' || en.kind === 'CYBORG_HOUND' || en.kind === 'CYBORG_HEAVY';
              const headshotOffset =
                en.kind === 'CYBORG_HEAVY'
                  ? 0.96
                  : en.kind === 'CYBORG_HOUND'
                    ? 0.60
                    : 0.78;
              const isHeadshot = isCyborg && closestZ !== undefined && closestZ >= minHitZ + headshotOffset;
              if (isFwCore && (en.shielded || en.invulnerable)) {
                en.hurtFlash = Math.max(en.hurtFlash, 0.42);
                c.hitmarker = 0.4;
                c.hitmarkerKill = false;
                c.hitmarkerCrit = false;
                spawnSpark(closestX, closestY, closestZ);
                try { ChiptuneAudio.playShieldLow?.(); } catch {}
                showWhisper(
                  en.id.startsWith('s09-relay-')
                    ? 'OPTICAL RELAY SHIELDED // NO SECTOR 06 BREACH WARRANT ON RECORD'
                    : en.shielded
                      ? 'SUPRA FIREWALL SHIELDED // PURGE ANTIBODIES FIRST'
                      : 'SUPRA FIREWALL INITIALIZING // ARMOR LOCKED',
                  1600,
                  'CRITICAL'
                );
              } else {
                const baseDmg = pr.damage ?? 1;
                const rawAppliedDmg = isHeadshot ? Math.round(baseDmg * 2.2) : baseDmg;
                const appliedDmg =
                  isNacht && nachtInstaKill && isCyborg
                    ? Math.max(rawAppliedDmg, en.hp)
                    : rawAppliedDmg;
                en.hp = Math.max(0, en.hp - appliedDmg);
                en.hurtFlash = 1.0;
                en.flinch = isFwCore ? 0.65 : 1.0;
                c.hitmarker = 1.0;
                c.hitmarkerKill = en.hp <= 0;
                c.hitmarkerCrit = isHeadshot;
                spawnSpark(closestX, closestY, closestZ, isHeadshot);
                if (!isFwCore) {
                  // Pit-safe & catwalk-safe knockback along bolt vector
                  const kbDist = isCyborg
                    ? en.kind === 'CYBORG_HEAVY'
                      ? 0.05
                      : en.kind === 'CYBORG_HOUND'
                        ? 0.14
                        : 0.20
                    : 0.36;
                  const bLen = Math.hypot(pr.vx, pr.vy) || 1;
                  const kxRaw = en.x + (pr.vx / bLen) * kbDist;
                  const kyRaw = en.y + (pr.vy / bLen) * kbDist;
                  const kCross =
                    sameLayerPortals.length > 0
                      ? tryCrossSameLayerPortal(en.x, en.y, kxRaw, kyRaw, sameLayerPortals)
                      : { x: kxRaw, y: kyRaw, crossed: false, offsetX: 0, offsetY: 0, offsetZ: 0 };
                  const kCurX = kCross.crossed ? en.x + kCross.offsetX : en.x;
                  const kCurY = kCross.crossed ? en.y + kCross.offsetY : en.y;
                  const kgx = Math.floor(kCross.x);
                  const kgy = Math.floor(kCross.y);
                  const catwalkOk =
                    !isCyborg ||
                    ((curGrid[kgy]?.[kgx] ?? 1) === 0 && (!curFloorH || (curFloorH[kgy]?.[kgx] ?? 0) >= -1.0));
                  const kSafe =
                    catwalkOk &&
                    (en.kind === 'CONSTRUCT'
                      ? isConstructStepSafe(kCross.x, kCross.y, en.id, kCurX, kCurY)
                      : isSpecimenStepSafe(kCross.x, kCross.y, en.id, kCurX, kCurY));
                  if (kSafe) {
                    en.x = kCross.x;
                    en.y = kCross.y;
                  }
                }
                if (isNacht) {
                  onNachtEnemyHit?.({
                    enemy: en,
                    headshot: isHeadshot,
                    killed: en.hp <= 0,
                    damage: appliedDmg,
                  });
                }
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
                const isS09Relay = en.id.startsWith('s09-relay-');
                if (en.kind !== 'FIREWALL_CORE' || isS09Relay) {
                  en.state = 'DEAD';
                }
                if (isCyborg) {
                  en.deathTimer = 4.5;
                  en.headshotKilled = isHeadshot;
                }
                en.telegraphCharge = 0;
                en.attackMode = undefined;
                try {
                  if (isHeadshot) ChiptuneAudio.playHeadshotHit?.(true);
                  else ChiptuneAudio.playEnemyHit?.(true);
                } catch {}
                if (isNacht) {
                  if (en.kind === 'CYBORG_HEAVY') {
                    showWhisper(
                      isHeadshot ? 'HEAVY CYBORG SCRAPPED // HEADSHOT' : 'HEAVY CYBORG SCRAPPED',
                      1400,
                      'CRITICAL'
                    );
                  }
                } else {
                  showWhisper(
                    isS09Relay
                      ? 'OPTICAL RELAY SHATTERED'
                      : en.kind === 'CONSTRUCT'
                        ? 'CONSTRUCT CHASSIS DISCHARGED'
                        : 'SPECIMEN NEUTRALIZED',
                    1400,
                    isS09Relay ? 'CRITICAL' : 'DEFAULT'
                  );
                }
              } else {
                en.state = 'ALERT';
                try {
                  if (isHeadshot) ChiptuneAudio.playHeadshotHit?.(false);
                  else ChiptuneAudio.playEnemyHit?.(false);
                } catch {}
              }
              if (pr.kind === 'EDISON_EMP') detonateEdisonEmp(closestX, closestY, closestZ, pr.damage ?? 1.35, en.id);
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

      if (hit || geoBlocked) break;
    }
    if (!hit) {
      if (geoBlocked) {
        if (!geoSilent) {
          spawnSpark(geoSparkX, geoSparkY, geoSparkZ);
          if (pr.kind === 'EDISON_EMP') detonateEdisonEmp(geoSparkX, geoSparkY, geoSparkZ, pr.damage ?? 1.35);
        }
      } else {
        nextProjs.push(pr);
      }
    }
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
  portalSwaps?: MegaPortalSwap[];
  activeLayerId?: string;
  isNacht: boolean;
  nachtSession: NachtSessionState;
  combatActive: boolean;
  aiFrozen: boolean;
  hasLineOfSight: MegaLosFn;
  coopTargets?: Array<{ id: string; x: number; y: number; downed?: boolean }>;
  localDowned?: boolean;
  onRemotePlayerHit?: (targetId: string, damage: number, fromX: number, fromY: number) => void;
}): { dirtyPrompt: boolean } {
  const {
    dt,
    cam,
    geo,
    combat: c,
    enemies,
    enemyAi,
    projectiles,
    portalSwaps,
    activeLayerId,
    isNacht,
    nachtSession,
    combatActive,
    aiFrozen,
    hasLineOfSight,
  } = params;

  const sameLayerPortals = filterSameLayerPortals(portalSwaps, activeLayerId);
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
  } = makeNavHelpers(geo, enemies, sameLayerPortals);

  let dirtyPrompt = false;

  for (const en of enemies) {
    en.animPhase += dt * (en.state === 'ALERT' || en.state === 'TELEGRAPH' ? 2.6 : 1.0);
    en.hurtFlash = Math.max(0, en.hurtFlash - dt * 4.5);
    en.flinch = Math.max(0, (en.flinch ?? 0) - dt * 5.0);

    if (en.kind === 'FIREWALL_CORE') {
      if (en.hurtFlash > 0) en.hurtFlash = Math.max(0, en.hurtFlash - dt * 4.2);
      if (en.flinch && en.flinch > 0) en.flinch = Math.max(0, en.flinch - dt * 5.0);
      en.animPhase += dt * (en.shielded ? 5.2 : 1.8);
      continue;
    }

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

    const camTgt = resolvePortalTarget(
      en.x,
      en.y,
      cam.x,
      cam.y,
      curGrid,
      sameLayerPortals,
      params.wrapAround,
      mw,
      mh,
      hasLineOfSight
    );
    const dx = camTgt.dx;
    const dy = camTgt.dy;
    const dist = camTgt.dist;
    const sightRange = en.kind === 'CONSTRUCT' ? 18.5 : 16.0;
    const canSee = dist < sightRange && camTgt.los;

    ai.attackCd = Math.max(0, ai.attackCd - dt);
    ai.strafeSwapTimer -= dt;
    if (ai.strafeSwapTimer <= 0) {
      ai.strafeDir *= -1;
      ai.strafeSwapTimer = 1.6 + Math.random() * 1.2;
    }

    const timer = (c.enemyTimers[en.id] ?? 0) - dt;
    if (isNacht) {
      let targetX = cam.x;
      let targetY = cam.y;
      let targetDist = dist;
      let targetLos = camTgt.los;
      let remoteTargetId: string | null = null;
      const coopList = params.coopTargets;
      if (coopList && coopList.length > 0) {
        let bestDist = params.localDowned ? Infinity : dist;
        for (const ct of coopList) {
          if (ct.downed) continue;
          const rt = resolvePortalTarget(
            en.x,
            en.y,
            ct.x,
            ct.y,
            curGrid,
            sameLayerPortals,
            params.wrapAround,
            mw,
            mh,
            hasLineOfSight
          );
          if (rt.dist < bestDist) {
            bestDist = rt.dist;
            targetX = ct.x;
            targetY = ct.y;
            targetDist = rt.dist;
            targetLos = rt.los;
            remoteTargetId = ct.id;
          }
        }
      }
      const combatForAi = remoteTargetId
        ? {
            hp: 100,
            shield: 0,
            hpRegenDelay: 0,
            hpRegenerating: false,
            hurtFlash: 0,
            hurtDirAngle: null as number | null,
            hurtDirTimer: 0,
            enemyTimers: c.enemyTimers,
          }
        : c;
      const stepRes = stepNachtEnemyAi({
        session: nachtSession,
        enemy: en,
        enemies,
        dt,
        timer,
        dist: targetDist,
        hasLos: targetLos,
        camX: targetX,
        camY: targetY,
        curGrid,
        curFloorH,
        mw,
        mh,
        geo,
        combat: combatForAi,
        sameLayerPortals,
      });
      if (remoteTargetId && combatForAi.hp < 100) {
        params.onRemotePlayerHit?.(remoteTargetId, Math.round(100 - combatForAi.hp), en.x, en.y);
      }
      if (stepRes.dirtyPrompt) dirtyPrompt = true;
      try {
        if (stepRes.playClunk) ChiptuneAudio.playBulkheadClunk?.();
        if (stepRes.attackSfxKind) ChiptuneAudio.playCyborgAttack?.(stepRes.attackSfxKind);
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
            const postTgt = resolvePortalTarget(
              en.x,
              en.y,
              cam.x,
              cam.y,
              curGrid,
              sameLayerPortals,
              params.wrapAround,
              mw,
              mh,
              hasLineOfSight
            );
            if (postTgt.dist <= 2.15 && postTgt.los) {
              applyPlayerDamage(c, 20, cam.x - postTgt.dx, cam.y - postTgt.dy, cam.x, cam.y, 1.0, 0.72);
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
              const spXRaw = en.x + (dx / dist) * 0.42;
              const spYRaw = en.y + (dy / dist) * 0.42;
              const spCross =
                sameLayerPortals.length > 0
                  ? tryCrossSameLayerPortal(en.x, en.y, spXRaw, spYRaw, sameLayerPortals, 0.015)
                  : { x: spXRaw, y: spYRaw, crossed: false, offsetX: 0, offsetY: 0, offsetZ: 0 };
              projectiles.push({
                id: `eb-${performance.now()}-${Math.random()}`,
                owner: 'ENEMY',
                kind: 'SPECIMEN_BILE',
                damage: 12,
                x: spCross.x,
                y: spCross.y,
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
        const moveTgt = canSee
          ? camTgt
          : resolvePortalTarget(
              en.x,
              en.y,
              ai.lastSeenX,
              ai.lastSeenY,
              curGrid,
              sameLayerPortals,
              params.wrapAround,
              mw,
              mh,
              hasLineOfSight
            );
        const tx = moveTgt.tx;
        const ty = moveTgt.ty;
        const tdx = moveTgt.dx;
        const tdy = moveTgt.dy;
        const tDist = moveTgt.dist;

        if (!canSee || dist > 1.35) {
          let moveDx = tdx;
          let moveDy = tdy;
          if (tDist > 0.4) {
            const directClear = moveTgt.viaPortal || isDirectSegmentClearForSpecimen(en.x, en.y, tx, ty);
            if (directClear) {
              if (canSee && dist > 4.2 && !moveTgt.viaPortal) {
                const baseAng = Math.atan2(tdy, tdx) + ai.strafeDir * 0.22;
                moveDx = Math.cos(baseAng);
                moveDy = Math.sin(baseAng);
              }
            } else {
              const wp = findSpecimenNextWaypoint(en.x, en.y, ai.lastSeenX, ai.lastSeenY);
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
        const memTgt = resolvePortalTarget(
          en.x,
          en.y,
          ai.lastSeenX,
          ai.lastSeenY,
          curGrid,
          sameLayerPortals,
          params.wrapAround,
          mw,
          mh,
          hasLineOfSight
        );
        if (memTgt.dist > 0.6) {
          let moveDx = memTgt.dx;
          let moveDy = memTgt.dy;
          if (!memTgt.viaPortal && !memTgt.los) {
            const wp = findSpecimenNextWaypoint(en.x, en.y, ai.lastSeenX, ai.lastSeenY);
            moveDx = wp.x - en.x;
            moveDy = wp.y - en.y;
          }
          steerEnemy(en, moveDx, moveDy, 1.65 * dt, isConstructStepSafe, ai.strafeDir);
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
              const obXRaw = en.x + fx * 0.45;
              const obYRaw = en.y + fy * 0.45;
              const obCross =
                sameLayerPortals.length > 0
                  ? tryCrossSameLayerPortal(en.x, en.y, obXRaw, obYRaw, sameLayerPortals, 0.015)
                  : { x: obXRaw, y: obYRaw, crossed: false, offsetX: 0, offsetY: 0, offsetZ: 0 };
              projectiles.push({
                id: `eo-${performance.now()}-${Math.random()}`,
                owner: 'ENEMY',
                kind: 'CONSTRUCT_ORB',
                damage: 14,
                x: obCross.x,
                y: obCross.y,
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
