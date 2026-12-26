/**
 * Pure tactical helpers for the engine-level pilgrim (scripts/tob-pilgrim-bot.ts): no engine import, no RNG.
 * The bot asks these in a fixed order each combat beat: dodge a telegraph, triage, shoot, then melee.
 * Drafted by Gemini and fitted to the engine's types (telegraphs are tile indices, dice are item fields,
 * rust is the engine's own penalty).
 */
import { getRustPenalty } from "../src/utils/tob/tobRust";

export interface Point {
  x: number;
  y: number;
}

const STEPS: readonly Point[] = [
  { x: 0, y: -1 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 1, y: -1 },
  { x: 1, y: 1 },
  { x: -1, y: 1 },
  { x: -1, y: -1 },
];

// --- 1. Telegraph escape (the Cherub's Gilded Reaping) -------------------------

/**
 * The best step out of a telegraphed set of tile indices, as a delta for performMoveOrAttack; null when
 * the pilgrim is not in danger, or is boxed in with no tile out of the ring (bubble or take it).
 */
export function pickTelegraphEscapeStep(
  player: Point,
  mapW: number,
  telegraphed: ReadonlySet<number>,
  hostiles: readonly Point[],
  isWalkableAndSafe: (x: number, y: number) => boolean,
  /** The strike is two turns off (a Pyramid's lock): a marked tile with a clear one beside it will do. */
  twoSteps = false,
): Point | null {
  if (!telegraphed.has(player.y * mapW + player.x)) return null;
  let best: Point | null = null;
  let bestScore = -Infinity;
  for (const d of STEPS) {
    const nx = player.x + d.x;
    const ny = player.y + d.y;
    if (!isWalkableAndSafe(nx, ny)) continue;
    const inDanger = telegraphed.has(ny * mapW + nx);
    const minDist = hostiles.length
      ? Math.min(...hostiles.map((h) => Math.hypot(nx - h.x, ny - h.y)))
      : 0;
    // Any tile outside the ring beats any inside; then the furthest from the nearest foe. With two turns, a
    // marked tile one step from clear ground is the way out.
    const edge =
      twoSteps && inDanger &&
      STEPS.some((e) => !telegraphed.has((ny + e.y) * mapW + nx + e.x) && isWalkableAndSafe(nx + e.x, ny + e.y));
    const score = (inDanger ? (edge ? 500 : -1000) : 1000) + minDist * 10;
    if (score > bestScore) {
      bestScore = score;
      best = d;
    }
  }
  return best && bestScore > 0 ? best : null;
}

// --- 2. Gear scoring -----------------------------------------------------------

export interface BotGearItem {
  id: string;
  kind: string;
  slot?: string;
  av?: number;
  dv?: number;
  diceCount?: number;
  diceSides?: number;
  dmgBonus?: number;
  basePV?: number;
  rusted?: boolean;
  isRanged?: boolean;
  questId?: string;
}

export function expectedDice(count = 0, sides = 0, bonus = 0): number {
  return count > 0 && sides > 0 ? count * ((sides + 1) / 2) + bonus : bonus;
}

/** AV is king against mid/late-game penetration; DV second. Rust as the engine reads it. */
export function scoreArmor(item: BotGearItem): number {
  const rust = getRustPenalty(item as never);
  return ((item.av ?? 0) - rust.av) * 3.0 + ((item.dv ?? 0) - rust.dv) * 1.4;
}

export function scoreWeapon(item: BotGearItem): number {
  const rust = getRustPenalty(item as never);
  const avg = expectedDice(
    item.diceCount,
    item.diceSides,
    (item.dmgBonus ?? 0) - rust.dmg,
  );
  return avg * 1.5 + ((item.basePV ?? 0) - rust.pv) * 1.2;
}

export function scoreGear(item: BotGearItem): number {
  return item.kind === "armor" ? scoreArmor(item) : scoreWeapon(item);
}

/**
 * The best strict upgrade in the pack for one slot over what is worn there now (null = keep it). Melee
 * slots never take a ranged weapon; the missile slot takes only ranged ones. A small margin stops thrash.
 */
export function pickSlotUpgrade(
  slot: string,
  current: BotGearItem | null | undefined,
  pack: readonly BotGearItem[],
): BotGearItem | null {
  const currentScore = current ? scoreGear(current) : -Infinity;
  let best: BotGearItem | null = null;
  let bestScore = currentScore;
  for (const item of pack) {
    if (item.slot !== slot || item.questId) continue;
    if (item.kind !== "weapon" && item.kind !== "armor") continue;
    if (slot === "missile" ? !item.isRanged : item.isRanged) continue;
    const s = scoreGear(item);
    if (s > bestScore + 0.5) {
      bestScore = s;
      best = item;
    }
  }
  return best;
}

// --- 3. Ranged target selection -------------------------------------------------

export interface BotHostile extends Point {
  id: string;
  hp: number;
  maxHp: number;
  isRangedOrTurret?: boolean;
  isBoss?: boolean;
}

/** Turrets and shooters first, then the nearly dead, then the nearest; never an adjacent foe. */
export function pickRangedTarget(
  player: Point,
  visibleHostiles: readonly BotHostile[],
  maxRange: number,
  hasClearShot: (x: number, y: number) => boolean,
): BotHostile | null {
  let best: BotHostile | null = null;
  let bestScore = -Infinity;
  for (const h of visibleHostiles) {
    const dist = Math.hypot(h.x - player.x, h.y - player.y);
    if (dist <= 1.5 || dist > maxRange) continue;
    if (!hasClearShot(h.x, h.y)) continue;
    const threatBonus = h.isRangedOrTurret ? 40 : 0;
    const finishBonus = (1 - h.hp / Math.max(1, h.maxHp)) * 20;
    const score = threatBonus + finishBonus - dist * 2;
    if (score > bestScore) {
      bestScore = score;
      best = h;
    }
  }
  return best;
}

// --- 4. Survival ---------------------------------------------------------------

export type SurvivalAction =
  | "heal_tonic"
  | "force_bubble"
  | "drink_vessel"
  | "none";

/**
 * Hurt in a fight: a tonic, else a Force Bubble. Out of one, with the water reserve low: a vessel of fresh
 * water (the engine sips from the reserve on its own at thirst 35, so running dry is the real danger).
 */
export function pickSurvivalAction(opts: {
  hp: number;
  maxHp: number;
  reserveDrams: number;
  hostilesVisible: boolean;
  hasHealTonic: boolean;
  canForceBubble: boolean;
  hasFreshVessel: boolean;
  /** Share of health to heal at in a fight; 0.45 unless something warned the pilgrim. */
  healAt?: number;
}): SurvivalAction {
  const hpPct = opts.hp / Math.max(1, opts.maxHp);
  if (opts.hostilesVisible && hpPct <= (opts.healAt ?? 0.45)) {
    if (opts.hasHealTonic) return "heal_tonic";
    if (opts.canForceBubble) return "force_bubble";
  }
  if (!opts.hostilesVisible && opts.reserveDrams <= 6 && opts.hasFreshVessel)
    return "drink_vessel";
  return "none";
}
