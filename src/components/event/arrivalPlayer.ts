import type { SoundEffectType } from '../../audio/ChiptuneAudio';
import { isBrowserKey } from '../../hooks/useScreenTransition';
import { SHARED_STAGGER, type Arrival, type Beat } from './eventArrivals';

/**
 * Plays the tables of beats in which an entrance is written: the events' (useEventArrival) and the bosses'
 * (components/boss/BossEntrance).
 */

/** Lite Mode and reduced motion: everything fades in where it stands, in the same order but sooner */
export const PLAIN = { pace: 0.4, ms: 220 };
/** The click that skips an arrival must not also pick something */
const SWALLOW_MS = 500;

/** The rest of the press that skipped an entrance belongs to the skip */
export const swallowPress = () => {
  const rest = ['pointerup', 'mousedown', 'mouseup', 'click'] as const;
  const done = () => rest.forEach((type) => window.removeEventListener(type, swallow, true));
  const swallow = (after: Event) => {
    after.preventDefault();
    after.stopImmediatePropagation();
    if (after.type === 'click') done();
  };
  rest.forEach((type) => window.addEventListener(type, swallow, true));
  window.setTimeout(done, SWALLOW_MS);
};

export const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

const partsOf = (root: HTMLElement, beat: Beat) => {
  const found = Array.from(root.querySelectorAll<HTMLElement>(`[data-arrive~="${beat.part}"]`));
  return beat.order ? found.sort(beat.order) : found;
};

/** Every animation of one arrival, held at its first frame until `play` */
export const buildArrival = (root: HTMLElement, arrival: Arrival, plain: boolean): Animation[] => {
  const animations: Animation[] = [];
  const add = (el: HTMLElement, keyframes: Keyframe[], timing: KeyframeAnimationOptions) => {
    const animation = el.animate(keyframes, { fill: 'backwards', ...timing });
    animation.pause();
    animations.push(animation);
  };

  if (plain) {
    const first = new Map<HTMLElement, number>();
    for (const beat of arrival.beats) {
      if (beat.part === 'stage') continue;
      for (const el of partsOf(root, beat)) first.set(el, Math.min(first.get(el) ?? Infinity, beat.at));
    }
    first.forEach((at, el) => add(el, [{ opacity: 0, offset: 0 }], { delay: at * PLAIN.pace, duration: PLAIN.ms, easing: 'ease-out' }));
    return animations;
  }

  for (const beat of arrival.beats) {
    const els = partsOf(root, beat);
    const each = SHARED_STAGGER.has(beat.part) ? (beat.each ?? 0) / Math.max(1, els.length) : beat.each ?? 0;
    els.forEach((el, i) => {
      const timing: KeyframeAnimationOptions = {
        delay: beat.at + i * each, duration: beat.ms, easing: beat.ease ?? 'ease-out',
        // The stage is home until it is shaken; waiting quakes would hold it off centre
        ...(beat.part === 'stage' ? { fill: 'none' as const } : {}),
      };
      if (beat.move) {
        const steps = typeof beat.move === 'function' ? beat.move(el) : beat.move;
        // What fades to nothing has no home to come back to
        const leaves = beat.away || (Array.isArray(beat.fade) && beat.fade[beat.fade.length - 1] === 0);
        const origin = Array.isArray(beat.origin) ? beat.origin[i % beat.origin.length] : beat.origin;
        // Added to whatever transform the element already has, which may itself be running
        add(el, (leaves ? steps : [...steps, 'none']).map((transform) => ({ transform, ...(origin ? { transformOrigin: origin } : {}), ...(beat.stepEase ? { easing: beat.stepEase } : {}) })), { ...timing, composite: 'add' });
      }
      if (beat.fade === true) add(el, [{ opacity: 0, offset: 0 }], timing);
      else if (beat.fade) {
        // Scenery stays unseen until its own moment
        const waits = beat.fade[0] > 0 && getComputedStyle(el).opacity === '0';
        add(el, beat.fade.map((opacity) => ({ opacity })), waits ? { ...timing, fill: 'none' } : timing);
      }
      if (beat.light) add(el, beat.light.map((filter) => ({ filter })), { ...timing, composite: 'add' });
      if (beat.clip) add(el, beat.clip.map((clipPath) => ({ clipPath })), timing);
      if (beat.slide) {
        const { property, values } = beat.slide;
        add(el, values.map((value) => ({ [property]: value })), timing);
      }
    });
  }
  return animations;
};

const nextFrame = () => new Promise<void>((done) => { requestAnimationFrame(() => done()); });

/**
 * What is unseen is not painted, so its first appearance would stall the arrival. While the smoke is shut, everything
 * is shown as it will stand, then at moments on the way there, and put back to the start.
 */
const REHEARSED = [420, 800];
/** Before the end: with most of it at rest and a little still moving, the picture is put together in yet another way */
const REHEARSED_LATE = [330, 180, 60];
const FRAMES_EACH = 2;
/** The graphics card may still be behind with all that: the smoke stays until frames come evenly again, within reason */
const EVEN = { gapMs: 24, inARow: 3, atMost: 30 };
export const rehearse = async (animations: Animation[], gone: () => boolean) => {
  if (document.hidden) return; // no frames would come
  const endOf = (a: Animation) => Number(a.effect?.getComputedTiming().endTime ?? 0);
  const total = Math.max(0, ...animations.map(endOf));
  for (const moment of [Infinity, ...REHEARSED, ...REHEARSED_LATE.map((before) => Math.max(0, total - before)), 0]) {
    if (gone()) return;
    animations.forEach((a) => {
      a.currentTime = Math.min(moment, endOf(a));
    });
    for (let i = 0; i < FRAMES_EACH; i++) await nextFrame();
  }
  let last = performance.now();
  for (let i = 0, even = 0; i < EVEN.atMost && even < EVEN.inARow && !gone(); i++) {
    await nextFrame();
    const now = performance.now();
    even = now - last < EVEN.gapMs ? even + 1 : 0;
    last = now;
  }
};

/**
 * Plays what buildArrival made, with its sounds. A press or a key jumps to the end; before `open` that is all it does.
 * `finish` is called once, by either. Returns a cancel.
 */
export const playArrival = (
  animations: Animation[],
  arrival: Arrival,
  plain: boolean,
  sfx: (type: SoundEffectType) => void,
  finish: () => void
): (() => void) => {
  const pace = plain ? PLAIN.pace : 1;
  const startedAt = performance.now();
  animations.forEach((a) => {
    a.currentTime = 0; // the cover may have lifted in the middle of the rehearsal
    a.play();
  });
  const timers = arrival.sounds.filter((s) => s.main || !plain).map((s) => window.setTimeout(() => sfx(s.sfx), s.at * pace));
  const total = animations.reduce((end, a) => Math.max(end, Number(a.effect?.getComputedTiming().endTime ?? 0)), 0);
  timers.push(window.setTimeout(finish, total));

  const skip = (e: Event) => {
    if (performance.now() - startedAt < arrival.open * pace) {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.type === 'pointerdown') swallowPress();
    }
    finish();
  };
  const onKey = (e: KeyboardEvent) => { if (!isBrowserKey(e)) skip(e); };
  window.addEventListener('pointerdown', skip, true);
  window.addEventListener('keydown', onKey, true);
  return () => {
    timers.forEach((t) => window.clearTimeout(t));
    window.removeEventListener('pointerdown', skip, true);
    window.removeEventListener('keydown', onKey, true);
  };
};
