import { EYES, SPLIT, SWALLOW } from './actFourTimes';

/** Made by scripts/build-act-four.mjs, never by hand */
const at = (file: string) => `${import.meta.env.BASE_URL || './'}assets/cutscenes/act4/${file}.webp`;

/** Laid round the hole: the first line over it, the second under it. A space is a stone without a letter. */
export const ACT_FOUR_TITLE = ['THE END OF', 'THE WORLD'];
export const ACT_FOUR_THINGS = ['grave', 'cross', 'coffin', 'lantern', 'arch', 'pew', 'fence', 'stone', 'tree', 'path', 'book', 'skull'] as const;
export const ACT_FOUR_LIMBS = ['body', 'head', 'arm', 'hand', 'stump', 'peg', 'thigh', 'shin'] as const;
export const ACT_FOUR_ART = {
  spiral: at('spiral'),
  left: at('ground_l'),
  right: at('ground_r'),
  bare: at('bare'),
  /** The one of his own entrance */
  face: `${import.meta.env.BASE_URL || './'}assets/bosses/ossifex_face.webp`,
  things: ACT_FOUR_THINGS.map(at),
  limbs: ACT_FOUR_LIMBS.map((l) => at(`puppet_${l}`)),
};

/** The stills of Lite Mode and the rest, as in actOneArt */
export const ACT_FOUR_STILLS = [
  { file: at('still_1'), moment: 1.3, from: 0 },
  { file: at('still_2'), moment: SPLIT + 0.75, from: SPLIT },
  { file: at('still_3'), moment: 8.5, from: 6.6 },
  { file: at('still_4'), moment: EYES + 0.45, from: SWALLOW[1] },
];
