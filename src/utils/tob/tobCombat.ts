export type CombatVerbId = 'charge' | 'juke' | 'disarm';

export type CombatCooldowns = Partial<Record<CombatVerbId, number>>;

export interface CombatVerbDef {
  id: CombatVerbId;
  name: string;
  hotkey: string;
  cooldown: number;
  summary: string;
}

export const COMBAT_VERB_DEFS: Record<CombatVerbId, CombatVerbDef> = {
  charge: {
    id: 'charge',
    name: 'Charge',
    hotkey: '⇧C',
    cooldown: 8,
    summary: 'Rush 2–5 tiles in a clear line and strike with +2 Penetration.',
  },
  juke: {
    id: 'juke',
    name: 'Juke',
    hotkey: '⇧J',
    cooldown: 6,
    summary: 'Free-action sidestep or position swap with an adjacent creature (0 energy).',
  },
  disarm: {
    id: 'disarm',
    name: 'Disarm',
    hotkey: '⇧D',
    cooldown: 7,
    summary: 'Contested AGI vs STR check to rip a foe’s weapon onto the floor.',
  },
};

export interface CombatPoint {
  x: number;
  y: number;
}

export function chebyshevDist(ax: number, ay: number, bx: number, by: number): number {
  return Math.max(Math.abs(ax - bx), Math.abs(ay - by));
}

export function getVisibleHostiles<
  TActor extends { id: string; x: number; y: number; hp: number; isFollower?: boolean; isDormantBody?: boolean },
  TState extends { player: { x: number; y: number }; enemies: TActor[]; visible: Uint8Array }
>(
  state: TState,
  idxOfFn: (x: number, y: number) => number,
  isHostileFn: (s: TState, a: TActor) => boolean
): TActor[] {
  return state.enemies
    .filter(
      (e) =>
        e.hp > 0 &&
        !e.isFollower &&
        !e.isDormantBody &&
        state.visible[idxOfFn(e.x, e.y)] === 1 &&
        isHostileFn(state, e)
    )
    .sort((a, b) => {
      const da = chebyshevDist(state.player.x, state.player.y, a.x, a.y);
      const db = chebyshevDist(state.player.x, state.player.y, b.x, b.y);
      if (da !== db) return da - db;
      return a.id.localeCompare(b.id);
    });
}

export function getValidLockedTarget<
  TActor extends { id: string; x: number; y: number; hp: number; isFollower?: boolean; isDormantBody?: boolean },
  TState extends { player: { x: number; y: number }; enemies: TActor[]; visible: Uint8Array; lockedTargetId?: string | null }
>(
  state: TState,
  idxOfFn: (x: number, y: number) => number,
  isHostileFn: (s: TState, a: TActor) => boolean
): TActor | null {
  if (!state.lockedTargetId) return null;
  const target = state.enemies.find((e) => e.id === state.lockedTargetId && e.hp > 0);
  if (!target) return null;
  if (state.visible[idxOfFn(target.x, target.y)] !== 1) return null;
  if (target.isFollower || target.isDormantBody || !isHostileFn(state, target)) return null;
  return target;
}

export function cycleLockedTargetId<
  TActor extends { id: string; x: number; y: number; hp: number; isFollower?: boolean; isDormantBody?: boolean },
  TState extends { player: { x: number; y: number }; enemies: TActor[]; visible: Uint8Array; lockedTargetId?: string | null }
>(
  state: TState,
  idxOfFn: (x: number, y: number) => number,
  isHostileFn: (s: TState, a: TActor) => boolean
): TActor | null {
  const hostiles = getVisibleHostiles(state, idxOfFn, isHostileFn);
  if (hostiles.length === 0) return null;
  if (!state.lockedTargetId) return hostiles[0];
  const curIdx = hostiles.findIndex((h) => h.id === state.lockedTargetId);
  if (curIdx === -1) return hostiles[0];
  return hostiles[(curIdx + 1) % hostiles.length];
}

/**
 * Traces a straight Bresenham line from player to target (range 2–5) and returns
 * the tile immediately before the target if every intervening tile is clear.
 */
export function findChargeLandingTile(
  startX: number,
  startY: number,
  targetX: number,
  targetY: number,
  isClearTile: (x: number, y: number) => boolean
): CombatPoint | null {
  const dist = chebyshevDist(startX, startY, targetX, targetY);
  if (dist < 2 || dist > 5) return null;

  const line: CombatPoint[] = [];
  let x0 = startX;
  let y0 = startY;
  const dx = Math.abs(targetX - x0);
  const dy = Math.abs(targetY - y0);
  const sx = x0 < targetX ? 1 : -1;
  const sy = y0 < targetY ? 1 : -1;
  let err = dx - dy;

  while (true) {
    line.push({ x: x0, y: y0 });
    if (x0 === targetX && y0 === targetY) break;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      x0 += sx;
    }
    if (e2 < dx) {
      err += dx;
      y0 += sy;
    }
  }

  if (line.length < 3) return null;
  for (let i = 1; i < line.length - 1; i++) {
    if (!isClearTile(line[i].x, line[i].y)) return null;
  }
  return line[line.length - 2];
}

const NATURAL_BODY_WEAPON_RE =
  /claw|fang|bite|tooth|teeth|sting|horn|tusk|pseudopod|tendril|fist|unarmed|slam|tail|beak|mandible|acid|spit|slime|spore|maw|hoof|talon|pincer|lash|tentacle/i;

type WeaponClass = 'long_blade' | 'axe' | 'short_blade' | 'cudgel';

/** A melee weapon's class: its own, or read from its name. The oldest templates carry none, so ask this and never the field. */
export function inferWeaponClass(item: { name?: string; weaponClass?: WeaponClass }): WeaponClass {
  if (item.weaponClass) return item.weaponClass;
  const n = (item.name ?? '').toLowerCase();
  if (n.includes('dagger') || n.includes('short sword') || n.includes('knife')) return 'short_blade';
  if (n.includes('axe') || n.includes('cleaver')) return 'axe';
  if (n.includes('cudgel') || n.includes('hammer') || n.includes('maul') || n.includes('mace') || n.includes('club') || n.includes('staff')) {
    return 'cudgel';
  }
  return 'long_blade';
}

export function isManufacturedWeaponName(name: string): boolean {
  return !NATURAL_BODY_WEAPON_RE.test(name);
}

/**
 * Picks the best single step toward `target`, preferring hazard-aware pathing to an
 * open tile adjacent to the target, with a safe greedy fallback.
 */
export function pickApproachStep(
  startX: number,
  startY: number,
  targetX: number,
  targetY: number,
  isWalkableUnoccupied: (x: number, y: number) => boolean,
  getPathTo: (gx: number, gy: number) => CombatPoint[]
): CombatPoint | null {
  const adjCandidates: CombatPoint[] = [];
  for (let oy = -1; oy <= 1; oy++) {
    for (let ox = -1; ox <= 1; ox++) {
      if (ox === 0 && oy === 0) continue;
      const ax = targetX + ox;
      const ay = targetY + oy;
      if (isWalkableUnoccupied(ax, ay)) {
        adjCandidates.push({ x: ax, y: ay });
      }
    }
  }

  adjCandidates.sort(
    (a, b) => chebyshevDist(startX, startY, a.x, a.y) - chebyshevDist(startX, startY, b.x, b.y)
  );

  let bestPath: CombatPoint[] | null = null;
  for (const goal of adjCandidates.slice(0, 4)) {
    const p = getPathTo(goal.x, goal.y);
    if (p.length > 0 && (!bestPath || p.length < bestPath.length)) {
      bestPath = p;
    }
  }
  if (bestPath && bestPath.length > 0) {
    return bestPath[0];
  }

  // Greedy fallback minimizing distance to target
  let bestStep: CombatPoint | null = null;
  let bestScore = chebyshevDist(startX, startY, targetX, targetY) + 1;
  for (let oy = -1; oy <= 1; oy++) {
    for (let ox = -1; ox <= 1; ox++) {
      if (ox === 0 && oy === 0) continue;
      const nx = startX + ox;
      const ny = startY + oy;
      if (!isWalkableUnoccupied(nx, ny)) continue;
      const score = Math.hypot(targetX - nx, targetY - ny);
      if (score < bestScore) {
        bestScore = score;
        bestStep = { x: nx, y: ny };
      }
    }
  }
  return bestStep;
}


// ============================================================================
// Phase 5.2: Exploding Penetration (Uncapped STR / Vibro) & QN/MS Speed Split
// ============================================================================
export function rollExplodingD10Minus2Fn(
  randIntFn: (min: number, max: number) => number
): number {
  let total = 0;
  for (let guard = 0; guard < 8; guard++) {
    const r = randIntFn(1, 10) - 2;
    total += r;
    if (r < 8) break;
  }
  return total;
}

/**
 * True Qud penetration:
 * - Rolls 3x (currentPV + exploding(1d10 - 2)) vs AV.
 * - Excess Strength past maxPV stays in poolPV and absorbs the -2 decay
 *   before touching maxPV on subsequent tiers.
 * - Vibro weapons match defender AV on tier 0 (+ bonusPV), ignoring STR.
 */
export function rollQudPenetrations(
  randIntFn: (min: number, max: number) => number,
  uncappedPV: number,
  av: number,
  maxPV?: number,
  isVibro = false,
  bonusPV = 0
): number {
  let penetrations = 0;
  let poolPV = (isVibro ? av : uncappedPV) + bonusPV;
  const capPV = isVibro || maxPV === undefined ? undefined : maxPV + bonusPV;

  for (let tier = 0; tier < 10; tier++) {
    const currentPV = capPV !== undefined ? Math.min(capPV, poolPV) : poolPV;
    let beats = 0;
    for (let k = 0; k < 3; k++) {
      const roll = currentPV + rollExplodingD10Minus2Fn(randIntFn);
      if (roll > av) beats++;
    }
    if (beats === 0) break;
    penetrations++;
    if (beats < 3) break;
    poolPV -= 2;
  }
  return penetrations;
}

/** Exact odds that one exploding (1d10 - 2) roll lands above `need`. Mirrors rollExplodingD10Minus2Fn. */
export function chanceExplodingD10Above(need: number, guard = 0): number {
  let hits = 0;
  for (let r = 1; r <= 9; r++) if (r - 2 > need) hits++;
  const exploded = guard >= 7 ? (8 > need ? 1 : 0) : chanceExplodingD10Above(need - 8, guard + 1);
  return (hits + exploded) / 10;
}

/** Mean result of rollQudPenetrations for the same inputs, with no dice rolled. */
export function expectedQudPenetrations(uncappedPV: number, av: number, maxPV?: number, isVibro = false): number {
  let pool = isVibro ? av : uncappedPV;
  const cap = isVibro ? undefined : maxPV;
  let reach = 1;
  let mean = 0;
  for (let tier = 0; tier < 10; tier++) {
    const p = chanceExplodingD10Above(av - (cap !== undefined ? Math.min(cap, pool) : pool));
    mean += reach * (1 - (1 - p) ** 3);
    reach *= p ** 3;
    pool -= 2;
  }
  return mean;
}

export interface ThreatRating {
  label: 'Trifling' | 'Easy' | 'Fair' | 'Risky' | 'Deadly' | 'Hopeless';
  color: string;
}

/**
 * Names a one-on-one fight by how many times over the pilgrim would win the race to zero HP:
 * 1 means both fall together, above 1 favours the pilgrim.
 */
export function rateThreat(advantage: number): ThreatRating {
  if (advantage >= 8) return { label: 'Trifling', color: '#94a3b8' };
  if (advantage >= 3) return { label: 'Easy', color: '#4ade80' };
  if (advantage >= 1.6) return { label: 'Fair', color: '#a3e635' };
  if (advantage >= 1) return { label: 'Risky', color: '#fde047' };
  if (advantage >= 0.5) return { label: 'Deadly', color: '#fb923c' };
  return { label: 'Hopeless', color: '#ef4444' };
}

export function computeEffectiveQuickness(
  baseQuickness: number,
  gearQuicknessBonus: number,
  extraBonus = 0
): number {
  return Math.max(25, Math.round((baseQuickness || 100) + gearQuicknessBonus + extraBonus));
}

export function computeEffectiveMoveSpeed(
  baseMoveSpeed: number,
  gearMoveSpeedBonus: number,
  isSprinting: boolean,
  isOverburdenedFlag: boolean
): number {
  const raw = (baseMoveSpeed || 100) + gearMoveSpeedBonus + (isSprinting ? 100 : 0);
  const scaled = isOverburdenedFlag ? raw * 0.5 : raw;
  return Math.max(25, Math.round(scaled));
}

export function computeMoveEnergyCost(moveSpeed: number): number {
  const safeMs = Math.max(25, moveSpeed || 100);
  return Math.max(20, Math.round((100 * 100) / safeMs));
}

// ----------------------------------------------------------------------------
// Severing: the odds that a wound from a weapon that can sever takes a limb.
// ----------------------------------------------------------------------------
/** Turns after losing a limb in which one of the pilgrim's side cannot lose another. */
export const LIMB_GUARD_TURNS = 12;

/**
 * Against the pilgrim and their companions a creature severs far less often than a pilgrim's own axe does:
 * limbs do not grow back without Regeneration, and at the shared odds one Mantis Stalker took about a limb
 * every three turns (five from one level 6 pilgrim). 0 means no roll is needed. Pure.
 */
export function getSeverChance(i: { crit: boolean; pens: number; nanon: boolean; onPilgrimSide: boolean; guarded: boolean }): number {
  if (!i.crit && i.pens < 2) return 0;
  if (!i.onPilgrimSide) return i.crit ? 1 : i.nanon ? 0.6 : 0.35;
  if (i.guarded) return 0;
  return i.crit ? 0.35 : i.nanon ? 0.2 : 0.1;
}
