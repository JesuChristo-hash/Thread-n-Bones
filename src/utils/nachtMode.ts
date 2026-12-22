import {
  NACHT_PAP_COST,
  NACHT_PERK_DEFS,
  getNachtMapConfig,
  type MegaBreachBarrierDef,
  type MegaPortalSwap,
  type NachtDoorDef,
  type NachtMapId,
  type NachtPerkDef,
  type NachtPerkId,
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
  papDamage: number;
  magSize: number;
  maxReserve: number;
  reloadSec: number;
  isWonder?: boolean;
  boxWeight: number;
}

export const NACHT_WEAPON_STATS: Record<MegaWeaponId, NachtWeaponTuning> = {
  PISTOL: { damage: 24, papDamage: 185, magSize: 10, maxReserve: 90, reloadSec: 1.10, boxWeight: 0 },
  VOLT_STRIKER: { damage: 36, papDamage: 98, magSize: 24, maxReserve: 192, reloadSec: 1.50, boxWeight: 24 },
  DEFRAGMENTER: { damage: 42, papDamage: 118, magSize: 8, maxReserve: 64, reloadSec: 1.85, boxWeight: 24 },
  RAIL_MAGNUM: { damage: 195, papDamage: 540, magSize: 6, maxReserve: 54, reloadSec: 1.65, boxWeight: 22 },
  ARC_LANCE: { damage: 92, papDamage: 250, magSize: 14, maxReserve: 112, reloadSec: 1.75, boxWeight: 18 },
  EDISON_GUN: { damage: 340, papDamage: 920, magSize: 20, maxReserve: 140, reloadSec: 1.95, isWonder: true, boxWeight: 16 },
};

export const NACHT_PAP_NAMES: Record<MegaWeaponId, string> = {
  PISTOL: 'MK-IV VALKYRIE',
  VOLT_STRIKER: 'VOLT-TEMPEST MK.II',
  DEFRAGMENTER: 'SHATTER-CORE X',
  RAIL_MAGNUM: 'OBLIVION RAIL',
  ARC_LANCE: 'HYPERION LANCE',
  EDISON_GUN: 'TESLA SINGULARITY',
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

export interface NachtPackAPunchState {
  phase: 'IDLE' | 'FORGING' | 'READY';
  timer: number;
  weaponId: MegaWeaponId | null;
  slotIndex: number;
}

export interface NachtBarrierState extends MegaBreachBarrierDef {
  planks: number;
  visualPlanks?: number;
}

export interface NachtDoorState extends NachtDoorDef {
  unlocked: boolean;
  openProgress?: number;
}

export interface NachtEnemyMeta {
  barrierIdx: number;
  phase: 'APPROACH' | 'BREACH' | 'ENTER' | 'CHASE';
  swingTimer: number;
  meleeWindup: number;
  meleeStrike?: number;
  speedMult: number;
  stuckTimer: number;
  lastX: number;
  lastY: number;
}

export type NachtWavePhase = 'INTRO' | 'ACTIVE' | 'INTERMISSION' | 'GAME_OVER';

export interface NachtSessionState {
  mapId?: NachtMapId;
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
  perks: Record<NachtPerkId, boolean>;
  upgradedWeapons: Partial<Record<MegaWeaponId, boolean>>;
  packAPunch: NachtPackAPunchState;
  radioOn: boolean;
  ambientGroanTimer: number;
  freePurchases?: boolean;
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
  const walkerHp = r <= 10 ? 135 + (r - 1) * 70 : Math.round(765 * Math.pow(1.09, r - 10));
  const houndHp = Math.round(walkerHp * 0.52);
  const heavyHp = Math.round(walkerHp * 2.25);
  const total = isHoundWave ? Math.min(16, 5 + Math.floor(r * 0.7)) : Math.min(44, Math.round(5 + r * 1.85));
  const maxConcurrent = Math.min(14, 5 + Math.floor(r * 0.65));
  const baseInterval = Math.max(0.95, 2.55 - (r - 1) * 0.11);
  const spawnInterval = isHoundWave ? Math.max(0.75, baseInterval * 0.85) : baseInterval;
  const walkerSpeedTier: 'WALKER' | 'RUNNER' | 'SPRINTER' =
    r <= 3 ? 'WALKER' : r <= 7 ? 'RUNNER' : 'SPRINTER';
  const walkerBaseSpeed = Math.min(2.28, 1.32 + (r - 1) * 0.085);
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

function createInitialPackAPunchState(): NachtPackAPunchState {
  return {
    phase: 'IDLE',
    timer: 0,
    weaponId: null,
    slotIndex: 0,
  };
}

export function createEmptyNachtSession(): NachtSessionState {
  const pistolStats = NACHT_WEAPON_STATS.PISTOL;
  return {
    mapId: 'OUTPOST_NACHT',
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
    perks: { VITAL_CORE: false, SERVO_LOADER: false, OVERDRIVE_AMP: false },
    upgradedWeapons: {},
    packAPunch: createInitialPackAPunchState(),
    radioOn: false,
    ambientGroanTimer: 6.0,
  };
}

export function syncNachtBarrierTile(
  geo: NachtGridLike | null | undefined,
  b: { x: number; y: number; planks: number; visualPlanks?: number; maxPlanks: number }
): void {
  if (!geo?.grid?.[b.y]) return;
  geo.grid[b.y][b.x] = 15;
  if (geo.wallH?.[b.y]) {
    geo.wallH[b.y][b.x] = Math.max(0, Math.min(b.maxPlanks, b.visualPlanks ?? b.planks));
  }
}

export function syncNachtDoorTiles(
  geo: NachtGridLike | null | undefined,
  d: { tiles: Array<{ x: number; y: number }>; unlocked: boolean; kind?: 'DOOR' | 'DEBRIS'; openProgress?: number }
): void {
  if (!geo?.grid) return;
  const isDebris = d.kind === 'DEBRIS';
  const tileCode = isDebris ? 18 : 16;
  const p = d.openProgress ?? (d.unlocked ? 1 : 0);
  for (const t of d.tiles) {
    if (!geo.grid[t.y]) continue;
    if (!d.unlocked) {
      geo.grid[t.y][t.x] = tileCode;
      if (geo.wallH?.[t.y]) geo.wallH[t.y][t.x] = isDebris ? 1.65 : 0;
    } else if (p < 1) {
      geo.grid[t.y][t.x] = tileCode;
      if (geo.wallH?.[t.y]) {
        geo.wallH[t.y][t.x] = isDebris ? Math.max(0.06, 1.65 * (1 - p)) : Math.max(0.01, p);
      }
    } else {
      geo.grid[t.y][t.x] = 0;
      if (geo.wallH?.[t.y]) geo.wallH[t.y][t.x] = 0;
    }
  }
}

export function seedNachtSession(
  geo: NachtGridLike | null | undefined,
  mapId: NachtMapId = 'OUTPOST_NACHT'
): {
  session: NachtSessionState;
  enemies: FpsMegaEnemy[];
} {
  const mapCfg = getNachtMapConfig(mapId);
  const barriers: NachtBarrierState[] = mapCfg.barriers.map((d) => ({
    ...d,
    planks: d.maxPlanks,
    visualPlanks: d.maxPlanks,
  }));
  for (const b of barriers) {
    syncNachtBarrierTile(geo, b);
  }

  const doors: NachtDoorState[] = mapCfg.doors.map((d) => ({
    ...d,
    unlocked: false,
    openProgress: 0,
  }));
  for (const d of doors) {
    syncNachtDoorTiles(geo, d);
  }

  const bestRound = readNachtBestRound();
  const cfg = computeNachtWaveConfig(1);
  const pistolStats = NACHT_WEAPON_STATS.PISTOL;

  return {
    session: {
      mapId: mapCfg.id,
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
      ammo: { PISTOL: { mag: pistolStats.magSize, reserve: 30 } },
      mysteryBox: createInitialMysteryBoxState(),
      drops: [],
      nextDropSeq: 0,
      dropsThisRound: 0,
      dropCooldown: 0,
      doublePointsTimer: 0,
      instaKillTimer: 0,
      nukeFlashTimer: 0,
      perks: { VITAL_CORE: false, SERVO_LOADER: false, OVERDRIVE_AMP: false },
      upgradedWeapons: {},
      packAPunch: createInitialPackAPunchState(),
      radioOn: false,
      ambientGroanTimer: 6.0,
      freePurchases: false,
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
  if (session.freePurchases) return true;
  if (session.points < cost) return false;
  session.points -= cost;
  const id = session.nextPopupSeq++;
  session.pointPopups.push({ id, delta: -cost, label, timer: 1.25 });
  if (session.pointPopups.length > 5) {
    session.pointPopups.splice(0, session.pointPopups.length - 5);
  }
  return true;
}

export function getNachtWeaponDisplayName(
  session: NachtSessionState,
  weaponId: MegaWeaponId
): string {
  return session.upgradedWeapons[weaponId]
    ? NACHT_PAP_NAMES[weaponId]
    : WEAPON_DEFS[weaponId].hudName;
}

export function getNachtWeaponEffectiveStats(
  session: NachtSessionState,
  weaponId: MegaWeaponId
): {
  damage: number;
  magSize: number;
  maxReserve: number;
  reloadSec: number;
  fireCd: number;
  isAuto: boolean;
  upgraded: boolean;
} {
  const base = NACHT_WEAPON_STATS[weaponId];
  const isPap = Boolean(session.upgradedWeapons[weaponId]);
  const hasOverdrive = Boolean(session.perks.OVERDRIVE_AMP);
  const hasServo = Boolean(session.perks.SERVO_LOADER);
  const rawDamage = isPap ? base.papDamage : base.damage;
  const damage = Math.round(rawDamage * (hasOverdrive ? 1.3 : 1.0));
  const magSize = isPap ? Math.round(base.magSize * 1.65) : base.magSize;
  const maxReserve = isPap ? Math.round(base.maxReserve * 1.75) : base.maxReserve;
  const reloadSec = +(base.reloadSec * (isPap ? 0.85 : 1.0) * (hasServo ? 0.52 : 1.0)).toFixed(2);
  const fireCd = +(WEAPON_DEFS[weaponId].fireCd * (hasOverdrive ? 0.75 : 1.0)).toFixed(3);
  const isAuto = WEAPON_DEFS[weaponId].isAuto || (isPap && weaponId === 'PISTOL');
  return { damage, magSize, maxReserve, reloadSec, fireCd, isAuto, upgraded: isPap };
}

export function grantNachtWeapon(
  session: NachtSessionState,
  weaponId: MegaWeaponId
): { slot: number; replaced: MegaWeaponId | null } {
  const stats = getNachtWeaponEffectiveStats(session, weaponId);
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
  if (replaced && !session.weapons.includes(replaced) && session.packAPunch.weaponId !== replaced) {
    delete session.upgradedWeapons[replaced];
  }
  session.activeWeaponSlot = slot;
  return { slot, replaced };
}

export function refillNachtWeaponAmmo(
  session: NachtSessionState,
  weaponId: MegaWeaponId
): boolean {
  const stats = getNachtWeaponEffectiveStats(session, weaponId);
  const cur = session.ammo[weaponId];
  if (cur && cur.mag >= stats.magSize && cur.reserve >= stats.maxReserve) {
    return false;
  }
  session.ammo[weaponId] = { mag: stats.magSize, reserve: stats.maxReserve };
  return true;
}

export function refillAllNachtAmmo(session: NachtSessionState): void {
  for (const wid of session.weapons) {
    const stats = getNachtWeaponEffectiveStats(session, wid);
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

export function buyNachtPerk(
  session: NachtSessionState,
  perkId: NachtPerkId
): {
  ok: boolean;
  reason?: 'OWNED' | 'INSUFFICIENT_POINTS';
  def: NachtPerkDef;
} {
  const mapPerks = getNachtMapConfig(session.mapId).perks;
  const def = mapPerks.find((p) => p.id === perkId) ?? mapPerks[0] ?? NACHT_PERK_DEFS[0];
  if (session.perks[perkId]) {
    return { ok: false, reason: 'OWNED', def };
  }
  if (!spendNachtPoints(session, def.cost, def.name)) {
    return { ok: false, reason: 'INSUFFICIENT_POINTS', def };
  }
  session.perks[perkId] = true;
  session.bannerText = def.name;
  session.bannerSub = def.subtitle;
  session.bannerTimer = 2.4;
  session.bannerTone = 'CLEAR';
  return { ok: true, def };
}

export function startNachtPackAPunch(
  session: NachtSessionState,
  weaponId: MegaWeaponId
): {
  ok: boolean;
  reason?: 'BUSY' | 'ALREADY_UPGRADED' | 'INSUFFICIENT_POINTS';
} {
  if (session.packAPunch.phase !== 'IDLE') {
    return { ok: false, reason: 'BUSY' };
  }
  if (session.upgradedWeapons[weaponId]) {
    return { ok: false, reason: 'ALREADY_UPGRADED' };
  }
  if (!spendNachtPoints(session, NACHT_PAP_COST, 'OVERCLOCK FORGE')) {
    return { ok: false, reason: 'INSUFFICIENT_POINTS' };
  }
  const idx = session.weapons.indexOf(weaponId);
  const slotIndex = idx >= 0 ? idx : session.activeWeaponSlot;
  session.packAPunch = {
    phase: 'FORGING',
    timer: 2.8,
    weaponId,
    slotIndex,
  };
  if (session.weapons.length >= 2) {
    session.activeWeaponSlot = slotIndex === 0 ? 1 : 0;
  }
  return { ok: true };
}

export function claimNachtPackAPunch(session: NachtSessionState): {
  ok: boolean;
  weaponId?: MegaWeaponId;
  papName?: string;
} {
  if (session.packAPunch.phase !== 'READY' || !session.packAPunch.weaponId) {
    return { ok: false };
  }
  const weaponId = session.packAPunch.weaponId;
  const existingIdx = session.weapons.indexOf(weaponId);
  if (existingIdx >= 0) {
    session.activeWeaponSlot = existingIdx;
  } else {
    grantNachtWeapon(session, weaponId);
  }
  session.upgradedWeapons[weaponId] = true;
  const stats = getNachtWeaponEffectiveStats(session, weaponId);
  session.ammo[weaponId] = { mag: stats.magSize, reserve: stats.maxReserve };
  session.packAPunch = {
    phase: 'IDLE',
    timer: 0,
    weaponId: null,
    slotIndex: 0,
  };
  const papName = NACHT_PAP_NAMES[weaponId];
  session.bannerText = 'OVERCLOCK COMPLETE';
  session.bannerSub = `${papName} ONLINE`;
  session.bannerTimer = 2.6;
  session.bannerTone = 'CLEAR';
  return { ok: true, weaponId, papName };
}

export function toggleNachtRadio(session: NachtSessionState): boolean {
  session.radioOn = !session.radioOn;
  return session.radioOn;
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
      session.dropsThisRound >= 3 ||
      session.dropCooldown > 0 ||
      meta?.phase !== 'CHASE' ||
      Math.random() >= 0.06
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
  session.dropCooldown = 7.0;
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
            m.meleeStrike = 0;
            en.state = 'ALERT';
            en.telegraphCharge = 0;
            en.attackMode = undefined;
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
  door.openProgress = 0.01;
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
        m.meleeStrike = 0;
        en.state = 'ALERT';
        en.telegraphCharge = 0;
        en.attackMode = undefined;
      }
    }
  }

  return true;
}

export interface NachtWaveStepResult {
  playRoundStart: boolean;
  playRoundEnd: boolean;
  playBoxReady: boolean;
  playPapReady: boolean;
  papAutoReturnedWeapon: MegaWeaponId | null;
  playAmbientGroan: boolean;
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
    playPapReady: false,
    papAutoReturnedWeapon: null,
    playAmbientGroan: false,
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

  if (session.wavePhase === 'GAME_OVER') {
    return out;
  }

  // Smoothly animate barrier plank placement / tear-down
  for (const b of session.barriers) {
    const curVis = b.visualPlanks ?? b.planks;
    if (Math.abs(curVis - b.planks) > 0.005) {
      const step = 5.5 * dt;
      b.visualPlanks =
        curVis < b.planks ? Math.min(b.planks, curVis + step) : Math.max(b.planks, curVis - step);
      syncNachtBarrierTile(geo, b);
    } else if (curVis !== b.planks) {
      b.visualPlanks = b.planks;
      syncNachtBarrierTile(geo, b);
    }
  }

  // Smoothly animate unlocked blast doors (lift up) & debris piles (crumble down)
  for (const d of session.doors) {
    if (d.unlocked && (d.openProgress ?? 1) < 1) {
      d.openProgress = Math.min(1, (d.openProgress ?? 0) + dt / 0.85);
      syncNachtDoorTiles(geo, d);
    }
  }

  // Mystery Box state machine (ticks even when Peaceful AI freezes zombies)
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

  // Step 4 Pack-a-Punch Overclock Forge state machine (ticks even when Peaceful AI freezes zombies)
  const pap = session.packAPunch;
  if (pap.phase === 'FORGING') {
    pap.timer -= dt;
    if (pap.timer <= 0) {
      pap.phase = 'READY';
      pap.timer = 14.0;
      out.playPapReady = true;
    }
  } else if (pap.phase === 'READY') {
    pap.timer -= dt;
    if (pap.timer <= 0) {
      const autoClaim = claimNachtPackAPunch(session);
      if (autoClaim.ok && autoClaim.weaponId) {
        out.papAutoReturnedWeapon = autoClaim.weaponId;
      }
    }
  }

  if (!combatActive) {
    return out;
  }

  // Step 3 active power-up timers, flash & cooldowns
  session.doublePointsTimer = Math.max(0, session.doublePointsTimer - dt);
  session.instaKillTimer = Math.max(0, session.instaKillTimer - dt);
  session.nukeFlashTimer = Math.max(0, session.nukeFlashTimer - dt);
  session.dropCooldown = Math.max(0, session.dropCooldown - dt);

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

    if (aliveCount > 0) {
      session.ambientGroanTimer -= dt;
      if (session.ambientGroanTimer <= 0) {
        out.playAmbientGroan = true;
        session.ambientGroanTimer = 4.8 + Math.random() * 4.2;
      }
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
            : session.round >= 6 && seq % (session.round >= 11 ? 7 : 9) === 4
              ? 'CYBORG_HEAVY'
              : session.round >= 8 && seq % 8 === 6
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
            meleeStrike: 0,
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
        : session.round === 6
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
    en.animPhase += dt * 1.15;
  } else if (en.kind === 'CYBORG_WALKER' && en.speedTier === 'SPRINTER') {
    en.animPhase += dt * 2.1;
  } else if (isHeavy) {
    en.animPhase = Math.max(0, en.animPhase - dt * 0.6);
  }

  const cfg = computeNachtWaveConfig(session.round);
  const speedMult = meta?.speedMult ?? 1.0;
  const chaseSpeed = isHound
    ? 3.85 * speedMult
    : isHeavy
      ? 1.28 * speedMult
      : cfg.walkerBaseSpeed * speedMult;
  const approachSpeed = isHound
    ? 3.40 * speedMult
    : isHeavy
      ? 1.18 * speedMult
      : Math.max(1.32, cfg.walkerBaseSpeed * 0.9) * speedMult;
  const breachInterval = isHeavy ? 1.95 : isHound ? 0.95 : 1.55;
  const planksPerSwing = isHeavy && session.round >= 12 ? 2 : 1;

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
    c.hpRegenDelay = session.perks.VITAL_CORE ? 2.8 : 3.5;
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
      const breachStrikeDur = 0.24;
      if (meta.meleeStrike && meta.meleeStrike > 0) {
        meta.meleeStrike -= dt;
        en.state = 'TELEGRAPH';
        en.attackMode = 'STRIKE';
        en.telegraphCharge = Math.max(0.25, meta.meleeStrike / breachStrikeDur);
        if (meta.meleeStrike <= 0) {
          meta.meleeStrike = 0;
          en.state = 'ALERT';
          en.attackMode = undefined;
          en.telegraphCharge = 0;
        }
      } else if (barrier.planks > 0) {
        meta.swingTimer -= dt;
        if (meta.swingTimer > 0 && meta.swingTimer <= 0.34) {
          en.state = 'TELEGRAPH';
          en.attackMode = 'MELEE';
          en.telegraphCharge = Math.min(1, Math.max(0, (0.34 - meta.swingTimer) / 0.34));
        } else if (meta.swingTimer <= 0) {
          meta.swingTimer = breachInterval;
          meta.meleeStrike = breachStrikeDur;
          en.state = 'TELEGRAPH';
          en.attackMode = 'STRIKE';
          en.telegraphCharge = 1;
          barrier.planks = Math.max(0, barrier.planks - planksPerSwing);
          syncNachtBarrierTile(geo, barrier);
          en.animPhase += 1.4;
          result.dirtyPrompt = true;
          result.playClunk = true;
        }
      } else {
        meta.meleeStrike = 0;
        en.state = 'ALERT';
        en.attackMode = undefined;
        en.telegraphCharge = 0;
        meta.phase = 'ENTER';
      }
    } else if (meta.phase === 'ENTER') {
      if (meta.meleeWindup > 0 || (meta.meleeStrike && meta.meleeStrike > 0)) {
        meta.meleeWindup = 0;
        meta.meleeStrike = 0;
        en.state = 'ALERT';
        en.attackMode = undefined;
        en.telegraphCharge = 0;
      }
      if (barrier.planks > 0) {
        en.hoverOffset = 0;
        meta.phase = 'BREACH';
      } else if (Math.hypot(barrier.inX - en.x, barrier.inY - en.y) > 0.32) {
        stepSlide(barrier.inX, barrier.inY, chaseSpeed * dt, { x: barrier.x, y: barrier.y });
        const totalSpan = Math.max(0.5, Math.hypot(barrier.inX - barrier.outX, barrier.inY - barrier.outY));
        const prog = 1 - Math.hypot(barrier.inX - en.x, barrier.inY - en.y) / totalSpan;
        en.hoverOffset = Math.sin(Math.max(0, Math.min(1, prog)) * Math.PI) * 0.58;
      } else {
        en.hoverOffset = 0;
        meta.phase = 'CHASE';
      }
    }
  } else {
    if (en.hoverOffset) en.hoverOffset = 0;
    const meleeRange = isHound ? 1.38 : isHeavy ? 1.44 : 1.28;
    const windupDur = isHound ? 0.30 : isHeavy ? 0.62 : 0.42;
    const strikeDur = isHound ? 0.24 : isHeavy ? 0.36 : 0.28;
    const meleeDmg = isHound ? 16 : isHeavy ? 34 : 22;
    const meleeCd = isHound ? 1.15 : isHeavy ? 1.75 : 1.35;

    if (meta && meta.meleeStrike && meta.meleeStrike > 0) {
      meta.meleeStrike -= dt;
      en.state = 'TELEGRAPH';
      en.attackMode = 'STRIKE';
      en.telegraphCharge = Math.max(0.25, meta.meleeStrike / strikeDur);
      if (meta.meleeStrike <= 0) {
        meta.meleeStrike = 0;
        en.state = 'ALERT';
        en.attackMode = undefined;
        en.telegraphCharge = 0;
      }
    } else if (meta && meta.meleeWindup > 0) {
      meta.meleeWindup -= dt;
      en.state = 'TELEGRAPH';
      en.attackMode = 'MELEE';
      en.telegraphCharge = Math.min(1, Math.max(0, 1 - meta.meleeWindup / windupDur));
      if (meta.meleeWindup <= 0) {
        meta.meleeWindup = 0;
        meta.meleeStrike = strikeDur;
        en.state = 'TELEGRAPH';
        en.attackMode = 'STRIKE';
        en.telegraphCharge = 1;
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
            en.attackMode = 'MELEE';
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
    }
  | {
      kind: 'NACHT_PERK';
      id: string;
      title: string;
      subtitle: string;
      verb: string;
      perk: NachtPerkDef;
    }
  | {
      kind: 'NACHT_PAP';
      id: string;
      title: string;
      subtitle: string;
      verb: string;
    }
  | {
      kind: 'NACHT_RADIO';
      id: string;
      title: string;
      subtitle: string;
      verb: string;
    };

export function findNachtBarrierTarget(
  session: NachtSessionState,
  camX: number,
  camY: number,
  _dirX: number,
  _dirY: number,
  bestScore: number
): {
  score: number;
  target: Extract<NachtInteractTargetMatch, { kind: 'BARRIER' }>;
} | null {
  let score = bestScore;
  let match: Extract<NachtInteractTargetMatch, { kind: 'BARRIER' }> | null = null;
  const curFloor: 1 | 2 = camX < 32 ? 1 : 2;

  session.barriers.forEach((b, bi) => {
    if (b.planks >= b.maxPlanks) return;
    if (b.floor !== curFloor) return;
    const bDx = b.x + 0.5 - camX;
    const bDy = b.y + 0.5 - camY;
    const bDist = Math.hypot(bDx, bDy);
    if (bDist < 2.35 && bDist < score) {
      score = bDist;
      match = {
        kind: 'BARRIER',
        id: `${b.id}-${b.planks}`,
        title: `${b.label} [${b.planks}/${b.maxPlanks}]`,
        subtitle: b.planks === 0 ? 'BREACHED PERIMETER' : 'DAMAGED BARRICADE',
        verb: 'HOLD [E] REINFORCE BARRIER',
        barrierIdx: bi,
      };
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
      const effDoorCost = session.freePurchases ? 0 : door.cost;
      const canAfford = session.freePurchases || session.points >= effDoorCost;
      best = {
        kind: 'NACHT_DOOR',
        id: `${door.id}-${canAfford ? '1' : '0'}-${effDoorCost}`,
        title: `${door.label} [${effDoorCost} PTS]`,
        subtitle: `QUARANTINE ${door.kind} // ZONE: ${door.unlocksZone.replace('_', ' ')}`,
        verb: canAfford ? (door.kind === 'DOOR' ? 'OPEN BLAST DOOR' : 'CLEAR DEBRIS') : `NEED ${effDoorCost} PTS`,
        doorId: door.id,
      };
    }
  }

  const mapCfg = getNachtMapConfig(session.mapId);
  const curFloor: 1 | 2 = camX < 32 ? 1 : 2;
  for (const wb of mapCfg.wallBuys) {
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
          const isPap = Boolean(session.upgradedWeapons[wb.weaponKey]);
          const stats = getNachtWeaponEffectiveStats(session, wb.weaponKey);
          const rawAmmoCost = isPap ? Math.max(1500, wb.ammoCost * 2) : wb.ammoCost;
          const effAmmoCost = session.freePurchases ? 0 : rawAmmoCost;
          const ammoState = session.ammo[wb.weaponKey];
          const isFull = ammoState
            ? ammoState.mag >= stats.magSize && ammoState.reserve >= stats.maxReserve
            : false;
          const canAfford = session.freePurchases || session.points >= effAmmoCost;
          best = {
            kind: 'NACHT_WALLBUY',
            id: `${wb.id}-ammo-${isPap ? 'pap' : 'std'}-${isFull ? 'full' : canAfford ? '1' : '0'}-${effAmmoCost}`,
            title: `${isPap ? 'OVERCLOCKED ' : ''}${wb.label} AMMO [${effAmmoCost} PTS]`,
            subtitle: 'WALL BUY // AMMO RESUPPLY',
            verb: isFull ? 'AMMO FULL' : canAfford ? 'BUY AMMO' : `NEED ${effAmmoCost} PTS`,
            wallBuy: wb,
          };
        } else {
          const effBuyCost = session.freePurchases ? 0 : wb.cost;
          const canAfford = session.freePurchases || session.points >= effBuyCost;
          best = {
            kind: 'NACHT_WALLBUY',
            id: `${wb.id}-buy-${canAfford ? '1' : '0'}-${effBuyCost}`,
            title: `${wb.label} [${effBuyCost} PTS]`,
            subtitle: 'WALL BUY // CYBER ARMS',
            verb: canAfford ? `BUY ${wb.label}` : `NEED ${effBuyCost} PTS`,
            wallBuy: wb,
          };
        }
      }
    }
  }

  for (const perk of mapCfg.perks) {
    if (perk.floor !== curFloor) continue;
    const dx = perk.x + 0.5 - camX;
    const dy = perk.y + 0.5 - camY;
    const d = Math.hypot(dx, dy);
    if (d < 2.25) {
      const dot = (dx * dirX + dy * dirY) / Math.max(0.01, d);
      if (dot > 0.25 && d < score) {
        score = d;
        const owned = Boolean(session.perks[perk.id]);
        const effPerkCost = session.freePurchases ? 0 : perk.cost;
        const canAfford = session.freePurchases || session.points >= effPerkCost;
        best = {
          kind: 'NACHT_PERK',
          id: `nacht-perk-${perk.id}-${owned ? 'owned' : canAfford ? '1' : '0'}-${effPerkCost}`,
          title: `${perk.name} [${effPerkCost} PTS]`,
          subtitle: perk.subtitle,
          verb: owned ? 'CYBER-MOD INSTALLED' : canAfford ? `INSTALL ${perk.name}` : `NEED ${effPerkCost} PTS`,
          perk,
        };
      }
    }
  }

  const pap = session.packAPunch;
  if (curFloor === mapCfg.papPos.floor) {
    const dx = mapCfg.papPos.x + 0.5 - camX;
    const dy = mapCfg.papPos.y + 0.5 - camY;
    const d = Math.hypot(dx, dy);
    if (d < 2.45) {
      const dot = (dx * dirX + dy * dirY) / Math.max(0.01, d);
      if (dot > 0.25 && d < score) {
        score = d;
        if (pap.phase === 'FORGING' && pap.weaponId) {
          const papTitle = NACHT_PAP_NAMES[pap.weaponId];
          best = {
            kind: 'NACHT_PAP',
            id: `nacht-pap-forging-${pap.weaponId}`,
            title: `OVERCLOCKING // ${papTitle}`,
            subtitle: 'OVERCLOCK FORGE ACTIVE',
            verb: 'FORGING...',
          };
        } else if (pap.phase === 'READY' && pap.weaponId) {
          const papTitle = NACHT_PAP_NAMES[pap.weaponId];
          best = {
            kind: 'NACHT_PAP',
            id: `nacht-pap-ready-${pap.weaponId}-${Math.ceil(pap.timer)}`,
            title: `${papTitle} [${Math.ceil(pap.timer)}S]`,
            subtitle: 'OVERCLOCK FORGE // READY',
            verb: 'CLAIM OVERCLOCKED WEAPON',
          };
        } else {
          const activeWid = (session.weapons[session.activeWeaponSlot] ?? session.weapons[0] ?? 'PISTOL') as MegaWeaponId;
          const alreadyPap = Boolean(session.upgradedWeapons[activeWid]);
          const effPapCost = session.freePurchases ? 0 : NACHT_PAP_COST;
          const canAfford = session.freePurchases || session.points >= effPapCost;
          const baseName = WEAPON_DEFS[activeWid].hudName;
          best = {
            kind: 'NACHT_PAP',
            id: `nacht-pap-idle-${activeWid}-${alreadyPap ? 'max' : canAfford ? '1' : '0'}-${effPapCost}`,
            title: `OVERCLOCK FORGE [${effPapCost} PTS]`,
            subtitle: alreadyPap ? `${NACHT_PAP_NAMES[activeWid]} // MAX TIER` : `PACK-A-PUNCH // UPGRADE ${baseName}`,
            verb: alreadyPap ? 'ALREADY OVERCLOCKED' : canAfford ? `UPGRADE ${baseName}` : `NEED ${effPapCost} PTS`,
          };
        }
      }
    }
  }

  if (curFloor === mapCfg.radioPos.floor) {
    const dx = mapCfg.radioPos.x + 0.5 - camX;
    const dy = mapCfg.radioPos.y + 0.5 - camY;
    const d = Math.hypot(dx, dy);
    if (d < 2.25) {
      const dot = (dx * dirX + dy * dirY) / Math.max(0.01, d);
      if (dot > 0.25 && d < score) {
        score = d;
        best = {
          kind: 'NACHT_RADIO',
          id: `nacht-radio-${session.radioOn ? 'on' : 'off'}`,
          title: 'BUNKER RADIO // SIGNAL 115',
          subtitle: session.radioOn ? 'TRANSMISSION ACTIVE // EASTER EGG AUDIO' : 'ENCRYPTED CARRIER SIGNAL DETECTED',
          verb: session.radioOn ? 'MUTE TRANSMITTER' : 'TUNE RADIO',
        };
      }
    }
  }

  const box = session.mysteryBox;
  if (box.phase !== 'COOLDOWN' && curFloor === mapCfg.mysteryBoxPos.floor) {
    const dx = mapCfg.mysteryBoxPos.x + 0.5 - camX;
    const dy = mapCfg.mysteryBoxPos.y + 0.5 - camY;
    const d = Math.hypot(dx, dy);
    if (d < 2.35) {
      const dot = (dx * dirX + dy * dirY) / Math.max(0.01, d);
      if (dot > 0.28 && d < score) {
        score = d;
        if (box.phase === 'IDLE') {
          const effBoxCost = session.freePurchases ? 0 : NACHT_MYSTERY_BOX_COST;
          const canAfford = session.freePurchases || session.points >= effBoxCost;
          best = {
            kind: 'NACHT_BOX',
            id: `nacht-box-idle-${canAfford ? '1' : '0'}-${effBoxCost}`,
            title: `MYSTERY BOX [${effBoxCost} PTS]`,
            subtitle: 'QUARANTINE CACHE // RANDOM ARMAMENT',
            verb: canAfford ? 'OPEN MYSTERY BOX' : `NEED ${effBoxCost} PTS`,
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

export function buildNachtCoopWorldSnap(
  session: NachtSessionState,
  enemies: FpsMegaEnemy[]
): import('./nachtCoop').NachtCoopWorldSnap {
  return {
    round: session.round,
    wavePhase: session.wavePhase,
    phaseTimer: session.phaseTimer,
    isHoundWave: session.isHoundWave,
    remainingToSpawn: session.remainingToSpawn,
    totalInRound: session.totalInRound,
    bannerText: session.bannerText,
    bannerSub: session.bannerSub,
    bannerTimer: session.bannerTimer,
    bannerTone: session.bannerTone,
    doublePointsTimer: session.doublePointsTimer,
    instaKillTimer: session.instaKillTimer,
    nukeFlashTimer: session.nukeFlashTimer,
    radioOn: session.radioOn,
    barriers: session.barriers.map((b) => ({ id: b.id, planks: b.planks })),
    doors: session.doors.map((d) => ({ id: d.id, unlocked: d.unlocked })),
    unlockedZones: { ...session.unlockedZones },
    mysteryBox: {
      phase: session.mysteryBox.phase,
      timer: session.mysteryBox.timer,
      displayWeapon: session.mysteryBox.displayWeapon,
      resultWeapon: session.mysteryBox.resultWeapon,
    },
    drops: session.drops.map((dr) => ({
      id: dr.id,
      kind: dr.kind,
      x: +dr.x.toFixed(2),
      y: +dr.y.toFixed(2),
      life: +dr.life.toFixed(2),
      bobPhase: +dr.bobPhase.toFixed(2),
    })),
    enemies: enemies
      .filter((e) => e.state !== 'DEAD' || (e.flinch ?? 0) > 0.01)
      .map((e) => ({
        id: e.id,
        kind: e.kind,
        x: +e.x.toFixed(2),
        y: +e.y.toFixed(2),
        hp: Math.max(0, Math.round(e.hp)),
        maxHp: Math.max(1, Math.round(e.maxHp)),
        state: e.state,
        flinch: +(e.flinch ?? 0).toFixed(2),
        hoverOffset: +(e.hoverOffset ?? 0).toFixed(2),
        telegraphCharge: +(e.telegraphCharge ?? 0).toFixed(2),
        attackMode: e.attackMode,
      })),
  };
}

export function applyNachtCoopWorldSnap(
  session: NachtSessionState,
  snap: import('./nachtCoop').NachtCoopWorldSnap,
  geo: NachtGridLike | null | undefined,
  enemies: FpsMegaEnemy[],
  enemyTargets: Map<string, { x: number; y: number }>
): { dirtyAutomap: boolean; dirtyPrompt: boolean; radioChanged: boolean } {
  let dirtyAutomap = false;
  let dirtyPrompt = false;
  const radioChanged = session.radioOn !== snap.radioOn;

  session.round = snap.round;
  session.wavePhase = snap.wavePhase;
  session.phaseTimer = snap.phaseTimer;
  session.isHoundWave = snap.isHoundWave;
  session.remainingToSpawn = snap.remainingToSpawn;
  session.totalInRound = snap.totalInRound;
  session.bannerText = snap.bannerText;
  session.bannerSub = snap.bannerSub;
  session.bannerTimer = snap.bannerTimer;
  session.bannerTone = snap.bannerTone;
  session.doublePointsTimer = snap.doublePointsTimer;
  session.instaKillTimer = snap.instaKillTimer;
  session.nukeFlashTimer = snap.nukeFlashTimer;
  session.radioOn = snap.radioOn;
  session.unlockedZones = { ...snap.unlockedZones };

  for (const sb of snap.barriers) {
    const localB = session.barriers.find((b) => b.id === sb.id);
    if (localB && localB.planks !== sb.planks) {
      localB.planks = sb.planks;
      syncNachtBarrierTile(geo, localB);
      dirtyPrompt = true;
    }
  }

  for (const sd of snap.doors) {
    const localD = session.doors.find((d) => d.id === sd.id);
    if (localD && localD.unlocked !== sd.unlocked) {
      localD.unlocked = sd.unlocked;
      syncNachtDoorTiles(geo, localD);
      dirtyAutomap = true;
      dirtyPrompt = true;
    }
  }

  if (
    session.mysteryBox.phase !== snap.mysteryBox.phase ||
    session.mysteryBox.displayWeapon !== snap.mysteryBox.displayWeapon
  ) {
    dirtyPrompt = true;
  }
  session.mysteryBox.phase = snap.mysteryBox.phase;
  session.mysteryBox.timer = snap.mysteryBox.timer;
  session.mysteryBox.displayWeapon = snap.mysteryBox.displayWeapon as MegaWeaponId | null;
  session.mysteryBox.resultWeapon = snap.mysteryBox.resultWeapon as MegaWeaponId | null;

  session.drops = snap.drops.map((dr) => ({
    id: dr.id,
    kind: dr.kind as NachtPowerUpKind,
    x: dr.x,
    y: dr.y,
    floor: (dr.x < 32 ? 1 : 2) as 1 | 2,
    life: dr.life,
    maxLife: 30,
    bobPhase: dr.bobPhase,
  }));

  const seenIds = new Set<string>();
  const byId = new Map(enemies.map((e) => [e.id, e]));
  for (const se of snap.enemies) {
    seenIds.add(se.id);
    enemyTargets.set(se.id, { x: se.x, y: se.y });
    const existing = byId.get(se.id);
    if (existing) {
      existing.hp = se.hp;
      existing.maxHp = se.maxHp;
      existing.state = se.state as FpsMegaEnemy['state'];
      existing.flinch = se.flinch;
      existing.hoverOffset = se.hoverOffset;
      existing.telegraphCharge = se.telegraphCharge;
      existing.attackMode = se.attackMode as FpsMegaEnemy['attackMode'];
      if (Math.hypot(se.x - existing.x, se.y - existing.y) > 5) {
        existing.x = se.x;
        existing.y = se.y;
      }
    } else {
      enemies.push({
        id: se.id,
        kind: se.kind as FpsMegaEnemy['kind'],
        x: se.x,
        y: se.y,
        hp: se.hp,
        maxHp: se.maxHp,
        state: se.state as FpsMegaEnemy['state'],
        flinch: se.flinch,
        hoverOffset: se.hoverOffset,
        telegraphCharge: se.telegraphCharge,
        attackMode: se.attackMode as FpsMegaEnemy['attackMode'],
        hurtFlash: 0,
        animPhase: 0,
      });
    }
  }

  for (let i = enemies.length - 1; i >= 0; i--) {
    if (!seenIds.has(enemies[i].id)) {
      enemyTargets.delete(enemies[i].id);
      enemies.splice(i, 1);
    }
  }

  return { dirtyAutomap, dirtyPrompt, radioChanged };
}
