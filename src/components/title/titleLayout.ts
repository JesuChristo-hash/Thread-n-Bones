/**
 * Where everything on the title stands. One place for it, because the painted scene, the stills of Lite Mode, the
 * menu's buttons and the logo's hidden ways in must all agree.
 *
 * World units are stage pixels (1280x720) with 0,0 in the middle, y down. `m` is the camera: 0 title, 1 menu.
 */

/** arrival: he comes out of the dark. title: "press any key". menu: the camera has moved in. */
export type TitlePhase = 'arrival' | 'title' | 'menu';
export type TitleWord = 'thread' | 'amp' | 'bones';

export const HALF_W = 640;
export const HALF_H = 360;
/** How much of the crypt is painted beyond each side of the stage, for screens wider than it */
export const WING_W = 220;

/** Size of each word's picture, in cells of CELL pixels (rows are 35 high), with PAD round it */
export const WORDS: Record<TitleWord, { cols: number; rows: number }> = {
  thread: { cols: 76, rows: 9 },
  amp: { cols: 10, rows: 6 },
  bones: { cols: 59, rows: 8 },
};
export const CELL = 20;
export const ROW_H = 35;
export const PAD = 70;

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

const BIG = 6.5;
const SMALL = 5.1;
const ROW = (BIG * 150) / 2;
const LEFT = -518;

/** The menu's first line starts here */
export const MENU = { x: LEFT + 30, y: 127 };
/** How far apart the lines are: six of them must stay clear of the foot of the stage, their hint included */
export const menuRow = (rows: number) => (rows > 5 ? 33 : 38.5);

export const layoutAt = (m: number) => ({
  lord: { x: mix(0, 152, m), y: mix(-160, -128, m), w: mix(1130, 1330, m) },
  words: {
    thread: { x: mix(-ROW + 38 * BIG, LEFT + 38 * SMALL, m), y: mix(166, -20, m), s: mix(BIG, SMALL, m) },
    amp: { x: mix(-ROW + 83.5 * BIG, LEFT + 5 * SMALL, m), y: mix(183, 78, m), s: mix(BIG, SMALL, m) },
    bones: { x: mix(ROW - 29.5 * BIG, LEFT + 45 * SMALL, m), y: mix(166, 68, m), s: mix(BIG, SMALL, m) },
  },
});

export interface StageBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** The box on the stage in which a word of the logo can be pressed. The & is small, so it gets room to be held. */
export const wordBox = (word: TitleWord, m: 0 | 1): StageBox => {
  const at = layoutAt(m).words[word];
  const width = Math.max(96, WORDS[word].cols * at.s);
  const height = Math.max(70, WORDS[word].rows * (ROW_H / CELL) * at.s);
  return { left: at.x + HALF_W - width / 2, top: at.y + HALF_H - height / 2, width, height };
};
