// Caverns of Tob — Core Roguelike Engine (Phase 3: Overworld, Strata, Factions, Water Economy & Trading)

export const MAP_W = 40;
export const MAP_H = 25;
export const OW_W = 40;
export const OW_H = 25;

export type TileKind =
  | 'wall'
  | 'floor'
  | 'rubble'
  | 'pillar'
  | 'stairs_down'
  | 'stairs_up';

export type OverworldBiome =
  | 'salt_dunes'
  | 'bone_jungle'
  | 'kiln_ruins'
  | 'fungal_marshes'
  | 'mountains'
  | 'river'
  | 'settlement';

export interface OverworldTile {
  x: number;
  y: number;
  biome: OverworldBiome;
  name: string;
  glyph: string;
  color: string;
  visited: boolean;
}

export type LiquidKind = 'water' | 'blood' | 'oil' | 'acid';

export type FactionId = 'player' | 'beasts' | 'undead' | 'hive' | 'zealots' | 'merchants';

export type LogTone =
  | 'info'
  | 'combat'
  | 'crit'
  | 'damage'
  | 'loot'
  | 'system'
  | 'mutation'
  | 'water';

export type BodyPartSlot = 'head' | 'face' | 'body' | 'back' | 'arm' | 'hand' | 'feet' | 'missile';

export type Genotype = 'mutant' | 'truekin';

export type MutationId =
  | 'multiple_arms'
  | 'carapace'
  | 'regeneration'
  | 'horns'
  | 'light_manipulation'
  | 'teleportation'
  | 'beguiling';

export type CyberneticId =
  | 'night_vision'
  | 'carbide_hand_bones'
  | 'biodynamic_power_plant';

export interface MutationDef {
  id: MutationId;
  name: string;
  category: 'physical' | 'mental';
  active: boolean;
  targetKind?: 'enemy' | 'tile';
  cooldown: number;
  maxCharges?: number;
  summary: string;
}

export interface CyberneticDef {
  id: CyberneticId;
  name: string;
  slot: string;
  summary: string;
}

export const MUTATION_DEFS: Record<MutationId, MutationDef> = {
  multiple_arms: {
    id: 'multiple_arms',
    name: 'Multiple Arms',
    category: 'physical',
    active: false,
    cooldown: 0,
    summary: 'Grows an extra pair of arms and hands. Extra melee weapons can strike in tandem.',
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
    summary: 'Jagged cranial horns that deliver a bonus goring strike (1d6, PV 6) in melee.',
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
    summary: 'Enthrall a visible creature into fighting as your loyal follower.',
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
    summary: '+15 Quickness, +6 Max HP, and slower thirst drain.',
  },
};

export const FACTION_LABELS: Record<Exclude<FactionId, 'player'>, string> = {
  merchants: 'Water Guild',
  beasts: 'Salt Beasts',
  hive: 'Chitin Hive',
  undead: 'Ossuary Dead',
  zealots: 'Kiln Zealots',
};

export interface CharacterBuildConfig {
  name: string;
  genotype: Genotype;
  mutations: MutationId[];
  cybernetic: CyberneticId | null;
}

export interface LiquidPool {
  kind: LiquidKind;
  drams: number;
}

export interface TileCell {
  kind: TileKind;
  liquid: LiquidPool | null;
  glyphVariant: number;
}

export interface Attributes {
  str: number;
  agi: number;
  tou: number;
  int: number;
  wil: number;
  ego: number;
}

export interface TobItem {
  id: string;
  name: string;
  kind: 'weapon' | 'armor' | 'consumable' | 'waterskin' | 'relic' | 'limb';
  slot?: BodyPartSlot;
  glyph: string;
  color: string;
  spriteSlug?: string;
  diceCount?: number;
  diceSides?: number;
  dmgBonus?: number;
  basePV?: number;
  maxPV?: number;
  hitBonus?: number;
  canDismember?: boolean;
  av?: number;
  dv?: number;
  healHp?: number;
  waterDrams?: number;
  isRanged?: boolean;
  tonicKind?: 'salve' | 'ubernostrum' | 'shade';
  valueDrams: number;
  description: string;
  x?: number;
  y?: number;
}

export interface BodyPart {
  id: string;
  label: string;
  slot: BodyPartSlot;
  severable: boolean;
  severed: boolean;
  regrowTurns: number;
  equipped: TobItem | null;
}

export interface ActiveAbilityState {
  id: MutationId;
  cooldownLeft: number;
  charges: number;
  maxCharges: number;
  rechargeCounter: number;
}

export interface TobActor {
  id: string;
  name: string;
  isPlayer: boolean;
  isFollower?: boolean;
  isMerchant?: boolean;
  waterRitualDone?: boolean;
  shopStock?: TobItem[];
  faction: FactionId;
  genotype?: Genotype;
  mutations: MutationId[];
  cybernetic: CyberneticId | null;
  abilities: ActiveAbilityState[];
  bodyParts: BodyPart[];
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  attrs: Attributes;
  baseAV: number;
  baseDV: number;
  quickness: number;
  energy: number;
  level: number;
  xp: number;
  xpReward: number;
  glyph: string;
  color: string;
  spriteSlug?: string;
  naturalWeapon: {
    name: string;
    diceCount: number;
    diceSides: number;
    basePV: number;
    maxPV: number;
  };
  inventory: TobItem[];
  waterDrams: number;
  thirst: number;
  bleedTurns: number;
  ammo: number;
  sprintTurns: number;
  sprintCooldown: number;
  salveTurns: number;
  shadeTurns: number;
  hitFlash: number;
  aiState: 'idle' | 'hunting';
  lastSeenPlayer: { x: number; y: number } | null;
}

export interface LogEntry {
  id: number;
  turn: number;
  text: string;
  tone: LogTone;
}

export type TobAudioCue =
  | 'step'
  | 'hit'
  | 'crit'
  | 'miss'
  | 'clang'
  | 'hurt'
  | 'kill'
  | 'pickup'
  | 'drink'
  | 'stairs'
  | 'death'
  | 'mutation'
  | 'sever'
  | 'fire';

export interface CachedZone {
  zoneName: string;
  biomeTint: string;
  tiles: TileCell[];
  explored: Uint8Array;
  enemies: TobActor[];
  groundItems: TobItem[];
  playerX: number;
  playerY: number;
}

export interface TobGameState {
  seed: string;
  rngState: number;
  turn: number;
  viewMode: 'overworld' | 'local';
  overworld: OverworldTile[];
  zoneCache: Record<string, CachedZone>;
  owX: number;
  owY: number;
  isLost: boolean;
  lostTurns: number;
  depth: number; // 0 = Surface, 1+ = Subterranean Strata
  zoneName: string;
  biomeTint: string;
  factionRep: Record<FactionId, number>;
  activeTradeNpcId: string | null;
  tiles: TileCell[];
  visible: Uint8Array;
  explored: Uint8Array;
  player: TobActor;
  enemies: TobActor[];
  groundItems: TobItem[];
  logs: LogEntry[];
  nextId: number;
  gameOver: boolean;
  deathCause: string | null;
  pendingAudio: TobAudioCue[];
  recentPopups: Array<{ x: number; y: number; text: string; color: string }>;
}

// ============================================================================
// Seeded PRNG
// ============================================================================
export function hashSeed(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) || 0x9e3779b9;
}

export function nextRand(state: { rngState: number }): number {
  let t = (state.rngState = (state.rngState + 0x6d2b79f5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function randInt(state: { rngState: number }, min: number, max: number): number {
  return min + Math.floor(nextRand(state) * (max - min + 1));
}

export function pickOne<T>(state: { rngState: number }, list: readonly T[]): T {
  return list[Math.floor(nextRand(state) * list.length)];
}

export function idxOf(x: number, y: number): number {
  return y * MAP_W + x;
}

export function owIdxOf(x: number, y: number): number {
  return y * OW_W + x;
}

export function inBounds(x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < MAP_W && y < MAP_H;
}

export function isWalkableTile(kind: TileKind): boolean {
  return kind !== 'wall' && kind !== 'pillar';
}

export function isOpaqueTile(kind: TileKind): boolean {
  return kind === 'wall' || kind === 'pillar';
}

export function attrMod(score: number): number {
  return Math.floor((score - 16) / 2);
}

export function isHostileToPlayer(state: TobGameState, actor: TobActor): boolean {
  if (actor.isPlayer || actor.isFollower || actor.isMerchant) return false;
  return (state.factionRep[actor.faction] ?? -100) < 0;
}

// ============================================================================
// Body Parts Builder
// ============================================================================
export function buildBodyParts(hasMultipleArms: boolean): BodyPart[] {
  const parts: BodyPart[] = [
    { id: 'head', label: 'Head', slot: 'head', severable: false, severed: false, regrowTurns: 0, equipped: null },
    { id: 'face', label: 'Face', slot: 'face', severable: true, severed: false, regrowTurns: 0, equipped: null },
    { id: 'body', label: 'Body', slot: 'body', severable: false, severed: false, regrowTurns: 0, equipped: null },
    { id: 'back', label: 'Back', slot: 'back', severable: false, severed: false, regrowTurns: 0, equipped: null },
    { id: 'r_arm', label: 'Right Arm', slot: 'arm', severable: true, severed: false, regrowTurns: 0, equipped: null },
    { id: 'l_arm', label: 'Left Arm', slot: 'arm', severable: true, severed: false, regrowTurns: 0, equipped: null },
    { id: 'r_hand', label: 'Right Hand', slot: 'hand', severable: true, severed: false, regrowTurns: 0, equipped: null },
    { id: 'l_hand', label: 'Left Hand', slot: 'hand', severable: true, severed: false, regrowTurns: 0, equipped: null },
    { id: 'feet', label: 'Feet', slot: 'feet', severable: true, severed: false, regrowTurns: 0, equipped: null },
    { id: 'missile', label: 'Missile Weapon', slot: 'missile', severable: false, severed: false, regrowTurns: 0, equipped: null },
  ];
  if (hasMultipleArms) {
    parts.push(
      { id: 'r_arm_2', label: 'Lower Right Arm', slot: 'arm', severable: true, severed: false, regrowTurns: 0, equipped: null },
      { id: 'l_arm_2', label: 'Lower Left Arm', slot: 'arm', severable: true, severed: false, regrowTurns: 0, equipped: null },
      { id: 'r_hand_2', label: 'Lower Right Hand', slot: 'hand', severable: true, severed: false, regrowTurns: 0, equipped: null },
      { id: 'l_hand_2', label: 'Lower Left Hand', slot: 'hand', severable: true, severed: false, regrowTurns: 0, equipped: null }
    );
  }
  return parts;
}

// ============================================================================
// Item & Enemy Templates
// ============================================================================
interface ItemTemplate {
  name: string;
  kind: TobItem['kind'];
  slot?: BodyPartSlot;
  glyph: string;
  color: string;
  spriteSlug?: string;
  diceCount?: number;
  diceSides?: number;
  dmgBonus?: number;
  basePV?: number;
  maxPV?: number;
  hitBonus?: number;
  canDismember?: boolean;
  av?: number;
  dv?: number;
  healHp?: number;
  waterDrams?: number;
  isRanged?: boolean;
  tonicKind?: 'salve' | 'ubernostrum' | 'shade';
  valueDrams: number;
  minDepth: number;
  description: string;
}

const ITEM_TEMPLATES: ItemTemplate[] = [
  {
    name: 'Bronze Dagger',
    kind: 'weapon',
    slot: 'hand',
    glyph: '/',
    color: '#d97706',
    diceCount: 1,
    diceSides: 4,
    basePV: 4,
    maxPV: 6,
    hitBonus: 1,
    valueDrams: 8,
    minDepth: 0,
    description: 'Light bronze blade. Quick to land, modest penetration.',
  },
  {
    name: 'Iron Short Sword',
    kind: 'weapon',
    slot: 'hand',
    glyph: '/',
    color: '#cbd5e1',
    diceCount: 1,
    diceSides: 6,
    basePV: 5,
    maxPV: 7,
    valueDrams: 14,
    minDepth: 0,
    description: 'Reliable forged iron edge. Balanced AV penetration.',
  },
  {
    name: 'Bone Cleaver',
    kind: 'weapon',
    slot: 'hand',
    glyph: ')',
    color: '#f5e6c8',
    diceCount: 1,
    diceSides: 8,
    basePV: 5,
    maxPV: 8,
    canDismember: true,
    valueDrams: 18,
    minDepth: 0,
    description: 'Jagged ossuary axe. Can sever limbs on crits or heavy penetrations.',
  },
  {
    name: 'Carbide Longblade',
    kind: 'weapon',
    slot: 'hand',
    glyph: '/',
    color: '#38bdf8',
    diceCount: 1,
    diceSides: 8,
    dmgBonus: 1,
    basePV: 7,
    maxPV: 10,
    hitBonus: 1,
    valueDrams: 34,
    minDepth: 1,
    description: 'Blue-sheen carbide edge capable of piercing heavy carapace.',
  },
  {
    name: 'Folded Carbide Battleaxe',
    kind: 'weapon',
    slot: 'hand',
    glyph: ')',
    color: '#22d3ee',
    diceCount: 2,
    diceSides: 6,
    basePV: 8,
    maxPV: 11,
    canDismember: true,
    valueDrams: 48,
    minDepth: 2,
    description: 'Heavy mono-edged war axe built to cleave bone and sever limbs.',
  },
  {
    name: 'Buckler of Ribs',
    kind: 'armor',
    slot: 'arm',
    glyph: '[',
    color: '#e6d5a7',
    av: 1,
    dv: 1,
    valueDrams: 12,
    minDepth: 0,
    description: 'Bound ribcage buckler strapped to the forearm. +1 AV, +1 DV.',
  },
  {
    name: 'Salt-Cured Leather',
    kind: 'armor',
    slot: 'body',
    glyph: '[',
    color: '#b45309',
    av: 2,
    dv: 0,
    valueDrams: 16,
    minDepth: 0,
    description: 'Stiff hide vest cured in brine. +2 AV.',
  },
  {
    name: 'Chitin Carapace',
    kind: 'armor',
    slot: 'body',
    glyph: '[',
    color: '#a3e635',
    av: 4,
    dv: -1,
    valueDrams: 32,
    minDepth: 1,
    description: 'Layered insectoid plates. +4 AV, -1 DV.',
  },
  {
    name: 'Skullcap Helm',
    kind: 'armor',
    slot: 'head',
    glyph: '^',
    color: '#94a3b8',
    av: 1,
    dv: 0,
    valueDrams: 14,
    minDepth: 0,
    description: 'Riveted iron dome. +1 AV.',
  },
  {
    name: 'Bone Visor',
    kind: 'armor',
    slot: 'face',
    glyph: '"',
    color: '#f1f5f9',
    av: 1,
    dv: 0,
    valueDrams: 16,
    minDepth: 0,
    description: 'Carved marrow mask shielding the face. +1 AV.',
  },
  {
    name: 'Woven Ash Cloak',
    kind: 'armor',
    slot: 'back',
    glyph: '(',
    color: '#a78bfa',
    av: 0,
    dv: 2,
    valueDrams: 20,
    minDepth: 0,
    description: 'Billowing cinder-cloth mantle. +2 DV.',
  },
  {
    name: 'Stalker Wraps',
    kind: 'armor',
    slot: 'feet',
    glyph: ']',
    color: '#a8a29e',
    av: 0,
    dv: 2,
    valueDrams: 15,
    minDepth: 0,
    description: 'Silent woven boots for slick cave stone. +2 DV.',
  },
  {
    name: 'Short Bow',
    kind: 'weapon',
    slot: 'missile',
    glyph: '}',
    color: '#d97706',
    isRanged: true,
    diceCount: 1,
    diceSides: 6,
    basePV: 5,
    maxPV: 7,
    hitBonus: 1,
    valueDrams: 16,
    minDepth: 0,
    description: 'Recurve salt-wood bow. Fires arrows at any visible foe ([X] Fire).',
  },
  {
    name: 'Issachar Rifle',
    kind: 'weapon',
    slot: 'missile',
    glyph: '}',
    color: '#cbd5e1',
    isRanged: true,
    diceCount: 1,
    diceSides: 10,
    basePV: 7,
    maxPV: 9,
    hitBonus: 2,
    valueDrams: 36,
    minDepth: 1,
    description: 'Long-barreled slug rifle. High penetration at range ([X] Fire).',
  },
  {
    name: 'Laser Pistol',
    kind: 'weapon',
    slot: 'missile',
    glyph: '}',
    color: '#38bdf8',
    isRanged: true,
    diceCount: 2,
    diceSides: 6,
    basePV: 8,
    maxPV: 10,
    hitBonus: 2,
    valueDrams: 52,
    minDepth: 2,
    description: 'Ancient beam sidearm. Punctures heavy armor ([X] Fire).',
  },
  {
    name: 'Salve Injector',
    kind: 'consumable',
    glyph: '!',
    color: '#22c55e',
    tonicKind: 'salve',
    healHp: 8,
    valueDrams: 16,
    minDepth: 0,
    description: 'Medical tonic: heals 8 HP immediately + 3 HP/turn for 4 turns.',
  },
  {
    name: 'Ubernostrum Injector',
    kind: 'consumable',
    glyph: '!',
    color: '#f472b6',
    tonicKind: 'ubernostrum',
    healHp: 10,
    valueDrams: 38,
    minDepth: 0,
    description: 'Rare regenerative tonic: heals 10 HP and instantly regrows a severed limb.',
  },
  {
    name: 'Shade Oil Injector',
    kind: 'consumable',
    glyph: '!',
    color: '#a78bfa',
    tonicKind: 'shade',
    valueDrams: 26,
    minDepth: 1,
    description: 'Phase tonic: +10 DV and acid/bleed immunity for 6 turns.',
  },
  {
    name: 'Witchwood Bark',
    kind: 'consumable',
    glyph: '!',
    color: '#4ade80',
    healHp: 14,
    valueDrams: 10,
    minDepth: 0,
    description: 'Bitter restorative strip. Chewing recovers 14 HP.',
  },
  {
    name: 'Canteen (Fresh Water)',
    kind: 'waterskin',
    glyph: '~',
    color: '#38bdf8',
    waterDrams: 16,
    valueDrams: 16,
    minDepth: 0,
    description: 'Sealed vessel holding 16 drams of clean water.',
  },
];

interface EnemyTemplate {
  name: string;
  faction: FactionId;
  spriteSlug: string;
  glyph: string;
  color: string;
  minDepth: number;
  maxDepth: number;
  hp: number;
  av: number;
  dv: number;
  quickness: number;
  str: number;
  agi: number;
  xp: number;
  weaponName: string;
  diceCount: number;
  diceSides: number;
  basePV: number;
  maxPV: number;
  canDismember?: boolean;
}

const ENEMY_TEMPLATES: EnemyTemplate[] = [
  {
    name: 'Cave Rat',
    faction: 'beasts',
    spriteSlug: 'fieldmice',
    glyph: 'r',
    color: '#d6c3a5',
    minDepth: 0,
    maxDepth: 2,
    hp: 9,
    av: 1,
    dv: 7,
    quickness: 105,
    str: 13,
    agi: 17,
    xp: 18,
    weaponName: 'gnawing incisors',
    diceCount: 1,
    diceSides: 3,
    basePV: 3,
    maxPV: 4,
  },
  {
    name: 'Worker Ant',
    faction: 'hive',
    spriteSlug: 'workerant',
    glyph: 'a',
    color: '#f59e0b',
    minDepth: 0,
    maxDepth: 3,
    hp: 13,
    av: 3,
    dv: 6,
    quickness: 95,
    str: 16,
    agi: 15,
    xp: 26,
    weaponName: 'mandibles',
    diceCount: 1,
    diceSides: 4,
    basePV: 4,
    maxPV: 6,
  },
  {
    name: 'Skeletal Thrall',
    faction: 'undead',
    spriteSlug: 'skeleton',
    glyph: 's',
    color: '#e2e8f0',
    minDepth: 0,
    maxDepth: 4,
    hp: 15,
    av: 2,
    dv: 6,
    quickness: 90,
    str: 16,
    agi: 14,
    xp: 32,
    weaponName: 'rusted cleaver',
    diceCount: 1,
    diceSides: 5,
    basePV: 4,
    maxPV: 6,
    canDismember: true,
  },
  {
    name: 'Salt Coyote',
    faction: 'beasts',
    spriteSlug: 'coyote',
    glyph: 'd',
    color: '#fbbf24',
    minDepth: 0,
    maxDepth: 4,
    hp: 18,
    av: 2,
    dv: 8,
    quickness: 110,
    str: 17,
    agi: 18,
    xp: 38,
    weaponName: 'snapping jaws',
    diceCount: 1,
    diceSides: 5,
    basePV: 5,
    maxPV: 7,
  },
  {
    name: 'Cave Scorpion',
    faction: 'hive',
    spriteSlug: 'scorpion',
    glyph: 'x',
    color: '#a3e635',
    minDepth: 1,
    maxDepth: 6,
    hp: 24,
    av: 5,
    dv: 7,
    quickness: 100,
    str: 18,
    agi: 16,
    xp: 54,
    weaponName: 'barbed stinger',
    diceCount: 1,
    diceSides: 6,
    basePV: 6,
    maxPV: 8,
  },
  {
    name: 'Ossuary Hound',
    faction: 'undead',
    spriteSlug: 'skeletoncanine',
    glyph: 'h',
    color: '#cbd5e1',
    minDepth: 1,
    maxDepth: 6,
    hp: 26,
    av: 3,
    dv: 9,
    quickness: 115,
    str: 18,
    agi: 19,
    xp: 60,
    weaponName: 'bone fangs',
    diceCount: 1,
    diceSides: 6,
    basePV: 6,
    maxPV: 8,
  },
  {
    name: 'Zealot Acolyte',
    faction: 'zealots',
    spriteSlug: 'blackgoat',
    glyph: 'Z',
    color: '#f87171',
    minDepth: 1,
    maxDepth: 99,
    hp: 28,
    av: 4,
    dv: 7,
    quickness: 100,
    str: 18,
    agi: 16,
    xp: 72,
    weaponName: 'ritual censer',
    diceCount: 1,
    diceSides: 7,
    basePV: 6,
    maxPV: 9,
  },
  {
    name: 'Mantis Stalker',
    faction: 'hive',
    spriteSlug: 'mantis',
    glyph: 'M',
    color: '#4ade80',
    minDepth: 2,
    maxDepth: 99,
    hp: 34,
    av: 4,
    dv: 10,
    quickness: 120,
    str: 20,
    agi: 20,
    xp: 95,
    weaponName: 'scythe forearms',
    diceCount: 1,
    diceSides: 8,
    basePV: 7,
    maxPV: 10,
    canDismember: true,
  },
  {
    name: 'Red Stray',
    faction: 'beasts',
    spriteSlug: 'redstray',
    glyph: 'W',
    color: '#ef4444',
    minDepth: 2,
    maxDepth: 99,
    hp: 40,
    av: 5,
    dv: 8,
    quickness: 108,
    str: 21,
    agi: 18,
    xp: 110,
    weaponName: 'crimson claws',
    diceCount: 2,
    diceSides: 5,
    basePV: 7,
    maxPV: 10,
  },
  {
    name: 'Strata Amalgam',
    faction: 'undead',
    spriteSlug: 'amalgam',
    glyph: 'A',
    color: '#c084fc',
    minDepth: 3,
    maxDepth: 99,
    hp: 58,
    av: 7,
    dv: 6,
    quickness: 92,
    str: 23,
    agi: 14,
    xp: 165,
    weaponName: 'fused bone maul',
    diceCount: 2,
    diceSides: 7,
    basePV: 8,
    maxPV: 12,
    canDismember: true,
  },
];

const BIOME_META: Record<OverworldBiome, { name: string; glyph: string; color: string }> = {
  salt_dunes: { name: 'Salt Dunes', glyph: '~', color: '#e6d5a7' },
  bone_jungle: { name: 'Bone Jungle', glyph: 'T', color: '#86efac' },
  kiln_ruins: { name: 'Kiln Ruins', glyph: 'Π', color: '#fca5a5' },
  fungal_marshes: { name: 'Fungal Marshes', glyph: '"', color: '#c084fc' },
  mountains: { name: 'Spindle Mountains', glyph: '^', color: '#cbd5e1' },
  river: { name: 'Salt River', glyph: '≈', color: '#38bdf8' },
  settlement: { name: 'Oakhaven Cistern', glyph: '♦', color: '#38bdf8' },
};

// ============================================================================
// Derived Combat Stats
// ============================================================================
export function getPlayerFovRadius(player: TobActor): number {
  return player.cybernetic === 'night_vision' ? 13 : 9;
}

export function getActorAV(actor: TobActor): number {
  let av = actor.baseAV;
  if (actor.mutations.includes('carapace')) av += 3;
  for (const part of actor.bodyParts) {
    if (!part.severed && part.equipped?.av) {
      av += part.equipped.av;
    }
  }
  return av;
}

export function getActorDV(actor: TobActor): number {
  let dv = actor.baseDV + attrMod(actor.attrs.agi) + (actor.shadeTurns > 0 ? 10 : 0);
  for (const part of actor.bodyParts) {
    if (!part.severed && part.equipped?.dv) {
      dv += part.equipped.dv;
    }
  }
  return Math.max(1, dv);
}

export interface WeaponProfile {
  name: string;
  diceCount: number;
  diceSides: number;
  dmgBonus: number;
  pv: number;
  hitBonus: number;
  canDismember: boolean;
}

export function getActorWeapons(actor: TobActor): WeaponProfile[] {
  const strBonus = attrMod(actor.attrs.str);
  const carbideBonus = actor.cybernetic === 'carbide_hand_bones' ? 2 : 0;
  const weapons: WeaponProfile[] = [];

  for (const part of actor.bodyParts) {
    if (part.severed || part.slot !== 'hand') continue;
    const eq = part.equipped;
    if (eq && eq.kind === 'weapon') {
      const basePV = (eq.basePV ?? 4) + carbideBonus;
      const maxPV = (eq.maxPV ?? basePV + 2) + carbideBonus;
      weapons.push({
        name: eq.name,
        diceCount: eq.diceCount ?? 1,
        diceSides: eq.diceSides ?? 4,
        dmgBonus: eq.dmgBonus ?? 0,
        pv: Math.max(1, Math.min(maxPV, basePV + strBonus)),
        hitBonus: eq.hitBonus ?? 0,
        canDismember: Boolean(eq.canDismember),
      });
    }
  }

  if (weapons.length === 0) {
    if (actor.cybernetic === 'carbide_hand_bones') {
      weapons.push({
        name: 'carbide fists',
        diceCount: 1,
        diceSides: 8,
        dmgBonus: 1,
        pv: Math.max(1, Math.min(10, 7 + strBonus)),
        hitBonus: 1,
        canDismember: false,
      });
    } else {
      const nw = actor.naturalWeapon;
      weapons.push({
        name: nw.name,
        diceCount: nw.diceCount,
        diceSides: nw.diceSides,
        dmgBonus: 0,
        pv: Math.max(1, Math.min(nw.maxPV, nw.basePV + strBonus)),
        hitBonus: 0,
        canDismember: nw.name.includes('cleaver') || nw.name.includes('scythe') || nw.name.includes('maul'),
      });
    }
  }

  if (actor.mutations.includes('horns')) {
    const head = actor.bodyParts.find((bp) => bp.slot === 'head');
    if (!head || !head.severed) {
      weapons.push({
        name: 'jagged horns',
        diceCount: 1,
        diceSides: 6,
        dmgBonus: 0,
        pv: Math.max(1, Math.min(9, 6 + strBonus)),
        hitBonus: 0,
        canDismember: false,
      });
    }
  }

  return weapons;
}

export function getActorWeapon(actor: TobActor): WeaponProfile {
  return getActorWeapons(actor)[0];
}

// ============================================================================
// Recursive Shadowcasting FOV
// ============================================================================
const OCTANT_TRANSFORMS: readonly [number, number, number, number][] = [
  [1, 0, 0, 1],
  [0, 1, 1, 0],
  [0, -1, 1, 0],
  [-1, 0, 0, 1],
  [-1, 0, 0, -1],
  [0, -1, -1, 0],
  [0, 1, -1, 0],
  [1, 0, 0, -1],
];

export function computeFov(
  tiles: TileCell[],
  originX: number,
  originY: number,
  radius: number,
  visible: Uint8Array,
  explored: Uint8Array
): void {
  visible.fill(0);
  if (inBounds(originX, originY)) {
    const oIdx = idxOf(originX, originY);
    visible[oIdx] = 1;
    explored[oIdx] = 1;
  }

  const r2 = radius * radius;

  const castLight = (
    row: number,
    startSlope: number,
    endSlope: number,
    xx: number,
    xy: number,
    yx: number,
    yy: number
  ) => {
    if (startSlope < endSlope) return;
    let nextStart = startSlope;

    for (let j = row; j <= radius; j++) {
      let dx = -j - 1;
      const dy = -j;
      let blocked = false;

      while (dx <= 0) {
        dx += 1;
        const mapX = originX + dx * xx + dy * xy;
        const mapY = originY + dx * yx + dy * yy;
        const lSlope = (dx - 0.5) / (dy + 0.5);
        const rSlope = (dx + 0.5) / (dy - 0.5);

        if (startSlope < rSlope) continue;
        if (endSlope > lSlope) break;

        if (inBounds(mapX, mapY)) {
          if (dx * dx + dy * dy <= r2) {
            const i = idxOf(mapX, mapY);
            visible[i] = 1;
            explored[i] = 1;
          }

          const opaque = isOpaqueTile(tiles[idxOf(mapX, mapY)].kind);
          if (blocked) {
            if (opaque) {
              nextStart = rSlope;
            } else {
              blocked = false;
              startSlope = nextStart;
            }
          } else if (opaque && j < radius) {
            blocked = true;
            castLight(j + 1, startSlope, lSlope, xx, xy, yx, yy);
            nextStart = rSlope;
          }
        }
      }
      if (blocked) break;
    }
  };

  for (const [xx, xy, yx, yy] of OCTANT_TRANSFORMS) {
    castLight(1, 1.0, 0.0, xx, xy, yx, yy);
  }
}

// ============================================================================
// 7x7 Overworld Generator
// ============================================================================
function generateOverworld(rng: { rngState: number }): OverworldTile[] {
  const tiles: OverworldTile[] = [];
  const riverX = new Int32Array(OW_H);
  let rx = 16 + randInt(rng, -2, 2);
  for (let y = 0; y < OW_H; y++) {
    riverX[y] = rx;
    rx = Math.max(10, Math.min(26, rx + randInt(rng, -1, 1)));
  }

  const lakeCx = 32;
  const lakeCy = 18;

  for (let y = 0; y < OW_H; y++) {
    for (let x = 0; x < OW_W; x++) {
      let biome: OverworldBiome;
      let customName: string | null = null;

      // 3 Named Settlements
      if (x === 18 && y === 12) {
        biome = 'settlement';
        customName = 'Oakhaven Cistern';
      } else if (x === 7 && y === 17) {
        biome = 'settlement';
        customName = 'Salt-Well Outpost';
      } else if (x === 31 && y === 6) {
        biome = 'settlement';
        customName = 'Spindle Bazaar';
      } else {
        // Southeastern Salt Lake
        const lakeDist = Math.hypot((x - lakeCx) * 0.85, (y - lakeCy) * 1.15);
        // Winding River
        const onRiver = Math.abs(x - riverX[y]) <= (y > 14 && y < 20 ? 1 : 0);

        if (lakeDist < 3.6 || onRiver) {
          biome = 'river';
          customName = lakeDist < 3.6 ? 'Brine Mere' : 'Salt River';
        } else if (y <= 2 + (x % 3 === 0 ? 1 : 0) || (x > 24 && y < 6 && nextRand(rng) < 0.55)) {
          biome = 'mountains';
        } else if (x < 9 + Math.floor(Math.sin(y * 0.4) * 2)) {
          biome = 'salt_dunes';
        } else if (x > 28 + Math.floor(Math.cos(y * 0.35) * 2)) {
          biome = 'fungal_marshes';
        } else {
          // Central basin: Bone Jungle with pockets of Kiln Ruins
          const ruinNoise = Math.sin(x * 0.55) * Math.cos(y * 0.55) + (nextRand(rng) - 0.5) * 0.6;
          biome = ruinNoise > 0.35 ? 'kiln_ruins' : 'bone_jungle';
        }
      }

      const meta = BIOME_META[biome];
      tiles.push({
        x,
        y,
        biome,
        name: customName || meta.name,
        glyph: meta.glyph,
        color: meta.color,
        visited: Math.hypot(x - 18, y - 12) <= 2.2,
      });
    }
  }
  return tiles;
}

// ============================================================================
// Procedural Zone / Stratum Generator
// ============================================================================
function generateStratumMap(
  rng: { rngState: number },
  depth: number,
  biome: OverworldBiome
): {
  tiles: TileCell[];
  spawn: { x: number; y: number };
  stairsDown: { x: number; y: number };
  stairsUp: { x: number; y: number } | null;
  floorCoords: Array<{ x: number; y: number }>;
} {
  let solid = new Uint8Array(MAP_W * MAP_H);
  const wallDensity =
    depth === 0 && biome === 'settlement'
      ? 0.14
      : depth === 0 && biome === 'salt_dunes'
        ? 0.28
        : depth === 0 && biome === 'mountains'
          ? 0.52
          : 0.45;

  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const border = x === 0 || y === 0 || x === MAP_W - 1 || y === MAP_H - 1;
      solid[idxOf(x, y)] = border ? 1 : nextRand(rng) < wallDensity ? 1 : 0;
    }
  }

  for (let pass = 0; pass < 4; pass++) {
    const next = new Uint8Array(MAP_W * MAP_H);
    for (let y = 0; y < MAP_H; y++) {
      for (let x = 0; x < MAP_W; x++) {
        if (x === 0 || y === 0 || x === MAP_W - 1 || y === MAP_H - 1) {
          next[idxOf(x, y)] = 1;
          continue;
        }
        let walls = 0;
        for (let oy = -1; oy <= 1; oy++) {
          for (let ox = -1; ox <= 1; ox++) {
            if (ox === 0 && oy === 0) continue;
            if (solid[idxOf(x + ox, y + oy)]) walls++;
          }
        }
        next[idxOf(x, y)] = walls >= 5 || (walls === 4 && solid[idxOf(x, y)]) ? 1 : 0;
      }
    }
    solid = next;
  }

  const chamberCount = depth === 0 && biome === 'settlement' ? 5 : randInt(rng, 3, 4);
  for (let c = 0; c < chamberCount; c++) {
    const rw = randInt(rng, 5, 9);
    const rh = randInt(rng, 4, 6);
    const rx = randInt(rng, 2, MAP_W - rw - 3);
    const ry = randInt(rng, 2, MAP_H - rh - 3);
    for (let y = ry; y < ry + rh; y++) {
      for (let x = rx; x < rx + rw; x++) {
        solid[idxOf(x, y)] = 0;
      }
    }
  }

  const comp = new Int32Array(MAP_W * MAP_H).fill(-1);
  const regions: Array<Array<{ x: number; y: number }>> = [];

  for (let y = 1; y < MAP_H - 1; y++) {
    for (let x = 1; x < MAP_W - 1; x++) {
      const startIdx = idxOf(x, y);
      if (solid[startIdx] || comp[startIdx] !== -1) continue;
      const cid = regions.length;
      const cells: Array<{ x: number; y: number }> = [];
      const queue: Array<{ x: number; y: number }> = [{ x, y }];
      comp[startIdx] = cid;
      while (queue.length > 0) {
        const cur = queue.shift()!;
        cells.push(cur);
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const nx = cur.x + dx;
          const ny = cur.y + dy;
          if (nx <= 0 || ny <= 0 || nx >= MAP_W - 1 || ny >= MAP_H - 1) continue;
          const ni = idxOf(nx, ny);
          if (!solid[ni] && comp[ni] === -1) {
            comp[ni] = cid;
            queue.push({ x: nx, y: ny });
          }
        }
      }
      regions.push(cells);
    }
  }

  regions.sort((a, b) => b.length - a.length);
  if (regions.length > 1) {
    const main = regions[0];
    for (let r = 1; r < regions.length; r++) {
      const src = pickOne(rng, regions[r]);
      const dst = pickOne(rng, main);
      let cx = src.x;
      let cy = src.y;
      while (cx !== dst.x) {
        solid[idxOf(cx, cy)] = 0;
        cx += cx < dst.x ? 1 : -1;
      }
      while (cy !== dst.y) {
        solid[idxOf(cx, cy)] = 0;
        cy += cy < dst.y ? 1 : -1;
      }
    }
  }

  const tiles: TileCell[] = new Array(MAP_W * MAP_H);
  const floorCoords: Array<{ x: number; y: number }> = [];

  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const i = idxOf(x, y);
      if (solid[i]) {
        tiles[i] = { kind: 'wall', liquid: null, glyphVariant: randInt(rng, 0, 3) };
      } else {
        const roll = nextRand(rng);
        const kind: TileKind = roll < 0.08 ? 'rubble' : 'floor';
        let liquid: LiquidPool | null = null;
        const puddleChance = biome === 'river' ? 0.14 : biome === 'fungal_marshes' ? 0.07 : 0.035;
        if (roll >= 0.08 && roll < 0.08 + puddleChance) {
          const lRoll = nextRand(rng);
          const lKind: LiquidKind =
            biome === 'settlement'
              ? 'water'
              : lRoll < 0.55
                ? 'water'
                : lRoll < 0.78
                  ? 'blood'
                  : lRoll < 0.9
                    ? 'oil'
                    : 'acid';
          liquid = { kind: lKind, drams: randInt(rng, 5, 16) };
        }
        tiles[i] = { kind, liquid, glyphVariant: randInt(rng, 0, 3) };
        floorCoords.push({ x, y });
      }
    }
  }

  if (floorCoords.length < 10) {
    for (let y = 8; y <= 16; y++) {
      for (let x = 10; x <= 30; x++) {
        tiles[idxOf(x, y)] = { kind: 'floor', liquid: null, glyphVariant: 0 };
        floorCoords.push({ x, y });
      }
    }
  }

  const spawn = pickOne(rng, floorCoords);
  let stairsDown = floorCoords[0];
  let bestDist = -1;
  for (const pt of floorCoords) {
    const d = Math.hypot(pt.x - spawn.x, pt.y - spawn.y);
    if (d > bestDist) {
      bestDist = d;
      stairsDown = pt;
    }
  }
  tiles[idxOf(stairsDown.x, stairsDown.y)].kind = 'stairs_down';
  tiles[idxOf(stairsDown.x, stairsDown.y)].liquid = null;

  const stairsUp = { x: spawn.x, y: spawn.y };
  tiles[idxOf(spawn.x, spawn.y)].kind = 'stairs_up';
  tiles[idxOf(spawn.x, spawn.y)].liquid = null;

  return { tiles, spawn, stairsDown, stairsUp, floorCoords };
}

// ============================================================================
// Game Initialization & Zone Population
// ============================================================================
function createItemFromTemplate(
  state: { nextId: number },
  tpl: ItemTemplate,
  x?: number,
  y?: number
): TobItem {
  return {
    id: `item-${state.nextId++}`,
    name: tpl.name,
    kind: tpl.kind,
    slot: tpl.slot,
    glyph: tpl.glyph,
    color: tpl.color,
    spriteSlug: tpl.spriteSlug,
    diceCount: tpl.diceCount,
    diceSides: tpl.diceSides,
    dmgBonus: tpl.dmgBonus,
    basePV: tpl.basePV,
    maxPV: tpl.maxPV,
    hitBonus: tpl.hitBonus,
    canDismember: tpl.canDismember,
    av: tpl.av,
    dv: tpl.dv,
    healHp: tpl.healHp,
    waterDrams: tpl.waterDrams,
    isRanged: tpl.isRanged,
    tonicKind: tpl.tonicKind,
    valueDrams: tpl.valueDrams,
    description: tpl.description,
    x,
    y,
  };
}

function createMerchantActor(
  state: TobGameState,
  x: number,
  y: number,
  name: string
): TobActor {
  const stock: TobItem[] = [];
  const pool = ITEM_TEMPLATES.filter((it) => it.minDepth <= state.depth + 1 && it.kind !== 'waterskin');
  for (let i = 0; i < 6; i++) {
    stock.push(createItemFromTemplate(state, pickOne(state, pool)));
  }
  return {
    id: `merchant-${state.nextId++}`,
    name,
    isPlayer: false,
    isMerchant: true,
    waterRitualDone: false,
    shopStock: stock,
    faction: 'merchants',
    mutations: [],
    cybernetic: null,
    abilities: [],
    bodyParts: buildBodyParts(false),
    x,
    y,
    hp: 45,
    maxHp: 45,
    attrs: { str: 16, agi: 16, tou: 18, int: 18, wil: 18, ego: 20 },
    baseAV: 4,
    baseDV: 8,
    quickness: 100,
    energy: 0,
    level: 3,
    xp: 0,
    xpReward: 40,
    glyph: 'D',
    color: '#38bdf8',
    spriteSlug: 'dromedary',
    naturalWeapon: {
      name: 'caravan staff',
      diceCount: 1,
      diceSides: 6,
      basePV: 5,
      maxPV: 7,
    },
    inventory: [],
    waterDrams: 120,
    thirst: 0,
    bleedTurns: 0,
    ammo: 12,
    sprintTurns: 0,
    sprintCooldown: 0,
    salveTurns: 0,
    shadeTurns: 0,
    hitFlash: 0,
    aiState: 'idle',
    lastSeenPlayer: null,
  };
}

function populateStratum(
  state: TobGameState,
  floorCoords: Array<{ x: number; y: number }>,
  spawn: { x: number; y: number },
  biome: OverworldBiome
): void {
  const occupied = new Set<number>([idxOf(spawn.x, spawn.y)]);
  const existingFollowers = state.enemies.filter((e) => e.isFollower);
  state.enemies = [];
  state.groundItems = [];

  for (const f of existingFollowers) {
    const adj = floorCoords.find(
      (pt) => !occupied.has(idxOf(pt.x, pt.y)) && Math.hypot(pt.x - spawn.x, pt.y - spawn.y) <= 3
    );
    if (adj) {
      occupied.add(idxOf(adj.x, adj.y));
      state.enemies.push({ ...f, x: adj.x, y: adj.y });
    }
  }

  // Settlement surface: safe oasis with 2 Water Guild merchants
  if (state.depth === 0 && biome === 'settlement') {
    const merchantNames = ['Dromader Water-Keeper', 'Cistern Factor'];
    for (const mName of merchantNames) {
      const pt = floorCoords.find(
        (c) => !occupied.has(idxOf(c.x, c.y)) && Math.hypot(c.x - spawn.x, c.y - spawn.y) >= 3 && Math.hypot(c.x - spawn.x, c.y - spawn.y) <= 9
      );
      if (pt) {
        occupied.add(idxOf(pt.x, pt.y));
        state.enemies.push(createMerchantActor(state, pt.x, pt.y, mName));
      }
    }
    // Scatter a couple of fresh water canteens in town
    for (let i = 0; i < 2; i++) {
      const pt = pickOne(state, floorCoords);
      state.groundItems.push(createItemFromTemplate(state, ITEM_TEMPLATES[13], pt.x, pt.y));
    }
    return;
  }

  // Occasional wandering merchant in subterranean strata
  if (state.depth >= 1 && nextRand(state) < 0.35) {
    const pt = pickOne(state, floorCoords);
    if (!occupied.has(idxOf(pt.x, pt.y))) {
      occupied.add(idxOf(pt.x, pt.y));
      state.enemies.push(createMerchantActor(state, pt.x, pt.y, 'Wandering Salt Peddler'));
    }
  }

  const eligibleEnemies = ENEMY_TEMPLATES.filter(
    (e) => state.depth >= e.minDepth && state.depth <= e.maxDepth
  );
  const pool = eligibleEnemies.length > 0 ? eligibleEnemies : ENEMY_TEMPLATES;
  const enemyCount = Math.min(18, 6 + state.depth * 2);

  for (let i = 0; i < enemyCount; i++) {
    let placed = false;
    for (let tries = 0; tries < 30 && !placed; tries++) {
      const pt = pickOne(state, floorCoords);
      const dist = Math.hypot(pt.x - spawn.x, pt.y - spawn.y);
      const ti = idxOf(pt.x, pt.y);
      if (dist < 5 || occupied.has(ti)) continue;
      occupied.add(ti);
      const tpl = pickOne(state, pool);
      const depthScale = Math.max(0, state.depth - tpl.minDepth);
      const maxHp = tpl.hp + depthScale * 4;
      state.enemies.push({
        id: `enemy-${state.nextId++}`,
        name: tpl.name,
        isPlayer: false,
        isFollower: false,
        faction: tpl.faction,
        mutations: [],
        cybernetic: null,
        abilities: [],
        bodyParts: buildBodyParts(false),
        x: pt.x,
        y: pt.y,
        hp: maxHp,
        maxHp,
        attrs: { str: tpl.str, agi: tpl.agi, tou: 16, int: 12, wil: 14, ego: 12 },
        baseAV: tpl.av + Math.floor(depthScale / 2),
        baseDV: tpl.dv,
        quickness: tpl.quickness,
        energy: randInt(state, 0, 75),
        level: Math.max(1, state.depth),
        xp: 0,
        xpReward: tpl.xp + depthScale * 10,
        glyph: tpl.glyph,
        color: tpl.color,
        spriteSlug: tpl.spriteSlug,
        naturalWeapon: {
          name: tpl.weaponName,
          diceCount: tpl.diceCount,
          diceSides: tpl.diceSides,
          basePV: tpl.basePV + Math.floor(depthScale / 2),
          maxPV: tpl.maxPV + Math.floor(depthScale / 2),
        },
        inventory: [],
        waterDrams: randInt(state, 1, 5),
        thirst: 0,
        bleedTurns: 0,
        ammo: 0,
        sprintTurns: 0,
        sprintCooldown: 0,
        salveTurns: 0,
        shadeTurns: 0,
        hitFlash: 0,
        aiState: 'idle',
        lastSeenPlayer: null,
      });
      placed = true;
    }
  }

  const eligibleItems = ITEM_TEMPLATES.filter((it) => it.minDepth <= state.depth);
  const itemCount = randInt(state, 5, 8);
  for (let i = 0; i < itemCount; i++) {
    const pt = pickOne(state, floorCoords);
    const tpl = pickOne(state, eligibleItems);
    state.groundItems.push(createItemFromTemplate(state, tpl, pt.x, pt.y));
  }
}

export const DEFAULT_BUILD: CharacterBuildConfig = {
  name: 'Pilgrim of Tob',
  genotype: 'mutant',
  mutations: ['carapace', 'light_manipulation', 'regeneration'],
  cybernetic: null,
};

export function createInitialTobState(
  seed?: string,
  build: CharacterBuildConfig = DEFAULT_BUILD
): TobGameState {
  const actualSeed = seed || `TOB-${Date.now().toString(36).toUpperCase()}`;
  const rng = { rngState: hashSeed(actualSeed) };
  const overworld = generateOverworld(rng);
  const owX = 18;
  const owY = 12;
  const startTile = overworld[owIdxOf(owX, owY)];
  const depth = 0;
  const map = generateStratumMap(rng, depth, startTile.biome);

  const idGen = { nextId: 1 };
  const isTrueKin = build.genotype === 'truekin';
  const mutations = isTrueKin ? [] : build.mutations;
  const cybernetic = isTrueKin ? build.cybernetic : null;

  const baseAttrs: Attributes = isTrueKin
    ? { str: 20, agi: 20, tou: 20, int: 18, wil: 18, ego: 18 }
    : { str: 18, agi: 18, tou: 18, int: 16, wil: 16, ego: 18 };

  const bodyParts = buildBodyParts(mutations.includes('multiple_arms'));
  const starterWeapon = createItemFromTemplate(idGen, ITEM_TEMPLATES[2]); // Bone Cleaver
  const starterArmor = createItemFromTemplate(idGen, ITEM_TEMPLATES[6]); // Salt-Cured Leather
  const starterBowTpl = ITEM_TEMPLATES.find((t) => t.name === 'Short Bow')!;
  const starterSalveTpl = ITEM_TEMPLATES.find((t) => t.name === 'Salve Injector')!;
  const starterUberTpl = ITEM_TEMPLATES.find((t) => t.name === 'Ubernostrum Injector')!;
  const starterBow = createItemFromTemplate(idGen, starterBowTpl);
  const starterSalve = createItemFromTemplate(idGen, starterSalveTpl);
  const starterUber = createItemFromTemplate(idGen, starterUberTpl);

  const rHand = bodyParts.find((bp) => bp.id === 'r_hand');
  if (rHand) rHand.equipped = starterWeapon;
  const torso = bodyParts.find((bp) => bp.id === 'body');
  if (torso) torso.equipped = starterArmor;
  const missileSlot = bodyParts.find((bp) => bp.id === 'missile');
  if (missileSlot) missileSlot.equipped = starterBow;

  const abilities: ActiveAbilityState[] = mutations
    .filter((m) => MUTATION_DEFS[m].active)
    .map((m) => {
      const def = MUTATION_DEFS[m];
      return {
        id: m,
        cooldownLeft: 0,
        charges: def.maxCharges ?? 0,
        maxCharges: def.maxCharges ?? 0,
        rechargeCounter: 0,
      };
    });

  const maxHp =
    34 +
    attrMod(baseAttrs.tou) * 3 +
    (cybernetic === 'biodynamic_power_plant' ? 6 : 0);

  const player: TobActor = {
    id: 'player',
    name: build.name.trim() || 'Pilgrim of Tob',
    isPlayer: true,
    faction: 'player',
    genotype: build.genotype,
    mutations,
    cybernetic,
    abilities,
    bodyParts,
    x: map.spawn.x,
    y: map.spawn.y,
    hp: maxHp,
    maxHp,
    attrs: baseAttrs,
    baseAV: 0,
    baseDV: 6,
    quickness: cybernetic === 'biodynamic_power_plant' ? 115 : 100,
    energy: 100,
    level: 1,
    xp: 0,
    xpReward: 0,
    glyph: '@',
    color: '#fef08a',
    spriteSlug: 'stoat',
    naturalWeapon: {
      name: 'bare fists',
      diceCount: 1,
      diceSides: 3,
      basePV: 3,
      maxPV: 5,
    },
    inventory: [starterSalve, starterUber],
    waterDrams: 48,
    thirst: 0,
    bleedTurns: 0,
    ammo: 12,
    sprintTurns: 0,
    sprintCooldown: 0,
    salveTurns: 0,
    shadeTurns: 0,
    hitFlash: 0,
    aiState: 'idle',
    lastSeenPlayer: null,
  };

  const state: TobGameState = {
    seed: actualSeed,
    rngState: rng.rngState,
    turn: 1,
    viewMode: 'local',
    overworld,
    zoneCache: {},
    owX,
    owY,
    isLost: false,
    lostTurns: 0,
    depth,
    zoneName: `${startTile.name} (Surface)`,
    biomeTint: startTile.color,
    factionRep: {
      player: 500,
      merchants: 100,
      beasts: -150,
      hive: -150,
      undead: -200,
      zealots: -100,
    },
    activeTradeNpcId: null,
    tiles: map.tiles,
    visible: new Uint8Array(MAP_W * MAP_H),
    explored: new Uint8Array(MAP_W * MAP_H),
    player,
    enemies: [],
    groundItems: [],
    logs: [],
    nextId: idGen.nextId,
    gameOver: false,
    deathCause: null,
    pendingAudio: [],
    recentPopups: [],
  };

  populateStratum(state, map.floorCoords, map.spawn, startTile.biome);
  computeFov(
    state.tiles,
    player.x,
    player.y,
    getPlayerFovRadius(player),
    state.visible,
    state.explored
  );

  pushLog(state, `You arrive at ${startTile.name}. Bump a Water-Keeper to trade or share water, press > to descend, or < / M for the Overworld.`, 'system');
  return state;
}

export function pushLog(state: TobGameState, text: string, tone: LogTone = 'info'): void {
  state.logs.push({
    id: state.nextId++,
    turn: state.turn,
    text,
    tone,
  });
  if (state.logs.length > 140) {
    state.logs.splice(0, state.logs.length - 140);
  }
}

// ============================================================================
// Combat & Dismemberment
// ============================================================================
function rollExplodingD10Minus2(state: { rngState: number }): number {
  let total = 0;
  for (let guard = 0; guard < 8; guard++) {
    const r = randInt(state, 1, 10) - 2;
    total += r;
    if (r < 8) break;
  }
  return total;
}

function rollPenetrations(
  state: { rngState: number },
  pv: number,
  av: number
): number {
  let penetrations = 0;
  let currentPV = pv;
  for (let tier = 0; tier < 8; tier++) {
    let beats = 0;
    for (let k = 0; k < 3; k++) {
      const roll = currentPV + rollExplodingD10Minus2(state);
      if (roll > av) beats++;
    }
    if (beats === 0) break;
    penetrations++;
    if (beats < 3) break;
    currentPV -= 2;
  }
  return penetrations;
}

function attemptDismember(
  state: TobGameState,
  attacker: TobActor,
  defender: TobActor
): void {
  const intact = defender.bodyParts.filter((bp) => bp.severable && !bp.severed);
  if (intact.length === 0) return;

  const victimLimb = pickOne(state, intact);
  victimLimb.severed = true;
  victimLimb.regrowTurns = defender.mutations.includes('regeneration') ? 30 : 0;

  if (victimLimb.equipped) {
    const droppedEq: TobItem = { ...victimLimb.equipped, x: defender.x, y: defender.y };
    state.groundItems.push(droppedEq);
    victimLimb.equipped = null;
  }

  const limbItem: TobItem = {
    id: `limb-${state.nextId++}`,
    name: `${defender.name}'s Severed ${victimLimb.label}`,
    kind: 'limb',
    glyph: '%',
    color: '#ef4444',
    valueDrams: 3,
    description: `A freshly severed ${victimLimb.label.toLowerCase()} still slick with blood.`,
    x: defender.x,
    y: defender.y,
  };
  state.groundItems.push(limbItem);

  defender.bleedTurns = Math.max(defender.bleedTurns, 6);
  const cell = state.tiles[idxOf(defender.x, defender.y)];
  cell.liquid = { kind: 'blood', drams: (cell.liquid?.drams ?? 0) + randInt(state, 3, 6) };

  const atkName = attacker.isPlayer ? 'You' : `The ${attacker.name}`;
  const defPoss = defender.isPlayer ? 'your' : `the ${defender.name}'s`;
  pushLog(
    state,
    `DISMEMBERED! ${atkName} ${attacker.isPlayer ? 'sever' : 'severs'} ${defPoss} ${victimLimb.label}! It hits the stone!`,
    'damage'
  );
  state.recentPopups.push({
    x: defender.x,
    y: defender.y,
    text: `SEVERED ${victimLimb.label.toUpperCase()}!`,
    color: '#ef4444',
  });
  state.pendingAudio.push('sever');
}

function resolveSingleWeaponSwing(
  state: TobGameState,
  attacker: TobActor,
  defender: TobActor,
  weapon: WeaponProfile,
  isOffhand: boolean
): void {
  if (defender.hp <= 0) return;

  const agiMod = attrMod(attacker.attrs.agi);
  const targetDV = getActorDV(defender);
  const targetAV = getActorAV(defender);

  const d20 = randInt(state, 1, 20);
  const isCrit = d20 === 20;
  const isFumble = d20 === 1;
  const hitRoll = d20 + agiMod + weapon.hitBonus - (isOffhand ? 2 : 0);

  const atkName = attacker.isPlayer ? 'You' : `The ${attacker.name}`;
  const defName = defender.isPlayer ? 'you' : `the ${defender.name}`;

  if (isFumble || (!isCrit && hitRoll < targetDV)) {
    if (!isOffhand) {
      pushLog(
        state,
        `${atkName} ${attacker.isPlayer ? 'miss' : 'misses'} ${defName} (${hitRoll} vs DV ${targetDV}).`,
        'info'
      );
      state.recentPopups.push({ x: defender.x, y: defender.y, text: 'MISS', color: '#94a3b8' });
      state.pendingAudio.push('miss');
    }
    return;
  }

  const effectivePV = weapon.pv + (isCrit ? 2 : 0);
  let pens = rollPenetrations(state, effectivePV, targetAV);
  if (isCrit && pens === 0) pens = 1;

  if (pens === 0) {
    pushLog(
      state,
      `${atkName} ${attacker.isPlayer ? 'strike' : 'strikes'} ${defName}, failing to pierce AV ${targetAV}!`,
      'info'
    );
    state.recentPopups.push({ x: defender.x, y: defender.y, text: 'CLANG', color: '#cbd5e1' });
    state.pendingAudio.push('clang');
    return;
  }

  let totalDmg = 0;
  for (let p = 0; p < pens; p++) {
    for (let d = 0; d < weapon.diceCount; d++) {
      totalDmg += randInt(state, 1, weapon.diceSides);
    }
    totalDmg += weapon.dmgBonus;
  }
  totalDmg = Math.max(1, totalDmg);

  defender.hp -= totalDmg;
  defender.hitFlash = 1;

  if (pens >= 2) {
    const cell = state.tiles[idxOf(defender.x, defender.y)];
    if (!cell.liquid) {
      cell.liquid = { kind: 'blood', drams: randInt(state, 2, 5) };
    }
  }

  const critTag = isCrit ? 'CRITICAL! ' : '';
  const penTag = `(x${pens})`;
  const tone: LogTone = defender.isPlayer
    ? 'damage'
    : pens >= 2 || isCrit
      ? 'crit'
      : 'combat';

  pushLog(
    state,
    `${critTag}${atkName} ${attacker.isPlayer ? 'hit' : 'hits'} ${defName} ${penTag} with ${weapon.name} for ${totalDmg} damage!`,
    tone
  );

  state.recentPopups.push({
    x: defender.x,
    y: defender.y,
    text: `-${totalDmg}${pens > 1 ? ` x${pens}` : ''}`,
    color: defender.isPlayer ? '#f87171' : pens >= 2 ? '#facc15' : '#fef08a',
  });

  if (defender.isPlayer) {
    state.pendingAudio.push('hurt');
  } else {
    state.pendingAudio.push(pens >= 2 || isCrit ? 'crit' : 'hit');
  }

  if (
    defender.hp > 0 &&
    weapon.canDismember &&
    (isCrit || (pens >= 2 && nextRand(state) < 0.35))
  ) {
    attemptDismember(state, attacker, defender);
  }

  if (defender.hp <= 0) {
    if (defender.isPlayer) {
      state.gameOver = true;
      state.deathCause = `Slain by ${attacker.name} in ${state.zoneName}`;
      pushLog(state, `You perish in the dark. (${state.deathCause})`, 'damage');
      state.pendingAudio.push('death');
    } else {
      handleEnemyDeath(state, defender);
    }
  }
}

function resolveMeleeAttack(
  state: TobGameState,
  attacker: TobActor,
  defender: TobActor
): void {
  const weapons = getActorWeapons(attacker);
  for (let i = 0; i < weapons.length; i++) {
    if (defender.hp <= 0 || state.gameOver) break;
    if (i > 0 && nextRand(state) > 0.55) continue;
    resolveSingleWeaponSwing(state, attacker, defender, weapons[i], i > 0);
  }
}

function handleEnemyDeath(state: TobGameState, enemy: TobActor): void {
  state.enemies = state.enemies.filter((e) => e.id !== enemy.id);
  state.pendingAudio.push('kill');

  const cell = state.tiles[idxOf(enemy.x, enemy.y)];
  cell.liquid = { kind: 'blood', drams: (cell.liquid?.drams ?? 0) + randInt(state, 3, 6) };

  if (!enemy.isFollower && enemy.faction !== 'player') {
    state.factionRep[enemy.faction] = (state.factionRep[enemy.faction] ?? 0) - 25;
  }

  if (!enemy.isFollower && nextRand(state) < 0.3) {
    const eligible = ITEM_TEMPLATES.filter((it) => it.minDepth <= state.depth);
    const tpl = pickOne(state, eligible);
    state.groundItems.push(createItemFromTemplate(state, tpl, enemy.x, enemy.y));
  }

  if (enemy.isFollower) {
    pushLog(state, `Your enthralled ${enemy.name} falls in battle!`, 'damage');
    return;
  }

  if (nextRand(state) < 0.45) { state.player.ammo += randInt(state, 2, 5); }
  state.player.xp += enemy.xpReward;
  pushLog(state, `The ${enemy.name} collapses! (+${enemy.xpReward} XP)`, 'loot');

  const xpNeeded = state.player.level * 100;
  if (state.player.xp >= xpNeeded) {
    state.player.xp -= xpNeeded;
    state.player.level += 1;
    const hpGain = Math.max(4, 5 + attrMod(state.player.attrs.tou));
    state.player.maxHp += hpGain;
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + hpGain);
    if (state.player.level % 2 === 0) {
      state.player.attrs.str += 1;
      state.player.attrs.agi += 1;
    } else {
      state.player.attrs.tou += 1;
    }
    pushLog(
      state,
      `LEVEL UP! You reach Level ${state.player.level} (+${hpGain} Max HP).`,
      'mutation'
    );
  }
}

// ============================================================================
// Active Mental Mutations
// ============================================================================
export function performUseAbility(
  prev: TobGameState,
  abilityId: MutationId,
  targetX: number,
  targetY: number
): TobGameState {
  if (prev.gameOver || !inBounds(targetX, targetY)) return prev;
  const abPrev = prev.player.abilities.find((a) => a.id === abilityId);
  if (!abPrev) return prev;
  if (abPrev.cooldownLeft > 0) return prev;
  if (abPrev.maxCharges > 0 && abPrev.charges <= 0) return prev;
  if (prev.visible[idxOf(targetX, targetY)] !== 1) {
    const s = cloneForMutation(prev);
    pushLog(s, 'You can only target tiles within your line of sight.', 'info');
    return s;
  }

  const state = cloneForMutation(prev);
  const ab = state.player.abilities.find((a) => a.id === abilityId)!;
  const def = MUTATION_DEFS[abilityId];

  if (abilityId === 'teleportation') {
    const tile = state.tiles[idxOf(targetX, targetY)];
    if (!isWalkableTile(tile.kind) || getActorAt(state, targetX, targetY)) {
      pushLog(state, 'Cannot teleport into an occupied or solid tile.', 'info');
      return state;
    }
    state.player.x = targetX;
    state.player.y = targetY;
    ab.cooldownLeft = def.cooldown;
    pushLog(state, 'Space folds with a dry snap—you blink across the cavern!', 'mutation');
    state.recentPopups.push({ x: targetX, y: targetY, text: 'BLINK', color: '#d8b4fe' });
    state.pendingAudio.push('mutation');
    state.player.energy -= 100;
    advanceScheduler(state);
    return state;
  }

  const targetEnemy = state.enemies.find((e) => e.x === targetX && e.y === targetY);
  if (!targetEnemy) {
    pushLog(state, 'No creature stands on that tile.', 'info');
    return state;
  }

  if (abilityId === 'light_manipulation') {
    const egoBonus = Math.max(0, attrMod(state.player.attrs.ego));
    const dmg = randInt(state, 1, 6) + randInt(state, 1, 6) + 2 + egoBonus;
    targetEnemy.hp -= dmg;
    targetEnemy.hitFlash = 1;
    ab.charges -= 1;
    ab.cooldownLeft = def.cooldown;
    pushLog(
      state,
      `A searing lase beam strikes the ${targetEnemy.name} for ${dmg} light damage!`,
      'mutation'
    );
    state.recentPopups.push({ x: targetEnemy.x, y: targetEnemy.y, text: `-${dmg} LASE`, color: '#fde047' });
    state.pendingAudio.push('mutation');
    if (targetEnemy.hp <= 0) {
      handleEnemyDeath(state, targetEnemy);
    }
    state.player.energy -= 100;
    advanceScheduler(state);
    return state;
  }

  if (abilityId === 'beguiling') {
    if (targetEnemy.isFollower || targetEnemy.isMerchant) {
      pushLog(state, `You cannot beguile ${targetEnemy.name}.`, 'info');
      return state;
    }
    for (const e of state.enemies) {
      if (e.isFollower) {
        e.isFollower = false;
        e.faction = 'beasts';
      }
    }
    targetEnemy.isFollower = true;
    targetEnemy.faction = 'player';
    ab.cooldownLeft = def.cooldown;
    pushLog(
      state,
      `Your ego overwhelms the ${targetEnemy.name}—it now fights at your side!`,
      'mutation'
    );
    state.recentPopups.push({ x: targetEnemy.x, y: targetEnemy.y, text: 'BEGUILED', color: '#38bdf8' });
    state.pendingAudio.push('mutation');
    state.player.energy -= 100;
    advanceScheduler(state);
    return state;
  }

  return prev;
}

// ============================================================================
// Water Ritual & Trading
// ============================================================================
export function performWaterRitual(prev: TobGameState, npcId: string): TobGameState {
  const npcPrev = prev.enemies.find((e) => e.id === npcId);
  if (!npcPrev || npcPrev.waterRitualDone) return prev;
  if (prev.player.waterDrams < 1) {
    const s = cloneForMutation(prev);
    pushLog(s, 'You need at least 1 dram of fresh water to share the Water Ritual.', 'water');
    return s;
  }
  const state = cloneForMutation(prev);
  const npc = state.enemies.find((e) => e.id === npcId)!;
  state.player.waterDrams -= 1;
  npc.waterRitualDone = true;
  state.factionRep[npc.faction] = (state.factionRep[npc.faction] ?? 0) + 100;
  state.player.maxHp += 2;
  state.player.hp = Math.min(state.player.maxHp, state.player.hp + 4);
  pushLog(
    state,
    `Live and drink. You share a dram with ${npc.name} (+100 ${FACTION_LABELS[npc.faction as Exclude<FactionId, 'player'>] || npc.faction} rep, +2 Max HP).`,
    'water'
  );
  state.pendingAudio.push('drink');
  return state;
}

export function performBuyItem(prev: TobGameState, npcId: string, itemId: string): TobGameState {
  const npcPrev = prev.enemies.find((e) => e.id === npcId);
  const item = npcPrev?.shopStock?.find((it) => it.id === itemId);
  if (!npcPrev || !item) return prev;
  const price = Math.max(1, item.valueDrams);
  if (prev.player.waterDrams < price) {
    const s = cloneForMutation(prev);
    pushLog(s, `Not enough fresh water (${price} drams required).`, 'water');
    return s;
  }
  const state = cloneForMutation(prev);
  const npc = state.enemies.find((e) => e.id === npcId)!;
  npc.shopStock = (npc.shopStock || []).filter((it) => it.id !== itemId);
  state.player.waterDrams -= price;
  state.player.inventory.push({ ...item, x: undefined, y: undefined });
  pushLog(state, `Purchased ${item.name} for ${price} drams of fresh water.`, 'water');
  state.pendingAudio.push('drink');
  return state;
}

export function performSellItem(prev: TobGameState, npcId: string, itemId: string): TobGameState {
  const npcPrev = prev.enemies.find((e) => e.id === npcId);
  const item = prev.player.inventory.find((it) => it.id === itemId);
  if (!npcPrev || !item) return prev;
  const payout = Math.max(1, Math.floor(item.valueDrams * 0.7));
  const state = cloneForMutation(prev);
  const npc = state.enemies.find((e) => e.id === npcId)!;
  state.player.inventory = state.player.inventory.filter((it) => it.id !== itemId);
  state.player.waterDrams += payout;
  npc.shopStock = [...(npc.shopStock || []), { ...item, x: undefined, y: undefined }];
  pushLog(state, `Sold ${item.name} for ${payout} drams of fresh water.`, 'water');
  state.pendingAudio.push('drink');
  return state;
}

// ============================================================================
// Overworld Travel
// ============================================================================
export function performOverworldMove(prev: TobGameState, dx: number, dy: number): TobGameState {
  if (prev.viewMode !== 'overworld' || prev.gameOver) return prev;
  const nx = prev.owX + dx;
  const ny = prev.owY + dy;
  if (nx < 0 || ny < 0 || nx >= OW_W || ny >= OW_H) return prev;

  const state = cloneForMutation(prev);
  state.owX = nx;
  state.owY = ny;
  state.overworld = state.overworld.map((t) =>
    Math.abs(t.x - nx) <= 1 && Math.abs(t.y - ny) <= 1 ? { ...t, visited: true } : t
  );

  if (state.player.waterDrams > 0) {
    state.player.waterDrams -= 1;
  }
  state.turn += 10;

  const tile = state.overworld[owIdxOf(nx, ny)];

  // Qud "Get Lost" roll in wild biomes
  const lostChance =
    tile.biome === 'settlement'
      ? 0
      : tile.biome === 'salt_dunes' || tile.biome === 'river'
        ? 0.06
        : 0.12;

  if (lostChance > 0 && nextRand(state) < lostChance) {
    const dropped = performEnterZone(state);
    dropped.isLost = true;
    dropped.lostTurns = randInt(dropped, 14, 24);
    pushLog(
      dropped,
      `You are LOST in ${tile.name}! Explore the zone to regain your bearings.`,
      'damage'
    );
    return dropped;
  }

  pushLog(state, `Traveled to ${tile.name} [${nx},${ny}]. Press Enter or > to enter zone.`, 'system');
  state.pendingAudio.push('step');
  return state;
}

export function performEnterZone(prev: TobGameState): TobGameState {
  if (prev.viewMode !== 'overworld' || prev.gameOver) return prev;
  const state = cloneForMutation(prev);
  const cacheKey = `${state.owX}:${state.owY}:0`;
  const cached = state.zoneCache[cacheKey];

  state.viewMode = 'local';
  state.depth = 0;
  state.visible = new Uint8Array(MAP_W * MAP_H);

  if (cached) {
    state.zoneName = cached.zoneName;
    state.biomeTint = cached.biomeTint;
    state.tiles = cached.tiles;
    state.explored = new Uint8Array(cached.explored);
    state.enemies = cached.enemies;
    state.groundItems = cached.groundItems;
    state.player.x = cached.playerX;
    state.player.y = cached.playerY;
    computeFov(
      state.tiles,
      state.player.x,
      state.player.y,
      getPlayerFovRadius(state.player),
      state.visible,
      state.explored
    );
    pushLog(state, `Returned to ${state.zoneName}.`, 'system');
    state.pendingAudio.push('stairs');
    return state;
  }

  const owTile = state.overworld[owIdxOf(state.owX, state.owY)];
  const zoneRng = { rngState: hashSeed(`${state.seed}:ow:${state.owX}:${state.owY}:0`) };
  const map = generateStratumMap(zoneRng, 0, owTile.biome);

  state.zoneName = `${owTile.name} (Surface)`;
  state.biomeTint = owTile.color;
  state.tiles = map.tiles;
  state.explored = new Uint8Array(MAP_W * MAP_H);
  state.player.x = map.spawn.x;
  state.player.y = map.spawn.y;

  populateStratum(state, map.floorCoords, map.spawn, owTile.biome);
  computeFov(
    state.tiles,
    state.player.x,
    state.player.y,
    getPlayerFovRadius(state.player),
    state.visible,
    state.explored
  );
  pushLog(state, `Entered ${state.zoneName}.`, 'system');
  state.pendingAudio.push('stairs');
  return state;
}

export function performExitToOverworld(prev: TobGameState): TobGameState {
  if (prev.viewMode === 'overworld' || prev.gameOver) return prev;
  if (prev.depth > 0) {
    const s = cloneForMutation(prev);
    pushLog(s, 'You must ascend to the surface (Stratum 0) before opening the Overworld.', 'info');
    return s;
  }
  if (prev.isLost) {
    const s = cloneForMutation(prev);
    pushLog(s, `You are lost! Explore for ${prev.lostTurns} more turns to regain your bearings.`, 'damage');
    return s;
  }
  if (hasVisibleHostile(prev)) {
    const s = cloneForMutation(prev);
    pushLog(s, 'Cannot retreat to the Overworld while hostiles are in sight!', 'damage');
    return s;
  }
  const state = cloneForMutation(prev);
  const cacheKey = `${state.owX}:${state.owY}:${state.depth}`;
  state.zoneCache = {
    ...state.zoneCache,
    [cacheKey]: {
      zoneName: state.zoneName,
      biomeTint: state.biomeTint,
      tiles: state.tiles,
      explored: new Uint8Array(state.explored),
      enemies: state.enemies,
      groundItems: state.groundItems,
      playerX: state.player.x,
      playerY: state.player.y,
    },
  };
  state.viewMode = 'overworld';
  state.activeTradeNpcId = null;
  pushLog(state, 'You climb onto the salt ridge and consult the Overworld.', 'system');
  state.pendingAudio.push('stairs');
  return state;
}

// ============================================================================
// Enemy & Follower AI + Turn Scheduler
// ============================================================================
function getActorAt(state: TobGameState, x: number, y: number): TobActor | null {
  if (state.player.x === x && state.player.y === y) return state.player;
  return state.enemies.find((e) => e.x === x && e.y === y) ?? null;
}

function stepToward(state: TobGameState, actor: TobActor, tx: number, ty: number): void {
  const stepX = Math.sign(tx - actor.x);
  const stepY = Math.sign(ty - actor.y);
  const candidates: Array<[number, number]> = [
    [stepX, stepY],
    [stepX, 0],
    [0, stepY],
  ];
  for (const [dx, dy] of candidates) {
    if (dx === 0 && dy === 0) continue;
    const nx = actor.x + dx;
    const ny = actor.y + dy;
    if (!inBounds(nx, ny)) continue;
    if (!isWalkableTile(state.tiles[idxOf(nx, ny)].kind)) continue;
    if (getActorAt(state, nx, ny)) continue;
    actor.x = nx;
    actor.y = ny;
    return;
  }
}

function takeNpcTurn(state: TobGameState, npc: TobActor): void {
  if (npc.bleedTurns > 0) {
    npc.bleedTurns -= 1;
    npc.hp -= 1;
    if (npc.hp <= 0) {
      handleEnemyDeath(state, npc);
      return;
    }
  }

  if (npc.isMerchant || !isHostileToPlayer(state, npc)) {
    if (!npc.isFollower) {
      npc.energy -= 100;
      return;
    }
  }

  if (npc.isFollower) {
    const hostiles = state.enemies.filter((e) => isHostileToPlayer(state, e) && e.hp > 0);
    let nearest: TobActor | null = null;
    let bestD = Infinity;
    for (const h of hostiles) {
      const d = Math.max(Math.abs(h.x - npc.x), Math.abs(h.y - npc.y));
      if (d < bestD) {
        bestD = d;
        nearest = h;
      }
    }
    if (nearest && bestD === 1) {
      resolveMeleeAttack(state, npc, nearest);
    } else if (nearest && bestD <= 8) {
      stepToward(state, npc, nearest.x, nearest.y);
    } else {
      const pDist = Math.max(Math.abs(state.player.x - npc.x), Math.abs(state.player.y - npc.y));
      if (pDist > 2) stepToward(state, npc, state.player.x, state.player.y);
    }
    npc.energy -= 100;
    return;
  }

  const targets: TobActor[] = [state.player, ...state.enemies.filter((e) => e.isFollower && e.hp > 0)];
  let targetActor = state.player;
  let dist = Infinity;
  for (const t of targets) {
    const d = Math.max(Math.abs(t.x - npc.x), Math.abs(t.y - npc.y));
    if (d < dist) {
      dist = d;
      targetActor = t;
    }
  }

  const seesTarget = state.visible[idxOf(npc.x, npc.y)] === 1 && dist <= 9;
  if (seesTarget) {
    npc.aiState = 'hunting';
    npc.lastSeenPlayer = { x: targetActor.x, y: targetActor.y };
  }

  if (dist === 1) {
    resolveMeleeAttack(state, npc, targetActor);
    npc.energy -= 100;
    return;
  }

  let goal = npc.aiState === 'hunting' ? npc.lastSeenPlayer : null;
  if (goal && goal.x === npc.x && goal.y === npc.y) {
    npc.aiState = 'idle';
    npc.lastSeenPlayer = null;
    goal = null;
  }

  if (goal) {
    stepToward(state, npc, goal.x, goal.y);
  } else if (nextRand(state) < 0.35) {
    const dx = randInt(state, -1, 1);
    const dy = randInt(state, -1, 1);
    const nx = npc.x + dx;
    const ny = npc.y + dy;
    if (
      (dx !== 0 || dy !== 0) &&
      inBounds(nx, ny) &&
      isWalkableTile(state.tiles[idxOf(nx, ny)].kind) &&
      !getActorAt(state, nx, ny)
    ) {
      npc.x = nx;
      npc.y = ny;
    }
  }

  npc.energy -= 100;
}

function advanceScheduler(state: TobGameState): void {
  state.player.hitFlash = Math.max(0, state.player.hitFlash - 0.5);
  for (const e of state.enemies) {
    e.hitFlash = Math.max(0, e.hitFlash - 0.5);
  }

  let guard = 0;
  while (state.player.energy < 100 && !state.gameOver && guard < 120) {
    guard++;
    const actors: TobActor[] = [state.player, ...state.enemies];
    let minTicks = Infinity;
    for (const a of actors) {
      const needed = Math.max(0, 100 - a.energy);
      const effQn = a.quickness + (a.sprintTurns > 0 ? 50 : 0);
      const ticks = needed / Math.max(25, effQn);
      if (ticks < minTicks) minTicks = ticks;
    }
    if (minTicks > 0 && Number.isFinite(minTicks)) {
      for (const a of actors) {
        const effQn = a.quickness + (a.sprintTurns > 0 ? 50 : 0);
        a.energy += effQn * minTicks;
      }
    }

    const readyNpcs = state.enemies
      .filter((e) => e.energy >= 100)
      .sort((a, b) => b.energy - a.energy);

    for (const npc of readyNpcs) {
      if (state.gameOver) break;
      if (npc.hp <= 0) continue;
      takeNpcTurn(state, npc);
    }
  }

  if (!state.gameOver) {
    state.turn += 1;

    for (const ab of state.player.abilities) {
      if (ab.cooldownLeft > 0) ab.cooldownLeft -= 1;
      if (ab.maxCharges > 0 && ab.charges < ab.maxCharges) {
        ab.rechargeCounter += 1;
        if (ab.rechargeCounter >= 8) {
          ab.rechargeCounter = 0;
          ab.charges += 1;
        }
      }
    }

    if (state.isLost) {
      state.lostTurns -= 1;
      if (state.lostTurns <= 0) {
        state.isLost = false;
        state.lostTurns = 0;
        pushLog(state, 'You recognize a ridge landmark and regain your bearings!', 'system');
      }
    }

    if (state.player.sprintTurns > 0) {
      state.player.sprintTurns -= 1;
      if (state.player.sprintTurns === 0) pushLog(state, 'Your sprint ends.', 'info');
    }
    if (state.player.sprintCooldown > 0) state.player.sprintCooldown -= 1;
    if (state.player.salveTurns > 0) {
      state.player.salveTurns -= 1;
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + 3);
    }
    if (state.player.shadeTurns > 0) {
      state.player.shadeTurns -= 1;
      if (state.player.shadeTurns === 0) pushLog(state, 'The shade oil fades—you return to full phase.', 'mutation');
    }

    if (state.player.bleedTurns > 0 && state.player.shadeTurns === 0) {
      state.player.bleedTurns -= 1;
      state.player.hp -= 1;
      pushLog(state, 'Blood trickles from your severed wound (-1 HP).', 'damage');
      if (state.player.hp <= 0) {
        state.gameOver = true;
        state.deathCause = `Bled out in ${state.zoneName}`;
        state.pendingAudio.push('death');
        return;
      }
    }

    if (state.player.mutations.includes('regeneration')) {
      for (const bp of state.player.bodyParts) {
        if (bp.severed) {
          if (bp.regrowTurns <= 1) {
            bp.severed = false;
            bp.regrowTurns = 0;
            pushLog(state, `Your severed ${bp.label} knits back into place!`, 'mutation');
            state.pendingAudio.push('mutation');
          } else {
            bp.regrowTurns -= 1;
          }
        }
      }
    }

    const thirstRate = state.player.cybernetic === 'biodynamic_power_plant' ? 0.22 : 0.35;
    state.player.thirst += thirstRate;
    if (state.player.thirst >= 35 && state.player.waterDrams > 0) {
      state.player.waterDrams -= 1;
      state.player.thirst = 0;
      pushLog(state, 'You sip a dram of cool water from your waterskin.', 'water');
      state.pendingAudio.push('drink');
    } else if (state.player.thirst >= 90) {
      state.player.hp -= 1;
      pushLog(state, 'Your throat cracks from dehydration (-1 HP)!', 'damage');
      if (state.player.hp <= 0) {
        state.gameOver = true;
        state.deathCause = `Died of thirst in ${state.zoneName}`;
        state.pendingAudio.push('death');
        return;
      }
    }

    const regenInterval = state.player.mutations.includes('regeneration') ? 4 : 12;
    if (
      state.turn % regenInterval === 0 &&
      state.player.hp < state.player.maxHp &&
      state.player.thirst < 75 &&
      (state.player.mutations.includes('regeneration') || !hasVisibleHostile(state))
    ) {
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + 1);
    }

    computeFov(
      state.tiles,
      state.player.x,
      state.player.y,
      getPlayerFovRadius(state.player),
      state.visible,
      state.explored
    );
  }
}

export function hasVisibleHostile(state: TobGameState): boolean {
  return state.enemies.some((e) => isHostileToPlayer(state, e) && state.visible[idxOf(e.x, e.y)] === 1);
}

// ============================================================================
// Player Actions
// ============================================================================
function cloneForMutation(prev: TobGameState): TobGameState {
  return {
    ...prev,
    tiles: prev.tiles,
    visible: new Uint8Array(prev.visible),
    explored: new Uint8Array(prev.explored),
    factionRep: { ...prev.factionRep },
    player: {
      ...prev.player,
      attrs: { ...prev.player.attrs },
      mutations: [...prev.player.mutations],
      abilities: prev.player.abilities.map((a) => ({ ...a })),
      bodyParts: prev.player.bodyParts.map((bp) => ({ ...bp })),
      inventory: [...prev.player.inventory],
    },
    enemies: prev.enemies.map((e) => ({
      ...e,
      bodyParts: e.bodyParts.map((bp) => ({ ...bp })),
      shopStock: e.shopStock ? [...e.shopStock] : undefined,
    })),
    groundItems: [...prev.groundItems],
    logs: [...prev.logs],
    pendingAudio: [],
    recentPopups: [],
  };
}

export function performMoveOrAttack(
  prev: TobGameState,
  dx: number,
  dy: number
): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  const state = cloneForMutation(prev);
  const nx = state.player.x + dx;
  const ny = state.player.y + dy;

  if (!inBounds(nx, ny)) return prev;

  const occupant = state.enemies.find((e) => e.x === nx && e.y === ny);
  if (occupant) {
    if (occupant.isFollower) {
      occupant.x = state.player.x;
      occupant.y = state.player.y;
      state.player.x = nx;
      state.player.y = ny;
      state.player.energy -= 100;
      state.pendingAudio.push('step');
      advanceScheduler(state);
      return state;
    }
    if (occupant.isMerchant || !isHostileToPlayer(state, occupant)) {
      state.activeTradeNpcId = occupant.id;
      pushLog(state, `${occupant.name}: "Live and drink, pilgrim."`, 'water');
      return state;
    }
    resolveMeleeAttack(state, state.player, occupant);
    state.player.energy -= 100;
    advanceScheduler(state);
    return state;
  }

  const tile = state.tiles[idxOf(nx, ny)];
  if (!isWalkableTile(tile.kind)) {
    return prev;
  }

  state.player.x = nx;
  state.player.y = ny;
  state.player.energy -= 100;
  state.pendingAudio.push('step');

  const underfoot = state.groundItems.filter((it) => it.x === nx && it.y === ny);
  if (underfoot.length > 0) {
    const names = underfoot.map((it) => it.name).join(', ');
    pushLog(state, `You see here: ${names}. (Press G to pick up)`, 'loot');
  }

  if (tile.kind === 'stairs_down') {
    pushLog(state, 'A jagged spiral stair leads deeper into the dark. (Press > to descend)', 'system');
  } else if (tile.kind === 'stairs_up') {
    pushLog(
      state,
      state.depth === 0
        ? 'A ridge path leads out to the Overworld. (Press < or M)'
        : 'Stone steps ascend toward the upper stratum. (Press < to ascend)',
      'system'
    );
  } else if (tile.liquid?.kind === 'acid') {
    const burn = state.player.mutations.includes('carapace') ? 1 : randInt(state, 1, 3);
    state.player.hp -= burn;
    pushLog(state, `Acid hisses across your boots (-${burn} HP)!`, 'damage');
    state.pendingAudio.push('hurt');
    if (state.player.hp <= 0) {
      state.gameOver = true;
      state.deathCause = `Dissolved in cavern acid in ${state.zoneName}`;
      state.pendingAudio.push('death');
    }
  }

  advanceScheduler(state);
  return state;
}

export function performWait(prev: TobGameState): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  const state = cloneForMutation(prev);
  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}

export function performPickup(prev: TobGameState): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  const { x, y } = prev.player;
  const found = prev.groundItems.filter((it) => it.x === x && it.y === y);
  if (found.length === 0) {
    const cell = prev.tiles[idxOf(x, y)];
    if (cell.liquid?.kind === 'water' && cell.liquid.drams > 0) {
      const state = cloneForMutation(prev);
      const scooped = cell.liquid.drams;
      state.player.waterDrams += scooped;
      state.tiles[idxOf(x, y)].liquid = null;
      pushLog(state, `You collect ${scooped} drams of fresh water from the pool.`, 'water');
      state.pendingAudio.push('drink');
      state.player.energy -= 100;
      advanceScheduler(state);
      return state;
    }
    return prev;
  }

  const state = cloneForMutation(prev);
  const picked = found[0];
  state.groundItems = state.groundItems.filter((it) => it.id !== picked.id);

  if (picked.kind === 'waterskin' && picked.waterDrams) {
    state.player.waterDrams += picked.waterDrams;
    pushLog(state, `You pour ${picked.waterDrams} drams of fresh water into your waterskin.`, 'water');
    state.pendingAudio.push('drink');
  } else {
    const cleanItem: TobItem = { ...picked, x: undefined, y: undefined };
    state.player.inventory.push(cleanItem);
    pushLog(state, `Picked up ${cleanItem.name}.`, 'loot');
    state.pendingAudio.push('pickup');
  }

  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}

export function performUseOrEquipItem(prev: TobGameState, itemId: string): TobGameState {
  if (prev.gameOver) return prev;
  const item = prev.player.inventory.find((i) => i.id === itemId);
  if (!item) return prev;

  const state = cloneForMutation(prev);

  if (item.kind === 'consumable') {
    state.player.inventory = state.player.inventory.filter((i) => i.id !== itemId);
    if (item.tonicKind === 'salve') {
      const before = state.player.hp;
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + (item.healHp ?? 8));
      state.player.salveTurns = Math.max(state.player.salveTurns, 4);
      pushLog(state, `You inject Salve (+${state.player.hp - before} HP, +3 HP/turn for 4 turns).`, 'mutation');
      state.pendingAudio.push('drink');
    } else if (item.tonicKind === 'ubernostrum') {
      const before = state.player.hp;
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + (item.healHp ?? 10));
      state.player.bleedTurns = 0;
      const severed = state.player.bodyParts.find((bp) => bp.severed);
      if (severed) {
        severed.severed = false;
        severed.regrowTurns = 0;
        pushLog(state, `Ubernostrum surges through you—your severed ${severed.label} regrows instantly!`, 'mutation');
      } else {
        pushLog(state, `You inject Ubernostrum (+${state.player.hp - before} HP, bleeding stopped).`, 'mutation');
      }
      state.pendingAudio.push('mutation');
    } else if (item.tonicKind === 'shade') {
      state.player.shadeTurns = 6;
      pushLog(state, 'You inject Shade Oil—your silhouette blurs out of phase (+10 DV for 6 turns)!', 'mutation');
      state.pendingAudio.push('mutation');
    } else if (item.healHp) {
      const before = state.player.hp;
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + item.healHp);
      pushLog(state, `You consume ${item.name} (+${state.player.hp - before} HP).`, 'mutation');
      state.pendingAudio.push('drink');
    }
    state.player.energy -= 100;
    advanceScheduler(state);
    return state;
  }

  if (item.slot) {
    const intactMatching = state.player.bodyParts.filter(
      (bp) => bp.slot === item.slot && !bp.severed
    );
    if (intactMatching.length === 0) {
      pushLog(state, `You have no intact ${item.slot} to equip ${item.name}!`, 'damage');
      return state;
    }
    const targetPart = intactMatching.find((bp) => !bp.equipped) ?? intactMatching[0];
    state.player.inventory = state.player.inventory.filter((i) => i.id !== itemId);
    if (targetPart.equipped) {
      state.player.inventory.push(targetPart.equipped);
    }
    targetPart.equipped = item;
    pushLog(state, `Equipped ${item.name} on ${targetPart.label}.`, 'system');
    state.pendingAudio.push('pickup');
    state.player.energy -= 100;
    advanceScheduler(state);
    return state;
  }

  return prev;
}

export function performUnequipPart(prev: TobGameState, partId: string): TobGameState {
  if (prev.gameOver) return prev;
  const state = cloneForMutation(prev);
  const part = state.player.bodyParts.find((bp) => bp.id === partId);
  if (!part || !part.equipped) return prev;
  const removed = part.equipped;
  part.equipped = null;
  state.player.inventory.push(removed);
  pushLog(state, `Unequipped ${removed.name} from ${part.label}.`, 'info');
  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}

export function performStairs(prev: TobGameState, direction: 'down' | 'up'): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  const tile = prev.tiles[idxOf(prev.player.x, prev.player.y)];
  if (direction === 'down' && tile.kind !== 'stairs_down') {
    const s = cloneForMutation(prev);
    pushLog(s, 'There are no downward stairs beneath your feet.', 'info');
    return s;
  }
  if (direction === 'up') {
    if (prev.depth === 0) {
      return performExitToOverworld(prev);
    }
    if (tile.kind !== 'stairs_up') {
      const s = cloneForMutation(prev);
      pushLog(s, 'There are no upward stairs beneath your feet.', 'info');
      return s;
    }
  }

  const nextDepth = direction === 'down' ? prev.depth + 1 : Math.max(0, prev.depth - 1);
  const state = cloneForMutation(prev);
  state.depth = nextDepth;
  const owTile = state.overworld[owIdxOf(state.owX, state.owY)];

  const stratumRng = { rngState: hashSeed(`${state.seed}:ow:${state.owX}:${state.owY}:${nextDepth}`) };
  const map = generateStratumMap(stratumRng, nextDepth, owTile.biome);

  state.tiles = map.tiles;
  state.visible = new Uint8Array(MAP_W * MAP_H);
  state.explored = new Uint8Array(MAP_W * MAP_H);
  state.zoneName =
    nextDepth === 0
      ? `${owTile.name} (Surface)`
      : `${owTile.name} — Stratum -${nextDepth}`;
  state.biomeTint = owTile.color;
  state.player.x = map.spawn.x;
  state.player.y = map.spawn.y;

  populateStratum(state, map.floorCoords, map.spawn, owTile.biome);
  computeFov(
    state.tiles,
    state.player.x,
    state.player.y,
    getPlayerFovRadius(state.player),
    state.visible,
    state.explored
  );

  pushLog(
    state,
    direction === 'down'
      ? `You descend into ${state.zoneName}.`
      : `You climb back to ${state.zoneName}.`,
    'system'
  );
  state.pendingAudio.push('stairs');
  return state;
}

export function getAutoExploreStep(state: TobGameState): [number, number] | null {
  if (state.gameOver || state.viewMode !== 'local' || hasVisibleHostile(state)) return null;

  const startX = state.player.x;
  const startY = state.player.y;
  const occupied = new Set<number>(state.enemies.map((e) => idxOf(e.x, e.y)));
  const visited = new Uint8Array(MAP_W * MAP_H);
  const parent = new Int32Array(MAP_W * MAP_H).fill(-1);
  const queue: number[] = [idxOf(startX, startY)];
  visited[idxOf(startX, startY)] = 1;

  const dirs: Array<[number, number]> = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
    [1, -1],
    [1, 1],
    [-1, 1],
    [-1, -1],
  ];

  let targetIdx = -1;

  while (queue.length > 0) {
    const cur = queue.shift()!;
    const cx = cur % MAP_W;
    const cy = Math.floor(cur / MAP_W);

    if (cur !== idxOf(startX, startY)) {
      let touchesFog = false;
      for (const [dx, dy] of dirs) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (inBounds(nx, ny) && state.explored[idxOf(nx, ny)] === 0) {
          touchesFog = true;
          break;
        }
      }
      if (touchesFog) {
        targetIdx = cur;
        break;
      }
    }

    for (const [dx, dy] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (!inBounds(nx, ny)) continue;
      const ni = idxOf(nx, ny);
      if (visited[ni] || occupied.has(ni)) continue;
      const cell = state.tiles[ni];
      if (!isWalkableTile(cell.kind)) continue;
      if (cell.liquid?.kind === 'acid') continue;
      visited[ni] = 1;
      parent[ni] = cur;
      queue.push(ni);
    }
  }

  if (targetIdx === -1) return null;

  let step = targetIdx;
  const startIdx = idxOf(startX, startY);
  while (parent[step] !== -1 && parent[step] !== startIdx) {
    step = parent[step];
  }
  const sx = step % MAP_W;
  const sy = Math.floor(step / MAP_W);
  if (sx === startX && sy === startY) return null;
  return [sx - startX, sy - startY];
}

export function describeTile(state: TobGameState, x: number, y: number, includeSelf = false): string {
  if (!inBounds(x, y)) return 'Void';
  const i = idxOf(x, y);
  if (!state.explored[i]) return 'Unexplored darkness.';

  const visible = state.visible[i] === 1;
  const tile = state.tiles[i];
  const parts: string[] = [];

  if (visible) {
    if (state.player.x === x && state.player.y === y) {
      if (includeSelf) {
        parts.push(`${state.player.name} (HP ${state.player.hp}/${state.player.maxHp}, AV ${getActorAV(state.player)}, DV ${getActorDV(state.player)})`);
      }
    } else {
      const enemy = state.enemies.find((e) => e.x === x && e.y === y);
      if (enemy) {
        const tag = enemy.isFollower ? 'FOLLOWER' : enemy.isMerchant ? 'MERCHANT' : enemy.faction.toUpperCase();
        parts.push(`${enemy.name} [${tag}] — HP ${enemy.hp}/${enemy.maxHp} | AV ${getActorAV(enemy)} | DV ${getActorDV(enemy)}`);
      }
    }
    const items = state.groundItems.filter((it) => it.x === x && it.y === y);
    if (items.length > 0) {
      parts.push(`Items: ${items.map((it) => it.name).join(', ')}`);
    }
  }

  const terrainName: Record<TileKind, string> = {
    wall: 'Cavern Wall',
    floor: 'Stone Floor',
    rubble: 'Cracked Rubble',
    pillar: 'Carved Pillar',
    stairs_down: 'Stairs Descending (>)',
    stairs_up: state.depth === 0 ? 'Surface Ridge (< / M Overworld)' : 'Stairs Ascending (<)',
  };
  parts.push(terrainName[tile.kind]);

  if (tile.liquid) {
    parts.push(`${tile.liquid.drams} drams of ${tile.liquid.kind}`);
  }

  return parts.join(' — ');
}

// ============================================================================
// Sprint & Missile Weapon Firing (Tier 1)
// ============================================================================
export function getPlayerMissileWeapon(player: TobActor): TobItem | null {
  const slot = player.bodyParts.find((bp) => bp.slot === 'missile' && !bp.severed);
  return slot?.equipped ?? null;
}

export function performToggleSprint(prev: TobGameState): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  if (prev.player.sprintTurns > 0) return prev;
  if (prev.player.sprintCooldown > 0) {
    const s = cloneForMutation(prev);
    pushLog(s, `Sprint is on cooldown (${prev.player.sprintCooldown} turns).`, 'info');
    return s;
  }
  const state = cloneForMutation(prev);
  state.player.sprintTurns = 6;
  state.player.sprintCooldown = 20;
  pushLog(state, 'You break into a Sprint (+50 Quickness for 6 turns)!', 'system');
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'SPRINT!', color: '#5eead4' });
  state.pendingAudio.push('step');
  return state;
}

export function performFireMissile(
  prev: TobGameState,
  targetX: number,
  targetY: number
): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local' || !inBounds(targetX, targetY)) return prev;
  const missile = getPlayerMissileWeapon(prev.player);
  if (!missile) {
    const s = cloneForMutation(prev);
    pushLog(s, 'You have no missile weapon equipped.', 'info');
    return s;
  }
  if (prev.player.ammo <= 0) {
    const s = cloneForMutation(prev);
    pushLog(s, 'Out of ammunition!', 'damage');
    return s;
  }
  if (prev.visible[idxOf(targetX, targetY)] !== 1) {
    const s = cloneForMutation(prev);
    pushLog(s, 'Target is outside your line of sight.', 'info');
    return s;
  }

  const target = prev.enemies.find((e) => e.x === targetX && e.y === targetY);
  if (!target) {
    const s = cloneForMutation(prev);
    pushLog(s, 'No creature stands on that tile.', 'info');
    return s;
  }

  const state = cloneForMutation(prev);
  state.player.ammo -= 1;
  state.pendingAudio.push('fire');

  const defender = state.enemies.find((e) => e.id === target.id)!;
  const weapon: WeaponProfile = {
    name: missile.name,
    diceCount: missile.diceCount ?? 1,
    diceSides: missile.diceSides ?? 6,
    dmgBonus: missile.dmgBonus ?? 0,
    pv: missile.basePV ?? 5,
    hitBonus: missile.hitBonus ?? 1,
    canDismember: false,
  };

  resolveSingleWeaponSwing(state, state.player, defender, weapon, false);
  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}
