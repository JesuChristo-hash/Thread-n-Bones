import { LET_GO, LOCK, SLAM, STEPS_THROUGH, STRAIN, THREADS_COME } from './actOneTimes';

/** Made by scripts/build-act-one.mjs, never by hand */
const at = (file: string) => `${import.meta.env.BASE_URL || './'}assets/cutscenes/act1/${file}.webp`;

export const ACT_ONE_TITLE = 'THE VEILED APPROACH';
export const ACT_ONE_ART = { sky: at('sky'), ground: at('ground'), gate: at('gate'), left: at('left'), right: at('right') };

/**
 * The stills of Lite Mode, reduced motion and machines the scene is too much for: which moment of the scene each one
 * is, and from when it stands, so that they keep time with the same sound. Black from SLAM.
 */
export const ACT_ONE_STILLS = [
  { file: at('still_1'), moment: THREADS_COME + 0.45, from: 0 },
  { file: at('still_2'), moment: STRAIN, from: STRAIN - 0.6 },
  { file: at('still_3'), moment: 6.9, from: LOCK + 0.7 },
  { file: at('still_4'), moment: LET_GO - 0.45, from: STEPS_THROUGH[3] },
];
export const STILLS_DARK = SLAM;

/** What Act I's cutscene will ask for, to be fetched ahead of it */
export const getActOneUrls = (lite: boolean): string[] => (lite ? ACT_ONE_STILLS.map((s) => s.file) : Object.values(ACT_ONE_ART));
