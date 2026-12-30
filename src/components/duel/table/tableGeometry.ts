/**
 * Where everything lies on the new duel table, in stage pixels (1280x720). Pure: no DOM, no React.
 * Cards are never tilted or warped, only smaller the further off they lie. The solid pieces are baked by
 * `scripts/build-duel-props.mjs` with the same camera, so `project` and the numbers here must match it.
 */
import places from './propPlaces.json';

export const TABLE_TOP = 200;
/** How large things are at a height on the table */
export const sizeAt = (y: number) => 1 - (516 - y) * 0.00031;
/** The lines between the lanes, 0 to 4 */
export const laneLine = (i: number, y: number) => 640 + (i - 2) * 126 * sizeAt(y);
export const laneMiddle = (lane: number, y: number) => (laneLine(lane, y) + laneLine(lane + 1, y)) / 2;
export const tableEdge = (y: number): [number, number] => [640 - 476 * sizeAt(y) - 34, 640 + 476 * sizeAt(y) + 34];

/** The rows of cards: top edge, scale, and the height their lane's middle is read at */
export const ROWS = {
  queue: { top: 66, scale: 0.85, at: 150 },
  foe: { top: 208, scale: 0.905, at: 280 },
  own: { top: 361, scale: 0.985, at: 440 },
} as const;
export type Row = keyof typeof ROWS;
export const CARD_W = 112;

const DOWN = 0.775; // how much a circle on the table is squashed
const FLAT = Math.cos(Math.asin(DOWN));
const FAR = 2620;
/** A point of the solid world (x right, y away, z up) on the stage, and how large a unit is there */
export const project = (x: number, y: number, z: number) => {
  const k = FAR / (FAR + FLAT * y - DOWN * z);
  return { x: 640 + x * k, y: 516 - (DOWN * y + FLAT * z) * k, k };
};
export const SQUASH = DOWN;

export type Piece = keyof typeof places;
/** The baked picture's place on the stage */
export const placeOf = (piece: Piece) => {
  const [x, y, w, h] = places[piece];
  return { x, y, w, h };
};

export const PLINTH = { x: -378, y: 118, r: 86, eyeZ: 14 };

// --- The Runnel: a glass vial lying in its cradle, from -5 to the win target ---
export const VIAL = { x: 307, foot: -44, head: 434, r: 15.5, z: 13 };
export const levelY = (level: number, target: number) => -6 + (394 * (level + 5)) / (target + 5);
/** The blood's edge across the vial, in stage pixels: it bows with the glass */
export const levelEdge = (level: number, target: number) => {
  const y = levelY(level, target);
  return Array.from({ length: 9 }, (_, i) => {
    const a = Math.PI * (1 - i / 8);
    return project(VIAL.x + VIAL.r * Math.cos(a), y, VIAL.z + VIAL.r * Math.sin(a));
  });
};

// --- The jars ---
export type JarTier = 1 | 2 | 3;
export const JAR = { x: 422, y: 4 };
export const JAR_FLOOR = 9;
export const JAR_FULL: Record<JarTier, number> = { 1: 92, 2: 122, 3: 132 };
export const JAR_TOP: Record<JarTier, number> = { 1: 135, 2: 158, 3: 180 };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** The glass's radius at a height (the shader's `prof`) */
export const jarRadius = (tier: JarTier, z: number) =>
  tier === 1
    ? mix(mix(30, 40, ease(0, 20, z)), 11, ease(78, 114, z))
    : tier === 2
      ? mix(mix(38, 42, ease(0, 12, z)), 14, ease(112, 136, z))
      : mix(mix(40, 54, ease(-4, 40, z)), 16, ease(118, 160, z));
/** The blood's surface in the jar, `filled` from 0 to 1 */
export const jarSurface = (tier: JarTier, filled: number) => {
  const z = mix(JAR_FLOOR + 4, JAR_FULL[tier], filled);
  const { x, y, k } = project(JAR.x, JAR.y, z);
  const rx = (jarRadius(tier, z) - 3.6) * k;
  return { x, y, rx, ry: rx * SQUASH };
};
