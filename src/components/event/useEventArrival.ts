import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { SoundEffectType } from '../../audio/ChiptuneAudio';
import type { ScreenState } from '../../data/gameData';
import { isBrowserKey } from '../../hooks/useScreenTransition';
import { holdTransition } from '../../utils/transitionGate';
import { ARRIVALS, SHARED_STAGGER, type Arrival, type Beat } from './eventArrivals';

/** Lite Mode and reduced motion: everything fades in where it stands, in the same order but sooner */
const PLAIN = { pace: 0.4, ms: 220 };
/** A prop that will not load must not keep the player behind the smoke */
const ART_WAIT_MS = 2500;
/** The click that skips an arrival must not also pick something */
const SWALLOW_MS = 500;

export const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

const partsOf = (root: HTMLElement, beat: Beat) => {
  const found = Array.from(root.querySelectorAll<HTMLElement>(`[data-arrive~="${beat.part}"]`));
  return beat.order ? found.sort(beat.order) : found;
};

/** Every animation of one arrival, held at its first frame until `play` */
const buildArrival = (root: HTMLElement, arrival: Arrival, plain: boolean): Animation[] => {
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
      const timing: KeyframeAnimationOptions = { delay: beat.at + i * each, duration: beat.ms, easing: beat.ease ?? 'ease-out' };
      if (beat.move) {
        const steps = typeof beat.move === 'function' ? beat.move(el) : beat.move;
        // What fades to nothing has no home to come back to
        const leaves = Array.isArray(beat.fade) && beat.fade[beat.fade.length - 1] === 0;
        const origin = Array.isArray(beat.origin) ? beat.origin[i % beat.origin.length] : beat.origin;
        // Added to whatever transform the element already has, which may itself be running
        add(el, (leaves ? steps : [...steps, 'none']).map((transform) => (origin ? { transform, transformOrigin: origin } : { transform })), { ...timing, composite: 'add' });
      }
      if (beat.fade === true) add(el, [{ opacity: 0, offset: 0 }], timing);
      else if (beat.fade) {
        const steps: Keyframe[] = beat.fade.map((opacity) => ({ opacity }));
        // Scenery stays unseen until its own moment
        if (beat.fade[0] > 0 && timing.delay && getComputedStyle(el).opacity === '0') {
          steps.unshift({ opacity: 0, offset: 0 });
          steps[1].offset = 0.001;
        }
        add(el, steps, timing);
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
const rehearse = async (animations: Animation[], gone: () => boolean) => {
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

interface Options {
  screen: ScreenState;
  /** The smoke is closing or shut */
  covered: boolean;
  lite: boolean;
  triggerSfx: (type: SoundEffectType) => void;
}

/**
 * Plays an event's entrance when it is reached through the smoke, and only then: coming back to it from a menu finds
 * it standing. `arriving` is true from the event's first render until everything is in place; what exists only for the
 * entrance (ArrivalScenery) is drawn while it is; `arrived` stays true for as long as the player stays. Any key or click jumps to the end.
 */
export const useEventArrival = ({ screen, covered, lite, triggerSfx }: Options) => {
  const [seen, setSeen] = useState<ScreenState | null>(null);
  const [arriving, setArriving] = useState(false);
  const [arrived, setArrived] = useState(false);
  if (screen !== seen) {
    const through = covered && Boolean(ARRIVALS[screen]);
    setSeen(screen);
    setArriving(through);
    setArrived(through);
  }
  const plain = lite || (typeof window !== 'undefined' && prefersReducedMotion());
  const animationsRef = useRef<Animation[]>([]);
  const sfxRef = useRef(triggerSfx);
  sfxRef.current = triggerSfx;
  const plainRef = useRef(plain);
  plainRef.current = plain;

  const finish = useCallback(() => setArriving(false), []);

  // Behind the shut smoke: put everything in its starting place and see that the art is there
  useLayoutEffect(() => {
    const arrival = ARRIVALS[screen];
    const root = document.querySelector<HTMLElement>('[data-event-root]');
    if (!arriving || !arrival || !root) return;
    animationsRef.current = buildArrival(root, arrival, plainRef.current);
    const release = holdTransition();
    const giveUp = window.setTimeout(release, ART_WAIT_MS);
    const art = Array.from(root.querySelectorAll<HTMLImageElement>('img[data-arrive], [data-arrive] img'));
    let gone = false;
    Promise.allSettled(art.map((img) => img.decode()))
      .then(() => rehearse(animationsRef.current, () => gone))
      .then(release);
    return () => {
      gone = true;
      window.clearTimeout(giveUp);
      release();
      // Everything rests where it belongs without them
      animationsRef.current.forEach((a) => a.cancel());
      animationsRef.current = [];
    };
  }, [arriving, screen]);

  // The smoke lifts
  useEffect(() => {
    const arrival = ARRIVALS[screen];
    if (!arriving || covered || !arrival) return;
    const pace = plainRef.current ? PLAIN.pace : 1;
    const startedAt = performance.now();
    animationsRef.current.forEach((a) => {
      a.currentTime = 0; // the smoke may have lifted in the middle of the rehearsal
      a.play();
    });
    const timers = arrival.sounds
      .filter((s) => s.main || !plainRef.current)
      .map((s) => window.setTimeout(() => sfxRef.current(s.sfx), s.at * pace));
    const total = animationsRef.current.reduce((end, a) => Math.max(end, Number(a.effect?.getComputedTiming().endTime ?? 0)), 0);
    timers.push(window.setTimeout(finish, total));

    const skip = (e: Event) => {
      if (performance.now() - startedAt < arrival.open * pace) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (e.type === 'pointerdown') {
          // The rest of this press belongs to the skip
          const rest = ['pointerup', 'mousedown', 'mouseup', 'click'] as const;
          const done = () => rest.forEach((type) => window.removeEventListener(type, swallow, true));
          const swallow = (after: Event) => {
            after.preventDefault();
            after.stopImmediatePropagation();
            if (after.type === 'click') done();
          };
          rest.forEach((type) => window.addEventListener(type, swallow, true));
          window.setTimeout(done, SWALLOW_MS);
        }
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
  }, [arriving, covered, screen, finish]);

  return { arriving, arrived, scenery: arriving && !plain };
};
