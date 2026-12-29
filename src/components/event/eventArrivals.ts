import type { SoundEffectType } from '../../audio/ChiptuneAudio';
import type { ScreenState } from '../../data/gameData';

/**
 * How each event arrives, as data. Times are milliseconds from the moment the smoke starts to lift.
 *
 * A beat moves every element inside the event that carries `data-arrive="<part>"` from somewhere else to the place it
 * already has; nothing here says where that place is, so the layout can change freely. Pictures are only ever moved
 * whole or in cut pieces, never stretched.
 */
export interface Beat {
  part: string;
  at: number;
  ms: number;
  /** Transforms on the way. The last step, home, is implied, unless the part fades to nothing or stays `away`. */
  move?: string[] | ((el: HTMLElement) => string[]);
  /** true: from unseen to however visible it is. Numbers: exactly those, ending on the last. */
  fade?: true | number[];
  /** It ends where `move` ends and is gone from there: for what is unseen at rest and does not fade out */
  away?: true;
  /** Filters on the way, added to the element's own; home is implied by the last one given */
  light?: string[];
  clip?: string[];
  /** Any one other property, first to last */
  slide?: { property: 'top'; values: string[] };
  /** Delay between one element of the part and the next, and which goes first */
  each?: number;
  order?: (a: HTMLElement, b: HTMLElement) => number;
  origin?: string | string[];
  ease?: string;
  /** How each step of `move` is taken, where the whole is even: a swing slows at both of its ends */
  stepEase?: string;
}

export interface Arrival {
  beats: Beat[];
  sounds: Array<{ at: number; sfx: SoundEffectType; /** also heard in Lite Mode */ main?: true }>;
  /** From here on a click reaches the event, since everything that can be chosen is in place */
  open: number;
}

const OUT = 'cubic-bezier(0.16, 1, 0.3, 1)';
const FALL = 'cubic-bezier(0.55, 0, 0.9, 0.55)';
const SWING = 'ease-in-out';
/** However large the deck, its cards are all down within this */
const TRAY_CARDS_MS = 260;

const quake = (at: number, px: number): Beat => ({
  part: 'stage',
  at,
  ms: 260,
  ease: 'linear',
  move: [`translateY(${px}px)`, `translate(${-px * 0.6}px, ${-px * 0.7}px)`, `translate(${px * 0.4}px, ${px * 0.4}px)`, `translateY(${-px * 0.2}px)`],
});
const head = (at: number): Beat => ({ part: 'head', at, ms: 420, fade: true, move: ['translateY(-9px)'], ease: OUT });
/** The Merchant comes out of the dark of his own shop */
const merchant = (ms: number): Beat => ({ part: 'merchant', at: 0, ms, fade: true, light: ['brightness(0.05)', 'brightness(1)'], ease: OUT });
/** What hangs from a boss at home, still swinging from its last step */
const hangs = (at: number, from: number): Beat => ({
  part: 'hang', at, ms: 2200, each: 70, ease: 'linear', stepEase: SWING,
  move: [1, -0.75, 0.5, -0.3, 0.12].map((k) => `rotate(${(k * from).toFixed(1)}deg)`),
});
/** She lets herself down on a thread, in two reaches */
const descends = (at: number): Beat => ({
  part: 'host', at, ms: 820, ease: 'linear', stepEase: SWING, origin: '50% -30%',
  move: ['translateY(-740px) rotate(1.4deg)', 'translateY(-330px) rotate(-1.2deg)', 'translateY(-306px) rotate(-1deg)', 'translateY(8px) rotate(0.5deg)'],
});
const words = (at: number): Beat => ({ part: 'words', at, ms: 320, fade: true });
const tray = (at: number): Beat[] => [
  { part: 'tray', at, ms: 420, fade: true, move: ['translateX(30px)'], ease: OUT },
  { part: 'tray-card', at: at + 140, ms: 240, each: TRAY_CARDS_MS, fade: true, move: ['translateY(-16px) rotate(-2deg)'], ease: OUT },
];
/** Parts whose stagger is shared out between however many there are, rather than fixed */
export const SHARED_STAGGER = new Set(['tray-card']);

/** From the gap in the fence on the left to where this sheep will graze, hopping */
const trotIn = (sheep: HTMLElement): string[] => {
  const pen = sheep.offsetParent as HTMLElement | null;
  if (!pen) return ['none'];
  const dx = -(sheep.offsetLeft - pen.clientWidth * 0.02);
  const dy = pen.clientHeight * 0.52 - sheep.offsetTop;
  return [1, 0.86, 0.7, 0.55, 0.4, 0.26, 0.12].map(
    (left, i) => `translate(${(dx * left).toFixed(1)}px, ${(dy * left - (i % 2 ? 9 : 0)).toFixed(1)}px) rotate(${i % 2 ? -4 : 3}deg)`
  );
};
const furthestFirst = (a: HTMLElement, b: HTMLElement) => b.offsetLeft - a.offsetLeft;

/** Hairlines drawn outward from the title, and the light coming up over the whole room */
const rules = (at: number): Beat[] => [
  { part: 'rule-l', at, ms: 460, fade: true, move: ['scaleX(0)'], origin: '100% 50%', ease: OUT },
  { part: 'rule-r', at, ms: 460, fade: true, move: ['scaleX(0)'], origin: '0% 50%', ease: OUT },
];
const light = (ms: number): Beat => ({ part: 'gloom', at: 0, ms, fade: [1, 0.55, 0], ease: 'ease-out' });
/** Cards turned up one after another: the back goes edge-on, then the face comes round */
const turnUp = (at: number, each: number): Beat[] => [
  { part: 'back', at, ms: 120, each, fade: [1, 1, 1, 0], move: ['perspective(620px) rotateY(0deg)', 'perspective(620px) rotateY(90deg)'], ease: 'ease-in' },
  { part: 'face', at: at + 120, ms: 210, each, move: ['perspective(620px) rotateY(-90deg)', 'perspective(620px) rotateY(9deg) scale(1.03)'], ease: 'ease-out' },
];

/** The three of a lineage lie squared up in the middle before they are fanned out: how far each is from there */
const fromPile = (card: HTMLElement): string[] => {
  const cards = Array.from(card.parentElement?.querySelectorAll<HTMLElement>('[data-arrive="fan"]') ?? []);
  const side = 1 - cards.indexOf(card);
  const pile = `translateX(${side * 116}px) rotate(${side * 5 + 3}deg)`;
  return [`translateY(-250px) ${pile}`, pile, pile];
};

export const ARRIVALS: Partial<Record<ScreenState, Arrival>> = {
  // The chapel: the basin fills, the candles catch, the first bubble bursts
  EVENT_CAMPFIRE: {
    beats: [
      { part: 'prop', at: 0, ms: 460, fade: true, light: ['brightness(0.1)', 'brightness(1)'], move: ['translateY(14px)'], ease: OUT },
      { part: 'pool', at: 260, ms: 520, fade: [0, 1, 1], move: ['translateY(9px) scale(0.18, 0.12)', 'translateY(3px) scale(0.8, 0.7)'], ease: 'ease-out' },
      { part: 'flame', at: 520, ms: 330, each: 170, fade: [0, 1, 1, 1], move: ['scale(0.3, 0)', 'scale(1.3, 1.45)', 'scale(0.92, 0.9)'], origin: '50% 100%' },
      { part: 'bubble', at: 700, ms: 330, fade: [0, 1, 1, 0], move: ['translateY(6px) scale(0.2)', 'translateY(0) scale(1)', 'translateY(-3px) scale(1.12)', 'translateY(-4px) scale(1.7)'], ease: 'linear' },
      { part: 'spray', at: 980, ms: 260, fade: [1, 0], move: ['scale(0.3)', 'scale(1.5)'], ease: 'ease-out' },
      { part: 'steam', at: 900, ms: 300, fade: true },
      { part: 'slot', at: 860, ms: 320, fade: true, move: ['translateY(-12px)'], ease: OUT },
      head(420),
      ...tray(560),
      words(820),
    ],
    sounds: [
      { at: 240, sfx: 'basin_fill', main: true },
      { at: 520, sfx: 'candle_catch' },
      { at: 690, sfx: 'candle_catch' },
      { at: 960, sfx: 'bubble_burst' },
    ],
    open: 1000,
  },

  // Crest transfer: the slab grinds in, its circle burns itself on, the candles light
  EVENT_ALTAR: {
    beats: [
      { part: 'prop', at: 20, ms: 560, fade: [0, 1, 1, 1, 1], move: ['translateX(-190px)', 'translateX(-104px)', 'translateX(-88px)', 'translateX(-14px)'], ease: 'linear' },
      { part: 'prop', at: 20, ms: 900, light: ['brightness(0.34) saturate(0.1)', 'brightness(0.4) saturate(0.1)', 'brightness(0.45) saturate(0.1)', 'brightness(1) saturate(1)'], ease: 'linear' },
      quake(580, 4),
      { part: 'ring', at: 600, ms: 520, fade: [0, 1, 0.75, 0], ease: 'ease-out' },
      { part: 'spark', at: 720, ms: 340, each: 70, fade: [0, 1, 0], move: ['scale(0.2)', 'scale(1.2)', 'scale(0.9)'] },
      { part: 'slot', at: 780, ms: 320, each: 110, fade: true, move: ['translateY(-14px)'], ease: OUT },
      head(460),
      ...tray(560),
      words(820),
    ],
    sounds: [
      { at: 10, sfx: 'slab_grind', main: true },
      { at: 575, sfx: 'pawn_land' },
      { at: 640, sfx: 'candle_catch' },
    ],
    open: 960,
  },

  // The bone altar stacks itself, then something inside it looks up
  EVENT_BONE_LORD: {
    beats: [
      { part: 'slice-l', at: 20, ms: 230, each: 200, fade: [0, 1, 1], move: ['translate(-170px, -46px) rotate(-11deg)', 'translate(-20px, -20px) rotate(-3deg)'], ease: FALL },
      { part: 'slice-r', at: 120, ms: 230, each: 200, fade: [0, 1, 1], move: ['translate(170px, -46px) rotate(11deg)', 'translate(20px, -20px) rotate(3deg)'], ease: FALL },
      { part: 'prop', at: 0, ms: 652, fade: [0, 0], ease: 'linear' },
      quake(650, 5),
      { part: 'heat', at: 660, ms: 560, fade: [0, 0.95, 0.4, 0], clip: ['inset(100% 0 0 0)', 'inset(0 0 0 0)', 'inset(0 0 0 0)', 'inset(0 0 0 0)'], ease: 'ease-out' },
      { part: 'gaze', at: 760, ms: 520, fade: [0, 1, 1, 0], move: ['scale(1, 0.1)', 'scale(1, 1)', 'scale(1, 1)'], ease: 'ease-out' },
      { part: 'slot', at: 860, ms: 320, fade: true, move: ['translateY(-14px)'], ease: OUT },
      head(460),
      ...tray(560),
      words(840),
    ],
    sounds: [
      { at: 230, sfx: 'bone', main: true },
      { at: 330, sfx: 'bone' },
      { at: 430, sfx: 'bone' },
      { at: 530, sfx: 'bone' },
      { at: 645, sfx: 'pawn_land' },
    ],
    open: 980,
  },

  // The anvil falls, the floor jumps, and its runes heat from the base up
  EVENT_ANVIL: {
    beats: [
      { part: 'prop', at: 60, ms: 270, move: ['translateY(-620px)'], ease: FALL },
      { part: 'prop', at: 60, ms: 1000, light: ['brightness(0.5) saturate(0.08)', 'brightness(0.55) saturate(0.08)', 'brightness(1) saturate(1)'], ease: 'ease-in' },
      quake(330, 9),
      { part: 'dust', at: 330, ms: 460, fade: [0.85, 0.5, 0], move: ['scale(0.3, 0.5)', 'scale(1.1, 1)', 'scale(1.45, 1.25)'], ease: 'ease-out' },
      { part: 'heat', at: 480, ms: 720, fade: [0, 1, 0.8, 0], clip: ['inset(100% 0 0 0)', 'inset(45% 0 0 0)', 'inset(0 0 0 0)', 'inset(0 0 0 0)'], ease: 'linear' },
      { part: 'slot', at: 800, ms: 320, fade: true, move: ['translateY(-14px)'], ease: OUT },
      head(460),
      ...tray(540),
      words(780),
    ],
    sounds: [
      { at: 325, sfx: 'anvil_drop', main: true },
      { at: 640, sfx: 'candle_catch' },
    ],
    open: 940,
  },

  // Threads shoot across the loom, pull tight, and the needle runs through them once
  EVENT_MYCOLOGIST: {
    beats: [
      { part: 'prop', at: 0, ms: 420, fade: true, light: ['brightness(0.15)', 'brightness(1)'], move: ['translateY(16px)'], ease: OUT },
      { part: 'thread', at: 260, ms: 760, each: 55, fade: [0, 1, 1, 1, 1, 0.8, 0], ease: 'linear' },
      { part: 'thread', at: 260, ms: 150, each: 55, clip: ['inset(0 100% 0 0)', 'inset(0 0 0 0)'], ease: 'ease-out' },
      { part: 'thread', at: 410, ms: 300, each: 55, move: ['translateY(3px)', 'translateY(-2.4px)', 'translateY(1.6px)', 'translateY(-0.8px)'], ease: 'linear' },
      { part: 'needle', at: 620, ms: 300, fade: [0, 1, 1, 0], move: ['translateX(-250px)', 'translateX(-90px)', 'translateX(90px)', 'translateX(250px)'], ease: 'linear' },
      { part: 'slot', at: 820, ms: 300, each: 110, fade: true, move: ['translateY(-20px) scale(1.06)'], ease: OUT },
      head(420),
      ...tray(560),
      words(840),
    ],
    sounds: [
      { at: 265, sfx: 'thread_snap', main: true },
      { at: 375, sfx: 'thread_snap' },
      { at: 485, sfx: 'thread_snap' },
      { at: 630, sfx: 'thread_pull' },
    ],
    open: 960,
  },

  // A cloth is unrolled over the bench, the poppet slumps onto its cushion, the scraps are pinned down
  EVENT_BUILD_TOTEM: {
    beats: [
      { part: 'cushion', at: 0, ms: 300, fade: true },
      { part: 'prop', at: 60, ms: 620, fade: [0, 1, 1, 1, 1], move: ['translateY(-110px) rotate(-7deg)', 'translateY(0) rotate(6deg)', 'translateY(0) rotate(-3.5deg)', 'translateY(0) rotate(1.4deg)'], origin: '50% 96%', ease: SWING },
      { part: 'cloth', at: 160, ms: 440, clip: ['inset(0 0 100% 0)', 'inset(0 0 0% 0)'], ease: 'ease-in-out' },
      { part: 'roll', at: 160, ms: 440, fade: [1, 1, 1, 1, 0], slide: { property: 'top', values: ['0%', '100%'] }, ease: 'ease-in-out' },
      { part: 'choice', at: 580, ms: 260, each: 130, fade: true, move: ['translateY(-34px) rotate(-5deg) scale(1.08)', 'translateY(2px) rotate(1deg) scale(0.99)'], ease: 'ease-in' },
      descends(40),
      head(360),
      words(860),
    ],
    sounds: [
      { at: 170, sfx: 'cloth_pull', main: true },
      { at: 710, sfx: 'talisman_prick' },
      { at: 840, sfx: 'talisman_prick' },
      { at: 970, sfx: 'talisman_prick' },
    ],
    open: 980,
  },

  // The press creaks open and lets go of one drop of ink
  EVENT_GOOBERT: {
    beats: [
      { part: 'prop', at: 0, ms: 380, fade: true, light: ['brightness(0.12)', 'brightness(1)'], ease: OUT },
      { part: 'platen', at: 0, ms: 380, fade: true, ease: OUT },
      {
        part: 'platen', at: 0, ms: 780, ease: 'ease-out',
        move: ['translateY(156px)', 'translateY(156px)', 'translateY(150px)', 'translateY(96px)', 'translateY(92px)', 'translateY(30px)', 'translateY(-7px)'],
      },
      { part: 'drop', at: 760, ms: 230, fade: [1, 1, 0.9], move: ['translateY(-128px) scale(0.7)', 'translateY(-104px) scale(1)'], ease: FALL },
      { part: 'splat', at: 985, ms: 320, fade: [0.95, 0.6, 0], move: ['scale(0.2)', 'scale(1)', 'scale(1.25)'], ease: 'ease-out' },
      { part: 'slot', at: 900, ms: 320, each: 90, fade: true, move: ['translateY(-14px)'], ease: OUT },
      { part: 'host', at: 160, ms: 520, fade: [0, 1, 1, 1], move: ['translate(-210px, 0) rotate(-7deg)', 'translate(-96px, -16px) rotate(4deg)', 'translate(-24px, 0) rotate(-3deg)', 'translate(4px, -7px) rotate(2deg)'], origin: '45% 100%', ease: 'ease-out' },
      hangs(300, 24),
      head(420),
      ...tray(560),
      words(860),
    ],
    sounds: [
      { at: 230, sfx: 'press_creak', main: true },
      { at: 980, sfx: 'bubble_burst' },
    ],
    open: 1020,
  },

  // An empty pen, then hooves
  EVENT_FLOCK: {
    beats: [
      { part: 'pen', at: 0, ms: 360, fade: true, light: ['brightness(0.2)', 'brightness(1)'], ease: OUT },
      { part: 'sheep', at: 190, ms: 640, each: 46, order: furthestFirst, move: trotIn, ease: 'linear' },
      { part: 'sheep', at: 190, ms: 170, each: 46, order: furthestFirst, fade: true },
      { part: 'host', at: 60, ms: 780, fade: true, light: ['brightness(0.02)', 'brightness(1)'], ease: OUT },
      hangs(60, 13),
      head(300),
      words(780),
    ],
    sounds: [
      { at: 190, sfx: 'hooves', main: true },
      { at: 420, sfx: 'sheep_baa' },
      { at: 980, sfx: 'sheep_baa' },
    ],
    open: 1200,
  },

  // A bell, and the triptych opens
  EVENT_CAVE_TRIAL: {
    beats: [
      { part: 'frame', at: 0, ms: 440, fade: true, light: ['brightness(0.25)', 'brightness(1)'], ease: OUT },
      { part: 'choice', at: 340, ms: 620, each: 170, fade: [0, 1, 1, 1], light: ['brightness(0.04) saturate(0.2)', 'brightness(1.7) saturate(1.3)', 'brightness(1) saturate(1)'], ease: 'ease-out' },
      { part: 'host', at: 60, ms: 780, fade: true, light: ['brightness(0.02)', 'brightness(1)'], ease: OUT },
      hangs(60, 13),
      head(180),
      words(900),
    ],
    sounds: [
      { at: 260, sfx: 'church_bell', main: true },
    ],
    open: 960,
  },

  // The cloth is whipped off the shelf and each relic is set down
  EVENT_ITEMS: {
    beats: [
      merchant(620),
      { part: 'frame', at: 0, ms: 360, fade: true, light: ['brightness(0.3)', 'brightness(1)'], ease: OUT },
      {
        part: 'cover', at: 0, ms: 760, fade: [1, 1, 1, 1, 1, 0], ease: 'linear',
        move: ['none', 'none', 'none', 'translate(-3%, 3px) skewX(3deg)', 'translate(38%, -8px) skewX(-13deg)', 'translate(110%, -22px) skewX(-20deg)'],
      },
      { part: 'relic', at: 640, ms: 230, each: 130, fade: true, move: ['translateY(-34px) rotate(-7deg)', 'translateY(2px) rotate(1deg)'], ease: 'ease-in' },
      head(200),
      words(840),
    ],
    sounds: [
      { at: 380, sfx: 'cloth_pull', main: true },
      { at: 855, sfx: 'set_down' },
      { at: 985, sfx: 'set_down' },
      { at: 1115, sfx: 'set_down' },
    ],
    open: 900,
  },

  // The rod drops into place and the patches swing from it
  EVENT_TOTEM_CARVING: {
    beats: [
      { part: 'rod', at: 20, ms: 320, fade: true, move: ['translateY(-90px) rotate(-1.4deg)', 'translateY(5px) rotate(0.5deg)'], ease: 'ease-in' },
      {
        part: 'choice', at: 230, ms: 860, each: 110, fade: [0, 1, 1, 1, 1, 1], ease: SWING, origin: '50% 0%',
        move: ['translateY(-120px) rotate(5deg)', 'translateY(0) rotate(-7deg)', 'translateY(0) rotate(4.4deg)', 'translateY(0) rotate(-2.4deg)', 'translateY(0) rotate(1deg)'],
      },
      { part: 'cloth', at: 640, ms: 360, fade: true, move: ['translateY(14px)'], ease: OUT },
      descends(120),
      head(320),
      words(760),
    ],
    sounds: [
      { at: 330, sfx: 'set_down', main: true },
      { at: 400, sfx: 'talisman_prick' },
      { at: 510, sfx: 'talisman_prick' },
      { at: 620, sfx: 'talisman_prick' },
    ],
    open: 860,
  },

  // Three packs slid over the counter, then the wax
  EVENT_COST_BARGAIN: {
    beats: [
      merchant(620),
      { part: 'choice', at: 60, ms: 420, each: 120, fade: [0, 1, 1], move: ['translate(620px, 24px) rotate(19deg)', 'translate(60px, 3px) rotate(3deg)'], ease: OUT },
      { part: 'seal', at: 600, ms: 150, each: 130, fade: [0, 1], move: ['translateY(-18px) scale(1.75)'], ease: 'ease-in' },
      { part: 'choice', at: 750, ms: 170, each: 130, move: ['translateY(4px)', 'translateY(-1px)'], ease: 'ease-out' },
      head(320),
      words(820),
    ],
    sounds: [
      { at: 70, sfx: 'draw', main: true },
      { at: 190, sfx: 'draw' },
      { at: 310, sfx: 'draw' },
      { at: 740, sfx: 'seal_press' },
      { at: 870, sfx: 'seal_press' },
      { at: 1000, sfx: 'seal_press' },
    ],
    open: 940,
  },

  // The first thing a run shows: a slab comes down, a pile of three is dropped on it, fanned out and turned up
  DECK_SELECT: {
    beats: [
      light(900),
      { part: 'slab', at: 40, ms: 260, fade: [0, 1, 1], move: ['translateY(-70px)', 'translateY(-26px)'], ease: FALL },
      quake(300, 5),
      { part: 'fan', at: 330, ms: 620, fade: [0, 1, 1, 1], move: fromPile, ease: 'cubic-bezier(0.3, 0, 0.2, 1)' },
      ...turnUp(960, 120),
      ...rules(260),
      head(200),
      { part: 'status', at: 420, ms: 340, fade: true, move: ['translateY(-8px)'], ease: OUT },
      { part: 'arrow-l', at: 760, ms: 320, fade: true, move: ['translateX(26px)'], ease: OUT },
      { part: 'arrow-r', at: 760, ms: 320, fade: true, move: ['translateX(-26px)'], ease: OUT },
      { part: 'tile', at: 480, ms: 300, each: 48, fade: true, move: ['translateY(26px)', 'translateY(-2px)'], ease: OUT },
      { part: 'divider', at: 900, ms: 420, fade: true, move: ['scaleX(0)'], ease: OUT },
      { part: 'name', at: 1080, ms: 380, fade: true, move: ['translateY(8px)'], ease: OUT },
      words(560),
    ],
    sounds: [
      { at: 295, sfx: 'slab_drop', main: true },
      { at: 520, sfx: 'draw' },
      { at: 740, sfx: 'draw' },
      { at: 1050, sfx: 'flip' },
      { at: 1170, sfx: 'flip' },
      { at: 1290, sfx: 'flip' },
    ],
    open: 1150,
  },

  // Two trays pushed together over the trader's table, pelts thrown down, and the wares dealt and turned up
  DRAFT: {
    beats: [
      light(760),
      { part: 'table-l', at: 0, ms: 360, fade: [0, 1, 1, 1], move: ['translateX(-420px)', 'translateX(-150px)', 'translateX(-22px)'], ease: 'ease-in' },
      { part: 'table-r', at: 0, ms: 360, fade: [0, 1, 1, 1], move: ['translateX(420px)', 'translateX(150px)', 'translateX(22px)'], ease: 'ease-in' },
      quake(360, 4),
      { part: 'mine', at: 330, ms: 260, each: 60, fade: true, move: ['translateY(-26px) rotate(-4deg)'], ease: OUT },
      { part: 'pelt', at: 560, ms: 230, each: 130, fade: [0, 1, 1], move: ['translate(-60px, -90px) rotate(-16deg)', 'translateY(3px) rotate(1.5deg)'], ease: 'ease-in' },
      { part: 'deal', at: 420, ms: 280, each: 42, fade: [0, 1, 1, 1], move: ['translate(190px, -230px) rotate(24deg)', 'translate(14px, -16px) rotate(3deg)'], ease: 'ease-out' },
      ...turnUp(880, 42),
      ...rules(300),
      head(240),
      { part: 'status', at: 460, ms: 340, fade: true, move: ['translateY(-8px)'], ease: OUT },
      words(900),
    ],
    sounds: [
      { at: 355, sfx: 'set_down', main: true },
      { at: 470, sfx: 'draw' },
      { at: 580, sfx: 'draw' },
      { at: 690, sfx: 'draw' },
      { at: 785, sfx: 'cloth_drop' },
      { at: 960, sfx: 'flip' },
      { at: 1090, sfx: 'flip' },
      { at: 1220, sfx: 'flip' },
    ],
    open: 1200,
  },

  // Eyes open in the dark, then each creature steps out of it
  EVENT_CARD_CHOICE: {
    beats: [
      { part: 'choice', at: 0, ms: 340, each: 40, fade: true },
      { part: 'eyes', at: 230, ms: 560, each: 120, fade: [0, 1, 1, 1, 1, 0], move: ['scale(1, 0)', 'scale(1, 1)', 'scale(1, 1)', 'scale(1, 0.08)', 'scale(1, 1)'], ease: 'linear' },
      { part: 'card', at: 680, ms: 380, each: 120, fade: [0, 1, 1], light: ['brightness(0)', 'brightness(0.35)', 'brightness(1)'], move: ['translateY(16px) scale(0.84)', 'translateY(5px) scale(0.95)'], ease: 'ease-out' },
      { part: 'caption', at: 880, ms: 300, each: 120, fade: true },
      head(280),
      words(900),
    ],
    sounds: [
      { at: 220, sfx: 'eyes_open', main: true },
      { at: 700, sfx: 'flip' },
      { at: 820, sfx: 'flip' },
      { at: 940, sfx: 'flip' },
    ],
    open: 1060,
  },
};
