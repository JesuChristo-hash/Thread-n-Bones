import type { Arrival, Beat } from '../event/eventArrivals';

/**
 * How the Blood Moon comes down, as data (see event/eventArrivals.ts for what a beat is). Times are milliseconds from the
 * moment nothing covers the table any more. What each part is lies in BloodMoon.tsx.
 */
const OUT = 'cubic-bezier(0.16, 1, 0.3, 1)';
const FALL = 'cubic-bezier(0.6, 0, 0.95, 0.55)';
/** The card strikes the table */
const HIT = 1060;
/** A frame or two later the table feels it: any sooner and the blow is seen before the card is down */
const FELT = HIT + 25;
/** The shadow begins to leave the moon */
const LIGHT = 1560;
const CREST = { at: 2080, each: 120 };
/** The health runs up to what it is */
export const COUNT = { at: 2520, ms: 620 };

const quake = (at: number, px: number): Beat => ({
  part: 'table', at, ms: 320, ease: 'linear',
  move: [`translateY(${px}px)`, `translate(${-px * 0.5}px, ${-px * 0.6}px)`, `translate(${px * 0.4}px, ${px * 0.35}px)`, `translateY(${-px * 0.2}px)`],
});
/** Dust leaves the edge it was under: outward from the middle, and up a little */
const blown = (puff: HTMLElement): string[] => {
  const side = Number(puff.dataset.side);
  return ['scale(0.35)', `translate(${side * 46}px, -13px) scale(1)`, `translate(${side * 74}px, -20px) scale(1.35)`];
};

export const BLOOD_MOON_ARRIVAL: Arrival = {
  beats: [
    // The lights go out, and the blow lets a little of them back for a moment
    { part: 'dark', at: 0, ms: 3180, fade: [0, 0.8, 0.92, 0.92, 0.36, 0.66, 0.86, 0.78, 0.55, 0.36, 0.2, 0.08, 0], ease: 'linear' },
    // Its shadow draws together on the table, then the card itself falls, nearer to the eye than the table is
    { part: 'cast', at: 260, ms: HIT - 260, fade: [0, 0.5, 1], move: ['scale(1.5, 1.7)', 'scale(1)'], ease: 'ease-in' },
    { part: 'card', at: 560, ms: HIT - 560, move: ['translateY(-460px) scale(1.24) rotate(-2.4deg)'], ease: FALL },
    { part: 'card', at: HIT, ms: 340, move: ['translateY(7px) scale(1.004, 0.982)', 'translateY(-4px) scale(1, 1.004)', 'translateY(1px)'], ease: 'ease-out' },
    quake(FELT, 11),
    { part: 'ring', at: FELT, ms: 620, fade: [1, 0.5, 0], move: ['scale(0.96)', 'scale(1.3)'], ease: OUT },
    { part: 'puff', at: FELT, ms: 1000, fade: [0, 1, 0.6, 0], move: blown, ease: OUT },
    // The eclipse passes and the moon burns
    { part: 'eclipse', at: LIGHT, ms: 1250, move: ['translateX(-104%)'], ease: 'cubic-bezier(0.5, 0, 0.3, 1)' },
    { part: 'flare', at: LIGHT + 420, ms: 1300, fade: [0, 1, 0.55, 0], ease: 'ease-out' },
    // What it can do is sewn on, one after another
    { part: 'crest', at: CREST.at, ms: 230, each: CREST.each, fade: true, move: ['scale(1.75) rotate(-10deg)'], ease: 'cubic-bezier(0.5, 0, 0.75, 0.6)' },
    { part: 'attack', at: COUNT.at - 60, ms: 260, fade: true, move: ['scale(1.6)'], ease: OUT },
    { part: 'health', at: COUNT.at, ms: 200, fade: true },
    { part: 'health', at: COUNT.at + COUNT.ms, ms: 320, move: ['scale(1.4)'], ease: OUT },
  ],
  sounds: [
    { at: 0, sfx: 'candles_out' },
    { at: 600, sfx: 'whoosh' },
    { at: HIT - 12, sfx: 'door_slam', main: true },
    { at: HIT, sfx: 'heavy_hit' },
    { at: LIGHT + 60, sfx: 'eyes_open' },
    ...[0, 1, 2, 3, 4].map((n) => ({ at: CREST.at + 200 + n * CREST.each, sfx: 'stitch_once' as const })),
    { at: COUNT.at, sfx: 'blood_fill' },
  ],
  open: Infinity,
};
