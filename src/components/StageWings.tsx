import React, { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { WING_W } from './title/titleLayout';

/**
 * What stands either side of the stage on a screen wider than 16:9. The stage keeps its shape, so the painting of the
 * screen in play is turned over at each edge and runs on into the dark: the seam meets itself, and nothing is stretched.
 * The title, whose painting has hands and letters close to its edges, brings its own two strips instead.
 * Only looks. It lies behind the stage and takes no touch.
 */

interface Painting {
  image: string;
  /** Where it lies on the stage, in stage pixels */
  top: number;
  height: number;
  /** Whose it is, and what all the paintings on the stage were when it was found */
  el: HTMLElement;
  mark: string;
}

let titleStrips: string | null = null;
const listeners = new Set<() => void>();
/** The title's strips (`wings_*.webp`), or null once it is left */
export function setTitleWings(url: string | null) {
  if (titleStrips === url) return;
  titleStrips = url;
  listeners.forEach((tell) => tell());
}
const subscribe = (tell: () => void) => {
  listeners.add(tell);
  return () => {
    listeners.delete(tell);
  };
};

/** Bars thinner than this on each side are left black, in screen pixels */
const MIN_BAR = 4;

/** The painting that fills the stage now: every screen sets one from assets/backgrounds/ (the new duel table from assets/duel/) in its own style */
function findPainting(stage: HTMLElement, last: Painting | null): Painting | null {
  const all = Array.from(stage.querySelectorAll<HTMLElement>('[style*="assets/backgrounds/"], [style*="assets/duel/land"]'));
  // Asked at every render: measure only when something changed
  const mark = all.map((el) => el.style.backgroundImage).join();
  if (last && last.mark === mark && last.el.isConnected) return last;
  const el = all.filter((one) => one.offsetWidth >= 1200 && one.offsetHeight >= 400).pop();
  if (!el) return null;
  let top = 0;
  for (let at: HTMLElement | null = el; at && at !== stage; at = at.offsetParent as HTMLElement | null) top += at.offsetTop;
  // The still shadows the screen lays over its painting come along, or the seam shows
  const veils = (Array.from(el.children) as HTMLElement[])
    .filter((child) => child.offsetWidth === el.offsetWidth && child.offsetHeight === el.offsetHeight)
    .map((child) => getComputedStyle(child))
    .filter((css) => css.pointerEvents === 'none' && css.opacity === '1' && css.animationName === 'none' && css.mixBlendMode === 'normal')
    .map((css) => css.backgroundImage)
    .filter((image) => image.includes('gradient(') && !image.includes('url('));
  return { image: [...veils.reverse(), el.style.backgroundImage].join(', '), top, height: el.offsetHeight, el, mark };
}

/** Does a menu's dark or a banner lie over the whole stage? Then the wings go dark with it. */
export function isStageCovered(stage: HTMLElement, base: Element | null): boolean {
  const box = stage.getBoundingClientRect();
  let at = document.elementFromPoint(box.left + 3, box.top + box.height / 2);
  for (; at && at !== base && at !== stage && at !== document.body; at = at.parentElement) {
    const size = at.getBoundingClientRect();
    if (size.width < box.width - 2 || size.height < box.height - 2) continue;
    const css = getComputedStyle(at);
    if (css.backgroundImage !== 'none' || !/^(transparent|rgba\(.*, 0\))$/.test(css.backgroundColor)) return true;
  }
  return false;
}

/** Menus and notes open without the whole game drawing itself anew, so it is also looked at this often */
const LOOK_MS = 250;

export default function StageWings({ stageRef, scale }: { stageRef: React.RefObject<HTMLDivElement | null>; scale: number }) {
  const strips = useSyncExternalStore(subscribe, () => titleStrips);
  const [painting, setPainting] = useState<Painting | null>(null);
  const isWide = (window.visualViewport?.width ?? window.innerWidth) - 1280 * scale > MIN_BAR * 2;

  const [isDim, setIsDim] = useState(false);

  const look = () => {
    const stage = stageRef.current;
    if (!isWide || !stage) return;
    const next = strips ? null : findPainting(stage, painting);
    if (next !== painting) setPainting(next);
    setIsDim(isStageCovered(stage, strips ? stage.querySelector('.title-screen') : (next?.el ?? null)));
  };
  const lookRef = useRef(look);
  lookRef.current = look;
  useLayoutEffect(() => lookRef.current());
  useEffect(() => {
    if (!isWide) return;
    const timer = window.setInterval(() => lookRef.current(), LOOK_MS);
    return () => window.clearInterval(timer);
  }, [isWide]);

  if (!isWide || !(strips || painting)) return null;
  return (
    <div aria-hidden="true" data-stage-wings data-dim={isDim || undefined} className="stage-wings" style={{ transform: `translate(-50%, -50%) scale(${scale})` }}>
      {(['left', 'right'] as const).map((side) => (
        <div key={side} className={`stage-wing stage-wing-${side}`}>
          {strips ? (
            <div className="stage-wing-strip" style={{ width: WING_W, backgroundImage: `url("${strips}")` }} />
          ) : (
            painting && <div className="stage-wing-picture" style={{ backgroundImage: painting.image, top: painting.top, height: painting.height }} />
          )}
        </div>
      ))}
    </div>
  );
}
