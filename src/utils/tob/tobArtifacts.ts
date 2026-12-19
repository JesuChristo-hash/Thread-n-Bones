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
  summary: string;
}

export const WEAPON_MOD_DEFS: Record<WeaponModKind, WeaponModDef> = {
  sharp: {
    id: 'sharp',
    label: 'Sharp',
    shortLabel: 'Sharp',
    bitsCost: 3,
    tier: 'A',
    summary: '+1 PV and +1 melee damage.',
  },
  serrated: {
    id: 'serrated',
    label: 'Serrated',
    shortLabel: 'Serr',
    bitsCost: 3,
    tier: 'B',
    summary: 'Opens bleeding wounds and enables dismemberment.',
  },
  flaming: {
    id: 'flaming',
    label: 'Flaming',
    shortLabel: 'Flame',
    bitsCost: 3,
    tier: 'B',
    summary: 'Heats targets (+45 temp) and ignites oil pools.',
  },
  freezing: {
    id: 'freezing',
    label: 'Freezing',
    shortLabel: 'Frost',
    bitsCost: 3,
    tier: 'B',
    summary: 'Chills targets (-45 temp) and freezes solid.',
  },
  electrified: {
    id: 'electrified',
    label: 'Electrified',
    shortLabel: 'Volt',
    bitsCost: 4,
    tier: 'C',
    summary: '+1d4 volt damage; arcs across water, blood, or acid pools.',
  },
  overloaded: {
    id: 'overloaded',
    label: 'Overloaded',
    shortLabel: 'Ovld',
    bitsCost: 4,
    tier: 'C',
    summary: '+2 PV and +2 damage, pushing hardware to thermal limits.',
  },
  nanon: {
    id: 'nanon',
    label: 'Nanon',
    shortLabel: 'Nanon',
    bitsCost: 5,
    tier: 'D',
    summary: 'Molecular edge: +2 PV and high-chance limb severance.',
  },
  willowy: {
    id: 'willowy',
    label: 'Willowy',
    shortLabel: 'Wilw',
    bitsCost: 3,
    tier: 'A',
    summary: 'Halves item weight and grants +1 Hit.',
  },
  jacked: {
    id: 'jacked',
    label: 'Jacked',
    shortLabel: 'Jack',
    bitsCost: 4,
    tier: 'C',
    summary: 'Draws power directly from a Biodynamic Power Plant.',
  },
  masterwork: {
    id: 'masterwork',
    label: 'Masterwork',
    shortLabel: 'MW',
    bitsCost: 4,
    tier: 'C',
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
  'willowy',
  'jacked',
  'masterwork',
];

export const POWER_CELL_DEFS: Record<PowerCellKind, { label: string; maxCharge: number; tier: BitTier }> = {
  solar: { label: 'Solar Cell', maxCharge: 20, tier: 'A' },
  chem: { label: 'Chem Cell', maxCharge: 35, tier: 'B' },
  nuclear: { label: 'Nuclear Cell', maxCharge: 80, tier: 'C' },
  antimatter: { label: 'Antimatter Cell', maxCharge: 180, tier: 'D' },
};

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
