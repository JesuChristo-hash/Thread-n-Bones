/**
 * Caverns of Tob engine: definition tables: skills, mutations, cybernetics, recipes, ammunition.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import type { ArtId } from '../tobArts';
import { PHASE12_TINKER_RECIPES } from '../tobCatalog';
import type {
  AmmoKind,
  CookingRecipe,
  CyberneticDef,
  CyberneticId,
  MutationDef,
  MutationId,
  SkillDef,
  SkillId,
  SkillTree,
  TinkerRecipe,
  TobActor,
} from './model';

export const SKILL_TREE_LABELS: Record<SkillTree, string> = {
  long_blade: 'Long Blade',
  axe: 'Axe',
  short_blade: 'Short Blade',
  cudgel: 'Cudgel',
  archery: 'Archery & Firearms',
  tactics: 'Tactics',
  survival: 'Survival',
};

export const SKILL_TREE_ORDER: SkillTree[] = ['long_blade', 'axe', 'short_blade', 'cudgel', 'archery', 'tactics', 'survival'];

const skill = (d: SkillDef): SkillDef => d;

export const SKILL_DEFS: Record<SkillId, SkillDef> = {
  // Long Blade
  long_blade_stance: skill({ id: 'long_blade_stance', name: 'Long Blade Stances', tree: 'long_blade', weaponClass: 'long_blade', cost: 1,
    summary: 'Cycle Defensive (+1 AV/+2 DV), Dueling (+2 Hit/+1 PV), or Aggressive (+2 PV/+2 DMG/-2 DV) via [V].' }),
  lb_discipline: skill({ id: 'lb_discipline', name: 'Blade Discipline', tree: 'long_blade', weaponClass: 'long_blade', cost: 1, requires: 'long_blade_stance',
    summary: '+1 Hit and +1 PV with long blades in every stance.' }),
  lb_parry: skill({ id: 'lb_parry', name: 'Parry', tree: 'long_blade', weaponClass: 'long_blade', cost: 2, requires: 'long_blade_stance',
    summary: 'With a long blade in hand, turn aside 15% of melee blows (25% in Defensive stance).' }),
  lb_master: skill({ id: 'lb_master', name: 'Swordmaster', tree: 'long_blade', weaponClass: 'long_blade', cost: 3, requires: 'lb_discipline',
    summary: 'Long blades crit on a natural 19-20 and gain +2 damage.' }),
  // Axe
  axe_cleave: skill({ id: 'axe_cleave', name: 'Axe Cleave', tree: 'axe', weaponClass: 'axe', cost: 1,
    summary: 'Axe penetrations have a 55% chance to cleave -1 AV (stacks to -5) and boost dismemberment.' }),
  axe_hew: skill({ id: 'axe_hew', name: 'Hew', tree: 'axe', weaponClass: 'axe', cost: 1, requires: 'axe_cleave',
    summary: '+2 damage with axes.' }),
  axe_berserk: skill({ id: 'axe_berserk', name: 'Berserk', tree: 'axe', weaponClass: 'axe', cost: 2, requires: 'axe_cleave',
    summary: 'Below half HP, axes gain +2 PV and +2 damage.' }),
  axe_headsman: skill({ id: 'axe_headsman', name: 'Headsman', tree: 'axe', weaponClass: 'axe', cost: 3, requires: 'axe_hew',
    summary: 'Cleave triggers 80% of the time and stacks to -8 AV.' }),
  // Short Blade
  short_blade_flurry: skill({ id: 'short_blade_flurry', name: 'Short Blade Flurry', tree: 'short_blade', weaponClass: 'short_blade', cost: 1,
    summary: 'Offhand short blades strike 90% of the time and inflict 3-turn bleeding on 45% of hits.' }),
  sb_quick_hands: skill({ id: 'sb_quick_hands', name: 'Quick Hands', tree: 'short_blade', weaponClass: 'short_blade', cost: 1, requires: 'short_blade_flurry',
    summary: '+2 Hit with short blades.' }),
  sb_backstab: skill({ id: 'sb_backstab', name: 'Find the Gap', tree: 'short_blade', weaponClass: 'short_blade', cost: 2, requires: 'short_blade_flurry',
    summary: 'Short blades deal +3 damage to bleeding, stunned or frozen foes.' }),
  sb_rapid_jab: skill({ id: 'sb_rapid_jab', name: 'Rapid Jab', tree: 'short_blade', weaponClass: 'short_blade', cost: 3, requires: 'sb_quick_hands',
    summary: 'Short blades crit on a natural 19-20, and Flurry bleeds on 70% of hits.' }),
  // Cudgel
  cudgel_slam: skill({ id: 'cudgel_slam', name: 'Cudgel Slam', tree: 'cudgel', weaponClass: 'cudgel', cost: 1,
    summary: 'Cudgels, warhammers, and mauls have a 40% chance on penetration to stun foes for 2 turns.' }),
  cg_bonecrusher: skill({ id: 'cg_bonecrusher', name: 'Bonecrusher', tree: 'cudgel', weaponClass: 'cudgel', cost: 1, requires: 'cudgel_slam',
    summary: '+1 PV with cudgels.' }),
  cg_concussive: skill({ id: 'cg_concussive', name: 'Concussive Blows', tree: 'cudgel', weaponClass: 'cudgel', cost: 2, requires: 'cudgel_slam',
    summary: 'Slam stuns 60% of the time, for 3 turns.' }),
  cg_shatterer: skill({ id: 'cg_shatterer', name: 'Shatterer', tree: 'cudgel', weaponClass: 'cudgel', cost: 3, requires: 'cg_bonecrusher',
    summary: 'Cudgels deal +3 damage to stunned foes and crit on a natural 19-20.' }),
  // Archery & Firearms
  ar_steady_aim: skill({ id: 'ar_steady_aim', name: 'Steady Aim', tree: 'archery', cost: 1,
    summary: '+2 Hit with bows and guns.' }),
  ar_deep_draw: skill({ id: 'ar_deep_draw', name: 'Deep Draw', tree: 'archery', cost: 1, requires: 'ar_steady_aim',
    summary: '+1 PV with bows and guns.' }),
  ar_sharpshooter: skill({ id: 'ar_sharpshooter', name: 'Sharpshooter', tree: 'archery', cost: 2, requires: 'ar_steady_aim',
    summary: 'Bows and guns crit on a natural 19-20.' }),
  ar_kill_shot: skill({ id: 'ar_kill_shot', name: 'Kill Shot', tree: 'archery', cost: 3, requires: 'ar_deep_draw',
    summary: 'Shots deal +3 damage to foes below half HP.' }),
  // Tactics
  tac_footwork: skill({ id: 'tac_footwork', name: 'Footwork', tree: 'tactics', cost: 1,
    summary: '+1 DV.' }),
  tac_steel_skin: skill({ id: 'tac_steel_skin', name: 'Brace', tree: 'tactics', cost: 1,
    summary: '+1 AV and +2 Bearing.' }),
  tac_fleet: skill({ id: 'tac_fleet', name: 'Fleet-Footed', tree: 'tactics', cost: 2, requires: 'tac_footwork',
    summary: '+10 Move Speed.' }),
  tac_veteran: skill({ id: 'tac_veteran', name: 'Battle-Hardened', tree: 'tactics', cost: 3, requires: 'tac_steel_skin',
    summary: '+1 AV, +1 DV and +3 Bearing.' }),
  // Survival
  sv_hardy: skill({ id: 'sv_hardy', name: 'Hardy', tree: 'survival', cost: 1,
    summary: '+8 Max HP.' }),
  sv_salt_tough: skill({ id: 'sv_salt_tough', name: 'Salt-Tough', tree: 'survival', cost: 2, requires: 'sv_hardy',
    summary: '+12 Max HP.' }),
  sv_last_stand: skill({ id: 'sv_last_stand', name: 'Last Stand', tree: 'survival', cost: 3, requires: 'sv_hardy',
    summary: 'Below a quarter HP, gain +3 DV and +2 AV.' }),
};

/** Max HP a skill grants the moment it is learned. */
const SKILL_MAX_HP: Partial<Record<SkillId, number>> = { sv_hardy: 8, sv_salt_tough: 12 };

/** Player-only: an art (tobArts) the pilgrim has been taught. Every rule in ARTS is applied where this is asked. */
export function hasArt(actor: TobActor, id: ArtId): boolean {
  return Boolean(actor.isPlayer && actor.arts?.includes(id));
}

/** Player-only: NPCs never hold skills, so every hook can ask this. */
export function hasSkill(actor: TobActor, id: SkillId): boolean {
  return Boolean(actor.isPlayer && actor.skills?.includes(id));
}

/** Whether this skill could be learned now (prerequisite known, not already owned). Points are checked separately. */
export function isSkillUnlockable(actor: TobActor, id: SkillId): boolean {
  const def = SKILL_DEFS[id];
  if (!def || actor.skills?.includes(id)) return false;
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
  { id: 'thermal_grenade', name: 'Thermal Grenade', bitsCost: 2, tinkerTier: 1, minInt: 12, summary: '3x3 incendiary blast (+fire).' },
  { id: 'freeze_grenade', name: 'Freeze Grenade', bitsCost: 2, tinkerTier: 1, minInt: 12, summary: '3x3 cryogenic flash-freeze.' },
  { id: 'acid_grenade', name: 'Acid Grenade', bitsCost: 2, tinkerTier: 2, minInt: 16, summary: '3x3 caustic splash + pools.' },
  { id: 'energy_cells', name: '+6 Energy Cells', bitsCost: 2, tinkerTier: 2, minInt: 16, summary: 'Refill energy weapon & Recoiler cells.' },
  { id: 'lead_slugs', name: '+10 Lead Slugs', bitsCost: 1, tinkerTier: 1, minInt: 12, summary: 'Press fresh rifle ammunition.' },
  { id: 'oakhaven_recoiler', name: 'Oakhaven Recoiler', bitsCost: 5, tinkerTier: 3, minInt: 20, summary: 'Reusable town transponder.' },
  { id: 'mining_pickaxe', name: 'Mining Pickaxe', bitsCost: 3, tinkerTier: 1, minInt: 12, summary: 'Dig straight through stone walls & vault doors.' },
  { id: 'spray_a_brain', name: 'Spray-a-Brain', bitsCost: 4, tinkerTier: 3, minInt: 20, summary: 'Wake an adjacent wall, door, chest, hedge, torch or corpse into a creature of its own: not a follower.' },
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
