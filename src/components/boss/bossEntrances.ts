import type { Arrival, Beat } from '../event/eventArrivals';
import type { BossName } from './BossFigure';

/**
 * How each boss arrives, as data (see event/eventArrivals.ts for what a beat is). Times are milliseconds from the moment
 * the curtains start to part; they are half open at about 350. `full` is for the first meeting, `brief` for later ones.
 * What each part is lies in BossScenery.tsx.
 */
const OUT = 'cubic-bezier(0.16, 1, 0.3, 1)';
const FALL = 'cubic-bezier(0.55, 0, 0.9, 0.55)';
const SWING = 'ease-in-out';

const quake = (at: number, px: number): Beat => ({
  part: 'stage', at, ms: 280, ease: 'linear',
  move: [`translateY(${px}px)`, `translate(${-px * 0.6}px, ${-px * 0.7}px)`, `translate(${px * 0.4}px, ${px * 0.4}px)`, `translateY(${-px * 0.2}px)`],
});
const words = (at: number): Beat[] => [
  { part: 'eyebrow', at, ms: 360, fade: true, move: ['translateY(8px)'], ease: OUT },
  { part: 'subtitle', at: at + 160, ms: 420, fade: true },
  { part: 'hint', at: at + 420, ms: 420, fade: true },
];
/** What hangs from the figure, still swinging from its last step */
const hangs = (at: number, ms: number, from: number): Beat => ({
  part: 'hang', at, ms, each: 70, ease: 'linear', stepEase: SWING,
  move: [1, -0.82, 0.6, -0.42, 0.26, -0.12].map((k) => `rotate(${(k * from).toFixed(1)}deg)`),
});

/** Which letter of the name this is, counted from the left */
const numberOf = (letter: HTMLElement) => Number(/\bl(\d+)\b/.exec(letter.dataset.arrive ?? '')?.[1] ?? 0);
/** Bones come rolling along the floor from whichever side is nearer, turning as far as they travel */
const roll = (letter: HTMLElement): string[] => {
  const n = numberOf(letter);
  const side = n < 5 ? -1 : 1;
  const far = 560 + ((n * 37) % 5) * 60;
  return [1, 0.55, 0.22, 0.05].map((k, i) => `translate(${side * far * k}px, ${[0, -26, 0, -7][i]}px) rotate(${side * 400 * k}deg)`);
};

/** From the top of a slam to the platen meeting the paper, and from one of its steps to the next */
const HIT = 96;
const SLAM = [-760, 0, 0, -60, -420, -760];
const SLAMS = [0, 1, 2].map((n) => 560 + n * SLAM.length * HIT);
/** The press comes down on the sheet and goes up again. All its slams are one beat: a second one, waiting, would hide the first. */
const slams = (at: number, times: number): Beat => {
  const steps = Array.from({ length: times }, () => SLAM).flat();
  return { part: 'platen', at, ms: (steps.length - 1) * HIT, fade: [1, 1], away: true, ease: 'linear', move: steps.map((y) => `translateY(${y}px)`) };
};

export const ENTRANCES: Record<BossName, { full: Arrival; brief: Arrival }> = {
  // Threads shoot across the dark and pull tight, she climbs down them, and her needle sews her name
  weaver: {
    full: {
      beats: [
        { part: 'room', at: 200, ms: 900, fade: true },
        { part: 'strand', at: 420, ms: 170, each: 48, fade: [0, 1, 1], move: ['scaleX(0)'], ease: 'ease-out' },
        { part: 'strand', at: 640, ms: 380, each: 48, move: ['translateY(3px)', 'translateY(-2px)', 'translateY(1px)'], ease: 'ease-out' },
        {
          part: 'boss', at: 1050, ms: 1350, ease: 'linear', stepEase: SWING,
          move: [
            'translateY(-740px) rotate(1.4deg)', 'translateY(-480px) rotate(-1.4deg)', 'translateY(-455px) rotate(-1.2deg)',
            'translateY(-215px) rotate(1.2deg)', 'translateY(-192px) rotate(1deg)', 'translateY(14px) rotate(-0.6deg)',
          ],
          origin: '50% -40%',
        },
        { part: 'boss', at: 1050, ms: 1500, light: ['brightness(0.12)', 'brightness(0.25)', 'brightness(1)'], ease: 'linear' },
        { part: 'letter', at: 2420, ms: 150, each: 125, clip: ['inset(0 100% 0 0)', 'inset(0 0 0 0)'], ease: 'linear' },
        { part: 'seam', at: 2420, ms: 1150, clip: ['inset(-6px 100% -6px 0)', 'inset(-6px 0 -6px 0)'], ease: 'linear' },
        {
          part: 'needle', at: 2400, ms: 1190, fade: [1, 1], away: true, ease: 'linear',
          move: Array.from({ length: 19 }, (_, i) => `translate(${(i / 18) * 830}px, ${i % 2 ? 58 : -30}px) rotate(${i % 2 ? 16 : -10}deg)`),
        },
        // The thread is cut, and the needle falls from where its last stitch left it
        { part: 'cut', at: 3590, ms: 420, fade: [1, 1, 0], move: ['translateY(-30px) rotate(-10deg)', 'translateY(60px) rotate(14deg)', 'translateY(300px) rotate(38deg)'], ease: FALL },
        ...words(3560),
      ],
      sounds: [
        { at: 420, sfx: 'thread_snap' }, { at: 560, sfx: 'thread_snap' }, { at: 720, sfx: 'thread_snap' }, { at: 900, sfx: 'thread_snap' },
        { at: 1080, sfx: 'thread_pull', main: true }, { at: 1560, sfx: 'thread_pull' }, { at: 2010, sfx: 'thread_pull' },
        ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ at: 2450 + n * 125, sfx: 'stitch_once' as const })),
        { at: 3600, sfx: 'shears_cut' },
      ],
      open: Infinity,
    },
    brief: {
      beats: [
        { part: 'room', at: 200, ms: 500, fade: true },
        { part: 'strand', at: 300, ms: 150, each: 16, fade: [0, 1, 1], move: ['scaleX(0)'], ease: 'ease-out' },
        { part: 'boss', at: 420, ms: 620, move: ['translateY(-700px)', 'translateY(-90px)', 'translateY(9px)'], ease: OUT, origin: '50% -40%' },
        { part: 'letter', at: 860, ms: 90, each: 48, clip: ['inset(0 100% 0 0)', 'inset(0 0 0 0)'], ease: 'linear' },
        { part: 'seam', at: 860, ms: 470, clip: ['inset(-6px 100% -6px 0)', 'inset(-6px 0 -6px 0)'], ease: 'linear' },
        ...words(1120),
      ],
      sounds: [{ at: 320, sfx: 'thread_snap' }, { at: 480, sfx: 'thread_pull', main: true }, ...[0, 1, 2, 3, 4].map((n) => ({ at: 880 + n * 96, sfx: 'stitch_once' as const }))],
      open: Infinity,
    },
  },

  // Three tolls, each lighting him further up; his name is branded in, and the last toll puts the candles out
  zealot: {
    full: {
      beats: [
        { part: 'room', at: 200, ms: 1900, fade: [0, 0.25, 0.2, 0.6, 0.55, 1], ease: 'linear' },
        // Peaks at 700, 1500 and 2300, when the bell is struck
        {
          part: 'boss', at: 460, ms: 2160, ease: 'linear',
          light: [0.02, 0.3, 0.16, 0.13, 0.55, 0.34, 0.28, 1.2, 1].map((b) => `brightness(${b})`),
        },
        { part: 'glow', at: 460, ms: 2160, fade: [0, 0.5, 0.2, 0.2, 0.8, 0.4, 0.4, 1, 0.8], ease: 'linear' },
        { part: 'ring', at: 700, ms: 900, each: 800, fade: [0, 0.6, 0.25, 0], move: ['scale(0.15)', 'scale(0.8)', 'scale(1.5)', 'scale(2)'], ease: 'ease-out' },
        { part: 'stage', at: 700, ms: 220, move: ['translateY(2px)', 'translateY(-1px)'] },
        { part: 'stage', at: 1500, ms: 220, move: ['translateY(3px)', 'translateY(-1px)'] },
        quake(2300, 5),
        hangs(420, 3700, 17),
        { part: 'puff', at: 700, ms: 2100, each: 260, fade: [0, 0.5, 0.3, 0], move: ['translate(-20px, 20px) scale(0.3)', 'translate(-90px, -60px) scale(0.9)', 'translate(-220px, -130px) scale(1.5)', 'translate(-380px, -190px) scale(2.1)'], ease: 'linear' },
        { part: 'letter', at: 2360, ms: 620, each: 62, fade: [0, 1, 1, 1], light: ['brightness(4) sepia(1) saturate(5)', 'brightness(2.2) sepia(0.7) saturate(3)', 'none'], ease: 'ease-out' },
        { part: 'ember', at: 2360, ms: 1300, each: 62, fade: [0, 1, 0.5, 0], ease: 'ease-out' },
        {
          part: 'flame', at: 400, ms: 3000, each: 30, ease: 'linear', origin: '50% 100%', fade: [0, 0.7, 0.55, 0.85, 0.7, 0.85, 1, 0.9, 1, 1, 0],
          move: ['scale(0.4)', 'scale(1.1, 1.25)', 'scale(0.9)', 'skewX(5deg)', 'scale(1.1, 1.25)', 'scale(0.92)', 'skewX(-4deg)', 'scale(1.15, 1.35)', 'scale(0.95)', 'skewX(4deg)', 'skewX(-55deg) scale(0.6, 0.2)'],
        },
        { part: 'wisp', at: 3420, ms: 900, each: 34, fade: [0, 0.55, 0], move: ['translateY(6px) scaleY(0.3)', 'translate(4px, -14px)', 'translate(12px, -40px)'], ease: 'ease-out' },
        ...words(3240),
      ],
      sounds: [
        { at: 690, sfx: 'church_bell', main: true }, { at: 1490, sfx: 'church_bell' }, { at: 2290, sfx: 'church_bell' },
        { at: 2380, sfx: 'brand_burn' }, { at: 3230, sfx: 'candles_out' },
      ],
      open: Infinity,
    },
    brief: {
      beats: [
        { part: 'room', at: 200, ms: 600, fade: true },
        { part: 'boss', at: 340, ms: 760, light: ['brightness(0.02)', 'brightness(1.2)', 'brightness(1)'], ease: 'ease-out' },
        { part: 'glow', at: 340, ms: 760, fade: [0, 1, 0.8] },
        hangs(300, 2600, 10),
        { part: 'letter', at: 620, ms: 420, each: 34, fade: [0, 1, 1], light: ['brightness(4) sepia(1) saturate(5)', 'none'], ease: 'ease-out' },
        ...words(980),
      ],
      sounds: [{ at: 380, sfx: 'church_bell', main: true }, { at: 640, sfx: 'brand_burn' }],
      open: Infinity,
    },
  },

  // Two botched prints; the third peels itself off the sheet and bows. One letter of his name goes on upside down.
  begotten: {
    full: {
      beats: [
        { part: 'room', at: 200, ms: 600, fade: true },
        { part: 'sheet', at: 300, ms: 260, move: ['translateY(-620px) rotate(5deg)', 'translateY(6px)'], ease: 'ease-in' },
        slams(SLAMS[0], SLAMS.length),
        ...SLAMS.map((at, i) => quake(at + HIT, [4, 6, 9][i])),
        { part: 'print1', at: SLAMS[0] + HIT, ms: SLAMS[1] - SLAMS[0], fade: [1, 1, 0.9], ease: 'linear' },
        { part: 'print2', at: SLAMS[1] + HIT, ms: SLAMS[2] - SLAMS[1], fade: [1, 1, 0.9], ease: 'linear' },
        { part: 'ghost', at: SLAMS[2] + HIT, ms: 40, fade: true },
        { part: 'boss', at: SLAMS[2] + HIT, ms: 40, fade: true },
        // He stands flat on the paper in one ink, then comes off it, and bows
        {
          part: 'boss', at: SLAMS[2] + HIT, ms: 1500, ease: 'linear', stepEase: SWING, origin: '40% 100%',
          move: ['translateX(-34px) scale(0.95)', 'translateX(-34px) scale(0.95)', 'translateX(-10px) scale(0.99) rotate(-3deg)', 'rotate(7deg)', 'rotate(8deg)', 'rotate(-1deg)'],
        },
        { part: 'boss', at: SLAMS[2] + HIT, ms: 760, light: ['grayscale(1) contrast(1.5) brightness(0.75)', 'grayscale(1) contrast(1.5) brightness(0.75)', 'grayscale(0) contrast(1) brightness(1)'], ease: 'linear' },
        hangs(2250, 2600, 26),
        { part: 'strip', at: 2420, ms: 260, fade: [0, 1, 1], move: ['translateX(-900px)'], ease: OUT },
        { part: 'letter', at: 2680, ms: 100, each: 62, fade: [0, 1, 1], move: ['scale(1.7) rotate(-5deg)', 'scale(0.96)'], ease: 'ease-in' },
        { part: 'wrong', at: 2680 + 4 * 62, ms: 930, fade: [0, 1, 1, 1, 1, 1, 1, 0], ease: 'linear' },
        { part: 'late', at: 3760, ms: 120, fade: [0, 1, 1], move: ['translateY(-60px) scale(3) rotate(-14deg)', 'scale(0.94)'], ease: 'ease-in' },
        quake(3870, 7),
        { part: 'blot', at: 3850, ms: 40, fade: true },
        ...words(3560),
      ],
      sounds: [
        { at: 300, sfx: 'press_creak' },
        ...SLAMS.map((at, i) => ({ at: at + HIT - 12, sfx: 'stamp_press' as const, ...(i === 2 ? { main: true as const } : {}) })),
        { at: 2140, sfx: 'cloth_pull' },
        ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => ({ at: 2760 + n * 62, sfx: 'seal_press' as const })),
        { at: 3850, sfx: 'stamp_press' },
      ],
      open: Infinity,
    },
    brief: {
      beats: [
        { part: 'room', at: 200, ms: 400, fade: true },
        slams(400, 1),
        quake(400 + HIT, 7),
        { part: 'ghost', at: 400 + HIT, ms: 40, fade: true },
        { part: 'boss', at: 400 + HIT, ms: 40, fade: true },
        { part: 'boss', at: 400 + HIT, ms: 620, light: ['grayscale(1) contrast(1.5) brightness(0.75)', 'grayscale(0) contrast(1) brightness(1)'], move: ['translateX(-34px) scale(0.95)', 'rotate(4deg)'], origin: '40% 100%', ease: 'ease-out' },
        hangs(500, 2200, 18),
        { part: 'strip', at: 700, ms: 220, fade: [0, 1, 1], move: ['translateX(-900px)'], ease: OUT },
        { part: 'letter', at: 860, ms: 90, each: 30, fade: [0, 1, 1], move: ['scale(1.7) rotate(-5deg)', 'scale(0.96)'], ease: 'ease-in' },
        { part: 'late', at: 1260, ms: 110, fade: [0, 1, 1], move: ['translateY(-60px) scale(3) rotate(-14deg)', 'scale(0.94)'], ease: 'ease-in' },
        quake(1360, 5),
        ...words(1100),
      ],
      sounds: [{ at: 400 + HIT - 12, sfx: 'stamp_press', main: true }, { at: 900, sfx: 'seal_press' }, { at: 1060, sfx: 'seal_press' }, { at: 1350, sfx: 'stamp_press' }],
      open: Infinity,
    },
  },

  // Every light goes out; hands close on the top of the screen, his face comes down out of the dark, his eyes light
  ossifex: {
    full: {
      beats: [
        { part: 'hall', at: 0, ms: 1050, fade: [0.85, 0.85, 0.3, 0.75, 0.15, 0.5, 0], ease: 'linear' },
        { part: 'hand-l', at: 1120, ms: 240, fade: [0, 1, 1], move: ['translate(-40px, -300px) rotate(9deg)', 'translateY(14px)'], ease: FALL },
        { part: 'hand-r', at: 1430, ms: 240, fade: [0, 1, 1], move: ['translate(40px, -300px) rotate(-9deg)', 'translateY(14px)'], ease: FALL },
        quake(1290, 7),
        quake(1600, 7),
        { part: 'boss', at: 1780, ms: 1350, fade: [0, 1, 1], move: ['translateY(-330px)', 'translateY(-36px)', 'translateY(5px)'], ease: 'cubic-bezier(0.3, 0.1, 0.3, 1)' },
        { part: 'boss', at: 1780, ms: 1500, light: ['brightness(0)', 'brightness(0.12)', 'brightness(0.5)', 'brightness(1)'], ease: 'linear' },
        { part: 'eye', at: 2860, ms: 620, fade: [0, 1, 0.25, 1, 0.75], ease: 'linear' },
        { part: 'room', at: 2860, ms: 900, fade: true },
        { part: 'letter', at: 2560, ms: 640, each: 55, move: roll, fade: [0, 1, 1, 1], ease: 'cubic-bezier(0.25, 0.6, 0.4, 1)' },
        ...words(3640),
      ],
      sounds: [
        { at: 180, sfx: 'candles_out' }, { at: 1000, sfx: 'eyes_open' },
        { at: 1275, sfx: 'bone_grip' }, { at: 1585, sfx: 'bone_grip' },
        { at: 2560, sfx: 'eyes_open', main: true },
        { at: 2800, sfx: 'bones_roll' }, { at: 3380, sfx: 'bone_grip' },
      ],
      open: Infinity,
    },
    brief: {
      beats: [
        { part: 'hall', at: 0, ms: 420, fade: [0.7, 0.2, 0.5, 0], ease: 'linear' },
        { part: 'hand-l', at: 420, ms: 200, fade: [0, 1, 1], move: ['translateY(-300px)', 'translateY(12px)'], ease: FALL },
        { part: 'hand-r', at: 520, ms: 200, fade: [0, 1, 1], move: ['translateY(-300px)', 'translateY(12px)'], ease: FALL },
        quake(660, 7),
        { part: 'boss', at: 560, ms: 700, fade: true, move: ['translateY(-160px)'], light: ['brightness(0.05)', 'brightness(1)'], ease: OUT },
        { part: 'eye', at: 960, ms: 380, fade: [0, 1, 0.4, 0.75], ease: 'linear' },
        { part: 'room', at: 900, ms: 500, fade: true },
        { part: 'letter', at: 640, ms: 460, each: 24, move: roll, fade: [0, 1, 1, 1], ease: 'cubic-bezier(0.25, 0.6, 0.4, 1)' },
        ...words(1120),
      ],
      sounds: [{ at: 610, sfx: 'bone_grip', main: true }, { at: 760, sfx: 'bones_roll' }, { at: 900, sfx: 'eyes_open' }],
      open: Infinity,
    },
  },
};
