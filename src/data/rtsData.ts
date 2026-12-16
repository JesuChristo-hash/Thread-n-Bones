import {
  BuildingDef,
  BuildingKind,
  FactionId,
  SigilUpgradeDef,
  SigilUpgradeId,
  SuperweaponId,
  UnitDef,
} from '../utils/rtsTypes';

export interface FactionMeta {
  id: FactionId;
  name: string;
  tagline: string;
  accent: string;
  cardBase: string;
  harvesterId: string;
  militiaId: string;
  buildRadiusTiles: number;
  superweaponId: SuperweaponId;
  superweaponName: string;
  superweaponDesc: string;
  superweaponIcon: string;
  superweaponCooldown: number;
}

export const FACTION_META: Record<FactionId, FactionMeta> = {
  beasts: {
    id: 'beasts',
    name: 'Beasts',
    tagline: 'Heavy tramplers & blood-fueled overcharge.',
    accent: '#dc2626',
    cardBase: 'cardbases/card_base_BLOODCOST.png',
    harvesterId: 'beaver',
    militiaId: 'stoat',
    buildRadiusTiles: 7,
    superweaponId: 'blood_frenzy',
    superweaponName: 'Blood Frenzy',
    superweaponDesc: 'Target pack gains 6s invulnerability & +45% speed.',
    superweaponIcon: 'sigils/bloodlust.png',
    superweaponCooldown: 70,
  },
  undead: {
    id: 'undead',
    name: 'Undead',
    tagline: 'Cheap swarms, double corpse yield & mass reanimation.',
    accent: '#a8a29e',
    cardBase: 'cardbases/card_base_BONECOST.png',
    harvesterId: 'squirrel',
    militiaId: 'skeleton',
    buildRadiusTiles: 7,
    superweaponId: 'bone_tide',
    superweaponName: 'Bone Tide',
    superweaponDesc: 'Raises corpses into temporary skeletons + 4 at target.',
    superweaponIcon: 'sigils/boneking.png',
    superweaponCooldown: 65,
  },
  hive: {
    id: 'hive',
    name: 'Hive',
    tagline: 'Wide base-crawl, swift harvesters & aerial swarm.',
    accent: '#eab308',
    cardBase: 'cardbases/card_base_NOCOST.png',
    harvesterId: 'workerant',
    militiaId: 'mantis',
    buildRadiusTiles: 9,
    superweaponId: 'swarm_shift',
    superweaponName: 'Swarm Shift',
    superweaponDesc: 'Warps selected ground pack straight to target tile.',
    superweaponIcon: 'sigils/antspawner.png',
    superweaponCooldown: 65,
  },
};

export const BUILDING_ORDER: BuildingKind[] = [
  'blood_altar',
  'barracks',
  'armory',
  'tech_lab',
  'turret',
  'wall',
];

export const BUILDING_DEFS: Record<BuildingKind, BuildingDef> = {
  altar: {
    kind: 'altar',
    name: 'Bone Altar',
    cost: 0,
    buildTime: 1,
    maxHp: 1500,
    footprintW: 3,
    footprintH: 3,
    powerDelta: 45,
    sight: 9,
    isPowerNode: true,
    assetByFaction: {
      beasts: 'props/bonelordaltar.png',
      undead: 'props/bonelordaltar.png',
      hive: 'text/pentagram.png',
    },
  },
  blood_altar: {
    kind: 'blood_altar',
    name: 'Sacrifice Pit',
    cost: 200,
    buildTime: 5.5,
    maxHp: 560,
    footprintW: 2,
    footprintH: 2,
    powerDelta: 55,
    sight: 6,
    isPowerNode: true,
    assetByFaction: {
      beasts: 'props/sacrifice.png',
      undead: 'props/sacrifice.png',
      hive: 'props/sacrifice.png',
    },
  },
  barracks: {
    kind: 'barracks',
    name: 'War Camp',
    cost: 300,
    buildTime: 6.5,
    maxHp: 760,
    footprintW: 2,
    footprintH: 2,
    powerDelta: -15,
    sight: 6,
    assetByFaction: {
      beasts: 'props/campfire.png',
      undead: 'text/plinth.png',
      hive: 'props/campfire.png',
    },
  },
  armory: {
    kind: 'armory',
    name: 'Bone Anvil',
    cost: 440,
    buildTime: 8.5,
    maxHp: 860,
    footprintW: 2,
    footprintH: 2,
    powerDelta: -25,
    sight: 6,
    requires: ['barracks'],
    assetByFaction: {
      beasts: 'props/anvil.png',
      undead: 'props/anvil.png',
      hive: 'props/anvil.png',
    },
  },
  tech_lab: {
    kind: 'tech_lab',
    name: 'Occult Loom',
    cost: 620,
    buildTime: 10.5,
    maxHp: 920,
    footprintW: 2,
    footprintH: 2,
    powerDelta: -35,
    sight: 7,
    requires: ['armory'],
    assetByFaction: {
      beasts: 'props/loom.png',
      undead: 'props/loom.png',
      hive: 'props/loom.png',
    },
  },
  turret: {
    kind: 'turret',
    name: 'Effigy Spire',
    cost: 240,
    buildTime: 4.8,
    maxHp: 440,
    footprintW: 1,
    footprintH: 1,
    powerDelta: -20,
    sight: 8,
    requires: ['barracks'],
    attackRange: 215,
    attackDamage: 24,
    attackCooldown: 0.9,
    canHitAir: true,
    assetByFaction: {
      beasts: 'text/effigy.png',
      undead: 'text/effigy.png',
      hive: 'text/effigy.png',
    },
  },
  wall: {
    kind: 'wall',
    name: 'Barricade',
    cost: 40,
    buildTime: 1.4,
    maxHp: 280,
    footprintW: 1,
    footprintH: 1,
    powerDelta: 0,
    sight: 3,
    isWall: true,
    assetByFaction: {
      beasts: 'cardart/dam.png',
      undead: 'cardart/stonewall.png',
      hive: 'cardart/dam.png',
    },
  },
};

export const UNIT_DEFS: Record<string, UnitDef> = {
  // === BEASTS ===
  beaver: {
    id: 'beaver',
    name: 'Beaver',
    faction: 'beasts',
    role: 'harvester',
    cost: 230,
    buildTime: 5.5,
    maxHp: 270,
    speed: 86,
    radius: 13,
    damage: 8,
    range: 28,
    attackCooldown: 1.2,
    sight: 5,
    canCrush: false,
    crushable: false,
    isAir: false,
    canHitAir: false,
    carryCapacity: 95,
    asset: 'cardart/beaver.png',
  },
  stoat: {
    id: 'stoat',
    name: 'Stoat',
    faction: 'beasts',
    role: 'infantry',
    cost: 65,
    buildTime: 2.6,
    maxHp: 82,
    speed: 112,
    radius: 10,
    damage: 12,
    range: 28,
    attackCooldown: 0.8,
    sight: 6,
    canCrush: false,
    crushable: true,
    isAir: false,
    canHitAir: false,
    requires: ['barracks'],
    asset: 'cardart/stoat.png',
  },
  wolf: {
    id: 'wolf',
    name: 'Wolf',
    faction: 'beasts',
    role: 'infantry',
    cost: 135,
    buildTime: 4.0,
    maxHp: 150,
    speed: 122,
    radius: 11,
    damage: 23,
    range: 30,
    attackCooldown: 0.85,
    sight: 6,
    canCrush: false,
    crushable: false,
    isAir: false,
    canHitAir: false,
    requires: ['barracks'],
    asset: 'cardart/wolf.png',
  },
  coyote: {
    id: 'coyote',
    name: 'Coyote',
    faction: 'beasts',
    role: 'infantry',
    cost: 155,
    buildTime: 4.3,
    maxHp: 125,
    speed: 104,
    radius: 11,
    damage: 16,
    range: 155,
    attackCooldown: 0.95,
    sight: 7,
    canCrush: false,
    crushable: true,
    isAir: false,
    canHitAir: true,
    requires: ['barracks'],
    asset: 'cardart/coyote.png',
  },
  grizzly: {
    id: 'grizzly',
    name: 'Grizzly',
    faction: 'beasts',
    role: 'heavy',
    cost: 330,
    buildTime: 7.2,
    maxHp: 380,
    speed: 78,
    radius: 15,
    damage: 38,
    range: 36,
    attackCooldown: 1.05,
    sight: 6,
    canCrush: true,
    crushable: false,
    isAir: false,
    canHitAir: false,
    requires: ['armory'],
    asset: 'cardart/grizzly.png',
  },
  raven: {
    id: 'raven',
    name: 'Raven',
    faction: 'beasts',
    role: 'air',
    cost: 240,
    buildTime: 5.8,
    maxHp: 155,
    speed: 138,
    radius: 12,
    damage: 21,
    range: 145,
    attackCooldown: 0.9,
    sight: 8,
    canCrush: false,
    crushable: false,
    isAir: true,
    canHitAir: true,
    requires: ['tech_lab'],
    asset: 'cardart/raven.png',
  },
  rhino: {
    id: 'rhino',
    name: 'Rhino',
    faction: 'beasts',
    role: 'heavy',
    cost: 470,
    buildTime: 9.2,
    maxHp: 540,
    speed: 74,
    radius: 16,
    damage: 54,
    range: 38,
    attackCooldown: 1.15,
    sight: 7,
    canCrush: true,
    crushable: false,
    isAir: false,
    canHitAir: false,
    requires: ['tech_lab'],
    asset: 'cardart/rhino.png',
  },

  // === UNDEAD ===
  squirrel: {
    id: 'squirrel',
    name: 'Squirrel',
    faction: 'undead',
    role: 'harvester',
    cost: 195,
    buildTime: 5.0,
    maxHp: 220,
    speed: 92,
    radius: 12,
    damage: 6,
    range: 26,
    attackCooldown: 1.2,
    sight: 5,
    canCrush: false,
    crushable: false,
    isAir: false,
    canHitAir: false,
    carryCapacity: 90,
    asset: 'cardart/squirrel.png',
  },
  skeleton: {
    id: 'skeleton',
    name: 'Skeleton',
    faction: 'undead',
    role: 'infantry',
    cost: 48,
    buildTime: 2.0,
    maxHp: 62,
    speed: 108,
    radius: 10,
    damage: 11,
    range: 28,
    attackCooldown: 0.78,
    sight: 5,
    canCrush: false,
    crushable: true,
    isAir: false,
    canHitAir: false,
    requires: ['barracks'],
    asset: 'cardart/skeleton.png',
  },
  cockroach: {
    id: 'cockroach',
    name: 'Roach',
    faction: 'undead',
    role: 'infantry',
    cost: 120,
    buildTime: 3.6,
    maxHp: 155,
    speed: 96,
    radius: 11,
    damage: 13,
    range: 145,
    attackCooldown: 0.92,
    sight: 7,
    canCrush: false,
    crushable: true,
    isAir: false,
    canHitAir: true,
    requires: ['barracks'],
    asset: 'cardart/cockroach.png',
  },
  reaper: {
    id: 'reaper',
    name: 'Reaper',
    faction: 'undead',
    role: 'infantry',
    cost: 185,
    buildTime: 4.8,
    maxHp: 155,
    speed: 118,
    radius: 12,
    damage: 31,
    range: 32,
    attackCooldown: 0.88,
    sight: 6,
    canCrush: false,
    crushable: false,
    isAir: false,
    canHitAir: false,
    requires: ['barracks'],
    asset: 'cardart/reaper.png',
  },
  amalgam: {
    id: 'amalgam',
    name: 'Amalgam',
    faction: 'undead',
    role: 'heavy',
    cost: 350,
    buildTime: 7.4,
    maxHp: 410,
    speed: 74,
    radius: 15,
    damage: 41,
    range: 36,
    attackCooldown: 1.05,
    sight: 6,
    canCrush: true,
    crushable: false,
    isAir: false,
    canHitAir: false,
    requires: ['armory'],
    asset: 'cardart/amalgam.png',
  },
  vulture: {
    id: 'vulture',
    name: 'Vulture',
    faction: 'undead',
    role: 'air',
    cost: 235,
    buildTime: 5.6,
    maxHp: 170,
    speed: 132,
    radius: 12,
    damage: 22,
    range: 150,
    attackCooldown: 0.92,
    sight: 8,
    canCrush: false,
    crushable: false,
    isAir: true,
    canHitAir: true,
    requires: ['tech_lab'],
    asset: 'cardart/vulture.png',
  },
  redbehemoth: {
    id: 'redbehemoth',
    name: 'Behemoth',
    faction: 'undead',
    role: 'heavy',
    cost: 510,
    buildTime: 9.8,
    maxHp: 590,
    speed: 68,
    radius: 17,
    damage: 60,
    range: 40,
    attackCooldown: 1.2,
    sight: 7,
    canCrush: true,
    crushable: false,
    isAir: false,
    canHitAir: false,
    requires: ['tech_lab'],
    asset: 'cardart/redbehemoth.png',
  },

  // === HIVE ===
  workerant: {
    id: 'workerant',
    name: 'Worker Ant',
    faction: 'hive',
    role: 'harvester',
    cost: 185,
    buildTime: 4.4,
    maxHp: 210,
    speed: 108,
    radius: 12,
    damage: 9,
    range: 26,
    attackCooldown: 1.05,
    sight: 6,
    canCrush: false,
    crushable: false,
    isAir: false,
    canHitAir: false,
    carryCapacity: 85,
    asset: 'cardart/workerant.png',
  },
  bee: {
    id: 'bee',
    name: 'Bee',
    faction: 'hive',
    role: 'air',
    cost: 85,
    buildTime: 2.9,
    maxHp: 74,
    speed: 146,
    radius: 10,
    damage: 11,
    range: 118,
    attackCooldown: 0.78,
    sight: 7,
    canCrush: false,
    crushable: true,
    isAir: true,
    canHitAir: true,
    requires: ['barracks'],
    asset: 'cardart/bee.png',
  },
  mantis: {
    id: 'mantis',
    name: 'Mantis',
    faction: 'hive',
    role: 'infantry',
    cost: 130,
    buildTime: 3.7,
    maxHp: 130,
    speed: 126,
    radius: 11,
    damage: 26,
    range: 30,
    attackCooldown: 0.82,
    sight: 6,
    canCrush: false,
    crushable: true,
    isAir: false,
    canHitAir: false,
    requires: ['barracks'],
    asset: 'cardart/mantis.png',
  },
  scorpion: {
    id: 'scorpion',
    name: 'Scorpion',
    faction: 'hive',
    role: 'infantry',
    cost: 175,
    buildTime: 4.5,
    maxHp: 155,
    speed: 100,
    radius: 12,
    damage: 19,
    range: 165,
    attackCooldown: 0.9,
    sight: 7,
    canCrush: false,
    crushable: false,
    isAir: false,
    canHitAir: true,
    requires: ['armory'],
    asset: 'cardart/scorpion.png',
  },
  antqueen: {
    id: 'antqueen',
    name: 'Ant Queen',
    faction: 'hive',
    role: 'heavy',
    cost: 325,
    buildTime: 7.0,
    maxHp: 375,
    speed: 82,
    radius: 15,
    damage: 36,
    range: 36,
    attackCooldown: 1.0,
    sight: 7,
    canCrush: true,
    crushable: false,
    isAir: false,
    canHitAir: false,
    requires: ['armory'],
    asset: 'cardart/antqueen.png',
  },
  sparrow: {
    id: 'sparrow',
    name: 'Sparrow',
    faction: 'hive',
    role: 'air',
    cost: 215,
    buildTime: 5.0,
    maxHp: 150,
    speed: 154,
    radius: 12,
    damage: 24,
    range: 155,
    attackCooldown: 0.85,
    sight: 8,
    canCrush: false,
    crushable: false,
    isAir: true,
    canHitAir: true,
    requires: ['tech_lab'],
    asset: 'cardart/sparrow.png',
  },
  ouroboros: {
    id: 'ouroboros',
    name: 'Ouroboros',
    faction: 'hive',
    role: 'heavy',
    cost: 460,
    buildTime: 9.0,
    maxHp: 510,
    speed: 84,
    radius: 16,
    damage: 52,
    range: 38,
    attackCooldown: 1.1,
    sight: 7,
    canCrush: true,
    crushable: false,
    isAir: false,
    canHitAir: false,
    requires: ['tech_lab'],
    asset: 'cardart/ouroboros.png',
  },
};

export const FACTION_ROSTER: Record<FactionId, string[]> = {
  beasts: ['beaver', 'stoat', 'wolf', 'coyote', 'grizzly', 'raven', 'rhino'],
  undead: ['squirrel', 'skeleton', 'cockroach', 'reaper', 'amalgam', 'vulture', 'redbehemoth'],
  hive: ['workerant', 'bee', 'mantis', 'scorpion', 'antqueen', 'sparrow', 'ouroboros'],
};

export const SIGIL_ORDER: SigilUpgradeId[] = [
  'touch_of_death',
  'sharp_quills',
  'unkillable',
  'airborne',
];

export const SIGIL_DEFS: Record<SigilUpgradeId, SigilUpgradeDef> = {
  touch_of_death: {
    id: 'touch_of_death',
    name: 'Touch of Death',
    description: '+30% damage; executes weakened infantry under 30% HP.',
    cost: 280,
    researchTime: 9,
    requires: 'armory',
    iconAsset: 'sigils/touchofdeath.png',
  },
  sharp_quills: {
    id: 'sharp_quills',
    name: 'Sharp Quills',
    description: 'Melee attackers suffer 9 thorns damage per strike.',
    cost: 240,
    researchTime: 8,
    requires: 'armory',
    iconAsset: 'sigils/sharpquills.png',
  },
  unkillable: {
    id: 'unkillable',
    name: 'Unkillable',
    description: 'Fallen units refund 50% of their Bone cost.',
    cost: 350,
    researchTime: 10,
    requires: 'tech_lab',
    iconAsset: 'sigils/unkillable.png',
  },
  airborne: {
    id: 'airborne',
    name: 'Airborne',
    description: 'Air units +25% dmg & speed; ground +18% move speed.',
    cost: 310,
    researchTime: 9,
    requires: 'tech_lab',
    iconAsset: 'sigils/airborne.png',
  },
};

export const COMMAND_ICONS = {
  move: 'sigils/sprinter.png',
  attackMove: 'sigils/bloodlust.png',
  hold: 'sigils/guardian.png',
  harvest: 'sigils/bonedigger.png',
  sacrifice: 'sigils/worthysacrifice.png',
  sell: 'sigils/hoarder.png',
  repair: 'sigils/dambuilder.png',
};

export const RESOURCE_ASSETS = {
  bone_pile: 'cardart/vertibrae.png',
  corpse: 'cardart/vertibrae.png',
  timber: 'cardart/felledtree.png',
  blood_pools: [
    'text/blood01.png',
    'text/blood02.png',
    'text/blood03.png',
    'text/blood04.png',
  ],
};

export function collectAllRtsAssetPaths(): string[] {
  const set = new Set<string>();
  Object.values(FACTION_META).forEach((f) => {
    set.add(f.cardBase);
    set.add(f.superweaponIcon);
  });
  Object.values(BUILDING_DEFS).forEach((b) => {
    Object.values(b.assetByFaction).forEach((a) => set.add(a));
  });
  Object.values(UNIT_DEFS).forEach((u) => set.add(u.asset));
  Object.values(SIGIL_DEFS).forEach((s) => set.add(s.iconAsset));
  Object.values(COMMAND_ICONS).forEach((a) => set.add(a));
  set.add(RESOURCE_ASSETS.bone_pile);
  set.add(RESOURCE_ASSETS.timber);
  RESOURCE_ASSETS.blood_pools.forEach((a) => set.add(a));
  return Array.from(set);
}

// === RTS CODEX, GUIDES & RULES ===

export interface FactionGuideEntry {
  specialty: string;
  passive: string;
  strengths: string[];
  weaknesses: string[];
  keyUnits: string;
  gameplan: string;
}

export const FACTION_GUIDE: Record<FactionId, FactionGuideEntry> = {
  beasts: {
    specialty: 'Armored Trample & Blood Overcharge',
    passive: 'High-HP brawlers built to survive front-line brawls and crush infantry waves.',
    strengths: [
      'Durable heavy tramplers (Grizzly, Rhino) flatten swarm armies on contact.',
      'Wolves are immune to trample and win early skirmishes over Blood Pools.',
      'Blood Frenzy Rite makes a clustered push briefly invulnerable + 45% faster.',
    ],
    weaknesses: [
      'Higher Bone cost per unit?losing an early Beaver or Grizzly hurts.',
      'No airborne units until Tier 3 (Occult Loom).',
    ],
    keyUnits: 'Wolf (T1 brawler) ? Coyote (T1 anti-air) ? Grizzly (T2 trampler) ? Rhino (T3 siege)',
    gameplan:
      'Open War Camp + second Beaver, take nearby Blood Pools with Wolves/Coyotes, sacrifice spare Stoats in your Pit to Overcharge a fast Bone Anvil, then roll in with Grizzlies + Blood Frenzy.',
  },
  undead: {
    specialty: 'Cheap Swarms & Corpse Recycling',
    passive: 'Enemy kills drop 1.8x Bones as fast-harvesting Corpses?battles fund your next wave.',
    strengths: [
      'Cheapest, fastest-training infantry (Skeletons) for relentless pressure and cheap Sacrifices.',
      'Red Behemoth has the highest HP and siege damage of any unit on the map.',
      'Bone Tide Rite raises every unharvested Corpse on the map into temporary Skeletons.',
    ],
    weaknesses: [
      'Skeletons and Roaches are crushable by enemy heavies if left unsupported.',
      'Heavy units march slowly?bring Reapers or Vultures to catch raiders.',
    ],
    keyUnits: 'Skeleton (T1 swarm) ? Reaper (T1 killer) ? Amalgam (T2 trampler) ? Behemoth (T3 titan)',
    gameplan:
      'Drop two War Camps early to abuse the +35% speed boost, flood Skeletons + Cockroaches across the center ford, keep Squirrels scooping high-value battlefield Corpses, and finish with Behemoths + Bone Tide.',
  },
  hive: {
    specialty: 'Base-Crawl Expansion & Early Air Harassment',
    passive: '9-tile build radius (vs. 7) and the fastest Harvesters (Worker Ants) in the skirmish.',
    strengths: [
      'Only faction with Tier 1 Airborne units (Bees) that fly straight over rivers and walls.',
      'Wider build radius lets you crawl Effigy Spires and Sacrifice Pits onto forward Blood Pools.',
      'Swarm Shift Rite teleports a selected ground pack directly onto an undefended enemy Bone line.',
    ],
    weaknesses: [
      'Early units are fragile?Bees and Mantises melt under powered Effigy Spires.',
      'Needs active harassment so Beasts or Undead cannot freely mass Tier 3 titans.',
    ],
    keyUnits: 'Worker Ant (fast hauler) ? Bee (T1 air) ? Scorpion (T2 anti-air) ? Ouroboros (T3 apex)',
    gameplan:
      'Queue a second Worker Ant immediately, poke enemy Harvesters with early Bees while crawling a forward Sacrifice Pit toward a Blood Pool, transition into Scorpions/Ant Queens, and backdoor their Altar with Swarm Shift.',
  },
};

export interface BuildingGuideEntry {
  tier: 0 | 1 | 2 | 3;
  roleTag: string;
  summary: string;
  unlocks: string[];
}

export const BUILDING_GUIDE: Record<BuildingKind, BuildingGuideEntry> = {
  altar: {
    tier: 0,
    roleTag: 'Command Nexus',
    summary: 'Core of your base. Generates +45 Blood Power, accepts harvested Bones, and anchors your build radius.',
    unlocks: ['Sacrifice Pit', 'War Camp', 'Barricade', 'Harvester'],
  },
  blood_altar: {
    tier: 1,
    roleTag: 'Power & Sacrifice',
    summary: 'Generates +55 Blood Power and accepts Bones. Right-click with units (or press X) to sacrifice them for 140% Bones + 10s Overcharge (1.85x build speed).',
    unlocks: ['Keeps turrets online & queues at full speed'],
  },
  barracks: {
    tier: 1,
    roleTag: 'Unit Production',
    summary: 'Trains your faction troops and opens Tier 1 tech. Each extra War Camp boosts unit queue speed by +35%.',
    unlocks: ['Tier 1 Troops', 'Effigy Spire', 'Bone Anvil (Tier 2)'],
  },
  armory: {
    tier: 2,
    roleTag: 'Heavy Forge',
    summary: 'Unlocks Heavy armor-crushing units and Tier 2 Sigil upgrades. Required to reach Tier 3.',
    unlocks: ['Heavy Tramplers', 'Touch of Death & Sharp Quills', 'Occult Loom (Tier 3)'],
  },
  tech_lab: {
    tier: 3,
    roleTag: 'Apex Tech',
    summary: 'Unlocks Airborne & Apex units, Tier 3 Sigils, and activates your faction Superweapon Rite timer.',
    unlocks: ['Air & Apex Units', 'Unkillable & Airborne Sigils', 'Faction Superweapon Rite'],
  },
  turret: {
    tier: 1,
    roleTag: 'Base Defense',
    summary: 'Automated spire that fires on both Ground and Air enemies. Shuts down immediately during Low Blood Power.',
    unlocks: ['Defends choke points & Bone lines'],
  },
  wall: {
    tier: 1,
    roleTag: 'Fortification',
    summary: 'Cheap 1-tile barrier that blocks ground movement and Heavy Trample. Airborne units fly straight over it.',
    unlocks: ['Seals river fords & flanks'],
  },
};

export interface UnitGuideEntry {
  tier: 0 | 1 | 2 | 3;
  roleTag: string;
  summary: string;
}

export const UNIT_GUIDE: Record<string, UnitGuideEntry> = {
  beaver: { tier: 0, roleTag: 'Harvester', summary: 'Automatically hauls Bones from Bone Piles, Timber, and fallen Corpses back to your Altar or Pit.' },
  stoat: { tier: 1, roleTag: 'Cheap Swarm', summary: 'Fast disposable melee scout. Great for claiming Blood Pools or feeding the Sacrifice Pit.' },
  wolf: { tier: 1, roleTag: 'Shock Melee', summary: 'Swift front-line brawler that cannot be trampled by heavy units.' },
  coyote: { tier: 1, roleTag: 'Ranged / Anti-Air', summary: 'Fires from range and hits Airborne enemies. Keep behind Wolves so heavies do not crush it.' },
  grizzly: { tier: 2, roleTag: 'Heavy Trampler', summary: 'High-HP brute that instantly crushes small enemy infantry and swarm units on contact.' },
  raven: { tier: 3, roleTag: 'Air Striker', summary: 'Flies over rivers, walls, and terrain. Harasses enemy harvesters and fights enemy air.' },
  rhino: { tier: 3, roleTag: 'Apex Siege', summary: 'Massive armored juggernaut that tramples infantry and demolishes structures.' },
  squirrel: { tier: 0, roleTag: 'Harvester', summary: 'Nimble Bone hauler that loops between Bone Piles, fresh Corpses, and your nearest Altar.' },
  skeleton: { tier: 1, roleTag: 'Swarm Fodder', summary: 'Dirt-cheap melee swarm trained in seconds. Overwhelms lines or feeds the Sacrifice Pit.' },
  cockroach: { tier: 1, roleTag: 'Ranged / Anti-Air', summary: 'Tough ranged skirmisher capable of shooting down enemy Airborne units.' },
  reaper: { tier: 1, roleTag: 'Melee Assassin', summary: 'High-damage executioner immune to trample. Tears through medium troops.' },
  amalgam: { tier: 2, roleTag: 'Heavy Trampler', summary: 'Stitched colossus that crushes small infantry underfoot and anchors siege pushes.' },
  vulture: { tier: 3, roleTag: 'Air Striker', summary: 'Durable airborne raider that bypasses walls and strikes ground or air targets.' },
  redbehemoth: { tier: 3, roleTag: 'Apex Siege', summary: 'Slow, monstrous titan with the highest HP and trample siege power in the skirmish.' },
  workerant: { tier: 0, roleTag: 'Fast Harvester', summary: 'Fastest Bone hauler in the game. Rapidly drains Bone Piles and contested battlefield Corpses.' },
  bee: { tier: 1, roleTag: 'Early Air Swarm', summary: 'Tier 1 airborne stinger. Ignores walls and rivers for early worker harassment.' },
  mantis: { tier: 1, roleTag: 'Glass Cannon', summary: 'Blistering melee damage at low cost, though vulnerable to heavy trample.' },
  scorpion: { tier: 2, roleTag: 'Heavy Anti-Air', summary: 'Long-range armored shooter that shreds both ground formations and enemy aircraft.' },
  antqueen: { tier: 2, roleTag: 'Heavy Trampler', summary: 'Mobile heavy bruiser that crushes small infantry and leads mid-game pushes.' },
  sparrow: { tier: 3, roleTag: 'Interceptor Air', summary: 'Fastest unit on the map. Dominates airspace and snipes fleeing harvesters.' },
  ouroboros: { tier: 3, roleTag: 'Apex Serpent', summary: 'Swift apex trampler that tears through front lines and base defenses alike.' },
};

export interface TechTierStep {
  tier: 0 | 1 | 2 | 3;
  building: BuildingKind;
  title: string;
  requiresText: string;
  unlocksSummary: string;
}

export const TECH_TREE_TIERS: TechTierStep[] = [
  {
    tier: 0,
    building: 'altar',
    title: 'Tier 0 ? Bone Altar (Starting Nexus)',
    requiresText: 'Start of match',
    unlocksSummary: 'Harvesters, Sacrifice Pit (+Power), Barricade walls, and War Camp.',
  },
  {
    tier: 1,
    building: 'barracks',
    title: 'Tier 1 ? War Camp',
    requiresText: 'Requires: Bone Altar',
    unlocksSummary: 'Tier 1 infantry/scouts, Effigy Spire defense turrets, and Bone Anvil. Extra War Camps speed training (+35% each).',
  },
  {
    tier: 2,
    building: 'armory',
    title: 'Tier 2 ? Bone Anvil',
    requiresText: 'Requires: War Camp',
    unlocksSummary: 'Heavy Trample units, Touch of Death & Sharp Quills sigils, and Occult Loom.',
  },
  {
    tier: 3,
    building: 'tech_lab',
    title: 'Tier 3 ? Occult Loom',
    requiresText: 'Requires: Bone Anvil',
    unlocksSummary: 'Airborne & Apex units, Unkillable & Airborne sigils, and charges your Faction Superweapon Rite.',
  },
];

export const RTS_RULES: Array<{ heading: string; bullets: string[] }> = [
  {
    heading: 'How to Win',
    bullets: [
      'Destroy every enemy non-wall structure (Bone Altar, War Camps, Pits, Forges, Turrets) to claim victory.',
      'Protect your own structures?if every friendly non-wall building falls, your Altar is lost.',
      'Control the three river fords to secure rich center Bone Piles and red Blood Pools.',
    ],
  },
  {
    heading: 'First 60 Seconds (Standard Opener)',
    bullets: [
      '1. Queue a War Camp in the Struct tab (left-click to start, then click PLACE when finished and drop inside the green radius).',
      '2. Switch to Units and train a 2nd Harvester so Bones keep flowing nonstop.',
      '3. Send your two starting scouts to stand near the closest red Blood Pool (+22 Blood Power).',
      '4. Queue Tier 1 troops, drop an Effigy Spire near your ramp, then build a Bone Anvil for Tier 2 heavies and Sigils.',
    ],
  },
  {
    heading: 'Bones & Blood Power (Red Alert Economy)',
    bullets: [
      'Bones are your currency. Harvesters automatically haul Bones from Bone Piles, Timber, and fallen Corpses (corpses harvest nearly twice as fast).',
      'Building & training drains Bones continuously rather than upfront. At 0 Bones, queues simply pause until a Harvester delivers.',
      'Blood Power runs your base. Keep Produced >= Consumed by building Sacrifice Pits (+55) or holding red Blood Pools (+22) with nearby units.',
      'Low Blood Power halves production speed, shuts down Effigy Spires, pauses your Rite timer, and jams your minimap.',
    ],
  },
  {
    heading: 'Combat & Sacrifice Tricks',
    bullets: [
      'Heavy units (Grizzly, Rhino, Amalgam, Behemoth, Ant Queen, Ouroboros) TRAMPLE small infantry on contact for an instant kill.',
      'Right-click a friendly Sacrifice Pit (or press X) with selected units to sacrifice them for 140% Bone value + 10s Overcharge (1.85x build speed).',
      'Selling a structure refunds 50% Bones and spawns militia survivors from the rubble.',
    ],
  },
];

export function getBuildingPrereqChain(kind: BuildingKind): BuildingKind[] {
  const chain: BuildingKind[] = [];
  const visit = (k: BuildingKind) => {
    const reqs = BUILDING_DEFS[k].requires || [];
    for (const r of reqs) {
      visit(r);
      if (!chain.includes(r)) chain.push(r);
    }
  };
  visit(kind);
  return chain;
}
