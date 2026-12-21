export type VowId =
  | 'weathered_tablet'
  | 'forced_hand'
  | 'thinner_draft'
  | 'heavier_scale_debt'
  | 'empty_satchel'
  | 'swarming_dark'
  | 'blood_famine'
  | 'all_elite_row2'
  | 'open_veins'
  | 'too_fast_too_soon';

export interface RitualVowDef {
  id: VowId;
  numeral: string;
  name: string;
  shortTag: string;
  desc: string;
  scoreBonus: number;
}

export const RITUAL_VOWS: RitualVowDef[] = [
  {
    id: 'weathered_tablet',
    numeral: 'I',
    name: 'Weathered Tablet',
    shortTag: 'Eroded Runes',
    desc: 'Unvisited stone map nodes remain obscured as ? until you step adjacent to them.',
    scoreBonus: 10,
  },
  {
    id: 'forced_hand',
    numeral: 'II',
    name: 'Forced Hand',
    shortTag: 'Predestined Path',
    desc: 'Your route across each Act tablet is carved in advance; branching forks are sealed.',
    scoreBonus: 25,
  },
  {
    id: 'thinner_draft',
    numeral: 'III',
    name: 'Lean Offering',
    shortTag: 'Thinner Draft',
    desc: 'Draft pool shrinks to 5 cards with 1 fewer Pelt trade.',
    scoreBonus: 30,
  },
  {
    id: 'heavier_scale_debt',
    numeral: 'IV',
    name: 'Sanguine Debt',
    shortTag: 'Runnel Debt -1',
    desc: 'Begin every duel drained of -1 Oz of Blood in the Vial.',
    scoreBonus: 30,
  },
  {
    id: 'empty_satchel',
    numeral: 'V',
    name: 'Empty Satchel',
    shortTag: 'Barren Satchel',
    desc: 'Begin with no starting relics, and Merchant relics cost 1.5x Blood.',
    scoreBonus: 35,
  },
  {
    id: 'swarming_dark',
    numeral: 'VI',
    name: 'Swarming Dark',
    shortTag: '+1 Foe Queued',
    desc: 'Standard duels are significantly more perilous; one more foe is always waiting.',
    scoreBonus: 35,
  },
  {
    id: 'blood_famine',
    numeral: 'VII',
    name: 'Blood Famine',
    shortTag: 'Frail Recruits',
    desc: 'Every creature added to your deck after the opening draft enters with -1 Health (min 1).',
    scoreBonus: 40,
  },
  {
    id: 'all_elite_row2',
    numeral: 'VIII',
    name: 'Bloodied Vanguard',
    shortTag: 'Cursed Foes',
    desc: 'Every non-boss encounter and every Boss except The Weaver wields an active Effigy.',
    scoreBonus: 45,
  },
  {
    id: 'open_veins',
    numeral: 'IX',
    name: 'Open Veins',
    shortTag: 'Bleed Out',
    desc: 'Lost Blood makes you Bleed Out even in a first run; New Game + duels begin already bleeding.',
    scoreBonus: 60,
  },
  {
    id: 'too_fast_too_soon',
    numeral: 'X',
    name: 'Too Fast, Too Soon',
    shortTag: 'Kodiak Wall',
    desc: 'Every Act Boss Phase 2 opens with a frontline wall of 4/6 Vaulting Kodiaks.',
    scoreBonus: 80,
  },
];

export const RITUAL_VOW_MAP: Record<VowId, RitualVowDef> = RITUAL_VOWS.reduce(
  (acc, v) => {
    acc[v.id] = v;
    return acc;
  },
  {} as Record<VowId, RitualVowDef>
);

// Progressive unlock schedule across 6 Starter Deck completions:
// 1st clear: +2 (2 total) | 2nd: +2 (4) | 3rd: +2 (6) | 4th: +1 (7) | 5th: +1 (8) | 6th: remaining 2 (all 10 unlocked)
export const getUnlockedVowCount = (deckCompletions: number): number => {
  if (deckCompletions <= 0) return 0;
  if (deckCompletions === 1) return 2;
  if (deckCompletions === 2) return 4;
  if (deckCompletions === 3) return 6;
  if (deckCompletions === 4) return 7;
  if (deckCompletions === 5) return 8;
  return RITUAL_VOWS.length;
};

export const getRequiredClearsForVow = (index: number): number => {
  if (index < 2) return 1;
  if (index < 4) return 2;
  if (index < 6) return 3;
  if (index === 6) return 4;
  if (index === 7) return 5;
  return 6;
};

const SEED_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

export const normalizeSeed = (raw: string): string => {
  const cleaned = (raw || '')
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .replace(/^-+|-+$/g, '')
    .slice(0, 14);
  return cleaned;
};

// New Game + moves the run to a fresh seed. It is derived from the old one, so replaying
// a seed from the start always leads through the same chain of worlds.
export const deriveNextRunSeed = (seed: string, lap: number): string => {
  const rng = createSeededRng(`${seed || 'UNSEEDED'}:new-game-plus:${lap}`);
  let out = '';
  for (let i = 0; i < 8; i++) {
    if (i === 4) out += '-';
    out += SEED_ALPHABET[Math.floor(rng() * SEED_ALPHABET.length)];
  }
  return out;
};

export const generateRandomSeed = (): string => {
  let out = '';
  for (let i = 0; i < 8; i++) {
    if (i === 4) out += '-';
    out += SEED_ALPHABET[Math.floor(Math.random() * SEED_ALPHABET.length)];
  }
  return out;
};

export const hashSeedString = (str: string): number => {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h || 0x9e3779b9;
};

/** Deterministic Mulberry32 PRNG returning [0, 1) */
export const createSeededRng = (seed: string): (() => number) => {
  let state = hashSeedString(seed) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
