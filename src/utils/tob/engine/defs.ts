/**
 * Caverns of Tob engine: definition tables: skills, mutations, cybernetics, recipes, ammunition.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import type { ArtId } from '../tobArts';
import { TINKER_TIER_MIN_INT } from '../tobArtifacts';
import { PHASE12_TINKER_RECIPES } from '../tobCatalog';
import { SKILL_DEFS, SKILL_TREE_LABELS, SKILL_TREE_ORDER, meetsSkillNeeds } from '../tobSkills';
import type {
  AmmoKind,
  CookingRecipe,
  CyberneticDef,
  CyberneticId,
  MutationDef,
  MutationId,
  SkillId,
  TinkerRecipe,
  TobActor,
} from './model';

export { SKILL_DEFS, SKILL_TREE_LABELS, SKILL_TREE_ORDER };

/** Max HP a skill grants the moment it is learned. */
export const SKILL_MAX_HP: Partial<Record<SkillId, number>> = { sv_hardy: 8, sv_salt_tough: 12 };

/** Player-only: an art (tobArts) the pilgrim has been taught. Every rule in ARTS is applied where this is asked. */
export function hasArt(actor: TobActor, id: ArtId): boolean {
  return Boolean(actor.isPlayer && actor.arts?.includes(id));
}

/** Player-only: NPCs never hold skills, so every hook can ask this. */
export function hasSkill(actor: TobActor, id: SkillId): boolean {
  return Boolean(actor.isPlayer && actor.skills?.includes(id));
}

/** Turns left of a skill that lasts (player only). */
export function getSkillTurns(actor: TobActor, id: SkillId): number {
  return actor.isPlayer ? actor.skillTurns?.[id] ?? 0 : 0;
}

/** Whether this skill could be learned now: prerequisite known, attribute high enough, not already owned. Points are checked separately. */
export function isSkillUnlockable(actor: TobActor, id: SkillId): boolean {
  const def = SKILL_DEFS[id];
  if (!def || actor.skills?.includes(id) || !meetsSkillNeeds(actor.attrs, id)) return false;
  return !def.requires || Boolean(actor.skills?.includes(def.requires));
}

/** Adds a skill and applies its one-off effects. The caller pays for it. */
export function grantSkill(actor: TobActor, id: SkillId): void {
  actor.skills = [...(actor.skills ?? []), id];
  const hp = SKILL_MAX_HP[id] ?? 0;
  if (hp) {
    actor.maxHp += hp;
    actor.hp = Math.min(actor.maxHp, actor.hp + hp);
  }
  if (id === 'long_blade_stance' && !actor.stance) actor.stance = 'dueling';
}

export const isBelowHpFraction = (a: TobActor, f: number): boolean => a.maxHp > 0 && a.hp < a.maxHp * f;

export const AMMO_LABELS: Record<AmmoKind, string> = {
  arrow: 'Arrows',
  slug: 'Lead Slugs',
  cell: 'Energy Cells',
};

export const TINKER_RECIPES: TinkerRecipe[] = [
  { id: 'thermal_grenade', name: 'Thermal Grenade', bitsCost: 2, tinkerTier: 1, minInt: TINKER_TIER_MIN_INT[1], summary: '3x3 incendiary blast (+fire).' },
  { id: 'freeze_grenade', name: 'Freeze Grenade', bitsCost: 2, tinkerTier: 1, minInt: TINKER_TIER_MIN_INT[1], summary: '3x3 cryogenic flash-freeze.' },
  { id: 'acid_grenade', name: 'Acid Grenade', bitsCost: 2, tinkerTier: 2, minInt: TINKER_TIER_MIN_INT[2], summary: '3x3 caustic splash + pools.' },
  { id: 'energy_cells', name: '+6 Energy Cells', bitsCost: 2, tinkerTier: 2, minInt: TINKER_TIER_MIN_INT[2], summary: 'Refill energy weapon & Recoiler cells.' },
  { id: 'lead_slugs', name: '+10 Lead Slugs', bitsCost: 1, tinkerTier: 1, minInt: TINKER_TIER_MIN_INT[1], summary: 'Press fresh rifle ammunition.' },
  { id: 'oakhaven_recoiler', name: 'Oakhaven Recoiler', bitsCost: 5, tinkerTier: 3, minInt: TINKER_TIER_MIN_INT[3], summary: 'Reusable town transponder.' },
  { id: 'mining_pickaxe', name: 'Mining Pickaxe', bitsCost: 3, tinkerTier: 1, minInt: TINKER_TIER_MIN_INT[1], summary: 'Dig through stone walls & vault doors, slowly and loudly. Chrome wants Strength 20.' },
  { id: 'spray_a_brain', name: 'Spray-a-Brain', bitsCost: 4, tinkerTier: 3, minInt: TINKER_TIER_MIN_INT[3], summary: 'Wake an adjacent wall, door, chest, hedge, torch or corpse into a creature of its own: not a follower.' },
  ...PHASE12_TINKER_RECIPES,
];

export const COOKING_RECIPES: CookingRecipe[] = [
  {
    id: 'hearth_warmed',
    name: 'Hearth-Warmed Broth',
    ingredientLabel: '1 dram water',
    waterCost: 1,
    turns: 80,
    summary: 'Instant +10 HP, normalizes body temp, and grants +1 DV for 80 turns.',
  },
  {
    id: 'hydration_surge',
    name: 'Spiced Brine Stew',
    ingredient: 'brine_salt',
    ingredientLabel: 'Cured Brine Salt',
    turns: 120,
    summary: 'Whenever you sip water, surge for +6 HP. Lasts 120 turns.',
  },
  {
    id: 'thermal_carapace',
    name: 'Phosphor Cap Skewer',
    ingredient: 'glowcap',
    ingredientLabel: 'Glow-Cap Fungus',
    turns: 120,
    summary: '+2 AV, immune to Burn & Freeze, and standing in fire heals +2 HP.',
  },
  {
    id: 'sand_strider',
    name: 'Jerky & Ash Broth',
    ingredient: 'jerky',
    ingredientLabel: 'Sun-Dried Jerky',
    turns: 120,
    summary: '+2 Hit, +1 melee PV, and +1 HP regen every 4 turns.',
  },
  {
    id: 'vitality_brew',
    name: 'Witchwood Decoction',
    ingredient: 'witchwood',
    ingredientLabel: 'Witchwood Bark',
    turns: 100,
    summary: 'Instant +18 HP, cures Bleed/Poison, and +2 AV / +2 DV for 100 turns.',
  },
];

export const MUTATION_DEFS: Record<MutationId, MutationDef> = {
  multiple_arms: {
    id: 'multiple_arms',
    name: 'Multiple Arms',
    category: 'physical',
    active: false,
    cooldown: 0,
    summary: 'Grows an extra pair of arms and hands. Extra melee weapons can strike in tandem.',
  },
  two_headed: {
    id: 'two_headed',
    name: 'Two-Headed',
    category: 'physical',
    active: false,
    cooldown: 0,
    summary: 'Grows a second Head and Face slot for extra helms or wearable severed faces, and cuts ability cooldowns by 20%.',
  },
  carapace: {
    id: 'carapace',
    name: 'Carapace',
    category: 'physical',
    active: false,
    cooldown: 0,
    summary: 'Hardened chitin shell granting +3 AV and acid resistance.',
  },
  regeneration: {
    id: 'regeneration',
    name: 'Regeneration',
    category: 'physical',
    active: false,
    cooldown: 0,
    summary: 'Rapidly mends wounds every 4 turns and regrows severed limbs.',
  },
  horns: {
    id: 'horns',
    name: 'Horns',
    category: 'physical',
    active: false,
    cooldown: 0,
    summary: 'Jagged cranial horns: a bonus gore in melee that can open a bleed. On a Charge they always swing, pierce deeper and bleed. Dice, PV and bleed grow with rank.',
  },
  light_manipulation: {
    id: 'light_manipulation',
    name: 'Light Manipulation',
    category: 'mental',
    active: true,
    targetKind: 'enemy',
    cooldown: 1,
    maxCharges: 4,
    summary: 'Fire a focused lase beam at any visible foe (2d6+EGO, bypasses AV). 4 charges, recharges over time.',
  },
  teleportation: {
    id: 'teleportation',
    name: 'Teleportation',
    category: 'mental',
    active: true,
    targetKind: 'tile',
    cooldown: 16,
    summary: 'Instantly fold space to any visible walkable tile.',
  },
  beguiling: {
    id: 'beguiling',
    name: 'Beguiling',
    category: 'mental',
    active: true,
    targetKind: 'enemy',
    cooldown: 22,
    summary: 'Enthrall a visible creature (Ego vs Mental Armor) into fighting for you, toughened by your will. Holds 1 thrall, 2 at effective rank 4, 3 at 8; the oldest slips free.',
  },
wings: {
    id: 'wings',
    name: 'Wings',
    category: 'physical',
    active: false,
    cooldown: 0,
    summary: 'Membranous salt-wings: +2 DV and hover safely over floor acid and flames.',
  },
  electrical_generation: {
    id: 'electrical_generation',
    name: 'Electrical Generation',
    category: 'physical',
    active: true,
    targetKind: 'self',
    cooldown: 3,
    maxCharges: 4,
    summary: 'Your body is a capacitor: charge builds by itself. Discharge all of it into every hostile within 3 tiles (1d4+ per charge, bypasses AV, can stun). Resists shock; a full capacitor slowly refills drained power cells.',
  },
  force_bubble: {
    id: 'force_bubble',
    name: 'Force Bubble',
    category: 'mental',
    active: true,
    targetKind: 'self',
    cooldown: 18,
    summary: 'Project a 6-turn stasis shield that blocks all attacks and shoves adjacent foes back.',
  },
  phasing: {
    id: 'phasing',
    name: 'Phasing',
    category: 'physical',
    active: true,
    targetKind: 'self',
    cooldown: 28,
    summary: 'Shift out of phase for 4+rank turns: drift through solid matter, untouched by weapons, bolts and burning ground. Striking a foe pulls you back into phase; ending inside rock shunts you out for damage.',
  },
  domination: {
    id: 'domination',
    name: 'Domination',
    category: 'mental',
    active: true,
    targetKind: 'enemy',
    cooldown: 35,
    summary: 'Pilot a creature (Ego vs Mental Armor) while your own body lies dormant. Returning [R], host death, leaving the zone, or pain in your body snaps you back. If your body dies, you are trapped in the host.',
  },
  temporal_fugue: {
    id: 'temporal_fugue',
    name: 'Temporal Fugue',
    category: 'mental',
    active: true,
    targetKind: 'self',
    cooldown: 28,
    summary: 'Pulls 1–4 armed temporal clones of yourself from adjacent timelines. They fight with your gear and combat powers, then dissolve before you can call the next set.',
  },
  brine_gills: {
    id: 'brine_gills',
    name: 'Brine Gills',
    category: 'physical',
    active: false,
    cooldown: 0,
    summary: 'Feathery gill-slits along the neck. Thirst builds 35% slower, brackish water from a vessel drinks as clean as fresh, and standing in water mends 1 HP every other turn.',
  },
  prehensile_tail: {
    id: 'prehensile_tail',
    name: 'Prehensile Tail',
    category: 'physical',
    active: false,
    cooldown: 0,
    summary: 'A muscular balancing tail: +1 DV and a bonus tail-lash in melee (1d4, PV 5).',
  },
  ember_blood: {
    id: 'ember_blood',
    name: 'Ember Blood',
    category: 'physical',
    active: false,
    cooldown: 0,
    summary: 'Your blood smoulders on contact with air. Melee attackers who wound you take 1d4+rank fire damage and heat up.',
  },
  mule_spine: {
    id: 'mule_spine',
    name: 'Mule Spine',
    category: 'physical',
    active: false,
    cooldown: 0,
    summary: 'A thickened, double-braced spine: +75 lbs carrying capacity and +4 Max HP.',
  },
  lantern_eyes: {
    id: 'lantern_eyes',
    name: 'Lantern Eyes',
    category: 'physical',
    active: false,
    cooldown: 0,
    summary: 'Wide reflective eyes that glow faintly in the dark: +3 sight radius and +1 to hit with missile weapons.',
  },
  spore_bellows: {
    id: 'spore_bellows',
    name: 'Spore Bellows',
    category: 'physical',
    active: true,
    targetKind: 'self',
    cooldown: 14,
    summary: 'Exhale a choking cloud from a second lung: poisons every hostile within 2 tiles for 4+rank turns.',
  },
  dowsing: {
    id: 'dowsing',
    name: 'Dowsing',
    category: 'mental',
    active: true,
    targetKind: 'self',
    cooldown: 40,
    summary: 'Listen to where the water wants to go. Reveals every stairway, liquid pool and hidden cache in the zone. Rank shortens the cooldown.',
  },
  kinetic_lash: {
    id: 'kinetic_lash',
    name: 'Kinetic Lash',
    category: 'mental',
    active: true,
    targetKind: 'enemy',
    cooldown: 9,
    summary: 'Hurl a visible creature up to 3 tiles straight away from you. Slamming into a wall deals 2d4+rank and stuns it.',
  },
  dread_hymn: {
    id: 'dread_hymn',
    name: 'Dread Hymn',
    category: 'mental',
    active: true,
    targetKind: 'self',
    cooldown: 24,
    summary: 'Hum a note that should not exist. Hostiles within 5 tiles must resist with Willpower or be stunned for 2 turns.',
  },
  borrowed_years: {
    id: 'borrowed_years',
    name: 'Borrowed Years',
    category: 'mental',
    active: true,
    targetKind: 'self',
    cooldown: 30,
    summary: 'Spend your future to survive the present: restore 40% Max HP (+5% per rank) and stop bleeding, but permanently lose 1 Max HP.',
  },
  afterimage: {
    id: 'afterimage',
    name: 'Afterimage',
    category: 'mental',
    active: false,
    cooldown: 0,
    summary: 'You leave a lagging copy of yourself a heartbeat behind. 12% (+2% per rank) of melee attacks strike it instead.',
  },
  ancestral_recall: {
    id: 'ancestral_recall',
    name: 'Ancestral Recall',
    category: 'mental',
    active: false,
    cooldown: 0,
    summary: 'Your forebears\' lessons surface when you need them: +25% experience from every kill (+5% per rank).',
  },
  multiple_legs: {
    id: 'multiple_legs',
    name: 'Multiple Legs',
    category: 'physical',
    active: false,
    cooldown: 0,
    summary: 'Grows an extra Feet slot, +20 Move Speed (+5/rank), +40 lbs carry cap (+15/rank), longer Sprints, and surer footing over floor hazards.',
  },
  photosynthetic_skin: {
    id: 'photosynthetic_skin',
    name: 'Photosynthetic Skin',
    category: 'physical',
    active: false,
    cooldown: 0,
    summary: 'Under open daylight, gain +QN, slower thirst, and solar HP regen—peaking during High Sun. Dormant underground or at night.',
  },
  cryo_glands: {
    id: 'cryo_glands',
    name: 'Cryo Glands',
    category: 'physical',
    active: true,
    targetKind: 'tile',
    cooldown: 15,
    summary: 'Wards off ambient chill and blasts a 3x3 cryo-burst (range 6) that extinguishes flames, freezes pools, and chills/freezes creatures.',
  },
  corrosive_gas: {
    id: 'corrosive_gas',
    name: 'Corrosive Gas',
    category: 'physical',
    active: true,
    targetKind: 'self',
    cooldown: 19,
    summary: 'Vent a lingering caustic cloud around you (radius 1, radius 2 at Rank 4+). You are immune; respirators halve damage and Filter Lungs scrub it.',
  },
  sunder_mind: {
    id: 'sunder_mind',
    name: 'Sunder Mind',
    category: 'mental',
    active: true,
    targetKind: 'enemy',
    cooldown: 12,
    summary: 'Psychic lance (Ego vs Mental Armor): deals 2d6+2*rank AV-bypassing damage and shreds the target\'s Mental Armor for 4 turns.',
  },
  clairvoyance: {
    id: 'clairvoyance',
    name: 'Clairvoyance',
    category: 'mental',
    active: true,
    targetKind: 'tile',
    cooldown: 21,
    summary: 'Scry any tile in the zone through solid rock, revealing tiles and creatures inside a growing radius for several turns.',
  },
  mental_mirror: {
    id: 'mental_mirror',
    name: 'Mental Mirror',
    category: 'mental',
    active: true,
    targetKind: 'self',
    cooldown: 18,
    summary: 'Passive +MA and half Brain Brine backlash. Activate for +4 bonus MA and reflect hostile psychic attacks back at their caster.',
  },
  force_wall: {
    id: 'force_wall',
    name: 'Force Wall',
    category: 'mental',
    active: true,
    targetKind: 'tile',
    cooldown: 17,
    summary: 'Project a translucent 3-tile force barrier (5 tiles at Rank 4+) that blocks movement, missiles and throws while preserving sightlines. Light passes through. Collapses under Normality.',
  },
  precognition: {
    id: 'precognition',
    name: 'Precognition',
    category: 'mental',
    active: true,
    targetKind: 'self',
    cooldown: 80,
    summary: 'Split off a 40-turn vision of the future. Revert at will—or upon death inside the vision—to the exact moment and RNG seed you cast it.',
  },
  burgeoning: {
    id: 'burgeoning',
    name: 'Burgeoning',
    category: 'mental',
    active: true,
    targetKind: 'tile',
    cooldown: 24,
    summary: 'Call up volatile, autonomous spore-flora around a target tile to choke corridors and harry anything nearby.',
  },
  teleport_other: {
    id: 'teleport_other',
    name: 'Teleport Other',
    category: 'mental',
    active: true,
    targetKind: 'enemy',
    cooldown: 18,
    summary: 'Psychic contest (Ego vs MA): hurl a creature across the zone onto random reachable ground, stunning it briefly.',
  },
  metamorphosis: {
    id: 'metamorphosis',
    name: 'Metamorphosis',
    category: 'mental',
    active: true,
    targetKind: 'enemy',
    cooldown: 40,
    summary: 'Reshape your flesh into another creature’s physical frame and limbs while keeping your own mind, skills, and mutations.',
  },
  burrowing_claws: {
    id: 'burrowing_claws',
    name: 'Burrowing Claws',
    category: 'physical',
    active: false,
    cooldown: 0,
    summary: 'Digs salt and stone with no pickaxe (Ctrl + direction, or -): 5 a blow, +1 a rank. Empty-handed you strike with them: 1d6, PV 5, both growing with rank.',
  },
};

export const CYBERNETIC_DEFS: Record<CyberneticId, CyberneticDef> = {
  night_vision: {
    id: 'night_vision',
    name: 'Night Vision',
    slot: 'Face',
    summary: 'Expands sight radius from 9 to 13 tiles in subterranean dark.',
  },
  carbide_hand_bones: {
    id: 'carbide_hand_bones',
    name: 'Carbide Hand Bones',
    slot: 'Hands',
    summary: 'Unarmed strikes hit with 1d8 damage and PV 7 (+2 bonus PV on all melee).',
  },
  biodynamic_power_plant: {
    id: 'biodynamic_power_plant',
    name: 'Biodynamic Power Plant',
    slot: 'Body',
    summary: '+15 Quickness, +6 Max HP, slower thirst drain, and current for Jacked weapons.',
  },
  dermal_insulation: {
    id: 'dermal_insulation',
    name: 'Dermal Insulation',
    slot: 'Body',
    summary: 'Subdermal ceramic mesh: +1 AV and full immunity to burning and freezing.',
  },
  optical_bioscanner: {
    id: 'optical_bioscanner',
    name: 'Optical Bioscanner',
    slot: 'Face',
    summary: 'Target telemetry overlay: +2 Hit on melee & missile attacks and +1 DV.',
  },
  filter_lung: {
    id: 'filter_lung',
    name: 'Filter Lung',
    slot: 'Body',
    summary: 'A ceramic membrane lung that scrubs toxins: immune to poison and to spore infections.',
  },
  spring_tendons: {
    id: 'spring_tendons',
    name: 'Spring Tendons',
    slot: 'Feet',
    summary: 'Coiled alloy tendons in both legs: +20 Move Speed.',
  },
  cranial_faraday_lattice: {
    id: 'cranial_faraday_lattice',
    name: 'Cranial Faraday Lattice',
    slot: 'Head',
    summary: 'Copper-silver skull mesh: +4 Mental Armor, half Brain Brine backlash, and shocks hostile psionics back.',
  },
  neural_coprocessor: {
    id: 'neural_coprocessor',
    name: 'Neural Co-Processor',
    slot: 'Head',
    summary: 'Cortex logic co-rail: +3 effective INT (Tinker tiers, SP, secret detection), +2 artifact examine, and +1 Bit on disassemble.',
  },
  nocturnal_thermograph: {
    id: 'nocturnal_thermograph',
    name: 'Nocturnal Thermograph',
    slot: 'Face',
    summary: 'Infrared optics: +2 sight radius, erases night vision & lost penalties, and tracks warm creatures through walls within 8 tiles.',
  },
  stabilizer_arm_locks: {
    id: 'stabilizer_arm_locks',
    name: 'Stabilizer Arm Locks',
    slot: 'Arm',
    summary: 'Gyro-locked wrist braces: +2 missile Hit, +2 missile PV, expanded 19-20 ranged crits, and immune to disarm.',
  },
  hydraulic_treads: {
    id: 'hydraulic_treads',
    name: 'Hydraulic Treads',
    slot: 'Feet',
    summary: 'Piston-driven greave mounts: +15 Move Speed, +2 PV & +1d6 impact on Charge, and heavy knockback resistance.',
  },
  intravenous_med_port: {
    id: 'intravenous_med_port',
    name: 'Intravenous Med-Port',
    slot: 'Body',
    summary: 'Subclavian injector manifold: +50% instant heal and +2 turns duration on tonics, salves, shade oil, and medical vials.',
  },
  equipment_rack: {
    id: 'equipment_rack',
    name: 'Equipment Rack',
    slot: 'Back',
    summary: 'Articulated dorsal frame: adds an extra Back slot and Utility Arm slot, plus +40 lbs carrying capacity.',
  },
  subdermal_aegis_weave: {
    id: 'subdermal_aegis_weave',
    name: 'Subdermal Aegis Weave',
    slot: 'Body',
    summary: 'Ballistic filament mesh: +2 AV, +1 DV, halves bleed duration, and wards limbs against severing.',
  },
};
