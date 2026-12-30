/**
 * When everything in Act IV's cutscene happens, in seconds. Picture and sound both read it here, so they cannot part.
 */
/** Something up there tries the threads, twice, before it pulls */
export const TUGS = [1.5, 2.35];
/** The ground parts */
export const SPLIT = 3.05;
/** The puppet goes, and where it is swallowed */
export const TORN = 3.5;
export const GONE = 5.7;
/** We leave the ground */
export const RISE = [3.45, 5.75];
/** The ring closes stone by stone; the name is read as it is laid */
export const STONES = 21;
const FIRST = 6.0;
const LAST = 7.45;
/** The gaps shrink a little: it comes faster and faster */
export const slamAt = (i: number) => FIRST + (LAST - FIRST) * Math.pow(i / (STONES - 1), 0.86);
export const TITLE_BURNS = [7.25, 8.0];
/** It lets go of the ring, and then of us */
export const LOOSE = 9.7;
export const SWALLOW = [9.95, 11.0];
/** He is in there */
export const FACE = [10.75, 12.0];
export const EYES = 12.05;
/** Cut, not faded */
export const DARK_AT = 12.95;
export const TOTAL = 13.25;
export const SOUND_TAIL = 2.6;
