import {
  NACHT_BARRIER_DEFS,
  NACHT_DOOR_DEFS,
  NACHT_MYSTERY_BOX_POS,
  NACHT_WALLBUY_DEFS,
  type MegaBreachBarrierDef,
  type MegaPortalSwap,
  type NachtDoorDef,
  type NachtWallBuyDef,
} from '../data/dungeonLayouts';
import type { FpsMegaEnemy } from './fpsRenderer';
import { findPortalAwareNextWaypoint, tryCrossSameLayerPortal } from './megaCombat';

export interface NachtBarrierState extends MegaBreachBarrierDef {
  planks: number;
}

export interface NachtDoorState extends NachtDoorDef {
  unlocked: boolean;
}

export interface NachtEnemyMeta {
  barrierIdx: number;
  phase: 'APPROACH' | 'BREACH' | 'ENTER' | 'CHASE';
  swingTimer: number;
}

export interface NachtSessionState {
  barriers: NachtBarrierState[];
  doors: NachtDoorState[];
  unlockedZones: Record<'SPAWN' | 'HELP_ROOM' | 'UPSTAIRS', boolean>;
  enemyMeta: Record<string, NachtEnemyMeta>;
}

export interface NachtGridLike {
  grid?: number[][];
  wallH?: number[][];
  floorH?: number[][];
}

export function createEmptyNachtSession(): NachtSessionState {
  return {
    barriers: [],
    doors: [],
    unlockedZones: { SPAWN: true, HELP_ROOM: false, UPSTAIRS: false },
    enemyMeta: {},
  };
}

export function syncNachtBarrierTile(
  geo: NachtGridLike | null | undefined,
  b: { x: number; y: number; planks: number; maxPlanks: number }
): void {
  if (!geo?.grid?.[b.y]) return;
  geo.grid[b.y][b.x] = 15;
  if (geo.wallH?.[b.y]) {
    geo.wallH[b.y][b.x] = Math.max(0, Math.min(b.maxPlanks, b.planks));
  }
}

export function syncNachtDoorTiles(
  geo: NachtGridLike | null | undefined,
  d: { tiles: Array<{ x: number; y: number }>; unlocked: boolean }
): void {
  if (!geo?.grid) return;
  for (const t of d.tiles) {
    if (geo.grid[t.y]) {
      geo.grid[t.y][t.x] = d.unlocked ? 0 : 16;
    }
  }
}

export function seedNachtSession(geo: NachtGridLike | null | undefined): {
  session: NachtSessionState;
  enemies: FpsMegaEnemy[];
} {
  const barriers: NachtBarrierState[] = NACHT_BARRIER_DEFS.map((d) => ({
    ...d,
    planks: d.maxPlanks,
  }));
  for (const b of barriers) {
    syncNachtBarrierTile(geo, b);
  }

  const doors: NachtDoorState[] = NACHT_DOOR_DEFS.map((d) => ({
    ...d,
    unlocked: false,
  }));
  for (const d of doors) {
    syncNachtDoorTiles(geo, d);
  }

  const enemies: FpsMegaEnemy[] = [];
  const enemyMeta: Record<string, NachtEnemyMeta> = {};

  // Step 1 verification: seed walkers on currently unlocked 1F Spawn Hall breach windows
  barriers.forEach((b, bi) => {
    if (b.zone !== 'SPAWN') return;
    const eid = `nacht-walker-${bi}`;
    enemies.push({
      id: eid,
      kind: 'SPECIMEN',
      x: b.spawnX,
      y: b.spawnY,
      hp: 3,
      maxHp: 3,
      state: 'IDLE',
      hurtFlash: 0,
      flinch: 0,
      telegraphCharge: 0,
      animPhase: bi * 0.65,
    });
    enemyMeta[eid] = {
      barrierIdx: bi,
      phase: 'APPROACH',
      swingTimer: 0.8 + bi * 0.2,
    };
  });

  return {
    session: {
      barriers,
      doors,
      unlockedZones: { SPAWN: true, HELP_ROOM: false, UPSTAIRS: false },
      enemyMeta,
    },
    enemies,
  };
}

export function unlockNachtDoor(
  session: NachtSessionState,
  doorId: string,
  geo: NachtGridLike | null | undefined,
  existingEnemies: FpsMegaEnemy[]
): {
  door: NachtDoorState | null;
  newlyUnlockedZone: 'HELP_ROOM' | 'UPSTAIRS' | null;
  spawnedEnemies: FpsMegaEnemy[];
} {
  const door = session.doors.find((d) => d.id === doorId) ?? null;
  if (!door || door.unlocked) {
    return { door: null, newlyUnlockedZone: null, spawnedEnemies: [] };
  }

  door.unlocked = true;
  syncNachtDoorTiles(geo, door);

  const wasZoneUnlocked = session.unlockedZones[door.unlocksZone];
  session.unlockedZones[door.unlocksZone] = true;
  const newlyUnlockedZone = wasZoneUnlocked ? null : door.unlocksZone;
  const spawnedEnemies: FpsMegaEnemy[] = [];

  if (newlyUnlockedZone) {
    session.barriers.forEach((b, bi) => {
      if (b.zone !== newlyUnlockedZone) return;
      const eid = `nacht-walker-${bi}`;
      const alreadyAlive = existingEnemies.some((e) => e.id === eid && e.state !== 'DEAD');
      if (alreadyAlive) return;
      const en: FpsMegaEnemy = {
        id: eid,
        kind: 'SPECIMEN',
        x: b.spawnX,
        y: b.spawnY,
        hp: 3,
        maxHp: 3,
        state: 'ALERT',
        hurtFlash: 0,
        flinch: 0,
        telegraphCharge: 0,
        animPhase: bi * 0.65,
      };
      spawnedEnemies.push(en);
      session.enemyMeta[eid] = {
        barrierIdx: bi,
        phase: 'APPROACH',
        swingTimer: 0.8 + (bi % 4) * 0.2,
      };
    });
  }

  return { door, newlyUnlockedZone, spawnedEnemies };
}

export function isBlockedByNachtBarrier(
  session: NachtSessionState,
  cx: number,
  cy: number,
  playerRadius: number,
  circleIntersectsBox: (
    cx: number,
    cy: number,
    r: number,
    minX: number,
    minY: number,
    maxX: number,
    maxY: number
  ) => boolean
): boolean {
  for (const b of session.barriers) {
    if (circleIntersectsBox(cx, cy, playerRadius, b.x, b.y, b.x + 1, b.y + 1)) {
      return true;
    }
  }
  return false;
}

export function repairNachtBarrier(
  session: NachtSessionState,
  barrierIdx: number,
  geo: NachtGridLike | null | undefined,
  enemies: FpsMegaEnemy[]
): boolean {
  const b = session.barriers[barrierIdx];
  if (!b || b.planks >= b.maxPlanks) return false;

  b.planks = Math.min(b.maxPlanks, b.planks + 1);
  syncNachtBarrierTile(geo, b);

  for (const en of enemies) {
    if (en.state === 'DEAD') continue;
    if (Math.hypot(en.x - (b.x + 0.5), en.y - (b.y + 0.5)) < 0.72) {
      en.x = b.outX;
      en.y = b.outY;
      const m = session.enemyMeta[en.id];
      if (m) {
        m.phase = 'BREACH';
        m.swingTimer = 1.25;
      }
    }
  }

  return true;
}

export interface NachtEnemyStepResult {
  dirtyPrompt: boolean;
  playClunk: boolean;
  playHurt: boolean;
  playShieldLow: boolean;
}

export function stepNachtEnemyAi(params: {
  session: NachtSessionState;
  enemy: FpsMegaEnemy;
  dt: number;
  timer: number;
  dist: number;
  hasLos?: boolean;
  camX: number;
  camY: number;
  curGrid: number[][];
  curFloorH?: number[][];
  mw: number;
  mh: number;
  geo: NachtGridLike | null | undefined;
  sameLayerPortals?: MegaPortalSwap[];
  combat: {
    hp: number;
    shield: number;
    hpRegenDelay: number;
    hpRegenerating: boolean;
    hurtFlash: number;
    hurtDirAngle: number | null;
    hurtDirTimer: number;
    enemyTimers: Record<string, number>;
  };
}): NachtEnemyStepResult {
  const {
    session,
    enemy: en,
    dt,
    timer,
    dist,
    hasLos,
    camX,
    camY,
    curGrid,
    curFloorH,
    mw,
    mh,
    geo,
    sameLayerPortals = [],
    combat: c,
  } = params;
  const result: NachtEnemyStepResult = {
    dirtyPrompt: false,
    playClunk: false,
    playHurt: false,
    playShieldLow: false,
  };

  if (en.state === 'IDLE') en.state = 'ALERT';
  const meta = session.enemyMeta[en.id];
  const barrier = meta ? session.barriers[meta.barrierIdx] : null;

  const isCellOk = (px: number, py: number, door?: { x: number; y: number }) => {
    const gx = Math.floor(px);
    const gy = Math.floor(py);
    if (gx <= 0 || gy <= 0 || gx >= mw - 1 || gy >= mh - 1) return false;
    if (door && gx === door.x && gy === door.y) return true;
    if (curGrid[gy]?.[gx] !== 0) return false;
    if (curFloorH && (curFloorH[gy]?.[gx] ?? 0) <= -5.0) return false;
    return true;
  };

  const stepSlide = (
    tx: number,
    ty: number,
    speed: number,
    door?: { x: number; y: number },
    allowPortal = false
  ) => {
    const vx = tx - en.x;
    const vy = ty - en.y;
    const d = Math.hypot(vx, vy);
    if (d < 0.02 || speed <= 0) return;

    const tryMove = (candX: number, candY: number): boolean => {
      if (allowPortal && sameLayerPortals.length > 0) {
        const cross = tryCrossSameLayerPortal(en.x, en.y, candX, candY, sameLayerPortals);
        if (isCellOk(cross.x, cross.y, door)) {
          en.x = cross.x;
          en.y = cross.y;
          return true;
        }
        return false;
      }
      if (isCellOk(candX, candY, door)) {
        en.x = candX;
        en.y = candY;
        return true;
      }
      return false;
    };

    const baseAng = Math.atan2(vy, vx);
    for (const angOff of [0, 0.42, -0.42, 0.85, -0.85]) {
      const a = baseAng + angOff;
      if (tryMove(en.x + Math.cos(a) * speed, en.y + Math.sin(a) * speed)) {
        return;
      }
    }
    const mx = (vx / d) * speed;
    const my = (vy / d) * speed;
    if (tryMove(en.x + mx, en.y)) return;
    tryMove(en.x, en.y + my);
  };

  const isDirectClear = (x0: number, y0: number, x1: number, y1: number): boolean => {
    const dxS = x1 - x0;
    const dyS = y1 - y0;
    const distS = Math.hypot(dxS, dyS);
    if (distS < 0.25) return true;
    const steps = Math.ceil(distS * 3);
    for (let s = 1; s <= steps; s++) {
      const f = s / steps;
      const sx = x0 + dxS * f;
      const sy = y0 + dyS * f;
      if (!isCellOk(sx, sy)) return false;
    }
    return true;
  };

  if (meta && barrier && meta.phase !== 'CHASE') {
    if (meta.phase === 'APPROACH') {
      if (Math.hypot(barrier.outX - en.x, barrier.outY - en.y) > 0.34) {
        stepSlide(barrier.outX, barrier.outY, 1.48 * dt);
      } else {
        meta.phase = 'BREACH';
        meta.swingTimer = Math.min(meta.swingTimer, 0.75);
      }
    } else if (meta.phase === 'BREACH') {
      if (barrier.planks > 0) {
        meta.swingTimer -= dt;
        if (meta.swingTimer <= 0) {
          meta.swingTimer = 1.45;
          barrier.planks = Math.max(0, barrier.planks - 1);
          syncNachtBarrierTile(geo, barrier);
          en.animPhase += 1.4;
          result.dirtyPrompt = true;
          result.playClunk = true;
        }
      } else {
        meta.phase = 'ENTER';
      }
    } else if (meta.phase === 'ENTER') {
      if (barrier.planks > 0) {
        meta.phase = 'BREACH';
      } else if (Math.hypot(barrier.inX - en.x, barrier.inY - en.y) > 0.32) {
        stepSlide(barrier.inX, barrier.inY, 1.65 * dt, { x: barrier.x, y: barrier.y });
      } else {
        meta.phase = 'CHASE';
      }
    }
  } else {
    const canMelee = (hasLos ?? true) && dist <= 1.24;
    if (!canMelee) {
      const sameFloorHalf = (en.x < 32) === (camX < 32);
      const wp =
        sameFloorHalf && isDirectClear(en.x, en.y, camX, camY)
          ? { x: camX, y: camY }
          : findPortalAwareNextWaypoint(en.x, en.y, camX, camY, curGrid, curFloorH, sameLayerPortals);
      stepSlide(wp.x, wp.y, 1.92 * dt, undefined, true);
    } else if (timer <= 0) {
      c.enemyTimers[en.id] = 1.25;
      const prevShield = c.shield;
      const prevHp = c.hp;
      const dmg = 18;
      const absorb = Math.min(c.shield, dmg);
      c.shield = Math.max(0, c.shield - absorb);
      const overflow = dmg - absorb;
      if (overflow > 0) c.hp = Math.max(0, c.hp - overflow);
      c.hpRegenDelay = 4.2;
      c.hpRegenerating = false;
      c.hurtFlash = overflow > 0 ? 1.0 : 0.68;
      c.hurtDirAngle = Math.atan2(en.y - camY, en.x - camX);
      c.hurtDirTimer = 1.0;
      result.playHurt = true;
      if ((prevShield > 0 && c.shield <= 0) || (c.hp > 0 && c.hp <= 35 && prevHp > 35)) {
        result.playShieldLow = true;
      }
    }
  }

  if (timer > 0) c.enemyTimers[en.id] = timer;
  return result;
}

export function getNachtTerminalPrompt(
  termId: string,
  _rangeArmed: boolean
): { subtitle: string; verb: string } | null {
  if (termId === 'term-nacht-respawn') {
    return {
      subtitle: 'OUTPOST CONSOLE // WAVE RESET',
      verb: 'RESET OUTPOST',
    };
  }
  return null;
}

export type NachtInteractTargetMatch =
  | {
      kind: 'BARRIER';
      id: string;
      title: string;
      subtitle: string;
      verb: string;
      barrierIdx: number;
    }
  | {
      kind: 'NACHT_DOOR';
      id: string;
      title: string;
      subtitle: string;
      verb: string;
      doorId: string;
    }
  | {
      kind: 'NACHT_WALLBUY';
      id: string;
      title: string;
      subtitle: string;
      verb: string;
      wallBuy: NachtWallBuyDef;
    }
  | {
      kind: 'NACHT_BOX';
      id: string;
      title: string;
      subtitle: string;
      verb: string;
    };

export function findNachtBarrierTarget(
  session: NachtSessionState,
  camX: number,
  camY: number,
  dirX: number,
  dirY: number,
  bestScore: number
): {
  score: number;
  target: Extract<NachtInteractTargetMatch, { kind: 'BARRIER' }>;
} | null {
  let score = bestScore;
  let match: Extract<NachtInteractTargetMatch, { kind: 'BARRIER' }> | null = null;

  session.barriers.forEach((b, bi) => {
    if (b.planks >= b.maxPlanks) return;
    const bDx = b.x + 0.5 - camX;
    const bDy = b.y + 0.5 - camY;
    const bDist = Math.hypot(bDx, bDy);
    if (bDist < 2.05) {
      const dot = (bDx * dirX + bDy * dirY) / Math.max(0.01, bDist);
      if (dot > 0.28 && bDist < score) {
        score = bDist;
        match = {
          kind: 'BARRIER',
          id: `${b.id}-${b.planks}`,
          title: `${b.label} [${b.planks}/${b.maxPlanks}]`,
          subtitle: b.planks === 0 ? 'BREACHED PERIMETER' : 'DAMAGED BARRICADE',
          verb: 'REINFORCE BARRIER',
          barrierIdx: bi,
        };
      }
    }
  });

  return match ? { score, target: match } : null;
}

export function findNachtInteractTarget(
  session: NachtSessionState,
  camX: number,
  camY: number,
  dirX: number,
  dirY: number,
  bestScore: number
): {
  score: number;
  target: NachtInteractTargetMatch;
} | null {
  let score = bestScore;
  let best: NachtInteractTargetMatch | null = null;

  const barrierHit = findNachtBarrierTarget(session, camX, camY, dirX, dirY, score);
  if (barrierHit) {
    score = barrierHit.score;
    best = barrierHit.target;
  }

  for (const door of session.doors) {
    if (door.unlocked) continue;
    let minTileDist = Infinity;
    let bestTileDot = -1;
    for (const t of door.tiles) {
      const dx = t.x + 0.5 - camX;
      const dy = t.y + 0.5 - camY;
      const d = Math.hypot(dx, dy);
      const dot = (dx * dirX + dy * dirY) / Math.max(0.01, d);
      if (d < minTileDist) {
        minTileDist = d;
        bestTileDot = dot;
      }
    }
    if (minTileDist < 2.30 && bestTileDot > 0.28 && minTileDist < score) {
      score = minTileDist;
      best = {
        kind: 'NACHT_DOOR',
        id: door.id,
        title: `${door.label} [${door.cost} PTS]`,
        subtitle: `QUARANTINE ${door.kind} // ZONE: ${door.unlocksZone.replace('_', ' ')}`,
        verb: door.kind === 'DOOR' ? 'CLEAR BLAST DOOR' : 'CLEAR DEBRIS',
        doorId: door.id,
      };
    }
  }

  const curFloor: 1 | 2 = camX < 32 ? 1 : 2;
  for (const wb of NACHT_WALLBUY_DEFS) {
    if (wb.floor !== curFloor) continue;
    const dx = wb.x + 0.5 - camX;
    const dy = wb.y + 0.5 - camY;
    const d = Math.hypot(dx, dy);
    if (d < 2.15) {
      const dot = (dx * dirX + dy * dirY) / Math.max(0.01, d);
      if (dot > 0.28 && d < score) {
        score = d;
        best = {
          kind: 'NACHT_WALLBUY',
          id: wb.id,
          title: `${wb.label} [${wb.cost} PTS]`,
          subtitle: 'WALL BUY // CYBER ARMS',
          verb: `EQUIP ${wb.label}`,
          wallBuy: wb,
        };
      }
    }
  }

  if (curFloor === NACHT_MYSTERY_BOX_POS.floor) {
    const dx = NACHT_MYSTERY_BOX_POS.x + 0.5 - camX;
    const dy = NACHT_MYSTERY_BOX_POS.y + 0.5 - camY;
    const d = Math.hypot(dx, dy);
    if (d < 2.35) {
      const dot = (dx * dirX + dy * dirY) / Math.max(0.01, d);
      if (dot > 0.28 && d < score) {
        score = d;
        best = {
          kind: 'NACHT_BOX',
          id: 'nacht-mystery-box',
          title: 'MYSTERY BOX [950 PTS]',
          subtitle: 'QUARANTINE CACHE // RANDOM ARMAMENT',
          verb: 'INSPECT MYSTERY BOX',
        };
      }
    }
  }

  return best ? { score, target: best } : null;
}
