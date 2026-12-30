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

/** The same few bubbles every time; `path` is where each is on its way up at a moment, over 1 it has burst */
export const bubbles = (count: number, seed: number) =>
  Array.from({ length: count }, (_, i) => {
    const roll = (n: number) => { const v = Math.sin((i + 1) * 12.99 + n * 78.2 + seed) * 43758.5; return v - Math.floor(v); };
    return { across: roll(1) * 2 - 1, size: 0.55 + roll(2) * 0.75, pace: 0.1 + roll(3) * 0.09, from: roll(4) };
  });
type Bubble = ReturnType<typeof bubbles>[number];
/** `risen` is seconds of rising so far (`useRisen`), never the clock times a speed: that would throw every bubble about when the speed changes */
export const bubbleAt = (b: Bubble, risen: number) => ((risen * b.pace + b.from) % 1) * 1.12;
/** Time that runs faster or slower without ever jumping */
export function useRisen() {
  const at = useRef({ risen: 0, seconds: -1 });
  return (seconds: number, hurry: number) => {
    const t = at.current;
    if (t.seconds >= 0) t.risen += Math.min(0.1, Math.max(0, seconds - t.seconds)) * hurry;
    t.seconds = seconds;
    return t.risen;
  };
}
/** Two swells crossing: the height of the surface at `x` (0..1 along it), -1..1 */
export const swell = (x: number, seconds: number) => Math.sin(x * 7.4 + seconds * 2.3) * 0.6 + Math.sin(x * 12.6 - seconds * 3.1 + 1.3) * 0.4;
/** The blood's glow swells and sinks like a sleeper's breath, 0..1: slow and round, for anything quicker looks like a flicker */
export const breath = (seconds: number) => 0.5 - 0.5 * Math.cos((seconds * Math.PI * 2) / 6.4);
