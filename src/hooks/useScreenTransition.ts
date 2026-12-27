import { useCallback, useEffect, useLayoutEffect, useRef, useState, type MutableRefObject } from 'react';
import type { SoundEffectType } from '../audio/ChiptuneAudio';
import type { ScreenState } from '../data/gameData';
import { waitUntilDrawn } from '../utils/transitionGate';

/**
 * The one door between screens. Every screen change goes through `setScreen`, which
 *   1. draws a cover over everything (see CoverKind for which journey wears which),
 *   2. swaps the screen only once that cover has really been painted shut,
 *   3. keeps it shut until the new screen is drawn (see utils/transitionGate.ts), then lifts it.
 * While the cover is closing or shut the player can neither click nor type.
 *
 * Anything that would visibly undo the screen being left (clearing an altar, wiping a run, starting an act
 * cutscene) belongs in `onSwap`, which runs out of sight at step 2. Never do it beside the setScreen call.
 */
/** Keys that belong to the browser, which no lock may swallow */
export const isBrowserKey = (e: KeyboardEvent) => e.ctrlKey || e.metaKey || e.altKey || /^F\d+$/.test(e.key);

/** smoke: events and everything else. curtains: a duel. bossCurtains: a boss. doors: the dungeon. */
export type CoverKind = 'smoke' | 'curtains' | 'bossCurtains' | 'doors';
export type CoverMoment = 'close' | 'meet' | 'lift';
export type CoverPhase = 'IN' | 'OUT';
export interface ScreenCover {
  kind: CoverKind;
  phase: CoverPhase;
}

export interface ScreenChange {
  /** Runs behind the closed cover, in the same update as the swap. At once if there is nothing to cover. */
  onSwap?: () => void;
  /** Force a cover (even back to the same screen), or 'cut' to swap at once for a scene with its own reveal */
  via?: CoverKind | 'cut';
}

export type SetScreen = (
  next: ScreenState | ((prev: ScreenState) => ScreenState),
  change?: ScreenChange
) => void;

/** close/open are the overlays' own durations; settle is the least time spent fully shut */
export const COVER_MS: Record<CoverKind, { close: number; settle: number; open: number }> = {
  smoke: { close: 320, settle: 80, open: 380 },
  curtains: { close: 320, settle: 80, open: 380 },
  // The slam rings out before they part
  bossCurtains: { close: 560, settle: 420, open: 900 },
  doors: { close: 340, settle: 20, open: 420 },
};

/** Each is as long as the movement it belongs to in COVER_MS; change the two together */
export const COVER_SOUNDS: Record<CoverKind, Partial<Record<CoverMoment, SoundEffectType>>> = {
  smoke: { close: 'whoosh' },
  curtains: { close: 'curtain_draw', lift: 'curtain_part' },
  bossCurtains: { close: 'velvet_draw', meet: 'velvet_slam', lift: 'velvet_part' },
  doors: { close: 'door_grind', meet: 'door_slam', lift: 'door_open' },
};

const MENU_FADE_MS = 200;
/** The overlay reports when it is painted shut or gone. If it cannot (hidden tab), go on after this much longer */
const OVERLAY_GRACE_MS = 500;

const isMenuScreen = (s: ScreenState) =>
  s === 'VIEW_DECK' || s === 'DEV_MENU' || s === 'EVENT_HOARDER_SEARCH';

interface Options {
  initialScreen: () => ScreenState;
  /** The cover starts to close, meets in the middle, or starts to lift */
  onCoverSound: (kind: CoverKind, moment: CoverMoment) => void;
}

export const useScreenTransition = ({ initialScreen, onCoverSound }: Options) => {
  const [screen, setMountedScreen] = useState<ScreenState>(initialScreen);
  /** The screen now mounted. Handlers that outlive a render read this, never `screen`. */
  const prevScreenRef: MutableRefObject<ScreenState> = useRef<ScreenState>(screen);
  /** Where closing a menu leads */
  const [previousScreen, setPreviousScreenState] = useState<ScreenState>('DUEL');
  const previousScreenRef = useRef<ScreenState>('DUEL');
  const [menuFadingOut, setMenuFadingOut] = useState(false);
  const [cover, setCoverState] = useState<ScreenCover | null>(null);
  const coverRef = useRef<ScreenCover | null>(null);
  const shutRef = useRef(false);
  const targetRef = useRef<ScreenState | null>(null);
  const swapQueueRef = useRef<Array<() => void>>([]);
  const timerRef = useRef<number | null>(null);
  const [swapCount, setSwapCount] = useState(0);
  const onCoverSoundRef = useRef(onCoverSound);
  onCoverSoundRef.current = onCoverSound;

  const setPreviousScreen = useCallback((s: ScreenState) => {
    previousScreenRef.current = s;
    setPreviousScreenState(s);
  }, []);

  const setCover = useCallback((next: ScreenCover | null) => {
    coverRef.current = next;
    setCoverState(next);
  }, []);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = null;
  }, []);

  const mountScreen = useCallback((target: ScreenState) => {
    targetRef.current = null;
    const queued = swapQueueRef.current;
    swapQueueRef.current = [];
    for (const run of queued) {
      try {
        run();
      } catch (err) {
        // The player must still arrive somewhere
        console.error('Screen change step failed:', err);
      }
    }
    prevScreenRef.current = target;
    setMountedScreen(target);
    setSwapCount((n) => n + 1);
  }, []);

  /** Called by the overlay once its last closing frame is on screen */
  const onCoverShut = useCallback(() => {
    if (coverRef.current?.phase !== 'IN' || shutRef.current) return;
    clearTimer();
    shutRef.current = true;
    onCoverSoundRef.current(coverRef.current.kind, 'meet');
    mountScreen(targetRef.current ?? prevScreenRef.current);
  }, [clearTimer, mountScreen]);

  /** Called by the overlay once it has lifted */
  const onCoverGone = useCallback(() => {
    if (coverRef.current?.phase !== 'OUT') return;
    clearTimer();
    setCover(null);
  }, [clearTimer, setCover]);

  // Behind the shut cover: lift it when the new screen is drawn
  useLayoutEffect(() => {
    const shut = coverRef.current;
    if (!shut || !shutRef.current) return;
    return waitUntilDrawn(COVER_MS[shut.kind].settle, () => {
      shutRef.current = false;
      setCover({ kind: shut.kind, phase: 'OUT' });
      onCoverSoundRef.current(shut.kind, 'lift');
      clearTimer();
      timerRef.current = window.setTimeout(onCoverGone, COVER_MS[shut.kind].open + OVERLAY_GRACE_MS);
    });
  }, [swapCount, clearTimer, onCoverGone, setCover]);

  const setScreen = useCallback<SetScreen>((next, change = {}) => {
    const current = prevScreenRef.current;
    const target = typeof next === 'function' ? next(current) : next;
    if (change.onSwap) swapQueueRef.current.push(change.onSwap);

    if (target === current && !change.via) {
      // Already there. On the way out, the change simply joins the swap that is coming.
      if (targetRef.current === null) {
        const queued = swapQueueRef.current;
        swapQueueRef.current = [];
        queued.forEach((run) => run());
      }
      return;
    }

    if (!isMenuScreen(current)) setPreviousScreen(current);

    const closingMenu =
      !change.via && isMenuScreen(current) && !isMenuScreen(target) && target === previousScreenRef.current;
    const kind = change.via ?? (isMenuScreen(target) ? 'cut' : 'smoke');

    // A new destination while the cover is still closing, or already shut: keep it and change where it leads
    if (kind !== 'cut' && !closingMenu && coverRef.current?.phase === 'IN') {
      targetRef.current = target;
      if (shutRef.current) mountScreen(target);
      return;
    }

    clearTimer();
    shutRef.current = false;
    targetRef.current = target;

    if (closingMenu) {
      setCover(null);
      setMenuFadingOut(true);
      timerRef.current = window.setTimeout(() => {
        setMenuFadingOut(false);
        mountScreen(target);
      }, MENU_FADE_MS);
      return;
    }

    setMenuFadingOut(false);
    if (kind === 'cut') {
      setCover(null);
      mountScreen(target);
      return;
    }

    setCover({ kind, phase: 'IN' });
    onCoverSoundRef.current(kind, 'close');
    timerRef.current = window.setTimeout(onCoverShut, COVER_MS[kind].close + OVERLAY_GRACE_MS);
  }, [clearTimer, mountScreen, onCoverShut, setCover, setPreviousScreen]);

  // No key reaches the game from behind the cover. Releases pass, so nothing is left held down.
  // A layout effect, so it is on the window before any screen's own listener.
  useLayoutEffect(() => {
    const swallow = (e: KeyboardEvent) => {
      if (coverRef.current?.phase !== 'IN') return;
      if (isBrowserKey(e)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    window.addEventListener('keydown', swallow, true);
    return () => window.removeEventListener('keydown', swallow, true);
  }, []);

  useEffect(() => clearTimer, [clearTimer]);

  return {
    screen,
    setScreen,
    prevScreenRef,
    previousScreen,
    setPreviousScreen,
    menuFadingOut,
    cover,
    onCoverShut,
    onCoverGone,
  };
};
