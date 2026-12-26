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
// Burrowing Claws
// ---------------------------------------------------------------------------
export interface ClawsProfile {
  /** Wall HP one blow takes off salt or stone (salt 14, stone 24). */
  dig: number;
  diceSides: number;
  basePV: number;
  maxPV: number;
}

export function getClawsProfile(rank: number): ClawsProfile {
  const r = clampRank(rank);
  return { dig: 4 + r, diceSides: 6 + 2 * Math.floor((r - 1) / 3), basePV: 4 + r, maxPV: 7 + r };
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
    // Past rank 9 (surges only) the rest keeps five turns ahead of the phase, or it would never end.
    cooldown: Math.max(18, 30 - 2 * r, 4 + r + 5),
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

// ---------------------------------------------------------------------------
// Phase 13.3: Physical & Mental Mutation Expansion
// ---------------------------------------------------------------------------

export interface MultipleLegsProfile {
  moveSpeedBonus: number;
  carryCapBonus: number;
  sprintBonusTurns: number;
  hazardAvoidBonus: number;
}

export function getMultipleLegsProfile(rank: number): MultipleLegsProfile {
  const r = clampRank(rank);
  return {
    moveSpeedBonus: 15 + 5 * r,
    carryCapBonus: 25 + 15 * r,
    sprintBonusTurns: 1 + Math.floor(r / 2),
    hazardAvoidBonus: Math.min(0.25, 0.06 + 0.03 * r),
  };
}

export interface PhotosyntheticProfile {
  active: boolean;
  peak: boolean;
  quicknessBonus: number;
  thirstMult: number;
  regenInterval: number;
}

/** Open-sky daylight photosynthesis tied to tobTime.ts phases; dormant underground or at night. */
export function getPhotosyntheticProfile(
  rank: number,
  phase: string,
  depth: number
): PhotosyntheticProfile {
  if (depth !== 0 || phase === 'night' || phase === 'midnight') {
    return { active: false, peak: false, quicknessBonus: 0, thirstMult: 1, regenInterval: 0 };
  }
  const r = clampRank(rank);
  if (phase === 'high_sun') {
    return {
      active: true,
      peak: true,
      quicknessBonus: 8 + 3 * r,
      thirstMult: Math.max(0.35, Number((0.65 - 0.05 * r).toFixed(2))),
      regenInterval: Math.max(3, 7 - r),
    };
  }
  return {
    active: true,
    peak: false,
    quicknessBonus: 4 + 2 * r,
    thirstMult: Math.max(0.45, Number((0.78 - 0.05 * r).toFixed(2))),
    regenInterval: Math.max(4, 10 - r),
  };
}

export interface CryoGlandsProfile {
  diceCount: number;
  diceSides: number;
  dmgBonus: number;
  tempDelta: number;
  freezeTurns: number;
  iceTurns: number;
  range: number;
  cooldown: number;
}

export function getCryoGlandsProfile(rank: number): CryoGlandsProfile {
  const r = clampRank(rank);
  return {
    diceCount: 1 + Math.floor(r / 3),
    diceSides: 6,
    dmgBonus: r * 2,
    tempDelta: -(45 + r * 12),
    freezeTurns: Math.min(4, 1 + Math.floor((r + 1) / 2)),
    iceTurns: 8 + r * 3,
    range: 6,
    cooldown: Math.max(10, 16 - r),
  };
}

export function getCryoGlandsCooldownFloor(freezeTurns: number): number {
  return freezeTurns + 5;
}

export interface CorrosiveGasProfile {
  duration: number;
  radius: number;
  dmgPerTurn: number;
  cooldown: number;
}

export function getCorrosiveGasProfile(rank: number): CorrosiveGasProfile {
  const r = clampRank(rank);
  const duration = Math.min(8, 4 + Math.floor((r + 1) / 2));
  return {
    duration,
    radius: r >= 4 ? 2 : 1,
    dmgPerTurn: 2 + r,
    cooldown: Math.max(duration + 6, 20 - r),
  };
}

export function getCorrosiveGasCooldownFloor(duration: number): number {
  return duration + 5;
}

export interface SunderMindProfile {
  diceCount: number;
  diceSides: number;
  dmgBonus: number;
  maShred: number;
  shredTurns: number;
}

/** Pass effective (Ego-inclusive) rank. */
export function getSunderMindProfile(effectiveRank: number): SunderMindProfile {
  const r = clampRank(effectiveRank);
  return {
    diceCount: 2,
    diceSides: 6,
    dmgBonus: r * 2,
    maShred: Math.min(6, 2 + Math.floor(r / 2)),
    shredTurns: 4,
  };
}

/** Takes base rank so Ego boosts potency/contests without double-compressing cooldown. */
export function getSunderMindCooldown(baseRank: number): number {
  return Math.max(7, 13 - clampRank(baseRank));
}

export interface ClairvoyanceProfile {
  radius: number;
  duration: number;
  cooldown: number;
}

export function getClairvoyanceProfile(effectiveRank: number): ClairvoyanceProfile {
  const r = clampRank(effectiveRank);
  const duration = Math.min(12, 4 + r);
  return {
    radius: Math.min(8, 3 + Math.floor((r + 1) / 2)),
    duration,
    cooldown: Math.max(duration + 6, 22 - Math.floor(r / 2)),
  };
}

export function getClairvoyanceCooldownFloor(duration: number): number {
  return duration + 5;
}

export interface MentalMirrorProfile {
  passiveMA: number;
  activeMA: number;
  reflectDmgBonus: number;
  duration: number;
  cooldown: number;
}

export function getMentalMirrorProfile(effectiveRank: number): MentalMirrorProfile {
  const r = clampRank(effectiveRank);
  const duration = Math.min(8, 3 + Math.floor((r + 1) / 2));
  return {
    passiveMA: Math.min(6, 2 + Math.floor((r - 1) / 2)),
    activeMA: 4,
    reflectDmgBonus: r * 2,
    duration,
    cooldown: Math.max(duration + 8, 18),
  };
}

export function getMentalMirrorCooldownFloor(duration: number): number {
  return duration + 5;
}

export interface ForceWallProfile {
  length: number;
  duration: number;
  cooldown: number;
}

export function getForceWallProfile(effectiveRank: number): ForceWallProfile {
  const r = clampRank(effectiveRank);
  const duration = Math.min(10, 4 + r);
  return {
    length: r >= 4 ? 5 : 3,
    duration,
    cooldown: Math.max(duration + 7, 17),
  };
}

export function getForceWallCooldownFloor(duration: number): number {
  return duration + 5;
}
