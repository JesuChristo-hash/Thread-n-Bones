import { NACHT_BARRIER_DEFS, type MegaBreachBarrierDef } from '../data/dungeonLayouts';
import type { FpsMegaEnemy } from './fpsRenderer';

export interface NachtBarrierState extends MegaBreachBarrierDef {
  planks: number;
}

export interface NachtEnemyMeta {
  barrierIdx: number;
  phase: 'APPROACH' | 'BREACH' | 'ENTER' | 'CHASE';
  swingTimer: number;
}

export interface NachtSessionState {
  barriers: NachtBarrierState[];
  enemyMeta: Record<string, NachtEnemyMeta>;
}

export interface NachtGridLike {
  grid?: number[][];
  wallH?: number[][];
}

export function createEmptyNachtSession(): NachtSessionState {
  return {
    barriers: [],
    enemyMeta: {},
  };
}

export function syncNachtBarrierTile(
  geo: NachtGridLike | null | undefined,
  b: { x: number; y: number; planks: number; maxPlanks: number }
): void {
  if (!geo?.grid?.[b.y]) return;
  if (b.planks > 0) {
    geo.grid[b.y][b.x] = 1;
    if (geo.wallH?.[b.y]) {
      geo.wallH[b.y][b.x] = 0.24 + (b.planks / Math.max(1, b.maxPlanks)) * 0.68;
    }
  } else {
    geo.grid[b.y][b.x] = 0;
    if (geo.wallH?.[b.y]) {
      geo.wallH[b.y][b.x] = 0;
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

  const enemies: FpsMegaEnemy[] = [];
  const enemyMeta: Record<string, NachtEnemyMeta> = {};

  barriers.forEach((b, bi) => {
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
    session: { barriers, enemyMeta },
    enemies,
  };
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
  camX: number;
  camY: number;
  curGrid: number[][];
  mw: number;
  mh: number;
  geo: NachtGridLike | null | undefined;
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
  const { session, enemy: en, dt, timer, dist, camX, camY, curGrid, mw, mh, geo, combat: c } = params;
  const result: NachtEnemyStepResult = {
    dirtyPrompt: false,
    playClunk: false,
    playHurt: false,
    playShieldLow: false,
  };

  if (en.state === 'IDLE') en.state = 'ALERT';
  const meta = session.enemyMeta[en.id];
  const barrier = meta ? session.barriers[meta.barrierIdx] : null;

  const stepSlide = (tx: number, ty: number, speed: number, door?: { x: number; y: number }) => {
    const vx = tx - en.x;
    const vy = ty - en.y;
    const d = Math.hypot(vx, vy);
    if (d < 0.02) return;
    const mx = (vx / d) * speed;
    const my = (vy / d) * speed;
    const ok = (px: number, py: number) => {
      const gx = Math.floor(px);
      const gy = Math.floor(py);
      if (gx <= 0 || gy <= 0 || gx >= mw - 1 || gy >= mh - 1) return false;
      if (door && gx === door.x && gy === door.y) return true;
      return curGrid[gy]?.[gx] === 0;
    };
    if (ok(en.x + mx, en.y + my)) {
      en.x += mx;
      en.y += my;
    } else if (ok(en.x + mx, en.y)) {
      en.x += mx;
    } else if (ok(en.x, en.y + my)) {
      en.y += my;
    }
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
  } else if (dist > 1.24) {
    stepSlide(camX, camY, 1.92 * dt);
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

  if (timer > 0) c.enemyTimers[en.id] = timer;
  return result;
}

export function getNachtTerminalPrompt(
  termId: string,
  rangeArmed: boolean
): { subtitle: string; verb: string } | null {
  if (termId === 'term-nacht-lance') {
    return {
      subtitle: 'WALL MOUNT // ARC-LANCE',
      verb: rangeArmed ? 'STOW ARC-LANCE' : 'EQUIP ARC-LANCE',
    };
  }
  if (termId === 'term-nacht-respawn') {
    return {
      subtitle: 'BUNKER CONSOLE // WAVE RESET',
      verb: 'RESET TARGETS',
    };
  }
  return null;
}

export function findNachtBarrierTarget(
  session: NachtSessionState,
  camX: number,
  camY: number,
  dirX: number,
  dirY: number,
  bestScore: number
): {
  score: number;
  target: {
    kind: 'BARRIER';
    id: string;
    title: string;
    subtitle: string;
    verb: string;
    barrierIdx: number;
  };
} | null {
  let score = bestScore;
  let match: {
    kind: 'BARRIER';
    id: string;
    title: string;
    subtitle: string;
    verb: string;
    barrierIdx: number;
  } | null = null;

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
