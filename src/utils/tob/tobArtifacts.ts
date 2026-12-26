export type BitTier = 'A' | 'B' | 'C' | 'D';

export type BitLocker = Record<BitTier, number>;

export type PowerCellKind = 'solar' | 'chem' | 'nuclear' | 'antimatter';

export type WeaponModKind =
  | 'sharp'
  | 'flaming'
  | 'freezing'
  | 'masterwork'
  | 'serrated'
  | 'electrified'
  | 'overloaded'
  | 'nanon'
  | 'willowy'
  | 'jacked';

export interface WeaponModDef {
  id: WeaponModKind;
  label: string;
  shortLabel: string;
  bitsCost: number;
  tier: BitTier;
  /** A few words for the fitting list. */
  effect: string;
  summary: string;
}

export const WEAPON_MOD_DEFS: Record<WeaponModKind, WeaponModDef> = {
  sharp: {
    id: 'sharp',
    label: 'Sharp',
    shortLabel: 'Sharp',
    bitsCost: 3,
    tier: 'A',
    effect: '+1 PV, +1 damage',
    summary: '+1 PV and +1 damage per penetration.',
  },
  serrated: {
    id: 'serrated',
    label: 'Serrated',
    shortLabel: 'Serr',
    bitsCost: 3,
    tier: 'B',
    effect: 'bleeds, can sever',
    summary: 'Nearly half of wounds bleed, and the weapon can sever limbs.',
  },
  flaming: {
    id: 'flaming',
    label: 'Flaming',
    shortLabel: 'Flame',
    bitsCost: 2,
    tier: 'B',
    effect: 'heats the target',
    summary: 'Heats targets (+45 temp) and ignites oil pools. Cannot share a weapon with Freezing.',
  },
  freezing: {
    id: 'freezing',
    label: 'Freezing',
    shortLabel: 'Frost',
    bitsCost: 2,
    tier: 'B',
    effect: 'chills the target',
    summary: 'Chills targets (-45 temp) until they freeze solid. Cannot share a weapon with Flaming.',
  },
  electrified: {
    id: 'electrified',
    label: 'Electrified',
    shortLabel: 'Volt',
    bitsCost: 3,
    tier: 'C',
    effect: '+1d4 volt',
    summary: '+1d4 volt damage; arcs across water, blood, or acid pools.',
  },
  overloaded: {
    id: 'overloaded',
    label: 'Overloaded',
    shortLabel: 'Ovld',
    bitsCost: 4,
    tier: 'C',
    effect: '+2 PV, +2 damage',
    summary: '+2 PV and +2 damage per penetration, pushing hardware to thermal limits.',
  },
  nanon: {
    id: 'nanon',
    label: 'Nanon',
    shortLabel: 'Nanon',
    bitsCost: 5,
    tier: 'D',
    effect: '+2 PV, severs often',
    summary: 'Molecular edge: +2 PV, and deep wounds sever limbs more often than not.',
  },
  willowy: {
    id: 'willowy',
    label: 'Willowy',
    shortLabel: 'Wilw',
    bitsCost: 3,
    tier: 'A',
    effect: 'half weight, +1 hit',
    summary: 'Halves item weight and grants +1 Hit.',
  },
  jacked: {
    id: 'jacked',
    label: 'Jacked',
    shortLabel: 'Jack',
    bitsCost: 4,
    tier: 'C',
    effect: 'fires off your body',
    summary: 'Energy weapons only. Fires without cells off a Biodynamic Power Plant, or off your stored charge with Electrical Generation.',
  },
  masterwork: {
    id: 'masterwork',
    label: 'Masterwork',
    shortLabel: 'MW',
    bitsCost: 4,
    tier: 'C',
    effect: 'crits on 19, +1 hit',
    summary: 'Expanded crit range (19-20) and +1 Hit.',
  },
};

export const UI_MOD_ORDER: WeaponModKind[] = [
  'sharp',
  'serrated',
  'flaming',
  'freezing',
  'electrified',
  'overloaded',
  'nanon',
  'willowy',
  'jacked',
  'masterwork',
];

/** One charge is one shot, or one use of a bracelet. A cell costs its bits and one salvage of its tier. */
export const POWER_CELL_DEFS: Record<
  PowerCellKind,
  { label: string; maxCharge: number; tier: BitTier; bitsCost: number }
> = {
  solar: { label: 'Solar Cell', maxCharge: 5, tier: 'A', bitsCost: 1 },
  chem: { label: 'Chem Cell', maxCharge: 10, tier: 'B', bitsCost: 2 },
  nuclear: { label: 'Nuclear Cell', maxCharge: 24, tier: 'C', bitsCost: 4 },
  antimatter: { label: 'Antimatter Cell', maxCharge: 60, tier: 'D', bitsCost: 6 },
};

const BIT_TIERS: readonly BitTier[] = ['A', 'B', 'C', 'D'];

/**
 * The locker after paying `count` salvage of `tier`, or null if it cannot. The exact tier goes first; a finer
 * piece stands in for a missing coarser one, never the other way round.
 */
export function paySalvage(locker: Partial<BitLocker> | undefined, tier: BitTier, count: number): BitLocker | null {
  const next = hydrateBitLocker(locker);
  let owed = count;
  for (const t of BIT_TIERS.slice(BIT_TIERS.indexOf(tier))) {
    const spent = Math.min(owed, next[t]);
    next[t] -= spent;
    owed -= spent;
  }
  return owed > 0 ? null : next;
}

export function createEmptyBitLocker(): BitLocker {
  return { A: 0, B: 0, C: 0, D: 0 };
}

export function hydrateBitLocker(existing: Partial<BitLocker> | undefined): BitLocker {
  const base = createEmptyBitLocker();
  if (!existing || typeof existing !== 'object') return base;
  for (const tier of ['A', 'B', 'C', 'D'] as BitTier[]) {
    const val = existing[tier];
    if (typeof val === 'number' && Number.isFinite(val)) base[tier] = Math.max(0, Math.floor(val));
  }
  return base;
}

export function getItemMods(item: { mod?: WeaponModKind; mods?: WeaponModKind[] }): WeaponModKind[] {
  const list = Array.isArray(item.mods) ? [...item.mods] : [];
  if (item.mod && !list.includes(item.mod)) list.unshift(item.mod);
  return list.slice(0, 3);
}

export function hasItemMod(item: { mod?: WeaponModKind; mods?: WeaponModKind[] }, mod: WeaponModKind): boolean {
  return getItemMods(item).includes(mod);
}

interface ModdedItem {
  name: string;
  valueDrams: number;
  mod?: WeaponModKind;
  mods?: WeaponModKind[];
  basePV?: number;
  maxPV?: number;
  dmgBonus?: number;
  hitBonus?: number;
  canDismember?: boolean;
  weight?: number;
  powerCell?: PowerCellKind;
  cellCharge?: number;
  modRules?: number;
}

/** Items modded under these rules carry every promised number in their own stats. */
export const MOD_RULES = 19;

/**
 * Fits a mod. Its numbers go straight into the weapon's stats (the PV cap rises with the PV, or strong arms would
 * never feel it), so readers must not add them again. The rest is read from `getItemMods`, whatever the slot.
 */
export function fitWeaponMod<T extends ModdedItem>(item: T, mod: WeaponModKind, weight: number): T {
  const pv = mod === 'overloaded' || mod === 'nanon' ? 2 : mod === 'sharp' ? 1 : 0;
  const dmg = mod === 'overloaded' ? 2 : mod === 'sharp' ? 1 : 0;
  return {
    ...item,
    mods: [...getItemMods(item), mod],
    name: `${WEAPON_MOD_DEFS[mod].label} ${item.name}`,
    basePV: (item.basePV ?? 4) + pv,
    maxPV: item.maxPV === undefined ? undefined : item.maxPV + pv,
    dmgBonus: (item.dmgBonus ?? 0) + dmg,
    hitBonus: (item.hitBonus ?? 0) + (mod === 'willowy' || mod === 'masterwork' ? 1 : 0),
    canDismember: item.canDismember || mod === 'serrated' || mod === 'nanon',
    weight: mod === 'willowy' ? Math.max(0.5, Math.round(weight * 5) / 10) : item.weight,
    valueDrams: item.valueDrams + 18,
    modRules: MOD_RULES,
  };
}

/** Why this mod will not go on this weapon, or null. */
export function getModClash(item: ModdedItem, mod: WeaponModKind, usesCells: boolean): string | null {
  const fitted = getItemMods(item);
  if (fitted.includes(mod)) return 'Already fitted';
  if (fitted.length >= 3) return 'All 3 mod slots are full';
  if (mod === 'jacked' && !usesCells) return 'Only fits weapons that fire Energy Cells';
  if (mod === 'flaming' && fitted.includes('freezing')) return 'Cannot share a weapon with Freezing';
  if (mod === 'freezing' && fitted.includes('flaming')) return 'Cannot share a weapon with Flaming';
  return null;
}

/** The plain name under any mods fitted to it. `isBase` stops at names that merely start like one (Freezing Ray). */
export function getUnmoddedName(name: string, isBase: (name: string) => boolean): string {
  let bare = name;
  while (!isBase(bare)) {
    const label = Object.values(WEAPON_MOD_DEFS).find((d) => bare.startsWith(`${d.label} `))?.label;
    if (!label) return name;
    bare = bare.slice(label.length + 1);
  }
  return bare;
}

/** Before Phase 19 fitted mods left part of their promise out. Saved items get the rest once, on load. */
export function settleModdedItem<T extends ModdedItem>(item: T, usesCells: boolean): T {
  let next = item;
  if (next.powerCell && (next.cellCharge ?? 0) > POWER_CELL_DEFS[next.powerCell].maxCharge) {
    next = { ...next, cellCharge: POWER_CELL_DEFS[next.powerCell].maxCharge };
  }
  if (next.modRules === MOD_RULES || getItemMods(next).length === 0) return next;
  let pv = 0;
  let dmg = 0;
  let name = next.name;
  let idle = false;
  for (;;) {
    const mod = getItemMods(next).find((m) => name.startsWith(`${WEAPON_MOD_DEFS[m].label} `));
    if (!mod) break;
    name = name.slice(WEAPON_MOD_DEFS[mod].label.length + 1);
    if (mod === 'sharp') {
      pv += 1;
      dmg += 1;
    } else if (mod === 'overloaded') {
      pv += 2;
      dmg += 2;
    } else if (mod === 'nanon') pv += 2;
    else if (mod === 'jacked' && !usesCells) idle = true;
  }
  if (name === next.name) return next;
  // Jacked never did anything on a blade: hand the slot back.
  return {
    ...next,
    ...(idle
      ? {
          name: next.name.replace('Jacked ', ''),
          mod: next.mod === 'jacked' ? undefined : next.mod,
          mods: getItemMods(next).filter((m) => m !== 'jacked'),
        }
      : {}),
    maxPV: next.maxPV === undefined ? undefined : next.maxPV + pv,
    dmgBonus: (next.dmgBonus ?? 0) + dmg,
    modRules: MOD_RULES,
  };
}

/** Tinkering ladder (dual-gated: matching skill + effective INT). */
export type TinkerTier = 1 | 2 | 3;

export const DISASSEMBLE_MIN_INT = 15;

export const TINKER_TIER_MIN_INT: Record<TinkerTier, number> = { 1: 18, 2: 22, 3: 26 };

export const TINKER_TIER_SKILL: Record<TinkerTier, 'tk_tinker_1' | 'tk_tinker_2' | 'tk_tinker_3'> = {
  1: 'tk_tinker_1',
  2: 'tk_tinker_2',
  3: 'tk_tinker_3',
};

export const TINKER_TIER_LABEL: Record<TinkerTier, string> = {
  1: 'Tinker I',
  2: 'Tinker II',
  3: 'Tinker III',
};

export function bitTierToTinkerTier(tier: BitTier): TinkerTier {
  if (tier === 'D') return 3;
  if (tier === 'C') return 2;
  return 1;
}

export function hasTinkerTierSkill(skills: readonly string[] | undefined, tier: TinkerTier): boolean {
  if (!skills || skills.length === 0) return false;
  if (tier === 3) return skills.includes('tk_tinker_3');
  if (tier === 2) return skills.includes('tk_tinker_2') || skills.includes('tk_tinker_3');
  return skills.includes('tk_tinker_1') || skills.includes('tk_tinker_2') || skills.includes('tk_tinker_3');
}

export function formatTinkerTierGate(
  skills: readonly string[] | undefined,
  effectiveInt: number,
  tier: TinkerTier
): string | null {
  const hasSk = hasTinkerTierSkill(skills, tier);
  const minInt = TINKER_TIER_MIN_INT[tier];
  const hasInt = effectiveInt >= minInt;
  if (hasSk && hasInt) return null;
  if (!hasSk && !hasInt) return `Requires ${TINKER_TIER_LABEL[tier]} · INT ${minInt} (you: ${effectiveInt})`;
  if (!hasSk) return `Requires ${TINKER_TIER_LABEL[tier]}`;
  return `Requires INT ${minInt} (you: ${effectiveInt})`;
}

export function formatDisassembleGate(
  skills: readonly string[] | undefined,
  effectiveInt: number
): string | null {
  if (effectiveInt >= DISASSEMBLE_MIN_INT) return null;
  if (skills && (skills.includes('tk_strip') || hasTinkerTierSkill(skills, 1))) return null;
  return `Requires Strip for Parts (or INT ${DISASSEMBLE_MIN_INT}; you: ${effectiveInt})`;
}

/** INT needed to build from a blueprint of each tier. */
export const BLUEPRINT_MIN_INT: Record<BitTier, number> = { A: 18, B: 18, C: 22, D: 26 };

/** Building always takes more than scrapping the result gives back, and more than any trader pays for it. */
export function getBlueprintCost(valueDrams: number): { bitsCost: number; tier: BitTier; tierCost: number } {
  const scrap = computeDisassembleYield(valueDrams);
  return {
    bitsCost: Math.max(scrap.bits + 1, Math.min(30, Math.ceil(valueDrams / 12) + 2)),
    tier: scrap.tier,
    tierCost: scrap.tierCount + 1 + Math.floor(valueDrams / 100),
  };
}

export function computeDisassembleYield(valueDrams: number): {
  bits: number;
  tier: BitTier;
  tierCount: number;
} {
  const bits = Math.max(1, Math.min(6, Math.round(valueDrams / 18)));
  const tier: BitTier =
    valueDrams >= 95 ? 'D' : valueDrams >= 55 ? 'C' : valueDrams >= 28 ? 'B' : 'A';
  const tierCount = valueDrams >= 80 ? 2 : 1;
  return { bits, tier, tierCount };
}

export interface ExamineOutcome {
  result: 'success' | 'arc' | 'burn' | 'brick';
  arcDamage?: number;
  difficulty: number;
  rollTotal: number;
}

export function rollArtifactExamine(
  intScore: number,
  isTinker: boolean,
  valueDrams: number,
  rollD20: number
): ExamineOutcome {
  const intMod = Math.floor((intScore - 16) / 2);
  const difficulty = valueDrams >= 90 ? 14 : valueDrams >= 50 ? 11 : 8;
  const rollTotal = rollD20 + intMod + (isTinker ? 5 : 0);

  if (rollTotal >= difficulty) {
    return { result: 'success', difficulty, rollTotal };
  }
  const margin = difficulty - rollTotal;
  if (margin >= 7 && rollD20 <= 2) {
    return { result: 'brick', difficulty, rollTotal };
  }
  if (margin >= 4) {
    return { result: 'arc', arcDamage: Math.max(2, Math.min(9, margin)), difficulty, rollTotal };
  }
  return { result: 'burn', difficulty, rollTotal };
}

export function getCyberneticLicenseCost(cyberId: string): number {
  switch (cyberId) {
    case 'equipment_rack':
      return 3;
    case 'biodynamic_power_plant':
    case 'carbide_hand_bones':
    case 'dermal_insulation':
    case 'dermal_plating':
    case 'cranial_faraday_lattice':
    case 'neural_coprocessor':
    case 'nocturnal_thermograph':
    case 'stabilizer_arm_locks':
    case 'hydraulic_treads':
    case 'subdermal_aegis_weave':
      return 2;
    case 'intravenous_med_port':
    default:
      return 1;
  }
}

export function getUsedLicensePoints(installed: string[]): number {
  let sum = 0;
  for (const id of installed) sum += getCyberneticLicenseCost(id);
  return sum;
}
