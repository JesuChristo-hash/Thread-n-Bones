/**
 * Skill trees. Pure: no engine import, no RNG.
 *
 * A skill is either a passive or an action (`active`), used through `performUseSkill` in engine/skills.ts.
 * Anything past the first step of a tree asks for an attribute (`needs`: any one of `any`, at `min` or more,
 * read from the base score, never from gear). Skills already known are kept whatever the scores say.
 */
export type SkillAttr = 'str' | 'agi' | 'tou' | 'int' | 'wil' | 'ego';

export type SkillTree =
  | 'long_blade' | 'axe' | 'short_blade' | 'cudgel' | 'archery'
  | 'tactics' | 'acrobatics' | 'survival' | 'resolve'
  | 'persuasion' | 'wayfaring' | 'cooking' | 'physic' | 'tinkering';

export type SkillId =
  | 'long_blade_stance' | 'lb_discipline' | 'lb_parry' | 'lb_master'
  | 'axe_cleave' | 'axe_hew' | 'axe_berserk' | 'axe_headsman'
  | 'short_blade_flurry' | 'sb_quick_hands' | 'sb_backstab' | 'sb_rapid_jab'
  | 'cudgel_slam' | 'cg_bonecrusher' | 'cg_concussive' | 'cg_shatterer'
  | 'ar_steady_aim' | 'ar_deep_draw' | 'ar_sharpshooter' | 'ar_kill_shot'
  | 'tac_steel_skin' | 'tac_trip' | 'tac_veteran'
  | 'tac_footwork' | 'tac_fleet' | 'ac_vault' | 'ac_slip' | 'ac_blur'
  | 'sv_hardy' | 'sv_salt_tough' | 'sv_last_stand'
  | 'rs_open_hand' | 'rs_centre' | 'rs_weight' | 'rs_unbroken'
  | 'ps_tongue' | 'ps_parley' | 'ps_rally' | 'ps_convert'
  | 'wf_pathwise' | 'wf_forage' | 'wf_quiet' | 'wf_read_ground'
  | 'ck_long_simmer' | 'ck_shared_pot' | 'ck_deep_flavour'
  | 'ph_dressing' | 'ph_strong_medicine' | 'ph_bonesetter'
  | 'tk_strip' | 'tk_tinker_1' | 'tk_tinker_2' | 'tk_tinker_3' | 'tk_overload' | 'tk_turret';

/** What an action is aimed at. A `foe` is anyone hostile; a `peer` anyone at all who is not already with you. */
export type SkillTarget = 'self' | 'foe' | 'peer' | 'tile';

export interface SkillActive {
  /** Name in the action bar, at most 10 characters. */
  label: string;
  target: SkillTarget;
  /** Reach in tiles (square). 1 for a blow at arm's length. */
  range?: number;
  /** Turns before it can be used again, before Willpower. */
  cooldown: number;
  /** What must be in hand. */
  wields?: 'long_blade' | 'axe' | 'short_blade' | 'cudgel' | 'missile';
  /** Salvage bits it costs. */
  bits?: number;
}

export interface SkillDef {
  id: SkillId;
  name: string;
  tree: SkillTree;
  /** The weapon the skill works through, if any. */
  weaponClass?: 'long_blade' | 'axe' | 'short_blade' | 'cudgel';
  cost: number;
  /** Skill that must be known first. */
  requires?: SkillId;
  /** Any one of these attributes, at this score or better. */
  needs?: { any: readonly SkillAttr[]; min: number };
  /** Set on a skill that is something you do. */
  active?: SkillActive;
  summary: string;
}

/** The base score each step of a tree asks for, by cost. A plain 16 opens every tree; a dumped score does not. */
export const SKILL_GATES: Record<number, number> = { 1: 16, 2: 19, 3: 22 };

export const SKILL_TREE_LABELS: Record<SkillTree, string> = {
  long_blade: 'Long Blade',
  axe: 'Axe',
  short_blade: 'Short Blade',
  cudgel: 'Cudgel',
  archery: 'Archery & Firearms',
  tactics: 'Tactics',
  acrobatics: 'Acrobatics',
  survival: 'Survival',
  resolve: 'Resolve',
  persuasion: 'Persuasion',
  wayfaring: 'Wayfaring',
  cooking: 'Cooking',
  physic: 'Physic',
  tinkering: 'Tinkering',
};

/** The attributes a tree answers to. */
export const SKILL_TREE_ATTRS: Record<SkillTree, readonly SkillAttr[]> = {
  long_blade: ['str', 'agi'],
  axe: ['str'],
  short_blade: ['agi'],
  cudgel: ['str'],
  archery: ['agi'],
  tactics: ['str', 'tou'],
  acrobatics: ['agi'],
  survival: ['tou'],
  resolve: ['wil'],
  persuasion: ['ego'],
  wayfaring: ['int', 'wil'],
  cooking: ['tou', 'int'],
  physic: ['int'],
  tinkering: ['int'],
};

export const SKILL_TREE_ORDER = Object.keys(SKILL_TREE_LABELS) as SkillTree[];

// ---- Numbers the engine and the summaries share ---------------------------------------------------------

export const LUNGE_PV = 2;
export const HEW_PV = 3;
export const HEW_CLEAVE = 2;
export const BERSERK_TURNS = 8;
export const BERSERK_DV = 3;
export const JAB_COUNT = 3;
export const SHOVE_TILES = 3;
export const AIM_HIT = 4;
export const AIM_PV = 2;
export const PIN_TURNS = 4;
export const BRACE_AV = 3;
export const BRACE_TURNS = 4;
export const SLIP_DV = 3;
export const SLIP_TURNS = 2;
export const BLUR_DV = 6;
export const BLUR_TURNS = 5;
export const VAULT_RANGE = 3;
export const SECOND_WIND_SHARE = 0.3;
export const TONGUE_EGO = 2;
export const PARLEY_TURNS = 25;
export const RALLY_RANGE = 8;
export const UNBROKEN_REST = 600;
export const QUIET_TILES = 2;
export const READ_GROUND_RANGE = 24;
export const DRESSING_TURNS = 5;
export const TURRET_BITS = 3;
export const TURRET_TURNS = 30;

const defs = {
  // Long Blade
  long_blade_stance: { name: 'Long Blade Stances', tree: 'long_blade', weaponClass: 'long_blade', cost: 1,
    summary: 'Cycle Defensive (+1 AV/+2 DV), Dueling (+2 Hit/+1 PV), or Aggressive (+2 PV/+2 DMG/-2 DV) via [V].' },
  lb_discipline: { name: 'Lunge', tree: 'long_blade', weaponClass: 'long_blade', cost: 1, requires: 'long_blade_stance',
    active: { label: 'Lunge', target: 'foe', range: 2, cooldown: 7, wields: 'long_blade' },
    summary: `Strike a foe up to 2 tiles off, stepping in if you must, at +${LUNGE_PV} PV. Always: +1 Hit with long blades.` },
  lb_parry: { name: 'Parry', tree: 'long_blade', weaponClass: 'long_blade', cost: 2, requires: 'long_blade_stance',
    summary: 'With a long blade in hand, turn aside 15% of melee blows (25% in Defensive stance).' },
  lb_master: { name: 'Swordmaster', tree: 'long_blade', weaponClass: 'long_blade', cost: 3, requires: 'lb_discipline',
    summary: 'Long blades crit on a natural 19-20 and gain +2 damage.' },
  // Axe
  axe_cleave: { name: 'Axe Cleave', tree: 'axe', weaponClass: 'axe', cost: 1,
    summary: 'Axe penetrations have a 55% chance to cleave -1 AV (stacks to -5) and boost dismemberment.' },
  axe_hew: { name: 'Hew', tree: 'axe', weaponClass: 'axe', cost: 1, requires: 'axe_cleave',
    active: { label: 'Hew', target: 'foe', range: 1, cooldown: 9, wields: 'axe' },
    summary: `One overhead blow at +${HEW_PV} PV. If it wounds, it always cleaves -${HEW_CLEAVE} AV. Always: +1 damage with axes.` },
  axe_berserk: { name: 'Berserk', tree: 'axe', weaponClass: 'axe', cost: 2, requires: 'axe_cleave',
    active: { label: 'Berserk', target: 'self', cooldown: 45, wields: 'axe' },
    summary: `For ${BERSERK_TURNS} turns your axes gain +2 PV and +2 damage, and you lose ${BERSERK_DV} DV. Costs no time.` },
  axe_headsman: { name: 'Headsman', tree: 'axe', weaponClass: 'axe', cost: 3, requires: 'axe_hew',
    summary: 'Cleave triggers 80% of the time and stacks to -8 AV.' },
  // Short Blade
  short_blade_flurry: { name: 'Short Blade Flurry', tree: 'short_blade', weaponClass: 'short_blade', cost: 1,
    summary: 'Offhand short blades strike 90% of the time and inflict 3-turn bleeding on 45% of hits.' },
  sb_quick_hands: { name: 'Cut and Slip', tree: 'short_blade', weaponClass: 'short_blade', cost: 1, requires: 'short_blade_flurry',
    active: { label: 'Cut & Slip', target: 'foe', range: 1, cooldown: 8, wields: 'short_blade' },
    summary: 'Strike, then slip a tile out of reach in the same breath. Always: +1 Hit with short blades.' },
  sb_backstab: { name: 'Find the Gap', tree: 'short_blade', weaponClass: 'short_blade', cost: 2, requires: 'short_blade_flurry',
    summary: 'Short blades deal +3 damage to bleeding, stunned or frozen foes.' },
  sb_rapid_jab: { name: 'Rapid Jab', tree: 'short_blade', weaponClass: 'short_blade', cost: 3, requires: 'sb_quick_hands',
    active: { label: 'Rapid Jab', target: 'foe', range: 1, cooldown: 14, wields: 'short_blade' },
    summary: `${JAB_COUNT} jabs with the main blade in one turn. Always: short blades crit on a natural 19-20.` },
  // Cudgel
  cudgel_slam: { name: 'Cudgel Slam', tree: 'cudgel', weaponClass: 'cudgel', cost: 1,
    summary: 'Cudgels, warhammers, and mauls have a 40% chance on penetration to stun foes for 2 turns.' },
  cg_bonecrusher: { name: 'Drive Back', tree: 'cudgel', weaponClass: 'cudgel', cost: 1, requires: 'cudgel_slam',
    active: { label: 'Drive Back', target: 'foe', range: 1, cooldown: 10, wields: 'cudgel' },
    summary: `Strike and send them up to ${SHOVE_TILES} tiles back (Strength against Strength). Whatever stops them short hurts them both and stuns.` },
  cg_concussive: { name: 'Ground Slam', tree: 'cudgel', weaponClass: 'cudgel', cost: 2, requires: 'cudgel_slam',
    active: { label: 'Grnd Slam', target: 'self', cooldown: 20, wields: 'cudgel' },
    summary: 'Every hostile beside you is hurt, and stunned for 2 turns unless Toughness holds. Always: your Slams stun for 3 turns.' },
  cg_shatterer: { name: 'Shatterer', tree: 'cudgel', weaponClass: 'cudgel', cost: 3, requires: 'cg_bonecrusher',
    summary: 'Cudgels deal +3 damage to stunned foes and crit on a natural 19-20.' },
  // Archery & Firearms
  ar_steady_aim: { name: 'Steady Aim', tree: 'archery', cost: 1,
    active: { label: 'Aim', target: 'self', cooldown: 4, wields: 'missile' },
    summary: `Spend a turn aiming: your next shot has +${AIM_HIT} Hit and +${AIM_PV} PV. Moving spoils it. Always: +1 Hit with bows and guns.` },
  ar_deep_draw: { name: 'Pinning Shot', tree: 'archery', cost: 1, requires: 'ar_steady_aim',
    active: { label: 'Pin Shot', target: 'foe', range: 9, cooldown: 12, wields: 'missile' },
    summary: `Fire. If it wounds, the foe cannot take a step for ${PIN_TURNS} turns, though it can still strike and shoot. Always: +1 PV with bows and guns.` },
  ar_sharpshooter: { name: 'Sharpshooter', tree: 'archery', cost: 2, requires: 'ar_steady_aim',
    summary: 'Bows and guns crit on a natural 19-20.' },
  ar_kill_shot: { name: 'Kill Shot', tree: 'archery', cost: 3, requires: 'ar_deep_draw',
    summary: 'Shots deal +3 damage to foes below half HP.' },
  // Tactics
  tac_steel_skin: { name: 'Brace', tree: 'tactics', cost: 1,
    active: { label: 'Brace', target: 'self', cooldown: 20 },
    summary: `+${BRACE_AV} AV for ${BRACE_TURNS} turns. Always: +2 Bearing.` },
  tac_trip: { name: 'Sweep the Legs', tree: 'tactics', cost: 1,
    active: { label: 'Sweep', target: 'foe', range: 1, cooldown: 12 },
    summary: 'Put a foe on its back: stunned for 2 turns if your Strength or Agility beats its Strength. Works bare-handed.' },
  tac_veteran: { name: 'Battle-Hardened', tree: 'tactics', cost: 3, requires: 'tac_steel_skin',
    summary: '+1 AV, +1 DV and +3 Bearing.' },
  // Acrobatics
  tac_footwork: { name: 'Footwork', tree: 'acrobatics', cost: 1,
    summary: '+1 DV.' },
  ac_vault: { name: 'Vault', tree: 'acrobatics', cost: 1,
    active: { label: 'Vault', target: 'tile', range: VAULT_RANGE, cooldown: 12 },
    summary: `Leap to open ground up to ${VAULT_RANGE} tiles off, over creatures, pools and fire. Not through walls.` },
  tac_fleet: { name: 'Fleet-Footed', tree: 'acrobatics', cost: 2, requires: 'tac_footwork',
    summary: '+10 Move Speed.' },
  ac_slip: { name: 'Slip Away', tree: 'acrobatics', cost: 2, requires: 'tac_footwork',
    summary: `Juke is ready again in half the time, and leaves you at +${SLIP_DV} DV for ${SLIP_TURNS} turns.` },
  ac_blur: { name: 'Blur', tree: 'acrobatics', cost: 3, requires: 'ac_slip',
    active: { label: 'Blur', target: 'self', cooldown: 45 },
    summary: `+${BLUR_DV} DV for ${BLUR_TURNS} turns. Costs no time.` },
  // Survival
  sv_hardy: { name: 'Hardy', tree: 'survival', cost: 1,
    summary: '+8 Max HP.' },
  sv_salt_tough: { name: 'Salt-Tough', tree: 'survival', cost: 2, requires: 'sv_hardy',
    summary: '+12 Max HP.' },
  sv_last_stand: { name: 'Second Wind', tree: 'survival', cost: 3, requires: 'sv_hardy',
    active: { label: '2nd Wind', target: 'self', cooldown: 150 },
    summary: `Recover ${Math.round(SECOND_WIND_SHARE * 100)}% of your HP and stop bleeding.` },
  // Resolve
  rs_open_hand: { name: 'Open Hand', tree: 'resolve', cost: 1,
    summary: 'Bare hands strike with Strength or Willpower, whichever is better, and hit harder as you level.' },
  rs_centre: { name: 'Centre', tree: 'resolve', cost: 1,
    active: { label: 'Centre', target: 'self', cooldown: 30 },
    summary: 'Shake off bleeding, poison, fire and frost, and mend HP by your Willpower.' },
  rs_weight: { name: 'Weight of Will', tree: 'resolve', cost: 2, requires: 'rs_centre',
    active: { label: 'Will', target: 'foe', range: 6, cooldown: 9 },
    summary: 'Bear down on a foe in sight up to 6 tiles away. Willpower and level set the harm; armour does not count.' },
  rs_unbroken: { name: 'Unbroken', tree: 'resolve', cost: 3, requires: 'rs_centre',
    summary: `A blow that should kill you leaves you at 1 HP instead. Not again for ${UNBROKEN_REST} turns.` },
  // Persuasion
  ps_tongue: { name: 'Silver Tongue', tree: 'persuasion', cost: 1,
    summary: `You trade as if your Ego were ${TONGUE_EGO * 2} higher.` },
  ps_parley: { name: 'Parley', tree: 'persuasion', cost: 1,
    active: { label: 'Parley', target: 'foe', range: 6, cooldown: 25 },
    summary: `Ego against Mental Armor: a foe lays off for ${PARLEY_TURNS} turns, or until someone strikes it. Not bosses, guardians, turrets or Chrome Pyramids.` },
  ps_rally: { name: 'Rally', tree: 'persuasion', cost: 2, requires: 'ps_parley',
    active: { label: 'Rally', target: 'self', cooldown: 40 },
    summary: `Companions within ${RALLY_RANGE} tiles recover 30% HP, shake off stuns and act at once.` },
  ps_convert: { name: 'Win Over', tree: 'persuasion', cost: 3, requires: 'ps_parley',
    active: { label: 'Win Over', target: 'peer', range: 1, cooldown: 60 },
    summary: 'Ego against Mental Armor: a creature beside you that is at peace joins you. One at a time. Not townsfolk, bosses, guardians or Chrome Pyramids.' },
  // Wayfaring
  wf_pathwise: { name: 'Pathwise', tree: 'wayfaring', cost: 1,
    summary: 'You lose the trail half as often.' },
  wf_forage: { name: 'Forage', tree: 'wayfaring', cost: 1,
    active: { label: 'Forage', target: 'self', cooldown: 300 },
    summary: 'On the surface, find something to cook with, or water where nothing grows. Not with a hostile in sight.' },
  wf_quiet: { name: 'Quiet Tread', tree: 'wayfaring', cost: 2, requires: 'wf_pathwise',
    summary: `Creatures notice you ${QUIET_TILES} tiles later.` },
  wf_read_ground: { name: 'Read the Ground', tree: 'wayfaring', cost: 2, requires: 'wf_pathwise',
    active: { label: 'Read Land', target: 'self', cooldown: 200 },
    summary: `Work out the lie of the land within ${READ_GROUND_RANGE} tiles and mark it on your map.` },
  // Cooking
  ck_long_simmer: { name: 'Long Simmer', tree: 'cooking', cost: 1,
    summary: 'Your meals last half as long again.' },
  ck_shared_pot: { name: 'Shared Pot', tree: 'cooking', cost: 1, requires: 'ck_long_simmer',
    summary: 'Companions in sight eat what you cook: 10 HP and the meal\'s strengths.' },
  ck_deep_flavour: { name: 'Deep Flavour', tree: 'cooking', cost: 2, requires: 'ck_long_simmer',
    summary: 'When a two-ingredient meal goes off, it also mends 10% of your HP.' },
  // Physic
  ph_dressing: { name: 'Field Dressing', tree: 'physic', cost: 1,
    active: { label: 'Dressing', target: 'self', cooldown: 60 },
    summary: `Stop your bleeding, or a companion's beside you if theirs is worse, and mend HP over ${DRESSING_TURNS} turns by your Intelligence.` },
  ph_strong_medicine: { name: 'Strong Medicine', tree: 'physic', cost: 2, requires: 'ph_dressing',
    summary: 'Tonics mend half as much again.' },
  ph_bonesetter: { name: 'Bonesetter', tree: 'physic', cost: 3, requires: 'ph_dressing',
    active: { label: 'Bonesetter', target: 'self', cooldown: 1200 },
    summary: 'Give yourself back a severed limb. Not with a hostile in sight.' },
  // Tinkering
  tk_strip: { name: 'Strip for Parts', tree: 'tinkering', cost: 1,
    summary: 'Unlocks Disassembly at any Intelligence, and scrapping yields half as many bits again.' },
  tk_tinker_1: { name: 'Tinker I', tree: 'tinkering', cost: 1,
    summary: 'Fabricate Tier-1 schematics (grenades, slugs, arrows, pickaxes), reverse-engineer, fit Tier-1 weapon mods, and socket Solar/Chem cells (requires INT 18).' },
  tk_tinker_2: { name: 'Tinker II', tree: 'tinkering', cost: 2, requires: 'tk_tinker_1',
    summary: 'Fabricate Tier-2 schematics & gadgets, fit Tier-2 weapon mods, and socket Nuclear cells (requires INT 22).' },
  tk_tinker_3: { name: 'Tinker III', tree: 'tinkering', cost: 3, requires: 'tk_tinker_2',
    summary: 'Fabricate Tier-3 schematics (Spray-a-Brain, Recoilers, EMP/Force gear), fit Tier-3/Nanon mods, and socket Antimatter cells (requires INT 26).' },
  tk_overload: { name: 'Overload', tree: 'tinkering', cost: 2, requires: 'tk_strip',
    active: { label: 'Overload', target: 'foe', range: 6, cooldown: 16 },
    summary: 'Send a surge through a machine in sight: heavy damage by Intelligence and a 2-turn stun. Bosses shrug off the stun.' },
  tk_turret: { name: 'Field Turret', tree: 'tinkering', cost: 3, requires: 'tk_overload',
    active: { label: 'Turret', target: 'tile', range: 3, cooldown: 60, bits: TURRET_BITS },
    summary: `For ${TURRET_BITS} bits, set down a turret that shoots for you for ${TURRET_TURNS} turns.` },
} satisfies Record<SkillId, Omit<SkillDef, 'id'>>;

export const SKILL_DEFS = Object.fromEntries(
  (Object.entries(defs) as Array<[SkillId, Omit<SkillDef, 'id'>]>).map(([id, d]) => [
    id,
    { ...d, id, needs: { any: SKILL_TREE_ATTRS[d.tree], min: SKILL_GATES[d.cost] } },
  ])
) as Record<SkillId, SkillDef>;

type Scores = Record<SkillAttr, number>;

/** Whether these base scores are enough for the skill. */
export function meetsSkillNeeds(attrs: Scores, id: SkillId): boolean {
  const n = SKILL_DEFS[id]?.needs;
  return !n || n.any.some((a) => attrs[a] >= n.min);
}

/** "STR or AGI 19". */
export function describeSkillNeeds(id: SkillId): string {
  const n = SKILL_DEFS[id].needs;
  return n ? `${n.any.map((a) => a.toUpperCase()).join(' or ')} ${n.min}` : '';
}

/** The actions a pilgrim knows, in the order they were learned: the order of their slots. */
export function getSkillActions(known: readonly SkillId[] | undefined): SkillId[] {
  return (known ?? []).filter((id) => SKILL_DEFS[id]?.active);
}

/** Open Hand: the fists of a pilgrim of this level. */
export function getOpenHandFists(level: number): { diceCount: number; diceSides: number; basePV: number; maxPV: number } {
  const step = Math.floor(Math.max(1, level) / 4);
  return { diceCount: 1 + Math.floor(step / 2), diceSides: 6 + 2 * (step % 2), basePV: 4 + step, maxPV: 10 + step * 2 };
}

/** Weight of Will: dice of d6 at this level. The Willpower modifier is added once per die. */
export function getWillDice(level: number): number {
  return 1 + Math.floor(Math.max(1, level) / 5);
}
