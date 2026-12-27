/**
 * Lets whatever is behind a screen transition ask for more time.
 *
 * The transition lifts as soon as the new screen is drawn and running smoothly. A screen that still has
 * something to fetch first (a lazily loaded mode, the act cutscene's painted plates) holds the cover until
 * it is ready, so the player never watches it assemble.
 */
let holds = 0;

/** Keep the cover down. Call the returned function once ready; calling it twice is harmless. */
export const holdTransition = (): (() => void) => {
  holds += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    holds -= 1;
  };
};

const isTransitionHeld = (): boolean => holds > 0;

/** A frame slower than this means the new screen is still being put together */
const STEADY_FRAME_MS = 45;
const STEADY_FRAMES = 2;
/** Slow machines may never run steadily: once nothing is held, lift after this long regardless */
const MAX_SETTLE_MS = 1500;
/** Something that never loads must not lock the game behind the cover */
const MAX_HOLD_MS = 8000;

/**
 * Tells when the frame now being built has actually been shown. Scripts keep getting frames while the graphics
 * card is still uploading a new screen's art, so smooth frames alone would lift the cover into a freeze.
 * A dot of soot on soot is put in that frame, and the browser reports when it was presented. Browsers that
 * cannot report it (Safari, Firefox) go by smooth frames only. Returns a cancel.
 */
const whenPresented = (onPresented: () => void): (() => void) => {
  if (typeof PerformanceObserver === 'undefined' || !PerformanceObserver.supportedEntryTypes?.includes('element')) {
    onPresented();
    return () => {};
  }
  const dot = document.createElement('div');
  dot.setAttribute('elementtiming', 'screen-swap');
  dot.setAttribute('aria-hidden', 'true');
  dot.textContent = '.';
  dot.style.cssText =
    'position:fixed;left:2px;top:2px;z-index:20001;font:8px/8px monospace;color:#080605;pointer-events:none';
  const observer = new PerformanceObserver(() => {
    cancel();
    onPresented();
  });
  const cancel = () => {
    observer.disconnect();
    dot.remove();
  };
  observer.observe({ type: 'element' } as PerformanceObserverInit);
  document.body.appendChild(dot);
  return cancel;
};

/** Runs `onReady` once the screen just mounted has been painted and frames are flowing. Returns a cancel. */
export const waitUntilDrawn = (minMs: number, onReady: () => void): (() => void) => {
  const start = performance.now();
  let last = start;
  let freeSince: number | null = null;
  let steady = 0;
  let raf = 0;
  let done = false;
  let presented = false;
  let cancelPresented: (() => void) | null = null;

  const stop = () => {
    done = true;
    cancelAnimationFrame(raf);
    window.clearTimeout(watchdog);
    cancelPresented?.();
  };
  const finish = () => {
    if (done) return;
    stop();
    onReady();
  };
  // Frames stop in a hidden tab, so nothing here may depend on them alone
  const watchdog = window.setTimeout(finish, document.hidden ? minMs : MAX_HOLD_MS + MAX_SETTLE_MS);

  const tick = () => {
    if (done) return;
    const now = performance.now();
    const gap = now - last;
    last = now;
    if (isTransitionHeld() && now - start < MAX_HOLD_MS) {
      freeSince = null;
      steady = 0;
    } else {
      freeSince ??= now;
      cancelPresented ??= whenPresented(() => { presented = true; });
      steady = presented && gap <= STEADY_FRAME_MS ? steady + 1 : 0;
      const settled = steady >= STEADY_FRAMES && now - start >= minMs;
      if (settled || now - freeSince >= MAX_SETTLE_MS) {
        finish();
        return;
      }
    }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);

  return stop;
};
