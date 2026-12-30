/**
 * When everything in Act II's cutscene happens, in seconds. Picture and sound both read it here, so they cannot part.
 */
/** We pass under the ribs, the nearest first */
export const RIBS_PASS = [1.35, 1.95, 2.55, 3.2];
export interface Drop {
  /** When it meets the water */
  at: number;
  /** Where: to the side, and how far off (1 is an arm's length of the scene, see actTwoScene) */
  x: number;
  far: number;
  size: number;
}
/** The third is the one that wakes the title */
export const DROPS: Drop[] = [
  { at: 1.1, x: -260, far: 1.9, size: 0.55 },
  { at: 2.15, x: 210, far: 1.75, size: 0.6 },
  { at: 3.3, x: 0, far: 1.12, size: 1.25 },
  { at: 4.7, x: -330, far: 1.5, size: 0.5 },
  { at: 6.0, x: 400, far: 1.45, size: 0.55 },
  { at: 9.0, x: 20, far: 0.85, size: 0.7 },
];
/** The title catches, from the middle outwards */
export const TITLE_BURNS = [3.35, 4.1];
/** The water lifts at the edge of sight; its head goes under the first letter; it is under all of them */
export const COMES = 6.2;
export const UNDER = 6.95;
export const COVERS = 8.55;
/** It takes the threads with it, one after another */
export const TAUT = [7.0, 7.3, 7.65, 7.95];
export const BREAK = [7.6, 7.85, 8.3, 8.5];
/** The eye goes down to the water, and it closes over us */
export const SINK = 8.75;
export const CLOSES = 9.5;
/** Beside us in the dark it goes on going by, and then there is nothing */
export const DARK_AT = 10.75;
export const TOTAL = 11.1;
export const SOUND_TAIL = 2.2;
