/**
 * Phase 23: targeted rust. Pure rules, no engine imports and no RNG of its own.
 *
 * Only metal weapons and armour rust, and only when something corrodes them: acid underfoot or
 * splashed on, corrosive gas, the bleeding water of the Rust Wells, or a creature with a rusting
 * touch. Nothing rusts with time. A rusted item keeps its own stats; the penalty is applied where
 * the stats are read (getRustPenalty), so tinkered mods are never counted twice and a repair only
 * has to clear the flag.
 */
import { unwrapActorBaseName } from './tobActorSprites';
import type { BitTier } from './tobArtifacts';

export interface RustableItem {
  name: string;
  kind: string;
  rusted?: boolean;
  av?: number;
  dv?: number;
}

/** Words naming a material that never rusts, strong enough to beat any metal fitting. */
const STRONG_IMMUNE = /chrome|crysteel|glass|prism|mirror|obsidian|porcelain|\bbone|femur|ossuary|marrow|coral|chitin|carapace|mycelium|plastic|gilded|\bgold/;
/** Words naming a metal outright. */
const STRONG_METAL = /\biron|steel|bronze|brass|copper|\blead\b|carbide|fullerite|scrap|alloy/;
/** Soft goods and organic make, which beat a weapon or armour shape that is usually forged. */
const WEAK_IMMUNE = /leather|\bhide|\bfur\b|wrap|weave|woven|quilt|\breed|wood|\bash\b|sinew|silk|\bribs?\b|skull|\bjaw|tabard|cloak|\bhat\b|sandal|mantle|duster|coat|jack\b|\bbow\b|bowyer|cuff|wader/;
/** Shapes that are forged unless something above says otherwise. */
const WEAK_METAL = /sword|blade|sabre|falchion|dirk|dagger|knife|khopesh|\baxe|-axe|battleaxe|cleaver|maul|hammer|flail|mace|cudgel|pick|rifle|pistol|carbine|revolver|musket|blunderbuss|gun\b|cannon|\bray\b|mail\b|plate|greaves|sabatons|vambrace|gauntlet|coif|casque|helm\b|greathelm|automaton|pneumatic|hydraulic|astrolabe|vibro|laser|anklet|shiv|stiletto|needle|lamellar|brigandine|lune\b|apex\b|pumps\b|grip\b|targe\b/;

/** True for metal weapons and armour, the only things that can rust. Read from the item's name. */
export function isRustProne(item: RustableItem | null | undefined): boolean {
  if (!item || (item.kind !== 'weapon' && item.kind !== 'armor')) return false;
  const n = item.name.toLowerCase();
  if (STRONG_IMMUNE.test(n)) return false;
  if (STRONG_METAL.test(n)) return true;
  if (WEAK_IMMUNE.test(n)) return false;
  return WEAK_METAL.test(n);
}

export interface RustPenalty {
  pv: number;
  dmg: number;
  av: number;
  dv: number;
}

const NO_RUST: RustPenalty = { pv: 0, dmg: 0, av: 0, dv: 0 };

/**
 * What rust takes from an item: a weapon loses 1 PV (and 1 from its cap) and 1 damage per
 * penetration; armour loses 1 AV, or 1 DV if it gives no AV. Subtract it where stats are read.
 */
export function getRustPenalty(item: RustableItem | null | undefined): RustPenalty {
  if (!item?.rusted) return NO_RUST;
  if (item.kind === 'weapon') return { pv: 1, dmg: 1, av: 0, dv: 0 };
  if (item.kind === 'armor') {
    if ((item.av ?? 0) > 0) return { pv: 0, dmg: 0, av: 1, dv: 0 };
    if ((item.dv ?? 0) > 0) return { pv: 0, dmg: 0, av: 0, dv: 1 };
  }
  return NO_RUST;
}

/** Short text for the penalty, e.g. "PV -1, dmg -1". */
export function describeRustPenalty(item: RustableItem): string {
  const p = getRustPenalty(item);
  const bits: string[] = [];
  if (p.pv) bits.push(`PV -${p.pv}`);
  if (p.dmg) bits.push(`dmg -${p.dmg}`);
  if (p.av) bits.push(`AV -${p.av}`);
  if (p.dv) bits.push(`DV -${p.dv}`);
  return bits.join(', ');
}

/** Scouring one item at your own bench: bits plus a piece of the coarsest salvage. */
export const RUST_REPAIR_COST: { bitsCost: number; tier: BitTier; count: number } = { bitsCost: 2, tier: 'A', count: 1 };
/** Drams a town tinker or smith asks per rusted item; half (rounded up) for a water-sib. */
export const RUST_SERVICE_DRAMS = 4;

export function getRustServiceCost(rustedCount: number, waterSib: boolean): number {
  const each = waterSib ? Math.ceil(RUST_SERVICE_DRAMS / 2) : RUST_SERVICE_DRAMS;
  return rustedCount * each;
}

/** Town folk who will scour rust for drams. */
export function canScourRust(npc: { npcService?: string; merchantSpecialty?: string; isMerchant?: boolean }): boolean {
  if (!npc.isMerchant) return false;
  return npc.npcService === 'tinker' || npc.merchantSpecialty === 'tinker' || npc.merchantSpecialty === 'arms' || npc.merchantSpecialty === 'armor';
}

/** How likely each kind of exposure is to rust one piece of exposed metal. */
export const RUST_CHANCE = {
  /** Failing to step clear of acid on the floor. */
  acidPool: 0.35,
  /** Acid thrown or splashed over you. */
  acidSplash: 0.6,
  /** A turn in corrosive gas. */
  gas: 0.15,
  /** A turn wading in the bleeding water of the Rust Wells. */
  rustWater: 0.1,
} as const;

/** Creatures whose touch rusts metal, by base name, with the chance per landed blow or struck hit. */
const RUST_TOUCH: Record<string, number> = {
  'Caustic Ooze': 0.3,
  'Chrome Beetle': 0.2,
};

export function getRustTouchChance(actorName: string | undefined): number {
  return RUST_TOUCH[unwrapActorBaseName(actorName)] ?? 0;
}

export const RUST_TOUCH_CREATURES = Object.keys(RUST_TOUCH);

/**
 * Which worn piece rusts. Candidates are unrusted metal on live limbs; those in `prefer` slots
 * come first. `roll` is a number in [0, 1) the caller drew from the sim RNG. Returns a part id.
 */
export function pickRustTarget(
  parts: ReadonlyArray<{ id: string; slot: string; severed: boolean; equipped: RustableItem | null }>,
  prefer: readonly string[],
  roll: number
): string | null {
  const open = parts.filter((bp) => !bp.severed && bp.equipped && !bp.equipped.rusted && isRustProne(bp.equipped));
  if (open.length === 0) return null;
  const first = open.filter((bp) => prefer.includes(bp.slot));
  const pool = first.length > 0 ? first : open;
  return pool[Math.min(pool.length - 1, Math.floor(roll * pool.length))].id;
}

/** Whether anything on these limbs could rust at all; callers skip the roll (and the RNG) if not. */
export function hasRustableGear(parts: ReadonlyArray<{ severed: boolean; equipped: RustableItem | null }>): boolean {
  return parts.some((bp) => !bp.severed && bp.equipped && !bp.equipped.rusted && isRustProne(bp.equipped));
}
