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
import {
  findPortalAwareNextWaypoint,
  tryCrossSameLayerPortal,
  type MegaEnemyAiState,
} from './megaCombat';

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
  meleeWindup: number;
  speedMult: number;
  stuckTimer: number;
  lastX: number;
  lastY: number;
}

export type NachtWavePhase = 'INTRO' | 'ACTIVE' | 'INTERMISSION' | 'GAME_OVER';

export interface NachtSessionState {
  barriers: NachtBarrierState[];
  doors: NachtDoorState[];
  unlockedZones: Record<'SPAWN' | 'HELP_ROOM' | 'UPSTAIRS', boolean>;
  enemyMeta: Record<string, NachtEnemyMeta>;
  round: number;
  wavePhase: NachtWavePhase;
  phaseTimer: number;
  isHoundWave: boolean;
  remainingToSpawn: number;
  totalInRound: number;
  spawnTimer: number;
  nextSpawnSeq: number;
  kills: number;
  headshots: number;
  barriersRepaired: number;
  bestRound: number;
  bannerText: string;
  bannerSub: string;
  bannerTimer: number;
  bannerTone: 'NORMAL' | 'HOUND' | 'CLEAR';
}

export interface NachtGridLike {
  grid?: number[][];
  wallH?: number[][];
  floorH?: number[][];
}

export const NACHT_BEST_ROUND_KEY = 'tnb_nacht_best_round';

export function readNachtBestRound(): number {
  try {
    if (typeof localStorage === 'undefined') return 1;
    const raw = localStorage.getItem(NACHT_BEST_ROUND_KEY);
    const parsed = raw ? parseInt(raw, 10) : 1;
    return Number.isFinite(parsed) && parsed >= 1 ? parsed : 1;
  } catch {
    return 1;
  }
}

export function saveNachtBestRound(round: number): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const prev = readNachtBestRound();
    if (round > prev) {
      localStorage.setItem(NACHT_BEST_ROUND_KEY, String(Math.floor(round)));
    }
  } catch {}
}

export function formatNachtRoundBadge(round: number): string {
  const r = Math.max(1, Math.floor(round));
  if (r <= 5) return ['I', 'II', 'III', 'IV', 'V'][r - 1];
  return String(r).padStart(2, '0');
}

export interface NachtWaveConfig {
  isHoundWave: boolean;
  walkerHp: number;
  houndHp: number;
  heavyHp: number;
  total: number;
  maxConcurrent: number;
  spawnInterval: number;
  walkerSpeedTier: 'WALKER' | 'RUNNER' | 'SPRINTER';
  walkerBaseSpeed: number;
}

export function computeNachtWaveConfig(round: number): NachtWaveConfig {
  const r = Math.max(1, Math.floor(round));
  const isHoundWave = r > 0 && r % 5 === 0;
  const walkerHp = r <= 9 ? 75 + (r - 1) * 45 : Math.round(435 * Math.pow(1.12, r - 9));
  const houndHp = Math.round(walkerHp * 0.62);
  const heavyHp = Math.round(walkerHp * 3.1);
  const total = isHoundWave ? Math.min(20, 6 + r) : Math.min(48, Math.round(4 + r * 2.4));
  const maxConcurrent = Math.min(18, 6 + Math.floor(r * 1.2));
  const baseInterval = Math.max(0.62, 2.25 - (r - 1) * 0.18);
  const spawnInterval = isHoundWave ? Math.max(0.5, baseInterval * 0.8) : baseInterval;
  const walkerSpeedTier: 'WALKER' | 'RUNNER' | 'SPRINTER' =
    r <= 2 ? 'WALKER' : r <= 4 ? 'RUNNER' : 'SPRINTER';
  const walkerBaseSpeed = Math.min(2.65, 1.48 + (r - 1) * 0.18);
  return {
    isHoundWave,
    walkerHp,
    houndHp,
    heavyHp,
    total,
    maxConcurrent,
    spawnInterval,
    walkerSpeedTier,
    walkerBaseSpeed,
  };
}

export function createEmptyNachtSession(): NachtSessionState {
  return {
    barriers: [],
    doors: [],
    unlockedZones: { SPAWN: true, HELP_ROOM: false, UPSTAIRS: false },
    enemyMeta: {},
    round: 1,
    wavePhase: 'INTRO',
    phaseTimer: 2.0,
    isHoundWave: false,
    remainingToSpawn: 6,
    totalInRound: 6,
    spawnTimer: 0.4,
    nextSpawnSeq: 0,
    kills: 0,
    headshots: 0,
    barriersRepaired: 0,
    bestRound: readNachtBestRound(),
    bannerText: '',
    bannerSub: '',
    bannerTimer: 0,
    bannerTone: 'NORMAL',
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

  const bestRound = readNachtBestRound();
  const cfg = computeNachtWaveConfig(1);

  return {
    session: {
      barriers,
      doors,
      unlockedZones: { SPAWN: true, HELP_ROOM: false, UPSTAIRS: false },
      enemyMeta: {},
      round: 1,
      wavePhase: 'INTRO',
      phaseTimer: 2.0,
      isHoundWave: false,
      remainingToSpawn: cfg.total,
      totalInRound: cfg.total,
      spawnTimer: 0.4,
      nextSpawnSeq: 0,
      kills: 0,
      headshots: 0,
      barriersRepaired: 0,
      bestRound,
      bannerText: 'WAVE I',
      bannerSub: 'CYBORG SURGE INCOMING',
      bannerTimer: 3.2,
      bannerTone: 'NORMAL',
    },
    enemies: [],
  };
}

export function recordNachtHit(
  session: NachtSessionState,
  ev: { headshot: boolean; killed: boolean }
): void {
  if (!ev.killed) return;
  session.kills += 1;
  if (ev.headshot) {
    session.headshots += 1;
  }
}

export function unlockNachtDoor(
  session: NachtSessionState,
  doorId: string,
  geo: NachtGridLike | null | undefined,
  _existingEnemies: FpsMegaEnemy[]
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

  if (newlyUnlockedZone && session.wavePhase === 'ACTIVE' && session.remainingToSpawn > 0) {
    session.spawnTimer = Math.min(session.spawnTimer, 0.5);
  }

  return { door, newlyUnlockedZone, spawnedEnemies: [] };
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
  session.barriersRepaired += 1;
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
        m.meleeWindup = 0;
        en.state = 'ALERT';
        en.telegraphCharge = 0;
      }
    }
  }

  return true;
}

export interface NachtWaveStepResult {
  playRoundStart: boolean;
  playRoundEnd: boolean;
  isHoundWave: boolean;
  newRound: number | null;
  waveCleared: number | null;
  whisper?: { text: string; tone: 'DEFAULT' | 'CRITICAL' };
}

export function stepNachtWaveSystem(params: {
  session: NachtSessionState;
  dt: number;
  camX: number;
  camY: number;
  geo: NachtGridLike | null | undefined;
  enemies: FpsMegaEnemy[];
  enemyAi: Record<string, MegaEnemyAiState>;
  combatActive: boolean;
}): NachtWaveStepResult {
  const { session, dt, camX, geo, enemies, enemyAi, combatActive } = params;
  const out: NachtWaveStepResult = {
    playRoundStart: false,
    playRoundEnd: false,
    isHoundWave: session.isHoundWave,
    newRound: null,
    waveCleared: null,
  };

  session.bannerTimer = Math.max(0, session.bannerTimer - dt);

  // Prune expired corpses cleanly so long runs never bloat enemy arrays
  for (let i = enemies.length - 1; i >= 0; i--) {
    const en = enemies[i];
    if (en.state !== 'DEAD') continue;
    en.deathTimer = (en.deathTimer ?? 4.5) - dt;
    if (en.deathTimer <= 0) {
      enemies.splice(i, 1);
      delete session.enemyMeta[en.id];
      delete enemyAi[en.id];
    }
  }

  if (!combatActive || session.wavePhase === 'GAME_OVER') {
    return out;
  }

  if (session.wavePhase === 'INTRO') {
    session.phaseTimer -= dt;
    if (session.phaseTimer <= 0) {
      session.phaseTimer = 0;
      session.wavePhase = 'ACTIVE';
      out.playRoundStart = true;
      out.isHoundWave = session.isHoundWave;
      out.newRound = session.round;
    }
    return out;
  }

  if (session.wavePhase === 'ACTIVE') {
    const cfg = computeNachtWaveConfig(session.round);
    let aliveCount = 0;
    for (const en of enemies) {
      if (en.state !== 'DEAD') aliveCount += 1;
    }

    if (session.remainingToSpawn > 0 && aliveCount < cfg.maxConcurrent) {
      session.spawnTimer -= dt;
      if (session.spawnTimer <= 0) {
        const indexed = session.barriers.map((b, idx) => ({ b, idx }));
        const unlocked = indexed.filter(({ b }) => session.unlockedZones[b.zone]);
        const candidates = unlocked.length > 0 ? unlocked : indexed;
        const playerFloor: 1 | 2 = camX < 32 ? 1 : 2;
        const sameFloor = candidates.filter(({ b }) => b.floor === playerFloor);
        const pool = sameFloor.length > 0 && Math.random() < 0.75 ? sameFloor : candidates;
        const picked = pool[Math.floor(Math.random() * pool.length)];

        if (picked) {
          const { b, idx: bi } = picked;
          const seq = session.nextSpawnSeq;
          const kind: FpsMegaEnemy['kind'] = cfg.isHoundWave
            ? 'CYBORG_HOUND'
            : session.round >= 4 && seq % (session.round >= 7 ? 5 : 7) === 3
              ? 'CYBORG_HEAVY'
              : session.round >= 6 && seq % 6 === 5
                ? 'CYBORG_HOUND'
                : 'CYBORG_WALKER';

          let sx = b.spawnX;
          let sy = b.spawnY;
          const offsets: [number, number][] = [
            [(Math.random() - 0.5) * 0.65, (Math.random() - 0.5) * 0.65],
            [0.25, 0],
            [-0.25, 0],
            [0, 0.25],
          ];
          for (const [ox, oy] of offsets) {
            const cx = b.spawnX + ox;
            const cy = b.spawnY + oy;
            const gx = Math.floor(cx);
            const gy = Math.floor(cy);
            if (
              geo?.grid?.[gy]?.[gx] === 0 &&
              (!geo.floorH || (geo.floorH[gy]?.[gx] ?? 0) >= -1.0)
            ) {
              sx = cx;
              sy = cy;
              break;
            }
          }

          const hp =
            kind === 'CYBORG_HOUND'
              ? cfg.houndHp
              : kind === 'CYBORG_HEAVY'
                ? cfg.heavyHp
                : cfg.walkerHp;
          const eid = `nacht-r${session.round}-${seq}`;
          enemies.push({
            id: eid,
            kind,
            x: sx,
            y: sy,
            hp,
            maxHp: hp,
            state: 'ALERT',
            hurtFlash: 0,
            flinch: 0,
            telegraphCharge: 0,
            animPhase: (seq * 0.73) % 6.28,
            speedTier: kind === 'CYBORG_WALKER' ? cfg.walkerSpeedTier : undefined,
          });
          enemyAi[eid] = {
            attackCd: 0.4,
            telegraphTimer: 0,
            telegraphMax: 0.5,
            strafeDir: seq % 2 === 0 ? 1 : -1,
            strafeSwapTimer: 1.6,
            lastSeenX: camX,
            lastSeenY: b.inY,
            memoryTimer: 5.0,
            stuckTimer: 0,
            volleyCount: 0,
            aggroed: true,
          };
          session.enemyMeta[eid] = {
            barrierIdx: bi,
            phase: 'APPROACH',
            swingTimer: 0.65 + (seq % 4) * 0.14,
            meleeWindup: 0,
            speedMult: 0.94 + Math.random() * 0.14,
            stuckTimer: 0,
            lastX: sx,
            lastY: sy,
          };

          session.remainingToSpawn -= 1;
          session.nextSpawnSeq += 1;
          session.spawnTimer = cfg.spawnInterval * (0.8 + Math.random() * 0.4);
        }
      }
    } else if (session.remainingToSpawn <= 0 && aliveCount === 0) {
      session.wavePhase = 'INTERMISSION';
      session.phaseTimer = 4.6;
      if (session.round > session.bestRound) {
        session.bestRound = session.round;
        saveNachtBestRound(session.bestRound);
      }
      const badge = formatNachtRoundBadge(session.round);
      session.bannerText = `WAVE ${badge} CLEARED`;
      session.bannerSub = 'REINFORCE BARRICADES // NEXT SURGE IMMINENT';
      session.bannerTimer = 3.6;
      session.bannerTone = 'CLEAR';
      out.playRoundEnd = true;
      out.waveCleared = session.round;
    }
    return out;
  }

  if (session.wavePhase === 'INTERMISSION') {
    session.phaseTimer -= dt;
    if (session.phaseTimer <= 0) {
      session.phaseTimer = 0;
      session.round += 1;
      const nextCfg = computeNachtWaveConfig(session.round);
      session.wavePhase = 'ACTIVE';
      session.isHoundWave = nextCfg.isHoundWave;
      session.remainingToSpawn = nextCfg.total;
      session.totalInRound = nextCfg.total;
      session.spawnTimer = 0.85;
      const badge = formatNachtRoundBadge(session.round);
      session.bannerText = nextCfg.isHoundWave ? 'CYBER-HOUND SURGE' : `WAVE ${badge}`;
      session.bannerSub = nextCfg.isHoundWave
        ? `WAVE ${badge} // FAST FLANKERS DETECTED`
        : session.round === 4
          ? 'HEAVY CYBORG UNITS DETECTED'
          : 'HOSTILES INBOUND';
      session.bannerTimer = 3.4;
      session.bannerTone = nextCfg.isHoundWave ? 'HOUND' : 'NORMAL';
      out.playRoundStart = true;
      out.isHoundWave = nextCfg.isHoundWave;
      out.newRound = session.round;
    }
  }

  return out;
}

export interface NachtEnemyStepResult {
  dirtyPrompt: boolean;
  playClunk: boolean;
  playHurt: boolean;
  playShieldLow: boolean;
  attackSfxKind?: 'CYBORG_WALKER' | 'CYBORG_HOUND' | 'CYBORG_HEAVY';
}

export function stepNachtEnemyAi(params: {
  session: NachtSessionState;
  enemy: FpsMegaEnemy;
  enemies?: FpsMegaEnemy[];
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
    enemies = [],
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
  const isHound = en.kind === 'CYBORG_HOUND';
  const isHeavy = en.kind === 'CYBORG_HEAVY';
  const sfxKind: 'CYBORG_WALKER' | 'CYBORG_HOUND' | 'CYBORG_HEAVY' = isHound
    ? 'CYBORG_HOUND'
    : isHeavy
      ? 'CYBORG_HEAVY'
      : 'CYBORG_WALKER';

  if (isHound) {
    en.animPhase += dt * 3.8;
  } else if (en.kind === 'CYBORG_WALKER' && en.speedTier === 'SPRINTER') {
    en.animPhase += dt * 2.1;
  } else if (isHeavy) {
    en.animPhase = Math.max(0, en.animPhase - dt * 0.6);
  }

  const cfg = computeNachtWaveConfig(session.round);
  const speedMult = meta?.speedMult ?? 1.0;
  const chaseSpeed = isHound
    ? 3.15 * speedMult
    : isHeavy
      ? 1.38 * speedMult
      : cfg.walkerBaseSpeed * speedMult;
  const approachSpeed = isHound
    ? 2.65 * speedMult
    : isHeavy
      ? 1.25 * speedMult
      : Math.max(1.48, cfg.walkerBaseSpeed * 0.9) * speedMult;
  const breachInterval = isHeavy ? 1.65 : isHound ? 1.05 : 1.35;
  const planksPerSwing = isHeavy ? 2 : 1;

  const isCellOk = (px: number, py: number, door?: { x: number; y: number }) => {
    const gx = Math.floor(px);
    const gy = Math.floor(py);
    if (gx <= 0 || gy <= 0 || gx >= mw - 1 || gy >= mh - 1) return false;
    if (door && gx === door.x && gy === door.y) return true;
    if (curGrid[gy]?.[gx] !== 0) return false;
    if (curFloorH && (curFloorH[gy]?.[gx] ?? 0) < -1.0) return false;
    return true;
  };

  const applySeparation = (door?: { x: number; y: number }) => {
    if (enemies.length <= 1) return;
    let sepX = 0;
    let sepY = 0;
    for (const other of enemies) {
      if (other === en || other.state === 'DEAD') continue;
      if ((other.x < 32) !== (en.x < 32)) continue;
      const dxO = en.x - other.x;
      const dyO = en.y - other.y;
      const dO = Math.hypot(dxO, dyO);
      if (dO > 0.001 && dO < 0.62) {
        const push = (0.62 - dO) / 0.62;
        sepX += (dxO / dO) * push;
        sepY += (dyO / dO) * push;
      }
    }
    const mag = Math.hypot(sepX, sepY);
    if (mag > 0.01) {
      const step = Math.min(0.9, mag) * 0.85 * dt;
      const nx = en.x + (sepX / mag) * step;
      const ny = en.y + (sepY / mag) * step;
      if (isCellOk(nx, ny, door)) {
        en.x = nx;
        en.y = ny;
      }
    }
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

  const applyStrikeDamage = (dmg: number) => {
    const prevShield = c.shield;
    const prevHp = c.hp;
    const absorb = Math.min(c.shield, dmg);
    c.shield = Math.max(0, c.shield - absorb);
    const overflow = dmg - absorb;
    if (overflow > 0) c.hp = Math.max(0, c.hp - overflow);
    c.hpRegenDelay = 3.8;
    c.hpRegenerating = false;
    c.hurtFlash = overflow > 0 ? 1.0 : 0.68;
    c.hurtDirAngle = Math.atan2(en.y - camY, en.x - camX);
    c.hurtDirTimer = 1.0;
    result.playHurt = true;
    if ((prevShield > 0 && c.shield <= 0) || (c.hp > 0 && c.hp <= 35 && prevHp > 35)) {
      result.playShieldLow = true;
    }
  };

  if (meta && barrier && meta.phase !== 'CHASE') {
    if (meta.phase === 'APPROACH') {
      applySeparation();
      if (Math.hypot(barrier.outX - en.x, barrier.outY - en.y) > 0.34) {
        stepSlide(barrier.outX, barrier.outY, approachSpeed * dt);
      } else {
        meta.phase = 'BREACH';
        meta.swingTimer = Math.min(meta.swingTimer, 0.75);
      }
    } else if (meta.phase === 'BREACH') {
      if (barrier.planks > 0) {
        meta.swingTimer -= dt;
        if (meta.swingTimer > 0 && meta.swingTimer <= 0.34) {
          en.state = 'TELEGRAPH';
          en.telegraphCharge = Math.min(1, Math.max(0, (0.34 - meta.swingTimer) / 0.34));
        } else if (meta.swingTimer <= 0) {
          meta.swingTimer = breachInterval;
          en.state = 'ALERT';
          en.telegraphCharge = 0;
          barrier.planks = Math.max(0, barrier.planks - planksPerSwing);
          syncNachtBarrierTile(geo, barrier);
          en.animPhase += 1.4;
          result.dirtyPrompt = true;
          result.playClunk = true;
        }
      } else {
        en.state = 'ALERT';
        en.telegraphCharge = 0;
        meta.phase = 'ENTER';
      }
    } else if (meta.phase === 'ENTER') {
      if (meta.meleeWindup > 0) {
        meta.meleeWindup = 0;
        en.state = 'ALERT';
        en.telegraphCharge = 0;
      }
      if (barrier.planks > 0) {
        meta.phase = 'BREACH';
      } else if (Math.hypot(barrier.inX - en.x, barrier.inY - en.y) > 0.32) {
        stepSlide(barrier.inX, barrier.inY, chaseSpeed * dt, { x: barrier.x, y: barrier.y });
      } else {
        meta.phase = 'CHASE';
      }
    }
  } else {
    const meleeRange = isHound ? 1.38 : isHeavy ? 1.44 : 1.28;
    const windupDur = isHound ? 0.26 : isHeavy ? 0.56 : 0.36;
    const meleeDmg = isHound ? 14 : isHeavy ? 32 : 18;
    const meleeCd = isHound ? 0.95 : isHeavy ? 1.55 : 1.15;

    if (meta && meta.meleeWindup > 0) {
      meta.meleeWindup -= dt;
      en.state = 'TELEGRAPH';
      en.telegraphCharge = Math.min(1, Math.max(0, 1 - meta.meleeWindup / windupDur));
      if (meta.meleeWindup <= 0) {
        meta.meleeWindup = 0;
        en.state = 'ALERT';
        en.telegraphCharge = 0;
        c.enemyTimers[en.id] = meleeCd;
        result.attackSfxKind = sfxKind;
        if ((hasLos ?? true) && dist <= meleeRange + 0.42) {
          applyStrikeDamage(meleeDmg);
        }
      }
    } else {
      const canMelee = (hasLos ?? true) && dist <= meleeRange;
      if (canMelee) {
        if (timer <= 0) {
          if (meta) {
            meta.meleeWindup = windupDur;
            en.state = 'TELEGRAPH';
            en.telegraphCharge = 0;
          } else {
            c.enemyTimers[en.id] = meleeCd;
            result.attackSfxKind = sfxKind;
            applyStrikeDamage(meleeDmg);
          }
        }
      } else {
        applySeparation();
        const sameFloorHalf = (en.x < 32) === (camX < 32);
        const wp =
          sameFloorHalf && isDirectClear(en.x, en.y, camX, camY)
            ? { x: camX, y: camY }
            : findPortalAwareNextWaypoint(en.x, en.y, camX, camY, curGrid, curFloorH, sameLayerPortals);
        stepSlide(wp.x, wp.y, chaseSpeed * dt, undefined, true);
      }
    }
  }

  // Anti-stuck failsafe for exterior corners or doorway bottlenecks
  if (meta) {
    const movedDist = Math.hypot(en.x - meta.lastX, en.y - meta.lastY);
    if (en.state !== 'TELEGRAPH' && meta.phase !== 'BREACH' && movedDist < 0.04 * dt) {
      meta.stuckTimer += dt;
      if (meta.phase === 'APPROACH' && barrier && meta.stuckTimer > 5.0) {
        const dxB = barrier.outX - en.x;
        const dyB = barrier.outY - en.y;
        const dB = Math.hypot(dxB, dyB) || 1;
        const nx = en.x + (dxB / dB) * Math.min(0.45, dB);
        const ny = en.y + (dyB / dB) * Math.min(0.45, dB);
        if (isCellOk(nx, ny)) {
          en.x = nx;
          en.y = ny;
        }
        meta.stuckTimer = 0;
      } else if (meta.phase === 'ENTER' && barrier && meta.stuckTimer > 5.0) {
        const dxB = barrier.inX - en.x;
        const dyB = barrier.inY - en.y;
        const dB = Math.hypot(dxB, dyB) || 1;
        const doorCell = { x: barrier.x, y: barrier.y };
        const nx = en.x + (dxB / dB) * Math.min(0.45, dB);
        const ny = en.y + (dyB / dB) * Math.min(0.45, dB);
        if (isCellOk(nx, ny, doorCell)) {
          en.x = nx;
          en.y = ny;
        }
        meta.stuckTimer = 0;
      } else if (meta.phase === 'CHASE' && meta.stuckTimer > 7.5) {
        const wp = findPortalAwareNextWaypoint(en.x, en.y, camX, camY, curGrid, curFloorH, sameLayerPortals);
        const dxW = wp.x - en.x;
        const dyW = wp.y - en.y;
        const dW = Math.hypot(dxW, dyW) || 1;
        const nx = en.x + (dxW / dW) * Math.min(0.45, dW);
        const ny = en.y + (dyW / dW) * Math.min(0.45, dW);
        if (isCellOk(nx, ny)) {
          en.x = nx;
          en.y = ny;
        }
        meta.stuckTimer = 0;
      }
    } else if (movedDist >= 0.04 * dt) {
      meta.stuckTimer = 0;
      meta.lastX = en.x;
      meta.lastY = en.y;
    }
  }

  if (timer > 0 && (!meta || meta.meleeWindup <= 0)) {
    c.enemyTimers[en.id] = timer;
  }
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
