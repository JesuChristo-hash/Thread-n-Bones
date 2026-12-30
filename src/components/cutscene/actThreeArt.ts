import { BURST, STRIKES } from './actThreeTimes';

/** Made by scripts/build-act-three.mjs, never by hand */
const at = (file: string) => `${import.meta.env.BASE_URL || './'}assets/cutscenes/act3/${file}.webp`;

export const ACT_THREE_TITLE = ['THE', 'STORM-', 'WRACKED', 'CHAPEL'];
export const ACT_THREE_WRECKS = ['angel', 'dome', 'cross', 'tower', 'rock_1', 'rock_2', 'rock_3', 'rock_4', 'rock_5', 'rock_6'] as const;
export const ACT_THREE_ART = { sky: at('sky'), hill: at('hill'), near: at('near'), foot: at('foot'), wrecks: ACT_THREE_WRECKS.map(at) };

/** The stills of Lite Mode and the rest, as in actOneArt */
export const ACT_THREE_STILLS = [
  { file: at('still_1'), moment: STRIKES[0] + 0.05, from: STRIKES[0] - 0.2 },
  { file: at('still_2'), moment: STRIKES[1] + 0.05, from: STRIKES[1] - 0.1 },
  { file: at('still_3'), moment: 7.7, from: STRIKES[2] + 0.1 },
  { file: at('still_4'), moment: BURST + 0.2, from: BURST },
];
