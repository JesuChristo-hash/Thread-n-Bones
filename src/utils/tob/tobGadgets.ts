import type { FactionId } from './tobFactions';

export type GadgetKind =
  | 'hologram_bracelet'
  | 'portable_wall'
  | 'force_bracelet'
  | 'phase_silt_censer'
  | 'clockwork_songbird'
  | 'silt_anchor_piton'
  | 'sounding_rod';

export interface Phase7GadgetTemplate {
  name: string;
  kind: 'consumable' | 'armor';
  slot?: 'head' | 'body' | 'back';
  glyph: string;
  color: string;
  av?: number;
  dv?: number;
  egoBonus?: number;
  weight?: number;
  gadgetKind?: GadgetKind;
  disguiseFaction?: FactionId;
  powerCell?: 'solar' | 'chem' | 'nuclear' | 'antimatter';
  cellCharge?: number;
  valueDrams: number;
  minDepth: number;
  description: string;
}

export const PHASE7_GADGETS: Phase7GadgetTemplate[] = [
  // --- Utility Gadgets ---
  {
    name: 'Hologram Bracelet',
    kind: 'consumable',
    glyph: '=',
    color: '#38bdf8',
    gadgetKind: 'hologram_bracelet',
    powerCell: 'chem',
    cellCharge: 3,
    valueDrams: 95,
    minDepth: 2,
    description: 'Projects a shimmering holographic decoy onto an adjacent tile to draw hostile fire.',
  },
  {
    name: 'Portable Wall',
    kind: 'consumable',
    glyph: '#',
    color: '#cbd5e1',
    gadgetKind: 'portable_wall',
    valueDrams: 65,
    minDepth: 1,
    description: 'Compressed foam-stone canister that unfolds into 3 tiles of instant solid cover.',
  },
  {
    name: 'Force Bracelet',
    kind: 'consumable',
    glyph: '=',
    color: '#a855f7',
    gadgetKind: 'force_bracelet',
    powerCell: 'nuclear',
    cellCharge: 4,
    valueDrams: 165,
    minDepth: 4,
    description: 'Projects a personal phase-forcefield for 5 turns, deflecting incoming attacks.',
  },

  // --- Faction Disguises (+150 standing while worn) ---
  {
    name: 'Snapjaw Visage',
    kind: 'armor',
    slot: 'head',
    glyph: '^',
    color: '#d97706',
    av: 1,
    dv: 0,
    disguiseFaction: 'beasts',
    weight: 2,
    valueDrams: 55,
    minDepth: 1,
    description: 'Crude hyena-snout mask of hide and teeth, light on the brow. Grants +150 Snapjaw standing while worn.',
  },
  {
    name: 'Ape-Fur Mantle',
    kind: 'armor',
    slot: 'back',
    glyph: ')',
    color: '#e2e8f0',
    av: 2,
    dv: 0,
    disguiseFaction: 'apes',
    valueDrams: 75,
    minDepth: 2,
    description: 'Thick silverback pelt cloak that soaks a blow (+2 AV). Grants +150 Ape & Baboon standing while worn.',
  },
  {
    name: 'Templar Tabard',
    kind: 'armor',
    slot: 'body',
    glyph: '[',
    color: '#f8fafc',
    av: 3,
    dv: 0,
    egoBonus: 1,
    disguiseFaction: 'chrome_zealots',
    weight: 6,
    valueDrams: 110,
    minDepth: 3,
    description: 'Burnished Putus-style surcoat whose sigils command a room (+1 Ego). Grants +150 Chrome Templar standing while worn.',
  },
  {
    name: 'Automaton Chassis Shell',
    kind: 'armor',
    slot: 'back',
    glyph: ')',
    color: '#94a3b8',
    av: 3,
    dv: -1,
    disguiseFaction: 'robots',
    valueDrams: 145,
    minDepth: 4,
    description: 'Salvaged servo-carapace emitting IFF beacons, plated like a hull (+3 AV). Grants +150 Robot standing while worn.',
  },
];

export function buildHologramDecoyActor(id: string, x: number, y: number) {
  return {
    id,
    name: 'Hologram Decoy',
    isPlayer: false as const,
    isFollower: true,
    isMerchant: false,
    aiRole: 'decoy' as const,
    naturalWeapon: { name: 'flicker of light', diceCount: 1, diceSides: 1, basePV: 0, maxPV: 0 },
    faction: 'player' as FactionId,
    mutations: [],
    cybernetic: null,
    abilities: [],
    bodyParts: [],
    x,
    y,
    glyph: '@',
    color: '#38bdf8',
    spriteSlug: 'saltback',
    hp: 30,
    maxHp: 30,
    level: 1,
    xp: 0,
    nextXp: 999,
    attrs: { str: 10, agi: 16, tou: 14, int: 10, wil: 10, ego: 10 },
    baseAV: 2,
    baseDV: 10,
    quickness: 100,
    energy: 0,
    inventory: [],
    waterDrams: 0,
    thirst: 0,
    bleedTurns: 0,
    ammo: 0,
    bits: 0,
    sprintTurns: 0,
    sprintCooldown: 0,
    salveTurns: 0,
    shadeTurns: 0,
    temp: 25,
    burnTurns: 0,
    freezeTurns: 0,
    poisonTurns: 0,
    glotrot: false,
    glowcrust: false,
    aiState: 'hunting' as const,
    lastSeenPlayer: null,
  };
}
