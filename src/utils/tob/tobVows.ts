/**
 * Buildcrafting: Bearing (how much worn armour a body can really use) and vows (one per run, for good).
 * Pure: no engine imports, no RNG. The engine applies each rule where the stat is read or the blow lands.
 *
 * Bearing: worn AV counts in full up to it; past it only one point in three counts (none under some vows).
 * Skin, shell, implants, skills and meals are the body's own and never weigh on it.
 */
export type VowId = 'iron' | 'wind' | 'mind' | 'eye' | 'maker' | 'flesh';
type VowAttr = 'str' | 'agi' | 'tou' | 'int' | 'wil' | 'ego';

export interface VowDef {
  id: VowId;
  name: string;
  /** Any one of these at VOW_MIN_ATTR or better lets it be sworn. */
  attrs: readonly VowAttr[];
  gives: string;
  costs: string;
}

export const VOW_MIN_LEVEL = 3;
export const VOW_MIN_ATTR = 18;
export const BASE_BEARING = 5;
export const EXCESS_SHARE = 3;

export const IRON_BEARING = 6;
export const IRON_DV_COST = 2;
export const IRON_SPEED_COST = 10;
export const EYE_MELEE_HIT_COST = 3;
export const EYE_FREE_SHOT_CHANCE = 1 / 3;
export const EYE_STAGGER_RANGE = 3;
export const EYE_STAGGER_ENERGY = 25;
export const MAKER_DV_COST = 2;
export const WARD_REST_TURNS = 5;

export const VOWS: Record<VowId, VowDef> = {
  iron: {
    id: 'iron', name: 'Vow of Iron', attrs: ['str'],
    gives: `+${IRON_BEARING} Bearing, a melee blow that pierces you pierces one time fewer (never below once), and bolts wound you half as much.`,
    costs: `-${IRON_DV_COST} DV and -${IRON_SPEED_COST} Move Speed.`,
  },
  wind: {
    id: 'wind', name: 'Vow of Wind', attrs: ['agi'],
    gives: 'Your Agility modifier counts twice toward DV, and once a turn a melee blow that misses you is answered at once.',
    costs: 'Armour past your Bearing counts for nothing.',
  },
  mind: {
    id: 'mind', name: 'Vow of the Still Mind', attrs: ['ego', 'wil'],
    gives: `A ward of thought takes wounds before you do. It grows with level and Ego or Willpower, mends after ${WARD_REST_TURNS} turns untouched, and every power you use mends a third of it.`,
    costs: 'Armour past your Bearing counts for nothing.',
  },
  eye: {
    id: 'eye', name: 'Vow of the Long Eye', attrs: ['agi'],
    gives: `Half your Agility modifier adds to missile PV, one shot in three costs no ammunition, and a foe wounded from ${EYE_STAGGER_RANGE} tiles or more loses a quarter of a turn.`,
    costs: `-${EYE_MELEE_HIT_COST} to hit in melee. Armour past your Bearing counts for nothing.`,
  },
  maker: {
    id: 'maker', name: "Vow of the Maker's Hand", attrs: ['int'],
    gives: 'You rig your own harness: Bearing comes from Intelligence instead of Strength, at twice the rate; your melee blows pierce by Intelligence when it is the better; and whatever wounds you in melee takes a shock of 2 plus your Intelligence modifier.',
    costs: `-${MAKER_DV_COST} DV.`,
  },
  flesh: {
    id: 'flesh', name: 'Vow of Flesh', attrs: ['tou'],
    gives: 'Every melee blow of yours that wounds heals you by 1 plus half your Toughness modifier.',
    costs: 'Tonics heal you half as much.',
  },
};
export const VOW_ORDER: readonly VowId[] = ['iron', 'wind', 'mind', 'eye', 'maker', 'flesh'];

/** Vows under which armour past the Bearing is dead weight. */
export function isLightVow(vow: VowId | undefined): boolean {
  return vow === 'wind' || vow === 'mind' || vow === 'eye';
}

/** `skillBearing` is what the pilgrim's skills add. Modifiers may be negative; a weak body still bears 3. */
export function computeBearing(strMod: number, intMod: number, vow: VowId | undefined, skillBearing: number): number {
  const fromBody = vow === 'maker' ? intMod * 2 : Math.floor(strMod / 2);
  return Math.max(3, BASE_BEARING + fromBody + skillBearing + (vow === 'iron' ? IRON_BEARING : 0));
}

/** What `worn` points of armour come to on a body with this Bearing. */
export function countWornAV(worn: number, bearing: number, vow: VowId | undefined): number {
  if (worn <= bearing) return worn;
  return bearing + (isLightVow(vow) ? 0 : Math.floor((worn - bearing) / EXCESS_SHARE));
}

export function getWardMaxFor(level: number, bestMod: number): number {
  return Math.max(6, 6 + level + 3 * bestMod);
}

/** Splits a wound between ward and flesh. */
export function splitWard(ward: number, dmg: number): { ward: number; dmg: number } {
  const taken = Math.min(Math.max(0, ward), Math.max(0, dmg));
  return { ward: ward - taken, dmg: dmg - taken };
}

/** Why this vow cannot be sworn now, or null when it can. Render-safe. */
export function getVowRefusal(
  vow: VowId,
  p: { level: number; vow?: VowId; attrs: Record<VowAttr, number> },
): string | null {
  if (p.vow) return p.vow === vow ? 'Sworn' : 'You are sworn already';
  if (p.level < VOW_MIN_LEVEL) return `Level ${VOW_MIN_LEVEL}`;
  const { attrs } = VOWS[vow];
  if (!attrs.some((a) => p.attrs[a] >= VOW_MIN_ATTR)) {
    return `${attrs.map((a) => a.toUpperCase()).join(' or ')} ${VOW_MIN_ATTR}`;
  }
  return null;
}
