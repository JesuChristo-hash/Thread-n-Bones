/**
 * Caverns of Tob engine: character creation: callings, castes, defects, costs and presets.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { computeRecursivePsychicGlimmer } from '../tobBuilds';
import type {
  Attributes,
  BodyPart,
  CallingId,
  CasteId,
  CharacterBuildConfig,
  DefectId,
  Genotype,
  Morphotype,
  MutationId,
  PlayMode,
  SkillId,
  StartingVillageId,
  TobActor,
  TobItem,
} from './model';
import { MUTATION_DEFS } from './defs';
import { getMutationRank } from './stats';

export const PLAY_MODE_DEFS: Record<
  PlayMode,
  { id: PlayMode; name: string; tag: string; summary: string }
> = {
  classic: {
    id: 'classic',
    name: 'Classic',
    tag: 'Permadeath',
    summary: 'True roguelike stakes. Death erases the pilgrim and ends the chronicle.',
  },
  roleplay: {
    id: 'roleplay',
    name: 'Roleplay',
    tag: 'Checkpoints',
    summary: 'Automatically checkpoints at settlements so you can reload on death.',
  },
  wander: {
    id: 'wander',
    name: 'Wander',
    tag: 'Discovery XP',
    summary: 'Wild factions start neutral. Exploring new zones and strata grants bonus XP.',
  },
  daily: {
    id: 'daily',
    name: 'Daily',
    tag: 'Fixed Seed',
    summary: 'One shared seeded world for today across every run. Classic permadeath rules.',
  },
};

export const MORPHOTYPE_DEFS: Record<
  Morphotype,
  { id: Morphotype; name: string; bonusPts: number; summary: string }
> = {
  standard: {
    id: 'standard',
    name: 'Standard',
    bonusPts: 0,
    summary: 'Freely mix physical and mental mutations with standard 12-point budget.',
  },
  chimera: {
    id: 'chimera',
    name: 'Chimera',
    bonusPts: 2,
    summary: '+2 Mutation Pts. Physical mutations only; manifesting new mutations sprouts extra equippable limbs.',
  },
  esper: {
    id: 'esper',
    name: 'Esper',
    bonusPts: 2,
    summary: '+2 Mutation Pts, +2 EGO. Mental mutations only; radiates Psychic Glimmer as powers scale.',
  },
};

export const CALLING_DEFS: Record<
  CallingId,
  {
    id: CallingId;
    name: string;
    attrBonuses: Partial<Attributes>;
    /** Known from the first turn, whatever the body's scores. */
    startingSkills: SkillId[];
    gearSummary: string;
    summary: string;
  }
> = {
  marauder: {
    id: 'marauder',
    name: 'Marauder',
    attrBonuses: { str: 2, tou: 1 },
    startingSkills: ['axe_cleave', 'axe_hew', 'tac_trip'],
    gearSummary: 'Folded Carbide Battleaxe, Short Bow',
    summary: 'Cleave armor and sever limbs straight out of the gate.',
  },
  gunslinger: {
    id: 'gunslinger',
    name: 'Gunslinger',
    attrBonuses: { agi: 2, int: 1 },
    startingSkills: ['short_blade_flurry', 'ar_steady_aim', 'ar_deep_draw'],
    gearSummary: 'Issachar Rifle (+14 slugs), Bronze Dagger',
    summary: 'Rifle accuracy across open dunes backed by fast offhand steel.',
  },
  warden: {
    id: 'warden',
    name: 'Warden',
    attrBonuses: { tou: 2, str: 1 },
    startingSkills: ['long_blade_stance', 'lb_discipline', 'tac_steel_skin'],
    gearSummary: 'Carbide Longblade, Buckler of Ribs, Chitin Carapace',
    summary: 'Disciplined frontline duelist with heavy starting AV.',
  },
  pilgrim: {
    id: 'pilgrim',
    name: 'Pilgrim',
    attrBonuses: { wil: 2, ego: 1 },
    startingSkills: ['cudgel_slam', 'rs_centre', 'wf_pathwise'],
    gearSummary: 'Iron Cudgel, Oakhaven Recoiler, Glow-Cap Fungus',
    summary: 'Salt-road mystic carrying a town Recoiler and sturdy bludgeon.',
  },
  tinker: {
    id: 'tinker',
    name: 'Tinker',
    attrBonuses: { int: 2, agi: 1 },
    startingSkills: ['tk_strip', 'tk_tinker_1', 'tk_overload'],
    gearSummary: 'Laser Pistol (+8 cells), +6 Tinker Bits, Freeze & Acid Grenades',
    summary: 'Eater salvage artisan ready to mod weapons and fabricate ordnance.',
  },
  nomad: {
    id: 'nomad',
    name: 'Dune Nomad',
    attrBonuses: { agi: 2, tou: 1 },
    startingSkills: ['wf_pathwise', 'wf_forage', 'tac_footwork'],
    gearSummary: 'Bone Cleaver, Short Bow, Stalker Wraps, +24 Water, Jerky & Brine Salt',
    summary: 'Long-haul salt walker who travels light, fast, and never runs dry.',
  },
  apothecary: {
    id: 'apothecary',
    name: 'Apothecary',
    attrBonuses: { int: 2, wil: 1 },
    startingSkills: ['ph_dressing', 'ph_strong_medicine', 'ck_long_simmer'],
    gearSummary: 'Bronze Dagger, Short Bow, 3 Salve Injectors, Glow-Cap, Witchwood Bark, extra Acid',
    summary: 'Field healer who cooks, doses and bandages through every scrape.',
  },
};

export const CASTE_DEFS: Record<
  CasteId,
  {
    id: CasteId;
    name: string;
    attrBonuses: Partial<Attributes>;
    /** Known from the first turn, whatever the body's scores. */
    startingSkills: SkillId[];
    gearSummary: string;
    summary: string;
  }
> = {
  praetorian: {
    id: 'praetorian',
    name: 'Praetorian',
    attrBonuses: { str: 2, tou: 1 },
    startingSkills: ['long_blade_stance', 'tac_steel_skin', 'ar_steady_aim'],
    gearSummary: 'Carbide Longblade, Buckler of Ribs, Carbide Plate, Issachar Rifle',
    summary: 'Arcology shock-trooper clad in heavy carbide plate.',
  },
  artifex: {
    id: 'artifex',
    name: 'Artifex',
    attrBonuses: { int: 2, agi: 1 },
    startingSkills: ['tk_strip', 'tk_tinker_1', 'tk_tinker_2'],
    gearSummary: 'Laser Pistol (+10 cells), +8 Tinker Bits, Oakhaven Recoiler, Freeze Grenade',
    summary: 'Master chrome-wright equipped with high-tier Eater hardware.',
  },
  syzygyrior: {
    id: 'syzygyrior',
    name: 'Syzygyrior',
    attrBonuses: { agi: 2, str: 1 },
    startingSkills: ['short_blade_flurry', 'sb_quick_hands', 'tac_footwork'],
    gearSummary: 'Twin Iron Short Swords, Stalker Wraps',
    summary: 'Twin-bladed acrobat built to shred foes with high DV and bleeds.',
  },
  consul: {
    id: 'consul',
    name: 'Consul',
    attrBonuses: { ego: 2, wil: 1 },
    startingSkills: ['long_blade_stance', 'ps_tongue', 'ps_parley'],
    gearSummary: 'Carbide Longblade, +20 Water Drams, +100 Faction Rep across Tob',
    summary: 'Silver-tongued arcology envoy welcomed by traders and wild clans alike.',
  },
  hydrarch: {
    id: 'hydrarch',
    name: 'Hydrarch',
    attrBonuses: { wil: 2, tou: 1 },
    startingSkills: ['cudgel_slam', 'sv_hardy', 'ps_tongue'],
    gearSummary: 'Iron Cudgel, Issachar Rifle, +30 Water Drams, +100 Merchant Rep',
    summary: 'Arcology water-regulator who knows what every dram is worth, and who owes them.',
  },
};

export const MUTATION_COSTS: Record<MutationId, number> = {
  multiple_arms: 4,
  two_headed: 4,
  carapace: 3,
  regeneration: 4,
  horns: 3,
  wings: 4,
  light_manipulation: 4,
  teleportation: 4,
  beguiling: 4,
  electrical_generation: 4,
  force_bubble: 4,
  phasing: 4,
  domination: 4,
  temporal_fugue: 4,
  brine_gills: 2,
  prehensile_tail: 3,
  ember_blood: 3,
  mule_spine: 2,
  lantern_eyes: 3,
  spore_bellows: 4,
  dowsing: 3,
  kinetic_lash: 4,
  dread_hymn: 4,
  borrowed_years: 3,
  afterimage: 4,
  ancestral_recall: 3,
  multiple_legs: 4,
  photosynthetic_skin: 3,
  cryo_glands: 4,
  corrosive_gas: 4,
  sunder_mind: 4,
  clairvoyance: 3,
  mental_mirror: 3,
  force_wall: 4,
  precognition: 4,
  burgeoning: 4,
  teleport_other: 3,
  metamorphosis: 4,
  burrowing_claws: 3,
};

export const DEFECT_DEFS: Record<
  DefectId,
  { id: DefectId; name: string; refundPts: number; summary: string }
> = {
  amphibious: {
    id: 'amphibious',
    name: 'Amphibious',
    refundPts: 3,
    summary: '+3 Mutation Pts. Mucous skin dries fast — thirst builds 50% quicker.',
  },
  brittle_bones: {
    id: 'brittle_bones',
    name: 'Brittle Bones',
    refundPts: 4,
    summary: '+4 Mutation Pts. Hollow skeletal structure reduces effective AV by 2.',
  },
  blinking_tic: {
    id: 'blinking_tic',
    name: 'Blinking Tic',
    refundPts: 3,
    summary: '+3 Mutation Pts. Taking a hit has an 18% chance to involuntarily blink you nearby.',
  },
  sun_blind: {
    id: 'sun_blind',
    name: 'Sun-Blind',
    refundPts: 3,
    summary: '+3 Mutation Pts. Pale, light-starved eyes: -3 sight radius anywhere under the open sky.',
  },
  palsied_hands: {
    id: 'palsied_hands',
    name: 'Palsied Hands',
    refundPts: 3,
    summary: '+3 Mutation Pts. A tremor you cannot still: -2 to hit with missile weapons.',
  },
  thin_blood: {
    id: 'thin_blood',
    name: 'Thin Blood',
    refundPts: 4,
    summary: '+4 Mutation Pts. Your blood will not clot: bleeding costs 2 HP a turn instead of 1.',
  },
  tonic_allergy: {
    id: 'tonic_allergy',
    name: 'Tonic Allergy',
    refundPts: 3,
    summary: '+3 Mutation Pts. Injectors and draughts heal half as much and leave you poisoned for 3 turns.',
  },
  socially_repugnant: {
    id: 'socially_repugnant',
    name: 'Socially Repugnant',
    refundPts: 3,
    summary: '+3 Mutation Pts. Folks bristle at your presence (-25 initial faction standing).',
  },
  static_leak: {
    id: 'static_leak',
    name: 'Static Leak',
    refundPts: 4,
    summary: '+4 Mutation Pts. Stray arcs bleed off your frame, draining powered cells faster.',
  },
};

export const STARTING_VILLAGE_DEFS: Record<
  StartingVillageId,
  { id: StartingVillageId; name: string; summary: string }
> = {
  oakhaven: {
    id: 'oakhaven',
    name: 'Oakhaven Cistern',
    summary: 'Walled oasis town ("Jobbo" to locals) around a deep cistern. Elder Mehmed heals in the northwest house, Tinker-Adept Yael works the northeast shop, and a Becoming Nook serves True Kin.',
  },
  salt_well: {
    id: 'salt_well',
    name: 'Salt-Well Outpost',
    summary: 'Western dune settlement perched beside the deep Salt Dunes.',
  },
  spindle_bazaar: {
    id: 'spindle_bazaar',
    name: 'Spindle Bazaar',
    summary: 'Northeastern highland trade camp beneath the Spindle Mountains.',
  },
  random_frontier: {
    id: 'random_frontier',
    name: 'Random Frontier',
    summary: 'Start in a seeded frontier hamlet perched in the dunes, kiln ruins, or fungal marshes with extra camp rations.',
  },
};

export const CHARGEN_ATTR_KEYS: Array<keyof Attributes> = ['str', 'agi', 'tou', 'int', 'wil', 'ego'];
export const CHARGEN_ATTR_POOL = 10;
export const CHARGEN_ATTR_MAX = 24;

export function getChargenAttrBase(genotype: Genotype): number {
  return genotype === 'truekin' ? 17 : 16;
}

/** How far below the starting score an attribute may be sold, a point back for each step. */
export const CHARGEN_ATTR_DUMP = 4;

export function getChargenAttrFloor(genotype: Genotype): number {
  return getChargenAttrBase(genotype) - CHARGEN_ATTR_DUMP;
}

export function getChargenAttrSpent(genotype: Genotype, attrs: Attributes): number {
  const base = getChargenAttrBase(genotype);
  let spent = 0;
  for (const k of CHARGEN_ATTR_KEYS) {
    const val = Math.max(getChargenAttrFloor(genotype), Math.min(CHARGEN_ATTR_MAX, attrs[k]));
    if (val < base) spent -= base - val;
    for (let v = base + 1; v <= val; v++) {
      spent += v > base + 4 ? 2 : 1;
    }
  }
  return spent;
}

export function getChargenStepCost(genotype: Genotype, currentVal: number): number {
  const base = getChargenAttrBase(genotype);
  return currentVal + 1 > base + 4 ? 2 : 1;
}

export function getMutationBudget(morphotype: Morphotype, defects: DefectId[]): number {
  const base = 12 + (MORPHOTYPE_DEFS[morphotype]?.bonusPts ?? 0);
  const refund = defects.reduce((acc, d) => acc + (DEFECT_DEFS[d]?.refundPts ?? 0), 0);
  return base + refund;
}

export function getMutationSpend(mutations: MutationId[], unstableGenome: number): number {
  const mCost = mutations.reduce((acc, m) => acc + (MUTATION_COSTS[m] ?? 4), 0);
  return mCost + Math.max(0, unstableGenome) * 3;
}

/** One world a day for everyone everywhere: the date is UTC, never the player's own. */
export function getDailyTobSeed(): string {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  return `TOB-DAILY-${y}-${m}-${d}`;
}

export function getPsychicGlimmer(actor: TobActor): number {
  return computeRecursivePsychicGlimmer<MutationId, TobItem, BodyPart>(
    actor,
    (m) => getMutationRank(actor, m),
    (m) => MUTATION_DEFS[m]?.category === 'mental'
  );
}

export function makeBaseAttrs(genotype: Genotype, offsets?: Partial<Attributes>): Attributes {
  const b = getChargenAttrBase(genotype);
  return {
    str: b + (offsets?.str ?? 0),
    agi: b + (offsets?.agi ?? 0),
    tou: b + (offsets?.tou ?? 0),
    int: b + (offsets?.int ?? 0),
    wil: b + (offsets?.wil ?? 0),
    ego: b + (offsets?.ego ?? 0),
  };
}

export const DEFAULT_BUILD: CharacterBuildConfig = {
  name: 'Pilgrim of Tob',
  playMode: 'classic',
  genotype: 'mutant',
  morphotype: 'standard',
  calling: 'warden',
  caste: 'praetorian',
  attrs: makeBaseAttrs('mutant', { str: 2, agi: 2, tou: 3, int: 1, wil: 1, ego: 1 }),
  mutations: ['carapace', 'light_manipulation', 'regeneration'],
  defects: [],
  unstableGenome: 0,
  cybernetic: null,
  startingVillage: 'oakhaven',
  customSeed: '',
};

export interface CharacterPreset {
  id: string;
  title: string;
  subtitle: string;
  build: CharacterBuildConfig;
}

export const CHARACTER_PRESETS: CharacterPreset[] = [
  {
    id: 'salt_taur',
    title: 'Salt Taur',
    subtitle: 'Chimera Marauder · Multi-Arm Axe Bruiser',
    build: {
      name: 'Khor the Salt Taur',
      playMode: 'classic',
      genotype: 'mutant',
      morphotype: 'chimera',
      calling: 'marauder',
      caste: 'praetorian',
      attrs: makeBaseAttrs('mutant', { str: 5, agi: 1, tou: 4, int: -1, wil: 1, ego: -1 }),
      mutations: ['multiple_arms', 'horns', 'carapace', 'regeneration'],
      defects: ['amphibious'],
      unstableGenome: 0,
      cybernetic: null,
      startingVillage: 'oakhaven',
    },
  },
  {
    id: 'gunwing',
    title: 'Gunwing',
    subtitle: 'Winged Gunslinger · High-DV Skirmisher',
    build: {
      name: 'Sera Gunwing',
      playMode: 'classic',
      genotype: 'mutant',
      morphotype: 'standard',
      calling: 'gunslinger',
      caste: 'artifex',
      attrs: makeBaseAttrs('mutant', { str: -1, agi: 5, tou: 2, int: 2, wil: 1, ego: 0 }),
      mutations: ['wings', 'light_manipulation', 'teleportation'],
      defects: ['brittle_bones'],
      unstableGenome: 1,
      cybernetic: null,
      startingVillage: 'salt_well',
    },
  },
  {
    id: 'mind_scribe',
    title: 'Mind-Scribe',
    subtitle: 'Esper Pilgrim · High-Glimmer Psychic',
    build: {
      name: 'Vespera the Scribe',
      playMode: 'classic',
      genotype: 'mutant',
      morphotype: 'esper',
      calling: 'pilgrim',
      caste: 'consul',
      attrs: makeBaseAttrs('mutant', { str: -2, agi: 0, tou: 2, int: 1, wil: 3, ego: 5 }),
      mutations: ['light_manipulation', 'beguiling', 'force_bubble'],
      defects: ['blinking_tic'],
      unstableGenome: 1,
      cybernetic: null,
      startingVillage: 'oakhaven',
    },
  },
  {
    id: 'praetorian',
    title: 'Praetorian',
    subtitle: 'True Kin · Carbide Plate & Hand Bones',
    build: {
      name: 'Cassian of Ibul',
      playMode: 'classic',
      genotype: 'truekin',
      morphotype: 'standard',
      calling: 'warden',
      caste: 'praetorian',
      attrs: makeBaseAttrs('truekin', { str: 4, agi: 2, tou: 3, int: 0, wil: 1, ego: 0 }),
      mutations: [],
      defects: [],
      unstableGenome: 0,
      cybernetic: 'carbide_hand_bones',
      startingVillage: 'oakhaven',
    },
  },
  {
    id: 'artifex',
    title: 'Artifex',
    subtitle: 'True Kin · Bioscanner Laser Tinker',
    build: {
      name: 'Nadia the Artifex',
      playMode: 'classic',
      genotype: 'truekin',
      morphotype: 'standard',
      calling: 'tinker',
      caste: 'artifex',
      attrs: makeBaseAttrs('truekin', { str: -1, agi: 3, tou: 2, int: 5, wil: 0, ego: 0 }),
      mutations: [],
      defects: [],
      unstableGenome: 0,
      cybernetic: 'optical_bioscanner',
      startingVillage: 'spindle_bazaar',
    },
  },
  {
    id: 'apostle_static',
    title: 'Static Apostle',
    subtitle: 'Mutant Tinker · Volts & Force Bubble',
    build: {
      name: 'Orin Spark-Tongue',
      playMode: 'classic',
      genotype: 'mutant',
      morphotype: 'standard',
      calling: 'tinker',
      caste: 'artifex',
      attrs: makeBaseAttrs('mutant', { str: 0, agi: 1, tou: 2, int: 4, wil: 1, ego: 2 }),
      mutations: ['electrical_generation', 'force_bubble', 'regeneration'],
      defects: ['amphibious'],
      unstableGenome: 1,
      cybernetic: null,
      startingVillage: 'oakhaven',
    },
  },
];
