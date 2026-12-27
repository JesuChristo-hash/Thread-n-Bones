import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';

const OPEN_MS = 160;
/** Short: whoever closes a menu already wants to be elsewhere */
export const MENU_CLOSE_MS = 170;

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/** True once a menu that is `open` has finished fading in, so nothing behind it vanishes before it is covered */
export const useSettled = (open: boolean) => {
  const [settled, setSettled] = useState(false);
  if (!open && settled) setSettled(false);
  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => setSettled(true), OPEN_MS);
    return () => window.clearTimeout(timer);
  }, [open]);
  return open && settled;
};

/** True while `open`, and for as long after as the closing menu takes to fade */
export const useLingering = (open: boolean) => {
  const [lingering, setLingering] = useState(open);
  if (open && !lingering) setLingering(true);
  useEffect(() => {
    if (open || !lingering) return;
    const timer = window.setTimeout(() => setLingering(false), MENU_CLOSE_MS);
    return () => window.clearTimeout(timer);
  }, [open, lingering]);
  return open || lingering;
};

/**
 * Lets a menu leave as smoothly as it came. Wrap the usual `{isOpen && <div className="fixed inset-0 ...">}`: when
 * it goes away, its last picture stays just long enough to fade, and takes no clicks, keys or focus meanwhile. The
 * game counts the menu as closed at once. Opening it again mid-fade brings it back from where it was.
 */
export const MenuFade: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ children, ...rest }) => {
  const open = Boolean(children);
  const holderRef = useRef<HTMLDivElement>(null);
  const lastRef = useRef<React.ReactNode>(null);
  if (open) lastRef.current = children;
  const [shown, setShown] = useState(open);
  if (open && !shown) setShown(true);
  /** How visible the menu still was when it was opened again mid-fade */
  const reopenFromRef = useRef<number | null>(null);

  useLayoutEffect(() => {
    const menu = holderRef.current?.firstElementChild;
    if (!open || !(menu instanceof HTMLElement)) return;
    const reopenFrom = reopenFromRef.current;
    reopenFromRef.current = null;
    // Most panels already rise into place; only a backdrop that would snap to black needs help
    if (reopenFrom === null && /(^|\s)animate-/.test(menu.className)) return;
    const fade = menu.animate([{ opacity: reopenFrom ?? 0 }, { opacity: 1 }], { duration: OPEN_MS, easing: 'ease-out' });
    return () => fade.cancel();
    // Once per opening
  }, [open]);

  useLayoutEffect(() => {
    if (open || !shown) return;
    const menu = holderRef.current?.firstElementChild;
    const from = menu instanceof HTMLElement ? Number(getComputedStyle(menu).opacity) : 0;
    if (!(menu instanceof HTMLElement) || from < 0.05) {
      setShown(false); // it has already faded by itself
      return;
    }
    menu.inert = true;
    const timing: KeyframeAnimationOptions = { duration: MENU_CLOSE_MS, easing: 'ease-in', fill: 'forwards' };
    const animations = [menu.animate([{ opacity: from }, { opacity: 0 }], timing)];
    const panel = menu.querySelector('.animate-sigil-modal-in');
    if (panel && !reducedMotion()) {
      animations.push(
        panel.animate([{ transform: 'none' }, { transform: 'translate3d(0, 7px, 0) scale(0.965)' }], timing)
      );
    }
    const timer = window.setTimeout(() => {
      lastRef.current = null;
      setShown(false);
    }, MENU_CLOSE_MS);
    return () => {
      window.clearTimeout(timer);
      reopenFromRef.current = Number(getComputedStyle(menu).opacity);
      menu.inert = false;
      animations.forEach((a) => a.cancel());
    };
  }, [open, shown]);

  if (!open && !shown) return null;
  return (
    <div ref={holderRef} className="contents" {...rest}>
      {open ? children : lastRef.current}
    </div>
  );
};
