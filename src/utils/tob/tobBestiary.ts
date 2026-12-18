export interface Phase7EnemyTemplate {
  name: string;
  faction: 'apes' | 'robots' | 'wildlife' | 'fungi';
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
  aiRole: 'melee' | 'ranged' | 'caster';
  rangedRange?: number;
}

export const PHASE7_BESTIARY: Phase7EnemyTemplate[] = [
  // --- Primates (apes faction) ---
  {
    name: 'Stone-Chucking Baboon',
    faction: 'apes',
    spriteSlug: 'saltback',
    glyph: 'b',
    color: '#d6a57a',
    minDepth: 0,
    maxDepth: 3,
    hp: 18,
    av: 2,
    dv: 8,
    quickness: 108,
    str: 15,
    agi: 17,
    xp: 38,
    weaponName: 'hurled granite',
    diceCount: 1,
    diceSides: 6,
    basePV: 4,
    maxPV: 6,
    aiRole: 'ranged',
    rangedRange: 6,
  },
  {
    name: 'Hulking Baboon',
    faction: 'apes',
    spriteSlug: 'saltback',
    glyph: 'B',
    color: '#c2855a',
    minDepth: 1,
    maxDepth: 5,
    hp: 36,
    av: 4,
    dv: 6,
    quickness: 98,
    str: 20,
    agi: 14,
    xp: 74,
    weaponName: 'knuckle slam',
    diceCount: 1,
    diceSides: 8,
    basePV: 6,
    maxPV: 9,
    aiRole: 'melee',
  },
  {
    name: 'Albino Ape',
    faction: 'apes',
    spriteSlug: 'saltback',
    glyph: 'A',
    color: '#f8fafc',
    minDepth: 2,
    maxDepth: 6,
    hp: 54,
    av: 5,
    dv: 8,
    quickness: 110,
    str: 22,
    agi: 17,
    xp: 120,
    weaponName: 'frost-pale fist',
    diceCount: 2,
    diceSides: 6,
    basePV: 8,
    maxPV: 12,
    aiRole: 'melee',
  },

  // --- Banana Grove Sentient Flora ---
  {
    name: 'Sunder-Banana Tree',
    faction: 'wildlife',
    spriteSlug: 'saltback',
    glyph: 'T',
    color: '#facc15',
    minDepth: 0,
    maxDepth: 4,
    hp: 42,
    av: 5,
    dv: 2,
    quickness: 85,
    str: 19,
    agi: 10,
    xp: 85,
    weaponName: 'whipping frond',
    diceCount: 1,
    diceSides: 8,
    basePV: 6,
    maxPV: 9,
    aiRole: 'melee',
  },
  {
    name: 'Luminous Plantain',
    faction: 'fungi',
    spriteSlug: 'saltback',
    glyph: 'p',
    color: '#bef264',
    minDepth: 0,
    maxDepth: 4,
    hp: 26,
    av: 3,
    dv: 6,
    quickness: 100,
    str: 14,
    agi: 15,
    xp: 62,
    weaponName: 'psychic pollen',
    diceCount: 1,
    diceSides: 6,
    basePV: 7,
    maxPV: 10,
    aiRole: 'ranged',
    rangedRange: 5,
  },

  // --- Endgame Nightmare: Chrome Pyramid ---
  {
    name: 'Chrome Pyramid',
    faction: 'robots',
    spriteSlug: 'saltback',
    glyph: '▲',
    color: '#e2e8f0',
    minDepth: 5,
    maxDepth: 99,
    hp: 220,
    av: 14,
    dv: 4,
    quickness: 95,
    str: 28,
    agi: 14,
    xp: 650,
    weaponName: 'Swarm Rack missile salvo',
    diceCount: 3,
    diceSides: 8,
    basePV: 16,
    maxPV: 22,
    aiRole: 'ranged',
    rangedRange: 8,
  },
];
