/** The parlor's cards: four suits of thirteen and one wild Fool. No React, so the rules can run anywhere. */
export type Suit = 'SKULLS' | 'BLOOD' | 'THREADS' | 'BONES' | 'FOOL';

export interface PokerCard {
  id: string;
  suit: Suit;
  rank: number; // 2..14 (14 = Ace), 15 = The Fool (wild)
}

export const PLAIN_SUITS: Exclude<Suit, 'FOOL'>[] = ['SKULLS', 'BLOOD', 'THREADS', 'BONES'];

export function shuffle<C>(cards: C[]): C[] {
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

export function buildOccultDeck(): PokerCard[] {
  const deck: PokerCard[] = [];
  for (const suit of PLAIN_SUITS) {
    for (let rank = 2; rank <= 14; rank++) deck.push({ id: `${suit}-${rank}`, suit, rank });
  }
  deck.push({ id: 'FOOL-15', suit: 'FOOL', rank: 15 });
  return shuffle(deck);
}

export const isAce = (c?: PokerCard | null): boolean => Boolean(c && c.rank === 14);
