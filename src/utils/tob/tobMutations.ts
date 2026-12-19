// ============================================================================
// Phase 11.3: Mutation scaling profiles
//
// Pure rank -> numbers helpers for the early mutations. Physical mutations take the base
// rank. Mental ones take getEffectiveMutationRank(), which already includes the Ego modifier,
// so nothing in this file may look at Ego.
// ============================================================================

const clampRank = (rank: number): number => Math.max(1, Math.floor(rank) || 1);

// ---------------------------------------------------------------------------
// Electrical Generation: a bodily capacitor. Charge builds on its own; a discharge spends it all.
// ---------------------------------------------------------------------------
export interface ElectricalProfile {
  maxCharges: number;
  /** Turns to build one charge. */
  chargeInterval: number;
  /** Turns a full capacitor needs to push one unit into a drained power cell. */
  cellTrickleInterval: number;
  /** Flat damage added to each 1d4 charge die. */
  dmgPerCharge: number;
  /** Fraction of incoming shock damage ignored. */
  shockResist: number;
  radius: number;
  cooldown: number;
}

export function getElectricalProfile(rank: number): ElectricalProfile {
  const r = clampRank(rank);
  const chargeInterval = Math.max(2, 4 - Math.floor(r / 2));
  return {
    maxCharges: 3 + r,
    chargeInterval,
    cellTrickleInterval: chargeInterval * 8,
    dmgPerCharge: Math.floor(r / 2),
    shockResist: Math.min(0.9, 0.3 + 0.1 * r),
    radius: 3,
    cooldown: 3,
  };
}

export function getDischargeStunChance(charges: number): number {
  return Math.min(0.6, 0.15 + 0.05 * Math.max(0, charges));
}

// ---------------------------------------------------------------------------
// Horns: a natural weapon that gores on the charge.
// ---------------------------------------------------------------------------
export interface HornsProfile {
  diceSides: number;
  dmgBonus: number;
  basePV: number;
  maxPV: number;
  hitBonus: number;
  bleedChance: number;
  bleedTurns: number;
  /** Extra penetration on a charge, on top of the charge verb's own +2. */
  chargePV: number;
}

const HORN_DICE: ReadonlyArray<readonly [sides: number, bonus: number]> = [
  [6, 0],
  [6, 1],
  [8, 1],
  [8, 2],
  [10, 2],
];

export function getHornsProfile(rank: number): HornsProfile {
  const r = clampRank(rank);
  const [diceSides, dmgBonus] = HORN_DICE[Math.min(HORN_DICE.length, r) - 1];
  return {
    diceSides,
    dmgBonus,
    basePV: 5 + r,
    maxPV: 8 + r,
    hitBonus: Math.floor(r / 2),
    bleedChance: Math.min(0.75, 0.15 + 0.1 * r),
    bleedTurns: 2 + r,
    chargePV: 1 + Math.floor(r / 3),
  };
}

// ---------------------------------------------------------------------------
// Phasing
// ---------------------------------------------------------------------------
export interface PhasingProfile {
  duration: number;
  cooldown: number;
  /** HP lost when matter closes around you. Never lethal (the engine clamps it). */
  shuntDamage: number;
}

export function getPhasingProfile(rank: number): PhasingProfile {
  const r = clampRank(rank);
  return {
    duration: 4 + r,
    // Being untouchable for the whole duration has to be paid for with real downtime.
    cooldown: Math.max(18, 30 - 2 * r),
    shuntDamage: Math.max(4, 14 - 2 * r),
  };
}

/** Nearest open tile to rematerialise on. Hazardous footing is used only when much closer. */
export function findPhaseExit(
  x: number,
  y: number,
  mapW: number,
  mapH: number,
  isOpen: (x: number, y: number) => boolean,
  isHazard: (x: number, y: number) => boolean
): { x: number; y: number } | null {
  let best: { x: number; y: number } | null = null;
  let bestScore = Infinity;
  for (let ty = 0; ty < mapH; ty++) {
    for (let tx = 0; tx < mapW; tx++) {
      if ((tx === x && ty === y) || !isOpen(tx, ty)) continue;
      const score = Math.hypot(tx - x, ty - y) + (isHazard(tx, ty) ? 4 : 0);
      if (score < bestScore) {
        bestScore = score;
        best = { x: tx, y: ty };
      }
    }
  }
  return best;
}

// ---------------------------------------------------------------------------
// Beguiling / Domination / Temporal Fugue (pass the effective, Ego-inclusive rank unless noted)
// ---------------------------------------------------------------------------
export interface BeguilingProfile {
  followerCap: number;
  bonusHp: number;
}

export function getBeguilingProfile(effectiveRank: number): BeguilingProfile {
  const r = clampRank(effectiveRank);
  return { followerCap: Math.min(3, 1 + Math.floor(r / 4)), bonusHp: 4 * r };
}

/** Takes the base rank: Ego already helps win the contest, it should not also shorten the wait. */
export function getBeguilingCooldown(baseRank: number): number {
  return Math.max(12, 24 - 2 * clampRank(baseRank));
}

export function getDominationDuration(effectiveRank: number): number {
  return 20 + clampRank(effectiveRank) * 5;
}

/** Takes the base rank. */
export function getDominationCooldown(baseRank: number): number {
  return Math.max(20, 38 - 3 * clampRank(baseRank));
}

/** Damage an abandoned body can soak before the pain drags the mind home. */
export function getTetherPainThreshold(bodyMaxHp: number): number {
  return Math.max(3, Math.ceil(bodyMaxHp * 0.12));
}

export interface FugueProfile {
  cloneCount: number;
  duration: number;
  cooldown: number;
}

export function getFugueProfile(effectiveRank: number): FugueProfile {
  const r = clampRank(effectiveRank);
  const duration = Math.min(24, 10 + r * 2);
  return {
    cloneCount: Math.min(4, 1 + Math.floor(r / 2)),
    duration,
    cooldown: duration + Math.max(8, 20 - r * 2),
  };
}

/** Fugue cooldowns never drop below this, so one set of clones always dissolves before the next. */
export function getFugueCooldownFloor(duration: number): number {
  return duration + 4;
}

export interface ForceBubbleProfile {
  duration: number;
  cooldown: number;
}

/**
 * Force Bubble scaling (pass effective, Ego-inclusive rank).
 * Duration caps at 10t so high-Ego espers cannot stretch uptime indefinitely, and the cooldown
 * floor guarantees a real vulnerability window even at maximum Willpower + Two-Headed.
 */
export function getForceBubbleProfile(effectiveRank: number): ForceBubbleProfile {
  const r = clampRank(effectiveRank);
  const duration = Math.min(10, 5 + r);
  return {
    duration,
    cooldown: Math.max(duration + 8, 18),
  };
}

/** Force Bubble cooldown never drops below duration + 5, leaving a true vulnerability window. */
export function getForceBubbleCooldownFloor(duration: number): number {
  return duration + 5;
}

// ---------------------------------------------------------------------------
// Phase 9 passives (effective rank; every point of rank now buys something)
// ---------------------------------------------------------------------------
export function getRecallXpMultiplier(effectiveRank: number): number {
  return Math.min(1.6, 1.2 + 0.05 * clampRank(effectiveRank));
}

export function getBorrowedYearsHealFraction(effectiveRank: number): number {
  return Math.min(0.75, 0.35 + 0.05 * clampRank(effectiveRank));
}

export function getBorrowedYearsCooldown(effectiveRank: number): number {
  return Math.max(16, 32 - 2 * clampRank(effectiveRank));
}

export function getDowsingCooldown(effectiveRank: number): number {
  return Math.max(15, 45 - 5 * clampRank(effectiveRank));
}
