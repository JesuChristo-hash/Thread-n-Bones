import {
  CombatCategory,
  GeneralCard,
  GeneralCategory,
  GeneralModDef,
  GeneralModId,
  LaneId,
  LanePadDef,
  StructureKind,
  Team,
} from '../utils/laneGeneralsTypes';

export const LANE_IDS: LaneId[] = ['top', 'mid', 'bot'];

export const LANE_LABELS: Record<LaneId, string> = {
  top: 'TOP',
  mid: 'MID',
  bot: 'BOT',
};

export const CATEGORY_META: Record<
  GeneralCategory,
  {
    label: string;
    color: string;
    bgClass: string;
    borderClass: string;
    beats?: string;
    losesTo?: string;
    summary: string;
  }
> = {
  rush: {
    label: 'RUSH',
    color: '#f59e0b',
    bgClass: 'bg-amber-950/55',
    borderClass: 'border-amber-500/80',
    beats: 'Attack',
    losesTo: 'Defense',
    summary: 'Fast, numerous flankers that overwhelm heavy Attack lines before they can wind up.',
  },
  defense: {
    label: 'DEFENSE',
    color: '#38bdf8',
    bgClass: 'bg-sky-950/55',
    borderClass: 'border-sky-500/80',
    beats: 'Rush',
    losesTo: 'Attack',
    summary: 'High-HP bulwarks that stonewall Rush swarms and grind them down.',
  },
  attack: {
    label: 'ATTACK',
    color: '#ef4444',
    bgClass: 'bg-red-950/55',
    borderClass: 'border-red-500/80',
    beats: 'Defense',
    losesTo: 'Rush',
    summary: 'Armor-cracking siege bruisers that smash through Defense walls and turrets.',
  },
  infrastructure: {
    label: 'INFRA',
    color: '#4ade80',
    bgClass: 'bg-emerald-950/55',
    borderClass: 'border-emerald-500/80',
    summary: 'Taxes ~40% of one lane?s spawned units to construct Bone Extractors & Effigy Turrets for lane snowball.',
  },
};

export function getRpsRelation(
  attacker: CombatCategory,
  defender: CombatCategory
): 'advantage' | 'disadvantage' | 'neutral' {
  if (attacker === defender) return 'neutral';
  if (
    (attacker === 'defense' && defender === 'rush') ||
    (attacker === 'rush' && defender === 'attack') ||
    (attacker === 'attack' && defender === 'defense')
  ) {
    return 'advantage';
  }
  return 'disadvantage';
}

export function getRpsDamageMultiplier(
  attacker: CombatCategory | null,
  defender: CombatCategory
): number {
  if (!attacker) return 1;
  const rel = getRpsRelation(attacker, defender);
  if (rel === 'advantage') return 1.5;
  if (rel === 'disadvantage') return 0.65;
  return 1;
}

export const GENERAL_MODS: Record<GeneralModId, GeneralModDef> = {
  bloodlust: {
    id: 'bloodlust',
    name: 'Bloodlust',
    shortTag: '+22% DMG',
    description: 'Units spawned by this General deal +22% damage.',
    cost: 45,
    iconAsset: 'sigils/bloodlust.png',
  },
  armored: {
    id: 'armored',
    name: 'Armored',
    shortTag: '+25% HP',
    description: 'Units spawned by this General gain +25% maximum HP.',
    cost: 45,
    iconAsset: 'sigils/armored.png',
  },
  sprinter: {
    id: 'sprinter',
    name: 'Sprinter',
    shortTag: '+24% SPD',
    description: 'Units march +24% faster down the lane.',
    cost: 40,
    iconAsset: 'sigils/sprinter.png',
  },
  sharp_quills: {
    id: 'sharp_quills',
    name: 'Sharp Quills',
    shortTag: 'THORNS',
    description: 'Reflects 10 damage back onto melee attackers.',
    cost: 50,
    iconAsset: 'sigils/sharpquills.png',
  },
  bonedigger: {
    id: 'bonedigger',
    name: 'Bone Digger',
    shortTag: '+4 RES/s',
    description: 'General generates +4 extra Resources per second.',
    cost: 55,
    iconAsset: 'sigils/bonedigger.png',
  },
  dambuilder: {
    id: 'dambuilder',
    name: 'Mason',
    shortTag: '+35% BUILD',
    description: 'Infrastructure builds 35% faster and lane turrets fire 20% faster.',
    cost: 55,
    iconAsset: 'sigils/dambuilder.png',
    forInfraOnly: true,
  },
  touch_of_death: {
    id: 'touch_of_death',
    name: 'Death Touch',
    shortTag: 'EXEC <22%',
    description: 'Executes wounded enemy units below 22% HP.',
    cost: 60,
    iconAsset: 'sigils/touchofdeath.png',
  },
  leech: {
    id: 'leech',
    name: 'Leech',
    shortTag: '20% HEAL',
    description: 'Units heal for 20% of combat damage dealt.',
    cost: 55,
    iconAsset: 'sigils/leech.png',
  },
};

export const COMBAT_MOD_POOL: GeneralModId[] = [
  'bloodlust',
  'armored',
  'sprinter',
  'sharp_quills',
  'bonedigger',
  'touch_of_death',
  'leech',
];

export const INFRA_MOD_POOL: GeneralModId[] = [
  'dambuilder',
  'bonedigger',
  'armored',
  'bloodlust',
];

export const GENERAL_RANK_COSTS: Record<1 | 2, number> = {
  1: 150,
  2: 290,
};

export const STRUCTURE_SPECS: Record<
  StructureKind,
  {
    name: string;
    maxHp: number;
    attackRange: number;
    attackDamage: number;
    attackCooldown: number;
    resourcePerSec: number;
    asset: string;
  }
> = {
  extractor: {
    name: 'Bone Extractor',
    maxHp: 380,
    attackRange: 0,
    attackDamage: 0,
    attackCooldown: 1,
    resourcePerSec: 7,
    asset: 'props/sacrifice.png',
  },
  turret: {
    name: 'Effigy Turret',
    maxHp: 460,
    attackRange: 175,
    attackDamage: 24,
    attackCooldown: 0.9,
    resourcePerSec: 2,
    asset: 'text/effigy.png',
  },
  bastion: {
    name: 'Siege Bastion',
    maxHp: 680,
    attackRange: 195,
    attackDamage: 32,
    attackCooldown: 0.85,
    resourcePerSec: 5,
    asset: 'props/anvil.png',
  },
};

export const NEXUS_POS: Record<Team, { x: number; y: number }> = {
  player: { x: 105, y: 715 },
  enemy: { x: 1095, y: 105 },
};

// Player -> Enemy waypoint polylines (enemy traverses in reverse)
export const LANE_WAYPOINTS: Record<LaneId, Array<{ x: number; y: number }>> = {
  top: [
    { x: 105, y: 715 },
    { x: 108, y: 420 },
    { x: 138, y: 122 },
    { x: 590, y: 105 },
    { x: 1095, y: 105 },
  ],
  mid: [
    { x: 105, y: 715 },
    { x: 350, y: 562 },
    { x: 600, y: 410 },
    { x: 850, y: 258 },
    { x: 1095, y: 105 },
  ],
  bot: [
    { x: 105, y: 715 },
    { x: 610, y: 715 },
    { x: 1062, y: 698 },
    { x: 1092, y: 400 },
    { x: 1095, y: 105 },
  ],
};

// 3 Infrastructure build pads per team per lane (0=Extractor, 1=Turret, 2=Bastion)
export const LANE_PADS: LanePadDef[] = [
  // Player TOP
  { padIndex: 0, lane: 'top', team: 'player', kind: 'extractor', x: 62, y: 510 },
  { padIndex: 1, lane: 'top', team: 'player', kind: 'turret', x: 158, y: 315 },
  { padIndex: 2, lane: 'top', team: 'player', kind: 'bastion', x: 255, y: 158 },
  // Player MID
  { padIndex: 0, lane: 'mid', team: 'player', kind: 'extractor', x: 245, y: 660 },
  { padIndex: 1, lane: 'mid', team: 'player', kind: 'turret', x: 385, y: 500 },
  { padIndex: 2, lane: 'mid', team: 'player', kind: 'bastion', x: 510, y: 485 },
  // Player BOT
  { padIndex: 0, lane: 'bot', team: 'player', kind: 'extractor', x: 340, y: 762 },
  { padIndex: 1, lane: 'bot', team: 'player', kind: 'turret', x: 620, y: 668 },
  { padIndex: 2, lane: 'bot', team: 'player', kind: 'bastion', x: 920, y: 745 },

  // Enemy TOP
  { padIndex: 0, lane: 'top', team: 'enemy', kind: 'extractor', x: 860, y: 58 },
  { padIndex: 1, lane: 'top', team: 'enemy', kind: 'turret', x: 580, y: 152 },
  { padIndex: 2, lane: 'top', team: 'enemy', kind: 'bastion', x: 385, y: 65 },
  // Enemy MID
  { padIndex: 0, lane: 'mid', team: 'enemy', kind: 'extractor', x: 955, y: 160 },
  { padIndex: 1, lane: 'mid', team: 'enemy', kind: 'turret', x: 815, y: 320 },
  { padIndex: 2, lane: 'mid', team: 'enemy', kind: 'bastion', x: 690, y: 335 },
  // Enemy BOT
  { padIndex: 0, lane: 'bot', team: 'enemy', kind: 'extractor', x: 1138, y: 310 },
  { padIndex: 1, lane: 'bot', team: 'enemy', kind: 'turret', x: 1042, y: 505 },
  { padIndex: 2, lane: 'bot', team: 'enemy', kind: 'bastion', x: 960, y: 642 },
];

export function createDefaultGenerals(team: Team): Record<string, GeneralCard> {
  const prefix = team === 'player' ? 'p' : 'e';
  return {
    [`${prefix}_rush`]: {
      id: `${prefix}_rush`,
      name: team === 'player' ? 'Vex the Houndmaster' : 'Riven Packlord',
      title: 'Rush General',
      category: 'rush',
      rank: 1,
      portraitAsset: 'cardart/direwolf.png',
      cardBaseAsset: 'cardbases/card_base_NOCOST.png',
      unitAsset: 'cardart/wolf.png',
      unitName: 'Pack Wolf',
      baseWaveCount: 4,
      spawnInterval: 6.2,
      resourcePerSec: 4,
      unitHp: 84,
      unitDamage: 15,
      unitSpeed: 96,
      unitRange: 26,
      unitAttackCd: 0.72,
      unitRadius: 11,
      mods: ['sprinter', 'bloodlust'],
    },
    [`${prefix}_defense`]: {
      id: `${prefix}_defense`,
      name: team === 'player' ? 'Warden Carapace' : 'Ossuary Sentinel',
      title: 'Defense General',
      category: 'defense',
      rank: 1,
      portraitAsset: 'cardart/armadillo.png',
      cardBaseAsset: 'cardbases/card_base_BONECOST.png',
      unitAsset: 'cardart/grizzly.png',
      unitName: 'Bulwark Bear',
      baseWaveCount: 2,
      spawnInterval: 6.4,
      resourcePerSec: 5,
      unitHp: 245,
      unitDamage: 24,
      unitSpeed: 64,
      unitRange: 28,
      unitAttackCd: 0.86,
      unitRadius: 14,
      mods: ['armored', 'sharp_quills'],
    },
    [`${prefix}_attack`]: {
      id: `${prefix}_attack`,
      name: team === 'player' ? 'Malakor the Cleaver' : 'Ashen Breaker',
      title: 'Attack General',
      category: 'attack',
      rank: 1,
      portraitAsset: 'cardart/redbehemoth.png',
      cardBaseAsset: 'cardbases/card_base_BLOODCOST.png',
      unitAsset: 'cardart/reaper.png',
      unitName: 'Siege Reaper',
      baseWaveCount: 2,
      spawnInterval: 6.6,
      resourcePerSec: 4,
      unitHp: 138,
      unitDamage: 30,
      unitSpeed: 76,
      unitRange: 88,
      unitAttackCd: 0.95,
      unitRadius: 12,
      mods: ['bloodlust', 'touch_of_death'],
    },
    [`${prefix}_infra`]: {
      id: `${prefix}_infra`,
      name: team === 'player' ? 'Architect Loom' : 'Iron Mason',
      title: 'Infrastructure General',
      category: 'infrastructure',
      rank: 1,
      portraitAsset: 'props/loom.png',
      cardBaseAsset: 'cardbases/RARE_card_base_BONECOST.png',
      unitAsset: 'cardart/beaver.png',
      unitName: 'Mason Levy',
      baseWaveCount: 0,
      spawnInterval: 0,
      resourcePerSec: 6,
      unitHp: 0,
      unitDamage: 0,
      unitSpeed: 0,
      unitRange: 0,
      unitAttackCd: 1,
      unitRadius: 12,
      mods: ['dambuilder', 'bonedigger'],
    },
  };
}

export function collectLaneAssetPaths(): string[] {
  const set = new Set<string>([
    'props/bonelordaltar.png',
    'text/pentagram.png',
    'props/sacrifice.png',
    'text/effigy.png',
    'props/anvil.png',
    'props/loom.png',
    'cardart/stonewall.png',
    'cardart/felledtree.png',
    'cardart/vertibrae.png',
    'props/campfire.png',
    'text/slate.jpg',
    'text/patches.jpg',
    'text/blood01.png',
    'text/blood02.png',
    'text/blood03.png',
  ]);
  for (const mod of Object.values(GENERAL_MODS)) set.add(mod.iconAsset);
  for (const g of Object.values(createDefaultGenerals('player'))) {
    set.add(g.portraitAsset);
    set.add(g.cardBaseAsset);
    set.add(g.unitAsset);
  }
  return Array.from(set);
}
