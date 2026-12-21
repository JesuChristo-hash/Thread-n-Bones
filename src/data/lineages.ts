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

/** What each new depth opens, for the notice shown when it happens. */
export const LINEAGE_UNLOCK_NOTICES: Record<number, string> = {
  1: 'Colony and Scavengers may now begin a run.',
  2: 'Eldritch and Ossuary may now begin a run.',
  3: 'Paleozoic may now begin a run.',
};
