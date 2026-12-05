import { getCardDisplayName, type CardDef, type Tribe } from './gameData';

export type NonVolatileStatus = 'NONE' | 'BRN' | 'PAR' | 'PSN' | 'TOX' | 'SLP' | 'FRZ';
export type DamageClass = 'PHYSICAL' | 'SPECIAL' | 'STATUS';
export type MoveCategory = 'STRIKE' | 'MULTI' | 'DRAIN' | 'BUFF' | 'DEBUFF';

export type StageFx = {
  atk?: number;
  def?: number;
  spAtk?: number;
  spDef?: number;
  spd?: number;
};

export interface ArenaMove {
  id: string;
  name: string;
  moveType: Tribe;
  damageClass: DamageClass;
  category: MoveCategory;
  power: number;
  accuracy: number | null; // null = bypasses accuracy check (Aerial Ace, Aura Sphere)
  pp: number;
  priority: number;
  critStage: number;
  isContact?: boolean;
  recoilFraction?: number;
  drainFraction?: number;
  multiHit?: [number, number];
  selfDrops?: StageFx;
  statusEffect?: { status: NonVolatileStatus; chance: number };
  flinchChance?: number;
  statChanges?: { target: 'SELF' | 'FOE'; chance: number; deltas: StageFx };
  healFraction?: number;
  isProtect?: boolean;
  firstTurnOnly?: boolean;
  requiresFoeAttacking?: boolean;
  doublesOnStatus?: boolean;
  thawsUser?: boolean;
  description: string;
}

export type AbilityId =
  | 'INTIMIDATE'
  | 'TECHNICIAN'
  | 'GUTS'
  | 'SNIPER'
  | 'SERENE_GRACE'
  | 'ROCK_HEAD'
  | 'SPEED_BOOST'
  | 'PRESSURE'
  | 'SOLID_ROCK'
  | 'NATURAL_CURE'
  | 'SHED_SKIN'
  | 'ADAPTABILITY'
  | 'TINTED_LENS'
  | 'ROUGH_SKIN'
  | 'POISON_POINT'
  | 'MARVEL_SCALE'
  | 'CLEAR_BODY'
  | 'BATTLE_ARMOR'
  | 'SCRAPPY'
  | 'SUPER_LUCK'
  | 'SWARM'
  | 'BLAZE'
  | 'TORRENT'
  | 'OVERGROW';

export interface Gen4Ability {
  id: AbilityId;
  name: string;
  desc: string;
}

export type HeldItemId =
  | 'LEFTOVERS'
  | 'LIFE_ORB'
  | 'FOCUS_SASH'
  | 'CHOICE_BAND'
  | 'CHOICE_SPECS'
  | 'CHOICE_SCARF'
  | 'LUM_BERRY'
  | 'SITRUS_BERRY'
  | 'SCOPE_LENS'
  | 'EXPERT_BELT'
  | 'MUSCLE_BAND'
  | 'WISE_GLASSES'
  | 'FLAME_ORB';

export interface Gen4HeldItem {
  id: HeldItemId;
  name: string;
  short: string;
  desc: string;
}

export interface Gen4Nature {
  name: string;
  plus?: 'atk' | 'def' | 'spa' | 'spd' | 'spe';
  minus?: 'atk' | 'def' | 'spa' | 'spd' | 'spe';
}

export interface Gen4SpeciesBlueprint {
  pokemonRef: string;
  baseStats: { hp: number; atk: number; def: number; spa: number; spd: number; spe: number };
  nature: string;
  ability: AbilityId;
  heldItem: HeldItemId;
  moves: [string, string, string, string];
  overrideTribe?: Tribe;
}

export interface ArenaCombatant {
  uid: string;
  card: CardDef;
  name: string;
  pokemonRef: string;
  tribe: Tribe;
  isLegendary: boolean;
  level: 50;
  ivTier: number;
  nature: Gen4Nature;
  ability: Gen4Ability;
  heldItem: Gen4HeldItem;
  itemConsumed: boolean;
  maxHp: number;
  hp: number;
  atk: number;
  def: number;
  spAtk: number;
  spDef: number;
  spd: number;
  atkStage: number;
  defStage: number;
  spAtkStage: number;
  spDefStage: number;
  spdStage: number;
  status: NonVolatileStatus;
  statusTurns: number;
  toxicCounter: number;
  flinched: boolean;
  protected: boolean;
  protectStreak: number;
  choiceLockedMoveId: string | null;
  firstTurnOut: boolean;
  moves: ArenaMove[];
  movePp: Record<string, number>;
  koCount: number;
}

// ============================================================================
// GEN 4 REWORKED 8-TYPE EFFECTIVENESS MATRIX (2.0x / 0.5x / 0.0x, 1.5x STAB)
// ============================================================================
export const ALL_ARENA_TRIBES: Tribe[] = [
  'Canine',
  'Vermin',
  'Insect',
  'Avian',
  'Reptile',
  'Hooved',
  'ALL Classes',
  'No Class',
];

export const WHEEL_ORDER: Tribe[] = ['Canine', 'Vermin', 'Insect', 'Avian', 'Reptile', 'Hooved'];

const ELDRITCH_OCCULT_NAMES = new Set([
  'anubis',
  'ghast',
  'geist',
  'flaming skeleton',
  'skeleton',
  'reaper',
  'amalgam',
  'experiment',
]);

export const TRIBE_BADGE_STYLE: Record<Tribe, { pill: string; short: string }> = {
  Canine: {
    pill: 'bg-amber-950/85 border-amber-500/80 text-amber-200',
    short: 'CANINE',
  },
  Vermin: {
    pill: 'bg-purple-950/85 border-purple-500/80 text-purple-200',
    short: 'VERMIN',
  },
  Insect: {
    pill: 'bg-lime-950/85 border-lime-500/80 text-lime-200',
    short: 'INSECT',
  },
  Avian: {
    pill: 'bg-sky-950/85 border-sky-500/80 text-sky-200',
    short: 'AVIAN',
  },
  Reptile: {
    pill: 'bg-emerald-950/85 border-emerald-500/80 text-emerald-200',
    short: 'REPTILE',
  },
  Hooved: {
    pill: 'bg-orange-950/85 border-orange-500/80 text-orange-200',
    short: 'HOOVED',
  },
  'ALL Classes': {
    pill: 'bg-rose-950/85 border-rose-400/80 text-rose-200',
    short: 'ELDRITCH',
  },
  'No Class': {
    pill: 'bg-stone-900/90 border-stone-500/75 text-stone-200',
    short: 'NEUTRAL',
  },
};

export const GEN4_TYPE_CHART: Record<Tribe, Partial<Record<Tribe, number>>> = {
  Avian: {
    Insect: 2,
    Vermin: 2,
    Hooved: 0.5,
    Reptile: 0.5,
  },
  Insect: {
    Hooved: 2,
    'ALL Classes': 2,
    Avian: 0.5,
    Vermin: 0.5,
  },
  Vermin: {
    Insect: 2,
    Reptile: 2,
    Canine: 0.5,
    Avian: 0.5,
  },
  Canine: {
    Vermin: 2,
    Hooved: 2,
    Reptile: 0.5,
    Canine: 0.5,
  },
  Hooved: {
    Canine: 2,
    Reptile: 2,
    'No Class': 2,
    Insect: 0.5,
    'ALL Classes': 0.5,
  },
  Reptile: {
    Avian: 2,
    Canine: 2,
    Insect: 0.5,
    Hooved: 0.5,
  },
  'ALL Classes': {
    'ALL Classes': 2,
    Avian: 2,
    Vermin: 0.5,
    'No Class': 0,
  },
  'No Class': {
    Hooved: 0.5,
    'ALL Classes': 0,
  },
};

export function resolveArenaTribe(card: CardDef): Tribe {
  const key = (card?.name || '').trim().toLowerCase();
  const bp = GEN4_SPECIES_MAP[key];
  if (bp?.overrideTribe) return bp.overrideTribe;
  if (ELDRITCH_OCCULT_NAMES.has(key)) return 'ALL Classes';
  const raw = card?.class as Tribe | undefined;
  return raw && raw in TRIBE_BADGE_STYLE ? raw : 'No Class';
}

export function getTribeBadge(tribe: string | undefined): { pill: string; short: string } {
  if (tribe && tribe in TRIBE_BADGE_STYLE) {
    return TRIBE_BADGE_STYLE[tribe as Tribe];
  }
  return TRIBE_BADGE_STYLE['No Class'];
}

export function getGen4Effectiveness(
  moveType: Tribe,
  defenderTribe: Tribe,
  attackerAbilityId?: AbilityId
): { mult: number; label: string } {
  const row = GEN4_TYPE_CHART[moveType] || {};
  let mult = row[defenderTribe] ?? 1.0;
  if (mult === 0 && attackerAbilityId === 'SCRAPPY' && moveType === 'No Class' && defenderTribe === 'ALL Classes') {
    mult = 1.0;
  }
  if (mult === 2) return { mult: 2.0, label: '2x SUPER' };
  if (mult === 0.5) return { mult: 0.5, label: '½x RESIST' };
  if (mult === 0) return { mult: 0.0, label: '0x IMMUNE' };
  return { mult: 1.0, label: '1.0x' };
}

export function getWeaknessesOf(defenderTribe: Tribe): Tribe[] {
  return ALL_ARENA_TRIBES.filter((atk) => (GEN4_TYPE_CHART[atk]?.[defenderTribe] ?? 1) > 1.5);
}

export function getResistancesOf(defenderTribe: Tribe): Tribe[] {
  return ALL_ARENA_TRIBES.filter((atk) => {
    const m = GEN4_TYPE_CHART[atk]?.[defenderTribe] ?? 1;
    return m > 0 && m < 1;
  });
}

export function getImmunitiesOf(defenderTribe: Tribe): Tribe[] {
  return ALL_ARENA_TRIBES.filter((atk) => (GEN4_TYPE_CHART[atk]?.[defenderTribe] ?? 1) === 0);
}

// ============================================================================
// GEN 4 ABILITIES, HELD ITEMS & NATURES
// ============================================================================
export const GEN4_ABILITIES: Record<AbilityId, Gen4Ability> = {
  INTIMIDATE: { id: 'INTIMIDATE', name: 'Intimidate', desc: 'Lowers foe ATK (-1 stage) upon switching in.' },
  TECHNICIAN: { id: 'TECHNICIAN', name: 'Technician', desc: 'Moves with Base Power ≤60 deal 1.5x damage.' },
  GUTS: { id: 'GUTS', name: 'Guts', desc: '1.5x ATK and ignores Burn physical drop when statused.' },
  SNIPER: { id: 'SNIPER', name: 'Sniper', desc: 'Critical hits deal 3.0x damage instead of 2.0x.' },
  SERENE_GRACE: { id: 'SERENE_GRACE', name: 'Serene Grace', desc: 'Doubles secondary status, flinch & stat-drop chances.' },
  ROCK_HEAD: { id: 'ROCK_HEAD', name: 'Rock Head', desc: 'Completely prevents recoil damage from reckless attacks.' },
  SPEED_BOOST: { id: 'SPEED_BOOST', name: 'Speed Boost', desc: 'Raises SPD (+1 stage) at the end of every turn.' },
  PRESSURE: { id: 'PRESSURE', name: 'Pressure', desc: 'Foe moves consume 2 PP instead of 1 PP.' },
  SOLID_ROCK: { id: 'SOLID_ROCK', name: 'Solid Rock', desc: 'Reduces incoming 2x Super Effective damage by 25%.' },
  NATURAL_CURE: { id: 'NATURAL_CURE', name: 'Natural Cure', desc: 'Cures any major status condition upon switching out.' },
  SHED_SKIN: { id: 'SHED_SKIN', name: 'Shed Skin', desc: '30% chance each turn end to shed major status conditions.' },
  ADAPTABILITY: { id: 'ADAPTABILITY', name: 'Adaptability', desc: 'Same-Type (STAB) moves deal 2.0x instead of 1.5x.' },
  TINTED_LENS: { id: 'TINTED_LENS', name: 'Tinted Lens', desc: 'Doubles power of Not Very Effective (0.5x → 1.0x) hits.' },
  ROUGH_SKIN: { id: 'ROUGH_SKIN', name: 'Rough Skin', desc: 'Contact attackers take 1/8 max HP recoil damage.' },
  POISON_POINT: { id: 'POISON_POINT', name: 'Poison Point', desc: '30% chance to inflict PSN on foes making contact.' },
  MARVEL_SCALE: { id: 'MARVEL_SCALE', name: 'Marvel Scale', desc: 'Raises DEF by 1.5x whenever afflicted with a status.' },
  CLEAR_BODY: { id: 'CLEAR_BODY', name: 'Clear Body', desc: 'Prevents opponents from lowering any stat stage.' },
  BATTLE_ARMOR: { id: 'BATTLE_ARMOR', name: 'Battle Armor', desc: 'Hardened shell completely blocks critical hits.' },
  SCRAPPY: { id: 'SCRAPPY', name: 'Scrappy', desc: 'Neutral (No Class) attacks strike Eldritch foes at 1.0x.' },
  SUPER_LUCK: { id: 'SUPER_LUCK', name: 'Super Luck', desc: 'Raises critical-hit stage (+1) on all attacking moves.' },
  SWARM: { id: 'SWARM', name: 'Swarm', desc: '1.5x damage on Insect moves when below 1/3 HP.' },
  BLAZE: { id: 'BLAZE', name: 'Blaze', desc: '1.5x damage on Canine moves when below 1/3 HP.' },
  TORRENT: { id: 'TORRENT', name: 'Torrent', desc: '1.5x damage on Reptile moves when below 1/3 HP.' },
  OVERGROW: { id: 'OVERGROW', name: 'Overgrow', desc: '1.5x damage on Hooved moves when below 1/3 HP.' },
};

export const GEN4_ITEMS: Record<HeldItemId, Gen4HeldItem> = {
  LEFTOVERS: { id: 'LEFTOVERS', name: 'Leftovers', short: 'Lefties', desc: 'Restores 1/16 max HP at the end of every turn.' },
  LIFE_ORB: { id: 'LIFE_ORB', name: 'Life Orb', short: 'Life Orb', desc: '1.3x move power; costs 1/10 max HP recoil per damaging hit.' },
  FOCUS_SASH: { id: 'FOCUS_SASH', name: 'Focus Sash', short: 'Focus Sash', desc: 'From full HP, endures a fatal hit with 1 HP remaining (1-use).' },
  CHOICE_BAND: { id: 'CHOICE_BAND', name: 'Choice Band', short: 'C.Band', desc: '1.5x ATK, but locks the holder into one move until switching.' },
  CHOICE_SPECS: { id: 'CHOICE_SPECS', name: 'Choice Specs', short: 'C.Specs', desc: '1.5x Sp.ATK, but locks the holder into one move until switching.' },
  CHOICE_SCARF: { id: 'CHOICE_SCARF', name: 'Choice Scarf', short: 'C.Scarf', desc: '1.5x Speed, but locks the holder into one move until switching.' },
  LUM_BERRY: { id: 'LUM_BERRY', name: 'Lum Berry', short: 'Lum Berry', desc: 'Immediately cures any major status condition once.' },
  SITRUS_BERRY: { id: 'SITRUS_BERRY', name: 'Sitrus Berry', short: 'Sitrus', desc: 'Restores 25% max HP once when HP drops below half.' },
  SCOPE_LENS: { id: 'SCOPE_LENS', name: 'Scope Lens', short: 'Scope Lens', desc: 'Raises critical-hit stage (+1) on all strikes.' },
  EXPERT_BELT: { id: 'EXPERT_BELT', name: 'Expert Belt', short: 'Exp.Belt', desc: 'Boosts Super Effective (2x) moves by an extra 20%.' },
  MUSCLE_BAND: { id: 'MUSCLE_BAND', name: 'Muscle Band', short: 'Muscle B.', desc: 'Boosts all Physical moves by 1.1x with no drawback.' },
  WISE_GLASSES: { id: 'WISE_GLASSES', name: 'Wise Glasses', short: 'Wise G.', desc: 'Boosts all Special moves by 1.1x with no drawback.' },
  FLAME_ORB: { id: 'FLAME_ORB', name: 'Flame Orb', short: 'Flame Orb', desc: 'Ignites BRN on holder at turn end (fuels Guts / Facade).' },
};

export const GEN4_NATURES: Record<string, Gen4Nature> = {
  Adamant: { name: 'Adamant', plus: 'atk', minus: 'spa' },
  Jolly: { name: 'Jolly', plus: 'spe', minus: 'spa' },
  Modest: { name: 'Modest', plus: 'spa', minus: 'atk' },
  Timid: { name: 'Timid', plus: 'spe', minus: 'atk' },
  Impish: { name: 'Impish', plus: 'def', minus: 'spa' },
  Careful: { name: 'Careful', plus: 'spd', minus: 'spa' },
  Bold: { name: 'Bold', plus: 'def', minus: 'atk' },
  Calm: { name: 'Calm', plus: 'spd', minus: 'atk' },
  Brave: { name: 'Brave', plus: 'atk', minus: 'spe' },
  Quiet: { name: 'Quiet', plus: 'spa', minus: 'spe' },
  Hardy: { name: 'Hardy' },
};

// ============================================================================
// GEN 4 DPPt/HGSS MOVES CATALOG (AUTHENTIC MECHANICS, BP, ACC & PP)
// ============================================================================
function mv(
  id: string,
  name: string,
  moveType: Tribe,
  damageClass: DamageClass,
  power: number,
  accuracy: number | null,
  pp: number,
  description: string,
  extra: Partial<ArenaMove> = {}
): ArenaMove {
  const category: MoveCategory =
    damageClass === 'STATUS'
      ? extra.statChanges?.target === 'FOE' || extra.statusEffect
        ? 'DEBUFF'
        : 'BUFF'
      : extra.multiHit
        ? 'MULTI'
        : extra.drainFraction
          ? 'DRAIN'
          : 'STRIKE';
  return {
    id,
    name,
    moveType,
    damageClass,
    category,
    power,
    accuracy,
    pp,
    priority: extra.priority ?? 0,
    critStage: extra.critStage ?? 0,
    isContact: extra.isContact ?? (damageClass === 'PHYSICAL' && moveType !== 'Hooved'),
    description,
    ...extra,
  };
}

export const GEN4_MOVES: Record<string, ArenaMove> = {
  // CANINE (Fire / Dark / Aggressive Fangs)
  crunch: mv('crunch', 'Crunch', 'Canine', 'PHYSICAL', 80, 100, 15, '20% chance to lower target DEF (-1).', {
    statChanges: { target: 'FOE', chance: 20, deltas: { def: -1 } },
  }),
  bite: mv('bite', 'Bite', 'Canine', 'PHYSICAL', 60, 100, 25, 'Technician-ready bite. 30% chance to flinch.', {
    flinchChance: 30,
  }),
  night_slash: mv('night_slash', 'Night Slash', 'Canine', 'PHYSICAL', 70, 100, 15, 'High critical-hit ratio (+1 stage).', {
    critStage: 1,
  }),
  sucker_punch: mv('sucker_punch', 'Sucker Punch', 'Canine', 'PHYSICAL', 80, 100, 5, 'Priority +1. Strikes first if foe picked an attack.', {
    priority: 1,
    requiresFoeAttacking: true,
  }),
  fire_fang: mv('fire_fang', 'Fire Fang', 'Canine', 'PHYSICAL', 65, 95, 15, '10% BRN, 10% flinch.', {
    statusEffect: { status: 'BRN', chance: 10 },
    flinchChance: 10,
    thawsUser: true,
  }),
  flare_blitz: mv('flare_blitz', 'Flare Blitz', 'Canine', 'PHYSICAL', 120, 100, 15, '1/3 recoil. 10% BRN. Thaws user.', {
    recoilFraction: 1 / 3,
    statusEffect: { status: 'BRN', chance: 10 },
    thawsUser: true,
  }),
  flamethrower: mv('flamethrower', 'Flamethrower', 'Canine', 'SPECIAL', 95, 100, 15, 'Gen 4 95 BP flame stream. 10% BRN.', {
    statusEffect: { status: 'BRN', chance: 10 },
    isContact: false,
    thawsUser: true,
  }),
  dark_pulse: mv('dark_pulse', 'Dark Pulse', 'Canine', 'SPECIAL', 80, 100, 15, '20% chance to flinch the target.', {
    flinchChance: 20,
    isContact: false,
  }),
  heat_wave: mv('heat_wave', 'Heat Wave', 'Avian', 'SPECIAL', 100, 90, 10, '10% chance to inflict BRN.', {
    statusEffect: { status: 'BRN', chance: 10 },
    isContact: false,
    thawsUser: true,
  }),
  will_o_wisp: mv('will_o_wisp', 'Will-O-Wisp', 'ALL Classes', 'STATUS', 0, 75, 15, 'Inflicts BRN (halves foe Physical ATK & 1/8 HP/turn).', {
    statusEffect: { status: 'BRN', chance: 100 },
  }),

  // AVIAN (Flying / Air / Precision Wind)
  brave_bird: mv('brave_bird', 'Brave Bird', 'Avian', 'PHYSICAL', 120, 100, 15, 'Devastating plunge; user takes 1/3 recoil.', {
    recoilFraction: 1 / 3,
  }),
  aerial_ace: mv('aerial_ace', 'Aerial Ace', 'Avian', 'PHYSICAL', 60, null, 20, 'Never misses; boosted by Technician.', {}),
  drill_peck: mv('drill_peck', 'Drill Peck', 'Avian', 'PHYSICAL', 80, 100, 20, 'Clean, reliable 80 BP Avian strike.', {}),
  air_slash: mv('air_slash', 'Air Slash', 'Avian', 'SPECIAL', 75, 95, 20, '30% chance to flinch target.', {
    flinchChance: 30,
    isContact: false,
  }),
  steel_wing: mv('steel_wing', 'Steel Wing', 'Hooved', 'PHYSICAL', 70, 90, 25, '10% chance to raise user DEF (+1).', {
    statChanges: { target: 'SELF', chance: 10, deltas: { def: 1 } },
  }),
  roost: mv('roost', 'Roost', 'Avian', 'STATUS', 0, null, 10, 'Restores 50% of max HP.', {
    healFraction: 0.5,
  }),
  feather_dance: mv('feather_dance', 'FeatherDance', 'Avian', 'STATUS', 0, 100, 15, 'Harshly lowers foe ATK (-2 stages).', {
    statChanges: { target: 'FOE', chance: 100, deltas: { atk: -2 } },
  }),
  agility: mv('agility', 'Agility', 'Avian', 'STATUS', 0, null, 30, 'Sharply raises user SPD (+2 stages).', {
    statChanges: { target: 'SELF', chance: 100, deltas: { spd: 2 } },
  }),
  nasty_plot: mv('nasty_plot', 'Nasty Plot', 'Canine', 'STATUS', 0, null, 20, 'Sharply raises user Sp.ATK (+2 stages).', {
    statChanges: { target: 'SELF', chance: 100, deltas: { spAtk: 2 } },
  }),
  aura_sphere: mv('aura_sphere', 'Aura Sphere', 'ALL Classes', 'SPECIAL', 90, null, 20, 'Never-missing Gen 4 90 BP spirit blast.', {
    isContact: false,
  }),

  // INSECT (Bug / Swarm / Order / Bullet)
  x_scissor: mv('x_scissor', 'X-Scissor', 'Insect', 'PHYSICAL', 80, 100, 15, 'Clean twin-scythe Insect slash.', {}),
  megahorn: mv('megahorn', 'Megahorn', 'Insect', 'PHYSICAL', 120, 85, 10, 'Massive 120 BP horned charge.', {}),
  bug_buzz: mv('bug_buzz', 'Bug Buzz', 'Insect', 'SPECIAL', 90, 100, 10, '10% chance to lower target Sp.DEF (-1).', {
    statChanges: { target: 'FOE', chance: 10, deltas: { spDef: -1 } },
    isContact: false,
  }),
  attack_order: mv('attack_order', 'Attack Order', 'Insect', 'PHYSICAL', 90, 100, 15, 'Swarm strike with high critical-hit ratio (+1).', {
    critStage: 1,
    isContact: false,
  }),
  defend_order: mv('defend_order', 'Defend Order', 'Insect', 'STATUS', 0, null, 10, 'Raises user DEF (+1) and Sp.DEF (+1).', {
    statChanges: { target: 'SELF', chance: 100, deltas: { def: 1, spDef: 1 } },
  }),
  heal_order: mv('heal_order', 'Heal Order', 'Insect', 'STATUS', 0, null, 10, 'Brood restores 50% max HP.', {
    healFraction: 0.5,
  }),
  pin_missile: mv('pin_missile', 'Pin Missile', 'Insect', 'PHYSICAL', 14, 85, 20, 'Gen 4 multi-hit: strikes 2–5 times per turn.', {
    multiHit: [2, 5],
    isContact: false,
  }),
  giga_drain: mv('giga_drain', 'Giga Drain', 'Hooved', 'SPECIAL', 60, 100, 10, 'Gen 4 60 BP drain. Restores 50% of damage dealt.', {
    drainFraction: 0.5,
    isContact: false,
  }),
  spore: mv('spore', 'Spore', 'Insect', 'STATUS', 0, 100, 15, '100% accurate fungal sleep inducement (1–3 turns).', {
    statusEffect: { status: 'SLP', chance: 100 },
  }),
  bullet_punch: mv('bullet_punch', 'Bullet Punch', 'Insect', 'PHYSICAL', 40, 100, 30, 'Priority +1. Scizor signature Technician punch.', {
    priority: 1,
  }),
  swords_dance: mv('swords_dance', 'Swords Dance', 'No Class', 'STATUS', 0, null, 30, 'Sharply raises user ATK (+2 stages).', {
    statChanges: { target: 'SELF', chance: 100, deltas: { atk: 2 } },
  }),

  // VERMIN (Fighting / Poison / Quick Tooth & Claw)
  close_combat: mv('close_combat', 'Close Combat', 'Vermin', 'PHYSICAL', 120, 100, 5, 'Massive 120 BP strike; lowers user DEF & Sp.DEF (-1).', {
    selfDrops: { def: -1, spDef: -1 },
  }),
  brick_break: mv('brick_break', 'Brick Break', 'Vermin', 'PHYSICAL', 75, 100, 15, 'Crisp 75 BP martial cleave.', {}),
  drain_punch: mv('drain_punch', 'Drain Punch', 'Vermin', 'PHYSICAL', 60, 100, 5, 'Gen 4 60 BP (Technician!). Heals 50% of damage dealt.', {
    drainFraction: 0.5,
  }),
  cross_poison: mv('cross_poison', 'Cross Poison', 'Vermin', 'PHYSICAL', 70, 100, 20, 'High crit (+1). 10% PSN.', {
    critStage: 1,
    statusEffect: { status: 'PSN', chance: 10 },
  }),
  poison_jab: mv('poison_jab', 'Poison Jab', 'Vermin', 'PHYSICAL', 80, 100, 20, '30% chance to inflict PSN.', {
    statusEffect: { status: 'PSN', chance: 30 },
  }),
  sludge_bomb: mv('sludge_bomb', 'Sludge Bomb', 'Vermin', 'SPECIAL', 90, 100, 10, '30% chance to inflict PSN.', {
    statusEffect: { status: 'PSN', chance: 30 },
    isContact: false,
  }),
  toxic: mv('toxic', 'Toxic', 'Vermin', 'STATUS', 0, 85, 10, 'Badly poisons foe (TOX): escalating N/16 HP per turn.', {
    statusEffect: { status: 'TOX', chance: 100 },
  }),
  hyper_fang: mv('hyper_fang', 'Hyper Fang', 'Vermin', 'PHYSICAL', 80, 90, 15, '10% chance to flinch.', {
    flinchChance: 10,
  }),
  thunder_fang: mv('thunder_fang', 'Thunder Fang', 'Vermin', 'PHYSICAL', 65, 95, 15, '10% PAR, 10% flinch.', {
    statusEffect: { status: 'PAR', chance: 10 },
    flinchChance: 10,
  }),
  thunder_punch: mv('thunder_punch', 'ThunderPunch', 'Vermin', 'PHYSICAL', 75, 100, 15, '10% chance to paralyze (PAR).', {
    statusEffect: { status: 'PAR', chance: 10 },
  }),
  thunderbolt: mv('thunderbolt', 'Thunderbolt', 'Vermin', 'SPECIAL', 95, 100, 15, 'Gen 4 95 BP surge. 10% PAR.', {
    statusEffect: { status: 'PAR', chance: 10 },
    isContact: false,
  }),
  thunder_wave: mv('thunder_wave', 'Thunder Wave', 'Vermin', 'STATUS', 0, 100, 20, '100% accurate PAR (0.25x SPD & 25% full para).', {
    statusEffect: { status: 'PAR', chance: 100 },
  }),
  superpower: mv('superpower', 'Superpower', 'Hooved', 'PHYSICAL', 120, 100, 5, '120 BP burst; lowers user ATK & DEF (-1).', {
    selfDrops: { atk: -1, def: -1 },
  }),

  // HOOVED (Earthquake / Rock / Wood / Horn / Iron)
  earthquake: mv('earthquake', 'Earthquake', 'Hooved', 'PHYSICAL', 100, 100, 10, 'Gold-standard 100 BP, 100% accurate ground tremor.', {
    isContact: false,
  }),
  stone_edge: mv('stone_edge', 'Stone Edge', 'Hooved', 'PHYSICAL', 100, 80, 5, '100 BP heavy stone spear with high crit ratio (+1).', {
    critStage: 1,
    isContact: false,
  }),
  rock_slide: mv('rock_slide', 'Rock Slide', 'Hooved', 'PHYSICAL', 75, 90, 10, '30% chance to flinch.', {
    flinchChance: 30,
    isContact: false,
  }),
  head_smash: mv('head_smash', 'Head Smash', 'Hooved', 'PHYSICAL', 150, 80, 5, '150 BP shattering blow; 1/2 recoil (0 w/ Rock Head).', {
    recoilFraction: 0.5,
    isContact: true,
  }),
  wood_hammer: mv('wood_hammer', 'Wood Hammer', 'Hooved', 'PHYSICAL', 120, 100, 15, '120 BP crushing slam; 1/3 recoil (0 w/ Rock Head).', {
    recoilFraction: 1 / 3,
    isContact: true,
  }),
  seed_bomb: mv('seed_bomb', 'Seed Bomb', 'Hooved', 'PHYSICAL', 80, 100, 15, 'Reliable 80 BP Hooved barrage.', {
    isContact: false,
  }),
  iron_head: mv('iron_head', 'Iron Head', 'Hooved', 'PHYSICAL', 80, 100, 15, '30% flinch rate (60% with Serene Grace!).', {
    flinchChance: 30,
    isContact: true,
  }),
  meteor_mash: mv('meteor_mash', 'Meteor Mash', 'Hooved', 'PHYSICAL', 100, 85, 10, '100 BP iron meteor; 20% ATK (+1) boost.', {
    statChanges: { target: 'SELF', chance: 20, deltas: { atk: 1 } },
    isContact: true,
  }),
  zen_headbutt: mv('zen_headbutt', 'Zen Headbutt', 'Hooved', 'PHYSICAL', 80, 90, 15, '20% chance to flinch.', {
    flinchChance: 20,
    isContact: true,
  }),
  curse: mv('curse', 'Curse', 'Hooved', 'STATUS', 0, null, 10, 'Raises ATK (+1) and DEF (+1), lowers SPD (-1).', {
    statChanges: { target: 'SELF', chance: 100, deltas: { atk: 1, def: 1, spd: -1 } },
  }),
  iron_defense: mv('iron_defense', 'Iron Defense', 'Hooved', 'STATUS', 0, null, 15, 'Sharply raises user DEF (+2 stages).', {
    statChanges: { target: 'SELF', chance: 100, deltas: { def: 2 } },
  }),
  bulk_up: mv('bulk_up', 'Bulk Up', 'Vermin', 'STATUS', 0, null, 20, 'Raises user ATK (+1) and DEF (+1).', {
    statChanges: { target: 'SELF', chance: 100, deltas: { atk: 1, def: 1 } },
  }),
  synthesis: mv('synthesis', 'Synthesis', 'Hooved', 'STATUS', 0, null, 5, 'Restores 50% of max HP.', {
    healFraction: 0.5,
  }),

  // REPTILE (Dragon / Water / Ice)
  dragon_claw: mv('dragon_claw', 'Dragon Claw', 'Reptile', 'PHYSICAL', 80, 100, 15, 'Clean 80 BP clawed slash.', {}),
  outrage: mv('outrage', 'Outrage', 'Reptile', 'PHYSICAL', 120, 100, 10, 'Gen 4 buffed 120 BP rampaging Reptile fury.', {}),
  draco_meteor: mv('draco_meteor', 'Draco Meteor', 'Reptile', 'SPECIAL', 140, 90, 5, 'Gen 4 140 BP nuke; sharply lowers user Sp.ATK (-2).', {
    selfDrops: { spAtk: -2 },
    isContact: false,
  }),
  dragon_dance: mv('dragon_dance', 'Dragon Dance', 'Reptile', 'STATUS', 0, null, 20, 'Raises user ATK (+1) and SPD (+1).', {
    statChanges: { target: 'SELF', chance: 100, deltas: { atk: 1, spd: 1 } },
  }),
  waterfall: mv('waterfall', 'Waterfall', 'Reptile', 'PHYSICAL', 80, 100, 15, 'Gen 4 Physical. 20% chance to flinch.', {
    flinchChance: 20,
  }),
  aqua_jet: mv('aqua_jet', 'Aqua Jet', 'Reptile', 'PHYSICAL', 40, 100, 20, 'Priority +1 torrential lunge.', {
    priority: 1,
  }),
  surf: mv('surf', 'Surf', 'Reptile', 'SPECIAL', 95, 100, 15, 'Reliable Gen 4 95 BP tidal wave.', {
    isContact: false,
  }),
  hydro_pump: mv('hydro_pump', 'Hydro Pump', 'Reptile', 'SPECIAL', 120, 80, 5, '120 BP high-pressure blast.', {
    isContact: false,
  }),
  ice_beam: mv('ice_beam', 'Ice Beam', 'Reptile', 'SPECIAL', 95, 100, 10, 'Gen 4 95 BP beam. 10% chance to freeze (FRZ).', {
    statusEffect: { status: 'FRZ', chance: 10 },
    isContact: false,
  }),
  ice_punch: mv('ice_punch', 'Ice Punch', 'Reptile', 'PHYSICAL', 75, 100, 15, '10% chance to freeze (FRZ).', {
    statusEffect: { status: 'FRZ', chance: 10 },
  }),
  ice_fang: mv('ice_fang', 'Ice Fang', 'Reptile', 'PHYSICAL', 65, 95, 15, '10% FRZ, 10% flinch.', {
    statusEffect: { status: 'FRZ', chance: 10 },
    flinchChance: 10,
  }),
  ice_shard: mv('ice_shard', 'Ice Shard', 'Reptile', 'PHYSICAL', 40, 100, 30, 'Priority +1 ice spike.', {
    priority: 1,
    isContact: false,
  }),
  blizzard: mv('blizzard', 'Blizzard', 'Reptile', 'SPECIAL', 120, 70, 5, '120 BP blizzard; 10% FRZ.', {
    statusEffect: { status: 'FRZ', chance: 10 },
    isContact: false,
  }),
  glare: mv('glare', 'Glare', 'Reptile', 'STATUS', 0, 75, 30, 'Gen 4 paralyzes any tribe (including Hooved).', {
    statusEffect: { status: 'PAR', chance: 100 },
  }),

  // ELDRITCH (ALL Classes: Ghost / Psychic / Occult)
  shadow_ball: mv('shadow_ball', 'Shadow Ball', 'ALL Classes', 'SPECIAL', 80, 100, 15, '20% chance to lower target Sp.DEF (-1).', {
    statChanges: { target: 'FOE', chance: 20, deltas: { spDef: -1 } },
    isContact: false,
  }),
  shadow_claw: mv('shadow_claw', 'Shadow Claw', 'ALL Classes', 'PHYSICAL', 70, 100, 15, 'High critical-hit ratio (+1 stage).', {
    critStage: 1,
  }),
  shadow_sneak: mv('shadow_sneak', 'Shadow Sneak', 'ALL Classes', 'PHYSICAL', 40, 100, 30, 'Priority +1 spectral ambush.', {
    priority: 1,
  }),
  psychic: mv('psychic', 'Psychic', 'ALL Classes', 'SPECIAL', 90, 100, 10, '10% chance to lower target Sp.DEF (-1).', {
    statChanges: { target: 'FOE', chance: 10, deltas: { spDef: -1 } },
    isContact: false,
  }),
  psycho_cut: mv('psycho_cut', 'Psycho Cut', 'ALL Classes', 'PHYSICAL', 70, 100, 20, 'High critical-hit ratio (+1).', {
    critStage: 1,
    isContact: false,
  }),
  focus_blast: mv('focus_blast', 'Focus Blast', 'Vermin', 'SPECIAL', 120, 70, 5, '120 BP special blast; 10% Sp.DEF (-1) drop.', {
    statChanges: { target: 'FOE', chance: 10, deltas: { spDef: -1 } },
    isContact: false,
  }),
  energy_ball: mv('energy_ball', 'Energy Ball', 'Hooved', 'SPECIAL', 80, 100, 10, '10% chance to lower target Sp.DEF (-1).', {
    statChanges: { target: 'FOE', chance: 10, deltas: { spDef: -1 } },
    isContact: false,
  }),
  hypnosis: mv('hypnosis', 'Hypnosis', 'ALL Classes', 'STATUS', 0, 60, 20, 'Gen 4 Platinum/HGSS 60% accurate sleep (1–3 turns).', {
    statusEffect: { status: 'SLP', chance: 100 },
  }),
  calm_mind: mv('calm_mind', 'Calm Mind', 'ALL Classes', 'STATUS', 0, null, 20, 'Raises user Sp.ATK (+1) and Sp.DEF (+1).', {
    statChanges: { target: 'SELF', chance: 100, deltas: { spAtk: 1, spDef: 1 } },
  }),
  recover: mv('recover', 'Recover', 'ALL Classes', 'STATUS', 0, null, 10, 'Restores 50% of max HP.', {
    healFraction: 0.5,
  }),

  // NEUTRAL (No Class: Normal / Priority / Utility)
  extremespeed: mv('extremespeed', 'ExtremeSpeed', 'No Class', 'PHYSICAL', 80, 100, 5, 'Priority +1 80 BP blinding rush (Gen 4 Priority +1).', {
    priority: 1,
  }),
  return_atk: mv('return_atk', 'Return', 'No Class', 'PHYSICAL', 102, 100, 20, 'Full-friendship 102 BP 100% accurate strike.', {}),
  double_edge: mv('double_edge', 'Double-Edge', 'No Class', 'PHYSICAL', 120, 100, 15, '120 BP charge; 1/3 recoil (0 w/ Rock Head).', {
    recoilFraction: 1 / 3,
  }),
  body_slam: mv('body_slam', 'Body Slam', 'No Class', 'PHYSICAL', 85, 100, 15, '30% chance to paralyze (PAR).', {
    statusEffect: { status: 'PAR', chance: 30 },
  }),
  facade: mv('facade', 'Facade', 'No Class', 'PHYSICAL', 70, 100, 20, '140 BP when user has BRN/PAR/PSN/TOX (ignores BRN drop).', {
    doublesOnStatus: true,
  }),
  quick_attack: mv('quick_attack', 'Quick Attack', 'No Class', 'PHYSICAL', 40, 100, 30, 'Priority +1 strike; Technician boosted.', {
    priority: 1,
  }),
  double_hit: mv('double_hit', 'Double Hit', 'No Class', 'PHYSICAL', 35, 90, 10, 'Strikes twice cleanly (70 BP total, 105 w/ Technician!).', {
    multiHit: [2, 2],
  }),
  fake_out: mv('fake_out', 'Fake Out', 'No Class', 'PHYSICAL', 40, 100, 10, 'Priority +3, 100% flinch. Only works on first turn out!', {
    priority: 3,
    flinchChance: 100,
    firstTurnOnly: true,
  }),
  fire_punch: mv('fire_punch', 'Fire Punch', 'Canine', 'PHYSICAL', 75, 100, 15, '10% BRN.', {
    statusEffect: { status: 'BRN', chance: 10 },
    thawsUser: true,
  }),
  hammer_arm: mv('hammer_arm', 'Hammer Arm', 'No Class', 'PHYSICAL', 100, 90, 10, '100 BP heavy blow; lowers user SPD (-1).', {
    selfDrops: { spd: -1 },
  }),
  slack_off: mv('slack_off', 'Slack Off', 'No Class', 'STATUS', 0, null, 10, 'Restores 50% of max HP.', {
    healFraction: 0.5,
  }),
  softboiled: mv('softboiled', 'Softboiled', 'No Class', 'STATUS', 0, null, 10, 'Restores 50% of max HP.', {
    healFraction: 0.5,
  }),
  protect: mv('protect', 'Protect', 'No Class', 'STATUS', 0, null, 10, 'Priority +3. Blocks attacks this turn (decays consecutively).', {
    priority: 3,
    isProtect: true,
  }),
};

// ============================================================================
// GEN 4 POKEMON ARCHETYPE MAP (BASE STATS, NATURE, ABILITY, HELD ITEM, 4 MOVES)
// ============================================================================
function sp(
  pokemonRef: string,
  hp: number,
  atk: number,
  def: number,
  spa: number,
  spd: number,
  spe: number,
  nature: string,
  ability: AbilityId,
  heldItem: HeldItemId,
  moves: [string, string, string, string],
  overrideTribe?: Tribe
): Gen4SpeciesBlueprint {
  return {
    pokemonRef,
    baseStats: { hp, atk, def, spa, spd, spe },
    nature,
    ability,
    heldItem,
    moves,
    overrideTribe,
  };
}

export const GEN4_SPECIES_MAP: Record<string, Gen4SpeciesBlueprint> = {
  // ---- CANINES ----
  'wolf': sp('Mightyena', 75, 95, 70, 60, 60, 80, 'Adamant', 'INTIMIDATE', 'LIFE_ORB', ['crunch', 'sucker_punch', 'fire_fang', 'howl' in GEN4_MOVES ? 'howl' : 'bulk_up']),
  'wolf cub': sp('Poochyena', 60, 85, 65, 55, 60, 82, 'Jolly', 'INTIMIDATE', 'FOCUS_SASH', ['crunch', 'sucker_punch', 'ice_fang', 'protect']),
  'dire wolf': sp('Arcanine', 90, 110, 80, 100, 80, 95, 'Adamant', 'INTIMIDATE', 'LIFE_ORB', ['flare_blitz', 'extremespeed', 'crunch', 'thunder_fang']),
  'dire wolf pup': sp('Growlithe', 70, 92, 65, 82, 65, 85, 'Jolly', 'INTIMIDATE', 'SITRUS_BERRY', ['flare_blitz', 'crunch', 'bite', 'will_o_wisp']),
  'alpha': sp('Lucario', 75, 110, 70, 115, 70, 95, 'Jolly', 'SUPER_LUCK', 'LIFE_ORB', ['close_combat', 'crunch', 'extremespeed', 'swords_dance']),
  'coyote': sp('Houndoom', 75, 90, 55, 110, 80, 95, 'Timid', 'BLAZE', 'LIFE_ORB', ['flamethrower', 'dark_pulse', 'nasty_plot', 'will_o_wisp']),
  'bloodhound': sp('Entei', 115, 115, 85, 90, 75, 100, 'Adamant', 'PRESSURE', 'CHOICE_BAND', ['flare_blitz', 'extremespeed', 'stone_edge', 'crunch']),
  'red stray': sp('Houndour', 65, 82, 55, 95, 65, 88, 'Timid', 'SCRAPPY', 'FOCUS_SASH', ['flamethrower', 'dark_pulse', 'sucker_punch', 'nasty_plot']),
  'red hound': sp('Houndoom', 78, 95, 60, 112, 80, 96, 'Timid', 'BLAZE', 'EXPERT_BELT', ['flamethrower', 'dark_pulse', 'sucker_punch', 'nasty_plot']),
  'red behemoth': sp('Entei', 115, 118, 90, 95, 80, 95, 'Adamant', 'PRESSURE', 'LIFE_ORB', ['flare_blitz', 'stone_edge', 'iron_head', 'extremespeed']),
  'red colossus': sp('Tyranitar', 105, 134, 110, 95, 100, 61, 'Adamant', 'ROCK_HEAD', 'LEFT' in GEN4_ITEMS ? 'LEFTOVERS' : 'LEFTOVERS', ['crunch', 'stone_edge', 'earthquake', 'dragon_dance']),
  'hyena': sp('Mightyena', 75, 102, 70, 60, 65, 86, 'Jolly', 'GUTS', 'FLAME_ORB', ['crunch', 'facade', 'sucker_punch', 'thunder_fang']),
  'jackal': sp('Lucario', 72, 105, 70, 118, 70, 92, 'Timid', 'ADAPTABILITY', 'CHOICE_SPECS', ['dark_pulse', 'aura_sphere', 'flamethrower', 'vacuum_wave' in GEN4_MOVES ? 'vacuum_wave' : 'shadow_ball']),
  'the daus': sp('Absol', 70, 130, 65, 75, 65, 85, 'Adamant', 'SUPER_LUCK', 'SCOPE_LENS', ['night_slash', 'psycho_cut', 'sucker_punch', 'swords_dance']),
  'skeleton canine': sp('Houndoom', 76, 105, 72, 95, 75, 92, 'Jolly', 'INTIMIDATE', 'MUSCLE_BAND', ['crunch', 'flare_blitz', 'thunder_fang', 'sucker_punch']),

  // ---- AVIANS ----
  'sparrow': sp('Staraptor', 85, 120, 70, 50, 60, 100, 'Jolly', 'INTIMIDATE', 'CHOICE_BAND', ['brave_bird', 'close_combat', 'quick_attack', 'aerial_ace']),
  'eagle': sp('Staraptor', 90, 122, 75, 55, 65, 98, 'Adamant', 'INTIMIDATE', 'LIFE_ORB', ['brave_bird', 'close_combat', 'return_atk', 'roost']),
  'raven': sp('Honchkrow', 100, 125, 55, 105, 55, 76, 'Adamant', 'SUPER_LUCK', 'SCOPE_LENS', ['brave_bird', 'night_slash', 'sucker_punch', 'roost']),
  'magpie': sp('Honchkrow', 88, 105, 62, 105, 65, 92, 'Modest', 'SUPER_LUCK', 'LIFE_ORB', ['air_slash', 'dark_pulse', 'heat_wave', 'roost']),
  'lammergeier': sp('Skarmory', 80, 85, 140, 45, 75, 70, 'Impish', 'CLEAR_BODY', 'LEFTOVERS', ['drill_peck', 'steel_wing', 'iron_defense', 'roost']),
  'turkey vulture': sp('Fearow', 75, 98, 68, 61, 65, 100, 'Jolly', 'SNIPER', 'SCOPE_LENS', ['drill_peck', 'double_edge', 'night_slash', 'roost']),
  'goose': sp('Togekiss', 90, 55, 95, 120, 115, 85, 'Modest', 'SERENE_GRACE', 'LEFTOVERS', ['air_slash', 'aura_sphere', 'thunder_wave', 'roost']),
  'swan': sp('Altaria', 85, 70, 95, 95, 108, 82, 'Calm', 'NATURAL_CURE', 'LEFTOVERS', ['air_slash', 'ice_beam', 'calm_mind', 'roost']),
  'experiment': sp('Porygon-Z', 85, 80, 70, 135, 75, 95, 'Timid', 'ADAPTABILITY', 'LIFE_ORB', ['shadow_ball', 'ice_beam', 'thunderbolt', 'nasty_plot'], 'ALL Classes'),
  'reaper': sp('Dusknoir', 75, 105, 130, 75, 130, 55, 'Adamant', 'PRESSURE', 'LEFTOVERS', ['shadow_sneak', 'earthquake', 'ice_punch', 'will_o_wisp'], 'ALL Classes'),

  // ---- INSECTS ----
  'mantis': sp('Scyther', 70, 110, 80, 55, 80, 105, 'Jolly', 'TECHNICIAN', 'LIFE_ORB', ['x_scissor', 'aerial_ace', 'quick_attack', 'swords_dance']),
  'mantiseater': sp('Scizor', 80, 130, 100, 55, 80, 75, 'Adamant', 'TECHNICIAN', 'CHOICE_BAND', ['bullet_punch', 'x_scissor', 'superpower', 'quick_attack']),
  'worker ant': sp('Heracross', 80, 125, 75, 45, 95, 85, 'Jolly', 'GUTS', 'FLAME_ORB', ['megahorn', 'close_combat', 'facade', 'stone_edge']),
  'ant queen': sp('Vespiquen', 85, 90, 105, 85, 105, 50, 'Impish', 'PRESSURE', 'LEFTOVERS', ['attack_order', 'defend_order', 'heal_order', 'toxic']),
  'brood': sp('Vespiquen', 85, 85, 105, 92, 105, 55, 'Bold', 'PRESSURE', 'SITRUS_BERRY', ['attack_order', 'bug_buzz', 'heal_order', 'defend_order']),
  'flying ant': sp('Yanmega', 86, 76, 86, 116, 60, 98, 'Modest', 'TINTED_LENS', 'CHOICE_SPECS', ['bug_buzz', 'air_slash', 'shadow_ball', 'giga_drain']),
  'house fly': sp('Yanmega', 82, 76, 80, 112, 60, 104, 'Timid', 'SPEED_BOOST', 'LIFE_ORB', ['bug_buzz', 'air_slash', 'sludge_bomb', 'protect']),
  'cockroach': sp('Forretress', 85, 90, 140, 60, 75, 40, 'Impish', 'BATTLE_ARMOR', 'LEFTOVERS', ['bug_bite' in GEN4_MOVES ? 'bug_bite' : 'x_scissor', 'earthquake', 'iron_defense', 'toxic']),
  'arachnid': sp('Ariados', 80, 95, 78, 65, 70, 72, 'Adamant', 'SWARM', 'FOCUS_SASH', ['megahorn', 'poison_jab', 'sucker_punch', 'swords_dance']),
  'scorpion': sp('Drapion', 80, 100, 110, 60, 78, 95, 'Jolly', 'SNIPER', 'SCOPE_LENS', ['cross_poison', 'night_slash', 'earthquake', 'swords_dance']),
  'silkworm': sp('Dustox', 72, 55, 85, 85, 100, 70, 'Calm', 'SHED_SKIN', 'LEFTOVERS', ['bug_buzz', 'sludge_bomb', 'roost', 'toxic']),
  'silken moth': sp('Butterfree', 75, 50, 65, 105, 92, 90, 'Timid', 'TINTED_LENS', 'FOCUS_SASH', ['bug_buzz', 'air_slash', 'spore', 'energy_ball']),
  'cicada': sp('Ninjask', 68, 98, 50, 50, 55, 145, 'Adamant', 'SPEED_BOOST', 'FOCUS_SASH', ['x_scissor', 'aerial_ace', 'night_slash', 'swords_dance']),
  'mealworm': sp('Shuckle', 65, 75, 145, 45, 145, 30, 'Impish', 'STURDY' in GEN4_ABILITIES ? 'BATTLE_ARMOR' : 'BATTLE_ARMOR', 'LEFTOVERS', ['pin_missile', 'stone_edge', 'toxic', 'protect']),
  'exoskeleton': sp('Armaldo', 82, 125, 100, 70, 80, 60, 'Adamant', 'BATTLE_ARMOR', 'MUSCLE_BAND', ['x_scissor', 'stone_edge', 'earthquake', 'brick_break']),
  'bee': sp('Beedrill', 70, 98, 55, 45, 80, 92, 'Jolly', 'SNIPER', 'EXPERT_BELT', ['pin_missile', 'cross_poison', 'brick_break', 'swords_dance']),

  // ---- VERMIN ----
  'stoat': sp('Floatzel', 85, 105, 65, 85, 60, 115, 'Jolly', 'TECHNICIAN', 'LIFE_ORB', ['brick_break', 'waterfall', 'ice_punch', 'quick_attack']),
  'bat': sp('Crobat', 85, 95, 80, 75, 80, 130, 'Jolly', 'TINTED_LENS', 'LIFE_ORB', ['brave_bird', 'cross_poison', 'bite', 'roost']),
  'field mice': sp('Raticate', 68, 90, 65, 50, 70, 97, 'Jolly', 'GUTS', 'FLAME_ORB', ['facade', 'crunch', 'sucker_punch', 'swords_dance']),
  'rat king': sp('Raticate', 82, 105, 75, 55, 75, 98, 'Adamant', 'GUTS', 'FLAME_ORB', ['facade', 'crunch', 'double_hit', 'superpower']),
  'warren': sp('Lopunny', 75, 92, 84, 54, 96, 105, 'Jolly', 'SCRAPPY', 'LIFE_ORB', ['return_atk', 'drain_punch', 'ice_punch', 'fake_out']),
  'opossum': sp('Linoone', 78, 88, 68, 50, 68, 100, 'Adamant', 'GUTS', 'LUM_BERRY', ['extremespeed', 'shadow_claw', 'seed_bomb', 'swords_dance']),
  'wolverine': sp('Weavile', 75, 120, 65, 45, 85, 125, 'Jolly', 'PRESSURE', 'LIFE_ORB', ['night_slash', 'ice_punch', 'ice_shard', 'brick_break']),
  'mole': sp('Dugtrio', 60, 98, 55, 50, 70, 120, 'Jolly', 'CLEAR_BODY', 'FOCUS_SASH', ['earthquake', 'stone_edge', 'night_slash', 'sucker_punch']),
  'porcupine': sp('Sandslash', 82, 105, 112, 45, 65, 68, 'Impish', 'ROUGH_SKIN', 'LEFTOVERS', ['earthquake', 'poison_jab', 'rock_slide', 'swords_dance']),
  'raccoon': sp('Linoone', 78, 90, 70, 60, 72, 100, 'Jolly', 'TECHNICIAN', 'MUSCLE_BAND', ['double_hit', 'quick_attack', 'crunch', 'drain_punch']),
  'beaver': sp('Bibarel', 88, 92, 70, 65, 70, 75, 'Adamant', 'SOLID_ROCK', 'SITRUS_BERRY', ['waterfall', 'return_atk', 'superpower', 'curse']),
  'skunk': sp('Skuntank', 103, 95, 72, 78, 68, 84, 'Adamant', 'POISON_POINT', 'LIFE_ORB', ['poison_jab', 'crunch', 'sucker_punch', 'flamethrower']),
  'capybara': sp('Snorlax', 140, 110, 75, 65, 110, 40, 'Careful', 'SOLID_ROCK', 'LEFTOVERS', ['body_slam', 'earthquake', 'crunch', 'curse']),
  'armadillo': sp('Donphan', 90, 120, 120, 60, 70, 50, 'Impish', 'BATTLE_ARMOR', 'LEFTOVERS', ['earthquake', 'stone_edge', 'ice_shard', 'bulk_up']),

  // ---- HOOVED ----
  'elk': sp('Stantler', 80, 102, 70, 85, 70, 90, 'Adamant', 'INTIMIDATE', 'CHOICE_BAND', ['earthquake', 'return_atk', 'zen_headbutt', 'megahorn']),
  'elk fawn': sp('Girafarig', 72, 82, 70, 92, 70, 88, 'Timid', 'SCRAPPY', 'SITRUS_BERRY', ['psychic', 'energy_ball', 'thunderbolt', 'calm_mind']),
  'pronghorn': sp('Rapidash', 72, 104, 72, 80, 80, 108, 'Jolly', 'BLAZE', 'LIFE_ORB', ['flare_blitz', 'megahorn', 'iron_head', 'agility']),
  'stallion': sp('Rapidash', 75, 108, 75, 80, 80, 110, 'Jolly', 'ROCK_HEAD', 'CHOICE_BAND', ['flare_blitz', 'double_edge', 'megahorn', 'iron_head']),
  'moose buck': sp('Mamoswine', 110, 130, 82, 70, 68, 80, 'Adamant', 'SOLID_ROCK', 'LIFE_ORB', ['earthquake', 'ice_shard', 'stone_edge', 'superpower']),
  'wild bull': sp('Tauros', 80, 108, 95, 45, 75, 110, 'Jolly', 'INTIMIDATE', 'LIFE_ORB', ['double_edge', 'earthquake', 'stone_edge', 'zen_headbutt']),
  'gnu': sp('Tauros', 85, 108, 95, 50, 75, 98, 'Adamant', 'INTIMIDATE', 'CHOICE_BAND', ['earthquake', 'return_atk', 'megahorn', 'stone_edge']),
  'dromedary': sp('Camerupt', 85, 100, 75, 108, 80, 50, 'Quiet', 'SOLID_ROCK', 'EXPERT_BELT', ['earthquake', 'flamethrower', 'stone_edge', 'iron_defense']),
  'rhino': sp('Rhyperior', 115, 140, 130, 55, 65, 45, 'Adamant', 'SOLID_ROCK', 'LEFTOVERS', ['earthquake', 'stone_edge', 'megahorn', 'hammer_arm']),
  'black goat': sp('Houndoom', 78, 95, 68, 105, 82, 92, 'Timid', 'PRESSURE', 'FOCUS_SASH', ['dark_pulse', 'flamethrower', 'nasty_plot', 'will_o_wisp']),
  'demon elk': sp('Giratina', 140, 115, 115, 115, 115, 90, 'Adamant', 'PRESSURE', 'LEFTOVERS', ['earthquake', 'shadow_claw', 'outrage', 'will_o_wisp']),

  // ---- REPTILES ----
  'bullfrog': sp('Poliwrath', 92, 95, 95, 75, 90, 70, 'Adamant', 'TORRENT', 'LEFTOVERS', ['waterfall', 'brick_break', 'ice_punch', 'bulk_up']),
  'tadpole': sp('Politoed', 85, 75, 75, 98, 95, 78, 'Modest', 'TORRENT', 'CHOICE_SPECS', ['surf', 'ice_beam', 'focus_blast', 'hypnosis']),
  'skink': sp('Sceptile', 75, 85, 68, 108, 85, 120, 'Timid', 'OVERGROW', 'LIFE_ORB', ['energy_ball', 'dragon_claw', 'focus_blast', 'agility']),
  'geck': sp('Sceptile', 78, 92, 70, 110, 88, 122, 'Timid', 'ADAPTABILITY', 'EXPERT_BELT', ['energy_ball', 'outrage', 'brick_break', 'quick_attack']),
  'mud turtle': sp('Torterra', 98, 110, 108, 75, 88, 56, 'Adamant', 'OVERGROW', 'LEFTOVERS', ['wood_hammer', 'earthquake', 'stone_edge', 'synthesis']),
  'river snapper': sp('Feraligatr', 88, 108, 100, 79, 85, 78, 'Adamant', 'TORRENT', 'LIFE_ORB', ['waterfall', 'ice_punch', 'crunch', 'dragon_dance']),
  'caiman': sp('Feraligatr', 90, 112, 95, 79, 83, 84, 'Jolly', 'TORRENT', 'LIFE_ORB', ['waterfall', 'aqua_jet', 'earthquake', 'dragon_dance']),
  'adder': sp('Seviper', 78, 102, 65, 102, 65, 78, 'Brave', 'SHED_SKIN', 'EXPERT_BELT', ['poison_jab', 'glare', 'earthquake', 'flamethrower']),
  'rattler': sp('Arbok', 72, 95, 74, 65, 79, 86, 'Jolly', 'INTIMIDATE', 'SITRUS_BERRY', ['poison_jab', 'earthquake', 'glare', 'crunch']),
  'iguana': sp('Rampardos', 97, 150, 62, 65, 55, 72, 'Adamant', 'ROCK_HEAD', 'CHOICE_SCARF', ['head_smash', 'earthquake', 'zen_headbutt', 'crunch']),
  'tsuchinoko': sp('Dunsparce', 105, 80, 75, 65, 75, 55, 'Careful', 'SERENE_GRACE', 'LEFTOVERS', ['body_slam', 'rock_slide', 'iron_head', 'glare']),
  'tortoise shell': sp('Shuckle', 80, 65, 155, 45, 155, 25, 'Bold', 'BATTLE_ARMOR', 'LEFTOVERS', ['toxic', 'rock_slide', 'iron_defense', 'protect']),
  'hodag': sp('Garchomp', 108, 130, 95, 80, 85, 102, 'Jolly', 'ROUGH_SKIN', 'LIFE_ORB', ['outrage', 'earthquake', 'stone_edge', 'swords_dance']),
  'ouroboros': sp('Rayquaza', 108, 145, 90, 140, 90, 95, 'Adamant', 'PRESSURE', 'LIFE_ORB', ['outrage', 'extremespeed', 'earthquake', 'dragon_dance']),

  // ---- NEUTRAL (NO CLASS -> WATER/NORMAL/BEAST/FUNGAL ARCHETYPES) ----
  'grizzly': sp('Ursaring', 95, 130, 80, 75, 80, 62, 'Adamant', 'GUTS', 'FLAME_ORB', ['facade', 'close_combat', 'crunch', 'swords_dance']),
  'great white': sp('Sharpedo', 78, 122, 50, 95, 50, 98, 'Adamant', 'SPEED_BOOST', 'LIFE_ORB', ['waterfall', 'crunch', 'ice_fang', 'aqua_jet']),
  'killer whale': sp('Kyogre', 105, 100, 90, 145, 135, 90, 'Modest', 'PRESSURE', 'CHOICE_SPECS', ['surf', 'ice_beam', 'thunderbolt', 'hydro_pump']),
  'kraken': sp('Tentacruel', 88, 70, 75, 95, 120, 100, 'Timid', 'CLEAR_BODY', 'LEFTOVERS', ['surf', 'sludge_bomb', 'ice_beam', 'toxic']),
  'maritimus': sp('Walrein', 110, 85, 92, 95, 92, 65, 'Bold', 'SOLID_ROCK', 'LEFTOVERS', ['surf', 'ice_beam', 'toxic', 'protect']),
  'elephant': sp('Donphan', 112, 122, 118, 60, 78, 52, 'Adamant', 'SOLID_ROCK', 'EXPERT_BELT', ['earthquake', 'hammer_arm', 'ice_shard', 'stone_edge']),
  'river otter': sp('Floatzel', 85, 105, 62, 85, 62, 115, 'Jolly', 'TORRENT', 'MUSCLE_BAND', ['waterfall', 'aqua_jet', 'ice_punch', 'brick_break']),
  'amoeba': sp('Porygon2', 88, 80, 95, 105, 95, 62, 'Bold', 'NATURAL_CURE', 'LEFTOVERS', ['ice_beam', 'thunderbolt', 'recover', 'thunder_wave']),
  'cat': sp('Persian', 70, 85, 62, 72, 65, 115, 'Jolly', 'TECHNICIAN', 'LIFE_ORB', ['fake_out', 'double_hit', 'bite', 'swords_dance']),
  'hyphae': sp('Breloom', 72, 115, 78, 60, 72, 82, 'Adamant', 'POISON_POINT', 'FOCUS_SASH', ['spore', 'seed_bomb', 'drain_punch', 'rock_slide']),
  'mycelium': sp('Breloom', 80, 128, 85, 60, 72, 85, 'Jolly', 'TECHNICIAN', 'LIFE_ORB', ['spore', 'seed_bomb', 'brick_break', 'stone_edge']),

  // ---- ELDRITCH (ALL Classes: GHOST / ARCEUS / OCCULT) ----
  'amalgam': sp('Arceus', 120, 120, 115, 120, 115, 120, 'Jolly', 'ADAPTABILITY', 'LIFE_ORB', ['shadow_claw', 'earthquake', 'extremespeed', 'swords_dance'], 'ALL Classes'),
  'anubis': sp('Lucario', 82, 105, 75, 120, 82, 95, 'Timid', 'PRESSURE', 'WISE_GLASSES', ['shadow_ball', 'aura_sphere', 'dark_pulse', 'calm_mind'], 'ALL Classes'),
  'ghast': sp('Gengar', 70, 65, 65, 130, 75, 110, 'Timid', 'PRESSURE', 'FOCUS_SASH', ['shadow_ball', 'sludge_bomb', 'focus_blast', 'hypnosis'], 'ALL Classes'),
  'geist': sp('Haunter', 62, 58, 55, 118, 65, 102, 'Timid', 'CURSED' in GEN4_ABILITIES ? 'PRESSURE' : 'PRESSURE', 'LUM_BERRY', ['shadow_ball', 'sludge_bomb', 'thunderbolt', 'will_o_wisp'], 'ALL Classes'),
  'flaming skeleton': sp('Dusknoir', 75, 105, 115, 95, 115, 65, 'Brave', 'PRESSURE', 'LEFTOVERS', ['shadow_claw', 'flare_blitz', 'earthquake', 'will_o_wisp'], 'ALL Classes'),
  'skeleton': sp('Marowak', 70, 112, 108, 55, 80, 58, 'Adamant', 'ROCK_HEAD', 'MUSCLE_BAND', ['shadow_claw', 'earthquake', 'double_edge', 'swords_dance'], 'ALL Classes'),
};

export function buildBlueprintForCard(card: CardDef, tribe: Tribe): Gen4SpeciesBlueprint {
  const key = (card?.name || '').trim().toLowerCase();
  if (GEN4_SPECIES_MAP[key]) return GEN4_SPECIES_MAP[key];

  // Fallback for any custom / unmapped card (e.g., Squirrels, Experiment variants, etc.)
  const atk = Math.max(55, Math.min(130, 55 + (card.attack || 1) * 16));
  const def = Math.max(55, Math.min(130, 50 + (card.health || 2) * 14));
  const spa = Math.max(55, Math.min(125, 55 + ((card.sigils?.length || 1) * 18)));
  const hp = Math.max(60, Math.min(125, 55 + (card.health || 2) * 12));
  const spe = Math.max(55, Math.min(115, 70 + (card.cost ? 20 - card.cost * 4 : 15)));

  const defaultByTribe: Record<Tribe, { nature: string; ability: AbilityId; item: HeldItemId; moves: [string, string, string, string] }> = {
    Canine: { nature: 'Adamant', ability: 'INTIMIDATE', item: 'LIFE_ORB', moves: ['crunch', 'flare_blitz', 'extremespeed', 'bulk_up'] },
    Avian: { nature: 'Jolly', ability: 'SERENE_GRACE', item: 'EXPERT_BELT', moves: ['brave_bird', 'air_slash', 'brick_break', 'roost'] },
    Insect: { nature: 'Adamant', ability: 'TECHNICIAN', item: 'FOCUS_SASH', moves: ['x_scissor', 'bullet_punch', 'brick_break', 'swords_dance'] },
    Vermin: { nature: 'Jolly', ability: 'GUTS', item: 'LUM_BERRY', moves: ['close_combat', 'poison_jab', 'crunch', 'bulk_up'] },
    Hooved: { nature: 'Adamant', ability: 'ROCK_HEAD', item: 'LEFTOVERS', moves: ['earthquake', 'stone_edge', 'double_edge', 'curse'] },
    Reptile: { nature: 'Adamant', ability: 'SHED_SKIN', item: 'SITRUS_BERRY', moves: ['outrage', 'waterfall', 'earthquake', 'dragon_dance'] },
    'ALL Classes': { nature: 'Timid', ability: 'PRESSURE', item: 'WISE_GLASSES', moves: ['shadow_ball', 'focus_blast', 'energy_ball', 'calm_mind'] },
    'No Class': { nature: 'Adamant', ability: 'SCRAPPY', item: 'MUSCLE_BAND', moves: ['return_atk', 'earthquake', 'crunch', 'swords_dance'] },
  };
  const d = defaultByTribe[tribe];
  return {
    pokemonRef: `${tribe} Vessel`,
    baseStats: { hp, atk, def, spa, spd: Math.round((def + spa) / 2), spe },
    nature: d.nature,
    ability: d.ability,
    heldItem: d.item,
    moves: d.moves,
  };
}

// ============================================================================
// LEVEL 50 STAT FORMULA & BATTLE FACTORY IV SCALING
// ============================================================================
const ENEMY_ROUND_IVS = [3, 6, 9, 12, 15, 21, 31];

export function computePlayerIvForTrades(swapsMade: number): number {
  return Math.min(31, 6 + swapsMade * 5);
}

export function computeEnemyIvForRound(round: number): number {
  const idx = Math.max(0, Math.min(ENEMY_ROUND_IVS.length - 1, round - 1));
  return ENEMY_ROUND_IVS[idx];
}

export function isLegendaryCreature(card: CardDef): boolean {
  const key = (card?.name || '').trim().toLowerCase();
  return [
    'amalgam', 'ouroboros', 'hodag', 'red colossus', 'red behemoth',
    'killer whale', 'kraken', 'demon elk', 'anubis', 'reaper', 'experiment',
  ].includes(key);
}

export function computeGen4Level50Stats(
  bp: Gen4SpeciesBlueprint,
  iv: number,
  isLegendary: boolean
): { maxHp: number; atk: number; def: number; spAtk: number; spDef: number; spd: number } {
  const nat = GEN4_NATURES[bp.nature] || GEN4_NATURES.Hardy;
  const ev = isLegendary ? 84 : 68;
  const calcHp = (base: number) => Math.floor(((2 * base + iv + Math.floor(ev / 4)) * 50) / 100) + 60;
  const calcStat = (base: number, statKey: 'atk' | 'def' | 'spa' | 'spd' | 'spe') => {
    const raw = Math.floor(((2 * base + iv + Math.floor(ev / 4)) * 50) / 100) + 5;
    const mod = nat.plus === statKey ? 1.1 : nat.minus === statKey ? 0.9 : 1.0;
    return Math.floor(raw * mod);
  };
  return {
    maxHp: calcHp(bp.baseStats.hp),
    atk: calcStat(bp.baseStats.atk, 'atk'),
    def: calcStat(bp.baseStats.def, 'def'),
    spAtk: calcStat(bp.baseStats.spa, 'spa'),
    spDef: calcStat(bp.baseStats.spd, 'spd'),
    spd: calcStat(bp.baseStats.spe, 'spe'),
  };
}

export function initMovePp(moves: ArenaMove[]): Record<string, number> {
  const map: Record<string, number> = {};
  for (const m of moves) map[m.id] = m.pp;
  return map;
}

export function createCombatant(
  card: CardDef,
  side: 'P' | 'E',
  idx: number,
  ivTier = 6
): ArenaCombatant {
  const tribe = resolveArenaTribe(card);
  const bp = buildBlueprintForCard(card, tribe);
  const leg = isLegendaryCreature(card);
  const stats = computeGen4Level50Stats(bp, ivTier, leg);
  const moves = bp.moves.map((id) => GEN4_MOVES[id] || GEN4_MOVES.return_atk);
  return {
    uid: `${side}-${idx}-${card.name}-${Math.random().toString(36).slice(2, 7)}`,
    card,
    name: getCardDisplayName(card.name),
    pokemonRef: bp.pokemonRef,
    tribe,
    isLegendary: leg,
    level: 50,
    ivTier,
    nature: GEN4_NATURES[bp.nature] || GEN4_NATURES.Hardy,
    ability: GEN4_ABILITIES[bp.ability],
    heldItem: GEN4_ITEMS[bp.heldItem],
    itemConsumed: false,
    ...stats,
    hp: stats.maxHp,
    atkStage: 0,
    defStage: 0,
    spAtkStage: 0,
    spDefStage: 0,
    spdStage: 0,
    status: 'NONE',
    statusTurns: 0,
    toxicCounter: 0,
    flinched: false,
    protected: false,
    protectStreak: 0,
    choiceLockedMoveId: null,
    firstTurnOut: true,
    moves,
    movePp: initMovePp(moves),
    koCount: 0,
  };
}

export function restoreCombatant(unit: ArenaCombatant): ArenaCombatant {
  return {
    ...unit,
    hp: unit.maxHp,
    atkStage: 0,
    defStage: 0,
    spAtkStage: 0,
    spDefStage: 0,
    spdStage: 0,
    status: 'NONE',
    statusTurns: 0,
    toxicCounter: 0,
    flinched: false,
    protected: false,
    protectStreak: 0,
    choiceLockedMoveId: null,
    firstTurnOut: true,
    itemConsumed: false,
    movePp: initMovePp(unit.moves),
  };
}

export function upgradeCombatantIv(unit: ArenaCombatant, newIv: number): ArenaCombatant {
  if (newIv <= unit.ivTier) return restoreCombatant(unit);
  const bp = buildBlueprintForCard(unit.card, unit.tribe);
  const stats = computeGen4Level50Stats(bp, newIv, unit.isLegendary);
  return {
    ...restoreCombatant(unit),
    ivTier: newIv,
    ...stats,
    hp: stats.maxHp,
  };
}

export function generateEnemySquadForRound(round: number, pool: CardDef[]): ArenaCombatant[] {
  const iv = computeEnemyIvForRound(round);
  const legends = pool.filter((c) => isLegendaryCreature(c)).sort(() => Math.random() - 0.5);
  const normals = pool.filter((c) => !isLegendaryCreature(c)).sort(() => Math.random() - 0.5);

  if (round >= 7 && legends.length >= 3) {
    // Factory Head Sovereign: 3 top-IV Legendary archetypes
    return legends.slice(0, 3).map((c, i) => createCombatant(c, 'E', i, iv));
  }
  const legCount = round >= 5 ? 1 : 0;
  const picks: CardDef[] = [];
  if (legCount > 0 && legends.length > 0) picks.push(legends[0]);
  while (picks.length < 3 && normals.length > 0) {
    const cand = normals.shift()!;
    if (!picks.some((p) => p.name === cand.name)) picks.push(cand);
  }
  return picks.map((c, i) => createCombatant(c, 'E', i, iv));
}

export function buildScoutingOmen(
  enemySquad: ArenaCombatant[],
  round: number
): {
  headline: string;
  detail: string;
  dominantTribe?: Tribe;
  recommendedCounter?: Tribe;
} {
  if (round >= 7) {
    return {
      headline: `Bout 7 / 7 · Factory Head Sovereign (IV ${computeEnemyIvForRound(round)})`,
      detail: `The Frontier Sovereign brings a full Legendary trio (${enemySquad.map((e) => e.pokemonRef).join(' / ')}) with max IVs! Check speed & immunities carefully.`,
      dominantTribe: enemySquad[0]?.tribe,
      recommendedCounter: getWeaknessesOf(enemySquad[0]?.tribe || 'ALL Classes')[0],
    };
  }
  const counts = new Map<Tribe, number>();
  for (const e of enemySquad) {
    counts.set(e.tribe, (counts.get(e.tribe) || 0) + 1);
  }
  const sorted = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  const topTribe = sorted[0]?.[0];
  const secondTribe = sorted[1]?.[0];
  const counters = topTribe ? getWeaknessesOf(topTribe) : [];
  const lead = enemySquad[0];

  if (topTribe && counts.get(topTribe)! >= 2) {
    return {
      headline: `Bout ${round} / 7 Scouting Omen · Enemy IV ${computeEnemyIvForRound(round)}`,
      detail: `Next opponent specializes in ${getTribeBadge(topTribe).short} vessels (${counters.length ? `weak to ${counters.map((c) => getTribeBadge(c).short).join(' & ')}` : 'balanced'}) · Likely lead: ${lead?.name}.`,
      dominantTribe: topTribe,
      recommendedCounter: counters[0],
    };
  }
  return {
    headline: `Bout ${round} / 7 Scouting Omen · Enemy IV ${computeEnemyIvForRound(round)}`,
    detail: `Mixed squad (${[topTribe, secondTribe].filter(Boolean).map((t) => getTribeBadge(t!).short).join(' / ')}) · Lead scouted: ${lead?.name} (${lead?.pokemonRef}, ${lead?.heldItem.name}).`,
    dominantTribe: topTribe,
    recommendedCounter: counters[0],
  };
}

// ============================================================================
// PERSISTENT RUN HISTORY & HALL OF FAME (LOCALSTORAGE)
// ============================================================================
export interface RecordedTeamMember {
  name: string;
  pokemonRef: string;
  tribe: Tribe;
  ability: string;
  item: string;
  koCount: number;
}

export interface FactoryRunRecord {
  id: string;
  timestamp: string;
  result: 'VICTORY' | 'DEFEAT';
  roundReached: number;
  fallenTo?: string;
  trades: number;
  totalKOs: number;
  team: RecordedTeamMember[];
}

export interface FactoryRecords {
  bestStreak: number;
  totalRuns: number;
  totalWins: number;
  totalTrades: number;
  hallOfFame: FactoryRunRecord[];
  runHistory: FactoryRunRecord[];
}

const RECORDS_STORAGE_KEY = 'sacrificial_pit_factory_records_v1';

export function loadFactoryRecords(): FactoryRecords {
  const empty: FactoryRecords = {
    bestStreak: 0,
    totalRuns: 0,
    totalWins: 0,
    totalTrades: 0,
    hallOfFame: [],
    runHistory: [],
  };
  try {
    const raw = localStorage.getItem(RECORDS_STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw);
    return {
      bestStreak: Number(parsed.bestStreak) || 0,
      totalRuns: Number(parsed.totalRuns) || 0,
      totalWins: Number(parsed.totalWins) || 0,
      totalTrades: Number(parsed.totalTrades) || 0,
      hallOfFame: Array.isArray(parsed.hallOfFame) ? parsed.hallOfFame : [],
      runHistory: Array.isArray(parsed.runHistory) ? parsed.runHistory : [],
    };
  } catch {
    return empty;
  }
}

export function recordFactoryRun(
  entry: Omit<FactoryRunRecord, 'id' | 'timestamp'>
): FactoryRecords {
  const prev = loadFactoryRecords();
  const full: FactoryRunRecord = {
    ...entry,
    id: `run-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }),
  };
  const next: FactoryRecords = {
    bestStreak: Math.max(prev.bestStreak, entry.result === 'VICTORY' ? 7 : Math.max(0, entry.roundReached - 1)),
    totalRuns: prev.totalRuns + 1,
    totalWins: prev.totalWins + (entry.result === 'VICTORY' ? 1 : 0),
    totalTrades: prev.totalTrades + entry.trades,
    hallOfFame:
      entry.result === 'VICTORY'
        ? [full, ...prev.hallOfFame].slice(0, 15)
        : prev.hallOfFame,
    runHistory: [full, ...prev.runHistory].slice(0, 30),
  };
  try {
    localStorage.setItem(RECORDS_STORAGE_KEY, JSON.stringify(next));
  } catch {}
  return next;
}

export function clearFactoryRecords(): FactoryRecords {
  const empty: FactoryRecords = {
    bestStreak: 0,
    totalRuns: 0,
    totalWins: 0,
    totalTrades: 0,
    hallOfFame: [],
    runHistory: [],
  };
  try {
    localStorage.setItem(RECORDS_STORAGE_KEY, JSON.stringify(empty));
  } catch {}
  return empty;
}
