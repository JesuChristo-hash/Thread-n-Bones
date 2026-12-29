import type React from 'react';
import boxes from './cardArtBoxes.json';

/**
 * How each creature stands in the arch of its card. cardArtBoxes.json (written by scripts/build-card-art.mjs)
 * says where the body lies in its picture, halo left out; this file says how big the body should look.
 */
type ArtBox = { w: number; h: number; l: number; r: number; t: number; b: number; m: number; feet: number[][] };
const BOXES = boxes as Record<string, ArtBox>;

/** The recess of the stone arch, in pixels of the 250x364 card frame. RECESS in scripts/build-card-art.mjs must match. */
export const ARCH = { x: 37, y: 68, w: 175, h: 187 };
/** The most room a creature of size 1 may take, and the line on the stone floor its feet meet, in the same pixels. */
const FULL = { w: 142, h: 144 };
const FEET = 179;
/** Nothing on the left, where the faces are, may start nearer the stone than this. A tail on the right may be cut off. */
const LEFT_EDGE = 9;

/**
 * Size beside a full-grown wolf or goat, by art file. Anything not listed is 1. The pictures are drawn on the frame's
 * pixel grid at this size, so after changing one run: node scripts/build-card-art.mjs "" name
 */
const SIZE: Record<string, number> = {
  // Insects and other crawlers
  maggots: 0.7, workerbee: 0.72, workerant: 0.78, flyingant: 0.74, cicada: 0.76, cockroach: 0.76, mealworm: 0.76,
  silkworm: 0.7, antqueen: 0.88, silkenmoth: 0.76, mantis: 0.82, mantiseater: 0.84, scorpion: 0.8, exoskeleton: 0.84,
  arachnid: 0.72,
  // Small beasts, birds, reptiles
  tadpole: 0.76, fieldmice: 0.8, mole: 0.82, porcupine: 0.69, geck: 0.8, sparrow: 0.76, magpie: 0.78, squirrel: 0.78,
  rabbit: 0.78, stoat: 0.8, bullfrog: 0.76, bat: 0.82, skink: 0.88, tail: 0.75, mudturtle: 0.86, tortoiseshell: 0.84,
  tsuchinoko: 0.8, armadillo: 0.88, oppossum: 0.86, raccoon: 0.88, skunk: 0.8, beaver: 0.76, riverotter: 0.94,
  chime1: 0.7, chime2: 0.7, wolfcub: 0.72, direwolfpup: 0.71, cat: 0.82, experimentA: 0.8, anubis: 0.84,
  rattler: 0.82, raven: 0.86, elkfawn: 0.77, wolverine: 0.9, capybara: 0.88, iguana: 0.88, goose: 0.9, redstray: 0.86,
  jackal: 0.9, coyote: 0.92, redhound: 0.92, bloodhound: 0.94, swan: 0.92, eagle: 0.9, vulture: 0.94, lammergier: 0.96,
  // Things
  hyphae: 0.92, pelt: 0.78, bee: 0.8, dam: 0.88, warren: 0.9, vertibrae: 0.96, amoeba: 0.88, stonewall: 0.94,
  // Big beasts that would otherwise look slight
  wildbull: 1.12, hoovedskeleton: 1.12, ouroboros: 1.12, reaper: 1.12, stallion: 1.06, demonelk: 1.06,
  // The great ones
  killerwhale: 1.04, greatwhite: 0.94, kraken: 1.08, grizzly: 1.06, maritimus: 1.06, rhino: 1.12, elephant: 1.1,
  redbehemoth: 1.08, redcolossus: 1.12, felledtree: 1.06, moosebuck: 1.1, amalgam: 1.06, hodag: 1.04,
};

/**
 * Small moves off the usual spot, as [right, down] in the same pixels, set by the user's eye: up is minus.
 * TINY and LITTLE are the steps they asked in; more than that is written out.
 */
const [TINY, LITTLE] = [4, 8];
const NUDGE: Record<string, [number, number]> = {
  // Up a tiny bit
  direwolf: [0, -TINY], armadillo: [0, -TINY], capybara: [0, -TINY], wolverine: [0, -TINY], cicada: [0, -TINY],
  raven: [0, -TINY], thedaus: [0, -TINY], dromedary: [0, -TINY], workerant: [0, -TINY], exoskeleton: [0, -TINY],
  experimentA: [0, -TINY], hoovedskeleton: [0, -TINY], porcupine: [0, -TINY], chime1: [0, -TINY], chime2: [0, -TINY],
  rhino: [0, -TINY], jackal: [0, -TINY], grizzly: [0, -TINY], mealworm: [0, -TINY], antqueen: [0, -TINY],
  rabbit: [0, -TINY], redhound: [0, -TINY], redstray: [0, -TINY], stallion: [0, -TINY],
  bloodhound: [0, -TINY], pronghorn: [0, -TINY], ratking: [0, -TINY], rattler: [0, -TINY], elk: [0, -TINY],
  elkfawn: [0, -TINY],
  // Up a little
  bee: [0, -LITTLE], warren: [0, -LITTLE], wildbull: [0, -LITTLE], coyote: [0, -LITTLE], geist: [0, -LITTLE],
  hyena: [0, -LITTLE], riverotter: [0, -LITTLE], amoeba: [0, -LITTLE], silkworm: [0, -LITTLE],
  bat: [0, -LITTLE], tail: [0, -6], tortoiseshell: [0, -LITTLE], pelt: [0, -LITTLE], raccoon: [0, -LITTLE],
  tsuchinoko: [0, -LITTLE], alpha: [0, -LITTLE],
  // Sideways, or both ways
  mudturtle: [TINY, -TINY], experimentB: [TINY, -TINY], fieldmice: [TINY, -TINY], ouroboros: [TINY, 0],
  tadpole: [TINY, 0], squirrel: [TINY, 0], demonelk: [TINY, 0], skunk: [LITTLE, 0], scorpion: [LITTLE, 0],
  flyingant: [12, 0],
  // Down
  redbehemoth: [0, TINY], arachnid: [0, 3], skink: [0, LITTLE], sparrow: [0, 12],
};

/** Swimmers and fliers hang in the middle of the arch: how far up the body's middle sits, from the sill (0) to the crown (1). */
const AFLOAT: Record<string, number> = { greatwhite: 0.5, killerwhale: 0.47, bat: 0.5, workerbee: 0.46, silkenmoth: 0.47, geist: 0.47, amoeba: 0.44, flyingant: 0.5 };

const slugOf = (url: string): string => /\/cardart\/(\w+)\.webp/.exec(url)?.[1] || '';

const place = (slug: string, grown: number) => {
  const box = BOXES[slug];
  const size = SIZE[slug] ?? 1;
  const bodyW = (box.r - box.l) * box.w;
  const bodyH = (box.b - box.t) * box.h;
  const k = size * grown * Math.min(FULL.w / bodyW, FULL.h / bodyH);
  // Balanced on its bulk rather than its full length, so a long tail does not push the creature aside
  const middle = box.m * 0.8 + ((box.l + box.r) / 2) * 0.2;
  const [right, down] = NUDGE[slug] ?? [0, 0];
  const left = right + Math.max(ARCH.w / 2 - middle * box.w * k, LEFT_EDGE - box.l * box.w * k);
  const afloat = AFLOAT[slug];
  const feet = down + (afloat === undefined ? FEET : FEET - afloat * FULL.h + (bodyH * k) / 2);
  return { left, top: feet - box.b * box.h * k, w: box.w * k, h: box.h * k };
};

/** Where and how big to draw a card's picture, as percentages of the arch. `grown` enlarges one that has outgrown its kind. */
export const getCardArtStyle = (url: string, grown = 1): React.CSSProperties => {
  const slug = slugOf(url);
  const box = BOXES[slug];
  if (!box) return { left: '10%', bottom: '4%', width: '80%', height: '80%', objectFit: 'contain', objectPosition: '50% 100%' };
  const { left, top, w, h } = place(slug, grown);
  return {
    left: `${(left / ARCH.w) * 100}%`,
    top: `${(top / ARCH.h) * 100}%`,
    width: `${(w / ARCH.w) * 100}%`,
    height: `${(h / ARCH.h) * 100}%`,
    // A mover that turns round is mirrored about the middle of the arch, so its face stays clear of the stone
    transformOrigin: `${((ARCH.w / 2 - left) / w) * 100}% 50%`,
  };
};

/** The stone floor of art_bg.webp: its far and near edges, and its outline between the pillars as a clip path over the arch. */
const FLOOR = { far: 155, near: 183 };
const FLOOR_CLIP = 'polygon(9.5% 83.2%, 91.5% 83.2%, 91.5% 93.5%, 98.5% 98.4%, 1.5% 98.4%, 9.5% 93.5%)';
const DARK = '26, 16, 8';

// Every patch is solid in the middle and the whole layer is faded at once, so where a foot's patch lies over
// the body's it is no darker than either.
const shade = (x: number, y: number, rx: number, ry: number): string => {
  const [X, Y, RX, RY] = [x / ARCH.w, y / ARCH.h, rx / ARCH.w, ry / ARCH.h].map(v => `${(v * 100).toFixed(2)}%`);
  return `radial-gradient(${RX} ${RY} at ${X} ${Y}, rgb(${DARK}) 35%, rgba(${DARK}, 0.5) 68%, rgba(${DARK}, 0) 100%)`;
};

/** The shadow a creature casts on the floor, as the style of a layer that covers the arch behind it. */
export const getCardShadowStyle = (url: string, grown = 1): React.CSSProperties | null => {
  const slug = slugOf(url);
  const box = BOXES[slug];
  if (!box) return null;
  const { left, top, w, h } = place(slug, grown);
  const layer = (shades: string[], opacity: number): React.CSSProperties => ({ inset: 0, opacity, clipPath: FLOOR_CLIP, backgroundImage: shades.join(', ') });
  if (AFLOAT[slug] !== undefined) return layer([shade(left + ((box.l + box.r) / 2) * w, 169, (box.r - box.l) * w * 0.4, 8)], 0.5);
  const feet = box.feet
    .map(([x, half, y]) => ({ x: left + x * w, half: half * w, y: top + y * h }))
    .filter(f => f.y > FLOOR.far - 2)
    .map(f => ({ ...f, y: Math.min(f.y, FLOOR.near) }));
  if (!feet.length) return null;
  const [x0, x1] = [Math.min(...feet.map(f => f.x - f.half)), Math.max(...feet.map(f => f.x + f.half))];
  const [y0, y1] = [Math.min(...feet.map(f => f.y)), Math.max(...feet.map(f => f.y))];
  return layer([
    ...feet.map(f => shade(f.x, f.y, f.half * 1.2 + 5, Math.min(6, 3 + f.half * 0.15))),
    shade((x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2 + 15, (y1 - y0) / 2 + 9),
  ], 0.58);
};
