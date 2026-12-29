import React, { useEffect, useRef, useState } from 'react';
import type { SoundEffectType } from '../audio/ChiptuneAudio';
import { waitUntilDrawn } from '../utils/transitionGate';

/**
 * The picture breaks, and another stands behind it. For a scene that ends by being torn away (the first duel).
 *
 * A glitch is a fault in the signal, so nothing here eases: every state stands still for a few frames and is then
 * simply another. First the real picture slips, in bands, with its colours pulled apart (an SVG filter on the stage),
 * and comes back whole in between. Then the signal goes: blocks of bad data (a canvas), more each time, until they
 * cover everything. `onCovered` swaps the screen there. Once that is drawn the blocks drop out the way they came.
 * Lite Mode keeps the canvas and leaves the picture alone; reduced motion gets a short black cut.
 */

type Rect = [x: number, y: number, w: number, h: number];
interface Slip { at: Rect; dx: number }
interface Tear { split: number; slips: Slip[] }

const W = 1280;
const H = 720;

const TEARS: Tear[] = [
  { split: 5, slips: [{ at: [0, 214, W, 26], dx: 46 }, { at: [0, 248, W, 7], dx: -90 }] },
  {
    split: 12,
    slips: [
      { at: [0, 0, W, 58], dx: -34 },
      { at: [0, 96, W, 12], dx: 150 },
      { at: [320, 318, 640, 88], dx: 72 },
      { at: [0, 430, W, 34], dx: -118 },
      { at: [0, 610, W, 9], dx: 210 },
    ],
  },
  {
    split: 20,
    slips: [
      { at: [0, 40, W, 116], dx: 64 },
      { at: [640, 156, 640, 60], dx: -160 },
      { at: [0, 262, W, 14], dx: 240 },
      { at: [0, 300, W, 150], dx: -52 },
      { at: [160, 470, 480, 74], dx: 128 },
      { at: [0, 566, W, 40], dx: -196 },
      { at: [0, 664, W, 56], dx: 38 },
    ],
  },
];

interface Beat {
  ms: number;
  /** Which tear the picture has, if any */
  tear?: number;
  /** How much of the screen is bad data, 0 to 1 */
  bad?: number;
}

const BREAKING: Beat[] = [
  { ms: 70, tear: 0 },
  { ms: 130 },
  { ms: 60, tear: 1 },
  { ms: 50, tear: 0, bad: 0.05 },
  { ms: 150 },
  { ms: 60, tear: 2, bad: 0.1 },
  { ms: 60, tear: 1, bad: 0.24 },
  { ms: 60, tear: 2, bad: 0.46 },
  { ms: 60, tear: 2, bad: 0.76 },
];
const MENDING: Beat[] = [
  { ms: 60, bad: 0.72 },
  { ms: 60, tear: 2, bad: 0.4 },
  { ms: 60, tear: 1, bad: 0.17 },
  { ms: 110 },
  { ms: 50, tear: 1, bad: 0.04 },
  { ms: 140 },
  { ms: 60, tear: 0 },
];
/** While covered a few rows are read wrong again this often; the rest stands, so the screen never flashes */
const COVERED_BEAT_MS = 90;
const COVERED_MIN_MS = 420;
const BLACK_CUT_MS = 160;

/** Unread data: magentas and violet, then the raw red, green and blue under them */
const EARLY = ['#e01fc4', '#c81bd8', '#7a18e8', '#4a14b8', '#e01fc4', '#56dcee', '#d81a55', '#1c22a8', '#f0a8ea', '#7a18e8'];
const LATE = ['#d8101a', '#c00c14', '#0c0a0c', '#d8101a', '#14b83a', '#8a0a10', '#d8101a', '#1a2ad0', '#cf1fae', '#22c4d6', '#a50d14', '#0c0a0c', '#d9b62e'];

const hash = (a: number, b: number, c = 0) => {
  let h = Math.imul(a + 11, 374761393) ^ Math.imul(b + 7, 668265263) ^ Math.imul(c + 3, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/** Block edges: uneven, as in a torn file, but always the same ones */
const COLS = [0, 72, 208, 256, 452, 700, 748, 930, 1096, 1180, W];
const ROWS = [0, 34, 58, 112, 140, 196, 232, 296, 318, 376, 420, 444, 506, 540, 598, 622, 676, H];
const BAND_HEIGHTS = [2, 3, 3, 4, 5, 8, 12];

/** Blocks of bad data over `amount` of the screen. Rows fail together, and a band's colour runs on past its block. */
const paintBadData = (g: CanvasRenderingContext2D, amount: number, colorsOf: (row: number) => string[], seedOf: (row: number) => number) => {
  g.clearRect(0, 0, W, H);
  for (let row = 0; row < ROWS.length - 1; row++) {
    const seed = seedOf(row);
    const colors = colorsOf(row);
    const y = ROWS[row];
    const blockH = ROWS[row + 1] - y;
    for (let col = 0; col < COLS.length - 1; col++) {
      if (hash(row, 0, seed) * 0.55 + hash(row, col + 1, seed) * 0.45 >= amount) continue;
      const x = COLS[col];
      const blockW = COLS[col + 1] - x;
      // Some blocks came through as one flat colour; the odd one read its lines from elsewhere
      if (hash(row, col, seed + 9) < 0.13) {
        g.fillStyle = colors[Math.floor(hash(row, col, seed + 4) * colors.length)];
        g.fillRect(x, y, blockW, blockH);
        continue;
      }
      const from = hash(row, col, seed + 5) < 0.22 ? col + 1 : 0;
      for (let dy = 0, i = 0; dy < blockH; i++) {
        const h = Math.min(blockH - dy, BAND_HEIGHTS[Math.floor(hash(row, i, seed + 1) * BAND_HEIGHTS.length)]);
        g.fillStyle = colors[Math.floor(hash(row * 31 + i, from, seed + 2) * colors.length)];
        g.fillRect(x, y + dy, blockW, h);
        dy += h;
      }
    }
  }
};

const TearFilter: React.FC<{ id: string; tear: Tear }> = ({ id, tear }) => (
  <filter id={id} filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" x={0} y={0} width={W} height={H} colorInterpolationFilters="sRGB">
    {tear.slips.map(({ at: [x, y, width, height], dx }, i) => (
      <feOffset key={i} in="SourceGraphic" dx={dx} dy={0} x={x} y={y} width={width} height={height} result={`slip${i}`} />
    ))}
    <feMerge result="torn">
      <feMergeNode in="SourceGraphic" />
      {tear.slips.map((_, i) => <feMergeNode key={i} in={`slip${i}`} />)}
    </feMerge>
    <feColorMatrix in="torn" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" />
    <feOffset dx={-tear.split} dy={0} result="red" />
    <feColorMatrix in="torn" values="0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0" />
    <feOffset dx={tear.split} dy={0} result="cyan" />
    <feBlend in="red" in2="cyan" mode="screen" />
  </filter>
);

interface GlitchCutProps {
  liteMode: boolean;
  /** The element that is torn */
  stageRef: React.RefObject<HTMLElement | null>;
  playSfx: (type: SoundEffectType) => void;
  /** Everything is covered: put up the other screen */
  onCovered: () => void;
  onDone: () => void;
}

export const GlitchCut: React.FC<GlitchCutProps> = (props) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const latest = useRef(props);
  latest.current = props;
  const [isBlackCut] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
  const [isBlack, setIsBlack] = useState(false);

  useEffect(() => {
    const { liteMode, stageRef, playSfx } = latest.current;
    const stage = stageRef.current;
    const g = canvasRef.current?.getContext('2d');
    let timer = 0;
    let cancelWait = () => {};

    const show = (beat: Beat, colors: string[], index: number) => {
      if (stage && !liteMode) stage.style.filter = beat.tear === undefined ? '' : `url(#glitch-tear-${beat.tear})`;
      if (g) paintBadData(g, beat.bad ?? 0, () => colors, () => (index >> 1) + 1);
    };
    const run = (beats: Beat[], colors: string[], then: () => void, i = 0) => {
      if (i >= beats.length) {
        then();
        return;
      }
      show(beats[i], colors, i);
      timer = window.setTimeout(() => run(beats, colors, then, i + 1), beats[i].ms);
    };
    const mend = () => {
      window.clearTimeout(timer);
      if (isBlackCut) {
        setIsBlack(false);
        timer = window.setTimeout(() => latest.current.onDone(), BLACK_CUT_MS);
        return;
      }
      playSfx('glitch_mend');
      run(MENDING, LATE, () => {
        show({ ms: 0 }, LATE, 0);
        latest.current.onDone();
      });
    };
    const cover = () => {
      if (stage) stage.style.filter = '';
      let n = 0;
      const stutter = () => {
        if (g) paintBadData(g, 1.01, (row) => (n > (row * 3) % 4 ? LATE : EARLY), (row) => 20 + Math.floor((n + (row * 5) % 7) / 3));
        n += 1;
        timer = window.setTimeout(stutter, COVERED_BEAT_MS);
      };
      if (!isBlackCut) stutter();
      // The covered picture has to be on the glass before the screen under it changes
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          latest.current.onCovered();
          cancelWait = waitUntilDrawn(COVERED_MIN_MS, mend);
        })
      );
    };

    if (isBlackCut) {
      setIsBlack(true);
      timer = window.setTimeout(cover, BLACK_CUT_MS);
    } else {
      playSfx('glitch_break');
      run(BREAKING, EARLY, cover);
    }
    return () => {
      window.clearTimeout(timer);
      cancelWait();
      if (stage) stage.style.filter = '';
    };
  }, [isBlackCut]);

  // Nothing can be pressed while the picture is broken
  useEffect(() => {
    const swallow = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || /^F\d+$/.test(e.key)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    window.addEventListener('keydown', swallow, true);
    return () => window.removeEventListener('keydown', swallow, true);
  }, []);

  return (
    <div data-glitch className="absolute inset-0 z-[2000] pointer-events-auto overflow-hidden" aria-hidden="true">
      <svg width="0" height="0" className="absolute">
        {TEARS.map((tear, i) => <TearFilter key={i} id={`glitch-tear-${i}`} tear={tear} />)}
      </svg>
      {isBlackCut ? (
        <div className="absolute inset-0 bg-black" style={{ opacity: isBlack ? 1 : 0, transition: `opacity ${BLACK_CUT_MS}ms linear` }} />
      ) : (
        <canvas ref={canvasRef} width={W} height={H} className="absolute inset-0 w-full h-full" />
      )}
    </div>
  );
};
