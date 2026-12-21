import type { CardDef } from './gameData';

/** The three creatures each fixed Lineage starts with, before its Trade Pelts are spent. */
export const LINEAGE_STARTERS: Record<string, string[]> = {
  witchcraft: ['Black Goat', 'Moose Buck', 'Elk Fawn'],
  infestation: ['Silkworm', 'Ant Queen', 'Flying Ant'],
  skeleton: ['Warren', 'Red Stray', 'Dire Wolf Pup'],
  eldritch: ['Cat', 'Tadpole', 'Raven'],
  paleozoic: ['Hyphae', 'Iguana', 'Mud Turtle'],
  ossuary: ['Rat King', 'Cockroach', 'Arachnid'],
};

/** What a starter may have grown into, for good, by the time a run is resumed. */
const GROWN_FROM: Record<string, string> = {
  Anubis: 'Cat',
  'Red Hound': 'Red Stray',
  'Red Behemoth': 'Red Stray',
  'Red Colossus': 'Red Stray',
};

/**
 * Best guess at the Lineage behind a deck, for runs saved before the save recorded it: the one with
 * at least two starters still in the deck and more than any other. Null when the deck cannot tell.
 */
export function inferLineageFromDeck(deck: CardDef[]): string | null {
  const names = new Set((deck || []).filter(Boolean).map((c) => GROWN_FROM[c.name] || c.name));
  const ranked = Object.entries(LINEAGE_STARTERS)
    .map(([id, starters]) => ({ id, held: starters.filter((n) => names.has(n)).length }))
    .sort((a, b) => b.held - a.held);
  return ranked[0].held >= 2 && ranked[0].held > ranked[1].held ? ranked[0].id : null;
}

/**
 * Each standard Lineage's lasting gift, applied for the whole run. Sized so the weaker decks
 * catch up: in simulation every one clears all six Act I fights 54-79% of the time.
 */
export interface LineageGift {
  name: string;
  text: string;
}

export const LINEAGE_GIFTS: Record<string, LineageGift> = {
  witchcraft: { name: 'Thick Hide', text: 'Hooved creatures fight with +1 Health.' },
  infestation: { name: 'The Swarm', text: 'Every duel opens with a Worker Ant in hand.' },
  skeleton: {
    name: 'Pack Hunger',
    text: 'The Red Stray grows a duel sooner at every stage, and its Red Colossus costs 3 Blood.',
  },
  eldritch: { name: 'Favored Rite', text: 'Every duel begins with the Blood Gauge tipped 1 your way.' },
  ossuary: { name: 'Marrow Hoard', text: 'Every duel begins with 3 Bones.' },
  paleozoic: { name: 'Deep Time', text: 'The opening trader lays out 2 more creatures.' },
  randomizer: { name: 'Spare Hide', text: 'Begin the run with an extra Trade Pelt.' },
};

export const hasLineageGift = (lineage: string | null | undefined, id: string): boolean => lineage === id;

/** Pack Hunger's Red Colossus cost: one Blood under its usual 4. */
export const PACK_HUNGER_COLOSSUS_COST = 3;

/** What each new depth opens, for the notice shown when it happens. */
export const LINEAGE_UNLOCK_NOTICES: Record<number, string> = {
  1: 'Colony and Scavengers may now begin a run.',
  2: 'Eldritch and Ossuary may now begin a run.',
  3: 'Paleozoic may now begin a run.',
};
