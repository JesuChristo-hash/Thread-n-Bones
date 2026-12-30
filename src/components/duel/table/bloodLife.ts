import { useEffect, useRef } from 'react';

/**
 * The blood on the table is never quite still. `draw` gets the seconds it has lived and writes to the DOM itself; `isBusy`
 * says something larger is moving (a rise, a pour), which is always drawn at full rate. Between those it is drawn 30 times
 * a second, 20 in Lite Mode, and once only for whoever asked for less motion.
 */
export function useBloodLife(draw: (seconds: number) => void, isBusy: () => boolean, lite: boolean) {
  const drawRef = useRef(draw);
  const busyRef = useRef(isBusy);
  drawRef.current = draw;
  busyRef.current = isBusy;
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const wait = lite ? 48 : 31;
    let frame = 0;
    let last = 0;
    const step = (now: number) => {
      if (now - last >= wait || busyRef.current()) {
        last = now;
        drawRef.current(now / 1000);
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [lite]);
}

export interface Bubble { path: number; across: number; size: number; pace: number; from: number }
/** The same few bubbles every time; `path` 0..1 is where each is on its way up at a moment, over 1 it has burst */
export const bubbles = (count: number, seed: number): Omit<Bubble, 'path'>[] =>
  Array.from({ length: count }, (_, i) => {
    const roll = (n: number) => { const v = Math.sin((i + 1) * 12.99 + n * 78.2 + seed) * 43758.5; return v - Math.floor(v); };
    return { across: roll(1) * 2 - 1, size: 0.55 + roll(2) * 0.75, pace: 0.1 + roll(3) * 0.09, from: roll(4) };
  });
export const bubbleAt = (b: Omit<Bubble, 'path'>, seconds: number, hurry = 1) => ((seconds * b.pace * hurry + b.from) % 1) * 1.12;
/** Two swells crossing: the height of the surface at `x` (0..1 along it), -1..1 */
export const swell = (x: number, seconds: number) => Math.sin(x * 7.4 + seconds * 2.3) * 0.6 + Math.sin(x * 12.6 - seconds * 3.1 + 1.3) * 0.4;
/** A slow, heavy heart: two beats and a rest, 0..1 */
export const heart = (seconds: number) => {
  const t = (seconds / 2.6) % 1;
  return Math.exp(-(((t - 0.12) / 0.07) ** 2)) + 0.6 * Math.exp(-(((t - 0.3) / 0.09) ** 2));
};
