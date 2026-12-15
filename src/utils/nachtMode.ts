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
import { WEAPON_DEFS, type MegaWeaponId } from '../data/megaWeapons';
import type { FpsMegaEnemy } from './fpsRenderer';
import {
  findPortalAwareNextWaypoint,
  tryCrossSameLayerPortal,
  type MegaEnemyAiState,
} from './megaCombat';

export interface NachtWeaponTuning {
  damage: number;
  magSize: number;
  maxReserve: number;
  reloadSec: number;
  isWonder?: boolean;
  boxWeight: number;
}

export const NACHT_WEAPON_STATS: Record<MegaWeaponId, NachtWeaponTuning> = {
  PISTOL: { damage: 35, magSize: 10, maxReserve: 80, reloadSec: 1.15, boxWeight: 0 },
  VOLT_STRIKER: { damage: 42, magSize: 20, maxReserve: 160, reloadSec: 1.55, boxWeight: 24 },
  DEFRAGMENTER: { damage: 34, magSize: 8, maxReserve: 48, reloadSec: 1.95, boxWeight: 24 },
  RAIL_MAGNUM: { damage: 145, magSize: 6, maxReserve: 42, reloadSec: 1.75, boxWeight: 22 },
  ARC_LANCE: { damage: 78, magSize: 12, maxReserve: 96, reloadSec: 1.85, boxWeight: 18 },
  EDISON_GUN: { damage: 210, magSize: 20, maxReserve: 120, reloadSec: 2.1, isWonder: true, boxWeight: 16 },
};

export const NACHT_MYSTERY_BOX_COST = 950;

export type NachtPowerUpKind = 'MAX_AMMO' | 'INSTA_KILL' | 'DOUBLE_POINTS' | 'NUKE' | 'CARPENTER';

export interface NachtPowerUpDrop {
  id: string;
  kind: NachtPowerUpKind;
  x: number;
  y: number;
  floor: 1 | 2;
  life: number;
  maxLife: number;
  bobPhase: number;
}

export interface NachtWeaponAmmo {
  mag: number;
  reserve: number;
}

export interface NachtPointPopup {
  id: number;
  delta: number;
  label?: string;
  timer: number;
}

export interface NachtMysteryBoxState {
  phase: 'IDLE' | 'ROLLING' | 'READY' | 'COOLDOWN';
  timer: number;
  rollCycleTimer: number;
  displayWeapon: MegaWeaponId | null;
  resultWeapon: MegaWeaponId | null;
  rollsUsed: number;
}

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
  points: number;
  totalPointsEarned: number;
  repairPointsThisRound: number;
  pointPopups: NachtPointPopup[];
  nextPopupSeq: number;
  weapons: MegaWeaponId[];
  activeWeaponSlot: number;
  ammo: Partial<Record<MegaWeaponId, NachtWeaponAmmo>>;
  mysteryBox: NachtMysteryBoxState;
  drops: NachtPowerUpDrop[];
  nextDropSeq: number;
  dropsThisRound: number;
  dropCooldown: number;
  doublePointsTimer: number;
  instaKillTimer: number;
  nukeFlashTimer: number;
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

function createInitialMysteryBoxState(): NachtMysteryBoxState {
  return {
    phase: 'IDLE',
    timer: 0,
    rollCycleTimer: 0,
    displayWeapon: null,
    resultWeapon: null,
    rollsUsed: 0,
  };
}

export function createEmptyNachtSession(): NachtSessionState {
  const pistolStats = NACHT_WEAPON_STATS.PISTOL;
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
    points: 500,
    totalPointsEarned: 500,
    repairPointsThisRound: 0,
    pointPopups: [],
    nextPopupSeq: 1,
    weapons: ['PISTOL'],
    activeWeaponSlot: 0,
    ammo: { PISTOL: { mag: pistolStats.magSize, reserve: pistolStats.maxReserve } },
    mysteryBox: createInitialMysteryBoxState(),
    drops: [],
    nextDropSeq: 0,
    dropsThisRound: 0,
    dropCooldown: 0,
    doublePointsTimer: 0,
    instaKillTimer: 0,
    nukeFlashTimer: 0,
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
  const pistolStats = NACHT_WEAPON_STATS.PISTOL;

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
      points: 500,
      totalPointsEarned: 500,
      repairPointsThisRound: 0,
      pointPopups: [],
      nextPopupSeq: 1,
      weapons: ['PISTOL'],
      activeWeaponSlot: 0,
      ammo: { PISTOL: { mag: pistolStats.magSize, reserve: pistolStats.maxReserve } },
      mysteryBox: createInitialMysteryBoxState(),
      drops: [],
      nextDropSeq: 0,
      dropsThisRound: 0,
      dropCooldown: 0,
      doublePointsTimer: 0,
      instaKillTimer: 0,
      nukeFlashTimer: 0,
    },
    enemies: [],
  };
}

export function addNachtPoints(
  session: NachtSessionState,
  baseDelta: number,
  label?: string,
  applyMultiplier = true
): number {
  const delta =
    applyMultiplier && baseDelta > 0 && session.doublePointsTimer > 0
      ? baseDelta * 2
      : baseDelta;
  session.points += delta;
  if (delta > 0) {
    session.totalPointsEarned += delta;
  }
  const id = session.nextPopupSeq++;
  session.pointPopups.push({ id, delta, label, timer: 1.25 });
  if (session.pointPopups.length > 5) {
    session.pointPopups.splice(0, session.pointPopups.length - 5);
  }
  return delta;
}

export function spendNachtPoints(
  session: NachtSessionState,
  cost: number,
  label?: string
): boolean {
  if (session.points < cost) return false;
  session.points -= cost;
  const id = session.nextPopupSeq++;
  session.pointPopups.push({ id, delta: -cost, label, timer: 1.25 });
  if (session.pointPopups.length > 5) {
    session.pointPopups.splice(0, session.pointPopups.length - 5);
  }
  return true;
}

export function grantNachtWeapon(
  session: NachtSessionState,
  weaponId: MegaWeaponId
): { slot: number; replaced: MegaWeaponId | null } {
  const stats = NACHT_WEAPON_STATS[weaponId];
  session.ammo[weaponId] = { mag: stats.magSize, reserve: stats.maxReserve };
  const existingIdx = session.weapons.indexOf(weaponId);
  if (existingIdx >= 0) {
    session.activeWeaponSlot = existingIdx;
    return { slot: existingIdx, replaced: null };
  }
  if (session.weapons.length < 2) {
    session.weapons.push(weaponId);
    const slot = session.weapons.length - 1;
    session.activeWeaponSlot = slot;
    return { slot, replaced: null };
  }
  const slot = Math.max(0, Math.min(session.weapons.length - 1, session.activeWeaponSlot));
  const replaced = session.weapons[slot] ?? null;
  session.weapons[slot] = weaponId;
  session.activeWeaponSlot = slot;
  return { slot, replaced };
}

export function refillNachtWeaponAmmo(
  session: NachtSessionState,
  weaponId: MegaWeaponId
): boolean {
  const stats = NACHT_WEAPON_STATS[weaponId];
  const cur = session.ammo[weaponId];
  if (cur && cur.mag >= stats.magSize && cur.reserve >= stats.maxReserve) {
    return false;
  }
  session.ammo[weaponId] = { mag: stats.magSize, reserve: stats.maxReserve };
  return true;
}

export function refillAllNachtAmmo(session: NachtSessionState): void {
  for (const wid of session.weapons) {
    const stats = NACHT_WEAPON_STATS[wid];
    session.ammo[wid] = { mag: stats.magSize, reserve: stats.maxReserve };
  }
}

export function rollNachtMysteryBoxWeapon(session: NachtSessionState): MegaWeaponId {
  const allBox = (Object.keys(NACHT_WEAPON_STATS) as MegaWeaponId[]).filter(
    (k) => NACHT_WEAPON_STATS[k].boxWeight > 0
  );
  const notOwned = allBox.filter((k) => !session.weapons.includes(k));
  const pool = notOwned.length > 0 ? notOwned : allBox;
  const totalWeight = pool.reduce((sum, k) => sum + NACHT_WEAPON_STATS[k].boxWeight, 0);
  let r = Math.random() * Math.max(1, totalWeight);
  for (const wid of pool) {
    r -= NACHT_WEAPON_STATS[wid].boxWeight;
    if (r <= 0) return wid;
  }
  return pool[0] ?? 'EDISON_GUN';
}

export function startNachtMysteryBox(session: NachtSessionState): {
  ok: boolean;
  reason?: 'BUSY' | 'INSUFFICIENT_POINTS';
} {
  if (session.mysteryBox.phase !== 'IDLE') {
    return { ok: false, reason: 'BUSY' };
  }
  if (!spendNachtPoints(session, NACHT_MYSTERY_BOX_COST, 'MYSTERY BOX')) {
    return { ok: false, reason: 'INSUFFICIENT_POINTS' };
  }
  const resultWeapon = rollNachtMysteryBoxWeapon(session);
  const allBox = (Object.keys(NACHT_WEAPON_STATS) as MegaWeaponId[]).filter(
    (k) => NACHT_WEAPON_STATS[k].boxWeight > 0
  );
  session.mysteryBox = {
    phase: 'ROLLING',
    timer: 3.2,
    rollCycleTimer: 0.08,
    displayWeapon: allBox[Math.floor(Math.random() * allBox.length)] ?? resultWeapon,
    resultWeapon,
    rollsUsed: session.mysteryBox.rollsUsed + 1,
  };
  return { ok: true };
}

export function claimNachtMysteryBox(session: NachtSessionState): {
  ok: boolean;
  weaponId?: MegaWeaponId;
} {
  if (session.mysteryBox.phase !== 'READY' || !session.mysteryBox.resultWeapon) {
    return { ok: false };
  }
  const weaponId = session.mysteryBox.resultWeapon;
  grantNachtWeapon(session, weaponId);
  session.mysteryBox.phase = 'COOLDOWN';
  session.mysteryBox.timer = 1.6;
  session.mysteryBox.displayWeapon = null;
  session.mysteryBox.resultWeapon = null;
  return { ok: true, weaponId };
}

export function maybeSpawnNachtDrop(
  session: NachtSessionState,
  enemy: FpsMegaEnemy,
  forceKind?: NachtPowerUpKind
): NachtPowerUpDrop | null {
  const meta = session.enemyMeta[enemy.id];
  const barrier = meta ? session.barriers[meta.barrierIdx] : null;
  if (!forceKind) {
    if (
      session.dropsThisRound >= 4 ||
      session.dropCooldown > 0 ||
      meta?.phase !== 'CHASE' ||
      Math.random() >= 0.11
    ) {
      return null;
    }
  }

  let sx = enemy.x;
  let sy = enemy.y;
  let floor: 1 | 2 = enemy.x < 32 ? 1 : 2;
  if (meta?.phase !== 'CHASE' && barrier) {
    sx = barrier.inX;
    sy = barrier.inY;
    floor = barrier.floor;
  }

  let kind: NachtPowerUpKind;
  if (forceKind) {
    kind = forceKind;
  } else {
    let missingPlanks = 0;
    for (const b of session.barriers) {
      if (session.unlockedZones[b.zone]) {
        missingPlanks += Math.max(0, b.maxPlanks - b.planks);
      }
    }
    const candidates: Array<{ kind: NachtPowerUpKind; weight: number }> = [
      { kind: 'MAX_AMMO', weight: 22 },
      { kind: 'DOUBLE_POINTS', weight: 24 },
      { kind: 'INSTA_KILL', weight: 22 },
    ];
    if (session.round >= 2) {
      candidates.push({ kind: 'NUKE', weight: 16 });
    }
    if (missingPlanks >= 2) {
      candidates.push({ kind: 'CARPENTER', weight: 16 });
    }
    const totalW = candidates.reduce((acc, c) => acc + c.weight, 0);
    let r = Math.random() * totalW;
    kind = candidates[0].kind;
    for (const c of candidates) {
      r -= c.weight;
      if (r <= 0) {
        kind = c.kind;
        break;
      }
    }
  }

  session.nextDropSeq += 1;
  const drop: NachtPowerUpDrop = {
    id: `drop-${session.round}-${session.nextDropSeq}`,
    kind,
    x: sx,
    y: sy,
    floor,
    life: 24.0,
    maxLife: 24.0,
    bobPhase: Math.random() * Math.PI * 2,
  };
  session.drops.push(drop);
  session.dropsThisRound += 1;
  session.dropCooldown = 8.0;
  return drop;
}

export function collectNachtPowerUp(
  session: NachtSessionState,
  drop: NachtPowerUpDrop,
  geo: NachtGridLike | null | undefined,
  enemies: FpsMegaEnemy[]
): {
  kind: NachtPowerUpKind;
  nukeKilledPositions: Array<{ x: number; y: number }>;
  bannerText: string;
  bannerSub: string;
} {
  const nukeKilledPositions: Array<{ x: number; y: number }> = [];
  let bannerText = '';
  let bannerSub = '';

  if (drop.kind === 'MAX_AMMO') {
    refillAllNachtAmmo(session);
    bannerText = 'MAX AMMO';
    bannerSub = 'ALL WEAPONS & RESERVES RESUPPLIED';
  } else if (drop.kind === 'INSTA_KILL') {
    session.instaKillTimer = 30.0;
    bannerText = 'INSTA-KILL';
    bannerSub = 'LETHAL STRIKES ACTIVE // 30S';
  } else if (drop.kind === 'DOUBLE_POINTS') {
    session.doublePointsTimer = 30.0;
    bannerText = 'DOUBLE POINTS';
    bannerSub = '2X SCORE MULTIPLIER // 30S';
  } else if (drop.kind === 'NUKE') {
    session.nukeFlashTimer = 0.9;
    for (const en of enemies) {
      if (en.state === 'DEAD') continue;
      en.hp = 0;
      en.state = 'DEAD';
      en.deathTimer = 2.5;
      en.telegraphCharge = 0;
      en.attackMode = undefined;
      session.kills += 1;
      nukeKilledPositions.push({ x: en.x, y: en.y });
    }
    addNachtPoints(session, 400, 'NUKE');
    bannerText = 'KA-BOOM';
    bannerSub = 'SECTOR PURGED // +400 PTS';
  } else if (drop.kind === 'CARPENTER') {
    for (const b of session.barriers) {
      b.planks = b.maxPlanks;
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
    }
    addNachtPoints(session, 200, 'CARPENTER');
    bannerText = 'CARPENTER';
    bannerSub = 'BARRICADES REINFORCED // +200 PTS';
  }

  session.bannerText = bannerText;
  session.bannerSub = bannerSub;
  session.bannerTimer = 2.6;
  session.bannerTone = 'CLEAR';

  return {
    kind: drop.kind,
    nukeKilledPositions,
    bannerText,
    bannerSub,
  };
}

export function recordNachtHit(
  session: NachtSessionState,
  ev: { enemy: FpsMegaEnemy; headshot: boolean; killed: boolean; damage: number },
  remainingAliveAfterHit?: number
): void {
  if (!ev.killed) {
    addNachtPoints(session, 10);
    return;
  }
  session.kills += 1;
  if (ev.headshot) {
    session.headshots += 1;
  }
  const baseKillPts =
    ev.enemy.kind === 'CYBORG_HEAVY'
      ? ev.headshot
        ? 150
        : 100
      : ev.headshot
        ? 100
        : 60;
  addNachtPoints(session, baseKillPts, ev.headshot ? 'HEADSHOT' : undefined);

  if (
    session.isHoundWave &&
    session.remainingToSpawn <= 0 &&
    remainingAliveAfterHit === 0
  ) {
    maybeSpawnNachtDrop(session, ev.enemy, 'MAX_AMMO');
  } else {
    maybeSpawnNachtDrop(session, ev.enemy);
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

  const roundCap = Math.min(100, 40 + session.round * 10);
  if (session.repairPointsThisRound < roundCap) {
    addNachtPoints(session, 10, 'BARRIER');
    session.repairPointsThisRound += 10;
  }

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
  playBoxReady: boolean;
  pickedUpDrops: Array<{
    kind: NachtPowerUpKind;
    nukeKilledPositions: Array<{ x: number; y: number }>;
  }>;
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
  const { session, dt, camX, camY, geo, enemies, enemyAi, combatActive } = params;
  const out: NachtWaveStepResult = {
    playRoundStart: false,
    playRoundEnd: false,
    playBoxReady: false,
    pickedUpDrops: [],
    isHoundWave: session.isHoundWave,
    newRound: null,
    waveCleared: null,
  };

  session.bannerTimer = Math.max(0, session.bannerTimer - dt);
  for (let i = session.pointPopups.length - 1; i >= 0; i--) {
    session.pointPopups[i].timer -= dt;
    if (session.pointPopups[i].timer <= 0) {
      session.pointPopups.splice(i, 1);
    }
  }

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

  // Step 3 active power-up timers, flash & cooldowns
  session.doublePointsTimer = Math.max(0, session.doublePointsTimer - dt);
  session.instaKillTimer = Math.max(0, session.instaKillTimer - dt);
  session.nukeFlashTimer = Math.max(0, session.nukeFlashTimer - dt);
  session.dropCooldown = Math.max(0, session.dropCooldown - dt);

  // Mystery Box state machine
  const box = session.mysteryBox;
  if (box.phase === 'ROLLING') {
    box.timer -= dt;
    box.rollCycleTimer -= dt;
    if (box.rollCycleTimer <= 0) {
      const boxPool = (Object.keys(NACHT_WEAPON_STATS) as MegaWeaponId[]).filter(
        (k) => NACHT_WEAPON_STATS[k].boxWeight > 0
      );
      const candidates = boxPool.filter((k) => k !== box.displayWeapon);
      const pickFrom = candidates.length > 0 ? candidates : boxPool;
      box.displayWeapon = pickFrom[Math.floor(Math.random() * pickFrom.length)] ?? box.resultWeapon;
      const elapsedFrac = Math.max(0, Math.min(1, 1 - box.timer / 3.2));
      box.rollCycleTimer = 0.065 + elapsedFrac * 0.19;
    }
    if (box.timer <= 0) {
      box.phase = 'READY';
      box.timer = 9.0;
      box.displayWeapon = box.resultWeapon;
      out.playBoxReady = true;
    }
  } else if (box.phase === 'READY') {
    box.timer -= dt;
    if (box.timer <= 0) {
      box.phase = 'COOLDOWN';
      box.timer = 1.6;
      box.displayWeapon = null;
      box.resultWeapon = null;
    }
  } else if (box.phase === 'COOLDOWN') {
    box.timer -= dt;
    if (box.timer <= 0) {
      box.phase = 'IDLE';
      box.timer = 0;
    }
  }

  // Tick Power-Up drops and check player pickups on the same floor
  const playerFloor: 1 | 2 = camX < 32 ? 1 : 2;
  for (let i = session.drops.length - 1; i >= 0; i--) {
    const d = session.drops[i];
    d.bobPhase += dt * 3.2;
    d.life -= dt;
    if (d.floor === playerFloor && Math.hypot(camX - d.x, camY - d.y) < 1.05) {
      session.drops.splice(i, 1);
      const collected = collectNachtPowerUp(session, d, geo, enemies);
      out.pickedUpDrops.push({
        kind: collected.kind,
        nukeKilledPositions: collected.nukeKilledPositions,
      });
    } else if (d.life <= 0) {
      session.drops.splice(i, 1);
    }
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
      session.repairPointsThisRound = 0;
      session.dropsThisRound = 0;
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
    c.shield = 0;
    c.hp = Math.max(0, c.hp - dmg);
    c.hpRegenDelay = 4.5;
    c.hpRegenerating = false;
    c.hurtFlash = 1.0;
    c.hurtDirAngle = Math.atan2(en.y - camY, en.x - camX);
    c.hurtDirTimer = 1.0;
    result.playHurt = true;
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
    const meleeDmg = isHound ? 22 : isHeavy ? 45 : 30;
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
      const canAfford = session.points >= door.cost;
      best = {
        kind: 'NACHT_DOOR',
        id: `${door.id}-${canAfford ? '1' : '0'}`,
        title: `${door.label} [${door.cost} PTS]`,
        subtitle: `QUARANTINE ${door.kind} // ZONE: ${door.unlocksZone.replace('_', ' ')}`,
        verb: canAfford ? (door.kind === 'DOOR' ? 'OPEN BLAST DOOR' : 'CLEAR DEBRIS') : `NEED ${door.cost} PTS`,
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
        const owned = session.weapons.includes(wb.weaponKey);
        if (owned) {
          const stats = NACHT_WEAPON_STATS[wb.weaponKey];
          const ammoState = session.ammo[wb.weaponKey];
          const isFull = ammoState
            ? ammoState.mag >= stats.magSize && ammoState.reserve >= stats.maxReserve
            : false;
          const canAfford = session.points >= wb.ammoCost;
          best = {
            kind: 'NACHT_WALLBUY',
            id: `${wb.id}-ammo-${isFull ? 'full' : canAfford ? '1' : '0'}`,
            title: `${wb.label} AMMO [${wb.ammoCost} PTS]`,
            subtitle: 'WALL BUY // AMMO RESUPPLY',
            verb: isFull ? 'AMMO FULL' : canAfford ? 'BUY AMMO' : `NEED ${wb.ammoCost} PTS`,
            wallBuy: wb,
          };
        } else {
          const canAfford = session.points >= wb.cost;
          best = {
            kind: 'NACHT_WALLBUY',
            id: `${wb.id}-buy-${canAfford ? '1' : '0'}`,
            title: `${wb.label} [${wb.cost} PTS]`,
            subtitle: 'WALL BUY // CYBER ARMS',
            verb: canAfford ? `BUY ${wb.label}` : `NEED ${wb.cost} PTS`,
            wallBuy: wb,
          };
        }
      }
    }
  }

  const box = session.mysteryBox;
  if (box.phase !== 'COOLDOWN' && curFloor === NACHT_MYSTERY_BOX_POS.floor) {
    const dx = NACHT_MYSTERY_BOX_POS.x + 0.5 - camX;
    const dy = NACHT_MYSTERY_BOX_POS.y + 0.5 - camY;
    const d = Math.hypot(dx, dy);
    if (d < 2.35) {
      const dot = (dx * dirX + dy * dirY) / Math.max(0.01, d);
      if (dot > 0.28 && d < score) {
        score = d;
        if (box.phase === 'IDLE') {
          const canAfford = session.points >= NACHT_MYSTERY_BOX_COST;
          best = {
            kind: 'NACHT_BOX',
            id: `nacht-box-idle-${canAfford ? '1' : '0'}`,
            title: `MYSTERY BOX [${NACHT_MYSTERY_BOX_COST} PTS]`,
            subtitle: 'QUARANTINE CACHE // RANDOM ARMAMENT',
            verb: canAfford ? 'OPEN MYSTERY BOX' : `NEED ${NACHT_MYSTERY_BOX_COST} PTS`,
          };
        } else if (box.phase === 'ROLLING') {
          const disp = WEAPON_DEFS[box.displayWeapon ?? 'EDISON_GUN'].hudName;
          best = {
            kind: 'NACHT_BOX',
            id: `nacht-box-roll-${box.displayWeapon ?? 'x'}`,
            title: `CYCLING // ${disp}`,
            subtitle: 'MYSTERY BOX ACTIVE',
            verb: 'ROLLING...',
          };
        } else if (box.phase === 'READY') {
          const resWep = WEAPON_DEFS[box.resultWeapon ?? 'EDISON_GUN'].hudName;
          best = {
            kind: 'NACHT_BOX',
            id: `nacht-box-ready-${box.resultWeapon ?? 'x'}-${Math.ceil(box.timer)}`,
            title: `${resWep} [${Math.ceil(box.timer)}S]`,
            subtitle: 'MYSTERY BOX // READY',
            verb: 'TAKE WEAPON',
          };
        }
      }
    }
  }

  return best ? { score, target: best } : null;
}
