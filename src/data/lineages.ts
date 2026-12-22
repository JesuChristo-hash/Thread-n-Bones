import { cardMatchesTribe, type CardDef } from './gameData';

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
  witchcraft: { name: 'Thick Hide', text: 'The herd grows thick hides; hooved beasts endure more in battle.' },
  infestation: { name: 'The Swarm', text: 'The colony never fights alone; a drone answers every call to battle.' },
  skeleton: {
    name: 'Pack Hunger',
    text: 'The Red Bloodline matures faster, and its final form demands less Blood.',
  },
  eldritch: { name: 'Favored Rite', text: 'The ritual leans your way before the first blood is spilled.' },
  ossuary: { name: 'Marrow Hoard', text: 'Every duel begins with marrow already gathered.' },
  paleozoic: { name: 'Deep Time', text: 'The opening trader unearths more from the deep past.' },
  randomizer: { name: 'Spare Hide', text: 'You carry one more hide to the trader.' },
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

/** Gifts that act the moment a duel opens; the rest show themselves elsewhere (the draft, or a creature growing). */
const DUEL_GIFT_IDS = ['witchcraft', 'infestation', 'eldritch', 'ossuary'];

/** The name to flash as a duel opens, or null when this Lineage's gift has nothing to do in it. */
export function getDuelGift(lineage: string | null, deck: CardDef[]): string | null {
  if (!lineage || !DUEL_GIFT_IDS.includes(lineage)) return null;
  if (lineage === 'witchcraft' && !deck.some((c) => c && cardMatchesTribe(c, 'Hooved'))) return null;
  return LINEAGE_GIFTS[lineage].name;
}
