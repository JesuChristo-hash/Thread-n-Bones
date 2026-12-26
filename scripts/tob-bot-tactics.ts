/**
 * Pure tactical helpers for the engine-level pilgrim (scripts/tob-pilgrim-bot.ts): no engine import, no RNG.
 * The bot asks these in a fixed order each combat beat: dodge a telegraph, triage, throw a grenade, shoot, then melee.
 */
import { getItemMods, type WeaponModKind } from "../src/utils/tob/tobArtifacts";
import { getRustPenalty } from "../src/utils/tob/tobRust";
import { countWornAV, isLightVow, type VowId } from "../src/utils/tob/tobVows";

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
  name?: string;
  av?: number;
  dv?: number;
  diceCount?: number;
  diceSides?: number;
  dmgBonus?: number;
  basePV?: number;
  maxPV?: number;
  hitBonus?: number;
  volley?: number;
  offhand?: boolean;
  aimBonus?: number;
  wayfinding?: number;
  moveSpeedBonus?: number;
  mod?: WeaponModKind;
  mods?: WeaponModKind[];
  weaponClass?: string;
  isPickaxe?: boolean;
  rusted?: boolean;
  isRanged?: boolean;
  questId?: string;
}

export interface BotBuildContext {
  bearing?: number;
  wornAVOther?: number;
  vow?: VowId;
  skills?: readonly string[];
  isOffhandSlot?: boolean;
  usesMissile?: boolean;
}

const WEAPON_CLASS_SKILLS: Readonly<Record<string, readonly string[]>> = {
  long_blade: ["long_blade_stance", "lb_discipline", "lb_parry", "lb_master"],
  axe: ["axe_cleave", "axe_hew", "axe_berserk", "axe_headsman"],
  short_blade: ["short_blade_flurry", "sb_quick_hands", "sb_backstab", "sb_rapid_jab"],
  cudgel: ["cudgel_slam", "cg_bonecrusher", "cg_concussive", "cg_shatterer"],
};

/** Non-baked Tinker mod value bonuses (raw PV/dmg/hit from sharp/overloaded/nanon/willowy/masterwork are already in item stats). */
const MOD_EFFECT_BONUS: Readonly<Partial<Record<WeaponModKind, number>>> = {
  serrated: 2.0,
  flaming: 2.2,
  freezing: 2.2,
  electrified: 3.0,
  masterwork: 1.5, // 19-20 crit
  nanon: 1.5,      // severing
  jacked: 2.5,
};

export function expectedDice(count = 0, sides = 0, bonus = 0): number {
  return count > 0 && sides > 0 ? count * ((sides + 1) / 2) + bonus : bonus;
}

/**
 * Bearing- and vow-aware armour scoring. Caps marginal AV value at the pilgrim's actual Bearing
 * limit (zero excess under light vows wind/mind/eye, 1/3 otherwise) and weighs DV accordingly.
 */
export function scoreArmor(item: BotGearItem, ctx?: BotBuildContext): number {
  const rust = getRustPenalty(item as never);
  const av = Math.max(0, (item.av ?? 0) - rust.av);
  const dv = (item.dv ?? 0) - rust.dv;
  const effAV =
    ctx?.bearing !== undefined && item.slot !== "floating"
      ? countWornAV((ctx.wornAVOther ?? 0) + av, ctx.bearing, ctx.vow) -
        countWornAV(ctx.wornAVOther ?? 0, ctx.bearing, ctx.vow)
      : av;
  const avWeight = ctx?.vow === "iron" ? 3.3 : 3.0;
  const dvWeight =
    ctx?.vow === "wind"
      ? 2.8
      : isLightVow(ctx?.vow)
        ? 2.2
        : ctx?.vow === "iron" || ctx?.vow === "maker"
          ? 1.2
          : 1.5;
  const utility =
    (item.aimBonus ?? 0) * (ctx?.usesMissile ? 1.4 : 0.4) +
    (item.moveSpeedBonus ?? 0) * 0.08 +
    (item.wayfinding ?? 0) * 1.5;
  return effAV * avWeight + dv * dvWeight + utility;
}

/**
 * Weapon-class-, volley-, offhand-, and mod-aware weapon scoring. Never double-counts
 * Phase 19 baked stat deltas (PV, dmg, hit); only adds bonuses for non-stat effects.
 */
export function scoreWeapon(item: BotGearItem, ctx?: BotBuildContext): number {
  const rust = getRustPenalty(item as never);
  const avg = expectedDice(
    item.diceCount,
    item.diceSides,
    (item.dmgBonus ?? 0) - rust.dmg,
  );
  const pv = (item.basePV ?? 0) - rust.pv;
  const volleyMult = (item.volley ?? 1) > 1 ? 1 + ((item.volley ?? 1) - 1) * 0.55 : 1;
  let score = avg * volleyMult * 1.5 + pv * 1.2 + (item.hitBonus ?? 0) * 0.7;

  const skills = ctx?.skills;
  if (skills && skills.length > 0 && item.weaponClass && !item.isRanged) {
    const treeSkills = WEAPON_CLASS_SKILLS[item.weaponClass];
    if (treeSkills) {
      let matched = 0;
      for (const sk of treeSkills) if (skills.includes(sk)) matched++;
      score += matched * 3.5;
    }
  }

  if (ctx?.isOffhandSlot && !item.isRanged) {
    if (item.offhand) score += 3.5;
    if (item.weaponClass === "short_blade" && skills?.includes("short_blade_flurry")) {
      score += 5.0;
    }
  }

  for (const mod of getItemMods(item)) {
    score += MOD_EFFECT_BONUS[mod] ?? 0;
  }

  return score;
}

export function scoreGear(item: BotGearItem, ctx?: BotBuildContext): number {
  return item.kind === "armor" ? scoreArmor(item, ctx) : scoreWeapon(item, ctx);
}

/**
 * The best strict upgrade in the pack for one slot over what is worn there now (null = keep it). Melee
 * slots never take a ranged weapon; the missile slot takes only ranged ones. A small margin stops thrash.
 */
export function pickSlotUpgrade(
  slot: string,
  current: BotGearItem | null | undefined,
  pack: readonly BotGearItem[],
  ctx?: BotBuildContext,
): BotGearItem | null {
  const currentScore = current ? scoreGear(current, ctx) : -Infinity;
  let best: BotGearItem | null = null;
  let bestScore = currentScore;
  for (const item of pack) {
    if (item.slot !== slot || item.questId) continue;
    if (item.kind !== "weapon" && item.kind !== "armor") continue;
    if (slot === "missile" ? !item.isRanged : item.isRanged) continue;
    const s = scoreGear(item, ctx);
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
  isMech?: boolean;
  hasBubble?: boolean;
  level?: number;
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

// --- 3b. Grenade selection ------------------------------------------------------

export interface BotGrenade {
  id: string;
  grenadeKind: string;
}

const SKIP_GRENADES = new Set(["vortex", "flare"]);
const DAMAGE_GRENADES = new Set(["freeze", "concussion", "acid", "thermal", "brine"]);

/**
 * Picks a safe 3x3 grenade throw against visible hostiles. Skips self-blasts, avoids catching any
 * ally or neutral in the 3x3 blast, skips vortex/flare, and reserves EMP/normality for matching targets.
 */
export function pickGrenadeThrow(
  player: Point,
  hostiles: readonly BotHostile[],
  alliesAndNeutrals: readonly Point[],
  grenades: readonly BotGrenade[],
  hasLobArc: (x: number, y: number) => boolean,
): { itemId: string; x: number; y: number } | null {
  if (grenades.length === 0 || hostiles.length === 0) return null;
  const usable = grenades.filter((g) => !SKIP_GRENADES.has(g.grenadeKind));
  if (usable.length === 0) return null;

  let best: { itemId: string; x: number; y: number } | null = null;
  let bestScore = -Infinity;

  for (const h of hostiles) {
    const cheb = Math.max(Math.abs(h.x - player.x), Math.abs(h.y - player.y));
    const dist = Math.hypot(h.x - player.x, h.y - player.y);
    if (cheb < 2 || cheb > 8 || dist > 9) continue;
    if (alliesAndNeutrals.some((a) => Math.max(Math.abs(a.x - h.x), Math.abs(a.y - h.y)) <= 1)) {
      continue;
    }
    if (!hasLobArc(h.x, h.y)) continue;

    const inBlast = hostiles.filter((o) => Math.abs(o.x - h.x) <= 1 && Math.abs(o.y - h.y) <= 1);
    const blastCount = inBlast.length;
    const anyMechOrBubble = inBlast.some((o) => o.isMech || o.hasBubble);
    const anyBossOrBubble = inBlast.some((o) => o.isBoss || o.hasBubble);
    const worthyDamageTarget = blastCount >= 2 || Boolean(h.isBoss) || h.hp >= 22;

    for (const g of usable) {
      let score = -Infinity;
      if (g.grenadeKind === "emp" && anyMechOrBubble) {
        score = 60 + blastCount * 15 + (h.isBoss ? 20 : 0);
      } else if (g.grenadeKind === "normality" && anyBossOrBubble) {
        score = 45 + blastCount * 10 + (h.hasBubble ? 25 : 0);
      } else if (DAMAGE_GRENADES.has(g.grenadeKind) && worthyDamageTarget) {
        score = 20 + blastCount * 18 + (h.isBoss ? 25 : 0) + (g.grenadeKind === "freeze" ? 6 : g.grenadeKind === "concussion" ? 4 : 0);
      }
      if (score > bestScore) {
        bestScore = score;
        best = { itemId: g.id, x: h.x, y: h.y };
      }
    }
  }

  return best;
}

// --- 4. Survival ---------------------------------------------------------------

export interface BotHeal {
  kind: string;
  healHp?: number;
  tonicKind?: string;
  ingredientKind?: string;
}

/** A heal must give back this share of full health to be worth a beat with a foe on you. */
export const HEAL_WORTH_SHARE = 0.08;

/**
 * HP a consumable gives in a fight, salve's slow part included; 0 for what is no heal at all. Witchwood can
 * stun whoever chews it, so beside a foe it counts for nothing.
 */
export function getHealWorth(it: BotHeal, ctx: { flesh?: boolean; beside?: boolean } = {}): number {
  if (it.kind !== "consumable" || !it.healHp) return 0;
  if (it.ingredientKind === "witchwood" && ctx.beside) return 0;
  // Food is not a tonic: the Vow of Flesh halves only the latter (and witchwood).
  const tonic = Boolean(it.tonicKind) || it.ingredientKind === "witchwood";
  const now = tonic && ctx.flesh ? Math.ceil(it.healHp / 2) : it.healHp;
  return now + (it.tonicKind === "salve" ? (ctx.flesh ? 8 : 12) : 0);
}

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
