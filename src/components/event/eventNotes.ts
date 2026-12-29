import { useCallback, useEffect, useState } from 'react';
import type { ScreenState } from '../../data/gameData';
import { EVENT_NOTES_KEY } from '../../utils/lessonFlags';

/** What a note may need to know to stay true this time round */
export interface NoteFacts {
  singleBath: boolean;
  loneSheep: boolean;
  hasTwins: boolean;
  relicSlots: number;
  rerolls: number;
  rare: boolean;
}

const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six'];

/**
 * What an event asks for and gives, told once. Every line must match the rules (`useEventHandlers.ts`). A danger is
 * hinted at, never given with its odds; a hidden trick is left for the player to find.
 */
const EVENT_NOTES: Partial<Record<ScreenState, (facts: NoteFacts) => string[]>> = {
  EVENT_CAMPFIRE: ({ singleBath }) => [
    'Lower one creature into the blood. It comes up stronger, for good.',
    singleBath
      ? 'Your vow allows a single bath.'
      : 'The first bath is safe. A second makes it stronger still, if it comes back up.',
  ],
  EVENT_ALTAR: () => [
    'Choose a host, then a sacrifice. The host takes every crest the sacrifice bore.',
    'The sacrifice is gone from your deck. A host that has already been given crests cannot take more.',
  ],
  EVENT_ANVIL: () => [
    'Transmute turns a creature\'s price from Blood into Bones, or from Bones into Blood.',
    'Hollowing makes a creature cheaper to play, and frailer.',
    'The table works once. You may also step away.',
  ],
  EVENT_FLOCK: ({ loneSheep }) =>
    loneSheep
      ? ['One sheep is left. It carries a blessing and no curse.']
      : [
          'Every sheep hides a blessing and a curse. You take both.',
          'Pick one to see what it carries. You may refuse the first. You keep the second.',
        ],
  EVENT_TOTEM_CARVING: () => [
    'Pull one patch and a creature of that tribe joins your deck.',
    'You choose the tribe. The Weaver chooses the creature.',
  ],
  EVENT_COST_BARGAIN: () => [
    'Three sealed cards. The seal tells you what the creature costs to play, and nothing else.',
    'Break one seal. That creature joins your deck.',
  ],
  EVENT_BONE_LORD: () => [
    'Give the altar one creature. It leaves your deck for good.',
    'You begin every battle after this with more Bones. He values some beasts above others.',
  ],
  EVENT_MYCOLOGIST: ({ hasTwins }) =>
    hasTwins
      ? [
          'Two of the same creature can be sewn into one.',
          'It keeps the Power, the Health and the crests of both.',
        ]
      : [
          'You have no twins, so the Weaver gives you one: a plain copy of your strongest creature.',
          'Come back with two of the same creature and they can be sewn into one.',
        ],
  EVENT_GOOBERT: () => [
    'The press copies one creature. You keep the original.',
    'His copies do not always come out right.',
  ],
  EVENT_CAVE_TRIAL: () => [
    'Swear one vow. Three cards are drawn from your deck, and together they must meet it.',
    'Pass, and you claim a creature with an extra crest. Fail, and you leave with nothing.',
  ],
  EVENT_ITEMS: ({ relicSlots }) => [
    'Relics are bought with Blood, by the ounce. You earn it by dealing more damage than it takes to win.',
    `You can carry ${COUNT[relicSlots] ?? relicSlots}. Use them in battle when it turns against you.`,
  ],
  EVENT_CARD_CHOICE: ({ rerolls, rare }) => [
    rare ? 'Three rare creatures. One of them joins your deck.' : 'Take one of the three. It joins your deck.',
    ...(rerolls > 0 ? ['If none of them will do, reroll once for three others.'] : []),
  ],
  EVENT_BUILD_TOTEM: () => [
    'Take one scrap: a tribe\'s patch for the head, or a crest for the torso.',
    'With one of each you can stitch an Effigy. Every creature of that tribe then bears that crest.',
  ],
};

export const getEventNote = (screen: ScreenState, facts: NoteFacts): string[] | null =>
  EVENT_NOTES[screen]?.(facts) ?? null;

/** Kept by player, not by run */
const READ_KEY = EVENT_NOTES_KEY;
const readNotes = (): string[] => {
  try {
    const saved = JSON.parse(localStorage.getItem(READ_KEY) || '[]');
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
};

/** Opens an event's note by itself the first time it is met, once `ready` (it has arrived), and never again. */
export const useEventNote = (screen: ScreenState, ready: boolean) => {
  const [openFor, setOpenFor] = useState<ScreenState | null>(null);
  useEffect(() => {
    if (ready && !readNotes().includes(screen)) setOpenFor(screen);
  }, [ready, screen]);
  const close = useCallback(() => {
    setOpenFor(null);
    try {
      localStorage.setItem(READ_KEY, JSON.stringify([...new Set([...readNotes(), screen])]));
    } catch {
      // Without storage the note is simply told again
    }
  }, [screen]);
  const setOpen = useCallback((open: boolean) => setOpenFor(open ? screen : null), [screen]);
  return { open: openFor === screen, setOpen, close };
};
