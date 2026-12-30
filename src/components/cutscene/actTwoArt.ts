import { CLOSES, DROPS, UNDER } from './actTwoTimes';

/** Made by scripts/build-act-two.mjs, never by hand */
const at = (file: string) => `${import.meta.env.BASE_URL || './'}assets/cutscenes/act2/${file}.webp`;

export const ACT_TWO_TITLE = 'THE WEEPING OSSUARY';
export const ACT_TWO_ART = { hall: at('hall'), ribs: [1, 2, 3, 4, 5, 6].map((i) => at(`rib_${i}`)) };

/** The stills of Lite Mode and the rest, as in actOneArt */
export const ACT_TWO_STILLS = [
  { file: at('still_1'), moment: 1.7, from: 0 },
  { file: at('still_2'), moment: 5.4, from: DROPS[2].at },
  { file: at('still_3'), moment: 8.5, from: UNDER },
  { file: at('still_4'), moment: 10.1, from: CLOSES - 0.1 },
];
