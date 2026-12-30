import { BASE } from '../../../data/gameData';

export const duelArt = (name: string) => `${BASE}/assets/duel/${name}.webp`;

const JARS = [1, 2, 3];

/** What lies on every table, and the act's own ground and slab */
const EVERY_TABLE = [
  ...['plinth', 'plinth_down', 'plinth_down_full', 'plinth_full', 'plinth_half', 'plinth_shut', 'eye', 'eye_hot'],
  ...[1, 2, 3, 4].map((n) => `plinth_sink${n}`),
  ...['commit', 'commit_full', 'committed', 'committed_full', 'plate_button', 'plate_button_low', 'plate_oz', 'bones'],
  ...['s', 'c'].flatMap((pile) => [`letter_${pile}`, ...[1, 3, 6, 10].map((cards) => `deck_${pile}_${cards}`)]),
  ...['lid_left', 'lid_right'],
  ...JARS.flatMap((tier) => [`jar_${tier}`, `jar_${tier}_full`, `jar_${tier}_front`]),
];

/** Every picture the table of an act is laid with, the largest first. `target` is where the Runnel is won: 5, 10 or 15. */
export const getTableArtUrls = (act: number, target: number): string[] => {
  const a = Math.max(1, Math.min(4, act));
  return [
    `slab${a}`,
    `land${a}`,
    ...['shut', 'open', 'burst'].flatMap((clamp) => ['', '_full', '_front'].map((layer) => `runnel_${target}_${clamp}${layer}`)),
    ...JARS.flatMap((tier) => [`hose_${target}_${tier}`, `hose_${target}_${tier}_full`]),
    ...EVERY_TABLE,
  ].map(duelArt);
};
