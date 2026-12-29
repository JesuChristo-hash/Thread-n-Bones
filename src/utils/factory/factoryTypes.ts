/**
 * Battle Factory: the seventeen types of the fourth generation, and what each does to the others.
 * Pure data; nothing here knows about cards or tribes.
 */
export const TYPES = [
  'Normal', 'Fire', 'Water', 'Electric', 'Grass', 'Ice', 'Fighting', 'Poison', 'Ground',
  'Flying', 'Psychic', 'Bug', 'Rock', 'Ghost', 'Dragon', 'Dark', 'Steel',
] as const;
export type TypeId = (typeof TYPES)[number];

/** Attacking type: what it hits for double, for half and not at all. */
const HITS: Record<TypeId, { x2?: TypeId[]; half?: TypeId[]; none?: TypeId[] }> = {
  Normal: { half: ['Rock', 'Steel'], none: ['Ghost'] },
  Fire: { x2: ['Grass', 'Ice', 'Bug', 'Steel'], half: ['Fire', 'Water', 'Rock', 'Dragon'] },
  Water: { x2: ['Fire', 'Ground', 'Rock'], half: ['Water', 'Grass', 'Dragon'] },
  Electric: { x2: ['Water', 'Flying'], half: ['Electric', 'Grass', 'Dragon'], none: ['Ground'] },
  Grass: { x2: ['Water', 'Ground', 'Rock'], half: ['Fire', 'Grass', 'Poison', 'Flying', 'Bug', 'Dragon', 'Steel'] },
  Ice: { x2: ['Grass', 'Ground', 'Flying', 'Dragon'], half: ['Fire', 'Water', 'Ice', 'Steel'] },
  Fighting: { x2: ['Normal', 'Ice', 'Rock', 'Dark', 'Steel'], half: ['Poison', 'Flying', 'Psychic', 'Bug'], none: ['Ghost'] },
  Poison: { x2: ['Grass'], half: ['Poison', 'Ground', 'Rock', 'Ghost'], none: ['Steel'] },
  Ground: { x2: ['Fire', 'Electric', 'Poison', 'Rock', 'Steel'], half: ['Grass', 'Bug'], none: ['Flying'] },
  Flying: { x2: ['Grass', 'Fighting', 'Bug'], half: ['Electric', 'Rock', 'Steel'] },
  Psychic: { x2: ['Fighting', 'Poison'], half: ['Psychic', 'Steel'], none: ['Dark'] },
  Bug: { x2: ['Grass', 'Psychic', 'Dark'], half: ['Fire', 'Fighting', 'Poison', 'Flying', 'Ghost', 'Steel'] },
  Rock: { x2: ['Fire', 'Ice', 'Flying', 'Bug'], half: ['Fighting', 'Ground', 'Steel'] },
  Ghost: { x2: ['Psychic', 'Ghost'], half: ['Dark', 'Steel'], none: ['Normal'] },
  Dragon: { x2: ['Dragon'], half: ['Steel'] },
  Dark: { x2: ['Psychic', 'Ghost'], half: ['Fighting', 'Dark', 'Steel'] },
  Steel: { x2: ['Ice', 'Rock'], half: ['Fire', 'Water', 'Electric', 'Steel'] },
};

/** What one type does to one other: 2, 1, 0.5 or 0. */
export const typeHit = (atk: TypeId, def: TypeId): number => {
  const row = HITS[atk];
  if (row.none?.includes(def)) return 0;
  if (row.x2?.includes(def)) return 2;
  if (row.half?.includes(def)) return 0.5;
  return 1;
};

export const typeMult = (atk: TypeId, def: readonly TypeId[]): number => def.reduce((m, d) => m * typeHit(atk, d), 1);

/** Everything a body of these types fears, shrugs off and cannot feel, strongest first. */
export const getMatchups = (def: readonly TypeId[]) => {
  const all = TYPES.map(t => ({ t, m: typeMult(t, def) }));
  return {
    weak: all.filter(x => x.m > 1).sort((a, b) => b.m - a.m),
    resist: all.filter(x => x.m > 0 && x.m < 1).sort((a, b) => a.m - b.m),
    immune: all.filter(x => x.m === 0),
  };
};

/** `bg` is the plate a type is printed on, `ink` the lettering on it, `glow` its colour as light. */
export const TYPE_LOOK: Record<TypeId, { bg: string; ink: string; glow: string }> = {
  Normal: { bg: '#8f8a78', ink: '#16130c', glow: '#e6dfc6' },
  Fire: { bg: '#d9622b', ink: '#1d0a03', glow: '#ff9a4a' },
  Water: { bg: '#4a83cf', ink: '#040d1c', glow: '#7cb8ff' },
  Electric: { bg: '#e0b52c', ink: '#1d1603', glow: '#ffe66b' },
  Grass: { bg: '#5c9b45', ink: '#071404', glow: '#9be070' },
  Ice: { bg: '#79c2c8', ink: '#04191b', glow: '#c4f6ff' },
  Fighting: { bg: '#b8453c', ink: '#1c0504', glow: '#ff8a70' },
  Poison: { bg: '#a05cb0', ink: '#160418', glow: '#dc8cf0' },
  Ground: { bg: '#c49a4e', ink: '#1b1204', glow: '#f0cd86' },
  Flying: { bg: '#8a9ddb', ink: '#0a0e20', glow: '#c6d3ff' },
  Psychic: { bg: '#dd6a92', ink: '#20060f', glow: '#ff9fc4' },
  Bug: { bg: '#97a52e', ink: '#121503', glow: '#d3e35a' },
  Rock: { bg: '#a08b4a', ink: '#161103', glow: '#dcc57c' },
  Ghost: { bg: '#7463a8', ink: '#0d0819', glow: '#b49cf5' },
  Dragon: { bg: '#5f58d6', ink: '#f1efff', glow: '#9a8cff' },
  Dark: { bg: '#5b4a40', ink: '#f3e7dc', glow: '#a98a78' },
  Steel: { bg: '#8fa0ad', ink: '#0b1115', glow: '#d5e4ee' },
};
