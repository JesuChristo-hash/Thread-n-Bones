import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { SoundEffectType } from '../../audio/ChiptuneAudio';
import type { ScreenState } from '../../data/gameData';
import { holdTransition } from '../../utils/transitionGate';
import { ARRIVALS } from './eventArrivals';
import { buildArrival, playArrival, prefersReducedMotion, rehearse } from './arrivalPlayer';

/** A prop that will not load must not keep the player behind the smoke */
const ART_WAIT_MS = 2500;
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
    return playArrival(animationsRef.current, arrival, plainRef.current, sfxRef.current, finish);
  }, [arriving, covered, screen, finish]);

  return { arriving, arrived, scenery: arriving && !plain };
};
