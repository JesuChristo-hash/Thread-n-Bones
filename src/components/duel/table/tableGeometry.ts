/**
 * Where everything lies on the new duel table, in stage pixels (1280x720). Pure: no DOM, no React.
 * Cards in play lie in their slots under the same camera as the solid pieces; those in hand and those still waiting stand
 * flat to the eye. The solid pieces and the slab are
 * baked by `scripts/build-duel-props.mjs`. Camera, places and boxes are `tableWorld.json`, which it reads too: after a
 * change there, bake again.
 */
import world from './tableWorld.json';

export const TABLE_TOP = world.top;
/** How large things are at a height on the table */
export const sizeAt = (y: number) => 1 - (516 - y) * 0.00031;
/** The lines between the lanes, 0 to 4 */
export const laneLine = (i: number, y: number) => 640 + (i - 2) * 126 * sizeAt(y);
export const laneMiddle = (lane: number, y: number) => (laneLine(lane, y) + laneLine(lane + 1, y)) / 2;
export const tableEdge = (y: number): [number, number] => [640 - 476 * sizeAt(y) - 44, 640 + 476 * sizeAt(y) + 44];

export const CARD_W = 112;
export type Row = 'queue' | 'foe' | 'own';

const DOWN = world.down; // how much a circle on the table is squashed
const FLAT = Math.sqrt(1 - DOWN * DOWN);
const FAR = world.far;
/** A point of the solid world (x right, y away, z up) on the stage, and how large a unit is there */
export const project = (x: number, y: number, z: number) => {
  const k = FAR / (FAR + FLAT * y - DOWN * z);
  return { x: 640 + x * k, y: 516 - (DOWN * y + FLAT * z) * k, k };
};
/** The other way: the point of the table that lies under a point of the stage */
const ground = ([sx, sy]: number[]) => {
  const v = 516 - sy;
  const y = (v * FAR) / (DOWN * FAR - v * FLAT);
  return { x: (sx - 640) * ((FAR + FLAT * y) / FAR), y };
};
export const SQUASH = DOWN;

// --- The cards in play: they lie on the table, each in its slot, seen by the table's own camera ---
// A slot is cut longer than a card, by as much as the camera shortens it: so a card in play keeps its shape on the screen
const [CARD_LONG_W, CARD_LONG_H] = world.lanes.card;
const CARD_H = 160;
/** How deep a card lies in its slot */
const SLOT_DEEP = -2;
const slotMiddle = (row: 'foe' | 'own', lane: number) => ({ x: (lane - 1.5) * world.lanes.pitch, y: ground([640, world.lanes[row]]).y });
/** Where the middle of a slot is on the stage, and how large a card is there */
export const slotSpot = (row: 'foe' | 'own', lane: number) => {
  const { x, y } = slotMiddle(row, lane);
  return project(x, y, SLOT_DEEP);
};
/** Lays a flat w x h box, its corner at the stage's, on the table: its middle at x, y, z there, `long` times as long as it is high */
const layFlat = (x: number, y: number, z: number, w: number, h: number, long: number) => {
  const x0 = x - w / 2;
  const y0 = y + (h * long) / 2;
  // With w = 1/k: w = w0 - v * FLAT / FAR, x = x0 + u, y = y0 - v
  const w0 = (FAR + FLAT * y0 - DOWN * z) / FAR;
  const wv = -FLAT / FAR;
  const cells = [1, 0, 0, 0, 640 * wv * long, (516 * wv + DOWN) * long, 0, wv * long, 0, 0, 1, 0, 640 * w0 + x0, 516 * w0 - DOWN * y0 - FLAT * z, 0, w0];
  return `matrix3d(${cells.map((c) => +c.toFixed(7)).join(',')})`;
};
/** Lays a card's 112x160 box into its slot exactly as the camera sees it */
export const slotMatrix = (row: 'foe' | 'own', lane: number) => {
  const { x, y } = slotMiddle(row, lane);
  return layFlat(x, y, SLOT_DEEP, CARD_LONG_W, CARD_H, CARD_LONG_H / CARD_H);
};
/** The seal carved in the middle of a slot, as the stage sees it: `at` is a point of it in the table's own units, up being away from us */
export const sealIn = (row: 'foe' | 'own', lane: number) => {
  const { x, y } = slotMiddle(row, lane);
  const at = (qx: number, qy: number) => project(x + qx, y + qy, 0);
  return { ...at(0, 0), at };
};
/** How tall a card in the foe's row looks for its width there, against one that is flat to the eye */
export const FOE_TALL = (() => {
  const { y } = slotMiddle('foe', 0);
  const at = (dy: number) => project(0, y + dy, SLOT_DEEP);
  return (at(-CARD_LONG_H / 2).y - at(CARD_LONG_H / 2).y) / (at(0).k * CARD_H);
})();
/** A card still waiting hangs before the table, flat to the eye, over its slot and exactly as wide as the slot's far end */
export const QUEUE_TOP = 22;
export const queueSpot = (lane: number) => {
  const { x, y } = slotMiddle('foe', lane);
  const far = project(x, y + CARD_LONG_H / 2, SLOT_DEEP);
  return { x: far.x, scale: far.k };
};

export type Piece = 'plinth' | 'runnel' | 'jar' | 'hose' | 'commit' | Plate | 'bones' | 'deck' | 'eye';
/** The baked picture's place on the stage */
export const placeOf = (piece: Piece) => {
  const [x, y, w, h] = world[piece].box;
  return { x, y, w, h };
};
type Plate = 'button' | 'button_low' | 'oz';
/**
 * The sunken field of an iron plate, inside its raised rim and its nails: a word in this box lies in the iron at the iron's own
 * angle and never reaches the rim. Its corner is the plate's picture's. It is drawn longer by what the camera shortens.
 */
export const fieldOf = (piece: Plate) => {
  const { at, size, box } = world[piece];
  const c = ground(at);
  const [width, height] = [size[0] - 38, (size[1] - 13) * DOWN];
  return { left: 0, top: 0, width, height, transformOrigin: '0 0', transform: `translate(${-box[0]}px, ${-box[1]}px) ${layFlat(c.x, c.y, 4.2, width, height, 1 / DOWN)}` };
};
/** A plate's own iron inside its picture, which is what takes the click */
export const ironOf = (piece: Plate) => {
  const { at, size, box } = world[piece];
  const c = ground(at);
  const [x, y] = [size[0] / 2, size[1] / 2];
  const [a, b] = [project(c.x - x, c.y + y, 7), project(c.x + x, c.y - y, 0)];
  return { left: a.x - box[0], top: a.y - box[1], width: b.x - a.x, height: b.y - a.y };
};
/** How far upright things in the left column lean with the table's lines, in degrees */
export const LEFT_LEAN = (() => {
  const [a, b] = [world.bones.at, world.plinth.at];
  return (Math.atan2(b[0] - a[0], a[1] - b[1]) * 180) / Math.PI;
})();
/** The slab's picture covers this much of the stage */
export const SLAB = { x: 60, y: 140, w: 1160, h: 580 };

export const PLINTH = { ...ground(world.plinth.at), r: world.plinth.r, sink: world.plinth.sink, eyeZ: 6 };
export const PILES_X = world.piles;
/** The baked pile lies at the left one's place */
export const PILE_AT = world.deck.at;
export const PILE_SIZE = world.deck.size;
/** The near rim of a pile's well, which hides the foot of the pile that stands in it */
export const wellRim = (n: number) => {
  const c = ground([world.piles[n], world.deck.at[1]]);
  const [x, y] = [world.deck.size[0] / 2 + world.well, world.deck.size[1] / 2 + world.well];
  return [[-x + 1, -y + 0.6], [x - 1, -y + 0.6], [x - 1, -y - 4.4], [-x + 1, -y - 4.4]].map(([dx, dy]) => project(c.x + dx, c.y + dy, 0));
};
/** A baked pile's height by its cards, and how far its top card has come up the screen for it */
export const PILE_CARDS = [1, 3, 6, 10] as const;
export const pileLift = (cards: number) => (2.8 * cards + 0.6) * FLAT;
/** A pile is drawn as thick as one of `PILE_CARDS` */
export const pileCards = (count: number) => PILE_CARDS[count <= 1 ? 0 : count <= 4 ? 1 : count <= 9 ? 2 : 3];
/** A pile's letter, w x h, lying over its top card: `up` above it */
export const letterOver = (n: number, count: number, up: number, w: number, h: number) => {
  const c = ground([world.piles[n], world.deck.at[1]]);
  return layFlat(c.x, c.y, 2.8 * pileCards(count) + 0.6 + up, w, h, 1 / DOWN);
};

/** The poppets' coffins: their outline on the stage */
export const COFFINS = world.coffin.at;
export const LID = { x: world.lid.box[0] - world.lid.at[0], y: world.lid.box[1], w: world.lid.box[2], h: world.lid.box[3] };
export const coffinOutline = (n: number) => {
  const c = ground(world.coffin.at[n]);
  const [wide, narrow, long] = world.coffin.half;
  return [[-narrow, long], [narrow, long], [wide, world.coffin.shoulder], [narrow, -long], [-narrow, -long], [-wide, world.coffin.shoulder]]
    .map(([x, y]) => project(c.x + x, c.y + y, 0));
};

// --- The Runnel: a glass vial lying in its cradle, from -5 to the win target ---
const vial = ground(world.runnel.at);
export const VIAL = { x: vial.x, foot: vial.y, head: vial.y + world.runnel.long, r: 14, z: 13 };
export const levelY = (level: number, target: number) => VIAL.foot + 38 + ((world.runnel.long - 84) * (level + 5)) / (target + 5);
export const EDGE = 14;
/** The blood's edge across the vial, in stage pixels: it bows with the glass */
export const levelEdge = (level: number, target: number) => {
  const y = levelY(level, target);
  return Array.from({ length: EDGE + 1 }, (_, i) => {
    const a = Math.PI * (1 - i / EDGE);
    return project(VIAL.x + VIAL.r * Math.cos(a), y, VIAL.z + VIAL.r * Math.sin(a));
  });
};

// --- The jars ---
export type JarTier = 1 | 2 | 3;
export const JAR = ground(world.jar.at);
export const JAR_FLOOR = 9;
const byTier = ([one, two, three]: number[]): Record<JarTier, number> => ({ 1: one, 2: two, 3: three });
export const JAR_FULL = byTier(world.jar.full);
export const JAR_TOP = byTier(world.jar.tall);
/** The ounces that fill each jar; the first two are a little more than bring the next */
const JAR_CAP: Record<JarTier, number> = { 1: 20, 2: 51, 3: 100 };
/** How full a jar stands, 0 to 1: every ounce shows, the first ones more than the last */
export const jarFilled = (tier: JarTier, oz: number) => (oz <= 0 ? 0 : 0.07 + 0.93 * Math.min(1, oz / JAR_CAP[tier]) ** 0.8);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** The glass's radius at a height (the shader's `prof`) */
export const jarRadius = (tier: JarTier, z: number) =>
  tier === 1
    ? mix(mix(33, 42, ease(0, 22, z)), 12, ease(82, 120, z))
    : tier === 2
      ? mix(mix(38, 43, ease(0, 14, z)), 15, ease(116, 146, z))
      : mix(mix(43, 56, ease(-4, 42, z)), 18, ease(116, 160, z));
/** The blood's surface in the jar, `filled` from 0 to 1 */
export const jarSurface = (tier: JarTier, filled: number) => {
  const z = mix(JAR_FLOOR + 1, JAR_FULL[tier], filled);
  const { x, y, k } = project(JAR.x, JAR.y, z);
  const rx = (jarRadius(tier, z) - 3.6) * k;
  return { x, y, rx, ry: rx * SQUASH };
};
